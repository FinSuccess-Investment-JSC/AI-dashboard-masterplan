/* Phân bón › 05 NPK & kali › 5.4 Cấu trúc công suất và phân bố nhà máy NPK (04/12/2026, yêu cầu người dùng).
   Thanh ngang xếp chồng: mỗi doanh nghiệp một thanh, mỗi nhà máy một phân đoạn; chế độ "Theo nhà máy" xếp hạng từng nhà máy.
   Dữ liệu: FERT_DATA.plants (data/fertilizer/plants.json, nhập tay có nguồn từng dòng). Công suất thiết kế, không phải sản lượng hay thị phần.
   Công ty mẹ và công ty con: nhà máy chỉ tính một lần ở doanh nghiệp kiểm soát (KVF 100% PVCFC thuộc DCM; các công ty Bình Điền 51% thuộc BFC);
   LAS Lâm Thao đã trừ phần Hải Dương để không cộng trùng (xem plants.json). Nhà máy chưa công bố công suất không vào tổng, chỉ hiện ở drill-down. */
(() => {
'use strict';
const fin = v => typeof v === 'number' && Number.isFinite(v);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '–';
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
// Màu theo doanh nghiệp: BFC teal, LAS xanh dương, DCM vàng đồng; còn lại trung tính.
const COL = {BFC: '#1E8A8E', LAS: '#2938A8', DCM: '#B8801F', DPM: '#5A6682', VAF: '#7A6A9A', NFC: '#8A7F6A', SFG: '#6F8F7B'};
const shade = (c, i, n) => n <= 1 ? c : `color-mix(in srgb, ${c} ${Math.round(100 - i * (46 / (n - 1)))}%, #fff)`;
const host = h => { try { return new URL(h).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

function build(p, o) {
  const P = (window.FERT_DATA && window.FERT_DATA.plants && window.FERT_DATA.plants.plants) || [];
  const rowsAll = P.map(pl => ({pl, np: (pl.products || []).find(x => x.product === 'NPK')})).filter(r => r.np && r.pl.ticker);
  const plants = rowsAll.filter(r => fin(r.np.capacity_kt) && r.np.capacity_kt > 0 && r.np.verification_status !== 'unverified').map(r => ({id: r.pl.id, tk: r.pl.ticker, name: r.pl.plant, owner: r.pl.owner, loc: [r.pl.location, r.pl.province_current].filter(Boolean).join(', '),
    cap: r.np.capacity_kt, rng: fin(r.np.capacity_max_kt) && r.np.capacity_max_kt > r.np.capacity_kt ? `${nf(r.np.capacity_kt)}–${nf(r.np.capacity_max_kt)}` : '', note: r.np.capacity_note || '', src: r.np.source, period: r.pl.period || '', out: r.pl.output_note || ''}));
  const missing = rowsAll.filter(r => !(fin(r.np.capacity_kt) && r.np.capacity_kt > 0 && r.np.verification_status !== 'unverified')).map(r => ({tk: r.pl.ticker, name: r.pl.plant, loc: r.pl.province_current, note: r.np.capacity_note || ''}));
  if (!plants.length) return false;
  const total = plants.reduce((s, x) => s + x.cap, 0);
  const co = {};
  plants.forEach(x => (co[x.tk] ||= {tk: x.tk, items: [], sum: 0}).items.push(x));
  const cos = Object.values(co).map(c => (c.items.sort((a, b) => b.cap - a.cap), c.sum = c.items.reduce((s, x) => s + x.cap, 0), c.items.forEach((x, i) => { x.c = shade(COL[c.tk] || '#7F8AA3', i, c.items.length); x.i = i; }), c)).sort((a, b) => b.sum - a.sum);
  const flat = plants.slice().sort((a, b) => b.cap - a.cap);
  const top3 = cos.slice(0, 3).reduce((s, c) => s + c.sum, 0);
  const ND = (D => (D || []).length)(missing);

  const q = o.panel('·', 'Cấu trúc công suất và phân bố nhà máy NPK');
  const c = o.card('pb-n-cap', 'Công suất sản xuất NPK theo doanh nghiệp và nhà máy', {sub: 'Nghìn tấn/năm · công suất thiết kế, không phải sản lượng · tập dữ liệu theo dõi', cadence: 'event', kind: 'static',
    source: 'FinSuccess tổng hợp từ BCTN, website doanh nghiệp, Petrovietnam, Vinachem (nguồn và kỳ từng nhà máy ở tooltip)',
    note: 'Tỷ trọng là trong tập dữ liệu theo dõi, không phải thị phần toàn ngành. ' + (ND ? `${ND} cơ sở chưa công bố công suất nên không vào tổng. ` : '') + (plants.some(x => x.rng) ? 'Nhà máy có nguồn chưa thống nhất tính theo cận dưới, khoảng ở tooltip. ' : '') + 'Công suất thiết kế, không phải sản lượng.'});
  q.append(c.el);
  const body = c.host; body.classList.add('nc'); body.innerHTML = `<div class="nc-kpis"></div><div class="nc-seg" role="group" aria-label="Chế độ xem"><button type="button" data-m="co" aria-pressed="true">Theo doanh nghiệp</button><button type="button" data-m="pl" aria-pressed="false">Theo nhà máy</button></div><button type="button" class="nc-tb" aria-pressed="false">Bảng</button><div class="nc-chart"></div><div class="nc-drill" hidden></div><div class="nc-ins"></div>`;
  const kp = [['Tổng công suất thiết kế', nf(total), 'nghìn tấn/năm'], ['Số nhà máy', String(plants.length), `có công suất công bố${ND ? ` (+${ND} chưa công bố)` : ''}`],
    ['Doanh nghiệp dẫn đầu', cos[0].tk, `${nf(cos[0].sum)} nghìn tấn · ${nf(cos[0].sum / total * 100, 1)}%`], ['Mức độ tập trung Top 3', nf(top3 / total * 100, 1) + '%', cos.slice(0, 3).map(x => x.tk).join(' · ') + ' (trong tập dữ liệu)']];
  body.querySelector('.nc-kpis').innerHTML = kp.map(([t, v, s]) => `<div class="nc-k"><span>${t}</span><b>${v}</b><em>${s}</em></div>`).join('');
  const chart = body.querySelector('.nc-chart'), drill = body.querySelector('.nc-drill'), seg = body.querySelector('.nc-seg');
  const max = Math.max(...cos.map(x => x.sum), ...flat.map(x => x.cap));
  const step = max > 600 ? 200 : 100, top = Math.ceil(max / step) * step, ticks = []; for (let v = 0; v <= top; v += step) ticks.push(v);
  let mode = 'co', open = null;
  const tipEl = el('div', 'nc-tip'); tipEl.hidden = true; document.body.append(tipEl);
  const tipOf = (x, ctot) => `<b>${esc(x.name)}</b><div><u>Doanh nghiệp</u> ${esc(x.tk)} · ${esc(x.owner || '')}</div><div><u>Địa điểm</u> ${esc(x.loc)}</div><div><u>Công suất thiết kế</u> ${x.rng || nf(x.cap)} nghìn tấn/năm${x.rng ? ' (nguồn chưa thống nhất)' : ''}</div><div><u>% công suất ${esc(x.tk)}</u> ${nf(x.cap / ctot * 100, 1)}%</div><div><u>% tập dữ liệu</u> ${nf(x.cap / total * 100, 1)}%</div><div><u>Nguồn, kỳ</u> ${esc(host(x.src))}${x.period ? ' · ' + esc(x.period) : ''}${x.note ? '<br>' + esc(x.note) : ''}</div>`;
  const place = e => { tipEl.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tipEl.offsetWidth - 8)) + 'px'; tipEl.style.top = Math.max(8, Math.min(e.clientY + 14, innerHeight - tipEl.offsetHeight - 8)) + 'px'; };
  const wire = (n, x, ctot) => { n.addEventListener('mousemove', e => { tipEl.innerHTML = tipOf(x, ctot); tipEl.hidden = false; place(e); }); n.addEventListener('mouseleave', () => { tipEl.hidden = true; }); };
  const axis = `<div class="nc-axis"><span></span><div class="nc-ax"><svg class="chart" width="100%" height="14" role="img" aria-label="Trục công suất, nghìn tấn mỗi năm">${ticks.map(v => `<text x="${v / top * 100}%" y="11" text-anchor="middle">${v}</text>`).join('')}</svg></div><span></span><span></span></div>`;
  const grid = `<div class="nc-grid">${ticks.map(v => `<i style="left:${v / top * 100}%"></i>`).join('')}</div>`;
  c.el.fsCsv = () => [['Doanh nghiệp', 'Nhà máy', 'Chủ sở hữu', 'Địa điểm', 'Công suất thiết kế NPK (nghìn tấn/năm)', '% tập dữ liệu', 'Kỳ số liệu', 'Ghi chú', 'Nguồn'], ...cos.flatMap(co2 => co2.items.map(x => [x.tk, x.name, x.owner || '', x.loc, x.cap, x.cap / total * 100, x.period, x.note, x.src || ''])), ...missing.map(x => [x.tk, x.name, '', x.loc || '', null, null, '', 'Chưa công bố công suất' + (x.note ? ' · ' + x.note : ''), ''])];
  function draw() {
    const items = mode === 'co' ? cos : flat; chart.dataset.m = mode;
    chart.innerHTML = `<div class="nc-head"><span></span><span></span><span>Tổng</span><span>% tập dữ liệu</span></div>` + items.map((it, r) => {
      const tk = mode === 'co' ? it.tk : it.tk, sum = mode === 'co' ? it.sum : it.cap;
      const segs = mode === 'co' ? it.items.map(x => `<i class="nc-s" data-id="${x.id}" style="--w:${x.cap / top * 100}%;background:${x.c}">${nf(x.cap)}</i>`).join('') : `<i class="nc-s" data-id="${it.id}" style="--w:${it.cap / top * 100}%;background:${it.c}">${nf(it.cap)}</i>`;
      const lab = mode === 'co' ? `<b>${esc(tk)}</b><small>${it.items.length} nhà máy</small>` : `<b>${esc(tk)}</b><small>${esc(it.name.replace(/^Nhà máy /, ''))}</small>`;
      return `<div class="nc-row${open === it.tk && mode === 'co' ? ' on' : ''}" data-tk="${esc(it.tk)}" style="--d:${r * 35}ms"><div class="nc-l">${lab}</div><div class="nc-bar">${grid}<div class="nc-seg-wrap">${segs}</div></div><div class="nc-t">${nf(sum)}</div><div class="nc-p">${nf(sum / total * 100, 1)}%</div></div>`;
    }).join('') + axis;
    chart.classList.remove('in'); void chart.offsetWidth; requestAnimationFrame(() => chart.classList.add('in'));
    const byId = Object.fromEntries(plants.map(x => [x.id, x]));
    chart.querySelectorAll('.nc-s').forEach(n => { const x = byId[n.dataset.id]; wire(n, x, co[x.tk].sum); });
    if (mode === 'co') chart.querySelectorAll('.nc-row').forEach(r => r.addEventListener('click', () => openDrill(r.dataset.tk)));
    setTimeout(() => chart.querySelectorAll('.nc-s').forEach(n => { n.classList.toggle('nolab', n.offsetWidth < 34); }), 650);
  }
  function openDrill(tk) {
    if (open === tk) { open = null; drill.hidden = true; chart.querySelectorAll('.nc-row').forEach(r => r.classList.remove('on')); return; }
    open = tk; const cc = co[tk], mis = missing.filter(m => m.tk === tk);
    chart.querySelectorAll('.nc-row').forEach(r => r.classList.toggle('on', r.dataset.tk === tk));
    drill.innerHTML = `<div class="nc-dh"><b>${esc(tk)} · ${cc.items.length} nhà máy · ${nf(cc.sum)} nghìn tấn/năm (${nf(cc.sum / total * 100, 1)}% tập dữ liệu)</b><button type="button" aria-label="Đóng">×</button></div>`
      + `<div class="nc-dl">${cc.items.map(x => `<div class="nc-di"><i style="background:${x.c}"></i><div><b>${esc(x.name)}</b><span>${esc(x.loc)} · ${esc(x.owner || '')}</span>${x.out ? `<span>Sản lượng: ${esc(x.out)}</span>` : ''}<span class="nc-sub">${esc(x.note)}</span></div><em>${nf(x.cap)}<small> nghìn tấn · ${nf(x.cap / cc.sum * 100, 0)}%</small></em></div>`).join('')}`
      + mis.map(m => `<div class="nc-di nc-miss"><i></i><div><b>${esc(m.name)}</b><span>${esc(m.loc || '')}</span><span class="nc-sub">${esc(m.note)}</span></div><em>chưa công bố</em></div>`).join('') + '</div>';
    drill.hidden = false; drill.classList.remove('in'); void drill.offsetWidth; drill.classList.add('in');
    drill.querySelector('button').onclick = () => openDrill(tk);
  }
  const tb = body.querySelector('.nc-tb'), tbl = el('details', 'nc-tbl'); tbl.open = true; tbl.hidden = true;  // details: để trình chia sẻ ảnh không tính bảng này là bảng hiện sẵn chart.after(tbl);
  tbl.innerHTML = `<table><thead><tr><th>Doanh nghiệp</th><th>Nhà máy</th><th>Công suất</th><th>% tập dữ liệu</th></tr></thead><tbody>${cos.flatMap(cc => cc.items).map(x => `<tr><td>${esc(x.tk)}</td><td>${esc(x.name)}</td><td>${nf(x.cap)}</td><td>${nf(x.cap / total * 100, 1)}%</td></tr>`).join('')}${missing.map(m => `<tr class="nc-na"><td>${esc(m.tk)}</td><td>${esc(m.name)}</td><td colspan="2">chưa công bố công suất</td></tr>`).join('')}</tbody></table>`;
  tb.addEventListener('click', () => { const on = tb.getAttribute('aria-pressed') !== 'true'; tb.setAttribute('aria-pressed', String(on)); tbl.hidden = !on; chart.hidden = on; if (on) drill.hidden = true; else if (open) drill.hidden = false; });
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.m === mode) return; mode = b.dataset.m; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (mode !== 'co') { open = null; drill.hidden = true; } draw(); });
  const L = cos[0], big = flat[0], solo = cos.filter(x => x.items.length === 1).sort((a, b) => b.sum - a.sum)[0], net = cos.filter(x => x.items.length > 1).sort((a, b) => b.sum - a.sum)[0];
  body.querySelector('.nc-ins').innerHTML = `${L.tk} dẫn đầu về công suất thiết kế NPK trong tập dữ liệu (<b>${nf(L.sum)}</b> nghìn tấn/năm, ${nf(L.sum / total * 100, 1)}%); Top 3 (${cos.slice(0, 3).map(x => x.tk).join(', ')}) chiếm <b>${nf(top3 / total * 100, 1)}%</b>. Nhà máy đơn lẻ lớn nhất là ${esc(big.name.replace(/^Nhà máy /, ''))} (${esc(big.tk)}, ${nf(big.cap)} nghìn tấn, ${nf(big.cap / total * 100, 1)}%).`
    + (net && solo ? ` ${net.tk} có mạng lưới ${net.items.length} nhà máy (nhà máy lớn nhất chiếm ${nf(net.items[0].cap / net.sum * 100, 0)}% công suất của ${net.tk}), trong khi ${solo.tk} chỉ ghi nhận một nhà máy ${nf(solo.sum)} nghìn tấn. Đây là công suất thiết kế, không phải sản lượng thực tế hay thị phần tiêu thụ.` : ' Đây là công suất thiết kế, không phải sản lượng thực tế hay thị phần tiêu thụ.');
  draw();
  p.append(q); return true;
}
window.FertNpkCap = {build};
})();
