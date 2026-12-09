"""FMC (Thực phẩm Sao Ta): bản tin hoạt động tháng → Tôm › Bức tranh ngành › Sản lượng doanh nghiệp.

Nguồn: mục «Tin Sao Ta» trên fimexvn.com (bản tin «TIN VẮN / THÔNG TIN CƠ BẢN HOẠT ĐỘNG THÁNG MM/YYYY (HỢP NHẤT)»).
Chỉ lấy bản tin có chữ «HỢP NHẤT» trong tiêu đề (phạm vi hợp nhất); bản sơ kết 6 tháng/năm là số lũy kế, không đọc thành tháng.

Tệp:
  data/fmc/verified.json     số đã duyệt (mỗi số: kỳ, chỉ tiêu, giá trị, URL, ngày công bố, câu trích); nguồn sự thật
  data/fmc/raw/<id>.json     bản tin đã tải: tiêu đề, ngày, sha256 HTML, đoạn thân bài, kết quả đọc
  data/fmc/review.json       số đọc được mâu thuẫn với số đã duyệt, hoặc bản tin không đọc được (chờ người kiểm)
  data/fmc/normalized.json   chuỗi tháng + chỉ tiêu dẫn xuất + độ phủ;  data/fmc-monthly.js (window.FMC_MONTHLY)
  data/fmc/observations.csv  bảng quan sát để tải về

Chạy:
  python scripts/update_fmc_monthly.py              kiểm trang danh mục đầu tiên, đọc bản tin mới, dựng lại
  python scripts/update_fmc_monthly.py --backfill   đọc toàn bộ danh mục (bản tin không ghi hợp nhất vào nhóm tham khảo reference_sales_usd)
  python scripts/update_fmc_monthly.py --build-only dựng lại từ verified.json (không tải mạng)
  python scripts/update_fmc_monthly.py --scheduled  như mặc định nhưng chỉ chạy từ ngày 1 đến 15 (giờ Việt Nam)
Lỗi mạng hoặc đổi cấu trúc trang: giữ nguyên dữ liệu đã có, ghi review.json, thoát mã 0 (không chặn CI).
"""
from __future__ import annotations

import csv
import datetime as dt
import hashlib
import html
import io
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin, unquote

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data' / 'fmc'
RAW = DIR / 'raw'
VERIFIED = DIR / 'verified.json'
REVIEW = DIR / 'review.json'
NORMALIZED = DIR / 'normalized.json'
CSV_OUT = DIR / 'observations.csv'
JS_OUT = ROOT / 'data' / 'fmc-monthly.js'
SHRIMP_MARKET = ROOT / 'data' / 'shrimp-market.json'

BASE = 'https://www.fimexvn.com'
CATEGORY = BASE + '/vi/m-tin-tuc-su-kien/m-tin-sao-ta.html'
UA = {'User-Agent': 'FinSuccess-sector-dashboard/1.0 (thu thap du lieu cong khai; lien he qua fisc.vn)'}
DELAY = 1.5
START = '2020-01'
YOY_TOL = 3.0   # điểm %: YoY tính được lệch quá mức này so với số FMC nêu → không vẽ YoY, đưa vào unreconciled

METRICS = ['sales_usd', 'shrimp_production_tonnes', 'shrimp_sales_tonnes', 'agricultural_production_tonnes',
           'agricultural_sales_tonnes', 'shrimp_revenue_usd', 'agricultural_revenue_usd', 'farm_harvest_tonnes',
           'farm_area_ha', 'bulletin_consolidated_revenue_usd']
P0 = ['sales_usd', 'shrimp_production_tonnes', 'shrimp_sales_tonnes']
LABELS = {'sales_usd': ('Doanh số tiêu thụ', 'USD'), 'shrimp_production_tonnes': ('Tôm thành phẩm sản xuất', 'tấn'),
          'shrimp_sales_tonnes': ('Tôm thành phẩm tiêu thụ', 'tấn'), 'agricultural_production_tonnes': ('Nông sản sản xuất', 'tấn'),
          'agricultural_sales_tonnes': ('Nông sản tiêu thụ', 'tấn'), 'bulletin_consolidated_revenue_usd': ('Doanh thu hợp nhất theo nhãn bản tin', 'USD'),
          'reference_sales_usd': ('Doanh số tham khảo · chưa rõ phạm vi', 'USD')}
# Số tham khảo: doanh số riêng tháng chưa xác minh được phạm vi hợp nhất (bản tin FMC không ghi «hợp nhất», báo dẫn số sơ bộ/ước tính,
# số suy ra từ hai kỳ lũy kế). Một tháng có thể có nhiều nguồn; chỉ dùng để hiển thị, không vào YoY/YTD/rolling.
REF = 'reference_sales_usd'
REF_RANK = {'reported': 0, 'preliminary': 1, 'estimate': 2, 'derived': 3}
# Cột doanh số trên chart: mỗi tháng một cột theo thứ tự ưu tiên
CHART_GROUPS = [('sales', 'sales_usd'), ('consolidated_revenue', 'bulletin_consolidated_revenue_usd'), ('reference', REF)]
EVIDENCE_KEYS = ('scope', 'label_text', 'outlet', 'value_text', 'derivation', 'notes', 'attributed_to_fmc')


# ---------------------------------------------------------------- đọc bản tin
TITLE_RE = re.compile(r'TH[ÁA]NG\s+(\d{1,2})\s*/\s*(\d{4})', re.I)
NUM_RE = r'(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)'
QUAL_RE = r'(gần|hơn|trên|khoảng|xấp xỉ|gần như)?\s*'


def to_float(s: str, unit: str) -> float:
    """1.986 tấn = 1986; 20,33 triệu USD = 20.33; 20.3 triệu USD = 20.3 (bản tin 2023 dùng dấu chấm thập phân)."""
    s = s.strip()
    if ',' in s and '.' in s:          # 1.234,5
        return float(s.replace('.', '').replace(',', '.'))
    if ',' in s:
        head, tail = s.rsplit(',', 1)
        return float(s.replace(',', '')) if (unit == 'tấn' and len(tail) == 3) else float(head.replace('.', '') + '.' + tail)
    if '.' in s:
        head, tail = s.rsplit('.', 1)
        if unit == 'tấn' and len(tail) == 3:   # nghìn tấn viết 1.986
            return float(s.replace('.', ''))
        return float(s)
    return float(s)


def is_bulletin(title: str) -> tuple[str, bool] | None:
    """(kỳ YYYY-MM, hợp nhất?) cho bản tin tháng; None cho bài khác (sơ kết 6 tháng/năm, tin sự kiện)."""
    t = title.upper()
    if re.search(r'\b6\s*TH[ÁA]NG|S[ƠO] K[ẾE]T HO[ẠA]T Đ[ỘO]NG N[ĂA]M|9\s*TH[ÁA]NG', t):
        return None
    if not re.search(r'HO[ẠA]T Đ[ỘO]NG|TIN V[ẮA]N', t):
        return None
    m = TITLE_RE.search(t)
    if not m:
        return None
    mo, yr = int(m.group(1)), int(m.group(2))
    if not 1 <= mo <= 12:
        return None
    return f'{yr}-{mo:02d}', bool(re.search(r'HỢP NHẤT|HOP NHAT', t)) and not re.search(r'CH[ƯU]A\s+H[ỢO]P NH[ẤA]T', t)


def body_text(page: str) -> str:
    """Thân bài: sau «Lượt xem» đến «Chuyên mục» (khuôn Joomla của fimexvn.com)."""
    i = page.find('Lượt xem')
    j = page.find('Chuyên mục', i if i >= 0 else 0)
    if i < 0 or j < 0:
        return ''
    txt = html.unescape(re.sub(r'<[^>]+>', '\n', page[i:j]))
    txt = re.sub(r'[ \t\xa0]+', ' ', txt)
    return '\n'.join(x.strip() for x in txt.split('\n') if x.strip())


def pub_date(page: str) -> str | None:
    m = re.search(r'(\d{1,2})\s+Tháng\s+(\d{1,2})\s+(\d{4})', page)
    return f'{int(m.group(3)):04d}-{int(m.group(2)):02d}-{int(m.group(1)):02d}' if m else None


def yoy_of(line: str):
    """(% so cùng kỳ FMC nêu, chữ kèm): «bằng/đạt/tương đương 125% so (với) cùng kỳ» → +25; «tăng 18%», «giảm 3%», «tăng gần 26%».
    Bỏ «tăng/giảm X% so (với) tháng trước» (so tháng trước, không phải cùng kỳ); «tương đương cùng kỳ» không có %."""
    low = line.lower()
    m = re.search(r'(bằng|đạt|tương đương)\s*(gần|hơn|khoảng)?\s*' + NUM_RE + r'\s*%\s*so\s*(với\s*)?cùng kỳ', low)
    if m:
        return round(float(m.group(3).replace(',', '.')) - 100, 4), m.group(2)
    for m in re.finditer(r'(tăng|giảm|giàm)\s*(nhẹ\s*)?(gần|hơn|trên|khoảng)?\s*' + NUM_RE + r'\s*%', low):
        if re.match(r'\s*so\s*(với\s*)?tháng', low[m.end():]):
            continue
        v = round(float(m.group(4).replace(',', '.')), 4)
        return (-v if m.group(1) in ('giảm', 'giàm') else v), m.group(3)
    return None, None


def classify(line: str, section: str | None) -> str | None:
    low = line.lower()
    if re.search(r'nuôi tôm|tôm nuôi|lợi nhuận|kế hoạch', low):
        return None
    if 'doanh thu hợp nhất' in low and 'triệu usd' in low:
        return 'bulletin_consolidated_revenue_usd'
    if 'doanh số' in low and 'triệu usd' in low:
        return 'sales_usd'
    if 'tấn' not in low:
        return None
    sell = 'tiêu thụ' in low or (section == 'sell' and not re.search(r'sản xuất|chế biến', low))
    prod = (not sell) and (bool(re.search(r'sản xuất|chế biến', low)) or section == 'prod')
    if 'tôm' in low and (sell or prod):
        return 'shrimp_sales_tonnes' if sell else 'shrimp_production_tonnes'
    if 'nông sản' in low and (sell or prod):
        return 'agricultural_sales_tonnes' if sell else 'agricultural_production_tonnes'
    return None


def segments(text: str):
    """Từng câu/ý: tách dòng, bỏ ký hiệu đầu dòng (• + - o), tách câu trong đoạn văn (bản tin 2021 viết liền)."""
    for line in text.splitlines():
        line = re.sub(r'^(?:[\s•+\-–·]|o\s)+', '', line).strip()
        for sent in re.split(r'(?<=[.;])\s+(?=[A-ZĐÀ-Ỹ])', line):
            if sent.strip():
                yield sent.strip()


def parse_bulletin(text: str) -> dict:
    """{chỉ tiêu: {value, quote, disclosed_yoy_pct, disclosed_yoy_qualifier}} từ thân bài."""
    out, section = {}, None
    for line in segments(text):
        low = line.lower()
        if low.endswith(':') and not re.search(r'\d', low):   # tiêu đề nhóm: «Sản xuất:», «Hoạt động sản xuất:», «Tình hình tiêu thụ:», «Sản phẩm Tôm:»
            section = 'prod' if 'sản xuất' in low else 'sell' if 'tiêu thụ' in low else None
            continue
        metric = classify(line, section)
        if not metric or metric in out:
            continue
        unit = 'triệu USD' if metric.endswith('usd') else 'tấn'
        m = re.search(QUAL_RE + NUM_RE + r'\s*' + (r'triệu\s*USD' if unit == 'triệu USD' else 'tấn'), line, re.I)
        if not m:
            continue
        v = to_float(m.group(2), unit)
        value = round(v * 1e6, 2) if unit == 'triệu USD' else (int(v) if v == int(v) else v)
        yoy, q = yoy_of(line)
        rec = {'value': value, 'quote': line}
        if yoy is not None:
            rec['disclosed_yoy_pct'] = yoy
            rec['disclosed_yoy_qualifier'] = q
        out[metric] = rec
    return out


# ---------------------------------------------------------------- tải
def get(url: str) -> str:
    import requests
    r = requests.get(url, headers=UA, timeout=40)
    r.raise_for_status()
    r.encoding = r.encoding or 'utf-8'
    return r.text


def listing(pages: int) -> list[tuple[str, str]]:
    """[(url tuyệt đối, tiêu đề)] từ trang danh mục (12 bài/trang, ?start=12…)."""
    seen, out = set(), []
    for k in range(pages):
        url = CATEGORY if k == 0 else f'{CATEGORY}?start={12 * k}'
        page = get(url)
        found = 0
        for href, title in re.findall(r'href="([^"]*m-tin-sao-ta/\d+[^"]*)"[^>]*>\s*([^<]{5,250})<', page):
            u = urljoin(BASE, html.unescape(href))
            if u in seen:
                continue
            seen.add(u); found += 1
            out.append((u, html.unescape(title).strip()))
        if not found:
            break
        time.sleep(DELAY)
    return out


def article_id(url: str) -> str:
    m = re.search(r'/(\d+)-[^/]*$', unquote(url))
    return m.group(1) if m else hashlib.sha1(url.encode()).hexdigest()[:10]


# ---------------------------------------------------------------- lưu trữ
def load_json(p: Path, default):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def dump_json(p: Path, obj) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes((json.dumps(obj, ensure_ascii=False, indent=1) + '\n').encode('utf-8'))


def seed_verified() -> list[dict]:
    """Lần đầu: lấy số đã duyệt từ normalized.json (gói bàn giao 08/12/2026)."""
    d = load_json(NORMALIZED, {'rows': []})
    obs = []
    for r in d['rows']:
        for m, e in r.get('evidence', {}).items():
            if r.get(m) is None:
                continue
            o = {'period': r['period'], 'metric': m, 'value': r[m], 'scope': 'consolidated', 'status': e.get('status', 'reported'),
                 'source_url': e['source_url'], 'publication_date': e.get('publication_date'), 'quote': e.get('quote')}
            if e.get('disclosed_yoy_pct') is not None:
                o['disclosed_yoy_pct'] = e['disclosed_yoy_pct']
                o['disclosed_yoy_qualifier'] = e.get('disclosed_yoy_qualifier')
            o['origin'] = 'handover-2026-12-08'
            obs.append(o)
    return sorted(obs, key=lambda o: (o['period'], o['metric']))


def same(a, b) -> bool:
    return a is not None and b is not None and abs(float(a) - float(b)) <= max(0.5, abs(float(b)) * 1e-6)


def crawl(pages: int, verified: list[dict], review: list[dict]) -> int:
    """Đọc bản tin mới; thêm số mới vào verified, số mâu thuẫn vào review. Trả số quan sát thêm."""
    have = {(o['period'], o['metric']): o for o in verified if o['metric'] != REF}
    done = {o['source_url'] for o in verified}
    added = 0
    for url, title in listing(pages):
        kind = is_bulletin(title)
        if not kind:
            continue
        period, consolidated = kind
        if period < START:
            continue
        raw_p = RAW / f'{article_id(url)}.json'
        if url in done and raw_p.exists():
            continue
        try:
            page = get(url)
        except Exception as e:  # noqa: BLE001 — lỗi một bài không chặn bài khác
            review.append({'kind': 'fetch_error', 'url': url, 'title': title, 'error': str(e)[:200]})
            continue
        time.sleep(DELAY)
        text = body_text(page)
        parsed = parse_bulletin(text) if text else {}
        date = pub_date(page)
        dump_json(raw_p, {'url': url, 'title': title, 'period': period, 'consolidated': consolidated, 'publication_date': date,
                          'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                          'sha256': hashlib.sha256(page.encode('utf-8')).hexdigest(), 'text': text, 'parsed': parsed})
        if not consolidated:   # phạm vi chưa xác minh: doanh số vào nhóm tham khảo, không vào chuỗi hợp nhất
            rec = parsed.get('sales_usd')
            if rec and not any(o['metric'] == REF and o['source_url'] == url for o in verified):
                o = {'period': period, 'metric': REF, 'value': rec['value'], 'scope': 'unclear', 'status': 'reported', 'source_url': url,
                     'publication_date': date, 'quote': rec['quote'], 'outlet': 'FMC · bản tin không ghi hợp nhất', 'label_text': 'Doanh số',
                     'origin': 'crawler'}
                if rec.get('disclosed_yoy_pct') is not None:
                    o['disclosed_yoy_pct'] = rec['disclosed_yoy_pct']; o['disclosed_yoy_qualifier'] = rec.get('disclosed_yoy_qualifier')
                verified.append(o); added += 1
            continue
        if not parsed:
            review.append({'kind': 'parse_empty', 'url': url, 'title': title, 'period': period})
            continue
        for metric, rec in parsed.items():
            old = have.get((period, metric))
            if old:
                if not same(old['value'], rec['value']):
                    review.append({'kind': 'conflict', 'period': period, 'metric': metric, 'verified': old['value'], 'parsed': rec['value'],
                                   'url': url, 'quote': rec['quote']})
                continue
            o = {'period': period, 'metric': metric, 'value': rec['value'], 'scope': 'consolidated', 'status': 'reported',
                 'source_url': url, 'publication_date': date, 'quote': rec['quote'], 'origin': 'crawler'}
            if rec.get('disclosed_yoy_pct') is not None:
                o['disclosed_yoy_pct'] = rec['disclosed_yoy_pct']
                o['disclosed_yoy_qualifier'] = rec.get('disclosed_yoy_qualifier')
            verified.append(o); have[(period, metric)] = o; added += 1
    verified.sort(key=lambda o: (o['period'], o['metric']))
    return added


def enrich_from_raw(verified: list[dict]) -> int:
    """Đọc lại thân bài đã lưu (raw/*.json, không tải mạng) bằng bộ đọc hiện tại: bổ sung % so cùng kỳ FMC nêu
    mà verified chưa có, khi giá trị khớp và cùng bài nguồn. Không bao giờ sửa giá trị đã xác minh."""
    have = {(o['period'], o['metric']): o for o in verified}
    filled = 0
    for f in sorted(RAW.glob('*.json')):
        r = load_json(f, None)
        if not r or not r.get('consolidated') or not r.get('text'):
            continue
        for metric, rec in parse_bulletin(r['text']).items():
            o = have.get((r['period'], metric))
            if (o and o.get('disclosed_yoy_pct') is None and rec.get('disclosed_yoy_pct') is not None
                    and o.get('source_url') == r['url'] and same(o['value'], rec['value'])):
                o['disclosed_yoy_pct'] = rec['disclosed_yoy_pct']
                o['disclosed_yoy_qualifier'] = rec.get('disclosed_yoy_qualifier')
                o['disclosed_yoy_quote'] = rec['quote']
                filled += 1
    return filled


# ---------------------------------------------------------------- dựng chuỗi
def months(a: str, b: str) -> list[str]:
    y, m = map(int, a.split('-')); out = []
    while f'{y}-{m:02d}' <= b:
        out.append(f'{y}-{m:02d}'); m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def shift(p: str, k: int) -> str:
    y, m = map(int, p.split('-')); n = y * 12 + m - 1 + k
    return f'{n // 12}-{n % 12 + 1:02d}'


def pct(a, b):
    return round((a / b - 1) * 100, 4) if a is not None and b not in (None, 0) else None


def vasep(path: Path = SHRIMP_MARKET) -> tuple[dict, dict]:
    """Kim ngạch xuất khẩu tôm Việt Nam theo tháng (VASEP) và URL nguồn từng tháng, đọc từ data/shrimp-market.json."""
    d = load_json(path, {})
    V = (d.get('blocks') or {}).get('vn_monthly') or {}
    return {r[0]: r[1] for r in V.get('total', []) if r[1] is not None}, V.get('refs', {})


def build(verified: list[dict], last: str | None = None, vn: tuple[dict, dict] | None = None) -> dict:
    vals, ev, refs_by = {}, {}, {}

    def evidence(o):
        e = {'source_url': o['source_url'], 'publication_date': o.get('publication_date'), 'status': o.get('status', 'reported'), 'quote': o.get('quote')}
        if o.get('disclosed_yoy_pct') is not None:
            e['disclosed_yoy_pct'] = o['disclosed_yoy_pct']; e['disclosed_yoy_qualifier'] = o.get('disclosed_yoy_qualifier')
        e.update({k: o[k] for k in EVIDENCE_KEYS if o.get(k) not in (None, '')})
        return e

    for o in verified:
        if o['metric'] == REF:
            refs_by.setdefault(o['period'], []).append(o)
            continue
        vals[(o['period'], o['metric'])] = o['value']
        ev.setdefault(o['period'], {})[o['metric']] = evidence(o)
    for p, cands in refs_by.items():   # nhiều nguồn: chọn số đã công bố trước số sơ bộ/ước tính/suy ra, rồi bản đăng sớm nhất
        cands.sort(key=lambda o: (REF_RANK.get(o.get('status'), 9), o.get('publication_date') or '9999'))
        best = cands[0]
        vals[(p, REF)] = best['value']
        e = evidence(best)
        if len(cands) > 1:
            e['alternates'] = [{'value': o['value'], 'status': o.get('status'), 'outlet': o.get('outlet'), 'source_url': o['source_url'],
                                'publication_date': o.get('publication_date')} for o in cands[1:]]
        ev.setdefault(p, {})[REF] = e
    last = last or max([o['period'] for o in verified] + [START])
    ps = months(START, last)
    V, refs = vn if vn is not None else vasep()
    g = lambda p, m: vals.get((p, m))  # noqa: E731

    def window(p, m, n):
        xs = [g(shift(p, -k), m) for k in range(n)]
        return round(sum(xs), 2) if all(x is not None for x in xs) else None

    def ytd(p, m):
        xs = [g(f'{p[:4]}-{k:02d}', m) for k in range(1, int(p[5:]) + 1)]
        return round(sum(xs), 2) if all(x is not None for x in xs) else None

    rows = []
    for p in ps:
        r = {'period': p, **{m: g(p, m) for m in METRICS}}
        yoy, unrec, mom = {}, {}, {}
        for m in METRICS:
            c = pct(g(p, m), g(shift(p, -12), m))
            d = (ev.get(p, {}).get(m) or {}).get('disclosed_yoy_pct')
            if c is not None and d is not None and abs(c - d) > YOY_TOL:
                unrec[m] = c; c = None
            yoy[m] = c
            mom[m] = pct(g(p, m), g(shift(p, -1), m))
        r['yoy_pct'], r['unreconciled_yoy_pct'], r['mom_pct'] = yoy, unrec, mom
        r['sales_ytd_usd'] = ytd(p, 'sales_usd')
        prev_ytd = ytd(shift(p, -12), 'sales_usd')
        r['sales_ytd_yoy_pct'] = pct(r['sales_ytd_usd'], prev_ytd)
        r['sales_rolling_usd'] = {str(n): window(p, 'sales_usd', n) for n in (3, 12)}
        r['sales_rolling_yoy_pct'] = {str(n): pct(window(p, 'sales_usd', n), window(shift(p, -12), 'sales_usd', n)) for n in (3, 12)}
        sp, ss = g(p, 'shrimp_production_tonnes'), g(p, 'shrimp_sales_tonnes')
        r['sell_through_pct'] = ss / sp * 100 if sp and ss is not None else None
        r['production_minus_sales_tonnes'] = sp - ss if sp is not None and ss is not None else None
        gaps = [(g(f'{p[:4]}-{k:02d}', 'shrimp_production_tonnes'), g(f'{p[:4]}-{k:02d}', 'shrimp_sales_tonnes')) for k in range(1, int(p[5:]) + 1)]
        r['production_minus_sales_ytd_tonnes'] = float(sum(a - b for a, b in gaps)) if all(a is not None and b is not None for a, b in gaps) else None
        vy = pct(V.get(p), V.get(shift(p, -12)))
        r['vn_shrimp_export_yoy_pct'] = vy
        r['relative_growth_pp'] = yoy['sales_usd'] - vy if yoy['sales_usd'] is not None and vy is not None else None
        r['industry_source_url'] = refs.get(p) if p in V else None
        r[REF] = g(p, REF)
        grp = next(((k, m) for k, m in CHART_GROUPS if g(p, m) is not None), None)
        r['chart_sales'] = {'group': grp[0], 'metric': grp[1], 'value_usd': g(p, grp[1])} if grp else None
        r['evidence'] = ev.get(p, {})
        rows.append(r)

    # YoY FMC công bố nhưng kỳ gốc chỉ có số khác nhãn (vd doanh số 08/2026 so doanh thu hợp nhất 08/2025): không tự tính YoY, đưa vào đối chiếu
    cross = []
    for p in ps:
        d = (ev.get(p, {}).get('sales_usd') or {}).get('disclosed_yoy_pct')
        b = shift(p, -12)
        if d is None or g(p, 'sales_usd') is None or g(b, 'sales_usd') is not None:
            continue
        for k, m in CHART_GROUPS[1:]:
            if g(b, m) is not None:
                imp = pct(g(p, 'sales_usd'), g(b, m))
                cross.append({'period': p, 'base_period': b, 'value_usd': g(p, 'sales_usd'), 'base_metric': m, 'base_value_usd': g(b, m),
                              'implied_yoy_pct': round(imp, 2), 'disclosed_yoy_pct': d, 'gap_pp': round(imp - d, 2),
                              'source_url': ev[p]['sales_usd']['source_url'], 'base_source_url': ev[b][m]['source_url']})
                break

    def display(sel):
        n = {k: sum(1 for p in sel if (next((kk for kk, m in CHART_GROUPS if g(p, m) is not None), None)) == k) for k, _ in CHART_GROUPS}
        return {'months': len(sel), 'with_bar': sum(n.values()), **n}

    def cov(m):
        have = [p for p in ps if g(p, m) is not None]
        return {'present': len(have), 'first': have[0] if have else None, 'last': have[-1] if have else None, 'missing': [p for p in ps if g(p, m) is None]}
    coverage = {'first': ps[0], 'last': ps[-1], 'target': len(ps),
                'any_p0': sum(any(g(p, m) is not None for m in P0) for p in ps), 'all_p0': sum(all(g(p, m) is not None for m in P0) for p in ps),
                'metrics': {m: cov(m) for m in METRICS}, 'reference': cov(REF),
                'chart_sales': {'all': display(ps), 'since_2024': display([p for p in ps if p >= '2024-01'])},
                'reported_observations': sum(o.get('status') != 'derived' for o in verified),
                'derived_observations': sum(o.get('status') == 'derived' for o in verified),
                'cross_label_checks': cross}
    return {'rows': rows, 'coverage': coverage}


def write_outputs(data: dict, verified: list[dict]) -> None:
    data['meta'] = {'source': 'FMC (Thực phẩm Sao Ta) · bản tin hoạt động tháng (fimexvn.com, mục Tin Sao Ta), phạm vi hợp nhất',
                    'as_of': max((o.get('publication_date') or '' for o in verified), default=None),   # ngày bản tin mới nhất: chạy lại không đổi dữ liệu thì file không đổi
                    'note': 'Các chỉ tiêu trong rows là phạm vi hợp nhất; reference_sales_usd là doanh số tham khảo chưa rõ phạm vi (chỉ hiển thị, không tính tăng trưởng). '
                            'Mỗi số kèm URL, ngày công bố và câu trích. Cập nhật bằng scripts/update_fmc_monthly.py.'}
    prev = (load_json(NORMALIZED, {}) or {}).get('coverage', {})
    if 'metrics_any_scope' in prev:   # độ phủ mọi phạm vi (gồm bản tin chưa hợp nhất) từ bàn giao 08/12/2026: giữ nguyên, không tự dựng lại
        data['coverage']['metrics_any_scope'] = prev['metrics_any_scope']
        data['coverage']['metrics_any_scope_note'] = prev.get('metrics_any_scope_note',
            'Từ bàn giao 08/12/2026 (gồm bản tin chưa hợp nhất); crawler không cập nhật mục này.')
    dump_json(NORMALIZED, data)
    JS_OUT.write_bytes(('window.FMC_MONTHLY=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    buf = io.StringIO(); w = csv.writer(buf, lineterminator='\n')
    shown = {(r['period'], r['chart_sales']['metric']): r['evidence'][r['chart_sales']['metric']]['source_url'] for r in data['rows'] if r['chart_sales']}
    group = {m: k for k, m in CHART_GROUPS}
    w.writerow(['company', 'period', 'metric', 'label', 'chart_group', 'shown_on_chart', 'value', 'unit', 'scope', 'status', 'label_text', 'outlet',
                'disclosed_yoy_pct', 'publication_date', 'source_url', 'quote', 'derivation', 'origin'])
    for o in verified:
        lab, unit = LABELS.get(o['metric'], (o['metric'], ''))
        on = shown.get((o['period'], o['metric'])) == o['source_url']
        w.writerow(['FMC', o['period'], o['metric'], lab, group.get(o['metric'], ''), 'yes' if on else 'no', o['value'], unit, o.get('scope'), o.get('status'),
                    o.get('label_text'), o.get('outlet'), o.get('disclosed_yoy_pct'), o.get('publication_date'), o['source_url'], o.get('quote'),
                    json.dumps(o['derivation'], ensure_ascii=False) if o.get('derivation') else '', o.get('origin')])
    CSV_OUT.write_bytes(('﻿' + buf.getvalue()).encode('utf-8'))


def main(argv: list[str]) -> int:
    if '--scheduled' in argv:
        vn_day = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).day
        if vn_day > 15:
            print('FMC: ngoài ngày 1–15, bỏ qua lượt kiểm bản tin; chỉ dựng lại.')
            argv = argv + ['--build-only']
    verified = load_json(VERIFIED, None)
    if verified is None:
        verified = seed_verified()
        print(f'FMC: khởi tạo verified.json từ normalized.json ({len(verified)} số).')
    review = load_json(REVIEW, [])
    if '--build-only' not in argv:
        try:
            added = crawl(80 if '--backfill' in argv else 1, verified, review)   # --backfill: đi hết danh mục (dừng khi trang không còn bài mới)
            print(f'FMC: thêm {added} số mới.')
        except Exception as e:  # noqa: BLE001 — nguồn lỗi: giữ dữ liệu cũ
            review.append({'kind': 'listing_error', 'error': str(e)[:200], 'at': dt.date.today().isoformat()})
            print('FMC: lỗi tải danh mục, giữ dữ liệu cũ:', e)
    n = enrich_from_raw(verified)
    if n:
        print(f'FMC: bổ sung {n} % so cùng kỳ từ bản tin đã lưu.')
    # bỏ mục review trùng
    seen, uniq = set(), []
    for x in review:
        k = json.dumps(x, sort_keys=True, ensure_ascii=False)
        if k not in seen:
            seen.add(k); uniq.append(x)
    dump_json(VERIFIED, verified)
    dump_json(REVIEW, uniq)
    data = build(verified)
    for x in data['coverage']['cross_label_checks']:
        if abs(x['gap_pp']) > YOY_TOL and not any(r.get('kind') == 'cross_label_yoy' and r.get('period') == x['period'] for r in uniq):
            uniq.append({'kind': 'cross_label_yoy', **x, 'note': 'YoY FMC công bố lệch YoY suy từ số kỳ gốc khác nhãn; giữ trống YoY tự tính tới khi nối được định nghĩa.'})
    dump_json(REVIEW, uniq)
    write_outputs(data, verified)
    c = data['coverage']
    print(f"FMC: {c['target']} tháng {c['first']}→{c['last']}, {c['any_p0']} tháng có chỉ tiêu chính, review {len(uniq)} mục.")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
