"""Ghi report_dates cho ngân hàng vào market.json từ _created của fs_bank_vndirect.json (fetch_cycle_market không lấy được: BCTC ngân hàng
dùng endpoint model khác). Cùng quy tắc bulk_load với fetch_power_cycle_market.report_dates. Chạy lại sau mỗi lần fetch_cycle_market bank."""
import json, datetime as dt
from pathlib import Path
R = Path('data/raw/cycle/bank')
raw = json.loads((R / 'fs_bank_vndirect.json').read_text(encoding='utf8'))['quarter']
mk = json.loads((R / 'market.json').read_text(encoding='utf8'))
rd = {}
for t, q in raw.items():
    res = {}
    for fd, v in q.items():
        key = f"{fd[:4]}Q{(int(fd[5:7]) - 1) // 3 + 1}"
        res[key] = {'fiscalDate': fd, 'createdDate': (v.get('_created') or '')[:10] or None, 'modifiedDate': None}
    cnt = {}
    for v in res.values(): cnt[v['createdDate']] = cnt.get(v['createdDate'], 0) + 1
    for v in res.values():
        c, f = v['createdDate'], dt.date.fromisoformat(v['fiscalDate'])
        lag = (dt.date.fromisoformat(c) - f).days if c else None
        v['lag_days'] = lag
        v['bulk_load'] = bool(c is None or cnt[c] >= 4 or lag < 10 or lag > 120)
    rd[t] = dict(sorted(res.items()))
mk['report_dates'] = {**mk.get('report_dates', {}), **rd}
mk.setdefault('meta', {})['bank_report_dates'] = 'createdDate lấy từ _created của VNDirect finfo financial_statements (data/raw/cycle/bank/fs_bank_vndirect.json)'
(R / 'market.json').write_text(json.dumps(mk, ensure_ascii=False), encoding='utf8')
print({t: sum(1 for v in x.values() if not v['bulk_load']) for t, x in list(rd.items())[:5]}, 'non-bulk of', len(next(iter(rd.values()))))
