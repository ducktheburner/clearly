package io.github.ducktheburner.clearly;
import android.app.job.*;
public class ReminderJob extends JobService {
    private volatile JobParameters active;
    @Override public boolean onStartJob(JobParameters p){active=p;StudyRuntime.IO.execute(()->{
        try{Store s=new Store(this);StudyRuntime.checkTimer(this);
            if(s.connected()){new TodoistClient(s.token()).sync(s);if(active==p)StudyRuntime.remind(this,s);}
            StudyRuntime.changed(this);
        }catch(Exception ignored){}finally{if(active==p){active=null;jobFinished(p,false);}}
    });return true;}
    @Override public boolean onStopJob(JobParameters p){active=null;return true;}
}
