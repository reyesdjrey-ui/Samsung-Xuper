/* Xuper Eclectic - Remote & On-Screen Diagnostics (Tizen 2.3 - 10.0 ES5) */
(function (w, d) {
  'use strict';
  if (w.XuperDiag) return;

  var MAX_LOGS = 120;
  var CODE_KEY = 'xuper.diag_code';
  var URL_KEY = 'xuper.diag_url';
  var logs = [];
  var overlay = null;
  var isOpen = false;
  var zeroCount = 0;
  var zeroTimer = null;
  var lastAutoSentAt = 0;

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function nowStr() {
    var dt = new Date();
    return pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) + ':' + pad2(dt.getSeconds());
  }

  function getOrCreateCode() {
    var c = '';
    try { c = w.localStorage && w.localStorage.getItem(CODE_KEY); } catch (_) {}
    if (!c) {
      c = 'XE-' + String(Math.floor(1000 + Math.random() * 9000));
      try { if (w.localStorage) w.localStorage.setItem(CODE_KEY, c); } catch (_) {}
    }
    return c;
  }

  var deviceCode = getOrCreateCode();

  function safeStr(v) {
    if (v === undefined || v === null) return '';
    if (typeof v === 'string') return v;
    if (v instanceof Error) return (v.name || 'Error') + ': ' + (v.message || '');
    try { return JSON.stringify(v); } catch (_) {
      try {
        if (typeof v === 'object') {
          var bits = [];
          if (v.type) bits.push('type=' + v.type);
          if (v.details) bits.push('details=' + v.details);
          if (v.fatal !== undefined) bits.push('fatal=' + v.fatal);
          if (v.response && v.response.code) bits.push('http=' + v.response.code);
          if (v.message) bits.push('msg=' + v.message);
          if (bits.length) return '{' + bits.join(', ') + '}';
        }
      } catch (_2) {}
      return String(v);
    }
  }

  function push(level, msg) {
    var line = '[' + nowStr() + '] [' + level + '] ' + String(msg || '').slice(0, 260);
    logs.push(line);
    if (logs.length > MAX_LOGS) logs.shift();
    if (isOpen) renderOverlay();
  }

  // Hook console.warn / console.error without altering behavior
  try {
    var origWarn = w.console && w.console.warn;
    var origErr = w.console && w.console.error;
    if (w.console && typeof origWarn === 'function') {
      w.console.warn = function () {
        try {
          var parts = [];
          for (var i = 0; i < arguments.length; i++) parts.push(safeStr(arguments[i]));
          push('WARN', parts.join(' '));
        } catch (_) {}
        return origWarn.apply(w.console, arguments);
      };
    }
    if (w.console && typeof origErr === 'function') {
      w.console.error = function () {
        try {
          var parts = [];
          for (var i = 0; i < arguments.length; i++) parts.push(safeStr(arguments[i]));
          var text = parts.join(' ');
          push('ERR', text);
          maybeAutoSend(text);
        } catch (_) {}
        return origErr.apply(w.console, arguments);
      };
    }
  } catch (_) {}

  try {
    var prevOnError = w.onerror;
    w.onerror = function (msg, src, line, col) {
      push('JSERR', String(msg) + ' @ ' + String(src || '').split('/').pop() + ':' + (line || 0));
      if (typeof prevOnError === 'function') return prevOnError.apply(this, arguments);
      return false;
    };
  } catch (_) {}

  try {
    w.addEventListener('unhandledrejection', function (ev) {
      var r = ev && ev.reason;
      push('PROMISE', safeStr(r));
    }, false);
  } catch (_) {}

  function getDiagUrl() {
    var u = '';
    try { u = (w.localStorage && w.localStorage.getItem(URL_KEY)) || ''; } catch (_) {}
    if (!u && w.XuperConfig && w.XuperConfig.DIAG_URL) u = String(w.XuperConfig.DIAG_URL);
    return u;
  }

  function summary() {
    var cfg = w.XuperEngineConfig || {};
    var xc = w.XuperConfig || {};
    var model = '';
    var fw = '';
    try {
      if (w.webapis && w.webapis.productinfo) {
        if (typeof w.webapis.productinfo.getModelCode === 'function') model = w.webapis.productinfo.getModelCode() || '';
        if (typeof w.webapis.productinfo.getFirmware === 'function') fw = w.webapis.productinfo.getFirmware() || '';
      }
    } catch (_) {}
    var authMode = (xc.isSecActive && xc.isSecActive()) ? 'SEC' : 'LEGACY';
    var relayUrl = (w.XuperRelay && typeof w.XuperRelay.relayBase === 'function') ? w.XuperRelay.relayBase() : '';
    var ua = w.__xeOrigUserAgent || (w.navigator && w.navigator.userAgent) || '';
    return {
      code: deviceCode,
      tizenVersion: cfg.tizenVersion || '?',
      tier: cfg.tier || '?',
      model: model || cfg.modelCode || 'N/D',
      firmware: fw || 'N/D',
      authMode: authMode,
      relay: relayUrl || 'off',
      avplay: !!(w.CactusAVPlay && w.CactusAVPlay.available && w.CactusAVPlay.available()),
      mse: !!(w.MediaSource || w.WebKitMediaSource),
      lastAvUrl: w.__cactusLastAvUrl ? String(w.__cactusLastAvUrl).slice(0, 120) : '',
      ua: String(ua).slice(0, 180),
      ts: new Date().toISOString()
    };
  }

  function sendReport(customUrl, cb) {
    var url = customUrl || getDiagUrl();
    if (!url) {
      if (cb) cb(Error('Sin DIAG_URL configurado'));
      return false;
    }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.timeout = 8000;
      xhr.setRequestHeader('Content-Type', 'application/json;charset=utf-8');
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4 && cb) {
          if (xhr.status >= 200 && xhr.status < 300) cb(null, xhr.responseText);
          else cb(Error('HTTP ' + xhr.status));
        }
      };
      xhr.onerror = function () { if (cb) cb(Error('Error de red')); };
      xhr.ontimeout = function () { if (cb) cb(Error('Timeout')); };
      xhr.send(JSON.stringify({ summary: summary(), logs: logs.slice(-80) }));
      return true;
    } catch (e) {
      if (cb) cb(e);
      return false;
    }
  }

  function isIgnoredAutoReport(reason) {
    var s = String(reason || '');
    if (!s) return false;
    return /Cambio de canal cancelado|Sintonizaci[oó]n cancelada|Este Samsung no admite el c[oó]dec(?: de v[ií]deo)? .*MSE/i.test(s);
  }

  function maybeAutoSend(reason) {
    if (isIgnoredAutoReport(reason)) return;
    var u = getDiagUrl();
    if (!u) return;
    var now = Date.now();
    if (now - lastAutoSentAt < 30000) return;
    lastAutoSentAt = now;
    push('DIAG', 'Auto-reporte (' + String(reason || '').slice(0, 40) + ')');
    sendReport(u);
  }

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = d.createElement('div');
    overlay.id = 'xe-diag-overlay';
    overlay.style.cssText = 'position:fixed;top:40px;left:60px;right:60px;bottom:40px;background:rgba(10,14,22,0.95);color:#e6edf3;border:2px solid #38bdf8;border-radius:12px;padding:24px 28px;z-index:99999;font-family:monospace;font-size:20px;line-height:1.4;overflow:hidden;display:none;';
    d.body.appendChild(overlay);
    return overlay;
  }

  function renderOverlay(statusMsg) {
    var el = ensureOverlay();
    var s = summary();
    var recent = logs.slice(-14);
    var html = [];
    html.push('<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:10px;margin-bottom:12px;">');
    html.push('<span style="font-size:26px;font-weight:bold;color:#38bdf8;">Xuper Diagnóstico · ID: ' + s.code + '</span>');
    html.push('<span style="font-size:18px;color:#94a3b8;">Atrás/INFO: cerrar · OK: enviar reporte</span>');
    html.push('</div>');
    html.push('<div style="margin-bottom:12px;font-size:19px;color:#cbd5e1;">');
    html.push('Tizen: <b>' + s.tizenVersion + '</b> (' + s.tier + ') | Modelo: <b>' + s.model + '</b> | AVPlay: <b>' + (s.avplay ? 'SI' : 'NO') + '</b> | MSE: <b>' + (s.mse ? 'SI' : 'NO') + '</b><br/>');
    html.push('Red: <b>' + s.authMode + '</b> | Relay: <b>' + s.relay + '</b><br/>');
    html.push('UA: <span style="color:#94a3b8;font-size:16px;">' + s.ua.replace(/</g, '&lt;') + '</span>');
    if (statusMsg) html.push('<br/><span style="color:#fde047;">' + String(statusMsg).replace(/</g, '&lt;') + '</span>');
    html.push('</div>');
    html.push('<div style="background:#020617;border:1px solid #1e293b;border-radius:8px;padding:12px;height:660px;overflow:hidden;font-size:17px;color:#e2e8f0;white-space:pre-wrap;word-break:break-all;">');
    html.push(recent.length ? recent.join('\n').replace(/</g, '&lt;') : 'Sin eventos registrados aún.');
    html.push('</div>');
    el.innerHTML = html.join('');
  }

  function open() {
    isOpen = true;
    renderOverlay();
    overlay.style.display = 'block';
  }

  function close() {
    isOpen = false;
    if (overlay) overlay.style.display = 'none';
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  // Hotkey: INFO (457) or 0000 (4x keyCode 48 within 2.5s)
  d.addEventListener('keydown', function (ev) {
    var code = ev.keyCode || ev.which;
    if (code === 457) {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      toggle();
      return;
    }
    if (isOpen) {
      if (code === 10009 || code === 27 || code === 8 || code === 461) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        close();
        return;
      }
      if (code === 13 || code === 403) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        var u = getDiagUrl();
        if (!u) {
          renderOverlay('Sin endpoint remoto configurado (toma foto de esta pantalla).');
        } else {
          renderOverlay('Enviando reporte a ' + u + '...');
          sendReport(u, function (err) {
            renderOverlay(err ? ('Error al enviar: ' + err.message) : 'Reporte enviado correctamente (' + deviceCode + ').');
          });
        }
        return;
      }
    }
    if (code === 48) {
      zeroCount++;
      if (zeroTimer) clearTimeout(zeroTimer);
      zeroTimer = setTimeout(function () { zeroCount = 0; }, 2500);
      if (zeroCount >= 4) {
        zeroCount = 0;
        toggle();
      }
    } else if (code !== 457) {
      zeroCount = 0;
    }
  }, true);

  w.XuperDiag = {
    code: deviceCode,
    push: push,
    summary: summary,
    logs: function () { return logs.slice(); },
    sendReport: sendReport,
    open: open,
    close: close,
    toggle: toggle
  };
})(window, document);
