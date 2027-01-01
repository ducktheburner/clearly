package io.github.ducktheburner.clearly;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;

/** Launcher configuration activity, plus a settings entry point for already placed widgets. */
public class WidgetConfigActivity extends Activity{
    LinearLayout root;AppWidgetManager manager;int id=AppWidgetManager.INVALID_APPWIDGET_ID;boolean launcher=false;
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    TextView label(String name,int size,boolean bold){TextView v=new TextView(this);v.setText(name);v.setTextSize(size);v.setTextColor(Color.WHITE);if(bold)v.setTypeface(null,Typeface.BOLD);return v;}
    void add(View v){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(12);root.addView(v,p);}
    Button button(String title,Runnable action){Button b=new Button(this);b.setText(title);b.setAllCaps(false);b.setOnClickListener(v->action.run());return b;}
    Spinner choices(String[] labels,int selected){Spinner sp=new Spinner(this);ArrayAdapter<String> a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,labels);a.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);sp.setAdapter(a);sp.setSelection(Math.max(0,selected));return sp;}
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);setResult(RESULT_CANCELED);manager=AppWidgetManager.getInstance(this);
        launcher=AppWidgetManager.ACTION_APPWIDGET_CONFIGURE.equals(getIntent().getAction());
        id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID);
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(20),dp(20),dp(20),dp(20));root.setBackgroundColor(0xff101010);
        ScrollView scroll=new ScrollView(this);scroll.setVerticalScrollBarEnabled(false);scroll.addView(root);
        if(Build.VERSION.SDK_INT>=30){getWindow().setDecorFitsSystemWindows(false);scroll.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(safe.left,safe.top,safe.right,safe.bottom);return insets;});}else scroll.setFitsSystemWindows(true);
        setContentView(scroll);
        if(id!=AppWidgetManager.INVALID_APPWIDGET_ID){if(!WidgetPrefs.own(this,manager,id)){finish();return;}editor(id);}else if(launcher)finish();else list();
    }
    String name(AppWidgetProviderInfo info){String k=info.provider.getClassName();if(k.endsWith("ProgressWidget"))return "Completion";if(k.endsWith("ScheduledWidget"))return "Scheduled tasks";if(k.endsWith("TimerWidget"))return "Focus timer";return "Next task";}
    void list(){
        root.removeAllViews();add(label("Home-screen widgets",25,true));add(label("Long-press a widget on your launcher to resize it. Tap an installed widget below to customize it.",14,false));
        boolean any=false;
        for(Class<?> k:new Class[]{ProgressWidget.class,ScheduledWidget.class,TimerWidget.class,NextWidget.class}){
            int[] ids=manager.getAppWidgetIds(new ComponentName(this,k));for(int value:ids){if(!WidgetPrefs.own(this,manager,value))continue;any=true;add(button(name(manager.getAppWidgetInfo(value))+(ids.length>1?" · #"+value:""),()->editor(value)));}
        }
        if(!any)add(label("No Clearly widgets placed yet. Add one of the four from your launcher’s Widgets menu.",15,false));
        add(button("Done",this::finish));
    }
    void editor(int value){
        if(!WidgetPrefs.own(this,manager,value)){list();return;}
        id=value;root.removeAllViews();AppWidgetProviderInfo info=manager.getAppWidgetInfo(id);WidgetPrefs prefs=new WidgetPrefs(this,id);
        add(label(name(info)+" widget",25,true));add(label("Appearance",15,true));
        String[] themes={"charcoal","black","light"};Spinner theme=choices(new String[]{"Charcoal","Black","Light monochrome"},Arrays.asList(themes).indexOf(prefs.theme()));add(theme);
        add(label("Text / ring size",15,true));int[] scales={85,100,115};Spinner scale=choices(new String[]{"Compact","Default","Large"},prefs.scale()==85?0:prefs.scale()==115?2:1);add(scale);
        String[] scopes={"all","today","upcoming"};boolean taskWidget=info.provider.getClassName().endsWith("ScheduledWidget")||info.provider.getClassName().endsWith("NextWidget");
        Spinner scope=choices(new String[]{info.provider.getClassName().endsWith("NextWidget")?"All tasks":"All scheduled tasks","Today and overdue","Upcoming"},Arrays.asList(scopes).indexOf(prefs.scope()));
        if(taskWidget){add(label("Task selection",15,true));add(scope);}
        add(label("Sizes adapt to the launcher grid where supported. Your app’s selected Todoist project applies to widgets.",13,false));
        add(button("Save widget",()->{
            if(!WidgetPrefs.own(this,manager,id)){finish();return;}
            prefs.save(themes[theme.getSelectedItemPosition()],scales[scale.getSelectedItemPosition()],taskWidget?scopes[scope.getSelectedItemPosition()]:"all");
            Widgets.updateAll(this);setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));
            if(launcher)finish();else list();
        }));
        add(button("Cancel",()->{if(launcher)finish();else list();}));
    }
}
