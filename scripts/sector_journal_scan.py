#!/usr/bin/env python3
"""Nhật ký chuyên viên ngành — quét tín hiệu (11/12/2026). Mức A, không AI.

Đọc config/sector-journal.json: với mỗi chuỗi giá (data/daily-data.js) phiên mới nhất biến động ≥ ngưỡng ngày
hoặc 5 phiên ≥ ngưỡng tuần thì ghi tín hiệu; mỗi lượt cũng nhắc AI kiểm các báo cáo dự báo (outlooks) có kỳ mới.
Kết quả: updates/sector-journal-candidates.json (AI đọc theo updates/sector-journal-routine.md rồi xóa mục đã xử lý).
Trạng thái đã báo: updates/sector-journal-seen.json (mỗi chuỗi chỉ báo một lần cho mỗi ngày quan sát).
"""
import datetime as dt, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CFG, DAILY = ROOT / 'config/sector-journal.json', ROOT / 'data/daily-data.js'
CAND, SEEN = ROOT / 'updates/sector-journal-candidates.json', ROOT / 'updates/sector-journal-seen.json'

def series(text, key):
    i = text.find(f'"{key}":{{')
    if i < 0: return None
    obj, _ = json.JSONDecoder().raw_decode(text[i + len(key) + 3:])
    return [r for r in obj.get('records', []) if r.get('value') is not None]

_cache = {}
def series_file(rel, path):
    """Chuỗi trong file JSON ngành: path dạng 'blocks/commodity/series/hrc', bản ghi {date, value}."""
    if rel not in _cache:
        fp = ROOT / rel
        _cache[rel] = json.loads(fp.read_text(encoding='utf-8')) if fp.exists() else None
    o = _cache[rel]
    for k in path.strip('/').split('/'):
        if not isinstance(o, dict) or k not in o: return None
        o = o[k]
    if isinstance(o, dict) and ('records' in o or 'data' in o): o = o.get('records') or o.get('data')
    if isinstance(o, dict):  # {"2026-11": 123, ...}
        o = [{'date': k, 'value': v} for k, v in sorted(o.items()) if isinstance(v, (int, float))]
    out = []
    for x in o or []:
        if isinstance(x, (list, tuple)) and len(x) >= 2: x = {'date': x[0], 'value': x[1]}
        if isinstance(x, dict) and isinstance(x.get('value'), (int, float)): out.append(x)
    return out

def same_month_last_year(r):
    d = str(r[-1]['date']); key = f'{int(d[:4]) - 1}{d[4:7]}'
    return next((x for x in reversed(r[:-1]) if str(x['date'])[:7] == key), None)

def load(p, d):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else d

def main():
    cfg = load(CFG, {}); text = DAILY.read_text(encoding='utf-8')
    cand = load(CAND, {'items': []}); seen = load(SEEN, {})
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).isoformat(timespec='minutes')
    added = 0
    for sector, c in cfg.items():
        if sector.startswith('_'): continue
        for s in c.get('series', []):
            r = series_file(s['file'], s['path']) if s.get('file') else series(text, s['key'])
            back = s.get('back', 5)
            if not r or len(r) < back + 1: continue
            last, prev, wk = r[-1], r[-2], r[-1 - back]
            sk = f'{sector}:{s["key"]}'
            if seen.get(sk) == last['date']: continue
            if s.get('yoy'):  # số sản lượng/doanh số theo tháng có mùa vụ: chỉ so cùng kỳ năm trước
                ly = same_month_last_year(r)
                if not ly or not ly['value']: continue
                prev = wk = ly; d1 = d5 = (last['value'] / ly['value'] - 1) * 100; back = 'yoy'
            else:
                if not prev['value'] or not wk['value']: continue
                d1 = (last['value'] / prev['value'] - 1) * 100; d5 = (last['value'] / wk['value'] - 1) * 100
            if abs(d1) >= s['day'] or abs(d5) >= s['week']:
                seen[sk] = last['date']; added += 1
                cand['items'].append({'sector': sector, 'kind': 'price', 'key': s['key'], 'label': s['label'], 'unit': s['unit'],
                    'date': last['date'], 'value': last['value'], 'prev': prev, 'week_ago': wk,
                    'chg_day_pct': round(d1, 2), 'chg_5d_pct': round(d5, 2), 'back': back,
                    'freq': s.get('freq', 'd'), 'source_file': s.get('file', 'data/daily-data.js'), 'found': now})
        day = now[:10]
        if c.get('outlooks') and seen.get(f'{sector}:outlooks') != day:
            seen[f'{sector}:outlooks'] = day
            if not any(x.get('sector') == sector and x.get('kind') == 'outlooks' for x in cand['items']):
                cand['items'].append({'sector': sector, 'kind': 'outlooks', 'list': c['outlooks'], 'found': now}); added += 1
    CAND.write_text(json.dumps(cand, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    SEEN.write_text(json.dumps(seen, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'Tín hiệu mới: {added} · chờ AI: {len(cand["items"])}')

if __name__ == '__main__':
    main()
