#!/usr/bin/env python3
"""Nhật ký ngành → Cộng đồng/Premier fisc.vn (chép từ repo cổ phiếu _template/tools/community_sync.py, 18/12/2026).
Nguồn <Ngành>/journal.json; external_id = sector-<Ngành>-<id>.

Bản gốc: Đẩy ghi chú analyst sang trang Cộng đồng fisc.vn (API tích hợp, 08/12/2026).

Nguồn (18/12/2026): mục trong <MÃ>/journal.json và <MÃ>/catalyst-notes.json có tick `community: true`
(Cộng đồng) và/hoặc `premier: true` (Premier); mặc định không tick, nháp chờ duyệt không đăng.
- Cuối bài có hashtag mã + loại ghi chú (#VHC #ShortNote).
- external_id = journal-<MÃ>-<id> / catalyst-<MÃ>-<id>; gửi lại cùng mã = cập nhật bài.
- Bài đã đăng mà bỏ tick, bị xóa hay biến mất khỏi file → DELETE.
- API nhận một ảnh mỗi bài (trường `image`) và bỏ thẻ <img> trong nội dung: ghi chú có nhiều ảnh thì ghép dọc
  thành một ảnh (khung đôi giữ hai ảnh cạnh nhau); không có Pillow thì gửi ảnh đầu tiên.
- Trạng thái (mã → hash nội dung đã gửi) ở _template/updates/community-posted.json, job CI commit lại.
- COMMUNITY_API_MULTI_IMAGE=1: gửi từng ảnh riêng qua `images[]` thay vì ghép. CHỈ bật khi fisc.vn xác nhận API
  tích hợp nhận `images[]`; bật sớm thì API bỏ qua trường này và bài mất ảnh.

Biến môi trường: COMMUNITY_API_ENDPOINT (vd https://beta.fisc.vn), COMMUNITY_API_PUBLISH_KEY.
Thiếu một trong hai thì bỏ qua (không lỗi). --dry-run: chỉ in việc sẽ làm.
"""
import base64, datetime as dt, hashlib, html as html_lib, io, json, os, re, ssl, sys, time, urllib.error, urllib.request, uuid
try:
    import certifi
    CTX = ssl.create_default_context(cafile=certifi.where())
except Exception:
    CTX = ssl.create_default_context()
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from community_html import convert

ROOT = Path(__file__).resolve().parents[1]
UPD = ROOT / 'updates'
STATE = UPD / 'community-posted.json'
AUTHORS = UPD / 'community-authors.json'
KINDS = (('journal.json', 'sector'),)
SITE_URL = 'https://pages.fisc.vn/finsuccess/AI-dashboard-masterplan/'
TAGS = {'sector': {'note': 'ShortNote', 'data': 'SốLiệuNgành', 'outlook': 'BáoCáo', 'rumor': 'TinĐồn', 'weekly': 'TổngHợpTuần'},
        'journal': {'note': 'ShortNote', 'other': 'ShortNote', 'meeting': 'AnalystMeeting', 'rumor': 'TinĐồn',
                    'kqkd': 'KQKD', 'report': 'BáoCáo'},
        'catalyst': {'catalyst': 'Catalyst', 'watch': 'ĐiểmCầnTheoDõi', 'risk': 'RủiRo', 'other': 'Catalyst'}}
IMG = re.compile(r'<img\b[^>]*?\bsrc="data:(image/(?:jpeg|png|gif|webp));base64,([^"]+)"[^>]*>', re.I)

MULTI = os.environ.get('COMMUNITY_API_MULTI_IMAGE') == '1'


def split_images(html):
    """Từng ảnh riêng, đúng thứ tự. Lưới nhiều ảnh của Cộng đồng cắt ô 4:3 nên thêm nền trắng cho đủ 4:3,
    để bảng và biểu đồ không bị cắt mép."""
    raw = [(m.group(1).lower(), base64.b64decode(m.group(2))) for m in IMG.finditer(html)]
    if len(raw) < 2:
        return raw
    from PIL import Image
    out = []
    for _, data in raw:
        im = Image.open(io.BytesIO(data)).convert('RGBA')
        im.thumbnail((2000, 2000), Image.LANCZOS)
        W, H = max(im.width, round(im.height * 4 / 3)), max(im.height, round(im.width * 3 / 4))
        flat = Image.new('RGB', (W, H), 'white')
        flat.paste(im, ((W - im.width) // 2, (H - im.height) // 2), im.getchannel('A'))
        b = io.BytesIO()
        flat.save(b, 'JPEG', quality=88)
        out.append(('image/jpeg', b.getvalue()))
    return out


def wanted(e, kind='journal'):
    """Mục này có lên Cộng đồng không (build_stock_site.py dùng chung cho journal-feed.json)."""
    if not e.get('id') or e.get('deleted') or e.get('status') == 'draft':   # nháp chờ duyệt
        return False
    # 18/12/2026: chỉ đăng khi analyst tick Cộng đồng hoặc Premier (không còn tự đăng Nhật ký).
    return bool(e.get('community') or e.get('premier'))


def pick_image(html):
    """Một ảnh cho cả bài: 1 ảnh → giữ nguyên; nhiều ảnh → ghép dọc, hai ảnh của khung đôi nằm cạnh nhau."""
    ms = list(IMG.finditer(html))
    if not ms:
        return None
    first = (ms[0].group(1).lower(), base64.b64decode(ms[0].group(2)))
    if len(ms) == 1:
        return first
    try:
        from PIL import Image
        rows, pair_left = [], 0
        pos = 0
        for m in ms:
            fr = re.findall(r'data-fr="([12])"', html[pos:m.start()])
            pos = m.end()
            im = Image.open(io.BytesIO(base64.b64decode(m.group(2)))).convert('RGBA')
            flat = Image.new('RGB', im.size, 'white')
            flat.paste(im, mask=im.getchannel('A'))
            if fr:
                pair_left = 2 if fr[-1] == '2' else 0
            if pair_left == 1:
                rows[-1].append(flat)
            else:
                rows.append([flat])
            pair_left = max(0, pair_left - 1)
        W, GAP, done = 1400, 16, []
        for r in rows:
            ratio = sum(i.width / i.height for i in r)
            h = max(1, round((W - GAP * (len(r) - 1)) / ratio))
            row, x = Image.new('RGB', (W, h), 'white'), 0
            for i in r:
                w = max(1, round(h * i.width / i.height))
                row.paste(i.resize((w, h), Image.LANCZOS), (x, 0))
                x += w + GAP
            done.append(row)
        out = Image.new('RGB', (W, sum(r.height for r in done) + GAP * (len(done) - 1)), 'white')
        y = 0
        for r in done:
            out.paste(r, (0, y))
            y += r.height + GAP
        out.thumbnail((1400, 8000))
        b = io.BytesIO()
        out.save(b, 'JPEG', quality=85)
        return 'image/jpeg', b.getvalue()
    except Exception as ex:
        print(f'  không ghép được ảnh ({ex}), gửi ảnh đầu tiên')
        return first


def desired(authors):
    out, skipped = {}, []
    for fname, kind in KINDS:
        for p in sorted(ROOT.glob('*/' + fname)):
            try:
                doc = json.loads(p.read_text(encoding='utf-8'))
            except Exception:
                continue
            tk = doc.get('sector') or p.parent.name
            for e in doc.get('entries') or []:
                if not wanted(e, kind):
                    continue
                ext = f'{kind}-{tk}-{e["id"]}'
                name = (e.get('author') or '').strip()
                # Chỉ bài không ghi người viết / ghi 'FinSuccess' mới dùng _default;
                # tên có mà chưa map email thì bỏ qua, không gán nhầm sang người khác.
                email = authors.get(name) if name else authors.get('_default')
                if not email:
                    skipped.append(f'{ext} (chưa có email cho "{name or "trống"}")')
                    continue
                html = e.get('bodyHtml') or ''.join(f'<p>{l}</p>' for l in
                       (e.get('body') or '').replace('&', '&amp;').replace('<', '&lt;').split('\n'))
                one = None if MULTI else pick_image(html)
                images = split_images(html) if MULTI else [one] if one else []
                html = re.sub(r'<img\b[^>]*>', '', html)
                if e.get('bodyHtml'):
                    html = convert(html)  # giữ định dạng Nhật ký theo thẻ Cộng đồng nhận
                if re.match(r'https://', e.get('reportUrl') or ''):
                    html += f'<p><a href="{html_lib.escape(e["reportUrl"])}">Đọc báo cáo đầy đủ →</a></p>'
                for a in e.get('attach') or []:   # tài liệu đính kèm: file HTML thì trỏ về ghi chú trên dashboard
                    f = a.get('f') or ''
                    page = SITE_URL + tk + '/'
                    u = a.get('u') or (page if f.endswith('.txt') else SITE_URL + 'note-files/' + f.replace('/note-files/', '/', 1))
                    if u.startswith('https://'):
                        html += f'<p><a href="{html_lib.escape(u)}">{html_lib.escape(a.get("n") or "Tài liệu đính kèm")} →</a></p>'
                tag = TAGS[kind].get(e.get('type'), 'Catalyst' if kind == 'catalyst' else 'ShortNote')
                content = html + f'<p>#Ngành{tk.replace("-", "")} #{tag}</p>'
                title = (e.get('title') or f'Ngành {tk} {e.get("date", "")}').strip()
                if e.get('type') == 'rumor':
                    title = '[Chưa xác minh] ' + title
                if len(content) > 16000:
                    skipped.append(f'{ext} (nội dung {len(content)} ký tự > 16.000)')
                    continue
                item = {'external_id': ext, 'author_email': email, 'title': title[:255], 'content': content}
                # Premier: chờ slug kênh từ fisc.vn (docs/COMMUNITY_API.md). Chưa có thì bài Premier không gửi;
                # bài Cộng đồng gửi như cũ, không kèm `channels` (gửi slug sai → 422 cả bài, lỗi 18/12/2026).
                PREMIER_SLUG = None
                if e.get('premier') and PREMIER_SLUG:
                    item['channels'] = [PREMIER_SLUG]
                elif not e.get('community'):
                    skipped.append(f'{ext} (Premier: chờ slug kênh từ fisc.vn)')
                    continue
                h = hashlib.sha256(json.dumps(item, ensure_ascii=False).encode()
                                   + b''.join(d for _, d in images)).hexdigest()[:16]
                out[ext] = (item, images, h)
    return out, skipped


def call(method, url, key, body=None, ctype=None):
    for attempt in range(4):
        req = urllib.request.Request(url, data=body, method=method,
                                     headers={'X-Api-Key': key, 'Accept': 'application/json',
                                              **({'Content-Type': ctype} if ctype else {})})
        try:
            with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
                return r.status, r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 3:
                time.sleep(int(e.headers.get('Retry-After') or 30) + 1)
                continue
            return e.code, e.read().decode('utf-8', 'replace')
        except urllib.error.URLError as e:
            return 0, str(e)
    return 429, ''


def multipart(fields, images):
    b = uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for n, image in enumerate(images, 1):
        name = 'images[]' if MULTI else 'image'
        ext = image[0].split('/')[1].replace('jpeg', 'jpg')
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{name}"; filename="note-{n}.{ext}"\r\n'
                     f'Content-Type: {image[0]}\r\n\r\n'.encode() + image[1] + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    return b''.join(parts), f'multipart/form-data; boundary={b}'


def main():
    dry = '--dry-run' in sys.argv
    endpoint = (os.environ.get('COMMUNITY_API_ENDPOINT') or '').rstrip('/')
    key = os.environ.get('COMMUNITY_API_PUBLISH_KEY') or ''
    if not dry and not (endpoint and key):
        print('Community sync: chưa có COMMUNITY_API_ENDPOINT/KEY, bỏ qua.')
        return 0
    base = endpoint + '/api/integrations/community/posts'
    if not dry:   # kiểm key: gỡ một bài không tồn tại → 404 = key đúng, 401/403 = key/endpoint sai
        code, _ = call('DELETE', f'{base}/sector-ping-check', key)
        print(f'Kiểm key {endpoint}: HTTP {code}' + (' (key đúng)' if code == 404 else ' (key hoặc endpoint sai)' if code in (401, 403) else ''))
    authors = json.loads(AUTHORS.read_text(encoding='utf-8'))
    state_all = json.loads(STATE.read_text(encoding='utf-8')) if STATE.exists() else {}
    state = state_all.setdefault(endpoint or 'dry-run', {})
    want, skipped = desired(authors)
    errors = 0
    for ext, (item, images, h) in want.items():
        prev = state.get(ext)
        if prev and prev.get('hash') == h:
            continue
        fields = dict(item)
        if not images and prev and prev.get('image'):
            fields['delete_image'] = '1'
        print(('Cập nhật ' if prev else 'Đăng ') + ext)
        if dry:
            continue
        body, ctype = multipart(fields, images)
        code, txt = call('POST', base, key, body, ctype)
        if code in (200, 201):
            d = json.loads(txt).get('data') or {}
            state[ext] = {'hash': h, 'image': bool(images), 'id': d.get('id'), 'url': d.get('url')}
        else:
            errors += 1
            print(f'  lỗi {code}: {txt[:300]}')
    for ext in [x for x in state if x not in want]:
        print('Gỡ ' + ext)
        if dry:
            continue
        code, txt = call('DELETE', f'{base}/{ext}', key)
        if code in (200, 404):
            state.pop(ext)
        else:
            errors += 1
            print(f'  lỗi {code}: {txt[:300]}')
    for s in skipped:
        print('Bỏ qua ' + s)
    if not dry:
        STATE.write_text(json.dumps(state_all, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
    print(f'Community sync: {len(want)} bài cần có, {errors} lỗi, {len(skipped)} bỏ qua.')
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
