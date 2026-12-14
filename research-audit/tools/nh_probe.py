import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.goto('http://localhost:8937/Nhua/index.html',wait_until='load'); pg.wait_for_timeout(5000)
    print(pg.evaluate("""()=>[...document.querySelectorAll('#pane-mt1 table')].map(t=>t.id+':'+t.rows.length)"""))
    print(pg.evaluate("""()=>['tbl-nh-cost','tbl-nh-mixvn'].map(i=>{const t=document.getElementById(i);return i+':'+(t?t.rows.length:'none')})"""))
    print(errs)
    b.close()
