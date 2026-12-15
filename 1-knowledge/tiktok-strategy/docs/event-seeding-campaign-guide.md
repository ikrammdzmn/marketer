# TTAM event-seeding campaign guide

Reusable workflow for event-awareness and live-event seeding in TikTok Ads Manager (TTAM). This is a feeder setup: impressions and video views build audiences for later reminders or CI-LIVE; it is not a direct Shop-sales campaign.

## 1. Decide the event target and budget first

- Write the event date, local start time, end date, target (gross impressions, unique reach, qualified views, or live attendance), and total approved spend.
- Keep objectives distinct: `REACH` is the primary option when the KPI is impressions/reach; `VIDEO_VIEWS` is optional when deliberately buying deeper video consumption to build a qualified-viewer pool.
- Treat ad-group `Dynamic daily budget` as a per-day cap, not a lifetime/event total. Ad-group caps add up; creating another ad group adds another cap. Pausing an ad group does not transfer budget automatically.
- Estimate spend from recent account CPM, not a generic benchmark:
  `estimated spend = target impressions / 1,000 × observed CPM`.
  Set a definite schedule end after the event and monitor actual spend. Daily caps do not guarantee an event-total ceiling.

## 2. Use a simple audience structure

### Net-new Reach

- Use one event-specific Reach ad group for prospecting.
- If the goal is incremental reach beyond the seed delivery, leave **Include audiences** empty and exclude the rolling `EA | IMPRESSION` audience built from the source seeding ad groups.
- Use one suitable rolling window (often 30D for the full event buildup). Do not add both 7D and 30D when they currently contain the same users.
- Avoid running a broad/no-exclusion ad group alongside an otherwise identical broad/exclusion group without a deliberate split: the groups can overlap and compete for delivery.

### Warm reminder

- Put warm viewers in a separate ad group: include `EA | 6-Second Video View` (6SVV) and, if relevant and Available, organic Business Account engagement.
- Keep this pool separate from net-new Reach. A small or unavailable Click audience is not a substitute; wait for it to clear the platform's minimum audience size before using it.
- If the purpose is only impressions, keep most spend on Reach. Use Video Views as a smaller, intentional audience-building layer only when its deeper-view pool is useful.

### Audience source and maintenance

- `EA` = paid ad engagement. Build it from the correct advertiser and source ad groups.
- `BA` = Business Account content engagement. Use only an authorized account and event-relevant public videos.
- Autorefresh updates membership for the assets already selected; it does **not** automatically add newly posted videos or newly created source ad groups. Edit the audience rules to add new assets.
- Check audience size and Availability before attaching it. Record source, action, lookback, and status in `1-knowledge/marketscope/audience-catalog.md`.

## 3. Creative and delivery QA

- Keep event-specific creatives in the event campaign; avoid mixing unrelated posts into a warm event pool.
- Compare posts by `tiktok_item_id` (Post ID), not the ad name. Ad names can be stale or mismatched.
- Check for repeated Post IDs before publishing. Several ads can point to the same post even when their ad names differ.
- Before relying on delivery, verify both `operation_status` and the delivery/review status. `ENABLE` with an audit/review state may not yet be delivering.
- After launch, check spend, impressions, CPM, reach, frequency, 2s/6s views, audience size, and campaign/ad-group status. Report summed impressions separately from deduplicated people reached; reach values across ad groups are not a deduplicated campaign total.
- Disable event-specific campaigns after the event and reconcile actual spend against the approved total.

## 4. Tarix 10 Dec 2026 case study (account-specific evidence)

The two original campaigns were `[TTAM] SEEDING - REACH - EVENT 10/12/26` (`1883364779363345`) and `[TTAM] SEEDING - VV - EVENT 10/12/26` (`1883365076338849`). A new Reach ad group excluded `EA | IMPRESSION | TARIX-SEED | 30D` (`196648074`); this was the correct exclusion for the net-new reach test.

Dec 1–12 report across four ad groups:

| Layer | Impressions | Spend | Approx. CPM |
|---|---:|---:|---:|
| Reach (original + excluded-audience group) | 9,370,460 | RM8,901.59 | RM0.95 |
| Video Views (original + copied group) | 2,617,247 | RM6,767.31 | RM2.59 |
| **Combined** | **11,987,707** | **RM15,668.90** | **RM1.31** |

- The 10M gross-impression target was not reached by end of Dec 9 (8,438,366 reported); it was crossed on Dec 10. This is gross impressions, not unique reach.
- The new Reach group (`1883987568701633`) delivered 2,667,450 impressions for RM2,937.68 (about RM1.10 CPM). Its RM690 setting was a **daily cap**, not a one-off RM690 spend.
- An extra VV copy group (`1884179320538114`) delivered 246,731 impressions for RM1,133.45 (about RM4.59 CPM). It was an additional group, not a budget transfer.
- The new Reach group contained 10 ads but 9 unique Post IDs; one Post ID was duplicated, and an ad name did not match its actual Post ID. It had no Post IDs in common with the original five-ad Reach group.
- Both event campaigns were `DISABLE` when checked on Dec 12.

Use these CPMs only as a planning reference for this account and event; they are not universal benchmarks. The result supports a Reach-led plan for impression goals, with Video Views reserved for intentional audience-quality building.

## References

- Audience snapshots and exact IDs: `../../marketscope/audience-catalog.md`
- Funnel audience structure + checklist: `funnel-audience-structure.md`
- CI-LIVE findings: `../live/TTAM-CI-LIVE-BASE-&-BOOSTER.md`
- Monthly operations state: `ads-monthly-continuation.md`
