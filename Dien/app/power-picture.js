/* Điện · Bức tranh ngành theo câu hỏi phân tích (12/11/2026): 7 sub-tab thay cách chia "Thế giới / Việt Nam".
   (Industry Pulse chuyển sang Tổng quan ngành, assets/power-overview.js, 12/11/2026) 01 Nhu cầu · 02 Thủy văn & nguồn cung · 03 Cơ cấu huy động · 04 Giá & kinh tế phát điện · 05 EVN · 06 Cung dài hạn.
   Card có sẵn được DỜI (không nhân bản) vào panel; chart mới (cơ cấu nguồn, đóng góp tăng trưởng, thay thế nguồn, Pmax/hệ số phụ tải,
   benchmark nhiên liệu base 100) và nhận định theo quy tắc tính từ dữ liệu đã nạp trên trang: SECTOR_DAILY (bản tin EVN, NOAA, World Bank,
   ICE), HYDRO_RESERVOIRS, hằng số dữ liệu trong script cuối Dien/index.html (fmpRows, capItems, tariffVals…). Thiếu dữ liệu thì ghi rõ,
   không ước tính. Deep-link: Dien/?section=<khóa>#mt2 (giữ hash #mt2 cho router của research-layout.js; Back/Forward theo history). */
(() => {
'use strict';
if (document.body.dataset.sector !== 'power') return;
const S = window.SECTOR_DAILY?.sources || {}, rec = k => S[k]?.records || [];
const fin = Number.isFinite, sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : null;
const median = a => { const v = a.filter(fin).sort((x, y) => x - y), k = v.length >> 1; return v.length ? (v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2) : null; };
const nf = (v, d = 1) => v == null || !fin(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const sg = (v, d = 1) => v == null || !fin(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);
const pc = (v, d = 1) => v == null || !fin(v) ? '—' : sg(v, d) + '%';
const pp = (v, d = 1) => v == null || !fin(v) ? '—' : sg(v, d) + ' đ.p.';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—';
const ml = m => 'T' + +m.slice(5, 7) + '/' + m.slice(0, 4), ms = m => 'T' + +m.slice(5, 7) + '/' + m.slice(2, 4);
const dim = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const back = d => (+d.slice(0, 4) - 1) + d.slice(4);
const addMonths = (m, k) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)); return d.toISOString().slice(0, 7); };
const datesOf = (a, b) => { const out = []; for (let d = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'); d <= e; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10)); return out; };
// Hằng số dữ liệu khai báo bằng const trong script cuối trang nằm ở phạm vi toàn cục (không gắn vào window).
const glob = name => { try { return Function(`return typeof ${name}==='undefined'?undefined:${name}`)(); } catch (e) { return undefined; } };
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
const block = id => document.querySelector(`[data-block-id="${id}"]`);
const cardOf = hostId => document.getElementById(hostId)?.closest('.card');
// Chart vẽ lúc khung còn ẩn có chiều rộng 0; đo lại khi khung hiện ra (sub-tab, mục thu gọn).
// Dời DOM làm Chart.js mất theo dõi kích thước, resize() không đủ: dựng lại instance từ chính cấu hình cũ (giữ dữ liệu, tùy chọn, plugin).
const refit = root => setTimeout(() => root.querySelectorAll('canvas').forEach(c => {
  const old = c.offsetParent && c.clientWidth < 10 && window.Chart?.getChart?.(c); if (!old) return;
  const cfg = old.config, keep = {$ctFmt: old.$ctFmt, $ctId: old.$ctId};
  old.destroy(); Object.assign(new Chart(c, {type: cfg.type, data: cfg.data, options: cfg.options, plugins: cfg.plugins}), keep);
}), 40);
const EVN_URL = 'https://www.evn.com.vn/vi-VN/news-l/Thong-tin-tom-tat-van-hanh-HTD-Quoc-gia-60-2015';

/* ===================== 1. Dữ liệu tính sẵn ===================== */
// Một màu cho mỗi nguồn, trùng power-visuals.js (sơ đồ chuỗi giá trị, cơ cấu nguồn ngày).
const SRC = [['coal', 'Than', '#3d4653'], ['gas', 'Khí & dầu', '#c98a00'], ['hydro', 'Thủy điện', '#2938A8'], ['re', 'Gió & mặt trời', '#2a9fa3'], ['imports', 'Nhập khẩu', '#9AA3BD'], ['other', 'Khác', '#C9CFDD']];
const days = rec('vn_power_daily').filter(r => fin(r.output_mkwh)).map(r => {
  const solar = fin(r.solar) ? r.solar : fin(r.solar_farm) && fin(r.rooftop_solar) ? r.solar_farm + r.rooftop_solar : null;
  const p = {coal: r.coal, gas: fin(r.gas) ? r.gas + (fin(r.oil) ? r.oil : 0) : null, hydro: r.hydro, re: fin(solar) && fin(r.wind) ? solar + r.wind : null, imports: r.imports, other: fin(r.other) ? r.other : 0};
  return {date: r.date, out: r.output_mkwh, pmax: fin(r.pmax_mw) ? r.pmax_mw : null, ...p, mix: SRC.every(([k]) => fin(p[k]))};
});
const byDay = new Map(days.map(d => [d.date, d]));
const lastDay = days.at(-1)?.date || null;
// Tháng đủ gần nhất: tháng của ngày cuối nếu ngày đó là cuối tháng, nếu không thì tháng trước.
const M = lastDay ? (+lastDay.slice(8) === dim(lastDay.slice(0, 7)) ? lastDay.slice(0, 7) : addMonths(lastDay.slice(0, 7), -1)) : null;
// So cùng kỳ trên đúng các ngày có bản tin đủ cơ cấu nguồn ở cả hai năm (ngày thiếu không ước tính).
function compare(dates, keys = SRC.map(s => s[0])) {
  const pairs = dates.filter(d => byDay.get(d)?.mix && byDay.get(back(d))?.mix), prevDs = pairs.map(back);
  const tot = (ds, k) => sum(ds.map(d => byDay.get(d)[k]));
  const curT = tot(pairs, 'out'), prevT = tot(prevDs, 'out');
  const rows = SRC.filter(s => keys.includes(s[0])).map(([k, name, color]) => {
    const cur = tot(pairs, k), prev = tot(prevDs, k);
    return {k, name, color, cur, prev, delta: cur - prev, yoy: prev ? (cur / prev - 1) * 100 : null, shareCur: curT ? cur / curT * 100 : null, sharePrev: prevT ? prev / prevT * 100 : null,
            dpp: curT && prevT ? cur / curT * 100 - prev / prevT * 100 : null, contrib: prevT ? (cur - prev) / prevT * 100 : null};
  });
  return {n: pairs.length, total: dates.length, ok: pairs.length > 0 && pairs.length >= 0.8 * dates.length, from: pairs[0], to: pairs.at(-1), curT, prevT,
          yoy: prevT ? (curT / prevT - 1) * 100 : null, delta: curT - prevT, rows, residual: curT - prevT - sum(rows.map(r => r.delta)), get: k => rows.find(r => r.k === k)};
}
const monthDates = m => datesOf(m + '-01', m + '-' + String(dim(m)).padStart(2, '0'));
const PERIODS = M ? {
  m: {label: 'Tháng gần nhất', name: ml(M), dates: monthDates(M)},
  q: {label: '3 tháng', name: ms(addMonths(M, -2)) + '–' + ms(M), dates: datesOf(addMonths(M, -2) + '-01', M + '-' + dim(M))},
  ytd: {label: 'Từ đầu năm', name: '01/01–' + dm(lastDay).slice(0, 5) + '/' + lastDay.slice(0, 4), dates: datesOf(lastDay.slice(0, 4) + '-01-01', lastDay)},
  y: {label: '12 tháng', name: ms(addMonths(M, -11)) + '–' + ms(M), dates: datesOf(addMonths(M, -11) + '-01', M + '-' + dim(M))}
} : {};
const CMP = Object.fromEntries(Object.entries(PERIODS).map(([k, p]) => [k, compare(p.dates)]));
// Tháng: bình quân ngày theo nguồn, độ phủ, Pmax, hệ số phụ tải (chỉ tháng có ≥90% ngày).
const months = (() => {
  const g = new Map();
  days.forEach(d => { const k = d.date.slice(0, 7), m = g.get(k) || {m: k, days: 0, out: 0, pmax: null, pmaxDate: null, mixDays: 0, ...Object.fromEntries(SRC.map(s => [s[0], 0]))};
    m.days++; m.out += d.out; if (fin(d.pmax) && (m.pmax == null || d.pmax > m.pmax)) { m.pmax = d.pmax; m.pmaxDate = d.date; }
    if (d.mix) { m.mixDays++; SRC.forEach(([k2]) => { m[k2] += d[k2]; }); }
    g.set(k, m); });
  return [...g.values()].sort((a, b) => a.m.localeCompare(b.m)).map(m => {
    const n = dim(m.m), cover = m.days / n, avg = m.out / m.days, mixT = sum(SRC.map(s => m[s[0]]));
    return {...m, n, cover, full: m.days === n && m.m <= M, avg, lf: cover >= 0.9 && m.pmax ? avg * 1000 / (m.pmax * 24) * 100 : null,
            avgSrc: Object.fromEntries(SRC.map(([k]) => [k, m.mixDays ? m[k] / m.mixDays : null])), share: Object.fromEntries(SRC.map(([k]) => [k, mixT ? m[k] / mixT * 100 : null]))};
  });
})();
const monthBy = new Map(months.map(m => [m.m, m]));
const monthCmp = new Map(months.map(m => [m.m, compare(monthDates(m.m))]));
const pmaxYoY = m => { const a = monthBy.get(m), b = monthBy.get(back(m + '-01').slice(0, 7)); return a && b && a.cover >= 0.9 && b.cover >= 0.9 && a.pmax && b.pmax ? (a.pmax / b.pmax - 1) * 100 : null; };
// Pmax từ đầu năm so cùng khoảng năm trước, và đỉnh cả năm trước.
const pmaxYtd = (() => {
  if (!lastDay) return null;
  const y = lastDay.slice(0, 4), cur = days.filter(d => d.date.startsWith(y) && fin(d.pmax)), prev = days.filter(d => d.date.startsWith(+y - 1) && fin(d.pmax));
  const top = a => a.reduce((b, d) => !b || d.pmax > b.pmax ? d : b, null);
  const c = top(cur), p = top(prev.filter(d => d.date.slice(5) <= lastDay.slice(5))), pf = top(prev);
  return c && {cur: c, prevSame: p, prevFull: pf, yoy: p ? (c.pmax / p.pmax - 1) * 100 : null};
})();
const ytdOut = CMP.ytd;
// Xu hướng: 3 tháng gần nhất so 3 tháng liền trước (đều là tăng trưởng cùng kỳ trên ngày đối chiếu).
const accel = M ? (() => { const a = compare(datesOf(addMonths(M, -2) + '-01', M + '-' + dim(M))), b = compare(datesOf(addMonths(M, -5) + '-01', addMonths(M, -3) + '-' + dim(addMonths(M, -3)))); return a.ok && b.ok ? {now: a.yoy, before: b.yoy} : null; })() : null;
// ENSO
const oni = rec('enso_oni').filter(r => fin(r.oni)), oniLast = oni.at(-1), oni3 = oni.at(-4), oni6 = oni.at(-7);
const ensoState = v => v == null ? '—' : v >= 1.5 ? 'El Niño mạnh' : v >= 0.5 ? 'El Niño' : v <= -1.5 ? 'La Niña mạnh' : v <= -0.5 ? 'La Niña' : 'Trung tính';
const nino = rec('nino34_weekly').filter(r => fin(r.ssta)), ninoLast = nino.at(-1), nino4 = nino.at(-5);
// Hồ chứa: lệch so TB 5 năm cùng tháng (cùng điều kiện ≥80% ngày, nền ≥3 năm như heatmap) và so cùng kỳ đúng ngày (HYDRO_RESERVOIRS.yoy).
const H = window.HYDRO_RESERVOIRS;
const reservoir5y = (() => {
  if (!H?.monthly?.length) return null;
  const by = new Map(); H.monthly.forEach(r => { if (!by.has(r.reservoir)) by.set(r.reservoir, {region: r.region, m: new Map()}); by.get(r.reservoir).m.set(r.month, r); });
  const ok = r => r && r.inflow != null && r.days / r.expected >= .8 && r.inflow_n / r.expected >= .8;
  const dev = (res, mo) => { const c = res.m.get(mo); if (!ok(c)) return null; const y = +mo.slice(0, 4), mm = mo.slice(5), b = [];
    for (let k = y - 5; k < y; k++) { const x = res.m.get(k + '-' + mm); if (ok(x)) b.push(x.inflow); } const a = mean(b); return b.length >= 3 && a > 0 ? (c.inflow / a - 1) * 100 : null; };
  const all = [...new Set(H.monthly.map(r => r.month))].sort().reverse();
  for (const mo of all) {
    const rows = [...by].map(([name, res]) => ({name, region: res.region, dev: dev(res, mo)})).filter(r => r.dev != null);
    if (rows.length >= 10) {
      const regions = [...new Set(rows.map(r => r.region))].map(reg => ({reg, n: rows.filter(r => r.region === reg).length, med: median(rows.filter(r => r.region === reg).map(r => r.dev))})).filter(r => r.n >= 2).sort((a, b) => a.med - b.med);
      return {month: mo, n: rows.length, total: by.size, below: rows.filter(r => r.dev < 0).length, med: median(rows.map(r => r.dev)), worst: regions[0], best: regions.at(-1)};
    }
  }
  return null;
})();
const resYoY = (() => { const Y = H?.yoy; if (!Y?.rows) return null; const rs = Y.rows.filter(r => r.month === Y.month && r.yoy != null);
  const a = rs.map(r => r.from).sort()[0], b = rs.map(r => r.to).sort().at(-1); return rs.length ? {med: median(rs.map(r => r.yoy)), low: rs.filter(r => r.yoy < 0).length, n: rs.length, span: a && b ? `${+a.slice(8)}–${+b.slice(8)}/${+b.slice(5, 7)}/${b.slice(0, 4)}` : ''} : null; })();
// Giá thị trường điện (PGV) và nhiên liệu
const fmp = (glob('fmpRows') || []).filter(r => fin(r.fmp)), fmpLast = fmp.at(-1);
const fmpPrev = fmpLast && fmp.at(-2), fmpLy = fmpLast && fmp.find(r => r.period === back(fmpLast.period + '-01').slice(0, 7));
const fmpYtd = fmpLast ? (() => { const y = fmpLast.year, cur = fmp.filter(r => r.year === y), prev = cur.map(r => fmp.find(x => x.period === (y - 1) + r.period.slice(4))).filter(Boolean); return prev.length === cur.length ? {cur: mean(cur.map(r => r.fmp)), prev: mean(prev.map(r => r.fmp)), n: cur.length} : null; })() : null;
const chg = (k, n) => { const r = rec(k).filter(x => fin(x.value)); return r.length > n ? {now: r.at(-1).value, date: r.at(-1).date, pct: (r.at(-1).value / r.at(-1 - n).value - 1) * 100} : null; };
const coal3 = chg('coal_newcastle', 63), jkm3 = chg('lng_jkm', 63), hh3 = chg('henry_hub', 63);
// Hằng số trong script trang (có nguồn ghi ở card tương ứng)
const capItems = glob('capItems'), pipelineStages = glob('pipelineStages'), pipelineShare = glob('pipelineShare');
const shortfallYears = glob('shortfallYears'), shortfallMw = glob('shortfallMw'), outVals = glob('outVals'), outLabels = glob('outLabels');
const tariffDates = glob('tariffDates'), tariffVals = glob('tariffVals'), lossLabels = glob('lossLabels'), lossVals = glob('lossVals');

/* ===================== 1b. Số bổ sung (12/11/2026): mức kéo dài, nước về từng hồ, kinh tế đơn vị, facts cho bộ quy tắc ===================== */
const PI = window.PowerInsights || null;
const FUEL = window.POWER_FUEL_PARAMS || {};
const fxM = typeof window.POWER_FX_MONTHLY === 'function' ? window.POWER_FX_MONTHLY() : new Map();
// Số tháng liên tiếp gần nhất (tối đa 3, tính từ tháng base) có tăng trưởng cùng dấu; dừng ở tháng thiếu số.
const sameSign3 = (fn, base = M) => { if (!base) return null; let n = 0, sign = 0; for (let k = 0; k < 3; k++) { const v = fn(addMonths(base, -k)); if (!fin(v) || v === 0) break; const s = Math.sign(v); if (k === 0) sign = s; if (s !== sign) break; n++; } return n; };
const yoyOf = (m, key) => { const c = monthCmp.get(m); return c?.ok ? (key ? c.get(key)?.yoy : c.yoy) : null; };
const fmpYoYOf = m => { const a = fmp.find(r => r.period === m), b = fmp.find(r => r.period === back(m + '-01').slice(0, 7)); return a && b ? (a.fmp / b.fmp - 1) * 100 : null; };
// So cùng kỳ theo quý (cùng ngày đối chiếu) để đặt cạnh BCTC quý của doanh nghiệp.
// Nước về từng hồ: lệch so TB 5 năm của tháng hợp lệ gần nhất và so cùng kỳ đúng ngày (HYDRO_RESERVOIRS.yoy).
const resWater = (() => {
  const out = new Map(); if (!H?.monthly?.length) return out;
  const by = new Map(); H.monthly.forEach(r => { if (!by.has(r.reservoir)) by.set(r.reservoir, new Map()); by.get(r.reservoir).set(r.month, r); });
  const ok = r => r && r.inflow != null && r.days / r.expected >= .8 && r.inflow_n / r.expected >= .8;
  by.forEach((m, name) => {
    const months2 = [...m.keys()].sort().reverse();
    for (const mo of months2) { const c = m.get(mo); if (!ok(c)) continue; const y = +mo.slice(0, 4), mm = mo.slice(5), b = [];
      for (let k = y - 5; k < y; k++) { const x = m.get(k + '-' + mm); if (ok(x)) b.push(x.inflow); }
      const a = mean(b); if (b.length >= 3 && a > 0) { out.set(name, {dev5: (c.inflow / a - 1) * 100, month: mo}); break; } }
  });
  (H.yoy?.rows || []).filter(r => r.month === H.yoy.month).forEach(r => { const o = out.get(r.reservoir) || {}; out.set(r.reservoir, {...o, yoy: r.yoy, from: r.from, to: r.to}); });
  return out;
})();
// Kinh tế đơn vị: tháng gần nhất có đủ FMP, giá than/LNG World Bank và tỷ giá cùng tháng (đồng kỳ).
const unitM = (() => { const wb = new Map(rec('wb_energy_monthly').map(r => [r.date.slice(0, 7), r]));
  for (const r of [...fmp].reverse()) { const w = wb.get(r.period), x = fxM.get(r.period); if (w && x && fin(w.coal_au) && fin(w.lng_japan)) return {period: r.period, fmp: r.fmp, coalUsd: w.coal_au, lngUsd: w.lng_japan, fx: x.v, fxSrc: x.src}; }
  return null; })();
// Gọi lúc build (sau khi G, thermal ở mục 4 đã khai báo).
const makeFacts = () => ({
  today: new Date().toISOString().slice(0, 10), mLabel: M ? ml(M) : '—', fmpLabel: fmpLast ? ml(fmpLast.period) : '—', fuelParams: FUEL,
  dates: {daily: lastDay, month: M, fmp: fmpLast?.period, fuel: coal3?.date, oni: oniLast?.date, reservoir: H?.last_observation},
  demand: {yoy: CMP.m?.ok ? CMP.m.yoy : null, ytd: CMP.ytd?.ok ? CMP.ytd.yoy : null, energyYtd: CMP.ytd?.ok ? CMP.ytd.yoy : null, accelNow: accel?.now, accelBefore: accel?.before,
    sameSign3: sameSign3(m => yoyOf(m)), pmax: pmaxYtd?.cur.pmax, pmaxDate: pmaxYtd ? dm(pmaxYtd.cur.date) : null, pmaxYoY: pmaxYtd?.yoy},
  hydro: {yoy: G('hydro')?.yoy, ytd: G('hydro', 'ytd')?.yoy, sameSign3: sameSign3(m => yoyOf(m, 'hydro')), waterYoY: resYoY?.med, waterSpan: resYoY?.span, water5y: reservoir5y?.med,
    water5yMonth: reservoir5y?.month, oni: oniLast?.oni, oniSeason: oniLast ? oniLast.season + ' ' + oniLast.year : ''},
  dispatch: (() => { const t = thermal('ytd'), h = G('hydro', 'ytd'); return {thermalDpp: t ? t.coal.dpp + t.gas.dpp : null, hydroDpp: h?.dpp, thermalSameSign3: sameSign3(m => { const c = monthCmp.get(m); if (!c?.ok) return null; const a = c.get('coal'), b = c.get('gas'); return (a.cur + b.cur) / (a.prev + b.prev) * 100 - 100; }),
    coalYoY: G('coal')?.yoy, gasYoY: G('gas')?.yoy, reYoY: G('re')?.yoy}; })(),
  price: {fmp: fmpLast?.fmp, fmpYoY: fmpLast && fmpLy ? (fmpLast.fmp / fmpLy.fmp - 1) * 100 : null, fmpMoM: fmpLast && fmpPrev ? (fmpLast.fmp / fmpPrev.fmp - 1) * 100 : null,
    fmpSameSign3: fmpLast ? sameSign3(fmpYoYOf, fmpLast.period) : null, coal3: coal3?.pct, jkm3: jkm3?.pct, hh3: hh3?.pct}
});

/* ===================== 2. Khung giao diện ===================== */
const LV = {A: ['Quan sát', 'Tính trực tiếp từ dữ liệu'], B: ['Diễn giải', 'Diễn giải có bằng chứng hỗ trợ, chưa phải sự thật đã xác minh'], C: ['Hàm ý có điều kiện', 'Chỉ đúng khi các điều kiện nêu kèm thỏa']};
const tag = l => `<span class="pp-lv pp-lv-${l}" title="${esc(LV[l][1])}">${l} · ${LV[l][0]}</span>`;
const lines = items => items.filter(Boolean).map(([l, t]) => `<p class="pp-line">${tag(l)} ${t}</p>`).join('');
const gap = text => { const g = el('div', 'data-gap pp-gap'); g.hidden = true; g.dataset.gap = String(text).replace(/<[^>]+>/g, ''); return g; };
function kpi(o) {
  const k = el('div', 'kpi pp-kpi');
  k.innerHTML = `<div class="label l">${esc(o.label)}</div><div class="value v">${o.value ?? '—'}${o.unit ? `<small> ${esc(o.unit)}</small>` : ''}</div>` +
    (o.delta ? `<div class="delta ${o.cls || ''}">${o.delta}</div>` : '') + `<div class="sub s">${o.sub || ''}</div>`;
  return k;
}
const kpiCls = (v, th = 0) => v == null ? '' : v > th ? 'd-good' : v < -th ? 'd-bad' : 'd-warn';
// Card chart mới: cùng khung với card có sẵn (tiêu đề "chỉ tiêu (đơn vị)", nguồn ở dòng nguồn, bảng thu gọn).
function newCard(id, title, sub, source, opts = {}) {
  const c = el('div', 'card pp-card');
  Object.assign(c.dataset, {blockId: id, updateKind: opts.kind || 'public', cadence: opts.cadence || 'daily', refreshStatus: 'snapshot'});
  c.innerHTML = `<div class="chart-title">${esc(title)}</div>${sub ? `<div class="chart-sub">${sub}</div>` : ''}${opts.controls ? `<div class="pp-ctl" role="group">${opts.controls}</div>` : ''}<div class="pp-host" id="${id}-host"></div>` +
    (source ? `<div class="source-note">${source}</div>` : '') + (opts.table ? `<details class="dtable"><summary>Xem bảng dữ liệu</summary><div class="tablewrap"><table id="${id}-tbl"></table></div></details>` : '');
  return c;
}
function mount(host, model) {
  if (!host) return;
  if (!window.ChartTypes) { host.replaceChildren(gap('không tải được thư viện chart.')); return; }
  ChartTypes.mount(host, model, () => { host.innerHTML = ChartTypes.render(model, model.native || 'line'); });
}
const fillTable = (t, head, rows) => { if (t) t.innerHTML = `<thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`; };
// Một panel = câu hỏi → nhận định chính → bằng chứng (chart chính + tối đa 2 chart phụ) → diễn giải → dữ liệu & phương pháp.
function panel(o) {
  const p = el('section', 'pp-panel'); p.id = 'pp-' + o.id;
  p.innerHTML = `<header class="pp-ph"><span class="pp-num">${esc(o.num)}</span><div><h3>${esc(o.q)}</h3><div class="pp-find">${o.finding || ''}</div></div></header>`;
  if (o.main) { const w = el('div', 'pp-main'); [].concat(o.main).filter(Boolean).forEach(n => w.append(n)); p.append(w); }
  const sup = [].concat(o.support || []).filter(Boolean);
  if (sup.length) { const g = el('div', 'grid two g2 pp-sup'); sup.forEach(n => g.append(n)); p.append(g); }
  [].concat(o.body || []).filter(Boolean).forEach(n => p.append(n));
  if (o.drill?.nodes?.filter(Boolean).length) { const d = el('details', 'research-fold pp-drill'); d.append(el('summary', '', esc(o.drill.label))); const g = el('div', 'pp-drill-body'); o.drill.nodes.filter(Boolean).forEach(n => g.append(n)); d.append(g); d.addEventListener('toggle', () => d.open && refit(d)); p.append(d); }
  if (o.interp) {
    const d = el('details', 'pp-interp'); d.open = !!o.interpOpen;
    d.innerHTML = `<summary>Diễn giải · cơ chế · điều cần theo dõi</summary><dl>${[['Điều gì đang thay đổi', o.interp.what], ['Cơ chế kinh tế / vận hành', o.interp.mech], ['Nhóm phơi nhiễm', o.interp.who], ['Kết luận không còn đúng khi', o.interp.falsify], ['Theo dõi tiếp', o.interp.watch]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    p.append(d);
  }
  if (o.method) { const d = el('details', 'pp-method'); d.innerHTML = `<summary>Dữ liệu & phương pháp</summary><div>${o.method}</div>`; p.append(d); }
  return p;
}

/* ===================== 3. Chart mới ===================== */
const renders = {};   // dựng khi sub-tab mở lần đầu (để chart đo đúng chiều rộng)
// 3.1 Cơ cấu nguồn: bình quân ngày (triệu kWh/ngày) hoặc tỷ trọng %, miền chồng theo tháng.
function mixCard() {
  const c = newCard('dien-pp-mix', 'Cơ cấu sản lượng theo nguồn, theo tháng', 'triệu kWh/ngày hoặc %', `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}; cộng các bản tin có đủ thành phần, không ước tính ngày thiếu.`,
    {controls: '<button type="button" data-mode="abs" aria-pressed="true">Bình quân ngày</button><button type="button" data-mode="pct" aria-pressed="false">Tỷ trọng %</button>', table: true});
  const host = c.querySelector('.pp-host'), ms2 = months.filter(m => m.mixDays && m.m >= '2023-06');
  let mode = 'abs';
  const cats = ms2.map(m => ms(m.m) + (m.mixDays < m.n ? '*' : ''));
  const draw = () => mount(host, {key: 'dien-pp-mix-' + mode, categories: cats, unit: mode === 'abs' ? 'triệu kWh/ngày' : '%', digits: mode === 'abs' ? 1 : 1, stackable: true, native: 'area', time: true,
    series: SRC.map(([k, name, color]) => ({name, color, kind: 'line', values: ms2.map(m => mode === 'abs' ? m.avgSrc[k] : m.share[k])})), aria: 'Cơ cấu sản lượng điện theo nguồn theo tháng'});
  c.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; c.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); }));
  // Tooltip: thêm tỷ trọng và YoY (cùng ngày) của nguồn trong tháng đang trỏ.
  host.addEventListener('ct:render', () => {
    const ch = window.Chart?.getChart?.(host.querySelector('canvas')); if (!ch) return;
    // Thư viện chung chỉ cộng dồn dạng cột; dạng "Miền" ở chart này cộng dồn (các nguồn cộng được với nhau).
    // Gán nhóm cộng dồn tường minh: chỉ bật y.stacked sau khi chart đã dựng thì Chart.js giữ giá trị cũ, các lớp bị đảo thứ tự.
    if (host.dataset.ctType === 'area') { ch.options.scales.y.stacked = true; ch.data.datasets.forEach(d => { if (d.type === 'line') { d.stack = 'mix'; d.fill = 'stack'; } }); }
    const cb = ch.options.plugins.tooltip.callbacks;
    cb.afterLabel = x => { const m = ms2[cats.indexOf(String(x.label))]; if (!m) return ''; const s = SRC.find(z => z[1] === x.dataset.label); if (!s) return '';
      const y = monthCmp.get(m.m)?.get(s[0]); return `  tỷ trọng ${nf(m.share[s[0]], 1)}% · YoY ${y && monthCmp.get(m.m).ok ? pc(y.yoy) : '—'}`; };
    ch.update('none');
  });
  renders.dispatch.push(draw);
  fillTable(c.querySelector('table'), ['Tháng', ...SRC.map(s => s[1] + ' (triệu kWh/ngày)'), ...SRC.map(s => s[1] + ' %'), 'Ngày đủ nguồn'],
    ms2.slice().reverse().map(m => [ms(m.m), ...SRC.map(([k]) => nf(m.avgSrc[k], 1)), ...SRC.map(([k]) => nf(m.share[k], 1)), `${m.mixDays}/${m.n}`]));
  return c;
}
// 3.2 Đóng góp vào thay đổi sản lượng hệ thống (ΔGWh theo nguồn, cùng ngày đối chiếu), có dòng chênh lệch.
function contribCard() {
  const keys = Object.keys(PERIODS);
  const c = newCard('dien-pp-contrib', 'Đóng góp vào thay đổi sản lượng hệ thống, so cùng kỳ', 'triệu kWh (= GWh)', `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}. Δ tổng = Σ Δ từng nguồn + chênh lệch; chênh lệch hiển thị riêng, không điều chỉnh cho khớp.`,
    {controls: keys.map((k, i) => `<button type="button" data-p="${k}" aria-pressed="${i === 2}">${PERIODS[k].label}</button>`).join(''), table: true});
  const host = c.querySelector('.pp-host');
  const draw = k => {
    const r = CMP[k]; if (!r?.n) { host.replaceChildren(gap('chưa đủ ngày đối chiếu.')); return; }
    const items = [...r.rows].sort((a, b) => b.delta - a.delta), maxAbs = Math.max(...items.map(x => Math.abs(x.delta)), Math.abs(r.delta), 1);
    const bar = (name, v, color, extra, cls = '') => `<div class="pp-div-row ${cls}"><span class="pp-div-l">${name}</span><span class="pp-div-t"><i style="${v >= 0 ? 'left:50%' : `right:50%`};width:${Math.abs(v) / maxAbs * 50}%;background:${color}"></i></span><b class="${v >= 0 ? 'up' : 'dn'}">${sg(v, 0)}</b><em>${extra}</em></div>`;
    host.innerHTML = `<div class="pp-div-head"><span>${esc(PERIODS[k].name)} · ${r.n}/${r.total} ngày đối chiếu${r.ok ? '' : ' (dưới 80%, đọc thận trọng)'}</span><span>đóng góp vào tăng trưởng · YoY nguồn</span></div>` +
      items.map(x => bar(x.name, x.delta, x.color, `${pp(x.contrib)} · ${pc(x.yoy)}`)).join('') +
      bar('Tổng hệ thống', r.delta, '#1D2678', `${pc(r.yoy)}`, 'pp-div-total') + (Math.abs(r.residual) >= 0.5 ? bar('Chênh lệch phân loại', r.residual, '#b8443a', 'không phân bổ', 'pp-div-res') : `<div class="pp-div-note">Chênh lệch giữa tổng và Σ nguồn: ${nf(r.residual, 1)} triệu kWh.</div>`);
    c.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === k)));
    fillTable(c.querySelector('table'), ['Nguồn', 'Kỳ này (triệu kWh)', 'Cùng kỳ', 'Δ', 'YoY', 'Đóng góp (đ.p.)', 'Tỷ trọng kỳ này', 'Δ tỷ trọng'],
      [...r.rows.map(x => [x.name, nf(x.cur, 0), nf(x.prev, 0), sg(x.delta, 0), pc(x.yoy), pp(x.contrib), nf(x.shareCur) + '%', pp(x.dpp)]), ['<b>Tổng</b>', nf(r.curT, 0), nf(r.prevT, 0), sg(r.delta, 0), pc(r.yoy), pp(r.yoy), '100%', '']]);
  };
  c.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => draw(b.dataset.p)));
  renders.dispatch.push(() => draw('ytd'));
  return c;
}
// 3.3 Thay thế nguồn: Δ cùng kỳ theo tháng của từng nguồn (cột chồng âm/dương) và đường tổng.
function substCard() {
  const c = newCard('dien-pp-subst', 'Thay đổi sản lượng so cùng kỳ theo nguồn, từng tháng', 'triệu kWh · cùng ngày đối chiếu · cột âm = nguồn giảm, đường = tổng hệ thống', `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}. Tương quan giữa các cột không chứng minh quan hệ nhân quả.`, {table: true});
  const host = c.querySelector('.pp-host'), list = months.filter(m => m.m <= M && monthCmp.get(m.m)?.ok).slice(-24);
  const model = {key: 'dien-pp-subst', categories: list.map(m => ms(m.m)), unit: 'triệu kWh', digits: 0, stackable: true, native: 'stack', time: true,
    series: [...SRC.filter(s => s[0] !== 'other').map(([k, name, color]) => ({name, color, kind: 'bar', values: list.map(m => monthCmp.get(m.m).get(k).delta)})),
             {name: 'Tổng hệ thống', color: '#1D2678', kind: 'line', values: list.map(m => monthCmp.get(m.m).delta)}], aria: 'Thay đổi sản lượng so cùng kỳ theo nguồn'};
  renders.dispatch.push(() => mount(host, model));
  fillTable(c.querySelector('table'), ['Tháng', ...SRC.map(s => 'Δ ' + s[1]), 'Δ tổng', 'Ngày đối chiếu'], list.slice().reverse().map(m => { const r = monthCmp.get(m.m); return [ms(m.m), ...SRC.map(([k]) => sg(r.get(k).delta, 0)), sg(r.delta, 0), `${r.n}/${r.total}`]; }));
  return c;
}
// 1.2 Pmax so điện năng: tăng trưởng cùng kỳ và hệ số phụ tải.
function peakCard() {
  const c = newCard('dien-pp-peak', 'Tăng trưởng Pmax so với điện năng, so cùng kỳ (%)', 'Pmax tháng (MW, tháng ≥90% ngày) và điện năng (cùng ngày đối chiếu) · % so cùng tháng năm trước', `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}. Pmax là đỉnh trong các bản tin có trong tháng; tháng thiếu bản tin có thể bỏ sót đỉnh thật.`, {table: true});
  const list = months.filter(m => m.m <= M && m.m >= '2024-06').slice(-24);
  const model = {key: 'dien-pp-peak', categories: list.map(m => ms(m.m)), unit: '%', digits: 1, zeroBase: false, time: true,
    series: [{name: 'Pmax', color: '#861C52', kind: 'line', values: list.map(m => pmaxYoY(m.m))}, {name: 'Điện năng', color: '#2938A8', kind: 'line', values: list.map(m => monthCmp.get(m.m)?.ok ? monthCmp.get(m.m).yoy : null)}], aria: 'Tăng trưởng Pmax và điện năng so cùng kỳ'};
  renders.demand.push(() => mount(c.querySelector('.pp-host'), model));
  fillTable(c.querySelector('table'), ['Tháng', 'Pmax (MW)', 'Pmax YoY', 'Điện năng YoY', 'Ngày có bản tin'], list.slice().reverse().map(m => [ms(m.m), nf(m.pmax, 0), pc(pmaxYoY(m.m)), pc(monthCmp.get(m.m)?.ok ? monthCmp.get(m.m).yoy : null), `${m.days}/${m.n}`]));
  return c;
}
function lfCard() {
  const c = newCard('dien-pp-lf', 'Hệ số phụ tải tháng (%)', 'điện năng bình quân ngày ÷ (Pmax tháng × 24 giờ) · chỉ tháng có ≥90% ngày bản tin', `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}; tự tính. Hệ số giảm nghĩa là đỉnh tăng nhanh hơn điện năng bình quân.`, {table: true});
  const list = months.filter(m => m.m <= M).slice(-36);
  const model = {key: 'dien-pp-lf', categories: list.map(m => ms(m.m)), unit: '%', digits: 1, zeroBase: false, time: true, series: [{name: 'Hệ số phụ tải', color: '#2938A8', kind: 'line', values: list.map(m => m.lf)}], aria: 'Hệ số phụ tải tháng'};
  renders.demand.push(() => mount(c.querySelector('.pp-host'), model));
  fillTable(c.querySelector('table'), ['Tháng', 'Bình quân ngày (triệu kWh)', 'Pmax (MW)', 'Hệ số phụ tải', 'Ngày có bản tin'], list.slice().reverse().map(m => [ms(m.m), nf(m.avg, 1), nf(m.pmax, 0), m.lf == null ? '—' : nf(m.lf, 1) + '%', `${m.days}/${m.n}`]));
  return c;
}
// 4.2 Benchmark nhiên liệu: một widget, chọn tần suất; base 100 để so xu hướng, giá gốc tách theo đơn vị.
function fuelCard() {
  const wb = rec('wb_energy_monthly');
  const FEEDS = {
    month: [['Than Úc (World Bank)', 'coal', '#3d4653', wb.map(r => [r.date.slice(0, 7), r.coal_au])], ['LNG Nhật (World Bank)', 'gas', '#c98a00', wb.map(r => [r.date.slice(0, 7), r.lng_japan])], ['Henry Hub (World Bank)', 'gas', '#861C52', wb.map(r => [r.date.slice(0, 7), r.gas_us])]],
    day: [['Than Newcastle (ICE)', 'coal', '#3d4653', rec('coal_newcastle').map(r => [r.date, r.value])], ['LNG JKM (ICE)', 'gas', '#c98a00', rec('lng_jkm').map(r => [r.date, r.value])], ['Henry Hub', 'gas', '#861C52', rec('henry_hub').map(r => [r.date, r.value])]]
  };
  const c = newCard('dien-pp-fuel', 'Giá nhiên liệu tham chiếu: xu hướng so sánh', 'base 100 = kỳ đầu của khung xem, hoặc giá gốc theo từng đơn vị (USD/tấn và USD/MMBtu không chung trục)',
    `Nguồn: ${link('https://www.worldbank.org/en/research/commodity-markets', 'World Bank Pink Sheet')} (tháng) · ICE futures, EIA (ngày) qua job dữ liệu của trang. Benchmark quốc tế, không phải giá nhiên liệu đầu vào thực tế của từng nhà máy.`,
    {controls: '<span>Tần suất</span><button type="button" data-f="month" aria-pressed="true">Tháng</button><button type="button" data-f="day" aria-pressed="false">Ngày</button><span>Đơn vị</span><button type="button" data-u="base" aria-pressed="true">Base 100</button><button type="button" data-u="coal" aria-pressed="false">USD/tấn (than)</button><button type="button" data-u="gas" aria-pressed="false">USD/MMBtu (khí)</button>', table: true});
  const host = c.querySelector('.pp-host'); let f = 'month', u = 'base';
  const draw = () => {
    const feeds = FEEDS[f].filter(x => u === 'base' || x[1] === u).map(([name, kind, color, pts]) => [name, color, new Map(pts.filter(p => fin(p[1])))]);
    let cats = [...new Set(feeds.flatMap(x => [...x[2].keys()]))].sort();
    cats = f === 'month' ? cats.slice(-36) : cats.filter(d => d >= (() => { const d = new Date(cats.at(-1) + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() - 1); return d.toISOString().slice(0, 10); })());
    const series = feeds.map(([name, color, map]) => { const vals = cats.map(k => map.get(k) ?? null), b = vals.find(fin); return {name, color, kind: 'line', values: u === 'base' ? vals.map(v => fin(v) && b ? v / b * 100 : null) : vals}; });
    mount(host, {key: `dien-pp-fuel-${f}-${u}`, categories: cats, tickLabels: cats.map(k => f === 'month' ? ms(k) : k.slice(8, 10) + '/' + k.slice(5, 7) + '/' + k.slice(2, 4)), unit: u === 'base' ? 'chỉ số' : u === 'coal' ? 'USD/tấn' : 'USD/MMBtu', digits: u === 'base' ? 0 : 1, zeroBase: false, time: true, series, aria: 'Giá nhiên liệu tham chiếu'});
    c.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
    c.querySelectorAll('[data-u]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.u === u)));
    fillTable(c.querySelector('table'), ['Kỳ', ...series.map(s => s.name)], cats.slice().reverse().slice(0, f === 'month' ? 36 : 60).map((k, i) => [k, ...series.map(s => nf(s.values[cats.length - 1 - i], 1))]));
  };
  c.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { f = b.dataset.f; draw(); }));
  c.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => { u = b.dataset.u; draw(); }));
  renders.economics.push(draw);
  return c;
}
// Thủy điện › Đầu ra: sản lượng thủy điện và FMP, % so cùng kỳ theo tháng (thay bảng nhỏ cũ, 25/11/2026). Không suy ra lợi nhuận.
function hydroEconCard() {
  const fm = new Map(fmp.map(r => [r.period, r.fmp])), fy = m => { const a = fm.get(m), b = fm.get(back(m + '-01').slice(0, 7)); return fin(a) && fin(b) ? (a / b - 1) * 100 : null; };
  const list = months.filter(m => m.m <= M && monthCmp.get(m.m)?.ok).slice(-24);
  const c = newCard('dien-pp-hydro-econ', 'Thủy điện: sản lượng và giá thị trường điện, so cùng kỳ (%)', '% so cùng tháng năm trước · sản lượng thủy điện (cùng ngày đối chiếu) · FMP bình quân tháng',
    `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')} · FMP theo bản tin IR PGV. Doanh thu thực nhận phụ thuộc Qc và giá hợp đồng từng nhà máy.`, {kind: 'public', cadence: 'monthly', table: true});
  const hy = m => monthCmp.get(m)?.get('hydro')?.yoy ?? null;
  const model = {key: 'dien-pp-hydro-econ', categories: list.map(m => ms(m.m)), unit: '%', digits: 1, zeroBase: false, time: true,
    series: [{name: 'Sản lượng thủy điện', color: '#2938A8', kind: 'line', values: list.map(m => hy(m.m))}, {name: 'FMP', color: '#c98a00', kind: 'line', values: list.map(m => fy(m.m))}], aria: 'Sản lượng thủy điện và FMP so cùng kỳ'};
  renders.hydro.push(() => mount(c.querySelector('.pp-host'), model));
  fillTable(c.querySelector('table'), ['Tháng', 'Sản lượng thủy điện so cùng kỳ', 'FMP so cùng kỳ'], list.slice().reverse().map(m => [ms(m.m), pc(hy(m.m)), pc(fy(m.m))]));
  return c;
}
// Nhiệt điện › Đầu ra: FMP so với chi phí nhiên liệu ước tính cùng tháng (đ/kWh). Chi phí = giá tham chiếu World Bank × suất hao nhiệt × tỷ giá; không phải chi phí thực tế từng nhà máy.
function spreadCard(kind) {
  const PI = window.PowerInsights, coal = kind === 'coal', wb = new Map(rec('wb_energy_monthly').map(r => [r.date.slice(0, 7), r]));
  const costOf = (w, x) => !w || !x || !PI ? null : coal ? (fin(w.coal_au) ? PI.coalCost(w.coal_au, x.v, FUEL.HR_COAL, FUEL.HHV_NC) : null) : (fin(w.lng_japan) ? PI.gasCost(w.lng_japan, FUEL.FEE_USD, FUEL.HR_GAS, x.v) : null);
  const rows = fmp.map(r => ({m: r.period, fmp: r.fmp, cost: costOf(wb.get(r.period), fxM.get(r.period))})).filter(r => fin(r.fmp) && fin(r.cost)).slice(-36);
  if (rows.length < 3) return null;
  const name = coal ? 'Chi phí nhiên liệu than nhập (ước tính)' : 'Chi phí nhiên liệu LNG (ước tính)';
  const c = newCard('dien-pp-spread-' + kind, `Giá thị trường điện (FMP) so với chi phí nhiên liệu ${coal ? 'than nhập' : 'LNG'} ước tính (đ/kWh)`, 'đ/kWh · theo tháng · chi phí = giá nhiên liệu tham chiếu × suất hao nhiệt × tỷ giá cùng tháng',
    `Nguồn: FMP theo bản tin IR PGV · ${link('https://www.worldbank.org/en/research/commodity-markets', 'World Bank Pink Sheet')} (${coal ? 'than Úc' : 'LNG Nhật'}) · tỷ giá bình quân tháng. Suất hao nhiệt theo giả định của trang; chi phí ước tính, không phải chi phí thực tế của từng nhà máy.`, {kind: 'public', cadence: 'monthly', table: true});
  const model = {key: 'dien-pp-spread-' + kind, categories: rows.map(r => ms(r.m)), unit: 'đ/kWh', digits: 0, zeroBase: false, time: true,
    series: [{name: 'FMP', color: '#2938A8', kind: 'line', values: rows.map(r => r.fmp)}, {name, color: coal ? '#3d4653' : '#c98a00', kind: 'line', values: rows.map(r => r.cost)}], aria: 'FMP so với chi phí nhiên liệu ước tính'};
  renders[kind].push(() => mount(c.querySelector('.pp-host'), model));
  fillTable(c.querySelector('table'), ['Tháng', 'FMP (đ/kWh)', name + ' (đ/kWh)', 'Chênh lệch (đ/kWh)'], rows.slice().reverse().map(r => [ms(r.m), nf(r.fmp, 0), nf(r.cost, 0), sg(r.fmp - r.cost, 0)]));
  return c;
}
// Gió & mặt trời › Đầu ra: tỷ trọng trong sản lượng hệ thống theo tháng.
function reShareCard() {
  const list = months.filter(m => m.mixDays && m.m >= '2023-06' && m.m <= M && fin(m.share?.re));
  if (list.length < 3) return null;
  const c = newCard('dien-pp-re-share', 'Tỷ trọng gió & mặt trời trong sản lượng hệ thống, theo tháng (%)', '% sản lượng hệ thống · bình quân ngày theo nguồn',
    `Nguồn: ${link(EVN_URL, 'EVN · bản tin vận hành ngày')}; cộng các bản tin có đủ thành phần, không ước tính ngày thiếu.`, {table: true});
  const model = {key: 'dien-pp-re-share', categories: list.map(m => ms(m.m) + (m.mixDays < m.n ? '*' : '')), unit: '%', digits: 1, zeroBase: false, time: true,
    series: [{name: 'Gió & mặt trời', color: '#2a9fa3', kind: 'line', values: list.map(m => m.share.re)}], aria: 'Tỷ trọng gió và mặt trời theo tháng'};
  renders.re.push(() => mount(c.querySelector('.pp-host'), model));
  fillTable(c.querySelector('table'), ['Tháng', 'Tỷ trọng (%)', 'Bình quân ngày (triệu kWh)', 'Ngày đủ nguồn'], list.slice().reverse().map(m => [ms(m.m), nf(m.share.re, 1), nf(m.avgSrc?.re, 1), `${m.mixDays}/${m.n}`]));
  return c;
}

/* ===================== 3b. Khung 3 lớp và card phân tích (12/11/2026) ===================== */
// Trạng thái dữ liệu, tách khỏi mức kết luận A/B/C.
const STN = {Verified: 'Đã xác minh', Estimated: 'Ước tính', Scenario: 'Kịch bản', Insufficient: 'Thiếu dữ liệu', Stale: 'Dữ liệu cũ'};
const STT = {Verified: 'Số từ nguồn công bố hoặc tính trực tiếp từ nguồn đó', Estimated: 'Ước tính từ giả định nêu kèm (suất hao nhiệt, tỷ giá…)', Scenario: 'Kịch bản, không phải số thực tế', Insufficient: 'Chưa đủ dữ liệu để kết luận', Stale: 'Dữ liệu đã cũ so với tần suất công bố'};
const chip = s => s === 'Insufficient' || !STN[s] ? '' : `<span class="pp-st pp-st-${s}" title="${esc(STT[s])}">${STN[s]}</span>`;
const legend = () => el('details', 'pp-legend', `<summary>ⓘ Cách đọc nhãn</summary><div>${['A', 'B', 'C'].map(l => `${tag(l)} ${esc(LV[l][1])}`).join('<br>')}<br>${Object.keys(STN).map(k => `${chip(k)} ${esc(STT[k])}`).join('<br>')}<br><span class="muted">Màu trên KPI chỉ hướng tăng/giảm của chỉ tiêu, không phải tốt hay xấu cho cổ phiếu: cùng một biến (sản lượng, giá nhiên liệu, FMP) có tác động ngược nhau giữa các nhóm nguồn.</span></div>`);
// Kết luận chính của sub-tab: trả lời câu hỏi trung tâm, sinh theo quy tắc.
// Khối "Kết luận chính" bỏ 25/11/2026 theo yêu cầu người dùng: dashboard mô tả dữ liệu, không đưa kết luận.
const take = () => document.createDocumentFragment();
const metric = (label, value, sub) => `<span class="pp-m"><b>${value}</b><small>${esc(label)}${sub ? ' · ' + esc(sub) : ''}</small></span>`;
// Panel 3 lớp: (1) câu hỏi · kết luận ≤2 câu · 2–3 chỉ tiêu · ý nghĩa  (2) chart chính + tối đa 1 chart phụ  (3) chart bổ sung hiện thẳng (không thu gọn) · Nghiên cứu sâu (chữ, thu gọn).
function qpanel(o) {
  const p = el('section', 'pp-panel pp-q'); p.id = 'pp-' + o.id;
  p.innerHTML = `<header class="pp-ph"><span class="pp-num">${esc(o.num)}</span><div><h3>${esc(o.q)}</h3>` +
    // Hàng ô chỉ số nhỏ (pp-metrics) bỏ 25/11/2026 theo yêu cầu người dùng: khó nhìn; số đã có trong kết luận và chart.
    `</div></header>`;
  [].concat(o.main || []).filter(Boolean).forEach(n => { const w = el('div', 'pp-main'); w.append(n); p.append(w); });
  if (o.support) { const w = el('div', 'pp-sup1'); w.append(o.support); p.append(w); }
  [].concat(o.body || []).filter(Boolean).forEach(n => p.append(n));
  const ex = [].concat(o.explore || []).filter(Boolean);
  if (ex.length) { const g = el('div', ex.length > 1 ? 'grid two g2 pp-sup pp-more' : 'pp-sup1 pp-more'); ex.forEach(n => g.append(n)); p.append(g); }
  // Khối "Nghiên cứu sâu" (cơ chế, hàm ý, điều làm đổi nhận định) bỏ 25/11/2026: dashboard chỉ mô tả dữ liệu.
  return p;
}
const tableCard = (id, head, rows, opts = {}) => { const c = el('div', 'card pp-tcard'); if (id) c.dataset.blockId = id; c.innerHTML = `${opts.title ? `<div class="chart-title">${esc(opts.title)}</div>` : ''}${opts.sub ? `<div class="chart-sub">${opts.sub}</div>` : ''}<div class="tablewrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${opts.note ? `<p class="source-note">${opts.note}</p>` : ''}`; return c; };
const ul = items => `<ul class="pp-ul">${items.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>`;

// Đối chiếu lũy kế công bố (thẻ KPI tĩnh) với tổng bản tin ngày.
function reconcileCard(tile) {
  const lab = tile?.querySelector('.label')?.textContent || '', m = /(\d+)T\/(\d{4})/.exec(lab), val = parseFloat((tile?.querySelector('.value')?.textContent || '').replace(/\./g, '').replace(',', '.')), dl = /([\d,]+)%/.exec(tile?.querySelector('.delta')?.textContent || '');
  if (!m) return null;
  const y = m[2], end = `${y}-${String(m[1]).padStart(2, '0')}`, ds = datesOf(y + '-01-01', end + '-' + dim(end));
  const cur = ds.map(d => byDay.get(d)).filter(Boolean), sumOut = sum(cur.map(d => d.out)) / 1000, prevDs = datesOf((y - 1) + '-01-01', (y - 1) + end.slice(4) + '-' + dim((y - 1) + end.slice(4)));
  const prev = prevDs.map(d => byDay.get(d)).filter(Boolean), naive = prev.length ? (sum(cur.map(d => d.out)) / sum(prev.map(d => d.out)) - 1) * 100 : null, same = compare(ds);
  const offYoY = dl ? parseFloat(dl[1].replace(',', '.')) : null;
  return tableCard('dien-pp-demand-reconcile', ['Cách đo', 'Sản lượng (tỷ kWh)', 'Tăng trưởng', 'Số ngày', 'Ghi chú'], [
    [`EVN công bố lũy kế ${m[1]}T/${y}`, nf(val, 1), fin(offYoY) ? '+' + nf(offYoY, 1) + '%' : '—', '—', 'Số chính thức (thẻ KPI, nguồn ghi ở thẻ)'],
    ['Cộng bản tin vận hành ngày', nf(sumOut, 1), pc(naive), `${cur.length}/${ds.length}`, 'So tổng các ngày có bản tin hai năm (số ngày có thể khác nhau)'],
    ['Cộng bản tin, cùng ngày đối chiếu', nf(same.curT / 1000, 1), pc(same.yoy), `${same.n}/${same.total}`, 'Chỉ các ngày có bản tin đủ nguồn ở cả hai năm (cách tính dùng trên tab này)']
  ], {title: 'Đối chiếu số lũy kế công bố với tổng bản tin ngày', note: 'Chênh lệch đến từ ngày thiếu bản tin, số ngày ước tính trong bản tin và việc EVN hiệu chỉnh số năm trước khi công bố lũy kế; hai cách đo không thay thế nhau. KPI và nhận định tự động trên tab dùng cách thứ ba.'});
}
// 6.3 Pipeline LNG theo trạng thái và năm COD (đọc từ bảng dien-26, tab Chủ đề nóng).
const STAGE = [['op', 'Vận hành / COD xác nhận', '#1D2678'], ['build', 'Đang xây dựng', '#2938A8'], ['appr', 'Đã ký hợp đồng, chưa khởi công', '#6171C5'], ['plan', 'Quy hoạch', '#B3BDE8'], ['delay', 'Chậm / chưa chắc chắn', '#b8443a']];
const lngProjects = () => { const t = block('dien-26')?.querySelector('table'); if (!t) return [];
  return [...t.querySelectorAll('tbody tr')].map(tr => { const c = [...tr.cells].map(x => x.textContent.trim()); if (c.length < 5) return null;
    const st = c[3], s = /Đã vận hành/i.test(st) ? 'op' : /Kẹt|vướng|chưa thống nhất|không có hồ sơ|Chưa khởi công/i.test(st) ? 'delay' : /Khởi công|xây dựng/i.test(st) ? 'build' : /Ký EPC|Ký hợp đồng/i.test(st) ? 'appr' : 'plan';
    const y = (/(20\d\d)/.exec(c[4]) || [])[1] || null; return {name: c[0], mw: parseFloat(c[1].replace(/\./g, '').replace(',', '.')), owner: c[2], status: st, cod: c[4], stage: s, year: y}; }).filter(Boolean); };
function pipelineCard() {
  const ps = lngProjects(), c = newCard('dien-pp-pipeline-cod', 'Dự án điện khí LNG theo trạng thái và năm vận hành dự kiến (MW)', 'MW · phân loại theo mô tả trạng thái trong bảng nguồn, không phải xác suất hoàn thành · năm = năm đầu tiên nêu ở mốc vận hành dự kiến', `Nguồn: bảng "Điện khí LNG" ở tab ${'<a href="#mt7" data-pp-main="mt7">Chủ đề nóng</a>'} (Dân trí, VnEconomy, Báo Chính phủ…).`, {kind: 'document', cadence: 'monthly', table: true});
  if (!ps.length) { c.querySelector('.pp-host').replaceChildren(gap('không đọc được bảng dự án LNG.')); return c; }
  const years = [...new Set(ps.map(p => p.year || 'Chưa có mốc'))].sort();
  renders.supply.push(() => mount(c.querySelector('.pp-host'), {key: 'dien-pp-pipeline-cod', categories: years, unit: 'MW', digits: 0, stackable: true, native: 'stack', time: false,
    series: STAGE.map(([k, name, color]) => ({name, color, kind: 'bar', values: years.map(y => { const v = sum(ps.filter(p => (p.year || 'Chưa có mốc') === y && p.stage === k).map(p => p.mw)); return v || null; })})).filter(s => s.values.some(fin)), aria: 'Dự án LNG theo năm COD và trạng thái'}));
  fillTable(c.querySelector('table'), ['Dự án', 'MW', 'Chủ đầu tư', 'Trạng thái (nguồn)', 'Phân loại', 'Vận hành dự kiến'], ps.map(p => [esc(p.name), nf(p.mw, 0), esc(p.owner), esc(p.status), STAGE.find(s => s[0] === p.stage)[1], esc(p.cod)]));
  return c;
}

/* ===================== 4. Nhận định theo quy tắc ===================== */
const G = (k, p = 'm') => CMP[p]?.ok ? CMP[p].get(k) : null;
const thermal = p => { const r = CMP[p]; if (!r?.ok) return null; const a = r.get('coal'), b = r.get('gas'); return {yoy: (a.cur + b.cur) / (a.prev + b.prev) * 100 - 100, delta: a.delta + b.delta, coal: a, gas: b}; };
const topContrib = p => CMP[p]?.ok ? [...CMP[p].rows].sort((a, b) => b.delta - a.delta) : [];
const DEMAND = (() => {
  const m = CMP.m, y = CMP.ytd, out = [];
  if (m?.ok) out.push(['A', `Sản lượng hệ thống ${ml(M)} <b>${pc(m.yoy)}</b> so cùng kỳ (${m.n}/${m.total} ngày đối chiếu); từ đầu năm <b>${pc(y?.yoy)}</b>.`]);
  if (accel) { const d = accel.now - accel.before; out.push(['A', `3 tháng gần nhất ${pc(accel.now)} so với ${pc(accel.before)} của 3 tháng liền trước → tăng trưởng <b>${Math.abs(d) < 1 ? 'giữ nhịp' : d > 0 ? 'tăng tốc' : 'giảm tốc'}</b> (${pp(d)}).`]); }
  if (pmaxYtd?.yoy != null && y?.ok) {
    const d = pmaxYtd.yoy - y.yoy;
    out.push(['A', `Pmax từ đầu năm ${nf(pmaxYtd.cur.pmax, 0)} MW (${dm(pmaxYtd.cur.date)}), ${pc(pmaxYtd.yoy)} so đỉnh cùng khoảng năm trước; điện năng ${pc(y.yoy)}.`]);
    out.push(['B', Math.abs(d) < 1 ? 'Đỉnh và điện năng tăng gần cùng tốc độ: chưa thấy áp lực công suất giờ cao điểm tách khỏi áp lực điện năng.' : d > 0 ? 'Đỉnh tăng nhanh hơn điện năng: hệ số phụ tải đi xuống, áp lực dồn vào công suất giờ cao điểm (nguồn điều tiết được: thủy điện hồ lớn, khí, than) hơn là tổng điện năng.' : 'Điện năng tăng nhanh hơn đỉnh: áp lực chủ yếu ở tổng điện năng (nhiên liệu, nước), công suất giờ cao điểm chưa căng thêm.']);
  }
  return out;
})();
const HYDRO = (() => {
  const out = [], hy = G('hydro'), hytd = G('hydro', 'ytd');
  if (oniLast) out.push(['A', `ONI ${oniLast.season} ${oniLast.year} <b>${sg(oniLast.oni, 2)} °C</b> (${ensoState(oniLast.oni)})${oni3 ? `, 3 mùa trước ${sg(oni3.oni, 2)}` : ''}.`]);
  if (resYoY) out.push(['A', `Nước về hồ ${resYoY.span} trung vị <b>${pc(resYoY.med, 0)}</b> so cùng kỳ; ${resYoY.low}/${resYoY.n} hồ thấp hơn năm trước.`]);
  if (reservoir5y) out.push(['A', `${ml(reservoir5y.month)}: trung vị nước về ${pc(reservoir5y.med, 0)} so trung bình 5 năm, ${reservoir5y.below}/${reservoir5y.n} hồ dưới trung bình.`]);
  if (hy) out.push(['A', `Sản lượng thủy điện ${ml(M)} ${pc(hy.yoy)}, từ đầu năm ${pc(hytd?.yoy)}.`]);
  const dry = (resYoY?.med ?? 0) < -10 && (reservoir5y?.med ?? 0) < 0;
  if (resYoY && reservoir5y) out.push(['B', dry ? 'Nước về thấp hơn cả năm trước lẫn trung bình 5 năm: khả năng phát thủy điện các tháng tới nghiêng về thấp hơn; hồ phải tích nước cho mùa khô.' : 'Nước về chưa đồng thời thấp hơn năm trước và trung bình 5 năm; chưa đủ cơ sở kết luận thủy văn bất lợi trên diện rộng.']);
  if (oniLast?.oni >= 0.5) out.push(['B', 'El Niño thường đi kèm mùa khô ít mưa hơn ở Việt Nam (quan hệ lịch sử, chưa có mô hình độ trễ trên trang): không dùng ONI để dự báo định lượng lưu lượng hồ.']);
  return out;
})();
const DISPATCH = (() => {
  const out = [], top = topContrib('ytd'), t = thermal('ytd'), h = G('hydro', 'ytd');
  if (top.length) out.push(['A', `Từ đầu năm, sản lượng tăng ${sg(CMP.ytd.delta, 0)} triệu kWh; đóng góp lớn nhất: ${top.slice(0, 2).map(x => `${x.name} ${sg(x.delta, 0)} (${pp(x.contrib)})`).join(', ')}; giảm nhiều nhất: ${top.at(-1).name} ${sg(top.at(-1).delta, 0)}.`]);
  if (t && h) out.push(['A', `Tỷ trọng thủy điện ${pp(h.dpp)}, than ${pp(t.coal.dpp)}, khí & dầu ${pp(t.gas.dpp)} so cùng kỳ.`]);
  if (t && h) out.push(['B', h.dpp < -1 && t.coal.dpp + t.gas.dpp > 1 ? 'Cơ cấu huy động dịch chuyển từ thủy điện sang nhiệt điện; cần đối chiếu nhu cầu, giá thị trường và chi phí nhiên liệu trước khi đánh giá lợi nhuận.' : h.dpp > 1 && t.coal.dpp + t.gas.dpp < -1 ? 'Thủy điện chiếm tỷ trọng cao hơn, nhiệt điện giảm: huy động nghiêng về nguồn rẻ khi nước về thuận.' : 'Tỷ trọng các nhóm nguồn đổi chưa quá ±1 đ.p.: chưa thấy dịch chuyển cơ cấu rõ ngoài mùa vụ.']);
  return out;
})();
const ECON = (() => {
  const out = [];
  if (fmpLast) out.push(['A', `FMP ${ml(fmpLast.period)} <b>${nf(fmpLast.fmp, 0)} đ/kWh</b>, ${pc(fmpPrev ? (fmpLast.fmp / fmpPrev.fmp - 1) * 100 : null)} so tháng trước${fmpLy ? `, ${pc((fmpLast.fmp / fmpLy.fmp - 1) * 100)} so cùng kỳ` : ''}.`]);
  if (coal3 || jkm3) out.push(['A', `3 tháng (≈63 phiên): than Newcastle ${pc(coal3?.pct)} (${nf(coal3?.now, 1)} USD/tấn), LNG JKM ${pc(jkm3?.pct)} (${nf(jkm3?.now, 2)} USD/MMBtu).`]);
  out.push(['C', 'Nhà máy nhiệt điện chỉ hưởng lợi từ FMP cao hơn ở phần điện năng ngoài hợp đồng (ngoài Qc) và khi FMP vượt chi phí biến đổi; phần Qc theo giá hợp đồng, chi phí nhiên liệu chuyển ngang theo cơ chế PPA.']);
  return out;
})();
const SUPPLY = (() => {
  const out = [], cap = capItems ? sum(capItems.map(x => x[1])) : null;
  if (cap) out.push(['A', `Công suất đặt cuối 2025 khoảng <b>${nf(cap, 0)} MW</b>; Pmax 2026 ${pmaxYtd ? nf(pmaxYtd.cur.pmax, 0) + ' MW' : '—'}. Không lấy hiệu hai số làm dự phòng: công suất khả dụng thấp hơn công suất đặt (thủy văn, bảo dưỡng, NLTT theo thời tiết).`]);
  if (pipelineShare && pipelineStages) out.push(['A', `Báo cáo 760/BC-BCT: ${pipelineShare[0]}% số dự án trong quy hoạch đã vận hành, ${pipelineShare.at(-1)}% chưa có chủ trương đầu tư (tỷ trọng theo <b>số dự án</b>, không phải MW).`]);
  if (shortfallYears && shortfallMw) out.push(['A', `Kịch bản chậm tiến độ của Bộ Công Thương: thiếu ${nf(shortfallMw[0], 0)} MW năm ${shortfallYears[0]}, ${nf(shortfallMw.at(-1), 0)} MW năm ${shortfallYears.at(-1)} — là kịch bản, không phải dự báo chắc chắn.`]);
  return out;
})();

// Số liệu và quy tắc dùng chung cho Tổng quan ngành (assets/power-overview.js đọc, không tính lại).
window.POWER_CORE = {S, rec, fin, sum, mean, median, nf, sg, pc, pp, esc, el, dm, ml, ms, dim, back, addMonths, datesOf, glob, link, block, cardOf, refit, EVN_URL, SRC, days, byDay, lastDay, M, compare, monthDates, PERIODS, CMP, months, monthBy, monthCmp, pmaxYoY, pmaxYtd, ytdOut, accel, oni, oniLast, oni3, oni6, ensoState, nino, ninoLast, nino4, H, reservoir5y, resYoY, fmp, fmpLast, fmpPrev, fmpLy, fmpYtd, chg, coal3, jkm3, hh3, capItems, pipelineStages, pipelineShare, shortfallYears, shortfallMw, outVals, outLabels, tariffDates, tariffVals, lossLabels, lossVals, LV, tag, lines, gap, kpi, kpiCls, newCard, mount, fillTable, panel, G, thermal, topContrib, DEMAND, HYDRO, DISPATCH, ECON, SUPPLY};

/* ===================== 5. Sub-tab ===================== */
// 25/11/2026 theo yêu cầu người dùng: xếp theo loại hình. 01 Toàn hệ thống (số EVN: nhu cầu, huy động, khí hậu, giá, công suất),
// 02–05 từng loại nguồn theo luồng Đầu vào → Sản xuất → Đầu ra (tên khâu theo hệ thống ngành), 06 Chính sách (tab lớn Chính sách cũ dời xuống).
// Tài chính ngành lên tab lớn riêng #mt14 (power-overview.js). Mẫu chuẩn để đồng bộ các ngành khác.
const SECTIONS = [
  ['system', '01', 'Toàn hệ thống', 'Toàn hệ thống điện', 'Nhu cầu, huy động theo nguồn, khí hậu, giá điện và công suất của cả hệ thống.'],
  ['hydro', '02', 'Thủy điện', 'Thủy điện', 'Nước về hồ → sản lượng thủy điện → giá bán.'],
  ['coal', '03', 'Nhiệt điện than', 'Nhiệt điện than', 'Giá than → sản lượng nhiệt điện than → giá bán so với chi phí nhiên liệu.'],
  ['gas', '04', 'Nhiệt điện khí', 'Nhiệt điện khí & LNG', 'Giá khí, LNG → sản lượng điện khí → giá bán so với chi phí nhiên liệu, nguồn LNG mới.'],
  ['re', '05', 'Gió & mặt trời', 'Điện gió & mặt trời', 'Sản lượng gió, mặt trời → tỷ trọng trong hệ thống.'],
  ['corp', '06', 'Sản lượng doanh nghiệp', 'Sản lượng điện doanh nghiệp', 'Sản lượng phát và sản lượng hợp đồng Qc từng nhà máy của doanh nghiệp, theo tháng.'],
  ['policy', '07', 'Chính sách', 'Chính sách', 'Quy hoạch & đầu tư, giá điện & hợp đồng.'],
  // 08 Trúng thầu (09/12/2026, người dùng chốt): thêm sau Chính sách, không đổi số/thứ tự các sub-tab có sẵn.
  ['bids', '08', 'Trúng thầu', 'Trúng thầu', 'Nhà thầu điện (EPC, xây lắp lưới) trúng những gói nào, giá trị bao nhiêu, của chủ đầu tư nào — mẫu thu thập từ công bố thông tin, BCTN, báo chí.']
];
// Ba khâu của từng loại nguồn; khâu không có chart thì không hiện.
const FLOW = {
  hydro: [['in', 'Đầu vào', 'Nước về hồ'], ['make', 'Sản xuất', 'Sản lượng thủy điện'], ['out', 'Đầu ra', 'Giá bán']],
  coal: [['in', 'Đầu vào', 'Giá than'], ['make', 'Sản xuất', 'Sản lượng nhiệt điện than'], ['out', 'Đầu ra', 'Giá bán so với chi phí nhiên liệu']],
  gas: [['in', 'Đầu vào', 'Giá khí & LNG'], ['make', 'Sản xuất', 'Sản lượng điện khí'], ['out', 'Đầu ra', 'Giá bán, chi phí nhiên liệu & nguồn mới']],
  re: [['in', 'Đầu vào', 'Công suất'], ['make', 'Sản xuất', 'Sản lượng gió & mặt trời'], ['out', 'Đầu ra', 'Tỷ trọng trong hệ thống']]
};
// Chart dựng theo khóa cũ (demand, dispatch, economics, supply) chạy khi mở sub-tab mới chứa nó.
const RMAP = {demand: 'system', dispatch: 'system', economics: 'coal', supply: 'gas'};
const ALIAS = {demand: 'system', dispatch: 'system', economics: 'system', supply: 'system', evn: 'system'};
[...Object.keys(RMAP), ...SECTIONS.map(s => s[0])].forEach(k => { renders[k] = renders[k] || []; });
const asOf = {system: lastDay, hydro: H?.last_observation, coal: coal3?.date ? 'giá than ' + dm(coal3.date) : null, gas: jkm3?.date ? 'giá LNG ' + dm(jkm3.date) : null, re: lastDay, policy: window.POWER_POLICY?.as_of || null, corp: (m => m ? 'tháng ' + m.slice(5, 7).replace(/^0/, '') + '/' + m.slice(0, 4) : null)(Object.values(window.POWER_CORP_OUTPUT?.companies || {}).map(c => c.months.at(-1)).sort().at(-1))};

function build() {
  const pane = document.querySelector('.majorpane[data-tab="mt2"]'), section = pane?.querySelector(':scope>.section'); if (!section || pane.querySelector('.pp-nav')) return;
  const head = section.querySelector('.sectionhead'), kpiGrid = pane.querySelector('.grid.kpis'), top = pane.querySelector('.pv-top');
  const tile = sel => { const n = kpiGrid?.querySelector(sel); return n?.closest('.kpi'); };
  const tileByLabel = re => [...(kpiGrid?.querySelectorAll('.kpi') || [])].find(k => re.test(k.querySelector('.label')?.textContent || ''));
  const keep = {daily: tile('#kpi-daily'), ytd: tileByLabel(/Lũy kế/), pmax: tile('#kpi-pmax'), tariff: tileByLabel(/bán lẻ/i), oni: tileByLabel(/ONI/), coal: tileByLabel(/Newcastle/)};
  const C = id => block(id), H2 = hostId => cardOf(hostId);
  // Card dời từ Chủ đề nóng (pipeline, thiếu hụt): để lại liên kết ở chỗ cũ.
  { const d25 = C('dien-25'); if (d25) { d25.hidden = true; d25.classList.add('pp-old'); } }  // chart thiếu hụt (1.10) bỏ 03/12/2026
  const moved = ['dien-24'].map(id => { const c = C(id); if (!c) return null; const note = el('div', 'card pp-moved', `<div class="chart-title">${esc(c.querySelector('.chart-title')?.textContent || '')}</div><p class="research-caption">Biểu đồ đã chuyển sang <a href="?section=system#mt2" data-pp-go="system">Bức tranh ngành › Toàn hệ thống</a>.</p>`); c.before(note); return c; });

  if (head) head.innerHTML = `<div><h2 class="sec">Bức tranh ngành</h2><p>Toàn hệ thống → thủy điện → nhiệt điện than → nhiệt điện khí → gió & mặt trời → sản lượng doanh nghiệp → chính sách. Mỗi loại nguồn đi theo luồng đầu vào → sản xuất → đầu ra. Toàn cảnh ngành: <a href="?ov=map#mt1" data-ov-go="map">← Tổng quan ngành</a>.</p></div>`;
  const nav = el('div', 'pp-nav'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Nhóm câu hỏi phân tích');
  head ? head.after(nav) : section.prepend(nav);
  const tabs = {}; let anchor = nav;
  SECTIONS.forEach(([key, num, label, title, goal]) => {
    const b = el('button', 'tabbtn pp-tab', `<span>${num}</span>${esc(label)}`); b.type = 'button'; b.id = 'mt2-pp-' + key + '-tab'; b.setAttribute('role', 'tab'); b.dataset.section = key; nav.append(b);
    const p = el('div', 'pane-subpane pp-pane'); p.id = 'mt2-pp-' + key; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; b.setAttribute('aria-controls', p.id);
    p.innerHTML = `<header class="pp-head"><div><span class="pp-k">${num}</span><h2>${esc(title)}</h2><p>${esc(goal)}</p></div><span class="pp-asof">${asOf[key] ? 'Dữ liệu mới nhất: ' + esc(/^\d{4}-\d\d-\d\d$/.test(asOf[key]) ? dm(asOf[key]) : asOf[key]) : ''}</span></header>`;
    anchor.after(p); anchor = p; tabs[key] = p;
  });
  // Nội dung vẫn dựng theo khóa cũ vào khung tạm (ẩn, trong trang để tra card theo mã khối), cuối build() xếp lại theo loại hình.
  const hold = el('div', 'pp-hold'); hold.hidden = true; anchor.after(hold);
  const panes = {}; ['demand', 'hydro', 'dispatch', 'economics', 'supply'].forEach(k => { panes[k] = el('div'); hold.append(panes[k]); });
  const strip = (key, tiles) => { const g = el('section', 'grid kpis pp-kpis'); tiles.filter(Boolean).slice(0, 4).forEach(t => g.append(t)); panes[key].append(g); };

  const pick = (arr, l) => arr.filter(x => x[0] === l);

  /* ---------- 01–06: khung 3 lớp (12/11/2026) — kết luận theo quy tắc, chart phụ và dữ liệu sâu thu gọn ---------- */
  const F = makeFacts(); window.POWER_FACTS = F;
  const PIr = window.PowerInsights, nk = s => (s || []).filter(Boolean);
  const neutral = t => { t?.querySelectorAll('.delta').forEach(d => d.classList.add('pp-neutral')); return t; };

  /* ---------- 01 Nhu cầu ---------- */
  const lfLast = [...months].reverse().find(m => m.m <= M && m.lf != null), lfLy = lfLast && monthBy.get(back(lfLast.m + '-01').slice(0, 7));
  const dmd = PIr ? PIr.demand(F) : {headline: '', lines: [], cannot: [], watch: []};
  panes.demand.append(take(dmd.headline, 'B', dmd.status || 'Insufficient'), legend());
  strip('demand', [keep.daily, keep.ytd, keep.pmax, kpi({label: 'Hệ số phụ tải · ' + (lfLast ? ml(lfLast.m) : '—'), value: nf(lfLast?.lf, 1), unit: '%', delta: lfLy?.lf != null ? `${pp(lfLast.lf - lfLy.lf)} so cùng kỳ` : '', cls: 'pp-neutral', sub: 'điện năng ÷ (Pmax × 24h) · tự tính từ EVN'})].map(neutral));
  // Chỉ lấy ghi chú tháng chưa đủ ngày của chart sản lượng (sector-runtime); không bắt nhầm dòng trạng thái của chart hồ thủy điện (#hydro-reservoir-status, cùng class).
  const seasonal = pane.querySelector('.power-seasonal-status:not(#hydro-reservoir-status)');
  panes.demand.append(qpanel({id: 'demand-momentum', num: '1.1', q: 'Nhu cầu điện đang tăng tốc hay giảm tốc?', lv: 'A',
    concl: accel ? `Điện năng ${F.mLabel} ${pc(F.demand.yoy)} so cùng kỳ; 3 tháng gần nhất ${pc(accel.now)} so ${pc(accel.before)} của 3 tháng trước: ${dmd.momentum || '—'}.` : '',
    metrics: [[F.mLabel + ' so cùng kỳ', pc(F.demand.yoy)], ['3 tháng gần nhất', pc(accel?.now), 'trước đó ' + pc(accel?.before)], ['Từ đầu năm', pc(F.demand.ytd), PERIODS.ytd?.name]],
    impl: 'Cầu tăng nhanh kéo nguồn biên (than, khí) huy động nhiều hơn; tác động lợi nhuận phụ thuộc Qc và giá (xem 03, 04).',
    main: C('dien-08') || H2('chMonthly'), support: block('dien-output-heatmap'), explore: [seasonal, C('dien-06') || H2('chDaily')],
    deep: {mech: 'Điện năng tăng → nhu cầu nhiên liệu, nước tăng → nguồn biên được huy động thêm khi vượt khả năng thủy điện và NLTT.', change: 'Tăng trưởng 3 tháng quay về dưới 5% so cùng kỳ; tăng trưởng do yếu tố một lần (nắng nóng, ngày lễ).',
      method: 'Bản tin vận hành ngày của EVN; so cùng kỳ chỉ cộng các ngày có bản tin đủ nguồn ở cả hai năm; ngày thiếu không nội suy.', limits: 'Không suy ra nguyên nhân (công nghiệp, thời tiết) khi trang chưa có dữ liệu hỗ trợ.', nodes: [reconcileCard(keep.ytd)]}}));
  panes.demand.append(qpanel({id: 'demand-peak', num: '1.2', q: 'Mức tăng thể hiện qua điện năng hay qua công suất đỉnh?', lv: 'B',
    concl: nk(dmd.lines).filter(x => x[0] === 'B').map(x => x[1]).join(' ') || '',
    metrics: [['Pmax từ đầu năm', pc(pmaxYtd?.yoy), pmaxYtd ? nf(pmaxYtd.cur.pmax, 0) + ' MW, ' + dm(pmaxYtd.cur.date) : ''], ['Điện năng từ đầu năm', pc(F.demand.ytd)], ['Hệ số phụ tải', lfLast ? nf(lfLast.lf, 1) + '%' : '—', lfLast ? ml(lfLast.m) : '']],
    impl: 'Đỉnh tăng nhanh cần thêm công suất giờ cao điểm (thủy điện hồ lớn, khí, lưu trữ); điện năng tăng nhanh cần thêm nhiên liệu, nước. Không suy ra dư thừa hay thiếu hụt công suất từ hai số này.',
    main: peakCard(), support: lfCard(), explore: [C('dien-09') || H2('chPmax')],
    deep: {mech: 'Hệ số phụ tải = điện năng bình quân ÷ (Pmax × 24h); giảm khi đỉnh tăng nhanh hơn bình quân.', change: 'Pmax mùa nóng 2027 vượt mạnh đỉnh 2026 trong khi điện năng chậm lại.',
      method: 'Pmax tháng là cao nhất trong các bản tin của tháng; chỉ so khi cả hai tháng có ≥90% ngày. Ngày đạt Pmax theo ngày vận hành của bản tin (bản tin ngày D đăng ngày D+1).', limits: dmd.cannot?.join(' ')}}));

  /* ---------- 02 Thủy văn ---------- */
  const r5 = reservoir5y, dry = fin(resYoY?.med) && fin(r5?.med) && resYoY.med < -10 && r5.med < 0;
  panes.hydro.append(take(resYoY && r5 ? `${dry ? 'Thủy văn bất lợi' : 'Thủy văn chưa bất lợi trên diện rộng'}: nước về ${resYoY.span} ${pc(resYoY.med, 0)} so cùng kỳ, ${ml(r5.month)} ${pc(r5.med, 0)} so TB 5 năm; thủy điện ${F.mLabel} ${pc(F.hydro.yoy)}. Mức tác động lợi nhuận tùy mực nước, điều tiết, giá và danh mục từng doanh nghiệp.` : 'Chưa đủ số nước về để kết luận.', 'B', resYoY && r5 ? 'Verified' : 'Insufficient'), legend());
  strip('hydro', [keep.oni, kpi({label: 'Hồ dưới TB 5 năm · ' + (r5 ? ml(r5.month) : '—'), value: r5 ? `${r5.below}/${r5.n}` : '—', unit: 'hồ', delta: r5 ? `trung vị ${pc(r5.med, 0)} so TB 5 năm` : '', cls: 'pp-neutral', sub: `${r5?.n ?? 0}/${r5?.total ?? 0} hồ đủ ≥80% ngày, nền ≥3 năm`}),
    kpi({label: 'Nước về so cùng kỳ', value: pc(resYoY?.med, 0), delta: resYoY ? `${resYoY.low}/${resYoY.n} hồ thấp hơn năm trước` : '', cls: 'pp-neutral', sub: `${resYoY?.span || '—'} · đúng các ngày năm trước`}),
    kpi({label: 'Vùng bất lợi / thuận lợi nhất', value: r5?.worst ? esc(r5.worst.reg) : '—', delta: r5?.worst ? `${pc(r5.worst.med, 0)} · thuận nhất ${esc(r5.best.reg)} ${pc(r5.best.med, 0)}` : '', cls: 'pp-neutral', sub: `${r5 ? ml(r5.month) : '—'} · trung vị lệch so TB 5 năm (vùng ≥2 hồ)`})].map(neutral));
  panes.hydro.append(qpanel({id: 'hydro-climate', num: '2.1', q: 'Tín hiệu khí hậu toàn cầu nghiêng về khô hay ẩm?', lv: 'A',
    concl: oniLast ? `ONI ${oniLast.season} ${oniLast.year} ${sg(oniLast.oni, 2)} °C (${ensoState(oniLast.oni)}), 3 mùa trước ${sg(oni3?.oni, 2)}${ninoLast ? `; Niño 3.4 tuần ${dm(ninoLast.date)} ${sg(ninoLast.ssta, 2)} °C` : ''}.` : '',
    metrics: [['ONI', sg(oniLast?.oni, 2) + ' °C', oniLast ? oniLast.season + ' ' + oniLast.year : ''], ['Niño 3.4 tuần', sg(ninoLast?.ssta, 2) + ' °C', ninoLast ? dm(ninoLast.date) : ''], ['ONI 6 mùa trước', sg(oni6?.oni, 2) + ' °C']],
    impl: 'El Niño thường đi kèm mùa khô ít mưa hơn ở Việt Nam (quan hệ lịch sử): rủi ro sản lượng thủy điện mùa khô; không dùng để dự báo định lượng lưu lượng hồ.',
    main: C('dien-04') || H2('chEnso'), support: block('dien-oni-gauge'), explore: [C('dien-05') || H2('chNino34')],
    deep: {mech: 'ENSO → lượng mưa lưu vực → nước về hồ → mực nước → sản lượng thủy điện; độ trễ và cường độ khác nhau theo vùng.', change: 'ONI quay về vùng trung tính (±0,5) trước mùa khô; mưa trái mùa lớn ở các lưu vực chính.',
      method: 'NOAA CPC: ONI (ERSSTv5, trung bình trượt 3 tháng) và Niño 3.4 tuần (OISST). Số quan sát; không trộn với dự báo.', limits: 'Chưa có chuỗi dự báo ENSO có ngày phát hành và chưa có RONI chính thức trên trang (thiếu dữ liệu); chưa có mô hình độ trễ ONI → lưu lượng.'}}));
  // 2.x Reservoir Monitor (03/12/2026 theo yêu cầu người dùng): một khối 3 hình (hydro-reservoirs.js); bỏ heatmap dien-31, thẻ vùng, danh sách hồ thiếu/dồi dào.
  panes.hydro.append(qpanel({id: 'hydro-vn', num: '2.2', q: 'Mực nước và trạng thái tích nước hồ thủy điện', main: C('dien-hydro-reservoirs')}));
  panes.hydro.append(qpanel({id: 'hydro-rain', num: '2.3', q: 'Lượng mưa trên lưu vực hồ thủy điện', main: C('dien-hydro-rainfall')}));  // 05/12/2026: mưa thực tế IMERG + dự báo GFS gộp theo lưu vực thượng nguồn (hydro-rainfall.js)
  panes.hydro.append(qpanel({id: 're-solar', num: '5.2', q: 'Bức xạ đang thuận lợi hơn hay kém hơn lịch sử cho điện mặt trời?', main: C('dien-solar-potential')}));  // 05/12/2026: tài nguyên bức xạ và tiềm năng phát điện mặt trời (solar-potential.js), chỉ báo dẫn dắt, không phải sản lượng thực

  /* ---------- 03 Huy động ---------- */
  const yt = CMP.ytd, tth = thermal('ytd'), hY = G('hydro', 'ytd'), up = topContrib('ytd');
  panes.dispatch.append(take(yt?.ok && tth && hY ? `Từ đầu năm sản lượng ${sg(yt.delta, 0)} triệu kWh (${pc(yt.yoy)}); ${up[0].name.toLowerCase()} đóng góp nhiều nhất (${pp(up[0].contrib)}), thủy điện ${pp(hY.contrib)}; tỷ trọng than + khí ${pp(tth.coal.dpp + tth.gas.dpp)}: huy động ${tth.coal.dpp + tth.gas.dpp > 1 && hY.dpp < -1 ? 'dịch chuyển sang nhiệt điện' : 'chưa đổi cơ cấu rõ'}; doanh thu, biên, lợi nhuận từng doanh nghiệp xem 3.3.` : 'Chưa đủ ngày đối chiếu.', 'B', yt?.ok ? 'Verified' : 'Insufficient'), legend());
  strip('dispatch', ['hydro', 'coal', 'gas', 're'].map(k => { const x = G(k); return kpi({label: SRC.find(s => s[0] === k)[1] + ' · ' + (M ? ml(M) : '—'), value: pc(x?.yoy), delta: x ? `tỷ trọng ${nf(x.shareCur, 1)}% (${pp(x.dpp)})` : '', cls: 'pp-neutral', sub: `${sg(x?.delta, 0)} triệu kWh so cùng kỳ`}); }));
  panes.dispatch.append(qpanel({id: 'dispatch-system', num: '3.1', q: 'Nguồn nào đang tăng, nguồn nào giảm sản lượng?', lv: 'A',
    concl: yt?.ok ? `Từ đầu năm: ${up.slice(0, 2).map(x => `${x.name} ${sg(x.delta, 0)} triệu kWh (${pp(x.contrib)})`).join(', ')}; ${up.at(-1).name} ${sg(up.at(-1).delta, 0)} (${pp(up.at(-1).contrib)}).` : '',
    metrics: ['hydro', 'coal', 'gas'].map(k => { const x = yt?.ok ? yt.get(k) : null; return [`Tỷ trọng ${SRC.find(s => s[0] === k)[1].toLowerCase()}`, pp(x?.dpp), x ? nf(x.shareCur, 1) + '% từ đầu năm' : '']; }),
    impl: 'Huy động là tín hiệu vận hành; chưa phải doanh thu hay lợi nhuận của doanh nghiệp (xem 3.3).', main: mixCard(), support: contribCard(), explore: [block('dien-mix-today'), C('dien-11-sources')],
    deep: {method: 'Cơ cấu: bình quân ngày theo nguồn (không lệch khi thiếu bản tin). Đóng góp: Δ từng nguồn trên đúng các ngày có bản tin đủ nguồn ở cả hai năm ÷ tổng cùng kỳ; chênh lệch phân loại tách riêng. Card "Sản lượng tăng chủ yếu từ nguồn nào?" dùng lũy kế công bố của EVN (kỳ khác).'}}));
  panes.dispatch.append(qpanel({id: 'dispatch-why', num: '3.2', q: 'Vì sao các nguồn đó được huy động?', lv: 'B',
    concl: hY && tth ? `Thủy điện giảm ${sg(hY.delta, 0)} triệu kWh trong khi cầu tăng ${sg(yt.delta, 0)}: than (${sg(tth.coal.delta, 0)}) và khí & dầu (${sg(tth.gas.delta, 0)}) bù phần lớn. Giá chào, ràng buộc kỹ thuật và Qc chưa quan sát được nên chưa tách được vai trò từng yếu tố.` : '',
    impl: 'Khi nước về ít, hệ thống huy động thêm nguồn có chi phí biến đổi kế tiếp (than, rồi khí/LNG); thứ tự thực tế còn tùy giá chào và ràng buộc lưới.', main: substCard(),
    explore: [C('dien-07') || H2('chMixShare'), C('dien-07-coal'), C('dien-07-gas'), C('dien-07-renewables'), C('dien-07-imports')],
    deep: {change: 'Thủy điện phục hồi mà nhiệt điện vẫn tăng (cầu là động lực chính); hoặc nhiệt điện giảm dù thủy điện yếu (ràng buộc nhiên liệu, lưới).', limits: 'Tương quan giữa các cột không chứng minh nhân quả; chưa có dữ liệu chào giá và điều độ theo nhà máy.'}}));

  /* ---------- 04 Giá điện ---------- */
  const U = unitM, ciT = U ? PIr?.coalCost(U.coalUsd, U.fx, FUEL.HR_COAL, FUEL.HHV_NC) : null, lgT = U ? PIr?.gasCost(U.lngUsd, FUEL.FEE_USD, FUEL.HR_GAS, U.fx) : null;
  panes.economics.append(take(U && fin(ciT) ? `FMP ${ml(U.period)} ${nf(U.fmp, 0)} đ/kWh; chi phí nhiên liệu ước than nhập ${nf(ciT, 0)}, LNG ${nf(lgT, 0)} đ/kWh → spread minh họa than nhập ${sg(U.fmp - ciT, 0)}, LNG ${sg(U.fmp - lgT, 0)} đ/kWh. Chỉ phần điện năng ngoài Qc hưởng trực tiếp; không phải lợi nhuận nhà máy.` : 'Chưa đủ dữ liệu đồng kỳ để tính kinh tế đơn vị.', 'C', U ? 'Estimated' : 'Insufficient'), legend());
  strip('economics', [kpi({label: 'FMP · ' + (fmpLast ? ml(fmpLast.period) : '—'), value: nf(fmpLast?.fmp, 0), unit: 'đ/kWh', delta: `${pc(F.price.fmpMoM)} so tháng trước`, cls: 'pp-neutral', sub: `${fmpLy ? 'cùng kỳ ' + nf(fmpLy.fmp, 0) : ''}${fmpYtd ? ' · BQ ' + fmpYtd.n + ' tháng ' + pc((fmpYtd.cur / fmpYtd.prev - 1) * 100) + ' YoY' : ''}`}),
    neutral(keep.coal), kpi({label: 'LNG JKM', value: nf(jkm3?.now, 2), unit: 'USD/MMBtu', delta: `${pc(jkm3?.pct)} so 3 tháng`, cls: 'pp-neutral', sub: `${dm(jkm3?.date)} · ICE ${(S.lng_jkm?.symbol || '').match(/[A-Z][a-z]{2}\d{2}$/)?.[0] || 'một hợp đồng'} (hợp đồng đơn; tab Chu kỳ dùng Yahoo JKM=F liên tục)`}),
    kpi({label: 'Tỷ giá dùng tính chi phí', value: nf(U?.fx, 0), unit: 'VND/USD', delta: U ? ml(U.period) : '', cls: 'pp-neutral', sub: U ? (U.fxSrc === 'NHNN' ? 'tỷ giá trung tâm NHNN, bình quân tháng' : 'WiData 242638, bình quân tháng') : ''})]);
  panes.economics.append(qpanel({id: 'econ-prices', num: '4.1', q: 'Giá thị trường điện đang lên hay xuống, và đó là giá gì?', lv: 'A',
    concl: fmpLast ? `FMP ${ml(fmpLast.period)} ${nf(fmpLast.fmp, 0)} đ/kWh, ${pc(F.price.fmpMoM)} so tháng trước, ${pc(F.price.fmpYoY)} so cùng kỳ. FMP là giá thị trường, không phải giá bán thực nhận của mọi nhà máy.` : '',
    metrics: [['FMP', nf(fmpLast?.fmp, 0) + ' đ/kWh', fmpLast ? ml(fmpLast.period) : ''], ['So cùng kỳ', pc(F.price.fmpYoY)], ['Bình quân từ đầu năm', fmpYtd ? pc((fmpYtd.cur / fmpYtd.prev - 1) * 100) : '—', fmpYtd ? fmpYtd.n + ' tháng' : '']],
    impl: 'FMP cao có lợi cho phần điện năng ngoài Qc của nhà máy chào giá trực tiếp; nhà máy Qc cao hoặc gián tiếp tham gia gần như không hưởng.', main: C('dien-15') || H2('chFmpTrend'),
    deep: {method: 'FMP bình quân tháng từ bản tin IR PGV; CAN là giá năm, không trừ FMP tháng với CAN năm để suy SMP tháng.'}}));
  panes.economics.append(qpanel({id: 'econ-fuel', num: '4.2', q: 'Giá nhiên liệu đầu vào đang đi hướng nào?', lv: 'A',
    concl: coal3 || jkm3 ? `So 3 tháng trước: than Newcastle ${pc(coal3?.pct)}, LNG JKM ${pc(jkm3?.pct)}${hh3 ? `, khí Henry Hub ${pc(hh3.pct)}` : ''}. Đây là giá tham chiếu quốc tế, không phải giá nhiên liệu theo hợp đồng của từng nhà máy.` : '',
    impl: 'Than nhập và LNG đắt lên làm chi phí biến đổi của nhiệt điện tăng; phần không được chuyển ngang vào giá bán sẽ bào mòn biên.',
    main: fuelCard(), explore: [C('fast-price') || H2('chFastPrice'), C('dien-12') || H2('chCoalM'), C('dien-13') || H2('chGasM')],
    deep: {method: 'Giá tháng World Bank (than Úc, LNG Nhật, Henry Hub); giá ngày ICE (Newcastle, JKM); so 3 tháng theo 63 phiên.'}}));

  /* ---------- Tab EVN bỏ 25/11/2026 (theo yêu cầu người dùng): giá bán lẻ vào 04 Giá điện, lỗ lũy kế EVN vào Tài chính ngành ---------- */
  panes.economics.append(qpanel({id: 'econ-retail', num: '4.3', q: 'Giá bán lẻ điện bình quân đã điều chỉnh thế nào?', lv: 'A', main: C('dien-14') || H2('chTariff')}));
  // Chart lỗ lũy kế công ty mẹ EVN (dien-16) bỏ 25/11/2026 theo yêu cầu người dùng.

  /* ---------- 06 Cung dài hạn ---------- */
  const capTotal = capItems ? sum(capItems.map(x => x[1])) : null, lngP = lngProjects(), lngMw = sum(lngP.map(p => p.mw)), lngOp = sum(lngP.filter(p => p.stage === 'op').map(p => p.mw)), lngBuild = sum(lngP.filter(p => p.stage === 'build').map(p => p.mw)), lngDelay = sum(lngP.filter(p => p.stage === 'delay').map(p => p.mw));
  panes.supply.append(take(shortfallMw && lngP.length ? `Kịch bản chậm tiến độ của Bộ Công Thương thiếu ${nf(shortfallMw[0], 0)} MW năm ${shortfallYears[0]} và ${nf(shortfallMw.at(-1), 0)} MW năm ${shortfallYears.at(-1)} (kịch bản, không phải dự báo). Trong ${nf(lngMw, 0)} MW điện khí LNG theo dõi: ${nf(lngOp, 0)} MW đã vận hành, ${nf(lngBuild, 0)} MW đang xây dựng, ${nf(lngDelay, 0)} MW chậm hoặc chưa chắc chắn.` : 'Chưa đủ dữ liệu.', 'B', 'Scenario'), legend());
  strip('supply', [kpi({label: 'Công suất đặt cuối 2025', value: nf(capTotal, 0), unit: 'MW', delta: capItems ? `than ${nf(capItems[0][1] / capTotal * 100, 0)}% · thủy điện ${nf(capItems[1][1] / capTotal * 100, 0)}% · NLTT ${nf(capItems[2][1] / capTotal * 100, 0)}%` : '', cls: 'pp-neutral', sub: 'công suất đặt, không phải khả dụng'}),
    kpi({label: 'Pmax từ đầu năm', value: nf(pmaxYtd?.cur.pmax, 0), unit: 'MW', delta: dm(pmaxYtd?.cur.date), cls: 'pp-neutral', sub: 'EVN · không so trực tiếp với công suất đặt'}),
    kpi({label: 'LNG đang xây dựng', value: nf(lngBuild, 0), unit: 'MW', delta: `${nf(lngDelay, 0)} MW chậm/chưa chắc`, cls: 'pp-neutral', sub: `trên ${nf(lngMw, 0)} MW dự án LNG theo dõi`}),
    kpi({label: 'Thiếu hụt 2030 nếu dự án chậm', value: nf(shortfallMw?.at(-1), 0), unit: 'MW', delta: 'kịch bản, không phải dự báo', cls: 'pp-neutral', sub: 'Báo cáo 760/BC-BCT'})]);
  panes.supply.append(qpanel({id: 'supply-cap', num: '5.1', q: 'Công suất hiện có so với phụ tải: biết được gì, chưa biết gì?', lv: 'A',
    concl: capTotal && pmaxYtd ? `Công suất đặt cuối 2025 khoảng ${nf(capTotal, 0)} MW, Pmax 2026 ${nf(pmaxYtd.cur.pmax, 0)} MW.` : '',
    main: C('dien-10') || H2('chCapacity'),
    deep: {method: 'Công suất đặt theo EVN (ước cuối 2025); Pmax theo bản tin vận hành.', limits: 'Thiếu chuỗi công suất đặt theo năm, công suất khả dụng, dự phòng theo miền.'}}));
  // 01/12/2026: bỏ câu "Quy hoạch điện VIII đặt mục tiêu công suất bao nhiêu đến 2030?" (1.9 Toàn hệ thống): trùng hệt khối plan8Card
  // ở Tổng quan › Triển vọng 3.1 (power-overview.js). Chart cũ dien-11 vẫn ẩn như trước.
  { const old = C('dien-11'); if (old) { old.hidden = true; old.classList.add('pp-old'); } }
  panes.supply.append(qpanel({id: 'supply-pipe', num: '5.3', q: 'Nguồn mới đang ở giai đoạn nào và vào vận hành năm nào?', lv: 'A', st: lngP.length ? 'Verified' : 'Insufficient',
    concl: lngP.length ? `Danh sách có MW mới có cho điện khí LNG (${lngP.length} dự án, ${nf(lngMw, 0)} MW). Các nguồn khác chỉ có tỷ trọng theo số dự án (Báo cáo 760), không suy ra MW.` : '',
    impl: 'Dự án đang xây dựng và đã ký EPC là nguồn việc gần nhất cho nhà thầu, thiết bị; dự án vướng PPA, vốn có rủi ro trượt COD.', main: pipelineCard(), support: moved[0],
    deep: {method: 'Phân loại theo mô tả trạng thái trong bảng nguồn: vận hành; đang xây dựng (khởi công); đã ký hợp đồng EPC/dự án; chậm/chưa chắc (vướng PPA, vốn, chưa khởi công, không có hồ sơ); còn lại là quy hoạch. Đây là phân loại trạng thái, không phải xác suất hoàn thành.', limits: 'Chưa có danh sách MW theo COD cho than, thủy điện, gió, mặt trời, lưu trữ; tỷ lệ 5% của Báo cáo 760 là theo số dự án.'}}));
  panes.supply.append(qpanel({id: 'supply-gap', num: '5.4', q: 'Nếu dự án tiếp tục chậm, thiếu hụt lớn đến đâu?', lv: 'A', st: 'Scenario', concl: shortfallMw ? `Kịch bản chậm tiến độ: thiếu ${nf(shortfallMw[0], 0)} MW (${shortfallYears[0]}) đến ${nf(shortfallMw.at(-1), 0)} MW (${shortfallYears.at(-1)}). Không phải dự báo thiếu điện chắc chắn.` : '',
    main: moved[1], deep: {method: 'Báo cáo 760/BC-BCT ngày 10/09/2026; chưa có kịch bản cơ sở và stress của cùng nguồn để đặt cạnh.'}}));

  // Card cũ không được đặt vào câu hỏi nào thì ẩn (không gom vào mục thu gọn); mã khối ghi ở html[data-pp-leftover].
  // dien-02 (nhận định AI đã lưu) do Tổng quan ngành lấy sang Industry Pulse.
  const left = [...section.querySelectorAll('#supply-world .card, #supply-vietnam .card')].filter(c => !c.closest('.pp-pane') && !c.parentElement.closest('.card') && c.dataset.blockId !== 'dien-02');
  if (left.length) { left.forEach(c => { c.hidden = true; c.classList.add('pp-old'); }); document.documentElement.dataset.ppLeftover = left.map(c => c.dataset.blockId).join(' '); }
  section.querySelectorAll(':scope>.supply-tabs, :scope>.supply-pane, :scope>#supply-world, :scope>#supply-vietnam').forEach(n => { n.hidden = true; n.classList.add('pp-old'); });
  // 25/11/2026: ô Giá bán lẻ bình quân không thuộc câu hỏi nào, đứng lẻ một hàng ở 01 Cầu điện; bỏ theo yêu cầu người dùng (chart giá bán lẻ đã có ở phần khác).
  keep.tariff?.remove();
  [kpiGrid, top].forEach(n => { if (n && !n.querySelector('.kpi,.card')) n.remove(); });
  // Ô KPI cũ không thuộc sub-tab nào: bỏ (không để hàng ô đứng lẻ).
  if (kpiGrid?.isConnected) kpiGrid.remove();

  /* ---------- Xếp lại theo loại hình (25/11/2026) ---------- */
  const QP = id => hold.querySelector('#pp-' + id), CB = id => hold.querySelector(`[data-block-id="${id}"]`);
  const tiles = k => [...(panes[k].querySelector(':scope>.pp-kpis')?.children || [])];
  const T = {demand: tiles('demand'), hydro: tiles('hydro'), dispatch: tiles('dispatch'), economics: tiles('economics'), supply: tiles('supply')};
  const lab = t => t?.querySelector('.label')?.textContent || '';
  const tileOf = (arr, re) => arr.find(t => re.test(lab(t)));
  const strip2 = (key, list) => { const ts = list.filter(Boolean).slice(0, 4); if (ts.length < 2) return; const g = el('section', 'grid kpis pp-kpis'); ts.forEach(t => g.append(t)); tabs[key].append(g); };
  const grp = (key, title) => tabs[key].append(el('h3', 'pp-grp', esc(title)));
  const put = (key, nodes) => nodes.filter(Boolean).forEach(n => tabs[key].append(n));
  const Gy = G('re', 'ytd'), capRe = capItems?.[2];
  const fuelTile = (label, v, U) => v != null && U ? kpi({label: label + ' · ' + ml(U.period), value: nf(v, 0), unit: 'đ/kWh', delta: `FMP cùng tháng ${nf(U.fmp, 0)} đ/kWh`, cls: 'pp-neutral', sub: 'giá tham chiếu × suất hao nhiệt × tỷ giá'}) : null;

  // 01 Toàn hệ thống: nhu cầu → huy động → khí hậu → giá điện → công suất & quy hoạch.
  // 03/12/2026 theo yêu cầu người dùng: cơ cấu nguồn ngày gần nhất thành thanh ngang đầu tab Toàn hệ thống.
  // 09/12/2026: thẻ tóm tắt Chu kỳ ngành (pha vận hành, xác nhận lợi nhuận, rổ so VN-Index) ngay dưới tiêu đề; cùng kết quả với tab #mt15 (power-cycle-core.js).
  { const cyc = window.PowerCycle?.summaryCard?.(); if (cyc) tabs.system.append(cyc); }
  const mixToday = CB('dien-mix-today'); if (mixToday) { mixToday.classList.add('pp-mix-top'); tabs.system.append(mixToday); }
  // Đóng góp vào thay đổi sản lượng: thu gọn, vào chỗ cũ của cơ cấu nguồn ngày (bên trái "Sản lượng tăng chủ yếu từ nguồn nào?").
  const contrib = CB('dien-pp-contrib'), src11 = CB('dien-11-sources');
  const mixW = CB('dien-pp-mix')?.closest('.pp-main'), subst = CB('dien-pp-subst');
  if (mixW && subst) { const w = subst.parentElement, nw = el('div', 'pp-main'); nw.append(subst); mixW.after(nw); if (w && !w.children.length) w.remove(); }
  // 03/12/2026 (lần 2) theo yêu cầu người dùng: bỏ "Đóng góp…" và "Sản lượng tăng chủ yếu từ nguồn nào?", đưa
  // "Sản lượng điện nhập khẩu — so cùng tháng" vào chỗ đó; bỏ luôn mục "Vì sao các nguồn đó được huy động?".
  const imports = CB('dien-07-imports');
  if (contrib) { const wrap = contrib.parentElement; contrib.remove(); if (wrap && !wrap.children.length) wrap.remove(); }
  if (src11) { if (imports) src11.before(imports); src11.remove(); }
  strip2('system', T.demand);
  const typeCards = ['dien-07', 'dien-07-coal', 'dien-07-gas', 'dien-07-renewables'].map(CB);
  const coalIn = [CB('fast-price'), CB('dien-12'), CB('dien-pp-fuel')], gasIn = CB('dien-13'), pipe = CB('dien-pp-pipeline-cod');
  [...typeCards, ...coalIn, gasIn, pipe].forEach(n => n?.remove());
  grp('system', 'Nhu cầu điện'); put('system', [QP('demand-momentum'), QP('demand-peak')]);
  grp('system', 'Huy động theo nguồn'); put('system', [QP('dispatch-system')]);
  grp('system', 'Giá điện'); put('system', [QP('econ-prices'), QP('econ-retail')]);
  grp('system', 'Khí hậu'); put('system', [QP('hydro-climate')]);  // Khí hậu xuống sau Giá điện (03/12/2026, theo yêu cầu người dùng)
  grp('system', 'Công suất & quy hoạch'); put('system', [QP('supply-cap'), QP('supply-pipe')]);  // 1.10 "Nếu dự án tiếp tục chậm, thiếu hụt lớn đến đâu?" bỏ 03/12/2026 theo yêu cầu người dùng
  const pipePanel = tabs.system.querySelector('#pp-supply-pipe');
  if (pipePanel) { const d24 = pipePanel.querySelector('[data-block-id="dien-24"]'); if (d24) { pipePanel.querySelector('h3').textContent = 'Dự án nguồn điện trong quy hoạch đang ở giai đoạn nào?'; pipePanel.querySelector('.pp-sup1')?.classList.add('pp-main'); } else pipePanel.remove(); }

  // 02–05: luồng Đầu vào → Sản xuất → Đầu ra.
  const stages = {
    hydro: {in: [QP('hydro-vn'), QP('hydro-rain')], make: [qpanel({id: 'hydro-output', q: 'Sản lượng thủy điện từng tháng so với cùng kỳ', main: typeCards[0]})], out: [qpanel({id: 'hydro-price', q: 'Sản lượng thủy điện và giá thị trường điện, so cùng kỳ', main: hydroEconCard()})]},
    coal: {in: [qpanel({id: 'coal-price', q: 'Giá than nhập theo ngày và theo tháng', main: coalIn[0], explore: [coalIn[1], coalIn[2]]})], make: [qpanel({id: 'coal-output', q: 'Sản lượng nhiệt điện than từng tháng so với cùng kỳ', main: typeCards[1]})],
      out: [qpanel({id: 'coal-spread', q: 'Giá thị trường điện so với chi phí nhiên liệu than nhập', main: spreadCard('coal')})]},
    gas: {in: [qpanel({id: 'gas-price', q: 'Giá khí & LNG quốc tế theo tháng', main: gasIn})], make: [qpanel({id: 'gas-output', q: 'Sản lượng điện khí & dầu từng tháng so với cùng kỳ', main: typeCards[2]})],
      out: [qpanel({id: 'gas-spread', q: 'Giá thị trường điện so với chi phí nhiên liệu LNG', main: spreadCard('gas')}), qpanel({id: 'gas-pipe', q: 'Dự án điện khí LNG theo trạng thái và năm vận hành', main: pipe})]},
    re: {in: [QP('re-solar')], make: [qpanel({id: 're-output', q: 'Sản lượng gió & mặt trời từng tháng so với cùng kỳ', main: typeCards[3]})], out: [qpanel({id: 're-share', q: 'Tỷ trọng gió & mặt trời trong sản lượng hệ thống', main: reShareCard()})]}
  };
  const U2 = unitM, ciT2 = U2 ? PIr?.coalCost(U2.coalUsd, U2.fx, FUEL.HR_COAL, FUEL.HHV_NC) : null, lgT2 = U2 ? PIr?.gasCost(U2.lngUsd, FUEL.FEE_USD, FUEL.HR_GAS, U2.fx) : null;
  const strips = {
    hydro: [tileOf(T.dispatch, /^Thủy điện/), ...T.hydro.filter(t => !/ONI/.test(lab(t)))],
    coal: [tileOf(T.dispatch, /^Than/), tileOf(T.economics, /Newcastle/), tileOf(T.economics, /^FMP/), fuelTile('Chi phí than nhập ước tính', ciT2, U2)],
    gas: [tileOf(T.dispatch, /^Khí/), tileOf(T.economics, /JKM/), fuelTile('Chi phí LNG ước tính', lgT2, U2), tileOf(T.supply, /LNG đang xây dựng/)],
    re: [tileOf(T.dispatch, /^Gió/), Gy ? kpi({label: 'Gió & mặt trời từ đầu năm', value: pc(Gy.yoy), delta: `tỷ trọng ${nf(Gy.shareCur, 1)}% (${pp(Gy.dpp)})`, cls: 'pp-neutral', sub: `${PERIODS.ytd?.name || ''} · so cùng kỳ`}) : null,
      capRe ? kpi({label: 'Công suất ' + String(capRe[0]).toLowerCase() + ' cuối 2025', value: nf(capRe[1], 0), unit: 'MW', delta: capItems ? `${nf(capRe[1] / sum(capItems.map(x => x[1])) * 100, 0)}% công suất đặt` : '', cls: 'pp-neutral', sub: 'EVN · công suất đặt'}) : null]
  };
  Object.entries(stages).forEach(([key, st]) => {
    strip2(key, strips[key].map(neutral));
    const live = FLOW[key].filter(([id]) => st[id].some(q => q?.querySelector('.card')));
    if (live.length > 1) {
      const bar = el('nav', 'pp-flow'); bar.setAttribute('aria-label', 'Luồng ' + SECTIONS.find(x => x[0] === key)[2].toLowerCase());
      bar.innerHTML = live.map(([id, k, t], i) => `${i ? '<span class="pp-flow-ar" aria-hidden="true">→</span>' : ''}<a href="#mt2-pp-${key}-${id}" class="pp-flow-s" data-pp-stage="mt2-pp-${key}-${id}"><small>${k}</small><b>${esc(t)}</b></a>`).join('');
      tabs[key].append(bar);
    }
    // Sản lượng (Sản xuất) lên đầu tab loại hình, rồi mới tới Đầu vào, Đầu ra (03/12/2026 theo yêu cầu người dùng); thanh luồng giữ thứ tự chuỗi giá trị.
    [...live.filter(x => x[0] === 'make'), ...live.filter(x => x[0] !== 'make')].forEach(([id, k, t]) => { const h = el('div', 'pp-stage', `<span>${k}</span><h3>${esc(t)}</h3>`); h.id = `mt2-pp-${key}-${id}`; tabs[key].append(h); put(key, st[id].filter(q => q?.querySelector('.card'))); });
  });

  // 06 Chính sách: nội dung tab lớn Chính sách cũ (#mt4) dời xuống đây.
  const pol = document.getElementById('power-policy'); if (pol) tabs.policy.append(pol);
  const oldPolicy = document.querySelector('.majorpane[data-tab="mt4"]'); if (oldPolicy) oldPolicy.hidden = true;

  // 07 Sản lượng điện doanh nghiệp (03/12/2026): dựng khi mở sub-tab lần đầu.
  // Theo dõi nguồn cung khí cho nhiệt điện (Gas Supply Monitor, 04/12/2026): đặt ngay dưới tiêu đề tab Nhiệt điện khí, trước các biểu đồ sản lượng và huy động.
  { const gh = el('div', 'gsm-host'); tabs.gas.append(gh); renders.gas.push(() => window.PowerGasSupply?.mount(gh)); }
  renders.corp.push(() => window.PowerCorpOutput?.mount(tabs.corp));
  // 08 Trúng thầu: kết quả trúng thầu của mã ngành Điện từ Finsuccess Data Center (data/procurement/, chỉ ngành "Dien"), dựng bằng
  // FSProcurementView dùng chung (Dau-thau/app/procurement.js) khi mở sub-tab lần đầu: dữ liệu chỉ tải lúc đó, một dataset_version.
  // Link nguồn trong khối này bấm được (ngoại lệ §59, xem source-label.js, [data-fs-keep-links]).
  { const bh = el('div', 'pp-bids'); tabs.bids.append(bh);
    renders.bids.push(() => {
      if (!window.FSProcurementView) { bh.append(el('div', 'data-gap', 'Chưa có dữ liệu: không tải được trình hiển thị dữ liệu đấu thầu.')); return; }
      FSProcurementView.mount(bh, {sector: 'Dien', base: '../data/procurement/'}).then(P => {
        const as = P && P.asOf && P.asOf(), t = tabs.bids.querySelector(':scope>.pp-head .pp-asof');
        if (as && t) t.textContent = 'Dữ liệu mới nhất: ' + dm(as);
      });
    }); }

  // Đánh lại số câu hỏi theo sub-tab; dọn lưới chart phụ còn 0–1 card.
  SECTIONS.forEach(([key, num]) => tabs[key].querySelectorAll(':scope>.pp-panel .pp-num').forEach((n, i) => { n.textContent = `${+num}.${i + 1}`; }));
  Object.values(tabs).forEach(t => t.querySelectorAll('.pp-main').forEach(w => { if (!w.children.length) w.remove(); }));
  Object.values(tabs).forEach(t => t.querySelectorAll('.pp-more').forEach(g => { const n = g.querySelectorAll(':scope>.card').length; if (!n) g.remove(); else if (n === 1) g.className = 'pp-sup1 pp-more'; }));
  hold.remove();

  // Nhiệt điện khí tách 2 sub-tab (06/12/2026 theo yêu cầu người dùng): 1 "Nhiệt điện khí" giữ nguyên cách hiển thị cũ, 2 "Nguồn cung khí" (khí trong nước + LNG, dựng khi mở lần đầu).
  const gasSub = (() => {
    const gp = tabs.gas, head = gp.querySelector(':scope>.pp-head'); if (!gp || !head) return null;
    const rest = [...gp.children].filter(n => n !== head);
    const defs = [['heat', 'Nhiệt điện khí'], ['supply', 'Nguồn cung khí']];
    const bar = el('div', 'supply-tabs pane-subtabs pp-gas-subtabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Nhiệt điện khí');
    const bt = [], pn = defs.map(([k, label]) => {
      const b = el('button', 'tabbtn', esc(label)); b.type = 'button'; b.id = 'mt2-pp-gas-sub-' + k + '-tab'; b.setAttribute('role', 'tab'); bar.append(b); bt.push(b);
      const p = el('div', 'pane-subpane pp-gas-subpane'); p.id = 'mt2-pp-gas-sub-' + k; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id); p.hidden = true; return p;
    });
    rest.forEach(n => pn[0].append(n)); head.after(bar); bar.after(pn[0]); pn[0].after(pn[1]);
    let on = -1;
    const pick = (i, push) => {
      if (i === on) return; on = i;
      pn.forEach((p, k) => { p.hidden = k !== i; bt[k].setAttribute('aria-selected', String(k === i)); bt[k].tabIndex = k === i ? 0 : -1; bt[k].classList.toggle('active', k === i); });
      if (i === 1 && !pn[1].dataset.mounted) { pn[1].dataset.mounted = '1'; try { window.GasSupply ? window.GasSupply.mount(pn[1]) : pn[1].append(el('p', 'research-caption', 'Chưa tải được khối nguồn cung khí.')); } catch (e) { document.documentElement.dataset.ppError = (document.documentElement.dataset.ppError || '') + 'gas-supply:' + e.message + ';'; } }
      if (push) { const u = new URL(location.href); if (i === 1) u.searchParams.set('gas', 'supply'); else u.searchParams.delete('gas'); history.replaceState(history.state, '', u.pathname + u.search + (location.hash || '#mt2')); }
      setTimeout(() => window.dispatchEvent(new Event('resize')), 30); refit(pn[i]);
    };
    bt.forEach((b, i) => { b.addEventListener('click', () => pick(i, true)); b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + bt.length) % bt.length; bt[n].click(); bt[n].focus(); }); });
    return pick;
  })();

  // 01 Toàn hệ thống tách 2 sub-tab (07/12/2026 theo yêu cầu người dùng): 1 "Toàn hệ thống" giữ nguyên toàn bộ nội dung cũ, 2 "Chi tiết cấu phần ngành điện" (Nhu cầu sử dụng điện, power-demand-detail.js, dựng khi mở lần đầu).
  // Khối "Chi tiết cấu phần ngành điện": nếu script chưa nạp (cache cũ, mạng lỗi, nạp trễ) thì tự tải lại rồi dựng; lỗi thì hiện nguyên nhân và nút Thử lại, không im lặng.
  const mountDemand = pane => {
    if (window.PowerDemandDetail) return window.PowerDemandDetail.mount(pane);
    const base = (document.querySelector('script[src*="power-picture.js"]')?.src || '').replace(/power-picture\.js.*$/, '');
    const load = u => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = u; sc.onload = ok; sc.onerror = () => no(new Error('không tải được ' + u.split('?')[0].split('/').pop())); document.head.append(sc); });
    const fail = e => { pane.innerHTML = ''; const p = el('p', 'research-caption', 'Chưa tải được khối nhu cầu sử dụng điện (' + esc(e && e.message || 'lỗi không rõ') + '). '); const b = el('button', 'pp-retry', 'Thử lại'); b.type = 'button'; b.addEventListener('click', () => { pane.innerHTML = ''; mountDemand(pane); }); p.append(b); pane.append(p); };
    pane.innerHTML = ''; pane.append(el('p', 'research-caption', 'Đang tải khối nhu cầu sử dụng điện…'));
    const t = '?v=' + Date.now();
    (window.ELEC_CONSUMPTION ? Promise.resolve() : load(base + '../../data/electricity-consumption.js' + t).catch(() => null))
      .then(() => load(base + 'power-demand-detail.js' + t))
      .then(() => { pane.innerHTML = ''; if (!window.PowerDemandDetail) throw new Error('script đã tải nhưng không khởi tạo được'); window.PowerDemandDetail.mount(pane); })
      .catch(fail);
  };
  // TẠM ẨN (07/12/2026 theo yêu cầu người dùng): sub-tab "Chi tiết cấu phần ngành điện" thiếu dữ liệu công bố (GWh theo nhóm khách hàng). Bật lại: đặt true và thêm lại 3 thẻ (data/electricity-consumption.js, app/power-demand-detail.js, app/power-demand-detail.css) vào Dien/index.html.
  const SHOW_DEMAND_DETAIL = false;
  const sysSub = !SHOW_DEMAND_DETAIL ? null : (() => {
    const sp = tabs.system, head = sp?.querySelector(':scope>.pp-head'); if (!sp || !head) return null;
    const rest = [...sp.children].filter(n => n !== head);
    const defs = [['all', 'Toàn hệ thống'], ['detail', 'Chi tiết cấu phần ngành điện']];
    const bar = el('div', 'supply-tabs pane-subtabs pp-gas-subtabs pp-sys-subtabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Toàn hệ thống');
    const bt = [], pn = defs.map(([k, label]) => {
      const b = el('button', 'tabbtn', esc(label)); b.type = 'button'; b.id = 'mt2-pp-system-sub-' + k + '-tab'; b.setAttribute('role', 'tab'); bar.append(b); bt.push(b);
      const p = el('div', 'pane-subpane pp-gas-subpane pp-sys-subpane'); p.id = 'mt2-pp-system-sub-' + k; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', p.id); p.hidden = true; return p;
    });
    rest.forEach(n => pn[0].append(n)); head.after(bar); bar.after(pn[0]); pn[0].after(pn[1]);
    let on = -1;
    const pick = (i, push) => {
      if (i === on) return; on = i;
      const y0 = bar.getBoundingClientRect().top;  // giữ nguyên vị trí cuộn: thanh sub-tab đứng yên trên màn hình khi đổi nội dung
      pn.forEach((p, k) => { p.hidden = k !== i; bt[k].setAttribute('aria-selected', String(k === i)); bt[k].tabIndex = k === i ? 0 : -1; bt[k].classList.toggle('active', k === i); });
      if (i === 1 && !pn[1].dataset.mounted) { pn[1].dataset.mounted = '1'; try { mountDemand(pn[1]); } catch (e) { document.documentElement.dataset.ppError = (document.documentElement.dataset.ppError || '') + 'demand-detail:' + e.message + ';'; } }
      if (push) { const u = new URL(location.href); if (i === 1) u.searchParams.set('sys', 'detail'); else u.searchParams.delete('sys'); history.replaceState(history.state, '', u.pathname + u.search + (location.hash || '#mt2')); }
      const dy = bar.getBoundingClientRect().top - y0; if (Math.abs(dy) > 1) window.scrollTo({top: window.scrollY + dy, behavior: 'instant'});
      setTimeout(() => window.dispatchEvent(new Event('resize')), 30); refit(pn[i]);
    };
    bt.forEach((b, i) => { b.addEventListener('click', () => pick(i, true)); b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + bt.length) % bt.length; bt[n].click(); bt[n].focus(); }); });
    return pick;
  })();

  // Điều hướng: chọn sub-tab, URL ?section=…#mt2, Back/Forward.
  const keys = SECTIONS.map(s => s[0]), done = new Set();
  const btns = [...nav.children];
  const select = (key, push) => {
    if (key === 'finance') { window.PowerFinTab?.open('fin', true); return; }  // Tài chính ngành lên tab lớn #mt14 (25/11/2026)
    key = ALIAS[key] || key;  // khóa cũ (demand, dispatch, economics, supply, evn) mở Toàn hệ thống
    if (!keys.includes(key)) key = 'system';
    keys.forEach((k, i) => { const on = k === key; tabs[k].hidden = !on; btns[i].setAttribute('aria-selected', String(on)); btns[i].tabIndex = on ? 0 : -1; btns[i].classList.toggle('active', on); });
    if (!done.has(key)) { done.add(key); [key, ...Object.keys(RMAP).filter(k => RMAP[k] === key)].forEach(rk => renders[rk].forEach(f => { try { f(); } catch (e) { document.documentElement.dataset.ppError = (document.documentElement.dataset.ppError || '') + rk + ':' + e.message + ';'; } })); }
    if (key === 'system' && sysSub) sysSub(new URL(location.href).searchParams.get('sys') === 'detail' ? 1 : 0, false);
    if (key === 'gas' && gasSub) gasSub(new URL(location.href).searchParams.get('gas') === 'supply' ? 1 : 0, false);
    const u = new URL(location.href);
    if (push && u.searchParams.get('section') !== key) { u.searchParams.set('section', key); history.pushState({ppSection: key}, '', u.pathname + u.search + (location.hash || '#mt2')); }
    const b = btns[keys.indexOf(key)]; if (b) nav.scrollLeft = Math.max(0, b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 30); refit(tabs[key]); window.dispatchEvent(new Event('pv:toc'));
  };
  window.PowerPicture = {select};
  btns.forEach((b, i) => {
    b.addEventListener('click', () => select(b.dataset.section, true));
    b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const n = (i + d + btns.length) % btns.length; btns[n].click(); btns[n].focus(); });
  });
  const fromUrl = () => new URL(location.href).searchParams.get('section');
  addEventListener('popstate', () => { const s = fromUrl(); if (location.hash === '#mt14') return; if (s && (location.hash === '#mt2' || !location.hash)) window.showMajorTab?.('mt2'); select(s || 'system', false); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-pp-go]'); if (a) { e.preventDefault(); window.showMajorTab?.('mt2'); select(a.dataset.ppGo, true); pane.scrollIntoView({block: 'start'}); return; }
    const m = e.target.closest('[data-pp-main]'); if (m) { e.preventDefault(); window.showMajorTab?.(m.dataset.ppMain); window.scrollTo({top: 0}); return; }
    const st = e.target.closest('[data-pp-stage]'); if (st) { e.preventDefault(); document.getElementById(st.dataset.ppStage)?.scrollIntoView({behavior: 'smooth', block: 'start'}); }
  });
  let s0 = fromUrl();
  // Link cũ của tab lớn Chính sách (#mt4, ?policy=) mở Bức tranh ngành › Chính sách.
  if (location.hash === '#mt4' || (!s0 && new URL(location.href).searchParams.get('policy'))) { s0 = 'policy'; const u = new URL(location.href); u.searchParams.set('section', 'policy'); history.replaceState(null, '', u.pathname + u.search + '#mt2'); window.showMajorTab?.('mt2'); }
  // Link cũ của tab lớn #mtgas (Nguồn cung khí) mở Nhiệt điện khí › Nguồn cung khí.
  if (location.hash === '#mtgas') { s0 = 'gas'; const u = new URL(location.href); u.searchParams.set('section', 'gas'); u.searchParams.set('gas', 'supply'); history.replaceState(null, '', u.pathname + u.search + '#mt2'); window.showMajorTab?.('mt2'); }
  if (s0 === 'finance') { s0 = null; window.PowerFinTab?.open('fin', false); }
  if (s0 && (!location.hash || location.hash === '#')) { history.replaceState(null, '', location.pathname + location.search + '#mt2'); window.showMajorTab?.('mt2'); }
  // Link cũ ?section=pulse#mt2: Industry Pulse nay ở Tổng quan ngành.
  if (s0 === 'pulse') { history.replaceState(null, '', location.pathname + '?ov=map#mt1'); window.showMajorTab?.('mt1'); }
  select(s0 && s0 !== 'pulse' ? s0 : 'system', false);
  // Thanh sub-tab dính ngay dưới thanh tab chính (thanh tab chính chỉ dính ở desktop).
  // Dính DƯỚI cả thanh tiêu đề lẫn thanh tab chính (--geography-top do research-layout.js tính, tự cập nhật khi đổi kích thước). Trước đây chỉ cộng chiều cao tab chính nên hàng tab con nằm khuất sau thanh tiêu đề (05/12/2026).
  const setTop = () => { nav.style.top = innerWidth > 700 ? 'calc(var(--geography-top, 0px) + 8px)' : 'var(--of-top, 0px)'; };
  setTop(); addEventListener('resize', setTop);
  document.documentElement.dataset.ppReady = '1';
}

const CSS = `
.pp-nav{position:sticky;z-index:6;display:flex;gap:4px;overflow-x:auto;scrollbar-width:thin;margin:6px 0 14px;padding:6px;border:1px solid var(--line,#e3e7f0);border-radius:12px;background:var(--card,#fff);box-shadow:0 2px 10px rgba(29,38,120,.06)}
.pp-nav .pp-tab{flex:0 0 auto;white-space:nowrap;border:0;border-radius:8px;padding:7px 12px;background:transparent;color:var(--ink2,#3b4256);font:600 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer}
.pp-nav .pp-tab span{font-variant-numeric:tabular-nums;color:var(--muted,#7a8399);margin-right:6px;font-weight:500}
.pp-nav .pp-tab[aria-selected=true]{background:#2938A8;color:#fff}.pp-nav .pp-tab[aria-selected=true] span{color:#cfd5f5}
.pp-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:2px 0 12px;flex-wrap:wrap}
.pp-head h2{margin:0;font-size:19px}.pp-head p{margin:4px 0 0;color:var(--ink2,#3b4256);font-size:13.5px}.pp-k{font:600 12px Inter,sans-serif;color:var(--muted,#7a8399);letter-spacing:.04em}
.pp-asof{font-size:12px;color:var(--muted,#7a8399)}
.pp-pane>.pp-kpis{margin-bottom:16px;grid-template-columns:repeat(4,minmax(0,1fr))}.pp-kpi .value small{font-size:12px;font-weight:500;color:var(--muted,#7a8399)}
.pp-panel{margin:0 0 22px;padding:14px 14px 10px;border:1px solid var(--line,#e3e7f0);border-radius:14px;background:color-mix(in srgb,var(--card,#fff) 92%,#2938A8 3%)}
.pp-ph{display:flex;gap:10px;align-items:flex-start;margin-bottom:10px}.pp-num{flex:0 0 auto;font:700 12px Inter,sans-serif;color:#fff;background:#1D2678;border-radius:6px;padding:3px 7px;margin-top:2px}
.pp-ph h3{margin:0 0 4px;font-size:15.5px;line-height:1.35}.pp-find{font-size:13px;line-height:1.55}
.pp-line{margin:2px 0}.pp-lv{display:inline-block;font:600 10.5px/1.6 Inter,sans-serif;border-radius:4px;padding:0 6px;margin-right:4px;vertical-align:1px}
.pp-lv-A{background:#e7ebfb;color:#1D2678}.pp-lv-B{background:#fff1d6;color:#7a5200}.pp-lv-C{background:#f7e3ee;color:#861C52}
.pp-main>.card,.pp-panel>.card{margin-bottom:12px}.pp-sup{margin-bottom:12px}
.pp-interp,.pp-method,.pp-drill{margin-top:8px;border-top:1px dashed var(--line,#e3e7f0);padding-top:6px;font-size:13px}
.pp-interp summary,.pp-method summary,.pp-drill summary{cursor:pointer;color:var(--ink2,#3b4256);font-weight:600}
.pp-interp dl{display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:4px 12px;margin:8px 0}.pp-interp dt{color:var(--muted,#7a8399)}.pp-interp dd{margin:0}
.pp-method>div{margin:6px 0;color:var(--ink2,#3b4256);line-height:1.55}.pp-drill-body{display:grid;gap:12px;margin-top:10px}
.pp-gap{margin:8px 0}.pp-ctl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.pp-ctl>span{font-size:12px;color:var(--muted,#7a8399);margin-left:4px}
.pp-ctl button{border:1px solid var(--line,#d6dbe8);background:var(--card,#fff);color:var(--ink2,#3b4256);border-radius:7px;padding:4px 10px;font:600 12px Inter,sans-serif;cursor:pointer}
.pp-ctl button[aria-pressed=true]{background:#2938A8;border-color:#2938A8;color:#fff}
.pp-div-head{display:flex;justify-content:space-between;font-size:12px;color:var(--muted,#7a8399);margin:4px 0 8px}
.pp-div-row{display:grid;grid-template-columns:130px 1fr 80px 150px;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid var(--line,#eef0f6);font-size:13px}
.pp-div-t{position:relative;height:16px;background:linear-gradient(90deg,transparent calc(50% - .5px),#b9c1d0 calc(50% - .5px),#b9c1d0 calc(50% + .5px),transparent calc(50% + .5px))}
.pp-div-t i{position:absolute;top:2px;height:12px;border-radius:3px}.pp-div-row b{text-align:right;font-variant-numeric:tabular-nums}.pp-div-row em{font-style:normal;color:var(--muted,#7a8399);font-size:12px}
.pp-div-total{font-weight:700;border-top:2px solid var(--line,#d6dbe8)}.pp-div-res .pp-div-l{color:#b8443a}.pp-div-note{font-size:12px;color:var(--muted,#7a8399);margin-top:6px}
.pp-assess-grid{gap:12px}.pp-assess{padding:14px}.pp-as-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.pp-as-h b{font-size:14.5px}.pp-as-h a{font-size:12px;white-space:nowrap}
.pp-as-sub{margin:2px 0 8px;font-size:12px;color:var(--muted,#7a8399)}.pp-as-row{display:grid;grid-template-columns:96px 1fr;gap:8px;padding:6px 0;border-top:1px solid var(--line,#eef0f6);font-size:13px;line-height:1.5}
.pp-as-row>span{color:var(--muted,#7a8399);font-size:12px}
.pp-matrix td,.pp-frame td,.pp-dtable td,.pp-expo td{vertical-align:top;font-size:12.8px;line-height:1.45}.pp-mini-go{font-size:11.5px}
.pp-flow-row{display:flex;align-items:stretch;gap:6px;flex-wrap:wrap}.pp-flow-box{flex:1 1 140px;border:1px solid var(--line,#d6dbe8);border-radius:10px;padding:10px;font-size:13px;font-weight:600;background:var(--card,#fff)}
.pp-flow-box small{font-weight:400;color:var(--muted,#7a8399)}.pp-arrow{align-self:center;color:#2938A8;font-weight:700}
.pp-expo tr.pp-hl td{background:#fff4d6!important}.pv-res.pp-hl{stroke:#c98a00;stroke-width:3}
.pp-part{background:#fff1d6;color:#7a5200;border-radius:4px;padding:0 5px}.pp-moved{opacity:.85}.pp-old{display:none!important}
:root[data-theme=dark] .pp-panel{background:color-mix(in srgb,var(--card,#141a33) 94%,#6171C5 6%)}:root[data-theme=dark] .pp-expo tr.pp-hl td{background:#3a3214!important}
:root[data-theme=dark] .pp-lv-A{background:#26306b;color:#dfe4ff}:root[data-theme=dark] .pp-lv-B{background:#4a3b12;color:#ffe3a6}:root[data-theme=dark] .pp-lv-C{background:#4b1d34;color:#ffd0e6}
@media (max-width:760px){.pp-pane>.pp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.pp-div-row{grid-template-columns:96px 1fr 60px}.pp-div-row em{grid-column:2/4}.pp-interp dl{grid-template-columns:1fr}.pp-as-row{grid-template-columns:1fr}.pp-panel{padding:12px 10px}}
`;
// CSS cho khung 3 lớp (12/11/2026): kết luận chính, nhãn trạng thái, chỉ tiêu, máy tính kịch bản; màu KPI trung tính.
const CSS2 = `
.pp-take{margin:0 0 10px;padding:12px 14px;border-left:4px solid #1D2678;border-radius:10px;background:color-mix(in srgb,var(--card,#fff) 88%,#2938A8 6%)}
.pp-take-k{display:block;font:700 11px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--muted,#7a8399);margin-bottom:4px}.pp-take p{margin:0;font-size:14px;line-height:1.55}
.pp-legend{margin:0 0 12px;font-size:12px}.pp-legend summary{cursor:pointer;color:var(--muted,#7a8399)}.pp-legend>div{margin-top:6px;line-height:1.9}
.pp-st{display:inline-block;font:600 10.5px/1.6 Inter,sans-serif;border-radius:4px;padding:0 6px;margin-right:4px;vertical-align:1px;border:1px solid transparent}
.pp-st-Verified{background:#e6f4ea;color:#1e6b3a}.pp-st-Estimated{background:#fff1d6;color:#7a5200}.pp-st-Scenario{background:#ede7fb;color:#4b2a8f}.pp-st-Insufficient{background:#eef0f4;color:#5b6478;border-color:#d6dbe8}.pp-st-Stale{background:#fde8e6;color:#9a2c22}
.pp-concl{margin:2px 0 6px;font-size:13.5px;line-height:1.55}.pp-impl{margin:6px 0 0;font-size:13px;color:var(--ink2,#3b4256)}
.pp-metrics{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.pp-m{display:flex;flex-direction:column;min-width:130px;padding:6px 10px;border:1px solid var(--line,#e3e7f0);border-radius:8px;background:var(--card,#fff)}
.pp-m b{font-size:15px;font-variant-numeric:tabular-nums}.pp-m small{font-size:11.5px;color:var(--muted,#7a8399)}
.pp-sup1{margin-bottom:12px}.pp-deep{margin-top:8px;border-top:1px dashed var(--line,#e3e7f0);padding-top:6px;font-size:13px}.pp-deep summary{cursor:pointer;color:var(--ink2,#3b4256);font-weight:600}
.pp-deep dl{display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:4px 12px;margin:8px 0}.pp-deep dt{color:var(--muted,#7a8399)}.pp-deep dd{margin:0}.pp-deep>.card{margin-top:10px}
.pp-twocol{display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:13px;margin-top:10px}.pp-ul{margin:4px 0 0;padding-left:18px}.pp-ul li{margin:2px 0}
.pp-tcard td,.pp-tcard th{font-size:12.8px;vertical-align:top}.pp-hr{border:0;border-top:1px dashed var(--line,#e3e7f0);margin:4px 0}
.pp-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px 12px;margin:8px 0}.pp-form label{display:flex;flex-direction:column;font-size:12px;color:var(--muted,#7a8399)}
.pp-form input{margin-top:3px;padding:6px 8px;border:1px solid var(--line,#d6dbe8);border-radius:7px;font:600 13px Inter,sans-serif;font-variant-numeric:tabular-nums;background:var(--card,#fff);color:var(--ink,#1d2333)}
.pp-kpi .delta.pp-neutral,.kpi .delta.pp-neutral{color:var(--ink2,#3b4256)!important}
.pp-pane:not(#mt2-pp-policy) .ct-period label:first-child{display:none}
.pp-grp{margin:22px 0 10px;font:700 12px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#7a8399)}
.pp-flow{display:flex;align-items:stretch;gap:6px;margin:0 0 16px;flex-wrap:wrap}.pp-flow-s{flex:1 1 170px;display:flex;flex-direction:column;gap:3px;padding:10px 14px;border:1px solid var(--line,#d6dbe8);border-radius:12px;background:var(--card,#fff);color:var(--ink,#1d2333);text-decoration:none}
.pp-flow-s small{font:700 10.5px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#7a8399)}.pp-flow-s b{font-size:14px;line-height:1.3}.pp-flow-s:hover,.pp-flow-s:focus-visible{border-color:#2938A8}
.pp-flow-ar{align-self:center;color:#2938A8;font-weight:700}
.pp-stage{display:flex;align-items:center;gap:10px;margin:24px 0 12px;padding-bottom:8px;border-bottom:2px solid #1D2678;scroll-margin-top:130px}.pp-stage span{font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:#1D2678;border-radius:6px;padding:3px 9px}.pp-stage h3{margin:0;font-size:16px}
:root[data-theme=dark] .pp-stage{border-color:#8997D6}:root[data-theme=dark] .pp-stage span{background:#2938A8}
@media (max-width:760px){.pp-flow-ar{display:none}.pp-flow-s{flex-basis:100%}}
@media (max-width:760px){.pp-tcard table,.pp-expo table{min-width:720px}.pp-twocol{grid-template-columns:1fr}.pp-deep dl{grid-template-columns:1fr}.pp-m{min-width:46%}}
:root[data-theme=dark] .pp-take{background:color-mix(in srgb,var(--card,#141a33) 90%,#6171C5 10%)}
:root[data-theme=dark] .pp-st-Verified{background:#173d27;color:#bfe8cc}:root[data-theme=dark] .pp-st-Estimated{background:#4a3b12;color:#ffe3a6}:root[data-theme=dark] .pp-st-Scenario{background:#33245c;color:#ddd0ff}:root[data-theme=dark] .pp-st-Insufficient{background:#262c3d;color:#b4bbdd;border-color:#3a4260}:root[data-theme=dark] .pp-st-Stale{background:#4a1f1b;color:#ffc9c2}
`;
function start() {
  if (!document.getElementById('pp-style')) { const s = el('style'); s.id = 'pp-style'; s.textContent = CSS + CSS2; document.head.append(s); }
  // Chờ các module khác (power-visuals 300ms, power-hub 600ms sau load) dựng xong card để dời đúng chỗ.
  let n = 0; const t = setInterval(() => {
    const ready = block('dien-mix-today') && block('dien-oni-gauge') && block('dien-output-heatmap');
    if (ready || ++n > 40) { clearInterval(t); try { build(); } catch (e) { document.documentElement.dataset.ppError = 'build:' + e.message; console.error(e); } }
  }, 150);
}
DienBoot.add(700, start); // dien-boot.js
})();
