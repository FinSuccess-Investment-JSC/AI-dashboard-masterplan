from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:18945/Duoc/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    def links():
        return pg.evaluate("()=>[...document.querySelectorAll('.cl-link')].map(a=>a.getAttribute('href')+(a.hidden?' H':''))")
    pg.evaluate("[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.includes('Chu kỳ')).click()"); pg.wait_for_timeout(2500)
    print(links())
    pg.evaluate("[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.includes('Bức tranh')).click()"); pg.wait_for_timeout(1500)
    h=pg.evaluate("document.body.scrollHeight")
    for y in range(0,h,600): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60)
    pg.evaluate("[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.includes('Chu kỳ')).click()"); pg.wait_for_timeout(2500)
    print(links())
