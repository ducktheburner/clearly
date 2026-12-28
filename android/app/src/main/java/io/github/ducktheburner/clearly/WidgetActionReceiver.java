package io.github.ducktheburner.clearly;
import android.content.*;
import android.os.*;
import android.widget.Toast;
public class WidgetActionReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent i){
        Context c=context.getApplicationContext();String action=i.getAction();Store s=new Store(c);
        if("toggle".equals(action)){s.toggle();StudyRuntime.timerChanged(c);}
        else if("reset".equals(action)){s.reset();StudyRuntime.timerChanged(c);}
        else if("complete".equals(action)){
            String id=i.getStringExtra("task");PendingResult result=goAsync();
            StudyRuntime.IO.execute(()->{try{Store current=new Store(c);Store.Task task=null;for(Store.Task t:current.tasks())if(t.id.equals(id)){task=t;break;}if(task!=null){TodoistClient api=new TodoistClient(current.token());api.close(task);current.markDone(task);api.sync(current);}StudyRuntime.changed(c);}
                catch(Exception e){new Handler(Looper.getMainLooper()).post(()->Toast.makeText(c,"Task update not confirmed. Open Clearly to sync.",Toast.LENGTH_LONG).show());}finally{result.finish();}});
        }
    }
}
