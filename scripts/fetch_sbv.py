#!/usr/bin/env python3
"""State Bank of Vietnam (NHNN) monthly statistics and the daily central USD/VND rate, from sbv.gov.vn's public
Liferay APIs (the same JSON the statistics pages load).

  * Credit by sector (dư nợ tín dụng đối với nền kinh tế): /o/article/v1.0/articles?...contentStructureId=10034332
  * Money supply and deposits (tổng phương tiện thanh toán, tiền gửi TCKT, dân cư): contentStructureId=10038520
  * Central rate (tỷ giá trung tâm): /o/headless-delivery/v1.0/content-structures/137473/structured-contents
The SBV firewall rejects default curl user agents and blocks bursts, so every request uses a browser UA and waits
12 s. Statistics articles exist from 01/2025 (balances in tỷ đồng). NHNN changed its money-supply method from
10/2025; growth across that break is not comparable. Central rate is kept as the monthly average since 2023.

    python3 scripts/fetch_sbv.py                     # writes data/raw/public/sbv-monthly.json
    python3 scripts/fetch_sbv.py --fx-only --fx-full # đọc lại toàn bộ tỷ giá trung tâm (sửa số đã lưu sai ngày)
    python3 scripts/fetch_sbv.py --offline           # không gọi mạng, chỉ tính lại từ số đã lưu + file đối chiếu
"""
import datetime as dt, json, re, subprocess, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/sbv-monthly.json'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
ART = 'https://sbv.gov.vn/o/article/v1.0/articles?scopeKey=20117&contentStructureId={sid}&pageSize=200'
FX = 'https://sbv.gov.vn/o/headless-delivery/v1.0/content-structures/137473/structured-contents'
PAGES = {'refi': 'https://sbv.gov.vn/vi/l%C3%A3i-su%E1%BA%A5t1', 'credit': 'https://sbv.gov.vn/vi/du-no-tin-dung-doi-voi-nen-kt-dttktt', 'money': 'https://sbv.gov.vn/vi/tong-phuong-tien-thanh-toan',
         'fx': 'https://sbv.gov.vn/vi/t%E1%BB%B7-gi%C3%A1-trung-t%C3%A2m'}
CREDIT = {'credit_total': 'soDuTongCong', 'credit_construction': 'soDuXayDung', 'credit_industry': 'soDuCongNghiep'}
MONEY = {'m2': 'soDuTongPhuongTienThanhToan', 'deposits_firms': 'soDuTienGuiCuaCacTCKT', 'household_deposits': 'soDuTienGuiCuaDanCu'}


def get(url, params=None, tries=3):
    args = ['curl', '-sfL', '-m', '90', '-A', UA, '-G', url]
    for k, v in (params or {}).items():
        args += ['--data-urlencode', f'{k}={v}']
    for i in range(tries):
        time.sleep(12 if i == 0 else 60 * i)  # the firewall blocks bursts; back off longer after a rejection
        try:
            return json.loads(subprocess.run(args, check=True, capture_output=True, text=True).stdout)
        except subprocess.CalledProcessError:
            if i == tries - 1:
                raise


def vnum(t):
    t = (t or '').strip()
    return float(t.replace('.', '').replace(',', '.')) if re.match(r'^[\d.]+(,\d+)?$', t) else None


CONFLICTS = []


def pick_month_values(cands, label):
    """Chọn một số cho mỗi tháng khi NHNN đăng nhiều bản bài cùng tháng (02/12/2026).
    Vd. tín dụng 09/2025: một bản ghi tổng dư nợ 17.780.780,45 tỷ, hai bản khác ghi nhầm 7.623.871,93 tỷ (các cột ngành giống hệt);
    bản cũ lấy bản đọc sau cùng nên YoY 09/2026 thành +172,4%.
    - Nhiều bản khác nhau: lấy bản gần nhất (theo tỷ lệ) với trung vị các tháng kề có một số thống nhất; ghi lại xung đột.
    - Một bản nhưng lệch quá 35% so với cả tháng trước lẫn tháng sau: để trống (không đưa số nghi sai vào chuỗi), ghi lại.
    Không nội suy, không tự sửa số."""
    import math, statistics
    ks = sorted(cands)
    # Bản chỉ khác nhau do làm tròn hoặc đính chính nhỏ (lệch < 1%) là một số: giữ cách chọn cũ (bản có phần lẻ đọc sau cùng).
    same = lambda vs: max(vs) / min(vs) < 1.01
    prec = lambda vs: ([x for x in vs if x != round(x)] or vs)[-1]
    agreed = {k: prec(v) for k, v in cands.items() if same(v)}
    def ref(k):
        i = ks.index(k)
        nb = [agreed[x] for x in ks[max(0, i - 2):i] + ks[i + 1:i + 3] if x in agreed]
        return statistics.median(nb) if nb else None
    out = {}
    for k in ks:
        vs = cands[k]
        r = ref(k)
        if not same(vs):
            if r is None:
                CONFLICTS.append({'series': label, 'month': k, 'values': sorted(set(vs)), 'chosen': None, 'rule': 'không có tháng kề để đối chiếu: để trống'})
                continue
            best = min(vs, key=lambda x: (round(abs(math.log(x / r)), 2), x == round(x)))
            CONFLICTS.append({'series': label, 'month': k, 'values': sorted(set(vs)), 'chosen': best, 'rule': 'nhiều bản khác nhau: chọn bản gần trung vị tháng kề'})
            out[k] = best
            continue
        v = agreed[k]
        i = ks.index(k)
        prev = agreed.get(ks[i - 1]) if i else None
        nxt = agreed.get(ks[i + 1]) if i + 1 < len(ks) else None
        far = [abs(math.log(v / x)) > math.log(1.35) for x in (prev, nxt) if x]
        if far and all(far):
            CONFLICTS.append({'series': label, 'month': k, 'values': [v], 'chosen': None, 'rule': 'lệch quá 35% so với cả hai tháng kề: để trống'})
            continue
        out[k] = v
    return out


def articles(sid, fields):
    cands = {k: {} for k in fields}
    for a in get(ART.format(sid=sid))['articles']:
        f = a.get('fields', {})
        m = re.search(r'Tháng\s*(\d{1,2})\s*năm\s*(\d{4})', f.get('title', ''), re.I)
        dd = next((v for k, v in f.items() if k.startswith('Date') and re.match(r'\d{4}-\d\d-\d\d', v or '')), '')
        if m:
            key = f'{m.group(2)}-{int(m.group(1)):02d}'
        elif re.match(r'Tháng\s*\d', f.get('title', ''), re.I) and dd:
            key = dd[:7]  # title without the year: use the period-end date field
        else:
            continue  # test / junk entries ('dsad')
        for k, name in fields.items():
            v = vnum(f.get(name))
            if v and v > 1000:
                cands[k].setdefault(key, []).append(v)
    return {k: pick_month_values(c, k) for k, c in cands.items()}


BACKFILL = ROOT / 'data/raw/public/sbv-central-rate-backfill.json'


def fx_day(title, f):
    """Ngày hiệu lực của tỷ giá (02/12/2026). Trường NgayBatDau (UTC, 17:00 hôm trước = 00:00 giờ Việt Nam) là ngày thật;
    tiêu đề có lỗi gõ (vd. "29/05/2025" là số ngày 29/07/2025, "17/11/2026" đăng năm 2025) và có cả dạng d/m/yyyy
    ("14/7/2025") mà bản cũ bỏ sót. Chỉ dùng tiêu đề khi thiếu NgayBatDau."""
    nb = f.get('NgayBatDau') or ''
    if re.match(r'\d{4}-\d\d-\d\dT\d\d:\d\d', nb):
        t = dt.datetime.fromisoformat(nb.replace('Z', '+00:00')) + dt.timedelta(hours=7)
        return t.date().isoformat()
    m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})$', (title or '').strip())
    return m and f'{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}'


def apply_backfill(daily):
    """Các tháng API sbv.gov.vn không trả đủ hoặc trả sai ngày (01–07/2025): dùng file số ngày NHNN đối chiếu
    (lấy qua WiData, khớp API ở mọi ngày trùng trừ ngày gán sai). Không nội suy."""
    if not BACKFILL.exists():
        return daily
    bf = json.loads(BACKFILL.read_text(encoding='utf-8'))
    src = {d: float(v) for d, v in (bf.get('daily') or {}).items() if isinstance(v, (int, float))}
    for m in bf.get('months') or []:
        # Tháng có trong file đối chiếu: thay cả tháng. Số đã lưu của các tháng này có ngày gán sai theo tiêu đề cũ
        # (vd. 14/01/2025 lưu 25.135, đúng là 24.346) mà API không đọc lại được hết (tường lửa chặn khi đọc nhiều trang).
        for d in [d for d in daily if d[:7] == m]:
            del daily[d]
        daily.update({d: v for d, v in src.items() if d[:7] == m})
    return daily


def central_rate(old, since='2023-01-01', full=False):
    """Newest first, page by page, until the page reaches dates already stored (or `since`). While stored history
    does not reach back to `since` (an earlier run was cut off), page down to `since` again. A page that still fails
    after retries ends the walk with what was read so far; the next run continues the backfill."""
    # full=True (--fx-full): đọc lại toàn bộ từ `since` và bỏ số ngày đã lưu (đã lưu có ngày gán sai theo tiêu đề cũ).
    daily = {} if full else dict(old)
    complete = daily and min(daily) <= (dt.date.fromisoformat(since) + dt.timedelta(days=10)).isoformat()
    stop = max(daily) if complete else since
    page = 1
    while True:
        try:
            d = get(FX, {'pageSize': 100, 'page': page, 'sort': 'datePublished:desc'})
        except subprocess.CalledProcessError as e:
            print('fx page', page, e)
            if full:  # đọc lại toàn bộ bị đứt giữa chừng: giữ số cũ cho phần chưa đọc tới
                daily = {**{k: v for k, v in old.items() if k < min(daily, default='9999')}, **daily}
            return {k: v for k, v in daily.items() if k >= since}
        dates = []
        for it in d.get('items', []):
            f = {c['name']: c['contentFieldValue'].get('data') for c in it['contentFields']}
            k = fx_day(it.get('title', ''), f)
            if k and f.get('TyGiaSo') and k <= dt.date.today().isoformat():
                daily[k] = float(f['TyGiaSo'])
                dates.append(k)
        if not dates or min(dates) < stop or page >= d.get('lastPage', 1):
            return {k: v for k, v in daily.items() if k >= since}
        page += 1


RATES = 'https://sbv.gov.vn/vi/l%C3%A3i-su%E1%BA%A5t1'


def policy_rates(old):
    """Refinancing rate from the SBV interest-rate page, which shows only the rate in force with its decision.
    Monthly records run from the decision month to now; earlier decisions are not on the page and stay empty.
    The page's "Ngày áp dụng" for decision 1123 (16/06/2023) reads 19/03/2023, before the decision, so the
    decision date is used."""
    import html as H
    for i in range(3):
        time.sleep(12 if i == 0 else 60 * i)
        try:
            page = subprocess.run(['curl', '-sfL', '-m', '90', '-A', UA, RATES], check=True, capture_output=True, text=True).stdout
            break
        except subprocess.CalledProcessError:
            if i == 2:
                raise
    for row in re.findall(r'<tr>(.*?)</tr>', page, re.S):
        c = [H.unescape(re.sub('<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
        if len(c) == 4 and c[0] == 'Lãi suất tái cấp vốn':
            rate = float(c[1].rstrip('%').replace(',', '.'))
            m = re.search(r'ngày (\d\d)/(\d\d)/(\d{4})', c[2])
            if not m or not 0 < rate < 20:
                raise ValueError(f'refi row unreadable: {c}')
            start, out = f'{m.group(3)}-{m.group(2)}', dict(old)
            d = dt.date.fromisoformat(start + '-01')
            while d.isoformat()[:7] <= dt.date.today().isoformat()[:7]:
                out.setdefault(d.isoformat()[:7], rate)  # never rewrite a month already recorded
                d = (d + dt.timedelta(days=32)).replace(day=1)
            out[dt.date.today().isoformat()[:7]] = rate
            return out, {'rate': rate, 'decision': c[2], 'page_effective': c[3]}
    raise ValueError('refi row missing')


def main():
    import sys
    fx_only = '--fx-only' in sys.argv
    offline = '--offline' in sys.argv  # không gọi mạng: tính lại bình quân tháng từ số ngày đã lưu + file đối chiếu
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    S = old.get('series', {})
    for sid, fields in (() if fx_only or offline else ((10034332, CREDIT), (10038520, MONEY))):
        try:
            for k, v in articles(sid, fields).items():
                S.setdefault(k, {}).update(v)
                for c in CONFLICTS:  # tháng để trống: bỏ cả số cũ đã lưu (có thể chính là số sai)
                    if c['series'] == k and c['chosen'] is None:
                        S[k].pop(c['month'], None)
        except Exception as e:
            print('articles', sid, e)
    if S.get('deposits_firms') and S.get('household_deposits'):
        S['deposits_total'] = {m: S['deposits_firms'][m] + S['household_deposits'][m] for m in S['household_deposits'] if m in S['deposits_firms']}
    try:
        if offline:
            raise RuntimeError('offline')
        S['refi_rate'], refi_doc = policy_rates(S.get('refi_rate', {}))
    except Exception as e:
        print('refi', e)
        refi_doc = old.get('refi_decision')
    try:
        if offline:
            raise RuntimeError('offline')
        daily = central_rate(old.get('central_rate_daily', {}), full='--fx-full' in sys.argv)
    except Exception as e:
        print('fx', e)
        daily = old.get('central_rate_daily', {})
    daily = apply_backfill(daily)
    by = {}
    for d, v in daily.items():
        by.setdefault(d[:7], []).append(v)
    S['usdvnd'] = {m: round(sum(v) / len(v), 2) for m, v in by.items()}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({'source': 'Ngân hàng Nhà nước (sbv.gov.vn) · số liệu thống kê', 'pages': PAGES,
                               'series': {k: dict(sorted(v.items())) for k, v in S.items()},
                               'central_rate_daily': dict(sorted(daily.items())), 'refi_decision': refi_doc,
                               'conflicts': CONFLICTS or old.get('conflicts', [])}, ensure_ascii=False, indent=0) + '\n')
    print({k: (len(v), max(v) if v else None) for k, v in S.items()})


if __name__ == '__main__':
    main()
