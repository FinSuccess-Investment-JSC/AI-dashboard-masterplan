#!/usr/bin/env python3
"""Chạy Valuation Backtest: data/valuation-backtest/input/<key>.json -> data/valuation-backtest/<key>.json + .js.

  python scripts/run_valuation_backtest.py power [kcn ...]   (không khóa: mọi ngành có input)
  --boot N   số lần bootstrap (mặc định 5000)
"""
import datetime as dt
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import valuation_backtest as vb  # noqa: E402
import valuation_cycle_join as vcj  # noqa: E402

IN = ROOT / 'data/valuation-backtest/input'
OUT = ROOT / 'data/valuation-backtest'
LIMIT = 400 * 1024


def run(key, boot=5000):
    src = IN / f'{key}.json'
    inp = json.loads(src.read_text(encoding='utf-8'))
    t0 = time.time()
    out = vb.build_output(inp, B=boot, built_at=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
    try:  # v2 phần C: nhãn chu kỳ PIT + ma trận Valuation x Cycle (tùy chọn; lỗi -> bỏ khóa mới, giữ output cũ)
        vcj.attach(out, inp, key, B=boot)
    except Exception as e:  # noqa: BLE001
        print(f'{key}: bỏ joint5x4 ({type(e).__name__}: {e})', file=sys.stderr)
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{key}.json').write_text(s, encoding='utf-8', newline='\n')
    js = f"window.VALUATION_BT = window.VALUATION_BT || {{}}; window.VALUATION_BT['{key}'] = {s};\n"
    (OUT / f'{key}.js').write_text(js, encoding='utf-8', newline='\n')
    kb = len(s.encode('utf-8')) / 1024
    print(f'{key}: {time.time() - t0:.0f}s, json {kb:.0f} KB' + ('  CANH BAO > 400 KB' if kb * 1024 > LIMIT else ''))
    return out


def main(argv):
    boot = 5000
    if '--boot' in argv:
        i = argv.index('--boot'); boot = int(argv[i + 1]); argv = argv[:i] + argv[i + 2:]
    keys = argv or sorted(p.stem for p in IN.glob('*.json'))
    for k in keys:
        try:
            run(k, boot)
        except Exception as e:  # noqa: BLE001
            print(f'{k}: lỗi {type(e).__name__}: {e}', file=sys.stderr)
            if len(keys) == 1:
                raise
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
