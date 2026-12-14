import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.goto('http://localhost:8935/Xay-dung/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    def tab(i):
        pg.evaluate(f"()=>document.querySelectorAll('.majortabbtn')[{i}].click()"); pg.wait_for_timeout(1200)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
        pg.wait_for_timeout(600)
    tab(0)
    print(pg.evaluate("()=>document.querySelector('[data-block-id=xd-02]').innerText"))
    tab(1)
    for cid in ['chPubInv','chPubYtd','chCredit','chGdpCons','chBasket']:
        r=pg.evaluate("""(c)=>{const card=document.getElementById(c).closest('.card');const ch=window.Chart&&Chart.getChart?Chart.getChart(card.querySelector('canvas')):null;
        return {ins:[...card.querySelectorAll('.chart-insight,.insight,.note-icon div,details div')].map(e=>e.innerText.slice(0,500)).slice(0,3),src:card.querySelector('.source-note,.chart-source,.pw-src')?.innerText?.slice(0,400),
        ds:ch?ch.data.datasets.map(d=>[d.label,d.data.length,d.data.slice(0,3),d.data.slice(-3)]):null,labels:ch?[ch.data.labels[0],ch.data.labels.at(-1)]:null}}""",cid)
        print(cid,json.dumps(r,ensure_ascii=False)[:1800])
    print(errs)
    b.close()
