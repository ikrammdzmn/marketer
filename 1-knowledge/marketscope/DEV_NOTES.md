# Marketscope / audience handoff notes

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
