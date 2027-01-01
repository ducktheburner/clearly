package io.github.ducktheburner.clearly;

import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;

public class PendingChangesTest {
    private final long now=1700000000000L;
    JSONObject task()throws Exception{return PendingChanges.obj("id","a","content","Review","project_id","p","due",PendingChanges.obj("date","2027-01-02","is_recurring",true,"string","every day"));}
    @Test public void addUsesStableIdAndOverlaySurvivesSerialization()throws Exception{
        JSONObject add=PendingChanges.add("New task","2027-01-03","p",now);JSONArray saved=new JSONArray(new JSONArray().put(add).toString());
        assertEquals(add.getJSONObject("command").getString("uuid"),saved.getJSONObject(0).getJSONObject("command").getString("uuid"));
        JSONObject visible=PendingChanges.overlay(new JSONArray(),saved).getJSONObject(0);
        assertEquals("New task",visible.getString("content"));assertEquals("Pending sync",visible.getString("_pending"));assertEquals("2027-01-03",visible.getJSONObject("due").getString("date"));
    }
    @Test public void completionIsNotHiddenUntilConfirmed()throws Exception{
        JSONObject t=task(),close=PendingChanges.close(t,now);JSONArray active=new JSONArray().put(t),q=new JSONArray().put(close);
        assertEquals("Pending completion",PendingChanges.overlay(active,q).getJSONObject(0).getString("_pending"));
        close.put("state","confirmed");assertEquals(0,PendingChanges.overlay(active,q).length());assertEquals(0,PendingChanges.withoutConfirmed(q).length());
    }
    @Test public void moveKeepsRecurringRuleAndDetectsRemoteScheduleChange()throws Exception{
        JSONObject t=task(),move=PendingChanges.move(t,"2027-01-04",now);JSONObject due=move.getJSONObject("command").getJSONObject("args").getJSONObject("due");
        assertEquals("every day",due.getString("string"));assertTrue(due.getBoolean("is_recurring"));
        assertEquals("2027-01-04",PendingChanges.overlay(new JSONArray().put(t),new JSONArray().put(move)).getJSONObject(0).getJSONObject("due").getString("date"));
        assertEquals("",PendingChanges.validation(move,new JSONArray().put(t),now));
        t.getJSONObject("due").put("date","2027-01-03");assertFalse(PendingChanges.validation(move,new JSONArray().put(t),now).isEmpty());
    }
    @Test public void retriesExpireButFreshIdempotentCommandsKeepUuid()throws Exception{
        JSONObject add=PendingChanges.add("Practice","2027-01-04","",now).put("state","attempted").put("attemptedAt",now);
        assertEquals("",PendingChanges.validation(add,new JSONArray(),now+60000));assertFalse(PendingChanges.validation(add,new JSONArray(),now+PendingChanges.RETRY_LIMIT_MS).isEmpty());
    }
    @Test public void confirmedAddWithServerMappingDoesNotDuplicateExistingTask()throws Exception{
        JSONObject add=PendingChanges.add("Practice","2027-01-04","",now).put("state","confirmed").put("serverId","real");
        JSONArray base=new JSONArray().put(PendingChanges.obj("id","real","content","Practice"));
        assertEquals(1,PendingChanges.overlay(base,new JSONArray().put(add)).length());
    }
    @Test public void failedEditsDoNotAlterCacheAndCanBeDismissed()throws Exception{
        JSONObject t=task(),move=PendingChanges.move(t,"2027-01-04",now).put("state","failed");JSONArray q=new JSONArray().put(move);
        assertEquals("2027-01-02",PendingChanges.overlay(new JSONArray().put(t),q).getJSONObject(0).getJSONObject("due").getString("date"));
        assertEquals(0,PendingChanges.remove(q,move.getJSONObject("command").getString("uuid")).length());
        assertTrue(PendingChanges.hasTarget(q,"a"));
    }
}
