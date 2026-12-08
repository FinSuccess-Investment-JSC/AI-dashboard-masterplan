#!/usr/bin/env python3
"""Thương mại dầu khí liên quan Việt Nam theo mã HS 6 số từ UN Comtrade (08/12/2026, Dầu khí).

API preview công khai (không cần khóa, tối đa 1 kỳ và 500 dòng mỗi lần gọi; nghỉ >= 2,5 giây giữa các lần gọi; quota hết thì chờ).
Ghi data/raw/public/oil-comtrade.json gồm ba phần, số chép nguyên như nguồn báo cáo (khối lượng tịnh kg, trị giá USD):

  vn_m   Việt Nam báo cáo, nhập khẩu (flow M, trị giá CIF), theo tháng và nước đối tác (nước xuất xứ theo khai báo của Việt Nam).
         Việt Nam chỉ có số tháng trên Comtrade đến kỳ trong getDA (hiện 12/2023, công bố 04/2025): độ trễ khoảng 15 tháng.
  mir_m  Mirror theo tháng: nước xuất khẩu báo cáo xuất sang Việt Nam (flow X, partner 704, trị giá FOB). Chỉ có các nước nộp số
         tháng cho Comtrade (Qatar, Brunây chỉ có tháng đến 12/2023) nên KHÔNG phải tổng nhập khẩu của Việt Nam.
  mir_a  Mirror theo năm: mọi nước báo cáo xuất sang Việt Nam (flow X, partner 704), theo năm.

Bảng mã HS (không chồng lấn, HS 2017/2022 không đổi ở các phân nhóm này):
  270900 dầu thô; 271012 dầu nhẹ và chế phẩm (xăng, naphtha); 271019 dầu trung/nặng (dầu hỏa, nhiên liệu bay, diesel, dầu FO,
  dầu nhờn gốc — HS 6 số KHÔNG tách được diesel/jet/FO); 271020 dầu có biodiesel; 271091/271099 dầu thải;
  271111 khí thiên nhiên hóa lỏng (LNG); 271112 propan hóa lỏng; 271113 butan hóa lỏng; 271114 etylen, propylen, butylen,
  butadien; 271119 loại khác (hóa lỏng); 271121 khí thiên nhiên dạng khí; 271129 loại khác dạng khí.

    python scripts/fetch_oil_comtrade.py [--since 2019]

Chạy lại an toàn: kỳ đã có trong file thì bỏ qua (trừ 3 tháng gần nhất của mirror tháng và 2 năm gần nhất của mirror năm, vì
nước báo cáo có thể bổ sung). Lỗi nguồn giữ số cũ; không nội suy, thiếu thì để trống.
"""
import argparse
import datetime as dt
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/oil-comtrade.json'
BASE = 'https://comtradeapi.un.org/public/v1'
UA = {'User-Agent': 'FinSuccess-sector-dashboard/1.0 (public data research script)'}
SLEEP = 6  # preview trả 429 khi gọi dày hơn
HS = {
    '270900': 'Dầu thô', '271012': 'Dầu nhẹ (xăng, naphtha)', '271019': 'Dầu trung/nặng (jet, diesel, FO, dầu gốc)',
    '271020': 'Dầu có biodiesel', '271091': 'Dầu thải (PCB…)', '271099': 'Dầu thải khác',
    '271111': 'LNG', '271112': 'Propan hóa lỏng', '271113': 'Butan hóa lỏng', '271114': 'Etylen, propylen, butylen, butadien',
    '271119': 'Khí hóa lỏng khác', '271121': 'Khí thiên nhiên dạng khí', '271129': 'Khí dạng khí khác',
}
# Việt Nam báo cáo: chỉ nhóm 2711 (tách LNG/propan/butan). Nhóm 2709/2710 không lấy: HS 6 số không tách được diesel/jet/FO
# (cùng 271019) và Hải quan đã có tổng tháng mới hơn.
VN_GROUPS = [['271111', '271112', '271113', '271114', '271119', '271121', '271129']]
MIR_CODES = ['271111', '271112', '271113']
# Nước xuất khẩu LNG/LPG có thể bán cho Việt Nam (mirror tháng chỉ có số của nước nộp số tháng).
EXPORTERS = [36, 96, 360, 458, 842, 634, 566, 512, 784, 702, 598, 24, 12, 818, 226, 604, 780, 578, 156, 410, 392, 764, 608, 120, 262, 682, 414, 124, 643]


def get(url, tries=6):
    wait = 10
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code in (403, 429) and i < tries - 1:  # quota preview: chờ theo Retry-After
                ra = int(e.headers.get('Retry-After') or (60 if e.code == 429 else 900))
                print(f'quota/limit {e.code}, chờ {ra}s', file=sys.stderr, flush=True)
                time.sleep(min(ra + 5, 1800)); continue
            if e.code >= 500 and i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise
    return None


def call(path):
    d = get(f'{BASE}{path}')
    time.sleep(SLEEP)
    if d is None or d.get('error'):
        raise RuntimeError(f'{path}: {d and d.get("error")}')
    rows = d.get('data') or []
    if len(rows) >= 500:
        raise RuntimeError(f'{path}: chạm trần 500 dòng')
    return rows


def tidy(rows, key):
    """Giữ dòng tổng (customs C00, mọi phương thức vận tải, partner2 = 0)."""
    out = []
    for r in rows:
        if r.get('customsCode') != 'C00' or r.get('motCode') != 0 or r.get('partner2Code') != 0:
            continue
        out.append({'hs': r['cmdCode'], key: r[key], 'kg': r.get('netWgt'), 'usd': r.get('primaryValue'),
                    'kg_est': bool(r.get('isNetWgtEstimated')), 'cls': r.get('classificationCode')})
    return out


def months(a, b):
    y, m = a
    while (y, m) <= b:
        yield f'{y}{m:02d}'
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=2019)
    a = ap.parse_args()
    today = dt.date.today()
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    res = {k: dict(old.get(k, {})) for k in ('vn_m', 'mir_m', 'mir_a')}
    names = dict(old.get('names', {}))
    try:
        for kind in ('partnerAreas', 'Reporters'):
            ref = get(f'https://comtradeapi.un.org/files/v1/app/reference/{kind}.json')
            for p in ref.get('results', []):
                names[str(p['id'])] = p['text']
    except Exception as e:  # noqa: BLE001
        print('không tải được bảng tên nước', e, file=sys.stderr)

    def save():
        out = {'source': 'UN Comtrade (API preview công khai)', 'url': 'https://comtradeplus.un.org/', 'captured': today.isoformat(),
               'hs': HS, 'units': {'kg': 'kg khối lượng tịnh', 'usd': 'USD (nhập khẩu CIF, xuất khẩu FOB theo quy ước Comtrade)'},
               'vn_avail': res_meta.get('vn_avail'), 'names': names,
               'vn_m': dict(sorted(res['vn_m'].items())), 'mir_m': dict(sorted(res['mir_m'].items())), 'mir_a': dict(sorted(res['mir_a'].items()))}
        OUT.parent.mkdir(parents=True, exist_ok=True)
        with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')

    res_meta = {'vn_avail': old.get('vn_avail')}
    # 1) Việt Nam báo cáo, nhập khẩu theo tháng
    try:
        da = get(f'{BASE}/getDA/C/M/HS?reporterCode=704')['data']
        per = sorted(str(x['period']) for x in da if int(str(x['period'])[:4]) >= a.since)
        res_meta['vn_avail'] = {'first': per[0] if per else None, 'last': per[-1] if per else None,
                                'released': max((x.get('lastReleased') or '')[:10] for x in da)}
        time.sleep(SLEEP)
    except Exception as e:  # noqa: BLE001
        print('getDA lỗi', e, file=sys.stderr); per = []
    for p in per:
        if p in res['vn_m']:
            continue
        try:
            rows = []
            for g in VN_GROUPS:
                rows += tidy(call(f'/preview/C/M/HS?reporterCode=704&period={p}&cmdCode={",".join(g)}&flowCode=M'), 'partnerCode')
            res['vn_m'][p] = rows
            print('vn', p, len(rows), flush=True)
        except Exception as e:  # noqa: BLE001
            print('vn lỗi', p, e, file=sys.stderr)
        save()
    # 2) Mirror theo tháng (nước xuất khẩu báo cáo)
    last = (today.year, today.month - 1) if today.month > 1 else (today.year - 1, 12)
    recent = set(list(months((2023, 1), last))[-3:])
    for p in months((max(a.since, 2022), 1), last):
        if p in res['mir_m'] and p not in recent:
            continue
        try:
            rows = tidy(call(f'/preview/C/M/HS?reporterCode={",".join(map(str, EXPORTERS))}&period={p}&cmdCode={",".join(MIR_CODES)}&flowCode=X&partnerCode=704'), 'reporterCode')
            if rows or p not in res['mir_m']:
                res['mir_m'][p] = rows
            print('mir', p, len(rows), flush=True)
        except Exception as e:  # noqa: BLE001
            print('mir lỗi', p, e, file=sys.stderr)
        save()
    # 3) Mirror theo năm (mọi nước báo cáo)
    for y in range(max(a.since, 2019), today.year):
        if str(y) in res['mir_a'] and y < today.year - 2:
            continue
        try:
            rows = tidy(call(f'/preview/C/A/HS?period={y}&cmdCode={",".join(MIR_CODES)}&flowCode=X&partnerCode=704'), 'reporterCode')
            if rows or str(y) not in res['mir_a']:
                res['mir_a'][str(y)] = rows
            print('mir_a', y, len(rows), flush=True)
        except Exception as e:  # noqa: BLE001
            print('mir_a lỗi', y, e, file=sys.stderr)
        save()
    save()


if __name__ == '__main__':
    main()
