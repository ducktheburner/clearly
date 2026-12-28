package io.github.ducktheburner.clearly;
import android.appwidget.*;
import android.content.*;
public class ScheduledWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){StudyRuntime.checkTimer(c);Widgets.update(c,m,ids,ScheduledWidget.class);StudyRuntime.schedule(c);}
}
