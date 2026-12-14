import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8934/Thep/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()==='Bức tranh ngành').click()}"); pg.wait_for_timeout(800)
    tabs=pg.eval_on_selector_all('#pane-mt2 [role=tab], #pane-mt2 .supply-tabs button','e=>e.map(x=>x.id||x.textContent.trim())')
    print(tabs)
    for i in range(len(tabs)):
        pg.evaluate("(i)=>{const t=[...document.querySelectorAll('#pane-mt2 [role=tab], #pane-mt2 .supply-tabs button')][i];t&&t.click()}",i); pg.wait_for_timeout(1500)
    pg.wait_for_timeout(1000)
    r=pg.evaluate("""()=>[...document.querySelectorAll('[data-block-id]')].map(c=>{const pane=c.closest('.majorpane');const sp=c.closest('.supply-pane,.pane-subpane');const ofr=!!c.closest('.of-rest');return [c.getAttribute('data-block-id'),c.querySelector('canvas')?.id||'',pane?pane.id:'',sp?sp.id:'',ofr?'HIDDEN':'']})""")
    for x in r:
        if x[0].startswith('th-') and not x[0].startswith('th-cn'): print(x)
    b.close()
