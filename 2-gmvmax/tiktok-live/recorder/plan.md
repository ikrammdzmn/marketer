# TikTok LIVE Local CSV Recorder — Plan

## v1

- [x] Read the LIVE summary, product table, and traffic-source table from the rendered dashboard.
- [x] Add an on-page Start/Stop control; capture immediately, then every five minutes.
- [x] Show elapsed time and countdown to the next snapshot; add an Open CSV folder button.
- [x] Auto-stop after 10 minutes (two five-minute comparisons) with unchanged dashboard data.
- [x] Show the account username in the panel, session folder, and each CSV.
- [x] Append metrics, product rows, and traffic rows to separate local CSV files.
- [x] Keep the Python receiver on `127.0.0.1` and use only the Python standard library.
- [x] Verify the parser against the shared LIVE Dashboard tab and smoke-test CSV writes.
- [x] Owner installed v1.2 and verified username in the session folder and CSV headers.
- [ ] Owner verifies timers, Open CSV folder, and 10-minute no-change stop after the current recording.

## v1 limits

- The LIVE Dashboard tab and local Python server must remain available while recording.
- Background-tab throttling may delay a sample; the timer is five minutes between completed samples.
- The trend chart is not captured in v1.
