#!/usr/bin/env python3
"""Dựng data/asphalt-fin.json/.js (window.ASPHALT_FIN): PLC (Hóa dầu Petrolimex) theo mảng và vốn lưu động, cho tab Nhựa đường (VLXD).

  python scripts/build_asphalt_fin.py

Đầu vào (không tải mạng, chạy lại cho cùng kết quả):
  data/raw/asphalt-fin/observations.csv  số gốc đọc từ thuyết minh doanh thu / giá vốn theo nhóm hàng của BCTC hợp nhất quý PLC
                                          (mỗi dòng một số, kèm báo cáo, trang, cột kỳ này/cột so sánh), sản lượng nhựa đường từ BCTN,
                                          CFO lũy kế đọc từ BCTC để kiểm chuỗi CFO quý.
  data/raw/asphalt-fin/vndirect_plc_extra.json  hàng tồn kho gộp (11410), dự phòng (11490) theo quý; LCTT/KQKD năm.
  data/raw/public/fs_xd_full_vndirect.json      BCTC hợp nhất quý PLC (dùng chung với data/construction-financials.json).

Quy tắc:
  - Thuyết minh theo nhóm hàng của PLC là số LŨY KẾ (3T, 6T, 9T, năm). Mỗi kỳ lũy kế lấy bản công bố muộn nhất: cột so sánh cùng kỳ
    trong báo cáo cùng quý năm sau (đã phản ánh soát xét/kiểm toán, điều chỉnh lại) nếu có, không thì cột kỳ này.
  - Quý riêng = lũy kế kỳ này − lũy kế kỳ trước, làm riêng cho doanh thu và giá vốn; Q1 = 3T (reported), Q2–Q4 calculated.
    Lợi nhuận gộp = DT − GV; biên = LNG / DT (không trừ hai biên lũy kế).
  - Dòng "Dự phòng giảm giá hàng tồn kho" trong thuyết minh giá vốn (có từ 2026) ghi riêng ở plc.unallocated, không phân bổ vào mảng.
    Trước đó PLC không tách dòng này: để null kèm lý do.
  - Không nội suy, không ffill; thiếu số thì null và ghi lý do. Đơn vị đầu ra: tỷ đồng (giữ 6 chữ số thập phân, tức tới nghìn đồng).
"""
import csv, datetime as dt, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/asphalt-fin'
OBS = RAW / 'observations.csv'
EXTRA = RAW / 'vndirect_plc_extra.json'
FS = ROOT / 'data/raw/public/fs_xd_full_vndirect.json'
OUT = ROOT / 'data/asphalt-fin.json'
OUT_JS = ROOT / 'data/asphalt-fin.js'

START, END = (2019, 1), (2026, 3)
SEGMENTS = {
    'asphalt': 'Nhựa đường', 'lubricants': 'Dầu mỡ nhờn', 'chemicals': 'Hóa chất',
    'other': 'Hàng hóa, dịch vụ khác',
}
UNALLOC = 'unallocated'
TY = 1e9


def periods():
    out, (y, q) = [], START
    while (y, q) <= END:
        out.append(f'{y}-Q{q}')
        y, q = (y, q + 1) if q < 4 else (y + 1, 1)
    return out


PERIODS = periods()
YEARS = sorted({p[:4] for p in PERIODS})


def ty(v):
    return None if v is None else round(v / TY, 6)


def tier(pct):
    return 'A' if pct >= 100 else 'B' if pct >= 95 else 'C' if pct >= 80 else 'D'


def cover(series, expected, reasons=None):
    have = [p for p in expected if series.get(p) is not None]
    miss = [p for p in expected if series.get(p) is None]
    pct = round(100 * len(have) / len(expected), 1) if expected else 0.0
    out = {'start': have[0] if have else None, 'end': have[-1] if have else None, 'expected': len(expected),
           'available': len(have), 'missing': miss, 'coverage_pct': pct, 'tier': tier(pct)}
    if reasons and miss:
        out['missing_reasons'] = {p: reasons.get(p) for p in miss}
    return out


def load_obs():
    rows = list(csv.DictReader(OBS.open(encoding='utf-8')))
    for r in rows:
        r['value'] = int(r['value'])
        r['months'] = int(r['months'])
    return rows


def pick_ytd(rows):
    """{(segment, indicator, period): row} — lũy kế theo kỳ, ưu tiên cột so sánh của báo cáo năm sau (bản muộn nhất)."""
    best = {}
    for r in rows:
        if r['indicator'] not in ('revenue', 'cogs') or r['segment'] == 'consolidated':
            continue
        k = (r['segment'], r['indicator'], r['period'])
        rank = (1 if r['column'] == 'comparative' else 0, r['report'])
        if k not in best or rank > best[k][0]:
            best[k] = (rank, r)
    return {k: v[1] for k, v in best.items()}


def check_notes(rows):
    """Tổng các dòng thuyết minh = dòng Tổng cộng (theo từng báo cáo/cột/chỉ tiêu)."""
    grp = {}
    for r in rows:
        if r['indicator'] in ('revenue', 'cogs') and r['segment'] != 'consolidated':
            grp.setdefault((r['report'], r['column'], r['indicator'], r['period']), {})[r['segment']] = r['value']
    bad = []
    for k, d in grp.items():
        if 'total' in d and sum(v for s, v in d.items() if s != 'total') != d['total']:
            bad.append({'report': k[0], 'column': k[1], 'indicator': k[2], 'period': k[3],
                        'gap_vnd': sum(v for s, v in d.items() if s != 'total') - d['total']})
    return len(grp), bad


def quarterize(ytd, seg, ind):
    """Quý riêng từ lũy kế; trả (giá trị VND theo kỳ, trạng thái, lý do null, nguồn lũy kế dùng)."""
    vals, status, reasons, used = {}, {}, {}, {}
    for p in PERIODS:
        y, q = int(p[:4]), int(p[-1])
        cur = ytd.get((seg, ind, p))
        if cur is None:
            vals[p] = None
            reasons[p] = 'không có số lũy kế kỳ này trong thuyết minh' if seg != UNALLOC else \
                'PLC chưa tách dòng dự phòng giảm giá HTK trong thuyết minh giá vốn kỳ này (nằm lẫn trong giá vốn các nhóm hàng hoặc không phát sinh)'
            continue
        used[p] = {'report': cur['report'], 'column': cur['column'], 'months': cur['months'], 'page': cur['source_page']}
        if q == 1:
            vals[p], status[p] = cur['value'], 'reported'
            continue
        prev = ytd.get((seg, ind, f'{y}-Q{q - 1}'))
        if prev is None:
            vals[p] = None
            reasons[p] = f'thiếu lũy kế {y}-Q{q - 1} nên không tính được quý riêng (không dùng lũy kế như quý riêng)'
            continue
        vals[p], status[p] = cur['value'] - prev['value'], 'calculated'
    return vals, status, reasons, used


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    rows = load_obs()
    n_tables, bad_tables = check_notes(rows)
    ytd = pick_ytd(rows)
    fs = json.loads(FS.read_text(encoding='utf-8'))
    q_fs = fs['quarter']['PLC']
    extra = json.loads(EXTRA.read_text(encoding='utf-8'))

    def fs_val(p, code, src=q_fs):
        v = src.get(p.replace('-', ''), {}).get(str(code))
        return None if v is None else float(v)

    def ex_val(p, code):
        y, q = p[:4], int(p[-1])
        d = f'{y}-{["03-31", "06-30", "09-30", "12-31"][q - 1]}'
        v = extra['quarter'].get(d, {}).get(str(code))
        return None if v is None else float(v)

    # ----- mảng -----
    segments, seg_status, seg_null, seg_src, seg_ytd = {}, {}, {}, {}, {}
    raw_q = {}
    for seg in SEGMENTS:
        segments[seg], seg_status[seg], seg_null[seg], seg_src[seg], seg_ytd[seg] = {}, {}, {}, {}, {}
        for ind in ('revenue', 'cogs'):
            v, st, rs, used = quarterize(ytd, seg, ind)
            raw_q[(seg, ind)] = v
            segments[seg][ind] = {p: ty(x) for p, x in v.items()}
            seg_status[seg][ind], seg_null[seg][ind], seg_src[seg][ind] = st, rs, used
            seg_ytd[seg][ind] = {p: ty(ytd[(seg, ind, p)]['value']) for p in PERIODS if (seg, ind, p) in ytd}
        gp, gm = {}, {}
        for p in PERIODS:
            r, c = raw_q[(seg, 'revenue')][p], raw_q[(seg, 'cogs')][p]
            gp[p] = None if None in (r, c) else ty(r - c)
            gm[p] = None if None in (r, c) or r == 0 else round((r - c) / r, 6)
        segments[seg]['gross_profit'], segments[seg]['gross_margin'] = gp, gm
        seg_status[seg]['gross_profit'] = {p: 'calculated' for p in PERIODS if gp[p] is not None}
        seg_status[seg]['gross_margin'] = {p: 'calculated' for p in PERIODS if gm[p] is not None}
        # lũy kế: LNG và biên cũng tính từ lũy kế DT/GV (để đối chiếu với checkpoint 9T)
        gyp, gym = {}, {}
        for p in seg_ytd[seg]['revenue']:
            r, c = ytd[(seg, 'revenue', p)]['value'], ytd.get((seg, 'cogs', p), {}).get('value')
            if c is not None:
                gyp[p], gym[p] = ty(r - c), round((r - c) / r, 6)
        seg_ytd[seg]['gross_profit'], seg_ytd[seg]['gross_margin'] = gyp, gym

    # ----- giá vốn không phân bổ (dự phòng giảm giá HTK) -----
    uv, ust, urs, uused = quarterize(ytd, UNALLOC, 'cogs')
    unallocated = {
        'label': 'Dự phòng/hoàn nhập dự phòng giảm giá hàng tồn kho – dòng riêng trong thuyết minh giá vốn, không phân bổ vào mảng',
        'cogs': {p: ty(x) for p, x in uv.items()}, 'status': ust, 'null_reasons': urs,
        'ytd': {p: ty(ytd[(UNALLOC, 'cogs', p)]['value']) for p in PERIODS if (UNALLOC, 'cogs', p) in ytd},
        'note': 'Số âm = hoàn nhập (giảm giá vốn). PLC chỉ tách dòng này từ BCTC 2026 (cột so sánh 2025 ghi 0/để trống); '
                'các kỳ trước dự phòng nằm trong giá vốn từng nhóm hàng hoặc không phát sinh, nên null. Năm 2025: dự phòng cuối năm tăng '
                '(BCĐKT 31/12/2025: 63,6 tỷ) nhưng thuyết minh năm 2025 không tách dòng, nên 2025-Q4 null.',
    }

    # ----- hợp nhất (VNDirect, cùng nguồn data/construction-financials.json) -----
    def series(code, src=None):
        return {p: ty(fs_val(p, code)) for p in PERIODS}
    cons = {'revenue': series(21001), 'cogs': series(22100), 'npat': series(23003), 'npat_parent': series(23000)}
    cons['gross_profit'] = {p: None if None in (cons['revenue'][p], cons['cogs'][p]) else round(cons['revenue'][p] - cons['cogs'][p], 6) for p in PERIODS}
    cons['gross_margin'] = {p: None if cons['gross_profit'][p] is None or not cons['revenue'][p] else round(cons['gross_profit'][p] / cons['revenue'][p], 6) for p in PERIODS}

    # ----- đối chiếu tổng mảng với hợp nhất -----
    reconcile = {'note': 'Tổng 4 nhóm hàng (+ dòng không phân bổ nếu có) theo quý, so với doanh thu thuần / giá vốn hợp nhất quý (VNDirect, '
                         'theo BCTC đã soát xét/kiểm toán). Chênh lệch = tổng mảng − hợp nhất, tỷ đồng. Chênh lệch khác 0 thường do số quý '
                         'hợp nhất của nhà cung cấp lấy từ bản soát xét/kiểm toán còn thuyết minh kỳ đó lấy từ BCTC quý.',
                 'revenue': {}, 'cogs': {}}
    for ind in ('revenue', 'cogs'):
        for p in PERIODS:
            parts = [raw_q[(s, ind)][p] for s in SEGMENTS]
            if ind == 'cogs' and uv.get(p) is not None:
                parts.append(uv[p])
            c = cons[ind][p]
            if None in parts or c is None:
                reconcile[ind][p] = {'segments_sum': None, 'consolidated': c, 'diff': None,
                                     'note': 'thiếu số mảng hoặc hợp nhất'}
                continue
            s = ty(sum(parts))
            reconcile[ind][p] = {'segments_sum': s, 'consolidated': c, 'diff': round(s - c, 6)}

    # ----- sản lượng -----
    vol_rows = [r for r in rows if r['indicator'] == 'volume']
    vol = {r['period']: r['value'] for r in vol_rows}
    vol_years = [str(y) for y in range(2019, 2026)]
    vol_reasons = {
        '2019': 'Chưa tìm được số thực hiện sản lượng nhựa đường năm 2019 trong BCTN/tài liệu ĐHĐCĐ (chỉ có tổng 3 ngành hàng).',
        '2022': 'BCTN 2022 chỉ nêu tỷ lệ (111,2% kế hoạch, 115,7% so 2021), không có số tấn thực hiện; không suy ra từ tỷ lệ.',
    }
    volume = {
        'unit': 'tấn', 'scope': 'Hợp nhất Tổng công ty – ngành hàng nhựa đường (Công ty TNHH Nhựa đường Petrolimex), số thực hiện (TH), không dùng kế hoạch',
        'annual': {y: vol.get(y) for y in vol_years},
        # 15/12/2026: 2019, 2022 là số FPTS làm tròn tới nghìn tấn (observation_status actual_rounded), các năm khác là số thực hiện BCTN
        'status': {r['period']: r['observation_status'] for r in vol_rows},
        'precision': {r['period']: 1000 for r in vol_rows if r['observation_status'] == 'actual_rounded'},
        'null_reasons': {y: vol_reasons.get(y, 'chưa có nguồn') for y in vol_years if vol.get(y) is None},
        'quarter': {}, 'quarter_note': 'PLC không công bố sản lượng nhựa đường theo quý trong BCTC/BCTN; không chia năm ra quý.',
        'sources': [{k: r[k] for k in ('period', 'source_name', 'source_url', 'publication_date', 'source_page', 'source_table')} for r in vol_rows],
        'cross_check': 'Cùng bảng BCTN ghi doanh thu nhựa đường khớp thuyết minh BCTC (2021: 2.814.494 trđ; 2023: 3.866,66 tỷ; 2024: 3.112.768 trđ; 2025: 3.899.389 trđ).',
    }

    # ----- vốn lưu động & dòng tiền (hợp nhất) -----
    wc = {
        'inventory_gross': {p: ty(ex_val(p, 11410)) for p in PERIODS},
        'inventory_provision': {p: ty(ex_val(p, 11490)) for p in PERIODS},
        'inventory_net': series(11400), 'receivables': series(11310), 'doubtful_provision': series(11390),
        'payables': series(13120), 'st_debt': series(13110), 'cash': series(11100), 'st_invest': series(11200),
        'cfo': series(32000), 'npat': cons['npat'], 'revenue': cons['revenue'], 'cogs': cons['cogs'],
    }
    ann = extra['annual']
    cfo_year = {y: ty(ann.get(y, {}).get('32000')) for y in YEARS}
    cfo_checks = []
    for y in YEARS:
        qs = [wc['cfo'][f'{y}-Q{k}'] for k in range(1, 5) if f'{y}-Q{k}' in wc['cfo']]
        if len(qs) == 4 and None not in qs:
            cfo_checks.append({'year': y, 'sum_quarters': round(sum(qs), 3), 'annual_audited': cfo_year.get(y),
                               'diff': None if cfo_year.get(y) is None else round(sum(qs) - cfo_year[y], 3)})
    ytd_cfo = [r for r in rows if r['indicator'] == 'cfo']
    cfo_ytd_checks = []
    for r in ytd_cfo:
        y, q = r['period'][:4], int(r['period'][-1])
        s = [wc['cfo'].get(f'{y}-Q{k}') for k in range(1, q + 1)]
        cfo_ytd_checks.append({'period': r['period'], 'report': r['report'], 'column': r['column'], 'ytd_report': ty(r['value']),
                               'sum_provider_quarters': None if None in s else round(sum(s), 3),
                               'diff': None if None in s else round(sum(s) - r['value'] / TY, 3)})
    wc_meta = {
        'unit': 'tỷ đồng', 'basis': {'inventory_gross': 'cuối kỳ', 'inventory_provision': 'cuối kỳ (số âm)', 'inventory_net': 'cuối kỳ',
                                    'receivables': 'cuối kỳ – phải thu ngắn hạn của khách hàng', 'payables': 'cuối kỳ – phải trả người bán ngắn hạn',
                                    'st_debt': 'cuối kỳ – vay và nợ thuê tài chính ngắn hạn', 'cfo': 'quý riêng', 'npat': 'quý riêng',
                                    'revenue': 'quý riêng', 'cogs': 'quý riêng'},
        'source': 'VNDirect finfo (BCTC hợp nhất quý PLC); 11410/11490 tải bổ sung (data/raw/asphalt-fin/vndirect_plc_extra.json). '
                  'Đã đối chiếu với BCĐKT trong BCTC: 30/9/2026 HTK gộp 1.231.886.293.221, dự phòng (10.477.308.831); 30/6/2026 1.087.574.541.993 / (10.597.226.862).',
        'cfo_note': 'CFO quý của VNDirect là chênh lệch lũy kế giữa các BCTC quý (đã kiểm: tổng 9T2026 = 668,084 tỷ, 9T2025 = −417,408 tỷ, năm 2025 = '
                    '−63,403 tỷ, năm 2019 = 780,372 tỷ, năm 2020 = 498,845 tỷ khớp lũy kế trên BCTC quý). Tổng 4 quý có thể lệch số năm kiểm toán '
                    '(cfo_year) do điều chỉnh kiểm toán; quý 2 có thể lệch nhẹ BCTC quý (6T2023 BCTC quý: −36,319 tỷ, tổng Q1+Q2 nhà cung cấp: −37,441 tỷ – '
                    'nhiều khả năng lấy bản soát xét). Không sửa số nhà cung cấp; xem cfo_checks, cfo_ytd_checks.',
        'cfo_year': cfo_year, 'cfo_checks': cfo_checks, 'cfo_ytd_checks': cfo_ytd_checks,
    }

    # ----- checkpoint -----
    def ytdv(seg, ind, p):
        return ytd[(seg, ind, p)]['value'] if (seg, ind, p) in ytd else None
    cp = {}
    for p in ('2025-Q3', '2026-Q3'):
        r, c = ytdv('asphalt', 'revenue', p), ytdv('asphalt', 'cogs', p)
        cp[p.replace('-Q3', '_9M')] = {'revenue': ty(r), 'cogs': ty(c), 'gross_profit': ty(r - c), 'gross_margin': round((r - c) / r, 6)}
    expect = {'2025_9M': (2777, 2464, .113), '2026_9M': (3455, 2918, .156)}
    for k, (er, ec, em) in expect.items():
        v = cp[k]
        v['expected_approx'] = {'revenue': er, 'cogs': ec, 'gross_margin': em}
        v['pass'] = abs(v['revenue'] - er) < 1 and abs(v['cogs'] - ec) < 1 and abs(v['gross_margin'] - em) < .001

    # ----- coverage -----
    coverage = {}
    for seg in SEGMENTS:
        for ind in ('revenue', 'cogs', 'gross_profit', 'gross_margin'):
            coverage[f'plc.segments.{seg}.{ind}'] = cover(segments[seg][ind], PERIODS, seg_null[seg].get(ind))
    coverage['plc.unallocated.cogs'] = cover(unallocated['cogs'], PERIODS, urs)
    for k, v in cons.items():
        coverage[f'plc.consolidated.{k}'] = cover(v, PERIODS)
    for k, v in wc.items():
        coverage[f'plc.wc.{k}'] = cover(v, PERIODS)
    coverage['plc.volume.annual'] = cover(volume['annual'], vol_years, volume['null_reasons'])

    # ----- nguồn -----
    reports = {}
    for r in rows:
        if r['report'] == 'BCTN' or r['indicator'] == 'volume':  # sản lượng (BCTN, FPTS) có nguồn riêng ở volume.sources
            continue
        reports.setdefault(r['report'], {'report': r['report'], 'source_name': r['source_name'], 'source_url': r['source_url'],
                                         'publication_date': r['publication_date'] or None})
    sources = {
        'segment_notes': {'name': 'PLC – BCTC hợp nhất quý: thuyết minh doanh thu và giá vốn theo nhóm hàng (dầu mỡ nhờn, nhựa đường, hóa chất, hàng hóa/dịch vụ khác)',
                          'publisher': 'Tổng công ty Hóa dầu Petrolimex – CTCP (plc.petrolimex.com.vn; bản sao trên cafef)',
                          'reports': sorted(reports.values(), key=lambda x: x['report'])},
        'consolidated': {'name': 'BCTC hợp nhất quý PLC (VNDirect finfo)', 'url': fs['url'], 'captured': fs['captured']},
        'inventory_extra': {'name': extra['source'], 'url': extra['url'], 'captured': extra['captured']},
        'volume': {'name': 'Báo cáo thường niên PLC (bảng Kết quả thực hiện các chỉ tiêu kế hoạch hợp nhất)', 'via': 'Cơ sở dữ liệu thông tin của Wi (link mở trang gốc)'},
        'raw': 'data/raw/asphalt-fin/observations.csv (mỗi dòng một số gốc), data/raw/asphalt-fin/manifest.json (sha256, số trang PDF)',
    }

    payload = {
        'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'unit': 'tỷ đồng (margin: tỷ lệ 0–1)', 'periods': PERIODS,
        'segment_labels': SEGMENTS,
        'plc': {
            'company': 'PLC – Tổng công ty Hóa dầu Petrolimex – CTCP (hợp nhất)',
            'segments': segments, 'segments_status': seg_status, 'segments_null_reasons': seg_null,
            'segments_ytd': seg_ytd, 'segments_ytd_source': seg_src,
            'segments_note': 'Theo nhóm hàng trong thuyết minh doanh thu/giá vốn BCTC quý (không phải báo cáo bộ phận). Từ 2026 dự phòng giảm giá HTK '
                             'tách dòng riêng (plc.unallocated) nên giá vốn nhựa đường 2026 không gồm hoàn nhập dự phòng; các năm trước '
                             'dự phòng (nếu có) nằm trong giá vốn nhóm hàng. Cột so sánh năm sau có khi điều chỉnh lại số năm trước '
                             '(vd 6T2019 nhựa đường: BCTC quý 1.013,4 tỷ → bản soát xét 991,0 tỷ); dùng bản muộn nhất.',
            'unallocated': unallocated, 'consolidated': cons, 'reconcile': reconcile,
            'volume': volume, 'wc': wc, 'wc_meta': wc_meta,
            'checkpoints': cp,
            'qa': {'note_tables_checked': n_tables, 'note_tables_sum_mismatch': bad_tables},
        },
        'coverage': coverage, 'sources': sources,
    }
    txt = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(txt + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.ASPHALT_FIN = ' + txt + ';\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), len(PERIODS), 'quý;', 'bảng thuyết minh', n_tables, 'lệch tổng', len(bad_tables),
          '; checkpoint', {k: v['pass'] for k, v in cp.items()})
    return 0 if not bad_tables and all(v['pass'] for v in cp.values()) else 1


if __name__ == '__main__':
    sys.exit(main())
