import sys, json
from playwright.sync_api import sync_playwright
tag=sys.argv[1]; port=sys.argv[2]; sub_shots = len(sys.argv)>3
out={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:200])) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:200])))
    pg.goto(f'http://localhost:{port}/O-to-xe-may/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    tabs=pg.eval_on_selector_all('.majortabbtn','els=>els.map(e=>e.textContent.trim())')
    counts={}
    for name in tabs:
        pg.evaluate(f"()=>{{const b=[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()==={json.dumps(name)});b.click()}}")
        pg.wait_for_timeout(1500)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60)
        pg.wait_for_timeout(800)
        counts[name]=pg.evaluate("""()=>{const pane=document.querySelector('.majorpane.active');if(!pane)return null;
          return {canvas:pane.querySelectorAll('canvas').length, svg:pane.querySelectorAll('svg').length, cards:pane.querySelectorAll('.card').length}}""")
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        if name in('Bức tranh ngành','Chu kỳ ngành','Tổng quan ngành'):
            k={'Bức tranh ngành':'mt2','Chu kỳ ngành':'mt15','Tổng quan ngành':'mt1'}[name]
            pg.screenshot(path=f'research-audit/shots/O-to-xe-may-{tag}-{k}.png')
    out['charts']=counts; out['errors']=errs
    b.close()
json.dump(out,open(f'research-audit/shots/O-to-xe-may-{tag}.measure.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False))
