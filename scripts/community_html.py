"""Chuyển bodyHtml của Nhật ký/Catalyst sang HTML mà API Cộng đồng fisc.vn nhận, giữ định dạng hiển thị.

Cộng đồng chỉ nhận: p, br, strong/b, em/i, u, s, h2–h4, blockquote, ol/ul/li, a href,
span style (color, background-color), p style (text-align). Trình soạn Nhật ký sinh thêm div, font,
span style font-weight/font-style/text-decoration/text-transform/font-size, sub/sup, img.
- CSS của fisc.vn xóa kiểu mặc định của h2–h4 (thành chữ thường) và ul/ol (mất dấu đầu dòng), p cách nhau 10px
  (đo trên bài thật 30/12/2026). Vì vậy: tiêu đề → đoạn đậm màu navy như Nhật ký; li → dòng có "•" hoặc số thứ tự;
  các dòng div, li, hàng bảng liền nhau gộp vào một p, ngắt bằng br để không bị giãn dòng.
- div giữ text-align; p lồng nhau được làm phẳng.
- span đậm/nghiêng/gạch → strong/em/u/s; màu chữ/nền giữ trong span; font color → span.
- text-transform uppercase/lowercase → đổi chữ thật; font-size không có tương đương → bỏ.
- img bị bỏ (ảnh gửi riêng qua trường image).
- Cộng đồng không nhận bảng: mỗi hàng thành một dòng, các ô cách nhau bằng " | ", ô tiêu đề in đậm.
- Khoảng trắng gộp như trình duyệt.
"""
import re
from html import escape
from html.parser import HTMLParser

INLINE_KEEP = {'strong', 'b', 'em', 'i', 'u', 's', 'br', 'a'}
BLOCK_KEEP = {'blockquote'}
HEADS = {'h1', 'h2', 'h3', 'h4', 'h5', 'h6'}
HEAD_COLOR = '#243878'          # màu tiêu đề của Nhật ký (.fsj-body h3/h4)
NOBOLD = ('', '')               # font-weight: normal bên trong tiêu đề/chữ đậm → bỏ đậm
LINE, LIST, TABLE = '\x01', '\x02', '\x03'   # đánh dấu <p> là dòng không có lề, gộp ở _join_lines
VOID = {'br', 'img'}


def _style(s):
    out = {}
    for d in (s or '').split(';'):
        if ':' in d:
            k, v = d.split(':', 1)
            out[k.strip().lower()] = v.strip()
    return out


class _Conv(HTMLParser):
    """Khối (p, li, h, blockquote, ul/ol) xuất thẳng; định dạng chữ (đậm, màu, link…) giữ trong ngăn xếp
    và chỉ mở quanh từng đoạn chữ, đóng lại ở ranh giới khối → HTML luôn lồng đúng."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.stack, self.emitted, self.p_open, self.cells = [], [], [], False, 0
        self.lists = []     # [thẻ, số thứ tự] của các danh sách đang mở

    def _wraps(self):
        out = []
        for _, ws, _, _ in self.stack:
            for w in ws:
                if w is NOBOLD:
                    out = [x for x in out if x[0] not in ('<strong>', '<b>')]
                else:
                    out.append(w)
        return out

    def _open_p(self, mark='', align=None):
        self._close_p()
        self.out.append(f'<p{mark} style="text-align: {align}">' if align in ('left', 'center', 'right', 'justify')
                        else f'<p{mark}>')
        self.p_open = True

    def _close_inline(self):
        for o, c in reversed(self.emitted):
            self.out.append(c)
        self.emitted = []

    def _close_p(self):
        self._close_inline()
        if self.p_open:
            self.out.append('</p>')
            self.p_open = False

    def _in_block(self):
        return any(t in BLOCK_KEEP for t, _, _, _ in self.stack)

    def _ensure(self):
        if not self.p_open and not self._in_block():
            self._open_p(LIST if self.lists else LINE)
        want = self._wraps()
        k = 0
        while k < len(self.emitted) and k < len(want) and self.emitted[k] is want[k]:
            k += 1
        for o, c in reversed(self.emitted[k:]):
            self.out.append(c)
        self.emitted = self.emitted[:k]
        for w in want[k:]:
            self.out.append(w[0])
            self.emitted.append(w)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        st = _style(a.get('style'))
        if tag == 'img':
            return
        if tag == 'br':
            self._ensure()
            self.out.append('<br>')
            return
        block, ws = None, []
        if tag == 'li' and not self.lists:
            tag = 'p'  # li lạc ngoài danh sách → đoạn thường, như trình duyệt hiển thị gần đúng
        inside = any(t in ('td', 'th', 'li') for t, *_ in self.stack)
        if tag in HEADS:
            ws.append(('<strong>', '</strong>'))
        if tag in ('div', 'p') and inside:   # div/p trong ô bảng, trong li không tách đoạn
            if self.stack[-1][0] == 'li' and self.p_open and not re.search(r'(<p[^>]*>|•\s|\d\.\s)$', self.out[-1]):
                self._close_inline()
                self.out.append('<br>')
            tag = 'cell'
        if tag in ('td', 'th'):
            self._close_inline()
            if self.cells:
                self._ensure()
                self.out.append(' | ')
            self.cells += 1
        if tag in ('ul', 'ol'):
            self._close_p()
            self.lists.append([tag, 0])
        elif tag == 'li':
            self._open_p(LIST)
            self.lists[-1][1] += 1
            self.out.append('\xa0' * 4 * (len(self.lists) - 1)
                            + (f'{self.lists[-1][1]}. ' if self.lists[-1][0] == 'ol' else '• '))
            block = 'P'
        elif tag == 'tr':
            self.cells = 0
            self._open_p(TABLE)
            block = 'P'
        elif tag in ('div', 'p') or (tag in HEADS and not inside):
            self._open_p(LINE if tag == 'div' else '', st.get('text-align'))
            block = 'P'
            if tag in HEADS:
                ws.append((f'<span style="color: {HEAD_COLOR}">', '</span>'))
        elif tag in BLOCK_KEEP:
            self._close_p()
            self.out.append(f'<{tag}>')
            block = f'</{tag}>'
        if tag == 'th':
            ws.append(('<strong>', '</strong>'))
        if tag == 'a' and re.match(r'^https?://', a.get('href') or ''):
            ws.append((f'<a href="{escape(a["href"])}">', '</a>'))
        elif tag in ('strong', 'b', 'em', 'i', 'u', 's'):
            ws.append((f'<{tag}>', f'</{tag}>'))
        elif tag == 'strike':
            ws.append(('<s>', '</s>'))
        if tag == 'font' and a.get('color'):
            st.setdefault('color', a['color'])
        fw = st.get('font-weight', '')
        if fw in ('bold', 'bolder') or (fw.isdigit() and int(fw) >= 600):
            ws.append(('<strong>', '</strong>'))
        elif fw in ('normal', 'lighter') or (fw.isdigit() and int(fw) < 600):
            ws.append(NOBOLD)
        if st.get('font-style') == 'italic':
            ws.append(('<em>', '</em>'))
        td = st.get('text-decoration-line', '') + ' ' + st.get('text-decoration', '')
        if 'underline' in td:
            ws.append(('<u>', '</u>'))
        if 'line-through' in td:
            ws.append(('<s>', '</s>'))
        col = [f'{k}: {st[k]}' for k in ('color', 'background-color') if st.get(k) and not re.search(r'[<>"]|url', st[k], re.I)]
        if col:
            ws.append((f'<span style="{escape("; ".join(col))}">', '</span>'))
        tt = st.get('text-transform')
        self.stack.append((tag, ws, block, tt if tt in ('uppercase', 'lowercase') else None))

    def handle_endtag(self, tag):
        if tag == 'li' and not self.lists:
            tag = 'p'
        if tag in ('div', 'p') and any(t == 'cell' for t, *_ in self.stack):
            tag = 'cell'
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for t, ws, block, _ in reversed(self.stack[i:]):
                    if t in ('ul', 'ol'):
                        self._close_p()
                        self.lists.pop()
                    if block == 'P':
                        self._close_p()
                    elif block:
                        self._close_inline()
                        self.out.append(block)
                del self.stack[i:]
                return

    def handle_data(self, data):
        txt = re.sub(r'\s+', ' ', data.replace('\xa0', ' '))
        if not txt.strip() and not self.p_open and not self.emitted:
            return
        self._ensure()
        mode = next((m for *_, m in reversed(self.stack) if m), None)
        if mode == 'uppercase':
            txt = txt.upper()
        elif mode == 'lowercase':
            txt = txt.lower()
        self.out.append(escape(txt, quote=False))


def _join_lines(s):
    """Gộp các <p> cùng loại dòng (div / li / hàng bảng) đứng liền nhau thành một <p>, ngắt bằng <br>."""
    out, last = [], None          # last = (loại dòng + căn lề) của <p> vừa ghi, None nếu không gộp được
    for m in re.finditer(r'<p([\x01-\x03]?)([^>]*)>(.*?)</p>|(<[^>]+>|[^<]+)', s, re.S):
        if m.group(4):
            out.append(m.group(4))
            last = None
            continue
        mark, attr, body = m.group(1), m.group(2), m.group(3)
        if mark:
            body = re.sub(r'<br>\s*((?:</\w+>)*)\s*$', r'\1', body)      # br cuối dòng không tạo thêm dòng, như trình duyệt
            if last == mark + attr:
                out[-1] = out[-1][:-4] + '<br>' + body.strip(' ') + '</p>'
                continue
        out.append(f'<p{attr}>{body.strip(" ")}</p>')
        last = mark + attr if mark else None
    return ''.join(out)


def convert(html):
    c = _Conv()
    c.feed(html or '')
    c.close()
    c._close_p()
    s = ''.join(c.out)
    for _ in range(3):
        s = re.sub(r'<(strong|em|u|s|span)[^>]*>\s*</\1>', '', s)
        s = re.sub(r'<p[^>]*>\s*</p>', '', s)
    s = _join_lines(s)
    s = re.sub(r'(?:<br>\s*){3,}', '<br><br>', s)
    s = re.sub(r'(<p[^>]*>)(?:\s*<br>)+(?!\s*</p>)', r'\1', s)       # dòng trống đầu/cuối đoạn đã có lề của p
    s = re.sub(r'(?<!>)(?:<br>\s*)+</p>', '</p>', s)
    s = re.sub(r'<p[^>]*></p>', '', s)
    s = re.sub(r'(?:<p[^>]*>(?:\s|<br>)*</p>)+$', '', s.strip())     # bỏ đoạn trống cuối bài
    return s.strip()
