/* Bán lẻ › Bức tranh ngành › Bán lẻ hiện đại & điện máy: chuỗi giá trị bán lẻ ICT Việt Nam (01/12/2026, theo slide FinSuccess, số 2025).
   Dữ liệu: window.RETAIL_ICT (data/retail-ict.js ← scripts/build_retail_ict.py ← data/retail/ict/metrics.json). Kỳ mới nhất tự chọn;
   chỉ tiêu data_status = unavailable hoặc value null không hiện. Không số cửa hàng bán lẻ, không ảnh, không nhận định. */
(() => {
'use strict';
const D = window.RETAIL_ICT; if (!D?.metrics || document.body.dataset.pkg) return;
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '';
const M = D.metrics;
const pick = (id, per) => M.filter(m => m.metric_id === id && (!per || m.period === per));
const periods = id => [...new Set(pick(id).map(m => m.period))];
const latestYear = id => periods(id).filter(p => /^\d{4}$/.test(p)).sort().at(-1);
const NAVY = '#1D2678', RED = '#C0232F', GREY = '#9AA3B5';
const TONES = ['#1D2678', '#4A57B8', '#8D96D6', '#C9CDEB', '#9AA3B5', '#D9DCE6'];
const TAG = {preliminary: 'sơ bộ', estimated: 'ước tính', implied: 'tính ngược', latest_disclosed: 'công bố gần nhất', unverified: 'chưa xác minh đủ'};
const tag = s => TAG[s] ? `<em class="ict-tag" title="Trạng thái dữ liệu: ${esc(TAG[s])}">${esc(TAG[s])}</em>` : '';
const tip = m => [m.entity, fin(m.value) ? nf(m.value, m.unit === 'tỷ USD' ? 2 : 0) + ' ' + (m.unit || '') : '', fin(m.share) ? nf(m.share, 1) + '%' : '', m.period, m.source_name, TAG[m.data_status] || '', m.scope || '', m.notes || ''].filter(Boolean).join(' · ');

function donut(parts, center, sub) {
  // parts: [{name, pct, color, title}]
  let a0 = -Math.PI / 2; const R = 44, r = 28, C = 50, tot = parts.reduce((a, p) => a + p.pct, 0) || 1;
  const arcs = parts.map(p => { const a1 = a0 + 2 * Math.PI * p.pct / tot, big = a1 - a0 > Math.PI ? 1 : 0, P = (rad, a) => (C + rad * Math.cos(a)).toFixed(2) + ',' + (C + rad * Math.sin(a)).toFixed(2);
    const s = `<path d="M${P(R, a0)}A${R},${R} 0 ${big} 1 ${P(R, a1)}L${P(r, a1)}A${r},${r} 0 ${big} 0 ${P(r, a0)}Z" fill="${p.color}"><title>${esc(p.title)}</title></path>`; a0 = a1; return s; }).join('');
  return `<div class="ict-donut"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(center + ' ' + (sub || ''))}">${arcs}<text x="50" y="${sub ? 49 : 54}" text-anchor="middle" class="c">${esc(center)}</text>${sub ? `<text x="50" y="61" text-anchor="middle" class="s">${esc(sub)}</text>` : ''}</svg>
    <ul>${parts.map(p => `<li title="${esc(p.title)}"><i style="background:${p.color}"></i><span>${esc(p.name)}</span><b>${nf(p.pct, p.pct % 1 ? 1 : 0)}%</b></li>`).join('')}</ul></div>`;
}

function supplier() {
  const y = latestYear('imp_phone_total'), cur = pick('imp_phone_total', y)[0], prev = pick('imp_phone_total', String(+y - 1))[0];
  const hist = pick('imp_phone_total').filter(m => /^\d{4}$/.test(m.period)).sort((a, b) => a.period < b.period ? -1 : 1);
  const orig = pick('imp_phone_by_origin', y), cn = orig.find(m => m.entity === 'Trung Quốc');
  const yoy = cur && prev ? (cur.value / prev.value - 1) * 100 : null, mx = Math.max(...hist.map(h => h.value));
  const bars = `<div class="ict-bars" role="img" aria-label="Kim ngạch nhập khẩu theo năm">${hist.map(h => `<div title="${esc(tip(h))}"><i style="height:${(h.value / mx * 100).toFixed(1)}%;background:${h.period === y ? NAVY : '#B9C1D0'}"></i><small>${h.period.slice(2)}</small></div>`).join('')}</div>`;
  const brands = [['Smartphone', 'Apple, Samsung, Xiaomi, OPPO, Vivo, Realme, Huawei'], ['Laptop, PC', 'Dell, HP, Lenovo, Asus, Acer, Apple, MSI'], ['Điện tử, điện máy', 'Samsung, LG, Sony, Panasonic, Toshiba, Sharp, TCL, Casper'], ['Phụ kiện, thiết bị thông minh', 'Logitech, Anker, JBL, Garmin, Apple, Samsung']];
  return `<section class="ict-box k1"><h4><span>1</span>Nhà cung cấp</h4>
    <div class="ict-kpis"><div title="${esc(tip(cur))}"><small>Nhập khẩu điện thoại và linh kiện ${y}</small><b>${nf(cur.value, 2)}<u>tỷ USD</u></b>${tag(cur.data_status)}</div>
      ${fin(yoy) ? `<div><small>So với ${+y - 1}</small><b>${yoy >= 0 ? '+' : '−'}${nf(Math.abs(yoy), 1)}%</b></div>` : ''}${cn ? `<div title="${esc(tip(cn))}"><small>Từ Trung Quốc</small><b>${nf(cn.share, 0)}%</b></div>` : ''}</div>
    ${bars}
    ${donut(orig.map((m, i) => ({name: m.entity, pct: m.share, color: TONES[i], title: tip(m)})), nf(cur.value, 2), 'tỷ USD')}
    <div class="ict-brands">${brands.map(([g, b]) => `<div><small>${esc(g)}</small><p>${b.split(', ').map(x => `<span>${esc(x)}</span>`).join('')}</p></div>`).join('')}</div>
  </section>`;
}
function distributor() {
  const nets = pick('dist_network').filter(m => m.label), rev = pick('dist_revenue');
  return `<section class="ict-box k2"><h4><span>2</span>Nhà phân phối</h4>
    <div class="ict-cos">${nets.map(n => { const r = rev.find(x => x.entity === n.entity && fin(x.value) && x.data_status !== 'unavailable');
      return `<article title="${esc(tip(n))}"><header><b>${esc(n.entity)}</b>${n.ticker ? `<em>${esc(n.ticker)}</em>` : ''}</header><p>${esc(n.label)}</p>${tag(n.data_status)}
        ${r ? `<div class="ict-sec" title="${esc(tip(r))}"><small>Doanh thu ${r.period} (toàn doanh nghiệp)</small><b>${nf(r.value)} tỷ đồng</b></div>` : ''}</article>`; }).join('')}</div>
  </section>`;
}
function retailer() {
  const y = latestYear('retail_share'), sh = pick('retail_share', y), size = pick('retail_market_size', y)[0];
  const dmx = sh.find(m => /DMX/.test(m.entity)), frt = sh.find(m => /FPT/.test(m.entity)), oth = sh.find(m => /khác/.test(m.entity));
  const cell = (m, col, cls, style) => m ? `<div class="${cls}" style="${style};background:${col}" title="${esc(tip(m))}"><b>${esc(m.entity)}</b><span>${nf(m.value)}%</span></div>` : '';
  const rest = (oth?.value || 0) + (frt?.value || 0);
  const tree = `<div class="ict-tree" role="img" aria-label="Thị phần bán lẻ thiết bị điện tử ${y}">${cell(dmx, NAVY, 'big', `flex:${dmx?.value || 0}`)}<div class="col" style="flex:${rest}">${cell(oth, GREY, '', `flex:${oth?.value || 0}`)}${cell(frt, RED, '', `flex:${frt?.value || 0}`)}</div></div>`;
  const groups = [['Smartphone, ICT', 'Thế Giới Di Động (MWG), FPT Shop (FRT), CellphoneS, Viettel Store, Hoàng Hà Mobile, Di Động Việt, XTmobile'], ['Điện máy', 'Điện Máy Xanh (MWG), Điện Máy Chợ Lớn, Nguyễn Kim, MediaMart, Pico, HC'], ['Chuyên biệt, ủy quyền thương hiệu', 'TopZone, F.Studio by FPT, ShopDunk, Samsung Experience Store']];
  return `<section class="ict-box k3"><h4><span>3</span>Nhà bán lẻ ICT, điện máy</h4>
    ${size ? `<div class="ict-kpis"><div title="${esc(tip(size) + ' · ' + (size.methodology || ''))}"><small>Quy mô thị trường bán lẻ thiết bị điện tử ${y}</small><b>~${nf(Math.round(size.value / 100) * 100)}<u>tỷ đồng</u></b>${tag(size.data_status)}</div></div>` : ''}
    <p class="ict-h">Thị phần bán lẻ thiết bị điện tử ${y} ${tag(dmx?.data_status)}</p>${tree}
    <div class="ict-brands">${groups.map(([g, b]) => `<div><small>${esc(g)}</small><p>${b.split(', ').map(x => `<span>${esc(x)}</span>`).join('')}</p></div>`).join('')}</div>
  </section>`;
}
function channels() {
  const C = [['Chuỗi bán lẻ trực tiếp', 'Thế Giới Di Động, Điện Máy Xanh, FPT Shop, CellphoneS'], ['Cửa hàng ủy quyền thương hiệu', 'TopZone, F.Studio, ShopDunk, Samsung Experience Store'], ['Trung tâm thương mại', 'Vincom, AEON Mall, Lotte Mall'], ['Thương mại điện tử', 'Shopee, Lazada, TikTok Shop, website chính hãng và website nhà bán lẻ']];
  return `<section class="ict-box k4"><h4><span>4</span>Kênh bán hàng</h4>
    <div class="ict-ch" title="Các kênh không loại trừ nhau: một cửa hàng có thể vừa thuộc chuỗi, vừa là cửa hàng ủy quyền, vừa nằm trong trung tâm thương mại">${C.map(([t, d]) => `<div><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div>
  </section>`;
}
function market() {
  const per = periods('phone_brand_share'), size = pick('phone_market_size')[0];
  const sets = per.map(p => ({p, rows: pick('phone_brand_share', p)}));
  const BC = {Samsung: '#1D2678', Apple: '#4A57B8', Xiaomi: '#C0232F', OPPO: '#E07A80', Vivo: '#8D96D6'};
  const draw = p => { const s = sets.find(x => x.p === p) || sets[0]; return donut(s.rows.map(m => ({name: m.entity, pct: m.value, color: BC[m.entity] || GREY, title: tip(m)})), s.p, '') + `<p class="ict-def">${esc(s.rows[0].metric_name)} · ${esc(s.rows[0].source_name)} ${tag(s.rows[0].data_status)}</p>`; };
  return `<section class="ict-box k5"><h4><span>5</span>Thị trường tiêu thụ</h4>
    ${size ? `<div class="ict-kpis"><div title="${esc(tip(size))}"><small>Doanh thu thị trường điện thoại di động ${esc(size.period)}</small><b>${nf(size.value)}<u>tỷ đồng</u></b>${tag(size.data_status)}</div></div>` : ''}
    <p class="ict-h">Thị phần thương hiệu điện thoại</p>
    ${sets.length > 1 ? `<div class="ict-seg" role="group" aria-label="Kỳ dữ liệu">${sets.map((s, i) => `<button type="button" data-p="${esc(s.p)}" aria-pressed="${!i}">${esc(s.p)}</button>`).join('')}</div>` : ''}
    <div class="ict-mk">${draw(sets[0]?.p)}</div>
  </section>`;
}

function render() {
  const host = $('blIct'); if (!host) return;
  host.innerHTML = `<div class="ict">
    <div class="ict-flow">${supplier()}<span class="ict-ar" aria-hidden="true">→</span>${distributor()}<span class="ict-ar" aria-hidden="true">→</span>${retailer()}<span class="ict-ar" aria-hidden="true">→</span>${channels()}<span class="ict-ar" aria-hidden="true">→</span>${market()}</div>
    <div class="ict-bypass" aria-hidden="true"><span>1 → 3: nhà bán lẻ lớn mua trực tiếp từ hãng, không qua nhà phân phối</span></div>
  </div>`;
  host.querySelectorAll('.ict-seg button').forEach(b => b.addEventListener('click', () => {
    host.querySelectorAll('.ict-seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const per = b.dataset.p, rows = pick('phone_brand_share', per), BC = {Samsung: '#1D2678', Apple: '#4A57B8', Xiaomi: '#C0232F', OPPO: '#E07A80', Vivo: '#8D96D6'};
    host.querySelector('.ict-mk').innerHTML = donut(rows.map(m => ({name: m.entity, pct: m.value, color: BC[m.entity] || GREY, title: tip(m)})), per, '') + `<p class="ict-def">${esc(rows[0].metric_name)} · ${esc(rows[0].source_name)} ${tag(rows[0].data_status)}</p>`;
  }));
  const card = host.closest('.card');
  if (card && !card.querySelector(':scope>.pw-src')) {
    // Nhãn nguồn gọn: một tên mỗi nhà xuất bản (link bài đầu tiên); link chi tiết từng số ở bảng Chi tiết dữ liệu và tooltip.
    const short = n => n.split(' – ')[0].split(' (')[0].replace(/^VnEconomy.*/, 'VnEconomy').replace(/ qua VnEconomy$/, '');
    const used = [...M.filter(m => m.data_status !== 'unavailable').reduce((mp, m) => { const k = short(m.source_name); if (!mp.has(k) || (!mp.get(k) && m.source_url)) mp.set(k, m.source_url); return mp; }, new Map()).entries()];
    const n = document.createElement('div'); n.className = 'pw-src';
    n.innerHTML = 'Nguồn: ' + used.map(([name, url]) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name)).join('; ') + '; FISC tổng hợp';
    n.dataset.tidied = n.innerHTML; card.append(n);
  }
  // Bảng chi tiết (nút "Chi tiết dữ liệu"): đủ metadata từng chỉ tiêu.
  if (window.fillTable && $('tbl-bl-ict')) fillTable('tbl-bl-ict', ['Chỉ tiêu', 'Đối tượng', 'Kỳ', 'Giá trị', 'Trạng thái', 'Nguồn', 'Đường dẫn', 'Ghi chú'],
    M.filter(m => m.data_status !== 'unavailable').map(m => [m.metric_name, m.entity + (m.ticker ? ' (' + m.ticker + ')' : ''), m.period,
      m.label || (fin(m.value) ? nf(m.value, m.unit === 'tỷ USD' ? 2 : 0) + ' ' + (m.unit || '') : '') + (fin(m.share) ? ' · ' + nf(m.share, 1) + '%' : ''),
      TAG[m.data_status] || 'công bố', m.source_name + (m.source_publication_date ? ' · ' + m.source_publication_date : ''), m.source_url || '', [m.scope, m.methodology, m.notes].filter(Boolean).join('; ')]));
  // Cột Đường dẫn: hiện tên miền làm chữ của link thay vì in cả URL (URL dài lộ chuỗi như "vn/ai-la…" đọc nhầm thành "n/a").
  $('tbl-bl-ict')?.querySelectorAll('tbody tr').forEach(tr => { const td = tr.children[6], u = td?.textContent.trim(); if (!u || !/^https?:\/\//.test(u)) return;
    let h = u; try { h = new URL(u).hostname.replace(/^www\./, ''); } catch (e) {}
    td.innerHTML = `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u)}">${esc(h)}</a>`; });
}
render();
})();
