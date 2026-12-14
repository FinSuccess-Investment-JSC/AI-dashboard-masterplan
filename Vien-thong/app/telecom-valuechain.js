/* Viễn thông · Tổng quan ngành › Bản đồ ngành (30/11/2026; 02/12 bỏ mục mô hình kinh doanh): 2 module
   0.1 Bản đồ hệ sinh thái (khâu × doanh nghiệp, dòng dịch vụ / dòng tiền, khung chi tiết bên phải, ngăn kéo trên điện thoại)
   0.2 Ma trận mức liên quan (doanh nghiệp × yếu tố ngành; bấm ô xem chuỗi truyền dẫn).
   Dữ liệu: window.TELECOM.vc (data/telecom/value-chain.json qua scripts/build_telecom_industry.py); số định lượng đọc từ chuỗi window.TELECOM.series,
   BCTC window.TELECOM_FIN hoặc sự kiện có đơn vị, kỳ, nguồn trong bộ dữ liệu. Không vẽ chỉ tiêu không có số. Giả định mô phỏng gắn nhãn "giả định".
   Gọi từ telecom-dashboard.js: VTValueChain.mount(pane, ctx). */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const GC = {infra: '#5a6682', operator: '#2938A8', service: '#2a9fa3', customer: '#7a8399'};
const CASH = '#c98a00';
const LV = {d: '#1D2678', i: '#8997D6', l: '#dfe3ee', n: 'transparent'};

function mount(p, X) {
  const V = X.T.vc; if (!V) return false;
  const {nf, esc, el, per, go, srcLine, fin} = X;
  const NODE = new Map(V.nodes.map(n => [n.id, n])), CO = new Map(V.companies.map(c => [c.ticker, c]));
  const LVL = new Map(V.levels.map(l => [l.id, l.label]));
  const E = X.FE(), F = X.F, LI = F ? F.periods.length - 1 : -1;
  const tag = s => s === 'estimate' ? 'ước tính' : s === 'plan' ? 'kế hoạch' : s === 'derived' ? 'suy ra' : s === 'published' ? 'bên thứ ba công bố' : s === 'assumption' ? 'giả định' : '';
  const srcA = id => { const s = (X.T.sources || [])[id]; return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.org || s.name)}</a>` : ''; };

  // Giá trị KPI: chuỗi → BCTC → sự kiện có nguồn. Không có số → null (không vẽ).
  function kv(k) {
    if (k.series) {
      const s = X.T.series?.[k.series], pt = (s?.points || []).filter(x => fin(x[1])).at(-1); if (!pt || String(pt[0]) < '2025') return null;  /* chỉ số từ 2025 */
      return {v: nf(pt[1], k.digits ?? 1), u: s.unit, p: per(pt[0]), st: pt[2], src: srcA(pt[3])};
    }
    if (k.fin) {
      if (!E || !F || !F.data[k.fin]) return null;
      let v, u = 'tỷ đồng', p = 'TTM ' + X.LQ();
      if (k.dso) { v = E.ratio({m: 'receivables', avg: true}, {m: 'revenue'}, [k.fin], 'ttm', 365).values[LI]; u = 'ngày'; }
      else if (k.num) { v = E.ratio({m: k.num}, {m: k.den}, [k.fin], 'ttm', 100).values[LI]; u = '%'; }
      else { v = E.per(k.m, [k.fin], k.mode || 'ttm')[k.fin]?.[LI]; if (k.mode === 'q') p = 'cuối ' + X.LQ(); }
      if (!fin(v)) return null;
      return {v: nf(v, u === '%' ? 1 : 0), u, p, st: 'actual', src: X.FIN_SRC};
    }
    if (k.value == null) return null;
    return {v: typeof k.value === 'number' ? nf(k.value, Number.isInteger(k.value) ? 0 : 1) : esc(k.value), u: k.unit || '', p: k.period || '', st: k.status, src: Array.isArray(k.src) ? k.src.map(srcA).join(', ') : k.src != null ? srcA(k.src) : ''};
  }
  const kpiRow = k => { const x = kv(k); if (!x) return ''; const t = tag(x.st);
    return `<li><span class="tvc-kl">${esc(k.label)}</span><b>${x.v}</b><span class="tvc-ku">${esc(x.u)}</span><span class="tvc-kp">${esc(x.p)}${t ? ` · <i class="tvc-st tvc-st-${x.st}">${t}</i>` : ''}${x.src ? ' · ' + x.src : ''}</span></li>`; };
  const kpiList = ks => { const r = ks.map(kpiRow).filter(Boolean).join(''); return r ? `<ul class="tvc-kpis">${r}</ul>` : ''; };
  const chip = t => `<button type="button" class="vt-tk ls tvc-tkb" data-vc-tk="${t}">${t}</button>`;
  const card = (id, cls) => { const c = el('div', 'card tvc-card cl-wide-src ' + cls); /* cl-wide-src: compact-layout.js giữ cả hàng */ c.dataset.blockId = id; c.dataset.updateKind = 'manual'; c.dataset.cadence = 'quarterly'; c.dataset.refreshStatus = 'snapshot'; return c; };
  const S = (tag, attrs, inner) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}>${inner ?? ''}</${tag}>`;

  /* ======================= 0.1 Bản đồ hệ sinh thái ======================= */
  // Vị trí: 4 cột theo nhóm; hàng (slot) đặt tay để luồng không chồng nhau (luồng chỉ nối 2 cột liền kề; Nhà mạng nước ngoài → Thuê bao nước ngoài đi thẳng qua dải trống dưới cùng của cột Dịch vụ).
  const SLOT = {equip: 0, build: 1, tower: 2, om: 3, fiber: 4.2, mobile: 1.3, fixed: 2.7, entnet: 4.1, intl: 5.4, vas: 0, conn: 1.3, tv: 2.4, dc: 3.4, sol: 4.4, b2c: 1.2, b2b: 3.1, b2g: 4.4, abroad: 5.4};
  const COLS = V.groups.map(g => g.id), VW = 920, NW = 190, NH = 50, TOP = 30, PITCH = 62;
  const GAPX = (VW - 8 - COLS.length * NW) / (COLS.length - 1);
  const pos = {}; V.nodes.forEach(n => { pos[n.id] = {x: 4 + COLS.indexOf(n.group) * (NW + GAPX), y: TOP + (SLOT[n.id] ?? 0) * PITCH}; });
  const VH = Math.max(...Object.values(pos).map(q => q.y)) + NH + 6;
  const tkAt = id => V.companies.filter(c => c.nodes.includes(id)).map(c => c.ticker);
  // Cổng nối: mỗi nút chia đều điểm ra (phải) và điểm vào (trái) theo thứ tự cao độ đầu bên kia, tránh hai luồng trùng một điểm.
  const ports = {}; V.edges.forEach((e, i) => { (ports[e.from + '>out'] ||= []).push(i); (ports[e.to + '>in'] ||= []).push(i); });
  Object.entries(ports).forEach(([k, a]) => { const out = k.endsWith('out'); a.sort((i, j) => pos[out ? V.edges[i].to : V.edges[i].from].y - pos[out ? V.edges[j].to : V.edges[j].from].y); });
  const py = (node, dir, i) => { const a = ports[node + '>' + dir]; const k = a.indexOf(i); return pos[node].y + NH * (k + 1) / (a.length + 1); };
  function ecoSvg() {
    const head = COLS.map((g, i) => S('text', {x: 4 + i * (NW + GAPX) + NW / 2, y: 14, 'text-anchor': 'middle', class: 'tvc-colh', fill: GC[g]}, esc(V.groups[i].label.toUpperCase()))).join('');
    const edges = V.edges.map((e, i) => {
      const x1 = pos[e.from].x + NW, y1 = py(e.from, 'out', i), x2 = pos[e.to].x, y2 = py(e.to, 'in', i), dx = (x2 - x1) / 2;
      return S('path', {d: `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`, class: 'tvc-e', 'data-e': `${e.from}>${e.to}`, 'data-i': i},
        S('title', {}, esc(`${NODE.get(e.from).label} → ${NODE.get(e.to).label}: ${e.service} · tiền: ${e.cash}`)));
    }).join('');
    const nodes = V.nodes.map(n => {
      const {x, y} = pos[n.id], c = GC[n.group], tks = tkAt(n.id);
      let chips = '';
      if (tks.length) { let cx = x + 12; chips = tks.map(t => { const w = t.length * 7.4 + 10, s = S('g', {class: 'tvc-nt', 'data-vc-tk': t, tabindex: 0, role: 'button', 'aria-label': 'Chọn ' + t}, S('rect', {x: cx, y: y + 27, width: w, height: 16, rx: 4}) + S('text', {x: cx + w / 2, y: y + 39, 'text-anchor': 'middle'}, t)); cx += w + 4; return s; }).join(''); }
      const un = (n.unlisted || []).map(s => s.replace(/ \(.*\)/, '')); let ut = ''; for (const s of un) { const t = ut ? ut + ' · ' + s : s; if (t.length > (tks.length ? 0 : 30)) break; ut = t; }
      const sub = tks.length ? '' : S('text', {x: x + 12, y: y + 38, class: 'tvc-nsub'}, esc(ut || n.sub));
      return S('g', {class: 'tvc-n', 'data-n': n.id, tabindex: 0, role: 'button', 'aria-label': n.label},
        S('rect', {x, y, width: NW, height: NH, rx: 8, class: 'tvc-nb'}) + S('rect', {x, y: y + 6, width: 3, height: NH - 12, rx: 1.5, fill: c}) +
        S('text', {x: x + 12, y: y + 18, class: 'tvc-nl'}, esc(n.label)) + sub + chips + S('title', {}, esc(n.label + ' — ' + n.sub + (n.unlisted?.length ? ' · chưa niêm yết: ' + n.unlisted.join(', ') : ''))));
    }).join('');
    const defs = `<defs>${[['a', '#9AA3BD'], ['h', '#1D2678'], ['c', CASH]].map(([k, c]) => `<marker id="tvc-m${k}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="${c}"/></marker>`).join('')}</defs>`;
    return `<svg class="tvc-eco-svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Bản đồ hệ sinh thái viễn thông: hạ tầng và thiết bị, nhà mạng, dịch vụ và ứng dụng, khách hàng">${defs}${head}<g class="tvc-es">${edges}</g>${nodes}</svg>`;
  }
  // Danh sách thay sơ đồ trên màn hình hẹp.
  const ecoList = () => V.groups.map(g => `<div class="tvc-lg"><b style="color:${GC[g.id]}">${esc(g.label)}</b>${V.nodes.filter(n => n.group === g.id).map(n => { const t = tkAt(n.id); return `<div class="tvc-li" data-n="${n.id}" role="button" tabindex="0"><span>${esc(n.label)}</span>${t.length ? t.map(chip).join('') : `<small>${esc((n.unlisted || []).slice(0, 3).join(', ') || n.sub)}</small>`}</div>`; }).join('')}</div>`).join('');

  const eco = card('vt-ov-eco', 'tvc-eco');
  eco.innerHTML = `<div class="tvc-bar"><div class="tvc-seg" role="radiogroup" aria-label="Loại luồng"><button type="button" role="radio" aria-checked="true" class="active" data-mode="service">Dòng dịch vụ</button><button type="button" role="radio" aria-checked="false" data-mode="cash">Dòng tiền</button></div><div class="tvc-tks" aria-label="Doanh nghiệp niêm yết">${V.companies.map(c => chip(c.ticker)).join('')}</div></div>
    <div class="tvc-eco-body"><div class="tvc-eco-map">${ecoSvg()}<div class="tvc-eco-list">${ecoList()}</div></div><aside class="tvc-detail" aria-live="polite"></aside></div>
    <div class="tvc-legend"><span><i class="tvc-lsv"></i>dịch vụ, tài sản</span><span><i class="tvc-lcs"></i>thanh toán (ngược chiều dịch vụ)</span><span><i class="tvc-lhl"></i>đang chọn</span><span>${chip('Mã')} niêm yết · tên thường: chưa niêm yết</span></div>`;
  eco.append(el('div', 'pw-src', srcLine([...new Set(V.companies.flatMap(c => c.src))])));
  const det = eco.querySelector('.tvc-detail'), svg = eco.querySelector('svg');
  let mode = 'service', sel = null;
  const flowLine = f => { const [a, b] = f.split('>'), e = V.edges.find(x => x.from === a && x.to === b); if (!e) return '';
    return `<li><span>${esc(NODE.get(a).label)} <em>${mode === 'cash' ? '←' : '→'}</em> ${esc(NODE.get(b).label)}</span><small>${esc(mode === 'cash' ? e.cash : e.service)}</small></li>`; };
  function defaultDetail() {
    const n = V.companies.length, ops = NODE.get('mobile').unlisted.slice(0, 3).join(', ');
    return `<h4>Đọc sơ đồ</h4><p>${n} mã niêm yết nằm ở khâu hạ tầng, dịch vụ và nhà mạng nước ngoài. Nhà mạng di động trong nước (${esc(ops)}) chưa niêm yết.</p><p>Bấm một mã để xem khâu của mã, dịch vụ cung cấp, bên trả tiền, cách ghi nhận doanh thu và KPI. Bấm một khâu để xem các luồng vào, ra.</p>`;
  }
  function detailTk(t) {
    const c = CO.get(t);
    return `<button type="button" class="tvc-x" aria-label="Đóng">×</button><h4>${t} <small>${esc(c.name)}</small></h4>
      <dl><dt>Cung cấp</dt><dd>${esc(c.service)}</dd><dt>Ai trả tiền</dt><dd>${esc(c.payer)}</dd><dt>Ghi nhận doanh thu</dt><dd>${esc(c.recognition)}</dd></dl>
      ${kpiList(c.kpis)}${c.flows.length ? `<div class="tvc-dh">${mode === 'cash' ? 'Dòng tiền' : 'Dòng dịch vụ'}</div><ul class="tvc-fl">${c.flows.map(flowLine).join('')}</ul>` : ''}
      <div class="tvc-links">${go(c.go[0], c.go[1])}</div>`;
  }
  function detailNode(id) {
    const n = NODE.get(id), t = tkAt(id), fl = V.edges.filter(e => e.from === id || e.to === id).map(e => e.from + '>' + e.to);
    return `<button type="button" class="tvc-x" aria-label="Đóng">×</button><h4>${esc(n.label)} <small>${esc(n.sub)}</small></h4>
      ${t.length ? `<div class="tvc-dh">Niêm yết</div><div class="tvc-chips">${t.map(chip).join('')}</div>` : ''}${n.unlisted?.length ? `<div class="tvc-dh">Chưa niêm yết</div><p>${esc(n.unlisted.join(', '))}</p>` : ''}
      <div class="tvc-dh">${mode === 'cash' ? 'Dòng tiền' : 'Dòng dịch vụ'}</div><ul class="tvc-fl">${fl.map(flowLine).join('')}</ul>`;
  }
  function paint() {
    let on = null, hot = null;
    if (sel?.tk) { const c = CO.get(sel.tk); on = new Set(c.nodes); hot = new Set(c.flows); c.flows.forEach(f => f.split('>').forEach(x => on.add(x))); }
    else if (sel?.n) { on = new Set([sel.n]); hot = new Set(V.edges.filter(e => e.from === sel.n || e.to === sel.n).map(e => { on.add(e.from); on.add(e.to); return e.from + '>' + e.to; })); }
    svg.querySelectorAll('.tvc-e').forEach(p => { const h = hot?.has(p.dataset.e); p.classList.toggle('hot', !!h); p.classList.toggle('dim', !!hot && !h);
      p.setAttribute('marker-end', mode === 'service' ? `url(#tvc-m${h ? 'h' : 'a'})` : ''); p.setAttribute('marker-start', mode === 'cash' ? `url(#tvc-m${h ? 'h' : 'c'})` : ''); });
    svg.querySelectorAll('.tvc-n').forEach(g => { const h = on?.has(g.dataset.n); g.classList.toggle('hot', !!h); g.classList.toggle('dim', !!on && !h); });
    svg.querySelectorAll('.tvc-nt').forEach(g => g.classList.toggle('sel', g.dataset.vcTk === sel?.tk));
    eco.querySelectorAll('.tvc-li').forEach(g => { const h = on?.has(g.dataset.n); g.classList.toggle('hot', !!h); g.classList.toggle('dim', !!on && !h); });
    eco.querySelectorAll('.tvc-tks .tvc-tkb').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vcTk === sel?.tk)));
    svg.classList.toggle('cash', mode === 'cash');
    det.innerHTML = sel?.tk ? detailTk(sel.tk) : sel?.n ? detailNode(sel.n) : defaultDetail();
    det.classList.toggle('open', !!sel);
  }
  const onEco = e => {
    const m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; eco.querySelectorAll('[data-mode]').forEach(b => { b.setAttribute('aria-checked', String(b === m)); b.classList.toggle('active', b === m); }); paint(); return; }
    if (e.target.closest('.tvc-x')) { sel = null; paint(); return; }
    const t = e.target.closest('[data-vc-tk]'); if (t && CO.has(t.dataset.vcTk)) { sel = sel?.tk === t.dataset.vcTk ? null : {tk: t.dataset.vcTk}; paint(); return; }
    const n = e.target.closest('[data-n]'); if (n) { sel = sel?.n === n.dataset.n ? null : {n: n.dataset.n}; paint(); }
  };
  eco.addEventListener('click', onEco);
  det.addEventListener('click', e => { if (!eco.contains(det)) onEco(e); });
  // Điện thoại: khung chi tiết thành ngăn kéo dưới đáy màn hình; đưa ra <body> vì position:fixed bị lệch trong khối có transform.
  const body = eco.querySelector('.tvc-eco-body'), mq = matchMedia('(max-width:720px)');
  const place = () => { if (mq.matches) { if (det.parentNode !== document.body) document.body.append(det); } else if (det.parentNode !== body) body.append(det); };
  place(); mq.addEventListener?.('change', place);
  addEventListener('pv:toc', () => { if (sel && !eco.offsetParent) { sel = null; paint(); } });  // đổi tab: đóng ngăn kéo
  eco.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]:not(button)')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles: true})); } if (e.key === 'Escape' && sel) { sel = null; paint(); } });
  paint();
  // Bố cục theo bề rộng thật của khung (không theo màn hình): sơ đồ hẹp hơn 640px thì chữ quá nhỏ → đổi sang danh sách.
  const fit = (host, cls, min) => { const f = () => host.classList.toggle(cls, host.clientWidth > 0 && host.clientWidth < min); f(); setTimeout(f, 0); addEventListener('resize', f); if (window.ResizeObserver) new ResizeObserver(f).observe(host); };
  fit(eco, 'tvc-stack', 1000); fit(eco.querySelector('.tvc-eco-map'), 'tvc-narrow', 600);

  /* ======================= 0.2 Ma trận mức liên quan ======================= */
  const DR = V.drivers, ORDER = V.companies.map(c => c.ticker).filter(t => V.exposures[t]);
  const score = t => DR.reduce((a, d) => a + ({d: 3, i: 2, l: 0, n: 0}[V.exposures[t][d.id]?.lvl] || 0), 0);
  ORDER.sort((a, b) => score(b) - score(a));
  const mx = card('vt-ov-exposure', 'tvc-mx');
  const cell = (t, d) => { const x = V.exposures[t][d.id] || {lvl: 'n'}; return `<td><span role="button" tabindex="0" class="tvc-c tvc-c-${x.lvl}" data-t="${t}" data-d="${d.id}" aria-label="${t} × ${esc(d.label)}: ${esc(LVL.get(x.lvl))}" title="${t} × ${esc(d.label)}: ${esc(LVL.get(x.lvl))}"></span></td>`; };
  mx.innerHTML = `<div class="tvc-mxw"><table class="tvc-mxt"><thead><tr><th></th>${DR.map(d => `<th scope="col"><span>${esc(d.label)}</span></th>`).join('')}</tr></thead><tbody>${ORDER.map(t => `<tr><th scope="row">${chip(t)}</th>${DR.map(d => cell(t, d)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="tvc-legend">${V.levels.map(l => `<span><i class="tvc-c tvc-c-${l.id}"></i>${esc(l.label)}</span>`).join('')}<span>Liên quan không đồng nghĩa có lợi: chi phí, rủi ro cũng là liên quan.</span></div><div class="tvc-chain" aria-live="polite"></div>`;
  mx.append(el('div', 'pw-src', srcLine([...new Set(Object.values(V.exposures).flatMap(r => Object.values(r).flatMap(x => x.src || [])))])));
  function chain(t, d) {
    const x = V.exposures[t][d] || {lvl: 'n'}, D = DR.find(z => z.id === d);
    mx.querySelectorAll('.tvc-c[data-t]').forEach(b => b.classList.toggle('sel', b.dataset.t === t && b.dataset.d === d));
    const st = [['Yếu tố ngành', x.f || D.label], ['Hoạt động của doanh nghiệp', x.a], ['KPI vận hành', x.k], ['Dòng doanh thu, lợi nhuận, tiền', x.r], ['Điều kiện', x.c]].filter(s => s[1] && s[1] !== '—');
    mx.querySelector('.tvc-chain').innerHTML = `<div class="tvc-ch-h"><b>${t} × ${esc(D.label)}</b><span class="tvc-lvl tvc-c-${x.lvl}">${esc(LVL.get(x.lvl))}</span></div>
      <ol class="tvc-steps">${st.map(([k, v]) => `<li><small>${esc(k)}</small><span>${esc(v)}</span></li>`).join('')}</ol>${x.src?.length ? `<div class="pw-src">Cơ sở: ${x.src.map(srcA).join('; ')}</div>` : ''}`;
  }
  mx.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.tvc-c[data-t]')) { e.preventDefault(); e.target.click(); } });
  mx.addEventListener('click', e => { const b = e.target.closest('.tvc-c[data-t]'); if (b) chain(b.dataset.t, b.dataset.d);
    const t = e.target.closest('[data-vc-tk]'); if (t) { const lk = CO.get(t.dataset.vcTk)?.go; if (lk) { const a = document.createElement('a'); a.dataset.vtGo = lk[1]; a.hidden = true; mx.append(a); a.click(); a.remove(); } } });
  chain('CTR', 'ten');
  fit(mx, 'tvc-narrow', 760);

  /* ======================= Ghép vào tab ======================= */
  const listedN = V.companies.length, opsN = NODE.get('mobile').unlisted.slice(0, 3).join(', ');
  const ctr = CO.get('CTR'), fox = CO.get('FOX');
  const by = lvl => DR.map(d => [d.label, ORDER.filter(t => V.exposures[t][d.id]?.lvl === lvl)]).filter(x => x[1].length);
  const q1 = X.qpanel('0.1', 'Doanh nghiệp niêm yết nằm ở khâu nào của chuỗi?', [eco],
    `${listedN} mã niêm yết nằm ở hạ tầng, thiết bị, dịch vụ và nhà mạng nước ngoài; nhà mạng di động trong nước (${esc(opsN)}) chưa niêm yết. Vì vậy, chi tiêu đầu tư mạng của nhà mạng đến cổ phiếu niêm yết chủ yếu qua <b>CTR</b> (xây lắp, vận hành, cho thuê trạm), còn cước thuê bao Internet cố định qua <b>FOX</b>.`);
  const q2 = X.qpanel('0.2', 'Doanh nghiệp nào chịu tác động trực tiếp từ từng yếu tố ngành?', [mx],
    `Liên quan trực tiếp: ${by('d').map(([l, a]) => `${esc(l)} – ${a.map(t => `<b>${t}</b>`).join(', ')}`).join('; ')}. Ô xám nhạt là ít liên quan, ô trống là chưa đủ cơ sở để xếp mức.`);
  [q1, q2].forEach(q => q && p.append(q));
}

const CSS = `
.tvc-card{padding:14px 16px}
.tvc-bar{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin-bottom:10px}
.tvc-seg{display:inline-flex;border:1px solid var(--line,#d6dbe8);border-radius:8px;overflow:hidden}.tvc-seg button{border:0;background:transparent;padding:6px 12px;font:600 12.5px Inter,sans-serif;color:var(--muted,#7a8399);cursor:pointer}
.tvc-seg button[aria-checked=true]{background:#1D2678!important;color:#fff!important}
.tvc-tks,.tvc-chips{display:flex;flex-wrap:wrap;gap:5px}.tvc-tkb[aria-pressed=true]{background:#1D2678!important;color:#fff!important;border-color:#1D2678!important}
.tvc-eco-body{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}
.tvc-eco-svg{display:block;width:100%;height:auto}.tvc-eco-list{display:none}
.tvc-colh{font:700 11px Inter,sans-serif;letter-spacing:.06em}
.tvc-n{cursor:pointer;transition:opacity .15s}.tvc-nb{fill:var(--card,#fff);stroke:var(--line,#d6dbe8);stroke-width:1}
.tvc-n:hover .tvc-nb,.tvc-n:focus .tvc-nb{stroke:#2938A8}.tvc-n.hot .tvc-nb{stroke:#1D2678;stroke-width:2}.tvc-n.dim{opacity:.28}
.tvc-nl{font:600 12.5px Inter,sans-serif;fill:var(--ink,#1d2333)}.tvc-nsub{font:400 10.5px Inter,sans-serif;fill:var(--muted,#7a8399)}
.tvc-nt{cursor:pointer}.tvc-nt rect{fill:#eef1fa;stroke:#c9d0ee}.tvc-nt text{font:700 10.5px Inter,sans-serif;fill:#1D2678}.tvc-nt:hover rect,.tvc-nt.sel rect{fill:#1D2678;stroke:#1D2678}.tvc-nt:hover text,.tvc-nt.sel text{fill:#fff}
.tvc-e{fill:none;stroke:#b9c0d4;stroke-width:1.4;transition:opacity .15s}.cash .tvc-e{stroke:${CASH};stroke-dasharray:5 4;opacity:.7}
.tvc-e.hot{stroke:#1D2678;stroke-width:2.4;opacity:1}.cash .tvc-e.hot{stroke:#1D2678}.tvc-e.dim{opacity:.12}
.tvc-detail{border-left:1px solid var(--line,#d6dbe8);padding:2px 0 2px 16px;font-size:12.5px;line-height:1.5;min-height:200px}
.tvc-detail h4{margin:0 0 6px;font:700 15px Inter,sans-serif}.tvc-detail h4 small{font-weight:500;color:var(--muted,#7a8399);font-size:12px;margin-left:4px}
.tvc-detail p{margin:0 0 8px;color:var(--ink2,#3b4256)}.tvc-detail dl{margin:0 0 8px}.tvc-detail dt{font:700 10.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#7a8399);margin-top:6px}.tvc-detail dd{margin:1px 0 0}
.tvc-x{display:none;float:right;border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer;color:var(--muted,#7a8399)}
.tvc-dh{margin:12px 0 6px;font:700 10.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--muted,#7a8399)}.tvc-dh small{text-transform:none;letter-spacing:0;font-weight:500;margin-left:6px}
.tvc-fl{list-style:none;margin:0;padding:0}.tvc-fl li{display:flex;flex-direction:column;padding:4px 0;border-bottom:1px dashed var(--line,#e3e7f0)}.tvc-fl em{font-style:normal;color:#1D2678;font-weight:700}.tvc-fl small{color:var(--muted,#7a8399)}
.tvc-st{font-style:normal;padding:0 5px;border-radius:4px;background:#eef1fa;color:#1D2678}.tvc-st-estimate,.tvc-st-plan{background:#fff4dc;color:#7a5200}.tvc-st-assumption{background:#fde8ec;color:#8c1d36}.tvc-st-derived{background:#e4f5f5;color:#1d6f72}.tvc-st-published{background:#efeff3;color:#3d4653}
.tvc-links{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:10px}.tvc-lnk{border:0;background:transparent;padding:0;font:600 12px Inter,sans-serif;color:#2938A8;cursor:pointer}
.tvc-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;font-size:11.5px;color:var(--muted,#7a8399);align-items:center}.tvc-legend i{display:inline-block;vertical-align:middle;margin-right:6px}
.tvc-lsv{width:22px;border-top:2px solid #9AA3BD}.tvc-lcs{width:22px;border-top:2px dashed ${CASH}}.tvc-lhl{width:22px;border-top:3px solid #1D2678}
.tvc-mxw{overflow-x:auto}.tvc-mxt{border-collapse:separate;border-spacing:3px;width:100%;table-layout:fixed}.tvc-mxt th{font:600 11.5px Inter,sans-serif;color:var(--ink2,#3b4256);text-align:center;vertical-align:bottom;padding:2px}.tvc-mxt th[scope=row]{text-align:left;width:64px}.tvc-mxt thead th:first-child{width:64px}
.tvc-mx table.tvc-mxt{display:table!important;min-width:0!important}.tvc-mx .tvc-mxt td,.tvc-mx .tvc-mxt th{padding:1px!important;border:0!important;background:transparent!important}.tvc-c{display:block;width:100%;height:28px;border-radius:5px;border:1px solid transparent;cursor:pointer;padding:0}
.tvc-c-d{background:${LV.d}!important}.tvc-c-i{background:${LV.i}!important}.tvc-c-l{background:${LV.l}!important}.tvc-c-n{background:transparent!important;border:1px dashed var(--line,#c9d0e0)!important}
.tvc-c.sel,.tvc-c:hover{outline:2px solid #59C5C8;outline-offset:1px}
.tvc-legend .tvc-c{display:inline-block;width:14px;height:14px;cursor:default}
.tvc-chain{margin-top:12px;padding-top:12px;border-top:1px solid var(--line,#d6dbe8)}.tvc-ch-h{display:flex;gap:10px;align-items:center;margin-bottom:8px;font-size:13.5px}
.tvc-lvl{font:600 11px Inter,sans-serif;padding:2px 8px;border-radius:10px;color:#fff}.tvc-lvl.tvc-c-l{color:var(--ink,#1d2333)}.tvc-lvl.tvc-c-n{color:var(--muted,#7a8399)}
.tvc-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0}
.tvc-steps li{min-width:0;overflow-wrap:anywhere;position:relative;padding:6px 18px 6px 10px;font-size:12.5px;line-height:1.45;border-left:2px solid #2938A8}.tvc-steps li:not(:last-child)::after{content:'→';position:absolute;right:3px;top:6px;color:#2938A8;font-weight:700}
.tvc-steps small{display:block;font:700 10.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#7a8399);margin-bottom:2px}
:root[data-theme=dark] .tvc-nt rect{fill:#232D5E;stroke:#3a4590}:root[data-theme=dark] .tvc-nt text{fill:#C9CFEA}:root[data-theme=dark] .tvc-e.hot,:root[data-theme=dark] .cash .tvc-e.hot{stroke:#9fb0ff}:root[data-theme=dark] .tvc-n.hot .tvc-nb{stroke:#9fb0ff}
:root[data-theme=dark] .tvc-c-d{background:#6f82ff!important}:root[data-theme=dark] .tvc-c-i{background:#3f4c95!important}:root[data-theme=dark] .tvc-c-l{background:#2A2A2A!important}:root[data-theme=dark] .tvc-st{background:#232D5E;color:#C9CFEA}
:root[data-theme=dark] .tvc-seg button[aria-checked=true],:root[data-theme=dark] .tvc-tkb[aria-pressed=true]{background:#2938A8!important}
:root[data-theme=dark] .tvc-st-estimate,:root[data-theme=dark] .tvc-st-plan{background:#3A3410;color:#FFD45D}:root[data-theme=dark] .tvc-st-assumption{background:#43172A;color:#FF7A8A}:root[data-theme=dark] .tvc-st-derived{background:#123B33;color:#4FD69C}:root[data-theme=dark] .tvc-st-published{background:#232D5E;color:#C9CFEA}
.tvc-stack .tvc-eco-body{grid-template-columns:1fr}.tvc-stack .tvc-detail{border-left:0;border-top:1px solid var(--line,#d6dbe8);padding:12px 0 0;min-height:0}
.tvc-narrow .tvc-eco-svg{display:none}.tvc-narrow .tvc-eco-list{display:grid;gap:10px}
.tvc-mx.tvc-narrow .tvc-mxt th span{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;max-height:120px;font-size:10.5px}.tvc-mx.tvc-narrow .tvc-mxt th[scope=row],.tvc-mx.tvc-narrow .tvc-mxt thead th:first-child{width:52px}.tvc-mx.tvc-narrow .tvc-c{height:24px}.tvc-mx.tvc-narrow .tvc-mxt{border-spacing:2px}
 .tvc-lg>b{display:block;font:700 11px Inter,sans-serif;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
 .tvc-li{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;padding:6px 8px;border-left:3px solid var(--line,#d6dbe8);margin-bottom:4px;cursor:pointer}.tvc-li>span{font-weight:600;font-size:13px;margin-right:4px}.tvc-li small{color:var(--muted,#7a8399);font-size:11.5px}.tvc-li.hot{border-left-color:#1D2678;background:color-mix(in srgb,var(--card,#fff) 92%,#1D2678 6%)}.tvc-li.dim{opacity:.4}
@media (max-width:720px){
 .tvc-detail{position:fixed;left:0;right:0;bottom:0;z-index:1200;max-height:72vh;overflow:auto;background:var(--card,#fff);border-top:1px solid var(--line,#d6dbe8);border-radius:14px 14px 0 0;padding:14px 16px 28px;box-shadow:0 -6px 20px rgba(0,0,0,.12);transform:translateY(105%);transition:transform .2s}
 .tvc-detail.open{transform:none}.tvc-x{display:block}
 .tvc-ub{grid-template-columns:96px minmax(0,1fr) 48px}}
`;
function install() { if (document.getElementById('tvc-css')) return; const s = document.createElement('style'); s.id = 'tvc-css'; s.textContent = CSS; document.head.append(s); }
window.VTValueChain = {mount: (p, X) => { install(); return mount(p, X); }};
})();
