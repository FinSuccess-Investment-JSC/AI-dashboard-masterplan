import json,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8931/Ca-tra/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""()=>[...document.querySelectorAll('[data-block-id]')].map(c=>{const m=c.closest('.majorpane');const sp=c.closest('.pane-subpane,.supply-pane');return [c.dataset.blockId,m&&m.dataset.tab,sp&&sp.id,(c.querySelector('.chart-title')||{}).textContent||'',c.offsetParent!==null]})""")
    for x in r: print(x)
    b.close()
