/* Xuper Eclectic - Centralized Cloudflare Relay Helper (Tizen 2.3 - 3.0 Legacy HTTP ES5) */
(function (root) {
  "use strict";
  var isNode = typeof require === "function";
  var cfg = isNode ? require("./xe-env.js") : (root.XuperConfig || {});
  var _clockOffsetMs = 0;
  var _portalBlocked = false;
  var _blockedImgHosts = Object.create(null);
  var _blockedStreamHosts = Object.create(null);
  var _fallbackUntil = 0;
  var _cachedOsTag = "";
  var _cachedDuid = "";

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
    return /Tizen\s*[23]\.|AppleWebKit\/53[78]/i.test(ua);
  }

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

  function _normalizeRelayUrl(raw) {
    var base = trimSlash(raw || "");
    if (base) {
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
    return _normalizeRelayUrl(cfg.RELAY_URL || cfg.LEGACY_RELAY_URL || "");
  }

  function epicLegacyBase() {
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    return _normalizeRelayUrl(cfg.EPIC_LEGACY_URL || "http://eclex-epic-legacy.eclecticempire03.workers.dev");
  }

  function isEpicLegacyUrl(rawUrl) {
    var s = String(rawUrl || "");
    return /(?:eclex-epic-legacy\.eclecticempire03\.workers\.dev|epic-legacy\.xupereclectic\.xyz)\/epic\//i.test(s);
  }

  function relaySalt() {
    return (cfg && cfg.RELAY_SALT) || "";
  }

  function isLocalOrRelay(rawUrl) {
    var s = String(rawUrl || "");
    if (!/^https?:\/\//i.test(s)) return true;
    var base = relayBase();
    if (base && s.replace(/^https?:\/\//i, "").indexOf(base.replace(/^https?:\/\//i, "")) === 0) return true;
    var eBase = epicLegacyBase();
    if (eBase && s.replace(/^https?:\/\//i, "").indexOf(eBase.replace(/^https?:\/\//i, "")) === 0) return true;
    return /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:|\/|$)/i.test(s);
  }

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
    var base = relayBase();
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

  function buildSigHeaders(scope, device) {
    var ts = String(nowSynced());
    var duid = getDuid(device);
    var sig = md5Hex("eclex:" + ts + ":" + scope + ":" + duid + ":" + relaySalt());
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

  function buildSigHeadersForUrl(rawUrl, device) {
    var p = parseHostAndPath(rawUrl);
    if (!p) return null;
    return buildSigHeaders(p.host, device);
  }

  function stripSigParams(rawUrl) {
    return String(rawUrl || "")
      .replace(/([?&])(t|d|s)=[^&]*/gi, "$1")
      .replace(/\?&+/g, "?")
      .replace(/&&+/g, "&")
      .replace(/[?&]$/, "");
  }

  function signQueryUrl(rawUrl, scopeKey, device, saltOverride) {
    if (!rawUrl || !scopeKey) return rawUrl;
    var salt = saltOverride !== undefined ? String(saltOverride || "") : relaySalt();
    var ts = String(nowSynced());
    var duid = getDuid(device);
    var sig = md5Hex("eclex:" + ts + ":" + String(scopeKey) + ":" + duid + ":" + salt);
    var cleaned = stripSigParams(rawUrl);
    var sep = cleaned.indexOf("?") === -1 ? "?" : "&";
    return cleaned + sep + "t=" + encodeURIComponent(ts) + "&d=" + encodeURIComponent(duid) + "&s=" + encodeURIComponent(sig);
  }

  // Enruta llamadas Epic+ v186 (/registrar, /menu, /canales, /perelman/*) al worker HTTP dedicado eclex-epic-legacy
  function wrapEpicLegacyRequest(targetUrl, opts, device) {
    opts = opts || {};
    var eBase = epicLegacyBase();
    var p = parseHostAndPath(targetUrl);
    if (!eBase || !p) {
      return { url: targetUrl, options: opts, relayed: false };
    }
    var subPath = p.path;
    if (subPath.indexOf("/epic/") === 0) {
      subPath = subPath.slice(5);
    }
    if (!/^\/(?:registrar|menu|canales|perelman\/[a-zA-Z0-9._-]+)$/i.test(subPath)) {
      return { url: targetUrl, options: opts, relayed: false };
    }
    var scope = subPath.toLowerCase().indexOf("/perelman/") === 0
      ? ("epic:" + subPath.toLowerCase())
      : ("epic:" + subPath);
    var sigH = buildSigHeaders(scope, device);
    var merged = cleanClientHeaders(opts.headers);
    merged["X-Eclex-Time"] = sigH["X-Eclex-Time"];
    merged["X-Eclex-Duid"] = sigH["X-Eclex-Duid"];
    merged["X-Eclex-Sig"] = sigH["X-Eclex-Sig"];
    if (sigH["X-Eclex-Tg"]) merged["X-Eclex-Tg"] = sigH["X-Eclex-Tg"];

    var nextOpts = {};
    for (var k in opts) {
      if (Object.prototype.hasOwnProperty.call(opts, k)) nextOpts[k] = opts[k];
    }
    nextOpts.headers = merged;
    return {
      url: eBase + "/epic" + subPath + p.search,
      options: nextOpts,
      relayed: true
    };
  }

  function buildEpicLegacyStreamUrl(rawUrl, device) {
    var s = String(rawUrl || "").trim();
    if (!s) return s;
    var eBase = epicLegacyBase();
    if (!eBase) return s;
    var m = /\/perelman\/([a-zA-Z0-9_-]+?)(?:\.m3u8)?(?:[/?#]|$)/i.exec(s);
    if (!m || !m[1]) return s;
    var subPath = "/perelman/" + m[1].toLowerCase() + ".m3u8";
    var baseU = eBase + "/epic" + subPath + "?http=1";
    return signQueryUrl(baseU, "epic:" + subPath, device);
  }

  function refreshEpicLegacyUrl(rawUrl, device) {
    var s = String(rawUrl || "").trim();
    if (!s) return s;
    var m = /\/epic(\/perelman\/[a-zA-Z0-9._-]+)/i.exec(s);
    if (m && m[1]) {
      return signQueryUrl(s, "epic:" + m[1].toLowerCase(), device);
    }
    return s;
  }

  function wrapPortalRequest(targetUrl, opts, device) {
    opts = opts || {};
    var cacheKey = opts._cacheKey ? String(opts._cacheKey) : "";
    var base = relayBase();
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
    if (sigH["X-Eclex-Tg"]) merged["X-Eclex-Tg"] = sigH["X-Eclex-Tg"];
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
    if (sigH["X-Eclex-Tg"]) merged["X-Eclex-Tg"] = sigH["X-Eclex-Tg"];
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
      "X-Eclex-Sig": sigH["X-Eclex-Sig"]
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
        "X-Eclex-Sig": sigH["X-Eclex-Sig"]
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

  var _errReportCount = 0;
  var _errReportSeen = Object.create(null);
  function reportError(kind, detail, extra) {
    try {
      var isT2Diag = /^(t2_xray|t2_net|t2_lag|t2_av|exp_boot|vod_diag|stream_error)$/i.test(String(kind || ""));
      if (_errReportCount >= (isT2Diag ? 25 : 10)) return;
      var k = String(kind || "error").slice(0, 40);
      var d = String(detail || "").replace(/(userToken|snToken|token|secret)\s*[=:]\s*\S+/ig, "$1=[x]").slice(0, 360);
      if (!d) return;
      if (/user aborted a request|AbortError/i.test(d)) return;
      var dNorm = d.replace(/^TV en vivo:\s*/i, "");
      var key = k + "|" + dNorm.slice(0, 64);
      try {
        if (!root.__xeDevDiagTag) {
          var _pv = "", _mdl = "";
          try { if (root.tizen && root.tizen.systeminfo && root.tizen.systeminfo.getCapability) _pv = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || ""); } catch (_) {}
          try { if (root.webapis && root.webapis.productinfo && root.webapis.productinfo.getRealModel) _mdl = String(root.webapis.productinfo.getRealModel() || ""); } catch (_) {}
          root.__xeDevDiagTag = (_pv || _mdl) ? (" [T" + (_pv || "?") + (_mdl ? "|" + _mdl : "") + "]") : "";
        }
        if (root.__xeDevDiagTag && d.indexOf(root.__xeDevDiagTag) === -1) d = (d + root.__xeDevDiagTag).slice(0, 360);
      } catch (_) {}
      var now = Date.now();
      var dedupeMs = isT2Diag ? 10000 : 300000;
      if (_errReportSeen[key] && (now - _errReportSeen[key]) < dedupeMs) return;
      _errReportSeen[key] = now;
      _errReportCount++;
      var base = "http://gate.xupereclectic.xyz";
      var tgSess = (root.XuperTgAuth && typeof root.XuperTgAuth.getSession === "function") ? root.XuperTgAuth.getSession() : null;
      var sigH = buildSigHeaders("telemetry.eclex", null);
      var _otaRev = 0;
      try { var _bs = root.localStorage && JSON.parse(root.localStorage.getItem("xuper.ota.boot_state") || "{}"); if (_bs && _bs.rev) _otaRev = Number(_bs.rev) || 0; } catch (_) {}
      var _baseVer = String(root.__XE_APP_VERSION || (root.XuperOTA && root.XuperOTA.BASE_VERSION) || "t2").slice(0, 16);
      var _verStr = _baseVer + (_otaRev ? ("-r" + _otaRev) : "");
      var body = {
        channel: "exp",
        kind: k,
        detail: d,
        ch: String((extra && extra.ch) || (root.__xeActiveLiveCh && root.__xeActiveLiveCh.name) || "").slice(0, 48),
        ver: _verStr.slice(0, 28),
        tgId: String((tgSess && tgSess.id) || "").slice(0, 24),
        tgName: String((tgSess && tgSess.name) || "").slice(0, 40)
      };
      if (typeof XMLHttpRequest !== "undefined") {
        var x = new XMLHttpRequest();
        x.open("POST", base + "/telemetry/error", true);
        x.timeout = 7000;
        try {
          x.setRequestHeader("Content-Type", "application/json; charset=utf-8");
          x.setRequestHeader("X-Eclex-Time", sigH["X-Eclex-Time"]);
          x.setRequestHeader("X-Eclex-Duid", sigH["X-Eclex-Duid"]);
          x.setRequestHeader("X-Eclex-Sig", sigH["X-Eclex-Sig"]);
          x.setRequestHeader("X-Eclex-Os", detectOsTag());
        } catch (_) {}
        x.send(JSON.stringify(body));
      }
    } catch (_) {}
  }

  // Radiografía remota silenciosa para Tizen 2.3 / 2.4 (ES5 puro WebKit r152340)
  (function initTizen2Xray() {
    try {
      if (root.__xeT2XrayStarted || typeof XMLHttpRequest === "undefined") return;
      root.__xeT2XrayStarted = true;

      var testBlobWorker = function (cb) {
        try {
          var Wk = root.Worker;
          var Bl = root.Blob;
          var Ur = root.URL || root.webkitURL;
          if (typeof Wk !== "function" || typeof Bl !== "function" || !Ur || typeof Ur.createObjectURL !== "function") {
            return cb("0:noapi");
          }
          var t0 = Date.now();
          var b = new Bl(["self.onmessage=function(e){self.postMessage((e.data|0)+1);};"], { type: "application/javascript" });
          var u = Ur.createObjectURL(b);
          var w = new Wk(u);
          var done = false;
          var tm = setTimeout(function () {
            if (done) return;
            done = true;
            try { w.terminate(); } catch (_) {}
            try { Ur.revokeObjectURL(u); } catch (_) {}
            cb("0:tmo");
          }, 1500);
          w.onmessage = function (ev) {
            if (done) return;
            done = true;
            clearTimeout(tm);
            var ms = Date.now() - t0;
            try { w.terminate(); } catch (_) {}
            try { Ur.revokeObjectURL(u); } catch (_) {}
            cb(ev && ev.data === 42 ? ("1:" + ms + "ms") : "0:badval");
          };
          w.onerror = function (err) {
            if (done) return;
            done = true;
            clearTimeout(tm);
            try { w.terminate(); } catch (_) {}
            try { Ur.revokeObjectURL(u); } catch (_) {}
            cb("0:err");
          };
          w.postMessage(41);
        } catch (ex) {
          cb("0:ex");
        }
      }

      var runXrayBoot = function () {
        try {
          var pv = "", mdl = "", wsCap = "?";
          try {
            if (root.tizen && root.tizen.systeminfo && typeof root.tizen.systeminfo.getCapability === "function") {
              pv = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || "");
              var wv = root.tizen.systeminfo.getCapability("http://tizen.org/feature/web.service");
              wsCap = (wv === true) ? "1" : (wv === false ? "0" : "?");
            }
          } catch (_) {}
          try {
            if (root.webapis && root.webapis.productinfo && typeof root.webapis.productinfo.getRealModel === "function") {
              mdl = String(root.webapis.productinfo.getRealModel() || "");
            }
          } catch (_) {}
          var eng = (root.performance && root.performance.memory) ? "V8" : "JSC";
          var heap = "-";
          try {
            if (root.performance && root.performance.memory) {
              heap = Math.round(root.performance.memory.usedJSHeapSize / 1048576) + "/" + Math.round(root.performance.memory.jsHeapSizeLimit / 1048576) + "M";
            }
          } catch (_) {}
          var hasAc = (root.tizen && root.tizen.application && typeof root.tizen.application.launchAppControl === "function") ? 1 : 0;
          var hasMp = (root.tizen && root.tizen.messageport) ? 1 : 0;
          var hasAv = (root.webapis && root.webapis.avplay) ? 1 : 0;
          var Mse = root.MediaSource || root.WebKitMediaSource;
          var hasMse = Mse ? 1 : 0;
          var hasHevcMse = 0;
          try { if (Mse && typeof Mse.isTypeSupported === "function" && Mse.isTypeSupported('video/mp4; codecs="hvc1.1.6.L120.90"')) hasHevcMse = 1; } catch (_) {}
          var hasWsock = (typeof root.WebSocket === "function") ? 1 : 0;
          var resStr = (root.screen ? (root.screen.width + "x" + root.screen.height) : "?");
          // Micro-benchmark CPU ligero (~5-15ms)
          var ct0 = Date.now(), acc = 0;
          for (var ci = 0; ci < 20000; ci++) { acc = (acc + ((ci * 31) ^ 0x5a5a)) & 0xffff; }
          var cpuMs = Date.now() - ct0;

          testBlobWorker(function (wkRes) {
            var line = "T2_XRAY pv=" + (pv || "?") + " eng=" + eng + " heap=" + heap +
              " ws=" + wsCap + " ac=" + hasAc + " mp=" + hasMp + " av=" + hasAv +
              " mse=" + hasMse + "/" + hasHevcMse + " wsock=" + hasWsock +
              " wk=" + wkRes + " cpu=" + cpuMs + "ms res=" + resStr + (acc < 0 ? "!" : "");
            reportError("t2_xray", line);
          });
        } catch (_) {}
      }

      var probeSimple = function (url, timeoutMs, measureBytes, cb) {
        var t0 = Date.now();
        try {
          var x = new XMLHttpRequest();
          x.open("GET", url, true);
          x.timeout = timeoutMs || 6000;
          x.onload = function () {
            var ms = Math.max(10, Date.now() - t0);
            if (measureBytes && x.status === 200 && x.responseText) {
              var bytes = x.responseText.length;
              var mbps = ((bytes * 8) / (ms / 1000)) / 1000000;
              return cb(mbps.toFixed(1) + "Mbps(" + ms + "ms/" + Math.round(bytes / 1024) + "KB)");
            }
            cb("HTTP" + x.status + "(" + ms + "ms)");
          };
          x.onerror = function () { cb("ERR(" + (Date.now() - t0) + "ms)"); };
          x.ontimeout = function () { cb("TMO(" + (Date.now() - t0) + "ms)"); };
          x.send();
        } catch (_) { cb("EX"); }
      }

      var runXrayNet = function () {
        try {
          var results = {};
          var pending = 4;
          var fin = function (key, val) {
            results[key] = val;
            pending--;
            if (pending <= 0) {
              var msg = "T2_NET httpCf=" + results.httpCf + " httpsCf=" + results.httpsCf +
                " httpsGh=" + results.httpsGh + " httpVod=" + results.httpVod;
              reportError("t2_net", msg);
            }
          }
          probeSimple("http://gate.xupereclectic.xyz/health?t2=" + Date.now(), 6000, false, function (v) { fin("httpCf", v); });
          probeSimple("https://gate.xupereclectic.xyz/health?t2=" + Date.now(), 5500, false, function (v) { fin("httpsCf", v); });
          probeSimple("https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen2x/ota/manifest.json?t2=" + Date.now(), 5500, false, function (v) { fin("httpsGh", v); });
          probeSimple("http://deuw.hetvomaug.com/ping_t2?t=" + Date.now(), 5500, false, function (v) { fin("httpVod", v); });
        } catch (_) {}
      }

      // Detector pasivo de congelamientos del control remoto (primeros 3 min)
      var lagTicks = 0, lastTick = Date.now(), maxFreeze = 0, lagReported = false;
      var lagTimer = setInterval(function () {
        var now = Date.now();
        var drift = (now - lastTick) - 2000;
        lastTick = now;
        lagTicks++;
        if (drift > maxFreeze) maxFreeze = drift;
        if (drift >= 900 && !lagReported) {
          lagReported = true;
          reportError("t2_lag", "T2_FREEZE freezeMs=" + Math.round(drift) + " atSec=" + (lagTicks * 2));
        }
        if (lagTicks >= 90) {
          clearInterval(lagTimer);
        }
      }, 2000);

      setTimeout(runXrayBoot, 7000);
      setTimeout(runXrayNet, 14000);
    } catch (_) {}
  })();

  try {
    if (typeof root.addEventListener === "function" && !root.__xeErrTelemetryBound) {
      root.__xeErrTelemetryBound = true;
      root.addEventListener("error", function (ev) {
        if (ev && ev.message) reportError("js_error", String(ev.message));
      });
    }
  } catch (_) {}

  var api = {
    isTizen3Browser: isTizen3Browser,
    detectOsTag: detectOsTag,
    relayBase: relayBase,
    epicLegacyBase: epicLegacyBase,
    isEpicLegacyUrl: isEpicLegacyUrl,
    isUsingFallbackRelay: isUsingFallbackRelay,
    switchToFallbackRelay: switchToFallbackRelay,
    isPortalBlocked: isPortalBlocked,
    markPortalBlocked: markPortalBlocked,
    isImgHostBlocked: isImgHostBlocked,
    markImgHostBlocked: markImgHostBlocked,
    isStreamHostBlocked: isStreamHostBlocked,
    markStreamHostBlocked: markStreamHostBlocked,
    wrapPortalRequest: wrapPortalRequest,
    wrapEpicLegacyRequest: wrapEpicLegacyRequest,
    buildEpicLegacyStreamUrl: buildEpicLegacyStreamUrl,
    refreshEpicLegacyUrl: refreshEpicLegacyUrl,
    refreshT3PlaylatamUrl: refreshEpicLegacyUrl,
    buildSigHeaders: buildSigHeaders,
    buildSigHeadersForUrl: buildSigHeadersForUrl,
    signQueryUrl: signQueryUrl,
    wrapMediaRequest: wrapMediaRequest,
    fetchMedia: fetchMedia,
    wrapSubtitleUrl: wrapSubtitleUrl,
    wrapUrl: wrapSubtitleUrl,
    imageUrl: imageUrl,
    syncClockFromHeaders: syncClockFromHeaders,
    syncClock: syncClock,
    donateSession: donateSession,
    fetchFallbackSession: fetchFallbackSession,
    reportError: reportError
  };

  root.XuperRelay = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})("undefined" !== typeof globalThis ? globalThis : this);
