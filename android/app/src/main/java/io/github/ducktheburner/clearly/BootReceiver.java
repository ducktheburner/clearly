package io.github.ducktheburner.clearly;
import android.content.*;
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c,Intent i){StudyRuntime.checkTimer(c);StudyRuntime.schedule(c);StudyRuntime.changed(c);}
}
