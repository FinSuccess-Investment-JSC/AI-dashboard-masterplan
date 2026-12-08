// Chăn nuôi · Bức tranh ngành › Thức ăn (livestock-picture-feed.js): chạy module trên số liệu thật với DOM giả,
// bấm mọi nút, kiểm không lỗi, không NaN/Infinity trong chuỗi vẽ, đơn giá nhập trong khoảng hợp lý. Chạy: node tests/livestock-picture-feed.test.cjs
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
class El {
  constructor(tag) { this.tagName = tag; this.children = []; this.parent = null; this.className = ''; this.dataset = {}; this.listeners = {}; this.textContent = ''; this.attrs = {}; this.style = {setProperty() {}}; }
  get classList() { const e = this; return {toggle(c, on) { const s = new Set(e.className.split(' ').filter(Boolean)); (on ?? !s.has(c)) ? s.add(c) : s.delete(c); e.className = [...s].join(' '); }, contains: c => e.className.split(' ').includes(c), add(c) { this.toggle(c, true); }}; }
  append(...ns) { ns.forEach(n => { if (typeof n === 'string') { this.textContent += n; return; } n.remove(); n.parent = this; this.children.push(n); }); }
  before(n) { n.remove(); const p = this.parent, i = p.children.indexOf(this); n.parent = p; p.children.splice(i, 0, n); }
  after(n) { n.remove(); const p = this.parent, i = p.children.indexOf(this); n.parent = p; p.children.splice(i + 1, 0, n); }
  remove() { if (this.parent) { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; } }
  get previousElementSibling() { const p = this.parent; if (!p) return null; const i = p.children.indexOf(this); return i > 0 ? p.children[i - 1] : null; }
  get parentElement() { return this.parent; }
  matches(sel) { return sel.split(',').some(s => s.trim().startsWith('.') && this.className.split(' ').includes(s.trim().slice(1))); }
  closest(sel) { for (let e = this; e; e = e.parent) if (sel === '.card' ? e.className.includes('card') : e.matches(sel)) return e; return null; }
  querySelectorAll(sel) { const out = [], want = sel.includes('details') ? 'DETAILS' : null; const walk = e => e.children.forEach(c => { if (want ? c.tagName === want : /hd-src|hd-note|chart-insight/.test(c.className)) out.push(c); }); walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(t, f) { this.listeners[t] = f; }
  click() { this.listeners.click?.(); }
}
const ids = {}, body = new El('body'); body.dataset.pkg = 'livestock';
[['chGrain', 'tbl-grain'], ['chFeedImp', 'tbl-feedimp'], ['chFeedPx', 'tbl-cn-f3'], ['chFeedGap', 'tbl-cn-f4'], ['chPsd', 'tbl-cn-f5'], ['chFeed', 'tbl-feed'], ['chHerdF', 'tbl-herdf']].forEach(([c]) => {
  const card = new El('div'); card.className = 'card'; const h = new El('div'); h.id = c; ids[c] = h; card.append(h); const d = new El('DETAILS'); card.append(d); body.append(card);
});
const draws = [], warns = [];
const ctx = {console: {log: console.log, warn: (...a) => warns.push(a)}, window: {}, document: {body, getElementById: id => ids[id] || null, createElement: t => new El(t)},
  fillTable: (id, h, rows) => rows.forEach(r => assert.strictEqual(r.length, h.length, id + ' cột bảng')),
  barLineChart: (id, o) => draws.push([id, o]), ChartTypes: null};
ctx.window = ctx; vm.createContext(ctx);
['data/livestock-public-data.js', 'data/agri-public-data.js', 'Chan-nuoi/app/livestock-picture-calc.js', 'Chan-nuoi/app/livestock-picture-feed.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, {filename: f}));
const check = () => draws.forEach(([id, o]) => {
  assert.ok(o.categories.length > 0, id + ' không có kỳ');
  o.series.forEach(s => { assert.strictEqual(s.values.length, o.categories.length, id + ' lệch kỳ'); s.values.forEach(v => assert.ok(v === null || Number.isFinite(v), `${id} ${s.name} có ${v}`)); });
  assert.ok(o.series.some(s => s.values.some(v => v != null)), id + ' chart trống ' + o.unit);
});
check();
// bấm mọi nút của mọi thanh
Object.values(ids).forEach(h => { for (let p = h.previousElementSibling; p && p.className.includes('hd-ctl'); p = p.previousElementSibling) p.children.forEach(b => { draws.length = 0; b.click(); check(); }); });
assert.deepStrictEqual(warns, [], 'không lỗi khi chạy');
// đơn giá nhập trong khoảng hợp lý
const C = ctx.CN_PIC_CALC, FT = ctx.LIVESTOCK_DATA.feed_trade.series;
[['corn', 150, 450], ['soy', 300, 800], ['wheat', 180, 500]].forEach(([k, lo, hi]) => {
  const u = C.unitPrice(C.toMap(FT['imp_' + k]), C.toMap(FT['imp_' + k + '_q'])); assert.ok(u.size >= 90, k + ' số tháng');
  for (const [m, v] of u) assert.ok(v > lo && v < hi, `${k} ${m} ${v}`);
});
// calc: không lấp kỳ thiếu
const mp = C.toMap([['2024-01', 1], ['2024-03', 3]]);
assert.strictEqual(C.ma(mp, '2024-03', 3), null); assert.strictEqual(C.ytd(mp, '2024-03'), null); assert.strictEqual(C.yoy(mp, '2024-03'), null);
assert.strictEqual(C.quantile([1, 2, 3, 4], 0.25), 1.75);
console.log('livestock-picture-feed: OK');
