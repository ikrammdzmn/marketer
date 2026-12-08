# TikTok LIVE Local CSV Recorder

Read-only recorder for the TikTok Shop LIVE dashboard. It samples immediately
when started, then every five minutes, and appends the rendered dashboard data
to CSV files on this PC.

## What it records

- `metrics.csv`: one row per sample with live duration and headline KPIs.
- `products.csv`: one row per product per sample.
- `traffic.csv`: one row per traffic channel per sample.

The on-page panel shows elapsed recording time and a countdown to the next
snapshot. **Open CSV folder** opens the current or most recent session folder
in File Explorer. After 10 minutes with no changes in the KPIs, products, or
traffic data, the recorder saves the final sample and stops automatically.
Capture timestamps and the live-duration clock do not count as data changes.
The dashboard username is shown in the panel, recorded in every CSV, and
included in new session folder names.

Each recording gets its own folder under this path; the folder name uses the
start time, username, and room ID:

`%USERPROFILE%\Documents\TikTok Live Recordings\`

Example: `live_20261208_162336_dr.samhan_<room_id>`

The recorder does not capture comments, video, cookies, or hidden API traffic.
It only reads the visible dashboard DOM. Values are recorded as displayed;
impressions such as `367.67K` remain in that display format. Capture
timestamps are UTC ISO timestamps.

## One-time setup

1. In the dedicated TikTok Chrome profile, install/open Tampermonkey if it is
   not already installed.
2. In Tampermonkey, choose **Create a new script**, replace its starter text
   with all contents of `live-recorder.user.js`, then save. Confirm it shows
   version `1.2.0`.
3. Keep Tampermonkey enabled for `shop.tiktok.com`.

## Start a recording

1. Double-click `start_recorder.bat`. Keep its console window open.
2. Open the TikTok LIVE Dashboard in the same Chrome profile.
3. Use the **LIVE CSV Recorder** panel: click **Start recording**.
   The first sample is written immediately; later samples are five minutes
   apart.
4. Click **Stop** when the LIVE recording is finished, or let it auto-stop
   after 10 minutes without data changes. CSV rows are saved as each sample
   arrives.
5. Click **Open CSV folder** to view the three files.
6. Press Ctrl+C in the server console when you no longer need to record.

Each TikTok account still uses its own Chrome profile and Tampermonkey script.
The local server supports one active recording at a time; stop one profile's
recording before starting another.

If Chrome or the dashboard tab is closed, no new samples can be taken. Existing
CSV rows remain saved. The userscript can resume an active session after a
page reload while the local server is still running.

After updating `live-recorder.user.js` or `server.py`, stop and restart the
local server and reload the dashboard. Existing CSV files are preserved.

## Local-only behavior

The Python server uses only the Python standard library and binds to
`127.0.0.1:8765` (this PC only; not exposed to the LAN). Dashboard rows are
sent from the userscript to that local server and are written under Documents.
No CSV output is written into the Git repository.

If TikTok changes the dashboard layout, the panel reports that a metric or
table is not ready instead of sending a guessed value.

## Quick fixes

- **Panel missing:** In the correct Chrome profile, make sure the recorder
  script is enabled in Tampermonkey and Chrome's **Allow User Scripts** is on.
  Reload Tampermonkey, then hard-refresh the LIVE Dashboard.
- **Tampermonkey reports a script error:** Edit the installed script, replace
  all of its contents with the full `live-recorder.user.js` file, save, and
  refresh. Confirm the installed version is `1.2.0`.
- **“Local recorder offline”:** Double-click `start_recorder.bat` and leave its
  console window open. It should say the recorder is ready at
  `127.0.0.1:8765`.
- **“Unknown endpoint” from Open CSV folder:** The running server is an older
  copy. Stop the recording first, press Ctrl+C in its console, and start the
  server again. Source edits do not update a server already running.
- **Username not detected:** Confirm the account name is visible in the LIVE
  Dashboard header, then refresh the dashboard.
- **A recording is already active:** Stop the current recording before starting
  one in another Chrome profile.
