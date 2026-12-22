# TikTok strategy handoff notes

## Checkpoint 2 - 22 Dec 2026 (funnel guide + 24/12 seeding review, 40/60 vs 10M)

This session turned the Tarix closeout into a general funnel map, then audited the 24/12 live-event seeding campaigns. No TTAM mutations were made by me - the owner made every account edit. Repo work is docs only.

### What shipped

- Added `docs/funnel-audience-structure.md`: TOFU/MOFU/BOFU audience map, content by stage, exclusion-vs-retargeting pattern, impression booster placement, hygiene, checklist.
- Linked it from `../../marketscope/audience-catalog.md`, `event-seeding-campaign-guide.md`, `1-master/MASTER-CHANGELOG.md` (15 Dec), and `1-master/MASTER-PLAN.md`.
- Read-only TTAM checks 19-22 Dec on the 24/12 seeding set: Reach `1884813560185858`, VV `1884813790068978`, VV warm `1884991440881697`.

Through 22 Dec: RM6,049.27 of RM10k spent, 4,026,323 impressions, 433,880 six-second views, split 38.8% Reach / 61.2% VV (manager target 40/60 - essentially met). Reach RM2,347.26 / 2.58M / CPM RM0.91 / freq 2.76; VV cold RM2,607.70 / 1.02M / CPM 2.55 / 29.7% 6s; warm RM1,094.31 / 0.43M / CPM 2.57 / 24.9% 6s.

10M by 23 Dec is not reachable at 40/60; projected final ~6.7M. At 40/60, 10M needs ~RM17.6k total. Caps now Reach 790 + VV 845 + warm 340 = RM1,975/day, matching the RM1,975/day needed to spend the remaining RM3,950.73 over 22-23 Dec.

### Bugs and lessons

1. **Name must match behavior:** the "RETARGETING" adgroups had no included audience - they only excluded a 10.4M impression pool. They were net-new groups. Either include the warm stack or name them `EXCL. VIEWERS`.
2. **Verify the saved rule, not the intent:** the 30D impression audience had empty `event_source_ids` (account-wide) although the owner believed the two seeding adgroups were selected; the 7D one had them. Enhancement ON also inflates membership.
3. **Budget is not capacity:** a total budget does not get spent when daily caps add up to less. Caps are per adgroup; paused adgroups contribute nothing.
4. **Incompatible KPIs:** 10M impressions and 40/60 at RM10k cannot both happen - 40/60 buys ~556 impressions/RM vs ~1,010 all-Reach.
5. **High-frequency exclusion groups:** the Reach EXCL group hit frequency 4.30 in ~1 day at CPM 1.19 vs 0.98 cold - pause or cap them.
6. **Sheets Post ID precision:** store 19-digit Post IDs as text. The creative tool compares as Numbers because both sides round identically, but Sheets silently rounds and breaks joins.

### Open threads

- Decide the final KPI: 40/60 (manager) vs 10M (needs ~RM17.6k for both).
- Close the three campaigns on 24-25 Dec - schedule end is 2036.
- Live-day 24/12 push: warm reminder + CI-LIVE booster only if the room is under ~10k impressions/hour; record live entrances.
- Snapshot final results in the audience catalog after the event.
- No commit, stage or push. `funnel-audience-structure.md` is untracked.

## Checkpoint 1 — 12 Dec 2026 (Tarix event seeding closeout + reusable guide)

The session started as a practical audience discussion and became a live event-seeding review. Keep the next step grounded in actual delivery: the Tarix event is over, both campaigns are disabled, and the most useful output is the repeatable setup plus the budget/creative QA lessons—not reactivating the old event.

### What shipped

- Added `docs/event-seeding-campaign-guide.md` with the reusable Reach-led setup, custom-audience structure, dynamic-daily-budget caveat, Post-ID QA, and the Tarix case study.
- Updated `docs/ads-monthly-continuation.md` with 12 Dec closeout; updated the CI-LIVE findings pointer, audience-catalog pointer, `1-master/MASTER-CHANGELOG.md`, and `1-master/MASTER-PLAN.md`.
- Read-only TTAM verification on 12 Dec: both Tarix campaigns (`1883364779363345`, `1883365076338849`) were DISABLE.
- Dec 1–12 report across four event ad groups: 11,987,707 gross impressions / RM15,668.90 spend. Reach: 9,370,460 / RM8,901.59 (~RM0.95 CPM); Video Views: 2,617,247 / RM6,767.31 (~RM2.59 CPM). The 10M gross-impression target was crossed on 10 Dec, not by end of 9 Dec (8,438,366 by then).
- No deploy, commit, stage, or push.

### Bugs and lessons

1. **Daily-cap confusion:** ad-group `Dynamic daily budget` is per day, not the event total; separate ad-group caps add, and pausing one does not transfer funds. Always choose an approved total and end schedule, then set daily caps knowingly.
2. **Creative identity drift:** the new Reach group had 10 ads / 9 unique `tiktok_item_id` values, one duplicate Post ID, an ad-name/Post-ID mismatch, and no overlap with the original five Reach posts. Always validate by `tiktok_item_id`, not the ad name.
3. **Review vs. delivery:** `ENABLE` with an audit/review secondary status was not proof of delivery. Verify delivery status and report metrics.
4. **Impressions vs. reach:** summed ad-group impressions are valid gross impressions, but ad-group reach cannot be summed as unique people.

### Open threads

- For the next event, use the guide: Reach-led net-new group with one impression-audience exclusion, separate warm 6SVV/organic-engagement group if available, unique event posts, explicit budget total and end time.
- Treat the Tarix CPMs as account/event-specific evidence, not universal benchmarks.
- The guide is a Markdown document, not a registered skill. `skills/tiktok-ads/` is vendored and was not edited.
- The repo pointer is updated; no Notion ADS MONTHLY rows were changed in this handoff.
