# Installing Clearly

Download the matching alpha build from [GitHub Releases](https://github.com/ducktheburner/clearly/releases). Check the SHA-256 checksum file provided with each release. These are testing builds; back up local notes, settings, and pending edits before updating.

## Arch Linux

Extract the Linux ZIP as your normal user, open a terminal inside `clearly-0.3.0-3`, and run:

```sh
makepkg -si
```

If makepkg reports a write-permission error, run `bash install.sh` instead. Never use sudo to run makepkg or the installer script itself. Linux uses the system electron40 package and regular Arch package installation. Quit any previous Clearly instance (including the tray) first. Launch from your app menu or `clearly`.

KDE Plasma, Hyprland, Niri and GNOME are compatibility targets. If native rounded windows cause issues, fully quit and launch `CLEARLY_SQUARE_CORNERS=1 clearly`. Actual compositor behavior still needs testing. Remove the package with `sudo pacman -R clearly`.

## Windows 10/11 x64

Download the setup EXE and run the per-user setup wizard. Electron is included. The installer is unsigned; verify the checksum and respect device security settings. Quit the previous running app before installing. Uninstall in Windows Settings > Apps. The Windows CI runtime tested native rounded corners, resizing, maximize/restore and fullscreen.

## Android 8.0+

Download the debug-signed APK. This is not a production Play Store release. The previous alpha may have a different CI signing key. If an in-place update reports a signature mismatch, back up local data and finish pending Todoist sync changes before uninstalling the old app, since uninstalling deletes local notes and settings. Install the new APK only on a device you have permission to manage, and respect device security settings. Android notification timing and launcher widget sizing depend on the device.
