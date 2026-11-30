# AGENTS.md - tiktok-account/sync folder conventions

Manual-run bridge between `dashboard/` (TikTok fetch + tokens) and 1 Google
spreadsheet (10 account sheets + Dashboard). Local only, stdlib + the
spreadsheet-mcp venv (google client libs). No npm, no build, no server.

## Files

- `sheet-sync.py` - the only code. Imports `../dashboard/dashboard.py` by path
  (reuses `pull_and_cache`, `ensure_access`, `to_myt`, `clean_share`).
  Never duplicate dashboard logic here; never edit `dashboard/` from here.
- `mirror-accounts.py` - one-way Neon creative.accounts ->
  accounts.json (MIRROR v1, stdlib + psycopg via `--with`). Match ladder:
  exact name -> update; non-empty accountId match: equal-folding names or
  usernames update fields but keep the JSON key + warn (silent key changes
  would orphan tokens/cache and spawn dup tabs); substantive renames adopt
  the Neon name only with past-names cover, else the row is held + warned.
  Neon-only append, JSON-only kept (never deleted), updatedAt stamped on
  change, server.py file format + backup pruning matched. --dry-run
  previews; Neon unreadable = exit 2 (Neon IS the source, no fallback).
- `.sheet_id.json` - local spreadsheet ID store, gitignored. Env `SHEET_ID` wins.
- `run-sync.ps1` - the human entry point (window menu 1-7 + dry-run preview
  + live run, then Repeat/Main-menu/Exit loop). Menus are in-console
  arrow-key lists (`Read-ArrowPick`: up/down + Enter, 1-9 jump,
  Esc=back; falls back to numbered Read-Host when console keys are
  unavailable - scheduler/pipe runs never break).
  Menu 8 mirrors Neon accounts down to accounts.json (always whole-file,
  scope skipped); `--mirror-accounts` CLI passthrough for schedulers.
  Forwards explicit args to the engine; non-interactive shells get the
  safe default. Never put engine logic here - flags only. Cancels loop
  back to the window menu (never strand the user).
- `logs/` - gitignored runtime logs.
- `README.md` / `plan.md` / `feature.md` / `DEV_NOTES.md` / `CHANGELOG.md` - docs.

## Sheet contract

- 11 sheets: `Dashboard` + one tab per account titled
  `N. @username / Account Name` (`tab_title()` with canonical number;
  renames bare-name and legacy unnumbered tabs once, reorders the strip
  Dashboard-first every run via `index`). A renamed account keeps its
  slot: list the prior `name`(s) in the accounts.json entry
  (`previous_names` list, `renamed_from` string, or format-A `past_names`
  `old name (@olduser); ...`) and the next run claims the old tab in
  place (gid kept, ticks/notes/formula untouched), folds the Dashboard
  row, and carries over local cache/token files; `--account` takes old
  names too. Since v26 the primary source is Neon prod
  (`creative.accounts.past_names`, the /accounts Past names column -
  no accounts.json edits needed); local fields remain as fallback.
  Username-only renames match by `@olduser /` prefix. Neon/plumbing
  failures print one line and fall back to local fields (never block).
  Fixed per-tab colors (`ACCOUNT_COLORS`, Dashboard gray), re-applied each run.
  Extra personal tabs (e.g. Notes) are ignored by the engine and survive runs
  - except: never name one `Sheet1` (auto-renamed to Dashboard if empty),
  never reuse an account name, and never store notes in Dashboard cols H-J
  (rewritten every run as Yesterday Videos / Yesterday Ticked / Total Ticked).
- Header Row 1 frozen: `Run | Note | Creative age | Video ID | Title |
  Posted (MYT) |
  Views | Likes | Comments | Shares | Links | ViewsD | LikesD | CommentsD |
  SharesD` (A-O). Left customs come from `CUSTOM_LEFT` (`Run`, `Note`,
  `Creative age` user formula); appending a name
  shifts the system block right with no other code change.
- Video ID is the upsert key (at `OFF`, col D). Cols A-C are user-owned: never
  written - except the header row, blank A-C on new rows,
  CHECKBOX validation re-applied to col A each run, and `--seed-age`
  (clears col C below the header + writes the canonical
  `age_formula.txt` formula into C2 as USER_ENTERED; touches nothing else). Col A (Run) stores
  real booleans: the API reads ticks back as `"TRUE"`/`"FALSE"` strings,
  but writing those strings back as TEXT trips strict BOOLEAN validation
  (red error triangles on every cell - 23 Sep incident). Pass every col-A
  value through `_checkbox_bool()` on any whole-row rewrite (migration,
  re-sort). Col A (Run) is read
  once per run to count yesterday's ticks + all-time ticks for Dashboard
  cols H-J.
- New videos insert at row 2, newest first. Existing rows update the system
  block only when metrics move (unchanged rows skipped; deltas mean
  "change at last movement"). Old A-L layouts migrate once automatically
  (`MIGRATED_A_B`: shift right, blank customs, apply checkboxes). Pre-swap
  C-D layouts migrate once automatically (`MIGRATED_C_D`: swap C<->D,
  A-B ticks/notes untouched). Pre-insert-C widths migrate once automatically
  (`MIGRATED_INSERT_C`: blank C for every row, A-B untouched). Backfill inserts that predate tracked rows
  trigger a whole-tab newest-first re-sort (`RESORT_NEWEST_FIRST`).
- `Dashboard!A1:J` rewritten every run as `USER_ENTERED`: col A is the
  position number (1-N in canonical accounts.json order, blank on footer
  rows); Account column (B) is
  `HYPERLINK("#gid=...")` jump links labeled with the tab title; col C
  is the TikTok Account ID as TEXT (Neon `account_id`, accounts.json
  `accountId` fallback; 19 digits exceed 2^53 so the engine forces TEXT
  format - never let Sheets coerce it to a number); cols D-K are
  Followers / Videos 7d / Views 7d / ViewsD 7d / Last post MYT /
  Yesterday Videos / Yesterday Ticked / Total Ticked (MYT yesterday
  counts from the
  account tabs: total posted + Run-checkbox TRUE; Total Ticked = all TRUE
  in tab col A, any date); single-account merges re-sort into canonical
  order + renumber (never append at the bottom); footer is blank +
  `Updated (MYT)` + timestamp + `sheet-sync vNN` version row; date cols
  formatted `yyyy-mm-dd hh:mm:ss`. Plain text in dry-run. Pre-v27 10-col
  Dashboard rows are detected by header and shifted right (ID backfilled
  from the canonical map), so Followers never lands in col C.
- `--refresh-ticks` recomputes Dashboard cols H-J only: no TikTok pull,
  no account-tab writes (summaries from local cache). Takes no window
  flag; works with `--all` / `--account` / `--dry-run`.

## Rules

1. Secrets never in git/chat: spreadsheet ID (44 chars) and SA email (51 chars)
   by lengths-only. Real values live in `.sheet_id.json` / env only.
   Read local JSON with `utf-8-sig` (BOM-proof).
2. Run via the spreadsheet-mcp uv env (see README) - system python lacks google libs.
3. All Sheets calls go through `X()` retry (transient reset/429/5xx, 6 tries backoff).
4. Dry-run still pulls TikTok (cache merge) but performs zero sheet mutations
   (no sheet creation either).
5. Every file in this folder stays pure ASCII (no em-dashes/arrows/curly
   quotes): emitted Unicode arrives as mojibake, and U+201D inside a ps1
   string breaks the 5.1 parser. Write `-` and `->`.
6. All exits funnel through `Stop-WithPause`; all Sheets-adjacent lookups
   (`uv`, sheet reads) degrade with a message, never a vanishing window.
