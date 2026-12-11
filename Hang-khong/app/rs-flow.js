/* RS & Flow: Sức mạnh giá & Dòng tiền (generic, đọc toàn bộ từ payload window.RS_FLOW[sector]).
   API: window.RSFlow.build(hostEl, payload, {flow}). flow=true mới vẽ Chart 03/04 (dòng tiền, áp lực); Điện bỏ 2 chart này 11/12/2026 theo người dùng. Chart.js 4 có sẵn ở window.Chart. Quan sát, không phải khuyến nghị. */
(function () {
'use strict';
const BANDS = [[20, '#F7CDCD', '#4A2323'], [40, '#FBDFC2', '#4A3213'], [60, '#FBF1BC', '#4A4113'], [80, '#CFEBD4', '#173D22'], [101, '#2938A8', '#FFFFFF']];
const STATE_META = {A: ['Dẫn dắt có xác nhận', '#2B8E91'], B: ['Tích lũy tiềm năng', '#2938A8'], C: ['Phân kỳ tiêu cực', '#C29100'], D: ['Suy yếu có áp lực bán', '#D64545']};
const SRC_LABEL = {prices: 'VNDirect giá', index: 'VNDirect chỉ số', foreign: 'VNDirect khối ngoại', mcap: 'VNDirect vốn hóa'};
const RANGES = [['3M', 13], ['6M', 26], ['1Y', 52], ['3Y', 156], ['5Y', 260], ['All', 1e9]];
const GREY = '#8A93A6', INK = '#303540', LINE = '#dce1e9';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const isN = v => typeof v === 'number' && isFinite(v);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const fmt = (v, d = 2) => isN(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const wkNum = id => { const m = /W(\d+)/.exec(id || ''); return m ? 'T' + +m[1] : id; };

function build(host, P, opt) {
  if (!host || host.dataset.rsfBuilt) return;
  if (!P || !P.weeks || !P.tickers) { host.append(el('p', 'rsf-empty', 'Chưa có dữ liệu Sức mạnh giá.')); return; }
  host.dataset.rsfBuilt = '1';
  try { new Mod(host, P, opt); } catch (e) { console.error(e); host.append(el('p', 'rsf-empty', 'Không dựng được tab này.')); }
}

function Mod(host, P, opt) {
  const FLOW = !!(opt && opt.flow);   // Chart 03/04 chỉ khi ngành bật
  const W = P.weeks, N = W.length, T = P.tickers, byT = Object.fromEntries(T.map(x => [x.t, x]));
  const lastC = (() => { for (let i = N - 1; i >= 0; i--) if (W[i].complete) return i; return N - 1; })();
  const q = new URL(location.href).searchParams;
  const S = {grp: q.get('rsf_g') || 'all', sel: null, bench: q.get('rsf_b') === 'VNINDEX' ? 'VNINDEX' : 'VN100', range: RANGES.some(r => r[0] === q.get('rsf_r')) ? q.get('rsf_r') : '1Y',
    mode: 'sector', hmode: 'resid', scope: 'sector', all: false, ema: true, rmode: 'rts', win: 20, fnet: false, focus: null, events: false, hover: null, hid: new Set()};
  if (S.grp !== 'all' && !P.groups.some(g => g.id === S.grp)) S.grp = 'all';
  let charts = [];
  const tip = el('div', 'rsf-tip'); tip.hidden = true; document.body.append(tip);

  /* ---------- trạng thái dẫn xuất ---------- */
  const i0 = () => { const r = RANGES.find(x => x[0] === S.range)[1]; return Math.max(0, N - r); };
  const rankBlock = () => S.hmode === 'resid' ? P.rank.resid[S.bench] : S.hmode === 'rs_sector' ? P.rank.rs_sector : P.rank.rs_market[S.bench];
  const pctKey = () => S.scope === 'group' && S.grp !== 'all' ? 'pct_group' : 'pct';
  const grpTickers = () => S.grp === 'all' ? T.map(x => x.t) : (P.groups.find(g => g.id === S.grp)?.tickers || []);
  const shown = () => { const g = grpTickers(); return S.sel ? g.filter(t => S.sel.has(t)) : g; };
  const latest = t => { const a = rankBlock().pct[t]; return a ? a[lastC] : null; };
  const chartTickers = () => {
    if (S.focus) return [S.focus];
    let l = shown();
    if (!S.sel && !S.all && l.length > 7) {
      const v = l.filter(t => isN(latest(t))).sort((a, b) => latest(b) - latest(a) || (a < b ? -1 : 1));
      l = v.length > 6 ? v.slice(0, 3).concat(v.slice(-3)) : v;
    }
    return l.filter(t => !S.hid.has(t));
  };
  const persist = () => { const u = new URL(location.href); u.searchParams.set('rsf_g', S.grp); u.searchParams.set('rsf_b', S.bench); u.searchParams.set('rsf_r', S.range); history.replaceState(history.state, '', u.pathname + u.search + u.hash); };

  /* ---------- khung DOM ---------- */
  // Bọc trong một khối riêng: khung sub-tab của một số ngành là lưới 2 cột, phải chiếm trọn hàng.
  { const root = el('div', 'rsf'); host.append(root); host = root; }
  const bar = el('div', 'rsf-bar'); host.append(bar);
  const row1 = el('div', 'rsf-row1'), row2 = el('div', 'rsf-row1'), row3 = el('div', 'rsf-row2');
  host.append(row1, row2); if (FLOW) host.append(row3);
  const mkCard = (title, sub, srcKeys) => {
    const c = el('div', 'card rsf-card'); c.innerHTML = `<h3 class="chart-title">${esc(title)}</h3><p class="rsf-sub">${esc(sub)}</p><div class="rsf-tools"></div><div class="rsf-body"></div><div class="rsf-leg"></div>`;
    const s = P.source || {}, links = srcKeys.filter(k => s[k]).map(k => `<a href="${esc(s[k])}" target="_blank" rel="noopener">${esc(SRC_LABEL[k] || k)}</a>`);
    c.append(el('p', 'rsf-src pw-src', 'Nguồn: ' + (links.length ? links.join(', ') + '; ' : '') + 'FinSuccess tính'));
    return c;
  };
  const c1 = mkCard('Sức mạnh giá tương đối', 'Đường tăng = mạnh hơn mốc so sánh, gốc 100 ở đầu kỳ', ['prices', 'index']);
  const c2 = mkCard('Lịch sử xếp hạng sức mạnh giá', '100 = đứng đầu nhóm tại thời điểm đó, không phải xác suất tăng', ['prices', 'index']);
  const c3 = mkCard('Mức độ thu hút dòng tiền', 'Hoạt động giao dịch, không phải mua ròng', ['prices', 'mcap']);
  const c4 = mkCard('Áp lực mua – bán', 'Proxy CMF từ OHLCV, không phải mua ròng thực tế', ['prices', 'foreign']);
  row1.append(c1); row2.append(c2); if (FLOW) row3.append(c3, c4);
  const part = (c, s) => c.querySelector('.rsf-' + s);
  part(c1, 'body').innerHTML = '<div class="rsf-cv"><canvas></canvas></div>';
  part(c3, 'body').innerHTML = '<div class="rsf-cv"><canvas></canvas></div>';
  part(c4, 'body').innerHTML = '<div class="rsf-cv"><canvas></canvas></div>';
  const cv = c => part(c, 'body').querySelector('canvas');
  if (P.limitations && P.limitations.length) host.append(el('details', 'rsf-lim', '<summary>Hạn chế dữ liệu</summary><ul>' + P.limitations.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'));

  /* chip helper */
  const chips = (arr, get, set, cls) => { const w = el('div', 'rsf-chips ' + (cls || '')); arr.forEach(([v, l, dis]) => { const b = el('button', 'rsf-chip', esc(l)); b.type = 'button'; b.disabled = !!dis; b.setAttribute('aria-pressed', String(get() === v)); b.onclick = () => { set(v); }; w.append(b); }); return w; };
  const lab = (t, node) => { const w = el('div', 'rsf-fld'); w.append(el('span', 'rsf-lbl', esc(t)), node); return w; };

  function drawBar() {
    bar.innerHTML = '';
    bar.append(lab('Phân ngành', chips([['all', 'All']].concat(P.groups.map(g => [g.id, g.label])), () => S.grp, v => { S.grp = v; S.sel = null; S.focus = null; if (v === 'all') S.scope = 'sector'; persist(); renderAll(); })));
    // multi-select
    const d = el('details', 'rsf-ms'); d.open = !!S.msOpen; d.addEventListener('toggle', () => { S.msOpen = d.open; }); const sm = el('summary', null, S.sel ? S.sel.size + ' mã' : 'All'); d.append(sm);
    const pan = el('div', 'rsf-mspan'), all = el('button', 'rsf-chip', 'Tất cả'); all.type = 'button'; all.onclick = () => { S.sel = null; renderAll(); };
    pan.append(all);
    grpTickers().forEach(t => { const l = el('label', 'rsf-mi'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = S.sel ? S.sel.has(t) : true;
      cb.onchange = () => { const s = S.sel || new Set(grpTickers()); cb.checked ? s.add(t) : s.delete(t); S.sel = s.size === 0 || s.size === grpTickers().length ? null : s; S.msOpen = true; renderAll(true); };
      l.append(cb, el('i', 'rsf-dot')); l.querySelector('i').style.background = byT[t].color; l.append(document.createTextNode(t)); pan.append(l); });
    d.append(pan); bar.append(lab('Cổ phiếu', d));
    bar.append(lab('Benchmark', chips([['VN100', 'VN100'], ['VNINDEX', 'VNINDEX']], () => S.bench, v => { S.bench = v; persist(); renderAll(); })));
    bar.append(lab('Khoảng', chips(RANGES.map(r => [r[0], r[0]]), () => S.range, v => { S.range = v; persist(); renderAll(); })));
    bar.append(lab('Tần suất', el('span', 'rsf-static', 'Tuần')));
    bar.append(el('span', 'rsf-asof', 'Cập nhật đến ' + esc(P.as_of ? P.as_of.split('-').reverse().join('/') : '')));
    if (S.focus) { const f = el('button', 'rsf-focus', `${esc(S.focus)} <b>×</b>`); f.type = 'button'; f.title = 'Thoát chế độ tập trung'; f.onclick = () => { S.focus = null; renderAll(); }; bar.append(f); }
  }

  /* ---------- plugins ---------- */
  const xhair = {id: 'rsXhair', afterDraw(c) { const k = S.hover; if (k == null || !c.scales.x) return; const x = c.scales.x.getPixelForValue(k); if (!isFinite(x)) return; const a = c.chartArea, g = c.ctx; if (!a) return; g.save(); g.strokeStyle = 'rgba(41,56,168,.45)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke(); g.restore(); }};
  const under = {id: 'rsUnder', beforeDatasetsDraw(c, _, o) {
    const a = c.chartArea, g = c.ctx, y = c.scales.y; if (!a) return;
    if (o.zero) { const y0 = Math.max(a.top, Math.min(a.bottom, y.getPixelForValue(0))); g.save(); g.fillStyle = 'rgba(43,142,145,.07)'; g.fillRect(a.left, a.top, a.right - a.left, y0 - a.top); g.fillStyle = 'rgba(214,69,69,.07)'; g.fillRect(a.left, y0, a.right - a.left, a.bottom - y0); g.restore(); }
    if (o.states) { const st = o.states; g.save(); let s = 0; const x = c.scales.x;
      for (let k = 1; k <= st.length; k++) { if (k === st.length || st[k] !== st[s]) { if (st[s]) { g.fillStyle = STATE_META[st[s]][1] + '26'; const xa = x.getPixelForValue(s) - (s === 0 ? 0 : (x.getPixelForValue(1) - x.getPixelForValue(0)) / 2), xb = x.getPixelForValue(k - 1) + (x.getPixelForValue(1) - x.getPixelForValue(0)) / 2; g.fillRect(Math.max(a.left, xa), a.top, Math.min(a.right, xb) - Math.max(a.left, xa), a.bottom - a.top); } s = k; } }
      g.restore(); }
    if (o.events) { g.save(); g.strokeStyle = '#861C52'; g.setLineDash([2, 3]); o.events.forEach(ev => { const x = c.scales.x.getPixelForValue(ev.k); g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke(); g.fillStyle = '#861C52'; g.beginPath(); g.arc(x, a.top + 4, 3, 0, 6.3); g.fill(); }); g.restore(); }
  }};
  const refline = {id: 'rsRef', afterDatasetsDraw(c, _, o) { if (o.v == null) return; const y = c.scales.y?.getPixelForValue(o.v), a = c.chartArea; if (!a || y < a.top || y > a.bottom) return; const g = c.ctx; g.save(); g.strokeStyle = GREY; g.lineWidth = 1; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(a.left, y); g.lineTo(a.right, y); g.stroke(); g.restore(); }};
  const endlab = {id: 'rsEnd', afterDatasetsDraw(c) {
    const g = c.ctx, a = c.chartArea, L = []; if (!a) return;
    c.data.datasets.forEach((d, i) => { if (!d.endLabel || !c.isDatasetVisible(i)) return; const m = c.getDatasetMeta(i); for (let k = d.data.length - 1; k >= 0; k--) if (isN(d.data[k]) && m.data[k]) { L.push({y: m.data[k].y, t: d.endLabel, col: d.borderColor}); break; } });
    L.sort((p, r) => p.y - r.y); for (let i = 1; i < L.length; i++) if (L[i].y - L[i - 1].y < 11) L[i].y = L[i - 1].y + 11;
    const over = L.length ? L[L.length - 1].y - a.bottom : 0; if (over > 0) L.forEach(l => l.y -= over);
    g.save(); g.font = '600 10.5px Inter,Arial,sans-serif'; g.textBaseline = 'middle'; L.forEach(l => { g.fillStyle = l.col; g.fillText(l.t, a.right + 5, l.y); }); g.restore();
  }};

  /* ---------- chart dựng chung ---------- */
  const catLabels = a => W.slice(a).map(w => dm(w.last));
  function mkChart(card, datasets, o) {
    const a = i0(), isFirst = [];
    const ch = new Chart(cv(card), {type: 'line', data: {labels: catLabels(a), datasets}, plugins: [xhair, under, refline, endlab],
      options: {responsive: true, maintainAspectRatio: false, animation: false, layout: {padding: {right: 56}}, interaction: {mode: 'index', intersect: false},
        onHover: (e, els) => { const k = els.length ? els[0].index : null; if (k !== S.hover) hover(k); },
        scales: {x: {grid: {display: false}, ticks: {maxTicksLimit: 8, maxRotation: 0, color: '#596272', font: {size: 10.5}}},
          y: {grid: {color: '#e8ebf3'}, ticks: {color: '#596272', font: {size: 10.5}, callback: o.yfmt}, ...(o.yopt || {})}},
        elements: {point: {radius: 0, hoverRadius: 3}, line: {borderWidth: 1.8, tension: 0}},
        plugins: {legend: {display: false}, rsRef: {v: o.ref}, rsUnder: o.under || {},
          tooltip: {itemSort: (p, r) => (r.parsed.y ?? -1e9) - (p.parsed.y ?? -1e9), callbacks: {title: it => it.length ? wkNum(W[a + it[0].dataIndex].id) + ' · ' + dm(W[a + it[0].dataIndex].start) + '–' + dm(W[a + it[0].dataIndex].last) + (W[a + it[0].dataIndex].complete ? '' : ' (tạm tính)') : '', label: o.tipLabel, afterBody: o.afterBody}}}}});
    ch.canvas.addEventListener('mouseleave', () => hover(null));
    charts.push(ch); return ch;
  }
  function hover(k) {
    S.hover = k; charts.forEach(c => c.draw());
    tbl.querySelectorAll('.hov').forEach(n => n.classList.remove('hov'));
    if (k != null) tbl.querySelectorAll(`[data-k="${k}"]`).forEach(n => n.classList.add('hov'));
  }
  const rebase = (arr, a) => { let b = null; for (let i = a; i < N; i++) if (isN(arr[i])) { b = arr[i]; break; } return arr.slice(a).map(v => b && isN(v) ? v / b : null); };
  const tickerDS = (t, data, extra) => Object.assign({label: t, data, borderColor: byT[t].color, backgroundColor: byT[t].color, endLabel: t, spanGaps: false}, extra || {});
  const unit = (v, d = 2) => isN(v) ? fmt(v, d) + 'x' : '—';

  /* ---------- Chart 01 ---------- */
  function drawC1() {
    const a = i0(), ts = chartTickers(), benchArr = P.bench[S.bench], ds = [];
    let mode = S.focus ? 'abs' : S.mode, ref = 100, fall = {};
    const idxOf = t => mode === 'group' ? (P.index.group_loo[t] || P.index.loo[t]) : P.index.loo[t];
    if (S.focus) {
      const t = S.focus, p = P.px[t], ix = P.index.loo[t];
      let b = null; for (let i = a; i < N; i++) if (isN(p[i]) && isN(ix[i]) && isN(benchArr[i])) { b = [p[i], ix[i], benchArr[i]]; break; }
      const sc = (arr, k) => arr.slice(a).map(v => b && isN(v) ? 100 * v / b[k] : null);
      ds.push(tickerDS(t, sc(p, 0), {borderWidth: 2.4}), {label: 'Chỉ số ngành (không gồm ' + t + ')', data: sc(ix, 1), borderColor: '#59C5C8', backgroundColor: '#59C5C8', endLabel: 'Ngành', borderWidth: 1.8}, {label: S.bench, data: sc(benchArr, 2), borderColor: GREY, backgroundColor: GREY, borderDash: [5, 4], endLabel: S.bench, borderWidth: 1.5});
    } else {
      ts.forEach(t => {
        const p = P.px[t]; let v;
        if (mode === 'abs') v = rebase(p, a).map(x => isN(x) ? 100 * x : null);
        else { const ix = mode === 'bench' ? benchArr : idxOf(t); let b = null; for (let i = a; i < N; i++) if (isN(p[i]) && isN(ix[i])) { b = [p[i], ix[i]]; break; } v = p.slice(a).map((x, k) => b && isN(x) && isN(ix[a + k]) ? 100 * (x / b[0]) / (ix[a + k] / b[1]) : null); }
        if (mode === 'group' && P.index.group_fallback && P.index.group_fallback[t]) fall[t] = 1;
        ds.push(tickerDS(t, v));
      });
      if (mode === 'abs') ds.push({label: S.bench, data: rebase(benchArr, a).map(x => isN(x) ? 100 * x : null), borderColor: GREY, backgroundColor: GREY, borderDash: [5, 4], borderWidth: 1.5, endLabel: S.bench});
    }
    const st = S.focus && P.states && P.states[S.focus] ? P.states[S.focus].slice(a) : null;
    const ev = S.focus && S.events ? (P.events?.[S.focus] || []).map(e => ({k: W.findIndex((w, i) => i >= a && e.date >= w.start && e.date <= w.last) - a, e})).filter(x => x.k >= 0) : null;
    const ch = mkChart(c1, ds, {ref, yfmt: v => fmt(v, 0), yopt: {grace: '5%'}, under: {states: st && st.some(Boolean) ? st : null, events: ev && ev.length ? ev : null},
      tipLabel: it => { const v = it.parsed.y; if (!isN(v)) return null; return ' ' + it.dataset.label + ': ' + fmt(v, 1) + (fall[it.dataset.label] ? ' (dùng chỉ số ngành: phân ngành <3 mã)' : ''); },
      afterBody: its => { if (!its.length) return ''; const w = a + its[0].dataIndex, out = []; if (st && st[its[0].dataIndex]) out.push('Trạng thái quan sát: ' + STATE_META[st[its[0].dataIndex]][0]); if (ev) ev.filter(x => x.k === its[0].dataIndex).forEach(x => out.push('Sự kiện: ' + x.e.label)); return out; }});
    // tools + legend
    const tl = part(c1, 'tools'); tl.innerHTML = '';
    if (S.focus) tl.append(el('span', 'rsf-note', 'Tập trung ' + esc(S.focus) + ': giá, chỉ số ngành, ' + esc(S.bench) + ' (gốc 100)'));
    else tl.append(chips([['sector', 'So với ngành'], ['group', 'So với phân ngành'], ['bench', 'So với ' + S.bench], ['abs', 'Hiệu suất tuyệt đối']], () => S.mode, v => { S.mode = v; renderAll(true); }));
    if (S.focus && (P.events?.[S.focus] || []).length) { const b = el('button', 'rsf-chip', 'Sự kiện'); b.type = 'button'; b.setAttribute('aria-pressed', String(S.events)); b.onclick = () => { S.events = !S.events; renderAll(true); }; tl.append(b); }
    const lg = part(c1, 'leg'); lg.innerHTML = '';
    if (!S.focus) {
      const full = shown(); const b = el('button', 'rsf-chip', S.all ? 'Rút gọn top/bottom' : 'Hiện tất cả mã'); b.type = 'button';
      if (S.sel || full.length <= 7) b.hidden = true; b.onclick = () => { S.all = !S.all; renderAll(true); }; lg.append(b);
      (S.sel || S.all || full.length <= 7 ? full : ts.concat(full.filter(t => S.hid.has(t)))).forEach(t => { if (!S.sel && !S.all && full.length > 7 && !ts.includes(t) && !S.hid.has(t)) return; lg.append(legBtn(t)); });
    } else if (st && st.some(Boolean)) lg.append(el('span', 'rsf-states', '<b>Trạng thái quan sát (chưa kiểm định là tín hiệu):</b> ' + Object.entries(STATE_META).map(([k, m]) => `<i style="background:${m[1]}33;border-color:${m[1]}"></i>${k} ${esc(m[0])}`).join(' ')));
    if (S.mode === 'group' && !S.focus && Object.keys(fall).length) lg.append(el('span', 'rsf-note', 'Mã ' + Object.keys(fall).join(', ') + ': phân ngành dưới 3 mã, dùng chỉ số ngành thay thế.'));
  }
  function legBtn(t) {
    const b = el('button', 'rsf-lg' + (S.hid.has(t) ? ' off' : ''), `<i style="background:${byT[t].color}"></i>${esc(t)}`); b.type = 'button'; b.title = 'Bấm: ẩn/hiện · bấm đúp: tập trung';
    let timer = null; b.onclick = () => { if (timer) { clearTimeout(timer); timer = null; S.focus = t; renderAll(); return; } timer = setTimeout(() => { timer = null; S.hid.has(t) ? S.hid.delete(t) : S.hid.add(t); renderAll(true); }, 240); };
    return b;
  }

  /* ---------- Heatmap ---------- */
  let tbl = el('table');
  function drawHeat() {
    const a = i0(), blk = rankBlock(), pk = pctKey(), key = pk === 'pct_group' ? 'pct_group' : 'pct';
    const cols = []; for (let i = a; i <= lastC; i++) cols.push(i);
    const universe = T.map(x => x.t).sort((p, r) => { const x = blk.pct[p][lastC], y = blk.pct[r][lastC]; const xn = isN(x), yn = isN(y); if (xn !== yn) return xn ? -1 : 1; return (y - x) || (p < r ? -1 : 1); });
    const rankOf = Object.fromEntries(universe.map((t, i) => [t, isN(blk[key][t][lastC]) ? i + 1 : null]));
    const sorted = universe.slice().sort((p, r) => { const x = blk[key][p][lastC], y = blk[key][r][lastC]; const xn = isN(x), yn = isN(y); if (xn !== yn) return xn ? -1 : 1; return (y - x) || (p < r ? -1 : 1); });
    const rows = sorted.filter(t => shown().includes(t));
    const nth = (t, i) => key === 'pct_group' ? P.rank.n_group?.[byT[t].fgroup]?.[i] : P.rank.n?.[i];
    const band = v => BANDS.find(b => v < b[0]);
    let h = '<thead><tr><th class="s1">#</th><th class="s2">Mã CP</th>' + cols.map(i => `<th data-k="${i - a}" class="${i === lastC ? 'last' : ''}"><b>${wkNum(W[i].id)}</b><small>${dm(W[i].start)}</small></th>`).join('') + '</tr></thead><tbody>';
    rows.forEach(t => {
      h += `<tr data-t="${t}" class="${S.focus === t ? 'sel' : ''}"><td class="s1">${rankOf[t] ?? '—'}</td><td class="s2"><button type="button" class="rsf-tk" data-t="${t}"><i style="background:${byT[t].color}"></i>${t}</button></td>`;
      cols.forEach(i => { const v = blk[key][t][i], k = i - a, c = isN(v) ? band(v) : null;
        h += `<td data-k="${k}" data-i="${i}" data-t="${t}" class="${i === lastC ? 'last ' : ''}${c ? '' : 'na'}"${c ? ` style="background:${c[1]} !important;color:${c[2]} !important"` : ''}>${c ? v : '—'}</td>`; });
      h += '</tr>';
    });
    h += '</tbody>';
    const wrap = part(c2, 'body'); wrap.innerHTML = '<div class="rsf-scroll" data-no-fold><table class="rsf-heat" data-no-fold></table></div>'; tbl = wrap.querySelector('table'); tbl.innerHTML = h;
    const sc = wrap.querySelector('.rsf-scroll'); const toEnd = () => { sc.scrollLeft = sc.scrollWidth; }; toEnd(); requestAnimationFrame(toEnd); setTimeout(toEnd, 120);
    tbl.onclick = e => { const b = e.target.closest('.rsf-tk'); if (b) { S.focus = S.focus === b.dataset.t ? null : b.dataset.t; renderAll(); return; }
      const td = e.target.closest('td[data-k]'); if (td) { hover(+td.dataset.k); } };
    tbl.onmouseover = e => { const td = e.target.closest('td[data-k]'); if (!td) return; const k = +td.dataset.k; if (S.hover !== k) hover(k); };
    tbl.onmousemove = e => { const td = e.target.closest('td[data-i]'); if (!td) { tip.hidden = true; return; }
      const t = td.dataset.t, i = +td.dataset.i, v = blk[key][t][i], raw = blk.score?.[t]?.[i], n = nth(t, i), el_ = P.eligible?.[t]?.[i];
      let s = `<b>${wkNum(W[i].id)} · ${dm(W[i].start)}–${dm(W[i].last)}</b><br>${t}: ${isN(v) ? 'percentile <b>' + v + '</b>' : 'thiếu dữ liệu'}`;
      if (isN(raw)) s += `<br>Điểm gốc: ${fmt(raw, 2)}`; if (isN(n)) s += `<br>N = ${n}` + (n < 5 ? ' <em>· N&lt;5: độ phân giải thấp</em>' : '');
      if (el_ === 0 && !isN(v)) s += '<br>Không xếp hạng: chưa đủ điều kiện thanh khoản';
      s += '<br><small>100 = đứng đầu nhóm tại thời điểm đó, không phải xác suất tăng</small>';
      tip.innerHTML = s; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, e.clientX + 14) + 'px'; tip.style.top = Math.min(innerHeight - r.height - 8, e.clientY + 14) + 'px'; };
    tbl.onmouseleave = () => { tip.hidden = true; hover(null); };
    const tl = part(c2, 'tools'); tl.innerHTML = '';
    tl.append(chips([['resid', 'Residual Momentum'], ['rs_sector', 'RS so với ngành'], ['rs_market', 'RS so với thị trường']], () => S.hmode, v => { S.hmode = v; renderAll(true); }));
    tl.append(chips([['sector', 'Toàn ngành'], ['group', 'Nội bộ phân ngành', S.grp === 'all']], () => (S.grp === 'all' ? 'sector' : S.scope), v => { S.scope = v; renderAll(true); }));
    const lg = part(c2, 'leg'); lg.innerHTML = '<span class="rsf-scale">' + BANDS.map((b, i) => `<i style="background:${b[1]};color:${b[2]}">${i * 20}–${i * 20 + 20}</i>`).join('') + '<i class="na">thiếu</i></span><span class="rsf-note">Bấm mã để tập trung; bấm ô để đặt tuần trên các chart</span>';
  }

  /* ---------- Chart 03 ---------- */
  function drawC3() {
    const a = i0(), ts = chartTickers(), ds = [], F = P.flow;
    const sets = S.focus ? [['rts', 'Thị phần GTGD'], ['rturn', 'Vòng quay']] : [[S.rmode, '']];
    const raw = {};
    sets.forEach(([m, nm], si) => ts.forEach(t => {
      const rk = m, ek = m + '_ema3', arr = (S.ema && F[ek] ? F[ek][t] : F[rk][t]) || []; const rw = F[rk][t] || [];
      const d = tickerDS(t, arr.slice(a), {label: t + (nm ? ' · ' + nm : ''), endLabel: S.focus ? null : t}); if (si) d.borderDash = [5, 3];
      raw[ds.length] = rw.slice(a); ds.push(d); }));
    mkChart(c3, ds, {ref: 1, yfmt: v => fmt(v, 1) + 'x', yopt: {grace: '5%'}, tipLabel: it => { const v = it.parsed.y; if (!isN(v)) return null; const r = raw[it.datasetIndex]?.[it.dataIndex]; return ' ' + it.dataset.label + ': ' + unit(v) + (S.ema && isN(r) ? ' (gốc ' + unit(r) + ')' : ''); }});
    const tl = part(c3, 'tools'); tl.innerHTML = '';
    if (!S.focus) tl.append(chips([['rts', 'Thị phần GTGD tương đối'], ['rturn', 'Vòng quay theo vốn hóa']], () => S.rmode, v => { S.rmode = v; renderAll(true); }));
    else tl.append(el('span', 'rsf-note', 'Nét liền: thị phần GTGD tương đối · nét đứt: vòng quay theo vốn hóa'));
    tl.append(chips([[true, 'EMA 3 tuần'], [false, 'Gốc']], () => S.ema, v => { S.ema = v; renderAll(true); }));
    part(c3, 'leg').innerHTML = '<span class="rsf-note">1,0x = bằng trung vị 26 tuần trước đó của chính mã</span>';
  }

  /* ---------- Chart 04 ---------- */
  function drawC4() {
    const a = i0(), ts = chartTickers(), ds = [], k = 'cmf' + S.win;
    ts.forEach(t => { ds.push(tickerDS(t, (P.pressure[k]?.[t] || []).slice(a), {label: t + ' · CMF' + S.win})); if (S.fnet && P.pressure.fnet20?.[t]) ds.push(tickerDS(t, P.pressure.fnet20[t].slice(a), {label: t + ' · Khối ngoại ròng', borderDash: [4, 3], borderWidth: 1.2, endLabel: null})); });
    mkChart(c4, ds, {ref: 0, yfmt: v => fmt(v, 2), yopt: {grace: '8%'}, under: {zero: true}, tipLabel: it => isN(it.parsed.y) ? ' ' + it.dataset.label + ': ' + fmt(it.parsed.y, 3) : null});
    const tl = part(c4, 'tools'); tl.innerHTML = '';
    tl.append(chips([[10, '10 phiên'], [20, '20 phiên'], [60, '60 phiên']], () => S.win, v => { S.win = v; renderAll(true); }));
    const b = el('button', 'rsf-chip', 'Khối ngoại ròng'); b.type = 'button'; b.setAttribute('aria-pressed', String(S.fnet)); b.onclick = () => { S.fnet = !S.fnet; renderAll(true); }; tl.append(b);
    part(c4, 'leg').innerHTML = '<span class="rsf-note">Trên 0 = lực mua chiếm ưu thế trong biên độ phiên; dưới 0 ngược lại. Khối ngoại ròng chia GTGD 20 phiên.</span>';
  }

  /* ---------- render ---------- */
  function renderAll(keepBar) {
    charts.forEach(c => c.destroy()); charts = []; S.hover = null;
    if (!keepBar || true) drawBar();
    [drawC1, drawHeat].concat(FLOW ? [drawC3, drawC4] : []).forEach(f => { try { f(); } catch (e) { console.error(e); } });
    host.dataset.rsfFocus = S.focus || '';
    window.dispatchEvent(new Event('pv:toc'));
  }
  renderAll();
}

window.RSFlow = {build};
})();
