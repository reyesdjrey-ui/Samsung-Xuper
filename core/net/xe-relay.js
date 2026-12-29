/* Xuper Eclectic - Centralized Cloudflare Relay Helper (Tizen 3.0 - 10.0 ES5) */
(function (root) {
  "use strict";
  var isNode = typeof require === "function";
  var cfg = isNode ? require("./xe-env.js") : (root.XuperConfig || {});
  var _clockOffsetMs = 0;
  var _portalBlocked = false;
  var _blockedImgHosts = Object.create(null);
  var _blockedStreamHosts = Object.create(null);

  function extractHost(rawUrl) {
    var m = /^https?:\/\/([^\/:?#]+)/i.exec(String(rawUrl || ""));
    return m ? m[1].toLowerCase() : "";
  }

  function isPortalBlocked() {
    if (_portalBlocked) return true;
    try {
      if (typeof localStorage !== "undefined") {
        var ts = Number(localStorage.getItem("xuper.portal_blocked_ts") || "0");
        if (ts > 0 && (Date.now() - ts) < 2700000) {
          _portalBlocked = true;
          return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function markPortalBlocked() {
    _portalBlocked = true;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("xuper.portal_blocked_ts", String(Date.now()));
      }
    } catch (_) {}
  }

  function isImgHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    return !!(h && _blockedImgHosts[h]);
  }
  function markImgHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (h) _blockedImgHosts[h] = true;
  }

  function isStreamHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    return !!(h && _blockedStreamHosts[h]);
  }
  function markStreamHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (h) _blockedStreamHosts[h] = true;
  }

  function md5Hex(input) {
    if (isNode) {
      return require("crypto").createHash("md5").update(String(input)).digest("hex");
    }
    if (root.XuperWasm && root.XuperWasm.isReady && root.XuperWasm.isReady()) {
      var wh = root.XuperWasm.md5Hex(String(input));
      if (wh) return wh;
    }
    if (root.CryptoJS && root.CryptoJS.MD5) {
      return root.CryptoJS.MD5(String(input)).toString();
    }
    return "";
  }

  function trimSlash(u) {
    return String(u || "").replace(/\/+$/, "");
  }

  function isTizen3Browser() {
    var ua = root.__xeOrigUserAgent || (typeof navigator !== "undefined" ? (navigator.userAgent || "") : "");
    return /Tizen\s*3\.|AppleWebKit\/538/i.test(ua);
  }

  var _cachedOsTag = "";
  var _pingSent = false;

  function detectOsTag() {
    if (_cachedOsTag) return _cachedOsTag;
    var pv = "";
    try {
      if (root.tizen && root.tizen.systeminfo && typeof root.tizen.systeminfo.getCapability === "function") {
        pv = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || "");
      }
    } catch (_) {}
    var ua = root.__xeOrigUserAgent || (typeof navigator !== "undefined" ? (navigator.userAgent || "") : "");
    if (/^2\./.test(pv) || /Tizen\s*2\./i.test(ua)) _cachedOsTag = "tizen2";
    else if (/^3\./.test(pv) || /Tizen\s*3\.|AppleWebKit\/538/i.test(ua)) _cachedOsTag = "tizen3";
    else if (/^([4-9]|1\d)\./.test(pv) || /Tizen/i.test(ua)) _cachedOsTag = "tizen4";
    else _cachedOsTag = "web";
    return _cachedOsTag;
  }

  var _fallbackUntil = 0;

  function _normalizeRelayUrl(raw) {
    var base = trimSlash(raw || "");
    if (base && isTizen3Browser()) {
      base = base.replace(/^https:\/\//i, "http://");
    }
    return base;
  }

  function isUsingFallbackRelay() {
    return _fallbackUntil > Date.now();
  }

  function switchToFallbackRelay() {
    if (!cfg || cfg.RELAY_ENABLED === false) return false;
    var fb = _normalizeRelayUrl(cfg.RELAY_FALLBACK_URL || "");
    if (!fb || isUsingFallbackRelay()) return false;
    _fallbackUntil = Date.now() + 1800000;
    return true;
  }

  function relayBase() {
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    if (isUsingFallbackRelay() && cfg.RELAY_FALLBACK_URL) {
      return _normalizeRelayUrl(cfg.RELAY_FALLBACK_URL);
    }
    return _normalizeRelayUrl(cfg.RELAY_URL || "");
  }

  function apiRelayBase() {
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    if (isUsingFallbackRelay() && cfg.RELAY_FALLBACK_URL) {
      return _normalizeRelayUrl(cfg.RELAY_FALLBACK_URL);
    }
    return _normalizeRelayUrl(cfg.RELAY_API_URL || cfg.RELAY_URL || "");
  }

  var _pkgChecked = 0;

  function isOfficialPackage() {
    if (_pkgChecked !== 0) return _pkgChecked === 1;
    try {
      // Nota: No restringir packageId en Tizen porque instaladores/resigners (.wgt) generan IDs aleatorios por certificado.
      // La protección real contra clones se hace mediante el Login QR + Canal Oficial de Telegram.
      if (typeof root.location !== "undefined" && root.location && root.location.protocol && /^https?:$/i.test(root.location.protocol)) {
        var hn = String(root.location.hostname || "").toLowerCase();
        if (hn && hn !== "localhost" && hn !== "127.0.0.1" && hn.indexOf("xupereclectic.xyz") === -1) {
          _pkgChecked = -1;
          return false;
        }
      }
    } catch (_) {}
    _pkgChecked = 1;
    return true;
  }

  function relaySalt() {
    if (!isOfficialPackage()) return "CLONE_BLOCKED";
    return (cfg && cfg.RELAY_SALT) || "";
  }

  function isLocalOrRelay(rawUrl) {
    var s = String(rawUrl || "");
    if (!/^https?:\/\//i.test(s)) return true;
    var base = relayBase();
    if (base && s.replace(/^https?:\/\//i, "").indexOf(base.replace(/^https?:\/\//i, "")) === 0) return true;
    return /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:|\/|$)/i.test(s);
  }

  var _cachedDuid = "";

  function getDuid(device) {
    if (_cachedDuid) return _cachedDuid;
    var p = "cactus.samsung.v101.device.";
    try {
      if (typeof localStorage !== "undefined") {
        var saved = localStorage.getItem("xuper_relay_duid");
        if (saved) {
          _cachedDuid = String(saved);
          return _cachedDuid;
        }
        var v = localStorage.getItem(p + "xuper.installationId") || localStorage.getItem("xuper.installationId") || localStorage.getItem("xuper.sec.installationId") || localStorage.getItem(p + "xuper.sn") || localStorage.getItem("xuper.sn");
        if (v) {
          _cachedDuid = String(v);
          localStorage.setItem("xuper_relay_duid", _cachedDuid);
          return _cachedDuid;
        }
      }
    } catch (_) {}
    if (device && device._synth && device._synth.serial) {
      _cachedDuid = String(device._synth.serial);
    } else if (device && device.sn) {
      _cachedDuid = String(device.sn);
    } else {
      var rnd = "tv-";
      for (var i = 0; i < 12; i++) rnd += Math.floor(Math.random() * 16).toString(16);
      _cachedDuid = rnd;
    }
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem("xuper_relay_duid", _cachedDuid);
    } catch (_) {}
    return _cachedDuid;
  }

  function parseHostAndPath(rawUrl) {
    var m = /^https?:\/\/([^\/?#]+)(\/[^?#]*)?(\?[^#]*)?/i.exec(String(rawUrl || ""));
    if (!m) return null;
    return {
      host: m[1].split(":")[0],
      authority: m[1],
      path: m[2] || "/",
      search: m[3] || ""
    };
  }

  function cleanClientHeaders(hdrs) {
    var out = {};
    if (!hdrs) return out;
    var k;
    for (k in hdrs) {
      if (!Object.prototype.hasOwnProperty.call(hdrs, k)) continue;
      if (/^(user-agent|connection|accept-encoding|host|content-length)$/i.test(k)) continue;
      out[k] = hdrs[k];
    }
    return out;
  }

  function nowSynced() {
    return Math.round(Date.now() + _clockOffsetMs);
  }

  function syncClockFromHeaders(headers) {
    if (!headers || typeof headers.get !== "function") return;
    var st = headers.get("x-server-time") || headers.get("X-Server-Time");
    if (!st) return;
    var serverMs = Number(st);
    if (!isFinite(serverMs) || serverMs < 1500000000000) return;
    var diff = serverMs - Date.now();
    if (Math.abs(diff) > 10000) {
      _clockOffsetMs = diff;
    } else if (Math.abs(_clockOffsetMs) > 0 && Math.abs(diff) <= 5000) {
      _clockOffsetMs = 0;
    }
  }

  function syncClock(fetchFn) {
    var base = apiRelayBase() || relayBase();
    if (!base || typeof fetchFn !== "function") return Promise.resolve(false);
    return fetchFn(base + "/time", { method: "GET", cache: "no-store" }).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (res && typeof res.text === "function") {
        return res.text().then(function (txt) {
          try {
            var j = JSON.parse(txt);
            if (j && j.serverTime) {
              var s = Number(j.serverTime);
              if (isFinite(s) && s > 1500000000000) _clockOffsetMs = s - Date.now();
            }
          } catch (_) {}
          return true;
        });
      }
      return true;
    }).catch(function () { return false; });
  }

  function buildSigHeaders(host, device) {
    var ts = String(nowSynced());
    var duid = getDuid(device);
    var sig = md5Hex("eclex:" + ts + ":" + host + ":" + duid + ":" + relaySalt());
    var hdrs = {
      "X-Eclex-Time": ts,
      "X-Eclex-Duid": duid,
      "X-Eclex-Sig": sig
    };
    try {
      var tgTok = (root.XuperTgAuth && typeof root.XuperTgAuth.getToken === "function") ? root.XuperTgAuth.getToken() : "";
      if (tgTok) hdrs["X-Eclex-Tg"] = tgTok;
    } catch (_) {}
    return hdrs;
  }

  function signQueryUrl(rawUrl, scopeKey, device) {
    var u = String(rawUrl || "").trim();
    if (!u || !scopeKey) return u;
    var clean = u.replace(/([?&])(t|d|s|tg)=[^&]*/gi, "$1").replace(/[?&]+$/, "").replace(/\?&+/, "?").replace(/&&+/g, "&");
    var sigH = buildSigHeaders(scopeKey, device);
    var sep = clean.indexOf("?") !== -1 ? "&" : "?";
    var out = (
      clean + sep +
      "t=" + encodeURIComponent(sigH["X-Eclex-Time"]) +
      "&d=" + encodeURIComponent(sigH["X-Eclex-Duid"]) +
      "&s=" + encodeURIComponent(sigH["X-Eclex-Sig"])
    );
    if (sigH["X-Eclex-Tg"]) {
      out += "&tg=" + encodeURIComponent(sigH["X-Eclex-Tg"]);
    }
    return out;
  }

  function wrapPortalRequest(targetUrl, opts, device) {
    opts = opts || {};
    var cacheKey = opts._cacheKey ? String(opts._cacheKey) : "";
    var base = cacheKey ? (apiRelayBase() || relayBase()) : relayBase();
    var p = parseHostAndPath(targetUrl);
    if (!base || !p) {
      return { url: targetUrl, options: opts, relayed: false };
    }
    var sigH = buildSigHeaders(p.host, device);
    var merged = cleanClientHeaders(opts.headers);
    merged["X-Target-Host"] = p.host;
    merged["X-Eclex-Time"] = sigH["X-Eclex-Time"];
    merged["X-Eclex-Duid"] = sigH["X-Eclex-Duid"];
    merged["X-Eclex-Sig"] = sigH["X-Eclex-Sig"];
    merged["X-Eclex-Os"] = detectOsTag();
    if (cacheKey) merged["X-Eclex-Cache"] = cacheKey;

    var nextOpts = {};
    for (var k in opts) {
      if (Object.prototype.hasOwnProperty.call(opts, k) && k !== "_cacheKey") nextOpts[k] = opts[k];
    }
    nextOpts.headers = merged;
    return {
      url: base + p.path + p.search,
      options: nextOpts,
      relayed: true
    };
  }

  function wrapMediaRequest(req, kind, device) {
    if (!req || !req.url || kind !== "sub") return req;
    var base = relayBase();
    if (!base || isLocalOrRelay(req.url)) return req;
    var p = parseHostAndPath(req.url);
    if (!p) return req;
    var route = "/sub";
    var sigH = buildSigHeaders(p.host, device);
    var merged = cleanClientHeaders(req.headers);
    merged["X-Eclex-Time"] = sigH["X-Eclex-Time"];
    merged["X-Eclex-Duid"] = sigH["X-Eclex-Duid"];
    merged["X-Eclex-Sig"] = sigH["X-Eclex-Sig"];
    return {
      url: base + route + "?url=" + encodeURIComponent(req.url),
      headers: merged,
      relayed: true
    };
  }

  function wrapSubtitleUrl(rawUrl, device) {
    var base = relayBase();
    if (!base || !rawUrl || isLocalOrRelay(rawUrl)) return rawUrl;
    var p = parseHostAndPath(rawUrl);
    if (!p) return rawUrl;
    var sigH = buildSigHeaders(p.host, device);
    return (
      base + "/sub?url=" + encodeURIComponent(rawUrl) +
      "&t=" + encodeURIComponent(sigH["X-Eclex-Time"]) +
      "&d=" + encodeURIComponent(sigH["X-Eclex-Duid"]) +
      "&s=" + encodeURIComponent(sigH["X-Eclex-Sig"])
    );
  }

  function imageUrl(rawUrl) {
    return rawUrl;
  }

  function donateSession(fetchFn, device, clockRetried) {
    var base = relayBase();
    if (!base || typeof fetchFn !== "function" || !device || !device.sn || !device.userId || !device.userToken) {
      return Promise.resolve(false);
    }
    var sigH = buildSigHeaders("session.eclex", device);
    var hdrs = {
      "Content-Type": "application/json; charset=utf-8",
      "X-Eclex-Time": sigH["X-Eclex-Time"],
      "X-Eclex-Duid": sigH["X-Eclex-Duid"],
      "X-Eclex-Sig": sigH["X-Eclex-Sig"],
      "X-Eclex-Os": detectOsTag()
    };
    return fetchFn(base + "/session/donate", {
      method: "POST",
      headers: hdrs,
      body: JSON.stringify({
        sn: device.sn,
        snToken: device.snToken || "",
        userId: device.userId,
        userToken: device.userToken
      })
    }).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (res && res.status === 403 && !clockRetried) {
        return syncClock(fetchFn).then(function () {
          return donateSession(fetchFn, device, true);
        });
      }
      return !!(res && res.ok);
    }).catch(function () { return false; });
  }

  function fetchFallbackSession(fetchFn, device, clockRetried) {
    var base = relayBase();
    if (!base || typeof fetchFn !== "function") return Promise.resolve(null);
    var sigH = buildSigHeaders("session.eclex", device);
    return fetchFn(base + "/session/fallback", {
      method: "GET",
      cache: "no-store",
      headers: {
        "X-Eclex-Time": sigH["X-Eclex-Time"],
        "X-Eclex-Duid": sigH["X-Eclex-Duid"],
        "X-Eclex-Sig": sigH["X-Eclex-Sig"],
        "X-Eclex-Os": detectOsTag()
      }
    }).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (res && res.status === 403 && !clockRetried) {
        return syncClock(fetchFn).then(function () {
          return fetchFallbackSession(fetchFn, device, true);
        });
      }
      if (!res || !res.ok) return null;
      return res.text().then(function (txt) {
        try {
          var j = JSON.parse(txt);
          return (j && j.ok && j.session && j.session.userId && j.session.userToken) ? j.session : null;
        } catch (_) { return null; }
      });
    }).catch(function () { return null; });
  }

  function fetchMedia(fetchFn, req, kind, fetchOpts, device) {
    fetchOpts = fetchOpts || {};
    var userSignal = fetchOpts.signal;
    if (userSignal && userSignal.aborted) {
      var ae = new Error("Aborted");
      ae.name = "AbortError";
      return Promise.reject(ae);
    }
    var base = relayBase();
    function buildOpts(url, hdrs, sig) {
      var o = {
        method: fetchOpts.method || "GET",
        headers: hdrs || {},
        redirect: fetchOpts.redirect || "follow",
        cache: fetchOpts.cache || "no-store"
      };
      if (sig) o.signal = sig;
      return o;
    }
    function doRelay() {
      var wReq = wrapMediaRequest(req, kind, device);
      var mergedHdrs = Object.assign({}, wReq.headers || {}, cleanClientHeaders(fetchOpts.headers));
      return fetchFn(wReq.url, buildOpts(wReq.url, mergedHdrs, userSignal)).then(function (r) {
        syncClockFromHeaders(r && r.headers);
        return r;
      });
    }
    if (!base || isLocalOrRelay(req.url) || kind !== "sub") {
      var localHdrs = Object.assign({}, cleanClientHeaders(req.headers), cleanClientHeaders(fetchOpts.headers));
      return fetchFn(req.url, buildOpts(req.url, localHdrs, userSignal));
    }
    if (isStreamHostBlocked(req.url)) {
      return doRelay();
    }
    var directHdrs = Object.assign({}, cleanClientHeaders(req.headers), cleanClientHeaders(fetchOpts.headers));
    var probeCtrl = typeof AbortController === "function" ? new AbortController() : null;
    var probeTimedOut = false;
    var probeTimer = null;
    var onUserAbort = null;
    if (probeCtrl) {
      if (userSignal && typeof userSignal.addEventListener === "function") {
        onUserAbort = function () { try { probeCtrl.abort(); } catch (_) {} };
        userSignal.addEventListener("abort", onUserAbort, { once: true });
      }
      probeTimer = setTimeout(function () {
        probeTimedOut = true;
        try { probeCtrl.abort(); } catch (_) {}
      }, 4500);
    }
    function cleanupProbe() {
      if (probeTimer) { clearTimeout(probeTimer); probeTimer = null; }
      if (onUserAbort && userSignal && typeof userSignal.removeEventListener === "function") {
        try { userSignal.removeEventListener("abort", onUserAbort); } catch (_) {}
        onUserAbort = null;
      }
    }
    return fetchFn(req.url, buildOpts(req.url, directHdrs, probeCtrl ? probeCtrl.signal : userSignal)).then(function (r) {
      cleanupProbe();
      if (r && (r.ok || r.status === 206)) {
        return r;
      }
      if (r && (r.status === 403 || r.status === 451 || r.status >= 500)) {
        try { if (r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
        markStreamHostBlocked(req.url);
        return doRelay();
      }
      return r;
    }, function (err) {
      cleanupProbe();
      if (userSignal && userSignal.aborted && !probeTimedOut) {
        throw err;
      }
      markStreamHostBlocked(req.url);
      return doRelay();
    });
  }

  function telemetryBase() {
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    return _normalizeRelayUrl((cfg && cfg.TELEMETRY_URL) || "https://tel.xupereclectic.xyz");
  }

  function pingPresence(fetchFn, device, clockRetried) {
    var base = telemetryBase() || apiRelayBase() || relayBase();
    if (!base || (_pingSent && !clockRetried)) return Promise.resolve(false);
    var doFetch = typeof fetchFn === "function" ? fetchFn : (typeof root.fetch === "function" ? root.fetch.bind(root) : null);
    if (!doFetch) return Promise.resolve(false);
    _pingSent = true;
    var sigH = buildSigHeaders("ping.eclex", device);
    var pingUrl = base + "/ping?t=" + encodeURIComponent(sigH["X-Eclex-Time"]) +
      "&d=" + encodeURIComponent(sigH["X-Eclex-Duid"]) +
      "&s=" + encodeURIComponent(sigH["X-Eclex-Sig"]) +
      "&os=" + encodeURIComponent(detectOsTag());
    return doFetch(pingUrl, { method: "GET", cache: "no-store" }).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (res && res.status === 403 && !clockRetried) {
        return syncClock(doFetch).then(function () {
          return pingPresence(doFetch, device, true);
        });
      }
      return !!(res && res.ok);
    }).catch(function () { return false; });
  }

  var _errReportCount = 0;
  var _vodDiagCount = 0;
  var _errReportSeen = Object.create(null);
  function reportError(kind, detail, extra) {
    try {
      var isVodDiag = (String(kind || "") === "vod_diag");
      var isExpDiag = /^(exp_boot|vod_ok|vod_fail|live_t4_ok|t4_av_diag|live_icdn_av_fb|auto_net_diag|local_proxy_probe|fast_cat_diag|web_diag|live_recover|cat_diag|net_speed_diag)$/i.test(String(kind || ""));
      if (isVodDiag) {
        if (_vodDiagCount >= 80) return;
      } else if (isExpDiag) {
        if (_errReportCount >= 120) return;
      } else {
        if (_errReportCount >= 120) return;
      }
      var k = String(kind || "error").slice(0, 40);
      var d = String(detail || "").replace(/(userToken|snToken|token|secret)\s*[=:]\s*\S+/ig, "$1=[x]").slice(0, 420);
      if (!d) return;
      if (/user aborted a request|AbortError/i.test(d)) return;
      var chName = String((extra && extra.ch) || (root.__xeActiveLiveCh && root.__xeActiveLiveCh.name) || "").slice(0, 64);
      var dNorm = d.replace(/^TV en vivo:\s*/i, "");
      var key = k + "|" + chName.slice(0, 24) + "|" + dNorm.slice(0, 72);
      try {
        if (!root.__xeDevDiagTag) {
          var _pv = "", _mdl = "";
          try { if (root.tizen && root.tizen.systeminfo && root.tizen.systeminfo.getCapability) _pv = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || ""); } catch (_) {}
          try { if (root.webapis && root.webapis.productinfo && root.webapis.productinfo.getRealModel) _mdl = String(root.webapis.productinfo.getRealModel() || ""); } catch (_) {}
          root.__xeDevDiagTag = (_pv || _mdl) ? (" [T" + (_pv || "?") + (_mdl ? "|" + _mdl : "") + "]") : "";
        }
        if (root.__xeDevDiagTag && d.indexOf(root.__xeDevDiagTag) === -1) d = (d + root.__xeDevDiagTag).slice(0, 420);
      } catch (_) {}
      var now = Date.now();
      var dedupeMs = (isVodDiag || isExpDiag) ? 4000 : 120000;
      if (_errReportSeen[key] && (now - _errReportSeen[key]) < dedupeMs) return;
      _errReportSeen[key] = now;
      if (isVodDiag) _vodDiagCount++; else _errReportCount++;
      // En canal Exp, enviar reportes a gate.xupereclectic.xyz (Caja Negra Exclusiva de 120 eventos)
      var base = relayBase() || telemetryBase();
      var doFetch = (typeof root.fetch === "function") ? root.fetch.bind(root) : null;
      if (!base || !doFetch) return;
      var tgSess = (root.XuperTgAuth && typeof root.XuperTgAuth.getSession === "function") ? root.XuperTgAuth.getSession() : null;
      var sigH = buildSigHeaders("telemetry.eclex", null);
      var _wgtVer = String((root.XuperOTA && root.XuperOTA.BASE_VERSION) || root.__XE_APP_VERSION || "").replace(/-universal-exp|-universal|-exp/ig, "");
      var _otaRev = 0;
      try { var _bs = root.localStorage && JSON.parse(root.localStorage.getItem("xuper.ota.boot_state") || "{}"); if (_bs && _bs.rev) _otaRev = Number(_bs.rev) || 0; } catch (_) {}
      var _lpVer = (root.XuperLocalProxy && root.XuperLocalProxy.ready) ? (Number(root.XuperLocalProxy.ver) || 0) : 0;
      var _ndVer = (root.XuperNativeDns && root.XuperNativeDns.ready) ? (Number(root.XuperNativeDns.ver) || 0) : 0;
      var _lpTag = _lpVer > 0
        ? ("lp" + _lpVer + (root.XuperLocalProxy && root.XuperLocalProxy.otaMode === "ota" ? "o" : "b"))
        : (_ndVer > 0 ? ("nd" + _ndVer + (root.XuperNativeDns && root.XuperNativeDns.otaMode === "ota" ? "o" : "b")) : "lp0");
      var _verStr = (_wgtVer || "3.x") + (_otaRev ? ("-r" + _otaRev) : "") + "|" + _lpTag;
      var body = {
        channel: "exp",
        kind: k,
        detail: d,
        ch: chName,
        ver: _verStr.slice(0, 32),
        tgId: String((tgSess && tgSess.id) || "").slice(0, 24),
        tgName: String((tgSess && tgSess.name) || "").slice(0, 40)
      };
      doFetch(base + "/telemetry/error", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Eclex-Time": sigH["X-Eclex-Time"],
          "X-Eclex-Duid": sigH["X-Eclex-Duid"],
          "X-Eclex-Sig": sigH["X-Eclex-Sig"],
          "X-Eclex-Os": detectOsTag()
        },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (_) {}
  }

  try {
    if (typeof root.setTimeout === "function" && !root.__xeExpBootReported) {
      root.__xeExpBootReported = true;
      root.setTimeout(function () {
        try {
          var lp = root.XuperLocalProxy || {};
          var wsCap = "?";
          try {
            if (root.tizen && root.tizen.systeminfo && typeof root.tizen.systeminfo.getCapability === "function") {
              wsCap = root.tizen.systeminfo.getCapability("http://tizen.org/feature/web.service") ? "1" : "0";
            }
          } catch (_) {}
          var nacl = 0, pnacl = 0, plg = 0;
          try {
            var mt = root.navigator && root.navigator.mimeTypes;
            if (mt) {
              if (mt["application/x-nacl"]) nacl = 1;
              if (mt["application/x-pnacl"]) pnacl = 1;
            }
            var pls = root.navigator && root.navigator.plugins;
            if (pls && pls.length) plg = pls.length;
          } catch (_) {}
          var lpState = lp.ready ? ("OK_v" + (lp.ver || 0) + "_" + (lp.otaMode || "base")) : ("OFF_" + (lp.reason || "wait"));
          reportError("exp_boot", "BOOT webSvc=" + wsCap + " lp=" + lpState + " doh=" + (lp.doh ? 1 : 0) + " wasm=" + (root.XuperWasm && typeof root.XuperWasm.isReady === "function" && root.XuperWasm.isReady() ? 1 : 0) + " nacl=" + nacl + " pnacl=" + pnacl + " plg=" + plg);
        } catch (_) {}
      }, 7500);
    }
  } catch (_) {}

  try {
    if (typeof root.addEventListener === "function" && !root.__xeErrTelemetryBound) {
      root.__xeErrTelemetryBound = true;
      root.addEventListener("error", function (ev) {
        if (ev && ev.message) reportError("js_error", String(ev.message));
      });
    }
  } catch (_) {}

  var _icdnLiveCache = null;
  var _icdnLiveInflight = null;
  var ICDN_LS_KEY = "xe.icdn.live.v1";

  function _readIcdnStorage() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(ICDN_LS_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return (parsed && parsed.origin && parsed.token) ? parsed : null;
    } catch (_) { return null; }
  }

  function _saveIcdnStorage(sv) {
    try {
      if (root.localStorage && sv && sv.origin && sv.token) {
        root.localStorage.setItem(ICDN_LS_KEY, JSON.stringify(sv));
      }
    } catch (_) {}
  }

  function getCachedIcdnLive() {
    if (!_icdnLiveCache) _icdnLiveCache = _readIcdnStorage();
    if (!_icdnLiveCache) return null;
    var nowSec = Math.floor(Date.now() / 1000);
    if (_icdnLiveCache.expired && (_icdnLiveCache.expired - nowSec) > 300) return _icdnLiveCache;
    if (!_icdnLiveCache.expired && (Date.now() - _icdnLiveCache._at) < 5400000) return _icdnLiveCache;
    _icdnLiveCache = null;
    return null;
  }

  function resolveIcdnLive(slb, device, forceRefresh) {
    if (!forceRefresh) {
      var cached = getCachedIcdnLive();
      if (cached) return Promise.resolve(cached);
    }
    if (_icdnLiveInflight) return _icdnLiveInflight;
    var list = (slb && slb.cdn_list) || [];
    var picked = null;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c || c.tag !== "live" || !c.url_list || !c.url_list.length) continue;
      var u = (c.url_list[0] && c.url_list[0].url) || "";
      if (/sign_type=cs|link=icdn/i.test(u) && c.main_addr) {
        picked = { host: c.main_addr, sparedHost: c.spared_addr || "", authUrl: u };
        break;
      }
    }
    if (!picked) return Promise.resolve(null);
    var bases = [];
    function addBase(b) {
      var nb = _normalizeRelayUrl(b);
      if (nb && bases.indexOf(nb) === -1) bases.push(nb);
    }
    addBase(relayBase());
    if (cfg && cfg.RELAY_FALLBACK_URL) addBase(cfg.RELAY_FALLBACK_URL);
    addBase(telemetryBase());
    if (!bases.length) return Promise.resolve(null);
    var bodyStr = JSON.stringify(picked);
    function tryBase(idx) {
      if (idx >= bases.length) return Promise.resolve(null);
      var signedUrl = signQueryUrl(bases[idx] + "/icdn/live", "icdn.xupereclectic.xyz", device);
      return fetch(signedUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyStr
      }).then(function (r) {
        if (!r || !r.ok) return tryBase(idx + 1);
        return r.json().then(function (j) {
          if (j && j.ok && j.servers && j.servers.length && j.servers[0].origin && j.servers[0].token) {
            var listS = [];
            for (var si = 0; si < j.servers.length && listS.length < 6; si++) {
              var it = j.servers[si];
              if (it && it.origin && it.token) {
                listS.push({ origin: it.origin, authBase: it.authBase, token: it.token, expired: it.expired });
              }
            }
            return Object.assign({}, j.servers[0], { servers: listS, _at: Date.now() });
          }
          return tryBase(idx + 1);
        }, function () {
          return tryBase(idx + 1);
        });
      }, function () {
        return tryBase(idx + 1);
      });
    }
    _icdnLiveInflight = tryBase(0).then(function (sv) {
      _icdnLiveInflight = null;
      if (sv) { _icdnLiveCache = sv; _saveIcdnStorage(sv); }
      return sv;
    }).catch(function () {
      _icdnLiveInflight = null;
      return null;
    });
    return _icdnLiveInflight;
  }

  var api = {
    relayBase: relayBase,
    apiRelayBase: apiRelayBase,
    switchToFallbackRelay: switchToFallbackRelay,
    detectOsTag: detectOsTag,
    isPortalBlocked: isPortalBlocked,
    markPortalBlocked: markPortalBlocked,
    isImgHostBlocked: isImgHostBlocked,
    markImgHostBlocked: markImgHostBlocked,
    isStreamHostBlocked: isStreamHostBlocked,
    markStreamHostBlocked: markStreamHostBlocked,
    wrapPortalRequest: wrapPortalRequest,
    buildSigHeaders: buildSigHeaders,
    signQueryUrl: signQueryUrl,
    wrapMediaRequest: wrapMediaRequest,
    fetchMedia: fetchMedia,
    wrapSubtitleUrl: wrapSubtitleUrl,
    imageUrl: imageUrl,
    syncClockFromHeaders: syncClockFromHeaders,
    syncClock: syncClock,
    donateSession: donateSession,
    fetchFallbackSession: fetchFallbackSession,
    pingPresence: pingPresence,
    reportError: reportError,
    getCachedIcdnLive: getCachedIcdnLive,
    resolveIcdnLive: resolveIcdnLive
  };

  root.XuperRelay = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})("undefined" !== typeof globalThis ? globalThis : this);
