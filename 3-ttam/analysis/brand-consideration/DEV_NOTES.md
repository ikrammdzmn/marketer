# DEV_NOTES — brand-consideration analysis

Latest: Checkpoint 1 — 05 Dec 2026.

## Checkpoint 1 — 05 Dec 2026 (BC true-only + 3 BC2 tests logged, verdict due 08 Dec)

Headspace: fast owner-driven loop, Malay + English mixed. Owner excluded MOFU campaign mid-stream, pushed TTMS brand-insight screenshots, then outsourced big CSV to another AI and wanted only findings back. Mood is build-test-learn, trusts screenshots over claims. Next-you: keep UI terms only, never mix MOFU back in, gate Spend>=RM50 always, 12% 6s bar for fatigue.

What shipped (uncommitted):
- `brand-consideration-analysis.html`: header window 03 Nov–02 Dec + 26 Nov–02 Dec, +chip `3x BC2 test — No verdict`, B2 rows 5-7 appended (1883544272696530 / 7670381012559367442 41.68%, 1883544286978338 / 7651111985546939656 20.14%, 1883544301184114 / 7649317168739339527 20.56%), controls tagged vs 3 tests. No account change.
- Verified via `ad_get` GMV MAX VOL2: all 3 in BC2 1880281379491025, campaign 1872737142142146, correct tiktok_item_id mapping.
- Early delivery 01–05 Dec: 131.10 / 0.05 / 11.00% (passed gate), 34.60 / 0.06 / 11.89%, 30.76 / 0.04 / 4.10%. Table stays No verdict until 08 Dec.
- Reminder nudge `aut_244efca9b001sI1tQNoyoK5gKh` active 08 Dec 09:00 MYT + calendar `Eymdvz x work` event `a4ebce1fc76d4ac38d2076c6f047b669` 09:00–09:30 MYT.
- Findings consumed: `1-knowledge/marketscope/data/TTMS-BRAND-FINDINGS-01MAY26-30NOV26.md` (other AI, window actually 30 May–30 Nov, Top 15 none ≥12%, high-hold pool = 5 evergreen picks).

Bugs + lessons:
1. `report_integrated_get` with parent IDs in metrics returns empty — never request `campaign_id/adgroup_id` as metrics, filter by `campaign_ids` IN + names only.
2. Adgroup pull needs `cpm` in metrics or mapping breaks on some paths — always include full metric set.
3. `gmv_max_report_get` item_id needs `campaign_ids + item_group_ids` — cannot join Post ID without SPU list via `store_product_get`. Never promise per-post GMV without SPU mapping.

Open threads (owner):
- 08 Dec verdict for 3 tests vs controls 7658940817263824146 / 7689026220369005832 — Cost ≤0.20 + 6s ≥12%.
- Spark codes: all 3 linked in BC so usable, but re-cut wording for #1 D4RAH/checkup + #3 energy claim still needs policy watch.
- MOFU 1871674073350642 excluded from BC read — do not re-add.
- `audience-catalog.md` still says Not pushed vs live shared=true — needs dated snapshot.
- Untracked `1-knowledge/marketscope/data/` + root `Audience funnel.csv` / `Keywords analysis (by impressions).csv` left as-is, not committed.
