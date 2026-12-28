# Installation

## Arch Linux — Clearly 0.2.0-7

Prerequisites: an up-to-date Arch Linux system, `base-devel` and the normal Arch package-management tools. The recipe pulls in its declared dependencies (`electron40`, Bash, and Node.js for checks). If base-devel is missing, install it through your regular full-system upgrade workflow:

```bash
sudo pacman -Syu --needed base-devel
```

1. Download the desktop release ZIP from [Clearly 0.2.0-7](https://github.com/ducktheburner/clearly/releases/tag/v0.2.0-7).
2. Extract as a normal user, not root, preferably into a new folder.
3. Open a terminal inside the extracted `clearly-0.2.0-7` directory.
4. Install with:

```bash
makepkg -si
```

### Permission error? Use the included installer

For the error `You do not have write permission for the directory $BUILDDIR`, or if the extraction folder is read-only, run:

```bash
bash install.sh
```

This is also a valid first-choice installation method. The script creates a new user-owned private temporary directory and runs the standard makepkg command there with writable build and output paths. It does not change permissions or ownership of your extracted folder. Failed builds keep their temporary files and report the path for troubleshooting.

Never use `sudo makepkg` or `sudo bash install.sh`. Pacman may prompt for authentication during dependency or package installation. A missing dependency, network failure or other build error must be diagnosed separately; the installer addresses build-directory permissions, not every possible error.

### Start, update and uninstall

Launch from the app menu or run:

```bash
clearly
```

To update, extract the newer desktop release into a fresh directory and run `bash install.sh` or `makepkg -si` in a writable folder. To uninstall:

```bash
sudo pacman -R clearly
```

User settings are retained. If an older source installation created a user-local launcher, inspect `~/.local/bin/clearly` and `~/.local/share/applications/clearly.desktop` before removing only stale Clearly launchers.

### Wayland and Niri

KDE Plasma, Hyprland and Niri are compatibility targets; GNOME is expected to use the standard Wayland/X11 launch flow. Actual behavior depends on your compositor and has not been verified across real displays.

If native Wayland rendering causes issues and XWayland is installed:

```bash
CLEARLY_X11=1 clearly
```

On Niri, use Clearly's Float / Tile control or your compositor's configured shortcut. The optional `examples/niri-floating.kdl` rule in the source (installed under `/usr/share/doc/clearly/`) can be reviewed and copied into your Niri config. Clearly never edits compositor configuration automatically.

## Windows — Clearly 0.2.0-7

Supported target: **Windows 10/11, 64-bit (x64)**.

1. Download `Clearly-0.2.0-7-Windows-x64-Setup.exe` from [Releases](https://github.com/ducktheburner/clearly/releases) when published, or download the ZIP artifact from the [successful Windows Actions build](https://github.com/ducktheburner/clearly/actions/runs/52366743396) and extract the EXE.
2. Verify the checksum in PowerShell (from the folder containing the EXE):

```powershell
Get-FileHash .\Clearly-0.2.0-7-Windows-x64-Setup.exe -Algorithm SHA256
```

Expected SHA-256: `0f0af31a6e0bdf201802734cfaad648e733faaed496a3539e900aec244c17402`.

3. Open the EXE and follow the setup wizard to install Clearly for your user. No separate Electron, Node.js or npm is needed.
4. Start Clearly from the Start menu or desktop shortcut, then connect your own Todoist account.

The installer is unsigned. Windows may display a publisher warning. Verify the trusted repository and matching checksum, and respect any device security policies. Do not disable antivirus or bypass organizational restrictions. Real-PC setup and live Todoist testing are still pending.

### Updating and uninstalling

Run a newer verified Windows installer when available. Use Windows Settings → Apps → Installed apps to uninstall Clearly. User-local settings and timer history may remain after removal.

### Windows source build

Check out [windows-dev](https://github.com/ducktheburner/clearly/tree/windows-dev/windows). Install Node.js 24 on the development machine, open a shell in the `windows/` folder, and run:

```powershell
npm install
npm test
npm run smoke
npm run dist
```

Output: `dist/Clearly-0.2.0-7-Windows-x64-Setup.exe`. The Windows variant uses Electron 45 and per-user NSIS packaging.

## Android — Clearly 0.1.0-alpha

1. Download the Android APK from [Clearly Android Alpha v1](https://github.com/ducktheburner/clearly/releases/tag/android-v0.1.0-alpha), or download the artifact ZIP from the [verified Actions build](https://github.com/ducktheburner/clearly/actions/runs/52352348400).
2. Extract the APK if you downloaded the Actions ZIP. Check its SHA-256 against the supplied checksum if available.
3. On an Android 8.0+ device, open the APK and follow the operating system's installation prompts. Only install files from the trusted project repository.
4. Open Clearly, connect Todoist in Settings and choose a project if desired.
5. Allow notification permission if you want incomplete-task reminders.
6. Long-press the home screen and choose any of the four Clearly widgets.

Reminders run between 08:00 and 23:59 local time. Choose 2 or 3 hours or turn them off; the default is 3 hours. Background reminders may be delayed by OS scheduling or network availability, and are skipped when no due or overdue incomplete tasks remain.

This is a debug-signed alpha. If a later APK uses a different signing key, it cannot update the existing installation in place. Back up any needed local settings before uninstalling an old debug build. The app does not include a production release key.

### Android source build

Check out the `android-dev` branch. Use JDK 17, Android SDK 35, Build Tools 35.0.0 and Gradle 8.10.2:

```bash
gradle -p android :app:assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`.

See the [Android development branch](https://github.com/ducktheburner/clearly/tree/android-dev/android) for additional detail.

## Todoist

Use your own Todoist API token from your Todoist integration/developer settings. Paste it into Clearly, not into GitHub, public screenshots or chat. Linux, Windows and Android can use the same Todoist account; task updates are synced through Todoist. Local timer and preference data are separate on each device.
