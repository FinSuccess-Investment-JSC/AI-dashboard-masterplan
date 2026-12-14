import json
from playwright.sync_api import sync_playwright
ids=['chPubInv','chPubYtd','chCredit','chGdpCons','chBasket','chCement','chVlxdPrice','chCementExp']
blocks=['xd-40','xd-41','xd-30','xd-31','xd-72','xd-20','xd-fin-balances','xd-fin-adv','xd-22']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8935/Xay-dung/index.html',wait_until='load'); pg.wait_for_timeout(5000)
    for t in ['mt2','mt14']:
        pg.evaluate(f"()=>document.querySelector('.majortabbtn[onclick*=\"{t}\"]')?.click()"); pg.wait_for_timeout(1500)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
    r=pg.evaluate("""([ids,blocks])=>{const o={};for(const i of ids){const e=document.getElementById(i);o[i]=e?{tab:e.closest('.majorpane')?.dataset.tab,card:e.closest('[data-block-id]')?.dataset.blockId,vis:!!e.closest('.majorpane')}:null}
    for(const i of blocks){const e=document.querySelector('[data-block-id="'+i+'"]');o['blk:'+i]=e?{tab:e.closest('.majorpane')?.dataset.tab,sub:e.closest('[id$=-tab],.pane-subpane,.supply-pane')?.id}:null}
    return o}""",[ids,blocks])
    print(json.dumps(r,ensure_ascii=False,indent=1)); b.close()
