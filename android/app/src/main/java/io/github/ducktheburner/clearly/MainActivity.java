package io.github.ducktheburner.clearly;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.json.*;

public class MainActivity extends Activity {
    static final int BG=0xff101010,PANEL=0xff191919,BORDER=0xff303030,WHITE=0xfff5f5f5,MUTED=0xffaaaaaa;
    Store store; LinearLayout root,content; ScrollView scroll; TextView time,timerLabel,focusButton,sessionTitle,status,clock; Ring timerRing; boolean busy=false,registered=false;
    String view="dashboard";YearMonth month=YearMonth.now();LocalDate selectedDate=LocalDate.now();
    final Handler handler=new Handler(Looper.getMainLooper());
    final BroadcastReceiver changes=new BroadcastReceiver(){public void onReceive(Context c,Intent i){render();}};
    final Runnable tick=new Runnable(){public void run(){StudyRuntime.checkTimer(MainActivity.this);updateClock();handler.postDelayed(this,1000);}};
    final Runnable refresh=new Runnable(){public void run(){sync(false);handler.postDelayed(this,60000);}};
    int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    GradientDrawable shape(int bg,int border,int radius){GradientDrawable d=new GradientDrawable();d.setColor(bg);d.setCornerRadius(dp(radius));if(border!=0)d.setStroke(dp(1),border);return d;}
    LinearLayout col(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);return l;}
    LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
    TextView text(String s,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);t.setIncludeFontPadding(false);if(bold)t.setTypeface(null,Typeface.BOLD);return t;}
    void add(LinearLayout l,View v,int w,int h){l.addView(v,new LinearLayout.LayoutParams(w<0?w:dp(w),h<0?h:dp(h)));}
    void gap(LinearLayout l,int h){add(l,new View(this),1,h);}
    void weight(LinearLayout l,View v){l.addView(v,new LinearLayout.LayoutParams(0,-2,1));}
    void spacer(LinearLayout l){weight(l,new View(this));}
    TextView button(String label,boolean primary,Runnable click){TextView t=text(label,13,primary?BG:WHITE,true);t.setGravity(Gravity.CENTER);t.setMinHeight(dp(44));t.setPadding(dp(12),dp(9),dp(12),dp(9));t.setBackground(shape(primary?WHITE:0xff222222,primary?0:BORDER,9));t.setClickable(true);t.setFocusable(true);t.setOnClickListener(v->click.run());return t;}
    TextView link(String label,Runnable click){TextView t=text(label,13,WHITE,true);t.setGravity(Gravity.CENTER);t.setPadding(dp(9),dp(10),dp(9),dp(10));t.setMinHeight(dp(44));t.setClickable(true);t.setFocusable(true);t.setOnClickListener(v->click.run());return t;}
    LinearLayout panel(){LinearLayout l=col();l.setPadding(dp(16),dp(16),dp(16),dp(16));l.setBackground(shape(PANEL,BORDER,16));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(12);content.addView(l,p);return l;}
    @Override public void onCreate(Bundle saved){super.onCreate(saved);store=new Store(this);getWindow().setStatusBarColor(BG);getWindow().setNavigationBarColor(BG);
        root=col();root.setBackgroundColor(BG);
        if(Build.VERSION.SDK_INT>=30){getWindow().setDecorFitsSystemWindows(false);root.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(i.left,i.top,i.right,Math.max(i.bottom,insets.getInsets(WindowInsets.Type.ime()).bottom));return insets;});}
        else root.setFitsSystemWindows(true);
        scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setVerticalScrollBarEnabled(false);scroll.setHorizontalScrollBarEnabled(false);scroll.setOverScrollMode(View.OVER_SCROLL_NEVER);
        content=col();content.setPadding(dp(16),dp(12),dp(16),dp(10));scroll.addView(content,new ScrollView.LayoutParams(-1,-2));add(root,scroll,-1,-1);setContentView(root);StudyRuntime.schedule(this);render();
    }
    @Override protected void onResume(){super.onResume();if(!registered){IntentFilter f=new IntentFilter(StudyRuntime.CHANGE);if(Build.VERSION.SDK_INT>=33)registerReceiver(changes,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(changes,f);registered=true;}StudyRuntime.checkTimer(this);StudyRuntime.summary(this,store);render();handler.post(tick);handler.post(refresh);}
    @Override protected void onPause(){super.onPause();handler.removeCallbacks(tick);handler.removeCallbacks(refresh);if(registered){unregisterReceiver(changes);registered=false;}}
    void updateClock(){if(clock!=null)clock.setText(LocalDateTime.now().format(DateTimeFormatter.ofPattern("EEE, d MMM  ·  h:mm a",Locale.ENGLISH)));if(time==null)return;time.setText(StudyRules.clock(store.left()));timerLabel.setText(store.isBreak()?"Break session":"Focus session");focusButton.setText(store.running()?"Pause":store.isBreak()?"Start break":"Start focus");timerRing.value=store.duration()==0?0:(float)store.left()/store.duration();timerRing.invalidate();}
    String syncLabel(){if(!store.connected())return "Todoist not connected";if(busy)return "Syncing…";if(store.offline())return store.cached()?"Offline · saved tasks":"Waiting for first sync";return store.cached()?"Connected to Todoist":"Connect · first sync needed";}
    void showView(String next){view=next;scroll.scrollTo(0,0);render();}
    void render(){
        if(isFinishing()||isDestroyed())return;int y=scroll.getScrollY();content.removeAllViews();time=null;timerLabel=null;focusButton=null;timerRing=null;
        LinearLayout header=row();ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.clearly);ColorMatrix gr=new ColorMatrix();gr.setSaturation(0);logo.setColorFilter(new ColorMatrixColorFilter(gr));add(header,logo,39,39);add(header,new View(this),10,1);LinearLayout brand=col();add(brand,text("Clearly",27,WHITE,true),-1,-2);status=text(syncLabel(),11,MUTED,false);gap(brand,3);add(brand,status,-1,-2);weight(header,brand);add(header,link("Settings",this::settings),-2,-2);add(content,header,-1,-2);
        gap(content,13);clock=text("",12,MUTED,false);add(content,clock,-1,-2);
        gap(content,11);LinearLayout tabs=row();String[] names={"Dashboard","Calendar","Quick notes"},keys={"dashboard","calendar","notes"};for(int i=0;i<keys.length;i++){final String key=keys[i];TextView tab=button(names[i],view.equals(key),()->showView(key));tab.setTextSize(12);tab.setPadding(dp(6),dp(8),dp(6),dp(8));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(6);tabs.addView(tab,lp);}add(content,tabs,-1,-2);gap(content,14);
        if(store.pendingCount()>0){LinearLayout pending=row();weight(pending,text(store.pendingCount()+" pending change"+(store.pendingCount()==1?"":"s"),13,MUTED,true));add(pending,link("Review",this::pendingChanges),-2,-2);add(content,pending,-1,-2);}
        if(view.equals("calendar"))calendar();
        else if(view.equals("notes"))notes();
        else {
        gap(content,9);String greeting=LocalTime.now().getHour()<12?"Good morning":LocalTime.now().getHour()<17?"Good afternoon":"Good evening";add(content,text(greeting+", "+store.user(),27,WHITE,true),-1,-2);gap(content,16);
            LinearLayout customize=row();spacer(customize);add(customize,link("Customize",this::customize),-2,-2);add(content,customize,-1,-2);
            for(String card:store.cards()){switch(card){case "focus":focusCard();break;case "tasks":todayCard();break;case "upcoming":upcomingCard();break;case "completion":completionCard();break;}}
        }
        updateClock();scroll.post(()->scroll.scrollTo(0,y));
    }
    void focusCard(){
        LinearLayout focus=panel();add(focus,text("Focus task",12,MUTED,true),-1,-2);gap(focus,7);
        Store.Task selected=store.selected();sessionTitle=text(selected==null?"Choose a task":selected.title,20,WHITE,true);sessionTitle.setOnClickListener(v->pickTask());add(focus,sessionTitle,-1,-2);add(focus,link(selected==null?"Select a task from your list":"Change task",this::pickTask),-2,-2);
        FrameLayout circle=new FrameLayout(this);int diameter=Math.min(260,Math.max(180,(int)(getResources().getDisplayMetrics().widthPixels/getResources().getDisplayMetrics().density)-80));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(dp(diameter),dp(diameter));cp.gravity=Gravity.CENTER;focus.addView(circle,cp);
        timerRing=new Ring(this,0,9);circle.addView(timerRing,new FrameLayout.LayoutParams(-1,-1));LinearLayout inner=col();inner.setGravity(Gravity.CENTER);FrameLayout.LayoutParams ip=new FrameLayout.LayoutParams(-1,-1);ip.gravity=Gravity.CENTER;circle.addView(inner,ip);
        time=text("",48,WHITE,true);time.setGravity(Gravity.CENTER);add(inner,time,-2,-2);gap(inner,6);timerLabel=text("",14,MUTED,false);add(inner,timerLabel,-2,-2);gap(inner,13);focusButton=button("Start focus",true,()->{store.toggle();StudyRuntime.timerChanged(this);updateClock();});add(inner,focusButton,-2,-2);add(inner,link("Reset",()->{store.reset();StudyRuntime.timerChanged(this);updateClock();}),-2,-2);
        gap(focus,13);LinearLayout modes=row();String[] labs={"Pomodoro\n50 / 10","Deep focus\n90 / 15","Custom\nSet duration"};for(int i=0;i<3;i++){final int n=i;boolean active=i==0&&store.focus()==50&&store.rest()==10||i==1&&store.focus()==90&&store.rest()==15||i==2&&!(store.focus()==50&&store.rest()==10)&&!(store.focus()==90&&store.rest()==15);TextView b=button(labs[i],active,()->{if(n==2)custom();else changeMode(n==0?50:90,n==0?10:15);});b.setTextSize(12);LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)mp.leftMargin=dp(5);modes.addView(b,mp);}add(focus,modes,-1,-2);
    }
    void todayCard(){
        LinearLayout today=panel();LinearLayout th=row();weight(th,text("Today's tasks",20,WHITE,true));add(th,link("Sync",()->sync(true)),-2,-2);add(th,link("+ Add",this::addTask),-2,-2);add(today,th,-1,-2);
        if(!store.connected()){add(today,text("Connect Todoist in Settings.",13,MUTED,false),-1,-2);gap(today,12);}
        List<Store.Task> list=store.today();tasks(today,list,6,"No tasks due today.");
        if(!list.isEmpty()){gap(today,8);add(today,link("Reschedule tasks",()->bulk(list)),-2,-2);}
    }
    void upcomingCard(){
        LinearLayout upcoming=panel();LinearLayout uh=row();weight(uh,text("Upcoming",20,WHITE,true));add(uh,link("View all",()->showTasks("All tasks",store.tasks())),-2,-2);add(upcoming,uh,-1,-2);tasks(upcoming,store.upcoming(),4,"Nothing scheduled.");
    }
    void completionCard(){
        LinearLayout completion=panel();add(completion,text("Completion",20,WHITE,true),-1,-2);gap(completion,15);LinearLayout stats=row();Ring percentage=new Ring(this,store.percent()/100f,8);percentage.label=store.percent()+"%";add(stats,percentage,94,94);add(stats,new View(this),15,1);LinearLayout detail=col();add(detail,text("Daily progress",16,WHITE,true),-1,-2);gap(detail,6);int completed=store.completed();add(detail,text(completed+" of "+(completed+store.today().size())+" tasks completed",13,MUTED,false),-1,-2);gap(detail,12);ProgressBar progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(100);progress.setProgress(store.percent());progress.setProgressTintList(ColorStateList.valueOf(WHITE));add(detail,progress,-1,7);gap(detail,9);add(detail,text(store.focused()+" min focused today",12,MUTED,false),-1,-2);weight(stats,detail);add(completion,stats,-1,-2);
    }
    void calendar(){
        LinearLayout cal=panel();LinearLayout head=row();add(head,link("‹",()->{month=month.minusMonths(1);selectedDate=month.atDay(1);render();}),44,44);
        TextView label=text(month.format(DateTimeFormatter.ofPattern("MMMM yyyy",Locale.ENGLISH)),20,WHITE,true);label.setGravity(Gravity.CENTER);weight(head,label);add(head,link("›",()->{month=month.plusMonths(1);selectedDate=month.atDay(1);render();}),44,44);add(cal,head,-1,-2);
        LinearLayout jump=row();spacer(jump);add(jump,link("Today",()->{month=YearMonth.now();selectedDate=LocalDate.now();render();}),-2,-2);add(cal,jump,-1,-2);
        LinearLayout weekdays=row();for(String name:new String[]{"M","T","W","T","F","S","S"}){TextView t=text(name,12,MUTED,true);t.setGravity(Gravity.CENTER);weekdays.addView(t,new LinearLayout.LayoutParams(0,dp(24),1));}add(cal,weekdays,-1,-2);
        HashMap<String,Integer> counts=new HashMap<>();for(Store.Task t:store.scheduled())counts.put(t.date,counts.getOrDefault(t.date,0)+1);
        int offset=StudyRules.firstWeekday(month),rows=(offset+month.lengthOfMonth()+6)/7;
        for(int r=0;r<rows;r++){LinearLayout week=row();for(int c=0;c<7;c++){int n=r*7+c-offset+1;LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(46),1);lp.setMargins(dp(1),dp(1),dp(1),dp(1));
            if(n<1||n>month.lengthOfMonth()){week.addView(new View(this),lp);continue;}
            LocalDate day=month.atDay(n);int count=counts.getOrDefault(day.toString(),0);boolean selected=day.equals(selectedDate),now=day.equals(LocalDate.now());
            TextView cell=text(n+(count==0?"":"\n"+count+"•"),12,selected?BG:WHITE,selected||now);cell.setGravity(Gravity.CENTER);cell.setBackground(shape(selected?WHITE:0xff222222,now&&!selected?MUTED:0,8));cell.setClickable(true);cell.setFocusable(true);cell.setContentDescription(day.toString()+", "+count+" scheduled tasks");cell.setOnClickListener(v->{selectedDate=day;render();});week.addView(cell,lp);
        }add(cal,week,-1,-2);}
        gap(cal,8);add(cal,text("Dots show scheduled tasks",11,MUTED,false),-1,-2);
        LinearLayout details=panel();LinearLayout dh=row();weight(dh,text(selectedDate.format(DateTimeFormatter.ofPattern("EEE, d MMM",Locale.ENGLISH)),19,WHITE,true));add(dh,link("+ Add",()->addTask(selectedDate.toString())),-2,-2);add(details,dh,-1,-2);
        ArrayList<Store.Task> due=new ArrayList<>();for(Store.Task t:store.scheduled())if(t.date.equals(selectedDate.toString()))due.add(t);tasks(details,due,10,"No tasks scheduled for this date.");
        if(!due.isEmpty())add(details,link("Reschedule tasks",()->bulk(due)),-2,-2);
        if(selectedDate.equals(LocalDate.now())){gap(details,8);add(details,text(store.completed()+" completed today",12,MUTED,false),-1,-2);}
    }
    void notes(){
        LinearLayout heading=row();weight(heading,text("Quick notes",23,WHITE,true));add(heading,button("+ New",true,()->editNote(null)),-2,-2);add(content,heading,-1,-2);gap(content,12);
        JSONArray all=store.notes();
        if(all.length()==0){LinearLayout p=panel();add(p,text("No notes yet",18,WHITE,true),-1,-2);gap(p,8);add(p,text("Jot down formulas, revision points or ideas. Notes stay on this phone.",14,MUTED,false),-1,-2);}
        for(int i=0;i<all.length();i++){JSONObject n=all.optJSONObject(i);if(n==null)continue;LinearLayout p=panel();LinearLayout h=row();weight(h,text(n.optString("title","Untitled"),18,WHITE,true));add(h,link("Edit",()->editNote(n)),-2,-2);add(p,h,-1,-2);
            TextView snippet=text(n.optString("body").isEmpty()?"Empty note":n.optString("body"),14,MUTED,false);snippet.setMaxLines(3);snippet.setEllipsize(android.text.TextUtils.TruncateAt.END);add(p,snippet,-1,-2);p.setOnClickListener(v->editNote(n));}
    }
    void editNote(JSONObject note){
        LinearLayout l=dialogBody();EditText title=field("Title",note==null?"":note.optString("title"),InputType.TYPE_CLASS_TEXT);title.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(100)});add(l,title,-1,-2);gap(l,8);
        EditText body=new EditText(this);body.setTextColor(WHITE);body.setHintTextColor(MUTED);body.setHint("Write something…");body.setText(note==null?"":note.optString("body"));body.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);body.setGravity(Gravity.TOP);body.setMinLines(6);body.setMaxLines(12);body.setVerticalScrollBarEnabled(false);body.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(20000)});add(l,body,-1,-2);
        ScrollView sv=new ScrollView(this);sv.setVerticalScrollBarEnabled(false);sv.addView(l);String id=note==null?"":note.optString("id");
        AlertDialog.Builder builder=new AlertDialog.Builder(this).setTitle(note==null?"New note":"Edit note").setView(sv).setPositiveButton("Save",null).setNegativeButton("Cancel",null);
        if(note!=null)builder.setNeutralButton("Delete",(d,w)->new AlertDialog.Builder(this).setTitle("Delete note?").setMessage("This removes the local note.").setPositiveButton("Delete",(a,b)->{try{store.deleteNote(id);render();}catch(Exception e){toast(e.getMessage());}}).setNegativeButton("Cancel",null).show());
        AlertDialog d=builder.create();d.setOnShowListener(x->d.getButton(-1).setOnClickListener(v->{try{store.saveNote(id,title.getText().toString(),body.getText().toString());d.dismiss();render();toast("Note saved");}catch(Exception e){toast(e.getMessage());}}));d.show();
    }
    String cardName(String k){switch(k){case "focus":return "Focus timer";case "tasks":return "Today's tasks";case "upcoming":return "Upcoming";default:return "Completion";}}
    void customize(){
        ArrayList<String> order=new ArrayList<>(store.cards());for(String k:Store.DEFAULT_CARDS)if(!order.contains(k))order.add(k);
        HashSet<String> visible=new HashSet<>(store.cards());LinearLayout l=dialogBody();
        Runnable[] draw=new Runnable[1];draw[0]=()->{l.removeAllViews();add(l,text("Choose cards and change their order.",13,MUTED,false),-1,-2);gap(l,8);
            for(int i=0;i<order.size();i++){final int at=i;String k=order.get(i);LinearLayout line=row();CheckBox enabled=new CheckBox(this);enabled.setText(cardName(k));enabled.setTextColor(WHITE);enabled.setChecked(visible.contains(k));enabled.setOnCheckedChangeListener((b,on)->{if(on)visible.add(k);else visible.remove(k);});weight(line,enabled);
                TextView up=link("↑",()->{Collections.swap(order,at,at-1);draw[0].run();});up.setEnabled(at>0);up.setAlpha(at>0?1f:.25f);add(line,up,44,44);
                TextView down=link("↓",()->{Collections.swap(order,at,at+1);draw[0].run();});down.setEnabled(at<order.size()-1);down.setAlpha(at<order.size()-1?1f:.25f);add(line,down,44,44);add(l,line,-1,-2);
            }};draw[0].run();
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Customize dashboard").setView(l).setPositiveButton("Save",null).setNeutralButton("Reset",(dialog,w)->{store.cards(Store.DEFAULT_CARDS);render();}).setNegativeButton("Cancel",null).create();d.setOnShowListener(x->d.getButton(-1).setOnClickListener(v->{ArrayList<String> selected=new ArrayList<>();for(String k:order)if(visible.contains(k))selected.add(k);if(selected.isEmpty()){toast("Keep at least one card.");return;}store.cards(selected);d.dismiss();render();}));d.show();
    }
    void pendingChanges(){
        JSONArray q=store.allPending();if(q.length()==0){toast("No pending changes.");return;}String[] labels=new String[q.length()];
        for(int i=0;i<q.length();i++){JSONObject item=q.optJSONObject(i);labels[i]=item==null?"Unknown change":item.optString("title")+" · "+PendingChanges.state(item);}
        new AlertDialog.Builder(this).setTitle("Pending changes").setItems(labels,(d,i)->{
            JSONObject item=q.optJSONObject(i);if(item==null)return;String st=PendingChanges.state(item),reason=item.optString("reason","");
            AlertDialog.Builder review=new AlertDialog.Builder(this).setTitle(item.optString("title","Task")).setMessage(st.equals("queued")?"Saved locally; will sync when connected.":st.equals("confirmed")?"Todoist accepted the change. Waiting for a fresh task list.":reason.isEmpty()?"Result not confirmed. Review the actual task before dismissing. Sync retries the same command ID.":reason).setNegativeButton("Close",null);
            if(!st.equals("confirmed"))review.setPositiveButton(st.equals("queued")?"Cancel change":"Dismiss after review",(a,b)->new AlertDialog.Builder(this).setTitle("Remove pending record?").setMessage(st.equals("queued")?"This cancels the queued edit.":"This does not undo an edit that already reached Todoist. Check the task there first.").setPositiveButton("Remove",(x,y)->dismissChange(item.optJSONObject("command").optString("uuid"))).setNegativeButton("Keep",null).show());
            review.show();
        }).setNeutralButton("Sync",(d,w)->sync(true)).setNegativeButton("Close",null).show();
    }
    void dismissChange(String uuid){
        String token=store.token();StudyRuntime.IO.execute(()->{try{store.dismiss(token,uuid);StudyRuntime.changed(this);}catch(Exception e){runOnUiThread(()->toast(e.getMessage()));}});
    }
    void tasks(LinearLayout panel,List<Store.Task> list,int max,String empty){
        if(list.isEmpty()){gap(panel,9);add(panel,text(empty,14,MUTED,false),-1,-2);gap(panel,8);return;}
        for(int i=0;i<Math.min(max,list.size());i++){
            Store.Task t=list.get(i);View line=new View(this);line.setBackgroundColor(BORDER);add(panel,line,-1,1);
            LinearLayout r=row();TextView check=link(t.pending()?"…":"□",()->complete(t));check.setEnabled(!t.pending());check.setTextSize(25);check.setContentDescription("Complete "+t.title);add(r,check,44,49);LinearLayout info=col();TextView title=text(t.title,14,WHITE,false);title.setMaxLines(2);title.setEllipsize(android.text.TextUtils.TruncateAt.END);add(info,title,-1,-2);gap(info,4);add(info,text(t.dateLabel()+(t.pending()?" · "+t.pending:""),12,MUTED,false),-1,-2);info.setOnClickListener(v->selectTask(t));weight(r,info);TextView date=link("Date",()->reschedule(Collections.singletonList(t)));date.setContentDescription("Reschedule "+t.title);date.setEnabled(!t.pending());if(t.pending())date.setAlpha(.35f);add(r,date,-2,-2);add(panel,r,-1,-2);
        }
        if(list.size()>max)add(panel,link("View "+list.size()+" tasks",()->showTasks("Tasks",list)),-2,-2);
    }
    void selectTask(Store.Task t){store.p.edit().putString("selected",t.id).apply();render();}
    void pickTask(){List<Store.Task> ts=store.tasks();if(ts.isEmpty()){toast("No tasks available. Connect Todoist or add a task.");return;}String[] names=new String[ts.size()];for(int i=0;i<ts.size();i++)names[i]=ts.get(i).title;new AlertDialog.Builder(this).setTitle("Choose a focus task").setItems(names,(d,n)->selectTask(ts.get(n))).setNegativeButton("Cancel",null).show();}
    void showTasks(String title,List<Store.Task> ts){if(ts.isEmpty()){toast("No tasks.");return;}String[] names=new String[ts.size()];for(int i=0;i<ts.size();i++)names[i]=ts.get(i).title+" · "+ts.get(i).dateLabel();new AlertDialog.Builder(this).setTitle(title).setItems(names,(d,n)->new AlertDialog.Builder(this).setTitle(ts.get(n).title).setItems(new String[]{"Set as focus task","Reschedule","Complete"},(x,k)->{if(k==0)selectTask(ts.get(n));else if(k==1)reschedule(Collections.singletonList(ts.get(n)));else complete(ts.get(n));}).show()).setNeutralButton("Reschedule multiple",(d,w)->bulk(ts)).setNegativeButton("Close",null).show();}
    void changeMode(int f,int r){if(store.running()){new AlertDialog.Builder(this).setTitle("Replace current timer?").setMessage("The current session will reset.").setPositiveButton("Replace",(d,w)->{store.mode(f,r);StudyRuntime.timerChanged(this);render();}).setNegativeButton("Keep timer",null).show();}else{store.mode(f,r);StudyRuntime.timerChanged(this);render();}}
    EditText field(String label,String value,int type){EditText e=new EditText(this);e.setHint(label);e.setText(value);e.setTextColor(WHITE);e.setHintTextColor(MUTED);e.setSingleLine(true);e.setInputType(type);return e;}
    LinearLayout dialogBody(){LinearLayout l=col();l.setPadding(dp(22),dp(8),dp(22),dp(8));return l;}
    void custom(){LinearLayout l=dialogBody();EditText f=field("Focus minutes",""+store.focus(),InputType.TYPE_CLASS_NUMBER),r=field("Break minutes",""+store.rest(),InputType.TYPE_CLASS_NUMBER);add(l,text("Focus minutes",13,MUTED,false),-1,-2);add(l,f,-1,-2);add(l,text("Break minutes",13,MUTED,false),-1,-2);add(l,r,-1,-2);AlertDialog d=new AlertDialog.Builder(this).setTitle("Custom timer").setView(l).setPositiveButton("Apply",null).setNegativeButton("Cancel",null).create();d.setOnShowListener(x->d.getButton(-1).setOnClickListener(v->{try{int a=Integer.parseInt(f.getText().toString()),b=Integer.parseInt(r.getText().toString());if(a<1||a>180||b<1||b>60)throw new Exception();d.dismiss();changeMode(a,b);}catch(Exception ex){toast("Focus: 1–180 min. Break: 1–60 min.");}}));d.show();}
    void settings(){
        LinearLayout l=dialogBody();ScrollView sv=new ScrollView(this);sv.setVerticalScrollBarEnabled(false);sv.addView(l);
        EditText name=field("Username",store.user(),InputType.TYPE_CLASS_TEXT);add(l,text("Username",13,MUTED,false),-1,-2);add(l,name,-1,-2);gap(l,12);
        add(l,text("Todoist API token",13,MUTED,false),-1,-2);EditText token=field(store.connected()?"Token saved · enter to replace":"Paste API token","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);add(l,token,-1,-2);add(l,text("Find your API token in Todoist Settings → Integrations → Developer. It stays encrypted on this phone.",12,MUTED,false),-1,-2);gap(l,10);
        JSONArray ps=store.array("projects");ArrayList<String> pn=new ArrayList<>(),pi=new ArrayList<>();pn.add("All projects");pi.add("");for(int i=0;i<ps.length();i++){JSONObject p=ps.optJSONObject(i);if(p!=null){pn.add(p.optString("name"));pi.add(p.optString("id"));}}
        add(l,text("Project",13,MUTED,false),-1,-2);Spinner projects=new Spinner(this);projects.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,pn));projects.setSelection(Math.max(0,pi.indexOf(store.project())));add(l,projects,-1,48);
        Switch reminders=new Switch(this);reminders.setText("Task reminders");reminders.setChecked(store.p.getBoolean("reminders",true));add(l,reminders,-1,48);add(l,text("8:00 AM – 11:59 PM · only incomplete due tasks",12,MUTED,false),-1,-2);
        RadioGroup interval=new RadioGroup(this);interval.setOrientation(RadioGroup.HORIZONTAL);RadioButton two=new RadioButton(this),three=new RadioButton(this);two.setId(101);two.setText("Every 2h");three.setId(102);three.setText("Every 3h");interval.addView(two);interval.addView(three);interval.check(store.p.getInt("interval",3)==2?101:102);add(l,interval,-1,-2);
        Switch summary=new Switch(this);summary.setText("Daily study summary");summary.setChecked(store.p.getBoolean("summary",true));add(l,summary,-1,48);
        int[] summaryMinutes={store.p.getInt("summaryMinutes",22*60)};
        TextView summaryTime=button("Summary time · "+LocalTime.of(summaryMinutes[0]/60,summaryMinutes[0]%60).format(DateTimeFormatter.ofPattern("h:mm a",Locale.ENGLISH)),false,()->{});
        summaryTime.setOnClickListener(v->new TimePickerDialog(this,(picker,h,m)->{if(h<8){toast("Choose a time between 8 AM and midnight.");return;}summaryMinutes[0]=h*60+m;summaryTime.setText("Summary time · "+LocalTime.of(h,m).format(DateTimeFormatter.ofPattern("h:mm a",Locale.ENGLISH)));},summaryMinutes[0]/60,summaryMinutes[0]%60,false).show());add(l,summaryTime,-1,-2);gap(l,8);
        add(l,text("Reminders are in Hinglish. Android may delay background notifications.",12,MUTED,false),-1,-2);gap(l,10);
        add(l,button("Customize home-screen widgets",false,()->startActivity(new Intent(this,WidgetConfigActivity.class))),-1,-2);
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Settings").setView(sv).setPositiveButton("Save",null).setNegativeButton("Cancel",null).setNeutralButton((store.connected()||store.cached()||store.pendingCount()>0)?"Disconnect":"",null).create();
        d.setOnShowListener(x->{if(!store.connected()&&!store.cached()&&store.pendingCount()==0)d.getButton(-3).setVisibility(View.GONE);d.getButton(-1).setOnClickListener(v->{
            try{String n=name.getText().toString().trim(),t=token.getText().toString().trim();String p=pi.get(projects.getSelectedItemPosition());if(!t.isEmpty()&&!t.equals(store.token())){store.saveToken(t);p="";}
                store.p.edit().putString("user",n.isEmpty()?"USER":n).putString("project",p).putBoolean("reminders",reminders.isChecked()).putInt("interval",interval.getCheckedRadioButtonId()==101?2:3).putBoolean("summary",summary.isChecked()).putInt("summaryMinutes",summaryMinutes[0]).apply();
                d.dismiss();StudyRuntime.changed(this);StudyRuntime.schedule(this);if(reminders.isChecked()||summary.isChecked())permission();sync(true);
            }catch(Exception ex){toast(ex.getMessage()==null?"Could not save token securely.":ex.getMessage());}
        });d.getButton(-3).setOnClickListener(v->new AlertDialog.Builder(this).setTitle("Disconnect Todoist?").setMessage("Cached tasks, pending unsynced changes and the saved token will be removed. This will not undo changes already received by Todoist. Notes stay on this device.").setPositiveButton("Disconnect",(a,b)->{try{store.saveToken("",true);d.dismiss();StudyRuntime.changed(this);render();}catch(Exception e){toast("Could not disconnect.");}}).setNegativeButton("Cancel",null).show());});d.show();
    }
    void permission(){if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},44);}
    void addTask(){addTask(StudyRules.today());}
    void addTask(String initialDate){if(!store.connected()){settings();return;}LinearLayout l=dialogBody();EditText title=field("Task name","",InputType.TYPE_CLASS_TEXT);add(l,title,-1,-2);TextView date=button(initialDate.equals(StudyRules.today())?"Today":initialDate,false,()->{});final String[] chosen={initialDate};date.setOnClickListener(v->chooseDate(s->{chosen[0]=s;date.setText(s);}));gap(l,10);add(l,date,-1,-2);AlertDialog d=new AlertDialog.Builder(this).setTitle("Add task").setView(l).setPositiveButton("Add",null).setNegativeButton("Cancel",null).create();d.setOnShowListener(x->d.getButton(-1).setOnClickListener(v->{String t=title.getText().toString().trim();if(t.isEmpty()||t.length()>500){title.setError("Enter a task name (1–500 characters)");return;}d.dismiss();String project=store.project();operate("Task added",tokenValue->store.enqueueAdd(tokenValue,t,chosen[0],project));}));d.show();}
    void complete(Store.Task task){if(!store.connected()){toast("Connect Todoist first.");return;}if(task.pending()){toast("This task has a pending change.");return;}operate("Task completed",tokenValue->store.enqueueClose(tokenValue,task.id));}
    void bulk(List<Store.Task> original){List<Store.Task> tasks=new ArrayList<>();for(Store.Task t:original)if(!t.pending())tasks.add(t);if(tasks.isEmpty()){toast("No editable tasks.");return;}String[] names=new String[tasks.size()];boolean[] chosen=new boolean[tasks.size()];for(int i=0;i<tasks.size();i++)names[i]=tasks.get(i).title+" · "+tasks.get(i).dateLabel();new AlertDialog.Builder(this).setTitle("Select tasks to reschedule").setMultiChoiceItems(names,chosen,(d,n,checked)->chosen[n]=checked).setPositiveButton("Next",(d,w)->{ArrayList<Store.Task> selected=new ArrayList<>();for(int i=0;i<chosen.length;i++)if(chosen[i])selected.add(tasks.get(i));if(selected.isEmpty())toast("Select at least one task.");else if(selected.size()>100)toast("Select at most 100 tasks at once.");else reschedule(selected);}).setNegativeButton("Cancel",null).show();}
    void reschedule(List<Store.Task> tasks){for(Store.Task task:tasks)if(task.pending()){toast("Review pending changes first.");return;}if(!store.connected()){toast("Connect Todoist first.");return;}new AlertDialog.Builder(this).setTitle("Reschedule "+tasks.size()+" task"+(tasks.size()>1?"s":"")).setItems(new String[]{"Today","Tomorrow","In 7 days","Choose date"},(d,n)->{if(n==3)chooseDate(date->confirmReschedule(tasks,date));else confirmReschedule(tasks,LocalDate.now().plusDays(n==0?0:n==1?1:7).toString());}).setNegativeButton("Cancel",null).show();}
    void confirmReschedule(List<Store.Task> tasks,String date){new AlertDialog.Builder(this).setTitle("Move to "+date+"?").setMessage("Update the due date for "+tasks.size()+" task(s) in Todoist. Existing supported time and recurrence details are retained.").setPositiveButton("Reschedule",(d,w)->operate("Rescheduled",tokenValue->store.enqueueMove(tokenValue,tasks,date))).setNegativeButton("Cancel",null).show();}
    interface DateChoice{void picked(String s);}
    void chooseDate(DateChoice callback){LocalDate d=LocalDate.now();new DatePickerDialog(this,(v,y,m,day)->callback.picked(LocalDate.of(y,m+1,day).toString()),d.getYear(),d.getMonthValue()-1,d.getDayOfMonth()).show();}
    interface QueueAction{void run(String token)throws Exception;}
    void operate(String success,QueueAction action){
        if(busy){toast("Sync in progress. Try again in a moment.");return;}
        String token=store.token();if(token.isEmpty()){toast("Connect Todoist first.");return;}busy=true;render();
        StudyRuntime.IO.execute(()->{String message;boolean queued=false;
            try{
                action.run(token);queued=true;StudyRuntime.changed(getApplicationContext());
                if(StudyRuntime.network(this)){new TodoistClient(token).sync(store);message=store.pendingCount()==0?success:"Saved. Review pending changes.";}
                else{store.markSyncError(token,"No network");StudyRuntime.syncSoon(this);message="Saved offline · will sync when connected";}
            }catch(Exception e){message=queued?"Saved locally · pending sync/review":e.getMessage()==null?"Could not save task":e.getMessage();if(queued)StudyRuntime.syncSoon(this);}
            finally{StudyRuntime.changed(getApplicationContext());}
            String result=message;runOnUiThread(()->{busy=false;render();toast(result);});
        });
    }
    void sync(boolean feedback){
        if(busy)return;String token=store.token();if(token.isEmpty()){StudyRuntime.summary(this,store);if(feedback)toast("Connect Todoist in Settings.");return;}
        if(!StudyRuntime.network(this)){store.markSyncError(token,"No network");StudyRuntime.remind(this,store);StudyRuntime.summary(this,store);render();if(feedback)toast("Offline · cached tasks available");return;}
        busy=true;if(feedback)render();StudyRuntime.IO.execute(()->{String msg=null;
            try{if(token.equals(store.token()))new TodoistClient(token).sync(store);}
            catch(Exception e){msg="Sync failed. Cached tasks remain.";if(e.getMessage()!=null&&e.getMessage().contains("token"))msg=e.getMessage();}
            finally{StudyRuntime.remind(this,store);StudyRuntime.summary(this,store);StudyRuntime.changed(getApplicationContext());}
            String error=msg;runOnUiThread(()->{busy=false;render();if(feedback)toast(error==null?(store.pendingCount()==0?"Synced":"Synced · review pending changes"):error);});
        });
    }
    void toast(String s){if(!isFinishing()&&s!=null)Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
    class Ring extends View{
        final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);float value;int width;String label;
        Ring(Context c,float v,int w){super(c);value=v;width=w;}
        protected void onDraw(Canvas c){super.onDraw(c);float sw=dp(width),r=Math.min(getWidth(),getHeight())/2f-sw/2f-1;float x=getWidth()/2f,y=getHeight()/2f;p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(sw);p.setStrokeCap(Paint.Cap.ROUND);p.setColor(0xff383838);c.drawCircle(x,y,r,p);p.setColor(WHITE);if(value>0)c.drawArc(x-r,y-r,x+r,y+r,-90,360*Math.min(1,value),false,p);if(label!=null){p.setStyle(Paint.Style.FILL);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(dp(24));p.setTextAlign(Paint.Align.CENTER);c.drawText(label,x,y-(p.ascent()+p.descent())/2,p);}}
    }
}
