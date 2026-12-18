#!/usr/bin/env python3
"""Wi theo phần mới (delta) cho các ngành dùng data/<ngành>-wi-contract.json (không dùng cho Bank: Bank có wi_ingest.py).

Vì sao: gọi lại nguyên lệnh trong contract (từ 2018–2024 tới nay) trả hàng chục–hàng trăm KB mỗi lệnh, routine Claude
không đủ chỗ cho ~100 lệnh/lượt. Script này cho routine gọi phần mới, rồi tự ghép vào kho lưu trong repo.

    python3 scripts/wi_delta.py plan <ngành> [--cadence monthly] [--today YYYY-MM-DD]
        In JSON các lệnh cần gọi. Lệnh get_values đã có kho lưu: from_time = kỳ cuối đã lưu lùi lại OVERLAP kỳ
        (để bắt số Wi sửa lại). Lệnh khác hoặc chưa có kho: gọi đủ như contract, to_time = hôm nay.
    python3 scripts/wi_delta.py merge <ngành>
        Ghép kết quả hook đã lưu ở data/raw/wi/.inbox/ vào kho data/raw/wi/_archive/<ngành>/<block>.json
        (giá trị mới ghi đè, số bị sửa ghi vào "revisions"), rồi ghi một bản "đầy đủ" vào .inbox/ với input đúng
        như contract để scripts/build_<ngành>_wi.py đọc như trước. Bản delta đã dùng chuyển sang .inbox/used/.
    python3 scripts/wi_delta.py sectors
        Liệt kê các ngành có contract.

Không bao giờ chép tay số; chỉ ghép nguyên văn kết quả Wi. Kho lưu được commit (routine cloud bắt đầu từ repo trống).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INBOX = ROOT / 'data' / 'raw' / 'wi' / '.inbox'
ARCHIVE = ROOT / 'data' / 'raw' / 'wi' / '_archive'
DELTA_ACTIONS = {'get_values'}
# Lùi lại bao nhiêu ngày so với kỳ cuối đã lưu (bắt số Wi sửa): tháng ~3 kỳ, quý 2 kỳ, ngày/tuần 1 tháng.
OVERLAP_DAYS = {'daily': 35, 'weekly': 35, 'monthly': 100, 'quarterly': 200, 'yearly': 400}
IDENTITY = ('tool', 'action', 'indicator_id', 'endpoint_name', 'filters', 'indicator_code', 'columns')


def contract(sector: str) -> dict:
    p = ROOT / 'data' / f'{sector}-wi-contract.json'
    if not p.exists():
        raise SystemExit(f'Không có {p.relative_to(ROOT)}')
    c = json.loads(p.read_text(encoding='utf-8'))
    if not c.get('calls'):
        raise SystemExit(f'{p.name}: không có calls (Bank dùng scripts/wi_ingest.py)')
    return c


def tool_name(cap: dict) -> str:
    return str(cap.get('tool', '')).split('__')[-1]


def same_call(cap: dict, call: dict) -> bool:
    """Cùng lệnh, bỏ qua khoảng thời gian và limit."""
    if tool_name(cap) != call['tool']:
        return False
    a, b = cap.get('input') or {}, call['input']
    return all(str(a.get(k)) == str(b.get(k)) for k in IDENTITY[1:] if k in a or k in b)


def archive_path(sector: str, block: str) -> Path:
    return ARCHIVE / sector / f'{block}.json'


def series_key(row: dict) -> str:
    return json.dumps({k: v for k, v in row.items() if k != 'values'}, sort_keys=True, ensure_ascii=False)


def series_last_dates(resp) -> list[str]:
    rows = resp.get('data') if isinstance(resp, dict) else None
    out = []
    for r in rows or []:
        ds = [v.get('date') for v in (r.get('values') or []) if isinstance(v, dict) and v.get('date')]
        if ds:
            out.append(max(ds))
    return out


def plan(sector: str, cadence: str | None, today: str) -> list[dict]:
    c, out = contract(sector), []
    for call in c['calls']:
        if cadence and call.get('cadence') != cadence:
            continue
        inp = dict(call['input'])
        mode = 'full'
        arc = archive_path(sector, call['block'])
        if inp.get('action') in DELTA_ACTIONS and arc.exists():
            ends = series_last_dates(json.loads(arc.read_text(encoding='utf-8')).get('response'))
            if ends:
                # Chuỗi cũ nhất quyết định điểm bắt đầu, để không chuỗi nào bị hụt kỳ.
                start = dt.date.fromisoformat(min(ends)[:10]) - dt.timedelta(days=OVERLAP_DAYS.get(call.get('cadence'), 100))
                if not inp.get('from_time') or start.isoformat() > str(inp['from_time']):
                    inp['from_time'] = start.isoformat()
                    mode = 'delta'
        if 'to_time' in call['input'] or call.get('pick') == 'max_to_time' or mode == 'delta':
            inp['to_time'] = today
        out.append({'block': call['block'], 'tool': call['tool'], 'mode': mode, 'input': inp})
    return out


def merge_values(base, new):
    """Gộp hai response get_values: theo chuỗi (mọi trường trừ values) và ngày. Trả (response, revisions)."""
    rows = {series_key(r): json.loads(json.dumps(r)) for r in (base.get('data') or [])}
    revisions = []
    for r in new.get('data') or []:
        k = series_key(r)
        if k not in rows:
            rows[k] = json.loads(json.dumps(r))
            continue
        cur = {v.get('date'): v for v in rows[k].get('values') or []}
        for v in r.get('values') or []:
            old = cur.get(v.get('date'))
            if old is not None and old.get('value') != v.get('value'):
                revisions.append({'series': r.get('indicator_id'), 'date': v.get('date'), 'old': old.get('value'), 'new': v.get('value')})
            cur[v.get('date')] = v
        rows[k]['values'] = sorted(cur.values(), key=lambda v: str(v.get('date')), reverse=True)
    resp = dict(base)
    resp['data'] = list(rows.values())
    return resp, revisions


def merge(sector: str) -> int:
    c = contract(sector)
    caps, fulls = [], []
    for f in sorted(INBOX.glob('*.json')):
        try:
            j = json.loads(f.read_text(encoding='utf-8'))
        except ValueError:
            continue
        if isinstance(j.get('response'), (dict, list)) and not j.get('_wi_delta'):
            caps.append((f, j))
        elif isinstance(j.get('response'), (dict, list)):
            fulls.append(j)
    used, report = set(), []
    stamp = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    for call in c['calls']:
        mine = sorted([(f, j) for f, j in caps if same_call(j, call)], key=lambda x: x[1].get('captured_at', ''))
        if not mine:
            # 18/12/2026: clone mới (CI, worktree) không có bản "đầy đủ" cũ trong .inbox/ (gitignore) → builder báo
            # missing/stale dù kho đủ số. Ghi lại bản đầy đủ từ kho, giữ captured_at gốc, chỉ khi .inbox chưa có bản nào khớp.
            arc = archive_path(sector, call['block'])
            if arc.exists() and not any(same_call(j, call) for j in fulls):
                rec = json.loads(arc.read_text(encoding='utf-8'))
                rec.pop('revisions', None)
                rec['_wi_delta'] = True
                (INBOX / f'{stamp}-archive-{sector}-{call["block"]}.json').write_text(json.dumps(rec, ensure_ascii=False), encoding='utf-8')
                report.append(f"{call['block']}: không có kết quả mới, nạp lại bản đầy đủ từ kho")
            else:
                report.append(f"{call['block']}: không có kết quả mới, giữ kho cũ")
            continue
        arc = archive_path(sector, call['block'])
        saved = json.loads(arc.read_text(encoding='utf-8')) if arc.exists() else None
        resp, revs = (saved or {}).get('response'), []
        for f, j in mine:
            r = j['response']
            if call['input'].get('action') in DELTA_ACTIONS and isinstance(resp, dict) and isinstance(r, dict) and isinstance(r.get('data'), list):
                resp, rv = merge_values(resp, r)
                revs += rv
            else:
                resp = r  # bảng get_data: bản mới nhất thay bản cũ
            used.add(f)
        to_time = max([str((j.get('input') or {}).get('to_time') or '') for _, j in mine] + [str(((saved or {}).get('input') or {}).get('to_time') or '')])
        inp = dict(call['input'])
        keys = call.get('match_keys') or list(call['input'])
        if 'to_time' not in keys and to_time:
            inp['to_time'] = to_time  # builder chọn bản to_time lớn nhất
        last = mine[-1][1]
        record = {'tool': last.get('tool'), 'input': inp, 'captured_at': last.get('captured_at'), 'response': resp,
                  'revisions': ((saved or {}).get('revisions') or [])[-200:] + [dict(r, seen=last.get('captured_at')) for r in revs]}
        arc.parent.mkdir(parents=True, exist_ok=True)
        arc.write_text(json.dumps(record, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        full = dict(record, captured_at=stamp, _wi_delta=True)
        full.pop('revisions', None)
        (INBOX / f'{stamp}-delta-{sector}-{call["block"]}.json').write_text(json.dumps(full, ensure_ascii=False), encoding='utf-8')
        report.append(f"{call['block']}: gộp {len(mine)} kết quả" + (f", Wi sửa {len(revs)} số" if revs else ''))
    dest = INBOX / 'used'
    dest.mkdir(parents=True, exist_ok=True)
    for f in used:
        shutil.move(str(f), dest / f.name)
    print('\n'.join(report))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['plan', 'merge', 'sectors'])
    ap.add_argument('sector', nargs='?')
    ap.add_argument('--cadence')
    ap.add_argument('--today', default=dt.date.today().isoformat())
    a = ap.parse_args(argv)
    if a.cmd == 'sectors':
        for p in sorted(ROOT.glob('data/*-wi-contract.json')):
            if json.loads(p.read_text(encoding='utf-8')).get('calls'):
                print(p.name.replace('-wi-contract.json', ''))
        return 0
    if not a.sector:
        ap.error('cần tên ngành')
    if a.cmd == 'plan':
        print(json.dumps(plan(a.sector, a.cadence, a.today), ensure_ascii=False, indent=1))
        return 0
    return merge(a.sector)


if __name__ == '__main__':
    sys.exit(main())
