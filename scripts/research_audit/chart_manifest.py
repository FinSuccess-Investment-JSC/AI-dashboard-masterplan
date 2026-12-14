#!/usr/bin/env python
"""Manifest chart runtime (Chart.js + SVG) cho moi trang dashboard. Dung cho so sanh TRUOC/SAU.

Chay: python scripts/research_audit/chart_manifest.py --out research-audit/CHART_MANIFEST_BEFORE.json
      [--pages Dau-khi/,Bank/] [--port 8791] [--lazy] [--headed]
Mac dinh tat chart-lazy (?lazy=0) de so lieu khong phu thuoc vao cuon/timing; --lazy giu hanh vi that.
Chi doc: khong sua file ung dung.
"""
import argparse, functools, http.server, json, re, subprocess, sys, threading, time
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]

JS_COLLECT = r"""
() => {
  const out = [];
  const dupc = {};
  const dupIdx = c => { const k = [c.kind, c.tab, c.subtab, c.id || c.card_id || c.title].join('|'); dupc[k] = (dupc[k] || 0) + 1; c.dup = dupc[k] - 1; return c; };
  const txt = n => (n && (n.textContent || '').replace(/\s+/g, ' ').trim()) || '';
  const cardOf = el => el.closest('.card,.chart-card,.chart-box,figure,article,.panel') || el.parentElement;
  const titleOf = card => {
    if (!card) return '';
    const h = card.querySelector('h1,h2,h3,h4,.card-title,.chart-title,.ct,figcaption,summary');
    return txt(h).slice(0, 140);
  };
  const subOf = el => {
    const parts = [];
    for (let n = el.parentElement; n; n = n.parentElement) {
      if (n.matches && n.matches('[role="tabpanel"],.pane-subpane,.tab-pane,.tabpane,.supply-pane')) {
        let lab = '';
        const lb = n.getAttribute('aria-labelledby');
        if (lb) lab = txt(document.getElementById(lb));
        parts.unshift(lab || n.id || n.className.toString().split(' ')[0]);
      }
    }
    return parts.join(' > ');
  };
  const tabOf = el => { const p = el.closest('.majorpane'); return p ? (p.dataset.tab || p.id) : '-'; };
  const ctl = card => card ? {
    selects: card.querySelectorAll('select').length,
    inputs: card.querySelectorAll('input').length,
    buttons: card.querySelectorAll('button').length,
    legends: card.querySelectorAll('.legend,[class*="legend"]').length,
    tables: card.querySelectorAll('table').length,
    table_rows: card.querySelectorAll('table tr').length,
  } : null;
  const isNull = v => v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v));
  const xOf = p => (p && typeof p === 'object' && !Array.isArray(p)) ? (p.x ?? p.t ?? null) : null;
  const CH = window.Chart;
  const seen = new Set();
  if (CH) document.querySelectorAll('canvas').forEach(cv => {
    let ch = null; try { ch = CH.getChart(cv); } catch (e) {}
    if (!ch) return;
    seen.add(cv);
    const card = cardOf(cv);
    const dsets = (ch.data.datasets || []).map((d, i) => {
      const arr = Array.isArray(d.data) ? d.data : [];
      return {label: String(d.label ?? ''), type: d.type || ch.config.type, points: arr.length,
              nulls: arr.filter(v => isNull(v) || (v && typeof v === 'object' && !Array.isArray(v) && isNull(v.y))).length,
              hidden: !!(ch.getDatasetMeta(i) && ch.getDatasetMeta(i).hidden) || !!d.hidden};
    });
    let labels = ch.data.labels || [];
    let first = labels.length ? String(labels[0]) : null, last = labels.length ? String(labels[labels.length - 1]) : null;
    if (first === null) {
      const d0 = (ch.data.datasets || []).find(d => Array.isArray(d.data) && d.data.length);
      if (d0) { const a = xOf(d0.data[0]), b = xOf(d0.data[d0.data.length - 1]); first = a == null ? null : String(a); last = b == null ? null : String(b); }
    }
    const lg = ch.options && ch.options.plugins && ch.options.plugins.legend;
    out.push(dupIdx({id: cv.id || (cv.parentElement && cv.parentElement.id) || '', card_id: card && card.id || '', title: titleOf(card),
      kind: 'chartjs', type: ch.config.type, tab: tabOf(cv), subtab: subOf(cv), labels: labels.length, x_first: first, x_last: last,
      datasets: dsets, legend_display: lg ? lg.display !== false : null, controls: ctl(card), has_id: !!cv.id,
      visible: cv.getBoundingClientRect().width > 0}));
  });
  document.querySelectorAll('svg').forEach(svg => {
    if (svg.closest('canvas') || svg.closest('button,summary,a,nav,header,.fs-sidebar')) return;
    const card = svg.closest('.chart-card,.card,.chart-box,figure');
    if (!card) return;
    const r = svg.getBoundingClientRect();
    if (r.width <= 120 || r.height <= 120) return;
    out.push(dupIdx({id: svg.id || '', card_id: card.id || '', title: titleOf(card), kind: 'svg', type: 'svg', tab: tabOf(svg), subtab: subOf(svg),
      paths: svg.querySelectorAll('path').length, rects: svg.querySelectorAll('rect').length, circles: svg.querySelectorAll('circle').length,
      texts: svg.querySelectorAll('text').length, datasets: [], controls: ctl(card), has_id: !!svg.id, visible: true}));
  });
  return out;
}
"""

JS_VISIT = r"""
async ([key, doScroll]) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SEL = '[role="tab"],.tabbtn,[data-sub],.cy-cm-row[data-view],.supply-tabs button,.inventory-tabs button,.pane-subtabs button,.thesis-scenario-tabs button';
  const pane = key === '-' ? document.body : document.querySelector('.majorpane[data-tab="' + key + '"]');
  if (!pane) return {clicked: 0, collected: []};
  const all = new Map();
  const add = list => list.forEach(c => {
    const k = [c.tab, c.subtab, c.id || c.card_id || c.title, c.kind, c.dup].join('|');
    const o = all.get(k);
    if (!o) all.set(k, c);
    else if (c.kind === 'chartjs') { const sum = x => x.datasets.reduce((a, d) => a + d.points, 0); if (sum(c) > sum(o)) all.set(k, c); }
    else if ((c.paths || 0) + (c.rects || 0) > (o.paths || 0) + (o.rects || 0)) all.set(k, c);
  });
  let clicked = 0;
  const scroll = async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await sleep(60); }
    window.scrollTo(0, 0);
  };
  await scroll(); await sleep(400); add(window.__auditCollect());
  for (let round = 0; round < 6; round++) {
    const btns = [...pane.querySelectorAll(SEL)].filter(b => !b.classList.contains('majortabbtn') && !b.disabled && !b.dataset.auditClicked && !b.closest('table'));
    if (!btns.length) break;
    for (const b of btns) {
      b.dataset.auditClicked = '1';
      try { b.click(); } catch (e) { continue; }
      clicked++;
      await sleep(250); if (doScroll) await scroll(); await sleep(150);
      add(window.__auditCollect());
    }
  }
  return {clicked, collected: [...all.values()]};
}
"""


EXTRA_PAGES = ['Bao-hiem/cu.html']  # trang that ngoai routes (Bao-hiem/index.html chi nhung iframe ngoai)


def routes():
    src = (ROOT / "assets/site-navigation.js").read_text(encoding="utf-8")
    block = src[src.index("const routes = {"):]
    block = block[: block.index("};")]
    return [m for m in re.findall(r"path:\s*'([^']*)'", block)] + EXTRA_PAGES


def serve(port):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    h.log_message = lambda *a, **k: None
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def _size(c):
    return sum(d['points'] for d in c['datasets']) if c['kind'] == 'chartjs' else c.get('paths', 0) + c.get('rects', 0)


def audit_page(ctx, base, path, lazy):
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append("console: " + m.text[:200]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)[:200]))
    page.on("response", lambda r: errors.append(f"http {r.status}: {r.url.replace(base, '')[:150]}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: errors.append("requestfailed: " + r.url.replace(base, "")[:150]) if base in r.url else None)
    url = base + "/" + path + ("" if lazy else "?lazy=0")
    res = {"tabs": [], "charts": [], "tables": 0, "table_rows": 0, "errors": []}
    try:
        page.goto(url, wait_until="load", timeout=60000)
        try: page.wait_for_load_state("networkidle", timeout=15000)
        except Exception: pass
        from urllib.parse import urlparse
        fin = urlparse(page.url).path.lstrip("/")
        if fin != path: res["redirected_to"] = fin
        page.evaluate("window.__auditCollect = " + JS_COLLECT)
        time.sleep(2.5)
        tabs = page.evaluate("[...document.querySelectorAll('.majorpane[data-tab]')].map(p=>p.dataset.tab)")
        res["tabs"] = tabs
        charts = {}
        for key in (tabs or ["-"]):
            if key != "-":
                page.evaluate("""k => { const b=document.querySelector('.majortabbtn[onclick*=\"\\''+k+'\\'\"]'); if(b) b.click(); else if(window.showMajorTab) window.showMajorTab(k); }""", key)
                time.sleep(1.2)
            r = page.evaluate(JS_VISIT, [key, lazy])
            for c in r["collected"]:
                rk = (c["tab"], c["subtab"], c["id"] or c["card_id"] or c["title"], c["kind"], c["dup"])
                o = charts.get(rk)
                if o is None or _size(c) > _size(o): charts[rk] = c
        if tabs:  # bien chart ngoai moi majorpane (hub, header...)
            for c in page.evaluate("window.__auditCollect()"):
                if c["tab"] == "-": charts[(c["tab"], c["subtab"], c["id"] or c["card_id"] or c["title"], c["kind"], c["dup"])] = c
        # khoa on dinh: page|tab|subtab|id (hoac card_id, hoac title#)
        flat = []
        for c in charts.values():
            base_id = c["id"] or c["card_id"] or (c["title"] + "#")
            k = f'{path or "hub"}|{c["tab"]}|{c["subtab"]}|{base_id}'
            if c["kind"] != "chartjs": k += "~svg"
            if c.get("dup"): k += f'~dup{c["dup"]}'
            c["key"] = k
            flat.append(c)
        flat.sort(key=lambda c: c["key"])
        res["charts"] = flat
        res["tables"], res["table_rows"] = page.evaluate("[document.querySelectorAll('table').length, document.querySelectorAll('table tr').length]")
    except Exception as e:
        errors.append("audit-exception: " + str(e)[:300])
    res["errors"] = sorted(set(errors))
    page.close()
    return res


def run_parallel(a, paths):
    chunks = [paths[i::a.workers] for i in range(a.workers)]
    procs = []
    for i, ch in enumerate(chunks):
        if not ch: continue
        out = str(Path(a.out).with_suffix(f".part{i}.json"))
        cmd = [sys.executable, __file__, "--out", out, "--port", str(a.port + i), "--pages", ",".join(p or "/" for p in ch)] + (["--lazy"] if a.lazy else [])
        procs.append((out, subprocess.Popen(cmd)))
    pages, commit = {}, ""
    for out, pr in procs:
        pr.wait()
        d = json.loads(Path(out).read_text(encoding="utf-8"))
        pages.update(d["pages"]); commit = d["commit"]; Path(out).unlink()
    order = {(p or "/"): n for n, p in enumerate(paths)}
    pages = dict(sorted(pages.items(), key=lambda kv: order.get(kv[0], 99)))
    write(a, pages, commit)


def write(a, pages, commit):
    allc = [c for r in pages.values() if not r.get("redirected_to") for c in r["charts"]]
    totals = {"pages": len(pages), "pages_redirected": sum(bool(r.get("redirected_to")) for r in pages.values()), "charts": len(allc), "chartjs": sum(c["kind"] == "chartjs" for c in allc),
              "svg": sum(c["kind"] == "svg" for c in allc),
              "datasets": sum(len(c["datasets"]) for c in allc), "tables": sum(r["tables"] for r in pages.values()),
              "pages_with_errors": sum(bool(r["errors"]) for r in pages.values())}
    doc = {"generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "commit": commit, "lazy": a.lazy, "pages": pages, "totals": totals}
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(totals))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "research-audit/CHART_MANIFEST.json"))
    ap.add_argument("--port", type=int, default=8791)
    ap.add_argument("--pages", default="", help="danh sach path cach nhau dau phay, vd Dau-khi/,Bank/ ; '/' = hub")
    ap.add_argument("--lazy", action="store_true", help="giu chart-lazy (mac dinh tat bang ?lazy=0)")
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--vendor-chartjs", default="", help="file chart.umd.min.js local thay CDN; chan Google Fonts (tranh nhieu mang khi do)")
    ap.add_argument("--workers", type=int, default=1, help="so tien trinh song song (moi tien trinh 1 cong)")
    a = ap.parse_args()
    paths = routes()
    if a.pages:
        want = [p.strip() for p in a.pages.split(",") if p.strip()]
        paths = [("" if w == "/" else w) for w in want]
    if a.workers > 1:
        return run_parallel(a, paths)
    srv = serve(a.port)
    base = f"http://127.0.0.1:{a.port}"
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    pages = {}
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=not a.headed)
        for p in paths:
            t = time.time()
            ctx = br.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=False)
            if a.vendor_chartjs:
                ctx.route("**/chart.umd.min.js", lambda r: r.fulfill(path=a.vendor_chartjs, content_type="application/javascript"))
                ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.abort())
            r = audit_page(ctx, base, p, a.lazy)
            ctx.close()
            pages[p or "/"] = r
            print(f"{p or '/':28s} charts={len(r['charts']):4d} tabs={len(r['tabs']):2d} errs={len(r['errors']):2d} {time.time()-t:5.1f}s", flush=True)
        br.close()
    srv.shutdown()
    write(a, pages, commit)

if __name__ == "__main__":
    main()
