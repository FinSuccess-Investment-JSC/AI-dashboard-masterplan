// Test lõi UI Sector Intelligence: chạy bằng `node --test tests/sector-intel-ui.test.cjs`.
// Nạp si-core.js / si-specs.js bằng vm với window giả, đọc data/sector-intel/sector-intel.json thật.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const DATA = JSON.parse(read('data/sector-intel/sector-intel.json'));

// Bảng route thật của assets/site-navigation.js (trích khối `const routes = {...};`).
const navSrc = read('assets/site-navigation.js');
const routesText = /const routes = (\{[\s\S]*?\n  \});/.exec(navSrc);
assert.ok(routesText, 'không trích được bảng routes');
const ROUTES = vm.runInNewContext('(' + routesText[1] + ')');
const SITE_ROOT = new URL('https://example.test/AI-dashboard-masterplan/');
const fakeSite = {href: key => { if (!ROUTES[key]) throw new Error('Unknown dashboard route: ' + key); return new URL(ROUTES[key].path, SITE_ROOT).href; }};

function load(files = ['si-core.js'], opts = {}) {
  const store = {};
  const win = {SECTOR_INTEL: JSON.parse(JSON.stringify(DATA)), DashboardSite: opts.noSite ? undefined : fakeSite};
  win.window = win;
  const ctx = vm.createContext({window: win, localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }}, console, Date, Math, JSON, Object, Array, Number, String, isFinite, Set, Map});
  for (const f of files) {
    if (f === 'si-specs.js') win.SI.draw = win.SI.draw || {};
    vm.runInContext(read('Sector-Intelligence/app/' + f), ctx, {filename: f});
  }
  return win.SI;
}
const reset = (SI, st) => { Object.assign(SI.state, st); SI.dirty(); };

test('1a. rank đồng hạng 1,2,2,4', () => {
  const SI = load();
  const map = {a: [], b: [], c: [], d: []};
  map.a[0] = 5; map.b[0] = 3; map.c[0] = 3; map.d[0] = 1;
  const {rank, n} = SI.rank(map, ['a', 'b', 'c', 'd']);
  assert.deepEqual(['a', 'b', 'c', 'd'].map(k => rank[k][0]), [1, 2, 2, 4]);
  assert.equal(n[0], 4);
});

test('1b. null/undefined/NaN không thành 0 và không được xếp hạng', () => {
  const SI = load();
  const map = {a: [], b: [], c: [], d: [], e: []};
  map.a[0] = 2; map.b[0] = null; map.c[0] = 0; map.d[0] = NaN; map.e[0] = -1;
  const {rank, n} = SI.rank(map, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(rank.b[0], null); assert.equal(rank.d[0], null);
  assert.deepEqual([rank.a[0], rank.c[0], rank.e[0]], [1, 2, 3]);  // 0 là số thật, xếp trên -1
  assert.equal(n[0], 3);
  // tuần không có dữ liệu nào: không ai có hạng, n = 0
  assert.equal(rank.a[1], null); assert.equal(n[1], 0);
});

test('1c. rank trên dữ liệu thật: hạng là số nguyên 1..n, không vượt số ngành có giá trị', () => {
  const SI = load();
  const rel = SI.rel(), rr = SI.rank(rel.map, Object.keys(rel.map));
  for (let t = SI.lastIdx() - 5; t <= SI.lastIdx(); t++) {
    const vals = Object.keys(rel.map).filter(k => SI.isNum(rel.map[k][t]));
    const ranks = Object.keys(rr.rank).map(k => rr.rank[k][t]).filter(SI.isNum);
    assert.equal(ranks.length, vals.length, 'tuần ' + t);
    assert.equal(rr.n[t], vals.length);
    ranks.forEach(r => assert.ok(Number.isInteger(r) && r >= 1 && r <= vals.length));
    assert.ok(ranks.includes(1));
  }
});

// Engine: rs_ret = (1+r_ngành)/(1+r_VNINDEX) - 1 (tỷ lệ, làm tròn 4 chữ số). Client: (r_ngành - r_VNINDEX) * 100 (điểm %).
const engineRel = (a, b, t, w) => (a[t] / a[t - w]) / (b[t] / b[t - w]) - 1;
function checkRel(compare) {
  const SI = load(); const out = [];
  reset(SI, {bench: 'VNINDEX', weight: 'ew', liq: 'all', cov: 0});
  const keys = ['bank', 'steel', 'power'], last = SI.lastIdx();
  for (const win of [4, 13, 26]) {
    SI.dirty();
    const rel = SI.rel(win), rs = SI.ser('rs_ret')[String(win)];
    assert.equal(rel.src, 'computed');
    for (const k of keys) for (let t = last - 4; t <= last; t++) out.push(compare(rel.map[k][t], rs[k][t], win, k, t, SI));
  }
  return out;
}
test('2a. relative return client khớp rs_ret engine (3 ngành x 5 tuần x 4/13/26W), sai số do làm tròn 4 chữ số', () => {
  // Client trả điểm %, rs_ret là phân số làm tròn 4 chữ số -> cho phép 5e-5 (nửa đơn vị làm tròn) + 1e-6.
  const res = checkRel((c, e) => { assert.ok(typeof c === 'number' && typeof e === 'number'); return Math.abs(c / 100 - e); });
  const worst = Math.max(...res);
  assert.ok(worst < 5e-5 + 1e-6, 'lệch tối đa ' + worst.toExponential(3) + ' (client = chênh lệch lợi suất, engine = tỷ lệ (1+rs)/(1+rb)-1)');
});
test('2b. công thức tỷ lệ của engine tái lập đúng rs_ret từ index_ew/VN-Index (xác nhận định nghĩa)', () => {
  const SI = load(); const vn = SI.vnindex(), last = SI.lastIdx();
  for (const win of [4, 13, 26]) for (const k of ['bank', 'steel', 'power']) for (let t = last - 4; t <= last; t++) {
    const e = SI.ser('rs_ret')[String(win)][k][t], a = SI.ser('index_ew')[k];
    assert.ok(Math.abs(engineRel(a, vn, t, win) - e) <= 5e-5 + 1e-6, `${k} ${win}W t=${t}`);
  }
});

test('3. lọc range 3M/6M/1Y/MAX cắt đúng cửa sổ và không vượt last_complete_week', () => {
  const SI = load(), lcw = DATA.weeks.indexOf(DATA.last_complete_week);
  assert.ok(lcw >= 0);
  for (const [range, n] of [['3M', 13], ['6M', 26], ['1Y', 52], ['MAX', DATA.weeks.length]]) {
    reset(SI, {range, zoom: null});
    const [i0, i1] = SI.view();
    assert.ok(i1 <= lcw, `${range}: i1=${i1} vượt last_complete_week=${lcw}`);
    assert.equal(i1, SI.lastIdx());
    assert.equal(i1 - i0 + 1, Math.min(n, i1 + 1), range);
    assert.ok(i0 >= 0);
  }
  reset(SI, {range: 'MAX'}); assert.equal(SI.view()[0], 0);
  reset(SI, {range: '1Y'}); reset(SI, {zoom: [10, 20]}); assert.deepEqual([...SI.view()], [10, 20]);
});

test('3b. lastIdx lùi qua các tuần cuối rỗng (không dữ liệu)', () => {
  const SI = load(); const idx = SI.indexMap();
  // Tuần cuối thật của data có null ở index cuối (W50) -> lastIdx phải <= last_complete_week
  assert.ok(SI.lastIdx() <= DATA.weeks.indexOf(DATA.last_complete_week));
  assert.ok(Object.keys(idx).some(k => SI.isNum(idx[k][SI.lastIdx()])));
});

test('4. link ngành: có route_key hợp lệ thì href đúng bảng route; không có thì không tạo link', () => {
  const SI = load();
  assert.ok(SI.sectors.length > 0);
  for (const s of SI.sectors) {
    const h = SI.hrefOf(s.key);
    if (s.route_key) {
      assert.ok(ROUTES[s.route_key], `route_key "${s.route_key}" của ${s.key} không có trong site-navigation.js`);
      assert.equal(h, new URL(ROUTES[s.route_key].path, SITE_ROOT).href);
      assert.ok(/^https?:\/\//.test(h));
    } else assert.equal(h, null, s.key);
  }
  // Giả lập thiếu route_key / key lạ / route_key không tồn tại / thiếu DashboardSite.
  SI.byKey.__x = {key: '__x', route_key: null}; assert.equal(SI.hrefOf('__x'), null);
  SI.byKey.__y = {key: '__y', route_key: 'khong-ton-tai'}; assert.equal(SI.hrefOf('__y'), null);
  assert.equal(SI.hrefOf('khong-co-nganh'), null);
  const SI2 = load(['si-core.js'], {noSite: true}); assert.equal(SI2.hrefOf(SI2.sectors[0].key), null);
});

test('5. mọi chart trong si-specs có spec hợp lệ, id duy nhất, đủ title/unit/source', () => {
  const SI = load(['si-core.js', 'si-specs.js']);
  const all = Object.values(SI.specs).flat();
  assert.ok(all.length >= 50, 'chỉ có ' + all.length + ' chart');
  const seen = new Set();
  for (const s of all) {
    assert.ok(s.id && /^[A-Z]+\d+/.test(s.id), 'id lạ: ' + s.id);
    assert.ok(!seen.has(s.id), 'trùng id ' + s.id); seen.add(s.id);
    assert.ok(typeof s.title === 'string' && s.title.trim(), s.id + ' thiếu title');
    assert.ok(typeof s.unit === 'string' && s.unit.trim(), s.id + ' thiếu unit');
    assert.ok(typeof s.src === 'string' && s.src.trim(), s.id + ' thiếu source');
    assert.equal(typeof s.draw, 'function', s.id + ' thiếu hàm draw');
    assert.ok(s.tab in SI.specs && SI.specs[s.tab].includes(s), s.id + ' sai tab');
  }
});
