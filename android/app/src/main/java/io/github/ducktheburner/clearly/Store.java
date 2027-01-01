package io.github.ducktheburner.clearly;
import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import org.json.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;

final class Store {
    final SharedPreferences p;
    static final Object LOCK=new Object();
    static final List<String> DEFAULT_CARDS=Arrays.asList("focus","tasks","upcoming","completion");
    static final String KEY="clearly.todoist";
    Store(Context c){p=c.getSharedPreferences("clearly",Context.MODE_PRIVATE);}
    String user(){return p.getString("user","USER");}
    boolean connected(){return !token().isEmpty();}
    String project(){return p.getString("project","");}
    String token(){
        try {
            String[] split=p.getString("token","").split(":");
            if(split.length!=2)return "";
            KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
            javax.crypto.SecretKey k=(javax.crypto.SecretKey)ks.getKey(KEY,null);
            if(k==null)return "";
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE,k,new GCMParameterSpec(128,Base64.decode(split[0],Base64.NO_WRAP)));
            return new String(c.doFinal(Base64.decode(split[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);
        }catch(Exception e){return "";}
    }
    void saveToken(String s)throws Exception{saveToken(s,false);}
    void saveToken(String s,boolean discard)throws Exception{
        synchronized(LOCK){
            if(!s.isEmpty()&&s.equals(token()))return;
            if(pendingCount()>0&&!discard)throw new java.io.IOException("Review pending changes before switching accounts.");
            SharedPreferences.Editor e=p.edit().remove("tasks").remove("done").remove("doneDay").remove("projects").remove("project").remove("lastSync").remove("selected").remove("pending").remove("widgetInbox").remove("syncError");
            if(s.isEmpty()){if(!e.remove("token").commit())throw new java.io.IOException("Could not save account settings.");return;}
            KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
            if(!ks.containsAlias(KEY)){
                KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
                g.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());g.generateKey();
            }
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,(javax.crypto.SecretKey)ks.getKey(KEY,null));
            String enc=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(s.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
            if(!e.putString("token",enc).commit())throw new java.io.IOException("Could not save account settings.");
        }
    }
    JSONArray array(String key){try{return new JSONArray(p.getString(key,"[]"));}catch(Exception e){return new JSONArray();}}
    JSONArray queue(){return array("pending");}
    JSONArray allPending(){synchronized(LOCK){JSONArray out=queue(),inbox=array("widgetInbox");for(int i=0;i<inbox.length();i++)out.put(inbox.optJSONObject(i));return out;}}
    int pendingCount(){return allPending().length();}
    // Receiver-local durable inbox avoids holding goAsync() open behind a slow sync.
    void widgetClose(String id)throws Exception{synchronized(LOCK){
        if(!connected())throw new java.io.IOException("Connect Todoist first.");
        JSONArray inbox=array("widgetInbox"),all=allPending();if(all.length()>=PendingChanges.LIMIT||PendingChanges.hasTarget(all,id))throw new java.io.IOException("Review pending changes first.");
        JSONObject raw=PendingChanges.task(array("tasks"),id);if(raw==null)throw new java.io.IOException("Task is no longer available.");
        inbox.put(PendingChanges.close(raw,System.currentTimeMillis()));
        if(!p.edit().putString("widgetInbox",inbox.toString()).commit())throw new java.io.IOException("Could not queue task.");
    }}
    void drainWidgetInbox(String expected)throws Exception{synchronized(LOCK){requireAccount(expected);JSONArray q=queue(),inbox=array("widgetInbox");if(inbox.length()==0)return;
        for(int i=0;i<inbox.length();i++){JSONObject item=inbox.getJSONObject(i);if(!PendingChanges.hasTarget(q,PendingChanges.target(item)))q.put(item);}
        if(!p.edit().putString("pending",q.toString()).remove("widgetInbox").commit())throw new java.io.IOException("Could not save widget changes.");
    }}
    void requireAccount(String expected)throws java.io.IOException{if(expected.isEmpty()||!expected.equals(token()))throw new java.io.IOException("Todoist account changed. Sync again.");}
    void saveQueue(String expected,JSONArray q)throws Exception{synchronized(LOCK){requireAccount(expected);if(!p.edit().putString("pending",q.toString()).commit())throw new java.io.IOException("Could not save offline changes.");}}
    void append(String expected,JSONArray records)throws Exception {
        synchronized(LOCK){
            requireAccount(expected);JSONArray q=queue();
            if(records.length()+pendingCount()>PendingChanges.LIMIT)throw new java.io.IOException("Pending changes limit reached. Sync or review first.");
            for(int i=0;i<records.length();i++){JSONObject r=records.getJSONObject(i);if(PendingChanges.hasTarget(allPending(),PendingChanges.target(r))||PendingChanges.hasTarget(q,PendingChanges.target(r)))throw new java.io.IOException("Review the pending change for this task first.");q.put(r);}
            saveQueue(expected,q);
        }
    }
    void enqueueAdd(String expected,String title,String date,String project)throws Exception{append(expected,new JSONArray().put(PendingChanges.add(title,date,project,System.currentTimeMillis())));}
    void enqueueClose(String expected,String id)throws Exception{
        JSONObject t=PendingChanges.task(array("tasks"),id);if(t==null)throw new java.io.IOException("Task not in the cached list. Sync first.");append(expected,new JSONArray().put(PendingChanges.close(t,System.currentTimeMillis())));
    }
    void enqueueMove(String expected,List<Task> tasks,String date)throws Exception{
        JSONArray records=new JSONArray(),base=array("tasks");
        for(Task t:tasks){JSONObject raw=PendingChanges.task(base,t.id);if(raw==null)throw new java.io.IOException("Task not in the cached list. Sync first.");records.put(PendingChanges.move(raw,date,System.currentTimeMillis()));}
        append(expected,records);
    }
    void dismiss(String expected,String uuid)throws Exception{synchronized(LOCK){requireAccount(expected);if(!p.edit().putString("pending",PendingChanges.remove(queue(),uuid).toString()).putString("widgetInbox",PendingChanges.remove(array("widgetInbox"),uuid).toString()).commit())throw new java.io.IOException("Could not remove pending change.");}}
    void markSyncError(String expected,String error){synchronized(LOCK){if(expected.equals(token()))p.edit().putString("syncError",error).apply();}}
    boolean cached(){return p.getLong("lastSync",0)>0;}
    boolean offline(){return !p.getString("syncError","").isEmpty();}
    void cache(String expected,JSONArray tasks,JSONArray projects,JSONArray done,JSONArray q,boolean clearConfirmed)throws Exception{
        synchronized(LOCK){
            requireAccount(expected);
            SharedPreferences.Editor e=p.edit().putString("tasks",tasks.toString()).putString("projects",projects.toString()).putLong("lastSync",System.currentTimeMillis()).remove("syncError");
            if(done!=null)e.putString("done",done.toString()).putString("doneDay",StudyRules.today());
            if(clearConfirmed)e.putString("pending",PendingChanges.withoutConfirmed(q).toString());
            if(!e.commit())throw new java.io.IOException("Could not save synced tasks.");
        }
    }
    void saveResults(String expected,JSONArray q)throws Exception{
        synchronized(LOCK){
            requireAccount(expected);JSONArray done=StudyRules.today().equals(p.getString("doneDay",""))?array("done"):new JSONArray();
            for(int i=0;i<q.length();i++){JSONObject r=q.getJSONObject(i);
                if(PendingChanges.state(r).equals("confirmed")&&PendingChanges.type(r).equals("item_close")&&StudyRules.today().equals(r.optString("confirmedDay"))){
                    JSONObject snap=r.optJSONObject("snapshot");if(snap!=null&&PendingChanges.task(done,snap.optString("id"))==null)done.put(snap);
                }
            }
            SharedPreferences.Editor edits=p.edit().putString("pending",q.toString()).putString("done",done.toString()).putString("doneDay",StudyRules.today());for(int i=0;i<q.length();i++){JSONObject item=q.getJSONObject(i);if(PendingChanges.state(item).equals("confirmed")&&PendingChanges.type(item).equals("item_add")&&item.has("serverId")&&PendingChanges.target(item).equals(p.getString("selected","")))edits.putString("selected",item.optString("serverId"));}
            if(!edits.commit())throw new java.io.IOException("Could not save command results.");
        }
    }
    List<String> cards(){
        ArrayList<String> out=new ArrayList<>();JSONArray a=array("dashboardCards");for(int i=0;i<a.length();i++){String v=a.optString(i);if(DEFAULT_CARDS.contains(v)&&!out.contains(v))out.add(v);}return out.isEmpty()?new ArrayList<>(DEFAULT_CARDS):out;
    }
    void cards(List<String> values){LinkedHashSet<String> valid=new LinkedHashSet<>();for(String v:values)if(DEFAULT_CARDS.contains(v))valid.add(v);p.edit().putString("dashboardCards",new JSONArray(valid.isEmpty()?DEFAULT_CARDS:valid).toString()).apply();}
    JSONArray notes(){return array("notes");}
    void saveNote(String id,String title,String body)throws Exception{
        synchronized(LOCK){if(title.length()>100||body.length()>20000)throw new java.io.IOException("Note is too long.");
            JSONArray old=notes(),out=new JSONArray();boolean found=false;
            for(int i=0;i<old.length();i++){JSONObject n=old.getJSONObject(i);if(n.optString("id").equals(id))found=true;else out.put(n);}
            if(!id.isEmpty()&&!found)throw new java.io.IOException("Note no longer exists.");
            if(!found&&old.length()>=200)throw new java.io.IOException("Maximum 200 notes.");
            JSONObject n=PendingChanges.obj("id",found?id:UUID.randomUUID().toString(),"title",title.trim().isEmpty()?"Untitled":title.trim(),"body",body,"updated",System.currentTimeMillis());
            JSONArray next=new JSONArray().put(n);for(int i=0;i<out.length();i++)next.put(out.get(i));if(!p.edit().putString("notes",next.toString()).commit())throw new java.io.IOException("Could not save note.");
        }
    }
    void deleteNote(String id)throws Exception{synchronized(LOCK){JSONArray old=notes(),out=new JSONArray();for(int i=0;i<old.length();i++){JSONObject n=old.getJSONObject(i);if(!id.equals(n.optString("id")))out.put(n);}if(!p.edit().putString("notes",out.toString()).commit())throw new java.io.IOException("Could not delete note.");}}
    static final class Task {
        final JSONObject json; final String id,title,date,project,rawDate,pending; final JSONObject due;
        Task(JSONObject j){json=j;pending=j.optString("_pending","");id=j.optString("id");title=j.optString("content","Task");project=j.optString("project_id");due=j.optJSONObject("due");rawDate=due==null?"":due.optString("date","");String datetime=due==null?"":due.optString("datetime","");String d=rawDate.isEmpty()||rawDate.equals("null")?datetime:rawDate;date=d.length()>=10?d.substring(0,10):"";}
        boolean pending(){return !pending.isEmpty();}
        String dateLabel(){if(date.isEmpty())return "No date";if(date.equals(StudyRules.today()))return "Today";try{if(date.equals(LocalDate.now().plusDays(1).toString()))return "Tomorrow";return LocalDate.parse(date).format(java.time.format.DateTimeFormatter.ofPattern("d MMM",Locale.ENGLISH));}catch(Exception e){return date;}}
    }
    List<Task> tasks(){ArrayList<Task> l=new ArrayList<>();JSONArray a=array("tasks");try{a=PendingChanges.overlay(a,allPending());}catch(Exception ignored){}for(int i=0;i<a.length();i++){JSONObject j=a.optJSONObject(i);if(j!=null){Task t=new Task(j);if(project().isEmpty()||project().equals(t.project))l.add(t);}}l.sort(Comparator.comparing((Task t)->t.date.isEmpty()?"9999":t.date));return l;}
    List<Task> today(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty()&&t.date.compareTo(StudyRules.today())<=0)l.add(t);return l;}
    List<Task> upcoming(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty()&&t.date.compareTo(StudyRules.today())>0)l.add(t);return l;}
    List<Task> scheduled(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty())l.add(t);return l;}
    int completed(){if(!StudyRules.today().equals(p.getString("doneDay","")))return 0;Set<String> ids=new HashSet<>();JSONArray a=array("done");for(int i=0;i<a.length();i++){JSONObject j=a.optJSONObject(i);if(j!=null&&(project().isEmpty()||project().equals(j.optString("project_id"))))ids.add(j.optString("id",j.optString("task_id")));}return ids.size();}
    int percent(){int c=completed(),total=c+today().size();return total==0?0:Math.round(c*100f/total);}
    Task selected(){String id=p.getString("selected","");for(Task t:tasks())if(t.id.equals(id))return t;return null;}
    int focus(){return p.getInt("focus",50);} int rest(){return p.getInt("rest",10);}
    boolean running(){return p.getBoolean("running",false);} boolean isBreak(){return p.getBoolean("break",false);}
    long duration(){return (isBreak()?rest():focus())*60000L;}
    long left(){return Math.max(0,running()?p.getLong("end",0)-System.currentTimeMillis():p.getLong("left",duration()));}
    boolean finishIfDue(){synchronized(LOCK){if(!running()||left()>0)return false;
        SharedPreferences.Editor e=p.edit();boolean b=isBreak();
        if(!b){long n=StudyRules.today().equals(p.getString("focusDay",""))?p.getLong("focused",0):0;e.putString("focusDay",StudyRules.today()).putLong("focused",n+focus());}
        e.putBoolean("running",false).putBoolean("break",!b).putLong("left",(b?focus():rest())*60000L).apply();return true;
    }}
    void toggle(){synchronized(LOCK){finishIfDue();if(running())p.edit().putLong("left",left()).putBoolean("running",false).apply();else p.edit().putLong("end",System.currentTimeMillis()+left()).putBoolean("running",true).apply();}}
    void reset(){synchronized(LOCK){p.edit().putBoolean("running",false).putLong("left",duration()).apply();}}
    void mode(int f,int r){synchronized(LOCK){p.edit().putInt("focus",f).putInt("rest",r).putBoolean("break",false).putBoolean("running",false).putLong("left",f*60000L).apply();}}
    long focused(){return StudyRules.today().equals(p.getString("focusDay",""))?p.getLong("focused",0):0;}
}
