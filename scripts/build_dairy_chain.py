#!/usr/bin/env python3
"""Dựng data/dairy-chain.js (window.DAIRY_CHAIN) cho Sữa › Tổng quan ngành › Bản đồ ngành › Chuỗi giá trị (sua-01), 11/12/2026.

  python scripts/build_dairy_chain.py

Đầu vào nhập tay: data/dairy/chain/*.json (file thiếu = rỗng, trang hiện N/A)
  product_mix.json   cơ cấu doanh thu toàn thị trường theo nhóm sản phẩm
  market_share.json  thị phần thương hiệu theo phân khúc (toàn ngành, sữa nước, sữa bột, sữa chua)
  channels.json      kênh phân phối (share chỉ điền khi có số thật)
  capacity.json      công suất thiết kế, sản lượng thực, tỷ lệ sử dụng theo doanh nghiệp
  players.json       vai trò doanh nghiệp trong chuỗi (trang trại sở hữu / liên kết / thu mua), nhóm sản phẩm, kênh
  series.json        chuỗi bổ sung (AMF, whey, thức ăn trong nước, dân số ≥65, số trẻ sinh, xuất khẩu sữa)
Kèm chuỗi USD/VND bình quân tháng (36 tháng cuối) lấy từ data/livestock-public-data.js để trang khỏi nạp file lớn.
Kiểm tra (lỗi thì dừng, giữ bản cũ): nguồn https, last_verified ISO, data_type hợp lệ, giá trị số hoặc null,
thị phần mỗi phân khúc tổng <= 100,5. Biến môi trường DAIRY_CHAIN_IN / DAIRY_CHAIN_OUT chỉ dùng để thử giao diện.
"""
import datetime as dt, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = {'product_mix': 'segments', 'market_share': 'segments', 'channels': 'channels', 'capacity': 'items', 'players': 'players', 'series': 'series'}
DATA_TYPES = ('actual', 'calculated', 'estimate')
BASES = ('value', 'volume')
RE_PERIOD = re.compile(r'^(19|20)\d\d(-(0[1-9]|1[0-2]))?$')
FX_SRC = ROOT / 'data/livestock-public-data.js'


def paths():
    return (Path(os.environ.get('DAIRY_CHAIN_IN') or ROOT / 'data/dairy/chain'),
            Path(os.environ.get('DAIRY_CHAIN_OUT') or ROOT / 'data/dairy-chain.js'))


def iso(s):
    try:
        dt.date.fromisoformat(s); return True
    except (TypeError, ValueError):
        return False


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_src(tag, o, errs, need_type=True):
    for k in ('source_name', 'source_url', 'last_verified'):
        if not o.get(k):
            errs.append(f'{tag}: thiếu {k}')
    if o.get('source_url') and not str(o['source_url']).startswith('https://'):
        errs.append(f'{tag}: link nguồn không https')
    if o.get('last_verified') and not iso(o['last_verified']):
        errs.append(f'{tag}: last_verified sai ngày')
    if need_type and o.get('data_type') not in DATA_TYPES:
        errs.append(f'{tag}: data_type không hợp lệ {o.get("data_type")!r}')


def check_value(tag, o, errs, key='value'):
    if key in o and o[key] is not None and not num(o[key]):
        errs.append(f'{tag}: {key} không phải số {o[key]!r}')


def check(d):
    errs = []
    for s in d['product_mix'].get('segments', []):
        t = 'product_mix ' + str(s.get('key'))
        check_src(t, s, errs); check_value(t, s, errs); check_value(t, s, errs, 'growth')
        if s.get('basis') not in BASES:
            errs.append(f'{t}: basis không hợp lệ')
    for s in d['market_share'].get('segments', []):
        t = 'market_share ' + str(s.get('key'))
        check_src(t, s, errs)
        if s.get('basis') not in BASES:
            errs.append(f'{t}: basis không hợp lệ')
        tot = 0
        for b in s.get('brands', []):
            check_value(t + ' ' + str(b.get('brand')), b, errs)
            if num(b.get('value')):
                tot += b['value']
        if tot > 100.5:
            errs.append(f'{t}: tổng thị phần {tot:.1f} > 100,5')
    for c in d['channels'].get('channels', []):
        t = 'channels ' + str(c.get('key')); check_src(t, c, errs); check_value(t, c, errs, 'share')
    for c in d['capacity'].get('items', []):
        t = f'capacity {c.get("ticker")} {c.get("metric")}'; check_src(t, c, errs); check_value(t, c, errs)
    ids = set()
    for p in d['players'].get('players', []):
        t = 'players ' + str(p.get('id'))
        check_src(t, p, errs, need_type=False)
        if p.get('id') in ids:
            errs.append(f'{t}: trùng id')
        ids.add(p.get('id'))
    keys = set()
    for s in d['series'].get('series', []):
        t = 'series ' + str(s.get('key')); check_src(t, s, errs)
        if s.get('key') in keys:
            errs.append(f'{t}: chuỗi trùng')
        keys.add(s.get('key'))
        seen = set()
        for o in s.get('observations', []):
            if not RE_PERIOD.match(str(o.get('period'))):
                errs.append(f'{t}: kỳ sai {o.get("period")!r}')
            if o.get('period') in seen:
                errs.append(f'{t}: kỳ trùng {o.get("period")}')
            seen.add(o.get('period'))
            if not num(o.get('value')):
                errs.append(f'{t} {o.get("period")}: giá trị không hợp lệ {o.get("value")!r}')
    return errs


def fx_series():
    try:
        t = FX_SRC.read_text(encoding='utf-8')
        fx = json.loads(t[t.index('{'):t.rindex('}') + 1])['fx']
        pts = [[p, v] for p, v in fx['points'] if num(v)][-36:]
        return {'key': 'usdvnd', 'title': 'Tỷ giá USD/VND', 'unit': 'VND/USD', 'freq': 'month', 'scope': 'tỷ giá trung tâm, bình quân tháng',
                'data_type': 'actual', 'source_name': fx.get('source'), 'source_url': fx.get('url'),
                'observations': [{'period': p, 'value': v} for p, v in pts]}
    except (OSError, ValueError, KeyError):
        return None


def build(in_dir=None):
    in_dir = Path(in_dir) if in_dir else paths()[0]
    d = {}
    for n, k in FILES.items():
        f = in_dir / f'{n}.json'
        d[n] = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {k: []}
        d[n].setdefault(k, [])
    errs = check(d)
    d['fx'] = fx_series()
    return d, errs


def main():
    out_js = paths()[1]
    d, errs = build()
    if errs:
        print('build_dairy_chain: dữ liệu không đạt, giữ bản cũ:', '; '.join(errs))
        return 1
    payload = {'schema': 1, 'built_at': dt.date.today().isoformat(), **d}
    body = lambda p: json.dumps({k: v for k, v in p.items() if k != 'built_at'}, ensure_ascii=False, sort_keys=True)
    if out_js.exists():
        m = re.search(r'window\.DAIRY_CHAIN = (\{.*\});\s*$', out_js.read_text(encoding='utf-8'), re.S)
        if m:
            old = json.loads(m.group(1))
            if body(old) == body(payload):
                payload['built_at'] = old.get('built_at', payload['built_at'])
    out_js.write_text('/* Sinh bởi scripts/build_dairy_chain.py từ data/dairy/chain/*.json — không sửa tay. */\nwindow.DAIRY_CHAIN = '
                      + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print('build_dairy_chain:', ', '.join(f'{n} {len(d[n][k])}' for n, k in FILES.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
