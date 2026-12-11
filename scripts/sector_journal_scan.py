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
    r = o.get('records') or o.get('data') or [] if isinstance(o, dict) else []
    return [x for x in r if isinstance(x, dict) and x.get('value') is not None]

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
            d1 = (last['value'] / prev['value'] - 1) * 100; d5 = (last['value'] / wk['value'] - 1) * 100
            sk = f'{sector}:{s["key"]}'
            if seen.get(sk) == last['date']: continue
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
