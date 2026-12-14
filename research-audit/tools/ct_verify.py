from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text[:150]) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(str(e)[:150]))
    pg.goto('http://localhost:8931/Ca-tra/index.html',wait_until='load'); pg.wait_for_timeout(3500)
    pg.evaluate("showMajorTab('mt14')"); pg.wait_for_timeout(1500)
    print([c.inner_text() for c in pg.query_selector_all('[data-ts60]')])
    pg.evaluate("showMajorTab('mt15')"); pg.wait_for_timeout(2500)
    n=pg.query_selector('.pang-cy-note'); print(n.inner_text() if n else None)
    pg.evaluate("showMajorTab('mt1')"); pg.wait_for_timeout(800)
    print(pg.inner_text('.kpis')[:400])
    print(pg.inner_text('.fiscbar'))
    print(errs)
    b.close()
