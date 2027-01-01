# Changelog

## Linux and Windows — 0.3.0-3 (Alpha v3)

Published 2 January 2027.

### Added
- Calendar view and local Quick Notes.
- Offline task cache and queued supported task edits with retry/review handling.
- Custom dashboard panel visibility and timer placement.
- System tray integration, optional close-to-tray, dedicated distraction-free focus mode and UI scaling.

### Refined
- Separate rounded Pomodoro, Deep Focus and Custom buttons.
- More space for Upcoming and a smaller Completion panel.
- Rounded outer corners in normal mode; square maximized/fullscreen windows.
- Preserved the opaque monochrome dashboard, clean initial state and Todoist workflows.
- Arch permission-safe installer retained; Windows native corner clipping and bundled runtime.

### Verification
- Linux: 33 automated tests, staged archive and permission-safe installer checks.
- Windows: 37 automated tests, native Windows window smoke tests and x64 setup generation.
- Release assets and SHA-256 checksums published. Physical Linux compositor and Windows installation testing and live Todoist checks remain pending.

## Android — 0.2.0-alpha (Alpha v2)

Published 2 January 2027.

### Added
- Calendar view and local Quick Notes.
- Offline task caching and queued supported edits.
- Dashboard panel ordering and visibility.
- Four customizable and resizable home-screen widgets: completion circle, scheduled tasks, focus timer and next task.
- Playful Hinglish incomplete-task reminders, with a configurable 2/3-hour interval during 08:00–23:59.
- Configurable daily study summary notification (default 22:00).

### Verification and limits
- Scheduling/calendar and offline-queue tests, Gradle APK compilation, signature and checksum verification passed.
- Debug-signed alpha; physical Android, launcher widget, notification timing and live Todoist testing remain pending.
- Local notes, timer history and dashboard preferences do not sync across devices.

## Windows — 0.2.0-7 (Alpha v2)

### Added
- First Windows 10/11 x64 setup EXE, with a per-user installer and Start menu/desktop shortcuts.
- Same compact opaque black-and-white desktop UI and Todoist workflow as the Linux version.
- Windows window identity and screen-adaptive startup sizing.
- Windows DPAPI-backed token encryption when available; session-only fallback otherwise.
- Separate windows-dev source branch and automated Windows build workflow.

### Build and verification
- Bundled Electron 45; separate Node.js/npm installation not needed for users.
- 23 automated tests and actual Windows Electron renderer smoke test passed.
- Installer generation, Windows executable format and SHA-256 checksum verified.

### Limitations
- Unsigned x64 alpha; Windows may show a publisher warning.
- Real-PC installation and live Todoist sync need further testing.
- No 32-bit or ARM64 installers yet.

## Linux Desktop — 0.2.0-7 (Alpha v2)

### Added
- Compact opaque monochrome dashboard.
- Dedicated fullscreen mode with F11.
- Reschedule individual tasks or bulk-reschedule up to 100 tasks to a chosen due date.
- Permission-safe `install.sh` fallback for unwritable makepkg build directories.

### Changed
- Refined minimize, maximize/restore and close controls.
- Smaller dashboard cards and spacing, without a visible outer scrollbar; overflow remains accessible.
- Simplified task and progress UI, keeping the original focus timer workflow.
- Fresh installations start with USER, no example tasks and zero progress.
- Retained native Wayland launch handling for KDE Plasma, Hyprland and Niri, plus XWayland fallback.

### Removed
- Discord integration and Spotify integration.
- Transparency and nonessential decorative imagery.

### Installation
Use `makepkg -si`, or `bash install.sh` when a build-directory permission error occurs. The latter can also be used directly.

### Verification
All 20 automated desktop tests passed. Real compositor and live-account testing remain pending.

## Android — 0.1.0-alpha (Alpha v1)

### Added
- First native Android 8.0+ Java build.
- Opaque black-and-white dashboard, without visible scrollbars.
- Todoist task syncing, project selection, task creation/completion, and individual/bulk rescheduling.
- Pomodoro, Deep Focus and custom timers with persisted timer state.
- Daily completion percentage and focus tracking.
- Four native home-screen widgets: task completion circle, scheduled tasks, focus timer and next task.
- Adjustable incomplete-task reminders every 2 or 3 hours, only between 08:00 and 23:59 local time.
- Encrypted API-token storage using Android Keystore.
- GitHub Actions debug APK compilation and signature verification on the separate android-dev branch.

### Limitations
- Debug-signed alpha, not a production-signed build.
- Real phone/launcher and live Todoist testing remain pending.
- Background reminders depend on Android scheduling, device power management, permissions and connectivity.
- Local focus history is not synchronized between desktop and Android.

## Desktop — 0.2.0-3

- Added Niri compatibility, Float / Tile control and an optional floating-window example.
- Retained existing Arch Linux/Electron 40 packaging and Todoist dashboard.

For downloads, see [GitHub Releases](https://github.com/ducktheburner/clearly/releases).
