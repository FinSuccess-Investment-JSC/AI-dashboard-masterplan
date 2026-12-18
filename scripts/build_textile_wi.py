#!/usr/bin/env python3
"""Build data/textile-wi-data.js from WiMCP captures in data/raw/wi/.inbox/.

Same capture/match rules as build_realestate_wi.py (shared helpers imported from it);
calls and indicator names live in data/textile-wi-contract.json. Never copies numbers by hand.
"""
import datetime as dt
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_realestate_wi import build_macro, build_sector, load_captures, matches  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CONTRACT = ROOT / 'data' / 'textile-wi-contract.json'
OUT_JSON = ROOT / 'data' / 'textile-wi-data.json'
OUT_JS = ROOT / 'data' / 'textile-wi-data.js'


def main():
    contract = json.loads(CONTRACT.read_text())
    caps = load_captures()
    previous = json.loads(OUT_JSON.read_text()) if OUT_JSON.exists() else {}
    picked, status = {}, {}
    for call in contract['calls']:
        found = [c for c in caps if matches(c, call)]
        if found:
            key = (lambda c: ((c.get('input') or {}).get('to_time', ''), c.get('captured_at', ''))) if call.get('pick') == 'max_to_time' else (lambda c: c.get('captured_at', ''))
            best = max(found, key=key)
            picked[call['block']] = best
            status[call['block']] = {'status': 'ok', 'captured_at': best.get('captured_at'), 'file': best['_file']}
        else:
            status[call['block']] = {'status': 'missing'}
    resp = lambda b: picked[b]['response'] if b in picked else None
    blocks = dict(previous.get('blocks', {}))

    def put(name, deps, build):
        got = [resp(d) for d in deps if resp(d)]
        if not got:
            blocks.setdefault(name, {})['stale'] = True
            return
        value = build(got)
        missing_deps = [d for d in deps if not resp(d)]
        prev_series = ((previous.get('blocks') or {}).get(name) or {}).get('series') or {}
        if missing_deps and prev_series and isinstance(value.get('series'), dict):
            # A call not captured this run keeps its last-good series; only captured calls are rebuilt.
            for k, v in prev_series.items():
                value['series'].setdefault(k, v)
            value['stale_sources'] = missing_deps
        value['sources'] = [d for d in deps if resp(d)]
        value['captured_at'] = max((status[d].get('captured_at') or '') for d in value['sources'])
        blocks[name] = value

    ind = contract['indicators']
    put('macro', ['macro_trade', 'mkt_monthly', 'mkt_yearly', 'us_hs_apparel'], lambda r: build_macro(r, ind))
    # Older window first so the monthly 2-year window wins on overlapping dates.
    put('commodity', ['commodity_cotton', 'commodity_recent'], lambda r: build_macro(r, ind))
    # 18/12/2026: Wi cây phân ngành v3. Khối mới sector_ratio_v3 (sector_id v3 trong contract['sectors_v3']); khối sector_ratio cũ
    # (sector_id cây cũ, Wi trả rỗng) giữ nguyên từ bản trước, không nối hai chuỗi. Đối chiếu: data/raw/wi/_sector_v3_map.json.
    put('sector_ratio_v3', ['sector_ratio_v3', 'sector_ratio_v3_b'], lambda r: build_sector(r, contract['sectors_v3']))
    bundle = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'provider': 'WiMCP (Widata)',
              'contract': str(CONTRACT.relative_to(ROOT)), 'calls': status, 'blocks': blocks}
    text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(text + '\n')
    OUT_JS.write_text('window.TEXTILE_WI = ' + text.replace('<', '\\u003c') + ';\n')
    missing = [b for b, s in status.items() if s['status'] != 'ok']
    print('built', OUT_JS.relative_to(ROOT), '| blocks:', ', '.join(sorted(blocks)), '| missing calls:', missing or 'none')
    return 0


if __name__ == '__main__':
    sys.exit(main())
