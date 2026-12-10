#!/usr/bin/env node
// Headless-Chromium driver over CDP (no dependencies; Node >= 22 for global WebSocket).
// Dev-only verification tool (not part of the game).
// Usage: node tools/browse.mjs <url> '<json steps>' [--size=1280x800] [--touch]
// Steps (array of objects, run in order):
//   {"wait": ms}                       real-time wait
//   {"key": "ArrowRight", "hold": ms}  press, hold for ms (default 60), release
//   {"down": "KeyD"} / {"up": "KeyD"}  raw key down / up (code names: KeyW, ArrowUp, Escape, Digit1, Space...)
//   {"keyCtrl": "KeyZ"}                ctrl+key
//   {"click": [x, y]}                  mouse click at CSS px
//   {"drag": [[x1, y1], [x2, y2]], "steps": 10}
//   {"touchDown": [[x, y], ...]}       put fingers down (one per point; finger i keeps id i)
//   {"touchMove": [[x, y], ...]}       move the fingers that are down (same order)
//   {"touchUp": true}                  lift every finger
//   {"touchCancel": true}              cancel every finger (pointercancel)
//   {"touchDrag": [[x1, y1], [x2, y2]], "steps": 10}   one-finger drag
//   (touch steps use Input.dispatchTouchEvent; pass --touch for pointer: coarse and a mobile viewport)
//   {"eval": "js expression"}          prints JSON result
//   {"screenshot": "/abs/path.png"}
//   {"colorScheme": "dark"}            emulate prefers-color-scheme ("light" | "dark" | "" to reset)
//   {"reload": true}                   reload the page and wait for load (same profile: localStorage is kept)
// Prints console messages and uncaught exceptions at the end. Exit code 2 if any exception.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

// Uses CHROME_BIN, or the newest Playwright-cached chrome-headless-shell.
function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  const dirs = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse() : [];
  for (const d of dirs) {
    const bin = join(cache, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (existsSync(bin)) return bin;
  }
  throw new Error('No headless Chromium found: set CHROME_BIN');
}
const CHROME = findChrome();
const [url, stepsJson = '[]', ...flags] = process.argv.slice(2);
if (!url) { console.error('usage: node browse.mjs <url> <json steps> [--size=WxH] [--touch]'); process.exit(1); }
const size = (flags.find((f) => f.startsWith('--size=')) || '--size=1280x800').slice(7).split('x').map(Number);
const touch = flags.includes('--touch');
const steps = JSON.parse(stepsJson);

const profile = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'cdp-'));
const chrome = spawn(CHROME, ['--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', `--window-size=${size[0]},${size[1]}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
  setTimeout(() => reject(new Error('chrome did not start: ' + buf)), 15000);
});

const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1; const pending = new Map(); const listeners = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result); }
  else listeners.forEach((l) => l(msg));
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = nextId++; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (m, p) => send(m, p, sessionId);
const logs = []; let exceptions = 0;
listeners.push((msg) => {
  if (msg.sessionId !== sessionId) return;
  if (msg.method === 'Runtime.consoleAPICalled') logs.push(`[console.${msg.params.type}] ` + msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
  if (msg.method === 'Runtime.exceptionThrown') { exceptions++; const d = msg.params.exceptionDetails; logs.push(`[exception] ${d.exception?.description || d.text} @ ${d.url}:${d.lineNumber}`); }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') logs.push(`[log.error] ${msg.params.entry.text} ${msg.params.entry.url || ''}`);
});
await page('Runtime.enable'); await page('Page.enable'); await page('Log.enable');
await page('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: touch });
if (touch) { await page('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await page('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' }); }
const nextLoad = () => new Promise((r) => listeners.push((m) => m.sessionId === sessionId && m.method === 'Page.loadEventFired' && r()));
const loaded = nextLoad();
await page('Page.navigate', { url });
await loaded;
await sleep(400);

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function keyInfo(code) {
  const arrows = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  if (arrows[code]) return { code, key: code, windowsVirtualKeyCode: arrows[code] };
  if (/^Key[A-Z]$/.test(code)) { const ch = code.slice(3); return { code, key: ch.toLowerCase(), text: ch.toLowerCase(), windowsVirtualKeyCode: ch.charCodeAt(0) }; }
  if (/^Digit\d$/.test(code)) { const ch = code.slice(5); return { code, key: ch, text: ch, windowsVirtualKeyCode: ch.charCodeAt(0) }; }
  const named = { Escape: 27, Space: 32, Enter: 13, Tab: 9, Backspace: 8 };
  return { code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: named[code] ?? 0 };
}
const keyEvent = (type, code, modifiers = 0) => { const k = keyInfo(code); return page('Input.dispatchKeyEvent', { type, modifiers, ...k, ...(type === 'keyDown' && k.text && !modifiers ? { type: 'keyDown' } : {}) }); };
const mouse = (type, x, y, buttons = 0) => page('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
const touchPoints = (points) => points.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 }));
const touchEvent = (type, points = []) => page('Input.dispatchTouchEvent', { type, touchPoints: touchPoints(points) });

for (const step of steps) {
  if ('wait' in step) await sleep(step.wait);
  else if ('key' in step) { await keyEvent('keyDown', step.key); await sleep(step.hold ?? 60); await keyEvent('keyUp', step.key); }
  else if ('down' in step) await keyEvent('keyDown', step.down);
  else if ('up' in step) await keyEvent('keyUp', step.up);
  else if ('keyCtrl' in step) { await keyEvent('keyDown', step.keyCtrl, 2); await keyEvent('keyUp', step.keyCtrl, 2); }
  else if ('click' in step) { const [x, y] = step.click; await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, 1); await mouse('mouseReleased', x, y); }
  else if ('drag' in step) { const [[x1, y1], [x2, y2]] = step.drag; const n = step.steps ?? 10; await mouse('mouseMoved', x1, y1); await mouse('mousePressed', x1, y1, 1); for (let i = 1; i <= n; i++) await mouse('mouseMoved', x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, 1); await mouse('mouseReleased', x2, y2); }
  else if ('touchDown' in step) await touchEvent('touchStart', step.touchDown);
  else if ('touchMove' in step) await touchEvent('touchMove', step.touchMove);
  else if ('touchUp' in step) await touchEvent('touchEnd');
  else if ('touchCancel' in step) await touchEvent('touchCancel');
  else if ('touchDrag' in step) { const [[x1, y1], [x2, y2]] = step.touchDrag; const n = step.steps ?? 10; await touchEvent('touchStart', [[x1, y1]]); for (let i = 1; i <= n; i++) await touchEvent('touchMove', [[x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]]); await touchEvent('touchEnd'); }
  else if ('eval' in step) { const r = await page('Runtime.evaluate', { expression: step.eval, returnByValue: true, awaitPromise: true }); console.log('[eval]', JSON.stringify(r.result.value ?? r.exceptionDetails?.exception?.description ?? r.result.description)); }
  else if ('colorScheme' in step) await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: step.colorScheme }] });
  else if ('reload' in step) { const reloaded = nextLoad(); await page('Page.reload', {}); await reloaded; await sleep(400); }
  else if ('screenshot' in step) { const { data } = await page('Page.captureScreenshot', { format: 'png' }); writeFileSync(step.screenshot, Buffer.from(data, 'base64')); console.log('[screenshot]', step.screenshot); }
}
for (const line of logs) console.log(line);
console.log(`[done] exceptions=${exceptions}`);
ws.close(); chrome.kill('SIGKILL');
process.exit(exceptions ? 2 : 0);
