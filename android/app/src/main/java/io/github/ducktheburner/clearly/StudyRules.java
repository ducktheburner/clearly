package io.github.ducktheburner.clearly;
import java.time.*;
import java.util.Locale;
public final class StudyRules {
    private StudyRules() {}
    public static String today() {return LocalDate.now().toString();}
    public static boolean reminderDue(ZonedDateTime now,long last,int hours) {
        return now.getHour()>=8 && (last<=0 || !now.toLocalDate().equals(Instant.ofEpochMilli(last).atZone(now.getZone()).toLocalDate()) || now.toInstant().toEpochMilli()-last>=Math.max(2,Math.min(3,hours))*3600000L);
    }
    public static boolean summaryDue(ZonedDateTime now,String lastDay,int minutes){
        return now.getHour()>=8 && now.getHour()*60+now.getMinute()>=Math.max(8*60,Math.min(1439,minutes))&&!now.toLocalDate().toString().equals(lastDay);
    }
    public static int widgetRows(int heightDp,int textScale){
        int row=Math.max(36,Math.round(40*textScale/100f));
        return Math.max(1,Math.min(6,(Math.max(76,heightDp)-52)/row));
    }
    public static int firstWeekday(java.time.YearMonth month){return month.atDay(1).getDayOfWeek().getValue()-1;}
    public static String clock(long ms) {
        long s=Math.max(0,(ms+999)/1000);
        return String.format(Locale.ROOT,"%02d:%02d",s/60,s%60);
    }
    public static String movedDate(String old,String requested,String zone) {
        LocalDate day=LocalDate.parse(requested);
        if(old==null || old.isEmpty())return day.toString();
        if(old.length()==10){LocalDate.parse(old);return day.toString();}
        if(old.length()<10)throw new IllegalArgumentException("Unrecognized due date");
        if(old.endsWith("Z") || old.matches(".*[+-][0-9]{2}:[0-9]{2}$")) {
            OffsetDateTime prev=OffsetDateTime.parse(old);
            ZoneId z=zone==null||zone.isEmpty()?prev.getOffset():ZoneId.of(zone);
            LocalDateTime local=day.atTime(prev.atZoneSameInstant(z).toLocalTime());
            if(z.getRules().getValidOffsets(local).size()!=1) throw new IllegalArgumentException("Ambiguous local time");
            return local.atZone(z).toInstant().toString();
        }
        return day.atTime(LocalDateTime.parse(old).toLocalTime()).toString();
    }
}
