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
    void saveToken(String s)throws Exception{
        if(s.equals(token()))return;
        if(s.isEmpty()){p.edit().remove("token").remove("tasks").remove("done").remove("projects").remove("project").remove("lastSync").remove("selected").apply();return;}
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(!ks.containsAlias(KEY)){
            KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
            g.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());g.generateKey();
        }
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,(javax.crypto.SecretKey)ks.getKey(KEY,null));
        String enc=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(s.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
        p.edit().putString("token",enc).remove("tasks").remove("done").remove("projects").remove("project").remove("lastSync").remove("selected").apply();
    }
    JSONArray array(String key){try{return new JSONArray(p.getString(key,"[]"));}catch(Exception e){return new JSONArray();}}
    synchronized void cache(JSONArray tasks,JSONArray projects,JSONArray done){SharedPreferences.Editor e=p.edit().putString("tasks",tasks.toString()).putString("projects",projects.toString()).putLong("lastSync",System.currentTimeMillis());if(done!=null)e.putString("done",done.toString()).putString("doneDay",StudyRules.today());e.apply();}
    static final class Task {
        final JSONObject json; final String id,title,date,project,rawDate; final JSONObject due;
        Task(JSONObject j){json=j;id=j.optString("id");title=j.optString("content","Task");project=j.optString("project_id");due=j.optJSONObject("due");rawDate=due==null?"":due.optString("date","");String datetime=due==null?"":due.optString("datetime","");String d=rawDate.isEmpty()?datetime:rawDate;date=d.length()>=10?d.substring(0,10):"";}
        String dateLabel(){if(date.isEmpty())return "No date";if(date.equals(StudyRules.today()))return "Today";try{if(date.equals(LocalDate.now().plusDays(1).toString()))return "Tomorrow";return LocalDate.parse(date).format(java.time.format.DateTimeFormatter.ofPattern("d MMM",Locale.ENGLISH));}catch(Exception e){return date;}}
    }
    List<Task> tasks(){ArrayList<Task> l=new ArrayList<>();JSONArray a=array("tasks");for(int i=0;i<a.length();i++){JSONObject j=a.optJSONObject(i);if(j!=null){Task t=new Task(j);if(project().isEmpty()||project().equals(t.project))l.add(t);}}l.sort(Comparator.comparing((Task t)->t.date.isEmpty()?"9999":t.date));return l;}
    List<Task> today(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty()&&t.date.compareTo(StudyRules.today())<=0)l.add(t);return l;}
    List<Task> upcoming(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty()&&t.date.compareTo(StudyRules.today())>0)l.add(t);return l;}
    List<Task> scheduled(){ArrayList<Task> l=new ArrayList<>();for(Task t:tasks())if(!t.date.isEmpty())l.add(t);return l;}
    int completed(){if(!StudyRules.today().equals(p.getString("doneDay","")))return 0;Set<String> ids=new HashSet<>();JSONArray a=array("done");for(int i=0;i<a.length();i++){JSONObject j=a.optJSONObject(i);if(j!=null&&(project().isEmpty()||project().equals(j.optString("project_id"))))ids.add(j.optString("id",j.optString("task_id")));}return ids.size();}
    int percent(){int c=completed(),total=c+today().size();return total==0?0:Math.round(c*100f/total);}
    synchronized void markDone(Task t){JSONArray remaining=new JSONArray();JSONArray before=array("tasks");for(int i=0;i<before.length();i++){JSONObject j=before.optJSONObject(i);if(j!=null&&!t.id.equals(j.optString("id")))remaining.put(j);}JSONArray a=StudyRules.today().equals(p.getString("doneDay",""))?array("done"):new JSONArray();a.put(t.json);p.edit().putString("tasks",remaining.toString()).putString("done",a.toString()).putString("doneDay",StudyRules.today()).apply();}
    Task selected(){String id=p.getString("selected","");for(Task t:tasks())if(t.id.equals(id))return t;return null;}
    int focus(){return p.getInt("focus",50);} int rest(){return p.getInt("rest",10);}
    boolean running(){return p.getBoolean("running",false);} boolean isBreak(){return p.getBoolean("break",false);}
    long duration(){return (isBreak()?rest():focus())*60000L;}
    long left(){return Math.max(0,running()?p.getLong("end",0)-System.currentTimeMillis():p.getLong("left",duration()));}
    synchronized boolean finishIfDue(){if(!running()||left()>0)return false;
        SharedPreferences.Editor e=p.edit();boolean b=isBreak();
        if(!b){long n=StudyRules.today().equals(p.getString("focusDay",""))?p.getLong("focused",0):0;e.putString("focusDay",StudyRules.today()).putLong("focused",n+focus());}
        e.putBoolean("running",false).putBoolean("break",!b).putLong("left",(b?focus():rest())*60000L).apply();return true;
    }
    synchronized void toggle(){finishIfDue();if(running())p.edit().putLong("left",left()).putBoolean("running",false).apply();else p.edit().putLong("end",System.currentTimeMillis()+left()).putBoolean("running",true).apply();}
    synchronized void reset(){p.edit().putBoolean("running",false).putLong("left",duration()).apply();}
    synchronized void mode(int f,int r){p.edit().putInt("focus",f).putInt("rest",r).putBoolean("break",false).putBoolean("running",false).putLong("left",f*60000L).apply();}
    long focused(){return StudyRules.today().equals(p.getString("focusDay",""))?p.getLong("focused",0):0;}
}
