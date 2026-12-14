import sys, json, time
from playwright.sync_api import sync_playwright
tag=sys.argv[1]
import threading, functools, http.server, socketserver
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
_h=functools.partial(Q,directory='D:/Github/Repo-phan-tich-nganh/wt-research-audit')
_srv=socketserver.ThreadingTCPServer(('127.0.0.1',8946),_h)
threading.Thread(target=_srv.serve_forever,daemon=True).start()
out={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900})
    errs=[]
    pg.on('console',lambda m: errs.append(('console.'+m.type,m.text[:200])) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append(('pageerror',str(e)[:200])))
    pg.goto('http://localhost:8946/Phan-bon/index.html',wait_until='load'); pg.wait_for_timeout(4000)
    tabs=pg.eval_on_selector_all('.majortabbtn','els=>els.map(e=>[e.textContent.trim(),e.getAttribute("onclick")])')
    out['tabs']=[t[0] for t in tabs]
    counts={}
    for name,oc in tabs:
        pg.evaluate(f"()=>{{const b=[...document.querySelectorAll('.majortabbtn')].find(x=>x.textContent.trim()==={json.dumps(name)});b.click()}}")
        pg.wait_for_timeout(1500)
        # scroll to trigger lazy
        h=pg.evaluate("document.body.scrollHeight")
        for y in range(0,h,700):
            pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(60)
        pg.wait_for_timeout(800)
        c=pg.evaluate("""()=>{const pane=document.querySelector('.majorpane.active');if(!pane)return null;
          return {canvas:pane.querySelectorAll('canvas').length, svg:[...pane.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>150 && s.getBoundingClientRect().height>60 && s.querySelectorAll('path,rect,circle,polyline,line').length>3).length, cards:pane.querySelectorAll('.card').length, tables:pane.querySelectorAll('table').length}}""")
        counts[name]=c
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        if 'Chu kỳ' in name or 'Bức tranh' in name:
            pg.screenshot(path=f'D:/Github/Repo-phan-tich-nganh/wt-research-audit/research-audit/shots/Phan-bon-{tag}-{'cycle' if 'Chu' in name else 'overview'}.png',full_page=False)
    out['counts']=counts; out['errors']=errs
    b.close()
json.dump(out,open(f'D:/Github/Repo-phan-tich-nganh/wt-research-audit/research-audit/shots/Phan-bon-{tag}.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False,indent=1))
_srv.shutdown()
