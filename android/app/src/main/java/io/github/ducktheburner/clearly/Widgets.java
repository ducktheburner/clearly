package io.github.ducktheburner.clearly;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import java.util.*;
final class Widgets{
    static PendingIntent action(Context c,String action,String id){
        Intent i=new Intent(c,WidgetActionReceiver.class).setAction(action).setData(Uri.parse("clearly://widget/"+action+"/"+Uri.encode(id==null?"":id)));
        if(id!=null)i.putExtra("task",id);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static Bitmap ring(int percent){
        Bitmap b=Bitmap.createBitmap(500,500,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);Paint p=new Paint(3);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(27);p.setStrokeCap(Paint.Cap.ROUND);p.setColor(Color.rgb(55,55,55));RectF r=new RectF(45,45,455,455);c.drawOval(r,p);
        p.setColor(Color.WHITE);if(percent>0)c.drawArc(r,-90,percent*3.6f,false,p);
        p.setStyle(Paint.Style.FILL);p.setTextAlign(Paint.Align.CENTER);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(115);c.drawText(percent+"%",250,250-(p.ascent()+p.descent())/2,p);return b;
    }
    static void updateAll(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);for(Class<?> k:new Class[]{ProgressWidget.class,ScheduledWidget.class,TimerWidget.class,NextWidget.class})update(c,m,m.getAppWidgetIds(new ComponentName(c,k)),k);}
    static void update(Context c,AppWidgetManager m,int[] ids,Class<?> k){
        if(ids.length==0)return;Store s=new Store(c);RemoteViews v;
        if(k==ProgressWidget.class){v=new RemoteViews(c.getPackageName(),R.layout.widget_progress);v.setImageViewBitmap(R.id.widget_ring,ring(s.percent()));v.setContentDescription(R.id.widget_ring,s.percent()+" percent complete");}
        else if(k==ScheduledWidget.class){
            v=new RemoteViews(c.getPackageName(),R.layout.widget_scheduled);List<Store.Task> l=s.scheduled();
            int[] rows={R.id.row1,R.id.row2,R.id.row3},titles={R.id.title1,R.id.title2,R.id.title3},dates={R.id.date1,R.id.date2,R.id.date3},checks={R.id.check1,R.id.check2,R.id.check3};
            v.setViewVisibility(R.id.widget_empty,l.isEmpty()?View.VISIBLE:View.GONE);v.setOnClickPendingIntent(R.id.widget_open,StudyRuntime.open(c));
            for(int i=0;i<3;i++){v.setViewVisibility(rows[i],i<l.size()?View.VISIBLE:View.GONE);if(i<l.size()){Store.Task t=l.get(i);v.setTextViewText(titles[i],t.title);v.setTextViewText(dates[i],t.dateLabel());v.setOnClickPendingIntent(checks[i],action(c,"complete",t.id));}}
        }else if(k==TimerWidget.class){
            v=new RemoteViews(c.getPackageName(),R.layout.widget_timer);long left=s.left();boolean run=s.running()&&left>0;
            v.setTextViewText(R.id.widget_timer_label,s.isBreak()?"Break timer":"Focus timer");v.setViewVisibility(R.id.widget_chrono,run?View.VISIBLE:View.GONE);v.setViewVisibility(R.id.widget_time,run?View.GONE:View.VISIBLE);
            v.setChronometerCountDown(R.id.widget_chrono,true);v.setChronometer(R.id.widget_chrono,SystemClock.elapsedRealtime()+left,null,run);
            v.setTextViewText(R.id.widget_time,StudyRules.clock(left));v.setTextViewText(R.id.widget_toggle,run?"Pause":s.isBreak()?"Start break":"Start focus");v.setOnClickPendingIntent(R.id.widget_toggle,action(c,"toggle",null));v.setOnClickPendingIntent(R.id.widget_reset,action(c,"reset",null));
        }else{
            v=new RemoteViews(c.getPackageName(),R.layout.widget_next);List<Store.Task> l=s.tasks();if(l.isEmpty()){v.setTextViewText(R.id.widget_next_title,"No pending tasks");v.setTextViewText(R.id.widget_next_date,"");v.setViewVisibility(R.id.widget_next_check,View.GONE);}else{Store.Task t=l.get(0);v.setTextViewText(R.id.widget_next_title,t.title);v.setTextViewText(R.id.widget_next_date,t.dateLabel());v.setViewVisibility(R.id.widget_next_check,View.VISIBLE);v.setOnClickPendingIntent(R.id.widget_next_check,action(c,"complete",t.id));}
        }
        v.setOnClickPendingIntent(R.id.widget_root,StudyRuntime.open(c));m.updateAppWidget(ids,v);
    }
}
