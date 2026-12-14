#!/usr/bin/env node
/* Kiểm tra nghiệm thu dữ liệu bản đồ nhà máy điện (data/power-plants.json, data/power-plant-summary.js) sau rà soát 11/12/2026.
   Chạy: node tests/power-plants.test.cjs   (sau python scripts/build_power_plants.py) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/power-plants.json'), 'utf8'));
const sumTxt = fs.readFileSync(path.join(ROOT, 'data/power-plant-summary.js'), 'utf8');
const SUM = JSON.parse(sumTxt.slice(sumTxt.indexOf('=') + 1).trim().replace(/;$/, ''));
const provs = new Set(D.meta.provinces || []);
const P = D.plants, byId = Object.fromEntries(P.map(p => [p.id, p]));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const counted = p => !p.agg && p.count !== false && p.role !== 'captive';
let fail = 0, pass = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.error('FAIL', msg); } };
const get = id => { const p = byId[id] || byId[(D.meta.redirects || {})[id]]; ok(p, 'thiếu bản ghi ' + id); return p || {}; };
const named = (re, type) => P.filter(p => counted(p) && (!type || p.type === type) && (re.test(fold(p.name)) || (p.aka || []).some(a => re.test(fold(a)))));

// Không cộng trùng các tài sản có tên gọi khác.
[[/za ?hung/, 'Za Hưng'], [/lee ?& ?man|lee man/, 'Lee & Man'], [/thu duc/, 'Thủ Đức'], [/infra 1\b|sp infra 1/, 'SP Infra 1']].forEach(([re, n]) =>
  ok(named(re).filter(p => p.status === 'op').length <= 1, `${n}: nhiều hơn 1 bản ghi vận hành được cộng: ${named(re).map(p => p.id)}`));
ok(named(/nhan hac/).reduce((a, p) => a + (p.mw || 0), 0) <= 59, 'Nhạn Hạc được cộng > 59 MW');
const mw = id => get(id).mw;
ok(mw('thuy-dien-hoa-binh-hydro') === 1920 && mw('thuy-dien-hoa-binh-mo-rong-hydro') === 480, 'Hòa Bình 1920 + 480');
ok(mw('thuy-dien-ialy-hydro') === 720 && mw('thuy-dien-ialy-mo-rong-hydro') === 360, 'Ialy 720 + 360');
ok(named(/thac mo/, 'hydro').reduce((a, p) => a + (p.mw || 0), 0) === 225, 'Thác Mơ tổng 225');
ok(mw('thuy-dien-dak-r-tih-bac-tren-hydro') === 82 && named(/dak r ?['’]?tih/, 'hydro').reduce((a, p) => a + (p.mw || 0), 0) === 144, "Đắk R'Tih 82 + 62");
ok(mw('thuy-dien-serepok-4-hydro') === 80 && mw('thuy-dien-serepok-4a-hydro') === 64, 'Srêpốk 4 (80) tách 4A (64)');
ok(mw('thuy-dien-krong-no-2-hydro') === 30 && get('thuy-dien-krong-no-2-hydro').type === 'hydro', 'Krông Nô 2 = 30, thủy điện');
const kn3 = P.find(p => /krong no 3/.test(fold(p.name)));
ok(kn3 && kn3.mw === 18 && kn3.type === 'hydro', 'Krông Nô 3 = 18, thủy điện');
ok(!named(/thien tan/).some(p => p.status === 'op'), 'Thiên Tân không được cộng vào tổng vận hành');
const pt2 = P.find(p => /phuoc thai 2/.test(fold(p.name)) && p.type === 'solar');
ok(pt2 && pt2.mw === 87.5 && pt2.mwp === 100, 'Phước Thái 2: 87,5 MWac + 100 MWp');
const eas = P.find(p => /ea sup/.test(fold(p.name)) && p.type === 'solar' && !p.agg && p.count !== false);
ok(eas && eas.mw === 600 && eas.mwp === 831, 'Ea Súp 600 MWac / 831 MWp');
ok(get('thuy-dien-tri-an-mo-rong-hydro').status === 'con', 'Trị An mở rộng: đang xây');
ok(get('thuy-dien-tich-nang-bac-ai-hydro').status === 'con', 'Bác Ái: đang xây');

// Quy tắc chung.
const today = new Date().toISOString().slice(0, 10);
P.forEach(p => {
  ok(p.region !== 'S' || provs.has(p.prov), `${p.id}: miền S nhưng tỉnh ngoài bộ 63 tỉnh (${p.prov})`);
  ok(p.lat !== 0 && p.lon !== 0, `${p.id}: tọa độ 0`);
  ok((p.lat == null) === (p.lon == null), `${p.id}: thiếu một trong hai tọa độ`);
  const pc = p.detail && p.detail.planned_cod;
  ok(!(p.status === 'op' && pc && String(pc) > today && !p.cod), `${p.id}: vận hành nhưng chỉ có COD dự kiến tương lai ${pc}`);
  ok(!(p.cod && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(p.cod)), `${p.id}: COD không phải ngày/năm thực tế (${p.cod})`);
  ok(!(p.mw == null && p.mwp == null && p.count === false && !p.count_note), `${p.id}: count:false thiếu count_note`);
  ok(!(p.count === false && !p.count_note), `${p.id}: count:false thiếu count_note`);
});
ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(JSON.stringify(D).replace(/\\u00[01][0-9a-f]/gi, m => String.fromCharCode(parseInt(m.slice(2), 16)))), 'có ký tự điều khiển trong dữ liệu');
const ids = new Set(P.map(p => p.id));
ok(ids.size === P.length, 'id trùng');

// Tóm tắt khớp với danh sách nhà máy (cùng quy tắc cộng).
const TG = {coal: 'coal', gas: 'gas', oil: 'gas', lng: 'lng', hydro: 'hydro', wind: 'wind', solar: 'solar'};
const s = {};
P.filter(counted).forEach(p => { if (p.status === 'op') { const k = TG[p.type] || 'other'; s[k] = (s[k] || 0) + (p.mw || 0); } });
Object.entries(SUM.types).forEach(([k, g]) => ok(Math.abs(g.op_mw - Math.round(s[k] || 0)) <= 0, `tóm tắt ${k}: ${g.op_mw} ≠ ${Math.round(s[k] || 0)}`));
ok(SUM.captive && SUM.captive.op_mw >= 0, 'tóm tắt thiếu nhóm tự dùng');

// Baseline 504 bản ghi: mọi id cũ còn hoặc có redirect.
const base = path.join(ROOT, 'data/power/plants/baseline-ids.json');
if (fs.existsSync(base)) JSON.parse(fs.readFileSync(base, 'utf8')).forEach(id => ok(ids.has(id) || (D.meta.redirects || {})[id], 'id baseline mất: ' + id));

console.log(`power-plants: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
