"""Chuyển bodyHtml của Nhật ký/Catalyst sang HTML mà API Cộng đồng fisc.vn nhận, giữ định dạng hiển thị.

Cộng đồng chỉ nhận: p, br, strong/b, em/i, u, s, h2–h4, blockquote, ol/ul/li, a href,
span style (color, background-color), p style (text-align). Trình soạn Nhật ký sinh thêm div, font,
span style font-weight/font-style/text-decoration/text-transform/font-size, sub/sup, img.
- div → p (giữ text-align); p lồng nhau được làm phẳng.
- span đậm/nghiêng/gạch → strong/em/u/s; màu chữ/nền giữ trong span; font color → span.
- text-transform uppercase/lowercase → đổi chữ thật; font-size không có tương đương → bỏ.
- img bị bỏ (ảnh gửi riêng qua trường image).
- Cộng đồng không nhận bảng: mỗi hàng thành một đoạn, các ô cách nhau bằng " | ", ô tiêu đề in đậm.
- Khoảng trắng gộp như trình duyệt.
"""
import re
from html import escape
from html.parser import HTMLParser

INLINE_KEEP = {'strong', 'b', 'em', 'i', 'u', 's', 'br', 'a'}
BLOCK_KEEP = {'h2', 'h3', 'h4', 'blockquote', 'ol', 'ul', 'li'}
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

    def _wraps(self):
        return [w for _, ws, _, _ in self.stack for w in ws]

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
            self.out.append('<p>')
            self.p_open = True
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
        block = None
        if tag == 'li' and not any(t in ('ul', 'ol') for t, *_ in self.stack):
            tag = 'p'  # li lạc ngoài danh sách → đoạn thường, như trình duyệt hiển thị gần đúng
        if tag in ('div', 'p') and any(t in ('td', 'th') for t, *_ in self.stack):
            tag = 'cell'  # div/p trong ô bảng không tách đoạn
        if tag in ('td', 'th'):
            self._close_inline()
            if self.cells:
                self._ensure()
                self.out.append(' | ')
            self.cells += 1
        if tag == 'tr':
            self.cells = 0
        if tag in ('div', 'p', 'tr'):
            self._close_p()
            al = st.get('text-align')
            self.out.append(f'<p style="text-align: {escape(al)}">' if al in ('left', 'center', 'right', 'justify') else '<p>')
            self.p_open = True
            block = 'P'
        elif tag in BLOCK_KEEP:
            self._close_p() if tag != 'li' else self._close_inline()
            self.out.append(f'<{tag}>')
            block = f'</{tag}>'
        ws = [('<strong>', '</strong>')] if tag == 'th' else []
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
        if tag == 'li' and not any(t in ('ul', 'ol') for t, *_ in self.stack):
            tag = 'p'
        if tag in ('div', 'p') and any(t == 'cell' for t, *_ in self.stack):
            tag = 'cell'
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for t, ws, block, _ in reversed(self.stack[i:]):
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


def convert(html):
    c = _Conv()
    c.feed(html or '')
    c.close()
    c._close_p()
    s = ''.join(c.out)
    for _ in range(3):
        s = re.sub(r'<(strong|em|u|s|span)[^>]*>\s*</\1>', '', s)
        s = re.sub(r'<p[^>]*>\s*</p>', '', s)
    s = re.sub(r'(<p[^>]*>)\s+', r'\1', s)
    s = re.sub(r'\s+</p>', '</p>', s)
    return s.strip()
