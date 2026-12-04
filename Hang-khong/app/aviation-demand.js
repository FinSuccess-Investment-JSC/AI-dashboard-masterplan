/* Hàng không · Nhu cầu vận tải (04/12/2026): 4 ô số + 6 chart theo luồng
   Nhu cầu thị trường → Thị phần hãng Việt → Khai thác cảng hàng không.
   Dữ liệu: window.AVIATION_DATA.obs (data/aviation/observations.json: Cục Hàng không, ACV) và chuỗi tháng NSO (blocks.macro).
   Quy tắc:
   - Số Cục Hàng không là LŨY KẾ từ 01/01 (Quý 1, 6T, 9T, 10T, 11T, cả năm): không đặt các kỳ này lên một trục thời gian như kỳ độc lập.
   - Sản lượng quý = lũy kế kỳ này trừ lũy kế kỳ liền trước CÙNG nguồn, CÙNG phạm vi (chỉ khi có đủ hai đầu); thiếu kỳ giữa thì không tính, không phân bổ.
   - Nội địa / quốc tế thiếu một vế thì lấy tổng trừ vế còn lại cùng kỳ, cùng nguồn (đánh dấu "tính toán" trong tooltip).
   - Phân biệt: khách VẬN CHUYỂN (toàn thị trường, hãng Việt) ≠ lượt khách THÔNG QUA CẢNG (toàn hệ thống, ACV) ≠ khách quốc tế ĐẾN (NSO).
   - Không nội suy. Thiếu số thì chart bỏ kỳ đó, không vẽ cột rỗng. */
(() => {
'use strict';
const COL = {dom: '#2938A8', intl: '#8997D6', foreign: '#D5DAE6', vn: '#2938A8', mkt: '#8997D6', ref: '#94A3B8', base: '#9AA3BD', end: '#252B70', ma: '#59C5C8'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const r2 = v => Math.round(v * 100) / 100;
const OBS = () => (window.AVIATION_DATA || {}).obs || [];
const MS = k => ((window.AVIATION_DATA || {}).blocks?.macro?.series?.[k]?.records) || [];
const KEY = {mkt: 'caa_pax_carried_mkt', vn: 'caa_pax_carried_vn', port: 'caa_pax_airport', acv: 'acv_pax'};
const NAME = {mkt: 'Toàn thị trường', vn: 'Hãng Việt', port: 'Toàn hệ thống cảng hàng không', acv: 'Cảng do ACV quản lý'};
const mo = o => +o.period_end.slice(5, 7), yr = o => +o.period_end.slice(0, 4);
const lenName = n => n === 12 ? 'Cả năm' : n === 3 ? 'Quý 1' : n + ' tháng';
const lenShort = n => n === 12 ? 'Năm' : n === 3 ? 'Q1' : n + 'T';

// ---------- Lớp dữ liệu ----------
const packs = {};
function pack(s) {
  if (packs[s]) return packs[s];
  const P = {ann: new Map(), ytd: new Map(), qtr: new Map()};
  for (const o of OBS()) {
    if (o.metric_id !== KEY[s]) continue;
    let m, k;
    if (o.frequency === 'annual') { m = P.ann; k = yr(o); }
    else if (o.frequency === 'ytd') { if (o.period_start.slice(5) !== '01-01') continue; m = P.ytd; k = yr(o) + '-' + mo(o); }
    else if (o.frequency === 'quarterly') { m = P.qtr; k = yr(o) + 'Q' + Math.ceil(mo(o) / 3); }
    else continue;
    (m.get(k) || m.set(k, {}).get(k))[o.segment] = o;
  }
  return packs[s] = P;
}
// Một phân khúc của một kỳ; thiếu một vế thì suy từ tổng và vế còn lại (cùng bản ghi nguồn).
function seg(rec, s) {
  if (!rec) return null;
  const x = rec[s]; if (x) return {v: x.value, o: x, d: false, yoy: x.yoy};
  const t = rec.total, a = rec.dom, b = rec.intl;
  if (s === 'dom' && t && b) return {v: r2(t.value - b.value), o: t, d: true, yoy: null};
  if (s === 'intl' && t && a) return {v: r2(t.value - a.value), o: t, d: true, yoy: null};
  if (s === 'total' && a && b) return {v: r2(a.value + b.value), o: a, d: true, yoy: null};
  return null;
}
const cum = (P, y, n, s) => n === 12 ? (seg(P.ann.get(y), s) || seg(P.ytd.get(y + '-12'), s)) : seg(P.ytd.get(y + '-' + n), s);
function lensOf(P) { const L = new Set(); P.ytd.forEach((_, k) => L.add(+k.split('-')[1])); if (P.ann.size) L.add(12); return [...L].sort((a, b) => a - b); }
const yearsOf = P => [...new Set([...P.ann.keys(), ...[...P.ytd.keys()].map(k => +k.split('-')[0]), ...[...P.qtr.keys()].map(k => +k.slice(0, 4))])].sort();
// Tăng trưởng cùng kỳ của một số lũy kế: ưu tiên % nguồn công bố, không có thì tính từ số cùng kỳ năm trước.
function cumYoY(P, y, n, s) {
  const x = cum(P, y, n, s); if (!x) return null;
  if (Number.isFinite(x.yoy)) return {g: x.yoy, pub: true};
  const p = cum(P, y - 1, n, s); return p && p.v ? {g: (x.v / p.v - 1) * 100, pub: false} : null;
}
// Sản lượng một quý = lũy kế kỳ này − lũy kế kỳ trước (cùng nguồn); quý 1 = lũy kế quý 1.
function qflow(P, y, q, s) {
  const dir = seg(P.qtr.get(y + 'Q' + q), s); if (dir) return {v: dir.v, d: dir.d, o: dir.o};
  const e = cum(P, y, 3 * q, s); if (!e) return null;
  if (q === 1) return {v: e.v, d: e.d, o: e.o};
  const b = cum(P, y, 3 * (q - 1), s); if (!b) return null;
  return {v: r2(e.v - b.v), d: true, o: e.o};
}

// ---------- Chuỗi cho từng chart ----------
function seriesQY(scope, freq) {
  const P = pack(scope), items = [];
  if (freq === 'y') {
    [...P.ann.keys()].sort().forEach(y => {
      const dom = cum(P, y, 12, 'dom'), intl = cum(P, y, 12, 'intl'), tot = cum(P, y, 12, 'total'); if (!dom || !intl) return;
      items.push({lab: String(y), dom, intl, tot: tot || {v: r2(dom.v + intl.v), d: true}, g: {dom: cumYoY(P, y, 12, 'dom'), intl: cumYoY(P, y, 12, 'intl'), total: cumYoY(P, y, 12, 'total')}});
    });
  } else {
    yearsOf(P).forEach(y => [1, 2, 3, 4].forEach(q => {
      const dom = qflow(P, y, q, 'dom'), intl = qflow(P, y, q, 'intl'); if (!dom || !intl) return;
      const tot = qflow(P, y, q, 'total') || {v: r2(dom.v + intl.v), d: true};
      const gr = s => { const x = qflow(P, y, q, s); if (!x) return null;
        if (q === 1) { const c = cumYoY(P, y, 3, s); if (c) return c; }
        const p = qflow(P, y - 1, q, s); return p && p.v ? {g: (x.v / p.v - 1) * 100, pub: false} : null; };
      items.push({lab: `Q${q}/${y}`, dom, intl, tot, g: {dom: gr('dom'), intl: gr('intl'), total: gr('total')}});
    }));
  }
  return items;
}
function seriesM() {
  const R = MS('air_pax').filter(r => Number.isFinite(r.value)); if (R.length < 13) return [];
  const by = new Map(R.map(r => [r.date.slice(0, 7), r.value]));
  return R.slice(-36).map(r => { const k = r.date.slice(0, 7), p = by.get((+k.slice(0, 4) - 1) + k.slice(4));
    return {lab: 'T' + Number(k.slice(5)) + '/' + k.slice(2, 4), k, tot: {v: r.value / 1000, d: false}, g: {total: p ? {g: (r.value / p - 1) * 100, pub: false} : null}}; });
}
const hasQY = (scope, freq) => seriesQY(scope, freq).length >= 2;
const hasM = () => seriesM().length >= 13;
function sharePts(len) {
  const V = pack('vn'), M = pack('mkt'), out = [];
  yearsOf(V).forEach(y => {
    const v = cum(V, y, len, 'intl'), m = cum(M, y, len, 'intl'); if (!v || !m || !m.v) return;
    const pv = cum(V, y - 1, len, 'intl'), pm = cum(M, y - 1, len, 'intl');
    out.push({y, vn: v.v, mk: m.v, sh: v.v / m.v * 100, prev: pv && pm && pm.v ? pv.v / pm.v * 100 : null, gv: cumYoY(V, y, len, 'intl'), gm: cumYoY(M, y, len, 'intl'), d: v.d || m.d, o: [v.o, m.o]});
  });
  return out;
}
const shareLens = () => { const V = pack('vn'), M = pack('mkt'); return [...new Set([...lensOf(V), ...lensOf(M)])].sort((a, b) => a - b).filter(n => sharePts(n).length); };
function portPts(scope, len) {
  const P = pack(scope), out = [];
  yearsOf(P).forEach(y => {
    const dom = cum(P, y, len, 'dom'), intl = cum(P, y, len, 'intl'); if (!dom || !intl) return;
    const tot = cum(P, y, len, 'total') || {v: r2(dom.v + intl.v), d: true}, p = {dom: cum(P, y - 1, len, 'dom'), intl: cum(P, y - 1, len, 'intl')};
    out.push({y, dom: dom.v, intl: intl.v, tot: tot.v, d: dom.d || intl.d, g: cumYoY(P, y, len, 'total') || (p.dom && p.intl ? {g: (dom.v + intl.v) / (p.dom.v + p.intl.v) * 100 - 100, pub: false} : null), prev: p.dom && p.intl ? {dom: p.dom.v, intl: p.intl.v} : null});
  });
  return out;
}
const portLens = scope => lensOf(pack(scope)).filter(n => portPts(scope, n).length);
function bridges(scope) {
  const out = [];
  portLens(scope).forEach(n => portPts(scope, n).forEach(p => { if (p.prev) out.push({n, y: p.y, cur: p, prev: {dom: p.prev.dom, intl: p.prev.intl}}); }));
  return out.sort((a, b) => b.y - a.y || b.n - a.n);
}

// ---------- Điều khiển ----------
const ST = {r1: {scope: 'mkt', freq: 'q', ma: false}, r2: {len: null}, r3: {scope: 'port', mode: 'abs', len: null, pair: 0}};
const ROW = {c1: 'r1', c2: 'r1', c3: 'r2', c4: 'r2', c5: 'r3', c6: 'r3'};
const HOSTS = {};
function ctl(role, groups) {
  const host = HOSTS[role]; if (!host) return;
  host.parentElement.querySelectorAll(':scope > .dem-ctl').forEach(x => x.remove());
  if (!groups.length) return;
  const bar = document.createElement('div'); bar.className = 'rf-ctl dem-ctl';
  groups.forEach(g => {
    const wrap = document.createElement('div'); wrap.className = 'dem-g';
    if (g.label) { const l = document.createElement('span'); l.className = 'dem-gl'; l.textContent = g.label; wrap.append(l); }
    g.opts.forEach(([val, text, off]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rf-tog' + (g.cur === val ? ' on' : ''); b.textContent = text;
      if (off) { b.disabled = true; b.title = 'Chưa đủ số liệu công bố'; }
      b.addEventListener('click', () => { if (g.cur === val) return; g.set(val); renderRow(ROW[role]); }); wrap.append(b); });
    bar.append(wrap);
  });
  host.before(bar);
}
function note(host, text) { host.innerHTML = `<p class="rf-note dem-empty">${esc(text)}</p>`; }
function mount(role, model) {
  const host = HOSTS[role]; model.key = HOSTS[role].id;
  if (window.ChartTypes) ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native); });
  else note(host, 'Không tải được bộ vẽ chart.');
}
// Ít kỳ thì cột dày hơn để chart không trông thưa (người xem vẫn chỉnh được bằng nút +/−).
const bs = n => n <= 3 ? 2 : n <= 6 ? 1.5 : 1;
const pctAx = (cats, series, extra) => ({categories: cats, series, unit: '%', digits: 1, zeroBase: true, ...extra});

// ---------- Hàng 1 ----------
function row1() {
  const s = ST.r1;
  // tự chuyển tần suất/phạm vi khi lựa chọn hiện tại không còn dữ liệu (không vẽ chart trống)
  if (s.freq === 'm') s.scope = 'vn';
  else if (!hasQY(s.scope, s.freq)) { const alt = ['mkt', 'vn'].flatMap(sc => ['q', 'y'].map(f => [sc, f])).find(([sc, f]) => hasQY(sc, f)); if (alt) [s.scope, s.freq] = alt; }
  ctl('c1', [
    {label: 'Phạm vi', cur: s.scope, set: v => { s.scope = v; if (s.freq === 'm') s.freq = hasQY(v, 'q') ? 'q' : 'y'; },
      opts: [['mkt', 'Toàn thị trường', !hasQY('mkt', 'q') && !hasQY('mkt', 'y')], ['vn', 'Hãng Việt', !hasQY('vn', 'q') && !hasQY('vn', 'y') && !hasM()]]},
    {label: 'Tần suất', cur: s.freq, set: v => { s.freq = v; if (v === 'm') s.scope = 'vn'; },
      opts: [['m', 'Tháng', !hasM()], ['q', 'Quý', !hasQY(s.scope, 'q') && !hasQY(s.scope === 'mkt' ? 'vn' : 'mkt', 'q')], ['y', 'Năm', !hasQY(s.scope, 'y') && !hasQY(s.scope === 'mkt' ? 'vn' : 'mkt', 'y')]]}]);
  const monthly = s.freq === 'm', items = monthly ? seriesM() : seriesQY(s.scope, s.freq), cats = items.map(i => i.lab);
  if (!items.length) { note(HOSTS.c1, 'Chưa đủ số liệu công bố cho lựa chọn này.'); if (HOSTS.c2) note(HOSTS.c2, 'Chưa đủ số liệu công bố cho lựa chọn này.'); return; }
  const unit = 'triệu khách', sc = NAME[s.scope];
  const tip = i => { const it = items[i], l = [];
    l.push(`Tổng: ${nf(it.tot.v, 2)} ${unit}${Number.isFinite(it.g.total?.g) ? ' · ' + sg(it.g.total.g) + '% so cùng kỳ' : ''}`);
    if (!monthly) l.push(`Tỷ trọng quốc tế: ${nf(it.intl.v / it.tot.v * 100)}%`);
    if (!monthly && (it.dom.d || it.intl.d || it.tot.d)) l.push('Tính toán từ số lũy kế liên tiếp, cùng nguồn');
    if (monthly) l.push('NSO · hãng Việt vận chuyển, chưa tách nội địa/quốc tế');
    return l; };
  const series = monthly ? [{name: 'Hãng Việt vận chuyển (NSO)', color: COL.dom, values: items.map(i => r2(i.tot.v))}]
    : [{name: 'Nội địa', color: COL.dom, values: items.map(i => i.dom.v)}, {name: 'Quốc tế', color: COL.intl, values: items.map(i => i.intl.v)}];
  mount('c1', {barScale: bs(cats.length), allTicks: true, labels: !monthly, labelsInside: !monthly, categories: cats, series, unit, digits: monthly ? 2 : 1, stackable: !monthly, native: monthly ? 'bar' : 'stack', time: true, aria: `Khách vận chuyển ${sc}`, tip});
  // Chart 2: tăng trưởng so cùng kỳ, cùng tần suất và phạm vi với chart 1
  const g = (key) => items.map(i => { const x = i.g[key]; return x && Number.isFinite(x.g) ? r2(x.g) : null; });
  const ser2 = monthly ? [{name: 'Hãng Việt vận chuyển, % so cùng kỳ', color: COL.dom, kind: 'line', noSpan: true, values: g('total')}] : [{name: 'Nội địa', color: COL.dom, kind: 'line', noSpan: true, values: g('dom')}, {name: 'Quốc tế', color: COL.intl, kind: 'line', noSpan: true, values: g('intl')}];
  if (monthly && s.ma) { const v = g('total'); ser2.push({name: 'Trung bình trượt 3 tháng', color: COL.ma, kind: 'line', values: v.map((_, i) => { const w = v.slice(Math.max(0, i - 2), i + 1); return i >= 2 && w.every(Number.isFinite) ? r2(w.reduce((a, b) => a + b, 0) / 3) : null; })}); }
  // Quá ít điểm có tăng trưởng (số cùng kỳ chưa đủ): vẽ cột ghép cho dễ đọc, không nối đường qua các kỳ thiếu số.
  const pts2 = ser2.reduce((a, x) => a + x.values.filter(Number.isFinite).length, 0), asBars = !monthly && pts2 < 10;
  if (asBars) ser2.forEach(x => { delete x.kind; delete x.noSpan; });
  else ser2.push({name: 'Mốc 0%', color: COL.ref, kind: 'line', noLabel: true, noTip: true, values: cats.map(() => 0)});
  // Chỉ giữ kỳ có ít nhất một số tăng trưởng (kỳ chưa có số cùng kỳ bỏ ra, không để khoảng trống giữa các cột).
  const keep = cats.map((_, i) => ser2.some(x => x.name !== 'Mốc 0%' && Number.isFinite(x.values[i]))), kidx = keep.map((k, i) => k ? i : -1).filter(i => i >= 0);
  const cats2 = kidx.map(i => cats[i]), ser2k = ser2.map(x => ({...x, values: kidx.map(i => x.values[i])}));
  if (HOSTS.c2) {
    ctl('c2', monthly ? [{label: 'Đường trung bình', cur: s.ma, set: v => { s.ma = v; }, opts: [[false, 'Tắt'], [true, 'TB trượt 3 tháng']]}] : []);
    if (ser2.filter(x => x.name !== 'Mốc 0%').every(x => x.values.every(v => v == null))) note(HOSTS.c2, 'Chưa có cặp kỳ cùng kỳ để tính tăng trưởng.');
    else mount('c2', {key: HOSTS.c2.id + (asBars ? '-bar' : '-line'), barScale: bs(cats2.length), allTicks: true, categories: cats2, series: ser2k, unit: '%', digits: 1, zeroBase: asBars, native: asBars ? 'bar' : 'line', labels: asBars, time: true, aria: 'Tăng trưởng khách vận chuyển so cùng kỳ',
      tip: j => { const i = kidx[j], it = items[i], l = []; if (!monthly) { const a = it.g.dom, b = it.g.intl; if (a && b) l.push(`Chênh lệch tăng trưởng quốc tế − nội địa: ${sg(b.g - a.g)} điểm %`); } if (Object.values(it.g).some(x => x && !x.pub)) l.push('Tăng trưởng tính từ hai kỳ cùng nguồn'); return l; }});
  }
}

// ---------- Hàng 2 ----------
function row2() {
  const s = ST.r2, L = shareLens();
  if (!L.length) { [HOSTS.c3, HOSTS.c4].forEach(h => h && note(h, 'Chưa đủ số liệu công bố.')); return; }
  if (!L.includes(s.len)) s.len = [...L].sort((a, b) => sharePts(b).length - sharePts(a).length || b - a)[0];
  const lensOpts = [3, 6, 9, 10, 11, 12].filter(n => L.includes(n)).map(n => [n, lenName(n)]);
  const bar = role => ctl(role, [{label: 'Kỳ lũy kế', cur: s.len, set: v => { s.len = +v; }, opts: lensOpts}]);
  bar('c3'); bar('c4');
  const pts = sharePts(s.len), cats = pts.map(p => String(p.y));
  const tip3 = i => { const p = pts[i], l = [`Hãng Việt: ${nf(p.vn, 2)} triệu · hãng nước ngoài: ${nf(p.mk - p.vn, 2)} triệu khách quốc tế`];
    if (Number.isFinite(p.prev)) l.push(`Thay đổi thị phần so cùng kỳ: ${sg(p.sh - p.prev)} điểm %`); if (p.d) l.push('Có số tính toán từ tổng trừ vế còn lại'); return l; };
  mount('c3', {barScale: bs(cats.length), categories: cats, series: [{name: 'Hãng Việt', color: COL.vn, values: pts.map(p => r2(p.sh))}, {name: 'Hãng nước ngoài', color: COL.foreign, noLabel: true, values: pts.map(p => r2(100 - p.sh))}],
    unit: '%', digits: 1, stackable: true, native: 'stack', types: ['stack'], labels: true, labelsInside: true, yMax: 100, yMaxHard: 100, time: false, aria: `Thị phần khách quốc tế của hãng Việt, ${lenName(s.len)}`, tip: tip3});
  const gp = pts.map(p => ({...p, ok: Number.isFinite(p.gv?.g) && Number.isFinite(p.gm?.g)})).filter(p => p.ok);
  if (!gp.length) { note(HOSTS.c4, 'Chưa có cặp tăng trưởng cùng kỳ cho kỳ này.'); return; }
  mount('c4', {barScale: bs(gp.length * 2), categories: gp.map(p => String(p.y)), tickLabels: gp.map(p => p.y + (p.gv.g < p.gm.g ? ' ▼' : '')),
    series: [{name: 'Toàn thị trường', color: COL.mkt, values: gp.map(p => r2(p.gm.g))}, {name: 'Hãng Việt', color: COL.vn, values: gp.map(p => r2(p.gv.g))}],
    unit: '%', digits: 1, zeroBase: true, native: 'bar', time: false, labels: true, aria: `Tăng trưởng khách quốc tế, ${lenName(s.len)}`,
    tip: i => { const p = gp[i], l = [`Chênh lệch (hãng Việt − thị trường): ${sg(p.gv.g - p.gm.g)} điểm %`]; if (p.gv.g < p.gm.g) l.push('▼ Hãng Việt tăng thấp hơn toàn thị trường'); if (!p.gv.pub || !p.gm.pub) l.push('Có số tăng trưởng tính từ hai kỳ cùng nguồn'); return l; }});
}

// ---------- Hàng 3 ----------
function row3() {
  const s = ST.r3, have = sc => portLens(sc).length > 0;
  if (!have(s.scope)) s.scope = have('port') ? 'port' : 'acv';
  const L = portLens(s.scope);
  if (!L.includes(s.len)) s.len = L.includes(12) && portPts(s.scope, 12).length >= 3 ? 12 : [...L].sort((a, b) => portPts(s.scope, b).length - portPts(s.scope, a).length || b - a)[0];
  const B = bridges(s.scope); if (s.pair >= B.length) s.pair = 0;
  const scopeG = {label: 'Phạm vi', cur: s.scope, set: v => { s.scope = v; s.len = null; s.pair = 0; }, opts: [['port', 'Toàn hệ thống', !have('port')], ['acv', 'Hệ thống ACV', !have('acv')]]};
  ctl('c5', [scopeG, {label: 'Hiển thị', cur: s.mode, set: v => { s.mode = v; }, opts: [['abs', 'Sản lượng'], ['mix', 'Cơ cấu 100%']]},
    {label: 'Kỳ', cur: s.len, set: v => { s.len = +v; }, opts: [3, 6, 9, 10, 11, 12].filter(n => L.includes(n)).map(n => [n, lenName(n)])}]);
  const pts = portPts(s.scope, s.len), mix = s.mode === 'mix', cats = pts.map(p => String(p.y));
  mount('c5', {barScale: bs(cats.length), labels: true, labelsInside: true, categories: cats, series: mix ? [{name: 'Nội địa', color: COL.dom, values: pts.map(p => r2(p.dom / p.tot * 100))}, {name: 'Quốc tế', color: COL.intl, values: pts.map(p => r2(p.intl / p.tot * 100))}]
      : [{name: 'Nội địa', color: COL.dom, values: pts.map(p => p.dom)}, {name: 'Quốc tế', color: COL.intl, values: pts.map(p => p.intl)}],
    unit: mix ? '%' : 'triệu lượt', digits: 1, stackable: true, native: 'stack', yMax: mix ? 100 : undefined, yMaxHard: mix ? 100 : undefined, time: false, aria: `Lượt khách thông qua cảng, ${NAME[s.scope]}, ${lenName(s.len)}`,
    tip: i => { const p = pts[i], l = [`Tổng: ${nf(p.tot, 1)} triệu lượt${p.g && Number.isFinite(p.g.g) ? ' · ' + sg(p.g.g) + '% so cùng kỳ' : ''}`, `Tỷ trọng quốc tế: ${nf(p.intl / p.tot * 100)}%`];
      if (p.d) l.push('Có số tính toán từ tổng trừ vế còn lại'); return l; }});
  // Chart 6: cầu nối tăng trưởng
  ctl('c6', [scopeG, {label: 'Kỳ phân tích', cur: s.pair, set: v => { s.pair = +v; }, opts: B.slice(0, 6).map((b, i) => [i, `${lenShort(b.n)}/${b.y} so ${b.y - 1}`])}]);
  if (!B.length) { note(HOSTS.c6, 'Chưa có cặp kỳ cùng kỳ để dựng cầu nối.'); return; }
  const b = B[s.pair], p0 = b.prev.dom + b.prev.intl, p1 = b.cur.dom + b.cur.intl, dd = b.cur.dom - b.prev.dom, di = b.cur.intl - b.prev.intl, dt = p1 - p0;
  const lo = (a, c) => Math.min(a, c);
  const base = [0, lo(p0, p0 + dd), lo(p0 + dd, p0 + dd + di), 0];
  const cp = x => dt ? x / dt * 100 : null;
  mount('c6', {barScale: 1.5, labels: true, allTicks: true, flatTicks: true, categories: ['Cùng kỳ', 'Nội địa', 'Quốc tế', 'Kỳ này'], tickLabels: [`${lenShort(b.n)}/${b.y - 1}`, 'Nội địa', 'Quốc tế', `${lenShort(b.n)}/${b.y}`],
    series: [{name: '', color: 'transparent', noLabel: true, noTip: true, values: base},
      {name: 'Cùng kỳ năm trước', color: COL.base, values: [r2(p0), null, null, null]},
      {name: 'Chênh lệch nội địa', color: COL.dom, values: [null, r2(Math.abs(dd)), null, null]},
      {name: 'Chênh lệch quốc tế', color: COL.intl, values: [null, null, r2(Math.abs(di)), null]},
      {name: 'Kỳ này', color: COL.end, values: [null, null, null, r2(p1)]}],
    unit: 'triệu lượt', digits: 1, stackable: true, native: 'stack', types: ['stack'], time: false, aria: `Đóng góp tăng trưởng lượt khách qua cảng, ${lenName(b.n)} ${b.y} so ${b.y - 1}`,
    tipLabel: (name, i, raw) => i === 1 || i === 2 ? `${name}: ${sg(i === 1 ? dd : di, 2)} triệu lượt` : null,
    tip: i => i === 1 || i === 2 ? [Number.isFinite(cp(i === 1 ? dd : di)) ? `Đóng góp ${nf(cp(i === 1 ? dd : di), 0)}% tổng chênh lệch ${sg(dt, 2)} triệu` : 'Tổng chênh lệch bằng 0'] : i === 3 ? [`${sg((p1 / p0 - 1) * 100)}% so cùng kỳ`] : []});
}

const ROWS = {r1: row1, r2: row2, r3: row3};
function renderRow(r) { try { ROWS[r](); } catch (e) { console.error('HK_DEM', r, e); } }

// ---------- Ô số ----------
function latestCum(scope, seg0) {
  const P = pack(scope); let best = null;
  [...P.ann.keys()].forEach(y => { const x = cum(P, y, 12, seg0); if (x) best = pick(best, {y, n: 12, x}); });
  [...P.ytd.keys()].forEach(k => { const [y, n] = k.split('-').map(Number), x = cum(P, y, n, seg0); if (x) best = pick(best, {y, n, x}); });
  return best && {...best, P};
}
const pick = (a, b) => !a || b.x.o.period_end > a.x.o.period_end ? b : a;
const kpiOf = (cands, label, unit) => {
  const sorted = cands.filter(Boolean).sort((a, b) => a.x.o.period_end < b.x.o.period_end ? 1 : a.x.o.period_end > b.x.o.period_end ? -1 : 0), c = sorted[0]; if (!c) return null;
  const g = cumYoY(c.P, c.y, c.n, c.seg), sc = c.scope === 'vn' ? 'Hãng Việt' : 'Toàn thị trường';
  return {value: nf(c.x.v, 1), unit, sub: `${lenName(c.n)}${c.n === 12 ? ' ' + c.y : '/' + c.y} · ${sc} · ${c.x.o.status || 'Cục Hàng không'}`, delta: g ? `${sg(g.g)}% so cùng kỳ` : '', color: COL.dom};
};
function kpi(which) {
  if (which === 'share') {
    const L = shareLens(); let best = null;
    L.forEach(n => sharePts(n).forEach(p => { if (!best || p.y > best.y || (p.y === best.y && n > best.n)) best = {...p, n}; }));
    if (!best) return null;
    return {value: nf(best.sh, 1), unit: '% khách quốc tế', sub: `${lenName(best.n)}${best.n === 12 ? ' ' + best.y : '/' + best.y} · Hãng Việt ÷ toàn thị trường`, delta: Number.isFinite(best.prev) ? `${sg(best.sh - best.prev)} điểm % so cùng kỳ` : '', color: COL.dom};
  }
  const s = which === 'dom' ? 'dom' : which === 'intl' ? 'intl' : 'total';
  const cands = ['mkt', 'vn'].map(sc => { const l = latestCum(sc, s); return l && {...l, scope: sc, seg: s}; });
  return kpiOf(cands, '', 'triệu lượt khách');
}
// Danh sách quan sát dùng cho dòng nguồn của từng chart
const srcObs = role => { const keys = {c1: ['mkt', 'vn'], c2: ['mkt', 'vn'], c3: ['mkt', 'vn'], c4: ['mkt', 'vn'], c5: ['port', 'acv'], c6: ['port', 'acv']}[role] || [];
  const ids = new Set(keys.map(k => KEY[k])); return OBS().filter(o => ids.has(o.metric_id)); };
const lastPeriod = role => { const a = srcObs(role).sort((x, y) => x.period_end < y.period_end ? -1 : 1).at(-1); return a ? a.period_label : ''; };

// Gắn một chart (gọi từ pkg-dashboard cho từng thẻ hkD1..hkD6)
function register(c) {
  const host = document.getElementById(c.id); if (!host) return null;
  HOSTS[c.role] = host;
  // vẽ hàng khi đủ hai chart của hàng đó đã có host (hoặc ngay nếu hàng chỉ còn một)
  const r = ROW[c.role], mates = Object.keys(ROW).filter(k => ROW[k] === r);
  if (mates.every(k => HOSTS[k])) renderRow(r);
  return {obs: srcObs(c.role), period: lastPeriod(c.role)};
}
window.HK_DEM = {register, kpi, state: ST, pack};
})();
