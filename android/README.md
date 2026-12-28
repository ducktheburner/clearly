# Clearly for Android — 0.1.0-alpha

Native Android companion to Clearly desktop. Android 8.0+ (API 26), monochrome opaque dashboard, no visible scrollbar. No Discord or Spotify.

- Todoist API token stored using Android Keystore; manually connect in Settings.
- Sync tasks and projects, focus selection, create/complete tasks, reschedule one or up to 100 selected tasks. Rescheduling uses the Todoist Sync API to preserve supported due times/recurrence. Check the result in Todoist after a recurring-task change.
- Pomodoro 50/10, deep focus 90/15 and custom timer; timer state survives reopening.
- Four launcher widgets: Completion (2×2), Scheduled tasks (4×3, up to 3 entries), Focus timer (4×2), Next task (4×2). Long-press the launcher and add Clearly widgets. Launcher grid sizes are approximate.
- Incomplete due-task reminders every 3 hours by default (choose 2 hours or disable), only from 08:00 to 23:59 local time. Allow notification permission in Settings. Android background scheduling is inexact and depends on device power management and connectivity. Reminders use successful sync results.
- No hardcoded user details or sample tasks. Default USER, zero progress.
- Completion includes completed tasks returned by Todoist for today and currently due/overdue tasks; when completed history is unavailable, the local completion cache is used.

## Build

JDK 17, Android SDK 35, Android Build Tools 35.0.0 and Gradle 8.10.2:
```sh
gradle -p android :app:assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

The separate android-dev branch runs a GitHub Actions build and uploads the debug APK and SHA-256 checksum. Download the artifact ZIP from a successful Actions run, extract it, and install the APK. Debug builds are for testing only; CI debug signing keys may change between runs, and a later build may require uninstalling the previous alpha first. No production release key is included. Verify the build before installing. Desktop branches, packaging and releases are independent.

## Alpha status

Compilation and pure Java logic checks are automated. Real device, launcher, Android background scheduling and live Todoist interaction require testing with a user's own account.
