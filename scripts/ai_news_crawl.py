#!/usr/bin/env python3
"""Bot cập nhật tab "Chủ đề nóng" của các dashboard ngành bằng Claude API (web search + web fetch).

Chạy hằng ngày 08:00 (GitLab schedule, biến JOB=ai-news). Mỗi ngành: Claude tìm tin mới từ ngày
updated_at của feed, mở bài kiểm ngày đăng, trả về JSON (bài gốc → sự kiện → chủ đề). Script ghép
vào feed (bỏ trùng url), chạy đúng script kiểm/dựng hiện có của ngành; lỗi thì trả feed về như cũ.

    ANTHROPIC_API_KEY=... python scripts/ai_news_crawl.py            # mọi ngành
    python scripts/ai_news_crawl.py --only steel,oil --dry-run        # thử, không ghi
    python scripts/ai_news_crawl.py --workers 6 --since-days 3

Viễn thông chưa có: tin nằm trong data/telecom/policy.json (khuôn khác). Không ghi khóa API vào file/log. Báo cáo ngắn in ra stdout (và ghi .notify.txt nếu có --notify-file).
"""
import argparse
import ast
import concurrent.futures as cf
import json
import re
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

import anthropic

ROOT = Path(__file__).resolve().parents[1]
MODEL = 'claude-opus-5-5'

# key: (nhãn ngành, feed JSON, lệnh kiểm/dựng sau khi ghép, file khai CATEGORIES/SEGMENTS)
SECTORS = {
    'power': ('Điện', 'data/power/news.json', ['scripts/update_power_news.py'], 'scripts/update_power_news.py'),
    'kcn': ('Bất động sản khu công nghiệp', 'data/kcn/news.json', ['scripts/update_kcn_news.py'], 'scripts/update_kcn_news.py'),
    'oil': ('Dầu khí', 'data/oil/news.json', ['scripts/build_oil_news.py'], None),
    'chloralkali': ('Xút - clo (hóa chất)', 'data/chloralkali/news.json', ['scripts/build_chloralkali.py'], None),
    'fertilizer': ('Phân bón', 'data/fertilizer/news.json', ['scripts/build_fertilizer_news.py'], None),
    'construction': ('Xây dựng, đầu tư công & vật liệu xây dựng', 'data/construction/hub.json', ['scripts/build_construction_hub.py'], None),
    'steel': ('Thép', 'data/steel/news.json', ['scripts/build_steel_news.py'], None),
    'plastic': ('Nhựa', 'data/plastic/news.json', ['scripts/build_plastic_news.py'], None),
    'rubber': ('Cao su', 'data/rubber/news.json', ['scripts/build_rubber_news.py'], None),
    'realestate': ('Bất động sản dân cư', 'data/realestate/news.json', ['scripts/build_realestate_news.py'], None),
    'port': ('Cảng biển', 'data/port/news.json', ['scripts/build_port_news.py'], None),
    'shipping': ('Vận tải biển', 'data/shipping/news.json', ['scripts/build_shipping_news.py'], None),
    'seafood': ('Thủy sản (cá tra, tôm)', 'data/seafood/news.json', ['scripts/build_seafood_news.py'], None),
    'agri': ('Nông nghiệp (gạo, cà phê, hồ tiêu...)', 'data/agri/news.json', ['scripts/build_agri_news.py'], None),
    'livestock': ('Chăn nuôi', 'data/livestock/news.json', ['scripts/build_livestock_news.py'], None),
    'sugar': ('Đường', 'data/sugar/news.json', ['scripts/build_sugar_news.py'], None),
    'retail': ('Bán lẻ', 'data/retail/news.json', ['scripts/build_retail_news.py'], None),
    'beer': ('Bia', 'data/beer/news.json', ['scripts/build_beer_news.py'], None),
    'dairy': ('Sữa', 'data/dairy/news.json', ['scripts/build_dairy_news.py'], None),
    'textile': ('Dệt may', 'data/textile/news.json', ['scripts/build_textile_news.py'], None),
    'pharma': ('Dược & y tế', 'data/pharma/news.json', ['scripts/build_pharma_news.py'], None),
    'aviation': ('Hàng không', 'data/aviation/news.json', ['scripts/build_aviation_news.py'], None),
    'auto': ('Ô tô - xe máy', 'data/auto/news.json', ['scripts/build_auto_news.py'], None),
}

SYSTEM = """Bạn là chuyên viên phân tích ngành của một công ty chứng khoán Việt Nam, cập nhật tab "Chủ đề nóng" của dashboard ngành cho nhà đầu tư.
Nhiệm vụ: tìm TIN MỚI trong khoảng ngày được giao, quan trọng với lợi nhuận doanh nghiệp niêm yết hoặc định giá ngành (giá bán/giá đầu vào, cung cầu, chính sách/thuế/phòng vệ thương mại, kết quả kinh doanh và kế hoạch của doanh nghiệp niêm yết, dự án lớn).
Quy tắc bắt buộc:
- Chỉ dùng bài bạn ĐÃ MỞ bằng web_fetch và đọc được ngày đăng trên trang; ngày đăng phải nằm trong khoảng được giao. url https.
- Nguồn uy tín: báo chính thống Việt Nam, cơ quan nhà nước, hiệp hội ngành, doanh nghiệp tự công bố, Reuters/Bloomberg/hãng tin ngành. Không dùng trang chép lại, diễn đàn, mạng xã hội.
- Không bịa số. key_figures chỉ chứa số có trong bài. Không suy đoán.
- Không lặp sự kiện đã có (danh sách url/tiêu đề đã có được cung cấp).
- Viết tiếng Việt, ngắn: summary 1–2 câu; new_information nêu điều mới; impact là hàm ý cho lợi nhuận/giá cổ phiếu, ngắn.
- Không có tin đủ chuẩn thì trả mảng rỗng. Ít mà chắc hơn nhiều mà yếu (tối đa 6 sự kiện).
Cuối cùng chỉ trả về MỘT khối ```json ... ``` đúng khuôn được giao, không thêm chữ nào khác sau nó."""


def literal_set(src_file, name):
    if not src_file:
        return None
    tree = ast.parse((ROOT / src_file).read_text(encoding='utf-8'))
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == name for t in node.targets):
            try:
                return sorted(ast.literal_eval(node.value))
            except ValueError:
                return None
    return None


def feed_brief(feed, today, since):
    topics = [{'id': t['id'], 'title': t['title'], 'next_check': t.get('next_check', '')} for t in feed.get('topics', [])]
    arts = {a['id']: a for a in feed.get('articles', [])}
    seen = [{'title': e['title'], 'url': [arts[i]['url'] for i in e.get('article_ids', []) if i in arts]}
            for e in feed.get('events', [])][-60:]
    sample = feed['events'][-1] if feed.get('events') else {}
    sample_art = arts.get((sample.get('article_ids') or [None])[0], {})
    return topics, seen, sample, sample_art


def build_prompt(key, label, feed, today, since):
    _, _, _, cat_file = SECTORS[key]
    builder = SECTORS[key][2][0]
    cats = literal_set(cat_file or builder, 'CATEGORIES')
    segs = literal_set(builder, 'SEGMENTS')
    topics, seen, sample, sample_art = feed_brief(feed, today, since)
    shape = {
        'articles': [{'id': 'n1', 'source_name': '...', 'title': '...', 'url': 'https://...', 'published_at': 'YYYY-MM-DD'}],
        'events': [{k: v for k, v in sample.items() if k != 'id'} | {'id': 'e1', 'article_ids': ['n1'], 'topic_ids': ['<id chủ đề có sẵn hoặc mới>']}],
        'new_topics': [{'id': 't_new1', 'title': '...', 'background': '...', 'next_check': '...'}],
        'topic_updates': [{'id': '<id chủ đề có sẵn>', 'next_check': '...'}],
    }
    return f"""Ngành: {label}. Hôm nay {today.isoformat()}. Khoảng ngày tin: {since.isoformat()} → {today.isoformat()}.
Danh mục category hợp lệ: {cats or 'giữ như ví dụ'}.{' Segment hợp lệ: ' + str(segs) + '.' if segs else ''}
importance: 1–3 (3 = ảnh hưởng lớn tới lợi nhuận ngành). event_date YYYY-MM-DD.
Chủ đề hiện có (gắn sự kiện vào đây khi hợp; chỉ tạo chủ đề mới khi thật sự là chủ đề mới nổi, kèm background và next_check):
{json.dumps(topics, ensure_ascii=False)}
Sự kiện đã có (đừng lặp):
{json.dumps(seen, ensure_ascii=False)}
Ví dụ một sự kiện hiện có (theo đúng các trường này): {json.dumps(sample, ensure_ascii=False)}
Ví dụ một bài gốc: {json.dumps(sample_art, ensure_ascii=False)}
Khuôn trả về (id tạm tùy ý, script sẽ đổi id): {json.dumps(shape, ensure_ascii=False)}"""


def ask_claude(client, prompt):
    tools = [
        {'type': 'web_search_20260318', 'name': 'web_search', 'max_uses': 8, 'user_location': {'type': 'approximate', 'country': 'VN', 'timezone': 'Asia/Ho_Chi_Minh'}},
        {'type': 'web_fetch_20260318', 'name': 'web_fetch', 'max_uses': 12},
    ]
    messages = [{'role': 'user', 'content': prompt}]
    container = None
    for _ in range(6):
        kw = {'container': container} if container else {}
        with client.messages.stream(model=MODEL, max_tokens=32000, system=SYSTEM, tools=tools,
                                    output_config={'effort': 'medium'}, messages=messages, **kw) as stream:
            resp = stream.get_final_message()
        if getattr(resp, 'container', None):
            container = resp.container.id
        if resp.stop_reason != 'pause_turn':
            break
        messages.append({'role': 'assistant', 'content': resp.content})
    if resp.stop_reason == 'refusal':
        raise RuntimeError('model refused')
    if resp.stop_reason == 'pause_turn':
        raise RuntimeError('turn still paused after resumes')
    text = ''.join(b.text for b in resp.content if b.type == 'text')
    m = re.findall(r'```json\s*(\{.*?\})\s*```', text, re.S)
    if not m:
        raise RuntimeError('không thấy khối JSON trong trả lời')
    return json.loads(m[-1])


def merge(feed, batch, key, today, since):
    """Ghép batch vào feed: bỏ bài trùng url/ngoài khoảng ngày, đổi id ổn định, giữ sự kiện có ≥1 bài hợp lệ."""
    tag = today.strftime('%y%m%d')
    urls = {a['url'] for a in feed['articles']}
    topic_ids = {t['id'] for t in feed['topics']}
    amap, added_a = {}, []
    for i, a in enumerate(batch.get('articles', [])):
        url, pub = a.get('url', ''), a.get('published_at', '')
        if not url.startswith('https://') or url in urls or not re.match(r'^\d{4}-\d{2}-\d{2}$', pub or ''):
            continue
        if not (since.isoformat() <= pub <= today.isoformat()):
            continue
        nid = f'ai{tag}a{i + 1}'
        amap[a['id']] = nid
        urls.add(url)
        added_a.append({'id': nid, 'source_name': a['source_name'], 'title': a['title'], 'url': url, 'published_at': pub})
    tmap, added_t = {}, []
    for i, t in enumerate(batch.get('new_topics', [])):
        if all(t.get(k, '').strip() for k in ('title', 'background', 'next_check')):
            nid = f'ai{tag}t{i + 1}'
            tmap[t['id']] = nid
            added_t.append({'id': nid, 'title': t['title'], 'background': t['background'], 'next_check': t['next_check']})
    added_e = []
    for i, e in enumerate(batch.get('events', [])):
        arts = [amap[x] for x in e.get('article_ids', []) if x in amap]
        tops = [tmap.get(x, x) for x in e.get('topic_ids', []) if tmap.get(x, x) in topic_ids | set(tmap.values())]
        if not arts or not tops:
            continue
        added_e.append(dict(e, id=f'ai{tag}e{i + 1}', article_ids=arts, topic_ids=tops))
    used_t = {t for e in added_e for t in e['topic_ids']}
    added_t = [t for t in added_t if t['id'] in used_t]
    for u in batch.get('topic_updates', []):
        for t in feed['topics']:
            if t['id'] == u.get('id') and u.get('next_check', '').strip():
                t['next_check'] = u['next_check']
    if added_e:
        feed['articles'] += added_a
        feed['topics'] += added_t
        feed['events'] += added_e
        feed['updated_at'] = today.isoformat()
    return len(added_e), len(added_t)


def run_sector(key, args, today):
    label, feed_path, cmd, _ = SECTORS[key]
    path = ROOT / feed_path
    original = path.read_text(encoding='utf-8')
    feed = json.loads(original)
    last = date.fromisoformat(feed.get('updated_at', today.isoformat()))
    since = max(last - timedelta(days=1), today - timedelta(days=args.max_days))
    since = min(since, today - timedelta(days=args.since_days))
    client = anthropic.Anthropic()
    try:
        batch = ask_claude(client, build_prompt(key, label, feed, today, since))
    except (anthropic.APIError, RuntimeError, json.JSONDecodeError) as e:
        return key, f'lỗi gọi Claude: {type(e).__name__}: {str(e)[:200]}'
    n_e, n_t = merge(feed, batch, key, today, since)
    if not n_e:
        return key, 'không có tin mới đủ chuẩn'
    if args.dry_run:
        return key, f'(dry-run) +{n_e} sự kiện, +{n_t} chủ đề'
    m = re.match(r'\{\n( +)', original)
    indent = len(m.group(1)) if m else 1
    path.write_text(json.dumps(feed, ensure_ascii=False, indent=indent) + '\n', encoding='utf-8', newline='\n')
    r = subprocess.run([sys.executable, *cmd], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        path.write_text(original, encoding='utf-8', newline='\n')
        return key, f'kiểm không đạt, giữ feed cũ: {(r.stderr or r.stdout).strip()[-300:]}'
    return key, f'+{n_e} sự kiện, +{n_t} chủ đề'


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--only', default='', help='danh sách key, cách nhau dấu phẩy')
    ap.add_argument('--workers', type=int, default=6)
    ap.add_argument('--since-days', type=int, default=2, help='luôn quét ít nhất N ngày gần nhất')
    ap.add_argument('--max-days', type=int, default=14, help='không quét xa hơn N ngày')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--notify-file', type=Path)
    args = ap.parse_args()
    keys = [k for k in (args.only.split(',') if args.only else SECTORS) if k]
    unknown = set(keys) - set(SECTORS)
    if unknown:
        ap.error(f'key không có: {sorted(unknown)}')
    today = date.today()
    with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
        results = dict(ex.map(lambda k: run_sector(k, args, today), keys))
    lines = [f'{SECTORS[k][0]}: {results[k]}' for k in keys]
    report = f'Chủ đề nóng {today.isoformat()}\n' + '\n'.join(lines)
    print(report)
    if args.notify_file:
        args.notify_file.write_text(report + '\n', encoding='utf-8')
    changed = [k for k in keys if results[k].startswith('+')]
    print('CHANGED=' + ','.join(changed))


if __name__ == '__main__':
    main()
