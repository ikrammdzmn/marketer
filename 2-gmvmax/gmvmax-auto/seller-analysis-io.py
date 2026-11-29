"""Codex runner IO for creative-analysis (direct Neon, local only).

Read:  python seller-analysis-io.py --read [--batch BATCH_ID] [--db prod]
Save:  python seller-analysis-io.py --save RESULT_JSON [--db prod]
Tidy:  python seller-analysis-io.py --supersede-older [--db prod]

--read prints the NEWEST batch_ready batch that still has pending/partial/
blocked items (default), as JSON:
{batch_id, period_start, period_end, items: [queue rows with metrics/hints]}.
Pass --batch to pin a specific batch.

--save upserts one creative.analysis_results row keyed by queue_id and marks
the queue row complete/partial/blocked. RESULT_JSON shape:
{"queue_id": "...", "status": "complete|partial|blocked",
 "metrics": {...}, "segments": [...], "analysis": {...}, "limitations": "..."}.

--supersede-older marks every ready batch EXCEPT the newest as 'superseded'
(unfinished items only) so stale batches stop surfacing. Idempotent.

Secrets: env first, then .local_secrets.json (lengths-only in logs).
"""

import argparse
import datetime
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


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


def read_batch(con, batch_id):
    with con.cursor() as cur:
        if not batch_id:
            cur.execute(
                """SELECT batch_id FROM creative.analysis_queue
                   WHERE batch_ready = true AND status IN ('pending','partial','blocked')
                   GROUP BY batch_id ORDER BY MAX(created_at) DESC LIMIT 1"""
            )
            row = cur.fetchone()
            if not row:
                return None
            batch_id = row[0]
        cur.execute(
            """SELECT queue_id, batch_id, rank, shop_id, creator_handle, video_id,
                      seller_center_url, period_start::text, period_end::text,
                      timezone, metrics, metrics_source, synced_at::text,
                      caption, posted_at::text, duration_s, products, status
               FROM creative.analysis_queue
               WHERE batch_id = %s AND status IN ('pending','partial','blocked')
               ORDER BY rank""",
            [batch_id],
        )
        cols = [d[0] for d in cur.description]
        items = [dict(zip(cols, r)) for r in cur.fetchall()]
    if not items:
        return {"batch_id": batch_id, "items": []}
    return {"batch_id": batch_id,
            "period_start": items[0]["period_start"],
            "period_end": items[0]["period_end"],
            "items": items}


def save_result(con, res):
    qid = res.get("queue_id", "")
    status = res.get("status", "complete")
    if not qid or status not in ("complete", "partial", "blocked"):
        raise ValueError("need queue_id + status complete|partial|blocked")
    with con.cursor() as cur:
        cur.execute("SELECT video_id FROM creative.analysis_queue WHERE queue_id = %s", [qid])
        row = cur.fetchone()
        if not row:
            raise ValueError(f"unknown queue_id {qid}")
        cur.execute(
            """INSERT INTO creative.analysis_results
                 (queue_id, video_id, status, metrics, segments, analysis, limitations, updated_at)
               VALUES (%s,%s,%s,%s::jsonb,%s::jsonb,%s::jsonb,%s,NOW())
               ON CONFLICT (queue_id) DO UPDATE SET
                 status = EXCLUDED.status, metrics = EXCLUDED.metrics,
                 segments = EXCLUDED.segments, analysis = EXCLUDED.analysis,
                 limitations = EXCLUDED.limitations, updated_at = NOW()""",
            [qid, row[0], status,
             json.dumps(res.get("metrics") or {}),
             json.dumps(res.get("segments") or []),
             json.dumps(res.get("analysis") or {}),
             res.get("limitations")],
        )
        cur.execute(
            "UPDATE creative.analysis_queue SET status = %s WHERE queue_id = %s",
            [status, qid],
        )
    con.commit()
    return qid


def supersede_older(con):
    """Mark all but the newest ready batch 'superseded' (unfinished items).

    Newest-first: the Codex task analyses the freshest batch; older pending
    batches would otherwise resurface forever. 'superseded' rows stay out of
    --read (which only returns pending/partial/blocked). Idempotent.
    """
    with con.cursor() as cur:
        cur.execute(
            """SELECT batch_id FROM creative.analysis_queue
               WHERE batch_ready = true AND status IN ('pending','partial','blocked')
               GROUP BY batch_id ORDER BY MAX(created_at) DESC LIMIT 1"""
        )
        row = cur.fetchone()
        if not row:
            return {"newest": None, "superseded": 0}
        newest = row[0]
        cur.execute(
            """UPDATE creative.analysis_queue SET status = 'superseded'
               WHERE batch_ready = true AND status IN ('pending','partial','blocked')
               AND batch_id <> %s""",
            [newest],
        )
        n = cur.rowcount
    con.commit()
    return {"newest": newest, "superseded": n}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", choices=["prod", "dev"], default="prod")
    ap.add_argument("--read", action="store_true")
    ap.add_argument("--batch", default="")
    ap.add_argument("--save", default="")
    ap.add_argument("--supersede-older", action="store_true")
    a = ap.parse_args()
    ops = sum([bool(a.read), bool(a.save), bool(a.supersede_older)])
    if ops != 1:
        print("need exactly one of --read / --save FILE / --supersede-older",
              file=sys.stderr)
        return 2
    try:
        con = db_connect(a.db)
    except Exception as e:
        print(f"db connect failed: {e}", file=sys.stderr)
        return 2
    try:
        if a.supersede_older:
            print(json.dumps(supersede_older(con)))
            return 0
        if a.read:
            out = read_batch(con, a.batch or "")
            if out is None:
                print(json.dumps({"items": [], "note": "no ready batch with pending items"}))
                return 0
            print(json.dumps(out, ensure_ascii=False, default=str))
            return 0
        with open(a.save, encoding="utf-8") as f:
            res = json.load(f)
        qid = save_result(con, res)
        print(json.dumps({"saved": qid, "status": res.get("status")}))
        return 0
    except Exception as e:
        try:
            con.rollback()
        except Exception:
            pass
        print(f"failed: {e}", file=sys.stderr)
        return 1
    finally:
        try:
            con.close()
        except Exception:
            pass


if __name__ == "__main__":
    sys.exit(main())
