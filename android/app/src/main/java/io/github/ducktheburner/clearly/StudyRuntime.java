package io.github.ducktheburner.clearly;
import android.Manifest;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.*;
import android.os.*;
import java.util.concurrent.*;
import java.time.*;
import java.util.*;
final class StudyRuntime {
    static final ExecutorService IO=Executors.newSingleThreadExecutor();
    static final String CHANGE="io.github.ducktheburner.clearly.CHANGED";
    static final int JOB=5517,SOON=5518;
    static void changed(Context c){Widgets.updateAll(c);c.sendBroadcast(new Intent(CHANGE).setPackage(c.getPackageName()));}
    static void schedule(Context c){
        JobScheduler j=c.getSystemService(JobScheduler.class);Store s=new Store(c);
        if(s.p.getInt("jobSchema",0)!=2){j.cancel(JOB);s.p.edit().putInt("jobSchema",2).apply();}
        // No network constraint for timer and notification summary; sync only if connected.
        if(j.getPendingJob(JOB)==null)j.schedule(new JobInfo.Builder(JOB,new ComponentName(c,ReminderJob.class)).setPersisted(true).setPeriodic(15*60*1000L).build());
        scheduleTimer(c);
    }
    static void syncSoon(Context c){
        JobScheduler j=c.getSystemService(JobScheduler.class);
        if(j.getPendingJob(SOON)==null)j.schedule(new JobInfo.Builder(SOON,new ComponentName(c,ReminderJob.class)).setMinimumLatency(1000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
    }
    static boolean network(Context c){ConnectivityManager m=c.getSystemService(ConnectivityManager.class);Network n=m.getActiveNetwork();NetworkCapabilities caps=n==null?null:m.getNetworkCapabilities(n);return caps!=null&&caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);}
    static PendingIntent open(Context c){return PendingIntent.getActivity(c,1,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static void scheduleTimer(Context c){
        Store s=new Store(c);AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,7,new Intent(c,TimerAlarmReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);if(s.running())am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,System.currentTimeMillis()+s.left(),pi);
    }
    static void timerChanged(Context c){scheduleTimer(c);changed(c);}
    static void checkTimer(Context c){
        Store s=new Store(c);boolean wasBreak=s.isBreak();
        if(s.finishIfDue()){if(LocalTime.now().getHour()>=8)notify(c,"timer",912,wasBreak?"Break khatam!":"Focus session complete! 🎉",wasBreak?"Ready ho toh next focus session start karo.":"Achha kaam! Ab thoda break le lo.");timerChanged(c);}
    }
    static boolean notify(Context c,String channel,int id,String title,String msg){
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;
        NotificationManager nm=c.getSystemService(NotificationManager.class);if(!nm.areNotificationsEnabled())return false;
        String label=channel.equals("timer")?"Focus timer":channel.equals("summary")?"Daily study summary":"Task reminders";
        nm.createNotificationChannel(new NotificationChannel(channel,label,NotificationManager.IMPORTANCE_DEFAULT));
        if(nm.getNotificationChannel(channel).getImportance()==NotificationManager.IMPORTANCE_NONE)return false;
        nm.notify(id,new Notification.Builder(c,channel).setSmallIcon(R.drawable.ic_notification).setContentTitle(title).setContentText(msg).setStyle(new Notification.BigTextStyle().bigText(msg)).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open(c)).build());return true;
    }
    static synchronized void remind(Context c,Store s){
        ZonedDateTime now=ZonedDateTime.now();if(!s.p.getBoolean("reminders",true)||!s.cached()||!StudyRules.reminderDue(now,s.p.getLong("lastReminder",0),s.p.getInt("interval",3)))return;
        // Avoid stale task nudges across dates; a current-day cache is allowed offline.
        if(!Instant.ofEpochMilli(s.p.getLong("lastSync",0)).atZone(now.getZone()).toLocalDate().equals(now.toLocalDate()))return;
        ArrayList<Store.Task> ts=new ArrayList<>();for(Store.Task t:s.today())if(!t.pending())ts.add(t);if(ts.isEmpty())return;
        String[] titles={"Padhai ka quick check-in 📚","Task list mein thoda sa kaam baaki hai","Aaj ka plan, thoda sa progress?","Clearly se ek chhota reminder","Focus ka ek aur round?"};
        long last=s.p.getLong("lastReminder",0);int index=(int)Math.floorMod(now.getDayOfYear()+now.getHour()+last/3600000L,(long)titles.length);
        StringBuilder b=new StringBuilder(ts.size()+" task"+(ts.size()==1?"":"s")+" baaki: ");for(int i=0;i<Math.min(3,ts.size());i++){if(i>0)b.append(" · ");b.append(ts.get(i).title);}if(ts.size()>3)b.append(" (+").append(ts.size()-3).append(" aur)");
        b.append(". Ready ho toh ek task se shuru karo.");if(s.offline()||!network(c))b.append(" (Last saved list)");
        if(notify(c,"tasks",913,titles[index],b.toString()))s.p.edit().putLong("lastReminder",System.currentTimeMillis()).apply();
    }
    static synchronized void summary(Context c,Store s){
        ZonedDateTime now=ZonedDateTime.now();
        if(!s.p.getBoolean("summary",true)||!StudyRules.summaryDue(now,s.p.getString("summaryDay",""),s.p.getInt("summaryMinutes",22*60)))return;
        int done=s.completed(),left=s.today().size();long focused=s.focused();
        String text=done+" tasks complete · "+left+" due tasks baaki · "+focused+" min focus.";
        if(s.pendingCount()>0)text+=" "+s.pendingCount()+" changes sync ke liye pending.";
        if(s.connected()&&(!s.cached()||s.offline()||!network(c)))text+=" Saved data.";
        text+=" Aaj ka wrap-up ho gaya. Ab aaram ka time bhi rakho!";
        if(notify(c,"summary",914,"Aaj ki study report ✨",text))s.p.edit().putString("summaryDay",now.toLocalDate().toString()).apply();
    }
}
