#!/usr/bin/env python3
"""Schedule Wi, document and AI-text updates from updates/registry.json.

Tier A (scripted public feeds) is run by refresh_release.py under polling_policy.py;
this script only reports its health. Tiers B (Wi via Claude), C (documents read by
Claude) and D (AI text after data changes) are put on a queue that the Claude routine
(updates/ROUTINE.md) consumes and closes with --done / --fail.

    python3 scripts/update_scheduler.py                       # dry run: what is due
    python3 scripts/update_scheduler.py --run --watch         # cloud job: queue + watchers
    python3 scripts/update_scheduler.py --queue --tiers B     # queue for one routine (JSON)
    python3 scripts/update_scheduler.py --done ID --note "..."
    python3 scripts/update_scheduler.py --fail ID --note "..."
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import ssl
import sys
import urllib.error
import urllib.request
from datetime import date, datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
UPD = ROOT / 'updates'
REGISTRY = UPD / 'registry.json'
STATE = UPD / 'state.json'
REPORT = UPD / 'last-run.md'
VN = ZoneInfo('Asia/Ho_Chi_Minh')
DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
TIERS = {'A', 'B', 'C', 'D', 'static'}
MAX_SEEN = 3000
MAX_SIGNALS = 20
STUCK_AFTER = 3            # failed routine attempts before the item is flagged
A_REMIND_DAYS = 7          # repeat "still broken" alerts for a tier-A source weekly
PARKED = ('todo', 'blocked', 'manual')  # never queued; manual = updated when the user asks


# ---------- schedule ----------

def _at(d: date, hhmm: str) -> datetime:
    h, m = map(int, hhmm.split(':'))
    return datetime.combine(d, time(h, m), VN)


def _day_set(spec: str | None) -> set[int]:
    if spec in (None, '', 'mon-sun'):
        return set(range(7))
    out: set[int] = set()
    for part in spec.split(','):
        if '-' in part:
            a, b = (DAYS.index(x) for x in part.split('-'))
            out.update(range(a, b + 1))
        else:
            out.add(DAYS.index(part))
    return out


def _in_windows(d: date, windows) -> bool:
    md = d.strftime('%m-%d')
    return any(a <= md <= b if a <= b else md >= a or md <= b for a, b in windows)


def last_slot(sched: dict, now: datetime) -> datetime | None:
    """Latest scheduled time <= now; None for event-driven schedules."""
    kind, today = sched.get('type'), now.date()
    if kind == 'daily':
        days = _day_set(sched.get('days'))
        for back in range(8):
            d = today - timedelta(days=back)
            if d.weekday() in days and _at(d, sched['at']) <= now:
                return _at(d, sched['at'])
    elif kind == 'weekly':
        target = DAYS.index(sched['day'])
        for back in range(8):
            d = today - timedelta(days=back)
            if d.weekday() == target and _at(d, sched['at']) <= now:
                return _at(d, sched['at'])
    elif kind == 'monthly':
        first, last = sched['days'][0], sched['days'][-1]  # [day] or [first, last]
        for back in range(40):
            d = today - timedelta(days=back)
            if first <= d.day <= last and _at(d, sched['at']) <= now:
                return _at(d, sched['at'])
    elif kind == 'window':
        sub = {'type': 'daily', 'at': sched['at'], 'days': sched.get('days')} if sched.get('every', 'daily') == 'daily' \
            else {'type': 'weekly', 'day': sched.get('day', 'mon'), 'at': sched['at']}
        slot = last_slot(sub, now)
        if slot and _in_windows(slot.date(), sched['windows']):
            return slot
    return None


def _parse(ts: str | None) -> datetime | None:
    if not ts:
        return None
    try:
        out = datetime.fromisoformat(ts.replace('Z', '+00:00'))
    except ValueError:
        return None
    return out if out.tzinfo else out.replace(tzinfo=VN)


def browser_json(path: Path, prefix: str) -> dict:
    if not path.exists():
        return {}
    text = path.read_text(encoding='utf-8')
    return json.loads(text[len(prefix):].strip().removesuffix(';')) if text.startswith(prefix) else {}


def source_status() -> dict:
    """Tier-A source records keyed like the registry (daily feeds + Eximbank)."""
    daily = browser_json(ROOT / 'data/daily-data.js', 'window.SECTOR_DAILY = ').get('sources', {})
    bank = browser_json(ROOT / 'data/bank-public-data.js', 'window.BANK_PUBLIC_DATA = ')
    out = dict(daily)
    if bank:
        out['bank_eximbank'] = bank
    val = browser_json(ROOT / 'data/company-valuation.js', 'window.COMPANY_VALUATION = ')
    if val:
        out['company_valuation'] = {'status': 'error' if val.get('status') == 'error' else 'ok', 'changed_at': val.get('changed_at'),
                                    'error': '; '.join(f'{k}: {v}' for k, v in (val.get('errors') or {}).items())[:200] or None}
    return out


def data_changed_since(keys: list[str], since: datetime | None, sources: dict) -> list[str]:
    changed = []
    for key in keys:
        at = _parse(sources.get(key, {}).get('changed_at'))
        if at and (since is None or at > since):
            changed.append(key)
    return changed


def metric_values(rule: dict, sources: dict) -> dict[str, float]:
    """Values one materiality rule watches: the latest record, or every record with pick=all (e.g. each STEO year)."""
    records = sources.get(rule['source'], {}).get('records') or []
    every = rule.get('pick') == 'all'
    out = {}
    for r in records if every else records[-1:]:
        v = r.get(rule['field'])
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            out[f"{rule['source']}.{rule['field']}" + (f"@{r.get('date')}" if every else '')] = float(v)
    return out


def snapshot(item: dict, sources: dict) -> dict[str, float]:
    return {k: v for rule in item['schedule'].get('material', []) for k, v in metric_values(rule, sources).items()}


def material_changes(item: dict, st: dict, sources: dict) -> list[str]:
    """AI text is rewritten only when a watched number moved past its threshold since it was last written."""
    old, hits = st.get('snapshot') or {}, []
    for rule in item['schedule'].get('material', []):
        for key, value in metric_values(rule, sources).items():
            before = old.get(key)
            if before is None:
                hits.append(f'{key} mới: {value:g}')
                continue
            moved = abs(value - before)
            if ('pct' in rule and before and moved / abs(before) * 100 >= rule['pct']) or ('abs' in rule and moved >= rule['abs']):
                hits.append(f'{key}: {before:g} → {value:g}')
    return hits


def is_due(item: dict, st: dict, state: dict, now: datetime, sources: dict) -> tuple[bool, str]:
    sched = item['schedule']
    kind = sched.get('type')
    done = _parse(st.get('lastSuccess'))
    signal = (bool(st.get('signals')), 'watcher báo có công bố mới')
    if kind in ('policy', 'none'):
        return False, ''
    if not done and not st.get('lastAttempt'):
        # Watchers only baseline on their first fetch, so documents published before the
        # registry existed would be missed; review every item once.
        return True, 'lần đầu: rà soát số đang hiển thị'
    if kind == 'watch':
        return signal
    if kind in ('after', 'data') and done and now - done < timedelta(days=sched.get('minDays', 0)):
        return signal
    if kind == 'after':
        floor = datetime.min.replace(tzinfo=VN)
        deps = [d for d in sched['items'] if (_parse(state['items'].get(d, {}).get('lastSuccess')) or floor) > (done or floor)]
        return (True, 'sau ' + ', '.join(deps)) if deps else signal
    if kind == 'data':
        changed = data_changed_since(sched['sources'], done, sources)
        if changed and sched.get('material'):
            hits = material_changes(item, st, sources)
            return (True, 'đổi đáng kể: ' + '; '.join(hits[:4])) if hits else signal
        return (True, 'số liệu nền đổi: ' + ', '.join(changed)) if changed else signal
    slot = last_slot(sched, now)
    if slot and (not done or done < slot):
        gap = quiet_gap(item, st)
        if gap and done and now - done < gap - timedelta(hours=20):  # lượt trước không có gì mới: giãn lịch (dung sai giờ chạy), tín hiệu mới vẫn vào ngay
            return signal
        return True, f'lịch {slot:%d/%m %H:%M}'
    return signal


PERIOD_DAYS = {'daily': 1, 'weekly': 7, 'monthly': 30, 'quarterly': 91, 'window': 7}
QUIET_MAX = 3  # tối đa giãn 2**3 = 8 lần chu kỳ gốc


def quiet_gap(item: dict, st: dict) -> timedelta | None:
    """Mục kiểm xong mà không có gì mới (--done --nochange) liên tiếp n lần → chu kỳ x 2**n (tối đa x8).
    Tín hiệu watcher, số nền đổi, hay một lần --done có thay đổi sẽ đưa về chu kỳ gốc."""
    n = min(st.get('quiet', 0), QUIET_MAX)
    base = PERIOD_DAYS.get(item['schedule'].get('every') or item['schedule'].get('type'))
    return timedelta(days=base * 2 ** n) if n and base else None


def claude_item(item: dict) -> bool:
    """Mục cho routine Claude. "claude": false = máy (GitLab CI) đã tự làm, không đưa vào hàng chờ."""
    return item['tier'] in ('B', 'C', 'D') and item.get('claude', True) and item.get('status') not in PARKED


def prune(reg: dict, state: dict) -> list[str]:
    """Bỏ khỏi hàng chờ: mục không còn trong registry, mục tạm dừng, mục máy tự làm."""
    items = {i['id']: i for i in reg['items']}
    keep, gone = [], []
    for q in state['queue']:
        (keep if q['id'] in items and claude_item(items[q['id']]) else gone).append(q)
    state['queue'] = keep
    return [f"🧹 bỏ khỏi hàng chờ {q['id']}" for q in gone]


# ---------- watchers ----------

ANCHOR = re.compile(r'<a\b[^>]*href\s*=\s*["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', re.I | re.S)
TAG = re.compile(r'<[^>]+>')


def fetch(url: str, timeout: int = 40) -> tuple[int, str, str]:
    """GET with a browser UA. Some Vietnamese public sites ship broken TLS chains, so a
    certificate failure retries unverified: watchers only read public listing pages."""
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; FinSuccessDashboardBot/1.0)',
                                               'Accept-Language': 'vi,en;q=0.8'})
    for ctx in (None, ssl._create_unverified_context()):
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as res:
                return res.status, res.read().decode(res.headers.get_content_charset() or 'utf-8', 'replace'), ''
        except ssl.SSLError as exc:
            err = f'SSL: {exc}'
            continue
        except urllib.error.HTTPError as exc:
            return exc.code, '', f'HTTP {exc.code}'
        except Exception as exc:  # network errors are recorded, never fatal
            if isinstance(getattr(exc, 'reason', None), ssl.SSLError):
                err = f'SSL: {exc.reason}'
                continue
            return 0, '', f'{type(exc).__name__}: {exc}'[:200]
    return 0, '', err


def _sha(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:16]


def _clean(text: str) -> str:
    text = re.sub(r'<!\[CDATA\[(.*?)\]\]>', r'\1', text, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(TAG.sub(' ', text))).strip()


def fingerprints(kind: str, body: str, match: str | None = None, spec: dict | None = None) -> dict[str, str]:
    """Items visible on a listing page: {hash: label}. A new hash = a new publication.

    kinds: links (<a> titles), rss (<item> title+link), hash (whole file, e.g. a data zip),
    json (spec.list = dotted path to the list, spec.title = label field, spec.fields = identity
    fields; without spec.list every dict with a title-like key is an item)."""
    items: dict[str, str] = {}
    spec = spec or {}
    pattern = re.compile(match, re.I) if match else None
    if kind == 'hash':
        return {_sha(body): 'tệp dữ liệu đổi nội dung'}
    if kind == 'rss':
        for block in re.findall(r'<item\b.*?</item>', body, re.S | re.I):
            title = re.search(r'<title[^>]*>(.*?)</title>', block, re.S | re.I)
            link = re.search(r'<link[^>]*>(.*?)</link>', block, re.S | re.I)
            label, href = _clean(title.group(1)) if title else '', _clean(link.group(1)) if link else ''
            if label and (not pattern or pattern.search(label)):
                items[_sha(f'{href}|{label}')] = f'{label[:140]} — {href}'
        return items
    if kind == 'json':
        try:
            data = json.loads(body)
        except ValueError:
            return items
        if spec.get('list'):
            rows = data
            for part in spec['list'].split('.'):
                rows = rows.get(part, []) if isinstance(rows, dict) else []
            title_key = spec.get('title', 'title')
            for row in rows if isinstance(rows, list) else []:
                label = str(row.get(title_key) or '') if isinstance(row, dict) else ''
                if not label or (pattern and not pattern.search(label)):
                    continue
                ident = json.dumps([row.get(f) for f in spec.get('fields') or [title_key]], ensure_ascii=False, default=str)
                items[_sha(ident)] = label[:160]
            return items

        def walk(node):
            if isinstance(node, dict):
                title = next((str(node[k]) for k in ('title', 'Title', 'name', 'Name', 'TieuDe') if node.get(k)), None)
                if title and (not pattern or pattern.search(title)):
                    key = json.dumps(node, sort_keys=True, ensure_ascii=False)[:2000]
                    items[hashlib.sha1(key.encode()).hexdigest()[:16]] = title[:160]
                for v in node.values():
                    walk(v)
            elif isinstance(node, list):
                for v in node:
                    walk(v)
        walk(data)
        return items
    for href, text in ANCHOR.findall(body):
        label = _clean(text)
        if len(label) < 20 or (pattern and not pattern.search(label)):
            continue  # menus/buttons are short; publication titles are long
        items[_sha(f'{href}|{label}')] = f'{label[:140]} — {href}'
    return items


def run_watchers(reg: dict, state: dict, now: datetime, only: set[str] | None, fetcher=fetch) -> tuple[list[str], list[str]]:
    lines, alerts = [], []
    today = now.date().isoformat()
    for w in reg.get('watchers', []):
        if w.get('status') in ('todo', 'blocked') or (only and w['id'] not in only):
            continue
        ws = state['watchers'].setdefault(w['id'], {})
        status, body, error = fetcher(w['url'])
        if status != 200 or not body:
            ws['lastError'] = error or f'HTTP {status}'
            if ws.get('alertedOn') != today:
                ws['alertedOn'] = today
                alerts.append(f"⚠️ Watcher {w['id']} không đọc được trang ({ws['lastError']})")
            lines.append(f"⚠️ watcher {w['id']}: {ws['lastError']}")
            continue
        seen_now = fingerprints(w.get('kind', 'links'), body, w.get('match'), w)
        # No match for the filter is normal; an unfiltered empty page means a redesign or a
        # blocked response, which must not reset the baseline.
        if not seen_now and not (w.get('match') and fingerprints(w.get('kind', 'links'), body, None, w)):
            ws['lastError'] = 'không thấy mục nào trên trang'
            if ws.get('alertedOn') != today:
                ws['alertedOn'] = today
                alerts.append(f"⚠️ Watcher {w['id']}: trang không còn mục nào khớp, kiểm lại cấu hình")
            lines.append(f"⚠️ watcher {w['id']}: {ws['lastError']}")
            continue
        ws.pop('lastError', None)
        ws.pop('alertedOn', None)
        if ws.get('seen') is None:  # first fetch only records a baseline
            ws['seen'] = list(seen_now)[:MAX_SEEN]
            lines.append(f"watcher {w['id']}: lập baseline {len(seen_now)} mục")
            continue
        before = set(ws['seen'])
        new = {k: v for k, v in seen_now.items() if k not in before}
        if not new:
            continue
        ws['seen'] = (list(new) + ws['seen'])[:MAX_SEEN]
        ws['lastNew'] = now.isoformat(timespec='seconds')
        for item in reg['items']:
            if w['id'] in item.get('watch', []):
                st = state['items'].setdefault(item['id'], {})
                st.pop('quiet', None)
                st['signals'] = (st.get('signals', []) + [{'watcher': w['id'], 'seenAt': ws['lastNew'], 'what': v} for v in new.values()])[-MAX_SIGNALS:]
        lines.append(f"🆕 {w['id']}: {len(new)} mục mới — " + '; '.join(list(new.values())[:3]))
    return lines, alerts


# ---------- queue ----------

def load_state() -> dict:
    state = json.loads(STATE.read_text(encoding='utf-8')) if STATE.exists() else {}
    for key, empty in (('items', {}), ('watchers', {}), ('queue', [])):
        state.setdefault(key, empty)
    return state


def enqueue(state: dict, item: dict, reason: str, now: datetime) -> None:
    st = state['items'].setdefault(item['id'], {})
    signals = st.pop('signals', [])
    entry = next((q for q in state['queue'] if q['id'] == item['id']), None)
    if entry is None:
        entry = {'id': item['id'], 'tier': item['tier'], 'title': item['title'],
                 'since': now.isoformat(timespec='seconds'), 'reasons': [], 'signals': []}
        state['queue'].append(entry)
    entry['reasons'] = sorted(set(entry['reasons'] + [reason]))
    entry['signals'] = (entry['signals'] + signals)[-MAX_SIGNALS:]


def close(state: dict, item_id: str, ok: bool, note: str, now: datetime, nochange: bool = False) -> str:
    st = state['items'].setdefault(item_id, {})
    stamp = now.isoformat(timespec='seconds')
    st['lastAttempt'] = stamp
    if ok:
        state['queue'] = [q for q in state['queue'] if q['id'] != item_id]
        st.update(lastSuccess=stamp, lastNote=note)
        for key in ('lastError', 'attempts', 'stuck'):
            st.pop(key, None)
        st['quiet'] = st.get('quiet', 0) + 1 if nochange else 0
        return f'✅ {item_id}: {note}' + (f" (không đổi, giãn lịch lần {st['quiet']})" if nochange else '')
    st['lastError'] = note[:600]
    st['attempts'] = st.get('attempts', 0) + 1
    if st['attempts'] >= STUCK_AFTER:
        st['stuck'] = True
    return f"❌ {item_id} (lần {st['attempts']}): {note[:300]}"


def a_health(reg: dict, state: dict, now: datetime, sources: dict) -> tuple[list[str], list[str]]:
    """Long-broken tier-A feeds: refresh_release only alerts on the transition, so remind weekly."""
    lines, alerts = [], []
    for item in reg['items']:
        if item['tier'] != 'A':
            continue
        st = state['items'].setdefault(item['id'], {})
        broken = [k for k in item.get('sources', []) if sources.get(k, {}).get('status') == 'error']
        if not broken:
            st.pop('brokenSince', None)
            st.pop('alertedOn', None)
            continue
        since = st.setdefault('brokenSince', now.date().isoformat())
        days = (now.date() - date.fromisoformat(since)).days
        lines.append(f"❌ {item['id']} lỗi {days} ngày: " + ', '.join(broken))
        last = st.get('alertedOn')
        if days and (not last or (now.date() - date.fromisoformat(last)).days >= A_REMIND_DAYS):
            st['alertedOn'] = now.date().isoformat()
            errors = '; '.join(f"{k}: {str(sources[k].get('error') or '')[:100]}" for k in broken)
            alerts.append(f"❌ Nguồn tự động vẫn lỗi {days} ngày, web giữ số cũ — {item['title']} ({errors})")
    return lines, alerts


def queue_details(reg: dict, state: dict, tiers: set[str] | None = None) -> list[dict]:
    items = {i['id']: i for i in reg['items']}
    out = []
    for q in state['queue']:
        item = items.get(q['id'], {})
        if item.get('status') in PARKED or (tiers and q['tier'] not in tiers):  # parked, or another routine's tier
            continue
        st = state['items'].get(q['id'], {})
        out.append({**q, **{k: item.get(k) for k in ('where', 'source', 'how', 'gates', 'wiBlocks', 'sources') if item.get(k)},
                    'lastSuccess': st.get('lastSuccess'), 'lastError': st.get('lastError'), 'attempts': st.get('attempts', 0)})
    # Routine order: B -> C -> D, untried before failed (a blocked item must not starve the rest), oldest first.
    first = lambda q: all('lần đầu' in r for r in q.get('reasons') or ['lần đầu'])  # rà soát lần đầu: việc tồn, làm sau việc tới hạn
    return sorted(out, key=lambda q: ('BCD'.find(q['tier']), q['attempts'], first(q), q['since']))


# Ngưỡng cảnh báo hàng chờ; ghi đè bằng "queueAlert" trong registry.json.
QUEUE_ALERT = {'maxItems': {'B': 25, 'C,D': 120}, 'maxAgeDays': 21, 'growthDays': 7, 'growthItems': 15}


def queue_health(reg: dict, state: dict, now: datetime) -> tuple[dict, list[str]]:
    """Đo hàng chờ theo nhóm routine, lưu lịch sử 60 ngày, trả (số đo, cảnh báo). Cảnh báo kèm cách xử lý:
    thêm giờ chạy cho routine (không sửa quy trình)."""
    cfg = {**QUEUE_ALERT, **reg.get('queueAlert', {})}
    q = queue_details(reg, state)
    groups = {'B': {'B'}, 'C,D': {'C', 'D'}}
    first = lambda x: all('lần đầu' in r for r in x.get('reasons') or ['lần đầu'])
    m = {'at': now.isoformat(timespec='seconds')}
    for g, tiers in groups.items():
        mine = [x for x in q if x['tier'] in tiers]
        due = [x for x in mine if not first(x)]  # việc tồn 'lần đầu rà soát' không tính tuổi
        oldest = min((x['since'] for x in due), default=None)
        m[g] = {'items': len(mine), 'firstReview': len(mine) - len(due),
                'oldestDays': (now - datetime.fromisoformat(oldest)).days if oldest else 0,
                'stuck': sum(1 for x in mine if state['items'].get(x['id'], {}).get('stuck'))}
    hist = [h for h in state.get('health', []) if h['at'][:10] != m['at'][:10]] + [m]
    state['health'] = hist[-60:]
    alerts = []
    ago = (now - timedelta(days=cfg['growthDays'])).isoformat()
    base = next((h for h in reversed(hist) if h['at'] <= ago), None)
    route = {'B': 'routine Wi 09:00', 'C,D': 'routine tài liệu 13:00'}
    for g in groups:
        cur, why = m[g], []
        if cur['items'] > cfg['maxItems'][g]:
            why.append(f"{cur['items']} mục (ngưỡng {cfg['maxItems'][g]})")
        if cur['oldestDays'] > cfg['maxAgeDays']:
            why.append(f"mục tới hạn cũ nhất chờ {cur['oldestDays']} ngày (ngưỡng {cfg['maxAgeDays']})")
        if base and g in base and cur['items'] - base[g]['items'] >= cfg['growthItems']:
            why.append(f"tăng {cur['items'] - base[g]['items']} mục trong {cfg['growthDays']} ngày")
        if cur['stuck']:
            why.append(f"{cur['stuck']} mục lỗi liên tiếp")
        if why:
            alerts.append(f"📈 Hàng chờ {g}: " + '; '.join(why) + f". Cách xử lý: thêm một giờ chạy cho {route[g]} (cùng prompt) hoặc tăng TAKE.")
    return m, alerts


def take_batch(queue: list[dict], n: int) -> list[dict]:
    """Phần việc của một lượt routine: n "đơn vị" đầu hàng chờ. Mục Wi một ngành (<ngành>.wi.*) gộp thành một đơn vị,
    vì một lượt `wi_delta.py plan <ngành>` làm hết các mục đó. Muốn chạy nhiều hơn: thêm giờ chạy routine, không sửa prompt."""
    units, out = [], []
    for q in queue:
        unit = q['id'].split('.wi.')[0] + '.wi' if '.wi.' in q['id'] else q['id']
        if unit not in units:
            if len(units) >= n:
                continue
            units.append(unit)
        out.append(q)
    return out


# ---------- main ----------

def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--run', action='store_true', help='queue due items and write state')
    ap.add_argument('--watch', action='store_true', help='check watcher pages')
    ap.add_argument('--only', help='comma-separated item/watcher ids')
    ap.add_argument('--now', help='simulate a time (ISO, Vietnam time)')
    ap.add_argument('--queue', action='store_true', help='print the queue with registry details as JSON')
    ap.add_argument('--tiers', help='with --queue: only these tiers, e.g. B (daily Wi routine) or C,D (weekly routine)')
    ap.add_argument('--take', type=int, help='with --queue: only the first N units for one routine run (Wi items of one sector = 1 unit)')
    ap.add_argument('--done', metavar='ID', help='close a queue item after a successful update or a check with nothing new')
    ap.add_argument('--fail', metavar='ID', help='record a failed routine attempt; the item stays queued')
    ap.add_argument('--nochange', action='store_true', help='with --done: checked, nothing new → stretch this item\'s schedule next time')
    ap.add_argument('--health', action='store_true', help='measure the queue per routine and print threshold alerts')
    ap.add_argument('--prune', action='store_true', help='drop queue entries no longer for Claude (removed, parked, "claude": false)')
    ap.add_argument('--note', default='', help='what changed / why it failed (shown in the report)')
    ap.add_argument('--notify-file', type=Path, help='append alerts and new-publication lines for scripts/notify.py')
    args = ap.parse_args(argv)

    reg = json.loads(REGISTRY.read_text(encoding='utf-8'))
    state = load_state()
    before = json.dumps({k: v for k, v in state.items() if k != 'updatedAt'}, sort_keys=True)
    now = datetime.fromisoformat(args.now).replace(tzinfo=VN) if args.now else datetime.now(VN)
    only = set(args.only.split(',')) if args.only else None
    lines: list[str] = []
    alerts: list[str] = []

    if args.queue:
        q = queue_details(reg, state, set(args.tiers.split(',')) if args.tiers else None)
        batch = take_batch(q, args.take) if args.take else q
        print(json.dumps(batch, ensure_ascii=False, indent=1))
        if args.take:
            print(f'Lượt này {len(batch)} mục, hàng chờ còn {len(q) - len(batch)} mục sau lượt.', file=sys.stderr)
        return 0
    if args.done or args.fail:
        item_id = args.done or args.fail
        if item_id not in {i['id'] for i in reg['items']}:
            print(f'Unknown item: {item_id}', file=sys.stderr)
            return 2
        line = close(state, item_id, bool(args.done), args.note or ('cập nhật xong' if args.done else 'lỗi'), now, args.nochange and bool(args.done))
        lines.append(line)
        item = next(i for i in reg['items'] if i['id'] == item_id)
        if args.done and item['schedule'].get('material'):  # baseline for the next "moved enough?" check
            state['items'][item_id]['snapshot'] = snapshot(item, source_status())
        if args.fail and state['items'][item_id].get('stuck'):
            alerts.append(f"❌ Routine thất bại {state['items'][item_id]['attempts']} lần với {item_id}: {args.note[:200]}")
    else:
        sources = source_status()
        if args.watch:
            more, warn = run_watchers(reg, state, now, only)
            lines += more
            alerts += warn
        if args.run or args.health:
            m, warn = queue_health(reg, state, now)
            if state.get('healthAlertedOn') != now.date().isoformat() or args.health:  # mỗi ngày báo một lần
                alerts += warn
                if warn:
                    state['healthAlertedOn'] = now.date().isoformat()
            lines.append('Hàng chờ: ' + ' · '.join(f"{g} {m[g]['items']} mục (lần đầu {m[g]['firstReview']}, cũ nhất {m[g]['oldestDays']} ngày)" for g in ('B', 'C,D')))
        if args.run:
            more, warn = a_health(reg, state, now, sources)
            lines += more
            alerts += warn
        if args.run or args.prune:  # registry decision changed: drop stale entries
            lines += prune(reg, state)
        for item in reg['items']:
            if not claude_item(item) or (only and item['id'] not in only):
                continue
            st = state['items'].setdefault(item['id'], {})
            due, reason = is_due(item, st, state, now, sources)
            if not due:
                continue
            lines.append(f"→ hàng chờ [{item['tier']}] {item['id']}: {reason}")
            if args.run:
                enqueue(state, item, reason, now)

    queue = state['queue']
    summary = [f'Lịch cập nhật — {now:%d/%m/%Y %H:%M}'] + lines
    if queue:
        summary.append(f'Hàng chờ Claude: {len(queue)} mục — ' + ', '.join(q['id'] for q in queue[:10]))
    print('\n'.join(summary) if lines or queue else 'Không có mục nào đến hạn.')
    for a in alerts:
        print(a, file=sys.stderr)

    write = args.run or args.watch or args.done or args.fail or args.prune or args.health
    after = json.dumps({k: v for k, v in state.items() if k != 'updatedAt'}, sort_keys=True)
    if write and after != before:  # avoid empty commits from the twice-daily job
        state['updatedAt'] = now.isoformat(timespec='seconds')
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        REPORT.write_text('# ' + summary[0] + '\n\n' + '\n'.join(f'- {l}' for l in summary[1:]) + '\n'
                          + ('\n## Cảnh báo\n\n' + '\n'.join(f'- {a}' for a in alerts) + '\n' if alerts else ''), encoding='utf-8')
    if args.notify_file:
        notice = alerts + [l for l in lines if l.startswith('🆕')]
        if notice:
            with args.notify_file.open('a', encoding='utf-8') as fh:
                fh.write(('\n' if args.notify_file.exists() and args.notify_file.stat().st_size else '') + '\n'.join(notice) + '\n')
    return 0  # alerts never block publishing of healthy feeds


if __name__ == '__main__':
    raise SystemExit(main())
