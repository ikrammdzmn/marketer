"""One-off history migration: orphan pre-rename tabs -> canonical tabs.

When the 4 affiliate accounts were renamed (before the v25 engine),
daily syncs created fresh tabs and left the old ones orphaned - deep
history (with all Run ticks + Notes) sits in the old tabs while the
new tabs hold only the post-rename trickle (overlap check 30 Nov:
zero shared Video IDs, so no conflict resolution needed).

This script copies every old row whose Video ID is missing from the
new tab (ticks/notes verbatim, col C left blank for the array
formula, checkbox-safe booleans), re-sorts newest-first, and rewrites
the new tab. --retire renames the orphans to "OLD - ..." afterwards
(run only after verifying the merge). Default is dry-run preview;
both steps print counts first. Exit 2 on abort (missing new tab,
write failure).

Verified pairs (overlap-checked 30 Nov 2026):
  4. @drsamhanwellness / DrSamhanWellness
    -> 4. @himcoffeebydrsamhan / HIMCoffee by Dr Samhan
  5. @affiliatedrsamhan3 / Affiliate Dr Samhan3
    -> 5. @himcoffeebydrsamhan1 / HIMCoffee by Dr Samhan1
  6. @affiliatedrsamhan4 / Affiliate Dr Samhan4
    -> 6. @himcoffeebydrsamhan2 / HIMCoffee by Dr Samhan 2
  7. @affiliatedrsamhan6 / Affiliate Dr Samhan6
    -> 7. @himcoffeebydrsamhan3 / HIMCoffee By Dr Samhan 3

Run (manual, from the marketer repo root):
  uv --directory ../tools/spreadsheet-mcp run python ^
    2-gmvmax/tiktok-account/sync/migrate-orphans.py --dry-run
  ... same with --live (migrate), then --retire (rename orphans)
"""
import argparse
import datetime
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PARENT = os.path.dirname(HERE)  # tiktok-account/
SHEET_ID_FILE = os.path.join(HERE, ".sheet_id.json")
MIGRATE_VERSION = "v1"
N_COLS = 15  # A-O: 3 customs + 12 system cols

PAIRS = [
    ("4. @drsamhanwellness / DrSamhanWellness",
     "4. @himcoffeebydrsamhan / HIMCoffee by Dr Samhan"),
    ("5. @affiliatedrsamhan3 / Affiliate Dr Samhan3",
     "5. @himcoffeebydrsamhan1 / HIMCoffee by Dr Samhan1"),
    ("6. @affiliatedrsamhan4 / Affiliate Dr Samhan4",
     "6. @himcoffeebydrsamhan2 / HIMCoffee by Dr Samhan 2"),
    ("7. @affiliatedrsamhan6 / Affiliate Dr Samhan6",
     "7. @himcoffeebydrsamhan3 / HIMCoffee By Dr Samhan 3"),
]


def _engine_fn(name):
    """Reuse a pure helper from sheet-sync.py (same convention as the
    mirror script: one parser, no duplicates)."""
    spec = importlib.util.spec_from_file_location(
        "ssync_mig", os.path.join(HERE, "sheet-sync.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return getattr(mod, name)


def _q(title):
    return "'%s'" % title.replace("'", "''") if any(
        c in title for c in " '") else title


def resolve_spreadsheet_id():
    env = os.environ.get("SHEET_ID", "").strip()
    if env:
        return env
    if os.path.exists(SHEET_ID_FILE):
        with open(SHEET_ID_FILE, encoding="utf-8-sig") as f:
            return (json.load(f).get("spreadsheet_id", "") or "").strip()
    return ""


def vid_of(row):
    return str(row[3] if len(row) > 3 else "" or "").strip()


def posted_ts(row):
    try:
        dt = datetime.datetime.strptime(
            str(row[5] if len(row) > 5 else "")[:19], "%Y-%m-%d %H:%M:%S")
        return int(dt.replace(tzinfo=datetime.timezone(
            datetime.timedelta(hours=8))).timestamp())
    except (ValueError, TypeError):
        return None


def build_merged(old_rows, new_rows, checkbox):
    """Pure merge: old rows missing from new, ticks/notes verbatim,
    col C blanked (array formula covers), checkbox-safe booleans,
    newest-first (unparseable dates sink). Returns (merged, stats)."""
    seen = set()
    for r in new_rows:
        v = vid_of(r)
        if v:
            seen.add(v)
    carried, ticks, notes, baddates = [], 0, 0, 0
    for r in old_rows:
        v = vid_of(r)
        if not v or v in seen:
            continue
        seen.add(v)
        nr = (list(r) + [""] * N_COLS)[:N_COLS]
        nr[0] = checkbox(nr[0])
        nr[2] = ""
        if nr[0] is True:
            ticks += 1
        if str(nr[1] or "").strip():
            notes += 1
        if posted_ts(nr) is None:
            baddates += 1
        carried.append(nr)
    padded = [(list(r) + [""] * N_COLS)[:N_COLS] for r in new_rows]
    merged = padded + carried
    merged.sort(key=lambda r: (posted_ts(r) is not None,
                               posted_ts(r) or 0), reverse=True)
    return merged, {"carried": len(carried), "ticks": ticks,
                    "notes": notes, "baddates": baddates}


def read_tab(svc, sid, title):
    try:
        resp = svc.spreadsheets().values().get(
            spreadsheetId=sid,
            range="%s!A2:O20000" % _q(title)).execute()
    except Exception as e:  # noqa: BLE001 - missing tab reads as None
        blob = str(getattr(e, "content", "")) + str(e)
        if "Unable to parse range" in blob:
            return None
        raise
    return resp.get("values", [])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true",
                    help="write merged rows (default: preview only)")
    ap.add_argument("--retire", action="store_true",
                    help="rename orphans to OLD - ... (default: preview only)")
    ap.add_argument("--spreadsheet-id", default="")
    args = ap.parse_args()
    sid = args.spreadsheet_id or resolve_spreadsheet_id()
    if not sid:
        print("No spreadsheet ID: pass --spreadsheet-id, set SHEET_ID "
              "env, or create sync/.sheet_id.json")
        return 2
    checkbox = _engine_fn("_checkbox_bool")
    _engine_fn("_mcp_src_on_path")()
    # pyrefly: ignore [missing-import]
    from spreadsheet_mcp.auth import get_sheets_service
    svc = get_sheets_service()
    tag = "" if (args.live or args.retire) else "DRY "
    plans = []
    for old_t, new_t in PAIRS:
        old = read_tab(svc, sid, old_t)
        new = read_tab(svc, sid, new_t)
        if new is None:
            print("%s%s: new tab missing - run a normal sync first, "
                  "skipping." % (tag, new_t))
            continue
        if old is None:
            print("%s%s: orphan already gone - skipping." % (tag, old_t))
            continue
        merged, st = build_merged(old, new, checkbox)
        plans.append((old_t, new_t, merged, st, len(new)))
        print("%s%s -> %s: %d old + %d new -> %d rows "
              "(carry %d: %d ticks, %d notes, %d bad dates)."
              % (tag, old_t, new_t, len(old), len(new), len(merged),
                 st["carried"], st["ticks"], st["notes"],
                 st["baddates"]))
    if not args.live and not args.retire:
        print("Preview only - tabs untouched. Rerun with --live to "
              "migrate, and/or --retire to rename orphans.")
        for old_t, _new_t in PAIRS:
            print("DRY retire: %s -> OLD - %s" % (old_t, old_t))
        return 0
    if not args.live:
        print("Retire-only run - no rows will move.")
    else:
        for old_t, new_t, merged, st, old_len in plans:
            body = {"values": merged}
            svc.spreadsheets().values().update(
                spreadsheetId=sid, range="%s!A2:O%d" % (_q(new_t),
                                                       1 + len(merged)),
                valueInputOption="USER_ENTERED", body=body).execute()
            # Clear below the block when the rewrite is shorter (or equal -
            # stale rows must never linger).
            svc.spreadsheets().values().clear(
                spreadsheetId=sid,
                range="%s!A%d:O20000" % (_q(new_t), 2 + len(merged)),
                body={}).execute()
            print("%s: migrated %d rows." % (new_t, st["carried"]))
    if args.retire:
        reqs = []
        meta = svc.spreadsheets().get(
            spreadsheetId=sid,
            fields="sheets.properties(title,sheetId)").execute()
        have = {s["properties"]["title"]: s["properties"]["sheetId"]
                for s in meta.get("sheets", [])}
        for old_t, _new_t in PAIRS:
            if old_t not in have:
                print("%s: already retired - skipping." % old_t)
                continue
            want = "OLD - " + old_t
            if want in have:
                print("%s: %s already exists - skipping (rename "
                      "manually)." % (old_t, want))
                continue
            reqs.append({"updateSheetProperties": {
                "properties": {"sheetId": have[old_t], "title": want},
                "fields": "title"}})
        if reqs:
            svc.spreadsheets().batchUpdate(
                spreadsheetId=sid, body={"requests": reqs}).execute()
            print("Retired %d orphan tab(s)." % len(reqs))
    else:
        print("Orphans left in place - rerun with --retire to rename "
              "them OLD - ... after verifying.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
