# Session notes - 26 Nov 2026 - video analysis + creative analysis queue

Written for the next session. Nothing was committed or pushed in this session.

## Resume here: batch `2026-11-24_30d_top5` is pending (5 videos, prod Neon)

Checked 26 Nov ~15:30 MYT (read-only):

- 00:30 backfill + queue build: OK.
- 01:30 Codex run: no run recorded. Current `codex.exe` started 08:58 (PC restarted 25 Nov 23:32).
- 09:02, 10:38, 15:09 runs: blocked, Codex had no browser controls (could read tab text, could not
  click/seek/capture). Fallback full-window capture was blocked by Codex auto review.
  Seller Center login was fine. Same flow worked 25 Nov. Cause of the missing tool: unknown.
- Risk: next batch (00:30 on 27 Nov) + 01:30 run marks batch 24 `superseded`. Check status first.
- Proposed (waiting on owner): restart Codex app, open Seller Center in its browser, confirm
  click+seek works; else new thread and re-point automation
  `~/.codex/automations/nightly-seller-center-creative-analysis-pc-ikram/automation.toml`
  (`target_thread_id`). Fallback: Playwright flow from Claude (needs owner OK: terms risk, and it
  downloads video, which `codex-analysis-task.md` forbids).

## Separate bug (not fixed): 3:00 AM shutdown task `PCShutdown-1AM`

- Action path malformed (leading space + trailing backslash), script never runs, no log.
- Path fix alone is not enough: `nightly-shutdown.ps1` skips when any process name contains
  "codex", and `codex-windows-sandbox-service` starts at boot.

## Git state (26 Nov)

- Folder on branch `creative-analysis-queue-0430342b`, 0 commits ahead of `main`, switched 23 Nov
  (not by this chat). Mixed uncommitted work from several sessions: queue arc (partly staged),
  /accounts (migrations 040-042, 044), calendar/Shell edits, marketscope docs, audience skill.
  Commit in separate groups, only when asked.

## Video analysis experiment (this chat)

- Docs here: `SOP_Analisis_Video_Beg_Kuning_Dr_Samhan_A-Z.md`,
  `HANDOFF_Video_Analysis_Seller_Center.md` (tested browser steps + rules).
- Proven: own Playwright window (owner logs in) -> filters -> export xlsx (314 rows) -> player ->
  mp4 download of 1 video. Public yt-dlp route gives audio only for these videos; Ads API 40001.
- Pilot analysis of 3 owner-saved videos done in chat only (not saved to a file). Top-10 not run.
- Test scripts: `C:\Users\darkv\Documents\video-analysis\scripts\` (paths inside still point at the
  old temp folder, fix before reuse). Outputs in `Documents\video-analysis\`.
  `Documents\video-analysis\profile\` is a live Seller Center login: sensitive, never share/commit.
- Installed: `tools\tools\video-dl\` venv (yt-dlp, faster-whisper, playwright, openpyxl), unused
  clone of the vgvr0 wrapper (reads Chrome cookies, do not run), ffmpeg via winget.
  `tools` repo `.gitignore` + `AGENTS.md` edited, uncommitted.
- Production `/seller-creative` was not edited by this chat.
