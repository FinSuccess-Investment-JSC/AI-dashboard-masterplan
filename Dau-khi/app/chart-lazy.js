/* Dựng chart khi sắp lộ ra (02/12/2026, người dùng: "kéo tới đâu hiện tới đó"). Nạp ngay sau Chart.js, trước mọi chart.
   Trước đây bấm tab là dựng + vẽ hết (Thép · Tài chính ngành: 20 chart, ~400 ms JS, 20 chart nằm dưới màn hình),
   và lúc mở trang dựng sẵn chart của cả các tab đang ẩn (Thép: 34 chart, 0 chart đang hiện).
   Cách làm: plugin Chart.js chặn bước update (tính bố cục + vẽ) khi canvas chưa ở gần màn hình; IntersectionObserver
   theo dõi canvas, tới cách khoảng nửa màn hình thì cho update → chart chạy hiệu ứng hiện ra như cũ (người dùng muốn giữ).
   Chart ở tab ẩn (display:none) không giao với màn hình nên chờ tới khi tab được mở và cuộn tới.
   Dữ liệu và options không đổi; code trang gọi chart.update() lúc chart còn chờ thì được gộp vào lần dựng đầu.
   Tắt: thêm ?lazy=0 vào địa chỉ trang (để so sánh). */
// Định dạng số (22/12/2026): toLocaleString kèm tùy chọn tạo bộ định dạng mới mỗi lần gọi (~0,4 giây lúc mở trang Dầu khí).
// Giữ lại bộ định dạng theo (ngôn ngữ, tùy chọn); kết quả y như cũ.
(() => {
  const own = Number.prototype.toLocaleString, memo = new Map();
  Number.prototype.toLocaleString = function (loc, opt) {
    if (loc === undefined && opt === undefined) return own.call(this);
    let k; try { k = String(loc) + '|' + JSON.stringify(opt || {}); } catch (_) { return own.call(this, loc, opt); }
    let f = memo.get(k);
    if (!f) { try { f = new Intl.NumberFormat(loc, opt); } catch (_) { return own.call(this, loc, opt); } if (memo.size < 500) memo.set(k, f); }
    return f.format(this);
  };
})();
(() => {
  'use strict';
  if (!window.Chart || !('IntersectionObserver' in window) || /[?&]lazy=0\b/.test(location.search)) return;
  const waiting = new Set();
  // Đo theo khung chứa: chart dựng lúc tab còn ẩn có canvas 0×0 cho tới lần dựng đầu.
  const box = ch => (ch.canvas && ch.canvas.parentElement) || ch.canvas;
  const near = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5; };
  const wake = ch => {
    if (!ch || !ch._fsWait) return;
    ch._fsWait = false;
    waiting.delete(ch);
    const b = box(ch); b._fsCharts?.delete(ch); if (!b._fsCharts?.size) try { io.unobserve(b); } catch (_) {}
    // resize: lấy đúng cỡ khung (canvas có thể đang 0×0); reset + update: chạy hiệu ứng hiện ra như lúc chart mới dựng.
    try { ch.resize(); if (ch.getSortedVisibleDatasetMetas().length) ch.reset(); ch.update(); } catch (err) { console.error('[chart-lazy]', err); }
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) (e.target._fsCharts || []).forEach(wake); }), {rootMargin: '50% 0px 50% 0px'});
  // Dự phòng khi IntersectionObserver không báo (trang chạy nền, iframe bị ẩn): quét lại khi cuộn, bấm, đổi cỡ.
  let t = 0;
  const sweep = () => { t = 0; waiting.forEach(ch => { if (!ch.canvas) { waiting.delete(ch); return; } if (near(box(ch))) wake(ch); }); };
  const later = (ms = 120) => { if (!t && waiting.size) t = setTimeout(sweep, ms); };
  addEventListener('scroll', () => later(), {passive: true});
  addEventListener('resize', () => later());
  document.addEventListener('click', () => later(80), true);
  Chart.register({
    id: 'fsLazy',
    // Lần dựng đầu: canvas ở xa màn hình (hoặc trong tab ẩn) thì hoãn.
    beforeInit(chart) { const b = box(chart); if (!near(b)) { chart._fsWait = true; waiting.add(chart); (b._fsCharts || (b._fsCharts = new Set())).add(chart); io.observe(b); } },
    beforeUpdate(chart) { return chart._fsWait ? false : undefined; },
    beforeRender(chart) { return chart._fsWait ? false : undefined; },
    // beforeDestroy: canvas còn gắn với chart (afterDestroy thì chart.canvas đã null).
    beforeDestroy(chart) { waiting.delete(chart); if (!chart.canvas) return; const b = box(chart); b._fsCharts?.delete(chart); if (!b._fsCharts?.size) try { io.unobserve(b); } catch (_) {} }
  });
  // Chuỗi quý bị lõm (02/12/2026): dòng tiền quý trước 2024 đã cố ý để trống (nguồn không khớp số năm), nên chart CAPEX,
  // CFO… theo quý có một khúc trống giữa chừng. Trục ngang bắt đầu sau khúc trống cuối cùng (không cắt dữ liệu: tooltip của
  // trang còn đọc số theo vị trí). Chỉ áp cho nhãn quý, khi chuỗi chính trống ≥ 2 kỳ giữa chừng và phần còn lại ≥ 4 kỳ.
  const QL = /^(Q[1-4][\/ ]\d{2,4}|\d{4}\s?Q[1-4])$/;
  const okNum = v => { v = v && typeof v === 'object' && !Array.isArray(v) ? v.y : v; return typeof v === 'number' && Number.isFinite(v); };
  Chart.register({
    id: 'fsTrimGaps',
    beforeUpdate(chart) {
      try {
        const L = chart.data?.labels || [], xs = chart.options?.scales?.x;
        if (L.length < 8 || !xs || (xs.type && xs.type !== 'category') || chart.config.type === 'pie' || chart.config.type === 'doughnut') return;
        if (!L.slice(-4).every(l => QL.test(String(l).trim()))) return;
        const ds = (chart.data.datasets || []).filter(d => Array.isArray(d.data) && !d.hidden);
        if (!ds.length) return;
        // Xét chuỗi chính (chuỗi đầu): chuỗi phụ như khấu hao có thể vẫn có số ở khúc trống.
        const empty = L.map((_, i) => !okNum(ds[0].data[i]));
        const first = empty.indexOf(false), last = empty.lastIndexOf(false);
        if (first < 0) return;
        let gap = -1, n = 0;
        for (let i = first + 1; i < last; i++) if (empty[i]) { gap = i; n++; }
        if (gap < 0 || n < 2 || last - gap < 4) { if (chart._fsTrim) { delete xs.min; chart._fsTrim = null; } return; }
        xs.min = L[gap + 1]; chart._fsTrim = L[gap + 1];
      } catch (_) {}
    }
  });
  // Ra lệnh dựng hết (vd. trước khi in, hoặc chức năng xuất ảnh cần mọi chart).
  const flush = () => [...waiting].forEach(ch => { ch._fsWait = false; waiting.delete(ch); try { ch.update('none'); } catch (_) {} });
  window.FsChartLazy = {flush, get waiting() { return waiting.size; }};
  addEventListener('beforeprint', flush);
})();
