#!/usr/bin/env python3
"""Gắn khối Đánh giá ngành (DASHBOARD_WORKFLOW §52, mẫu Bán lẻ) vào mọi trang ngành.

    python scripts/sync_sector_assessment.py

- Chép bản gốc scripts/sector_package/sector-assessment.js/.css vào <Ngành>/app/.
- Chèn cuối <head>: <script src="app/sector-assessment.js" data-assessment="<khóa>" defer> + CSS.
  Khóa = khóa route của ngành (port, beer, dairy…), không dùng <body data-sector> vì nhiều trang chép khung
  Bán lẻ vẫn mang data-sector="retail" (Bia, Sữa, Chăn nuôi, Hàng không, Nhựa, Ô tô), Cá tra/Tôm chung "seafood",
  Xây dựng/VLXD chung "construction"; Dầu khí, Đường không có data-sector.
- Tạo data/sector-assessment/<khóa>.json nếu chưa có: nhãn Minh họa, chưa có điểm/luận điểm/catalyst (không tự viết
  nội dung); file đã có (đã đăng từ web) giữ nguyên.
- Bỏ qua Ngân hàng, Bảo hiểm, Chứng khoán: trang chỉ nhúng dashboard ở nơi khác (iframe trong section.fs-embed;
  khung tab cũ của Ngân hàng vẫn trong DOM nhưng main.wrap bị ẩn nên khối không hiện). Script dừng nếu trang có fs-embed.
Chạy lại được: trang đã có thẻ thì chỉ chép lại file và gắn thiếu data-assessment. Sau đó chạy scripts/prepare_release.py.
"""
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TPL = ROOT / 'scripts' / 'sector_package'
FILES = ['sector-assessment.js', 'sector-assessment.css']
DATA = ROOT / 'data' / 'sector-assessment'
# Thư mục → khóa route (cùng khóa với data/site-nav.js và manifest của prepare_release.py).
SECTORS = {
    'Thep': 'steel', 'Bat-dong-san': 'realestate', 'Bat-dong-san-KCN': 'industrial',
    'Xay-dung': 'construction', 'Vat-lieu-xay-dung': 'materials', 'Nhua': 'plastic', 'Ban-le': 'retail',
    'O-to-xe-may': 'auto', 'Dien': 'power', 'Dau-khi': 'oil', 'Cang-bien': 'port', 'Van-tai-bien': 'shipping',
    'Hang-khong': 'aviation', 'Cao-su': 'rubber', 'Det-may': 'textile', 'Ca-tra': 'pangasius', 'Tom': 'shrimp',
    'Phan-bon': 'fertilizer', 'Xut-clo': 'chloralkali', 'Sugar': 'sugar', 'Sua': 'dairy', 'Bia': 'beer',
    'Chan-nuoi': 'livestock', 'Duoc': 'pharma', 'Vien-thong': 'telecom', 'Nong-nghiep': 'agri',
}
BLANK = {
    'schema': 1, 'rev': '', 'status': 'illustration', 'score': None, 'scoreMax': 10, 'stance': 'neutral',
    'period': '', 'updated': '',
    'view': {'mode': 'full', 'ratio': '1-2', 'showPeriod': True, 'leftTitle': 'Đánh giá ngành',
             'rightTitle': 'Luận điểm chính', 'catalystTitle': 'Catalyst quan trọng', 'showCatalysts': True},
    'theses': [], 'catalysts': [],
}
TAG = re.compile(r'<script src="app/sector-assessment\.js[^"]*"([^>]*)></script>')


def main():
    done, created = [], []
    for folder, key in SECTORS.items():
        page = ROOT / folder / 'index.html'
        s = page.read_bytes().decode('utf-8')
        if 'majorpane' not in s:
            raise SystemExit(f'{folder}: không thấy khung tab (.majorpane) — kiểm lại trước khi gắn')
        if 'fs-embed' in s or 'bank-dashboard' in s:
            raise SystemExit(f'{folder}: trang nhúng dashboard ngoài (fs-embed), khối sẽ không hiện — bỏ khỏi SECTORS')
        app = page.parent / 'app'
        app.mkdir(exist_ok=True)
        for f in FILES:
            shutil.copyfile(TPL / f, app / f)
        m = TAG.search(s)
        if m:
            attrs = m.group(1)
            if 'data-assessment=' not in attrs:
                s = s[:m.start(1)] + f' data-assessment="{key}"' + s[m.start(1):]
            elif f'data-assessment="{key}"' not in attrs:
                raise SystemExit(f'{folder}: data-assessment khác khóa {key}')
        else:
            tag = (f'<!-- Đánh giá ngành (DASHBOARD_WORKFLOW §52, mẫu Bán lẻ): cấu hình data/sector-assessment/{key}.json, '
                   f'đọc lúc mở trang; chỉnh bằng ?edit=1. -->\n'
                   f'<script src="app/sector-assessment.js" data-assessment="{key}" defer></script>\n'
                   f'<link rel="stylesheet" href="app/sector-assessment.css">\n')
            i = s.index('</head>')
            s = s[:i] + tag + s[i:]
        page.write_bytes(s.encode('utf-8'))
        cfg = DATA / f'{key}.json'
        if not cfg.exists():
            cfg.write_text(json.dumps(BLANK, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
            created.append(key)
        done.append(f'{folder}={key}')
    print(f'Gắn Đánh giá ngành: {len(done)} trang ({", ".join(done)})')
    print(f'Tạo cấu hình mới: {len(created)} ({", ".join(created) or "—"})')


if __name__ == '__main__':
    main()
