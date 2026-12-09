#!/usr/bin/env python3
"""Build data/pangasius/web/policy.js (window.PANG_POLICY) for Cá tra › Bức tranh ngành › 04 Chính sách.

Inputs: data/pangasius/policy/*.json — source tables with URL + verbatim quote per row:
  ad_rates.json      mức CBPG (USD/kg) theo doanh nghiệp × POR, lệnh A-552-801 (Federal Register, ITA)
  por_schedule.json  ngày khởi xướng / sơ bộ / cuối cùng từng POR
  sunset.json        4 lần rà soát hoàng hôn
  us_tariff.json     các lớp thuế Mỹ chung (MFN, IEEPA, Mục 122, Mục 301) với cá tra phi lê Việt Nam
  iuu.json, mmpa.json  mốc thẻ vàng IUU (EC) và MMPA (NOAA)

    python scripts/build_pangasius_policy.py                 # build web payload from the tables
    python scripts/build_pangasius_policy.py --collect DIR   # first re-extract ad_rates/por_schedule/sunset from
                                                              # govinfo.gov FR HTML files (<doc>.htm) + FR API lists in DIR
"""
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'pangasius' / 'policy'
OUT_JS = ROOT / 'data' / 'pangasius' / 'web' / 'policy.js'


def collect(raw_dir):
    """Re-extract ad_rates/por_schedule/sunset.json from Federal Register texts saved from govinfo.gov (+ FR API lists)."""
    RAW = str(raw_dir).replace(chr(92), '/').rstrip('/') + '/'
    OUT = str(SRC) + '/'
    FR = lambda d: 'https://www.federalregister.gov/d/' + d
    ws = lambda s: re.sub(r'\s+', ' ', s).strip()

    def lines(doc):
        return open(RAW + doc + '.htm', encoding='utf-8', errors='replace').read().splitlines()

    def flat(doc):
        return ws(open(RAW + doc + '.htm', encoding='utf-8', errors='replace').read())

    # ---------- 1. CBPG rates per company per POR ----------
    DOCS = [  # (doc, publication date, POR no, period, kind)
     ('2010-5853','2010-03-17',5,'2007-2008','final'),
     ('2011-6564','2011-03-22',6,'2008-2009','final'),
     ('2015-02973','2015-02-12',6,'2008-2009','court'),
     ('2012-6201','2012-03-14',7,'2009-2010','final'),
     ('2016-12543','2016-05-26',7,'2009-2010','court'),
     ('2013-06550','2013-03-21',8,'2010-2011','final'),
     ('2013-11965','2013-05-20',8,'2010-2011','amended'),
     ('2018-16338','2018-07-31',8,'2010-2011','court'),
     ('2020-05182','2020-03-13',8,'2010-2011','court'),
     ('2014-07714','2014-04-07',9,'2011-2012','final'),
     ('2014-15559','2014-07-02',9,'2011-2012','amended'),
     ('2018-16333','2018-07-31',9,'2011-2012','court'),
     ('2015-00649','2015-01-16',10,'2012-2013','final'),
     ('2016-07072','2016-03-29',11,'2013-2014','final'),
     ('2020-07934','2020-04-15',11,'2013-2014','court'),
     ('2017-05934','2017-03-27',12,'2014-2015','final'),
     ('2018-05935','2018-03-23',13,'2015-2016','final'),
     ('2019-08576','2019-04-29',14,'2016-2017','final'),
     ('2021-21405','2021-10-01',14,'2016-2017','court'),
     ('2020-09089','2020-04-29',15,'2017-2018','final'),
     ('2021-14509','2021-07-08',16,'2018-2019','final'),
     ('2022-05859','2022-03-21',17,'2019-2020','final'),
     ('2024-05453','2024-03-14',19,'2021-2022','final'),
     ('2026-19373','2026-09-22',19,'2021-2022','court'),
     ('2025-11205','2025-06-18',20,'2022-2023','final'),
     ('2026-16553','2026-08-13',21,'2023-2024','final'),
     ('2026-23257','2026-11-16',22,'2024-2025','preliminary'),
    ]
    CO = [('VHC', r'^\(?\d*\)?\s*Vinh Hoan'), ('ANV', r'Nam Viet'), ('IDI', r'International Development'),
          ('BIENDONG', r'Bien Dong Seafood'), ('NTSF', r'NTSF'), ('CASEAMEX', r'Can ?Tho Import|CASEAMEX'),
          ('HVG', r'Hung Vuong'), ('VNWIDE', r'Vietnam-Wide|Vietnamese-Wide')]
    rows = []
    for doc, date, por, per, kind in DOCS:
        L = lines(doc)
        for i, l in enumerate(L):
            m = re.match(r'^(\S.*?)(?:\.{2,}|\s{2,})\s*(\\\d+\\\s*|\*+\s*)?\$?(\d\.\d\d)\s*$', l)
            if not m:
                continue
            name, quote, j = m.group(1), l.strip(), i + 1
            while j < len(L) and L[j].startswith(' ') and L[j].strip() and re.search(r'\.{3,}\s*$', L[j]):
                name += ' ' + L[j].strip(); quote += ' ' + L[j].strip(); j += 1
            name = re.sub(r'\.{2,}.*$', '', name).strip()
            for key, pat in CO:
                if re.search(pat, name, re.I):
                    rows.append(dict(por=por, period=per, company=key, name=ws(re.sub(r'\\\d+\\|\*', '', name)), usd_kg=float(m.group(3)),
                                     doc=doc, date=date, kind=kind, url=FR(doc), quote=ws(quote)))
                    break
        # Vietnam-wide rate stated in prose (cash deposit / entity rate) when not in the table
        if not any(r['doc'] == doc and r['company'] == 'VNWIDE' for r in rows) and kind in ('final', 'preliminary'):
            m = re.search(r'[^.]{0,80}Vietnam(?:ese)?-wide (?:rate|entity)[^$]{0,60}\$(\d\.\d\d)(?: per kilogram| per kg|/kg)[^.;]{0,20}', flat(doc), re.I)
            if m:
                rows.append(dict(por=por, period=per, company='VNWIDE', name='Vietnam-wide entity', usd_kg=float(m.group(1)), doc=doc, date=date,
                                 kind=kind, url=FR(doc), quote=ws(m.group(0)), note='mức toàn quốc nêu trong phần ký quỹ/thanh toán của văn bản'))
    # amended by court, stated in prose (POR13, 2015-2016)
    q = 'The rate assigned to these six separate rate companies is $0.89 per kilogram.'
    assert q in flat('2021-21789'), 'quote 2021-21789'
    assert 'CASEAMEX, Green Farms, HVG, NTSF, South Vina, and Vinh Quang' in flat('2021-21789')
    for k, n in [('CASEAMEX', 'CASEAMEX'), ('HVG', 'HVG'), ('NTSF', 'NTSF')]:
        rows.append(dict(por=13, period='2015-2016', company=k, name=n, usd_kg=0.89, doc='2021-21789', date='2021-10-06', kind='court', url=FR('2021-21789'),
                         quote='Commerce is amending its Final Results with respect to the dumping margin assigned to CASEAMEX, Green Farms, HVG, NTSF, South Vina, and Vinh Quang. ' + q))
    src_rev = flat('2025-01654')
    mrev = re.search(r'Commerce is issuing this notice revoking Vinh Hoan \\1\\ from the Order,\\2\\ effective August 1, 2021', src_rev)
    assert mrev, 'revocation quote'
    ad = dict(case='A-552-801', title='Certain Frozen Fish Fillets From the Socialist Republic of Vietnam', unit='USD/kg',
              order=dict(date='2003-08-12', doc='03-20509', url=FR('03-20509'), quote='Notice of Antidumping Duty Order: Certain Frozen Fish Fillets from the Socialist Republic of Vietnam'),
              revocations=[dict(company='VHC', doc='2025-01654', date='2025-01-24', effective='2021-08-01', url=FR('2025-01654'),
                                quote=ws(mrev.group(0)), note='DS536: thỏa thuận Mỹ – Việt Nam ký 17/01/2025')],
              companies={'VHC': 'Vĩnh Hoàn (VHC)', 'ANV': 'Nam Việt (ANV)', 'IDI': 'IDI', 'BIENDONG': 'Biển Đông', 'NTSF': 'NTSF',
                         'CASEAMEX': 'CASEAMEX', 'HVG': 'Hùng Vương (HVG)', 'VNWIDE': 'Mức toàn quốc'},
              notes='Mức theo bảng kết quả trong văn bản Federal Register (govinfo.gov bản HTML). kind: final = kết luận cuối; amended = sửa sai sót; court = sửa theo phán quyết tòa (Timken notice); preliminary = sơ bộ.',
              rows=rows)
    os.makedirs(OUT, exist_ok=True)
    json.dump(ad, open(OUT + 'ad_rates.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('ad rows', len(rows))

    # ---------- 2. POR schedule ----------
    POR = [  # por, period, initiation doc/date, prelim doc/date, final doc/date
     (8, '2010-08-01', '2011-07-31', ('2011-25432', '2011-10-03'), ('2012-22484', '2012-09-12'), ('2013-06550', '2013-03-21')),
     (9, '2011-08-01', '2012-07-31', ('2012-23685', '2012-09-26'), ('2013-22123', '2013-09-11'), ('2014-07714', '2014-04-07')),
     (10, '2012-08-01', '2013-07-31', ('2013-23782', '2013-10-02'), ('2014-16311', '2014-07-11'), ('2015-00649', '2015-01-16')),
     (11, '2013-08-01', '2014-07-31', ('2014-23290', '2014-09-30'), ('2015-22858', '2015-09-14'), ('2016-07072', '2016-03-29')),
     (12, '2014-08-01', '2015-07-31', ('2015-25414', '2015-10-06'), ('2016-22386', '2016-09-19'), ('2017-05934', '2017-03-27')),
     (13, '2015-08-01', '2016-07-31', ('2016-24809', '2016-10-14'), ('2017-19288', '2017-09-12'), ('2018-05935', '2018-03-23')),
     (14, '2016-08-01', '2017-07-31', ('2017-22327', '2017-10-16'), ('2018-19931', '2018-09-13'), ('2019-08576', '2019-04-29')),
     (15, '2017-08-01', '2018-07-31', ('2018-21617', '2018-10-04'), ('2019-22990', '2019-10-22'), ('2020-09089', '2020-04-29')),
     (16, '2018-08-01', '2019-07-31', ('2019-21822', '2019-10-07'), ('2020-28592', '2020-12-28'), ('2021-14509', '2021-07-08')),
     (17, '2019-08-01', '2020-07-31', ('2020-22178', '2020-10-06'), ('2021-19519', '2021-09-10'), ('2022-05859', '2022-03-21')),
     (18, '2020-08-01', '2021-07-31', ('2021-21900', '2021-10-07'), ('2022-10154', '2022-05-12'), ('2022-19773', '2022-09-13')),
     (19, '2021-08-01', '2022-07-31', ('2022-21999', '2022-10-11'), ('2023-19337', '2023-09-07'), ('2024-05453', '2024-03-14')),
     (20, '2022-08-01', '2023-07-31', ('2023-22946', '2023-10-18'), ('2024-21088', '2024-09-17'), ('2025-11205', '2025-06-18')),
     (21, '2023-08-01', '2024-07-31', ('2024-21528', '2024-09-20'), ('2026-02772', '2026-02-11'), ('2026-16553', '2026-08-13')),
     (22, '2024-08-01', '2025-07-31', ('2025-18641', '2025-09-25'), ('2026-23257', '2026-11-16'), None),
     (23, '2025-08-01', '2026-07-31', ('2026-20160', '2026-10-01'), None, None),
    ]
    titles = {r['document_number']: r['title'] for f in ('fr_list1.json', 'fr_a552801.json') for r in json.load(open(RAW + f, encoding='utf-8'))['results']}
    dates = {r['document_number']: r['publication_date'] for f in ('fr_list1.json', 'fr_a552801.json') for r in json.load(open(RAW + f, encoding='utf-8'))['results']}
    def mmddyy(d):
        y, m, dd = d.split('-'); return f'{int(m)}/{int(dd)}/{y[2:]}'
    sched = []
    for por, a, b, ini, pre, fin in POR:
        item = dict(por=por, start=a, end=b)
        # initiation: verbatim line from the multi-case notice, must carry this POR's period
        L = lines(ini[0]); per = mmddyy(a) + '-' + mmddyy(b)
        idx = [i for i, l in enumerate(L) if '552-801' in l or ('Fish Fillets' in l and '552-' in L[i + 1] if i + 1 < len(L) else False)]
        assert idx, ini
        i = idx[0]; blob = ws(' '.join(L[max(0, i - 1):i + 2]))
        assert per in blob, (por, per, blob)
        assert dates[ini[0]] == ini[1], ini
        item['initiation'] = dict(doc=ini[0], date=ini[1], url=FR(ini[0]), quote=re.sub(r'\.{3,}', ' ', blob))
        for k, d in (('preliminary', pre), ('final', fin)):
            if d:
                assert dates[d[0]] == d[1], d
                t = titles[d[0]]
                item[k] = dict(doc=d[0], date=d[1], url=FR(d[0]), quote=t)
        sched.append(item)
    json.dump(dict(case='A-552-801', rule=dict(text='19 CFR 351.213(h)(1): kết luận cuối trong 120 ngày sau ngày đăng sơ bộ', url='https://www.ecfr.gov/current/title-19/chapter-III/part-351/subpart-B/section-351.213'),
                   rows=sched), open(OUT + 'por_schedule.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('por rows', len(sched))

    # ---------- 3. Sunset reviews ----------
    SUN = [(1, ('E8-14910', '2008-07-01'), ('E9-2195', '2009-02-02'), ('E9-16498', '2009-07-10')),
           (2, ('2014-12733', '2014-06-02'), ('2014-23962', '2014-10-07'), ('2014-28149', '2014-11-28')),
           (3, ('2019-21292', '2019-10-01'), ('2020-02258', '2020-02-05'), ('2020-26503', '2020-12-01')),
           (4, ('2025-21693', '2025-12-01'), ('2026-07309', '2026-04-15'), ('2026-13037', '2026-06-29'))]
    sun = []
    for n, ini, fin, cont in SUN:
        for d in (ini, fin, cont):
            assert dates[d[0]] == d[1], d
        m = re.search(r'[^.]{0,40}(?:margins? (?:is |are )?up to|margins up to) (\d+\.\d+) percent', flat(fin[0]))
        sun.append(dict(round=n, initiation=dict(doc=ini[0], date=ini[1], url=FR(ini[0]), quote=titles[ini[0]]),
                        final=dict(doc=fin[0], date=fin[1], url=FR(fin[0]), quote=titles[fin[0]], margin_pct=float(m.group(1)) if m else None, margin_quote=ws(m.group(0)) if m else None),
                        continuation=dict(doc=cont[0], date=cont[1], url=FR(cont[0]), quote=titles[cont[0]])))
    json.dump(dict(case='A-552-801', order=dict(date='2003-08-12', doc='03-20509', url=FR('03-20509'), quote=titles['03-20509']), rows=sun),
              open(OUT + 'sunset.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('sunset', [(s['round'], s['final']['margin_pct']) for s in sun])


def load(name):
    return json.loads((SRC / name).read_text(encoding='utf-8'))


def build():
    ad, por, sun, tar, iuu, mm = (load(f) for f in ('ad_rates.json', 'por_schedule.json', 'sunset.json', 'us_tariff.json', 'iuu.json', 'mmpa.json'))
    # --- CBPG: one effective value per (POR, company): latest final/amended/court document; preliminary only when no final
    groups = {}
    for r in ad['rows']:
        groups.setdefault((r['por'], r['company']), []).append(r)
    pts = []
    for (p, c), rs in sorted(groups.items()):
        fin = sorted([r for r in rs if r['kind'] != 'preliminary'], key=lambda r: r['date'])
        pre = [r for r in rs if r['kind'] == 'preliminary']
        use = fin[-1] if fin else pre[-1]
        # several rows of the same doc (e.g. table + prose) must agree
        assert len({r['usd_kg'] for r in rs if r['doc'] == use['doc']}) == 1, (p, c)
        hist = [[r['usd_kg'], r['kind'], r['doc'], r['date']] for r in sorted(rs, key=lambda r: r['date'])]
        # drop duplicate history entries from the same doc
        seen, h2 = set(), []
        for h in hist:
            if h[2] not in seen:
                seen.add(h[2]); h2.append(h)
        pts.append(dict(por=p, c=c, v=use['usd_kg'], kind=use['kind'], doc=use['doc'], date=use['date'], hist=h2))
    per = {r['por']: r['period'] for r in ad['rows']}
    for n, p in per.items():
        assert p == f'{2002 + n}-{2003 + n}', (n, p)  # POR n = 1/8/(2002+n) – 31/7/(2003+n)
    lo, hi = min(per), max(per)
    periods = [(n, per.get(n, f'{2002 + n}-{2003 + n}')) for n in range(lo, hi + 1)]  # POR18: no rate rows (no reviewed sales)
    web_ad = dict(case=ad['case'], comp=ad['companies'], por=[dict(n=n, period=p) for n, p in periods], pts=pts,
                  rev=[dict(c=x['company'], date=x['date'], eff=x['effective'], doc=x['doc']) for x in ad['revocations']])
    # --- POR schedule
    web_por = [dict(n=r['por'], s=r['start'], e=r['end'],
                    ini=[r['initiation']['date'], r['initiation']['doc']],
                    pre=[r['preliminary']['date'], r['preliminary']['doc']] if r.get('preliminary') else None,
                    fin=[r['final']['date'], r['final']['doc']] if r.get('final') else None) for r in por['rows']]
    for r in web_por:  # sanity: chronological
        seq = [r['s'], r['e'], r['ini'][0]] + ([r['pre'][0]] if r['pre'] else []) + ([r['fin'][0]] if r['fin'] else [])
        assert seq[0] < seq[1] < seq[2], r
        assert seq[2:] == sorted(seq[2:]), r
    rule = dict(days=120, max=180, ref='19 CFR 351.213(h)')
    web_sun = dict(order=dict(date=sun['order']['date'], doc=sun['order']['doc']),
                   rows=[dict(n=s['round'], ini=[s['initiation']['date'], s['initiation']['doc']], fin=[s['final']['date'], s['final']['doc']],
                              cont=[s['continuation']['date'], s['continuation']['doc']], m=s['final']['margin_pct']) for s in sun['rows']])
    # --- US tariff layers (%)
    web_tar = [dict(k=l['key'], l=l['label'], pct=l['pct'], s=l['start'], e=l['end'], src=l['source']) for l in tar['layers']]
    # --- IUU / MMPA
    web_iuu = dict(ev=[dict(d=e['date'], end=e.get('end'), prec=e['prec'], kind=e['kind'], n=e.get('n'), l=e['label'], src=e['source']) for e in iuu['events']],
                   rec={k: iuu['recommendations'][k] for k in ('asof', 'total', 'done', 'in_progress', 'clarifying', 'source')})
    rc = web_iuu['rec']; assert rc['done'] + rc['in_progress'] + rc['clarifying'] == rc['total']
    web_mm = dict(ev=[dict(d=e['date'], kind=e['kind'], l=e['label'], doc=e['doc']) for e in mm['events']],
                  fish={k: mm['fisheries'][k] for k in ('asof', 'approved', 'denied', 'export_usd_m_2024', 'source')})
    # --- all dated documents (for "Mới duyệt gần đây"; JS keeps the last 12 months)
    docs = []
    for r in por['rows']:
        n = r['por']
        docs.append([r['initiation']['date'], 'por', f'Khởi xướng rà soát POR{n}', 'FR ' + r['initiation']['doc']])
        if r.get('preliminary'):
            docs.append([r['preliminary']['date'], 'ad', f'Kết quả sơ bộ POR{n}', 'FR ' + r['preliminary']['doc']])
        if r.get('final'):
            docs.append([r['final']['date'], 'ad', f'Kết luận cuối POR{n}', 'FR ' + r['final']['doc']])
    court = {}
    for r in ad['rows']:
        if r['kind'] == 'court':
            court.setdefault(r['doc'], (r['date'], r['por']))
    for d, (dt_, p) in court.items():
        docs.append([dt_, 'ad', f'Sửa mức POR{p} theo phán quyết tòa', 'FR ' + d])
    for x in ad['revocations']:
        docs.append([x['date'], 'ad', 'Vĩnh Hoàn rút khỏi lệnh CBPG', 'FR ' + x['doc']])
    for s in sun['rows']:
        docs.append([s['initiation']['date'], 'por', f'Khởi xướng rà soát hoàng hôn lần {s["round"]}', 'FR ' + s['initiation']['doc']])
        docs.append([s['final']['date'], 'por', f'Kết luận rà soát hoàng hôn lần {s["round"]}', 'FR ' + s['final']['doc']])
        docs.append([s['continuation']['date'], 'por', f'Duy trì lệnh CBPG sau hoàng hôn lần {s["round"]}', 'FR ' + s['continuation']['doc']])
    for l in tar['layers']:
        if l['key'] != 'mfn':
            docs.append([l['start'], 'tariff', f'{l["label"]}: {str(l["pct"]).replace(".", ",")}% có hiệu lực', l['source']])
    docs.append(['2026-02-24', 'tariff', 'Thuế đối ứng IEEPA ngừng thu', 'CBP CSMS 67834313'])
    for x in tar.get('proposals', []):   # văn bản đề xuất: chỉ vào timeline, không thành lớp thuế (09/12/2026)
        docs.append([x['date'], 'tariff', x['label'], x['source']])
    for e in iuu['events']:
        d = e['date'] if len(e['date']) == 10 else None
        if d:
            docs.append([d, 'iuu', e['label'], e['source']])
    docs.append([iuu['recommendations']['asof'], 'iuu', f'{iuu["recommendations"]["done"]}/{iuu["recommendations"]["total"]} khuyến nghị EC đã khắc phục', iuu['recommendations']['source']])
    for e in mm['events']:
        docs.append([e['date'], 'mmpa', e['label'], 'FR ' + e['doc']])
    docs.sort()
    asof = max(d[0] for d in docs)
    out = dict(asof=asof, built=dt.date.today().isoformat(), ad=web_ad, por=web_por, rule=rule, sunset=web_sun, tariff=web_tar,
               iuu=web_iuu, mmpa=web_mm, docs=docs)
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text('/* Sinh bởi scripts/build_pangasius_policy.py từ data/pangasius/policy/*.json — không sửa tay. */\nwindow.PANG_POLICY=' + text + ';\n', encoding='utf-8', newline='\n')
    print(f'wrote {OUT_JS.relative_to(ROOT)}: {len(pts)} điểm CBPG, {len(web_por)} POR, {len(docs)} văn bản, mới nhất {asof}')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--collect']:
        collect(args[1])
    build()
