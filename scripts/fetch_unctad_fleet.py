"""Đội tàu thế giới theo loại tàu (UNCTADstat, Merchant fleet by flag of registration and by type of ship) — 08/12/2026.

Dùng cho Dầu khí › Bức tranh ngành › 06 Vận tải › 6.6 (đội tàu dầu toàn cầu). Ghi data/oil-fleet.json và data/oil-fleet.js.
Nguồn: bản tải hàng loạt công khai của UNCTADstat Data Hub (US.MerchantFleet, file 7z chứa CSV), số năm.
UNCTAD chỉ tách 5 nhóm (tàu dầu, hàng rời, hàng tổng hợp, container, loại khác); tàu chở khí, hóa chất nằm trong "loại khác"
nên không tách được tàu LNG/LPG ở bộ này. Không ước tính, không nội suy.
Giải nén 7z: dùng py7zr nếu có, nếu không gọi 7z / bsdtar / tar của hệ thống. Lỗi tải/giải nén: dừng, giữ file cũ.
"""
from __future__ import annotations

import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

import requests

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'data' / 'oil-fleet.json'
OUT_JS = ROOT / 'data' / 'oil-fleet.js'
URL = 'https://unctadstat-api.unctad.org/bulkdownload/US.MerchantFleet/US_MerchantFleet'
PAGE = 'https://unctadstat.unctad.org/datacentre/dataviewer/US.MerchantFleet'
UA = 'FinSuccessDashboard/2.0 (public data research)'
TYPES = {'0': 'total', '1': 'oil_tankers', '2': 'bulk', '3': 'general_cargo', '4': 'container', '5': 'other'}


def extract_csv(raw: bytes) -> bytes:
    try:
        import py7zr  # type: ignore
        with py7zr.SevenZipFile(io.BytesIO(raw)) as z:
            files = z.readall()
        name = next(n for n in files if n.lower().endswith('.csv'))
        return files[name].read()
    except ImportError:
        pass
    with tempfile.TemporaryDirectory() as d:
        arc = pathlib.Path(d) / 'f.7z'
        arc.write_bytes(raw)
        out = pathlib.Path(d) / 'x'
        out.mkdir()
        for cmd in (['7z', 'x', '-y', f'-o{out}', str(arc)], ['7za', 'x', '-y', f'-o{out}', str(arc)], ['bsdtar', '-xf', str(arc), '-C', str(out)], ['tar', '-xf', str(arc), '-C', str(out)]):
            if not shutil.which(cmd[0]):
                continue
            if subprocess.run(cmd, capture_output=True).returncode == 0:
                hits = list(out.rglob('*.csv'))
                if hits:
                    return hits[0].read_bytes()
    raise RuntimeError('không giải nén được file 7z của UNCTADstat (cần py7zr hoặc 7z/bsdtar)')


def main():
    try:
        r = requests.get(URL, headers={'User-Agent': UA}, timeout=120)
        r.raise_for_status()
        rows = list(csv.DictReader(io.StringIO(extract_csv(r.content).decode('utf-8-sig'))))
        need = {'Year', 'Economy', 'ShipType', 'Thousands of dead weight tons', 'Number of ships'}
        if not rows or not need.issubset(rows[0]):
            raise ValueError('cấu trúc CSV UNCTAD đổi')
    except Exception as e:
        print(f'UNCTAD fleet: lỗi, giữ dữ liệu cũ: {e}', file=sys.stderr)
        sys.exit(1)
    num = lambda s: float(s) if s not in ('', None) else None
    world = {}
    for x in rows:
        if x['Economy'] != '0000' or x['ShipType'] not in TYPES:
            continue
        y = int(x['Year'])
        world.setdefault(y, {})[TYPES[x['ShipType']]] = {'dwt_k': num(x['Thousands of dead weight tons']), 'ships': num(x['Number of ships']),
                                                         'age': num(x.get('Average age of vessels (years)'))}
    years = sorted(world)
    if len(years) < 10 or 'oil_tankers' not in world[years[-1]]:
        print('UNCTAD fleet: thiếu dữ liệu tàu dầu, giữ dữ liệu cũ', file=sys.stderr)
        sys.exit(1)
    series = {t: {'dwt_k': [world[y].get(t, {}).get('dwt_k') for y in years], 'ships': [world[y].get(t, {}).get('ships') for y in years],
                  'age': [world[y].get(t, {}).get('age') for y in years]} for t in TYPES.values()}
    out = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'source': {'name': 'UNCTADstat · Merchant fleet by flag of registration and by type of ship, annual', 'url': PAGE, 'bulk_url': URL},
           'scope': 'Thế giới (Economy 0000); tàu buôn tự hành đi biển từ 100 GT, số theo năm (UNCTAD ghi số đầu năm, 1/1).',
           'status': 'reported', 'frequency': 'annual', 'unit': {'dwt_k': 'nghìn DWT', 'ships': 'tàu', 'age': 'năm'},
           'note': 'UNCTAD chỉ tách tàu dầu (oil tankers); tàu chở khí (LNG, LPG) và tàu hóa chất nằm trong "loại khác". Số tàu và tuổi bình quân chỉ có từ 2011.',
           'years': years, 'series': series, 'raw_sha256': hashlib.sha256(r.content).hexdigest()}
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_bytes((text + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_FLEET=' + text + ';\n').encode('utf-8'))
    o = series['oil_tankers']
    print(f'oil-fleet: {years[0]}–{years[-1]}, tàu dầu {years[-1]}: {o["dwt_k"][-1]:,.0f} nghìn DWT, {o["ships"][-1]:,.0f} tàu')


if __name__ == '__main__':
    main()
