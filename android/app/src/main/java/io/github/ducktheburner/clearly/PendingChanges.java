package io.github.ducktheburner.clearly;

import org.json.*;
import java.io.IOException;
import java.util.*;

/** Pure queue transformations. The Store commits changes before a Sync command is sent. */
final class PendingChanges {
    static final int LIMIT=100;
    static final long RETRY_LIMIT_MS=13L*24*60*60*1000;
    private PendingChanges(){}
    static JSONObject obj(Object... values)throws JSONException {
        JSONObject j=new JSONObject();
        for(int i=0;i<values.length;i+=2)j.put((String)values[i],values[i+1]);
        return j;
    }
    static JSONObject copy(JSONObject j)throws JSONException{return new JSONObject(j.toString());}
    static JSONArray copy(JSONArray j)throws JSONException{return new JSONArray(j.toString());}
    static String target(JSONObject q){return q.optString("target");}
    static String state(JSONObject q){return q.optString("state","queued");}
    static String type(JSONObject q){return q.optJSONObject("command").optString("type");}
    static boolean isActive(JSONObject q){return !state(q).equals("failed");}
    static JSONObject task(JSONArray a,String id){for(int i=0;i<a.length();i++){JSONObject t=a.optJSONObject(i);if(t!=null&&id.equals(t.optString("id")))return t;}return null;}
    static boolean hasTarget(JSONArray q,String id){for(int i=0;i<q.length();i++){JSONObject x=q.optJSONObject(i);if(x!=null&&id.equals(target(x)))return true;}return false;}
    static JSONObject record(JSONObject cmd,String target,String title,JSONObject original,long now)throws JSONException {
        return obj("command",cmd,"target",target,"title",title,"state","queued","created",now,"snapshot",original==null?JSONObject.NULL:copy(original));
    }
    static JSONObject add(String title,String date,String project,long now)throws Exception {
        title=title.trim();if(title.isEmpty()||title.length()>500)throw new IOException("Task name must be 1–500 characters.");
        String temp=UUID.randomUUID().toString();JSONObject args=obj("content",title);
        if(!date.isEmpty())args.put("due",obj("date",java.time.LocalDate.parse(date).toString()));
        if(!project.isEmpty())args.put("project_id",project);
        return record(obj("type","item_add","uuid",UUID.randomUUID().toString(),"temp_id",temp,"args",args),temp,title,null,now);
    }
    static JSONObject close(JSONObject task,long now)throws Exception{
        return record(obj("type","item_close","uuid",UUID.randomUUID().toString(),"args",obj("id",task.getString("id"))),task.getString("id"),task.optString("content","Task"),task,now);
    }
    static JSONObject move(JSONObject task,String date,long now)throws Exception {
        JSONObject old=task.optJSONObject("due"),due=new JSONObject();
        String original="",zone="";
        if(old!=null){original=old.optString("datetime","");if(original.isEmpty()||original.equals("null"))original=old.optString("date","");zone=old.optString("timezone","");if(zone.equals("null"))zone="";}
        due.put("date",StudyRules.movedDate(original,date,zone));
        if(old!=null&&old.optBoolean("is_recurring")){
            String str=old.optString("string","");if(str.isEmpty()||str.equals("null"))throw new IOException("Recurring schedule unavailable. Edit in Todoist.");
            due.put("string",str).put("is_recurring",true);if(!old.isNull("lang"))due.put("lang",old.optString("lang"));
        }
        if(!zone.isEmpty())due.put("timezone",zone);
        return record(obj("type","item_update","uuid",UUID.randomUUID().toString(),"args",obj("id",task.getString("id"),"due",due)),task.getString("id"),task.optString("content","Task"),task,now);
    }
    static String dueKey(JSONObject task){
        if(task==null)return "missing";JSONObject due=task.optJSONObject("due");if(due==null)return "none";
        return due.optString("date")+"|"+due.optString("datetime")+"|"+due.optString("timezone")+"|"+due.optBoolean("is_recurring")+"|"+due.optString("string");
    }
    static String validation(JSONObject item,JSONArray fresh,long now){
        String st=state(item);if(!st.equals("queued")&&!st.equals("attempted"))return "";
        if(st.equals("attempted")&&(now<item.optLong("attemptedAt")||now-item.optLong("attemptedAt")>=RETRY_LIMIT_MS))return "Retry window expired. Check Todoist before dismissing.";
        if(!type(item).equals("item_add")){
            JSONObject remote=task(fresh,target(item));
            if(remote==null)return "Task no longer active in Todoist. Check its current state.";
            if(!dueKey(item.optJSONObject("snapshot")).equals(dueKey(remote)))return "Task schedule changed in Todoist. Review before editing.";
        }
        return "";
    }
    static JSONArray overlay(JSONArray base,JSONArray queue)throws JSONException{
        LinkedHashMap<String,JSONObject> tasks=new LinkedHashMap<>();
        for(int i=0;i<base.length();i++){JSONObject t=base.optJSONObject(i);if(t!=null)tasks.put(t.optString("id"),copy(t));}
        for(int i=0;i<queue.length();i++){
            JSONObject q=queue.optJSONObject(i);if(q==null||!isActive(q))continue;
            JSONObject c=q.getJSONObject("command"),args=c.getJSONObject("args");String type=type(q),id=target(q),st=state(q);
            if(type.equals("item_add")){
                String server=q.optString("serverId",id);
                JSONObject t=tasks.get(server);
                if(t==null){t=copy(args);t.put("id",server);tasks.put(server,t);}
                t.put("_pending",st.equals("confirmed")?"Awaiting refresh":"Pending sync");
            }else if(type.equals("item_close")&&st.equals("confirmed")){tasks.remove(id);}
            else{
                JSONObject t=tasks.get(id);if(t==null)continue;
                if(type.equals("item_update"))t.put("due",copy(args.getJSONObject("due")));
                t.put("_pending",type.equals("item_close")?"Pending completion":st.equals("confirmed")?"Awaiting refresh":"Pending sync");
            }
        }
        JSONArray out=new JSONArray();for(JSONObject t:tasks.values())out.put(t);return out;
    }
    static JSONArray withoutConfirmed(JSONArray q)throws JSONException{
        JSONArray out=new JSONArray();for(int i=0;i<q.length();i++){JSONObject x=q.optJSONObject(i);if(x!=null&&!state(x).equals("confirmed"))out.put(copy(x));}return out;
    }
    static JSONArray remove(JSONArray q,String uuid)throws JSONException{
        JSONArray out=new JSONArray();for(int i=0;i<q.length();i++){JSONObject x=q.optJSONObject(i);if(x!=null&&!uuid.equals(x.getJSONObject("command").optString("uuid")))out.put(copy(x));}return out;
    }
}
