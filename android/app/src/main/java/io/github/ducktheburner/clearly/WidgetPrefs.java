package io.github.ducktheburner.clearly;
import android.appwidget.*;
import android.content.*;
final class WidgetPrefs {
    final SharedPreferences p;final int id;
    WidgetPrefs(Context c,int id){this.id=id;p=c.getSharedPreferences("widget_options",Context.MODE_PRIVATE);}
    String key(String name){return id+"_"+name;}
    String theme(){return p.getString(key("theme"),"charcoal");}
    int scale(){int v=p.getInt(key("scale"),100);return v==85||v==115?v:100;}
    String scope(){return p.getString(key("scope"),"all");}
    void save(String theme,int scale,String scope){p.edit().putString(key("theme"),theme).putInt(key("scale"),scale).putString(key("scope"),scope).apply();}
    void delete(){p.edit().remove(key("theme")).remove(key("scale")).remove(key("scope")).apply();}
    static boolean own(Context c,AppWidgetManager m,int id){
        AppWidgetProviderInfo info=m.getAppWidgetInfo(id);return info!=null&&info.provider!=null&&c.getPackageName().equals(info.provider.getPackageName());
    }
}
