import sys; sys.path.insert(0, 'research-audit/round3')
from ui_edit import edit
edit('Dien/app/power-backtest.js', [
("function destroyAll() {",
"""// Câu kết luận mục 06, sinh từ dữ liệu NAV và event study của nhóm đang chọn (không hardcode số); bỏ khi xem "tại thời điểm" vì số cả mẫu có thể nhìn trước ngày chọn.
function conclText(cx) {
  const {N, E, V, evtV} = cx, S = V.strategies; if (!S?.early?.nav) return '';
  const last = a => { for (let i = (a || []).length - 1; i >= 0; i--) if (fin(a[i])) return a[i]; return null; };
  const e = last(S.early.nav), b = last(S.buyhold?.nav), x = last(N.bench?.vnindex?.nav); if (!fin(e)) return '';
  const rel = (w, nm) => fin(w) ? `${e < w ? 'thấp hơn' : 'cao hơn'} ${nm} ${nf(w, 1)}` : '';
  let s = `Toàn mẫu từ ${dmy(N.dates[0])} (gốc 100; rổ tính total return, VN-Index là chỉ số giá): Mua sớm theo tín hiệu A kết thúc ở ${nf(e, 1)}, ${[rel(b, 'Mua & giữ'), rel(x, 'VN-Index')].filter(Boolean).join(', ')}.`;
  const i = (E?.rel_weeks || []).indexOf(26), ex = evtV?.event_study?.excess;
  if (ex && i >= 0) {
    const up = ex.up?.A, dn = ex.down?.A, md = o => o && fin(o.median?.[i]) ? o.median[i] * 100 : null, mu = md(up), mdn = md(dn), sg = v => (v >= 0 ? '+' : '') + nf(v, 2);
    if (mu != null && mdn != null) s += ` Event study, vượt VN-Index sau 26 tuần (trung vị): sau tín hiệu đi xuống ${sg(mdn)} đ.p. (n=${up && dn.cnt?.[i]}), sau tín hiệu đi lên ${sg(mu)} đ.p. (n=${up.cnt?.[i]})${mdn >= mu ? '; tín hiệu đi xuống không kém tín hiệu đi lên nên A chưa phân biệt được hướng' : ''}.`;
  }
  const ne = (evtV?.events || []).length; if (ne) s += ` Mẫu ${ne} sự kiện${ne < 30 ? ' (nhỏ)' : ''}: chỉ mô tả.`;
  return s;
}
function destroyAll() {"""),
("  const grid = el('div', 'bt-grid'); wrap.append(grid);\n",
 "  if (!cx.asof) { try { const t = conclText(cx); if (t) wrap.append(el('p', 'bt-concl cy-insight', esc(t))); } catch (err) { console.error('[power-backtest] kết luận', err); } }\n  const grid = el('div', 'bt-grid'); wrap.append(grid);\n"),
])
print('ok')
