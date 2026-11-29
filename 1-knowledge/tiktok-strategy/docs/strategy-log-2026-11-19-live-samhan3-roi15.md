# Strategy Log — 2026-11-19 — Live GMV Max Samhan3 ROI→15

Account: `HIMCoffee By Dr Samhan 3` / `@himcoffeebydrsamhan3` / TikTok ID `7614768306609471489`
Campaign: `ot1 [HIMCoffee By Dr Samhan 3] @himcoffeebydrsamhan3 20260629123656` (`1869303538266546`)
Advertiser: GMV MAX VOL2 `7505228077656621057` | Store: Dr Samhan `7495609155379170274` (MYLCQHLWW9)
Type: LIVE GMV Max | Deep bid: `VO_MIN_ROAS`

## Action (executed by owner in Ads Manager)
- ROI target set to **15**, budget RM200/day (unchanged), status ENABLE.
- TikTok `modify_time`: `2026-11-19 07:42:56` UTC = **15:42 MYT** — before the 16:00–17:30 freeze, so timing is clean.
- Confirmed live via `campaign_gmv_max_info_get` (roas_bid 15, current_budget 200).
- Contribution: none — read-only verification, no mutation by agent.

## Overrides (noted, per owner)
- 16:00 freeze rule (`1-knowledge/tiktok-strategy/AGENTS.md`): change landed 15:42, inside the safe window. Override logged anyway.
- A/B daypart test on this account (himcoffeebydrsamhan3 OFFICE 0900–1700 vs MALAM 1700–0000, started 19 Nov, review ~26 Nov): ROI change contaminates the test window. Noted.

## Baseline — 30d before (21 Oct–19 Nov 2026, `gmv_max_report_get` campaign×day)
- Total: Cost RM2,939.54 / Revenue RM11,585.30 / 94 orders / **ROI 3.94** (guardrail ROI ≥7.0 NOT met).
- Daily spend RM0–221 vs RM200 budget — already under-spending before the change.
- Only 3/30 days hit ROI ≥7 (22 Oct 8.94, 23 Oct 9.26, 3 Nov 12.79).
- Daily rows: 21/10 150/696/4.64 · 22/10 107.75/963.27/8.94 · 23/10 79.39/734.90/9.26 · 24/10 89.46/453.84/5.07 · 25/10 77.56/255.60/3.30 · 26/10 154.68/697.23/4.51 · 27/10 59.57/0/0 · 28/10 191.65/966.69/5.04 · 29/10 220.84/1196.34/5.42 · 30/10 104.93/106.21/1.01 · 31/10 56.61/52.99/0.94 · 1/11 0/0/0 · 2/11 47.64/149.71/3.14 · 3/11 27.21/348.10/12.79 · 4/11 49.52/147/2.97 · 5/11 29.53/146.76/4.97 · 6/11 89.67/263.98/2.94 · 7/11 97.23/293.98/3.02 · 8/11 137.02/244.99/1.79 · 9/11 154.85/440.97/2.85 · 10/11 153.92/794.20/5.16 · 11/11 92.63/297.97/3.22 · 12/11 128.72/623.88/4.85 · 13/11 103.51/150.81/1.46 · 14/11 73.56/293.35/3.99 · 15/11 99.57/98/0.98 · 16/11 124/592/4.77 · 17/11 60.59/106/1.75 · 18/11 104.55/160.53/1.54 · 19/11 75.38/554.45/7.36.
- Sessions on campaign: none (`session_list` empty). Per-session read = per-room (see interim).

## TTAM CI LIVE attached (same account, `report_integrated_get` AUCTION_ADGROUP)
- BASE `CI - LIVE - BASE` (`1858701247728721`): OFFICE `1882256970310049` RM50/d + MALAM `1882257091393570` RM50/d (both created 19 Nov, same day as ROI change).
- BOOSTER `CI - LIVE BOOSTER` (`1876729796667746`): 7 adgroups for this account, RM20–25 each (8–19 Nov).
- 19–23 Nov spend: OFFICE 26.00/35.55/14.34/52.94/0 (23rd intraday) · MALAM 34.26/56.22/58.59/50.37/0.52. Feeder delivering normally — not affected by GMV Max ROI change.

## Interim — 5d after change (19–23 Nov, pulled 23 Nov; 23rd intraday, TikTok restates)
- 19/11: 75.38 / 554.45 / 4 orders / ROI 7.36 (change day, mixed attribution).
- 20/11: 53.68 / 346.18 / 3 / 6.45.
- 21/11: 57.42 / 200.00 / 2 / 3.48.
- 22/11: 41.64 / 0 / 0 / 0.00.
- 23/11: 0.47 / 0 / 0 (intraday partial).
- 5d total: cost RM228.59 / revenue RM1,100.63 / 11 orders / **ROI 4.81** — spend fell to ~RM46/day run-rate vs ~RM98/day baseline. Matches the prediction: target 15 ≫ achievable ROI → deeper throttling.
- Rooms (top, 19–23 Nov): `7709680324854287125` 10.98/310/28.23 (19th) · `7709805181068315412` 0.94/147/156.38 (19th) · `7710595458258930452` 54.42/147/2.70 (21st) · `7710049265514629906` 22.12/147/6.65 (20th) · `7710245953156008724` 19.10/0/0 (20th) · `7710886352006433554` 17.31/0/0 (22nd) · `7710825486239381` 16.80/0/0 (22nd). Long tail of zero/low-delivery rooms (2020 room-day rows total, page 1 of 41 scanned).

## Reviews
- 23 Nov (today, interim): logged above. Verdict gate Spend ≥RM50 applies per slice; 22 Nov RM41.64/0 orders — no kill call on GMV Max live rooms from one day.
- 28 Nov (Sat, full): 9-day post-change vs 30d baseline. Pull campaign×day, room×day, TTAM BASE+BOOSTER×day. Decide: hold 15 (efficiency, low spend), or lower toward achievable ROI (spend, needs guardrail discussion since actual 3.94 < 7.0).

## Evidence
- MCP: `auth_advertiser_get`, `gmv_max_store_list_get`, `gmv_max_campaign_get`, `campaign_gmv_max_info_get`, `campaign_gmv_max_session_list_get`, `gmv_max_report_get` (campaign×day, room×day), `campaign_get`, `adgroup_get`, `report_integrated_get` (AUCTION_ADGROUP).
- Skills: `tiktok-intraday-reporter`, `ttam-bc-analysis`, `tiktok-ads-analysis` (UI terms in output).
- Notion: page under MARKETER (WORK) + Tasks due 23 + 28 Nov. Calendar: Eymdvz x work events 23 + 28 Nov.
