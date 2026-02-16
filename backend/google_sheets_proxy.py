#!/usr/bin/env python3
"""Google Sheets proxy for AWS Lambda and local testing."""

from __future__ import annotations

import base64
import csv
import io
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

SHEET_ID_REGEX = re.compile(r"/spreadsheets/d/([a-zA-Z0-9-_]+)")


class ProxyError(Exception):
    pass


def parse_sheet_id(sheet_url: str) -> str:
    match = SHEET_ID_REGEX.search(sheet_url)
    if not match:
        raise ProxyError("Invalid Google Sheet URL.")
    return match.group(1)


def parse_csv_rows(csv_text: str) -> list[list[str]]:
    reader = csv.reader(io.StringIO(csv_text))
    rows: list[list[str]] = []
    for row in reader:
        if any(value.strip() for value in row):
            rows.append(row)
    return rows


def http_get_text(url: str) -> str:
    request = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            status = response.status
            body = response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        raise ProxyError(f"Request failed with status {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise ProxyError(f"Network error: {exc.reason}") from exc

    if status >= 400:
        raise ProxyError(f"Request failed with status {status}")
    return body


def http_get_json(url: str) -> dict[str, Any]:
    return json.loads(http_get_text(url))


def fetch_tab_public(sheet_id: str, tab_name: str, limit_rows: int | None = None) -> list[list[str]]:
    params: dict[str, str] = {
        "tqx": "out:csv",
        "sheet": tab_name,
    }
    if limit_rows and limit_rows > 0:
        params["tq"] = f"select A,B,C,D,E,F,G,H limit {limit_rows}"

    url = "https://docs.google.com/spreadsheets/d/{}/gviz/tq?{}".format(
        sheet_id,
        urllib.parse.urlencode(params),
    )
    return parse_csv_rows(http_get_text(url))


def fetch_tab_api(
    sheet_id: str,
    tab_name: str,
    api_key: str,
    range_suffix: str = "A:H",
) -> list[list[str]]:
    if not api_key.strip():
        raise ProxyError("Google API key is empty.")

    range_name = f"{tab_name}!{range_suffix}"
    encoded_range = urllib.parse.quote(range_name, safe="")
    params = urllib.parse.urlencode({"key": api_key.strip()})
    url = f"https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/{encoded_range}?{params}"
    payload = http_get_json(url)
    return payload.get("values", [])


def read_payload(payload: dict[str, Any]) -> dict[str, Any]:
    sheet_url = str(payload.get("sheetUrl", "")).strip()
    meal_log_tab = str(payload.get("mealLogTab", "")).strip()
    meal_plan_tab = str(payload.get("mealPlanTab", "")).strip()
    test_mode = bool(payload.get("testMode", False))
    api_key = str(payload.get("googleApiKey", "")).strip() or os.getenv("GOOGLE_API_KEY", "").strip()

    if not sheet_url:
        raise ProxyError("sheetUrl is required.")
    if not meal_log_tab:
        raise ProxyError("mealLogTab is required.")
    if not meal_plan_tab:
        raise ProxyError("mealPlanTab is required.")

    return {
        "sheet_url": sheet_url,
        "meal_log_tab": meal_log_tab,
        "meal_plan_tab": meal_plan_tab,
        "test_mode": test_mode,
        "api_key": api_key,
    }


def read_sheets(payload: dict[str, Any]) -> dict[str, Any]:
    parsed = read_payload(payload)
    sheet_id = parse_sheet_id(parsed["sheet_url"])

    try:
        if parsed["test_mode"]:
            meal_log_rows, meal_plan_rows = (
                fetch_tab_public(sheet_id, parsed["meal_log_tab"], 3),
                fetch_tab_public(sheet_id, parsed["meal_plan_tab"], 3),
            )
        else:
            meal_log_rows, meal_plan_rows = (
                fetch_tab_public(sheet_id, parsed["meal_log_tab"]),
                fetch_tab_public(sheet_id, parsed["meal_plan_tab"]),
            )
        mode = "public"
    except Exception as public_error:
        if not parsed["api_key"]:
            raise ProxyError(f"Public mode failed and no API key provided. {public_error}") from public_error

        try:
            if parsed["test_mode"]:
                meal_log_rows, meal_plan_rows = (
                    fetch_tab_api(sheet_id, parsed["meal_log_tab"], parsed["api_key"], "A1:H3"),
                    fetch_tab_api(sheet_id, parsed["meal_plan_tab"], parsed["api_key"], "A1:E3"),
                )
            else:
                meal_log_rows, meal_plan_rows = (
                    fetch_tab_api(sheet_id, parsed["meal_log_tab"], parsed["api_key"]),
                    fetch_tab_api(sheet_id, parsed["meal_plan_tab"], parsed["api_key"]),
                )
            mode = "api-key"
        except Exception as api_error:
            raise ProxyError(f"Public error: {public_error}. API error: {api_error}") from api_error

    return {
        "mode": mode,
        "mealLogRows": meal_log_rows,
        "mealPlanRows": meal_plan_rows,
    }


def build_response(status_code: int, payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        },
        "body": json.dumps(payload),
    }


def parse_event_body(event: dict[str, Any]) -> dict[str, Any]:
    body = event.get("body")
    if body is None:
        return {}

    if event.get("isBase64Encoded"):
        body = base64.b64decode(body).decode("utf-8")

    if isinstance(body, str):
        return json.loads(body or "{}")

    if isinstance(body, dict):
        return body

    raise ProxyError("Unsupported request body format.")


def lambda_handler(event: dict[str, Any], _context: Any) -> dict[str, Any]:
    method = (
        event.get("requestContext", {})
        .get("http", {})
        .get("method", event.get("httpMethod", "GET"))
        .upper()
    )
    path = event.get("rawPath") or event.get("path", "/")

    if method == "OPTIONS":
        return build_response(200, {"ok": True})

    if method == "GET" and path == "/health":
        return build_response(200, {"ok": True})

    if method == "POST" and path == "/v1/sheets/read":
        try:
            payload = parse_event_body(event)
            return build_response(200, read_sheets(payload))
        except ProxyError as exc:
            return build_response(400, {"error": str(exc)})
        except Exception as exc:
            return build_response(500, {"error": "Unexpected error", "details": str(exc)})

    return build_response(404, {"error": "Not found"})


class LocalHandler(BaseHTTPRequestHandler):
    server_version = "SheetsProxy/1.0"

    def _write_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self._write_json(200, {"ok": True})

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._write_json(200, {"ok": True})
            return
        self._write_json(404, {"error": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/v1/sheets/read":
            self._write_json(404, {"error": "Not found"})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(content_length).decode("utf-8") if content_length else "{}"

        try:
            payload = json.loads(raw or "{}")
            self._write_json(200, read_sheets(payload))
        except ProxyError as exc:
            self._write_json(400, {"error": str(exc)})
        except Exception as exc:
            self._write_json(500, {"error": "Unexpected error", "details": str(exc)})


def run_local_server() -> None:
    host = os.getenv("SHEETS_PROXY_HOST", "127.0.0.1")
    port = int(os.getenv("SHEETS_PROXY_PORT", "8000"))
    server = ThreadingHTTPServer((host, port), LocalHandler)
    print(f"Google Sheets proxy listening on http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    run_local_server()
