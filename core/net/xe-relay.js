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
  function clearPortalBlocked() {
    _portalBlocked = false;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem("xuper.portal_blocked_ts");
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

  // =========================================================================
  // Escalera automatica de Ayudantes Tizen 2.x / 3.0:
  // 1) Ayudante Rust nativo (127.0.0.1:2729) via AppControl / launch
  // 2) Ayudante NaCl oficial (127.0.0.1:2731) via <embed type="application/x-nacl"> + reglas OTA
  // 3) Puente HTTP normal (salvavidas silencioso)
  // =========================================================================
  var RUST_T2_BASE = "http://127.0.0.1:2729";
  var NACL_T2_BASE = "http://127.0.0.1:2731";
  var RUST_T2_SERVICE_ID = "XupEclect1.XeT2RustService";
  var getRustT2ServiceId = function () {
    try {
      var app = root.tizen && root.tizen.application && root.tizen.application.getCurrentApplication && root.tizen.application.getCurrentApplication();
      var pkg = app && app.appInfo && app.appInfo.packageId;
      if (pkg) return String(pkg).trim() + ".XeT2RustService";
    } catch (_) {}
    return RUST_T2_SERVICE_ID;
  };
  var _activeHelperBase = "";
  var _rustHelperReady = false;
  var _rustHelperProbed = false;
  var _rustHelperVer = 0;
  var _naclEmbedEl = null;

  var pingHelperBase = function (baseUrl, timeoutMs, cb) {
    var done = false;
    var finish = function (ok, data) {
      if (done) return;
      done = true;
      cb(ok, data || null);
    };
    try {
      var x = new XMLHttpRequest();
      x.open("GET", baseUrl + "/health", true);
      x.timeout = timeoutMs || 700;
      x.onload = function () {
        if (x.status === 200 && x.responseText) {
          try {
            var j = JSON.parse(x.responseText);
            if (j && j.ok) return finish(true, j);
          } catch (_) {}
        }
        finish(false, null);
      };
      x.onerror = function () { finish(false, null); };
      x.ontimeout = function () { finish(false, null); };
      x.send(null);
    } catch (_) {
      finish(false, null);
    }
  };

  var pingRustT2 = function (timeoutMs, cb) {
    pingHelperBase(RUST_T2_BASE, timeoutMs, cb);
  };

  var activateRustT2 = function (info) {
    _activeHelperBase = RUST_T2_BASE;
    _rustHelperReady = true;
    _rustHelperVer = (info && info.ver) ? Number(info.ver) : 19;
    root.__xeRustHelperBase = RUST_T2_BASE;
    try {
      var rss = (info && info.rssKB) ? info.rssKB : "?";
      reportError("t2_rust_ok", "RUST_T2_ALIVE ver=" + _rustHelperVer + " rss=" + rss + "KB");
    } catch (_) {}
  };

  var pushOtaRulesToNacl = function (embedEl) {
    var rulesJson = JSON.stringify({
      doh_ip: "1.1.1.1",
      doh_sni: "cloudflare-dns.com",
      doh_prefix: "/dns-query?type=A&name=",
      rules: [
        { match: "perelman", headers: "Referer: https://epic.tv/\r\n", unwrap: 1, skip: 0 }
      ]
    });
    try {
      if (embedEl && typeof embedEl.postMessage === "function") {
        embedEl.postMessage("rules:" + rulesJson);
      }
    } catch (_) {}
    try {
      var xr = new XMLHttpRequest();
      xr.open("POST", NACL_T2_BASE + "/rules", true);
      xr.timeout = 2000;
      xr.setRequestHeader("Content-Type", "application/json");
      xr.send(rulesJson);
    } catch (_) {}
  };

  var _wgtBuildTag = "WGT-LEGACY";
  var detectWgtBuildTag = function (cb) {
    var done = false;
    var finish = function (tag) {
      if (done) return;
      done = true;
      _wgtBuildTag = tag || "WGT-LEGACY";
      if (cb) cb(_wgtBuildTag);
    };
    try {
      var x = new XMLHttpRequest();
      x.open("GET", "nacl/wgt_build.txt", true);
      x.timeout = 800;
      x.onload = function () {
        var t = (x.responseText || "").replace(/^\s+|\s+$/g, "");
        if (t && t.length >= 4 && t.length <= 32) {
          finish(t);
        } else {
          finish("WGT-LEGACY");
        }
      };
      x.onerror = function () { finish("WGT-LEGACY"); };
      x.ontimeout = function () { finish("WGT-LEGACY"); };
      x.send(null);
    } catch (_) {
      finish("WGT-LEGACY");
    }
  };

  var makeEs5HexSeed = function () {
    var hex = "0123456789abcdef";
    var out = "";
    var i;
    try {
      if (root.crypto && typeof root.crypto.getRandomValues === "function" && typeof root.Uint8Array === "function") {
        var arr = new root.Uint8Array(32);
        root.crypto.getRandomValues(arr);
        for (i = 0; i < arr.length; i++) {
          out += hex[(arr[i] >> 4) & 15] + hex[arr[i] & 15];
        }
        return out;
      }
    } catch (_) {}
    var t = Date.now();
    for (i = 0; i < 64; i++) {
      var n = (Math.floor(Math.random() * 16) ^ ((t >> (i & 15)) & 15)) & 15;
      out += hex[n];
    }
    return out;
  };

  var probeNaclTls = function () {
    var testOne = function (label, targetUrl, cb) {
      var done = false;
      var t0 = Date.now();
      var fin = function (res) {
        if (done) return;
        done = true;
        cb(label + "=" + res + "(" + (Date.now() - t0) + "ms)");
      };
      try {
        var x = new XMLHttpRequest();
        x.open("GET", NACL_T2_BASE + "/fetch?url=" + encodeURIComponent(targetUrl), true);
        x.timeout = 8000;
        x.onload = function () {
          var bodySneak = (x.status >= 400 && x.responseText) ? (":" + String(x.responseText).slice(0, 64)) : "";
          fin("HTTP" + x.status + bodySneak);
        };
        x.onerror = function () { fin("ERR"); };
        x.ontimeout = function () { fin("TMO"); };
        x.send(null);
      } catch (e) {
        fin("EXC:" + String(e && e.message || e).slice(0, 20));
      }
    };
    testOne("cf", "https://eclex-gate-b.eclecticempire02.workers.dev/health", function (r1) {
      testOne("gh", "https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen2x/ota/manifest.json", function (r2) {
        pingHelperBase(NACL_T2_BASE, 900, function (okH, hInfo) {
          var hSum = "";
          if (okH && hInfo) {
            hSum = " h=[v=" + (hInfo.variant || "?") + ",cr=" + (hInfo.crypto || 0) +
              ",t13=" + (hInfo.tls13Ok || 0) + ",t12=" + (hInfo.tls12Ok || 0) +
              ",pk=" + (hInfo.peak || 0) + ",cb=" + (hInfo.cacheBytes || 0) +
              (hInfo.lastErr ? (",le=" + hInfo.lastErr) : "") + "]";
          }
          reportError("t2_nacl_tls", "NACL_TLS wgt=" + _wgtBuildTag + " " + r1 + " " + r2 + hSum);
        });
      });
    });
  };

  var _portalStats = { hOk: 0, hErr: 0, cfOk: 0, cfErr: 0, dOk: 0, dErr: 0, firstOkSent: false, firstFbSent: false, lastFb: "" };
  function recordPortalStat(mode, ok, ep, host, ms, errMsg) {
    try {
      if (mode === "helper") {
        if (ok) {
          _portalStats.hOk++;
          if (!_portalStats.firstOkSent) {
            _portalStats.firstOkSent = true;
            reportError("t2_portal_ok", "SLIM_PORTAL_OK wgt=" + _wgtBuildTag + " ep=" + ep + " host=" + host + " ms=" + ms);
          }
        } else {
          _portalStats.hErr++;
          _portalStats.lastFb = String(ep || "?") + ":" + String(errMsg || "err").slice(0, 48);
          if (!_portalStats.firstFbSent) {
            _portalStats.firstFbSent = true;
            reportError("t2_portal_fb", "SLIM_PORTAL_FB wgt=" + _wgtBuildTag + " ep=" + ep + " host=" + host + " err=" + String(errMsg || "err").slice(0, 80) + " ms=" + ms);
          }
        }
      } else if (mode === "cf") {
        if (ok) _portalStats.cfOk++;
        else _portalStats.cfErr++;
      } else {
        if (ok) _portalStats.dOk++;
        else _portalStats.dErr++;
      }
    } catch (_) {}
  }

  var reportNaclRuntimeStats = function (tag) {
    if (!_rustHelperReady || !_activeHelperBase) return;
    pingHelperBase(NACL_T2_BASE, 1200, function (okH, hInfo) {
      if (!okH || !hInfo) return;
      var msg = "NACL_STATS[" + tag + "] wgt=" + _wgtBuildTag +
        " req=" + (hInfo.reqTotal || 0) +
        " t13=" + (hInfo.tls13Ok || 0) +
        " t12=" + (hInfo.tls12Ok || 0) +
        " err=" + (hInfo.errTotal || 0) +
        " pk=" + (hInfo.peak || 0) +
        " portal=[h=" + _portalStats.hOk + "/" + _portalStats.hErr +
        ",cf=" + _portalStats.cfOk + "/" + _portalStats.cfErr +
        ",d=" + _portalStats.dOk + "/" + _portalStats.dErr + "]" +
        " img=[" + _imgRescueOk + "/" + _imgRescueFail + "]" +
        (hInfo.lastErr ? (" le=" + hInfo.lastErr) : "") +
        (_portalStats.lastFb ? (" fb=" + _portalStats.lastFb) : "");
      reportError("t2_nacl_stats", msg);
    });
  };

  var _imgRescueBound = false;
  var _imgRescueActive = 0;
  var _imgRescueQueue = [];
  var _imgRescueOk = 0;
  var _imgRescueFail = 0;
  var _deadImgHosts = Object.create(null);
  var pumpImgRescue = function () {
    while (_imgRescueActive < 2 && _imgRescueQueue.length > 0) {
      var job = _imgRescueQueue.shift();
      if (!job || !job.el || !job.url) continue;
      var h0 = extractHost(job.url);
      if (h0 && _deadImgHosts[h0] >= 4) continue;
      _imgRescueActive++;
      (function (el, rawUrl, hostKey) {
        var done = false;
        var release = function (failed, isTimeout) {
          if (done) return;
          done = true;
          if (failed) {
            _imgRescueFail++;
            if (hostKey && !isTimeout) _deadImgHosts[hostKey] = (_deadImgHosts[hostKey] || 0) + 1;
          } else {
            _imgRescueOk++;
            try {
              el.style.display = "";
              if (el.parentNode && el.parentNode.classList) el.parentNode.classList.remove("is-empty");
            } catch (_) {}
          }
          _imgRescueActive = Math.max(0, _imgRescueActive - 1);
          setTimeout(pumpImgRescue, 30);
        };
        var tm = setTimeout(function () { release(true, true); }, 8000);
        var onLoad = function () { clearTimeout(tm); release(false, false); };
        var onErr = function () { clearTimeout(tm); release(true, false); };
        try {
          el.addEventListener("load", onLoad, false);
          el.addEventListener("error", onErr, false);
          el.src = _activeHelperBase + "/img?url=" + encodeURIComponent(rawUrl);
        } catch (_) {
          onErr();
        }
      })(job.el, job.url, h0);
    }
  };
  var buildLocalImgUrl = function (rawUrl) {
    var u = String(rawUrl || "").trim();
    if (!u || !_rustHelperReady || !_activeHelperBase) return u;
    if (!/^https:\/\//i.test(u) || isLocalOrRelay(u)) return u;
    if (_rustHelperVer < 7) return u; /* En v6 dejar que la cola de 2 carriles de JS rescate sin saturar pk=6 */
    var hk = extractHost(u);
    if (hk && _deadImgHosts[hk] >= 4) return u;
    return _activeHelperBase + "/img?url=" + encodeURIComponent(u);
  };
  var openSlimLiveStream = function (targetUrl, headers) {
    var u = String(targetUrl || "").trim();
    if (!u || !_rustHelperReady || !_activeHelperBase || !/^https?:\/\//i.test(u)) {
      return Promise.reject(new Error("slim_unavailable"));
    }
    var host = extractHost(u);
    var hdrLines = "";
    if (headers && typeof headers === "object") {
      for (var k in headers) {
        if (!Object.prototype.hasOwnProperty.call(headers, k) || headers[k] == null) continue;
        var lk = String(k).toLowerCase();
        if (lk === "host" || lk === "user-agent" || lk === "connection" || lk === "content-length") continue;
        var v = String(headers[k]).replace(/[\r\n]+/g, " ").trim();
        if (v) hdrLines += k + ": " + v + "\r\n";
      }
    }
    var streamUrl = _activeHelperBase + "/stream-proxy?url=" + encodeURIComponent(u) + (_rustHelperVer >= 7 ? "&prefetch=1" : "");
    if (!host || !hdrLines) {
      return Promise.resolve(streamUrl);
    }
    return new Promise(function (resolve, reject) {
      try {
        var xhr = new XMLHttpRequest();
        xhr.open("POST", _activeHelperBase + "/rules", true);
        xhr.timeout = 3000;
        xhr.setRequestHeader("Content-Type", "application/json");
        xhr.onload = function () {
          if (xhr.status >= 200 && xhr.status < 300) resolve(streamUrl);
          else reject(new Error("slim_rules_http_" + xhr.status));
        };
        xhr.onerror = function () { reject(new Error("slim_rules_net")); };
        xhr.ontimeout = function () { reject(new Error("slim_rules_tmo")); };
        xhr.send(JSON.stringify({ rules: [{ match: host, headers: hdrLines }] }));
      } catch (e) {
        reject(e);
      }
    });
  };
  var rescueOneImgEl = function (el) {
    try {
      if (!_rustHelperReady || !_activeHelperBase || !el) return;
      if (String(el.tagName || "").toUpperCase() !== "IMG") return;
      if (el.__xeHelperRescued) return;
      var src = String(el.getAttribute("src") || el.src || "").trim();
      if (!/^https?:\/\//i.test(src) || isLocalOrRelay(src)) return;
      var hk = extractHost(src);
      if (hk && _deadImgHosts[hk] >= 4) return;
      el.__xeHelperRescued = 1;
      if (_imgRescueQueue.length < 60) {
        _imgRescueQueue.push({ el: el, url: src });
        pumpImgRescue();
      }
    } catch (_) {}
  };
  var rescueBrokenImagesNow = function () {
    try {
      if (!_rustHelperReady || !_activeHelperBase || !root.document || typeof root.document.querySelectorAll !== "function") return;
      var imgs = root.document.querySelectorAll("img");
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        if (im && im.complete && im.naturalWidth === 0) {
          rescueOneImgEl(im);
        }
      }
    } catch (_) {}
  };
  var bindSmartImgRescue = function () {
    if (_imgRescueBound || isNode || !root.document || typeof root.document.addEventListener !== "function") return;
    _imgRescueBound = true;
    root.document.addEventListener("error", function (ev) {
      rescueOneImgEl(ev && ev.target);
    }, true);
    /* Rescatar logos/portadas que ya fallaron durante el primer segundo antes de que Slim encendiera */
    setTimeout(rescueBrokenImagesNow, 600);
    setTimeout(rescueBrokenImagesNow, 3000);
  };

  var activateNaclT2 = function (info, embedEl) {
    _activeHelperBase = NACL_T2_BASE;
    _rustHelperReady = true;
    _rustHelperVer = (info && info.ver) ? Number(info.ver) : 2;
    root.__xeRustHelperBase = NACL_T2_BASE;
    clearPortalBlocked();
    pushOtaRulesToNacl(embedEl);
    bindSmartImgRescue();
    try {
      var rv = (info && info.rulesVer) ? info.rulesVer : 1;
      var vr = (info && info.variant) ? info.variant : "v3";
      reportError("t2_nacl_ok", "NACL_T2_ALIVE wgt=" + _wgtBuildTag + " var=" + vr + " ver=" + _rustHelperVer + " cr=" + ((info && info.crypto) || 0) + " rulesVer=" + rv);
    } catch (_) {}
    setTimeout(probeNaclTls, 18000);
    setTimeout(function () { reportNaclRuntimeStats("45s"); }, 45000);
    setTimeout(function () { reportNaclRuntimeStats("3m"); }, 180000);
  };

  var mountNaclEmbed = function (nmfSrc, tag, onResult) {
    var done = false;
    var seedSent = false;
    var naclState = { msg: "none", err: "none", exit: "none" };
    var box = null;
    var emb = null;
    var sendSeedOnce = function () {
      if (seedSent || !emb || typeof emb.postMessage !== "function") return;
      seedSent = true;
      try { emb.postMessage("seed:" + makeEs5HexSeed()); } catch (_) {}
    };
    var finish = function (ok, info) {
      if (done) return;
      done = true;
      onResult(ok, info || null, naclState, emb);
    };
    try {
      box = root.document.createElement("div");
      box.style.position = "fixed";
      box.style.left = "-10px";
      box.style.top = "-10px";
      box.style.width = "1px";
      box.style.height = "1px";
      box.style.opacity = "0";
      emb = root.document.createElement("embed");
      emb.setAttribute("id", "xe-nacl-helper-" + tag);
      emb.setAttribute("type", "application/x-nacl");
      emb.setAttribute("src", nmfSrc);
      emb.setAttribute("width", "0");
      emb.setAttribute("height", "0");
      box.addEventListener("load", function () {
        sendSeedOnce();
      }, true);
      box.addEventListener("message", function (ev) {
        sendSeedOnce();
        if (ev && ev.data) {
          var s = String(ev.data).slice(0, 140);
          naclState.msg = (naclState.msg === "none") ? s : (naclState.msg + " | " + s).slice(0, 320);
        }
      }, true);
      box.addEventListener("crash", function () {
        naclState.exit = String(emb.exitStatus);
        naclState.err = "crash:" + String(emb.exitStatus) + ":" + String(emb.lastError || "").slice(0, 60);
      }, true);
      box.addEventListener("error", function () {
        naclState.exit = String(emb.exitStatus);
        naclState.err = "err:" + String(emb.lastError || "load_err").slice(0, 80);
      }, true);
      box.appendChild(emb);
      root.document.body.appendChild(box);
    } catch (eN) {
      naclState.err = "exc:" + String(eN && eN.message || eN).slice(0, 60);
      finish(false, null);
      return;
    }

    var pollNacl = function (attempt) {
      if (done) return;
      pingHelperBase(NACL_T2_BASE, 900, function (ok, info) {
        if (ok) {
          finish(true, info);
          return;
        }
        if (naclState.err !== "none" && attempt >= 2) {
          finish(false, null);
          return;
        }
        if (attempt < 5) {
          setTimeout(function () { pollNacl(attempt + 1); }, 900);
        } else {
          finish(false, null);
        }
      });
    };
    setTimeout(function () { pollNacl(1); }, 950);
  };

  var startNaclT2Helper = function () {
    if (_rustHelperReady || isNode) return;
    var hasNacl = false;
    try {
      var mt = root.navigator && root.navigator.mimeTypes;
      if (mt && mt["application/x-nacl"]) hasNacl = true;
    } catch (_) {}
    if (!hasNacl || !root.document || !root.document.body) return;

    detectWgtBuildTag(function () {
      mountNaclEmbed("nacl/xe_nacl_helper.nmf", "loc", function (okLoc, infoLoc, stLoc, embLoc) {
        if (okLoc) {
          _naclEmbedEl = embLoc;
          activateNaclT2(infoLoc, embLoc);
          try { reportError("t2_nacl_src", "NACL_SRC=local wgt=" + _wgtBuildTag + " msg=" + stLoc.msg); } catch (_) {}
          return;
        }
        reportError(
          "t2_nacl_diag",
          "NACL_T2_OFF wgt=" + _wgtBuildTag + " exit=" + stLoc.exit + " loc=[" + stLoc.err + "|m=" + stLoc.msg + "]"
        );
      });
    });
  };

  var ensureRustT2Helper = function () {
    if (_rustHelperProbed || isNode) return;
    _rustHelperProbed = true;
    if (!isTizen3Browser()) return;
    var svcId = getRustT2ServiceId();
    var pkgPrefix = svcId.split(".")[0] || "XupEclect1";
    var diag = { svc: svcId, reg: "?", ac: "none", ln: "none" };
    try {
      if (root.tizen && root.tizen.application && typeof root.tizen.application.getAppsInfo === "function") {
        root.tizen.application.getAppsInfo(function (apps) {
          var found = [];
          try {
            for (var i = 0; i < (apps ? apps.length : 0); i++) {
              var aid = apps[i] && apps[i].id ? String(apps[i].id) : "";
              if (aid && aid.indexOf(pkgPrefix) === 0) found.push(aid);
            }
          } catch (_) {}
          diag.reg = found.length ? found.join(",") : "0";
        }, function (ge) {
          diag.reg = "err:" + String(ge && ge.message || ge).slice(0, 24);
        });
      }
    } catch (_) {}

    var tryDirectLaunch = function () {
      try {
        if (root.tizen && root.tizen.application && typeof root.tizen.application.launch === "function") {
          root.tizen.application.launch(svcId, function () {
            diag.ln = "OK";
          }, function (le) {
            diag.ln = "ERR:" + String(le && le.name || "") + ":" + String(le && le.message || le).slice(0, 40);
          });
        }
      } catch (e2) {
        diag.ln = "EXC:" + String(e2 && e2.message || e2).slice(0, 40);
      }
    };

    pingRustT2(700, function (ok, info) {
      if (ok) {
        activateRustT2(info);
        return;
      }
      var launched = false;
      try {
        if (root.tizen && root.tizen.application && typeof root.tizen.application.launchAppControl === "function" && typeof root.tizen.ApplicationControl === "function") {
          var appCtrl = new root.tizen.ApplicationControl("http://tizen.org/appcontrol/operation/service", null, null, null, null);
          root.tizen.application.launchAppControl(
            appCtrl,
            svcId,
            function () { diag.ac = "OK"; },
            function (ae) {
              diag.ac = "ERR:" + String(ae && ae.name || "") + ":" + String(ae && ae.message || ae).slice(0, 40);
              tryDirectLaunch();
            }
          );
          launched = true;
        } else {
          diag.ac = "NOAPI";
          tryDirectLaunch();
        }
      } catch (e1) {
        diag.ac = "EXC:" + String(e1 && e1.message || e1).slice(0, 40);
        tryDirectLaunch();
      }
      if (!launched && diag.ln === "none") {
        startNaclT2Helper();
        setTimeout(function () {
          reportError("t2_rust_diag", "RUST_T2_OFF svc=" + diag.svc + " reg=" + diag.reg + " ac=" + diag.ac + " ln=" + diag.ln);
        }, 3000);
        return;
      }
      setTimeout(function () {
        pingRustT2(800, function (ok2, info2) {
          if (ok2) { activateRustT2(info2); return; }
          setTimeout(function () {
            pingRustT2(900, function (ok3, info3) {
              if (ok3) { activateRustT2(info3); return; }
              setTimeout(function () {
                pingRustT2(900, function (ok4, info4) {
                  if (ok4) { activateRustT2(info4); return; }
                  reportError("t2_rust_diag", "RUST_T2_OFF svc=" + diag.svc + " reg=" + diag.reg + " ac=" + diag.ac + " ln=" + diag.ln);
                  startNaclT2Helper();
                });
              }, 1100);
            });
          }, 900);
        });
      }, 700);
    });
  };

  try {
    if (!isNode && typeof root.setTimeout === "function") {
      root.setTimeout(ensureRustT2Helper, 150);
    }
    if (!isNode && typeof root.addEventListener === "function") {
      root.addEventListener("beforeunload", function () {
        if (!_rustHelperReady || _activeHelperBase !== RUST_T2_BASE) return;
        try {
          var xs = new XMLHttpRequest();
          xs.open("GET", RUST_T2_BASE + "/shutdown", false);
          xs.send(null);
        } catch (_) {}
      });
    }
  } catch (_) {}

  function buildEpicLegacyStreamUrl(rawUrl, device) {
    var s = String(rawUrl || "").trim();
    if (!s) return s;
    /* Mantener Epic+ por epic-legacy (tiene pulsera/firma completa; no desviar playlatam sin pulsera) */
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
    if (_activeHelperBase && s.indexOf(_activeHelperBase) === 0) return s;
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

  function isLocalHelperReady() {
    return !!(_rustHelperReady && _activeHelperBase);
  }

  function wrapLocalHelperRequest(targetUrl, opts) {
    if (!_rustHelperReady || !_activeHelperBase || !targetUrl) return null;
    opts = opts || {};
    var hdrLines = "";
    var hObj = opts.headers || {};
    for (var hk in hObj) {
      if (Object.prototype.hasOwnProperty.call(hObj, hk) && hObj[hk] !== undefined && hObj[hk] !== null) {
        hdrLines += hk + ": " + String(hObj[hk]) + "\r\n";
      }
    }
    var payload = {
      url: String(targetUrl),
      method: String(opts.method || "GET").toUpperCase(),
      headers: hdrLines,
      body: (opts.body !== undefined && opts.body !== null) ? String(opts.body) : ""
    };
    return {
      url: _activeHelperBase + "/fetch",
      options: {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      },
      viaHelper: true
    };
  }

  function wrapMediaRequest(req, kind, device) {
    if (!req || !req.url || kind !== "sub") return req;
    if (_rustHelperReady && _activeHelperBase && /^https?:\/\//i.test(req.url) && !isLocalOrRelay(req.url)) {
      return {
        url: _activeHelperBase + "/fetch?url=" + encodeURIComponent(req.url),
        headers: {},
        relayed: false,
        viaHelper: true
      };
    }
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
    if (_rustHelperReady && _activeHelperBase && rawUrl && /^https?:\/\//i.test(rawUrl) && !isLocalOrRelay(rawUrl)) {
      return _activeHelperBase + "/fetch?url=" + encodeURIComponent(rawUrl);
    }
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
    /* No saturar los 6 carriles del ayudante Slim con 20+ portadas a la vez (causaba HTTP 503 al catalogo) */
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
  var _diagReportCount = 0;
  var _errReportSeen = Object.create(null);
  function reportError(kind, detail, extra) {
    try {
      var kRaw = String(kind || "error");
      var isBootDiag = (kRaw.indexOf("t2_") === 0 || kRaw === "exp_boot");
      if (isBootDiag) {
        if (_diagReportCount >= 150) return;
      } else {
        if (_errReportCount >= 150) return;
      }
      var k = kRaw.slice(0, 40);
      var d = String(detail || "").replace(/(userToken|snToken|token|secret)\s*[=:]\s*\S+/ig, "$1=[x]").slice(0, 360);
      if (!d) return;
      if (/user aborted a request|AbortError/i.test(d)) return;
      var chKey = String((extra && extra.ch) || (root.__xeActiveLiveCh && root.__xeActiveLiveCh.name) || "").slice(0, 32);
      var dNorm = d.replace(/^TV en vivo:\s*/i, "");
      var key = k + "|" + chKey + "|" + dNorm.slice(0, 64);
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
      var isPlayEv = /^(t2_av_|t2_live_|t2_vod_|stream_error|vod_error|vod_diag|portal_fail)/i.test(k);
      var dedupeMs = isPlayEv ? 3000 : (isBootDiag ? 10000 : 60000);
      if (_errReportSeen[key] && (now - _errReportSeen[key]) < dedupeMs) return;
      _errReportSeen[key] = now;
      if (isBootDiag) _diagReportCount++;
      else _errReportCount++;
      var base = "http://eclex-gate-b.eclecticempire02.workers.dev";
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

      var runXrayJsCaps = function () {
        try {
          var tf = function (src) {
            try { return (new Function(src))() ? 1 : 0; } catch (_) { return 0; }
          };
          var xhrAb = 0;
          try {
            var xt = new XMLHttpRequest();
            xt.open("GET", "http://127.0.0.1/", true);
            xt.responseType = "arraybuffer";
            xhrAb = (xt.responseType === "arraybuffer") ? 1 : 0;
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
          var msg = "T2_JS" +
            " prom=" + (typeof root.Promise === "function" ? 1 : 0) +
            " fetch=" + (typeof root.fetch === "function" ? 1 : 0) +
            " u8=" + (typeof root.Uint8Array === "function" ? 1 : 0) +
            " ab=" + (typeof root.ArrayBuffer === "function" ? 1 : 0) +
            " blob=" + (typeof root.Blob === "function" ? 1 : 0) +
            " ls=" + (root.localStorage ? 1 : 0) +
            " idb=" + (root.indexedDB ? 1 : 0) +
            " xhrAb=" + xhrAb +
            " tdec=" + (typeof root.TextDecoder === "function" ? 1 : 0) +
            " oAss=" + (typeof Object.assign === "function" ? 1 : 0) +
            " cSub=" + (root.crypto && root.crypto.subtle ? 1 : 0) +
            " pNow=" + (root.performance && typeof root.performance.now === "function" ? 1 : 0) +
            " raf=" + (typeof root.requestAnimationFrame === "function" ? 1 : 0) +
            " wasm=" + (typeof root.WebAssembly === "object" ? 1 : 0) +
            " nacl=" + nacl +
            " pnacl=" + pnacl +
            " plg=" + plg +
            " let=" + tf('"use strict"; let a=1; return a===1;') +
            " arrow=" + tf("return (function(){return 1;})()===1 && eval('(()=>1)()')===1;") +
            " tpl=" + tf("return eval('`ok`')==='ok';");
          reportError("t2_js_caps", msg);
        } catch (_) {}
      };

      var runXrayVideoHw = function () {
        try {
          var av = root.webapis && root.webapis.avplay;
          var avM = [];
          var checkM = ["open", "prepareAsync", "setStreamingProperty", "setBufferingParam", "setTimeoutForBuffering", "getTotalTrackInfo", "setSelectTrack", "setDisplayMethod", "setSilentSubtitle", "seekTo"];
          for (var mi = 0; mi < checkM.length; mi++) {
            try { if (av && typeof av[checkM[mi]] === "function") avM.push(checkM[mi].slice(0, 6)); } catch (_) {}
          }
          var hdr = "?", ud = "?", avVer = "?";
          try { if (root.webapis && root.webapis.avinfo && typeof root.webapis.avinfo.isHdrTvSupport === "function") hdr = root.webapis.avinfo.isHdrTvSupport() ? "1" : "0"; } catch (_) {}
          try { if (root.webapis && root.webapis.avinfo && typeof root.webapis.avinfo.getVersion === "function") avVer = String(root.webapis.avinfo.getVersion() || ""); } catch (_) {}
          try { if (root.webapis && root.webapis.productinfo && typeof root.webapis.productinfo.isUdPanelSupported === "function") ud = root.webapis.productinfo.isUdPanelSupported() ? "1" : "0"; } catch (_) {}
          var cpt = function (mime) {
            try {
              var v = root.document && root.document.createElement ? root.document.createElement("video") : null;
              if (!v || typeof v.canPlayType !== "function") return "-";
              var r = String(v.canPlayType(mime) || "");
              return r === "probably" ? "P" : (r === "maybe" ? "M" : "0");
            } catch (_) { return "E"; }
          };
          var msg = "T2_VID avN=" + avM.length + "(" + avM.join(",") + ")" +
            " hdr=" + hdr + " 4k=" + ud + " avInfo=" + avVer +
            " h264=" + cpt('video/mp4; codecs="avc1.42E01E"') +
            " hevc=" + cpt('video/mp4; codecs="hvc1.1.6.L93.90"') +
            " hls=" + cpt("application/vnd.apple.mpegurl") +
            " ts=" + cpt("video/mp2t") +
            " ac3=" + cpt('audio/mp4; codecs="ac-3"') +
            " eac3=" + cpt('audio/mp4; codecs="ec-3"') +
            " aac=" + cpt('audio/mp4; codecs="mp4a.40.2"');
          reportError("t2_video_hw", msg);
        } catch (_) {}
      };

      var runXraySysHw = function () {
        try {
          var parts = [];
          var fw = "?";
          try { if (root.webapis && root.webapis.productinfo && typeof root.webapis.productinfo.getFirmware === "function") fw = String(root.webapis.productinfo.getFirmware() || "").slice(0, 24); } catch (_) {}
          var netT = "?";
          try { if (root.webapis && root.webapis.network && typeof root.webapis.network.getActiveConnectionType === "function") netT = String(root.webapis.network.getActiveConnectionType()); } catch (_) {}
          var appsInfo = (root.tizen && root.tizen.application && typeof root.tizen.application.getAppsInfo === "function") ? 1 : 0;
          var fsApi = (root.tizen && root.tizen.filesystem && typeof root.tizen.filesystem.resolve === "function") ? 1 : 0;
          parts.push("fw=" + fw + " net=" + netT + " appsInfo=" + appsInfo + " fs=" + fsApi);

          var pending = 3;
          var flushed = false;
          var doneOne = function (tag) {
            if (tag) parts.push(tag);
            pending--;
            if (pending <= 0 && !flushed) {
              flushed = true;
              reportError("t2_sys_hw", "T2_SYS " + parts.join(" "));
            }
          };
          setTimeout(function () {
            if (!flushed) {
              flushed = true;
              reportError("t2_sys_hw", "T2_SYS " + parts.join(" ") + " tmo=1");
            }
          }, 7000);

          // 1. MEMORY (Tizen 2.3+ getAvailableMemory / getTotalMemory son sincronas: guardar al instante)
          try {
            var si = root.tizen && root.tizen.systeminfo;
            var aMb = "?", tMb = "?";
            try {
              if (si && typeof si.getAvailableMemory === "function") {
                var avB = si.getAvailableMemory();
                if (typeof avB === "number" && avB > 0) aMb = Math.round(avB / 1048576);
              }
            } catch (_) {}
            try {
              if (si && typeof si.getTotalMemory === "function") {
                var totB = si.getTotalMemory();
                if (typeof totB === "number" && totB > 0) tMb = Math.round(totB / 1048576);
              }
            } catch (_) {}
            var memIdx = parts.length;
            parts.push("mem=" + aMb + "/" + tMb + "MB");
            if (si && typeof si.getPropertyValue === "function") {
              si.getPropertyValue("MEMORY", function (m) {
                var st = (m && m.status) ? String(m.status) : "";
                if (aMb === "?" && m && typeof m.availableCapacity === "number") aMb = Math.round(m.availableCapacity / 1048576);
                if (tMb === "?" && m && typeof m.totalCapacity === "number") tMb = Math.round(m.totalCapacity / 1048576);
                parts[memIdx] = "mem=" + aMb + "/" + tMb + "MB" + (st ? ("(" + st + ")") : "");
                doneOne("");
              }, function () {
                doneOne("");
              });
            } else {
              doneOne("");
            }
          } catch (_) { doneOne("mem=ex"); }

          // 2. STORAGE
          try {
            if (root.tizen && root.tizen.systeminfo && typeof root.tizen.systeminfo.getPropertyValue === "function") {
              root.tizen.systeminfo.getPropertyValue("STORAGE", function (s) {
                var u0 = (s && s.units && s.units[0]) ? s.units[0] : null;
                var a = (u0 && typeof u0.availableCapacity === "number") ? Math.round(u0.availableCapacity / 1048576) : "?";
                var t = (u0 && typeof u0.capacity === "number") ? Math.round(u0.capacity / 1048576) : "?";
                doneOne("disk=" + a + "/" + t + "MB");
              }, function () { doneOne("disk=err"); });
            } else { doneOne("disk=noapi"); }
          } catch (_) { doneOne("disk=ex"); }

          // 3. wgt-private writable check
          try {
            if (fsApi) {
              root.tizen.filesystem.resolve("wgt-private", function (dir) {
                doneOne("priv=" + (dir && !dir.readOnly ? "rw" : "ro"));
              }, function () { doneOne("priv=err"); }, "rw");
            } else { doneOne("priv=noapi"); }
          } catch (_) { doneOne("priv=ex"); }
        } catch (_) {}
      };

      setTimeout(runXrayBoot, 7000);
      setTimeout(runXrayJsCaps, 10000);
      setTimeout(runXrayVideoHw, 13000);
      setTimeout(runXrayNet, 16000);
      setTimeout(runXraySysHw, 19000);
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

  /* Modo Laboratorio Automatico (solo exp-tizen2x): auto-actualiza por OTA sin control remoto */
  (function startLabAutoOta() {
    if (isNode || root.__xeLabAutoOtaStarted) return;
    root.__xeLabAutoOtaStarted = true;
    var lastKeyTs = 0;
    var pendingRev = 0;
    var reloading = false;
    var IDLE_MS = 120000;
    var POLL_MS = 90000;

    try {
      if (root.document && typeof root.document.addEventListener === "function") {
        root.document.addEventListener("keydown", function () { lastKeyTs = Date.now(); }, true);
      }
    } catch (_) {}

    /* Mantener pantalla despierta en modo laboratorio */
    try {
      if (root.webapis && root.webapis.appcommon && typeof root.webapis.appcommon.setScreenSaver === "function") {
        root.webapis.appcommon.setScreenSaver(root.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF);
      }
    } catch (_) {}

    var getCurrentRev = function () {
      try {
        var bs = root.localStorage && JSON.parse(root.localStorage.getItem("xuper.ota.boot_state") || "{}");
        if (bs && bs.rev) return Number(bs.rev) || 0;
      } catch (_) {}
      return 0;
    };

    var triggerSafeReload = function (curRev, nextRev) {
      if (reloading) return;
      reloading = true;
      try {
        reportError("t2_auto_ota", "AUTO_OTA_RELOAD wgt=" + _wgtBuildTag + " cur=" + curRev + " next=" + nextRev);
      } catch (_) {}
      /* Soltar limpiamente el modulo NaCl para liberar puerto 2731 antes de recargar */
      try {
        if (_naclEmbedEl && _naclEmbedEl.parentNode && _naclEmbedEl.parentNode.parentNode) {
          _naclEmbedEl.parentNode.parentNode.removeChild(_naclEmbedEl.parentNode);
        }
      } catch (_) {}
      setTimeout(function () {
        try { root.location.reload(); } catch (_) {}
      }, 600);
    };

    var tryApplyPending = function () {
      if (reloading || !pendingRev) return;
      var cur = getCurrentRev();
      if (pendingRev <= cur) { pendingRev = 0; return; }
      if (lastKeyTs > 0 && (Date.now() - lastKeyTs) < IDLE_MS) return;
      triggerSafeReload(cur, pendingRev);
    };

    var checkManifestOnce = function () {
      if (reloading) return;
      var cur = getCurrentRev();
      var urls = [
        "http://eclex-legacy-gate.eclecticempire03.workers.dev/ota-exp/tizen2x/manifest.json?t=" + Date.now(),
        "http://xuper-diag.eclecticempire03.workers.dev/ota-exp/tizen2x/manifest.json?t=" + Date.now()
      ];
      var tryIdx = function (idx) {
        if (idx >= urls.length || reloading) return;
        try {
          var x = new XMLHttpRequest();
          x.open("GET", urls[idx], true);
          x.timeout = 4500;
          x.onload = function () {
            if (x.status >= 200 && x.status < 300 && x.responseText) {
              try {
                var m = JSON.parse(x.responseText);
                var nextRev = Number(m && m.rev || 0);
                if (nextRev > cur) {
                  pendingRev = nextRev;
                  tryApplyPending();
                  return;
                }
              } catch (_) {}
            }
            tryIdx(idx + 1);
          };
          x.onerror = function () { tryIdx(idx + 1); };
          x.ontimeout = function () { tryIdx(idx + 1); };
          x.send(null);
        } catch (_) {
          tryIdx(idx + 1);
        }
      };
      tryIdx(0);
    };

    setInterval(checkManifestOnce, POLL_MS);
    setInterval(tryApplyPending, 30000);
  })();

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
    isLocalHelperReady: isLocalHelperReady,
    wrapLocalHelperRequest: wrapLocalHelperRequest,
    buildLocalImgUrl: buildLocalImgUrl,
    openSlimLiveStream: openSlimLiveStream,
    recordPortalStat: recordPortalStat,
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
