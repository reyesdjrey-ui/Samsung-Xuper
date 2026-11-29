// Cloudflare Worker dedicado: eclex-epic-legacy
// Exclusivo para Epic+ en Samsung TV Tizen 2.3/2.4 y Tizen 3.0 (HTTP puerto 80 + Edge Cache).
// Separado de eclex-gate (Tizen 4.0+) y eclex-legacy-gate (Login QR / Portal / OTA) para monitoreo independiente.

const STRICT_TG_GATE = false;

function corsHeaders(extra) {
  return Object.assign({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": "Accept,X-Llave,X-Cred,X-Aparato,X-Ap,X-App-Version,X-Epic-UA,X-Eclex-Time,X-Eclex-Duid,X-Eclex-Sig,X-Eclex-Tg,X-Eclex-Origin-Key",
  }, extra || {});
}

function jsonResp(obj, status, extraHdrs) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: corsHeaders(Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, extraHdrs || {})),
  });
}

// MD5 puro en JS (para firma compatible con xe-relay.js)
function md5(str) {
  function rl(l, i) { return (l << i) | (l >>> (32 - i)); }
  function au(l, x) {
    const l8 = (l & 0x80000000), x8 = (x & 0x80000000), l4 = (l & 0x40000000), x4 = (x & 0x40000000);
    const r = (l & 0x3FFFFFFF) + (x & 0x3FFFFFFF);
    if (l4 & x4) return (r ^ 0x80000000 ^ l8 ^ x8);
    if (l4 | x4) return (r & 0x40000000) ? (r ^ 0xC0000000 ^ l8 ^ x8) : (r ^ 0x40000000 ^ l8 ^ x8);
    return (r ^ l8 ^ x8);
  }
  function F(x, y, z) { return (x & y) | ((~x) & z); }
  function G(x, y, z) { return (x & z) | (y & (~z)); }
  function H(x, y, z) { return x ^ y ^ z; }
  function I(x, y, z) { return y ^ (x | (~z)); }
  function FF(a, b, c, d, x, s, ac) { a = au(a, au(au(F(b, c, d), x), ac)); return au(rl(a, s), b); }
  function GG(a, b, c, d, x, s, ac) { a = au(a, au(au(G(b, c, d), x), ac)); return au(rl(a, s), b); }
  function HH(a, b, c, d, x, s, ac) { a = au(a, au(au(H(b, c, d), x), ac)); return au(rl(a, s), b); }
  function II(a, b, c, d, x, s, ac) { a = au(a, au(au(I(b, c, d), x), ac)); return au(rl(a, s), b); }
  const bytes = new TextEncoder().encode(String(str));
  const n = bytes.length;
  const words = new Array((((n + 8) >>> 6) + 1) * 16).fill(0);
  for (let i = 0; i < n; i++) words[i >>> 2] |= bytes[i] << ((i % 4) * 8);
  words[n >>> 2] |= 0x80 << ((n % 4) * 8);
  words[words.length - 2] = (n * 8) >>> 0;
  words[words.length - 1] = Math.floor((n * 8) / 0x100000000);
  let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
  for (let k = 0; k < words.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a=FF(a,b,c,d,words[k+0],7,0xD76AA478);d=FF(d,a,b,c,words[k+1],12,0xE8C7B756);c=FF(c,d,a,b,words[k+2],17,0x242070DB);b=FF(b,c,d,a,words[k+3],22,0xC1BDCEEE);
    a=FF(a,b,c,d,words[k+4],7,0xF57C0FAF);d=FF(d,a,b,c,words[k+5],12,0x4787C62A);c=FF(c,d,a,b,words[k+6],17,0xA8304613);b=FF(b,c,d,a,words[k+7],22,0xFD469501);
    a=FF(a,b,c,d,words[k+8],7,0x698098D8);d=FF(d,a,b,c,words[k+9],12,0x8B44F7AF);c=FF(c,d,a,b,words[k+10],17,0xFFFF5BB1);b=FF(b,c,d,a,words[k+11],22,0x895CD7BE);
    a=FF(a,b,c,d,words[k+12],7,0x6B901122);d=FF(d,a,b,c,words[k+13],12,0xFD987193);c=FF(c,d,a,b,words[k+14],17,0xA679438E);b=FF(b,c,d,a,words[k+15],22,0x49B40821);
    a=GG(a,b,c,d,words[k+1],5,0xF61E2562);d=GG(d,a,b,c,words[k+6],9,0xC040B340);c=GG(c,d,a,b,words[k+11],14,0x265E5A51);b=GG(b,c,d,a,words[k+0],20,0xE9B6C7AA);
    a=GG(a,b,c,d,words[k+5],5,0xD62F105D);d=GG(d,a,b,c,words[k+10],9,0x02441453);c=GG(c,d,a,b,words[k+15],14,0xD8A1E681);b=GG(b,c,d,a,words[k+4],20,0xE7D3FBC8);
    a=GG(a,b,c,d,words[k+9],5,0x21E1CDE6);d=GG(d,a,b,c,words[k+14],9,0xC33707D6);c=GG(c,d,a,b,words[k+3],14,0xF4D50D87);b=GG(b,c,d,a,words[k+8],20,0x455A14ED);
    a=GG(a,b,c,d,words[k+13],5,0xA9E3E905);d=GG(d,a,b,c,words[k+2],9,0xFCEFA3F8);c=GG(c,d,a,b,words[k+7],14,0x676F02D9);b=GG(b,c,d,a,words[k+12],20,0x8D2A4C8A);
    a=HH(a,b,c,d,words[k+5],4,0xFFFA3942);d=HH(d,a,b,c,words[k+8],11,0x8771F681);c=HH(c,d,a,b,words[k+11],16,0x6D9D6122);b=HH(b,c,d,a,words[k+14],23,0xFDE5380C);
    a=HH(a,b,c,d,words[k+1],4,0xA4BEEA44);d=HH(d,a,b,c,words[k+4],11,0x4BDECFA9);c=HH(c,d,a,b,words[k+7],16,0xF6BB4B60);b=HH(b,c,d,a,words[k+10],23,0xBEBFBC70);
    a=HH(a,b,c,d,words[k+13],4,0x289B7EC6);d=HH(d,a,b,c,words[k+0],11,0xEAA127FA);c=HH(c,d,a,b,words[k+3],16,0xD4EF3085);b=HH(b,c,d,a,words[k+6],23,0x04881D05);
    a=HH(a,b,c,d,words[k+9],4,0xD9D4D039);d=HH(d,a,b,c,words[k+12],11,0xE6DB99E5);c=HH(c,d,a,b,words[k+15],16,0x1FA27CF8);b=HH(b,c,d,a,words[k+2],23,0xC4AC5665);
    a=II(a,b,c,d,words[k+0],6,0xF4292244);d=II(d,a,b,c,words[k+7],10,0x432AFF97);c=II(c,d,a,b,words[k+14],15,0xAB9423A7);b=II(b,c,d,a,words[k+5],21,0xFC93A039);
    a=II(a,b,c,d,words[k+12],6,0x655B59C3);d=II(d,a,b,c,words[k+3],10,0x8F0CCC92);c=II(c,d,a,b,words[k+10],15,0xFFEFF47D);b=II(b,c,d,a,words[k+1],21,0x85845DD1);
    a=II(a,b,c,d,words[k+8],6,0x6FA87E4F);d=II(d,a,b,c,words[k+15],10,0xFE2CE6E0);c=II(c,d,a,b,words[k+6],15,0xA3014314);b=II(b,c,d,a,words[k+13],21,0x4E0811A1);
    a=II(a,b,c,d,words[k+4],6,0xF7537E82);d=II(d,a,b,c,words[k+11],10,0xBD3AF235);c=II(c,d,a,b,words[k+2],15,0x2AD7D2BB);b=II(b,c,d,a,words[k+9],21,0xEB86D391);
    a=au(a,AA);b=au(b,BB);c=au(c,CC);d=au(d,DD);
  }
  const toHex = (v) => [0, 8, 16, 24].map((s) => ((v >>> s) & 0xFF).toString(16).padStart(2, "0")).join("");
  return toHex(a) + toHex(b) + toHex(c) + toHex(d);
}

function verifySig(request, url, scope, salt) {
  const ts = String(request.headers.get("X-Eclex-Time") || url.searchParams.get("t") || "").trim();
  const duid = String(request.headers.get("X-Eclex-Duid") || url.searchParams.get("d") || "").trim();
  const sig = String(request.headers.get("X-Eclex-Sig") || url.searchParams.get("s") || "").trim().toLowerCase();
  if (!ts || !duid || !sig || !salt) return { ok: false, status: 401 };
  const tsNum = Number(ts);
  if (!isFinite(tsNum) || Math.abs(Date.now() - tsNum) > 15 * 60 * 1000) return { ok: false, status: 403 };
  const expected = md5("eclex:" + ts + ":" + scope + ":" + duid + ":" + salt);
  return expected === sig ? { ok: true, duid } : { ok: false, status: 403 };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders({ "Access-Control-Max-Age": "86400" }) });
    }
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health" || url.pathname === "/time") {
      return jsonResp({ ok: true, service: "eclex-epic-legacy", serverTime: Date.now() }, 200);
    }
    if (request.method !== "GET" || !url.pathname.startsWith("/epic/")) {
      return jsonResp({ ok: false }, 404);
    }

    const subPath = url.pathname.slice(5);
    if (!/^\/(?:registrar|menu|canales|perelman\/[a-zA-Z0-9._-]+)$/.test(subPath)) {
      return jsonResp({ ok: false, error: "invalid_epic_path" }, 400);
    }

    const signSalt = String((env && env.SIGN_SALT) || "").trim();
    const oracleBase = String((env && env.ORACLE_ORIGIN) || "").replace(/\/+$/, "");
    const originKey = String((env && env.ORIGIN_KEY) || "").trim();
    const reqOriginKey = String(request.headers.get("X-Eclex-Origin-Key") || "").trim();

    if (!(originKey && reqOriginKey === originKey)) {
      const scope = subPath.startsWith("/perelman/") ? ("epic:" + subPath.toLowerCase()) : ("epic:" + subPath);
      const auth = verifySig(request, url, scope, signSalt);
      if (!auth.ok) return jsonResp({ ok: false, error: "unauthorized" }, auth.status);
      if (STRICT_TG_GATE) {
        const tgTok = String(request.headers.get("X-Eclex-Tg") || "").trim();
        if (!tgTok || !tgTok.startsWith("tg1.")) {
          return jsonResp({ ok: false, error: "tg_auth_required" }, 401);
        }
      }
    }

    // Cloudflare Edge Cache (activo en dominio propio epic-legacy.xupereclectic.xyz)
    const edgeCache = (typeof caches !== "undefined" && caches.default) ? caches.default : null;
    let cacheTtl = 0;
    let cacheReq = null;
    if (edgeCache) {
      if (subPath === "/canales") {
        const pais = String(url.searchParams.get("pais_app") || url.searchParams.get("pais") || "MX").toUpperCase();
        cacheTtl = 600;
        cacheReq = new Request("https://epic-legacy.xupereclectic.xyz/__edge_epic/canales?pais=" + encodeURIComponent(pais), { method: "GET" });
      } else if (subPath.startsWith("/perelman/")) {
        const wantHttp = url.searchParams.get("http") === "1" ? "1" : "0";
        cacheTtl = 3;
        cacheReq = new Request("https://epic-legacy.xupereclectic.xyz/__edge_epic" + subPath.toLowerCase() + "?http=" + wantHttp, { method: "GET" });
      }
    }
    if (cacheReq) {
      try {
        const hit = await edgeCache.match(cacheReq);
        if (hit) {
          const h = new Headers(hit.headers);
          h.set("X-Edge-Cache", "HIT");
          h.set("X-Server-Time", String(Date.now()));
          return new Response(hit.body, { status: hit.status, headers: h });
        }
      } catch (_) {}
    }

    const fwdHdrs = new Headers();
    if (originKey) fwdHdrs.set("X-Eclex-Origin-Key", originKey);
    for (const h of ["Accept", "X-Llave", "X-Cred", "X-Aparato", "X-Ap", "X-App-Version", "X-Epic-UA", "X-Eclex-Duid"]) {
      const v = request.headers.get(h);
      if (v) fwdHdrs.set(h, v);
    }

    try {
      const upRes = await fetch(oracleBase + url.pathname + url.search, { method: "GET", headers: fwdHdrs });
      const body = await upRes.arrayBuffer();
      const ct = upRes.headers.get("Content-Type") || (subPath.startsWith("/perelman/") ? "application/vnd.apple.mpegurl" : "application/json; charset=utf-8");
      const respHdrs = new Headers(corsHeaders({
        "Content-Type": ct,
        "Cache-Control": cacheTtl > 0 && upRes.status === 200 ? ("public, max-age=0, s-maxage=" + cacheTtl) : "no-store",
        "X-Edge-Cache": cacheReq ? "MISS" : "BYPASS",
        "X-Server-Time": String(Date.now()),
      }));
      const xf = upRes.headers.get("X-Faros");
      if (xf) respHdrs.set("X-Faros", xf);
      const outResp = new Response(body, { status: upRes.status, headers: respHdrs });
      if (cacheReq && edgeCache && upRes.status === 200 && body.byteLength > 20 && ctx && typeof ctx.waitUntil === "function") {
        const storeResp = new Response(body.slice(0), {
          status: 200,
          headers: corsHeaders({
            "Content-Type": ct,
            "Cache-Control": "public, max-age=" + cacheTtl + ", s-maxage=" + cacheTtl,
          }),
        });
        ctx.waitUntil(edgeCache.put(cacheReq, storeResp).catch(() => {}));
      }
      return outResp;
    } catch (_) {
      return jsonResp({ ok: false, error: "oracle_epic_unreachable" }, 502);
    }
  },
};
