---
name: tiktok-api
description: Verified TikTok API shapes for this repo (GMV Max reports, creative grain, identity, quirks). Load before any TikTok API work. Only verified shapes live here — guesses stay in probes.
---

# TikTok API skill (repo-local, verified-only)

Every shape below earned its place via a signed-in probe or a green deploy.
Unverified names stay OUT — probe them first (`/api/creative-probe`,
`/api/sessions/probe`, `/api/ttam-probe` pattern: full set, then singles).

## 1. GMV Max `report/get` — grains that work (shop 1)

Base params always: `advertiser_id` + `store_ids: [shopId]` (+ `gmv_max_promotion_type`).

| Grain | `dimensions` | `filtering` | Notes |
|---|---|---|---|
| Campaign × day | `["campaign_id","stat_time_day"]` | — | Dashboard main pull. Metrics: `cost/orders/gross_revenue/roi` (+`cost_per_order`,`net_cost`). |
| Campaign × hour | `["campaign_id","stat_time_hour"]` | — | 1-day span max. Returns full-day grid incl. future zero slots — detect edge by activity, never store future (B23). Slots are MYT. |
| Room × day | `["room_id","stat_time_day"]` | `campaign_ids: [ONE]` | Sessions drill. Single-ID only; multi-ID 40002. |
| Room × hour | `["room_id","stat_time_hour"]` | `campaign_ids: [ONE]` | Nov-19 `/shop-live/hourly-probe` green: cost/orders/gross_revenue per room-hour; 1-day span; page through (14 pages seen) — target room can sit late. |
| Room meta | `["room_id"]` | `campaign_ids: [ONE]` | `live_status/live_launched_time/live_duration/live_name`. Status = CURRENT TikTok state, launched UTC → MYT +8. `live_name` may be `""` (valid, fallback to `room {id}`). |
| **Creative (`item_id` = Post ID)** | `["item_id"]` | `campaign_ids: [ONE]` **+** `item_group_ids: [...]` | Dual filter REQUIRED — campaign-only fails (`must have at least 1 campaign ID and 1 item group ID`). Discover groups first via product grain (`["item_group_id"]`, campaign filter). |
| Product | `["item_group_id"]` | `campaign_ids: [ONE]` | SPU list per campaign. |
| Day detail | `["item_id","stat_time_day"]` | dual filter | Delivery metrics OK. `item_id "-1"` = unattributed bucket row. |

Attribute metrics (`title/item_id/tt_account_name/shop_content_type/...`) need
**single campaign ID + ONE ID dimension** — never multi-ID or multi-ID-dims.

### Creative-level metric sets (PRODUCT, verified round 6)

Attributes: `title` (Creative), `item_id` (Post ID), `tt_account_name`,
`shop_content_type` (≈type), `tt_account_profile_image_url`.
Delivery: `creative_delivery_status` (Status), `orders` (SKU), `gross_revenue`,
`cost`, `roi`, `cost_per_order` (docs omit these three at creative level —
they WORK, round 6 green), `product_impressions/clicks/click_rate`,
`ad_click_rate`, `ad_conversion_rate`, `ad_video_view_rate_2s/6s/p25/p50/p75/p100`.

### Boost sessions (`campaign/gmv_max/session/list|get`, verified 22 Dec)

`list` (advertiser_id + campaign_id) returns only ACTIVE sessions: `session_id, budget, bid_type, schedule_*, product_list[{spu_id}]` — **no `item_id`, no spend/cost/impressions** (the Ads Manager UI shows per-session cost; the public API does not expose it). `get` (session_ids, max 20) adds `item_id`. Count creative boosts by `bid_type` containing `CREATIVE` (not by item_id presence). Ended sessions cannot be listed; only fetched by ID via `get`.

### Status taxonomy (delivery axis — API-side, 9 values)

`IN_QUEUE / LEARNING / DELIVERING / NOT_DELIVERING / AUTHORIZATION_NEEDED /
EXCLUDED / UNAVAILABLE / REJECTED / NOT_ACTIVE` — filter
`creative_delivery_statuses`, pairs with campaign/item-group filters.
≈ local stages (Exploring queue→Exploring→Performing→Underperforming + 5
exclusion states verbatim). **Secondary axis (Outstanding etc.) has NO API
field — re-derive from benchmarks, never fetch-chase it.**

## 2. Integrated BASIC `report/integrated/get` — ad grain

Valid `data_level`: `AUCTION_ADVERTISER/AUCTION_CAMPAIGN/AUCTION_ADGROUP/AUCTION_AD`
(`AUCTION_VIDEO` invalid). Parent+child dimension combos 40002 — pull child
grain alone, filter client-side (B37). Hour grain green at ADGROUP:
`["stat_time_hour","adgroup_id"]` with `spend/impressions` (Nov-19
`/shop-live/hourly-probe` on prod, 1-day span). **Parent filter uses `filters`
(typed array), NOT `filtering`:** `[{field_name:"campaign_ids",
filter_type:"IN", filter_value:[...]}]` — `filtering` object fails
(`Not a valid list`).
Creative metrics OK: `spend/impressions/clicks/ctr/conversion/
video_play_actions/video_watched_2s/6s/average_video_play/likes/comments/
shares/conversion_rate/video_views_p25/p50/p75/p100`.
RED at ad grain: `orders/gross_revenue/roi/cost_per_order`,
`onsite_shopping/total_onsite_shopping_value/cost_per_onsite_shopping/
onsite_shopping_roas` (doc-grounded names, probe says no).
Hook truth: `engaged_view` = true 6s focused views (verified 16 Oct 2026 at
CAMPAIGN/ADGROUP/AD — sfv since 17 Oct, replaces `video_watched_6s` proxy).
Shop funnel true names (G4 full_set OK all grains 16 Oct 2026):
`onsite_total_product_details_page_view`,
`onsite_cost_per_product_details_page_view`,
`onsite_product_details_page_view_rate`,
`onsite_total_add_to_cart`, `onsite_cost_per_add_to_cart`,
`onsite_add_to_cart_rate` (+ value variants). No BASIC key (40002 all grains):
all `assisted_*`, `engaged_view_rate`, `skips/video_skips/ad_skips`,
guessed `product_page_view_rate/add_to_cart_rate/new_shop_visitors*`.

Marketing API probe for `creative.ads_manager_day` (16 Dec 2026, prod ads
token, advertiser `GMV MAX VOL2` MYR Asia/Kuala_Lumpur):
- `AUCTION_CAMPAIGN` × `["stat_time_day","campaign_id"]` green with
  `spend/impressions/clicks/video_play_actions/likes/shares/follows/profile_visits`
  (8–14 Dec: 140 rows, 30 campaigns, total_page 1). `stat_time_day` arrives as
  `"YYYY-MM-DD 00:00:00"`.
- `advertiser/info` wraps items: `data.list[]` (fields `name/currency/timezone/
  status/company/role/...`), not `data[]`.
- `campaign/get` (`filtering: {campaign_ids}`) returns `campaign_name/
  objective_type/operation_status/budget/budget_mode` for auction campaigns.
- `ad/get` (`filtering: {ad_ids}`) returns `tiktok_item_id` (Post ID) for
  auction ads (may be null), `video_id` null.

## 3. Identity (`ad/get` + URL tail)

`ad/get` `filtering: {campaign_ids:[...]}` or `{ad_ids:[...]}`.
Keys that matter: `tiktok_item_id`, `ad_name` (= TikTok URL, tail is Post ID),
`ad_text` (Creative), `app_name` (account), `create_time` (Time posted),
`video_id` (often null for GMV — use URL tail instead).
GMV campaigns may own ~zero auction ads; report rows still exist. No universal
Time-posted at creative grain.

## 4. Quirks log (don't relitigate)

- `campaign/get` minimal shape (`advertiser_id + filtering + page`) works;
  `store_ids`/`dimensions` demands drift per call — campaign IDs come from the
  Neon cache, never re-prove the endpoint (creative-sync).
- `item_id "-1"` = unattributed bucket row (keep, label it).
- `40001` = wrong token, not no access (per-advertiser credentials, never
  substitute). `40002` = shape error — bisect singles, read the message
  (it names the fix, e.g. dual-filter).
- Full-set-first, singles-on-failure; fail-open enrichment; rewrite-on-revise
  (TikTok restates intraday — cost revises too, not just GMV).
- Shop token v2 `access_token_expire_in` is absolute epoch (normalize).
- `video_watched_6s` is PLAIN 6s, not focused — measured 10 Oct on live data:
  plain 1,254,217 vs focused 1,100,460 (~14% hot). sfv-family scores inherit
  it; CES squares it (`sfv²/spend`, ~30% hot). ACS reads cheap (SCALE bias).
  Rule: online-KILL trusted (bias works against KILL), online-SCALE needs
  TikTok confirmation. EDS/ERRI use exact inputs — no gap.
- Skip `"-"` placeholder rows. Hobby kills at 60s — batch writes (500/chunk),
  chunk syncs (≤7d), external pinger for hourly.
- Write tools gated per-advertiser: `adgroup_create` → `NOT_AVAILABLE /
  IN_ROLL_OUT` (est. Dec, deterministic, pre-validation) while reads stay
  green — MCP is read-only for gated advertisers; use Ads Manager for creates.
- `ad_name` is verbatim stored, never composed on read: Spark/duplicate flows
  often write `"{caption} _{post_id}"` (suffix = 19-digit `tiktok_item_id`);
  strip `/[\s_]*\d{19}\s*$/` before comparing or displaying names.
- Chart.js `order`: higher = BEHIND. PowerShell: `;` chaining, no unix pipes.

## 5. Unprobed candidates (from Buer2333/tiktok-ads-mcp diff, 10 Oct 2026)

- `gmv_max/video/get/` — per-store GMV video library. Needs `store_id` +
  `store_authorized_bc_id` (either alone 40002s); `page_size` max 50.
  Round 7 (shop 1, Oct 2026): code 0 but **0 rows** incl. with a `video_ids`
  filter — the library holds uploads, NOT organic posted videos, so NO
  Time-posted for GMV creatives. Do not re-probe for post dates.
- `creative/report/get/` (`VIDEO_INSIGHT`) — 40001 permission-gated
  (round 7, Oct 2026). Retry after app approval.
- `file/video/ad/info/` — 40001 permission-gated (round 7, Oct 2026). Retry
  after app approval. (Was: `create_time` candidate, ≤100 video IDs/req.)
- Round 7 also confirmed: GMV PRODUCT campaigns own **0** auction ads
  (`ad/get` code 0, 0 rows), so no `tiktok_item_id → create_time` mapping
  exists. Live Time-posted source: manual xlsx import into
  `creative.item_meta` (`POST /api/creative-meta`).
- Their patterns worth borrowing: `-` row skip, lag-tolerance completeness
  check, `tenacity`-style retry on rate-limit (ours uses fixed sleeps).
- The fork itself is NOT a dependency — reference only, no second credential path.

## 6. Evidence index

Rounds 1–6: `/api/creative-probe` + Creative tab pastebacks (Oct 2026).
Sessions/live: Checkpoint 20 (DEV_NOTES). TTAM 27-metric map:
`ttam-api-metrics-plan.md`. Session bugs B57–B69: gmvmax-auto `DEV_NOTES.md`.

## 7. Shop LIVE analytics (Oct 2026, `/shop-live` module)

- List: `GET /analytics/202609/shop_lives/performance`
  (`start_date_ge/end_date_lt` YYYY-MM-DD, `account_type` ∈
  `OFFICIAL_ACCOUNTS/MARKETING_ACCOUNTS/AFFILIATE_ACCOUNTS`,
  `currency/page_size/page_token` optional). Signed set = doc Query Header
  EXACTLY — `access_token`/`shop_id`/`version` travel outside signing;
  any extra in-query breaks it (106001, all variants die identically).
- Minute: `GET /analytics/202510/shop_lives/{live_id}/performance_per_minutes`
  (app_key/shop_cipher/currency). MARKETING detail green; AFFILIATE minute
  denied by design (28001022). Data lags ~2d (`latest_available_date`).
- 202309 room family (`live_rooms/{id}/core_stats` + traffic/gmv/view/
  product/portraits): needs `app_key` in-query despite OAS silence
  (36009004), and CREATOR tokens — seller tokens die 36009005
  (user-type wall). Creator grant (alliance) is the only door for
  affiliate detail; `affiliate_creator/*` has no live endpoints.
- Signer law: split query pairs on the FIRST `=` only — tiktok-shop
  `parseQueryString` truncates base64 `page_token`s (`..MQ==`), so page-2+
  always 106001 while single-page calls stay green (B87). Local
  `signShopUrl` is byte-identical otherwise; same latent bug lives in
  `shop-orders.ts` (untouched while green).
