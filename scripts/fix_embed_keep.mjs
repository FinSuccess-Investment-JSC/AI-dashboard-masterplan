#!/usr/bin/env node
// Bản nhẹ thiếu chart: tìm ít file nhất phải giữ lại (thu hẹp dần theo nửa danh sách bỏ), ghi vào keep rồi dựng lại (21/12/2026).
//   node --experimental-websocket scripts/fix_embed_keep.mjs <Ngành/embed-tab.html> <khóa chart> …
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), CONF = join(ROOT, 'data/embed-pages.json');
const [name, ...keys] = process.argv.slice(2), dash = name.split('/')[0];
const c = JSON.parse(readFileSync(CONF, 'utf8')).pages[name];
const TAG = /<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"[^>]*>\s*<\/script>\n?/g, full = readFileSync(join(ROOT, dash, 'index.html'), 'utf8');
const TRY = join(ROOT, dash, '.embed-try.html');
const PORT = 8765 + Math.floor(Math.random() * 500), srv = spawn('python3', ['-m', 'http.server', PORT, '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const b = await launch({ width: 1440, height: 9000 });
async function ok(drop) {
  writeFileSync(TRY, full.replace(TAG, (m, p) => (drop.has(p) ? '' : m)));
  for (let i = 0; i < 2; i++) {
    await b.goto(`http://127.0.0.1:${PORT}/${dash}/.embed-try.html?lazy=0`, 1500);
    const got = await b.eval(async (tab, keys) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 40 && !document.querySelector(`button[data-tab="${tab}"]`); i++) await sleep(250);
      document.querySelector(`button[data-tab="${tab}"]`)?.click(); await sleep(2500);
      const pane = document.getElementById('pane-' + tab); if (!pane) return false;
      pane.querySelectorAll('details').forEach((d) => { d.open = true; }); await sleep(1500);
      const seen = new Set(), grab = () => pane.querySelectorAll('.fs-share-host,[data-block-id]').forEach((n) => {
        const t = n.querySelector('h3,.chart-title')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
        const k = n.id || n.dataset.blockId || t || '';
        if ([...n.querySelectorAll('canvas')].some((c) => window.Chart?.getChart(c)?.data.datasets.some((d) => (d.data || []).length)) || [...n.querySelectorAll('svg,table')].some((x) => x.getBoundingClientRect().width > 150 && x.querySelectorAll('path,rect,td').length > 3)) seen.add(k);
      });
      grab(); for (const t of [...pane.querySelectorAll('button.pp-tab[aria-controls],button[role=tab][aria-controls]')]) { t.click(); await sleep(900); grab(); }
      return keys.every((k) => [...seen].some((s) => s === k || s.includes(k)));
    }, c.tab, keys).catch(() => false);
    if (got) return true;
  }
  return false;
}
try {
  // need = những file phải giữ; thu hẹp: giữ nửa đầu đủ chưa? đủ thì bỏ nửa sau, không thì giữ cả nửa đầu và chia tiếp nửa sau
  let cand = [...c.drop], need = [];
  const dropWith = (keep) => new Set(c.drop.filter((f) => !keep.includes(f)));
  if (!(await ok(dropWith(cand)))) throw new Error('kể cả giữ hết vẫn thiếu: chart lúc vẽ lúc không');
  while (cand.length > 1) {
    const h = cand.slice(0, cand.length >> 1), t = cand.slice(cand.length >> 1);
    if (await ok(dropWith([...need, ...h]))) cand = h;
    else if (await ok(dropWith([...need, ...t]))) cand = t;
    else { // cần file ở cả hai nửa: giữ nửa đầu, tìm tiếp trong nửa sau
      need.push(...h); cand = t;
      if (await ok(dropWith(need))) { cand = []; break; }
    }
  }
  need.push(...cand);
  // tỉa: bỏ thử từng file trong need
  for (const f of [...need]) { const n2 = need.filter((x) => x !== f); if (await ok(dropWith(n2))) need = n2; }
  const conf = JSON.parse(readFileSync(CONF, 'utf8')), p = conf.pages[name];
  p.keep = [...new Set([...(p.keep || []), ...need])]; p.drop = p.drop.filter((f) => !need.includes(f));
  writeFileSync(CONF, JSON.stringify(conf, null, 1) + '\n');
  console.log(name, 'giữ lại:', need.join(', '));
} finally { await b.close(); srv.kill(); try { unlinkSync(TRY); } catch {} }
