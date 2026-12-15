# TTMS + TTAM audience catalog

Dated snapshots. Latest first. Add a new snapshot when status changes; do not overwrite earlier ones.
Rules and procedure: `skills/tiktok-audience-upkeep/SKILL.md`. Screen facts: `findings.md`.
Note 07 Dec 2026: TTMS (Market Scope) + TTAM EA (Ads Manager Engagement) live side-by-side here — both feed CI-LIVE. TTMS built in Market Scope UI then pushed; TTAM EA built in TTAM Tools > Audiences > Create > Engagement from adgroups. BA = Business Account organic videos, EA = paid ad engagement, ORG = organic, SEED = paid seeding adgroups. Reusable event workflow: `../tiktok-strategy/docs/event-seeding-campaign-guide.md`. Funnel map + checklist: `../tiktok-strategy/docs/funnel-audience-structure.md`.

## Snapshot 08 Dec 2026 (TTAM live sizes, owner screen)

Source: TTAM Tools > Audiences, 08 Dec ~12pm. Paid seeding now populated, BA fresh.

| Package | ID | Size | Availability | Use |
|---|---|---|---|---|
| EA | IMPRESSION | TARIX-SEED | 7D | 196647995 | 2,122,688 | Available | Hot volume — IN RT warm stack |
| EA | IMPRESSION | TARIX-SEED | 30D | 196648074 | 2,122,688 | Available | Same as 7D (all in last 7D) — spare |
| EA | 6SVV | TARIX-SEED | 7D | 196648012 | 241,098 | Available | Hot watched — IN RT warm stack |
| EA | 6SVV | TARIX-SEED | 30D | 196648014 | 241,098 | Available | Same as 7D — spare |
| EA | CLICK | TARIX-SEED | 7D | 196648010 | 1 | Unavailable (too small) | Drop — seeding is reach/view, no clicks |
| EA | CLICK | TARIX-SEED | 30D | 196648006 | 1 | Unavailable (too small) | Drop |
| BA | VV | TARIX-ORG-15VID | 30D | 196656348 | 0 | Unavailable (fresh 08 Dec 09:42) | Broad organic — add when Available |
| BA | ENG | TARIX-ORG-TOP6 | 30D | 196656383 | 0 | Unavailable (fresh 08 Dec 09:47) | Hot organic — add when Available |

BA source: Dr. Samhan account, 15 public videos Dec 1-7 (14x Jom join live + 1x Follow). TOP6 ENG: `7714549346485489662` (3.16M), `7714714391836131191` (1.19M), `7714422927754636599` (571k Follow), `7714896135525043464` (1.02M), `7715732020029912099` (94k), `7716036966180555442` (88k). New 09/12 videos NOT auto-included — Edit audience to tick.
RT plan: 1 new warm adgroup in `1871558088306802`, IN `196647995` + `196648012` now, + BA pair when Available. Exclude buyers. Don't edit 4 ENABLE winners.

## Snapshot 07 Dec 2026 (TTAM EA TARIX-SEED, owner-built)

Source: TTAM Tools > Audiences, filter TARIX-SEED. Seeding campaigns `1883365076338849` + `1883364779363345` (1 adgroup each, all Tarix seeding videos for 10/12 Tarix launch). Destination: RT `1871558088306802` (24/07/26 | CI | DR.SAMHAN | LIVE BOOSTER | RT). Past pattern: `CA|EA|IMP/6SVV/CLICK|VID ADS|7D+30D` stacked 6-in-1 (see `...8018` 11-in stack).

| Package | ID | Window | Action / source | Size | Availability | Use |
|---|---|---|---|---|---|---|
| EA | IMPRESSION | TARIX-SEED | 30D | 196648074 | Rolling 30 days | Impression, 2 seeding adgroups | 0 | Unavailable | Broad volume |
| EA | 6SVV | TARIX-SEED | 30D | 196648014 | Rolling 30 days | 6-Second Video View, 2 seeding adgroups | 0 | Unavailable | Watched |
| EA | 6SVV | TARIX-SEED | 7D | 196648012 | Rolling 7 days | 6-Second Video View, 2 seeding adgroups | 0 | Unavailable | Hot watched |
| EA | CLICK | TARIX-SEED | 7D | 196648010 | Rolling 7 days | Click, 2 seeding adgroups | 0 | Unavailable | Hot intent |
| EA | CLICK | TARIX-SEED | 30D | 196648006 | Rolling 30 days | Click, 2 seeding adgroups | 0 | Unavailable | Intent scale |
| EA | IMPRESSION | TARIX-SEED | 7D | 196647995 | Rolling 7 days | Impression, 2 seeding adgroups | 0 | Unavailable | Hot volume |

Settings: Autorefresh On, enhancement OFF (keep pure warm), R&F OFF (RT is auction FAST). Fresh = 0/Unavailable normal, up to 48h to populate. Reminder: nudge `aut_24e7f9a11001VtRlsUzFddgwgn` + `#audience Check TARIX-SEED audiences` 08 Dec 12:00-12:30 MYT on Eymdvz x work. Plan: stack 7Ds into 1 new warm adgroup in RT (clone winner settings CLICK/CPC/NO_BID/FAST/TikTok-only/MY 25-54), don't edit 4 ENABLE winners. Need >1,000 to attach.
Related: `1-knowledge/tiktok-strategy/live/TTAM-CI-LIVE-BASE-&-BOOSTER.md` (Tarix seeding section), `1-knowledge/tiktok-strategy/docs/ads-monthly-continuation.md` (Tarix rows).

## Snapshot 26 Nov 2026 (Market Scope, after owner clean-up)

Source: Market Scope Audience creation list, read 26 Nov 2026.

| Package | ID | Window | Stage / source | Size | Status | Push | Use |
|---|---|---|---|---|---|---|---|
| TTMS – CONSIDERATION – Past 7D – 26… | 23230741 | Rolling 7 days | ACC, Consideration, Total | 391,650 | Available | Not pushed | Hot retargeting. Push first |
| TTMS – CONSIDERATION – Last 30D – 26NOV26 | 23230730 | Rolling 30 days | ACC, Consideration, Total | 777,378 | Available | Not pushed | Broader retargeting |
| TTMS – CONVERSION – 30D – 26NOV26 | 23230738 | Rolling 30 days | ACC, Conversion, Total | 16,673 | Available | Not pushed | Exclude buyers |
| TTMS – AWARENESS – 30D – 26NOV26 | 23230732 | Rolling 30 days | ACC, Awareness, Total | 8,075,280 | Available | Not pushed | Reach only |
| TTMS – SHOP CART – 30D – 26NOV26 | 23230746 | Rolling 30 days | TikTok Shop, Brand, Add to cart | 7,286 | Available | Not pushed | Hot shop group |
| TTMS – SHOP CLICK – 30D – 26NOV26 | 23230745 | Rolling 30 days | TikTok Shop, Brand, Click | 149,966 | Available | Not pushed | Warm shop group |
| TTMS – AD-CLICK – 30D – 26NOV26 | 23230770 | Rolling 30 days | Ad audience, Middle funnel (9 formats), Click | — | Processing | — | Check size, then push |
| TTMS – VIDEO – CLICK – 30DAYS | 23198577 | Fixed range | Outdated | 127,584 | Available | Pushed to GMV MAX VOL2 | Outdated. Rebuild, then retire |
| TTMS – LIVE – CLICK – 30DAYS | 23198576 | Fixed range | Outdated | 25,724 | Available | Not pushed | Outdated. Rebuild, then retire |
| TTMS CONSIDERATION – OUDATED | 23198575 | Fixed range | Outdated (renamed by owner) | 204,322 | Available | Not pushed | Delete on owner confirm |

Deleted by owner on 26 Nov 2026 (confirmed): TTMS – CONSIDERATION – RETARGET – 30DAYS (23230716); TTMS – AWARENESS (23198574). The owner renamed 23198575 instead of deleting it.

Earlier snapshot sizes (same day, before rebuild): VIDEO – CLICK 143,761; LIVE – CLICK 32,288; CONSIDERATION 204,322; AWARENESS 4,073,394 (fixed range, Aug 2026).

## Ads Manager check (TikTok Ads MCP, 26 Nov 2026)

- GMV MAX VOL2 (`7505228077656621057`): 29 audiences. Includes the pushed VIDEO – CLICK (196574768, shared). Others are the account's own engagement, lookalike and rule audiences.
- HIM WELLNESS – ADS DR SAMHAN (`7391329013215821840`): 3 old business-account audiences, size 0, invalid.
- HIM COFFEE1, HIM WELLNESS SDN BHD, HIM & HER WELLNESS: no audiences.
- The new 26 Nov packages are not pushed yet, so they don't appear in Ads Manager.

## Snapshot history

- 2026-08-22: original four packages built (VIDEO – CLICK, LIVE – CLICK, CONSIDERATION, AWARENESS), fixed date range.
- 2026-11-26: rolling packages built and outdated ones identified (snapshot above).
