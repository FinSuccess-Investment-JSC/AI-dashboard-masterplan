/* Cá tra (11/12/2026), đợt 2 rà soát nghiên cứu. Hai việc nhỏ, số lấy động từ dữ liệu, không nhập tay:
   1) Bảng "Kế hoạch và kết quả 2026" (ts-60): cột BCTC WiData, tách LNST hợp nhất và cổ đông mẹ, 6T và 9T (SEAFOOD_FIN).
   2) Tab Chu kỳ ngành, đầu mục 05: một câu nêu bằng chứng backtest của view đang xem (số ô được ủng hộ, số sự kiện)
      và phân kỳ giá cá nguyên liệu với LNST rổ quý gần nhất (data/cycle/seafood*.js).
   Không tạo chart, không xóa gì; thiếu dữ liệu thì không vẽ chữ. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'seafood') return;
const nf = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
const sg = (v, d = 1) => Number.isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d) : '—';

/* 1) ts-60 */
function fillPlan() {
  const F = window.SEAFOOD_FIN, cells = document.querySelectorAll('[data-ts60]');
  if (!F || !F.data || !cells.length) return;
  const P = F.periods, qs = y => P.map((p, i) => [p, i]).filter(([p]) => p.startsWith(y + 'Q'));
  const sum = (t, k, from, to) => {
    const a = F.data[t]?.[k]; if (!a) return null;
    let s = 0;
    for (const [p, i] of qs('2026')) { const q = +p.slice(5); if (q < from || q > to) continue; if (a[i] == null) return null; s += a[i]; }
    return s;
  };
  const PLAN_PARENT = {VHC: 1600};  /* kế hoạch VHC ghi rõ LNST cổ đông mẹ (trang gốc ts-60); mã khác chưa rõ phạm vi nên không tính % */
  cells.forEach(c => {
    const t = c.dataset.ts60;
    const h6 = sum(t, 'npat', 1, 2), m6 = sum(t, 'npat_parent', 1, 2), h9 = sum(t, 'npat', 1, 3), m9 = sum(t, 'npat_parent', 1, 3);
    if (h9 == null && h6 == null) return;
    const part = (lab, h, m) => h == null ? '' : `<div>${lab}: ${nf(h)} · ${nf(m)}</div>`;
    const pl = PLAN_PARENT[t] && m9 != null ? `<div>9T = ${nf(m9 / PLAN_PARENT[t] * 100)}% kế hoạch (cổ đông mẹ)</div>` : '';
    c.innerHTML = part('6T', h6, m6) + part('9T', h9, m9) + pl;
  });
}

/* 2) Chu kỳ: câu kết luận bằng chứng */
function cycleNote() {
  const S = window.SECTOR_CYCLE?.seafood, R = window.SECTOR_CYCLE_RESEARCH?.seafood;
  const host = document.querySelector('#cy-s5');
  if (!S || !R || !host) return;
  const view = new URLSearchParams(location.search).get('cy') || window.SECTOR_CYCLE_VIEW || (S.view_order || [])[0];
  const pb = R.phase_backtest?.views?.[view], V = S.views?.[view];
  if (!pb || !V) return;
  const old = host.querySelector('.pang-cy-note');
  if (old && old.dataset.view === view) return;
  old?.remove();
  const cnt = {supported: 0, weak: 0, insufficient: 0, contrary: 0}; let tot = 0;
  const walk = o => { if (o && typeof o === 'object') { if (typeof o.verdict === 'string' && o.verdict in cnt) { cnt[o.verdict]++; tot++; } else Object.values(o).forEach(walk); } };
  walk(pb.dims);
  if (!tot) return;
  const ev = R.views?.[view]?.event_study?.rows || [];
  const fin = (V.fin || []).filter(f => f.covered && f.npat_yoy != null).at(-1);
  const price = (S.indicators || []).find(i => i.id === 'pang_raw_price')?.rows?.at(-1);
  let t = `${cnt.supported}/${tot} ô pha và chế độ × kỳ nắm giữ của rổ ${V.label || view} được ủng hộ (${cnt.weak} yếu, ${cnt.insufficient} chưa đủ mẫu${cnt.contrary ? `, ${cnt.contrary} ngược chiều` : ''})${ev.length ? `; ${ev.length} sự kiện chuyển pha` : ''}: chu kỳ giá chưa đủ bằng chứng để dự báo cổ phiếu.`;
  if (view === 'pang' && fin && price?.g3 != null && price.g3 > 0 && fin.npat_yoy < 0)
    t += ` Giá cá nguyên liệu ${price.p.slice(5)}/${price.p.slice(0, 4)} ${sg(price.g3 * 100)}% (3T) nhưng LNST rổ ${fin.q.slice(4)}/${fin.q.slice(0, 4)} ${sg(fin.npat_yoy * 100)}%, biên gộp ${nf(fin.gm * 100)}% (cùng kỳ ${nf(fin.gm_prev * 100)}%): giá cá và lợi nhuận đang phân kỳ.`;
  const p = document.createElement('p'); p.className = 'pang-cy-note'; p.dataset.view = view; p.textContent = t;
  p.style.cssText = 'font-size:12.5px;line-height:1.6;margin:8px 0 10px;color:var(--ink,inherit)';
  host.querySelector('[data-cy="s5"]')?.before(p);
}

const run = () => { try { fillPlan(); } catch (e) { /* bỏ qua */ } try { cycleNote(); } catch (e) { /* bỏ qua */ } };
run(); window.addEventListener('load', () => { run(); setTimeout(run, 1500); });
const mo = new MutationObserver(() => { if (document.querySelector('#cy-s5 [data-cy="s5"]')) cycleNote(); });
const start = () => { const pane = document.querySelector('#pane-mt15') || document.body; mo.observe(pane, {childList: true, subtree: true}); };
window.addEventListener('popstate', () => setTimeout(cycleNote, 300));
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
