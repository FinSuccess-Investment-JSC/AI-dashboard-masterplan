"""Mọi .majorpane trong trang ngành phải nằm trong khung .container (.wrap lúc chạy) (03/12/2026: thừa một </div> ở Ban-le/index.html
làm tab Bức tranh, Tài chính… rơi ra ngoài khung, trang giãn hết chiều ngang)."""
import pathlib
import unittest
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[1]
VOID = {'br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'track', 'param'}


class Pane(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.bad = [], []

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        cls = dict(attrs).get('class') or ''
        if 'majorpane' in cls.split() and not any('container' in c.split() for c in self.stack):
            self.bad.append(dict(attrs).get('id') or dict(attrs).get('data-tab'))
        self.stack.append(cls)

    def handle_endtag(self, tag):
        if tag not in VOID and self.stack:
            self.stack.pop()


class PageStructure(unittest.TestCase):
    def test_panes_inside_wrap(self):
        for page in sorted(ROOT.glob('*/index.html')):
            text = page.read_text(encoding='utf-8')
            if 'majorpane' not in text or 'class="container' not in text:
                continue
            p = Pane(); p.feed(text)
            self.assertEqual(p.bad, [], f'{page.parent.name}: majorpane nằm ngoài .container (thừa thẻ đóng </div>?)')


if __name__ == '__main__':
    unittest.main()
