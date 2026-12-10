#!/usr/bin/env python3
"""Chạy module RS ngành: đọc data/valuation-backtest/input/*.json -> data/valuation-backtest/rs.json/.js (lỗi: giữ file cũ)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import valuation_rs as rs  # noqa: E402


def main():
    out, size = rs.run()
    ic6, ic3 = out['ic']['6'], out['ic']['3']
    print('RS ngành: %d ngành, asof %s, %d tháng IC(h=6), mean IC h6 %s CI %s, h3 %s, %.0f KB'
          % (out['n_sectors'], out['asof'], ic6['n_months'], ic6['mean'], ic6['ci95'], ic3['mean'], size / 1024))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:  # noqa: BLE001
        print('run_valuation_rs lỗi, giữ rs.json cũ: %s' % e, file=sys.stderr)
        sys.exit(1)
