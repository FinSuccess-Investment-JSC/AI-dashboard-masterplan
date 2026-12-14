from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('PE '+str(e)[:200]))
    pg.goto('http://localhost:9101/Dien/index.html?cy=hydro#mt15',wait_until='load'); pg.wait_for_timeout(5000)
    print(pg.evaluate("[...document.querySelectorAll('#cy-c-oni .cy-note,#cy-c-inflow .cy-note,#cy-c-oni .chart-sub')].map(e=>e.textContent)"))
    print(pg.evaluate("[...document.querySelectorAll('#cy-s2 [data-ext]')].map(e=>e.dataset.ext)"))
    pg.click('#cy-s2 [data-ext=rain]'); pg.wait_for_timeout(2500)
    print('rain', pg.evaluate("[location.hash, location.search, document.getElementById('pane-mt2').hidden, !!document.querySelector('#hydro-rainfall').closest('.card').getClientRects().length]"))
    pg.goto('http://localhost:9101/Dien/index.html?cy=gas#mt15',wait_until='load'); pg.wait_for_timeout(4500)
    pg.click('#cy-s2 [data-ext=gassup]'); pg.wait_for_timeout(3000)
    print('gas', pg.evaluate("[location.hash, document.getElementById('pane-mt2').hidden, document.getElementById('mt2-pp-gas-sub-supply').hidden, document.getElementById('mt2-pp-gas').hidden]"))
    pg.goto('http://localhost:9101/Dien/index.html?cy=re#mt15',wait_until='load'); pg.wait_for_timeout(4500)
    pg.click('#cy-s2 [data-ext=solar]'); pg.wait_for_timeout(2500)
    print('solar', pg.evaluate("[location.hash, document.getElementById('pane-mt2').hidden, !!document.querySelector('#solar-potential').closest('.card').getClientRects().length]"))
    print(errs)
    b.close()
