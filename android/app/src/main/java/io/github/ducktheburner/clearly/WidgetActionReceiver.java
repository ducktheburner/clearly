package io.github.ducktheburner.clearly;
import android.content.*;
import android.widget.Toast;
public class WidgetActionReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent i){
        Context c=context.getApplicationContext();String action=i.getAction();Store s=new Store(c);
        if("toggle".equals(action)){s.toggle();StudyRuntime.timerChanged(c);}
        else if("reset".equals(action)){s.reset();StudyRuntime.timerChanged(c);}
        else if("complete".equals(action)){
            // Persist a small local inbox record now; no network on this broadcast.
            try{s.widgetClose(i.getStringExtra("task"));StudyRuntime.changed(c);StudyRuntime.syncSoon(c);Toast.makeText(c,"Task queued for sync",Toast.LENGTH_SHORT).show();}
            catch(Exception e){Toast.makeText(c,e.getMessage()==null?"Open Clearly to review task":e.getMessage(),Toast.LENGTH_LONG).show();}
        }
    }
}
