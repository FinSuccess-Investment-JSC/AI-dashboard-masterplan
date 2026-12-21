// Điều khiển Chrome chạy ngầm qua DevTools Protocol, không cần cài gói (Node ≥ 22 có sẵn WebSocket;
// Node 20 chạy với cờ --experimental-websocket).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => { try { return statSync(p); } catch { return false; } }) || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function launch({ width = 1440, height = 1000 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'fscdp-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${width},${height}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--no-sandbox',
    '--disable-dev-shm-usage', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, bad) => {
    let buf = ''; const t = setTimeout(() => { proc.kill(); bad(new Error('Chrome không khởi động')); }, 60000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
  });
  const port = new URL(wsUrl).port;
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
  let id = 0; const wait = new Map(), handlers = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
    else if (m.method) handlers.forEach((h) => h(m));
  });
  // Mỗi lệnh có hạn chờ; tab sập hoặc mất kết nối thì báo lỗi ngay, không đợi mãi.
  let dead = null;
  const die = (why) => { dead = dead || new Error(why); for (const w of wait.values()) w.bad(dead); wait.clear(); };
  ws.addEventListener('close', () => die('Chrome đóng kết nối'));
  handlers.push((m) => { if (m.method === 'Inspector.targetCrashed') die('Tab Chrome bị sập'); });
  const send = (method, params = {}, ms = 45000) => new Promise((ok, bad) => {
    if (dead) return bad(dead);
    const i = ++id, t = setTimeout(() => { wait.delete(i); bad(new Error(`${method} quá ${ms / 1000} giây`)); }, ms);
    wait.set(i, { ok: (v) => { clearTimeout(t); ok(v); }, bad: (e) => { clearTimeout(t); bad(e); } });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Inspector.enable');
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  const api = {
    send, on: (h) => handlers.push(h),
    async goto(url, settle = 2500) {
      const loaded = new Promise((ok) => { const h = (m) => { if (m.method === 'Page.loadEventFired') { handlers.splice(handlers.indexOf(h), 1); ok(); } }; handlers.push(h); });
      await send('Page.navigate', { url });
      // Có hạn chờ: Chromium trên CI có thể không phát loadEventFired (trang tải tài nguyên ngoài mãi không xong).
      await Promise.race([loaded, new Promise((r) => setTimeout(r, 45000))]); await new Promise((r) => setTimeout(r, settle));
    },
    async eval(fn, ...args) {
      const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true }, 150000);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async shot(clip) { return Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 }, captureBeyondViewport: true })).data, 'base64'); },
    async close() { try { ws.close(); } catch {} proc.kill(); await new Promise((r) => setTimeout(r, 500)); try { rmSync(dir, { recursive: true, force: true }); } catch {} },
  };
  return api;
}
