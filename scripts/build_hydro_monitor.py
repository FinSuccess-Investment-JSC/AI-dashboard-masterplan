#!/usr/bin/env python3
"""Dựng data/hydro-monitor.js (window.HYDRO_MONITOR) cho Điện › Bức tranh ngành › Sản lượng doanh nghiệp › Thủy điện (03/12/2026).

Đọc data/hydro/<nguồn>.json (mỗi nguồn do scripts/hydro/fetch_<nguồn>.py tạo, theo data/hydro/SCHEMA.md) và data/power-corp-output.json (PGV).
Gộp thành file gọn cho trình duyệt: chuỗi tháng/quý/năm theo nhà máy, kế hoạch, doanh thu, Qc, ngày (760 ngày gần nhất) cho thủy văn.
Không nội suy, không cộng tháng chưa đủ thành quý/năm; kỳ thiếu để trống.
"""
import json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
H = ROOT / 'data' / 'hydro'
OUT = ROOT / 'data' / 'hydro-monitor.js'
DAYS = 760

# mã hiển thị: (tên, file nguồn, plant_id). Plant tổng hợp (aggregate) không đưa vào chart nhà máy.
COMPANIES = [
    ('SBH', 'Thủy điện Sông Ba Hạ (SBH)', 'sbh', ['sbh-ba-ha']),
    ('VSH', 'Vĩnh Sơn – Sông Hinh (VSH)', 'vsh', ['vsh-vinh-son', 'vsh-song-hinh', 'vsh-thuong-kon-tum']),
    ('SHP', 'Thủy điện Miền Nam (SHP)', 'shp', ['shp-da-siat', 'shp-da-dang-2', 'shp-da-mbri']),
    ('SBA', 'Sông Ba (SBA)', 'sba', ['sba-khe-dien', 'sba-krong-hnang']),
    ('SJD', 'Thủy điện Cần Đơn (SJD)', 'sjd', ['sjd-can-don', 'sjd-ry-ninh-2', 'sjd-na-loi', 'sjd-ha-tay']),
    ('POW', 'PV Power – thủy điện (Hủa Na, Đakđrinh, Nậm Nơn)', 'pow_hydro', ['pow-hua-na', 'pow-nam-non', 'pow-dakdrinh']),
    ('SEB', 'Đầu tư và Phát triển Điện Miền Trung (SEB)', 'others_a', ['seb-ea-krong-rou']),
    ('VPD', 'Phát triển Điện lực Việt Nam (VPD)', 'others_a', ['vpd-khe-bo', 'vpd-bac-binh', 'vpd-nam-ma']),
    ('AVC', 'Thủy điện A Vương (AVC)', 'others_a', ['avc-a-vuong']),
    ('DRL', 'Thủy điện Hạ Long – Đrây H\'Linh 2 (DRL)', 'others_b', ['drl-dray-hlinh-2']),
]
# Doanh nghiệp có dữ liệu nhưng không hiện ở bộ lọc: số của VSH đã nằm trong dòng "Công ty liên kết (VSH, TBC, S3A)" PGV công bố gộp (03/12/2026, theo yêu cầu người dùng)
HIDDEN = {'VSH'}
# TDB (Định Bình) bỏ khỏi Monitor 04/12/2026 theo yêu cầu người dùng: chuỗi quý/tháng rời rạc, nhiều điểm nghi sai (xem issues trong data/hydro/others_b.json); dữ liệu gốc vẫn giữ trong others_b.json
SKIP_STATUS = {'plan'}
RANK = {'actual': 0, 'calculated_from_cumulative': 1, 'provisional': 2}


def load(name):
    p = H / f'{name}.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else None


def flag(status):
    return 0 if status in ('actual', 'calculated_from_cumulative') else 1 if str(status).startswith('partial') else 2


def pick_kind(gen_rows, pid):
    c = {}
    for r in gen_rows:
        if r['plant_id'] == pid and r.get('generation_gwh') is not None and r.get('status') not in SKIP_STATUS and r.get('kind'):
            c[r['kind']] = c.get(r['kind'], 0) + 1
    if not c:
        return None
    return max(c, key=lambda k: (c[k], k == 'generated'))


def series_of(gen_rows, pid, kind=None):
    """{'m','q','y'}: giá trị [GWh, cờ]; cờ 0 = công bố đủ kỳ, 1 = chưa hết kỳ, 2 = tạm tính."""
    m, q, y = {}, {}, {}
    for r in gen_rows:
        if r['plant_id'] != pid or r.get('status') in SKIP_STATUS or r.get('generation_gwh') is None or (kind and r.get('kind') != kind):
            continue
        f, ps = r['frequency'], r['period_start']
        if f == 'month':
            key, d = ps[:7], m
        elif f == 'quarter':
            key, d = f"{ps[:4]}Q{(int(ps[5:7]) - 1) // 3 + 1}", q
        elif f == 'year':
            key, d = ps[:4], y
        else:
            continue
        rank = RANK.get(r.get('status'), 3)
        old = d.get(key)
        if old is None or rank < old[2]:
            d[key] = [round(r['generation_gwh'], 3), flag(r.get('status')), rank]
    for d in (m, q, y):
        for k in d:
            d[k] = d[k][:2]
    # Tháng không có bài công bố riêng nhưng có số lũy kế công bố của hai mốc liền kề cùng năm: suy ra, gắn cờ 2 (suy từ lũy kế).
    # Tháng k = lũy kế(k+1) − lũy kế(k−1) − tháng(k+1); tháng 12 = số năm − lũy kế(11). Chỉ làm khi đủ số gốc, kết quả phải hợp lý (>= 0).
    ytd = {r['period_start'][:7]: r['ytd_gwh'] for r in gen_rows if r['plant_id'] == pid and r['frequency'] == 'month' and r.get('ytd_gwh') is not None and (not kind or r.get('kind') == kind)}
    prm = lambda k: f'{int(k[:4]) - 1}-12' if k[5:] == '01' else f"{k[:4]}-{int(k[5:]) - 1:02d}"
    nxt = lambda k: f"{k[:4]}-{int(k[5:]) + 1:02d}"
    if m:
        first, last = min(m), max(m)
        cur = first
        while cur < last:
            cur = f"{int(cur[:4]) + (int(cur[5:]) // 12)}-{(int(cur[5:]) % 12) + 1:02d}"
            if cur in m:
                continue
            mo = int(cur[5:])
            v = None
            if mo == 1:
                continue
            if mo < 12 and nxt(cur) in m and nxt(cur) in ytd and prm(cur) in ytd:
                v = ytd[nxt(cur)] - ytd[prm(cur)] - m[nxt(cur)][0]
            elif mo == 12 and cur[:4] in y and prm(cur) in ytd:
                v = y[cur[:4]][0] - ytd[prm(cur)]
            if v is not None and -0.02 <= v:
                m[cur] = [round(max(v, 0), 3), 2]
    # quý/năm cộng từ tháng chỉ khi đủ tháng và mọi tháng đều là số công bố đủ kỳ
    for k in {f"{mm[:4]}Q{(int(mm[5:7]) - 1) // 3 + 1}" for mm in m}:
        if k in q:
            continue
        yy, qq = int(k[:4]), int(k[5])
        ms = [f'{yy}-{3 * (qq - 1) + i:02d}' for i in (1, 2, 3)]
        if all(x in m and m[x][1] != 1 for x in ms):
            q[k] = [round(sum(m[x][0] for x in ms), 3), max(m[x][1] for x in ms)]
    for yy in {mm[:4] for mm in m}:
        if yy in y:
            continue
        ms = [f'{yy}-{i:02d}' for i in range(1, 13)]
        if all(x in m and m[x][1] != 1 for x in ms):
            y[yy] = [round(sum(m[x][0] for x in ms), 3), max(m[x][1] for x in ms)]
    return {'m': dict(sorted(m.items())), 'q': dict(sorted(q.items())), 'y': dict(sorted(y.items()))}


def daily_of(d, pid, since):
    gen = {r['period_start']: r['generation_gwh'] for r in d.get('generation', [])
           if r['plant_id'] == pid and r['frequency'] == 'day' and r.get('generation_gwh') is not None and r['period_start'] >= since}
    hyd = {r['observation_date']: r for r in d.get('hydrology', []) if r['plant_id'] == pid and r['observation_date'] >= since}
    if not gen and not hyd:
        return None
    start = date.fromisoformat(since)
    last = date.fromisoformat(max(list(gen) + list(hyd)))
    days = [(start + timedelta(i)).isoformat() for i in range((last - start).days + 1)]

    def pick(k):
        return [None if x not in hyd or hyd[x].get(k) is None else round(hyd[x][k], 2) for x in days]

    out = {'from': since, 'gen': [None if x not in gen else round(gen[x], 3) for x in days], 'level': pick('upstream_level_m'), 'inflow': pick('inflow_m3s'),
           'discharge': pick('total_discharge_m3s'), 'rain': pick('rainfall_mm')}
    return {k: v for k, v in out.items() if k in ('from', 'gen') or any(x is not None for x in v)}


def main():
    since = (date.today() - timedelta(days=DAYS)).isoformat()
    out = {'schema': 1, 'built': date.today().isoformat(), 'companies': [], 'plants': {}, 'series': {}, 'plan': {}, 'revenue': {}, 'avg_price': {}, 'qc': {}, 'daily': {}, 'notes': {}}
    last = ''
    for code, name, src, pids in COMPANIES:
        d = load(src)
        if not d:
            print(f'{code}: chưa có data/hydro/{src}.json, bỏ qua')
            continue
        pl = {p['plant_id']: p for p in d['plants']}
        gens = d.get('generation', [])
        shown = []
        for pid in pids:
            if pid not in pl:
                continue
            kd = pick_kind(gens, pid)
            s = series_of(gens, pid, kd)
            if not (s['m'] or s['q'] or s['y']):
                continue
            kinds = [kd] if kd else []
            p = pl[pid]
            out['plants'][pid] = {'name': p['name'], 'cap': p.get('installed_capacity_mw'), 'kind': kinds[0] if kinds else None, 'company': code}
            out['series'][pid] = s
            shown.append(pid)
            for r in d.get('plan', []):
                if r['plant_id'] == pid and r.get('plan_gwh') is not None:
                    out['plan'].setdefault(pid, {})[str(r['year'])] = r['plan_gwh']
            rrows = [r for r in d.get('revenue', []) if r['plant_id'] == pid and r['frequency'] == 'month' and r.get('revenue_vnd') is not None]
            mk = [r for r in rrows if 'thị trường điện' in (r.get('definition') or '')]
            rrows = mk or rrows  # POW: chỉ dùng một định nghĩa (doanh thu bán điện tạm tính thị trường điện) để các tháng so sánh được
            rev = {r['period_start'][:7]: round(r['revenue_vnd'] / 1e9, 3) for r in rrows}
            if rev:
                out['revenue'][pid] = dict(sorted(rev.items()))
            ap = {r['period']: r['avg_price_vnd_per_kwh'] for r in d.get('avg_price', [])
                  if r['plant_id'] == pid and r['frequency'] == 'month' and r.get('avg_price_vnd_per_kwh')}
            if not ap and rev:  # nguồn không công bố giá: doanh thu / sản lượng cùng tháng (tính toán, không phải giá PPA)
                for mo, rv in rev.items():
                    g = series_of_m.get(mo) if (series_of_m := s['m']) else None
                    if g and g[0] > 0:
                        ap[mo] = round(rv * 1e9 / (g[0] * 1e6), 1)
            if ap:
                out['avg_price'][pid] = dict(sorted(ap.items()))
            qc = {r['period_start'][:7]: r['qc_gwh'] for r in gens if r['plant_id'] == pid and r['frequency'] == 'month' and r.get('qc_gwh') is not None}
            if qc:
                out['qc'][pid] = dict(sorted(qc.items()))
            dd = daily_of(d, pid, since)
            if dd:
                out['daily'][pid] = dd
        tot = None
        if code == 'VSH' and 'vsh-total' in pl:
            tot = 'vsh-total'
            out['plants'][tot] = {'name': 'Tổng VSH (thương phẩm)', 'cap': 356, 'kind': 'commercial', 'company': code, 'agg': True}
            out['series'][tot] = series_of(gens, tot, pick_kind(gens, tot))
        if shown:
            out['companies'].append({'code': code, 'name': name, 'plants': shown, 'total': tot, 'last': d.get('last_data_date'), **({'hidden': True} if code in HIDDEN else {})})
            last = max(last, d.get('last_data_date') or '')
    # CHP: số liệu A Lưới do người dùng cung cấp (data/hydro/chp.json); Cư Jút là điện mặt trời nên không vào nhóm thủy điện
    chp = load('chp')
    if chp:
        pid = 'chp-a-luoi'
        flagof = lambda st: 2 if st in ('chart_extracted', 'estimated', 'estimated_zero') else 0
        q = {r['period'][:4] + 'Q' + r['period'][5]: [r['generation_gwh'], flagof(r['data_status'])] for r in chp['generation'] if r['plant_id'] == pid and r['frequency'] == 'quarter' and r.get('generation_gwh') is not None}
        y = {r['period']: [r['commercial_generation_gwh'], 0] for r in chp['generation'] if r['plant_id'] == pid and r['frequency'] == 'year' and r.get('commercial_generation_gwh') is not None}
        out['plants'][pid] = {'name': 'Thủy điện A Lưới', 'cap': 170, 'kind': 'commercial', 'company': 'CHP'}
        out['series'][pid] = {'m': {}, 'q': dict(sorted(q.items())), 'y': dict(sorted(y.items()))}
        out['companies'].append({'code': 'CHP', 'name': 'Thủy điện miền Trung (CHP)', 'plants': [pid], 'last': '2026-09-30'})
        last = max(last, '2026-09-30')
    # TBC: dữ liệu quý Thác Bà 1 (data/hydro/tbc.json, bộ số liệu sơ bộ); không gồm Thác Bà 2, Mường Hum, Bản Xèo
    tbc = load('tbc')
    if tbc:
        pid = tbc['plants'][0]['plant_id']
        q = {}
        for r in tbc['points']:
            if r['metric'] == 'volume_million_kwh' and r['value'] is not None:
                q[r['period'][:4] + 'Q' + r['period'][5]] = [r['value'], 2 if r['data_status'] == 'derived' else 0]
        out['plants'][pid] = {'name': 'Thủy điện Thác Bà 1', 'cap': 120, 'kind': 'commercial', 'company': 'TBC'}
        out['series'][pid] = {'m': {}, 'q': dict(sorted(q.items())), 'y': {}}
        out['companies'].append({'code': 'TBC', 'name': 'Thủy điện Thác Bà (TBC)', 'plants': [pid], 'last': '2026-09-30'})
        last = max(last, '2026-09-30')
    # REE: sản lượng mảng thủy điện (số 100% nhà máy trong danh mục, trùng với VSH, TBC, SBH, CHP, TMP, SHP...) từ model của người dùng; không cộng với các doanh nghiệp đó (overlap)
    ree = load('ree')
    if ree:
        pid = 'ree-hydro'
        qh = {p[:4] + 'Q' + p[5]: [v['value'], 2] for p, v in ree['quarter_calculated'].get('hydro', {}).items()}
        yh = {y: [v['value'], 0] for y, v in ree['annual'].get('hydro', {}).items()}
        out['plants'][pid] = {'name': 'REE – thủy điện (số 100% nhà máy)', 'cap': None, 'kind': 'generated', 'company': 'REE'}
        out['series'][pid] = {'m': {}, 'q': dict(sorted(qh.items())), 'y': dict(sorted(yh.items()))}
        out['companies'].append({'code': 'REE', 'name': 'REE – danh mục thủy điện (số 100% nhà máy)', 'plants': [pid], 'last': '2026-09-30', 'overlap': True})
        last = max(last, '2026-09-30')
    # PGV: phần thủy điện của PGV (Buôn Kuốp, công ty liên kết VSH/TBC/S3A) chuyển sang nhóm thủy điện
    pg = ROOT / 'data' / 'power-corp-output.json'
    if pg.exists():
        c = json.loads(pg.read_text(encoding='utf-8'))['companies'].get('PGV')
        if c:
            est = set(c.get('estimated') or [])
            shown = []
            for p in c['plants']:
                if p['type'] != 'hydro':
                    continue
                pid = 'pgv-' + p['id']
                m = {mo: [v, 2 if mo in est else 0] for mo, v in zip(c['months'], c['output'][p['id']]) if v is not None}
                out['plants'][pid] = {'name': p['name'], 'cap': 86 if p['id'] == 'buonkuop' else None, 'kind': 'generated', 'company': 'PGV'}
                out['series'][pid] = {'m': m, 'q': {}, 'y': {}}
                shown.append(pid)
            out['companies'].append({'code': 'PGV', 'name': 'EVNGENCO3 – phần thủy điện (PGV)', 'plants': shown, 'last': c['months'][-1] + '-28'})
    # Mực nước, nước về hồ, xả (bình quân tháng) lấy lại từ dữ liệu EVN đã có trong Dashboard (data/hydro-reservoirs.js, Reservoir Monitor) cho nhà máy khớp đúng tên hồ
    evn = ROOT / 'data' / 'hydro-reservoirs.js'
    if evn.exists():
        txt0 = evn.read_text(encoding='utf-8')
        rows = json.loads(txt0[txt0.index('=') + 1:].rstrip().rstrip(';'))['monthly']
        MAP = {'sbh-ba-ha': 'Sông Ba Hạ', 'vsh-song-hinh': 'Sông Hinh', 'vsh-thuong-kon-tum': 'Thượng Kon Tum', 'pgv-buonkuop': 'Buôn Kuốp',
               'avc-a-vuong': 'A Vương', 'tbc-thac-ba': 'Thác Bà', 'vpd-khe-bo': 'Khe Bố'}
        out['hyd'] = {}
        for pid, rname in MAP.items():
            if pid not in out['plants']:
                continue
            m = {r['month']: [r.get('level'), r.get('inflow'), r.get('spill'), r.get('level_n')] for r in rows if r['reservoir'] == rname and r.get('days', 0) >= 20}
            if m:
                out['hyd'][pid] = {'reservoir': rname, 'm': dict(sorted(m.items()))}
    out['notes'] = {'PGV': 'Công ty liên kết (VSH, TBC, S3A) là số PGV công bố gộp, đã gồm VSH nên VSH không hiển thị riêng.', 'VSH': 'VSH không hiển thị riêng trong bộ lọc: sản lượng VSH nằm trong dòng "Công ty liên kết (VSH, TBC, S3A)" của PGV (PGV sở hữu 30,55% VSH). Số liệu VSH vẫn lưu trong data/hydro/vsh.json.'}
    out['as_of'] = last
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text('window.HYDRO_MONITOR=' + txt + ';\n', encoding='utf-8', newline='\n')
    print(f'{len(out["companies"])} doanh nghiệp, {len(out["plants"])} nhà máy, {len(txt) / 1e6:.2f} MB, đến {last}')


if __name__ == '__main__':
    main()
