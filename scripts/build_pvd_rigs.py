#!/usr/bin/env python3
"""PVD Rig Contract & Utilization Tracker (Dầu khí › Thượng nguồn VN › 2.3): kiểm dữ liệu, tính tỷ lệ công suất đã có hợp đồng, ghi data/pvd-rigs.js.

Nguồn chuẩn (nhập tay có trích dẫn, data/pvd-rigs/):
  rig_master.json            danh sách giàn (sở hữu, liên doanh, thuê ngoài), năm đóng, trạng thái, ghi chú rà soát
  rig_contracts.json         một dòng một hợp đồng / giai đoạn: khách hàng, nước, ngày (trung tâm + khoảng chưa chắc), trạng thái, nguồn, trang
  rig_events.json            sự kiện: mua giàn, tái khởi động, nâng cấp, khoảng trống lịch trình, ký hợp đồng
  rig_market_metrics.json    giá thuê và hiệu suất thị trường (PSI số hóa từ biểu đồ vector PDF; S&P qua PSI)
  pvd_operating_metrics.json chỉ tiêu vận hành PVD theo kỳ (hiệu suất sử dụng giàn, số giàn thuê, giá thuê bình quân)
  sources.json               nguồn, ngày công bố, trang
  history.json               lịch sử thay đổi hợp đồng giữa các lần build (không ghi đè)

Tỷ lệ công suất (contract coverage) tính ngày-giàn, mỗi giàn mỗi ngày một trạng thái theo thứ tự: hợp đồng chắc chắn > bảo dưỡng/tái khởi động
  > không có việc đã xác nhận > quyền chọn/kỳ vọng > chưa xác định.
  Contracted rig-days = ngày thuộc hợp đồng đã xác nhận (firm, firm_extension); quyền chọn và kỳ vọng KHÔNG tính.
  Total rig-days      = ngày giàn thuộc phạm vi phân tích (giàn chưa vận hành thương mại như PVD X trước 2027-04-01 bị loại).
  Contract coverage   = Contracted / Total (chuẩn hóa 08/12/2026 theo prompt 1.7: mẫu số là tổng ngày giàn, không trừ bảo dưỡng);
                        bản cũ Contracted / (Total − bảo dưỡng) giữ ở coverage_ex_maint để đối chiếu.
  Khoảng low–high lấy từ độ chính xác ngày của nguồn (tháng, quý, năm). Giàn thuê ngoài chỉ có trong cửa sổ lịch PSI.
  Ngày "chưa xác định" là chưa có thông tin, không phải ngày chắc chắn không có việc. Kỳ đã qua là lịch theo hợp đồng, không phải utilization thực tế.
Không có dữ liệu thì để trống, không suy giá thuê từ doanh thu.

    python3 scripts/build_pvd_rigs.py [--check]
"""
import argparse
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / 'data/pvd-rigs'
OUT_JS = ROOT / 'data/pvd-rigs.js'
OUT_JSON = ROOT / 'data/pvd-rigs.json'
AXIS_START, AXIS_END = dt.date(2025, 1, 1), dt.date(2030, 12, 31)
COV_START = dt.date(2026, 1, 1)
STATUS = {'firm', 'firm_extension', 'option', 'expected', 'maintenance', 'idle_confirmed', 'unconfirmed_conflict'}
TIER = {'firm': 'firm', 'firm_extension': 'firm', 'maintenance': 'maint', 'option': 'opt', 'expected': 'opt', 'unconfirmed_conflict': 'opt', 'idle_confirmed': 'idle'}
GROUP_OF = {'owned_ju': 'owned_ju', 'owned_tad': 'owned_tad', 'hired_psi': 'hired'}
# Cửa sổ đội giàn khả dụng ngoài quy tắc chung: PVD X chỉ vận hành thương mại từ Q2/2027; giàn đối tác PSI chỉ có trong cửa sổ lịch PSI (giàn #3 từ 06/2026)
FLEET_WINDOW = {'PVD-X': (dt.date(2027, 4, 1), AXIS_END), 'PARTNER-1': (COV_START, dt.date(2027, 12, 31)), 'PARTNER-2': (COV_START, dt.date(2027, 12, 31)),
                'PARTNER-3': (dt.date(2026, 6, 1), dt.date(2027, 12, 31))}


def load(name):
    return json.loads((D / name).read_text(encoding='utf-8'))


def day(s):
    return dt.date.fromisoformat(s) if s else None


def validate(master, contracts, events, market, ops, sources):
    errs = []
    ids = {r['rig_id'] for r in master}
    for r in master:
        for k in ('rig_id', 'rig_name', 'rig_type', 'ownership_type', 'group', 'operating_status', 'source_url', 'as_of_date'):
            if not r.get(k):
                errs.append(f'rig_master {r.get("rig_id")}: thiếu {k}')
    seen = set()
    for c in contracts:
        cid = c['contract_id']
        if cid in seen:
            errs.append(f'trùng contract_id {cid}')
        seen.add(cid)
        if c['rig_id'] not in ids:
            errs.append(f'{cid}: rig_id lạ {c["rig_id"]}')
        if c['contract_status'] not in STATUS:
            errs.append(f'{cid}: contract_status lạ {c["contract_status"]}')
        if c['source_id'] not in sources:
            errs.append(f'{cid}: nguồn lạ {c["source_id"]}')
        if not c.get('publication_date') or not c.get('data_status'):
            errs.append(f'{cid}: thiếu publication_date/data_status')
        if c.get('day_rate_usd') is not None and not c.get('source_url'):
            errs.append(f'{cid}: có giá thuê nhưng không có nguồn')
        s, e = day(c['start_date']), day(c['end_date'])
        if s and e and e < s:
            errs.append(f'{cid}: kết thúc trước bắt đầu')
        for a, b in (('start_min', 'start_date'), ('start_date', 'start_max'), ('end_min', 'end_date'), ('end_date', 'end_max')):
            if c.get(a) and c.get(b) and day(c[a]) > day(c[b]):
                errs.append(f'{cid}: {a} > {b}')
        if not c['start_date'] and not c['left_clipped']:
            errs.append(f'{cid}: không có ngày bắt đầu nhưng không đánh dấu left_clipped')
    for ev in events:
        if ev['rig_id'] is not None and ev['rig_id'] not in ids:
            errs.append(f'event: rig_id lạ {ev["rig_id"]}')
    for m in market:
        if not m.get('source_url') or not m.get('data_status'):
            errs.append(f'market {m.get("period")}: thiếu nguồn hoặc data_status')
    for o in ops:
        if not o.get('source_url') or not o.get('data_status'):
            errs.append(f'ops {o.get("period")}: thiếu nguồn hoặc data_status')
    return errs


def months():
    out, y, m = [], COV_START.year, COV_START.month
    while dt.date(y, m, 1) <= AXIS_END:
        a = dt.date(y, m, 1)
        b = dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)
        out.append((f'{y}-{m:02d}', a, b))
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out


def quarters():
    out, y, q = [], COV_START.year, 1
    while y <= AXIS_END.year:
        a = dt.date(y, 3 * q - 2, 1)
        b = (dt.date(y + (q == 4), (3 * q) % 12 + 1, 1) - dt.timedelta(days=1))
        out.append((f'{y}Q{q}', a, b))
        q += 1
        if q == 5:
            y, q = y + 1, 1
    return out


def intervals(c, variant):
    s0 = day(c['start_date']) or COV_START
    e0 = day(c['end_date'])
    smin, smax = day(c.get('start_min')) or s0, day(c.get('start_max')) or s0
    emin, emax = day(c.get('end_min')) or e0, day(c.get('end_max')) or e0
    if not c['start_date']:
        smin = smax = s0
    a, b = {'low': (smax, emin), 'mid': (s0, e0), 'high': (smin, emax)}[variant]
    a, b = max(a, COV_START), min(b, AXIS_END)
    return (a, b) if a <= b else None


def coverage(master, contracts, monthly=False):
    rigs = {r['rig_id']: r for r in master}
    by_rig = {}
    for c in contracts:
        if c['in_coverage'] and rigs[c['rig_id']]['group'] in GROUP_OF:
            by_rig.setdefault(c['rig_id'], []).append(c)
    ndays = (AXIS_END - COV_START).days + 1
    states = {}  # (rig, variant) -> list of str per day
    for rid in set(by_rig) | {r['rig_id'] for r in master if r['group'] in GROUP_OF}:
        w0, w1 = FLEET_WINDOW.get(rid, (COV_START, AXIS_END))
        for var in ('low', 'mid', 'high'):
            arr = ['out'] * ndays
            for i in range((w1 - w0).days + 1):
                arr[(w0 - COV_START).days + i] = 'none'
            for tier in ('opt', 'idle', 'maint', 'firm'):  # ghi lần lượt, hạng cao ghi sau để đè
                for c in by_rig.get(rid, []):
                    if TIER[c['contract_status']] != tier:
                        continue
                    iv = intervals(c, 'mid' if tier != 'firm' else var)
                    if not iv:
                        continue
                    for i in range((iv[0] - COV_START).days, (iv[1] - COV_START).days + 1):
                        if arr[i] != 'out':
                            arr[i] = tier
            states[(rid, var)] = arr
    return aggregate(states, rigs, months() if monthly else quarters())


def aggregate(states, rigs, periods):
    today = dt.date.today()
    result = {g: [] for g in ('owned_ju', 'owned_tad', 'hired', 'all')}
    for qid, a, b in periods:
        i0, i1 = (a - COV_START).days, (b - COV_START).days + 1
        st = 'past' if b < today else 'current' if a <= today else 'future'
        agg = {g: dict(q=qid, days=i1 - i0, state=st, fleet=0, firm=0, opt=0, idle=0, maint=0, none=0, firm_low=0, firm_high=0) for g in result}
        for (rid, var), arr in states.items():
            g = GROUP_OF[rigs[rid]['group']]
            seg = arr[i0:i1]
            for key in (g, 'all'):
                if var == 'mid':
                    agg[key]['fleet'] += sum(x != 'out' for x in seg)
                    for t in ('firm', 'opt', 'idle', 'maint', 'none'):
                        agg[key][t] += seg.count(t)
                else:
                    agg[key]['firm_' + var] += seg.count('firm')
        for g in result:
            r = agg[g]
            avail = r['fleet'] - r['maint']
            r['avail'] = avail
            for k in ('coverage', 'coverage_low', 'coverage_high', 'coverage_ex_maint'):
                r[k] = None
            if r['fleet'] > 0:
                r['coverage'] = round(r['firm'] / r['fleet'] * 100, 1)
                r['coverage_low'] = round(min(r['firm_low'], r['firm']) / r['fleet'] * 100, 1)
                r['coverage_high'] = round(max(r['firm_high'], r['firm']) / r['fleet'] * 100, 1)
            if avail > 0:
                r['coverage_ex_maint'] = round(r['firm'] / avail * 100, 1)
            result[g].append(r)
    return result


def last_firm_end(contracts):
    out = {}
    for c in contracts:
        if c['contract_status'] in ('firm', 'firm_extension') and c['in_coverage'] is not False or c['contract_status'] in ('firm', 'firm_extension'):
            e = c['end_date']
            if e and (c['rig_id'] not in out or e > out[c['rig_id']]):
                out[c['rig_id']] = e
    return out


def update_history(contracts, today):
    snap_p, hist_p = D / '_snapshot.json', D / 'history.json'
    keep = ('customer', 'country', 'drilling_project', 'start_date', 'end_date', 'start_min', 'start_max', 'end_min', 'end_max', 'contract_status', 'extension_option', 'source_id', 'publication_date', 'in_coverage')
    cur = {c['contract_id']: {k: c.get(k) for k in keep} for c in contracts}
    hist = json.loads(hist_p.read_text(encoding='utf-8')) if hist_p.exists() else {'entries': []}
    if not snap_p.exists():
        hist['entries'].append({'changed_on': today, 'change': 'baseline', 'note': f'Bản dựng đầu tiên: {len(cur)} hợp đồng / giai đoạn từ PSI 11/2026, VNDirect 06/2026, BSC 11/2026, PVD 10/2026, OE Digital 10/2026'})
    else:
        old = json.loads(snap_p.read_text(encoding='utf-8'))
        for cid, v in cur.items():
            if cid not in old:
                hist['entries'].append({'changed_on': today, 'change': 'added', 'contract_id': cid, 'after': v})
            elif old[cid] != v:
                hist['entries'].append({'changed_on': today, 'change': 'changed', 'contract_id': cid, 'before': {k: old[cid].get(k) for k in v if old[cid].get(k) != v[k]}, 'after': {k: v[k] for k in v if old[cid].get(k) != v[k]}})
        for cid in old:
            if cid not in cur:
                hist['entries'].append({'changed_on': today, 'change': 'removed', 'contract_id': cid, 'before': old[cid]})
    changed = not snap_p.exists() or json.loads(snap_p.read_text(encoding='utf-8')) != cur
    if changed:
        snap_p.write_text(json.dumps(cur, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
        hist_p.write_text(json.dumps(hist, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    return hist


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    sources, master, contracts, events = load('sources.json'), load('rig_master.json'), load('rig_contracts.json')['contracts'], load('rig_events.json')['events']
    market, ops = load('rig_market_metrics.json')['metrics'], load('pvd_operating_metrics.json')['metrics']
    errs = validate(master['rigs'], contracts, events, market, ops, sources)
    if errs:
        print('\n'.join('LỖI: ' + e for e in errs))
        sys.exit(1)
    cov, cov_m = coverage(master['rigs'], contracts), coverage(master['rigs'], contracts, monthly=True)
    today = dt.date.today().isoformat()
    hist = update_history(contracts, today)
    out = {'meta': {'built_on': today, 'as_of': max(c['publication_date'] for c in contracts), 'coverage_note': 'Contract coverage = ngày giàn thuộc hợp đồng đã xác nhận / tổng ngày giàn trong phạm vi phân tích (chuẩn hóa 08/12/2026; coverage_ex_maint = bản cũ, mẫu số trừ bảo dưỡng). Quyền chọn và kỳ vọng không tính; ngày chưa xác định không phải ngày chắc chắn không có việc. Khoảng thấp–cao theo độ chính xác ngày của nguồn. Kỳ đã qua (state=past) là lịch theo hợp đồng, không phải utilization thực tế.',
                    'axis': [AXIS_START.isoformat(), AXIS_END.isoformat()]},
           'sources': sources, 'review_notes': master['review_notes'], 'rigs': master['rigs'], 'contracts': contracts, 'events': events,
           'market': market, 'ops': ops, 'coverage': cov, 'coverage_m': cov_m, 'last_firm_end': last_firm_end(contracts), 'history_entries': len(hist['entries'])}
    OUT_JSON.write_bytes((json.dumps(out, ensure_ascii=False, indent=1) + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.PVD_RIGS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    a = cov['all']
    print(f'pvd-rigs: {len(master["rigs"])} giàn, {len(contracts)} hợp đồng/giai đoạn, {len(events)} sự kiện, {len(market)} điểm thị trường, {len(ops)} chỉ tiêu PVD; lịch sử {len(hist["entries"])} dòng')
    for q in ('2026Q4', '2027Q2', '2027Q4', '2028Q4'):
        r = next(x for x in a if x['q'] == q)
        print(f'  {q}: coverage {r["coverage"]}% ({r["coverage_low"]}–{r["coverage_high"]}; trừ bảo dưỡng {r["coverage_ex_maint"]}%), firm {r["firm"]}, opt {r["opt"]}, idle {r["idle"]}, maint {r["maint"]}, none {r["none"]}, fleet {r["fleet"]}')


if __name__ == '__main__':
    main()
