/* Nhựa · Tổng quan ngành › Bản đồ ngành › 0.1 "Chuỗi giá trị ngành nhựa Việt Nam" (nh-01, #chNhChain). Thiết kế lại 09/12/2026 theo yêu cầu người dùng.
   Dạng sơ đồ dòng chảy (không phải Sankey: chưa có khối lượng luân chuyển giữa các mắt xích):
     Tầng 1  Thượng nguồn hóa dầu: nguồn gốc → nguyên liệu hóa dầu → monomer → polymer, 6 nhánh; cột cuối là cơ cấu tiêu thụ hạt nhựa Việt Nam 2024.
             Dưới đó: nguồn cung hạt nhựa cho Việt Nam (sản xuất trong nước · nhập khẩu · phụ gia CaCO3).
     Tầng 2–5 Swimlane 4 hàng (bao bì · xây dựng · gia dụng · kỹ thuật) × 4 cột (nguyên liệu → công nghệ → sản phẩm → thị trường).
     Tầng 6  Vòng tái chế, nét đứt xanh ngọc, đọc từ phải sang trái và quay lại cột nguyên liệu.
   Chỉ dùng số đã có trên trang (plastic-config.js: chNhResinVN, chNhMixVN, chNhCostVN, chNhImport, chNhExport, chNhExportMix, chNhPipeShare, chNhPackVN,
   chNhBag, chNhSPC, chNhMachine, nhTimeline) — không ước tính thêm. Mã cổ phiếu xếp theo mảng chính, đã đối chiếu mô tả hoạt động trên Vietcap IQ (09/12/2026):
   HCD là nhà phân phối hạt nhựa nguyên sinh và thép (không phải nhà sản xuất ống) nên đặt ở khâu nhập khẩu, phân phối hạt nhựa.
   Rê chuột / focus vào một khâu: sáng các mắt xích liên quan, hiện tooltip. Màn hình hẹp: khung cuộn ngang. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const COL = {pack: '#1D2678', build: '#861C52', home: '#2F6FC0', tech: '#2A9FA3', up: '#5E6778', loop: '#1F8A8C'};

/* ---------- Doanh nghiệp (mô tả rút từ Vietcap IQ, BCTN; thị phần ống từ chNhPipeShare 2024) ---------- */
const CO = {
  BSR: 'Lọc hóa dầu Bình Sơn · vận hành lọc dầu Dung Quất 6,5 triệu tấn dầu thô/năm; sản xuất hạt nhựa PP',
  HCD: 'HCD · nhập khẩu, phân phối hạt nhựa nguyên sinh (đối tác Hàn Quốc, Nhật Bản, Thái Lan); kinh doanh thép xây dựng',
  HII: 'An Tiến Industries · thương mại hạt nhựa nguyên sinh; hạt phụ gia CaCO₃ 150.000 tấn/năm, bột đá 222.000 tấn/năm; công ty con của APH',
  PLP: 'Nhựa và Khoáng sản Pha Lê · phụ gia nhựa (filler masterbatch)',
  AAA: 'Nhựa An Phát Xanh · 7 nhà máy bao bì 108.000 tấn/năm, chủ yếu túi màng đơn xuất khẩu hơn 70 thị trường; nhà máy phụ gia CaCO₃ 222.000 tấn/năm',
  TDP: 'Thuận Đức · bao bì PP, manh dệt, túi PP; hạt nhựa tái chế; 5 nhà máy, xuất khẩu Nhật Bản, Mỹ, EU',
  TPP: 'Tân Phú Việt Nam · bao bì và phụ tùng nhựa từ HDPE, PET, PP, ABS; 3 nhà máy 2.000 tấn/tháng; bán qua siêu thị',
  BMP: 'Nhựa Bình Minh · ống uPVC, HDPE, PP-R và phụ kiện, mạnh miền Nam; công ty con của SCG · thị phần ống 2024: 23%',
  NTP: 'Nhựa Tiền Phong · ống nhựa và phụ kiện, mạnh miền Bắc · thị phần ống 2024: 32%',
  DNP: 'DNP Holding · ống, phụ kiện PVC, HDPE cho xây dựng, cấp thoát nước, điện lực; thêm nước sạch, đồng hồ nước, bao bì · thị phần ống 2024: 9,3%',
  HSG: 'Hoa Sen · tôn, thép mạ là chính; ống nhựa là mảng phụ · thị phần ống 2024: 13%',
  VTZ: 'Nhựa Việt Thành · nhựa gia dụng, công nghiệp; ~40.000 tấn sản phẩm/năm; 78 nhà phân phối, 147 hệ thống siêu thị',
  NHH: 'Nhựa Hà Nội · linh kiện xe máy, ô tô, điện - điện tử, khuôn mẫu chính xác cho Honda, Toyota, Panasonic, LG'
};
const tk = (t, c) => `<button type="button" class="pvn-tk" style="--c:${c}" data-tip="${esc(CO[t] || t)}">${t}</button>`;
const tks = (list, c) => `<span class="pvn-tks">${list.map(t => tk(t, c)).join('')}</span>`;
const chips = list => `<span class="pvn-chips">${list.map(x => `<i>${esc(x)}</i>`).join('')}</span>`;
const nf = v => String(v).replace('.', ',');

/* ---------- Tầng 1: thượng nguồn ---------- */
const RES = [
  // khóa, monomer, polymer, mô tả polymer, tỷ trọng tiêu thụ VN 2024 (chNhResinVN; null = nằm trong "Khác")
  ['pe', 'Ethylene', 'PE', 'HDPE · LDPE · LLDPE', 28.7, 'Ethylene từ cracking naphtha, ethane', 'HDPE: ống cấp nước, chai, can · LDPE, LLDPE: màng, túi'],
  ['pp', 'Propylene', 'PP', 'homo · copolymer', 25.6, 'Propylene từ cracking, lọc dầu hoặc khử hydro propane', 'Bao dệt, màng, hộp, đồ gia dụng, linh kiện'],
  ['pvc', 'VCM', 'PVC', 'uPVC · PVC dẻo', 12.6, 'VCM = ethylene + clo (điện phân muối)', 'Ống uPVC, thanh profile, sàn SPC'],
  ['pet', 'PTA + MEG', 'PET', 'chai · tấm · sợi', null, 'PTA từ paraxylene; MEG từ ethylene', 'Chai nước, khay, màng, sợi'],
  ['ps', 'Styrene', 'PS', 'GPPS · HIPS · EPS', null, 'Styrene từ benzene và ethylene', 'Hộp, khay, vỏ thiết bị, xốp EPS'],
  ['eng', 'Monomer và hóa chất khác', 'ABS · PA · PC', 'nhựa kỹ thuật', null, 'Butadiene, acrylonitrile, caprolactam, BPA…', 'Vỏ thiết bị điện tử, linh kiện xe, chi tiết chịu lực']
];
function upstream() {
  const mx = 34, bar = v => `<span class="pvn-bar"><b style="width:${Math.min(100, v / mx * 100)}%"></b></span><em>${nf(v)}%</em>`;
  const rows = RES.map(([k, mono, poly, sub, v, tipM, tipP], i) => {
    const r = i + 2;
    return `<div class="pvn-n pvn-mono" data-r="${k}" style="grid-row:${r}" tabindex="0" data-tip="${esc(tipM)}">${esc(mono)}</div>
      <span class="pvn-ar" data-r="${k}" style="grid-column:6;grid-row:${r}"></span>
      <div class="pvn-n pvn-poly" data-r="${k}" style="grid-row:${r}" tabindex="0" data-tip="${esc(poly + ': ' + tipP)}"><b>${esc(poly)}</b><small>${esc(sub)}</small></div>
      ${v != null ? `<div class="pvn-share" data-r="${k}" style="grid-row:${r}">${bar(v)}</div>` : ''}`;
  }).join('');
  return `<div class="pvn-up" role="group" aria-label="Thượng nguồn hóa dầu: dầu thô, khí, muối thành nguyên liệu hóa dầu, monomer và polymer">
    ${['Nguồn gốc', 'Nguyên liệu hóa dầu', 'Monomer, hóa chất trung gian', 'Sản xuất polymer (hạt nhựa)', 'Tiêu thụ tại Việt Nam · 2024'].map((t, i) => `<div class="pvn-h" style="grid-column:${[1, 3, 5, 7, 9][i]}">${t}</div>`).join('')}
    <div class="pvn-n pvn-tall pvn-src" style="grid-column:1;grid-row:2/span 6">
      ${[['Dầu thô', 'Lọc dầu cho naphtha, condensate'], ['Khí thiên nhiên', 'Tách khí cho ethane, propane, LPG'], ['Muối', 'Điện phân cho clo, dùng làm VCM → PVC']].map(([n, t]) => `<span class="pvn-src-i" tabindex="0" data-tip="${esc(t)}">${n}</span>`).join('')}
    </div>
    <span class="pvn-ar pvn-ar-tall" style="grid-column:2;grid-row:2/span 6"></span>
    <div class="pvn-n pvn-tall pvn-feed" style="grid-column:3;grid-row:2/span 6" tabindex="0" data-tip="Cracking hơi nước tách naphtha, ethane thành olefin (ethylene, propylene) và aromatic (benzene, paraxylene)">
      <b>Cracking, reforming</b>
      ${chips(['Naphtha', 'Ethane, propane, LPG', 'Clo'])}
      <small>Olefin: ethylene, propylene<br>Aromatic: benzene, paraxylene</small>
    </div>
    <span class="pvn-ar pvn-ar-tall" style="grid-column:4;grid-row:2/span 6"></span>
    ${rows}
    <div class="pvn-share pvn-share-other" style="grid-row:5/span 3"><span class="pvn-brk"></span><span class="pvn-share-o">${bar(33.1)}<small>Khác: PET, PS, ABS, PA, PC…</small></span></div>
  </div>`;
}

/* ---------- Nguồn cung hạt nhựa cho Việt Nam ---------- */
function supply() {
  const IMP = [['2022', 7.12], ['2023', 6.81], ['2024', 8.43], ['2025', 9.66], ['10T/26', 8.00]]; // chNhImport, triệu tấn
  const cols = IMP.map(([y, v], i) => `<span class="pvn-col${i === IMP.length - 1 ? ' last' : ''}" title="${y}: ${nf(v.toFixed(2))} triệu tấn"><span class="pvn-cb"><small>${nf(v.toFixed(1))}</small><b style="height:${v / 10 * 100}%"></b></span><em>${y}</em></span>`).join('');
  return `<div class="pvn-sup" role="group" aria-label="Nguồn cung hạt nhựa cho Việt Nam: sản xuất trong nước và nhập khẩu">
    <div class="pvn-n pvn-sbox">
      <div class="pvn-st">Sản xuất trong nước</div>
      <div class="pvn-cap"><span style="flex:2.7"><b>~2,7</b> triệu tấn/năm · công suất cuối 2024</span><span class="add" style="flex:1.4"><b>+1,4</b> Long Sơn PE, PP · T8/2025</span></div>
      <div class="pvn-who"><span>Doanh nghiệp</span>${tk('BSR', COL.up)}<i class="pvn-plain" tabindex="0" data-tip="Tổ hợp hóa dầu Long Sơn (SCG) · PE, PP; chưa niêm yết tại Việt Nam">Long Sơn (SCG)</i></div>
    </div>
    <div class="pvn-n pvn-sbox">
      <div class="pvn-st">Nhập khẩu <small>chất dẻo nguyên liệu, triệu tấn</small></div>
      <div class="pvn-imp"><span class="pvn-cols" role="img" aria-label="${IMP.map(([y, v]) => y + ' ' + nf(v.toFixed(2))).join(', ')} triệu tấn">${cols}</span>
        <span class="pvn-kpi"><b>8,00</b> triệu tấn<small>11,55 tỷ USD · 10T/2026</small></span></div>
      <div class="pvn-who"><span>Phân phối</span>${tk('HCD', COL.up)}${tk('HII', COL.up)}</div>
    </div>
    <div class="pvn-n pvn-sbox pvn-sbox-s">
      <div class="pvn-st">Phụ gia, bột màu</div>
      <small class="pvn-sm">Hạt phụ gia CaCO₃ (filler masterbatch), bột đá</small>
      <div class="pvn-who"><span>Doanh nghiệp</span>${tk('HII', COL.up)}${tk('PLP', COL.up)}${tk('AAA', COL.up)}</div>
    </div>
  </div>
  <div class="pvn-down"><span>Hạt nhựa, phụ gia vào nhà máy gia công</span></div>`;
}

/* ---------- Tầng 2–5: swimlane ---------- */
const LANES = [
  {k: 'pack', name: 'Nhựa bao bì', share: 35, r: 'pe pp pet', raw: ['PE', 'PP', 'PET'], tech: ['Thổi màng', 'Thổi chai', 'Dệt bao', 'In, ghép màng'],
    prod: ['Túi nhựa', 'Màng phức', 'Chai lọ', 'Bao dệt'], tk: ['AAA', 'TDP', 'TPP'],
    mix: {lbl: 'Bao bì nội địa 2023', items: [['Màng phức', 60], ['Chai', 25], ['Màng đơn', 15]]},
    mkt: ['FMCG', 'Thực phẩm, đồ uống', 'Bán lẻ', 'Nông nghiệp', 'Xuất khẩu'], ex: 'Túi nhựa 16%', note: 'Túi nhựa xuất khẩu 2024: <b>1,08 tỷ USD</b>, EU · Nhật Bản · Mỹ 78%'},
  {k: 'build', name: 'Nhựa xây dựng', share: 25, r: 'pvc pe pp', raw: ['PVC', 'HDPE', 'PP-R', 'CaCO₃'], tech: ['Ép đùn', 'Ép phun', 'Cán', 'Ghép lớp'],
    prod: ['Ống nhựa', 'Phụ kiện', 'Sàn SPC', 'Thanh profile'], tk: ['NTP', 'BMP', 'HSG', 'DNP'],
    mix: {lbl: 'Thị phần ống nhựa 2024', items: [['NTP', 32], ['BMP', 23], ['HSG', 13], ['DNP', 9.3], ['Khác', 21.9]]},
    mkt: ['Bất động sản', 'Xây dựng dân dụng', 'Hạ tầng', 'Cấp thoát nước', 'Xuất khẩu'], ex: 'Đồ xây lắp 26% · ống 2%', note: 'Ống: ~70% nhà ở, ~20% hạ tầng · sàn SPC Việt Nam <b>49,6%</b> lượng Mỹ nhập 2024'},
  {k: 'home', name: 'Nhựa gia dụng', share: 22, r: 'pp pe ps eng', raw: ['PP', 'PE', 'PS', 'ABS'], tech: ['Ép phun', 'Thổi khuôn', 'Định hình nhiệt'],
    prod: ['Hộp đựng', 'Đồ nhà bếp', 'Bàn ghế', 'Đồ gia dụng'], tk: ['VTZ'],
    mkt: ['Hộ gia đình', 'Siêu thị', 'Hệ thống bán lẻ'], ex: 'Gia dụng 9%', note: ''},
  {k: 'tech', name: 'Nhựa kỹ thuật', share: 18, r: 'eng pp pe', raw: ['ABS', 'PA', 'PC', 'PP', 'Compound'], tech: ['Ép phun chính xác', 'Ép đùn', 'Gia công khuôn'],
    prod: ['Linh kiện', 'Vỏ thiết bị', 'Chi tiết công nghiệp'], tk: ['NHH'],
    mkt: ['Ô tô, xe máy', 'Điện tử', 'Thiết bị công nghiệp', 'Doanh nghiệp FDI'], ex: 'Linh kiện xe, đồ đạc 4% · SP công nghiệp 4%', note: 'Linh kiện ô tô, điện tử vẫn nhập khẩu nhiều'}
];
const SHADE = ['1', '.72', '.5', '.34', '.2'];
function lanes() {
  const head = `<div class="pvn-mh" style="grid-column:1"><span>Nguyên liệu</span><small>Nguyên vật liệu <b>~76%</b> chi phí</small><small>Hạt nhựa ~80% nguyên vật liệu (2024)</small></div>
    <div class="pvn-mh" style="grid-column:3"><span>Công nghệ sản xuất</span><small>Máy móc nhập khẩu toàn bộ</small><small><b>70%</b> giá trị máy nhập từ Trung Quốc (2024)</small></div>
    <div class="pvn-mh" style="grid-column:5"><span>Sản phẩm</span><small>% sản lượng 2024 · tổng <b>11,65</b> triệu tấn</small></div>
    <div class="pvn-mh" style="grid-column:7"><span>Thị trường tiêu thụ</span><small><span class="pvn-split"><b style="flex:78">Nội địa ~78%</b><i style="flex:22">XK ~22%</i></span>doanh thu 2024</small></div>`;
  const body = LANES.map((L, i) => {
    const r = i + 2, c = COL[L.k], g = `data-g="${L.k}" data-r="${L.r}" style="--c:${c};grid-row:${r}`;
    const mix = L.mix ? `<span class="pvn-mix" role="img" aria-label="${esc(L.mix.lbl + ': ' + L.mix.items.map(([n, v]) => n + ' ' + nf(v) + '%').join(', '))}">
        <small>${esc(L.mix.lbl)}</small><span class="pvn-stack">${L.mix.items.map(([n, v], j) => `<b style="flex:${v};opacity:${SHADE[j]}" title="${esc(n)} ${nf(v)}%"></b>`).join('')}</span>
        <span class="pvn-stl">${L.mix.items.map(([n, v]) => `${esc(n)} ${nf(v)}%`).join(' · ')}</span></span>` : '';
    return `<div class="pvn-n pvn-c pvn-raw" ${g};grid-column:1" tabindex="0">${chips(L.raw)}</div>
      <span class="pvn-ar" ${g};grid-column:2"></span>
      <div class="pvn-n pvn-c" ${g};grid-column:3" tabindex="0">${chips(L.tech)}</div>
      <span class="pvn-ar" ${g};grid-column:4"></span>
      <div class="pvn-n pvn-c pvn-prod" ${g};grid-column:5" tabindex="0">
        <div class="pvn-pt"><b>${L.name}</b><span class="pvn-bar"><b style="width:${L.share / 35 * 100}%"></b></span><em>${L.share}%</em></div>
        <small class="pvn-pl">${esc(L.prod.join(' · '))}</small>${mix}${tks(L.tk, c)}
      </div>
      <span class="pvn-ar" ${g};grid-column:6"></span>
      <div class="pvn-n pvn-c pvn-mkt" ${g};grid-column:7" tabindex="0">${chips(L.mkt)}
        <small class="pvn-ex"><span>Tỷ trọng kim ngạch XK 2024</span>${esc(L.ex)}</small>${L.note ? `<small class="pvn-nt">${L.note}</small>` : ''}</div>`;
  }).join('');
  return `<div class="pvn-mx" role="group" aria-label="Bốn nhóm sản phẩm: nguyên liệu, công nghệ, sản phẩm, thị trường">${head}${body}</div>`;
}

/* ---------- Tầng 6: tái chế ---------- */
function loop() {
  const steps = [
    ['Sản phẩm sau sử dụng', 'Bao bì, chai, ống, đồ gia dụng hết vòng đời; không phải sản phẩm nào cũng tái chế được'],
    ['Thu gom phế liệu', 'Thu gom từ hộ gia đình, nhà máy, phế liệu sản xuất'],
    ['Phân loại, xử lý', 'Tách theo loại nhựa, rửa, nghiền'],
    ['Tạo hạt nhựa tái sinh', 'Hạt tái sinh thay một phần hạt nguyên sinh, chủ yếu ở bao bì PP, PE, PET · TDP có mảng hạt nhựa tái chế'],
    ['Quay lại khâu nguyên liệu', 'NĐ 05/2025 (sửa NĐ 08/2022): tỷ lệ tái chế bắt buộc với bao bì PET cứng 22%; HDPE, LDPE, PP, PS cứng 15%; EPS, PVC cứng, nhựa mềm 10%']
  ];
  return `<div class="pvn-loop" role="group" aria-label="Vòng tái chế bổ sung: sản phẩm sau sử dụng, thu gom, phân loại, tạo hạt tái sinh, quay lại nguyên liệu">
    <span class="pvn-up-l" aria-hidden="true"></span><span class="pvn-up-r" aria-hidden="true"></span>
    <span class="pvn-lt"><b>6</b>Vòng tái chế bổ sung<small>một phần sản phẩm thu gom được, hạt tái sinh thay một phần hạt nguyên sinh</small></span>
    <div class="pvn-lsteps">${steps.map(([n, t], i) => `${i ? '<span class="pvn-lar"></span>' : ''}<div class="pvn-n pvn-ls" tabindex="0" data-tip="${esc(t)}"><em>${i + 1}</em>${esc(n)}${i === 3 ? tks(['TDP'], COL.loop) : ''}</div>`).join('')}</div>
  </div>`;
}

const sec = (n, t) => `<div class="pvn-sec"><b>${n}</b>${t}</div>`;
function render() {
  return `<div class="pvn" role="group" aria-label="Chuỗi giá trị ngành nhựa Việt Nam: thượng nguồn hóa dầu, nguồn cung hạt nhựa, bốn nhóm sản phẩm và vòng tái chế">
  <div class="pvn-top">
    <span class="pvn-scale">Toàn ngành 2024 <b>11,65</b> triệu tấn · <b>31,5</b> tỷ USD doanh thu · XK sản phẩm 10T/2026 <b>6,94</b> tỷ USD, +12,7%</span>
    <span class="pvn-leg">${LANES.map(L => `<i style="--c:${COL[L.k]}" data-hl="${L.k}" tabindex="0">${L.name.replace('Nhựa ', '').replace(/^./, c => c.toUpperCase())}</i>`).join('')}<i class="pvn-leg-loop">Tái chế</i></span>
  </div>
  <div class="pvn-scroll" tabindex="0" aria-label="Sơ đồ chuỗi giá trị; cuộn ngang trên màn hình nhỏ"><div class="pvn-wrap">
    ${sec('1', 'Thượng nguồn hóa dầu')}${upstream()}
    ${sec('', 'Nguồn cung hạt nhựa cho Việt Nam')}${supply()}
    ${sec('2–5', 'Gia công và tiêu thụ theo nhóm sản phẩm')}${lanes()}
    ${loop()}
  </div></div>
  <p class="pvn-foot">Kỳ số liệu: cơ cấu hạt nhựa, sản lượng, chi phí, nội địa/xuất khẩu, thị phần ống, cơ cấu kim ngạch XK: 2024 · bao bì nội địa: 2023 · nhập khẩu hạt nhựa, XK sản phẩm: 10T/2026 (Hải quan sơ bộ) · công suất: cuối 2024 và T8/2025. Mã cổ phiếu xếp theo mảng chính (Vietcap IQ, báo cáo thường niên).</p>
  <div class="pvn-tip" role="tooltip" hidden></div>
</div>`;
}

/* ---------- Tương tác: sáng mắt xích liên quan, tooltip ---------- */
function related(root, el) {
  const lane = el.closest('[data-g]')?.dataset.g || el.dataset.hl, res = el.closest('[data-r]:not([data-g])')?.dataset.r;
  if (!lane && !res) return null;
  const on = new Set();
  if (lane) {
    const L = LANES.find(x => x.k === lane);
    root.querySelectorAll(`[data-g="${lane}"]`).forEach(n => on.add(n));
    L.r.split(' ').forEach(r => root.querySelectorAll(`[data-r="${r}"]:not([data-g])`).forEach(n => on.add(n)));
  } else {
    root.querySelectorAll(`[data-r="${res}"]:not([data-g])`).forEach(n => on.add(n));
    root.querySelectorAll('[data-g]').forEach(n => { if (n.dataset.r.split(' ').includes(res)) on.add(n); });
  }
  return on;
}
function clear(root) { root.classList.remove('is-hl'); root.querySelectorAll('.on').forEach(n => n.classList.remove('on')); }
function showTip(root, el) {
  const tip = root.querySelector('.pvn-tip'), t = el.dataset.tip;
  if (!tip || !t) return;
  tip.textContent = t; tip.hidden = false;
  const R = root.getBoundingClientRect(), E = el.getBoundingClientRect(), w = tip.offsetWidth;
  let x = E.left - R.left + E.width / 2 - w / 2; x = Math.max(4, Math.min(x, R.width - w - 4));
  const above = E.top - R.top - tip.offsetHeight - 10;
  tip.style.left = x + 'px'; tip.style.top = (above > 0 ? above : E.bottom - R.top + 8) + 'px';
}
function enter(e) {
  const root = e.target.closest?.('.pvn'); if (!root) return;
  const el = e.target.closest('[data-tip],[data-g],[data-r],[data-hl]');
  clear(root);
  if (!el || !root.contains(el)) { root.querySelector('.pvn-tip').hidden = true; return; }
  const on = related(root, el);
  if (on?.size) { root.classList.add('is-hl'); on.forEach(n => n.classList.add('on')); }
  const tipEl = e.target.closest('[data-tip]');
  if (tipEl && root.contains(tipEl)) showTip(root, tipEl); else root.querySelector('.pvn-tip').hidden = true;
}
function leave(e) {
  const root = e.target.closest?.('.pvn'); if (!root) return;
  if (e.relatedTarget && root.contains(e.relatedTarget)) return;
  clear(root); root.querySelector('.pvn-tip').hidden = true;
}
document.addEventListener('mouseover', enter);
document.addEventListener('focusin', enter);
document.addEventListener('mouseout', leave);
document.addEventListener('focusout', leave);

window.PlasticVC = {render};
})();
