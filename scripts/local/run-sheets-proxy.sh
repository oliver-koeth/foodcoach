#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

SHEETS_PROXY_HOST="${SHEETS_PROXY_HOST:-127.0.0.1}" \
SHEETS_PROXY_PORT="${SHEETS_PROXY_PORT:-8000}" \
GOOGLE_API_KEY="${GOOGLE_API_KEY:-}" \
python3 "$ROOT_DIR/backend/google_sheets_proxy.py"
