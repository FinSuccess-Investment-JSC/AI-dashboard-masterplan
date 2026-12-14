import sys, json
from playwright.sync_api import sync_playwright
tag=sys.argv[1]; pages=sys.argv[2:] or ['Dien','Duoc','Ca-tra']
out={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for page in pages:
        pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]
        pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:160])) if m.type=='error' else None)
        pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:160])))
        pg.goto(f'http://localhost:9101/{page}/index.html',wait_until='load'); pg.wait_for_timeout(4000)
        tabs=pg.eval_on_selector_all('.majortabbtn','els=>els.map(e=>[e.dataset.tab,e.textContent.trim()])')
        counts={}
        for t,name in tabs:
            pg.evaluate(f"()=>{{const b=document.querySelector('.majortabbtn[data-tab=\"{t}\"]');b&&b.click()}}"); pg.wait_for_timeout(1200)
            h=pg.evaluate("document.body.scrollHeight")
            for y in range(0,min(h,30000),800): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(40)
            pg.wait_for_timeout(600)
            counts[name]=pg.evaluate("()=>{const q=document.querySelector('.majorpane:not([hidden])');return q?q.querySelectorAll('canvas').length:null}")
        cyc=pg.evaluate("""()=>({fwd:[...document.querySelectorAll('a[data-cl-fwd]')].filter(a=>!a.hidden).length,fwdAll:document.querySelectorAll('a[data-cl-fwd]').length,back:document.querySelectorAll('.cl-back').length})""")
        out[page]={'counts':counts,'errors':errs,'links':cyc}
        pg.close()
    b.close()
json.dump(out,open(f'research-audit/round3/ui_{tag}.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
for k,v in out.items(): print(k,v['counts'],len(v['errors']),v['links'],v['errors'][:3])
