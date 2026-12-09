#!/usr/bin/env python3
"""Chuẩn hóa chuỗi chu kỳ VLXD -> series/*.json. Nguồn Wi đọc từ file inbox đã lưu (đường dẫn qua WI_INBOX)."""
import json, os, re, datetime as dt
from pathlib import Path
R = Path(__file__).resolve().parents[4]; OUT = Path(__file__).parent / 'series'
TODAY = '2026-12-10'
def J(p): return json.load(open(R / p, encoding='utf-8'))
def add(d, n):
    y, m = int(d[:4]), int(d[5:7]); m += n; y += (m - 1) // 12; m = (m - 1) % 12 + 1
    return f'{y}-{m:02d}'
def known_m(p, nxt_day=6, extra=0):
    k = dt.date.fromisoformat(add(p, 1) + f'-{nxt_day:02d}') + dt.timedelta(days=extra); return k.isoformat()
def known_q(p, lag):
    y, q = int(p[:4]), int(p[5]); end = dt.date(y, q * 3, 28) + dt.timedelta(days=4); end = end.replace(day=1) - dt.timedelta(days=1)
    return (end + dt.timedelta(days=lag)).isoformat()
def save(id, meta, rows):
    meta.update(id=id, fetched=TODAY, rows=rows); json.dump(meta, open(OUT / f'{id}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(id, len(rows), rows[0]['p'], rows[-1]['p'])
wi = json.load(open(os.environ['WI_INBOX'], encoding='utf-8'))
r = wi['response']; r = json.loads(r) if isinstance(r, str) else r; wi = r['data']
W = {x['indicator_id']: {v['date'][:7]: v['value'] for v in x['values']} for x in wi}
mrows = lambda d, **k: [{'p': p, 'v': d[p], 'known': known_m(p, **k)} for p in sorted(d) if d[p] is not None]

save('nso_cement_output', dict(label='Sản lượng xi măng (NSO, sản phẩm công nghiệp chủ yếu)', unit='triệu tấn/tháng', freq='M', source='Cục Thống kê (NSO) qua WiData macro 82101',
  source_url='https://www.nso.gov.vn/', definition='Sản lượng xi măng tháng theo biểu SPCN chủ yếu NSO (WiData 82101 = số repo data/raw/public/nso-monthly.json cement_output, nhưng đầy đủ từ 2015-01). Cảnh báo: mẫu theo mùa/cuối quý (Tháng 3-4, 10, 12 cao, T1-2 thấp) và gãy mức từ 2025-05 (~-30% so 2024) chưa đối chiếu được với VNCA; T12/2025, T1/2026, T3/2026 nghi lệch. Dùng tổng 3 tháng so cùng kỳ, không dùng mức tháng.',
  role='coincident', direction=1, transform_hint='sum3m yoy (loại mùa); kiểm tra gãy mức 2025-05', publication_lag_days=6, status='partial', origin='data/raw/public/nso-monthly.json#cement_output; Wi 82101'), mrows(W[82101]))
save('customs_cement_export_usd', dict(label='Xuất khẩu clinker và xi măng (kim ngạch)', unit='triệu USD/tháng', freq='M', source='Tổng cục Hải quan/NSO qua WiData macro 83511',
  source_url='https://www.customs.gov.vn/', definition='Kim ngạch xuất khẩu nhóm clanhke và xi măng theo tháng (không có lượng; giá clinker thay đổi nên chỉ là proxy lượng).',
  role='coincident', direction=1, transform_hint='yoy3m; kênh cầu nước ngoài (Philippines, Bangladesh, Mỹ)', publication_lag_days=15, status='actual', origin='data/raw/public/customs-monthly.json#cement_export; Wi 83511'), mrows(W[83511], nxt_day=15))
save('credit_construction', dict(label='Dư nợ tín dụng ngành Xây dựng', unit='tỷ VND (dư nợ cuối tháng)', freq='M', source='NHNN qua WiData macro 75926',
  source_url='https://www.sbv.gov.vn/', definition='Dư nợ tín dụng cho hoạt động xây dựng (nhà thầu, chủ đầu tư). Mức; cần yoy. Gãy chuỗi 2026-08 (1,60 triệu tỷ) -> 2026-09 (1,43 triệu tỷ) chưa giải thích: nghi đổi phân loại/hiệu chỉnh.',
  role='leading', direction=1, transform_hint='yoy', publication_lag_days=45, status='partial', origin='Wi 75926; data/raw/wi/macro_credit_sectors_monthly.json'),
  [{'p': p, 'v': W[75926][p], 'known': known_m(p, nxt_day=28, extra=17)} for p in sorted(W[75926])])
n = J('data/raw/public/nso-monthly.json')['series']
d = {p: v for p, v in n['iip_nonmetal'].items() if p >= '2019-01'}
save('nso_iip_nonmetal_yoy', dict(label='IIP sản xuất sản phẩm từ khoáng phi kim loại (so cùng kỳ)', unit='% yoy', freq='M', source='Cục Thống kê (NSO) biểu IIP', source_url='https://www.nso.gov.vn/',
  definition='Chỉ số sản xuất công nghiệp nhóm khoáng phi kim loại (xi măng, gạch, kính, vôi, bê tông) so cùng tháng năm trước; đã là yoy. T1/2026 +48% (so nền Tết thấp).',
  role='coincident', direction=1, transform_hint='level (đã yoy) -> trung bình 3 tháng', publication_lag_days=6, status='actual', origin='data/raw/public/nso-monthly.json#iip_nonmetal'), mrows(d))
d = {p: v for p, v in n['pub_inv'].items() if p >= '2019-01'}
save('nso_public_investment', dict(label='Vốn đầu tư thực hiện từ NSNN trong tháng', unit='tỷ VND/tháng', freq='M', source='Cục Thống kê (NSO)', source_url='https://www.nso.gov.vn/',
  definition='Vốn đầu tư công thực hiện từ ngân sách nhà nước trong tháng (T1 sơ bộ, sau điều chỉnh nhẹ: T10/2026 Wi 121.638 vs repo 122.183). Cầu hạ tầng cho xi măng/đá/nhựa đường.',
  role='leading', direction=1, transform_hint='sum3m yoy (mùa mạnh: giải ngân dồn cuối năm)', publication_lag_days=6, status='actual', origin='data/raw/public/nso-monthly.json#pub_inv'), mrows(d))
d = {p: v for p, v in n['gdp_construction_real'].items()}
print('gdp_construction_real keys', sorted(d)[:3], sorted(d)[-3:])
rows = []
for p in sorted(d):
    y, m = int(p[:4]), int(p[5:7]); q = f'{y}Q{m // 3}'
    rows.append({'p': q, 'v': d[p], 'known': known_q(q, 3)})
save('nso_gdp_construction_real', dict(label='GDP ngành Xây dựng theo giá so sánh', unit='tỷ VND (quý)', freq='Q', source='Cục Thống kê (NSO)', source_url='https://www.nso.gov.vn/',
  definition='Giá trị tăng thêm ngành Xây dựng giá so sánh theo quý; cần yoy. Chuỗi thực tế chỉ 22 quý.', role='coincident', direction=1, transform_hint='yoy', publication_lag_days=6, status='partial', origin='data/raw/public/nso-monthly.json#gdp_construction_real'), rows)
x = J('data/xd-glass-dash.json')['apartments']
rows = [{'p': p, 'v': v, 'known': known_q(p, 45)} for p, v in zip(x['periods'], x['values']) if v is not None]
save('apartments_completed', dict(label='Căn hộ thương mại hoàn thành', unit='căn hộ/quý', freq='Q', source='Wi macro 74977 (Bộ Xây dựng/NSO)', source_url='https://www.nso.gov.vn/',
  definition='Căn hộ thương mại hoàn thành theo quý; thiếu 2025Q2 và 2025Q4 (null). Dẫn cầu vật liệu hoàn thiện (gạch ốp lát, kính).', role='lagging', direction=1, transform_hint='sum4q yoy', publication_lag_days=45, status='partial', origin='data/xd-glass-dash.json#apartments'), rows)
# World Bank coal
import openpyxl
wbk = openpyxl.load_workbook(os.environ['CMO_XLSX'], data_only=True, read_only=True); rws = list(wbk['Monthly Prices'].iter_rows(values_only=True))
hdr = rws[4]; ci = {h.strip(): i for i, h in enumerate(hdr) if isinstance(h, str)}
for id_, col, lab, unit, role, dirn, note in [('wb_coal_australia', 'Coal, Australian', 'Giá than Úc (Newcastle) bình quân tháng', 'USD/tấn', 'leading', -1, 'Than là chi phí nhiên liệu chính lò nung clinker (~25-30% giá vốn xi măng); tham chiếu quốc tế, không phải giá than nội địa mua.'),
                                  ('wb_lng_japan', 'Liquefied natural gas, Japan', 'Giá LNG nhập Nhật bình quân tháng', 'USD/MMBtu', 'leading', -1, 'Tham chiếu chi phí khí cho kính nổi/gạch ốp lát (Viglacera); không phải giá khí bán cho nhà máy VN.')]:
    rows = []
    for r in rws[6:]:
        if r[0] and re.match(r'20(1[5-9]|2\d)M\d\d', str(r[0])):
            v = r[ci[col]]
            if isinstance(v, (int, float)):
                p = f'{r[0][:4]}-{r[0][5:]}'; rows.append({'p': p, 'v': round(float(v), 3), 'known': known_m(p, nxt_day=3)})
    save(id_, dict(label=lab, unit=unit, freq='M', source='World Bank Commodity Price Data (Pink Sheet)', source_url='https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx',
        definition=f'{col}, bình quân tháng, USD danh nghĩa. {note}', role=role, direction=dirn, transform_hint='yoy3m; level', publication_lag_days=3, status='actual', origin='World Bank Pink Sheet cập nhật 02/12/2026'), rows)
# financials
F = J('data/construction-financials.json'); per = F['periods']; D = F['data']
def agg(tks, item):
    out = {}
    for i, p in enumerate(per):
        vs = [D[t][item][i] for t in tks if t in D and D[t][item][i] is not None]
        if len(vs) == len(tks): out[p] = sum(vs)
    return out
GROUPS = {'cement2': ['HT1', 'BCC'], 'stone3': ['VLB', 'KSB', 'DHA'], 'vlxd7': ['HT1', 'BCC', 'VLB', 'KSB', 'DHA', 'PLC', 'VGC']}
for g, tks in GROUPS.items():
    for item, lab in [('revenue', 'doanh thu thuần'), ('gross', 'lợi nhuận gộp'), ('npat_parent', 'LNST cổ đông công ty mẹ')]:
        d = agg(tks, item)
        save(f'fin_{g}_{item}', dict(label=f'{lab.capitalize()} nhóm {"+".join(tks)}', unit='tỷ VND/quý', freq='Q', source='VNDirect finfo (BCTC hợp nhất quý) qua data/construction-financials.json', source_url='https://finfo-api.vndirect.com.vn/',
          definition=f'Tổng {lab} hợp nhất của {", ".join(tks)} theo quý; chỉ cộng quý đủ mọi mã. VGC/KSB/PLC hỗn hợp (KCN, BĐS, dầu nhớt) nên không thuần VLXD.', formula=f'sum({"+".join(tks)}.{item})',
          role='lagging', direction=1, transform_hint='yoy; biên = gross/revenue', publication_lag_days=30, status='actual', origin='data/construction-financials.json'),
             [{'p': p, 'v': d[p], 'known': known_q(p, 30 if p[-1] != '4' else 45)} for p in d])
