"""Quét lỗi hiển thị ở chế độ tối (data-theme="dark") của dashboard ngành.

Mở trang với localStorage fs_theme_v1=dark, bấm lần lượt mọi tab lớn (.majortabbtn) và
sub-tab nhìn thấy, chụp ảnh từng tab và liệt kê phần tử có vấn đề:
  - LIGHT_BG: khối có nền sáng (độ sáng > 0.75) diện tích lớn — thẻ trắng giữa trang tối.
  - LOW_CONTRAST: chữ nhìn thấy có tương phản < 3.0 so với nền thực tế phía sau.

Dùng: python scripts/dark_mode_audit.py --pages Xay-dung/,Thep/ --port 8811 --out <thư mục>
In JSON tóm tắt; ảnh lưu ở <out>/<Trang>/<tab>.png
"""
import argparse, functools, http.server, json, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

JS_SCAN = r"""
() => {
  const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r,g,b] = m.slice(0,3).map(v => { v = v/255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }); return .2126*r + .7152*g + .0722*b; };
  const alpha = (c) => { const m = c.match(/[\d.]+/g); return m && m.length > 3 ? +m[3] : 1; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); const bi = cs.backgroundImage; if (bi && bi !== 'none' && /gradient/.test(bi)) { const m = bi.match(/rgba?\([^)]+\)/); if (m && alpha(m[0]) > .5) return m[0]; } if (alpha(cs.backgroundColor) > .5) return cs.backgroundColor; } return 'rgb(10,10,10)'; };
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > .05 && el.offsetParent !== null; };
  const path = (el) => { const p = []; for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) { let s = e.tagName.toLowerCase(); if (e.id) { s += '#' + e.id; p.unshift(s); break; } if (e.classList.length) s += '.' + [...e.classList].slice(0,2).join('.'); p.unshift(s); } return p.join(' > '); };
  const out = { light_bg: [], low_contrast: [] }; const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || el.closest('canvas,svg')) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (alpha(cs.backgroundColor) > .5 && lum(cs.backgroundColor) > .75 && r.width * r.height > 2500) {
      const k = path(el); if (!seen.has('b' + k)) { seen.add('b' + k); out.light_bg.push({ sel: k, bg: cs.backgroundColor, w: Math.round(r.width), h: Math.round(r.height), text: (el.innerText || '').trim().slice(0, 60) }); }
    }
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (own) {
      const fg = lum(cs.color), bg = lum(bgOf(el)); if (fg == null || bg == null) continue;
      const ratio = (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05) * (alpha(cs.color) < 1 ? alpha(cs.color) : 1);
      if (ratio < 3) { const k = path(el); if (!seen.has('c' + k)) { seen.add('c' + k); out.low_contrast.push({ sel: k, color: cs.color, bg: bgOf(el), ratio: +ratio.toFixed(2), text: el.innerText.trim().slice(0, 50) }); } }
    }
  }
  out.light_bg = out.light_bg.slice(0, 60); out.low_contrast = out.low_contrast.slice(0, 80); return out;
}
"""


def serve(port):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=str(ROOT))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pages', required=True)
    ap.add_argument('--port', type=int, default=8811)
    ap.add_argument('--out', default=str(ROOT / '_dark_audit'))
    ap.add_argument('--width', type=int, default=1440)
    ap.add_argument('--no-shots', action='store_true')
    a = ap.parse_args()
    srv = serve(a.port)
    res = {}
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': a.width, 'height': 900}, color_scheme='dark')
        ctx.add_init_script("try{localStorage.setItem('fs_theme_v1','dark')}catch(e){};document.documentElement.dataset.theme='dark';")
        ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        for page_dir in [x.strip().strip('/') for x in a.pages.split(',') if x.strip()]:
            pg = ctx.new_page()
            url = f'http://127.0.0.1:{a.port}/{page_dir}/' if page_dir else f'http://127.0.0.1:{a.port}/'
            pg.goto(url, wait_until='load', timeout=90000)
            pg.wait_for_timeout(2500)
            od = Path(a.out) / (page_dir or 'hub'); od.mkdir(parents=True, exist_ok=True)
            tabs = pg.eval_on_selector_all('.majortabbtn', 'els => els.map((e,i) => ({i, t: e.textContent.trim().slice(0,40), tab: e.dataset.tab || ""}))') or [{'i': -1, 't': 'page', 'tab': 'page'}]
            page_res = []
            for t in tabs:
                if t['i'] >= 0:
                    try:
                        pg.locator('.majortabbtn').nth(t['i']).click(timeout=5000)
                        pg.wait_for_timeout(1500)
                    except Exception as e:
                        page_res.append({'tab': t, 'error': str(e)[:120]}); continue
                subs = pg.eval_on_selector_all('.majorpane.active .tabbtn, .majorpane:not([hidden]) .tabbtn', 'els => els.filter(e => e.offsetParent).map((e,i) => i)')
                scans = [('main', pg.evaluate(JS_SCAN))]
                if not a.no_shots:
                    pg.screenshot(path=str(od / f"{t['tab'] or t['i']}.png"), full_page=True)
                for si in subs[1:8]:
                    try:
                        pg.locator('.majorpane.active .tabbtn, .majorpane:not([hidden]) .tabbtn').filter(has=pg.locator(':scope')).nth(si).click(timeout=3000)
                        pg.wait_for_timeout(800)
                        scans.append((f'sub{si}', pg.evaluate(JS_SCAN)))
                    except Exception:
                        pass
                lb, lc, ks = [], [], set()
                for _, s in scans:
                    for x in s['light_bg']:
                        if x['sel'] not in ks: ks.add(x['sel']); lb.append(x)
                    for x in s['low_contrast']:
                        if 'c' + x['sel'] not in ks: ks.add('c' + x['sel']); lc.append(x)
                page_res.append({'tab': t, 'light_bg': lb[:40], 'low_contrast': lc[:50]})
            res[page_dir or 'hub'] = page_res
            pg.close()
        br.close()
    srv.shutdown()
    json.dump(res, sys.stdout, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
