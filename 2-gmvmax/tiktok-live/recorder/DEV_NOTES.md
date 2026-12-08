# DEV_NOTES — TikTok LIVE Local CSV Recorder

## Checkpoint 4 — 08 Dec 2026 (v1.2 help + active profile)

Headspace: This was a step-by-step owner session—pair the right Chrome profile,
get the local recorder into a real LIVE, then make the workflow understandable
for future use. Keep the current active recording safe; do not reload or restart
its old server just to apply source changes.

### What shipped

- v1.2 reads the username from the LIVE header, displays it in the panel,
  includes it in every CSV row, and adds it to new session-folder names.
- Added README/feature guide quick-start and quick-fix steps for Tampermonkey,
  local server, stale endpoints, username detection, and the one-session limit.
- Verified Python/JavaScript syntax and smoke-tested username validation,
  folder naming/opening, CSV columns, and 10-minute auto-stop.
- Live owner session is running v1.2: `/status` showed sample 3; current folder
  has username in its name and all three CSV headers. No changes were made to
  that active session.
- No commit made; existing unrelated working-tree changes remain untouched.

### Bugs + lessons

1. Panel absent despite the script appearing enabled → Chrome's user-script
   permission and an incomplete Tampermonkey copy blocked injection. Always
   enable **Allow User Scripts**, replace the entire script from the source
   file, and verify the panel after refresh.
2. Open-folder button returned “Unknown endpoint” → a running Python process
   kept the old server code. Stop the capture first, then restart the server;
   never expect file edits to hot-reload into a running process.

### Open threads

- Owner: keep the current recording running; Stop it when finished.
- Owner: after stopping, test **Open CSV folder**, the displayed clocks, and
  no-change auto-stop on a later 10-minute quiet period.
- Owner: update Tampermonkey to v1.2.0 and restart the local server between
  recordings if the current running instance has older code.

## Checkpoint 1 — 08 Dec 2026

- Added a Tampermonkey userscript plus a Python-standard-library CSV receiver.
- Intended flow: start the loopback receiver, press Start on the LIVE page,
  sample immediately and every five minutes, then press Stop.
- CSV output is outside the repository under the user's Documents folder.
- The server binds to `127.0.0.1`; it does not call TikTok APIs or log request
  bodies.
- Verified the DOM parser against the lent LIVE Dashboard tab: summary card,
  7 product rows, and traffic-source table were present.
- Python syntax, userscript syntax, and local HTTP/CSV smoke tests passed.
- Still needs owner test in the target Chrome profile: Tampermonkey permission,
  first recording, five-minute append, and Stop behavior.
- No commit made. Other pre-existing working-tree changes were left untouched.

## Checkpoint 2 — 08 Dec 2026

- Added elapsed and next-snapshot clocks, Open CSV folder, and server-side
  auto-stop after two unchanged five-minute comparisons.
- The comparison includes headline metrics, product rows, and traffic rows;
  it excludes capture timestamps and the live-duration clock. The final
  unchanged snapshot is written before auto-stop.
- `/status` exposes the last session and `/open` opens only a validated
  recording folder through the local server.
- The prior recording is inactive. The already-running server process uses
  the old code until the owner restarts it; do not terminate it mid-recording.
- Tests and Tampermonkey v1.1 owner run remain pending after the source update.

## Checkpoint 3 — 08 Dec 2026

- Added username extraction from the LIVE header, panel display, CSV columns,
  and sanitized session-folder names (`live_<time>_<username>_<room_id>`).
- New recording start requires a detected username; sample rows must match the
  session username so one account cannot silently mix into another session.
- Current live recording remains on the previous server process and keeps its
  original folder name. `/status` showed it active; do not restart until it is
  stopped or finished. v1.2 owner test remains pending.
