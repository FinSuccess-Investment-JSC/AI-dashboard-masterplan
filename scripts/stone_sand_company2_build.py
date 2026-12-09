#!/usr/bin/env python3
"""Sinh data/raw/stone-sand/obs_company2.csv tu so lieu da doc thu cong tu WiData (Co so du lieu thong tin cua Wi).
Chay: python scripts/stone_sand_company2_build.py  (--help). Du lieu nam trong cac bang ben duoi; moi dong co nguon + trang.
"""
import csv, os, sys, re, unicodedata, argparse
ap = argparse.ArgumentParser(description=__doc__); ap.parse_args()
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'raw', 'stone-sand', 'obs_company2.csv')
COLS = "record_id,series_key,material_group,material_type,product_specification,metric,frequency,period,value,original_value,unit,original_unit,province,geography_version,mine_name,supplier_name,company_ticker,price_type,delivery_terms,vat_status,source_name,source_url,source_page,published_at,retrieved_at,data_status,verification,use_in_chain,notes".split(',')
RETR = '2026-12-09'
def slug(s):
    s = unicodedata.normalize('NFD', str(s)).replace('đ', 'd').replace('Đ', 'D')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or 'na'
rows = []
def add(tk, mt, metric, freq, period, val, unit, orig, ounit, src, page, pub, url, mine='', prov='', geo='', status='official_actual', notes='', mtype='da_xay_dung_tong', spec='', use='yes', ver='text', supplier=''):
    key = '__'.join(slug(x) for x in [mtype, metric, prov or 'khong-nen', mine or 'toan-cong-ty', supplier or tk, 'khong-neu', 'khong-neu', unit, tk])
    rows.append(dict(record_id=f'{tk}2-{len(rows)+1:05d}', series_key=key, material_group='STONE', material_type=mtype, product_specification=spec, metric=metric, frequency=freq, period=period, value=val, original_value=orig, unit=unit, original_unit=ounit, province=prov, geography_version=geo, mine_name=mine, supplier_name=supplier or tk, company_ticker=tk, price_type='', delivery_terms='không nêu', vat_status='không nêu', source_name=src, source_url=url, source_page=page, published_at=pub, retrieved_at=RETR, data_status=status, verification=ver, use_in_chain=use, notes=notes))
exec(open(os.path.join(os.path.dirname(__file__), 'stone_sand_company2_data.py'), encoding='utf-8').read())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)
print(len(rows), 'rows ->', OUT)
import json
seen = {}
for r in rows:
    u = r['source_url']
    if u not in seen:
        seen[u] = {'url': u, 'name': r['source_name'], 'published_at': r['published_at'], 'pages': None, 'sha256': None, 'bytes': None, 'text_layer': True, 'status': 'read_via_wi_text_extract', 'note': 'Đọc qua WiData document_miner (trang xem của Wi, không phải PDF gốc); không tải PDF nên không có sha256/số trang tổng. Trang nguồn ghi ở obs.source_page.'}
with open(os.path.join(os.path.dirname(OUT), 'manifest_company2.json'), 'w', encoding='utf-8') as f:
    json.dump({'agent': 'company2', 'retrieved_at': RETR, 'documents': list(seen.values())}, f, ensure_ascii=False, indent=1)
