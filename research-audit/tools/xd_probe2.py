from playwright.sync_api import sync_playwright
import re
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8935/Xay-dung/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>document.querySelectorAll('.majortabbtn')[1].click()"); pg.wait_for_timeout(1200)
    h=pg.evaluate("document.body.scrollHeight")
    for y in range(0,h,700): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
    t=pg.evaluate("()=>document.querySelector('.majorpane.active').textContent")
    for k in ['vốn NSNN thực hiện','Lũy kế','Dư nợ tín dụng xây dựng T','GDP xây dựng giá hiện hành lũy','địa phương = tổng','Điểm T9/26','chưa đối chiếu']:
        for m in re.finditer(re.escape(k),t): print(k,'=>',t[max(0,m.start()-30):m.start()+380].replace('\n',' ')); print('--')
    b.close()
