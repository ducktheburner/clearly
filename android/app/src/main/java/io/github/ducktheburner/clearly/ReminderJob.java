package io.github.ducktheburner.clearly;
import android.app.job.*;
import java.util.concurrent.ConcurrentHashMap;
public class ReminderJob extends JobService {
    private final ConcurrentHashMap<Integer,JobParameters> active=new ConcurrentHashMap<>();
    @Override public boolean onStartJob(JobParameters p){active.put(p.getJobId(),p);StudyRuntime.IO.execute(()->{
        try{
            Store s=new Store(this);StudyRuntime.checkTimer(this);
            if(active.get(p.getJobId())!=p)return;
            if(s.connected()&&StudyRuntime.network(this)){
                try{new TodoistClient(s.token()).sync(s);}catch(Exception ignored){}
            }
            if(active.get(p.getJobId())==p){StudyRuntime.remind(this,s);StudyRuntime.summary(this,s);StudyRuntime.changed(this);}
        }finally{if(active.remove(p.getJobId(),p))jobFinished(p,false);}
    });return true;}
    @Override public boolean onStopJob(JobParameters p){active.remove(p.getJobId(),p);return true;}
}
