# Strategy Log — 2026-12-15 — Repeat-purchase window (14D vs 30D)

Shop: `Him.DrSamhan` `7495609155379170274` | Source: TikTok Shop Open API `POST /order/202309/orders/search` (read-only, 180d)
Caveat: order-level data (not per item); `CANCELLED*` excluded, refunded counted; gaps measured inside the window (slight under-estimate of the median).

## Question
The 30d complete-purchase audience (`CP - 30 D`) is excluded in boosters/prospecting. Do we need a 14D audience too?

## Data (18 Jun – 15 Dec 2026)
- 49,065 orders · 28,196 buyers · 8,155 repeat buyers (28.9% repeat rate) · 15,153 repeat gaps.
- Median gap **29.7d** · p25 13.6d · p75 54.9d · p90 87.5d.
- Within 14d: 25.8% of repeats · within 30d: 50.6%.
- Buckets: ≤7d 14% · 8–14d 12% · 15–21d 11% · 22–30d 13% · **31–60d 28%** · 60d+ 22%.

## Verdict
- **Do NOT create 14D.** Median rebuy ≈ 30d; a 14D exclusion would block a quarter of genuine repurchases. Keep `CP - 30 D` as the exclusion.
- Half of all repeats happen after 30d and the largest bucket is 31–60d → the repeat campaign should target **30–60D**, with a 60–90D win-back. A 15–30D window is too narrow.
- Decision rule used: median ≤18d → 14D; 19–25d → 21D; ≥26d → 30D only (result 29.7 → 30D only).

## Follow-ups
- Build audience `CP 30–60 D` as a positive target for the repeat campaign (no exclusion change needed).
- Re-run this analysis after 90 more days of data if the product mix or bundle sizes change (bundle size directly moves the rebuy gap).
