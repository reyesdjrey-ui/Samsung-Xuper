// Cloudflare Worker: Xuper Portal Gate v2 + Telegram QR Auth & Cloud Backup (Tizen 2.x - 10.0)
// Variables / Secrets requeridos:
//   ORACLE_ORIGIN = http://origin.xupereclectic.xyz:8080
//   ORIGIN_KEY    = secreto de /opt/xuper/.origin_key (Secret)
//   SIGN_SALT     = clave HMAC-MD5 nueva exclusiva de gate.xupereclectic.xyz (Secret)
//   SESSION_POOL  = KV Namespace para /session/donate, /session/fallback y sesiones de Telegram
//   TG_TOKEN      = token de @eclextv_bot (Secret)

const MAX_CLOCK_SKEW_MS = 15 * 60 * 1000;
const PRIMARY_GATE_ORIGIN = "https://gate.xupereclectic.xyz";
const TG_BOT_USERNAME = "eclextv_bot";
const TG_CHANNEL_INVITE = "https://t.me/+HVBGfaj-DDxiYWQx";
const DEFAULT_TG_CHANNEL_ID = "-1004405828697";
const TG_ADMIN_CHAT_ID = "1037104234";
const MAX_TVS_PER_USER = 5;
const QR_TTL_SEC = 300;
const QR_POLL_INTERVAL_SEC = 3;
// Modo transición: exige QR en la nueva app y valida tokens presentes, sin cortar TVs con versiones anteriores sin token
const STRICT_TG_GATE = false;

const AUTH_PATHS = new Set([
  "/api/portalCore/v8/active",
  "/api/portalCore/v8/login",
]);

const CACHEABLE_PORTAL_TTL = {
  "/api/portalCore/v3/getShelveData": 86400,
  "/api/portalCore/v3/getColumnContents": 86400,
  "/api/portalCore/getNextColumns": 86400,
  "/api/portalCore/v3/getRecommends": 86400,
  "/api/portalCore/getRecommendColumnContents": 86400,
  "/api/portalCore/v4/getItemData": 86400,
  "/api/portalCore/v3/filterGenre": 86400,
  "/api/portalCore/v3/filterByContent": 86400,
  "/api/portalCore/v6/getLiveData": 21600,
};

const ALLOWED_PORTAL_HOSTS = new Set([
  "ftmrmy.jdfey0cd.com", "fuxok.nguvmqhpk.com", "eajmnp.hcgv1dt8.com",
  "mptec.dhkrxuzcy.com", "hinumz.a878kkoyc.com", "krdwvd.swcaw7qx.com",
  "osuhk.m3x8o50te.com", "oogoy.f30c96w8.com",
  "neqpsx.6dqtl974.com", "lvmcmb.6dqtl974.com", "dqbvvb.wg5h6vjz.com",
]);

const ALLOWED_PORTAL_PATHS = new Set([
  "/api/portalCore/v3/snToken",
  "/api/portalCore/v8/active",
  "/api/portalCore/v8/login",
  "/api/portalCore/v9/getAuthInfo",
  "/api/portalCore/device/updateOrInsert",
  "/api/portalCore/v3/getShelveData",
  "/api/portalCore/v3/getColumnContents",
  "/api/portalCore/getNextColumns",
  "/api/portalCore/v3/getRecommends",
  "/api/portalCore/getRecommendColumnContents",
  "/api/portalCore/v4/getItemData",
  "/api/portalCore/searchResourceOrPerson",
  "/api/portalCore/v3/searchByName",
  "/api/portalCore/v3/searchByContent",
  "/api/portalCore/v3/filterGenre",
  "/api/portalCore/v3/filterByContent",
  "/api/portalCore/v6/getLiveData",
  "/api/portalCore/v10/startPlayVOD",
  "/api/portalCore/v4/startPlayLive",
  "/api/portalCore/v6/startPlayBTV",
  "/api/portalCore/v15/getSlbInfo",
  "/api/portalCore/v14/getSlbInfo",
]);

// Rate limit y estado efímero en memoria por isolate (ahorra escrituras KV)
const authBuckets = new Map();
const qrMemStore = new Map();
const userMemCache = new Map();
let cachedChannelId = null;
let cachedChannelCheckedAt = 0;

function checkAuthRateLimit(key, maxHits, windowMs) {
  if (!key) return true;
  const now = Date.now();
  if (authBuckets.size > 4000) {
    for (const [k, v] of authBuckets.entries()) {
      if (now > v.resetAt) authBuckets.delete(k);
    }
  }
  const cur = authBuckets.get(key);
  if (!cur || now > cur.resetAt) {
    authBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= maxHits) return false;
  cur.count += 1;
  return true;
}

function md5(str) {
  function rotateLeft(lValue, iShiftBits) {
    return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
  }
  function addUnsigned(lX, lY) {
    var lX8 = lX & 0x80000000;
    var lY8 = lY & 0x80000000;
    var lX4 = lX & 0x40000000;
    var lY4 = lY & 0x40000000;
    var lResult = (lX & 0x3fffffff) + (lY & 0x3fffffff);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) {
      if (lResult & 0x40000000) return lResult ^ 0xc0000000 ^ lX8 ^ lY8;
      return lResult ^ 0x40000000 ^ lX8 ^ lY8;
    }
    return lResult ^ lX8 ^ lY8;
  }
  function F(x, y, z) { return (x & y) | (~x & z); }
  function G(x, y, z) { return (x & z) | (y & ~z); }
  function H(x, y, z) { return x ^ y ^ z; }
  function I(x, y, z) { return y ^ (x | ~z); }
  function FF(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(F(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
  function GG(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(G(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
  function HH(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(H(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
  function II(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(I(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
  function convertToWordArray(s) {
    var lMessageLength = s.length;
    var lNumberOfWordsTemp1 = lMessageLength + 8;
    var lNumberOfWordsTemp2 = (lNumberOfWordsTemp1 - (lNumberOfWordsTemp1 % 64)) / 64;
    var lNumberOfWords = (lNumberOfWordsTemp2 + 1) * 16;
    var lWordArray = Array(lNumberOfWords - 1);
    var lByteCount = 0;
    while (lByteCount < lMessageLength) {
      var lWordCount = (lByteCount - (lByteCount % 4)) / 4;
      var lBytePosition = (lByteCount % 4) * 8;
      lWordArray[lWordCount] = lWordArray[lWordCount] | (s.charCodeAt(lByteCount) << lBytePosition);
      lByteCount++;
    }
    var wc = (lByteCount - (lByteCount % 4)) / 4;
    var bp = (lByteCount % 4) * 8;
    lWordArray[wc] = lWordArray[wc] | (0x80 << bp);
    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
    return lWordArray;
  }
  function wordToHex(lValue) {
    var out = "";
    for (var i = 0; i <= 3; i++) {
      var b = (lValue >>> (i * 8)) & 255;
      var t = "0" + b.toString(16);
      out += t.substr(t.length - 2, 2);
    }
    return out;
  }
  var bytes = new TextEncoder().encode(str);
  var utf8Str = "";
  for (var i = 0; i < bytes.length; i++) utf8Str += String.fromCharCode(bytes[i]);
  var x = convertToWordArray(utf8Str);
  var a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;
  var S11 = 7, S12 = 12, S13 = 17, S14 = 22, S21 = 5, S22 = 9, S23 = 14, S24 = 20;
  var S31 = 4, S32 = 11, S33 = 16, S34 = 23, S41 = 6, S42 = 10, S43 = 15, S44 = 21;
  for (var k = 0; k < x.length; k += 16) {
    var AA = a, BB = b, CC = c, DD = d;
    a = FF(a, b, c, d, x[k + 0], S11, 0xd76aa478); d = FF(d, a, b, c, x[k + 1], S12, 0xe8c7b756); c = FF(c, d, a, b, x[k + 2], S13, 0x242070db); b = FF(b, c, d, a, x[k + 3], S14, 0xc1bdceee);
    a = FF(a, b, c, d, x[k + 4], S11, 0xf57c0faf); d = FF(d, a, b, c, x[k + 5], S12, 0x4787c62a); c = FF(c, d, a, b, x[k + 6], S13, 0xa8304613); b = FF(b, c, d, a, x[k + 7], S14, 0xfd469501);
    a = FF(a, b, c, d, x[k + 8], S11, 0x698098d8); d = FF(d, a, b, c, x[k + 9], S12, 0x8b44f7af); c = FF(c, d, a, b, x[k + 10], S13, 0xffff5bb1); b = FF(b, c, d, a, x[k + 11], S14, 0x895cd7be);
    a = FF(a, b, c, d, x[k + 12], S11, 0x6b901122); d = FF(d, a, b, c, x[k + 13], S12, 0xfd987193); c = FF(c, d, a, b, x[k + 14], S13, 0xa679438e); b = FF(b, c, d, a, x[k + 15], S14, 0x49b40821);
    a = GG(a, b, c, d, x[k + 1], S21, 0xf61e2562); d = GG(d, a, b, c, x[k + 6], S22, 0xc040b340); c = GG(c, d, a, b, x[k + 11], S23, 0x265e5a51); b = GG(b, c, d, a, x[k + 0], S24, 0xe9b6c7aa);
    a = GG(a, b, c, d, x[k + 5], S21, 0xd62f105d); d = GG(d, a, b, c, x[k + 10], S22, 0x02441453); c = GG(c, d, a, b, x[k + 15], S23, 0xd8a1e681); b = GG(b, c, d, a, x[k + 4], S24, 0xe7d3fbc8);
    a = GG(a, b, c, d, x[k + 9], S21, 0x21e1cde6); d = GG(d, a, b, c, x[k + 14], S22, 0xc33707d6); c = GG(c, d, a, b, x[k + 3], S23, 0xf4d50d87); b = GG(b, c, d, a, x[k + 8], S24, 0x455a14ed);
    a = GG(a, b, c, d, x[k + 13], S21, 0xa9e3e905); d = GG(d, a, b, c, x[k + 2], S22, 0xfcefa3f8); c = GG(c, d, a, b, x[k + 7], S23, 0x676f02d9); b = GG(b, c, d, a, x[k + 12], S24, 0x8d2a4c8a);
    a = HH(a, b, c, d, x[k + 5], S31, 0xfffa3942); d = HH(d, a, b, c, x[k + 8], S32, 0x8771f681); c = HH(c, d, a, b, x[k + 11], S33, 0x6d9d6122); b = HH(b, c, d, a, x[k + 14], S34, 0xfde5380c);
    a = HH(a, b, c, d, x[k + 1], S31, 0xa4beea44); d = HH(d, a, b, c, x[k + 4], S32, 0x4bdecfa9); c = HH(c, d, a, b, x[k + 7], S33, 0xf6bb4b60); b = HH(b, c, d, a, x[k + 10], S34, 0xbebfbc70);
    a = HH(a, b, c, d, x[k + 13], S31, 0x289b7ec6); d = HH(d, a, b, c, x[k + 0], S32, 0xeaa127fa); c = HH(c, d, a, b, x[k + 3], S33, 0xd4ef3085); b = HH(b, c, d, a, x[k + 6], S34, 0x04881d05);
    a = HH(a, b, c, d, x[k + 9], S31, 0xd9d4d039); d = HH(d, a, b, c, x[k + 12], S32, 0xe6db99e5); c = HH(c, d, a, b, x[k + 15], S33, 0x1fa27cf8); b = HH(b, c, d, a, x[k + 2], S34, 0xc4ac5665);
    a = II(a, b, c, d, x[k + 0], S41, 0xf4292244); d = II(d, a, b, c, x[k + 7], S42, 0x432aff97); c = II(c, d, a, b, x[k + 14], S43, 0xab9423a7); b = II(b, c, d, a, x[k + 5], S44, 0xfc93a039);
    a = II(a, b, c, d, x[k + 12], S41, 0x655b59c3); d = II(d, a, b, c, x[k + 3], S42, 0x8f0ccc92); c = II(c, d, a, b, x[k + 10], S43, 0xffeff47d); b = II(b, c, d, a, x[k + 1], S44, 0x85845dd1);
    a = II(a, b, c, d, x[k + 8], S41, 0x6fa87e4f); d = II(d, a, b, c, x[k + 15], S42, 0xfe2ce6e0); c = II(c, d, a, b, x[k + 6], S43, 0xa3014314); b = II(b, c, d, a, x[k + 13], S44, 0x4e0811a1);
    a = II(a, b, c, d, x[k + 4], S41, 0xf7537e82); d = II(d, a, b, c, x[k + 11], S42, 0xbd3af235); c = II(c, d, a, b, x[k + 2], S43, 0x2ad7d2bb); b = II(b, c, d, a, x[k + 9], S44, 0xeb86d391);
    a = addUnsigned(a, AA); b = addUnsigned(b, BB); c = addUnsigned(c, CC); d = addUnsigned(d, DD);
  }
  return (wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d)).toLowerCase();
}

function corsHeaders(extra) {
  return Object.assign(
    {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Cache-Control, X-Eclex-Time, X-Eclex-Duid, X-Eclex-Sig, X-Eclex-Os, X-Eclex-Cache, X-Eclex-Tg, X-Target-Host, X-Cookie, apk, apkVer, spkgVer",
      "Access-Control-Expose-Headers": "Content-Type, X-Server-Time, X-Cache, X-Eclex-Tg-Status",
      "X-Server-Time": String(Date.now()),
    },
    extra || {}
  );
}

function jsonResp(obj, status, extraHdrs) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: corsHeaders(Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, extraHdrs || {})),
  });
}

function verifySig(request, url, scopeKey, salt) {
  const ts = request.headers.get("X-Eclex-Time") || url.searchParams.get("t") || "";
  const duid = request.headers.get("X-Eclex-Duid") || url.searchParams.get("d") || "";
  const sig = (request.headers.get("X-Eclex-Sig") || url.searchParams.get("s") || "").toLowerCase();
  if (!ts || !duid || !sig || !salt) return { ok: false, status: 401, duid };
  const reqMs = Number(ts);
  if (!Number.isFinite(reqMs) || Math.abs(Date.now() - reqMs) > MAX_CLOCK_SKEW_MS) {
    return { ok: false, status: 403, duid };
  }
  const expected = md5("eclex:" + ts + ":" + scopeKey + ":" + duid + ":" + salt);
  if (sig !== expected) return { ok: false, status: 403, duid };
  return { ok: true, status: 200, duid };
}

function notifyOraclePing(env, request, duid, osTag) {
  const oracleBase = String((env && env.ORACLE_ORIGIN) || "").replace(/\/+$/, "");
  const originKey = String((env && env.ORIGIN_KEY) || "").trim();
  if (!oracleBase || !originKey || !duid) return Promise.resolve();
  const cIp = String(request.headers.get("CF-Connecting-IP") || "").trim();
  const cCc = String(request.headers.get("CF-IPCountry") || "").trim();
  return fetch(oracleBase + "/ping?d=" + encodeURIComponent(duid) + "&os=" + encodeURIComponent(osTag || "") + "&ip=" + encodeURIComponent(cIp) + "&cc=" + encodeURIComponent(cCc), {
    method: "GET",
    headers: {
      "X-Eclex-Origin-Key": originKey,
      "X-Eclex-Client-Ip": cIp,
      "X-Eclex-Country": cCc,
    },
  }).catch(() => {});
}

// ============================================================================
// TELEGRAM QR LOGIN & SESSION ENGINE (0 KV writes on QR generation / polling)
// ============================================================================

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateShortCode(len) {
  const n = len || 8;
  const arr = new Uint8Array(n);
  crypto.getRandomValues(arr);
  let out = "";
  for (let i = 0; i < n; i++) {
    out += CODE_ALPHABET[arr[i] % CODE_ALPHABET.length];
  }
  return out;
}

function formatCodeDisplay(code) {
  const c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.length === 8 ? c.slice(0, 4) + "-" + c.slice(4) : c;
}

function signQrKey(code, expSec, deviceId, model, salt) {
  const cleanCode = String(code || "").toUpperCase();
  const dev = String(deviceId || "tv").slice(0, 64);
  const mod = String(model || "Smart TV").slice(0, 64);
  const sig = md5("qr1:" + cleanCode + ":" + expSec + ":" + dev + ":" + salt);
  return sig + "." + expSec + "." + encodeURIComponent(dev) + "." + encodeURIComponent(mod);
}

function verifyQrKey(code, keyStr, salt) {
  const parts = String(keyStr || "").split(".");
  if (parts.length < 3) return null;
  const sig = parts[0];
  const expSec = Number(parts[1] || "0");
  const dev = decodeURIComponent(parts[2] || "");
  const mod = decodeURIComponent(parts.slice(3).join(".") || "Smart TV");
  if (!expSec || !dev) return null;
  const cleanCode = String(code || "").toUpperCase();
  const expected = md5("qr1:" + cleanCode + ":" + expSec + ":" + dev + ":" + salt);
  if (sig !== expected) return null;
  return {
    expired: Math.floor(Date.now() / 1000) >= expSec,
    expSec,
    deviceId: dev,
    model: mod,
  };
}

function issueTgToken(tgUserId, issuedSec, salt) {
  const uid = String(tgUserId || "").trim();
  const sec = Number(issuedSec || Math.floor(Date.now() / 1000));
  const sig = md5("tg1:" + uid + ":" + sec + ":" + salt);
  return "tg1." + uid + "." + sec + "." + sig;
}

function parseTgToken(token, salt) {
  const raw = String(token || "").replace(/^Bearer\s+/i, "").trim();
  const parts = raw.split(".");
  if (parts.length !== 4 || parts[0] !== "tg1") return null;
  const uid = parts[1];
  const sec = Number(parts[2] || "0");
  const sig = parts[3];
  if (!uid || !/^\d+$/.test(uid) || !sec) return null;
  const expected = md5("tg1:" + uid + ":" + sec + ":" + salt);
  if (sig !== expected) return null;
  return { tgUserId: uid, issuedSec: sec, raw };
}

async function edgeCacheGetJson(cachePath) {
  const edgeCache = (typeof caches !== "undefined" && caches && caches.default) ? caches.default : null;
  if (!edgeCache) return null;
  try {
    const req = new Request("https://api.xupereclectic.xyz/__tg_cache/" + cachePath, { method: "GET" });
    const res = await edgeCache.match(req);
    if (!res) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function edgeCachePutJson(cachePath, data, ttlSec) {
  const edgeCache = (typeof caches !== "undefined" && caches && caches.default) ? caches.default : null;
  if (!edgeCache) return;
  try {
    const req = new Request("https://api.xupereclectic.xyz/__tg_cache/" + cachePath, { method: "GET" });
    const res = new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=" + (ttlSec || 300) + ", s-maxage=" + (ttlSec || 300),
      },
    });
    await edgeCache.put(req, res);
  } catch (_) {}
}

async function getRequiredChannelId(env) {
  if (env && env.TG_CHANNEL_ID) return String(env.TG_CHANNEL_ID).trim();
  return DEFAULT_TG_CHANNEL_ID;
}

async function checkTgChannelMembership(env, tgUserId) {
  const tgToken = String((env && env.TG_TOKEN) || "").trim();
  if (!tgToken || !tgUserId) return { ok: true, enforced: false };
  if (String(tgUserId) === TG_ADMIN_CHAT_ID) return { ok: true, enforced: true, status: "creator" };
  const channelId = await getRequiredChannelId(env);
  if (!channelId) return { ok: true, enforced: false };
  try {
    const res = await fetch("https://api.telegram.org/bot" + tgToken + "/getChatMember", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: channelId, user_id: Number(tgUserId) }),
    });
    const data = await res.json();
    if (!data || !data.ok || !data.result) {
      // Si el bot perdió permisos en el canal, no bloquear falsamente a todos los usuarios
      return { ok: true, enforced: false };
    }
    const st = String(data.result.status || "");
    const isMember = (st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && data.result.is_member !== false));
    return { ok: isMember, enforced: true, status: st };
  } catch (_) {
    return { ok: true, enforced: false };
  }
}

async function tgApiCall(env, method, payload) {
  const tgToken = String((env && env.TG_TOKEN) || "").trim();
  if (!tgToken) return null;
  try {
    const res = await fetch("https://api.telegram.org/bot" + tgToken + "/" + method, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function loadTgUserRecord(env, tgUserId, forceKv) {
  const uid = String(tgUserId || "").trim();
  if (!uid) return null;
  const now = Date.now();
  if (!forceKv) {
    const mem = userMemCache.get(uid);
    if (mem && (now - mem.cachedAt) < 300000) return mem.record;
    const edge = await edgeCacheGetJson("user_" + uid);
    if (edge && edge.tgUserId) {
      userMemCache.set(uid, { record: edge, cachedAt: now });
      return edge;
    }
  }
  if (!env || !env.SESSION_POOL) return null;
  try {
    const raw = await env.SESSION_POOL.get("tg:user:" + uid);
    if (!raw) return null;
    const rec = JSON.parse(raw);
    userMemCache.set(uid, { record: rec, cachedAt: now });
    await edgeCachePutJson("user_" + uid, rec, 600);
    return rec;
  } catch (_) {
    return null;
  }
}

async function saveTgUserRecord(env, record) {
  if (!record || !record.tgUserId) return;
  const uid = String(record.tgUserId);
  const now = Date.now();
  userMemCache.set(uid, { record, cachedAt: now });
  await edgeCachePutJson("user_" + uid, record, 600);
  if (env && env.SESSION_POOL) {
    try {
      await env.SESSION_POOL.put("tg:user:" + uid, JSON.stringify(record));
      // Actualizar índice ligero de usuarios recientes para el panel en vivo
      const idxRaw = await env.SESSION_POOL.get("tg:recent_users");
      const list = idxRaw ? JSON.parse(idxRaw) : [];
      const filtered = (Array.isArray(list) ? list : []).filter((u) => String(u.id) !== uid);
      filtered.unshift({
        id: uid,
        name: record.name || "",
        username: record.username || "",
        tvCount: Array.isArray(record.devices) ? record.devices.length : 0,
        inChannel: record.inChannel !== false,
        updatedAt: now,
      });
      await env.SESSION_POOL.put("tg:recent_users", JSON.stringify(filtered.slice(0, 60)));
    } catch (_) {}
  }
}

let donorsMemCache = { map: null, cachedAt: 0 };

async function loadDonorsMap(env, forceFresh) {
  const now = Date.now();
  if (!forceFresh && donorsMemCache.map && (now - donorsMemCache.cachedAt) < 30000) {
    return donorsMemCache.map;
  }
  if (!forceFresh) {
    const edge = await edgeCacheGetJson("tg_donors_map");
    if (edge && typeof edge === "object") {
      donorsMemCache = { map: edge, cachedAt: now };
      return edge;
    }
  }
  let map = {};
  if (env && env.SESSION_POOL) {
    try {
      const raw = await env.SESSION_POOL.get("tg:donors");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") map = parsed;
      }
    } catch (_) {}
  }
  donorsMemCache = { map, cachedAt: now };
  await edgeCachePutJson("tg_donors_map", map, 30);
  return map;
}

async function isDonorActive(env, tgUserId, forceFresh) {
  const uid = String(tgUserId || "").trim();
  if (!uid) return false;
  const map = await loadDonorsMap(env, !!forceFresh);
  const entry = map && map[uid];
  return !!(entry && entry.active === true);
}

async function setDonorStatus(env, tgUserId, active, note) {
  const uid = String(tgUserId || "").replace(/[^0-9]/g, "").trim();
  if (!uid) return { ok: false, error: "invalid_tg_id" };
  const map = Object.assign({}, await loadDonorsMap(env, true));
  const rec = await loadTgUserRecord(env, uid, true);
  const now = Date.now();
  if (active) {
    map[uid] = {
      active: true,
      addedAt: (map[uid] && map[uid].addedAt) || now,
      updatedAt: now,
      note: String(note || (map[uid] && map[uid].note) || "").slice(0, 80),
      name: (rec && rec.name) || (map[uid] && map[uid].name) || "",
      username: (rec && rec.username) || (map[uid] && map[uid].username) || "",
    };
  } else {
    delete map[uid];
  }
  donorsMemCache = { map, cachedAt: now };
  if (env && env.SESSION_POOL) {
    try {
      await env.SESSION_POOL.put("tg:donors", JSON.stringify(map));
    } catch (_) {}
  }
  await edgeCachePutJson("tg_donors_map", map, 30);
  if (rec) {
    rec.premium = !!active;
    await saveTgUserRecord(env, rec);
  }
  return {
    ok: true,
    tgUserId: uid,
    active: !!active,
    tvCount: rec && Array.isArray(rec.devices) ? rec.devices.length : 0,
    name: (rec && rec.name) || "",
    username: (rec && rec.username) || "",
  };
}

async function handleTelegramWebhook(request, env, ctx, signSalt) {
  let update;
  try {
    update = await request.json();
  } catch (_) {
    return jsonResp({ ok: true }, 200);
  }
  if (!update) return jsonResp({ ok: true }, 200);

  // 1. Auto-detección del canal cuando el bot es agregado como administrador
  const myChatMember = update.my_chat_member || null;
  const channelPost = update.channel_post || null;
  const detectedChat = (myChatMember && myChatMember.chat) || (channelPost && channelPost.chat) || null;
  if (detectedChat && (detectedChat.type === "channel" || detectedChat.type === "supergroup") && detectedChat.id) {
    const newChatId = String(detectedChat.id);
    const curId = await getRequiredChannelId(env);
    if (curId !== newChatId && env && env.SESSION_POOL) {
      cachedChannelId = newChatId;
      cachedChannelCheckedAt = Date.now();
      await env.SESSION_POOL.put("tg:channel_id", newChatId);
      await tgApiCall(env, "sendMessage", {
        chat_id: TG_ADMIN_CHAT_ID,
        parse_mode: "HTML",
        text: "✅ <b>Canal oficial detectado y vinculado</b>\n\n• Nombre: <b>" + String(detectedChat.title || "Canal") + "</b>\n• ID: <code>" + newChatId + "</code>\n\nA partir de ahora el bot verificará automáticamente que los usuarios estén unidos al canal y cerrará su sesión en la TV si se salen.",
      });
    }
  }

  // 2. Revocación en tiempo real cuando un usuario se sale del canal (evento chat_member)
  if (update.chat_member && update.chat_member.new_chat_member && update.chat_member.new_chat_member.user) {
    const cm = update.chat_member;
    const st = String(cm.new_chat_member.status || "");
    const uid = String(cm.new_chat_member.user.id || "");
    if (uid && uid !== TG_ADMIN_CHAT_ID) {
      const left = (st === "left" || st === "kicked");
      const joined = (st === "member" || st === "administrator" || st === "creator");
      if (left || joined) {
        const rec = await loadTgUserRecord(env, uid, true);
        if (rec) {
          rec.inChannel = !left;
          rec.lastChannelCheckAt = Date.now();
          if (left) {
            rec.revokedBefore = Math.floor(Date.now() / 1000) + 1;
            rec.devices = [];
          }
          await saveTgUserRecord(env, rec);
          if (left) {
            await tgApiCall(env, "sendMessage", {
              chat_id: uid,
              parse_mode: "HTML",
              text: "⚠️ <b>Sesión desactivada en tu Smart TV</b>\n\n" +
                "Saliste del canal oficial <b>ECLEXTV - XUPER ECLECTIC</b>, por lo que se cerró la sesión en tus televisores vinculados.\n\n" +
                "Para volver a usar la app, únete nuevamente al canal con el botón de abajo y escanea el código QR en tu TV.",
              reply_markup: {
                inline_keyboard: [[{ text: "📢 Volver a unirme al Canal Oficial", url: TG_CHANNEL_INVITE }]],
              },
            });
          }
        }
      }
    }
    return jsonResp({ ok: true }, 200);
  }

  // 3. Callback de botones inline (Confirmar TV / Cancelar / Cerrar sesiones)
  if (update.callback_query) {
    const cq = update.callback_query;
    const from = cq.from || {};
    const uid = String(from.id || "");
    const firstName = String(from.first_name || "Usuario").trim();
    const fullName = [from.first_name, from.last_name].filter(Boolean).join(" ").trim() || "Usuario";
    const username = from.username ? String(from.username) : "";
    const data = String(cq.data || "");
    const msg = cq.message || {};
    const chatId = msg.chat && msg.chat.id ? msg.chat.id : uid;

    if (data.startsWith("confirm_tv:")) {
      const code = data.slice("confirm_tv:".length).trim().toUpperCase();
      if (!/^[A-Z0-9]{8}$/.test(code)) {
        await tgApiCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Código inválido o expirado.", show_alert: true });
        return jsonResp({ ok: true }, 200);
      }

      // Verificar membresía del canal si ya está activo
      const membership = await checkTgChannelMembership(env, uid);
      if (membership.enforced && !membership.ok) {
        await tgApiCall(env, "answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "⚠️ Primero debes unirte al Canal Oficial con el botón de abajo y luego tocar de nuevo en Vincular.",
          show_alert: true,
        });
        return jsonResp({ ok: true }, 200);
      }

      const now = Date.now();
      const issuedSec = Math.floor(now / 1000);
      const token = issueTgToken(uid, issuedSec, signSalt);

      let rec = await loadTgUserRecord(env, uid, true);
      if (!rec) {
        rec = {
          tgUserId: uid,
          name: fullName,
          username: username,
          inChannel: true,
          revokedBefore: 0,
          lastChannelCheckAt: now,
          devices: [],
          createdAt: now,
        };
      } else {
        rec.name = fullName;
        rec.username = username;
        rec.inChannel = true;
        rec.lastChannelCheckAt = now;
        if (!Array.isArray(rec.devices)) rec.devices = [];
      }

      // Obtener info previa del QR si estaba en memoria o Edge Cache
      const pendingInfo = qrMemStore.get(code) || (await edgeCacheGetJson("qr_" + code)) || {};
      const devId = String(pendingInfo.deviceId || ("qr_" + code));
      const devModel = String(pendingInfo.model || "Smart TV");

      rec.devices = rec.devices.filter((d) => d && d.deviceId !== devId && d.code !== code);
      rec.devices.unshift({
        deviceId: devId,
        code: code,
        model: devModel,
        linkedAt: now,
        lastSeenAt: now,
      });
      if (rec.devices.length > MAX_TVS_PER_USER) {
        rec.devices = rec.devices.slice(0, MAX_TVS_PER_USER);
      }

      await saveTgUserRecord(env, rec);

      const grant = {
        status: "linked",
        code: code,
        token: token,
        user: {
          id: uid,
          name: firstName,
          fullName: fullName,
          username: username,
        },
        approvedAt: now,
      };
      qrMemStore.set(code, grant);
      await edgeCachePutJson("qr_" + code, grant, QR_TTL_SEC);
      if (env && env.SESSION_POOL) {
        try {
          await env.SESSION_POOL.put("tg:qr:" + code, JSON.stringify(grant), { expirationTtl: QR_TTL_SEC });
        } catch (_) {}
      }

      await tgApiCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "✅ ¡Televisor vinculado!" });
      await tgApiCall(env, "editMessageText", {
        chat_id: chatId,
        message_id: msg.message_id,
        parse_mode: "HTML",
        text: "✅ <b>¡Televisor vinculado con éxito!</b>\n\n" +
          "Tu TV ya está entrando a <b>Xuper Eclectic</b>.\n" +
          "• Código: <code>" + formatCodeDisplay(code) + "</code>\n" +
          "• Cuenta: <b>" + firstName + "</b>" + (username ? " (@" + username + ")" : "") + "\n" +
          "• TVs activas en tu cuenta: <b>" + rec.devices.length + " / " + MAX_TVS_PER_USER + "</b>\n\n" +
          "⚠️ <i>Recuerda permanecer en nuestro canal oficial para mantener activa tu sesión.</i>\n" +
          "💡 Envía /dispositivos cuando quieras ver o desvincular tus televisores.",
        reply_markup: {
          inline_keyboard: [
            [{ text: "📢 Ir al Canal Oficial", url: TG_CHANNEL_INVITE }],
          ],
        },
      });
      return jsonResp({ ok: true }, 200);
    }

    if (data.startsWith("cancel_tv:")) {
      await tgApiCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Solicitud cancelada" });
      await tgApiCall(env, "editMessageText", {
        chat_id: chatId,
        message_id: msg.message_id,
        text: "❌ Vinculación de TV cancelada.",
      });
      return jsonResp({ ok: true }, 200);
    }

    if (data === "logout_all_tvs") {
      const rec = await loadTgUserRecord(env, uid, true);
      if (rec) {
        rec.revokedBefore = Math.floor(Date.now() / 1000) + 1;
        rec.devices = [];
        await saveTgUserRecord(env, rec);
      }
      await tgApiCall(env, "answerCallbackQuery", { callback_query_id: cq.id, text: "Se cerraron todas tus sesiones de TV" });
      await tgApiCall(env, "editMessageText", {
        chat_id: chatId,
        message_id: msg.message_id,
        parse_mode: "HTML",
        text: "🔒 <b>Sesiones cerradas</b>\n\nSe desvincularon todos los televisores de tu cuenta. Escanea el código QR en tu TV cuando quieras volver a entrar.",
      });
      return jsonResp({ ok: true }, 200);
    }

    return jsonResp({ ok: true }, 200);
  }

  // 4. Mensajes de texto (/start tv_XXXX, código manual XXXX-XXXX, /dispositivos, /start diag-...)
  const msg = update.message;
  if (!msg || !msg.text || !msg.from) return jsonResp({ ok: true }, 200);

  const from = msg.from;
  const uid = String(from.id || "");
  const chatId = msg.chat && msg.chat.id ? msg.chat.id : uid;
  const firstName = String(from.first_name || "Usuario").trim();
  const text = String(msg.text || "").trim();

  // Comando de diagnóstico offline (/start diag-...)
  if (/^\/start\s+diag-/i.test(text)) {
    const diagPayload = text.replace(/^\/start\s+/i, "").trim();
    await tgApiCall(env, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: "🛠 <b>Reporte de diagnóstico recibido</b>\n\n" +
        "Código: <code>" + diagPayload + "</code>\n\n" +
        "<b>Soluciones recomendadas si tu TV no carga el QR:</b>\n" +
        "1️⃣ <b>Revisa la fecha y hora de la TV:</b> Si desenchufaste la TV, ve a <i>Configuración › General › Administrador del sistema › Hora › Reloj</i> y pon la fecha actual.\n" +
        "2️⃣ <b>Truco del Hotspot móvil (1 minuto):</b> Activa la <b>Zona Wi-Fi</b> de tu celular, conecta la TV, escanea el QR para iniciar sesión y luego vuelve al Wi-Fi de tu casa (la sesión queda guardada).\n" +
        "3️⃣ <b>Cambia el DNS de la TV a <code>1.1.1.1</code> o <code>8.8.8.8</code></b> en Configuración de red.",
      reply_markup: {
        inline_keyboard: [[{ text: "📢 Canal Oficial de Soporte", url: TG_CHANNEL_INVITE }]],
      },
    });
    if (uid !== TG_ADMIN_CHAT_ID) {
      await tgApiCall(env, "sendMessage", {
        chat_id: TG_ADMIN_CHAT_ID,
        parse_mode: "HTML",
        text: "📡 <b>Reporte QR Offline recibido</b>\n• Usuario: " + firstName + " (<code>" + uid + "</code>)\n• Diag: <code>" + diagPayload + "</code>",
      });
    }
    return jsonResp({ ok: true }, 200);
  }

  // Comando /dispositivos o /cerrar
  if (/^\/(dispositivos|tvs|cerrar)/i.test(text)) {
    const rec = await loadTgUserRecord(env, uid, true);
    const devs = (rec && Array.isArray(rec.devices)) ? rec.devices : [];
    const lines = devs.length
      ? devs.map((d, i) => (i + 1) + ". <b>" + String(d.model || "Smart TV") + "</b> (<code>" + String(d.deviceId || "").slice(0, 14) + "</code>)").join("\n")
      : "<i>No tienes televisores vinculados actualmente.</i>";
    await tgApiCall(env, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: "📺 <b>Tus Televisores Vinculados (" + devs.length + " / " + MAX_TVS_PER_USER + ")</b>\n\n" + lines,
      reply_markup: devs.length
        ? { inline_keyboard: [[{ text: "🔒 Desvincular todos mis televisores", callback_data: "logout_all_tvs" }]] }
        : undefined,
    });
    return jsonResp({ ok: true }, 200);
  }

  // Comandos de Administrador para Donadores Premium (+18 VIP)
  if (uid === TG_ADMIN_CHAT_ID) {
    const addMatch = /^\/(?:premium|donador)\s+(\d{5,20})(?:\s+(.+))?$/i.exec(text);
    if (addMatch) {
      const targetId = addMatch[1];
      const note = (addMatch[2] || "").trim();
      const res = await setDonorStatus(env, targetId, true, note);
      await tgApiCall(env, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: res.ok
          ? "⭐ <b>Premium Donador ACTIVADO</b>\n\n" +
            "• Telegram ID: <code>" + targetId + "</code>\n" +
            (res.name ? "• Usuario: <b>" + res.name + "</b>" + (res.username ? " (@" + res.username + ")" : "") + "\n" : "") +
            "• TVs conectadas: <b>" + res.tvCount + " / " + MAX_TVS_PER_USER + "</b>\n" +
            "• Estado: <b>Permanente</b> (solo en sus TVs vinculadas)" +
            (note ? "\n• Nota: <i>" + note + "</i>" : "")
          : "❌ No se pudo activar el ID <code>" + targetId + "</code>.",
      });
      return jsonResp({ ok: true }, 200);
    }
    const delMatch = /^\/(?:quitarpremium|quitardonador|nopremium)\s+(\d{5,20})$/i.exec(text);
    if (delMatch) {
      const targetId = delMatch[1];
      const res = await setDonorStatus(env, targetId, false, "");
      await tgApiCall(env, "sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: res.ok
          ? "🔒 <b>Premium Donador DESACTIVADO</b>\n\n• Telegram ID: <code>" + targetId + "</code>\nSus televisores perderán el acceso +18 VIP en la próxima verificación."
          : "❌ No se pudo desactivar el ID <code>" + targetId + "</code>.",
      });
      return jsonResp({ ok: true }, 200);
    }
    if (/^\/donadores\b/i.test(text)) {
      const map = await loadDonorsMap(env, true);
      const ids = Object.keys(map || {}).filter((k) => map[k] && map[k].active);
      let bodyText = "⭐ <b>Donadores Premium Activos (" + ids.length + ")</b>\n\n";
      if (!ids.length) {
        bodyText += "<i>Aún no hay donadores registrados.</i>\n\nUsa <code>/premium ID_TELEGRAM</code> para activar uno.";
      } else {
        const lines = [];
        for (let i = 0; i < Math.min(ids.length, 40); i++) {
          const id = ids[i];
          const item = map[id] || {};
          const lbl = item.name ? (" — <b>" + item.name + "</b>" + (item.username ? " (@" + item.username + ")" : "")) : "";
          const nt = item.note ? (" <i>[" + item.note + "]</i>") : "";
          lines.push((i + 1) + ". <code>" + id + "</code>" + lbl + nt);
        }
        bodyText += lines.join("\n") + "\n\n💡 Comandos:\n• <code>/premium ID</code>\n• <code>/quitarpremium ID</code>";
      }
      await tgApiCall(env, "sendMessage", { chat_id: chatId, parse_mode: "HTML", text: bodyText });
      return jsonResp({ ok: true }, 200);
    }
  }

  // Detectar código de TV por /start tv_XXXXXXXX o código escrito manualmente (XXXX-XXXX o XXXXXXXX)
  let tvCode = "";
  const startMatch = /^\/start\s+(?:tv_|login_)?([A-Za-z0-9-]{8,9})$/i.exec(text);
  const manualMatch = /^(?:\/login\s+)?([A-Za-z0-9]{4}-?[A-Za-z0-9]{4})$/i.exec(text);
  if (startMatch) {
    tvCode = startMatch[1].replace(/-/g, "").toUpperCase();
  } else if (manualMatch && !text.startsWith("/")) {
    tvCode = manualMatch[1].replace(/-/g, "").toUpperCase();
  } else if (/^\/login\s+/i.test(text) && manualMatch) {
    tvCode = manualMatch[1].replace(/-/g, "").toUpperCase();
  }

  if (tvCode && /^[A-Z0-9]{8}$/.test(tvCode)) {
    const membership = await checkTgChannelMembership(env, uid);
    const needJoinFirst = membership.enforced && !membership.ok;
    const pendingInfo = qrMemStore.get(tvCode) || (await edgeCacheGetJson("qr_" + tvCode)) || {};
    const tvModel = pendingInfo.model ? " (" + pendingInfo.model + ")" : "";

    const msgText = needJoinFirst
      ? "👋 Hola <b>" + firstName + "</b>.\n\n" +
        "Para activar <b>Xuper Eclectic</b> en tu TV" + tvModel + " con el código <code>" + formatCodeDisplay(tvCode) + "</code>:\n\n" +
        "1️⃣ Toca <b>📢 1. Unirme al Canal Oficial</b>.\n" +
        "2️⃣ Regresa aquí y toca <b>📺 2. Sí, iniciar sesión en mi TV</b>."
      : "📺 <b>Solicitud de inicio de sesión en TV</b>\n\n" +
        "Hola <b>" + firstName + "</b>, ¿confirmas que deseas vincular tu televisor" + tvModel + " con el código <code>" + formatCodeDisplay(tvCode) + "</code>?\n\n" +
        "• Tus favoritos e historial se respaldarán en tu cuenta.\n" +
        "• Puedes vincular hasta <b>" + MAX_TVS_PER_USER + " televisores</b>.";

    const keyboard = needJoinFirst
      ? [
          [{ text: "📢 1. Unirme al Canal Oficial", url: TG_CHANNEL_INVITE }],
          [{ text: "📺 2. Sí, iniciar sesión en mi TV", callback_data: "confirm_tv:" + tvCode }],
          [{ text: "❌ Cancelar", callback_data: "cancel_tv:" + tvCode }],
        ]
      : [
          [{ text: "📺 Sí, iniciar sesión en mi TV", callback_data: "confirm_tv:" + tvCode }],
          [{ text: "📢 Canal Oficial Xuper Eclectic", url: TG_CHANNEL_INVITE }],
          [{ text: "❌ Cancelar", callback_data: "cancel_tv:" + tvCode }],
        ];

    await tgApiCall(env, "sendMessage", {
      chat_id: chatId,
      parse_mode: "HTML",
      text: msgText,
      reply_markup: { inline_keyboard: keyboard },
    });
    return jsonResp({ ok: true }, 200);
  }

  // Mensaje de bienvenida general (/start sin código)
  await tgApiCall(env, "sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: "👋 ¡Hola <b>" + firstName + "</b>! Bienvenido al bot oficial de <b>Xuper Eclectic TV</b>.\n\n" +
      "📺 <b>¿Cómo iniciar sesión en tu Smart TV?</b>\n" +
      "1. Abre la app <b>Xuper Eclectic</b> en tu televisor.\n" +
      "2. Escanea el código QR que aparece en pantalla con la cámara de tu teléfono, o envíame aquí el código de 8 letras/números (ejemplo: <code>ABCD-1234</code>).\n\n" +
      "💡 Comandos disponibles:\n" +
      "/dispositivos — Ver o cerrar sesión en tus TVs vinculadas",
    reply_markup: {
      inline_keyboard: [[{ text: "📢 Unirme al Canal Oficial", url: TG_CHANNEL_INVITE }]],
    },
  });
  return jsonResp({ ok: true }, 200);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders({ "Access-Control-Max-Age": "86400" }) });
    }

    const url = new URL(request.url);
    const signSalt = String((env && env.SIGN_SALT) || "").trim();
    const oracleBase = String((env && env.ORACLE_ORIGIN) || "").replace(/\/+$/, "");
    const originKey = String((env && env.ORIGIN_KEY) || "").trim();
    const osTag = String(request.headers.get("X-Eclex-Os") || url.searchParams.get("os") || "").trim().toLowerCase();

    if (url.pathname === "/" || url.pathname === "/health" || url.pathname === "/time") {
      return jsonResp({ ok: true, service: "eclex-gate", serverTime: Date.now() }, 200);
    }

    // Webhook entrante desde servidores de Telegram (sin header Origin)
    if (url.pathname === "/tv/tg-webhook" && request.method === "POST") {
      return handleTelegramWebhook(request, env, ctx, signSalt);
    }

    const originHdr = String(request.headers.get("Origin") || "").trim().toLowerCase();
    const refererHdr = String(request.headers.get("Referer") || "").trim().toLowerCase();
    for (const hVal of [originHdr, refererHdr]) {
      if (hVal && hVal !== "null" && !hVal.startsWith("file://")) {
        try {
          const oh = new URL(hVal).hostname.toLowerCase();
          if (oh && oh !== "localhost" && oh !== "127.0.0.1" && !oh.endsWith("xupereclectic.xyz")) {
            return jsonResp({ ok: false }, 403);
          }
        } catch (_) {}
      }
    }

    // Si la petición llega al Worker secundario (eclex-gate-b), reenviar rutas /tv/* al primario
    // para que compartan exactamente el mismo KV y estado de QR sin importar bloqueos del ISP
    const isSecondaryWorker = url.hostname.indexOf("eclex-gate-b") !== -1;
    if (isSecondaryWorker && url.pathname.startsWith("/tv/")) {
      try {
        const proxyHdrs = new Headers(request.headers);
        proxyHdrs.set("X-Eclex-Forwarded-By", "eclex-gate-b");
        const upRes = await fetch(PRIMARY_GATE_ORIGIN + url.pathname + url.search, {
          method: request.method,
          headers: proxyHdrs,
          body: (request.method === "POST" || request.method === "PUT") ? await request.arrayBuffer() : undefined,
        });
        const upBody = await upRes.arrayBuffer();
        return new Response(upBody, {
          status: upRes.status,
          headers: corsHeaders({ "Content-Type": upRes.headers.get("Content-Type") || "application/json; charset=utf-8", "Cache-Control": "no-store" }),
        });
      } catch (_) {
        // Si falla el reenvío, continuar localmente
      }
    }

    // ========================================================================
    // ENDPOINTS DE LOGIN QR Y SESIÓN TELEGRAM (/tv/*)
    // ========================================================================

    if (url.pathname === "/tv/login" && request.method === "POST") {
      const clientIp = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
      if (!checkAuthRateLimit("qr_init:" + clientIp, 20, 300000)) {
        return jsonResp({ ok: false, error: "rate_limited" }, 429);
      }
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const deviceId = String(body.deviceId || request.headers.get("X-Eclex-Duid") || "tv_" + generateShortCode(8)).slice(0, 64);
      const model = String(body.model || "Samsung Smart TV").slice(0, 64);
      const version = String(body.version || "3.0.6").slice(0, 24);
      const code = generateShortCode(8);
      const expSec = Math.floor(Date.now() / 1000) + QR_TTL_SEC;
      const key = signQrKey(code, expSec, deviceId, model, signSalt);

      const pendingObj = {
        status: "pending",
        code,
        deviceId,
        model,
        version,
        expSec,
        createdAt: Date.now(),
      };
      qrMemStore.set(code, pendingObj);
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(edgeCachePutJson("qr_" + code, pendingObj, QR_TTL_SEC));
      } else {
        await edgeCachePutJson("qr_" + code, pendingObj, QR_TTL_SEC);
      }

      return jsonResp({
        ok: true,
        code,
        displayCode: formatCodeDisplay(code),
        key,
        botUsername: TG_BOT_USERNAME,
        url: "https://t.me/" + TG_BOT_USERNAME + "?start=tv_" + code,
        channelUrl: TG_CHANNEL_INVITE,
        expiresIn: QR_TTL_SEC,
        interval: QR_POLL_INTERVAL_SEC,
        serverTime: Date.now(),
      }, 200);
    }

    if (url.pathname === "/tv/login/status" && request.method === "POST") {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const code = String(body.code || "").replace(/-/g, "").trim().toUpperCase();
      const key = String(body.key || "").trim();
      const parsedKey = verifyQrKey(code, key, signSalt);
      if (!parsedKey) {
        return jsonResp({ ok: false, status: "expired" }, 200);
      }
      if (parsedKey.expired) {
        return jsonResp({ ok: true, status: "expired" }, 200);
      }

      let entry = qrMemStore.get(code);
      if (!entry || entry.status !== "linked") {
        const edgeEntry = await edgeCacheGetJson("qr_" + code);
        if (edgeEntry && edgeEntry.status === "linked") entry = edgeEntry;
      }
      if ((!entry || entry.status !== "linked") && env && env.SESSION_POOL) {
        try {
          const kvRaw = await env.SESSION_POOL.get("tg:qr:" + code);
          if (kvRaw) {
            const kvEntry = JSON.parse(kvRaw);
            if (kvEntry && kvEntry.status === "linked") {
              entry = kvEntry;
              qrMemStore.set(code, kvEntry);
            }
          }
        } catch (_) {}
      }

      if (entry && entry.status === "linked" && entry.token) {
        // Asegurar que el deviceId real de la TV quede asociado en el registro del usuario
        if (entry.user && entry.user.id && parsedKey.deviceId) {
          const uid = String(entry.user.id);
          const rec = await loadTgUserRecord(env, uid, false);
          if (rec && Array.isArray(rec.devices)) {
            let changed = false;
            for (const d of rec.devices) {
              if (d && (d.code === code || d.deviceId === "qr_" + code)) {
                if (d.deviceId !== parsedKey.deviceId) {
                  d.deviceId = parsedKey.deviceId;
                  d.model = parsedKey.model || d.model;
                  changed = true;
                }
              }
            }
            if (changed && ctx && typeof ctx.waitUntil === "function") {
              ctx.waitUntil(saveTgUserRecord(env, rec));
            }
          }
        }
        const isPrem = (entry.user && entry.user.id) ? await isDonorActive(env, entry.user.id, true) : false;
        const linkedUser = Object.assign({}, entry.user || {}, { premium: !!isPrem });
        return jsonResp({
          ok: true,
          status: "linked",
          token: entry.token,
          user: linkedUser,
          maxTvs: MAX_TVS_PER_USER,
        }, 200);
      }

      return jsonResp({ ok: true, status: "pending" }, 200);
    }

    if (url.pathname === "/tv/session" && request.method === "POST") {
      const tokHdr = request.headers.get("Authorization") || request.headers.get("X-Eclex-Tg") || "";
      const parsed = parseTgToken(tokHdr, signSalt);
      if (!parsed) {
        return jsonResp({ ok: false, error: "invalid_token" }, 401);
      }
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const deviceId = String(body.deviceId || request.headers.get("X-Eclex-Duid") || "").trim().slice(0, 64);
      const model = String(body.model || "Samsung Smart TV").trim().slice(0, 64);
      const forceFresh = !!body.forceFresh;

      let rec = await loadTgUserRecord(env, parsed.tgUserId, forceFresh);
      if (!rec) {
        // Si el registro aún no estaba en KV pero la firma HMAC es auténtica, recrearlo
        rec = {
          tgUserId: parsed.tgUserId,
          name: "Usuario",
          username: "",
          inChannel: true,
          revokedBefore: 0,
          lastChannelCheckAt: 0,
          devices: deviceId ? [{ deviceId, model, linkedAt: Date.now(), lastSeenAt: Date.now() }] : [],
        };
      }

      if (rec.revokedBefore && parsed.issuedSec < Number(rec.revokedBefore)) {
        return jsonResp({ ok: false, error: "session_revoked", reason: "Tu sesión fue cerrada desde Telegram." }, 401);
      }
      if (rec.inChannel === false) {
        return jsonResp({ ok: false, error: "channel_required", reason: "Saliste del canal oficial de Telegram. Únete de nuevo y escanea el QR." }, 401);
      }

      // Verificar límite de 5 TVs por cuenta
      if (deviceId) {
        if (!Array.isArray(rec.devices)) rec.devices = [];
        const existingIdx = rec.devices.findIndex((d) => d && d.deviceId === deviceId);
        if (existingIdx !== -1) {
          rec.devices[existingIdx].lastSeenAt = Date.now();
          if (model) rec.devices[existingIdx].model = model;
        } else if (rec.devices.length < MAX_TVS_PER_USER) {
          rec.devices.unshift({ deviceId, model, linkedAt: Date.now(), lastSeenAt: Date.now() });
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(saveTgUserRecord(env, rec));
        } else {
          // Ya tiene 5 TVs distintas activas y esta fue desplazada
          return jsonResp({
            ok: false,
            error: "max_devices_exceeded",
            reason: "Superaste el límite de " + MAX_TVS_PER_USER + " televisores en tu cuenta de Telegram.",
          }, 401);
        }
      }

      // Re-verificación periódica de membresía del canal cada 12 horas en segundo plano (0 latencia y sin saturar Telegram)
      const now = Date.now();
      if ((now - Number(rec.lastChannelCheckAt || 0)) > 12 * 3600 * 1000) {
        const bgCheck = async () => {
          const m = await checkTgChannelMembership(env, parsed.tgUserId);
          rec.lastChannelCheckAt = Date.now();
          if (m.enforced && !m.ok) {
            rec.inChannel = false;
          } else {
            rec.inChannel = true;
          }
          await saveTgUserRecord(env, rec);
        };
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(bgCheck());
      }

      const deviceLinked = !!(deviceId && Array.isArray(rec.devices) && rec.devices.some((d) => d && d.deviceId === deviceId));
      const isPrem = deviceLinked ? await isDonorActive(env, rec.tgUserId, forceFresh) : false;

      return jsonResp({
        ok: true,
        user: {
          id: rec.tgUserId,
          name: rec.name || "Usuario",
          username: rec.username || "",
          tvCount: Array.isArray(rec.devices) ? rec.devices.length : 1,
          maxTvs: MAX_TVS_PER_USER,
          premium: !!isPrem,
          deviceLinked: deviceLinked,
        },
        channelUrl: TG_CHANNEL_INVITE,
      }, 200);
    }

    if (url.pathname === "/tv/data/get" && request.method === "POST") {
      const tokHdr = request.headers.get("Authorization") || request.headers.get("X-Eclex-Tg") || "";
      const parsed = parseTgToken(tokHdr, signSalt);
      if (!parsed) return jsonResp({ ok: false }, 401);
      if (!env || !env.SESSION_POOL) return jsonResp({ ok: true, data: null }, 200);
      try {
        const cached = await edgeCacheGetJson("userdata_" + parsed.tgUserId);
        if (cached) return jsonResp({ ok: true, data: cached }, 200);
        const raw = await env.SESSION_POOL.get("tg:data:" + parsed.tgUserId);
        const data = raw ? JSON.parse(raw) : null;
        if (data) await edgeCachePutJson("userdata_" + parsed.tgUserId, data, 1800);
        return jsonResp({ ok: true, data }, 200);
      } catch (_) {
        return jsonResp({ ok: true, data: null }, 200);
      }
    }

    if (url.pathname === "/tv/data/save" && request.method === "POST") {
      const tokHdr = request.headers.get("Authorization") || request.headers.get("X-Eclex-Tg") || "";
      const parsed = parseTgToken(tokHdr, signSalt);
      if (!parsed) return jsonResp({ ok: false }, 401);
      if (!checkAuthRateLimit("save:" + parsed.tgUserId, 6, 600000)) {
        return jsonResp({ ok: true, cachedOnly: true }, 200);
      }
      try {
        const body = await request.json();
        const data = body && body.data ? body.data : null;
        if (!data || typeof data !== "object") return jsonResp({ ok: false }, 400);
        const serialized = JSON.stringify(data);
        if (serialized.length > 65536) return jsonResp({ ok: false, error: "payload_too_large" }, 413);
        await edgeCachePutJson("userdata_" + parsed.tgUserId, data, 1800);
        if (env && env.SESSION_POOL) {
          await env.SESSION_POOL.put("tg:data:" + parsed.tgUserId, serialized);
        }
        return jsonResp({ ok: true }, 200);
      } catch (_) {
        return jsonResp({ ok: false }, 400);
      }
    }

    if (url.pathname === "/tv/logout" && request.method === "POST") {
      const tokHdr = request.headers.get("Authorization") || request.headers.get("X-Eclex-Tg") || "";
      const parsed = parseTgToken(tokHdr, signSalt);
      if (!parsed) return jsonResp({ ok: true }, 200);
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const deviceId = String(body.deviceId || request.headers.get("X-Eclex-Duid") || "").trim();
      const rec = await loadTgUserRecord(env, parsed.tgUserId, true);
      if (rec && Array.isArray(rec.devices) && deviceId) {
        rec.devices = rec.devices.filter((d) => d && d.deviceId !== deviceId);
        await saveTgUserRecord(env, rec);
      }
      return jsonResp({ ok: true }, 200);
    }

    // ========================================================================
    // PANEL EN VIVO (/admin/stats y /admin/premium)
    // ========================================================================

    if (url.pathname === "/admin/premium" && request.method === "POST") {
      const providedKey = String(request.headers.get("X-Eclex-Origin-Key") || url.searchParams.get("key") || "").trim();
      if (!originKey || !providedKey || providedKey !== originKey) {
        return jsonResp({ ok: false, error: "forbidden" }, 403);
      }
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const targetId = String(body.tgUserId || body.id || "").replace(/[^0-9]/g, "").trim();
      const active = body.active !== false;
      const note = String(body.note || "").trim();
      if (!targetId) return jsonResp({ ok: false, error: "invalid_tg_id" }, 400);
      const res = await setDonorStatus(env, targetId, active, note);
      return jsonResp(res, res.ok ? 200 : 400);
    }

    if (url.pathname === "/admin/stats" && request.method === "GET") {
      const providedKey = String(request.headers.get("X-Eclex-Origin-Key") || url.searchParams.get("key") || "").trim();
      if (!originKey || !providedKey || providedKey !== originKey) {
        return jsonResp({ ok: false }, 403);
      }
      if (!oracleBase) return jsonResp({ ok: false }, 503);
      try {
        const stRes = await fetch(oracleBase + "/admin/stats", {
          method: "GET",
          headers: { "X-Eclex-Origin-Key": originKey },
        });
        const body = await stRes.text();
        if (url.searchParams.get("ui") === "1") {
          const d = JSON.parse(body);
          const c = (d && d.clients) || {};
          const pc = (d && d.proxyCheap) || {};
          const bw = pc.accountBandwidth || {};
          let tgUsers = [];
          let tgChannelId = "";
          let donorsMap = {};
          if (env && env.SESSION_POOL) {
            try {
              const rawUsers = await env.SESSION_POOL.get("tg:recent_users");
              if (rawUsers) tgUsers = JSON.parse(rawUsers) || [];
              tgChannelId = (await env.SESSION_POOL.get("tg:channel_id")) || "";
              donorsMap = await loadDonorsMap(env, true);
            } catch (_) {}
          }
          const donorIds = Object.keys(donorsMap || {}).filter((k) => donorsMap[k] && donorsMap[k].active);
          const fmtAgo = (sec) => {
            const s = Number(sec || 0);
            if (s < 60) return `hace ${s}s`;
            if (s < 3600) return `hace ${Math.floor(s / 60)}m`;
            if (s < 86400) return `hace ${(s / 3600).toFixed(1)}h`;
            return `hace ${Math.floor(s / 86400)}d`;
          };
          const row = (lbl, w) => {
            const o = (w && w.byOs) || {};
            return `<tr><td><b>${lbl}</b></td><td><b>${(w && w.total) || 0}</b></td><td>${o.tizen4 || 0}</td><td>${o.tizen3 || 0}</td><td>${o.tizen2 || 0}</td><td>${o.legacy_unknown || 0}</td><td>${o.web || 0}</td></tr>`;
          };
          const tgRows = (Array.isArray(tgUsers) && tgUsers.length)
            ? tgUsers.slice(0, 25).map((u, idx) => {
                const uidStr = String(u.id || "");
                const isPrem = !!(donorsMap && donorsMap[uidStr] && donorsMap[uidStr].active);
                const premBtn = isPrem
                  ? `<button class="btn-sm btn-gold" onclick="togglePrem('${uidStr}',false)">⭐ Donador (Quitar)</button>`
                  : `<button class="btn-sm btn-ghost" onclick="togglePrem('${uidStr}',true)">Activar +18</button>`;
                return `<tr><td>${idx + 1}</td><td><code>${uidStr}</code></td><td><b>${u.name || "Usuario"}</b> ${u.username ? `(@${u.username})` : ""}</td><td><b>${u.tvCount || 0} / ${MAX_TVS_PER_USER}</b></td><td>${u.inChannel !== false ? '<span style="color:#3fb950">Activo</span>' : '<span style="color:#f85149">Salió del canal</span>'}</td><td>${premBtn}</td><td>${fmtAgo(Math.floor((Date.now() - Number(u.updatedAt || Date.now())) / 1000))}</td></tr>`;
              }).join("")
            : `<tr><td colspan="7">Los usuarios vinculados con @${TG_BOT_USERNAME} aparecerán aquí al escanear el QR</td></tr>`;
          const donorRows = donorIds.length
            ? donorIds.map((id, idx) => {
                const it = donorsMap[id] || {};
                const added = it.addedAt ? fmtAgo(Math.floor((Date.now() - Number(it.addedAt)) / 1000)) : "-";
                return `<tr><td>${idx + 1}</td><td><code>${id}</code></td><td><b>${it.name || "Donador"}</b> ${it.username ? `(@${it.username})` : ""}</td><td>${it.note || "-"}</td><td>${added}</td><td><button class="btn-sm btn-red" onclick="togglePrem('${id}',false)">Quitar</button></td></tr>`;
              }).join("")
            : `<tr><td colspan="6">Aún no hay donadores Premium activos. Usa la casilla de arriba o envía <code>/premium ID</code> al bot.</td></tr>`;
          const tvRows = (Array.isArray(c.topTvs) ? c.topTvs : []).map((t, idx) =>
            `<tr><td>${idx + 1}</td><td><code>${t.duid || ""}</code></td><td>${t.os || ""}</td><td>${t.ip ? `${t.ip} (${t.country || "-"})` : "<i>sin IP registrada aún</i>"}</td><td><b>${t.hits || 0}</b></td><td>${t.lastOp || "-"} · ${fmtAgo(t.agoSec)}</td></tr>`
          ).join("") || `<tr><td colspan="6">Sin datos aún</td></tr>`;
          const ipRows = (Array.isArray(c.topIps) && c.topIps.length ? c.topIps.map((ip, idx) =>
            `<tr><td>${idx + 1}</td><td><code>${ip.ip || ""}</code></td><td>${ip.country || "-"}</td><td>${ip.tvCount || 1}</td><td><b>${ip.hits || 0}</b></td><td>${fmtAgo(ip.agoSec)}</td></tr>`
          ).join("") : `<tr><td colspan="6">Las IPs empezarán a aparecer aquí conforme las TVs hagan su próxima petición</td></tr>`);
          const safeKey = providedKey.replace(/[^a-zA-Z0-9_-]/g, "");
          const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Xuper Eclectic — Panel en Vivo</title><style>body{background:#0b0f17;color:#e6edf3;font-family:system-ui,sans-serif;padding:28px;max-width:1040px;margin:0 auto}h1{font-size:22px;margin:0 0 18px;color:#58a6ff;display:flex;align-items:center;justify-content:space-between}h2{font-size:16px;margin:26px 0 10px;color:#79c0ff}.btn{background:#238636;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none}.btn-sm{border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer}.btn-gold{background:#b8860b;color:#fff}.btn-ghost{background:#21262d;color:#c9d1d9;border:1px solid #30363d}.btn-red{background:#da3633;color:#fff}.prem-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:#161b22;border:1px solid #30363d;border-radius:10px;padding:14px;margin-bottom:18px}.prem-bar input{background:#0d1117;border:1px solid #30363d;color:#e6edf3;border-radius:6px;padding:8px 12px;font-size:14px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:22px}.card{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:16px}.card .k{font-size:12px;color:#8b949e;text-transform:uppercase}.card .v{font-size:26px;font-weight:700;margin-top:6px;color:#3fb950}.card .v.gold{color:#f0b429}table{width:100%;border-collapse:collapse;background:#161b22;border:1px solid #30363d;border-radius:10px;overflow:hidden;margin-bottom:16px}th,td{padding:10px 14px;text-align:left;border-bottom:1px solid #21262d;font-size:14px}th{background:#21262d;color:#8b949e;font-size:12px;text-transform:uppercase}code{color:#ffa657;font-size:13px}</style></head><body><h1><span>Xuper Eclectic — Usuarios Conectados y Donadores VIP</span><button class="btn" onclick="location.reload()">Actualizar datos</button></h1><div class="cards"><div class="card"><div class="k">Conectados ahora (15 min)</div><div class="v">${(c.active_15m && c.active_15m.total) || 0}</div></div><div class="card"><div class="k">Activos hoy (24 h)</div><div class="v">${(c.active_24h && c.active_24h.total) || 0}</div></div><div class="card"><div class="k">Usuarios Telegram QR</div><div class="v">${Array.isArray(tgUsers) ? tgUsers.length : 0}</div></div><div class="card"><div class="k">Donadores Premium</div><div class="v gold">${donorIds.length}</div></div><div class="card"><div class="k">Proxy-Cheap (${bw.status || "ACTIVE"})</div><div class="v">${bw.usedGb != null ? bw.usedGb : 0} / ${bw.totalGb || 4} GB</div></div></div><h2>⭐ Gestión Manual de Donadores Premium (+18 VIP)</h2><div class="prem-bar"><input id="prem-id" type="text" placeholder="ID de Telegram (ej. 1037104234)" style="width:240px"><input id="prem-note" type="text" placeholder="Nota opcional (ej. Ko-fi / Estrellas)" style="width:240px"><button class="btn" onclick="addPremFromBar(true)">⭐ Activar Premium</button><button class="btn-sm btn-red" style="padding:8px 14px;font-size:13px" onclick="addPremFromBar(false)">Quitar</button><span id="prem-msg" style="font-size:13px;color:#8b949e"></span></div><table><thead><tr><th>#</th><th>Telegram ID</th><th>Usuario</th><th>Nota</th><th>Activado</th><th>Acción</th></tr></thead><tbody>${donorRows}</tbody></table><h2>Usuarios Vinculados con @${TG_BOT_USERNAME} ${tgChannelId ? `(Canal ID: ${tgChannelId})` : "(Canal en espera de admin del bot)"}</h2><table><thead><tr><th>#</th><th>Telegram ID</th><th>Usuario</th><th>TVs Activas</th><th>Estado Canal</th><th>Donador</th><th>Última vinculación</th></tr></thead><tbody>${tgRows}</tbody></table><table><thead><tr><th>Ventana</th><th>Total TVs</th><th>Tizen 4.0+</th><th>Tizen 3.0</th><th>Tizen 2.x</th><th>App Anterior</th><th>Web</th></tr></thead><tbody>${row("Últimos 15 min", c.active_15m)}${row("Últimas 24 horas", c.active_24h)}${row("Últimos 7 días", c.active_7d)}${row("Últimos 30 días", c.active_30d)}</tbody></table><h2>Top 15 TVs que más peticiones consumen</h2><table><thead><tr><th>#</th><th>ID de TV (DUID)</th><th>Sistema</th><th>IP (País)</th><th>Peticiones</th><th>Última actividad</th></tr></thead><tbody>${tvRows}</tbody></table><h2>Top 15 IPs con más peticiones</h2><table><thead><tr><th>#</th><th>Dirección IP</th><th>País</th><th>TVs en esa IP</th><th>Total Peticiones</th><th>Última actividad</th></tr></thead><tbody>${ipRows}</tbody></table><script>const ADMIN_KEY="${safeKey}";async function togglePrem(id,active,note){const msg=document.getElementById("prem-msg");if(msg)msg.textContent="Guardando...";try{const r=await fetch("/admin/premium?key="+encodeURIComponent(ADMIN_KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tgUserId:id,active:active,note:note||""})});const j=await r.json();if(j&&j.ok){if(msg)msg.textContent=active?"✅ Activado":"🔒 Desactivado";setTimeout(()=>location.reload(),450);}else{if(msg)msg.textContent="❌ Error: "+(j&&j.error||"fallo");}}catch(e){if(msg)msg.textContent="❌ Error de red";}}function addPremFromBar(active){const id=(document.getElementById("prem-id").value||"").trim();const note=(document.getElementById("prem-note").value||"").trim();if(!id){alert("Escribe un ID de Telegram");return;}togglePrem(id,active,note);}</script></body></html>`;
          return new Response(html, {
            status: 200,
            headers: corsHeaders({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }),
          });
        }
        return new Response(body, {
          status: stRes.status,
          headers: corsHeaders({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }),
        });
      } catch (_) {
        return jsonResp({ ok: false }, 502);
      }
    }

    if (url.pathname === "/ping" && (request.method === "GET" || request.method === "POST")) {
      const auth = verifySig(request, url, "ping.eclex", signSalt);
      if (!auth.ok) return jsonResp({ ok: false, serverTime: Date.now() }, auth.status);
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(notifyOraclePing(env, request, auth.duid, osTag));
      } else {
        await notifyOraclePing(env, request, auth.duid, osTag);
      }
      return jsonResp({ ok: true, serverTime: Date.now() }, 200);
    }

    if (url.pathname === "/session/fallback" && request.method === "GET") {
      const auth = verifySig(request, url, "session.eclex", signSalt);
      if (!auth.ok) return jsonResp({ ok: false, session: null, serverTime: Date.now() }, auth.status);
      if (!checkAuthRateLimit("fb:" + auth.duid, 20, 300000)) {
        return jsonResp({ ok: false, session: null, error: "rate_limited" }, 429);
      }
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(notifyOraclePing(env, request, auth.duid, osTag));
      }
      if (env && env.SESSION_POOL) {
        try {
          const raw = await env.SESSION_POOL.get("pool_v2");
          const arr = raw ? JSON.parse(raw) : [];
          const now = Date.now();
          const fresh = Array.isArray(arr)
            ? arr.filter((s) => s && s.userId && s.userToken && (now - (s.ts || 0)) < 7 * 3600 * 1000)
            : [];
          if (fresh.length) {
            const pick = fresh[Math.floor(Math.random() * fresh.length)];
            return jsonResp({
              ok: true,
              session: {
                sn: pick.sn || "",
                snToken: pick.snToken || "",
                userId: pick.userId,
                userToken: pick.userToken,
              },
            }, 200);
          }
        } catch (_) {}
      }
      if (oracleBase && originKey) {
        try {
          const oRes = await fetch(oracleBase + "/session/fallback", {
            method: "GET",
            headers: { "X-Eclex-Origin-Key": originKey },
          });
          if (oRes && oRes.ok) {
            const oJson = await oRes.json();
            if (oJson && oJson.ok && oJson.session && oJson.session.userId && oJson.session.userToken) {
              return jsonResp({ ok: true, session: oJson.session }, 200);
            }
          }
        } catch (_) {}
      }
      return jsonResp({ ok: false, session: null }, 200);
    }

    if (url.pathname === "/session/donate" && request.method === "POST") {
      const auth = verifySig(request, url, "session.eclex", signSalt);
      if (!auth.ok) return jsonResp({ ok: false, serverTime: Date.now() }, auth.status);
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(notifyOraclePing(env, request, auth.duid, osTag));
      }
      if (!env || !env.SESSION_POOL) return jsonResp({ ok: true }, 200);
      try {
        const body = await request.json();
        if (!body || !body.userId || !body.userToken) return jsonResp({ ok: false }, 400);
        const raw = await env.SESSION_POOL.get("pool_v2");
        const arr = raw ? JSON.parse(raw) : [];
        const now = Date.now();
        const next = (Array.isArray(arr) ? arr : []).filter(
          (s) => s && s.userId && s.userToken && s.userId !== body.userId && (now - (s.ts || 0)) < 7 * 3600 * 1000
        );
        next.unshift({
          sn: String(body.sn || ""),
          snToken: String(body.snToken || ""),
          userId: String(body.userId),
          userToken: String(body.userToken),
          ts: now,
        });
        await env.SESSION_POOL.put("pool_v2", JSON.stringify(next.slice(0, 25)), { expirationTtl: 8 * 3600 });
        if (oracleBase && originKey) {
          const pushOracle = fetch(oracleBase + "/session/donate", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Eclex-Origin-Key": originKey },
            body: JSON.stringify({
              sn: String(body.sn || ""),
              snToken: String(body.snToken || ""),
              userId: String(body.userId),
              userToken: String(body.userToken),
            }),
          }).catch(() => {});
          if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(pushOracle);
        }
        return jsonResp({ ok: true }, 200);
      } catch (_) {
        return jsonResp({ ok: false }, 400);
      }
    }

    if (request.method === "POST" && url.pathname.startsWith("/api/portalCore/")) {
      const targetHost = String(request.headers.get("X-Target-Host") || "").trim().toLowerCase();
      if (!targetHost || !ALLOWED_PORTAL_HOSTS.has(targetHost) || !ALLOWED_PORTAL_PATHS.has(url.pathname)) {
        return jsonResp({ ok: false }, 403);
      }
      const auth = verifySig(request, url, targetHost, signSalt);
      if (!auth.ok) return jsonResp({ ok: false, serverTime: Date.now() }, auth.status);

      // Validación de token Telegram (X-Eclex-Tg) en modo transición o estricto
      const tgHdr = String(request.headers.get("X-Eclex-Tg") || "").trim();
      if (tgHdr) {
        const parsedTg = parseTgToken(tgHdr, signSalt);
        if (!parsedTg) {
          return jsonResp({ ok: false, error: "tg_auth_required" }, 401, { "X-Eclex-Tg-Status": "revoked" });
        }
      } else if (STRICT_TG_GATE) {
        return jsonResp({ ok: false, error: "tg_auth_required" }, 401, { "X-Eclex-Tg-Status": "missing" });
      }

      const clen = Number(request.headers.get("Content-Length") || "0");
      if (clen > 65536) return jsonResp({ ok: false }, 413);

      const isAuthRoute = AUTH_PATHS.has(url.pathname);
      const isActivationRoute = (url.pathname === "/api/portalCore/v8/active" || url.pathname === "/api/portalCore/v8/login");
      if (isActivationRoute) {
        const clientIp = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
        if (!checkAuthRateLimit("ip:" + clientIp, 25, 300000) || !checkAuthRateLimit("duid:" + auth.duid, 15, 300000)) {
          return jsonResp({ ok: false, error: "rate_limited" }, 429);
        }
      }

      const cacheTtl = !isAuthRoute ? (CACHEABLE_PORTAL_TTL[url.pathname] || 0) : 0;
      const clientCacheKey = cacheTtl > 0 ? String(request.headers.get("X-Eclex-Cache") || "").trim() : "";
      const edgeCache = (typeof caches !== "undefined" && caches && caches.default) ? caches.default : null;
      let cacheReq = null;
      if (edgeCache && cacheTtl > 0 && clientCacheKey && /^[a-zA-Z0-9_:-]{6,80}$/.test(clientCacheKey)) {
        cacheReq = new Request("https://api.xupereclectic.xyz/__edge_cache" + url.pathname + "?k=" + encodeURIComponent(clientCacheKey), { method: "GET" });
        try {
          const cachedRes = await edgeCache.match(cacheReq);
          if (cachedRes) {
            const hitHdrs = new Headers(corsHeaders({
              "Content-Type": cachedRes.headers.get("Content-Type") || "application/json; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Cache": "HIT",
            }));
            return new Response(cachedRes.body, { status: 200, headers: hitHdrs });
          }
        } catch (_) {}
      }

      const bodyBuf = await request.arrayBuffer();
      if (bodyBuf.byteLength > 65536) return jsonResp({ ok: false }, 413);

      const fwdHdrs = new Headers();
      for (const [k, v] of request.headers.entries()) {
        const lk = k.toLowerCase();
        if (lk === "host" || lk === "origin" || lk === "referer" || lk === "connection" || lk === "content-length" || lk === "accept-encoding" || lk === "x-eclex-cache" || lk === "x-eclex-tg" || lk.startsWith("cf-")) {
          continue;
        }
        if (lk === "x-cookie") {
          if (!isAuthRoute) fwdHdrs.set("Cookie", v);
          else fwdHdrs.set("X-Cookie", v);
        } else {
          fwdHdrs.set(k, v);
        }
      }
      fwdHdrs.set("User-Agent", "okhttp/3.12.12");
      fwdHdrs.set("Accept-Encoding", "identity");

      let destUrl;
      if (isAuthRoute) {
        if (!oracleBase) return jsonResp({ ok: false }, 503);
        if (originKey) fwdHdrs.set("X-Eclex-Origin-Key", originKey);
        const cIp = request.headers.get("CF-Connecting-IP") || "";
        const cCc = request.headers.get("CF-IPCountry") || "";
        if (cIp) fwdHdrs.set("X-Eclex-Client-Ip", cIp);
        if (cCc) fwdHdrs.set("X-Eclex-Country", cCc);
        destUrl = oracleBase + url.pathname + url.search;
      } else {
        destUrl = "https://" + targetHost + url.pathname + url.search;
      }

      try {
        const upRes = await fetch(destUrl, { method: "POST", headers: fwdHdrs, body: bodyBuf });
        const respBody = await upRes.arrayBuffer();
        const ct = upRes.headers.get("Content-Type") || "application/json; charset=utf-8";
        if (cacheReq && edgeCache && upRes.status === 200 && respBody.byteLength > 40) {
          try {
            const sample = new TextDecoder().decode(respBody.slice(0, 160));
            const looksValid = !sample.includes("portal1000") && !sample.includes("portal2000") && !sample.includes("aaa1000") && !sample.includes('"returnCode":"1') && !sample.includes('"data":null') && !sample.includes('"ok":false');
            if (looksValid) {
              const toStore = new Response(respBody.slice(0), {
                status: 200,
                headers: {
                  "Content-Type": ct,
                  "Cache-Control": "public, max-age=" + cacheTtl + ", s-maxage=" + cacheTtl,
                },
              });
              if (ctx && typeof ctx.waitUntil === "function") {
                ctx.waitUntil(edgeCache.put(cacheReq, toStore).catch(() => {}));
              }
            }
          } catch (_) {}
        }
        const respHdrs = new Headers(corsHeaders({
          "Content-Type": ct,
          "Cache-Control": "no-store",
          "X-Cache": cacheReq ? "MISS" : "BYPASS",
        }));
        const st = upRes.headers.get("X-Server-Time");
        if (st) respHdrs.set("X-Server-Time", st);
        return new Response(respBody, { status: upRes.status, headers: respHdrs });
      } catch (_) {
        return jsonResp({ ok: false }, 502);
      }
    }

    return jsonResp({ ok: false }, 404);
  },
};
