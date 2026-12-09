#!/usr/bin/env python3
"""Thu thap + chuan hoa chuoi chu ky Van tai bien -> data/raw/cycle/ship/series/<id>.json (idempotent).

Chay: python data/raw/cycle/ship/collect_ship_series.py  (tu thu muc goc repo; mang chi can cho East Money va NY Fed)
Loi mang -> giu file cu (khong ghi de bang du lieu rong).
"""
from __future__ import annotations

import calendar
import datetime as dt
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent / 'series'
CACHE = Path(__file__).resolve().parent / '_cache'
OUT.mkdir(exist_ok=True)
CACHE.mkdir(exist_ok=True)
TODAY = dt.date(2026, 12, 10)
FETCHED = TODAY.isoformat()


def jl(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def eom(y, m):
    return dt.date(y, m, calendar.monthrange(y, m)[1])


def known_after_month(p, lag):
    y, m = int(p[:4]), int(p[5:7])
    return (eom(y, m) + dt.timedelta(days=lag)).isoformat()


def save(sid, meta, rows):
    rows = [r for r in rows if r['v'] is not None]
    if not rows:
        print('SKIP (rong)', sid)
        return
    meta = dict(meta)
    meta.update({'id': sid, 'fetched': FETCHED, 'rows': rows})
    order = ['id', 'label', 'unit', 'freq', 'source', 'source_url', 'definition', 'role', 'direction', 'transform_hint',
             'publication_lag_days', 'status', 'fetched', 'origin', 'formula', 'note']
    o = {k: meta[k] for k in order if k in meta}
    o.update({k: v for k, v in meta.items() if k not in o})
    (OUT / f'{sid}.json').write_text(json.dumps(o, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{sid:28s} {len(rows):5d}  {rows[0]["p"]} .. {rows[-1]["p"]}')


def get(url, tries=4):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except Exception:  # noqa: BLE001
            if i == tries - 1:
                raise


# ---------------------------------------------------------------- 1. Baltic (East Money) ngay, tu 2015
EM = ('https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_INDUSTRY_INDEX&columns=REPORT_DATE,INDICATOR_VALUE'
      '&filter=(INDICATOR_ID%3D%22{id}%22)&sortColumns=REPORT_DATE&sortTypes=-1&pageSize=500&pageNumber={p}&source=WEB&client=WEB')
BALTIC = {
    'bdi': ('EMI00107664', 'Baltic Dry Index (BDI)', 'Chi so cuoc tau hang roi kho tong hop (Capesize/Panamax/Supramax), vi du bulk: VOS, VNA',
            'coincident', +1),
    'bci': ('EMI00107666', 'Baltic Capesize Index (BCI)', 'Cuoc tau Capesize (quang sat, than) - tham chieu hang roi lon', 'coincident', +1),
    'bpi': ('EMI00107665', 'Baltic Panamax Index (BPI)', 'Cuoc tau Panamax (than, ngu coc)', 'coincident', +1),
    'bsi': ('EMI00107667', 'Baltic Supramax Index (BSI)', 'Cuoc tau Supramax - nhom gan nhat voi tau hang roi co nho cua VN (VOS, VNA)', 'coincident', +1),
    'bdti': ('EMI00107668', 'Baltic Dirty Tanker Index (BDTI)', 'Cuoc tau dau tho/dau nang (spot) - tham chieu PVT, tau dau tho', 'coincident', +1),
    'bcti': ('EMI00107669', 'Baltic Clean Tanker Index (BCTI)', 'Cuoc tau san pham (xang dau tinh che) - tham chieu VTO, VIP, PVP', 'coincident', +1),
}


def baltic():
    for sid, (iid, label, definition, role, dr) in BALTIC.items():
        rows, p = [], 1
        try:
            while True:
                data = (json.loads(get(EM.format(id=iid, p=p)))['result'] or {}).get('data') or []
                rows += [(r['REPORT_DATE'][:10], float(r['INDICATOR_VALUE'])) for r in data if r.get('INDICATOR_VALUE') is not None]
                if len(data) < 500 or rows[-1][0] < '2015-01-01':
                    break
                p += 1
        except Exception as e:  # noqa: BLE001
            print('East Money loi', sid, e)
            continue
        keep = {d: v for d, v in rows if d >= '2015-01-01' and dt.date.fromisoformat(d).weekday() < 5}
        out = [{'p': d, 'v': v, 'known': d} for d, v in sorted(keep.items())]
        save(sid, {
            'label': label, 'unit': 'diem', 'freq': 'D', 'source': 'Baltic Exchange qua East Money datacenter (EMI chart)',
            'source_url': f'https://data.eastmoney.com/cjsj/hyzs_list_{iid}.html', 'definition': definition,
            'role': role, 'direction': dr, 'transform_hint': 'monthly_mean -> yoy3m (hoac mean quy)',
            'publication_lag_days': 0, 'status': 'actual',
            'note': 'East Money lap lai gia tri cuoi tuan/ngay le Baltic: da bo thu 7, CN; ngay le thuong gap trong tuan con lap -> bo qua khi lay trung binh thang.',
        }, out)


# ---------------------------------------------------------------- 2. NSO / Hai quan thang (tu repo)
def monthly_rows(recs, lag, last_complete='2026-11'):
    out = []
    for r in recs:
        p = r['date'][:7]
        if p > last_complete:
            continue
        out.append({'p': p, 'v': r['value'], 'known': known_after_month(p, lag)})
    return out


def macro():
    pub = jl('data/shipping-public-data.json')['blocks']
    macro = pub['macro']['series']
    spec = {
        'vn_sea_freight': ('sea_freight', 'San luong van chuyen hang hoa duong bien VN', 'nghin tan', 'coincident', +1, 'yoy3m',
                           'San luong van tai duong bien (bao gom ven bien + vien duong) theo thang'),
        'vn_overseas_freight': ('overseas_freight', 'San luong van chuyen hang hoa ngoai nuoc (vien duong) VN', 'nghin tan', 'coincident', +1, 'yoy3m',
                                'Phan van chuyen hang hoa ngoai nuoc cua doi tau VN - phan sat nhat voi tau bien VN'),
        'vn_exports': ('exports', 'Kim ngach xuat khau hang hoa VN', 'trieu USD', 'leading', +1, 'yoy3m',
                       'Gia tri xuat khau hang hoa theo thang (Hai quan/NSO)'),
        'vn_imports': ('imports', 'Kim ngach nhap khau hang hoa VN', 'trieu USD', 'leading', +1, 'yoy3m',
                       'Gia tri nhap khau hang hoa theo thang (Hai quan/NSO); tu 2015'),
    }
    for sid, (key, label, unit, role, dr, tr, df) in spec.items():
        s = macro[key]
        lag = 6 if key in ('sea_freight', 'overseas_freight') else 10
        save(sid, {'label': label, 'unit': unit, 'freq': 'M', 'source': s['source'], 'source_url': s['url'], 'definition': df,
                   'role': role, 'direction': dr, 'transform_hint': tr, 'publication_lag_days': lag, 'status': 'actual',
                   'origin': f'data/shipping-public-data.json blocks.macro.series.{key}',
                   'note': 'NSO bieu so lieu KT-XH thang (phat hanh khoang ngay 2-6 thang sau); da loai thang chua tron.'},
             monthly_rows(s['records'], lag))
    # ppi quy
    s = macro['ppi_sea']
    rows = []
    for r in s['records']:
        y, m = int(r['date'][:4]), int(r['date'][5:7])
        p = f'{y}Q{(m - 1) // 3 + 1}'
        rows.append({'p': p, 'v': r['value'], 'known': (eom(y, m) + dt.timedelta(days=6)).isoformat()})
    save('vn_ppi_sea_yoy', {'label': 'Chi so gia van tai ven bien va vien duong, so cung ky', 'unit': '%', 'freq': 'Q',
                            'source': s['source'], 'source_url': s['url'],
                            'definition': 'PPI dich vu van tai ven bien/vien duong, % so cung ky - gia cuoc thuc nhan cua doanh nghiep VN (da la YoY)',
                            'role': 'coincident', 'direction': +1, 'transform_hint': 'level (da la YoY)', 'publication_lag_days': 6,
                            'status': 'actual', 'origin': 'data/shipping-public-data.json blocks.macro.series.ppi_sea'}, rows)
    # Brent
    s = pub['commodity']['series']['brent']
    rows = [{'p': r['date'][:7], 'v': r['value'], 'known': r['date']} for r in s['records'] if r['date'][:7] <= '2026-11']
    # moi thang 1 dong: lay ngay cuoi cung cua thang
    seen = {}
    for r in rows:
        seen[r['p']] = r
    save('brent_monthly', {'label': 'Dau Brent (gia cuoi thang)', 'unit': 'USD/thung', 'freq': 'M', 'source': s['source'], 'source_url': s.get('url', ''),
                           'definition': 'Gia dau Brent EIA, phien cuoi thang; chi phi nhien lieu (voyage) va cau van tai dau', 'role': 'leading',
                           'direction': -1, 'transform_hint': 'yoy3m',
                           'publication_lag_days': 1, 'status': 'actual', 'origin': 'data/shipping-public-data.json blocks.commodity.series.brent',
                           'note': 'Chieu tac dong khac nhau: chi phi nhien lieu cho tau thuong tuyen (-), nhung dau cao keo cau tanker khu vuc/hanh trinh (+). Cau hinh xu ly.'},
         list(seen.values()))


# ---------------------------------------------------------------- 3. Fearnleys TC/gia tau (tu repo)
def fearnleys():
    pub = jl('data/shipping-public-data.json')['blocks']['fearnleys']['series']
    spec = {
        'tc1y_vlcc': ('tanker', 'leading'), 'tc1y_suezmax': ('tanker', 'leading'), 'tc1y_aframax': ('tanker', 'leading'),
        'tc1y_capesize': ('bulk', 'leading'), 'tc1y_panamax': ('bulk', 'leading'), 'tc1y_supramax': ('bulk', 'leading'),
        'tc1y_handysize': ('bulk', 'leading'), 'sh5_mr': ('tanker', 'lagging'), 'sh5_aframax': ('tanker', 'lagging'),
        'nb_product_tanker': ('tanker', 'lagging'), 'nb_vlcc': ('tanker', 'lagging'), 'vlcc_avail_meg': ('tanker', 'leading'),
        'vlcc_fixtures': ('tanker', 'coincident'),
    }
    for k, (grp, role) in spec.items():
        s = pub[k]
        rows = [{'p': r['date'], 'v': r['value'], 'known': r['date']} for r in s['records']]
        save(f'fearn_{k}', {'label': s['name'], 'unit': s['unit'], 'freq': 'D', 'source': 'Fearnleys Weekly Report (Fearnleys/Wi, bang 362)',
                            'source_url': 'https://www.hellenicshippingnews.com/ (bao cao Fearnleys hang tuan)', 'definition': s['name'] + ' - diem lay mau cuoi tuan, khoang 1 lan/thang',
                            'role': role, 'direction': +1, 'transform_hint': 'level / yoy neu du 12 thang', 'publication_lag_days': 3, 'status': 'partial',
                            'origin': 'data/shipping-public-data.json blocks.fearnleys.series.' + k,
                            'note': 'Chi tu 01/2024 (~36 diem): qua ngan cho kiem dinh thong ke chu ky; dung de doi chieu/dien giai, khong dieu khien pha.'}, rows)


# ---------------------------------------------------------------- 4. PortWatch (chokepoint, tong theo thang)
def portwatch():
    d = jl('data/raw/public/portwatch-chokepoints.json')
    ports = d['ports']
    byname = {v['portname']: v for v in ports.values()}

    def monthly(port, field):
        v = byname[port]
        arr = v['f'][field]
        agg = {}
        for date, x in zip(v['dates'], arr):
            if x is None:
                continue
            agg.setdefault(date[:7], []).append(x)
        out = {}
        for p, xs in agg.items():
            y, m = int(p[:4]), int(p[5:7])
            if len(xs) < calendar.monthrange(y, m)[1] or p > '2026-11':  # thang chua tron/thieu ngay -> bo
                continue
            out[p] = sum(xs)
        return out

    spec = {
        'pw_malacca_drybulk_dwt': ('Malacca Strait', 'capacity_dry_bulk', 'Trong tai (DWT) tau hang roi qua eo Malacca (tong thang)',
                                   'coincident', +1, 'Dong chay hang roi Dong Nam A - Trung Quoc'),
        'pw_malacca_tanker_dwt': ('Malacca Strait', 'capacity_tanker', 'Trong tai tau dau qua eo Malacca (tong thang)', 'coincident', +1,
                                  'Dong chay dau Trung Dong - Dong A, cau tau dau/ton-dam'),
        'pw_hormuz_tanker_dwt': ('Strait of Hormuz', 'capacity_tanker', 'Trong tai tau dau qua eo Hormuz (tong thang)', 'coincident', +1,
                                 'Xuat khau dau tho Vinh Ba Tu (cau VLCC)'),
        'pw_cape_cargo_dwt': ('Cape of Good Hope', 'capacity_cargo', 'Trong tai tau hang qua Mui Hao Vong (tong thang)', 'leading', +1,
                              'Doi tuyen quanh Phi (Bien Do - Hong Hai bi tac) keo dai ton-dam, thit cung -> cuoc cao'),
        'pw_suez_cargo_dwt': ('Suez Canal', 'capacity_cargo', 'Trong tai tau hang qua kenh Suez (tong thang)', 'leading', -1,
                              'Suez giam = doi tuyen quanh Phi (cung hieu dung giam, cuoc tang); nghich chieu voi cuoc'),
    }
    for sid, (port, field, label, role, dr, df) in spec.items():
        m = monthly(port, field)
        rows = [{'p': p, 'v': v, 'known': known_after_month(p, 7)} for p, v in sorted(m.items())]
        save(sid, {'label': label, 'unit': 'DWT/thang', 'freq': 'M', 'source': 'IMF PortWatch Daily_Chokepoints_Data (AIS, uoc tinh)',
                   'source_url': 'https://portwatch.imf.org/', 'definition': df + f' (truong {field}, cong don ngay)',
                   'role': role, 'direction': dr, 'transform_hint': 'yoy3m', 'publication_lag_days': 7, 'status': 'actual',
                   'origin': 'data/raw/public/portwatch-chokepoints.json (ports.*.f.' + field + ')',
                   'formula': f'sum theo thang cua {field} tai {port}; chi giu thang du ngay; AIS uoc tinh, bi hieu chinh hoi to',
                   'note': 'PortWatch cap nhat hang tuan (tre ~4-7 ngay); gia tri gan day co the sua. Thu tu don vi: truong capacity_* la trong tai DWT cua cac tau qua cua.'}, rows)


# ---------------------------------------------------------------- 5. PortWatch Viet Nam (Wi) - khoi luong hang theo loai tau
def pw_vn():
    pwb = jl('data/port-public-data.json')['blocks']['portwatch']['series']
    spec = {'pw_vn_container_exp': 'pw_container_exp', 'pw_vn_container_imp': 'pw_container_imp', 'pw_vn_drybulk_exp': 'pw_drybulk_exp',
            'pw_vn_drybulk_imp': 'pw_drybulk_imp', 'pw_vn_tanker_exp': 'pw_tanker_exp', 'pw_vn_tanker_imp': 'pw_tanker_imp'}
    for sid, key in spec.items():
        s = pwb[key]
        rows = [{'p': r['date'][:7], 'v': r['value'], 'known': known_after_month(r['date'][:7], 10)} for r in s['records']]
        save(sid, {'label': s['name'], 'unit': s['unit'], 'freq': 'M', 'source': 'IMF PortWatch (AIS, uoc tinh) qua WiData',
                   'source_url': 'https://portwatch.imf.org/', 'definition': s['name'] + ' - theo thang, tu cac chuyen tau AIS',
                   'role': 'coincident', 'direction': +1, 'transform_hint': 'yoy3m', 'publication_lag_days': 10, 'status': 'actual',
                   'origin': 'data/port-public-data.json blocks.portwatch.series.' + key + f' (Wi indicator {s["indicator_id"]})',
                   'note': 'Cap nhat toi 10/2026 (T11 chua co qua Wi). Do hang qua cang VN, khong phai tau VN van chuyen.'}, rows)


# ---------------------------------------------------------------- 6. GSCPI (NY Fed)
def gscpi():
    import xlrd
    f = CACHE / 'gscpi.xls'
    try:
        data = get('https://www.newyorkfed.org/medialibrary/research/interactives/gscpi/downloads/gscpi_data.xlsx')
        f.write_bytes(data)
    except Exception as e:  # noqa: BLE001
        print('GSCPI tai loi', e)
        if not f.exists():
            return
    wb = xlrd.open_workbook(str(f))
    s = wb.sheet_by_name('GSCPI Monthly Data')
    rows = []
    for i in range(1, s.nrows):
        a, b = s.row_values(i)[:2]
        if not a or b in ('', None):
            continue
        d = dt.datetime.strptime(a, '%d-%b-%Y').date()
        if d.year < 2015:
            continue
        p = d.strftime('%Y-%m')
        rows.append({'p': p, 'v': round(float(b), 4), 'known': known_after_month(p, 5)})
    save('gscpi', {'label': 'Global Supply Chain Pressure Index (NY Fed)', 'unit': 'do lech chuan', 'freq': 'M',
                   'source': 'Federal Reserve Bank of New York', 'source_url': 'https://www.newyorkfed.org/research/policy/gscpi',
                   'definition': 'Chi so ap luc chuoi cung ung toan cau (gom cuoc container/hang roi Baltic, PMI giao hang, ton kho) - sai lech chuan so voi TB',
                   'role': 'leading', 'direction': +1, 'transform_hint': 'level', 'publication_lag_days': 5, 'status': 'actual',
                   'note': 'GSCPI duoc hieu chinh hoi to (phien ban co the doi). Do tinh sach thanh phan co cuoc Baltic nen khong doc lap hoan toan voi BDI.'}, rows)


# ---------------------------------------------------------------- 7. Container: WCI/FBX (ngan)
def container():
    w = jl('data/raw/public/drewry-wci-weekly.json')
    rows = [{'p': d, 'v': v['composite'], 'known': d} for d, v in sorted(w['weeks'].items()) if v.get('composite') is not None]
    save('wci_composite', {'label': 'Drewry World Container Index (composite)', 'unit': 'USD/FEU', 'freq': 'D', 'source': 'Drewry (qua Hellenic Shipping News)',
                           'source_url': w['url'], 'definition': 'Cuoc container spot tong hop 8 tuyen chinh, hang tuan (thu Nam)', 'role': 'coincident',
                           'direction': +1, 'transform_hint': 'level', 'publication_lag_days': 0, 'status': 'partial',
                           'origin': 'data/raw/public/drewry-wci-weekly.json',
                           'note': 'Chi co 16 tuan (08-12/2026): khong du lich su; Drewry/FBX khong co lich su mien phi trong repo, SCFI/CCFI khong lay duoc.'}, rows)
    f = jl('data/raw/public/fbx.json')
    rows = []
    for d, q in sorted(f['days'].items()):
        v = q.get('FBX') if isinstance(q, dict) else None
        if isinstance(v, (int, float)):
            rows.append({'p': d, 'v': v, 'known': d})
    save('fbx_global', {'label': 'Freightos Baltic Index (FBX toan cau)', 'unit': 'USD/FEU', 'freq': 'D', 'source': 'Freightos FBX (trang cong khai, script doc gia tri moi nhat)',
                        'source_url': f['url'], 'definition': 'Cuoc container FBX tong hop toan cau', 'role': 'coincident', 'direction': +1,
                        'transform_hint': 'level', 'publication_lag_days': 0, 'status': 'partial', 'origin': 'data/raw/public/fbx.json',
                        'note': 'Chi 21 anh chup (11-12/2026); ngay = ngay script doc trang.'}, rows)


# ---------------------------------------------------------------- 8. Doanh thu/loi nhuan quy theo nhom (xac nhan)
def known_q(p):
    y, q = int(p[:4]), int(p[5])
    return (eom(y, q * 3) + dt.timedelta(days=30)).isoformat()


def financials():
    f = jl('data/ship-financials.json')
    per = f['periods']
    data = f['data']
    groups = {'tanker': ['PVT', 'VTO', 'VIP', 'GSP'], 'bulk': ['VOS', 'VNA'], 'container': ['HAH']}
    groups_all = groups['tanker'] + groups['bulk'] + groups['container']
    for g, tk in list(groups.items()) + [('all', groups_all)]:
        for item, name in (('revenue', 'Doanh thu thuan'), ('gross', 'Loi nhuan gop'), ('npat_parent', 'LNST co dong cong ty me')):
            rows = []
            for i, p in enumerate(per):
                vs = [data[t][item][i] for t in tk]
                if any(v is None for v in vs):
                    continue
                rows.append({'p': p, 'v': round(sum(vs), 3), 'known': known_q(p)})
            save(f'fin_{g}_{item}', {'label': f'{name} nhom {g} ({"+".join(tk)})', 'unit': 'ty VND', 'freq': 'Q', 'source': 'BCTC hop nhat theo quy (VNDirect finfo)',
                                     'source_url': f['url'] if f.get('url') else 'https://finfo.vndirect.com.vn/', 'definition': f'Tong {name} quy cua {", ".join(tk)}',
                                     'role': 'lagging', 'direction': +1, 'transform_hint': 'yoy', 'publication_lag_days': 30, 'status': 'actual',
                                     'origin': 'data/ship-financials.json data.<ticker>.' + item,
                                     'formula': 'sum(' + ', '.join(tk) + f').{item} theo quy; chi giu quy du so lieu moi ma',
                                     'note': 'Loai PVP khoi nhom tanker vi PVT hop nhat PVP (tranh tinh trung). GSP: PVT co lien ket/hop nhat chua doi chieu -> kiem tra truoc khi dung. Ngay cong bo = cuoi quy + 30 ngay (uoc luong bao thu, chua co ngay thuc te).'}, rows)


# ---------------------------------------------------------------- 9. Orderbook/doi tau (nhap tay co nguon, chi 2 diem)
def orderbook():
    url = 'https://www.breakwaveadvisors.com/insights/2026/12/9/dry-bulk-fleet-expansion-can-recycling-offset-the-upcoming-delivery-wave'
    save('drybulk_orderbook_fleet_pct', {
        'label': 'Orderbook / doi tau hang roi (DWT, tau tren 10.000 DWT)', 'unit': '%', 'freq': 'M', 'source': 'Breakwave Advisors (bai 09/12/2026)',
        'source_url': url, 'definition': 'Tong DWT dang dong moi / tong DWT doi tau hang roi >10k DWT, cuoi thang',
        'role': 'leading', 'direction': -1, 'transform_hint': 'level', 'publication_lag_days': 9, 'status': 'partial',
        'note': 'Chi 2 diem (11/2025: 11,0%; 11/2026: 16,1% - doi tau 15.219 tau, 1,106 ty DWT, so lieu 30/11/2026). Doi chieu: BRS 11,8% theo so tau. Khong co chuoi lich su mien phi; tanker/container chua tim duoc.'},
        [{'p': '2025-11', 'v': 11.0, 'known': '2026-12-09'}, {'p': '2026-11', 'v': 16.1, 'known': '2026-12-09'}])


if __name__ == '__main__':
    for fn in (baltic, macro, fearnleys, portwatch, pw_vn, gscpi, container, financials, orderbook):
        try:
            fn()
        except Exception as e:  # noqa: BLE001
            print('LOI', fn.__name__, e)
