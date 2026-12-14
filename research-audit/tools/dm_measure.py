import sys, json, asyncio
from playwright.sync_api import sync_playwright
tag=sys.argv[1]
out={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:200])) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:200])))
    pg.on('requestfailed',lambda r: errs.append(('reqfail',r.url[-80:])))
    pg.goto('http://localhost:8927/Det-may/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    tabs=pg.evaluate("[...document.querySelectorAll('.majortabbtn')].map(b=>b.getAttribute('onclick')||b.dataset.tab||b.textContent)")
    out['tabs']=tabs
    counts={}
    ids=pg.evaluate("[...document.querySelectorAll('.majorpane')].map(p=>p.dataset.tab)")
    for t in ids:
        pg.goto('http://localhost:8927/Det-may/index.html#'+t); pg.wait_for_timeout(3500)
        for _ in range(6):
            pg.mouse.wheel(0,1500); pg.wait_for_timeout(250)
        pg.evaluate("window.scrollTo(0,0)")
        c=pg.evaluate(f"""(()=>{{const p=document.querySelector('.majorpane[data-tab="{t}"]');if(!p)return null;
        return {{canvas:p.querySelectorAll('canvas').length,svg:[...p.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>150&&s.getBoundingClientRect().height>80).length,text:p.innerText.length}}}})()""")
        counts[t]=c
        if t in ('mt2','mt15'):
            pg.wait_for_timeout(800); pg.screenshot(path=f'research-audit/shots/Det-may-{tag}-{t}.png')
    out['counts']=counts; out['errors']=errs
    b.close()
json.dump(out,open(f'research-audit/shots/Det-may-{tag}.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
