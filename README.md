<p align="center"><img src="src/clearly.png" width="96" alt="Clearly logo"></p>

# Clearly

**Version 0.2.0-2 · Arch Linux**

A translucent study dashboard for Arch Linux (KDE Plasma and Hyprland). No example tasks, names, account credentials or school projects are shipped. A fresh launch displays USER, empty task lists and 0% daily progress. The supplied Clearly logo is installed in the system icon theme and used in the window.

## Install

Clone the repository or download the [original Arch ZIP](downloads/Clearly-0.2.0-2-Arch-Portable.zip).

```sh
git clone https://github.com/ducktheburner/clearly.git
cd clearly
makepkg -si
```

Alternatively, extract the ZIP as your normal user into a fresh folder and open a terminal in `clearly-0.2.0-2` (the folder containing PKGBUILD). Run as your normal user:

```sh
makepkg -si
```

This package explicitly depends on `electron40`, not npm's Electron download. Electron 40 must be installed or available from your configured package repositories; the package will not silently substitute a different major version. The package also installs playerctl and uses Node.js for build-time tests. The usual Arch base-devel tools and an up-to-date system are prerequisites. If makepkg is missing, install base-devel using your normal full system upgrade workflow (`sudo pacman -Syu --needed base-devel`). Do not use sudo makepkg. No AUR helper, npm install or GitHub Electron download is required.

Start from the application menu or `/usr/bin/clearly`. You may delete the extracted build folder after installation. Update by extracting a newer release and running makepkg -si again. Remove with `sudo pacman -R clearly` (your user settings are retained).

### Moving from the 0.1.0 source release

The old install-desktop.sh created a user-local launcher that may hide the new system launcher. If you ran it, inspect these files and remove them **only if they are the old Clearly launchers**:

```sh
cat ~/.local/bin/clearly ~/.local/share/applications/clearly.desktop
rm -f ~/.local/bin/clearly ~/.local/share/applications/clearly.desktop
```

Then open Clearly from the application menu or `/usr/bin/clearly`. Existing saved Todoist configuration and focus history are retained; the old default display name is reset to USER once during migration. Change it in Settings if desired. A connected account may immediately show its real tasks and completion totals.

## Todoist

In Clearly Settings, choose Get API token, copy your Todoist API token on your own device, paste it into Clearly and Connect. Do not share it in chat or screenshots. Choose a project or All projects, and save. The app refreshes active tasks and completed tasks every 45 seconds and after task mutations. Click a task title to select it for focus; use the checkbox to complete/reopen it, the ellipsis to reschedule and + Add to create a task. Today includes overdue tasks. The completion percentage counts task records, including subtasks, not chapters. If the completion-history endpoint fails, local completion counts are labeled as local only. No sample data is generated when disconnected. The timer can also be used without a task.

The Todoist token is encrypted via Electron safeStorage if a secure desktop keyring is available. Without a secure keyring the token is session-only. User data normally lives in ~/.config/Clearly. Disconnect removes the stored token.

## Discord automatic Rich Presence (one-time configuration)

This is real local Discord RPC, not just a preview or a manual status-copy feature. It requires Discord desktop running and a valid public Discord application ID. No user token, bot token or client secret is needed. The application ID is not included because no Clearly app has been registered on your behalf.

1. In Discord's Developer Portal (https://discord.com/developers/applications), create an application named Clearly, if your account is eligible to use the portal. Copy its **Application ID** from General Information. Do not copy a token or secret.
2. Optional: upload the supplied Clearly logo under the application's Rich Presence art assets with the key `clearly`. The PNG is installed at `/usr/share/icons/hicolor/512x512/apps/clearly.png`.
3. In Clearly Settings, paste the Application ID, set the optional image key if you uploaded the asset, enable Share current study activity on Discord, and save.
4. Open the Discord desktop app and enable activity sharing in Discord's Activity Privacy settings if you want your friends to see it. Start a Clearly focus session. The card reports whether Discord acknowledged the update. If it cannot connect, check the Discord client and ID. Native Discord and common Flatpak socket locations are detected; sandbox permissions can still prevent IPC.

Study activity includes the selected subject, task title and elapsed timestamp. Pause, break, resume, reset and close update or clear the presence automatically. Reconnection is attempted if Discord closes or is restarted. Turn sharing off in Settings whenever desired. Since Discord controls its presentation, it may say Playing Clearly, not Studying Clearly; the study details still say Studying. Spotify's special activity layout is not reproducible through the local RPC protocol. Direct messages and server management continue to use the official Discord client shortcut. No self-bot is used.

## Spotify

Start Spotify desktop and play a track. Clearly uses Linux MPRIS through playerctl for play/pause, next/previous, seek and volume. No Spotify developer app or credentials are needed. If your Spotify client does not expose MPRIS, the controls may be unavailable. Check `playerctl -l` and `playerctl -p spotify status`.

## Appearance and focus

Window tint is adjustable (35–100%). Actual desktop blur is controlled by KWin/Hyprland, not CSS. The app does not alter compositor configuration. If native Wayland rendering is problematic, try `CLEARLY_X11=1 clearly` with XWayland installed. Pomodoro, Deep Focus and custom timers support manual breaks, pause, resume and reset. Completed focus time is recorded locally; unfinished timers do not survive app restart.

## Verification

Node's built-in test suite covers Todoist HTTP behavior, pagination, task grouping, timers and a mock Discord IPC server. No npm dependencies are required. A live Discord account, live Todoist account, real Spotify and actual KDE/Hyprland rendering are not tested in the development environment. This is an unsigned local Arch source package, not an official AUR release.

References: https://wiki.archlinux.org/title/Creating_packages ; https://wiki.archlinux.org/title/Electron ; https://developer.todoist.com/api/v1/ ; https://github.com/discord/discord-rpc/blob/master/documentation/hard-mode.md
