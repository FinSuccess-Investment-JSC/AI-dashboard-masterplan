/* Pharmaceutical Tender Monitor · Dược › Bức tranh ngành › Kênh bệnh viện & đấu thầu (03/12/2026).
   Dựng từ window.PHARMA_TENDER (data/pharma-tender.js ← scripts/build_dav_tender_data.py ← kho dòng trúng thầu Cục Quản lý Dược)
   và chỉ mục giá nạp lười (data/pharma/tender/price-*.json). Chỉ mô tả dữ liệu; mỗi chart có dòng Nguồn; thiếu dữ liệu thì không dựng.
   Giá trị trúng thầu không phải doanh thu và không bảo đảm mua hết. "Thị phần" chỉ là tỷ trọng trong mẫu công bố của Cục QLD.
   Chạy trước pharma-frame.js, đưa kết quả vào #pharma-tender; khung PICT 'etc' lấy khối này và các ô số spk-td-*.
   Trong khối tự vẽ dùng div/span (pharma-frame ép cỡ p/li/small/td). */
(() => {
'use strict';
const T = window.PHARMA_TENDER, host = document.getElementById('pharma-tender');
if (document.body.dataset.sector !== 'pharma' || !T || !host) return;
const CT = window.ChartTypes;
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 1) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => fin(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const bn = v => fin(v) ? v / 1000 : null;                    // triệu đồng → tỷ đồng
const r1 = v => fin(v) ? Math.round(v * 10) / 10 : null;
const C = {navy: '#2938A8', teal: '#59C5C8', gold: '#c29100', plum: '#861C52', grey: '#8b95a8', green: '#27af95', red: '#d1583f', light: '#aab3e6'};
const GC = [C.navy, C.teal, C.gold, C.plum, C.grey], GROUPS = T.groups;
const SRC = '<a href="https://dichvucong.dav.gov.vn/congbotrungthauthuoc/index" target="_blank" rel="noopener">Cục Quản lý Dược, công bố kết quả trúng thầu thuốc</a>';
const NAME = (mode, k) => k === 'ALL' ? 'Tất cả' : k === 'KHAC' ? 'Doanh nghiệp khác' : k.startsWith('X:') ? (T.labels[mode][k] || k.slice(2)) : k;
const shortName = s => String(s).replace(/^(C[ÔôOo]NG TY|Công ty|CÔNG TY)\s+/i, '').replace(/^(CỔ PHẦN|Cổ phần|TNHH MTV|TNHH một thành viên|TNHH)\s+/i, '');

const css = document.createElement('style'); css.id = 'pharma-tender-style';
css.textContent = `#pharma-tender{display:block}#pharma-tender .pm-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:stretch;margin:0 0 14px}
#pharma-tender .pm-row>.card{margin:0;min-width:0;display:flex;flex-direction:column}#pharma-tender .pm-row>.card:only-child{grid-column:1/-1}
#pharma-tender .pm-card .pm-host{flex:1 1 auto;min-width:0;min-height:0!important}#pharma-tender .pm-ctl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 8px;align-items:center}
#pharma-tender .pm-seg{display:inline-flex;border:1px solid #D5DAEC;border-radius:8px;overflow:hidden;flex-wrap:wrap}
#pharma-tender .pm-seg button{border:0;background:#fff;color:#4a5578;font:600 12px Inter,sans-serif;padding:5px 10px;cursor:pointer}
#pharma-tender .pm-seg button+button{border-left:1px solid #D5DAEC}#pharma-tender .pm-seg button[aria-pressed="true"]{background:#2938A8;color:#fff}
#pharma-tender .pm-seg select{border:0;background:#fff;font:600 12px Inter,sans-serif;padding:5px 8px;color:#4a5578;max-width:260px}
#pharma-tender .pm-lab{font:600 11.5px Inter,sans-serif;color:#7a84a6}
#pharma-tender .pm-cr{display:grid;grid-template-columns:minmax(120px,38%) minmax(0,1fr) 78px 56px;gap:8px;align-items:center;min-height:26px;font:12.5px Inter,sans-serif;color:#1F2A5C}
#pharma-tender .pm-cr.pm-ch{font:600 11.5px Inter,sans-serif;color:#7a84a6;min-height:20px}#pharma-tender .pm-cr b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pharma-tender .pm-cr .r{text-align:right}
#pharma-tender .pm-track{height:12px;background:#EEF0F8;border-radius:4px;overflow:hidden}#pharma-tender .pm-track i{display:block;height:100%;border-radius:4px;background:#2938A8}
#pharma-tender .pm-stage{margin:22px 0 10px}#pharma-tender .pm-heat{overflow-x:auto}#pharma-tender .pm-heat table{border-collapse:separate;border-spacing:2px;width:100%;table-layout:fixed;min-width:560px}
#pharma-tender .pm-heat th{font:600 11.5px Inter,sans-serif;color:#6b7392;text-align:center;padding:2px 0}#pharma-tender .pm-heat th[scope=row]{text-align:left;width:230px;color:#1F2A5C;font-size:12px;padding-right:8px;white-space:normal}
#pharma-tender .pm-heat td{height:32px;text-align:center;font:600 11.5px Inter,sans-serif;border-radius:4px;background:var(--c,#E9ECF3);color:var(--t,#1F2A5C);padding:0}#pharma-tender .pm-heat td.na{background:#E9ECF3;color:#9aa3b5}
#pharma-tender .pm-ex{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 22px;margin-top:10px}#pharma-tender .pm-ex>div{min-width:0}
#pharma-tender .pm-sub{font:700 13px Inter,sans-serif;color:#1F2A5C;margin:0 0 6px}
#pharma-tender .pm-search{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 10px}#pharma-tender .pm-search input{flex:1 1 280px;border:1px solid #D5DAEC;border-radius:8px;padding:7px 10px;font:13px Inter,sans-serif;color:#1F2A5C}
#pharma-tender .pm-hits{display:flex;flex-direction:column;gap:2px;max-height:230px;overflow:auto;border:1px solid #E6E9F2;border-radius:8px;margin-bottom:10px}
#pharma-tender .pm-hit{flex:0 0 auto;min-height:30px;display:grid;align-items:center;grid-template-columns:minmax(0,1.2fr) minmax(0,1.4fr) 100px 60px;gap:8px;padding:6px 10px;font:12px Inter,sans-serif;color:#1F2A5C;cursor:pointer;border:0;background:#fff;text-align:left}
#pharma-tender .pm-hit:hover,#pharma-tender .pm-hit[aria-pressed="true"]{background:#EEF1FD}#pharma-tender .pm-hit span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pharma-tender .pm-box svg{display:block;width:100%;height:auto}
@media (max-width:900px){#pharma-tender .pm-row,#pharma-tender .pm-ex{grid-template-columns:minmax(0,1fr)}#pharma-tender .pm-hit{grid-template-columns:1fr 1fr}}`;
document.head.append(css);

/* ---------- Khung thẻ ---------- */
function mkCard(id, title, o = {}) {
  const c = document.createElement('section'); c.className = 'card pm-card';
  Object.assign(c.dataset, {blockId: id, updateKind: 'public', cadence: 'weekly', refreshStatus: 'loaded', sourceIds: 'public'});
  const hid = 'pt-' + id;
  c.innerHTML = `<div class="chart-title">${esc(title)}</div><div class="pm-ctl"></div><div class="pm-host" id="${hid}"></div><div class="pw-src">Nguồn: ${o.src || SRC}</div>${o.info ? `<details class="note-icon"><summary>ⓘ Phạm vi và phương pháp</summary><div>${o.info}</div></details>` : ''}`;
  return {el: c, host: c.querySelector('.pm-host'), ctl: c.querySelector('.pm-ctl'), id};
}
function seg(card, name, opts, init, on) {
  const w = document.createElement('div'); w.className = 'pm-seg'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
  w.innerHTML = opts.map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${k === init}">${esc(t)}</button>`).join('');
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); on(b.dataset.k); });
  card.ctl.append(w); return w;
}
function sel(card, name, opts, init, on) {
  const w = document.createElement('div'); w.className = 'pm-seg';
  w.innerHTML = `<select aria-label="${esc(name)}">${opts.map(([k, t]) => `<option value="${esc(k)}"${k === init ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  w.querySelector('select').onchange = e => on(e.target.value); card.ctl.append(w); return w;
}
function mount(card, model) {
  model.key = model.key || card.id; model.aria = model.aria || card.id;
  if (!CT) { card.host.textContent = ''; return; }
  CT.mount(card.host, model, () => { card.host.innerHTML = CT.render(model, model.native); });
}
const row = (...cards) => { const r = document.createElement('div'); r.className = 'pm-row'; cards.filter(Boolean).forEach(c => r.append(c.el)); return r.children.length ? r : null; };
const stage = (n, t) => { const d = document.createElement('div'); d.className = 'pp-stage pm-stage'; d.innerHTML = `<span>${n}</span><h3>${esc(t)}</h3>`; return d; };
const sections = [];
const addSection = (n, t, rows) => { const rs = rows.filter(Boolean); if (rs.length) sections.push(stage(n, t), ...rs); };

/* ---------- Kỳ, gộp, độ bao phủ ---------- */
const partial = new Set(T.partial_months || []);
const fullMonths = T.months.filter(m => !partial.has(m));
const fullSet = new Set(fullMonths);
const mlab = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const qOf = m => m.slice(0, 4) + 'Q' + Math.ceil(Number(m.slice(5, 7)) / 3);
const qlab = q => 'Q' + q.slice(5) + '/' + q.slice(0, 4);
const prevYear = m => (Number(m.slice(0, 4)) - 1) + m.slice(4);
/* Độ bao phủ so sánh được: số quyết định (cộng theo tháng) của hai kỳ lệch không quá 25% thì mới tính so cùng kỳ. */
const decOf = ms => ms.reduce((a, m) => a + (T.uniq[m]?.dec || 0), 0);
const comparable = (ms, pm) => { const a = decOf(ms), b = decOf(pm); return a > 0 && b > 0 && a / b >= 0.8 && a / b <= 1.25; };
/* Chuỗi kỳ cho chế độ tháng / quý / năm: chỉ kỳ đủ tháng; năm chưa đủ gọi "kT/yyyy" (lũy kế từ T1) và chỉ so với cùng k tháng năm trước. */
function periods(mode) {
  const out = [];
  if (mode === 'm') fullMonths.forEach(m => out.push({key: m, label: mlab(m), months: [m], prev: fullSet.has(prevYear(m)) && comparable([m], [prevYear(m)]) ? [prevYear(m)] : null}));
  else if (mode === 'q') {
    const qs = [...new Set(fullMonths.map(qOf))].sort();
    qs.forEach(q => { const y = +q.slice(0, 4), k = +q.slice(5), ms = [1, 2, 3].map(i => y + '-' + String((k - 1) * 3 + i).padStart(2, '0'));
      if (!ms.every(m => fullSet.has(m))) return;
      const pm = ms.map(prevYear); out.push({key: q, label: qlab(q), months: ms, prev: pm.every(m => fullSet.has(m)) && comparable(ms, pm) ? pm : null}); });
  } else {
    [...new Set(fullMonths.map(m => m.slice(0, 4)))].sort().forEach(y => {
      const ms = fullMonths.filter(m => m.startsWith(y)); const k = ms.length;
      const contiguous = ms.every((m, i) => +m.slice(5) === i + 1) && ms[0].endsWith('-01');
      if (!contiguous || k < 3) return;
      const pm = ms.map(prevYear);
      out.push({key: y, label: k === 12 ? y : k + 'T/' + y, months: ms, prev: pm.every(m => fullSet.has(m)) && comparable(ms, pm) ? pm : null});
    });
  }
  return out;
}
const PERS = [['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']];
/* Giá trị một kỳ: sum theo (tháng, nhóm) của nguồn src = {tháng:{nhóm:[giá trị, dòng, giá trị nội]}}; f(nhóm, ô) chọn phần cộng. */
const sumM = (src, ms, f) => ms.reduce((a, m) => a + Object.entries(src[m] || {}).reduce((b, [g, c]) => b + f(g, c), 0), 0);
const pick = {val: (g, c) => c[0], vn: (g, c) => c[2], fx: (g, c) => c[0] - c[2], n: (g, c) => c[1]};
const yoy = (a, b) => fin(a) && fin(b) && b > 0 ? (a / b - 1) * 100 : null;
const covNote = () => 'Mẫu: các quyết định trúng thầu Cục Quản lý Dược đã công bố, theo ngày quyết định, từ ' + T.decision_date_min.split('-').reverse().join('/') + ' đến ' + T.decision_date_max.split('-').reverse().join('/') + '. ' + (partial.size ? 'Tháng ' + [...partial].map(mlab).join(', ') + ' chưa đủ ngày nên không vẽ. ' : '') + 'Đã bỏ dòng thành tiền 0, dòng trùng hoàn toàn và 46 dòng ≥ 5 tỷ đồng của trạm y tế / phòng khám khu vực (số lượng nhập nhầm, danh sách trong data/pharma/tender/coverage.json). Giá trị là thành tiền theo công bố (chưa rõ gồm VAT hay không), không phải doanh thu của nhà thầu.';

/* ---------- KPI ---------- */
function kpi(id, value, unit, sub, delta) {
  const t = document.getElementById(id)?.closest('.kpi'); if (!t || value == null) return;
  const ve = t.querySelector('.value'); ve.textContent = value;
  if (unit) { const u = document.createElement('span'); u.className = 'unit'; u.style.cssText = 'font-size:12px;font-weight:600;color:var(--muted,#6b7a90);margin-left:6px;letter-spacing:0'; u.textContent = unit; ve.append(u); }
  t.querySelector('.sub').textContent = sub || ''; t.querySelector('.delta').textContent = delta || '';
}
const QS = periods('q'), lq = QS.at(-1);
if (lq) {
  const v = sumM(T.total, lq.months, pick.val), vn = sumM(T.total, lq.months, pick.vn);
  const pv = lq.prev ? sumM(T.total, lq.prev, pick.val) : null, pvn = lq.prev ? sumM(T.total, lq.prev, pick.vn) : null;
  const g12 = sumM(T.total, lq.months, (g, c) => /1$|2$/.test(g) ? c[0] : 0);
  const u = T.uniq[lq.key], when = lq.label + ' · Cục QLD';
  kpi('spk-td-total', nf(bn(v), 0), 'tỷ đồng', when, pv ? sg(yoy(v, pv), 1) + '% so cùng kỳ' : '');
  kpi('spk-td-vn', nf(bn(vn), 0), 'tỷ đồng', when, pvn ? sg(yoy(vn, pvn), 1) + '% so cùng kỳ' : '');
  kpi('spk-td-vnshare', nf(vn / v * 100, 1) + '%', '', when, pv ? sg(vn / v * 100 - pvn / pv * 100, 1) + ' điểm % so cùng kỳ' : '');
  kpi('spk-td-g12', nf(g12 / v * 100, 1) + '%', '', when, pv ? sg(g12 / v * 100 - sumM(T.total, lq.prev, (g, c) => /1$|2$/.test(g) ? c[0] : 0) / pv * 100, 1) + ' điểm % so cùng kỳ' : '');
  if (u) { kpi('spk-td-buy', nf(u.buy, 0), 'đơn vị', when, ''); kpi('spk-td-prod', nf(u.prod, 0), 'mặt hàng', when, ''); }
}

/* ---------- 3.1 Quy mô và cơ cấu ---------- */
function cardValue() {
  const card = mkCard('duoc-t-311', 'Giá trị trúng thầu theo kỳ', {info: covNote()});
  const st = {p: 'q'};
  const draw = () => { const ps = periods(st.p); if (!ps.length) { card.host.textContent = ''; return; }
    const val = ps.map(p => r1(bn(sumM(T.total, p.months, pick.val))));
    mount(card, {key: 'duoc-t-311-' + st.p, categories: ps.map(p => p.label), series: [{name: 'Giá trị trúng thầu', color: C.navy, values: val}], unit: 'tỷ đồng', digits: 0, native: 'bar', zeroBase: true, stackable: false}); };
  seg(card, 'Kỳ', PERS, st.p, k => { st.p = k; draw(); }); draw(); return card;
}
function cardYoy() {
  const card = mkCard('duoc-t-315', 'Tăng trưởng giá trị trúng thầu so cùng kỳ', {info: 'Chỉ tính khi kỳ cùng kỳ năm trước đủ tháng và số quyết định công bố của hai kỳ lệch không quá 25%; kỳ không so sánh được thì không vẽ. Công bố của Cục QLD phụ thuộc tiến độ các cơ sở y tế gửi kết quả nên độ bao phủ từng tháng khác nhau. ' + covNote()});
  const st = {p: 'q'};
  const ok = mode => periods(mode).filter(p => p.prev);
  const draw = () => { const ps = ok(st.p); if (!ps.length) { card.host.textContent = ''; return; }
    mount(card, {key: 'duoc-t-315-' + st.p, categories: ps.map(p => p.label), series: [{name: 'So cùng kỳ', color: C.gold, values: ps.map(p => r1(yoy(sumM(T.total, p.months, pick.val), sumM(T.total, p.prev, pick.val))))}], unit: '%', digits: 1, native: 'bar', zeroBase: true, stackable: false}); };
  const opts = PERS.filter(([k]) => ok(k).length); if (!opts.length) return null;
  st.p = opts[0][0]; seg(card, 'Kỳ', opts, st.p, k => { st.p = k; draw(); }); draw(); return card;
}
function cardOrigin() {
  const card = mkCard('duoc-t-312', 'Thuốc sản xuất trong nước và nhập khẩu', {info: 'Nội = nước sản xuất ghi trong công bố là Việt Nam; nhập = còn lại. Theo giá trị thành tiền. ' + covNote()});
  const st = {p: 'q', m: 'val'};
  const draw = () => { const ps = periods(st.p); if (!ps.length) { card.host.textContent = ''; return; }
    const vn = ps.map(p => sumM(T.total, p.months, pick.vn)), fx = ps.map(p => sumM(T.total, p.months, pick.fx));
    const pc = (a, i) => st.m === 'pct' ? r1(a / (vn[i] + fx[i]) * 100) : r1(bn(a));
    mount(card, {key: 'duoc-t-312-' + st.p + st.m, categories: ps.map(p => p.label), series: [{name: 'Sản xuất trong nước', color: C.navy, values: vn.map((v, i) => pc(v, i))}, {name: 'Nhập khẩu', color: C.gold, values: fx.map((v, i) => pc(v, i))}], unit: st.m === 'pct' ? '%' : 'tỷ đồng', digits: st.m === 'pct' ? 1 : 0, native: 'stack', stackable: true, zeroBase: true}); };
  seg(card, 'Kỳ', PERS, st.p, k => { st.p = k; draw(); }); seg(card, 'Chế độ', [['val', 'Giá trị'], ['pct', 'Cơ cấu 100%']], st.m, k => { st.m = k; draw(); }); draw(); return card;
}
function cardGroups() {
  const card = mkCard('duoc-t-313', 'Cơ cấu theo nhóm kỹ thuật 1–5', {info: 'Nhóm 1–5 theo tên gói thuốc Cục QLD công bố (Thông tư 07/2024/TT-BYT, từ 25/10/2025 là Thông tư 40/2025/TT-BYT: gói thầu thuốc generic chia 5 nhóm theo tiêu chí kỹ thuật). Nguồn công bố mọi bản ghi trong nhóm 1–5 và không có trường loại gói nên chưa tách riêng biệt dược gốc, sinh phẩm, dược liệu. ' + covNote()});
  const st = {p: 'q', m: 'val'};
  const draw = () => { const ps = periods(st.p); if (!ps.length) { card.host.textContent = ''; return; }
    const by = g => ps.map(p => sumM(T.total, p.months, (gg, c) => gg === g ? c[0] : 0)), tt = ps.map(p => sumM(T.total, p.months, pick.val));
    mount(card, {key: 'duoc-t-313-' + st.p + st.m, categories: ps.map(p => p.label), series: GROUPS.map((g, i) => ({name: g, color: GC[i], values: by(g).map((v, j) => st.m === 'pct' ? r1(v / tt[j] * 100) : r1(bn(v)))})), unit: st.m === 'pct' ? '%' : 'tỷ đồng', digits: st.m === 'pct' ? 1 : 0, native: 'hbar', stackable: true, zeroBase: true}); };
  seg(card, 'Kỳ', PERS, st.p, k => { st.p = k; draw(); }); seg(card, 'Chế độ', [['val', 'Tuyệt đối'], ['pct', 'Cơ cấu 100%']], st.m, k => { st.m = k; draw(); }); draw(); return card;
}
function cardDomShare() {
  const card = mkCard('duoc-t-314', 'Tỷ trọng thuốc trong nước ở nhóm 1 và nhóm 2', {info: 'Tỷ trọng giá trị thuốc có nước sản xuất là Việt Nam trong tổng giá trị trúng thầu của từng nhóm. ' + covNote()});
  const st = {p: 'q'};
  const draw = () => { const ps = periods(st.p); if (!ps.length) { card.host.textContent = ''; return; }
    const sh = g => ps.map(p => { const t = sumM(T.total, p.months, (gg, c) => gg === g ? c[0] : 0); return t > 0 ? r1(sumM(T.total, p.months, (gg, c) => gg === g ? c[2] : 0) / t * 100) : null; });
    mount(card, {key: 'duoc-t-314-' + st.p, categories: ps.map(p => p.label), series: [{name: 'Nhóm 1', color: C.navy, kind: 'line', values: sh('Nhóm 1')}, {name: 'Nhóm 2', color: C.teal, kind: 'line', values: sh('Nhóm 2')}], unit: '%', digits: 1, native: 'line', zeroBase: false}); };
  seg(card, 'Kỳ', PERS, st.p, k => { st.p = k; draw(); }); draw(); return card;
}
addSection('3.1', 'Quy mô và cơ cấu trúng thầu', [row(cardValue(), cardYoy()), row(cardOrigin(), cardGroups()), row(cardDomShare())]);

/* ---------- 3.2 Company Tender Explorer ---------- */
const tickers = Object.keys(T.tickers);
const entKeys = mode => Object.keys(T.entities[mode]).filter(k => k !== 'KHAC' && !tickers.includes(k));
function topRows(items, color) {
  if (!items?.length) return '<div class="pm-lab">Không có dữ liệu trong kỳ</div>';
  const max = Math.max(...items.map(x => x[1])), tot = items.reduce((a, x) => a + x[1], 0);
  return `<div class="pm-cr pm-ch"><span></span><span></span><span class="r">Tỷ đồng</span><span class="r">Tỷ trọng top</span></div>` + items.map(([n, v]) => `<div class="pm-cr"><b title="${esc(n)}">${esc(shortName(n))}</b><div class="pm-track"><i style="width:${(v / max * 100).toFixed(1)}%;background:${color}"></i></div><span class="r">${nf(bn(v), 1)}</span><span class="r">${nf(v / tot * 100, 0)}%</span></div>`).join('');
}
const perOptions = () => [['all', 'Toàn bộ dữ liệu'], ...periods('y').map(p => [p.key, /T\//.test(p.label) ? 'Từ đầu năm ' + p.key : 'Năm ' + p.key]), ...periods('q').map(p => [p.key, p.label])].filter(([k]) => k === 'all' || T.uniq[k]);
function explorer() {
  const card = mkCard('duoc-t-321', 'Company Tender Explorer: kết quả trúng thầu theo doanh nghiệp', {info: 'Hai chế độ không cộng với nhau: "Theo nhà sản xuất" gom theo cơ sở sản xuất ghi trong công bố; "Theo nhà thầu cung ứng" gom theo nhà thầu trúng thầu (có thể là nhà phân phối). Giá trị của nhà phân phối cung ứng không tính thành sản xuất. Quy về mã niêm yết theo tên pháp nhân (xem bảng ánh xạ trong data/pharma/tender/company_mapping.json): DVN gồm CPC1 Hà Nội và Codupha; DP3, IMP, DBD, DHG, DMC, TRA tính riêng, công ty chưa xác minh sở hữu không quy về công ty mẹ. Không có dữ liệu hợp đồng nên không hiển thị giá trị hợp đồng còn hiệu lực. ' + covNote()});
  card.el.classList.add('pm-full');
  const st = {mode: 'mfr', ent: 'ALL', p: 'q', tp: 'all'};
  const body = document.createElement('div'); card.host.append(body);
  const ctl1 = document.createElement('div'); ctl1.className = 'pm-ctl'; ctl1.style.width = '100%';
  card.ctl.after(ctl1);
  const entSel = () => { ctl1.replaceChildren(); const base = [['ALL', 'Tất cả'], ...tickers.map(t => [t, t])];
    const extra = entKeys(st.mode); const w = document.createElement('div'); w.className = 'pm-seg'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Doanh nghiệp');
    w.innerHTML = base.concat([['KHAC', 'Khác']]).map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === st.ent}">${esc(t)}</button>`).join('') + (extra.length ? `<select aria-label="Doanh nghiệp chưa niêm yết"><option value="">Chưa niêm yết…</option>${extra.map(k => `<option value="${esc(k)}"${k === st.ent ? ' selected' : ''}>${esc(shortName(NAME(st.mode, k)))}</option>`).join('')}</select>` : '');
    w.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.ent = b.dataset.k; draw(); } });
    w.querySelector('select')?.addEventListener('change', e => { if (e.target.value) { st.ent = e.target.value; draw(); } });
    ctl1.append(w); };
  seg(card, 'Chế độ', [['mfr', 'Theo nhà sản xuất'], ['bid', 'Theo nhà thầu cung ứng']], st.mode, k => { st.mode = k; if (st.ent !== 'ALL' && !T.entities[k][st.ent]) st.ent = 'ALL'; draw(); });
  seg(card, 'Kỳ', PERS, st.p, k => { st.p = k; draw(); });
  sel(card, 'Kỳ xếp hạng', perOptions(), st.tp, k => { st.tp = k; draw(); });
  const src = () => st.ent === 'ALL' ? T.total : T.entities[st.mode][st.ent] || {};
  function draw() {
    entSel();
    const ps = periods(st.p), s = src(), tp = T.tops[st.mode][st.ent]?.[st.tp];
    const nm = st.ent === 'ALL' ? 'tất cả doanh nghiệp' : NAME(st.mode, st.ent);
    body.innerHTML = `<div class="pm-sub">${esc(nm)} · ${st.mode === 'mfr' ? 'theo nhà sản xuất' : 'theo nhà thầu cung ứng'}</div><div class="pm-ex"><div class="pm-c1"></div><div class="pm-c2"></div><div><div class="pm-sub">Top 10 hoạt chất</div><div class="pm-t1"></div></div><div><div class="pm-sub">Top 10 sản phẩm</div><div class="pm-t2"></div></div><div><div class="pm-sub">Top 10 cơ sở mua sắm${tp ? ' · ' + nf(tp.nbuy, 0) + ' đơn vị có dữ liệu' : ''}</div><div class="pm-t3"></div></div><div class="pm-c3"></div></div>`;
    const mk = (cls, id, model) => { const h = document.createElement('div'); h.id = 'pt-' + card.id + '-' + id; body.querySelector(cls).append(h); if (CT) CT.mount(h, Object.assign({key: 'duoc-t-321-' + id + st.mode + st.ent + st.p, aria: nm}, model), () => { h.innerHTML = CT.render(model, model.native); }); };
    if (ps.length && Object.keys(s).length) {
      const by = g => ps.map(p => r1(bn(sumM(s, p.months, (gg, c) => gg === g ? c[0] : 0))));
      mk('.pm-c1', 'val', {categories: ps.map(p => p.label), series: GROUPS.map((g, i) => ({name: g, color: GC[i], values: by(g)})), unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zeroBase: true});
      const tg = GROUPS.map(g => r1(bn(ps.reduce((a, p) => a + sumM(s, p.months, (gg, c) => gg === g ? c[0] : 0), 0))));
      mk('.pm-c2', 'grp', {categories: GROUPS, series: [{name: 'Giá trị trúng thầu', color: C.navy, values: tg}], unit: 'tỷ đồng', digits: 1, native: 'hbar', stackable: false, zeroBase: true});
      const vn = ps.map(p => r1(bn(sumM(s, p.months, pick.vn)))), fx = ps.map(p => r1(bn(sumM(s, p.months, pick.fx))));
      if (st.mode === 'bid' || st.ent === 'ALL' || st.ent === 'KHAC') mk('.pm-c3', 'org', {categories: ps.map(p => p.label), series: [{name: 'Sản xuất trong nước', color: C.navy, values: vn}, {name: 'Nhập khẩu', color: C.gold, values: fx}], unit: 'tỷ đồng', digits: 1, native: 'stack', stackable: true, zeroBase: true});
      else body.querySelector('.pm-c3').remove();
    } else body.querySelector('.pm-c1').textContent = '';
    body.querySelector('.pm-t1').innerHTML = topRows(tp?.hc, C.navy); body.querySelector('.pm-t2').innerHTML = topRows(tp?.prod, C.teal); body.querySelector('.pm-t3').innerHTML = topRows(tp?.buy, C.plum);
  }
  draw(); return card;
}
addSection('3.2', 'Company Tender Explorer', [row(explorer())]);

/* ---------- 3.3 Ma trận cạnh tranh ---------- */
function matrix() {
  const card = mkCard('duoc-t-331', 'Ma trận cạnh tranh: doanh nghiệp × nhóm kỹ thuật', {info: '"Thị phần trong nhóm" là tỷ trọng giá trị trong mẫu quyết định trúng thầu Cục Quản lý Dược đã công bố, không phải thị phần toàn thị trường. Không tính tỷ lệ thắng thầu (nguồn không có số lượt tham gia thầu). Chế độ nhà sản xuất và nhà thầu cung ứng tách riêng. ' + covNote()});
  const st = {mode: 'mfr', m: 'val', tp: 'all'};
  const body = document.createElement('div'); body.className = 'pm-heat'; body.dataset.noFold = ''; card.host.append(body);
  const draw = () => {
    const ps = st.tp === 'all' ? fullMonths : (/Q/.test(st.tp) ? periods('q').find(p => p.key === st.tp)?.months : periods('y').find(p => p.key === st.tp)?.months) || [];
    const keys = [...tickers, ...entKeys(st.mode), 'KHAC'].filter(k => T.entities[st.mode][k]);
    const mx = keys.map(k => GROUPS.map(g => sumM(T.entities[st.mode][k], ps, (gg, c) => gg === g ? c[0] : 0)));
    const gt = GROUPS.map(g => sumM(T.total, ps, (gg, c) => gg === g ? c[0] : 0));
    const rt = mx.map(r => r.reduce((a, b) => a + b, 0));
    const val = (i, j) => st.m === 'val' ? mx[i][j] : st.m === 'firm' ? (rt[i] ? mx[i][j] / rt[i] * 100 : null) : (gt[j] ? mx[i][j] / gt[j] * 100 : null);
    const all = mx.flatMap((r, i) => r.map((_, j) => val(i, j))).filter(v => fin(v) && v > 0), max = Math.max(...all, 1);
    const fmt = v => st.m === 'val' ? nf(bn(v), 0) : nf(v, 0) + '%';
    body.innerHTML = `<table><thead><tr><th></th>${GROUPS.map(g => `<th>${g}</th>`).join('')}</tr></thead><tbody>${keys.map((k, i) => `<tr><th scope="row">${esc(k === 'KHAC' ? 'Doanh nghiệp khác' : tickers.includes(k) ? k + ' · ' + T.tickers[k] : shortName(NAME(st.mode, k)))}</th>${GROUPS.map((g, j) => { const v = val(i, j); if (!fin(v) || v <= 0) return '<td class="na" title="Không có giá trị trúng thầu">·</td>'; const a = Math.min(1, v / max); return `<td style="--c:rgba(41,56,168,${(.08 + a * .8).toFixed(2)});--t:${a > .5 ? '#fff' : '#1F2A5C'}" title="${esc(k + ' · ' + g + ': ' + nf(bn(mx[i][j]), 1) + ' tỷ đồng')}">${fmt(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table><div class="pm-lab" style="margin-top:6px">${st.m === 'val' ? 'Số trong ô: tỷ đồng' : st.m === 'firm' ? 'Số trong ô: % giá trị của chính doanh nghiệp theo từng nhóm' : 'Số trong ô: % giá trị của nhóm đó trong mẫu công bố'}</div>`;
  };
  seg(card, 'Vai', [['mfr', 'Theo nhà sản xuất'], ['bid', 'Theo nhà thầu cung ứng']], st.mode, k => { st.mode = k; draw(); });
  seg(card, 'Hiển thị', [['val', 'Tỷ đồng'], ['firm', 'Cơ cấu của doanh nghiệp'], ['grp', 'Thị phần trong nhóm (trong mẫu)']], st.m, k => { st.m = k; draw(); });
  sel(card, 'Kỳ', perOptions(), st.tp, k => { st.tp = k; draw(); });
  draw(); return card;
}
function shareTrend() {
  const card = mkCard('duoc-t-332', 'Thị phần trong mẫu theo quý của 7 mã niêm yết', {info: 'Tỷ trọng giá trị trúng thầu của từng mã trong tổng giá trị trúng thầu của nhóm được chọn, trong mẫu Cục Quản lý Dược đã công bố; tính theo nhà sản xuất hoặc nhà thầu cung ứng (tách riêng). Chỉ quý đủ tháng. ' + covNote()});
  const st = {mode: 'mfr', g: 'ALL'};
  const draw = () => { const ps = periods('q'); if (ps.length < 2) { card.host.textContent = ''; return; }
    const gf = (gg) => st.g === 'ALL' || gg === st.g;
    const tt = ps.map(p => sumM(T.total, p.months, (gg, c) => gf(gg) ? c[0] : 0));
    mount(card, {key: 'duoc-t-332-' + st.mode + st.g, categories: ps.map(p => p.label), series: tickers.filter(t => T.entities[st.mode][t]).map((t, i) => ({name: t, color: [C.navy, C.teal, C.gold, C.plum, C.green, C.grey, C.red][i % 7], values: ps.map((p, j) => tt[j] ? r1(sumM(T.entities[st.mode][t], p.months, (gg, c) => gf(gg) ? c[0] : 0) / tt[j] * 100) : null)})), unit: '%', digits: 1, native: 'stack', stackable: true, zeroBase: true}); };
  seg(card, 'Vai', [['mfr', 'Theo nhà sản xuất'], ['bid', 'Theo nhà thầu cung ứng']], st.mode, k => { st.mode = k; draw(); });
  sel(card, 'Nhóm', [['ALL', 'Mọi nhóm'], ...GROUPS.map(g => [g, g])], st.g, k => { st.g = k; draw(); }); draw(); return card;
}
addSection('3.3', 'Ma trận cạnh tranh', [row(matrix()), row(shareTrend())]);

/* ---------- 3.4 Sản phẩm và hoạt chất ---------- */
function topHc() {
  const card = mkCard('duoc-t-341', 'Top 20 hoạt chất theo giá trị trúng thầu', {info: 'Chưa dựng treemap theo nhóm điều trị ATC vì nguồn công bố không có mã ATC và chưa có bảng ánh xạ hoạt chất sang ATC từ nguồn mở đáng tin; không tự gán nhóm điều trị. Tên hoạt chất theo ô "hoạt chất" của công bố, chưa gộp biến thể muối hoặc cách viết. ' + covNote()});
  const st = {g: 'ALL', tp: 'all'};
  const draw = () => { const items = st.g === 'ALL' ? T.tops.mfr.ALL?.[st.tp]?.hc : T.hcg?.[st.tp]?.[st.g];
    if (!items?.length) { card.host.textContent = ''; return; }
    mount(card, {key: 'duoc-t-341-' + st.g + st.tp, categories: items.map(x => shortName(x[0]).slice(0, 60)), series: [{name: 'Giá trị trúng thầu', color: C.navy, values: items.map(x => r1(bn(x[1])))}], unit: 'tỷ đồng', digits: 1, native: 'hbar', stackable: false, zeroBase: true}); };
  sel(card, 'Nhóm', [['ALL', 'Mọi nhóm'], ...GROUPS.map(g => [g, g])], st.g, k => { st.g = k; draw(); });
  sel(card, 'Kỳ', perOptions(), st.tp, k => { st.tp = k; draw(); }); draw(); return card;
}
addSection('3.4', 'Sản phẩm và hoạt chất', [row(topHc())]);

/* ---------- 3.5 Drug Price Explorer (nạp lười) ---------- */
function priceExplorer() {
  const card = mkCard('duoc-t-351', 'Drug Price Explorer: giá trúng thầu theo hoạt chất', {info: 'Chỉ so sánh trong cùng hoạt chất, hàm lượng, dạng bào chế và đơn vị tính (mỗi mặt hàng kỹ thuật là một chuỗi riêng; không trung bình khác hàm lượng, không đổi đơn vị). Giá = đơn giá trúng thầu theo từng dòng; "bình quân gia quyền" là tổng thành tiền chia tổng số lượng. Đây là giá trúng thầu tại cơ sở y tế, không phải giá bán của nhà sản xuất khi hàng đi qua nhà phân phối. Chỉ mặt hàng có từ 12 quan sát; quý đủ tháng. ' + covNote()});
  card.el.classList.add('pm-full');
  const body = document.createElement('div');
  body.innerHTML = '<div class="pm-search"><input type="search" placeholder="Tìm theo hoạt chất, tên thuốc, hàm lượng, dạng bào chế, đơn vị tính" aria-label="Tìm thuốc"></div><div class="pm-hits"></div><div class="pm-out"></div>';
  card.host.append(body);
  let index = null, shards = {};
  const input = body.querySelector('input'), hits = body.querySelector('.pm-hits'), out = body.querySelector('.pm-out');
  const base = (document.currentScript?.src || '').replace(/[^/]*$/, '') ;
  const getJ = u => fetch(new URL(u, location.href)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const fold = s => String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const loadIndex = () => index ? Promise.resolve(index) : getJ('../data/pharma/tender/price-index.json').then(j => (index = j.map(r => ({r, f: fold(r.slice(2, 8).join(' '))}))));
  function list(q) { loadIndex().then(ix => { const ts = fold(q).split(/\s+/).filter(Boolean);
      const hs = ix.filter(x => ts.every(t => x.f.includes(t))).sort((a, b) => b.r[6] - a.r[6]).slice(0, 40);
      hits.innerHTML = hs.length ? hs.map(x => `<button type="button" class="pm-hit" data-s="${esc(x.r[0])}" data-i="${x.r[1]}"><span title="${esc(x.r[2])}"><b>${esc(x.r[2])}</b></span><span title="${esc(x.r[3] + ' · ' + x.r[4])}">${esc(x.r[3] || '—')} · ${esc(x.r[4] || '—')}</span><span>${esc(x.r[5])}</span><span>${x.r[6]} dòng</span></button>`).join('') : '<div class="pm-lab" style="padding:8px 10px">Không có mặt hàng khớp (chỉ mặt hàng có đủ quan sát)</div>'; if (auto) { auto = false; hits.querySelector('.pm-hit')?.click(); } }).catch(() => { hits.innerHTML = ''; }); }
  input.addEventListener('input', () => list(input.value));
  // 03/12/2026: không để thẻ trống trước khi tìm — mở sẵn danh sách mặt hàng nhiều quan sát nhất và vẽ mặt hàng đầu.
  let auto = true; list('');
  hits.addEventListener('click', e => { const b = e.target.closest('.pm-hit'); if (!b) return; hits.querySelectorAll('.pm-hit').forEach(x => x.setAttribute('aria-pressed', String(x === b))); show(b.dataset.s, +b.dataset.i); });
  function show(s, i) {
    (shards[s] ? Promise.resolve(shards[s]) : getJ('../data/pharma/tender/price-' + s + '.json').then(j => (shards[s] = j))).then(j => draw(j[i])).catch(() => { out.textContent = ''; });
  }
  const mc = document.createElement('div');
  function draw(rec) {
    const qs = Object.keys(rec.q).filter(q => periods('q').some(p => p.key === q));
    out.innerHTML = `<div class="pm-sub">${esc(rec.hc)} · ${esc(rec.hl || '—')} · ${esc(rec.dbc || '—')} · đơn vị tính: ${esc(rec.dvt)}</div><div class="pm-lab">${rec.n} dòng trúng thầu · tên thuốc thường gặp: ${esc(rec.names.join('; '))}</div><div class="pm-ex"><div class="p1"></div><div class="p2"></div><div class="p3 pm-box" style="grid-column:1/-1"></div></div>`;
    if (!qs.length) { out.querySelector('.pm-ex').remove(); return; }
    const mk = (cls, id, model) => { const h = document.createElement('div'); h.id = 'pt-' + card.id + '-' + id; out.querySelector(cls).append(h); if (CT) CT.mount(h, Object.assign({key: 'duoc-t-351-' + id, aria: rec.hc}, model), () => { h.innerHTML = CT.render(model, model.native); }); };
    const cats = qs.map(qlab), f = i => qs.map(q => rec.q[q] ? rec.q[q][i] : null);
    mk('.p1', 'price', {categories: cats, series: [{name: 'Bình quân gia quyền theo số lượng', color: C.navy, kind: 'line', values: f(1)}, {name: 'Trung vị', color: C.teal, kind: 'line', values: f(4)}, {name: 'Thấp nhất', color: C.grey, kind: 'line', values: f(2)}, {name: 'Cao nhất', color: C.red, kind: 'line', values: f(6)}], unit: 'đồng/' + rec.dvt, digits: 0, native: 'line', zeroBase: false});
    if (rec.mf.length) mk('.p2', 'mf', {categories: cats, series: rec.mf.map((m, k) => ({name: shortName(m.n).slice(0, 40), color: [C.navy, C.teal, C.gold, C.plum, C.green][k % 5], kind: 'line', values: qs.map(q => m.q[q] ? m.q[q][1] : null)})), unit: 'đồng/' + rec.dvt, digits: 0, native: 'line', zeroBase: false});
    // Box plot: min – Q1 – trung vị – Q3 – max theo quý (cần ≥ 4 quan sát)
    const bx = qs.filter(q => rec.q[q][0] >= 4); if (bx.length) {
      const W = 900, H = 230, L = 70, B = 34, T0 = 14, mx = Math.max(...bx.map(q => rec.q[q][6])), mn = Math.min(...bx.map(q => rec.q[q][2])), y = v => T0 + (H - T0 - B) * (1 - (v - mn) / ((mx - mn) || 1)), w = (W - L - 10) / bx.length;
      out.querySelector('.p3').innerHTML = `<div class="pm-sub">Phân bố đơn giá theo quý (nhỏ nhất, tứ phân vị, trung vị, lớn nhất)</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Phân bố đơn giá theo quý">` + [0, .5, 1].map(t => { const v = mn + (mx - mn) * t; return `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#E6E9F2"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#7a84a6">${nf(v, 0)}</text>`; }).join('') + bx.map((q, k) => { const s = rec.q[q], cx = L + w * (k + .5), bw = Math.min(46, w * .5);
        return `<g><title>${esc(qlab(q))}: ${s[0]} dòng; nhỏ nhất ${nf(s[2], 0)}; Q1 ${nf(s[3], 0)}; trung vị ${nf(s[4], 0)}; Q3 ${nf(s[5], 0)}; lớn nhất ${nf(s[6], 0)}</title><line x1="${cx}" x2="${cx}" y1="${y(s[6])}" y2="${y(s[2])}" stroke="#8b95a8"/><rect x="${cx - bw / 2}" y="${y(s[5])}" width="${bw}" height="${Math.max(2, y(s[3]) - y(s[5]))}" fill="#aab3e6" stroke="#2938A8"/><line x1="${cx - bw / 2}" x2="${cx + bw / 2}" y1="${y(s[4])}" y2="${y(s[4])}" stroke="#2938A8" stroke-width="2"/><text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="11" fill="#6b7392">${qlab(q)}</text></g>`; }).join('') + '</svg>';
    }
  }
  fetch(new URL('../data/pharma/tender/price-index.json', location.href), {method: 'HEAD'}).then(r => { if (!r.ok) card.el.remove(); }).catch(() => card.el.remove());
  return card;
}
const pe = priceExplorer();
addSection('3.5', 'Drug Price Explorer', [row(pe)]);

/* ---------- 3.6 Cơ sở mua sắm ---------- */
function buyersCard() {
  const card = mkCard('duoc-t-361', 'Top 20 đơn vị mua sắm theo giá trị trúng thầu', {info: 'Đơn vị mua sắm theo ô "bệnh viện / Sở Y tế" của công bố. Sở Y tế hoặc đơn vị mua sắm tập trung được hiển thị đúng tên đơn vị công bố, không gán cho tỉnh hay cho các bệnh viện sử dụng. Nguồn không cung cấp mã tỉnh của đơn vị nên chưa dựng cơ cấu theo địa phương hay bản đồ. "Nội" là tỷ trọng giá trị thuốc sản xuất trong nước. ' + covNote()});
  const st = {tp: 'all'};
  const body = document.createElement('div'); card.host.append(body);
  const draw = () => { const items = T.buyers[st.tp] || []; const top = items.slice(0, 20); if (!top.length) { body.textContent = ''; return; }
    const max = Math.max(...top.map(x => x[1]));
    body.innerHTML = `<div class="pm-cr pm-ch"><span></span><span></span><span class="r">Tỷ đồng</span><span class="r">Nội</span></div>` + top.map(([n, v, c, vn]) => `<div class="pm-cr"><b title="${esc(n)}">${esc(n)}</b><div class="pm-track"><i style="width:${(v / max * 100).toFixed(1)}%"></i></div><span class="r">${nf(bn(v), 1)}</span><span class="r">${nf(vn / v * 100, 0)}%</span></div>`).join(''); };
  sel(card, 'Kỳ', perOptions(), st.tp, k => { st.tp = k; draw(); }); draw(); return card;
}
addSection('3.6', 'Cơ sở mua sắm', [row(buyersCard())]);

/* ---------- 3.8 BHYT và nhu cầu thuốc bệnh viện (chỉ khi đủ điểm) ---------- */
(() => { const B = window.PHARMA_MARKET?.bhyt_costs; if (!B) return; })();

host.append(...sections);
host.dataset.ready = '1';
})();
