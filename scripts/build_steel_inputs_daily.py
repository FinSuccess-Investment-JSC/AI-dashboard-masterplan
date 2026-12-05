#!/usr/bin/env python3
"""Dựng data/steel/rebar/inputs-daily.js (window.STEEL_INPUTS) cho Thép › Thép xây dựng › 03 Nguyên liệu (Raw Materials Market Tracker).

Nguồn đọc (không nhập tay số):
  data/raw/wi/steel-daily/*.json   kết quả WiData MCP nguyên văn (wi_capture_session.py / hook), giá NGÀY, cửa sổ ≤95 ngày
  data/steel/rebar/shfe-rb-daily.json  SHFE rebar RB, mọi hợp đồng theo ngày (scripts/fetch_shfe_daily.py, file công khai của SHFE)
Quy tắc: không forward-fill, không nội suy, không nối spot với futures; chuỗi spot của nhà cung cấp lặp giá vào cuối tuần nên bỏ thứ 7/CN;
chuỗi liên tục futures của nhà cung cấp giữ nguyên (không điều chỉnh); chuỗi SHFE tự dựng: hợp đồng chính = hợp đồng có open interest lớn nhất
trong ngày, CHƯA điều chỉnh rollover, kèm biến động ngày tính trên cùng hợp đồng (không có bước nhảy giả khi chuyển kỳ hạn).
Không ghi file nếu không có quan sát mới. Ghi data/steel/rebar/inputs-daily-status.json và in ::warning:: khi chuỗi quá hạn.
"""
import datetime as dt
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/wi/steel-daily'
SHFE = ROOT / 'data/steel/rebar/shfe-rb-daily.json'
OUT = ROOT / 'data/steel/rebar/inputs-daily.js'
STATUS = ROOT / 'data/steel/rebar/inputs-daily-status.json'
START = '2020-01-01'

WI = {
    73987: dict(key='ore_dce', name='Quặng sắt – DCE Iron Ore Futures (chuỗi liên tục)', unit='CNY/tấn', symbol='DCE:I', kind='future', weekend=False,
                bench='Dalian Commodity Exchange Iron Ore Futures (I), chuỗi liên tục do nhà cung cấp dựng',
                contract='Chuỗi liên tục của nhà cung cấp; kỳ hạn/rollover không công bố', price_type='daily futures (loại giá đóng cửa/thanh toán không công bố)'),
    203221: dict(key='ore_spot', name='Quặng sắt – giá giao ngay Trung Quốc', unit='CNY/tấn', symbol='Sunsir spot', kind='spot', weekend=True,
                 bench='China Iron Ore (Spot), giá đánh giá hằng ngày', contract='Giá giao ngay', price_type='daily spot assessment'),
    203131: dict(key='coal_spot', name='Than luyện cốc – giá giao ngay Trung Quốc', unit='CNY/tấn', symbol='Sunsir spot', kind='spot', weekend=True,
                 bench='China Coking Coal (Spot), giá đánh giá hằng ngày', contract='Giá giao ngay', price_type='daily spot assessment'),
    74403: dict(key='scrap_lme', name='Thép phế – LME Steel Scrap Futures (SC)', unit='USD/tấn', symbol='LME:SC', kind='future', weekend=False,
                bench='LME Steel Scrap CFR Turkey (Platts) Futures (mã SC), chuỗi liên tục do nhà cung cấp dựng',
                contract='Chuỗi liên tục của nhà cung cấp; kỳ hạn/rollover không công bố', price_type='daily futures (EOD)'),
    203137: dict(key='rebar_spot', name='Thép thanh vằn – giá giao ngay Trung Quốc', unit='CNY/tấn', symbol='Sunsir spot', kind='spot', weekend=True,
                 bench='China Rebar (Spot), giá đánh giá hằng ngày', contract='Giá giao ngay', price_type='daily spot assessment'),
}
SRC = 'WiData (nhà cung cấp Sunsir / LME) qua WiMCP'


def load_wi():
    best = {}   # id -> date -> (captured_at, value)
    files = sorted(RAW.glob('*.json')) + sorted((ROOT / 'data/raw/wi/steel').glob('*.json')) + sorted((ROOT / 'data/raw/wi/.inbox').glob('*wi_data_commodity.json'))   # routine: hook lưu vào .inbox
    for f in files:
        j = json.loads(f.read_text(encoding='utf-8'))
        resp = j.get('response')
        if not isinstance(resp, dict):
            continue
        cap = j.get('captured_at', '')
        for s in resp.get('data', []):
            if s.get('time_type') != 'daily' or int(s.get('indicator_id', 0)) not in WI:
                continue
            m = best.setdefault(int(s['indicator_id']), {})
            for r in s.get('values', []):
                v, d = r.get('value'), r.get('date')
                if d and isinstance(v, (int, float)) and d >= START:
                    if d not in m or cap >= m[d][0]:
                        m[d] = (cap, v)
    return {i: {d: v for d, (_, v) in sorted(m.items())} for i, m in best.items()}


def build_shfe():
    if not SHFE.exists():
        return None
    j = json.loads(SHFE.read_text(encoding='utf-8'))
    days = j['days']
    ks = sorted(days)
    d, o, h, l, c, st, vol, oi, con, roll, ret = [], [], [], [], [], [], [], [], [], [], []
    prev_rows, prev_con = {}, None
    for k in ks:
        rows = days[k]
        main = max(rows, key=lambda r: r[7])
        code = main[0]
        d.append(k); o.append(main[1]); h.append(main[2]); l.append(main[3]); c.append(main[4]); st.append(main[5]); vol.append(main[6]); oi.append(main[7]); con.append(code)
        roll.append(1 if prev_con and code != prev_con else 0)
        p = prev_rows.get(code)
        ret.append(round((main[5] / p - 1) * 100, 4) if p else None)   # biến động ngày trên CÙNG hợp đồng
        prev_rows = {r[0]: r[5] for r in rows}
        prev_con = code
    curve = {k: [[r[0], r[5], r[7]] for r in days[k] if r[7] > 0][:8] for k in ks[-420:]}
    return dict(key='rb_shfe', name='Giá thép xây dựng Trung Quốc – SHFE Rebar Futures (hợp đồng chính)', unit='CNY/tấn', symbol='SHFE:RB', kind='future',
                bench='SHFE Steel Rebar Futures (RB), hợp đồng chính = open interest lớn nhất trong ngày', contract='Hợp đồng chính theo ngày (cột con)',
                price_type='EOD daily settlement', source='Shanghai Futures Exchange (SHFE), file dữ liệu ngày công khai', url=j.get('source_url'),
                d=d, o=o, h=h, l=l, c=c, v=st, vol=vol, oi=oi, con=con, roll=roll, ret=ret, curve=curve,
                rollover='Hợp đồng chính = open interest lớn nhất; CHƯA điều chỉnh rollover (giá hiển thị là giá thanh toán thật của hợp đồng chính); biến động ngày tính trên cùng hợp đồng',
                fetched_at=j.get('fetched_at'))


def main():
    wi = load_wi()
    series = {}
    for iid, cfg in WI.items():
        m = wi.get(iid)
        if not m:
            print('thiếu dữ liệu Wi', iid)
            continue
        items = [(d, v) for d, v in m.items() if cfg['weekend'] is False or dt.date.fromisoformat(d).weekday() < 5]
        series[cfg['key']] = dict(id=iid, name=cfg['name'], unit=cfg['unit'], symbol=cfg['symbol'], kind=cfg['kind'], bench=cfg['bench'], contract=cfg['contract'],
                                  price_type=cfg['price_type'], source=SRC, url='https://widata.vn', d=[d for d, _ in items], v=[v for _, v in items],
                                  note='Spot: bỏ thứ 7/CN vì nhà cung cấp lặp giá' if cfg['weekend'] else 'Không forward-fill; ngày nghỉ sàn để trống')
    rb = build_shfe()
    if rb:
        series[rb['key']] = rb
    if not series:
        sys.exit('không có dữ liệu')
    # kiểm tra: ngày bất thường (|biến động ngày| > 12%), ngày thiếu dài (> 10 ngày lịch giữa hai quan sát)
    checks = {}
    for k, s in series.items():
        v, d = s['v'], s['d']
        jumps = [(d[i], round((v[i] / v[i - 1] - 1) * 100, 1)) for i in range(1, len(v)) if v[i - 1] and abs(v[i] / v[i - 1] - 1) > 0.12]
        gaps = [(d[i - 1], d[i]) for i in range(1, len(d)) if (dt.date.fromisoformat(d[i]) - dt.date.fromisoformat(d[i - 1])).days > 10]
        checks[k] = {'n': len(v), 'first': d[0], 'last': d[-1], 'jumps_gt12pct': jumps[:20], 'gaps_gt10d': gaps[:20]}
        if k == 'rb_shfe':
            rolls = [i for i, x in enumerate(s['roll']) if x]
            same = [abs(x) for x in s['ret'] if x is not None]
            checks[k].update(rolls=len(rolls), max_abs_daily_ret_same_contract_pct=round(max(same), 2) if same else None,
                             max_raw_jump_at_roll_pct=round(max((abs(v[i] / v[i - 1] - 1) * 100 for i in rolls if i and v[i - 1]), default=0), 2))
    body = json.dumps({'series': series}, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:16]
    old = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
    today = dt.date.today()
    status = {'checked_at': today.isoformat(), 'digest': digest, 'series': {}}
    for k, s in series.items():
        last = dt.date.fromisoformat(s['d'][-1])
        age = (today - last).days
        status['series'][k] = {'last_obs': s['d'][-1], 'age_days': age, 'stale': age > 5, 'n_obs': len(s['d']), 'source': s['source'], 'benchmark': s['bench'], **{x: checks[k][x] for x in checks[k] if x not in ('n', 'first', 'last')}}
        if age > 5:
            print('::warning::nguồn nguyên liệu hằng ngày quá hạn:', k, s['d'][-1], f'({age} ngày)')
    STATUS.write_text(json.dumps(status, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    if f'"digest":"{digest}"' in old[:300]:
        print('không có quan sát mới, giữ nguyên', OUT.name)
        return
    meta = {'digest': digest, 'built': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'start': START, 'checks': {k: {x: y for x, y in v.items() if x != 'jumps_gt12pct' or y} for k, v in checks.items()}}
    OUT.write_text('window.STEEL_INPUTS = ' + json.dumps({'meta': meta, 'series': series}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    for k, s in series.items():
        print(k, len(s['d']), s['d'][0], s['d'][-1])


if __name__ == '__main__':
    main()
