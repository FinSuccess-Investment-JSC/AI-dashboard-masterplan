"""Backtest sự kiện chu kỳ ngành Điện (SPEC_POWER_BACKTEST.md mục 2).

Đầu vào: data/power-cycle.js (events A/B, ngày biết tín hiệu) và data/power-cycle-research.js
(giá rổ hằng ngày p/l, VN-Index). Đầu ra: data/power-backtest-evt.json/.js (window.POWER_BT_EVT).
Point-in-time: mọi giá trị tại mốc t chỉ dùng dữ liệu có ngày <= t; vào lệnh tại phiên đầu tiên SAU ngày biết.
"""
import json
import math
import sys
from bisect import bisect_left, bisect_right
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REL = list(range(-13, 53))
VIEWS = ['all', 'hydro', 'coal', 'gas', 're']
HORIZONS = {'1': 1, '3': 3, '6': 6, '12': 12}
MIN_N = 5
HOLD_WEEKS = 52


def load_js(path):
    s = Path(path).read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))


def d2(s):
    return date.fromisoformat(s)


def add_days(s, n):
    return (d2(s) + timedelta(days=n)).isoformat()


def add_months(s, m):
    d = d2(s)
    y, mo = divmod(d.month - 1 + m, 12)
    y += d.year
    mo += 1
    for day in (d.day, 30, 29, 28):
        try:
            return date(y, mo, day).isoformat()
        except ValueError:
            continue


def rnd(x, n=4):
    return None if x is None else round(x, n)


def idx_le(dates, d):
    """Chỉ số phiên cuối cùng có ngày <= d (-1 nếu chưa có)."""
    return bisect_right(dates, d) - 1


def entry_index(dates, known):
    """Phiên khả thi kế tiếp: phiên đầu tiên có ngày > ngày biết tín hiệu."""
    i = bisect_right(dates, known)
    return i if i < len(dates) else None


def ratio(num, den):
    if num is None or den is None or den == 0:
        return None
    return num / den


def cum_path(dates, ser, entry_i, weeks, bench=None, until=None):
    """Lợi suất tích lũy theo tuần quanh phiên vào lệnh, chuẩn hóa 0 tại T0.
    bench != None: lợi suất vượt = (1+r)/(1+b)-1. Mốc sau ngày cuối dữ liệu (hoặc sau `until`) = None."""
    last = dates[-1] if until is None else min(until, dates[-1])
    t0 = dates[entry_i]
    b0 = ser[entry_i]
    m0 = bench[entry_i] if bench is not None else None
    out = []
    for k in weeks:
        tgt = add_days(t0, 7 * k)
        if tgt > last:
            out.append(None)
            continue
        i = idx_le(dates, tgt)
        if i < 0 or b0 is None or ser[i] is None:
            out.append(None)
            continue
        r = ser[i] / b0 - 1
        if bench is not None:
            if m0 is None or bench[i] is None:
                out.append(None)
                continue
            r = (1 + r) / (bench[i] / m0) - 1
        out.append(r)
    return out


def percentile(vals, q):
    v = sorted(vals)
    if not v:
        return None
    if len(v) == 1:
        return v[0]
    pos = (len(v) - 1) * q
    lo, hi = math.floor(pos), math.ceil(pos)
    return v[lo] + (v[hi] - v[lo]) * (pos - lo)


def summarize(paths, nweeks):
    """Median/P25/P75 theo từng mốc tuần trên các đường có giá trị (cnt = số đường có giá trị)."""
    med, p25, p75, cnt = [], [], [], []
    for j in range(nweeks):
        col = [p[j] for p in paths if p[j] is not None]
        cnt.append(len(col))
        med.append(rnd(percentile(col, .5)))
        p25.append(rnd(percentile(col, .25)))
        p75.append(rnd(percentile(col, .75)))
    return med, p25, p75, cnt


def wilson(k, n, z=1.96):
    if n == 0:
        return None, None
    p = k / n
    den = 1 + z * z / n
    c = (p + z * z / (2 * n)) / den
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return max(0.0, c - h), min(1.0, c + h)


def study_block(items):
    """items: [(id, path)] -> {n, median, p25, p75, cnt, paths}."""
    paths = [p for _, p in items]
    med, p25, p75, cnt = summarize(paths, len(REL))
    return {'n': len(items), 'median': med, 'p25': p25, 'p75': p75, 'cnt': cnt,
            'paths': [{'id': i, 'path': [rnd(x) for x in p]} for i, p in items]}


def build_events(view_events, dates):
    out = []
    last = dates[-1]
    for e in view_events:
        a = e['A']['date']
        ia = entry_index(dates, a)
        b = e['B'].get('date') if isinstance(e.get('B'), dict) else None
        ib = entry_index(dates, b) if b else None
        ent_a = dates[ia] if ia is not None else None
        out.append({
            'id': f"{e['signal_period']}-{e['type']}", 'type': e['type'], 'A': a, 'entry_A': ent_a,
            'B': b, 'entry_B': dates[ib] if ib is not None else None,
            'B_status': (e['B'] or {}).get('status'), 'b_date_basis': 'createdDate VNDirect, xấp xỉ',
            'B_before_A': bool(b and b <= a),
            'complete_weeks': min(HOLD_WEEKS, (d2(last) - d2(ent_a)).days // 7) if ent_a else 0})
    return out


def event_study(events, dates, p, l, vn, t=None):
    res = {}
    bases = {'abs': (p, None), 'excess': (p, vn), 'excess_liq': (l, vn)}
    if t is not None:
        bases['excess_tr'] = (t, vn)   # total return rổ vs VN-Index price: benchmark_mismatch
    for basis, (ser, bench) in bases.items():
        res[basis] = {}
        for dkey, typ in (('up', 'upturn'), ('down', 'downturn')):
            res[basis][dkey] = {}
            for sig, ek in (('A', 'entry_A'), ('B', 'entry_B')):
                items = []
                for ev in events:
                    if ev['type'] != typ or not ev[ek]:
                        continue
                    ei = bisect_left(dates, ev[ek])
                    items.append((ev['id'], cum_path(dates, ser, ei, REL, bench)))
                res[basis][dkey][sig] = study_block(items)
    return res


def paired_split(events):
    """Chỉ nâng (long-only) có đủ A và B và B công bố SAU A mới là cặp; còn lại ghi rõ lý do, không loại âm thầm."""
    paired, unconfirmed, b_not_after = [], [], []
    for ev in events:
        if ev['type'] != 'upturn':
            continue
        if not ev['B'] or not ev['entry_B']:
            unconfirmed.append(ev['id'])
        elif ev['entry_B'] <= ev['entry_A']:
            b_not_after.append(ev['id'])
            unconfirmed.append(ev['id'])   # cờ B_before_A, không loại âm thầm
        else:
            paired.append(ev['id'])
    return paired, unconfirmed, b_not_after


def same_hold_end(events, paired, dates, p, vn):
    wk = list(range(0, HOLD_WEEKS + 1))
    byid = {e['id']: e for e in events}
    hold = {'A': [], 'B': []}
    send = {'A': [], 'B': []}
    for pid in paired:
        ev = byid[pid]
        ia, ib = bisect_left(dates, ev['entry_A']), bisect_left(dates, ev['entry_B'])
        hold['A'].append((pid, cum_path(dates, p, ia, wk, vn)))
        hold['B'].append((pid, cum_path(dates, p, ib, wk, vn)))
        # same_end: cùng mốc kết thúc = entry_A + 52 tuần; B giữ tiền mặt (0%) đến entry_B rồi mới mua.
        a_path, b_path = [], []
        end = add_days(ev['entry_A'], 7 * HOLD_WEEKS)
        ok = end <= dates[-1]
        for k in wk:
            tgt = add_days(ev['entry_A'], 7 * k)
            if not ok or tgt > dates[-1]:
                a_path.append(None)
                b_path.append(None)
                continue
            i = idx_le(dates, tgt)
            bench = vn[i] / vn[ia] if vn[i] is not None and vn[ia] else None
            va = p[i] / p[ia] if p[i] is not None and p[ia] else None
            vb = 1.0 if i < ib else (p[i] / p[ib] if p[i] is not None and p[ib] else None)
            a_path.append(None if va is None or bench is None else va / bench - 1)
            b_path.append(None if vb is None or bench is None else vb / bench - 1)
        send['A'].append((pid, a_path))
        send['B'].append((pid, b_path))

    def blk(items):
        paths = [x for _, x in items]
        med, p25, p75, cnt = summarize(paths, len(wk))
        return {'n': len(items), 'weeks': wk, 'median': med, 'p25': p25, 'p75': p75, 'cnt': cnt}
    return ({'basis': 'excess vs VN-Index (price), trục tuần từ entry của chính mốc đó', 'A': blk(hold['A']), 'B': blk(hold['B'])},
            {'basis': 'giá trị rổ / giá trị VN-Index nắm từ entry_A, trừ 1; B tiền mặt 0% đến entry_B; kết thúc entry_A+52 tuần',
             'A': blk(send['A']), 'B': blk(send['B'])})


def winrate(events, paired, dates, p, vn, min_n=MIN_N):
    byid = {e['id']: e for e in events}
    res = {}
    for hk, months in HORIZONS.items():
        rows = []   # (end_B, id, early_win, confirm_win)
        incomplete = []
        for pid in paired:
            ev = byid[pid]
            ea, eb = add_months(ev['entry_A'], months), add_months(ev['entry_B'], months)
            if max(ea, eb) > dates[-1]:
                incomplete.append(pid)
                continue
            ex = []
            for ent, end in ((ev['entry_A'], ea), (ev['entry_B'], eb)):
                i0, i1 = bisect_left(dates, ent), idx_le(dates, end)
                if None in (p[i0], p[i1], vn[i0], vn[i1]):
                    ex.append(None)
                else:
                    ex.append((p[i1] / p[i0]) / (vn[i1] / vn[i0]) - 1)
            if None in ex:
                incomplete.append(pid)
                continue
            rows.append((max(ea, eb), pid, ex[0] > 0, ex[1] > 0, ex[0], ex[1]))
        rows.sort()
        out = {'dates': [], 'ids': []}
        out['early'] = {k: [] for k in ('p', 'k', 'n', 'lo', 'hi')}
        out['confirm'] = {k: [] for k in ('p', 'k', 'n', 'lo', 'hi')}
        for j in range(len(rows)):
            n = j + 1
            out['dates'].append(rows[j][0])
            out['ids'].append(rows[j][1])
            for name, col in (('early', 2), ('confirm', 3)):
                k = sum(r[col] for r in rows[:n])
                lo, hi = wilson(k, n)
                ok = n >= min_n
                o = out[name]
                o['k'].append(k)
                o['n'].append(n)
                o['p'].append(rnd(k / n) if ok else None)
                o['lo'].append(rnd(lo) if ok else None)
                o['hi'].append(rnd(hi) if ok else None)
                # mẫu không chồng lấn: chọn tham lam theo thứ tự entry, cách nhau >= kỳ nắm
                ek = 'entry_A' if name == 'early' else 'entry_B'
                sel, lastend = [], None
                for r in sorted(rows[:n], key=lambda r: byid[r[1]][ek]):
                    st = byid[r[1]][ek]
                    if lastend is None or st >= lastend:
                        sel.append(r[col]); lastend = add_months(st, months)
                ne, ke = len(sel), sum(sel)
                elo, ehi = wilson(ke, ne)
                o.setdefault('n_eff', []).append(ne)
                o.setdefault('lo_eff', []).append(rnd(elo) if ne >= min_n else None)
                o.setdefault('hi_eff', []).append(rnd(ehi) if ne >= min_n else None)
        # chồng lấn: cửa sổ nắm [entry, entry+h tháng] của các sự kiện cùng loại giao nhau
        ov = {}
        for name, ek in (('early', 'entry_A'), ('confirm', 'entry_B')):
            wins = [(byid[r][ek], add_months(byid[r][ek], months), r) for r in paired]
            cnt = sum(1 for i, w in enumerate(wins) if any(j != i and w[0] < x[1] and x[0] < w[1] for j, x in enumerate(wins)))
            ov[name] = cnt
        out['overlaps'] = {'events_overlapping': ov, 'of': len(paired),
                           'note': 'Số sự kiện có cửa sổ nắm giữ chồng lấn sự kiện khác: các quan sát không độc lập, win rate chỉ mang tính mô tả.'}
        out['incomplete'] = {'n': len(incomplete), 'ids': incomplete,
                             'note': 'Chưa đủ kỳ nắm giữ tính đến ngày dữ liệu cuối; không điền 0, không vào win rate.'}
        out['n_eff_note'] = 'n_eff/lo_eff/hi_eff: Wilson 95% trên mẫu không chồng lấn (greedy theo entry, cách nhau >= kỳ nắm); lo/hi theo n gộp chưa hiệu chỉnh chồng lấn nên có thể quá hẹp.'
        out['complete_n'] = len(rows)
        out['min_n'] = min_n
        res[hk] = out
    return res


def weekly_dates(dates, start):
    last = {}
    for d in dates:
        if d >= start:
            y, w, _ = d2(d).isocalendar()
            last[(y, w)] = d
    return sorted(last.values())


def subsector(dates, daily, vn):
    keys = ['hydro', 'coal', 'gas', 're', 'all']
    first = {k: next((i for i, v in enumerate(daily[k]['p']) if v is not None), None) for k in keys}
    starts = [dates[first[k]] for k in keys if first[k] is not None]
    wk = weekly_dates(dates, min(starts))
    out = {'dates': wk, 'basis': 'price (p) vs VN-Index price; (1+rổ)/(1+VN-Index)-1, mỗi nhóm chuẩn hóa 0 tại phiên đầu tiên có giá của nhóm đó'}
    unavailable = {}
    for k in keys:
        if first[k] is None:
            out[k] = [None] * len(wk)
            unavailable[k] = 'Không có chuỗi giá'
            continue
        i0 = first[k]
        s0, m0 = daily[k]['p'][i0], vn[i0]
        ser = []
        for d in wk:
            i = idx_le(dates, d)
            v = daily[k]['p'][i] if i >= 0 else None
            ser.append(rnd((v / s0) / (vn[i] / m0) - 1) if (i >= i0 and v is not None and vn[i] is not None) else None)
        out[k] = ser
    return out, unavailable


def build():
    cyc = load_js(ROOT / 'data' / 'power-cycle.js')
    rs = load_js(ROOT / 'data' / 'power-cycle-research.js')
    dates, vn = rs['daily_dates'], rs['daily_vnindex']
    views, notes, own = {}, [], {}
    daily = {k: rs['views'][k]['daily'] for k in VIEWS}
    for key in VIEWS:
        cv = cyc['views'][key]
        evs = build_events(cv['events'], dates)
        v = {'label': cv.get('label', key), 'events': evs, 'unavailable': {}}
        own[key] = len(evs) >= MIN_N and sum(1 for e in evs if e['B']) >= MIN_N
        if not evs:
            v['unavailable']['events'] = 'Không có sự kiện A trong dữ liệu chu kỳ của nhóm này.'
            v['event_study'] = None
            v['early_vs_confirm'] = None
            v['winrate'] = None
        else:
            p, l = daily[key]['p'], daily[key]['l']
            v['event_study'] = event_study(evs, dates, p, l, vn, daily[key].get('t'))
            v['basis_labels'] = {'abs': 'price', 'excess': 'price vs VN-Index price', 'excess_liq': 'price (rổ thanh khoản) vs VN-Index price',
                                 'excess_tr': 'total return rổ vs VN-Index price', 'benchmark_mismatch': {'excess_tr': True}}
            paired, unconf, bna = paired_split(evs)
            sh, se = same_hold_end(evs, paired, dates, p, vn)
            v['early_vs_confirm'] = {'paired_ids': paired, 'unconfirmed_ids': unconf, 'b_not_after_a_ids': bna, 'b_date_basis': 'createdDate VNDirect, xấp xỉ',
                                     'scope': 'chỉ sự kiện upturn (long-only, không short)', 'same_hold': sh, 'same_end': se}
            v['winrate'] = winrate(evs, paired, dates, p, vn)
            if len(paired) < MIN_N:
                v['unavailable']['winrate'] = f'Chỉ {len(paired)} cặp A+B (< min_n={MIN_N}); win rate để null.'
        views[key] = v
    sub, un = subsector(dates, daily, vn)
    views['all']['subsector'] = {'cum_excess': sub}
    if un:
        views['all']['unavailable'].update({'subsector.' + k: x for k, x in un.items()})
    notes += [
        'Entry = phiên đầu tiên có ngày > ngày biết tín hiệu (A: signal_known; B: ngày công bố BCTC). Trục rel_weeks: 7*k ngày lịch quanh entry, lấy phiên cuối cùng <= mốc; chuẩn hóa 0 tại T0; phần < 0 chỉ để quan sát.',
        'abs = giá rổ EW (price, p); excess = (1+rổ)/(1+VN-Index)-1 (price vs price); excess_liq = rổ trọng số thanh khoản (l) so với VN-Index. Rổ theo danh sách mã hiện tại (thiên lệch sống sót). Không dùng total return để so với VN-Index.',
        'early_vs_confirm/winrate chỉ xét upturn (không short, tiền mặt 0%). Win = lợi suất vượt VN-Index > 0 trong kỳ nắm 1/3/6/12 tháng; chuỗi winrate tính expanding theo ngày kết thúc kỳ nắm (dates = ngày đủ kỳ của cặp, tức thời điểm kết quả được biết), Wilson 95%, null khi n < min_n.',
        'same_end: hai chiến lược cùng kết thúc entry_A + 52 tuần; B giữ tiền mặt 0% đến entry_B; so với VN-Index nắm từ entry_A.',
    ]
    notes.append('Survivorship: rổ theo danh sách mã hiện tại, 11 mã đã hủy niêm yết không có trong rổ; kết quả có thiên lệch sống sót.')
    notes.append('Ngày B = createdDate VNDirect (ngày nạp, xấp xỉ ngày công bố); sự kiện có B <= A gắn B_before_A và nằm trong unconfirmed_ids. Sự kiện trước 2020 có B ngoài phạm vi BCTC cũng là unconfirmed.')
    notes.append('excess_tr: total return rổ so VN-Index price, gắn benchmark_mismatch (không cùng cơ sở); chỉ để tham khảo.')
    # lỗi/điểm bất thường ở logic cũ
    for key in VIEWS:
        for e in views[key]['events']:
            if e['B'] and e['B'] < e['A']:
                notes.append(f"Logic cũ: {key} {e['id']} có ngày công bố B ({e['B']}) TRƯỚC ngày biết A ({e['A']}); B không phải xác nhận trễ, loại khỏi cặp (b_not_after_a_ids), vẫn nằm trong event study B.")
    hy = views['hydro']['events']
    bs = {}
    for e in hy:
        if e['B']:
            bs.setdefault(e['B'], []).append(e['id'])
    for b, ids in bs.items():
        if len(ids) > 1:
            notes.append(f"Logic cũ: hydro các sự kiện {ids} dùng chung một mốc B ({b}); B bị đếm lặp trong event study.")
    return {'schema': 'power-bt-evt/1', 'asof': rs['asof'], 'data_end': dates[-1], 'rel_weeks': REL, 'views': views,
            'signal_scope': {'note': 'tín hiệu hệ thống chung (view all); tín hiệu riêng nhóm chỉ khi có đủ lịch sử + ngày công bố (>= min_n sự kiện, >= min_n có B)',
                             'own_signal_available': own},
            'min_n': MIN_N, 'notes': notes}


def main():
    out = build()
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'data' / 'power-backtest-evt.json').write_text(txt, encoding='utf-8')
    (ROOT / 'data' / 'power-backtest-evt.js').write_text('window.POWER_BT_EVT=' + txt + ';\n', encoding='utf-8')
    for k, v in out['views'].items():
        evs = v['events']
        ec = v['early_vs_confirm'] or {}
        print(k, 'up', sum(e['type'] == 'upturn' for e in evs), 'down', sum(e['type'] == 'downturn' for e in evs),
              'paired', len(ec.get('paired_ids', [])), 'unconf', ec.get('unconfirmed_ids'), 'b<=a', ec.get('b_not_after_a_ids'),
              'unavail', list(v['unavailable']))
    w = out['views']['all']['winrate']
    if w:
        for h in ('3', '6'):
            e, c = w[h]['early'], w[h]['confirm']
            print('winrate all', h, 'complete', w[h]['complete_n'], 'early n/p', e['n'][-1:] , e['p'][-1:], 'confirm n/p', c['n'][-1:], c['p'][-1:], 'incomplete', w[h]['incomplete']['ids'])
    print(out['signal_scope']['own_signal_available'])
    for n in out['notes'][4:]:
        print('NOTE', n)


if __name__ == '__main__':
    sys.exit(main())
