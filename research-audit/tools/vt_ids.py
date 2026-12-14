import json
from playwright.sync_api import sync_playwright
ids=['vt-fin-pnl-abs','vt-fin-pnl','vt-fin-margin','vt-fin-capex-abs','vt-fin-capex','vt-fin-intensity','vt-fx-fox-scope','vt-fx-fox','vt-tw-seg','vt-gr-netadd','vt-gr-pen','vt-gr-index','vt-gr-yoy','vt-gr-revdef']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8948/Vien-thong/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    for t in ['mt2','mt14','mt15']:
        pg.evaluate(f"window.showMajorTab&&window.showMajorTab('{t}')"); pg.wait_for_timeout(800)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
    r=pg.evaluate("""(ids)=>ids.map(id=>{const e=document.getElementById(id)||document.querySelector('[data-chart-id="'+id+'"]');if(!e)return [id,null];const c=e.closest('.card');const mp=e.closest('.majorpane');const sp=e.closest('.supply-pane,.pane-subpane');return [id,e.tagName,c&&c.getAttribute('data-block-id'),c&&c.id,mp&&mp.id,sp&&sp.id]})""",ids)
    for x in r: print(x)
    # all data-block-id in pane mt2
    print(pg.evaluate("""[...document.querySelectorAll('[data-block-id]')].map(e=>e.getAttribute('data-block-id')+'@'+((e.closest('.majorpane')||{}).id)+'/'+((e.closest('.supply-pane,.pane-subpane')||{}).id)+':'+(e.querySelector('canvas,svg')?.id||'')).join('\\n')"""))
    b.close()
