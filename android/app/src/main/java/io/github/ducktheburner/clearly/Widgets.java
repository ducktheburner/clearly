package io.github.ducktheburner.clearly;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.util.*;
final class Widgets{
    static PendingIntent action(Context c,String action,String id){
        Intent i=new Intent(c,WidgetActionReceiver.class).setAction(action).setData(Uri.parse("clearly://widget/"+action+"/"+Uri.encode(id==null?"":id)));
        if(id!=null)i.putExtra("task",id);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static Bitmap ring(int percent,int fg,int track,int scale){
        Bitmap b=Bitmap.createBitmap(300,300,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);Paint p=new Paint(3);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(17*scale/100f);p.setStrokeCap(Paint.Cap.ROUND);p.setColor(track);RectF r=new RectF(25,25,275,275);c.drawOval(r,p);
        p.setColor(fg);if(percent>0)c.drawArc(r,-90,percent*3.6f,false,p);
        p.setStyle(Paint.Style.FILL);p.setTextAlign(Paint.Align.CENTER);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(70*scale/100f);c.drawText(percent+"%",150,150-(p.ascent()+p.descent())/2,p);return b;
    }
    static void updateAll(Context c){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        for(Class<?> k:new Class[]{ProgressWidget.class,ScheduledWidget.class,TimerWidget.class,NextWidget.class})update(c,m,m.getAppWidgetIds(new ComponentName(c,k)),k);
    }
    static List<Store.Task> scoped(Store s,String scope,boolean next){
        if(scope.equals("today"))return s.today();if(scope.equals("upcoming"))return s.upcoming();return next?s.tasks():s.scheduled();
    }
    static void textColor(RemoteViews v,int color,int...ids){for(int id:ids)v.setTextColor(id,color);}
    static void size(RemoteViews v,float sp,int...ids){for(int id:ids)v.setTextViewTextSize(id,TypedValue.COMPLEX_UNIT_SP,sp);}
    static void update(Context c,AppWidgetManager m,int[] ids,Class<?> k){
        if(ids.length==0)return;Store s=new Store(c);
        for(int id:ids){
            try{updateOne(c,m,id,k,s);}catch(RuntimeException e){android.util.Log.w("ClearlyWidgets","Widget refresh unavailable",e);}
        }
    }
    static void updateOne(Context c,AppWidgetManager m,int id,Class<?> k,Store s){
        WidgetPrefs prefs=new WidgetPrefs(c,id);Bundle options=m.getAppWidgetOptions(id);
        int width=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,220),height=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,150);
        if(width<=0)width=220;if(height<=0)height=150;
        int scale=prefs.scale();boolean light=prefs.theme().equals("light");int fg=light?0xff151515:0xfff5f5f5,muted=light?0xff515151:0xffbdbdbd;float factor=scale/100f;
        RemoteViews v;
        if(k==ProgressWidget.class){
            v=new RemoteViews(c.getPackageName(),R.layout.widget_progress);v.setImageViewBitmap(R.id.widget_ring,ring(s.percent(),fg,light?0xffc9c9c9:0xff3a3a3a,scale));v.setContentDescription(R.id.widget_ring,s.percent()+" percent complete");
        }else if(k==ScheduledWidget.class){
            v=new RemoteViews(c.getPackageName(),R.layout.widget_scheduled);List<Store.Task> list=scoped(s,prefs.scope(),false);
            int[] rows={R.id.row1,R.id.row2,R.id.row3,R.id.row4,R.id.row5,R.id.row6},titles={R.id.title1,R.id.title2,R.id.title3,R.id.title4,R.id.title5,R.id.title6},dates={R.id.date1,R.id.date2,R.id.date3,R.id.date4,R.id.date5,R.id.date6},checks={R.id.check1,R.id.check2,R.id.check3,R.id.check4,R.id.check5,R.id.check6};
            int max=StudyRules.widgetRows(height,scale);boolean compact=width<190;
            v.setTextViewText(R.id.widget_scheduled_label,prefs.scope().equals("today")?"Today's tasks":prefs.scope().equals("upcoming")?"Upcoming":"Scheduled tasks");
            textColor(v,fg,R.id.widget_scheduled_label);textColor(v,muted,R.id.widget_open,R.id.widget_empty);
            size(v,Math.min(16,15*factor),R.id.widget_scheduled_label);size(v,12*factor,R.id.widget_empty);
            v.setViewVisibility(R.id.widget_open,compact?View.GONE:View.VISIBLE);v.setOnClickPendingIntent(R.id.widget_open,StudyRuntime.open(c));v.setViewVisibility(R.id.widget_empty,list.isEmpty()?View.VISIBLE:View.GONE);
            for(int i=0;i<rows.length;i++){
                boolean show=i<list.size()&&i<max;v.setViewVisibility(rows[i],show?View.VISIBLE:View.GONE);
                if(show){
                    Store.Task t=list.get(i);v.setTextViewText(titles[i],t.title);v.setTextViewText(dates[i],t.pending()?"Pending":t.dateLabel());
                    v.setTextViewText(checks[i],t.pending()?"…":"□");v.setContentDescription(checks[i],t.pending()?"Pending sync":("Complete "+t.title));v.setOnClickPendingIntent(checks[i],t.pending()?StudyRuntime.open(c):action(c,"complete",t.id));
                    textColor(v,fg,titles[i],checks[i]);textColor(v,muted,dates[i]);size(v,14*factor,titles[i]);size(v,11*factor,dates[i]);size(v,22*factor,checks[i]);v.setViewVisibility(dates[i],compact&&!t.pending()?View.GONE:View.VISIBLE);
                }
            }
        }else if(k==TimerWidget.class){
            v=new RemoteViews(c.getPackageName(),R.layout.widget_timer);long left=s.left();boolean run=s.running()&&left>0;
            v.setTextViewText(R.id.widget_timer_label,s.isBreak()?"Break timer":"Focus timer");v.setViewVisibility(R.id.widget_chrono,run?View.VISIBLE:View.GONE);v.setViewVisibility(R.id.widget_time,run?View.GONE:View.VISIBLE);
            v.setChronometerCountDown(R.id.widget_chrono,true);v.setChronometer(R.id.widget_chrono,SystemClock.elapsedRealtime()+left,null,run);
            v.setTextViewText(R.id.widget_time,StudyRules.clock(left));v.setTextViewText(R.id.widget_toggle,run?"Pause":s.isBreak()?"Start break":"Start focus");v.setOnClickPendingIntent(R.id.widget_toggle,action(c,"toggle",null));v.setOnClickPendingIntent(R.id.widget_reset,action(c,"reset",null));
            float timerSize=Math.max(21,Math.min(46,Math.min(width/5f,Math.max(22,height-75))*factor));
            size(v,timerSize,R.id.widget_chrono,R.id.widget_time);size(v,Math.min(16,15*factor),R.id.widget_timer_label);size(v,Math.min(14,13*factor),R.id.widget_toggle);
            textColor(v,fg,R.id.widget_chrono,R.id.widget_time,R.id.widget_timer_label,R.id.widget_reset);textColor(v,light?Color.WHITE:0xff101010,R.id.widget_toggle);v.setInt(R.id.widget_toggle,"setBackgroundResource",light?R.drawable.widget_button_dark:R.drawable.widget_button);
        }else{
            v=new RemoteViews(c.getPackageName(),R.layout.widget_next);List<Store.Task> list=scoped(s,prefs.scope(),true);
            if(list.isEmpty()){v.setTextViewText(R.id.widget_next_title,"No pending tasks");v.setTextViewText(R.id.widget_next_date,"");v.setViewVisibility(R.id.widget_next_check,View.GONE);}
            else{Store.Task t=list.get(0);v.setTextViewText(R.id.widget_next_title,t.title);v.setTextViewText(R.id.widget_next_date,t.pending()?t.pending:t.dateLabel());v.setViewVisibility(R.id.widget_next_check,View.VISIBLE);v.setTextViewText(R.id.widget_next_check,t.pending()?"…":"□");v.setOnClickPendingIntent(R.id.widget_next_check,t.pending()?StudyRuntime.open(c):action(c,"complete",t.id));v.setContentDescription(R.id.widget_next_check,t.pending()?"Pending sync":"Complete "+t.title);}
            textColor(v,fg,R.id.widget_next_label,R.id.widget_next_title,R.id.widget_next_check);textColor(v,muted,R.id.widget_next_date);size(v,Math.min(16,15*factor),R.id.widget_next_label);size(v,Math.min(18,16*factor),R.id.widget_next_title);size(v,12*factor,R.id.widget_next_date);
        }
        int bg=light?R.drawable.widget_bg_light:prefs.theme().equals("black")?R.drawable.widget_bg_black:R.drawable.widget_bg;
        v.setInt(R.id.widget_root,"setBackgroundResource",bg);
        int padding=Math.round((k==ProgressWidget.class?7:height<130||width<190?6:12)*c.getResources().getDisplayMetrics().density);
        v.setViewPadding(R.id.widget_root,padding,padding,padding,padding);v.setOnClickPendingIntent(R.id.widget_root,StudyRuntime.open(c));m.updateAppWidget(id,v);
    }
}
