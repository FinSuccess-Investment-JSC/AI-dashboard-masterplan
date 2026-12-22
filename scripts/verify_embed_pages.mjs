#!/usr/bin/env node
// So từng chart của trang nhúng nhẹ (<ngành>/embed-<tab>.html) với bản đầy đủ (index.html) trên máy (21/12/2026).
// Bản đầy đủ chụp 2 lần, chỉ so thẻ ổn định; bản nhẹ thiếu chart nào thì chụp lại tối đa 2 lần trước khi báo.
//   node --experimental-websocket scripts/verify_embed_pages.mjs [Ngành …]   (không ghi gì → mọi trang)
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const want = process.argv.slice(2), conf = JSON.parse(readFileSync(join(ROOT, 'data/embed-pages.json'), 'utf8')).pages;
const PORT = 8765 + Math.floor(Math.random() * 500), srv = spawn('python3', ['-m', 'http.server', PORT, '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
async function snap(b, url, tab) {
  await b.goto(`http://127.0.0.1:${PORT}/${url}?lazy=0`, 1500);
  return b.eval(async (tab) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 40 && !document.querySelector(`button[data-tab="${tab}"]`); i++) await sleep(250);
    document.querySelector(`button[data-tab="${tab}"]`)?.click(); await sleep(2500);
    const pane = document.getElementById('pane-' + tab); if (!pane) return null;
    pane.querySelectorAll('details').forEach((d) => { d.open = true; }); await sleep(1500);
    const blank = {}, drawn = (c) => { try { const k = c.width + 'x' + c.height; if (!(k in blank)) { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; blank[k] = e.toDataURL(); } return c.toDataURL() !== blank[k]; } catch { return true; } };
    const out = {}, grab = () => pane.querySelectorAll('.fs-share-host,[data-block-id]').forEach((n, i) => {
      const t = n.querySelector('h3,.chart-title')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
      const k = n.id || n.dataset.blockId || t || 'n' + i;
      const ok = [...n.querySelectorAll('canvas')].some((c) => (() => { const ch = window.Chart?.getChart(c); return ch ? ch.data.datasets.some((d) => (d.data || []).length) : c.width > 100 && drawn(c); })()) || [...n.querySelectorAll('svg,table')].some((x) => x.getBoundingClientRect().width > 150 && x.querySelectorAll('path,rect,td').length > 3);
      out[k] = out[k] || ok;
    });
    grab();
    for (const t of [...pane.querySelectorAll('button.pp-tab[aria-controls],button[role=tab][aria-controls]')]) { t.click(); await sleep(900); grab(); }
    return out;
  }, tab).catch(() => null);
}
const b = await launch({ width: 1440, height: 9000 }), bad = {};
try {
  for (const [name, c] of Object.entries(conf)) {
    const dash = name.split('/')[0]; if (want.length && !want.includes(dash)) continue;
    const f1 = await snap(b, `${dash}/index.html`, c.tab), f2 = await snap(b, `${dash}/index.html`, c.tab);
    if (!f1 || !f2) { console.log(name, 'bản đầy đủ treo/không có pane'); continue; }
    const keys = Object.keys(f1).filter((k) => f1[k] && f2[k]);
    let miss = keys;
    for (let i = 0; i < 3 && miss.length; i++) { const l = await snap(b, name, c.tab); miss = miss.filter((k) => !l?.[k]); }
    console.log(`${name}: ${keys.length} chart đã vẽ ở bản đầy đủ, thiếu ở bản nhẹ: ${miss.length}${miss.length ? ' → ' + miss.join(' | ') : ''}`);
    if (miss.length) bad[name] = miss;
  }
} finally { await b.close(); srv.kill(); }
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(bad, null, 1));
