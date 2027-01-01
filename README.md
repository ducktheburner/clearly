<p align="center"><img src="src/clearly.png" width="96" alt="Clearly logo"></p>

# Clearly

**Clearly Alpha v3 — desktop and Android alpha releases**

| Platform | Latest alpha | Download |
| --- | --- | --- |
| Linux (Arch) | 0.3.0-3 | [Linux ZIP](https://github.com/ducktheburner/clearly/releases/tag/v0.3.0-3) |
| Windows 10/11 x64 | 0.3.0-3 | [Windows setup](https://github.com/ducktheburner/clearly/releases/tag/windows-v0.3.0-3) |
| Android 8.0+ | 0.2.0-alpha | [Android APK](https://github.com/ducktheburner/clearly/releases/tag/android-v0.2.0-alpha) |

This source snapshot contains the Linux desktop build. Windows and Android source are on the `windows-dev` and `android-dev` branches. See [INSTALL.md](INSTALL.md) for platform-specific installation notes.

A compact monochrome Todoist study workspace with a focus timer, calendar, quick notes, offline task queue, and customizable dashboard. This Linux-only alpha update retains the previous task management, single/bulk rescheduling, progress tracking and compositor-aware controls. Fresh installs ship with USER, no tasks or notes, and zero progress. No Discord or Spotify integration.

## Installation (Arch Linux)

Extract `Clearly-0.3.0-3-Arch.zip` as a normal (non-root) user, then open a terminal inside the extracted `clearly-0.3.0-3` directory.

```sh
makepkg -si
```

**If makepkg reports a permission error, run:**

```sh
bash install.sh
```

The fallback copies the recipe and source archive into a new private, user-owned temporary directory, invokes ordinary `makepkg -si` with writable build/output paths, and does not change the ownership or permissions of the downloaded source. Failed builds retain their work directory; successful builds clean it up. Do not run `sudo makepkg` or `sudo bash install.sh`. Pacman may ask for your sudo password to install dependencies or the built package.

The ZIP uses normal file modes and no explicit directory entries or archived UID/GID extra fields; your extraction tool creates the directory as your user. An unwritable extraction directory is still possible, so the fallback remains available.

Requires an up-to-date Arch system with base-devel and the existing `electron40` package (plus Node.js for build-time tests). No npm install, npm rebuild or separate Electron download is required. If makepkg is missing, use Arch's regular system upgrade workflow to install base-devel. Launch from the application menu or `clearly`. Upgrade by installing the newer package; previous display name, Todoist token (if securely saved), selected project and focus history migrate to schema 4. To uninstall, use `sudo pacman -R clearly` (local preferences and data persist).

## Rounded window corners (0.3.0-3)

Normal windows have 16 CSS pixel rounded outer corners, using a transparent native backing surface. The dashboard itself stays opaque black; maximized and fullscreen windows fill the screen with square corners. Transparent frameless windows can behave differently on different compositors, including resizing. If needed, fully quit Clearly (tray menu > Quit Clearly) and launch with `CLEARLY_SQUARE_CORNERS=1 clearly` to restore the original opaque, square native window. Live compositor rendering has not been verified.

## UI polish (0.3.0-2)

Separate rounded Pomodoro, Deep Focus and Custom buttons; taller Upcoming card and compact Completion card. Existing features and settings are unchanged.

## New features

- **Calendar:** browse months and select dates. View scheduled active tasks, plus today's completed records when available. Add a task with the selected date and open the existing rescheduling dialog. Respects the project selected in Settings.
- **Quick notes:** create, edit and delete multiple notes, with local autosave and a Save button (Ctrl+S). Notes remain on this device and are not uploaded to Todoist. They are stored in a private local JSON file, not encrypted.
- **Offline mode:** after a successful sync, active tasks, projects, sections and the day's available completion history remain accessible across restarts. Add tasks, complete/reopen cached tasks, and reschedule while offline. New and rescheduled tasks show a pending indicator; completions aren't counted as confirmed until Todoist accepts them. A task with an unresolved edit cannot be edited again until sync or review.
- **Custom dashboard:** choose which of the four existing cards to display, move the timer to the left/right, or reset the defaults. Settings persist across restarts.
- **Distraction-free focus mode:** enter from the workspace bar, retaining the current timer. Only the task and timer controls remain. Exit with the button, Esc or F11. Ordinary fullscreen remains a separate window control.
- **System tray:** open Clearly, start/pause the existing timer, enter focus mode, or quit from the tray menu. The icon is enabled by default; optionally turn on “Keep running in tray when closed” in Settings. Reopening from the launcher brings the same instance back. Requires a tray-capable desktop panel; if a tray icon is not visible, leave keep-running disabled or use the app launcher to restore the window. A complete quit ends the running timer.
- **UI scaling:** 75%, 85%, 90%, 100%, 110%, 125% or 150%, saved locally. Ctrl+plus/minus adjusts scale and Ctrl+0 resets it. The compact layout remains scrollable as necessary in small tiles without an outer dashboard scrollbar.

## Todoist and offline behavior

Connect with your own Todoist API token in Settings. Do not share the token in chat, logs or screenshots. It is encrypted using Electron safeStorage if a secure desktop keyring is available; otherwise the token is session-only and you will need to reconnect to upload previously saved changes after restarting. Saved tasks and notes are visible to your local user even without the token. Cache files contain local task details and are not encrypted; private file permissions are used. No sample data is included in the package.

The app refreshes every 45 seconds and after changes. Cached data is explicitly marked offline when a network request fails. Queue writes are persisted before sending, and use the same Todoist Sync command UUID for retries within a conservative 13-day window, so an unanswered successful add need not be applied again. Failed or potentially conflicting edits appear under Pending changes; cancel unsent changes or review and dismiss rejected entries. Recurring schedule changes are checked against freshly fetched due information before a write. Because Todoist has no conditional writes, conflicting simultaneous remote edits can still occur; review the actual task state. Do not blindly retry ambiguous changes. Switching account/token with unresolved edits is blocked; explicit Disconnect clears the cache and, after confirmation, discards pending changes. Local Quick Notes remain.

Use the checkbox to complete/reopen a task, ellipsis to reschedule one task, and **Reschedule** to select up to 100 active tasks. Timed and recurring due rules are preserved where supported by the existing date logic; ambiguous and unrecognized scheduled times are rejected rather than silently dropping schedule information. Use Todoist directly for exceptional recurrence/time formats. Completed history only covers the current day; previous-day calendar entries do not imply a full completion archive.

Pomodoro, Deep Focus and custom timers support manual breaks, pause, resume and reset. Focus history remains local. Unfinished timers do not survive a full restart.

Local settings, cache and notes normally live under `~/.config/Clearly`. To back up the workspace, close the app and privately copy that directory. Never publish cache, notes or settings files.

## KDE, Hyprland, Niri and GNOME

The existing native Wayland launcher and XWayland fallback are unchanged. KDE Plasma, Hyprland, Niri and GNOME are compatibility targets. Real panel and window behavior depends on the compositor and panel. GNOME and other desktops without tray support may require an appropriate extension/panel; Clearly never modifies desktop configuration automatically.

For Niri, the **Float / Tile** control identifies the app's own window via Niri IPC and toggles only that window. The Niri settings suppress unsupported minimize/always-on-top actions. To open floating by default, review and copy the example in `/usr/share/doc/clearly/niri-floating.kdl` into your own Niri configuration, then use `niri validate`. If IPC is unavailable, use your existing compositor shortcut. To try XWayland when native rendering is problematic: `CLEARLY_X11=1 clearly`.

## Verification and status

Alpha software. The automated Node tests cover existing renderer behavior, project grouping, migration, compositor detection, calendar, notes CRUD, private file modes, dashboard layout, queue persistence, network failures, idempotent retries, stale/recurring task handling, and mocked Electron tray/window/zoom IPC. Build archive integrity and installer staging are checked without changing system packages. A real Arch makepkg installation, live Todoist account, native Electron rendering and a live KDE/Hyprland/Niri/GNOME tray have not been tested in this environment. This is an unsigned local Arch source package, not an official AUR release. Keep a private backup of your user data before testing the alpha.

- Project: https://github.com/ducktheburner/clearly
- Todoist API: https://developer.todoist.com/api/v1/
- Electron tray: https://www.electronjs.org/docs/latest/api/tray
- Arch packaging: https://wiki.archlinux.org/title/Creating_packages
- Niri floating windows: https://niri-wm.github.io/niri/Floating-Windows.html
