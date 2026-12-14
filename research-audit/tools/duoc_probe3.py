from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:18945/Duoc/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>({h:window.PHARMA_BRIEF.headline,s:window.PHARMA_BRIEF.score.map(x=>[x.name,x.big,x.mid,x.st]),e:window.PHARMA_BRIEF.events})")
    print(json.dumps(r,ensure_ascii=False,indent=1))
