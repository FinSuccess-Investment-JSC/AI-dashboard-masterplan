#!/bin/sh
# Cập nhật Sector Intelligence (chạy từ máy/runner ở VN: Widata (API finfo) có thể chặn IP nước ngoài). Không git.
# Dùng: sh scripts/update_sector_intel.sh [--no-fetch] [--skip-tests]
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
PY="${DASHBOARD_PYTHON:-}"
if [ -z "$PY" ]; then
  for c in python3 python; do
    if "$c" -c "import sys" >/dev/null 2>&1; then PY="$c"; break; fi
  done
fi
[ -n "$PY" ] || { echo "Không tìm thấy Python" >&2; exit 2; }
exec "$PY" -X utf8 scripts/update_sector_intel.py "$@"
