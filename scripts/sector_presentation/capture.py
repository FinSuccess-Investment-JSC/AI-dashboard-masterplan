#!/usr/bin/env python
"""Snapshot runtime cua dashboard nganh de so sanh TRUOC/SAU refactor trinh bay (chi doc, khong sua app).

Chay (Git Bash, Windows):
  export PYTHONIOENCODING=utf-8 PYTHONUTF8=1
  python scripts/sector_presentation/capture.py --root D:/Github/Repo-phan-tich-nganh/wt-sector-present \
      --pages Cang-bien Sua --out sector-presentation-audit/baseline/after --port 8985 \
      [--shots sector-presentation-audit/shots/after]

Moi trang: mo <Folder>/index.html?lazy=0, ep content-visibility:visible, di qua MOI tab lon, sub-tab, tab long.
O 2 tab muc tieu (Tong quan nganh, Buc tranh nganh) bam tung lua chon selector/segment/chip/select
(moi lua chon 1 lan, sau do tra ve lua chon goc); cac tab khac chi bam sub-tab va dem chart.
Ghi <out>/<Folder>.json: chart instance (Chart.js + SVG + canvas khac + gantt/heatmap DOM), moi trang thai du lieu
(sha1 tung dataset, so diem, so null, sha1 labels, nhan dau/cuoi), bang, anchor/route, token so trong text
cua 2 tab muc tieu, loi console/network.

On dinh: Chart.js lay tu file vendor (cache mot lan vao --vendor-dir), chan Google Fonts, co dinh gio he thong
(--fixed-time) va Math.random (seed), tat animation. Khong ghi gi vao --root.
"""
import argparse, functools, hashlib, http.server, json, re, subprocess, sys, threading, time, unicodedata
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve()
REPO = HERE.parents[2]
DEFAULT_VENDOR = REPO / "sector-presentation-audit/baseline/vendor"
CHART_CDN = re.compile(r"https://cdnjs\.cloudflare\.com/ajax/libs/Chart\.js/([0-9.]+)/chart\.umd\.min\.js")
TARGET_LABELS = ("tổng quan ngành", "bức tranh ngành")

INIT_JS = r"""
(() => {
  // Math.random co dinh (mulberry32) de thu tu/mau ngau nhien khong lam lech snapshot
  let s = 0x2F6E2B1;
  Math.random = function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.open = function () { return null; };
  const css = '*,*::before,*::after{content-visibility:visible!important;contain-intrinsic-size:auto!important;' +
              'animation-duration:0s!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important}';
  const add = () => { if (document.getElementById('__sp_style')) return; const st = document.createElement('style');
    st.id = '__sp_style'; st.textContent = css; (document.head || document.documentElement).appendChild(st); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
"""

# ---------------------------------------------------------------- JS helpers (installed as window.__sp)
JS_LIB = r"""
(() => {
const SP = {};
const txt = n => (n && (n.textContent || '').replace(/\s+/g, ' ').trim()) || '';
const vis = el => { try { return !!el && el.isConnected && el.checkVisibility({checkOpacity: false, checkVisibilityCSS: true}) && el.getClientRects().length > 0; } catch (e) { return false; } };
SP.vis = vis;
const enc = new TextEncoder();
const sha1 = async s => { const b = await crypto.subtle.digest('SHA-1', enc.encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); };
const safeJSON = v => { try { return JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x)) ? String(x) : x); } catch (e) { return 'unserializable'; } };
const CARD = '.card,.chart-card,.chart-box,.db-c,figure,article,.panel,.fs-arr-card';
const SUBPANE = '.pane-subpane,.pp-pane,.ov-pane,.pol-pane,[role="tabpanel"]:not(.majorpane),.tab-pane,.tabpane,.supply-pane,.sub-pane,.subpane';
const cardOf = el => el.closest(CARD) || el.parentElement;
const titleOf = card => {
  if (!card) return '';
  const h = card.querySelector('.chart-title,.card-title,.ct,h1,h2,h3,h4,h5,figcaption,summary,caption');
  return txt(h).replace(/[ⓘ]/g, '').trim().slice(0, 140);
};
const majorOf = el => el.closest('.majorpane');
const tabOf = el => { const p = majorOf(el); return p ? (p.dataset.tab || p.id) : '-'; };
const subOf = el => {
  const parts = [];
  const mp = majorOf(el);
  for (let n = el.parentElement; n && n !== mp; n = n.parentElement) {
    if (n.matches && n.matches(SUBPANE)) {
      let lab = n.dataset.sub || n.dataset.pane || n.dataset.k || n.id || '';
      if (!lab) { const lb = n.getAttribute('aria-labelledby'); if (lb) lab = txt(document.getElementById(lb)).slice(0, 40); }
      if (!lab) lab = (n.className.toString().split(' ')[0] || n.tagName.toLowerCase());
      parts.unshift(lab);
    }
  }
  return parts.join('>');
};
SP.subOf = subOf; SP.tabOf = tabOf;
const isNull = v => v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v));
const xOf = p => (p && typeof p === 'object' && !Array.isArray(p)) ? (p.x ?? p.t ?? null) : null;
const scopeOf = el => el.parentElement.closest(SUBPANE + ',.majorpane') || document.body;
const ordOf = (el, sel) => '#' + [...scopeOf(el).querySelectorAll(sel)].indexOf(el);
// SVG/DOM viz: thu tu card trong sub-pane + thu tu trong card (icon svg nho xuat hien muon khong lam lech khoa)
const cardOrd = (el, sel) => { const card = el.parentElement.closest(CARD); if (!card) return ordOf(el, sel);
  return '#c' + [...scopeOf(card).querySelectorAll(CARD)].indexOf(card) + '.' + [...card.querySelectorAll(sel)].filter(x => !x.closest('button,a,summary,.fs-tools,.chart-title') && !(x.parentElement && x.parentElement.closest('svg'))).indexOf(el); };
const dupIdx = (arr) => { const c = {}; arr.forEach(r => { const k = [r.kind, r.tab, r.sub, r.base].join('|'); r.dup = c[k] = (c[k] === undefined ? 0 : c[k] + 1); }); return arr; };

SP.collect = async (tabKey) => {
  const out = [];
  const inScope = el => { const t = tabOf(el); return !tabKey || t === tabKey || t === '-'; };
  const CH = window.Chart;
  const seen = new Set();
  if (CH && CH.instances) {
    for (const ch of Object.values(CH.instances)) {
      const cv = ch && ch.canvas;
      if (!cv || !cv.isConnected || !inScope(cv)) continue;
      seen.add(cv);
      const card = cardOf(cv);
      const datasets = [];
      for (const [i, d] of (ch.data.datasets || []).entries()) {
        const arr = Array.isArray(d.data) ? d.data : [];
        let hidden = !!d.hidden; try { hidden = hidden || !!ch.getDatasetMeta(i).hidden; } catch (e) {}
        datasets.push({label: String(d.label ?? ''), type: d.type || ch.config.type, n: arr.length,
          nulls: arr.filter(v => isNull(v) || (v && typeof v === 'object' && !Array.isArray(v) && ('y' in v) && isNull(v.y))).length,
          sha: await sha1(safeJSON(arr)), hidden});
      }
      const labels = ch.data.labels || [];
      let first = labels.length ? String(labels[0]) : null, last = labels.length ? String(labels[labels.length - 1]) : null;
      if (first === null) { const d0 = (ch.data.datasets || []).find(d => Array.isArray(d.data) && d.data.length);
        if (d0) { const a = xOf(d0.data[0]), b = xOf(d0.data[d0.data.length - 1]); first = a == null ? null : String(a); last = b == null ? null : String(b); } }
      let axes = '';
      try { const sc = ch.options.scales || {}; axes = Object.keys(sc).sort().map(k => k + ':' + ((sc[k].title && sc[k].title.display !== false && sc[k].title.text) || '')).join(';'); } catch (e) {}
      out.push({kind: 'chartjs', id: cv.id || '', card_id: (card && card.id) || '', title: titleOf(card), tab: tabOf(cv), sub: subOf(cv),
        base: cv.id || (card && card.id) || ordOf(cv, 'canvas'),
        visible: vis(cv), state: {type: ch.config.type, labels_n: labels.length, labels_sha: await sha1(safeJSON(labels)), x_first: first, x_last: last,
        axes, datasets}});
    }
  }
  document.querySelectorAll('canvas').forEach(cv => {
    if (seen.has(cv) || !inScope(cv)) return;
    if (cv.width < 60 || cv.height < 40) return;
    const card = cardOf(cv);
    out.push({kind: 'canvas', id: cv.id || '', card_id: (card && card.id) || '', title: titleOf(card), tab: tabOf(cv), sub: subOf(cv),
      base: cv.id || (card && card.id) || ordOf(cv, 'canvas'), visible: vis(cv), state: {w: cv.width > 0, datasets: []}});
  });
  for (const svg of document.querySelectorAll('svg')) {
    if (!inScope(svg) || svg.parentElement.closest('svg')) continue;
    if (svg.closest('button,summary,a,nav,header,.fs-sidebar,.site-navigation-shell,.majortabs,.fs-tools')) continue;
    const r = svg.getBoundingClientRect();
    const big = (r.width > 120 && r.height > 80) || (svg.getAttribute('viewBox') || '').split(/[ ,]+/).map(Number).slice(2).every(v => v > 120);
    if (!big) continue;
    if (svg.querySelectorAll('path,rect,circle,line,polygon,polyline,ellipse,text').length < 4) continue;
    const card = svg.closest(CARD) || svg.parentElement;
    const texts = [...svg.querySelectorAll('text,title')].map(t => txt(t)).filter(Boolean);
    out.push({kind: 'svg', id: svg.id || '', card_id: (card && card.id) || '', title: titleOf(card), tab: tabOf(svg), sub: subOf(svg),
      base: svg.id || (card && card.id) || cardOrd(svg, 'svg'),
      visible: vis(svg), state: {paths: svg.querySelectorAll('path').length, rects: svg.querySelectorAll('rect').length,
      circles: svg.querySelectorAll('circle').length, texts_n: texts.length, text_sha: await sha1(texts.join('\u0001')), datasets: []}});
  }
  const dv = [...document.querySelectorAll('[class*="gantt"],[class*="heatmap"],[class*="heat-map"]')].filter(el => inScope(el) && el.tagName !== 'svg' && !el.parentElement.closest('[class*="gantt"],[class*="heatmap"],[class*="heat-map"]') && !el.closest('table'));
  for (const el of dv) {
    const t = txt(el);
    if (!t) continue;
    const card = el.closest(CARD) || el.parentElement;
    out.push({kind: 'domviz', id: el.id || '', card_id: (card && card.id) || '', title: titleOf(card), tab: tabOf(el), sub: subOf(el),
      base: el.id || cardOrd(el, '[class*="gantt"],[class*="heatmap"],[class*="heat-map"]'),
      visible: vis(el), state: {cls: el.className.toString().split(' ')[0], cells: el.querySelectorAll('*').length, text_sha: await sha1(t), datasets: []}});
  }
  dupIdx(out);
  const tables = [];
  for (const tb of document.querySelectorAll('table')) {
    if (!inScope(tb)) continue;
    const rows = [...tb.rows];
    const cells = rows.map(r => [...r.cells].map(c => txt(c)));
    const card = tb.closest(CARD);
    const cap = txt(tb.caption) || titleOf(card) || '';
    tables.push({kind: 'table', id: tb.id || '', tab: tabOf(tb), sub: subOf(tb), base: tb.id || ordOf(tb, 'table'), title: cap.slice(0, 140),
      visible: vis(tb), rows: rows.length, cols: Math.max(0, ...cells.map(c => c.length)), sha: await sha1(safeJSON(cells))});
  }
  dupIdx(tables);
  return {charts: out, tables};
};

SP.fingerprint = () => {
  let n = 0, pts = 0;
  try { for (const ch of Object.values((window.Chart && Chart.instances) || {})) { n++; for (const d of ch.data.datasets || []) pts += (d.data || []).length; } } catch (e) {}
  return [n, pts, document.querySelectorAll('svg').length, document.querySelectorAll('table').length, document.body.innerHTML.length].join(':');
};

// token so trong text (tung text node rieng, bo script/style)
SP.numbers = (tabKey) => {
  const pane = document.querySelector('.majorpane[data-tab="' + tabKey + '"]') || document.getElementById('pane-' + tabKey);
  const cnt = {};
  if (!pane) return cnt;
  const w = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest('script,style,noscript') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const re = /[-−+]?\d+(?:[.,]\d+)*(?:\s?%)?/g;
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    for (const m of (n.nodeValue.match(re) || [])) { const k = m.replace(/\s/g, '').replace('−', '-'); cnt[k] = (cnt[k] || 0) + 1; }
  }
  return cnt;
};

SP.anchors = () => {
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id).filter(i => i && !i.startsWith('__sp'));
  const subs = [...document.querySelectorAll('[data-sub]')].map(e => e.dataset.sub).filter(Boolean);
  const hrefs = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h && !/^(https?:)?\/\//i.test(h) && !/^(mailto|tel|javascript):/i.test(h));
  return {ids: [...new Set(ids)], subs: [...new Set(subs)], hrefs: [...new Set(hrefs)]};
};

// ---- controls
const TABSEL = '.tabbtn,[role="tab"],.pp-subtab,.ov-tab,.pp-tab,button[data-sub],[data-sub]:not(.pane-subpane):not(.pp-pane):not(.ov-pane):not(.pol-pane):not(div):not(section)';
const EXCL_ANC = '.ct-more,.ct-main,.ct-axis,.cts-legend,.fs-tools,.pc-zoom,.chart-title,.fs-share-host>.fs-arr-handle,nav.site-navigation,.site-navigation-shell,.fs-sidebar,.majortabs,dialog,[role="dialog"],.modal,thead,th,.fsj-edit,form,.sa-form,[contenteditable]';
const EXCL_TXT = /phóng to|thu nhỏ|ghép|chia sẻ|tải|download|csv|png|xlsx|excel|sao chép|copy|in trang|print|đóng|close|kéo|khung gốc|lưu|save|xóa|reset|đặt lại|chỉnh sửa|edit|đăng|gửi|ai giải thích|toàn màn hình|fullscreen/i;
let CID = 0;
const sigOf = el => {
  const tab = tabOf(el), sub = subOf(el);
  const par = el.parentElement;
  const pcls = par ? (par.className.toString().split(' ').filter(c => !/^(on|active|is-|sel)/.test(c)).join('.')) : '';
  const t = (el.tagName === 'SELECT') ? ([...el.options].map(o => o.value).join('|').slice(0, 200)) : txt(el).slice(0, 60);
  const cls = el.className.toString().split(' ').filter(c => c && !/^(on|on0|active|is-active|selected|sel|current)$/.test(c)).join('.');
  const val = el.tagName === 'SELECT' ? '' : (el.dataset.sub || el.dataset.k || el.dataset.view || el.value || '');
  return [tab, sub, pcls, el.tagName, cls, val, t, el.getAttribute('aria-label') || ''].join('¦');
};
const isActive = el => el.classList.contains('active') || el.classList.contains('on') || el.classList.contains('is-active') || el.classList.contains('selected') ||
  el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-current') === 'true';
SP.isActive = isActive;
SP.controls = (tabKey, allKinds) => {
  const pane = document.querySelector('.majorpane[data-tab="' + tabKey + '"]') || document.getElementById('pane-' + tabKey);
  if (!pane) return [];
  const res = [];
  const els = pane.querySelectorAll(allKinds ? 'button,[role="tab"],select,[data-sub]:not(div):not(section),.tabbtn' : TABSEL);
  for (const el of els) {
    if (!vis(el) || el.disabled) continue;
    if (el.closest(EXCL_ANC) && !el.matches('.tabbtn,[role="tab"],.pp-subtab')) continue;
    if (el.classList.contains('majortabbtn') || el.classList.contains('fs-arr-handle') || el.classList.contains('chart-info-button') || el.classList.contains('fs-share-btn')) continue;
    if (el.closest('table')) continue;
    if (el.tagName === 'A') continue;
    const label = (el.getAttribute('aria-label') || el.title || '') + ' ' + txt(el).slice(0, 60);
    if (EXCL_TXT.test(label) && !el.matches(TABSEL)) continue;
    const isTab = el.matches(TABSEL);
    if (!el.dataset.spc) el.dataset.spc = String(++CID);
    const par = el.parentElement;
    if (par && !par.dataset.spg) par.dataset.spg = String(++CID);
    const d = {cid: el.dataset.spc, gid: el.tagName === 'SELECT' ? 's' + el.dataset.spc : (par ? par.dataset.spg : '0'), sig: sigOf(el),
      kind: el.tagName === 'SELECT' ? 'select' : (isTab ? 'tab' : 'btn'), label: txt(el).slice(0, 60) || el.getAttribute('aria-label') || '', active: isActive(el)};
    if (d.kind === 'select') { d.options = [...el.options].filter(o => !o.disabled).map(o => o.value); d.value = el.value; }
    res.push(d);
  }
  return res;
};
SP.el = cid => document.querySelector('[data-spc="' + cid + '"]');
SP.click = cid => { const el = SP.el(cid); if (!el || !el.isConnected) return false; try { el.click(); } catch (e) { return false; } return true; };
SP.select = ([cid, v]) => { const el = SP.el(cid); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); return true; };
SP.activeIn = gid => [...document.querySelectorAll('[data-spg="' + gid + '"] > [data-spc]')].filter(isActive).map(e => e.dataset.spc);
SP.isActiveCid = cid => { const el = SP.el(cid); return !!el && isActive(el); };
SP.scroll = async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 900) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 25)); } window.scrollTo(0, 0); };
SP.closeOverlays = () => { document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); };
SP.majorTabs = () => [...document.querySelectorAll('.majortabbtn')].map(b => ({key: b.dataset.tab || (/showMajorTab\('([^']+)'/.exec(b.getAttribute('onclick') || '') || [])[1] || '', label: txt(b)}));
SP.openMajor = k => { const b = document.querySelector('.majortabbtn[data-tab="' + k + '"]') || [...document.querySelectorAll('.majortabbtn')].find(x => (x.getAttribute('onclick') || '').includes("'" + k + "'"));
  if (b) b.click(); else if (window.showMajorTab) window.showMajorTab(k); return !!b; };
window.__sp = SP;
})();
"""


def sha(s):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:16]


def serve(root, port):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=str(root)))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Capture:
    def __init__(self, page, base, folder, shots, max_clicks, verbose):
        self.p, self.base, self.folder, self.shots, self.max_clicks, self.verbose = page, base, folder, shots, max_clicks, verbose
        self.charts, self.tables = {}, {}
        self.numbers = {}
        self.routes = set()
        self.clicks, self.truncated = 0, False
        self.visited = set()
        self.shot_list = []
        self.cur_tab = None
        self.sub_path_log = []
        self.clicked = []

    # ---- helpers
    def js(self, expr, arg=None):
        return self.p.evaluate(expr, arg) if arg is not None else self.p.evaluate(expr)

    def settle(self, min_ms=150, max_ms=3000):
        time.sleep(min_ms / 1000)
        t0, last, same = time.time(), None, 0
        while (time.time() - t0) * 1000 < max_ms:
            fp = self.js("() => window.__sp.fingerprint()")
            if fp == last:
                same += 1
                if same >= 2:
                    return
            else:
                same = 0
            last = fp
            time.sleep(0.12)

    def note_route(self):
        u = urlparse(self.p.url)
        q = "&".join(x for x in u.query.split("&") if x and x != "lazy=0")
        self.routes.add((("?" + q) if q else "") + (("#" + u.fragment) if u.fragment else ""))

    def collect(self):
        r = self.js("k => window.__sp.collect(k)", self.cur_tab)
        for c in r["charts"]:
            st = c.pop("state")
            key = f'{c["tab"]}|{c["sub"]}|{c["kind"]}|{c["base"]}' + (f'~{c["dup"]}' if c["dup"] else "")
            st_sha = sha(json.dumps(st, sort_keys=True, ensure_ascii=False))
            rec = self.charts.get(key)
            if rec is None:
                rec = self.charts[key] = {k: c[k] for k in ("kind", "id", "card_id", "title", "tab", "sub", "base", "dup")}
                rec["ever_visible"] = False
                rec["states"] = {}
            rec["ever_visible"] = rec["ever_visible"] or c["visible"]
            rec.setdefault("titles", [])
            if c["title"] and c["title"] not in rec["titles"] and len(rec["titles"]) < 8:
                rec["titles"].append(c["title"])
            if st_sha not in rec["states"]:
                rec["states"][st_sha] = st
        for t in r["tables"]:
            key = f'{t["tab"]}|{t["sub"]}|table|{t["base"]}' + (f'~{t["dup"]}' if t["dup"] else "")
            rec = self.tables.get(key)
            if rec is None:
                rec = self.tables[key] = {k: t[k] for k in ("id", "tab", "sub", "base", "title", "dup")}
                rec["ever_visible"] = False
                rec["states"] = {}
            rec["ever_visible"] = rec["ever_visible"] or t["visible"]
            rec["states"][t["sha"]] = {"rows": t["rows"], "cols": t["cols"]}
        if self.cur_tab in self.numbers:
            cnt = self.js("k => window.__sp.numbers(k)", self.cur_tab)
            agg = self.numbers[self.cur_tab]
            for k, v in cnt.items():
                if v > agg.get(k, 0):
                    agg[k] = v

    def shot(self, label):
        if not self.shots:
            return
        n = len(self.shot_list) + 1
        a = unicodedata.normalize("NFKD", label.replace("đ", "d").replace("Đ", "D"))
        slug = re.sub(r"[^0-9A-Za-z]+", "-", "".join(ch for ch in a if not unicodedata.combining(ch)))[:70].strip("-") or "x"
        f = Path(self.shots) / f"{n:03d}_{self.cur_tab}_{slug}.png"
        try:
            pane = self.p.locator(f'.majorpane[data-tab="{self.cur_tab}"]').first
            if pane.count() and pane.is_visible():
                pane.screenshot(path=str(f), timeout=20000, animations="disabled")
            else:
                self.p.screenshot(path=str(f), full_page=False)
            self.shot_list.append(f.name)
        except Exception as e:
            try:
                self.p.screenshot(path=str(f), full_page=False)
                self.shot_list.append(f.name)
            except Exception:
                pass

    def budget(self):
        if self.clicks >= self.max_clicks:
            self.truncated = True
            return False
        return True

    # ---- traversal
    def process(self, all_kinds, depth=0, path="", shot_tabs=True, busy=frozenset()):
        if depth > 6:
            return
        for _ in range(4):
            ctrls = [c for c in self.js("([k,a]) => window.__sp.controls(k,a)", [self.cur_tab, all_kinds])
                     if c["sig"] not in self.visited and c["gid"] not in busy]
            if not ctrls:
                return
            groups = {}
            for c in ctrls:
                groups.setdefault(c["gid"], []).append(c)
            progressed = False
            for gid, items in groups.items():
                if not self.budget():
                    return
                inner = busy | {gid}
                tabs = [c for c in items if c["kind"] == "tab"]
                btns = [c for c in items if c["kind"] == "btn"]
                sels = [c for c in items if c["kind"] == "select"]
                if tabs:
                    progressed = True
                    orig = [c["cid"] for c in tabs if c["active"]]
                    for c in tabs:
                        if c["sig"] in self.visited or not self.budget():
                            continue
                        if not self.js("c => window.__sp.click(c)", c["cid"]):
                            continue
                        self.visited.add(c["sig"])
                        self.clicks += 1
                        self.settle()
                        self.js("() => window.__sp.scroll()")
                        self.settle(50)
                        self.note_route()
                        self.collect()
                        lab = (path + " > " if path else "") + c["label"]
                        self.sub_path_log.append(f"{self.cur_tab} :: {lab}")
                        if shot_tabs:
                            self.shot(lab)
                        self.clicked.append(f"{self.cur_tab} :: [tab] {lab}")
                        self.process(all_kinds, depth + 1, lab, shot_tabs, inner)
                    for cid in orig:  # tra ve sub-tab goc
                        if self.js("c => !window.__sp.isActiveCid(c)", cid) and self.js("c => window.__sp.click(c)", cid):
                            self.settle()
                if btns:
                    progressed = True
                    for c in btns:
                        if c["sig"] in self.visited or not self.budget():
                            continue
                        before = self.js("g => window.__sp.activeIn(g)", gid)
                        was_active = c["active"]
                        if not self.js("c => window.__sp.click(c)", c["cid"]):
                            continue
                        self.visited.add(c["sig"])
                        self.clicks += 1
                        self.settle()
                        self.collect()
                        self.clicked.append(f"{self.cur_tab} :: [btn] {path} > {c['label']}")
                        self.process(all_kinds, depth + 1, (path + " > " if path else "") + c["label"], False, inner)
                        # tra ve trang thai goc cua nhom
                        after = self.js("g => window.__sp.activeIn(g)", gid)
                        if sorted(after) != sorted(before):
                            now_active = self.js("c => window.__sp.isActiveCid(c)", c["cid"])
                            if now_active != was_active and set(after) - {c["cid"]} == set(before) - {c["cid"]}:
                                self.js("c => window.__sp.click(c)", c["cid"])  # toggle
                            else:
                                for o in before:
                                    if not self.js("c => window.__sp.isActiveCid(c)", o):
                                        self.js("c => window.__sp.click(c)", o)
                            self.settle()
                        self.js("() => window.__sp.closeOverlays()")
                for c in sels:
                    if c["sig"] in self.visited:
                        continue
                    self.visited.add(c["sig"])
                    progressed = True
                    for v in c["options"]:
                        if v == c["value"] or not self.budget():
                            continue
                        if not self.js("a => window.__sp.select(a)", [c["cid"], v]):
                            break
                        self.clicks += 1
                        self.settle()
                        self.collect()
                        self.clicked.append(f"{self.cur_tab} :: [select] {path} > {c['label'][:30]} = {v}")
                    self.js("a => window.__sp.select(a)", [c["cid"], c["value"]])
                    self.settle()
                    self.collect()
            if not progressed:
                return

    def run(self, url):
        p = self.p
        p.goto(url, wait_until="load", timeout=90000)
        try:
            p.wait_for_load_state("networkidle", timeout=20000)
        except Exception:
            pass
        p.evaluate(JS_LIB)
        self.settle(800, 6000)
        self.note_route()
        tabs = self.js("() => window.__sp.majorTabs()")
        tabs = [t for t in tabs if t["key"]] or [{"key": "-", "label": "-"}]
        for t in tabs:
            t["target"] = any(x in t["label"].lower() for x in TARGET_LABELS)
        for t in tabs:
            if not self.budget():
                break
            k = t["key"]
            self.cur_tab = k
            if k != "-":
                self.js("k => window.__sp.openMajor(k)", k)
                self.settle(300)
            if t["target"]:
                self.numbers.setdefault(k, {})
            self.js("() => window.__sp.scroll()")
            self.settle(100)
            self.note_route()
            self.collect()
            self.shot(t["label"] + " (mac dinh)")
            self.process(all_kinds=t["target"], path=t["label"])
            self.collect()
        # cac pane khong co nut tab (vd pane phu) -> van dem chart cua chung
        self.cur_tab = None
        self.collect()
        anchors = self.js("() => window.__sp.anchors()")
        return tabs, anchors


def capture_page(br, args, folder, base):
    ctx = br.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=False, reduced_motion="reduce", locale="vi-VN",
                         timezone_id="Asia/Ho_Chi_Minh")
    if args.fixed_time:
        try:
            ctx.clock.set_fixed_time(args.fixed_time)  # Date.now/new Date() co dinh han (khong troi theo gio chay)
        except Exception:
            try:
                ctx.clock.set_system_time(args.fixed_time)
            except Exception:
                pass
    ctx.add_init_script(INIT_JS)
    vdir = Path(args.vendor_dir)

    def chart_route(route):
        m = CHART_CDN.match(route.request.url)
        f = vdir / f"chart-{m.group(1)}.umd.min.js"
        if not f.exists():
            vdir.mkdir(parents=True, exist_ok=True)
            resp = route.fetch()
            f.write_bytes(resp.body())
        body = f.read_bytes() + b"\n;try{Chart.defaults.animation=false;}catch(e){}\n"
        route.fulfill(body=body, content_type="application/javascript", status=200)
    ctx.route(CHART_CDN, chart_route)
    ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.abort())
    page_url = f"{base}/{folder}/index.html"

    def guard(route):
        rq = route.request
        if rq.is_navigation_request() and rq.frame == page.main_frame and urlparse(rq.url).path != urlparse(page_url).path:
            return route.abort()
        return route.fallback()
    page = ctx.new_page()
    page.route(re.compile(r"^http://127\.0\.0\.1.*"), guard)
    errors = []
    strip = lambda s: re.sub(r"\?v=[0-9a-f]+", "", s.replace(base, ""))
    page.on("console", lambda m: errors.append("console: " + strip(m.text)[:220]) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + strip(str(e))[:220]))
    page.on("response", lambda r: errors.append(f"http {r.status}: {strip(r.url)[:160]}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: errors.append("requestfailed: " + strip(r.url)[:160]) if base in r.url and not r.is_navigation_request() else None)
    shots = None
    if args.shots:
        shots = Path(args.shots) / folder
        shots.mkdir(parents=True, exist_ok=True)
        for f in shots.glob("*.png"):
            f.unlink()
    cap = Capture(page, base, folder, shots, args.max_clicks, args.verbose)
    t0 = time.time()
    res = {"page": folder}
    try:
        tabs, anchors = cap.run(page_url + "?lazy=0")
    except Exception as e:
        errors.append("capture-exception: " + str(e)[:400])
        tabs, anchors = [], {"ids": [], "subs": [], "hrefs": []}
    ctx.close()
    anchors["routes"] = sorted(cap.routes)
    for k in ("ids", "subs", "hrefs"):
        anchors[k] = sorted(set(anchors.get(k, [])))
    charts = dict(sorted(cap.charts.items()))
    tables = dict(sorted(cap.tables.items()))
    for d in list(charts.values()) + list(tables.values()):
        d["n_states"] = len(d["states"])
    by_kind = Counter(c["kind"] for c in charts.values())
    res.update({
        "root": str(args.root), "commit": git_head(args.root), "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "fixed_time": args.fixed_time, "tabs": tabs, "charts": charts, "tables": tables, "anchors": anchors,
        "text_numbers": {k: dict(sorted(v.items())) for k, v in cap.numbers.items()},
        "errors": sorted(set(errors)), "subtabs_visited": cap.sub_path_log, "clicked": cap.clicked, "screenshots": cap.shot_list,
        "stats": {"seconds": round(time.time() - t0, 1), "clicks": cap.clicks, "truncated": cap.truncated,
                  "charts": len(charts), "by_kind": dict(by_kind), "chart_states": sum(c["n_states"] for c in charts.values()),
                  "datasets_unique": len({d["sha"] for c in charts.values() for s in c["states"].values() for d in s.get("datasets", [])}),
                  "tables": len(tables), "ids": len(anchors["ids"]), "subs": len(anchors["subs"]), "routes": len(anchors["routes"]),
                  "hrefs": len(anchors["hrefs"]), "text_number_tokens": sum(sum(v.values()) for v in cap.numbers.values()),
                  "errors": len(set(errors))},
    })
    return res


def git_head(root):
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=root, capture_output=True, text=True).stdout.strip()
    except Exception:
        return ""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", required=True, help="thu muc phuc vu (goc repo/worktree)")
    ap.add_argument("--pages", nargs="+", required=True, help="ten thu muc nganh, vd Cang-bien Sua")
    ap.add_argument("--out", required=True, help="thu muc ghi <Folder>.json")
    ap.add_argument("--port", type=int, required=True)
    ap.add_argument("--shots", default="", help="thu muc anh; anh ghi vao <shots>/<Folder>/")
    ap.add_argument("--vendor-dir", default=str(DEFAULT_VENDOR), help="cache Chart.js (tai mot lan tu CDN neu chua co)")
    ap.add_argument("--fixed-time", default="2026-12-14T09:00:00+07:00", help="gio he thong gia lap; '' de tat")
    ap.add_argument("--max-clicks", type=int, default=1500)
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    args.root = root
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    srv = serve(root, args.port)
    base = f"http://127.0.0.1:{args.port}"
    rc = 0
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=not args.headed)
        for folder in args.pages:
            folder = folder.strip("/")
            if not (root / folder / "index.html").exists():
                print(f"{folder}: khong co index.html trong {root}", file=sys.stderr)
                rc = 2
                continue
            res = capture_page(br, args, folder, base)
            (out / f"{folder}.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
            s = res["stats"]
            print(f"{folder:14s} charts={s['charts']:4d} {s['by_kind']} states={s['chart_states']} tables={s['tables']} ids={s['ids']} "
                  f"subs={s['subs']} routes={s['routes']} clicks={s['clicks']}{' TRUNCATED' if s['truncated'] else ''} errs={s['errors']} {s['seconds']}s",
                  flush=True)
        br.close()
    srv.shutdown()
    sys.exit(rc)


if __name__ == "__main__":
    main()
