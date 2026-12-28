# Clearly for Windows — 0.2.0-7 (Alpha)

Windows 10/11 (64-bit x64) installer based on the compact monochrome Linux desktop dashboard. Its HTML, styling and renderer are unchanged: Todoist tasks, single and bulk rescheduling, focus timers, progress and window controls. No Discord, Spotify, dummy tasks or personal data. Windows tweaks provide a Windows application identity, DPAPI-backed local token encryption when available and a screen-sized initial window.

## Install

Download the matching .exe from a completed Windows build or published GitHub release. Run the setup wizard to install Clearly for your user; no separate Electron, Node.js or npm installation is required. Launch Clearly from the Start menu or desktop shortcut. To remove it, use Windows Settings > Apps > Installed apps.

The alpha installer is **unsigned**. Windows may show a publisher warning. Verify the repository and SHA-256 checksum before installing; respect your device or organization's security settings. Live Todoist and varied real-PC environments still need testing.

## Build

Node.js 24 and npm required on Windows for development:
```powershell
npm install
npm test
npm run smoke
npm run dist
```
Output: `dist/Clearly-0.2.0-7-Windows-x64-Setup.exe`.

Electron 45 is used on Windows because the old Electron 40 line is past its support period. The Linux source package and Android branch are unchanged. This separate Windows development branch runs CI with a fresh profile, exercises the actual Electron renderer and uploads the installer with its SHA-256. The installer includes the Chromium/Node runtime and is substantially bigger than the native Android APK.
