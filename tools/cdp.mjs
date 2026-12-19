// Minimal Chrome DevTools Protocol client (Node 22+ global WebSocket/fetch). Launches headless
// Chrome, navigates, waits for a page flag, captures JPEG/PNG screenshots and collects console errors.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  throw new Error('Chrome not found. Set CHROME_PATH.');
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

export async function launchChrome(opts = {}) {
  const port = opts.port || 9333;
  const userDir = opts.userDataDir || mkdtempSync(join(tmpdir(), 'ninthbell-cdp-'));
  const chrome = findChrome();
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--mute-audio',
    '--disable-features=Translate,MediaRouter,OptimizationHints',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDir}`,
    `--window-size=${opts.width || 1024},${opts.height || 640}`,
    'about:blank',
  ];
  const proc = spawn(chrome, args, { stdio: 'ignore' });
  let version = null;
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) { version = await res.json(); break; }
    } catch { /* retry */ }
    await sleep(150);
  }
  if (!version) {
    proc.kill();
    throw new Error('Chrome DevTools endpoint did not open');
  }
  let list = [];
  for (let i = 0; i < 30; i += 1) {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`);
    list = await res.json();
    if (list.some((t) => t.type === 'page')) break;
    await sleep(100);
  }
  const page = list.find((t) => t.type === 'page');
  if (!page) {
    proc.kill();
    throw new Error('No page target');
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (event) => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method) {
      const arr = listeners.get(msg.method);
      if (arr) for (const fn of arr) fn(msg.params);
    }
  });
  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  function on(method, fn) {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  }
  const consoleErrors = [];
  const exceptions = [];
  on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error' || p.type === 'assert') {
      consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });
  on('Runtime.exceptionThrown', (p) => {
    exceptions.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  const requests = [];
  on('Network.requestWillBeSent', (p) => requests.push(p.request.url));
  const consoleLogs = [];
  on('Runtime.consoleAPICalled', (p) => {
    consoleLogs.push({ type: p.type, text: p.args.map((a) => a.value ?? a.description ?? '').join(' ') });
  });

  async function setViewport(width, height, dpr = 1) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });
  }
  async function navigate(url) {
    await send('Page.navigate', { url });
    await sleep(300);
  }
  async function evaluate(expression, awaitPromise = false) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result?.value;
  }
  async function waitFor(expression, timeoutMs = 8000, interval = 100) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      try {
        const v = await evaluate(expression);
        if (v) return v;
      } catch { /* retry */ }
      await sleep(interval);
    }
    throw new Error(`Timed out waiting for ${expression}`);
  }
  async function screenshot(format = 'jpeg', quality = 90, clip = null) {
    const params = { format, fromSurface: true };
    if (format === 'jpeg') params.quality = quality;
    if (clip) params.clip = { ...clip, scale: 1 };
    const res = await send('Page.captureScreenshot', params);
    return Buffer.from(res.data, 'base64');
  }
  async function key(code, key, opts = {}) {
    const base = { code, key, windowsVirtualKeyCode: opts.vk || 0, nativeVirtualKeyCode: opts.vk || 0 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: opts.text });
    await sleep(opts.hold || 60);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }
  async function keyDown(code, key, vk = 0) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  }
  async function keyUp(code, key, vk = 0) {
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  }
  async function mouseMove(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  }
  async function mouseClick(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  async function close() {
    try { await send('Browser.close'); } catch { /* ignore */ }
    try { ws.close(); } catch { /* ignore */ }
    await sleep(200);
    try { proc.kill(); } catch { /* ignore */ }
    if (!opts.keepProfile) { try { rmSync(userDir, { recursive: true, force: true }); } catch { /* ignore */ } }
  }
  return { send, on, navigate, evaluate, waitFor, screenshot, key, keyDown, keyUp, mouseMove, mouseClick, setViewport, close, consoleErrors, exceptions, requests, consoleLogs, port };
}
