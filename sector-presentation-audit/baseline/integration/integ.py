"""Integration check (read-only): sp-head format, sp links/targets, terms, cl-period on Tong quan, report(), console errors."""
import sys, json, threading, functools, re, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

root, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
pages = sys.argv[4:]

class H(SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass

srv = ThreadingHTTPServer(("127.0.0.1", port), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()

JS_FORCE = "() => { const s=document.createElement('style'); s.textContent='*{content-visibility:visible!important;animation:none!important;transition:none!important}'; document.head.appendChild(s); }"
JS_SUBS = r"""(k) => {
  const pane = document.querySelector('.majorpane[data-tab="'+k+'"]') || document.getElementById('pane-'+k);
  if (!pane) return [];
  const vis = e => { const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return r.width>0 && r.height>0 && cs.visibility!=='hidden' && cs.display!=='none'; };
  const els = [...pane.querySelectorAll('.ov-tab,.pp-tab,.pp-subtab,[role="tab"],.tabbtn')].filter(vis);
  els.forEach((e,i)=> e.dataset.itg = k+'-'+i);
  return els.map(e => ({id: e.dataset.itg, label: (e.innerText||'').replace(/\s+/g,' ').trim().slice(0,80)}));
}"""
JS_COLLECT = r"""() => {
  const T = s => (s||'').replace(/\s+/g,' ').trim();
  const r = {};
  r.heads = [...document.querySelectorAll('.sp-head')].map(h => ({pane: (h.closest('.majorpane,[id^="pane-"]')||{}).id||'', txt: T(h.innerText||h.textContent).slice(0,160)}));
  r.links = [...document.querySelectorAll('a.sp-link,a.sp-kpi,.sp-head a,[class^="sp-"] a[href],[class*=" sp-"] a[href]')].map(a => ({href: a.getAttribute('href'), abs: a.href, tgt: a.dataset.spTarget||'', txt: T(a.textContent).slice(0,80)}));
  const m1 = document.querySelector('.majorpane[data-tab="mt1"]') || document.getElementById('pane-mt1');
  const m2 = document.querySelector('.majorpane[data-tab="mt2"]') || document.getElementById('pane-mt2');
  const tx = e => e ? (e.textContent||'') : '';
  const all = tx(m1) + '\n' + tx(m2);
  const cnt = re => (all.match(re)||[]).length;
  r.terms = {ndlt: cnt(/Nhận định lưu trữ/g), dlpp: cnt(/Dữ liệu & phương pháp/g), dlpp_alt: cnt(/Dữ liệu và phương pháp|Dữ liệu &amp; phương pháp|Phương pháp & dữ liệu/g),
    xemo: cnt(/Xem ở Bức tranh ngành/g), xem_alt: cnt(/Xem Bức tranh ngành|Xem tại Bức tranh|Xem trong Bức tranh/g), cungso: cnt(/Cùng số với/g), back: cnt(/← Bản đồ ngành/g)};
  const per = m1 ? [...m1.querySelectorAll('.cl-period')] : [];
  r.period_mt1_visible = per.filter(e => { const b=e.getBoundingClientRect(); return b.width>0 && b.height>0 && getComputedStyle(e).display!=='none'; }).length;
  r.period_mt1_total = per.length;
  r.report = (window.SectorPresent && window.SectorPresent.report) ? window.SectorPresent.report() : null;
  r.has_sp = !!window.SectorPresent;
  r.tabs = [...document.querySelectorAll('.majortabbtn')].map(b => T(b.innerText));
  r.subtabs_mt1 = m1 ? [...m1.querySelectorAll('.ov-tab,.pp-tab')].map(e => T(e.innerText).slice(0,60)) : [];
  r.subtabs_mt2 = m2 ? [...m2.querySelectorAll('.ov-tab,.pp-tab,.pp-subtab')].map(e => T(e.innerText).slice(0,60)) : [];
  return r;
}"""

res = {}
with sync_playwright() as p:
    br = p.chromium.launch()
    for f in pages:
        ctx = br.new_context(viewport={"width": 1440, "height": 900}, locale="vi-VN")
        ctx.route(re.compile(r"fonts\.(googleapis|gstatic)\.com"), lambda r: r.abort())
        pg = ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append("console:" + m.text[:160]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)[:160]))
        try:
            pg.goto(f"http://127.0.0.1:{port}/{f}/index.html?lazy=0", wait_until="load", timeout=90000)
            try: pg.wait_for_load_state("networkidle", timeout=15000)
            except Exception: pass
            pg.evaluate(JS_FORCE); pg.wait_for_timeout(1500)
            visited = []
            for k in ("mt1", "mt2"):
                pg.evaluate("k => { const b=document.querySelector('.majortabbtn[data-tab=\"'+k+'\"]'); if (b) b.click(); else if (window.showMajorTab) window.showMajorTab(k); }", k)
                pg.wait_for_timeout(1200)
                subs = pg.evaluate(JS_SUBS, k)
                for s in subs:
                    pg.evaluate("id => { const e=document.querySelector('[data-itg=\"'+id+'\"]'); if (e) e.click(); }", s["id"])
                    pg.wait_for_timeout(900)
                    visited.append(k + ":" + s["label"][:40])
            pg.evaluate("async () => { const h=document.documentElement.scrollHeight; for (let y=0;y<h;y+=1200){window.scrollTo(0,y); await new Promise(r=>setTimeout(r,20));} window.scrollTo(0,0); }")
            pg.wait_for_timeout(800)
            r = pg.evaluate(JS_COLLECT)
            # target existence
            tg = sorted({l["tgt"] for l in r["links"] if l["tgt"]})
            missing = pg.evaluate("ts => ts.filter(t => { try { return !document.querySelector(t); } catch(e) { return true; } })", tg)
            r["targets_total"] = len(tg); r["targets_missing"] = missing
            r["visited"] = visited
        except Exception as e:
            r = {"fail": str(e)[:300]}
        r["errors"] = errs
        res[f] = r
        ctx.close()
        print(f, "done", flush=True)
    br.close()
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
srv.shutdown()
