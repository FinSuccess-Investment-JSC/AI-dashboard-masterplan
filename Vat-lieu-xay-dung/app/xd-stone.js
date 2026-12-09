/* VLXD › Bức tranh ngành › 03 Đá & cát (09/12/2026, dựng lại theo §42 và §71).
   Số lấy từ window.STONE_SAND (data/stone-sand.json, scripts/build_stone_sand.py gom MỌI data/raw/stone-sand/obs_*.csv).
   Mỗi chuỗi = một series_key + tần suất (khác mỏ, nhà cung cấp, quy cách, đơn vị, điều kiện giao, VAT, phạm vi là chuỗi khác) → một đường riêng.
   Chỉ vẽ use_in_chain=yes; điểm rời, kỳ xung đột chỉ ghi trong ⓘ. Không nội suy, không ffill (spanGaps=false), không tự tính chỉ số,
   chênh lệch giá hay ASP. Mục/chart chỉ hiện khi có chuỗi; thêm file obs_*.csv rồi chạy lại build là trang tự có thêm chuỗi và lựa chọn lọc.
   Năm mục: 01 Sản lượng đá · 02 Giá đá · 03 Sản lượng cát · 04 Giá cát · 05 Hoạt động doanh nghiệp khai thác đá.
   xd-frame.js (stonePane) dựng chart WiData 1×2 (#xd-stone-p) và chart BCTC (#xd-stone-m); module này dời chúng vào mục 02 và cuối mục 05. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'construction') return;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const ext = (t, u) => /^https?:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
const NA = new Set(['', 'không nêu', 'khong-neu', 'khong-nen']);
const has = v => !NA.has(String(v ?? '').trim());

/* ---------- nhãn ---------- */
const MT = {da_1x2: 'Đá 1×2', da_0x4: 'Đá 0×4', da_4x6: 'Đá 4×6', da_2x4: 'Đá 2×4', da_mi_bui: 'Đá mi bụi', da_mi_sang: 'Đá mi sàng', cap_phoi_loai1: 'Cấp phối đá dăm loại 1',
  cap_phoi_loai2: 'Cấp phối đá dăm loại 2', da_hoc: 'Đá hộc', cat_be_tong: 'Cát bê tông', cat_xay: 'Cát xây', cat_to: 'Cát tô', cat_xay_to: 'Cát xây tô',
  cat_san_lap: 'Cát san lấp', cat_nghien: 'Cát nghiền', cat_vang: 'Cát vàng', cat_den: 'Cát đen', da_xay_dung_tong: 'Đá xây dựng (tổng)',
  dat_da_old: 'Đất đá (định nghĩa trước 2026)', dat_da_new: 'Đất đá (trình bày lại từ 2026)', bo_phan_khoang_san: 'Bộ phận khoáng sản', bo_phan_cho_thue_kcn: 'Bộ phận cho thuê KCN',
  ban_hang_hoa_dich_vu_ngoai_kcn: 'Bán hàng hóa, dịch vụ ngoài KCN', cho_thue_dat_kcn: 'Cho thuê đất KCN', doanh_thu_hop_nhat: 'Doanh thu thuần hợp nhất',
  doanh_thu_ban_hang_ccdv: 'Doanh thu bán hàng, cung cấp dịch vụ', doanh_thu_cung_cap_hang_hoa_dich_vu: 'Doanh thu cung cấp hàng hóa, dịch vụ', doanh_thu_tong: 'Tổng doanh thu'};
const mtName = s => MT[s.mt] || (s.spec && !/^[a-z0-9_]+$/.test(s.spec) ? s.spec : String(s.mt).replace(/_/g, ' '));
const MET = {published_price: 'Giá công bố', observed_market_price: 'Giá thị trường quan sát', realized_price_reported: 'Giá bán bình quân doanh nghiệp công bố',
  extraction_volume: 'Sản lượng khai thác', production_volume: 'Sản lượng sản xuất', sales_volume: 'Sản lượng tiêu thụ', licensed_capacity: 'Công suất cấp phép',
  segment_revenue: 'Doanh thu theo mảng', revenue: 'Doanh thu', gross_profit: 'Lợi nhuận gộp'};
const metName = m => m.endsWith('_ytd') ? (MET[m.slice(0, -4)] || m) + ', lũy kế từ đầu năm' : MET[m] || m;
const UN = {dong_per_m3: 'đồng/m³', dong_per_tonne: 'đồng/tấn', m3: 'm³', thousand_m3: 'nghìn m³', tonne: 'tấn', thousand_tonne: 'nghìn tấn', billion_vnd: 'tỷ đồng'};
const unName = u => UN[u] || u;
const FQ = {M: 'Tháng', Q: 'Quý', Y: 'Năm', D: 'Ngày'};
const STN = {official_actual: 'số chính thức', preliminary_actual: 'số sơ bộ', revised_actual: 'số điều chỉnh', reported_market_quote: 'báo giá thị trường', unverified: 'chưa xác minh'};
const GEO = {pre_2025_07: 'địa giới trước 7/2025', post_2025_07: 'địa giới sau 7/2025'};
const COL = ['#1D2678', '#59C5C8', '#861C52', '#c98a00', '#2938A8', '#8997D6', '#3d4653', '#2a9fa3'];
const pL = (f, p) => f === 'M' ? 'T' + (+p.slice(5, 7)) + '/' + p.slice(0, 4) : f === 'Q' ? p.replace(/^(\d{4})Q([1-4])$/, 'Q$2/$1') : f === 'D' ? p.split('-').reverse().join('/') : p;
const mineOf = s => has(s.mine) ? s.mine : (has(s.sup) && s.sup !== s.tk ? s.sup : (s.tk ? 'Toàn công ty' : 'Không nêu'));
const provOf = s => has(s.prov) ? s.prov : 'Không nêu tỉnh';
const PRICE = new Set(['published_price', 'observed_market_price', 'realized_price_reported']);
const VOL = m => /_volume(_ytd)?$/.test(m) || m === 'licensed_capacity';
const tierRank = t => ({A: 0, B: 1, C: 2}[t] ?? 3);
const ytd = s => /_ytd$/.test(s.m) ? 1 : 0;
const byQuality = (a, b) => tierRank(a.tier) - tierRank(b.tier) || ytd(a) - ytd(b) || b.n - a.n || (a.p1 < b.p1 ? 1 : -1);
const pubOf = s => { const p = String(s.k || '').split('__').at(-1) || ''; return p === String(s.tk || '').toLowerCase() ? '' : p; };

function span(f, a, b) {
  const out = [];
  if (f === 'Y') { for (let y = +a; y <= +b; y++) out.push(String(y)); return out; }
  if (f === 'Q') { let y = +a.slice(0, 4), q = +a[5]; const y1 = +b.slice(0, 4), q1 = +b[5]; while (y < y1 || (y === y1 && q <= q1)) { out.push(`${y}Q${q}`); if (++q > 4) { y++; q = 1; } } return out; }
  if (f === 'M') { let y = +a.slice(0, 4), m = +a.slice(5, 7); const y1 = +b.slice(0, 4), m1 = +b.slice(5, 7); while (y < y1 || (y === y1 && m <= m1)) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { y++; m = 1; } } return out; }
  const d = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'); while (d <= e) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); } return out;
}
const lastVal = s => { for (let i = s.v.length - 1; i >= 0; i--) if (fin(s.v[i])) return i; return -1; };

let CH = 0;
function build() {
  const D = window.STONE_SAND, pane = document.getElementById('mt2-xd-stone');
  if (!D || !pane || pane.querySelector('#xd-stn-cov')) return;
  const ALL = D.series || [];
  const LOOSE = D.loose || [];
  if (D.srcs && !D._srcExpanded) { D.series.forEach(x => { x.src = x.src.map(([i, pg]) => [D.srcs[i][0], D.srcs[i][1], pg]); }); D._srcExpanded = true; }

  /* ---------- khung thẻ (cùng lớp với xd-asphalt.js, xd-glass-tile.js) ---------- */
  const panel = (id, q, nodes, sub) => {
    const s = el('section', 'pp-panel pp-q'); s.id = 'xd-' + id;
    s.innerHTML = `<header class="pp-ph"><span class="pp-num"></span><div><h3>${esc(q)}</h3>${sub ? `<p class="kc-q-sub">${sub}</p>` : ''}</div></header>`;
    nodes.filter(Boolean).forEach((n, k) => { if (k === 0) { const w = el('div', 'pp-main'); w.append(n); s.append(w); } else if (k === 1) { const w = el('div', 'pp-sup1'); w.append(n); s.append(w); } else { let m = s.querySelector(':scope > .pp-more'); if (!m) { m = el('div', 'pp-sup1 pp-more'); s.append(m); } m.append(n); } });
    const m = s.querySelector(':scope > .pp-more'); if (m && m.children.length > 1) m.className = 'grid two g2 pp-sup pp-more';
    return s;
  };
  const stage = (id, kind, label) => { const h = el('div', 'pp-stage'); h.id = 'xd-st-' + id; h.innerHTML = `<span>${esc(kind)}</span><h3>${esc(label)}</h3>`; return h; };
  function chartCard() {
    const c = el('div', 'card xd-chart xd-mp', '<div class="chart-title"></div><div class="chart-sub"></div>');
    const bar = el('div', 'xd-mp-ctl'); c.append(bar);
    const h = el('div', 'pp-host'); h.id = 'xd-stn-' + (++CH); c.append(h);
    const src = el('div', 'pw-src'); c.append(src);
    const nt = el('details', 'note-icon'); nt.innerHTML = '<summary>ⓘ Lưu ý dữ liệu</summary><div></div>'; c.append(nt);
    Object.assign(c, {_bar: bar, _host: h, _src: src, _note: nt.querySelector('div')});
    return c;
  }
  function draw(c, model, tip) {
    const old = c._host, h = el('div', 'pp-host'); h.id = old.id; old.replaceWith(h); c._host = h;
    if (!window.ChartTypes || !model.categories.length || !model.series.length) { h.textContent = 'Không có chuỗi số.'; return; }
    ChartTypes.mount(h, model, () => { h.innerHTML = ChartTypes.render(model, model.native); });
    h.addEventListener('ct:render', () => {
      const ch = window.Chart?.getChart(h.querySelector('canvas')); if (!ch) return;
      ch.data.datasets.forEach(d => {
        d.spanGaps = false;
        // Điểm đứng một mình (hai bên trống) vẫn thấy được trên chart đường.
        if (d.type === 'line' || ch.config.type === 'line') { const v = d.data; if (Array.isArray(v)) d.pointRadius = v.map((x, i) => fin(x) && !fin(v[i - 1]) && !fin(v[i + 1]) ? 3 : (v.length > 24 ? 0 : 2.5)); }
      });
      if (tip) ch.options.plugins.tooltip.callbacks.afterLabel = x => { const i = model.categories.indexOf(String(ch.data.labels[x.dataIndex])); return i >= 0 ? tip(x.dataset.label, i) || '' : ''; };
      ch.update('none');
    });
    h.dispatchEvent(new CustomEvent('ct:render'));
  }

  /* ---------- chart khám phá: bộ lọc chỉ liệt kê lựa chọn có chuỗi, mỗi chuỗi một đường ---------- */
  // dims: [{k, label, get(s), name(v), any}] — any=true có "Tất cả"; any=false bắt buộc chọn một (đơn vị, tần suất, chỉ tiêu).
  function explorer(o) {
    const list = o.list.slice().sort(byQuality);
    if (!list.length) return null;
    const c = chartCard(), sel = {}, MAX = o.max || 6;
    const ctl = {};
    o.dims.forEach(d => {
      const lab = el('label', 'xd-mp-sel', esc(d.label) + ' <select></select>'), s = lab.querySelector('select');
      lab.style.maxWidth = '100%'; s.style.maxWidth = '100%'; s.style.minWidth = '0';
      s.setAttribute('aria-label', d.label); s.addEventListener('change', () => { sel[d.k] = s.value; render(); });
      ctl[d.k] = {lab, s}; c._bar.append(lab);
    });
    // Mặc định: lấy theo chuỗi tốt nhất (nhóm, số kỳ) để chart mở ra ít đường, cùng đơn vị, cùng tần suất.
    const best = list[0];
    o.dims.forEach(d => { sel[d.k] = d.any && !(o.pin || []).includes(d.k) ? '*' : d.get(best); });
    // Mặc định chủng loại (vd đá 1×2): chỉ áp khi có chuỗi; đơn vị/kỳ lấy theo chuỗi tốt nhất của chủng loại đó.
    Object.entries(o.init || {}).forEach(([k, v]) => { const b = list.find(s => o.dims.find(d => d.k === k)?.get(s) === v); if (!b) return; sel[k] = v; o.dims.forEach(d => { if (!d.any) sel[d.k] = d.get(b); }); });
    const match = (s, skip) => o.dims.every(d => d.k === skip || sel[d.k] === '*' || d.get(s) === sel[d.k]);
    function sync() {
      // Lựa chọn của mỗi bộ lọc = giá trị có chuỗi khi giữ nguyên các bộ lọc còn lại; lựa chọn cũ không còn thì về "Tất cả"/giá trị phổ biến nhất.
      for (let pass = 0; pass < 2; pass++) o.dims.forEach(d => {
        const cnt = new Map(); list.filter(s => match(s, d.k)).forEach(s => { const v = d.get(s); cnt.set(v, (cnt.get(v) || 0) + 1); });
        if (sel[d.k] !== '*' && !cnt.has(sel[d.k])) sel[d.k] = d.any ? '*' : ([...cnt.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? sel[d.k]);
        const opts = [...cnt.keys()].sort((a, b) => String(d.name(a)).localeCompare(String(d.name(b)), 'vi'));
        const {s, lab} = ctl[d.k];
        s.innerHTML = (d.any ? `<option value="*">Tất cả (${cnt.size})</option>` : '') + opts.map(v => `<option value="${esc(v)}"${v === sel[d.k] ? ' selected' : ''}>${esc(d.name(v))}</option>`).join('');
        s.value = sel[d.k];
        lab.hidden = !d.any && opts.length < 2 && !d.show; // bộ lọc bắt buộc chỉ có một lựa chọn: ẩn cho gọn
      });
    }
    function render() {
      sync();
      const all = list.filter(s => match(s));
      const shown = all.slice(0, MAX);
      const f = shown[0]?.f || 'M', u = shown[0]?.u || '';
      const p0 = shown.map(s => s.p0).sort()[0], p1 = shown.map(s => s.p1).sort().at(-1);
      const P = shown.length ? span(f, p0, p1) : [];
      // Nhãn đường: chỉ ghép các trường khác nhau giữa các đường đang hiện.
      const parts = [['tk', s => s.tk], ['mt', mtName], ['m', s => metName(s.m)], ['prov', provOf], ['mine', mineOf], ['del', s => s.del], ['vat', s => s.vat], ['pub', pubOf]];
      const vary = parts.filter(([, g]) => new Set(shown.map(g)).size > 1);
      const name = s => { const v = (vary.length ? vary : (o.baseName || [['mt', mtName], ['prov', provOf], ['mine', x => mineOf(x) === 'Không nêu' ? '' : mineOf(x)]])).map(([, g]) => g(s)).filter(x => has(x)); return v.join(' · ') || mtName(s); };
      const names = new Map(); shown.forEach(s => { let n = name(s), k = 2; while (names.has(n)) n = name(s) + ' (' + k++ + ')'; names.set(n, s); });
      const at = (s, p) => { const i = span(s.f, s.p0, p) .length - 1; return p < s.p0 || p > s.p1 ? null : s.v[i] ?? null; };
      const series = [...names.entries()].map(([n, s], k) => ({name: n, values: P.map(p => at(s, p)), color: COL[k % COL.length], kind: o.native === 'bar' || f === 'Y' ? undefined : 'line'}));
      const t = o.title({shown, all, f, u, sel});
      c.querySelector('.chart-title').textContent = t[0];
      c.querySelector('.chart-sub').textContent = `${t[1] ? t[1] + ' · ' : ''}${FQ[f] || f} · ${P.length ? pL(f, P[0]) + '–' + pL(f, P.at(-1)) : ''} · ${shown.length < all.length ? `đang hiện ${shown.length}/${all.length} chuỗi, lọc thêm để xem chuỗi khác` : `${shown.length} chuỗi`}, mỗi đường một chuỗi riêng`;
      const digits = /price/.test(shown[0]?.m || '') ? 0 : u === 'billion_vnd' ? 1 : 0;
      draw(c, {key: o.key, categories: P.map(p => pL(f, p)), series, unit: unName(u), digits, native: f === 'Y' ? 'bar' : 'line', zeroBase: !PRICE.has(shown[0]?.m), stackable: false},
        (n, i) => { const s = names.get(n); if (!s) return ''; const j = span(s.f, s.p0, P[i]).length - 1; const si = P[i] >= s.p0 && P[i] <= s.p1 ? s.s[j] : null; const r = si != null ? s.src[si] : null;
          return r ? `${r[0]}${r[2] ? ', tr. ' + r[2] : ''} · ${(s.st || []).map(x => STN[x] || x).join(', ')}` : ''; });
      // Nguồn: tên + link văn bản mới nhất của từng nguồn.
      const srcs = new Map(); shown.forEach(s => s.src.forEach(([nm, url]) => srcs.set(nm, url)));
      c._src.innerHTML = 'Nguồn: ' + ([...srcs.entries()].slice(0, 6).map(([nm, url]) => ext(nm, url)).join('; ') || '—') + (srcs.size > 6 ? `; và ${srcs.size - 6} văn bản khác (ⓘ)` : '');
      // Lưu ý dữ liệu: giao hàng, VAT, phạm vi, trạng thái, độ phủ, kỳ chờ đối chiếu, ghi chú của nguồn.
      c._note.innerHTML = (o.lead ? `<p>${o.lead}</p>` : '') + '<ul style="margin:0;padding-left:18px">' + [...names.entries()].map(([n, s]) => {
        const bits = [`${metName(s.m)}, ${unName(s.u)}`, PRICE.has(s.m) ? `giao: ${s.del || 'không nêu'}; VAT: ${s.vat || 'không nêu'}` : '', `phạm vi: ${provOf(s)}${s.geo?.length ? ' (' + s.geo.map(g => GEO[g] || g).join(', ') + ')' : ''}${s.tk ? ', ' + mineOf(s) : ''}`,
          (s.st || []).map(x => STN[x] || x).join(', '), `${s.n} kỳ có số, độ phủ ${nf(s.cov, 0)}% trong khoảng riêng ${pL(s.f, s.p0)}–${pL(s.f, s.p1)}, nhóm ${s.tier}`,
          s.conf?.length ? `kỳ để trống chờ đối chiếu (hai nguồn lệch số/lệch chỉ tiêu): ${s.conf.map(p => pL(s.f, p)).join(', ')}` : '', s.note ? `ghi chú nguồn: ${s.note}` : '',
          s.src.length > 1 ? `${s.src.length} văn bản nguồn: ${s.src.slice(-4).map(([nm, url, pg]) => ext(nm + (pg ? ' tr. ' + pg : ''), url)).join('; ')}${s.src.length > 4 ? '…' : ''}` : ''].filter(Boolean);
        return `<li><b>${esc(n)}</b>: ${bits.map(b => /<a /.test(b) ? b : esc(b)).join(' · ')}</li>`; }).join('') + '</ul>'
        + (o.tail ? `<p>${o.tail}</p>` : '');
    }
    render();
    return c;
  }
  const dimsPrice = [
    {k: 'm', label: 'Loại giá', get: s => s.m, name: metName},
    {k: 'mt', label: 'Chủng loại', get: s => s.mt, name: v => mtName({mt: v}), any: true},
    {k: 'prov', label: 'Tỉnh', get: provOf, name: v => v, any: true},
    {k: 'mine', label: 'Mỏ / nhà cung cấp', get: mineOf, name: v => v, any: true},
    {k: 'del', label: 'Điều kiện giao', get: s => s.del || 'không nêu', name: v => v, any: true},
    {k: 'u', label: 'Đơn vị', get: s => s.u, name: unName, show: true},
    {k: 'f', label: 'Kỳ', get: s => s.f, name: v => FQ[v] || v}];
  const dimsVol = [
    {k: 'm', label: 'Chỉ tiêu', get: s => s.m, name: metName},
    {k: 'mt', label: 'Chủng loại', get: s => s.mt, name: v => mtName({mt: v}), any: true},
    {k: 'prov', label: 'Tỉnh', get: provOf, name: v => v, any: true},
    {k: 'mine', label: 'Mỏ', get: mineOf, name: v => v, any: true},
    {k: 'u', label: 'Đơn vị', get: s => s.u, name: unName, show: true},
    {k: 'f', label: 'Kỳ', get: s => s.f, name: v => FQ[v] || v}];
  const dimsCo = extra => [
    {k: 'tk', label: 'Doanh nghiệp', get: s => s.tk, name: v => v, any: true},
    {k: 'm', label: 'Chỉ tiêu', get: s => s.m, name: metName},
    ...extra,
    {k: 'mine', label: 'Mỏ', get: mineOf, name: v => v, any: true},
    {k: 'u', label: 'Đơn vị', get: s => s.u, name: unName, show: true},
    {k: 'f', label: 'Kỳ', get: s => s.f, name: v => FQ[v] || v}];
  const PRICE_LEAD = 'Giá công bố của Sở Xây dựng là giá tham khảo theo văn bản, không phải giá giao dịch; mỗi mỏ, nhà cung cấp, quy cách, điều kiện giao, VAT, đơn vị là một chuỗi riêng, không nối, không lấy trung bình. Đ/m³ và đ/tấn không quy đổi. Tháng văn bản không in giá để trống.';
  const priceTitle = grp => ({shown, all, u, sel}) => {
    const types = [...new Set(shown.map(mtName))];
    return [`${metName(shown[0].m)} ${types.length === 1 ? types[0].toLowerCase() : grp} (${unName(u)})`, sel.prov !== '*' ? sel.prov : [...new Set(shown.map(provOf))].slice(0, 3).join(', ') + (new Set(all.map(provOf)).size > 3 ? '…' : '')];
  };
  const volTitle = grp => ({shown, u}) => [`${metName(shown[0].m)} ${grp} (${unName(u)})`, [...new Set(shown.map(provOf))].slice(0, 3).join(', ')];

  /* ---------- các mục ---------- */
  const industry = ALL.filter(s => !s.tk), company = ALL.filter(s => s.tk);
  const stoneVol = industry.filter(s => s.g === 'STONE' && VOL(s.m)), stonePrice = industry.filter(s => s.g === 'STONE' && PRICE.has(s.m));
  const sandVol = industry.filter(s => s.g === 'SAND' && VOL(s.m)), sandPrice = industry.filter(s => s.g === 'SAND' && PRICE.has(s.m));
  const coVol = company.filter(s => VOL(s.m)), coPrice = company.filter(s => PRICE.has(s.m)), coFin = company.filter(s => !VOL(s.m) && !PRICE.has(s.m));

  const cStoneVol = explorer({key: 'xd-stn-svol', list: stoneVol, dims: dimsVol, title: volTitle('đá xây dựng'), lead: 'Sản lượng theo số cơ quan quản lý hoặc thống kê công bố; mỗi tỉnh, mỏ, chỉ tiêu (khai thác, sản xuất, tiêu thụ, công suất cấp phép) là một chuỗi riêng, không cộng, không quy đổi m³ ↔ tấn.'});
  const cStonePrice = explorer({key: 'xd-stn-sprice', list: stonePrice, dims: dimsPrice, init: {mt: 'da_1x2'}, title: priceTitle('đá xây dựng'), lead: PRICE_LEAD});
  const cSandVol = explorer({key: 'xd-stn-cvol', list: sandVol, dims: dimsVol, title: volTitle('cát'), lead: 'Mỗi tỉnh, mỏ, chỉ tiêu là một chuỗi riêng, không cộng, không quy đổi m³ ↔ tấn.'});
  const cSandPrice = explorer({key: 'xd-stn-cprice', list: sandPrice, dims: dimsPrice, init: {mt: 'cat_be_tong'}, title: priceTitle('cát'), lead: PRICE_LEAD});
  const cCoVol = explorer({key: 'xd-stn-covol', list: coVol, pin: ['tk'], dims: dimsCo([]), title: ({shown, sel, u}) => [`${metName(shown[0].m)} đá của ${sel.tk !== '*' ? sel.tk : [...new Set(shown.map(s => s.tk))].join(', ')} (${unName(u)})`, 'số doanh nghiệp công bố trong BCTN, BCTC'],
    lead: 'Số doanh nghiệp tự công bố (báo cáo thường niên, thuyết minh BCTC). Mỗi doanh nghiệp, mỏ, chỉ tiêu là một chuỗi riêng; "Toàn công ty" là dòng tổng doanh nghiệp in, không phải tổng các mỏ do trang cộng. Năm doanh nghiệp in đơn vị khác (m³/tấn) là chuỗi khác.'});
  const cCoPrice = explorer({key: 'xd-stn-coprice', list: coPrice, pin: ['tk'], dims: dimsCo([]), title: ({shown, u}) => [`Giá bán bình quân doanh nghiệp công bố (${unName(u)})`, [...new Set(shown.map(s => s.tk))].join(', ')], lead: 'Chỉ số giá doanh nghiệp tự in trong báo cáo; trang không tự chia doanh thu cho sản lượng.'});
  const cCoFin = explorer({key: 'xd-stn-cofin', list: coFin, pin: ['tk'], dims: dimsCo([{k: 'mt', label: 'Mảng', get: s => s.mt, name: v => mtName({mt: v}), any: true}]),
    title: ({shown, sel, u}) => [`${metName(shown[0].m)} của ${sel.tk !== '*' ? sel.tk : [...new Set(shown.map(s => s.tk))].join(', ')} (${unName(u)})`, 'thuyết minh BCTC, báo cáo thường niên'],
    lead: 'Mảng theo đúng tên doanh nghiệp trình bày trong thuyết minh (VLB đổi định nghĩa "đất đá" từ 2026 → hai chuỗi, không nối). Số lũy kế từ đầu năm là chuỗi riêng, không trừ ra quý. Bộ phận cho thuê KCN của KSB hiện để so sánh với bộ phận khoáng sản.'});

  // Chart cũ do xd-frame.js dựng: WiData 1×2 (chưa xác minh) và BCTC (biên gộp, doanh thu).
  const wiPanel = pane.querySelector('#xd-stone-p'), finPanel = pane.querySelector('#xd-stone-m');
  const wiCard = wiPanel?.querySelector('.card');
  const finCards = finPanel ? [...finPanel.querySelectorAll('.card')] : [];

  const WI_NOTE = 'WiData không nêu tỉnh, mỏ, điều kiện giao, VAT và ngày công bố từng điểm; chưa đối chiếu được văn bản Sở gốc nên các đoạn đi ngang không xác nhận được là văn bản tháng đó in lại cùng giá. Chỉ để tham khảo, không dùng để kết luận xu hướng.';
  const noPrice = el('p', 'pp-gap data-gap', 'Chưa có chuỗi giá đá đã xác minh theo tỉnh, mỏ (đang thu thập công bố giá của các Sở Xây dựng). Chart dưới là chuỗi WiData chưa xác minh.');
  const sections = [
    ['svol', 'Sản lượng đá', [cStoneVol && panel('stn-svol', 'Sản lượng đá xây dựng đang tăng hay giảm, ở tỉnh nào?', [cStoneVol])]],
    // Chart có bộ lọc chiếm cả hàng; chart WiData (chưa xác minh) ở mục riêng bên dưới.
    ['sprice', 'Giá đá', [cStonePrice ? panel('stn-sprice', 'Giá đá công bố đang tăng hay đi ngang, ở tỉnh, mỏ nào?', [cStonePrice]) : null,
      wiCard && panel('stn-swi', cStonePrice ? 'Chuỗi đá 1×2 của WiData (chưa xác minh tỉnh, mỏ) đi thế nào?' : 'Giá đá công bố đang tăng hay đi ngang?', cStonePrice ? [wiCard] : [noPrice, wiCard])]],
    ['cvol', 'Sản lượng cát', [cSandVol && panel('stn-cvol', 'Sản lượng cát đang tăng hay giảm, ở tỉnh nào?', [cSandVol])]],
    ['cprice', 'Giá cát', [cSandPrice && panel('stn-cprice', 'Giá cát công bố đang tăng hay đi ngang, ở tỉnh nào?', [cSandPrice])]],
    ['co', 'Hoạt động doanh nghiệp khai thác đá', [
      cCoVol && panel('stn-covol', 'Sản lượng đá của từng doanh nghiệp, từng mỏ thay đổi ra sao?', [cCoVol]),
      cCoPrice && panel('stn-coprice', 'Giá bán bình quân doanh nghiệp công bố đang ở mức nào?', [cCoPrice]),
      cCoFin && panel('stn-cofin', 'Doanh thu mảng đá của doanh nghiệp đang tăng hay giảm?', [cCoFin]),
      finCards.length && panel('stone-m', 'Biên gộp VLB, KSB, DHA đang cải thiện hay thu hẹp?', finCards)]]
  ].map(([id, l, ps]) => [id, l, ps.filter(Boolean)]).filter(x => x[2].length);
  if (wiCard) {
    wiCard.querySelector('.pw-src-note')?.remove();
    const d = el('details', 'note-icon'); d.innerHTML = `<summary>ⓘ Lưu ý dữ liệu</summary><div>${esc(WI_NOTE)}</div>`; wiCard.append(d);
    const sp = sections.flatMap(x => x[2]).find(n => n.id === 'xd-stn-sprice'); if (sp) sp.id = 'xd-stone-p'; // giữ link cũ ?g=stone-p
  }

  /* ---------- ô số: chỉ tiêu thật, không trung vị tự tính ---------- */
  const tile = (l, s, go) => { const i = lastVal(s); if (i < 0) return ''; const P = span(s.f, s.p0, s.p1); let j = i - 1; while (j >= 0 && !fin(s.v[j])) j--;
    return `<div class="kpi pp-kpi xd-db" role="link" tabindex="0" data-stn-jump="${go}"><div class="label l">${esc(l)}</div><div class="value v">${nf(s.v[i], /billion/.test(s.u) ? 1 : 0)}<small> ${esc(unName(s.u))}</small></div><div class="delta">${j >= 0 ? `kỳ trước ${nf(s.v[j], 0)} (${pL(s.f, P[j])})` : ''}</div><div class="sub s">${pL(s.f, P[i])} · ${esc(s.src.at(-1)?.[0] || '')}</div></div>`; };
  const pickTop = l => l.filter(s => s.tier !== 'C').sort(byQuality)[0];
  const tiles = [];
  const sp = pickTop(stonePrice); if (sp) tiles.push(tile(`${mtName(sp)} ${provOf(sp)}${has(sp.mine) ? ', ' + sp.mine : ''} (${metName(sp.m).toLowerCase()})`, sp, 'xd-stone-p'));
  const cp = pickTop(sandPrice); if (cp) tiles.push(tile(`${mtName(cp)} ${provOf(cp)} (${metName(cp.m).toLowerCase()})`, cp, 'xd-stn-cprice'));
  const sv = pickTop(stoneVol); if (sv) tiles.push(tile(`${metName(sv.m)} đá ${provOf(sv)}`, sv, 'xd-stn-svol'));
  // Sản lượng đá toàn công ty (dòng tổng doanh nghiệp in), kỳ mới nhất.
  const coTot = coVol.filter(s => mineOf(s) === 'Toàn công ty' && s.mt === 'da_xay_dung_tong').sort((a, b) => (a.p1 < b.p1 ? 1 : a.p1 > b.p1 ? -1 : b.n - a.n));
  [...new Map(coTot.slice().reverse().map(s => [s.tk, s])).values()].sort((a, b) => (a.p1 < b.p1 ? 1 : -1)).slice(0, 4 - tiles.length - 1).forEach(s => tiles.push(tile(`${metName(s.m)} đá ${s.tk}`, s, 'xd-stn-covol')));
  const kp = pane.querySelector(':scope > .pp-kpis') || el('section', 'grid kpis pp-kpis');
  kp.querySelectorAll('.kpi').forEach(k => { if (!/Biên gộp/.test(k.textContent)) k.remove(); });
  kp.insertAdjacentHTML('afterbegin', tiles.join(''));
  const jump = e => { const k = e.target.closest('[data-stn-jump]'); if (!k || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); e.stopPropagation(); document.getElementById(k.dataset.stnJump)?.scrollIntoView({block: 'start', behavior: 'instant'}); };
  kp.addEventListener('click', jump, true); kp.addEventListener('keydown', jump, true);

  /* ---------- độ phủ dữ liệu ---------- */
  const T = D.counts?.tiers || {};
  const cov = el('details', 'note-icon'); cov.id = 'xd-stn-cov';
  const grpTxt = (name, l) => l.length ? `<li><b>${esc(name)}</b>: ${l.length} chuỗi (A ${l.filter(s => s.tier === 'A').length}, B ${l.filter(s => s.tier === 'B').length}, C ${l.filter(s => s.tier === 'C').length})</li>` : `<li><b>${esc(name)}</b>: chưa có chuỗi</li>`;
  cov.innerHTML = `<summary>ⓘ Độ phủ dữ liệu của tab</summary><div><ul style="margin:0;padding-left:18px">
    ${grpTxt('Sản lượng đá (cơ quan quản lý, thống kê)', stoneVol)}${grpTxt('Giá đá công bố', stonePrice)}${grpTxt('Sản lượng cát', sandVol)}${grpTxt('Giá cát công bố', sandPrice)}${grpTxt('Doanh nghiệp: sản lượng', coVol)}${grpTxt('Doanh nghiệp: doanh thu theo mảng', coFin)}
    <li>Nhóm: A = tháng, ≥36 kỳ có số, độ phủ ≥90% trong khoảng riêng của chuỗi; B = tháng 12–35 kỳ hoặc quý ≥8 kỳ; C = còn lại. Toàn tab: A ${T.A || 0}, B ${T.B || 0}, C ${T.C || 0}.</li>
    ${D.counts?.conflicts || D.counts?.review ? `<li>${nf((D.counts.conflicts || 0) + (D.counts.review || 0))} kỳ hai nguồn lệch số hoặc lệch chỉ tiêu: để trống tới khi đối chiếu văn bản gốc.</li>` : ''}
    ${LOOSE.length ? `<li>Điểm rời, chưa đưa vào chuỗi: ${LOOSE.map(l => `${esc(l.tk ? l.tk + ' ' : '')}${esc(mtName(l))} (${esc(metName(l.m))}, ${l.n} kỳ ${esc(pL(l.f, l.p0))}–${esc(pL(l.f, l.p1))}): ${esc(l.why || 'không nêu lý do')}`).join('; ')}.</li>` : ''}
    <li>Chart WiData 80968 (đá 1×2): nguồn không nêu tỉnh, mỏ; chưa xác minh, không tính vào các nhóm trên.</li>
  </ul></div>`;

  /* ---------- gắn vào trang ---------- */
  const keep = new Set([wiCard, ...finCards].filter(Boolean));
  [...pane.children].forEach(n => { if (!n.matches('.pp-head, .pp-kpis')) n.remove(); });
  keep.forEach(c => c.hidden = false);
  const flow = el('nav', 'pp-flow'); flow.setAttribute('aria-label', 'Các mục');
  sections.forEach(([id, l], i) => { if (i) flow.append(el('span', 'pp-flow-ar', '→')); const b = el('button', 'pp-flow-s', `<small>${String(i + 1).padStart(2, '0')}</small><b>${esc(l)}</b>`); b.type = 'button'; b.dataset.xdJump = 'xd-st-stn-' + id; flow.append(b); });
  const body = []; sections.forEach(([id, l, ps], i) => body.push(stage('stn-' + id, String(i + 1).padStart(2, '0'), l), ...ps));
  if (!kp.isConnected) pane.querySelector('.pp-head')?.after(kp);
  if (!kp.children.length) kp.remove();
  pane.append(flow, ...body, cov);
  const pre = (pane.querySelector('.pp-head .pp-k')?.textContent || '3').replace(/^0+/, '') || '3';
  let k = 0; pane.querySelectorAll('.pp-panel .pp-num').forEach(n => { n.textContent = `${pre}.${++k}`; });
  // Ngày dữ liệu mới nhất: từ chính các chuỗi của tab (kỳ cuối có số), giữ phần BCTC của xd-frame.js.
  const as = pane.querySelector('.pp-asof');
  if (as) {
    const lastP = l => { let b = null; l.forEach(s => { const i = lastVal(s); if (i >= 0) { const p = span(s.f, s.p0, s.p1)[i]; if (!b || p > b[0]) b = [p, s.f]; } }); return b ? pL(b[1], b[0]) : null; };
    const L = [['giá đá', lastP(stonePrice)], ['giá cát', lastP(sandPrice)], ['sản lượng', lastP([...stoneVol, ...sandVol])], ['doanh nghiệp', lastP(company)]].filter(x => x[1]).map(x => x.join(' '));
    const bctc = (as.textContent.match(/BCTC [^·]+/) || [])[0];
    as.textContent = 'Dữ liệu mới nhất: ' + [...L, bctc && bctc.trim()].filter(Boolean).join(' · ');
  }
}
const run = () => { try { build(); } catch (e) { console.error('[xd-stone]', e); } };
if (window.SectorBoot) SectorBoot.add(960, run); else document.addEventListener('DOMContentLoaded', run);
})();
