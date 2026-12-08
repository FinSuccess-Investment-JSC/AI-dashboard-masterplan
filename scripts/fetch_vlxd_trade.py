#!/usr/bin/env python3
"""Thương mại vật liệu xây dựng (nhựa đường, kính, gạch ốp lát, soda) cho dashboard VLXD (08/12/2026).

Tải số thô, KHÔNG tính toán (phần dẫn xuất nằm ở scripts/build_vlxd_trade.py). Ba nguồn, ghi ở data/raw/vlxd-trade/:

  comtrade-vn.json      UN Comtrade (API preview công khai, không cần khóa), Việt Nam báo cáo (reporter 704), flow M và X,
                        mọi đối tác (partner 0 = World và từng nước), theo tháng. Việt Nam chỉ có số tháng 2019-01 → 2023-12
                        (độ trễ rất lớn; từ 2024-01 chưa có trên Comtrade). Mỗi lần chạy thăm dò 2 tháng ngay sau tháng cuối có số.
  comtrade-mirror.json  Mirror: nước XUẤT KHẨU báo cáo xuất sang Việt Nam (reporter = Singapore, Thái Lan, Trung Quốc, Hàn Quốc,
                        Malaysia, Indonesia, Ấn Độ, Nhật Bản; partner 704, flow X). Chuỗi RIÊNG, không phải số nhập khẩu của VN.
  nso-annual.json       Cổng XNK Cục Thống kê (xnkhh.nso.gov.vn), THEO NĂM (2019-2024), mã HS 6 số x nước, nhập khẩu và xuất khẩu.
                        Cổng chỉ có trị giá USD (cột lượng để trống), mới nhất là năm 2024; không có số tháng.

    python scripts/fetch_vlxd_trade.py [--only comtrade|mirror|nso] [--since 2019] [--recheck 3]

Chạy lại an toàn (incremental): kỳ đã có trong cache bỏ qua, trừ `--recheck` tháng cuối có số (bắt bản sửa) và thăm dò tháng kế tiếp.
Lỗi nguồn thì giữ số cũ; thiếu thì để trống, không nội suy, không điền bằng mirror.
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/vlxd-trade'
BASE = 'https://comtradeapi.un.org/public/v1/preview/C/M/HS'
UA = {'User-Agent': 'FinSuccess-sector-dashboard/1.0 (public data research script)'}
SLEEP = 1.5

# Mã HS cần lấy (HS4 và HS6 khác cấp, không cộng với nhau). 6907/6908: HS2017 có 6907 (gạch không tráng men) + 6908 (có tráng men);
# HS2022 gộp thành 6907 và tách 690721-690740, bỏ 6908 → chuỗi liền mạch cả hai giai đoạn cần 6907+6908.
HS = ['271320', '7005', '700510', '700521', '700529', '700530', '7003', '7004', '7007', '7008', '283620',
      '6907', '6908', '690721', '690722', '690723', '690730', '690740', '6904', '6905', '6910']
CMD = ','.join(HS)
# Nước xuất khẩu làm mirror (Comtrade reporter). Đài Loan không phải reporter Comtrade (nằm trong 490 "Other Asia nes" ở phía đối tác).
MIRROR = {702: 'Singapore', 764: 'Thái Lan', 156: 'Trung Quốc', 410: 'Hàn Quốc', 458: 'Malaysia', 360: 'Indonesia', 699: 'Ấn Độ', 392: 'Nhật Bản', 490: 'Other Asia nes (Đài Loan)'}
# Cột lưu: flow, cmd, partner, primaryValue, netWgt, qty, qtyUnitCode, classification, isReported, isAggregate, isQtyEstimated, isNetWgtEstimated
COLS = ['reporter', 'flow', 'cmd', 'partner', 'value_usd', 'net_kg', 'qty', 'qty_unit', 'cls', 'is_reported', 'is_aggregate', 'qty_est', 'wgt_est']


def periods(since, until=None):
    y, m = since, 1
    end = until or dt.date.today()
    while (y, m) <= (end.year, end.month):
        yield f'{y}{m:02d}'
        m += 1
        if m == 13:
            y, m = y + 1, 1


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
                time.sleep(min(ra + 5, 1800))
                continue
            if e.code >= 500 and i < tries - 1:
                time.sleep(wait)
                wait *= 2
                continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if i < tries - 1:
                time.sleep(wait)
                wait *= 2
                continue
            raise
    return None


def call(reporter, period, flow, partner=None):
    q = {'reporterCode': reporter, 'period': period, 'cmdCode': CMD, 'flowCode': flow}
    if partner is not None:
        q['partnerCode'] = partner
    d = get(BASE + '?' + urllib.parse.urlencode(q, safe=','))
    time.sleep(SLEEP)
    if d is None or d.get('error'):
        raise RuntimeError(f'{reporter} {period}: {d and d.get("error")}')
    rows = d.get('data') or []
    if len(rows) >= 500:
        raise RuntimeError(f'{reporter} {period}: chạm trần 500 dòng, cần tách theo mã')
    out = []
    for r in rows:
        if r.get('customsCode') not in (None, 'C00') or r.get('motCode') not in (None, 0) or r.get('partner2Code') not in (None, 0):
            continue  # chỉ lấy dòng tổng (không tách hải quan/vận tải/nước thứ hai)
        out.append([r['reporterCode'], r['flowCode'], r['cmdCode'], r['partnerCode'], r.get('primaryValue'), r.get('netWgt'), r.get('qty'), r.get('qtyUnitCode'),
                    r.get('classificationCode'), r.get('isReported'), r.get('isAggregate'), r.get('isQtyEstimated'), r.get('isNetWgtEstimated')])
    return out


def load(p, default):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def save(p, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def sync(store, key, reporter, since, recheck, flows, partner, path):
    """Incremental theo kỳ: store['rows'][key][period] = [dòng]; store['empty'][key] = kỳ đã thăm dò mà nguồn chưa có."""
    rows = store.setdefault('rows', {}).setdefault(key, {})
    empty = store.setdefault('empty', {}).setdefault(key, {})
    today = dt.date.today().isoformat()
    have = sorted(rows)
    last = have[-1] if have else None
    redo = set(have[-recheck:]) if recheck else set()
    miss = 0
    for p in periods(since):
        if p in rows and p not in redo:
            continue
        if p in empty and empty[p] != today and last and p <= last:
            continue  # tháng trống nằm giữa dải có số: không hỏi lại mỗi lần
        if last and p > last and miss >= 3:
            break  # đã thăm dò 3 kỳ liên tiếp sau kỳ cuối mà vẫn trống
        if not last and miss >= 12:
            break  # chưa từng có số: dừng sau 12 kỳ trống liên tiếp
        try:
            data = []
            for f in flows:
                data += call(reporter, p, f, partner)
        except Exception as e:  # lỗi mạng/nguồn: giữ số cũ
            print(f'  {key} {p}: lỗi {e}', file=sys.stderr, flush=True)
            continue
        if data:
            rows[p] = data
            empty.pop(p, None)
            last = max(last or p, p)
            miss = 0
            print(f'  {key} {p}: {len(data)} dòng', flush=True)
        else:
            empty[p] = today
            if not last or p > last:
                miss += 1
            if p in rows and p in redo:
                pass  # nguồn rút số: giữ số cũ, ghi chú ở empty
            print(f'  {key} {p}: trống', flush=True)
        save(path, store)  # ghi từng kỳ để ngắt giữa chừng không mất số
    store['fetched'] = today


def fetch_vn(since, recheck):
    p = RAW / 'comtrade-vn.json'
    st = load(p, {'cols': COLS, 'hs': HS, 'note': 'UN Comtrade preview, reporter 704 (Việt Nam báo cáo), flow M/X, mọi đối tác; value_usd = primaryValue (nhập khẩu CIF, xuất khẩu FOB); net_kg = netWgt (kg)'})
    sync(st, 'vn', 704, since, recheck, ['M,X'], None, p)
    save(p, st)


def fetch_mirror(since, recheck):
    # Một lần gọi cho mọi nước xuất khẩu (reporterCode dạng CSV), partner 704, flow X: vài chục dòng mỗi kỳ.
    p = RAW / 'comtrade-mirror.json'
    st = load(p, {'cols': COLS, 'hs': HS, 'reporters': {str(k): v for k, v in MIRROR.items()},
                  'note': 'UN Comtrade preview, reporter = nước xuất khẩu, partner 704, flow X (FOB). KHÔNG phải số nhập khẩu của Việt Nam.'})
    sync(st, 'all', ','.join(str(k) for k in MIRROR), since, recheck, ['X'], 704, p)
    save(p, st)


def fetch_refs():
    """Danh mục nước đối tác và đơn vị lượng của Comtrade (file tĩnh công khai), để build đổi mã sang tên."""
    p = RAW / 'comtrade-refs.json'
    if p.exists() and p.stat().st_mtime > time.time() - 90 * 86400:
        return
    base = 'https://comtradeapi.un.org/files/v1/app/reference/'
    with urllib.request.urlopen(urllib.request.Request(base + 'partnerAreas.json', headers=UA), timeout=60) as r:
        pa = json.loads(r.read().decode('utf-8-sig', 'replace'))['results']
    with urllib.request.urlopen(urllib.request.Request(base + 'QuantityUnits.json', headers=UA), timeout=60) as r:
        qu = json.loads(r.read().decode('utf-8-sig', 'replace'))['results']
    save(p, {'partners': {str(x['PartnerCode']): {'name': x['PartnerDesc'].strip(), 'iso3': x.get('PartnerCodeIsoAlpha3'), 'group': x.get('isGroup')} for x in pa},
             'qty_units': {str(x['qtyCode']): {'abbr': x['qtyAbbr'], 'desc': x['qtyDescription']} for x in qu}})


# ---- Cổng XNK Cục Thống kê (theo năm) ----
NSO = 'https://xnkhh.nso.gov.vn/'


def curl(*a, tries=4):
    # urllib không phân giải được tên miền này trên máy dev (Windows); curl chạy ổn, thử lại khi DNS chập chờn (exit 6/7/28).
    cmd = ['curl', '-s', '-m', '120', '-c', str(RAW / '.nso-cookie'), '-b', str(RAW / '.nso-cookie'), *a]
    for i in range(tries):
        r = subprocess.run(cmd, capture_output=True)
        if r.returncode == 0:
            return r.stdout.decode('utf-8', 'replace')
        time.sleep(5 * (i + 1))
    raise RuntimeError(f'curl lỗi {r.returncode}: {a[-1]}')


def nso_parse(html):
    yrs = re.findall(r'Năm (\d{4})', html)
    out = []
    for tr in re.findall(r'<tr><td align=.left. >(.*?)</tr>', html, re.S):
        cells = [re.sub(r'<[^>]+>|&nbsp;', '', c).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', '<td>' + tr, re.S)]
        if len(cells) < 3 + 2 * len(yrs):
            continue
        name, hs, unit = cells[0], cells[1], cells[2]
        vals = {}
        for i, y in enumerate(yrs):
            q, v = cells[3 + 2 * i], cells[4 + 2 * i]
            vals[y] = [float(q) if q else None, float(v) if v else None]
        out.append([name, hs, unit, vals])
    return yrs, out


def fetch_nso():
    p = RAW / 'nso-annual.json'
    RAW.mkdir(parents=True, exist_ok=True)
    h = curl(NSO)
    avail = sorted(set(int(x) for x in re.findall(r'name="CBLnam:\d+" value="(\d{4})"', h)))
    years = [y for y in avail if y >= 2019]
    ordered = sorted(years, reverse=True)
    groups = [['271320', '7005', '7003', '7004', '7007'], ['7008', '283620', '6907', '6908', '6904'], ['6905', '6910']]
    st = {'source': 'Cổng XNK Tổng cục/Cục Thống kê https://xnkhh.nso.gov.vn/', 'unit': 'USD (cột lượng của cổng để trống)', 'years': years, 'rows': {'M': [], 'X': []}, 'fetched': dt.date.today().isoformat()}
    for flow in ('M', 'X'):
        for g in groups:
            hh = curl(NSO)
            hid = lambda n: re.search(r'id="%s" value="([^"]*)"' % n, hh).group(1)  # noqa: E731
            f = {'__VIEWSTATE': hid('__VIEWSTATE'), '__VIEWSTATEGENERATOR': hid('__VIEWSTATEGENERATOR'), '__EVENTVALIDATION': hid('__EVENTVALIDATION'),
                 'RBbang': 'N' if flow == 'M' else 'X', 'DDDVT': '1', 'RBkieuhienthi': 'NC', 'DDnuoc1': 'A', 'DDHS': '6', 'BtSearch': 'Thực hiện'}
            for i, c in enumerate(g, 1):
                f[f'TxtHS{i}'] = c
            for i, y in enumerate(ordered):
                f[f'CBLnam:{i}'] = str(y)
            tmp = RAW / '.nso-post'
            tmp.write_text(urllib.parse.urlencode(f), encoding='utf-8')
            html = curl('-X', 'POST', '--data', f'@{tmp}', NSO)
            tmp.unlink(missing_ok=True)
            yrs, rows = nso_parse(html)
            print(f'  nso {flow} {g}: {len(rows)} dòng, năm {yrs}', flush=True)
            if not rows:
                raise RuntimeError(f'nso {flow} {g}: không có dòng')
            st['rows'][flow] += rows
        time.sleep(1)
    for f in ('.nso-cookie',):
        (RAW / f).unlink(missing_ok=True)
    save(p, st)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', choices=['comtrade', 'mirror', 'nso'])
    ap.add_argument('--since', type=int, default=2019)
    ap.add_argument('--recheck', type=int, default=3)
    a = ap.parse_args()
    if a.only in (None, 'comtrade', 'mirror'):
        fetch_refs()
    if a.only in (None, 'comtrade'):
        fetch_vn(a.since, a.recheck)
    if a.only in (None, 'mirror'):
        fetch_mirror(a.since, a.recheck)
    if a.only in (None, 'nso'):
        fetch_nso()


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
