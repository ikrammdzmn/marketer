# feature.md - daily TikTok Sheets sync (user guide)

**What it does:** every morning, your 10 TikTok accounts' latest videos appear
at the top of their own sheet tabs, with views/likes/comments/shares refreshed
and growth (+numbers) shown. Sheet 1 (`Dashboard`) shows per-account totals.

**Daily use (2 minutes):**
1. Right-click `tiktok-account/sync/run-sync.ps1` -> Run with PowerShell
   (first time only, if blocked: `Set-ExecutionPolicy -Scope CurrentUser
   RemoteSigned`). Menus stay in the same window: move with up/down,
   pick with Enter (or press 1-8), Esc goes back a step. If arrow keys
   ever stop working you get the typed numbered menu instead.
2. Pick a window: today / yesterday / last 7 days / custom dates / all-time.
3. Pick all accounts or one (type B to go back a step).
4. Say Y to the preview, read the plain-words summary, say Y to run live.
5. After each run: R repeats the same, M returns to the menu, Enter exits.
6. Open the spreadsheet - new videos are on top, `Dashboard` has today's
   totals (rows numbered 1-10, click any account name to jump to its tab).
   Tabs are numbered the same way (`1. @user / Name`, Dashboard order).
   Dashboard columns: No | Account (click to jump) | Account ID |
   Followers | Videos 7d | Views 7d | ViewsD 7d | Last post MYT |
   Yesterday Videos | Yesterday Ticked | Total Ticked (all ticked
   Run boxes, any date) - refresh them fast anytime with menu 6
   (Fast maintenance: ticks refresh + age reseed back-to-back, no
   TikTok pull). If a tab's C ages ever break (stray values block the
   formula), menu 6 reseeds them too, or CLI
   `run-sync.ps1 --all --seed-age`.

**Columns:**
- A `Run` - tick the checkbox when a video is handled.
- B `Note` - your free text (boosted, reviewed, pending...).
- C `Creative age` - automatic text (how long ago each video was posted).
  Paste the formula once in C2; it fills every row by itself. Don't type here.
- D-O automatic (don't edit): Video ID, Title, Posted date, Views, Likes,
  Comments, Shares, video Link, then 4 growth columns (change since last run).

**Columns:**
- A `Run` - tick the checkbox when a video is handled.
- B `Note` - your free text (boosted, reviewed, pending...).
- C `Creative age` - automatic text (how long ago each video was posted).
  Paste the formula once in C2; it fills every row by itself. Don't type here.
- D-O automatic (don't edit): Video ID, Title, Posted date, Views, Likes,
  Comments, Shares, video Link, then 4 growth columns (change since last run).

New videos arrive with empty Run/Note. Your ticks and notes are never erased
by the daily run. You may add a personal `Notes` tab after Dashboard (any
name except `Sheet1`); the script ignores it.

**If you edit accounts on the `/accounts` page** (rename, new account,
note, active/live flags): run menu 7 `Mirror accounts` first (dry-run
shows per-account updates/adds/warnings, then live writes
`accounts.json` with a timestamped backup), then run your usual menu
1-5 sync. The Dashboard, sync, and creative tool all read that one file,
so one mirror keeps everything consistent. Never hand-edit the mirror's
output while a sync is running.

**If an account renames itself on TikTok** (new display name or @username):
record the OLD name in the `Past names` column on `/accounts`
(e.g. `Old Name (@olduser)`), then mirror (menu 7), then sync - the old
tab is renamed in place (your ticks and notes stay) and the Dashboard row
follows the new name. Skip the Past-names step and the renamed account
starts as a fresh empty tab with the old one orphaned.

**First run:** growth columns are empty (nothing to compare yet). They fill in
from the second run onward.

**If an account says "relink needed":** open the TikTok dashboard
(`http://127.0.0.1:8080/`), press Link/Relink for that account, then rerun.
