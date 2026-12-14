import json
from playwright.sync_api import sync_playwright
ids=['chDairyInput','chMilk','chMilkPowder','chMilkYoY','chDSImpYear','chDSImpMonth','chDairyGM','chDairyLag','chDairyRev','chDairyPE','chDairyPlan','chDairyChain','chDSImpMkt','chDSSelf']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8942/Sua/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""(ids)=>ids.map(i=>{const e=document.getElementById(i);if(!e)return [i,null];const c=e.closest('[data-block-id]');const pane=e.closest('.majorpane');const sub=e.closest('.supply-pane,.pane-subpane,[data-sub]');return [i,e.tagName,c&&c.dataset.blockId,pane&&pane.dataset.tab,sub&&(sub.id||sub.dataset.sub),(c&&c.querySelector('.chart-title')||{}).textContent]})""",ids)
    for x in r: print(x)
    print(pg.evaluate("[...document.querySelectorAll('.majorpane [id^=\"of-mt\"]')].map(e=>e.id).join(',')"))
    print(pg.evaluate("[...document.querySelectorAll('.supply-pane,.pane-subpane')].map(e=>e.id+'|'+(e.dataset.sub||'')).join('  ')"))
    b.close()
