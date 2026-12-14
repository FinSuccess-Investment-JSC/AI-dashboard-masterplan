import sys
from playwright.sync_api import sync_playwright
ids=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8931/Ca-tra/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""(ids)=>ids.map(i=>{const c=document.querySelector('[data-block-id="'+i+'"]');if(!c)return [i,'absent'];const chain=[];let e=c;while(e&&e!==document.body){const cs=getComputedStyle(e);if(cs.display==='none'||e.hidden)chain.push((e.id||e.className||e.tagName).toString().slice(0,40));e=e.parentElement}return [i,'present',chain.slice(0,3)]})""",ids)
    for x in r: print(x)
    b.close()
