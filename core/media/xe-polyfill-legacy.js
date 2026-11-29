/* Xuper Eclectic - Polyfills para motores WebKit antiguos (Tizen 2.4 / WebKit 538.1). ES5 puro.
 * Se carga ANTES de xe-polyfill.js. Todo se define solo si falta (feature-detect) y como
 * propiedad no enumerable, para no alterar bucles for..in. */
(function (w) {
  'use strict';
  var d = w.document;
  function def(o, k, f) {
    if (!o || typeof o[k] === 'function') return;
    try { Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); } catch (e) { try { o[k] = f; } catch (e2) {} }
  }
  function rel(v, len, dflt) {
    if (v === undefined) return dflt;
    v = Number(v) || 0; v = v < 0 ? Math.ceil(v) : Math.floor(v);
    return v < 0 ? Math.max(len + v, 0) : Math.min(v, len);
  }

  /* ---- Number / Math / String / Array / Object ---- */
  var N = w.Number;
  def(N, 'isFinite', function (v) { return typeof v === 'number' && isFinite(v); });
  def(N, 'isNaN', function (v) { return typeof v === 'number' && v !== v; });
  def(N, 'isInteger', function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; });
  def(N, 'parseFloat', parseFloat); def(N, 'parseInt', parseInt);
  if (N.EPSILON === undefined) N.EPSILON = 2.220446049250313e-16;
  if (N.MAX_SAFE_INTEGER === undefined) N.MAX_SAFE_INTEGER = 9007199254740991;
  if (N.MIN_SAFE_INTEGER === undefined) N.MIN_SAFE_INTEGER = -9007199254740991;
  var M = w.Math;
  def(M, 'trunc', function (x) { x = Number(x); return x < 0 ? Math.ceil(x) : Math.floor(x); });
  def(M, 'sign', function (x) { x = Number(x); return x > 0 ? 1 : x < 0 ? -1 : x; });
  def(M, 'log2', function (x) { return Math.log(x) / Math.LN2; });
  def(M, 'log10', function (x) { return Math.log(x) / Math.LN10; });
  def(M, 'cbrt', function (x) { x = Number(x); return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3); });
  def(M, 'log1p', function (x) { return Math.log(1 + x); });
  def(M, 'expm1', function (x) { return Math.exp(x) - 1; });
  def(M, 'hypot', function () { var s = 0; for (var i = 0; i < arguments.length; i++) s += arguments[i] * arguments[i]; return Math.sqrt(s); });
  def(M, 'imul', function (a, b) {
    var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
    return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0);
  });
  def(M, 'clz32', function (x) { x = x >>> 0; if (x === 0) return 32; var n = 0; while ((x & 0x80000000) === 0) { x <<= 1; n++; } return n; });
  def(M, 'fround', function (x) { return typeof Float32Array === 'function' ? (new Float32Array([x]))[0] : Number(x); });

  def(String.prototype, 'repeat', function (n) {
    n = Math.floor(Number(n) || 0); if (n < 0 || n === Infinity) throw new RangeError('Invalid count value');
    var s = String(this), r = ''; while (n > 0) { if (n & 1) r += s; n >>= 1; if (n) s += s; } return r;
  });
  def(String.prototype, 'codePointAt', function (i) {
    var s = String(this); i = i || 0; var c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { var c2 = s.charCodeAt(i + 1); if (c2 >= 0xDC00 && c2 <= 0xDFFF) return (c - 0xD800) * 0x400 + c2 - 0xDC00 + 0x10000; }
    return c;
  });
  def(String, 'fromCodePoint', function () {
    var o = '';
    for (var i = 0; i < arguments.length; i++) {
      var c = arguments[i];
      if (c > 0xFFFF) { c -= 0x10000; o += String.fromCharCode(0xD800 + (c >> 10), 0xDC00 + (c & 1023)); } else o += String.fromCharCode(c);
    }
    return o;
  });
  def(Array.prototype, 'fill', function (v, s, e) {
    var len = this.length >>> 0; s = rel(s, len, 0); e = rel(e, len, len);
    for (var i = s; i < e; i++) this[i] = v; return this;
  });
  def(Array, 'of', function () { return Array.prototype.slice.call(arguments); });
  def(Array, 'from', function (src, mapFn, thisArg) {
    if (src === null || src === undefined) throw new TypeError('Array.from requiere un objeto iterable');
    var out = [], i;
    if (src._k && src._v) { for (i = 0; i < src._k.length; i++) out.push([src._k[i], src._v[i]]); }
    else if (src._k) { for (i = 0; i < src._k.length; i++) out.push(src._k[i]); }
    else if (typeof src === 'string' || typeof src.length === 'number') { for (i = 0; i < src.length; i++) out.push(src[i]); }
    else if (typeof src.forEach === 'function') { src.forEach(function (v) { out.push(v); }); }
    if (typeof mapFn === 'function') for (i = 0; i < out.length; i++) out[i] = mapFn.call(thisArg, out[i], i);
    return out;
  });
  def(Object, 'is', function (a, b) { return a === b ? (a !== 0 || 1 / a === 1 / b) : (a !== a && b !== b); });

  /* ---- ArrayBuffer / TypedArrays ---- */
  def(w.ArrayBuffer, 'isView', function (v) { return !!v && typeof v.byteLength === 'number' && !!v.buffer && v.buffer instanceof w.ArrayBuffer; });
  def(w.ArrayBuffer && w.ArrayBuffer.prototype, 'slice', function (b, e) {
    var src = new Uint8Array(this), len = src.length; b = rel(b, len, 0); e = rel(e, len, len);
    var n = Math.max(e - b, 0), out = new Uint8Array(n); for (var i = 0; i < n; i++) out[i] = src[b + i]; return out.buffer;
  });
  function patchTyped(C) {
    var P = C.prototype;
    def(P, 'slice', function (s, e) { var len = this.length; s = rel(s, len, 0); e = rel(e, len, len); var n = Math.max(e - s, 0), o = new this.constructor(n); for (var i = 0; i < n; i++) o[i] = this[s + i]; return o; });
    def(P, 'fill', function (v, s, e) { var len = this.length; s = rel(s, len, 0); e = rel(e, len, len); for (var i = s; i < e; i++) this[i] = v; return this; });
    def(P, 'indexOf', function (v, f) { for (var i = rel(f, this.length, 0); i < this.length; i++) if (this[i] === v) return i; return -1; });
    def(P, 'lastIndexOf', function (v, f) { for (var i = (f === undefined ? this.length - 1 : rel(f, this.length, 0)); i >= 0; i--) if (this[i] === v) return i; return -1; });
    def(P, 'includes', function (v, f) { return this.indexOf(v, f) !== -1; });
    def(P, 'join', function (sep) { return Array.prototype.join.call(this, sep); });
    def(P, 'forEach', function (fn, t) { for (var i = 0; i < this.length; i++) fn.call(t, this[i], i, this); });
    def(P, 'map', function (fn, t) { var o = new this.constructor(this.length); for (var i = 0; i < this.length; i++) o[i] = fn.call(t, this[i], i, this); return o; });
    def(P, 'filter', function (fn, t) { var a = []; for (var i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) a.push(this[i]); var o = new this.constructor(a.length); for (var j = 0; j < a.length; j++) o[j] = a[j]; return o; });
    def(P, 'reduce', function (fn, init) { var i = 0, acc = init; if (arguments.length < 2) { acc = this[0]; i = 1; } for (; i < this.length; i++) acc = fn(acc, this[i], i, this); return acc; });
    def(P, 'reduceRight', function (fn, init) { var i = this.length - 1, acc = init; if (arguments.length < 2) { acc = this[i]; i--; } for (; i >= 0; i--) acc = fn(acc, this[i], i, this); return acc; });
    def(P, 'every', function (fn, t) { for (var i = 0; i < this.length; i++) if (!fn.call(t, this[i], i, this)) return false; return true; });
    def(P, 'some', function (fn, t) { for (var i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) return true; return false; });
    def(P, 'find', function (fn, t) { for (var i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) return this[i]; return undefined; });
    def(P, 'findIndex', function (fn, t) { for (var i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) return i; return -1; });
    def(P, 'reverse', function () { for (var i = 0, j = this.length - 1; i < j; i++, j--) { var x = this[i]; this[i] = this[j]; this[j] = x; } return this; });
    def(P, 'copyWithin', function (t, s, e) {
      var len = this.length; t = rel(t, len, 0); s = rel(s, len, 0); e = rel(e, len, len);
      var tmp = Array.prototype.slice.call(this, s, e); for (var i = 0; i < tmp.length && t + i < len; i++) this[t + i] = tmp[i]; return this;
    });
    def(P, 'sort', function (cmp) {
      var a = Array.prototype.slice.call(this);
      a.sort(cmp || function (x, y) { return x < y ? -1 : x > y ? 1 : 0; });
      for (var i = 0; i < a.length; i++) this[i] = a[i]; return this;
    });
    def(C, 'from', function (src, mapFn, thisArg) { var a = Array.from(src, mapFn, thisArg), o = new C(a.length); for (var i = 0; i < a.length; i++) o[i] = a[i]; return o; });
    def(C, 'of', function () { var o = new C(arguments.length); for (var i = 0; i < arguments.length; i++) o[i] = arguments[i]; return o; });
  }
  var TA = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array'];
  for (var ti = 0; ti < TA.length; ti++) { if (typeof w[TA[ti]] === 'function' || typeof w[TA[ti]] === 'object') { try { patchTyped(w[TA[ti]]); } catch (e) {} } }

  /* ---- TextEncoder / TextDecoder (UTF-8) ---- */
  if (typeof w.TextEncoder !== 'function') {
    w.TextEncoder = function TextEncoder() { this.encoding = 'utf-8'; };
    w.TextEncoder.prototype.encode = function (str) {
      str = String(str === undefined ? '' : str);
      var out = [], i, c, c2;
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
          c2 = str.charCodeAt(i + 1);
          if (c2 >= 0xDC00 && c2 <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00); i++; }
        }
        if (c < 0x80) out.push(c);
        else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
      return new Uint8Array(out);
    };
  }
  if (typeof w.TextDecoder !== 'function') {
    w.TextDecoder = function TextDecoder(label, opts) { this.encoding = 'utf-8'; this.fatal = !!(opts && opts.fatal); };
    w.TextDecoder.prototype.decode = function (input) {
      if (input === undefined || input === null) return '';
      var b = (input instanceof w.ArrayBuffer) ? new Uint8Array(input)
        : (input.buffer ? new Uint8Array(input.buffer, input.byteOffset || 0, input.byteLength) : input);
      var out = [], chunk = [], i = 0, n = b.length, c, cp;
      if (n >= 3 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) i = 3;
      while (i < n) {
        c = b[i++];
        if (c < 0x80) cp = c;
        else if (c >= 0xC2 && c < 0xE0 && i < n && (b[i] & 0xC0) === 0x80) cp = ((c & 31) << 6) | (b[i++] & 63);
        else if (c >= 0xE0 && c < 0xF0 && i + 1 < n && (b[i] & 0xC0) === 0x80 && (b[i + 1] & 0xC0) === 0x80) { cp = ((c & 15) << 12) | ((b[i] & 63) << 6) | (b[i + 1] & 63); i += 2; }
        else if (c >= 0xF0 && c < 0xF5 && i + 2 < n && (b[i] & 0xC0) === 0x80 && (b[i + 1] & 0xC0) === 0x80 && (b[i + 2] & 0xC0) === 0x80) { cp = ((c & 7) << 18) | ((b[i] & 63) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63); i += 3; }
        else cp = 0xFFFD;
        if (cp > 0xFFFF) { cp -= 0x10000; chunk.push(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); } else chunk.push(cp);
        if (chunk.length >= 4096) { out.push(String.fromCharCode.apply(null, chunk)); chunk = []; }
      }
      if (chunk.length) out.push(String.fromCharCode.apply(null, chunk));
      return out.join('');
    };
  }

  /* ---- Map / Set / WeakMap mínimos (iteración solo con forEach) ---- */
  function idx(keys, k) { for (var i = 0; i < keys.length; i++) { if (keys[i] === k || (k !== k && keys[i] !== keys[i])) return i; } return -1; }
  if (typeof w.Map !== 'function') {
    var MapP = function Map(iter) { this._k = []; this._v = []; if (iter && iter.length) for (var i = 0; i < iter.length; i++) this.set(iter[i][0], iter[i][1]); };
    MapP.prototype.get = function (k) { var i = idx(this._k, k); return i < 0 ? undefined : this._v[i]; };
    MapP.prototype.set = function (k, v) { var i = idx(this._k, k); if (i < 0) { this._k.push(k); this._v.push(v); } else this._v[i] = v; return this; };
    MapP.prototype.has = function (k) { return idx(this._k, k) >= 0; };
    MapP.prototype['delete'] = function (k) { var i = idx(this._k, k); if (i < 0) return false; this._k.splice(i, 1); this._v.splice(i, 1); return true; };
    MapP.prototype.clear = function () { this._k = []; this._v = []; };
    MapP.prototype.forEach = function (cb, t) { var k = this._k.slice(), v = this._v.slice(); for (var i = 0; i < k.length; i++) cb.call(t, v[i], k[i], this); };
    MapP.prototype.keys = function () { return this._k.slice(); };
    MapP.prototype.values = function () { return this._v.slice(); };
    Object.defineProperty(MapP.prototype, 'size', { get: function () { return this._k.length; } });
    w.Map = MapP;
    if (typeof w.WeakMap !== 'function') w.WeakMap = MapP;
  }
  if (typeof w.WeakMap !== 'function') w.WeakMap = w.Map;
  if (typeof w.Set !== 'function') {
    var SetP = function Set(iter) { this._k = []; if (iter && iter.length) for (var i = 0; i < iter.length; i++) this.add(iter[i]); };
    SetP.prototype.add = function (k) { if (idx(this._k, k) < 0) this._k.push(k); return this; };
    SetP.prototype.has = function (k) { return idx(this._k, k) >= 0; };
    SetP.prototype['delete'] = function (k) { var i = idx(this._k, k); if (i < 0) return false; this._k.splice(i, 1); return true; };
    SetP.prototype.clear = function () { this._k = []; };
    SetP.prototype.forEach = function (cb, t) { var k = this._k.slice(); for (var i = 0; i < k.length; i++) cb.call(t, k[i], k[i], this); };
    SetP.prototype.values = SetP.prototype.keys = function () { return this._k.slice(); };
    Object.defineProperty(SetP.prototype, 'size', { get: function () { return this._k.length; } });
    w.Set = SetP;
  }

  /* ---- DOM / Web ---- */
  if (d) {
    if (w.NodeList && !w.NodeList.prototype.forEach) def(w.NodeList.prototype, 'forEach', Array.prototype.forEach);
    if (w.HTMLCollection && !w.HTMLCollection.prototype.forEach) def(w.HTMLCollection.prototype, 'forEach', Array.prototype.forEach);
    if (w.Element) def(w.Element.prototype, 'remove', function () { if (this.parentNode) this.parentNode.removeChild(this); });
    try { new w.Event('t'); } catch (e) {
      var OE = w.Event;
      var E = function Event(type, init) { var ev = d.createEvent('Event'); ev.initEvent(type, !!(init && init.bubbles), !!(init && init.cancelable)); return ev; };
      if (OE) E.prototype = OE.prototype;
      w.Event = E;
    }
    // classList.toggle(clase, force): WebKit antiguo ignora "force" (la app lo usa ~40 veces)
    try {
      var probe = d.createElement('div');
      probe.classList.toggle('x', false);
      if (probe.classList.contains('x') && w.DOMTokenList) {
        w.DOMTokenList.prototype.toggle = function (token, force) {
          var has = this.contains(token);
          if (force === undefined) force = !has;
          if (force) { if (!has) this.add(token); } else if (has) this.remove(token);
          return !!force;
        };
      }
    } catch (e) {}
    // classList.add/remove con varios argumentos (WebKit antiguo solo acepta uno)
    try {
      var p2 = d.createElement('div');
      p2.classList.add('a', 'b');
      if (!p2.classList.contains('b') && w.DOMTokenList) {
        var oAdd = w.DOMTokenList.prototype.add, oRem = w.DOMTokenList.prototype.remove;
        w.DOMTokenList.prototype.add = function () { for (var i = 0; i < arguments.length; i++) oAdd.call(this, arguments[i]); };
        w.DOMTokenList.prototype.remove = function () { for (var i = 0; i < arguments.length; i++) oRem.call(this, arguments[i]); };
      }
    } catch (e) {}
  }
  if (!w.URL && w.webkitURL) w.URL = w.webkitURL;
  if (!w.performance) w.performance = {};
  if (!w.performance.now) { var t0 = Date.now(); w.performance.now = function () { return Date.now() - t0; }; }
  if (!w.requestAnimationFrame) {
    w.requestAnimationFrame = w.webkitRequestAnimationFrame || function (cb) { return setTimeout(function () { cb(Date.now()); }, 16); };
    w.cancelAnimationFrame = w.webkitCancelAnimationFrame || function (id) { clearTimeout(id); };
  }
})(window);
