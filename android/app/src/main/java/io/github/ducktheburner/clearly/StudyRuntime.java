package io.github.ducktheburner.clearly;
import android.Manifest;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import java.util.concurrent.*;
import java.time.*;
import java.util.*;
final class StudyRuntime {
    static final ExecutorService IO=Executors.newSingleThreadExecutor();
    static final String CHANGE="io.github.ducktheburner.clearly.CHANGED";
    static final int JOB=5517;
    static void changed(Context c){Widgets.updateAll(c);c.sendBroadcast(new Intent(CHANGE).setPackage(c.getPackageName()));}
    static void schedule(Context c){
        JobScheduler j=c.getSystemService(JobScheduler.class);
        if(j.getPendingJob(JOB)==null)j.schedule(new JobInfo.Builder(JOB,new ComponentName(c,ReminderJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(15*60*1000L).build());
        scheduleTimer(c);
    }
    static PendingIntent open(Context c){return PendingIntent.getActivity(c,1,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static void scheduleTimer(Context c){
        Store s=new Store(c);AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,7,new Intent(c,TimerAlarmReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);if(s.running())am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,System.currentTimeMillis()+s.left(),pi);
    }
    static void timerChanged(Context c){scheduleTimer(c);changed(c);}
    static void checkTimer(Context c){
        if(new Store(c).finishIfDue()){if(LocalTime.now().getHour()>=8)notify(c,"timer",912,"Timer finished","Your next session is ready.");timerChanged(c);}
    }
    static boolean notify(Context c,String channel,int id,String title,String msg){
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;
        NotificationManager nm=c.getSystemService(NotificationManager.class);if(!nm.areNotificationsEnabled())return false;
        nm.createNotificationChannel(new NotificationChannel(channel,channel.equals("timer")?"Focus timer":"Task reminders",NotificationManager.IMPORTANCE_DEFAULT));
        if(nm.getNotificationChannel(channel).getImportance()==NotificationManager.IMPORTANCE_NONE)return false;
        nm.notify(id,new Notification.Builder(c,channel).setSmallIcon(R.drawable.ic_notification).setContentTitle(title).setContentText(msg).setStyle(new Notification.BigTextStyle().bigText(msg)).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open(c)).build());return true;
    }
    static void remind(Context c,Store s){
        if(!s.p.getBoolean("reminders",true)||!StudyRules.reminderDue(ZonedDateTime.now(),s.p.getLong("lastReminder",0),s.p.getInt("interval",3)))return;
        List<Store.Task> ts=s.today();if(ts.isEmpty())return;
        StringBuilder b=new StringBuilder("Still on your list: ");for(int i=0;i<Math.min(3,ts.size());i++){if(i>0)b.append(" · ");b.append(ts.get(i).title);}if(ts.size()>3)b.append(" (+").append(ts.size()-3).append(" more)");
        if(notify(c,"tasks",913,ts.size()+" incomplete task"+(ts.size()==1?"":"s"),b.toString()))s.p.edit().putLong("lastReminder",System.currentTimeMillis()).apply();
    }
}
