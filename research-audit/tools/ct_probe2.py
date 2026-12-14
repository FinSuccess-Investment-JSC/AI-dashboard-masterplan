import json,sys
from playwright.sync_api import sync_playwright
ids=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8931/Ca-tra/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    for tab in ['mt1','mt2','mt14','mt15','mt7']:
        pg.evaluate(f"showMajorTab('{tab}')"); pg.wait_for_timeout(1200)
        r=pg.evaluate("""(ids)=>ids.map(i=>{const c=document.querySelector('[data-block-id="'+i+'"]');return [i,!!c,c?c.offsetParent!==null:null,c?(c.closest('.majorpane')||{}).id:null]})""",ids)
        print(tab,[x for x in r if x[1] and x[2]])
    b.close()
