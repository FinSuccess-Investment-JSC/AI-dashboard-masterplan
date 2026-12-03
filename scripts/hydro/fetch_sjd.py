#!/usr/bin/env python
"""SJD (Thuy dien Can Don) - san luong thang cac nha may tu Google Sheet cong khai nhung tren candon.com.vn.
Chay: python scripts/hydro/fetch_sjd.py [--backfill]
 - Doc trang bai viet -> tim iframe pubhtml -> danh sach tab (gid) -> tai CSV (published-to-web, khong can xac thuc).
 - Luu ban goc data/raw/hydro/sjd/<ten>_<ngay>.<ext> (chi tao file moi neu noi dung doi).
 - Ghi data/hydro/sjd.json theo SCHEMA.md; loi nguon -> giu du lieu cu, thoat ma 2.
--backfill: them tai bang ke hoach 2025 (snapshot cu, lay ke hoach thang/nam)."""
import csv, hashlib, io, json, re, sys, time, glob, os, datetime as dt
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'data', 'raw', 'hydro', 'sjd')
OUT = os.path.join(ROOT, 'data', 'hydro', 'sjd.json')
UA = {'User-Agent': 'Mozilla/5.0 (compatible; research-bot)'}
PAGE = 'https://candon.com.vn/tong-hop-san-luong-dien-cac-nha-may/'
CATEGORY = 'https://candon.com.vn/category/san-xuat-dien/thong-tin-sxd-can-don/'
PLAN_DOC = '2PACX-1vRqn5e4Y0ZU47axMccONJfFgmIC-_HMLykPnKDTxmgpQ9rwKiGfH8LmEkk8nlsOkg'
PLAN_POST = 'https://candon.com.vn/bang-tong-hop-san-luong-dien-2021/'
PLANTS = {
    'CẦN ĐƠN': dict(plant_id='sjd-can-don', name='Cần Đơn', cap=77.6, prov='Bình Phước (nay Đồng Nai)', basin='Sông Bé', cod='2003-11-20'),
    'RY NINH II': dict(plant_id='sjd-ry-ninh-2', name='Ry Ninh II', cap=None, prov='', basin='', cod=None),
    'NÀ LƠI': dict(plant_id='sjd-na-loi', name='Nà Lơi', cap=None, prov='', basin='', cod=None),
    'HÀ TÂY': dict(plant_id='sjd-ha-tay', name='Hà Tây', cap=None, prov='', basin='', cod=None),
}
PLAN_COLS = {'sjd-can-don': 1, 'sjd-ry-ninh-2': 4, 'sjd-na-loi': 7, 'sjd-ha-tay': 10}
TODAY = dt.date.today().isoformat()


def get(url, tries=3):
    err = None
    for i in range(tries):
        try:
            time.sleep(1.2)
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            err = e
            time.sleep(2 ** (i + 1))
    raise RuntimeError(f'{url}: {err}')


def save_raw(name, ext, data):
    if os.environ.get('CI') or os.environ.get('HYDRO_NO_RAW'):
        return None  # CI: raw chi la cache cuc bo
    os.makedirs(RAW, exist_ok=True)
    h = hashlib.sha1(data).hexdigest()
    files = sorted(glob.glob(os.path.join(RAW, f'{name}_*.{ext}')))
    if files and hashlib.sha1(open(files[-1], 'rb').read()).hexdigest() == h:
        p = files[-1]
    else:
        p = os.path.join(RAW, f'{name}_{TODAY}.{ext}')
        open(p, 'wb').write(data)
    return os.path.relpath(p, ROOT).replace('\\', '/')


def vn_num(s):
    s = (s or '').strip().replace('\xa0', '')
    if not s:
        return None
    s = s.replace('.', '').replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return None


def tabs_of(html):
    out = []
    for n, g in re.findall(r'name: "([^"]+)".*?gid: "(\d+)"', html):
        out.append((n, g))
    return out


def eom(y, m):
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).isoformat()


def main():
    backfill = '--backfill' in sys.argv
    issues, sources, gen, plan, plants_out = [], [], [], [], []
    plan_csv = None
    csvs = {}
    try:
        page = get(PAGE)
        cat = get(CATEGORY)
        save_raw('page_tong-hop-san-luong', 'html', page)
        save_raw('page_category-can-don', 'html', cat)
        m = re.search(r'docs\.google\.com/spreadsheets/d/e/([\w-]+)/pubhtml', page.decode('utf8', 'replace'))
        if not m:
            raise RuntimeError('khong thay iframe Google Sheet')
        base = f'https://docs.google.com/spreadsheets/d/e/{m.group(1)}'
        pub = get(base + '/pubhtml')
        save_raw('pubhtml_master', 'html', pub)
        sid = 0
        for name, gid in tabs_of(pub.decode('utf8', 'replace')):
            key = name.upper()
            if key not in PLANTS:
                issues.append(dict(level='warn', text=f'Tab không nhận diện: {name}'))
                continue
            data = get(f'{base}/pub?gid={gid}&single=true&output=csv')
            raw = save_raw(f'sheet_{PLANTS[key]["plant_id"]}_gid{gid}', 'csv', data)
            sid += 1
            sources.append(dict(source_id=f's{sid}', url=f'{base}/pub?gid={gid}&single=true&output=csv',
                document=f'Google Sheet công bố "Tổng hợp sản lượng điện các nhà máy" – tab {name} (nhúng tại {PAGE})', page=None,
                extraction_method='google_sheet_csv', publication_date='2025-11-11',
                retrieved_at=dt.datetime.now().isoformat(timespec='seconds'), raw_file=raw))
            csvs[key] = (f's{sid}', data.decode('utf8'))
        if backfill:
            ph2 = get(f'https://docs.google.com/spreadsheets/d/e/{PLAN_DOC}/pubhtml')
            save_raw('pubhtml_plan2025', 'html', ph2)
            t2 = tabs_of(ph2.decode('utf8', 'replace'))
            u = f'https://docs.google.com/spreadsheets/d/e/{PLAN_DOC}/pub?gid={t2[0][1]}&single=true&output=csv'
            data = get(u)
            raw = save_raw('sheet_plan2025_tonghop', 'csv', data)
            sid += 1
            sources.append(dict(source_id=f's{sid}', url=u,
                document=f'Bảng tổng hợp điện năng năm 2025 (kế hoạch/sản xuất, kWh) – {PLAN_POST}', page=None,
                extraction_method='google_sheet_csv', publication_date='2025-03-08',
                retrieved_at=dt.datetime.now().isoformat(timespec='seconds'), raw_file=raw))
            plan_csv = (f's{sid}', data.decode('utf8'))
    except Exception as e:
        print('LOI NGUON:', e, file=sys.stderr)
        print('Giu nguyen du lieu cu.', file=sys.stderr)
        return 2

    last = None
    for key, (s, text) in csvs.items():
        p = PLANTS[key]
        pid = p['plant_id']
        rows = list(csv.reader(io.StringIO(text)))
        unit_line = rows[1][0] if len(rows) > 1 else ''
        if '1000 kWh' not in unit_line:
            issues.append(dict(level='error', text=f'{key}: đơn vị đầu bảng không phải 1000 kWh ("{unit_line}") – bỏ tab'))
            continue
        plants_out.append(dict(plant_id=pid, name=p['name'], aliases=[], owner_ticker='SJD', economic_ownership_pct=None,
            installed_capacity_mw=p['cap'], capacity_source=('songda5.com.vn (hồ sơ Sông Đà)' if p['cap'] else None),
            province=p['prov'], river_basin=p['basin'], cod=p['cod'], status='operating'))
        for r in rows[4:]:
            if not r or not re.fullmatch(r'\d{4}', r[0].strip()):
                continue
            y = int(r[0])
            vals = [vn_num(x) for x in r[1:14]]
            months = vals[:12]
            tot = vals[12] if len(vals) > 12 else None
            miss = [i + 1 for i, v in enumerate(months) if v is None]
            if tot is not None and not miss:
                if abs(sum(months) - tot) > 0.5:
                    issues.append(dict(level='warn', text=f'{pid} {y}: tổng 12 tháng {sum(months):.2f} ≠ cột TỔNG {tot:.2f} (nghìn kWh)'))
            elif tot is not None and miss and len(miss) < 12:
                sm = sum(v for v in months if v is not None)
                issues.append(dict(level='info', text=f'{pid} {y}: thiếu tháng {miss} (ô trống, không coi là 0); cột TỔNG={tot:.2f}, tổng các tháng có số={sm:.2f} nghìn kWh'))
            for i, v in enumerate(months):
                if v is None:
                    continue
                mo = i + 1
                gwh = v / 1000.0
                gen.append(dict(plant_id=pid, frequency='month', period_start=f'{y}-{mo:02d}-01', period_end=eom(y, mo),
                    generation_gwh=round(gwh, 6), kind='generated', status='actual', mtd_gwh=None, qtd_gwh=None, ytd_gwh=None,
                    plan_gwh=None, qc_gwh=None, orig_value=v, orig_unit='nghìn kWh', source_id=s))
                if p['cap']:
                    mx = p['cap'] * (dt.date.fromisoformat(eom(y, mo)).day * 24) / 1000
                    if gwh > mx:
                        issues.append(dict(level='warn', text=f'{pid} {y}-{mo:02d}: {gwh:.2f} GWh vượt công suất khả thi {mx:.1f} GWh'))
                if v == 0:
                    issues.append(dict(level='warn', text=f'{pid} {y}-{mo:02d}: giá trị 0'))
                last = max(last or '', eom(y, mo))

    if plan_csv:
        s, text = plan_csv
        rows = list(csv.reader(io.StringIO(text)))
        idx = {}
        for r in rows[3:]:
            c0 = r[0].strip()
            if re.fullmatch(r'\d{1,2}', c0):
                idx[int(c0)] = r
            elif c0 and not c0.startswith('Q') and len(c0) <= 6 and c0 != 'Tháng':
                idx['tot'] = r  # dòng "Tổng"
        lookup = {(g['plant_id'], g['period_start']): g for g in gen}
        for pid, c in PLAN_COLS.items():
            for mo in range(1, 13):
                r = idx.get(mo)
                v = vn_num(r[c]) if r and len(r) > c else None
                g = lookup.get((pid, f'2025-{mo:02d}-01'))
                if v is not None and g:
                    g['plan_gwh'] = round(v / 1e6, 6)
                a = vn_num(r[c + 1]) if r and len(r) > c + 1 else None
                if a and g and abs(a / 1e6 - g['generation_gwh']) > 0.02:
                    issues.append(dict(level='warn', text=f'{pid} 2025-{mo:02d}: bảng 2025 (snapshot cũ) ghi {a/1e6:.3f} GWh, sheet tổng hợp ghi {g["generation_gwh"]:.3f} GWh; dùng sheet tổng hợp, bảng 2025 chỉ lấy kế hoạch'))
            r = idx.get('tot')
            v = vn_num(r[c]) if r and len(r) > c else None
            if v:
                plan.append(dict(plant_id=pid, year=2025, plan_gwh=round(v / 1e6, 6), plan_revenue_vnd=None, version='không rõ', source_id=s))

    issues += [
        dict(level='info', text='Đơn vị gốc "1000 kWh" (= MWh); chuẩn hóa GWh = giá trị/1000. Đối chiếu bảng 2025 (kWh): Cần Đơn khớp.'),
        dict(level='warn', text='Sheet tổng hợp có hàng 2026 nhưng để trống toàn bộ; dữ liệu mới nhất là 12/2025 (bài đăng 11/11/2025). Chưa có dữ liệu 2026 – cần theo dõi cập nhật.'),
        dict(level='warn', text='Nguồn không nói rõ sản lượng phát hay thương phẩm; gắn kind=generated (cột "Sản xuất") – cần xác minh.'),
        dict(level='warn', text='Công suất Ry Ninh II, Nà Lơi, Hà Tây không có trên website SJD; để null (chưa xác minh), nên không kiểm tra công suất ⇄ sản lượng cho 3 nhà máy này. Cần Đơn 77,6 MW theo songda5.com.vn.'),
        dict(level='warn', text='Hà Tây có trong sheet SJD nhưng website không có trang nhà máy; tỷ lệ sở hữu kinh tế chưa xác minh.'),
        dict(level='info', text='Bảng kế hoạch/sản xuất 2022–2024 trên website (Google Sheet cũ) trả HTTP 410; chỉ còn bảng 2025 (snapshot cũ có lỗi sao chép số, chỉ dùng kế hoạch).'),
        dict(level='info', text='Nguồn không có thủy văn, doanh thu, Qc.'),
    ]
    out = dict(schema=1, source='sjd', tickers=['SJD'], retrieved_at=dt.datetime.now().isoformat(timespec='seconds'),
        last_data_date=last, plants=plants_out, generation=gen, hydrology=[], revenue=[], plan=plan,
        sources=sources, coverage=[], issues=issues)
    # GOP voi JSON hien co (CI: khong co data/raw, lich su nam trong JSON). So moi ghi de so cu cung khoa; khong xoa lich su.
    old = None
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding='utf8'))
        except Exception as e:
            print('JSON cu loi, khong ghi de:', e, file=sys.stderr)
            return 3
    n_old = len(old['generation']) if old else 0
    if old:
        def mrg(o, n, key):
            d = {key(x): x for x in o}
            d.update({key(x): x for x in n})
            return list(d.values())
        oldgen = {(g['plant_id'], g['frequency'], g['period_start']): g for g in old['generation']}
        for g in gen:  # giu ke hoach da co neu lan nay khong tai bang ke hoach
            og = oldgen.get((g['plant_id'], g['frequency'], g['period_start']))
            if g['plan_gwh'] is None and og and og.get('plan_gwh') is not None:
                g['plan_gwh'] = og['plan_gwh']
        out['generation'] = mrg(old['generation'], gen, lambda g: (g['plant_id'], g['frequency'], g['period_start']))
        out['plan'] = mrg(old.get('plan', []), plan, lambda x: (x['plant_id'], x['year'], x['version']))
        out['plants'] = mrg(old.get('plants', []), plants_out, lambda x: x['plant_id'])
        out['sources'] = mrg(old.get('sources', []), sources, lambda x: x['source_id'])
        for k in ('hydrology', 'revenue'):
            out[k] = old.get(k, [])
        seen = {i['text'] for i in issues}
        out['issues'] = issues + [i for i in old.get('issues', []) if i['text'] not in seen]
        out['last_data_date'] = max(filter(None, [last, old.get('last_data_date')]), default=last)
        out['generation'].sort(key=lambda g: (g['plant_id'], g['period_start']))
        if len(out['generation']) < n_old:
            print('Gop lam giam lich su - khong ghi', file=sys.stderr)
            return 3
    gen = out['generation']
    cov = []
    for pid in PLAN_COLS:
        ps = sorted(g['period_start'] for g in gen if g['plant_id'] == pid)
        if not ps:
            continue
        have = set(ps)
        miss = []
        y, m = int(ps[0][:4]), int(ps[0][5:7])
        while (y, m) <= (int(ps[-1][:4]), int(ps[-1][5:7])):
            if f'{y}-{m:02d}-01' not in have:
                miss.append(f'{y}-{m:02d}')
            y, m = (y + 1, 1) if m == 12 else (y, m + 1)
        cov.append(dict(plant_id=pid, frequency='month', first=ps[0], last=ps[-1], n_obs=len(ps), missing_periods=miss))
    out['coverage'] = cov
    ids = {p['plant_id'] for p in out['plants']}
    sids = {s['source_id'] for s in out['sources']}
    assert gen and all(g['plant_id'] in ids and g['source_id'] in sids for g in gen), 'schema: plant/source'
    assert all(g['frequency'] == 'month' and g['generation_gwh'] >= 0 for g in gen)
    assert len({(g['plant_id'], g['period_start']) for g in gen}) == len(gen), 'trung ky'
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(f'OK {n_old} -> {len(gen)} quan sat thang, last={last}, issues={len(issues)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
