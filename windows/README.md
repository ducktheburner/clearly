# Clearly for Windows — Alpha v3 (0.3.0-3)

Windows 10/11 (64-bit x64) installer based on the same Clearly 0.3.0-3 Linux dashboard: compact opaque monochrome UI, separate rounded Pomodoro / Deep Focus / Custom controls, larger Upcoming panel, smaller Completion panel, Todoist tasks and rescheduling, calendar, quick notes, offline cache and queued edits, customizable dashboard, system tray, distraction-free fullscreen focus mode, and persistent UI scaling. No Spotify or Discord integration or dummy personal data.

## Install

Download the matching `Clearly-0.3.0-3-Windows-x64-Setup.exe` installer, verify the SHA-256 published with it, and run the per-user setup wizard. No separate Node.js, npm or Electron is required. Quit any previous Clearly instance from the tray before updating. Existing local preferences migrate to schema 4. Open Clearly using Start or the desktop shortcut. To remove the app use Windows Settings > Apps > Installed apps.

This alpha installer is unsigned; Windows may display a publisher warning. Respect device security settings, and verify the file before running it.

## Rounded corners

Normal windows use the same opaque dashboard and 16 CSS pixel outer corner radius as the Linux build, with an opaque Windows native window region rather than a transparent BrowserWindow. Maximized and fullscreen windows use square corners. This preserves normal fullscreen and resizing support; the shape API is experimental and corner edges can be pixel-aligned instead of exactly matching anti-aliased Linux corners. If a graphics or resizing issue occurs, fully quit Clearly and launch the installed app from PowerShell with the opaque square-corner fallback:

```powershell
$env:CLEARLY_SQUARE_CORNERS = '1'
& "$env:LOCALAPPDATA\Programs\Clearly\Clearly.exe"
```

Adjust the path if you chose a different install directory. This environment setting applies to that PowerShell session only.

## Data and functionality

- Connect Todoist using your own API token. Keep tokens private. Windows safeStorage uses the OS encryption backend when available; otherwise the token remains session-only.
- Calendar and rescheduling use the same task logic as the Linux app. Offline mode requires a successful sync, persists cached tasks and pending changes, and replays commands with stable IDs. Review conflicting or ambiguous changes before retrying.
- Quick notes remain on the PC. Cache, notes and preferences are locally readable, not encrypted as a whole. Use the Windows user profile's access controls and keep backups private. Data is generally located under `%APPDATA%\Clearly`.
- Tray and close-to-tray are optional; quitting ends an unfinished timer. Use Settings for scale and dashboard preferences. Esc/F11 exits fullscreen focus mode.
- The same renderer and styling as Linux 0.3.0-3 are used. Linux-only compositor controls are hidden on Windows. Real Todoist accounts and varied Windows graphics environments remain alpha testing targets.

## Development

Node.js 24 and npm on Windows:

```powershell
npm ci
npm test
npm run smoke
npm run dist
```

The installer packages pinned Electron 45 and the required runtime. The Windows CI job runs automated tests and actual Electron smoke checks with a disposable profile, builds an unsigned x64 NSIS installer, and stages its SHA-256 checksum. Linux and Android packages and branches are unchanged.

Output: `dist/Clearly-0.3.0-3-Windows-x64-Setup.exe`.
