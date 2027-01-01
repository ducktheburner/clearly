# Clearly for Android — 0.2.0-alpha

Native Android companion to Clearly desktop (Android 8.0+ / API 26). A compact opaque monochrome interface with hidden scrollbars and no Spotify or Discord. New installations start with USER, no sample tasks, and zero progress.

## What's new

- Calendar: browse months, view scheduled tasks on a selected date, add or reschedule tasks.
- Quick notes: create, edit, save and delete private on-device notes. Notes are not synced to Todoist; use Save to keep edits.
- Offline mode: after connecting and syncing, cached tasks and projects remain available. Add, complete and reschedule tasks offline. Pending changes are persisted before sending, use Todoist Sync command UUIDs, and display pending states. Confirmed edits wait for refresh; unresolved or stale edits appear in Review. Check the actual Todoist state before dismissing an ambiguous edit. Updates sent by other clients can still race with Clearly because Todoist does not offer conditional writes. Keep a backup of important notes and review unsynced changes before disconnecting or reinstalling.
- Customize dashboard: show/hide and reorder the four existing panels. Calendar and Quick notes are separate views.
- Same four launcher widgets (Completion circle, Scheduled tasks, Focus timer, Next task). Long-press to resize in a compatible launcher. Each installed widget has separate charcoal/black/light monochrome appearance, text/ring scale, and applicable task filter. Scheduled task row count adapts to available size (up to six). Configure when adding or via Settings → Customize home-screen widgets. Launcher grid limits apply.
- Hinglish task reminders with rotating friendly wording and up to three incomplete task names; choose 2h, 3h or disable. Quiet hours are midnight to 8 AM local time. Offline reminders only use a same-day saved list, explicitly identified as saved data.
- Daily Hinglish study summary with tasks completed, remaining due tasks, pending sync edits and focused minutes. Default 10 PM local time, adjustable or disabled in Settings. It is sent once per local day, never outside 8 AM–11:59 PM. Android's background jobs and alarms are inexact and can be delayed by power management and device settings.

## Existing features

Connect your Todoist account with your own API token in Settings. The token is encrypted with Android Keystore; tasks, notes, cache and widget preferences are private app data but not encrypted as a whole. No separate server is used. Manual sync, projects, single and bulk rescheduling, selected focus task, Pomodoro 50/10, Deep Focus 90/15, and custom timer remain. A completed pending edit is counted only after Todoist confirms it. Recurrence and supported due times are preserved; unusual due-date formats should be reviewed in Todoist. Fullscreen desktop controls are not part of Android.

## Installation and testing

Download the matching APK and verify its SHA-256. This is a debug-signed alpha, not a Play Store release. The previous CI debug signing key is not available; an update over the previous APK may fail with a signature mismatch. If so, back up any local data and finish pending sync changes before uninstalling the old alpha and installing this one. Uninstall deletes local app data, including notes and settings; Todoist data remains in Todoist. Respect your device's security settings.

The `android-dev` branch builds using JDK 17, Android SDK/Build Tools 35, and Gradle 8.10.2:
```sh
gradle -p android :app:testDebugUnitTest :app:assembleDebug
```

CI runs pure Java scheduling/calendar/resize-rule tests and JVM queue tests, compiles the APK, checks its debug signature, and uploads the APK plus SHA-256. Real devices, varied launchers, notification delivery timing and live Todoist accounts still need testing. Linux and Windows releases are unchanged.
