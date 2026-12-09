#!/usr/bin/env python3
"""Real-browser smoke + chart-integrity test for the static multi-sector dashboard site.

Usage:  python scripts/platform/browser_smoke.py [--routes power,oil] [--no-screenshots] [--timeout 240]
Outputs in data-platform/browser/ (see BROWSER_TEST_REPORT.md).
Read-only with respect to the site: it only serves the repo statically and drives Chromium.
"""
import argparse, csv, http.server, json, os, re, socketserver, statistics, sys, threading, time
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse, unquote

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data-platform" / "browser"
PREFIX = "/AI-dashboard-masterplan/"
MIME = {".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
        ".woff2": "font/woff2", ".webp": "image/webp", ".ico": "image/x-icon", ".csv": "text/csv"}


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_HEAD(self):
        # Pages probe files with HEAD (e.g. Duoc pharma-tender price index); serve headers like a static host.
        self._head_only = True
        self.do_GET()

    def do_GET(self):
        p = unquote(urlparse(self.path).path)
        if not p.startswith(PREFIX):
            self.send_error(404); return
        name = p[len(PREFIX):]
        if not name or name.endswith("/"):
            name += "index.html"
        f = (ROOT / name).resolve()
        if ROOT not in f.parents or not f.is_file():
            self.send_error(404); return
        data = f.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(f.suffix.lower(), "application/octet-stream"))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if getattr(self, "_head_only", False):
            return
        try:
            self.wfile.write(data)
        except Exception:
            pass

    do_HEAD = do_GET


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


INIT_JS = r"""
window.__rej = [];
window.addEventListener('unhandledrejection', e => { try { window.__rej.push(String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 400)); } catch (_) {} });
window.__smoke = (() => {
  const TOKEN = /(?<![\w.-])-?(NaN|undefined|Infinity|null)(?![\w-])/;
  const vis = el => {
    if (!el || !el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({checkVisibilityCSS: true})) return false;
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  };
  const cssPath = el => {
    if (el.id) return '#' + el.id;
    const parts = []; let n = el;
    for (let i = 0; n && n.nodeType === 1 && n !== document.body && i < 4; i++, n = n.parentElement) {
      const sib = n.parentElement ? [...n.parentElement.children].indexOf(n) + 1 : 1;
      parts.unshift(n.tagName.toLowerCase() + (n.classList[0] ? '.' + n.classList[0] : '') + ':nth-child(' + sib + ')');
    }
    return parts.join('>');
  };
  const title = el => {
    const h = el.querySelector('h1,h2,h3,h4,h5,.chart-title,.card-title,summary,strong,b,figcaption');
    return ((h && h.textContent) || el.getAttribute('aria-label') || el.getAttribute('data-block-title') || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  };
  const analyzeCanvas = c => {
    const r = {w: c.width, h: c.height, shown: vis(c), instance: false, type: '', datasets: 0, points: 0, nonfinite: 0, blank: null};
    try {
      const ch = window.Chart && window.Chart.getChart ? window.Chart.getChart(c) : null;
      if (ch) {
        r.instance = true; r.type = (ch.config && ch.config.type) || '';
        const ds = (ch.data && ch.data.datasets) || []; r.datasets = ds.length;
        const cnt = v => { if (v == null) return; if (typeof v === 'number') { if (Number.isFinite(v)) r.points++; else r.nonfinite++; }
          else if (Array.isArray(v)) v.forEach(cnt); else if (typeof v === 'object') { const y = ('y' in v) ? v.y : ('r' in v ? v.r : ('v' in v ? v.v : (v.value))); if (y === undefined) r.points++; else cnt(y); } else if (typeof v === 'string' && v !== '') r.points++; };
        ds.forEach(d => (d.data || []).forEach(cnt));
      }
    } catch (e) { r.err = String(e).slice(0, 100); }
    try {
      if (c.width > 0 && c.height > 0) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const N = 28; let first = null, same = true, anyAlpha = false;
          for (let i = 0; i < N && same; i++) for (let j = 0; j < N; j++) {
            const d = ctx.getImageData(Math.min(c.width - 1, Math.floor((i + .5) * c.width / N)), Math.min(c.height - 1, Math.floor((j + .5) * c.height / N)), 1, 1).data;
            if (d[3] > 0) anyAlpha = true;
            const k = d[0] + ',' + d[1] + ',' + d[2] + ',' + d[3];
            if (first === null) first = k; else if (k !== first) { same = false; break; }
          }
          r.blank = !anyAlpha || same;
        }
      } else r.blank = true;
    } catch (e) { r.blank = null; r.err = String(e).slice(0, 100); }
    return r;
  };
  const analyze = (el, idx) => {
    const rect = el.getBoundingClientRect();
    const canv = [...el.querySelectorAll('canvas')].map(analyzeCanvas);
    const svgs = [...el.querySelectorAll('svg')].filter(s => !s.closest('button,a,summary,[role=button]')).filter(s => { const b = s.getBoundingClientRect(); return b.width >= 80 && b.height >= 40; })
      .map(s => ({marks: s.querySelectorAll('path,rect,circle,line,polyline,polygon,ellipse,text').length}));
    const tables = el.querySelectorAll('table').length;
    const maps = el.querySelectorAll('.leaflet-container,[class*="map" i] svg,[class*="map" i] canvas').length;
    const text = (el.innerText || '');
    const m = text.match(TOKEN);
    let tok = null; if (m) { const i = m.index; tok = text.slice(Math.max(0, i - 40), i + m[0].length + 20).replace(/\s+/g, ' '); }
    return {id: el.getAttribute('data-block-id') || ('gen:' + cssPath(el)), has_id: el.hasAttribute('data-block-id'), title: title(el),
      canvases: canv, svgs, tables, maps, token: tok, token_word: m ? m[1] : null, width: Math.round(rect.width), height: Math.round(rect.height), textlen: text.length};
  };
  const activePane = () => { const ps = [...document.querySelectorAll('.majorpane')].filter(vis); return ps[0] || document.body; };
  const collect = () => {
    const pane = activePane();
    const set = new Set(); const all = [...pane.querySelectorAll('[data-block-id]')];
    let hidden = 0;
    all.forEach(e => { if (vis(e)) set.add(e); else hidden++; });
    pane.querySelectorAll('canvas').forEach(c => { if (!vis(c)) return; if (c.closest('[data-block-id]')) return;
      const host = c.closest('.card,.chart-card,.compact-chart-card,figure,article,section') || c.parentElement; if (host && vis(host)) set.add(host); });
    pane.querySelectorAll('svg').forEach(s => { if (s.closest('button,a,summary,[role=button],[data-block-id]')) return; const b = s.getBoundingClientRect(); if (b.width < 160 || b.height < 80) return;
      if (s.querySelectorAll('path,rect,circle,line,polyline,polygon,text').length < 5) return;
      const host = s.closest('.card,.chart-card,.compact-chart-card,figure,article,section') || s.parentElement; if (host && vis(host)) set.add(host); });
    const els = [...set];
    const leaves = els.filter(e => e.hasAttribute('data-block-id') || !els.some(o => o !== e && e.contains(o)));
    document.querySelectorAll('[data-smoke-card]').forEach(e => e.removeAttribute('data-smoke-card'));
    leaves.forEach((e, i) => e.setAttribute('data-smoke-card', String(i)));
    return {hidden, cards: leaves.map((e, i) => analyze(e, i)), pane_text_token: (() => { const t = pane.innerText || ''; const m = t.match(TOKEN); return m ? t.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).replace(/\s+/g, ' ') : null; })()};
  };
  const reanalyze = async i => { const e = document.querySelector('[data-smoke-card="' + i + '"]'); if (!e) return null;
    e.scrollIntoView({block: 'center'}); await new Promise(r => setTimeout(r, 450)); window.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 250)); return analyze(e, i); };
  const scrollPane = async () => {
    const step = Math.max(300, Math.floor(innerHeight * 0.7)); let y = 0;
    for (let i = 0; i < 80; i++) { window.scrollTo(0, y); window.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 90));
      const h = document.documentElement.scrollHeight; if (y + innerHeight >= h - 4) break; y += step; }
    await new Promise(r => setTimeout(r, 400)); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 150));
  };
  const tabs = () => {
    let top = [...document.querySelectorAll('.majortabbtn')].filter(vis); let hid = false;
    if (!top.length) { top = [...document.querySelectorAll('.majortabbtn')]; hid = top.length > 0; }
    return top.map((b, i) => { b.setAttribute('data-smoke-top', String(i)); return {hidden_btn: hid, i, label: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), key: b.getAttribute('data-tab') || ''}; });
  };
  const subtabs = () => {
    const pane = activePane(); const out = [];
    pane.querySelectorAll('[role=tab],.tabbtn,.supply-tabs button,.subtabs button,.tabs button').forEach(b => {
      if (b.classList.contains('majortabbtn') || !vis(b)) return;
      if (!b.hasAttribute('data-smoke-sub')) b.setAttribute('data-smoke-sub', 'n' + (window.__subn = (window.__subn || 0) + 1));
      out.push({sid: b.getAttribute('data-smoke-sub'), label: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)});
    });
    return out;
  };
  const metrics = () => ({dom: document.querySelectorAll('*').length, heap: (performance.memory && performance.memory.usedJSHeapSize) || null});
  return {collect, reanalyze, scrollPane, tabs, subtabs, metrics, activePane: () => { const p = activePane(); return p === document.body ? 'body' : (p.getAttribute('data-tab') || p.id || 'pane'); }};
})();
"""

GOOD = ("chart_ok", "table", "svg_ok", "non_chart", "map", "canvas_custom_ok")


def slug(s):
    s = re.sub(r"[^\w\-]+", "-", s, flags=re.U).strip("-")
    return s[:50] or "tab"


def classify(c):
    # Hidden canvases (display:none / 0 px, e.g. a chart swapped for a table) are not what the reader sees.
    cv = [x for x in c["canvases"] if x.get("shown", True)]
    if cv:
        inst = [x for x in cv if x["instance"]]
        if inst:
            if all(x["points"] == 0 for x in inst):
                return "chart_empty"
            if all(x["blank"] for x in inst):
                return "chart_blank"
            return "chart_ok"
        if all(x["blank"] for x in cv):
            return "chart_blank"
        return "canvas_custom_ok"  # drawn canvas without Chart.js instance (custom renderer)
    if c["svgs"]:
        # Donuts/arcs legitimately have 1-4 marks; only an SVG with no marks at all is empty.
        return "svg_ok" if any(s["marks"] >= 1 for s in c["svgs"]) else "svg_empty"
    if c["tables"]:
        return "table"
    if c["maps"]:
        return "map"
    return "non_chart"


RAF = "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"


def click_by_attr(page, attr, val, js_only=False):
    sel = f'[{attr}="{val}"]'
    try:
        if js_only:
            raise RuntimeError("js click")
        page.locator(sel).click(timeout=3000)
    except Exception:
        page.evaluate("s=>document.querySelector(s).click()", sel)


def test_route(factory, base, route, folder, version, args, budget):
    t_start = time.time(); deadline = t_start + budget
    path = "" if folder == "./" else folder
    rec = {"route": route, "folder": folder, "url": f"{base}{path}?v={version}", "status": None, "load_ms": None,
           "console_errors": [], "page_errors": [], "unhandled_rejections": [], "http_errors": [], "external_failures": [],
           "failed_requests": [], "tabs": [], "cards": [], "requests": 0, "bytes": 0, "dup_requests": {}, "dom_nodes": None,
           "heap_bytes": None, "fatal": None, "crashed": False, "notes": []}
    ctx = factory()
    page = ctx.new_page(); page.set_default_timeout(12000)
    reqs = []
    page.on("console", lambda m: rec["console_errors"].append({"text": m.text[:400], "loc": (m.location or {}).get("url", "")}) if m.type == "error" else None)
    page.on("pageerror", lambda e: rec["page_errors"].append(str(e)[:500]))
    page.on("crash", lambda *_: rec.__setitem__("crashed", True))
    page.on("request", lambda r: reqs.append(r))

    def on_resp(r):
        if r.status >= 400:
            (rec["http_errors"] if r.url.startswith(base) else rec["external_failures"]).append({"url": r.url, "status": r.status})
    page.on("response", on_resp)
    # Chromium reports ERR_ABORTED for a HEAD probe after its 200 response (no body): not a page failure.
    page.on("requestfailed", lambda r: None if (r.method == "HEAD" and "ERR_ABORTED" in (r.failure or "")) else
            (rec["failed_requests"] if r.url.startswith(base) else rec["external_failures"]).append({"url": r.url, "status": r.failure or "failed"}))
    page.add_init_script(INIT_JS)
    try:
        t0 = time.perf_counter()
        resp = page.goto(rec["url"], wait_until="load", timeout=45000)
        rec["load_ms"] = round((time.perf_counter() - t0) * 1000)
        rec["status"] = resp.status if resp else None
        try:
            page.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass
        page.wait_for_timeout(1200)
        tabs = page.evaluate("window.__smoke.tabs()")
        targets = tabs if tabs else [{"i": None, "label": "(page)", "key": ""}]
        seen = {}
        for t in targets:
            if time.time() > deadline:
                rec["notes"].append("route time budget exhausted"); break
            trec = {"label": t["label"], "key": t["key"], "switch_ms": None, "subtabs": [], "cards": 0, "hidden_blocks": 0, "pane_token": None, "error": None}
            try:
                if t["i"] is not None:
                    t0 = time.perf_counter()
                    click_by_attr(page, "data-smoke-top", t["i"], t.get("hidden_btn", False))
                    page.evaluate(RAF)
                    trec["switch_ms"] = round((time.perf_counter() - t0) * 1000)
                    page.wait_for_timeout(250)
                trec["pane"] = page.evaluate("window.__smoke.activePane()")
                states = [("", None)]; known = set(); idx = 0
                while idx < len(states) and idx < 45:
                    if time.time() > deadline:
                        trec["error"] = "route time budget exhausted"; break
                    sublabel, sid = states[idx]; idx += 1
                    if sid:
                        t1 = time.perf_counter()
                        try:
                            click_by_attr(page, "data-smoke-sub", sid)
                        except Exception as e:
                            trec["subtabs"].append({"label": sublabel, "error": str(e)[:100]}); continue
                        page.evaluate(RAF)
                        trec["subtabs"].append({"label": sublabel, "switch_ms": round((time.perf_counter() - t1) * 1000)})
                        page.wait_for_timeout(200)
                    page.evaluate("window.__smoke.scrollPane()")
                    page.wait_for_timeout(300)
                    res = page.evaluate("window.__smoke.collect()")
                    trec["hidden_blocks"] = max(trec["hidden_blocks"], res["hidden"])
                    if res["pane_text_token"] and not trec["pane_token"]:
                        trec["pane_token"] = (sublabel + ": " if sublabel else "") + res["pane_text_token"]
                    for ci, c in enumerate(res["cards"]):
                        cls = classify(c)
                        if c["canvases"] and (cls in ("chart_blank", "chart_empty") or not any(x["instance"] for x in c["canvases"])):
                            try:
                                c2 = page.evaluate("i=>window.__smoke.reanalyze(i)", ci)
                                if c2:
                                    c = c2; cls = classify(c)
                            except Exception:
                                pass
                        tp = " > ".join(x for x in [t["label"], sublabel] if x)
                        c["tab_path"] = tp; c["class"] = cls
                        prev = seen.get((tp, c["id"]))
                        if prev is None or (prev["class"] not in GOOD and cls in GOOD):
                            seen[(tp, c["id"])] = c
                    for s in page.evaluate("window.__smoke.subtabs()"):
                        if s["sid"] not in known:
                            known.add(s["sid"])
                            if not any(x[1] == s["sid"] for x in states):
                                states.append((s["label"], s["sid"]))
                if not args.no_screenshots:
                    try:
                        d = OUT / "screenshots" / route; d.mkdir(parents=True, exist_ok=True)
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=str(d / f"{slug(t['label'])}.png"), full_page=True, timeout=30000)
                    except Exception as e:
                        trec["screenshot_error"] = str(e)[:120]
            except Exception as e:
                trec["error"] = str(e)[:300]
            trec["cards"] = sum(1 for k in seen if k[0].split(" > ")[0] == t["label"])
            rec["tabs"].append(trec)
        rec["cards"] = list(seen.values())
        rec["unhandled_rejections"] = page.evaluate("window.__rej")
        m = page.evaluate("window.__smoke.metrics()")
        rec["dom_nodes"], rec["heap_bytes"] = m["dom"], m["heap"]
    except Exception as e:
        rec["fatal"] = str(e)[:400]
    finally:
        urls = Counter(); total = 0
        for r in reqs:
            try:
                if r.url.startswith("data:"):
                    continue
                urls[r.url] += 1
                try:
                    s = r.sizes(); total += (s.get("responseBodySize") or 0) + (s.get("responseHeadersSize") or 0)
                except Exception:
                    pass
            except Exception:
                pass
        rec["requests"] = sum(urls.values()); rec["bytes"] = total
        rec["dup_requests"] = {u: n for u, n in urls.items() if n > 1}
        rec["duration_s"] = round(time.time() - t_start, 1)
        try:
            ctx.close()
        except Exception:
            pass
    return rec


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--routes", default="", help="comma-separated route keys")
    ap.add_argument("--no-screenshots", action="store_true")
    ap.add_argument("--timeout", type=int, default=240, help="per-route time budget in seconds")
    ap.add_argument("--save-results", help="shard mode: write raw results JSON here instead of the reports")
    ap.add_argument("--merge", help="comma-separated raw results JSON files from shards: merge and write the reports")
    args = ap.parse_args()
    if args.merge:
        version = json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))["version"]
        order = list(json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))["routes"])
        merged = []
        for f in args.merge.split(","):
            merged += json.loads(Path(f).read_text(encoding="utf-8"))
        merged.sort(key=lambda r: order.index(r["route"]) if r["route"] in order else 999)
        OUT.mkdir(parents=True, exist_ok=True)
        write_outputs(merged, version)
        print(f"merged {len(merged)} routes from {len(args.merge.split(','))} shards")
        return
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    manifest = json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))
    routes = manifest["routes"]; version = manifest["version"]
    if args.routes:
        want = [x.strip() for x in args.routes.split(",") if x.strip()]
        bad = [w for w in want if w not in routes]
        if bad:
            print("unknown routes:", bad, "available:", list(routes)); sys.exit(2)
        routes = {k: routes[k] for k in want}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "screenshots").mkdir(parents=True, exist_ok=True)
    gi = OUT / "screenshots" / ".gitignore"
    if not gi.exists():
        gi.write_text("*.png\n")
    srv = Server(("127.0.0.1", 0), Handler); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}{PREFIX}"
    results = []
    with sync_playwright() as pw:
        def launch():
            try:
                return pw.chromium.launch(headless=True)
            except Exception:
                return pw.chromium.launch(headless=True, executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe")
        browser = launch()
        for n, (route, folder) in enumerate(routes.items(), 1):
            if not browser.is_connected():
                browser = launch()
            factory = lambda: browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", locale="vi-VN")
            print(f"[{n}/{len(routes)}] {route} ...", flush=True)
            try:
                r = test_route(factory, base, route, folder, version, args, args.timeout)
            except Exception as e:
                r = {"route": route, "folder": folder, "fatal": f"harness: {e}"[:300], "tabs": [], "cards": [], "console_errors": [], "page_errors": [],
                     "http_errors": [], "external_failures": [], "failed_requests": [], "unhandled_rejections": [], "dup_requests": {}}
            results.append(r)
            ch = Counter(c["class"] for c in r["cards"])
            print(f"    status={r.get('status')} load={r.get('load_ms')}ms tabs={len(r['tabs'])} cards={len(r['cards'])} {dict(ch)} "
                  f"jserr={len(r['page_errors'])} consoleerr={len(r['console_errors'])} fatal={r.get('fatal')}", flush=True)
        try:
            browser.close()
        except Exception:
            pass
    srv.shutdown()
    if args.save_results:
        Path(args.save_results).write_text(json.dumps(results, ensure_ascii=False, default=str), encoding="utf-8")
        return
    write_outputs(results, version)


def write_outputs(results, version):
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    cols = ["route", "tab_path", "block_id", "has_block_id", "title", "class", "canvases", "chart_instances", "datasets", "points",
            "nonfinite_values", "blank_canvases", "svg", "table", "token", "token_context", "width", "height"]
    rows = []
    for r in results:
        for c in r["cards"]:
            cv = c["canvases"]
            rows.append([r["route"], c["tab_path"], c["id"], c["has_id"], c["title"], c["class"], len(cv), sum(1 for x in cv if x["instance"]),
                         sum(x["datasets"] for x in cv), sum(x["points"] for x in cv), sum(x["nonfinite"] for x in cv),
                         sum(1 for x in cv if x["blank"]), len(c["svgs"]), c["tables"], c["token_word"] or "", c["token"] or "", c["width"], c["height"]])
    with open(OUT / "CHART_INTEGRITY_REPORT.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(cols); w.writerows(rows)
    failed = []
    for r in results:
        rt = r["route"]
        if r.get("fatal") or r.get("crashed") or (r.get("status") or 200) >= 400:
            failed.append({"route": rt, "kind": "page_load", "detail": r.get("fatal") or f"status {r.get('status')} crashed={r.get('crashed')}"})
        for e in r["page_errors"]: failed.append({"route": rt, "kind": "js_pageerror", "detail": e})
        for e in r["unhandled_rejections"]: failed.append({"route": rt, "kind": "unhandled_rejection", "detail": e})
        for e in r["console_errors"]: failed.append({"route": rt, "kind": "console_error", "detail": e["text"], "url": e["loc"]})
        for e in r["http_errors"]: failed.append({"route": rt, "kind": "same_origin_http_error", "detail": f'{e["status"]} {e["url"]}'})
        for e in r["failed_requests"]: failed.append({"route": rt, "kind": "same_origin_request_failed", "detail": f'{e["status"]} {e["url"]}'})
        for t in r["tabs"]:
            if t.get("error"): failed.append({"route": rt, "tab": t["label"], "kind": "tab_error", "detail": t["error"]})
            if t.get("pane_token"): failed.append({"route": rt, "tab": t["label"], "kind": "pane_text_token", "detail": t["pane_token"]})
        for c in r["cards"]:
            b = {"route": rt, "tab": c["tab_path"], "block_id": c["id"], "title": c["title"]}
            if c["class"] in ("chart_blank", "chart_empty", "svg_empty"):
                failed.append({**b, "kind": c["class"], "detail": f'canvases(instance,points,blank)={[(x["instance"], x["points"], x["blank"]) for x in c["canvases"]]}'})
            if c["token"]: failed.append({**b, "kind": "text_token_" + (c["token_word"] or ""), "detail": c["token"]})
            if any(x["nonfinite"] for x in c["canvases"]):
                failed.append({**b, "kind": "chart_nonfinite_values", "detail": str(sum(x["nonfinite"] for x in c["canvases"]))})
    (OUT / "FAILED_TESTS.json").write_text(json.dumps({"generated": now, "version": version, "count": len(failed), "failures": failed}, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "browser-log.json").write_text(json.dumps({r["route"]: {"url": r.get("url"), "console_errors": r["console_errors"], "page_errors": r["page_errors"],
        "unhandled_rejections": r["unhandled_rejections"], "http_errors": r["http_errors"], "failed_requests": r["failed_requests"],
        "external_failures": r["external_failures"]} for r in results}, ensure_ascii=False, indent=1), encoding="utf-8")
    perf = {"generated": now, "version": version, "viewport": "1440x900", "routes": {}}
    for r in results:
        sw = [t["switch_ms"] for t in r["tabs"] if t.get("switch_ms") is not None] + [s["switch_ms"] for t in r["tabs"] for s in t["subtabs"] if "switch_ms" in s]
        slow = max(([t["switch_ms"], t["label"]] for t in r["tabs"] if t.get("switch_ms") is not None), default=None)
        perf["routes"][r["route"]] = {"status": r.get("status"), "load_ms": r.get("load_ms"), "duration_s": r.get("duration_s"), "requests": r.get("requests"),
            "transferred_bytes": r.get("bytes"), "dom_nodes": r.get("dom_nodes"), "js_heap_bytes": r.get("heap_bytes"),
            "tab_switch_ms_median": round(statistics.median(sw)) if sw else None, "tab_switch_ms_max": max(sw) if sw else None,
            "slowest_top_tab": slow, "duplicate_request_urls": r.get("dup_requests", {})}
    (OUT / "PERFORMANCE_BASELINE.json").write_text(json.dumps(perf, ensure_ascii=False, indent=1), encoding="utf-8")
    allc = [c for r in results for c in r["cards"]]
    cnt = Counter(c["class"] for c in allc)
    ok_pages = [r for r in results if not r.get("fatal") and (r.get("status") or 0) < 400 and not r.get("crashed")]
    js_pages = [r["route"] for r in results if r["page_errors"] or r["unhandled_rejections"]]
    con_pages = [r["route"] for r in results if r["console_errors"]]
    L = ["# Browser smoke test report", "", f"Generated {now} - release `{version}` - viewport 1440x900, reduced motion, Chromium headless.", "",
         f"- Pages loaded OK: **{len(ok_pages)}/{len(results)}**; failed to load: {len(results) - len(ok_pages)}",
         f"- Top-level tabs tested: **{sum(len(r['tabs']) for r in results)}**; sub-tab states: {sum(len(t['subtabs']) for r in results for t in r['tabs'])}",
         f"- Cards/charts inspected: **{len(allc)}** - " + ", ".join(f"{k}={v}" for k, v in cnt.most_common()),
         f"- Pages with JS exceptions/unhandled rejections: **{len(js_pages)}** {js_pages}",
         f"- Pages with console errors: **{len(con_pages)}** {con_pages}",
         f"- Chart cards blank: {cnt['chart_blank']}, empty: {cnt['chart_empty']}, svg empty: {cnt['svg_empty']}",
         f"- Cards with NaN/undefined/Infinity/null text: {sum(1 for c in allc if c['token'])}",
         f"- Same-origin HTTP>=400 / failed: {sum(len(r['http_errors']) + len(r['failed_requests']) for r in results)}; external failures: {sum(len(r['external_failures']) for r in results)}", ""]
    L += ["## Per page", "", "| route | status | load ms | tabs | cards | ok | blank/empty | tokens | js err | console err | req | MB | DOM |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in results:
        c = Counter(x["class"] for x in r["cards"])
        L.append(f"| {r['route']} | {r.get('status')} | {r.get('load_ms')} | {len(r['tabs'])} | {len(r['cards'])} | {c['chart_ok'] + c['canvas_custom_ok'] + c['svg_ok']} | "
                 f"{c['chart_blank'] + c['chart_empty'] + c['svg_empty']} | {sum(1 for x in r['cards'] if x['token'])} | {len(r['page_errors']) + len(r['unhandled_rejections'])} | "
                 f"{len(r['console_errors'])} | {r.get('requests')} | {round((r.get('bytes') or 0) / 1e6, 1)} | {r.get('dom_nodes')} |")
    grp = Counter()
    for f in failed:
        if f["kind"] in ("js_pageerror", "console_error", "unhandled_rejection", "same_origin_http_error", "same_origin_request_failed"):
            grp[(f["kind"], re.sub(r"https?://127\.0\.0\.1:\d+", "", f["detail"])[:140])] += 1
    L += ["", "## Top error groups", ""] + [f"- {n}x `{k}` {d}" for (k, d), n in grp.most_common(15)]
    L += ["", "## Failed charts / token findings (first 40)", ""]
    for f in [x for x in failed if x["kind"].startswith(("chart_", "svg_", "text_token", "pane_text"))][:40]:
        L.append(f"- {f['route']} | {f.get('tab', '')} | {f.get('block_id', '')} | {f['kind']} | {f['detail'][:120]}")
    slow = sorted(results, key=lambda r: -(r.get("load_ms") or 0))[:5]
    L += ["", "## Slowest loads", ""] + [f"- {r['route']}: {r.get('load_ms')} ms (total route run {r.get('duration_s')} s)" for r in slow]
    (OUT / "BROWSER_TEST_REPORT.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print("\n".join(L[:14]))


if __name__ == "__main__":
    main()
