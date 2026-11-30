"""One-way mirror: Neon creative.accounts -> accounts.json (local only).

The /accounts page (Neon prod) is the single source of truth for the
account list. This script copies name/username/accountId/note/active/
live/topAffiliate down into tiktok-creative-analysis/data/accounts.json
(the file the dashboard, sync, and creative tool all read). Run it after
every /accounts edit, before the next sync (launcher menu 7, or
run-sync.ps1 --mirror-accounts).

Rules: JSON key order is preserved (sync slots depend on it!);
Neon-only rows append at the end; JSON-only rows are kept and warned
about (never deleted); case-only name drift keeps the JSON key and
warns; changed/new rows get a fresh updatedAt stamp, untouched rows keep
theirs. --dry-run prints the plan and writes nothing. Row shape and file
format match server.py exactly (8 keys, LF, ensure_ascii=False,
indent 2, timestamped backups pruned to 10). Neon unreadable = exit 2.
"""
import argparse
import datetime
import glob
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
PARENT = os.path.dirname(HERE)  # tiktok-account/
ACCOUNTS_JSON = os.path.join(os.path.dirname(PARENT),
                             "tiktok-creative-analysis",
                             "data", "accounts.json")
MYT = datetime.timezone(datetime.timedelta(hours=8))
MIRROR_VERSION = "v1"
MAX_BACKUPS = 10
MAX_ENTRIES = 100  # same cap as creative-analysis server.py
KEYS = ["name", "username", "accountId", "note", "active", "live",
        "topAffiliate", "updatedAt"]


def resolve_neon_url():
    url = os.environ.get("NEON_URL_PROD", "").strip()
    if url:
        return url
    cand = os.path.join(os.path.dirname(PARENT), "gmvmax-auto",
                        ".local_secrets.json")
    try:
        with open(cand, encoding="utf-8-sig") as f:
            return str(json.load(f).get("NEON_URL_PROD", "")
                       or "").strip()
    except (OSError, ValueError):
        return ""


def fetch_neon(url):
    """Neon rows as plain dicts, or None on any failure."""
    try:
        import psycopg
    except ImportError:
        return None
    try:
        con = psycopg.connect(url, connect_timeout=10)
        rows = con.execute("SELECT creative.accounts.name, "
                           "creative.accounts.username, "
                           "creative.accounts.account_id, "
                           "creative.accounts.note, "
                           "creative.accounts.active, "
                           "creative.accounts.live, "
                           "creative.accounts.top_affiliate, "
                           "creative.accounts.past_names "
                           "FROM creative.accounts").fetchall()
        con.close()
    except Exception:  # noqa: BLE001 - caller reports, exit 2
        return None
    out = []
    for n, u, i, note, act, live, top, past in rows:
        out.append({"name": str(n or "").strip(),
                    "username": str(u or "").strip(),
                    "accountId": str(i or "").strip(),
                    "note": str(note or "").strip(),
                    "active": bool(act),
                    "live": bool(live),
                    "topAffiliate": bool(top),
                    "past_names": str(past or "")})
    return out


def _clip(s, n):
    s = str(s or "")
    return s if len(s) <= n else s[:n]


def _engine_ident_parsers():
    """(previous_names, previous_usernames) from sheet-sync.py, or (None, None).

    Path-import reuse (same convention as the engine's dashboard reuse):
    one parser for format-A past_names, no duplicates. Pure stdlib at
    module level, so the import is side-effect free.
    """
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "ssync_mirror", os.path.join(HERE, "sheet-sync.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.previous_names, mod.previous_usernames
    except Exception:  # noqa: BLE001 - fall back to names only
        return None, None


_PREV_NAMES, _PREV_USERS = _engine_ident_parsers()


def _past_idents(raw):
    """All prior-name/username idents in a past_names string (lowered)."""
    fake = {"past_names": raw or ""}
    out = []
    if _PREV_NAMES is not None:
        try:
            out += _PREV_NAMES(fake) + _PREV_USERS(fake)
        except Exception:  # noqa: BLE001 - parsers are pure; be safe
            pass
    return set(x.lower() for x in out if x)


def plan_merge(neon, local, stamp):
    """Merge Neon rows over the local list.

    Returns (merged, actions). merged keeps LOCAL key order (slot
    stability: tab numbering follows file order, never DB heap order);
    adopted renames take the old key's slot; Neon-only rows append at
    the end in Neon order; JSON-only rows are kept in place. actions is
    a list of (verb, name, detail) with verb in update/add/keep/hold.
    updatedAt: fresh stamp for new/changed rows, old stamp kept.

    Match ladder per local slot: exact name -> same slot. Else a
    non-empty accountId match: names/usernames equal-folding means the
    same slot under a cosmetic key (update fields, keep JSON key,
    warn); a substantive rename is adopted only when the old key is
    covered by the row's own past_names (so the v26 engine can claim
    the old tab) - otherwise the row is held untouched and the owner
    is told to add Past names first.
    """
    merged, actions = [], []
    neon_by_name = {}
    for nr in neon:
        if nr.get("name", "") and nr["name"] not in neon_by_name:
            neon_by_name[nr["name"]] = nr
    neon_by_id = {}
    for nr in neon:
        i = str(nr.get("accountId", "") or "").strip()
        if i and i not in neon_by_id:
            neon_by_id[i] = nr
    local_names = set(a.get("name", "") for a in local)
    used_neon, used_local = set(), set()
    for a in local:
        key = a.get("name", "")
        if not key or key in used_local:
            continue
        used_local.add(key)
        nr = neon_by_name.get(key)
        if nr is not None:
            used_neon.add(nr.get("name", ""))
            _merge_row(merged, actions, a, nr, key, stamp, "")
            continue
        i = str(a.get("accountId", "") or "").strip()
        cand = neon_by_id.get(i) if i else None
        if cand is None or cand.get("name", "") in used_neon:
            merged.append(a)
            actions.append(("keep", key, "not in Neon - kept"))
            continue
        if cand.get("name", "") in local_names:
            # Rename target already exists as its own slot - manual
            # situation, do not steal it.
            used_neon.add(cand.get("name", ""))
            merged.append(a)
            actions.append(("hold", key,
                            "Neon has %r with the same accountId but it "
                            "is a separate slot - kept, reconcile "
                            "manually" % cand.get("name", "")))
            continue
        used_neon.add(cand.get("name", ""))
        if key.casefold() == cand.get("name", "").casefold() or \
                str(a.get("username", "")).casefold() == \
                str(cand.get("username", "")).casefold():
            # Cosmetic key drift (case/punct): update fields, keep the
            # JSON key - a silent key change would orphan local
            # tokens/cache and spawn a duplicate sheet tab.
            _merge_row(merged, actions, a, cand, key, stamp,
                       "key drift (Neon %r, JSON key kept)"
                       % cand.get("name", ""))
        elif key.lower() in _past_idents(
                str(cand.get("past_names", "") or "")):
            # Real rename with past-names cover: adopt the Neon name;
            # the v26 engine claims the old tab on the next sync.
            _merge_row(merged, actions, a, cand, cand.get("name", ""),
                       stamp, "rename adopted (past-names cover %r)"
                       % key)
        else:
            merged.append(a)
            actions.append(("hold", key,
                            "rename without past-names cover - add "
                            "Past names for %r in /accounts, re-mirror"
                            % key))
    for nr in neon:
        if nr.get("name", "") and nr["name"] not in used_neon:
            used_neon.add(nr["name"])
            merged.append({"name": nr["name"],
                           "username": _clip(nr.get("username", ""), 60),
                           "accountId": _clip(nr.get("accountId", ""), 64),
                           "note": _clip(nr.get("note", ""), 200),
                           "active": bool(nr.get("active", True)),
                           "live": bool(nr.get("live", False)),
                           "topAffiliate": bool(nr.get("topAffiliate",
                                                       False)),
                           "updatedAt": stamp})
            actions.append(("add", nr["name"], "new from Neon"))
    return merged, actions


def _merge_row(merged, actions, old, nr, key, stamp, extra):
    """Append the Neon-updated row under `key`; report update/keep.

    Drift notes without field changes stay `keep` (old stamp): the
    warning still prints every run, but the file stops churning.
    """
    new = {"name": key,
           "username": _clip(nr.get("username", ""), 60),
           "accountId": _clip(nr.get("accountId", ""), 64),
           "note": _clip(nr.get("note", ""), 200),
           "active": bool(nr.get("active", True)),
           "live": bool(nr.get("live", False)),
           "topAffiliate": bool(nr.get("topAffiliate", False))}
    changed = [k for k in KEYS if k != "updatedAt" and k != "name"
               and new.get(k) != old.get(k)]
    if changed:
        new["updatedAt"] = stamp
        detail = "fields: %s" % ",".join(changed)
        if extra:
            detail = extra + "; " + detail
        actions.append(("update", key, detail))
    elif extra:
        new["updatedAt"] = old.get("updatedAt")
        actions.append(("keep", key, extra))
    else:
        new["updatedAt"] = old.get("updatedAt")
        actions.append(("keep", key, ""))
    merged.append(new)


def write_local(path, rows, dry):
    """Backup + write accounts.json in server.py format. Returns (backup, err)."""
    if len(rows) > MAX_ENTRIES:
        return None, "too many entries (%d, max %d)" % (len(rows),
                                                       MAX_ENTRIES)
    for i, e in enumerate(rows):
        if not isinstance(e.get("name", ""), str) or not e["name"].strip():
            return None, "entry %d needs a name" % (i + 1)
    if dry:
        return None, None
    data_dir = os.path.dirname(path)
    backup = "accounts.backup-%s.json" % time.strftime("%Y%m%d-%H%M%S")
    try:
        if os.path.exists(path):
            with open(path, "rb") as f:
                blob = f.read()
            with open(os.path.join(data_dir, backup), "wb") as f:
                f.write(blob)
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(rows, f, ensure_ascii=False, indent=2)
    except OSError as e:
        return None, "write failed: %s" % e
    backs = sorted(glob.glob(os.path.join(data_dir, "*.backup-*.json")))
    for old in backs[:-MAX_BACKUPS] if len(backs) > MAX_BACKUPS else []:
        try:
            os.remove(old)
        except OSError:
            pass
    return backup, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--accounts-json", default="")
    args = ap.parse_args()
    target = args.accounts_json or ACCOUNTS_JSON
    url = resolve_neon_url()
    if not url:
        print("Neon URL not found (NEON_URL_PROD env or sibling "
              "gmvmax-auto .local_secrets.json) - nothing mirrored.")
        return 2
    neon = fetch_neon(url)
    if neon is None:
        print("Neon unreadable (no driver or no route) - "
              "accounts.json untouched.")
        return 2
    try:
        with open(target, encoding="utf-8-sig") as f:
            local = json.load(f)
    except (OSError, ValueError) as e:
        print("Local accounts.json unreadable (%s) - aborting." % e)
        return 2
    if not isinstance(local, list):
        print("Local accounts.json is not a JSON array - aborting.")
        return 2
    stamp = datetime.datetime.now(MYT).strftime("%Y-%m-%dT%H:%M:%S")
    merged, actions = plan_merge(neon, local, stamp)
    tag = "DRY " if args.dry_run else ""
    ups = [a for a in actions if a[0] == "update"]
    adds = [a for a in actions if a[0] == "add"]
    keeps = [a for a in actions if a[0] == "keep"]
    holds = [a for a in actions if a[0] == "hold"]
    for verb, name, detail in actions:
        if verb == "keep" and not detail:
            continue
        print("%s%s: %s%s" % (tag, verb, name,
                              " (%s)" % detail if detail else ""))
    print("%sMirror: %d update(s), %d add(s), %d hold(s), %d unchanged "
          "(%d total)." % (tag, len(ups), len(adds), len(holds),
                           len(keeps), len(merged)))
    if args.dry_run:
        print("Preview only - accounts.json untouched.")
        return 0
    if not ups and not adds:
        print("Already in sync - file untouched.")
        return 0
    backup, err = write_local(target, merged, False)
    if err:
        print("Mirror failed: %s - file untouched." % err)
        return 2
    print("accounts.json updated (backup %s). Run menu 1-5 to sync."
          % backup)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
