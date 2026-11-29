# Codex scheduled task — nightly creative analysis (top 5 GMV, 30d)

Daily 01:30 MYT is the intended start — the backfill ends ~00:55 and the
queue builds then, so starting by 01:30 leaves queue-retry room if anything
stalls. If 01:30 slips too far on a given day, rerun
`python seller-analysis-io.py --read` manually and continue — nothing is lost
(results keyed by queue_id, batches persist in Neon). PC must be awake, Codex
desktop app running, Seller Center signed in on the local browser profile
the task uses.

Context (read every run, in order):
1. AGENTS.md — repo rules. Secrets stay in .local_secrets.json,
   lengths-only in logs. Fail-open everywhere. Commit/push ONLY when asked.
2. seller-sync.md — the two-writers contract, schedules, verify procedure.
3. codex-analysis-task.md — this runbook.
4. skills/tiktok-api/SKILL.md — only if you touch a new Shop endpoint shape.

State: creative.analysis_queue / creative.analysis_results in Neon hold all
prior batches and results. Never rely on chat history — query the tables.

## Step 0 — wait for the queue (batch-ready marker)

```bash
cd C:\Users\darkv\Documents\GitHub\ikrammdzmn\marketer\2-gmvmax\gmvmax-auto
python seller-analysis-io.py --supersede-older
python seller-analysis-io.py --read
```

- `--read` returns the NEWEST ready batch (older pending batches are marked
  `superseded` by the command above and never resurface). Analyse it —
  never go back to an older batch.
- Empty `items` → check `seller-backfill.log` for last night; if the backfill
  is still running, wait 10 min and retry (max ~6). Then run the fallback once:
  `python seller-queue.py --days 30 --limit 5 --no-notify` (rewrites same
  batch_id rows — safe rerun) and `--read` again.
- Still empty (backfill failed AND fallback wrote nothing) → report BLOCKED.
- A batch whose `period_end` is 1–2 days behind today is NORMAL, not stale —
  Shop organic lags ~2d by design (`latest_available_date`). Analyse it.
  BLOCK for staleness only if `period_end` is more than 3 days old.
- Never compare the batch date to the calendar and refuse — the batch is
  stamped by data availability, not by the clock.

## Step 1 — open each video in Seller Center

Take the batch `--read` returned, up to the 5 `items` (rank order):

1. Open `seller_center_url` (stable TikTok link). If several videos share a
   caption, use `posted_at` + `duration_s` to identify the row.
2. Also open Seller Center → Analytics → LIVE & video analytics → Video →
   Details, filter to the exact creator, 30-day window (`period_start` ..
   `period_end`), sort by Video-attributed GMV — confirm the queue metrics
   match the screen before analysing.
3. In the player, sample: opening 0–3s, each subtitle/shot change, ending.
   Record `start | end | on-screen text | visual | function`, label hook /
   body / proof / offer / CTA. Separate presenter claims from visible proof.
4. Read Finish Rate + sales metrics from Seller Center (or keep queue values;
   leave missing values NULL, never 0-fill).

## Step 2 — save each video immediately (resume-safe)

Write one JSON file per video, then save:

```bash
python seller-analysis-io.py --save result_r01.json
```

Result shape:

```json
{
  "queue_id": "<from queue>",
  "status": "complete",
  "metrics": {"attributed_gmv": 0, "sku_orders": 0, "views": 0,
    "product_clicks": null, "product_impressions": null,
    "finish_rate_pct": null, "used_in_ads": null},
  "segments": [{"start": "0.0", "end": "3.0", "text": "",
    "visual": "", "function": "hook"}],
  "analysis": {"hook": "", "body": "", "proof": "",
    "offer": "", "cta": "", "observation": "",
    "hypothesis": "", "test_proposal": ""},
  "limitations": "audio not verified / cuts missed / ..."
}
```

- `status`: `complete` | `partial` (segments saved, rerun continues) |
  `blocked` (login/2FA/CAPTCHA/player dead — put reason in `limitations`).
- Save after EACH video. A rerun skips `complete` rows and continues.
- Never invent Finish Rate or retention numbers — leave NULL.

## Step 3 — login challenges

If TikTok asks for login / 2FA / CAPTCHA: save finished videos, mark the rest
`blocked` with the reason, and notify the user. Continue after sign-in.

## Limits (verified scope)

- Visual frames + visible subtitles: yes. Full spoken audio: NOT verified.
- Screenshots are FOR VIEWING ONLY — use browser screenshot output to inspect
  player frames in-session. Never save frames to disk, Neon, chat output, or
  reports. Only text notes (timestamps, subtitles, visual descriptions) and
  metrics are stored. A run that refuses to view frames because "screenshots
  are prohibited" is misreading this rule — viewing is required, storing is banned.
- Rapid cuts/subtitles can be missed between samples — note in `limitations`.
- Player URLs expire — always reopen through Seller Center, never reuse CDN links.
- Keep each result under ~100 KB JSON, no screenshots/video bytes in Neon.
