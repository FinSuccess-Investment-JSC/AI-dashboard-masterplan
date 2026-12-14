from playwright.sync_api import sync_playwright
U='http://localhost:8936/Vat-lieu-xay-dung/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto(U+'#mt2',wait_until='load'); pg.wait_for_timeout(4000)
    for _ in range(10):
        pg.mouse.wheel(0,1500); pg.wait_for_timeout(200)
    print(pg.evaluate("document.getElementById('vl-hero-test').textContent"))
    print(pg.evaluate("(document.querySelector('[data-block-id=xd-20]')||{}).innerText"))
    print(pg.evaluate("[...document.querySelectorAll('.kpi')].map(k=>k.innerText.replace(/\\n/g,' | ')).filter(t=>/PCB40|xi măng lũy kế|Sản lượng xi măng/.test(t)).join('\\n')"))
    print(pg.evaluate("(document.getElementById('xd-cement-coal')||{}).innerText.slice(0,500)"))
    print(pg.evaluate("document.querySelector('.sa-cat-list')?document.querySelector('.sa-cat-list').innerText.slice(0,500):'no catalyst list'"))
    b.close()
