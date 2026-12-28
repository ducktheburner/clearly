package io.github.ducktheburner.clearly;
import android.content.*;
public class TimerAlarmReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c,Intent i){StudyRuntime.checkTimer(c);StudyRuntime.scheduleTimer(c);}
}
