# Changelog - ads-id-live-dashboard

## 2026-11-29
- Restructured `B44:D59` (`ads support KPI`) into side-by-side `NORMAL DAY` vs `EVENT DAY` matrix (`B45:D52` after `B21` insert).
- Added `B21` `Day Type` (`NORMAL DAY` / `EVENT DAY`, light yellow 3 + user dropdown) and wired `Guardrail Verdict` (`F12`), `Max Spend` (`F27`), `WHAT TO IMPROVE` (`E30:G35`), and `WHAT IS GOOD` (`E37:G42`) to `B45:D52`.
- Renamed tab `new sheet` (`gid=585168799`) to `live dashboard`.
- Documented sheet layout in `DEV_NOTES.md`.

## 2026-11-28
- Built Col E-R analytics on `new sheet` (`ADS ID`): Live Session Performance, Ads vs. Whole-Live, Margin & Break-Even, `WHAT TO IMPROVE` diagnostics, `WHAT IS GOOD` strengths, and `I1:R2` 1-row session log strip.
- Consolidated all inputs into `B2:B20` with light yellow 3 (`#FFF2CC`) highlights on manual cells.
- Verified `2026-11-26` `dr.samhan` session inputs against dashboard screenshot (`B17` set, stale `B18:B19` cleared, `F25`/`F41` guarded).
