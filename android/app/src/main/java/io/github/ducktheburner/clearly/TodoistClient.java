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
    static final class Snapshot {
        final JSONArray tasks,projects,done;
        Snapshot(JSONArray t,JSONArray p,JSONArray d){tasks=t;projects=p;done=d;}
    }
    Snapshot fetch()throws Exception{
        JSONArray tasks=pages("/tasks"),projects=pages("/projects"),done=null;
        try{LocalDate d=LocalDate.now();ZoneId z=ZoneId.systemDefault();done=pages("/tasks/completed/by_completion_date?since="+enc(d.atStartOfDay(z).toInstant().toString())+"&until="+enc(Instant.now().toString()));}catch(Exception ignored){}
        return new Snapshot(tasks,projects,done);
    }
    void cache(Store s,Snapshot snap,JSONArray q)throws Exception{
        // Preserve locally confirmed closures if the server's history is briefly delayed.
        JSONArray done=snap.done;
        if(done!=null){for(int i=0;i<q.length();i++){JSONObject r=q.getJSONObject(i);if(PendingChanges.state(r).equals("confirmed")&&PendingChanges.type(r).equals("item_close")&&StudyRules.today().equals(r.optString("confirmedDay"))){JSONObject task=r.optJSONObject("snapshot");if(task!=null&&PendingChanges.task(done,task.optString("id"))==null)done.put(task);}}}
        s.cache(token,snap.tasks,snap.projects,done,q,true);
    }
    void sync(Store s)throws Exception{
        try{
            s.requireAccount(token);s.drainWidgetInbox(token);
            Snapshot fresh=fetch();JSONArray q=s.queue();cache(s,fresh,q);q=s.queue();
            JSONArray commands=new JSONArray();long now=System.currentTimeMillis();
            for(int i=0;i<q.length();i++){
                JSONObject item=q.getJSONObject(i);String st=PendingChanges.state(item);
                if(!st.equals("queued")&&!st.equals("attempted"))continue;
                String problem=PendingChanges.validation(item,fresh.tasks,now);
                if(!problem.isEmpty()){item.put("state","failed").put("reason",problem);continue;}
                if(st.equals("queued"))item.put("attemptedAt",now);
                item.put("state","attempted");commands.put(item.getJSONObject("command"));
            }
            // Persist even rejected commands; never issue a network mutation until its UUID is durable.
            s.saveQueue(token,q);
            if(commands.length()==0)return;
            s.requireAccount(token);
            JSONObject response=req("POST","/sync","commands="+enc(commands.toString()),"application/x-www-form-urlencoded");
            JSONObject statuses=response.optJSONObject("sync_status"),mapping=response.optJSONObject("temp_id_mapping");
            for(int i=0;i<q.length();i++){
                JSONObject item=q.getJSONObject(i);if(!PendingChanges.state(item).equals("attempted"))continue;
                JSONObject cmd=item.getJSONObject("command");String uid=cmd.getString("uuid");Object status=statuses==null?null:statuses.opt(uid);
                if("ok".equals(status)){
                    item.put("state","confirmed").put("confirmedDay",StudyRules.today());
                    if(mapping!=null&&cmd.has("temp_id"))item.put("serverId",mapping.optString(cmd.optString("temp_id"),PendingChanges.target(item)));
                }else if(status instanceof JSONObject){
                    int code=((JSONObject)status).optInt("http_code",0);
                    if(code>=400&&code<500&&code!=408&&code!=429)item.put("state","failed").put("reason","Todoist rejected this change (HTTP "+code+"). Review before editing.");
                }
            }
            s.saveResults(token,q);
            cache(s,fetch(),q);
        }catch(Exception e){s.markSyncError(token,e.getMessage()==null?"Sync unavailable":e.getMessage());throw e;}
    }
}
