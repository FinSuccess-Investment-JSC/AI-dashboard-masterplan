import json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',8946),functools.partial(Q,directory='D:/Github/Repo-phan-tich-nganh/wt-research-audit'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
want=['pb-10','pb-11','pb-13','pb-15','pb-16','pb-all-61','pb-u-brent','pb-u-brent-t','pb-c-gas-brent','pb-c-phos-px','pb-30','pb-31','pb-32','pb-33','pb-34','pb-35','pb-all-42','pb-all-21','pb-all-64','pb-all-63a','pb-all-63b','pb-00','pb-04']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://localhost:8946/Phan-bon/index.html',wait_until='load'); pg.wait_for_timeout(3000)
    pg.evaluate("showMajorTab('mt2')"); pg.wait_for_timeout(600)
    for sub in ['all','urea','gas','phos','npk']:
        pg.evaluate(f"document.querySelector('#pane-mt2 .pp-tab[data-sub=\"{sub}\"]').click()"); pg.wait_for_timeout(900)
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(50)
    r=pg.evaluate("""(w)=>w.map(id=>{const c=document.querySelector('[data-block-id="'+id+'"]');const h=document.getElementById(id+'-host');const sp=c&&c.closest('.pane-subpane');const mp=c&&c.closest('.majorpane');return [id,!!c,!!h,sp&&sp.id,mp&&mp.dataset.tab]})""",want)
    for x in r: print(x)
    b.close()
srv.shutdown()
