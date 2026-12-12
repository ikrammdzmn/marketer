# TikTok strategy handoff notes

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
