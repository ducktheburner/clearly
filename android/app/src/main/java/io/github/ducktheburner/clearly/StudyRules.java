package io.github.ducktheburner.clearly;
import java.time.*;
import java.util.Locale;
public final class StudyRules {
    private StudyRules() {}
    public static String today() {return LocalDate.now().toString();}
    public static boolean reminderDue(ZonedDateTime now,long last,int hours) {
        return now.getHour()>=8 && (last<=0 || now.toInstant().toEpochMilli()-last>=hours*3600000L);
    }
    public static String clock(long ms) {
        long s=Math.max(0,(ms+999)/1000);
        return String.format(Locale.ROOT,"%02d:%02d",s/60,s%60);
    }
    public static String movedDate(String old,String requested,String zone) {
        LocalDate day=LocalDate.parse(requested);
        if(old==null || old.length()<=10) return day.toString();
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
