# TTAM CI-LIVE BASE & BOOSTER — findings (02 Dec 2026)

Source: Ads MCP live pulls Nov-Dec 2026, Shop API GMV Max, Market Scope + Seller Center knowledge.
Guardrails (owner, never re-derive): ROI >= 7.0, CPA <= RM21.18.

## Campaigns
- BASE `1858701247728721` CI-LIVE-BASE — 29 adgroups, 1 advertiser `7505228077656621057` (shop 1 `7495609155379170274`)
- BOOSTER `1876729796667746` CI-LIVE-BOOSTER — 71 adgroups
- RT `1871558088306802` CI LIVE BOOSTER RT (Dr Samhan, identity `fcba7163`) — 11 adgroups, 4 ENABLE

## BASE structure (29)
All `CLICK / CPC / NO_BID / FAST / PLACEMENT_TIKTOK` only, MY `1733045`.
26 pure broad (aud=0), 3 with stacks (`...8018` 11+2, `...8305` same DISABLED, `...9522` 9+2).
Nov: RM23,514 / 13.28M / 611k live_views. CPM ~1.77.
Lifetime top: LA `...8609` RM10,366 / 7.79M, LA `...8018` RM9,089 / 6M, 00-07 `...5538` RM7,936 / 5.34M.

Nov winners: HIMCoffee2 AM RM200 `...0865` RM3,090 / 1.96M / 68.9k lv (volume king), DrSamhan AM `...7009` RM1,934 / 1.28M, Official8 AM `...1105` RM1,579 / 937k.

## LA stack truth (`...8018`)
UI shows 11 in / 2 out, API field is `audience_ids` / `excluded_audience_ids` (not `custom_audience_ids`).
In: LA-CP 180D + LA-CP 30D (lookalike buyers) + 6x VIDEO ADS EA (Apr IMP/6SVV/CLICK 30D+7D) + IC/ATC/PDPV 180D.
Out: CA-CP-180D + CP-30D (buyers). Smart OFF correct.
Entry 5.7% vs broad ~3.5%, CPM 2.13 vs 1.77 avg. Good efficiency, caps volume.

## BOOSTER 30d (02 Nov-01 Dec): 45 delivered, RM749 / 440k
RM20 range 3.3k-21.4k total, 2-9k/h. Avg ~10k total = 3-5k/h. Cannot reliably hit 10k/h at 2-3h.
Proof hourly: 2.0h tight = 90-99% in 1st live hour (spike: `...6546` 19.85/17.7k, `...4962` 15.47/8.8k). 3-5.8h = 47-70% first hr + trickle (`...0674` 56/26/18, `...1458` 47/21 + fade, `...6641` 08-10 zero live OFF).
Rule: 2h = spike, 3h+ = spread. 0 spend when live OFF even if schedule ON.

## Per-account booster setup (sweet spot)
Same rule (tight window live-15min, FAST NO_BID, MY 25-54, TikTok only, 1 slot = 1 booster), numbers differ by CPM:
- HIMCoffee2: RM20 2.0h → 10-18k (5-9k/h). Keep.
- HIMCoffee-main: RM20 2.0h → 14-21k. Cut 3.8h/5.8h → 2h (kill 08-10 idle).
- OfficialStore: RM30 2.0h → 16-37k (8-18k/h). Best ROI. 7x same setup: 3 hit (`...7250` 37k, `...2289` 19k, `...3458` 16k), 4 miss live OFF.
- HIMCoffee3: RM25 1.5h (or RM20 1h). RM20 avg only 6.6k. Needs sniper. Dec1 base 15h 5,988 + 16h 4,614 = MISS both → booster allowed.
- HIMCoffeedrsamhan: RM25 1.0h → ~14k (`...9377`).
- Affil5: RM20 2.0h (cut 3h). Official-main: RM20 2.0h. Affil4/himdrsamhan/Official8: RM20 2.0h re-test (0 in 30d, old 45-min).

## RT Dr Samhan (single-handle, no cross-handle fight)
4 ENABLE same full-time: `...697 BROAD VR RM500` 29/29d RM11,948 / 2.7M (CPM 4.36, smooth) vs 3x CLICK RM200 (CPM 1.5, 21-26d, cheaper + more live: `...0418` 119k lv). VR = smooth + expensive, CLICK = cheap spike.
Dec1 14h 2-broad after pausing 2 CAs: 23,710 / RM100.93 (697 15,627 + 9234 8,083) — PASS, still >10k. Keep 697+9234, pause 0418+7473.

## Tarix seeding → RT (07 Dec 2026, for 10/12 Tarix launch)
- Seeding: `1883365076338849` + `1883364779363345` (1 adgroup each, all Tarix seeding videos). Objective to-verify (decides VV vs Click pool weight).
- Warm pool (owner-built 07 Dec, all 0/Unavailable fresh): `EA|IMPRESSION|TARIX-SEED|7D` (`196647995`) + `30D` (`196648074`), `EA|6SVV|TARIX-SEED|7D` (`196648012`) + `30D` (`196648014`), `EA|CLICK|TARIX-SEED|7D` (`196648010`) + `30D` (`196648006`). Autorefresh ON, enhancement OFF, R&F OFF.
- Plan: 1 new warm adgroup in RT `1871558088306802`, clone winner (CLICK/CPC/NO_BID/FAST/TikTok-only/MY 25-54, tight live window), stack 7Ds IN, exclude buyers. Don't edit 4 ENABLE winners.
- Check 08 Dec 12:00 MYT (nudge `aut_24e7f9a11001VtRlsUzFddgwgn` + Eymdvz x work `#audience` event). Need >1k to attach; CLICK 7D last to populate. Detail: `1-knowledge/marketscope/audience-catalog.md` (07 Dec snapshot).
- Close-out 12 Dec: the two event campaigns are DISABLE. Full result + repeatable build/budget/QA guidance: `../docs/event-seeding-campaign-guide.md`; audience IDs remain in the dated catalog.

## Replicable BASE 2.0
2-base OFFICE 09-17 + MALAM 17-00 (3-base add PAGI 00-09 for 24h). No 4-overlap, no full-time. Budget math: 10k/h needs ~RM16-20/h. RM50/8h = RM6/h = 3-4k/h max. Booster conditional only if base <10k/h in that hour (owner rule).
New test `1883267817255346` (HIMCoffee-main TTMS 5-in/2-out, RM50, 25-54, Smart OFF) APPROVED DELIVERY_OK 30 Nov, learning (58 impr first hr). Compare vs old `...8018`.

## Market Scope + Shop tie
TTMS new 7 pushed + valid: CONSID 7D 391k (hot first) / 30D 777k, CONV 16k (exclude), SHOP CLICK 150k / CART 7k, AD-CLICK. Rolling 7d/15d, auto-update dies 60d (~26 Jan) — renew.
Seller Center 28d: 51% new / 49% repeat (repeat RM464k > new RM351k), 84% 25-54, male 57%, KL 34%. Lock 25-54, exclude buyers from prospecting (1.2% reach cost only).
GMV Live `...6546`: Sep-Nov RM5,787 / RM21,164 / ROI 3.66 / 177 ord. Dec1 HIMCoffee3 rooms RM0 / 0 ord despite 613 live entrances — traffic ok, conversion fails (check pin/stock/price).
