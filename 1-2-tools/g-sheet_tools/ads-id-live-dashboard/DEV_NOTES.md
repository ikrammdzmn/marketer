# DEV_NOTES - ADS ID / live dashboard

Spreadsheet: `ADS ID` (Restricted / private)
Link: `https://docs.google.com/spreadsheets/d/1etMgzYFOlm_BKo98o_Z95TtTu4bPilDZgLsX8XyfjN8/edit?gid=585168799#gid=585168799`
Tab: `live dashboard` (`gid=585168799`, renamed from `new sheet` on 29 Nov 2026)

## Layout Map

### 1. Single Input Section (`A1:C21`)
Manual input cells in Col B are highlighted **light yellow 3 (`#FFF2CC`)**.
Do NOT overwrite `B5`, `B7`, `B9` (`auto` formulas).

- `B2:B4`: Hours, Minutes, Seconds -> `B5` Total hours (decimal, auto)
- `B6`: Total impressions -> `B7` Impressions/hr (auto)
- `B8`: Total ad spend (RM) -> `B9` Ad spend/hr (auto)
- `B10`: Actual GMV (RM)
- `B11`: Attributed items sold
- `B12`: Viewers
- `B13`: TTR | `B14`: CTR | `B15`: CTOR | `B16`: AOV (RM)
- `B17`: Session Date (optional)
- `B18`: Whole-Live GMV (RM) (from Seller Center LIVE Analytics)
- `B19`: Whole-Live Items Sold (from Seller Center LIVE Analytics)
- `B20`: Gross Margin (%) (e.g. `0.4` = `40%`, after COGS + TikTok/affiliate fees)
- `B21`: Day Type dropdown (`NORMAL DAY` / `EVENT DAY`)

### 2. Auto Funnel Calculations (`A23:C42`)
- `B24:B31`: Hourly funnel (taps/hr, clicks/hr, orders/hr, GMV/hr, profit/hr, calc ROI, viewers/hr, items/hr)
- `B33:B42`: Session totals (impressions, taps, clicks, orders, calc GMV, spend, calc profit/ROI, actual profit/ROI)

### 3. Live Session Performance & Unit Economics (`E1:G12`)
- `F2:F5`: CPM, Cost/Viewer, CPC, CPA
- `F6:F9`: Viewer Capture Rate (`Viewers / Impressions`), Click-to-Item Rate, Actual AOV, Funnel Realization %
- `F10:F11`: Actual GMV/hr, Actual Profit/hr
- `F12`: Guardrail Verdict (`SCALE`, `WATCH`, or `CUT`) vs. Day Type ROI KPI (`B45:D52`) and `CPA <= RM 21.18`

### 4. Ads vs. Whole-Live (`E14:G19`)
- `F15`: Ads Share of Live GMV
- `F16`: Organic / Halo GMV (`Whole-Live GMV - Attributed GMV`)
- `F17:F19`: Whole-Live GMV/hr, Whole-Live AOV, Blended Live ROI (MER)

### 5. Margin & Break-Even (`E22:G28`)
- `F23`: Break-Even ROI (`1 / Gross Margin %`)
- `F24:F26`: True Net Profit (Ads), True Net Profit/hr (Ads), True Net Profit (Whole-Live, guarded when `B18` blank)
- `F27:F28`: Max Spend for Target ROI (`B10 / Target ROI`), Spend Headroom (`F27 - B8`)

### 6. What to Improve (`E30:G35`) & What Is Good (`E37:G42`)
Both sections pull targets dynamically from `ADS SUPPORT KPI` (`B45:D52`) based on `B21` (`NORMAL DAY` vs `EVENT DAY`):
- `E31:G35`: Luar Tingkap -> Masuk (`TTR`), Hold Entrants (`Viewers / Taps`), Interest -> Product Click (`CTR`), Persuasion -> Checkout (`CTOR`), `#1 Priority Bottleneck`
- `E38:G42`: Ads ROI Guardrail, CPA Control, Viewer Hold, Strongest Funnel Stage, Organic / Halo Lift

### 7. Ads Support KPI Table (`B45:D52`)
Side-by-side targets for `NORMAL DAY` (`Col C`) vs `EVENT DAY` (`Col D`):
- Impressions/hr: `10,000` | `10,000` (30 min: `=C47/2`, `=D47/2`)
- TTR: `3%` | `5%`
- CTR: `5%` | `7%`
- CTOR: `5%` | `7%`
- ROI: `5.00` | `10.00`

### 8. Session Log Strip (`I1:R2`)
1-row horizontal summary (`Date`, `Hours`, `Ad Spend`, `Spend/hr`, `Actual GMV`, `GMV/hr`, `CPA`, `Actual ROI`, `Blended ROI`, `Verdict`) for copy-paste into a session history log.

## Known Tool Limits
- `google-sheets` MCP `format_cells` does not set `numberFormat` (`RM #,##0.00`, `0.00%`) or data-validation dropdowns; apply those directly in the Google Sheets UI (`Format -> Number`, `Data -> Data validation`).
