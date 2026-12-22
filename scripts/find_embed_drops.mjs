#!/usr/bin/env node
// Tìm các <script> mà một tab của dashboard không cần, ghi vào data/embed-pages.json cho build_embed_pages.py (21/12/2026).
// Cách làm: mở bản đầy đủ, chép lại các chart trong tab (vẽ được hay không) và lỗi JS; rồi thử bỏ từng file, nặng trước,
// giữ việc bỏ nếu mọi chart của tab vẫn y như cũ và không phát sinh lỗi mới. Chạy trên máy (Chrome), mỗi tab ~10–20 phút:
//   node --experimental-websocket scripts/find_embed_drops.mjs Dau-khi mt2 [mt4 …]
import { readFileSync, writeFileSync, statSync, unlinkSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), CONF = join(ROOT, 'data/embed-pages.json');
const [dash, ...tabs] = process.argv.slice(2); if (!dash || !tabs.length) { console.error('Cần: <ngành> <tab> …'); process.exit(1); }
const PORT = 8765 + Math.floor(Math.random() * 500), srv = spawn('python3', ['-m', 'http.server', PORT, '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const TAG = /<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"[^>]*>\s*<\/script>\n?/g, full = readFileSync(join(ROOT, dash, 'index.html'), 'utf8');
const size = (p) => { try { return statSync(join(ROOT, dash, p)).size; } catch { return 0; } };
const all = [...new Set([...full.matchAll(TAG)].map((m) => m[1]).filter((p) => !/^https?:/.test(p)))];
const TRY = join(ROOT, dash, '.embed-try.html');
const page = (drop) => full.replace(TAG, (m, p) => (drop.has(p) ? '' : m));
// Ảnh chụp tab: từng thẻ chart trong pane (khóa = id/data-block-id/tên) → đã vẽ hay chưa; kèm lỗi JS
async function probe(b, drop, tab) {
  writeFileSync(TRY, page(drop)); const errs = [];
  const h = (m) => { if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text || '').split('\n')[0]); };
  b.on(h);
  await b.goto(`http://127.0.0.1:${PORT}/${dash}/.embed-try.html?lazy=0`, 1500);
  const snap = await b.eval(async (tab) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 40 && !document.querySelector(`button[data-tab="${tab}"]`); i++) await sleep(250);
    document.querySelector(`button[data-tab="${tab}"]`)?.click(); await sleep(2500);
    const pane = document.getElementById('pane-' + tab); if (!pane) return null;
    pane.querySelectorAll('details').forEach((d) => { d.open = true; }); await sleep(1500);
    // canvas không phải Chart.js (Bank…): coi là đã vẽ nếu khác một canvas trống cùng cỡ
    const blank = {}, drawn = (c) => { try { const k = c.width + 'x' + c.height; if (!(k in blank)) { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; blank[k] = e.toDataURL(); } return c.toDataURL() !== blank[k]; } catch { return true; } };
    const out = {}, grab = () => pane.querySelectorAll('.fs-share-host,[data-block-id]').forEach((n, i) => {
      const t = n.querySelector('h3,.chart-title')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
      const k = n.id || n.dataset.blockId || t || 'n' + i;
      const ok = [...n.querySelectorAll('canvas')].some((c) => (() => { const ch = window.Chart?.getChart(c); return ch ? ch.data.datasets.some((d) => (d.data || []).length) : c.width > 100 && drawn(c); })()) || [...n.querySelectorAll('svg,table')].some((x) => x.getBoundingClientRect().width > 150 && x.querySelectorAll('path,rect,td').length > 3);
      out[k] = (out[k] || false) || ok;
    });
    grab();
    // Bấm qua từng sub-tab của tab (khối trong sub-tab ẩn chỉ dựng khi mở; 21/12/2026 Điện thủy văn bị bỏ nhầm vì thiếu bước này)
    for (const t of [...pane.querySelectorAll('button.pp-tab[aria-controls],button[role=tab][aria-controls]')]) { t.click(); await sleep(900); grab(); }
    return out;
  }, tab);
  // gỡ handler
  return { snap, errs: [...new Set(errs)] };
}
const conf = JSON.parse(readFileSync(CONF, 'utf8').trim() || '{"pages":{}}');
const b = await launch({ width: 1440, height: 9000 });
try {
  for (const tab of tabs) {
    const hang = () => ({ snap: null, errs: ['treo'] }), base = await probe(b, new Set(), tab).catch(hang);
    if (!base.snap) { console.error(dash, tab, base.errs[0] === 'treo' ? 'bản đầy đủ treo khi chụp' : 'không có pane-' + tab); continue; }
    if (!Object.values(base.snap).some(Boolean)) { console.error(dash, tab, 'bản đầy đủ không có chart nào nhận ra là đã vẽ: bỏ qua, không làm bản nhẹ'); continue; }
    // Chụp lại lần nữa: thẻ lúc vẽ lúc không (dựng theo hẹn giờ) không dùng để so
    const again = await probe(b, new Set(), tab).catch(hang), stable = Object.keys(base.snap).filter((k) => again.snap?.[k] === base.snap[k]);
    const pick = (s) => JSON.stringify(stable.map((k) => s?.[k] ?? null)), want = pick(base.snap), drawn = stable.filter((k) => base.snap[k]).length;
    console.log(`  ${stable.length}/${Object.keys(base.snap).length} thẻ ổn định, ${drawn} đã vẽ`);
    console.log(`${dash} ${tab}: ${Object.keys(base.snap).length} thẻ, ${drawn} đã vẽ; lỗi sẵn có: ${base.errs.length}`);
    // keep: file luôn giữ (khối dựng muộn mà bước chụp không thấy, vd Điện: thủy văn, điện mặt trời), ghi tay trong embed-pages.json
    const old = JSON.parse(readFileSync(CONF, 'utf8')).pages[`${dash}/embed-${tab}.html`], keep = new Set(old?.keep || []);
    // Chỉ thử file ≥ 30 KB: file nhỏ bỏ đi gần như không nhanh hơn mà tốn mỗi file một lần thử
    const drop = new Set(), cand = all.filter((p) => !keep.has(p) && size(p) >= 30 * 1024).sort((a, c) => size(c) - size(a));
    const pass = async () => { const r = await probe(b, drop, tab).catch(() => ({ snap: null, errs: ['treo'] })); // trang treo: tính là hỏng
      const ok = r.snap && pick(r.snap) === want && !r.errs.some((e) => !base.errs.includes(e));
      if (!ok && process.env.DEBUG) console.log('   hỏng:', r.snap ? stable.filter((k) => r.snap[k] !== base.snap[k]).slice(0, 3).join(' | ') : 'treo', r.errs.filter((e) => !base.errs.includes(e)).slice(0, 2).join(' | '));
      return ok; };
    // Thử bỏ từng lô 8 file; lô hỏng thì thử lại từng file trong lô
    for (let i = 0; i < cand.length; i += 8) {
      const lot = cand.slice(i, i + 8); lot.forEach((p) => drop.add(p));
      if (await pass()) { lot.forEach((p) => console.log('  bỏ', p, Math.round(size(p) / 1024) + ' KB')); continue; }
      lot.forEach((p) => drop.delete(p));
      for (const p of lot) { drop.add(p); if (await pass()) console.log('  bỏ', p, Math.round(size(p) / 1024) + ' KB'); else drop.delete(p); }
    }
    const fin = await probe(b, drop, tab).catch(hang);
    if (pick(fin.snap) !== want) { console.error(tab, 'kiểm lần cuối không khớp, không ghi'); continue; }
    const kb = [...drop].reduce((s, p) => s + size(p), 0) / 1024, tot = all.reduce((s, p) => s + size(p), 0) / 1024;
    Object.assign(conf, JSON.parse(readFileSync(CONF, 'utf8'))); // chạy song song nhiều ngành: đọc lại trước khi ghi
    conf.pages[`${dash}/embed-${tab}.html`] = { from: `${dash}/index.html`, tab, ...(keep.size ? { keep: [...keep].sort() } : {}), drop: [...drop].sort() };
    console.log(`${dash} ${tab}: bỏ ${drop.size}/${all.length} file, ${Math.round(kb)}/${Math.round(tot)} KB`);
    writeFileSync(CONF, JSON.stringify(conf, null, 1) + '\n');
  }
} finally { await b.close(); srv.kill(); try { unlinkSync(TRY); } catch {} }
execFileSync('python3', [join(ROOT, 'scripts/build_embed_pages.py')], { stdio: 'inherit' });
process.exit();
