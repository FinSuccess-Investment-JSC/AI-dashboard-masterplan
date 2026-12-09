#!/usr/bin/env python3
"""Interaction tests (tabs, legend, tooltip, right-click calc menu, search, source links) per route at 1440x900.

Usage: python scripts/platform/interaction_tests.py [--routes power,oil]
Outputs: data-platform/interaction/INTERACTION_REPORT.md + interaction-results.json
"""
import argparse, json, sys, threading, time
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
from browser_smoke import Server, Handler, PREFIX, ROOT  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = ROOT / "data-platform" / "interaction"
SKIP_ROUTES = {"home": "iframe embed", "bank": "iframe embed", "securities": "iframe embed", "insurance": "iframe embed", "seafood": "stub"}
RAF = "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"

HELPERS = r"""
window.__it = (() => {
  const vis = el => { if (!el || !el.isConnected) return false; if (el.checkVisibility && !el.checkVisibility({checkVisibilityCSS: true})) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i += Math.max(1, s.length >> 12)) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
  const pane = () => [...document.querySelectorAll('.majorpane')].filter(vis)[0] || document.body;
  const snap = card => {
    const cv = card.querySelector('canvas'); const out = {};
    if (cv) { try { out.px = hash(cv.toDataURL()); } catch (e) { out.px = 'err'; } const ch = window.Chart && Chart.getChart(cv); if (ch) out.vis = ch.data.datasets.map((d, i) => ch.isDatasetVisible(i)).join(''); }
    out.html = hash(card.innerHTML.replace(/\s+/g, ' ').replace(/ hidden=""/g, '').slice(0, 20000));
    return out;
  };
  const cardOf = el => el.closest('.card,.chart-card,.compact-chart-card,figure,article') || el.parentElement;
  const tag = (el, k) => { if (!el.hasAttribute('data-it')) el.setAttribute('data-it', k + (window.__n = (window.__n || 0) + 1)); return el.getAttribute('data-it'); };
  const legendTargets = () => {
    const p = pane(), out = [], seen = new Set();
    p.querySelectorAll('.cts-legend').forEach(lg => { if (!vis(lg)) return; const b = [...lg.querySelectorAll('button[data-ct-series]')]; if (b.length < 2) return; const card = cardOf(lg); if (seen.has(card)) return; seen.add(card); out.push({kind: 'custom', card: tag(card, 'c'), btn: tag(b[0], 'b'), n: b.length}); });
    p.querySelectorAll('canvas').forEach(cv => { if (!vis(cv)) return; const ch = window.Chart && Chart.getChart(cv); if (!ch || ch.data.datasets.length < 2) return; const card = cardOf(cv); if (seen.has(card)) return; seen.add(card); out.push({kind: 'chartjs', card: tag(card, 'c'), canvas: tag(cv, 'v'), n: ch.data.datasets.length}); });
    return out.slice(0, 3);
  };
  const snapOf = id => { const c = document.querySelector('[data-it="' + id + '"]'); return c ? snap(c) : null; };
  const nativeLegend = id => { const cv = document.querySelector('[data-it="' + id + '"]'); const ch = Chart.getChart(cv); const li = ch.legend && ch.legend.legendItems; if (!li || !li.length || !ch.legend.legendHitBoxes.length) return null;
    let k = li.findIndex(x => !x.hidden); if (k < 0) k = 0; const hb = ch.legend.legendHitBoxes[k]; const r = cv.getBoundingClientRect(); return {x: r.left + hb.left + hb.width / 2, y: r.top + hb.top + hb.height / 2, idx: li[k].datasetIndex ?? li[k].index}; };
  const dsVis = id => { const cv = document.querySelector('[data-it="' + id + '"]'); const ch = Chart.getChart(cv); return ch.data.datasets.map((d, i) => ch.isDatasetVisible(i) ? 1 : 0).join(''); };
  const apiToggle = (id, i) => { const cv = document.querySelector('[data-it="' + id + '"]'); const ch = Chart.getChart(cv); ch.setDatasetVisibility(i, !ch.isDatasetVisible(i)); ch.update(); };
  const hoverTarget = () => {
    const p = pane(); const cvs = [...p.querySelectorAll('canvas')].filter(vis);
    for (const cv of cvs) { const ch = window.Chart && Chart.getChart(cv); if (!ch) continue; const t = ch.config.type; if (t !== 'line' && t !== 'bar') continue;
      for (let di = 0; di < ch.data.datasets.length; di++) { if (!ch.isDatasetVisible(di)) continue; const m = ch.getDatasetMeta(di);
        for (let i = 0; i < m.data.length; i++) { const raw = ch.data.datasets[di].data[i]; const y = raw && typeof raw === 'object' ? raw.y : raw; if (typeof y !== 'number' || !Number.isFinite(y)) continue;
          const pt = m.data[i].getCenterPoint ? m.data[i].getCenterPoint() : {x: m.data[i].x, y: m.data[i].y}; if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
          cv.scrollIntoView({block: 'center'}); const r2 = cv.getBoundingClientRect(); return {id: tag(cv, 'v'), x: r2.left + pt.x, y: r2.top + pt.y}; } } }
    return null; };
  const tooltipInfo = id => { const cv = document.querySelector('[data-it="' + id + '"]'); const ch = Chart.getChart(cv); const act = ch.tooltip.getActiveElements().length; const t = ch.tooltip; const txt = [].concat(t.title || [], ...(t.body || []).map(b => b.lines || []), t.footer || []).join(' | '); return {active: act, text: txt}; };
  const svgTip = () => { const els = [...pane().querySelectorAll('.ct-svg [data-ct-i]')].filter(vis); if (!els.length) return null; const e = els[Math.floor(els.length / 2)]; e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  const svgTipText = () => { const t = document.querySelector('.ct-tip'); return t && !t.hidden && vis(t) ? t.innerText : null; };
  const timeCanvas = skip => { const cvs = [...pane().querySelectorAll('canvas')].filter(vis).filter(c => c.closest('[data-ct-body],[id]') && Chart.getChart(c)); const c = cvs[skip]; if (!c) return null; c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {id: tag(c, 'v'), x: r.left + r.width / 2, y: r.top + r.height / 2, n: cvs.length}; };
  const bannerAnywhere = () => { const s = pane().querySelector('.ct-state'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : null; };
  const chartBad = () => { let bad = 0, total = 0, ex = ''; pane().querySelectorAll('canvas').forEach(c => { const ch = window.Chart && Chart.getChart(c); if (!ch) return; ch.data.datasets.forEach(d => (d.data || []).forEach(v => { const y = v && typeof v === 'object' && !Array.isArray(v) ? v.y : v; if (typeof y === 'number') { total++; if (!Number.isFinite(y)) { bad++; ex = String(y); } } })); }); return {bad, total, ex}; };
  const menuVisible = () => { const m = document.querySelector('.ct-menu'); return !!(m && !m.hidden && vis(m)); };
  const paneState = () => { const ps = [...document.querySelectorAll('.majorpane')]; return {visible: ps.filter(vis).map(p => p.getAttribute('data-tab') || p.id), total: ps.length}; };
  const tabBtns = () => [...document.querySelectorAll('.majortabbtn')].map((x, i) => { x.setAttribute('data-it-tab', i); return {i, label: (x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50), key: x.getAttribute('data-tab') || '', shown: vis(x)}; });
  return {pane, snapOf, legendTargets, nativeLegend, dsVis, apiToggle, hoverTarget, tooltipInfo, svgTip, svgTipText, timeCanvas, bannerAnywhere, chartBad, menuVisible, paneState, tabBtns};
})();
"""


def add(res, name, status, detail=""):
    res["checks"].append({"check": name, "status": status, "detail": str(detail)[:600]})


def click_js(page, sel):
    try:
        page.locator(sel).first.click(timeout=2500)
    except Exception:
        page.evaluate("s=>document.querySelector(s).click()", sel)


def run_route(browser, base, route, folder, version):
    res = {"route": route, "checks": [], "js_errors": []}
    if route in SKIP_ROUTES:
        add(res, "all", "skip", SKIP_ROUTES[route]); return res
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", locale="vi-VN")
    page = ctx.new_page(); page.set_default_timeout(8000)
    errs = res["js_errors"]
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
    page.on("console", lambda m: errs.append("console: " + m.text[:300]) if m.type == "error" and "Failed to load resource" not in m.text else None)
    page.add_init_script(HELPERS)
    path = "" if folder == "./" else folder
    url = f"{base}{path}?v={version}"
    try:
        page.goto(url, wait_until="load", timeout=45000)
        try: page.wait_for_load_state("networkidle", timeout=8000)
        except Exception: pass
        page.wait_for_timeout(1000)
    except Exception as e:
        add(res, "load", "fail", e); ctx.close(); return res

    # 1 tabs
    try:
        tabs = page.evaluate("__it.tabBtns()")
        if not tabs: add(res, "tabs", "skip", "no .majortabbtn")
        else:
            bad = []; e0 = len(errs)
            for t in tabs:
                click_js(page, f'[data-it-tab="{t["i"]}"]'); page.evaluate(RAF); page.wait_for_timeout(250)
                st = page.evaluate("__it.paneState()")
                if len(st["visible"]) != 1: bad.append(f'{t["label"]}: {len(st["visible"])} visible panes {st["visible"]}')
                elif t["key"] and st["visible"][0] != t["key"]: bad.append(f'{t["label"]}: visible {st["visible"]} != {t["key"]}')
            if len(errs) > e0: bad.append("JS errors: " + "; ".join(errs[e0:e0 + 2]))
            add(res, "tabs", "fail" if bad else "pass", f"{len(tabs)} tabs" + ("; " + " | ".join(bad[:4]) if bad else ""))
            res["tab_count"] = len(tabs)
            best, bi = -1, tabs[0]["i"]
            for t in tabs:
                click_js(page, f'[data-it-tab="{t["i"]}"]'); page.evaluate(RAF); page.wait_for_timeout(200)
                n = page.evaluate("[...__it.pane().querySelectorAll('canvas')].length")
                if n > best: best, bi = n, t["i"]
            click_js(page, f'[data-it-tab="{bi}"]'); page.wait_for_timeout(300)
    except Exception as e:
        add(res, "tabs", "fail", e)
    try:
        page.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);dispatchEvent(new Event('scroll'));await new Promise(r=>setTimeout(r,70));}scrollTo(0,0);await new Promise(r=>setTimeout(r,300));}""")
    except Exception: pass

    # 2 legend
    try:
        targets = page.evaluate("__it.legendTargets()")
        if not targets: add(res, "legend", "skip", "no chart with >=2 datasets / legend in active tab")
        for tg in targets:
            nm = f'legend[{tg["kind"]},{tg["n"]} series]'; e0 = len(errs)
            try:
                page.locator(f'[data-it="{tg["card"]}"]').scroll_into_view_if_needed(timeout=3000)
                before = page.evaluate("id=>__it.snapOf(id)", tg["card"])
                if tg["kind"] == "custom":
                    lb = page.locator(f'[data-it="{tg["card"]}"] .cts-legend button[data-ct-series]:visible').first
                    lb.click(timeout=3000); page.wait_for_timeout(700)
                    after = page.evaluate("id=>__it.snapOf(id)", tg["card"])
                    changed = after != before
                    page.locator(f'[data-it="{tg["card"]}"] .cts-legend button[data-ct-series]:visible').first.click(timeout=3000); page.wait_for_timeout(700)
                    restored = page.evaluate("id=>__it.snapOf(id)", tg["card"])
                    ok = changed and ((restored.get("vis") == before.get("vis")) if "vis" in before else ((restored.get("px") == before.get("px")) if "px" in before else restored.get("html") == before.get("html")))
                    why = "" if ok else ("no change after click" if not changed else f"not restored after second click: before={before} after={after} restored={restored}")
                else:
                    nl = page.evaluate("id=>__it.nativeLegend(id)", tg["canvas"])
                    v0 = page.evaluate("id=>__it.dsVis(id)", tg["canvas"])
                    if nl:
                        page.mouse.move(nl["x"], nl["y"]); page.mouse.click(nl["x"], nl["y"]); nm += " native-click"
                    else:
                        page.evaluate("id=>__it.apiToggle(id,0)", tg["canvas"]); nm += " api-toggle"
                    page.evaluate(RAF); v1 = page.evaluate("id=>__it.dsVis(id)", tg["canvas"])
                    if nl: page.mouse.click(nl["x"], nl["y"])
                    else: page.evaluate("id=>__it.apiToggle(id,0)", tg["canvas"])
                    page.evaluate(RAF); v2 = page.evaluate("id=>__it.dsVis(id)", tg["canvas"])
                    ok = v1 != v0 and v2 == v0; why = "" if ok else f"vis {v0}->{v1}->{v2}"
                if len(errs) > e0: ok = False; why += " JS error: " + errs[e0][:150]
                add(res, nm, "pass" if ok else "fail", why)
            except Exception as e:
                add(res, nm, "fail", e)
    except Exception as e:
        add(res, "legend", "fail", e)

    # 3 tooltip
    try:
        h = page.evaluate("__it.hoverTarget()")
        if h:
            page.mouse.move(h["x"] - 30, h["y"]); page.mouse.move(h["x"], h["y"], steps=4); page.wait_for_timeout(250)
            info = page.evaluate("id=>__it.tooltipInfo(id)", h["id"])
            bad = [w for w in ("NaN", "undefined", "Infinity", "null") if w in info["text"]]
            if info["active"] > 0 and not bad: add(res, "tooltip", "pass", info["text"][:100])
            else: add(res, "tooltip", "fail", f'active={info["active"]} bad={bad} text={info["text"][:120]}')
        else:
            s = page.evaluate("__it.svgTip()")
            if s:
                page.mouse.move(s["x"] - 5, s["y"]); page.mouse.move(s["x"], s["y"], steps=3); page.wait_for_timeout(250)
                t = page.evaluate("__it.svgTipText()")
                if t and not any(w in t for w in ("NaN", "undefined", "Infinity")): add(res, "tooltip", "pass", "svg tip: " + t[:80].replace("\n", " "))
                else: add(res, "tooltip", "fail", f"svg tip text={t!r}")
            else: add(res, "tooltip", "skip", "no hoverable Chart.js/SVG chart in active tab")
    except Exception as e:
        add(res, "tooltip", "fail", e)

    # 4 right-click menu
    try:
        done = False; e0 = len(errs)
        for k in range(6):
            tc = page.evaluate(f"__it.timeCanvas({k})")
            if not tc: break
            page.mouse.move(tc["x"], tc["y"]); page.mouse.click(tc["x"], tc["y"], button="right"); page.wait_for_timeout(200)
            if not page.evaluate("__it.menuVisible()"):
                page.keyboard.press("Escape"); continue
            done = True
            page.locator('.ct-menu button[data-calc="yoy"]').click(timeout=3000); page.evaluate(RAF); page.wait_for_timeout(300)
            ban = page.evaluate("__it.bannerAnywhere()")
            bad = page.evaluate("__it.chartBad()")
            try: page.locator('[data-ct-reset]').first.click(timeout=2500)
            except Exception: page.evaluate("document.querySelector('[data-ct-reset]')?.click()")
            page.evaluate(RAF); page.wait_for_timeout(250)
            after = page.evaluate("__it.bannerAnywhere()")
            probs = []
            if not ban or "cùng kỳ" not in ban: probs.append(f"banner after yoy={ban!r}")
            if after: probs.append(f"banner still present after reset={after!r}")
            if bad["bad"]: probs.append(f'{bad["bad"]} non-finite values e.g. {bad["ex"]}')
            if len(errs) > e0: probs.append("JS error: " + errs[e0][:150])
            add(res, "rightclick-yoy-reset", "fail" if probs else "pass", "; ".join(probs) or f"banner={ban!r}; {bad['total']} numeric points all finite")
            break
        if not done: add(res, "rightclick-yoy-reset", "skip", "no chart-types time chart opened a .ct-menu in active tab")
    except Exception as e:
        add(res, "rightclick-yoy-reset", "fail", e)

    # 5 search
    try:
        sel = page.evaluate("""()=>{const i=document.querySelector('#comparison-search');if(!i)return null;i.setAttribute('data-it','search');const p=i.closest('.majorpane');return {id:i.id,tab:p?p.getAttribute('data-tab'):null}}""")
        if not sel: add(res, "search", "skip", "no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested")
        else:
            if sel["tab"]:
                click_js(page, f'.majortabbtn[data-tab="{sel["tab"]}"]'); page.evaluate(RAF); page.wait_for_timeout(300)
            page.evaluate("""()=>{let e=document.querySelector('[data-it=search]');while(e&&e!==document.body){if(e.tagName==='DETAILS')e.open=true;if(e.id&&!(e.getBoundingClientRect().width>0)){const b=document.querySelector('[aria-controls="'+e.id+'"]');if(b)b.click();}e=e.parentElement}}"""); page.evaluate(RAF); page.wait_for_timeout(300)
            inp = page.locator('[data-it="search"]')
            if not page.evaluate("document.querySelector('[data-it=search]').getBoundingClientRect().width>0"):
                add(res, "search", "skip", "#comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)"); raise StopIteration
            inp.scroll_into_view_if_needed(timeout=4000)
            sym = page.evaluate("""()=>{const r=[...document.querySelectorAll('tbody tr[data-symbol]')];return r.length?[r[Math.min(2,r.length-1)].dataset.symbol,r.length]:null}""")
            if not sym: add(res, "search", "skip", f'{sel["id"]} present but no table rows[data-symbol]')
            else:
                tick, total = sym
                inp.fill(tick); page.wait_for_timeout(400)
                rows = page.evaluate("[...document.querySelectorAll('tbody tr[data-symbol]')].filter(r=>r.offsetParent).map(r=>r.dataset.symbol)")
                ok = len(rows) >= 1 and tick in rows and len(rows) <= total
                inp.fill(""); page.wait_for_timeout(300)
                back = page.evaluate("[...document.querySelectorAll('tbody tr[data-symbol]')].filter(r=>r.offsetParent).length")
                add(res, "search", "pass" if ok and back == total else "fail", f"'{tick}': {total} -> {len(rows)} rows ({rows[:3]}), cleared -> {back}")
    except StopIteration:
        pass
    except Exception as e:
        add(res, "search", "fail", e)

    # 6 links
    try:
        hrefs = page.evaluate("""()=>[...new Set([...document.querySelectorAll('.source-note a[href], .card a[href], [class*=source] a[href], footer a[href]')].map(a=>a.href).filter(Boolean))]""")
        origin = urlparse(base).scheme + "://" + urlparse(base).netloc
        internal = [h for h in hrefs if h.startswith(origin)]; external = [h for h in hrefs if not h.startswith(origin)]
        badi, bade = [], []
        for h in internal[:80]:
            h0 = h.split("#")[0]
            if not h0 or h0 == url.split("#")[0]: continue
            try:
                r = page.request.get(h0, timeout=8000)
                if r.status != 200: badi.append(f"{r.status} {h0.replace(base, '')}")
            except Exception:
                badi.append(f"ERR {h0.replace(base, '')}")
        for h in external:
            p = urlparse(h)
            if p.scheme not in ("http", "https", "mailto", "tel") or (p.scheme.startswith("http") and (not p.netloc or "." not in p.netloc or " " in h)): bade.append(h[:100])
        if not hrefs:
            add(res, "links", "skip", "no links in source notes/cards")
        else:
            d = f"{len(internal)} internal (200-checked), {len(external)} external (syntax only)"
            if badi: d += f"; broken internal: {badi[:5]}"
            if bade: d += f"; bad external: {bade[:5]}"
            add(res, "links", "fail" if (badi or bade) else "pass", d)
    except Exception as e:
        add(res, "links", "fail", e)
    res["js_errors"] = errs[:10]
    ctx.close()
    return res


def main():
    try: sys.stdout.reconfigure(encoding="utf-8")
    except Exception: pass
    ap = argparse.ArgumentParser(); ap.add_argument("--routes", default="")
    args = ap.parse_args()
    man = json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))
    routes = man["routes"]
    if args.routes: routes = {k: routes[k] for k in args.routes.split(",")}
    OUT.mkdir(parents=True, exist_ok=True)
    srv = Server(("127.0.0.1", 0), Handler); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}{PREFIX}"
    results = []; t0 = time.time()
    with sync_playwright() as pw:
        def launch():
            try: return pw.chromium.launch(headless=True)
            except Exception: return pw.chromium.launch(headless=True, executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe")
        browser = launch()
        for n, (route, folder) in enumerate(routes.items(), 1):
            print(f"[{n}/{len(routes)}] {route}", flush=True)
            if not browser.is_connected(): browser = launch()
            try: r = run_route(browser, base, route, folder, man["version"])
            except Exception as e: r = {"route": route, "checks": [{"check": "route", "status": "fail", "detail": str(e)[:300]}], "js_errors": []}
            print("   ", {c["check"][:14]: c["status"] for c in r["checks"]}, flush=True)
            results.append(r)
        browser.close()
    secs = round(time.time() - t0)
    cnt = {"pass": 0, "fail": 0, "skip": 0}
    for r in results:
        for c in r["checks"]: cnt[c["status"]] += 1
    (OUT / "interaction-results.json").write_text(json.dumps({"version": man["version"], "viewport": "1440x900", "seconds": secs, "totals": cnt, "routes": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    L = ["# Interaction test report", "", f"Release `{man['version']}` · 1440x900 · {len(results)} routes · {secs}s", "",
         f"Totals: **{cnt['pass']} pass / {cnt['fail']} fail / {cnt['skip']} skip**", "",
         "Run: `python scripts/platform/interaction_tests.py [--routes a,b]`", "", "## Failures", ""]
    fails = [(r["route"], c) for r in results for c in r["checks"] if c["status"] == "fail"]
    L += [f"- `{rt}` / {c['check']}: {c['detail']}" for rt, c in fails] or ["None."]
    L += ["", "## JS errors captured", ""]
    je = [(r["route"], e) for r in results for e in r["js_errors"]]
    L += [f"- `{rt}`: {e}" for rt, e in je[:60]] or ["None."]
    L += ["", "## Per route", "", "| Route | tabs | legend | tooltip | right-click | search | links | skips |", "|---|---|---|---|---|---|---|---|"]
    for r in results:
        d = {}
        for c in r["checks"]:
            k = "legend" if c["check"].startswith("legend") else c["check"]
            d.setdefault(k, []).append(c["status"])
        f = lambda k: ("/".join(sorted(set(d[k]))) if k in d else "-")
        L.append(f"| {r['route']} | {f('tabs')} | {f('legend')} | {f('tooltip')} | {f('rightclick-yoy-reset')} | {f('search')} | {f('links')} | {sum(1 for c in r['checks'] if c['status'] == 'skip')} |")
    L += ["", "## Skip reasons", ""]
    L += [f"- `{r['route']}` / {c['check']}: {c['detail']}" for r in results for c in r["checks"] if c["status"] == "skip"]
    (OUT / "INTERACTION_REPORT.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(cnt, secs, "s")


if __name__ == "__main__":
    main()
