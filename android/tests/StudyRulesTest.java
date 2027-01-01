package io.github.ducktheburner.clearly;
import java.time.*;
public class StudyRulesTest {
    static void check(boolean b){if(!b)throw new AssertionError();}
    public static void main(String[] a){
        ZoneId z=ZoneId.of("Asia/Kolkata");
        ZonedDateTime start=LocalDate.of(2026,12,28).atTime(8,0).atZone(z);
        check(!StudyRules.reminderDue(start.minusMinutes(1),0,3));
        check(StudyRules.reminderDue(start,0,3));
        check(!StudyRules.reminderDue(start.plusHours(2),start.toInstant().toEpochMilli(),3));
        check(StudyRules.reminderDue(start.plusHours(3),start.toInstant().toEpochMilli(),3));
        check(StudyRules.reminderDue(start.withHour(23).withMinute(59),0,2));
        check(!StudyRules.reminderDue(start.plusDays(1).withHour(0),0,2));
        check(StudyRules.clock(3000000).equals("50:00"));
        check(StudyRules.movedDate("2026-12-28","2027-01-02","").equals("2027-01-02"));
        check(StudyRules.movedDate("2026-12-28T10:30:00","2027-01-02","").equals("2027-01-02T10:30"));
        check(!StudyRules.summaryDue(start.withHour(21).withMinute(59),"",22*60));
        check(StudyRules.summaryDue(start.withHour(22),"",22*60));
        check(!StudyRules.summaryDue(start.withHour(23),start.toLocalDate().toString(),22*60));
        check(!StudyRules.summaryDue(start.plusDays(1).withHour(0),"",22*60));
        check(StudyRules.widgetRows(90,100)==1);
        check(StudyRules.widgetRows(360,100)==6);
        check(StudyRules.widgetRows(180,115)<=StudyRules.widgetRows(180,85));
        check(StudyRules.firstWeekday(YearMonth.of(2027,2))==0);
        check(StudyRules.firstWeekday(YearMonth.of(2027,1))==4);
        check(StudyRules.reminderDue(start,start.minusHours(9).toInstant().toEpochMilli(),3));
        System.out.println("StudyRules tests passed");
    }
}
