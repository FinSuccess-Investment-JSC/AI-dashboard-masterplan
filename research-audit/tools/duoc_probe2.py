from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:18945/Duoc/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    for name in ['Tổng quan ngành','Bức tranh ngành','Tài chính ngành']:
        pg.evaluate("n=>[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()===n).click()",name); pg.wait_for_timeout(1500)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60)
        print(name, pg.evaluate("()=>({n:document.querySelectorAll('[data-fin-kq]').length,ids:['duoc-p-api-host','duoc-p-origin-host','duoc-p-iip-host'].filter(i=>document.getElementById(i))})"))
    print(pg.evaluate("()=>[...document.querySelectorAll('[data-fin-kq]')].map(e=>e.dataset.finKq+': '+e.innerText.replace(/\\n/g,' | '))"))
    print(pg.evaluate("()=>(document.body.innerText.match(/Nhà máy chạy[\\s\\S]{0,160}/)||[''])[0]"))
    print(pg.evaluate("()=>(document.body.innerText.match(/Định giá ngành dược[\\s\\S]{0,160}/)||[''])[0]"))
    print(pg.evaluate("()=>document.querySelector('[data-block-id=duoc-60]')?.parentElement?.className"))
