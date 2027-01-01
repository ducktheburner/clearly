## Clearly Alpha v3 — Linux / Arch Linux (0.3.0-3)

- Calendar view, local Quick Notes, persistent offline queue and customizable dashboard.
- System tray integration, optional close-to-tray, distraction-free fullscreen mode and persistent UI scaling.
- Compact opaque monochrome dashboard with separate rounded timer buttons, taller Upcoming and smaller Completion panels.
- Rounded outer corners in normal window mode; square edges when maximized or fullscreen.
- Retains Todoist integration, task rescheduling and focus progress. No Spotify or Discord integration.

### Install

Download the Arch ZIP from **Assets**, extract it as a normal user, and run inside the extracted folder:

```bash
makepkg -si
```

If a build-directory permission error occurs, use:

```bash
bash install.sh
```

Requires Arch Linux's compatible `electron40` package and standard build tools. Quit Clearly from the tray before updating. An opaque square-window fallback is available with `CLEARLY_SQUARE_CORNERS=1 clearly` if needed.

**Compatibility targets:** KDE Plasma, Hyprland, Niri and GNOME.

**Alpha status:** 33 automated tests passed; package staging, archive integrity and the permission-safe installer fallback were checked in a simulated build environment. A real Arch installation and live compositor rendering still need testing. The ZIP's SHA-256 is attached separately.
