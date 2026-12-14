"""Đo trang Bank bằng Playwright: lỗi console, số chart mỗi tab, ảnh. Dùng: python bank_pw.py before|after"""
import sys, json
from playwright.sync_api import sync_playwright
tag = sys.argv[1]
OUT = 'D:/Github/Repo-phan-tich-nganh/wt-research-audit/research-audit/shots/'
res = {'console': [], 'pageerr': [], 'charts': {}}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('console', lambda m: res['console'].append(m.text[:200]) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: res['pageerr'].append(str(e)[:200]))
    pg.on('requestfailed', lambda r: res['console'].append('REQFAIL ' + r.url[:120]))
    pg.goto('http://127.0.0.1:8923/Bank/index.html', wait_until='load'); pg.wait_for_timeout(3000)
    tabs = pg.evaluate("()=>[...document.querySelectorAll('.majortabbtn')].map(b=>b.dataset.tab||b.id)"); res['tabs'] = tabs
    for t in [x for x in tabs]:
        pg.evaluate(f"()=>{{const b=document.querySelector('.majortabbtn[data-tab=\"{t}\"]'); b&&b.click()}}"); pg.wait_for_timeout(1500)
        pg.mouse.wheel(0, 3000); pg.wait_for_timeout(800); pg.mouse.wheel(0, -6000); pg.wait_for_timeout(300)
        res['charts'][t] = pg.evaluate(f"""()=>{{const p=document.getElementById('pane-{t}');return [p.querySelectorAll('canvas').length,p.querySelectorAll('svg').length,p.innerText.length]}}""")
        if t in ('mt1', 'mt2'):
            pg.screenshot(path=OUT + f'Bank-{tag}-{t}.png')
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
json.dump(res, open(OUT + f'Bank-{tag}.json', 'w'), ensure_ascii=False)
