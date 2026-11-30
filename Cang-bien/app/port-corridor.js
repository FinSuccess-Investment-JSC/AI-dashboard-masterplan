/* Cảng & kho bãi · Tổng quan ngành › 01 Cụm cảng: sơ đồ hành lang luồng sông (30/11/2026, prompt "Port Corridor Visualization").
   Dữ liệu: window.PORT_CORRIDORS (data/port-corridors.js, dựng bởi scripts/build_port_corridors.py từ data/port/corridors/<cụm>.json
   + data/port/corridor-layout.json). Tọa độ địa lý (lat/lon) nằm trong dataset; tọa độ sơ đồ nằm riêng trong layout.
   Thẻ (data-block-id) cg-60 sơ đồ · cg-61 thị phần · cg-62 công suất vs sản lượng · cg-63 dịch chuyển thị phần · cg-64 công suất mới
   · cg-65 lợi ích kinh tế mã niêm yết · cg-66 bảng so sánh. Mọi thẻ đổi theo cụm đang chọn; thẻ không có dữ liệu ở cụm thì ẩn cả câu hỏi.
   Quy tắc: không tự tạo số; trường null không hiện; không cộng TEU với tấn; thị phần chỉ tính khi có tổng cụm cùng kỳ, cùng loại hàng;
   lợi ích kinh tế = công suất/sản lượng × tỷ lệ sở hữu kinh tế, không cộng chéo giữa các mã. */
(() => {
'use strict';
const D = window.PORT_CORRIDORS; if (!D || !document.querySelector('[data-block-id="cg-60"]')) return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const NS = 'http://www.w3.org/2000/svg';
const ORDER = ['haiphong', 'caimep', 'hcm', 'hiepphuoc', 'central'];
const CL_NAME = {haiphong: 'Hải Phòng', caimep: 'Cái Mép – Thị Vải', hcm: 'TP.HCM – Đồng Nai', hiepphuoc: 'Hiệp Phước – Long An', central: 'Miền Trung'};
// Màu sở hữu (prompt 9.1). Khóa: mã niêm yết hoặc nhóm.
const OWN = {GMD: ['#2E9E5B', 'GMD · Gemadept'], VSC: ['#7B4FB8', 'VSC · Viconship'], PHP: ['#2F6FD6', 'PHP · Cảng Hải Phòng'], DVP: ['#E8892B', 'DVP · Cảng Đình Vũ'],
  TCS: ['#1D2678', 'Tân Cảng Sài Gòn'], SGP: ['#1E9C9C', 'SGP · VIMC (MVN)'], TMS: ['#B08A3E', 'TMS · Transimex'], STG: ['#3BB8D6', 'STG · SWC'], OTH: ['#A3ABB9', 'Khác']};
const OWN_OF = o => { const t = (o.ticker || '').toUpperCase(), n = o.name || '';
  if (t === 'MVN' || t === 'SGP') return 'SGP'; if (t === 'SWC' || t === 'STG') return 'STG'; if (OWN[t]) return t;
  if (/tân cảng|saigon newport|tcsg|snp/i.test(n)) return 'TCS'; if (/vimc|vinalines|tổng công ty hàng hải/i.test(n)) return 'SGP'; return 'OTH'; };
const UTIL = [[50, '#BFE3F2', 'Dưới 50%'], [75, '#5B9BE0', '50–75%'], [90, '#1E9C9C', '75–90%'], [100, '#E8892B', '90–100%'], [Infinity, '#C8393F', 'Trên 100%']];
const ST = {operating: 'Đang khai thác', construction: 'Đang xây dựng', approved: 'Đã phê duyệt', planned: 'Quy hoạch, đề xuất', relocating: 'Đang di dời', closed: 'Ngừng khai thác'};
const CARGO = {container: 'Container', bulk: 'Hàng rời', liquid: 'Hàng lỏng', general: 'Tổng hợp'};
const HT = {kcn: 'Khu công nghiệp', icd: 'ICD', depot: 'Depot', warehouse: 'Kho hàng', cold: 'Kho lạnh', highway: 'Cao tốc', bridge: 'Cầu', barge: 'Tuyến sà lan', airport: 'Sân bay', source: 'Nguồn hàng'};
const MODES = [['own', 'Sở hữu'], ['cap', 'Công suất'], ['thr', 'Sản lượng'], ['util', 'Hiệu suất'], ['ves', 'Cỡ tàu'], ['exp', 'Mở rộng'], ['hint', 'Hậu phương']];
const S = {cl: ORDER.find(k => D.clusters[k]) || 'haiphong', mode: 'own', tk: '', cargo: '', st: '', per: '', yoy: false, sel: null, layers: new Set(['kcn', 'icd', 'depot', 'warehouse', 'cold', 'highway', 'bridge', 'barge', 'airport', 'source']), sort: ['cap', -1]};
try { const q = new URLSearchParams(location.search).get('cum'); if (q && D.clusters[q]) S.cl = q; } catch (e) {}

/* ---------- dữ liệu ---------- */
const C = () => D.clusters[S.cl] || {};
const T = () => C().terminals || [];
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const SRCNAME = [[/gemadept/, 'Gemadept'], [/viconship|vsc\.com/, 'Viconship'], [/haiphongport/, 'Cảng Hải Phòng'], [/dinhvuport/, 'Cảng Đình Vũ'], [/saigonnewport|tancang/, 'Tân Cảng Sài Gòn'],
  [/saigonport/, 'Cảng Sài Gòn'], [/vimc/, 'VIMC'], [/vpa\.org/, 'Hiệp hội Cảng biển'], [/vinamarine|vimar|vmrcc|cuchanghai/, 'Cục Hàng hải và Đường thủy'], [/cangvu|portauthority|mpa/, 'Cảng vụ hàng hải'],
  [/moc\.gov|mt\.gov/, 'Bộ Xây dựng'], [/chinhphu|baochinhphu/, 'Báo Chính phủ'], [/vietstock/, 'Vietstock'], [/cafef/, 'CafeF'], [/fpts/, 'FPTS'], [/ssi\.com/, 'SSI'], [/vndirect/, 'VNDirect'],
  [/hsc|mbs|vcbs|kbsec|acbs|bsc|vds|shs|mirae|yuanta|vietcap|vcsc|agriseco|rongviet|vdsc/, 'Báo cáo CTCK'], [/apmterminals/, 'APM Terminals'], [/psa/, 'PSA'], [/ssamarine/, 'SSA Marine'], [/openstreetmap/, 'OpenStreetMap'], [/nso\.gov/, 'Cục Thống kê'], [/nhadautu/, 'Nhà Đầu tư'], [/theinvestor/, 'The Investor'], [/nhandan/, 'Nhân Dân'], [/tienphong/, 'Tiền Phong'], [/tuoitre/, 'Tuổi Trẻ'],
  [/thanhnien/, 'Thanh Niên'], [/vnexpress/, 'VnExpress'], [/vneconomy/, 'VnEconomy'], [/vietnamplus/, 'VietnamPlus'], [/baodautu/, 'Báo Đầu tư'], [/lloydslist/, "Lloyd's List"], [/sggp/, 'SGGP'],
  [/hateco|hhit/, 'Hateco'], [/hict/, 'HICT'], [/sowatco/, 'Sowatco'], [/transimex/, 'Transimex'], [/sotrans/, 'Sotrans'], [/danangport/, 'Cảng Đà Nẵng'], [/quinhonport|quynhonport/, 'Cảng Quy Nhơn'], [/vneconomy/, 'VnEconomy'], [/thuvienphapluat|luatvietnam|chinhphu\.vn/, 'Văn bản pháp luật']];
const srcName = u => { const h = host(u); const m = SRCNAME.find(([r]) => r.test(h)); return m ? m[1] : h.replace(/\.(com|vn|org|net|gov)(\.vn)?$/, ''); };
function srcLine(urls) {
  const seen = new Map(); urls.filter(Boolean).forEach(u => { const n = srcName(u); if (n && !seen.has(n)) seen.set(n, u); });
  const a = [...seen].slice(0, 5).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`);
  return a.length ? `<div class="source-note">Nguồn: ${a.join(' · ')}</div>` : '';
}
const thrRows = () => (C().throughput || []).filter(r => !r.status || r.status === 'actual');  // kế hoạch, ước tính không đưa vào tính toán
// Nhóm bến (terminal_group) có sản lượng công bố gộp (vd. Nam Đình Vũ GĐ1–3): sơ đồ vẫn vẽ từng giai đoạn, chart/bảng gộp thành một đơn vị.
const grpName = g => (C().groups || {})[g] || g;
function units() {
  const gs = new Set(thrRows().map(r => r.id)), out = [], done = new Set();
  T().forEach(t => { const g = t.terminal_group; if (!g || !gs.has(g)) { out.push(t); return; } if (done.has(g)) return; done.add(g);
    const ms = T().filter(x => x.terminal_group === g), op = ms.filter(x => x.status === 'operating');
    const cods = op.map(x => String(x.cod || '')).filter(Boolean).sort();
    out.push({...ms[0], id: g, name: grpName(g), short: grpName(g), group: true, members: ms.map(x => x.id), status: op.length ? 'operating' : ms[0].status,
      cap_teu: op.some(x => fin(x.cap_teu)) ? op.reduce((s2, x) => s2 + (x.cap_teu || 0), 0) : null, cap_ton: op.some(x => fin(x.cap_ton)) ? op.reduce((s2, x) => s2 + (x.cap_ton || 0), 0) : null,
      cod: cods.at(-1) || null, src: ms.flatMap(x => x.src || [])}); });
  return out;
}
const grpThr = t => t.terminal_group && !thrOf(t.id) ? thrOf(t.terminal_group) : null;
const pMonths = (p, t) => { if (t === 'Y') return 12; if (t === 'Q') return 3; if (t === 'H') return 6; if (t === 'M') return 1; const m = String(p).match(/^(\d{1,2})T/); return m ? +m[1] : null; };
const pYear = p => +(String(p).match(/(20\d\d)/) || [])[1] || null;
const pKey = r => r.period + '|' + r.ptype;
// Năm vận hành dự kiến: chỉ nhận khi văn bản nêu một năm rõ ràng; khoảng năm (2026–2036, dồn vốn 2026–2030) không xếp vào năm nào.
const codY = p => /20\d\d\s*[–-]\s*20\d\d/.test(String(p.cod || '')) ? null : pYear(p.cod || '');
function periods() {
  const m = new Map(); thrRows().forEach(r => { if (!fin(r.teu) && !fin(r.ton)) return; const k = pKey(r); const x = m.get(k) || {k, p: r.period, t: r.ptype, n: 0, y: pYear(r.period), mo: pMonths(r.period, r.ptype)}; x.n++; m.set(k, x); });
  return [...m.values()].sort((a, b) => (b.y - a.y) || ((b.mo || 0) - (a.mo || 0)));
}
function defPeriod() {  // kỳ có nhiều cảng công bố nhất; bằng nhau thì ưu tiên kỳ năm, rồi kỳ mới hơn
  const best = periods().slice().sort((a, b) => (b.n - a.n) || ((b.t === 'Y') - (a.t === 'Y')) || (b.y - a.y) || ((b.mo || 0) - (a.mo || 0)))[0]; return best ? best.k : ''; }
const curP = () => periods().find(p => p.k === S.per) || null;
const thrOf = (id, k = S.per) => thrRows().find(r => r.id === id && pKey(r) === k) || null;
const prevKey = k => { const [p, t] = k.split('|'); const y = pYear(p); return y ? p.replace(String(y), String(y - 1)) + '|' + t : ''; };
const yoyOf = (id, k = S.per) => { const r = thrOf(id, k); if (!r) return null; if (fin(r.yoy_pct)) return r.yoy_pct; const p = thrOf(id, prevKey(k)), u = fin(r.teu) ? 'teu' : 'ton';
  return p && fin(p[u]) && fin(r[u]) && p[u] ? (r[u] / p[u] - 1) * 100 : null; };
const isCont = t => (t.cargo || []).includes('container');
const capOf = t => fin(t.cap_teu) ? [t.cap_teu, 'TEU'] : fin(t.cap_ton) ? [t.cap_ton, 'tấn'] : null;
// Hiệu suất = sản lượng / công suất tương ứng kỳ. Bến vào khai thác trong năm của kỳ → không tính (thiếu công suất bình quân kỳ).
function utilOf(t, k = S.per) {
  const r = thrOf(t.id, k), P = periods().find(p => p.k === k); if (!r || !P || !P.mo) return null;
  const u = fin(r.teu) && fin(t.cap_teu) ? [r.teu, t.cap_teu] : fin(r.ton) && fin(t.cap_ton) && !fin(r.teu) ? [r.ton, t.cap_ton] : null; if (!u) return null;
  const cy = pYear(t.cod || ''); if (cy && P.y && cy >= P.y) return null;
  return u[0] / (u[1] * P.mo / 12) * 100;
}
const clusterTotal = (k = S.per) => thrOf('cluster_total', k);
function shareOf(t, k = S.per) { const tot = clusterTotal(k), r = thrOf(t.id, k); if (!tot || !r) return null; const u = fin(tot.teu) && fin(r.teu) ? 'teu' : fin(tot.ton) && fin(r.ton) && !fin(r.teu) ? 'ton' : null; return u && tot[u] ? r[u] / tot[u] * 100 : null; }
const effOf = (o) => fin(o.effective_pct) ? o.effective_pct : (fin(o.direct_pct) || fin(o.indirect_pct)) ? (o.direct_pct || 0) + (o.indirect_pct || 0) : null;
const tickers = () => { const s = new Set(); T().forEach(t => (t.owners || []).forEach(o => o.ticker && s.add(o.ticker.toUpperCase()))); (C().hinterland || []).forEach(h => h.ticker && String(h.ticker).split(/[ ,/·]+/).forEach(x => x && s.add(x.toUpperCase()))); return [...s].sort(); };
const hasTk = (t, tk) => (t.owners || []).some(o => (o.ticker || '').toUpperCase() === tk);
const match = t => (!S.tk || hasTk(t, S.tk)) && (!S.cargo || (t.cargo || []).includes(S.cargo)) && (!S.st || t.status === S.st);
const termName = id => (T().find(t => t.id === id) || {}).name || id;
const fmtV = (v, u) => !fin(v) ? '' : u === 'TEU' ? (v >= 1e6 ? nf(v / 1e6, 2) + ' triệu TEU' : nf(v / 1e3, 0) + ' nghìn TEU') : (v >= 1e6 ? nf(v / 1e6, 1) + ' triệu tấn' : nf(v / 1e3, 0) + ' nghìn tấn');
const sg = v => (v > 0 ? '+' : '') + nf(v, 1) + '%';

/* ---------- khung ---------- */
const H = {};
function setup() {
  ['cg-60', 'cg-61', 'cg-62', 'cg-63', 'cg-64', 'cg-65', 'cg-66'].forEach(b => H[b] = $(`[data-block-id="${b}"]`));
  const m = H['cg-60'];
  m.innerHTML = `<div class="pc-top"><div class="pc-cl" role="tablist" aria-label="Cụm cảng">${ORDER.filter(k => D.clusters[k]).map(k => `<button type="button" role="tab" data-cl="${k}">${CL_NAME[k]}</button>`).join('')}</div>
    <div class="pc-filters"><label>Doanh nghiệp<select data-f="tk"></select></label><label>Loại hàng<select data-f="cargo"><option value="">Tất cả</option>${Object.entries(CARGO).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
    <label>Kỳ dữ liệu<select data-f="per"></select></label><label>Trạng thái<select data-f="st"><option value="">Tất cả</option>${Object.entries(ST).filter(([k]) => k !== 'closed').map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div></div>
    <div class="pc-kpis"></div>
    <div class="pc-modes" role="tablist" aria-label="Chế độ hiển thị">${MODES.map(([k, v]) => `<button type="button" data-mode="${k}">${v}</button>`).join('')}<span class="pc-sp"></span><span class="pc-zoom"><button type="button" data-z="1" title="Phóng to">+</button><button type="button" data-z="-1" title="Thu nhỏ">−</button><button type="button" data-z="0" title="Về khung ban đầu">Khung gốc</button></span></div>
    <div class="pc-sub"></div>
    <div class="pc-main"><div class="pc-map"><svg class="pc-svg" xmlns="${NS}" role="img"></svg><div class="pc-legend"></div></div><aside class="pc-side"></aside></div>
    <div class="pc-src"></div>`;
  m.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cl) { S.cl = b.dataset.cl; S.sel = null; S.tk = ''; S.per = ''; S.vb = null; draw(); }
    else if (b.dataset.mode) { S.mode = b.dataset.mode; drawMap(); syncBtns(); }
    else if (b.dataset.z !== undefined) zoom(+b.dataset.z);
    else if (b.dataset.layer) { S.layers.has(b.dataset.layer) ? S.layers.delete(b.dataset.layer) : S.layers.add(b.dataset.layer); drawMap(); }
    else if (b.dataset.yoy !== undefined) { S.yoy = b.dataset.yoy === '1'; drawMap(); }
    else if (b.dataset.term) { S.sel = b.dataset.term; drawMap(); side(); }
    else if (b.dataset.back !== undefined) { S.sel = null; drawMap(); side(); }
    else if (b.dataset.hitk) { S.tk = b.dataset.hitk; draw(); }
  });
  m.addEventListener('change', e => { const f = e.target.dataset.f; if (!f) return; S[f] = e.target.value; if (f === 'tk' && S.sel && S.tk && !hasTk(T().find(t => t.id === S.sel) || {}, S.tk)) S.sel = null; draw(); });
  H['cg-66']?.addEventListener('click', e => { const th = e.target.closest('th[data-sort]'); if (th) { const k = th.dataset.sort; S.sort = [k, S.sort[0] === k ? -S.sort[1] : -1]; table(); return; }
    const tr = e.target.closest('tr[data-id]'); if (tr) { S.sel = T().some(t => t.id === tr.dataset.id) ? tr.dataset.id : (T().find(t => t.terminal_group === tr.dataset.id) || {}).id; drawMap(); side(); H['cg-60'].scrollIntoView({behavior: 'auto', block: 'start'}); } });
  panZoom($('.pc-svg', m)); RO?.observe($('.pc-map', m));
}
function syncBtns() {
  const m = H['cg-60'];
  $$('[data-cl]', m).forEach(b => { b.classList.toggle('on', b.dataset.cl === S.cl); b.setAttribute('aria-selected', b.dataset.cl === S.cl); });
  $$('[data-mode]', m).forEach(b => { b.classList.toggle('on', b.dataset.mode === S.mode); b.setAttribute('aria-selected', b.dataset.mode === S.mode); });
}
function draw() {
  if (!S.per || !periods().some(p => p.k === S.per)) S.per = defPeriod();
  const m = H['cg-60'];
  const tk = $('[data-f="tk"]', m); tk.innerHTML = `<option value="">Tất cả</option>` + tickers().map(t => `<option value="${t}">${t}</option>`).join(''); tk.value = S.tk;
  const pe = $('[data-f="per"]', m); const ps = periods(); pe.innerHTML = ps.map(p => `<option value="${esc(p.k)}">${esc(p.p)}</option>`).join(''); pe.value = S.per; pe.closest('label').hidden = !ps.length;
  $('[data-f="cargo"]', m).value = S.cargo; $('[data-f="st"]', m).value = S.st;
  syncBtns(); kpis(); drawMap(); side(); charts(); table();
  try { const u = new URL(location.href); u.searchParams.set('cum', S.cl); history.replaceState(history.state, '', u); } catch (e) {}
}

/* ---------- KPI cụm (tối đa 5, chỉ khi đủ dữ liệu, phạm vi rõ) ---------- */
function kpis() {
  const out = [], P = curP(), tot = P && clusterTotal();
  if (tot && fin(tot.teu)) { out.push([`Container qua cụm · ${tot.period}`, fmtV(tot.teu, 'TEU'), (C().kpi_scope || '')]);
    const y = yoyOf('cluster_total'); if (fin(y)) out.push(['So cùng kỳ', sg(y), tot.period]); }
  else if (tot && fin(tot.ton)) { out.push([`Hàng qua cụm · ${tot.period}`, fmtV(tot.ton, 'tấn'), (C().kpi_scope || '')]); const y = yoyOf('cluster_total'); if (fin(y)) out.push(['So cùng kỳ', sg(y), tot.period]); }
  const op = T().filter(t => t.status === 'operating' && isCont(t) && t.commercial !== false), capT = op.reduce((s, t) => s + (fin(t.cap_teu) ? t.cap_teu : 0), 0);
  if (capT) out.push(['Công suất container đang khai thác', fmtV(capT, 'TEU') + '/năm', `${op.filter(t => fin(t.cap_teu)).length}/${op.length} bến có công bố`]);
  if (tot && fin(tot.teu) && capT && op.every(t => fin(t.cap_teu)) && P.mo) out.push(['Hiệu suất khai thác cụm', nf(tot.teu / (capT * P.mo / 12) * 100, 0) + '%', 'sản lượng cụm / công suất thiết kế']);
  const pj = (C().projects || []).filter(p => p.status !== 'operating' && fin(p.add_teu)), add = pj.reduce((s, p) => s + p.add_teu, 0);
  if (add) out.push(['Công suất container mới dự kiến', fmtV(add, 'TEU') + '/năm', `${pj.length} dự án chưa khai thác`]);
  $('.pc-kpis', H['cg-60']).innerHTML = out.slice(0, 5).map(([l, v, s]) => `<div class="pc-kpi"><span>${esc(l)}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('');
}

/* ---------- sơ đồ ---------- */
const L = () => C().layout || {};
let svgEl;
function vbBase() { return (L().vb || [0, 0, 1000, 600]).slice(); }
function setVB() { const v = S.vb || vbBase(); svgEl.setAttribute('viewBox', v.map(x => +x.toFixed(1)).join(' ')); }
function zoom(d, cx, cy) {
  if (!d) { S.vb = null; setVB(); return; }
  const v = (S.vb || vbBase()).slice(), b = vbBase(), f = d > 0 ? 0.8 : 1.25, nw = Math.min(b[2] * 1.2, Math.max(b[2] / 6, v[2] * f)), nh = nw * v[3] / v[2];
  cx = cx ?? v[0] + v[2] / 2; cy = cy ?? v[1] + v[3] / 2;
  S.vb = [cx - (cx - v[0]) * nw / v[2], cy - (cy - v[1]) * nh / v[3], nw, nh]; setVB();
}
function panZoom(svg) {
  svgEl = svg; let drag = null;
  const pt = e => { const r = svg.getBoundingClientRect(), v = S.vb || vbBase(); return [v[0] + (e.clientX - r.left) / r.width * v[2], v[1] + (e.clientY - r.top) / r.height * v[3]]; };
  svg.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const [x, y] = pt(e); zoom(e.deltaY < 0 ? 1 : -1, x, y); }, {passive: false});
  svg.addEventListener('pointerdown', e => { if (e.target.closest('.pc-t,.pc-h')) return; drag = {x: e.clientX, y: e.clientY, v: (S.vb || vbBase()).slice(), moved: false}; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => { if (!drag) return; const r = svg.getBoundingClientRect(), dx = (e.clientX - drag.x) / r.width * drag.v[2], dy = (e.clientY - drag.y) / r.height * drag.v[3];
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true; S.vb = [drag.v[0] - dx, drag.v[1] - dy, drag.v[2], drag.v[3]]; setVB(); });
  const end = () => { drag = null; }; svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('click', e => { const g = e.target.closest('.pc-t'); if (g) { S.sel = g.dataset.id; drawMap(); side(); } });
  svg.addEventListener('keydown', e => { const g = e.target.closest?.('.pc-t'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.sel = g.dataset.id; drawMap(); side(); $(`.pc-t[data-id="${S.sel}"]`, svg)?.focus(); } });
  let tip; svg.addEventListener('pointerover', e => { const g = e.target.closest('.pc-t,.pc-h'); if (!g) return; tip = tip || Object.assign(document.createElement('div'), {className: 'pc-tip'}); document.body.append(tip);
    tip.innerHTML = g.dataset.tip || ''; tip.hidden = !g.dataset.tip; });
  svg.addEventListener('pointermove', e => { if (tip && !tip.hidden) { tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; } });
  svg.addEventListener('pointerout', e => { if (tip && !e.relatedTarget?.closest?.('.pc-t,.pc-h')) tip.hidden = true; });
}
const pts = a => a.map(p => p.join(',')).join(' ');
function pathD(p) { if (p.length < 3) return 'M' + p.map(x => x.join(' ')).join('L');  // đường cong mềm qua các điểm (Catmull-Rom → Bézier)
  let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`; } return d; }
function ownSegs(t) {
  // Màu theo sở hữu TRỰC TIẾP; sở hữu gián tiếp qua mã khác (MVN → PHP → cảng) không tô thêm để khỏi cộng trùng chuỗi sở hữu (vẫn hiện khi rê chuột).
  const anyD = (t.owners || []).some(o => fin(o.direct_pct));
  const os = (t.owners || []).map(o => ({k: OWN_OF(o), v: anyD ? o.direct_pct : effOf(o), o})).filter(x => x.k !== 'OTH' && fin(x.v) && x.v > 0);
  const m = new Map(); os.forEach(x => m.set(x.k, Math.max(m.get(x.k) || 0, x.v)));  // cùng nhóm (MVN→SGP) lấy tỷ lệ lớn nhất, không cộng chuỗi sở hữu
  let segs = [...m].map(([k, v]) => [k, Math.min(100, v)]); const sum = segs.reduce((s, x) => s + x[1], 0);
  if (sum > 100) segs = segs.map(([k, v]) => [k, v / sum * 100]);
  if (!segs.length) { const k = (t.owners || []).map(OWN_OF).find(k => k !== 'OTH') || 'OTH'; return [[k, 100]]; }
  if (sum < 100) segs.push(['OTH', 100 - Math.min(100, sum)]);
  return segs;
}
function fillOf(t) {
  if (S.mode === 'util') { const u = utilOf(t); return fin(u) ? UTIL.find(x => u < x[0])[1] : '#E6E9EF'; }
  if (S.mode === 'thr') { const r = thrOf(t.id); if (!r) return '#E6E9EF'; if (S.yoy) { const y = yoyOf(t.id); return !fin(y) ? '#E6E9EF' : y >= 0 ? (y > 15 ? '#1A7A50' : '#59B88A') : (y < -15 ? '#B3303F' : '#E58B95'); } return '#2938A8'; }
  if (S.mode === 'ves') { const d = t.berth_depth_m; return !fin(d) ? '#E6E9EF' : d >= 14 ? '#1D2678' : d >= 11 ? '#2F6FD6' : d >= 8 ? '#7FB0EA' : '#C9DDF5'; }
  if (S.mode === 'exp') return t.status === 'operating' ? '#59C5C8' : '#2938A8';
  if (S.mode === 'cap' || S.mode === 'hint') return t.status === 'operating' ? '#5A6478' : '#8D96A8';
  return null;
}
function tipOf(t) {
  const own = (t.owners || []).map(o => `${esc(o.ticker || o.name)}${fin(effOf(o)) ? ' ' + nf(effOf(o), 1) + '%' : ''}`).join(' · ');
  const c = capOf(t), g0 = grpThr(t), r = thrOf(t.id) || g0, u = utilOf(t), y = g0 ? yoyOf(t.terminal_group) : yoyOf(t.id);
  const lines = [`<b>${esc(t.name)}</b>`, `${ST[t.status] || ''}${(t.cargo || []).length ? ' · ' + t.cargo.map(x => CARGO[x]).join(', ') : ''}`];
  if (own) lines.push('Sở hữu: ' + own); if (c) lines.push('Công suất: ' + fmtV(c[0], c[1]) + '/năm');
  if (r) lines.push(`Sản lượng ${esc(r.period)}${g0 ? ' (' + esc(grpName(t.terminal_group)) + ')' : ''}: ${fmtV(fin(r.teu) ? r.teu : r.ton, fin(r.teu) ? 'TEU' : 'tấn')}${fin(y) ? ' (' + sg(y) + ')' : ''}`);
  if (fin(u)) lines.push('Hiệu suất: ' + nf(u, 0) + '%'); if (fin(t.berth_depth_m)) lines.push('Độ sâu trước bến: ' + nf(t.berth_depth_m, 1) + ' m');
  if (fin(t.max_dwt)) lines.push('Tàu tối đa: ' + nf(t.max_dwt) + ' DWT' + (fin(t.max_teu) ? ' · ' + nf(t.max_teu) + ' TEU' : ''));
  return lines.join('<br>');
}
function drawMap() {
  const svg = svgEl, Y = L(), terms = T(), tl = Y.terms || {}, maxCap = Math.max(1, ...terms.map(t => Math.max(t.cap_teu || 0, ...(C().projects || []).filter(p => p.terminal_id === t.id).map(p => (t.cap_teu || 0) + (p.add_teu || 0)))));
  const maxThr = Math.max(1, ...terms.map(t => { const r = thrOf(t.id); return r && fin(r.teu) ? r.teu : 0; }));
  setVB(); svg.setAttribute('aria-label', 'Sơ đồ cụm cảng ' + CL_NAME[S.cl]);
  let s = `<defs><pattern id="pc-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#2938A8" stroke-width="2.4"/></pattern>
    <marker id="pc-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#B07D00"/></marker></defs>`;
  s += `<rect class="pc-land" x="${Y.vb?.[0] ?? 0}" y="${Y.vb?.[1] ?? 0}" width="${Y.vb?.[2] ?? 1000}" height="${Y.vb?.[3] ?? 600}"/>`;
  (Y.panels || []).forEach(p => { s += `<rect class="pc-panel" x="${p.r[0]}" y="${p.r[1]}" width="${p.r[2]}" height="${p.r[3]}" rx="10"/><text class="pc-ptitle" x="${p.r[0] + 12}" y="${p.r[1] + 22}">${esc(p.t)}</text>`; });
  (Y.sea || []).forEach(p => { s += `<polygon class="pc-sea" points="${pts(p.pts || p)}"/>`; if (p.label) s += `<text class="pc-sealbl" x="${p.label[0]}" y="${p.label[1]}">${esc(p.label[2])}</text>`; });
  (Y.zones || []).forEach(z => { const lp = z.lp || [z.r[0] + 10, z.r[1] + 16]; s += `<rect class="pc-zone" x="${z.r[0]}" y="${z.r[1]}" width="${z.r[2]}" height="${z.r[3]}" rx="12"/><text class="pc-zlbl" x="${lp[0]}" y="${lp[1]}"${lp[2] ? ` text-anchor="${lp[2]}"` : ''}>${esc(z.t)}</text>`; });
  const hint = S.mode === 'hint', hl = C().hinterland || [], hp = Y.hint || {};
  // Hậu phương: vùng KCN vẽ dưới sông
  if (hint) hl.filter(h => h.type === 'kcn' && hp[h.id] && S.layers.has('kcn')).forEach(h => { const nm = (Y.short || {})[h.id] || h.short || h.name, [x, y, w0 = 92, hh = 26] = hp[h.id], w = Math.max(w0, nm.length * 6.4 + 14);
    s += `<g class="pc-h" data-tip="${esc(`<b>${h.name}</b><br>${HT.kcn}${h.operator ? ' · ' + h.operator : ''}${h.note ? '<br>' + h.note : ''}`)}"><rect class="pc-kcn" x="${x - w / 2}" y="${y - hh / 2}" width="${w}" height="${hh}" rx="6"/><text class="pc-hl" x="${x}" y="${y + 4}">${esc(nm)}</text></g>`; });
  (Y.rivers || []).forEach(r => { const d = pathD(r.pts); s += `<path class="pc-riv ${r.kind || ''}" d="${d}" stroke-width="${r.w || 12}"/>`; });
  (Y.rivers || []).forEach((r, i) => { if (r.noLabel) return; const id = `pc-rp-${S.cl}-${i}`; s += `<path id="${id}" d="${pathD(r.lp || r.pts)}" fill="none" stroke="none"/><text class="pc-rlbl"><textPath href="#${id}" startOffset="${(r.at ?? 0.5) * 100}%" text-anchor="middle">${esc(r.name)}${fin(r.depth) ? ' · −' + nf(r.depth, 1) + ' m' : ''}</textPath></text>`; });
  if (hint) {
    (Y.roads || []).filter(r => S.layers.has(r.type || 'highway')).forEach(r => { s += `<path class="pc-road ${r.type || ''}" d="${pathD(r.pts)}"/>${r.lbl ? `<text class="pc-roadlbl" x="${r.lbl[0]}" y="${r.lbl[1]}">${esc(r.name)}</text>` : ''}`; });
    (Y.links || []).filter(l => S.layers.has(l.type || 'barge')).forEach(l => { const a = l.pts; s += `<path class="pc-barge" d="${pathD(a)}" ${l.dir === 'both' ? 'marker-start="url(#pc-arr)" ' : ''}${l.dir ? 'marker-end="url(#pc-arr)"' : ''}/>${l.lbl ? `<text class="pc-bl" x="${l.lbl[0]}" y="${l.lbl[1]}">${esc(l.name)}</text>` : ''}`; });
    hl.filter(h => h.type !== 'kcn' && hp[h.id] && S.layers.has(h.type)).forEach(h => { const [x, y, side = 'r'] = hp[h.id], dim = S.tk && !(String(h.ticker || '').toUpperCase().split(/[ ,/·]+/).includes(S.tk));
      const shape = h.type === 'icd' ? `<path class="pc-icd" d="M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z"/>` : h.type === 'cold' ? `<circle class="pc-cold" cx="${x}" cy="${y}" r="6"/>` : h.type === 'airport' ? `<circle class="pc-air" cx="${x}" cy="${y}" r="6"/>` : h.type === 'source' ? `<circle class="pc-src0" cx="${x}" cy="${y}" r="7"/>` : `<rect class="pc-wh ${h.type}" x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2"/>`;
      const tx = side === 'l' ? x - 10 : x + 10;
      s += `<g class="pc-h${dim ? ' dim' : ''}" data-tip="${esc(`<b>${h.name}</b><br>${HT[h.type] || ''}${h.operator ? ' · ' + h.operator : ''}${h.ticker ? ' · ' + h.ticker : ''}${h.note ? '<br>' + h.note : ''}`)}">${shape}<text class="pc-hl2" x="${tx}" y="${y + 4}" text-anchor="${side === 'l' ? 'end' : 'start'}">${esc((Y.short || {})[h.id] || h.short || h.name)}</text></g>`; });
  }
  // Bến cảng
  const BW = 48, BH = 16, placed = [];
  // Nhãn không chồng nhau: thử dời nhãn xa khối thêm từng nấc 13 đơn vị cho tới khi không đè nhãn đã đặt.
  const place = (cx, y0, w, h, dir) => { for (let k = 0; k < 5; k++) { const y = y0 + dir * 13 * k, b = [cx - w / 2, y - h, cx + w / 2, y + 2];
    if (!placed.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { placed.push(b); return y; } } placed.push([cx - w / 2, y0 - h, cx + w / 2, y0 + 2]); return y0; };
  // ICD, kho (zone icd/wh): ký hiệu nhỏ trong hậu phương, không phải cầu bến
  terms.filter(t => (t.zone === 'icd' || t.zone === 'wh') && tl[t.id]).forEach(t => { const [x, y, side = 'r'] = tl[t.id], k = ownSegs(t)[0][0], col = S.mode === 'own' ? OWN[k][0] : (fillOf(t) || '#8A6A3A');
    const dim = !match(t), sel = S.sel === t.id, nm = (Y.short || {})[t.id] || t.short || t.name, tx = side === 'l' ? x - 10 : x + 10;
    const shp = t.zone === 'icd' ? `<path class="pc-blk st-${t.status}" d="M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z" fill="${t.status === 'operating' || t.status === 'relocating' ? col : '#fff'}"/>` : `<rect class="pc-blk st-${t.status}" x="${x - 6.5}" y="${y - 6.5}" width="13" height="13" rx="2" fill="${t.status === 'operating' ? col : '#fff'}"/>`;
    s += `<g class="pc-t pc-icdt${dim ? ' dim' : ''}${sel ? ' sel' : ''}" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.name)}" data-tip="${esc(tipOf(t))}">${shp}<text class="pc-hl2" x="${tx}" y="${y + 4}" text-anchor="${side === 'l' ? 'end' : 'start'}">${esc(nm)}</text></g>`; });
  terms.forEach(t => { const a = tl[t.id]; if (!a || t.zone === 'icd' || t.zone === 'wh') return; const [ax, ay, side = 'n', ldx = 0, ldy = 0, gap = 14] = a;
    const off = {n: [0, -gap - BH / 2], s: [0, gap + BH / 2], e: [gap + BW / 2, 0], w: [-gap - BW / 2, 0]}[side] || [0, 0];
    const cx = ax + off[0], cy = ay + off[1], x = cx - BW / 2, y = cy - BH / 2;
    const dim = !match(t), sel = S.sel === t.id, f = fillOf(t), st = t.status || 'operating';
    let g = `<line class="pc-pier" x1="${ax}" y1="${ay}" x2="${cx}" y2="${cy}"/>`;
    const cls = `pc-blk st-${st}${t.commercial === false ? ' captive' : ''}`;
    if (st === 'construction' && S.mode !== 'util' && S.mode !== 'thr') g += `<rect class="${cls}" x="${x}" y="${y}" width="${BW}" height="${BH}" rx="2" fill="url(#pc-hatch)"/>`;
    else if (f || st !== 'operating') g += `<rect class="${cls}" x="${x}" y="${y}" width="${BW}" height="${BH}" rx="2" fill="${st === 'operating' || st === 'relocating' ? (f || '#9AA3B2') : '#fff'}"/>`;
    else { let ox = x; ownSegs(t).forEach(([k, v]) => { const w = BW * v / 100; g += `<rect x="${ox.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${BH}" fill="${OWN[k][0]}"/>`; ox += w; }); g += `<rect class="${cls}" x="${x}" y="${y}" width="${BW}" height="${BH}" rx="2" fill="none"/>`; }
    if (S.mode === 'own' && st !== 'operating' && st !== 'construction') { const k = ownSegs(t)[0][0]; g = g.replace(`fill="#fff"/>`, `fill="#fff" stroke="${OWN[k][0]}"/>`); }
    // dưới khối: thanh công suất / nhãn số
    let sub = '';
    if (S.mode === 'cap') { const ex = (C().projects || []).filter(p => p.terminal_id === t.id && p.status !== 'operating' && fin(p.add_teu)), on = st === 'operating' && fin(t.cap_teu) ? t.cap_teu : 0;
      // Bến chưa khai thác: công suất của chính bến đã là công suất dự án (không cộng thêm dòng dự án cùng bến).
      const own = st !== 'operating' ? (fin(t.cap_teu) ? t.cap_teu : ex.reduce((s, p) => s + p.add_teu, 0)) : 0;
      const con = st === 'operating' ? ex.filter(p => p.status === 'construction').reduce((s, p) => s + p.add_teu, 0) : st === 'construction' ? own : 0;
      const fut = st === 'operating' ? ex.filter(p => p.status !== 'construction').reduce((s, p) => s + p.add_teu, 0) : st !== 'construction' ? own : 0;
      if (on + con + fut) { const sc = BW / maxCap, by = side === 'n' ? y - 6 : y + BH + 2; let bx = x;
        [[on, '#1D2678', ''], [con, 'url(#pc-hatch)', ''], [fut, '#fff', ' stroke="#2938A8" stroke-dasharray="2 1.5"']].forEach(([v, c, ex2]) => { if (v) { g += `<rect x="${bx.toFixed(1)}" y="${by}" width="${Math.max(1.5, v * sc).toFixed(1)}" height="4" fill="${c}"${ex2}/>`; bx += v * sc; } });
        sub = fmtV(on + con + fut, 'TEU'); }
      else if (fin(t.cap_ton)) sub = fmtV(t.cap_ton, 'tấn'); }
    if (S.mode === 'thr') { const r = thrOf(t.id); if (r) { if (S.yoy) { const yv = yoyOf(t.id); if (fin(yv)) sub = sg(yv); } else { sub = fmtV(fin(r.teu) ? r.teu : r.ton, fin(r.teu) ? 'TEU' : 'tấn'); if (fin(r.teu)) { const w = Math.max(2, BW * r.teu / maxThr); g += `<rect x="${x}" y="${side === 'n' ? y - 6 : y + BH + 2}" width="${w.toFixed(1)}" height="4" fill="#59C5C8"/>`; } } } }
    if (S.mode === 'util') { const u = utilOf(t); if (fin(u)) sub = nf(u, 0) + '%'; }
    if (S.mode === 'ves') { const a2 = []; if (fin(t.berth_depth_m)) a2.push('−' + nf(t.berth_depth_m, 1) + ' m'); if (fin(t.max_dwt)) a2.push(nf(t.max_dwt / 1000, 0) + 'k DWT'); else if (fin(t.max_teu)) a2.push(nf(t.max_teu) + ' TEU'); sub = a2.join(' · '); }
    if (S.mode === 'exp') { const ex = (C().projects || []).filter(p => p.terminal_id === t.id && p.status !== 'operating'); const c0 = ex.map(p => p.cod).filter(Boolean)[0] || (st !== 'operating' ? t.cod : ''); sub = c0 ? 'Dự kiến ' + c0 : ''; }
    const ly = side === 'n' ? y - (sub ? 18 : 6) - 3 - (S.mode === 'cap' || S.mode === 'thr' ? 4 : 0) : side === 'e' || side === 'w' ? y + BH + 11 + (S.mode === 'cap' || S.mode === 'thr' ? 5 : 0) : y + BH + (S.mode === 'cap' || S.mode === 'thr' ? 16 : 12), lx = cx + ldx;
    const nm = (Y.short || {})[t.id] || t.short || t.name;
    const tw = Math.max(nm.length * 7.2, sub ? sub.length * 6 : 0) + 6, th = sub ? 25 : 13, y1 = place(lx, ly + ldy + (sub ? 11 : 0), tw, th, side === 'n' ? -1 : 1) - (sub ? 11 : 0);
    if (Math.abs(y1 - ly - ldy) > 1) g += `<line class="pc-lead" x1="${cx}" y1="${side === 'n' ? y : y + BH}" x2="${lx}" y2="${side === 'n' ? y1 + (sub ? 13 : 3) : y1 - 10}"/>`;
    g += `<text class="pc-tl" x="${lx}" y="${y1}" text-anchor="middle">${esc(nm)}</text>`;
    if (sub) g += `<text class="pc-ts" x="${lx}" y="${y1 + 11}" text-anchor="middle">${esc(sub)}</text>`;
    s += `<g class="pc-t${dim ? ' dim' : ''}${sel ? ' sel' : ''}" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.name)}" data-tip="${esc(tipOf(t))}">${g}</g>`; });
  (Y.labels || []).forEach(([x, y, txt, cls = '']) => { s += `<text class="pc-lbl ${cls}" x="${x}" y="${y}">${esc(txt)}</text>`; });
  svg.innerHTML = s;
  // Tỷ lệ khung sơ đồ theo layout
  const vb = vbBase(); svg.style.aspectRatio = `${vb[2]} / ${vb[3]}`;
  sub(); legend(); fitSide();
}
function sub() {
  const m = H['cg-60'], el = $('.pc-sub', m); let h = '';
  if (S.mode === 'hint') { const ty = new Set((C().hinterland || []).filter(x => (L().hint || {})[x.id]).map(x => x.type)); (L().roads || []).forEach(r => ty.add(r.type || 'highway')); (L().links || []).forEach(l => ty.add(l.type || 'barge'));
    h = [...ty].filter(k => HT[k]).map(k => `<button type="button" data-layer="${k}" class="${S.layers.has(k) ? 'on' : ''}">${HT[k]}</button>`).join(''); }
  if (S.mode === 'thr') h = `<button type="button" data-yoy="0" class="${!S.yoy ? 'on' : ''}">Sản lượng</button><button type="button" data-yoy="1" class="${S.yoy ? 'on' : ''}">Tăng trưởng so cùng kỳ</button>`;
  if (S.mode === 'own') { const tks = tickers(); h = tks.map(t => `<button type="button" data-hitk="${S.tk === t ? '' : t}" class="${S.tk === t ? 'on' : ''}">${t}</button>`).join(''); if (h) h = '<span>Làm nổi tài sản của mã:</span>' + h; }
  el.innerHTML = h; el.hidden = !h;
}
function legend() {
  const el = $('.pc-legend', H['cg-60']); let h = '';
  const sw = (c, t, ex = '') => `<span><i style="background:${c}${ex}"></i>${esc(t)}</span>`;
  if (S.mode === 'own') { const used = new Set(); T().forEach(t => ownSegs(t).forEach(([k]) => used.add(k))); h = Object.keys(OWN).filter(k => used.has(k)).map(k => sw(OWN[k][0], OWN[k][1])).join(''); }
  if (S.mode === 'util') h = UTIL.map(x => sw(x[1], x[2])).join('') + sw('#E6E9EF', 'Không tính được');
  if (S.mode === 'ves') h = sw('#1D2678', 'Trước bến ≥ 14 m') + sw('#2F6FD6', '11–14 m') + sw('#7FB0EA', '8–11 m') + sw('#C9DDF5', 'Dưới 8 m');
  if (S.mode === 'cap') h = '<span>Thanh công suất:</span>' + sw('#1D2678', 'đang khai thác') + `<span><i class="hatch"></i>đang xây dựng</span>` + `<span><i class="dash"></i>tương lai</span><span>· Khối bến:</span>`;
  if (S.mode === 'thr') h = S.yoy ? sw('#1A7A50', 'Trên +15%') + sw('#59B88A', '0 đến +15%') + sw('#E58B95', '0 đến −15%') + sw('#B3303F', 'Dưới −15%') : sw('#59C5C8', 'Sản lượng container (độ dài thanh)');
  h += `<span><i class="solid"></i>Đang khai thác</span><span><i class="hatch"></i>Đang xây dựng</span><span><i class="dash"></i>Đã phê duyệt</span><span><i class="dot"></i>Quy hoạch, đề xuất</span>`;
  if (T().some(t => t.commercial === false)) h += `<span><i class="cap"></i>Cảng chuyên dụng nội bộ</span>`;
  el.innerHTML = h;
  const urls = []; (C().channels || []).forEach(c => urls.push(c.src)); T().forEach(t => (t.src || []).forEach(x => urls.push(x.url)));
  $('.pc-src', H['cg-60']).innerHTML = srcLine(urls);
}

// Khung bên phải không cao hơn sơ đồ (cuộn bên trong); màn hẹp xếp dưới sơ đồ.
function fitSide() { const m = $('.pc-map', H['cg-60']), sd = $('.pc-side', H['cg-60']); if (!m || !sd) return; sd.style.height = '';
  requestAnimationFrame(() => { sd.style.height = innerWidth > 900 && m.offsetHeight > 200 ? m.offsetHeight + 'px' : ''; }); }
const RO = window.ResizeObserver ? new ResizeObserver(() => fitSide()) : null;
/* ---------- khung thông tin bên phải ---------- */
function side() {
  const el = $('.pc-side', H['cg-60']), t = T().find(x => x.id === S.sel);
  if (!t) {  // danh sách cảng theo vùng
    const zs = (L().zones || []).map(z => [z.id, z.t]); const by = new Map(); T().filter(match).forEach(x => { const k = x.zone || ''; if (!by.has(k)) by.set(k, []); by.get(k).push(x); });
    const zn = k => ((zs.find(z => z[0] === k) || [])[1]) || (L().panels || []).find(p => p.id === k)?.t || (L().zone_names || {})[k] || k;
    const ord = [...zs.map(z => z[0]), ...(L().panels || []).map(p => p.id), ...Object.keys(L().zone_names || {})], oi = k => { const i = ord.indexOf(k); return i < 0 ? 99 : i; };
    el.innerHTML = `<div class="pc-sh">Cảng trong cụm · công suất thiết kế/năm · bấm để xem chi tiết</div>` + [...by].sort((p, q) => oi(p[0]) - oi(q[0])).map(([k, a]) => `<div class="pc-zg"><div class="pc-zn">${esc(zn(k))}</div>${a.sort((p, q) => String(p.river || '').replace(/\s*\(.*$/, '').localeCompare(String(q.river || '').replace(/\s*\(.*$/, '')) || (p.upstream_order ?? 99) - (q.upstream_order ?? 99)).map(x => {
      const c = capOf(x); const k0 = ownSegs(x)[0][0];
      return `<button type="button" class="pc-li" data-term="${esc(x.id)}"><i style="background:${OWN[k0][0]}"></i><span>${esc(x.name)}</span><small>${x.status !== 'operating' ? esc(ST[x.status] || '') : c ? esc(fmtV(c[0], c[1])) : ''}</small></button>`; }).join('')}</div>`).join('');
    return;
  }
  const rows = [], add = (l, v) => { if (v !== '' && v != null && v !== false) rows.push(`<tr><th>${esc(l)}</th><td>${v}</td></tr>`); };
  const tk = [...new Set((t.owners || []).map(o => o.ticker).filter(Boolean))];
  add('Mã liên quan', tk.map(x => `<b>${esc(x)}</b>`).join(' · '));
  add('Đơn vị khai thác', esc(t.operator || ''));
  add('Chủ sở hữu', (t.owners || []).map(o => { const d = fin(o.direct_pct) ? 'trực tiếp ' + nf(o.direct_pct, 1) + '%' : '', i = fin(o.indirect_pct) ? 'gián tiếp ' + nf(o.indirect_pct, 1) + '%' : '', e = fin(o.effective_pct) ? 'lợi ích kinh tế ' + nf(o.effective_pct, 1) + '%' : '';
    return `${esc(o.name)}${o.ticker ? ' (' + esc(o.ticker) + ')' : ''}${[d, i, e].filter(Boolean).length ? ': ' + [d, i, e].filter(Boolean).join(', ') : ''}`; }).join('<br>'));
  add('Trạng thái', esc((ST[t.status] || '') + (t.commercial === false ? ' · chuyên dụng nội bộ' : '')));
  add('Loại hàng', esc((t.cargo || []).map(x => CARGO[x]).join(', ')));
  add('Luồng / bờ', esc([t.river, t.bank === 'left' ? 'bờ trái' : t.bank === 'right' ? 'bờ phải' : ''].filter(Boolean).join(' · ')));
  const c = capOf(t); if (c) add('Công suất thiết kế', fmtV(c[0], c[1]) + '/năm');
  const g0 = grpThr(t), r = thrOf(t.id) || g0; if (r) add(`Sản lượng ${esc(r.period)}${g0 ? ' · ' + esc(grpName(t.terminal_group)) : ''}`, fmtV(fin(r.teu) ? r.teu : r.ton, fin(r.teu) ? 'TEU' : 'tấn') + (r.status && r.status !== 'actual' ? ` <small>(${r.status === 'estimate' ? 'ước tính' : r.status === 'guidance' ? 'kế hoạch' : esc(r.status)})</small>` : ''));
  const y = yoyOf(g0 ? t.terminal_group : t.id); if (fin(y)) add('So cùng kỳ', sg(y));
  const sh = g0 ? shareOf({id: t.terminal_group}) : shareOf(t); if (fin(sh)) add('Thị phần trong cụm', nf(sh, 1) + '%');
  const u = utilOf(t); if (fin(u)) add('Hiệu suất khai thác', nf(u, 0) + '%');
  if (fin(t.berths)) add('Số bến', nf(t.berths)); if (fin(t.berth_length_m)) add('Chiều dài cầu bến', nf(t.berth_length_m) + ' m'); if (fin(t.area_ha)) add('Diện tích', nf(t.area_ha, 1) + ' ha');
  if (fin(t.channel_depth_m)) add('Độ sâu luồng', '−' + nf(t.channel_depth_m, 1) + ' m'); if (fin(t.berth_depth_m)) add('Độ sâu trước bến', '−' + nf(t.berth_depth_m, 1) + ' m');
  if (fin(t.draft_m)) add('Mớn nước tàu cho phép', nf(t.draft_m, 1) + ' m');
  const ves = [fin(t.max_dwt) ? nf(t.max_dwt) + ' DWT' : '', fin(t.max_teu) ? nf(t.max_teu) + ' TEU' : '', fin(t.max_loa_m) ? 'dài ' + nf(t.max_loa_m) + ' m' : ''].filter(Boolean).join(' · '); add('Tàu tối đa', esc(ves));
  if (t.mother_vessel != null) add('Tiếp nhận tàu mẹ', t.mother_vessel ? 'Có' : 'Không'); add('Tuyến khai thác', esc(t.routes || '')); if (fin(t.services)) add('Số tuyến dịch vụ', nf(t.services) + ' tuyến/tuần');
  add('Vận hành từ', esc(t.cod || ''));
  const pj = (C().projects || []).filter(p => p.terminal_id === t.id && p.status !== 'operating');
  add('Kế hoạch mở rộng', pj.map(p => `${esc(p.name)}${fin(p.add_teu) ? ': +' + fmtV(p.add_teu, 'TEU') : fin(p.add_ton) ? ': +' + fmtV(p.add_ton, 'tấn') : ''}${p.cod ? ', dự kiến ' + esc(p.cod) : ''}${p.capex ? ', ' + esc(p.capex) : ''}`).join('<br>'));
  add('Ghi chú', esc(t.note || ''));
  const src = [...(t.src || [])]; if (r?.src) src.push({url: r.src, what: 'sản lượng ' + r.period, date: r.date});
  const sl = src.filter(x => x.url).slice(0, 6).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(srcName(x.url))}</a>${x.date ? ' <small>' + esc(x.date) + '</small>' : ''}`).join(' · ');
  el.innerHTML = `<button type="button" class="pc-back" data-back>‹ Danh sách cảng</button><h4>${esc(t.name)}</h4>${t.alias?.length ? `<div class="pc-alias">${esc(t.alias.join(' · '))}</div>` : ''}<table class="pc-info" data-no-fold>${rows.join('')}</table>${sl ? `<div class="pc-isrc">Nguồn: ${sl}</div>` : ''}`;
}

/* ---------- biểu đồ cạnh tranh ---------- */
function card(b, title, sub, body, urls) {
  const h = H[b]; if (!h) return; const panel = h.closest('.pp-panel');
  if (!body) { h.hidden = true; h.innerHTML = ''; if (panel) panel.hidden = ![...panel.querySelectorAll('[data-block-id]')].some(x => !x.hidden); return; }
  h.hidden = false; if (panel) panel.hidden = false;
  h.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${esc(sub)}</div>` : ''}<div class="pc-chart" id="pc-${b}"></div>${srcLine(urls)}`;
  const host2 = $('#pc-' + b, h); if (typeof body === 'string') host2.innerHTML = body; else if (window.ChartTypes) ChartTypes.mount(host2, {...body, key: 'pc-' + b + '-' + S.cl}, () => { host2.innerHTML = ChartTypes.render(body, body.native); });
}
const CN = () => CL_NAME[S.cl];
function charts() {
  const P = curP(), tot = clusterTotal(), terms = T().filter(match);
  // 1. Thị phần theo cảng (cùng kỳ, cùng đơn vị với tổng cụm)
  if (tot && (fin(tot.teu) || fin(tot.ton))) {
    const u = fin(tot.teu) ? 'teu' : 'ton', rs = units().map(t => [t, thrOf(t.id)]).filter(([, r]) => r && fin(r[u])).sort((a, b) => b[1][u] - a[1][u]);
    const sum = rs.reduce((s, x) => s + x[1][u], 0), rest = tot[u] - sum;
    if (rs.length && sum <= tot[u] * 1.02) { const cats = rs.map(([t]) => t.short || t.name), vals = rs.map(([, r]) => r[u] / tot[u] * 100); if (rest > tot[u] * 0.005) { cats.push('Cảng khác trong cụm'); vals.push(rest / tot[u] * 100); }
      card('cg-61', `Thị phần sản lượng ${u === 'teu' ? 'container' : 'hàng hóa'} theo cảng · ${CN()} · ${tot.period}`, `% tổng ${u === 'teu' ? 'TEU' : 'tấn'} qua cụm`,
        {native: 'hbar', categories: cats, series: [{name: 'Thị phần', color: '#2938A8', values: vals}], unit: '%', digits: 1, labels: true, aria: 'Thị phần theo cảng'}, [tot.src, ...rs.map(([, r]) => r.src)]); }
    else card('cg-61');
  } else card('cg-61');
  // 2. Công suất vs sản lượng
  { const rs = units().filter(match).filter(t => isCont(t) && t.status === 'operating' && fin(t.cap_teu)).map(t => [t, thrOf(t.id)]).filter(([, r]) => r && fin(r.teu));
    if (rs.length && P) { const k = P.mo / 12; rs.sort((a, b) => b[0].cap_teu - a[0].cap_teu);
      card('cg-62', `Công suất thiết kế và sản lượng container · ${CN()} · ${P.p}`, P.mo < 12 ? `công suất quy theo ${P.mo} tháng của kỳ` : 'TEU',
        {native: 'hbar', categories: rs.map(([t]) => t.short || t.name), series: [{name: 'Công suất thiết kế' + (P.mo < 12 ? ' (theo kỳ)' : ''), color: '#C9D2E3', values: rs.map(([t]) => t.cap_teu * k / 1e3)}, {name: 'Sản lượng', color: '#2938A8', values: rs.map(([, r]) => r.teu / 1e3)}], unit: 'nghìn TEU', digits: 0, aria: 'Công suất và sản lượng'},
        [...rs.flatMap(([t, r]) => [r.src, (t.src || [])[0]?.url])]); } else card('cg-62'); }
  // 3. Dịch chuyển thị phần theo vùng qua các năm (chỉ năm có tổng cụm)
  { const ys = [...new Set(thrRows().filter(r => r.id === 'cluster_total' && r.ptype === 'Y' && fin(r.teu)).map(r => r.period))].sort();
    const zones = (L().zones || []).filter(z => T().some(t => t.zone === z.id && isCont(t)));
    if (ys.length >= 2 && zones.length >= 2) {
      // Chỉ tính vùng-năm khi MỌI cảng container đang khai thác trong vùng đều có sản lượng năm đó; thiếu một cảng thì để trống, không vẽ cơ cấu sai.
      const val = (z, y) => { const us = units().filter(t => t.zone === z.id && isCont(t) && t.commercial !== false && (t.status === 'operating' || t.status === 'relocating') && !(pYear(t.cod || '') > +y));
        if (!us.length || us.some(t => !(thrOf(t.id, y + '|Y') && fin(thrOf(t.id, y + '|Y').teu)))) return null; return us.reduce((s2, t) => s2 + thrOf(t.id, y + '|Y').teu, 0); };
      const tots = ys.map(y => thrOf('cluster_total', y + '|Y').teu), cols = ['#1D2678', '#59C5C8', '#861C52', '#B07D00', '#2E9E5B'];
      const ser = zones.map((z, i) => ({name: z.t, color: cols[i % 5], values: ys.map((y, j) => { const v = val(z, y); return v == null ? null : v / tots[j] * 100; })}));
      const okY = ys.filter((y, j) => ser.every(x => x.values[j] != null));  // năm đủ mọi vùng
      if (okY.length >= 2) { ser.forEach(x => { x.values = ys.map((y, j) => okY.includes(y) ? x.values[j] : null); });
        card('cg-63', `Cơ cấu sản lượng container theo vùng cảng · ${CN()}`, '% tổng TEU qua cụm mỗi năm', {native: 'stack', stackable: true, categories: okY, series: ser.map(x => ({...x, values: okY.map(y => x.values[ys.indexOf(y)])})), unit: '%', digits: 1, aria: 'Cơ cấu theo vùng'},
          thrRows().filter(r => r.ptype === 'Y').map(r => r.src)); } else card('cg-63');
    } else card('cg-63'); }
  // 4. Công suất mới theo năm + giả định nhu cầu
  { const pj = (C().projects || []).filter(p => p.status !== 'operating' && fin(p.add_teu) && codY(p)); const op = T().filter(t => t.status === 'operating' && isCont(t) && fin(t.cap_teu)).reduce((s, t) => s + t.cap_teu, 0);
    if (pj.length) { const ty0 = thrRows().filter(r => r.id === 'cluster_total' && r.ptype === 'Y' && fin(r.teu)).map(r => pYear(r.period)), y0 = ty0.length ? Math.max(...ty0) : new Date().getFullYear(), ys = []; const yMax = Math.max(...pj.map(p => codY(p))); for (let y = Math.min(y0, ...pj.map(p => codY(p))); y <= yMax; y++) ys.push(y);
      const ser = pj.map((p, i) => ({name: p.name.replace(/\s*\(.*$/, ''), color: ['#2938A8', '#59C5C8', '#861C52', '#B07D00', '#2E9E5B', '#7B4FB8', '#E8892B', '#3BB8D6'][i % 8], values: ys.map(y => codY(p) === y ? p.add_teu / 1e6 : null)}));
      const ty = thrRows().filter(r => r.id === 'cluster_total' && r.ptype === 'Y' && fin(r.teu)).sort((a, b) => pYear(a.period) - pYear(b.period));
      let extra = '', model = {native: 'bar', stackable: true, categories: ys.map(String), series: ser, unit: 'triệu TEU/năm', digits: 2, aria: 'Công suất mới theo năm'};
      if (ty.length >= 2 && op) { const a = ty[0], b = ty.at(-1), n = pYear(b.period) - pYear(a.period); const cagr = n > 0 ? (Math.pow(b.teu / a.teu, 1 / n) - 1) * 100 : null;
        const g = fin(S.g?.[S.cl]) ? S.g[S.cl] : fin(cagr) ? Math.round(cagr * 10) / 10 : 8;
        extra = `<div class="pc-assume"><label>Giả định tăng trưởng nhu cầu <input type="number" step="0.5" min="-10" max="30" value="${g}" data-g> %/năm</label><span>Tăng trưởng bình quân ${esc(a.period)}–${esc(b.period)}: ${fin(cagr) ? sg(cagr) : ''}/năm (thực tế) · đường nhu cầu là giả định phân tích, không phải dự báo</span></div>`;
        let cum = op; const capLine = ys.map(y => { cum += pj.filter(p => codY(p) === y).reduce((s, p) => s + p.add_teu, 0); return cum / 1e6; });
        const dem = ys.map(y => y < pYear(b.period) ? null : b.teu * Math.pow(1 + g / 100, y - pYear(b.period)) / 1e6);
        model.series = [...ser, {name: 'Công suất lũy kế (hiện hữu + mới)', color: '#303540', kind: 'line', values: capLine}, {name: `Nhu cầu giả định (+${nf(g, 1)}%/năm)`, color: '#C8393F', kind: 'line', values: dem}];
        model.unit = 'triệu TEU'; }
      card('cg-64', `Công suất container mới dự kiến theo năm vận hành · ${CN()}`, 'công suất tăng thêm theo năm vận hành dự kiến' + (extra ? '; đường: công suất lũy kế và nhu cầu giả định' : ''), model, pj.map(p => p.src));
      if (extra) { const h = H['cg-64']; h.querySelector('.chart-sub').insertAdjacentHTML('afterend', extra); h.querySelector('[data-g]').addEventListener('change', e => { S.g = {...(S.g || {}), [S.cl]: +e.target.value}; charts(); }); }
    } else card('cg-64'); }
  // 5. Lợi ích kinh tế của mã niêm yết
  { const P2 = curP(), acc = new Map();
    units().forEach(t => (t.owners || []).forEach(o => { const tk = (o.ticker || '').toUpperCase(), e = effOf(o); if (!tk || !fin(e)) return; const a = acc.get(tk) || {cap: 0, thr: 0, n: 0};
      if (t.status === 'operating' && fin(t.cap_teu)) a.cap += t.cap_teu * e / 100; const r = thrOf(t.id); if (r && fin(r.teu)) a.thr += r.teu * e / 100; a.n++; acc.set(tk, a); }));
    const rs = [...acc].filter(([, a]) => a.cap || a.thr).sort((a, b) => b[1].cap - a[1].cap);
    if (rs.length) card('cg-65', `Công suất và sản lượng quy theo tỷ lệ sở hữu kinh tế · ${CN()}`, 'container, nghìn TEU · chỉ tiêu tham chiếu tài sản, không phải doanh thu hợp nhất',
      {native: 'hbar', categories: rs.map(([k]) => k), series: [{name: 'Công suất quy đổi', color: '#C9D2E3', values: rs.map(([, a]) => a.cap ? a.cap / 1e3 : null)}, {name: 'Sản lượng quy đổi' + (P2 ? ' ' + P2.p : ''), color: '#1D2678', values: rs.map(([, a]) => a.thr ? a.thr / 1e3 : null)}], unit: 'nghìn TEU', digits: 0, aria: 'Lợi ích kinh tế'},
      T().flatMap(t => (t.owners || []).map(o => o.src)));
    else card('cg-65'); }
}

/* ---------- bảng so sánh ---------- */
function table() {
  const h = H['cg-66']; if (!h) return;
  const rs = units().filter(match).map(t => { const c = capOf(t), r = thrOf(t.id); return {t, cap: c ? c[0] : null, cu: c ? c[1] : '', thr: r ? (fin(r.teu) ? r.teu : r.ton) : null, tu: r ? (fin(r.teu) ? 'TEU' : 'tấn') : '', yoy: yoyOf(t.id), share: shareOf(t), util: utilOf(t), depth: t.berth_depth_m, dwt: t.max_dwt}; });
  if (!rs.length) { card('cg-66'); return; }
  const [k, d] = S.sort, ug = r => (k === 'cap' ? r.cu : k === 'thr' ? r.tu : 'TEU') === 'TEU' ? 0 : 1;  // TEU và tấn không so chung: nhóm TEU trước
  rs.sort((a, b) => { if (fin(a[k]) && fin(b[k]) && ug(a) !== ug(b)) return ug(a) - ug(b); const x = a[k], y = b[k]; if (!fin(x) && !fin(y)) return (a.t.upstream_order || 0) - (b.t.upstream_order || 0); if (!fin(x)) return 1; if (!fin(y)) return -1; return (x - y) * d; });
  const cols = [['name', 'Cảng'], ['own', 'Sở hữu'], ['st', 'Trạng thái'], ['cap', 'Công suất/năm'], ['thr', 'Sản lượng ' + (curP()?.p || '')], ['yoy', 'So cùng kỳ'], ['share', 'Thị phần'], ['util', 'Hiệu suất'], ['depth', 'Trước bến (m)'], ['dwt', 'Tàu tối đa (DWT)']]
    .filter(([c]) => !['cap', 'thr', 'yoy', 'share', 'util', 'depth', 'dwt'].includes(c) || rs.some(r => fin(r[c])));
  const cell = (r, c) => c === 'name' ? `<b>${esc(r.t.name)}</b>` : c === 'own' ? esc([...new Set((r.t.owners || []).map(o => o.ticker || (o.name || '').replace(/\s*\(.*?\)/g, '').replace(/^(Tổng công ty|Công ty TNHH|CTCP|Tập đoàn)\s+/i, '').slice(0, 22)))].slice(0, 3).join(' · ')) : c === 'st' ? esc(ST[r.t.status] || '') :
    c === 'cap' ? fmtV(r.cap, r.cu) : c === 'thr' ? fmtV(r.thr, r.tu) : c === 'yoy' ? (fin(r.yoy) ? sg(r.yoy) : '') : c === 'share' || c === 'util' ? (fin(r[c]) ? nf(r[c], c === 'util' ? 0 : 1) + '%' : '') : c === 'depth' ? (fin(r.depth) ? nf(r.depth, 1) : '') : fin(r.dwt) ? nf(r.dwt) : '';
  const sortable = new Set(['cap', 'thr', 'yoy', 'share', 'util', 'depth', 'dwt']);
  const body = `<div class="tablewrap"><table class="pc-cmp" data-no-fold><thead><tr>${cols.map(([c, l]) => `<th${sortable.has(c) ? ` data-sort="${c}" class="sortable${S.sort[0] === c ? (S.sort[1] < 0 ? ' desc' : ' asc') : ''}"` : ''}>${esc(l)}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr data-id="${esc(r.t.id)}"${S.sel === r.t.id ? ' class="sel"' : ''}>${cols.map(([c]) => `<td>${cell(r, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  card('cg-66', `So sánh các cảng · ${CN()}`, 'bấm tiêu đề cột để sắp xếp · bấm dòng để xem trên sơ đồ · lọc theo doanh nghiệp, loại hàng, trạng thái ở thanh trên sơ đồ', body, T().map(t => (t.src || [])[0]?.url));
}

function boot() { if (boot.done) return; boot.done = true; setup(); draw(); }
if (window.SectorBoot) SectorBoot.add(1650, boot); else document.addEventListener('DOMContentLoaded', boot);
window.addEventListener('port:frame', () => { if (!boot.done) boot(); });
})();
