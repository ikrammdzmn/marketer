import json, os
here = os.path.dirname(os.path.abspath(__file__))
s = json.load(open(os.path.join(here, ".local_secrets.json")))
import psycopg
c = psycopg.connect(s["NEON_URL_PROD"], connect_timeout=10)
q = c.execute(
    "SELECT q.queue_id, q.video_id, q.creator_handle, q.seller_center_url, q.period_start::text, q.period_end::text, q.metrics, q.caption, q.posted_at::text, q.duration_s, q.products "
    "FROM creative.analysis_queue q WHERE q.batch_id = '2026-12-10_30d_top5' ORDER BY q.rank"
).fetchall()
out = []
for row in q:
    cols = ["queue_id","video_id","creator_handle","seller_center_url","period_start","period_end","metrics","caption","posted_at","duration_s","products"]
    out.append(dict(zip(cols, row)))
print(json.dumps(out, default=str, ensure_ascii=False))
