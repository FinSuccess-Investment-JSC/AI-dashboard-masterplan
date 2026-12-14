from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8931/Ca-tra/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    pg.click('.majortabbtn:has-text("Chu kỳ ngành")'); pg.wait_for_timeout(2500)
    g=lambda:pg.evaluate("()=>(document.querySelector('.pang-cy-note')||{}).textContent")
    print(g())
    # switch view to Tôm
    btn=pg.query_selector_all('#pane-mt15 button:has-text("Tôm")'); print(len(btn))
    if btn: btn[0].click(); pg.wait_for_timeout(2500); print(g())
    pg.screenshot(path='research-audit/shots/Ca-tra-after-cycle-note.png')
    pg.evaluate("document.querySelector('#cy-s5').scrollIntoView()"); pg.wait_for_timeout(500)
    pg.screenshot(path='research-audit/shots/Ca-tra-after-cycle-s5.png')
    b.close()
