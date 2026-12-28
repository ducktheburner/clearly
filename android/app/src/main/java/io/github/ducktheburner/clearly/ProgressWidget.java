package io.github.ducktheburner.clearly;
import android.appwidget.*;
import android.content.*;
public class ProgressWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){StudyRuntime.checkTimer(c);Widgets.update(c,m,ids,ProgressWidget.class);StudyRuntime.schedule(c);}
}
