#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const crateDir = path.join(__dirname, 'xe-wasm-core');
const targetDir = process.env.CARGO_TARGET_DIR || '/tmp/xe-wasm-target';

execFileSync('cargo', ['build', '--release', '--target', 'wasm32-unknown-unknown'], {
  cwd: crateDir,
  env: Object.assign({}, process.env, { CARGO_TARGET_DIR: targetDir }),
  stdio: 'inherit'
});

const wasmPath = path.join(targetDir, 'wasm32-unknown-unknown', 'release', 'xe_wasm_core.wasm');
const wasmBuf = fs.readFileSync(wasmPath);
const wasmB64 = wasmBuf.toString('base64');
const sizeKb = Number((wasmBuf.length / 1024).toFixed(1));

const outJs = `/* Xuper Eclectic — Pure Rust WebAssembly Accelerator (ES5 wrapper, Tizen 4.0-10.0, auto-fallback on Tizen 3.0) */
(function (w) {
  "use strict";
  var WASM_B64 = "${wasmB64}";
  var WASM_BYTES_LEN = ${wasmBuf.length};
  var WASM_SIZE_KB = ${sizeKb};

  var _ex = null;
  var _mem = null;
  var _u32 = null;
  var _workPtr = 0, _workCap = 0;
  var _outPtr = 0, _outCap = 0;
  var _keyPtr = 0, _ivPtr = 0;
  var _spanPtr = 0, _spanCap = 0;
  var _ready = false;
  var _initMs = 0;
  var _ops = 0;
  var _version = 0;
  var _err = "";

  function b64ToBytes(b64) {
    if (typeof Buffer === "function" && typeof Buffer.from === "function") {
      return new Uint8Array(Buffer.from(b64, "base64"));
    }
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function strToUtf8(str) {
    var s = String(str || "");
    if (typeof TextEncoder === "function") {
      try { return new TextEncoder().encode(s); } catch (_) {}
    }
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function utf8ToStr(bytes, start, end) {
    if (typeof TextDecoder === "function") {
      try { return new TextDecoder("utf-8").decode(bytes.subarray(start, end)); } catch (_) {}
    }
    var out = "";
    var i = start;
    while (i < end) {
      var b0 = bytes[i++];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if ((b0 & 0xe0) === 0xc0 && i < end) {
        out += String.fromCharCode(((b0 & 0x1f) << 6) | (bytes[i++] & 0x3f));
      } else if ((b0 & 0xf0) === 0xe0 && i + 1 < end) {
        var b1 = bytes[i++], b2 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
      } else if ((b0 & 0xf8) === 0xf0 && i + 2 < end) {
        var c1 = bytes[i++], c2 = bytes[i++], c3 = bytes[i++];
        var cp = (((b0 & 0x07) << 18) | ((c1 & 0x3f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f)) - 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function bytesToHex(bytes, start, len) {
    var hex = "0123456789abcdef";
    var out = "";
    for (var i = 0; i < len; i++) {
      var b = bytes[start + i];
      out += hex.charAt((b >> 4) & 15) + hex.charAt(b & 15);
    }
    return out;
  }

  function memView() {
    if (!_ex) return null;
    if (!_mem || _mem.buffer !== _ex.memory.buffer) {
      _mem = new Uint8Array(_ex.memory.buffer);
      _u32 = new Uint32Array(_ex.memory.buffer);
    }
    return _mem;
  }

  function bindExports(ex, t0) {
    if (!ex || !ex.memory || !ex.xe_sha256 || !ex.xe_md5 || !ex.xe_aes128_cbc_decrypt) return;
    _ex = ex;
    _workPtr = ex.work_ptr();
    _workCap = ex.work_cap();
    _outPtr = ex.out_ptr();
    _outCap = ex.out_cap();
    _keyPtr = ex.key_ptr();
    _ivPtr = ex.iv_ptr();
    _spanPtr = ex.span_ptr();
    _spanCap = ex.span_cap();
    _version = ex.xe_version ? ex.xe_version() : 200;
    memView();
    _initMs = Math.max(1, Date.now() - t0);
    _ready = true;
    try { console.log("[xe-wasm-core] Rust WASM v" + _version + " listo (" + WASM_SIZE_KB + " KB, " + _initMs + " ms)"); } catch (_) {}
  }

  function initWasm() {
    if (typeof WebAssembly === "undefined") {
      _err = "no_webassembly";
      return;
    }
    var t0 = Date.now();
    try {
      var bytes = b64ToBytes(WASM_B64);
      if (typeof WebAssembly.instantiate === "function") {
        WebAssembly.instantiate(bytes, {}).then(function (res) {
          bindExports(res && res.instance ? res.instance.exports : null, t0);
        }, function (e) {
          _err = String(e && e.message || e);
        });
      }
    } catch (ex) {
      _err = String(ex && ex.message || ex);
    }
  }

  function sha256Hex(input) {
    if (!_ready) return "";
    var raw = (input instanceof Uint8Array) ? input : strToUtf8(input);
    if (raw.length > _workCap) return "";
    var mv = memView();
    mv.set(raw, _workPtr);
    var n = _ex.xe_sha256(raw.length);
    if (n !== 32) return "";
    _ops++;
    return bytesToHex(mv, _outPtr, 32);
  }

  function md5Hex(input) {
    if (!_ready) return "";
    var raw = (input instanceof Uint8Array) ? input : strToUtf8(input);
    if (raw.length > _workCap) return "";
    var mv = memView();
    mv.set(raw, _workPtr);
    var n = _ex.xe_md5(raw.length);
    if (n !== 16) return "";
    _ops++;
    return bytesToHex(mv, _outPtr, 16);
  }

  function crc32(input) {
    if (!_ready) return 0;
    var raw = (input instanceof Uint8Array) ? input : strToUtf8(input);
    if (raw.length > _workCap) return 0;
    var mv = memView();
    mv.set(raw, _workPtr);
    _ops++;
    return (_ex.xe_crc32(raw.length) >>> 0);
  }

  function aes128CbcDecrypt(keyBytes, ivBytes, cipherBytes) {
    if (!_ready || !keyBytes || !ivBytes || !cipherBytes) return null;
    if (keyBytes.length !== 16 || ivBytes.length !== 16) return null;
    if (cipherBytes.length === 0 || (cipherBytes.length % 16) !== 0 || cipherBytes.length > _workCap || cipherBytes.length > _outCap) return null;
    var mv = memView();
    mv.set(keyBytes, _keyPtr);
    mv.set(ivBytes, _ivPtr);
    mv.set(cipherBytes, _workPtr);
    var n = _ex.xe_aes128_cbc_decrypt(cipherBytes.length);
    if (n < 0) return null;
    _ops++;
    var copy = new Uint8Array(n);
    copy.set(mv.subarray(_outPtr, _outPtr + n));
    return copy;
  }

  function aes128CbcEncrypt(keyBytes, ivBytes, plainBytes) {
    if (!_ready || !keyBytes || !ivBytes || !plainBytes) return null;
    if (keyBytes.length !== 16 || ivBytes.length !== 16) return null;
    if (plainBytes.length + 16 > _outCap || plainBytes.length > _workCap) return null;
    var mv = memView();
    mv.set(keyBytes, _keyPtr);
    mv.set(ivBytes, _ivPtr);
    mv.set(plainBytes, _workPtr);
    var n = _ex.xe_aes128_cbc_encrypt(plainBytes.length);
    if (n <= 0) return null;
    _ops++;
    var copy = new Uint8Array(n);
    copy.set(mv.subarray(_outPtr, _outPtr + n));
    return copy;
  }

  function unsealEpicKey() {
    if (!_ready || !_ex.xe_epic_unseal_key) return "";
    var n = _ex.xe_epic_unseal_key(0x58453138);
    if (n !== 32) return "";
    var mv = memView();
    var s = utf8ToStr(mv, _outPtr, _outPtr + 32);
    try { _ex.xe_secure_wipe_out(32); } catch (_) {}
    _ops++;
    return s;
  }

  function parseM3uEntries(rawText) {
    if (!_ready || !rawText) return null;
    var raw = strToUtf8(rawText);
    if (raw.length === 0 || raw.length > _workCap) return null;
    var mv = memView();
    mv.set(raw, _workPtr);
    var count = _ex.xe_m3u_parse(raw.length);
    if (count < 0) return null;
    _ops++;
    var baseIdx = _spanPtr >>> 2;
    var out = [];
    for (var i = 0; i < count; i++) {
      var o = baseIdx + (i * 4);
      var extOff = _u32[o];
      var extLen = _u32[o + 1];
      var urlOff = _u32[o + 2];
      var urlLen = _u32[o + 3];
      out.push({
        extinf: extLen > 0 ? utf8ToStr(mv, _workPtr + extOff, _workPtr + extOff + extLen) : "",
        url: urlLen > 0 ? utf8ToStr(mv, _workPtr + urlOff, _workPtr + urlOff + urlLen) : ""
      });
    }
    return out;
  }

  var AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

  function splitAnnexB(u8) {
    if (!_ready || !_ex.xe_split_annexb || !u8 || u8.length < 3 || u8.length > _workCap) return null;
    var mv = memView();
    mv.set(u8, _workPtr);
    var count = _ex.xe_split_annexb(u8.length);
    if (count < 0) return null;
    _ops++;
    var baseIdx = _spanPtr >>> 2;
    var out = new Array(count);
    for (var i = 0; i < count; i++) {
      var off = _u32[baseIdx + i * 2];
      var len = _u32[baseIdx + i * 2 + 1];
      out[i] = u8.subarray(off, off + len);
    }
    return out;
  }

  function splitAdts(u8) {
    if (!_ready || !_ex.xe_split_adts || !u8 || u8.length < 7 || u8.length > _workCap) return null;
    var mv = memView();
    mv.set(u8, _workPtr);
    var count = _ex.xe_split_adts(u8.length);
    if (count < 0) return null;
    _ops++;
    var baseIdx = _spanPtr >>> 2;
    var frames = new Array(count);
    for (var i = 0; i < count; i++) {
      var off = _u32[baseIdx + i * 2];
      var len = _u32[baseIdx + i * 2 + 1];
      frames[i] = u8.subarray(off, off + len);
    }
    var cfg = null;
    if (mv[_outPtr] === 1) {
      var ot = mv[_outPtr + 1];
      var fi = mv[_outPtr + 2];
      var ch = mv[_outPtr + 3];
      if (fi < AAC_RATES.length && ch > 0) {
        cfg = { objectType: ot, freqIndex: fi, channels: ch, sampleRate: AAC_RATES[fi] };
      }
    }
    return { frames: frames, config: cfg };
  }

  function rbsp(u8) {
    if (!_ready || !_ex.xe_rbsp || !u8 || u8.length === 0 || u8.length > _workCap || u8.length > _outCap) return null;
    var mv = memView();
    mv.set(u8, _workPtr);
    var n = _ex.xe_rbsp(u8.length);
    if (n < 0) return null;
    _ops++;
    var copy = new Uint8Array(n);
    copy.set(mv.subarray(_outPtr, _outPtr + n));
    return copy;
  }

  initWasm();

  var api = {
    isReady: function () { return _ready; },
    sha256Hex: sha256Hex,
    md5Hex: md5Hex,
    crc32: crc32,
    aes128CbcDecrypt: aes128CbcDecrypt,
    aes128CbcEncrypt: aes128CbcEncrypt,
    unsealEpicKey: unsealEpicKey,
    parseM3uEntries: parseM3uEntries,
    splitAnnexB: splitAnnexB,
    splitAdts: splitAdts,
    rbsp: rbsp,
    strToUtf8: strToUtf8,
    utf8ToStr: utf8ToStr,
    getInfo: function () {
      return {
        ready: _ready,
        engine: _ready ? "rust-wasm" : "js-fallback",
        version: _version,
        sizeKb: WASM_SIZE_KB,
        bytes: WASM_BYTES_LEN,
        initMs: _initMs,
        ops: _ops,
        err: _err
      };
    }
  };

  w.XuperWasm = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})("undefined" !== typeof globalThis ? globalThis : ("undefined" !== typeof window ? window : this));
`;

const outPath = path.join(rootDir, 'core', 'net', 'xe-wasm-core.js');
fs.writeFileSync(outPath, outJs, 'utf8');
execFileSync(process.execPath, ['-c', outPath], { stdio: 'inherit' });
console.log('[build-wasm-js] Generated:', outPath, 'wasmKB:', sizeKb, 'jsKB:', (Buffer.byteLength(outJs, 'utf8') / 1024).toFixed(1));
