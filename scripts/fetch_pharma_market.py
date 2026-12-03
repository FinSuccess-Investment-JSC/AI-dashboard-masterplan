#!/usr/bin/env python3
"""Dữ liệu thô cho Pharmaceutical Market Monitor (Dược › Bức tranh ngành › Toàn ngành), 03/12/2026.

  - World Bank API (WDI/WHO GHED): dân số, dân số từ 65 tuổi, chi tiêu y tế — Việt Nam, theo năm.
  - UN Comtrade API công khai (bản preview, không cần khóa): nhập/xuất khẩu của Việt Nam theo mã HS và theo nước đối tác, theo năm.
    Bản preview giới hạn số dòng mỗi lượt và có hạn mức tốc độ (HTTP 429) → ngủ 2,5 giây giữa hai lượt, thử lại khi 429.

Chạy lại được: incremental (đã có dữ liệu thì không tải lại; kỳ chưa có dữ liệu chỉ thử lại sau 30 ngày), nguồn lỗi thì giữ dữ liệu cũ
và ghi trạng thái vào file (`status`). Không dùng đường vòng qua lỗi chứng chỉ, không vượt hạn mức.

    python scripts/fetch_pharma_market.py [--force]
Ghi: data/raw/public/pharma-market/worldbank.json, comtrade.json
"""
import argparse, datetime as dt, json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/pharma-market'
WB_URL = 'https://api.worldbank.org/v2/country/VNM/indicator/{c}?format=json&per_page=200'
WB = {
    'SP.POP.TOTL': ('Dân số', 'người'),
    'SP.POP.65UP.TO': ('Dân số từ 65 tuổi trở lên', 'người'),
    'SP.POP.65UP.TO.ZS': ('Dân số từ 65 tuổi trở lên, % tổng dân số', '%'),
    'SH.XPD.CHEX.PC.CD': ('Chi tiêu y tế hiện hành bình quân đầu người (USD giá hiện hành)', 'USD/người'),
    'SH.XPD.CHEX.PP.CD': ('Chi tiêu y tế hiện hành bình quân đầu người (USD PPP giá hiện hành)', 'USD PPP/người'),
    'SH.XPD.CHEX.GD.ZS': ('Chi tiêu y tế hiện hành, % GDP', '%'),
    'SH.XPD.OOPC.CH.ZS': ('Chi tiêu y tế tự chi trả (OOP), % chi tiêu y tế hiện hành', '%'),
}
CT_URL = ('https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=704&period={y}&cmdCode={c}&flowCode=M,X&includeDesc=true')
HS = ['3004', '2941', '2936', '2937', '2939']  # 3003 (thuốc rời), 3002 (vaccine, sinh phẩm) có trong hs-map.json nhưng chưa dùng ở chart nào nên chưa tải
FIRST_YEAR = 2012


def curl(url, t=45):
    return subprocess.run(['curl', '-sfL', '-m', str(t), url], check=True, capture_output=True, text=True).stdout


def get_json(url, tries=3):
    last = None
    for i in range(tries):
        try:
            txt = curl(url)
            d = json.loads(txt)
            if isinstance(d, dict) and d.get('statusCode') == 429:
                time.sleep(3 + 2 * i)
                continue
            return d
        except Exception as e:  # curl lỗi (mạng, 4xx/5xx) hoặc trả không phải JSON
            last = e
            time.sleep(2 + 2 * i)
    raise RuntimeError(f'{url}: {last}')


def load(p):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


def save(p, d):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(d, ensure_ascii=False, indent=0, separators=(',', ':')) + '\n', encoding='utf-8', newline='')


def fetch_wb(force):
    p = OUT / 'worldbank.json'
    d = load(p) or {'source': 'World Bank Open Data (WDI; chi tiêu y tế: WHO Global Health Expenditure Database)', 'series': {}}
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    for code, (name, unit) in WB.items():
        try:
            j = get_json(WB_URL.format(c=code))
            rows = j[1] or []
            recs = {r['date']: r['value'] for r in rows if r.get('value') is not None}
            if not recs:
                raise RuntimeError('rỗng')
            d['series'][code] = {'name': name, 'unit': unit, 'url': WB_URL.format(c=code).split('?')[0], 'lastupdated': j[0].get('lastupdated'),
                                 'fetched_at': now, 'status': 'ok', 'records': dict(sorted(recs.items()))}
        except Exception as e:
            s = d['series'].setdefault(code, {'name': name, 'unit': unit, 'records': {}})
            s['status'] = 'lỗi, giữ dữ liệu cũ: ' + str(e)[:120]
            print('WB', code, s['status'], file=sys.stderr)
        save(p, d)
    return d


def fetch_ct(force):
    p = OUT / 'comtrade.json'
    d = load(p) or {'source': 'UN Comtrade (API công khai, bản preview)', 'url': 'https://comtradeapi.un.org/', 'hs': HS, 'cells': {}}
    today = dt.date.today()
    n = 0
    for y in range(FIRST_YEAR, today.year + 1):
        for c in HS:
            key = f'{y}|{c}'
            cell = d['cells'].get(key)
            if cell and not force:
                if cell['rows'] or (today - dt.date.fromisoformat(cell['checked'])).days < 30:
                    continue
            try:
                j = get_json(CT_URL.format(y=y, c=c))
                rows = [[r['flowCode'], r['partnerCode'], r.get('partnerDesc'), r.get('primaryValue'), r.get('netWgt')] for r in j.get('data') or []]
                d['cells'][key] = {'checked': today.isoformat(), 'count': j.get('count'), 'rows': rows}
                n += 1
                if n % 8 == 0:
                    save(p, d)
            except Exception as e:
                print('Comtrade', key, str(e)[:100], file=sys.stderr)
            time.sleep(2.5)
    d['fetched_at'] = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    save(p, d)
    print('Comtrade lượt mới:', n)
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    fetch_wb(a.force)
    fetch_ct(a.force)
    return 0


if __name__ == '__main__':
    sys.exit(main())
