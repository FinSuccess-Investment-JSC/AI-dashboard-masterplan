/* Dải tóm tắt đầu mỗi tab con (02/12/2026, người dùng: "tham khảo cấu trúc [ô số của DB Ngân hàng] mà build hết cho
   tất cả DB còn lại … recap mỗi tab để dễ nhìn, nhưng cô đọng thôi, và nên lấy dẫn chứng từ các chart số liệu tracking ở bên dưới").
   - Đọc thẳng số liệu từ chart Chart.js trong tab con (kể cả chart chưa dựng — chart-lazy.js giữ nguyên data): không nhập tay số nào.
   - Mỗi tab con tối đa 6 ô, lấy theo thứ tự chart trên trang; chỉ chart theo thời gian (nhãn tháng/quý/năm/ngày).
     Ô = tên chart · số mới nhất + đơn vị · kỳ của số đó · thay đổi:
       chuỗi tháng: so cùng kỳ năm trước (12 kỳ); quý: so cùng kỳ (4 kỳ); năm/ngày/tuần/khác: so kỳ trước;
       đơn vị % thì chênh lệch là điểm % (đ.p.), còn lại là %.
       Chart "so cùng tháng" chia theo năm (mỗi chuỗi là một năm): năm mới nhất so năm trước cùng tháng.
   - Bỏ qua: chart không theo thời gian (so sánh doanh nghiệp, cơ cấu theo nhóm), chart nhiều hơn 2 chuỗi không phải năm (cơ cấu),
     khối đang ẩn trong tab, và tab con đã có sẵn hàng ô số (.pp-kpis/.kpis).
   - Bấm ô: cuộn tới chart làm dẫn chứng. Chỉ mô tả số, không nhận định.
   Dựng khi trang dựng xong và khi tab/tab con được mở; dựng một lần cho mỗi tab con (dựng lại nếu số chart đổi). */
(() => {
  'use strict';
  if (window.FsTabRecap || !window.Chart) return;
  const MAX = 6;
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  const num = v => (v && typeof v === 'object' ? (fin(v.y) ? v.y : null) : (fin(v) ? v : null));
  const nf = (v, d) => v.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  const digits = v => { const a = Math.abs(v); return a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : 2; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const MONTH = /^T\d{1,2}(\/\d{2,4})?\*?$|^\d{1,2}\/\d{2}\*?$|^(Tháng|th)\s?\d{1,2}/i, QUARTER = /^Q[1-4]|^Q\d\/\d{2,4}|\bQ[1-4]\b/i,
    YEAR = /^(19|20)\d{2}[A-Z*]?$/, DAY = /^\d{1,2}\/\d{1,2}\/\d{2,4}$|^\d{4}-\d{2}-\d{2}/, SEASON = /^[A-Z]{3} \d{4}$/;
  // "dd/mm" (chuỗi ngày) và "mm/yy" (chuỗi tháng) cùng dạng: có số đầu > 12 thì là ngày.
  const DM = /^\d{1,2}\/\d{2}\*?$/;
  const freqOf = labels => {
    const L = labels.map(x => String(x).trim()).filter(Boolean), last = L.slice(-6);
    const all = re => last.length >= 3 && last.every(x => re.test(x));
    if (all(QUARTER)) return 'q';
    if (all(DAY)) return 'd';
    if (all(DM)) return L.filter(x => DM.test(x)).some(x => +x.split('/')[0] > 12) ? 'd' : 'm';
    if (all(MONTH)) return 'm';
    if (all(YEAR)) return 'y';
    if (all(SEASON)) return 'p';
    return '';
  };
  // Nhãn 3 chữ hoa không phải mã doanh nghiệp (chỉ số, giá, hàng hóa): vẫn được dùng.
  const NOT_TICKER = new Set(['FMP', 'SMP', 'CAN', 'LNG', 'USD', 'VND', 'TTF', 'HRC', 'WTI', 'CPI', 'GDP', 'PMI', 'JKM', 'EUR', 'CNY', 'JPY', 'KRW', 'CFR', 'FOB', 'CIF', 'DAP', 'NPK', 'MOP', 'PVC', 'PET', 'CPO', 'RSS', 'SVR', 'TSR', 'LME', 'WCI', 'BDI', 'VNI']);
  const lag = {m: 12, q: 4, d: 7};
  const GROWTH = /tăng trưởng|so cùng kỳ|yoy|thay đổi|biến động|chênh lệch/i;
  // Kỳ ghi thống nhất: T11/26 → T11/2026, 10/26 (tháng/năm) → T10/2026.
  const tidyPeriod = (x, f) => { x = String(x).replace(/\*$/, '').trim(); let m;
    if ((m = /^T(\d{1,2})\/(\d{2})$/.exec(x))) return `T${m[1]}/20${m[2]}`;
    if (f === 'm' && (m = /^(\d{1,2})\/(\d{2})$/.exec(x))) return `T${+m[1]}/20${m[2]}`;
    if ((m = /^(Q[1-4])\/(\d{2})$/.exec(x))) return `${m[1]}/20${m[2]}`;
    return x; };
  const cleanTitle = t => String(t || '').replace(/[ⓘ⛶]/g, '').replace(/\s+/g, ' ').trim();
  const UNIT = /%|đ|USD|VND|kWh|Wh|MW|GW|tấn|tỷ|triệu|nghìn|lần|°C|\/|kg|m3|m²|ha|lít|thùng|MMBtu|cent|điểm|chỉ số|lượt|người|xe|TEU|DWT|căn|lb|bps/i;
  // Chỉ nhận ngoặc cuối tiêu đề là đơn vị khi trông như đơn vị ("(Pmax)" không phải đơn vị).
  const unitOf = t => { const m = /\(([^()]{1,24})\)\s*$/.exec(t); return m && UNIT.test(m[1]) ? m[1].trim() : ''; };
  const labelOf = t => { let k = t.replace(/\s*\([^()]*\)\s*$/, '').split(/\s+[—–-]\s+|:\s/)[0].trim(); if (k.length > 42) k = k.split(/\s+so với\s+|,\s+/)[0].trim(); return k.replace(/\s*[−–—·-]\s*$/, ''); };
  const isPct = (u, t) => /%|đ\.p\.|điểm %/.test(u) || /\(%\)/.test(t);
  const lastIdx = (a, from = a.length - 1) => { for (let i = Math.min(from, a.length - 1); i >= 0; i--) if (fin(num(a[i]))) return i; return -1; };

  function tileFrom(ch, card, pick) {
    const titleRaw = cleanTitle(card.querySelector('.chart-title, h3, h4')?.textContent);
    if (!titleRaw || /^[A-Z][A-Z0-9]{2}/.test(titleRaw)) return null; // chart của một mã ("FOX so với…")
    const labels = (ch.data.labels || []).map(x => (Array.isArray(x) ? x.join(' ') : String(x)));
    let ds = (ch.data.datasets || []).filter(d => Array.isArray(d.data) && d.data.length && !d.hidden);
    if (pick != null) ds = ds[pick] ? [ds[pick]] : []; // chart đường nhiều chuỗi: mỗi chuỗi một ô
    if (!ds.length || labels.length < 3) return null;
    // Đơn vị: ngoặc cuối tiêu đề → ngoặc trong tên chuỗi → tên trục dọc → dòng phụ dưới tiêu đề.
    const yt = (() => { const sc = ch.options?.scales || {}; for (const k of Object.keys(sc)) { const t = sc[k]?.title; if (k !== 'x' && t?.display !== false && t?.text) return String(Array.isArray(t.text) ? t.text.join(' ') : t.text); } return ''; })();
    const sub = cleanTitle(card.querySelector('.chart-sub, .ct-unit, .chart-unit')?.textContent).split(/\s*·\s*/)[0];
    const dsUnit = d0 => { const m = /\(([^()]{1,20})\)\s*$/.exec(String(d0?.label || '')); return m && UNIT.test(m[1]) ? m[1].trim() : ''; };
    let unit = unitOf(titleRaw) || dsUnit(ds[0]) || (UNIT.test(yt) && yt.length <= 20 ? yt.trim() : '') || (UNIT.test(sub) && sub.length <= 20 ? sub.trim() : '');
    const pct = isPct(unit, titleRaw) || /^(roe|roa|roce|biên|tỷ suất|tỷ lệ|tỷ trọng)/i.test(labelOf(titleRaw)) && !unit;
    if (pct && !unit) unit = '%';
    unit = unit.replace(/^%\s*so cùng kỳ$/i, '%');
    const yearSets = ds.length >= 2 && ds.every(d => YEAR.test(String(d.label || '').trim()));
    let value, period, delta = null, basis = '';
    if (yearSets && freqOf(labels) === 'm') {
      const sorted = [...ds].sort((a, b) => +a.label - +b.label), cur = sorted.at(-1), prev = sorted.at(-2);
      const i = lastIdx(cur.data); if (i < 0) return null;
      value = num(cur.data[i]); period = labels[i].replace(/\*$/, '').replace(/^T?(\d{1,2})$/, 'T$1') + '/' + cur.label;
      const p = prev && num(prev.data[i]);
      if (fin(p)) { delta = pct ? value - p : (p ? (value / p - 1) * 100 : null); basis = 'cùng kỳ'; }
    } else {
      const f = freqOf(labels); if (!f) return null;
      if (ds.length > 2) return null; // cơ cấu nhiều nhóm: không gói được vào một số
      const d = ds[0], i = lastIdx(d.data); if (i < 1) return null;
      value = num(d.data[i]); period = tidyPeriod(labels[i], f);
      const yoy = lag[f] && i - lag[f] >= 0 && fin(num(d.data[i - lag[f]]));
      const k = yoy ? i - lag[f] : lastIdx(d.data, i - 1), p = k >= 0 ? num(d.data[k]) : null;
      // Chart đã là tốc độ tăng/chênh lệch (%): chỉ hiện số, không tính chênh lệch của tăng trưởng.
      const growth = GROWTH.test(titleRaw) || GROWTH.test(unit);
      if (growth && !unit) unit = '%';
      // Chuỗi chênh lệch/spread hoặc đổi dấu (số âm, số gần 0): % không có nghĩa (vd. −518,8%) → ghi chênh lệch tuyệt đối theo đơn vị.
      const absDiff = !pct && (p <= 0 || value <= 0 || /chênh|spread|crack|−|lãi\/lỗ|lợi nhuận ròng/i.test(titleRaw));
      if (fin(p) && !growth) { delta = pct || absDiff ? value - p : (p ? (value - p) / Math.abs(p) * 100 : null); basis = yoy ? (f === 'd' ? '7 ngày trước' : 'cùng kỳ') : 'kỳ trước'; }
      var absMode = absDiff;
      const series = ds.length === 2 || pick != null ? String(d.label || '').replace(/\s*\([^()]*\)\s*$/, '').trim() : '';
      // Số của từng mã (GAS, PVT…): không đưa lên ô tóm tắt (người dùng không muốn lộ số từng doanh nghiệp).
      if (ds.some(x => { const l = String(x.label || '').trim(); return /^[A-Z][A-Z0-9]{2}$/.test(l) && !NOT_TICKER.has(l); })) return null;
      const base = labelOf(titleRaw);
      if (series && series.length < 28 && !base.toLowerCase().includes(series.toLowerCase())) return {key: base + ' · ' + series, ser: series, value, unit, period, delta, basis, pct, growth, abs: absMode};
      return {key: base, ser: String(d.label || '').replace(/\s*\([^()]*\)\s*$/, '').trim(), value, unit, period, delta, basis, pct, growth, abs: absMode};
    }
    return {key: labelOf(titleRaw), value, unit, period, delta, basis, pct};
  }

  // Khối đang ẩn trong tab (display:none ở tổ tiên nằm dưới tab con) thì bỏ.
  // Số ở ô tóm tắt chạy từ 0 lên giá trị thật (như KPI ngành Bảo hiểm): chỉ đổi chữ số, giữ nguyên đơn vị <small>; khung cuối trả đúng chữ gốc.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countTile(v) {
    if (reduceMotion || v.dataset.trCounted) return;
    const tn = [...v.childNodes].find(n => n.nodeType === 3); if (!tn) return;
    const txt = tn.nodeValue, m = txt.match(/\d[\d.]*(,\d+)?/); if (!m) return;
    const raw = m[0], dec = (raw.split(',')[1] || '').length, val = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
    if (!isFinite(val) || val === 0) return;
    v.dataset.trCounted = '1';
    const go = () => {
      const t0 = performance.now(), dur = 800; let mine = txt;
      const step = now => {
        if (tn.nodeValue !== mine) return;  // chỗ khác vừa ghi số mới: dừng, không ghi đè
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        mine = k < 1 ? txt.replace(raw, nf(val * e, dec)) : txt;
        tn.nodeValue = mine;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } });
      io.observe(v);
    } else go();
  }
  const hiddenIn = (el, pane) => { for (let n = el; n && n !== pane; n = n.parentElement) { if (n.hidden || getComputedStyle(n).display === 'none') return true; } return false; };
  const PANES = '.pane-subpane, .pp-pane, .ov-pane, .rf-pane';
  function targets() {
    const out = [];
    document.querySelectorAll('.majorpane').forEach(mp => {
      const subs = [...mp.querySelectorAll(PANES)].filter(p => !p.parentElement.closest(PANES));
      (subs.length ? subs : [mp]).forEach(p => out.push(p));
    });
    return out;
  }
  function build(pane) {
    if (!pane.checkVisibility?.() && pane.offsetParent === null) return; // chỉ dựng tab đang mở
    const canvases = [...pane.querySelectorAll('canvas')].filter(c => Chart.getChart(c) && !hiddenIn(c, pane));
    const sig = String(canvases.length);
    if (pane.dataset.trSig === sig) return;
    pane.dataset.trSig = sig;
    pane.querySelector(':scope > .tr-recap')?.remove();
    const kp = [...pane.querySelectorAll('.pp-kpis, .grid.kpis, .kpis')].some(k => !hiddenIn(k, pane) && k.children.length >= 3);
    if (kp) return;
    const tiles = [], seen = new Set();
    for (const c of canvases) {
      if (tiles.length >= MAX) break;
      const card = c.closest('.card'); if (!card || card.closest('.tr-recap')) continue;
      const chart = Chart.getChart(c);
      // Chart đường 3–6 chuỗi (giá theo nước, theo mặt hàng…): lấy tối đa 2 chuỗi đầu, mỗi chuỗi một ô. Chart cột chồng/cơ cấu vẫn bỏ.
      const live = (chart.data.datasets || []).filter(d => !d.hidden && Array.isArray(d.data) && d.data.length);
      const multi = live.length > 2 && live.every(d => (d.type || chart.config.type) === 'line');
      for (const pick of multi ? [0, 1] : [null]) {
        if (tiles.length >= MAX) break;
        let t = null; try { t = tileFrom(chart, card, pick); } catch (_) {}
        if (!t || !fin(t.value)) continue;
        // Hai chart cùng tên (vd. giá nhiên liệu + tỷ giá chung một tiêu đề): thêm tên chuỗi để khỏi trùng khóa.
        if (seen.has(t.key) && t.ser && !t.key.toLowerCase().includes(t.ser.toLowerCase())) t.key += ' · ' + t.ser;
        if (seen.has(t.key)) continue;
        // Bỏ ô chỉ nhắc lại tốc độ tăng đã có ở ô khác (vd. chart tăng trưởng của cùng chuỗi).
        if (t.growth && tiles.some(o => fin(o.delta) && Math.abs(o.delta - t.value) < 0.06)) continue;
        if (tiles.some(o => Math.abs(o.value - t.value) < 1e-9)) continue; // cùng một số đã có ở chart khác
        seen.add(t.key); t.card = card; tiles.push(t);
      }
    }
    if (tiles.length < 2) return;
    const box = document.createElement('div');
    box.className = 'tr-recap'; box.setAttribute('aria-label', 'Tóm tắt số liệu mới nhất của tab, lấy từ các chart bên dưới');
    tiles.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tr-tile'; b.title = 'Xem chart: ' + t.key;
      const d = fin(t.delta) ? `<span class="${t.delta > 0 ? 'up' : t.delta < 0 ? 'dn' : ''}">${t.delta > 0 ? '+' : t.delta < 0 ? '−' : ''}${nf(Math.abs(t.delta), t.abs ? digits(t.delta) : 1)}${t.pct ? ' đ.p.' : t.abs ? (t.unit ? ' ' + esc(t.unit) : '') : '%'}</span> so ${t.basis}` : '';
      b.innerHTML = `<span class="tr-k">${esc(t.key)}</span><span class="tr-v">${t.value < 0 ? '−' : ''}${nf(Math.abs(t.value), digits(t.value))}${t.unit ? `<small>${esc(t.unit)}</small>` : ''}</span><span class="tr-s">${esc(t.period)}${d ? ' · ' + d : ''}</span>`;
      b.addEventListener('click', () => { t.card.scrollIntoView({behavior: 'smooth', block: 'center'}); t.card.classList.remove('tr-flash'); void t.card.offsetWidth; t.card.classList.add('tr-flash'); });
      box.append(b);
    });
    box.querySelectorAll('.tr-v').forEach(countTile);
    // Đặt ngay đầu nội dung tab con (sau tiêu đề/ thanh tab con nếu có).
    const head = pane.querySelector(':scope > .pp-head, :scope > .ov-head, :scope > .sectionhead, :scope > .section > .sectionhead');
    if (head && head.parentElement === pane) head.after(box);
    else pane.prepend(box);
  }
  const run = () => { try { targets().forEach(build); } catch (e) { console.error('[tab-recap]', e); } };
  window.FsTabRecap = {run};
  const boot = window.SectorBoot || window.DienBoot;
  if (boot) boot.add(2300, run);
  addEventListener('load', () => setTimeout(run, 200));
  addEventListener('sector:ready', run); addEventListener('dien:ready', run);
  document.addEventListener('click', e => { if (e.target.closest?.('.majortabbtn, .tabbtn, [role="tab"]')) setTimeout(run, 120); });
})();
