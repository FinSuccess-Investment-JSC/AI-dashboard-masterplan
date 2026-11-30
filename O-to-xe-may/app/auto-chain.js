/* Ô tô – Xe máy · Tổng quan ngành (28/11/2026):
   - 00 Bản đồ ngành (#chAutoChain, thẻ oto-01): sơ đồ chuỗi giá trị 5 khâu + nhánh hậu mãi + nhánh sở hữu vốn VEA + lớp hệ sinh thái.
     Bộ lọc Toàn ngành / Ô tô / Xe máy / Xe điện; chế độ luồng hàng hóa / luồng tiền; bấm mã để sáng các khâu; rê/bấm khâu xem kinh tế học, KPI, rủi ro.
   - 01 Mô hình kiếm tiền (#chAutoModels, thẻ oto-05): 4 mô hình (sản xuất & lắp ráp · đại lý · hậu mãi · sở hữu vốn VEA), mỗi mô hình một hình riêng
     và sơ đồ truyền dẫn cuối mô hình.
   Số: window.AUTO_MODEL (scripts/build_auto_model.py: BCTC hợp nhất VNDirect + data/auto/business-model.json). Thiếu số thì bỏ ô, không ước.
   30/11/2026: 00 dùng ChevronChain (app/value-chain-chevron.js + app/auto-chain-data.js); 01 mỗi mô hình theo trình tự hình riêng → chỉ tiêu chính → diễn biến → truyền dẫn. */
(() => {
'use strict';
if (document.body.dataset.pkg !== 'auto') return;
const AM = window.AUTO_MODEL || {}, F = AM.fin || {}, DOC = AM.doc || {}, FS = AM.fs || {};
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 0) => fin(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const link = ([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n);
const MC = {mfg: '#2938A8', dealer: '#23868a', after: '#a87c00', equity: '#861C52'};
const FSRC = ['BCTC hợp nhất (VNDirect finfo)', FS.url || 'https://dstock.vndirect.com.vn/'];
const fsMeta = () => `tỷ đồng · tải ${esc((FS.captured || '').split('-').reverse().join('/') || '—')}`;

/* ======================= Tooltip ======================= */
let tip;
function tipHtml(title, d, extra) {
  return `<h5>${esc(title)}</h5><dl><dt>Kinh tế học</dt><dd>${esc(d.econ)}</dd><dt>KPI theo dõi</dt><dd>${esc(d.kpi)}</dd><dt>Rủi ro</dt><dd>${esc(d.risk)}</dd>${extra ? `<dt>Doanh nghiệp niêm yết</dt><dd>${extra}</dd>` : ''}</dl>`;
}
function showTip(e, html) {
  if (!tip) { tip = make('div', 'ac-tip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip); }
  tip.innerHTML = html; tip.style.display = 'block'; moveTip(e);
}
function moveTip(e) {
  if (!tip || tip.style.display !== 'block') return;
  const r = tip.getBoundingClientRect(), p = 14;
  let x = e.clientX + p, y = e.clientY + p;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - p;
  if (y + r.height > innerHeight - 8) y = Math.max(8, e.clientY - r.height - p);
  tip.style.left = Math.max(8, x) + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { if (tip) tip.style.display = 'none'; };

/* ======================= 00 Bản đồ ngành =======================
   Phần vẽ: app/value-chain-chevron.js (ChevronChain, dùng chung). Dữ liệu công đoạn, mũi tên, ma trận: app/auto-chain-data.js.
   Ở đây chỉ cấp số thật (BCTC VNDirect, data/auto/business-model.json, ô số tài liệu trong auto-config.js) và liên kết sang 1.1. */
function chainFacts(id, seg) {
  const out = [];
  const rev = (t, y = '2025') => { const r = F[t]?.[y]; if (!r || !fin(r.revenue)) return; out.push({k: `${t} · doanh thu ${y}`, v: nf(r.revenue), u: 'tỷ', s: fin(r.gross) && r.revenue ? `biên gộp ${nf(r.gross / r.revenue * 100, 1)}%` : ''}); };
  const units = t => { const r = DOC.dealer_units?.rows?.[t]; if (r?.['2025']) out.push({k: `${t} · xe bán 2025`, v: nf(r['2025']), u: 'xe', s: r['2024'] ? `${r['2025'] >= r['2024'] ? '+' : '−'}${nf(Math.abs(r['2025'] / r['2024'] - 1) * 100, 1)}% so 2024` : ''}); };
  const v25 = F.VEA?.['2025'] || {}, tmt = DOC.tmt;
  const veaAssoc = () => { if (fin(v25.assoc)) out.push({k: 'VEA · lãi liên doanh 2025', v: nf(v25.assoc), u: 'tỷ', s: v25.pbt ? `${nf(v25.assoc / v25.pbt * 100, 0)}% LNTT hợp nhất` : ''}); };
  const tmtUnits = () => { const u = tmt?.units?.['2025']; if (u && tmt.capacity) out.push({k: 'TMT · xe bán 2025', v: nf(u), u: 'xe', s: `${nf(u / tmt.capacity * 100, 0)}% công suất ${nf(tmt.capacity)} xe/năm`}); };
  const tiles = key => ((window.PKG?.charts || []).find(c => c.id === key)?.items || []);
  if (id === 'mfg') { if (seg !== 'moto') { rev('TMT'); tmtUnits(); } if (seg !== 'ev') veaAssoc(); }
  else if (id === 'dealer') { const ts = seg === 'moto' ? [] : seg === 'ev' ? ['HAX'] : ['HAX', 'SVC', 'CTF']; ts.forEach(t => rev(t)); ts.forEach(t => units(t)); }
  else if (id === 'dist') { if (seg !== 'moto') rev('TMT'); }
  else if (id === 'buyer') {
    const pick = seg === 'moto' ? tiles('motoTiles').slice(0, 2) : seg === 'ev' ? tiles('carTiles').filter(x => /VinFast/.test(x[0])) : tiles('carTiles').filter(x => /VAMA/.test(x[0])).concat(seg === 'all' ? tiles('motoTiles').slice(1, 2) : []);
    pick.forEach(([k, v, s]) => { const m = String(v).match(/^([\d.,]+)\s*(.*)$/); out.push({k, v: m ? m[1] : v, u: m ? m[2] : '', s}); });
  }
  else if (id === 'after') {
    const ts = seg === 'moto' ? [] : seg === 'ev' ? ['HAX'] : ['HAX', 'SVC', 'CTF'];
    ts.forEach(t => { const m = DOC.dealer_mix?.[t]; if (!m?.revenue) return; const R = m.revenue, tot = R.vehicles + R.service + (R.other || 0), G = m.gross, gt = G ? G.vehicles + G.service + (G.other || 0) : 0;
      out.push({k: `${t} · dịch vụ, phụ tùng ${m.period}`, v: nf(R.service / tot * 100, 1), u: '% doanh thu', s: gt ? `${nf(G.service / gt * 100, 1)}% lãi gộp` : ''}); });
  }
  else if (id === 'own' || id === 'tk:VEA') {
    veaAssoc();
    const dv = DOC.vea?.dividends_by_jv, y = dv ? Object.keys(dv.rows).filter(k => /^\d{4}$/.test(k)).sort().at(-1) : null;
    if (y) out.push({k: `Cổ tức tiền nhận ${y}`, v: nf(dv.rows[y].reduce((a, b) => a + (b || 0), 0)), u: 'tỷ', s: dv.cols.map((c, i) => `${c} ${nf(dv.rows[y][i])}`).join(' · ')});
    const d = (DOC.vea?.dps?.rows || []).at(-1); if (d) out.push({k: `VEA trả cổ tức NTC ${d.fy}`, v: nf(d.dps), u: 'đ/cp', s: `~${nf(d.total)} tỷ · chi ${d.paid}`});
  }
  else if (id.startsWith('tk:')) { const t = id.slice(3); rev(t); if (t === 'TMT') tmtUnits(); units(t); }
  return out;
}
function chainMap(host) {
  const spec = window.AUTO_CHAIN_SPEC; if (!spec || !window.ChevronChain) return;
  host.className = ''; host.innerHTML = '';
  const v25 = F.VEA?.['2025'] || {}, dv = DOC.vea?.dividends_by_jv;
  const dy = dv ? Object.keys(dv.rows).filter(k => /^\d{4}$/.test(k)).sort().at(-1) : null;
  const dsum = dy ? dv.rows[dy].reduce((a, b) => a + (b || 0), 0) : null;
  const jv = DOC.vea?.jv || [];
  const ownership = jv.length && fin(v25.assoc) && fin(dsum) ? {
    holder: 'VEA', sub: 'Tổng Công ty Máy động lực và Máy nông nghiệp Việt Nam',
    children: jv.map(j => ({name: j.name, short: j.short, pct: j.pct, seg: j.seg, note: j.note.split(' · ')[0]})),
    acc: {label: 'Lãi liên doanh ghi nhận 2025', value: nf(v25.assoc) + ' tỷ'},
    cash: {label: `Cổ tức tiền nhận ${dy}`, value: nf(dsum) + ' tỷ'},
    note: `Lãi liên doanh = lợi nhuận sau thuế liên doanh × tỷ lệ sở hữu, ghi vào lợi nhuận hợp nhất VEA (phương pháp vốn chủ sở hữu); doanh thu bán xe của liên doanh không vào doanh thu VEA. Tiền chỉ về khi liên doanh chia cổ tức. Hai số là hai dòng khác bản chất (kế toán và tiền), không cộng. Ford VN sở hữu gián tiếp qua Diesel Sông Công (công ty con 100%).`
  } : null;
  ChevronChain.mount(host, spec, {ownership, facts: chainFacts, onModel: k => openModel(k)});
  const card = host.closest('.card');
  if (card && !card.querySelector(':scope>.pw-src')) {
    const mix = Object.values(DOC.dealer_mix || {}).map(m => m.source).filter(Boolean);
    card.append(make('div', 'pw-src', `Nguồn: FinSuccess tổng hợp; ${link(FSRC)}; ${link(DOC.vea?.jv_source || ['VEA · Báo cáo thường niên 2024', ''])} (tỷ lệ sở hữu, ${esc(DOC.vea?.jv_period || '')}); ${dv ? link(dv.source) + ' (cổ tức theo liên doanh)' : ''}${DOC.tmt?.source ? '; ' + link(DOC.tmt.source) : ''}; ${mix.map(link).join('; ')}; VAMA, VAMM, VinFast (ô số Bức tranh ngành)`));
    card.dataset.refreshStatus = 'loaded';
  }
}

/* ======================= Chart SVG nhỏ ======================= */
const NS = 'http://www.w3.org/2000/svg';
function niceMax(v) { if (v <= 0) return 1; const m = Math.pow(10, Math.floor(Math.log10(v))), n = v / m; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * m; }
// Bề rộng hệ tọa độ theo khung thật (chữ không co quá nhỏ trên mobile); khung ẩn thì ước theo cửa sổ.
const cw = host => Math.round(Math.max(340, Math.min(600, host.clientWidth || host.closest('.ac')?.clientWidth || innerWidth - 60)));
function bindTip(svg) {
  svg.querySelectorAll('[data-tip]').forEach(el => {
    el.addEventListener('pointerenter', e => { const [t, ...rows] = el.dataset.tip.split('|'); showTip(e, `<h5>${esc(t)}</h5>${rows.map(r => `<div>${esc(r)}</div>`).join('')}`); });
    el.addEventListener('pointermove', moveTip); el.addEventListener('pointerleave', hideTip);
  });
}
// Cột nhóm (hoặc chồng) + đường % trục phải (tùy chọn).
function combo(host, o) {
  const W = cw(host), H = o.h || 230, pl = 44, pr = o.line ? 40 : 10, pt = 16, pb = 26, pw = W - pl - pr, ph = H - pt - pb, n = o.cats.length;
  const vals = o.stack ? o.cats.map((_, i) => o.bars.reduce((s, b) => s + Math.max(0, b.values[i] || 0), 0)) : o.bars.flatMap(b => b.values.filter(fin));
  const mins = o.bars.flatMap(b => b.values.filter(fin)).filter(v => v < 0);
  const hiV = Math.max(...vals, 1) * 1.08, loV = mins.length ? Math.min(...mins) * 1.1 : 0, step = niceMax((hiV - loV) / 4);
  const max = Math.ceil(hiV / step) * step, min = Math.floor(loV / step) * step;
  const y = v => pt + ph * (max - v) / (max - min);
  let s = '';
  for (let v = min; v <= max + step / 2; v += step) s += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end">${nf(v)}</text>`;
  if (min < 0) s += `<line class="axis" x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}"/>`;
  const band = pw / n, nb = o.stack ? 1 : o.bars.length, bw = Math.min(26, band * .7 / nb);
  let lmin = 0, lmax = 1, ly = () => 0;
  if (o.line) { const lv = o.line.values.filter(fin); lmin = Math.min(0, Math.floor(Math.min(...lv) / 5) * 5); lmax = Math.max(5, Math.ceil(Math.max(...lv) / 5) * 5); ly = v => pt + ph * (lmax - v) / (lmax - lmin);
    for (let k = 0; k <= 4; k++) { const v = lmin + (lmax - lmin) * k / 4; s += `<text x="${W - pr + 6}" y="${ly(v) + 3}">${nf(v)}%</text>`; } }
  o.cats.forEach((c, i) => {
    const cx = pl + band * i + band / 2; let acc = 0;
    const rows = [c];
    o.bars.forEach((b, j) => {
      const v = b.values[i]; if (!fin(v)) return; rows.push(`${b.name}: ${nf(v, o.d || 0)} ${o.unit || ''}`);
      let x, y0, y1;
      if (o.stack) { x = cx - bw / 2; y0 = y(acc); y1 = y(acc + v); acc += v; } else { x = cx - nb * bw / 2 + j * bw; y0 = y(0); y1 = y(v); }
      s += `<rect x="${x + 1}" y="${Math.min(y0, y1)}" width="${Math.max(bw - 2, 2)}" height="${Math.max(Math.abs(y0 - y1), 1)}" rx="2" fill="${b.color}"${b.dash ? ` fill-opacity=".35" stroke="${b.color}" stroke-dasharray="3 2"` : ''}/>`;
    });
    if (o.line && fin(o.line.values[i])) rows.push(`${o.line.name}: ${nf(o.line.values[i], 1)}%`);
    s += `<text x="${cx}" y="${H - 8}" text-anchor="middle">${esc(c)}</text><rect x="${pl + band * i}" y="${pt}" width="${band}" height="${ph}" fill="transparent" data-tip="${esc(rows.join('|'))}"/>`;
  });
  if (o.line) {
    const pts = o.cats.map((_, i) => fin(o.line.values[i]) ? [pl + band * i + band / 2, ly(o.line.values[i])] : null);
    let d = '', pen = false; pts.forEach(p => { if (!p) { pen = false; return; } d += (pen ? ' L' : ' M') + p.join(','); pen = true; });
    s += `<path d="${d}" fill="none" stroke="${o.line.color}" stroke-width="2.2"/>` + pts.map((p, i) => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${o.line.color}" stroke="var(--ac-card)" stroke-width="1.5"/>${i === pts.length - 1 ? `<text class="val" x="${p[0]}" y="${p[1] - 8}" text-anchor="middle" style="fill:${o.line.color}">${nf(o.line.values[i], 1)}%</text>` : ''}` : '').join('');
  }
  const leg = `<div class="ac-leg">${o.bars.map(b => `<span><i style="background:${b.color}${b.dash ? ';opacity:.45' : ''}"></i>${esc(b.name)}</span>`).join('')}${o.line ? `<span><i class="ln" style="background:${o.line.color}"></i>${esc(o.line.name)} (trục phải)</span>` : ''}</div>`;
  host.innerHTML = leg + `<div class="ac-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || '')}">${s}</svg></div>`;
  bindTip(host.querySelector('svg'));
}
// Thác nước: steps [{l, v, kind:'start'|'delta'|'total', c}]
function waterfall(host, steps, o = {}) {
  const W = cw(host), H = o.h || 240, pl = 44, pr = 10, pt = 22, pb = 40, pw = W - pl - pr, ph = H - pt - pb, n = steps.length;
  let run = 0; const segs = steps.map(st => { if (st.kind === 'delta') { const a = run; run += st.v; return {...st, a, b: run}; } run = st.v; return {...st, a: 0, b: st.v}; });
  const all = segs.flatMap(s => [s.a, s.b]), hiV = Math.max(...all) * 1.08, loV = Math.min(0, ...all) * 1.15, step = niceMax((hiV - loV) / 4);
  const max = Math.ceil(hiV / step) * step, min = Math.floor(loV / step) * step;
  const y = v => pt + ph * (max - v) / (max - min);
  let s = '';
  for (let v = min; v <= max + step / 2; v += step) s += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end">${nf(v)}</text>`;
  s += `<line class="axis" x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}"/>`;
  const band = pw / n, bw = Math.min(54, band * .62);
  segs.forEach((g, i) => {
    const x = pl + band * i + (band - bw) / 2, y0 = y(Math.max(g.a, g.b)), y1 = y(Math.min(g.a, g.b));
    const c = g.c || (g.kind === 'delta' ? (g.v < 0 ? '#d1583f' : '#27af95') : '#2938A8');
    s += `<rect x="${x}" y="${y0}" width="${bw}" height="${Math.max(y1 - y0, 1.5)}" rx="2" fill="${c}"${g.ghost ? ' fill-opacity=".18" stroke-dasharray="3 2" stroke="' + c + '"' : ''} data-tip="${esc(g.l + '|' + (g.kind === 'delta' && g.v > 0 ? '+' : '') + nf(g.v, 1) + ' tỷ đồng' + (g.note ? '|' + g.note : ''))}"/>`;
    if (i < n - 1 && !g.ghost) s += `<line x1="${x + bw}" x2="${x + band}" y1="${y(g.b)}" y2="${y(g.b)}" stroke="var(--axis,#b9c1d0)" stroke-dasharray="2 2"/>`;
    s += `<text class="val" x="${x + bw / 2}" y="${y0 - 5}" text-anchor="middle">${g.ghost ? 'đã gồm' : (g.kind === 'delta' && g.v > 0 ? '+' : '') + nf(g.v)}</text>`;
    const w = (band < 62 && g.s ? g.s : g.l).split(' '), half = Math.ceil(w.length / 2);
    s += `<text x="${x + bw / 2}" y="${H - 24}" text-anchor="middle">${esc(w.slice(0, half).join(' '))}</text><text x="${x + bw / 2}" y="${H - 12}" text-anchor="middle">${esc(w.slice(half).join(' '))}</text>`;
  });
  host.innerHTML = `<div class="ac-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'Cầu lợi nhuận')}">${s}</svg></div>`;
  bindTip(host.querySelector('svg'));
}
// Cột 100%: rows [{l, parts:[{k, v, c}]}]
function stack100(host, rows) {
  const W = cw(host), rh = 30, pl = 120, pr = 10, H = rows.length * (rh + 12) + 10, pw = W - pl - pr;
  let s = '';
  rows.forEach((r, i) => {
    const y = 6 + i * (rh + 12), tot = r.parts.reduce((a, p) => a + (p.v > 0 ? p.v : 0), 0); let x = pl;
    s += `<text x="${pl - 8}" y="${y + rh / 2 + 4}" text-anchor="end" class="val">${esc(r.l)}</text>`;
    r.parts.forEach(p => { if (!(p.v > 0) || !tot) return; const w = pw * p.v / tot; s += `<rect x="${x}" y="${y}" width="${w}" height="${rh}" fill="${p.c}" data-tip="${esc(r.l + '|' + p.k + ': ' + nf(p.v / tot * 100, 1) + '% (' + nf(p.v) + ' tỷ)')}"/>`; if (w > 34) s += `<text x="${x + w / 2}" y="${y + rh / 2 + 4}" text-anchor="middle" style="fill:#fff;font-weight:700">${nf(p.v / tot * 100, 0)}%</text>`; x += w; });
  });
  host.innerHTML = `<div class="ac-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cơ cấu 100%">${s}</svg></div>`;
  bindTip(host.querySelector('svg'));
}
const spark = (vals, c) => { const v = vals.filter(fin); if (v.length < 2) return ''; const mx = Math.max(...v), mn = Math.min(0, ...v), W = 120, H = 34, bw = W / vals.length;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${vals.map((x, i) => fin(x) ? `<rect x="${i * bw + 1}" y="${H - (x - mn) / (mx - mn || 1) * (H - 4)}" width="${bw - 2}" height="${(x - mn) / (mx - mn || 1) * (H - 4)}" fill="${c}" opacity="${i === vals.length - 1 ? 1 : .45}"/>` : '').join('')}</svg>`; };

/* ======================= 01 Mô hình kiếm tiền ======================= */
const YEARS = ['2019', '2020', '2021', '2022', '2023', '2024', '2025'];
const g = (t, p, k) => F[t]?.[p]?.[k];
const core = (t, p) => { const r = F[t]?.[p]; return r && [r.gross, r.selling, r.admin].every(fin) ? r.gross - r.selling - r.admin : null; };
const viz = (title, sub, cls = '') => { const v = make('div', 'viz-block ac-v ' + cls); v.innerHTML = `<h4>${esc(title)}</h4><div class="sub">${sub || ''}</div><div class="body"></div>`; return v; };
const srcLine = (v, parts, meta, method) => { v.append(make('div', 'pw-src', 'Nguồn: ' + parts.map(link).join('; ') + (meta ? ' · ' + meta : ''))); if (method) v.append(make('div', 'meth', method)); };
// Mỗi tab mô hình theo một trình tự: 1 Mô hình (hình riêng) → 2 Chỉ tiêu chính → 3 Diễn biến (chart lịch sử) → 4 Truyền dẫn biến số.
const part = (p, no, title, sub) => p.append(make('div', 'ac-part', `<span>${no}</span><b>${esc(title)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}`));
const grid = (p, ...vs) => { const gr = make('div', 'ac-mgrid'); gr.append(...vs.filter(Boolean)); p.append(gr); return gr; };
const tile = (k, v, u, s) => `<div class="ac-tile"><small>${esc(k)}</small><b>${v}<u>${esc(u || '')}</u></b>${s ? `<em>${esc(s)}</em>` : ''}</div>`;
const tiles = (list, cls = '') => `<div class="ac-tiles ${cls}">${list.join('')}</div>`;
const seg = (k, opts, cur) => `<div class="ac-seg" data-k="${k}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${esc(l)}</button>`).join('')}</div>`;
const pickBind = (pick, st, draw) => pick.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.parentElement.dataset.k; st[k] = b.dataset.v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
function trans(rows) {
  const t = make('div', 'ac-trans');
  t.innerHTML = rows.map(([c, m, e, w]) => `<div class="ac-tr"><div class="c">${esc(c)}</div><div class="a" aria-hidden="true">→</div><div class="m">${esc(m)}</div><div class="a" aria-hidden="true">→</div><div class="e">${esc(e)}</div><div class="w">${esc(w)}</div></div>`).join('');
  return t;
}
const transPart = (p, rows) => { part(p, '4', 'Truyền dẫn biến số → lợi nhuận', 'cơ chế kinh tế, không phải dự báo'); p.append(trans(rows)); };
// Cây động lực lợi nhuận: {t, v, u, s, op, drv, kids}.
const ptNode = n => `<li><div class="pt-n${n.root ? ' root' : ''}">${n.op ? `<i class="op">${esc(n.op)}</i>` : ''}<span class="pt-t">${esc(n.t)}</span>${n.v != null ? `<b>${n.v}<u>${esc(n.u || '')}</u></b>` : ''}${n.s ? `<em>${esc(n.s)}</em>` : ''}</div>${n.drv ? `<span class="pt-drv">${esc(n.drv)}</span>` : ''}${n.kids ? `<ul>${n.kids.map(ptNode).join('')}</ul>` : ''}</li>`;

const MODELS = [
  {k: 'mfg', no: '01', t: 'Sản xuất & lắp ráp', who: 'TMT · các hãng xe'},
  {k: 'dealer', no: '02', t: 'Đại lý & phân phối', who: 'HAX · SVC · CTF'},
  {k: 'after', no: '03', t: 'Hậu mãi', who: 'xưởng dịch vụ đại lý, phụ tùng'},
  {k: 'equity', no: '04', t: 'Sở hữu vốn & cổ tức', who: 'VEA'}
];
let openModel = () => {};

function modelsView(host) {
  host.className = 'ac'; host.innerHTML = '';
  const tabs = make('div', 'ac-mtabs'); tabs.setAttribute('role', 'tablist');
  const panes = {};
  MODELS.forEach((m, i) => {
    const b = make('button', 'ac-mtab', `<small>${m.no}</small><b>${esc(m.t)}</b><span>${esc(m.who)}</span>`);
    b.type = 'button'; b.style.setProperty('--mc', MC[m.k]); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(!i)); b.dataset.m = m.k;
    tabs.append(b);
    const p = make('div', 'ac-model' + (i ? '' : ' on')); p.style.setProperty('--mc', MC[m.k]); p.setAttribute('role', 'tabpanel'); panes[m.k] = p;
  });
  host.append(tabs, ...Object.values(panes));
  const built = {};
  const show = k => {
    tabs.querySelectorAll('.ac-mtab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === k)));
    Object.entries(panes).forEach(([kk, p]) => p.classList.toggle('on', kk === k));
    if (!built[k]) { built[k] = true; try { BUILD[k](panes[k]); } catch (e) { console.warn('auto model', k, e); } }
  };
  tabs.addEventListener('click', e => { const b = e.target.closest('.ac-mtab'); if (b) show(b.dataset.m); });
  tabs.addEventListener('keydown', e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const bs = [...tabs.children], i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true'), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; bs[j].focus(); show(bs[j].dataset.m); });
  openModel = k => { const btn = [...document.querySelectorAll('.pp-nav button, .pp-nav a, [data-sub]')].find(x => /model/.test(x.dataset.sub || x.getAttribute('href') || '')); if (btn) btn.click(); else location.hash = 'mt1'; show(k); host.scrollIntoView({behavior: 'smooth', block: 'start'}); };
  const want = new URLSearchParams(location.search).get('model');
  show(MODELS.some(m => m.k === want) ? want : 'mfg');
  const card = host.closest('.card');
  if (card && !card.querySelector(':scope>.pw-src')) { card.append(make('div', 'pw-src', `Nguồn: ${link(FSRC)}; BCTC, báo cáo thường niên doanh nghiệp (ghi ở từng hình)`)); card.dataset.refreshStatus = 'loaded'; }
}

const BUILD = {};
/* 01 Sản xuất & lắp ráp: cây động lực lợi nhuận (công suất, hấp thụ định phí). */
BUILD.mfg = p => {
  const tmt = DOC.tmt, ys = tmt?.units ? Object.keys(tmt.units).sort() : [];
  part(p, '1', 'Cây động lực lợi nhuận', 'TMT · số xe và công suất sử dụng quyết định biên vì định phí dàn trên số xe');
  const v1 = viz('Từ số xe đến lợi nhuận hoạt động', 'tỷ đồng · BCTC hợp nhất năm', 'full');
  const st = {y: ys.at(-1) || '2025'};
  const pick = make('div', 'ac-pick', ys.length > 1 ? seg('y', ys.map(y => [y, 'Năm ' + y]), st.y) : '');
  const box = make('div');
  const draw = () => {
    const y = st.y, r = F.TMT?.[y] || {}, u = tmt?.units?.[y], cap = tmt?.capacity, c = core('TMT', y);
    const util = u && cap ? u / cap * 100 : null;
    const tree = {root: true, t: 'LN hoạt động', v: nf(c, 1), u: 'tỷ', s: r.revenue && fin(c) ? `biên ${nf(c / r.revenue * 100, 1)}%` : '', kids: [
      {t: 'LN gộp', v: nf(r.gross, 1), u: 'tỷ', s: r.revenue ? `biên gộp ${nf(r.gross / r.revenue * 100, 1)}%` : '', kids: [
        {t: 'Doanh thu', v: nf(r.revenue), u: 'tỷ', kids: [
          {t: 'Số xe bán', v: u ? nf(u) : null, u: 'xe', drv: 'nhu cầu, cạnh tranh xe nhập CBU'},
          {t: 'Doanh thu mỗi xe', op: '×', v: u ? nf(r.revenue / u * 1000) : null, u: 'tr.đ', drv: 'cơ cấu dòng xe, giá bán buôn'}]},
        {t: 'Giá vốn', op: '−', v: nf(r.cogs), u: 'tỷ', kids: [
          {t: 'Biến phí: bộ linh kiện CKD, vật tư', drv: 'tỷ giá USD/VND, giá thép'},
          {t: 'Định phí: khấu hao, nhân công nhà máy', op: '+', drv: 'chia cho số xe: xe càng ít, định phí mỗi xe càng cao', kids: [
            {t: 'Công suất sử dụng', v: util != null ? nf(util, 0) : null, u: '%', s: u && cap ? `${nf(u)} / ${nf(cap)} xe` : ''}]}]}]},
      {t: 'Chi phí bán hàng, quản lý', op: '−', v: nf((r.selling || 0) + (r.admin || 0), 1), u: 'tỷ'}]};
    box.innerHTML = `<ul class="pt">${ptNode(tree)}</ul>`;
  };
  pickBind(pick, st, draw); v1.querySelector('.body').append(pick, box); draw();
  srcLine(v1, [tmt?.source, FSRC].filter(Boolean), fsMeta(), 'LN hoạt động = LN gộp − chi phí bán hàng − chi phí quản lý (tự tính). Số xe bán dùng thay sản lượng sản xuất; doanh thu gồm cả phụ tùng, dịch vụ nên doanh thu mỗi xe là xấp xỉ. ' + esc(tmt?.capacity_note || ''));
  grid(p, v1);
  // 2. Chỉ tiêu chính.
  part(p, '2', 'Chỉ tiêu chính');
  const v2 = viz('Công suất, lãi gộp mỗi xe và vốn', 'năm có số xe bán · tỷ đồng, triệu đồng/xe', 'full');
  const r25 = F.TMT?.['2025'] || {};
  const ts = ys.flatMap(y => { const u = tmt.units[y], r = F.TMT?.[y] || {};
    return [tile(`${y} · xe bán / công suất`, nf(u), `xe · ${nf(u / tmt.capacity * 100, 0)}%`, `công suất thiết kế ${nf(tmt.capacity)} xe/năm`), tile(`${y} · lãi gộp mỗi xe`, nf(r.gross / u * 1000, 1), 'tr.đ', `doanh thu mỗi xe ${nf(r.revenue / u * 1000)} tr.đ`)]; });
  ts.push(tile('2025 · hàng tồn kho', nf(r25.inventory), 'tỷ', `vay ngắn hạn ${nf(r25.st_debt)} tỷ`), tile('2025 · CAPEX', nf(r25.capex, 1), 'tỷ', 'tiền chi mua sắm TSCĐ'));
  v2.querySelector('.body').innerHTML = tiles(ts, 'ac-tiles4') + (ys.length ? `<div class="ac-util">${ys.map(y => { const pc = tmt.units[y] / tmt.capacity * 100; return `<div class="row"><span>${y}</span><div class="bar"><i style="width:${Math.min(100, pc)}%"></i></div><b>${nf(pc, 0)}%</b></div>`; }).join('')}<em>Công suất sử dụng = xe bán ÷ công suất thiết kế</em></div>` : '');
  srcLine(v2, [tmt?.source, FSRC].filter(Boolean), fsMeta(), esc(tmt?.units_note || ''));
  grid(p, v2);
  // 3. Diễn biến.
  part(p, '3', 'Diễn biến', 'BCTC hợp nhất năm 2019–2025');
  const L = g('TMT', '2025', 'revenue');
  const v3 = viz('TMT: đòn bẩy hoạt động qua biên gộp', 'tỷ đồng (cột) · % doanh thu (đường)');
  combo(v3.querySelector('.body'), {cats: YEARS, unit: 'tỷ', bars: [{name: 'Doanh thu thuần', color: '#9aa3c7', values: YEARS.map(y => g('TMT', y, 'revenue'))}, {name: 'LN hoạt động (gộp − BH − QL)', color: MC.mfg, values: YEARS.map(y => core('TMT', y))}],
    line: {name: 'Biên gộp', color: '#c29100', values: YEARS.map(y => { const r = F.TMT?.[y]; return r && fin(r.gross) && r.revenue ? r.gross / r.revenue * 100 : null; })}, aria: 'TMT doanh thu, lợi nhuận hoạt động, biên gộp'});
  srcLine(v3, [FSRC], fsMeta(), `Doanh thu ${nf(g('TMT', '2022', 'revenue'))} tỷ (2022), ${nf(L)} tỷ (2025); năm 2024 lãi gộp ${nf(g('TMT', '2024', 'gross'))} tỷ.`);
  const v4 = viz('TMT: vốn lưu động và đầu tư', 'tỷ đồng · số dư cuối năm (tồn kho, vay ngắn hạn) và tiền chi CAPEX trong năm');
  combo(v4.querySelector('.body'), {cats: YEARS, unit: 'tỷ', bars: [{name: 'Hàng tồn kho (tổng)', color: MC.mfg, values: YEARS.map(y => g('TMT', y, 'inventory'))}, {name: 'Vay ngắn hạn', color: '#d1583f', values: YEARS.map(y => g('TMT', y, 'st_debt'))}, {name: 'CAPEX', color: '#59C5C8', values: YEARS.map(y => g('TMT', y, 'capex'))}], aria: 'TMT tồn kho, vay ngắn hạn, CAPEX'});
  srcLine(v4, [FSRC], fsMeta(), 'Hàng tồn kho là tổng (linh kiện, bán thành phẩm, thành phẩm).');
  grid(p, v3, v4);
  transPart(p, [
    ['Tỷ giá USD/VND tăng', 'Giá linh kiện CKD nhập tăng, giá bán buôn khó tăng ngay', 'Biên gộp nhà lắp ráp co lại', 'TMT, các hãng lắp ráp'],
    ['Sản lượng giảm', 'Định phí dàn trên ít xe hơn', 'LN hoạt động giảm nhanh hơn doanh thu (đòn bẩy hoạt động)', 'TMT'],
    ['Xe nhập CBU giá thấp (ASEAN 0%, Trung Quốc)', 'Cạnh tranh trực tiếp với xe lắp ráp cùng phân khúc', 'Áp lực giá bán và thị phần xe lắp ráp', 'TMT, hãng CKD'],
    ['Chuyển dịch sang xe điện', 'Đổi cơ cấu linh kiện (pin, mô-tơ) và thị phần hãng', 'Tác động khác nhau: TMT (xe điện cỡ nhỏ), VEA (liên doanh xe xăng, hybrid), nhà cung cấp lốp, ắc quy', 'TMT · VEA · DRC, CSM, PAC']]);
};

/* 02 Đại lý: vòng vốn lưu động + cầu lợi nhuận. */
function cycle(host, t, y) {
  const r = F[t]?.[y]; if (!r) { host.innerHTML = ''; return; }
  const days = r.cogs ? r.inventory / r.cogs * 365 : null;
  const steps = [['Vay ngắn hạn', `${nf(r.st_debt)} tỷ cuối ${y}`, 1], ['Trả tiền hãng', 'giá bán buôn − chiết khấu', 1], ['Tồn kho xe', `${nf(days)} ngày tồn kho`, 0], ['Bán, giao xe', 'khách trả + ngân hàng giải ngân', 0], ['Thu tiền, trả nợ', 'bắt đầu vòng mới', 1]];
  const cx = 130, cy = 118, R = 84, n = steps.length;
  const pt = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; };
  let s = `<defs><marker id="ac-cy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10z" fill="${MC.dealer}"/></marker></defs><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--ac-line)" stroke-width="8"/>`;
  steps.forEach((st, i) => { const a1 = pt(i)[2] + .3, a2 = pt(i)[2] + 2 * Math.PI / n - .3;
    s += `<path d="M${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} A${R},${R} 0 0 1 ${cx + R * Math.cos(a2)},${cy + R * Math.sin(a2)}" fill="none" stroke="${st[2] ? 'var(--ac-money)' : MC.dealer}" stroke-width="2.2" marker-end="url(#ac-cy)"/>`; });
  steps.forEach((st, i) => { const [x, y0] = pt(i); s += `<circle cx="${x}" cy="${y0}" r="13" fill="${st[2] ? 'var(--ac-money)' : MC.dealer}"/><text x="${x}" y="${y0 + 4}" text-anchor="middle" style="fill:#fff;font-weight:800;font-size:11px">${i + 1}</text>`; });
  const ic = r.gross ? r.interest / r.gross * 100 : null;
  s += `<text x="${cx}" y="${cy - 12}" text-anchor="middle">Lãi vay ${esc(y)}</text><text x="${cx}" y="${cy + 6}" text-anchor="middle" class="val" style="font-size:15px">${nf(r.interest, 1)} tỷ</text><text x="${cx}" y="${cy + 22}" text-anchor="middle">${ic != null ? '= ' + nf(ic, 1) + '% LN gộp' : ''}</text>`;
  host.innerHTML = `<div class="ac-cyc"><div class="ac-chart"><svg viewBox="0 0 260 236" role="img" aria-label="Vòng vốn lưu động đại lý ${esc(t)}">${s}</svg></div><ol class="ac-cyc-l">${steps.map(([a, b, m]) => `<li class="${m ? 'money' : ''}"><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol></div>`;
}
BUILD.dealer = p => {
  part(p, '1', 'Vòng vốn lưu động và cầu lợi nhuận', 'tồn kho xe tài trợ bằng vay ngắn hạn; lợi nhuận trên xe mới mỏng nên lãi vay ăn trực tiếp vào lãi');
  const st = {t: 'SVC', p: '2025'};
  const v1 = viz('Vòng vốn lưu động', 'số dư cuối năm, chi phí trong năm · tiền (xanh lục), hàng (xanh ngọc)');
  const pick1 = make('div', 'ac-pick', seg('t', ['HAX', 'SVC', 'CTF'].map(t => [t, t]), st.t)), host1 = make('div');
  const st1 = {t: st.t}; pickBind(pick1, st1, () => cycle(host1, st1.t, '2025'));
  v1.querySelector('.body').append(pick1, host1); cycle(host1, st1.t, '2025');
  srcLine(v1, [FSRC], fsMeta(), 'Ngày tồn kho = hàng tồn kho cuối năm ÷ giá vốn × 365 (tự tính; tồn kho gồm xe, phụ tùng).');
  const v2 = viz('Cầu lợi nhuận: từ lãi gộp đến lợi nhuận trước thuế', '');
  const pick = make('div', 'ac-pick'), host2 = make('div'), note2 = make('div', 'meth');
  const per = [['2025', 'Năm 2025'], [FS.ytd || '9T/2026', FS.ytd || '9T/2026']].filter(([k]) => ['HAX', 'SVC', 'CTF'].every(t => F[t]?.[k]));
  pick.innerHTML = seg('t', ['HAX', 'SVC', 'CTF'].map(t => [t, t]), st.t) + seg('p', per, st.p);
  const draw2 = () => {
    const r = F[st.t]?.[st.p]; if (!r) return;
    const cb = r.gross - r.selling - r.admin - r.interest;
    v2.querySelector('.sub').innerHTML = `${st.t} · ${st.p} · tỷ đồng · Doanh thu <b>${nf(r.revenue)}</b> − giá vốn <b>${nf(r.cogs)}</b> = LN gộp <b>${nf(r.gross)}</b> (biên ${nf(r.gross / r.revenue * 100, 1)}%)`;
    const B = DOC.dealer_bonus, bonus = B?.rows?.[st.t]?.[st.p];
    const opc = cb + (fin(bonus) ? bonus : 0), rest = r.pbt - opc;
    const steps = [{l: 'LN gộp', s: 'LN gộp', v: r.gross, kind: 'start', c: MC.dealer}];
    if (fin(bonus)) steps.push({l: 'Thưởng từ hãng', s: 'Thưởng', v: bonus, kind: 'delta', c: '#c29100', note: `${B.rows[st.t].label} · ghi ở thu nhập khác, không nằm trong LN gộp`});
    steps.push({l: 'Chi phí bán hàng', s: 'BH', v: -r.selling, kind: 'delta'}, {l: 'Chi phí quản lý', s: 'QL', v: -r.admin, kind: 'delta'}, {l: 'Chi phí lãi vay', s: 'Lãi vay', v: -r.interest, kind: 'delta'},
      {l: 'LNTT từ bán xe, dịch vụ', s: 'LNTT HĐ', v: opc, kind: 'total', c: '#1D2678', note: 'Tự tính = LN gộp' + (fin(bonus) ? ' + thưởng từ hãng' : '') + ' − BH − QL − lãi vay'}, {l: 'Khoản khác', s: 'Khác', v: rest, kind: 'delta', c: '#9aa3c7', note: 'DT tài chính, chi phí tài chính ngoài lãi vay, liên doanh, thu nhập khác còn lại'}, {l: 'LNTT báo cáo', s: 'LNTT', v: r.pbt, kind: 'total', c: '#2938A8'});
    waterfall(host2, steps, {aria: 'Cầu lợi nhuận ' + st.t});
    const chk = (AM.checks || []).find(c => c.ticker === st.t && c.item === 'interest');
    note2.textContent = (fin(bonus) ? `Thưởng, hỗ trợ từ hãng lấy từ thuyết minh thu nhập khác BCTC kiểm toán ${st.p}; bước "Khoản khác" đã trừ phần này nên không cộng hai lần. ${B.note}` : 'BCTC quý không tách thưởng từ hãng; thưởng nằm trong "Khoản khác".') + ' "Khoản khác" gồm doanh thu tài chính, chi phí tài chính ngoài lãi vay, phần lãi liên doanh, thu nhập khác còn lại.' + (chk ? ` ${st.t}: chi phí lãi vay cộng 4 quý ${chk.year} (${nf(chk.sum_quarters)} tỷ) khác số năm (${nf(chk.annual)} tỷ).` : '');
  };
  pickBind(pick, st, draw2);
  v2.querySelector('.body').append(pick, host2, note2); draw2();
  srcLine(v2, [FSRC, ...Object.values(DOC.dealer_mix || {}).map(m => m.source)], fsMeta());
  grid(p, v1, v2);
  // 2. Chỉ tiêu chính.
  part(p, '2', 'Chỉ tiêu chính', 'năm 2025');
  const U = DOC.dealer_units, vg = DOC.dealer_vehicle_gp || {}, B = DOC.dealer_bonus?.rows || {};
  const v3 = viz('Số xe, biên gộp, thưởng từ hãng', 'xe · % · tỷ đồng', 'full');
  const ks = ['HAX', 'SVC', 'CTF'].flatMap(t => {
    const r = F[t]?.['2025'], out = [];
    if (r?.revenue) out.push(tile(`${t} · biên gộp 2025`, nf(r.gross / r.revenue * 100, 1), '%', `doanh thu ${nf(r.revenue)} tỷ`));
    const u = U?.rows?.[t]; if (u?.['2025']) out.push(tile(`${t} · xe bán 2025`, nf(u['2025']), 'xe', `2024: ${nf(u['2024'])} xe · ${u.note}`));
    if (vg[t]?.['2025'] && u?.['2025']) out.push(tile(`${t} · lãi gộp mảng xe mỗi xe`, nf(vg[t]['2025'] / u['2025'] * 1000, 1), 'tr.đ', `2024: ${nf(vg[t]['2024'] / u['2024'] * 1000, 1)} tr.đ · chưa gồm thưởng từ hãng`));
    if (fin(B[t]?.['2025'])) out.push(tile(`${t} · thưởng, hỗ trợ từ hãng 2025`, nf(B[t]['2025'], 1), 'tỷ', `2024: ${nf(B[t]['2024'], 1)} tỷ · ở thu nhập khác`));
    return out; });
  v3.querySelector('.body').innerHTML = tiles(ks, 'ac-tiles4');
  srcLine(v3, [FSRC].concat(U ? Object.values(U.rows).flatMap(r => [r.src, r.src2]) : []).concat([DOC.dealer_mix?.CTF?.source]).filter(Boolean), '', 'Lãi gộp mảng xe mỗi xe = lãi gộp bộ phận xe ÷ số xe bán (tự tính).');
  grid(p, v3);
  // 3. Diễn biến.
  part(p, '3', 'Diễn biến', 'cuối năm 2021–2025');
  const yrs = YEARS.slice(-5), cols = {HAX: MC.mfg, SVC: MC.dealer, CTF: MC.equity};
  const series = f => ['HAX', 'SVC', 'CTF'].map(t => ({name: t, color: cols[t], values: yrs.map(y => f(F[t]?.[y]))}));
  const v4 = viz('Số ngày tồn kho', 'ngày · hàng tồn kho cuối năm ÷ giá vốn × 365');
  combo(v4.querySelector('.body'), {cats: yrs, unit: 'ngày', bars: series(r => r && r.cogs ? r.inventory / r.cogs * 365 : null), aria: 'Số ngày tồn kho HAX, SVC, CTF'});
  srcLine(v4, [FSRC], fsMeta(), 'Tự tính; tồn kho gồm xe và phụ tùng.');
  const v5 = viz('Lãi vay so với lãi gộp', '% · chi phí lãi vay ÷ LN gộp');
  combo(v5.querySelector('.body'), {cats: yrs, unit: '%', d: 1, bars: series(r => r && r.gross ? r.interest / r.gross * 100 : null), aria: 'Lãi vay trên lãi gộp HAX, SVC, CTF'});
  srcLine(v5, [FSRC], fsMeta(), 'Phần lãi gộp dùng để trả lãi vay tài trợ tồn kho (tự tính).');
  const v6 = viz('Vay ngắn hạn cuối năm', 'tỷ đồng', 'full');
  combo(v6.querySelector('.body'), {cats: yrs, unit: 'tỷ', bars: series(r => r?.st_debt), aria: 'Vay ngắn hạn HAX, SVC, CTF', h: 200});
  srcLine(v6, [FSRC], fsMeta());
  grid(p, v4, v5, v6);
  transPart(p, [
    ['Lãi suất tăng', 'Người mua trả góp giảm + chi phí tài trợ tồn kho tăng', 'Doanh số và LN đại lý chịu áp lực kép', 'HAX · SVC · CTF'],
    ['Hãng giảm giá xe', 'Giá bán giảm; xe đã nhập theo giá cũ', 'Biên gộp co lại, có thể phải giảm giá trị tồn kho', 'đại lý tồn kho cao'],
    ['Ưu đãi lệ phí trước bạ', 'Nhu cầu dồn vào kỳ ưu đãi', 'Doanh số tăng trong kỳ, hụt sau khi hết ưu đãi', 'đại lý xe xăng; xe điện miễn đến 2030'],
    ['Hãng đổi chính sách thưởng, chỉ tiêu', 'Thưởng doanh số là phần lớn chênh lệch trên xe mới', 'LN trước thuế đổi dù số xe không đổi', 'đại lý phụ thuộc một hãng']]);
};

/* 03 Hậu mãi: vòng doanh thu lặp lại + công thức. */
BUILD.after = p => {
  part(p, '1', 'Vòng doanh thu lặp lại', 'một lần bán xe, nhiều lần thu tiền trong vòng đời xe');
  const v1 = viz('Vòng đời khách hàng và công thức doanh thu hậu mãi', '', 'full');
  const items = ['Bán xe mới', 'Xe lưu hành', 'Bảo dưỡng định kỳ', 'Sửa chữa, đồng sơn', 'Thay phụ tùng', 'Giữ chân khách · đổi xe'];
  const R = 92, cx = 150, cy = 120;
  let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--ac-line)" stroke-width="10"/>`;
  items.forEach((t, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / items.length, a2 = a + 2 * Math.PI / items.length - .32;
    s += `<path d="M${cx + R * Math.cos(a + .32)},${cy + R * Math.sin(a + .32)} A${R},${R} 0 0 1 ${cx + R * Math.cos(a2)},${cy + R * Math.sin(a2)}" fill="none" stroke="${MC.after}" stroke-width="2.2" marker-end="url(#ac-wh)"/>`;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    s += `<circle cx="${x}" cy="${y}" r="7" fill="${i ? MC.after : '#2938A8'}"/>`;
    const tx = cx + (R + 16) * Math.cos(a), ty = cy + (R + 16) * Math.sin(a) + 4, anc = Math.abs(Math.cos(a)) < .2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    s += `<text x="${tx}" y="${ty}" text-anchor="${anc}" class="val">${esc(t)}</text>`; });
  s += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" class="val" style="font-size:12px">Xưởng dịch vụ</text><text x="${cx}" y="${cy + 12}" text-anchor="middle">đại lý ủy quyền</text>`;
  v1.querySelector('.body').innerHTML = `<div class="ac-wheel"><div class="ac-chart"><svg viewBox="-60 0 420 245" role="img" aria-label="Vòng đời khách hàng hậu mãi"><defs><marker id="ac-wh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10z" fill="${MC.after}"/></marker></defs>${s}</svg></div>
    <div><div class="ac-eq ac-eq-big"><code><b>Doanh thu hậu mãi</b> = Xe phục vụ × Tần suất × Chi tiêu mỗi lượt × Tỷ lệ quay lại</code></div><ul class="ac-drv"><li><b>Xe phục vụ</b>: xe do đại lý bán còn trong vùng phục vụ, tăng theo số xe bán lũy kế</li><li><b>Tần suất</b>: lịch bảo dưỡng của hãng, số km sử dụng</li><li><b>Chi tiêu mỗi lượt</b>: phụ tùng chính hãng, đồng sơn, phụ kiện</li><li><b>Tỷ lệ quay lại</b>: cao trong thời gian bảo hành, giảm khi khách chuyển sang garage ngoài</li></ul></div></div>`;
  srcLine(v1, [['FinSuccess tổng hợp', '']], '', 'Sơ đồ cơ chế.');
  grid(p, v1);
  const mix = DOC.dealer_mix;
  if (mix && Object.keys(mix).length) {
    part(p, '2', 'Chỉ tiêu chính', 'dịch vụ, phụ tùng trong doanh thu và lãi gộp · năm 2025');
    const v2 = viz('Dịch vụ, phụ tùng: nhỏ trong doanh thu, lớn trong lãi gộp', '% · BCTC kiểm toán (thuyết minh bộ phận, doanh thu)', 'full');
    const ks = Object.entries(mix).flatMap(([t, m]) => { const R2 = m.revenue, G = m.gross, tr = R2.vehicles + R2.service + (R2.other || 0), tg = G ? G.vehicles + G.service + (G.other || 0) : 0;
      return [tile(`${t} · % doanh thu ${m.period}`, nf(R2.service / tr * 100, 1), '%', `${nf(R2.service, 1)} / ${nf(tr, 0)} tỷ`)].concat(tg ? [tile(`${t} · % lãi gộp ${m.period}`, nf(G.service / tg * 100, 1), '%', `${nf(G.service, 1)} / ${nf(tg, 1)} tỷ`)] : []); });
    v2.querySelector('.body').innerHTML = tiles(ks, 'ac-tiles4');
    srcLine(v2, Object.values(mix).map(m => m.source).filter(Boolean), 'Đơn vị gốc: tỷ đồng', DOC.dealer_mix_note || '');
    grid(p, v2);
    part(p, '3', 'Cơ cấu', 'bán xe so với dịch vụ, phụ tùng · 100%');
    const v3 = viz('Cơ cấu doanh thu và lãi gộp', '% · năm 2025', 'full');
    const rows = [];
    Object.entries(mix).forEach(([t, m]) => {
      const parts = o => [{k: 'Kinh doanh xe', v: o.vehicles, c: MC.dealer}, {k: 'Dịch vụ, phụ tùng', v: o.service, c: MC.after}, {k: 'Khác', v: o.other, c: '#9aa3c7'}];
      if (m.revenue) rows.push({l: `${t} · DT ${m.period}`, parts: parts(m.revenue)});
      if (m.gross) rows.push({l: `${t} · LN gộp ${m.period}`, parts: parts(m.gross)});
    });
    const b = v3.querySelector('.body'); b.innerHTML = `<div class="ac-leg"><span><i style="background:${MC.dealer}"></i>Kinh doanh xe</span><span><i style="background:${MC.after}"></i>Dịch vụ, phụ tùng</span><span><i style="background:#9aa3c7"></i>Khác</span></div><div></div>`;
    stack100(b.lastElementChild, rows);
    srcLine(v3, Object.values(mix).map(m => m.source).filter(Boolean), 'Đơn vị gốc: tỷ đồng', Object.values(mix).map(m => m.note).filter(Boolean).join(' · '));
    grid(p, v3);
  }
  transPart(p, [
    ['Số xe lưu hành tăng', 'Tập khách cần bảo dưỡng, sửa chữa lớn hơn', 'Doanh thu hậu mãi tăng, ít phụ thuộc chu kỳ xe mới', 'HAX · SVC · CTF'],
    ['Xe điện tăng tỷ trọng', 'Ít hạng mục bảo dưỡng (dầu, lọc, côn) hơn xe xăng', 'Chi tiêu mỗi lượt có thể giảm; lốp, đồng sơn vẫn còn', 'đại lý; CSM, DRC (lốp)'],
    ['Hết bảo hành', 'Khách chuyển sang garage ngoài giá thấp', 'Tỷ lệ quay lại giảm theo tuổi xe', 'xưởng dịch vụ đại lý'],
    ['Giá cao su, chì tăng', 'Giá lốp, ắc quy thay thế tăng chậm hơn chi phí', 'Biên nhà sản xuất phụ tùng thay thế co lại', 'DRC · CSM · SRC · PAC']]);
};

/* 04 Sở hữu vốn: cây sở hữu và dòng tiền cổ tức VEA (lãi kế toán ≠ cổ tức tiền). */
BUILD.equity = p => {
  const jv = DOC.vea?.jv || [], v25 = F.VEA?.['2025'] || {}, dv = DOC.vea?.dividends_by_jv, dps = DOC.vea?.dps?.rows || [];
  const dy = dv ? Object.keys(dv.rows).filter(k => /^\d{4}$/.test(k)).sort().at(-1) : null, d25 = dps.find(r => r.fy === '2025'), d24 = dps.find(r => r.fy === '2024');
  const dsum = dy ? dv.rows[dy].reduce((a, b) => a + (b || 0), 0) : null;
  part(p, '1', 'Cây sở hữu và dòng tiền cổ tức', 'lãi liên doanh ghi nhận (kế toán) và cổ tức thực nhận (tiền) là hai dòng riêng, không cộng');
  const v1 = viz('VEA: từ liên doanh tới cổ đông', 'tỷ đồng · năm 2025', 'full');
  const kid = (j, i) => `<div class="eq-kid"><span class="pct">${nf(j.pct)}%</span><b>${esc(j.name)}</b><small>${esc(j.note)}</small>${dy && fin(dv.rows[dy][dv.cols.indexOf(j.short)]) ? `<div class="eq-cash">cổ tức tiền ${dy}<b>${nf(dv.rows[dy][dv.cols.indexOf(j.short)])} tỷ</b></div>` : ''}</div>`;
  v1.querySelector('.body').innerHTML = `<div class="eq-tree">
    <div class="eq-legend"><span class="acc">lãi liên doanh ghi nhận · kế toán</span><span class="cash">cổ tức tiền · tiền thực nhận</span></div>
    <div class="eq-kids">${jv.map(kid).join('')}</div>
    <div class="eq-sum"><div class="acc"><small>Lãi liên doanh ghi nhận 2025</small><b>${nf(v25.assoc)} tỷ</b><em>tổng ba liên doanh × tỷ lệ sở hữu, vào LN hợp nhất · ${v25.pbt ? nf(v25.assoc / v25.pbt * 100, 0) + '% LNTT' : ''}</em></div><div class="neq" aria-hidden="true">≠</div><div class="cash"><small>Cổ tức tiền nhận ${esc(dy || '')}</small><b>${nf(dsum)} tỷ</b><em>tiền về công ty mẹ</em></div></div>
    <div class="eq-hold"><b>VEA</b><span>LNTT hợp nhất 2025 <b>${nf(v25.pbt)} tỷ</b> · doanh thu hợp nhất chỉ ${nf(v25.revenue)} tỷ · tiền và đầu tư ngắn hạn cuối 2025 ${nf((v25.cash || 0) + (v25.st_invest || 0))} tỷ</span></div>
    ${d25 ? `<div class="eq-out"><span aria-hidden="true">↓</span>Cổ tức VEA trả cổ đông · năm tài chính 2025: <b>${nf(d25.dps)} đ/cp</b> (~${nf(d25.total)} tỷ), chi ${esc(d25.paid)}</div>` : ''}</div>`;
  srcLine(v1, [DOC.vea?.jv_source, dv?.source, d25?.src, FSRC].filter(Boolean), 'Tỷ lệ sở hữu: ' + esc(DOC.vea?.jv_period || ''), 'Ford VN sở hữu gián tiếp qua Diesel Sông Công (công ty con 100%). ' + (DOC.vea?.audit_note || ''));
  grid(p, v1);
  // 2. Chỉ tiêu chính.
  part(p, '2', 'Chỉ tiêu chính', 'năm 2025');
  const v2 = viz('Lợi nhuận, tiền và cổ tức', 'tỷ đồng · đồng/cổ phiếu', 'full');
  const c25 = core('VEA', '2025');
  v2.querySelector('.body').innerHTML = tiles([
    tile('Lãi liên doanh / LNTT', v25.pbt ? nf(v25.assoc / v25.pbt * 100, 0) : '', '%', `${nf(v25.assoc)} / ${nf(v25.pbt)} tỷ`),
    tile('LN hoạt động trực tiếp', nf(c25, 1), 'tỷ', 'LN gộp − chi phí bán hàng − quản lý'),
    tile('Tiền thu lãi, cổ tức', nf(v25.cash_div_int_recv), 'tỷ', `cổ tức đã trả ${nf(v25.dividends_paid)} tỷ`),
    d25 ? tile('Cổ tức NTC 2025', nf(d25.dps), 'đ/cp', `${d24 ? 'NTC 2024: ' + nf(d24.dps) + ' đ/cp' : ''}`) : ''], 'ac-tiles4');
  srcLine(v2, [FSRC, d25?.src].filter(Boolean), fsMeta());
  grid(p, v2);
  // 3. Diễn biến.
  part(p, '3', 'Diễn biến', 'BCTC hợp nhất năm, cổ tức theo năm tài chính');
  const v3 = viz('Lãi liên doanh so với kinh doanh trực tiếp', 'tỷ đồng · BCTC hợp nhất năm');
  combo(v3.querySelector('.body'), {cats: YEARS, unit: 'tỷ', bars: [{name: 'Phần lãi liên doanh, liên kết', color: MC.equity, values: YEARS.map(y => g('VEA', y, 'assoc'))}, {name: 'LN hoạt động trực tiếp (gộp − BH − QL)', color: '#2938A8', values: YEARS.map(y => core('VEA', y))}], aria: 'VEA lãi liên doanh và lợi nhuận hoạt động trực tiếp'});
  const neg = YEARS.filter(y => (core('VEA', y) ?? 0) < 0);
  srcLine(v3, [FSRC], fsMeta(), 'LN hoạt động trực tiếp = LN gộp − chi phí bán hàng − chi phí quản lý (tự tính); mảng trực tiếp (động cơ, máy nông nghiệp, cơ khí) ' + (neg.length === YEARS.length ? `lỗ ở cả ${neg.length} năm ${YEARS[0]}–${YEARS.at(-1)}.` : neg.length ? `lỗ ở ${neg.join(', ')}.` : 'nhỏ so với lãi liên doanh.'));
  let v4 = null;
  if (dv) {
    v4 = viz('Cổ tức thực nhận theo liên doanh', `${dv.unit} · ${esc(dv.scope)}`);
    const cats = Object.keys(dv.rows), cl = ['#861C52', '#2938A8', '#59C5C8'];
    combo(v4.querySelector('.body'), {cats, unit: 'tỷ', stack: true, bars: dv.cols.map((c, i) => ({name: c, color: cl[i], values: cats.map(k => dv.rows[k][i])})), aria: 'Cổ tức VEA nhận theo liên doanh'});
    srcLine(v4, [dv.source, dv.source2].filter(Boolean), '', dv.conflict + ' 6T/2026 là nửa năm.');
  }
  const v5 = viz('Tiền thu cổ tức, lãi và cổ tức VEA trả', 'tỷ đồng · lưu chuyển tiền tệ hợp nhất năm');
  combo(v5.querySelector('.body'), {cats: YEARS, unit: 'tỷ', bars: [{name: 'Tiền thu lãi, cổ tức, LN được chia', color: '#27af95', values: YEARS.map(y => g('VEA', y, 'cash_div_int_recv'))}, {name: 'Cổ tức đã trả cổ đông', color: '#c29100', values: YEARS.map(y => g('VEA', y, 'dividends_paid'))}], aria: 'VEA tiền thu cổ tức và cổ tức trả'});
  srcLine(v5, [FSRC], fsMeta(), 'Dòng "tiền thu lãi, cổ tức" gồm cả lãi tiền gửi. Cổ tức trả theo năm chi tiền (năm tài chính trước chi vào tháng 12 năm sau).');
  let v6 = null;
  if (dps.length) {
    v6 = viz('Cổ tức tiền VEA trả cổ đông theo năm tài chính', 'đồng/cổ phiếu');
    combo(v6.querySelector('.body'), {cats: dps.map(r => 'NTC ' + r.fy), unit: 'đ/cp', bars: [{name: 'Cổ tức tiền (đ/cp)', color: '#c29100', values: dps.map(r => r.dps)}], aria: 'Cổ tức tiền VEA theo năm tài chính', h: 200});
    srcLine(v6, dps.map(r => r.src), 'Ngày chi: ' + dps.map(r => `NTC ${r.fy} ${r.paid}`).join(', '), `Tổng tiền: ${dps.map(r => `NTC ${r.fy} ~${nf(r.total)} tỷ`).join(', ')}.`);
  }
  grid(p, v3, v4, v5, v6);
  transPart(p, [
    ['Doanh số Honda VN (xe máy) giảm', 'LN Honda VN giảm; 30% thuộc VEA', 'Phần lãi liên doanh và cổ tức nhận giảm theo độ trễ chia cổ tức', 'VEA'],
    ['Hạn chế xe máy xăng ở nội đô', 'Cơ cấu chuyển sang xe máy điện, nơi Honda chưa dẫn đầu', 'Rủi ro dài hạn cho nguồn lãi lớn nhất của VEA', 'VEA'],
    ['Liên doanh giữ lại tiền thay vì chia', 'Phần lãi kế toán vẫn ghi nhận, tiền chưa về', 'Cổ tức VEA trả cổ đông có thể không tăng theo lãi', 'VEA'],
    ['Lãi suất tiền gửi giảm', 'Thu lãi trên số dư tiền, đầu tư ngắn hạn lớn giảm', 'Doanh thu tài chính giảm, ảnh hưởng nhỏ hơn lãi liên doanh', 'VEA']]);
};

/* ======================= Khởi động ======================= */
function init() {
  const a = document.getElementById('chAutoChain'), b = document.getElementById('chAutoModels');
  try { if (a && !a.dataset.acDone) { a.dataset.acDone = '1'; chainMap(a); } } catch (e) { console.warn('auto chain', e); }
  try { if (b && !b.dataset.acDone) { b.dataset.acDone = '1'; modelsView(b); } } catch (e) { console.warn('auto models', e); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.addEventListener('scroll', hideTip, {passive: true});
})();
