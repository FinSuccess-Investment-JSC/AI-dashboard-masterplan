import sys, json
from playwright.sync_api import sync_playwright
tag, page, port = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = 'D:/Github/Repo-phan-tich-nganh/wt-research-audit/research-audit/shots/'
res = {'console': [], 'pageerr': [], 'charts': {}}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('console', lambda m: res['console'].append(m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: res['pageerr'].append(str(e)[:200]))
    pg.goto(f'http://127.0.0.1:{port}/{page}/index.html', wait_until='load'); pg.wait_for_timeout(3500)
    tabs = pg.evaluate("()=>[...document.querySelectorAll('.majortabbtn')].map(b=>b.dataset.tab||b.id)"); res['tabs'] = tabs
    for t in tabs:
        pg.evaluate("t=>{const b=document.querySelector('.majortabbtn[data-tab=\"'+t+'\"]'); b&&b.click()}", t); pg.wait_for_timeout(1500)
        for _ in range(6): pg.mouse.wheel(0, 2500); pg.wait_for_timeout(300)
        pg.mouse.wheel(0, -20000); pg.wait_for_timeout(400)
        res['charts'][t] = pg.evaluate("t=>{const p=document.getElementById('pane-'+t);return p?[p.querySelectorAll('canvas').length,p.querySelectorAll('svg').length]:null}", t)
    res['gasPrice'] = pg.evaluate("()=>!!document.querySelector('#chGasDomPrice')")
    b.close()
print(json.dumps(res, ensure_ascii=False))
json.dump(res, open(OUT + f'R3-{page}-{tag}.json', 'w'), ensure_ascii=False)
