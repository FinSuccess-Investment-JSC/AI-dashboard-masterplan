#!/usr/bin/env python3
"""Dầu khí › Bức tranh ngành › 03 Dầu thô toàn cầu: dữ liệu bổ sung cho app/oil-crude.js (08/12/2026).

Chỉ nguồn công khai, miễn phí, không cần API key (giống scripts/update_daily.py và scripts/steo_capacity.py):
  · EIA STEO bản mới nhất (https://www.eia.gov/outlooks/steo/xls/STEO_m.xlsx): theo tháng
      - cung tổng chất lỏng (3atab, 3btab, 3ctab: papr_*) và dầu thô (3atab, 3dtab: copr_*) theo nhóm và nước;
      - cầu (3etab: patc_*) theo nhóm OECD/ngoài OECD và khu vực;
      - Brent, WTI bình quân tháng (2tab).
    Tháng ≤ "Last Historical Month" (sheet Dates) là số lịch sử (EIA ước tính, có thể sửa ở bản sau), tháng sau đó là DỰ BÁO.
  · EIA STEO các bản cũ (https://www.eia.gov/outlooks/steo/archives/<mmmYY>_base.xlsx): mỗi bản (vintage) lưu bình quân
    năm theo số ngày của cung, cầu, cân bằng thế giới và Brent cho từng năm mục tiêu. Bản cũ không đổi nên đã có thì không tải lại.
  · EIA Petroleum (dnav hist_xls): tồn kho SPR tuần (WCSSTUS1); sản lượng dầu thô theo bang tháng (PSM: MCRFP*);
    số giàn khoan dầu đang hoạt động tháng (E_ERTRRO_XR0_NUS_C, số Baker Hughes do EIA công bố lại).
  · CFTC Disaggregated Futures-only, hợp đồng 067651 WTI (scripts/cftc_positions.py): managed money long/short/spreading và open interest.

Nguồn lỗi thì giữ khối cũ của nguồn đó (không ghi rỗng). Ghi data/oil-crude.json và data/oil-crude.js (window.OIL_CRUDE), dòng LF.
Chạy lại được: python scripts/build_oil_crude.py [--skip-vintages] [--vintages 36]
"""
from __future__ import annotations

import argparse
import calendar
import datetime as dt
import hashlib
import io
import json
import re
import sys
import time
from pathlib import Path

import openpyxl
import requests
import xlrd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cftc_positions import URL as CFTC_URL, parse_archive as parse_cftc  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON, OUT_JS = ROOT / 'data' / 'oil-crude.json', ROOT / 'data' / 'oil-crude.js'
UA = {'User-Agent': 'FinSuccessDashboard/2.0 (public data research)'}
STEO_URL = 'https://www.eia.gov/outlooks/steo/xls/STEO_m.xlsx'
STEO_ARCHIVE = 'https://www.eia.gov/outlooks/steo/archives/{tag}_base.xlsx'
EIA_XLS = 'https://www.eia.gov/dnav/pet/hist_xls/{code}{f}.xls'
MONTHS = {name: i for i, name in enumerate(calendar.month_abbr) if name}

# Cung tổng chất lỏng (petroleum and other liquids). Mỗi khóa: (sheet, mã). Nhóm cộng không chồng nhau trong từng chế độ.
SUPPLY_LIQ = {'WD': ('3atab', 'papr_world'), 'OPEC': ('3atab', 'papr_opec'), 'NONOPEC': ('3atab', 'papr_nonopec'),
              'OPECPLUS': ('3ctab', 'papr_opecplus'),
              'US': ('3btab', 'papr_US'), 'RS': ('3btab', 'papr_RS'), 'SA': ('3ctab', 'papr_sa'), 'CA': ('3btab', 'papr_CA'),
              'IZ': ('3ctab', 'papr_iz'), 'AE': ('3btab', 'papr_tc'), 'CH': ('3btab', 'papr_CH'), 'BR': ('3btab', 'papr_BR'),
              'IR': ('3ctab', 'papr_IR'), 'KU': ('3ctab', 'papr_ku'), 'KZ': ('3btab', 'papr_KZ'), 'NO': ('3btab', 'papr_NO')}
# Dầu thô: EIA chỉ tách dầu thô cho thế giới, OPEC/ngoài OPEC (3atab), Mỹ và các nước OPEC+ (3dtab).
SUPPLY_CRUDE = {'WD': ('3atab', 'copr_world'), 'OPEC': ('3atab', 'copr_opec'), 'NONOPEC': ('3atab', 'copr_nonopec'),
                'OPECPLUS': ('3dtab', 'copr_opecplus'),
                'US': ('3dtab', 'coprpus'), 'RS': ('3dtab', 'copr_rs'), 'SA': ('3dtab', 'copr_sa'), 'IZ': ('3dtab', 'copr_iz'),
                'IR': ('3dtab', 'copr_IR'), 'KU': ('3dtab', 'copr_ku'), 'KZ': ('3dtab', 'copr_kz')}
DEMAND = {'WD': ('3etab', 'patc_world'), 'OECD': ('3etab', 'patc_oecd'), 'NONOECD': ('3etab', 'patc_non_oecd'),
          'US': ('3etab', 'patc_us'), 'CH': ('3etab', 'patc_ch'), 'IN': ('3etab', 'patc_in'), 'JA': ('3etab', 'patc_ja'),
          'EU': ('3etab', 'patc_r03'), 'ME': ('3etab', 'patc_r05'), 'EA': ('3etab', 'patc_r04'), 'LA': ('3etab', 'patc_r02'),
          'AF': ('3etab', 'patc_r06')}
PRICES = {'brent': ('2tab', 'BREPUUS'), 'wti': ('2tab', 'WTIPUUS')}
NAMES = {'WD': 'Thế giới', 'OPEC': 'OPEC', 'NONOPEC': 'Ngoài OPEC', 'OPECPLUS': 'OPEC+', 'OECD': 'OECD', 'NONOECD': 'Ngoài OECD',
         'US': 'Mỹ', 'RS': 'Nga', 'SA': 'Ả Rập Xê Út', 'CA': 'Canada', 'IZ': 'Iraq', 'AE': 'UAE', 'CH': 'Trung Quốc', 'BR': 'Brazil',
         'IR': 'Iran', 'KU': 'Kuwait', 'KZ': 'Kazakhstan', 'NO': 'Na Uy', 'IN': 'Ấn Độ', 'JA': 'Nhật Bản', 'EU': 'Châu Âu',
         'ME': 'Trung Đông', 'EA': 'Nga & Á-Âu', 'LA': 'Trung & Nam Mỹ', 'AF': 'Châu Phi'}
US_REGIONS = {'US': 'MCRFPUS2', 'TX': 'MCRFPTX2', 'NM': 'MCRFPNM2', 'GOM': 'MCRFP3FM2', 'ND': 'MCRFPND2', 'AK': 'MCRFPAK2'}


def get(url: str, timeout: int = 60) -> bytes:
    r = requests.get(url, headers=UA, timeout=timeout)
    r.raise_for_status()
    if len(r.content) > 40_000_000:
        raise ValueError('response too large')
    return r.content


def month_days(ym: str) -> int:
    y, m = map(int, ym.split('-'))
    return calendar.monthrange(y, m)[1]


# ---------------- EIA STEO ----------------
def steo_meta(book) -> dict:
    """Issue month, last historical month and analysis-completion date from sheet Dates."""
    info = {}
    for row in book['Dates'].iter_rows(values_only=True, max_row=12):
        k = str(row[0] or '')
        if k.startswith('Forecast Month'):
            m = re.match(r'([A-Za-z]+)\s+(\d{4})', str(row[3]).strip())
            info['issue'] = f'{int(m[2]):04d}-{MONTHS[m[1][:3]]:02d}'
        elif k.startswith('Modeling and analysis completion'):
            v = row[3]
            if isinstance(v, dt.datetime):
                info['analysis_date'] = v.date().isoformat()
            else:
                m = re.search(r'([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})', str(v))
                if m:
                    info['analysis_date'] = dt.date(int(m[3]), MONTHS[m[1][:3]], int(m[2])).isoformat()
        elif k.startswith('Last Historical Month'):
            v = int(row[3])
            info['last_hist'] = f'{v // 100:04d}-{v % 100:02d}'
    if not {'issue', 'last_hist'} <= set(info):
        raise ValueError('STEO Dates sheet incomplete')
    return info


def sheet_series(book, tab: str, codes: set[str]) -> tuple[dict, dict]:
    """→ ({code: {ym: value}}, cols). Lấy dòng đầu tiên của mỗi mã (3atab lặp dòng tổng thế giới)."""
    sheet = book[tab]
    year, cols = None, {}
    for col in range(3, sheet.max_column + 1):
        h = sheet.cell(3, col).value
        if isinstance(h, (int, float)):
            year = int(h)
        mo = MONTHS.get(str(sheet.cell(4, col).value or '')[:3])
        if year and mo:
            cols[col] = f'{year:04d}-{mo:02d}'
    out = {}
    for row in sheet.iter_rows():
        code = row[0].value
        if code in codes and code not in out:
            vals = {}
            for col, ym in cols.items():
                v = row[col - 1].value if col - 1 < len(row) else None
                if isinstance(v, (int, float)):
                    vals[ym] = float(v)
            out[code] = vals
    return out, cols


def read_group(book, spec: dict, lo: float, hi: float) -> dict:
    by_tab = {}
    for key, (tab, code) in spec.items():
        by_tab.setdefault(tab, set()).add(code)
    found = {}
    for tab, codes in by_tab.items():
        if tab not in book.sheetnames:
            raise ValueError(f'STEO {tab} missing')
        s, _ = sheet_series(book, tab, codes)
        found.update({(tab, c): v for c, v in s.items()})
    out = {}
    for key, tc in spec.items():
        if tc not in found:
            raise ValueError(f'STEO series missing: {tc}')
        for ym, v in found[tc].items():
            if not lo <= v <= hi:
                raise ValueError(f'STEO value out of range {tc} {ym}: {v}')
        out[key] = found[tc]
    return out


def to_arrays(months: list[str], group: dict) -> dict:
    return {k: [round(v[m], 3) if m in v else None for m in months] for k, v in group.items()}


def parse_steo(raw: bytes) -> dict:
    book = openpyxl.load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    meta = steo_meta(book)
    liq = read_group(book, SUPPLY_LIQ, 0, 130)
    crude = read_group(book, SUPPLY_CRUDE, 0, 110)
    dem = read_group(book, DEMAND, 0, 130)
    px = read_group(book, PRICES, 1, 400)
    months = sorted(set(liq['WD']) & set(dem['WD']))
    if len(months) < 48:
        raise ValueError('STEO monthly history too short')
    # Kiểm định danh: cung thế giới 3atab = tổng OPEC + ngoài OPEC (sai số làm tròn).
    for m in months:
        s = liq['OPEC'].get(m, 0) + liq['NONOPEC'].get(m, 0)
        if abs(s - liq['WD'][m]) > 0.05:
            raise ValueError(f'STEO OPEC + non-OPEC != world at {m}')
    return {'issue': meta['issue'], 'analysis_date': meta.get('analysis_date'), 'last_hist': meta['last_hist'],
            'source_url': STEO_URL, 'months': months,
            'supply_liq': to_arrays(months, liq), 'supply_crude': to_arrays(months, crude),
            'demand': to_arrays(months, dem), 'prices': to_arrays(months, px),
            'raw_sha256': hashlib.sha256(raw).hexdigest()}


def annual_targets(book) -> tuple[dict, dict]:
    """Bình quân năm theo số ngày của cung, cầu (3atab) và Brent (2tab, bình quân tháng theo số ngày) cho mỗi năm đủ 12 tháng."""
    meta = steo_meta(book)
    s, _ = sheet_series(book, '3atab', {'papr_world', 'patc_world'})
    p, _ = sheet_series(book, '2tab', {'BREPUUS'})
    if not s.get('papr_world') or not s.get('patc_world'):
        raise ValueError('STEO world balance missing')
    out = {}
    years = sorted({m[:4] for m in s['papr_world']})
    for y in years:
        ms = [f'{y}-{i:02d}' for i in range(1, 13)]
        if not all(m in s['papr_world'] and m in s['patc_world'] for m in ms):
            continue
        w = [month_days(m) for m in ms]
        tw = sum(w)
        sup = sum(s['papr_world'][m] * d for m, d in zip(ms, w)) / tw
        dem = sum(s['patc_world'][m] * d for m, d in zip(ms, w)) / tw
        row = {'supply': round(sup, 3), 'demand': round(dem, 3), 'balance': round(sup - dem, 3),
               'hist_months': sum(1 for m in ms if m <= meta['last_hist'])}
        if p.get('BREPUUS') and all(m in p['BREPUUS'] for m in ms):
            row['brent'] = round(sum(p['BREPUUS'][m] * d for m, d in zip(ms, w)) / tw, 2)
        out[y] = row
    return meta, out


def vintage_tags(issue: str, n: int) -> list[tuple[str, str]]:
    y, m = map(int, issue.split('-'))
    tags = []
    for _ in range(n):
        tags.append((f'{y:04d}-{m:02d}', f'{calendar.month_abbr[m].lower()}{y % 100:02d}'))
        m -= 1
        if not m:
            y, m = y - 1, 12
    return tags


def load_vintages(issue: str, n: int, old: list | None) -> list:
    have = {v['vintage']: v for v in (old or []) if v.get('vintage')}
    out = []
    for vintage, tag in vintage_tags(issue, n):
        if vintage in have:
            out.append(have[vintage])
            continue
        url = STEO_ARCHIVE.format(tag=tag)
        try:
            raw = get(url)
            meta, targets = annual_targets(openpyxl.load_workbook(io.BytesIO(raw), read_only=True, data_only=True))
            if meta['issue'] != vintage:
                raise ValueError(f'archive identity {meta["issue"]} != {vintage}')
            out.append({'vintage': vintage, 'release_date': meta.get('analysis_date'), 'release_date_kind': 'analysis completion (sheet Dates)',
                        'last_hist': meta['last_hist'], 'source_url': url, 'targets': targets})
            print('  STEO', vintage, 'OK', flush=True)
        except Exception as exc:  # bản lỗi thì bỏ qua (không bịa), lần sau thử lại
            print('  STEO', vintage, 'ERROR', str(exc)[:160], flush=True)
        time.sleep(1.0)
    return sorted(out, key=lambda v: v['vintage'])


# ---------------- EIA dnav ----------------
def eia_series(code: str, freq: str, unit_hint: str, scale: float, since: str) -> list:
    raw = get(EIA_XLS.format(code=code, f=freq))
    w = xlrd.open_workbook(file_contents=raw)
    sh = w.sheet_by_index(1)
    if str(sh.cell_value(1, 1)).upper() != code.upper():
        raise ValueError(f'EIA identity mismatch {code}')
    if unit_hint.lower() not in str(sh.cell_value(2, 1)).lower():
        raise ValueError(f'EIA unit mismatch {code}')
    rows = []
    for i in range(3, sh.nrows):
        d, v = sh.cell_value(i, 0), sh.cell_value(i, 1)
        if not isinstance(d, (int, float)) or not isinstance(v, (int, float)):
            continue
        day = xlrd.xldate_as_datetime(d, w.datemode).date().isoformat()
        if day < since:
            continue
        if v < 0:
            raise ValueError(f'negative EIA value {code}')
        rows.append([day if freq == 'w' else day[:7], round(v * scale, 4)])
    if len(rows) < 60 or len({r[0] for r in rows}) != len(rows):
        raise ValueError(f'EIA series short/duplicated {code}')
    return rows


def load_spr() -> dict:
    rows = eia_series('WCSSTUS1', 'w', 'Thousand Barrels', 0.001, '2010-01-01')
    return {'source_url': EIA_XLS.format(code='WCSSTUS1', f='w'), 'unit': 'triệu thùng', 'frequency': 'tuần (thứ Sáu)',
            'series': 'WCSSTUS1 Weekly U.S. Ending Stocks of Crude Oil in SPR', 'records': rows}


def load_rigs() -> dict:
    rows = eia_series('E_ERTRRO_XR0_NUS_C', 'm', 'Count', 1, '2010-01-01')
    return {'source_url': EIA_XLS.format(code='E_ERTRRO_XR0_NUS_C', f='m'), 'unit': 'giàn', 'frequency': 'tháng',
            'series': 'E_ERTRRO_XR0_NUS_C U.S. Crude Oil Rotary Rigs in Operation (Baker Hughes, EIA công bố lại)', 'records': rows}


def load_us_regions() -> dict:
    series = {}
    for key, code in US_REGIONS.items():
        series[key] = dict(eia_series(code, 'm', 'Thousand Barrels per Day', 0.001, '2015-01-01'))
        time.sleep(0.5)
    months = sorted(set(series['US']))
    # Các vùng con không vượt tổng Mỹ
    for m in months:
        parts = sum(series[k].get(m, 0) for k in series if k != 'US')
        if parts > series['US'][m] + 0.01:
            raise ValueError(f'US regions exceed total at {m}')
    return {'source_url': 'https://www.eia.gov/dnav/pet/pet_crd_crpdn_adc_mbblpd_m.htm', 'unit': 'triệu thùng/ngày', 'frequency': 'tháng',
            'codes': US_REGIONS, 'months': months,
            'series': {k: [v.get(m) for m in months] for k, v in series.items()}}


# ---------------- CFTC ----------------
def load_cftc(old: dict | None) -> dict:
    now = dt.date.today()
    old_rec = (old or {}).get('records') or []
    first = min((int(r[0][:4]) for r in old_rec), default=now.year)
    years = list(range(2015, now.year + 1)) if first > 2015 else [now.year - 1, now.year]
    keep = [r for r in old_rec if int(r[0][:4]) not in years]
    rows = []
    for y in years:
        raw = get(CFTC_URL.format(year=y))
        for r in parse_cftc(raw, y):
            if 'oi' not in r:
                raise ValueError('CFTC open interest missing')
            rows.append([r['date'], r['long'], r['short'], r.get('spread'), r['oi']])
        time.sleep(0.5)
    rec = sorted(keep + rows, key=lambda r: r[0])
    if len({r[0] for r in rec}) != len(rec):
        raise ValueError('CFTC duplicate weeks')
    return {'source_url': 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/HistoricalCompressed/index.htm',
            'report': 'Disaggregated Futures-only (không gồm quyền chọn)', 'contract': '067651 WTI-PHYSICAL, NYMEX',
            'fields': ['date', 'mm_long', 'mm_short', 'mm_spread', 'open_interest'], 'unit': 'hợp đồng', 'records': rec}


def curve_snapshots(old: dict | None) -> dict:
    """Tích lũy đường cong WTI hằng ngày từ SECTOR_DAILY.wti_curve (scripts/update_daily.py, Yahoo Finance, giá đóng cửa từng hợp đồng
    cùng một ngày giao dịch). Yahoo không trả lịch sử hợp đồng đã đáo hạn nên không dựng ngược được M1–M12 quá khứ: chuỗi chênh lệch
    kỳ hạn bắt đầu từ ngày job này chạy lần đầu (08/12/2026) và dài dần. M1 = hợp đồng gần nhất còn giao dịch trong ảnh chụp đó."""
    snaps = dict((old or {}).get('snapshots') or {})
    text = (ROOT / 'data' / 'daily-data.js').read_text(encoding='utf-8')
    bundle = json.loads(text[text.index('=') + 1:].strip().rstrip(';'))
    rec = (bundle.get('sources', {}).get('wti_curve') or {}).get('records') or []
    days = {r['date'] for r in rec}
    if len(days) != 1 or len(rec) < 12:
        raise ValueError('wti_curve snapshot incomplete')
    day = days.pop()
    rows = sorted(([r['maturity'], r['symbol'], r['value']] for r in rec), key=lambda r: r[0])
    if any(not isinstance(r[2], (int, float)) or r[2] <= 0 for r in rows):
        raise ValueError('invalid curve price')
    snaps[day] = rows
    return {'source': 'Yahoo Finance (không chính thức) qua SECTOR_DAILY.wti_curve', 'quote_type': 'daily close (not settlement)',
            'first_snapshot': min(snaps), 'snapshots': dict(sorted(snaps.items()))}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--skip-vintages', action='store_true')
    ap.add_argument('--vintages', type=int, default=36)
    args = ap.parse_args()
    old = json.loads(OUT_JSON.read_text(encoding='utf-8')) if OUT_JSON.exists() else {}
    out = {k: v for k, v in old.items()}
    status = dict(old.get('status') or {})
    now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()

    def run(key, fn):
        try:
            out[key] = fn()
            status[key] = {'status': 'ok', 'checked_at': now}
            print(key, 'OK', flush=True)
        except Exception as exc:
            status[key] = {'status': 'error', 'checked_at': now, 'error': str(exc)[:300], 'last_ok': (old.get('status') or {}).get(key, {}).get('checked_at')}
            print(key, 'ERROR', str(exc)[:200], flush=True)

    def steo():
        s = parse_steo(get(STEO_URL))
        prev = old.get('steo')
        if prev and prev.get('issue', '') > s['issue']:
            raise ValueError('STEO issue regressed')
        return s
    run('steo', steo)
    if not args.skip_vintages and out.get('steo'):
        run('steo_vintages', lambda: load_vintages(out['steo']['issue'], args.vintages, old.get('steo_vintages')))
    run('spr', load_spr)
    run('rigs', load_rigs)
    run('us_regions', load_us_regions)
    run('cftc', lambda: load_cftc(old.get('cftc')))
    run('curve', lambda: curve_snapshots(old.get('curve')))
    out['names'] = NAMES
    out['status'] = status
    out['built_at'] = now
    out['method'] = ('EIA STEO: cung/cầu theo tháng (triệu thùng/ngày), tháng sau Last Historical Month là dự báo; bình quân quý/năm '
                     'tính theo số ngày trên trình duyệt. Vintage STEO: bình quân năm theo số ngày từ từng bản lưu trữ, không ghi đè. '
                     'EIA dnav: SPR tuần, sản lượng dầu thô theo bang (PSM), giàn khoan dầu (Baker Hughes qua EIA). CFTC futures-only.')
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_bytes((text + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_CRUDE = ' + text.replace('<', '\\u003c') + ';\n').encode('utf-8'))
    bad = [k for k, v in status.items() if v.get('status') != 'ok']
    print('wrote', OUT_JSON.name, 'errors:', bad or 'none')
    return 0


if __name__ == '__main__':
    sys.exit(main())
