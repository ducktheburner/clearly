<p align="center">
  <img src="src/clearly.png" alt="Clearly logo" width="96">
</p>

<h1 align="center">Clearly</h1>
<p align="center">A minimal study dashboard for Todoist, focused work and daily progress.</p>

<p align="center">
  <a href="https://github.com/ducktheburner/clearly/releases">Downloads</a> ·
  <a href="INSTALL.md">Installation</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/ducktheburner/clearly/tree/windows-dev/windows">Windows source</a> ·
  <a href="https://github.com/ducktheburner/clearly/tree/android-dev/android">Android source</a>
</p>

## Overview

Clearly brings your study tasks, focus timer and daily progress into one distraction-free dashboard. It uses a compact, opaque black-and-white interface, without decorative images, transparency or visible scrollbars. Longer task lists can still scroll when needed.

| Platform | Version | Status |
| --- | --- | --- |
| Arch Linux | **0.2.0-7 — Alpha v2** | Compact monochrome desktop |
| Windows 10/11 (x64) | **0.2.0-7 — Alpha v2** | Compact monochrome desktop, EXE installer |
| Android 8.0+ | **0.1.0-alpha — Alpha v1** | Native Android test build |

## Features

- Connect your own Todoist account using an API token and choose a project or all projects.
- Sync today's tasks, overdue tasks and upcoming scheduled tasks.
- Add and complete tasks; reschedule individual tasks or up to 100 selected tasks at once.
- Pomodoro (50/10), Deep Focus (90/15) and custom focus sessions.
- Daily task completion percentage and focused-time tracking.
- Clean initial state: USER, empty task lists and 0% progress.
- No Discord or Spotify integrations.

### Arch Linux

- Electron 40 using Arch's system Electron package.
- Compact opaque monochrome dashboard and separate window controls.
- Minimize, maximize/restore, close and fullscreen (F11).
- KDE Plasma, Hyprland and Niri compatibility targets. GNOME is expected to use the same Wayland/X11 launch path.
- Native Wayland support, with an XWayland fallback.
- Niri Float / Tile control and optional floating configuration example.

Desktop compositor behavior has not been tested on each real desktop environment.

### Windows

- Same compact opaque monochrome dashboard and core features as the Linux release.
- Supported Electron 45 runtime bundled in a standalone x64 setup executable.
- Windows-specific app identity, app-menu and desktop shortcuts, screen-adaptive window size and secure local token storage using Windows DPAPI when available.
- No separate Node.js, npm or Electron installation required.

The Windows alpha passed 23 automated tests and a live Electron startup smoke test on a Windows GitHub Actions runner. The installer was built and its checksum verified; real-PC installation and live-account testing remain pending.

### Android

The native Java companion has the same core task and focus features without a heavyweight cross-platform runtime. Its four launcher widgets are:

| Widget | Suggested home-screen size |
| --- | --- |
| Task completion circle | 2 × 2 |
| Scheduled tasks | 4 × 3 |
| Focus timer | 4 × 2 |
| Next task | 4 × 2 |

Task reminders are configurable at 2-hour or 3-hour intervals (3 hours by default) and can be disabled. They show due or overdue incomplete tasks only, between **08:00 and 23:59** local time. Android background scheduling and battery management may delay delivery. Notification permission and a successful Todoist sync are required.

## Installation

### Arch Linux

Download [Clearly 0.2.0-7 for Arch Linux](https://github.com/ducktheburner/clearly/releases/tag/v0.2.0-7) from its release Assets. Extract it as your normal user and open a terminal in the extracted folder:

```bash
makepkg -si
```

> [!IMPORTANT]
> If makepkg reports a write-permission error for `$BUILDDIR`, run:
>
> ```bash
> bash install.sh
> ```
>
> You can also use this permission-safe installer from the start. It builds in a fresh user-owned temporary directory without changing the extracted folder's permissions. Do not run makepkg or install.sh with sudo.

The package requires Arch's `electron40`, Bash and normal package-building tools; Node.js runs the build-time tests. There is no npm/Electron download step. Open Clearly from the application menu after installation.

For dependencies, upgrades, uninstalling and compositor troubleshooting, see [INSTALL.md](INSTALL.md).

### Windows 10/11 (64-bit)

Download `Clearly-0.2.0-7-Windows-x64-Setup.exe` from [Releases](https://github.com/ducktheburner/clearly/releases) when published, or extract the setup EXE from the [successful Windows Actions build](https://github.com/ducktheburner/clearly/actions/runs/52366743396). Verify the SHA-256 checksum and run the setup wizard. Launch Clearly from the Start menu or desktop shortcut.

**Alpha notice:** The installer is unsigned, so Windows may display a publisher warning. Only use the trusted repository and respect your device's security settings. Windows x64 only; ARM64 and 32-bit builds are not provided.

### Android

Download the APK from [Clearly Android Alpha v1](https://github.com/ducktheburner/clearly/releases/tag/android-v0.1.0-alpha), or get it from the [successful Android Actions build](https://github.com/ducktheburner/clearly/actions/runs/52352348400). Extract the Actions artifact ZIP if needed, open the APK on your Android device and follow Android's prompts.

Open Clearly and connect Todoist. To add widgets, long-press your launcher home screen and select Clearly. Enable reminders and allow notification permission in Settings.

**Alpha notice:** The APK is debug-signed, not a production-signed Play Store build. Future CI builds may use a different debug key. The minimum supported Android API is 26 (Android 8.0).

## Connect Todoist

1. Open Settings inside Clearly.
2. Copy your Todoist API token from your Todoist account's integration/developer settings.
3. Paste the token into Clearly and save; then sync.
4. Choose a project if desired.

Do not publish API tokens, private task data or credentials in GitHub commits, issues or screenshots. On Linux, secure token storage depends on the available keyring; without one, the token is session-only. Windows uses DPAPI through Electron safeStorage when available, with a session-only fallback. Android stores its token using Android Keystore encryption.

Rescheduling sends due-date updates to Todoist and attempts to preserve supported timed/recurring schedules. Verify any uncertain or partial update in Todoist before retrying.

## Development

Arch package: run `makepkg -si` in the extracted release source-package folder to build and run its checks.

Windows source and automated build workflow are on the [windows-dev branch](https://github.com/ducktheburner/clearly/tree/windows-dev/windows). From its `windows/` folder, with Node.js 24 on Windows:

```powershell
npm install
npm test
npm run smoke
npm run dist
```

Android source and automated build workflow are maintained on the [android-dev branch](https://github.com/ducktheburner/clearly/tree/android-dev). The native project uses JDK 17, Android SDK 35 and Gradle 8.10.2.

## Verification and limitations

The Arch 0.2.0-7 source passed all 20 automated tests. The Windows build passed 23 automated tests, a real Electron renderer startup test on Windows CI, setup generation and SHA-256 verification. The Android alpha passed Java logic tests, APK compilation and signature verification in GitHub Actions. Live Todoist interactions, physical-device installation, Android launcher widgets, background scheduling and real compositor behavior still need testing. These are alpha builds, not production releases.

See [CHANGELOG.md](CHANGELOG.md) for changes and [LICENSE](LICENSE) for the existing source license. Todoist and its marks belong to their respective owners. Clearly is an independent project, not an official Todoist client.
