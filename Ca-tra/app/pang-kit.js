/* Cá tra (02/12/2026): bộ công cụ chung cho các module pang-*.js (Thị trường thế giới, Xuất khẩu Việt Nam, Chuỗi cá tra,
   Chính sách, Tổng quan & Tài chính). Mỗi module:
     1) tạo card bằng PangKit.card(id, title, sub) — card nằm trong #pang-holder (ẩn) cho tới khi seafood-frame.js dời vào tab;
     2) vẽ bằng PangKit.draw(card, chartConfig) (Chart.js; chart-lazy.js tự hoãn dựng khi tab ẩn);
     3) ghi nguồn PangKit.src(card, 'WiData · …') và nhận định ngắn PangKit.insight(card, '…') (hiện ở nút ⓘ Insight);
     4) đăng ký câu hỏi vào tab: PangKit.section(key, items) — items cùng định dạng cây của seafood-frame.js
        ({grp}, {stage}, {q, id, meta, take: [card ids], pair}).
   Không có dữ liệu thì KHÔNG tạo card (không để thẻ trống, không ghi "chưa có dữ liệu" lên trang).
   Không bảng chữ: chỉ chart; số chi tiết nằm trong tooltip. */
(() => {
'use strict';
if (document.body.dataset.seafoodLine !== 'pang') return;
const C = {navy: '#1D2678', blue: '#2938A8', light: '#9aa5d8', pale: '#c8cde6', red: '#d32f2f', gold: '#c29100', teal: '#27af95', grey: '#8a93a6', plum: '#861C52', ink: '#1d2333'};
const PALETTE = [C.navy, C.red, C.gold, C.teal, C.plum, C.light, C.grey, '#5b8def', '#e08a2e'];
const font = {family: 'Inter, Arial, sans-serif', size: 11};
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';
const mon = m => 'T' + Number(m.slice(5, 7)) + '/' + m.slice(2, 4);
const day = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4);
const charts = {}, sections = {};
function holder() { let h = document.getElementById('pang-holder'); if (!h) { h = make('div'); h.id = 'pang-holder'; h.hidden = true; document.body.append(h); } return h; }
function card(id, title, sub) {
  const c = make('div', 'card pang-card'); c.dataset.blockId = id;
  c.append(make('div', 'chart-title', title));
  if (sub) c.append(make('div', 'chart-sub', sub));
  c.append(make('div', 'pang-ctls'), make('div', 'pang-cv'));
  holder().append(c);
  return c;
}
function seg(c, opts, on, cb) {
  const w = make('div', 'ctl pang-ctl');
  opts.forEach(([k, t]) => { const b = make('button', k === on ? 'on' : '', t); b.type = 'button'; b.onclick = () => { w.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); cb(k); }; w.append(b); });
  c.querySelector('.pang-ctls').append(w);
  return w;
}
function draw(c, cfg, key) {
  if (typeof Chart === 'undefined') return null;
  key = key || c.dataset.blockId;
  charts[key]?.destroy();
  const host = c.querySelector('.pang-cv');
  let cv = host.querySelector('canvas'); if (!cv) { cv = document.createElement('canvas'); host.append(cv); }
  const o = cfg.options || {};
  cfg.options = Object.assign({responsive: true, maintainAspectRatio: false, interaction: {mode: 'index', intersect: false}}, o, {
    plugins: Object.assign({legend: {position: 'bottom', labels: {boxWidth: 10, boxHeight: 10, font}}, tooltip: {backgroundColor: C.navy, padding: 10, cornerRadius: 8}}, o.plugins || {})});
  charts[key] = new Chart(cv, cfg);
  return charts[key];
}
const axis = (title, extra) => Object.assign({grid: {color: 'rgba(29,38,120,.07)'}, ticks: {font}, title: {display: !!title, text: title, font}}, extra || {});
const xAxis = extra => Object.assign({grid: {display: false}, ticks: {font, maxRotation: 0, autoSkip: true, maxTicksLimit: 12}}, extra || {});
const src = (c, text) => { c.querySelector(':scope>.pw-src')?.remove(); c.append(make('div', 'pw-src', 'Nguồn: ' + text)); };
const insight = (c, text) => { c.querySelector(':scope>.chart-insight')?.remove(); const n = make('div', 'chart-insight'); n.dataset.inputOwner = 'ai'; n.textContent = text; c.append(n); };
function section(key, items) { (sections[key] = sections[key] || []).push(...items); }
window.PangKit = {C, PALETTE, font, make, nf, sg, mon, day, card, seg, draw, axis, xAxis, src, insight, section, sections, charts};
})();
