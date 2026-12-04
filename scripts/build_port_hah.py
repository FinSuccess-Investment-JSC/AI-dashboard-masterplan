"""Dựng data/port-hah.js cho Cảng › Bức tranh › Cước & vận tải biển › 3.4 HAH (Fleet & Charter Tracker, 04/12/2026).

Đầu vào (data/port/hah/*.json, sửa tay từng dòng, mỗi dòng có source_url):
  fleet_master.json         tàu hiện hữu (sở hữu, BCC, Hải An Green, liên kết)
  newbuild_pipeline.json    tàu đóng mới, lịch bàn giao, lợi ích kinh tế
  charter_contracts.json    hợp đồng cho thuê từng tàu (mỗi lần tái ký là một dòng, không ghi đè hợp đồng cũ)
  charter_market_rates.json giá thuê định hạn thị trường (USD/ngày) hoặc chỉ số (đúng đơn vị)
  fleet_history.json        quy mô đội tàu theo năm (nếu có)
  vessels_extra.json        IMO, năm đóng bổ sung theo tên tàu
Kiểm: id không trùng, tàu trong hợp đồng/đóng mới hợp lệ, tỷ lệ trong [0,100], ngày đúng định dạng, không cộng trùng.
Không gọi mạng. Chạy: python scripts/build_port_hah.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'port' / 'hah'
OUT = ROOT / 'data' / 'port-hah.js'
DATE = re.compile(r'^\d{4}(-\d{2}(-\d{2})?)?$')


def load(name, default):
    f = SRC / name
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else default


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check(fleet, nb, ct, rates):
    err = []
    ids = [x['vessel_id'] for x in fleet]
    if len(ids) != len(set(ids)):
        err.append('fleet_master trùng vessel_id: ' + ', '.join(sorted({i for i in ids if ids.count(i) > 1})))
    nid = [x['vessel_id'] for x in nb]
    if len(nid) != len(set(nid)):
        err.append('newbuild_pipeline trùng vessel_id')
    cid = [x['contract_id'] for x in ct]
    if len(cid) != len(set(cid)):
        err.append('charter_contracts trùng contract_id')
    for x in fleet + nb + ct:
        for k, v in x.items():
            if k.endswith('_pct') and v is not None and not (num(v) and 0 <= v <= 100):
                err.append(f'{x.get("vessel_id")}: {k}={v!r}')
            if re.search(r'(_date|^start|^end)', k) and isinstance(v, str) and not DATE.match(v):
                err.append(f'{x.get("vessel_id")}: {k}={v!r} sai định dạng')
        if not x.get('source_url') and x in nb + ct:
            err.append(f'{x.get("vessel_id")}: thiếu source_url')
    for c in ct:
        if c.get('start_date') and c.get('end_date') and c['start_date'] > c['end_date']:
            err.append(f'{c["contract_id"]}: start > end')
    by = {}
    for c in ct:
        if c.get('start_date') and c.get('end_date') and c.get('contract_status') != 'unverified':
            by.setdefault(c['vessel_id'], []).append(c)
    for v, cs in by.items():
        cs.sort(key=lambda c: c['start_date'])
        for a, b in zip(cs, cs[1:]):
            if b['start_date'] < a['end_date'] and not (b.get('renewal_status') == 'renewed' and b.get('note')):
                err.append(f'{v}: hợp đồng {a["contract_id"]} và {b["contract_id"]} chồng thời gian (ghi note nếu là tái ký sớm)')
    for r in rates:
        if r.get('unit') == 'USD/day' and not num(r.get('market_rate')):
            err.append('charter_market_rates: USD/day thiếu market_rate')
        if r.get('unit') == 'USD/day' and re.search(r'scfi|ccfi|wci|drewry', str(r.get('source', '')).lower()):
            err.append('charter_market_rates: cước vận tải lẫn vào giá thuê tàu: ' + str(r.get('source')))
    return err


def main() -> int:
    fleet, nb, ct = load('fleet_master.json', []), load('newbuild_pipeline.json', []), load('charter_contracts.json', [])
    rates, hist, extra = load('charter_market_rates.json', []), load('fleet_history.json', []), load('vessels_extra.json', [])
    ex = {e['vessel_name'].upper(): e for e in extra}
    for x in fleet + ct:
        e = ex.get(str(x.get('vessel_name') or x.get('vessel_id')).upper())
        if e:
            for k in ('imo', 'build_year'):
                if x.get(k) is None and e.get(k) is not None:
                    x[k] = e[k]
    errs = check(fleet, nb, ct, rates)
    if errs:
        print('\n'.join(errs))
        return 1
    out = {'fleet': fleet, 'newbuilds': nb, 'contracts': ct, 'rates': rates, 'history': hist}
    OUT.write_text('window.PORT_HAH = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'Đã ghi {OUT.relative_to(ROOT)}: {len(fleet)} tàu, {len(nb)} tàu mới, {len(ct)} hợp đồng, {len(rates)} điểm giá thuê')
    return 0


if __name__ == '__main__':
    sys.exit(main())
