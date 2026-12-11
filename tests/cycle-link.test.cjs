// Kiểm assets/cycle-link.js với DOM giả (không cần trình duyệt): locate, bỏ qua thẻ ẩn vĩnh viễn, mở lớp ẩn tổ tiên, thiếu chart thì null.
// Chạy: node tests/cycle-link.test.cjs
const assert = require('assert');
const fs = require('fs');
const path = require('path');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };

const node = (o = {}) => Object.assign({parentElement: null, hidden: false, id: '', dataset: {}, tagName: 'DIV', open: false, clicks: 0, _m: [], classList: {contains: c => (o.cls || []).includes(c)}, matches(sel) { return this._m.some(m => sel.split(',').includes(m)); }, click() { this.clicks++; }, getClientRects: () => [1], closest(sel) { for (let x = this; x; x = x.parentElement) if (x.cls && sel.split(',').some(s => x.cls.includes(s.replace('.', '')))) return x; return null; }}, o);
const child = (p, o) => { const c = node(Object.assign({parentElement: p}, o)); return c; };

const body = node({tagName: 'BODY'});
const pane = child(body, {id: 'pane-mt2', hidden: true, cls: ['majorpane'], dataset: {tab: 'mt2'}, _m: ['.majorpane']});
const det = child(pane, {tagName: 'DETAILS'});
const sub = child(det, {id: 'sup', hidden: true, cls: ['supply-pane'], _m: ['.supply-pane']});
const card = child(sub, {cls: ['card'], dataset: {}});
const host = child(card, {id: 'chRebar'});
const deadWrap = child(pane, {cls: ['of-rest']}); const deadCard = child(deadWrap, {cls: ['card']}); const deadHost = child(deadCard, {id: 'chDead'});
const byId = {chRebar: host, chDead: deadHost}, byBlock = {'th-20': host}, buttons = {'sup-tab': node({id: 'sup-tab'})};
global.window = global;
global.document = {readyState: 'loading', body, getElementById: i => byId[i] || (i === 'pane-mt2' ? pane : null) || buttons[i] || null,
  querySelector: s => { let m = s.match(/data-block-id="([^"]+)"/); if (m) return byBlock[m[1]] || null; m = s.match(/aria-controls="([^"]+)"/); if (m) return buttons[m[1] + '-tab'] || null; return null; },
  querySelectorAll: () => [], addEventListener() {}};
global.location = {pathname: '/Thep/index.html', href: 'http://x/Thep/index.html', search: '', hash: ''};
global.getComputedStyle = n => ({display: n === deadWrap ? 'none' : 'block'});
global.addEventListener = () => {}; global.MutationObserver = class { observe() {} disconnect() {} };
global.requestAnimationFrame = f => f(); global.innerHeight = 800; global.history = {pushState() {}};
const appended = []; card.querySelectorAll = () => []; card.querySelector = () => null; card.append = x => appended.push(x);
global.document.createElement = () => ({className: '', dataset: {}, append(x) { this.kids = (this.kids || []).concat(x); }});
host.getClientRects = () => []; card.getClientRects = () => [];
eval(fs.readFileSync(path.join(__dirname, '../assets/cycle-link.js'), 'utf8'));
const L = window.CycleLink;

t('xuất API', () => { for (const k of ['register', 'locate', 'reveal', 'revealCycle', 'refresh', 'focusCard', 'openAncestors']) assert.strictEqual(typeof L[k], 'function', k); });
t('locate theo id, theo data-block-id, trả thẻ cha .card', () => {
  assert.strictEqual(L.locate({el: 'chRebar'}).card, card); assert.strictEqual(L.locate({block: 'th-20'}).card, card); assert.strictEqual(L.locate({el: 'nope', block: 'th-20'}).host, host);
});
t('mảng: lấy cái đầu tiên tồn tại; thiếu hết thì null', () => {
  assert.strictEqual(L.locate([{el: 'nope'}, {el: 'chRebar'}]).spec.el, 'chRebar'); assert.strictEqual(L.locate([{el: 'a'}, {block: 'b'}]), null); assert.strictEqual(L.locate(null), null);
});
t('page khác trang hiện tại bị bỏ qua', () => { assert.strictEqual(L.locate({el: 'chRebar', page: 'Tom'}), null); assert.ok(L.locate({el: 'chRebar', page: 'Thep'})); });
t('thẻ trong vùng ẩn vĩnh viễn không phải đích; chart sau đó trong mảng vẫn được chọn', () => {
  assert.strictEqual(L.locate({el: 'chDead'}), null); assert.strictEqual(L.locate([{el: 'chDead'}, {el: 'chRebar'}]).spec.el, 'chRebar');
});
t('openAncestors mở details và bấm nút điều khiển sub-pane [hidden]', () => {
  L.openAncestors(card); assert.strictEqual(det.open, true); assert.strictEqual(buttons['sup-tab'].clicks, 1);
});
t('register lọc mục thiếu source_chart; gắn liên kết Chu kỳ ngành lên thẻ chart gốc (chiều nghịch)', () => {
  L.register({key: 'steel', tab: 'mtcy', items: [{id: 'a'}, {id: 'b', view: 'all', label: 'Giá thép', source_chart: {el: 'chRebar'}}]});
  assert.strictEqual(appended.length, 1); const row = appended[0]; assert.strictEqual(row.className, 'cl-back-row'); assert.strictEqual(row.kids.length, 1);
  assert.strictEqual(row.kids[0].href, '/Thep/index.html?cy=all&ind=b#mtcy'); assert.strictEqual(row.kids[0].textContent, 'Chu kỳ ngành');
});
t('chart dựng lười: spec dynamic+tab hoặc sub có trong DOM thì liên kết thuận vẫn hiện; thiếu cả hai thì ẩn', () => {
  const mkA = id => ({dataset: {clFwd: id}, hidden: true, href: '', title: ''});
  const a1 = mkA('lz1'), a2 = mkA('lz2'), a3 = mkA('lz3'), anchors = [a1, a2, a3];
  const oldQ = document.querySelectorAll; document.querySelectorAll = s => s === 'a[data-cl-fwd]' ? anchors : [];
  byId.sup = sub;
  L.register({key: 'steel', tab: 'mtcy', items: [
    {id: 'lz1', label: 'Lười động', source_chart: {el: 'chLazy', tab: 'mt2', dynamic: true, label: 'Chart lười'}},
    {id: 'lz2', label: 'Lười sub', source_chart: {el: 'chLazy2', tab: 'mt2', sub: 'sup'}},
    {id: 'lz3', label: 'Không có', source_chart: {el: 'chNone', tab: 'mt2'}}]});
  assert.strictEqual(a1.hidden, false); assert.ok(a1.href.includes('chart=chLazy') && a1.href.endsWith('#mt2'), a1.href);
  assert.strictEqual(a2.hidden, false); assert.strictEqual(a3.hidden, true);
  document.querySelectorAll = oldQ; delete byId.sup;
});
console.log(n + ' test cycle-link đạt');
