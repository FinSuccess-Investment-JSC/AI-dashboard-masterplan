/* Giao diện tối cho chart Chart.js (14/12/2026, spec DARK_MODE.md §10).
   - Mặc định chữ #9AA0AA, trục/chú giải #A9B1D6, lưới rgba(169,177,214,.12) (đường kẻ ngang vẫn theo cấu hình chart).
   - Đổi chuỗi màu đậm sang bản sáng khi html[data-theme="dark"], trả lại màu gốc khi về sáng.
   - Theo dõi data-theme: đổi giao diện thì vẽ lại các chart đang có. Không làm gì nếu không có Chart.js. */
(() => {
  'use strict';
  const root = document.documentElement;
  const MAP = {'#1d2678': '#8997d6', '#2938a8': '#6274f0', '#4354b7': '#7f8eeb', '#6171c5': '#9aa6ee', '#861c52': '#d2559a'};
  const isDark = () => root.dataset.theme === 'dark';
  const store = new WeakMap(); // đối tượng -> {khóa: giá trị gốc}
  const norm = c => {
    c = String(c).trim().toLowerCase();
    let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
    if (m) return '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
    m = c.match(/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
    if (m) return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('');
    return c;
  };
  const remap = v => {
    if (typeof v !== 'string') return v;
    const hex = norm(v);
    const to = MAP[hex.slice(0, 7)];
    if (!to) return v;
    const a = v.match(/^rgba\(.*?,\s*([\d.]+)\s*\)$/i);
    if (a) { const n = parseInt(to.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a[1]})`; }
    return to;
  };
  const lum = c => {
    const h = norm(c); if (!/^#[0-9a-f]{6}$/.test(h)) return 1;
    const n = parseInt(h.slice(1), 16);
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  };
  // Đặt/khôi phục một thuộc tính, nhớ giá trị gốc lần đầu.
  const setProp = (o, k, val) => {
    let s = store.get(o); if (!s) { s = {}; store.set(o, s); }
    if (!(k in s)) s[k] = o[k];
    o[k] = val;
  };
  const restore = o => {
    const s = store.get(o); if (!s) return;
    for (const k of Object.keys(s)) o[k] = s[k];
    store.delete(o);
  };
  const dsKey = k => /(^|[a-z])(color)$/i.test(k) || /^(backgroundColor|borderColor|hoverBackgroundColor|hoverBorderColor|pointBackgroundColor|pointBorderColor|pointHoverBackgroundColor|pointHoverBorderColor)$/.test(k);
  const mapValue = v => Array.isArray(v) ? v.map(remap) : remap(v);
  const differs = (a, b) => Array.isArray(a) ? a.some((x, i) => x !== b[i]) : a !== b;

  function datasets(chart, dark) {
    for (const ds of (chart.config.data && chart.config.data.datasets) || []) {
      if (!dark) { restore(ds); continue; }
      for (const k of Object.keys(ds)) {
        if (!dsKey(k) || typeof ds[k] === 'function' || ds[k] == null) continue;
        const cur = ds[k], nv = mapValue(cur);
        if (differs(cur, nv)) setProp(ds, k, nv);
      }
    }
  }
  // Chữ trong options: màu tối -> #A9B1D6 (nhãn số trên đỉnh cột -> #F5F5F5)
  function opts(o, dark, depth, label) {
    if (!o || typeof o !== 'object' || depth > 6) return;
    if (Array.isArray(o)) { o.forEach(x => opts(x, dark, depth + 1, label)); return; }
    if (!dark) restore(o);
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (k === 'color' && typeof v === 'string') {
        if (dark && lum(v) < 0.45) setProp(o, k, label ? '#F5F5F5' : '#A9B1D6');
      } else if (v && typeof v === 'object' && !(v instanceof Node) && !['data', 'chart', 'dataset'].includes(k)) {
        opts(v, dark, depth + 1, label || k === 'datalabels');
      }
    }
  }
  function defaults(dark) {
    const D = Chart.defaults;
    if (!D.__fsLight) D.__fsLight = {color: D.color, borderColor: D.borderColor};
    D.color = dark ? '#9AA0AA' : D.__fsLight.color;
    D.borderColor = dark ? 'rgba(169,177,214,.12)' : D.__fsLight.borderColor;
    if (D.plugins && D.plugins.legend && D.plugins.legend.labels) {
      const L = D.plugins.legend.labels;
      if (!('__fsLight' in L)) L.__fsLight = L.color;
      L.color = dark ? '#A9B1D6' : L.__fsLight;
    }
  }
  function sync(chart, dark) {
    try { datasets(chart, dark); opts(chart.config.options, dark, 0, false); } catch (_) { /* chart lạ: bỏ qua */ }
  }
  function apply() {
    const dark = isDark();
    if (dark) window.FS_CHART_BG = '#131A3A'; else delete window.FS_CHART_BG;
    if (!window.Chart) return;
    defaults(dark);
    Object.values(Chart.instances || {}).forEach(c => { sync(c, dark); try { c.update('none'); } catch (_) {} });
  }
  function init() {
    if (window.Chart && !Chart.__fsDark) {
      Chart.__fsDark = true;
      Chart.register({id: 'fsDarkTheme', beforeUpdate(chart) { sync(chart, isDark()); }});
    }
    apply();
  }
  init();
  new MutationObserver(apply).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  addEventListener('load', () => { init(); });
})();
