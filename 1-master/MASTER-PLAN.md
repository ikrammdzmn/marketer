# MASTER-PLAN — marketer repo overview

> Read this first in any new session. Then read the folder plan for where you will work.
> Detailed GMV auto plan lives in `2-gmvmax/gmvmax-auto/masterplan.md` (not duplicated here).

## 1. Repo map (what lives where)
- `2-gmvmax/tiktok-creative-analysis/` — Static creative analytics (single + bulk dialects, multi-file compare ≤31 with auto-pick Combine/diff, trend per creative: day columns + line chart + sparklines + solo popup + ROI/CPM/AOV metrics, dot-only chart hover with vs-prev moves, insight engine + verdict filter + `?insight` links, exploration guide + clickable pills + status-by-day KPIs/chart with green-red deltas + 7 on-demand stages, SOP bars, folder-grouped filename-chip picker, click-to-copy Post IDs, manager CSV export, shop daily trend (GMV-Max cards +
dashboard-pattern calendar + vs-previous deltas), loading spinner + locked
load buttons). Pure HTML/CSS/vanilla JS, no build (`app.js?v=54`). Authoritative `data/accounts.json` (20 entries × {name,username,accountId,note,active,live,topAffiliate,updatedAt}, exact-match on name); `data/catalog.json` (4 campaigns + 18 products, user-named); `data/targets.json` (SOP topN/minImpr/maxCPM, null = auto). Local `server.py` (127.0.0.1, accounts+targets savers, silent `/health` + probe quiet list) + `start-server.bat`; loader auto-picks newest `source-file/*.xlsx` by end-date. Statuses in its `plan.md`; releases in `CHANGELOG.md`; user guide `feature.md`; handoff `DEV_NOTES.md`.
- `2-gmvmax/tiktok-account/` - Display API dashboard (own videos + post times). Python stdlib + Tailwind, localhost 8080. `tester.py` FROZEN. 17 Sep: 429 throttle/retry, range + limit pulls (merged cache), unlink, calendar UX, thumbnails, link-mismatch guard. 20 Sep: live Refresh progress popup (stream, same-connection) + last-fetch stamps + `#`-first CSV export (committed `4f9a792`); `sync/` daily Sheets bridge committed 23 Sep (`2663c7a`, v19: progress, abort, re-sort, Video-ID-first, Creative-age col). 23 Sep: picker shows `active` from accounts.json (uncommitted). Statuses in its `plan.md`; releases in `CHANGELOG.md`. Agent note: `NEON_NOTE.md`. 28 Sep: `sync/` v21 (Dashboard No col, numbered tabs, canonical order, uncommitted).
- `1-knowledge/tiktok-strategy/` — Himwellness Growth OS playbook (`himwellness-playbook.html` + `broad-strategy.md`, archived broad reference). Monthly ops pointer: `1-knowledge/tiktok-strategy/docs/ads-monthly-continuation.md` + Notion `ADS MONTHLY`; TTAM event-seeding procedure: `1-knowledge/tiktok-strategy/docs/event-seeding-campaign-guide.md`; funnel audience map + checklist: `1-knowledge/tiktok-strategy/docs/funnel-audience-structure.md`. Business guardrails live here: ROI ≥7.0, CPA ≤RM21.18, 1 campaign/SKU, TTAM feeder role, dayparting windows, payday surge. Offline, localStorage.
- `1-knowledge/tiktok-event/` — HIMCOFFEE RACI MASTER (`index.html`, vanilla single-file, local-only, no build). Timeline 2026–2030 + RACI Worksheet + 5T/3M Blueprint + workload + CSV + local PIN seats. Reference: `raci_campaign_dashboard.tsx` (React+Firebase, FROZEN) + `tiktok-prd` (PRD v1.0.0). Statuses in its `plan.md`; user guide `feature.md`; handoff `DEV_NOTES.md`.
- `1-knowledge/0-0-tiktok/gmvmax/` — Knowledge only: `gmvmax.md` (algo realities, §3 points at product glossary) + `product/exploration-status.md` (canonical TikTok stages + `Available` exclusion rule) + `product/*.xlsx`. No code goes here.
- `2-gmvmax/gmvmax-auto/` — GMV Max hourly live 04 Oct (`marketer-hw.vercel.app`, shop 1): M7 views (Total/LIVE/Product/TTAM/ROAS, sessions drill, ON/OFF pills + delivery badges/rollups) + M9 hourly (Neon hour rows `001–011`, dashboard Hourly metric + Chart.js graphs, Telegram 3-message set + `/fetch` day + `/fetch_hourly` hour + `/start` status + Total, jar rows, ROI H·D, Bud%, verdict, chart buttons, real-time partial tags, ON-filter; deployment behind Vercel protection, webhook URL carries bypass query) + P0 local read-only (prod OAuth, net ROI locked fee 25%, 30m scheduler). Shop token live 08 Oct (Custom app authorized Active/Unlimited/MY, exchanged + cipher, Vercel env + Neon seed-on-first-refresh, admin one-tap `/api/shop-token`); 24–27 Sep shop API 163,540/988 vs ads 169,805/1,012 (-3.7%), manual-gap recheck parked. Next: Phase B creative (KPIs/verdicts/trend on daily rows); manual-gap recheck still parked. Code: `collector.py` + `live_view.py` + `prod_auth.py` + `shop_auth.py` + `dashboard/` 8082 + migrations `001–015` + TTAM preset store (`ttam.presets`). See `2-gmvmax/gmvmax-auto/plan.md` + `DEV_NOTES.md` + `feature.md` + `telegram_message.md`.
- `docs/` — `terms.html` + `privacy.html` (GitHub Pages, TikTok app review). `tiktok*.txt` at root = domain verification. Never move/rename without updating TikTok app form.
- `1-2-tools/g-sheet_tools/` — Sheets Apps Script tools (bound scripts, no server, own
  `AGENTS.md`): `aff-notify/` 4x-daily Affiliate Collection digest
  (email `code.gs` + Telegram `tg_bot/` group-topic sender, both
  live-tested 27 Sep: buckets, mention ping, full/condensed styles;
  triggers pending). Docs: `plan.md` + `DEV_NOTES.md` +
  `feature.md` + `CHANGELOG.md`.
- `1-1-sales/tiktok-shop-hourly/` — static shop-hourly reporting (NEW 30 Sep, uncommitted):
  third-party shop API, shop 1 first; single/range day-by-day fetch (session
  auth, max 31) + saved-JSON fallback, sums-vs-footer gate, recomputed ROAS,
  missing-vs-zero hours, Chart.js lines, combined CSV. Quirks: flat feed ROAS
  (recomputed), allocated hourly spend (shape-only). Statuses in its `plan.md`.
- `3-ttam/campaign-performance-analysis/` — Metric Scorer (NEW 05 Oct,
  uncommitted): TikTok campaign-report xlsx in, 11 OMTM out (ERRI/HPS/ACS/CES/
  EDS/VVES/RVS/HRQ/RES/LQS/BCE) with KILL/WATCH/SCALE flags + OVERALL verdict,
  kill-list cut simulator, CSV export; bands from JSON presets (`presets/`,
  one file per campaign + manifest), metrics from JSON registry
  (`metrics.json`) with in-UI manager. Pure HTML/vanilla JS, localhost :8123
  (creative keeps :8000). Spec `metric.md`, plan `metric-plan.md`, own
  `AGENTS.md`/`feature.md`/`DEV_NOTES.md`/`CHANGELOG.md`.
- `1-1-sales/sales-performance-analysis/` — sales analysis (plan v0 only
  05 Oct, uncommitted): 1–5 Oct Him.DrSamhan TTAM (RM20,668, 0 sales, CPM/Impr
  verdicts) + GMV Max (RM61,515, 9.29x, ROI 7.0 cut/boost) + L3-exclusion math
  (2.42x→3.27x). Distinct from Metric Scorer. Statuses in its `plan.md`.
- `opencode.json` (committed 23 Sep `2663c7a`) - opencode MCP pointer: `google-sheets`
  local via absolute WinGet `uv.exe` (forward slashes) + local `tools/` path, secret-free
  (`{env:GOOGLE_SHEETS_CRED}` only). Antigravity counterpart
  `~/.gemini/config/mcp_config.json` also wired (was 0 bytes).
- Sibling `../tools/` (private GitHub `ikrammdzmn/tools`, `main`) — `spreadsheet-mcp` cloned 19 Sep
  (`uv` 0.12.17, `uv sync` OK), 27 Sheets tools; repo live with docs +
  `bootstrap.ps1` (commits `3a27f20`, `70f1700`, push confirmed 20 Sep);
  20 Sep: key landed (`GOOGLE_SHEETS_CRED` SET), Sheets + Drive APIs on,
  scratch read/write GREEN on shared `mcp-scratch` (get → read → write →
  append → read-back → clear). Workspace rule: SA cannot create sheets
  (403 expected) — human creates + shares as Editor. Own
  `AGENTS.md`/`DEV_NOTES.md`/`feature.md`. Next Sheets work roots in that repo.
  Still open: IDE restart + in-IDE `get_spreadsheet_info`; `gh` not installed.
- `1-master/` — this file + `MASTER-CHANGELOG.md` (repo rollup) + `MASTER-AGENTS.md` (shared conventions) + `antigravity-aistudio.md` (IDE transfer guide, not product code).
- Restructure 05 Oct Phase 1+2 (staged, uncommitted): dash folders; all live tools in numbered homes. Owner steps still open: Vercel dashboard Root Directory → `2-gmvmax/gmvmax-auto/online` + redeploy (`npx vercel login` first) + Telegram `/tg-probe?keep=1` + `/fetch` re-test. Detail: `repo-docs/repo-restructureplan.md`.

## 2. Current status (2026-09-20, midday)

- 08 Dec: `tiktok-live/recorder` v1.2 adds account username to panel/folder/CSVs
  on top of elapsed/countdown, Open CSV folder, and 10m no-change auto-stop;
  owner is testing live; Open-folder and 10m auto-stop checks remain. See
  `2-gmvmax/tiktok-live/recorder/DEV_NOTES.md`.

- 16 Dec: `gmvmax-auto` Ads Manager tab = organic vs ads per creative (`/api/seller-creative/ads`, FULL JOIN on post ID, campaign expand, Ads ÷ Organic ratio never a share or sum; `daily_rows` stale after 17 Nov so recent ranges lack the ads side; Marketing API integrated pull parked). tsc clean, deployed `dpl_UpDwivWEZNbm73DUN9gCpBUJ4LW8`, uncommitted. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 79.
- 13 Dec: `gmvmax-auto` Seller Creative per-product rows (045–047) + product picker/filter/dots + post-ID copy/multi-ID popup search + toolbar redesign + hierarchical Affiliate filter + refresh rotation/targeted refresh + per-module tab titles + product census + Sync product rows + image sweep (B159–B160; tsc clean, deployed `dpl_nwuoQwJpJEa9EsfMczsB4gnRJNuF`, committed `4a4f29c`). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 79.
- 12 Dec: `gmvmax-auto` /catalog refresh + @ prefix toggles (editable campaign/product IDs with product relink, Product GMV Max Campaigns table + headers + campaign dropdown, collapsed Archived section; three independent display-only @ toggles on accounts table / live preview / live board; B156–B158; tsc clean, undeployed, uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 78.

- 19 Nov: `gmvmax-auto` shop-live 3-tab redesign + GMV/TTAM blend + hour slice + creator auto-refresh (grouped picker/Load-more; ads/ttam-options/blended/hourly-blend/hourly-probe routes; hourly grains verified on prod; 6 deploys, tsc clean, uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 72.

- 18 Nov: `gmvmax-auto` pill task-notes + overdue + live refresh + toast confirmations (undone notes + ≤3 `[overdue]` in ticker, task-first; window event → instant pill refetch; success toasts; 3 deploys, tsc clean, uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 71.

- 17 Nov: `gmvmax-auto` Evergreen Top-5 v2 (cards by Untung + analysis box) + Kuat month-buckets (`/api/seller-creative/evergreen`, last 3 full months, auto-roll; 32 Evergreen/17 Kuat live) + 91d backfill (~19.8k video-days, 0 failed) + TikTok player death confirmed server-side (oEmbed rescue built, tap-tested dead, rolled back; preview images parked on product-thumb route); 4 deploys, tsc clean, uncommitted. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 70.

- 16 Nov: `gmvmax-auto` doc-08 analysis panels (hook 3-tier, endurance bands, ROI≥8, win order, honesty caveats) + validator vs 810 examples (81/76/100/87%) + `?` hint bubbles + Evergreen v1 Calon table + backfill nightly proof (topic-30 digest); 3 deploys, tsc clean, committed. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 66.

- 15 Oct: `gmvmax-auto` AI Analyst module (`/ai`: GMV/TTAM/Shop ticks + follow-up chat, text-only Gemini insight; `/ai/guardrail` per-user guardrails; live TTAM campaign-grain scores; dep-free markdown renderer). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 41.
- 15–17 Oct: `gmvmax-auto` AI Analyst WoW upgrade (equal closed-day windows, EN/MS toggle, top-10 campaigns with deltas/worst/fallers, TTAM flags + verdicts, numbers-first; plain-words rule PENDING — tsc blocked by other session's `shop-cost.ts`). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 43.
- 17 Oct: `gmvmax-auto` TTAM metric groups probed (Groups 1–4, `?group=` split; true `onsite_*` Shop funnel names green) + sfv → true focused-6s `engaged_view` (deployed `dpl_xGAVhvgcpWnuxAyoT4raHLUBfyUN`) + `ttam-metric-registry.md` (62 keys, raw Kill/Scale TODO) + Shop Analytics probe (no 90d/assisted anywhere) + `1-2-tools/TTAM Analytic/` masterplan + sample-13 parked (needs owner Kill/Scale → userscript). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 44.
- 20 Oct: `gmvmax-auto` Accounts live-notes (`030`) + live board (`/accounts` preview + `/accounts/live`) + module permissions (`031` scopes, deny-by-default gates, Access scope editor; owner ran `031` on prod, deploy pending). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 46.
- 28 Oct: `gmvmax-auto` TTAM live-Ad triage in owner's Chrome via browser MCP (CPC strictly >0.04 → 13 ticked = 9 KILL + 4 WATCH, full post IDs logged; Ads Manager table is shadow-DOM + restores selection on re-render; new untracked skill `skills/browser-access/`). Docs only, uncommitted. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 52.
- 14 Nov: `gmvmax-auto` seller-creative arc (fetch popup, single-GMV Top-5 + tappable player+data panels, /accounts B-taxonomy, Untung = GMV×0.35 − kos, Product 5-list Top-5 per docs/04, All Creative hub, local seller-backfill.py + 12:30am task; 16 deploys; B-none). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 64.
- 14 Nov: `gmvmax-auto` sidebar reorg (collapsible sections + Live/Product/Accounts groups, shop row killed, Seller Creative → TikTok Shops, 3 new icons, Shops funnel order, TTAM rename; 9 deploys; B-none). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 62.
- 12 Nov: `gmvmax-auto` calendar TikTok parity + long ranges everywhere (dual Last-7, Sun weeks, 3/6/12m chunked fetch + merge, progress popup w/ elapsed/ETA/stay, hover preview, dd-mm-yyyy labels; B147–B149; 8 deploys). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 61.
- 10 Nov: `gmvmax-auto` Seller Creative fix saga (B138–B144) + Phase 1 table upgrades + hourly retry (B145) + ROI bands/General tab + zero-spend plain (B146 scope; 14 deploys, owner runs 038+039). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 60.
- 04 Nov: `gmvmax-auto` creative Sync-flex (calendar chunking) + Insight port (Boost-sec KIV) + `?noCard=1` + server-exact global `?kind=` + comma `AUTH_ADMIN_EMAIL` (owner env pending) + freshness pill (B133–B134). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 57.
- 01 Nov: `gmvmax-auto` creative SCALE Top (All/10/20/30/Custom over Spend/GMV order) + calendar popup task notes (opens on task-only days, notes block mirrors SidePanel; B132). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 56.
- 01 Nov: `gmvmax-auto` /accounts UX polish (@ usernames, top-only actions, Save auto-exits, Cancel discards, dynamic live-board cards + Unlabeled; B131; tsc clean, undeployed, uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 55.
- 29 Oct: `gmvmax-auto` creator grants + affiliate room detail LIVE (036/037, temp grant page, creator-token Live Data `v202502` bundle, `(creator ✓)` badges; B123–B130; support tickets HELD, 35 creators to go). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 54.
- 29 Oct (MID priority, parked): `gmvmax-auto` creative Posted/Age (`035 item_meta` owner-run dev+prod, kill-list + all-rows + CSV columns, xlsx-import fallback live `dpl_2hZxJenpT4AJuGH1M8dvapC5pGtJ`, all uncommitted). Round-7 verdict: TikTok has no organic post-date endpoint (40001-gated file/creative-report, 0 ads, empty video library — recorded in skill, do not re-probe). Resume after app approval → re-probe → wire `enrichItemMeta`. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 53.
- 27 Oct: `gmvmax-auto` creative analytics port (B117 server-side totals + per-day chunked fetch, kill verdict/Post-ID/columns/sort/Daily/Shape/diagnostics, Top-10 accounts + daily/multi-line trend + per-creative table, account kinds + Product-card label, shared calendar, slim sync; 14 deploys, uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 51.
- 27 Oct: `gmvmax-auto` DB-first total/live/product (instant snapshot + silent live swap, cached/live pills) + nightly 40001 fix (per-advertiser fallback, per-shop fail-open) + shop-1-only lock (other shops ignored everywhere). tsc clean, uncommitted, undeployed. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 49.
- 27 Oct: `gmvmax-auto` TTAM creative identity + search + deep-find (account/post ID per ad row, caption dedupe/collapse, cross-branch finder with jump). tsc clean, deployed prod, uncommitted. Challenger split blocked (adgroup_create IN_ROLL_OUT till Dec, manual path pending). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 50.

- 12 Oct: `gmvmax-auto` Shop Live module (`/shop-live`: MARKETING rooms green incl. full minute KPIs, AFFILIATE metadata-only by TikTok design, creator-grant doc parked; `025` owner-run pending; all deployed, all uncommitted). See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoint 37.

- 07 Oct security: Standard Protection had left Production public; owner switched Vercel Authentication to All Deployments. Google OAuth app gate is now deployed as a separate layer; page redirect + signed-out API checks pass. Vercel protection state remains owner-controlled; finish admin/allowed/denied/removal auth tests. See `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoints 13–15.

- 07 Oct: Google sign-in + fixed-admin email allowlist and read-only GMV Max/TTAM budget columns + Refresh-budget button deployed for `gmvmax-auto` (latest `dpl_Frr1y6Z6cjiqifeXL4KLwgED131r`, adds 🟢 Active pills from ongoing rooms with force-refresh + spend-priority auto-check + inline per-campaign sessions). Next 15.5.27/PostCSS production audit clean; 7 Tailwind dev/build advisories remain. Signed-out shell bug fixed by placing middleware in `src/`; production smoke confirms redirect + API 401. Open next: owner signed-in probe run + refresh + budget value checks remain. Account budget ON-only partial + shop-token refresh shipped 08 Oct. See folder `online/README.md` + `plan.md`.

- 06 Oct: `gmvmax-auto` M10+M11 (tsc-clean, committed/pushed `8665857`; prod flow owner-tested):
  dashboard Tailwind overhaul + TTAM 3-level drills with 11 OMTM scores +
  flags/verdict + DB presets + `/presets` manager + scorer export; `012`
  applied dev+prod; probe-verified 27 metrics; open: LQS verify,
  recalibration, FUTURE items. Detail: `2-gmvmax/gmvmax-auto/DEV_NOTES.md`
  Checkpoint 11 + `ttam-api-metrics-plan.md`.

- 05 Oct: `3-ttam/campaign-performance-analysis` v1–v4 (uncommitted): NEW
  Metric Scorer built + verified (11 OMTM, quartile-calibrated v3 bands,
  OVERALL verdict, kill-list cut simulator, CSV; :8123 port fix; metrics.json
  registry; presets split). Folder moved from `sales-performance-analysis/`
  (typo fixed). Sales Performance Analysis System `plan.md` relocated to
  `1-1-sales/` (Phase 1 restructure, staged). Token note: full-sheet reads ~8-12k —
  default to KILL/WATCH slices from chat.

- 30 Sep: `1-1-sales/tiktok-shop-hourly` v1–v4 (uncommitted): new track built + verified
  (viewer + same-origin userscript fetcher + scorecard + CSV loading;
  `node --check` clean, HTTP 200s, headless-tested with owner's 8-day file).
  Owner golden check in logged-in browser still open. Shop 2 merge + browser
  cache parked. Same day: `ROW-COL-HIGHLIGHT` fixes (dynamic scope,
  scope-only paint, property-nuke fix) + crosshair userscript v1.1, then
  `code.gs` deprecated (owner on Tampermonkey lines only). Also `sync` v24
  (launcher menu 7 reseeds Creative-age) + `row_highlight-keyword`
  partial-match cutover (live on ALL INTERNAL CREATIVE DATA) - both
  uncommitted.
  01 Oct: sync age formula calendar-day fix (24h truncation made yesterday
  read "today"; simulated + owner-confirmed; uncommitted, no engine change).
  30 Nov: sync v25 rename-aware (prior `name` in `previous_names` /
  `renamed_from` / format-A `past_names` -> old tab claimed in place,
  Dashboard row folded, cache carried over; stub-verified) + v26
  Neon-sourced (Past names column is single source; `@user` prefix
  claiming covers username-only renames; fail-open) + v27 Dashboard
  Account ID col C (Neon `account_id`, TEXT format for 19 digits,
  pre-v27 rows shift + backfill) + v28 mirror-accounts + menu 7
  (Neon -> accounts.json one-way, drift / rename gates, hold + warn).
  30 Nov: full arc owner-verified live, parked uncommitted. v29 launcher
  arrow-key menus + maint combo (in-console up/down + Enter, no popup;
  menu 6 = ticks+age back-to-back, mirror -> 7; AST-verified, owner
  click-through done). v30 retired (overlap 0, ticks 0 - rename only,
  4x OLD - ..., strip verified). v31 seed-age idempotence
  (FORMULA-render C2 compare ends phantom rewrites; stub-verified +
  live 10/10 already-correct).
- 29 Sep: `tiktok-creative-analysis` v50–v54 (uncommitted): Shop daily trend +
  dashboard-pattern calendar + KPI cards with vs-previous deltas + one-click
  single-day fix + silent `/health` + probe quiet list + loading spinner with
  locked load buttons (`app.js?v=54`). Ritual done (DEV_NOTES handoff + bugs
  40–43, folder AGENTS rule 4 anchor lesson, rollup lines here + CHANGELOG +
  MASTER-AGENTS).

- 27 Sep: `1-2-tools/g-sheet_tools/aff-notify` v1 built + email live-tested
  (`testNotify` works), then v2 Telegram sender + v3 two-bucket priority
  (both surfaces, mention ping, style pick open, all stub-tested);
  triggers pending install; sheet F-formulas still fixed ranges.
  27 Sep: `2-gmvmax/tiktok-account/sync` v20 (Dashboard col I Total Ticked, same
  batchGet, menu 6 relabeled; mock-verified, uncommitted).
  28 Sep: `2-gmvmax/tiktok-account/sync` v21 (Dashboard No col A + numbered tabs +
  canonical tab-strip/Dashboard order; fake-grid verified, uncommitted).
  29 Sep: `2-gmvmax/tiktok-account/sync` v22+v23 (`--seed-age` formula seeder +
  `C2:C10000` clear fix; stub-verified; committed `8ec64f0`).

- `2-gmvmax/tiktok-account` dashboard liveliness landed (committed `4f9a792` 20 Sep
  09:09 +0800): stream progress popup + fetched_at stamps + `#` export.
  Sibling-built `sync/` daily Sheets bridge live (UNTRACKED, own docs):
  11 sheets, first `--all --days 7` 10/10; owner ran `--today --all`,
  stopped at dry-run prompt — outcome open. `sync/` covers first 10 active
  slots vs 20-entry accounts.json (coverage question open).

- `tools/` Sheets MCP GREEN (sibling, outside git): key landed + both APIs on,
  `GOOGLE_SHEETS_CRED` SET, scratch read/write GREEN on shared `mcp-scratch`
  (Workspace: human-creates + shares, SA reads/writes; SA-create 403 is
  expected). Org-policy lift needed both key-creation constraints; 6 more
  wiring bugs fixed (check_setup false-negative, API-disabled 403, Drive URL
  shape, flaky ls-remote). IDE restart + in-IDE info test still open.
  Detail: `../tools/DEV_NOTES.md`.
- `2-gmvmax/tiktok-account` dashboard ready local-only; 20-entry accounts.json (live-read); 429-hardened range/limit pulls; link-mismatch guard live; 20 Sep: stream popup + fetched_at + `#` export (committed `4f9a792`); UNTRACKED `sync/` Sheets bridge (own docs); accounts not all linked; Production app unapproved (demo video still the next big step).
- `2-gmvmax/tiktok-creative-analysis` v23–v49 local-only, verified over HTTP, UNCOMMITTED: source subfolders + folder `[id]` labels, newest-by-date, up to 31 files, trend per creative (day columns, line chart, sparklines, solo popup, Post ID column, Post-ID legend, ROI/CPM/AOV metrics with ratio-safe totals, dot-only hover + vs-prev moves), exploration guide + clickable pills + status-by-day KPIs/chart + green-red deltas + 7 on-demand stages, click-to-copy Post IDs everywhere, auto-pick Combine for disjoint dated files, manager CSV export (with Last updated stamp). `source-file/` on disk: himcoffee dailies 09-13→09-22 (user-added 09-20/21/22 + range 09-15→09-22) + `BULK DATA/` subfolder (user pruned olds, added bulk 09-14~09-21). `catalog.json` shows worktree edits (user may have started naming — re-read before naming work). Backlog: exploration exit signals (`plan.md` §6). Releases → `2-gmvmax/tiktok-creative-analysis/CHANGELOG.md`.
- `1-knowledge/tiktok-strategy` playbook content complete (static).
- `1-knowledge/tiktok-event` built 17 Sep (vanilla RACI board + docs), UNTRACKED. Backlog: structured due-dates, C/I columns, shared Firebase seats, mobile cards.
- `2-gmvmax/gmvmax-auto` P0 skeleton landed 19 Sep (UNCOMMITTED): Neon `TIKTOK DATA` SG with `production` + persistent `dev`, `001–004` applied (`acct`=2, `gmv`=7 both branches; 004 fixed public-schema + reserved-`window`→`win` bugs), collector stub + 8082 dashboard verified offline-first, keys gitignored (lengths-only check). Business API `TIKTOK GMV MAX` PENDING approval — expected non-issue 20 Sep, P0 holds file-first (sandbox locked); Shop Custom app created (MY). Next: sandbox GET wiring → 48×30m snapshots → P0 exit. Detail: `2-gmvmax/gmvmax-auto/plan.md`, `DEV_NOTES.md`, `CHANGELOG.md`.
- Git: branch `main`. HEAD `2663c7a` (23 Sep night, sync v19 + entry
  hardening + session docs). Worktree holds UNCOMMITTED evening work:
  dashboard active badge (`dashboard.py`/`.html`, `feature.md`), portable
  docs (`otherdevice.md` Sec 4, `exit-entry.md` MCP checklist), owner-reordered
  `accounts.json` (21 entries / 15 active), root `DEV_NOTES.md` + `feature.md`
  (new), xlsx 09-22/09-23. No secrets in set. Commit only when asked.

## 3. Relations each AGENTS.md must know
- **Accounts source:** `2-gmvmax/tiktok-creative-analysis/data/accounts.json` is authoritative. `2-gmvmax/tiktok-account/dashboard` reads it live — never duplicate the list. `tiktok-creative-analysis/data/catalog.json` (friendly campaign/product labels) and `data/targets.json` (SOP bars) are creative-analysis-only, display-local, not shared. `gmvmax-auto` will resolve campaigns against shop/account names from the same source of truth via `core` schema later.
- **Business rules source:** `1-knowledge/tiktok-strategy/AGENTS.md` owns ROI ≥7.0, CPA RM21.18, scale ≤20–25%/24h, no changes 16:00–17:30, dead zones 02:00–08:00, payday surge 25th–2nd. `gmvmax-auto` decider MUST obey these — never re-derive.
- **API separation:** `tiktok-account` = Display/Login Kit (`video.list`, own accounts). `gmvmax-auto` = Business Marketing API + Shop Open API (ads/budget/GMV). Different dev apps, keys, approvals. Scopes are NOT interchangeable.
- **Shared secrets rule:** nothing secret in git, chat screenshots, or error pastes. `tokens/`, `csvs/`, `.local_secrets.json` gitignored. Production secret once pasted in chat → rotate.
- **Shared hosting rule:** GitHub Pages source `main`/`(root)`; URLs carry `/marketer/` path; verification files stay at root.
- **Shared Neon (long-term):** one project (Singapore), schemas `core` / `acct` (tiktok-account) / `gmv` (gmvmax-auto) / reserve `strategy`, `creative`. Order: `acct` first, `gmv` second. Per-schema roles, DEV/PROD branches, numbered migrations, encrypted tokens (Fernet), cache-serve for offline.

## 4. Risks when working in ONE folder alone (don't overlook)
1. Editing `accounts.json` names/duplicating lists → breaks the other dashboard (exact-match invariant). Always edit in creative-analysis only.
2. Touching `tester.py`, `docs/*.html`, `tiktok*.txt`, Pages source → breaks TikTok app review / OAuth for everyone. Frozen/verify-first.
3. Adding npm/build/framework to any folder → violates all three AGENTS.md (stdlib/static only unless explicitly approved for gmvmax-auto server deps like `cryptography`, Neon driver).
4. Binding 0.0.0.0 / exposing localhost servers → no auth gates exist. Stay 127.0.0.1.
5. Changing GMV Auto thresholds without strategy guardrails (ROI<7, scale>25%, editing in lull) → burns margin; cross-check strategy AGENTS.md §4.
6. Acting on freshest 30m report slot (lag 15m–2h) or gross-vs-net ROI confusion (2026 net includes fees/affiliate/coupons) → false auto-changes.
7. Writing to another schema (`acct_*` vs `gmv_*`) or `core` without check → cross-project breakage. Dual-write + branch badge + cache fallback required.
8. Committing/pushing unasked, or committing secrets — never.

## 5. Where to work next (pointer, not a start)
- NEXT SESSION: update `GMVMaxCollector30m` task action on the owner's other PC → `...\marketer\2-gmvmax\gmvmax-auto\collector_task.bat` (30-min pulls stopped until then).
- GMV auto detail: `2-gmvmax/gmvmax-auto/masterplan.md` §9 phases (P0 first, on explicit go).
- Neon rollout: `2-gmvmax/tiktok-account/NEON_NOTE.md` (dual-write, then cutover).
- New-session handoff order: `1-master/MASTER-PLAN.md` → folder plan → `1-knowledge/0-0-tiktok/gmvmax/gmvmax.md` if touching GMV logic.
