import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    pg.goto('http://localhost:8934/Thep/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()==='Bức tranh ngành').click()}"); pg.wait_for_timeout(600)
    for t in ['of-mt2-rebar-tab','of-mt2-china-tab','of-mt2-all-tab']:
        pg.evaluate("(t)=>document.getElementById(t)?.click()",t); pg.wait_for_timeout(1500)
        h=pg.evaluate('document.body.scrollHeight')
        for y in range(0,h,700): pg.evaluate('(y)=>scrollTo(0,y)',y); pg.wait_for_timeout(60)
    r=pg.evaluate("""()=>{const o={};for(const id of ['th-rb-21v','th-rb-22','th-rb-213','th-cn-16','th-rb-21','th-rb-27','th-rb-29','th-30']){const c=document.querySelector('[data-block-id="'+id+'"]');o[id]=c?{src:(c.querySelector('.pw-src')||{}).textContent?.slice(-60),canvas:c.querySelectorAll('canvas').length,note:(c.querySelector('details')||{}).textContent?.slice(0,80)}:null}return o}""")
    print(json.dumps(r,ensure_ascii=False,indent=1))
    # month mode in th-rb-21v
    pg.evaluate("()=>{const c=document.querySelector('[data-block-id=\"th-rb-21v\"]');[...c.querySelectorAll('button')].find(b=>b.textContent.trim()==='Tháng').click()}"); pg.wait_for_timeout(800)
    print(pg.evaluate("()=>{const c=document.querySelector('[data-block-id=\"th-rb-21v\"] canvas');const ch=Chart.getChart(c);return ch.data.labels.slice(-5)}"))
    pg.evaluate("()=>{const c=document.querySelector('[data-block-id=\"th-cn-16\"] canvas');window.__c=Chart.getChart(c)}")
    print(pg.evaluate("()=>window.__c&&window.__c.data.datasets.map(d=>d.spanGaps)"))
    # cycle links locate
    sc=json.load(open('data/cycle/steel.json',encoding='utf8'))['indicators']
    for i in sc:
        s=i.get('source_chart'); 
        if s: print(i['id'], pg.evaluate("(s)=>!!window.CycleLink.locate(s)",s))
    print('errors',errs)
    b.close()
