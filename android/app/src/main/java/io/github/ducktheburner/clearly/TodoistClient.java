package io.github.ducktheburner.clearly;
import org.json.*;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
final class TodoistClient {
    private final String token;
    TodoistClient(String t){token=t;}
    static String enc(String s)throws Exception{return URLEncoder.encode(s,"UTF-8");}
    private JSONObject req(String method,String path,String body,String type)throws Exception {
        if(token.isEmpty())throw new IOException("Connect Todoist in Settings first.");
        HttpURLConnection c=(HttpURLConnection)new URL("https://api.todoist.com/api/v1"+path).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(15000);c.setRequestMethod(method);c.setRequestProperty("Authorization","Bearer "+token);c.setRequestProperty("Accept","application/json");
        try{
            if(body!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type",type);try(OutputStream out=c.getOutputStream()){out.write(body.getBytes(StandardCharsets.UTF_8));}}
            int code=c.getResponseCode();if(code<200||code>=300)throw new IOException(code==401||code==403?"Todoist rejected the token. Check Settings.":"Todoist request failed (HTTP "+code+").");
            if(code==204)return new JSONObject();
            try(InputStream in=c.getInputStream();ByteArrayOutputStream b=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)b.write(buf,0,n);String s=b.toString("UTF-8").trim();return s.isEmpty()?new JSONObject():new JSONObject(s);}
        }finally{c.disconnect();}
    }
    JSONArray pages(String path)throws Exception{
        JSONArray all=new JSONArray();String cursor="";
        for(int i=0;i<200;i++){String q=path+(path.contains("?")?"&":"?")+"limit=100"+(cursor.isEmpty()?"":"&cursor="+enc(cursor));JSONObject o=req("GET",q,null,null);
            JSONArray a=o.optJSONArray("results");if(a==null)a=o.optJSONArray("items");if(a==null)throw new IOException("Unexpected Todoist response.");
            for(int j=0;j<a.length();j++)all.put(a.get(j));
            String next=o.optString("next_cursor","");if(next.isEmpty()||next.equals("null"))return all;if(next.equals(cursor))throw new IOException("Repeated Todoist page.");cursor=next;
        }throw new IOException("Too many Todoist pages.");
    }
    void sync(Store s)throws Exception{
        JSONArray tasks=pages("/tasks"),projects=pages("/projects"),done=null;
        try{LocalDate d=LocalDate.now();ZoneId z=ZoneId.systemDefault();done=pages("/tasks/completed/by_completion_date?since="+enc(d.atStartOfDay(z).toInstant().toString())+"&until="+enc(Instant.now().toString()));}catch(Exception ignored){}
        if(token.equals(s.token()))s.cache(tasks,projects,done);
    }
    void close(Store.Task t)throws Exception{req("POST","/tasks/"+enc(t.id)+"/close",null,null);}
    void add(String title,String date,String project)throws Exception{JSONObject o=new JSONObject().put("content",title);if(!date.isEmpty())o.put("due_date",date);if(!project.isEmpty())o.put("project_id",project);req("POST","/tasks",o.toString(),"application/json");}
    void reschedule(List<Store.Task> tasks,String date)throws Exception {
        JSONArray cmds=new JSONArray();for(Store.Task t:tasks){
            JSONObject due=new JSONObject();JSONObject old=t.due;
            String original=old==null?"":old.optString("datetime",old.optString("date",""));
            if(original.equals("null"))original=old.optString("date","");
            String zone=old==null?"":old.optString("timezone","");
            if(zone.equals("null"))zone="";
            due.put("date",StudyRules.movedDate(original,date,zone));
            if(old!=null&&old.optBoolean("is_recurring")){
                String str=old.optString("string","");if(str.isEmpty())throw new IOException("Recurring schedule unavailable; reschedule in Todoist.");
                due.put("string",str).put("is_recurring",true);
                if(!old.isNull("lang"))due.put("lang",old.optString("lang"));
            }
            if(!zone.isEmpty())due.put("timezone",zone);
            cmds.put(new JSONObject().put("type","item_update").put("uuid",UUID.randomUUID().toString()).put("args",new JSONObject().put("id",t.id).put("due",due)));
        }
        JSONObject result=req("POST","/sync","commands="+enc(cmds.toString()),"application/x-www-form-urlencoded");
        JSONObject statuses=result.optJSONObject("sync_status");int failed=0;
        for(int i=0;i<cmds.length();i++)if(statuses==null||!"ok".equals(statuses.optString(cmds.getJSONObject(i).getString("uuid"))))failed++;
        if(failed!=0)throw new IOException(failed+" change(s) not confirmed. Sync to check results.");
    }
}
