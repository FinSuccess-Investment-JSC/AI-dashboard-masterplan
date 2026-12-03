/* Điện · Tổng quan ngành, lớp hình ảnh (visual-first, 12/11/2026):
   - map(host, ctx): bản đồ toàn ngành SVG, 3 lớp luồng tách riêng: vật lý (nhiên liệu → điện), thương mại (hợp đồng, thanh toán),
     điều độ & quy định. Bấm từng khâu để xem vai trò; bấm một loại hình để mở chuỗi giá trị chi tiết.
   - tech(host, ctx, id, stage): sơ đồ quy trình riêng của 6 công nghệ (than, khí nội, LNG, thủy điện, gió, mặt trời); mỗi khâu mở
     chức năng kinh tế, chi phí, KPI, chart dữ liệu thật, tác động lên doanh thu/lợi nhuận, doanh nghiệp.
   Nội dung: POWER_OVERVIEW.map_nodes / technologies (data/power-overview.json). Số: POWER_CORE (power-picture.js), POWER_FUEL_PARAMS và
   POWER_FX_MONTHLY (power-visuals.js, tham số QĐ 1692/1882), HYDRO_RESERVOIRS, POWER_HYDRO_ASSETS, POWER_POLICY. Thiếu số thì ghi rõ. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'power') return;
const FLOW = {physical: ['Luồng vật lý', 'nhiên liệu, năng lượng, điện'], commercial: ['Luồng thương mại', 'hợp đồng, mua bán, thanh toán'], dispatch: ['Điều độ & quy định', 'lệnh huy động, giá, cơ chế thị trường']};
const ICON = {
  mine: '<path d="M3 20l5-9 4 5 3-4 6 8z"/>', ship: '<path d="M3 15h18l-3 5H6zM6 15V9h9l3 6M10 9V5h3"/>', flame: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
  turbine: '<circle cx="12" cy="12" r="2"/><path d="M12 10V3M13.7 13l6 3.5M10.3 13l-6 3.5"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', signal: '<path d="M4 20V14M9 20V10M14 20V6M19 20V3"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>', rig: '<path d="M8 21l4-16 4 16M6 21h12M9.5 14h5M12 5V2"/>', factory: '<path d="M3 21V11l5 3v-3l5 3V5h3v16zM3 21h18"/>',
  pipe: '<path d="M3 9h12a3 3 0 0 1 3 3v9M3 13h10a1 1 0 0 1 1 1v7"/>', port: '<path d="M4 21V9l8-5 8 5v12M9 21v-6h6v6"/>', rain: '<path d="M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 18 9a3 3 0 0 1 0 6zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  wave: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>', dam: '<path d="M4 4h16v8H4zM3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>', gate: '<path d="M5 21V5h14v16M9 21V9h6v12M5 13h14"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>', tower: '<path d="M8 21l4-18 4 18M6 9h12M7 14h10"/>', doc: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>', panel: '<path d="M3 17l3-11h12l3 11zM4.5 11.5h15M9 6l-1 11M15 6l1 11M12 17v4"/>', box: '<rect x="5" y="5" width="14" height="14" rx="2"/>'
};
// Một bảng màu cho cả tab Tổng quan (02/12/2026): cùng một nguồn điện cùng một màu ở mọi mục.
const PAL = window.POWER_COLORS = {coal: '#3d4653', gas: '#b07a1e', lng: '#d9b84a', hydro: '#2938A8', wind: '#2a9fa3', solar: '#f0a020', import: '#9AA3BD', other: '#8d7b6a',
  commercial: '#7a3fa0', dispatch: '#8c6a2e', infra: '#5f7a8c'};
const icon = k => `<svg class="vz-ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.box}</svg>`;

/* ===================== Số dùng chung ===================== */
function data(ctx) {
  const {P} = ctx, {rec, fin, sum, mean, median, M, months, CMP} = P;
  // Gió, mặt trời tách riêng (lõi chỉ có "gió & mặt trời" gộp): bình quân ngày theo tháng, chỉ ngày có số.
  const raw = rec('vn_power_daily').filter(r => fin(r.output_mkwh));
  const solarOf = r => fin(r.solar) ? r.solar : fin(r.solar_farm) && fin(r.rooftop_solar) ? r.solar_farm + r.rooftop_solar : null;
  const mon = new Map();
  raw.forEach(r => { const k = r.date.slice(0, 7), m = mon.get(k) || {m: k, w: [], s: [], o: []}; if (fin(r.wind)) m.w.push(r.wind); if (fin(solarOf(r))) m.s.push(solarOf(r)); m.o.push(r.output_mkwh); mon.set(k, m); });
  const dim = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  const avgBy = (k, f) => { const m = mon.get(k); return m && m[f].length / dim(k) >= 0.8 && (!M || k <= M) ? mean(m[f]) : null; };
  // Tỷ trọng từ đầu năm: gió, mặt trời trên cùng các ngày có đủ ba số.
  const y = P.lastDay?.slice(0, 4), ytdRows = raw.filter(r => r.date.startsWith(y) && fin(r.wind) && fin(solarOf(r)));
  const ytdOut = sum(ytdRows.map(r => r.output_mkwh));
  const share = {wind: ytdOut ? sum(ytdRows.map(r => r.wind)) / ytdOut * 100 : null, solar: ytdOut ? sum(ytdRows.map(r => solarOf(r))) / ytdOut * 100 : null};
  // Nước về: trung vị lệch so TB 5 năm cùng tháng, từng tháng (≥80% ngày, nền ≥3 năm, ≥10 hồ) — cùng quy tắc tab Bức tranh ngành.
  const H = window.HYDRO_RESERVOIRS, inflow = [];
  if (H?.monthly?.length) {
    const by = new Map(); H.monthly.forEach(r => { if (!by.has(r.reservoir)) by.set(r.reservoir, new Map()); by.get(r.reservoir).set(r.month, r); });
    const ok = r => r && r.inflow != null && r.days / r.expected >= .8 && r.inflow_n / r.expected >= .8;
    const ms = [...new Set(H.monthly.map(r => r.month))].sort().slice(-18);
    ms.forEach(mo => { const devs = []; by.forEach(res => { const c = res.get(mo); if (!ok(c)) return; const yy = +mo.slice(0, 4), mm = mo.slice(5), b = [];
      for (let k = yy - 5; k < yy; k++) { const x = res.get(k + '-' + mm); if (ok(x)) b.push(x.inflow); } const a = mean(b); if (b.length >= 3 && a > 0) devs.push((c.inflow / a - 1) * 100); });
      inflow.push({m: mo, med: devs.length >= 10 ? median(devs) : null, n: devs.length}); });
  }
  const ytdWind = sum(ytdRows.map(r => r.wind)), ytdSolar = sum(ytdRows.map(r => solarOf(r))), ytdDays = ytdRows.length;
  return {raw, avgBy, share, inflow, mon, ytdWind, ytdSolar, ytdDays};
}

/* ===================== Chart theo khâu ===================== */
function charts(ctx, D) {
  const {P, POL} = ctx, {rec, fin, nf, sg, pc, esc, ms, dm, ml, back, mount, gap, months, M, fmp, fmpLast, fmpYtd, coal3, jkm3, oni, CMP} = P;
  const FP = window.POWER_FUEL_PARAMS, fxm = window.POWER_FX_MONTHLY ? window.POWER_FX_MONTHLY() : new Map();
  const fxLast = [...fxm.entries()].sort((a, b) => a[0].localeCompare(b[0])).at(-1);
  const wb = rec('wb_energy_monthly');
  const card = (title, sub, src, take) => `<figure class="vz-fig"><figcaption><b>${esc(title)}</b>${sub ? `<span>${sub}</span>` : ''}</figcaption>${take ? `<p class="vz-take">${take}</p>` : ''}<div class="pp-host vz-host"></div><div class="source-note">${src}</div></figure>`;
  const bars = (rows, unit, note) => { const max = Math.max(...rows.filter(r => fin(r.v)).map(r => r.v), 1);
    return `<div class="vz-bars">${rows.map(r => `<div class="vz-bar ${r.cls || ''}"><span>${esc(r.l)}</span><i style="width:${fin(r.v) ? r.v / max * 100 : 0}%;background:${r.c || '#2938A8'}"></i><b>${fin(r.v) ? nf(r.v, r.d ?? 0) : '—'}</b>${r.n ? `<small>${r.n}</small>` : ''}</div>`).join('')}</div><p class="vz-unit">${esc(unit)}${note ? ' · ' + note : ''}</p>`; };
  const seasonal = key => { // key: 'coal' | 'gas' | 'hydro' | 'imports' | 'wind' | 'solar'
    const Y = M ? +M.slice(0, 4) : null; if (!Y) return null;
    const mm = Array.from({length: 12}, (_, i) => String(i + 1).padStart(2, '0'));
    const val = (yy, m) => { const k = `${yy}-${m}`; if (key === 'wind') return D.avgBy(k, 'w'); if (key === 'solar') return D.avgBy(k, 's'); const r = months.find(x => x.m === k); return r && r.m <= M && r.mixDays / r.n >= 0.8 ? r.avgSrc[key] : null; };
    const used = new Set(), avg = mm.map(m => { const v = []; for (let yy = Y - 4; yy < Y - 1; yy++) { const x = val(yy, m); if (fin(x)) { v.push(x); used.add(yy); } } return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
    return {Y, cats: mm.map(m => 'T' + +m), cur: mm.map(m => val(Y, m)), prev: mm.map(m => val(Y - 1, m)), avg, yrs: [...used].sort()};
  };
  const seasonChart = (key, label, color, extra = '') => host => {
    const s = seasonal(key); host.innerHTML = card(`${label}: sản lượng bình quân ngày theo tháng`, 'triệu kWh/ngày · năm nay, năm trước, trung bình các năm trước nữa', `Nguồn: EVN · bản tin vận hành ngày${extra}. Tháng cần ≥80% ngày có số.`,
      s ? (() => { const i = s.cur.map((v, k) => [v, k]).filter(x => fin(x[0])).at(-1); return i ? `${s.cats[i[1]]}/${s.Y}: <b>${nf(i[0], 1)}</b> triệu kWh/ngày, ${pc(s.prev[i[1]] ? (i[0] / s.prev[i[1]] - 1) * 100 : null)} so cùng tháng năm trước.` : ''; })() : '');
    if (!s) { host.querySelector('.vz-host').replaceChildren(gap('chưa đủ dữ liệu.')); return; }
    mount(host.querySelector('.vz-host'), {key: 'vz-season-' + key, categories: s.cats, unit: 'triệu kWh/ngày', digits: 1, zeroBase: false, time: true, height: 230, aria: label,
      series: [{name: String(s.Y), color, kind: 'line', values: s.cur}, {name: String(s.Y - 1), color: '#9AA3BD', kind: 'line', values: s.prev}, ...(s.yrs.length ? [{name: 'TB ' + s.yrs.join('–'), color: '#C9CFDD', kind: 'line', values: s.avg}] : [])]});
  };
  const shareChart = (keys, title) => host => {
    const L = months.filter(m => m.m <= M && m.mixDays / m.n >= 0.8).slice(-24);
    const last = L.at(-1), ly = last && months.find(m => m.m === back(last.m + '-01').slice(0, 7));
    host.innerHTML = card(title, '% sản lượng hệ thống theo tháng', 'Nguồn: EVN · bản tin vận hành ngày; bình quân các ngày có bản tin đủ nguồn.',
      last ? keys.map(([k, n]) => `${n} ${ms(last.m)}: <b>${nf(last.share[k], 1)}%</b>${ly ? ` (cùng kỳ ${nf(ly.share[k], 1)}%)` : ''}`).join(' · ') : '');
    mount(host.querySelector('.vz-host'), {key: 'vz-share-' + keys.map(k => k[0]).join(''), categories: L.map(m => ms(m.m)), unit: '%', digits: 1, zeroBase: false, time: true, height: 230, aria: title,
      series: keys.map(([k, n, c]) => ({name: n, color: c, kind: 'line', values: L.map(m => m.share[k])}))});
  };
  const fuelVsFmp = kind => host => { // chi phí nhiên liệu biến đổi ước tính (đ/kWh) so với FMP
    if (!FP) { host.innerHTML = gap('chưa nạp tham số nhiên liệu (power-visuals.js).').outerHTML; return; }
    const rows = fmp.slice(-24).map(r => { const w = wb.find(x => x.date.slice(0, 7) === r.period), f = fxm.get(r.period)?.v;
      const cost = !w || !f ? null : kind === 'coal' ? (fin(w.coal_au) ? w.coal_au * f / 1000 * FP.HR_COAL / FP.HHV_NC : null) : (fin(w.lng_japan) ? (w.lng_japan + FP.FEE_USD) * FP.HR_GAS / 1e6 * f : null);
      return {p: r.period, fmp: r.fmp, cost}; });
    const dom = kind === 'coal' ? FP.COAL_DOM / 1000 * FP.HR_COAL / FP.HHV_DOM : (FP.GAS_USD + FP.FEE_USD) * FP.HR_GAS / 1e6 * FP.FX_QD;
    const l = [...rows].reverse().find(r => fin(r.cost));
    host.innerHTML = card(kind === 'coal' ? 'Chi phí than/kWh (ước) so với giá thị trường FMP' : 'Chi phí LNG/kWh (ước) so với giá thị trường FMP', 'đ/kWh · tháng',
      `Ước tính theo tham số khung giá: ${kind === 'coal' ? 'than Úc (World Bank) × tỷ giá × 2.411,6 kcal/kWh ÷ 6.000 kcal/kg (QĐ 1692/QĐ-BCT); mốc than nội 2026' : '(LNG Nhật World Bank + cước 1,87 USD/MMBtu) × 6.542,96 BTU/kWh × tỷ giá (QĐ 1882/QĐ-BCT); mốc khí nội 2026'} ≈ ${nf(dom, 0)} đ/kWh. FMP: PGV. Không phải chi phí thực của nhà máy nào.`,
      l ? `${ml(l.p)}: chi phí ${kind === 'coal' ? 'than nhập' : 'LNG'} ≈ <b>${nf(l.cost, 0)}</b> đ/kWh, FMP <b>${nf(l.fmp, 0)}</b> → chênh ${sg(l.fmp - l.cost, 0)} đ/kWh.` : '');
    mount(host.querySelector('.vz-host'), {key: 'vz-fuel-' + kind, categories: rows.map(r => r.p), tickLabels: rows.map(r => ms(r.p)), unit: 'đ/kWh', digits: 0, zeroBase: true, time: true, height: 240, aria: 'Chi phí nhiên liệu so với FMP',
      series: [{name: 'FMP', color: '#861C52', kind: 'line', values: rows.map(r => r.fmp)}, {name: kind === 'coal' ? 'Than nhập (ước)' : 'LNG (ước)', color: kind === 'coal' ? '#3d4653' : PAL.lng, kind: 'line', values: rows.map(r => r.cost)},
        {name: kind === 'coal' ? 'Mốc than nội 2026' : 'Mốc khí nội 2026', color: '#C9CFDD', kind: 'line', values: rows.map(() => dom)}]});
  };
  const ceilingOf = (re, year) => (POL.price_frameworks || []).filter(f => re.test(f.label) && f.year === year);
  const transitional = () => { const t = (POL.price_types || []).find(x => /chuyển tiếp/.test(x.type))?.latest || ''; const g = re => { const m = t.match(re); return m ? +m[1].replace(/\./g, '').replace(',', '.') : null; };
    return {ground: g(/Mặt đất ([\d.,]+)/), floating: g(/nổi ([\d.,]+)/), onshore: g(/gió đất liền ([\d.,]+)/), offshore: g(/gió trên biển ([\d.,]+)/)}; };
  const contract = kind => host => {
    const tr = transitional(), fx = fxLast?.[1]?.v, fit = kind === 'wind' ? [['FIT gió đất liền', 8.5], ['FIT gió trên biển', 9.8]] : [['FIT mặt trời mặt đất', 7.09], ['FIT mặt trời nổi', 7.69], ['FIT mái nhà', 8.38]];
    const fw = ceilingOf(kind === 'wind' ? /^Gió trên bờ$/ : /^Mặt trời mặt đất$/, 2026);
    const rows = [...fit.map(([l, c]) => ({l, v: fx ? c / 100 * fx : null, c: '#1D2678', n: `${nf(c, 2)} US cent`, d: 0})),
      ...(kind === 'wind' ? [{l: 'Trần chuyển tiếp · gió đất liền', v: tr.onshore, c: '#8997D6'}, {l: 'Trần chuyển tiếp · gió trên biển', v: tr.offshore, c: '#8997D6'}] : [{l: 'Trần chuyển tiếp · mặt đất', v: tr.ground, c: '#8997D6'}, {l: 'Trần chuyển tiếp · nổi', v: tr.floating, c: '#8997D6'}]),
      ...fw.map(f => ({l: `Khung giá 2026 · ${f.label.toLowerCase()} · ${f.region}`, v: f.ceiling, c: PAL.wind, d: 0})),
      ...(fmpYtd ? [{l: `FMP bình quân ${fmpYtd.n} tháng ${fmpLast.year} (tham chiếu DPPA)`, v: fmpYtd.cur, c: '#861C52'}] : [])];
    host.innerHTML = `<figure class="vz-fig"><figcaption><b>Giá hợp đồng ${kind === 'wind' ? 'điện gió' : 'điện mặt trời'} theo cơ chế</b><span>đ/kWh · FIT quy đổi theo tỷ giá ${fxLast ? ms(fxLast[0]) : '—'}</span></figcaption>
      <p class="vz-take">Cùng một kWh, dự án FIT nhận giá cao hơn nhiều so với giá chuyển tiếp hay trần khung giá mới: rà soát FIT là rủi ro giá lớn nhất của nhóm này.</p>${bars(rows, 'đ/kWh (trần khung giá là mức tối đa đàm phán, không phải giá thực nhận)')}
      <div class="source-note">Nguồn: tab Policy · Tax · Trade (QĐ 13/2020, QĐ 39/2018, QĐ 21/QĐ-BCT, QĐ ${kind === 'wind' ? '2945' : '2946'}/QĐ-BCT); FMP: PGV; tỷ giá: NHNN/WiData.</div></figure>` +
      ((POL.dppa?.models || []).length ? `<div class="vz-dppa">${POL.dppa.models.map(m => `<div><b>DPPA ${esc(m.title.toLowerCase())}</b><div class="vz-mini">${m.flow.map((f, i) => `${i ? '<span aria-hidden="true">→</span>' : ''}<em>${esc(f.t)}${f.d ? `<small>${esc(f.d)}</small>` : ''}</em>`).join('')}</div></div>`).join('')}</div>` : '');
  };
  return {
    coal_price: host => { const L = wb.slice(-36); host.innerHTML = card('Giá than Úc (World Bank)', 'USD/tấn · bình quân tháng', 'Nguồn: World Bank Pink Sheet; Newcastle: ICE (hợp đồng tương lai).', coal3 ? `Newcastle ${nf(coal3.now, 1)} USD/tấn (${dm(coal3.date)}), <b>${pc(coal3.pct)}</b> trong ≈3 tháng.` : '');
      mount(host.querySelector('.vz-host'), {key: 'vz-coalpx', categories: L.map(r => r.date.slice(0, 7)), tickLabels: L.map(r => ms(r.date.slice(0, 7))), unit: 'USD/tấn', digits: 1, zeroBase: false, time: true, height: 230, aria: 'Giá than', series: [{name: 'Than Úc', color: '#3d4653', kind: 'line', values: L.map(r => r.coal_au)}]}); },
    coal_cost: fuelVsFmp('coal'),
    coal_share: shareChart([['coal', 'Than', '#3d4653'], ['hydro', 'Thủy điện', '#2938A8']], 'Tỷ trọng than và thủy điện theo tháng'),
    hydro_share: shareChart([['hydro', 'Thủy điện', '#2938A8'], ['coal', 'Than', '#3d4653']], 'Tỷ trọng thủy điện theo mùa'),
    gas_out: seasonChart('gas', 'Khí & dầu (gồm LNG)', PAL.gas, '; khí & dầu gồm cả Nhơn Trạch 3&4 từ 01/2026'),
    gas_cost: host => { if (!FP) { host.innerHTML = gap('chưa nạp tham số nhiên liệu.').outerHTML; return; }
      const dom = (FP.GAS_USD + FP.FEE_USD) * FP.HR_GAS / 1e6 * FP.FX_QD, ceil = ceilingOf(/^Khí thiên nhiên/, 2026)[0];
      host.innerHTML = `<figure class="vz-fig"><figcaption><b>Một kWh điện khí nội: chi phí nhiên liệu, giá thị trường, trần khung giá</b><span>đ/kWh</span></figcaption>
        <p class="vz-take">Chi phí khí/kWh theo tham số khung giá ≈ ${nf(dom, 0)} đ, ${fmpLast && dom > fmpLast.fmp ? 'cao hơn' : 'thấp hơn'} FMP ${fmpLast ? ml(fmpLast.period) : ''}: phần bán ngoài Qc ${fmpLast && dom > fmpLast.fmp ? 'khó có lãi' : 'có biên dương'} khi giá khí ở mức này.</p>
        ${bars([{l: 'Chi phí khí/kWh (11,98 + 1,87 USD/MMBtu, QĐ 1882)', v: dom, c: PAL.gas}, ...(fmpLast ? [{l: `FMP ${ml(fmpLast.period)}`, v: fmpLast.fmp, c: '#861C52'}] : []), ...(fmpYtd ? [{l: `FMP bình quân ${fmpYtd.n} tháng`, v: fmpYtd.cur, c: '#C98FB0'}] : []), ...(ceil ? [{l: `Trần khung giá khí ${ceil.year} (${ceil.decision})`, v: ceil.ceiling, c: '#1D2678'}] : [])], 'đ/kWh')}
        <div class="source-note">Tham số QĐ 1882/QĐ-BCT (giá khí 11,98 USD/MMBtu, cước 1,87, suất hao 6.542,96 BTU/kWh, tỷ giá 26.378); NT2 công bố giá khí bình quân 9,908 USD/triệu BTU tháng 8/2026 — giá khí từng nhà máy khác tham số.</div></figure>`; },
    lng_price: host => { const L = rec('lng_jkm').slice(-260); host.innerHTML = card('Giá LNG JKM', 'USD/MMBtu · giá đóng cửa phiên, 1 năm', 'Nguồn: ICE (hợp đồng tương lai), cập nhật tự động; LNG Nhật bình quân tháng: World Bank.', jkm3 ? `JKM ${nf(jkm3.now, 2)} USD/MMBtu (${dm(jkm3.date)}), <b>${pc(jkm3.pct)}</b> trong ≈3 tháng.` : '');
      mount(host.querySelector('.vz-host'), {key: 'vz-jkm', categories: L.map(r => r.date), tickLabels: L.map(r => r.date.slice(8, 10) + '/' + r.date.slice(5, 7)), unit: 'USD/MMBtu', digits: 2, zeroBase: false, time: true, height: 230, aria: 'Giá JKM', series: [{name: 'JKM', color: PAL.lng, kind: 'line', values: L.map(r => r.value)}]}); },
    lng_buildup: host => {
      if (!FP) { host.innerHTML = gap('chưa nạp tham số nhiên liệu.').outerHTML; return; }
      const w = [...wb].reverse().find(r => fin(r.lng_japan)), f = fxLast?.[1]?.v, ceil = ceilingOf(/^LNG/, 2025)[0];
      if (!w || !f) { host.innerHTML = gap('thiếu giá LNG Nhật hoặc tỷ giá tháng.').outerHTML; return; }
      const gasP = w.lng_japan + FP.FEE_USD, cost = gasP * FP.HR_GAS / 1e6 * f, part = v => v / gasP * 100;
      host.innerHTML = `<figure class="vz-fig"><figcaption><b>Giá LNG đi vào chi phí một kWh như thế nào? (ước tính)</b><span>${ms(w.date.slice(0, 7))} · tỷ giá ${ms(fxLast[0])}</span></figcaption>
        <div class="vz-build"><div class="vz-stack" role="img" aria-label="Cấu thành giá khí đến nhà máy"><i style="width:${part(w.lng_japan)}%;background:#a35f00">LNG ${nf(w.lng_japan, 2)}</i><i style="width:${part(FP.FEE_USD)}%;background:#d9a54a">cước ${nf(FP.FEE_USD, 2)}</i></div>
          <div class="vz-eq"><span>= ${nf(gasP, 2)} USD/MMBtu đến nhà máy</span><span>× ${nf(FP.HR_GAS, 0)} BTU/kWh × ${nf(f, 0)} đ/USD</span><b>≈ ${nf(cost, 0)} đ/kWh nhiên liệu</b></div></div>
        ${bars([{l: 'Chi phí LNG/kWh (ước)', v: cost, c: PAL.lng}, ...(fmpLast ? [{l: `FMP ${ml(fmpLast.period)}`, v: fmpLast.fmp, c: '#861C52'}] : []), ...(ceil ? [{l: `Trần khung giá LNG ${ceil.year} (${ceil.decision})`, v: ceil.ceiling, c: '#1D2678'}] : [])], 'đ/kWh')}
        <p class="vz-take">Phí kho cảng, tái hóa khí và điều khoản bao tiêu của hợp đồng thực tế chưa công bố; cước dùng tham số khí nội QĐ 1882 nên chi phí thực có thể cao hơn.</p>
        <div class="source-note">LNG Nhật: World Bank; tham số: QĐ 1882/QĐ-BCT; trần LNG: QĐ 1313/QĐ-BCT (2025, khung 2026 chưa ban hành). Không phải giá nhiên liệu của Nhơn Trạch 3&4.</div></figure>`; },
    oni: host => { const L = oni.slice(-72); host.innerHTML = card('ONI — chỉ số El Niño / La Niña', '°C · trung bình trượt 3 tháng; ≥ +0,5 El Niño, ≤ −0,5 La Niña', 'Nguồn: NOAA CPC (ERSSTv5).', L.length ? `${L.at(-1).season} ${L.at(-1).year}: <b>${sg(L.at(-1).oni, 2)} °C</b>.` : '');
      mount(host.querySelector('.vz-host'), {key: 'vz-oni', categories: L.map(r => r.date.slice(0, 7)), tickLabels: L.map(r => r.season + ' ' + String(r.year).slice(2)), unit: '°C', digits: 2, zeroBase: true, time: true, height: 230, aria: 'ONI', series: [{name: 'ONI', color: '#b8443a', kind: 'bar', values: L.map(r => r.oni)}]}); },
    inflow: host => { const L = D.inflow.filter(x => x.med != null); host.innerHTML = card('Nước về các hồ so với trung bình 5 năm', '% · trung vị các hồ đủ số liệu, theo tháng', 'Nguồn: EVN hồ chứa (ảnh chụp 00h); tháng cần ≥80% ngày, nền ≥3 năm, ≥10 hồ.', L.length ? `${ml(L.at(-1).m)}: <b>${pc(L.at(-1).med, 0)}</b> (${L.at(-1).n} hồ).` : '');
      if (!L.length) { host.querySelector('.vz-host').replaceChildren(gap('chưa đủ hồ có số liệu.')); return; }
      mount(host.querySelector('.vz-host'), {key: 'vz-inflow', categories: L.map(x => x.m), tickLabels: L.map(x => ms(x.m)), unit: '%', digits: 0, zeroBase: true, time: true, height: 230, aria: 'Nước về so trung bình 5 năm', series: [{name: 'Trung vị lệch', color: '#2938A8', kind: 'bar', values: L.map(x => x.med)}]}); },
    ownership: host => { const A = window.POWER_HYDRO_ASSETS, rows = (A?.rows || []).filter(r => r.ticker && /xác minh/i.test(r.status));
      host.innerHTML = `<figure class="vz-fig"><figcaption><b>Hồ nào thuộc doanh nghiệp niêm yết?</b><span>${rows.length} hồ đã xác minh chủ sở hữu có mã · kiểm ${esc(A?.checked_at || '—')}</span></figcaption>
        <div class="vz-own">${rows.map(r => `<span><b>${esc(r.reservoir)}</b>${r.plant_mw ? ` ${nf(r.plant_mw, 0)} MW` : ''} → ${ctx.chip(r.ticker, r.owner)}${/một phần/.test(r.status) ? '<small>một phần</small>' : ''}</span>`).join('') || '<span class="muted">Chưa có dữ liệu sở hữu.</span>'}</div>
        <div class="source-note">Nguồn: bảng sở hữu hồ thủy điện (mỗi dòng có nguồn đã mở). Hồ trong dữ liệu EVN không mặc nhiên là tài sản doanh nghiệp niêm yết. Bản đồ mực nước từng hồ: <a href="?section=hydro#mt2" data-pp-go="hydro">Bức tranh ngành › Thủy văn</a>.</div></figure>`; },
    hydro_out: seasonChart('hydro', 'Thủy điện', '#2938A8'),
    wind_out: seasonChart('wind', 'Điện gió', PAL.wind),
    solar_out: seasonChart('solar', 'Điện mặt trời (trang trại + mái nhà)', PAL.solar, '; mái nhà là số EVN ước tính'),
    curtail: host => { const y = P.lastDay?.slice(0, 4), w = D.share.wind, s = D.share.solar;
      host.innerHTML = `<figure class="vz-fig"><figcaption><b>Tiềm năng → cắt giảm → thực phát</b><span>doanh thu chỉ tính trên thực phát</span></figcaption>
        <div class="vz-curt"><div class="vz-c1"><b>Sản lượng tiềm năng</b><small>theo gió/bức xạ và công suất lắp đặt · <em>chưa có dữ liệu</em></small></div><span aria-hidden="true">−</span>
        <div class="vz-c2"><b>Cắt giảm</b><small>NSMO giảm phát khi nghẽn lưới, dư nguồn · <em>chưa có dữ liệu công khai</em></small></div><span aria-hidden="true">=</span>
        <div class="vz-c3"><b>Thực phát</b><small>EVN · từ đầu năm ${esc(y || '')}: gió ${nf(w, 1)}%, mặt trời ${nf(s, 1)}% sản lượng hệ thống</small></div><span aria-hidden="true">×</span>
        <div class="vz-c4"><b>Giá hợp đồng</b><small>FIT / chuyển tiếp / khung giá / DPPA</small></div><span aria-hidden="true">=</span><div class="vz-c5"><b>Doanh thu</b><small>trước nợ vay</small></div></div>
        <div class="source-note">EVN · bản tin vận hành ngày. Cần thêm: sản lượng tiềm năng và sản lượng bị cắt giảm theo nhà máy (NSMO/EVN chưa công bố chuỗi công khai mà trang lấy được).</div></figure>`; },
    coal_nc: host => { const L = rec('coal_newcastle').slice(-260); host.innerHTML = card('Giá than Newcastle', 'USD/tấn · giá đóng cửa phiên, 1 năm', 'Nguồn: ICE (hợp đồng tương lai), cập nhật tự động.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-coalnc', categories: L.map(r => r.date), tickLabels: L.map(r => r.date.slice(8, 10) + '/' + r.date.slice(5, 7)), unit: 'USD/tấn', digits: 1, zeroBase: false, time: true, height: 230, aria: 'Giá than Newcastle', series: [{name: 'Newcastle', color: PAL.coal, kind: 'line', values: L.map(r => r.value)}]}); },
    coal_out: seasonChart('coal', 'Nhiệt điện than', PAL.coal),
    fmp_trend: host => { const L = fmp.slice(-36); host.innerHTML = card('Giá thị trường điện (FMP) theo tháng', 'đ/kWh · FMP = SMP + CAN', 'Nguồn: bản tin IR PGV. Chỉ áp dụng cho phần sản lượng thanh toán theo giá thị trường của nhà máy tham gia trực tiếp.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-fmp', categories: L.map(r => r.period), tickLabels: L.map(r => ms(r.period)), unit: 'đ/kWh', digits: 0, zeroBase: false, time: true, height: 230, aria: 'FMP theo tháng', series: [{name: 'FMP', color: PAL.commercial, kind: 'line', values: L.map(r => r.fmp)}]}); },
    gas_supply: host => { const g = ctx.O.gas_supply; if (!g) { host.remove(); return; }
      host.innerHTML = card('Nguồn cung khí: khí ẩm nội địa và LNG nhập khẩu', 'triệu m³ · theo năm', esc(g.source || ''), '');
      mount(host.querySelector('.vz-host'), {key: 'vz-gassup', categories: g.years.map((y, i) => g.confirmed[i] ? y : y + ' (kế hoạch)'), unit: 'triệu m³', digits: 0, zeroBase: true, time: false, height: 230, stackable: true, native: 'stack', aria: 'Nguồn cung khí',
        series: [{name: 'Khí ẩm nội địa', color: PAL.gas, kind: 'bar', values: g.values}, {name: 'LNG nhập khẩu', color: PAL.lng, kind: 'bar', values: g.lng}]}); },
    lng_wb: host => { const L = wb.filter(r => fin(r.lng_japan)).slice(-36); host.innerHTML = card('Giá LNG Nhật (World Bank)', 'USD/MMBtu · bình quân tháng · giá giao tại Nhật, không phải giá LNG giao tại Việt Nam', 'Nguồn: World Bank Pink Sheet.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-lngwb', categories: L.map(r => r.date.slice(0, 7)), tickLabels: L.map(r => ms(r.date.slice(0, 7))), unit: 'USD/MMBtu', digits: 2, zeroBase: false, time: true, height: 230, aria: 'Giá LNG Nhật', series: [{name: 'LNG Nhật', color: PAL.lng, kind: 'line', values: L.map(r => r.lng_japan)}]}); },
    lng_status: host => { const g = window.POWER_PLANT_SUMMARY?.types?.lng; if (!g) { host.remove(); return; }
      host.innerHTML = card('Nhiệt điện LNG theo trạng thái', 'MW · theo danh sách nhà máy (mục 0.4)', 'Nguồn: danh sách nhà máy, dự án theo QĐ 768/QĐ-TTg, chủ đầu tư, báo chí; công suất dự án là công suất thiết kế.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-lngst', categories: ['Đang vận hành', 'Đang xây dựng', 'Quy hoạch'], unit: 'MW', digits: 0, zeroBase: true, time: false, height: 230, aria: 'LNG theo trạng thái', series: [{name: 'Nhiệt điện LNG', color: PAL.lng, kind: 'bar', values: [g.op_mw, g.con_mw, g.plan_mw]}]}); },
    hydro_cap: host => { const g = window.POWER_PLANT_SUMMARY?.types?.hydro; if (!g) { host.remove(); return; }
      host.innerHTML = card('Thủy điện đang vận hành theo miền', 'MW · nhà máy từ 10 MW trong danh sách (mục 0.4)', 'Nguồn: OpenStreetMap, BCTN doanh nghiệp; miền theo vùng phục vụ của 3 tổng công ty điện lực EVN.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-hycap', categories: ['Miền Bắc', 'Miền Trung', 'Miền Nam'], unit: 'MW', digits: 0, zeroBase: true, time: false, height: 230, aria: 'Thủy điện theo miền', series: [{name: 'Đang vận hành', color: PAL.hydro, kind: 'bar', values: ['N', 'C', 'S'].map(r => g.region_op_mw[r])}]}); },
    wind_cap: host => { const g = window.POWER_PLANT_SUMMARY?.types?.wind; if (!g) { host.remove(); return; }
      host.innerHTML = card('Điện gió theo miền và trạng thái', 'MW · theo danh sách dự án (mục 0.4)', 'Nguồn: danh sách dự án điện gió (EVN, chủ đầu tư, báo chí); trạng thái xây dựng theo bảng EVN 31/10/2024 cho dự án chuyển tiếp.', '');
      mount(host.querySelector('.vz-host'), {key: 'vz-wcap', categories: ['Miền Bắc', 'Miền Trung', 'Miền Nam'], unit: 'MW', digits: 0, zeroBase: true, time: false, height: 230, stackable: true, native: 'stack', aria: 'Điện gió theo miền',
        series: [{name: 'Đang vận hành', color: PAL.wind, kind: 'bar', values: ['N', 'C', 'S'].map(r => g.region_op_mw[r])}, {name: 'Đang xây dựng', color: '#9fd3d1', kind: 'bar', values: ['N', 'C', 'S'].map(r => g.region_con_mw[r])}]}); },
    contract_wind: contract('wind'), contract_solar: contract('solar'),
    settlement: (host, tech) => settlement(host, ctx, tech)
  };
}

/* ===================== Bán điện: PPA, Qc, FMP, thanh toán ===================== */
function settlement(host, ctx, tech) {
  const {P, O} = ctx, {nf, esc, ml, fmpLast} = P;
  let qc = tech.qc ?? 80;
  host.innerHTML = `<figure class="vz-fig vz-settle"><figcaption><b>Một kWh được trả tiền thế nào?</b><span>minh họa cơ chế, không phải số của nhà máy cụ thể</span></figcaption>
    <svg class="vz-svg" viewBox="0 0 760 250" role="img" aria-label="Sơ đồ thanh toán: nhà máy, NSMO, EPTC">
      <defs><marker id="vzA-c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7a3fa0"/></marker><marker id="vzA-d" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d26a00"/></marker><marker id="vzA-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${tech.color}"/></marker></defs>
      <rect x="20" y="95" width="170" height="64" rx="10" class="vz-box" style="stroke:${tech.color}"/><text x="105" y="122" class="vz-t">Nhà máy</text><text x="105" y="142" class="vz-s">phát Q kWh</text>
      <rect x="300" y="14" width="170" height="60" rx="10" class="vz-box vz-dis"/><text x="385" y="40" class="vz-t">NSMO</text><text x="385" y="59" class="vz-s">điều độ · SMP, CAN → FMP</text>
      <rect x="300" y="178" width="170" height="60" rx="10" class="vz-box vz-com"/><text x="385" y="204" class="vz-t">EVN / EPTC</text><text x="385" y="223" class="vz-s">bên mua · thanh toán</text>
      <rect x="570" y="95" width="170" height="64" rx="10" class="vz-box"/><text x="655" y="122" class="vz-t">Lưới → khách hàng</text><text x="655" y="142" class="vz-s">điện năng</text>
      <path d="M190 127H566" class="vz-l-p" style="stroke:${tech.color}" marker-end="url(#vzA-p)"/><text x="380" y="120" class="vz-s">điện năng (luồng vật lý)</text>
      <path d="M330 74V91L190 108" class="vz-l-d" marker-end="url(#vzA-d)"/><text x="232" y="84" class="vz-s vz-sd">lệnh huy động</text>
      <path d="M440 74V176" class="vz-l-d" marker-end="url(#vzA-d)"/><text x="448" y="168" class="vz-s vz-sd" text-anchor="start">bảng kê thị trường</text>
      <path d="M300 208H110V163" class="vz-l-c" marker-end="url(#vzA-c)"/><text x="200" y="200" class="vz-s vz-sc">tiền điện hằng tháng</text>
    </svg>
    <div class="vz-qc"><label>Tỷ lệ Qc <input type="range" min="60" max="100" step="1" value="${qc}" aria-label="Tỷ lệ Qc"> <b data-qc>${qc}%</b></label>
      <div class="vz-qcbar" role="img" aria-label="Phân chia sản lượng theo cách thanh toán"><i data-a style="background:#1D2678"></i><i data-b style="background:#861C52"></i></div>
      <div class="vz-qcleg"><span><i style="background:#1D2678"></i>Phần Qc: trả theo giá PPA (hợp đồng sai khác với EPTC)</span><span><i style="background:#861C52"></i>Phần còn lại: trả theo FMP${fmpLast ? ` (${ml(fmpLast.period)}: ${nf(fmpLast.fmp, 0)} đ/kWh)` : ''}</span></div>
      <p class="vz-take">Mặc định: ${esc(String(tech.qc ?? '—'))}% (${esc(tech.stages.find(s => s.id === 'sell')?.kpi.match(/\(([^)]*)\)/)?.[1] || '')}). Qc càng cao, doanh thu càng ít phụ thuộc giá thị trường.</p></div>
    <details class="vz-mech"><summary>PPA · Qc · SMP · CAN · FMP nghĩa là gì?</summary>${O.mechanisms.filter(m => m.id !== 'DPPA').map(m => `<p><b>${esc(m.label)}:</b> ${esc(m.l1)}</p>`).join('')}<p class="muted">Doanh thu ≈ Qc × giá PPA + (Q − Qc) × FMP (xấp xỉ, bỏ qua điều chỉnh CAN, phí và sai lệch sản lượng). Chi tiết pháp lý: <a href="?policy=market#mt4" data-ov-policy="market">tab Policy › Điều độ & Thị trường</a>.</p></details></figure>`;
  const r = host.querySelector('input'), set = () => { qc = +r.value; host.querySelector('[data-qc]').textContent = qc + '%'; host.querySelector('[data-a]').style.width = qc + '%'; host.querySelector('[data-b]').style.width = (100 - qc) + '%'; host.querySelector('[data-a]').textContent = qc >= 12 ? `Qc ${qc}%` : ''; host.querySelector('[data-b]').textContent = 100 - qc >= 12 ? `thị trường ${100 - qc}%` : ''; };
  r.addEventListener('input', set); set();
}

/* ===================== Module 00 · bản đồ ngành (0.1) ===================== */
// 02/12/2026 theo yêu cầu người dùng: ba tầng (điều độ & quản lý · luồng vật lý · thương mại & dịch vụ), doanh nghiệp niêm yết gắn thẳng vào
// từng nút phát điện (mã lấy từ danh sách nhà máy đã rà ở mục 0.4, chỉ nhà máy đang vận hành, sở hữu trực tiếp). Nhập khẩu là nhánh nguồn cung
// riêng, không phải nhà máy. Gió, mặt trời đấu nối cả lưới phân phối; DPPA có hai dạng (qua lưới quốc gia, qua đường dây riêng).
const ROWS = [['import', 'Lào, Trung Quốc'], ['coal', 'Than nội & nhập khẩu'], ['gas', 'Khí mỏ trong nước'], ['lng', 'LNG nhập khẩu'], ['hydro', 'Nước về hồ'], ['wind', 'Gió'], ['solar', 'Bức xạ mặt trời']];
// 03/12/2026 theo yêu cầu người dùng: sơ đồ phủ toàn bộ chiều rộng khung (hệ toạ độ tính lại theo chiều rộng thật, không kéo giãn SVG),
// cột nhà máy rộng nhất (18% · 37% · 13% · 15% · 17%), bộ lọc luồng + nút đặt lại, highlight luồng khi rê chuột, chip "+N" mở popover.
// Nguyên nhân khoảng trắng hai bên trước đây: viewBox cố định 980 px kết hợp max-height của .ov-imap .vm-svg → SVG bị thu nhỏ vào giữa khung.
function map(host, ctx) {
  const {P, O, POL} = ctx, {nf, esc, CMP, PERIODS, fin} = P, D = data(ctx), T = Object.fromEntries(O.technologies.map(t => [t.id, t])), N = O.map_nodes;
  const SUM = window.POWER_PLANT_SUMMARY?.types || {};
  const h = 46, step = 52, y0 = 100, rowY = i => y0 + i * step, mid = i => rowY(i) + h / 2;
  const shareOf = id => id === 'wind' ? D.share.wind : id === 'solar' ? D.share.solar : id === 'import' ? CMP.ytd?.get('imports')?.shareCur : id === 'gas' ? CMP.ytd?.get('gas')?.shareCur : id === 'lng' ? null : CMP.ytd?.get(T[id]?.mix)?.shareCur;
  const shareTxt = id => id === 'lng' ? 'gộp trong nhóm khí (EVN không tách)' : id === 'gas' ? `khí, dầu & LNG ${nf(shareOf(id), 1)}% sản lượng` : `${nf(shareOf(id), 1)}% sản lượng`;
  const tks = id => (SUM[id]?.tickers || []).map(x => x.t);
  const TYPE_OF = {};
  ['coal', 'gas', 'lng', 'hydro', 'wind', 'solar'].forEach(id => (SUM[id]?.tickers || []).forEach(x => (TYPE_OF[x.t] ||= []).push({id, mw: x.mw})));
  const st = {off: new Set(), pin: null, on: null, W: 0};
  const PRE = 10, GAP = 22;
  // Chiều rộng cột theo tỷ lệ 18 · 37 · 13 · 15 · 17 (chưa tính khoảng cách); cột cuối nhận phần còn lại.
  const geo = W => { const U = W - 2 * PRE - 4 * GAP, r = k => Math.round(U * k), X = {src: PRE, srcW: r(.18), plW: r(.37), trW: r(.13), diW: r(.15)};
    X.pl = X.src + X.srcW + GAP; X.tr = X.pl + X.plW + GAP; X.di = X.tr + X.trW + GAP; X.us = X.di + X.diW + GAP; X.usW = W - PRE - X.us; return X; };
  const chipsSvg = (list, id, x, y, maxW) => { let cx = x, out = '', shown = 0; const CW = t => Math.round(t.length * 6.9 + 14), SP = 6, MORE = 40;
    for (const t of list) { const w = CW(t), rest = list.length - shown - 1; if (cx + w + (rest > 0 ? SP + MORE : 0) > x + maxW) break;
      out += `<g class="vm-chip" data-t="${esc(t)}" data-tech="${id}"><rect x="${cx}" y="${y}" width="${w}" height="16" rx="4"/><text x="${cx + w / 2}" y="${y + 11.5}">${esc(t)}</text></g>`; cx += w + SP; shown++; }
    if (list.length > shown) out += `<g class="vm-chip vm-more-chip" data-more="${id}" tabindex="0" role="button" aria-label="Xem đủ ${list.length} doanh nghiệp"><rect x="${cx}" y="${y}" width="${MORE}" height="16" rx="4"/><text x="${cx + MORE / 2}" y="${y + 11.5}">+${list.length - shown}</text></g>`;
    return out; };
  const box = (id, x, y, w, hh, t, s, cls = '', style = '') => {
    const lines = Array.isArray(s) ? s : s ? [s] : [], cx = x + w / 2, titleY = y + hh / 2 + 4 - lines.length * 7;
    return `<g class="vm-node ${cls}" data-node="${id}" tabindex="0" role="button" aria-label="${esc(t)}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="8" style="${style}"/><text x="${cx}" y="${titleY}" class="vm-t">${esc(t)}</text>${lines.map((line, i) => `<text x="${cx}" y="${titleY + 15 + i * 11}" class="vm-s">${esc(line)}</text>`).join('')}</g>`;
  };
  const arr = (d, cls, mk, style = '') => `<path d="${d}" class="${cls}" ${style ? `style="${style}"` : ''} marker-end="url(#vmA-${mk})"/>`;
  const lab = (x, y, t, cls, anchor = 'middle') => `<text x="${x}" y="${y}" class="vm-lab ${cls}" style="text-anchor:${anchor}">${esc(t)}</text>`;

  function svgFor(W) {
    const X = geo(W), plant = (id, i) => { const y = rowY(i), c = PAL[id];
      return `<g class="vm-node vm-plant" data-node="${id}" tabindex="0" role="button" aria-label="${esc(T[id].long)}"><rect x="${X.pl}" y="${y}" width="${X.plW}" height="${h}" rx="8" style="stroke:${c};fill:color-mix(in srgb,${c} 8%,var(--card,#fff))"/>
        <text x="${X.pl + 14}" y="${y + 18}" class="vm-t vm-tl">${esc(T[id].long)}</text><text x="${X.pl + X.plW - 14}" y="${y + 18}" class="vm-s vm-sr">${esc(shareTxt(id))}</text>${chipsSvg(tks(id), id, X.pl + 14, y + 25, X.plW - 28)}</g>`; };
    const PB = rowY(6) + h, yPriv = PB + 14, yC = PB + 40, hC = 48, laneA = yC + hC + 12, laneB = laneA + 14, yE = laneB + 20, H = yE + 50;
    const trB = rowY(4) + h, trMidX = X.tr + X.trW / 2, diMidX = X.di + X.diW / 2, plMidX = X.pl + X.plW / 2;
    const hd = rowY(0) - 8, tipY = rowY(0) - 22;
    const moitW = Math.max(230, Math.round(X.plW * .46)), nsX = X.pl + Math.round(X.plW * .56), q1 = X.pl + 40, q2 = nsX + 40, q3 = X.tr + X.trW - 12;
    // tầng 3: ba ô trong cột nhà máy, ô thu tiền điện dưới cột phân phối
    const gW = 10, dW = Math.round(X.plW * .27), sW = Math.round(X.plW * .30), eW = X.plW - dW - sW - 2 * gW, dX = X.pl, sX = dX + dW + gW, eX = sX + sW + gW;
    const pcX = X.di, pcW = X.diW, ux = X.us + Math.round(X.usW * .35), ex = eX + Math.round(eW / 2);
    const defs = [['p', '#5b6378'], ['c', PAL.commercial], ['d', PAL.dispatch], ['e', PAL.infra]].map(([k, c]) => `<marker id="vmA-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('');
    const rows = ROWS.map(([id, src], i) => `<g class="vm-row" data-tech="${id}">${box(id, X.src, rowY(i), X.srcW, h, src, '', 'vm-src', `stroke:${PAL[id]}`)}${id === 'import'
      ? `${arr(`M${X.src + X.srcW} ${mid(i)}H${X.tr - 4}`, 'vm-l-p', 'p', `stroke:${PAL.import}`)}${lab((X.src + X.srcW + X.tr) / 2, mid(i) - 6, `Nhập khẩu điện · ${nf(shareOf('import'), 1)}% sản lượng · đấu nối thẳng lưới`, 'vm-lp')}`
      : `${plant(id, i)}${arr(`M${X.src + X.srcW} ${mid(i)}H${X.pl - 4}`, 'vm-l-p', 'p', `stroke:${PAL[id]}`)}${i <= 4 ? arr(`M${X.pl + X.plW} ${mid(i)}H${X.tr - 4}`, 'vm-l-p', 'p', `stroke:${PAL[id]}`) : arr(`M${X.pl + X.plW} ${mid(i)}H${X.di - 4}`, 'vm-l-p', 'p', `stroke:${PAL[id]}`)}${id === 'wind' ? `${arr(`M${X.pl + X.plW + GAP / 2} ${mid(5)}V${trB + 4}`, 'vm-l-p vm-thin', 'p', `stroke:${PAL.wind}`)}${lab(X.pl + X.plW + GAP / 2 + 6, trB + 18, '220 kV', 'vm-lp', 'start')}` : ''}`}</g>`).join('');
    return `<svg class="vm-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Sơ đồ ngành điện Việt Nam: điều độ, luồng vật lý, thương mại">
    <defs>${defs}</defs>
    <g class="vm-layer vm-dis">
      ${box('moit', X.pl, 8, moitW, 44, N.moit.t, ['Quy hoạch · khung pháp lý', 'Cơ chế giá'], 'vm-dis')}${box('nsmo', nsX, 8, X.tr + X.trW - nsX, 44, 'NSMO', 'điều độ hệ thống · vận hành thị trường điện', 'vm-dis')}
      ${arr(`M${X.pl + moitW} 30H${nsX - 4}`, 'vm-l-d', 'd')}${arr(`M${q1} 52V${tipY}`, 'vm-l-d', 'd')}${lab(q1 + 8, 68, 'quy hoạch · khung giá', 'vm-ld', 'start')}
      ${arr(`M${q2} 52V${tipY}`, 'vm-l-d', 'd')}${lab(q2 + 8, 68, 'lệnh huy động', 'vm-ld', 'start')}${arr(`M${q3} 52V${tipY}`, 'vm-l-d', 'd')}${lab(q3 - 8, 68, 'vận hành hệ thống', 'vm-ld', 'end')}</g>
    <text x="${X.src + X.srcW / 2}" y="${hd}" class="vm-col">Nguồn đầu vào</text><text x="${plMidX}" y="${hd}" class="vm-col">Nhà máy phát điện · doanh nghiệp niêm yết</text>
    <text x="${trMidX}" y="${hd}" class="vm-col">Truyền tải</text><text x="${diMidX}" y="${hd}" class="vm-col">Phân phối</text><text x="${X.us + X.usW / 2}" y="${hd}" class="vm-col">Khách hàng</text>
    <g class="vm-layer vm-phy">
      ${rows}
      <g class="vm-down">${lab(X.tr + 2, mid(6) - 6, '110 kV trở xuống', 'vm-lp', 'start')}
        ${box('trans', X.tr, rowY(0), X.trW, trB - rowY(0), 'EVNNPT', '500/220 kV', 'vm-grid')}${box('dist', X.di, rowY(0), X.diW, PB - rowY(0), 'Điện lực', '≤110 kV', 'vm-grid')}${box('user', X.us, rowY(0), X.usW, PB - rowY(0), 'Khách hàng', 'sản xuất · sinh hoạt', 'vm-grid')}
        ${arr(`M${X.tr + X.trW} ${mid(2)}H${X.di - 4}`, 'vm-l-p vm-thick', 'p')}${arr(`M${X.di + X.diW} ${mid(3)}H${X.us - 4}`, 'vm-l-p vm-thick', 'p')}</g>
      <g class="vm-priv-g">${arr(`M${X.pl + X.plW - 40} ${PB}V${yPriv}H${X.us + 18}V${PB + 4}`, 'vm-l-p vm-priv', 'p', `stroke:${PAL.solar}`)}${lab(X.tr + 4, yPriv - 4, 'đường dây kết nối riêng (DPPA)', 'vm-lp', 'start')}</g></g>
    <g class="vm-layer vm-com">
      ${box('dppa', dX, yC, dW, hC, 'DPPA', ['Qua lưới', 'Qua đường dây riêng'], 'vm-com')}${box('settle', sX, yC, sW, hC, 'Thị trường điện', 'SMP, CAN → FMP', 'vm-com')}${box('eptc', eX, yC, eW, hC, 'EVN / EPTC', ['Mua buôn', 'Hợp đồng PPA'], 'vm-com')}
      ${box('pc', pcX, yC, pcW, hC, 'Thu tiền điện', 'tổng công ty điện lực', 'vm-com')}
      ${arr(`M${dX + dW / 2} ${yC}V${PB + 4}`, 'vm-l-c', 'c')}${arr(`M${sX + sW / 2} ${yC}V${PB + 4}`, 'vm-l-c', 'c')}${arr(`M${ex} ${yC}V${PB + 4}`, 'vm-l-c', 'c')}${lab(ex + 8, yC - 8, 'thanh toán PPA', 'vm-lc', 'start')}
      ${arr(`M${ux} ${PB}V${yC + hC / 2}H${pcX + pcW + 4}`, 'vm-l-c', 'c')}${lab(ux + 8, yC + hC / 2 - 6, 'tiền điện', 'vm-lc', 'start')}
      ${arr(`M${pcX + 16} ${yC + hC}V${laneA}H${ex - 12}V${yC + hC + 4}`, 'vm-l-c', 'c')}${lab((pcX + ex) / 2, laneA - 4, 'tiền mua buôn', 'vm-lc')}
      ${arr(`M${dX + 30} ${yC + hC}V${laneB}H${X.us + X.usW - 14}V${PB + 4}`, 'vm-l-c', 'c')}${lab(X.us + X.usW - 20, laneB - 4, 'hợp đồng DPPA với khách hàng lớn', 'vm-lc', 'end')}</g>
    <g class="vm-layer vm-epc">${box('epc', X.pl, yE, X.di + X.diW - X.pl, 36, 'EPC – Tư vấn – Xây lắp – Thiết bị điện', 'PC1 · TV2 · TV3 · TV4 · GEX · GEE · hỗ trợ phát triển, vận hành tài sản điện', 'vm-epc')}
      ${[plMidX, trMidX, diMidX].map((x, k) => `${arr(`M${x} ${yE}V${yE - 9}`, 'vm-l-e', 'e')}${lab(x + 6, yE - 2, ['nhà máy', 'truyền tải', 'phân phối'][k], 'vm-le', 'start')}`).join('')}</g>
  </svg>`;
  }

  const per = PERIODS?.ytd?.name ? `Tỷ trọng sản lượng ${PERIODS.ytd.name} (EVN, cùng ngày đối chiếu với mục 0.3)` : '';
  host.innerHTML = `<div class="vm-ctl" role="group" aria-label="Lớp luồng">${Object.entries(FLOW).map(([k, v]) => `<button type="button" data-layer="${k}" aria-pressed="true"><i class="vm-k-${k}"></i>${v[0]}<small>${v[1]}</small></button>`).join('')}<button type="button" class="vm-reset" title="Bật lại cả ba luồng và bỏ chọn">Đặt lại</button>${per ? `<span class="vm-per">${esc(per)}</span>` : ''}</div>
    <div class="vm-wrap"><div class="vm-scroll"></div><div class="vm-pop" hidden></div><div class="vm-tip" hidden></div></div><div class="vm-detail" aria-live="polite"><span class="muted">Bấm một khâu để xem vai trò; bấm một loại hình phát điện để mở chuỗi giá trị chi tiết (mục 0.2). Rê chuột để làm nổi luồng liên quan; Esc để bỏ chọn.</span></div>`;
  const scroll = host.querySelector('.vm-scroll'), wrap = host.querySelector('.vm-wrap'), det = host.querySelector('.vm-detail'), pop = host.querySelector('.vm-pop'), tip = host.querySelector('.vm-tip');
  let s = null;

  // ---- Highlight luồng: rê chuột (tạm) hoặc bấm (ghim) ----
  const FOCUS = ['vm-focus', 'vm-focus-t', 'vm-focus-d', 'vm-focus-c'];
  const clearHl = () => { if (!s) return; s.classList.remove(...FOCUS); s.querySelectorAll('.hl').forEach(n => n.classList.remove('hl')); };
  const applyHl = k => { clearHl(); if (!s || !k) return;
    if (k.tech) { s.classList.add('vm-focus'); s.querySelector(`.vm-row[data-tech="${k.tech}"]`)?.classList.add('hl'); s.querySelectorAll(`.vm-node[data-node="${k.tech}"]`).forEach(n => n.classList.add('hl')); }
    else if (k.t) { s.classList.add('vm-focus', 'vm-focus-t'); s.querySelectorAll(`.vm-chip[data-t="${k.t}"]`).forEach(c => { c.classList.add('hl'); c.closest('.vm-row')?.classList.add('hl'); }); }
    else if (k.layer === 'dispatch') s.classList.add('vm-focus-d');
    else if (k.layer === 'commercial') s.classList.add('vm-focus-c'); };
  const keyOf = el => { const c = el.closest('.vm-chip'); if (c?.dataset.t) return {t: c.dataset.t};
    const n = el.closest('.vm-node'); if (!n) return null; const id = n.dataset.node;
    if (T[id] || id === 'import') return {tech: id}; if (id === 'moit' || id === 'nsmo') return {layer: 'dispatch'}; if (['eptc', 'settle', 'dppa', 'pc'].includes(id)) return {layer: 'commercial'}; return null; };
  const hideTip = () => { tip.hidden = true; };
  const showTip = chip => { const t = chip.dataset.t, types = (TYPE_OF[t] || []).map(x => `${esc(T[x.id].long)}${fin(x.mw) ? ` ${nf(x.mw, 0)} MW` : ''}`);
    tip.innerHTML = `<b>${esc(t)}</b>${types.length ? `<span>${types.join('<br>')}</span>` : ''}`; tip.hidden = false;
    const wr = wrap.getBoundingClientRect(), cr = chip.getBoundingClientRect(); tip.style.left = Math.max(4, Math.min(cr.left - wr.left, wr.width - tip.offsetWidth - 4)) + 'px'; tip.style.top = (cr.top - wr.top - tip.offsetHeight - 6) + 'px'; };
  const hidePop = () => { pop.hidden = true; };
  const showPop = id => { const g = SUM[id], list = g?.tickers || [], more = host.querySelector(`.vm-more-chip[data-more="${id}"]`); if (!list.length || !more) return;
    pop.innerHTML = `<div class="vm-pop-h"><b>${esc(T[id].long)}</b><span>${list.length} doanh nghiệp niêm yết</span><button type="button" class="vm-pop-x" aria-label="Đóng">×</button></div><div class="vm-pop-b">${list.map(x => `${ctx.chip(x.t, `${x.t}: ${nf(x.mw, 0)} MW ${T[id].long.toLowerCase()}`)}`).join('')}</div>`; pop.hidden = false;
    const wr = wrap.getBoundingClientRect(), cr = more.getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(cr.left - wr.left - 8, wr.width - pop.offsetWidth - 4)) + 'px'; pop.style.top = (cr.bottom - wr.top + 6) + 'px';
    pop.querySelector('.vm-pop-x').addEventListener('click', hidePop); };
  const releaseAll = () => { st.pin = null; st.on = null; hidePop(); hideTip(); if (s) { s.querySelectorAll('.vm-node.on').forEach(n => n.classList.remove('on')); } applyHl(null); };

  function render(W) {
    st.W = W; scroll.innerHTML = svgFor(W); s = scroll.querySelector('svg');
    [...st.off].forEach(k => s.classList.add('vm-off-' + k));
    s.querySelectorAll('.vm-node').forEach(n => n.classList.toggle('on', n.dataset.node === st.on));
    applyHl(st.pin);
  }
  // Chiều rộng vẽ = chiều rộng thật của khung (tối thiểu 980; hẹp hơn thì cuộn ngang trong khung). Khung ẩn (tab chưa mở) có clientWidth 0: vẽ tạm 1280, vẽ lại khi hiện ra.
  const width = () => { const cw = Math.floor(scroll.clientWidth || 0); return cw ? Math.min(2400, Math.max(980, cw)) : 1280; };
  const fit = () => { if (!host.isConnected || !scroll.clientWidth) return; const w = width(); if (Math.abs(w - st.W) >= 6) { hidePop(); hideTip(); render(w); } };
  render(width());
  if (window.ResizeObserver) new ResizeObserver(fit).observe(scroll);
  if (window.IntersectionObserver) new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) fit(); }).observe(wrap);
  addEventListener('resize', fit); [600, 1800, 4000].forEach(ms => setTimeout(fit, ms));

  host.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); on ? st.off.delete(b.dataset.layer) : st.off.add(b.dataset.layer); s.classList.toggle('vm-off-' + b.dataset.layer, !on); }));
  host.querySelector('.vm-reset').addEventListener('click', () => { st.off.clear(); host.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', 'true')); FLOW_KEYS.forEach(k => s.classList.remove('vm-off-' + k)); releaseAll(); det.innerHTML = '<span class="muted">Bấm một khâu để xem vai trò; bấm một loại hình phát điện để mở chuỗi giá trị chi tiết (mục 0.2). Rê chuột để làm nổi luồng liên quan; Esc để bỏ chọn.</span>'; });
  const FLOW_KEYS = Object.keys(FLOW);
  const EXTRA = {
    settle: {t: 'Thị trường điện', d: 'Nhà máy tham gia trực tiếp thị trường điện chào giá; NSMO tính giá thị trường (SMP) và giá công suất (CAN), FMP = SMP + CAN. Phần sản lượng hợp đồng (Qc) thanh toán theo hợp đồng sai khác với EVN/EPTC, phần còn lại theo giá thị trường. Nhà máy BOT, thủy điện chiến lược đa mục tiêu, điện gió và mặt trời hưởng giá FIT không chào giá trực tiếp: thanh toán theo PPA.'}
  };
  const pick = id => {
    st.on = id; s.querySelectorAll('.vm-node').forEach(n => n.classList.toggle('on', n.dataset.node === id));
    const t = T[id];
    if (t) { const g = SUM[id]; det.innerHTML = `<div class="vm-dh" style="--c:${PAL[id]}"><b>${esc(t.long)}</b><span>${esc(t.source)} · ${esc(shareTxt(id))}${g ? ` · ${nf(g.op_mw, 0)} MW đang vận hành trong danh sách nhà máy` : ''}</span></div>
      <p>${tks(id).map(x => ctx.chip(x)).join(' ') || '<span class="muted">Không có doanh nghiệp niêm yết sở hữu trực tiếp.</span>'}</p><a class="ov-more" href="?ov=tech&t=${id}#mt1" data-ov-tech="${id}">Mở chuỗi giá trị ${esc(t.long.toLowerCase())} →</a>`; return; }
    const n = EXTRA[id] || N[id] || (id === 'import' ? N.import : null); if (!n) return;
    const dp = id === 'dppa' && (POL.dppa?.models || []).length ? `<div class="vz-dppa">${POL.dppa.models.map(m => `<div><b>DPPA ${esc(m.title.toLowerCase())}</b><div class="vz-mini">${m.flow.map((f, i) => `${i ? '<span aria-hidden="true">→</span>' : ''}<em>${esc(f.t)}${f.d ? `<small>${esc(f.d)}</small>` : ''}</em>`).join('')}</div></div>`).join('')}</div>` : '';
    const tk = id === 'epc' ? ['PC1', 'TV2', 'TV3', 'TV4', 'GEX', 'GEE'] : n.tickers;
    det.innerHTML = `<div class="vm-dh"><b>${esc(n.t)}</b></div><p>${esc(n.d)}</p>${dp}${tk ? `<p>${tk.map(x => ctx.chip(x)).join(' ')}</p>` : ''}`;
  };
  // Rê chuột: làm nổi tạm (bị bỏ qua khi đã ghim); chip "+N" mở popover; bấm nút/loại hình ghim highlight và mở chi tiết.
  wrap.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const chip = e.target.closest('.vm-chip[data-t]'); if (chip) showTip(chip); else hideTip(); if (st.pin) return; applyHl(keyOf(e.target)); });
  wrap.addEventListener('pointerleave', () => { hideTip(); if (!st.pin) applyHl(null); });
  wrap.addEventListener('click', e => {
    const more = e.target.closest('.vm-more-chip'); if (more) { e.stopPropagation(); pop.hidden ? showPop(more.dataset.more) : hidePop(); return; }
    if (e.target.closest('.vm-pop')) return; hidePop();
    const n = e.target.closest('.vm-node'), c = e.target.closest('.vm-chip');
    if (!n && !c) { if (st.pin || st.on) releaseAll(); return; }
    const k = keyOf(e.target); st.pin = k; applyHl(k); if (n) pick(n.dataset.node);
  });
  wrap.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.vm-more-chip')) { e.preventDefault(); showPop(e.target.closest('.vm-more-chip').dataset.more); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.vm-node')) { e.preventDefault(); const n = e.target.closest('.vm-node'), k = keyOf(n); st.pin = k; applyHl(k); pick(n.dataset.node); } });
  const outside = e => { if (!host.isConnected) { document.removeEventListener('click', outside, true); document.removeEventListener('keydown', esc2, true); return; } if (!host.contains(e.target) && (st.pin || st.on || !pop.hidden)) releaseAll(); };
  const esc2 = e => { if (e.key === 'Escape' && (st.pin || st.on || !pop.hidden)) releaseAll(); };
  document.addEventListener('click', outside, true); document.addEventListener('keydown', esc2, true);
}

/* ===================== Module 01 · chuỗi giá trị theo công nghệ (0.2) ===================== */
// 02/12/2026: bốn công đoạn Nguồn đầu vào → Sản xuất điện → Huy động → Bán điện & thanh toán; bấm công đoạn đổi ô số và biểu đồ bên dưới.
// Chỉ dựng chỉ tiêu có dữ liệu; công đoạn chưa có chuỗi công khai hiện mờ, không bấm được. Không văn bản phân tích, không thanh kéo giả định.
const STAGES = [['in', 'Nguồn đầu vào'], ['make', 'Sản xuất điện'], ['run', 'Huy động'], ['sell', 'Bán điện & thanh toán']];
function tech(host, ctx, id0, stage0) {
  const {P, O, POL} = ctx, {nf, pc, sg, esc, dm, ml, ms, CMP, PERIODS, rec, fin, fmp, fmpLast, fmpLy, fmpYtd, coal3, jkm3, oni} = P, D = data(ctx), C = charts(ctx, D);
  const FP = window.POWER_FUEL_PARAMS || {}, SUM = window.POWER_PLANT_SUMMARY?.types || {}, wb = rec('wb_energy_monthly');
  const fxm = window.POWER_FX_MONTHLY ? window.POWER_FX_MONTHLY() : new Map(), fxLast = [...fxm.entries()].sort((a, b) => a[0].localeCompare(b[0])).at(-1);
  const cap = P.glob ? P.glob('capItems') : null, capOf = i => cap?.[i]?.[1];
  const wbLast = f => [...wb].reverse().find(r => fin(r[f]));
  const K = (l, v, u, s) => v == null || v === '—' || v === 'N/A' ? null : {l, v, u, s};
  const Y = CMP.ytd?.ok ? CMP.ytd : null, Q = CMP.q?.ok ? CMP.q : null;
  const share = k => K('Tỷ trọng sản lượng', nf(Y?.get(k)?.shareCur, 1), '%', PERIODS.ytd?.name);
  const out = k => { const x = Y?.get(k); return K('Sản lượng', x ? nf(x.cur / 1000, 2) : null, 'tỷ kWh', PERIODS.ytd?.name + ' · ' + pc(x?.yoy) + ' so cùng kỳ'); };
  const yoy3 = k => K('3 tháng so cùng kỳ', pc(Q?.get(k)?.yoy), '', PERIODS.q?.name);
  const cf = (gwh, mw, days, note) => fin(gwh) && fin(mw) && mw > 0 && days ? K('Hệ số công suất (ước)', nf(gwh * 1000 / (mw * 24 * days) * 100, 1), '%', note) : null;
  const fmpK = [K('FMP', nf(fmpLast?.fmp, 0), 'đ/kWh', fmpLast ? ml(fmpLast.period) : ''), K('FMP so cùng kỳ', fmpLast && fmpLy ? pc((fmpLast.fmp / fmpLy.fmp - 1) * 100) : null, '', fmpLast ? ml(fmpLast.period) : ''),
    K('FMP bình quân từ đầu năm', fmpYtd ? nf(fmpYtd.cur, 0) : null, 'đ/kWh', fmpYtd ? fmpYtd.n + ' tháng' : '')];
  const fx = fxLast?.[1]?.v, coalCost = () => { const w = wbLast('coal_au'), f = w && fxm.get(w.date.slice(0, 7))?.v; return w && f && FP.HR_COAL ? [w.coal_au * f / 1000 * FP.HR_COAL / FP.HHV_NC, w.date.slice(0, 7)] : null; };
  const lngCost = () => { const w = wbLast('lng_japan'), f = w && fxm.get(w.date.slice(0, 7))?.v; return w && f && FP.HR_GAS ? [(w.lng_japan + FP.FEE_USD) * FP.HR_GAS / 1e6 * f, w.date.slice(0, 7)] : null; };
  const domCoal = FP.COAL_DOM ? FP.COAL_DOM / 1000 * FP.HR_COAL / FP.HHV_DOM : null, domGas = FP.GAS_USD ? (FP.GAS_USD + FP.FEE_USD) * FP.HR_GAS / 1e6 * FP.FX_QD : null;
  const S = id => SUM[id] || {};
  const reYtd = k => { const v = k === 'wind' ? D.ytdWind : D.ytdSolar; return v; };
  const CFG = {
    coal: {in: {sub: 'Than nội (TKV), than nhập', k: [coal3 && K('Than Newcastle', nf(coal3.now, 1), 'USD/tấn', `${dm(coal3.date)} · ${pc(coal3.pct)} 3 tháng`), K('Than Úc (World Bank)', nf(wbLast('coal_au')?.coal_au, 1), 'USD/tấn', wbLast('coal_au') ? ms(wbLast('coal_au').date.slice(0, 7)) : ''), K('Than nội (mốc khung giá)', nf(FP.COAL_DOM, 0), 'đ/tấn', 'tham số 2026'), K('Nhiệt trị than nhập (tham số)', nf(FP.HHV_NC, 0), 'kcal/kg', 'QĐ 1692/QĐ-BCT')], c: ['coal_price', 'coal_nc']},
      make: {sub: 'Lò hơi, tua bin', k: [K('Suất hao nhiệt (tham số)', nf(FP.HR_COAL, 1), 'kcal/kWh', 'QĐ 1692/QĐ-BCT'), coalCost() && K('Chi phí than nhập/kWh (ước)', nf(coalCost()[0], 0), 'đ/kWh', ms(coalCost()[1])), K('Chi phí than nội/kWh (ước)', nf(domCoal, 0), 'đ/kWh', 'mốc 2026')], c: ['coal_cost']},
      run: {sub: 'NSMO huy động theo bản chào', k: [share('coal'), out('coal'), yoy3('coal'), cf(Y?.get('coal')?.cur, capOf(0), Y?.n, 'công suất đặt EVN cuối 2025')], c: ['coal_out', 'coal_share']},
      sell: {sub: 'PPA, Qc + thị trường', k: [...fmpK, K('Qc tham chiếu', CFG_QC('coal'), '%', 'tỷ lệ sản lượng hợp đồng')], c: ['fmp_trend']}},
    gas: {in: {sub: 'Khí mỏ Nam Côn Sơn, Cửu Long, PM3-CAA', k: [K('Giá khí (tham số khung giá)', nf(FP.GAS_USD, 2), 'USD/MMBtu', 'QĐ 1882/QĐ-BCT'), K('Cước vận chuyển (tham số)', nf(FP.FEE_USD, 2), 'USD/MMBtu', 'QĐ 1882/QĐ-BCT'), ...gasSupplyK()], c: ['gas_supply']},
      make: {sub: 'Tua bin khí chu trình hỗn hợp', k: [K('Suất hao nhiệt (tham số)', nf(FP.HR_GAS, 0), 'BTU/kWh', 'QĐ 1882/QĐ-BCT'), K('Chi phí khí/kWh (ước)', nf(domGas, 0), 'đ/kWh', 'theo tham số khung giá')], c: ['gas_cost']},
      run: {sub: 'NSMO huy động', k: [share('gas'), out('gas'), yoy3('gas'), K('Công suất trong danh sách', nf(S('gas').op_mw, 0), 'MW', 'đang vận hành')], c: ['gas_out']},
      sell: {sub: 'PPA, Qc + thị trường', k: [...fmpK, K('Qc tham chiếu', CFG_QC('gas'), '%', 'tỷ lệ sản lượng hợp đồng')], c: ['fmp_trend']}},
    lng: {in: {sub: 'LNG nhập khẩu', k: [jkm3 && K('LNG JKM (quốc tế)', nf(jkm3.now, 2), 'USD/MMBtu', `${dm(jkm3.date)} · ${pc(jkm3.pct)} 3 tháng`), K('LNG Nhật (World Bank)', nf(wbLast('lng_japan')?.lng_japan, 2), 'USD/MMBtu', wbLast('lng_japan') ? ms(wbLast('lng_japan').date.slice(0, 7)) : ''), K('Tỷ giá', nf(fx, 0), 'VND/USD', fxLast ? ms(fxLast[0]) : '')], c: ['lng_price', 'lng_wb']},
      make: {sub: 'Tái hóa khí → tua bin', k: [lngCost() && K('Chi phí LNG/kWh (ước)', nf(lngCost()[0], 0), 'đ/kWh', ms(lngCost()[1])), K('Cước, tái hóa (tham số khí nội)', nf(FP.FEE_USD, 2), 'USD/MMBtu', 'QĐ 1882/QĐ-BCT'), K('Suất hao nhiệt (tham số)', nf(FP.HR_GAS, 0), 'BTU/kWh', '')], c: ['lng_buildup']},
      run: {sub: 'NSMO huy động', k: [K('Công suất vận hành', nf(S('lng').op_mw, 0), 'MW', 'Nhơn Trạch 3&4'), K('Đang xây dựng', nf(S('lng').con_mw, 0), 'MW', 'danh sách dự án'), share('gas')].map(x => x && x.l === 'Tỷ trọng sản lượng' ? {...x, l: 'Tỷ trọng khí, dầu & LNG', s: (x.s || '') + ' · EVN gộp'} : x), c: ['gas_out', 'lng_status']},
      sell: {sub: 'PPA, cơ chế giá LNG', k: [...fmpK.slice(0, 2), K('Trần khung giá LNG', nf((POL.price_frameworks || []).find(f => /^LNG/.test(f.label))?.ceiling, 0), 'đ/kWh', (POL.price_frameworks || []).find(f => /^LNG/.test(f.label))?.decision)], c: ['fmp_trend']}},
    hydro: {in: {sub: 'Mưa, nước về hồ', k: [oni?.length && K('ONI', sg(oni.at(-1).oni, 2), '°C', oni.at(-1).season + ' ' + oni.at(-1).year), D.inflow.filter(x => x.med != null).at(-1) && K('Nước về so TB 5 năm', pc(D.inflow.filter(x => x.med != null).at(-1).med, 0), '', ml(D.inflow.filter(x => x.med != null).at(-1).m))], c: ['oni', 'inflow']},
      make: {sub: 'Hồ chứa, tua bin', k: [K('Công suất đặt (EVN)', nf(capOf(1), 0), 'MW', 'cuối 2025'), K('Nhà máy từ 10 MW trong danh sách', nf(S('hydro').n_op, 0), '', nf(S('hydro').op_mw, 0) + ' MW')], c: ['hydro_cap']},
      run: {sub: 'Điều tiết hồ, NSMO huy động', k: [share('hydro'), out('hydro'), yoy3('hydro'), cf(Y?.get('hydro')?.cur, capOf(1), Y?.n, 'công suất đặt EVN cuối 2025')], c: ['hydro_out', 'hydro_share']},
      sell: {sub: 'PPA, Qc + thị trường', k: [...fmpK, K('Qc tham chiếu', CFG_QC('hydro'), '%', 'tỷ lệ sản lượng hợp đồng')], c: ['fmp_trend']}},
    wind: {in: {sub: 'Tốc độ gió', k: [], c: []},
      make: {sub: 'Tua bin gió', k: [K('Đang vận hành', nf(S('wind').op_mw, 0), 'MW', S('wind').n_op + ' dự án trong danh sách'), K('Đang xây dựng', nf(S('wind').con_mw, 0), 'MW', 'danh sách dự án')], c: ['wind_cap']},
      run: {sub: 'Thực phát sau cắt giảm', k: [K('Tỷ trọng sản lượng', nf(D.share.wind, 1), '%', PERIODS.ytd?.name)], c: ['wind_out']},
      sell: {sub: 'FIT, giá chuyển tiếp, DPPA', k: [K('FIT gió đất liền', '8,5', 'US cent/kWh', 'QĐ 39/2018'), K('FIT gió trên biển', '9,8', 'US cent/kWh', 'QĐ 39/2018')], c: ['contract_wind']}},
    solar: {in: {sub: 'Bức xạ mặt trời', k: [], c: []},
      make: {sub: 'Tấm pin, inverter', k: [], c: []},
      run: {sub: 'Thực phát sau cắt giảm', k: [K('Tỷ trọng sản lượng', nf(D.share.solar, 1), '%', PERIODS.ytd?.name + ' · trang trại + mái nhà')], c: ['solar_out']},
      sell: {sub: 'FIT, giá chuyển tiếp, DPPA', k: [K('FIT mặt đất (FIT1)', '9,35', 'US cent/kWh', 'QĐ 11/2017'), K('FIT mặt đất (FIT2)', '7,09', 'US cent/kWh', 'QĐ 13/2020')], c: ['contract_solar']}}
  };
  function CFG_QC(id) { const t = O.technologies.find(x => x.id === id); return t?.qc != null ? nf(t.qc, 0) : null; }
  function gasSupplyK() { const g = O.gas_supply; if (!g) return []; const i = g.values.map((v, k) => [v, k]).filter(x => g.confirmed[x[1]] && fin(x[0])).at(-1); return i ? [K('Khí ẩm nội địa (PV GAS)', nf(i[0], 0), 'triệu m³', g.years[i[1]])] : []; }
  host.innerHTML = `<div class="vt-sel" role="tablist" aria-label="Công nghệ phát điện">${O.technologies.map(t => `<button type="button" role="tab" data-t="${t.id}" style="--c:${PAL[t.id]}">${esc(t.label)}</button>`).join('')}</div><div class="vt-body"></div>`;
  const body = host.querySelector('.vt-body');
  const show = (id, sid) => {
    const t = O.technologies.find(x => x.id === id) || O.technologies[0], cfg = CFG[t.id], col = PAL[t.id];
    host.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === t.id)));
    const has = k => cfg[k] && (cfg[k].c.length || cfg[k].k.filter(Boolean).length);
    const headK = [t.mix === 'wind' ? K('Tỷ trọng từ đầu năm', nf(D.share.wind, 1), '%', '') : t.mix === 'solar' ? K('Tỷ trọng từ đầu năm', nf(D.share.solar, 1), '%', '') : K('Tỷ trọng từ đầu năm', nf(Y?.get(t.mix)?.shareCur, 1), '%', t.id === 'gas' || t.id === 'lng' ? 'khí, dầu & LNG gộp' : '')].filter(Boolean);
    const tk = (SUM[t.id]?.tickers || []).map(x => x.t);
    body.innerHTML = `<div class="vt-head" style="--c:${col}"><div><b>${esc(t.long)}</b><span>${esc(t.source)}</span></div><div class="vt-hk">${headK.map(k => `<span>${esc(k.l)}<b>${k.v}${k.u}</b>${k.s ? `<small>${esc(k.s)}</small>` : ''}</span>`).join('')}</div></div>
      <ol class="vt-stages" aria-label="Chuỗi giá trị ${esc(t.long)}">${STAGES.map(([k, l], i) => `<li>${i ? '<span class="vt-arr" aria-hidden="true">→</span>' : ''}<button type="button" class="vt-sg" data-s="${k}" style="--c:${col}" ${has(k) ? '' : 'disabled title="Chưa có chuỗi dữ liệu công khai"'}><small>${String(i + 1).padStart(2, '0')}</small><b>${l}</b><span>${esc(cfg[k].sub)}</span></button></li>`).join('')}</ol>
      <div class="vt-kpis"></div><div class="vt-charts"></div>
      <div class="vt-co"><span>Doanh nghiệp</span>${tk.length ? tk.map(x => ctx.chip(x)).join(' ') : '<span class="muted">Không có doanh nghiệp niêm yết sở hữu trực tiếp.</span>'}</div>
      <details class="vt-method"><summary>Dữ liệu & phương pháp</summary><dl>${t.stages.map(st => `<dt>${esc(st.t)}</dt><dd>${esc(st.fn)} ${esc(st.kpi || '')}</dd>`).join('')}</dl>
        <p>Chi phí nhiên liệu/kWh (ước) = giá nhiên liệu × tỷ giá × suất hao nhiệt ÷ nhiệt trị, theo tham số khung giá (QĐ 1692, QĐ 1882/QĐ-BCT); không phải chi phí thực tế của nhà máy nào, chênh lệch với FMP không phải biên lợi nhuận. Hệ số công suất (ước) = sản lượng ÷ (công suất × số giờ) trên cùng các ngày có bản tin EVN. Mã doanh nghiệp: sở hữu nhà máy đang vận hành (trực thuộc, công ty con, liên kết trực tiếp) theo danh sách nhà máy ở mục 0.4.</p></details>`;
    const kbox = body.querySelector('.vt-kpis'), cbox = body.querySelector('.vt-charts');
    const pick = sid2 => {
      const k = has(sid2) ? sid2 : STAGES.map(s => s[0]).find(has); const st = cfg[k];
      body.querySelectorAll('.vt-sg').forEach(b => { const on = b.dataset.s === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      const ks = st.k.filter(Boolean).slice(0, 4);
      kbox.innerHTML = ks.map(x => `<div class="vt-k"><span>${esc(x.l)}</span><b>${x.v}${x.u ? ` <small>${esc(x.u)}</small>` : ''}</b>${x.s ? `<em>${esc(x.s)}</em>` : ''}</div>`).join(''); kbox.hidden = !ks.length;
      cbox.innerHTML = ''; const keys = st.c.filter(x => C[x]); cbox.classList.toggle('one', keys.length < 2);
      keys.forEach(x => { const hh = document.createElement('div'); hh.className = 'vt-chart-i'; cbox.append(hh); try { C[x](hh, t); } catch (e) { hh.remove(); console.error(e); } });
      ctx.onState?.({t: t.id, s: k}); P.refit(body);
    };
    body.querySelectorAll('.vt-sg').forEach(b => b.addEventListener('click', () => pick(b.dataset.s)));
    pick(sid && STAGES.some(s => s[0] === sid) ? sid : 'run');
  };
  host.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => show(b.dataset.t)));
  show(id0 || 'coal', stage0);
  return {show};
}


/* ===================== Module 02 · kinh tế đơn vị ===================== */
// Waterfall HTML: các bước cộng/trừ, cột tổng; số âm/dương có màu riêng.
function waterfall(steps, unit, digits = 0) {
  const fin = Number.isFinite, nf = (v, d) => !fin(v) ? '—' : Number(v).toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
  let run = 0; const rows = steps.map(s => { if (s.total) { const r = {...s, a: 0, b: s.v}; run = s.v; return r; } const a = run, b = run + s.v; run = b; return {...s, a, b}; });
  const lo = Math.min(0, ...rows.map(r => Math.min(r.a, r.b))), hi = Math.max(0, ...rows.map(r => Math.max(r.a, r.b))) || 1, span = hi - lo || 1, pos = v => (v - lo) / span * 100;
  return `<div class="vw" role="img" aria-label="Biểu đồ từng bước, ${unit}">${rows.map(r => { const x = Math.min(pos(r.a), pos(r.b)), w = Math.max(Math.abs(pos(r.b) - pos(r.a)), .4);
    return `<div class="vw-r ${r.total ? 'tot' : r.v < 0 ? 'neg' : 'pos'}"><span>${r.l}</span><div class="vw-t"><i style="left:${x}%;width:${w}%"></i>${lo < 0 ? `<b class="vw-0" style="left:${pos(0)}%"></b>` : ''}</div><em>${r.total ? '' : r.v > 0 ? '+' : ''}${nf(r.v, digits)}</em></div>`; }).join('')}</div><p class="vz-unit">${unit}</p>`;
}

/* ===================== Module 04 · heatmap phơi nhiễm ===================== */
function heat(host, ctx, onPick) {
  const {P, O} = ctx, {esc, nf} = P, G = O.groups, ROLE = {'chính': 1, 'chính trong mảng điện': .8, 'một phần': .5, 'gián tiếp': .3, 'nhỏ': .2};
  const lvl = ['không', 'thấp', 'trung bình', 'cao'], col = x => `rgba(41,56,168,${(x / 3 * .85).toFixed(2)})`;
  const coScore = (c, d) => Math.max(0, ...c.exposure.map(e => (d.heat[e.group] || 0) * (ROLE[e.role] ?? .5)));
  host.innerHTML = `<div class="ov-ctl" role="group" aria-label="Chế độ xem"><button type="button" data-hv="g" aria-pressed="true">Theo nhóm nguồn</button><button type="button" data-hv="c" aria-pressed="false">Theo mã (18 doanh nghiệp)</button></div><div class="vh-wrap"></div>
    <p class="ov-cap">${esc(O.heat_note)} Bấm một ô để mở chuỗi truyền dẫn của biến số đó.</p>`;
  const wrap = host.querySelector('.vh-wrap');
  const draw = mode => {
    host.querySelectorAll('[data-hv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hv === mode)));
    const cols = mode === 'g' ? G.map(g => ({id: g.id, l: g.label, c: g.color})) : O.companies.map(c => ({id: c.ticker, l: c.ticker}));
    wrap.innerHTML = `<div class="tablewrap"><table class="vh ${mode === 'c' ? 'vh-c' : ''}"><thead><tr><th>Biến số</th>${cols.map(c => `<th${c.c ? ` style="--c:${c.c}"` : ''}>${esc(c.l)}</th>`).join('')}</tr></thead><tbody>${O.drivers.map(d => `<tr><th scope="row">${esc(d.label)}</th>${cols.map(c => {
      const x = mode === 'g' ? d.heat[c.id] : coScore(O.companies.find(k => k.ticker === c.id), d);
      return `<td><button type="button" data-d="${d.id}" style="background:${col(x)};color:${x > 1.6 ? '#fff' : 'inherit'}" title="${esc(d.label)} × ${esc(c.l)}: ${mode === 'g' ? lvl[x] : nf(x, 1) + ' / 3'}">${mode === 'g' ? lvl[x] : x ? nf(x, 1) : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  host.querySelectorAll('[data-hv]').forEach(b => b.addEventListener('click', () => draw(b.dataset.hv)));
  host.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) onPick?.(b.dataset.d); });
  draw('g');
}



/* ===================== Doanh nghiệp niêm yết: định giá, hiệu quả, lợi nhuận (23/11/2026) ===================== */
// Số thật: COMPANY_VALUATION (VNDirect, P/E, P/B, vốn hóa theo phiên), COMPANY_QUARTERLY (BCTC quý: doanh thu, lãi gộp, lãi ròng).
// ROE 4 quý gần nhất = P/B ÷ P/E (cùng EPS 4 quý và BVPS của VNDirect), dùng đồng nhất cho 18 mã vì ROE năm thiếu ở nhiều mã.
const CO_GROUPS = [['Nhiệt điện', 'Nhiệt điện than & khí', '#3d4653'], ['Thủy điện & đa ngành', 'Thủy điện & đa ngành', '#2938A8'], ['Năng lượng tái tạo', 'Năng lượng tái tạo', '#2a9fa3'], ['Lưới, xây lắp & thiết bị', 'Lưới, xây lắp & thiết bị', '#861C52']];
function companies(host, ctx) {
  const {P, O} = ctx, {fin, nf, sg, pc, esc, median, gap} = P;
  const V = window.COMPANY_VALUATION, Q = window.COMPANY_QUARTERLY;
  if (!V?.companies || !Q?.companies) { host.replaceChildren(gap('chưa nạp dữ liệu định giá hoặc BCTC quý.')); return; }
  const qs = Q.quarters, col = g => (CO_GROUPS.find(x => x[0] === g) || [, , '#9AA3BD'])[2];
  const sum4 = (arr, end) => { if (end < 3) return null; const s = arr.slice(end - 3, end + 1); return s.every(fin) ? s.reduce((a, b) => a + b, 0) : null; };
  const rows = Q.companies.filter(c => c.sector === 'power').map(c => {
    const v = V.companies[c.symbol] || {}, ni = c.net_income || [], rev = c.revenue || [], gp = c.gross_profit || [];
    let i = ni.length - 1; while (i >= 0 && !fin(ni[i])) i--;
    const yoy = i >= 4 && fin(ni[i - 4]) && ni[i - 4] !== 0 ? (ni[i] / Math.abs(ni[i - 4]) - (ni[i - 4] < 0 ? -1 : 1)) * 100 * (ni[i - 4] < 0 ? -1 : 1) : null;
    const ttm = sum4(ni, i), ttmPrev = sum4(ni, i - 4);
    const roe = fin(v.pb) && fin(v.pe) && v.pe > 0 ? v.pb / v.pe * 100 : null;
    const co = O.companies.find(x => x.ticker === c.symbol);
    return {t: c.symbol, g: c.group, cap: v.market_cap, pe: v.pe, pb: v.pb, close: v.close, date: v.date, roe, i, q: qs[i], ni: ni[i], niPrev: i >= 4 ? ni[i - 4] : null, yoy, ttm, ttmPrev,
      rev: rev[i], revYoY: i >= 4 && fin(rev[i]) && fin(rev[i - 4]) && rev[i - 4] ? (rev[i] / rev[i - 4] - 1) * 100 : null,
      gm: (c.gross_margin || []).slice(-8), niSeries: ni.slice(-12), qLabels: qs.slice(-12), note: co?.exposure?.[0]?.note || '', role: co?.exposure?.[0]?.role || '', other: co?.other || ''};
  });
  const asOf = rows.find(r => r.date)?.date;
  let grp = 'all';
  host.innerHTML = `<div class="vc-ctl"><div class="ov-ctl" role="group" aria-label="Nhóm doanh nghiệp"><button type="button" data-g="all" aria-pressed="true">Tất cả (${rows.length})</button>${CO_GROUPS.map(([g, l, c]) => `<button type="button" data-g="${esc(g)}" aria-pressed="false"><i style="background:${c}"></i>${esc(l)} (${rows.filter(r => r.g === g).length})</button>`).join('')}</div>
      <span class="muted">Định giá phiên ${esc(asOf ? asOf.slice(8, 10) + '/' + asOf.slice(5, 7) + '/' + asOf.slice(0, 4) : '—')} · BCTC đến ${esc(qs.at(-1))}</span></div>
    <div class="vc-groups"></div>
    <div class="vc-two"><section class="vc-box"><h4>Định giá so với hiệu quả sinh lời</h4><p class="vz-take">Góc trên bên trái: ROE cao, P/B thấp. Bong bóng càng to, vốn hóa càng lớn. Đường đứt là trung vị.</p><div class="vc-scatter"></div></section>
      <section class="vc-box"><h4>Lãi ròng quý gần nhất so cùng kỳ</h4><p class="vz-take">Cột phải là tăng, cột trái là giảm; số bên phải là lãi ròng quý (tỷ đồng).</p><div class="vc-yoy"></div></section></div>
    <section class="vc-box"><h4>Biên lợi nhuận gộp 8 quý gần nhất</h4><p class="vz-take">Ô càng đậm, biên gộp càng cao.</p><div class="vc-heat"></div></section>
    <p class="source-note">Định giá: VNDirect finfo (P/E, P/B theo EPS 4 quý gần nhất và giá trị sổ sách mỗi cổ phiếu, điều chỉnh theo giá đóng cửa). Lợi nhuận, biên gộp: BCTC hợp nhất quý. ROE = P/B ÷ P/E. Doanh nghiệp đa ngành (REE, HDG, PC1, GEX, POW…) gồm cả mảng ngoài điện. ↗ mở trang phân tích cổ phiếu.</p>`;
  const sel = () => grp === 'all' ? rows : rows.filter(r => r.g === grp);
  // 1) Thẻ tổng hợp theo nhóm
  const drawGroups = () => {
    host.querySelector('.vc-groups').innerHTML = CO_GROUPS.map(([g, l, c]) => { const R = rows.filter(r => r.g === g), cap = R.reduce((a, r) => a + (fin(r.cap) ? r.cap : 0), 0);
      const t = R.filter(r => fin(r.ttm) && fin(r.ttmPrev)), tt = t.reduce((a, r) => a + r.ttm, 0), tp = t.reduce((a, r) => a + r.ttmPrev, 0);
      return `<button type="button" class="vc-g ${grp === g ? 'on' : ''} ${grp !== 'all' && grp !== g ? 'dim' : ''}" data-g="${esc(g)}" style="--c:${c}"><b>${esc(l)}</b><span class="vc-big">${nf(cap / 1000, 1)}<small> nghìn tỷ vốn hóa</small></span>
        <span class="vc-kv"><em>P/E trung vị</em>${nf(median(R.map(r => r.pe).filter(v => fin(v) && v > 0)), 1)}</span><span class="vc-kv"><em>P/B trung vị</em>${nf(median(R.map(r => r.pb).filter(fin)), 2)}</span>
        <span class="vc-kv"><em>Lãi ròng 4 quý</em>${nf(tt, 0)} tỷ <i class="${tp && tt > tp ? 'up' : 'dn'}">${tp ? pc((tt / Math.abs(tp) - 1) * 100 * (tp < 0 ? -1 : 1), 0) : '—'}</i></span></button>`; }).join('');
  };
  // 2) Bong bóng P/B – ROE
  const drawScatter = () => {
    const R = sel().filter(r => fin(r.pb) && fin(r.roe)), W = 520, H = 330, pad = {l: 44, r: 14, t: 26, b: 36};
    if (!R.length) { host.querySelector('.vc-scatter').innerHTML = '<div class="vz-none">Chưa đủ số.</div>'; return; }
    const xs = R.map(r => r.pb), ys = R.map(r => r.roe), x0 = 0, x1 = Math.max(...xs) * 1.12, y0 = Math.min(0, ...ys) - 2, y1 = Math.max(...ys) * 1.15;
    const X = v => pad.l + (v - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = v => H - pad.b - (v - y0) / (y1 - y0) * (H - pad.t - pad.b);
    const maxCap = Math.max(...R.map(r => r.cap || 0), 1), rad = c => 5 + Math.sqrt((c || 0) / maxCap) * 22;
    const mx = median(xs), my = median(ys), tick = (a, b, n) => Array.from({length: n + 1}, (_, k) => a + (b - a) * k / n);
    host.querySelector('.vc-scatter').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="vc-svg" role="img" aria-label="P/B so với ROE của ${R.length} doanh nghiệp">
      ${tick(x0, x1, 5).map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="${pad.t}" y2="${H - pad.b}" class="vc-grid"/><text x="${X(v)}" y="${H - pad.b + 14}" class="vc-ax">${nf(v, 1)}</text>`).join('')}
      ${tick(y0, y1, 5).map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" class="vc-grid"/><text x="${pad.l - 6}" y="${Y(v) + 3}" class="vc-ax" text-anchor="end">${nf(v, 0)}%</text>`).join('')}
      <line x1="${X(mx)}" x2="${X(mx)}" y1="${pad.t}" y2="${H - pad.b}" class="vc-med"/><line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(my)}" y2="${Y(my)}" class="vc-med"/>
      <text x="${W - pad.r}" y="${H - 4}" class="vc-ax" text-anchor="end">P/B (lần)</text><text x="${pad.l - 6}" y="12" class="vc-ax" text-anchor="start">ROE 4 quý (%)</text>
      ${[...R].sort((a, b) => (b.cap || 0) - (a.cap || 0)).map(r => `<g class="vc-pt"><circle cx="${X(r.pb)}" cy="${Y(r.roe)}" r="${rad(r.cap)}" style="fill:${col(r.g)}"><title>${r.t} · P/B ${nf(r.pb, 2)} · ROE ${nf(r.roe, 1)}% · P/E ${nf(r.pe, 1)} · vốn hóa ${nf(r.cap, 0)} tỷ</title></circle><text x="${X(r.pb)}" y="${Y(r.roe) + 3}" class="vc-lb">${r.t}</text></g>`).join('')}</svg>`;
  };
  // 3) Lãi ròng quý gần nhất so cùng kỳ
  const drawYoY = () => {
    const R = sel().filter(r => fin(r.ni)).sort((a, b) => (b.yoy ?? -1e9) - (a.yoy ?? -1e9)), cap = 200;
    host.querySelector('.vc-yoy').innerHTML = R.map(r => { const v = r.yoy, w = v == null ? 0 : Math.min(Math.abs(v), cap) / cap * 50;
      return `<div class="vc-yr"><span>${ctx.chip(r.t)}<small>${esc(r.q || '')}</small></span><div class="vc-yt"><i style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${w}%;background:${col(r.g)}"></i></div><b class="${v > 0 ? 'up' : v < 0 ? 'dn' : ''}">${v == null ? '—' : (Math.abs(v) > cap ? (v > 0 ? '>+' : '<−') + cap + '%' : pc(v, 0))}</b><em>${nf(r.ni, 0)}</em></div>`; }).join('') || '<div class="vz-none">Chưa có số.</div>';
  };
  // 4) Heatmap biên gộp
  const drawHeat = () => {
    const R = sel(), ql = qs.slice(-8);
    const shade = v => !fin(v) ? 'transparent' : `rgba(41,56,168,${Math.max(.06, Math.min(v, 70) / 70 * .9).toFixed(2)})`;
    host.querySelector('.vc-heat').innerHTML = `<div class="tablewrap"><table class="vc-ht"><thead><tr><th></th>${ql.map(q => `<th>${esc(q.replace('/20', '/'))}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr><th scope="row" style="--c:${col(r.g)}">${r.t}</th>${r.gm.map(v => `<td style="background:${shade(v)};color:${fin(v) && v > 40 ? '#fff' : 'inherit'}">${fin(v) ? nf(v, 0) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="vz-unit">% · biên gộp = lãi gộp ÷ doanh thu</p>`;
  };
  const all = () => { host.querySelectorAll('.vc-ctl [data-g]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === grp))); drawGroups(); drawScatter(); drawYoY(); drawHeat(); };
  host.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; grp = grp === b.dataset.g && b.classList.contains('vc-g') ? 'all' : b.dataset.g; all(); });
  all();
}

window.PowerOverviewVisual = {map, tech, data, heat, waterfall, companies};
})();
