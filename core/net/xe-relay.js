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
      .replace(/([?&])(t|d|s|tg)=[^&]*/gi, "$1")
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
    var out = cleaned + sep + "t=" + encodeURIComponent(ts) + "&d=" + encodeURIComponent(duid) + "&s=" + encodeURIComponent(sig);
    try {
      var tgTok = (root.XuperTgAuth && typeof root.XuperTgAuth.getToken === "function") ? root.XuperTgAuth.getToken() : "";
      if (tgTok) out += "&tg=" + encodeURIComponent(tgTok);
    } catch (_) {}
    return out;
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
    var s = String(rawUrl || "").trim();
    if (!s || /^http:\/\/127\.0\.0\.1:2729\//i.test(s)) return rawUrl;
    if (/^https?:\/\/epictvparaiphone\.top\b/i.test(s)) {
      s = s.replace(/^https?:\/\/epictvparaiphone\.top/i, "https://playlatam.site");
    }
    try {
      if (isTizen3Browser() && root.XuperLocalProxy && root.XuperLocalProxy.ready && Number(root.XuperLocalProxy.ver || 0) >= 16 && /^https:\/\//i.test(s)) {
        return "http://127.0.0.1:2729/stream-proxy?url=" + encodeURIComponent(s);
      }
    } catch (_) {}
    return s;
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
      if (_errReportCount >= 60) return;
      var k = String(kind || "error").slice(0, 40);
      var isT3Diag = (k.indexOf("t3_") === 0 || k === "net_speed_diag" || k === "sysinfo_diag" || k === "exp_boot" || k === "icdn_t3_diag" || k === "icdn_t3_err" || k === "live_t3_ok" || k === "local_proxy_ok" || k === "local_proxy_err" || k === "t3_av_diag" || k === "auto_net_diag" || k === "fast_cat_diag" || k === "local_proxy_probe");
      var maxLen = isT3Diag ? 400 : 180;
      var d = String(detail || "").replace(/(userToken|snToken|token|secret)\s*[=:]\s*\S+/ig, "$1=[x]").slice(0, maxLen);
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
        if (root.__xeDevDiagTag && d.indexOf(root.__xeDevDiagTag) === -1) d = (d + root.__xeDevDiagTag).slice(0, maxLen);
      } catch (_) {}
      var now = Date.now();
      var dedupeT3 = isT3Diag ? 15000 : 600000;
      if (_errReportSeen[key] && (now - _errReportSeen[key]) < dedupeT3) return;
      _errReportSeen[key] = now;
      _errReportCount++;
      var base = "http://gate.xupereclectic.xyz";
      var doFetch = (typeof root.fetch === "function") ? root.fetch.bind(root) : null;
      if (!base || !doFetch) return;
      var tgSess = (root.XuperTgAuth && typeof root.XuperTgAuth.getSession === "function") ? root.XuperTgAuth.getSession() : null;
      var sigH = buildSigHeaders("telemetry.eclex", null);
      var _wgtVer = String((root.XuperOTA && root.XuperOTA.BASE_VERSION) || root.__XE_APP_VERSION || "").replace(/-universal-exp|-universal|-exp/ig, "");
      var _lpVer = (root.XuperLocalProxy && root.XuperLocalProxy.ready) ? (Number(root.XuperLocalProxy.ver) || 0) : 0;
      var body = {
        channel: "exp",
        kind: k,
        detail: d,
        ch: String((extra && extra.ch) || (root.__xeActiveLiveCh && root.__xeActiveLiveCh.name) || "").slice(0, 64),
        ver: (_wgtVer ? (_wgtVer + "|lp" + _lpVer) : ("lp" + _lpVer)).slice(0, 32),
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
    if (!picked) {
      reportError("icdn_t3_diag", "no_picked_in_slb count=" + list.length);
      return Promise.resolve(null);
    }
    var bases = [];
    function addBase(b) {
      var nb = _normalizeRelayUrl(b);
      if (nb && bases.indexOf(nb) === -1) bases.push(nb);
    }
    addBase("http://gate.xupereclectic.xyz");
    if (cfg && cfg.RELAY_FALLBACK_URL) addBase(cfg.RELAY_FALLBACK_URL);
    addBase("http://eclex-gate-b.eclecticempire02.workers.dev");
    addBase((cfg && cfg.TELEMETRY_URL) || "http://tel.xupereclectic.xyz");
    var doFetch = (typeof root.fetch === "function") ? root.fetch.bind(root) : null;
    if (!bases.length || !doFetch) {
      reportError("icdn_t3_diag", "no_bases_or_fetch");
      return Promise.resolve(null);
    }
    var bodyStr = JSON.stringify(picked);
    var failNotes = [];
    function tryBase(idx) {
      if (idx >= bases.length) {
        reportError("icdn_t3_diag", "all_bases_failed: " + failNotes.join(" | "));
        return Promise.resolve(null);
      }
      var signedUrl = signQueryUrl(bases[idx] + "/icdn/live", "icdn.xupereclectic.xyz", device);
      return doFetch(signedUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyStr
      }).then(function (r) {
        syncClockFromHeaders(r && r.headers);
        if (!r || !r.ok) {
          failNotes.push(bases[idx].replace(/^https?:\/\//, "") + "=HTTP" + (r ? r.status : 0));
          return tryBase(idx + 1);
        }
        return r.json().then(function (j) {
          if (j && j.ok && j.servers && j.servers.length && j.servers[0].origin && j.servers[0].token) {
            var s0 = j.servers[0];
            var listS = [];
            for (var si = 0; si < j.servers.length && listS.length < 6; si++) {
              var it = j.servers[si];
              if (it && it.origin && it.token) {
                listS.push({ origin: it.origin, authBase: it.authBase, token: it.token, expired: it.expired });
              }
            }
            reportError("icdn_t3_diag", "OK edge=" + s0.origin + " n=" + listS.length + " via=" + bases[idx].replace(/^https?:\/\//, ""));
            return { origin: s0.origin, authBase: s0.authBase, token: s0.token, expired: s0.expired, servers: listS, _at: Date.now() };
          }
          failNotes.push(bases[idx].replace(/^https?:\/\//, "") + "=bad_json:" + ((j && j.error) || "empty"));
          return tryBase(idx + 1);
        }, function (je) {
          failNotes.push(bases[idx].replace(/^https?:\/\//, "") + "=json_err:" + String(je && je.message || je).slice(0, 30));
          return tryBase(idx + 1);
        });
      }, function (fe) {
        failNotes.push(bases[idx].replace(/^https?:\/\//, "") + "=fetch_err:" + String(fe && fe.message || fe).slice(0, 30));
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

  var _localProxyReady = false;
  var _localProxyStartPromise = null;
  var LOCAL_PROXY_BASE = "http://127.0.0.1:2729";

  function _pingLocalProxy(timeoutMs) {
    return new Promise(function (resolve) {
      try {
        var x = new XMLHttpRequest();
        x.open("GET", LOCAL_PROXY_BASE + "/health", true);
        x.timeout = timeoutMs || 1200;
        x.onload = function () { resolve(x.status === 200); };
        x.onerror = x.ontimeout = function () { resolve(false); };
        x.send();
      } catch (_) { resolve(false); }
    });
  }

  function ensureLocalProxy() {
    if (_localProxyReady) return Promise.resolve(true);
    if (_localProxyStartPromise) return _localProxyStartPromise;
    _localProxyStartPromise = _pingLocalProxy(800).then(function (ok) {
      if (ok) { _localProxyReady = true; _localProxyStartPromise = null; return true; }
      var svcId = "XupEcExp01.LocalProxyService";
      try {
        var app = root.tizen && root.tizen.application && root.tizen.application.getCurrentApplication && root.tizen.application.getCurrentApplication();
        var pkg = app && app.appInfo && app.appInfo.packageId;
        if (pkg) svcId = String(pkg).trim() + ".LocalProxyService";
      } catch (_) {}
      var launchErr = "";
      try {
        if (root.tizen && root.tizen.application) {
          if (typeof root.tizen.application.launchAppControl === "function" && typeof root.tizen.ApplicationControl === "function") {
            var ac = new root.tizen.ApplicationControl("http://tizen.org/appcontrol/operation/default");
            root.tizen.application.launchAppControl(ac, svcId, function () {}, function (e1) {
              launchErr = "ac:" + String(e1 && e1.message || e1);
              try {
                if (typeof root.tizen.application.launch === "function") {
                  root.tizen.application.launch(svcId, function () {}, function (e2) { launchErr += "|l:" + String(e2 && e2.message || e2); });
                }
              } catch (_) {}
            });
          } else if (typeof root.tizen.application.launch === "function") {
            root.tizen.application.launch(svcId, function () {}, function (e2) { launchErr = "l:" + String(e2 && e2.message || e2); });
          }
        }
      } catch (le) { launchErr = "ex:" + String(le && le.message || le); }
      var delays = [350, 700, 1200, 1800];
      function poll(i) {
        if (i >= delays.length) {
          _localProxyStartPromise = null;
          reportError("local_proxy_err", "no_response svc=" + svcId + (launchErr ? " " + launchErr : ""));
          return Promise.resolve(false);
        }
        return new Promise(function (r) { setTimeout(r, delays[i]); }).then(function () {
          return _pingLocalProxy(900).then(function (alive) {
            if (alive) {
              _localProxyReady = true;
              _localProxyStartPromise = null;
              reportError("local_proxy_ok", "STARTED 127.0.0.1:2729 svc=" + svcId);
              return true;
            }
            return poll(i + 1);
          });
        });
      }
      return poll(0);
    });
    return _localProxyStartPromise;
  }

  // Arrancar el proxy local silenciosamente al cargar en Tizen 3.0
  try {
    if (isTizen3Browser()) setTimeout(function () { ensureLocalProxy(); }, 1200);
  } catch (_) {}

  function openT3Stream(origin, mediaCode, headers, device) {
    var doFetch = (typeof root.fetch === "function") ? root.fetch.bind(root) : null;
    if (!doFetch || !origin || !mediaCode || !headers) return Promise.resolve(null);
    return ensureLocalProxy().then(function (ready) {
      if (!ready) return null;
      var bodyStr = JSON.stringify({
        origin: String(origin),
        mediaCode: String(mediaCode),
        auth: String(headers["Content-Auth"] || ""),
        license: String(headers["Content-License"] || ""),
        ua: String(headers["User-Agent"] || "Ranger/4.13.9-e84208b9")
      });
      return doFetch(LOCAL_PROXY_BASE + "/open", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyStr
      }).then(function (r) {
        if (!r || !r.ok) {
          reportError("local_proxy_err", "open HTTP " + (r ? r.status : 0));
          return null;
        }
        return r.json().then(function (j) {
          if (j && j.ok && j.playlistUrl) return j.playlistUrl;
          return null;
        }, function () { return null; });
      }, function (fe) {
        _localProxyReady = false;
        reportError("local_proxy_err", "open fetch:" + String(fe && fe.message || fe).slice(0, 40));
        return null;
      });
    });
  }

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
    getCachedIcdnLive: getCachedIcdnLive,
    resolveIcdnLive: resolveIcdnLive,
    openT3Stream: openT3Stream,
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

  // Tizen 3.0 Silent X-Ray Scanner (RAM, capacidades, red/TLS, fluidez UI) -> /admin/t3-errors
  (function initTizen3Xray() {
    try {
      if (root.__xeT3XrayStarted || typeof root.setTimeout !== "function") return;
      root.__xeT3XrayStarted = true;
      function _cap(uri) {
        try {
          if (root.tizen && root.tizen.systeminfo && root.tizen.systeminfo.getCapability) {
            return root.tizen.systeminfo.getCapability(uri);
          }
        } catch (_) {}
        return null;
      }
      function _safeStr(fn) {
        try { var v = fn(); return v == null ? "" : String(v); } catch (_) { return ""; }
      }
      function _sendXray(memExtra) {
        var pv = _safeStr(function () { return _cap("http://tizen.org/feature/platform.version"); });
        var webSvc = _cap("http://tizen.org/feature/web.service");
        var mdl = _safeStr(function () { return root.webapis && root.webapis.productinfo && root.webapis.productinfo.getRealModel(); });
        var fw = _safeStr(function () { return root.webapis && root.webapis.productinfo && root.webapis.productinfo.getFirmware(); }).slice(0, 28);
        var netType = _safeStr(function () { return root.webapis && root.webapis.network && root.webapis.network.getActiveConnectionType(); });
        var uaM = (typeof navigator !== "undefined" && navigator.userAgent) ? navigator.userAgent.match(/Chrome\/([0-9.]+)/i) : null;
        var cr = uaM ? uaM[1] : "?";
        var wasm = (typeof WebAssembly === "object") ? 1 : 0;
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
        var heap = "";
        try {
          if (root.performance && root.performance.memory) {
            var u = Math.round(root.performance.memory.usedJSHeapSize / 1048576);
            var l = Math.round(root.performance.memory.jsHeapSizeLimit / 1048576);
            heap = u + "/" + l + "MB";
          }
        } catch (_) {}
        var lp = (root.XuperLocalProxy && root.XuperLocalProxy.ready) ? ("OK_v" + (root.XuperLocalProxy.ver || 0)) : "OFF";
        var msg = "XRAY pv=" + (pv || "?") + " mdl=" + (mdl || "?") + " fw=" + (fw || "?") +
          " cr=" + cr + " webSvc=" + (webSvc === true ? 1 : (webSvc === false ? 0 : "?")) +
          " wasm=" + wasm + " nacl=" + nacl + " pnacl=" + pnacl + " plg=" + plg +
          " net=" + (netType || "?") + " lp=" + lp +
          (heap ? (" heap=" + heap) : "") + (memExtra ? (" " + memExtra) : "");
        reportError("t3_xray", msg);
      }

      root.setTimeout(function () {
        try {
          var sent = false;
          if (root.tizen && root.tizen.systeminfo && root.tizen.systeminfo.getPropertyValue) {
            var tmo = root.setTimeout(function () { if (!sent) { sent = true; _sendXray(""); } }, 2000);
            try {
              root.tizen.systeminfo.getPropertyValue("MEMORY", function (m) {
                if (sent) return;
                sent = true;
                try { root.clearTimeout(tmo); } catch (_) {}
                var extra = "";
                try {
                  if (m && typeof m.availableCapacity === "number") {
                    extra = "memAvail=" + Math.round(m.availableCapacity / 1048576) + "MB";
                  }
                  if (m && typeof m.totalCapacity === "number") {
                    extra += (extra ? "/" : "memTot=") + Math.round(m.totalCapacity / 1048576) + "MB";
                  }
                } catch (_) {}
                _sendXray(extra);
              }, function () {
                if (sent) return;
                sent = true;
                try { root.clearTimeout(tmo); } catch (_) {}
                _sendXray("memApi=err");
              });
            } catch (_) {
              if (!sent) { sent = true; try { root.clearTimeout(tmo); } catch (__) {} _sendXray("memApi=exc"); }
            }
          } else {
            _sendXray("memApi=no");
          }
        } catch (_) {}
      }, 9000);

      // Prueba silenciosa de red, velocidad y soporte HTTPS directo en Tizen 3.0
      root.setTimeout(function () {
        try {
          function _probeUrl(url, timeoutMs, cb) {
            var done = false;
            var t0 = Date.now();
            var xhr = new XMLHttpRequest();
            var timer = root.setTimeout(function () {
              if (done) return;
              done = true;
              try { xhr.abort(); } catch (_) {}
              cb({ ok: false, st: "TMO", ms: Date.now() - t0, bytes: 0 });
            }, timeoutMs);
            xhr.onreadystatechange = function () {
              if (done || xhr.readyState !== 4) return;
              done = true;
              try { root.clearTimeout(timer); } catch (_) {}
              var bytes = (xhr.responseText && xhr.responseText.length) ? xhr.responseText.length : 0;
              cb({ ok: xhr.status >= 200 && xhr.status < 400, st: xhr.status || 0, ms: Date.now() - t0, bytes: bytes });
            };
            try {
              xhr.open("GET", url, true);
              xhr.send(null);
            } catch (_) {
              if (!done) { done = true; try { root.clearTimeout(timer); } catch (__) {} cb({ ok: false, st: "EXC", ms: Date.now() - t0, bytes: 0 }); }
            }
          }
          var base = relayBase() || "http://gate.xupereclectic.xyz";
          var parts = [];
          _probeUrl(base + "/health", 5000, function (r1) {
            parts.push("gate=" + (r1.ok ? ("OK:" + r1.ms + "ms") : ("ERR:" + r1.st + ":" + r1.ms + "ms")));
            _probeUrl("https://gate.xupereclectic.xyz/health", 5000, function (r2) {
              parts.push("tlsCF=" + (r2.ok ? ("OK:" + r2.ms + "ms") : ("ERR:" + r2.st + ":" + r2.ms + "ms")));
              _probeUrl("http://catalog.xupereclectic.xyz/home.json", 6000, function (r3) {
                var mbps = (r3.ok && r3.ms > 0 && r3.bytes > 0) ? ((r3.bytes * 8 / 1000) / r3.ms).toFixed(1) : "0";
                parts.push("cat=" + (r3.ok ? ("OK:" + mbps + "Mbps(" + r3.ms + "ms/" + Math.round(r3.bytes / 1024) + "KB)") : ("ERR:" + r3.st + ":" + r3.ms + "ms")));
                reportError("t3_net", "NET " + parts.join(" | "));
              });
            });
          });
        } catch (_) {}
      }, 15000);

      // Prueba silenciosa del Ayudante Nativo Rust TLS 1.3 (127.0.0.1:2730) si está presente
      root.setTimeout(function () {
        try {
          function _get2730(p, cb) {
            var done = false, t0 = Date.now(), xhr = new XMLHttpRequest();
            var tm = root.setTimeout(function () { if (!done) { done = true; try { xhr.abort(); } catch (_) {} cb(null, "TMO"); } }, 6000);
            xhr.onreadystatechange = function () {
              if (done || xhr.readyState !== 4) return;
              done = true; try { root.clearTimeout(tm); } catch (_) {}
              cb(xhr.status === 200 ? (xhr.responseText || "") : null, xhr.status || 0, Date.now() - t0);
            };
            try { xhr.open("GET", "http://127.0.0.1:2730" + p, true); xhr.send(null); } catch (_) { if (!done) { done = true; cb(null, "EXC", 0); } }
          }
          _get2730("/health", function (hTxt, hSt, hMs) {
            if (!hTxt) {
              // Consultar /health del proxy 2729 para ver si reportó error de spawn
              var xhr2 = new XMLHttpRequest();
              xhr2.onreadystatechange = function () {
                if (xhr2.readyState !== 4) return;
                var info = "";
                try {
                  var j = JSON.parse(xhr2.responseText || "{}");
                  if (j && j.otaHost && j.otaHost.rustSidecar) info = JSON.stringify(j.otaHost.rustSidecar);
                } catch (_) {}
                if (info) reportError("t3_rust_probe", "RUST_OFF st=" + hSt + " " + info);
              };
              try { xhr2.open("GET", "http://127.0.0.1:2729/health", true); xhr2.send(null); } catch (_) {}
              return;
            }
            var rss = "?";
            try { var hj = JSON.parse(hTxt); rss = String(hj.rssKB || "?") + "KB"; } catch (_) {}
            _get2730("/doh?name=gate.xupereclectic.xyz", function (dTxt, dSt, dMs) {
              var ip = "ERR:" + dSt;
              try { var dj = JSON.parse(dTxt || "{}"); if (dj && dj.ip) ip = dj.ip + "(" + dMs + "ms)"; } catch (_) {}
              _get2730("/proxy?url=" + encodeURIComponent("https://gate.xupereclectic.xyz/health"), function (pTxt, pSt, pMs) {
                var tlsOk = (pTxt && pTxt.indexOf("eclex-gate") !== -1) ? ("OK(" + pMs + "ms)") : ("ERR:" + pSt);
                reportError("t3_rust_probe", "RUST_TLS13_ALIVE rss=" + rss + " health=" + hMs + "ms doh=" + ip + " tls13=" + tlsOk);
              });
            });
          });
        } catch (_) {}
      }, 17000);

      // Medidor de fluidez UI (detecta congelamientos del navegador)
      root.setTimeout(function () {
        try {
          var ticks = 0, stalls = 0, maxLag = 0, last = Date.now();
          var iv = root.setInterval(function () {
            var now = Date.now();
            var lag = now - last - 100;
            last = now;
            if (lag > maxLag) maxLag = lag;
            if (lag > 250) stalls++;
            ticks++;
            if (ticks >= 30) {
              try { root.clearInterval(iv); } catch (_) {}
              reportError("t3_lag", "UI_LAG max=" + Math.max(0, maxLag) + "ms stalls=" + stalls + "/30");
            }
          }, 100);
        } catch (_) {}
      }, 11000);
    } catch (_) {}
  })();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})("undefined" !== typeof globalThis ? globalThis : this);
