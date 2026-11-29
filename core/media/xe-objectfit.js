/* Xuper Eclectic - object-fit para <video> en motores que no lo soportan (Tizen 2.4 / WebKit antiguo).
 * Sin esto el video ocupa toda la caja 1920x1080 sin respetar la proporción (se ve estirado).
 * Solo actúa si el navegador NO tiene object-fit; en motores modernos no hace nada. ES5 puro. */
(function (w, d) {
  'use strict';
  var de = d.documentElement;
  if (!de || ('objectFit' in de.style)) return;
  var SEL = 'video.player-video, video.live-preview-video';

  function modeOf(v) {
    var c = ' ' + (v.className || '') + ' ';
    if (c.indexOf(' player-video ') < 0) return 'contain';       // vista previa del inicio: contain
    if (c.indexOf(' aspect-cover ') >= 0) return 'cover';
    if (c.indexOf(' aspect-16-9 ') >= 0 || c.indexOf(' aspect-4-3 ') >= 0) return 'fill';
    return 'contain';
  }
  function px(n) { return Math.round(n) + 'px'; }

  function fitOne(v) {
    var st = v.style, key;
    // 1) volver a la caja que define el CSS (se mide sin nuestros estilos en línea)
    st.removeProperty('width'); st.removeProperty('height'); st.removeProperty('left'); st.removeProperty('top');
    var vw = v.videoWidth, vh = v.videoHeight, mode = modeOf(v);
    if (!vw || !vh || mode === 'fill') { v.__xeFitKey = ''; return; }
    var bw = v.offsetWidth, bh = v.offsetHeight;
    if (!bw || !bh) { v.__xeFitKey = ''; return; }              // oculto: nada que ajustar
    var bl = v.offsetLeft, bt = v.offsetTop;
    var inMini = false, p = v.parentNode;
    while (p && p.nodeType === 1) { if (/(^|\s)is-mini(\s|$)/.test(p.className || '')) { inMini = true; break; } p = p.parentNode; }
    if (inMini && mode === 'cover') mode = 'contain';           // en la ventana mini "cover" desbordaría el marco
    var s = mode === 'cover' ? Math.max(bw / vw, bh / vh) : Math.min(bw / vw, bh / vh);
    var w2 = vw * s, h2 = vh * s;
    key = [mode, vw, vh, bw, bh, bl, bt].join('|');
    st.setProperty('width', px(w2), 'important');
    st.setProperty('height', px(h2), 'important');
    st.setProperty('left', px(bl + (bw - w2) / 2), 'important');
    st.setProperty('top', px(bt + (bh - h2) / 2), 'important');
    v.__xeFitKey = key;
  }
  function run() {
    var list;
    try { list = d.querySelectorAll(SEL); } catch (e) { return; }
    for (var i = 0; i < list.length; i++) { try { fitOne(list[i]); } catch (e2) {} }
  }
  var timer = null;
  function soon() { if (timer) return; timer = setTimeout(function () { timer = null; run(); }, 30); }
  var evs = ['loadedmetadata', 'loadeddata', 'playing', 'resize', 'emptied', 'canplay'];
  for (var i = 0; i < evs.length; i++) d.addEventListener(evs[i], soon, true);
  w.addEventListener('resize', soon, false);
  setInterval(run, 700);   // cubre cambios de clase (aspecto), de resolución del stream y de pantalla
  w.XuperObjectFit = { run: run };
})(window, document);
