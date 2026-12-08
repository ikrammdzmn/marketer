# TikTok LIVE CSV Recorder

The recorder takes a read-only snapshot of the TikTok Shop LIVE Dashboard and
saves it on this PC. It does not change campaigns, products, or account
settings.

## Use it

1. In the dedicated TikTok Chrome profile, install/open Tampermonkey if needed.
2. Create/update the Tampermonkey script using the full `live-recorder.user.js`
   file, then save it; confirm version `1.2.0`.
3. Double-click `start_recorder.bat`; keep the console window open.
4. Open the LIVE Dashboard in that same profile and press **Start recording**
   in the **LIVE CSV Recorder** panel.
5. The first snapshot is saved immediately; later snapshots are taken every
   five minutes. The panel shows elapsed time and a countdown to the next
   snapshot.
6. Press **Stop** when finished, or let the recorder stop after ten minutes
   with no change in dashboard data.
7. Click **Open CSV folder** to view the session's files.

The recorder reads the account username from the dashboard header, shows it in
the panel, writes it into every CSV, and includes it in the new session folder
name.

Use the dedicated Chrome profile for the TikTok account you want to record.
Tampermonkey must be installed and enabled in each profile. The local server
handles one active recording at a time, so stop the current session before
starting one in another profile.

## Files

Every recording has its own folder under
`%USERPROFILE%\Documents\TikTok Live Recordings\`:

- `metrics.csv` — one summary row per snapshot.
- `products.csv` — one product row per snapshot.
- `traffic.csv` — one channel row per snapshot.
- Each row includes the account username as well as the room ID.

The local Python server writes each sample as it arrives, so saved rows remain
available if the browser closes unexpectedly. Capture timestamps use UTC ISO
format. Compact values such as `367.67K` remain as displayed on TikTok.

Keep the dashboard tab and server console open during recording. If the
dashboard layout changes, the panel reports missing data instead of guessing.
After updating the userscript or Python server, restart the server and refresh
the dashboard; existing CSV rows remain saved.

## Quick fixes

- **Panel is missing:** Check that the script is enabled in Tampermonkey, Chrome
  has **Allow User Scripts** enabled for Tampermonkey, and the extension can
  access `shop.tiktok.com`. Reload Tampermonkey and hard-refresh the dashboard.
- **Tampermonkey shows a script error:** Open the installed script, replace all
  its contents with the full `live-recorder.user.js`, save, and refresh. Check
  that the version is `1.2.0`.
- **“Local recorder offline”:** Start `start_recorder.bat` and keep the console
  open.
- **“Unknown endpoint”:** The server process is still running older code. Stop
  the recording, press Ctrl+C in its console, and run `start_recorder.bat`
  again.
- **Username not detected:** Make sure the correct TikTok account is open and
  its username is visible in the LIVE Dashboard header, then refresh.
- **Another recording is active:** Stop that recording before starting a
  different Chrome profile.
