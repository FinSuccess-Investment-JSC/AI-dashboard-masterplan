#!/usr/bin/env python3
"""Visual regression + responsive layout checks: route x top tab x viewport.

Usage:
  python scripts/platform/visual_regression.py --baseline          # write baseline screenshots
  python scripts/platform/visual_regression.py                     # capture current, diff against baseline
  options: --routes a,b  --viewports 1440x900,375x812  --serial  --max-height 12000
Viewports run in parallel subprocesses unless --serial / a single viewport is given.
Outputs: data-platform/visual/{baseline,current,diff}/<viewport>/<route>/<tab>.png (git-ignored),
         data-platform/visual/VISUAL_REPORT.md and visual-results.json (committed).
"""
import argparse, json, re, subprocess, sys, threading, time
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
from browser_smoke import Server, Handler, PREFIX, ROOT  # noqa: E402

OUT = ROOT / "data-platform" / "visual"
WORK = OUT / ".work"
SKIP = {"home", "bank", "securities", "insurance", "seafood"}
VIEWPORTS = ["1920x1080", "1440x900", "1366x768", "768x1024", "375x812"]
REVIEW_PCT = 2.0
RAF = "()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"

FREEZE_CSS = "*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}"

LAYOUT_JS = r"""
() => {
  const vis = el => { if (!el.isConnected) return false; if (el.checkVisibility && !el.checkVisibility({checkVisibilityCSS: true})) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const desc = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.classList[0]) s += '.' + el.classList[0]; const t = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40); return s + (t ? ' "' + t + '"' : ''); };
  const out = {hscroll: null, card_overflow: [], bar_overlap: [], title_clipped: []};
  const de = document.documentElement;
  if (de.scrollWidth > innerWidth + 1) {
    let culprit = '';
    let worst = 0; document.querySelectorAll('body *').forEach(e => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 && r.right > worst) { const cs = getComputedStyle(e); if (cs.position === 'fixed') return; worst = r.right; culprit = desc(e); } });
    out.hscroll = {scrollWidth: de.scrollWidth, innerWidth, culprit, right: Math.round(worst)};
  }
  const scrollable = (el, stop) => { for (let a = el.parentElement; a && a !== stop.parentElement; a = a.parentElement) { const o = getComputedStyle(a); if (/(auto|scroll)/.test(o.overflowX) && a.scrollWidth > a.clientWidth + 1) return true; if (a !== stop && /(hidden|clip)/.test(o.overflowX)) return true; } return false; };  // clipped inside the card (e.g. Leaflet pane) is not a visible overflow
  const pane = [...document.querySelectorAll('.majorpane')].filter(vis)[0] || document.body;
  const cards = [...pane.querySelectorAll('.card,.chart-card,.compact-chart-card,.kpi,.stat')].filter(vis).slice(0, 400);
  for (const c of cards) {
    const cr = c.getBoundingClientRect(); let hit = null;
    for (const e of c.querySelectorAll('*')) {
      if (hit) break; if (!vis(e)) continue; const tn = e.tagName; if (/^(SCRIPT|STYLE|PATH|G|TSPAN|OPTION)$/i.test(tn)) continue;
      const cs = getComputedStyle(e); if (cs.position === 'fixed' || cs.position === 'absolute' && !/(CANVAS|IMG|SVG|TABLE|TEXT)/i.test(tn)) continue;
      if (e.closest('svg') && tn.toLowerCase() !== 'svg') continue;
      const r = e.getBoundingClientRect(); if (r.width < 8) continue;
      if ((r.right > cr.right + 2 || r.left < cr.left - 2) && !scrollable(e, c)) hit = {el: desc(e), over: Math.round(Math.max(r.right - cr.right, cr.left - r.left))};
    }
    if (hit) out.card_overflow.push({card: desc(c), ...hit});
    if (out.card_overflow.length >= 6) break;
  }
  // header / nav overlap: stacked sticky/fixed bars at scrollY 600
  const y0 = scrollY; scrollTo(0, Math.min(600, Math.max(0, de.scrollHeight - innerHeight)));
  const bars = [...document.querySelectorAll('body *')].filter(e => { const p = getComputedStyle(e).position; return (p === 'fixed' || p === 'sticky') && vis(e); }).map(e => ({e, r: e.getBoundingClientRect()})).filter(o => o.r.width > innerWidth * 0.3 && o.r.height > 8 && o.r.top < innerHeight * 0.6 && o.r.height < innerHeight * 0.9);
  let stack = 0; const barsTop = bars.filter(o => o.r.top < 120);
  if (barsTop.length) stack = Math.max(...barsTop.map(o => o.r.bottom));
  if (stack > innerHeight * 0.4) out.bar_overlap.push({type: 'sticky-stack-too-tall', px: Math.round(stack), viewport_h: innerHeight});
  for (let i = 0; i < bars.length; i++) for (let j = i + 1; j < bars.length; j++) {
    const a = bars[i], b = bars[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    if ([a, b].some(o => o.e.matches('.cl-tools.cl-sticky')) && [a, b].some(o => o.e.matches('.cl-nav'))) continue;  // period picker overlaid on the sub-tab row by design
    const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ox > 20 && oy > 6) out.bar_overlap.push({type: 'bars-overlap', a: desc(a.e), b: desc(b.e), overlap_px: Math.round(oy)});
  }
  // does a top bar cover the heading of the first visible card when scrolled to it?
  scrollTo(0, y0);
  const heads = [...pane.querySelectorAll('h1,h2,h3,h4,.chart-title,.card-title,.ct-title,.kpi-label,summary')].filter(vis).slice(0, 300);
  for (const h of heads) {
    const cs = getComputedStyle(h); if (cs.display === 'inline' || h.clientWidth <= 2 && h.clientHeight <= 2) continue;  // visually-hidden (screen-reader) titles
    const ox = cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp !== '';
    const clipX = h.scrollWidth > h.clientWidth + 1 && ox, clipY = h.scrollHeight > h.clientHeight + 2 && (cs.overflowY !== 'visible' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none'));
    const pr = h.parentElement && h.parentElement.getBoundingClientRect(), hr = h.getBoundingClientRect();
    const outside = pr && (hr.right > innerWidth + 1) ;
    if (clipX || clipY || outside) out.title_clipped.push({el: desc(h), why: clipX ? 'width-clipped' : clipY ? 'height-clipped' : 'beyond-viewport'});
    if (out.title_clipped.length >= 8) break;
  }
  return out;
}
"""

SCROLL_JS = """async()=>{const h=()=>document.documentElement.scrollHeight;const step=Math.max(300,Math.floor(innerHeight*0.7));let y=0;for(let i=0;i<120;i++){scrollTo(0,y);dispatchEvent(new Event('scroll'));await new Promise(r=>setTimeout(r,70));if(y+innerHeight>=h()-4)break;y+=step;}
await new Promise(r=>setTimeout(r,350));scrollTo(0,0);dispatchEvent(new Event('scroll'));await new Promise(r=>setTimeout(r,200));}"""


def slug(s):
    s = re.sub(r"[^\w\-]+", "-", s, flags=re.U).strip("-")
    return s[:40] or "tab"


def click_js(page, sel):
    # JS click only: a real mouse click leaves the pointer over the page, and content scrolling under it
    # triggers hover handlers (e.g. sparkline highlight) whose state persists into the screenshot.
    page.evaluate("s=>document.querySelector(s).click()", sel)


def settle(page):
    page.evaluate("document.fonts.ready.then(()=>true)")
    page.evaluate(SCROLL_JS)
    page.evaluate(RAF)
    page.evaluate("""async()=>{let last=-1,same=0;for(let i=0;i<16&&same<3;i++){const h=document.documentElement.scrollHeight+':'+document.querySelectorAll('canvas').length;if(h===last)same++;else same=0;last=h;await new Promise(r=>setTimeout(r,250));}}""")
    page.evaluate(RAF)


def shoot(page, path, max_h):
    """Resize the viewport to the page height ourselves and let resize handlers/lazy charts settle, then take a
    plain viewport screenshot (Playwright's full_page resizes implicitly and races with ResizeObservers)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    vp = page.viewport_size
    h = page.evaluate("document.documentElement.scrollHeight")
    H = min(h, max_h)
    note = f"truncated {h}->{max_h}px" if h > max_h else ""
    page.set_viewport_size({"width": vp["width"], "height": max(H, vp["height"])})
    page.evaluate(RAF)
    page.evaluate("""async()=>{let last='',same=0;for(let i=0;i<24&&same<3;i++){const k=document.documentElement.scrollHeight+':'+document.querySelectorAll('canvas').length+':'+document.querySelectorAll('svg').length+':'+document.body.innerHTML.length;if(k===last)same++;else same=0;last=k;await new Promise(r=>setTimeout(r,250));}}""")
    page.evaluate(RAF)
    page.screenshot(path=str(path), full_page=False)
    page.set_viewport_size(vp)
    page.evaluate(RAF)
    return h, note


def worker(vp, args):
    """Capture all routes for one viewport. Writes WORK/<vp>.json."""
    from playwright.sync_api import sync_playwright
    w, h = map(int, vp.split("x"))
    mode = "baseline" if args.baseline else "current"
    man = json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))
    routes = {k: v for k, v in man["routes"].items() if k not in SKIP}
    if args.routes:
        routes = {k: routes[k] for k in args.routes.split(",")}
    srv = Server(("127.0.0.1", 0), Handler); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}{PREFIX}"
    shots, layout = [], []
    with sync_playwright() as pw:
        def launch():
            try: return pw.chromium.launch(headless=True)
            except Exception: return pw.chromium.launch(headless=True, executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe")
        browser = launch()
        for route, folder in routes.items():
            if not browser.is_connected(): browser = launch()
            ctx = browser.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", locale="vi-VN", device_scale_factor=1, timezone_id="Asia/Ho_Chi_Minh")
            page = ctx.new_page(); page.set_default_timeout(10000)
            page.add_init_script("""(()=>{let C;Object.defineProperty(window,'Chart',{configurable:true,get(){return C},set(v){C=v;try{v.defaults.animation=false;v.defaults.animations=false;v.defaults.transitions&&Object.keys(v.defaults.transitions).forEach(k=>{v.defaults.transitions[k]={animation:{duration:0}}})}catch(e){}}})})();""")
            page.add_init_script("""(()=>{const css=%s;const add=()=>{const s=document.createElement('style');s.textContent=css;(document.head||document.documentElement).appendChild(s)};if(document.head)add();else document.addEventListener('DOMContentLoaded',add)})();""" % json.dumps(FREEZE_CSS))
            path = "" if folder == "./" else folder
            try:
                page.goto(f"{base}{path}?v={man['version']}", wait_until="load", timeout=45000)
                try: page.wait_for_load_state("networkidle", timeout=8000)
                except Exception: pass
                page.wait_for_timeout(900)
                tabs = page.evaluate("""()=>[...document.querySelectorAll('.majortabbtn')].map((b,i)=>{b.setAttribute('data-vr-tab',i);return {i,label:(b.textContent||'').replace(/\\s+/g,' ').trim()}})""")
                targets = tabs or [{"i": None, "label": "page"}]
                for t in targets:
                    name = f"{(t['i'] if t['i'] is not None else 0):02d}-{slug(t['label'])}"
                    try:
                        if t["i"] is not None:
                            click_js(page, f'[data-vr-tab="{t["i"]}"]')
                            page.evaluate(RAF); page.wait_for_timeout(350)
                        settle(page)
                        f = OUT / mode / vp / route / f"{name}.png"
                        ph, note = shoot(page, f, args.max_height)
                        shots.append({"viewport": vp, "route": route, "tab": name, "label": t["label"], "page_h": ph, "note": note})
                        lay = page.evaluate(LAYOUT_JS)
                        lay.update({"viewport": vp, "route": route, "tab": name})
                        layout.append(lay)
                    except Exception as e:
                        shots.append({"viewport": vp, "route": route, "tab": name, "label": t["label"], "error": str(e)[:200]})
            except Exception as e:
                shots.append({"viewport": vp, "route": route, "tab": "-", "error": "load: " + str(e)[:200]})
            ctx.close()
            print(f"[{vp}] {route} done ({len(shots)} shots)", flush=True)
        browser.close()
    WORK.mkdir(parents=True, exist_ok=True)
    (WORK / f"{mode}-{vp}.json").write_text(json.dumps({"shots": shots, "layout": layout}, ensure_ascii=False), encoding="utf-8")


def compare(vp, shots):
    from PIL import Image, ImageChops
    res = []
    for s in shots:
        if "error" in s:
            res.append({**s, "status": "error"}); continue
        rel = Path(vp) / s["route"] / f"{s['tab']}.png"
        b, c = OUT / "baseline" / rel, OUT / "current" / rel
        if not b.exists():
            res.append({**s, "status": "no-baseline"}); continue
        A, B = Image.open(b).convert("RGB"), Image.open(c).convert("RGB")
        size_note = ""
        if A.size != B.size:
            size_note = f"size {A.size[0]}x{A.size[1]} -> {B.size[0]}x{B.size[1]}"
            W, H = max(A.width, B.width), max(A.height, B.height)
            A2 = Image.new("RGB", (W, H), (255, 0, 255)); A2.paste(A, (0, 0)); B2 = Image.new("RGB", (W, H), (255, 0, 255)); B2.paste(B, (0, 0)); A, B = A2, B2
        d = ImageChops.difference(A, B).convert("L").point(lambda v: 255 if v > 12 else 0)
        n = d.histogram()[255]; pct = 100.0 * n / (A.width * A.height)
        if pct > 0.05:
            dst = OUT / "diff" / rel; dst.parent.mkdir(parents=True, exist_ok=True)
            base = B.point(lambda v: 160 + v // 4)
            red = Image.new("RGB", B.size, (255, 0, 0))
            Image.composite(red, base, d).save(dst)
        res.append({**s, "status": "review" if pct > REVIEW_PCT else "ok", "pct_changed": round(pct, 3), "size_note": size_note})
    return res


def main():
    try: sys.stdout.reconfigure(encoding="utf-8")
    except Exception: pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--baseline", action="store_true"); ap.add_argument("--routes", default="")
    ap.add_argument("--viewports", default=",".join(VIEWPORTS)); ap.add_argument("--serial", action="store_true")
    ap.add_argument("--max-height", type=int, default=12000); ap.add_argument("--worker", default="")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    gi = OUT / ".gitignore"
    if not gi.exists(): gi.write_text("*.png\n.work/\n")
    if args.worker:
        worker(args.worker, args); return
    vps = [v.strip() for v in args.viewports.split(",") if v.strip()]
    mode = "baseline" if args.baseline else "current"
    t0 = time.time()
    if len(vps) == 1 or args.serial:
        for vp in vps: worker(vp, args)
    else:
        procs = []
        for vp in vps:
            cmd = [sys.executable, str(Path(__file__)), "--worker", vp, "--max-height", str(args.max_height)] + (["--baseline"] if args.baseline else []) + (["--routes", args.routes] if args.routes else [])
            procs.append((vp, subprocess.Popen(cmd)))
        for vp, p in procs: p.wait()
    shots_all, layout_all = [], []
    for vp in vps:
        f = WORK / f"{mode}-{vp}.json"
        if not f.exists(): print("missing worker output for", vp); continue
        d = json.loads(f.read_text(encoding="utf-8")); shots_all += d["shots"]; layout_all += d["layout"]
    cmp = []
    if not args.baseline:
        try: import PIL  # noqa: F401
        except ImportError: print("Pillow missing"); sys.exit(2)
        for vp in vps: cmp += compare(vp, [s for s in shots_all if s["viewport"] == vp])
    secs = round(time.time() - t0)
    man = json.loads((ROOT / "data/site-release.json").read_text(encoding="utf-8"))
    (OUT / "visual-results.json").write_text(json.dumps({"version": man["version"], "mode": mode, "seconds": secs, "viewports": vps, "compare": cmp, "shots": shots_all, "layout": layout_all}, ensure_ascii=False, indent=1), encoding="utf-8")
    write_report(man["version"], mode, secs, vps, shots_all, cmp, layout_all)
    print("done", secs, "s;", len(shots_all), "shots")


def write_report(version, mode, secs, vps, shots, cmp, layout):
    L = ["# Visual regression report", "", f"Release `{version}` · mode `{mode}` · {secs}s · viewports {', '.join(vps)}", "",
         "Run: `python scripts/platform/visual_regression.py --baseline` then `python scripts/platform/visual_regression.py` (screenshots are git-ignored; baseline must be regenerated per machine).", "",
         f"Screenshots: {len([s for s in shots if 'error' not in s])} ok, {len([s for s in shots if 'error' in s])} errors · routes {len({s['route'] for s in shots})} · tabs {len({(s['route'], s['tab']) for s in shots})} route-tabs", ""]
    errs = [s for s in shots if "error" in s]
    if errs: L += ["## Capture errors", ""] + [f"- {s['viewport']} `{s['route']}` {s['tab']}: {s['error']}" for s in errs] + [""]
    trunc = [s for s in shots if s.get("note")]
    if trunc: L += [f"{len(trunc)} screenshots were height-truncated (page taller than max-height)."] + [""]
    if cmp:
        ok = [c for c in cmp if c["status"] in ("ok", "review")]
        rev = [c for c in ok if c["status"] == "review"]
        mx = max([c["pct_changed"] for c in ok], default=0)
        L += ["## Comparison vs baseline", "", f"{len(ok)} compared · {len(rev)} REVIEW (>{REVIEW_PCT}% pixels) · max change {mx}% · {len([c for c in ok if c['pct_changed'] > 0.5])} above 0.5%", ""]
        nb = [c for c in cmp if c["status"] == "no-baseline"]
        if nb: L += [f"{len(nb)} screenshots have no baseline.", ""]
        L += ["| Viewport | Route | Tab | % changed | Status | Note |", "|---|---|---|---|---|---|"]
        for c in sorted(ok, key=lambda c: -c["pct_changed"])[:120]:
            if c["pct_changed"] > 0 or c["size_note"]:
                L.append(f"| {c['viewport']} | {c['route']} | {c['tab']} | {c['pct_changed']} | {'REVIEW' if c['status']=='review' else 'ok'} | {c['size_note']} |")
        L += ["", "(Rows with 0% change omitted.)", ""]
    L += ["## Layout checks", ""]
    for vp in vps:
        lv = [l for l in layout if l["viewport"] == vp]
        hs = [l for l in lv if l["hscroll"]]; co = [l for l in lv if l["card_overflow"]]; bo = [l for l in lv if l["bar_overlap"]]; tc = [l for l in lv if l["title_clipped"]]
        L += [f"### {vp} · {len(lv)} route-tabs checked", "", f"- horizontal page overflow: **{len(hs)}**  · card overflow: **{len(co)}** · header/nav overlap: **{len(bo)}** · clipped titles: **{len(tc)}**", ""]
        for l in hs[:30]: L.append(f"  - H-OVERFLOW `{l['route']}` {l['tab']}: scrollWidth {l['hscroll']['scrollWidth']} > {l['hscroll']['innerWidth']}; widest `{l['hscroll']['culprit']}` right={l['hscroll']['right']}")
        for l in co[:25]: L.append(f"  - CARD `{l['route']}` {l['tab']}: " + "; ".join(f"{x['card']} contains {x['el']} (+{x['over']}px)" for x in l["card_overflow"][:2]))
        for l in bo[:15]: L.append(f"  - BAR `{l['route']}` {l['tab']}: " + "; ".join(json.dumps(x, ensure_ascii=False) for x in l["bar_overlap"][:2]))
        for l in tc[:20]: L.append(f"  - TITLE `{l['route']}` {l['tab']}: " + "; ".join(f"{x['el']} ({x['why']})" for x in l["title_clipped"][:2]))
        L.append("")
    (OUT / "VISUAL_REPORT.md").write_text("\n".join(L) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
