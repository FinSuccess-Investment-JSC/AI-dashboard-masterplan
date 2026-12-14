from playwright.sync_api import sync_playwright
def run(pg,url,js,wait=4500):
    pg.goto(url,wait_until='load'); pg.wait_for_timeout(wait); return pg.evaluate(js)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('PE '+str(e)[:200]))
    print('DUOC', run(pg,'http://localhost:9101/Duoc/index.html#mt15',"[...document.querySelectorAll('.cy-kpi')].map(k=>k.textContent.trim().replace(/\\s+/g,' ')).filter(t=>/LNST/.test(t)).concat([...document.querySelectorAll('.cy-vline')].map(e=>e.textContent))"))
    print('DUOC concNote', pg.evaluate("[...document.querySelectorAll('#cy-c-q-npat .cy-note')].map(e=>e.textContent)"))
    print('CATRA', run(pg,'http://localhost:9101/Ca-tra/index.html#mt15',"[...document.querySelectorAll('.cy-proxy,.cy-xpage,#cy-c-q-npat .cy-note,.cy-flag-chip')].map(e=>e.className+': '+e.textContent).slice(0,8)"))
    print('CATRA shrimp', run(pg,'http://localhost:9101/Ca-tra/index.html?cy=shrimp#mt15',"[...document.querySelectorAll('.cy-proxy,.cy-xpage,#cy-c-q-npat .cy-note')].map(e=>e.className+': '+e.textContent).slice(0,8)"))
    print('TOM', run(pg,'http://localhost:9101/Tom/index.html#mt15',"[...document.querySelectorAll('.cy-proxy,.cy-xpage,#cy-c-q-npat .cy-note,.cy-ro .cy-flag-chip,.cy-readout .cy-flag-chip')].map(e=>e.className+': '+e.textContent).slice(0,10)"))
    print(errs)
    b.close()
