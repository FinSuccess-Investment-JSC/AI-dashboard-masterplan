from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://127.0.0.1:9124/Dau-khi/index.html',wait_until='load'); pg.wait_for_timeout(3500)
    pg.evaluate("()=>document.querySelector('.majortabbtn[data-tab=\"mt2\"]').click()"); pg.wait_for_timeout(2000)
    print(pg.evaluate("""()=>{const c=document.querySelector('#chGasDomPrice');if(!c)return null;const cv=c.closest('.card,.rf-card,div')?.querySelector('canvas')||c;const ch=window.Chart.getChart(c.tagName==='CANVAS'?c:c.querySelector('canvas'));return [c.tagName,!!ch, ch&&ch.data.labels.length, ch&&ch.data.datasets[0].data.filter(x=>x!=null).length, c.closest('[id^=pane]')?.id]}"""))
    c=pg.query_selector('#chGasDomPrice'); c.scroll_into_view_if_needed(); pg.wait_for_timeout(800)
    pg.screenshot(path='research-audit/shots/R3-Dau-khi-gasprice.png')
    b.close()
