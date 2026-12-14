import sys, json
from playwright.sync_api import sync_playwright
tag=sys.argv[1]
U='http://localhost:8936/Vat-lieu-xay-dung/index.html'
out={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:200])) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:200])))
    pg.on('requestfailed',lambda r: errs.append(('reqfail',r.url[-80:])))
    pg.goto(U,wait_until='load'); pg.wait_for_timeout(4000)
    out['tabs']=pg.evaluate("[...document.querySelectorAll('.majortabbtn')].map(b=>b.textContent.trim())")
    ids=pg.evaluate("[...document.querySelectorAll('.majorpane')].map(p=>p.dataset.tab)")
    counts={}
    for t in ids:
        pg.goto(U+'#'+t); pg.wait_for_timeout(3500)
        for _ in range(10):
            pg.mouse.wheel(0,1500); pg.wait_for_timeout(250)
        pg.evaluate("window.scrollTo(0,0)")
        counts[t]=pg.evaluate(f"""(()=>{{const p=document.querySelector('.majorpane[data-tab="{t}"]');if(!p)return null;
        return {{canvas:p.querySelectorAll('canvas').length,svg:[...p.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>150&&s.getBoundingClientRect().height>80).length,text:p.innerText.length}}}})()""")
        if t in ('mt2','mt15','mt1'):
            pg.wait_for_timeout(800); pg.screenshot(path=f'research-audit/shots/Vat-lieu-xay-dung-{tag}-{t}.png')
    out['counts']=counts; out['errors']=errs
    out['has_ids']=pg.evaluate("Object.fromEntries(['chCement','chCementExp','coalChart','chPubInv','chIipNon','chCredit','chCementPrice'].map(i=>[i,!!document.getElementById(i)]))")
    b.close()
json.dump(out,open(f'research-audit/shots/Vat-lieu-xay-dung-{tag}.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
