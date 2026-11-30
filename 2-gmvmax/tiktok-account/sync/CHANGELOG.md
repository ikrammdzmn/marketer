# CHANGELOG.md - sync/

## 2026-11-30 - v31: seed-age idempotence (engine v27 -> v31)
- `seed_age` compared C2 by display value, so once the array was live
  every run mistook its own expansion for strays and rewrote all 10
  tabs ("2,820 stray cells cleared" - all false positives). Now C2 is
  compared with a FORMULA-render read (whitespace-insensitive) and a
  healthy array is left untouched; only a missing/old formula or an
  error display (#REF! from a real blocker) triggers the clear-first
  rewrite. Verified live: dry-run now reports 10/10 "already correct".
  Engine jumps v27 -> v31 because v28/v29/v30 are parked folder releases
  on other tracks (mirror/launcher/migrate); footer reads v31.
  Stub-verified (11 checks: healthy/normalized/blocked/missing/empty).

## 2026-11-30 - v30: migrate-orphans one-off (no live write yet)
- New `migrate-orphans.py` (MIGRATE v1): copies orphan pre-rename tab
  rows into their canonical tabs (matched by Video ID, ticks/notes
  verbatim, col C blanked for the array, checkbox-safe booleans,
  newest-first, unparseable dates sink). Hardcoded pairs verified by
  the 30 Nov overlap check (zero shared IDs - pure append, no
  conflicts). --live migrates, --retire renames orphans OLD - ...,
  default dry-runs both plans; `--migrate-orphans` CLI passthrough.
  Retire-only runs need no --live (decoupled after owner picked
  retire-only - --live alone migrates, --retire alone renames).
  Stub-verified (14 checks) + live dry-run on real data: 960 + 1624 +
  1015 + 976 rows to carry - but 0 ticks and 0 notes anywhere, so the
  honest recommendation is retire-only unless the owner browses old
  affiliate videos in-sheet.

## 2026-11-30 - v29: launcher interactive menus + maint combo (engine untouched)
- Menu 6+7 combined into one `Fast maintenance` entry (ticks refresh +
  age reseed back-to-back, same scope; engine forbids both flags in one
  call so `Invoke-Maint` runs them sequentially, second only if first
  is green). Mirror slides 8->7. `--maint` CLI passthrough.
- `run-sync.ps1` window/scope/end steps are in-console arrow-key menus
  (`Read-ArrowPick`: up/down + Enter, 1-9 jump, Esc=back; no popup
  window). Unavailable console keys (scheduler/pipe/ISE) fall back to
  the exact old numbered Read-Host flow. Y/N confirms stay Read-Host.
  Same-day popup experiment (`Out-GridView`) superseded: separate
  window confused, and Back/select needed OK-button semantics - owner
  feedback within the hour. PSParser 0 errors; shipped function
  AST-extracted (5 params verified); fail-safe path proven live
  (redirected stdin -> $null); interactive draw path proven live
  (real console render). Owner live maint run: both halves green
  (ticks 10 accounts, age 10/10 fixed) but two display bugs - $code
  captured the whole engine log (function `return` collects ALL
  uncaptured output; fixed by piping inner calls to Out-Host) and the
  end menu fell back to Read-Host (cursor at buffer bottom after long
  output, positioning past the end throws; fixed by reserving draw
  rows up front).

## 2026-11-30 - v28: mirror-accounts + launcher menu 8 (owner live write)
- New `mirror-accounts.py` (MIRROR v1): one-way Neon creative.accounts
  -> accounts.json. JSON key order preserved (sync slots!), Neon-only
  rows append, JSON-only rows kept + warned (never deleted), case drift
  keeps the JSON key + warns, substantive renames adopt the Neon name
  only with past-names cover (else held + told to add Past names).
  updatedAt stamped on change only; server.py file format matched
  exactly (8 keys, LF, ensure_ascii=False, indent 2, backups pruned
  to 10); --dry-run previews, Neon unreadable = exit 2.
  Live dry-run on real data, then owner live writes: Dr Samhan
  username+note mirrored, vinca.lover drift flagged, file settled to
  0/0/0/26 (idempotence fix same day, owner-verified).
- Launcher menu 8 mirrors through dry-run/live + loop (Invoke-Mirror,
  --with psycopg), `--mirror-accounts` CLI passthrough; scope menu
  skipped in mirror mode. PSParser 0 errors. Stub-verified (23 checks).
- Post-ship fixes (same day, owner-hit twice): menu 8 first reported
  "mirror not found" - real cause was NOT the path but PowerShell's
  case-insensitivity: the `$mirror = $true` menu flag overwrote the
  `$Mirror` script-path variable (error printed "not found: True").
  Renamed the flag to `$doMirror` (lesson: never name a flag within
  case-collision distance of a path variable in ps1). Also hardened
  $SyncDir to absolute (relative invocation would resolve siblings
  against $PWD) and the missing-file error now prints the path.
  Mirror idempotence fix: drift notes without field changes stay
  `keep` (warning still prints, old stamp kept) and a no-change run
  skips the write entirely - owner runs proved repeat runs re-stamped
  vinca.lover and spammed backups.
- Pre-commit catch (same day, self-found in the accounts.json diff):
  the merge emitted rows in Neon row order, silently moving one entry
  and risking future tab renumbers. Rewrote the merge to iterate LOCAL
  order (adopted renames take the old slot, Neon-only appends at the
  end) - 22 stub checks green, live dry-run clean (0 updates, order
  preserved).

## 2026-11-30 - v27: Dashboard Account ID column (owner live run)
- Dashboard widened `A1:J` -> `A1:K`: new col C `Account ID` (Neon
  `account_id`, accounts.json `accountId` fallback, blank stays blank).
  IDs are 19 digits (past 2^53), so col C is forced TEXT format -
  Sheets would otherwise round trailing digits. Last-post date format
  shifts G -> H. Merge detects the header: pre-v27 10-col rows are
  shifted right (Followers never lands in C) and col C is backfilled
  from the canonical ID map on any run; single runs preserve, full
  runs populate. Stub-verified (14 checks incl. live Neon read);
  owner live sync run 30 Nov (col C populated).

## 2026-11-30 - v26: Neon is the rename source (owner live run)
- `load_neon_past_names()` reads `creative.accounts.past_names` from
  Neon prod (single source of truth - the /accounts Past names column;
  no more duplicating old names into accounts.json). URL resolves
  `NEON_URL_PROD` env then the sibling gmvmax-auto local secrets file;
  ANY failure returns None and the run continues on local fields only.
  Launcher passes `--with psycopg[binary]` (cached, tools repo untouched).
- Username-aware claiming: `previous_usernames()` parses `(@user)`
  tails + bare `@user` tokens, so username-only renames (Dr Samhan
  `@affiliatedrsamhan1` -> `@tarixbydrsamhan1`) claim by `@olduser /`
  prefix with zero accounts.json changes. Dashboard merge folds the
  same way. Stub-verified (15 checks incl. live Neon read); owner live
  sync run 30 Nov (tabs renamed in place, no dupes).

## 2026-11-30 - v25: rename-aware sync (no live verify yet)
- Renamed accounts keep their slot instead of starting a duplicate empty
  tab. Record the prior `name` on the accounts.json entry (`previous_names`
  list preferred, `renamed_from` string, or `past_names` format-A string
  `old name (@olduser); ...` - same convention as the gmvmax-auto
  /accounts Past names column), then run any normal sync:
  old tab is renamed in place (gid kept, Run/Note ticks + age formula
  survive), Dashboard row is reused + relabeled (no stale duplicate),
  old palette slot is kept, and local cache/token files carry over.
  `--account` also accepts an old name. Stub-verified (22 checks).
  Superseded by v26 same arc before any live run; covered by the owner
  live sync run 30 Nov.

## 2026-11-30 - scheduler (3x daily), dashboard status page, shutdown repair
- `setup-schedule.ps1`: registers `TikTokSync-Morning` 08:00,
  `TikTokSync-Evening` 17:00, `TikTokSync-Night` 23:00 (each
  `run-scheduled.ps1 --all --days 7`, WakeToRun, logs to
  `logs/sync-YYYY-MM-DD.log`) + `PCShutdown-1AM` 01:00
  (`shutdown /s /f /t 120`). Power-ON 07:00 stays a manual BIOS RTC step.
  Dashboard autostart falls back to a Startup `.cmd` (onlogon schtasks
  needs admin).
- `run-scheduled.ps1`: new non-interactive wrapper (forwarded args,
  ASCII append via `Out-String` + `Add-Content` - `Tee-Object` wrote
  UTF-16 and garbled the dashboard log tail).
- Dashboard `/api/schedule` + `/schedule` (Tailwind status page: task
  table with Ready badges, shutdown/power-on/last-boot cards, log summary
  + tail, 60s refresh) + `Sync status` link on `dashboard.html`.
- `PCShutdown-1AM` repair: another session moved it to 03:00 with a
  `gmvmax-auto/nightly-shutdown.ps1` guard, but its action string lost its
  closing quote (PowerShell never started) and the script's UTF-8
  em-dashes broke PS 5.1 parsing (reads BOM-less files as ANSI). Fixed the
  quoting via `schtasks /change`, replaced 3 em-dashes with `-`. Guard
  (skip while seller-backfill/queue/codex run) kept by design.

## 2026-10-01 - age formula: calendar-day semantics (no engine change)
- `age_formula.txt` rebuilt: `INT(NOW()-VALUE)` counted 24h periods, so
  yesterday-afternoon videos read "today". Now `INT(TODAY())-INT(VALUE)`
  counts calendar days: same-day -> "today", 1 -> "yesterday", else
  "N days ago" (also fixes "1 days ago" grammar). Future -> "scheduled"
  unchanged. Rerun menu 7 / `--seed-age` to distribute (C2 differs
  everywhere, so all 10 tabs rewrite).

## 2026-09-30 - v24: launcher menu 7 reseeds Creative-age
- `run-sync.ps1` window menu gains `7) Reseed Creative-age formula - fix col C
  (fast, no TikTok pull)`: forwards `--seed-age` through the normal
  scope + dry-run preview flow (works with --all / --account). Done message
  points at col C in seed-age mode. Owner asked: menu 6 never touches col C
  by design, and the CLI-only seeder was undiscoverable.

## 2026-09-29 - v23: seed-age clear overshoots read extent
- `--seed-age` live clear is now fixed `C2:C10000`, not the read extent:
  trailing formula-blank cells are omitted from API reads but still block
  ARRAYFORMULA, so v22's extent-sized clear left blockers below and every
  tab #REF!'d. Rerunning `--seed-age` heals those tabs.

## 2026-09-29 - v22: --seed-age formula seeder
- New `--seed-age` mode: clears col C below the header and writes the
  canonical `sync/age_formula.txt` formula into C2 (USER_ENTERED) on every
  picked tab. Stray values in C3+ block ARRAYFORMULA with #REF!, so the
  clear-first is the point. Cols A-B + system block untouched; works with
  `--all` / `--account` / `--dry-run`; takes no window flag; never combined
  with `--refresh-ticks`. Per-tab report (already-correct / written +
  strays cleared / no-tab skip). Launcher needs no change (generic
  `-Forward` passthrough).

## 2026-09-28 - v21: Dashboard numbering + canonical tab order
- Dashboard 9->10 cols: new static `No` column (col A, 1-N in canonical
  order, blank on footer rows); Account links shift to col B;
  Yesterday/Total Ticked shift to cols H-J. Write/clear range moved
  `A1:I` -> `A1:J`; date-format cols shifted (Last post G, footer
  timestamp B); FORMULA read moved to col B.
- Account tabs renamed `N. @username / Account Name` (legacy unnumbered
  and bare-name tabs migrate once via prefix-stripped match) and the tab
  strip is reordered Dashboard-first every run (`index`; personal tabs
  float right untouched).
- Merge path emits canonical accounts.json order on every run (single
  runs keep their slot + renumber via `full_order`/`canon`, never from 1);
  legacy labels heal via gid-preserving `_relabel`; footer detection also
  covers legacy col-A junk rows.

## 2026-09-27 - v20: Total Ticked column
- Dashboard extended 8->9 cols: new "Total Ticked" (col I = every Run=TRUE
  in the account tab col A, any date). Same `batchGet A2:F` as yesterday
  stats, so zero extra API cost.
- `--refresh-ticks` (launcher menu 6, relabeled "Ticks refresh") recomputes
  cols G-I with no TikTok pull; normal runs attach total ticks after sync.
  Per-account line now prints yesterday + total ticked. Old 8-col rows heal
  via `_pad9` merge; write/clear range moved `A1:H` -> `A1:I`.

## 2026-09-23 - v19: pull progress, abort, re-sort, C-D swap, insert-C age
- Pull progress: `on_progress`/`on_wait` hooks wired up (per-page video
  counts + 429-retry waits, ASCII, flushed). Throttle unchanged
  (shared `pull_and_cache`: ~1s/page + backoff).
- Graceful abort: `__main__` catches `KeyboardInterrupt` (exit 130,
  `Aborted by user - finished work kept, rerun to resume`).
- `RESORT_NEWEST_FIRST`: inserts predating tracked rows trigger a
  whole-tab newest-first rewrite (backfill seam fix).
- System block reordered to Video ID first (col C); `MIGRATED_C_D`
  migration on all 10 tabs.
- `CUSTOM_LEFT` gains `Creative age` (col C); `MIGRATED_INSERT_C`
  migration on all 10 tabs; yesterday reader moved to col F (`A2:F`).
- Col-A boolean rule: whole-row rewrites pass Run through
  `_checkbox_bool()` (strict validation rejects "TRUE"/"FALSE" text).

## 2026-09-21 - v18: --refresh-ticks mode + version footer
- New `--refresh-ticks` flag: recomputes Dashboard cols G-H from the
  account tabs with no TikTok pull and no tab writes (summaries from local
  cache via `maybe_migrate_cache`). Launcher menu item 6. Takes no window
  flag; works with `--all` / `--account` / `--dry-run`.
- Dashboard footer gains a 4th row `sheet-sync v18` (`SYNC_VERSION`
  constant). Merge drops stale version rows; date-format range unchanged.
- `_get_yesterday_run_stats` hardened: missing tabs read as zeros instead
  of aborting the run; stats failure in refresh mode prints a warning and
  writes zeros rather than blocking.
- Launcher menu shows `run-sync.ps1 | sheet-sync vNN` banner, read live
  from the engine's `SYNC_VERSION` (single source of truth).

## 2026-09-20 - v17: Dashboard v2 - Yesterday Videos + Yesterday Ticked
- Dashboard header extended 6->8 cols: added "Yesterday Videos" (count of
  videos posted MYT yesterday) and "Yesterday Ticked" (count of those with
  Run checkbox = TRUE in col A).
- `_get_yesterday_run_stats()` batch-reads all account tabs A2:E (Run +
  Posted MYT) after sync, filters MYT yesterday (00:00-23:59), counts
  total + TRUE checkboxes.
- `write_dashboard` uses 8 cols, clear range A{new+1}:H100, footer padded
  to 8. Merge path uses `_pad8` for existing rows.
- Dry-run previews new cols; works for `--all` and `--account` runs.

## 2026-09-20 - v16: Dashboard dual-read (stray serial fix)
- Merge reads values (formatted, dates as strings) + col A with FORMULA
  (keeps `=HYPERLINK`). v15's single FORMULA read returned old timestamps
  as date serials (e.g. 46285.618), which the merge then kept as a stray row.
- `_is_dashboard_footer` also drops bare date-serial numbers in col A.
  Next single run removes the stray row and re-links all rows.

## 2026-09-20 - v15: keep Dashboard hyperlinks on merge
- Dashboard read uses `valueRenderOption=FORMULA` (default FORMATTED_VALUE
  returns link labels as plain text, so the merge wrote them back delinked).
- Merge re-links plain-label rows via `sheet_id_of` fallback - heals sheets
  delinked by v14 on the next single run.

## 2026-09-20 - v14: single-account Dashboard merge
- `--account` runs merge that one row into the existing Dashboard instead of
  rewriting it with 1 row. Other account rows kept in place (hyperlinks
  preserved); new accounts appended; footer rebuilt fresh.
- Footer rows padded to 6 cols (old 1-col writes left stale B-F numbers behind
  "Updated (MYT)"/timestamp). Leftover rows below the new footer cleared
  (heals the corrupted 1-row overwrite on next single run).
- Count line fixed: "1 account" / "1 new video" singular.

## 2026-09-20 - v13: BOM-proof ID file
- `.sheet_id.json` stripped to ASCII; reader uses `utf-8-sig` (survives
  Notepad-added BOMs).

## 2026-09-20 - v12: menu loop-back + ASCII cleanup
- Launcher loops after each run (Repeat same / Main menu / exit); B=back at
  scope; cancels return to menu. Removed all Unicode mojibake (ASCII-only
  rule for the folder).

## 2026-09-20 - v11: friendly footer
- `--- What this means ---` block every run (posted/total/videos, rows
  refreshed/new, quiet + relink names, quiet-day callout, dry/live footer).

## 2026-09-20 - v10: launcher hardening
- Window never vanishes: `Stop-WithPause` on all exits + error `trap`.
- `Get-UvExe` (PATH, then WinGet package fallback). Sheet ID saved to
  gitignored `.sheet_id.json` - no env setup needed. ps1 kept pure ASCII.

## 2026-09-20 - v9: run-sync.ps1 launcher
- Interactive menus (window -> scope -> dry-run preview -> live run), arg
  forwarding, non-interactive safe default. Streams engine output live.

## 2026-09-20 - v8: window presets
- `--today` / `--yesterday` / `--since/--until` (inclusive MYT) alongside
  `--days N` / `--full`; one-window validation, bad-date guard. Dashboard
  always trailing-7d.

## 2026-09-20 - v7: dashboard footer restack
- Blank separator after last account; `Updated (MYT)` label with timestamp in
  the row below (col A). Blank written as explicit empty strings so the old
  B12 timestamp can't linger.

## 2026-09-20 - v6: Sheet column merged into Account link
- Dashboard back to 6 cols (A1:F, G cleared): Account link text is the tab
  title. Fixed USER_ENTERED date-serial display with explicit DATE_TIME
  formatting on the date cells.

## 2026-09-20 - v5: clickable Dashboard accounts
- Account column now `=HYPERLINK("#gid=...")` (USER_ENTERED) - click jumps to
  the tab. gids cached from `ensure_sheets`; dry-run writes plain text.

## 2026-09-20 - v4: per-tab colors
- Fixed palette (`ACCOUNT_COLORS` by account order, gray Dashboard) applied
  in the existing freeze pass. 11/11 verified, re-applied idempotently.

## 2026-09-20 - v3: tab titles `@username / name`
- `tab_title()` from accounts.json; bare-name tabs renamed once in
  `ensure_sheets`. Reads tolerate missing tabs (400 -> empty) with pre-rename
  fallback for dry previews. Dashboard Sheet column shows tab titles.

## 2026-09-20 - v2: left customs (Run + Note)
- System block moved A-L -> C-N under `CUSTOM_LEFT = ["Run", "Note"]`
  (offset-derived ranges/ID lookups; future customs = one-line append).
- One-time migration (`MIGRATED_A_B`): old rows shifted right, A-B blanked,
  CHECKBOX validation applied to col A. 10/10 sheets, zero duplicates.
- Dry-run previews migration counts via shifted view (fixed all-inserted bug:
  `migrated` flag no longer true when nothing was written).

## 2026-09-20 - v1: daily upsert live
- `sheet-sync.py`: 7-day window upsert by Video ID (A-H refresh + I-L deltas,
  row-2 newest-first inserts, customs M+ untouched), Dashboard v1 totals table.
- `X()` retry on all Sheets calls (6 tries, backoff) after a mid-run reset.
- Flags: `--all/--account`, `--days`, `--full`, `--spreadsheet-id`, `--dry-run`.
- First sync: 10/10 sheets (242 videos), Dashboard totals verified.
- Docs: README, plan, AGENTS, feature, DEV_NOTES (lengths-only secrets).
