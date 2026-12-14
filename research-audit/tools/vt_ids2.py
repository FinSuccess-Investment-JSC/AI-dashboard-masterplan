from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8948/Vien-thong/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    for t in ['mt2','mt14']:
        pg.evaluate(f"window.showMajorTab&&window.showMajorTab('{t}')"); pg.wait_for_timeout(800)
    print(pg.evaluate("""['vt-fx-fox-scope','vt-tw-seg','vt-fin-pnl','vt-fin-margin','vt-fin-capex','vt-gr-netadd','vt-gr-pen','vt-gr-index','vt-fin-intensity'].map(i=>{const e=document.querySelector('[data-block-id="'+i+'"]');return [i,e.id,e.tagName,(e.querySelector('canvas')||{}).id,(e.querySelector('h3,.chart-title')||{}).textContent]})"""))
    b.close()
