/* Font hệ thống cho Chart.js (01/12/2026): chart vẽ trên canvas không ăn CSS, nên đặt font mặc định
   và thay font cài cứng (Helvetica/Arial/Inter) trong từng chart bằng Inter (cùng font với trang). Nạp ngay sau Chart.js. */
(() => {
  'use strict';
  const FAM = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
  if (!window.Chart) return;
  Chart.defaults.font.family = FAM;
  const fix = o => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(fix); return; }
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (k === 'family' && typeof v === 'string') o[k] = FAM;
      else if (v && typeof v === 'object' && !(v instanceof HTMLElement) && k !== 'data' && k !== 'chart') fix(v);
    }
  };
  Chart.register({id: 'fsFont', beforeInit(chart) { try { fix(chart.config.options); } catch (_) {} }});
  // Font web tải xong sau khi chart đã vẽ: vẽ lại một lượt để đo chữ đúng.
  document.fonts && document.fonts.ready.then(() => Object.values(Chart.instances || {}).forEach(c => { try { c.update('none'); } catch (_) {} }));
})();
