from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:18945/Duoc/index.html?sub=mfg#mt2',wait_until='load'); pg.wait_for_timeout(2500)
    pg.evaluate("[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.includes('Bức tranh')).click()"); pg.wait_for_timeout(1500)
    h=pg.evaluate("document.body.scrollHeight")
    for y in range(0,h,600): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(80)
    print(pg.evaluate("()=>({has:document.body.innerText.includes('Lệch hai bản'),card:!!document.querySelector('[data-block-id=duoc-p-iip]'),sub:location.search})"), errs)
