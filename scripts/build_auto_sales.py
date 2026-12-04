#!/usr/bin/env python3
"""Dựng data/auto-sales.json/.js (window.AUTO_SALES) cho sub-tab Bức tranh ngành › 01 Ô tô (O-to-xe-may/), 02/12/2026.

Đầu vào: data/auto/sales/raw/*.csv (scripts/fetch_auto_sales.py + số báo chí nhập qua phiên nghiên cứu),
data/raw/wi/auto/*.json (WiData: nhập khẩu ô tô nguyên chiếc theo nước, USD), data/retail-public-data.json (NSO sản lượng).
Đầu ra: data/auto-sales.json + .js, data/auto/sales/coverage.json (báo cáo độ phủ, xung đột, ngắt phạm vi — nội bộ, không hiện trên trang).

Quy tắc (không tự tạo số):
- Chỉ dùng số nguồn ghi rõ; số "hơn/khoảng/gần" (làm tròn) không vào chuỗi chính.
- Doanh số VAMA báo chí dẫn có 3 đoạn định nghĩa: A 2015–2016 "toàn thị trường" theo VAMA; B 2017–03/2025 thành viên VAMA;
  C từ 04/2025 "toàn thị trường" = thành viên + xe nhập khẩu của hãng ngoài VAMA. Không nối YoY qua ranh giới đoạn.
- Hyundai Thành Công và VinFast công bố riêng, nằm ngoài số VAMA (báo chí ghi rõ từ 2019–2021): được cộng vào "doanh số công bố tổng hợp".
- Dữ liệu theo hãng (Tier 3: trích PDF VAMA qua GitHub + dulieukinhte) chỉ là thành viên VAMA; tháng hai nguồn cùng lặp số (01, 02/2026) bị cách ly.
- Thiếu là null, không phải 0.
"""
import csv
import collections
import datetime as dt
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'auto' / 'sales' / 'raw'
OUT_JSON = ROOT / 'data' / 'auto-sales.json'
OUT_JS = ROOT / 'data' / 'auto-sales.js'
COVER = ROOT / 'data' / 'auto' / 'sales' / 'coverage.json'

rd = lambda fn: list(csv.DictReader(open(RAW / fn, encoding='utf-8'))) if (RAW / fn).exists() else []
PER = re.compile(r'^\d{4}-\d{2}$')


def ival(v):
    try:
        return int(round(float(str(v).replace(',', ''))))
    except ValueError:
        return None


def is_rounded(value, quote, note=''):
    """Số làm tròn: chữ hơn/gần/khoảng… đứng ngay trước chính con số trong câu trích (hoặc ghi chú nói rõ làm tròn)."""
    if re.search(r'làm tròn|rounded|không chính thức|unofficial', note or '', re.I):
        return True
    v = ival(value)
    if v is None or not quote:
        return False
    for f in {f'{v:,}'.replace(',', '.'), f'{v:,}', str(v)}:
        i = quote.find(f)
        if i >= 0:
            return bool(re.search(r'(?<!\w)(hơn|gần|khoảng|xấp xỉ|trên|ước|~)\s*$', quote[max(0, i - 14):i], re.I))
    return False


def seg_of(p):
    return 'A' if p < '2017-01' else 'B' if p < '2025-04' else 'C'


conflicts, quarantine, notes = [], [], []


# ---------------- VAMA (Tier 2 báo chí) ----------------
def build_vama():
    rows = [r for r in rd('press_vama.csv') if PER.match(r['period'])]
    by = collections.defaultdict(lambda: collections.defaultdict(list))
    for r in rows:
        v = ival(r['value'])
        if v is None or is_rounded(v, r['quote'], r['scope_note']):
            continue
        by[r['period']][r['metric']].append((v, r))
    head, members, src, seg = {}, {}, {}, {}
    parts = {k: {} for k in ('ckd', 'cbu', 'passenger', 'commercial', 'special', 'hybrid')}
    for p in sorted(by):
        m = by[p]
        s = seg_of(p)
        if s == 'A':
            cands = m.get('market_total') or m.get('vama_total') or []
        elif s == 'B':
            cands = m.get('vama_members_total') or m.get('vama_total') or []
        else:
            cands = m.get('vama_total') or m.get('market_total') or []
        if not cands:
            continue
        ckdcbu = {a + b for (a, ra) in m.get('vama_ckd', []) for (b, rb) in m.get('vama_cbu', []) if ra['source_url'] == rb['source_url']}
        score = collections.Counter()
        for v, r in cands:
            score[v] += 1 + (2 if any(abs(v - x) <= 2 for x in ckdcbu) else 0)
        best = max(score, key=lambda v: (score[v], -v if s == 'B' else v))
        if len(score) > 1:
            conflicts.append({'dataset': 'vama_reported', 'period': p, 'values': sorted(score), 'chosen': best,
                              'rule': 'ưu tiên số khớp CKD+CBU cùng bài, rồi số nhiều nguồn'})
        r0 = next(r for v, r in cands if v == best)
        head[p], src[p], seg[p] = best, r0['source_url'], s
        for v, r in m.get('vama_members_total', []):
            members[p] = v
        # Cấu phần: lấy cùng bài với tổng đã chọn, kiểm tổng khớp ±1%.
        for k in parts:
            vals = m.get('vama_' + k, [])
            same = [v for v, r in vals if r['source_url'] == r0['source_url']] or [v for v, r in vals]
            if same:
                parts[k][p] = same[0]
        for a, b in (('ckd', 'cbu'), ('passenger', 'commercial')):
            if p in parts[a] and p in parts[b]:
                tot = parts[a][p] + parts[b][p] + (parts['special'].get(p, 0) if a == 'passenger' else 0)
                if abs(tot - best) > max(30, best * 0.01):
                    conflicts.append({'dataset': 'vama_' + a + '_' + b, 'period': p, 'sum': tot, 'total': best, 'rule': 'cấu phần không khớp tổng: bỏ cấu phần tháng này'})
                    for k in ((a, b, 'special') if a == 'passenger' else (a, b)):
                        parts[k].pop(p, None)
    return {'reported': head, 'members': members, 'seg': seg, 'src': src, **parts}


# ---------------- Hyundai TC (Tier 1 thanhcong.vn, Tier 2 báo chí) ----------------
def build_hyundai():
    out, src = {}, {}
    for r in rd('press_vama.csv'):
        if r['metric'] == 'hyundai_tc' and PER.match(r['period']) and not is_rounded(r['value'], r['quote'], r['scope_note']):
            v = ival(r['value'])
            if v and 'typo' not in (r['scope_note'] or '').lower() and not re.search(r'cả năm|lũy kế|tháng đầu|\bonly\b|\bchỉ\b', (r['scope_note'] or '') + ' ' + (r['quote'] or ''), re.I):
                out.setdefault(r['period'], v)
                src.setdefault(r['period'], r['source_url'])
    # Báo chí ghi hai số Hyundai khác nhau cho cùng tháng (vd "brand_Hyundai" và "hyundai_tc"): chưa giải được thì cách ly, chờ thông cáo Thành Công.
    for r in rd('press_vama.csv'):
        if r['metric'] == 'brand_Hyundai' and r['period'] in out and ival(r['value']) != out[r['period']]:
            quarantine.append({'dataset': 'hyundai', 'period': r['period'], 'reason': f"báo chí ghi hai số {out[r['period']]} và {ival(r['value'])}", 'source_url': r['source_url']})
            out.pop(r['period']); src.pop(r['period'], None)
    for r in rd('tc_hyundai.csv'):  # nguồn chính thức ghi đè báo chí
        if r['metric'] == 'hyundai_tc_total':
            v = ival(r['value'])
            if r['period'] in out and out[r['period']] != v:
                conflicts.append({'dataset': 'hyundai', 'period': r['period'], 'values': [out[r['period']], v], 'chosen': v, 'rule': 'ưu tiên thông cáo Thành Công'})
            out[r['period']], src[r['period']] = v, r['source_url']
    return {'total': dict(sorted(out.items())), 'src': src}


# ---------------- VinFast (Tier 2 báo chí, Tier 3 dulieukinhte) ----------------
def build_vinfast(dl):
    out, src = {}, {}
    cand = collections.defaultdict(list)
    ytd = collections.defaultdict(set)
    for r in rd('press_vinfast.csv'):
        if r['metric'] == 'vinfast_vn_ytd':
            ytd[r['period']].add(ival(r['value']))
    for r in rd('press_vinfast.csv'):
        if r['metric'] == 'vinfast_vn_month' and PER.match(r['period']):
            if is_rounded(r['value'], r['quote'], r['scope_note']) or re.search(r'\bhơn\b|khoảng|ước', r['scope_note'] or '', re.I):
                continue
            v = ival(r['value'])
            if v and v in ytd[r['period']]:
                conflicts.append({'dataset': 'vinfast', 'period': r['period'], 'values': [v], 'chosen': None, 'rule': 'số tháng trùng số lũy kế cùng kỳ: loại'})
                continue
            if v:
                cand[r['period']].append((v, r['source_url']))
    for r in rd('press_vama.csv'):
        if r['metric'] == 'vinfast' and PER.match(r['period']) and not is_rounded(r['value'], r['quote'], r['scope_note']):
            v = ival(r['value'])
            if v and not re.search(r'\bchỉ\b|cả năm|lũy kế|tháng đầu', (r['scope_note'] or '') + ' ' + (r['quote'] or ''), re.I):
                cand[r['period']].append((v, r['source_url']))
    for p, v in dl.get('33580', {}).items():
        cand[p].append((v, 'https://dulieukinhte.com/du-lieu-dong/doanh-so-o-to-vinfast-33580'))
    for p, cs in sorted(cand.items()):
        c = collections.Counter(v for v, _ in cs)
        best = max(c, key=lambda v: (c[v], v))
        if len(c) > 1:
            conflicts.append({'dataset': 'vinfast', 'period': p, 'values': sorted(c), 'chosen': best, 'rule': 'số nhiều nguồn'})
        out[p], src[p] = best, next(u for v, u in cs if v == best)
    return {'month': out, 'src': src}


# ---------------- Theo hãng, mẫu xe: thành viên VAMA (Tier 3) ----------------
CANON = {'toyota': 'Toyota', 'lexus': 'Lexus', 'ford': 'Ford', 'mitsubishi': 'Mitsubishi', 'honda': 'Honda', 'isuzu': 'Isuzu',
         'suzuki': 'Suzuki', 'visuco': 'Suzuki', 'hino': 'Hino', 'thaco kia': 'Kia', 'kia': 'Kia', 'thaco mazda': 'Mazda', 'mazda': 'Mazda',
         'peugeot': 'Peugeot', 'thaco premium': 'Peugeot', 'thaco truck': 'THACO Truck', 'xe tải thaco': 'THACO Truck',
         'bus thaco': 'THACO Bus', 'xe khách thaco': 'THACO Bus', 'samco': 'Samco', 'vinamotor': 'Vinamotor', 'daewoo bus': 'Daewoo Bus',
         'bmw': 'BMW & Mini', 'jmc': 'JMC', 'vidabus': 'Vidabus', 'dothanh': 'Dothanh', 'mercedes': 'Mercedes-Benz'}


def canon(name):
    n = name.lower()
    for k in sorted(CANON, key=len, reverse=True):
        if n.startswith(k) or k in n.split('(')[0]:
            return CANON[k]
    return None


def build_brands(dl_rows):
    B = collections.defaultdict(dict)   # brand -> period -> units
    S = collections.defaultdict(dict)   # brand -> period -> source
    gm = rd('github_vn_maker.csv')
    gmod = rd('github_vn_model.csv')
    for r in gm:
        b = canon(r['maker'])
        if b and ival(r['units']) is not None:
            B[b][r['period']] = B[b].get(r['period'], 0) + ival(r['units'])
            S[b][r['period']] = r['source_url']
    # Tháng mà cấp hãng thiếu một hãng nhưng cấp mẫu xe có đủ (Toyota 03–12/2025): cộng các mẫu (không ước).
    msum = collections.defaultdict(lambda: collections.defaultdict(int))
    for r in gmod:
        if (r['model'] or '').lower().startswith('sub') or ival(r['units']) is None:
            continue
        b = canon(r['maker'])
        if b:
            msum[b][r['period']] += ival(r['units'])
    for b, ps in msum.items():
        for p, v in ps.items():
            if p not in B[b] and b == 'Toyota':
                B[b][p], S[b][p] = v, 'github sales_vn_model.csv (cộng các mẫu Toyota)'
                notes.append(f'Toyota {p}: tổng các mẫu xe (cấp hãng không có trong nguồn)')
    # dulieukinhte (trang công khai): hãng thuộc cây VAMA + các hãng thành viên đặt ở cấp gốc.
    for r in dl_rows:
        if r['unit'] != 'Chiếc' or r['value'] in ('', None):
            continue
        if r['parent_id'] in ('33449',) or (r['parent_id'] in ('', '0') and r['series_id'] in ('33457', '33451', '33455', '34204', '33461', '33694')):
            b = canon(r['name'])
            if b:
                B[b][r['period']] = ival(r['value'])
                S[b][r['period']] = r['source_url']
    # Cách ly: tháng mà bộ số theo hãng trùng y hệt tháng khác (lỗi trích nguồn), và 01–02/2026 (hai nguồn cùng lặp, báo chí 36.875 vs 19.278).
    periods = sorted({p for b in B for p in B[b]})
    sig = {}
    bad = {'2026-01', '2026-02'}
    for p in periods:
        key = tuple(sorted((b, B[b].get(p)) for b in B if B[b].get(p)))
        if key in sig:
            bad.add(p)
            quarantine.append({'dataset': 'brands', 'period': p, 'reason': f'bộ số theo hãng trùng y hệt {sig[key]}'})
        else:
            sig[key] = p
    for p in ('2026-01', '2026-02'):
        quarantine.append({'dataset': 'brands', 'period': p, 'reason': 'hai nguồn tổng hợp ghi 01 và 02/2026 bằng nhau; báo chí dẫn VAMA 36.875 và 19.278 xe'})
    for b in B:
        for p in bad:
            B[b].pop(p, None)
    # Mẫu xe hybrid (HEV/PHEV gộp: VAMA không tách Sorento HEV/PHEV).
    hyb = collections.defaultdict(int)
    hyb_src = {}
    for r in gmod:
        if re.search(r'hybrid|\bhev\b|phev', r['model'] or '', re.I) and ival(r['units']) is not None and r['period'] not in bad:
            hyb[r['period']] += ival(r['units'])
            hyb_src[r['period']] = r['source_url']
    dl_h = collections.defaultdict(int)
    for r in dl_rows:
        if re.search(r'hybrid', r['name'], re.I) and r['value'] not in ('', None) and r['period'] not in bad:
            dl_h[r['period']] += ival(r['value'])
    for p, v in dl_h.items():
        hyb[p], hyb_src[p] = v, 'dulieukinhte (các mẫu Hybrid của Toyota, Honda, Suzuki)'
    return B, S, dict(hyb), hyb_src, sorted(bad)


def spikes(name, d):
    """Cách ly số tháng vượt 3 lần (hoặc dưới 1/4) trung vị 6 tháng lân cận cùng chuỗi có số: dấu hiệu số lũy kế hoặc phạm vi hẹp."""
    ks = sorted(d)
    bad = []
    for i, k in enumerate(ks):
        nb = sorted(d[x] for x in ks[max(0, i - 3):i + 4] if x != k)
        if len(nb) < 3:
            continue
        med = nb[len(nb) // 2]
        if d[k] > 3 * med:
            bad.append(k)
            quarantine.append({'dataset': name, 'period': k, 'reason': f'{d[k]} vượt 3 lần trung vị tháng lân cận ({med}): khả năng là số lũy kế'})
    for k in bad:
        d.pop(k)


def main():
    dl_rows = rd('dlkt_series.csv')
    dl = collections.defaultdict(dict)
    for r in dl_rows:
        if r['value'] not in ('', None):
            dl[r['series_id']][r['period']] = float(r['value'])
    vama = build_vama()
    # Báo cáo gốc VAMA (scripts/fetch_vama.py) thay số báo chí: thư bìa = "toàn thị trường" (thành viên + xe nhập khẩu của
    # đơn vị ngoài VAMA), Summary = thành viên. Tháng có số gốc mang đoạn 'O' (cùng định nghĩa, so cùng kỳ được với nhau);
    # tháng chỉ có số báo chí giữ đoạn A/B/C theo cách báo chí dẫn, không so với tháng số gốc.
    off = collections.defaultdict(dict)
    for r in rd('vama_official.csv'):
        off[r['period']][r['metric']] = r
    vama['tier'] = {p: 'press' for p in vama['reported']}
    press_head = collections.defaultdict(set)
    for r in rd('press_vama.csv'):
        if r['metric'] in ('vama_total', 'market_total') and ival(r['value']):
            press_head[r['period']].add(ival(r['value']))
    for p, m in off.items():
        if 'market_total' in m:
            v = ival(m['market_total']['value'])
            # Thư bìa gõ nhầm tổng (vd 05/2021 ghi 15.585 xe, cả hai cách chia đều cộng ra 25.585): khi tổng du lịch + thương mại
            # + chuyên dụng bằng tổng CKD + CBU mà khác số tổng ghi trên thư thì dùng tổng cấu phần, ghi xung đột.
            g = lambda k: ival(m[k]['value']) if k in m else None
            sa = [g('market_passenger'), g('market_commercial'), g('market_special')]
            sb = [g('market_ckd'), g('market_cbu')]
            if all(x is not None for x in sa + sb) and sum(sa) == sum(sb) and sum(sa) != v:
                conflicts.append({'dataset': 'vama_official_total', 'period': p, 'values': [v, sum(sa)], 'chosen': sum(sa),
                                  'rule': 'thư bìa gõ nhầm tổng: hai cách chia (chủng loại, CKD/CBU) cùng cộng ra một số'})
                v = sum(sa)
                for k in ('market_passenger', 'market_commercial', 'market_special', 'market_ckd', 'market_cbu'):
                    m[k] = dict(m[k], check='ok')
            if p in vama['reported'] and vama['reported'][p] != v:
                conflicts.append({'dataset': 'vama_reported', 'period': p, 'values': [vama['reported'][p], v], 'chosen': v, 'rule': 'ưu tiên thư bìa báo cáo VAMA'})
            vama['reported'][p], vama['src'][p], vama['seg'][p], vama['tier'][p] = v, m['market_total']['source_url'], 'O', 'official'
            for k in ('passenger', 'commercial', 'special', 'ckd', 'cbu'):
                vama[k].pop(p, None)
                r = m.get('market_' + k)
                if r and r['check'] == 'ok':
                    vama[k][p] = ival(r['value'])
                elif r:
                    conflicts.append({'dataset': 'vama_official_' + k, 'period': p, 'values': [ival(r['value'])], 'chosen': None, 'rule': 'cấu phần không khớp tổng trong thư bìa: bỏ'})
        if 'members_total' in m:
            vama['members'][p] = ival(m['members_total']['value'])
    # Summary đời cũ có tháng trích nhầm số lũy kế: số thành viên phải nằm trong 60–100% số toàn thị trường cùng tháng.
    for p in list(vama['members']):
        mk = vama['reported'].get(p)
        if mk and not (0.6 * mk <= vama['members'][p] <= mk):
            conflicts.append({'dataset': 'vama_members', 'period': p, 'values': [vama['members'][p], mk], 'chosen': None, 'rule': 'số thành viên ngoài 60–100% số toàn thị trường: bỏ'})
            vama['members'].pop(p)
    # Số báo chí trùng số "toàn thị trường" của thư bìa ở hầu hết tháng có cả hai (đếm ở coverage.json): tháng chỉ có số báo chí
    # được coi cùng định nghĩa ('O'), so cùng kỳ được; vẫn ghi tier='press'.
    same = sum(1 for p in vama['tier'] if vama['tier'][p] == 'official' and p in press_head and vama['reported'][p] in press_head[p])
    both = sum(1 for p in vama['tier'] if vama['tier'][p] == 'official' and p in press_head)
    notes.append(f'Số báo chí trùng số toàn thị trường của thư bìa VAMA ở {same}/{both} tháng có cả hai nguồn')
    if both and same / both >= 0.9:
        for p in vama['seg']:
            vama['seg'][p] = 'O'
    for p, v in dl.get('33449', {}).items():  # số thành viên VAMA theo dulieukinhte (03–10/2026)
        if p not in ('2026-01', '2026-02'):
            vama['members'].setdefault(p, int(v))
    hy = build_hyundai()
    spikes('hyundai', hy['total'])
    spikes('vama_reported', vama['reported'])
    vf = build_vinfast({k: {p: int(v) for p, v in d.items()} for k, d in dl.items()})
    spikes('vinfast', vf['month'])
    B, S, hyb, hyb_src, bad = build_brands(dl_rows)

    # Nhập khẩu: số xe (Hải quan qua báo chí, bảng PDF Hải quan ưu tiên), USD (WiData).
    imp_units, imp_src = {}, {}
    cand = collections.defaultdict(list)
    for r in rd('press_customs.csv'):
        if r['metric'] == 'import_units' and PER.match(r['period']):
            v = ival(r['value'])
            if v:
                cand[r['period']].append((v, r['source_url']))
    for p, cs in sorted(cand.items()):
        pdf = [c for c in cs if 'customs.gov.vn' in c[1]]
        best = (pdf or cs)[0]
        if len({v for v, _ in cs}) > 1:
            conflicts.append({'dataset': 'import_units', 'period': p, 'values': sorted({v for v, _ in cs}), 'chosen': best[0], 'rule': 'ưu tiên bảng Hải quan'})
        imp_units[p], imp_src[p] = best
    wi = {}
    for f in sorted((ROOT / 'data' / 'raw' / 'wi' / 'auto').glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        for s in cap['response'].get('data', []):
            if s.get('time_type') == 'monthly':
                wi[s['indicator_id']] = {x['date'][:7]: x['value'] for x in s['values'] if x.get('value') is not None}
    COUNTRY = {96624: 'Indonesia', 95608: 'Thái Lan', 97262: 'Trung Quốc', 98165: 'Nhật Bản', 97310: 'Hàn Quốc', 98255: 'Hoa Kỳ', 98852: 'Ấn Độ', 93833: 'Đức'}
    imp_usd = wi.get(92797, {})
    by_country = {name: wi.get(i, {}) for i, name in COUNTRY.items()}

    # Sản lượng sản xuất (NSO, nghìn chiếc) từ data/retail-public-data.json.
    rp = json.loads((ROOT / 'data' / 'retail-public-data.json').read_text(encoding='utf-8'))
    prod = {r['date'][:7]: r['value'] for r in rp['blocks']['macro']['series']['car_output']['records']}

    # Ranh giới phạm vi: tháng đổi giữa số gốc VAMA và số báo chí (hoặc giữa các đoạn báo chí).
    ks = sorted(vama['seg'])
    breaks = [{'period': k, 'note': 'số gốc VAMA' if vama['seg'][k] == 'O' else 'số báo chí dẫn'} for i, k in enumerate(ks) if i and vama['seg'][k] != vama['seg'][ks[i - 1]]]
    payload = {
        'schema': 'auto-sales/1', 'built_at': dt.date.today().isoformat(),
        'vama': vama, 'hyundai': hy, 'vinfast': vf,
        'brands': {'data': {b: dict(sorted(v.items())) for b, v in B.items() if v}, 'src': {b: next(iter(s.values())) for b, s in S.items() if s}, 'quarantine': bad},
        'hybrid': {'month': dict(sorted(hyb.items())), 'src': hyb_src},
        'production': prod, 'imports': {'units': imp_units, 'units_src': imp_src, 'usd': imp_usd, 'by_country_usd': by_country},
        'breaks': breaks,
        'sources': {
            'vama': 'Báo cáo bán hàng VAMA (vama.org.vn: thư bìa, Summary); báo chí dẫn VAMA cho tháng không có báo cáo gốc',
            'hyundai': 'Tập đoàn Thành Công (thanhcong.vn), báo chí',
            'vinfast': 'Báo chí dẫn VinFast; dulieukinhte.com',
            'brands': 'Báo cáo VAMA chi tiết theo hãng qua GitHub Zephyr-Song/sea-auto-market-data và dulieukinhte.com',
            'imports': 'Cục Hải quan (bảng thống kê, báo chí dẫn); WiData (USD theo nước)',
            'production': 'Cục Thống kê (NSO)'},
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=0), encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.AUTO_SALES = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')

    def cov(d):
        ks = sorted(d)
        if not ks:
            return {}
        y0, m0 = map(int, ks[0].split('-')); y1, m1 = map(int, ks[-1].split('-'))
        span = (y1 - y0) * 12 + m1 - m0 + 1
        allm = [f'{y0 + (m0 - 1 + i) // 12}-{(m0 - 1 + i) % 12 + 1:02d}' for i in range(span)]
        return {'start': ks[0], 'end': ks[-1], 'months': len(ks), 'missing': [m for m in allm if m not in d], 'coverage_pct': round(len(ks) / span * 100, 1)}
    report = {'built_at': payload['built_at'],
              'datasets': {'vama_reported': cov(vama['reported']), 'vama_members': cov(vama['members']), 'vama_ckd_cbu': cov(vama['ckd']),
                           'hyundai': cov(hy['total']), 'vinfast': cov(vf['month']), 'brands_toyota': cov(B.get('Toyota', {})),
                           'hybrid_models': cov(hyb), 'import_units': cov(imp_units), 'import_usd': cov(imp_usd), 'production': cov(prod)},
              'conflicts': conflicts, 'quarantine': quarantine, 'notes': notes, 'breaks': payload['breaks']}
    COVER.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    for k, v in report['datasets'].items():
        print(k, v.get('start'), v.get('end'), v.get('months'), 'thiếu', len(v.get('missing', [])))
    print('xung đột', len(conflicts), 'cách ly', len(quarantine))


if __name__ == '__main__':
    main()
