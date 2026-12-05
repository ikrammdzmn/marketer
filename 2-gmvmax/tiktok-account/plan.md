# tiktok-account — bulk video + post-time via TikTok Display API

Status: DASHBOARD READY (local only; link each account once, then select + Refresh)

## 1. Goal

- For each of the 10 managed accounts: bulk list of public videos + post time
  (`id, title, create_time, cover_image_url, share_url, view/like/comment/share counts`) via official
  `POST /v2/video/list/` (`video.list` scope), paginated by `cursor` while
  `has_more=true`, exported to CSV/Excel.

## 2. Scope

- [x] Options explained; user picked Option 1 (official Display API, own accounts)
- [x] TikTok app form values: Category `Utilities`, description (<120 chars),
  Platforms `Web` only
- [x] `docs/terms.html` + `docs/privacy.html` published via GitHub Pages
  (live at `.../marketer/docs/terms.html`, `.../docs/privacy.html`)
- [x] GitHub Pages source `main`/`(root)` (tool + docs both live)
- [x] Domain verification: URL-prefix `https://ikrammdzmn.github.io/marketer/`
  verified by user (3 `tiktok*.txt` live at root; `Domain`/DNS type skipped)
- [x] TikTok app: Client Key + Secret supplied (kept off-git); redirects:
  Web `.../marketer/tiktok-creative-analysis/`, Desktop `http://127.0.0.1:8080/callback`
- [x] Local OAuth + paginate-to-CSV tester `tester.py` (stdlib, 127.0.0.1 only,
  secrets via env or untracked `.local_secrets.json`; scopes
  `user.info.basic,profile,stats + video.list`; per-account profile JSON +
  video CSVs; smoke-tested 200)
- [ ] One account live end-to-end: authorize → all pages → CSV with post times

## 3. Verify

- [x] Terms/privacy URLs open (200) before pasting into TikTok form
- [x] Verification file live: `.../marketer/tiktok22A2*.txt` fetched OK
- [x] Tester smoke: `/` returns 200 with TikTok login link (dummy keys, port 8083)
- [x] Tester live-proven (sandbox): `TestDummy` authorize → token → 1 posted video → `csvs/TestDummy_videos.csv` (MYT+8 OK)
- [x] Dashboard `dashboard/` (stdlib, 127.0.0.1:8080): per-account pending OAuth,
  silent refresh, cached table + profile header + Refresh + Export;
  accounts from `accounts.json`; own `dashboard/csvs/` + `tokens/` (gitignored);
  smoke: `/` 200, `/api/accounts` 10. Tester kept as fallback (`--port 8081`).
- [x] Throttle fix (429): 1s page gap + Retry-After backoff on 429/5xx (5 tries);  range Refresh (`since/until` from calendar, early-stop newest-first, merged
  cache) so 700–2000-video accounts pull safely.
- [x] Unlink button (linked accounts only) + `/unlink` endpoint; deletes the
  token file, keeps cached videos viewable.
- [x] Link-mismatch guard (warn-with-override): `/callback` verifies the
  logged-in `@username` against the slot, blocks silent mislinks with a stop
  page (try again / jump to matching slot / checkbox save-anyway), flags
  duplicates, stores `linked_as`+`mismatch`, amber pill state.
- [x] Calendar hover preview: after start-day click, hovering previews the
  range (highlight + button label) before the end-day click.
- [x] Calendar Clear button + single-click selects one day at once (no more
  double-clicking the same day).
- [x] Title-cell thumbnails (40px, lazy-load, click opens full cover,
  auto-hide when the ~6h cover link expires).
- [x] Fetch limit: Limit box next to Refresh — All / 30 / 50 / 100 / custom;
  Refresh fetches newest N only, merged into cache (30 ≈ 2 pages, ~2s).
  Composes with range filter.
- [x] Clean video links: `?utm_campaign…&utm_source…` tracking stripped at
  ingest (table + CSV + export); cover URLs untouched (query = expiry key).
  Old caches auto-migrate on next table view (no re-pull needed).
- [x] Live Refresh popup: `/refresh?stream=1` streams NDJSON progress
  (per-page page + videos-so-far, rate-limit waits, final done/error) on the
  same connection; centered popup shows it live, Hide tucks it away without
  stopping the pull; old single-JSON path kept as fallback.
- [x] Last-fetch timestamp: profile header + Videos count show `Last fetch:
  <MYT datetime> (<relative>)` from cache `cached_at` (served via
  `/api/videos` + `/refresh` done); popup done-line logs it too.
- [x] Export `#` column: CSV download leads with the on-screen row number
  (same filter, same order).
- [x] `sync/` daily Sheets bridge (own docs in `sync/`): `sheet-sync.py`
  upserts 7-day window by Video ID into 12 sheets (Dashboard + account
  info + 10 tabs), A-C user customs (Run/Note/Creative age), deltas,
  jump links, colors, window presets (today/yesterday/since-until/full),
  `run-sync.ps1` launcher; committed 23 Sep (`2663c7a`, v19).
- [x] Picker active status (23 Sep): grey `inactive` tag + dimmed rows
  from `accounts.json`, still selectable for linking.
- [ ] Table page-size (planned, if wanted): show N rows at a time in browser
  (e.g. 30/page with Next/Prev) for fast rendering on 2000-video accounts.
- [x] Link all 10 real accounts end-to-end (one Authorize each, 23 Sep sandbox)
- [ ] 10 real accounts end-to-end: authorize → all pages → CSVs with post times
- [x] Beg kuning probe (01 Dec, dashboard-first, Dr. Samhan only):
  `dashboard/shop_beg_probe.py` (stdlib, read-only) pulls Shop Analytics
  `shop_videos/performance` per day (Neon token row first, local fallback),
  filters one username, writes `dashboard/beg_cache/<user>.json`
  (gitignored); dashboard `/api/beg?account=` serves it + `Beg` column
  (Yes + product names / — / blank when no probe) + header pill
  (141/141 with beg, 24-30 Nov 2026). Display API has no product
  field - Shop API is the only source.
- [x] Beg short labels (01 Dec, dashboard display layer only, cache keeps
  full names): brand-keyword map (HERCOFFEE/HIMCOCO/HIM COFFEE,
  case-insensitive) -> `HIMCoffee` / `HIMCoco Max` / `HERCoffee`,
  2+ brands -> `KOMBO`, unknown -> trimmed full name; full names in
  hover tooltip + pill shows KOMBO count; CSV export gains `beg` col.
- [x] Per-product pills (05 Dec): one pill per attached bag -
  `[HIMCoffee] [HAPPY HOUR]` for the 2-bag video, single `[KOMBO]`
  only for true kombo-pack products. Probe stores `{id, name}` per
  product + exact catalog labels from live Neon
  (non-archived `creative.catalog_products`; `SKU HAPPY HOUR NEW` ->
  HAPPY HOUR, TARIX resolves with no code change); keyword map is
  fallback only (legacy string rows still render). Per-pill hover
  tooltips; CSV joins labels with ` + `.
- [x] Beg refresh button (02 Dec): `/api/beg-refresh?account=` (last-3d
  listing sweep, 15 pages/day cap, merge-into-cache) + `Refresh Beg`
  header button with result line; videos newer than `checked_at` show
  `pending` instead of blank. Per-video `shop_videos/{id}/...` family is
  NOT reachable with the Analytics app token (36009009 both sub-paths,
  listing green on same creds) - targeted fill rides the listing sweep.
- [x] ALL-accounts sweep (05 Dec): `--username ALL` - one listing pass,
  one cache per `accounts.json` username (merge, never drop). First run:
  15/26 accounts covered (1,047 videos, all with beg); 11 inactive or
  shop-quiet accounts have no Shop rows in a 3-day window.
- [x] Beg keyword fix + window fix (05 Dec): keyword fallback learns
  TARIX/HAPPY HOUR (row showed a full-name pill when the Shop row
  carried no catalog ID); ALL-mode `end` is now inclusive (exclusive
  end silently dropped the newest day). Re-sweep: 16/26 accounts,
  3,292 videos; the 2-bag video resolves by catalog ID as
  `[TARIX] [KOMBO]`.
