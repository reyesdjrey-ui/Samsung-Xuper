/* global module, require, Buffer */
'use strict';

/**
 * Xuper Eclectic — Local Proxy Service (<tizen:service>)
 * Runs on 127.0.0.1:2729 inside the TV so AVPlay (Tizen 3.0+) can play
 * ICDN Server #1 directly from the user's residential IP with Content-Auth
 * and Content-License headers on every .m3u8 and .ts segment.
 * Includes: 15s segment timeout, 2-segment RAM prefetch, and /stats telemetry.
 */

var http = require('http');
var https = require('https');
var urlMod = require('url');
var crypto = require('crypto');
var os = require('os');
var fs = require('fs');
var net = require('net');

/* ==================== PURE-ES5 TLS 1.3 RESCUE (Tizen 4.0 OpenSSL 1.0.2) ==================== */
var _HAS_MOD_BUF_FROM = (typeof Buffer.from === 'function' && Buffer.from !== Uint8Array.from);
function allocBuf(n) { if (typeof Buffer.alloc === 'function') return Buffer.alloc(n); var b = new Buffer(n); b.fill(0); return b; }
/**
 * Pure ES5 TLS 1.3 client (TLS_AES_128_GCM_SHA256 + X25519) for Tizen 3.0 - 9.0 Node.js
 * Zero external dependencies — uses only built-in `net` and `crypto` (sha256 + aes-128-gcm).
 */
var HAS_MODERN_BUF_FROM = (typeof Buffer.from === 'function' && Buffer.from !== Uint8Array.from);
// ==================== TweetNaCl X25519 (pure ES5, Float64Array) ====================
function gf(init) {
  var r = new Float64Array(16);
  if (init) {
    for (var i = 0; i < init.length; i++) r[i] = init[i];
  }
  return r;
}
var GF0 = gf();
var GF1 = gf([1]);
var _121665 = gf([0xdb41, 1]);

function car25519(o) {
  var c;
  for (var i = 0; i < 16; i++) {
    o[i] += 65536;
    c = Math.floor(o[i] / 65536);
    o[(i + 1) * (i < 15 ? 1 : 0)] += c - 1 + 37 * (c - 1) * (i === 15 ? 1 : 0);
    o[i] -= c * 65536;
  }
}

function sel25519(p, q, b) {
  var t, c = ~(b - 1);
  for (var i = 0; i < 16; i++) {
    t = c & (p[i] ^ q[i]);
    p[i] ^= t;
    q[i] ^= t;
  }
}

function pack25519(o, n) {
  var i, j, b;
  var m = gf(), t = gf();
  for (i = 0; i < 16; i++) t[i] = n[i];
  car25519(t);
  car25519(t);
  car25519(t);
  for (j = 0; j < 2; j++) {
    m[0] = t[0] - 0xffed;
    for (i = 1; i < 15; i++) {
      m[i] = t[i] - 0xffff - ((m[i - 1] >> 16) & 1);
      m[i - 1] &= 0xffff;
    }
    m[15] = t[15] - 0x7fff - ((m[14] >> 16) & 1);
    b = (m[15] >> 16) & 1;
    m[14] &= 0xffff;
    sel25519(t, m, 1 - b);
  }
  for (i = 0; i < 16; i++) {
    o[2 * i] = t[i] & 0xff;
    o[2 * i + 1] = t[i] >> 8;
  }
}

function unpack25519(o, n) {
  for (var i = 0; i < 16; i++) o[i] = n[2 * i] + (n[2 * i + 1] << 8);
  o[15] &= 0x7fff;
}

function A(o, a, b) { for (var i = 0; i < 16; i++) o[i] = a[i] + b[i]; }
function Z(o, a, b) { for (var i = 0; i < 16; i++) o[i] = a[i] - b[i]; }

function M(o, a, b) {
  var i, j, t = new Float64Array(31);
  for (i = 0; i < 31; i++) t[i] = 0;
  for (i = 0; i < 16; i++) {
    for (j = 0; j < 16; j++) t[i + j] += a[i] * b[j];
  }
  for (i = 0; i < 15; i++) t[i] += 38 * t[i + 16];
  for (i = 0; i < 16; i++) o[i] = t[i];
  car25519(o);
  car25519(o);
}

function S(o, a) { M(o, a, a); }

function inv25519(o, i) {
  var c = gf();
  var a;
  for (a = 0; a < 16; a++) c[a] = i[a];
  for (a = 253; a >= 0; a--) {
    S(c, c);
    if (a !== 2 && a !== 4) M(c, c, i);
  }
  for (a = 0; a < 16; a++) o[a] = c[a];
}

function x25519(scalarBytes, pointBytes) {
  var z = allocBuf(32);
  var i, r;
  for (i = 0; i < 32; i++) z[i] = scalarBytes[i];
  z[31] = (z[31] & 127) | 64;
  z[0] &= 248;

  var x = new Float64Array(80);
  var a = gf([1]), b = gf(), c = gf(), d = gf([1]), e = gf(), f = gf();
  unpack25519(x, pointBytes);
  for (i = 0; i < 16; i++) {
    b[i] = x[i];
    d[i] = a[i] = c[i] = 0;
  }
  a[0] = d[0] = 1;

  for (i = 254; i >= 0; --i) {
    r = (z[i >>> 3] >>> (i & 7)) & 1;
    sel25519(a, b, r);
    sel25519(c, d, r);
    A(e, a, c);
    Z(a, a, c);
    A(c, b, d);
    Z(b, b, d);
    S(d, e);
    S(f, a);
    M(a, c, a);
    M(c, b, e);
    A(e, a, c);
    Z(a, a, c);
    S(b, a);
    Z(c, d, f);
    M(a, c, _121665);
    A(a, a, d);
    M(c, c, a);
    M(a, d, f);
    M(d, b, x);
    S(b, e);
    sel25519(a, b, r);
    sel25519(c, d, r);
  }
  for (i = 0; i < 16; i++) {
    x[i + 16] = a[i];
    x[i + 32] = c[i];
    x[i + 48] = b[i];
    x[i + 64] = d[i];
  }
  var x32 = x.subarray(32);
  var x16 = x.subarray(16);
  inv25519(x32, x32);
  M(x16, x16, x32);
  var out = allocBuf(32);
  pack25519(out, x16);
  return out;
}

var X25519_BASE = allocBuf(32);
X25519_BASE[0] = 9;

// ==================== HKDF-SHA256 & TLS 1.3 Key Schedule ====================
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest();
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function hkdfExtract(salt, ikm) {
  return hmacSha256(salt && salt.length ? salt : allocBuf(32), ikm);
}

function hkdfExpandLabel(secret, label, context, length) {
  var fullLabel = makeBuf('tls13 ' + label, 'ascii');
  var ctx = context || allocBuf(0);
  var info = allocBuf(2 + 1 + fullLabel.length + 1 + ctx.length);
  info.writeUInt16BE(length, 0);
  info[2] = fullLabel.length;
  fullLabel.copy(info, 3);
  info[3 + fullLabel.length] = ctx.length;
  if (ctx.length) ctx.copy(info, 4 + fullLabel.length);

  var out = [];
  var prev = allocBuf(0);
  var outLen = 0;
  var ctr = 1;
  while (outLen < length) {
    var inp = Buffer.concat([prev, info, makeBuf([ctr])]);
    prev = hmacSha256(secret, inp);
    out.push(prev);
    outLen += prev.length;
    ctr++;
  }
  return Buffer.concat(out).slice(0, length);
}

function deriveSecret(secret, label, transcriptHash) {
  return hkdfExpandLabel(secret, label, transcriptHash, 32);
}

function makeNonce(iv, seq) {
  var nonce = makeBuf(iv);
  // XOR 64-bit big-endian seq into last 8 bytes (JS safe integer up to 2^53)
  var hi = Math.floor(seq / 4294967296);
  var lo = seq >>> 0;
  nonce[4] ^= (hi >>> 24) & 0xff;
  nonce[5] ^= (hi >>> 16) & 0xff;
  nonce[6] ^= (hi >>> 8) & 0xff;
  nonce[7] ^= hi & 0xff;
  nonce[8] ^= (lo >>> 24) & 0xff;
  nonce[9] ^= (lo >>> 16) & 0xff;
  nonce[10] ^= (lo >>> 8) & 0xff;
  nonce[11] ^= lo & 0xff;
  return nonce;
}

function encryptRecord(key, iv, seq, innerPlaintext, contentType) {
  var inner = Buffer.concat([innerPlaintext, makeBuf([contentType])]);
  var outLen = inner.length + 16;
  var aad = makeBuf([0x17, 0x03, 0x03, (outLen >> 8) & 0xff, outLen & 0xff]);
  var nonce = makeNonce(iv, seq);
  var cipher = crypto.createCipheriv('aes-128-gcm', key, nonce);
  cipher.setAAD(aad);
  var c1 = cipher.update(inner);
  var c2 = cipher.final();
  var tag = cipher.getAuthTag();
  return Buffer.concat([aad, c1, c2, tag]);
}

function decryptRecord(key, iv, seq, recordHeader, ciphertextWithTag) {
  if (ciphertextWithTag.length < 17) throw new Error('tls13_short_record');
  var ct = ciphertextWithTag.slice(0, ciphertextWithTag.length - 16);
  var tag = ciphertextWithTag.slice(ciphertextWithTag.length - 16);
  var nonce = makeNonce(iv, seq);
  var decipher = crypto.createDecipheriv('aes-128-gcm', key, nonce);
  decipher.setAAD(recordHeader);
  decipher.setAuthTag(tag);
  var p1 = decipher.update(ct);
  var p2 = decipher.final();
  var plain = Buffer.concat([p1, p2]);
  var end = plain.length - 1;
  while (end >= 0 && plain[end] === 0) end--;
  if (end < 0) throw new Error('tls13_empty_inner');
  return { type: plain[end], data: plain.slice(0, end) };
}

function buildClientHello(hostname, clientPub) {
  var clientRandom = crypto.randomBytes(32);
  var sessionId = crypto.randomBytes(32);

  // Extension: server_name (0x0000)
  var hostBuf = makeBuf(hostname, 'ascii');
  var sniExt = allocBuf(9 + hostBuf.length);
  sniExt.writeUInt16BE(0x0000, 0);
  sniExt.writeUInt16BE(5 + hostBuf.length, 2);
  sniExt.writeUInt16BE(3 + hostBuf.length, 4);
  sniExt[6] = 0x00;
  sniExt.writeUInt16BE(hostBuf.length, 7);
  hostBuf.copy(sniExt, 9);

  // Extension: supported_groups (0x000a): x25519 (0x001d)
  var groupsExt = makeBuf([0x00, 0x0a, 0x00, 0x04, 0x00, 0x02, 0x00, 0x1d]);

  // Extension: signature_algorithms (0x000d)
  var sigAlgs = makeBuf([
    0x00, 0x0d, 0x00, 0x10, 0x00, 0x0e,
    0x04, 0x03, // ecdsa_secp256r1_sha256
    0x08, 0x04, // rsa_pss_rsae_sha256
    0x04, 0x01, // rsa_pkcs1_sha256
    0x05, 0x03, // ecdsa_secp384r1_sha384
    0x08, 0x05, // rsa_pss_rsae_sha384
    0x05, 0x01, // rsa_pkcs1_sha384
    0x08, 0x07  // ed25519
  ]);

  // Extension: supported_versions (0x002b): TLS 1.3 (0x0304)
  var versExt = makeBuf([0x00, 0x2b, 0x00, 0x03, 0x02, 0x03, 0x04]);

  // Extension: key_share (0x0033): x25519 + 32-byte key
  var ksExt = allocBuf(4 + 2 + 2 + 2 + 32);
  ksExt.writeUInt16BE(0x0033, 0);
  ksExt.writeUInt16BE(38, 2);
  ksExt.writeUInt16BE(36, 4);
  ksExt.writeUInt16BE(0x001d, 6);
  ksExt.writeUInt16BE(32, 8);
  clientPub.copy(ksExt, 10);

  var exts = Buffer.concat([sniExt, groupsExt, sigAlgs, versExt, ksExt]);
  var extLenBuf = allocBuf(2);
  extLenBuf.writeUInt16BE(exts.length, 0);

  var body = Buffer.concat([
    makeBuf([0x03, 0x03]), // legacy_version TLS 1.2
    clientRandom,
    makeBuf([sessionId.length]),
    sessionId,
    makeBuf([0x00, 0x02, 0x13, 0x01]), // cipher_suites: TLS_AES_128_GCM_SHA256
    makeBuf([0x01, 0x00]), // legacy_compression_methods: null
    extLenBuf,
    exts
  ]);

  var hsHdr = makeBuf([0x01, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff]);
  return Buffer.concat([hsHdr, body]);
}

function parseServerHello(hsPayload) {
  if (hsPayload.length < 38 || hsPayload[0] !== 0x02) throw new Error('tls13_not_server_hello');
  var off = 4 + 2 + 32; // hdr + version + random
  var sidLen = hsPayload[off];
  off += 1 + sidLen;
  var cipher = hsPayload.readUInt16BE(off);
  off += 3; // cipher(2) + compression(1)
  if (cipher !== 0x1301) throw new Error('tls13_unsupported_cipher_' + cipher.toString(16));
  var extsLen = hsPayload.readUInt16BE(off);
  off += 2;
  var end = off + extsLen;
  var serverPub = null;
  var isTls13 = false;
  while (off + 4 <= end) {
    var et = hsPayload.readUInt16BE(off);
    var el = hsPayload.readUInt16BE(off + 2);
    off += 4;
    if (et === 0x002b && el === 2 && hsPayload.readUInt16BE(off) === 0x0304) {
      isTls13 = true;
    } else if (et === 0x0033 && el >= 36) {
      var grp = hsPayload.readUInt16BE(off);
      var klen = hsPayload.readUInt16BE(off + 2);
      if (grp === 0x001d && klen === 32) {
        serverPub = makeBuf(hsPayload.slice(off + 4, off + 36));
      }
    }
    off += el;
  }
  if (!isTls13 || !serverPub) throw new Error('tls13_missing_keyshare');
  return serverPub;
}

function decodeChunked(buf) {
  var out = [];
  var pos = 0;
  while (pos < buf.length) {
    var nl = buf.indexOf('\r\n', pos, 'ascii');
    if (nl === -1) break;
    var sizeHex = buf.slice(pos, nl).toString('ascii').split(';')[0].trim();
    var sz = parseInt(sizeHex, 16);
    if (isNaN(sz) || sz <= 0) break;
    pos = nl + 2;
    if (pos + sz > buf.length) {
      out.push(buf.slice(pos));
      break;
    }
    out.push(buf.slice(pos, pos + sz));
    pos += sz + 2;
  }
  return Buffer.concat(out);
}

function tls13HttpRequest(opts, cb) {
  var done = false;
  function finish(err, res) {
    if (done) return;
    done = true;
    if (timer) clearTimeout(timer);
    try { sock.destroy(); } catch (_) {}
    cb(err, res);
  }

  var host = opts.host;
  var connectHost = opts.ip || host;
  var port = opts.port || 443;
  var method = opts.method || 'GET';
  var pathStr = opts.path || '/';
  var headers = opts.headers || {};
  var bodyBuf = opts.body ? (Buffer.isBuffer(opts.body) ? opts.body : makeBuf(String(opts.body), 'utf8')) : null;
  var timeoutMs = opts.timeoutMs || 12000;

  var clientPriv = crypto.randomBytes(32);
  var clientPub = x25519(clientPriv, X25519_BASE);
  var chMsg = buildClientHello(host, clientPub);

  var transcript = [chMsg];
  var state = 'wait_sh'; // wait_sh -> wait_hs -> app
  var sHsKey = null, sHsIv = null, sHsSeq = 0;
  var cHsKey = null, cHsIv = null, cHsSeq = 0;
  var sAppKey = null, sAppIv = null, sAppSeq = 0;
  var cAppKey = null, cAppIv = null, cAppSeq = 0;
  var cHsTraffic = null, hsSecret = null;

  var rxBuf = allocBuf(0);
  var hsStreamBuf = allocBuf(0);
  var appChunks = [];

  var timer = setTimeout(function () {
    finish(new Error('tls13_timeout'));
  }, timeoutMs);

  var sock = net.connect({ host: connectHost, port: port });
  sock.on('error', function (err) { finish(err); });

  sock.on('connect', function () {
    var rec = Buffer.concat([makeBuf([0x16, 0x03, 0x01, (chMsg.length >> 8) & 0xff, chMsg.length & 0xff]), chMsg]);
    sock.write(rec);
  });

  function sendHttpOverTls() {
    var lines = [method + ' ' + pathStr + ' HTTP/1.1', 'Host: ' + host, 'Connection: close'];
    var hasUa = false;
    var hks = Object.keys(headers);
    for (var i = 0; i < hks.length; i++) {
      var k = hks[i];
      if (k.toLowerCase() === 'host' || k.toLowerCase() === 'connection') continue;
      if (k.toLowerCase() === 'user-agent') hasUa = true;
      lines.push(k + ': ' + headers[k]);
    }
    if (!hasUa) lines.push('User-Agent: Mozilla/5.0 (SMART-TV; LINUX; Tizen 4.0) AppleWebKit/537.36');
    if (bodyBuf && bodyBuf.length) lines.push('Content-Length: ' + bodyBuf.length);
    var reqHead = makeBuf(lines.join('\r\n') + '\r\n\r\n', 'utf8');
    var reqFull = bodyBuf ? Buffer.concat([reqHead, bodyBuf]) : reqHead;
    // Send in <= 16000 byte TLS records
    for (var off = 0; off < reqFull.length; off += 16000) {
      var slice = reqFull.slice(off, Math.min(off + 16000, reqFull.length));
      var encRec = encryptRecord(cAppKey, cAppIv, cAppSeq++, slice, 0x17);
      sock.write(encRec);
    }
  }

  function processHandshakeMessages() {
    while (hsStreamBuf.length >= 4) {
      var msgType = hsStreamBuf[0];
      var msgLen = (hsStreamBuf[1] << 16) | (hsStreamBuf[2] << 8) | hsStreamBuf[3];
      if (hsStreamBuf.length < 4 + msgLen) break;
      var fullMsg = makeBuf(hsStreamBuf.slice(0, 4 + msgLen));
      hsStreamBuf = hsStreamBuf.slice(4 + msgLen);
      transcript.push(fullMsg);

      if (msgType === 0x14) { // Server Finished
        var thHash = sha256(Buffer.concat(transcript));
        var emptyHash = sha256(allocBuf(0));
        var derivedHs = deriveSecret(hsSecret, 'derived', emptyHash);
        var masterSecret = hkdfExtract(derivedHs, allocBuf(32));
        var cAppTraffic = deriveSecret(masterSecret, 'c ap traffic', thHash);
        var sAppTraffic = deriveSecret(masterSecret, 's ap traffic', thHash);

        cAppKey = hkdfExpandLabel(cAppTraffic, 'key', null, 16);
        cAppIv = hkdfExpandLabel(cAppTraffic, 'iv', null, 12);
        sAppKey = hkdfExpandLabel(sAppTraffic, 'key', null, 16);
        sAppIv = hkdfExpandLabel(sAppTraffic, 'iv', null, 12);

        // Client Finished
        var finKey = hkdfExpandLabel(cHsTraffic, 'finished', null, 32);
        var verifyData = hmacSha256(finKey, thHash);
        var cFinMsg = Buffer.concat([makeBuf([0x14, 0x00, 0x00, 0x20]), verifyData]);

        // Send ChangeCipherSpec + Encrypted Client Finished
        sock.write(makeBuf([0x14, 0x03, 0x03, 0x00, 0x01, 0x01]));
        sock.write(encryptRecord(cHsKey, cHsIv, cHsSeq++, cFinMsg, 0x16));

        state = 'app';
        sendHttpOverTls();
      }
    }
  }

  sock.on('data', function (chunk) {
    try {
      rxBuf = Buffer.concat([rxBuf, chunk]);
      while (rxBuf.length >= 5) {
        var rType = rxBuf[0];
        var rLen = rxBuf.readUInt16BE(3);
        if (rxBuf.length < 5 + rLen) break;
        var recHdr = rxBuf.slice(0, 5);
        var recBody = rxBuf.slice(5, 5 + rLen);
        rxBuf = rxBuf.slice(5 + rLen);

        if (rType === 0x14) continue; // ChangeCipherSpec (ignore)
        if (rType === 0x15) {
          if (state === 'app') { sock.end(); return; }
          return finish(new Error('tls13_alert_' + (recBody[1] || 0)));
        }

        if (state === 'wait_sh') {
          if (rType !== 0x16) return finish(new Error('tls13_unexpected_rec_' + rType));
          var serverPub = parseServerHello(recBody);
          transcript.push(makeBuf(recBody));

          var shared = x25519(clientPriv, serverPub);
          var emptyHash = sha256(allocBuf(0));
          var earlySecret = hkdfExtract(allocBuf(32), allocBuf(32));
          var derivedEarly = deriveSecret(earlySecret, 'derived', emptyHash);
          hsSecret = hkdfExtract(derivedEarly, shared);

          var shHash = sha256(Buffer.concat(transcript));
          cHsTraffic = deriveSecret(hsSecret, 'c hs traffic', shHash);
          var sHsTraffic = deriveSecret(hsSecret, 's hs traffic', shHash);

          cHsKey = hkdfExpandLabel(cHsTraffic, 'key', null, 16);
          cHsIv = hkdfExpandLabel(cHsTraffic, 'iv', null, 12);
          sHsKey = hkdfExpandLabel(sHsTraffic, 'key', null, 16);
          sHsIv = hkdfExpandLabel(sHsTraffic, 'iv', null, 12);
          state = 'wait_hs';
        } else if (state === 'wait_hs' && rType === 0x17) {
          var decHs = decryptRecord(sHsKey, sHsIv, sHsSeq++, recHdr, recBody);
          if (decHs.type === 0x16) {
            hsStreamBuf = Buffer.concat([hsStreamBuf, decHs.data]);
            processHandshakeMessages();
          } else if (decHs.type === 0x15) {
            return finish(new Error('tls13_enc_alert_' + (decHs.data[1] || 0)));
          }
        } else if (state === 'app' && rType === 0x17) {
          var decApp = decryptRecord(sAppKey, sAppIv, sAppSeq++, recHdr, recBody);
          if (decApp.type === 0x17) {
            appChunks.push(decApp.data);
          } else if (decApp.type === 0x15) {
            // close_notify -> done
            sock.end();
          }
          // Ignore 0x16 (NewSessionTicket)
        }
      }
    } catch (ex) {
      finish(ex);
    }
  });

  sock.on('end', function () {
    if (done) return;
    var raw = Buffer.concat(appChunks);
    var sep = raw.indexOf('\r\n\r\n', 0, 'ascii');
    if (sep === -1) return finish(new Error('tls13_no_http_response'));
    var headStr = raw.slice(0, sep).toString('ascii');
    var bodyRaw = raw.slice(sep + 4);
    var lines = headStr.split('\r\n');
    var mStatus = /^HTTP\/\d\.\d\s+(\d+)/.exec(lines[0] || '');
    var status = mStatus ? Number(mStatus[1]) : 0;
    var resHdrs = {};
    for (var i = 1; i < lines.length; i++) {
      var col = lines[i].indexOf(':');
      if (col > 0) {
        resHdrs[lines[i].slice(0, col).trim().toLowerCase()] = lines[i].slice(col + 1).trim();
      }
    }
    var finalBody = (resHdrs['transfer-encoding'] && resHdrs['transfer-encoding'].toLowerCase().indexOf('chunked') !== -1)
      ? decodeChunked(bodyRaw)
      : bodyRaw;
    finish(null, { status: status, headers: resHdrs, body: finalBody });
  });
}


function isTlsHandshakeErr(err) { var m = String(err && (err.code || err.message) || err || ''); return /ssl|tls|handshake|cipher|protocol|cert|eof|econnreset|socket hang up/i.test(m); }


var PORT = 2729;
var PROXY_VER = 20;
var RULES_SALT = 'EcLex_0TA_Sh13ld_#2026_S4msungTv_Xup3r';
var rulesVer = 0;
var rulesHostOverrides = Object.create(null);
var rulesExtraHeaders = Object.create(null);
var rulesUrlRewrites = Object.create(null);

function verifyRulesSig(rawStr, expectedSha, expectedSig) {
  if (!rawStr || rawStr.length < 2 || rawStr.length > 262144) return false;
  var actualSha = crypto.createHash('sha256').update(rawStr, 'utf8').digest('hex').toLowerCase();
  if (expectedSha && actualSha !== String(expectedSha).trim().toLowerCase()) return false;
  var actualSig = crypto.createHash('md5').update(actualSha + '|' + RULES_SALT, 'utf8').digest('hex').toLowerCase();
  return actualSig === String(expectedSig || '').trim().toLowerCase();
}

function applyJsonRules(rawStr, ver) {
  try {
    var obj = JSON.parse(rawStr);
    if (!obj || typeof obj !== 'object') return false;
    var nextOv = Object.create(null);
    if (obj.hostOverrides && typeof obj.hostOverrides === 'object') {
      var hks = Object.keys(obj.hostOverrides);
      for (var i = 0; i < hks.length; i++) {
        var ips = obj.hostOverrides[hks[i]];
        var firstIp = Array.isArray(ips) ? (ips.length ? ips[0] : '') : (typeof ips === 'string' ? ips : '');
        if (firstIp && isIpv4Literal(firstIp)) {
          nextOv[String(hks[i]).toLowerCase()] = String(firstIp);
        }
      }
    }
    var nextHdrs = Object.create(null);
    if (obj.extraHeaders && typeof obj.extraHeaders === 'object') {
      var ehk = Object.keys(obj.extraHeaders);
      for (var j = 0; j < ehk.length; j++) {
        if (obj.extraHeaders[ehk[j]] && typeof obj.extraHeaders[ehk[j]] === 'object') {
          nextHdrs[String(ehk[j]).toLowerCase()] = obj.extraHeaders[ehk[j]];
        }
      }
    }
    var nextRw = Object.create(null);
    if (obj.urlRewrites && typeof obj.urlRewrites === 'object') {
      var rwk = Object.keys(obj.urlRewrites);
      for (var k = 0; k < rwk.length; k++) {
        if (typeof obj.urlRewrites[rwk[k]] === 'string' && obj.urlRewrites[rwk[k]]) {
          nextRw[rwk[k]] = obj.urlRewrites[rwk[k]];
        }
      }
    }
    rulesHostOverrides = nextOv;
    rulesExtraHeaders = nextHdrs;
    rulesUrlRewrites = nextRw;
    rulesVer = Number(ver) || (rulesVer + 1);
    dohCache = Object.create(null);
    return true;
  } catch (_) {
    return false;
  }
}
var server = null;
var activeSockets = [];
var ramPeakFreeMb = 0;
var ramMinFreeMb = 0;
var sessions = Object.create(null);
var segCache = Object.create(null); // url -> { buf, ts, err, pending, waiters }
var segOrder = [];
var MAX_SEG_CACHE = 3;
var activeSegDownloads = 0;
var statsLog = [];
var lastActivityAt = Date.now();
var IDLE_EXIT_MS = 180000; // 3 min sin peticiones -> apaga y libera 100% RAM
var idleTimer = null;

/* ============================================================================
 * Multi-Provider DoH (DNS-over-HTTPS) Resolver — Bypass ISP DNS blocks inside TV
 * Uses direct IPv4 endpoints + TLS SNI so router DNS is completely bypassed.
 * ============================================================================ */
var DOH_PROVIDERS = [
  { name: 'cloudflare',  ip: '1.1.1.1',         host: 'cloudflare-dns.com',  path: '/dns-query?type=A&name=', accept: 'application/dns-json' },
  { name: 'google',      ip: '8.8.8.8',         host: 'dns.google',          path: '/resolve?type=A&name=',   accept: 'application/dns-json' },
  { name: 'google2',     ip: '8.8.4.4',         host: 'dns.google',          path: '/resolve?type=A&name=',   accept: 'application/dns-json' },
  { name: 'quad9',       ip: '9.9.9.9',         host: 'dns.quad9.net',       path: '/dns-query?type=A&name=', accept: 'application/dns-json' },
  { name: 'adguard',     ip: '94.140.14.14',    host: 'dns.adguard-dns.com', path: '/resolve?type=A&name=',   accept: 'application/dns-json' },
  { name: 'cloudflare2', ip: '1.0.0.1',         host: 'cloudflare-dns.com',  path: '/dns-query?type=A&name=', accept: 'application/dns-json' },
  { name: 'adguard2',    ip: '94.140.15.15',    host: 'dns.adguard-dns.com', path: '/resolve?type=A&name=',   accept: 'application/dns-json' },
  { name: 'quad9_2',     ip: '149.112.112.112', host: 'dns.quad9.net',       path: '/dns-query?type=A&name=', accept: 'application/dns-json' }
];
var dohCache = Object.create(null); // hostname -> { ip, provider, ts, ms }
var DOH_TTL_MS = 300000; // 5 min RAM cache
var dohWinnerIdx = 0;
var dohStats = { hits: 0, misses: 0, ok: 0, fail: 0, lastProvider: '', lastHost: '', lastIp: '', lastMs: 0 };

function isIpv4Literal(h) {
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(String(h || ''));
}

function queryDohProvider(prov, hostname, timeoutMs, cb) {
  var t0 = Date.now();
  var done = false;
  function finish(err, ip) {
    if (done) return;
    done = true;
    cb(err, ip, Date.now() - t0);
  }
  try {
    var req = https.request({
      host: prov.ip,
      port: 443,
      path: prov.path + encodeURIComponent(hostname),
      method: 'GET',
      servername: prov.host,
      headers: {
        'Host': prov.host,
        'Accept': prov.accept,
        'Connection': 'close'
      },
      rejectUnauthorized: false
    }, function (res) {
      if (res.statusCode !== 200) {
        res.resume();
        return finish(new Error('HTTP_' + res.statusCode), null);
      }
      var chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('error', function (e) { finish(e, null); });
      res.on('end', function () {
        try {
          var parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          var ans = parsed && parsed.Answer;
          if (Array.isArray(ans)) {
            for (var i = 0; i < ans.length; i++) {
              if (ans[i] && Number(ans[i].type) === 1 && isIpv4Literal(ans[i].data)) {
                return finish(null, String(ans[i].data));
              }
            }
          }
          finish(new Error('no_a_record'), null);
        } catch (pe) {
          finish(pe, null);
        }
      });
    });
    req.setTimeout(timeoutMs || 2500, function () {
      try { req.abort(); } catch (e) {}
      finish(new Error('doh_timeout'), null);
    });
    req.on('error', function (err) {
      finish(err, null);
    });
    req.end();
  } catch (ex) {
    finish(ex, null);
  }
}

function resolveHostWithDoh(hostname, opts, cb) {
  if (typeof opts === 'function') { cb = opts; opts = {}; }
  opts = opts || {};
  var h = String(hostname || '').trim().toLowerCase();
  if (!h || isIpv4Literal(h) || h === 'localhost') {
    return cb(null, h, 'literal', 0);
  }
  if (rulesHostOverrides[h]) {
    return cb(null, rulesHostOverrides[h], 'rules-override', 0);
  }
  var now = Date.now();
  if (!opts.fresh && dohCache[h] && (now - dohCache[h].ts) < DOH_TTL_MS) {
    dohStats.hits++;
    return cb(null, dohCache[h].ip, 'cache:' + dohCache[h].provider, 0);
  }
  dohStats.misses++;
  var skipName = String(opts.skip || '').toLowerCase();
  var order = [];
  for (var i = 0; i < DOH_PROVIDERS.length; i++) {
    var idx = (dohWinnerIdx + i) % DOH_PROVIDERS.length;
    if (skipName && DOH_PROVIDERS[idx].name === skipName) continue;
    order.push(idx);
  }
  var tried = [];
  var pos = 0;
  function tryNext() {
    if (pos >= order.length) {
      dohStats.fail++;
      recordStat('doh_fail', 0, 0, h + ' ' + tried.join(','));
      return cb(new Error('all_doh_failed'), h, 'system_fallback', 0);
    }
    var pIdx = order[pos++];
    var prov = DOH_PROVIDERS[pIdx];
    queryDohProvider(prov, h, opts.timeoutMs || 2500, function (err, ip, ms) {
      if (!err && ip) {
        dohWinnerIdx = pIdx;
        dohCache[h] = { ip: ip, provider: prov.name, ts: Date.now(), ms: ms };
        dohStats.ok++;
        dohStats.lastProvider = prov.name;
        dohStats.lastHost = h;
        dohStats.lastIp = ip;
        dohStats.lastMs = ms;
        recordStat('doh_ok', ms, 0, prov.name + ':' + h + '->' + ip);
        return cb(null, ip, prov.name, ms);
      }
      tried.push(prov.name + ':' + (err && err.message || 'err'));
      tryNext();
    });
  }
  tryNext();
}

function touchActivity() {
  lastActivityAt = Date.now();
}

function clearSegCache() {
  var ks = Object.keys(segCache);
  for (var i = 0; i < ks.length; i++) {
    if (segCache[ks[i]] && !segCache[ks[i]].pending) delete segCache[ks[i]];
  }
  segOrder = segOrder.filter(function (u) { return !!segCache[u]; });
}

try {
  process.on('uncaughtException', function (err) {
    recordStat('uncaught', 0, 0, String(err && err.message || err));
  });
} catch (e) {}

function makeBuf(a, enc) { if (_HAS_MOD_BUF_FROM) return enc ? Buffer.from(a, enc) : Buffer.from(a); return enc ? new Buffer(a, enc) : new Buffer(a); }

function recordStat(kind, ms, bytes, extra) {
  statsLog.push({
    t: Math.floor(Date.now() / 1000),
    k: kind,
    ms: ms || 0,
    kb: Math.round((bytes || 0) / 1024),
    x: extra || ''
  });
  if (statsLog.length > 16) statsLog.shift();
}

function sendJson(res, status, obj) {
  var body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range'
  });
  res.end(body);
}

function isSafeOrigin(raw) {
  try {
    var p = urlMod.parse(String(raw || '').trim());
    if (!p || (p.protocol !== 'http:' && p.protocol !== 'https:')) return false;
    var h = String(p.hostname || '').toLowerCase();
    if (!h) return false;
    if (process && process.env && process.env.XE_ALLOW_LOOPBACK_TEST === '1' && (h === '127.0.0.1' || h === 'localhost')) return true;
    if (h === 'localhost' || h === '0.0.0.0' || h === '::1') return false;
    if (/^(127\.|10\.|169\.254\.|192\.168\.)/.test(h)) return false;
    return true;
  } catch (e) {
    return false;
  }
}

function putSession(origin, mediaCode, auth, license, ua) {
  var now = Date.now();
  var keys = Object.keys(sessions);
  for (var i = 0; i < keys.length; i++) {
    if (now - sessions[keys[i]].ts > 1500000) delete sessions[keys[i]];
  }
  var sid = crypto.randomBytes(8).toString('hex');
  sessions[sid] = {
    origin: String(origin).replace(/\/+$/, ''),
    mediaCode: String(mediaCode).replace(/[^A-Za-z0-9_\-]/g, '').slice(0, 80),
    auth: String(auth || ''),
    license: String(license || ''),
    ua: String(ua || 'Ranger/4.13.9-e84208b9'),
    ts: now
  };
  return sid;
}

function getSession(sid) {
  var s = sessions[sid];
  if (s) s.ts = Date.now();
  return s || null;
}

function b64uEnc(str) {
  return makeBuf(String(str || ''), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uDec(str) {
  var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return makeBuf(s, 'base64').toString('utf8');
}

function fetchUpstreamBuffer(targetUrl, sess, attempt, timeoutMs, cb) {
  var t0 = Date.now();
  try {
    var parsed = urlMod.parse(targetUrl);
    if (!isSafeOrigin(targetUrl)) return cb(new Error('blocked_target'), 403, null);
    var origHost = parsed.hostname;
    resolveHostWithDoh(origHost, function (_dohErr, resolvedIp) {
      var transport = parsed.protocol === 'https:' ? https : http;
      var hdrs = {
        'Host': parsed.host || origHost,
        'Content-Auth': sess.auth,
        'Content-License': sess.license,
        'User-Agent': sess.ua,
        'Connection': 'close'
      };
      var opts = {
        protocol: parsed.protocol,
        hostname: resolvedIp || origHost,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.path || '/',
        method: 'GET',
        headers: hdrs,
        rejectUnauthorized: false
      };
      if (parsed.protocol === 'https:') opts.servername = origHost;
      var done = false;
      var req = transport.request(opts, function (upRes) {
        var st = upRes.statusCode || 200;
        if ((st === 301 || st === 302 || st === 307 || st === 308) && upRes.headers && upRes.headers.location && attempt < 2) {
          done = true;
          upRes.resume();
          var nextUrl = urlMod.resolve(targetUrl, upRes.headers.location);
          return fetchUpstreamBuffer(nextUrl, sess, attempt + 1, timeoutMs, cb);
        }
        var chunks = [];
        upRes.on('data', function (c) { chunks.push(c); });
        upRes.on('error', function (uErr) {
          if (done) return;
          done = true;
          if (attempt < 1) return setTimeout(function () { fetchUpstreamBuffer(targetUrl, sess, attempt + 1, timeoutMs, cb); }, 150);
          cb(uErr, 0, null);
        });
        upRes.on('end', function () {
          if (done) return;
          done = true;
          try {
            var buf = Buffer.concat(chunks);
            cb(null, st, buf, Date.now() - t0);
          } catch (ce) {
            cb(ce, 0, null);
          }
        });
      });
      req.setTimeout(timeoutMs || 15000, function () {
        if (done) return;
        done = true;
        try { req.abort(); } catch (e) {}
        if (attempt < 1) return setTimeout(function () { fetchUpstreamBuffer(targetUrl, sess, attempt + 1, timeoutMs, cb); }, 150);
        cb(new Error('timeout_' + (timeoutMs || 15000)), 0, null);
      });
      req.on('error', function (err) {
        if (done) return;
        done = true;
        if (attempt < 1) return setTimeout(function () { fetchUpstreamBuffer(targetUrl, sess, attempt + 1, timeoutMs, cb); }, 150);
        cb(new Error('err_' + (err && (err.code || err.message) || 'net')), 0, null);
      });
      req.end();
    });
  } catch (ex) {
    cb(new Error('ex_' + String(ex && ex.message || ex)), 0, null);
  }
}

function evictSegCache() {
  while (segOrder.length > MAX_SEG_CACHE) {
    var old = segOrder.shift();
    if (segCache[old] && !segCache[old].pending) delete segCache[old];
  }
}

function prefetchSegment(absUrl, sess) {
  if (!absUrl || segCache[absUrl] || activeSegDownloads > 0) return;
  activeSegDownloads++;
  var entry = { buf: null, status: 0, err: null, pending: true, waiters: [], ts: Date.now() };
  segCache[absUrl] = entry;
  segOrder.push(absUrl);
  evictSegCache();
  fetchUpstreamBuffer(absUrl, sess, 0, 15000, function (err, status, buf, ms) {
    activeSegDownloads = Math.max(0, activeSegDownloads - 1);
    entry.pending = false;
    entry.status = status || 0;
    entry.err = err ? err.message : null;
    entry.buf = (status === 200 && buf && buf.length) ? buf : null;
    recordStat(entry.buf ? 'pf_ok' : 'pf_err', ms || 0, entry.buf ? entry.buf.length : 0, entry.buf ? '' : (entry.err || ('HTTP' + entry.status)));
    var w = entry.waiters.splice(0, entry.waiters.length);
    for (var i = 0; i < w.length; i++) {
      try { w[i](entry); } catch (e) {}
    }
    if (!entry.buf) delete segCache[absUrl];
  });
}

function rewriteM3u8(rawText, sid, baseUrl, sess) {
  var lines = String(rawText || '').replace(/\r/g, '').split('\n');
  var isMaster = /#EXT-X-STREAM-INF/i.test(rawText || '');
  var isEndlist = /#EXT-X-ENDLIST/i.test(rawText || '');
  if (isMaster || isEndlist) {
    if (isMaster) {
      // Idea 1: ordenar variantes #EXT-X-STREAM-INF de mayor BANDWIDTH a menor para que AVPlay abra directo en HD/FHD
      var mHeaders = [];
      var mVariants = [];
      for (var mi = 0; mi < lines.length; mi++) {
        var ml = lines[mi];
        var ms = ml.trim();
        if (!ms) continue;
        if (/^#EXT-X-STREAM-INF:/i.test(ms)) {
          var bwMatch = ms.match(/BANDWIDTH=(\d+)/i);
          var bwVal = bwMatch ? Number(bwMatch[1]) : 0;
          var nextUrl = '';
          while (mi + 1 < lines.length) {
            mi++;
            var cand = lines[mi].trim();
            if (!cand) continue;
            if (cand.charAt(0) === '#') { mHeaders.push(lines[mi]); continue; }
            var vAbs = urlMod.resolve(baseUrl, cand);
            var vEnc = b64uEnc(vAbs);
            nextUrl = /\.m3u8(\?|$)/i.test(vAbs)
              ? ('http://127.0.0.1:' + PORT + '/v/' + sid + '/' + vEnc + '.m3u8')
              : ('http://127.0.0.1:' + PORT + '/s/' + sid + '/' + vEnc + '.ts');
            break;
          }
          if (nextUrl) mVariants.push({ bw: bwVal, inf: ml, url: nextUrl });
        } else if (ms.charAt(0) === '#') {
          mHeaders.push(ml);
        } else {
          var fAbs = urlMod.resolve(baseUrl, ms);
          var fEnc = b64uEnc(fAbs);
          mHeaders.push(/\.m3u8(\?|$)/i.test(fAbs)
            ? ('http://127.0.0.1:' + PORT + '/v/' + sid + '/' + fEnc + '.m3u8')
            : ('http://127.0.0.1:' + PORT + '/s/' + sid + '/' + fEnc + '.ts'));
        }
      }
      if (mVariants.length > 1) {
        mVariants.sort(function (a, b) { return b.bw - a.bw; });
      }
      var outMaster = mHeaders.slice();
      for (var vi = 0; vi < mVariants.length; vi++) {
        outMaster.push(mVariants[vi].inf);
        outMaster.push(mVariants[vi].url);
      }
      return outMaster.join('\n') + '\n';
    }
    var outM = [];
    for (var ei = 0; ei < lines.length; ei++) {
      var el = lines[ei];
      var es = el.trim();
      if (!es || es.charAt(0) === '#') { outM.push(el); continue; }
      var mAbs = urlMod.resolve(baseUrl, es);
      var mEnc = b64uEnc(mAbs);
      if (/\.m3u8(\?|$)/i.test(mAbs)) outM.push('http://127.0.0.1:' + PORT + '/v/' + sid + '/' + mEnc + '.m3u8');
      else outM.push('http://127.0.0.1:' + PORT + '/s/' + sid + '/' + mEnc + '.ts');
    }
    return outM.join('\n') + '\n';
  }
  // Parsear playlist live en encabezado + pares (etiquetas del segmento, url)
  var headerLines = [];
  var entries = [];
  var pendingTags = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var s = line.trim();
    if (!s) continue;
    if (s.charAt(0) === '#') {
      if (/^#(EXTINF|EXT-X-BYTERANGE|EXT-X-DISCONTINUITY|EXT-X-PROGRAM-DATE-TIME|EXT-X-KEY)/i.test(s) || entries.length > 0) {
        pendingTags.push(line);
      } else {
        headerLines.push(line);
      }
    } else {
      var absUrl = urlMod.resolve(baseUrl, s);
      var enc = b64uEnc(absUrl);
      var localUrl = /\.m3u8(\?|$)/i.test(absUrl)
        ? ('http://127.0.0.1:' + PORT + '/v/' + sid + '/' + enc + '.m3u8')
        : ('http://127.0.0.1:' + PORT + '/s/' + sid + '/' + enc + '.ts');
      entries.push({ tags: pendingTags, localUrl: localUrl, absUrl: absUrl });
      pendingTags = [];
    }
  }
  // Mantener todos los segmentos intactos (el origen borra los mas viejos rapido -> evita 404)
  // y pre-descargar el segmento mas nuevo en RAM estrictamente 1 a la vez (cero estrangulamiento 256k).
  var out = headerLines.slice();
  for (var k = 0; k < entries.length; k++) {
    for (var t = 0; t < entries[k].tags.length; t++) out.push(entries[k].tags[t]);
    out.push(entries[k].localUrl);
  }
  if (sess && entries.length && activeSegDownloads === 0) {
    var targetPf = entries[entries.length - 1] && entries[entries.length - 1].absUrl;
    if (targetPf && !segCache[targetPf]) prefetchSegment(targetPf, sess);
  }
  return out.join('\n') + '\n';
}

function serveSegment(targetUrl, sess, clientRes) {
  var t0 = Date.now();
  var cached = segCache[targetUrl];
  if (cached) {
    if (cached.buf) {
      var b = cached.buf;
      delete segCache[targetUrl];
      recordStat('s_hit', Date.now() - t0, b.length, '');
      clientRes.writeHead(200, {
        'Content-Type': 'video/mp2t',
        'Cache-Control': 'no-store',
        'Content-Length': b.length,
        'Access-Control-Allow-Origin': '*'
      });
      clientRes.end(b);
      return;
    }
    if (cached.pending) {
      cached.waiters.push(function (entry) {
        if (clientRes.headersSent) return;
        if (entry.buf) {
          var wb = entry.buf;
          delete segCache[targetUrl];
          recordStat('s_wait_hit', Date.now() - t0, wb.length, '');
          clientRes.writeHead(200, {
            'Content-Type': 'video/mp2t',
            'Cache-Control': 'no-store',
            'Content-Length': wb.length,
            'Access-Control-Allow-Origin': '*'
          });
          clientRes.end(wb);
        } else {
          sendJson(clientRes, 502, { ok: false, status: entry.status || 0, error: entry.err || 'pf_fail' });
        }
      });
      return;
    }
  }
  fetchUpstreamBuffer(targetUrl, sess, 0, 15000, function (err, status, buf, ms) {
    if (clientRes.headersSent) return;
    if (err || status !== 200 || !buf || !buf.length) {
      recordStat('s_err', ms || (Date.now() - t0), 0, err ? err.message : ('HTTP' + status));
      return sendJson(clientRes, 502, { ok: false, status: status || 0, error: err ? err.message : 'empty' });
    }
    recordStat('s_ok', ms || (Date.now() - t0), buf.length, '');
    clientRes.writeHead(200, {
      'Content-Type': 'video/mp2t',
      'Cache-Control': 'no-store',
      'Content-Length': buf.length,
      'Access-Control-Allow-Origin': '*'
    });
    clientRes.end(buf);
  });
}

function handleOpen(req, res) {
  var chunks = [];
  var total = 0;
  req.on('data', function (c) {
    total += c.length;
    if (total <= 65536) chunks.push(c);
  });
  req.on('end', function () {
    var data;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) {
      return sendJson(res, 400, { ok: false, error: 'bad_json' });
    }
    if (!isSafeOrigin(data.origin) || !data.mediaCode || !data.auth || !data.license) {
      return sendJson(res, 400, { ok: false, error: 'invalid_params' });
    }
    var sid = putSession(data.origin, data.mediaCode, data.auth, data.license, data.ua);
    var s = sessions[sid];
    sendJson(res, 200, {
      ok: true,
      sid: sid,
      playlistUrl: 'http://127.0.0.1:' + PORT + '/m/' + sid + '/' + s.mediaCode + '.m3u8'
    });
  });
}

function performGenericFetch(targetUrl, method, reqHeaders, bodyBuf, timeoutMs, redirectsLeft, cb) {
  var t0 = Date.now();
  try {
    if (!isSafeOrigin(targetUrl)) return cb(new Error('blocked_target'), 403, {}, [], '', 0);
    var parsed = urlMod.parse(targetUrl);
    var transport = parsed.protocol === 'https:' ? https : http;
    var hdrs = {};
    if (reqHeaders && typeof reqHeaders === 'object') {
      var hks = Object.keys(reqHeaders);
      for (var i = 0; i < hks.length; i++) {
        var k = hks[i];
        var lk = String(k).toLowerCase();
        if (lk === 'host' || lk === 'content-length') continue;
        if (reqHeaders[k] !== undefined && reqHeaders[k] !== null) hdrs[k] = String(reqHeaders[k]);
      }
    }
    if (!hdrs['Connection'] && !hdrs['connection']) hdrs['Connection'] = 'close';
    if (bodyBuf && bodyBuf.length > 0) hdrs['Content-Length'] = bodyBuf.length;
    var origHost = parsed.hostname;
    var rwk2 = Object.keys(rulesUrlRewrites);
    for (var ri2 = 0; ri2 < rwk2.length; ri2++) {
      if (targetUrl.indexOf(rwk2[ri2]) !== -1) {
        targetUrl = targetUrl.replace(rwk2[ri2], rulesUrlRewrites[rwk2[ri2]]);
        parsed = urlMod.parse(targetUrl);
        origHost = parsed.hostname;
        break;
      }
    }
    var extraMap2 = rulesExtraHeaders[String(origHost || '').toLowerCase()];
    if (extraMap2) {
      var ek2 = Object.keys(extraMap2);
      for (var ej2 = 0; ej2 < ek2.length; ej2++) {
        if (!hdrs[ek2[ej2]]) hdrs[ek2[ej2]] = String(extraMap2[ek2[ej2]]);
      }
    }
    hdrs['Host'] = parsed.host || origHost;
    resolveHostWithDoh(origHost, function (_dohErr, resolvedIp) {
      var opts = {
        protocol: parsed.protocol,
        hostname: resolvedIp || origHost,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.path || '/',
        method: method || 'GET',
        headers: hdrs,
        rejectUnauthorized: false
      };
      if (parsed.protocol === 'https:') opts.servername = origHost;
      var done = false;
      var MAX_FETCH_BYTES = 4 * 1024 * 1024;
      var req = transport.request(opts, function (upRes) {
        var st = upRes.statusCode || 200;
        if ((st === 301 || st === 302 || st === 303 || st === 307 || st === 308) && upRes.headers && upRes.headers.location && redirectsLeft > 0) {
          done = true;
          upRes.resume();
          var nextUrl = urlMod.resolve(targetUrl, upRes.headers.location);
          var nextMethod = (st === 303 || ((st === 301 || st === 302) && method === 'POST')) ? 'GET' : method;
          var nextBody = nextMethod === 'GET' ? null : bodyBuf;
          return performGenericFetch(nextUrl, nextMethod, reqHeaders, nextBody, timeoutMs, redirectsLeft - 1, cb);
        }
        var chunks = [];
        var size = 0;
        upRes.on('data', function (c) {
          if (done) return;
          size += c.length;
          if (size > MAX_FETCH_BYTES) {
            done = true;
            try { req.abort(); } catch (e) {}
            return cb(new Error('response_too_large'), 413, {}, [], '', Date.now() - t0);
          }
          chunks.push(c);
        });
        upRes.on('error', function (uErr) {
          if (done) return;
          done = true;
          cb(uErr, 0, {}, [], '', Date.now() - t0);
        });
        upRes.on('end', function () {
          if (done) return;
          done = true;
          var outText = '';
          try { outText = Buffer.concat(chunks).toString('utf8'); } catch (e) { outText = ''; }
          var outHdrs = {};
          var rawSetCookie = [];
          if (upRes.headers) {
            var rks = Object.keys(upRes.headers);
            for (var j = 0; j < rks.length; j++) {
              var rk = rks[j];
              if (rk.toLowerCase() === 'set-cookie') {
                var sc = upRes.headers[rk];
                rawSetCookie = Array.isArray(sc) ? sc : (sc ? [String(sc)] : []);
              } else {
                outHdrs[rk.toLowerCase()] = String(upRes.headers[rk]);
              }
            }
          }
          cb(null, st, outHdrs, rawSetCookie, outText, Date.now() - t0);
        });
      });
      req.setTimeout(timeoutMs || 10000, function () {
        if (done) return;
        done = true;
        try { req.abort(); } catch (e) {}
        cb(new Error('timeout_' + (timeoutMs || 10000)), 0, {}, [], '', Date.now() - t0);
      });
      req.on('error', function (err) {
        if (done) return;
        if (parsed.protocol === 'https:' && isTlsHandshakeErr(err)) {
          recordStat('tls13_fb', Date.now() - t0, 0, origHost.slice(0, 28));
          return tls13HttpRequest({
            host: origHost,
            ip: resolvedIp || origHost,
            port: Number(parsed.port) || 443,
            method: method || 'GET',
            path: parsed.path || '/',
            headers: hdrs,
            body: bodyBuf,
            timeoutMs: timeoutMs || 12000
          }, function (tErr, tRes) {
            if (done) return;
            done = true;
            if (tErr || !tRes) return cb(new Error('tls13_' + (tErr && tErr.message || 'err')), 0, {}, [], '', Date.now() - t0);
            if ((tRes.status === 301 || tRes.status === 302 || tRes.status === 303 || tRes.status === 307 || tRes.status === 308) && tRes.headers && tRes.headers.location && redirectsLeft > 0) {
              var nextUrl2 = urlMod.resolve(targetUrl, tRes.headers.location);
              var nextMethod2 = (tRes.status === 303 || ((tRes.status === 301 || tRes.status === 302) && method === 'POST')) ? 'GET' : method;
              return performGenericFetch(nextUrl2, nextMethod2, reqHeaders, nextMethod2 === 'GET' ? null : bodyBuf, timeoutMs, redirectsLeft - 1, cb);
            }
            cb(null, tRes.status || 200, tRes.headers || {}, [], tRes.body ? tRes.body.toString('utf8') : '', Date.now() - t0);
          });
        }
        done = true;
        cb(new Error('net_' + (err && (err.code || err.message) || 'err')), 0, {}, [], '', Date.now() - t0);
      });
      if (bodyBuf && bodyBuf.length > 0) req.write(bodyBuf);
      req.end();
    });
  } catch (ex) {
    cb(new Error('ex_' + String(ex && ex.message || ex)), 0, {}, [], '', Date.now() - t0);
  }
}

function handleFetch(req, res) {
  var chunks = [];
  var total = 0;
  var MAX_REQ_BYTES = 1024 * 1024;
  req.on('data', function (c) {
    total += c.length;
    if (total <= MAX_REQ_BYTES) chunks.push(c);
  });
  req.on('end', function () {
    if (total > MAX_REQ_BYTES) return sendJson(res, 413, { ok: false, error: 'req_too_large' });
    var data;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) {
      return sendJson(res, 400, { ok: false, error: 'bad_json' });
    }
    var targetUrl = String(data.url || '').trim();
    if (!isSafeOrigin(targetUrl)) return sendJson(res, 403, { ok: false, error: 'blocked_target' });
    var method = String(data.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'POST' && method !== 'HEAD' && method !== 'PUT') method = 'GET';
    var timeoutMs = Math.min(20000, Math.max(2000, Number(data.timeoutMs) || 10000));
    var followRedirects = data.followRedirects === false ? 0 : 3;
    var bodyBuf = null;
    if (typeof data.body === 'string' && data.body.length > 0) {
      bodyBuf = makeBuf(data.body, 'utf8');
    }
    performGenericFetch(targetUrl, method, data.headers || {}, bodyBuf, timeoutMs, followRedirects, function (err, status, headers, setCookie, bodyText, ms) {
      if (err) {
        recordStat('f_err', ms || 0, 0, err.message);
        return sendJson(res, 502, { ok: false, status: status || 0, error: err.message, ms: ms || 0 });
      }
      recordStat('f_ok', ms || 0, bodyText ? bodyText.length : 0, String(status));
      sendJson(res, 200, {
        ok: true,
        status: status,
        headers: headers,
        setCookie: setCookie,
        body: bodyText,
        ms: ms || 0
      });
    });
  });
}

function handleSysInfo(res) {
  var errs = [];
  var cpus = [];
  try {
    if (os && typeof os.cpus === 'function') cpus = os.cpus() || [];
  } catch (e) { errs.push('cpus:' + String(e && e.message || e).slice(0, 40)); }
  var totalMb = 0;
  var freeMb = 0;
  if (fs && typeof fs.readFileSync === 'function') {
    try {
      var mi = fs.readFileSync('/proc/meminfo', 'utf8');
      var mt = mi.match(/MemTotal:\s+(\d+)\s+kB/);
      var ma = mi.match(/MemAvailable:\s+(\d+)\s+kB/) || mi.match(/MemFree:\s+(\d+)\s+kB/);
      if (mt) totalMb = Math.round(Number(mt[1]) / 1024);
      if (ma) freeMb = Math.round(Number(ma[1]) / 1024);
    } catch (e) { errs.push('meminfo:' + String(e && e.message || e).slice(0, 40)); }
  }
  if (!totalMb) {
    try {
      if (os && typeof os.totalmem === 'function') totalMb = Math.round(os.totalmem() / 1048576) || 0;
    } catch (e) { errs.push('tot:' + String(e && e.message || e).slice(0, 40)); }
  }
  if (!freeMb) {
    try {
      if (os && typeof os.freemem === 'function') freeMb = Math.round(os.freemem() / 1048576) || 0;
    } catch (e) { errs.push('free:' + String(e && e.message || e).slice(0, 40)); }
  }
  var rssMb = 0;
  var pssMb = 0;
  try {
    var memU = (process && typeof process.memoryUsage === 'function') ? process.memoryUsage() : null;
    if (memU && memU.rss) rssMb = Math.round(memU.rss / 1048576) || 0;
  } catch (e) { errs.push('rss:' + String(e && e.message || e).slice(0, 40)); }
  if (!rssMb && fs && typeof fs.readFileSync === 'function') {
    try {
      var stTxt = fs.readFileSync('/proc/self/status', 'utf8');
      var mRss = stTxt.match(/VmRSS:\s+(\d+)\s+kB/);
      if (mRss) rssMb = Number((Number(mRss[1]) / 1024).toFixed(1));
    } catch (_) {}
  }
  if (fs && typeof fs.readFileSync === 'function') {
    try {
      var srTxt = fs.readFileSync('/proc/self/smaps_rollup', 'utf8');
      var mPss = srTxt.match(/Pss:\s+(\d+)\s+kB/);
      if (mPss) pssMb = Number((Number(mPss[1]) / 1024).toFixed(1));
    } catch (_) {}
  }
  var segCacheBytes = 0;
  var segCacheCount = 0;
  try {
    for (var sk in segCache) {
      if (segCache[sk] && segCache[sk].buf && segCache[sk].buf.length) {
        segCacheBytes += segCache[sk].buf.length;
        segCacheCount++;
      }
    }
  } catch (_) {}
  var segCacheMb = Number((segCacheBytes / 1048576).toFixed(1));
  if (freeMb > 0) {
    if (!ramPeakFreeMb || freeMb > ramPeakFreeMb) ramPeakFreeMb = freeMb;
    if (!ramMinFreeMb || freeMb < ramMinFreeMb) ramMinFreeMb = freeMb;
  }
  var sessionDeltaMb = (ramPeakFreeMb > 0 && freeMb > 0) ? Math.max(0, ramPeakFreeMb - freeMb) : 0;
  var ramUsedMb = (totalMb > 0 && freeMb >= 0) ? Math.max(0, totalMb - freeMb) : 0;
  var load1m = 0;
  try {
    var loads = (os && typeof os.loadavg === 'function') ? (os.loadavg() || []) : [];
    if (loads.length && typeof loads[0] === 'number' && !isNaN(loads[0])) load1m = Number(loads[0].toFixed(2));
  } catch (e) { errs.push('load:' + String(e && e.message || e).slice(0, 40)); }
  var archStr = '';
  try { if (os && typeof os.arch === 'function') archStr = String(os.arch() || ''); } catch (_) {}
  var platStr = '';
  try { if (os && typeof os.platform === 'function') platStr = String(os.platform() || ''); } catch (_) {}
  var hostMeta = (global && global.__XE_PROXY_HOST__ && typeof global.__XE_PROXY_HOST__.getHealthMeta === 'function')
    ? global.__XE_PROXY_HOST__.getHealthMeta(PROXY_VER) : null;
  sendJson(res, 200, {
    ok: true,
    ver: PROXY_VER,
    otaMode: hostMeta ? (hostMeta.otaMode || 'base') : 'base',
    otaRev: hostMeta ? Number(hostMeta.otaRev || 0) : 0,
    arch: archStr,
    platform: platStr,
    ramTotalMb: totalMb,
    ramFreeMb: freeMb,
    ramUsedMb: ramUsedMb,
    ramPeakFreeMb: ramPeakFreeMb,
    ramMinFreeMb: ramMinFreeMb,
    sessionDeltaMb: sessionDeltaMb,
    proxyRssMb: rssMb,
    proxyPssMb: pssMb,
    segCacheMb: segCacheMb,
    segCacheCount: segCacheCount,
    cpuCores: Array.isArray(cpus) ? cpus.length : 0,
    cpuModel: (cpus && cpus[0] && cpus[0].model) ? String(cpus[0].model).trim() : '',
    cpuSpeedMhz: (cpus && cpus[0] && cpus[0].speed) ? Number(cpus[0].speed) : 0,
    load1m: load1m,
    errs: errs.length ? errs : undefined
  });
}

function parseQueryStr(qStr) {
  var out = {};
  if (!qStr) return out;
  var parts = String(qStr).replace(/^\?/, '').split('&');
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var eq = parts[i].indexOf('=');
    var k = eq === -1 ? parts[i] : parts[i].slice(0, eq);
    var v = eq === -1 ? '' : parts[i].slice(eq + 1);
    try { out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); }
    catch (e) { out[k] = v; }
  }
  return out;
}

function isSafePipeHost(parsed) {
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) return false;
  var h = String(parsed.hostname || '').toLowerCase();
  if (!h || h === 'localhost' || h === '0.0.0.0' || h === '::1' || h === '[::1]') return false;
  if (/^127\./.test(h) || /^169\.254\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h)) return false;
  return true;
}

function buildPipeHref(absUrl, q) {
  var u = 'http://127.0.0.1:' + PORT + '/stream-proxy?url=' + encodeURIComponent(absUrl);
  if (q.referer) u += '&referer=' + encodeURIComponent(q.referer);
  if (q.ua) u += '&ua=' + encodeURIComponent(q.ua);
  if (q.auth) u += '&auth=' + encodeURIComponent(q.auth);
  if (q.license) u += '&license=' + encodeURIComponent(q.license);
  if (q.pulsera) u += '&pulsera=' + encodeURIComponent(q.pulsera);
  return u;
}

function rewritePipeM3u8(text, baseUrl, needsSegProxy, q) {
  var lines = String(text || '').split(/\r?\n/);
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var trimmed = line.trim();
    if (!trimmed) { out.push(line); continue; }
    if (trimmed.charAt(0) === '#') {
      if (trimmed.indexOf('URI="') !== -1) {
        line = line.replace(/URI="([^"]+)"/g, function (_m, uriVal) {
          return 'URI="' + buildPipeHref(urlMod.resolve(baseUrl, uriVal), q) + '"';
        });
      }
      out.push(line);
      continue;
    }
    var abs = urlMod.resolve(baseUrl, trimmed);
    var isSub = /\.m3u8(?=([?#]|$))/i.test(abs);
    out.push((isSub || needsSegProxy) ? buildPipeHref(abs, q) : abs);
  }
  return out.join('\n');
}

function handleStreamProxy(req, res, parsedReq) {
  var q = parseQueryStr(parsedReq.query || '');
  var targetUrl = String(q.url || '');
  if (!targetUrl) return sendJson(res, 400, { ok: false, error: 'missing_url' });
  var needsSegProxy = !!(q.referer || q.auth || q.license || q.pulsera || q.seg === '1');
  function buildPipeHeaders() {
    var h = { 'User-Agent': q.ua || 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36' };
    if (q.referer) {
      h['Referer'] = q.referer;
      var rp = urlMod.parse(q.referer);
      if (rp && rp.protocol && rp.host) h['Origin'] = rp.protocol + '//' + rp.host;
    }
    if (q.auth) h['Content-Auth'] = q.auth;
    if (q.license) h['Content-License'] = q.license;
    if (q.auth && q.license) {
      h['App'] = 'com.android.msandroid';
      h['App-Version'] = '49920';
    }
    if (q.pulsera) h['X-Pulsera'] = q.pulsera;
    if (req.headers && req.headers['range']) h['Range'] = req.headers['range'];
    return h;
  }
  function hop(curUrl, hopsLeft) {
    var parsed = urlMod.parse(curUrl);
    if (!isSafePipeHost(parsed)) return sendJson(res, 403, { ok: false, error: 'forbidden_host' });
    var isHttps = parsed.protocol === 'https:';
    var tr = isHttps ? https : http;
    resolveHostWithDoh(parsed.hostname, function (dohErr, resolvedIp) {
      var finished = false;
      var pipeHdrs = buildPipeHeaders();
      if (parsed.host) pipeHdrs['Host'] = parsed.host;
      var reqOpts = {
        protocol: parsed.protocol,
        hostname: (!dohErr && resolvedIp) ? resolvedIp : parsed.hostname,
        port: parsed.port || (isHttps ? 443 : 80),
        path: parsed.path || '/',
        method: req.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: pipeHdrs,
        rejectUnauthorized: false
      };
      if (isHttps) reqOpts.servername = parsed.hostname;
      var outReq = tr.request(reqOpts, function (upRes) {
      var code = upRes.statusCode || 502;
      if ((code === 301 || code === 302 || code === 303 || code === 307 || code === 308) && upRes.headers.location && hopsLeft > 0) {
        upRes.resume();
        return hop(urlMod.resolve(curUrl, upRes.headers.location), hopsLeft - 1);
      }
      var ct = String(upRes.headers['content-type'] || '');
      var isM3u8 = code >= 200 && code < 300 && req.method !== 'HEAD' &&
        (/\.m3u8(?=([?#]|$))/i.test(curUrl) || ct.toLowerCase().indexOf('mpegurl') !== -1);
      if (isM3u8) {
        var mc = [], ms = 0;
        upRes.on('data', function (c) {
          if (finished) return;
          ms += c.length;
          if (ms > 1048576) { finished = true; outReq.abort(); sendJson(res, 502, { ok: false, error: 'm3u8_too_large' }); return; }
          mc.push(c);
        });
        upRes.on('end', function () {
          if (finished) return;
          finished = true;
          var rw = rewritePipeM3u8(Buffer.concat(mc).toString('utf8'), curUrl, needsSegProxy, q);
          var ob = makeBuf(rw, 'utf8');
          res.writeHead(200, {
            'Content-Type': ct || 'application/vnd.apple.mpegurl',
            'Content-Length': ob.length,
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*'
          });
          res.end(ob);
        });
        return;
      }
      var outCt = ct || 'application/octet-stream';
      if (q.seg === '1' && /javascript|text\/plain|image\/|octet-stream/i.test(outCt) && /\.(js|txt|image|woff2?|jpg|png)(\?|$)/i.test(curUrl)) {
        outCt = 'video/MP2T';
      }
      var ph = {
        'Content-Type': outCt,
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges'
      };
      if (upRes.headers['content-length']) ph['Content-Length'] = upRes.headers['content-length'];
      if (upRes.headers['content-range']) ph['Content-Range'] = upRes.headers['content-range'];
      if (upRes.headers['accept-ranges']) ph['Accept-Ranges'] = upRes.headers['accept-ranges'];
      res.writeHead(code, ph);
      if (req.method === 'HEAD') { upRes.resume(); res.end(); return; }
      upRes.pipe(res);
      res.on('close', function () { if (!finished) { finished = true; try { outReq.abort(); } catch (e) {} } });
      upRes.on('end', function () { finished = true; });
    });
      outReq.setTimeout(25000, function () {
        if (finished) return;
        finished = true;
        outReq.abort();
        if (!res.headersSent) sendJson(res, 504, { ok: false, error: 'pipe_timeout' });
        else try { res.end(); } catch (e) {}
      });
      outReq.on('error', function (upErr) {
        if (finished) return;
        if (parsed.protocol === 'https:' && !res.headersSent && isTlsHandshakeErr(upErr)) {
          recordStat('sp_tls13', 0, 0, String(parsed.hostname || '').slice(0, 28));
          return tls13HttpRequest({
            host: parsed.hostname,
            ip: resolvedIp || parsed.hostname,
            port: Number(parsed.port) || 443,
            method: req.method === 'HEAD' ? 'HEAD' : 'GET',
            path: parsed.path || '/',
            headers: buildPipeHeaders(),
            timeoutMs: 18000
          }, function (tErr, tRes) {
            if (finished) return;
            finished = true;
            if (tErr || !tRes) {
              if (!res.headersSent) sendJson(res, 502, { ok: false, error: 'tls13_' + String(tErr && tErr.message || 'err') });
              return;
            }
            if ((tRes.status === 301 || tRes.status === 302 || tRes.status === 303 || tRes.status === 307 || tRes.status === 308) && tRes.headers && tRes.headers.location && hopsLeft > 0) {
              return hop(urlMod.resolve(curUrl, tRes.headers.location), hopsLeft - 1);
            }
            var ct2 = String((tRes.headers && tRes.headers['content-type']) || 'application/octet-stream');
            var bodyOut = tRes.body || allocBuf(0);
            if (req.method !== 'HEAD' && tRes.status === 200 && (/mpegurl/i.test(ct2) || /\.m3u8(?=([?#]|$))/i.test(curUrl))) {
              var txt2 = bodyOut.toString('utf8');
              if (txt2.trim().indexOf('#EXTM3U') === 0) {
                bodyOut = makeBuf(rewritePipeM3u8(txt2, curUrl, needsSegProxy, q), 'utf8');
                ct2 = 'application/vnd.apple.mpegurl; charset=utf-8';
              }
            }
            res.writeHead(tRes.status || 200, {
              'Content-Type': ct2,
              'Content-Length': bodyOut.length,
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'no-store'
            });
            res.end(req.method === 'HEAD' ? undefined : bodyOut);
          });
        }
        finished = true;
        if (!res.headersSent) sendJson(res, 502, { ok: false, error: String(upErr && upErr.message || upErr) });
        else try { res.end(); } catch (e) {}
      });
      outReq.end();
    });
  }
  hop(targetUrl, 5);
}

/* ==================== SEAMLESS LIVE PROTOTYPE (ver 7, opt-in) ==================== */
var PTS_MOD = 8589934592; // 2^33
var PTS_HALF = 4294967296; // 2^32
var SEAMLESS_COOLDOWN_MS = 60000; // 60s cooldown por origen al fallar
var seamlessSessions = Object.create(null);
var seamlessOriginHealth = Object.create(null); // originKey -> { score, fails, cooldownUntil, lastReason }

function getOriginHealthKey(rawUrl) {
  try {
    var p = urlMod.parse(String(rawUrl || ''));
    return String(p.hostname || '').toLowerCase() + ':' + String(p.port || (p.protocol === 'https:' ? 443 : 80));
  } catch (e) { return 'unknown'; }
}

function getOriginHealth(rawUrl) {
  var k = getOriginHealthKey(rawUrl);
  if (!seamlessOriginHealth[k]) {
    seamlessOriginHealth[k] = { score: 0, fails: 0, cooldownUntil: 0, lastReason: '' };
  }
  return seamlessOriginHealth[k];
}

function penalizeOrigin(rawUrl, reason, pts) {
  var h = getOriginHealth(rawUrl);
  h.fails++;
  h.score = Math.min(300, h.score + (Number(pts) || 30));
  h.cooldownUntil = Date.now() + SEAMLESS_COOLDOWN_MS;
  h.lastReason = String(reason || 'err').slice(0, 32);
}

function rewardOrigin(rawUrl) {
  var h = getOriginHealth(rawUrl);
  if (h.score > 0) h.score = Math.max(0, h.score - 4);
  if (Date.now() >= h.cooldownUntil && h.fails > 0) h.fails = Math.max(0, h.fails - 1);
}

function rankSeamlessCandidates(sess, excludeIdx, includeExcludedAtEnd) {
  var now = Date.now();
  var items = [];
  for (var i = 0; i < sess.sources.length; i++) {
    if (i === excludeIdx) continue;
    var h = getOriginHealth(sess.sources[i].url);
    var inCd = now < h.cooldownUntil;
    items.push({ idx: i, inCd: inCd ? 1 : 0, score: h.score, cdLeft: inCd ? (h.cooldownUntil - now) : 0 });
  }
  items.sort(function (a, b) {
    if (a.inCd !== b.inCd) return a.inCd - b.inCd;
    if (a.score !== b.score) return a.score - b.score;
    if (a.cdLeft !== b.cdLeft) return a.cdLeft - b.cdLeft;
    return a.idx - b.idx;
  });
  var out = [];
  for (var j = 0; j < items.length; j++) out.push(items[j].idx);
  if (includeExcludedAtEnd && excludeIdx >= 0 && excludeIdx < sess.sources.length) out.push(excludeIdx);
  return out;
}

function getOriginHealthSummary(sources) {
  var now = Date.now();
  var out = [];
  for (var i = 0; i < sources.length; i++) {
    var h = getOriginHealth(sources[i].url);
    out.push({
      label: sources[i].label,
      score: h.score,
      fails: h.fails,
      cooldownLeftSec: now < h.cooldownUntil ? Math.ceil((h.cooldownUntil - now) / 1000) : 0
    });
  }
  return out;
}

function getProxyRssMb() {
  try {
    var m = process && typeof process.memoryUsage === 'function' ? process.memoryUsage() : null;
    return m && m.rss ? Math.round(m.rss / 1048576) : 0;
  } catch (e) { return 0; }
}

function ptsDiffSec(ptsA, ptsB) {
  if (ptsA === null || ptsA === undefined || ptsB === null || ptsB === undefined) return NaN;
  var d = (ptsA - ptsB) % PTS_MOD;
  if (d < -PTS_HALF) d += PTS_MOD;
  if (d >= PTS_HALF) d -= PTS_MOD;
  return d / 90000;
}

function addPtsTicks(pts, durSec) {
  var ticks = Math.round((Number(durSec) || 0) * 90000);
  var out = (pts + ticks) % PTS_MOD;
  return out < 0 ? out + PTS_MOD : out;
}

function decodePts33(buf, off) {
  if (off + 5 > buf.length) return null;
  var b0 = buf[off], b1 = buf[off + 1], b2 = buf[off + 2], b3 = buf[off + 3], b4 = buf[off + 4];
  // 33 bits: [32..30] in b0[3..1], [29..22] in b1, [21..15] in b2[7..1], [14..7] in b3, [6..0] in b4[7..1]
  var hi = (b0 & 0x0E) * 536870912; // << 29 (safe in IEEE-754)
  var lo = (((b1 << 22) >>> 0) + ((b2 & 0xFE) << 14) + (b3 << 7) + ((b4 & 0xFE) >>> 1));
  return hi + lo;
}

function findH264SpsHash(buf, maxScan) {
  var lim = Math.min(buf.length - 8, maxScan || 65536);
  for (var i = 0; i < lim; i++) {
    if (buf[i] === 0 && buf[i + 1] === 0) {
      var nOff = -1;
      if (buf[i + 2] === 1) nOff = i + 3;
      else if (buf[i + 2] === 0 && buf[i + 3] === 1) nOff = i + 4;
      if (nOff > 0 && nOff + 4 < buf.length && ((buf[nOff] & 0x1F) === 7)) {
        // profile_idc, constraint_flags, level_idc + 12 bytes of SPS
        var end = Math.min(buf.length, nOff + 16);
        var h = 2166136261;
        for (var j = nOff; j < end; j++) {
          h ^= buf[j];
          h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
        }
        return h.toString(16);
      }
    }
  }
  return '';
}

function inspectTsSegment(buf) {
  if (!buf || buf.length < 376) return { ok: false, vPts: null, aPts: null, profile: '' };
  var startOff = 0;
  for (var s = 0; s < Math.min(buf.length - 376, 512); s++) {
    if (buf[s] === 0x47 && buf[s + 188] === 0x47) { startOff = s; break; }
  }
  var pmtPid = -1, vPid = -1, aPid = -1, vType = 0, aType = 0;
  var vPts = null, aPts = null;
  var maxPkts = Math.min(Math.floor((buf.length - startOff) / 188), 2500);

  for (var p = 0; p < maxPkts; p++) {
    var o = startOff + p * 188;
    if (buf[o] !== 0x47) continue;
    var pusi = (buf[o + 1] & 0x40) !== 0;
    var pid = ((buf[o + 1] & 0x1F) << 8) | buf[o + 2];
    var afc = (buf[o + 3] >> 4) & 0x03;
    if (afc === 0 || afc === 2) continue; // no payload
    var payOff = o + 4;
    if (afc === 3) {
      var afLen = buf[payOff];
      payOff += 1 + afLen;
    }
    if (payOff >= o + 188) continue;

    if (pid === 0 && pusi && pmtPid < 0) {
      var ptr = buf[payOff];
      var sec = payOff + 1 + ptr;
      if (sec + 12 < o + 188 && buf[sec] === 0x00) {
        var secLen = ((buf[sec + 1] & 0x0F) << 8) | buf[sec + 2];
        var secEnd = Math.min(o + 188, sec + 3 + secLen - 4);
        for (var idx = sec + 8; idx + 4 <= secEnd; idx += 4) {
          var progNum = (buf[idx] << 8) | buf[idx + 1];
          if (progNum !== 0) {
            pmtPid = ((buf[idx + 2] & 0x1F) << 8) | buf[idx + 3];
            break;
          }
        }
      }
    } else if (pid === pmtPid && pusi && vPid < 0) {
      var ptr2 = buf[payOff];
      var sec2 = payOff + 1 + ptr2;
      if (sec2 + 12 < o + 188 && buf[sec2] === 0x02) {
        var secLen2 = ((buf[sec2 + 1] & 0x0F) << 8) | buf[sec2 + 2];
        var progInfoLen = ((buf[sec2 + 10] & 0x0F) << 8) | buf[sec2 + 11];
        var pos = sec2 + 12 + progInfoLen;
        var end2 = Math.min(o + 188, sec2 + 3 + secLen2 - 4);
        while (pos + 5 <= end2) {
          var st = buf[pos];
          var ePid = ((buf[pos + 1] & 0x1F) << 8) | buf[pos + 2];
          var esInfoLen = ((buf[pos + 3] & 0x0F) << 8) | buf[pos + 4];
          if ((st === 0x1B || st === 0x24 || st === 0x02) && vPid < 0) {
            vPid = ePid; vType = st;
          } else if ((st === 0x0F || st === 0x03 || st === 0x04 || st === 0x81 || st === 0x87 || st === 0x06) && aPid < 0) {
            aPid = ePid; aType = st;
          }
          pos += 5 + esInfoLen;
        }
      }
    } else if (pusi && (pid === vPid || pid === aPid)) {
      if (payOff + 14 <= o + 188 && buf[payOff] === 0x00 && buf[payOff + 1] === 0x00 && buf[payOff + 2] === 0x01) {
        var flags = buf[payOff + 7];
        if ((flags & 0x80) !== 0) {
          var ptsVal = decodePts33(buf, payOff + 9);
          if (ptsVal !== null) {
            if (pid === vPid && vPts === null) vPts = ptsVal;
            if (pid === aPid && aPts === null) aPts = ptsVal;
          }
        }
      }
    }
    if (vPts !== null && (aPid < 0 || aPts !== null)) break;
  }

  // Fallback si PAT/PMT no aparecieron antes del primer PES
  if (vPts === null) {
    for (var p2 = 0; p2 < Math.min(maxPkts, 1200); p2++) {
      var o2 = startOff + p2 * 188;
      if (buf[o2] !== 0x47 || !(buf[o2 + 1] & 0x40)) continue;
      var afc2 = (buf[o2 + 3] >> 4) & 0x03;
      if (afc2 === 0 || afc2 === 2) continue;
      var po2 = o2 + 4 + (afc2 === 3 ? (1 + buf[o2 + 4]) : 0);
      if (po2 + 14 <= o2 + 188 && buf[po2] === 0 && buf[po2 + 1] === 0 && buf[po2 + 2] === 1) {
        var sidByte = buf[po2 + 3];
        if (sidByte >= 0xE0 && sidByte <= 0xEF && (buf[po2 + 7] & 0x80)) {
          vPts = decodePts33(buf, po2 + 9);
          if (vPts !== null) break;
        }
      }
    }
  }

  var spsH = (vType === 0x1B || vType === 0) ? findH264SpsHash(buf, 65536) : '';
  var profile = (vType ? vType.toString(16) : 'v') + ':' + (aType ? aType.toString(16) : 'a') + (spsH ? (':' + spsH) : '');
  return { ok: vPts !== null, vPts: vPts, aPts: aPts, vType: vType, aType: aType, profile: profile };
}

function parseSeamlessM3u8(txt, baseUrl) {
  var lines = String(txt || '').replace(/\r/g, '').split('\n');
  var master = null, targetDur = 5, mediaSeq = 0, curDur = 5;
  var segs = [];
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i].trim();
    if (!l) continue;
    if (l.indexOf('#EXT-X-STREAM-INF:') === 0) {
      for (var j = i + 1; j < lines.length; j++) {
        var nl = lines[j].trim();
        if (nl && nl.charAt(0) !== '#') { master = urlMod.resolve(baseUrl, nl); break; }
      }
      break;
    }
    if (l.indexOf('#EXT-X-TARGETDURATION:') === 0) targetDur = Math.max(2, Number(l.split(':')[1]) || 5);
    else if (l.indexOf('#EXT-X-MEDIA-SEQUENCE:') === 0) mediaSeq = Number(l.split(':')[1]) || 0;
    else if (l.indexOf('#EXTINF:') === 0) curDur = Math.max(0.5, Number(l.slice(8).split(',')[0]) || 5);
    else if (l.charAt(0) !== '#') {
      segs.push({ uri: urlMod.resolve(baseUrl, l), dur: curDur });
      curDur = targetDur;
    }
  }
  return { master: master, targetDur: targetDur, mediaSeq: mediaSeq, segs: segs };
}

function fetchSourceBuffer(targetUrl, hdrsObj, timeoutMs, redirectsLeft, cb) {
  var t0 = Date.now();
  try {
    if (!isSafeOrigin(targetUrl)) return cb(new Error('blocked_target'), 403, null, 0);
    var parsed = urlMod.parse(targetUrl);
    var tr = parsed.protocol === 'https:' ? https : http;
    var hdrs = { 'Connection': 'close' };
    if (hdrsObj) {
      var ks = Object.keys(hdrsObj);
      for (var i = 0; i < ks.length; i++) {
        var k = ks[i];
        if (k.toLowerCase() === 'host' || k.toLowerCase() === 'content-length') continue;
        if (hdrsObj[k] !== undefined && hdrsObj[k] !== null) hdrs[k] = String(hdrsObj[k]);
      }
    }
    var done = false;
    var req = tr.request({
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.path || '/',
      method: 'GET',
      headers: hdrs,
      rejectUnauthorized: false
    }, function (upRes) {
      var st = upRes.statusCode || 0;
      if ((st === 301 || st === 302 || st === 307 || st === 308) && upRes.headers && upRes.headers.location && redirectsLeft > 0) {
        done = true;
        upRes.resume();
        return fetchSourceBuffer(urlMod.resolve(targetUrl, upRes.headers.location), hdrsObj, timeoutMs, redirectsLeft - 1, cb);
      }
      var chunks = [];
      upRes.on('data', function (c) { chunks.push(c); });
      upRes.on('error', function (uErr) {
        if (done) return;
        done = true;
        cb(uErr, 0, null, Date.now() - t0);
      });
      upRes.on('end', function () {
        if (done) return;
        done = true;
        try { cb(null, st, Buffer.concat(chunks), Date.now() - t0); }
        catch (ce) { cb(ce, 0, null, Date.now() - t0); }
      });
    });
    req.setTimeout(timeoutMs || 3800, function () {
      if (done) return;
      done = true;
      try { req.abort(); } catch (e) {}
      cb(new Error('timeout_' + (timeoutMs || 3800)), 0, null, Date.now() - t0);
    });
    req.on('error', function (err) {
      if (done) return;
      done = true;
      cb(new Error('net_' + (err && (err.code || err.message) || 'err')), 0, null, Date.now() - t0);
    });
    req.end();
  } catch (ex) {
    cb(new Error('ex_' + String(ex && ex.message || ex)), 0, null, Date.now() - t0);
  }
}

function recordSeamlessEvent(sess, ev) {
  ev.t = Math.floor(Date.now() / 1000);
  sess.events.push(ev);
  if (sess.events.length > 40) sess.events.shift();
}

function isSourceFaulted(sess, idx) {
  var f = sess.faults[idx];
  if (!f) return null;
  if (Date.now() >= f.until) { delete sess.faults[idx]; return null; }
  return f;
}

function isDuplicatePts(sess, vPts) {
  if (vPts === null || vPts === undefined) return false;
  for (var i = 0; i < sess.seenPts.length; i++) {
    if (Math.abs(ptsDiffSec(vPts, sess.seenPts[i])) <= 0.1) return true;
  }
  return false;
}

function publishSeamlessSeg(sess, segObj) {
  var prev = sess.published.length ? sess.published[sess.published.length - 1] : null;
  var disc = false;
  var discReason = '';
  if (prev && prev.vPts !== null && segObj.vPts !== null) {
    var expectedNext = addPtsTicks(prev.vPts, prev.dur);
    var gap = ptsDiffSec(segObj.vPts, expectedNext);
    if (Math.abs(gap) > 0.25) {
      disc = true;
      discReason = 'pts_gap=' + gap.toFixed(3) + 's';
    }
  }
  if (prev && prev.profile && segObj.profile && prev.profile !== segObj.profile) {
    disc = true;
    discReason = (discReason ? (discReason + '+') : '') + 'profile_chg';
  }
  var seqNo = sess.nextSeq++;
  var item = {
    seq: seqNo,
    dur: segObj.dur || 5,
    vPts: segObj.vPts,
    aPts: segObj.aPts,
    profile: segObj.profile || '',
    discontinuity: disc,
    srcIdx: segObj.srcIdx,
    buf: segObj.buf,
    ts: Date.now()
  };
  sess.published.push(item);
  sess.segBySeq[seqNo] = item;
  if (segObj.vPts !== null) {
    sess.seenPts.push(segObj.vPts);
    if (sess.seenPts.length > 24) sess.seenPts.shift();
  }
  sess.lastGoodAt = Date.now();
  sess.failed = false;

  // Ventana deslizante de 4 segmentos (~15-20s de colchón)
  while (sess.published.length > sess.windowSize) {
    var dropped = sess.published.shift();
    if (dropped.discontinuity) sess.discSeq++;
    sess.retained.push(dropped);
    while (sess.retained.length > 3) {
      var gone = sess.retained.shift();
      delete sess.segBySeq[gone.seq];
    }
  }
  sess.mediaSeq = sess.published[0].seq;
  if (disc) {
    recordSeamlessEvent(sess, {
      kind: 'discontinuity',
      srcIdx: segObj.srcIdx,
      srcLabel: (sess.sources[segObj.srcIdx] && sess.sources[segObj.srcIdx].label) || ('S' + segObj.srcIdx),
      reason: discReason,
      ptsSec: segObj.vPts !== null ? Number((segObj.vPts / 90000).toFixed(3)) : null,
      discSeq: sess.discSeq,
      bufferSegs: sess.published.length
    });
  }
  // Despertar waiters esperando el arranque del playlist
  if (sess.bootWaiters.length && sess.published.length >= sess.minBootSegs) {
    var ws = sess.bootWaiters.splice(0, sess.bootWaiters.length);
    for (var wi = 0; wi < ws.length; wi++) { try { ws[wi](true); } catch (e) {} }
  }
}

function fetchSourcePlaylist(sess, srcIdx, timeoutMs, cb) {
  var src = sess.sources[srcIdx];
  if (!src || !src.url) return cb(new Error('no_source'), null);
  var fault = isSourceFaulted(sess, srcIdx);
  if (fault) {
    if (fault.mode === 'timeout') {
      return setTimeout(function () { cb(new Error('fault_timeout'), null); }, Math.min(timeoutMs || 3800, 3800));
    }
    return cb(new Error('fault_' + (fault.mode || 'drop')), null);
  }
  var mUrl = src.resolvedUrl || src.url;
  fetchSourceBuffer(mUrl, src.headers, timeoutMs || 3500, 3, function (err, status, buf, ms) {
    if (err || status !== 200 || !buf || !buf.length) {
      return cb(new Error(err ? err.message : ('HTTP' + status)), null, ms);
    }
    var parsed = parseSeamlessM3u8(buf.toString('utf8'), mUrl);
    if (parsed.master) {
      src.resolvedUrl = parsed.master;
      return fetchSourceBuffer(parsed.master, src.headers, timeoutMs || 3500, 3, function (e2, st2, b2, ms2) {
        if (e2 || st2 !== 200 || !b2 || !b2.length) return cb(new Error(e2 ? e2.message : ('HTTP' + st2)), null, ms2);
        var p2 = parseSeamlessM3u8(b2.toString('utf8'), parsed.master);
        cb(null, p2, ms + ms2);
      });
    }
    cb(null, parsed, ms);
  });
}

function fetchAndInspectSeg(sess, srcIdx, segEntry, timeoutMs, cb) {
  var src = sess.sources[srcIdx];
  if (!src) return cb(new Error('no_source'), null);
  var fault = isSourceFaulted(sess, srcIdx);
  if (fault) {
    if (fault.mode === 'timeout') {
      return setTimeout(function () { cb(new Error('fault_timeout'), null); }, Math.min(timeoutMs || 3800, 3800));
    }
    return cb(new Error('fault_' + (fault.mode || 'drop')), null);
  }
  fetchSourceBuffer(segEntry.uri, src.headers, timeoutMs || sess.segTimeoutMs, 2, function (err, status, buf, ms) {
    if (err || status !== 200 || !buf || buf.length < 376) {
      return cb(new Error(err ? err.message : ('HTTP' + status)), null, ms);
    }
    var meta = inspectTsSegment(buf);
    if (!meta.ok) return cb(new Error('ts_no_pts'), null, ms);
    cb(null, {
      uri: segEntry.uri,
      dur: segEntry.dur || 5,
      vPts: meta.vPts,
      aPts: meta.aPts,
      profile: meta.profile,
      srcIdx: srcIdx,
      buf: buf,
      ms: ms
    }, ms);
  });
}

function trySwitchSourceForNext(sess, reason, startTs, doneCb) {
  var fromIdx = sess.activeIdx;
  if (sess.sources[fromIdx]) penalizeOrigin(sess.sources[fromIdx].url, reason, 30);
  var lastSeg = sess.published.length ? sess.published[sess.published.length - 1] : null;
  var expectedNextPts = (lastSeg && lastSeg.vPts !== null) ? addPtsTicks(lastSeg.vPts, lastSeg.dur) : null;

  // Ordenar candidatos por puntuación de salud y cooldown de 60s (sin fijar ningún respaldo)
  var candOrder = rankSeamlessCandidates(sess, fromIdx, true);

  function tryIdx(pos) {
    if (sess.closed) return doneCb(false);
    if (pos >= candOrder.length) return doneCb(false);
    var cIdx = candOrder[pos];
    fetchSourcePlaylist(sess, cIdx, 3500, function (pErr, parsed) {
      if (sess.closed) return doneCb(false);
      if (pErr || !parsed || !parsed.segs || !parsed.segs.length) {
        if (cIdx !== fromIdx && sess.sources[cIdx]) penalizeOrigin(sess.sources[cIdx].url, pErr ? pErr.message : 'empty', 25);
        return tryIdx(pos + 1);
      }
      var segs = parsed.segs;
      var probeIndices = [];
      if (expectedNextPts === null) {
        var s0 = Math.max(0, segs.length - sess.windowSize);
        probeIndices.push(s0);
      } else {
        var mid = Math.max(0, segs.length - 2);
        probeIndices.push(mid);
        if (mid - 1 >= 0) probeIndices.push(mid - 1);
        if (mid + 1 < segs.length) probeIndices.push(mid + 1);
        if (mid - 2 >= 0) probeIndices.push(mid - 2);
      }

      var bestLater = null;
      function probeStep(k) {
        if (sess.closed) return doneCb(false);
        if (k >= probeIndices.length || k >= 4) {
          if (bestLater) {
            finishSwitch(cIdx, bestLater.obj, bestLater.si);
            return;
          }
          return tryIdx(pos + 1);
        }
        var si = probeIndices[k];
        var sEntry = segs[si];
        if (!sEntry || sess.seenUris[sEntry.uri]) return probeStep(k + 1);
        fetchAndInspectSeg(sess, cIdx, sEntry, sess.segTimeoutMs, function (sErr, obj) {
          if (sess.closed) return doneCb(false);
          if (sErr || !obj) {
            if (cIdx !== fromIdx && sess.sources[cIdx]) penalizeOrigin(sess.sources[cIdx].url, sErr ? sErr.message : 'seg_err', 20);
            return probeStep(k + 1);
          }
          sess.seenUris[sEntry.uri] = 1;
          if (isDuplicatePts(sess, obj.vPts)) {
            if (si + 1 < segs.length && probeIndices.indexOf(si + 1) === -1) probeIndices.splice(k + 1, 0, si + 1);
            return probeStep(k + 1);
          }
          if (expectedNextPts === null) {
            return finishSwitch(cIdx, obj, si);
          }
          var diff = ptsDiffSec(obj.vPts, expectedNextPts);
          if (Math.abs(diff) <= 0.1) {
            return finishSwitch(cIdx, obj, si);
          }
          if (diff > 0.1 && diff < 60) {
            if (!bestLater || ptsDiffSec(obj.vPts, bestLater.obj.vPts) < 0) bestLater = { obj: obj, si: si };
            if (si - 1 >= 0 && probeIndices.indexOf(si - 1) === -1) probeIndices.splice(k + 1, 0, si - 1);
            return probeStep(k + 1);
          }
          if (diff < -0.1 && diff > -60) {
            if (si + 1 < segs.length && probeIndices.indexOf(si + 1) === -1) probeIndices.splice(k + 1, 0, si + 1);
            return probeStep(k + 1);
          }
          return finishSwitch(cIdx, obj, si);
        });
      }

      function finishSwitch(newIdx, segObj, chosenSi) {
        if (typeof chosenSi === 'number' && segs && segs.length) {
          for (var ms = 0; ms <= chosenSi && ms < segs.length; ms++) {
            if (segs[ms] && segs[ms].uri) sess.seenUris[segs[ms].uri] = 1;
          }
        }
        var prevIdx = sess.activeIdx;
        sess.activeIdx = newIdx;
        if (sess.sources[newIdx]) rewardOrigin(sess.sources[newIdx].url);
        publishSeamlessSeg(sess, segObj);
        var switchMs = Date.now() - startTs;
        if (newIdx !== prevIdx) {
          sess.totalSwitches++;
          recordSeamlessEvent(sess, {
            kind: 'switch',
            fromIdx: prevIdx,
            fromLabel: (sess.sources[prevIdx] && sess.sources[prevIdx].label) || ('S' + prevIdx),
            toIdx: newIdx,
            toLabel: (sess.sources[newIdx] && sess.sources[newIdx].label) || ('S' + newIdx),
            reason: reason,
            ptsSec: segObj.vPts !== null ? Number((segObj.vPts / 90000).toFixed(3)) : null,
            switchMs: switchMs,
            bufferSegs: sess.published.length,
            rssMb: getProxyRssMb(),
            discontinuity: !!(sess.published.length && sess.published[sess.published.length - 1].discontinuity)
          });
        }
        doneCb(true);
      }

      probeStep(0);
    });
  }
  tryIdx(0);
}

function tryRescuePtsGap(sess, expectedNextPts, missingSec, fallbackObj, startTs, doneCb) {
  var fromIdx = sess.activeIdx;
  var candOrder = rankSeamlessCandidates(sess, fromIdx, false);
  if (!candOrder.length) {
    recordSeamlessEvent(sess, {
      kind: 'pts_gap_unavoidable',
      srcIdx: fromIdx,
      srcLabel: (sess.sources[fromIdx] && sess.sources[fromIdx].label) || ('S' + fromIdx),
      missingSec: Number(missingSec.toFixed(3)),
      reason: 'no_other_origins',
      ptsSec: fallbackObj.vPts !== null ? Number((fallbackObj.vPts / 90000).toFixed(3)) : null,
      switchMs: Date.now() - startTs,
      bufferSegs: sess.published.length,
      rssMb: getProxyRssMb()
    });
    publishSeamlessSeg(sess, fallbackObj);
    return doneCb(true);
  }

  var failCount = 0;
  var sameGapCount = 0;
  var bestBridge = null; // { cIdx, obj, si, segs, diff }
  var budgetUntil = Date.now() + 3500; // tope global 3.5s para no vaciar el colchón

  function checkOrigin(pos) {
    if (sess.closed) return doneCb(false);
    if (pos >= candOrder.length || Date.now() >= budgetUntil) {
      if (bestBridge) {
        if (sess.sources[fromIdx]) penalizeOrigin(sess.sources[fromIdx].url, 'pts_gap', 15);
        if (typeof bestBridge.si === 'number' && bestBridge.segs) {
          for (var ms = 0; ms <= bestBridge.si && ms < bestBridge.segs.length; ms++) {
            if (bestBridge.segs[ms] && bestBridge.segs[ms].uri) sess.seenUris[bestBridge.segs[ms].uri] = 1;
          }
        }
        sess.activeIdx = bestBridge.cIdx;
        if (sess.sources[bestBridge.cIdx]) rewardOrigin(sess.sources[bestBridge.cIdx].url);
        publishSeamlessSeg(sess, bestBridge.obj);
        sess.totalSwitches++;
        recordSeamlessEvent(sess, {
          kind: 'pts_gap_rescued',
          fromIdx: fromIdx,
          fromLabel: (sess.sources[fromIdx] && sess.sources[fromIdx].label) || ('S' + fromIdx),
          toIdx: bestBridge.cIdx,
          toLabel: (sess.sources[bestBridge.cIdx] && sess.sources[bestBridge.cIdx].label) || ('S' + bestBridge.cIdx),
          missingSec: Number(missingSec.toFixed(3)),
          rescuedGapSec: Number(bestBridge.diff.toFixed(3)),
          reason: Math.abs(bestBridge.diff) <= 0.1 ? 'exact_pts_rescued' : 'smaller_gap_rescued',
          ptsSec: bestBridge.obj.vPts !== null ? Number((bestBridge.obj.vPts / 90000).toFixed(3)) : null,
          switchMs: Date.now() - startTs,
          bufferSegs: sess.published.length,
          rssMb: getProxyRssMb(),
          discontinuity: !!(sess.published.length && sess.published[sess.published.length - 1].discontinuity)
        });
        return doneCb(true);
      }
      var why = (failCount === candOrder.length)
        ? 'other_origins_failed'
        : (sameGapCount > 0 ? 'same_gap_all_origins' : 'other_origins_no_match');
      recordSeamlessEvent(sess, {
        kind: 'pts_gap_unavoidable',
        srcIdx: fromIdx,
        srcLabel: (sess.sources[fromIdx] && sess.sources[fromIdx].label) || ('S' + fromIdx),
        missingSec: Number(missingSec.toFixed(3)),
        reason: why,
        ptsSec: fallbackObj.vPts !== null ? Number((fallbackObj.vPts / 90000).toFixed(3)) : null,
        switchMs: Date.now() - startTs,
        bufferSegs: sess.published.length,
        rssMb: getProxyRssMb()
      });
      publishSeamlessSeg(sess, fallbackObj);
      return doneCb(true);
    }

    var cIdx = candOrder[pos];
    var plTout = Math.min(1800, Math.max(500, budgetUntil - Date.now()));
    fetchSourcePlaylist(sess, cIdx, plTout, function (pErr, parsed) {
      if (sess.closed) return doneCb(false);
      if (pErr || !parsed || !parsed.segs || !parsed.segs.length) {
        failCount++;
        if (sess.sources[cIdx]) penalizeOrigin(sess.sources[cIdx].url, pErr ? pErr.message : 'empty', 20);
        return checkOrigin(pos + 1);
      }
      var segs = parsed.segs;
      var probeIdx = [];
      var mid = Math.max(0, segs.length - 2);
      probeIdx.push(mid);
      if (mid + 1 < segs.length) probeIdx.push(mid + 1);
      if (mid - 1 >= 0) probeIdx.push(mid - 1);

      function step(k) {
        if (sess.closed) return doneCb(false);
        if (k >= probeIdx.length || k >= 2 || Date.now() >= budgetUntil) return checkOrigin(pos + 1);
        var si = probeIdx[k];
        var se = segs[si];
        if (!se) return step(k + 1);
        var sgTout = Math.min(1800, Math.max(500, budgetUntil - Date.now()));
        fetchAndInspectSeg(sess, cIdx, se, sgTout, function (sErr, obj) {
          if (sess.closed) return doneCb(false);
          if (sErr || !obj) return step(k + 1);
          var diff = ptsDiffSec(obj.vPts, expectedNextPts);
          if (Math.abs(diff) <= 0.1) {
            bestBridge = { cIdx: cIdx, obj: obj, si: si, segs: segs, diff: diff };
            return checkOrigin(candOrder.length); // rescate exacto encontrado!
          }
          if (diff > 0.1 && diff < missingSec - 0.5) {
            if (!bestBridge || diff < bestBridge.diff) {
              bestBridge = { cIdx: cIdx, obj: obj, si: si, segs: segs, diff: diff };
            }
            if (si - 1 >= 0 && probeIdx.indexOf(si - 1) === -1) probeIdx.splice(k + 1, 0, si - 1);
            return step(k + 1);
          }
          if (Math.abs(diff - missingSec) <= 0.5) {
            sameGapCount++;
            if (si - 1 >= 0 && probeIdx.indexOf(si - 1) === -1) probeIdx.splice(k + 1, 0, si - 1);
            return step(k + 1);
          }
          if (diff < -0.1 && diff > -60) {
            if (si + 1 < segs.length && probeIdx.indexOf(si + 1) === -1) probeIdx.splice(k + 1, 0, si + 1);
            return step(k + 1);
          }
          return step(k + 1);
        });
      }
      step(0);
    });
  }
  checkOrigin(0);
}

function pumpSeamlessSession(sess) {
  if (!sess || sess.closed || sess.pumping) return;
  // Auto-cerrar si AVPlay dejó de pedir la playlist por > 35s
  if (Date.now() - sess.lastClientAt > 35000 && sess.published.length > 0) {
    stopSeamlessSession(sess.sid);
    return;
  }
  sess.pumping = true;
  var t0 = Date.now();

  function finishPump(hadProgress) {
    sess.pumping = false;
    if (sess.closed) return;
    if (!hadProgress && (Date.now() - sess.lastGoodAt) > 14000) {
      sess.failed = true;
      recordSeamlessEvent(sess, {
        kind: 'exhausted',
        srcIdx: sess.activeIdx,
        reason: 'all_sources_failed_14s',
        bufferSegs: sess.published.length
      });
      var ws = sess.bootWaiters.splice(0, sess.bootWaiters.length);
      for (var wi = 0; wi < ws.length; wi++) { try { ws[wi](false); } catch (e) {} }
      return;
    }
    // Si estamos en bootstrap y aún no llenamos el colchón inicial (3 segs), bombear rápido
    var nextDelay = (sess.published.length < sess.windowSize && hadProgress) ? 250 : 2200;
    sess.pumpTimer = setTimeout(function () { pumpSeamlessSession(sess); }, nextDelay);
  }

  fetchSourcePlaylist(sess, sess.activeIdx, 3500, function (pErr, parsed) {
    if (sess.closed) { sess.pumping = false; return; }
    if (pErr || !parsed || !parsed.segs || !parsed.segs.length) {
      var mReason = 'manifest_' + (pErr ? pErr.message : 'empty');
      return trySwitchSourceForNext(sess, mReason, t0, function (ok) { finishPump(ok); });
    }
    sess.targetDur = Math.max(2, parsed.targetDur || sess.targetDur || 5);
    var segs = parsed.segs;
    // Mantener retraso de ~15-20s: durante bootstrap tomamos desde el inicio del colchón (segs.length - windowSize)
    var candidate = null;
    if (sess.published.length === 0) {
      var startIdx = Math.max(0, segs.length - sess.windowSize);
      for (var bi = 0; bi < startIdx; bi++) {
        if (segs[bi] && segs[bi].uri) sess.seenUris[segs[bi].uri] = 1;
      }
      candidate = segs[startIdx];
    } else {
      // Buscar el primer segmento no descargado aún (en orden cronológico)
      for (var i = 0; i < segs.length; i++) {
        if (!sess.seenUris[segs[i].uri]) {
          candidate = segs[i];
          break;
        }
      }
    }
    if (!candidate) {
      // No hay segmento nuevo todavía en el origen; verificar si llevamos demasiado sin avanzar
      if ((Date.now() - sess.lastGoodAt) > 9000) {
        return trySwitchSourceForNext(sess, 'stalled_playlist', t0, function (ok) { finishPump(ok); });
      }
      return finishPump(true);
    }

    fetchAndInspectSeg(sess, sess.activeIdx, candidate, sess.segTimeoutMs, function (sErr, obj) {
      if (sess.closed) { sess.pumping = false; return; }
      if (sErr || !obj) {
        var sReason = 'seg_' + (sErr ? sErr.message : 'empty');
        return trySwitchSourceForNext(sess, sReason, t0, function (ok) { finishPump(ok); });
      }
      sess.seenUris[candidate.uri] = 1;
      // Limitar tamaño de seenUris
      var uk = Object.keys(sess.seenUris);
      if (uk.length > 60) {
        for (var u = 0; u < 20; u++) delete sess.seenUris[uk[u]];
      }
      if (isDuplicatePts(sess, obj.vPts)) {
        return finishPump(true);
      }
      var lastPub = sess.published.length ? sess.published[sess.published.length - 1] : null;
      if (lastPub && lastPub.vPts !== null && obj.vPts !== null) {
        var relDiff = ptsDiffSec(obj.vPts, lastPub.vPts);
        // Descartar segmentos más viejos que el último publicado (salvo reinicio >60s)
        if (relDiff <= 0.1 && relDiff > -60) {
          return finishPump(true);
        }
        // Ante salto de PTS hacia delante (>0.25s), buscar expectedNextPts en todos los orígenes antes de emitir DISCONTINUITY
        var expectedNext = addPtsTicks(lastPub.vPts, lastPub.dur);
        var forwardGap = ptsDiffSec(obj.vPts, expectedNext);
        if (forwardGap > 0.25) {
          return tryRescuePtsGap(sess, expectedNext, forwardGap, obj, t0, function (ok) { finishPump(ok); });
        }
      }
      if (sess.sources[sess.activeIdx]) rewardOrigin(sess.sources[sess.activeIdx].url);
      publishSeamlessSeg(sess, obj);
      finishPump(true);
    });
  });
}

function stopSeamlessSession(sid) {
  var sess = seamlessSessions[sid];
  if (!sess) return;
  sess.closed = true;
  if (sess.pumpTimer) { try { clearTimeout(sess.pumpTimer); } catch (e) {} sess.pumpTimer = null; }
  sess.published = [];
  sess.retained = [];
  sess.segBySeq = Object.create(null);
  var ws = sess.bootWaiters.splice(0, sess.bootWaiters.length);
  for (var i = 0; i < ws.length; i++) { try { ws[i](false); } catch (e) {} }
  delete seamlessSessions[sid];
}

function renderSeamlessM3u8(sess) {
  var out = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:' + Math.ceil(sess.targetDur || 6),
    '#EXT-X-MEDIA-SEQUENCE:' + sess.mediaSeq,
    '#EXT-X-DISCONTINUITY-SEQUENCE:' + sess.discSeq
  ];
  for (var i = 0; i < sess.published.length; i++) {
    var sg = sess.published[i];
    if (sg.discontinuity) out.push('#EXT-X-DISCONTINUITY');
    out.push('#EXTINF:' + Number(sg.dur || 5).toFixed(3) + ',');
    out.push('http://127.0.0.1:' + PORT + '/seamless/' + sess.sid + '/seg/' + sg.seq + '.ts');
  }
  return out.join('\n') + '\n';
}

function readJsonBody(req, maxBytes, cb) {
  var chunks = [], total = 0;
  req.on('data', function (c) {
    total += c.length;
    if (total <= maxBytes) chunks.push(c);
  });
  req.on('end', function () {
    if (total > maxBytes) return cb(new Error('too_large'), null);
    try { cb(null, JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
    catch (e) { cb(new Error('bad_json'), null); }
  });
}

function handleSeamlessRequest(req, res, parsedReq, parts) {
  // /seamless/open
  if (parts[2] === 'open' && req.method === 'POST') {
    return readJsonBody(req, 131072, function (err, data) {
      if (err || !data || !Array.isArray(data.sources) || !data.sources.length) {
        return sendJson(res, 400, { ok: false, error: err ? err.message : 'missing_sources' });
      }
      var cleanSources = [];
      for (var i = 0; i < data.sources.length; i++) {
        var s = data.sources[i];
        if (!s || !isSafeOrigin(s.url)) continue;
        cleanSources.push({
          label: String(s.label || ('S' + (i + 1))).slice(0, 24),
          url: String(s.url),
          headers: (s.headers && typeof s.headers === 'object') ? s.headers : {},
          resolvedUrl: null
        });
      }
      if (!cleanSources.length) return sendJson(res, 400, { ok: false, error: 'no_safe_sources' });
      // Cerrar sesiones seamless previas para no acumular RAM en la TV
      var oldIds = Object.keys(seamlessSessions);
      for (var oi = 0; oi < oldIds.length; oi++) stopSeamlessSession(oldIds[oi]);

      var sid = crypto.randomBytes(6).toString('hex');
      var sess = {
        sid: sid,
        sources: cleanSources,
        activeIdx: 0,
        windowSize: Math.min(5, Math.max(3, Number(data.windowSize) || 4)),
        minBootSegs: Math.min(3, Math.max(2, Number(data.minBootSegs) || 2)),
        segTimeoutMs: Math.min(5000, Math.max(2500, Number(data.segTimeoutMs) || 3800)),
        targetDur: 5,
        mediaSeq: 1,
        nextSeq: 1,
        discSeq: 0,
        published: [],
        retained: [],
        segBySeq: Object.create(null),
        seenPts: [],
        seenUris: Object.create(null),
        faults: Object.create(null),
        events: [],
        totalSwitches: 0,
        bootWaiters: [],
        pumping: false,
        pumpTimer: null,
        closed: false,
        failed: false,
        lastClientAt: Date.now(),
        lastGoodAt: Date.now()
      };
      seamlessSessions[sid] = sess;
      var rankedInit = rankSeamlessCandidates(sess, -1, false);
      if (rankedInit.length) sess.activeIdx = rankedInit[0];
      recordSeamlessEvent(sess, { kind: 'open', srcIdx: sess.activeIdx, srcLabel: cleanSources[sess.activeIdx].label, sourcesCount: cleanSources.length, rssMb: getProxyRssMb() });
      pumpSeamlessSession(sess);
      return sendJson(res, 200, {
        ok: true,
        sid: sid,
        playlistUrl: 'http://127.0.0.1:' + PORT + '/seamless/' + sid + '/live.m3u8'
      });
    });
  }

  var sid = parts[2];
  var action = parts[3] || '';
  var sess = seamlessSessions[sid];
  if (!sess) return sendJson(res, 404, { ok: false, error: 'seamless_not_found' });

  if (action === 'live.m3u8' && req.method === 'GET') {
    sess.lastClientAt = Date.now();
    if (sess.failed) return sendJson(res, 503, { ok: false, error: 'seamless_exhausted' });
    if (sess.published.length >= sess.minBootSegs) {
      var mText = renderSeamlessM3u8(sess);
      var mBuf = makeBuf(mText, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-store',
        'Content-Length': mBuf.length,
        'Access-Control-Allow-Origin': '*'
      });
      res.end(mBuf);
      return;
    }
    // Esperar hasta 9s a que el bootstrap tenga minBootSegs listos en RAM
    var doneW = false;
    var wTimer = setTimeout(function () {
      if (doneW) return;
      doneW = true;
      if (sess.published.length > 0) {
        var mt2 = renderSeamlessM3u8(sess);
        var mb2 = makeBuf(mt2, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Cache-Control': 'no-store',
          'Content-Length': mb2.length,
          'Access-Control-Allow-Origin': '*'
        });
        res.end(mb2);
      } else {
        sendJson(res, 503, { ok: false, error: 'seamless_boot_timeout' });
      }
    }, 9000);
    sess.bootWaiters.push(function (ok) {
      if (doneW) return;
      doneW = true;
      clearTimeout(wTimer);
      if (!ok || !sess.published.length) return sendJson(res, 503, { ok: false, error: 'seamless_boot_fail' });
      var mt = renderSeamlessM3u8(sess);
      var mb = makeBuf(mt, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'no-store',
        'Content-Length': mb.length,
        'Access-Control-Allow-Origin': '*'
      });
      res.end(mb);
    });
    return;
  }

  if (action === 'seg' && parts[4] && req.method === 'GET') {
    sess.lastClientAt = Date.now();
    var seqNum = parseInt(String(parts[4]).replace(/\.ts$/i, ''), 10);
    var segObj = sess.segBySeq[seqNum];
    if (!segObj || !segObj.buf) return sendJson(res, 404, { ok: false, error: 'seg_not_ready' });
    res.writeHead(200, {
      'Content-Type': 'video/mp2t',
      'Cache-Control': 'no-store',
      'Content-Length': segObj.buf.length,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(segObj.buf);
    return;
  }

  if (action === 'update-sources' && req.method === 'POST') {
    return readJsonBody(req, 131072, function (err, data) {
      if (err || !data || !Array.isArray(data.sources) || !data.sources.length) {
        return sendJson(res, 400, { ok: false, error: 'bad_sources' });
      }
      var updated = 0;
      for (var i = 0; i < data.sources.length; i++) {
        var ns = data.sources[i];
        if (!ns || !isSafeOrigin(ns.url)) continue;
        if (sess.sources[i]) {
          sess.sources[i].url = String(ns.url);
          sess.sources[i].headers = (ns.headers && typeof ns.headers === 'object') ? ns.headers : sess.sources[i].headers;
          sess.sources[i].resolvedUrl = null;
          updated++;
        } else {
          sess.sources.push({
            label: String(ns.label || ('S' + (i + 1))).slice(0, 24),
            url: String(ns.url),
            headers: (ns.headers && typeof ns.headers === 'object') ? ns.headers : {},
            resolvedUrl: null
          });
          updated++;
        }
      }
      recordSeamlessEvent(sess, { kind: 'token_refresh', updatedSources: updated, activeIdx: sess.activeIdx });
      return sendJson(res, 200, { ok: true, updated: updated });
    });
  }

  if (action === 'fault' && (req.method === 'POST' || req.method === 'GET')) {
    var q = parseQueryStr(parsedReq.query || '');
    function applyFault(opts) {
      var targetIdx = (opts.idx !== undefined && opts.idx !== '') ? Number(opts.idx) : sess.activeIdx;
      var sec = Math.min(120, Math.max(5, Number(opts.sec) || 25));
      var mode = String(opts.mode || 'drop');
      sess.faults[targetIdx] = { mode: mode, until: Date.now() + sec * 1000 };
      recordSeamlessEvent(sess, {
        kind: 'fault_injected',
        srcIdx: targetIdx,
        srcLabel: (sess.sources[targetIdx] && sess.sources[targetIdx].label) || ('S' + targetIdx),
        mode: mode,
        sec: sec
      });
      return sendJson(res, 200, { ok: true, faultedIdx: targetIdx, mode: mode, sec: sec });
    }
    if (req.method === 'GET') return applyFault(q);
    return readJsonBody(req, 8192, function (_e, body) { applyFault(body || q); });
  }

  if (action === 'events' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      sid: sess.sid,
      activeIdx: sess.activeIdx,
      activeLabel: (sess.sources[sess.activeIdx] && sess.sources[sess.activeIdx].label) || '',
      mediaSeq: sess.mediaSeq,
      discSeq: sess.discSeq,
      bufferSegs: sess.published.length,
      totalSwitches: sess.totalSwitches,
      proxyRssMb: getProxyRssMb(),
      health: getOriginHealthSummary(sess.sources),
      failed: sess.failed,
      events: sess.events.slice(-25)
    });
  }

  if (action === 'close' && (req.method === 'POST' || req.method === 'GET')) {
    stopSeamlessSession(sid);
    return sendJson(res, 200, { ok: true, closed: true });
  }

  return sendJson(res, 404, { ok: false, error: 'unknown_seamless_action' });
}
/* ==================== END SEAMLESS LIVE PROTOTYPE ==================== */

/* ==================== CINE VIP (PelisPlusHD + Vidara/HLS Extractor) ==================== */
var CINEVIP_UA = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146.1/6.0 TV Safari/537.36';
var cineVipBaseCache = { origin: 'https://ww6.pelisplushd.to', ts: 0 };
var cineVipListCache = Object.create(null);

function cineVipHttp(targetUrl, opts, cb) {
  opts = opts || {};
  var maxRedir = typeof opts.redirects === 'number' ? opts.redirects : 5;
  var timeoutMs = opts.timeout || 10000;
  function step(curUrl, hops) {
    var parsed;
    try { parsed = urlMod.parse(curUrl); } catch (e) { return cb(e); }
    if (!parsed || !parsed.hostname) return cb(new Error('bad_url'));
    var isHttps = parsed.protocol === 'https:';
    var tr = isHttps ? https : http;
    var hdrs = {
      'User-Agent': opts.ua || CINEVIP_UA,
      'Accept': opts.accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9',
      'Accept-Encoding': 'identity'
    };
    if (opts.headers) {
      for (var k in opts.headers) {
        if (Object.prototype.hasOwnProperty.call(opts.headers, k)) hdrs[k] = opts.headers[k];
      }
    }
    var bodyBuf = opts.body ? makeBuf(opts.body, 'utf8') : null;
    if (bodyBuf) hdrs['Content-Length'] = String(bodyBuf.length);
    if (isHttps && (opts.method || 'GET') === 'GET' && typeof tls13HttpRequest === 'function') {
      return tls13HttpRequest({
        host: parsed.hostname,
        port: parsed.port || 443,
        method: opts.method || 'GET',
        path: parsed.path || '/',
        headers: hdrs,
        body: bodyBuf || undefined,
        timeout: timeoutMs
      }, function (tErr, tRes) {
        if (!tErr && tRes) {
          var tCode = tRes.status || 0;
          var tLoc = tRes.headers && (tRes.headers.location || tRes.headers.Location);
          if ((tCode === 301 || tCode === 302 || tCode === 303 || tCode === 307 || tCode === 308) && tLoc && hops > 0) {
            return step(urlMod.resolve(curUrl, tLoc), hops - 1);
          }
          var tBody = Buffer.isBuffer(tRes.body) ? tRes.body.toString('utf8') : String(tRes.body || '');
          return cb(null, { status: tCode, url: curUrl, headers: tRes.headers || {}, body: tBody });
        }
        // Fallback a https nativo si TLS 1.3 falla (p.ej. servidor solo TLS 1.2)
        runNative();
      });
    }
    runNative();
    function runNative() {
    var reqOpts = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.path || '/',
      method: opts.method || 'GET',
      headers: hdrs,
      rejectUnauthorized: false
    };
    if (isHttps) reqOpts.servername = parsed.hostname;
    var done = false;
    var finish = function (err, out) {
      if (done) return;
      done = true;
      cb(err, out);
    };
    var r = tr.request(reqOpts, function (up) {
      var code = up.statusCode || 0;
      if ((code === 301 || code === 302 || code === 303 || code === 307 || code === 308) && up.headers && up.headers.location && hops > 0) {
        up.resume();
        var nextUrl = urlMod.resolve(curUrl, up.headers.location);
        return step(nextUrl, hops - 1);
      }
      var chunks = [];
      var total = 0;
      up.on('data', function (c) {
        total += c.length;
        if (total <= 1048576) chunks.push(c);
      });
      up.on('end', function () {
        finish(null, { status: code, url: curUrl, headers: up.headers || {}, body: Buffer.concat(chunks).toString('utf8') });
      });
      up.on('error', function (e) { finish(e); });
    });
    r.on('error', function (e) { finish(e); });
    r.setTimeout(timeoutMs, function () {
      try { r.destroy(); } catch (_) {}
      finish(new Error('timeout'));
    });
    if (bodyBuf) r.write(bodyBuf);
    r.end();
    }
  }
  step(targetUrl, maxRedir);
}

function getCineVipBase(cb) {
  var now = Date.now();
  if (cineVipBaseCache.origin && (now - cineVipBaseCache.ts) < 3600000 && cineVipBaseCache.ts > 0) {
    return cb(null, cineVipBaseCache.origin);
  }
  cineVipHttp('https://pelisplushd.mx/', { timeout: 7000 }, function (err, r) {
    if (!err && r && r.body) {
      var m = /https:\/\/[a-z0-9.-]*pelisplushd\.[a-z]+/i.exec(r.body);
      if (m && m[0] && !/pelisplushd\.mx$/i.test(m[0])) {
        cineVipBaseCache = { origin: m[0].replace(/\/+$/, ''), ts: Date.now() };
        return cb(null, cineVipBaseCache.origin);
      }
    }
    cineVipBaseCache.ts = Date.now();
    cb(null, cineVipBaseCache.origin);
  });
}

function cineVipDecodeEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseCineVipCards(html, baseOrigin) {
  var items = [];
  var seen = Object.create(null);
  var re = /<a\s+[^>]*href="(\/(?:pelicula|serie|anime)\/[^"]+)"[^>]*class="[^"]*Posters-link[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var rel = m[1];
    var inner = m[2];
    if (!rel || seen[rel]) continue;
    seen[rel] = true;
    var titleM = /<p>([\s\S]*?)<\/p>/i.exec(inner);
    var title = titleM ? cineVipDecodeEntities(titleM[1].replace(/<[^>]+>/g, '')) : '';
    if (!title) continue;
    var imgM = /<img[^>]+src="([^"]+)"/i.exec(inner);
    var poster = imgM ? imgM[1] : '';
    if (poster && poster.charAt(0) === '/') poster = baseOrigin + poster;
    var scoreM = /<span>([0-9.]+)\/10<\/span>/i.exec(inner);
    var isSeries = /^\/(?:serie|anime)\//i.test(rel);
    items.push({
      id: 'cv_' + rel.replace(/[^a-z0-9]/gi, '_'),
      path: rel,
      title: title,
      poster: poster,
      score: scoreM ? scoreM[1] : '',
      kind: isSeries ? 'serie' : 'película',
      isSeries: isSeries
    });
    if (items.length >= 48) break;
  }
  return items;
}

function unpackDeanEdwards(code) {
  var m = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([^']*)'\.split\('\|'\)/.exec(code || '');
  if (!m) return '';
  var p = m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  var a = parseInt(m[2], 10);
  var c = parseInt(m[3], 10);
  var k = m[4].split('|');
  function base(n) {
    return (n < a ? '' : base(Math.floor(n / a))) + ((n = n % a) > 35 ? String.fromCharCode(n + 29) : n.toString(36));
  }
  while (c--) {
    if (k[c]) p = p.replace(new RegExp('\\b' + base(c) + '\\b', 'g'), k[c]);
  }
  return p;
}

function resolveCineVipEmbed(embedUrl, pageReferer, cb) {
  var u = String(embedUrl || '').trim();
  if (!/^https?:\/\//i.test(u)) return cb(new Error('bad_embed_url'));
  var buildOut = function (streamUrl, refOrigin, subs) {
    var proxyUrl = 'http://127.0.0.1:' + PORT + '/stream-proxy?url=' + encodeURIComponent(streamUrl) +
      '&referer=' + encodeURIComponent(refOrigin) + '&seg=1';
    return {
      ok: true,
      streamUrl: streamUrl,
      proxyUrl: proxyUrl,
      referer: refOrigin,
      subtitles: subs || null
    };
  };

  // 0. StreamWish espejos directos (playerwish / cdnwish / swdyu)
  var swCodeM = /^https?:\/\/(?:www\.)?streamwish\.[a-z]+\/(?:e|f)\/([a-zA-Z0-9_-]+)/i.exec(u);
  if (swCodeM && swCodeM[1]) {
    var swCode = swCodeM[1];
    var swMirrors = ['https://playerwish.com/e/' + swCode, 'https://cdnwish.com/e/' + swCode, 'https://swdyu.com/e/' + swCode];
    var trySwM = function (mi) {
      if (mi >= swMirrors.length) return cb(new Error('streamwish_no_stream'));
      var mUrl = swMirrors[mi];
      var mOrig = mUrl.split('/e/')[0] + '/';
      cineVipHttp(mUrl, { headers: { 'Referer': pageReferer || 'https://ww6.pelisplushd.to/' }, timeout: 9000 }, function (err, r) {
        if (!err && r && r.body) {
          var unp = unpackDeanEdwards(r.body);
          var m3u = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp + '\n' + r.body);
          if (m3u) return cb(null, buildOut(m3u[0], mOrig, null));
        }
        trySwM(mi + 1);
      });
    };
    return trySwM(0);
  }

  // 1. Vidara (vidara.to/e/<filecode> -> MIRROR -> POST /api/stream)
  if (/vidara\./i.test(u) || /\/e\/[a-zA-Z0-9_-]{8,24}$/.test(u)) {
    return cineVipHttp(u, { headers: { 'Referer': pageReferer || 'https://ww6.pelisplushd.to/' }, timeout: 9000 }, function (err, r) {
      if (err || !r || !r.body) return cb(err || new Error('embed_fetch_failed'));
      var mirrorM = /var\s+MIRROR\s*=\s*['"](https?:\/\/[^'"]+)['"]/i.exec(r.body);
      var targetEmbed = mirrorM ? mirrorM[1] : r.url;
      var ep = urlMod.parse(targetEmbed);
      var origin = ep && ep.protocol && ep.host ? (ep.protocol + '//' + ep.host) : '';
      var fcM = /\/e\/([a-zA-Z0-9_-]+)/i.exec(targetEmbed);
      if (origin && fcM && fcM[1] && (/vidara\./i.test(u) || mirrorM)) {
        var filecode = fcM[1];
        return cineVipHttp(origin + '/api/stream', {
          method: 'POST',
          accept: 'application/json, */*',
          headers: {
            'Content-Type': 'application/json',
            'Referer': targetEmbed,
            'Origin': origin
          },
          body: JSON.stringify({ filecode: filecode, device: 'desktop' }),
          timeout: 9000
        }, function (e2, r2) {
          if (!e2 && r2 && r2.status === 200 && r2.body) {
            try {
              var j = JSON.parse(r2.body);
              if (j && j.streaming_url && /^https?:\/\//i.test(j.streaming_url)) {
                return cb(null, buildOut(j.streaming_url, origin + '/', j.subtitles || null));
              }
            } catch (_) {}
          }
          // Fallback: buscar .m3u8 directo en el HTML
          var unp = unpackDeanEdwards(r.body);
          var m3u = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp + '\n' + r.body);
          if (m3u) return cb(null, buildOut(m3u[0], (origin || 'https://vidara.to') + '/', null));
          return cb(new Error('vidara_no_stream'));
        });
      }
      var unp0 = unpackDeanEdwards(r.body);
      var m3u0 = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp0 + '\n' + r.body);
      if (m3u0) return cb(null, buildOut(m3u0[0], (origin || u) + '/', null));
      var mp40 = /https?:\/\/[^"'\\\s<>]+\.mp4[^"'\\\s<>]*/i.exec(unp0 + '\n' + r.body);
      if (mp40) return cb(null, buildOut(mp40[0], (origin || u) + '/', null));
      return cb(new Error('no_stream_in_embed'));
    });
  }

  // 2. Generico (VOE / Filemoon / directo .m3u8/.mp4)
  cineVipHttp(u, { headers: { 'Referer': pageReferer || 'https://ww6.pelisplushd.to/' }, timeout: 9000 }, function (err, r) {
    if (err || !r || !r.body) return cb(err || new Error('embed_fetch_failed'));
    var ep = urlMod.parse(r.url || u);
    var origin = ep && ep.protocol && ep.host ? (ep.protocol + '//' + ep.host + '/') : u;
    var unp = unpackDeanEdwards(r.body);
    var combined = unp + '\n' + r.body;
    var m3u = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(combined);
    if (m3u) return cb(null, buildOut(m3u[0], origin, null));
    var mp4 = /https?:\/\/[^"'\\\s<>]+\.mp4[^"'\\\s<>]*/i.exec(combined);
    if (mp4) return cb(null, buildOut(mp4[0], origin, null));
    return cb(new Error('no_stream_found'));
  });
}

function handleCineVipRequest(req, res, parsedReq, pathname) {
  var q = parseQueryStr(parsedReq.query || '');
  if (pathname === '/cinevip/list') {
    var cat = String(q.cat || 'estrenos').toLowerCase();
    var page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    var cacheKey = cat + ':' + page;
    var hit = cineVipListCache[cacheKey];
    if (hit && (Date.now() - hit.ts) < 600000 && hit.items && hit.items.length) {
      return sendJson(res, 200, { ok: true, cat: cat, page: page, base: hit.base, items: hit.items, cached: true });
    }
    var pathMap = {
      estrenos: '/peliculas/estrenos',
      peliculas: '/peliculas',
      series: '/series',
      animes: '/animes'
    };
    var relPath = (pathMap[cat] || '/peliculas/estrenos') + (page > 1 ? ('?page=' + page) : '');
    return getCineVipBase(function (_, baseOrigin) {
      cineVipHttp(baseOrigin + relPath, { headers: { 'Referer': baseOrigin + '/' }, timeout: 10000 }, function (err, r) {
        if (err || !r || r.status !== 200) {
          return sendJson(res, 502, { ok: false, error: err ? err.message : ('HTTP ' + (r ? r.status : 0)) });
        }
        var items = parseCineVipCards(r.body, baseOrigin);
        if (items.length) cineVipListCache[cacheKey] = { ts: Date.now(), base: baseOrigin, items: items };
        return sendJson(res, 200, { ok: true, cat: cat, page: page, base: baseOrigin, items: items });
      });
    });
  }

  if (pathname === '/cinevip/search') {
    var query = String(q.q || '').trim();
    if (!query) return sendJson(res, 200, { ok: true, items: [] });
    return getCineVipBase(function (_, baseOrigin) {
      cineVipHttp(baseOrigin + '/search?s=' + encodeURIComponent(query), { headers: { 'Referer': baseOrigin + '/' }, timeout: 10000 }, function (err, r) {
        if (err || !r || r.status !== 200) {
          return sendJson(res, 502, { ok: false, error: err ? err.message : ('HTTP ' + (r ? r.status : 0)) });
        }
        var items = parseCineVipCards(r.body, baseOrigin);
        return sendJson(res, 200, { ok: true, query: query, base: baseOrigin, items: items });
      });
    });
  }

  if (pathname === '/cinevip/detail') {
    var rel = String(q.path || '').trim();
    if (!rel || rel.charAt(0) !== '/') return sendJson(res, 400, { ok: false, error: 'invalid_path' });
    return getCineVipBase(function (_, baseOrigin) {
      cineVipHttp(baseOrigin + rel, { headers: { 'Referer': baseOrigin + '/' }, timeout: 10000 }, function (err, r) {
        if (err || !r || r.status !== 200) {
          return sendJson(res, 502, { ok: false, error: err ? err.message : ('HTTP ' + (r ? r.status : 0)) });
        }
        var html = r.body;
        var titleM = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
        var title = titleM ? cineVipDecodeEntities(titleM[1].replace(/<[^>]+>/g, '')) : '';
        var synM = /<div[^>]*class="[^"]*text-large[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(html) ||
                   /<meta[^>]+name="description"[^>]+content="([^"]+)"/i.exec(html);
        var synopsis = synM ? cineVipDecodeEntities(synM[1].replace(/<[^>]+>/g, '')) : '';
        var embeds = [];
        var seenEmb = Object.create(null);
        var junkEmb = /youtube\.com|youtu\.be|googletagmanager\.com|facebook\.com|twitter\.com|instagram\.com|imdb\.com/i;
        var embRe = /https?:\/\/[a-z0-9.-]+\/(?:e|embed|v)\/[a-zA-Z0-9_-]+/gi;
        var em;
        while ((em = embRe.exec(html)) !== null) {
          var eu = em[0];
          if (junkEmb.test(eu)) continue;
          if (!seenEmb[eu]) {
            seenEmb[eu] = true;
            embeds.push(eu);
          }
        }
        // Priorizar Vidara primero (1080p HLS directo y rapido), luego StreamWish espejos
        embeds.sort(function (a, b) {
          var va = /vidara\./i.test(a) ? 0 : (/streamwish\.|playerwish\.|cdnwish\.|swdyu\./i.test(a) ? 1 : (/voe\.|filemoon\./i.test(a) ? 2 : 3));
          var vb = /vidara\./i.test(b) ? 0 : (/streamwish\.|playerwish\.|cdnwish\.|swdyu\./i.test(b) ? 1 : (/voe\.|filemoon\./i.test(b) ? 2 : 3));
          return va - vb;
        });
        var episodes = [];
        var seenEp = Object.create(null);
        var epRe = /<a[^>]+href="(\/ver\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        var epm;
        while ((epm = epRe.exec(html)) !== null) {
          var ePath = epm[1];
          if (seenEp[ePath]) continue;
          seenEp[ePath] = true;
          var eLabel = cineVipDecodeEntities(epm[2].replace(/<[^>]+>/g, '')) || ePath.split('/').pop();
          episodes.push({ path: ePath, label: eLabel });
        }
        return sendJson(res, 200, {
          ok: true,
          path: rel,
          base: baseOrigin,
          title: title,
          synopsis: synopsis,
          embeds: embeds,
          episodes: episodes
        });
      });
    });
  }

  if (pathname === '/cinevip/resolve') {
    var embedUrl = String(q.url || '').trim();
    if (!embedUrl) return sendJson(res, 400, { ok: false, error: 'missing_url' });
    return getCineVipBase(function (_, baseOrigin) {
      resolveCineVipEmbed(embedUrl, baseOrigin + '/', function (err, out) {
        if (err || !out) return sendJson(res, 502, { ok: false, error: err ? err.message : 'resolve_failed' });
        return sendJson(res, 200, out);
      });
    });
  }

  return sendJson(res, 404, { ok: false, error: 'unknown_cinevip_route' });
}
/* ==================== END CINE VIP ==================== */

function startServer() {
  if (server) return;
  server = http.createServer(function (req, res) {
    touchActivity();
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Range'
        });
        res.end();
        return;
      }
      var parsedReq = urlMod.parse(req.url || '/');
      var p = parsedReq.pathname || '/';
      if (p === '/health' && req.method === 'GET') {
        var hostInfo = (global && global.__XE_PROXY_HOST__ && typeof global.__XE_PROXY_HOST__.getHealthMeta === 'function')
          ? global.__XE_PROXY_HOST__.getHealthMeta(PROXY_VER) : null;
        var healthObj = {
          ok: true,
          service: 'xe-local-proxy',
          port: PORT,
          ver: PROXY_VER,
          rulesVer: rulesVer,
          caps: ['hls', 'fetch', 'lowram', 'seq1', 'stream-proxy', 'sysinfo', 'seamless', 'doh', 'ota', 'tls13', 'rules', 'cinevip']
        };
        if (hostInfo) {
          healthObj.otaCapable = !!hostInfo.otaCapable;
          healthObj.otaMode = hostInfo.otaMode || 'base';
          healthObj.otaRev = Number(hostInfo.otaRev || 0);
          healthObj.otaSha256 = String(hostInfo.otaSha256 || '');
        }
        return sendJson(res, 200, healthObj);
      }
      if (p === '/ota-rules' && req.method === 'POST') {
        var rChunks = [];
        var rSize = 0;
        req.on('data', function (c) { rSize += c.length; if (rSize <= 262144) rChunks.push(c); });
        req.on('end', function () {
          try {
            var body = JSON.parse(Buffer.concat(rChunks).toString('utf8') || '{}');
            var rawRules = typeof body.rules === 'string' ? body.rules : JSON.stringify(body.rules || {});
            if (!verifyRulesSig(rawRules, body.sha256, body.sig)) {
              return sendJson(res, 403, { ok: false, error: 'bad_signature' });
            }
            if (!applyJsonRules(rawRules, body.ver)) {
              return sendJson(res, 422, { ok: false, error: 'invalid_rules_json' });
            }
            return sendJson(res, 200, { ok: true, rulesVer: rulesVer });
          } catch (_) {
            return sendJson(res, 400, { ok: false, error: 'bad_json' });
          }
        });
        return;
      }
      if (p === '/ota-status' && req.method === 'GET') {
        if (global && global.__XE_PROXY_HOST__ && typeof global.__XE_PROXY_HOST__.handleOtaStatus === 'function') {
          return global.__XE_PROXY_HOST__.handleOtaStatus(req, res, PROXY_VER);
        }
        return sendJson(res, 200, { ok: true, otaCapable: false, mode: 'standalone', ver: PROXY_VER });
      }
      if (p === '/ota-update' && req.method === 'POST') {
        if (global && global.__XE_PROXY_HOST__ && typeof global.__XE_PROXY_HOST__.handleOtaUpdate === 'function') {
          return global.__XE_PROXY_HOST__.handleOtaUpdate(req, res);
        }
        return sendJson(res, 501, { ok: false, error: 'ota_host_unavailable' });
      }
      if (p === '/dns-status' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          winner: DOH_PROVIDERS[dohWinnerIdx] ? DOH_PROVIDERS[dohWinnerIdx].name : 'none',
          providers: DOH_PROVIDERS.map(function (pr) { return pr.name + ' (' + pr.ip + ')'; }),
          stats: dohStats,
          cachedHosts: Object.keys(dohCache).length
        });
      }
      if (p === '/dns-test' && req.method === 'GET') {
        var dq = parseQueryStr(parsedReq.query || '');
        var testHost = String(dq.host || 'deuw.hetvomaug.com').trim();
        var skipP = String(dq.skip || '').trim();
        var isFresh = dq.fresh === '1' || dq.fresh === 'true';
        return resolveHostWithDoh(testHost, { fresh: isFresh, skip: skipP }, function (err, ip, prov, ms) {
          sendJson(res, err ? 502 : 200, {
            ok: !err,
            host: testHost,
            ip: ip,
            provider: prov,
            ms: ms,
            skipped: skipP || null,
            error: err ? String(err.message || err) : null
          });
        });
      }
      if (p === '/tls13-test' && req.method === 'GET') {
        var tq = parseQueryStr(parsedReq.query || '');
        var tHost = String(tq.host || 'raw.githubusercontent.com').trim();
        var tPath = String(tq.path || '/reyesdjrey-ui/Samsung-Xuper/exp-tizen4/ota/manifest.json');
        var t0 = Date.now();
        return tls13HttpRequest({ host: tHost, path: tPath, timeoutMs: 8000 }, function (tErr, tRes) {
          if (tErr) return sendJson(res, 502, { ok: false, host: tHost, error: String(tErr.message || tErr), ms: Date.now() - t0, node: process.version, openssl: process.versions && process.versions.openssl });
          sendJson(res, 200, { ok: true, host: tHost, status: tRes.status, bytes: tRes.body.length, ms: Date.now() - t0, node: process.version, openssl: process.versions && process.versions.openssl });
        });
      }
      if (p === '/sysinfo' && req.method === 'GET') {
        return handleSysInfo(res);
      }
      if (p === '/stream-proxy' && (req.method === 'GET' || req.method === 'HEAD')) {
        return handleStreamProxy(req, res, parsedReq);
      }
      if (p === '/clear-cache' && (req.method === 'POST' || req.method === 'GET')) {
        clearSegCache();
        return sendJson(res, 200, { ok: true, cleared: true });
      }
      if (p === '/stats' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, recent: statsLog.slice(-10) });
      }
      if (p === '/open' && req.method === 'POST') {
        return handleOpen(req, res);
      }
      if (p === '/fetch' && req.method === 'POST') {
        return handleFetch(req, res);
      }
      if (p.indexOf('/cinevip/') === 0 && req.method === 'GET') {
        return handleCineVipRequest(req, res, parsedReq, p);
      }
      var parts = p.split('/');
      if (parts.length >= 3 && parts[1] === 'seamless') {
        return handleSeamlessRequest(req, res, parsedReq, parts);
      }
      if (parts.length >= 4 && (parts[1] === 'm' || parts[1] === 'v' || parts[1] === 's')) {
        var kind = parts[1];
        var sid = parts[2];
        var tail = parts.slice(3).join('/');
        var sess = getSession(sid);
        if (!sess) return sendJson(res, 404, { ok: false, error: 'session_expired' });
        if (kind === 'm') {
          var upUrl = sess.origin + '/live/' + sess.mediaCode + '.m3u8';
          return fetchUpstreamBuffer(upUrl, sess, 0, 8000, function (err, status, buf, ms) {
            if (err || status !== 200 || !buf || !buf.length) {
              recordStat('m_err', ms || 0, 0, err ? err.message : ('HTTP' + status));
              return sendJson(res, 502, { ok: false, status: status || 0, error: err ? err.message : 'empty' });
            }
            recordStat('m_ok', ms || 0, buf.length, '');
            var rewritten = rewriteM3u8(buf.toString('utf8'), sid, upUrl, sess);
            var outBuf = makeBuf(rewritten, 'utf8');
            res.writeHead(200, {
              'Content-Type': 'application/vnd.apple.mpegurl',
              'Cache-Control': 'no-store',
              'Content-Length': outBuf.length,
              'Access-Control-Allow-Origin': '*'
            });
            res.end(outBuf);
          });
        }
        var enc = tail.replace(/\.(m3u8|ts)$/i, '');
        var target = b64uDec(enc);
        if (!/^https?:\/\//i.test(target)) {
          if (target.charAt(0) !== '/') target = '/' + target;
          target = sess.origin + target;
        }
        if (kind === 'v') {
          return fetchUpstreamBuffer(target, sess, 0, 8000, function (err, status, buf, ms) {
            if (err || status !== 200 || !buf || !buf.length) {
              recordStat('v_err', ms || 0, 0, err ? err.message : ('HTTP' + status));
              return sendJson(res, 502, { ok: false, status: status || 0 });
            }
            recordStat('v_ok', ms || 0, buf.length, '');
            var rewritten = rewriteM3u8(buf.toString('utf8'), sid, target, sess);
            var outBuf = makeBuf(rewritten, 'utf8');
            res.writeHead(200, {
              'Content-Type': 'application/vnd.apple.mpegurl',
              'Cache-Control': 'no-store',
              'Content-Length': outBuf.length,
              'Access-Control-Allow-Origin': '*'
            });
            res.end(outBuf);
          });
        }
        return serveSegment(target, sess, res);
      }
      sendJson(res, 404, { ok: false, error: 'not_found' });
    } catch (topEx) {
      recordStat('top_ex', 0, 0, String(topEx && topEx.message || topEx));
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'top_' + String(topEx && topEx.message || topEx) });
      else try { res.end(); } catch (e) {}
    }
  });
  server.on('connection', function (sock) {
    activeSockets.push(sock);
    sock.on('close', function () {
      var idx = activeSockets.indexOf(sock);
      if (idx !== -1) activeSockets.splice(idx, 1);
    });
  });
  server.on('error', function (err) {
    recordStat('srv_err', 0, 0, String(err && err.message || err));
  });
  server.listen(PORT, '127.0.0.1', function () {
    touchActivity();
    recordStat('listen', 0, 0, 'ok');
    try {
      if (global && global.__XE_PROXY_HOST__ && typeof global.__XE_PROXY_HOST__.markHealthy === 'function') {
        global.__XE_PROXY_HOST__.markHealthy(PROXY_VER);
      }
    } catch (_) {}
    // Desactivado en Tizen 4.0-7.0: Smack en Tizen 5.5+ real bloquea execve desde data/
    // setTimeout(function () { tryHandoffToRustHelper(); }, 3000);
    if (idleTimer) clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var idleMs = Date.now() - lastActivityAt;
      if (idleMs > 15000) clearSegCache();
      if (idleMs >= IDLE_EXIT_MS) {
        try { clearInterval(idleTimer); idleTimer = null; } catch (e) {}
        try { if (server) server.close(); server = null; } catch (e) {}
        try { process.exit(0); } catch (e) {}
      }
    }, 30000);
  });
}

var _rustHandoffStarted = false;
var RUST_OTA_VER = 18;
var RUST_OTA_FILES = {
  arm: { file: 'xe-t3-rust-helper-arm', sha256: 'a2d77cca1ec220b4d4d5603b3474162e56fe3651eb2afbf8930b7f310e12cf28' },
  x86: { file: 'xe-t3-rust-helper-x86', sha256: 'bce8a00cbccb2841cd08d6768fb9dd1a0b2239159007535449ef041e80d1ea4e' }
};
var RUST_OTA_BASES = [
  'http://eclex-legacy-gate.eclecticempire03.workers.dev/ota-exp/tizen3/',
  'http://xuper-diag.eclecticempire03.workers.dev/ota-exp/tizen3/'
];

function tryHandoffToRustHelper() {
  if (_rustHandoffStarted) return;
  _rustHandoffStarted = true;
  try {
    var pathMod = require('path');
    var cryptoMod = require('crypto');
    var cpMod = require('child_process');
    var archKey = (String(process.arch || '').toLowerCase().indexOf('arm') !== -1) ? 'arm' : 'x86';
    var meta = RUST_OTA_FILES[archKey];
    if (!meta) return;

    var dataDir = '';
    try {
      var mPkg = String(__dirname || '').match(/\/([A-Za-z0-9_]+)\/res\/wgt/);
      if (mPkg && mPkg[1]) dataDir = '/opt/usr/home/owner/apps_rw/' + mPkg[1] + '/data';
    } catch (_) {}
    if (!dataDir) {
      try {
        var stDir = global && global.__XE_PROXY_HOST__ && global.__XE_PROXY_HOST__.getHealthMeta ? '' : '';
        dataDir = '/opt/usr/home/owner/apps_rw/XupEcExp01/data';
      } catch (_) {}
    }
    if (!fs.existsSync(dataDir)) {
      try { fs.mkdirSync(dataDir); } catch (_) { return; }
    }
    var dstPath = pathMod.join(dataDir, meta.file);

    function sha256File(p) {
      try {
        if (!fs.existsSync(p)) return '';
        var buf = fs.readFileSync(p);
        return cryptoMod.createHash('sha256').update(buf).digest('hex').toLowerCase();
      } catch (_) { return ''; }
    }

    function performHandoff() {
      if (sha256File(dstPath) !== meta.sha256) return;
      try { fs.chmodSync(dstPath, 493); } catch (_) {}
      recordStat('rust_handoff', 0, 0, archKey + '_v' + RUST_OTA_VER);
      if (idleTimer) { try { clearInterval(idleTimer); } catch (_) {} idleTimer = null; }
      var srvToClose = server;
      server = null;
      while (activeSockets.length) {
        var sk = activeSockets.pop();
        try { sk.destroy(); } catch (_) {}
      }
      function spawnNow() {
        try {
          var child = cpMod.spawn(dstPath, [], {
            env: { XE_PORT: String(PORT), PATH: process.env.PATH || '/usr/bin:/bin' },
            detached: true,
            stdio: 'ignore'
          });
          child.unref();
          setTimeout(function () {
            var req = http.get('http://127.0.0.1:' + PORT + '/health', function (r) {
              var chunks = [];
              r.on('data', function (c) { chunks.push(c); });
              r.on('end', function () {
                var txt = Buffer.concat(chunks).toString('utf8');
                if (r.statusCode === 200 && txt.indexOf('rust-tls13') !== -1) {
                  try { process.exit(0); } catch (_) {}
                } else {
                  startServer();
                }
              });
            });
            req.on('error', function () { startServer(); });
            req.setTimeout(2000, function () { try { req.abort(); } catch (_) {} startServer(); });
          }, 700);
        } catch (_) {
          startServer();
        }
      }
      if (srvToClose) {
        try { srvToClose.close(spawnNow); } catch (_) { spawnNow(); }
      } else {
        spawnNow();
      }
    }

    if (sha256File(dstPath) === meta.sha256) {
      return performHandoff();
    }

    // Check if bundled in ../bin/ with matching sha256
    try {
      var bundled = pathMod.resolve(__dirname, '..', 'bin', meta.file);
      if (sha256File(bundled) === meta.sha256) {
        fs.writeFileSync(dstPath, fs.readFileSync(bundled));
        return performHandoff();
      }
    } catch (_) {}

    // Download signed Rust binary over plain HTTP OTA mirror
    function downloadFrom(idx) {
      if (idx >= RUST_OTA_BASES.length) return;
      var url = RUST_OTA_BASES[idx] + meta.file;
      var req = http.get(url, function (res) {
        if (res.statusCode !== 200) {
          res.resume();
          return downloadFrom(idx + 1);
        }
        var chunks = [];
        var total = 0;
        res.on('data', function (c) {
          total += c.length;
          if (total <= 2 * 1024 * 1024) chunks.push(c);
        });
        res.on('end', function () {
          try {
            var buf = Buffer.concat(chunks);
            var gotSha = cryptoMod.createHash('sha256').update(buf).digest('hex').toLowerCase();
            if (gotSha !== meta.sha256) return downloadFrom(idx + 1);
            var tmpPath = dstPath + '.tmp';
            fs.writeFileSync(tmpPath, buf);
            fs.chmodSync(tmpPath, 493);
            fs.renameSync(tmpPath, dstPath);
            performHandoff();
          } catch (_) {
            downloadFrom(idx + 1);
          }
        });
      });
      req.on('error', function () { downloadFrom(idx + 1); });
      req.setTimeout(15000, function () { try { req.abort(); } catch (_) {} downloadFrom(idx + 1); });
    }
    downloadFrom(0);
  } catch (_) {}
}

module.exports.onStart = function () { startServer(); };
module.exports.onRequest = function () { startServer(); };
module.exports.onExit = function () {
  if (idleTimer) { try { clearInterval(idleTimer); } catch (e) {} idleTimer = null; }
  var sids = Object.keys(seamlessSessions);
  for (var si = 0; si < sids.length; si++) stopSeamlessSession(sids[si]);
  clearSegCache();
  if (server) {
    try { server.close(); } catch (e) {}
    server = null;
  }
  while (activeSockets.length) {
    var sk = activeSockets.pop();
    try { sk.destroy(); } catch (e) {}
  }
};
