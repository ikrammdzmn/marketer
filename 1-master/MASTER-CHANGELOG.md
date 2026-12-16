# Changelog — marketer repo (master rollup)

Repo-wide release record, newest first, in plain words. One line per shipped
release per folder — detail lives in each folder's own changelog/plan (linked).
Rule: whoever ships a folder release adds one line here the same session.

## 16 Dec 2026

- `gmvmax-auto` Ads Manager tab = organic vs ads per creative (`/api/seller-creative/ads`: FULL JOIN on post ID, campaign expand, ratio never a share/sum; Marketing API integrated pull parked in `plan.md`) — tsc clean, deployed `dpl_UpDwivWEZNbm73DUN9gCpBUJ4LW8`, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 13 Dec 2026

- `gmvmax-auto` Seller Creative per-product rows (045–047: product attribution + thumbnails + catalog Short names), product picker/filter/dots, post-ID copy + multi-ID popup search, toolbar redesign (More menu), hierarchical Affiliate filter, refresh-starvation fix + targeted `Refresh produk`, per-module tab titles, product census card, Sync writes product rows, nightly image-URL sweep; B159–B160, tsc clean, deployed `dpl_nwuoQwJpJEa9EsfMczsB4gnRJNuF`, committed `4a4f29c`
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 15 Dec 2026

- Funnel audience structure guide + checklist (TOFU/MOFU/BOFU, booster placement, hygiene) -> `1-knowledge/tiktok-strategy/docs/funnel-audience-structure.md`

## 12 Dec 2026

- `gmvmax-auto` /catalog refresh + @ prefix toggles (editable campaign/product IDs with product relink, Product GMV Max Campaigns table + headers + campaign dropdown, collapsed Archived section; three independent display-only @ toggles on accounts table / live preview / live board; B156–B158) — tsc clean, undeployed, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- TikTok event seeding guide + Tarix 10 Dec campaign closeout (11.99M gross impressions, RM15,668.90; campaigns disabled) -> `1-knowledge/tiktok-strategy/docs/event-seeding-campaign-guide.md`

## 08 Dec 2026

- `tiktok-live/recorder` v1.2: account username in panel/folder/CSVs, plus
  elapsed/countdown, Open CSV folder, 10-minute no-change auto-stop, and
  usage/quick-fix guide; live CSV writing verified, UI edge checks pending
  -> `2-gmvmax/tiktok-live/recorder/CHANGELOG.md`

## 30 Nov 2026

- `tiktok-account/sync` v29 launcher arrow-key menus + maint combo
  (uncommitted, AST-verified, owner click-through open): in-console
  up/down + Enter (no popup), menu 6 = ticks+age back-to-back, mirror
  slides to 7; Read-Host fallback (scheduler-safe)
  -> `2-gmvmax/tiktok-account/sync/CHANGELOG.md`
- `tiktok-account/sync` v30 retire-orphans (owner live retire 30 Nov,
  strip verified 17 tabs): overlap was 0, ticks 0 - rename-only,
  no rows moved -> `2-gmvmax/tiktok-account/sync/CHANGELOG.md`

- `tiktok-account/sync` v27 Dashboard Account ID col C (owner live run
  30 Nov): Neon `account_id` (local fallback), TEXT format for 19 digits,
  pre-v27 rows shift + backfill -> `2-gmvmax/tiktok-account/sync/CHANGELOG.md`

- `tiktok-account/sync` v26 Neon-sourced renames (owner live run 30 Nov):
  /accounts Past names is the single source (fail-open to local fields);
  `@user` prefix claiming covers username-only renames with zero data
  cleanup -> `2-gmvmax/tiktok-account/sync/CHANGELOG.md`
- `tiktok-account/sync` v25 rename-aware (uncommitted, stub-verified, live
  open): prior `name` in `previous_names` / `renamed_from` / format-A
  `past_names` -> old tab claimed in place (ticks kept), Dashboard row
  folded, cache/token carried over; `--account` takes old names
  -> `2-gmvmax/tiktok-account/sync/CHANGELOG.md`

## 29 Nov 2026

- `gmvmax-auto` `/accounts` Past names redeploy verified (`dpl_7cXdpovA7NS4H9Ym4iYG4FC8wUiK`, tsc clean, uncommitted; `044` already on dev+prod, `Past names` pill live + unticked by default)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `g-sheet_tools` `ads-id-live-dashboard` documented (`ADS ID` / `live dashboard` tab: single `B2:B21` inputs, Col E–G live diagnostics + strengths wired to `B45:D52` Normal/Event KPIs, `I1:R2` log strip; sheet-only edits + docs, uncommitted)
  -> `1-2-tools/g-sheet_tools/ads-id-live-dashboard/CHANGELOG.md`

## 19 Nov 2026

- `gmvmax-auto` shop-live 3-tab redesign + GMV/TTAM blend + hour slice + creator auto-refresh (room picker grouped/filter/Load-more; `ads/ttam-options/blended/hourly-blend/hourly-probe` routes; strict-suggest manual TTAM ticks + fee %; hourly grains verified on prod; 6 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 18 Nov 2026

- `gmvmax-auto` pill task-notes + overdue + live refresh + toast confirmations (today's undone notes + ≤3 `[overdue]` in ticker, task-first sort; `task-notes-changed` event → instant pill refetch; success toasts via existing bus; 3 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 17 Nov 2026

- `gmvmax-auto` Evergreen Top-5 v2 + Kuat month-buckets + 91d backfill + player rollback (Top-5 by Untung + analysis box; //evergreen month-bucket API, 32 Evergreen/17 Kuat live; ~19.8k video-days backfilled; TikTok player gated server-side, panels restored; 4 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 16 Nov 2026

- `gmvmax-auto` doc-08 analysis panels + validation + hints + Evergreen v1 (hook 3-tier, endurance bands, ROI≥8, win order, honesty caveats; validator 81/76/100/87%; `?` bubbles; Calon Evergreen table; 3 deploys, tsc clean, committed)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 14 Nov 2026

- `gmvmax-auto` seller-creative arc (fetch popup, single-GMV Top-5 + tappable player+data panels, /accounts B-taxonomy, Untung = GMV×0.35 − kos, Product 5-list Top-5 per docs/04, All Creative hub, local seller-backfill.py + 12:30am task; 16 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` total DB-first + 5m auto-refresh (2 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` sidebar reorg (collapsible sections + Live/Product/Accounts groups, dead shop row killed, Seller Creative → TikTok Shops, icon dedupe with 3 new paths, Shops funnel order, TTAM rename; 9 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 12 Nov 2026

- `gmvmax-auto` calendar TikTok parity (dual Last-7, Sunday weeks, preset hover preview, dd-mm-yyyy labels) + long ranges on GMV/TTAM/ROAS/Shop GMV/shop-cost/hourly tabs (client 30d chunking + merge, progress popup with elapsed/ETA/10s stay; 8 deploys, tsc clean, uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 10 Nov 2026

- `gmvmax-auto` Seller Creative fix saga (Analytics refresh, timeout budgets, imp split-out, batched saver, money-object + metadata + imp-array mapping via owner probe pastes, DATE/TEXT casts; Phase 1 table upgrades) + hourly retry + system-wide ROI bands with /presets General tab + zero-spend plain 0.00 (14 deploys, tsc clean, all uncommitted; owner runs 038+039 next)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 04 Nov 2026

- `gmvmax-auto` creative Sync-flex + Insight + noCard + global Kind + 2nd admin + freshness pill (Sync calendar-chunked, spinners/mutual-disable, Insight port with Boost-sec KIV, `?noCard=1`, server-exact `?kind=`, comma `AUTH_ADMIN_EMAIL` — owner env step pending, pill collapsed; tsc clean, 7 deploys B133–B134, all uncommitted)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 01 Nov 2026

- `gmvmax-auto` creative SCALE Top + calendar popup task notes (Top All/10/20/30/Custom slices Spend/GMV order, `dpl_4S7mXwrTELcadrJzmipdvYqhQ5sG`; popup opens on task-only days with notes block, `dpl_EQxBdY7o7kRuUMPrvqH4hGEjCmV9`; tsc clean; B132) — calendar file uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` /accounts UX polish (@ usernames client+server strip, top-only Edit/Save/Cancel/Export▾, Save auto-exits, Cancel discards, dynamic live-board cards + Unlabeled; B131) — tsc clean, undeployed, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 29 Oct 2026

- `gmvmax-auto` creator grants + affiliate room detail LIVE on `/shop-live` (036/037 owner-run prod; temp grant page mints 10-min links, creator-token Live Data `v202502` room bundle, `(creator ✓)` badges, null-aware List grain; proof room 7700018251179002645 GMV 49,302.23 = List exact; B123–B130) — tsc clean, 15 deploys, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` creative Posted/Age columns + xlsx-import fallback (035 item_meta owner-run dev+prod; Round-7 verdict: no TikTok endpoint returns organic post dates; parked MID priority) — tsc clean, 5 deploys, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 28 Oct 2026

- `gmvmax-auto` TTAM live-Ad triage in Ads Manager via browser MCP (CPC >0.04: 13 ticked = 9 KILL + 4 WATCH, full IDs logged; shadow-DOM table technique + selection-restore lesson) + new repo skill `skills/browser-access/` — docs only, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 27 Oct 2026 (creative analytics port)

- `gmvmax-auto` creative analytics port (B117 totals fix + per-day chunked fetch, kill verdict/Post-ID/columns/sort/Daily/Shape/diagnostics, accounts + daily/multi-line trend + per-creative table merged, account kinds + Product-card label, shared calendar, slim sync) — 14 deploys, all live-verified, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 27 Oct 2026

- `gmvmax-auto` TTAM creative identity + search + deep-find (account/post ID on every ad row, caption dedupe + collapse, per-adgroup search, cross-branch deep-find with jump) — tsc clean, deployed prod, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` DB-first total/live/product (instant snapshot + silent live swap, cached/live pills, 60-min staleness) + nightly 40001 fix (per-advertiser credential fallback, per-shop fail-open, shop-1-only alerts) + shop-1-only lock — tsc clean, uncommitted, undeployed
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 26 Oct 2026

- `gmvmax-auto` rename to Marketer HW (header, tab title, sign-in, AI intro, indexes — zero leftovers)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` DB-first hourly + freshness panel + task notes + creative kill-list (all deployed, owner-verified): cron→Neon backbone (032/033, type-split sync, silent cron + failure alerts), cached LIVE/PRODUCT views, calendar task notes (owner + agent channel), per-post kill-list with verdicts/CSV/exclusion drafts, creative sync >60s-hang fix
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 20 Oct 2026

- `gmvmax-auto` Accounts live-notes (`030` + Live-gated column with preset dropdown + customs) + live board (preview on `/accounts` + `/accounts/live` subpage, fixed 4 + Other) + module permissions (`031` scopes with deny-by-default `requireModule` gates, Access scope editor, nav/home/page gating, scope-change audit) — tsc clean, uncommitted, undeployed; `031` owner-run on prod
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `tiktok-creative-analysis` Preview column controls (Show all / Post ID only / Hide all + per-column ticks + Copy Post IDs, v55) + `pull_creative.py` (Neon → `data/` mirror, dry-run green vs prod: 26 vs 22) + new repo skill `skills/chart-legend-gating/` — local-only, uncommitted
  -> `2-gmvmax/tiktok-creative-analysis/CHANGELOG.md`
## 17 Oct 2026

- TTAM metrics workbook (`TTAM METRICS` sheet): `All Metrics` tab (143 native deduped + categorized + kill/scale/watch verdicts, 11 custom OMTM with plain-English) + `Guardrails` tab (ROI>=7/CPA<=21.18) + `READ ME` tab (CPL formula + quartile calibration slots TBD) + new repo skill `skills/ttam-metrics/`
- `gmvmax-auto` TTAM probe Groups 1–4 (`?group=` split under 60s cap: G4 `onsite_*` full_set OK resolves Shop funnel rates) + sfv switched to true focused-6s `engaged_view` + 62-key metric registry + Shop Analytics probe (no 90d/assisted on either API) — deployed `dpl_xGAVhvgcpWnuxAyoT4raHLUBfyUN`, all uncommitted; Tampermonkey `1-2-tools/TTAM Analytic/` masterplan + sample-13 parked
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 15 Oct 2026

- `gmvmax-auto` Shop Cost module (`/shop-cost`: spend share LIVE/Product/TTAM for 1 day or ≤31d range, hero Total + ranked stat grid, stacked-% trend, daily table, per-stream campaign share with Hide-0-spend) — deployed through `dpl_GmgtRs3JLqtLhpruxQAPS9faYvRT`
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` AI Analyst WoW upgrade (week-over-week totals + top-10 campaigns with deltas/worst/fallers, TTAM flags + verdicts, EN/MS toggle with 4-section template) — deployed `dpl_Cpvdv4mZcG93SxrCWSL4KjBw8NQN` + follow-ups `dpl_53VYyvgkawF5KTfaKHhTsMiiX5d7` (numbers-first) + `dpl_D9wZJdhLWUR6hDErygMGJSnKCBqB` (closed-days WoW); plain-words first-use rule PENDING (tsc blocked by other session file)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` AI Analyst module (`/ai` + `/api/ai` GET/POST + `/ai/guardrail` Settings page: module ticks, text-only Gemini insight + follow-up chat, live TTAM campaign scores, per-user localStorage guardrails, dep-free markdown renderer) — deployed through `dpl_EE1T4xgX5J62iZV15gwzVB7NVM7U`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 14–15 Oct 2026

- `gmvmax-auto` LIVE rename fix (`Sync names` button + nightly name heal) + `Bracket | TT account` grouping toggle (TT names via identity map, lazy ≤15/Fetch; `027/028/029` owner-run) + enrich backoff with honest bracket-only tail — deployed through `dpl_6Dh5KyJnpVV8VAYdcwgvE5TKbF4k`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 13 Oct 2026

- `gmvmax-auto` Total Performance Dashboard mockup rebuild (title + shop pill, 4 KPI cards with AOV/CPO/Net ROI, channel contribution cards with per-channel ROI) + range-picker week/month presets with MYT week math + month/year selects replacing the dead native input (one shared file, both pages sync) — deployed through `dpl_449aUfUz`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` auth persistence (30d session + rolling refresh, bare login page) + display names (`026`, profile block in sidebar) + calendar month view (`/calendar`: header today-pill, hover/tap popups, Today/Tomorrow panel with span progress) — deployed through `dpl_58wPcDwa1`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 12 Oct 2026

- `gmvmax-auto` calendar fixes (z-50 overlay, anchored popover, mobile single-month, Last 3 days, live day-count) + Shop Live module (`/shop-live`: dual-key analytics app authorized, server auth start/callback, list/minute/core-stats probes; MARKETING green, AFFILIATE metadata-only by TikTok design, creator grant parked; `025` owner-run pending; signer page_token fix) — deployed through `dpl_2cG3Abz7riTJPy4expFMceaysfog`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
## 11 Oct 2026

- `gmvmax-auto` Upcoming multi-day + glance hierarchy (Today hero > Tomorrow > Later dividers, aligned Day pills) + Affiliates digest card (sheet-backed buckets, self-healing tab) + `#event` calendar tag (amber highlight, look-only) — deployed through `dpl_AcvBEj5syHQQ7PM8X2u1e2XtiRpN`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` dashboard redesign arc: TTAM creative pagination fix + icon sidebar shell (top bar, collapsible Settings, mobile drawer, sticky rail) + URL tabs with auto-load + toasts on all saves + dupe-key guards + `/accounts` + `/catalog` + Ads Identity ID (`022`, owner-run pending) + shared-calendar agenda via service account + `/calendar-settings` (`024`, owner-run pending) — deployed through `dpl_73oDR1L7NPbx29q5sPw1X4BGtpn5`, all uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 10 Oct 2026

- `gmvmax-auto` TTAM presets arc: 019 BASIC trial + activate-pill fix (`ab3f8da`, `dpl_HW1mtSDhZbJmRxYc7W5ifD42TS75`); score units + formula visibility (`e58882e`, `dpl_3FM4k4Hzbre6M8cS3Jv971v8X2Cb`); 020 OMTM-original + 021 OMTM-v3-RM trial migrations (node-verified, owner-run pending); proxy-gap measured (~14% hot, CES squares it); rule = online radar, TikTok trigger
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto`: hourly pinger on-the-hour (`0 * * * *`) + Telegram footer date fix (`YYYY-MM-DD HH:mm MYT`) — commit `697d93a` pushed, deployed `dpl_po7TdziUVii985L8QwLZ9eucZFTU` (smoke 307/401/200); bot-commands outage diagnosed as deleted webhook (bypass re-register owner-pending)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 08 Oct 2026

- `gmvmax-auto`: account budget = ON-only sum + `partial` label (`dpl_5rKQ`); Shop API authorized + exchanged (local probe code 0; 24–27 Sep shop 163,540/988 vs ads 169,805/1,012 = -3.7%, manual-gap recheck parked); admin one-tap shop-token refresh `/api/shop-token` with epoch-expiry fix (`marketer-2uf7h9ja4`, signed-out 401; owner button test next)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto`: creative module Phase A (probes 1–6 green, `018`, scoped himcoffee sync, managers modal) + repo-local skills shelf (8)
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto`: sessions live-title + per-room grouping + display cleanup (`dpl_8oW49tw1`/`dpl_7nhrxi91`, PROMO OCTOBER 14:00 MYT ties Ads Manager) + budget `% used` color tiers with 90%+ pulse (`dpl_AWLvFgew`) — deployed, uncommitted
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto`: hourly date-fix + shop multi-day (`014`, toggle/chart/refresh) + hourly rebuild (picker, range scorecard, silent sync) + Hourly shop metric (`015`, spend toggle, parity picker/scorecard) + GitHub hourly pinger + shared chart treatment with `order` z-fix (bars behind, ROAS front) — commits `d247e65`…`583e1cf`, pushed; owner deploy + `015` prod + cache refreshes pending
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 07 Oct 2026

- Bot `/start` status + unknown-command replies (deployed + live-verified): alive/DB/freshness per check, hint on bad `/cmd`; silence fixed via `CRON_SECRET` re-`setWebhook` + protection-bypass query in webhook URL (protection stays ON). `/start` shows hourly stale since Oct 5 23:00 → `GMVMaxCollector30m` task action still pre-move (owner's other PC).
- Security follow-up: incognito exposed Production because Standard Protection covered previews only; owner switched Vercel Authentication to All Deployments at that time. Preset writes require dedicated Bearer key (fail-closed); browser `NEXT_PUBLIC_*` key is defense-in-depth, not secret. Google OAuth app gate has since been deployed; owner allowlist regression tests remain. Details: `2-gmvmax/gmvmax-auto/DEV_NOTES.md` Checkpoints 13–15.
- `gmvmax-auto`: Google OAuth + fixed-admin email allowlist deployed (`dpl_FDpqCvXJprdiMg2qXSQ57dCAHEB9`). Fixed signed-out shell exposure: Next ignored root middleware beside `src/app`; `online/src/middleware.ts` now redirects `/` to sign-in. Production smoke: data API 401, health 200. Owner Google/allowlist regression tests remain; 7 Tailwind build/dev advisories remain. Details: folder `CHANGELOG.md` + `plan.md`.
- `gmvmax-auto` budget UI deployed (`dpl_DStCPLP6hYsXmWoQXq7B2iJDmCn`); Refresh-budget button deployed (`dpl_48R5oJNjejGjoH5K7ZYwnV5QHw7A`, live signed-out refresh 401). Session/list shape probe deployed (`dpl_B9sq3qGKfgr6mUCMnpRtmQ5rEvLt`, signed-out 401); room live-status wired into Sessions drill (`dpl_8TVzd8xbv8cWM3wKDwDZdr4x`, signed-out 401); spend-aware delivery badge (`dpl_9mG9iNXKrnPx9UU5qEsT7Lcqs7qt`); 🟢 Active pills from ongoing rooms (`dpl_Frr1y6Z6cjiqifeXL4KLwgED131r` force-refresh + spend-priority + inline sessions). Session handoff Checkpoint 26 logged (docs only); open next: account budget = ON-campaigns sum with partial label. GMV Max ON-only cached budget enrichment + TTAM campaign/ad-group budget display, with `% used` only for one-day selections; display-only/no TikTok budget-update calls. Owner signed-in refresh + value checks next.

## 06 Oct 2026

- `gmvmax-auto` M10 dashboard overhaul (tsc-clean, committed/pushed `8665857`): Tailwind rewrite
  + delivery green/grey + Sessions LIVE-only + Status filter/sort + spinners +
  15s cooldown + v51 calendar port + nav tabs
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`
- `gmvmax-auto` M11 TTAM metrics + DB presets (tsc-clean, committed/pushed `8665857`): 3-level drills + 12-metric pulls + v3 scoring + flags/verdict
  (theory provisional) + LEARNING guardrail + `012_ttam_presets.sql` (dev+prod)
  + `/presets` manager + scorer export + custom-metric eval; probe-verified
  27 metrics; open: LQS verify, recalibration, FUTURE items
  -> `2-gmvmax/gmvmax-auto/CHANGELOG.md`

## 07 Oct 2026

- Repo restructure Phases 1+2 (committed + pushed): dash folders (`1-master/`, `1-knowledge/`, `1-1-sales/`, `1-2-tools/`, `2-gmvmax/`, `3-ttam/`, `0-0-tiktok/`); low-risk moves (event, strategy, shop, shop-hourly, sheet-tools, calculator, live) then high-risk trio (`gmvmax-auto/` with `deploy_online.py` ROOT fix, `tiktok-creative-analysis/` + `tiktok-account/` as pair); Vercel Root Dir redeployed + Telegram `/tg-probe` 18/21 + `/fetch` live-verified; `collector_task.bat` path fixed (scheduler task action still needs owner update). Detail: `repo-docs/repo-restructureplan.md`.
- `1-1-sales/sales-performance-analysis` v0 (plan only, uncommitted):
  1–5 Oct Him.DrSamhan analysis (TTAM RM20,668 0-sales CPM verdicts + GMV Max
  RM61,515 9.29x ROI-7.0 cut/boost + L3-exclusion 2.42x→3.27x) + docs
  (`plan.md` owner-moved + `DEV_NOTES.md` handoff/bugs 1–6 + `feature.md` +
  `AGENTS.md` + `CHANGELOG.md`)
  -> `1-1-sales/sales-performance-analysis/CHANGELOG.md`
- `3-ttam/campaign-performance-analysis` v1–v4 (NEW track, uncommitted):
  Metric Scorer (11 TikTok OMTM: ERRI/HPS/ACS/CES/EDS/VVES/RVS/HRQ/RES/LQS/BCE)
  — upload/drag-drop campaign xlsx, quartile-calibrated v3 bands, KILL/WATCH/
  SCALE flags + OVERALL verdict/reason, kill-list with 50/30/20% cut simulator,
  CSV export; v2 port fix (:8123, creative keeps :8000); v3 `metrics.json`
  registry + in-UI manager; v4 one-JSON-per-preset split
  (`presets/` manifest + switcher); pure HTML/vanilla JS, localhost only
  -> `3-ttam/campaign-performance-analysis/CHANGELOG.md`

## 04 Oct 2026

- `gmvmax-auto` M9c Telegram maturity II (uncommitted): Total message + chart buttons (QuickChart links, dashboard-first pairs) + delivery status (`011`, enum map, Telegram suffix + dashboard badges/rollups) + heading/marked/quote redesign with verdict + ROI tables + rich probes round 1–2 + `tg-rich-messages.md` (~100 classes) — shop 1 only
  -> `gmvmax-auto/CHANGELOG.md`

- `gmvmax-auto` M9b Telegram maturity (uncommitted): divergence #1 closed (grain culprit, RM2-3 drift rule) + `/fetch` day / `/fetch_hourly` hour split + jar rows with ROI H·D + Bud% (`010_campaign_budget.sql`, lazy info-fill) + candy prev→cur format with short names + 🔛 + stripe verdict (desktop-only, kept striped+compact) + footnote date healed
  -> `gmvmax-auto/CHANGELOG.md`

- `gmvmax-auto` M9 hourly live (uncommitted): `stat_time_hour` grain verified + `009_hourly.sql` + batched upserts (Hobby 60s fix) + dashboard Hourly metric with Chart.js trends/bars + Telegram group-topic native tables (rich-blocks probe-verified, Details collapsibles, emoji map) + `/fetch` webhook command + real-time pivot (partial tags, ON-filter) — shop 1 only, no suggestion engine
  -> `gmvmax-auto/CHANGELOG.md`

## 01 Oct 2026

- `gmvmax-auto` online M7 extras (uncommitted): TTAM view + PROD badge, `/api/sessions` room drill (454 rooms verified), account rule relaxed (shop 1 resync 202, `unbracketed: 0`), ON/OFF pills (`006_status.sql`, `operation_status`), Total split LIVE/Product, `deploy_online.py` Windows fix
  -> `gmvmax-auto/CHANGELOG.md`

- `tiktok-account/sync` age formula fix (uncommitted, no engine change):
  calendar-day semantics (`INT(TODAY())-INT(VALUE)` + "yesterday" branch;
  24h truncation made yesterday read "today"; simulated on live data,
  owner-confirmed working)
  -> `tiktok-account/sync/CHANGELOG.md`

## 30 Sep 2026

- `tiktok-shop-hourly` v1 (NEW track, uncommitted): shop-1 hourly reporting page
  (single/range day-by-day fetch with session auth, saved-JSON fallback,
  sums-vs-footer gate, recomputed ROAS, missing-vs-zero statuses, Chart.js
  lines, combined CSV export; golden check vs 2026-09-30 pending owner session)
  → `tiktok-shop-hourly/CHANGELOG.md`
- `tiktok-shop-hourly` v2 (same day, uncommitted): CORS fix — standalone fetch
  blocked cross-origin, so same-origin Tampermonkey fetcher
  (`shop-hourly.user.js`, draggable panel, direct CSV download)
- `tiktok-shop-hourly` v3 (same day, uncommitted): hour scorecard section
  (DEAD/GOLDEN/WATCH tags + scorecard CSV, verified vs 8-day export)
- `tiktok-shop-hourly` v4 (same day, uncommitted): CSV loading in the viewer
  (multi-day per file, overwrite dedup, `csv` honesty badge; headless-tested
  with the owner's 8-day file: 8 days / 192 rows / 24 score rows)
- `tiktok-account/sync` v24 (uncommitted): launcher menu 7 forwards
  `--seed-age` (scope + dry-run flow; menu 6 never touches col C by design)
  -> `tiktok-account/sync/CHANGELOG.md`
- `row_highlight-keyword` partial-match cutover (uncommitted): formula exact
  -> `ISNUMBER(SEARCH(...))` (live tab holds full titles, fragments never
  matched); dual-prefix zombie filter; live on `ALL INTERNAL CREATIVE DATA`

## 29 Sep 2026

- `tiktok-creative-analysis` v50–v54 (uncommitted): Shop daily trend (GMV-Max
  style day-by-day shop totals over 2+ single-day files; dashboard-pattern
  calendar with preset rail + hover preview + month jump; 5 KPI cards with
  vs-previous deltas, Cost + Revenue sharing one axis) + one-click single-day
  fix + silent `/health` + probe-noise quiet list + loading spinner with
  locked load buttons
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-account/sync` v22+v23 (committed `8ec64f0`): `--seed-age`
  reseeds the canonical Creative-age formula into C2 (col-C-only writer,
  dry-run safe) + live clear fixed to `C2:C10000` (read extent undercounts
  trailing formula-blanks -> every tab #REF! under v22)
  -> `tiktok-account/sync/CHANGELOG.md`

## 28 Sep 2026

- `tiktok-account/sync` v21: Dashboard `No` col (A, 1-N static; Account
  links shift to B, ticks to H-J, range `A1:J`) + numbered tabs
  `N. @user / Name` + canonical tab-strip/Dashboard order every run
  (single runs keep their slot via `canon`; legacy unnumbered layout heals;
  fake-grid verified, uncommitted)
  -> `tiktok-account/sync/CHANGELOG.md`

## 27 Sep 2026

- `g-sheet_tools/aff-notify` v1 (NEW track): 4x-daily Affiliate Collection
  email digest (`code.gs` bound script - RUNNING due/overdue priority,
  tomorrow reminder, PENDING ADS RUN action; marker-derived scope, HTML
  mail + text fallback, `Sun Sep 27 2026 (Today)` dates; `testNotify`
  live-tested, triggers pending)
  -> `g-sheet_tools/aff-notify/CHANGELOG.md` + `DEV_NOTES.md` + `feature.md`
- `g-sheet_tools/aff-notify` v2/v3 (same day): Telegram group-topic sender
  (`tg_bot/telegram.gs`, `code.gs` untouched - shared scope globals;
  full/condensed styles, Open-sheet button, owner mention ping,
  `logThreadId` helper) + two-bucket priority on email + Telegram
  (Due-today / Overdue-oldest-first, shared `splitBuckets`, rows slimmed
  to user + link; 36 stub tests green)
  -> `g-sheet_tools/aff-notify/CHANGELOG.md`
- `tiktok-account/sync` v20: Dashboard col I Total Ticked (all-time
  Run=TRUE per tab, same batchGet as yesterday stats, zero extra API;
  menu 6 relabeled Ticks refresh; mock-verified, uncommitted)
  -> `tiktok-account/sync/CHANGELOG.md`

## 24 Sep 2026

- `tiktok-creative-analysis` v48: status-by-day counts all 10 TikTok stages — the
  7 beyond the headline 5 (Underperforming, Calculating, Rejected, Authorization
  needed, Unavailable, Excluded, Not active) sit struck-through in the chart
  legend; click reveals the line + its own KPI card (second card row, hidden
  until used), reload resets, their deltas invert (rise = red)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v49: file cap 7 → 31 (full month of dailies) via one
  `MAX_FILES` constant driving all five gates + live button labels
  → `tiktok-creative-analysis/CHANGELOG.md`
- session ritual: folder `DEV_NOTES.md` handoff (mood + vibe + honest bug log +
  lessons 37–39), `feature.md` user showcase block, folder `AGENTS.md`
  single-constant-caps rule

## 23 Sep 2026

- `tiktok-account/sync` v19 (committed `2663c7a`): pull progress lines,
  graceful abort (exit 130), RESORT_NEWEST_FIRST backfill fix, Video-ID-first
  cols (`MIGRATED_C_D`), Creative-age custom col (`MIGRATED_INSERT_C`),
  col-A boolean rule; entry/MCP hardening (`opencode.json` absolute uv,
  `run-sync.ps1` upward probe, `exit-entry.md` clone guard)
  -> `tiktok-account/sync/CHANGELOG.md` + `tiktok-account/sync/DEV_NOTES.md`
- `tiktok-account` dashboard: picker shows `active` from accounts.json
  (grey `inactive` tag + dimmed rows; uncommitted working tree)
  -> `tiktok-account/CHANGELOG.md`
- root docs born: `DEV_NOTES.md` (session handoff) + `feature.md` (plain-words
  showcase); `otherdevice.md` Sec 4 token-copy path; `exit-entry.md` portable-MCP
  checklist; `accounts.json` reordered by owner (21 entries / 15 active)
- review track: stay-on-Sandbox evaluated (slots 10/10, dummy clean locally),
  Production cutover plan + demo-video staged, decision open; all 10 tokens
  linked (sandbox)

## 22 Sep 2026

- `tiktok-creative-analysis` v43–v47: exploration-status arc — canonical glossary
  (`gmvmax/product/exploration-status.md`, NEW) + clickable 2nd-status pills +
  Exploration guide (v43), status-by-day KPIs + 5-line chart, ranges count as one
  column (v44), green/red vs-prev deltas + rich hover (v45), all-lines Trend hover
  + solo popup moves (v46), dot-only Trend hover declutter (v47)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `gmvmax/product/exploration-status.md` born (NEW): TikTok stages incl. user's
  `Available` exclusion rule (9,553 − 5,768 = 3,785 verified); `gmvmax.md` §3 points at it

## 21 Sep 2026

- `gmvmax-auto` P0 live prod read-only: Business app APPROVED + prod OAuth (`prod_auth.py`) + report params locked (store_ids, cost/orders/gross_revenue/roi) + net ROI lock (fee 25%) + 30m scheduler task + manual unlagged 5-campaign view (`live_view.py`, 1 LIVE ROI 14.3 + 4 Product) + secrets split PRODUCT/LIVE → `gmvmax-auto/CHANGELOG.md` (checkpoints 1-4 in `gmvmax-auto/DEV_NOTES.md`)

## 20 Sep 2026

- `tiktok-account` dashboard liveliness (committed `4f9a792`): `/refresh?stream=1`
  NDJSON progress + centered popup (Hide keeps running), `fetched_at`
  last-pull stamps (profile + count + popup), `#`-first CSV export
  → `tiktok-account/CHANGELOG.md`
- `tiktok-account/sync/` born (new, untracked): daily TikTok→Sheets bridge —
  7-day upsert by Video ID into 11 sheets (Dashboard + 10 tabs), A-B user
  customs + checkboxes, deltas, jump links, colors, window presets
  (today/yesterday/since-until/full), `run-sync.ps1` launcher; first
  `--all --days 7` 10/10 live (242 videos); secrets gitignored (lengths-only)
  → `tiktok-account/sync/CHANGELOG.md` + `tiktok-account/sync/DEV_NOTES.md`

- `tools/` Sheets MCP GREEN: org-policy lift (both key-creation constraints)
  + Sheets/Drive APIs on + `GOOGLE_SHEETS_CRED` SET; scratch read/write GREEN
  on shared `mcp-scratch`; push confirmed `70f1700`; Workspace SA-create 403
  → human-creates flow; 5 more bugs fixed → `../tools/CHANGELOG.md` + `../tools/DEV_NOTES.md`

- `gmvmax-auto` approval wait = non-issue + secret hygiene: pending approval marked expected, P0 holds file-first; Neon passwords rotated, `GMV_ENC_KEY` regenerated, EXAMPLE sanitized → `gmvmax-auto/CHANGELOG.md`
- `tiktok-creative-analysis` v42: Manage accounts CSV export (same rows for
  Excel incl. Last updated stamp) + header labels the Last updated column
  → `tiktok-creative-analysis/CHANGELOG.md`

## 19 Sep 2026

- `tools/` Sheets MCP wired (sibling, outside git): `spreadsheet-mcp` cloned,
  `uv` 0.12.17 + `uv sync` OK; `marketer/opencode.json` (secret-free) +
  Antigravity `mcp_config.json` (was 0 bytes) written; key pending, scratch
  read/write test pending; 6 wiring bugs fixed (uv PATH, cp1252 emoji,
  env-var name, git-stderr, IDE config split, empty mcp_config)
  → `../tools/CHANGELOG.md` + `../tools/DEV_NOTES.md`
- `tools/` repo live (private `ikrammdzmn/tools`, `main`): `3a27f20` init
  (docs + bootstrap, clone ignored) + `70f1700` closeout/handoff; next Sheets
  work roots in that repo; key + scratch test still open

- `gmvmax-auto` P0 skeleton + Neon GREEN, apps in flight: collector stub + 8082
  dashboard verified offline-first; `TIKTOK DATA` SG `production` + persistent `dev`,
  `001–004` applied (`acct`=2, `gmv`=7 both); public-schema + reserved-`window` bugs
  fixed (`win`); Business API `TIKTOK GMV MAX` pending approval, Shop Custom app created;
  `DEV_NOTES.md` + `feature.md` + folder changelog → `gmvmax-auto/CHANGELOG.md`

- `tiktok-account`: scale-hardening + linking safety — 429 throttle/retry fix,
  range Refresh + fetch-limit box (merged cache), Unlink button, calendar hover
  preview + Clear + single-click day, MYT-datetime Posted column, lazy title
  thumbnails, wider page, link-mismatch guard (warn-with-override, amber pill),
  clean video links (tracking stripped);
  `feature.md` rewritten as user showcase → `tiktok-account/CHANGELOG.md`

- `tiktok-creative-analysis` v9–v14: Hide Ineligible tick, insight guide + chip
  popup + `?insight` link, N/A → `Product Card - campaign`, Unknown-account split,
  Insight verdict filter, picker filename chips → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v15: account ID + Active/Live ticks (saver preserves;
  🔴 LIVE / ⏸ inactive markers + ID in popup) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v16: manager row numbers + drag-to-reorder (Save keeps
  the shown order) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v17: Top affiliate tick (⭐ TOP AFFILIATE marker)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v18: T-Aff rename + Internal Account / Top Affiliate
  dropdown sections → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v19: Manager section headers (live grouping, tick/drag
  moves rows) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v20: per-account last-updated stamp (saver stamps
  changed rows only) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v21: Inactive manager section (live moves, dormant
  tops keep T-Aff) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v22: Hide inactive tick (Active-unticked rows leave
  every number) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v23: source-file subfolders + folder `[id]` labels
  (blank Campaign IDs inherit it, rows never dropped) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v24: bundled fallback repointed at existing subfolder
  file → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v25: bundled picker via `/api/files` (+HTML fallback,
  explicit Live Server warning) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v26: picker grouped by folder (collapsible, folder
  tick, live count, empty folders greyed) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v27: product–campaign tie + no bare IDs (`Unnamed
  campaign/product` placeholders) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v28: archived catalog section (old files keep names)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v29: catalog hint tooltip lists the unnamed IDs
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v30: himcoffee folder retagged to campaign ID
  (verified from bulk export) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v31: blank Product IDs inherit `Product {ID}` from
  filename → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v32: Trend per creative (day-by-day columns + long
  CSV) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v33: newest-by-date (not alphabetical) pre-tick +
  single load → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v34: Trend daily line chart (top 10, gaps for
  absent) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v35: per-row Shape sparklines (per-row scale)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v36: Trend solo popup (enlarged chart + Total /
  Latest / Δ / Days cards) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v37: Post ID column in Trend (click-to-copy)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v38: click-to-copy Post ID extended to Top +
  Compare (+hover hint; full recheck) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v39: Trend chart legend shows `Post ID · account`
  (hover keeps creative title) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v40: ROI / CPM / AOV trend metrics (ratio totals
  from sums, never summed ratios) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-creative-analysis` v41: auto-pick Combine for dated non-overlapping
  files (manual flip wins; status announces) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-event` built (new folder, untracked): HIMCOFFEE RACI board, Option A
  vanilla single-file local-only — Timeline + Worksheet + 5T/3M + RACI + PIN seats
  + CSV, verified + docs → `tiktok-event/plan.md`

## 15 Sep 2026

- `tiktok-creative-analysis` v8: multi-file compare (≤7), bulk product-campaigns
  dialect, `data/catalog.json` friendly names, bundled picker (committed `3ee528a`)
  → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-account`: dashboard ready local-only (Display API video list + post times,
  per-account OAuth, silent refresh, CSV export; sandbox proven, 10 accounts not
  all linked; Production unapproved) + `NEON_NOTE.md`, setup/otherdevice guides
  (committed `3ee528a`) → `tiktok-account/plan.md`
- `gmvmax-auto`: plan locked (`masterplan.md` committed `1d9854e`); P0 not started
  → `gmvmax-auto/masterplan.md`

## 14 Sep 2026 and earlier (grouped)

- `tiktok-creative-analysis` v0–v7: initial tool through SOP bars (uploader, KPIs,
  saver + manager, preview, insight engine) → `tiktok-creative-analysis/CHANGELOG.md`
- `tiktok-account`: tester.py (FROZEN) sandbox-proven, Terms/Privacy pages + domain
  verification via GitHub Pages for TikTok app review → `tiktok-account/plan.md`
- `tiktok-strategy`: Himwellness Growth OS playbook content complete (static;
  ROI ≥7.0, CPA ≤RM21.18 guardrails live here)
- `gmvmax/`: knowledge only (`gmvmax.md` + product xlsx) — no code, no releases
- `docs/`: `terms.html` + `privacy.html` (TikTok app review) — frozen unless the
  app form changes
