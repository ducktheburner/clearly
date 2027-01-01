<p align="center">
  <img src="src/clearly.png" alt="Clearly logo" width="96">
</p>

<h1 align="center">Clearly</h1>
<p align="center">A minimal study dashboard for Todoist, focused work and daily progress.</p>

<p align="center">
  <a href="https://github.com/ducktheburner/clearly/releases">Downloads</a> ·
  <a href="INSTALL.md">Installation</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

Clearly brings your studies, tasks, notes, calendar and focus timer together in a clean, opaque monochrome interface. A fresh installation starts with USER, empty task lists and 0% progress — no personal example data.

## Download Clearly

**Latest alpha releases · 2 January 2027**

| Platform | Version | Download | Release notes |
| --- | --- | --- | --- |
| Arch Linux | 0.3.0-3 | [ZIP](https://github.com/ducktheburner/clearly/releases/download/v0.3.0-3/Clearly-0.3.0-3-Arch.zip) | [Linux release](https://github.com/ducktheburner/clearly/releases/tag/v0.3.0-3) |
| Windows 10/11 (x64) | 0.3.0-3 | [Setup EXE](https://github.com/ducktheburner/clearly/releases/download/windows-v0.3.0-3/Clearly-0.3.0-3-Windows-x64-Setup.exe) | [Windows release](https://github.com/ducktheburner/clearly/releases/tag/windows-v0.3.0-3) |
| Android 8.0+ | 0.2.0-alpha | [APK](https://github.com/ducktheburner/clearly/releases/download/android-v0.2.0-alpha/Clearly-Android-0.2.0-alpha.apk) | [Android release](https://github.com/ducktheburner/clearly/releases/tag/android-v0.2.0-alpha) |

All three builds are alpha pre-releases. Download the platform-specific asset, not GitHub's automatically generated source-code ZIP. Each release includes a SHA-256 checksum file.

## Features

### Available on desktop and Android

- Todoist integration: sync tasks and projects, create and complete tasks, and reschedule tasks.
- Today's tasks, overdue tasks and upcoming schedules.
- Pomodoro (50/10), Deep Focus (90/15) and custom focus sessions.
- Daily completion percentage and focused-time tracking.
- Calendar view for scheduled tasks.
- Quick Notes, stored locally.
- Offline mode: cached tasks and queued supported edits that can sync when connectivity returns.
- Customizable dashboard.
- Minimal black-and-white design, without a visible outer scrollbar; longer lists remain scrollable.
- No Spotify or Discord integrations.

### Linux and Windows

- Dedicated distraction-free focus mode and fullscreen (F11).
- Optional system tray and close-to-tray behavior.
- Adjustable UI scaling; show/hide dashboard panels and change the timer side.
- Separate rounded timer preset buttons, larger Upcoming section and more compact Completion section.
- Rounded outer window corners in normal mode; square edges when maximized or fullscreen.
- Individual and bulk task rescheduling.
- Linux: Arch system Electron 40, Wayland/X11 support and KDE Plasma, Hyprland, Niri and GNOME compatibility targets.
- Windows: bundled Electron 45 and a per-user setup EXE; no separate runtime installation.

### Android

Native Java app for Android 8.0+, with configurable dashboard order and visibility.

| Home-screen widget | Suggested size |
| --- | --- |
| Task completion circle | 2 × 2 |
| Scheduled tasks | 4 × 3 |
| Focus timer | 4 × 2 |
| Next task | 4 × 2 |

All four widgets support launcher resizing and per-widget appearance settings, including monochrome themes and text scaling. Applicable widgets offer task filters; the scheduled widget supports up to six rows.

- Playful Hinglish reminders for incomplete due or overdue tasks every 2 or 3 hours (default 3).
- Reminders only between **08:00 and 23:59** local time.
- Configurable daily study summary notification (default 22:00).
- Notifications can be disabled. Delivery depends on Android permissions, cached task availability, scheduling and battery management.

## Installation

### Arch Linux

Download the [latest Arch ZIP](https://github.com/ducktheburner/clearly/releases/download/v0.3.0-3/Clearly-0.3.0-3-Arch.zip), extract as a normal user and open a terminal in the extracted folder:

```bash
makepkg -si
```

> [!IMPORTANT]
> If makepkg reports a write-permission or `$BUILDDIR` error, use:
>
> ```bash
> bash install.sh
> ```
>
> This can also be used as your first installation method. It builds in a fresh user-owned temporary directory without changing ownership or permissions of your extracted files. Never run either build command with sudo.

The Arch package uses system Electron 40 and standard Arch package tools. Quit any running Clearly instance (including its tray icon) before upgrading. See [INSTALL.md](INSTALL.md) for dependencies and troubleshooting.

### Windows

Download the [x64 setup EXE](https://github.com/ducktheburner/clearly/releases/download/windows-v0.3.0-3/Clearly-0.3.0-3-Windows-x64-Setup.exe), verify its checksum and follow the installer prompts. Clearly can be launched from the Start menu or desktop shortcut. Windows 10/11 x64 only.

The alpha installer is unsigned; respect your device's security settings. Real-PC installation testing remains pending.

### Android

Download the [APK](https://github.com/ducktheburner/clearly/releases/download/android-v0.2.0-alpha/Clearly-Android-0.2.0-alpha.apk), verify the checksum and follow Android's installation prompts if permitted. Add widgets through your launcher and enable reminders in Clearly's settings.

This is a debug-signed alpha, not a production-signed Play Store build. If an update has an incompatible signature, first sync pending task edits and back up any needed local data. Uninstalling removes local app data, including notes and preferences.

## Connect Todoist

1. Open Clearly's Settings.
2. Copy your own Todoist API token from your Todoist account settings.
3. Paste it into Clearly, save and sync.
4. Choose a project or all projects.

Never share your token in GitHub issues, commits, screenshots or public posts. Linux uses secure keyring storage when available; Windows uses DPAPI when available. Both have a session-only fallback. Android uses Android Keystore encryption for the token. Local notes, task caches, preferences and timer history are device-local; the cache and notes are not encrypted as a whole.

Offline task operations are limited to supported edits. Check uncertain or partially synced updates in Todoist before retrying. Desktop timer and notes data do not automatically sync to other devices.

## Source and development

| Platform | Source |
| --- | --- |
| Linux 0.3.0-3 | [Tagged release source](https://github.com/ducktheburner/clearly/tree/v0.3.0-3) |
| Windows | [windows-dev](https://github.com/ducktheburner/clearly/tree/windows-dev/windows) |
| Android | [android-dev](https://github.com/ducktheburner/clearly/tree/android-dev/android) |

The root source package on `main` is still the older desktop 0.2.0-7 snapshot. Use the latest Linux release ZIP or tagged source to build 0.3.0-3; the Windows and Android source remains on dedicated branches. See [INSTALL.md](INSTALL.md) for build commands.

## Verification and limitations

- Linux: 33 automated tests passed; archive and permission-safe installer checks passed in staging. Real Arch installation and individual compositor behavior still need testing.
- Windows: 37 automated tests and Windows CI native-window smoke checks passed; installer and SHA-256 verified. Real-PC setup and live account testing remain pending.
- Android: scheduling/calendar and offline-queue tests, APK compilation, signature and checksum verification passed. Physical-device, widget/launcher and background-notification timing tests remain pending.
- Live Todoist account interactions have not been verified for these releases.

See [CHANGELOG.md](CHANGELOG.md) for version history and [LICENSE](LICENSE) for the existing license. Clearly is an independent project, not an official Todoist client.
