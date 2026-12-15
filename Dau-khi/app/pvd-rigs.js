/* Dầu khí › Thượng nguồn VN › 2.3 "Giàn khoan của PVD có được thuê kín không?" — PVD Rig Contract & Utilization Tracker (04/12/2026).
   Dữ liệu: data/pvd-rigs.js (scripts/build_pvd_rigs.py ← data/pvd-rigs/*.json). Bốn thẻ dựng bằng mount(host), oil-frame.js gọi:
     01 Gantt lịch hợp đồng (HTML, zoom Năm/Quý/Tháng, đường Hôm nay, bộ lọc, sắp xếp theo tên hoặc hạn hợp đồng)
     02 Tỷ lệ công suất đã có hợp đồng (Chart.js cột chồng theo quý; số ngày giàn / số giàn bình quân / tỷ lệ)
     03 Giá thuê giàn khoan (thị trường PSI số hóa, giá từng hợp đồng jack-up Westwood, PVD theo CTCK)
     04 Hiệu suất sử dụng giàn khoan (đường thị trường: Westwood RigLogix jack-up toàn cầu, data/offshore-rigs.js; PVD điểm theo kỳ, không nối)
     05 Số giàn hoạt động hằng tuần, jack-up và floating (Westwood)   06 Giàn theo trạng thái committed / available / cold-stacked (Westwood)
   Không có dữ liệu thì để trống; mỗi thanh có nguồn, trang, ngày công bố; quyền chọn và kỳ vọng không tính vào hợp đồng chắc chắn. */
(() => {
'use strict';
if (window.PvdRigs) return;
const P = window.PVD_RIGS;
window.PvdRigs = {mount: () => null};
if (!P) return;
const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '—' : v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const DAY = 86400000, utc = s => Date.parse(s + 'T00:00:00Z');
const AX0 = utc(P.meta.axis[0]), AX1 = utc(P.meta.axis[1]) + DAY, NDAYS = (AX1 - AX0) / DAY;
const RIG = new Map(P.rigs.map(r => [r.rig_id, r]));
const SRC = P.sources;
// Thị trường giàn khoan quốc tế (data/offshore-rigs.js ← scripts/offshore_rigs/). Điểm: [ngày cuối tháng dữ liệu, giá trị, cờ ('N' cần rà soát, 'D' định nghĩa chưa rõ), DERIVED].
const W = window.OFFSHORE_RIGS;
const wMon = (metric, rt) => { const o = {}; (W?.series.find(s => s.metric === metric && s.rig_type === rt)?.points || []).forEach(([d, v, f]) => { o[d.slice(0, 7)] = {v, f}; }); return o; };
const WW_URL = W?.sources?.westwood_monthly || 'https://www.westwoodenergy.com/news/infographics/offshore-energy-data-dashboard';
const WW_SRC = `<a href="${WW_URL}" target="_blank" rel="noopener">Westwood RigLogix · Offshore Energy Data Dashboard</a>`;
// màu theo quy ước: tím đậm = đã ký; teal = gia hạn đã xác nhận; vàng muted = bảo dưỡng, nâng cấp, tái khởi động, di chuyển; tím nhạt viền đứt = quyền chọn, kỳ vọng; xám = chưa có thông tin; đỏ muted = không có việc đã xác nhận
const ST = {
  firm: {t: 'Hợp đồng đã ký hoặc xác nhận', c: 'firm'}, firm_extension: {t: 'Gia hạn đã xác nhận', c: 'ext'}, maintenance: {t: 'Bảo dưỡng, nâng cấp, tái khởi động, di chuyển', c: 'mnt'},
  option: {t: 'Quyền chọn gia hạn', c: 'opt'}, expected: {t: 'Kỳ vọng, công việc tiềm năng', c: 'opt'}, unconfirmed_conflict: {t: 'Chưa xác minh (nguồn mâu thuẫn)', c: 'opt cf'}, idle_confirmed: {t: 'Không có việc (đã xác nhận)', c: 'idl'},
};
const PRIO = {firm: 5, firm_extension: 5, maintenance: 4, idle_confirmed: 3, option: 2, expected: 2, unconfirmed_conflict: 1};
const OWN = {owned: 'Sở hữu', owned_jv: 'Sở hữu qua liên doanh', hired: 'Thuê ngoài'};
const TYPE = {'jack-up': 'Giàn tự nâng', TAD: 'Giàn TAD (tiếp trợ)', 'hydraulic-workover-unit': 'Giàn sửa giếng thủy lực'};
const TYPE_SHORT = {'jack-up': 'Jack-up', TAD: 'TAD', 'hydraulic-workover-unit': 'HWU'};
const GROUPS = [
  ['owned_ju', 'Giàn sở hữu · giàn tự nâng', ['PVD-I', 'PVD-II', 'PVD-III', 'PVD-VI', 'PVD-VIII', 'PVD-IX', 'PVD-X']],
  ['owned_tad', 'Giàn sở hữu · giàn TAD', ['PVD-V']],
  ['owned_other', 'Giàn sửa giếng thủy lực (không phải giàn khoan; chưa có thông tin hợp đồng)', ['PVD-HWU1']],
  ['hired_psi', 'Giàn thuê ngoài · lịch PSI Q3/2026 (PSI không ghi tên giàn, tính vào tỷ lệ công suất)', ['PARTNER-1', 'PARTNER-2', 'PARTNER-3']],
  ['hired_named', 'Giàn thuê ngoài đã gắn tên · lịch VNDirect 15/06/2026 06/2026 (kỳ cũ hơn, độ chính xác theo quý, không tính vào tỷ lệ công suất)', ['BORR-THOR', 'GUNNLOD', 'HAKURYU-14', 'IDUN', 'SHELF-ENTERPRISE']],
];
const custKey = c => c.customer ? c.customer.replace(/\s*\(.*\)\s*$/, '').trim() : 'Chưa rõ';
const fmtDate = (s, prec) => { if (!s) return null; const [y, m, d] = s.split('-'); if (prec === 'year') return y; if (prec === 'quarter') return `Q${Math.ceil(+m / 3)}/${y}`; if (prec === 'month') return `${m}/${y}`; return `${d}/${m}/${y}`; };
const range = (a, b, prec) => { const x = fmtDate(a, prec), y = fmtDate(b, prec); return x === y ? x : `${x} – ${y}`; };
const srcLine = c => { const s = SRC[c.source_id]; return `${s.name}${c.source_page ? ', trang ' + c.source_page : ''} · công bố ${fmtDate(c.publication_date, 'day')}`; };

function style() {
  if ($('#pg-style')) return; const st = el('style'); st.id = 'pg-style';
  st.textContent = `
.pg-tools{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 8px;font:600 12px Inter,system-ui,sans-serif;color:#46526e}
.pg-seg{display:inline-flex;border:1px solid #d5daea;border-radius:8px;overflow:hidden;background:#fff}
.pg-seg button,.pg-btn{appearance:none;border:0;background:transparent;font:600 12px/1 Inter,system-ui,sans-serif;color:#46526e;padding:7px 11px;cursor:pointer;white-space:nowrap}
.pg-seg button+button{border-left:1px solid #e3e7f2}.pg-seg button:hover,.pg-btn:hover{background:#eef1fb}.pg-seg button.on{background:#2E2A7A;color:#fff}
.pg-btn{border:1px solid #d5daea;border-radius:8px;background:#fff}.pg-btn[aria-pressed=true]{background:#eef1fb;border-color:#2E2A7A;color:#2E2A7A}
.pg-tools select{font:600 12px Inter,system-ui,sans-serif;color:#46526e;border:1px solid #d5daea;border-radius:8px;background:#fff;padding:6px 8px;max-width:170px}
.pg-sp{margin-left:auto;display:inline-flex;gap:6px}
.pg-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 8px;font:600 11.5px Inter,system-ui,sans-serif;color:#46526e}
.pg-leg span{display:inline-flex;align-items:center;gap:6px}.pg-leg i{display:inline-block;width:22px;height:11px;border-radius:3px;border:1px solid transparent}
.c-firm{background:#2E2A7A;color:#fff}.c-ext{background:#1B9A98;color:#fff}.c-mnt{background:#C9A64A;color:#3b3110}.c-opt{background:#ECE8FA;color:#2E2A7A;border:1.5px dashed #8576D0}
.c-opt.cf{background:#F6F1E4;border-color:#B8A06A;color:#5b4a1d}.c-idl{background:#C98A8A;color:#fff}.c-nil{background:#E6E8EF;color:#6b7691}
.pg-leg i.c-opt,.pg-leg i.c-nil{border-width:1px}
.pg-scroll{position:relative;overflow:auto;max-height:600px;border:1px solid #e3e7f2;border-radius:10px;background:#fff}
.pg-grid{position:relative;font:12px Inter,system-ui,sans-serif;color:#2d3652}
.pg-hrow{position:sticky;top:0;z-index:5;display:flex;background:#f6f7fb}
.pg-hrow.q{top:23px}.pg-hrow.m{top:46px}
.pg-corner{position:sticky;left:0;z-index:6;flex:0 0 var(--lw);width:var(--lw);background:#f6f7fb;border-right:1px solid #dfe3ee;padding:5px 10px;font-weight:700;color:#46526e;box-sizing:border-box}
.pg-hc{flex:0 0 auto;box-sizing:border-box;border-left:1px solid #dfe3ee;padding:4px 6px;font-weight:700;white-space:nowrap;overflow:hidden;color:#46526e;height:23px}
.pg-hc.y{background:#eceef6;color:#1c2340}.pg-hc.cur{background:#fff4d6}
.pg-sec{display:flex;background:#f1f3f9;border-top:1px solid #e3e7f2;position:relative}
.pg-sec b{position:sticky;left:0;z-index:3;padding:6px 10px;font-size:11.5px;color:#1c2340;white-space:normal;max-width:var(--vw)}
.pg-row{display:flex;height:36px;border-top:1px solid #edf0f7;position:relative;transition:opacity .22s,max-height .22s;max-height:36px;overflow:hidden}
.pg-row.off{opacity:0;max-height:0;border-top-width:0;pointer-events:none}
.pg-name{position:sticky;left:0;z-index:4;flex:0 0 var(--lw);width:var(--lw);box-sizing:border-box;background:#fff;border-right:1px solid #dfe3ee;padding:4px 10px;display:flex;flex-direction:column;justify-content:center;line-height:1.2}
.pg-name b{font-size:12.5px;color:#1c2340}.pg-name span{font-size:10.5px;color:#6b7691;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg-track{position:relative;flex:0 0 auto;background:#EEF0F5;background-image:repeating-linear-gradient(135deg,rgba(150,158,180,.13) 0 6px,transparent 6px 12px)}
.pg-row:hover .pg-name{background:#eef1fb}.pg-row:hover .pg-track::after{content:'';position:absolute;inset:0;background:rgba(46,42,122,.06);pointer-events:none}
.pg-bar{position:absolute;top:5px;height:26px;border-radius:6px;box-sizing:border-box;padding:0 7px;display:flex;align-items:center;font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:default;transition:opacity .2s;outline:none}
.pg-bar.clip{border-top-left-radius:0;border-bottom-left-radius:0;padding-left:11px}.pg-bar.clip::before{content:'◂';position:absolute;left:2px;opacity:.7}
.pg-bar.dim{opacity:.16}.pg-bar:focus-visible{box-shadow:0 0 0 2px #2938A8}
.pg-today{position:absolute;top:0;bottom:0;width:0;border-left:2px solid #D4423E;z-index:3;pointer-events:none}
.pg-today span{position:absolute;top:2px;left:3px;font:700 10px Inter,sans-serif;color:#fff;background:#D4423E;padding:1px 5px;border-radius:999px;white-space:nowrap}
.pg-tip{position:fixed;z-index:9999;width:310px;max-width:86vw;background:#fff;border:1px solid #d9deea;border-radius:10px;box-shadow:0 6px 22px rgba(20,30,70,.16);padding:10px 12px;font:12px/1.45 Inter,system-ui,sans-serif;color:#2d3652;pointer-events:none}
.pg-tip b{display:block;font-size:13px;color:#1c2340;margin-bottom:4px}.pg-tip dl{margin:0}.pg-tip dt{float:left;clear:left;width:92px;color:#7a8398;font-weight:600;font-size:11px}.pg-tip dd{margin:0 0 3px 98px}
.pg-tip p{margin:6px 0 0;color:#6b7691;font-size:11px}
.pg-tbl{max-height:600px;overflow:auto;border:1px solid #e3e7f2;border-radius:10px}.pg-tbl[hidden],.pg-scroll[hidden],.pg-lg[hidden]{display:none}
.pg-tbl table{width:100%;border-collapse:collapse;font:12px Inter,system-ui,sans-serif;color:#2d3652}.pg-tbl th{position:sticky;top:0;background:#f1f3f9;text-align:left;padding:7px 9px;white-space:nowrap}
.pg-tbl td{padding:6px 9px;border-top:1px solid #edf0f7;vertical-align:top}
.pg-note{font:11.5px/1.5 Inter,system-ui,sans-serif;color:#6b7691;margin:6px 0 0}
.pg-cc{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:2px 0 8px}
.pg-lg{display:flex;gap:8px 14px;flex-wrap:wrap;margin:6px 0 0;font:600 12px Inter,system-ui,sans-serif;color:#46526e}
.pg-lg button{appearance:none;border:1px solid #d5daea;background:#fff;border-radius:999px;padding:5px 10px;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.pg-lg button i{width:14px;height:3px;border-radius:2px;display:inline-block}.pg-lg button.off{opacity:.4;text-decoration:line-through}
.pg-card-full{position:relative}`;
  document.head.append(st);
}
const seg = (opts, cur, on) => { const g = el('div', 'pg-seg'); g.setAttribute('role', 'group');
  opts.forEach(([v, t, tip]) => { const b = el('button', v === cur ? 'on' : '', t); b.type = 'button'; b.dataset.v = v; if (tip) b.title = tip; b.setAttribute('aria-pressed', String(v === cur));
    b.addEventListener('click', () => { if (b.classList.contains('on')) return; g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); on(v); }); g.append(b); });
  return g; };
const setSeg = (g, v) => g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x.dataset.v === v); x.setAttribute('aria-pressed', String(x.dataset.v === v)); });
const mkCard = (id, title, wide) => { const c = el('div', 'card ' + (wide ? 'of-wide' : '')); c.id = id; c.dataset.ofAdded = id; c.innerHTML = `<div class="chart-title">${title}</div>`; return c; };
const tip = el('div', 'pg-tip'); tip.hidden = true;
const showTip = (ev, html) => { if (!tip.isConnected) document.body.append(tip); tip.innerHTML = html; tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 16;
  if (x + w > innerWidth - 8) x = ev.clientX - w - 12; if (y + h > innerHeight - 8) y = Math.max(8, ev.clientY - h - 12); tip.style.left = Math.max(6, x) + 'px'; tip.style.top = y + 'px'; };
const hideTip = () => { tip.hidden = true; };

/* ---------- 01 Gantt ---------- */
function gantt(card) {
  const S = {zoom: 'year', sort: 'name', country: '', cust: '', type: '', status: '', table: false};
  const LW = 196;
  const tools = el('div', 'pg-tools'), legend = el('div', 'pg-leg');
  const body = el('div', 'pg-scroll'), tbl = el('div', 'pg-tbl'); tbl.hidden = true;
  const sel = (key, label, opts) => { const s = el('select'); s.setAttribute('aria-label', label); s.innerHTML = `<option value="">${label}: tất cả</option>` + opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); s.addEventListener('change', () => { S[key] = s.value; apply(); }); return s; };
  const contracts = P.contracts;
  const countries = [...new Set(contracts.map(c => c.country).filter(Boolean))].sort(), custs = [...new Set(contracts.map(custKey))].sort((a, b) => a.localeCompare(b, 'vi'));
  const zoomSeg = seg([['year', 'Năm'], ['quarter', 'Quý'], ['month', 'Tháng']], S.zoom, v => { S.zoom = v; render(); });
  const sortSeg = seg([['name', 'Theo tên giàn'], ['expiry', 'Theo hạn hợp đồng', 'Hạn của hợp đồng chắc chắn cuối cùng']], S.sort, v => { S.sort = v; render(); });
  const bToday = el('button', 'pg-btn', 'Hôm nay'), bReset = el('button', 'pg-btn', 'Đặt lại zoom'), bFull = el('button', 'pg-btn', 'Toàn màn hình'), bTbl = el('button', 'pg-btn fs-hide-tool', 'Bảng');
  [bToday, bReset, bFull, bTbl].forEach(b => b.type = 'button'); bTbl.setAttribute('aria-pressed', 'false');
  const sp = el('span', 'pg-sp'); sp.append(bToday, bReset, bFull, bTbl);
  const fC = sel('country', 'Quốc gia', countries.map(x => [x, x])), fK = sel('cust', 'Khách hàng', custs.map(x => [x, x])),
    fT = sel('type', 'Loại giàn', [['jack-up', 'Giàn tự nâng'], ['TAD', 'Giàn TAD'], ['hydraulic-workover-unit', 'Giàn sửa giếng']]),
    fS = sel('status', 'Trạng thái', Object.entries(ST).filter(([k]) => k !== 'idle_confirmed' || contracts.some(c => c.contract_status === k)).map(([k, v]) => [k, v.t]));
  tools.append(zoomSeg, sortSeg, fC, fK, fT, fS, sp);
  legend.innerHTML = [['c-firm', 'Hợp đồng đã ký hoặc xác nhận'], ['c-ext', 'Gia hạn đã xác nhận'], ['c-mnt', 'Bảo dưỡng, nâng cấp, tái khởi động, di chuyển'], ['c-opt', 'Quyền chọn gia hạn, kỳ vọng'], ['c-nil', 'Chưa có thông tin hợp đồng'], ['c-idl', 'Không có việc đã xác nhận']]
    .map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('');
  card.append(tools, legend, body, tbl, el('div', 'pg-note', 'Lịch do CTCK tổng hợp từ công bố của PVD, chưa phải dữ liệu hợp đồng chính thức; xám là chưa có thông tin.'));
  const lastEnd = P.last_firm_end;
  const rigsInGroup = (gid) => { const ids = GROUPS.find(g => g[0] === gid)[2].slice(); if (S.sort === 'expiry') ids.sort((a, b) => (lastEnd[a] || '9999') < (lastEnd[b] || '9999') ? -1 : 1); return ids; };
  let ppd = 1, trackW = 0;
  const x = ms => (ms - AX0) / DAY * ppd;
  function size() { const avail = Math.max(300, (body.clientWidth || card.clientWidth || 900) - LW - 4); ppd = S.zoom === 'year' ? avail / NDAYS : S.zoom === 'quarter' ? 118 / 91.3 : 74 / 30.4; trackW = Math.round(NDAYS * ppd); }
  const matches = c => (!S.country || c.country === S.country) && (!S.cust || custKey(c) === S.cust) && (!S.status || c.contract_status === S.status || (S.status === 'firm' && c.contract_status === 'firm_extension'));
  function render() {
    size(); body.innerHTML = '';
    const grid = el('div', 'pg-grid'); grid.style.cssText = `--lw:${LW}px;--vw:${Math.max(280, (body.clientWidth || 900) - 20)}px;width:${LW + trackW}px`;
    const hy = el('div', 'pg-hrow'), hq = el('div', 'pg-hrow q'), hm = S.zoom === 'month' ? el('div', 'pg-hrow m') : null;
    hy.append(Object.assign(el('div', 'pg-corner', 'Giàn khoan'), {})); hq.append(el('div', 'pg-corner', 'Quý')); if (hm) hm.append(el('div', 'pg-corner', 'Tháng'));
    const y0 = new Date(AX0).getUTCFullYear(), y1 = new Date(AX1 - DAY).getUTCFullYear(), now = new Date(), cy = now.getUTCFullYear(), cm = now.getUTCMonth();
    for (let y = y0; y <= y1; y++) { const a = Date.UTC(y, 0, 1), b = Date.UTC(y + 1, 0, 1), w = (b - a) / DAY * ppd; hy.append(Object.assign(el('div', 'pg-hc y' + (y === cy ? ' cur' : ''), y), {style: `width:${w}px`}));
      for (let q = 0; q < 4; q++) { const qa = Date.UTC(y, q * 3, 1), qb = Date.UTC(y, q * 3 + 3, 1); hq.append(Object.assign(el('div', 'pg-hc', `Q${q + 1}${S.zoom === 'year' ? '' : '/' + y}`), {style: `width:${(qb - qa) / DAY * ppd}px`}));
        if (hm) for (let m = q * 3; m < q * 3 + 3; m++) { const ma = Date.UTC(y, m, 1), mb = Date.UTC(y, m + 1, 1); hm.append(Object.assign(el('div', 'pg-hc' + (y === cy && m === cm ? ' cur' : ''), `T${m + 1}`), {style: `width:${(mb - ma) / DAY * ppd}px`})); } } }
    grid.append(hy, hq); if (hm) grid.append(hm);
    GROUPS.forEach(([gid, glabel]) => { const sec = el('div', 'pg-sec', `<b>${esc(glabel)}</b>`); grid.append(sec);
      rigsInGroup(gid).forEach(rid => { const rig = RIG.get(rid), row = el('div', 'pg-row'); row.dataset.rig = rid;
        row.innerHTML = `<div class="pg-name"><b>${esc(rig.rig_name)}</b><span>${esc(TYPE_SHORT[rig.rig_type] || rig.rig_type)} · ${esc(OWN[rig.ownership_type] || '')}</span></div>`;
        const tr = el('div', 'pg-track'); tr.style.width = trackW + 'px'; row.append(tr);
        contracts.filter(c => c.rig_id === rid).sort((a, b) => PRIO[a.contract_status] - PRIO[b.contract_status]).forEach(c => {
          const s = c.start_date ? utc(c.start_date) : Math.max(AX0, utc('2026-01-01')), e = utc(c.end_date) + DAY, a = Math.max(s, AX0), b = Math.min(e, AX1); if (b <= a) return;
          const bar = el('div', `pg-bar c-${ST[c.contract_status].c}` + (c.left_clipped ? ' clip' : '')); bar.style.left = x(a) + 'px'; bar.style.width = Math.max(3, x(b) - x(a)) + 'px'; bar.tabIndex = 0;
          bar.dataset.cid = c.contract_id; bar.dataset.ok = matches(c) ? '1' : '0';
          const w = x(b) - x(a), cust = custKey(c), lab = (c.customer ? cust : c.drilling_project || ST[c.contract_status].t) + (c.country && c.customer ? ' · ' + c.country : '');
          bar.textContent = w > 70 ? lab : ''; bar.title = ''; tr.append(bar);
          const over = ev => showTip(ev, tipHtml(c)); bar.addEventListener('mousemove', over); bar.addEventListener('mouseleave', hideTip); bar.addEventListener('focus', () => { const r = bar.getBoundingClientRect(); showTip({clientX: r.left + 10, clientY: r.bottom}, tipHtml(c)); }); bar.addEventListener('blur', hideTip);
        });
        if (!contracts.some(c => c.rig_id === rid)) tr.append(Object.assign(el('div', 'pg-note'), {textContent: '', style: 'margin:0'}));
        grid.append(row); }); });
    body.append(grid);
    const tn = Date.now(); if (tn >= AX0 && tn < AX1) { const t = el('div', 'pg-today', `<span>Hôm nay ${new Date(tn).toLocaleDateString('vi-VN')}</span>`); t.style.left = (LW + x(tn)) + 'px'; grid.append(t); }
    apply();
  }
  function apply() {
    const filtering = S.country || S.cust || S.status;
    body.querySelectorAll('.pg-row').forEach(row => { const rid = row.dataset.rig, rig = RIG.get(rid); const own = contracts.filter(c => c.rig_id === rid);
      let show = !S.type || rig.rig_type === S.type; if (show && filtering) show = own.some(matches);
      row.classList.toggle('off', !show); row.querySelectorAll('.pg-bar').forEach(b => b.classList.toggle('dim', !!filtering && b.dataset.ok === '0')); });
    if (S.table) renderTable();
  }
  function tipHtml(c) {
    const rig = RIG.get(c.rig_id), r = [['Giàn', `${rig.rig_name}`], ['Loại giàn', TYPE[rig.rig_type] || rig.rig_type], ['Sở hữu', OWN[rig.ownership_type]], ['Khách hàng', c.customer], ['Quốc gia', c.country], ['Mỏ, chương trình khoan', c.drilling_project]];
    const sd = c.start_date ? fmtDate(c.start_date, c.start_precision || c.date_precision) : 'trước 2026 (ngoài cửa sổ nguồn)', ed = fmtDate(c.end_date, c.date_precision);
    r.push(['Thời gian', `${sd} → ${ed} (độ chính xác: ${{day: 'ngày', month: 'tháng', quarter: 'quý', year: 'năm'}[c.date_precision]})`]);
    if (c.start_min && c.start_max && c.start_min !== c.start_max) r.push(['Bắt đầu trong khoảng', range(c.start_min, c.start_max, 'day')]);
    if (c.end_min && c.end_max && c.end_min !== c.end_max) r.push(['Kết thúc trong khoảng', range(c.end_min, c.end_max, 'day')]);
    if (c.start_date && c.end_date && c.date_precision !== 'year') { const d = Math.round((utc(c.end_date) - utc(c.start_date)) / DAY) + 1; r.push(['Thời hạn', d >= 60 ? `khoảng ${Math.round(d / 30.4)} tháng` : `${d} ngày`]); }
    r.push(['Giá thuê', c.day_rate_usd != null ? nf(c.day_rate_usd) + ' USD/ngày' : null], ['Điều khoản gia hạn', c.extension_option], ['Loại hợp đồng', c.contract_type], ['Trạng thái', ST[c.contract_status].t], ['Nguồn', srcLine(c)]);
    return `<b>${esc(rig.rig_name)}</b><dl>${r.filter(x => x[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${c.note ? `<p>${esc(c.note)}</p>` : ''}`;
  }
  function renderTable() {
    const rows = [];
    GROUPS.forEach(([gid]) => rigsInGroup(gid).forEach(rid => contracts.filter(c => c.rig_id === rid && matches(c) && (!S.type || RIG.get(rid).rig_type === S.type)).forEach(c => rows.push(c))));
    tbl.innerHTML = `<table><thead><tr><th>Giàn</th><th>Khách hàng</th><th>Quốc gia</th><th>Bắt đầu</th><th>Kết thúc</th><th>Trạng thái</th><th>Nguồn, ngày công bố</th></tr></thead><tbody>${rows.map(c => `<tr><td>${esc(RIG.get(c.rig_id).rig_name)}</td><td>${esc(c.customer || '—')}</td><td>${esc(c.country || '—')}</td>
      <td>${esc(c.start_date ? fmtDate(c.start_date, c.start_precision || c.date_precision) : 'trước 2026')}</td><td>${esc(fmtDate(c.end_date, c.date_precision))}</td><td>${esc(ST[c.contract_status].t)}</td><td>${esc(srcLine(c))}</td></tr>`).join('')}</tbody></table>`;
  }
  bToday.addEventListener('click', () => { if (S.zoom === 'year') { S.zoom = 'quarter'; setSeg(zoomSeg, 'quarter'); render(); } const tn = Date.now(); body.scrollTo({left: Math.max(0, x(tn) - (body.clientWidth - LW) / 2), behavior: 'smooth'}); });
  bReset.addEventListener('click', () => { S.zoom = 'year'; setSeg(zoomSeg, 'year'); render(); body.scrollTo({left: 0}); });
  bFull.addEventListener('click', () => { const t = card; if (document.fullscreenElement) document.exitFullscreen(); else t.requestFullscreen?.().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => setTimeout(render, 120));
  bTbl.addEventListener('click', () => { S.table = !S.table; bTbl.setAttribute('aria-pressed', String(S.table)); bTbl.textContent = S.table ? 'Biểu đồ' : 'Bảng'; body.hidden = S.table; tbl.hidden = !S.table; legend.hidden = S.table; if (S.table) renderTable(); else render(); });
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (S.zoom === 'year' && !S.table && body.clientWidth) render(); }, 150); }).observe(body);
  render();
  const src = el('div', 'pw-src'); src.innerHTML = 'Nguồn: PSI cập nhật PVD; Update (VNDirect); BSC Analyst Meeting; PVD giải trình BCTC; Offshore Engineer; PV Drilling';
  card.append(src);
}

/* ---------- 02 Tỷ lệ công suất ---------- */
const COL = {firm: '#2E2A7A', opt: '#D9D3F2', idle: '#C98A8A', maint: '#C9A64A', none: '#C8CCD6'};
const KS = ['firm', 'opt', 'idle', 'maint', 'none'];
// 08/12/2026 (prompt 1.7): coverage = ngày giàn có hợp đồng đã xác nhận ÷ TỔNG ngày giàn trong phạm vi (không trừ bảo dưỡng); theo quý hoặc tháng;
// kỳ đã qua tô nền: đó là lịch theo hợp đồng, không phải utilization thực tế.
function coverageCard(card) {
  const S = {g: 'all', m: 'days', per: 'q'}, ctl = el('div', 'pg-cc');
  const gSeg = seg([['all', 'Tất cả'], ['owned_ju', 'Giàn tự nâng'], ['owned_tad', 'Giàn TAD'], ['hired', 'Thuê ngoài']], S.g, v => { S.g = v; draw(); });
  const pSeg = seg([['q', 'Quý'], ['m', 'Tháng']], S.per, v => { S.per = v; draw(); });
  const mSeg = seg([['days', 'Số ngày giàn'], ['rigs', 'Số giàn quy đổi'], ['pct', 'Tỷ lệ đã ký']], S.m, v => { S.m = v; draw(); });
  ctl.append(pSeg, gSeg, mSeg); const sub = el('div', 'chart-sub'), box = el('div', 'ct-canvas'); box.style.cssText = 'position:relative;height:320px'; box.innerHTML = '<canvas id="pvdCoverage" role="img" aria-label="Tỷ lệ công suất đã có hợp đồng theo quý hoặc tháng"></canvas>';
  const note = el('div', 'pg-note'), lg = el('div', 'pg-leg');
  card.append(sub, ctl, box, lg, note, Object.assign(el('div', 'pw-src'), {innerHTML: 'Nguồn: PSI cập nhật PVD; Update (VNDirect); BSC Analyst Meeting; PVD giải trình BCTC; Offshore Engineer'}));
  const label = q => q.includes('Q') ? `Q${q.slice(5)}/${q.slice(2, 4)}` : `${q.slice(5)}/${q.slice(2, 4)}`;
  const NAMES = {firm: 'Hợp đồng đã ký', opt: 'Quyền chọn, kỳ vọng', idle: 'Không có việc (đã xác nhận)', maint: 'Bảo dưỡng, tái khởi động', none: 'Chưa xác định'};
  const rows = () => (S.per === 'm' && P.coverage_m ? P.coverage_m : P.coverage)[S.g];
  const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: [], datasets: KS.map(k => ({label: NAMES[k], data: [], backgroundColor: COL[k], borderColor: k === 'opt' ? '#8576D0' : COL[k], borderWidth: k === 'opt' ? 1.2 : 0, borderDash: k === 'opt' ? [4, 3] : [], stack: 's', borderRadius: 0, categoryPercentage: .82}))},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}, animation: false, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null && (S.m === 'pct' || i.parsed.y > 0), callbacks: {
      title: items => { const r = rows()[items[0].dataIndex]; return `${label(r.q)} · ${r.days} ngày${r.state === 'past' ? ' · kỳ đã qua (lịch hợp đồng, không phải utilization thực tế)' : r.state === 'current' ? ' · kỳ hiện tại' : ''}`; },
      label: c => { const r = rows()[c.dataIndex]; const k = KS[c.datasetIndex]; if (S.m === 'pct') return c.datasetIndex === 0 ? ` Đã ký: ${nf(r.coverage, 1)}% (khoảng ${nf(r.coverage_low, 1)}–${nf(r.coverage_high, 1)}%)` : null;
        return ` ${NAMES[k]}: ${S.m === 'days' ? nf(r[k]) + ' ngày giàn' : nf(r[k] / r.days, 1) + ' giàn bình quân'}`; },
      footer: items => { const r = rows()[items[0].dataIndex]; return [`Tổng: ${S.m === 'days' ? nf(r.fleet) + ' ngày giàn' : nf(r.fleet / r.days, 1) + ' giàn'} trong phạm vi`, `Tỷ lệ đã ký ${nf(r.coverage, 1)}% tổng ngày giàn (khoảng ${nf(r.coverage_low, 1)}–${nf(r.coverage_high, 1)}%)`, r.coverage_ex_maint != null && r.maint ? `Nếu trừ ngày bảo dưỡng khỏi mẫu số: ${nf(r.coverage_ex_maint, 1)}%` : ''].filter(Boolean); }}}},
      scales: {x: {stacked: true, grid: {display: false}, ticks: {color: '#6B7392', font: {size: 11.5}, maxRotation: 0, autoSkip: true, maxTicksLimit: 20}},
        y: {stacked: true, beginAtZero: true, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: '', color: '#6B7392', font: {size: 12, weight: 600}}}}},
    plugins: [{id: 'pgPast', beforeDatasetsDraw(ch) { const rs = rows(), n = rs.filter(r => r.state === 'past').length; if (!n) return; const {ctx, chartArea: ca, scales: {x}} = ch;
        const step = rs.length > 1 ? x.getPixelForValue(1) - x.getPixelForValue(0) : ca.width, xe = x.getPixelForValue(n - 1) + step / 2;
        ctx.save(); ctx.fillStyle = 'rgba(107,115,146,.08)'; ctx.fillRect(ca.left, ca.top, xe - ca.left, ca.height); ctx.fillStyle = '#6B7392'; ctx.font = '600 10.5px Inter,sans-serif'; ctx.textAlign = 'left';
        if (xe - ca.left > 70) ctx.fillText('đã qua', ca.left + 4, ca.top + 11); ctx.restore(); }},
      {id: 'pgWhisker', afterDatasetsDraw(ch) { if (S.m !== 'pct' || S.per === 'm') return; const {ctx, scales: {y}} = ch, meta = ch.getDatasetMeta(0), rs = rows(); ctx.save(); ctx.strokeStyle = '#1c2340'; ctx.lineWidth = 1.4;
      meta.data.forEach((b, i) => { const r = rs[i]; if (r.coverage == null || r.coverage_high == null || r.coverage_high - r.coverage_low < .2) return; const yl = y.getPixelForValue(r.coverage_low), yh = y.getPixelForValue(r.coverage_high);
        ctx.beginPath(); ctx.moveTo(b.x, yl); ctx.lineTo(b.x, yh); ctx.moveTo(b.x - 5, yl); ctx.lineTo(b.x + 5, yl); ctx.moveTo(b.x - 5, yh); ctx.lineTo(b.x + 5, yh); ctx.stroke(); }); ctx.restore(); }}]});
  function draw() {
    const rs = rows(), ds = chart.data.datasets, y = chart.options.scales.y;
    chart.data.labels = rs.map(r => label(r.q));
    if (S.m === 'pct') { ds[0].data = rs.map(r => r.coverage); ds.slice(1).forEach(d => d.data = rs.map(() => null)); y.stacked = false; chart.options.scales.x.stacked = false; y.max = 100; y.title.text = 'Đã ký / tổng ngày giàn (%)'; y.ticks.callback = v => v + '%'; }
    else { const div = S.m === 'days' ? () => 1 : r => r.days; KS.forEach((k, i) => ds[i].data = rs.map(r => (r[k] || 0) / div(r))); y.stacked = true; chart.options.scales.x.stacked = true; delete y.max; y.title.text = S.m === 'days' ? `Ngày giàn trong ${S.per === 'm' ? 'tháng' : 'quý'}` : 'Số giàn quy đổi bình quân'; y.ticks.callback = v => nf(v, 0); }
    chart.update();
    sub.textContent = S.m === 'pct' ? `coverage = ngày giàn có hợp đồng đã xác nhận ÷ tổng ngày giàn trong phạm vi${S.per === 'q' ? ' · vạch: khoảng theo độ chính xác tháng, quý, năm của nguồn' : ''} · không tính quyền chọn, kỳ vọng`
      : `ngày giàn theo trạng thái trong ${S.per === 'm' ? 'tháng' : 'quý'} · "chưa xác định" là chưa có thông tin, không phải giàn chắc chắn không có việc`;
    const shown = KS.filter(k => k !== 'idle' || rs.some(r => r.idle));
    lg.innerHTML = S.m === 'pct' ? `<span><i style="background:${COL.firm}"></i>Hợp đồng đã ký</span>` : shown.map(k => `<span><i class="${k === 'opt' ? 'c-opt' : ''}" style="${k === 'opt' ? '' : 'background:' + COL[k]}"></i>${NAMES[k]}</span>`).join('');
    note.textContent = 'Nền xám là kỳ đã qua: số ngày theo lịch hợp đồng, không phải utilization thực tế đã phát sinh (xem Hiệu suất ở thẻ bên). Giàn thuê ngoài chỉ trong cửa sổ lịch PSI (đến 12/2027).';
  }
  draw();
}

/* ---------- 03 Giá thuê ---------- */
const MON = (() => { const out = []; for (let y = 2022, m = 10; y < 2027; ) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } if (y === 2027) break; } return out; })();
const lab = m => `${m.slice(5)}/${m.slice(2, 4)}`;
function priceCard(card) {
  const S = {mode: 'abs', off: new Set()}, ctl = el('div', 'pg-cc'), sub = el('div', 'chart-sub'), box = el('div', 'ct-canvas'); box.style.cssText = 'position:relative;height:300px'; box.innerHTML = '<canvas id="pvdPrice" role="img" aria-label="Giá thuê giàn khoan, USD mỗi ngày"></canvas>';
  const lg = el('div', 'pg-lg'), note = el('div', 'pg-note');
  const modeSeg = seg([['abs', 'Giá tuyệt đối'], ['yoy', 'So cùng kỳ (%)']], S.mode, v => { S.mode = v; draw(); }); ctl.append(modeSeg);
  card.append(sub, ctl, box, lg, note, Object.assign(el('div', 'pw-src'), {innerHTML: 'Nguồn: tổng hợp từ báo cáo CTCK (PSI, VNDirect, BSC), S&P Global và ' + WW_SRC}));
  const mk = (id, name, color, o = {}) => ({id, label: name, color, ...o});
  const marketAll = P.market.filter(m => m.frequency === 'monthly'), mval = Object.fromEntries(marketAll.map(m => [m.period, m.day_rate_usd]));
  const ops = k => P.ops.find(o => o.period === k && o.average_day_rate_usd);
  const yr = (y, v) => MON.map(m => m.startsWith(y) ? v : null);
  const sp25 = P.market.find(m => m.period === '2025' && m.day_rate_usd);
  const guide = P.ops.find(o => o.frequency === 'guidance_range');
  const fixM = {}; (W?.fixtures || []).filter(f => f.rig_type === 'JACKUP').forEach(f => { fixM[f.date.slice(0, 7)] = f; });
  const SER = [
    mk('mkt', 'Thị trường (PSI, Bloomberg, đọc từ biểu đồ)', '#6B7692', {abs: MON.map(m => mval[m] ?? null), w: 2.4}),
    mk('sp', 'S&P Global · bình quân 2025', '#9AA3B8', {abs: yr('2025', sp25?.day_rate_usd), w: 2, dash: [2, 4]}),
    mk('fix', 'Westwood · giá hợp đồng jack-up mới ký', '#1B9A98', {abs: MON.map(m => fixM[m]?.usd_day ?? null), pts: true}),
    mk('pvd25', 'PVD · bình quân 2025', '#2E2A7A', {abs: yr('2025', ops('2025')?.average_day_rate_usd), w: 3.2}),
  ];
  // trục giá theo các chuỗi chính; giá hợp đồng vượt trục vẽ ở mép trên kèm số thật
  const YMAX = Math.ceil(Math.max(...SER.filter(s => s.id !== 'fix').flatMap(s => s.abs.filter(v => v != null))) * 1.06 / 5000) * 5000;
  const yoyOf = s => { if (s.id === 'mkt') return MON.map((m, i) => { const a = s.abs[i], b = s.abs[MON.indexOf(`${+m.slice(0, 4) - 1}-${m.slice(5)}`)]; return a != null && b ? (a / b - 1) * 100 : null; });
    return null; };
  const chart = new Chart($('canvas', card), {type: 'line', data: {labels: MON.map(lab), datasets: SER.map(s => ({label: s.label, data: s.abs, borderColor: s.color, backgroundColor: s.color, borderWidth: s.pts ? 1.5 : s.w, borderDash: s.dash || [], showLine: !s.pts, pointStyle: s.pts ? 'triangle' : 'circle', pointRadius: s.pts ? 6 : 0, pointHoverRadius: s.pts ? 8 : 4, tension: 0, spanGaps: false, hidden: false}))},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}, animation: {duration: 250}, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null && SER[i.datasetIndex].label, callbacks: {
      title: items => { const m = MON[items[0].dataIndex]; return `${m.slice(5)}/${m.slice(0, 4)}`; },
      label: c => { const s = SER[c.datasetIndex]; if (s.id === 'fix' && S.mode !== 'yoy') return ` ${s.label}: ${nf(s.abs[c.dataIndex])} USD/ngày`; return S.mode === 'yoy' ? ` ${s.label}: ${(c.parsed.y >= 0 ? '+' : '') + nf(c.parsed.y, 1)}% so cùng kỳ` : ` ${s.label}: ${nf(c.parsed.y)} USD/ngày`; },
      footer: items => { const s = SER[items[0].datasetIndex]; if (s.id === 'fix') { const f = fixM[MON[items[0].dataIndex]]; return f ? [f.contract.replace(/^dayrate — /, ''), 'Tháng ký theo bản Westwood, không phải tháng bắt đầu'] : ''; }
        return s.id === 'mkt' ? 'Phạm vi địa lý không ghi trong báo cáo PSI; sai số đọc khoảng ±300 USD' : ''; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#6B7392', font: {size: 11.5}, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}}, y: {beginAtZero: false, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: 'USD/ngày', color: '#6B7392', font: {size: 12, weight: 600}}}}},
    plugins: [{id: 'pgEvents', afterDatasetsDraw(ch) { if (S.mode !== 'abs') return; const ev = P.events.find(e => e.event_type === 'extension_approved' && e.rig_id === 'PVD-V'); if (!ev) return; const i = MON.indexOf(ev.start_date.slice(0, 7)); if (i < 0) return; const {ctx, scales: {x, y}} = ch, px = x.getPixelForValue(i); ctx.save(); ctx.strokeStyle = '#1B9A98'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(px, y.top); ctx.lineTo(px, y.bottom); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#0E7F7B'; ctx.font = '600 10.5px Inter,sans-serif'; ctx.textAlign = 'right'; ctx.fillText('PVD V gia hạn, giá +10%', px - 4, y.top + 12); ctx.restore(); }},
      {id: 'pgFixOver', afterDatasetsDraw(ch) { if (S.mode !== 'abs' || S.off.has('fix')) return; const k = SER.findIndex(s => s.id === 'fix'), {ctx, scales: {x, y}} = ch; ctx.save(); ctx.fillStyle = '#0E7F7B'; ctx.font = '600 10.5px Inter,sans-serif'; ctx.textAlign = 'right';
        SER[k].abs.forEach((v, i) => { if (v != null && v > YMAX) ctx.fillText(`↑ ${nf(v)}`, x.getPixelForValue(i) - 8, y.top + 26); }); ctx.restore(); }}]});
  function draw() {
    const yoy = S.mode === 'yoy';
    SER.forEach((s, i) => { const d = chart.data.datasets[i]; const data = yoy ? yoyOf(s) : s.id === 'fix' ? s.abs.map(v => v == null ? null : Math.min(v, YMAX)) : s.abs; d.data = data || MON.map(() => null); d.hidden = S.off.has(s.id) || (yoy && !data); });
    const sc = chart.options.scales.y; sc.title.text = yoy ? 'So cùng kỳ (%)' : 'USD/ngày'; sc.ticks.callback = v => yoy ? nf(v, 0) + '%' : nf(v); sc.beginAtZero = false; if (yoy) delete sc.max; else sc.max = YMAX;
    chart.update();
    sub.textContent = yoy ? 'so cùng kỳ năm trước · thị trường theo tháng' : 'USD/ngày · tam giác là giá từng hợp đồng, không phải bình quân thị trường';
    lg.innerHTML = '';
    SER.filter(s => s.label).forEach(s => { if (yoy && !yoyOf(s)) return; const b = el('button', S.off.has(s.id) ? 'off' : '', `<i style="background:${s.color}"></i>${esc(s.label)}`); b.type = 'button'; b.addEventListener('click', () => { S.off.has(s.id) ? S.off.delete(s.id) : S.off.add(s.id); draw(); }); lg.append(b); });
    note.textContent = 'PVD không công bố giá thuê; số của PVD là bình quân năm do CTCK ước tính.';
  }
  draw();
}
const hexA = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');

/* ---------- 04 Hiệu suất sử dụng ---------- */
function utilCard(card) {
  const S = {mode: 'util', off: new Set()}, ctl = el('div', 'pg-cc'), sub = el('div', 'chart-sub'), box = el('div', 'ct-canvas'); box.style.cssText = 'position:relative;height:300px'; box.innerHTML = '<canvas id="pvdUtil" role="img" aria-label="Hiệu suất sử dụng giàn khoan"></canvas>';
  const lg = el('div', 'pg-lg'), note = el('div', 'pg-note');
  ctl.append(seg([['util', 'Hiệu suất (%)'], ['rigs', 'Số giàn hoạt động']], S.mode, v => { S.mode = v; draw(); }));
  card.append(sub, ctl, box, lg, note, Object.assign(el('div', 'pw-src'), {innerHTML: 'Nguồn: ' + WW_SRC + '; PVD, tổng hợp từ báo cáo CTCK (VNDirect, PSI) và VIS Rating'}));
  const wU = wMon('marketed_committed_utilisation', 'JACKUP'), wT = wMon('total_fleet_utilisation', 'JACKUP'), WF = {mkt: wU, tot: wT};
  const qMid = q => { const [y, n] = q.split('-Q'); return `${y}-${String([2, 5, 8, 11][+n - 1]).padStart(2, '0')}`; };
  const pt = (m, v) => MON.map(x => x === m ? v : null);
  const opQ = P.ops.filter(o => o.frequency === 'quarterly' && o.commercial_utilization_pct != null);
  const company = MON.map(() => null); opQ.forEach(o => { const i = MON.indexOf(qMid(o.period)); if (i >= 0) company[i] = o.commercial_utilization_pct; });
  const fy = P.ops.find(o => o.period === '2025' && o.commercial_utilization_pct != null);
  const seaS = P.market.find(m => m.geographic_coverage === 'Đông Nam Á' && m.utilization_pct);
  const vis = P.ops.find(o => o.period === '2023-1H2026');
  const SER = [
    {id: 'mkt', label: 'Jack-up toàn cầu · marketed (Westwood)', color: '#6B7692', data: MON.map(m => wU[m]?.v ?? null), line: true, w: 2.2},
    {id: 'tot', label: 'Jack-up toàn cầu · total (Westwood)', color: '#9AA3B8', data: MON.map(m => wT[m]?.v ?? null), line: true, w: 1.8, dash: [5, 4]},
    {id: 'co', label: 'PVD · theo quý', color: '#2E2A7A', data: company, point: 'circle'},
    {id: 'fy', label: 'PVD · bình quân 2025', color: '#2E2A7A', data: pt('2025-07', fy?.commercial_utilization_pct), point: 'rectRot'},
    {id: 'sea', label: 'Đông Nam Á · S&P Global', color: '#1B9A98', data: pt('2026-11', seaS?.utilization_pct), point: 'rect'},
  ];
  const chart = new Chart($('canvas', card), {type: 'line', data: {labels: MON.map(lab), datasets: SER.map(s => ({label: s.label, data: s.data, borderColor: s.color, backgroundColor: s.hollow ? '#fff' : s.color, borderWidth: s.w || 0, borderDash: s.dash || [], showLine: !!s.line, pointStyle: s.point || 'circle', pointRadius: s.line ? 0 : 6, pointHoverRadius: s.line ? 4 : 8, pointBorderWidth: 2, tension: 0, spanGaps: false, yAxisID: 'y'}))
      .concat([{type: 'bar', label: 'Số giàn', data: [], yAxisID: 'y', hidden: true}])},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'nearest', intersect: false, axis: 'x'}, animation: {duration: 250}, plugins: {legend: {display: false}, tooltip: {callbacks: {
      title: items => items[0].label ? (S.mode === 'rigs' ? items[0].label : (() => { const m = MON[items[0].dataIndex]; return `${m.slice(5)}/${m.slice(0, 4)}`; })()) : '',
      label: c => { if (S.mode === 'rigs') return ` ${c.dataset.label}: ${nf(c.parsed.y, 1)} giàn`; const s = SER[c.datasetIndex]; const o = s.id === 'co' ? opQ.find(x => qMid(x.period) === MON[c.dataIndex]) : null;
        return ` ${s.label}: ${nf(c.parsed.y, 0)}%${o ? ' · ' + o.period.replace('-', ' ') : ''}`; },
      footer: items => { if (S.mode === 'rigs') return ''; const s = SER[items[0].datasetIndex];
        if (WF[s?.id]) { const m = MON[items[0].dataIndex], f = WF[s.id][m]?.f; return ['Westwood, số tháng này ở bản công bố tháng sau', f === 'N' ? 'Cần rà soát: % và số giàn trong bài lệch nhau' : f === 'D' ? 'Chưa đối chiếu được với số giàn' : ''].filter(Boolean); } const o = s?.id === 'co' ? opQ.find(x => qMid(x.period) === MON[items[0].dataIndex]) : null; return o ? 'Phạm vi: ' + o.scope + '. ' + (SRC[o.source_id]?.name || '') : ''; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#6B7392', font: {size: 11.5}, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}}, y: {beginAtZero: false, min: 60, max: 100, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}, callback: v => v + '%'}, title: {display: true, text: 'Hiệu suất (%)', color: '#6B7392', font: {size: 12, weight: 600}}}}},
    plugins: [{id: 'pgVis', beforeDatasetsDraw(ch) { if (S.mode !== 'util' || S.off.has('vis') || !vis) return; const {ctx, scales: {x, y}} = ch, a = x.getPixelForValue(MON.indexOf('2023-01')), b = x.getPixelForValue(MON.indexOf('2026-06')); ctx.save(); ctx.fillStyle = 'rgba(46,42,122,.09)'; ctx.fillRect(a, y.getPixelForValue(100), b - a, y.getPixelForValue(90) - y.getPixelForValue(100)); ctx.fillStyle = '#4b4690'; ctx.font = '600 10.5px Inter,sans-serif'; ctx.fillText('PVD 90–100% (2023–1H2026, VIS Rating)', a + 6, y.getPixelForValue(100) + 13); ctx.restore(); }}]});
  const RQ = ['2025-Q1', '2025-Q3', '2026-Q1', '2026-Q3'], qLab = q => `Q${q.slice(-1)}/${q.slice(0, 4)}`;
  const own = RQ.map(q => P.ops.find(o => o.period === q && o.average_active_owned_rigs != null)?.average_active_owned_rigs ?? null), hir = RQ.map(q => P.ops.find(o => o.period === q && o.average_active_leased_rigs != null)?.average_active_leased_rigs ?? null);
  function draw() {
    const rigs = S.mode === 'rigs', ds = chart.data.datasets, y = chart.options.scales.y;
    if (rigs) { chart.config.type = 'bar'; chart.data.labels = RQ.map(qLab); ds.length = 0; ds.push({label: 'Giàn tự nâng sở hữu hoạt động bình quân (VNDirect 15/06/2026)', data: own, backgroundColor: '#2E2A7A', yAxisID: 'y', type: 'bar', borderRadius: 3}, {label: 'Giàn thuê hoạt động bình quân (PVD, VNDirect 15/06/2026)', data: hir, backgroundColor: '#1B9A98', yAxisID: 'y', type: 'bar', borderRadius: 3});
      delete y.max; y.min = 0; y.ticks.callback = v => nf(v, 0); y.title.text = 'Số giàn hoạt động bình quân'; }
    else { chart.config.type = 'line'; chart.data.labels = MON.map(lab); ds.length = 0; SER.forEach(s => ds.push({label: s.label, data: s.data, borderColor: s.color, backgroundColor: s.hollow ? '#fff' : s.color, borderWidth: s.w || 0, borderDash: s.dash || [], showLine: !!s.line, pointStyle: s.point || 'circle', pointRadius: s.line ? 0 : 6, pointHoverRadius: s.line ? 4 : 8, pointBorderWidth: 2, tension: 0, spanGaps: false, yAxisID: 'y', hidden: S.off.has(s.id)}));
      y.max = 100; y.min = 60; y.ticks.callback = v => v + '%'; y.title.text = 'Hiệu suất (%)'; }
    chart.update();
    sub.textContent = rigs ? 'giàn hoạt động bình quân trong quý · chỉ các quý có số công bố; ô trống là chưa có số' : 'điểm PVD theo kỳ công bố, không nối · đường là jack-up toàn cầu theo tháng';
    lg.innerHTML = '';
    if (!rigs) SER.forEach(s => { const b = el('button', S.off.has(s.id) ? 'off' : '', `<i style="background:${s.color}"></i>${esc(s.label)}`); b.type = 'button'; b.addEventListener('click', () => { S.off.has(s.id) ? S.off.delete(s.id) : S.off.add(s.id); draw(); }); lg.append(b); });
    else lg.innerHTML = '<span class="pg-leg"><span><i style="background:#2E2A7A"></i>Giàn tự nâng sở hữu</span><span><i style="background:#1B9A98"></i>Giàn thuê</span></span>';
    note.textContent = 'PVD: giàn tự nâng sở hữu. Westwood: marketed = committed ÷ (committed + chào thuê); total tính thêm giàn cất kho.';
  }
  draw();
}

/* ---------- 05 Số giàn hoạt động hằng tuần (Westwood) ---------- */
const WW_WEEK_URL = W?.sources?.westwood_weekly || 'https://www.westwoodenergy.com/news/infographics/weekly-global-offshore-rig-count';
const wPts = (metric, rt) => W?.series.find(s => s.metric === metric && s.rig_type === rt)?.points || [];
function weeklyCard(card) {
  const S = {mode: 'n', range: 'all', off: new Set()}, ctl = el('div', 'pg-cc'), sub = el('div', 'chart-sub'), box = el('div', 'ct-canvas'); box.style.cssText = 'position:relative;height:300px'; box.innerHTML = '<canvas id="wwWeekly" role="img" aria-label="Số giàn khoan ngoài khơi hoạt động hằng tuần, jack-up và floating"></canvas>';
  const lg = el('div', 'pg-lg'), note = el('div', 'pg-note');
  ctl.append(seg([['n', 'Số giàn'], ['yoy', 'So cùng kỳ (%)']], S.mode, v => { S.mode = v; draw(); }), seg([['2y', '2 năm'], ['all', 'Từ 2021']], S.range, v => { S.range = v; draw(); }));
  card.append(sub, ctl, box, lg, note, Object.assign(el('div', 'pw-src'), {innerHTML: `Nguồn: <a href="${WW_WEEK_URL}" target="_blank" rel="noopener">Westwood RigLogix · Weekly Global Offshore Rig Count</a>`}));
  // trục tuần liên tục (thứ Hai); tuần nguồn không công bố để trống, không nối
  const raw = {JACKUP: wPts('rig_count', 'JACKUP'), FLOATER: wPts('rig_count', 'FLOATER')}, yoyRaw = {JACKUP: wPts('rig_count_yoy_pct', 'JACKUP'), FLOATER: wPts('rig_count_yoy_pct', 'FLOATER')};
  const all = [...raw.JACKUP, ...raw.FLOATER].map(p => p[0]).sort(); if (!all.length) { card.append(el('div', 'pg-note', 'Chưa có dữ liệu Westwood.')); return; }
  const WK = []; for (let t = utc(all[0]); t <= utc(all[all.length - 1]); t += 7 * DAY) WK.push(new Date(t).toISOString().slice(0, 10));
  const idx = (pts) => { const m = Object.fromEntries(pts.map(p => [p[0], p])); return WK.map(d => m[d] || null); };
  const D = {JACKUP: idx(raw.JACKUP), FLOATER: idx(raw.FLOATER)}, Y = {JACKUP: idx(yoyRaw.JACKUP), FLOATER: idx(yoyRaw.FLOATER)};
  const SER = [{id: 'JACKUP', label: 'Jack-up', color: '#2E2A7A'}, {id: 'FLOATER', label: 'Floating (semi + drillship gộp)', color: '#1B9A98'}];
  const BREAK = '2022-04-25', wlab = d => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;
  let view = [];
  const chart = new Chart($('canvas', card), {type: 'line', data: {labels: [], datasets: SER.map(s => ({label: s.label, data: [], borderColor: s.color, backgroundColor: s.color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0, spanGaps: false}))},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}, animation: false, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null, callbacks: {
      title: items => `Tuần ${wlab(view[items[0].dataIndex])}`,
      label: c => S.mode === 'yoy' ? ` ${c.dataset.label}: ${(c.parsed.y >= 0 ? '+' : '') + nf(c.parsed.y, 1)}%` : ` ${c.dataset.label}: ${nf(c.parsed.y)} giàn`,
      footer: items => { const i = items[0].dataIndex, d = view[i]; const out = [];
        if (S.mode === 'yoy' && SER.some(s => (Y[s.id][WK.indexOf(d)] || [])[2] === 'N')) out.push('So với tuần trước mốc 25/04/2022: chuỗi nhảy cùng lúc ở mốc này, có thể do nguồn đổi phạm vi đếm');
        if (S.mode === 'n' && d === BREAK) out.push('Cả hai chuỗi nhảy cùng lúc (jack-up +27, floating +23); có thể do nguồn đổi phạm vi đếm');
        return out; }}}},
      scales: {x: {grid: {display: false}, ticks: {color: '#6B7392', font: {size: 11.5}, maxRotation: 0, autoSkip: true, maxTicksLimit: 10}}, y: {grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: '', color: '#6B7392', font: {size: 12, weight: 600}}}}},
    plugins: [{id: 'wwBreak', afterDatasetsDraw(ch) { const i = view.indexOf(BREAK); if (i < 0) return; const {ctx, scales: {x, y}} = ch, px = x.getPixelForValue(i); ctx.save(); ctx.strokeStyle = '#B8A06A'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(px, y.top); ctx.lineTo(px, y.bottom); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#7a6528'; ctx.font = '600 10.5px Inter,sans-serif'; ctx.fillText('đổi phạm vi đếm?', px + 4, y.top + 12); ctx.restore(); }}]});
  function draw() {
    const yoy = S.mode === 'yoy', start = S.range === '2y' ? new Date(utc(WK[WK.length - 1]) - 730 * DAY).toISOString().slice(0, 10) : WK[0];
    const i0 = WK.findIndex(d => d >= start); view = WK.slice(i0);
    chart.data.labels = view.map(d => `${d.slice(5, 7)}/${d.slice(2, 4)}`);
    SER.forEach((s, k) => { const src = yoy ? Y[s.id] : D[s.id]; const ds = chart.data.datasets[k]; ds.data = src.slice(i0).map(p => p ? p[1] : null); ds.hidden = S.off.has(s.id); });
    const y = chart.options.scales.y; y.title.text = yoy ? 'So cùng kỳ năm trước (%)' : 'Số giàn hoạt động'; y.beginAtZero = false; y.ticks.callback = v => yoy ? nf(v, 0) + '%' : nf(v);
    chart.update();
    const last = WK[WK.length - 1], lj = D.JACKUP[WK.length - 1], lf = D.FLOATER[WK.length - 1];
    sub.textContent = yoy ? 'toàn cầu, Westwood · so với cùng tuần năm trước · tuần nguồn không công bố để trống' : `toàn cầu, Westwood · đếm theo tuần (thứ Hai) · tuần gần nhất ${wlab(last)}: jack-up ${nf(lj?.[1])}, floating ${nf(lf?.[1])}`;
    lg.innerHTML = ''; SER.forEach(s => { const b = el('button', S.off.has(s.id) ? 'off' : '', `<i style="background:${s.color}"></i>${esc(s.label)}`); b.type = 'button'; b.addEventListener('click', () => { S.off.has(s.id) ? S.off.delete(s.id) : S.off.add(s.id); draw(); }); lg.append(b); });
    note.textContent = 'Toàn cầu, không tách khu vực (số theo khu vực Westwood chỉ đăng dạng ảnh). Floating gộp semi và drillship, nguồn không tách. Các tuần nguồn không công bố (gồm cả tuần lễ cuối năm) để trống.';
  }
  draw();
}

/* ---------- 06 Cung giàn theo trạng thái (Westwood) ---------- */
function supplyCard(card) {
  const S = {rt: 'JACKUP'}, ctl = el('div', 'pg-cc'), sub = el('div', 'chart-sub'), box = el('div', 'ct-canvas'); box.style.cssText = 'position:relative;height:300px'; box.innerHTML = '<canvas id="wwSupply" role="img" aria-label="Số giàn khoan ngoài khơi theo trạng thái: committed, marketed available, cold-stacked"></canvas>';
  const lg = el('div', 'pg-leg'), note = el('div', 'pg-note');
  ctl.append(seg([['JACKUP', 'Jack-up'], ['SEMISUBMERSIBLE', 'Semi-sub'], ['DRILLSHIP', 'Drillship']], S.rt, v => { S.rt = v; draw(); }));
  card.append(sub, ctl, box, lg, note, Object.assign(el('div', 'pw-src'), {innerHTML: 'Nguồn: ' + WW_SRC}));
  const months = [...new Set(W.series.filter(s => s.metric === 'committed_rigs' || s.metric === 'marketed_available_rigs').flatMap(s => s.points.map(p => p[0].slice(0, 7))))].sort();
  const K = [
    {id: 'committed_rigs', label: 'Committed (có hợp đồng)', color: '#2E2A7A'},
    {id: 'committed_rigs_monthly_average', label: 'Committed, bình quân tháng (04/2023–04/2024, nguồn đổi cách ghi)', color: '#8576D0'},
    {id: 'marketed_available_rigs', label: 'Marketed available (đang chào thuê)', color: '#C9A64A'},
    {id: 'cold_stacked_rigs', label: 'Cold-stacked (cất kho)', color: '#C8CCD6'},
  ];
  let cur = {};
  const chart = new Chart($('canvas', card), {type: 'bar', data: {labels: months.map(m => `${m.slice(5)}/${m.slice(2, 4)}`), datasets: K.map(k => ({label: k.label, data: [], backgroundColor: k.color, stack: 's', borderWidth: 0, categoryPercentage: .86, barPercentage: .95}))},
    options: {responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}, animation: false, plugins: {legend: {display: false}, tooltip: {filter: i => i.parsed.y != null, callbacks: {
      title: items => { const m = months[items[0].dataIndex]; return `Tháng ${m.slice(5)}/${m.slice(0, 4)}`; },
      label: c => ` ${K[c.datasetIndex].label}: ${nf(c.parsed.y)} giàn`,
      footer: items => { const m = months[items[0].dataIndex], out = [], mu = cur.mu[m], tu = cur.tu[m];
        if (mu) out.push(`Marketed committed utilisation ${nf(mu.v)}%` + (tu ? ` · total ${nf(tu.v)}%` : ''));
        K.forEach(k => { if (k.id !== 'committed_rigs_monthly_average' && cur[k.id][m] == null && !(k.id === 'committed_rigs' && cur.committed_rigs_monthly_average[m])) out.push(`${k.label.split(' (')[0]}: nguồn không nêu số`); });
        if (K.some(k => cur[k.id][m]?.f === 'N')) out.push('Cần rà soát: số trong bài Westwood lệch nhau');
        return out; }}}},
      scales: {x: {stacked: true, grid: {display: false}, ticks: {color: '#6B7392', font: {size: 11.5}, maxRotation: 0, autoSkip: true, maxTicksLimit: 10}}, y: {stacked: true, beginAtZero: true, grid: {color: '#EEF0F6'}, ticks: {color: '#6B7392', font: {size: 12}}, title: {display: true, text: 'Số giàn', color: '#6B7392', font: {size: 12, weight: 600}}}}}});
  function draw() {
    cur = Object.fromEntries(K.map(k => [k.id, wMon(k.id, S.rt)])); cur.mu = wMon('marketed_committed_utilisation', S.rt); cur.tu = wMon('total_fleet_utilisation', S.rt);
    K.forEach((k, i) => { chart.data.datasets[i].data = months.map(m => cur[k.id][m]?.v ?? null); });
    chart.update();
    const shown = K.filter(k => months.some(m => cur[k.id][m]));
    lg.innerHTML = shown.map(k => `<span><i style="background:${k.color}"></i>${esc(k.label)}</span>`).join('');
    const last = [...months].reverse().find(m => cur.committed_rigs[m]); const L = k => cur[k][last]?.v;
    sub.textContent = last ? `toàn cầu, Westwood · cuối tháng · ${last.slice(5)}/${last.slice(0, 4)}: ${nf(L('committed_rigs'))} committed, ${nf(L('marketed_available_rigs'))} đang chào thuê, ${nf(L('cold_stacked_rigs'))} cất kho` : 'toàn cầu, Westwood · cuối tháng';
    note.textContent = 'Giữ tên gọi "committed" của Westwood. Tháng thiếu một phần là do bài Westwood không nêu số hoặc câu văn mơ hồ, không phải bằng 0. Số của tháng nằm trong bản công bố tháng sau.';
  }
  draw();
}

// 08/12/2026 (prompt 1.8): bốn thẻ thị trường gộp thành hai cụm, mỗi cụm một nút chọn góc nhìn (thẻ con giữ nguyên canvas id):
//   #rig-supply  A · Nguồn cung giàn: theo trạng thái committed / marketed available / cold-stacked từng loại giàn (tháng) | giàn hoạt động hằng tuần
//   #rig-perf    B · Hiệu suất & giá thuê: utilization marketed / total (jack-up toàn cầu) + điểm PVD | giá thuê (thị trường, hợp đồng lẻ, PVD bình quân năm)
// Thẻ cũ #pvd-price, #pvd-util, #ww-weekly, #ww-supply không còn đứng riêng (nội dung nằm trong cụm). Ghi trạng thái stale nếu số tháng mới nhất cũ hơn 75 ngày.
function cluster(id, title, panes) {
  const c = mkCard(id, title, false), ctl = el('div', 'pg-cc rig-view');
  const boxes = panes.map(([k]) => { const d = el('div', 'rig-pane'); d.dataset.k = k; return d; });
  ctl.append(seg(panes.map(([k, t]) => [k, t]), panes[0][0], v => { boxes.forEach(b => { b.hidden = b.dataset.k !== v; });
    const on = boxes.find(b => !b.hidden); on?.querySelectorAll('canvas').forEach(cv => window.Chart?.getChart?.(cv)?.resize()); }));
  boxes.forEach((b, i) => { b.hidden = i > 0; }); c.append(ctl, ...boxes);
  return {c, boxes};
}
function freshness() {
  if (!W) return '';
  const last = (m, rt) => W.series.find(s => s.metric === m && s.rig_type === rt)?.points.at(-1)?.[0];
  const mo = last('committed_rigs', 'JACKUP'), wk = last('rig_count', 'JACKUP');
  const age = d => d ? (Date.now() - utc(d)) / DAY : 1e9;
  const stale = age(mo) > 75 || age(wk) > 21;
  return `Westwood: số tháng đến ${mo ? fmtDate(mo, 'month') : '—'} (nằm trong bản công bố tháng sau), số tuần đến ${wk ? fmtDate(wk, 'day') : '—'}${stale ? ' · <b style="color:#B4535B">dữ liệu cũ (stale): nguồn chưa cập nhật kỳ mới</b>' : ''}.`;
}
function mount(host) {
  if (!host || $('#pvd-gantt')) return;
  style();
  const g = mkCard('pvd-gantt', 'Lịch hợp đồng giàn khoan PVD', true), c = mkCard('pvd-cover', 'Tỷ lệ công suất đã có hợp đồng', true);
  g.classList.add('cl-wide-src');  // 09/12/2026: Gantt trải cả hàng (compact-layout không ghép câu hỏi 2.3 với câu bên cạnh thành nửa hàng)
  host.append(g, c);
  gantt(g);
  if (!window.Chart) return;
  coverageCard(c);
  const fr = freshness();
  if (W) { const A = cluster('rig-supply', 'Nguồn cung giàn khoan ngoài khơi', [['state', 'Theo trạng thái (tháng)'], ['weekly', 'Giàn hoạt động (tuần)']]); host.append(A.c);
    supplyCard(A.boxes[0]); weeklyCard(A.boxes[1]); if (fr) A.c.append(Object.assign(el('div', 'pg-note'), {innerHTML: fr})); }
  const B = cluster('rig-perf', 'Hiệu suất và giá thuê giàn khoan', [['util', 'Hiệu suất'], ['price', 'Giá thuê']]); host.append(B.c);
  utilCard(B.boxes[0]); priceCard(B.boxes[1]);
  B.c.append(Object.assign(el('div', 'pg-note'), {innerHTML: 'Giá thuê: đường thị trường và điểm PVD là bình quân; tam giác là giá từng hợp đồng jack-up Westwood nêu làm ví dụ, không phải bình quân, không nối thành chuỗi. Chưa có chuỗi giá thuê theo khu vực (S&P Global chặn truy cập tự động).' + (fr ? '<br>' + fr : '')}));
}
window.PvdRigs = {mount};
})();
