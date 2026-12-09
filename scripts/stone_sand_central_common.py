#!/usr/bin/env python3
"""Hàm dùng chung cho các script stone_sand_central_* (giá đá, cát miền Trung - Tây Nguyên).

Không chạy trực tiếp. Ghi/ghép observation vào data/raw/stone-sand/obs_central.csv theo record_id
(record_id trùng thì dòng mới thay dòng cũ), và tài liệu vào manifest_central.json.
"""
import csv
import datetime as dt
import hashlib
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/stone-sand'
OBS = OUT / 'obs_central.csv'
MANIFEST = OUT / 'manifest_central.json'
if hasattr(__import__("sys").stdout, "reconfigure"):
    __import__("sys").stdout.reconfigure(encoding="utf-8")
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'

COLS = ['record_id', 'series_key', 'material_group', 'material_type', 'product_specification', 'metric', 'frequency',
        'period', 'value', 'original_value', 'unit', 'original_unit', 'province', 'geography_version', 'mine_name',
        'supplier_name', 'company_ticker', 'price_type', 'delivery_terms', 'vat_status', 'source_name', 'source_url',
        'source_page', 'published_at', 'retrieved_at', 'data_status', 'verification', 'use_in_chain', 'notes']


def today():
    return dt.date.today().isoformat()


def slug(s):
    s = unicodedata.normalize('NFD', str(s or '')).replace('đ', 'd').replace('Đ', 'D')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '_', s).strip('_')


def series_key(r, publisher):
    parts = [r['material_type'], r['metric'], r['province'], r['mine_name'], r['supplier_name'], r['delivery_terms'],
             r['vat_status'], r['unit'], publisher]
    return '__'.join(slug(p) or 'na' for p in parts)


def make_row(publisher, **kw):
    r = {c: '' for c in COLS}
    r.update({'metric': 'published_price', 'unit': 'dong_per_m3', 'company_ticker': '', 'use_in_chain': 'yes'})
    r.update({k: ('' if v is None else v) for k, v in kw.items()})
    r['series_key'] = series_key(r, publisher)
    r['record_id'] = hashlib.sha1(f"{r['series_key']}|{r['frequency']}|{r['period']}|{r['product_specification']}".encode()).hexdigest()[:16]
    return r


def load_obs():
    if not OBS.exists():
        return {}
    with open(OBS, encoding='utf-8', newline='') as f:
        return {r['record_id']: r for r in csv.DictReader(f)}


def save_obs(rows, replace_prefix=None):
    """Ghép rows vào obs_central.csv. replace_prefix: bỏ hết dòng cũ có source_name bắt đầu bằng chuỗi này trước khi ghép."""
    cur = load_obs()
    if replace_prefix:
        cur = {k: v for k, v in cur.items() if not v['source_name'].startswith(replace_prefix)}
    for r in rows:
        cur[r['record_id']] = r
    OUT.mkdir(parents=True, exist_ok=True)
    out = sorted(cur.values(), key=lambda r: (r['province'], r['series_key'], r['period']))
    with open(OBS, 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        w.writeheader()
        w.writerows(out)
    return len(out)


def load_manifest():
    if MANIFEST.exists():
        return json.loads(MANIFEST.read_text(encoding='utf-8'))
    return {'docs': {}}


def save_manifest(m):
    OUT.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(m, ensure_ascii=False, indent=1, sort_keys=True), encoding='utf-8')


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def num(s):
    """'218.182' -> 218182 (dấu chấm/phẩy là phân cách nghìn trong văn bản VN)."""
    s = str(s).strip().replace(' ', '')
    if not re.fullmatch(r'\d{1,3}([.,]\d{3})*', s):
        return None
    return int(re.sub(r'[.,]', '', s))
