from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('PE '+str(e)[:200]))
    pg.goto('http://localhost:9101/Dien/index.html#mt15',wait_until='load'); pg.wait_for_timeout(5000)
    print(pg.evaluate("[...document.querySelectorAll('#cy-c-output .cy-note, #cy-c-oni .cy-note, .bt-concl, #cy-s3 .cy-stale')].map(e=>e.className+': '+e.textContent)"))
    pg.evaluate("document.querySelector('#cy-s2,[id*=s2]')&&0")
    print(pg.evaluate("[...document.querySelectorAll('.cy-sec-h, .cy-secnum, [id^=cy-s]')].slice(0,12).map(e=>e.id+'|'+(e.textContent||'').slice(0,40))"))
    # hydro view
    pg.evaluate("document.querySelector('[data-v=hydro],.cy-pills button[data-k=hydro]')&&0")
    print(pg.evaluate("[...document.querySelectorAll('#pane-mt15 .cy-pills button')].map(b=>b.textContent.trim()+':'+(b.dataset.v||b.dataset.k||''))"))
    print(errs)
    b.close()
