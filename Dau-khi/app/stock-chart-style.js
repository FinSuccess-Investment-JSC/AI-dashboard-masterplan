/* Dầu khí · chart theo kiểu Stock dashboard (02/12/2026, người dùng chốt: làm Dầu khí trước, duyệt rồi mới nhân sang ngành khác).
   Bốn điểm lấy từ Stock dashboard (_template/index.html mk(), chart-explore.js, brand.css):
   1) Gọn đầu card: tiêu đề + nút loại chart + "Số liệu" + ⓘ + chia sẻ trên MỘT dòng; nút trục "Từ 0 / Vừa dữ liệu" thu vào góc trên phải vùng vẽ.
   2) Nguồn vào ⓘ: dòng phụ dưới tiêu đề (.chart-sub), dòng "Nguồn…" (.pw-src, .chart-footer), "ⓘ Nguồn & ghi chú" của company-trend
      gom vào một popup ⓘ cạnh tiêu đề; bản gốc ẩn, không xóa.
   3) Nút "Số liệu": bật/tắt nhãn số trên điểm/cột theo từng chart, nhớ trong localStorage (fs_chart_labels_v1), mặc định tắt; nhãn chồng nhau thì bỏ.
   4) Nét & font: Arial 12px, chữ #4a4a60; đường 2,5px, không cong, chấm 3px (chuỗi > 60 điểm thì không chấm); lưới dọc tắt, lưới ngang #EEF0F6;
      chú giải Chart.js dưới chart dạng chấm tròn 12px.
   Chỉ áp cho card có canvas Chart.js; chart SVG tự vẽ (P/E, P/B theo tuần, bản đồ) giữ nguyên. Chạy lại khi card dựng/vẽ lại (MutationObserver). */
(() => {
'use strict';
if (!window.Chart || window.FsStockStyle) return;
window.FsStockStyle = true;
const LKEY = 'fs_chart_labels_v1';
let on = {}; try { on = JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (e) {}
const save = () => { try { localStorage.setItem(LKEY, JSON.stringify(on)); } catch (e) {} };
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

/* ---------- 4) nét & font ---------- */
Chart.defaults.font.family = 'Arial,system-ui,sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = '#4a4a60';
const styleChart = ch => {
  // Ghi vào options GỐC (ch.config.options); ch.options là proxy đã resolve, ghi vào đó gây "Recursion detected".
  const c = ch.config, o = c.options || (c.options = {}), type = c.type;
  if (!['line', 'bar', 'scatter', 'bubble'].includes(type) && !(c.data?.datasets || []).some(d => d.type === 'line')) return;
  (c.data?.datasets || []).forEach(d => {
    const t = d.type || type, n = (d.data || []).length;
    if (t === 'line') { d.borderWidth = 2.5; d.tension = 0; if (d.pointRadius !== 0 || n <= 60) d.pointRadius = n > 60 ? 0 : (d.pointRadius === 0 && d._fsKeep0 ? 0 : 3); d.pointHoverRadius = 5; }
  });
  const sc = o.scales || {};
  Object.entries(sc).forEach(([k, s]) => { if (!s || s.display === false || s.type === 'radialLinear') return;
    const horizontal = o.indexAxis === 'y', isCat = k.startsWith('x') ? !horizontal : horizontal;
    s.grid = s.grid || {}; if (isCat) s.grid.display = false; else if (s.grid.display !== false) s.grid.color = '#EEF0F6'; });
  const lg = o.plugins?.legend; if (lg && lg.display !== false) { lg.position = 'bottom'; lg.labels = lg.labels || {}; lg.labels.usePointStyle = true; lg.labels.boxWidth = 12; }
};

/* ---------- 3) nhãn số ---------- */
const fmt = v => Number(v).toLocaleString('vi-VN', {maximumFractionDigits: Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2});
const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
Chart.register({
  id: 'fsStockStyle',
  beforeUpdate(ch) { try { styleChart(ch); } catch (e) {} },
  afterDatasetsDraw(ch) {
    if (!ch.$fsVals) return;
    const ctx = ch.ctx, area = ch.chartArea, boxes = [];
    ctx.save(); ctx.font = '600 10.5px Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ch.data.datasets.forEach((d, di) => {
      const meta = ch.getDatasetMeta(di); if (meta.hidden || !ch.isDatasetVisible(di)) return;
      meta.data.forEach((p, i) => {
        let raw = d.data[i]; if (raw && typeof raw === 'object') raw = raw.y ?? raw.x; if (raw == null || !Number.isFinite(+raw)) return;
        const txt = fmt(+raw), w = ctx.measureText(txt).width + 4, x = p.x, y = (meta.type === 'bar' && +raw < 0) ? p.y + 14 : p.y - 4;
        const b = {l: x - w / 2, r: x + w / 2, t: y - 12, b: y};
        if (b.l < area.left - 4 || b.r > area.right + 4 || b.t < area.top - 16 || boxes.some(q => hit(q, b))) return;
        boxes.push(b); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(b.l, b.t, w, 12);
        ctx.fillStyle = '#111827'; ctx.fillText(txt, x, y);
      });
    });
    ctx.restore();
  }
});

/* ---------- 1) + 2) đầu card ---------- */
const keyOf = card => card.dataset.blockId || card.querySelector('[data-block-id]')?.dataset.blockId || (card.querySelector('.chart-title')?.textContent || '').trim().slice(0, 60);
const chartsIn = card => [...card.querySelectorAll('canvas')].map(c => Chart.getChart(c)).filter(Boolean);
function noteHtml(card) {
  const parts = [];
  card.querySelectorAll(':scope > .chart-sub, :scope .ct-fixed > .chart-sub').forEach(n => { const t = n.textContent.trim(); if (t) parts.push(`<p>${n.innerHTML}</p>`); });
  card.querySelectorAll('.ct-source-panel, .pw-src, .chart-footer .source-note, .source-note').forEach(n => { if (n.closest('.ss-pop')) return; const t = n.textContent.trim(); if (t && !parts.some(p => p.includes(t.slice(0, 40)))) parts.push(`<p>${n.innerHTML}</p>`); });
  return parts.join('');
}
function headOf(card) {
  if (card.querySelector(':scope > .ss-head')) return card.querySelector(':scope > .ss-head');
  const title = card.querySelector(':scope > .chart-title'); if (!title) return null;
  const head = el('div', 'ss-head'), right = el('div', 'ss-ctl');
  title.before(head); head.append(title, right);
  return head;
}
function apply(card) {
  if (!card.isConnected || !card.querySelector('canvas')) return;
  const head = headOf(card); if (!head) return;
  const right = head.querySelector('.ss-ctl');
  // nút loại chart: ChartTypes (.ct-more) hoặc company-trend (.ct-types)
  const types = card.querySelector('.ct-more:not(.ss-moved), .ct-types:not(.ss-moved)');
  if (types) { types.classList.add('ss-moved', 'ss-types'); right.prepend(types); }
  // trục vào góc vùng vẽ
  const axis = card.querySelector('.ct-axis:not(.ss-corner)'), plot = card.querySelector('.ct-canvas, .company-trend-chart, .pv-cv');
  if (axis && plot) { axis.classList.add('ss-corner'); plot.classList.add('ss-plot'); plot.append(axis); }
  // Số liệu
  if (!right.querySelector('.ss-vals')) {
    const b = el('button', 'ss-vals', 'Số liệu'); b.type = 'button'; b.title = 'Hiện số liệu trên chart';
    b.addEventListener('click', () => { const k = keyOf(card); on[k] = !on[k]; save(); sync(card); });
    right.append(b);
  }
  // ⓘ
  let info = right.querySelector('.ss-info');
  if (!info) { info = el('button', 'ss-info', 'i'); info.type = 'button'; info.setAttribute('aria-label', 'Nguồn & ghi chú'); right.append(info);
    const pop = el('div', 'ss-pop'); pop.hidden = true; head.append(pop);
    info.addEventListener('click', e => { e.stopPropagation(); pop.innerHTML = noteHtml(card) || '<p>Chưa có ghi chú.</p>'; pop.hidden = !pop.hidden; });
    document.addEventListener('click', e => { if (!pop.contains(e.target)) pop.hidden = true; }); }
  // chia sẻ ảnh về cuối dòng
  const share = card.querySelector(':scope > .fs-share-btn'); if (share && share.parentElement !== right) right.append(share);
  card.querySelector('.chart-title .fs-title-info')?.classList.add('ss-hide');
  card.classList.add('ss-card');
  sync(card);
}
function sync(card) {
  const v = !!on[keyOf(card)];
  card.querySelector('.ss-vals')?.setAttribute('aria-pressed', String(v));
  chartsIn(card).forEach(ch => { if (ch.$fsVals !== v) { ch.$fsVals = v; ch.draw(); } });
}
let t = 0;
const run = () => { t = 0; document.querySelectorAll('.card').forEach(c => { try { apply(c); } catch (e) { console.error('[stock-chart-style]', e); } }); };
const later = () => { if (!t) t = setTimeout(run, 180); };
new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches?.('canvas,.card') || n.querySelector?.('canvas'))))) later(); }).observe(document.documentElement, {childList: true, subtree: true});
// chart dựng trước khi module nạp: áp nét/font rồi vẽ lại
const restyle = () => Object.values(Chart.instances || {}).forEach(ch => { try { ch.update('none'); } catch (e) {} });
['oil:frame', 're:frame', 'tx:frame', 'sector:frame'].forEach(ev => window.addEventListener(ev, () => { later(); setTimeout(restyle, 300); }));
if (document.readyState === 'complete') { run(); restyle(); } else window.addEventListener('load', () => { setTimeout(() => { run(); restyle(); }, 1900); });

const css = `
.ss-card>.chart-sub,.ss-card .ct-fixed>.chart-sub,.ss-card>.pw-src,.ss-card>.chart-footer,.ss-card .ct-source,.ss-card .ct-fixed .source-note,.ss-hide{display:none!important}
.ss-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;margin-bottom:8px}
.ss-head>.chart-title{margin:0;flex:1 1 auto;min-width:0}
.ss-ctl{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-left:auto;flex:0 1 auto}
.ss-ctl .fs-share-btn{position:static!important;margin:0}
.ss-types{flex:0 0 auto!important;width:auto!important;justify-content:flex-start!important;display:inline-flex!important;gap:0;border:1px solid #dce1e9;border-radius:8px;overflow:hidden;background:#fff;margin:0!important}
.ss-types button{border:0!important;border-radius:0!important;background:transparent;color:#596272;font:600 11.5px/1.2 Arial,sans-serif!important;padding:5px 9px!important;cursor:pointer;box-shadow:none!important}
.ss-types button.on,.ss-types button[aria-pressed=true]{background:#1D2678!important;color:#fff!important}
.ss-vals{border:1px solid #dce1e9;background:#fff;color:#596272;border-radius:8px;font:600 11.5px/1.2 Arial,sans-serif;padding:5px 9px;cursor:pointer}
.ss-vals[aria-pressed=true]{background:#1D2678;border-color:#1D2678;color:#fff}
.ss-info{width:20px;height:20px;border-radius:50%;border:1px solid #c9d0e4;background:#fff;color:#1D2678;font:700 11px/1 Georgia,serif;cursor:pointer;padding:0}
.ss-pop{position:absolute;z-index:30;right:0;top:calc(100% + 6px);max-width:min(440px,92vw);background:#fff;border:1px solid #dce1e9;border-radius:10px;box-shadow:0 8px 24px rgba(20,25,113,.12);padding:10px 12px;font:12px/1.5 Arial,sans-serif;color:#4a4a60}
.ss-pop p{margin:0 0 6px}.ss-pop p:last-child{margin:0}.ss-pop .pw-src,.ss-pop .source-note{text-align:left}
.ss-plot{position:relative;padding-top:30px}
.ss-corner{position:absolute!important;top:0;right:0;z-index:2;display:flex!important;align-items:center;gap:2px;padding:1px 1px 1px 7px!important;border:1px solid #dce1e9!important;border-radius:7px;background:rgba(255,255,255,.92)!important;margin:0!important}
.ss-corner button{border:0!important;background:transparent!important;color:#596272!important;font:600 11px/1.2 Arial,sans-serif!important;padding:3px 7px!important;border-radius:5px!important}
.ss-corner button.on,.ss-corner button[aria-pressed=true]{background:#1D2678!important;color:#fff!important}
.ss-corner .ct-axis-label,.ss-corner>span:first-child{font:600 11px Arial,sans-serif;color:#94a3b8}
html[data-theme=dark] .ss-types,html[data-theme=dark] .ss-vals,html[data-theme=dark] .ss-info,html[data-theme=dark] .ss-pop,html[data-theme=dark] .ss-corner{background:#131a3d!important;border-color:#2c3670!important;color:#dfe6f7!important}`;
const st = document.createElement('style'); st.textContent = css; document.head.append(st);
})();
