import sys, json
from playwright.sync_api import sync_playwright
tag=sys.argv[1]
out={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:200])) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:200])))
    pg.goto('http://localhost:8937/Nhua/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    tabs=pg.eval_on_selector_all('.majortabbtn','els=>els.map(e=>e.textContent.trim())')
    out['tabs']=tabs
    counts={}
    for name in tabs:
        pg.evaluate(f"()=>{{const b=[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()==={json.dumps(name)});b.click()}}")
        pg.wait_for_timeout(1500)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60)
        pg.wait_for_timeout(800)
        c=pg.evaluate("""()=>{const pane=document.querySelector('.majorpane.active');if(!pane)return null;
          return {canvas:pane.querySelectorAll('canvas').length, svg:[...pane.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>150 && s.getBoundingClientRect().height>60 && s.querySelectorAll('path,rect,circle,polyline,line').length>3).length, cards:pane.querySelectorAll('.card').length, tables:pane.querySelectorAll('table').length}}""")
        counts[name]=c
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        if name in('Bức tranh ngành','Chu kỳ ngành'):
            pg.screenshot(path=f'research-audit/shots/Nhua-{tag}-{"buc-tranh" if name.startswith("Bức") else "chu-ky"}.png')
    out['counts']=counts; out['errors']=errs
    b.close()
json.dump(out,open(f'research-audit/shots/Nhua-{tag}.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
