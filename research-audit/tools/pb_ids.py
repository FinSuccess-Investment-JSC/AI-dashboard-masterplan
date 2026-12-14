import json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8946),functools.partial(Q,directory='D:/Github/Repo-phan-tich-nganh/wt-research-audit'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8946/Phan-bon/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    res={}
    for tab in ['mt1','mt2','mt14']:
        pg.evaluate(f"showMajorTab('{tab}')"); pg.wait_for_timeout(800)
        subs=pg.eval_on_selector_all('.majorpane[data-tab="%s"] .supply-pane, .majorpane[data-tab="%s"] .pane-subpane'%(tab,tab),'els=>els.map(e=>e.id)')
        # click all sub-tab buttons
        btns=pg.eval_on_selector_all('.majorpane[data-tab="%s"] [aria-controls]'%tab,'els=>els.map(e=>e.getAttribute("aria-controls"))')
        for bid in btns:
            pg.evaluate(f"(()=>{{const b=document.querySelector('[aria-controls=\"{bid}\"]'); if(b) b.click();}})()"); pg.wait_for_timeout(500)
            h=pg.evaluate("document.body.scrollHeight")
            for y in range(0,h,800):
                pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
            info=pg.evaluate("""()=>[...document.querySelectorAll('.majorpane.active .card')].map(c=>({id:c.id,blk:c.dataset.blockId,host:[...c.querySelectorAll('[id]')].map(x=>x.id).filter(i=>/pb-/.test(i)).slice(0,3)})).filter(x=>x.id||x.blk)""")
            res[tab+':'+bid]=info
    print(json.dumps(res,ensure_ascii=False))
    b.close()
srv.shutdown()
