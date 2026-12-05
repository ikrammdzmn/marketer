"""Shop yellow-bag probe for ONE username (read-only, stdlib only).

Reads Shop Analytics creds from env or gitignored .local_secrets.json
(gmvmax-auto first, then tiktok-account), calls
GET /analytics/202509/shop_videos/performance per day, filters one
username, prints which videos carry products[] (beg kuning).

Usage:
  python dashboard/shop_beg_probe.py --username dr.samhan --days 7
  python dashboard/shop_beg_probe.py --username dr.samhan --start 2026-11-24 --end 2026-11-30

Writes cache: dashboard/beg_cache/<username>.json for the dashboard /api/beg
endpoint (LF, no secrets inside). Exit 0 ok, 1 partial, 2 fatal.
"""

import argparse
import datetime
import hashlib
import hmac
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PARENT = os.path.dirname(HERE)
GMVMAX_SECRETS = os.path.abspath(os.path.join(HERE, "..", "..", "gmvmax-auto", ".local_secrets.json"))
LOCAL_SECRETS = os.path.join(PARENT, ".local_secrets.json")
CACHE_DIR = os.path.join(HERE, "beg_cache")
SHOP_BASE = "https://open-api.tiktokglobalshop.com"
PERF_PATH = "/analytics/202509/shop_videos/performance"
SHOP_ID = "7495609155379170274"
MYT = datetime.timezone(datetime.timedelta(hours=8))


def load_all_secrets():
    merged = {}
    for p in (GMVMAX_SECRETS, LOCAL_SECRETS):
        try:
            with open(p, encoding="utf-8") as f:
                merged.update(json.load(f))
        except (OSError, ValueError):
            continue
    for k, v in os.environ.items():
        if k.startswith("SHOP_") or k.startswith("TIKTOK_") or k.startswith("NEON_"):
            merged[k] = v
    return merged


def neon_analytics_tokens(neon_url):
    """Read-only fetch of the Analytics token row (no refresh here)."""
    import psycopg  # optional; caller fails open to local file

    con = psycopg.connect(neon_url, connect_timeout=10)
    try:
        with con.cursor() as cur:
            cur.execute(
                "SELECT access_token, refresh_token, shop_cipher"
                " FROM credentials.shop_analytics_tokens WHERE shop_id = %s",
                (SHOP_ID,),
            )
            return cur.fetchone()
    finally:
        con.close()


def http_get(url, headers, timeout=45):
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode("utf-8", "replace")
        except Exception:
            body = ""
        return e.code, body


def sign_shop_url(url, app_secret):
    decoded = urllib.parse.unquote(url)
    qidx = decoded.find("?")
    m = re.search(r"\.com(.*?)\?", decoded)
    path = m.group(1) if m else ""
    q = decoded[qidx + 1:] if qidx >= 0 else ""
    params = {}
    for pair in q.split("&"):
        eq = pair.find("=")  # first '=' - base64 page_tokens carry padding
        if eq < 0:
            continue
        params[pair[:eq]] = pair[eq + 1:]
    timestamp = str(int(time.time()) - 100)
    merged = dict(params)
    merged["timestamp"] = timestamp
    keys = sorted(k for k in merged if k not in ("app_secret", "token", "access_token", "sign"))
    sig_input = path + "".join(k + str(merged[k]) for k in keys)
    sig = hmac.new(app_secret.encode(), (app_secret + sig_input + app_secret).encode(),
                   hashlib.sha256).hexdigest()
    return sig, timestamp


def shop_get(path, qp, creds, tries=4):
    app_key, app_secret, access_token, shop_cipher = creds
    base = {"app_key": app_key, "shop_cipher": shop_cipher}
    base.update(qp)
    last_err = ""
    for i in range(tries):
        items = sorted(base.items())
        url_for_sign = SHOP_BASE + path + "?" + "&".join(
            "%s=%s" % (k, urllib.parse.quote(str(v), safe="")) for k, v in items)
        sig, ts = sign_shop_url(url_for_sign, app_secret)
        final = dict(base)
        final["sign"] = sig
        final["timestamp"] = ts
        url = SHOP_BASE + path + "?" + "&".join(
            "%s=%s" % (k, urllib.parse.quote(str(v), safe="")) for k, v in sorted(final.items()))
        code, txt = http_get(url, {"x-tts-access-token": access_token,
                                   "content-type": "application/json"}, timeout=45)
        try:
            body = json.loads(txt)
        except ValueError:
            raise RuntimeError("shop non-JSON (HTTP %d): %s" % (code, txt[:120]))
        if code == 429 or body.get("code") == 429:
            last_err = "429 (attempt %d)" % (i + 1)
            if i < tries - 1:
                time.sleep(2 * 2 ** i)
                continue
            raise RuntimeError("shop 429, retries exhausted")
        if body.get("code") != 0:
            raise RuntimeError("shop code=%s: %s" % (body.get("code"), body.get("message", "failed")))
        return body.get("data") or {}
    raise RuntimeError(last_err or "shop GET failed")


def norm_user(u):
    return str(u or "").strip().lower().lstrip("@")


def parse_product_entries(r):
    """Shop products[] -> [{id, name}]. IDs join to the live catalog;
    names are the keyword-fallback + tooltip source."""
    out = []
    for p in (r.get("products") or []):
        if isinstance(p, str):
            if p.strip():
                out.append({"id": "", "name": p.strip()})
        elif isinstance(p, dict):
            nm = str(p.get("name") or "").strip()
            pid = str(p.get("id") or "").strip()
            if nm or pid:
                out.append({"id": pid, "name": nm or pid})
    return out


def keyword_short(names):
    """Single short label from product names (fallback when the
    catalog has no row for the ID). Multi-brand -> KOMBO."""
    t = " | " + " | ".join(names).upper() + " | "
    brands = 0
    if "HERCOFFEE" in t:
        brands += 1
    if "HIMCOCO" in t:
        brands += 1
    if "HAPPY HOUR" in t:
        brands += 1
    if "TARIX" in t:
        brands += 1
    if "HIM COFFEE" in t or "HIMCOFFEE" in t:
        brands += 1
    if brands >= 2:
        return "KOMBO"
    if "HERCOFFEE" in t:
        return "HERCoffee"
    if "HIMCOCO" in t:
        return "HIMCoco Max"
    if "HAPPY HOUR" in t:
        return "HAPPY HOUR"
    if "TARIX" in t:
        return "TARIX"
    if "HIM COFFEE" in t or "HIMCOFFEE" in t:
        return "HIMCoffee"
    f = (names[0] if names else "").strip()
    return f[:40] if f else ""


_catalog_cache = None


def load_catalog_map():
    """Live catalog id -> name (Neon, non-archived). Fail-open {}."""
    global _catalog_cache
    if _catalog_cache is not None:
        return _catalog_cache
    m = {}
    try:
        import psycopg  # optional; falls back to keywords
        sec = load_all_secrets()
        url = str(sec.get("NEON_URL_PROD", "") or "")
        if url:
            con = psycopg.connect(url, connect_timeout=10)
            try:
                with con.cursor() as cur:
                    cur.execute("SELECT product_id, name FROM creative.catalog_products"
                                " WHERE archived IS NOT TRUE")
                    for pid, nm in cur.fetchall():
                        m[str(pid)] = str(nm or "")
            finally:
                con.close()
    except Exception as e:
        print("WARN catalog map failed (%s) - keyword fallback" % str(e)[:120])
    _catalog_cache = m
    return m


def catalog_short(catalog_name, product_name=""):
    """Catalog SKU name -> pill label; unknown name -> keyword fallback."""
    t = " " + str(catalog_name or "").upper().replace("SKU", " ") + " "
    if "HERCOFFEE" in t:
        return "HERCoffee"
    if "HIMCOCO" in t:
        return "HIMCoco Max"
    if "HAPPY HOUR" in t:
        return "HAPPY HOUR"
    if "TARIX" in t:
        return "TARIX"
    if "KOMBO" in t or "COMBO" in t:
        return "KOMBO"
    if "HIMCOFFEE" in t or "HIM COFFEE" in t:
        return "HIMCoffee"
    return keyword_short([product_name])


def label_entries(entries):
    """Attach exact catalog labels (by product ID) to entries in place."""
    cmap = load_catalog_map()
    for e in entries:
        cname = cmap.get(e.get("id", ""), "")
        e["label"] = catalog_short(cname, e.get("name", "")) if cname else keyword_short([e.get("name", "")])
    return entries


def fetch_video_products_raw(video_id, creds, date_ge, date_lt):
    """Raw per-video products/performance payload (shape probe)."""
    return shop_get(
        PERF_PATH.replace("/performance", "") + "/" + urllib.parse.quote(str(video_id), safe=""),
        {"start_date_ge": date_ge, "end_date_lt": date_lt}, creds)


def sweep_days(username, creds, start_iso, end_iso, pages_per_day=15, sleep_s=0.15):
    """Listing sweep over [start_iso, end_iso): username-filtered rows merged.

    username=None collects every username (ALL mode); otherwise only that
    user. Returns (merged_by_id, days_ok, days_fail, pages, errs). No view
    floor: even zero-view rows carry products[] and answer the Beg question.
    """
    want = norm_user(username) if username else None
    seen = {}
    days_ok, days_fail, pages = 0, 0, 0
    d = datetime.date.fromisoformat(start_iso)
    end = datetime.date.fromisoformat(end_iso)
    while d < end:
        day, nxt = d.isoformat(), (d + datetime.timedelta(days=1)).isoformat()
        try:
            page_token = ""
            for _ in range(pages_per_day):
                qp = {"start_date_ge": day, "end_date_lt": nxt,
                      "sort_field": "views", "page_size": "100"}
                if page_token:
                    qp["page_token"] = page_token
                data = shop_get(PERF_PATH, qp, creds)
                lst = data.get("video_list") or data.get("videos") or []
                pages += 1
                for r in lst:
                    if want is not None and norm_user(r.get("username")) != want:
                        continue
                    vid = str(r.get("video_id", r.get("id", "")) or "")
                    if not vid:
                        continue
                    entries = label_entries(parse_product_entries(r))
                    prev = seen.get(vid)
                    if prev is None:
                        seen[vid] = {
                            "video_id": vid,
                            "username": str(r.get("username") or "").strip(),
                            "caption": (str(r.get("title") or "").strip()[:200] or None),
                            "posted": str(r.get("video_post_time") or r.get("post_time") or ""),
                            "products": entries,
                            "views": r.get("views"),
                            "gmv": r.get("gmv"),
                        }
                    elif not prev.get("products") and entries:
                        prev["products"] = entries
                page_token = str(data.get("next_page_token") or data.get("page_token") or "")
                if not page_token:
                    break
                time.sleep(sleep_s)
            days_ok += 1
        except Exception as e:
            days_fail += 1
            seen.setdefault("__errors__", []).append("%s: %s" % (day, e))
        d += datetime.timedelta(days=1)
    errs = seen.pop("__errors__", [])
    return seen, days_ok, days_fail, pages, errs


def load_beg_cache(username):
    safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in norm_user(username))
    fp = os.path.join(CACHE_DIR, safe + ".json")
    try:
        with open(fp, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def save_beg_cache(username, start_iso, end_iso, videos):
    os.makedirs(CACHE_DIR, exist_ok=True)
    safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in norm_user(username))
    payload = {"username": norm_user(username),
               "range": {"start": start_iso, "end": end_iso},
               "checked_at": datetime.datetime.now(tz=MYT).isoformat(timespec="seconds"),
               "videos": videos}
    fp = os.path.join(CACHE_DIR, safe + ".json")
    with open(fp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return fp


def merge_cache_rows(username, new_rows, start_iso, end_iso):
    """Merge fresh sweep rows into the stored cache (never drops rows).

    Returns (rows, added, updated, range_start, range_end).
    """
    by_id = {}
    prev_payload = load_beg_cache(username)
    if isinstance(prev_payload, dict):
        for r in prev_payload.get("videos") or []:
            if r.get("video_id"):
                by_id[r["video_id"]] = r
    added, updated = 0, 0
    for r in new_rows:
        old = by_id.get(r["video_id"])
        if old is None:
            by_id[r["video_id"]] = r
            added += 1
        else:
            for k in ("username", "caption", "posted", "views", "gmv"):
                if r.get(k) is not None:
                    old[k] = r[k]
            if r.get("products"):
                if not old.get("products"):
                    updated += 1
                old["products"] = r["products"]
    rows = sorted(by_id.values(), key=lambda r: str(r.get("posted") or ""), reverse=True)
    rng_s, rng_e = start_iso, end_iso
    if isinstance(prev_payload, dict) and isinstance(prev_payload.get("range"), dict):
        if prev_payload["range"].get("start"):
            rng_s = min(rng_s, str(prev_payload["range"]["start"]))
        if prev_payload["range"].get("end"):
            rng_e = max(rng_e, str(prev_payload["range"]["end"]))
    save_beg_cache(username, rng_s, rng_e, rows)
    return rows, added, updated, rng_s, rng_e


def managed_usernames():
    """Usernames from the authoritative accounts.json (lower-cased)."""
    acc_path = os.path.abspath(os.path.join(
        HERE, "..", "..", "tiktok-creative-analysis", "data", "accounts.json"))
    try:
        with open(acc_path, encoding="utf-8") as f:
            accs = json.load(f)
    except (OSError, ValueError):
        return set()
    return set(norm_user(a.get("username", "")) for a in accs if a.get("username")) - {""}


def main_all(a):
    """One sweep, one cache per managed account. Bounded by --days/--pages."""
    try:
        creds, src = resolve_creds()
    except RuntimeError as e:
        print("FATAL %s" % e)
        return 2
    print("creds ok via %s (key len=%d cipher len=%d token len=%d)" % (
        src, len(creds[0]), len(creds[3]), len(creds[2])))
    managed = managed_usernames()
    if not managed:
        print("FATAL accounts.json unreadable - cannot map usernames")
        return 2
    today = datetime.datetime.now(tz=MYT).date()
    if a.start and a.end:
        start_d = datetime.date.fromisoformat(a.start)
        end_d = datetime.date.fromisoformat(a.end)
    else:
        end_d = today - datetime.timedelta(days=1)
        start_d = end_d - datetime.timedelta(days=a.days - 1)
    print("ALL range %s..%s (%d managed account(s))" % (start_d, end_d, len(managed)))
    end_excl = (end_d + datetime.timedelta(days=1)).isoformat()
    seen, okd, faild, pages, errs = sweep_days(
        None, creds, start_d.isoformat(), end_excl, pages_per_day=a.pages)
    by_user = {}
    for _vid, r in seen.items():
        by_user.setdefault(norm_user(r.get("username")), []).append(r)
    print("sweep: %d videos from %d username(s), days_ok=%d fail=%d pages=%d" % (
        len(seen), len(by_user), okd, faild, pages))
    hits = 0
    for u in sorted(managed):
        rows = by_user.get(u, [])
        if not rows:
            continue
        merged, added, updated, rng_s, rng_e = merge_cache_rows(
            u, rows, start_d.isoformat(), end_d.isoformat())
        with_beg = sum(1 for r in merged if r.get("products"))
        labs = sorted(set(
            (p.get("label") or "") for r in merged for p in (r.get("products") or [])
            if isinstance(p, dict) and p.get("label")))
        print("PASS @%s: total=%d withBeg=%d (+%d ~%d) [%s] range %s..%s" % (
            u, len(merged), with_beg, added, updated, "+".join(labs) or "-", rng_s, rng_e))
        hits += 1
    missing = sorted(managed - set(by_user))
    if missing:
        print("MISS %d managed username(s) with no Shop rows in window: %s" % (
            len(missing), ", ".join("@" + u for u in missing)))
    for e in errs[:5]:
        print("ERR %s" % e)
    return 1 if (faild or not hits) else 0


def resolve_creds():
    """(creds, src): Analytics app keys + token/cipher, Neon row first."""
    sec = load_all_secrets()
    app_key = str(sec.get("SHOP_ANALYTICS_APP_KEY", "") or "").strip().strip("'\"")
    app_secret = str(sec.get("SHOP_ANALYTICS_APP_SECRET", "") or "").strip().strip("'\"")
    access_token = str(sec.get("TIKTOK_SHOP1_ANALYTICS_ACCESS_TOKEN", "") or "").strip().strip("'\"")
    shop_cipher = str(sec.get("TIKTOK_SHOP1_ANALYTICS_SHOP_CIPHER", "") or "").strip().strip("'\"")
    src = "local"
    neon_url = str(sec.get("NEON_URL_PROD", "") or "")
    if neon_url:
        try:
            row = neon_analytics_tokens(neon_url)
            if row and row[0] and row[2]:
                access_token, shop_cipher = str(row[0]), str(row[2])
                src = "neon"
        except Exception as e:
            print("WARN neon read failed (%s) - local fallback" % str(e)[:120])
    missing = [k for k, v in (("SHOP_ANALYTICS_APP_KEY", app_key),
                              ("SHOP_ANALYTICS_APP_SECRET", app_secret),
                              ("access_token", access_token),
                              ("shop_cipher", shop_cipher)) if not v]
    if missing:
        raise RuntimeError("missing creds: %s" % ", ".join(missing))
    return (app_key, app_secret, access_token, shop_cipher), src


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--username", required=True, help="TikTok username, e.g. dr.samhan, or ALL for every accounts.json account")
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--start", default="")
    ap.add_argument("--end", default="")
    ap.add_argument("--pages", type=int, default=10, help="max pages per day (probe cap)")
    ap.add_argument("--probe-video", default="", help="debug: dump raw per-video products payload for one video ID and exit")
    a = ap.parse_args()
    want = norm_user(a.username)
    if want == "all":
        return main_all(a)

    try:
        creds, src = resolve_creds()
    except RuntimeError as e:
        print("FATAL %s" % e)
        return 2
    print("creds ok via %s (key len=%d cipher len=%d token len=%d)" % (
        src, len(creds[0]), len(creds[3]), len(creds[2])))
    if a.probe_video:
        vid = a.probe_video.strip()
        today = datetime.datetime.now(tz=MYT).date()
        end_d = today.isoformat()
        start_d = (today - datetime.timedelta(days=7)).isoformat()
        try:
            raw = fetch_video_products_raw(vid, creds, start_d, end_d)
        except Exception as e:
            print("PROBE-VIDEO products FAIL %s: %s" % (vid, e))
            try:
                raw2 = shop_get(
                    PERF_PATH.replace("/performance", "") + "/" + urllib.parse.quote(str(vid), safe=""),
                    {"start_date_ge": start_d, "end_date_lt": end_d}, creds)
                print("PROBE-VIDEO video-performance OK keys=%s" % sorted(raw2.keys() if isinstance(raw2, dict) else []))
            except Exception as e2:
                print("PROBE-VIDEO video FAIL %s: %s" % (vid, e2))
            return 1
        print("PROBE-VIDEO %s range %s..%s" % (vid, start_d, end_d))
        if isinstance(raw, dict):
            print("top keys: %s" % sorted(raw.keys()))
        arr = (raw.get("products") if isinstance(raw, dict) else None)
        if isinstance(arr, list):
            print("products rows: %d" % len(arr))
            for p in arr[:5]:
                if isinstance(p, dict):
                    print("  keys=%s" % sorted(p.keys()))
                    print("  sample=%s" % json.dumps(p, ensure_ascii=False)[:300])
                else:
                    print("  %r" % p)
        else:
            print("sample=%s" % json.dumps(raw, ensure_ascii=False)[:500])
        return 0

    if want == "all":
        return main_all(a)

    today = datetime.datetime.now(tz=MYT).date()
    if a.start and a.end:
        start_d = datetime.date.fromisoformat(a.start)
        end_d = datetime.date.fromisoformat(a.end)
    else:
        end_d = today - datetime.timedelta(days=1)
        start_d = end_d - datetime.timedelta(days=a.days - 1)
    print("range %s..%s, filter @%s" % (start_d, end_d, want))

    seen, okd, faild, pages_total, errs = sweep_days(
        want, creds, start_d.isoformat(), end_d.isoformat(), pages_per_day=a.pages)
    fail_days = errs
    rows, _added, _updated, _rng_s, _rng_e = merge_cache_rows(
        want, list(seen.values()), start_d.isoformat(), end_d.isoformat())
    with_beg = [r for r in rows if r.get("products")]
    print("RESULT @%s: %d video-days, %d with beg kuning, %d without (%d pages%s)" % (
        want, len(rows), len(with_beg), len(rows) - len(with_beg), pages_total,
        (" FAIL " + "; ".join(fail_days)) if fail_days else ""))

    def _labels(prods):
        out = []
        for p in prods or []:
            if isinstance(p, dict):
                lab = p.get("label") or ""
                if lab and lab not in out:
                    out.append(lab)
            elif str(p).strip() and str(p).strip() not in out:
                out.append(keyword_short([str(p)]))
        return out

    for r in rows[:30]:
        labs = _labels(r.get("products"))
        flag = "+".join(labs) if labs else "---"
        cap = (r.get("caption") or "")[:70]
        print("%s %s | %s | %s" % (flag, r["video_id"], r.get("posted") or "?", cap))

    # cache for the dashboard (no secrets inside)
    try:
        fp = save_beg_cache(want, start_iso, end_iso, rows)
        print("cache wrote %s (%d rows)" % (os.path.basename(fp), len(rows)))
    except OSError as e:
        print("WARN cache write failed: %s" % e)
    return 1 if fail_days else 0


if __name__ == "__main__":
    sys.exit(main())
