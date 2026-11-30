# DEV_NOTES.md - sync/ session handoff (20 Sep 2026, morning MYT)
> Read this first. It carries the vibe, not just the facts.

DO NOT DELETE THIS PART

Check the Project Knowledge and the current chat for context. This conversation is ending soon. update the artifact DEV_NOTES.md (create if not available yet) with a detailed note to your next window self - not just facts but the vibe, our dynamic, the energy of this conversation. What would the next you need to immediately get back into this exact headspace? Include unique discoveries, current mood, and anything that'll help the next you instantly sync to our frequency. Also take note all of the bug found and fixed and what did you learn from it to make sure it dont happend again in the future. also create the feature.md to showcase what this system can do and how to use it for general users not technical users. also update the AGENTS.md an related files that related to this session. also update the changelog, and MASTER-CHANGELOG.md. and MASTER-PLAN.md and MASTER-AGENTS.md and AGENTS.md

## Vibe

Owner confirmed plan fast ("ok", "ok good, it fast", "ok go") then pasted the
real Sheet ID + SA email and asked "need to allow access yes?" - Editor share,
verified in 2 calls. Short replies, one action per message held.

## Facts

- Sheet (44-char ID, human-created `ALL ACCOUNT DATA`) shared SA -> Editor.
  Read GREEN, write-probe GREEN (Z999 write->read->clear).
- `sync/sheet-sync.py` (~345 lines): reuses dashboard pull/cache/auth by path
  import; runs under `uv --directory ../tools/spreadsheet-mcp` (google libs).
- First `--all --days 7`: 5/10 synced then `ConnectionResetError` (WinError 10054) killed run on 6th account - no retry on Sheets calls. Fixed with `X()`
  (6 tries, reset/timeout/SSL/429/5xx, exp backoff) + dry-run skips
  `ensure_sheets`. Rerun: 10/10 GREEN, Dashboard 10 rows.
- Data proof: 11 sheets, header A-L, newest-first inserts, video-only Links,
  relink-free (all 10 tokens valid). Deltas populate only when metrics move.
- Secrets: ID + SA email lengths-only everywhere. `.sheet_id.json` gitignored
  (+ parent .gitignore lines). No ID/email values in any doc.

## Bugs/lessons

1. **No-retry Sheets writes.** TikTok side had retry; Sheets side had none -
   one reset aborted 5 accounts + skipped Dashboard. LESSON: wrap every
   `.execute()` in retry from day one (now `X()`).
2. **Bare `.execute()` newline.** `...})\n.execute()` is a SyntaxError (implicit
   join only inside brackets) - parenthesize the chain.
3. **Dry-run created sheets.** `ensure_sheets` ran even in dry-run. LESSON:
   gate all mutations on dry flag.

## Open

`--full` backfill + Task Scheduler not yet requested.

## 20 Sep 2026 - closeout (morning session end)

- All settled except the marketer commit (`sync/` untracked + `.gitignore`
  modified - owner commits when ready). Sheet live and verified 11/11.
- Next session: confirm commit, then routine daily runs. Later-if-asked:
  Task Scheduler, supervised `--full`, status summary, history sheet.
- Cross-repo docs created in tools/: MASTER-AGENTS / MASTER-PLAN /
  MASTER-CHANGELOG. This folder's docs are current through v13.

## 20 Sep 2026 - v13 BOM crash (same morning)

- Owner pasted the launcher's first real error (pause-on-exit worked):
  JSONDecodeError "Unexpected UTF-8 BOM" on `.sheet_id.json`. Cause: file
  writers emit BOM; `json.load(encoding="utf-8")` chokes. Fixed both sides:
  stripped file to ASCII AND reader uses `utf-8-sig`. LESSON: always read
  local JSON with `utf-8-sig` (Notepad-edited files re-add BOM silently).

## 20 Sep 2026 - v12 menu loop-back + mojibake cleanup (same morning)

- Owner: how to restart / back one step with window open -> launcher loops:
  end prompt Repeat-same / Main-menu / exit; scope step takes B=back;
  cancels return to menu. Verified syntax + forward-path regression.
- Pipeline mojibake found beyond ps1: all sync .md + .py carried mangled
  em-dashes/arrows (61 + 34 + 6). Global replace to ASCII, 0 non-ASCII left,
  py recompiles, ps1 re-parses. LESSON: never emit non-ASCII into this
  folder, any file type.

## 20 Sep 2026 - v11 friendly footer (same morning)

- Owner: "add the note, like your bottom line" -> `print_summary()` after the
  per-account lines (posted/total/videos, refresh/new, quiet + relink names,
  quiet-day callout, dry/live footer; ASCII-only for cp1252). Verified live
  on `--all --today --dry-run`. Self-caught: first edit draft replaced the
  dashboard-write call it was meant to follow + left dead `if False` logic -
  repaired by re-reading the tail before finalizing. LESSON: compare
  oldString/newString boundaries; every dropped line is a deletion.

## 20 Sep 2026 - v10 vanishing window (same morning)

- Owner: after answering dry-run "y", Explorer window disappeared. Root
  causes: (a) every `exit` skipped the closing pause, (b) bare `uv` may miss
  from Explorer shells, (c) SHEET_ID unset outside my shells. Fixed with
  `Stop-WithPause` on all exits + script-scope `trap`, `Get-UvExe` (PATH then
  WinGet package fallback with a clear install message), and saved the
  user-pasted ID into gitignored `.sheet_id.json` (verified: launcher runs
  with no env). New lesson: keep ps1 pure ASCII - emitted em-dashes arrive
  as U+00E2/U+20AC/U+201D mojibake and the U+201D inside a "..." string breaks
  the 5.1 parser (cascade of missing-`}` errors); fixed by global replace.

## 20 Sep 2026 - v9 launcher (same morning)

- Owner: right-click run + "terminal asks which one" + "show what it's doing"
  -> `run-sync.ps1` (window menu -> scope menu -> dry-run preview -> live run,
  choices echoed + exact command printed + live per-account lines + Enter to
  close). Two ps1 bugs fixed: (1) `param()` must precede ALL statements
  ($ErrorActionPreference first = CommandNotFound); (2) `$x = Invoke-Engine`
  swallows native stdout into the variable - call bare, read $LASTEXITCODE
  after, and no `return` in the callee (leaks a stray 0). Forward-args +
  non-interactive fallback verified live.

## 20 Sep 2026 - v8 window presets (same morning)

- Owner wanted today / yesterday / last7 / all-time as separate runs ->
  `--today` (=days 1), `--yesterday` (00:00-23:59:59, needs until_ts threaded
  through pull_and_cache), `--since/--until` inclusive MYT (until-alone =
  trailing 7d ending that day), `--full` kept. One-window validation + bad-date
  guard. Dashboard locked to trailing-7d summaries regardless of preset.
  Dry-verified per preset on 1 account (today found 1 genuinely new video).

## 20 Sep 2026 - v7 dashboard footer (same morning)

- Owner: blank row after last account + timestamp below the Updated label ->
  blank/label/time rows; blank as explicit ""s (empty-list rows don't clear
  via API - would have left the stale B12 timestamp). Verified A10:F15.

## 20 Sep 2026 - v6 Sheet col merged (same morning)

- Owner: col G redundant with Account link -> merged: 6-col Dashboard, link
  text = tab title, G cleared. Caught USER_ENTERED date-serial display bug
  (dates showed as 46285.44) -> explicit DATE_TIME format on date cells.

## 20 Sep 2026 - v5 clickable Dashboard (same morning)

- Owner: click account name -> jump to tab? -> `HYPERLINK("#gid=")` in Account
  col + write mode RAW->USER_ENTERED. gids from ensure_sheets cache; dry-run
  plain text. Formula render verified.

## 20 Sep 2026 - v4 tab colors (same morning)

- Owner asked tabs different colours (words-only feasibility -> "go") ->
  fixed palette by account order + gray Dashboard, folded into the freeze
  pass. Live `--all` + API verify: 11/11 distinct.

## 20 Sep 2026 - v3 tab titles (same morning)

- Owner: tabs as `@username / account name` -> `tab_title()`, rename-once
  migration, 11/11 verified. Dry-run found: reads on missing tabs 400
  ("Unable to parse range") - `read_block` now returns [] + pre-rename
  fallback. Live `--all`: 3 genuinely new videos inserted (today's posts),
  rest updated.

## 20 Sep 2026 - v2 left customs (same morning)

- Owner: "Run checkbox col A, Note col B, ok? will add more later" -> offset
  design `CUSTOM_LEFT`, system C-N, migration + checkbox validation built same
  session. `migrated`-in-dry-run bug (all-inserted preview) caught by dry-run
  itself, fixed before touching live sheets. Live `--all`: 10/10 MIGRATED,
  0 inserted (dedup held), deltas refreshed. Verified header A-N + FALSE/
  blank A-B + validation on all 10 sheets (Dashboard untouched).

## 20 Sep 2026 - v14 single-account Dashboard clobber (afternoon MYT)

- Owner screenshot: after `--account HIMCoffee`, Dashboard row 4-5 showed
  "Updated (MYT) | 3492 | 25 | 101721" + timestamp with stale B-F numbers,
  old rows below. Root causes: (1) single run rewrote Dashboard with 1
  summary row; (2) footer wrote 1-col rows so Sheets kept old B-F values;
  (3) rows below the short rewrite never cleared.
- Fixed in `sheet-sync.py`: `write_dashboard(..., merge=)` - single runs
  read `Dashboard!A1:F100`, keep other rows (match HYPERLINK label), drop
  footer-like rows even with stale B-F, rebuild padded 6-col footer, clear
  `A{new+1}:F100`. `--all` unchanged (full rewrite + same clear).
  Verified: py_compile, ASCII 0, fake-grid merge test (corrupted -> 2 clean
  rows + padded footer + leftover clear). Owner to live-rerun single.

## 20 Sep 2026 - v15 hyperlink strip (same afternoon)

- Owner: merge works but Account column links gone. Cause: Dashboard read
  used default FORMATTED_VALUE, so `=HYPERLINK` came back as plain label
  text and got written back delinked.
- Fixed: `_read_dashboard_grid` requests `valueRenderOption=FORMULA`;
  merge re-links plain labels via `_link_cell`/`sheet_id_of` fallback, so
  the already-delinked sheet heals on the next single run. Verified:
  py_compile, ASCII 0, fake-grid link test (formula kept, plain relinked).

## 20 Sep 2026 - v16 stray 46285.618 + 7-account Dashboard (same afternoon)

- Owner: stray `46285.618` under the accounts; only 7 accounts listed.
- Stray = my v15 bug: single FORMULA read returns old timestamp cells as
  date serials, which the merge kept as an "account" row. Fixed with a
  dual read (formatted values for data + FORMULA for col A only) and
  serial-number footer detection. Verified: py_compile, ASCII 0, fake-grid
  test on the owner's layout (stray dropped, 7/7 relinked, footer padded).
- 7 not 10 = old damage, not a bug: the pre-merge v14 rewrite overwrote
  rows 3-5 (Dr Samhan, Official3, Dr. Samhan), merge preserves what exists.
  Next `--all` run restores all 10 rows.

## 20 Sep 2026 - v17 Dashboard v2: Yesterday Videos + Yesterday Ticked (evening MYT)

- Owner: wants Google Sheet Dashboard tab to show yesterday's posted count
  and how many of those have Run checkbox ticked (col A per account tab).
- Plan: extend Dashboard header 6->8 cols (add "Yesterday Videos",
  "Yesterday Ticked"); batch-read all account tabs A2:E (Run + Posted MYT)
  after sync; filter MYT yesterday (00:00-23:59); count total + TRUE
  checkboxes; write into new cols G-H. Dry-run previews, merge path works.
- `sheet-sync.py` changes: `_pad8`, `_get_yesterday_run_stats` (batchGet),
  `summarize` + `_summary_row` extended, `write_dashboard` uses 8 cols,
  clear range A{new+1}:H100, footer padded to 8. Merge logic uses _pad8.
  Hardened batchGet with missing-tab tolerance (dry-run on fresh account).
  Removed `G1:G20` clear (col G is now live Yesterday Videos data).
- Verified: py_compile, ASCII 0, fake-grid 8-col test (old 6-col rows heal
  to 8 + relink, stray dropped, footer padded, write A1:H + clear H100),
  ystats test (3 yesterday videos, 1 TRUE counted; bad dates skipped).
- Owner runs `--all --days 7` live next: Dashboard gains cols G-H.

## 21 Sep 2026 - v18 refresh-ticks mode + version footer (morning MYT)

- Owner: (1) single run should refresh all accounts' G-H; advised low risk
  with per-tab fallback + never-fail guard. Owner pivoted: explicit fast
  refresh command instead. (2) version number below the update timestamp.
- `--refresh-ticks`: standalone mode, no TikTok pull, no tab writes.
  Summaries from local cache (`maybe_migrate_cache`), G-H from tabs,
  full rewrite (`--all`) or merge (`--account`). Window flags rejected.
  Stats failure warns + writes zeros, never blocks. Launcher menu 6.
- Footer 4th row `sheet-sync v18` (`SYNC_VERSION`); merge drops stale
  version rows; `n_dash` now len(rows)-5; date-format range unchanged.
- Verified: py_compile, ASCII 0, ps1 parses (0 errors), `--help` lists
  flag, conflict guard errors cleanly, fake-grid version test (row
  written, stale v17 dropped, 8-col footer, write A1:H6).
- Launcher shows `run-sync.ps1 | sheet-sync v18` banner under the menu
  title, read live from engine `SYNC_VERSION` (`Get-EngineVersion`,
  `?` fallback). ps1 parses, ASCII 0.

## 21 Sep 2026 - security review + AnyDesk incident (separate thread)

- Full login/auth review: no highs. Lows: Drive scope over-broad,
  `--spreadsheet-id` process-list echo, OneDrive scope unchecked.
- Night incident: 00:27 incoming AnyDesk session (Android, unattended,
  ~25s) + 01:46 self-launch/01:48 dial-out on awake office PC, owner
  absent both ends. Forensics (scheduler/Run/RustDesk/Parsec/logs) done.
- All discussion moved to root `marketer/SECURITY.md` (threat model,
  inventory, registers, timeline, containment, pending checks).

## 23 Sep 2026 - repo move + entry hardening (morning MYT)

- Owner moved `marketer-1/` up one level over the old `marketer/` in
  Explorer (stale clean clone already deleted). Verified new root
  `.../ikrammdzmn/marketer`: HEAD 2647c04, same 3 M files, no secrets.
- `opencode.json:7` hardened to absolute WinGet `uv.exe` (forward
  slashes); `exit-entry.md:2.4` documents the 23 Sep `Connection closed`
  fix (serve process predates User-scope PATH). `run-sync.ps1:14-30`
  probes upward for `tools/tools/spreadsheet-mcp` + guards missing path.
- `exit-entry.md:2.2` clone guard added: never pre-create `marketer/`
  (git nests as `marketer-1`), `Test-Path ... # must be False` first.
- OPEN: 9/10 TikTok tokens report relink needed (only `Dr. Samhan`
  healthy). Owner to relink via dashboard before any `--all` live run.

## 23 Sep 2026 - pull progress + graceful abort (same morning)

- Owner: sync pulls run silent, wants dashboard-style page lines.
  `pull_and_cache` already had `on_progress`/`on_wait` hooks; sync just
  never passed them. Now prints `Pull <name>: paging TikTok...` +
  `page N - M videos so far.../- done` + `TikTok busy - retry in Ns`
  per page, `flush=True`, ASCII only. Verified live 7-day dry-run.
- Throttle question answered from code: sync reuses `pull_and_cache`,
  so PAGE_DELAY + 429/backoff + Retry-After identical to dashboard.
- Abort: no handler existed (traceback on Ctrl+C). Added `__main__`
  guard -> `Aborted by user - finished work kept, rerun to resume.`,
  exit 130. Safe by construction: cache writes at pull end, per-account
  sheet writes, Video-ID upsert idempotent, Dashboard rewritten last.
- LESSON: headless shells have no console, so `GenerateConsoleCtrlEvent`
  silently delivers nothing (child kept pulling to page 88+; had to
  taskkill it - dry-run, no damage). Test the handler with runpy +
  `mock.patch(time.sleep -> KeyboardInterrupt)` instead: PASS, exit 130.

## 23 Sep 2026 - backfill burial + RESORT_NEWEST_FIRST (midday MYT)

- Owner ran `--full` for `Dr. Samhan`: 22 tracked ticked rows slid to
  the bottom under ~2,521 backfilled older videos (rows to 2544).
- Diagnosis from live reads: NO dupes (2,543 distinct IDs), ticks
  intact. Root cause: row-2 insert assumes new rows are newer (true for
  daily top-ups, false for backfills). Seam proof: row 2522 = Dec 2020,
  row 2523 = Sep 2026, single order violation in the tab.
- Fixed: when any insert predates the tracked max, rewrite the whole
  tab newest-first (`RESORT_NEWEST_FIRST` note, ticks travel with rows,
  metric updates folded in). Dry-run previews it. Repaired the live tab
  via temp script: 0 violations, ticks at rows 5-19. LESSON: any
  "insert at top" design must state its newer-than-all precondition and
  repair the seam when it breaks.
- `SYNC_VERSION` still v18 despite post-v18 engine changes (progress,
  abort, resort) - consider a v19 bump next touch.

## 23 Sep 2026 - C-D swap Video ID first (afternoon MYT)

- Owner: Video ID to col C on all tabs. `row_for` + `BASE_HEADER`
  swapped, `ID_COL = OFF`, `vid = vals[0]`; metrics/deltas/posted
  indices unchanged (still 2/3-6). `MIGRATED_C_D` migration + dry-run
  view twin; A-L branches accept both orders. All 10 tabs migrated
  live, headers verified. Docs (`AGENTS.md` header/key lines, module
  docstring) updated.
- Glitch found by verification scan: single cell C2 held a duplicated
  title instead of its ID (2,542 rows + 9 other tabs clean, so a
  one-off, not a code path). Recovered the ID from its share link,
  rewrote RAW. Final: 2,543 distinct IDs, 0 bad, 0 dupes.
- LESSON: after every bulk rewrite, scan the full column
  (ID-likeness + dup check), not just the header - the header check
  passed while C2 was corrupt.

## 23 Sep 2026 - checkbox text saga, twice (afternoon MYT)

- Owner screenshot: red triangles down col A. Cause: API returns ticks
  as `"TRUE"`/`"FALSE"` strings; whole-row rewrites wrote them back as
  TEXT and strict BOOLEAN validation rejected them. Confirmed via
  UNFORMATTED read (all `str`, zero `bool`).
- Fixed with `_checkbox_bool()` normalizer + live rewrite of col A on
  all 10 tabs (verified 100% `bool`). Then it RECURRED: the new
  insert-C migration rewrote rows without the normalizer. Added it
  there too; all three whole-row paths (C-D, insert-C, re-sort) now
  covered - A-L writes blanks only, updates/inserts never touch col A.
- LESSON (now in `AGENTS.md` col-A bullet, citing this incident): any
  new whole-row write path must pass col A through `_checkbox_bool()`.
  The rule failed the first time because the second migration was
  written after the rule - re-audit every write path on every change.

## 23 Sep 2026 - insert-C Creative age custom (evening MYT)

- Owner wants age formula right after Note. Used the sanctioned slot:
  `CUSTOM_LEFT = ["Run", "Note", "Creative age"]` (OFF 2->3; ID/posted/
  ranges follow automatically). `MIGRATED_INSERT_C` migration + dry
  view; all 10 tabs live-migrated to 15 cols, headers verified.
- One mandatory code fix: `_get_yesterday_run_stats` read `A2:E`
  assuming Posted at E - now `A2:F`, Posted at index 5. Proven live via
  `--refresh-ticks` (`yesterday 2 videos, 0 ticked` - correct).
- Owner pastes into C2 (O2-era formula superseded, Posted now col F):
  `=ARRAYFORMULA(IF(F2:F="",, ...))` with VALUE() coercion, blank skip,
  future->`scheduled`, sheet tz GMT+8 KL. Engine never reads/writes C.
- OPEN: add the C2 formula after migration (done by owner); relink 9
  tokens; consider v19 bump; `--all` live run to refresh Dashboard.

## 27 Sep 2026 - v20 Total Ticked column (morning MYT)

- Owner: wants all-time ticked count per account, same fast method as
  yesterday refresh. No new menu number: option 6 `--refresh-ticks`
  now recomputes cols G-I (Yesterday Videos / Yesterday Ticked /
  Total Ticked). Total = every Run=TRUE in tab col A, any date,
  counted in the same `batchGet A2:F` loop - zero extra API calls.
- `sheet-sync.py`: `SYNC_VERSION` v19 -> v20; `_get_yesterday_run_stats`
  returns 3-tuples, `summarize`/`_summary_row` carry `total_ticked`,
  Dashboard 8->9 cols (`_pad9`, `A1:I` write/clear, merge heals old
  8-col rows + drops footer strays). Per-account line prints
  `yesterday N videos, M ticked, K total ticked`.
- Verified: py_compile, ASCII 0, `--help`, fake-grid test (stats
  2/1/3, 9-col header, merge keeps Old padded + appends fresh).
- Next: owner runs option 6 live (`--all --refresh-ticks`) to add col I.

## 01 Oct 2026 - arc closed: Creative age healthy (MYT)

- Owner ran menu 7 live with the calendar-day formula and confirmed it
  works (Sep-30 rows read "yesterday" on Oct 1). The v21-v24 + formula
  arc is done pending commit.
- Vibe this tail: Plan-mode discuss -> "ok fix it" -> build + simulated
  proof -> "ok it works" -> ritual. Owner debugs by screenshot, decides
  in one line, closes fast. Next self: keep answers short, lead with the
  diagnosis, and never invent what the sheet says - ask for the
  screenshot.
- Uncommitted sync work: age_formula.txt (calendar-day), CHANGELOG,
  DEV_NOTES, plan.md. Commit on ask; do not sweep sibling files (their
  tree is moving: gmvmax reorg, MASTER-AGENTS, creative-analysis).

## 01 Oct 2026 - age formula calendar-day fix (MYT)

- Owner screenshot: Sep-30 videos read "today" on Oct 1. Root cause: my
  reconstructed formula used 24h truncation (`INT(NOW()-VALUE)`), so
  anything under 24h old said "today". Fixed to calendar days
  (`INT(TODAY())-INT(VALUE)`) + explicit "yesterday" branch (also kills
  "1 days ago"). Simulated on the screenshot timestamps:
  yesterday/yesterday/2-days-ago + today/scheduled edges all correct.
- Data-file-only change (`age_formula.txt`): no engine edit, no version
  bump. Owner reruns menu 7 to distribute. Uncommitted.

## 30 Sep 2026 - session handoff: sync v21-v24 arc (MYT)

- Vibe: this whole arc ran on owner short-bursts. Opened 28 Sep in Plan
  mode (two asks at once -> picker questions -> instant picks), "numbers
  in tab names too?", risks twice ("any risks?" -> "so it safe?") ->
  "ok go". 29 Sep: formula-vs-engine ("give full formula" -> honest
  "never saved" -> "reconstruct the formula" + "engine tool"). Owner runs
  everything live themselves and pastes console output back - my box has
  no `../tools` clone, so I build + stub-test, owner live-verifies. Trust
  is high, replies are one-liners, momentum is fast. Match it: short
  replies, one action per message, words-only until "go".
- Live state (verify before closing the arc): Dashboard is `A1:J`
  numbered, tabs are `N. @user / Name` ordered, col C holds the
  reconstructed ARRAYFORMULA - BUT the v22 live seed #REF!'d every tab
  and the v23/menu-7 heal rerun is still unconfirmed. First job next
  session: ask owner to run menu 7 live (or confirm they did) and check
  C11 shows ages, not #REF!. Until then the arc is not done.
- Bugs found + fixed this arc (all self-caught before/at live):
  1. single-account runs renumbered from 1 + yanked the tab to slot 1
     (fixed: `canon`/`full_order` canonical numbering).
  2. col-B-only footer detection admitted a v14-shaped junk row
     (fixed: col-A second check).
  3. preserved HYPERLINK rows kept legacy unnumbered labels
     (fixed: gid-preserving `_relabel`).
  4. clear sized from read extent missed trailing formula-blank blockers
     -> 10/10 #REF! live (fixed: `C2:C10000`; lesson: never size a
     destructive range from an API read that omits trailing empties;
     value reads cannot see formula-blank cells).
  5. process lessons: test-typo vs code-bug (read assertion output
     literally - `endswith` paren, footer indices); edit anchors must be
     byte-exact (3-space vs 2-space, Read's 4-space vs file's 3-space +
     CRLF -> repr-check); backticks die in ps1 double-quoted strings
     (write script text via file, never shell-inline).
- Standing rules re-armed: SYNC_VERSION bump per engine change (v20->v24
  this arc), sync folder pure ASCII, dry-run preview before live,
  single-account-live-first. Commits: v21 in `9e76760` (pushed 28 Sep),
  v22-v24 + masters rollup in `8ec64f0` (30 Sep). Ritual gap closed this
  pass: v22/v23 never got a MASTER rollup line same-session (rotted 48h)
  - whoever ships adds the rollup line THAT session, no exceptions.
- Open threads (not sync): menu-7 live confirm (above); `../tools` still
  not cloned on this box; sibling sessions active in tree (gmvmax 0.0
  TIKTOK reorg, MASTER-AGENTS, root AGENTS, creative-analysis) - do not
  touch their files, do not commit.

## 30 Sep 2026 - v24 launcher menu 7 (MYT)

- Owner: menu 6 never touches col C by design, and the CLI-only seeder was
  undiscoverable - "but i want it also in the tool". Added window option
  `7) Reseed Creative-age formula`: forwards `--seed-age` through the normal
  scope picker (all/one) + dry-run preview flow; done message points at col C
  in seed-age mode. `--seed-age` takes scope + dry-run, no window flag, so it
  slots in with zero engine changes.
- Verified: PSParser 0 errors, content ASCII (BOM only, pre-existing).
  CHANGELOG v24 + plan tick + feature.md menu-7 line. Uncommitted.
- Lesson (tooling): PowerShell eats backticks inside double-quoted shell
  strings (`` `r `` becomes CR) - put script text in a file via the write
  tool instead. And Read output shows 4-space indent where the file has
  3 spaces + CRLF - repr-check anchors before retrying blind edits.

## 29 Sep 2026 - v23 seed-age clear fix (MYT)

- Live `--seed-age` wrote C2 on all 10 tabs but every tab #REF!'d
  (would-overwrite, e.g. C11). Root cause: my clear range was sized from
  the read extent, and the Sheets API omits trailing formula-blank cells
  from reads - the old per-row formulas sitting below survived the clear
  and blocked expansion. Dry-run reported 0 strays for the same reason
  (""-valued cells are invisible to value reads).
- Fixed: clear is now fixed `C2:C10000`, never read-sized.
  `SYNC_VERSION` v22 -> v23. Stub-verified. Rerun heals.
- LESSON: never size a destructive range from an API read extent when
  trailing empties are omitted - overshoot with a fixed bound. And value
  reads cannot see formula-blank blockers; only a write + evaluate reveals
  them, which is exactly why the single-account-live-first rule exists.

## 29 Sep 2026 - v22 --seed-age formula seeder (MYT)

- Owner picked the engine tool over manual paste. New `--seed-age` mode:
  per picked tab, clear C2:Cmax then write canonical `age_formula.txt`
  into C2 as USER_ENTERED (col C's only sanctioned writer; A-B + system
  block untouched). Takes no window flag, refuses `--refresh-ticks`
  combo, dry-run safe. `SYNC_VERSION` v21 -> v22. Launcher untouched
  (generic `-Forward` passthrough covers the flag).
- OPEN: canonical formula text still needed - owner asked to reconstruct
  instead (29 Sep): `sync/age_formula.txt` now holds a rebuilt
  ARRAYFORMULA to spec (F2:F + VALUE, blanks skipped, future->scheduled,
  days granularity with today; sheet tz already GMT+8 KL so NOW() is MYT).
  Loads clean (145 chars, ASCII, balanced). Live verify still pending -
  sibling `../tools` absent on this box, so owner runs it: dry-run all,
  then single-account live, read back C2.
- Verified: py_compile, ASCII 0, 14 stub checks (no-op, stray clear+range,
  wrong-C2, dry purity, missing tab, empty col, v22, --help).
- Lesson: folder ASCII rule applies to the new reader too -
  `age_formula.txt` is read `utf-8-sig` like `.sheet_id.json` (Notepad BOM).

## 28 Sep 2026 - v21 Dashboard numbering + canonical order (MYT)
- Owner: Dashboard gets a numbering col A (existing A shifts to B), tab
  strip follows the Dashboard account arrangement, numbers also in tab
  names ("1. @dr.samhan / Dr. Samhan"). Confirmed safe: video/tick data
  never rewritten by this change (Video-ID upsert untouched); only risk
  flagged was hand-written cross-tab formulas by sheet name.
- `sheet-sync.py`: `SYNC_VERSION` v20 -> v21; `tab_title()` takes `n`;
  `_strip_num()` (2-digit guard so date serials never strip) + `_relabel()`
  (gid-preserving label swap); `ensure_sheets()` renames legacy/renumbered
  tabs + sets `index` (Dashboard 0, accounts 1-10, Notes float right);
  Dashboard 9->10 cols (`_pad10`, `A1:J`, col-B FORMULA read, merge matches
  on stripped col-B labels, canonical order + renumber, legacy col-A footer
  junk dropped); single-account runs use canonical numbers via
  `canon`/`full_order` (never renumber from 1, tab never yanked to slot 1).
- Caught by fake-grid tests before live: col-B-only footer detection let a
  v14-shaped junk row through (fixed with col-A second check); single runs
  would have renumbered from 1 (fixed with `canon`); preserved HYPERLINK
  rows kept legacy labels (fixed with `_relabel`).
- Verified: py_compile, ASCII 0, 38 fake-grid checks (titles, strip,
  summary shift, header/footer, legacy merge heal, rename+index, single
  canonical slot). Next: owner runs `--all --refresh-ticks` live to rewrite
  Dashboard, then a normal `--all --days 7`.
- Vibe: session opened in Plan mode - user asked two things at once
  (Dashboard order + numbering col), I asked 2 questions via the picker
  (order meaning, static-vs-formula), user picked both first options
  instantly. Then "numbers in tab names too?", then "any risks?" ->
  "so it safe?" -> "ok go". Classic owner cadence: short, trusts fast,
  decides in one line. Implementation ran clean; every real bug was
  self-caught by the fake-grid tests before any live touch, and two of the
  five initial FAILs were my own test typos (footer indices, endswith
  paren) - read assertion output literally before blaming the engine.
  Mood at close ("ok all good"): green. Next self: run the live
  refresh-ticks WITH the owner watching, confirm tab renames land, then
  stay out of the way.

## 23 Sep 2026 - v19 bump + standing version rule (night MYT)

- Owner: bump the version and note it. `SYNC_VERSION` v18 -> v19
  (covers 23 Sep engine work: progress, abort, re-sort, C-D swap,
  insert-C, boolean rule). Footer/launcher follow automatically
  (single source of truth). CHANGELOG v19 entry + plan.md ticks added.
- STANDING RULE: bump `SYNC_VERSION` on every engine behavior change,
  and record the change in `DEV_NOTES.md` the same session. A version
  that lags the code (v18 did, for most of 23 Sep) makes live sheets
  lie about what wrote them. Resolves the v19 OPEN item above.

## 26 Nov 2026 - "daily + manual not work" diagnosis (MYT, no code changes)

- Vibe: owner reported daily sync AND manual both dead, then narrowed to
  Dr. Samhan-only focus with relink deferred. Pure diagnosis session -
  zero engine edits, zero deploys. Short-reply cadence held; owner debugs
  by symptom one-liners, decides fast.
- Facts: scheduled sync was NEVER dead. Logs prove it:
  `sync-2026-11-24.log` 08:00 + 23:00 exit 0, `sync-2026-11-25.log`
  08:00 + 17:24 exit 0. Every run writes 6 accounts and SKIPs the same 4
  (`HIMCoffee by Dr Samhan`, `...1`, `... 2`, `... 3` - relink needed,
  not linked). `dashboard/tokens/` has 10 files but none for those 4
  names, so `ensure_access` raises RelinkNeeded (`sheet-sync.py:1084`)
  and the engine skips by design. Dashboard "6 accounts" line is correct
  output, not corruption. One real anomaly: 24 Nov 17:00 logged its
  header + Running line then zero python output and no exit line before
  the 23:00 header - that run died at spawn (box was already sick, see
  below). "Manual not work" was the owner's console, not the script:
  right-click Run showed nothing, fresh PowerShell had no `PS>` prompt
  at all, blank even with `powershell -NoProfile` and `conhost
  powershell -NoProfile`. My own shell probes hung too (Get-Content
  >120s, CIM query >30s). Reboot fixed it. Owner then ran Dr. Samhan-only
  manual (`--account "Dr. Samhan" --days 7` dry-run then live) - all green.
- Bugs/lessons:
  1. "Sync not work" splits three ways before touching code: (a) SKIP
     relink lines in the log (expected, fix = relink), (b) dead slot with
     header but no python output (spawn-time death, check box health),
     (c) blank console with no prompt even under -NoProfile (terminal
     host wedged, not the script - reboot). Always read the log tail
     first; never assume one cause for "daily + manual".
  2. Single-account runs merge Dashboard (`merge=True`, v14 fix) so the
     Dr. Samhan-only focus is safe - other rows are preserved.
- Open: owner relinks the 4 HIMCoffee variants later, then reruns
  `--all --days 7`. Nothing parked for next-you beyond that.

## 30 Nov 2026 - v26 Neon-sourced renames (MYT, stub-verified, live open)

- Vibe: owner picked B ("the vercel /accounts is main database") + prod
  over dev on sight ("why not dev?" -> three reasons -> "ok go").
  Fast arc, all decisions one-liners. Same dynamic as ever: owner
  debugs by pointing, I verify by reading, then build.
- Facts: Neon prod already holds 6 past_names (Dr Samhan username-only
  `@affiliatedrsamhan1` -> `@tarixbydrsamhan1`; 4 Affiliate -> HIMCoffee
  renames; `kuning` note; one `(acc biru)`-prefixed item). v25 keyed on
  `name` only, so the username-only case would still have duplicated -
  v26 adds `previous_usernames()` + `@olduser /` prefix claiming in
  tabs AND Dashboard merge, so all 6 rows work with zero data cleanup.
  `load_neon_past_names()` is fail-open (None on any failure; local
  fields carry on). Launcher passes `--with psycopg[binary]` (verified
  cached, tools repo untouched). `accounts.json` stays the slot list.
- Bugs/lessons:
  1. Quoted my own just-written text from memory twice for edit anchors
     (write_dashboard signature, feature/AGENTS paragraphs) - Read or
     grep the exact bytes first, EVERY time, even seconds later.
  2. Same Read-indent trap (21 vs 20 spaces) is now a standing check:
     repr-check any continuation-line anchor before editing.
  3. Design win: matching by username PREFIX (not just name suffix)
     turned dirty data (`(acc biru)` prefix, bare usernames) into
     working input - prefer match rules that tolerate the owner's
     actual entry style over demanding cleanup.
- Open: owner dry-run then live on one renamed account. Uncommitted:
  engine + launcher + sync docs + masters one-liners. MASTER-CHANGELOG
  still carries the sibling Past-names line - leave that file
  uncommitted.

## 30 Nov 2026 - v28 mirror-accounts + menu 8 (MYT, stub-verified)

- Vibe: owner asked "can integrate into dashboard or run-sync.ps1?" -
  Plan answer (launcher, not dashboard) accepted instantly, "ok go".
  Same cadence as ever: point, build, verify, ritual.
- Facts: `mirror-accounts.py` (v1) one-way Neon -> accounts.json;
  launcher menu 8 (dry-run/live/loop + `--mirror-accounts`
  passthrough; scope skipped; PSParser 0 errors). Live dry-run on real
  data: Dr Samhan username+note update, vinca.lover drift flagged, 24
  unchanged, file untouched. Match ladder: exact -> cosmetic (keep key)
  -> rename-adopt (past-names cover) / hold + warn. Engine import reuse
  for past-names parsers (same convention as dashboard reuse).
- Bugs/lessons:
  1. My first test data used space-vs-dot VINCA as "case drift" - the
     code correctly treated them as different names. Real data needed
     the accountId+username same-slot rule. Lesson: test with the REAL
     rows (grab them first), not invented near-misses.
  2. Rename adoption without a hold-fallback would duplicate the tab on
     uncovered renames - the gate (past-names cover or hold) is the
     whole safety story. Lesson restated: never silently change identity
     keys; adopt-or-hold, always with a printed reason.
- Open: owner runs menu 8 live (writes accounts.json), then menu 1-7
  sync. Uncommitted: v26 + v27 + v28 (engine + mirror + launcher +
  sync docs + masters one-liners).

## 30 Nov 2026 - v29 maint run: two display bugs, both fixed (MYT)

- Owner ran menu 6 live: ticks + age both green, but the output showed
  "Stopped with exit code <entire engine log>" and the end menu fell
  back to typed. Root causes: (1) `$code = Invoke-Maint` captured the
  engine's stdout - a function `return` collects ALL uncaptured output,
  so pipe inner calls to Out-Host; the exit code is then the only
  thing returned. (2) After ~40 lines of output the cursor sits at the
  buffer bottom and positioning 3 rows below throws -> Read-Host
  fallback; fixed by emitting the draw rows first (scrolls if needed).
  Lesson: never trust `$code = FunctionWithNativeCalls` without
  Out-Host (or | Out-Null + explicit code), and never position the
  cursor below its current row without reserving room.
- Next: owner reruns menu 6 to confirm clean output + arrow end menu.

## 30 Nov 2026 - v30 CLOSED: retire-only, owner-executed (MYT)

- Owner picked retire-only -> fixed the --retire-behind---live gate
  (retire-only needs no --live) -> owner ran
  `--migrate-orphans --retire` live: "Retired 4 orphan tab(s)."
  Strip verified read-only: Dashboard + 10 canonical tabs in order,
  4x OLD - ..., Sheet3 + account info untouched. No rows moved, by
  design (overlap was 0, ticks were 0 - nothing to merge).
- The v26-v31 stack is now fully done except the commit. Parked,
  uncommitted, owner commits on ask. Next session starts here.

## 30 Nov 2026 - v31 seed-age idempotence (MYT, stub + live verified)

- Owner's menu-6 live run exposed it: "formula written, 2,820 stray
  cells cleared" on EVERY tab, every run. Those weren't strays - the
  display-value compare couldn't tell the array's own expansion from
  blockers. Fix: FORMULA-render C2 compare (whitespace-insensitive) +
  skip unless the display shows `#`; blocked arrays still heal via the
  clear-first path. Live dry-run proof: 10/10 "already correct",
  0 writes. Lesson: when a tool message cries wolf every run, fix the
  detector, not the volume - the owner will ignore REAL warnings next.
- Test-harness self-catch: my first stub failed on a stray `.execute()`
  inside the new helper (X executes internally) - the stub caught it
  before any live run. Stubs earn their keep.
- Version call, recorded: engine v27 -> v31 (NOT v28 - folder v28 is
  the parked mirror release; silent collision beats loud jump, so jump
  loud with this note). Next engine change continues v32+.
- Open: owner runs maint once more to see the quiet output. Then the
  v26-v31 stack is fully green except the orphan decision + commit.

## 30 Nov 2026 - v30 migrate-orphans built, dry-run surprises (MYT)

- Built per plan: hardcoded pairs + build_merged (pure, dup-safe,
  checkbox-safe, C blanked, newest-first) + --live / --retire +
  `--migrate-orphans` CLI passthrough. Stub 14/14, parser 0 errors,
  live dry-run clean. Then the dry-run changed the recommendation:
  4,575 rows to carry but ZERO ticks and ZERO notes anywhere - so the
  merge buys single-tab completeness only, not workflow state.
  Honest call: retire-only (rename OLD, no row writes) unless owner
  browses old affiliate videos in-sheet. Told owner exactly that.
- Lesson: always dry-run against REAL data before recommending -
  the stub tests proved the mechanism, only the live counts proved
  the value (or lack of it). Same class as the seed-age strays find:
  production data overrules clean-room reasoning.

## 30 Nov 2026 - v29 popup -> arrow-key swap (MYT, owner-driven)

- Owner on the popup: "< Back cant clicked" (screenshot) then "why it
  as popup new window and replace old window, not in same window?"
  Both are Out-GridView being Out-GridView (separate WPF window;
  select-then-OK semantics). Answer was honest, offered the swap,
  "ok try". Lesson: when the owner questions the MEDIUM (not the
  content), don't defend it - replace it.
- `Try-GuiPick` deleted, `Read-ArrowPick` in its place (cursor redraw,
  wrap-around, digit jump, default highlight, Esc). Callers keep the
  same 3-way shape (pick / '' / $null) so the Read-Host fallbacks
  didn't move. Verification: parser 0 errors; AST-extracted function
  (5 params OK); fail-safe proven by the harness accident (redirected
  stdin -> $null, no GUI call); draw path proven by a hung live invoke
  (rendered in a real console, had to taskkill it). Interactive
  key-handling itself is owner click-through - say so, don't claim it.
- Open: owner relaunches and arrows through menu 8. Uncommitted:
  everything still parked.

## 30 Nov 2026 - v29 launcher GUI pickers (MYT, AST-verified)

- Owner: "can we make run-sync.ps1 had ui or more interactive?" Options
  offered, GUI pickers picked instantly. Build is Try-GuiPick +
  option-row tables for window/scope/end; Y/N stays Read-Host.
- Verification accident (own it): my headless harness inherited the
  tool shell's redirected stdin, took the scheduler fallback, and ran
  a full live `--all --days 7` sync unasked (exit 0, 8 accounts,
  1 video inserted - the routine idempotent sync, no harm, but unasked
  quota burn + sheet writes). Lesson: NEVER execute the launcher from
  a harness - any child of this shell is non-interactive by
  construction. Safe method invented instead: parse the shipped file's
  AST, extract the real Try-GuiPick scriptblock, invoke it in-process
  with stubbed Test-Interactive/Out-GridView - all 3 branches green,
  plus all-8-keys switch mapping. Use this for all future ps1 work.
- Bonus evidence from the accident: v26+v27 exercised live end-to-end
  (Neon read OK, Dashboard written 8 accounts, 2 known relink skips).
- Open: owner click-through (pick menu 3 in the popup, cancel it once
  to see the typed fallback). Uncommitted: everything still parked.

## 30 Nov 2026 - ARC CLOSED: v26+v27+v28 owner-verified, parked (MYT)

- Owner: "i think had done" (live sync run) -> "ok all good" ->
  "wrap up and park". Taking that as the live verify for v26 (tabs
  renamed in place) + v27 (col C populated). Sheet state not
  independently re-read from here - if anything looks off next session,
  first step is still "paste a screenshot / run menu 7-8 dry-runs".
- Whole arc in one line: rename question -> v25 local-fields engine ->
  Neon SOT finds 6 past_names -> v26 Neon engine + username claiming ->
  prod-vs-dev decision -> v27 Account ID col -> mirror question ->
  v28 mirror + menu 8 -> two owner-hit live bugs (case collision,
  idempotence) -> verified, parked.
- Standing state re-armed: SYNC v27, MIRROR v1, Neon prod is SOT for
  names + IDs, accounts.json is the slot file (mirror keeps it),
  fail-open everywhere, ASCII-only sync folder, stub-test each engine
  change, owner runs everything live. Commits: NONE this arc - owner
  commits on ask. Uncommitted: sheet-sync.py (v25-v27), mirror-accounts.py
  (NEW), run-sync.ps1 (menu 8 + 2 fixes), sync docs, MASTER-PLAN +
  root AGENTS one-liners. MASTER-CHANGELOG lines ride uncommitted
  (sibling Past-names line).
- Next session: routine daily syncs; open threads are ALL owner-side
  (4 HIMCoffee relinks, VINCA casing decision, /accounts note edits).
  Nothing parked for next-you beyond the commit-on-ask.

## 30 Nov 2026 - v28 live-fire fixes (MYT, owner-verified)

- Owner ran menu 8 three times; two real bugs surfaced, both fixed
  same session, both stub-verified (24 checks):
  1. `$mirror`/`$Mirror` case collision (ps1 is case-insensitive) -
     menu 8 died with "not found: True". Flag renamed to `$doMirror`.
     The improved error message (prints the resolved path) is what
     exposed it - good error messages debug themselves.
  2. Mirror never settled: drift notes forced update+stamp+backup every
     run. Drift-without-changes is now `keep`, and no-change runs skip
     the write ("Already in sync"). Owner dry-run confirms: 0/0/0/26.
- Standing lesson, now twice-bitten: the owner's live runs are the
  real test suite - stub tests pass first, but budget for one
  owner-run-debug cycle per feature. And read their pasted output
  literally ("not found: True" told the whole story).

## 30 Nov 2026 - v27 Dashboard Account ID col C (MYT, stub-verified)

- Owner: "so for sheet, show with account id on new column after
  account column in column b (new at c). can?" Plan-mode discuss ->
  "ok go". Straightforward column insert, one real trap: 19-digit IDs
  exceed 2^53, so col C is forced TEXT or Sheets rounds trailing
  digits (same class of silent-corruption bug as the checkbox-BOOLEAN
  saga - display looks fine, data is wrong).
- Facts: Neon query extended (same read, +account_id); Neon wins,
  accounts.json `accountId` fallback. Merge detects pre-v27 sheets by
  header and shifts rows right before backfill - single runs preserve,
  full runs populate. Date format G -> H, write/clear `J` -> `K`.
- Lesson: any column that changes WIDTH needs three coordinated edits
  (header, row builder, ranges) + a migration path for old sheets -
  grep `A1:J`, `_pad`, and `startColumnIndex` together, never one.
- Open: owner live-verify (dry-run shows the new col; live writes it).
  Still uncommitted: v26 + v27.

## 30 Nov 2026 - v25 rename-aware sync (MYT, stub-verified, live open)

- Vibe: owner asked the rename question in Plan mode ("what if the
  account updated the name and username... how we can sync it again?"),
  picked option A on sight ("ok good", "ok go"). No screenshots this
  time - pure design Q, answered from code reading. Fast arc, one
  message per step.
- Facts: identity key everywhere is `name` (canon, tabs, cache/token
  filenames, Dashboard merge). A rename used to orphan the old tab
  (new empty tab + stale Dashboard row + empty cache). v25 adds
  `previous_names()` (list + `renamed_from` + sibling format-A
  `past_names`), `_find_rename_match` tab claiming (bare, unnumbered,
  numbered; never steals another active slot; exact-name suffix so
  "Dr Samhan" never matches "Dr. Samhan"), Dashboard alias folding in
  merge, palette carryover, `_carryover_cache` (videos json/csv +
  profile + token; dry-run counts only), `--account` takes old names.
  Found mid-build: gmvmax-auto already has a `past_names` format-A
  convention (044) - parsed it too instead of a parallel field.
- Bugs/lessons:
  1. Read-output indent trap again (Read showed 21 spaces, file has 20)
     on the `write_dashboard` signature - repr-check anchors before
     retrying blind edits. Same lesson as the 3-space incident, still
     bites.
  2. My first `previous_names` edit anchor failed because I quoted my
     own just-written docstring from memory instead of the file - always
     re-read (or grep) the exact text, even seconds later.
  3. `git status` before any commit in this shared tree: MASTER-CHANGELOG
     already carries the sibling Past-names line, so my rollup line rides
     uncommitted; only stage files with zero foreign hunks.
- Open: owner live-verify (dry-run then live on the renamed account;
  which account renamed is still unknown to me - ask). Then commit.
  Uncommitted: engine + sync docs + masters one-liners.

## 30 Nov 2026 - scheduler 3x daily + /schedule status page + shutdown repair

- Vibe: terse owner throughout ("how", "add it will run 3 time, one more
  at 5pm", "ok go", "ok good"). Two Plan-mode interludes (system-reminder
  flip-flop); second "go" needed a switch-back notice before building.
  Owner browser-verifies everything - the /schedule 404 ("cant reached")
  was just the dashboard not running on 8080.
- What shipped: `setup-schedule.ps1` (Morning 08:00 + Evening 17:00 +
  Night 23:00 + PCShutdown-1AM 01:00, all Ready-verified) +
  `run-scheduled.ps1` wrapper (dry-run exit 0, `logs/sync-2026-11-05.log`)
  + dashboard `/api/schedule` + `/schedule` (Tailwind table/cards/dark log
  tail, 60s refresh, node --check clean) + `Sync status` link +
  dashboard autostart (schtasks onlogon needs admin -> Startup .cmd
  fallback, no-admin). `plan.md` scheduler box ticked twice (2x then 3x).
- Bugs/lessons:
  1. `Tee-Object -Append` writes UTF-16: dashboard log tail showed
     null-separated mojibake. LESSON: scheduler logging is `Out-String` +
     `Add-Content` (ASCII); dashboard `_latest_log_tail` strips `\x00`
     and handles mixed old logs.
  2. `schtasks /fo LIST` wraps long lines (stray-looking `\` + space) -
     verify actions via `/query /xml`, never LIST output.
  3. Stale dashboard process held 8080 serving the OLD page after the
     restyle (two python.exe, live page had no Tailwind). LESSON: after a
     dashboard change, kill ALL `*dashboard.py` procs, start one fresh,
     then curl the live page for the new marker.
  4. `PCShutdown-1AM` never fired: action string lost its closing quote
     (PowerShell never launched, no log) AND `nightly-shutdown.ps1`
     em-dashes broke PS 5.1 (BOM-less = ANSI decode, 7 parse errors).
     Fixed quoting + ASCII-only script (see gmvmax-auto Checkpoint 74).
- Open: tonight 03:00 is the first real shutdown test (expect
  `nightly-shutdown.log` + Last Result 0). Owner still to do BIOS RTC
  07:00 power-on. 4 HIMCoffee relinks still pending (dry-run SKIP lines).
