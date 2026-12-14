import sys; sys.path.insert(0, 'research-audit/round3')
from ui_edit import edit
# ---- core: giữ cờ dữ liệu của từng điểm chỉ báo
edit('assets/sector-cycle-core.js', [
("return {freq: ind.freq === 'Q' ? 'Q' : 'M', pts: rows.map(r => ({p: ind.freq === 'Q' ? normQ(r.p) : r.p.slice(0, 7), v: fin(r.v) ? r.v : null, known: r.known || null})).sort(",
 "return {freq: ind.freq === 'Q' ? 'Q' : 'M', pts: rows.map(r => ({p: ind.freq === 'Q' ? normQ(r.p) : r.p.slice(0, 7), v: fin(r.v) ? r.v : null, known: r.known || null, flag: r.flag || null})).sort("),
])
S = 'assets/sector-cycle.js'
pairs = []
# helper dùng chung: ex-top, cờ dữ liệu, ghi chú proxy/nhà
pairs.append(("const lastG = (vk, Dx) =>",
"""// PH-10: LNST ngoại trừ mã đóng góp lớn nhất đặt cạnh số gộp; cờ khi một mã chi phối (cùng quy tắc breadth() ở mục 04).
function exTop(f) {
  if (!f || !f.top || !f.contrib || !Object.keys(f.contrib).length) return null;
  const B = breadth(f); if (!B) return null;
  return {top: B.top, txt: B.pctOk ? pct(f.npat_yoy_ex_top) : sg(B.exChg, 1) + ' tỷ đồng', dom: B.label === 'Do vài mã chi phối', B};
}
// PH-16, TS-xx: cờ dữ liệu của điểm (cột flag của builder, hoặc ngoại lệ trong data_quality: lặp số, lệch MAD...) để hiện trên tooltip.
const dqMap = id => { const m = new Map(); (P.data_quality?.indicators?.[id]?.outliers || []).forEach(o => { if (o && o.p) m.set(String(o.p).slice(0, 7), o.reason); }); return m; };
const flagOf = (x, dq) => x?.flag || (x && dq ? dq.get(String(x.p).slice(0, 7)) : null) || null;
const wrapTip = (t, n = 64) => { const w = String(t).split(/\\s+/), out = []; let l = ''; w.forEach(a => { if ((l + ' ' + a).trim().length > n) { out.push(l); l = a; } else l = (l + ' ' + a).trim(); }); if (l) out.push(l); return out; };
// TS-02/T01: chuỗi phân pha là chuỗi thay thế (status=proxy) thì nêu phạm vi; có op.own_indicator thì so tăng trưởng 3 tháng của chuỗi riêng với chuỗi phân pha.
function proxyNote(S) {
  const op = V().op, ind = (P.indicators || []).find(i => i.id === op?.id), o = S?.op?.row;
  if (!op || !ind || ind.status !== 'proxy' || !o) return '';
  let s = `Pha tính trên ${C.lc(op.label)}${op.scope ? ' (' + C.lc(op.scope) + ')' : ''}: chuỗi thay thế, không phải chuỗi riêng của ${C.lc(V().label)}.`;
  const own = op.own_indicator && (P.indicators || []).find(i => i.id === op.own_indicator), r = own && (own.rows || []).find(x => x.p === o.p && (!x.known || x.known <= D()));
  if (r && fin(r.g3) && fin(o.g3)) { const df = (r.g3 - o.g3) * 100; s += ` ${own.label}: ${pct(r.g3)} (3 tháng so cùng kỳ) so với ${pct(o.g3)} của chuỗi phân pha${Math.abs(df) > 5 ? `, lệch ${sg(df, 1)} đ.p.` : ''}.`; }
  return `<p class="cy-note cy-proxy">${esc(s)}</p>`;
}
// Ca-tra F15, Tom T19: xem phân ngành không thuộc trang này thì chỉ rõ trang chứa chart gốc.
function crossPageNote() {
  const dv = window.SECTOR_CYCLE_VIEW; if (!dv || st.view === dv) return '';
  const here = pg => location.pathname.toLowerCase().includes('/' + String(pg).toLowerCase() + '/');
  const pages = new Set(); C.indsFor(P, st.view).forEach(i => (Array.isArray(i.source_chart) ? i.source_chart : i.source_chart ? [i.source_chart] : []).forEach(s => { if (s?.page && !here(s.page)) pages.add(s.page); }));
  if (pages.size !== 1) return '';
  const pg = [...pages][0];
  return `<p class="cy-note cy-xpage">Chart gốc của các chỉ báo ${esc(C.lc(vName(st.view)))} nằm ở dashboard riêng: <a href="../${esc(pg)}/index.html?cy=${esc(st.view)}#${esc(TAB)}">mở tab Chu kỳ ở đó</a>.</p>`;
}
const lastG = (vk, Dx) =>"""))
# verdict strip: ex-top cạnh LNST
pairs.append(("  if (f) parts.push(`<span>LNST ${qLabel(f.q)} <b>${esc(C.finShort(f).replace(/ so cùng kỳ/, ''))}</b></span>`);",
"  if (f) { const x = exTop(f); parts.push(`<span>LNST ${qLabel(f.q)} <b>${esc(C.finShort(f).replace(/ so cùng kỳ/, ''))}</b>${x ? ` <small title=\"Ngoại trừ mã đóng góp lớn nhất${x.dom ? '; nhóm do vài mã chi phối' : ''}\">(bỏ ${esc(x.top)}: ${esc(x.txt)}${x.dom ? ', một mã chi phối' : ''})</small>` : ''}</span>`); }"))
# KPI LNST
pairs.append(("`so cùng kỳ · ${qLabel(f.q)} · ${esc(S.fin.coverage)} mã`, spark(fr.map(x => fin(x.npat) ? x.npat : null)), '', `LNST cổ đông mẹ",
              "`so cùng kỳ · ${qLabel(f.q)} · ${esc(S.fin.coverage)} mã${(() => { const x = exTop(f); return x ? `<small>bỏ ${esc(x.top)}: ${esc(x.txt)}${x.dom ? ' · một mã chi phối' : ''}</small>` : ''; })()}`, spark(fr.map(x => fin(x.npat) ? x.npat : null)), '', `LNST cổ đông mẹ"))
# s1: ghi chú proxy
pairs.append(("  const known = `${kpis(S)}${cycleCluster(S.D)}`;", "  const known = `${kpis(S)}${proxyNote(S)}${cycleCluster(S.D)}`;"))
# mainChart tooltip: cờ nền / ghi chú dòng op
pairs.append(("cb: {title: it => mLabel(M[it[0]?.dataIndex]), label: x => `${nm} 3 tháng so cùng kỳ: ${sg(x.raw, 1)}%`}});",
              "cb: {title: it => mLabel(M[it[0]?.dataIndex]), label: x => `${nm} 3 tháng so cùng kỳ: ${sg(x.raw, 1)}%`, afterLabel: x => { const f = by.get(M[x.dataIndex])?.flag; return f ? wrapTip('Lưu ý: ' + f) : ''; }}});"))
# heatmap tooltip: cờ cả khi có số
pairs.append(("        <em>${touch ? 'Chạm lần nữa' : 'Bấm'} để xem tại ngày ${dmy(r.known)}</em>`;",
              "        ${r.flag ? `<span>Lưu ý: ${esc(r.flag)}</span>` : ''}<em>${touch ? 'Chạm lần nữa' : 'Bấm'} để xem tại ngày ${dmy(r.known)}</em>`;"))
# drawInd: cờ kỳ cuối, dấu ngược kỳ vọng, chuỗi thay thế
pairs.append(("${fin(ind.known_lag_days) ? chip('trễ ~' + ind.known_lag_days + ' ngày') : ''}${last.known ? chip('biết ' + dmy(last.known)) : ''}`;",
              "${(() => { const lf = flagOf(last, dq0); return lf ? `<span class=\"cy-chip cy-flag-chip\" title=\"Cờ dữ liệu của kỳ cuối ${lab(last)}\">kỳ cuối: ${esc(lf)}</span>` : ''; })()}${vflags.map(t => `<span class=\"cy-chip cy-flag-chip\">${esc(t)}</span>`).join('')}${fin(ind.known_lag_days) ? chip('trễ ~' + ind.known_lag_days + ' ngày') : ''}${last.known ? chip('biết ' + dmy(last.known)) : ''}`;"))
pairs.append(("  const chip = (t, cls = '') => `<span class=\"cy-chip ${cls}\">${t}</span>`;\n  ro.innerHTML",
"""  const chip = (t, cls = '') => `<span class="cy-chip ${cls}">${t}</span>`;
  const dq0 = dqMap(ind.id), vit = C.validationItems(P, st.view).filter(v => v.indicator === ind.id && v.verdict !== 'insufficient'), vflags = [];
  const bad = vit.filter(v => v.direction_ok === false); if (bad.length) vflags.push(`kiểm định: dấu ngược kỳ vọng (${[...new Set(bad.map(v => C.targetLabel(v.target)))].join(', ')})`);
  if (ind.status === 'proxy' && vit.some(v => v.verdict === 'supported')) vflags.push('được ủng hộ nhờ chuỗi thay thế toàn ngành, không phải chuỗi riêng của phân ngành');
  ro.innerHTML"""))
# tooltip của chart mức và tốc độ
pairs.append(("const o = baseOpts(labels, {unit, digits: d, tick: tick, cb: {title: it => lab(pts[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, d)} ${unit}`}});\n  mk(host, {type: 'line', data: {labels, datasets: ds}, options: o, aria: `${ind.label} dài hạn`}",
              "const o = baseOpts(labels, {unit, digits: d, tick: tick, cb: {title: it => lab(pts[it[0]?.dataIndex]), label: x => `${x.dataset.label}: ${nf(x.raw, d)} ${unit}`, afterLabel: x => { const f = x.datasetIndex === 0 ? flagOf(pts[x.dataIndex], dq0) : null; return f ? wrapTip('Cờ dữ liệu: ' + f) : ''; }}});\n  mk(host, {type: 'line', data: {labels, datasets: ds}, options: o, aria: `${ind.label} dài hạn`}"))
# s3: ghi chú trang khác
pairs.append(("  host.append(el('p', 'cy-legend-1', `<span><i class=\"cy-lg-bg\"></i>Nền = ${MOMENTUM",
              "  { const xp = crossPageNote(); if (xp) host.insertAdjacentHTML('beforeend', xp); }\n  host.append(el('p', 'cy-legend-1', `<span><i class=\"cy-lg-bg\"></i>Nền = ${MOMENTUM"))
# s4: ghi chú tập trung dưới q-npat
pairs.append(("const q4 = dcard('q-npat', 'LNST cổ đông mẹ quý', 'Cột đậm = quý này, nhạt = cùng quý năm trước (tỷ đồng)', `${finSrc()}; tự tính`, '', '');",
              "const q4 = dcard('q-npat', 'LNST cổ đông mẹ quý', 'Cột đậm = quý này, nhạt = cùng quý năm trước (tỷ đồng)', `${finSrc()}; tự tính`, concNote(Q[Q.length - 1], v), '');"))
pairs.append(("function s4(host) {\n",
"""// Ca-tra F10, Tom T12: ghi tập trung ngay dưới chart LNST quý khi mẫu nhỏ hoặc một mã chi phối; số lấy từ fin[].
function concNote(r, v) {
  const parts = [], n = (v.fin_tickers || []).length;
  if (n && n <= 4) parts.push(`mẫu chỉ ${n} mã (${(v.fin_tickers || []).join(', ')}), số gộp không phải trung vị ngành`);
  const x = r && exTop(r);
  if (x?.dom) parts.push(`${qLabel(r.q)}: ${x.top} đóng góp ${sg(r.contrib[x.top], 1)} tỷ đồng trên tổng thay đổi ${sg(r.npat_chg, 1)} tỷ đồng; bỏ ${x.top} còn ${x.txt}`);
  return parts.length ? esc(parts.join('. ').replace(/^./, c => c.toUpperCase()) + '.') : '';
}
function s4(host) {
"""))
edit(S, pairs)
print('ok', len(pairs))
