import sys, threading, functools, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a,**k): pass
def run(root, port):
    srv=ThreadingHTTPServer(("127.0.0.1",port),functools.partial(H,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page()
        pg.clock.set_fixed_time("2026-12-14T09:00:00+07:00")
        pg.goto(f"http://127.0.0.1:{port}/Ca-tra/index.html?lazy=0&sub=policy&pol=iuu#mt2"); pg.wait_for_timeout(6000)
        pg.evaluate("async()=>{const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,30));}}"); pg.wait_for_timeout(1500)
        r=pg.evaluate("()=>Object.values(Chart.instances).flatMap(c=>c.data.datasets.filter(d=>d.label==='Thời gian chịu thẻ vàng').map(d=>JSON.stringify({labels:c.data.labels,data:d.data})))")
        b.close()
    srv.shutdown(); return r
a=run("D:/Github/Repo-phan-tich-nganh/wt-doc-dien",8993); b=run("D:/Github/Repo-phan-tich-nganh/wt-sector-present",8995)
print("before",a); print("after",b); print("IDENTICAL" if a==b and a else "DIFF")
