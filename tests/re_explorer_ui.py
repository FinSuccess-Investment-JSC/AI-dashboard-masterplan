"""Kiểm giao diện BĐS Explorer (Bat-dong-san/?sub=explorer&ticker=T) cho mọi mã, desktop và mobile.

  python -m http.server 8765 --bind 127.0.0.1   # ở gốc repo, cửa sổ khác
  python tests/re_explorer_ui.py [--base http://127.0.0.1:8765] [--shots thư-mục] [--tickers KDH,VHM]
Kiểm: không lỗi console/JS; mọi khối có mặt và có nội dung hoặc "—"; đổi ticker thì URL cập nhật ?ticker=;
toggle đơn vị và Gross/Ownership hoạt động; deep-link ?sub=explorer&ticker=KDH mở đúng hồ sơ; mobile không tràn ngang.

Selector gom ở SEL bên dưới (hợp đồng với Bat-dong-san/app/re-explorer.js, mẫu theo KCN `data-kx-*`).
Cần trong DOM: mỗi khối có data-rx-block="<tên>"; nút chọn mã có data-rx-tk="<T>" và aria-selected;
nút toggle có data-rx-unit="<units|nsa|gdv>" và data-rx-basis="<gross|owner>" kèm aria-pressed/aria-selected hoặc class active.
"""
import argparse, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

# --- Hợp đồng selector (đồng bộ với re-explorer.js) ---
SEL = {
    'root': '#re-explorer',                    # gốc của subtab Explorer
    'ticker_btn': '[data-rx-tk="{t}"]',        # nút/tab chọn mã
    'ticker_sel': '[data-rx-tk][aria-selected="true"]',
    'block': '[data-rx-block="{b}"]',
    'unit_btn': '[data-rx-unit="{u}"]',
    'basis_btn': '[data-rx-basis="{b}"]',
    'active_cls': ('aria-pressed', 'aria-selected', 'class'),  # dấu hiệu nút đang bật
}
BLOCKS = ['selector', 'kpi', 'map', 'breakdown', 'projects', 'pipeline', 'legal',
          'products', 'operations', 'financials', 'debt', 'valuation', 'custom', 'sources']
UNITS = ['units', 'nsa', 'gdv']
BASES = ['gross', 'owner']

ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument('--base', default='http://127.0.0.1:8765')
ap.add_argument('--shots', default=None)
ap.add_argument('--tickers', default=None, help='giới hạn danh sách mã, ngăn cách bởi dấu phẩy')
a = ap.parse_args()
fails = []


def is_on(pg, selector):
    return pg.evaluate("""s => { const e = document.querySelector(s); if (!e) return null;
      return e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true' || e.classList.contains('on') || e.classList.contains('active'); }""", selector)


def url_for(t):
    return f'{a.base}/Bat-dong-san/index.html?sub=explorer&ticker={t}'


def check_ticker(pg, errs, t, w):
    bad = []
    errs.clear()
    pg.goto(url_for(t), wait_until='load')
    pg.wait_for_selector(SEL['root'] + ' ' + SEL['block'].format(b='kpi'), timeout=20000)
    h = pg.evaluate('document.documentElement.scrollHeight')
    for y in range(0, h + 900, 600):  # kích hoạt chart-lazy
        pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(100)
    pg.wait_for_timeout(400)
    info = pg.evaluate("""([root, blockSel, blocks, selSel]) => { const r = document.querySelector(root);
      const out = {sel: r.querySelector(selSel)?.dataset.rxTk, blocks: {}, url: location.search,
        overflow: document.documentElement.scrollWidth > innerWidth + 2};
      for (const b of blocks) { const e = r.querySelector(blockSel.replace('{b}', b));
        out.blocks[b] = e ? ((e.innerText || '').trim().length > 0 || e.querySelector('canvas,svg,table')) ? 'ok' : 'empty' : 'missing'; }
      return out; }""", [SEL['root'], SEL['block'], BLOCKS, SEL['ticker_sel']])
    if errs: bad.append('JS/console: ' + errs[0][:160])
    if info['sel'] != t: bad.append(f"mã chọn {info['sel']}, cần {t}")
    if f'ticker={t}' not in info['url']: bad.append('URL thiếu ticker=' + t)
    miss = [b for b, v in info['blocks'].items() if v != 'ok']
    if miss: bad.append('khối thiếu/rỗng: ' + ','.join(f'{b}:{info["blocks"][b]}' for b in miss))
    if w <= 480 and info['overflow']: bad.append('tràn ngang mobile')
    return bad


def check_toggles(pg, t):
    bad = []
    pg.goto(url_for(t), wait_until='load')
    pg.wait_for_selector(SEL['root'] + ' ' + SEL['block'].format(b='kpi'), timeout=20000)
    for kind, vals, key in (('unit', UNITS, 'unit_btn'), ('basis', BASES, 'basis_btn')):
        for v in vals:
            s = SEL[key].format(u=v, b=v)
            if not pg.query_selector(s):
                bad.append(f'thiếu toggle {kind}={v}'); continue
            before = pg.evaluate("() => document.querySelector('%s').innerText.length" % SEL['root'])
            pg.click(s); pg.wait_for_timeout(250)
            if not is_on(pg, s): bad.append(f'toggle {kind}={v} không bật')
            after = pg.evaluate("() => document.querySelector('%s').innerText.length" % SEL['root'])
            if before < 50 or after < 50: bad.append(f'toggle {kind}={v} làm trống khối')
    for v in ('units', 'nsa'):  # chế độ xem khối Danh mục sản phẩm (nếu mã có số)
        s = f'[data-rx-pu="{v}"]'
        if pg.query_selector(s):
            pg.click(s); pg.wait_for_timeout(250)
            if not is_on(pg, s) or not pg.query_selector(SEL['block'].format(b='products')): bad.append(f'toggle products={v} lỗi')
    return bad


with sync_playwright() as p:
    b = p.chromium.launch()
    pg0 = b.new_page()
    pg0.goto(url_for('KDH'), wait_until='load')
    pg0.wait_for_function('window.RE_EXPLORER && window.RE_EXPLORER.tables && window.RE_EXPLORER.tables.companies', timeout=20000)
    tickers = pg0.evaluate("(() => { const X = window.RE_EXPLORER, m = (X.meta && X.meta.universe) || []; return m.length ? m : X.tables.companies.filter(r => r.in_universe !== false).map(r => r.ticker); })()")
    pg0.close()
    if a.tickers: tickers = [t for t in tickers if t in a.tickers.split(',')]
    if 'KDH' not in tickers and not a.tickers: fails.append(('init', 'KDH', ['không có KDH trong companies']))
    print(f'{len(tickers)} mã:', ','.join(tickers))
    for w in (1440, 390):
        pg = b.new_page(viewport={'width': w, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        for t in tickers:
            bad = check_ticker(pg, errs, t, w)
            print(w, t, 'OK' if not bad else 'LỖI ' + '; '.join(bad))
            if bad: fails.append((w, t, bad))
            if a.shots and w == 1440:
                Path(a.shots).mkdir(parents=True, exist_ok=True)
                pg.query_selector(SEL['root']).screenshot(path=str(Path(a.shots) / f'{t}.png'))
        # Đổi ticker trong trang: URL phải cập nhật, không tải lại
        if len(tickers) >= 2:
            t1, t2 = tickers[0], tickers[1]
            pg.goto(url_for(t1), wait_until='load')
            pg.wait_for_selector(SEL['ticker_btn'].format(t=t2), timeout=20000)
            pg.click(SEL['ticker_btn'].format(t=t2)); pg.wait_for_timeout(400)
            bad = [] if f'ticker={t2}' in pg.evaluate('location.search') else [f'đổi {t1}->{t2} nhưng URL chưa cập nhật']
            print(w, 'đổi mã', 'OK' if not bad else 'LỖI ' + bad[0])
            if bad: fails.append((w, 'switch', bad))
        # Toggle đơn vị / Gross-Ownership
        bad = check_toggles(pg, 'KDH' if 'KDH' in tickers else tickers[0])
        print(w, 'toggle', 'OK' if not bad else 'LỖI ' + '; '.join(bad))
        if bad: fails.append((w, 'toggle', bad))
        pg.close()
    b.close()
print(json.dumps({'fail': len(fails), 'detail': [(w, t) for w, t, _ in fails]}, ensure_ascii=False))
sys.exit(1 if fails else 0)
