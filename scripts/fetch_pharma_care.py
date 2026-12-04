#!/usr/bin/env python3
"""Dữ liệu thô tự tải cho Dược › Bức tranh ngành › Nhà thuốc & dịch vụ y tế (03/12/2026).

  - World Bank API công khai (không khóa): giường bệnh và bác sĩ trên 1.000 dân của Việt Nam (nguồn WHO), theo năm.
Các số còn lại của sub-tab (số nhà thuốc, trung tâm tiêm chủng, doanh thu chuỗi, BHYT, vận hành bệnh viện TNH) là số công bố dạng văn bản/PDF,
chép tay có trích nguyên văn trong data/pharma/care/*.json — không có endpoint công khai để tải tự động.

Chạy lại được: nguồn lỗi thì giữ dữ liệu cũ và ghi trạng thái vào file. Giãn cách 1,5 giây giữa hai lượt, không dùng đường vòng qua lỗi chứng chỉ.
    python scripts/fetch_pharma_care.py
Ghi: data/raw/public/pharma-care/worldbank.json
"""
import datetime as dt, json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/pharma-care/worldbank.json'
URL = 'https://api.worldbank.org/v2/country/VNM/indicator/{c}?format=json&per_page=200'
WB = {
    'SH.MED.BEDS.ZS': ('Giường bệnh trên 1.000 dân', 'giường/1.000 dân'),
    'SH.MED.PHYS.ZS': ('Bác sĩ trên 1.000 dân', 'bác sĩ/1.000 dân'),
}


def curl(url, t=45):
    return subprocess.run(['curl', '-sfL', '-m', str(t), url], check=True, capture_output=True, text=True).stdout


def main():
    d = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'source': 'World Bank Open Data (WHO)', 'series': {}}
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for code, (name, unit) in WB.items():
        try:
            j = json.loads(curl(URL.format(c=code)))
            recs = {r['date']: r['value'] for r in (j[1] or []) if r.get('value') is not None}
            if not recs:
                raise RuntimeError('rỗng')
            d['series'][code] = {'name': name, 'unit': unit, 'url': URL.format(c=code).split('?')[0], 'lastupdated': j[0].get('lastupdated'),
                                 'fetched_at': now, 'status': 'ok', 'records': dict(sorted(recs.items()))}
        except Exception as e:  # mạng/HTTP lỗi hoặc không phải JSON: giữ bản cũ
            s = d['series'].setdefault(code, {'name': name, 'unit': unit, 'records': {}})
            s['status'] = 'lỗi, giữ dữ liệu cũ: ' + str(e)[:120]
            print('WB', code, s['status'], file=sys.stderr)
        time.sleep(1.5)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(d, ensure_ascii=False, indent=0, separators=(',', ':')) + '\n', encoding='utf-8', newline='')
    print('pharma-care worldbank:', ', '.join(f"{k}:{len(v['records'])}" for k, v in d['series'].items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
