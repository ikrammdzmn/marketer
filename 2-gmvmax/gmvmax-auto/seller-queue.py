"""Seller creative-analysis queue writer (Phase 1: top-5 GMV, 30d).

Builds creative.analysis_queue rows for the Codex scheduled task:
- one batch per run (batch_id = <period_end>_30d_top5 by default)
- top N videos by SUM(gmv) over the last --days closed days, gmv > 0
- metrics JSON follows the ChatGPT contract (finish_rate_pct / used_in_ads
  NULL when unavailable — Seller Center fills those in)
- batch_ready set only after all rows commit (Codex waits on this marker)

Usage:
  python seller-queue.py --days 30 --limit 5            # manual on demand
  python seller-queue.py --days 30 --limit 5 --dry-run  # reads only, no writes
  python seller-queue.py --db dev --days 30 --limit 5

Called automatically at the end of seller-backfill.py (best-effort, guarded).
Exit codes: 0 ok (incl. empty range), 1 db/query failed, 2 fatal connect.
Secrets: env first, then gitignored .local_secrets.json (lengths-only in logs).
"""

import argparse
import datetime
import json
import logging
import os
import sys
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LOG_FILE = os.path.join(HERE, "seller-queue.log")
MYT = datetime.timezone(datetime.timedelta(hours=8))
DEFAULT_DAYS = 30
DEFAULT_LIMIT = 5


def log_setup():
    lg = logging.getLogger("queue")
    lg.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s", "%Y-%m-%d %H:%M:%S")
    fh = logging.FileHandler(LOG_FILE, encoding="utf-8")
    fh.setFormatter(fmt)
    sh = logging.StreamHandler(sys.stdout)
    sh.setFormatter(fmt)
    lg.handlers = [fh, sh]
    return lg


LOG = log_setup()


def load_secret(key, default=""):
    v = os.environ.get(key, "")
    if v:
        return v
    try:
        with open(os.path.join(HERE, ".local_secrets.json"), encoding="utf-8") as f:
            return json.load(f).get(key, default) or default
    except (OSError, ValueError):
        return default


def db_connect(db):
    import psycopg

    url = load_secret("NEON_URL_PROD" if db == "prod" else "NEON_URL_DEV")
    if not url:
        raise RuntimeError(f"missing {'NEON_URL_PROD' if db == 'prod' else 'NEON_URL_DEV'}")
    return psycopg.connect(url, connect_timeout=10)


def send_tg(text):
    token = load_secret("TELEGRAM_BOT_TOKEN")
    chat = load_secret("TELEGRAM_CHAT_ID")
    thread = load_secret("TELEGRAM_THREAD_ID")
    if not token or not chat:
        LOG.warning("telegram skipped (no BOT_TOKEN/CHAT_ID)")
        return
    try:
        payload = {"chat_id": chat, "text": text}
        if thread:
            payload["message_thread_id"] = thread
        req = urllib.request.Request(
            f"https://api.telegram.org/bot{token}/sendMessage",
            data=urllib.parse.urlencode(payload).encode(),
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        urllib.request.urlopen(req, timeout=20).read()
    except Exception as e:
        LOG.warning("telegram failed: %s", e)


def top_videos(con, start_d, end_d, limit):
    """Top-N by GMV over the window. used_in_ads via daily_rows existence."""
    with con.cursor() as cur:
        try:
            ads_join = """LEFT JOIN (
              SELECT DISTINCT item_id FROM creative.daily_rows
              WHERE date >= %s::text AND date <= %s::text
            ) g ON g.item_id = o.video_id"""
            ads_params = [start_d.isoformat(), end_d.isoformat()]
            has_ads = True
        except Exception:
            has_ads = False
        if has_ads:
            cur.execute(
                f"""SELECT o.video_id,
                  MAX(m.username) AS username,
                  MAX(m.caption) AS caption,
                  MAX(m.posted_api) AS posted_api,
                  MAX(m.posted_from_id) AS posted_from_id,
                  MAX(m.duration_s) AS duration_s,
                  MAX(m.products) AS products,
                  SUM(o.views)::bigint AS views,
                  SUM(COALESCE(o.gmv,0)) AS gmv,
                  SUM(COALESCE(o.sku_orders,0))::bigint AS orders,
                  SUM(o.imp)::bigint AS imp,
                  SUM(o.clicks)::bigint AS clicks,
                  COUNT(*)::int AS days,
                  BOOL_OR(g.item_id IS NOT NULL) AS used_in_ads
                FROM creative.video_day_organic o
                LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
                {ads_join}
                WHERE o.date >= %s::date AND o.date <= %s::date
                GROUP BY o.video_id
                HAVING SUM(COALESCE(o.gmv,0)) > 0
                ORDER BY SUM(COALESCE(o.gmv,0)) DESC
                LIMIT %s""",
                ads_params + [start_d.isoformat(), end_d.isoformat(), limit],
            )
        else:
            cur.execute(
                """SELECT o.video_id,
                  MAX(m.username) AS username,
                  MAX(m.caption) AS caption,
                  MAX(m.posted_api) AS posted_api,
                  MAX(m.posted_from_id) AS posted_from_id,
                  MAX(m.duration_s) AS duration_s,
                  MAX(m.products) AS products,
                  SUM(o.views)::bigint AS views,
                  SUM(COALESCE(o.gmv,0)) AS gmv,
                  SUM(COALESCE(o.sku_orders,0))::bigint AS orders,
                  SUM(o.imp)::bigint AS imp,
                  SUM(o.clicks)::bigint AS clicks,
                  COUNT(*)::int AS days,
                  NULL::boolean AS used_in_ads
                FROM creative.video_day_organic o
                LEFT JOIN creative.video_meta m ON m.video_id = o.video_id
                WHERE o.date >= %s::date AND o.date <= %s::date
                GROUP BY o.video_id
                HAVING SUM(COALESCE(o.gmv,0)) > 0
                ORDER BY SUM(COALESCE(o.gmv,0)) DESC
                LIMIT %s""",
                [start_d.isoformat(), end_d.isoformat(), limit],
            )
        cols = [d[0] for d in cur.description]
        return [dict(zip(cols, r)) for r in cur.fetchall()]


def build_queue(con, rows, batch_id, start_d, end_d, dry_run=False):
    """Upsert queue rows; set batch_ready only after all commit. Returns ids."""
    if dry_run or not rows:
        return []
    ids = []
    with con.cursor() as cur:
        for i, r in enumerate(rows, start=1):
            vid = str(r["video_id"])
            qid = f"{batch_id}#r{i:02d}:{vid}"
            handle = (r.get("username") or "").strip().lstrip("@") or "_"
            sc_url = f"https://www.tiktok.com/@{handle}/video/{vid}"
            posted = r.get("posted_api") or r.get("posted_from_id")
            metrics = {
                "attributed_gmv": float(r.get("gmv") or 0),
                "currency": "MYR",
                "sku_orders": int(r.get("orders") or 0),
                "views": int(r.get("views") or 0),
                "product_clicks": int(r["clicks"]) if r.get("clicks") is not None else None,
                "product_impressions": int(r["imp"]) if r.get("imp") is not None else None,
                "finish_rate_pct": None,
                "used_in_ads": r.get("used_in_ads"),
            }
            cur.execute(
                """INSERT INTO creative.analysis_queue
                  (queue_id, batch_id, rank, shop_id, creator_handle, video_id,
                   seller_center_url, period_start, period_end, timezone,
                   metrics, metrics_source, synced_at,
                   caption, posted_at, duration_s, products, status, batch_ready)
                VALUES (%s,%s,%s,'1',%s,%s,%s,%s::date,%s::date,'Asia/Kuala_Lumpur',
                   %s::jsonb,'neon:creative.video_day_organic 30d',NOW(),
                   %s,%s,%s,%s,'pending',false)
                ON CONFLICT (queue_id) DO UPDATE SET
                  metrics = EXCLUDED.metrics,
                  synced_at = NOW(),
                  caption = COALESCE(EXCLUDED.caption, creative.analysis_queue.caption),
                  posted_at = COALESCE(EXCLUDED.posted_at, creative.analysis_queue.posted_at),
                  duration_s = COALESCE(EXCLUDED.duration_s, creative.analysis_queue.duration_s),
                  products = COALESCE(EXCLUDED.products, creative.analysis_queue.products),
                  batch_ready = false""",
                [qid, batch_id, i, (r.get("username") or None), vid, sc_url,
                 start_d.isoformat(), end_d.isoformat(), json.dumps(metrics),
                 r.get("caption"), posted, r.get("duration_s"), r.get("products")],
            )
            ids.append(qid)
    con.commit()
    with con.cursor() as cur:
        cur.execute(
            "UPDATE creative.analysis_queue SET batch_ready = true WHERE batch_id = %s",
            [batch_id],
        )
    con.commit()
    return ids


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=DEFAULT_DAYS)
    ap.add_argument("--limit", type=int, default=DEFAULT_LIMIT)
    ap.add_argument("--start", default="")
    ap.add_argument("--end", default="")
    ap.add_argument("--db", choices=["prod", "dev"], default="prod")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-notify", action="store_true")
    ap.add_argument("--batch-id", default="")
    a = ap.parse_args()

    try:
        con = db_connect(a.db)
    except Exception as e:
        LOG.error("FATAL db connect: %s", e)
        if not a.no_notify:
            send_tg(f"🚨 seller-queue: DB connect failed ({a.db}): {e}")
        return 2
    # C: period_end follows actual data, not the calendar. Shop organic lags
    # ~2d, so today-1 is usually empty — MAX(date) keeps the batch honest.
    if a.start and a.end:
        start_d = datetime.date.fromisoformat(a.start)
        end_d = datetime.date.fromisoformat(a.end)
    else:
        try:
            with con.cursor() as cur:
                cur.execute("SELECT MAX(date) FROM creative.video_day_organic")
                maxd = cur.fetchone()[0]
        except Exception as e:
            LOG.warning("MAX(date) probe failed (%s) — falling back to yesterday", e)
            try:
                con.rollback()
            except Exception:
                pass
            maxd = None
        today = datetime.datetime.now(tz=MYT).date()
        end_d = maxd or (today - datetime.timedelta(days=1))
        start_d = end_d - datetime.timedelta(days=a.days - 1)
    batch_id = a.batch_id or f"{end_d.isoformat()}_{a.days}d_top{a.limit}"

    LOG.info("queue start db=%s range=%s..%s limit=%d batch=%s dry_run=%s",
             a.db, start_d, end_d, a.limit, batch_id, a.dry_run)
    try:
        rows = top_videos(con, start_d, end_d, a.limit)
    except Exception as e:
        LOG.error("FAIL query: %s", e)
        try:
            con.rollback()
        except Exception:
            pass
        try:
            con.close()
        except Exception:
            pass
        return 1
    if not rows:
        LOG.warning("queue: no GMV videos in range %s..%s — nothing queued", start_d, end_d)
        try:
            con.close()
        except Exception:
            pass
        return 0
    for i, r in enumerate(rows, start=1):
        LOG.info("rank %d video=%s user=%s gmv=%.2f orders=%s views=%s",
                 i, r["video_id"], r.get("username"),
                 float(r.get("gmv") or 0), r.get("orders"), r.get("views"))
    if a.dry_run:
        LOG.info("DRY batch=%s rows=%d (no writes)", batch_id, len(rows))
        try:
            con.close()
        except Exception:
            pass
        return 0
    try:
        ids = build_queue(con, rows, batch_id, start_d, end_d)
    except Exception as e:
        LOG.error("FAIL upsert: %s", e)
        try:
            con.rollback()
        except Exception:
            pass
        try:
            con.close()
        except Exception:
            pass
        if not a.no_notify:
            send_tg(f"🚨 seller-queue: upsert failed ({batch_id}): {e}")
        return 1
    LOG.info("queue batch=%s rows=%d ready=true", batch_id, len(ids))
    if not a.no_notify:
        top = rows[0]
        send_tg(f"✅ seller-queue: batch {batch_id} — {len(ids)} videos, "
                f"top {top['video_id']} RM{float(top.get('gmv') or 0):,.2f}")
    try:
        con.close()
    except Exception:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
