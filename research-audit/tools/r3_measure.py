import sys, json
from playwright.sync_api import sync_playwright
page, port, tag = sys.argv[1], sys.argv[2], sys.argv[3]
out = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('console', lambda m: errs.append(('console.' + m.type, m.text[:200])) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror', str(e)[:200])))
    pg.on('requestfailed', lambda r: errs.append(('reqfail', r.url[-80:])))
    base = f'http://localhost:{port}/{page}/index.html'
    pg.goto(base, wait_until='load'); pg.wait_for_timeout(4000)
    ids = pg.evaluate("[...document.querySelectorAll('.majorpane')].map(p=>p.dataset.tab)")
    counts = {}
    for t in ids:
        pg.goto(base + '#' + t); pg.wait_for_timeout(3000)
        # mở lần lượt các sub-tab để chart dựng
        subs = pg.evaluate(f"[...document.querySelectorAll('.majorpane[data-tab=\"{t}\"] .pp-tab')].map((b,i)=>i)")
        for i in subs:
            try:
                pg.evaluate(f"document.querySelectorAll('.majorpane[data-tab=\"{t}\"] .pp-tab')[{i}].click()"); pg.wait_for_timeout(700)
                for _ in range(5):
                    pg.mouse.wheel(0, 1500); pg.wait_for_timeout(150)
            except Exception as e: errs.append(('probe', str(e)[:100]))
        c = pg.evaluate(f"""(()=>{{const p=document.querySelector('.majorpane[data-tab="{t}"]');if(!p)return null;return {{canvas:p.querySelectorAll('canvas').length,svg:[...p.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>150&&s.getBoundingClientRect().height>80).length}}}})()""")
        counts[t] = c
    out = {'counts': counts, 'errors': errs}
    b.close()
json.dump(out, open(f'research-audit/shots/{page}-r3-{tag}.json', 'w'), ensure_ascii=False, indent=1)
print(page, json.dumps(out, ensure_ascii=False))
