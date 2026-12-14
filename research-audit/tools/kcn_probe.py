import sys, json
from playwright.sync_api import sync_playwright
tag = sys.argv[1]
out = {}
CNT = """(sel)=>{const p=document.querySelector(sel);if(!p)return null;return {canvas:p.querySelectorAll('canvas').length,svg:p.querySelectorAll('svg').length,cards:p.querySelectorAll('[data-block-id]').length}}"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console', lambda m: errs.append(('console.'+m.type, m.text[:200])) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror', str(e)[:200])))
    pg.on('requestfailed', lambda r: errs.append(('reqfail', r.url[-80:])))
    pg.goto('http://localhost:8926/Bat-dong-san-KCN/index.html', wait_until='load'); pg.wait_for_timeout(2500)
    counts={}
    for key in ['mt1','mt2','mt14','mt15','mt7']:
        pg.click(f'.majortabbtn[data-tab="{key}"]'); pg.wait_for_timeout(1500)
        subs = pg.eval_on_selector_all(f'#pane-{key} [role=tab], #pane-{key} .pane-subtab, #pane-{key} .kc-subtab, #pane-{key} .supply-tab', 'els=>els.map((e,i)=>i)')
        h = pg.evaluate("document.body.scrollHeight")
        for y in range(0, min(h,40000), 600):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
        pg.wait_for_timeout(700)
        counts[key]=pg.evaluate(CNT, f'#pane-{key}')
        if key=='mt2':
            ids=set()
            for i in range(6):
                pg.click(f'#pane-mt2 .pp-tab >> nth={i}'); pg.wait_for_timeout(1200)
                for y in range(0, 12000, 500):
                    pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
                pg.wait_for_timeout(500)
                counts[f'mt2/0{i+1}']=pg.evaluate(CNT, f'#pane-mt2')
                ids |= set(pg.evaluate("[...document.querySelectorAll('#pane-mt2 [data-block-id]')].map(e=>e.dataset.blockId)"))
            out['mt2_blocks']=sorted(ids)
        pg.evaluate("window.scrollTo(0,0)")
        if key in ('mt2','mt15'): pg.screenshot(path=f'research-audit/shots/Bat-dong-san-KCN-{tag}-{key}.png')
    out['counts']=counts; out['errors']=errs
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
