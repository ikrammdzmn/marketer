# Funnel audience structure (TOFU / MOFU / BOFU)

How this account structures audiences across the funnel. TTAM is the feeder; GMV Max is the closer. TTAM has no product-sales objective here, so every stage is about who sees which message, not direct checkout.

Guardrails (owner, never re-derive): ROI >= 7.0, CPA <= RM21.18 (AOV RM148.29).
Audience sizes below are the 08 Dec 2026 snapshot; recheck live before attaching. Exact IDs: `../../marketscope/audience-catalog.md`.

## Quick map

| Layer | Job | Main campaigns | Primary KPI | Never judge on |
|---|---|---|---|---|
| TOFU | Net-new reach + impressions | L0 REACH batches, Reach/VV Affiliate Awareness, event seeding Reach | CPM, reach, frequency, 2s/6s rate | ROAS |
| MOFU | Viewer -> considerer | L1/L2 VV, L3 VV high intent, L5/L6 BC winning ads, AFFILIATE\|MOFU, Brand consideration | consideration rate, CPO, 6s rate | pure ROAS (BC has no sales) |
| BOFU | Remind + convert | Warm RT adgroups, CI-LIVE BASE/BOOSTER, Product/Live GMV Max | ROI, CPA, GMV | impressions alone |

## TOFU - cold, broad

- **Include:** empty for true net-new. Broad is the default; interest/creator stacks only as a deliberate test.
- **Exclude:** `TTMS - CONVERSION - 30D` (buyers), `SHOP CART`, 180D purchasers. Do not exclude consideration here.
- **Campaigns:** L0 REACH batches (RM20, BROAD), Reach/VV Affiliate Awareness, event seeding.
- **Objective:** `REACH` when the KPI is impressions/reach; `VIDEO_VIEWS` only when deliberately building a deeper-viewer pool.
- **KPI / verdict:** CPM and reach. Tarix reference: ~RM0.95 CPM Reach vs ~RM2.59 CPM Video Views on this account. Never kill a TOFU row on ROAS.
- **Budget:** daily caps are per day, not event totals. Set an approved total and an end date.

## MOFU - engaged

- **Include, priority order:**
  1. `EA | IMPRESSION` (volume) and `EA | 6SVV` (watched) from seeding adgroups
  2. `TTMS - CONSIDERATION - 7D` (391k, hot) -> `30D` (777k, scale)
  3. `TTMS - AD-CLICK - 30D` (middle funnel, Click)
  4. BC winning ads / affiliate awareness viewers
- **Exclude:** buyers + cart.
- **Campaigns:** L1 VV -> L2 VV MOFU, L3 VV HIGH INTENT, L5/L6 BC WINNING ADS (CA + BROAD), AFFILIATE\|MOFU G1-G5 + EVENT (RM20-40).
- **One window per action:** do not stack 7D and 30D when they hold the same people (Tarix impression 7D/30D were both 2,122,688).
- **Skip small pools:** under ~1,000 or `Unavailable (too small)` is not a delivery plan (Tarix click audience = size 1).
- **KPI / verdict:** consideration rate + CPO vs RM21.18; pair BC rows with `Spend >= RM50 + 0 sales` before cutting.

## BOFU - hot

- **Include:** `SHOP CART 30D` (7k, hottest), `SHOP CLICK 30D` (150k), `CONSIDERATION 7D`, PDPV/ATC/IC 180D, L5/L6 BC winners. Past buyers only for loyalty/retention.
- **TTAM side:** warm reminder adgroup in RT `1871558088306802` (6SVV + BA organic + hot stack, exclude buyers); CI-LIVE BASE/BOOSTER during live windows.
- **GMV Max side:** Product GMV Max (1 per SKU) and Live GMV Max (1 per account) are the converters. Pushed TTMS packages appear there (e.g. VIDEO-CLICK pushed to GMV MAX VOL2). Attach the hot ones; keep Target ROI >= 7.0.
- **KPI / verdict:** ROI, CPA, GMV. A BOFU impression with no sale is not a win; MOFU/BC conversion counts are traffic, not sales.

## Exclusion vs retargeting

Retargeting shows ads again to people who already interacted: the interaction becomes an `EA` audience (IMPRESSION, 6SVV, CLICK, live/profile engagement, shop events) attached as an **include**, usually with buyers excluded. Its job is frequency and warmth, moving someone one step down the funnel.

An adgroup with the **same creative but the engagement audience excluded** is the mirror image: a net-new / non-viewer adgroup, not retargeting.

Example: adgroup X runs creative C; audience A = `IMPRESSION` + `6SVV` from X; adgroup Y runs C and excludes A.

| Aspect | Result |
|---|---|
| Who Y serves | Only people not in A |
| A over time | Grows while X runs; decays after the 7D/30D window if X stops |
| Y's pool | Shrinks as A grows |
| Frequency in Y | ~1 per person per window; no repeat exposure |
| Warm viewers | Cannot be re-engaged through Y |
| Creative conflict | None - audience filtering happens before creative selection |

Mechanics:

1. Same Post ID across adgroups is normal; delivery differs by audience. The only rule is no duplicate Post ID inside one adgroup.
2. If A is sourced from X only, Y stays a growing cold pool.
3. If A is sourced from the campaign or all adgroups including Y, Y feeds its own exclusion: after each autorefresh its viewers are excluded and it rotates to new people - maximum reach, almost no frequency.
4. Stacking 6SVV + IMPRESSION for exclusion is usually redundant (6s viewers are a subset of impressions). Check sizes; one broad exclusion wins.
5. Exclusion does not stop creative fatigue in X; it only stops Y from showing the post.
6. Attribution skews against Y: warm people convert and get credited to X, so Y's CPA looks worse by construction.

Use it when: incrementality/holdout test (X exposed vs Y unexposed, same creative), avoiding self-competition, pure reach expansion, or a deliberate warm/cold budget split.

Avoid it when: the goal is consideration or sales - excluding 6SVV throws away the cheapest warm pool. BOFU should include them and exclude only buyers. A 2M-audience exclusion on a small budget can also starve delivery.

Cleaner structure - two adgroups with explicit jobs:

- **Warm (retarget):** include A (6SVV, consideration, shop click), exclude buyers/cart, closer/offer creative.
- **Cold (prospect):** exclude A + buyers, same C or a hook variant, separate budget.

Judge each on its own KPI: warm on CPA/ROI, cold on CPM/reach/6s and incremental conversions.

## Content by stage

Content follows the same logic as audiences: cold content earns attention, warm content builds belief, hot content closes.

| Stage | Content job | Formats / angles | CTA | Judge on |
|---|---|---|---|---|
| TOFU | Stop the scroll, no sell | Short UGC talking-head, POV sketches (wife POV, blue-collar/shift-worker), everyday "energy" framing, affiliate awareness clips, event teaser | none / soft follow | 2s >= 25%, 6s >= 12%, CPM, reach |
| MOFU | Build belief | Testimonial, ingredient/benefit explainer, "why this coffee", comparison, objection/FAQ, 15-30s, BC winning ads, Spark ads of proven affiliate posts | save / profile visit / soft | 6s rate, consideration rate, CPO |
| BOFU | Remove doubt, give reason now | Bundle/price offer ("1 box vs 3 boxes + shaker"), variant guidance, proof + direct CTA, live-room cuts, pin/product close-ups, payday/live urgency | shop now / live join | CTR >= 1.8%, CVR >= 3.5%, ROI, CPA |

### TOFU

- Hook in the first second; product appears late or not at all. Native, not polished.
- Make 3-5 hook variants on one body and let CPM + 2s rate pick.
- Compliance: frame as everyday energy/wellness for family, never bedroom medicine. The wife-POV angle exists partly to stay inside TikTok health policy.
- One post can seed several adgroups; validate by `tiktok_item_id`, not ad name.

### MOFU

- Reuse the TOFU posts that earned views as retargeting assets - viewers of a post are the audience, so the same Post ID is intentional here, unlike duplicate IDs inside one adgroup.
- Lead with proof: real person, real routine, taste/energy experience, "kenapa kopi ni lain".
- BC winning ads and AFFILIATE|MOFU content do the heavy lifting; keep the best organic affiliate posts as Spark.
- Gate BC rows at Spend >= RM50 + 0 sales before cutting; consider a 12% 6s bar as the fatigue line.

### BOFU

- Price, bundle, variant and stock clarity: `[Paling Laris] 3 Kotak Jimat` first, shaker included, what's in each box.
- Urgency only when true: payday window, live window, limited bundle.
- Live content: host Q&A on price/value, permanent 3-box pin, trust banners, direct "grab sekarang".
- Give GMV Max your proven closers (high ROI posts), not fresh experiments.

### Creative ops

- Injection timing: 10:30 AM or 17:30 PM, Tue/Fri.
- Fatigue check in order: 2s < 25% -> hook; 6s < 12% -> pacing; CTR < 1.8% -> CTA; CVR < 3.5% -> price/variant mismatch.
- Refresh TOFU hooks weekly; keep MOFU/BOFU winners until ROI or CPA breaks the guardrail.

## Impression booster

1. **CI-LIVE BOOSTER (`1876729796667746`)** - live-hour rescue, not a funnel stage. Fires per account when a room is under ~10k impressions in the first hour: RM20-30, tight 2h window, FAST NO_BID, MY 25-54, TikTok only, 1 slot = 1 booster. 2h spikes 90-99% into hour 1; 3h+ spreads. It supports Live GMV Max delivery; 0 conversions is working-as-designed (VV rescue).
2. **Event-seeding Reach for impressions** - buying raw impression volume for an event is TOFU. Tarix: 11.99M gross impressions, RM15,668.90, ~RM1.31 blended CPM. Its RM690 was a daily cap, not an event total.

## Hygiene

- TTMS packages must be pushed before TTAM/GMV Max can use them. Creation and push happen in the Market Scope UI.
- Rolling windows only (`In the past N days`), never `Specific period`.
- Auto-update stops after 60 days: renew 7D packages every 7 days, 30D every 15.
- Record every new package, push or status change as a dated snapshot in `../../marketscope/audience-catalog.md`.
- Validate creatives by `tiktok_item_id` (Post ID), never the ad name.

## Checklist

### Before building

- [ ] Stage and window decided (TOFU / MOFU / BOFU, 7D or 30D)
- [ ] TTMS package built from ACC or the condition itself - not from an existing audience
- [ ] Size estimate > 0 and status `Available`; pushed if it will be used
- [ ] Correct stage ticked: Consideration = retarget, Conversion = exclusion, Awareness = reach
- [ ] Package named `TTMS - <STAGE or SOURCE> - <WINDOW> - <DDMMMYY>`
- [ ] Auto-update set (7D every 7 days, 30D every 15) and calendar reminder noted

### TOFU

- [ ] Include empty (or a deliberate test stack)
- [ ] Buyer / cart / 180D purchaser exclusions attached
- [ ] Reach objective for impression KPIs; VV only for a viewer pool
- [ ] Daily cap and end date written down; total approved spend known
- [ ] Creative Post IDs unique; ad names match Post IDs
- [ ] Judged on CPM / reach / view rate, not ROAS

### MOFU

- [ ] Warm stack from the correct seeding adgroups (EA IMPRESSION + 6SVV)
- [ ] Consideration 7D first, 30D only when it adds new people
- [ ] No 7D + 30D duplicate when sizes are identical
- [ ] Small / unavailable audiences dropped, not planned around
- [ ] Buyers + cart excluded
- [ ] CPO checked vs RM21.18; BC rows gated at Spend >= RM50 + 0 sales
- [ ] Exclusion split documented: audience source (X only vs all adgroups), no redundant stacked exclusions, warm and cold groups judged separately

### BOFU

- [ ] Hot stack: shop cart, shop click, consideration 7D, PDPV/ATC/IC
- [ ] Past buyers included only for retention, excluded from prospecting
- [ ] GMV Max Target ROI >= 7.0; 1 Product GMV Max per SKU, 1 Live per account
- [ ] Live booster only when base < 10k impressions/hour; 2h window, RM20-30
- [ ] Reported on ROI / CPA / GMV; impressions alone not counted as success

### Weekly / monthly

- [ ] Audience sizes and Availability rechecked (snapshot ages fast)
- [ ] 60-day auto-update cutoff tracked; packages renewed
- [ ] New snapshot added to `../../marketscope/audience-catalog.md`
- [ ] Outdated packages deleted only after owner confirmation
- [ ] Booster slots reviewed: 1 slot = 1 booster, pause when live is OFF

## References

- Audience snapshots + IDs: `../../marketscope/audience-catalog.md`
- Event-seeding workflow: `event-seeding-campaign-guide.md`
- CI-LIVE findings: `../live/TTAM-CI-LIVE-BASE-&-BOOSTER.md`
- Monthly operations state: `ads-monthly-continuation.md`
- TTMS upkeep rules: `../../../skills/tiktok-audience-upkeep/SKILL.md`
