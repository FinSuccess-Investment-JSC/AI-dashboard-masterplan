/* Chính sách ngành KCN (Bức tranh ngành › 06 Chính sách), 02/12/2026.
   Dữ liệu: window.KCN_POLICY (data/kcn-policy.js, scripts/build_kcn_policy.py từ data/kcn/policy.json).
   Visual chính: sơ đồ 5 khâu vòng đời dự án KCN, mỗi khâu 2–3 chủ đề; bấm chủ đề mở panel chi tiết (phải trên desktop, dưới trên màn hẹp).
   Visual phụ: timeline hai làn (Văn bản · Áp dụng), chấm đặc = mốc đã tới tính đến ngày chọn, chấm rỗng = mốc tương lai.
   Chỉ dữ kiện, điều kiện, đối tượng, ngày, bằng chứng; không nhận định. Ngày chưa xác minh để trống. Nguồn ghi chữ, không link (quy ước toàn site).
   Gắn vào trang qua window.KcnPolicy.build(host) — kcn-workspace.js gọi khi mở tab con "policy". */
(() => {
'use strict';
const P = window.KCN_POLICY;
if (!P) return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
const fin = v => typeof v === 'number' && Number.isFinite(v);
const nf = (v, d = 2) => fin(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d}) : '';
const dmy = s => (s ? s.split('-').reverse().join('/') : '');
const DOC = Object.fromEntries(P.docs.map(d => [d.id, d]));
const TOP = Object.fromEntries(P.topics.map(t => [t.id, t]));
const STG = P.stages, AUD = P.audiences;
const KIND = {passed: 'Ngày Quốc hội thông qua', issued: 'Ngày ban hành', effective: 'Ngày hiệu lực chung', effective_special: 'Ngày áp dụng riêng'};
const ROLE = {current: 'Phiên bản hiện hành', upcoming: 'Phiên bản sắp áp dụng', previous: 'Phiên bản trước'};
const ST_L = {upcoming_passed: 'Đã thông qua, chưa hiệu lực', upcoming_issued: 'Đã ban hành, chưa hiệu lực', current: 'Đang áp dụng', transition: 'Đã thay thế; phần giá đất đang chuyển tiếp', replaced: 'Đã được thay thế', expired: 'Hết hiệu lực', unknown: 'Chưa có ngày hiệu lực trong dữ liệu', future: 'Chưa ban hành tại ngày chọn'};

// Trạng thái một văn bản tại ngày `at` (yyyy-mm-dd), tính theo phiên bản; không suy ngày khi thiếu.
function status(d, at) {
  if (d.expired && at >= d.expired) return 'expired';
  const nx = d.next && DOC[d.next];
  if (nx && nx.effective && at >= nx.effective) return nx.transition && at <= nx.transition.to ? 'transition' : 'replaced';
  if (d.effective) {
    if (at >= d.effective) return 'current';
    const pub = d.passed || d.issued; if (pub && at >= pub) return d.passed ? 'upcoming_passed' : 'upcoming_issued';
    return 'future';
  }
  return 'unknown';
}
const grp = s => (s === 'current' || s === 'transition' ? 'current' : s.startsWith('upcoming') ? 'upcoming' : s);
const st = {aud: 'all', eff: 'all', at: P.checked, sel: null, ev: null};
let root = null;
const topicStats = t => t.docs.map(([id]) => grp(status(DOC[id], st.at)));
const audOk = t => st.aud === 'all' || t.aud.includes(st.aud);
const effOk = t => st.eff === 'all' || topicStats(t).includes(st.eff);
const nextChange = t => t.docs.map(([id]) => DOC[id]).filter(d => grp(status(d, st.at)) === 'upcoming').map(d => d.effective).sort()[0];

/* ---------- khung ---------- */
function skeleton() {
  const s = el('section', 'kp');
  s.innerHTML = `<div class="kp-bar" role="group" aria-label="Bộ lọc chính sách">
      <div class="kp-f"><span>Đối tượng</span><div class="kp-seg" data-k="aud">${[['all', 'Tất cả'], ['investor', AUD.investor], ['tenant', AUD.tenant]].map(([v, t]) => `<button type="button" data-v="${v}">${esc(t)}</button>`).join('')}</div></div>
      <div class="kp-f"><span>Hiệu lực</span><div class="kp-seg" data-k="eff">${[['all', 'Tất cả'], ['current', 'Đang áp dụng'], ['upcoming', 'Sắp áp dụng']].map(([v, t]) => `<button type="button" data-v="${v}">${esc(t)}</button>`).join('')}</div></div>
      <label class="kp-f"><span>Đến ngày</span><input type="date" class="kp-at" value="${esc(st.at)}" aria-label="Tính trạng thái đến ngày"></label>
    </div>
    <div class="kp-main">
      <div class="kp-flow" role="list" aria-label="Vòng đời dự án KCN">${STG.map((g, i) => `${i ? '<span class="kp-ar" aria-hidden="true"></span>' : ''}<div class="kp-col" data-stage="${g.id}" role="listitem"><div class="kp-ch"><b>${i + 1}</b><span>${esc(g.label)}</span></div><div class="kp-nodes"></div></div>`).join('')}</div>
      <aside class="kp-panel" hidden aria-live="polite"></aside>
    </div>
    <div class="kp-tlw"><div class="kp-tlh"><b>Mốc hiệu lực và chuyển tiếp</b><span class="kp-lg"><i class="f"></i>Đã tới · <i class="o"></i>Tương lai · <i class="t"></i>Chuyển tiếp</span></div><div class="kp-tl" tabindex="0"></div><div class="kp-tlpop" hidden></div></div>
    <div class="pw-src kp-src">Nguồn: văn bản pháp luật, Cổng thông tin Chính phủ và Quốc hội; đối chiếu đến ${esc(dmy(P.checked))}.</div>`;
  return s;
}
function bind() {
  root.addEventListener('click', e => {
    const b = e.target.closest('.kp-seg button'); if (b) { st[b.parentElement.dataset.k] = b.dataset.v; render(); return; }
    const lk = e.target.closest('.kp-lk'); if (lk) { st.sel = lk.dataset.topic; render(); return; }
    const n = e.target.closest('[data-topic]'); if (n) { open(n.dataset.topic); return; }
    if (e.target.closest('.kp-x')) { close(); return; }
    const ev = e.target.closest('[data-ev]'); if (ev) { pickEvent(ev.dataset.ev); return; }
    const go = e.target.closest('[data-go]'); if (go) { if (window.showMajorTab) window.showMajorTab(go.dataset.go.slice(1)); else location.hash = go.dataset.go; return; }
    const aw = e.target.closest('[data-pa]'); if (aw) { st.aud = aw.dataset.pa; render(); }
  });
  $('.kp-at', root).addEventListener('change', e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { st.at = e.target.value; render(); } });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.sel) { close(); return; }
    const ev = e.target.closest('[data-ev]'); if (ev && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickEvent(ev.dataset.ev); }
  });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (root.isConnected && root.offsetWidth) timeline(); }, 150); });
}

/* ---------- vẽ ---------- */
function render() {
  $$('.kp-seg button', root).forEach(b => b.setAttribute('aria-pressed', String(st[b.parentElement.dataset.k] === b.dataset.v)));
  const sel = st.sel && TOP[st.sel];
  STG.forEach(g => {
    const col = $(`.kp-col[data-stage="${g.id}"]`, root);
    col.classList.toggle('kp-on', !!sel && sel.stage === g.id); col.classList.toggle('kp-rel', !!sel && sel.related.includes(g.id));
    $('.kp-nodes', col).innerHTML = P.topics.filter(t => t.stage === g.id).map(t => {
      const ok = audOk(t) && effOk(t), nc = nextChange(t), main = t.docs.filter(([, r]) => r !== 'previous').map(([id, , art]) => DOC[id].number ? DOC[id].number + (art ? ' · ' + art : '') : DOC[id].short).slice(0, 2).join(' · ');
      return `<button type="button" class="kp-node${ok ? '' : ' kp-dim'}${st.sel === t.id ? ' kp-sel' : ''}" data-topic="${t.id}" aria-pressed="${st.sel === t.id}"><b>${esc(t.short)}</b>${main ? `<small>${esc(main)}</small>` : ''}${nc ? `<em class="kp-bdg">Thay đổi từ ${esc(dmy(nc))}</em>` : ''}</button>`;
    }).join('');
  });
  panel(); timeline();
}
function open(id) { st.sel = st.sel === id ? null : id; st.ev = null; render(); if (st.sel && innerWidth <= 900) $('.kp-panel', root).scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
function close() { const id = st.sel; st.sel = null; render(); const n = id && $(`[data-topic="${id}"]`, root); if (n) n.focus(); }
const badge = s => `<i class="kp-st kp-st-${grp(s)}">${esc(ST_L[s])}</i>`;
function panel() {
  const p = $('.kp-panel', root), t = st.sel && TOP[st.sel];
  root.classList.toggle('kp-open', !!t); p.hidden = !t; if (!t) { p.innerHTML = ''; return; }
  const auds = st.aud === 'all' ? ['investor', 'tenant'] : [st.aud];
  const vers = t.docs.map(([id, role, art]) => { const d = DOC[id], s = status(d, st.at);
    return `<li class="kp-v${role === 'previous' ? ' kp-prev' : ''}"><div><b>${esc(d.short)}</b>${d.number ? ` <span class="kp-mut">${esc(d.number)}</span>` : ''}${art ? ` <span class="kp-mut">· ${esc(art)}</span>` : ''} ${badge(s)}</div>
      <div class="kp-mut">${role === 'previous' ? esc(ROLE[role]) + ' · ' : ''}${d.passed ? 'thông qua ' + dmy(d.passed) : ''}${d.issued ? (d.passed ? ' · ' : '') + 'ban hành ' + dmy(d.issued) : ''}${d.effective ? (d.passed || d.issued ? ' · ' : '') + 'hiệu lực ' + dmy(d.effective) : (d.passed || d.issued ? ' · ' : '') + 'ngày hiệu lực: —'}</div>
      ${d.effective_note ? `<div class="kp-mut">${esc(d.effective_note)}</div>` : ''}${d.transition ? `<div class="kp-tr">Chuyển tiếp ${dmy(d.transition.from)} – ${dmy(d.transition.to)}: ${esc(d.transition.scope)}</div>` : ''}</li>`; });
  const cur = vers.filter((_, i) => t.docs[i][1] !== 'previous'), prev = vers.filter((_, i) => t.docs[i][1] === 'previous');
  const srcs = [...new Set(t.docs.map(([id]) => DOC[id]).map(d => `${d.short}: ${d.source}${d.url_checked ? ' (kiểm ' + dmy(d.url_checked) + ')' : ''}`))];
  p.innerHTML = `<div class="kp-ph"><div><span class="kp-chip">${esc(STG.find(g => g.id === t.stage).label)}</span>${t.related.map(r => `<span class="kp-chip kp-chip-r">${esc(STG.find(g => g.id === r).label)}</span>`).join('')}<h4>${esc(t.short)}</h4></div><button type="button" class="kp-x" aria-label="Đóng">×</button></div>
    <div class="kp-sec"><h5>Nội dung áp dụng</h5><ul>${t.apply.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${view(t)}</div>
    <div class="kp-sec"><h5>Ai chịu tác động</h5><div class="kp-aw">${['investor', 'tenant'].map(a => `<button type="button" data-pa="${st.aud === a ? 'all' : a}" class="kp-ac${auds.includes(a) ? '' : ' kp-dim'}${t.aud.includes(a) ? '' : ' kp-na'}" aria-pressed="${st.aud === a}"><b>${esc(AUD[a])}</b><span>${esc(t.who[a] || '')}</span></button>`).join('')}</div></div>
    <div class="kp-sec"><h5>Hồ sơ hoặc dữ liệu cần tra</h5><div class="kp-rc">${auds.map(a => `<div><b>${esc(AUD[a])}</b>${(t.records[a] || []).length ? `<ul>${t.records[a].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="kp-mut">Không có hồ sơ riêng.</p>'}</div>`).join('')}</div></div>
    <div class="kp-sec"><h5>Ngày hiệu lực và chuyển tiếp <span class="kp-mut">· tính đến ${esc(dmy(st.at))}</span></h5><ul class="kp-vl">${cur.join('')}</ul>${prev.length ? `<details class="kp-more"><summary>Lịch sử phiên bản</summary><ul class="kp-vl">${prev.join('')}</ul></details>` : ''}</div>
    <div class="kp-sec"><h5>Nguồn</h5><ul class="kp-srcl">${srcs.length ? srcs.map(x => `<li>${esc(x)}</li>`).join('') : '<li class="kp-mut">Văn bản theo từng hồ sơ; chưa gắn số hiệu.</li>'}</ul>
      ${t.more ? `<details class="kp-more"><summary>Xem thêm</summary><p>${esc(t.more)}</p></details>` : ''}${t.drill ? `<button type="button" class="kp-drill" data-go="${esc(t.drill.hash)}">${esc(t.drill.label)} →</button>` : ''}</div>`;
}
// Sơ đồ riêng trong panel cho bốn chủ đề.
function view(t) {
  if (t.view === 'payment') return `<div class="kp-vw"><div class="kp-pay">
      <div class="kp-pr"><span class="kp-bx">Thuê đất Nhà nước, trả tiền hằng năm</span><i>→</i><span class="kp-bx kp-bx2">Cho thuê lại, trả tiền hằng năm</span></div>
      <div class="kp-pr"><span class="kp-bx">Thuê đất Nhà nước, trả tiền một lần</span><i>→</i><span class="kp-bx kp-bx2">Có thể cho thuê lại trả một lần hoặc hằng năm</span></div></div>
      <p class="kp-mut">Căn cứ: Điều 202 Luật Đất đai 2024 · áp dụng cho phần đất tương ứng, trong thời hạn sử dụng đất còn lại.</p>
      <div class="kp-flows"><span>Tiền thuê đất trả Nhà nước</span><span>Tiền thuê lại thu từ khách thuê</span><span>Phí dịch vụ, phí quản lý</span></div><p class="kp-mut">Ba dòng tiền ghi riêng, không cộng chung.</p></div>`;
  if (t.view === 'delay') return `<div class="kp-vw"><ol class="kp-steps"><li><b>Ngày gốc</b><span>Quyết định cho thuê đất hoặc bàn giao đất</span></li><li><b>Tình huống áp dụng</b><span>Đất chưa đưa vào sử dụng theo tiến độ</span></li><li><b>Gia hạn</b><span>Quyết định gia hạn, nếu có</span></li><li><b>Chuyển tiếp</b><span>Văn bản chuyển tiếp áp dụng cho hồ sơ</span></li></ol>
      <p class="kp-mut">Chưa tính hạn cho dự án cụ thể khi chưa có ngày gốc và đủ dữ liệu xác nhận.</p></div>`;
  if (t.view === 'revenue') return `<div class="kp-vw"><div class="kp-lanes"><div class="kp-ln"><b>Tiền thực thu</b><div class="kp-lb"><span class="kp-blk kp-cash">Thu trước theo hợp đồng thuê lại</span></div></div>
      <div class="kp-ln"><b>Doanh thu kế toán</b><div class="kp-lb">${['Kỳ 1', 'Kỳ 2', 'Kỳ 3', '…', 'Kỳ n'].map(x => `<span class="kp-blk">${x}</span>`).join('')}</div></div></div>
      <p class="kp-mut">Thuê hoạt động nhận trước: phân bổ theo thời gian thuê. Trường hợp ghi nhận một lần: theo bản chất giao dịch và điều kiện của chế độ kế toán; đối chiếu thuyết minh BCTC từng doanh nghiệp.</p></div>`;
  if (t.view === 'mou') { const x = P.example_mou; if (!x) return '';
    const r = x.rows[x.rows.length - 1];
    return `<div class="kp-vw"><div class="kp-ex"><b>Ví dụ: ${esc(x.ticker)} · ${esc(x.project)} · năm ${r.year}</b>
      <dl><dt>MOU/thỏa thuận + hợp đồng (công bố)</dt><dd>${fin(r.mou_contract_ha) ? nf(r.mou_contract_ha) + ' ha' : '—'}${r.mou_note ? ` <span class="kp-mut">· ${esc(r.mou_note)}</span>` : ''}</dd>
      <dt>Riêng hợp đồng chính thức</dt><dd>${fin(r.contract_ha) ? nf(r.contract_ha) + ' ha' : '— <span class="kp-mut">chưa tách trong nguồn</span>'}</dd>
      <dt>Bàn giao</dt><dd>— <span class="kp-mut">chưa công bố</span></dd>
      <dt>Đất sẵn sàng bàn giao</dt><dd>${fin(x.ready_to_handover_ha) ? nf(x.ready_to_handover_ha) + ' ha' : '— <span class="kp-mut">chưa công bố</span>'}</dd></dl>
      <p class="kp-mut">Nguồn: ${esc(x.source || '')}</p></div></div>`; }
  return '';
}

/* ---------- timeline ---------- */
const T0 = Date.parse('2026-01-01'), T1 = Date.parse('2028-03-31'), DAY = 864e5;
function clusters() {
  const m = new Map();
  P.events.forEach(e => { const k = e.date + '|' + e.lane; (m.get(k) || m.set(k, {key: k, date: e.date, lane: e.lane, items: []}).get(k)).items.push(e); });
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date));
}
function timeline() {
  const box = $('.kp-tl', root); const W = Math.max(640, box.clientWidth || 640), H = 172, L = 92, R = 18, y = {doc: 56, apply: 112};
  const x = d => L + (Date.parse(d) - T0) / (T1 - T0) * (W - L - R);
  const sel = st.sel, at = st.at, cl = clusters();
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Timeline hiệu lực văn bản">`;
  s += `<text x="8" y="${y.doc + 4}" class="kp-lane">Văn bản</text><text x="8" y="${y.apply + 4}" class="kp-lane">Áp dụng</text>`;
  s += `<line x1="${L}" x2="${W - R}" y1="${y.doc}" y2="${y.doc}" class="kp-ax"/><line x1="${L}" x2="${W - R}" y1="${y.apply}" y2="${y.apply}" class="kp-ax"/>`;
  ['2026-01-01', '2026-07-01', '2027-01-01', '2027-07-01', '2028-01-01'].forEach(d => { s += `<line x1="${x(d)}" x2="${x(d)}" y1="${y.doc - 18}" y2="${y.apply + 36}" class="kp-grid"/><text x="${x(d)}" y="${H - 6}" class="kp-tk" text-anchor="middle">${d.slice(5, 7)}/${d.slice(0, 4)}</text>`; });
  if (Date.parse(at) >= T0 && Date.parse(at) <= T1) s += `<line x1="${x(at)}" x2="${x(at)}" y1="${y.doc - 26}" y2="${y.apply + 14}" class="kp-now"/><text x="${x(at)}" y="${y.doc - 30}" class="kp-nowt" text-anchor="middle">Ngày chọn ${dmy(at)}</text>`;
  P.transitions.forEach(tr => { const hl = sel && tr.topics.includes(sel); s += `<line x1="${x(tr.from)}" x2="${x(tr.to)}" y1="${y.apply - 13}" y2="${y.apply - 13}" class="kp-trl${hl ? ' kp-hl' : ''}"><title>${esc(tr.label)}</title></line><text x="${(x(tr.from) + x(tr.to)) / 2}" y="${y.apply - 18}" class="kp-trt" text-anchor="middle">Chuyển tiếp giá đất</text>`; });
  let lastX = {doc: -1e9, apply: -1e9}, alt = {doc: 0, apply: 0};
  cl.forEach(c => {
    const cx = x(c.date), cy = y[c.lane], past = c.date <= at, hl = sel && c.items.some(e => e.topics.includes(sel)), on = st.ev === c.key;
    if (cx - lastX[c.lane] < 74) alt[c.lane] ^= 1; else alt[c.lane] = 0; lastX[c.lane] = cx;
    const ly = c.lane === 'doc' ? cy - 12 - alt[c.lane] * 11 : cy + 20 + alt[c.lane] * 11;
    s += `<g class="kp-ev${hl ? ' kp-hl' : ''}${on ? ' kp-evon' : ''}" data-ev="${c.key}" tabindex="0" role="button" aria-label="${esc(dmy(c.date) + ': ' + c.items.map(e => e.label).join('; '))}">
      <circle cx="${cx}" cy="${cy}" r="${c.items.length > 1 ? 8 : 6}" class="${past ? 'f' : 'o'}"/>${c.items.length > 1 ? `<text x="${cx}" y="${cy + 3.5}" class="kp-n${past ? '' : ' o'}" text-anchor="middle">${c.items.length}</text>` : ''}
      <text x="${cx}" y="${ly}" class="kp-dl" text-anchor="middle">${dmy(c.date)}</text><title>${esc(c.items.map(e => e.label).join('\n'))}</title></g>`;
  });
  box.innerHTML = s + '</svg>';
  pop();
}
function pickEvent(key) {
  st.ev = st.ev === key ? null : key;
  const c = clusters().find(x => x.key === key);
  if (st.ev && c) { const tp = c.items.flatMap(e => e.topics); if (!st.sel || !tp.includes(st.sel)) st.sel = tp[0] || st.sel; }
  render();
}
function pop() {
  const p = $('.kp-tlpop', root), c = st.ev && clusters().find(x => x.key === st.ev);
  p.hidden = !c; if (!c) { p.innerHTML = ''; return; }
  p.innerHTML = `<b>${dmy(c.date)} · ${c.lane === 'doc' ? 'Làn Văn bản' : 'Làn Áp dụng'}</b><ul>${c.items.map(e => `<li><span class="kp-k">${esc(KIND[e.kind])}</span> ${esc(e.label)}<div class="kp-mut">Văn bản: ${esc(e.docs.map(id => DOC[id].short + (DOC[id].number ? ' (' + DOC[id].number + ')' : '')).join(', '))} · Chủ đề: ${e.topics.map(id => `<button type="button" class="kp-lk" data-topic="${id}">${esc(TOP[id].short)}</button>`).join(', ')}</div></li>`).join('')}</ul>`;
}

/* ---------- gắn ---------- */
function build(host) {
  if (!host || host.querySelector('.kp')) return;
  root = skeleton(); host.append(root); bind(); render();
  setTimeout(() => { if (root.offsetWidth) timeline(); }, 60);
}
window.KcnPolicy = {build, state: st, status};
})();
