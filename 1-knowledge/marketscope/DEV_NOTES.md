# Marketscope / audience handoff notes

## Checkpoint 2 - 22 Dec 2026 (24/12 event audience sizes + warm stack)

Read-only TTAM audience pulls while setting up the 24/12 live-event seeding. No audience rules were changed by me.

### What shipped

- `audience-catalog.md` now points to `../tiktok-strategy/docs/funnel-audience-structure.md` (funnel map + checklist).
- Verified sizes 19-22 Dec: `EA | IMPRESSION | EVENT 24/12/26 - SEED | 7D` (`196739970`) 666,762 valid; `EA | 6SVV | EVENT ... | 7D` (`196739976`) 37,753 valid; a rebuilt `30D` impression (`196763450`) 0 / invalid. Shop/rule pools: ATC 180D 58,134; SHOP CART 30D 6,335; SHOP CLICK 30D 115,059; CONSIDERATION 7D 321,901; CONVERSION 30D 18,407; CP 30D 9,293; CP 180D 70,136; PDPV 180D 1,105,012; IC 180D 73,632.
- Warm adgroup `1884991440884001` (WARM | STACK | EXCL BUYERS) carries 6 includes (6SVV, 7D impression, consideration 7D, shop click, shop cart, ATC 180D) and 2 excludes (conversion 30D, CP 30D).

### Bugs and lessons

1. **Saved rule vs intent:** the 30D impression audience had empty event source IDs despite the owner selecting adgroups at creation. Check the rule JSON, not the memory of the setup.
2. **Enhancement ON** on most shop/event audiences inflates membership beyond exact behavior. Decide per audience: OFF for pure warm, ON only when deliberate.
3. **7D and 30D can diverge** - the 30D was empty while the 7D was 666k. Never assume the longer window is bigger.
4. **Small hot pools** (cart 6k) saturate fast; give them their own capped adgroup.

### Open threads

- Recheck the 30D impression audience after it populates.
- Decide the enhancement policy and record it in the catalog.
- Add a final 24/12 snapshot (sizes, live entrances, spend) after the event.
- No commit, stage or push.

## Checkpoint 1 — 12 Dec 2026 (TTMS + TTAM event audience learning)

The audience work connected the Market Scope (TTMS) catalog to Ads Manager (TTAM) event seeding. Keep the sources distinct in the data, but together in the operating picture: TTMS packages are created/pushed from Market Scope; TTAM EA/BA audiences are created in Ads Manager and can feed event Reach or CI-LIVE.

### What shipped

- `audience-catalog.md` now points to the reusable event-seeding guide at `../tiktok-strategy/docs/event-seeding-campaign-guide.md`.
- The existing dated snapshots remain historical. On 8 Dec, paid TARIX-SEED IMPRESSION was 2,122,688 Available; 6SVV was 241,098 Available; Click was size 1 / too small. The two organic BA audiences were newly created and showed 0 / Unavailable at that snapshot.
- On 12 Dec, read-only TTAM check showed the Tarix event campaigns disabled. Campaign results and the final setup lessons are in `../tiktok-strategy/docs/event-seeding-campaign-guide.md`.
- No deploy, commit, stage, or push.

### Bugs and lessons

1. **Duplicate windows:** 7D and 30D audiences can have identical sizes when the source activity is all recent. Check membership/sizes before attaching both; avoid redundant audience rules.
2. **Small action pools:** the TARIX-SEED click audience had size 1 and was unavailable. Do not plan delivery around an audience below the platform's minimum.
3. **Refresh scope:** audience autorefresh updates membership for selected assets; it does not add future videos or new source ad groups. Edit source selections when new posts are published.
4. **Naming/source clarity:** keep EA (paid ad engagement) and BA (Business Account content engagement) distinct, and record the selected source assets and action.

### Open threads

- Recheck audience Availability and auto-refresh only if the event audience is to be reused; the last recorded audience size snapshot is 8 Dec, not a live 12 Dec audience pull.
- For future events, capture event date, audience source/action/window, size/status, and destination group in a new dated catalog snapshot.
- No skill was created or changed; this knowledge note links to the reusable TTAM event-seeding guide.
