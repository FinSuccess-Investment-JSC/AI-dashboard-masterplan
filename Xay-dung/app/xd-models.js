/* Xây dựng · Tổng quan ngành · 01 Chuỗi giá trị theo mô hình (03/12/2026, người dùng gửi spec).
   Hai component dùng chung cho mọi mô hình (thêm mô hình hoặc doanh nghiệp = thêm một phần tử dữ liệu):
     LifecycleChart  – bản đồ vòng đời dạng Gantt (trục ngang = giai đoạn, trục dọc = hoạt động kinh tế), 3 tab.
     CashFlowChart   – cột dòng tiền vào/ra + đường dòng tiền thuần lũy kế, 3 biểu đồ đặt cạnh nhau.
   Dữ liệu nằm ở businessModelLifecycles và businessModelCashFlowProfiles.
   Quy tắc: hình minh họa định tính. Độ dài thanh chỉ là trình tự và chồng lấn; giá trị cột là số chuẩn hóa nội bộ,
   không hiện trục Y, không hiện số trên cột, không dùng để so mô hình nào tốt hơn. */
(() => {
'use strict';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

// Nhóm màu thống nhất cho cả vòng đời và dòng tiền.
const KIND = {
  fund: '#1D2678',   // backlog, vốn chủ sở hữu, nguồn tài trợ
  inflow: '#2a9fa3', // doanh thu, tiền thu về
  cost: '#c2703a',   // chi phí, CAPEX
  debt: '#a8842c',   // nghĩa vụ trả nợ
  other: '#8a93a6'   // hành chính, bảo hành, nghĩa vụ khác
};
const COLS = 20; // mỗi giai đoạn 4 ô; chỉ là trình tự, không phải số tháng
const bar = (a, b, txt, tip, o = {}) => ({a, b, txt, tip, ...o});

/* ======================= Dữ liệu: vòng đời ======================= */
const businessModelLifecycles = [
  {
    id: 'infra', label: 'Nhà thầu hạ tầng', tickers: ['VCG', 'FCN', 'DPG', 'C4G', 'LCG'],
    note: 'VCG, DPG, LCG có thêm mảng bất động sản, năng lượng: số hợp nhất gồm mảng khác',
    phases: ['Trúng thầu', 'Huy động', 'Thi công', 'Nghiệm thu', 'Quyết toán & thu tiền'],
    rows: [
      {label: 'Backlog hợp đồng', kind: 'fund', bars: [bar(0, 20, 'hình thành khi ký, giảm dần khi thực hiện', 'Backlog hình thành khi ký hợp đồng và giảm dần khi khối lượng được thực hiện; hợp đồng ký mới có thể bổ sung trong suốt vòng đời.', {fade: true})]},
      {label: 'Tiền tạm ứng', kind: 'inflow', bars: [bar(5, 8, 'tạm ứng', 'Nhận tạm ứng khi huy động, nếu hợp đồng quy định; được khấu trừ dần theo điều khoản thanh toán.')]},
      {label: 'Chi phí vật liệu', kind: 'cost', bars: [bar(6, 16, 'vật liệu', 'Chi phí vật liệu phát sinh từ khi huy động và tập trung trong giai đoạn thi công.')]},
      {label: 'Chi phí nhân công, máy móc', kind: 'cost', bars: [bar(5, 17, 'nhân công, máy móc, thầu phụ', 'Nhân công, máy móc phát sinh từ giai đoạn huy động và xuyên suốt thi công.')]},
      {label: 'Doanh thu ghi nhận', kind: 'inflow', bars: [bar(9, 18, 'theo mức độ hoàn thành', 'Doanh thu ghi nhận theo mức độ hoàn thành khi đáp ứng điều kiện ghi nhận (VAS 15), không chờ đến nghiệm thu cuối cùng.')]},
      {label: 'Thanh toán theo tiến độ', kind: 'inflow', bars: [bar(10, 12, '', 'Nghiệm thu và thanh toán có thể diễn ra nhiều lần trong quá trình thi công.'), bar(13, 15, '', 'Nghiệm thu và thanh toán có thể diễn ra nhiều lần trong quá trình thi công.'), bar(16, 19, 'nhiều đợt', 'Nghiệm thu và thanh toán có thể diễn ra nhiều lần trong quá trình thi công.')]},
      {label: 'Thu hồi công nợ', kind: 'inflow', bars: [bar(14, 20, 'có thể kéo dài sau hoàn thành', 'Thu hồi công nợ có thể kéo dài sau khi hoàn thành công trình, phụ thuộc khả năng thanh toán của chủ đầu tư.', {open: true})]},
      {label: 'Bảo hành công trình', kind: 'other', bars: [bar(17, 20, 'tiền giữ lại', 'Một phần tiền được giữ lại để bảo hành và có thể thu hồi muộn hơn.', {open: true})]}
    ]
  },
  {
    id: 'civil', label: 'Nhà thầu dân dụng & nhà xưởng', tickers: ['CTD', 'HBC'],
    phases: ['Ký hợp đồng', 'Huy động', 'Thi công kết cấu', 'Hoàn thiện', 'Bàn giao & quyết toán'],
    rows: [
      {label: 'Backlog hợp đồng', kind: 'fund', bars: [bar(0, 20, 'hình thành khi ký, giảm dần khi thực hiện', 'Backlog hình thành khi ký hợp đồng và giảm dần khi khối lượng được thực hiện.', {fade: true})]},
      {label: 'Tiền tạm ứng', kind: 'inflow', bars: [bar(5, 8, 'tạm ứng', 'Nhận tạm ứng theo điều khoản hợp đồng, nếu có.')]},
      {label: 'Chi phí vật liệu', kind: 'cost', bars: [bar(7, 16, 'vật liệu', 'Chi phí vật liệu phát sinh theo tiến độ thi công, tập trung ở giai đoạn kết cấu và hoàn thiện.')]},
      {label: 'Chi phí nhân công, thầu phụ', kind: 'cost', bars: [bar(6, 12, 'nhân công', 'Chi phí nhân công phát sinh theo tiến độ thi công.'), bar(12, 18, 'thầu phụ tăng', 'Chi phí thầu phụ có thể tăng trong giai đoạn hoàn thiện.')]},
      {label: 'Doanh thu ghi nhận', kind: 'inflow', bars: [bar(9, 19, 'theo mức độ hoàn thành', 'Doanh thu ghi nhận theo mức độ hoàn thành, không nhất thiết phát sinh cùng thời điểm với tiền thanh toán.')]},
      {label: 'Thanh toán theo tiến độ', kind: 'inflow', bars: [bar(10, 12, '', 'Dòng tiền phụ thuộc điều khoản tạm ứng, tiến độ thanh toán và khả năng thanh toán của chủ đầu tư.'), bar(13, 15, '', 'Dòng tiền phụ thuộc điều khoản tạm ứng, tiến độ thanh toán và khả năng thanh toán của chủ đầu tư.'), bar(16, 19, 'nhiều đợt', 'Dòng tiền phụ thuộc điều khoản tạm ứng, tiến độ thanh toán và khả năng thanh toán của chủ đầu tư.')]},
      {label: 'Thu hồi công nợ', kind: 'inflow', bars: [bar(15, 20, 'có thể kéo dài sau bàn giao', 'Thu hồi công nợ có thể tiếp tục sau khi bàn giao.', {open: true})]},
      {label: 'Bảo hành công trình', kind: 'other', bars: [bar(17, 20, 'tiền giữ lại', 'Một phần tiền có thể bị giữ lại đến khi quyết toán hoặc hết thời hạn bảo hành.', {open: true})]}
    ]
  },
  {
    id: 'bot', label: 'Đầu tư & khai thác BOT', tickers: ['HHV', 'CII', 'HUT'],
    note: 'HHV, CII có thêm mảng thi công, bất động sản, nước: số hợp nhất gồm mảng khác',
    phases: ['Chuẩn bị dự án', 'Thu xếp vốn', 'Xây dựng', 'Vận hành & thu phí', 'Chuyển giao'],
    rows: [
      {label: 'Góp vốn chủ sở hữu', kind: 'fund', bars: [bar(5, 12, 'theo tiến độ đầu tư', 'Vốn chủ sở hữu được huy động theo tiến độ đầu tư.')]},
      {label: 'Giải ngân nợ vay', kind: 'fund', bars: [bar(7, 12, 'theo tiến độ', 'Vốn vay được giải ngân theo tiến độ đầu tư và điều kiện hợp đồng tín dụng.')]},
      {label: 'CAPEX đầu tư xây dựng', kind: 'cost', bars: [bar(6, 12, 'tập trung ở xây dựng', 'CAPEX tập trung chủ yếu trong giai đoạn xây dựng.')]},
      {label: 'Doanh thu thu phí', kind: 'inflow', bars: [bar(12, 17, 'khi được phép khai thác', 'Doanh thu thu phí phát sinh khi dự án được phép khai thác và kéo dài đến hết thời hạn thu phí.', {open: true})]},
      {label: 'Chi phí vận hành, bảo trì', kind: 'cost', bars: [bar(12, 17, 'suốt thời gian khai thác', 'Chi phí vận hành và bảo trì kéo dài trong thời gian khai thác.')]},
      {label: 'Trả gốc và lãi vay', kind: 'debt', bars: [bar(11, 16, 'theo lịch trả nợ từng dự án', 'Nghĩa vụ trả nợ theo lịch của từng dự án; có thể có giai đoạn đã trả hết nợ nhưng vẫn còn quyền thu phí.')]},
      {label: 'CAPEX sửa chữa lớn', kind: 'cost', bars: [bar(14, 16, 'nếu có', 'Sửa chữa lớn phát sinh khi cần, theo điều kiện từng dự án.', {dash: true})]}
    ]
  }
];

/* ======================= Dữ liệu: dòng tiền (số chuẩn hóa nội bộ, không phải số thật) ======================= */
const businessModelCashFlowProfiles = [
  {
    id: 'infra', title: 'Nhà thầu hạ tầng',
    stages: [
      {name: 'Trúng thầu', in: [], out: [], tip: 'Ký hợp đồng, hình thành backlog; chưa phát sinh dòng tiền lớn.'},
      {name: 'Huy động', in: ['Tạm ứng hợp đồng'], out: ['Huy động thiết bị']},
      {name: 'Thi công', in: ['Thanh toán theo khối lượng thực hiện'], out: ['Vật liệu', 'Nhân công', 'Máy móc', 'Thầu phụ']},
      {name: 'Nghiệm thu', in: ['Thanh toán theo khối lượng thực hiện'], out: ['Vật liệu', 'Nhân công', 'Máy móc', 'Thầu phụ']},
      {name: 'Quyết toán', in: ['Thu hồi công nợ', 'Thu hồi tiền giữ lại bảo hành'], out: ['Chi phí bảo hành bằng tiền']}
    ],
    inflow: [0, 0, 0, .35, .12, 0, .2, .35, .5, .55, .55, .5, .5, .4, .35],
    outflow: [.05, .05, 0, .25, .35, .45, .55, .6, .6, .4, .28, .2, .15, .1, .12]
  },
  {
    id: 'civil', title: 'Nhà thầu dân dụng & nhà xưởng',
    stages: [
      {name: 'Ký hợp đồng', in: [], out: [], tip: 'Ký hợp đồng, hình thành backlog; chưa phát sinh dòng tiền lớn.'},
      {name: 'Huy động', in: ['Tạm ứng'], out: ['Chi phí thi công khác']},
      {name: 'Thi công kết cấu', in: ['Thanh toán theo tiến độ'], out: ['Vật liệu xây dựng', 'Nhân công', 'Thầu phụ']},
      {name: 'Hoàn thiện', in: ['Thanh toán các hạng mục hoàn thành'], out: ['Vật liệu xây dựng', 'Nhân công', 'Thầu phụ', 'Chi phí hoàn thiện']},
      {name: 'Bàn giao', in: ['Thu hồi công nợ và tiền bảo hành'], out: ['Chi phí thi công và bảo hành khác']}
    ],
    inflow: [0, 0, 0, .3, .1, .05, .25, .35, .4, .35, .45, .5, .65, .6, .55],
    outflow: [.04, .04, .02, .2, .3, .4, .5, .55, .5, .6, .55, .4, .2, .12, .1]
  },
  {
    id: 'bot', title: 'Đầu tư & khai thác BOT',
    stages: [
      {name: 'Chuẩn bị', in: [], out: ['Chi phí chuẩn bị dự án']},
      {name: 'Xây dựng', in: [], out: ['CAPEX xây dựng']},
      {name: 'Bắt đầu thu phí', in: ['Tiền thu phí sử dụng công trình'], out: ['CAPEX xây dựng (hoàn tất)', 'Chi phí vận hành']},
      {name: 'Khai thác ổn định', in: ['Tiền thu phí sử dụng công trình', 'Các khoản thu khác của dự án, nếu có'], out: ['Chi phí vận hành', 'Chi phí bảo trì', 'CAPEX sửa chữa lớn', 'Thuế và các khoản chi bằng tiền phù hợp']},
      {name: 'Chuyển giao', in: ['Tiền thu phí đến hết thời hạn'], out: ['Chi phí vận hành, bảo trì đến khi chuyển giao']}
    ],
    inflow: [0, 0, 0, 0, 0, 0, .2, .3, .4, .5, .55, .55, .3, 0, 0],
    outflow: [.1, .1, .05, .3, .45, .5, .45, .25, .2, .15, .1, .35, .1, .08, .05],
    // Đường nét đứt tùy chọn: sau tài trợ = trước tài trợ + giải ngân nợ vay − trả gốc và lãi vay.
    debtDraw: [0, 0, 0, .3, .5, .55, .35, .1, 0, 0, 0, 0, 0, 0, 0],
    debtService: [0, 0, 0, 0, 0, .05, .1, .2, .25, .3, .3, .3, .3, .2, .1]
  }
];

const NOTE = 'Biểu đồ minh họa đặc trưng dòng tiền theo vòng đời dự án, không đại diện cho quy mô, thời gian hoặc hiệu quả đầu tư thực tế.';
const ROW_H = 36;

/* ======================= Tooltip dùng chung ======================= */
function tooltip(root) {
  const tip = el('div', 'xm-tip'); tip.setAttribute('role', 'tooltip'); tip.hidden = true; root.append(tip);
  const show = (target, html) => {
    tip.innerHTML = html; tip.hidden = false;
    const r = root.getBoundingClientRect(), t = target.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = t.left - r.left + t.width / 2 - w / 2; x = Math.max(4, Math.min(x, r.width - w - 4));
    let y = t.top - r.top - h - 8; if (y < 0) y = t.bottom - r.top + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const hide = () => { tip.hidden = true; };
  root.addEventListener('pointerover', e => { const n = e.target.closest('[data-tip]'); if (n) show(n, n.dataset.tip); });
  root.addEventListener('pointerout', e => { if (e.target.closest('[data-tip]')) hide(); });
  root.addEventListener('focusin', e => { const n = e.target.closest('[data-tip]'); if (n) show(n, n.dataset.tip); });
  root.addEventListener('focusout', hide);
  return {show, hide};
}

/* ======================= LifecycleChart ======================= */
function lifecycleChart(M, state) {
  const root = el('div', 'xm-life');
  root.dataset.model = M.id;
  const phaseOf = (b, p) => b.a < (p + 1) * 4 && b.b > p * 4; // thanh có chạm giai đoạn p không
  const head = `<div class="xm-row xm-head"><span class="xm-lab"></span><div class="xm-ph-row">${M.phases.map((p, i) => `<button type="button" class="xm-ph" data-ph="${i}" aria-pressed="false"><small>${String(i + 1).padStart(2, '0')}</small>${esc(p)}</button>`).join('')}</div></div>`;
  const rows = M.rows.map((r, ri) => `<div class="xm-row" data-ri="${ri}" style="--c:${KIND[r.kind]}"><span class="xm-lab">${esc(r.label)}</span><div class="xm-track">${r.bars.map((b, bi) => `<i class="xm-bar${b.fade ? ' xm-fade' : ''}${b.open ? ' xm-open' : ''}${b.dash ? ' xm-dash' : ''}" tabindex="0" style="grid-column:${b.a + 1} / ${b.b + 1};--d:${ri * 40 + bi * 25}ms" data-tip="<b>${esc(r.label)}</b><span>${esc(b.tip)}</span>" aria-label="${esc(r.label + ': ' + b.tip)}">${b.txt ? `<em>${esc(b.txt)}</em>` : ''}</i>`).join('')}</div></div>`).join('');
  root.innerHTML = `<div class="xm-scroll"><div class="xm-grid">${head}<div class="xm-body"><div class="xm-guides" aria-hidden="true"><u></u><u></u><u></u><u></u></div>${rows}</div></div></div>`;
  root.addEventListener('click', e => {
    const b = e.target.closest('.xm-ph'); if (!b) return;
    const p = +b.dataset.ph; state.phase = state.phase === p ? null : p; mark();
  });
  function mark() {
    const p = state.phase;
    root.querySelectorAll('.xm-ph').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.ph === p)));
    root.querySelectorAll('.xm-body .xm-row').forEach(rowEl => {
      const r = M.rows[+rowEl.dataset.ri];
      rowEl.classList.toggle('xm-dim', p != null && !r.bars.some(b => phaseOf(b, p)));
    });
  }
  mark();
  return root;
}

/* ======================= CashFlowChart ======================= */
function cashFlowChart(P, selected) {
  const W = 360, H = 250, L = 8, R = 8, T = 14, B = 42, n = P.inflow.length, per = n / P.stages.length;
  const cum = []; P.inflow.forEach((v, i) => cum.push((cum[i - 1] || 0) + v - P.outflow[i]));
  const post = P.debtDraw ? cum.map((v, i) => v + P.debtDraw.slice(0, i + 1).reduce((s, x) => s + x, 0) - P.debtService.slice(0, i + 1).reduce((s, x) => s + x, 0)) : null;
  const all = [...P.inflow, ...P.outflow.map(v => -v), ...cum, ...(post || [])];
  const hi = Math.max(...all, 0) * 1.08, lo = Math.min(...all, 0) * 1.08;
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const cw = (W - L - R) / n, bw = cw * .62;
  const x = i => L + i * cw + cw / 2;
  const line = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const stageW = (W - L - R) / P.stages.length;
  const bars = P.inflow.map((v, i) => `${v ? `<rect class="xm-cin" x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" rx="2"/>` : ''}${P.outflow[i] ? `<rect class="xm-cout" x="${(x(i) - bw / 2).toFixed(1)}" y="${y(0).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(-P.outflow[i]) - y(0)).toFixed(1)}" rx="2"/>` : ''}`).join('');
  const guides = P.stages.map((s, i) => i ? `<line class="xm-gl" x1="${(L + i * stageW).toFixed(1)}" x2="${(L + i * stageW).toFixed(1)}" y1="${T - 4}" y2="${H - B + 6}"/>` : '').join('');
  const labels = P.stages.map((s, i) => { const cx = L + i * stageW + stageW / 2, w = s.name.split(' '), mid = Math.ceil(w.length / 2), a = w.slice(0, mid).join(' '), b2 = w.slice(mid).join(' ');
    return `<text class="xm-sl" x="${cx.toFixed(1)}" y="${H - B + 18}" text-anchor="middle">${esc(a)}${b2 ? `<tspan x="${cx.toFixed(1)}" dy="11">${esc(b2)}</tspan>` : ''}</text>`; }).join('');
  const hover = P.stages.map((s, i) => {
    const html = `<b>${esc(s.name)}</b>${s.tip ? `<span>${esc(s.tip)}</span>` : ''}${s.in.length ? `<span><em class="xm-t-in">Dòng tiền vào:</em> ${s.in.map(esc).join('; ')}</span>` : ''}${s.out.length ? `<span><em class="xm-t-out">Dòng tiền ra:</em> ${s.out.map(esc).join('; ')}</span>` : ''}`;
    return `<rect class="xm-hit" tabindex="0" x="${(L + i * stageW).toFixed(1)}" y="0" width="${stageW.toFixed(1)}" height="${H - B + 24}" data-tip="${esc(html)}" aria-label="${esc(s.name)}"/>`;
  }).join('');
  const fig = el('figure', 'xm-cf' + (P.id === selected ? ' xm-on' : '')); fig.dataset.model = P.id;
  fig.innerHTML = `<figcaption>${esc(P.title)}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dòng tiền minh họa theo vòng đời: ${esc(P.title)}. ${esc(P.stages.map(s => s.name).join(' → '))}">
      ${guides}<line class="xm-zero" x1="${L}" x2="${W - R}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}"/><text class="xm-zl" x="${W - R}" y="${(y(0) - 4).toFixed(1)}" text-anchor="end">mốc 0</text>
      ${bars}${post ? `<path class="xm-line xm-post" d="${line(post)}"/>` : ''}<path class="xm-line" d="${line(cum)}"/>${labels}${hover}
    </svg>`;
  return fig;
}

/* ======================= Ghép section ======================= */
function view(opts = {}) {
  const models = businessModelLifecycles, state = {cur: models[0].id, phase: null};
  const root = el('div', 'xm-root');

  // 1. Vòng đời dự án theo mô hình kinh doanh
  const s1 = el('section', 'xm-sec'); s1.append(el('h3', 'xf-q', '<span class="xm-n">1.1</span>Vòng đời dự án theo mô hình kinh doanh'));
  const tabs = el('div', 'xm-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Mô hình kinh doanh');
  tabs.innerHTML = models.map(m => `<button type="button" role="tab" id="xm-tab-${m.id}" data-m="${m.id}" aria-controls="xm-panel" aria-selected="${m.id === state.cur}" tabindex="${m.id === state.cur ? 0 : -1}">${esc(m.label)}</button>`).join('');
  const meta = el('div', 'xm-meta');
  const panel = el('div', 'xm-panel'); panel.id = 'xm-panel'; panel.setAttribute('role', 'tabpanel');
  s1.append(tabs, meta, panel);

  // 2. Đặc trưng dòng tiền theo mô hình kinh doanh
  const s2 = el('section', 'xm-sec'); s2.append(el('h3', 'xf-q', '<span class="xm-n">1.2</span>Dòng tiền thay đổi như thế nào trong vòng đời dự án?'));
  const legend = el('div', 'xm-legend', `<span><i class="xm-sw" style="background:${KIND.inflow}"></i>Dòng tiền vào</span><span><i class="xm-sw" style="background:${KIND.cost}"></i>Dòng tiền ra</span><span><i class="xm-ln"></i>Dòng tiền thuần lũy kế (trước tài trợ)</span><span><i class="xm-ln xm-ln-d"></i>Lũy kế sau tài trợ, chỉ BOT: gồm giải ngân nợ vay, trả gốc và lãi vay; không phải cổ tức hay tiền đã chia cho cổ đông</span>`);
  const charts = el('div', 'xm-charts');
  const note = el('p', 'xm-note', esc(NOTE));
  s2.append(legend, charts, note);
  root.append(s1, s2);
  if (opts.source) root.append(el('div', 'pw-src', opts.source));
  const tip = tooltip(root);

  function drawCharts() { charts.replaceChildren(...businessModelCashFlowProfiles.map(p => cashFlowChart(p, state.cur))); }
  function drawLife(animate) {
    const m = models.find(x => x.id === state.cur);
    meta.innerHTML = `<small>Doanh nghiệp tham chiếu</small>${m.tickers.map(t => `<span class="xm-tk">${esc(t)}</span>`).join('')}${m.note ? `<small class="xm-mix">${esc(m.note)}</small>` : ''}`;
    panel.setAttribute('aria-labelledby', 'xm-tab-' + m.id);
    const chart = lifecycleChart(m, state);
    if (animate) chart.classList.add('xm-enter');
    panel.replaceChildren(chart);
    charts.querySelectorAll('.xm-cf').forEach(f => f.classList.toggle('xm-on', f.dataset.model === m.id));
  }
  function pick(id, focus) {
    if (id === state.cur) return;
    state.cur = id; state.phase = null; tip.hide();
    tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.m === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    drawLife(true);
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) pick(b.dataset.m); });
  tabs.addEventListener('keydown', e => {
    const ids = models.map(m => m.id), i = ids.indexOf(state.cur); let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % ids.length; else if (e.key === 'ArrowLeft') j = (i + ids.length - 1) % ids.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = ids.length - 1;
    if (j != null) { e.preventDefault(); pick(ids[j], true); }
  });
  drawCharts(); drawLife(false);
  return root;
}

window.XdModels = {view, businessModelLifecycles, businessModelCashFlowProfiles};
})();
