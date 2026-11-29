#!/usr/bin/env node
/**
 * xe-emu-tester.js — Herramienta reutilizable de auditoría E2E por CDP + D-Pad + Capturas
 * Compatible con Tizen 4.0 (Chrome 56) y Tizen 10.0 (Chrome 130).
 *
 * Uso:
 *   node tools/xe-emu-tester.js [--port 9222] [--serial emulator-26101] [--mode all|tabs|history] [--wait 4500] [--out ./test-screens]
 *
 * Prerequisito: tener el emulador corriendo y haber iniciado RWI con webapp-debug-cli.js en el puerto indicado.
 */
'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');

function parseArgs(argv) {
  const opts = {
    port: 9222,
    serial: 'emulator-26101',
    mode: 'all',
    waitMs: 4500,
    outDir: path.join(__dirname, '..', 'test-screens')
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' && argv[i + 1]) opts.port = parseInt(argv[++i], 10) || 9222;
    else if (a === '--serial' && argv[i + 1]) opts.serial = argv[++i];
    else if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i];
    else if (a === '--wait' && argv[i + 1]) opts.waitMs = parseInt(argv[++i], 10) || 4500;
    else if (a === '--out' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
  }
  return opts;
}

function findScreenshotCli() {
  const cmd = 'ls -d "$HOME"/.*/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/screenshot-cli.js 2>/dev/null | sort -V | tail -n 1';
  try {
    return execSync(cmd, { encoding: 'utf8' }).trim();
  } catch (_) {
    return '';
  }
}

function getCdpTarget(port) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/json`, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          resolve(list.find((x) => x.type === 'page') || list[0]);
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function connectCdp(port) {
  const target = await getCdpTarget(port);
  if (!target || !target.webSocketDebuggerUrl) {
    throw new Error(`No CDP page found on port ${port}. Run webapp-debug-cli.js first.`);
  }
  const WS = globalThis.WebSocket;
  const ws = new WS(target.webSocketDebuggerUrl);
  let seq = 1;
  const pending = new Map();
  const errors = [];

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) reject(new Error(JSON.stringify(m.error)));
      else resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push({ type: 'exception', detail: m.params });
    }
  };

  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

  function call(method, params = {}) {
    const id = seq++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await call('Runtime.enable', {});

  async function evalJs(expr) {
    const res = await call('Runtime.evaluate', {
      expression: `(function(){ try { return JSON.stringify((function(){ ${expr} })()); } catch(e) { return JSON.stringify({ __err: e.message }); } })()`,
      returnByValue: true,
      awaitPromise: false
    });
    const val = res && res.result && res.result.value;
    return val ? JSON.parse(val) : null;
  }

  async function pressKey(key, keyCode, pauseMs = 650) {
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
    await sleep(90);
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
    await sleep(pauseMs);
  }

  return { ws, evalJs, pressKey, errors };
}

function captureShot(cliPath, serial, outDir, name) {
  if (!cliPath) return;
  const out = path.join(outDir, `${name}.png`);
  execSync(`node "${cliPath}" ${serial} "${out}"`, { stdio: 'pipe' });
  console.log(`[SHOT] ${out}`);
}

async function runTabsTour(cdp, opts, screenshotCli) {
  const bootCh = await cdp.evalJs(`
    var saved = localStorage.getItem('xuper_last_live_channel');
    var parsed = saved ? JSON.parse(saved) : null;
    return {
      savedName: parsed ? parsed.name : null,
      liveChannelText: (document.querySelector('.live-channel') || {}).textContent || ''
    };
  `);
  console.log('[RESTORE_CHECK]', JSON.stringify(bootCh));

  for (let l = 0; l < 6; l++) {
    if (await cdp.evalJs(`return !!document.querySelector('#home-tabs .is-focused');`)) break;
    await cdp.pressKey('ArrowLeft', 37);
  }

  const tabs = ['TV', 'DESTACADOS', 'PELICULA', 'SERIES', 'KIDS', 'ANIME', 'EXPLORAR'];
  for (let i = 0; i < tabs.length; i++) {
    if (i > 0) await cdp.pressKey('ArrowDown', 40);
    await sleep(opts.waitMs);
    const stats = await cdp.evalJs(`
      var focTab = document.querySelector('#home-tabs .focusable.is-focused');
      var curPage = document.querySelector('.home-page.is-current');
      var imgs = curPage ? curPage.querySelectorAll('.bento-img, .card-img, img') : [];
      var loaded = 0, broken = 0, pending = 0;
      for (var k = 0; k < imgs.length; k++) {
        var im = imgs[k], src = im.getAttribute('src') || '';
        if (im.style.display === 'none' || !src) continue;
        if (im.complete && im.naturalWidth > 0) loaded++;
        else if (im.complete && im.naturalWidth === 0) broken++;
        else pending++;
      }
      var bi = curPage ? curPage.querySelectorAll('.bento-img') : [];
      var bLoaded = 0;
      for (var b = 0; b < bi.length; b++) if (bi[b].complete && bi[b].naturalWidth > 0 && bi[b].style.display !== 'none') bLoaded++;
      return { tab: focTab ? focTab.textContent.trim() : null, loaded: loaded, pending: pending, broken: broken, bento: bLoaded + '/' + bi.length };
    `);
    console.log(`[TAB_${tabs[i]}]`, JSON.stringify(stats));
    captureShot(screenshotCli, opts.serial, opts.outDir, `tab_${tabs[i].toLowerCase()}`);
  }
}

async function runHistoryTest(cdp, opts, screenshotCli) {
  // Test Mi Espacio -> Historia first card
  await cdp.evalJs(`var b = document.querySelector('#home-notify .notify-item.rec'); if (b && b._activate) b._activate(); return !!b;`);
  await sleep(1200);
  const hm = await cdp.evalJs(`
    var c = document.querySelector('.hm-card');
    var txt = c ? c.textContent.trim() : null;
    if (c && c._activate) c._activate();
    return { found: !!c, text: txt };
  `);
  console.log('[HISTORY_MI_ESPACIO]', JSON.stringify(hm));
  if (hm && hm.found) {
    for (let w = 0; w < 15; w++) {
      if ((await cdp.evalJs(`return document.querySelectorAll('.detail-episode').length;`)) > 0) break;
      await sleep(800);
    }
    await sleep(800);
    const det = await cdp.evalJs(`
      var pl = document.querySelector('.detail-episode.is-playing');
      var rg = document.querySelector('.detail-range.is-selected');
      var rb = document.querySelector('.detail-btn.is-resume');
      return {
        screen: (document.querySelector('.screen.is-active')||{}).id,
        title: (document.querySelector('.detail-title')||{}).textContent,
        range: rg ? rg.textContent.trim() : null,
        playingEp: pl ? pl.textContent.trim() : null,
        resumeBtn: rb ? rb.textContent.trim() : null
      };
    `);
    console.log('[HISTORY_DETAIL]', JSON.stringify(det));
    captureShot(screenshotCli, opts.serial, opts.outDir, 'history_detail');
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  fs.mkdirSync(opts.outDir, { recursive: true });
  const screenshotCli = findScreenshotCli();
  const cdp = await connectCdp(opts.port);

  for (let i = 0; i < 20; i++) {
    const ready = await cdp.evalJs(`
      var sp = document.getElementById('splash-screen');
      var spGone = !sp || sp.style.display === 'none' || sp.classList.contains('hidden') || getComputedStyle(sp).opacity === '0';
      return spGone && document.querySelectorAll('#home-tabs .focusable').length >= 7;
    `);
    if (ready) break;
    await sleep(1000);
  }
  await sleep(1500);

  if (opts.mode === 'all' || opts.mode === 'tabs') await runTabsTour(cdp, opts, screenshotCli);
  if (opts.mode === 'all' || opts.mode === 'history') await runHistoryTest(cdp, opts, screenshotCli);

  console.log('[JS_EXCEPTIONS]', cdp.errors.length);
  if (cdp.errors.length) console.log(JSON.stringify(cdp.errors.slice(0, 3)));
  cdp.ws.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
