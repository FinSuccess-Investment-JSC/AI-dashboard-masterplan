import json
from playwright.sync_api import sync_playwright
ids=['duoc-m-131','duoc-p-iip','duoc-p-api','duoc-m-142','duoc-p-origin','duoc-m-141','duoc-p-drugs','duoc-s-504','duoc-m-151']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8945/Duoc/index.html',wait_until='load'); pg.wait_for_timeout(6000)
    r=pg.evaluate("""(ids)=>ids.map(id=>{const c=document.querySelector('[data-block-id="'+id+'"]')||document.getElementById(id);if(!c)return {id,found:false};
      const mp=c.closest('.majorpane');const sp=c.closest('.pane-subpane,.supply-pane');const cv=c.querySelector('canvas,svg');
      return {id,found:true,tag:c.tagName,elid:c.id,tab:mp&&mp.dataset.tab,sub:sp&&sp.id,innerIds:[...c.querySelectorAll('[id]')].slice(0,4).map(e=>e.id),title:(c.querySelector('.chart-title,h3')||{}).textContent}})""",ids)
    for x in r: print(json.dumps(x,ensure_ascii=False))
    b.close()
