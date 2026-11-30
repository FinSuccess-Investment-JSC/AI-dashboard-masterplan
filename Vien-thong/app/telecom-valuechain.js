/* Viễn thông · Tổng quan ngành › Bản đồ ngành (30/11/2026): 3 module
   0.1 Bản đồ hệ sinh thái (khâu × doanh nghiệp, dòng dịch vụ / dòng tiền, khung chi tiết bên phải, ngăn kéo trên điện thoại)
   0.2 Mô hình kinh doanh (Di động · Internet cố định · TowerCo · Xây lắp · Vận hành khai thác; mỗi mô hình một hình SVG + công thức + KPI + biến số)
   0.3 Ma trận mức liên quan (doanh nghiệp × yếu tố ngành; bấm ô xem chuỗi truyền dẫn).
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
  const MODEL = new Map(V.models.map(m => [m.id, m]));
  const LVL = new Map(V.levels.map(l => [l.id, l.label]));
  const E = X.FE(), F = X.F, LI = F ? F.periods.length - 1 : -1;
  const tag = s => s === 'estimate' ? 'ước tính' : s === 'plan' ? 'kế hoạch' : s === 'derived' ? 'suy ra' : s === 'published' ? 'bên thứ ba công bố' : s === 'assumption' ? 'giả định' : '';
  const srcA = id => { const s = (X.T.sources || [])[id]; return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.org || s.name)}</a>` : ''; };

  // Giá trị KPI: chuỗi → BCTC → sự kiện có nguồn. Không có số → null (không vẽ).
  function kv(k) {
    if (k.series) {
      const s = X.T.series?.[k.series], pt = (s?.points || []).filter(x => fin(x[1])).at(-1); if (!pt) return null;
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
  const card = (id, cls) => { const c = el('div', 'card tvc-card ' + cls); c.dataset.blockId = id; c.dataset.updateKind = 'manual'; c.dataset.cadence = 'quarterly'; c.dataset.refreshStatus = 'snapshot'; return c; };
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
    const c = CO.get(t); const ms = c.models.map(m => `<button type="button" class="tvc-lnk" data-vc-model="${m}">Mô hình ${esc(MODEL.get(m).label)} →</button>`).join('');
    return `<button type="button" class="tvc-x" aria-label="Đóng">×</button><h4>${t} <small>${esc(c.name)}</small></h4>
      <dl><dt>Cung cấp</dt><dd>${esc(c.service)}</dd><dt>Ai trả tiền</dt><dd>${esc(c.payer)}</dd><dt>Ghi nhận doanh thu</dt><dd>${esc(c.recognition)}</dd></dl>
      ${kpiList(c.kpis)}${c.flows.length ? `<div class="tvc-dh">${mode === 'cash' ? 'Dòng tiền' : 'Dòng dịch vụ'}</div><ul class="tvc-fl">${c.flows.map(flowLine).join('')}</ul>` : ''}
      <div class="tvc-links">${ms}${go(c.go[0], c.go[1])}</div>`;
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
    const mm = e.target.closest('[data-vc-model]'); if (mm) { explorer.select(mm.dataset.vcModel); sel = null; paint(); exCard.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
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

  /* ======================= 0.2 Mô hình kinh doanh ======================= */
  const yv = (k, y) => X.yearly(k).get(String(y));
  const lastIn = (k, y) => (X.T.series?.[k]?.points || []).filter(x => fin(x[1]) && x[0].startsWith(String(y))).at(-1)?.[1];
  // Kinh tế đơn vị một trạm của CTR (năm có đủ số): doanh thu, giá vốn, LN gộp/trạm bình quân; CAPEX/trạm xây mới; giá thuê mỗi lượt suy ra.
  function towerUnit() {
    const m = MODEL.get('towerco'), Y = +m.capex.period, rev = yv('ctr_rev_infra', Y), a = yv('ctr_towers', Y - 1), b = yv('ctr_towers', Y), gm = yv('ctr_gm_infra', Y), ten = lastIn('ctr_tenancy', Y);
    if (![rev, a, b, gm].every(fin)) return null;
    const avg = (a + b) / 2, revT = rev * 1000 / avg, cogsT = revT * (1 - gm / 100), capexT = b > a ? m.capex.value * 1000 / (b - a) : null;
    return {Y, avg, revT, cogsT, gpT: revT - cogsT, capexT, ten, price: fin(ten) ? revT / ten / 12 : null, a, b, gm, rev};
  }
  const towerSvg = () => {
    const tw = (x, n) => { const ant = ['#2938A8', '#2a9fa3', '#c98a00'].slice(0, n).map((c, i) => S('rect', {x: x + (i % 2 ? 14 : -22), y: 34 + i * 26, width: 8, height: 20, rx: 2, fill: c})).join('');
      const rv = 28 * n, cost = 26;
      return S('path', {d: `M${x - 14} 150 L${x} 26 L${x + 14} 150 M${x - 9} 108 L${x + 9} 108 M${x - 5} 70 L${x + 5} 70`, class: 'tvc-tw'}) + ant +
        S('text', {x, y: 170, 'text-anchor': 'middle', class: 'tvc-t1'}, `${n} khách thuê`) +
        S('rect', {x: x - 26, y: 186, width: 22, height: rv, class: 'tvc-bar-r'}) + S('rect', {x: x + 4, y: 186, width: 22, height: cost, class: 'tvc-bar-c'}) +
        S('text', {x: x - 15, y: 186 + rv + 13, 'text-anchor': 'middle', class: 'tvc-t2'}, `${n}×`) + S('text', {x: x + 15, y: 186 + cost + 13, 'text-anchor': 'middle', class: 'tvc-t2'}, '≈1×');
    };
    return `<svg viewBox="0 0 560 320" class="tvc-viz-svg" role="img" aria-label="Minh họa: cùng một trạm, thêm khách thuê thì doanh thu tăng theo số khách thuê, chi phí trạm gần như không đổi">${tw(110, 1)}${tw(280, 2)}${tw(450, 3)}
      <g class="tvc-key">${S('rect', {x: 120, y: 302, width: 10, height: 10, class: 'tvc-bar-r'})}${S('text', {x: 136, y: 311, class: 'tvc-t2'}, 'doanh thu trạm')}${S('rect', {x: 250, y: 302, width: 10, height: 10, class: 'tvc-bar-c'})}${S('text', {x: 266, y: 311, class: 'tvc-t2'}, 'chi phí trạm (đất, điện, bảo trì)')}</g></svg>`;
  };
  const mobileSvg = () => {
    const pt = k => (X.T.series?.[k]?.points || []).filter(x => fin(x[1])).at(-1);
    const b5 = pt('bts_5g'), c5 = pt('cov_5g'), s5 = pt('subs_5g'), ms = pt('mob_subs');
    const bts = x => S('path', {d: `M${x - 10} 170 L${x} 96 L${x + 10} 170`, class: 'tvc-tw'}) + [18, 30, 42].map(r => S('path', {d: `M${x - r * .7} ${96 - r * .7} A${r} ${r} 0 0 1 ${x + r * .7} ${96 - r * .7}`, class: 'tvc-arc'})).join('');
    const ppl = (x, y) => S('circle', {cx: x, cy: y, r: 5, class: 'tvc-pp'}) + S('path', {d: `M${x - 7} ${y + 16} Q${x} ${y + 4} ${x + 7} ${y + 16}`, class: 'tvc-pp'});
    const lab = (x, y, a, b) => S('text', {x, y, 'text-anchor': 'middle', class: 'tvc-t1'}, a) + (b ? S('text', {x, y: y + 14, 'text-anchor': 'middle', class: 'tvc-t2'}, b) : '');
    return `<svg viewBox="0 0 560 320" class="tvc-viz-svg" role="img" aria-label="Mạng di động: trạm BTS, truyền dẫn về lõi mạng, vùng phủ sóng, thuê bao cá nhân và doanh nghiệp">
      ${bts(70)}${bts(150)}${S('path', {d: 'M70 170 H230 M150 170 V170', class: 'tvc-ln'})}${S('rect', {x: 230, y: 150, width: 96, height: 40, rx: 8, class: 'tvc-box'})}${lab(278, 174, 'Lõi mạng')}
      ${lab(110, 196, 'Trạm BTS · truyền dẫn', b5 ? `trạm 5G: ${nf(b5[1], 0)} (${per(b5[0])})` : '')}
      ${S('path', {d: 'M326 170 H372', class: 'tvc-ln', 'marker-end': 'url(#tvc-mv)'})}
      ${[0, 1, 2, 3, 4, 5].map(i => ppl(392 + (i % 3) * 26, 120 + Math.floor(i / 3) * 34)).join('')}${lab(418, 206, 'Thuê bao cá nhân', ms ? `${nf(ms[1], 1)} triệu (${per(ms[0])})` : '')}
      ${S('rect', {x: 480, y: 120, width: 50, height: 58, rx: 4, class: 'tvc-box'})}${[0, 1, 2].map(r => [0, 1].map(c => S('rect', {x: 490 + c * 18, y: 130 + r * 15, width: 10, height: 8, class: 'tvc-win'})).join('')).join('')}${lab(505, 206, 'Doanh nghiệp')}
      ${S('path', {d: 'M450 238 C380 270,200 270,120 238', class: 'tvc-ln tvc-cash', 'marker-end': 'url(#tvc-mc2)'})}${lab(285, 282, 'cước = thuê bao × ARPU × số tháng', '')}
      ${c5 ? lab(110, 40, `Phủ sóng 5G: ${nf(c5[1], 1)}% dân số`, per(c5[0])) : ''}${s5 ? lab(440, 82, `Thuê bao 5G: ${nf(s5[1], 1)} triệu`, per(s5[0])) : ''}
      <defs><marker id="tvc-mv" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#2938A8"/></marker><marker id="tvc-mc2" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="${CASH}"/></marker></defs></svg>`;
  };
  const ftthSvg = (take, n) => {
    const on = Math.round(take / 100 * n), cols = 5;
    const house = (i) => { const x = 330 + (i % cols) * 44, y = 40 + Math.floor(i / cols) * 58, c = i < on;
      return S('path', {d: `M${x} ${y + 14} L${x + 15} ${y} L${x + 30} ${y + 14} V${y + 36} H${x} Z`, class: c ? 'tvc-h on' : 'tvc-h'}) + (c ? S('path', {d: `M${x + 15} ${y + 36} V${y + 44}`, class: 'tvc-drop'}) : ''); };
    return `<svg viewBox="0 0 560 320" class="tvc-viz-svg" role="img" aria-label="Mạng cáp quang: lõi, cáp trục, điểm chia, hộ đã kéo cáp tới; hộ tô màu là hộ đã kết nối">
      ${S('rect', {x: 14, y: 132, width: 74, height: 44, rx: 8, class: 'tvc-box'})}${S('text', {x: 51, y: 158, 'text-anchor': 'middle', class: 'tvc-t1'}, 'Lõi mạng')}
      ${S('path', {d: 'M88 154 H170', class: 'tvc-fib'})}${S('text', {x: 129, y: 145, 'text-anchor': 'middle', class: 'tvc-t2'}, 'cáp trục')}
      ${[70, 154, 238].map(y => S('path', {d: `M170 154 C220 154,230 ${y},280 ${y}`, class: 'tvc-fib thin'})).join('')}
      ${[70, 154, 238].map(y => S('circle', {cx: 290, cy: y, r: 8, class: 'tvc-split'})).join('')}${S('text', {x: 236, y: 290, 'text-anchor': 'middle', class: 'tvc-t2'}, 'cáp phân phối · điểm chia')}
      ${Array.from({length: n}, (_, i) => house(i)).join('')}
      ${S('text', {x: 418, y: 290, 'text-anchor': 'middle', class: 'tvc-t1'}, `${n} hộ đã kéo cáp tới · ${on} hộ kết nối`)}
      <g class="tvc-key">${S('path', {d: 'M318 302 l6 -5 l6 5 v6 h-12z', class: 'tvc-h on'})}${S('text', {x: 336, y: 309, class: 'tvc-t2'}, 'đã kết nối')}${S('path', {d: 'M410 302 l6 -5 l6 5 v6 h-12z', class: 'tvc-h'})}${S('text', {x: 428, y: 309, class: 'tvc-t2'}, 'có thể kết nối, chưa dùng')}</g></svg>`;
  };
  const buildSvg = () => {
    const st = ['Đấu thầu', 'Ký hợp đồng', 'Thi công', 'Ghi nhận doanh thu', 'Thu tiền'], x0 = 40, dx = 120;
    return `<svg viewBox="0 0 560 320" class="tvc-viz-svg" role="img" aria-label="Vòng đời hợp đồng xây lắp: đấu thầu, ký hợp đồng, thi công, ghi nhận doanh thu theo tiến độ, thu tiền; thu tiền đi sau ghi nhận nên phát sinh phải thu">
      ${S('path', {d: `M${x0} 60 H${x0 + 4 * dx}`, class: 'tvc-ln'})}
      ${st.map((s, i) => S('circle', {cx: x0 + i * dx, cy: 60, r: 9, class: 'tvc-dot' + (i === 3 ? ' rec' : i === 4 ? ' pay' : '')}) + S('text', {x: x0 + i * dx, y: 34, 'text-anchor': 'middle', class: 'tvc-t1'}, s)).join('')}
      ${S('text', {x: 16, y: 122, class: 'tvc-t2'}, 'Tiến độ, ghi nhận')}${[0, 1, 2, 3].map(i => S('rect', {x: x0 + 2 * dx + i * 30, y: 132, width: 26, height: 24, rx: 3, class: 'tvc-bar-r', opacity: .45 + i * .18})).join('')}
      ${S('text', {x: x0 + 2 * dx + 60, y: 176, 'text-anchor': 'middle', class: 'tvc-t2'}, 'doanh thu theo % hoàn thành')}
      ${S('text', {x: 16, y: 222, class: 'tvc-t2'}, 'Thanh toán')}${[0, 1].map(i => S('rect', {x: x0 + 3 * dx + 10 + i * 46, y: 232, width: 40, height: 24, rx: 3, class: 'tvc-bar-c2'})).join('')}
      ${S('path', {d: `M${x0 + 2 * dx} 196 H${x0 + 3 * dx + 10}`, class: 'tvc-gap'})}${S('text', {x: x0 + 2.5 * dx + 5, y: 212, 'text-anchor': 'middle', class: 'tvc-t2 tvc-warn'}, 'chênh lệch = phải thu, dở dang')}
      ${S('text', {x: 280, y: 296, 'text-anchor': 'middle', class: 'tvc-t2'}, 'minh họa cơ chế, không theo tỷ lệ số liệu')}</svg>`;
  };
  const omSvg = () => {
    const st = ['Hợp đồng dịch vụ', 'Vận hành', 'Bảo trì', 'Đo SLA', 'Thanh toán', 'Gia hạn'], cx = 280, cy = 158, R = 112;
    const P = st.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / st.length; return [cx + R * Math.cos(a) * 1.45, cy + R * Math.sin(a)]; });
    const arcs = P.map((p, i) => { const q = P[(i + 1) % P.length]; return S('path', {d: `M${p[0]} ${p[1]} Q${cx + (p[0] + q[0] - 2 * cx) * .75} ${cy + (p[1] + q[1] - 2 * cy) * .75} ${q[0]} ${q[1]}`, class: 'tvc-loop' + (i === 3 ? ' cash' : ''), 'marker-end': 'url(#tvc-mo)'}); }).join('');
    return `<svg viewBox="0 0 560 320" class="tvc-viz-svg" role="img" aria-label="Vòng lặp vận hành khai thác: hợp đồng dịch vụ, vận hành, bảo trì, đo SLA, thanh toán, gia hạn; trạm BTS ở giữa thuộc nhà mạng">
      <defs><marker id="tvc-mo" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#2a9fa3"/></marker></defs>${arcs}
      ${S('path', {d: `M${cx - 12} ${cy + 30} L${cx} ${cy - 34} L${cx + 12} ${cy + 30}`, class: 'tvc-tw'})}${S('text', {x: cx, y: cy + 48, 'text-anchor': 'middle', class: 'tvc-t2'}, 'trạm của nhà mạng')}
      ${P.map((p, i) => S('rect', {x: p[0] - 58, y: p[1] - 14, width: 116, height: 28, rx: 14, class: 'tvc-pill' + (i === 4 ? ' cash' : '')}) + S('text', {x: p[0], y: p[1] + 4, 'text-anchor': 'middle', class: 'tvc-t1'}, st[i])).join('')}</svg>`;
  };
  // Mô phỏng TowerCo: đầu vào gắn nhãn thực tế / suy ra / giả định; kết quả là số mô phỏng.
  function towerSim(u) {
    const m = MODEL.get('towerco'), life = m.life.value, last = k => (X.T.series?.[k]?.points || []).filter(x => fin(x[1])).at(-1);
    const tw = last('ctr_towers'), tn = last('ctr_tenancy');
    if (!u || !tw || !tn || !fin(u.price) || !fin(u.capexT)) return '';
    const opex = Math.max(0, u.cogsT - u.capexT / life);
    const F_ = [['tw', 'Số trạm', tw[1], 100, 50, 0, 'trạm', `thực tế ${per(tw[0])}`, 'actual'], ['tn', 'Tenancy', tn[1], .01, 2, 2, 'lần', `thực tế ${per(tn[0])}`, 'actual'],
      ['pr', 'Giá thuê mỗi lượt', u.price, .1, 1, 1, 'triệu đồng/tháng', `suy ra năm ${u.Y}`, 'derived'], ['op', 'Chi phí tiền mặt mỗi trạm', opex, 1, 0, 0, 'triệu đồng/năm', `giả định: giá vốn/trạm trừ khấu hao ${life} năm`, 'assumption'],
      ['cx', 'CAPEX mỗi trạm mới', u.capexT, 5, 0, 0, 'triệu đồng', `suy ra năm ${u.Y}`, 'derived']];
    const rows = F_.map(([k, l, v, step, , d, unit, note, st]) => `<label class="tvc-in"><span>${l}<small>${unit} · <i class="tvc-st tvc-st-${st}">${esc(note)}</i></small></span><input type="number" data-k="${k}" value="${(Math.round(v * 10 ** d) / 10 ** d)}" step="${step}" min="0"></label>`).join('');
    return `<div class="tvc-sim" data-def='${JSON.stringify(Object.fromEntries(F_.map(f => [f[0], f[2]])))}'><div class="tvc-dh">Mô phỏng một TowerCo <small>kết quả là số mô phỏng, không phải số công bố</small></div><div class="tvc-ins">${rows}</div><div class="tvc-out"></div><button type="button" class="tvc-lnk tvc-reset">Đặt lại số mặc định</button></div>`;
  }
  function simCalc(box) {
    const g = k => +box.querySelector(`[data-k="${k}"]`).value || 0, tw = g('tw'), tn = g('tn'), pr = g('pr'), op = g('op'), cx = g('cx');
    const rev = tw * tn * pr * 12 / 1000, cost = tw * op / 1000, eb = rev - cost, perT = tn * pr * 12 - op, pb = perT > 0 ? cx / perT : null, add = pr * 12;
    box.querySelector('.tvc-out').innerHTML = [['Doanh thu năm', nf(rev, 0), 'tỷ đồng'], ['EBITDA', nf(eb, 0), 'tỷ đồng'], ['Biên EBITDA', rev ? nf(eb / rev * 100, 1) : '—', '%'], ['Hoàn vốn một trạm mới', pb ? nf(pb, 1) : 'không hoàn vốn', pb ? 'năm' : '']]
      .map(([l, v, u]) => `<div><small>${l}</small><b>${v}</b> <span>${u}</span></div>`).join('') + `<p>Thêm một khách thuê trên trạm sẵn có: +${nf(add, 0)} triệu đồng doanh thu/năm, chi phí trạm gần như giữ nguyên (giả định).</p>`;
  }
  function unitChart(u) {
    if (!u) return '';
    const bars = [['Doanh thu/trạm', u.revT, null], ['Giá vốn/trạm', u.cogsT, 'c'], ['LN gộp/trạm', u.gpT, 'g']].filter(b => fin(b[1]));
    const mx = Math.max(...bars.map(b => b[1]), u.capexT || 0);
    const bar = ([l, v, c]) => `<div class="tvc-ub"><span>${l}</span><i style="width:${(v / mx * 100).toFixed(1)}%" class="${c || ''}"></i><b>${nf(v, 1)}</b></div>`;
    return `<div class="tvc-dh">Kinh tế đơn vị CTR năm ${u.Y} <small>triệu đồng · suy ra từ số công bố</small></div><div class="tvc-ue">${bars.map(bar).join('')}
      ${fin(u.capexT) ? `<div class="tvc-ub sep"><span>CAPEX/trạm mới</span><i style="width:${(u.capexT / mx * 100).toFixed(1)}%" class="x"></i><b>${nf(u.capexT, 0)}</b></div>` : ''}</div>
      <p class="tvc-fn">Doanh thu ${nf(u.rev, 0)} tỷ đồng ÷ ${nf(u.avg, 0)} trạm bình quân (${nf(u.a, 0)} → ${nf(u.b, 0)}); giá vốn theo biên gộp mảng ${nf(u.gm, 1)}% (gồm khấu hao, chưa tách EBITDA); CAPEX = ${nf(MODEL.get('towerco').capex.value, 1)} tỷ đồng đầu tư xây mới ÷ ${nf(u.b - u.a, 0)} trạm tăng thêm.${fin(u.price) ? ` Giá thuê suy ra ≈ ${nf(u.price, 1)} triệu đồng/lượt/tháng (tenancy ${nf(u.ten, 2)}).` : ''}</p>`;
  }
  const VIZ = {mobile: mobileSvg, towerco: towerSvg, build: buildSvg, om: omSvg};
  const exCard = card('vt-ov-models', 'tvc-ex');
  const explorer = {cur: null, select(id) {
    const m = MODEL.get(id) || V.models[0]; this.cur = m.id;
    exCard.querySelectorAll('[data-vc-m]').forEach(b => { const on = b.dataset.vcM === m.id; b.setAttribute('aria-selected', String(on)); b.classList.toggle('active', on); });
    const fx = m.formula.map(f => `<div class="tvc-fx"><b>${esc(f.name)}</b><span>${esc(f.expr)}</span></div>`).join('');
    const tks = m.tickers.filter(t => CO.has(t)).map(chip).join(' ');
    let viz = '', extra = '';
    if (id === 'ftth') {
      const def = (X.T.series?.ftth_hh_pct?.points || []).filter(x => fin(x[1])).at(-1), pr = m.sim.price;
      const t0 = def ? def[1] : 50;
      viz = `<div class="tvc-ftth-viz">${ftthSvg(t0, m.sim.passed)}</div><div class="tvc-slider"><label>Take-up <b class="tvc-tv">${nf(t0, 0)}%</b><input type="range" min="0" max="100" step="1" value="${Math.round(t0)}" class="tvc-take"></label>
        <small>Mặc định: ${def ? `tỷ lệ hộ dùng cáp quang toàn quốc ${nf(def[1], 1)}% (${per(def[0])}${def[2] === 'estimate' ? ', ước tính' : ''}) · ${srcA(def[3])}` : 'giả định'}</small>
        <label class="tvc-in sm"><span>Giá thực thu <small>${esc(pr.unit)} · <i class="tvc-st tvc-st-assumption">giả định</i></small></span><input type="number" class="tvc-price" value="${pr.value}" step="10" min="0"></label><div class="tvc-out tvc-fo"></div></div>`;
    } else viz = VIZ[id] ? VIZ[id]() : '';
    if (id === 'towerco') { const u = towerUnit(); const a = unitChart(u), b = towerSim(u); extra = a || b ? `<div class="tvc-wide"><div>${a}</div><div>${b}</div></div>` : ''; }
    const pub = id === 'towerco' && m.price_pub ? `<p class="tvc-fn">${esc(m.price_pub.label)}: ~${nf(m.price_pub.value, 0)} ${esc(m.price_pub.unit)} (${esc(m.price_pub.period)}, ${tag(m.price_pub.status)}) · ${srcA(m.price_pub.src)}</p>` : '';
    exCard.querySelector('.tvc-ex-body').innerHTML = `<div class="tvc-viz">${viz}${id === 'towerco' ? '<p class="tvc-fn">Minh họa cơ chế, không theo số của CTR.</p>' : ''}
      <div class="tvc-dh">Biến số chính</div><div class="tvc-drv">${m.drivers.map(d => `<span>${esc(d)}</span>`).join('')}</div>${m.note ? `<p class="tvc-note">${esc(m.note)}</p>` : ''}${m.gap ? `<p class="tvc-fn">${esc(m.gap)}</p>` : ''}</div>
      <div class="tvc-side"><div class="tvc-dh">Công thức</div>${fx}<div class="tvc-dh">Số liệu</div>${kpiList(m.kpis)}${pub}<div class="tvc-dh">Doanh nghiệp niêm yết</div><div class="tvc-chips">${tks}</div></div>${extra}`;
    exCard.querySelector('.pw-src').innerHTML = srcLine(m.src, X.FIN_SRC);
    const sim = exCard.querySelector('.tvc-sim'); if (sim) simCalc(sim);
    if (id === 'ftth') ftthCalc();
  }};
  function ftthCalc() {
    const t = +exCard.querySelector('.tvc-take').value, pr = +exCard.querySelector('.tvc-price').value || 0, m = MODEL.get('ftth');
    exCard.querySelector('.tvc-tv').textContent = nf(t, 0) + '%';
    exCard.querySelector('.tvc-ftth-viz').innerHTML = ftthSvg(t, m.sim.passed);
    exCard.querySelector('.tvc-fo').innerHTML = `<div><small>Doanh thu năm trên 10.000 hộ đã kéo cáp</small><b>${nf(t / 100 * 10000 * pr * 12 / 1e6, 1)}</b> <span>tỷ đồng (mô phỏng)</span></div>`;
  }
  exCard.innerHTML = `<div class="tvc-sel" role="tablist" aria-label="Mô hình kinh doanh">${V.models.map(m => `<button type="button" role="tab" data-vc-m="${m.id}">${esc(m.label)}</button>`).join('')}</div><div class="tvc-ex-body"></div><div class="pw-src"></div>`;
  exCard.addEventListener('click', e => { const b = e.target.closest('[data-vc-m]'); if (b) explorer.select(b.dataset.vcM);
    if (e.target.closest('.tvc-reset')) { const s = exCard.querySelector('.tvc-sim'), d = JSON.parse(s.dataset.def); s.querySelectorAll('input').forEach(i => { const v = d[i.dataset.k]; i.value = Math.round(v * 100) / 100; }); simCalc(s); }
    const t = e.target.closest('[data-vc-tk]'); if (t) { const lk = CO.get(t.dataset.vcTk)?.go; if (lk) { const a = document.createElement('a'); a.dataset.vtGo = lk[1]; a.hidden = true; exCard.append(a); a.click(); a.remove(); } } });
  exCard.addEventListener('input', e => { if (e.target.closest('.tvc-sim')) simCalc(e.target.closest('.tvc-sim')); if (e.target.matches('.tvc-take, .tvc-price')) ftthCalc(); });
  explorer.select('towerco');

  /* ======================= 0.3 Ma trận mức liên quan ======================= */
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
  fit(mx, 'tvc-narrow', 760); fit(exCard, 'tvc-stack', 860);

  /* ======================= Ghép vào tab ======================= */
  const listedN = V.companies.length, opsN = NODE.get('mobile').unlisted.slice(0, 3).join(', ');
  const ctr = CO.get('CTR'), fox = CO.get('FOX');
  const by = lvl => DR.map(d => [d.label, ORDER.filter(t => V.exposures[t][d.id]?.lvl === lvl)]).filter(x => x[1].length);
  const u = towerUnit();
  const q1 = X.qpanel('0.1', 'Doanh nghiệp niêm yết nằm ở khâu nào của chuỗi?', [eco],
    `${listedN} mã niêm yết nằm ở hạ tầng, thiết bị, dịch vụ và nhà mạng nước ngoài; nhà mạng di động trong nước (${esc(opsN)}) chưa niêm yết. Vì vậy, chi tiêu đầu tư mạng của nhà mạng đến cổ phiếu niêm yết chủ yếu qua <b>CTR</b> (xây lắp, vận hành, cho thuê trạm), còn cước thuê bao Internet cố định qua <b>FOX</b>.`);
  const q2 = X.qpanel('0.2', 'Mỗi mô hình kinh doanh kiếm tiền thế nào?', [exCard],
    u ? `TowerCo có doanh thu định kỳ và biên gộp cao nhất trong các mảng của CTR: năm ${u.Y} mỗi trạm bình quân mang về ${nf(u.revT, 1)} triệu đồng doanh thu, ${nf(u.gpT, 1)} triệu đồng lợi nhuận gộp; tenancy ${fin(u.ten) ? nf(u.ten, 2) : '—'} lần nên mỗi khách thuê thêm trên trạm sẵn có làm tăng doanh thu mà không phải xây thêm trạm. Xây lắp và vận hành khai thác có biên gộp khoảng 5–6%.` : '');
  const q3 = X.qpanel('0.3', 'Doanh nghiệp nào chịu tác động trực tiếp từ từng yếu tố ngành?', [mx],
    `Liên quan trực tiếp: ${by('d').map(([l, a]) => `${esc(l)} – ${a.map(t => `<b>${t}</b>`).join(', ')}`).join('; ')}. Ô xám nhạt là ít liên quan, ô trống là chưa đủ cơ sở để xếp mức.`);
  [q1, q2, q3].forEach(q => q && p.append(q));
  q2?.setAttribute('id', 'vt-ov-models-q');
  return {explorer};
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
.tvc-kpis{list-style:none;margin:0;padding:0}.tvc-kpis li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:0 6px;align-items:baseline;padding:5px 0;border-bottom:1px solid var(--line,#eef0f5)}
.tvc-kl{font-size:12.5px}.tvc-kpis b{font:700 14px Inter,sans-serif;font-variant-numeric:tabular-nums;text-align:right}.tvc-ku{font-size:11.5px;color:var(--muted,#7a8399)}.tvc-kp{grid-column:1/-1;font-size:11px;color:var(--muted,#7a8399)}
.tvc-st{font-style:normal;padding:0 5px;border-radius:4px;background:#eef1fa;color:#1D2678}.tvc-st-estimate,.tvc-st-plan{background:#fff4dc;color:#7a5200}.tvc-st-assumption{background:#fde8ec;color:#8c1d36}.tvc-st-derived{background:#e4f5f5;color:#1d6f72}.tvc-st-published{background:#efeff3;color:#3d4653}
.tvc-links{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:10px}.tvc-lnk{border:0;background:transparent;padding:0;font:600 12px Inter,sans-serif;color:#2938A8;cursor:pointer}
.tvc-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;font-size:11.5px;color:var(--muted,#7a8399);align-items:center}.tvc-legend i{display:inline-block;vertical-align:middle;margin-right:6px}
.tvc-lsv{width:22px;border-top:2px solid #9AA3BD}.tvc-lcs{width:22px;border-top:2px dashed ${CASH}}.tvc-lhl{width:22px;border-top:3px solid #1D2678}
.tvc-sel{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--line,#d6dbe8);margin-bottom:14px}
.tvc-sel button{border:0;border-bottom:2px solid transparent;background:transparent;padding:7px 12px;font:600 13px Inter,sans-serif;color:var(--muted,#7a8399);cursor:pointer;margin-bottom:-1px}.tvc-sel button.active{color:#1D2678;border-bottom-color:#1D2678}
.tvc-ex-body{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:20px;align-items:start}
.tvc-viz-svg{display:block;width:100%;height:auto;max-height:360px}
.tvc-tw{fill:none;stroke:#5a6682;stroke-width:2.2;stroke-linejoin:round}.tvc-arc{fill:none;stroke:#2938A8;stroke-width:1.5;opacity:.6}.tvc-ln{fill:none;stroke:#9AA3BD;stroke-width:2}.tvc-ln.tvc-cash{stroke:${CASH};stroke-dasharray:5 4}
.tvc-box{fill:var(--card,#fff);stroke:var(--line,#c9d0e0)}.tvc-win{fill:#c9d0ee}.tvc-pp{fill:none;stroke:#2938A8;stroke-width:1.8}
.tvc-t1{font:600 12px Inter,sans-serif;fill:var(--ink,#1d2333)}.tvc-t2{font:400 11px Inter,sans-serif;fill:var(--muted,#7a8399)}.tvc-warn{fill:#8c1d36}
.tvc-bar-r{fill:#2938A8}.tvc-bar-c{fill:#9AA3BD}.tvc-bar-c2{fill:${CASH}}
.tvc-fib{fill:none;stroke:#2a9fa3;stroke-width:4}.tvc-fib.thin{stroke-width:2}.tvc-split{fill:var(--card,#fff);stroke:#2a9fa3;stroke-width:2}
.tvc-h{fill:var(--card,#fff);stroke:#9AA3BD;stroke-width:1.4}.tvc-h.on{fill:#2a9fa3;stroke:#1d6f72}.tvc-drop{stroke:#2a9fa3;stroke-width:1.5}
.tvc-dot{fill:var(--card,#fff);stroke:#2938A8;stroke-width:2}.tvc-dot.rec{fill:#2938A8}.tvc-dot.pay{fill:${CASH};stroke:${CASH}}.tvc-gap{stroke:#8c1d36;stroke-width:1.5;stroke-dasharray:3 3;fill:none}
.tvc-loop{fill:none;stroke:#2a9fa3;stroke-width:1.8}.tvc-pill{fill:var(--card,#fff);stroke:#2a9fa3;stroke-width:1.4}.tvc-pill.cash{stroke:${CASH};stroke-width:2}
.tvc-fx{display:flex;flex-direction:column;padding:6px 10px;margin-bottom:6px;border-left:3px solid #2938A8;background:color-mix(in srgb,var(--card,#fff) 92%,#2938A8 5%);border-radius:4px}.tvc-fx b{font-size:12px}.tvc-fx span{font:600 13px Inter,sans-serif;color:var(--ink,#1d2333)}
.tvc-drv{display:flex;flex-wrap:wrap;gap:5px}.tvc-drv span{font-size:12px;padding:2px 8px;border-radius:12px;background:color-mix(in srgb,var(--card,#fff) 88%,#2a9fa3 10%)}
.tvc-fn,.tvc-note{font-size:11.5px;color:var(--muted,#7a8399);margin:6px 0 0;line-height:1.5}.tvc-note{color:var(--ink2,#3b4256);font-size:12.5px}
.tvc-ue{display:flex;flex-direction:column;gap:5px}.tvc-ub{display:grid;grid-template-columns:120px minmax(0,1fr) 54px;gap:8px;align-items:center;font-size:12px}.tvc-ub i{display:block;height:14px;border-radius:3px;background:#2938A8}.tvc-ub i.c{background:#9AA3BD}.tvc-ub i.g{background:#1A7A50}.tvc-ub i.x{background:#5a6682}.tvc-ub b{text-align:right;font-variant-numeric:tabular-nums}.tvc-ub.sep{margin-top:6px;padding-top:6px;border-top:1px dashed var(--line,#d6dbe8)}
.tvc-wide{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:24px;border-top:1px solid var(--line,#e3e7f0);padding-top:4px}.tvc-sim{margin-top:0}.tvc-ins{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px 14px}
.tvc-in{display:flex;flex-direction:column;gap:3px;font-size:12px}.tvc-in span{display:flex;flex-direction:column}.tvc-in small{font-size:10.5px;color:var(--muted,#7a8399)}
.tvc-in input{width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid var(--line,#d6dbe8);border-radius:6px;background:var(--card,#fff);color:var(--ink,#1d2333);font:600 13px Inter,sans-serif}.tvc-in.sm{max-width:240px;margin-top:8px}
.tvc-out{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px}.tvc-out>div{padding:6px 10px;border-radius:6px;background:color-mix(in srgb,var(--card,#fff) 92%,#1D2678 6%)}.tvc-out small{display:block;font-size:11px;color:var(--muted,#7a8399)}.tvc-out b{font:700 16px Inter,sans-serif}.tvc-out span{font-size:11px;color:var(--muted,#7a8399)}.tvc-out p{grid-column:1/-1;margin:0;font-size:12px;color:var(--ink2,#3b4256)}
.tvc-reset{margin-top:8px}.tvc-slider{margin-top:6px;font-size:12px}.tvc-slider label{display:flex;gap:10px;align-items:center}.tvc-slider input[type=range]{flex:1;accent-color:#2a9fa3}.tvc-slider>small{display:block;color:var(--muted,#7a8399);margin-top:2px}
.tvc-mxw{overflow-x:auto}.tvc-mxt{border-collapse:separate;border-spacing:3px;width:100%;table-layout:fixed}.tvc-mxt th{font:600 11.5px Inter,sans-serif;color:var(--ink2,#3b4256);text-align:center;vertical-align:bottom;padding:2px}.tvc-mxt th[scope=row]{text-align:left;width:64px}.tvc-mxt thead th:first-child{width:64px}
.tvc-mx table.tvc-mxt{display:table!important;min-width:0!important}.tvc-mx .tvc-mxt td,.tvc-mx .tvc-mxt th{padding:1px!important;border:0!important;background:transparent!important}.tvc-c{display:block;width:100%;height:28px;border-radius:5px;border:1px solid transparent;cursor:pointer;padding:0}
.tvc-c-d{background:${LV.d}!important}.tvc-c-i{background:${LV.i}!important}.tvc-c-l{background:${LV.l}!important}.tvc-c-n{background:transparent!important;border:1px dashed var(--line,#c9d0e0)!important}
.tvc-c.sel,.tvc-c:hover{outline:2px solid #59C5C8;outline-offset:1px}
.tvc-legend .tvc-c{display:inline-block;width:14px;height:14px;cursor:default}
.tvc-chain{margin-top:12px;padding-top:12px;border-top:1px solid var(--line,#d6dbe8)}.tvc-ch-h{display:flex;gap:10px;align-items:center;margin-bottom:8px;font-size:13.5px}
.tvc-lvl{font:600 11px Inter,sans-serif;padding:2px 8px;border-radius:10px;color:#fff}.tvc-lvl.tvc-c-l{color:var(--ink,#1d2333)}.tvc-lvl.tvc-c-n{color:var(--muted,#7a8399)}
.tvc-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0}
.tvc-steps li{position:relative;padding:6px 18px 6px 10px;font-size:12.5px;line-height:1.45;border-left:2px solid #2938A8}.tvc-steps li:not(:last-child)::after{content:'→';position:absolute;right:3px;top:6px;color:#2938A8;font-weight:700}
.tvc-steps small{display:block;font:700 10.5px Inter,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#7a8399);margin-bottom:2px}
:root[data-theme=dark] .tvc-nt rect{fill:#26306b;stroke:#3a4590}:root[data-theme=dark] .tvc-nt text{fill:#dfe4ff}:root[data-theme=dark] .tvc-e.hot,:root[data-theme=dark] .cash .tvc-e.hot{stroke:#9fb0ff}:root[data-theme=dark] .tvc-n.hot .tvc-nb{stroke:#9fb0ff}
:root[data-theme=dark] .tvc-c-d{background:#6f82ff!important}:root[data-theme=dark] .tvc-c-i{background:#3f4c95!important}:root[data-theme=dark] .tvc-c-l{background:#2a3150!important}:root[data-theme=dark] .tvc-st{background:#26306b;color:#dfe4ff}
:root[data-theme=dark] .tvc-seg button[aria-checked=true],:root[data-theme=dark] .tvc-tkb[aria-pressed=true]{background:#3a4590!important}
.tvc-stack .tvc-eco-body{grid-template-columns:1fr}.tvc-stack .tvc-detail{border-left:0;border-top:1px solid var(--line,#d6dbe8);padding:12px 0 0;min-height:0}
.tvc-ex.tvc-stack .tvc-ex-body,.tvc-ex.tvc-stack .tvc-wide{grid-template-columns:1fr}.tvc-mx.tvc-narrow .tvc-steps{grid-template-columns:1fr}.tvc-mx.tvc-narrow .tvc-steps li::after{display:none}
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
