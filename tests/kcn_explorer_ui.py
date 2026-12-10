"""Kiểm giao diện tab 05 Doanh nghiệp & Quỹ đất cho mọi mã (cần server tĩnh ở gốc repo và Playwright).

  python -m http.server 8765 --bind 127.0.0.1   # ở gốc repo, cửa sổ khác
  python tests/kcn_explorer_ui.py [--base http://127.0.0.1:8765] [--shots thư-mục]
Kiểm: không lỗi JS, KPI và bảng dự án hiện đủ, chart đã vẽ, URL giữ tk=, bố cục 50:50 desktop và 1 cột mobile.
"""
import argparse, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_kcn_explorer import UNIVERSE  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='http://127.0.0.1:8765')
ap.add_argument('--shots', default=None)
a = ap.parse_args()
fails = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (1440, 390):
        pg = b.new_page(viewport={'width': w, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'{a.base}/Bat-dong-san-KCN/?kcn=landbank&tk={UNIVERSE[0]}#mt2', wait_until='load')
        pg.wait_for_selector('.kx-sel', timeout=20000)
        for t in (UNIVERSE if w == 1440 else UNIVERSE[:3]):
            errs.clear()
            pg.click(f'[data-kx-tk="{t}"]'); pg.wait_for_timeout(300)
            for _ in range(2):  # trang dài thêm khi chart vẽ lười: cuộn hai lượt, đọc lại chiều cao mỗi bước
                y = 0
                while y <= pg.evaluate('document.documentElement.scrollHeight') + 900:
                    pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(120); y += 500
            pg.wait_for_timeout(500)
            info = pg.evaluate(r"""() => { const r = document.querySelector('#mt2-pp-landbank'), sp = r.querySelector('.kx-split');
              return {sel: r.querySelector('[data-kx-tk][aria-selected=true]')?.dataset.kxTk, kpis: r.querySelectorAll('.kx-kpi').length, table: !!r.querySelector('.kx-proj'),
                canv: r.querySelectorAll('canvas').length, drawn: [...r.querySelectorAll('canvas')].filter(c => c._kx).length, url: location.search,
                cols: sp ? getComputedStyle(sp).gridTemplateColumns.split(' ').length : 0, overflow: document.documentElement.scrollWidth > innerWidth + 2}; }""")
            bad = []
            if errs: bad.append('JS: ' + errs[0][:160])
            if info['sel'] != t: bad.append('mã chọn ' + str(info['sel']))
            if info['kpis'] < 9: bad.append(f"KPI {info['kpis']}")
            if not info['table']: bad.append('thiếu bảng dự án')
            if 'tk=' + t not in info['url']: bad.append('URL thiếu tk')
            if info['drawn'] < info['canv']: bad.append(f"chart chưa vẽ {info['canv'] - info['drawn']}/{info['canv']}")
            if w == 1440 and info['cols'] != 2: bad.append('bản đồ/thanh không 50:50')
            if w == 390 and info['cols'] != 1: bad.append('mobile không 1 cột')
            if w == 390 and info['overflow']: bad.append('tràn ngang mobile')
            print(w, t, 'OK' if not bad else 'LỖI ' + '; '.join(bad), f"({info['drawn']} chart)")
            if bad: fails.append((w, t, bad))
            if a.shots and w == 1440:
                Path(a.shots).mkdir(parents=True, exist_ok=True)
                pg.query_selector('#mt2-pp-landbank').screenshot(path=str(Path(a.shots) / f'{t}.png'))
        pg.close()
    b.close()
print(json.dumps({'fail': len(fails)}, ensure_ascii=False))
sys.exit(1 if fails else 0)
