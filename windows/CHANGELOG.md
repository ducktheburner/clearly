# Clearly 0.3.0-3 — Windows Alpha v3
- Same dashboard UI and features as Linux 0.3.0-3.
- Use a clipped native Windows window region with a 16px scaled corner radius; fully opaque window backing, square maximize/fullscreen, and square-corners fallback.
- Windows-specific secure token storage and packaged x64 setup.

# Clearly 0.3.0-3 — Alpha v3 rounded window fix
- Use an alpha-enabled native backing so the normal window's 16px outer corners can reveal the desktop; dashboard surfaces remain opaque.
- Square maximized/fullscreen edges, with an opaque square-window fallback through CLEARLY_SQUARE_CORNERS=1.
- Preserve existing timer buttons, dashboard sizing, task data and installation procedure. Actual compositor drawing and resizing need live testing.

# Clearly 0.3.0-2 — Alpha v3 UI polish
- Separate rounded timer mode buttons with clear selected and keyboard focus states.
- Increase Upcoming card height and reduce Completion card height without changing Today’s tasks or custom dashboard layouts.

# Clearly 0.3.0-1 — Alpha v3 (Linux)
- Calendar with month navigation and date-specific task creation.
- Private local quick notes with autosave.
- Persistent offline cache and queued add/complete/reopen/reschedule operations.
- Dashboard card visibility and timer placement preferences.
- System tray and optional close-to-tray behavior.
- Distraction-free fullscreen focus mode and persistent UI scaling.
- Retains 0.2.0-7 task controls, compact monochrome theme, Electron 40 launcher, and permission-safe installation fallback.
- Android and Windows packages have not been changed in this Linux release.
