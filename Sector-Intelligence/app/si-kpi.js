/* Sector Intelligence · hàng "ô số" đầu mỗi tab (kiểu .grid.kpis > .kpi của các ngành: label, value, delta, sub).
   Mọi số đọc từ sector-intel (qua SI.*), thiếu dữ liệu thì bỏ ô, không bịa. Thêm ô/tab mới: SI.kpis.<tab> = () => [[label, value, delta, sub, title?], ...] hoặc SI.addKpi(tab, fn). */
(() => {
  'use strict';
  const SI = window.SI, D = SI.D, {isNum, nf, esc} = SI;
  if (!SI.kpis) SI.kpis = {};
  SI.addKpi = (tab, fn) => { const old = SI.kpis[tab]; SI.kpis[tab] = () => (old ? old() : []).concat(fn() || []); };
  const T = () => SI.lastIdx(), win = () => SI.state.win;
  const sg = (v, d = 1) => (v > 0 ? '+' : '') + nf(v, d);
  const at = (map, k, t = T()) => map && map[k] && isNum(map[k][t]) ? map[k][t] : null;
  const entries = (map, t = T()) => SI.pool().map(k => [k, at(map, k, t)]).filter(x => x[1] != null);
  const best = (es, dir = 1) => es.slice().sort((a, b) => dir * (b[1] - a[1]))[0];
  const nm = k => esc(SI.label(k));
  const relPts = () => { const r = SI.rel(); return r && r.map ? r.map : null; };
  const weekShort = () => { const w = SI.weeks[T()] || ''; return w.replace(/^(\d{4})-W(\d+)$/, 'T$2/$1'); };
  const pctMap = name => SI.serPct(name);

  SI.kpis.ov = () => {
    const out = [], r = relPts(), es = r ? entries(r) : [], pool = SI.pool().length;
    out.push(['Ngành đủ điều kiện', pool + '/' + SI.sectors.length, '', 'theo bộ lọc hiện tại']);
    if (es.length) {
      const top = best(es), low = best(es, -1), up = es.filter(x => x[1] > 0).length;
      out.push([`Dẫn đầu ${win()}W`, nm(top[0]), sg(top[1]) + '%', `so với ${esc(SI.benchName())}`, 'Relative return = ' + 'tỷ số (1+lợi suất ngành)/(1+lợi suất benchmark) − 1, không phải hiệu điểm %. Hạng: ' + SI.rankTag('win')]);
      out.push([`Yếu nhất ${win()}W`, nm(low[0]), sg(low[1]) + '%', `so với ${esc(SI.benchName())}`, 'Relative return = ' + 'tỷ số (1+lợi suất ngành)/(1+lợi suất benchmark) − 1, không phải hiệu điểm %. Hạng: ' + SI.rankTag('win')]);
      out.push([`Vượt ${esc(SI.benchName())} ${win()}W`, nf(up / es.length * 100, 0) + '%', '', `${up}/${es.length} ngành`]);
    }
    const m = SI.weekMeta(T()); out.push(['Tuần mới nhất', weekShort(), '', m && m.start ? esc(m.start) : '']);
    return out;
  };
  SI.kpis.rs = () => {
    const out = [], rs = SI.ser('rs_score'), es = rs ? entries(rs) : [];
    if (es.length) { const top = best(es); out.push(['Điểm RS tổ hợp cao nhất', nm(top[0]), nf(top[1], 0), '0–100, tuần ' + weekShort(), 'Điểm RS tổ hợp (rs_score): percentile liên ngành của relative return 4/13/26/52W, trọng số 0,25/0,35/0,25/0,15, cố định so VN-Index; không đổi theo bộ lọc benchmark/cửa sổ nên có thể khác hạng relative return. ' + SI.rankTag('score')]); }
    const mv = (SI.rankMove(13) || []).filter(x => isNum(x.move));
    if (mv.length) { const u = mv.slice().sort((a, b) => b.move - a.move)[0], d = mv.slice().sort((a, b) => a.move - b.move)[0];
      out.push(['Leo hạng mạnh nhất 13W', nm(u.key), (u.move > 0 ? '+' : '') + u.move + ' bậc', `hạng ${u.now}`]);
      out.push(['Tụt hạng mạnh nhất 13W', nm(d.key), (d.move > 0 ? '+' : '') + d.move + ' bậc', `hạng ${d.now}`]); }
    const r = relPts(), re = r ? entries(r) : []; if (re.length > 1) out.push([`Biên độ ${win()}W`, nf(best(re)[1] - best(re, -1)[1], 1) + ' đ.%', '', 'ngành mạnh nhất trừ yếu nhất', 'Chênh lệch hai relative return (điểm %). Hạng: ' + SI.rankTag('win')]);
    return out;
  };
  SI.kpis.mf = () => {
    const out = [], sh = SI.serPct('liq_share_4w'), ch = SI.ser('liq_share_chg');
    const es = sh ? entries(sh) : []; if (es.length) { const t = best(es); out.push(['Thu hút GTGD nhất (4W)', nm(t[0]), nf(t[1], 1) + '%', 'tỷ trọng GTGD toàn thị trường']); }
    const ce = ch ? entries(ch) : []; if (ce.length) { const u = best(ce), d = best(ce, -1); out.push(['Tăng thị phần nhiều nhất', nm(u[0]), sg(u[1], 2) + ' đ.%', 'so với tuần trước']); out.push(['Giảm thị phần nhiều nhất', nm(d[0]), sg(d[1], 2) + ' đ.%', 'so với tuần trước']); }
    const ng = SI.ser('negotiated'), nv = ng && ng.value_4w; if (nv) { const s = entries(nv).reduce((a, x) => a + x[1], 0); if (s > 0) out.push(['GTGD thỏa thuận (4W)', nf(s / 1e12, 1) + ' nghìn tỷ', '', 'tổng các ngành trong bộ lọc']); }
    return out;
  };
  SI.kpis.rot = () => {
    const rs = SI.ser('rot_state'); if (!rs) return [];
    const c = {L: 0, I: 0, W: 0, G: 0}; SI.pool().forEach(k => { const v = rs[k] && rs[k][T()]; if (c[v] != null) c[v]++; });
    const n = c.L + c.I + c.W + c.G; if (!n) return [];
    return ['L', 'I', 'W', 'G'].map(k => [SI.STATE_NAMES[k], String(c[k]), '', `${nf(c[k] / n * 100, 0)}% số ngành`]);
  };
  SI.kpis.br = () => {
    const out = [], a10 = pctMap('pct_above_ma10'), a40 = pctMap('pct_above_ma40'), avg = m => { const es = m ? entries(m) : []; return es.length ? es.reduce((s, x) => s + x[1], 0) / es.length : null; };
    const v10 = avg(a10), v40 = avg(a40);
    if (v10 != null) out.push(['Mã trên MA10 (TB ngành)', nf(v10, 0) + '%', '', 'tuần ' + weekShort()]);
    if (v40 != null) out.push(['Mã trên MA40 (TB ngành)', nf(v40, 0) + '%', '', 'xu hướng trung hạn']);
    const es = a40 ? entries(a40) : []; if (es.length) { const u = best(es), d = best(es, -1); out.push(['Ngành rộng nhất (MA40)', nm(u[0]), nf(u[1], 0) + '%', '']); out.push(['Ngành hẹp nhất (MA40)', nm(d[0]), nf(d[1], 0) + '%', '']); }
    return out;
  };
  const PE_NOTE = 'P/E điều hòa EW (mã P/E>0), chưa PIT (P/E vendor, free-float hiện tại); percentile 260 tuần gồm tuần hiện tại. Có thể lệch với tab Định giá của từng ngành (P/E tổng hợp theo vốn hóa, PIT).';
  SI.kpis.fv = () => {
    const out = [], V = D && D.valuation, pe = V && V.pe; if (!pe) return out;
    const es = entries(pe).filter(x => x[1] > 0), srt = es.slice().sort((a, b) => a[1] - b[1]);
    if (srt.length) { const med = srt[Math.floor(srt.length / 2)][1]; out.push(['P/E trung vị các ngành', nf(med, 1) + ' lần', '', srt.length + ' ngành · P/E điều hòa EW, chưa PIT', PE_NOTE]); out.push(['P/E thấp nhất', nm(srt[0][0]), nf(srt[0][1], 1) + ' lần', '']); out.push(['P/E cao nhất', nm(srt[srt.length - 1][0]), nf(srt[srt.length - 1][1], 1) + ' lần', '']); }
    const pp = V.pct_pe ? SI.pct100Of(V.pct_pe) : null, pe2 = pp ? entries(pp) : []; if (pe2.length) { const d = best(pe2, -1); out.push(['Rẻ nhất so với lịch sử', nm(d[0]), 'P' + nf(d[1], 0), 'phân vị P/E 260 tuần, chưa PIT', PE_NOTE]); }
    return out;
  };
  SI.kpis.bt = () => {
    const b = D && D.backtest; if (!b || b.unavailable || !b.by_score) return [];
    const r = (b.by_score.rs_score || {})['4'], r13 = (b.by_score.rs_score || {})['13'], out = [], f = r && r.full, f13 = r13 && r13.full;
    if (f && isNum(f.ic_mean)) out.push(['Tương quan hạng IC 4 tuần (điểm RS)', nf(f.ic_mean, 3), '', 'trung bình toàn mẫu']);
    if (f && isNum(f.ic_ir)) out.push(['IC-IR 4W (RS)', nf(f.ic_ir, 2), '', 'độ ổn định của IC']);
    if (f13 && isNum(f13.hit_rate)) out.push(['Tỷ lệ thắng quartile cao nhất', nf(f13.hit_rate * 100, 0) + '%', '', 'kỳ 13W, so với VN-Index']);
    if (f13 && isNum(f13.spread_net_mean)) out.push(['Chênh lệch ròng chi phí 13W', sg(f13.spread_net_mean * 100, 2) + '%', '', 'quartile trên − dưới']);
    return out;
  };
  // Markup ô số chuẩn Điện (tab-recap.css): .tr-recap > button.tr-tile > .tr-k + .tr-v + .tr-s (.up xanh / .dn đỏ cho chênh lệch có dấu).
  const sgn = d => /^\s*\+/.test(d) ? 'up' : /^\s*[-−–]/.test(d) ? 'dn' : '';
  SI.kpiHtml = tab => { let k = []; try { k = (SI.kpis[tab] ? SI.kpis[tab]() : []).slice(0, 5); } catch (e) { console.error('[SI] kpi ' + tab, e); }
    if (!k.length) return '';
    return `<div class="tr-recap si-kpis" style="grid-template-columns:repeat(${Math.min(k.length, 5)},minmax(0,1fr))" aria-label="Chỉ số nhanh">${k.map(([l, v, d, s, ti]) => `<button type="button" class="tr-tile" tabindex="-1"${ti ? ` title="${esc(ti)}"` : ''}><span class="tr-k">${l}</span><span class="tr-v">${v}</span><span class="tr-s">${d ? `<span class="${sgn(d)}">${d}</span>` : ''}${d && s ? ' · ' : ''}${s || ''}</span></button>`).join('')}</div>`; };
})();
