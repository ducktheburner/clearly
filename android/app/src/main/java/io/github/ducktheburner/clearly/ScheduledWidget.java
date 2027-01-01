package io.github.ducktheburner.clearly;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
public class ScheduledWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){StudyRuntime.checkTimer(c);Widgets.update(c,m,ids,ScheduledWidget.class);StudyRuntime.schedule(c);}
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){Widgets.update(c,m,new int[]{id},ScheduledWidget.class);}
    @Override public void onDeleted(Context c,int[] ids){for(int id:ids)new WidgetPrefs(c,id).delete();}
}
