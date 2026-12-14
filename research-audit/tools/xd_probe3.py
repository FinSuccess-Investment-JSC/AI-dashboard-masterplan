from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8935/Xay-dung/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>document.querySelectorAll('.majortabbtn')[1].click()"); pg.wait_for_timeout(1200)
    h=pg.evaluate("document.body.scrollHeight")
    for y in range(0,h,700): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
    for c in ['chPubInv','chPubYtd','chCredit','chGdpCons','chBasket']:
        print(c, pg.evaluate("(c)=>{const card=document.getElementById(c).closest('.card');return card.innerHTML.replace(/<canvas[^>]*>/g,'').replace(/<svg.*?<\/svg>/gs,'').slice(0,100)+' ... '+[...card.querySelectorAll('details,.chart-card-actions')].map(e=>e.textContent).join(' // ')}",c)[:1300]); print()
    b.close()
