#!/usr/bin/env python3
"""Loopback-only CSV receiver for the TikTok LIVE dashboard userscript."""

from __future__ import annotations

import csv
import json
import os
import re
import threading
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


HOST = "127.0.0.1"
PORT = 8765
MAX_BODY_BYTES = 1_000_000
STALE_AFTER = timedelta(minutes=15)
UNCHANGED_CHECK_INTERVAL = timedelta(minutes=5)
UNCHANGED_CHECKS_TO_STOP = 2
OUTPUT_ROOT = Path.home() / "Documents" / "TikTok Live Recordings"
if os.environ.get("TIKTOK_LIVE_RECORDINGS_DIR"):
    OUTPUT_ROOT = Path(os.environ["TIKTOK_LIVE_RECORDINGS_DIR"]).expanduser()

METRIC_FIELDS = (
    "attributed_gmv_rm",
    "attributed_items_sold",
    "viewers",
    "ads_cost_rm",
    "gmv_max_roi",
    "tap_through_rate",
    "ctr",
    "ctor",
    "impressions",
    "avg_viewing_duration",
    "attributed_sku_orders",
)
PRODUCT_FIELDS = (
    "product_id",
    "product_name",
    "pinned",
    "attributed_gmv_rm",
    "product_impressions",
    "ctr",
    "added_to_cart",
    "available_stock",
    "attributed_items_sold",
)
TRAFFIC_FIELDS = (
    "channel",
    "attributed_gmv_pct",
    "impressions_pct",
    "views_pct",
)

CSV_HEADERS = {
    "metrics.csv": (
        "session_id",
        "account_username",
        "captured_at",
        "room_id",
        "live_duration",
        *METRIC_FIELDS,
    ),
    "products.csv": (
        "session_id",
        "account_username",
        "captured_at",
        "room_id",
        *PRODUCT_FIELDS,
    ),
    "traffic.csv": (
        "session_id",
        "account_username",
        "captured_at",
        "room_id",
        *TRAFFIC_FIELDS,
    ),
}


def local_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def safe_scalar(value: object, *, max_length: int = 500) -> str:
    if value is None:
        return ""
    if not isinstance(value, (str, int, float, bool)):
        raise ValueError("CSV values must be simple text or numbers.")
    text = str(value).strip()[:max_length]
    if text.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + text
    return text


def safe_room_id(value: object) -> str:
    if value is None:
        return ""
    room_id = re.sub(r"[^A-Za-z0-9_-]", "", str(value))[:80]
    return room_id


def safe_username(value: object) -> str:
    if value is None:
        return ""
    username = str(value).strip().lstrip("@")
    return re.sub(r"[^A-Za-z0-9._-]", "", username)[:40]


def ensure_rows(value: object, field: str, limit: int) -> list[dict]:
    if not isinstance(value, list) or len(value) > limit:
        raise ValueError(f"{field} must be a list with no more than {limit} rows.")
    rows: list[dict] = []
    for row in value:
        if not isinstance(row, dict):
            raise ValueError(f"Every {field} row must be an object.")
        rows.append(row)
    return rows


class RecorderState:
    def __init__(self) -> None:
        self.lock = threading.RLock()
        self.active: dict | None = None
        self.last_session: dict | None = None

    @staticmethod
    def _session_summary(session: dict, stop_reason: str) -> dict:
        return {
            "session_id": session["session_id"],
            "account_username": session["account_username"],
            "started_at": session["started_at"],
            "ended_at": local_iso(),
            "sample_count": session["sample_count"],
            "output_dir": str(session["output_dir"]),
            "stop_reason": stop_reason,
            "unchanged_checks": session.get("unchanged_checks", 0),
        }

    @staticmethod
    def _latest_session_on_disk() -> dict | None:
        try:
            folders = [
                folder for folder in OUTPUT_ROOT.iterdir()
                if folder.is_dir() and (folder / "metrics.csv").is_file()
            ]
        except OSError:
            return None
        if not folders:
            return None
        folder = max(folders, key=lambda item: item.stat().st_mtime)
        return {
            "session_id": folder.name,
            "output_dir": str(folder),
            "sample_count": None,
            "stop_reason": "",
        }

    def _expire_if_stale(self) -> None:
        if not self.active:
            return
        last_activity = self.active.get("last_activity")
        if isinstance(last_activity, datetime):
            if datetime.now().astimezone() - last_activity > STALE_AFTER:
                print(f"[{local_iso()}] Auto-stopped an idle recording.")
                self.last_session = self._session_summary(self.active, "idle timeout")
                self.active = None

    def status(self) -> dict:
        with self.lock:
            self._expire_if_stale()
            if not self.active:
                last_session = self.last_session or self._latest_session_on_disk()
                return {
                    "ok": True,
                    "active": False,
                    "last_session": last_session,
                }
            return {
                "ok": True,
                "active": True,
                "session_id": self.active["session_id"],
                "account_username": self.active["account_username"],
                "started_at": self.active["started_at"],
                "last_sample_at": self.active.get("last_sample_at"),
                "sample_count": self.active["sample_count"],
                "unchanged_checks": self.active["unchanged_checks"],
                "output_dir": str(self.active["output_dir"]),
            }

    def start(self, payload: dict) -> dict:
        with self.lock:
            self._expire_if_stale()
            if self.active:
                raise RuntimeError("A recording is already active. Stop it before starting another.")

            room_id = safe_room_id(payload.get("room_id"))
            account_username = safe_username(payload.get("account_username"))
            if not account_username:
                raise ValueError("Could not read the account username from the dashboard header.")
            stamp = datetime.now().astimezone().strftime("%Y%m%d_%H%M%S")
            base_id = f"live_{stamp}_{account_username}" + (f"_{room_id}" if room_id else "")
            session_id = base_id
            suffix = 2
            while (OUTPUT_ROOT / session_id).exists():
                session_id = f"{base_id}_{suffix}"
                suffix += 1

            output_dir = OUTPUT_ROOT / session_id
            output_dir.mkdir(parents=True, exist_ok=False)
            for filename, headers in CSV_HEADERS.items():
                with (output_dir / filename).open("w", newline="", encoding="utf-8-sig") as file:
                    csv.writer(file).writerow(headers)

            started_at = safe_scalar(payload.get("started_at") or local_iso(), max_length=80)
            now = datetime.now().astimezone()
            self.active = {
                "session_id": session_id,
                "account_username": account_username,
                "room_id": room_id,
                "started_at": started_at,
                "last_activity": now,
                "last_sample_at": None,
                "last_sample_received_at": None,
                "sample_count": 0,
                "last_signature": None,
                "unchanged_checks": 0,
                "output_dir": output_dir,
            }
            print(f"[{local_iso()}] Recording started: {session_id}")
            return {
                "ok": True,
                "session_id": session_id,
                "account_username": account_username,
                "started_at": started_at,
                "output_dir": str(output_dir),
            }

    def sample(self, payload: dict) -> dict:
        with self.lock:
            self._expire_if_stale()
            if not self.active:
                raise RuntimeError("No active recording. Press Start on the dashboard.")
            if payload.get("session_id") != self.active["session_id"]:
                raise RuntimeError("This sample belongs to a different recording session.")

            metrics = payload.get("metrics")
            if not isinstance(metrics, dict):
                raise ValueError("metrics must be an object.")
            products = ensure_rows(payload.get("products", []), "products", 100)
            traffic = ensure_rows(payload.get("traffic", []), "traffic", 100)
            captured_at = safe_scalar(payload.get("captured_at") or local_iso(), max_length=80)
            room_id = safe_room_id(payload.get("room_id") or self.active["room_id"])
            account_username = safe_username(payload.get("account_username"))
            if account_username != self.active["account_username"]:
                raise RuntimeError("The dashboard account changed. Stop and start a new recording.")
            live_duration = safe_scalar(payload.get("live_duration"), max_length=80)
            session_id = self.active["session_id"]
            output_dir: Path = self.active["output_dir"]

            metric_values = {
                field: safe_scalar(metrics.get(field))
                for field in METRIC_FIELDS
            }
            product_values = [
                {field: safe_scalar(product.get(field)) for field in PRODUCT_FIELDS}
                for product in products
            ]
            traffic_values = [
                {field: safe_scalar(channel.get(field)) for field in TRAFFIC_FIELDS}
                for channel in traffic
            ]
            signature = json.dumps(
                {
                    "account_username": account_username,
                    "room_id": room_id,
                    "metrics": metric_values,
                    "products": product_values,
                    "traffic": traffic_values,
                },
                ensure_ascii=False,
                sort_keys=True,
                separators=(",", ":"),
            )
            previous_signature = self.active.get("last_signature")
            if previous_signature is not None and signature == previous_signature:
                last_received = self.active.get("last_sample_received_at")
                if (
                    isinstance(last_received, datetime)
                    and datetime.now().astimezone() - last_received >= UNCHANGED_CHECK_INTERVAL
                ):
                    self.active["unchanged_checks"] += 1
            else:
                self.active["unchanged_checks"] = 0
            self.active["last_signature"] = signature

            metric_row = {
                "session_id": session_id,
                "account_username": account_username,
                "captured_at": captured_at,
                "room_id": room_id,
                "live_duration": live_duration,
                **metric_values,
            }
            self._append_csv(output_dir / "metrics.csv", CSV_HEADERS["metrics.csv"], metric_row)

            for product in product_values:
                row = {
                    "session_id": session_id,
                    "account_username": account_username,
                    "captured_at": captured_at,
                    "room_id": room_id,
                    **product,
                }
                self._append_csv(output_dir / "products.csv", CSV_HEADERS["products.csv"], row)

            for channel in traffic_values:
                row = {
                    "session_id": session_id,
                    "account_username": account_username,
                    "captured_at": captured_at,
                    "room_id": room_id,
                    **channel,
                }
                self._append_csv(output_dir / "traffic.csv", CSV_HEADERS["traffic.csv"], row)

            now = datetime.now().astimezone()
            self.active["last_activity"] = now
            self.active["last_sample_at"] = captured_at
            self.active["last_sample_received_at"] = now
            self.active["sample_count"] += 1
            count = self.active["sample_count"]
            unchanged_checks = self.active["unchanged_checks"]
            auto_stopped = unchanged_checks >= UNCHANGED_CHECKS_TO_STOP
            if auto_stopped:
                self.last_session = self._session_summary(self.active, "unchanged")
                self.active = None
                print(
                    f"[{local_iso()}] Auto-stopped after 10 minutes without data changes: "
                    f"{session_id} ({count} samples)"
                )
            else:
                print(
                    f"[{local_iso()}] Sample {count}: "
                    f"{len(products)} products, {len(traffic)} traffic rows; "
                    f"unchanged checks={unchanged_checks}."
                )
            return {
                "ok": True,
                "sample_count": count,
                "account_username": account_username,
                "products_written": len(products),
                "traffic_rows_written": len(traffic),
                "output_dir": str(output_dir),
                "active": not auto_stopped,
                "auto_stopped": auto_stopped,
                "unchanged_checks": unchanged_checks,
            }

    def stop(self, payload: dict) -> dict:
        with self.lock:
            self._expire_if_stale()
            if not self.active:
                return {"ok": True, "active": False, "message": "No recording was active."}
            if payload.get("session_id") != self.active["session_id"]:
                raise RuntimeError("This stop request belongs to a different recording session.")

            self.last_session = self._session_summary(self.active, "manual")
            session_id = self.last_session["session_id"]
            output_dir = self.last_session["output_dir"]
            sample_count = self.last_session["sample_count"]
            self.active = None
            print(f"[{local_iso()}] Recording stopped: {session_id} ({sample_count} samples)")
            return {
                "ok": True,
                "active": False,
                "session_id": session_id,
                "sample_count": sample_count,
                "output_dir": output_dir,
            }

    def open_folder(self) -> dict:
        with self.lock:
            self._expire_if_stale()
            if self.active:
                output_dir = Path(self.active["output_dir"])
            else:
                last_session = self.last_session or self._latest_session_on_disk()
                if not last_session:
                    raise RuntimeError("No recording folder is available yet.")
                output_dir = Path(last_session["output_dir"])

        root = OUTPUT_ROOT.resolve()
        folder = output_dir.resolve()
        if folder.parent != root or not folder.is_dir():
            raise RuntimeError("The recording folder could not be verified.")
        opener = getattr(os, "startfile", None)
        if opener is None:
            raise RuntimeError("Opening the recording folder is supported on Windows only.")
        opener(str(folder))
        return {"ok": True, "output_dir": str(folder)}

    @staticmethod
    def _append_csv(path: Path, headers: tuple[str, ...], row: dict) -> None:
        # The file already has a UTF-8 BOM from header creation; don't add one
        # again for each appended sample.
        with path.open("a", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=headers, extrasaction="ignore")
            writer.writerow(row)
            file.flush()


STATE = RecorderState()


class Handler(BaseHTTPRequestHandler):
    server_version = "TikTokLiveLocalRecorder/1.1"

    def log_message(self, _format: str, *_args: object) -> None:
        # Avoid logging request bodies or dashboard data.
        return

    def _allowed_host(self) -> bool:
        host = self.headers.get("Host", "").split(":", 1)[0].lower()
        return host in {"127.0.0.1", "localhost"}

    def _allowed_origin(self) -> bool:
        origin = self.headers.get("Origin", "")
        return (
            not origin
            or origin == "https://shop.tiktok.com"
            or origin.startswith("chrome-extension://")
            or origin.startswith("moz-extension://")
        )

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin", "")
        if origin and self._allowed_origin():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if content_type != "application/json":
            raise ValueError("Content-Type must be application/json.")
        raw_length = self.headers.get("Content-Length", "0")
        try:
            length = int(raw_length)
        except ValueError as exc:
            raise ValueError("Invalid Content-Length.") from exc
        if length < 0 or length > MAX_BODY_BYTES:
            raise ValueError("Request body is too large.")
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError("Body must be valid JSON.") from exc
        if not isinstance(payload, dict):
            raise ValueError("JSON body must be an object.")
        return payload

    def do_OPTIONS(self) -> None:
        if not self._allowed_host() or not self._allowed_origin():
            self._send_json(403, {"ok": False, "error": "Only loopback requests are accepted."})
            return
        self.send_response(204)
        origin = self.headers.get("Origin", "")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        if self.headers.get("Access-Control-Request-Private-Network", "").lower() == "true":
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_GET(self) -> None:
        if not self._allowed_host() or not self._allowed_origin():
            self._send_json(403, {"ok": False, "error": "Only loopback requests are accepted."})
            return
        path = urlsplit(self.path).path
        if path == "/health":
            self._send_json(200, {"ok": True, "service": "TikTok LIVE CSV Recorder"})
        elif path == "/status":
            self._send_json(200, STATE.status())
        else:
            self._send_json(404, {"ok": False, "error": "Unknown endpoint."})

    def do_POST(self) -> None:
        if not self._allowed_host() or not self._allowed_origin():
            self._send_json(403, {"ok": False, "error": "Only loopback requests are accepted."})
            return
        path = urlsplit(self.path).path
        try:
            payload = self._read_json()
            if path == "/start":
                result = STATE.start(payload)
            elif path == "/sample":
                result = STATE.sample(payload)
            elif path == "/stop":
                result = STATE.stop(payload)
            elif path == "/open":
                result = STATE.open_folder()
            else:
                self._send_json(404, {"ok": False, "error": "Unknown endpoint."})
                return
            self._send_json(200, result)
        except RuntimeError as exc:
            self._send_json(409, {"ok": False, "error": str(exc)})
        except ValueError as exc:
            self._send_json(400, {"ok": False, "error": str(exc)})
        except OSError as exc:
            message = (
                f"Could not open recording folder: {exc}"
                if path == "/open"
                else f"Could not write local CSV: {exc}"
            )
            self._send_json(500, {"ok": False, "error": message})


def main() -> None:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    print("TikTok LIVE CSV Recorder is ready.")
    print(f"Local-only endpoint: http://{HOST}:{PORT}")
    print(f"CSV output folder: {OUTPUT_ROOT}")
    print("Keep this window open while recording. Press Ctrl+C to stop the server.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nRecorder server stopped. Existing CSV rows are preserved.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
