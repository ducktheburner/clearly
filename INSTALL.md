# Installation

For the latest platform-specific builds and their SHA-256 checksum files, see [GitHub Releases](https://github.com/ducktheburner/clearly/releases). These are alpha pre-releases.

## Arch Linux — Clearly 0.3.0-3

Requirements: up-to-date Arch Linux, `base-devel`, standard Arch package tools, Bash, `electron40`, and Node.js for build-time checks. If needed, install the normal build tools through your regular full-system upgrade workflow:

```bash
sudo pacman -Syu --needed base-devel
```

1. Download [Clearly-0.3.0-3-Arch.zip](https://github.com/ducktheburner/clearly/releases/download/v0.3.0-3/Clearly-0.3.0-3-Arch.zip).
2. Extract as a normal user (not root), preferably into a fresh folder.
3. Open a terminal in the extracted folder containing PKGBUILD and install.sh.
4. Run:

```bash
makepkg -si
```

### Permission error? Use the included installer

If you see `You do not have write permission for the directory $BUILDDIR` or the extraction folder is read-only, run:

```bash
bash install.sh
```

This is also a valid first-choice installation method. It stages the build in a fresh user-owned private temporary directory with writable build/output paths, without changing the original extraction folder's ownership or permissions. Do not run either build command with sudo. Pacman may prompt for authentication when installing packages. Missing dependencies, network problems or unrelated build errors still require separate troubleshooting.

Verify the release ZIP using:

```bash
sha256sum -c Clearly-0.3.0-3-Arch-SHA256SUMS.txt
```

Download the matching checksum file from the [Linux release](https://github.com/ducktheburner/clearly/releases/tag/v0.3.0-3) to the same folder as the ZIP.

### Launch, upgrade and uninstall

Launch Clearly from the application menu or run `clearly`. Quit the existing app and its tray instance before upgrading. Extract the new release and use either installation command above.

```bash
sudo pacman -R clearly
```

Local user data is retained by normal package removal. Inspect any obsolete user-local Clearly launchers before removing them.

### Desktop compatibility

KDE Plasma, Hyprland, Niri and GNOME are compatibility targets. Live compositor-specific behavior has not been verified on all four. If native Wayland rendering causes an issue and XWayland is available:

```bash
CLEARLY_X11=1 clearly
```

If rounded normal-mode corners render incorrectly:

```bash
CLEARLY_SQUARE_CORNERS=1 clearly
```

Maximized and fullscreen windows use square edges by design. The normal dashboard is opaque; only the rounded outer corners use transparent backing. For Niri, use the Float / Tile control or the compositor shortcut. The optional `examples/niri-floating.kdl` rule is included for review; Clearly does not edit your compositor configuration automatically.

### Source build

Use the [v0.3.0-3 tagged source](https://github.com/ducktheburner/clearly/tree/v0.3.0-3) or the release ZIP. The root package on main is still 0.2.0-7. Build from the release package directory with the same makepkg or install.sh command.

## Windows — Clearly 0.3.0-3

Target: Windows 10/11 x64.

1. Download [Clearly-0.3.0-3-Windows-x64-Setup.exe](https://github.com/ducktheburner/clearly/releases/download/windows-v0.3.0-3/Clearly-0.3.0-3-Windows-x64-Setup.exe) and the corresponding checksum file from the [Windows release](https://github.com/ducktheburner/clearly/releases/tag/windows-v0.3.0-3).
2. Verify the SHA-256 in PowerShell:

```powershell
Get-FileHash .\Clearly-0.3.0-3-Windows-x64-Setup.exe -Algorithm SHA256
```

Expected SHA-256: `6f6f69d72d98af10f0b712c2f04bf9d5fecfb7a6c8994c06bee915479732a883`.

3. Run the EXE and follow the setup wizard. No separate Node.js, Electron or npm is required.
4. Launch from the Start menu or desktop shortcut and connect Todoist.

The installer is unsigned. Verify the expected file and respect your device security policies. Native Windows CI smoke tests passed, but real-PC installation remains pending. No 32-bit or ARM64 installer is provided.

### Update and uninstall

Quit the app, including its tray instance, and run the newer verified installer. To uninstall, use Windows Settings → Apps → Installed apps. Local settings and notes may remain.

### Rounded corners

The window uses rounded normal-mode corners and square maximized/fullscreen edges. If the rounded-corner rendering causes issues, quit Clearly and launch it with the square-corner fallback (adjust the executable path if installed elsewhere):

```powershell
$env:CLEARLY_SQUARE_CORNERS = '1'
& "$env:LOCALAPPDATA\Programs\Clearly\Clearly.exe"
```

### Development

Check out [windows-dev](https://github.com/ducktheburner/clearly/tree/windows-dev/windows) or the Windows release tag, using Node.js 24 on Windows. In the `windows/` folder:

```powershell
npm ci
npm test
npm run smoke
npm run dist
```

The installer is produced under `dist/`. It bundles Electron 45 and uses per-user NSIS packaging.

## Android — Clearly 0.2.0-alpha

Target: Android 8.0+ (API 26+).

1. Download [Clearly-Android-0.2.0-alpha.apk](https://github.com/ducktheburner/clearly/releases/download/android-v0.2.0-alpha/Clearly-Android-0.2.0-alpha.apk) and its checksum file from the [Android release](https://github.com/ducktheburner/clearly/releases/tag/android-v0.2.0-alpha).
2. Verify the SHA-256: `10db5ecf96addaead97747d1c6adcae877a366c06b19b708adbb588a682fe336`.
3. Open the APK and follow Android's installation prompts, if permitted by your device settings.
4. Connect Todoist in Clearly Settings and select a project if desired.
5. Configure reminders and daily summaries in Settings; allow notification permission if needed.
6. Long-press the launcher home screen to add a Clearly widget. Resize using your launcher's controls and use the widget configuration options to choose its appearance.

Task reminders: every 2 or 3 hours (default 3), during 08:00–23:59 local time, for incomplete due/overdue tasks when same-day cached data is available. Daily summary: configurable, default 22:00, at most once per local day. Android scheduling and battery management can delay delivery.

### Debug signing and upgrades

This APK is debug-signed. An incompatible signing key prevents in-place updates. Before removing an older alpha, sync pending offline edits and back up needed notes and settings. Uninstallation deletes local app data. Do not bypass device security restrictions.

### Development

Check out [android-dev](https://github.com/ducktheburner/clearly/tree/android-dev/android) or the Android release tag. Use JDK 17, Android SDK 35, Build Tools 35.0.0 and Gradle 8.10.2:

```bash
gradle -p android :app:testDebugUnitTest :app:assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

## Todoist and offline mode

Use your own Todoist API token in Clearly's Settings. Do not share it. Tasks sync through Todoist, but notes, timer history, dashboard preferences and cached tasks are local to each device. Offline supported edits queue for later sync: desktop supports add, complete, reopen and reschedule; Android supports add, complete and reschedule. Review uncertain changes in Todoist rather than blindly retrying; connectivity and server-side failures can affect synchronization.

See [CHANGELOG.md](CHANGELOG.md) for changes and the release notes for current verification limits.
