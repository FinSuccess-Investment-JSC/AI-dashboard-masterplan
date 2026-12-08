#!/usr/bin/env python3
"""Collector Westwood Energy (RigLogix): Offshore Energy Data Dashboard (tháng) + Weekly Global Offshore Rig Count (tuần).

Bước 1 collect(): tải trang công khai (HTML, không đăng nhập), tự tìm thêm trang lưu trữ theo năm qua link trong trang,
  tách đúng phần dữ liệu giàn khoan và lưu raw vào data/offshore-rigs/raw/westwood/{monthly,weekly}/<slug>.json
  (văn bản phần giàn khoan + bảng weekly + sha256 của cả trang). Không lưu nguyên trang (điều khoản Westwood hạn chế sao chép).
  Trang lỗi thì giữ nguyên file raw cũ.
Bước 2 parse(): raw → observations (common.SCHEMA). Không đọc số từ ảnh; chỉ lấy văn bản và bảng HTML.

    python scripts/offshore_rigs/collect_westwood.py [--offline] [--dump]
"""
from __future__ import annotations

import argparse
import html as htmllib
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import RAW, MONTHS, fetch, log, now_iso, obs, read_json, setup_logging, sha256, to_num, write_json  # noqa: E402

SITE = 'https://www.westwoodenergy.com'
PROVIDER = 'Westwood Energy (RigLogix)'
MONTHLY_SEED = ['offshore-energy-data-dashboard'] + [f'offshore-energy-data-dashboard-{y}' for y in range(2022, 2026)]
WEEKLY_SEED = ['weekly-global-offshore-rig-count'] + [f'weekly-global-offshore-rig-counts-{y}' for y in range(2021, 2026)]
RE_MONTHLY_LINK = re.compile(r'/news/infographics/(offshore-energy-data-dashboard(?:-\d{4})?)/?["#?]')
RE_WEEKLY_LINK = re.compile(r'/news/infographics/(weekly-global-offshore-rig-counts?(?:-\d{4})?)/?["#?]')
OUT_M = RAW / 'westwood' / 'monthly'
OUT_W = RAW / 'westwood' / 'weekly'
MONTHLY_TITLE = 'Westwood Offshore Energy Data Dashboard'
WEEKLY_TITLE = 'Westwood Weekly Global Offshore Rig Count'
SECTION_END = {'Offshore Field Development', 'Offshore Wind', 'Offshore Drilling Rigs', 'Love', 'Associated Products', 'Subsea'}


def url_of(slug: str) -> str:
    return f'{SITE}/news/infographics/{slug}'


def to_lines(page: str) -> list[str]:
    t = re.sub(r'<script.*?</script>|<style.*?</style>|<!--.*?-->', '', page, flags=re.S)
    t = re.sub(r'<br\s*/?>', ' ', t)
    t = re.sub(r'</?(?:a|strong|em|b|i|span|sup|sub|u|font)\b[^>]*>', '', t, flags=re.I)   # thẻ inline không tách đoạn
    s = htmllib.unescape(re.sub(r'<[^>]+>', '\n', t)).replace('\xa0', ' ').replace('�', "'")
    s = re.sub(r'[’‘]', "'", s)
    return [re.sub(r'\s+', ' ', x).strip() for x in s.split('\n') if x.strip()]


def extract_monthly(page: str) -> list[dict]:
    """Các phần 'Offshore Drilling Rigs' có bảng backlog (mỗi phần = một kỳ công bố)."""
    L, out = to_lines(page), []
    for i, x in enumerate(L):
        if x == 'Offshore Drilling Rigs' and i + 1 < len(L) and L[i + 1].startswith('Contract Backlog'):
            j = i + 1
            while j < len(L) and L[j] not in SECTION_END:
                j += 1
            out.append({'lines': L[i + 1:j]})
    return out


def extract_weekly(page: str) -> dict:
    tables = []
    for tb in re.findall(r'<table.*?</table>', page, flags=re.S):
        rows = [[re.sub(r'\s+', ' ', htmllib.unescape(re.sub(r'<[^>]+>', '', c))).strip() for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', r, flags=re.S)]
                for r in re.findall(r'<tr.*?</tr>', tb, flags=re.S)]
        tables.append([r for r in rows if any(r)])
    L = to_lines(page)
    # "The global offshore rig count for jackup and floating rigs for week 40 as of Monday 28th September, 2026"
    joined = ' '.join(L)
    asof = [{'week': f'week {w}', 'date': d.strip()} for w, d in re.findall(r'\bweek\s+(\d+)\s+as of\s+([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+,?\s+\d{4})', joined)]
    commentary = re.findall(r'(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4} closed the month[^.]*\.', joined)
    return {'tables': tables, 'asof': asof, 'commentary': commentary}


def discover(page: str, rx: re.Pattern) -> set[str]:
    return set(rx.findall(page))


def collect(kinds: tuple[str, ...] = ('monthly', 'weekly'), full: bool = True) -> dict:
    """Tải + lưu raw. full=False: chỉ trang hiện hành (năm nay) — trang lưu trữ các năm cũ hiếm khi đổi, tải lại khi full=True.
    Trả trạng thái từng trang cho update_status."""
    status, seen = {}, set()
    for kind, seed, rx, out, extract in (('monthly', MONTHLY_SEED, RE_MONTHLY_LINK, OUT_M, extract_monthly), ('weekly', WEEKLY_SEED, RE_WEEKLY_LINK, OUT_W, extract_weekly)):
        if kind not in kinds:
            continue
        if not full:
            seed = seed[:1]
            rx = re.compile(r'(?!)')   # không lần theo link lưu trữ
        queue = list(seed)
        while queue:
            slug = queue.pop(0)
            if slug in seen:
                continue
            seen.add(slug)
            code, page, err = fetch(url_of(slug))
            st = {'kind': kind, 'url': url_of(slug), 'http_status': code, 'checked_at': now_iso()}
            if page is None:
                st.update(ok=False, error=err)
                log.warning('Westwood %s: %s (giữ raw cũ nếu có)', slug, err)
                status[slug] = st
                continue
            for s2 in sorted(discover(page, rx) - seen):
                queue.append(s2)
            data = extract(page)
            n = len(data) if kind == 'monthly' else len(data['tables'])
            if not n:
                st.update(ok=False, error='không tìm thấy phần dữ liệu giàn khoan (trang đổi cấu trúc?)')
                log.warning('Westwood %s: không tách được dữ liệu, giữ raw cũ', slug)
                status[slug] = st
                continue
            path = out / f'{slug}.json'
            prev = read_json(path, {})
            body = {'slug': slug, 'url': url_of(slug), 'kind': kind, 'page_sha256': sha256(page),
                    'retrieved_at': now_iso(), 'sections' if kind == 'monthly' else 'weekly': data}
            # retrieved_at chỉ đổi khi phần dữ liệu đổi → git diff sạch
            key = 'sections' if kind == 'monthly' else 'weekly'
            if prev.get(key) == data:
                body['retrieved_at'] = prev.get('retrieved_at', body['retrieved_at'])
                body['page_sha256'] = prev.get('page_sha256', body['page_sha256'])
            changed = write_json(path, body)
            st.update(ok=True, items=n, changed=changed)
            log.info('Westwood %s: %d %s%s', slug, n, 'kỳ' if kind == 'monthly' else 'bảng', ' (mới)' if changed else '')
            status[slug] = st
    return status


# ---------------------------------------------------------------- parse
RIG = [('JACKUP', re.compile(r'\bjack-?ups?\b', re.I)), ('SEMISUBMERSIBLE', re.compile(r'\bsemi-?submersibles?\b|\bsemis?\b', re.I)), ('DRILLSHIP', re.compile(r'\bdrillships?\b', re.I))]
NUM = r'(\d[\d,]*(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)'
MONTH_RX = r'(January|February|March|April|May|June|July|August|September|October|November|December)'
DEF_COMMITTED = 'Westwood/RigLogix không công bố định nghĩa trên trang; tên gốc "committed" được giữ nguyên, không đổi thành contracted/working.'
DEF_MKT_UTIL = 'Marketed committed utilisation theo Westwood. Không có định nghĩa công khai; đối chiếu số: committed / (committed + marketed available) khớp số công bố trong sai số làm tròn.'
DEF_TOT_UTIL = 'Total (fleet) utilisation theo Westwood. Không có định nghĩa công khai; đối chiếu số: committed / (committed + marketed available + cold-stacked) khớp số công bố trong sai số làm tròn.'
DEF_BACKLOG = 'Contract backlog (rig years) theo bảng "Contract Backlog Month-on-Month" của Westwood; mỗi cột là ảnh chụp tại thời điểm ghi ở cột, bản sau có thể sửa số kỳ trước.'


def month_end(y: int, m: int) -> str:
    nxt = date(y + (m == 12), m % 12 + 1, 1)
    return (nxt.fromordinal(nxt.toordinal() - 1)).isoformat()


def ym(label: str) -> tuple[int, int] | None:
    m = re.match(MONTH_RX + r'\s+(\d{4})$', label.strip())
    return (int(m.group(2)), MONTHS[m.group(1).lower()]) if m else None


def split_paragraphs(lines: list[str]) -> tuple[list[str], list[str], str | None]:
    """Bảng backlog (các dòng ngắn đầu phần) + đoạn văn + dòng 'Correct as of'."""
    table, paras, correct = [], [], None
    for x in lines:
        if x.startswith('*Correct as of') or x.lower().startswith('*correct as of'):
            correct = x
        elif len(x) < 40 and not paras:
            table.append(x)
        else:
            paras.append(x)
    # nối các mảnh của cùng một đoạn bị cắt bởi thẻ inline (chữ thường đầu dòng)
    merged = []
    for p in paras:
        if merged and (p[0].islower() or p[0] in ',.;:)'):
            merged[-1] = merged[-1] + ' ' + p
        else:
            merged.append(p)
    return table, merged, correct


def parse_backlog(table: list[str]):
    """['Contract Backlog Month-on-Month','(Rig Years)','Jackups','Semisubs','Drillships','October 2026','731.8',...,'Difference',...]"""
    hdr = [x for x in table if x in ('Jackups', 'Semisubs', 'Drillships')]
    rows, i = [], 0
    while i < len(table):
        if ym(table[i]):
            vals = table[i + 1:i + 1 + len(hdr)]
            try:
                rows.append((ym(table[i]), table[i], [float(v.replace(',', '').replace('+', '')) for v in vals]))
            except ValueError:
                pass
            i += 1 + len(hdr)
        else:
            i += 1
    return hdr, rows


def rig_of(para: str) -> str | None:
    first = re.split(r'(?<=[.!?])\s', para, maxsplit=1)[0]
    hits = [k for k, rx in RIG if rx.search(first)]
    if len(hits) == 1:
        return hits[0]
    return None


def sentences(p: str) -> list[str]:
    return [s for s in re.split(r'(?<=[.!?])\s+(?=[A-Z0-9])', p) if s]


def parse_rig_paragraph(p: str) -> dict:
    """Trích các chỉ tiêu Westwood từ một đoạn văn (một loại giàn). Trả dict chỉ tiêu → (giá trị, câu gốc)."""
    r = {}
    S = sentences(p)
    for s in S:
        low = s.lower()
        # 1) committed count — câu đầu đoạn: "committed jackup fleet increased by two to 386 units", "count averaged 412 units", "drillship demand ... at 76 units", "global drillship count dropped to 78 units"
        if 'committed' not in r and s is S[0] and re.search(r'\b(?:committed\s+)?(?:jack-?up|semi-?submersible|semi|drillship)s?\s+(?:\(semi\)\s+)?(?:fleet|count|demand)\b', low) and 'utilisation' not in low:
            m = re.search(r'\b(?:to|at|totalled|totaling|totalling|averaged|around)\s+' + NUM + r'(?:\s+(?:units?|rigs?))?', s)
            if m:
                avg = bool(re.search(r'\baveraged\b', low))
                r['committed_avg' if avg else 'committed'] = (to_num(m.group(1)), s)
                mm = re.search(r'\b(?:in|during)\s+' + MONTH_RX, s)
                if mm:
                    r['_month'] = mm.group(1)
        # 2) marketed available + cold-stacked (bỏ qua câu mơ hồ "13 available and cold-stacked rigs" không tách được hai số)
        if 'available' not in r and re.search(r'\bavailable\b', low) and not re.search(NUM + r'\s+available and cold[- ]stacked rigs', s, re.I):
            m = re.search(r'available and cold[- ]stacked[^.]*?\b(?:at|are)\s+' + NUM + r'\s+and\s+' + NUM, s, re.I)
            me = re.search(r'available and cold[- ]stacked[^.]*?\bat\s+' + NUM + r'\s+each\b', s, re.I)
            if m:
                r['available'] = (to_num(m.group(1)), s)
                r['cold_stacked'] = (to_num(m.group(2)), s)
            elif me:
                r['available'] = (to_num(me.group(1)), s)
                r['cold_stacked'] = (to_num(me.group(1)), s)
            else:
                m1 = re.search(NUM + r'\s+(?:marketed\s+|active\s+)?(?:(?:units?|rigs?)\s+)?(?:marketed\s+)?available', s, re.I)
                m2 = re.search(NUM + r'\s+(?:(?:rigs?|units?)\s+(?:are\s+|were\s+)?)?cold[- ]stacked', s, re.I)
                if m1:
                    r['available'] = (to_num(m1.group(1)), s)
                if m2:
                    r['cold_stacked'] = (to_num(m2.group(1)), s)
        # 3) utilisation
        if 'utili' in low and 'mkt_util' not in r:
            pair = re.findall(r'(\d+(?:\.\d+)?)%\s+and\s+(\d+(?:\.\d+)?)%', s)
            if pair and re.search(r'marketed', low) and 'total' in low:
                a, b = pair[-1]
                # "increased by 3% and 2% to 93% and 84%" → cặp cuối là mức; "remained at 87% and 78%"
                r['mkt_util'] = (float(a), s)
                r['tot_util'] = (float(b), s)
            elif 'total' in low and 'marketed' in low:
                k = low.find('total')
                left, right = s[:k], s[k:]
                pl, pr = re.findall(r'(\d+(?:\.\d+)?)%', left), re.findall(r'(\d+(?:\.\d+)?)%', right)
                if pl and pr:
                    r['mkt_util'] = (float(pl[-1]), s)
                    r['tot_util'] = (float(pr[-1]), s)
        # 4) new contracts / days / rig years
        if 'new_contracts' not in r:
            m = re.search(NUM + r'\s+(?:new\s+)?(?:contracts?|fixtures?)\s+(?:were\s+|was\s+)?(?:awarded|recorded|signed|made)', s, re.I) or re.search(NUM + r'\s+new\s+(?:contracts?|fixtures?)\b', s, re.I)
            if re.search(r'\bNo new (?:fixtures|contracts) were recorded', s):
                r['new_contracts'] = (0, s)   # nguồn ghi rõ "không có" → 0 là số công bố, không phải gán cho dữ liệu thiếu
            elif m:
                r['new_contracts'] = (to_num(m.group(1)), s)
            if m:
                d = re.search(r'([\d,]+)\s+(?:drilling\s+)?days', s)
                if d and not re.search(r'[\d,]+-day', s[:d.start()][-12:]):
                    r['contract_days'] = (to_num(d.group(1)), s)
                ry = re.search(r'([\d.]+)\s+rig[- ]years?', s)
                if ry:
                    r['contract_rig_years'] = (float(ry.group(1)), s)
        # 5) fixture có dayrate công bố (giá hợp đồng riêng lẻ, không phải giá bình quân thị trường)
        m = re.search(r'^(?P<rig>.+?) (?:was|were) awarded an? (?P<days>[\d,]+)-day contract by (?P<op>.+?) to (?P<what>.+?), commencing in (?P<start>[^,]+), at a dayrate of \$(?P<rate>[\d,]+)', s)
        if m:
            r.setdefault('_fixtures', []).append({k: m.group(k) for k in ('rig', 'days', 'op', 'what', 'start', 'rate')} | {'sentence': s})
    return r


SPEC = {
    'committed': ('committed_rigs', 'committed {rt} count/fleet (point in time, as worded)', 'rigs', DEF_COMMITTED),
    'committed_avg': ('committed_rigs_monthly_average', 'committed {rt} count averaged', 'rigs', DEF_COMMITTED + ' Kỳ này Westwood ghi "averaged" (bình quân tháng), khác số tại thời điểm của các kỳ khác nên tách metric, không nối chuỗi.'),
    'available': ('marketed_available_rigs', 'marketed available', 'rigs', 'Tên gốc "marketed available"; không định nghĩa công khai.'),
    'cold_stacked': ('cold_stacked_rigs', 'cold-stacked', 'rigs', 'Tên gốc "cold-stacked"; không định nghĩa công khai.'),
    'mkt_util': ('marketed_committed_utilisation', 'marketed committed utilisation', '%', DEF_MKT_UTIL),
    'tot_util': ('total_fleet_utilisation', 'total (fleet) utilisation', '%', DEF_TOT_UTIL),
    'new_contracts': ('new_contracts', 'new contracts / fixtures', 'contracts', 'Số hợp đồng mới trong tháng theo Westwood (có kỳ gồm cả option được thực hiện, xem đoạn trích).'),
    'contract_days': ('new_contract_days', 'days of backlog added / drilling days', 'rig-days', 'Tổng số ngày của các hợp đồng mới trong tháng theo Westwood.'),
    'contract_rig_years': ('new_contract_rig_years', 'rig years of backlog added', 'rig-years', 'Số rig-years Westwood tự quy đổi và công bố.'),
}


def parse_monthly(raw: dict) -> tuple[list[dict], list[dict]]:
    """Một file raw tháng → (observations, ghi chú cần rà soát)."""
    out, review = [], []
    url, ret = raw['url'], raw['retrieved_at']
    for sec in raw['sections']:
        table, paras, correct = split_paragraphs(sec['lines'])
        hdr, rows = parse_backlog(table)
        if len(rows) < 2:
            review.append({'url': url, 'issue': 'không đọc được bảng backlog', 'lines': sec['lines'][:12]})
            continue
        (ey, em), elabel, _ = rows[-1]   # kỳ công bố = cột cuối của bảng backlog
        pub = None
        if correct:
            mc = re.search(r'(\d{1,2})(?:st|nd|rd|th)?\s+' + MONTH_RX + r',?\s+(\d{4})', correct)
            if mc:
                pub = date(int(mc.group(3)), MONTHS[mc.group(2).lower()], int(mc.group(1))).isoformat()
        pub_month = f'{ey}-{em:02d}'
        title = f'{MONTHLY_TITLE} — {elabel} edition'
        rtmap = {'Jackups': 'JACKUP', 'Semisubs': 'SEMISUBMERSIBLE', 'Drillships': 'DRILLSHIP'}
        # backlog: mỗi cột là một ảnh chụp
        for (y, m), label, vals in rows:
            for h, v in zip(hdr, vals):
                # period_date = cuối tháng ghi ở cột (để so vintage giữa các bản); ngày chụp thực tế nằm trong source_excerpt ("Correct as of ...")
                out.append(obs(period_date=month_end(y, m), period_start=f'{y}-{m:02d}-01', period_end=month_end(y, m),
                               publication_date=pub or pub_month, frequency='MONTHLY', region='Global', country=None, rig_type=rtmap[h],
                               metric='contract_backlog_rig_years', original_metric_name=f'Contract Backlog Month-on-Month (Rig Years) — {h} — {label}', value=v, unit='rig-years',
                               source_provider=PROVIDER, source_url=url, source_title=title, source_excerpt=f'{h} {label}: {v}' + (f' ({correct.strip("*")})' if correct and (y, m) == (ey, em) else ''),
                               source_definition=DEF_BACKLOG, data_status='REPORTED', retrieved_at=ret,
                               quality_flag='VERIFIED' if (y, m) == (ey, em) else 'NEEDS_REVIEW'))
        # đoạn văn theo loại giàn
        month_name = None
        for p in paras:
            rt = rig_of(p)
            if not rt:
                continue
            r = parse_rig_paragraph(p)
            if not any(k in r for k in SPEC):
                continue   # đoạn mở đầu chung (vd "Global offshore rig activity remained stable...")
            month_name = r.get('_month') or month_name
            expected = (em - 2) % 12 + 1   # tháng liền trước kỳ công bố
            dm = MONTHS[month_name.lower()] if month_name else expected
            dy = ey if dm <= em else ey - 1
            flag_month = 'VERIFIED' if month_name and dm == expected else 'NEEDS_REVIEW'
            if month_name and dm != expected:
                review.append({'url': url, 'edition': elabel, 'rig_type': rt, 'issue': f'tháng dữ liệu {month_name} không phải tháng liền trước kỳ công bố'})
            if not month_name:
                review.append({'url': url, 'edition': elabel, 'rig_type': rt, 'issue': 'đoạn văn không ghi tháng dữ liệu; mặc định tháng trước kỳ công bố'})
            base = dict(period_date=month_end(dy, dm), period_start=f'{dy}-{dm:02d}-01', period_end=month_end(dy, dm), publication_date=pub or pub_month,
                        frequency='MONTHLY', region='Global', country=None, rig_type=rt, source_provider=PROVIDER, source_url=url, source_title=title,
                        retrieved_at=ret, data_status='REPORTED')
            missing = [k for k in ('committed', 'available', 'cold_stacked', 'mkt_util', 'tot_util') if k not in r and not (k == 'committed' and 'committed_avg' in r)]
            for k, (metric, orig, unit, dfn) in SPEC.items():
                if k not in r:
                    continue
                v, sent = r[k]
                # chỉ tiêu trạng thái đội giàn: Westwood không công bố định nghĩa → DEFINITION_UNCLEAR; validate.py nâng lên VERIFIED khi đối chiếu số khớp
                status_metric = k in ('committed', 'committed_avg', 'available', 'cold_stacked', 'mkt_util', 'tot_util')
                out.append(obs(**base, metric=metric, original_metric_name=orig.format(rt=rt.lower()), value=v, unit=unit, source_excerpt=sent,
                               source_definition=dfn, quality_flag='NEEDS_REVIEW' if flag_month != 'VERIFIED' else ('DEFINITION_UNCLEAR' if status_metric else 'VERIFIED')))
            if missing:
                review.append({'url': url, 'edition': elabel, 'rig_type': rt, 'issue': 'thiếu chỉ tiêu: ' + ', '.join(missing), 'paragraph': p})
            for fx in r.get('_fixtures', []):
                out.append(obs(**(base | {'frequency': 'EVENT', 'period_date': base['period_date']}), metric='fixture_dayrate', original_metric_name=f"dayrate — {fx['rig']} ({fx['days']}-day contract, {fx['op']}, commencing {fx['start']})",
                               value=to_num(fx['rate']), unit='USD/day', source_excerpt=fx['sentence'], source_definition='Giá thuê của MỘT hợp đồng cụ thể Westwood nêu làm ví dụ; không phải giá bình quân thị trường, không nối thành chuỗi.',
                               quality_flag='VERIFIED'))
    return out, review


RE_WDATE = re.compile(r'^\s*(?:[A-Za-z]+\s+)?(\d{1,2})(?:st|nd|rd|th)?\s*(?:' + MONTH_RX + r')?,?\s*(\d{4})?\s*$')


def parse_wlabel(label: str):
    """'Monday 7th September' → (7, 9, None); 'Monday 15th 2023' → (15, None, 2023); 'Mondady 22nd December' → (22, 12, None)."""
    m = RE_WDATE.match(label)
    if not m:
        return None
    return int(m.group(1)), (MONTHS[m.group(2).lower()] if m.group(2) else None), (int(m.group(3)) if m.group(3) else None)


def asof_index(asof: list[dict]) -> dict:
    idx = {}
    for a in asof:
        p = parse_wlabel(a['date'])
        if p and p[1] and p[2]:
            idx[(p[0], p[1])] = p[2]
    return idx


def table_dates(rows: list[list[str]], idx: dict, page_year: int | None) -> list[tuple[str | None, str]]:
    """Ngày cho từng dòng bảng tuần. Tháng thiếu → lấy tháng chung của bảng; năm lấy từ dòng 'as of ..., YYYY' cùng trang,
    rồi tới năm của trang. Trả (ngày ISO hoặc None, cách xác định)."""
    P = [parse_wlabel(r[0]) for r in rows]
    months = [p[1] for p in P if p and p[1]]
    tmon = max(set(months), key=months.count) if months else None
    years = [p[2] for p in P if p and p[2]] + [idx[(p[0], p[1])] for p in P if p and p[1] and (p[0], p[1]) in idx]
    tyear = max(set(years), key=years.count) if years else page_year
    out = []
    for p in P:
        if not p:
            out.append((None, 'unparsed'))
            continue
        d, mon, y = p
        how = 'label+asof' if mon and (d, mon) in idx else 'label'
        if mon is None:
            mon, how = tmon, 'month_inferred_from_table'
        if y is None:
            y = idx.get((d, mon)) or tyear
        try:
            out.append((date(y, mon, d).isoformat() if y and mon else None, how))
        except ValueError:
            out.append((None, 'invalid'))
    return out


def parse_weekly(raw: dict) -> tuple[list[dict], list[dict]]:
    out, review = [], []
    url, ret = raw['url'], raw['retrieved_at']
    ym_ = re.search(r'(\d{4})$', raw['slug'])
    W = raw['weekly']
    idx = asof_index(W['asof'])
    page_year = int(ym_.group(1)) if ym_ else (max(idx.values()) if idx else None)
    for tb in W['tables']:
        if not tb or len(tb[0]) < 3 or 'Jackup' not in tb[0][1] or 'Floating' not in tb[0][2]:
            review.append({'url': url, 'issue': 'bảng weekly khác cấu trúc', 'header': tb[0] if tb else None})
            continue
        rows = [r for r in tb[1:] if len(r) >= 3]
        dates = table_dates(rows, idx, page_year)
        # các tuần trong một bảng phải cách nhau đúng 7 ngày
        ds = [date.fromisoformat(d) for d, _ in dates if d]
        ds = [x for x in ds if x.weekday() == 0]
        step_ok = all((b - a).days == 7 for a, b in zip(ds, ds[1:]))
        if not step_ok:
            review.append({'url': url, 'issue': 'các tuần trong bảng không cách nhau 7 ngày', 'rows': [r[0] for r in rows]})
        for row, (d, how) in zip(rows, dates):
            if not d:
                review.append({'url': url, 'issue': 'không đọc được ngày tuần', 'row': row})
                continue
            if row[0].lower().startswith('mon') and date.fromisoformat(d).weekday() != 0:
                # nhãn ghi thứ Hai nhưng ngày không phải thứ Hai → lỗi đánh máy của nguồn; không đoán ngày, không đưa vào chuỗi
                review.append({'url': url, 'issue': f'nhãn "{row[0]}" không phải thứ Hai ({d}); bỏ qua, cần đối chiếu nguồn', 'row': row})
                continue
            flag = 'VERIFIED' if how in ('label+asof', 'label') and step_ok else 'NEEDS_REVIEW'
            if how == 'month_inferred_from_table':
                review.append({'url': url, 'issue': f'nhãn tuần thiếu tháng, suy ra {d} từ các tuần cùng bảng', 'row': row})
            for col, rt, orig in ((1, 'JACKUP', tb[0][1]), (2, 'FLOATER', tb[0][2])):
                try:
                    v = int(row[col].replace(',', ''))
                except ValueError:
                    review.append({'url': url, 'issue': 'giá trị không phải số', 'row': row})
                    continue
                out.append(obs(period_date=d, period_start=d, period_end=d, publication_date=None, frequency='WEEKLY', region='Global', country=None, rig_type=rt,
                               metric='rig_count', original_metric_name=orig, value=v, unit='rigs', source_provider=PROVIDER, source_url=url, source_title=WEEKLY_TITLE,
                               source_excerpt=f'{row[0]}: {orig} {v}', data_status='REPORTED', retrieved_at=ret, quality_flag=flag,
                               source_definition=('Số giàn Westwood đếm theo tuần "as of" thứ Hai; lời bình gọi là giàn "working"/"active" nhưng không có định nghĩa công khai, không mặc định tất cả đang khoan.'
                                                  + (' Floating = drillships + semisubmersibles gộp (Westwood: "the floating rig segment (drillships and semisubmersibles)"); không tách được từng loại.' if rt == 'FLOATER' else ''))))
    return out, review


def parse() -> tuple[list[dict], list[dict]]:
    allobs, review = [], []
    for p in sorted(OUT_M.glob('*.json')):
        o, r = parse_monthly(read_json(p))
        allobs += o
        review += r
    for p in sorted(OUT_W.glob('*.json')):
        o, r = parse_weekly(read_json(p))
        allobs += o
        review += r
    return allobs, review


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--offline', action='store_true', help='không tải, chỉ parse raw có sẵn')
    ap.add_argument('--dump', action='store_true', help='in các ghi chú cần rà soát')
    a = ap.parse_args()
    setup_logging()
    if not a.offline:
        st = collect()
        bad = [k for k, v in st.items() if not v.get('ok')]
        log.info('Westwood: %d trang, %d lỗi %s', len(st), len(bad), bad or '')
    o, r = parse()
    log.info('Westwood parse: %d observations, %d ghi chú rà soát', len(o), len(r))
    if a.dump:
        import json
        print(json.dumps(r, ensure_ascii=False, indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main())
