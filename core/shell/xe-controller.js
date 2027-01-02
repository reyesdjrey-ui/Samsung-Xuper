!function(){"use strict";var t=!1;function i(){return false;}function a(){}function n(e,t,i){var a=document.createElement(e);if("img"===e){a.decoding="async";}return t&&(a.className=t),null!=i&&(a.textContent=i),a}function r(e){return document.getElementById(e)}function o(e){for(;e.firstChild;)e.removeChild(e.firstChild)}function l(e,t,i,a,n){return e.style.position="absolute",e.style.left=t+"px",e.style.top=i+"px",void 0!==a&&(e.style.width=a+"px"),void 0!==n&&(e.style.height=n+"px"),e}function s(e,t){for(;e&&e!==document;){if(1===e.nodeType&&e.matches&&e.matches(t))return e;e=e.parentNode}return null}function d(e){return e<10?"0"+e:""+e}function c(e){return(e=String(e).toLowerCase()).normalize&&(e=e.normalize("NFD").replace(/[\u0300-\u036f]/g,"")),e}var p=["Acción","Drama","Comedia","Suspenso","Aventura","Animación","Familiar","Ciencia ficción"],u=[],f={Destacado:"destacado","Película":"pelicula",Serie:"serie",Gratis:"gratis",Infantil:"infantil",UHD:"uhd",Extra:"extra"};function v(e,t,i){for(var a=1;a<=t;a++){var n=p[(i+a)%p.length],r=p[(i+a+3)%p.length];u.push({id:u.length+1,title:e+" demo "+d(a),category:f[e]||"",score:(7.9+(i+a)%16/10).toFixed(1),year:2018+(i+a)%9,duration:1+(i+a)%2+" h "+(10+(7*i+5*a)%45)+" min",genres:n===r?[n]:[n,r],director:"Director demo "+d(a),actors:"Actor demo "+d(a)+", Actriz demo "+d(a+1),synopsis:"Sinopsis de demostración para "+e.toLowerCase()+" demo "+d(a)+'. Este texto sólo existe para comprobar el recorte a dos líneas, el interlineado y la sangría de la etiqueta "Sinopsis :" definidos en activity_voddetails.',kind:e.toLowerCase()})}}v("Destacado",5,1),v("Película",7,2),v("Serie",7,3),v("Gratis",5,4),v("Infantil",8,5),v("UHD",4,6),v("Extra",4,7);var h=window.XUPERTV_API||{},m=/[?&]service=([^&]+)/.exec(window.location.search||"");m&&(h.devServiceUrl=decodeURIComponent(m[1]));var g={loading:!1,source:"demo",error:null},y={refreshing:!1,lastSync:0,roots:0,error:null},b=["featured","movies","series","anime","kids"];function C(e){if("[object Array]"===Object.prototype.toString.call(e))return e;if(!e)return[];for(var t=["items","movies","results","recommendList","movieList","totalMovieList","programList","data"],i=0;i<t.length;i++){if("[object Array]"===Object.prototype.toString.call(e[t[i]]))return e[t[i]];if(e[t[i]]&&"object"==typeof e[t[i]]){var a=C(e[t[i]]);if(a.length)return a}}return[]}function w(e){var t=h[e+"Url"];if(t)return String(t);var i=String(h.baseUrl||"").replace(/\/$/,""),a=String(h[e+"Path"]||"");return i&&a?i+("/"===a.charAt(0)?a:"/"+a):""}function S(){var e=h.session||{};return{userId:String(e.userId||""),userToken:String(e.userToken||""),portalCode:String(e.portalCode||""),homePageCode:String(e.homePageCode||""),version:String(e.version||"4.34.4")}}function x(){var e=S();return!!(e.userId&&e.userToken&&e.portalCode)}function _(e,t){var i=S();return"catalog"===e?{userId:i.userId,userToken:i.userToken,portalCode:i.portalCode,homePageCode:i.homePageCode,version:i.version}:"search"===e?{userToken:i.userToken,userId:i.userId,portalCode:i.portalCode,columnId:"",value:t||"",type:"",pageSize:20,pageNum:1,filter:""}:{userToken:i.userToken,userId:i.userId,portalCode:i.portalCode,programId:t}}function L(e){return e?(e=String(e),/^https?:\/\//i.test(e)||0===e.indexOf("data:")?e:h.imageBaseUrl?String(h.imageBaseUrl).replace(/\/$/,"")+"/"+e.replace(/^\//,""):e):""}function k(e,t){return null==e||""===e?t:String(e)}function I(e){if(!e)return false;if("movie"===e.type||"pelicula"===e.type||"película"===e.type||"movie"===e.kind||"película"===e.kind)return false;if("teleplay"===e.type||"series"===e.type||"serie"===e.kind)return true;if(e.category&&-1!==e.category.toLowerCase().indexOf("serie"))return true;if(e.seasons&&e.seasons.length>1)return true;if(e.episodes&&e.episodes.length>1)return true;if(e.volumeCount&&parseInt(e.volumeCount,10)>1)return true;if(e.volumnCount&&parseInt(e.volumnCount,10)>1)return true;return false;}function T(e,t){var rawG=(e=e||{}).genres||e.genre||e.tags||e.tag||[];"string"==typeof rawG&&(rawG=rawG.split(","));"[object Array]"!==Object.prototype.toString.call(rawG)&&(rawG=[]);for(var a=[],n=0;n<rawG.length;n++){var gItem=String("string"==typeof rawG[n]?rawG[n]:rawG[n].name||"").trim();gItem&&a.push(gItem);}var r=e.duration||e.runtime||e.runtimeMinutes||"";"number"==typeof r&&(r=Math.floor(r/60)+" h "+r%60+" min");var o=k(e.type||e.programType,""),l="teleplay"===o||"series"===o||"serie"===c(k(e.kind||"",""))||-1!==c(k(e.category||"","")).indexOf("serie")||e.episodes&&e.episodes.length>0||e.seasons&&e.seasons.length>0||e.volumeCount&&parseInt(e.volumeCount,10)>1||e.volumnCount&&parseInt(e.volumnCount,10)>1;var tagsStr=e.tags?(typeof e.tags==="string"?e.tags:(Array.isArray(e.tags)?e.tags.join(", "):"")):(e.tag||"");var audioVal=e.audio||e.audioInfo||e.language||e.languages||e.dubLanguage||e.voiceLanguage||"";if(!audioVal&&/bra[sz]il|portug/i.test((e.country||e.originalCountry||"")+" "+(e.title||e.name||""))){audioVal="Portugués";}return{id:k(e.id||e.contentId||e.vodId||e.programId||e.program_id||e.tmdb_id,"api-"+t),contentId:k(e.contentId||e.id||"",""),rawType:k(e.rawType||(l?"0":"1"),l?"0":"1"),title:k(e.title||e.name||e.programName||e.programTitle||e.original_title,"Sin título"),category:c(k(e.category||e.section||e.collection||e.homeSection,"")),score:k(e.score||e.vote_average||e.rating||e.movieRate||e.programScore,"—"),year:k((e.year&&e.year!=="—")?e.year:(e.release_year||e.programYear||(e.releaseDate||e.releaseTime||e.release_date||"").slice(0,4)||(String(e.row||"").match(/\b(19\d\d|20\d\d)\b/)||[0,"—"])[1]),"—"),country:k(e.country||e.originalCountry||"",""),releaseDate:k(e.releaseDate||e.releaseTime||e.release_date||"",""),updateTime:k(e.updateTime||e.shelveTime||"",""),duration:k(r,"—"),genres:a.length?a:["Sin clasificar"],tags:tagsStr,audio:audioVal||"Latino",director:k(e.director,"—"),actors:k(e.actors||e.actorDisplay||e.cast,"—"),synopsis:k(e.synopsis||e.overview||e.description||e.programUpdateContent,"Sin sinopsis disponible."),kind:l?"serie":k(e.kind||e.media_type,"película"),poster:L(e.poster||e.posterUrl||e.poster_url||e.poster_path||e.image||e.imageUrl||e.cover||e.coverUrl||e.programPoster||e.programImage||(e.posterList&&e.posterList[0]&&(e.posterList[0].fileUrl||e.posterList[0].url))||""),landscape:L(e.landscape||e.landscapeUrl||e.landscape_url||e.wideImage||e.bannerImage||e.backdrop||e.poster),backdrop:L(e.backdrop||e.backdropUrl||e.backdrop_url||e.backdrop_path||e.landscape||e.poster),streamUrl:e.streamUrl||e.stream_url||"",type:o||(l?"teleplay":"movie"),row:k(e.row,""),alias:k(e.alias,""),country:k(e.country||e.originalCountry,""),releaseDate:k(e.releaseDate||e.releaseTime,""),tagline:k(e.tagline||e.viewPoint,""),volumeCount:parseInt(e.volumeCount||e.volumnCount,10)||0,updateCount:parseInt(e.updateCount,10)||0,episodes:e.episodes||[],seasons:e.seasons||[],moreAudio:void 0!==e.moreAudio?e.moreAudio:0,moreSubtitle:void 0!==e.moreSubtitle?e.moreSubtitle:0,shelveTime:k(e.shelveTime||e.updateTime,""),_isTrending:!!e._isTrending,_trendRank:null!=e._trendRank?Number(e._trendRank):null,_rowTag:e._rowTag||"",_catOrder:e._catOrder||null,_portal:!0===e.portal||!0===e._portal||h&&"portal"===h.mode&&String(e.id||"").length>10}}function E(e,t,i){i=i||{};var a=new XMLHttpRequest,n=!1,r=parseInt(h.timeoutMs,10)||1e4;function o(e,i){n||(n=!0,t(e,i))}a.open(i.method||"GET",e,!0),a.timeout=r;var l=h.headers||{};for(var s in l)Object.prototype.hasOwnProperty.call(l,s)&&a.setRequestHeader(s,l[s]);void 0===i.body||l["Content-Type"]||l["content-type"]||a.setRequestHeader("Content-Type","application/json;charset=utf-8"),a.onreadystatechange=function(){if(4===a.readyState)if(a.status<200||a.status>=300)o("HTTP "+a.status);else try{o(null,JSON.parse(a.responseText))}catch(e){o("La API no devolvió JSON válido")}},a.onerror=function(){o("Error de red o CORS")},a.ontimeout=function(){o("Tiempo de espera agotado")};try{a.send(void 0===i.body?null:JSON.stringify(i.body))}catch(e){o(e.message||"No se pudo iniciar la petición")}}function _getCatalogDayStamp(){var d=new Date(),m=d.getMonth()+1,day=d.getDate();return d.getFullYear()+"-"+(m<10?"0"+m:m)+"-"+(day<10?"0"+day:day)}function hasCompleteCatalog(list){if(!list||list.length<30)return!1;var mov=0,ser=0;for(var i=0;i<list.length;i++){var it=list[i];if(!it)continue;var cs=c(it.category||"");if(-1!==cs.indexOf("pelicula")&&("function"!==typeof isKidsItem||!isKidsItem(it)))mov++;if(-1!==cs.indexOf("serie"))ser++;if(mov>=15&&ser>=15)return!0;}return!1;}
function saveCachedCatalog(items){try{if(!items||!items.length)return;var toSave=[],maxSave=Math.min(items.length,600);for(var i=0;i<maxSave;i++){var it=items[i];if(it&&it.id){toSave.push({id:it.id,title:it.title||it.name||"",poster:it.poster||it.cover||"",landscape:it.landscape||it.backdrop||"",backdrop:it.backdrop||it.landscape||"",category:it.category||"",kind:it.kind||"",type:it.type||"",score:it.score||"",year:it.year||"",country:it.country||"",releaseDate:it.releaseDate||"",shelveTime:it.shelveTime||"",tags:it.tags||"",duration:it.duration||"",genres:it.genres||[],synopsis:String(it.synopsis||"").slice(0,180),_isTrending:!!it._isTrending,_trendRank:it._trendRank!=null?it._trendRank:null,_rowTag:it._rowTag||"",_catOrder:it._catOrder||null,_portal:!!it._portal});}}try{localStorage.removeItem("xuper_live_catalog_v8");localStorage.removeItem("xuper_live_catalog_day_v8");localStorage.removeItem("xuper_live_catalog_v9");localStorage.removeItem("xuper_live_catalog_day_v9");localStorage.removeItem("xuper_live_catalog_v10");localStorage.removeItem("xuper_live_catalog_day_v10");}catch(_){}localStorage.setItem("xuper_live_catalog_v11",JSON.stringify(toSave));if(hasCompleteCatalog(items)){localStorage.setItem("xuper_live_catalog_day_v11",_getCatalogDayStamp());}}catch(e){}}
function loadCachedCatalog(){try{var savedDay=localStorage.getItem("xuper_live_catalog_day_v11");if(savedDay&&savedDay!==_getCatalogDayStamp())return null;var raw=localStorage.getItem("xuper_live_catalog_v11");if(raw){var parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length){var hasCatHost=false;for(var ci=0;ci<Math.min(parsed.length,12);ci++){if(parsed[ci]&&parsed[ci].poster&&String(parsed[ci].poster).indexOf("catalog.xupereclectic.xyz")!==-1){hasCatHost=true;break;}}if(!hasCatHost)return null;return parsed;}}}catch(e){}return null;}
var __xePreloadedUrls = {};
var __xePreloadedOrder = [];
var __XE_MAX_PRELOAD_CACHE = 180;
function xeRememberPreloadedUrl(url) {
  if (!url) return;
  if (__xePreloadedUrls[url]) return;
  __xePreloadedUrls[url] = 1;
  __xePreloadedOrder.push(url);
  if (__xePreloadedOrder.length > __XE_MAX_PRELOAD_CACHE) {
    var old = __xePreloadedOrder.shift();
    if (old) delete __xePreloadedUrls[old];
  }
}
function xeWarmImageUrl(rawUrl, cb) {
  var norm = (typeof normalizeImgCdn === "function") ? normalizeImgCdn(rawUrl) : String(rawUrl || "");
  if (!norm) { if (cb) cb(false); return; }
  if (__xePreloadedUrls[norm]) { if (cb) cb(true); return; }
  var im = new Image();
  try { im.decoding = "async"; } catch (_) {}
  var settled = false;
  var finish = function(ok) {
    if (settled) return;
    settled = true;
    if (ok) xeRememberPreloadedUrl(norm);
    if (cb) cb(ok);
  };
  im.onload = function() {
    if (typeof im.decode === "function") {
      try {
        im.decode().then(function() { finish(true); }, function() { finish(true); });
        return;
      } catch (_) {}
    }
    finish(true);
  };
  im.onerror = function() { finish(false); };
  im.src = norm;
}
var __xeSplash = (function() {
  var startedAt = Date.now();
  var steps = [
    { id: "ui", weight: 15, text: "Preparando interfaz..." },
    { id: "catalog", weight: 30, text: "Cargando catálogo..." },
    { id: "live", weight: 20, text: "Conectando TV en vivo..." },
    { id: "images", weight: 20, text: "Preparando portadas..." }
  ];
  var done = {};
  var finished = false;
  var onReadyCb = null;
  var maxTimer = null;
  var minTimer = null;
  function ensureUi() {
    var sp = document.getElementById("splash-screen");
    if (!sp) return null;
    var fill = sp.querySelector(".splash-progress-fill");
    if (fill && !fill.classList.contains("is-determinate")) {
      fill.classList.add("is-determinate");
    }
    var content = sp.querySelector(".splash-content");
    var st = sp.querySelector(".splash-status");
    if (content && !st) {
      st = document.createElement("div");
      st.className = "splash-status";
      st.textContent = "Iniciando...";
      content.appendChild(st);
    }
    return { sp: sp, fill: fill, status: st };
  }
  function updateUi() {
    if (finished) return;
    var ui = ensureUi();
    var pct = 15;
    var nextText = "Listo";
    var allDone = true;
    for (var i = 0; i < steps.length; i++) {
      if (done[steps[i].id]) {
        pct += steps[i].weight;
      } else {
        if (allDone) nextText = steps[i].text;
        allDone = false;
      }
    }
    if (pct > 100) pct = 100;
    if (ui && ui.fill) {
      var sx = (pct / 100).toFixed(3);
      ui.fill.style.webkitTransform = "translateZ(0) scaleX(" + sx + ")";
      ui.fill.style.transform = "translateZ(0) scaleX(" + sx + ")";
    }
    if (ui && ui.status) {
      ui.status.textContent = nextText;
    }
    if (allDone && onReadyCb) {
      var elapsed = Date.now() - startedAt;
      var wait = Math.max(0, 750 - elapsed);
      if (minTimer) clearTimeout(minTimer);
      minTimer = setTimeout(function() { finishNow(); }, wait);
    }
  }
  function finishNow() {
    if (finished) return;
    finished = true;
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
    if (minTimer) { clearTimeout(minTimer); minTimer = null; }
    var ui = ensureUi();
    if (ui && ui.fill) {
      ui.fill.style.webkitTransform = "translateZ(0) scaleX(1)";
      ui.fill.style.transform = "translateZ(0) scaleX(1)";
    }
    if (ui && ui.status) ui.status.textContent = "Listo";
    var cb = onReadyCb;
    onReadyCb = null;
    if (cb) cb();
  }
  return {
    init: function(cb, maxWaitMs) {
      onReadyCb = cb;
      if (finished) { if (cb) cb(); return; }
      updateUi();
      var cap = typeof maxWaitMs === "number" ? maxWaitMs : 3800;
      if (maxTimer) clearTimeout(maxTimer);
      maxTimer = setTimeout(function() { finishNow(); }, cap);
    },
    mark: function(id) {
      if (!id || done[id]) return;
      done[id] = true;
      updateUi();
    },
    forceFinish: function() {
      finishNow();
    },
    isFinished: function() { return finished; }
  };
})();
var __xeInitialPreloadStarted = false;
function preloadCatalogPosters(list, maxWaitMs, onDone) {
  var items = Array.isArray(list) ? list : u;
  var urls = [];
  var seen = {};
  for (var i = 0; i < items.length && urls.length < 6; i++) {
    var it = items[i];
    if (!it) continue;
    var u1 = (i < 2 && (it.landscape || it.backdrop)) ? (it.landscape || it.backdrop) : (it.poster || it.landscape || it.backdrop);
    if (u1 && !seen[u1]) {
      seen[u1] = 1;
      urls.push(u1);
    }
  }
  if (!urls.length) {
    __xeSplash.mark("images");
    if (onDone) onDone();
    return;
  }
  var remaining = urls.length;
  var nextIdx = 0;
  var doneFired = false;
  var finishAll = function() {
    if (doneFired) return;
    doneFired = true;
    __xeSplash.mark("images");
    if (onDone) onDone();
  };
  var capTimer = setTimeout(finishAll, typeof maxWaitMs === "number" ? maxWaitMs : 1200);
  function pump() {
    if (doneFired || nextIdx >= urls.length) return;
    var targetUrl = urls[nextIdx++];
    xeWarmImageUrl(targetUrl, function() {
      remaining--;
      if (remaining <= 0) {
        clearTimeout(capTimer);
        finishAll();
      } else {
        pump();
      }
    });
  }
  var concurrency = Math.min(2, urls.length);
  for (var k = 0; k < concurrency; k++) pump();
}
var __xeNearbyTimer = null;
function xePreloadNearbyPosters(focusedEl) {
  if (!focusedEl || !focusedEl.parentNode) return;
  if (!focusedEl.classList || (!focusedEl.classList.contains("poster") && !focusedEl.classList.contains("bento-card"))) return;
  if (__xeNearbyTimer) clearTimeout(__xeNearbyTimer);
  __xeNearbyTimer = setTimeout(function() {
    __xeNearbyTimer = null;
    try {
      var parent = focusedEl.parentNode;
      if (!parent || !parent.children) return;
      var kids = parent.children;
      var idx = -1;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] === focusedEl) { idx = i; break; }
      }
      if (idx < 0) return;
      var offsets = [1, 2, 3, 4, -1];
      for (var o = 0; o < offsets.length; o++) {
        var sib = kids[idx + offsets[o]];
        if (!sib || !sib._imgEl) continue;
        var im = sib._imgEl;
        if (im._realSrc && !im._loaded && !im._failed) {
          if (typeof enqueueCatalogImg === "function") {
            enqueueCatalogImg(im, im._realSrc, true, false);
          } else {
            xeWarmImageUrl(im._realSrc);
          }
        }
      }
    } catch (_) {}
  }, 60);
}
function M(e,t,i){if(!e.length)return!1;__xeSplash.mark("catalog");if(!__xeInitialPreloadStarted){__xeInitialPreloadStarted=true;preloadCatalogPosters(e,1200);}for(var a={},n=0;n<u.length;n++)a[String(u[n].id)]=u[n];u.splice(0,u.length);for(var o=0;o<e.length;o++){var l=T(e[o],o+1);i&&!1!==e[o].portal&&(l._portal=!0);var d=a[String(l.id)];d&&(d.episodes&&(l.episodes=d.episodes),d.seasons&&(l.seasons=d.seasons),d._detailsLoaded&&(l._detailsLoaded=!0),!l.streamUrl&&d.streamUrl&&(l.streamUrl=d.streamUrl)),u.push(l)}if(ke.detail){for(var c=!1,p=0;p<u.length;p++)if(String(u[p].id)===String(ke.detail.id)){ke.detail=u[p],c=!0;break}c||(ke.detail=u[0])}return g.source=t,g.error=null,("portal"===t||"api"===t)&&saveCachedCatalog(u),function(){if(Ie&&"portal"!==t){var e=r("home-tabs"),tExp=!(!e||!e.classList.contains("is-expanded")||e.classList.contains("is-collapsed")),iTab=!(!ke.focus||void 0===ke.focus._tab),aNot=!(!ke.focus||!s(ke.focus,"#home-notify")),nPg=!(!ke.focus||!s(ke.focus,".home-page"));if(Te=[],Ee=[],Ke(),Ze(ke.tab,!1),"home"===ke.screen){if(iTab&&Ee[ke.tab])Fe(Ee[ke.tab],!0);else if(aNot){var o=Be(r("home-notify"));o&&Fe(o,!0)}else if(nPg){var l=Te[_e[ke.tab].page],d=l?Be(l):null;d&&Fe(d,!0)}if(tExp&&e){e.classList.add("is-expanded"),e.classList.remove("is-collapsed");var c=document.querySelector(".home-sidebar-bg");c&&c.classList.add("is-on")}}}}(),!0}function q(e,t,i){var a,n=[];if(e)for(a=0;a<u.length;a++){-1!==c(u[a].category||"").split(",").indexOf(e)&&n.push(u[a])}if(n.length||(n=u.slice(i,i+t)),n.length||(n=u.slice(0,t)),n.length<t&&u.length){var r={};for(a=0;a<n.length;a++)r[String(n[a].id)]=!0;for(var o=0;n.length<t&&o<2*u.length;){var l=u[o%u.length];o++,r[String(l.id)]||(n.push(l),r[String(l.id)]=!0)}}return n}function O(){var e=window.XUPERTV_CATALOG;return e?C(e):[]}function D(e,t,n){if(window.XuperTizenBridge&&window.XuperTizenBridge.call){return window.XuperTizenBridge.call(e,t,function(err,res){if(n)n(err,res);}),!0;}if(n)n("Servicio no disponible",null);return!1;}function P(e){var t={},i=[],a={},ord={};var rootMap={featured:"destacado",movies:"pelicula",series:"serie",anime:"anime",kids:"infantil",free:"gratis"};function n(e,catKey,idx){if(e&&e.id){var n=String(e.id);if(t[n]){var r=t[n];for(var o in e)Object.prototype.hasOwnProperty.call(e,o)&&""!==e[o]&&"—"!==e[o]&&null!==e[o]&&void 0!==e[o]&&(r[o]=e[o])}else t[n]=e,i.push(n);ord[n]=ord[n]||{};if(catKey&&void 0===ord[n][catKey])ord[n][catKey]=idx;var l=String(e.category||"").split(",");a[n]=a[n]||{};for(var s=0;s<l.length;s++)l[s]&&(a[n][l[s]]=!0);catKey&&(a[n][catKey]=!0)}}for(var r=0;r<b.length;r++){var rk=b[r],ck=rootMap[rk]||rk;for(var o=e[rk]||[],l=0;l<o.length;l++)o[l].portal=!0,n(o[l],ck,l)}if(i.length){for(var s=[],d=0;d<i.length;d++){var c=t[i[d]];c.category=Object.keys(a[i[d]]).join(","),c._catOrder=ord[i[d]]||{},s.push(c)}for(var p=function(){for(var e=O(),t=[],i=0;i<e.length;i++)if(e[i]&&e[i].streamUrl){var a={};for(var n in e[i])Object.prototype.hasOwnProperty.call(e[i],n)&&(a[n]=e[i][n]);a.category="demo",a.portal=!1,t.push(a)}return t}(),u=0;u<p.length;u++)s.push(p[u]);s.length&&M(s,"portal",!0)}}function N(onlyRoots){if(!y.refreshing){y.refreshing=!0,y.error=null;var e=y._accRoots||{};var list=(Array.isArray(onlyRoots)&&onlyRoots.length)?onlyRoots:b;var hadWarmCat=u.length>=30;var stepDelay=hadWarmCat?450:250;var t=0,got=0;!function i(){if(t>=list.length){y.refreshing=!1,y.lastSync=Date.now(),y._accRoots=e;if(got>0){P(e);}var missing=[];for(var mk=0;mk<3;mk++){var rk=b[mk];if(!e[rk]||!e[rk].length)missing.push(rk);}if(missing.length){y._retries=(y._retries||0)+1;if(y._retries<=3){setTimeout(function(){N(missing);},3500);}}else if(!got){y.rootsLoaded=!1;y._retries=(y._retries||0)+1;if(y._retries>=2&&!window.__xeDnsHintShown){window.__xeDnsHintShown=!0;try{showPlayerToast("Sin conexión: revisa tu Wi-Fi o cambia el DNS de la TV a 8.8.8.8 (Configuración → Red y conexión)",6500);}catch(_){}}if(y._retries<=3){setTimeout(function(){if(!y.rootsLoaded){y.rootsLoaded=!0;N();}},4000);}}return;}var a=list[t++];D("home",{root:a},function(err,n){if(!err&&n&&!1!==n.returnValue&&n.items&&n.items.length){e[a]=n.items;y.roots++;got++;if((!hadWarmCat&&got===1)||(n._fastSnapshot&&got===5)){P(e);if(n._fastSnapshot&&got===5&&Te&&Te.length){var curPg=(_e[ke.tab]&&_e[ke.tab].page)||0;for(var pi=1;pi<Te.length;pi++){if(pi!==curPg&&Te[pi]){o(Te[pi]);Ge[pi]=!1;}}}}}else if(err){y.error=err;}setTimeout(i,(n&&n._fastSnapshot)?0:stepDelay)})}()}}function scheduleDeferredPortalRefresh(delayMs){if(y.rootsLoaded)return;setTimeout(function checkIdle(){if(y.rootsLoaded)return;var idleMs=Date.now()-(typeof __lastNavInputTs==="number"?__lastNavInputTs:0);if(window.__splashScreenVisible||idleMs<2500){setTimeout(checkIdle,1200);return;}y.rootsLoaded=!0;N();},typeof delayMs==="number"?delayMs:5500);}function R(){var e,t=(e=window.XUPERTV_PORTAL)?C(e):[],cached=loadCachedCatalog(),hasTodayCache=!!(cached&&cached.length>=80&&hasCompleteCatalog(cached)&&localStorage.getItem("xuper_live_catalog_day_v11")===_getCatalogDayStamp());if(cached&&cached.length){if("cache"!==g.source||u.length<cached.length){var seen={},merged=[];for(var ci=0;ci<cached.length;ci++){var cid=String(cached[ci].id);if(cid&&!seen[cid]){seen[cid]=!0;merged.push(cached[ci]);}}if(cached.length<180){for(var bi=0;bi<t.length;bi++){var bid=String(t[bi].id);if(bid&&!seen[bid]){seen[bid]=!0;merged.push(t[bi]);}}}t=merged;t.length&&M(t,"portal-snapshot",!0);}}else if(t.length){M(t,"portal-snapshot",!0);}if(hasTodayCache){y.rootsLoaded=!0;return;}y.rootsLoaded=!0;setTimeout(function(){N();},150);}function U(e,t){return M(O(),e||"bundled")?(t&&(g.error=t),!0):(g.error=t||"No hay catálogo local ni remoto",!1)}function F(){if(h.enabled)if("portal"!==h.mode)if("static"!==h.mode){var e=w("catalog");"xuper"!==h.mode||x()?e?(g.loading=!0,E(e,function(e,t){g.loading=!1;var i=function(e){if(!e||"object"!=typeof e)return"";var t=e.returnCode||e.code||e.errorCode||"",i=e.errorMessage||e.message||e.msg||"";return t||i?(t?String(t)+": ":"")+(i?String(i):"La API rechazó la petición"):""}(t);if(e||i||!M(C(t),"api")){var a=e||i||"La API no devolvió películas";U("bundled-fallback",a)||(g.error=a)}},"xuper"===h.mode?{method:"POST",body:_("catalog")}:null)):h.useBundledCatalog?U("bundled",null):g.error="Falta baseUrl/catalogUrl del catálogo autorizado":g.error="Falta la sesión XuperTV (userId, userToken y portalCode)"}else U("bundled",null);else R()}function B(e,t){var i=T(t,e.id);for(var a in i)Object.prototype.hasOwnProperty.call(i,a)&&"—"!==i[a]&&""!==i[a]&&"Sin sinopsis disponible."!==i[a]&&(e[a]=i[a])}function H(e,t){if(t=t||function(){},!e)return t(null);if(e._detailsLoaded)return t(e);if(e._detailLoading)return e._detailWait=e._detailWait||[],void e._detailWait.push(t);if("portal"===h.mode&&e._portal)return e._detailLoading=!0,e._detailWait=[t],void D("detail",{contentId:e.id,type:I(e)?"0":"1"},function(t,i){e._detailLoading=!1;e._detailsLoaded=!0;if(!t&&i&&!1!==i.returnValue&&i.item){B(e,i.item),e.episodes=i.episodes||[],e.seasons=i.seasons||[],e.seasonId||(e.seasonId=e.id);e.seasons&&e.seasons.length&&e.seasons.sort(function(e,t){return(parseInt(e.number,10)||0)-(parseInt(t.number,10)||0)});if((!e.seasons||!e.seasons.length)&&I(e)){var a=1,n=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");n&&(a=parseInt(n[1],10)||1),e.seasons=[{id:e.id,number:a}]}if(e.seasons&&e.seasons.length){for(var r=0,o=0;o<e.seasons.length;o++)if(e.seasons[o].id===e.id){r=o;break}ke.detailSeason=r}e.episodes&&e.episodes.length&&(!resolveDetailHistoryEpisode(e)&&!ke.detailEpisode&&(ke.detailEpisode=e.episodes[0]))}var l=e._detailWait||[];e._detailWait=[];var zBefore=Za;for(var s=0;s<l.length;s++)l[s](e);if(ke.detail===e&&"detail"===ke.screen){var curKind=ke.focus&&void 0!==ke.focus._kind?ke.focus._kind:null;var curSeason=ke.focus&&ke.focus.classList&&ke.focus.classList.contains("detail-season");Pt(e);if(curKind!==null&&K&&K.children[curKind]){Fe(K.children[curKind]);}else if(curSeason&&Y){var sBtn=Y.querySelector(".detail-season");sBtn&&Fe(sBtn);}Za===zBefore&&((pe&&pe.src&&!pe.paused)||fn(e,ke.detailEpisode));}});var i=w("detail");return h.enabled&&i&&("xuper"!==h.mode||x())?(e._detailLoading=!0,void E(i.replace("{id}",encodeURIComponent(e.id)),function(i,a){if(e._detailLoading=!1,!i){var n=C(a),r=n.length?n[0]:a&&(a.item||a.movie||a);r&&"object"==typeof r&&(B(e,r),e._detailsLoaded=!0,ke.detail===e&&"detail"===ke.screen&&(Pt(e),pe&&pe.src&&!pe.paused||fn(e,ke.detailEpisode)))}t(e)},"xuper"===h.mode?{method:"POST",body:_("detail",e.id)}:null)):t(e)}var z=[];!function(){if(window.__BUNDLED_CHANNELS&&window.__BUNDLED_CHANNELS.length>0){z=window.__BUNDLED_CHANNELS.slice();return;}for(var e=["Canal demo 01","Canal demo 02","Canal demo 03","Canal demo 04","Canal demo 05","Canal demo 06","Canal demo 07","Canal demo 08","Canal demo 09","Canal demo 10","Canal demo 11","Canal demo 12"],t=0;t<e.length;t++)z.push({index:t+1,name:e[t],now:"Programa demo "+d(t+1),next:"Programa demo "+d(t+2),time:"20:00 - 21:30",fav:t%3==0,uhd:2===t||6===t})}();var V,j,W,$,X,Q,G,J,K,Y,Z,ee,te,ie,ae,ne,re,oe,le,se,de,ce,pe,ue,fe,ve,he,me,ge,ye,be,Ce,we,Se,xe={tv:'<svg viewBox="0 0 33 33"><rect x="3.5" y="7" width="26" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 24.5v3h11v-3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',thumb:'<svg viewBox="0 0 33 33"><path d="M12 15.5V28H7.6A2.6 2.6 0 0 1 5 25.4v-7.3a2.6 2.6 0 0 1 2.6-2.6H12z" fill="currentColor"/><path d="M14 15.6l4.3-9.2a2.2 2.2 0 0 1 4 1.6V13h5.6a2.9 2.9 0 0 1 2.8 3.6l-2 9A3.4 3.4 0 0 1 25.4 28H14z" fill="currentColor"/></svg>',film:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="16.5" cy="16.5" r="2.4" fill="currentColor"/><circle cx="16.5" cy="9.5" r="2.1" fill="currentColor"/><circle cx="16.5" cy="23.5" r="2.1" fill="currentColor"/><circle cx="9.5" cy="16.5" r="2.1" fill="currentColor"/><circle cx="23.5" cy="16.5" r="2.1" fill="currentColor"/></svg>',strip:'<svg viewBox="0 0 33 33"><rect x="4" y="7" width="25" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 7v19M24 7v19" stroke="currentColor" stroke-width="1.8"/><rect x="5.6" y="9" width="2.4" height="2.6" fill="currentColor"/><rect x="5.6" y="15.2" width="2.4" height="2.6" fill="currentColor"/><rect x="5.6" y="21.4" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="9" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="15.2" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="21.4" width="2.4" height="2.6" fill="currentColor"/></svg>',kids:'<svg viewBox="0 0 33 33"><circle cx="8.6" cy="8.6" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="24.4" cy="8.6" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16.5" cy="18" r="9.6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="13" cy="17" r="1.5" fill="currentColor"/><circle cx="20" cy="17" r="1.5" fill="currentColor"/><ellipse cx="16.5" cy="21.6" rx="2.4" ry="1.7" fill="currentColor"/></svg>',anime:'<svg viewBox="0 0 33 33"><g transform="translate(-2.4, -1.4) scale(1.18)"><path d="M6.8 14.5L3.6 10.6l4.6.3L7.8 5.4l4.4 2.7L15.6 3l2.6 4.6 4.8-2.9-.4 5.1 4.7-.5-2.3 4.8c.5 4.8-2.4 13.8-8.6 14.2-6.2.4-9.8-8.2-9.6-13.8z" fill="currentColor"/><path d="M6.6 13.8c5.6-1.8 13.4-1.5 19 .8l-.8 5.2c-5.2-1.7-12.2-1.8-17.4-.2l-.8-5.8z" fill="#0b0b0b"/><path d="M13 16.4c1-.7 2-.7 2.8.1M19.5 16.7c.9-.7 1.9-.7 2.6.1M8.8 15.6l2.4-.5M8.5 17.3l2-.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M12.5 21.8c3-.5 6-.2 8.4.6-.5 2.8-2.2 4.3-4.3 4.3-2.1 0-3.7-1.7-4.1-4.9z" fill="#0b0b0b"/><path d="M14.2 25.2c1.2-.8 3-.8 4.2 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></g></svg>',compass:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M22 11l-3.2 7.8L11 22l3.2-7.8z" fill="currentColor"/></svg>',novel:'<svg viewBox="0 0 33 33"><path d="M5 6.5h9.5c2.2 0 3.7 1 4.5 2.3.8-1.3 2.3-2.3 4.5-2.3H28v20h-5.5c-2.1 0-3.4.6-4.5 1.8-1.1-1.2-2.4-1.8-4.5-1.8H5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M18 9v19" stroke="currentColor" stroke-width="2.2"/></svg>',history:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="17" r="10.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 10.5V17l5 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M8 7v6h6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',live_events:'<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="3.4" fill="currentColor"/><path d="M11.6 11.6a7.6 7.6 0 0 0 0 10.8M22.4 11.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7.6 7.6a13.3 13.3 0 0 0 0 18.8M26.4 7.6a13.3 13.3 0 0 1 0 18.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',cine_vip:'<svg viewBox="0 0 34 34"><path d="M17 5l3.6 7.3 8.1 1.2-5.8 5.7 1.4 8-7.3-3.8-7.3 3.8 1.4-8-5.8-5.7 8.1-1.2z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>',cine_vip2:'<svg viewBox="0 0 34 34"><rect x="5" y="9" width="24" height="19" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M5 14h24M11 9l3 5M19 9l3 5" stroke="currentColor" stroke-width="2.2"/><polygon points="15,18 22,21.5 15,25" fill="currentColor"/></svg>'},_e=[{label:"TV",page:0,icon:"tv"},{label:"EVENTOS EN VIVO",page:7,icon:"live_events"},{label:"DESTACADOS",page:1,icon:"thumb"},{label:"PELICULA",page:2,icon:"film"},{label:"SERIES",page:3,icon:"strip"},{label:"KIDS",page:4,icon:"kids"},{label:"ANIME",page:5,icon:"anime"},{label:"EXPLORAR",page:6,icon:"compass"},{label:"CINE VIP",page:8,icon:"cine_vip"},{label:"CINE VIP 2",page:9,icon:"cine_vip2"}],Le=[{id:"history",label:"Mi lista (Historial y Favoritos)"},{id:"playback",label:"Configuración global de reproducción"},{id:"network",label:"Red, DNS y cambio sin cortes"},{id:"resources",label:"Recursos del TV"},{id:"cr",label:"Contenido adulto"},{id:"parent",label:"Configuraciones del Control Parental"},{id:"feedback",label:"Ayuda y Feedback"},{id:"about",label:"Sobre nosotros"}],ke={screen:"welcome",tab:0,channel:0,focus:null,detail:null,detailReturn:null,detailRange:0,detailSeason:0,detailNeedsRebuild:!1,playerReturn:null,playerMode:"live",playerItem:null,playerEpisode:null,playerSeasonIndex:0,episodeBrowserOpen:!1,browserSeason:0,streamError:"",streamMode:"normal",trackIndex:0,channelsOpen:!1,infobar:!0,infoTimer:null,searchQuery:"",searchNumeric:!1,searchSeq:0,searchFocus:null,playback:{screen:0,audio:0,subLang:0,size:0,style:0,subtitle:!0},crOn:!1,favs:{}};
var xuperLocalKey="xuper_local_profile_v1",xuperProfile=null,lastHistorySaveTime=0,playerTickerInterval=null,historyCurrentSubTab="history";
function loadXuperProfile(){try{var raw=localStorage.getItem(xuperLocalKey);if(raw)xuperProfile=JSON.parse(raw);}catch(e){}if(!xuperProfile||!xuperProfile.id){xuperProfile={id:"TV-"+String(Date.now()).slice(-8),createdAt:Date.now(),history:[],favs:{}};saveXuperProfile();}if(!xuperProfile.history)xuperProfile.history=[];if(xuperProfile.history.length>40)xuperProfile.history=xuperProfile.history.slice(0,40);if(!xuperProfile.favs)xuperProfile.favs={};ke.favs=xuperProfile.favs;return xuperProfile;}
function saveXuperProfile(){try{if(xuperProfile)localStorage.setItem(xuperLocalKey,JSON.stringify(xuperProfile));}catch(e){}}

var hmCurrentTab = "history", hmEditMode = false, hmSelectedItems = {};
function isSeriesItem(item){
  if(!item) return false;
  if(I(item)) return true;
  var cat = String(item.category || item.kind || item.type || "").toLowerCase();
  if(/serie|anime|dorama|novela|animac/i.test(cat)) return true;
  if(item.episodes && item.episodes.length > 1) return true;
  if(item.seasons && item.seasons.length > 0) return true;
  if(item.volumeCount > 1 || item.volumnCount > 1) return true;
  return false;
}
function openHistoryManager(tab) {
  if (tab === "favs") tab = "fav-channels";
  hmCurrentTab = tab || "history";
  hmEditMode = false;
  hmSelectedItems = {};
  ke.screen = "history-manager";
  ze("history-manager");
  renderHistoryManager();
  var targetTab = r("hm-tab-" + (hmCurrentTab || "history"));
  if (targetTab) Fe(targetTab);
}
var hmTabListCache = [], hmRenderedCount = 0;
function getHmTabItems(tabKey) {
  if (!xuperProfile) loadXuperProfile();
  var list = [];
  if ("history" === tabKey) {
    return getXuperHistory();
  }
  if ("fav-channels" === tabKey) {
    var curFavChannels = getStoredFavorites();
    for (var fch = 0; fch < curFavChannels.length; fch++) {
      var chObj = curFavChannels[fch];
      list.push({
        id: "ch_" + (chObj.channelCode || chObj.id || chObj.name),
        title: chObj.name || "Canal TV",
        poster: chObj.logo || "media/ui/common/bg_placehoder_vertical.png",
        isLiveChannel: true,
        series: false,
        isAnime: false,
        position: 0,
        rawChannel: chObj
      });
    }
    return list;
  }
  var seen = {};
  var hList = getXuperHistory();
  function matchesKind(src, isFallbackHist) {
    var isAn = isAnimeItem(src);
    var isSer = isFallbackHist ? !!src.series : isSeriesItem(src);
    if ("fav-movies" === tabKey) return !isSer && !isAn;
    if ("fav-series" === tabKey) return isSer && !isAn;
    if ("fav-anime" === tabKey) return isAn;
    if ("list" === tabKey) return true; // Solo Peliculas, Series y Anime (sin Canales TV)
    return false;
  }
  for (var f = 0; f < u.length; f++) {
    var fid = String(u[f].id);
    if (ke.favs && ke.favs[fid] && !seen[fid] && matchesKind(u[f], false)) {
      seen[fid] = true;
      var cardObj = buildSyncedFavoriteCard(u[f], isSeriesItem(u[f]));
      cardObj.isAnime = isAnimeItem(u[f]);
      list.push(cardObj);
    }
  }
  for (var hf = 0; hf < hList.length; hf++) {
    var hfid = String(hList[hf].id);
    if (ke.favs && ke.favs[hfid] && !seen[hfid] && !hList[hf].isLiveChannel && matchesKind(hList[hf], true)) {
      seen[hfid] = true;
      var hCardObj = buildSyncedFavoriteCard(hList[hf], !!hList[hf].series);
      hCardObj.isAnime = isAnimeItem(hList[hf]);
      list.push(hCardObj);
    }
  }
  if ("list" === tabKey) {
    var wl = xuperProfile.watchlist || [];
    for (var w = 0; w < wl.length; w++) {
      var wItem = wl[w];
      if (wItem && !wItem.isLiveChannel && !seen[String(wItem.id)]) {
        seen[String(wItem.id)] = true;
        list.push(wItem);
      }
    }
  }
  return list;
}

function renderHmWave(grid, btnEdit) {
  if (!grid || !hmTabListCache.length || hmRenderedCount >= hmTabListCache.length) return;
  var batchEnd = Math.min(hmRenderedCount + 35, hmTabListCache.length);
  for (var i = hmRenderedCount; i < batchEnd; i++) {
    (function(cardItem, idx) {
      var isAn = !!(cardItem.isAnime || isAnimeItem(cardItem));
      var isSer = !!(cardItem.series || isSeriesItem(cardItem));
      var card = n("div", "hm-card focusable" + (cardItem.isLiveChannel ? " is-live-card" : "") + (hmSelectedItems[String(cardItem.id)] ? " is-checked" : ""));
      card._item = cardItem;
      card._index = idx;
      var img = document.createElement("img");
      img.className = "hm-card-img";
      img.src = cardItem.poster || "media/ui/common/bg_placehoder_vertical.png";
      img.onerror = function() { this.src = "media/ui/common/bg_placehoder_vertical.png"; };
      card.appendChild(img);

      var badgeTxt = cardItem.isLiveChannel ? "CANAL TV" : (isAn ? "ANIME" : (isSer ? "SERIE" : "PELÍCULA"));
      card.appendChild(n("div", "hm-card-badge", badgeTxt));

      var foot = n("div", "hm-card-foot");
      foot.appendChild(n("div", "hm-card-title", cardItem.title || "Contenido"));
      var progText = "";
      var isIdle = false;
      if (cardItem.isLiveChannel) {
        progText = "TV en vivo";
      } else if (isAn || isSer) {
        if (cardItem.episodeNumber) {
          progText = "Episodio " + cardItem.episodeNumber;
        } else {
          progText = "Sin iniciar";
          isIdle = true;
        }
      } else {
        if (cardItem.position && cardItem.position > 0) {
          var mins = Math.max(1, Math.floor(cardItem.position / 60));
          progText = "Minuto " + mins;
        } else {
          progText = "Sin iniciar";
          isIdle = true;
        }
      }
      foot.appendChild(n("div", "hm-card-prog" + (isIdle ? " is-idle" : ""), progText));
      card.appendChild(foot);

      var chk = n("div", "hm-card-check");
      chk.innerHTML = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
      card.appendChild(chk);

      card._activate = function() {
        if (hmEditMode) {
          var idStr = String(cardItem.id);
          hmSelectedItems[idStr] = !hmSelectedItems[idStr];
          card.classList.toggle("is-checked", !!hmSelectedItems[idStr]);
        } else {
          if (cardItem.isLiveChannel && cardItem.rawChannel) {
            playLiveSearchChannel(cardItem.rawChannel);
            return;
          }
          openHistoryEntry(cardItem);
        }
      };
      card._onMove = function(dir) {
        if ("left" === dir && (idx % 5 === 0)) {
          var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
          if (activeTab) Fe(activeTab);
          return true;
        }
        if ("up" === dir && idx < 5) {
          if (btnEdit && Ne(btnEdit)) { Fe(btnEdit); return true; }
        }
        if ("down" === dir && idx + 5 >= hmRenderedCount && hmRenderedCount < hmTabListCache.length) {
          renderHmWave(grid, btnEdit);
        }
        return false;
      };
      grid.appendChild(card);
    })(hmTabListCache[i], i);
  }
  hmRenderedCount = batchEnd;
}

function renderHistoryManager() {
  var scr = r("screen-history-manager");
  if (!scr) return;
  scr.classList.toggle("is-editing", !!hmEditMode);
  var tabKeys = ["history", "list", "fav-movies", "fav-series", "fav-anime", "fav-channels"];
  var tabTitles = {
    "history": "Historia",
    "list": "★ Favoritos · Mi Lista",
    "fav-movies": "★ Favoritos · Películas",
    "fav-series": "★ Favoritos · Series",
    "fav-anime": "★ Favoritos · Anime",
    "fav-channels": "★ Favoritos · Canales TV"
  };
  var countsMap = {};
  for (var ck = 0; ck < tabKeys.length; ck++) {
    var kKey = tabKeys[ck];
    var itemsForKey = getHmTabItems(kKey);
    countsMap[kKey] = itemsForKey;
    var cntEl = r("hm-cnt-" + kKey);
    if (cntEl) cntEl.textContent = String(itemsForKey.length);
  }

  for (var k = 0; k < tabKeys.length; k++) {
    var tKey = tabKeys[k];
    var tEl = r("hm-tab-" + tKey);
    if (tEl) {
      tEl.classList.toggle("is-selected", tKey === hmCurrentTab);
      (function(key, kIdx, el) {
        el._activate = function() {
          hmCurrentTab = key;
          renderHistoryManager();
        };
        el._onMove = function(dir) {
          if ("down" === dir) {
            if (kIdx < tabKeys.length - 1) {
              var nextEl = r("hm-tab-" + tabKeys[kIdx + 1]);
              if (nextEl) {
                Fe(nextEl);
                nextEl._activate && nextEl._activate();
              }
            }
            return true;
          }
          if ("up" === dir) {
            if (kIdx > 0) {
              var prevEl = r("hm-tab-" + tabKeys[kIdx - 1]);
              if (prevEl) {
                Fe(prevEl);
                prevEl._activate && prevEl._activate();
              }
            }
            return true;
          }
          if ("right" === dir) {
            var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
            if (firstCard) Fe(firstCard);
            else {
              var editBtn = r("hm-btn-edit");
              if (editBtn && Ne(editBtn)) Fe(editBtn);
            }
            return true;
          }
          if ("left" === dir) return true;
          return false;
        };
      })(tKey, k, tEl);
    }
  }
  var btnEdit = r("hm-btn-edit");
  if (btnEdit) {
    btnEdit.classList.toggle("is-active", !!hmEditMode);
    var editSpan = btnEdit.querySelector("span");
    if (editSpan) editSpan.textContent = hmEditMode ? "Listo" : "Seleccionar";
    btnEdit._activate = function() {
      hmEditMode = !hmEditMode;
      if (!hmEditMode) hmSelectedItems = {};
      renderHistoryManager();
      Fe(btnEdit);
    };
    btnEdit._onMove = function(dir) {
      if ("left" === dir) {
        var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
        if (activeTab) Fe(activeTab);
        return true;
      }
      if ("right" === dir) {
        var btnDel = r("hm-btn-delete");
        if (btnDel) Fe(btnDel);
        return true;
      }
      if ("down" === dir) {
        var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
        if (firstCard) Fe(firstCard);
        return true;
      }
      return false;
    };
  }
  var btnDel = r("hm-btn-delete");
  if (btnDel) {
    btnDel._activate = function() {
      if (!xuperProfile) loadXuperProfile();
      var curFavChannels = getStoredFavorites();
      if (hmEditMode && Object.keys(hmSelectedItems).length > 0) {
        if ("history" === hmCurrentTab) {
          xuperProfile.history = (xuperProfile.history || []).filter(function(x) { return !hmSelectedItems[String(x.id)]; });
        } else if ("fav-channels" === hmCurrentTab) {
          curFavChannels = curFavChannels.filter(function(ch){
            var chKey = "ch_" + (ch.channelCode || ch.id || ch.name);
            return !hmSelectedItems[chKey] && !hmSelectedItems[String(ch.id || ch.channelCode || ch.name)];
          });
          saveStoredFavorites(curFavChannels);
        } else {
          for (var id in hmSelectedItems) {
            if (hmSelectedItems[id]) delete ke.favs[id];
          }
          xuperProfile.favs = ke.favs;
          if ("list" === hmCurrentTab) {
            xuperProfile.watchlist = (xuperProfile.watchlist || []).filter(function(x) { return !hmSelectedItems[String(x.id)]; });
          }
        }
        hmSelectedItems = {};
      } else {
        if ("history" === hmCurrentTab) {
          xuperProfile.history = [];
        } else if ("fav-channels" === hmCurrentTab) {
          saveStoredFavorites([]);
        } else if ("list" === hmCurrentTab) {
          ke.favs = {};
          xuperProfile.favs = ke.favs;
          xuperProfile.watchlist = [];
        } else {
          var curList = countsMap[hmCurrentTab] || [];
          for (var ci = 0; ci < curList.length; ci++) {
            delete ke.favs[String(curList[ci].id)];
          }
          xuperProfile.favs = ke.favs;
        }
      }
      saveXuperProfile();
      cn("");
      showPlayerToast("Lista actualizada");
      renderHistoryManager();
      var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
      if (activeTab) Fe(activeTab);
    };
    btnDel._onMove = function(dir) {
      if ("left" === dir) {
        if (btnEdit) Fe(btnEdit);
        return true;
      }
      if ("down" === dir) {
        var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
        if (firstCard) Fe(firstCard);
        return true;
      }
      return false;
    };
  }

  var list = countsMap[hmCurrentTab] || getHmTabItems(hmCurrentTab);
  var secTitleEl = r("hm-section-title");
  if (secTitleEl) secTitleEl.textContent = tabTitles[hmCurrentTab] || "Mi Espacio";
  var totalCountEl = r("hm-total-count");
  if (totalCountEl) totalCountEl.textContent = list.length + (list.length === 1 ? " título" : " títulos");

  var gridWrap = r("hm-grid-wrap");
  var grid = r("hm-grid");
  if (!grid) return;
  o(grid);
  if (gridWrap) {
    gridWrap.scrollTop = 0;
    gridWrap.onscroll = function() {
      if (gridWrap.scrollTop + gridWrap.clientHeight >= gridWrap.scrollHeight - 260) {
        renderHmWave(grid, btnEdit);
      }
    };
  }
  if (!list.length) {
    hmTabListCache = [];
    hmRenderedCount = 0;
    grid.appendChild(n("div", "hm-empty", "No hay títulos en esta sección todavía."));
    return;
  }
  hmTabListCache = list;
  hmRenderedCount = 0;
  renderHmWave(grid, btnEdit);
}

function getXuperHistory(){if(!xuperProfile)loadXuperProfile();return xuperProfile.history||[];}
function resolveDetailHistoryEpisode(e){
  if(!e||!e.episodes||!e.episodes.length)return false;
  var histList=getXuperHistory(),histItem=null,target=window.__pendingHistoryTarget;
  if(target&&String(target.id)===String(e.id)){histItem=target;}
  else{for(var i=0;i<histList.length;i++){if(String(histList[i].id)===String(e.id)){histItem=histList[i];break;}}}
  var epIdx=-1;
  if(histItem){
    if(histItem.episodeId){
      for(var a=0;a<e.episodes.length;a++){if(String(e.episodes[a].id)===String(histItem.episodeId)){epIdx=a;break;}}
    }
    if(epIdx<0&&histItem.episodeNumber){
      var tNum=String(histItem.episodeNumber).trim();
      for(var b=0;b<e.episodes.length;b++){
        var epN=void 0!==e.episodes[b].number&&null!==e.episodes[b].number?String(e.episodes[b].number):(void 0!==e.episodes[b].seriesNumber&&null!==e.episodes[b].seriesNumber?String(e.episodes[b].seriesNumber):String(b+1));
        if(epN===tNum){epIdx=b;break;}
      }
    }
  }
  if(epIdx>=0){
    ke.detailEpisode=e.episodes[epIdx];
    ke.detailRange=Math.floor(epIdx/20);
    if(histItem&&histItem.position>15&&!window.__resumeStartTime){window.__resumeStartTime=histItem.position;window.__resumeTargetId=String(e.id||"");}
    window.__pendingHistoryTarget=null;
    return true;
  }
  return false;
}
function openHistoryEntry(cardItem){
  if(!cardItem)return;
  var found=cardItem._rawItem;
  if(!found){
    for(var k=0;k<u.length;k++){if(String(u[k].id)===String(cardItem.id)){found=u[k];break;}}
  }
  if(!found){
    found=typeof T==="function"?T({id:cardItem.id,title:cardItem.title||"Contenido",name:cardItem.title||"Contenido",poster:cardItem.poster||"",type:cardItem.series?"teleplay":"movie",genres:[],director:"—",actors:"—",synopsis:""},0):{id:cardItem.id,title:cardItem.title||"Contenido",poster:cardItem.poster||"",type:cardItem.series?"teleplay":"movie",genres:[],director:"—",actors:"—",synopsis:""};
    found._portal=true;
  }
  window.__pendingHistoryTarget={id:cardItem.id,episodeId:cardItem.episodeId||"",episodeNumber:cardItem.episodeNumber||"",position:cardItem.position||0};
  window.__resumeStartTime=cardItem.position>0?cardItem.position:0;
  window.__resumeTargetId=cardItem.position>0?String(cardItem.id||""):"";
  At(found);
}
function findHistoryEntry(itemId){if(!itemId)return null;var list=getXuperHistory();for(var i=0;i<list.length;i++){if(String(list[i].id)===String(itemId))return list[i];}return null;}
function buildSyncedFavoriteCard(srcItem,isSer){var h=findHistoryEntry(srcItem.id);return{id:srcItem.id,title:srcItem.title||srcItem.name||(h&&h.title)||"Contenido",poster:srcItem.poster||srcItem.cover||(h&&h.poster)||"",series:void 0!==isSer?!!isSer:!!(srcItem.series||I(srcItem)),episodeId:h&&h.episodeId?String(h.episodeId):"",episodeNumber:h&&h.episodeNumber?String(h.episodeNumber):"",position:h&&h.position?h.position:0,_rawItem:srcItem._portal||srcItem.category?srcItem:null};}
function formatTimeProgress(sec){sec=Math.max(0,Math.floor(sec||0));var h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60;return(h>0?(h<10?"0"+h:h)+":":"")+(m<10?"0"+m:m)+":"+(s<10?"0"+s:s);}
function getCurrentVodPlaybackTime(){var avAct=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());if(avAct&&typeof window.CactusAVPlay.getCurrentPosition==="function"){var p=Number(window.CactusAVPlay.getCurrentPosition())||0;if(p>0)return p;}if(pe&&isFinite(pe.currentTime)&&pe.currentTime>0)return pe.currentTime;return Number(window.__simulatedCurrentTime)||0;}
function getCurrentVodDuration(){var avAct=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());if(avAct&&typeof window.CactusAVPlay.getDuration==="function"){var d=Number(window.CactusAVPlay.getDuration())||0;if(d>0)return d;}if(pe&&isFinite(pe.duration)&&pe.duration>0)return pe.duration;if(ke.playerEpisode&&ke.playerEpisode.duration)return ai(ke.playerEpisode.duration)||0;if(ke.playerItem&&ke.playerItem.duration)return ai(ke.playerItem.duration)||0;return 0;}
function saveXuperHistory(curSec,durSec,force){if(!force&&"detail"===ke.screen)return;if(window.__xeVipPlaying||(ke.playerReturn&&"vip"===ke.playerReturn.screen))return;var item=ke.playerItem||ke.detail;if(!item||!item.id||"adult"===item.audience)return;var safeCur=Math.max(0,Number(curSec)||0);if(!force&&safeCur<1)return;var now=Date.now();if(!force&&(now-lastHistorySaveTime<4000))return;lastHistorySaveTime=now;if(!xuperProfile)loadXuperProfile();var ep=ke.playerEpisode||ke.detailEpisode,itemId=String(item.id),isSeries=!!I(item);var histEntry={id:itemId,title:item.title||item.name||"Contenido",poster:item.poster||item.cover||"",series:isSeries,episodeId:ep&&ep.id?String(ep.id):"",episodeNumber:ep&&(ep.number||ep.seriesNumber)?String(ep.number||ep.seriesNumber):"",position:Math.floor(safeCur),duration:Math.floor(durSec||item.duration||0),updatedAt:now};var list=xuperProfile.history||[],newList=[histEntry];for(var i=0;i<list.length&&newList.length<40;i++){if(String(list[i].id)!==itemId)newList.push(list[i]);}xuperProfile.history=newList;saveXuperProfile();}
function toggleXuperFavorite(item){if(!item||!item.id)return false;if(!xuperProfile)loadXuperProfile();var id=String(item.id),isFav=!ke.favs[id];if(isFav){ke.favs[id]=true;if(!findHistoryEntry(id)){var ep=ke.detailEpisode||ke.playerEpisode;if(ep||(window.__simulatedCurrentTime&&window.__simulatedCurrentTime>=3)){saveXuperHistory(Math.max(3,window.__simulatedCurrentTime||0),0,true);}}}else{delete ke.favs[id];}xuperProfile.favs=ke.favs;saveXuperProfile();return isFav;}
function isXuperFavorite(id){if(!id)return false;if(!xuperProfile)loadXuperProfile();return!!(ke.favs&&ke.favs[String(id)]);}
var nextEpAutoTimer=null,episodeCompletionFired=!1;
function getNextEpisode(item,currentEp){
  if(!item)return null;
  var epList=item.episodes;
  if(!epList||!epList.length)return null;
  if(!currentEp)return epList.length>1?epList[1]:null;
  var curIdx=-1;
  for(var i=0;i<epList.length;i++){
    if(String(epList[i].id||epList[i].number)===String(currentEp.id||currentEp.number)||epList[i]===currentEp){
      curIdx=i;
      break;
    }
  }
  if(curIdx>=0&&curIdx+1<epList.length){
    return epList[curIdx+1];
  }
  if(item.seasons&&item.seasons.length>1){
    var curSeasonIdx=ke.playerSeasonIndex||0;
    if(curSeasonIdx+1<item.seasons.length){
      var nextSeason=item.seasons[curSeasonIdx+1];
      if(nextSeason&&nextSeason._episodes&&nextSeason._episodes.length){
        return nextSeason._episodes[0];
      }
    }
  }
  return null;
}

function handleEpisodeCompletion(){
  if("player"!==ke.screen||"vod"!==ke.playerMode)return;
  if(episodeCompletionFired)return;
  var item=ke.playerItem;
  var curEp=ke.playerEpisode;
  if(!item||!I(item)){
    showPlayerToast("Reproducción finalizada");
    return;
  }
  var nextEp=getNextEpisode(item,curEp);
  if(nextEp){
    episodeCompletionFired=!0;
    stopPlayerTicker();
    if(nextEpAutoTimer)clearTimeout(nextEpAutoTimer);
    var nextNum=nextEp.number||nextEp.seriesNumber||"";
    var nextLabel=nextEp.title||(nextNum?("Capítulo "+nextNum):"siguiente capítulo");
    cn("Reproduciendo "+nextLabel+" en 2 segundos…");
    showPlayerToast("▶ Siguiente: "+nextLabel);
    nextEpAutoTimer=setTimeout(function(){
      nextEpAutoTimer=null;
      episodeCompletionFired=!1;
      if("player"===ke.screen&&"vod"===ke.playerMode){
        window.__resumeStartTime=0;
        window.__simulatedCurrentTime=0;
        window.__xeEpPlaybackStarted=!1;
        Pa(item,nextEp);
      }
    },2000);
  }else{
    showPlayerToast("Último capítulo finalizado");
  }
}

window.CactusPlaybackActions={
  getNext:function(){return getNextEpisode(ke.playerItem,ke.playerEpisode);},
  next:function(){handleEpisodeCompletion();},
  completed:function(){handleEpisodeCompletion();}
};

var subtitleTickerInterval=null;
function startSubtitleTicker(){stopSubtitleTicker();subtitleTickerInterval=setInterval(function(){if("player"===ke.screen&&"vod"===ke.playerMode&&Gi&&ta&&ta.length){var t=(pe&&pe.currentTime>0)?pe.currentTime:(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()?window.CactusAVPlay.getCurrentPosition():(window.__simulatedCurrentTime||0));sa(t);}},250);}
function stopSubtitleTicker(){if(subtitleTickerInterval){clearInterval(subtitleTickerInterval);subtitleTickerInterval=null;}}
function startPlayerTicker(){if(window.__xeScrubTimer){clearTimeout(window.__xeScrubTimer);window.__xeScrubTimer=null;}window.__xeScrubActive=!1;window.__xeScrubCount=0;window.__xeScrubDir=0;window.__xeSeekLock=null;stopPlayerTicker();startSubtitleTicker();playerTickerInterval=setInterval(function(){if("player"===ke.screen&&"vod"===ke.playerMode){if(window.__xeScrubActive)return;var avAct=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());var isPaused=avAct?!!(window.CactusAVPlay.isPaused&&window.CactusAVPlay.isPaused()):(pe?pe.paused:false);if(!isPaused){var avDur=(avAct&&typeof window.CactusAVPlay.getDuration==="function")?window.CactusAVPlay.getDuration():0;var dur=(avDur>0)?avDur:((pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:(ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):(ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):7200)));var rawCur=0;var hasRealMedia=false;if(avAct){if(avDur<=0)return;rawCur=window.CactusAVPlay.getCurrentPosition();hasRealMedia=rawCur>0;}else if(pe&&pe.currentTime>0){rawCur=pe.currentTime;hasRealMedia=true;}else{rawCur=(window.__simulatedCurrentTime||0)+0.5;}if(hasRealMedia&&rawCur>0.5&&rawCur<dur-3){window.__xeEpPlaybackStarted=!0;}var lk=window.__xeSeekLock;if(lk){if(window.__xeEpPlaybackStarted&&hasRealMedia&&dur>30&&rawCur>=dur-2&&!episodeCompletionFired){window.__xeSeekLock=null;handleEpisodeCompletion();return;}var arrived=Math.abs(rawCur-lk.target)<=8;var expired=lk.until>0&&Date.now()>lk.until;if(!arrived&&!expired){return;}window.__xeSeekLock=null;}window.__simulatedCurrentTime=rawCur;var cur=window.__simulatedCurrentTime;oi(cur,dur);sa(cur);if(!ke.playerItem||"adult"!==ke.playerItem.audience)saveXuperHistory(cur,dur,false);if(window.__xeEpPlaybackStarted&&hasRealMedia&&dur>30&&cur>=dur-1.5&&!episodeCompletionFired){handleEpisodeCompletion();}}}},500);}
function stopPlayerTicker(){if(playerTickerInterval){clearInterval(playerTickerInterval);playerTickerInterval=null;}stopSubtitleTicker();}
function buildHistoryPanel(){
  var panel=n("div","settings-panel history-panel is-active");
  var histAll=getXuperHistory();
  if(!xuperProfile)loadXuperProfile();
  var favAll=[],seenF={};
  for(var o=0;o<u.length;o++){var fid=String(u[o].id);if(ke.favs&&ke.favs[fid]){seenF[fid]=true;favAll.push(buildSyncedFavoriteCard(u[o],!!I(u[o])));}}
  for(var hf=0;hf<histAll.length;hf++){var hfid=String(histAll[hf].id);if(ke.favs&&ke.favs[hfid]&&!seenF[hfid]){seenF[hfid]=true;favAll.push(buildSyncedFavoriteCard(histAll[hf],!!histAll[hf].series));}}

  var header=n("div","history-header");
  var tabsRow=n("div","history-tabs");
  var subTabs=[
    {id:"history",label:"Historial",count:histAll.length,icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>'},
    {id:"favs",label:"Mis favoritos",count:favAll.length,icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 15.1 8.8 22 9.8 17 14.6 18.2 21.5 12 18.2 5.8 21.5 7 14.6 2 9.8 8.9 8.8 12 2.5"/></svg>'}
  ];
  for(var i=0;i<subTabs.length;i++)(function(st){
    var tabBtn=n("div","history-tab focusable"+(historyCurrentSubTab===st.id?" is-selected":""));
    tabBtn.innerHTML='<span class="ht-ico">'+st.icon+'</span><span class="ht-lbl">'+st.label+'</span><span class="ht-cnt">'+st.count+'</span>';
    tabBtn._activate=function(){historyCurrentSubTab=st.id;refreshHistoryPanel();};
    tabsRow.appendChild(tabBtn);
  })(subTabs[i]);
  header.appendChild(tabsRow);

  var manageBtn=n("div","history-manage-btn focusable");
  manageBtn.innerHTML='<span class="hm-btn-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="18" x2="11" y2="18"/><path d="M16 15l4 4m0-4l-4 4"/></svg></span><span>Editar lista</span>';
  manageBtn._activate=function(){openHistoryManager("favs"===historyCurrentSubTab?"fav-movies":"history");};
  header.appendChild(manageBtn);
  panel.appendChild(header);
  panel.appendChild(n("div","history-rule"));

  var list=("history"===historyCurrentSubTab)?histAll:favAll;
  var grid=n("div","history-grid scrollable");
  if(list.length){
    var playIco='<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7,5 19,12 7,19"/></svg>';
    var starIco='<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12,3 14.9,8.9 21.4,9.8 16.7,14.4 17.8,20.9 12,17.8 6.2,20.9 7.3,14.4 2.6,9.8 9.1,8.9"/></svg>';
    for(var c=0;c<list.length&&c<40;c++)(function(cardItem){
      var card=n("div","history-card focusable");
      var art=n("div","history-art");
      var img=document.createElement("img");
      img.className="history-poster";
      img.src=cardItem.poster||"media/ui/common/bg_placehoder_vertical.png";
      img.onerror=function(){this.src="media/ui/common/bg_placehoder_vertical.png";};
      art.appendChild(img);

      var posSec=Number(cardItem.position)||0;
      var durSec=Number(cardItem.duration)||0;
      var progLabel="",isFavOnly=false;
      if(cardItem.series){
        var epStr=cardItem.episodeNumber?("Episodio "+cardItem.episodeNumber):"Episodio 1";
        progLabel=(posSec>15)?(epStr+" · "+formatTimeProgress(posSec)):epStr;
      }else if(posSec>15){
        progLabel=formatTimeProgress(posSec);
      }else if("favs"===historyCurrentSubTab){
        progLabel="En favoritos";
        isFavOnly=true;
      }else{
        progLabel="Recién iniciado";
      }

      if(!isFavOnly&&(posSec>0||"history"===historyCurrentSubTab)){
        var pct=0;
        if(durSec>30&&posSec>0){pct=Math.max(8,Math.min(100,Math.round((posSec/durSec)*100)));}
        else if(posSec>0){pct=Math.max(10,Math.min(92,Math.round((posSec/5400)*100)));}
        else{pct=6;}
        var track=n("div","history-bar-track");
        var fill=n("div","history-bar-fill");
        fill.style.width=pct+"%";
        track.appendChild(fill);
        art.appendChild(track);
      }
      card.appendChild(art);

      var foot=n("div","history-card-foot");
      foot.appendChild(n("div","history-card-title",cardItem.title||"Contenido"));
      foot.appendChild(n("div","history-card-sub"+(isFavOnly?" is-fav":""),progLabel));
      card.appendChild(foot);

      card._activate=function(){openHistoryEntry(cardItem);};
      grid.appendChild(card);
    })(list[c]);
  }else{
    var emp=n("div","history-grid-empty");
    emp.innerHTML='<div class="he-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg></div><div class="he-title">'+("history"===historyCurrentSubTab?"Tu historial está vacío":"Aún no tienes favoritos")+'</div><div class="he-sub">'+("history"===historyCurrentSubTab?"Las películas y series que comiences a ver aparecerán aquí para continuarlas donde las dejaste.":"Marca tus películas o series favoritas desde su pantalla de detalles para tenerlas siempre a mano.")+'</div>';
    grid.appendChild(emp);
  }
  panel.appendChild(grid);
  return panel;
}
function refreshHistoryPanel(){if(Oe&&Oe.history&&le){var newP=buildHistoryPanel();le.replaceChild(newP,Oe.history);Oe.history=newP;var f=Be(newP);if(f)Fe(f);}}
try{loadXuperProfile();}catch(e){}
var Ie=!1,Te=[],Ee=[],Me=[],qe=[],Oe={},Ae=[],De=[],Pe=null;function Ne(e){if(!e||!e.getBoundingClientRect)return!1;if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen)return!!s(e,"#player-channels")&&null!==e.offsetParent;if(ke.episodeBrowserOpen)return!!s(e,"#player-episodes")&&null!==e.offsetParent;if(ji)return!!s(e,"#dialog-playsettings")&&null!==e.offsetParent;if(Vi)return!!s(e,"#player-playsetting-view")&&null!==e.offsetParent;var i=s(e,".home-page");if(i&&!i.classList.contains("is-current"))return!1;var a=s(e,".settings-panel");if(a&&!a.classList.contains("is-active"))return!1;var n=s(e,".search-hot");if(n&&n.classList.contains("is-hidden"))return!1;var r=s(e,".search-results");if(r&&!r.classList.contains("is-active"))return!1;var o=s(e,".player-channels");if(o&&!o.classList.contains("is-active"))return!1;var l=s(e,".player-infobar");if(l&&!l.classList.contains("is-active"))return!1;if(null===e.offsetParent)return!1;var t=e.getBoundingClientRect();return!(t.width<1||t.height<1)}function Re(){var scr,sel=".focusable";if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen)scr=r("live-channel-search-overlay")||document;else if(ji)scr=r("dialog-playsettings");else if(Vi)scr=r("player-playsetting-view");else if("home"===ke.screen){scr=r("screen-home")||document;sel="#home-tabs .focusable, #home-notify .focusable, .home-page.is-current .focusable";}else scr=r("screen-"+ke.screen)||document;if(!scr)scr=document;for(var e=scr.querySelectorAll(sel),t=[],i=0;i<e.length;i++)Ne(e[i])&&t.push(e[i]);return t}function Ue(e){if(e&&e._isBento&&e._pageEl){if(e._pageEl.scrollTop!==0)e._pageEl.scrollTop=0;return;}if(e&&void 0!==e._colIdx&&e._trackEl&&e._pageEl){var cLeft=24+288*e._colIdx,cRight=cLeft+264,tScr=e._trackEl.scrollLeft,trackW=e._trackEl.clientWidth||1712;if(cLeft<tScr+24)e._trackEl.scrollLeft=Math.max(0,cLeft-24);else if(cRight>tScr+trackW-36)e._trackEl.scrollLeft=cRight-(trackW-36);var rTop=e._rowTop||860,pScr=e._pageEl.scrollTop;if(rTop<pScr+40)e._pageEl.scrollTop=Math.max(0,rTop-40);else if(rTop+560>pScr+940)e._pageEl.scrollTop=rTop+560-940;return;}var app=document.getElementById("app"),scale=1;if(app&&app.style.transform){var sm=/scale\(([\d\.]+)\)/.exec(app.style.transform);if(sm)scale=parseFloat(sm[1])||1;}for(var t=s(e,".scrollable");t;){if(t.classList&&(t.classList.contains("pc-categories")||t.classList.contains("pc-list")||t.classList.contains("filter-results-container"))){t=s(t.parentNode,".scrollable");continue;}var cell=(e.parentNode&&e.parentNode.classList&&e.parentNode.classList.contains("search-cell"))?e.parentNode:null;var target=cell||e;var i=target.getBoundingClientRect(),a=t.getBoundingClientRect();if(i.top<a.top){t.scrollTop=Math.max(0,t.scrollTop-(a.top-i.top+40)/scale);}else if(i.bottom>a.bottom){t.scrollTop+=(i.bottom-a.bottom+40)/scale;}if(t.scrollWidth>t.clientWidth+1&&!t.classList.contains("home-page")){if(i.left<a.left){t.scrollLeft-=(a.left-i.left+40)/scale;}else if(i.right>a.right){t.scrollLeft+=(i.right-a.right+40)/scale;}}t=s(t.parentNode,".scrollable");}}var __lastHomeTabsExp=null;function Fe(e,t){__lastNavInputTs=Date.now();if(e)if(ke.focus!==e){ke.focus&&ke.focus.classList.remove("is-focused"),ke.focus=e,e.classList.add("is-focused"),e._onFocus&&e._onFocus(),La(),xePreloadNearbyPosters(e);if("home"===ke.screen){var a=!!s(e,".home-tabs");if(a!==__lastHomeTabsExp){__lastHomeTabsExp=a;var i=r("home-tabs");i&&(i.classList.toggle("is-expanded",a),i.classList.toggle("is-collapsed",!a));var n=document.querySelector(".home-sidebar-bg");n&&n.classList.toggle("is-on",a);}if(0===ke.tab&&typeof syncPreviewChrome==="function")syncPreviewChrome();}else{__lastHomeTabsExp=null;}t||Ue(e)}else t||Ue(e)}function Be(e){for(var t=e.querySelectorAll(".focusable"),i=0;i<t.length;i++)if(Ne(t[i]))return t[i];return null}function He(e){if(ke.focus){if(!ke.focus._onMove||!ke.focus._onMove(e)){for(var t="home"===ke.screen&&s(ke.focus,".home-page"),i="home"===ke.screen&&s(ke.focus,".home-tabs"),sp="settings"===ke.screen&&s(ke.focus,".settings-panel"),sm="settings"===ke.screen&&s(ke.focus,".settings-menu"),a=Re(),n=ke.focus.getBoundingClientRect(),r=n.left+n.width/2,o=n.top+n.height/2,l=null,d=1e9,c=0;c<a.length;c++){var p=a[c];if(p!==ke.focus&&((!t||!s(p,".home-tabs"))&&(!i||s(p,".home-tabs"))&&(!sp||!s(p,".settings-menu"))&&(!sm||s(p,".settings-menu")))){var u,f,v,h=p.getBoundingClientRect(),m=h.left+h.width/2-r,g=h.top+h.height/2-o;if("left"===e){if(m>-4)continue;u=Math.max(0,n.left-h.right),f=Math.abs(g),v=h.bottom>n.top+2&&h.top<n.bottom-2;if(t&&!v&&Math.abs(g)>120)continue;}else if("right"===e){if(m<4)continue;u=Math.max(0,h.left-n.right),f=Math.abs(g),v=h.bottom>n.top+2&&h.top<n.bottom-2;if(t&&!v&&Math.abs(g)>120)continue;}else if("up"===e){if(g>-4)continue;u=Math.max(0,n.top-h.bottom),f=Math.abs(m),v=h.right>n.left+2&&h.left<n.right-2}else{if(g<4)continue;u=Math.max(0,h.top-n.bottom),f=Math.abs(m),v=h.right>n.left+2&&h.left<n.right-2}var y=u+2*f+(v?0:320);y<d&&(d=y,l=p)}}l?Fe(l):"left"===e&&t&&Ee[ke.tab]?Fe(Ee[ke.tab]):"left"===e&&sp&&oe&&(Fe(oe.querySelector(".settings-item.is-selected")||Ae[0]))}}else{var b=Re();b.length&&Fe(b[0])}}function ze(e){if("home"!==e&&typeof stopLiveEventsTimers==="function")stopLiveEventsTimers();for(var t=document.querySelectorAll(".screen"),i=0;i<t.length;i++)t[i].classList.remove("is-active");var a=r("screen-"+e);if(a&&a.classList.add("is-active"),ke.screen=e,r("screen-home")&&(r("screen-home").style.display="player"===e?"none":""),r("screen-detail")&&(r("screen-detail").style.display="player"===e?"none":""),"player"!==e&&ke.episodeBrowserOpen&&qa(!0),"detail"===e&&"live"===ke.playerMode&&typeof ht==="function"&&ht(!1),"player"!==e&&"detail"!==e){ji&&Ha(),Vi&&xa();if(!("home"===e&&window.__keepLivePreviewOnHome)){var n=r("screen-player");n&&(n.classList.remove("is-mini"),n.classList.remove("is-live-preview"),n.classList.remove("is-active"),n.classList.remove("is-preview-focused")),document.body&&document.body.classList.remove("xe-live-preview-active"),dn()}Ki++,ta=[],zi&&(zi.innerHTML="")}}var Ve=0,exitArm=0;function exitApp(){try{if(window.tizen&&window.tizen.application&&window.tizen.application.getCurrentApplication){window.tizen.application.getCurrentApplication().exit();return;}}catch(e){}}window.__xuperExitPlayer=je;function je(){var e=Date.now();if(!(e-Ve<250))if(Ve=e,ji)Ha();else{if("player"===ke.screen){if(ke.episodeBrowserOpen)return void qa();if(Vi)return void xa();if(ke.channelsOpen)return void Sn();var ret=ke.playerReturn;if(ret&&"detail"===ret.screen){if("vod"===ke.playerMode){var exitCur=getCurrentVodPlaybackTime(),exitDur=getCurrentVodDuration();window.__simulatedCurrentTime=exitCur;saveXuperHistory(exitCur,exitDur,true);}ui(),vi();var t=r("screen-player"),i=r("screen-detail");t&&(t.classList.add("is-mini"),t.classList.add("is-active")),i&&(i.style.display="",i.classList.add("is-active")),ke.screen="detail",syncVodStageLayout(!0);var a=!1;if(ke.detail){ke.detailNeedsRebuild=!1,Pt(ke.detail),a=!0;var oBtn=K?K.querySelector(".focusable"):null;oBtn&&Fe(oBtn)}if(!a)if(ret.focus&&Ne(ret.focus))Fe(ret.focus);else{var o=K?K.querySelector(".focusable"):null;o&&Fe(o)}return;}if(ke.infobar)return void ui();if(ke.vodInfobarVisible)return void vi();if((ret&&"vip"===ret.screen)||window.__xeVipPlaying){dn();var lpVip=r("screen-player");lpVip&&(lpVip.classList.remove("is-mini"),lpVip.classList.remove("is-live-preview"),lpVip.classList.remove("is-active"));document.body&&document.body.classList.remove("xe-live-preview-active");ke.vipLiveChannel=null;ke.vipLiveList=null;ke.vipLiveIndex=0;window.__xeVipPlaying=false;ke.playerReturn=null;if(window.XuperVip&&window.XuperVip.closeLiveDrawer)window.XuperVip.closeLiveDrawer();ze("settings");if(window.XuperVip&&window.XuperVip.resumeFromPlayer)window.XuperVip.resumeFromPlayer();return;}if(ret&&"events"===ret.screen){dn();ui();var epEl=r("screen-player");epEl&&(epEl.classList.remove("is-active"),epEl.classList.remove("is-mini"),epEl.classList.remove("is-live-preview"));document.body&&document.body.classList.remove("xe-live-preview-active");ke.activeLiveEvent=null;ke.activeLiveEventCh=null;ke.activeLiveEventOptIdx=0;ke.playerReturn=null;ze("home");var evTabIdx=(typeof ret.tab==="number"&&ret.tab>=0&&ret.tab<_e.length)?ret.tab:1;Ze(evTabIdx,!1);var evFocusEl=null;if(ret.eventId&&Te[7]){evFocusEl=Te[7].querySelector('.ev-card[data-ev-id="'+String(ret.eventId).replace(/"/g,"")+'"]');}if(evFocusEl&&Ne(evFocusEl)){Fe(evFocusEl);}else if(ret.focus&&Ne(ret.focus)){Fe(ret.focus);}else if(Ee[evTabIdx]){Fe(Ee[evTabIdx]);}return;}if("live"===ke.playerMode&&(!ret||"search"!==ret.screen)){saveLastLiveChannel(z[ke.channel]);ke.tab=0;window.__keepLivePreviewOnHome=!0;var lp=r("screen-player");lp&&(lp.classList.add("is-mini"),lp.classList.add("is-live-preview"),lp.classList.add("is-active"));document.body&&document.body.classList.add("xe-live-preview-active");ze("home");window.__keepLivePreviewOnHome=!1;Ze(0,!1);syncVodStageLayout(!0);z[ke.channel]&&mt(z[ke.channel]);ret&&ret.focus&&Ne(ret.focus)?Fe(ret.focus):Ee[0]&&Fe(Ee[0]);return;}dn();var l=r("screen-player");l&&(l.classList.remove("is-mini"),l.classList.remove("is-live-preview"),l.classList.remove("is-active"));document.body&&document.body.classList.remove("xe-live-preview-active");ret&&"search"===ret.screen?(ze("search"),Fe(ret.focus)):(ze("home"),Ze(ke.tab,!1),ret&&ret.focus&&Ne(ret.focus)?Fe(ret.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]));return;}if("detail"!==ke.screen){if("filter"===ke.screen)return void closeFilterScreen();if("history-manager"===ke.screen){if(hmEditMode){hmEditMode=false;renderHistoryManager();return;}ze("home");Ze(ke.tab,false);var recBtn=document.querySelector(".notify-item.rec");if(recBtn&&Ne(recBtn))Fe(recBtn);else if(Ee[ke.tab])Fe(Ee[ke.tab]);return;}if("search"===ke.screen)return Wt(),ze("home"),Ze(ke.tab,!1),void(Ee[ke.tab]&&Fe(Ee[ke.tab]));if("settings"===ke.screen)return ze("home"),Ze(ke.tab,!1),void(Ee[ke.tab]&&Fe(Ee[ke.tab]));if("home"===ke.screen){if(0!==ke.tab||(Ee[0]&&ke.focus!==Ee[0])){if(0!==ke.tab)Ze(0,!0);if(Ee[0])Fe(Ee[0]);return;}var _now=Date.now();if(exitArm&&_now-exitArm<3e3){exitArm=0;exitApp();return;}exitArm=_now;showPlayerToast("Pulsa de nuevo para salir");setTimeout(function(){if(exitArm&&Date.now()-exitArm>=3e3)exitArm=0;},3e3)}}else{if(Ut&&Ut.parentNode){Ft();var t=Y?Y.querySelector(".detail-season"):null;return void(t&&Fe(t))}Ut=null;var i=r("screen-detail");if(i&&i.classList.contains("is-synopsis-open"))return void Dt();dn();var a=r("screen-player");a&&(a.classList.remove("is-mini"),a.classList.remove("is-active"));var n=ke.detailReturn;if(n&&"search"===n.screen){ze("search"),n.focus&&Ne(n.focus)&&Fe(n.focus)}else if(n&&"filter"===n.screen){ze("filter");if(n.focus&&Ne(n.focus)){Fe(n.focus);if(typeof scrollFilterCellIntoView==="function"){var fCell=s(n.focus,".filter-cell");if(fCell)scrollFilterCellIntoView(fCell);}}else if(filterCells&&filterCells[0]){var fp0=filterCells[0].querySelector(".poster");if(fp0)Fe(fp0);}else if(filterGroupEls&&filterGroupEls[0]){Fe(filterGroupEls[0]);}Ve=Date.now();}else{ze("home"),Ze(ke.tab,!1),n&&n.focus&&Ne(n.focus)?Fe(n.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]);Ve=Date.now();}}}}function We(){ke.focus&&ke.focus._activate&&ke.focus._activate()}var __lastNavRepeatTs=0;function $e(e){if(window.XuperTgAuth&&window.XuperTgAuth.isActive&&window.XuperTgAuth.isActive()){window.XuperTgAuth.handleKey(e);return;}if(window.XuperVip&&window.XuperVip.isActive&&window.XuperVip.isActive()){window.XuperVip.handleKey(e);return;}if(window.__splashScreenVisible){e&&e.preventDefault&&e.preventDefault();e&&e.stopPropagation&&e.stopPropagation();return;}if(i())return a(),void(e&&e.preventDefault&&e.preventDefault());var t=e.keyCode||e.which,n=e.key||"",r=!0;if(!t&&n){if("ArrowLeft"===n)t=37;else if("ArrowUp"===n)t=38;else if("ArrowRight"===n)t=39;else if("ArrowDown"===n)t=40;else if("Enter"===n)t=13;}if(e&&e.repeat&&(37===t||38===t||39===t||40===t)){var navTier=(window.XuperEngineConfig&&window.XuperEngineConfig.tier)||"mid";var navMinGap=("legacy"===navTier)?65:("mid"===navTier?38:18);var navNow=Date.now();if(navNow-__lastNavRepeatTs<navMinGap){e.preventDefault&&e.preventDefault();return;}__lastNavRepeatTs=navNow;}else if(37===t||38===t||39===t||40===t){__lastNavRepeatTs=Date.now();}
  if(typeof isDetailInfoOpen!=="undefined"&&isDetailInfoOpen){
    if(461===t||10009===t||27===t||8===t||13===t||"Back"===n||"GoBack"===n||"Escape"===n||"Enter"===n){
      closeDetailInfoModal();
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(38===t||40===t){
      var ddiBody=document.getElementById("detail-info-body");
      if(ddiBody){
        ddiBody.scrollTop=Math.max(0,ddiBody.scrollTop+(38===t?-120:120));
      }
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    e.preventDefault&&e.preventDefault();
    e.stopPropagation&&e.stopPropagation();
    return;
  }
  if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen){
    if(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n){
      closeLiveChannelSearch();
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(8===t){
      if(lcsCurrentQuery&&lcsCurrentQuery.length>0){
        lcsCurrentQuery=lcsCurrentQuery.slice(0,-1);
        updateLiveChannelSearchUI();
      }else{
        closeLiveChannelSearch();
      }
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(13===t){
      if(ke.focus&&ke.focus._activate){
        ke.focus._activate();
      }
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(37===t||38===t||39===t||40===t){
      var lcsDir = (37===t) ? "left" : ((38===t) ? "up" : ((39===t) ? "right" : "down"));
      if(ke.focus&&ke.focus._onMove&&ke.focus._onMove(lcsDir)){
        e.preventDefault&&e.preventDefault();
        e.stopPropagation&&e.stopPropagation();
        return;
      }
      He(lcsDir);
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(n&&1===n.length&&/^[a-zA-Z0-9 ]$/.test(n)&&13!==t&&32!==t){
      lcsCurrentQuery+=(n===" "?" ":n.toUpperCase());
      updateLiveChannelSearchUI();
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
  }
  
  var isSeamFaultKey = (48 === t || 96 === t || 404 === t || 10252 === t || 415 === t || 19 === t || "0" === n || "ColorF1Green" === n || "Green" === n || "MediaPlayPause" === n);
  if (isSeamFaultKey && "player" === ke.screen && "live" === ke.playerMode && !(typeof isLiveSearchOpen !== "undefined" && isLiveSearchOpen) && window.XuperSeamlessTest && window.XuperSeamlessTest.isEnabled()) {
    var preBuf = window.__xeSeamlessBufCount || 0;
    window.XuperSeamlessTest.cutActiveServer(25, "drop").then(function(r){
      if (r && r.ok) {
        showPlayerToast("Corte simulado (25 s) en servidor activo…", 2800);
        setTimeout(function(){
          if (window.XuperSeamlessTest && window.XuperSeamlessTest.status) {
            window.XuperSeamlessTest.status().then(function(st){
              if (st && st.ok) {
                var evs = st.events || [], lastSw = null;
                for (var ei = evs.length - 1; ei >= 0; ei--) { if (evs[ei] && evs[ei].kind === "switch") { lastSw = evs[ei]; break; } }
                var bDiff = (window.__xeSeamlessBufCount || 0) - preBuf;
                if (lastSw) showPlayerToast("Cambió a " + lastSw.toLabel + " en " + (lastSw.switchMs / 1000).toFixed(2) + " s · Buffering extra: " + bDiff, 4200);
                else showPlayerToast("Servidor activo: " + (st.activeLabel || "?") + " · Buffering extra: " + bDiff, 3500);
              }
            });
          }
        }, 4200);
      } else {
        showPlayerToast("Este canal aún no está en modo sin cortes", 2500);
      }
    });
    e.preventDefault && e.preventDefault();
    return;
  }

  var isFavToggleKey = (405 === t || 406 === t || "ColorF2Yellow" === n || "Yellow" === n || "ColorF3Blue" === n || "Blue" === n);
  if (isFavToggleKey && ke.focus && void 0 !== ke.focus._channel && z[ke.focus._channel]) {
    var chToFav = z[ke.focus._channel];
    var wasAdded = toggleChannelFavorite(chToFav);
    showPlayerToast(wasAdded ? "⭐ Canal agregado a tus Favoritos" : "Canal eliminado de tus Favoritos");
    if (rt && (rt.id === "favorites" || rt.isFavorite)) {
      loadFavoritesCategory(function(){ Ja(); });
    }
    e.preventDefault && e.preventDefault();
    return;
  }
if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen&&(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n)){
    closeLiveChannelSearch();
    e.preventDefault&&e.preventDefault();
    e.stopPropagation&&e.stopPropagation();
    return;
  }
if(typeof isLiveCatsOpen!=="undefined"&&isLiveCatsOpen&&(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n)){
    closeLiveCategoriesBar();
    e.preventDefault&&e.preventDefault();
    e.stopPropagation&&e.stopPropagation();
    return;
  }if("search"===ke.screen&&8===t&&(ke.searchQuery||"").length>0){var _sq=(ke.searchQuery||"").slice(0,-1);ke.searchQuery=_sq;Vt();if(!_sq)Wt();e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}if("player"===ke.screen&&(427===t||"ChannelUp"===n||"PageUp"===n)){if("live"===ke.playerMode){if(ke.activeLiveEvent){stepLiveEventOption(-1);pi();}else if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){stepVipLiveChannel(-1);pi();}else if(z.length){St(ke.channel>0?ke.channel-1:z.length-1,!0);pi();}}e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}if("player"===ke.screen&&(428===t||"ChannelDown"===n||"PageDown"===n)){if("live"===ke.playerMode){if(ke.activeLiveEvent){stepLiveEventOption(1);pi();}else if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){stepVipLiveChannel(1);pi();}else if(z.length){St(ke.channel<z.length-1?ke.channel+1:0,!0);pi();}}e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}if("player"===ke.screen&&"live"===ke.playerMode&&!ke.activeLiveEvent&&!ke.channelsOpen&&!ji&&!Vi){var _numDigit=null;if(t>=48&&t<=57)_numDigit=String(t-48);else if(t>=96&&t<=105)_numDigit=String(t-96);else if(/^[0-9]$/.test(n))_numDigit=n;if(null!==_numDigit){window.__xeChDigits=(window.__xeChDigits||"")+_numDigit;if(window.__xeChDigits.length>4)window.__xeChDigits=window.__xeChDigits.slice(-4);showPlayerToast("Canal: "+window.__xeChDigits);if(window.__xeChTimer)clearTimeout(window.__xeChTimer);window.__xeChTimer=setTimeout(function(){var num=parseInt(window.__xeChDigits,10);window.__xeChDigits="";window.__xeChTimer=null;if(num>0&&z.length){var found=-1;for(var zi=0;zi<z.length;zi++){if(Number(z[zi].index)===num){found=zi;break;}}if(found<0&&num<=z.length)found=num-1;if(found>=0&&found<z.length){St(found,!0);pi();}else{showPlayerToast("Canal "+num+" no encontrado");}}},1100);e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}}if(461===t||10009===t||27===t||8===t||"Back"===n||"GoBack"===n||"Escape"===n)return ("player"===ke.screen&&"live"===ke.playerMode&&ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star"))?(Fe(se),ci(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):("player"===ke.screen&&"live"===ke.playerMode&&ke.infobar)?(ui(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ke.episodeBrowserOpen?(qa(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):vt?(_t(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ji?(Ha(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):Vi?(xa(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ke.channelsOpen?(Sn(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):"filter"===ke.screen?(closeFilterScreen(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):(je(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation()));if(ke.episodeBrowserOpen){var o=s(ke.focus,"#pe-seasons"),l=s(ke.focus,"#pe-episodes");if(37===t){if(l&&Mi&&"none"!==Mi.style.display){var d=Ei?Ei.children[ke.browserSeason]||Be(Ei):null;d&&Fe(d)}}else if(39===t){if(o){var c=qi?qi.querySelector(".pe-ep.is-current")||Be(qi):null;c&&Fe(c)}}else 38===t?He("up"):40===t?He("down"):13===t||32===t?We():r=!1;r&&e.preventDefault&&e.preventDefault()}else{var p=415===t||"MediaPlay"===n||"Play"===n,u=19===t||"MediaPause"===n||"Pause"===n,f=10252===t||"MediaPlayPause"===n,v=417===t||"MediaFastForward"===n||"FastForward"===n,h=412===t||"MediaRewind"===n||"Rewind"===n,m=413===t||"MediaStop"===n||"Stop"===n;if("player"===ke.screen){if(p){if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){if(window.CactusAVPlay.isPaused&&window.CactusAVPlay.isPaused()){try{window.CactusAVPlay.toggle();}catch(e){}}li("none");pi();}else if(pe&&pe.paused){try{pe.play()}catch(e){}li("none"),pi()}return void(e.preventDefault&&e.preventDefault())}if(u){if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){if(!window.CactusAVPlay.isPaused||!window.CactusAVPlay.isPaused()){try{window.CactusAVPlay.toggle();}catch(e){}}li("pause");pi();}else if(pe&&!pe.paused){try{pe.pause()}catch(e){}li("pause"),pi()}return void(e.preventDefault&&e.preventDefault())}if(f)return di(),void(e.preventDefault&&e.preventDefault());if(v)return si(15),void(e.preventDefault&&e.preventDefault());if(h)return si(-15),void(e.preventDefault&&e.preventDefault());if(m)return je(),void(e.preventDefault&&e.preventDefault())}var g=457===t||93===t||467===t||"Menu"===n||"ContextMenu"===n||"Info"===n;if("player"===ke.screen&&"vod"===ke.playerMode&&g)return ji?Ha():Vi?xa():Sa(),void(e.preventDefault&&e.preventDefault());if("player"===ke.screen&&"live"===ke.playerMode&&(457===t||"Info"===n))return (ke.infobar?ui():pi()),void(e.preventDefault&&e.preventDefault());if("player"===ke.screen&&(37===t||38===t||39===t||40===t)){if(ji)return 37===t?He("left"):38===t?He("up"):39===t?He("right"):40===t&&He("down"),void(e.preventDefault&&e.preventDefault());if(Vi)return wa(),37===t?He("left"):38===t?He("up"):39===t?He("right"):40===t&&He("down"),void(e.preventDefault&&e.preventDefault());if("vod"===ke.playerMode){if(37===t)return si(-10),void(e.preventDefault&&e.preventDefault());if(39===t)return si(10),void(e.preventDefault&&e.preventDefault());if(40===t)return Sa(),void(e.preventDefault&&e.preventDefault());if(38===t)return ke.infobar?ui():pi(),void(e.preventDefault&&e.preventDefault())}else if(ke.channelsOpen){var dir=37===t?"left":38===t?"up":39===t?"right":40===t?"down":null;if(dir&&ke.focus&&ke.focus._onMove&&ke.focus._onMove(dir))return void(e.preventDefault&&e.preventDefault());if(39===t)return Sn(),void(e.preventDefault&&e.preventDefault());if(38===t){var curIdx=De.indexOf(ke.focus);if(curIdx<0&&ke.focus&&void 0!==ke.focus._channel){for(var cj=0;cj<De.length;cj++)if(De[cj]._channel===ke.focus._channel){curIdx=cj;break;}}if(curIdx>0&&De[curIdx-1]){Fe(De[curIdx-1]);scrollChannelIntoView(De[curIdx-1]);}else{var catsEl=ce?ce.querySelector(".pc-categories"):null;var C=ce?(ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill")):null;if(C){Fe(C);Ga(catsEl,C);}}return void(e.preventDefault&&e.preventDefault());}if(40===t){var curIdx=De.indexOf(ke.focus);if(curIdx<0&&ke.focus&&void 0!==ke.focus._channel){for(var cj=0;cj<De.length;cj++)if(De[cj]._channel===ke.focus._channel){curIdx=cj;break;}}if(curIdx>=0&&curIdx<De.length-1&&De[curIdx+1]){Fe(De[curIdx+1]);scrollChannelIntoView(De[curIdx+1]);}else if(s(ke.focus,".pc-categories")||s(ke.focus,".pc-header")){var curRow=De.filter(function(x){return x._channel===ke.channel;})[0]||De[0];if(curRow){Fe(curRow);scrollChannelIntoView(curRow);}}return void(e.preventDefault&&e.preventDefault());}if(37===t){var catsEl=ce?ce.querySelector(".pc-categories"):null;var C=ce?(ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill")):null;if(C){Fe(C);Ga(catsEl,C);}return void(e.preventDefault&&e.preventDefault());}}else{if(38===t){if(ke.activeLiveEvent){if(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("ev-opt-pill")){ui();Fe(se);}else{ke.infobar?ui():pi();}return void(e.preventDefault&&e.preventDefault());}if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){stepVipLiveChannel(-1);}else{ke.channel>0?St(ke.channel-1,!1):z.length&&St(z.length-1,!1);}return pi(),void(e.preventDefault&&e.preventDefault());}if(40===t){if(ke.activeLiveEvent){pi();var evPillsD=de?de.querySelectorAll("#player-event-opts .ev-opt-pill"):null;if(evPillsD&&evPillsD.length){var curD=de.querySelector("#player-event-opts .ev-opt-pill.is-active")||evPillsD[0];curD&&Fe(curD);}return void(e.preventDefault&&e.preventDefault());}if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){stepVipLiveChannel(1);}else{ke.channel<z.length-1?St(ke.channel+1,!1):z.length&&St(0,!1);}return pi(),void(e.preventDefault&&e.preventDefault());}if(37===t||39===t){if(ke.activeLiveEvent){pi();var evPillsLR=de?Array.prototype.slice.call(de.querySelectorAll("#player-event-opts .ev-opt-pill")):[];if(evPillsLR.length){var fIdx=evPillsLR.indexOf(ke.focus);if(fIdx<0){var actIdx=typeof ke.activeLiveEventOptIdx==="number"?ke.activeLiveEventOptIdx:0;if(actIdx<0||actIdx>=evPillsLR.length)actIdx=0;Fe(evPillsLR[actIdx]);}else{var nxtIdx=37===t?Math.max(0,fIdx-1):Math.min(evPillsLR.length-1,fIdx+1);Fe(evPillsLR[nxtIdx]);}}return void(e.preventDefault&&e.preventDefault());}if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){if(37===t&&window.XuperVip&&window.XuperVip.openLiveDrawer){window.XuperVip.openLiveDrawer(ke.vipLiveList,ke.vipLiveIndex||0);}return void(e.preventDefault&&e.preventDefault());}var star=de?de.querySelector(".pi-star"):null;if(star&&star.style.display!=="none"){if(ke.focus===star){Fe(se);}else{Fe(star);}pi();}else if(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star")){Fe(se);pi();}return void(e.preventDefault&&e.preventDefault());}ke.infobar?ci():pi()}}if(37===t)He("left");else if(38===t)He("up");else if(39===t)He("right");else if(40===t)He("down");else if(13===t||32===t){if(ke.episodeBrowserOpen)return void We();if(ji)We();else if(Vi)wa(),We();else if("player"===ke.screen&&ke.channelsOpen){var ch=ke.focus&&void 0!==ke.focus._channel?ke.focus._channel:ke.channel;if(ke.focus&&s(ke.focus,".pc-list")){St(ch,!0);Sn();Fe(se);return void(e.preventDefault&&e.preventDefault());}else{We();return void(e.preventDefault&&e.preventDefault());}}else if("player"===ke.screen&&ke.streamError&&pe&&pe.src){var S=pe.play();S&&S.catch&&S.catch(function(){}),ke.streamError="",cn("")}else if("player"===ke.screen&&"live"===ke.playerMode){if(ke.activeLiveEvent){if(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("ev-opt-pill")){We();}else{pi();var actEvP=de&&(de.querySelector("#player-event-opts .ev-opt-pill.is-active")||de.querySelector("#player-event-opts .ev-opt-pill"));if(actEvP)Fe(actEvP);}return void(e.preventDefault&&e.preventDefault());}if(ke.vipLiveChannel&&ke.vipLiveList&&ke.vipLiveList.length){if(window.XuperVip&&window.XuperVip.openLiveDrawer)window.XuperVip.openLiveDrawer(ke.vipLiveList,ke.vipLiveIndex||0);return void(e.preventDefault&&e.preventDefault());}if(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star")){We();return void(e.preventDefault&&e.preventDefault());}wn(!1);return void(e.preventDefault&&e.preventDefault());}else"player"===ke.screen&&"vod"===ke.playerMode?di():We()}else if("search"===ke.screen&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&n&&1===n.length&&/^[a-zA-Z0-9 ]$/.test(n)&&32!==t&&13!==t){jt((ke.searchQuery||"")+n.toUpperCase());}else r=!1;r&&e.preventDefault&&e.preventDefault()}}function Xe(){try{Pe&&(clearInterval(Pe),Pe=null);Ie||Ke();ze("home");Ze(0,!1);if(Ee.length&&Ee[0]){Fe(Ee[0]);}else if(Me.length&&Me[0]){Fe(Me[0]);}else if(X){Fe(X);}var e=r("home-tabs");e&&(e.classList.add("is-expanded"),e.classList.remove("is-collapsed"));var t=document.querySelector(".home-sidebar-bg");t&&t.classList.add("is-on");}catch(err){console.error("[Xe crash]",err);try{ze("home");}catch(e){for(var s=document.querySelectorAll(".screen"),k=0;k<s.length;k++)s[k].classList.remove("is-active");var home=r("screen-home");home&&home.classList.add("is-active");}}}var Qe=[function(e){$=n("div","live-main"),(dt=document.createElement("video")).className="live-preview-video",dt.preload="auto",dt.muted=!0,dt.volume=0,dt.setAttribute("muted","muted"),dt.setAttribute("playsinline",""),dt.setAttribute("webkit-playsinline",""),$.appendChild(dt),$.appendChild(n("div","live-frame")),$.appendChild(n("div","live-logo")),ct=n("div","live-preview-status"),$.appendChild(ct),$.appendChild(n("div","live-prompt-select","SELECCIONE UN CANAL PARA CONTINUAR")),e.appendChild($);var t=n("div","live-info");(W=n("div","live-channel")).style.right="112.5px",t.appendChild(W);var i=n("div","live-fullscreen");i._activate=function(){hn("live")},t.appendChild(i),$.appendChild(t);var a=n("div","live-arrow-up"),r=n("div","live-arrow-down");e.appendChild(a),e.appendChild(r),Q=n("div","live-list scrollable"),e.appendChild(Q),Ct(!1),bt(),(X=n("div","live-focus focusable"))._onMove=function(dir){
  if("down"===dir){
    if(typeof liveBtnFavs!=="undefined"&&liveBtnFavs)return Fe(liveBtnFavs),!0;
  }
  if("up"===dir){
    var topSearch=document.querySelector("#home-notify .notify-item.search")||document.querySelector("#home-notify .focusable");
    if(topSearch)return Fe(topSearch),!0;
    var t=Me.filter(function(x){return x._channel===ke.channel})[0]||Me[0];
    if(t)return Fe(t),!0;
  }
  if("right"===dir){
    var t=Me.filter(function(x){return x._channel===ke.channel})[0]||Me[0];
    if(t)return Fe(t),!0;
  }
  return"left"===dir&&(Ee[0]&&Fe(Ee[0]),!0);
},X._activate=function(){hn("live")},e.appendChild(X);
setupLiveTvExternalBottomBar(e);
},function(e){
  var t=qt("destacado"), res=xePickNewestHeroSet(t, !1), i=res.hero, a=!(!i[0]||!i[0]._portal);
  Mt(e,i,{titles:a,dots:a?4:0,shade:a});
  res.rest.length&&Ot(e,res.rest,772,"Destacados de hoy");
},function(e){
  var t=qt("pelicula"), res=xePickNewestHeroSet(t, !1), i=res.hero, a=!(!i[0]||!i[0]._portal);
  Mt(e,i,{titles:a,dots:a?4:0,shade:a});
  res.rest.length&&Ot(e,res.rest,772,"Películas recomendadas hoy");
},function(e){
  var t=qt("serie"), res=xePickNewestHeroSet(t, !1), i=res.hero, a=!(!i[0]||!i[0]._portal);
  Mt(e,i,{titles:a,dots:a?3:2,shade:a});
  res.rest.length&&Ot(e,res.rest,772,"Series recomendadas hoy");
},function(e){
  var t=qt("infantil"), res=xePickNewestHeroSet(t, !0), i=res.hero, a=!(!i[0]||!i[0]._portal);
  Mt(e,i,{titles:a,dots:a?3:2,shade:a});
  res.rest.length&&Ot(e,res.rest,772,"Recomendaciones para niños hoy");
},function(e){
  var t=qt("anime"), res=xePickNewestHeroSet(t, !1), i=res.hero, a=!(!i[0]||!i[0]._portal);
  Mt(e,i,{titles:a,dots:a?3:2,shade:a});
  res.rest.length&&Ot(e,res.rest,772,"Anime recomendado hoy");
},function(e) {
  var t = u.length ? dailyRotatePool(u, "explorar_hero") : [];
  var bigExp = Tt(t[0], 192, 38.5, 1249, 703, {shade: true, noTitle: false, pageEl: e, highRes: true});
  var expSmalls = [];
  for (var i = 0; i < 3; i++) {
    var sc = Tt(t[(i + 1) % t.length], 1446, 38.5 + 231 * i, 413, 226, {badge: "", noTitle: false, pageEl: e, highRes: true});
    e.appendChild(sc);
    expSmalls.push(sc);
  }
  e.appendChild(bigExp);
  e._bentoBigCards = [bigExp];
  e._bentoSmallCards = expSmalls;
  e._firstFocus = bigExp;
  var sections = [
    {title: "Netflix", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("netflix") !== -1; }},
    {title: "HBO Max", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("hbo") !== -1 || s.indexOf("warner") !== -1; }},
    {title: "Disney+", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("disney") !== -1 || s.indexOf("marvel") !== -1 || s.indexOf("pixar") !== -1; }},
    {title: "Prime Video", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("prime") !== -1 || s.indexOf("amazon") !== -1; }},
    {title: "Apple TV+", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("apple") !== -1; }},
    {title: "Películas de Acción", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("action") !== -1 || s.indexOf("accion") !== -1; }},
    {title: "Comedia y Humor", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("comedy") !== -1 || s.indexOf("comedia") !== -1; }},
    {title: "Terror y Suspenso", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("horror") !== -1 || s.indexOf("terror") !== -1 || s.indexOf("thriller") !== -1 || s.indexOf("suspenso") !== -1; }},
    {title: "Ciencia Ficción y Fantasía", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("sci-fi") !== -1 || s.indexOf("fantasy") !== -1; }},
    {title: "Anime y Animación", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("animation") !== -1 || s.indexOf("anime") !== -1; }}
  ];
  var startY = 765;
  var expRowCards = [];
  e._rowCards = expRowCards;
  bigExp._onMove = function(dir) {
    if ("left" === dir) { if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; } }
    if ("right" === dir) { if (expSmalls[0]) { Fe(expSmalls[0]); return true; } }
    if ("down" === dir) { if (expRowCards[0] && expRowCards[0][0]) { Fe(expRowCards[0][0]); return true; } }
    if ("up" === dir) return true;
    return false;
  };
  for (var si = 0; si < expSmalls.length; si++) {
    (function(idx) {
      expSmalls[idx]._onMove = function(dir) {
        if ("left" === dir) { Fe(bigExp); return true; }
        if ("right" === dir) return true;
        if ("up" === dir) { if (idx > 0) Fe(expSmalls[idx - 1]); return true; }
        if ("down" === dir) {
          if (idx < expSmalls.length - 1) { Fe(expSmalls[idx + 1]); return true; }
          if (expRowCards[0] && expRowCards[0].length) {
            Fe(expRowCards[0][Math.min(4, expRowCards[0].length - 1)]);
            return true;
          }
          return true;
        }
        return false;
      };
    })(si);
  }
  for (var sIdx = 0; sIdx < sections.length; sIdx++) {
    var sec = sections[sIdx];
    var filtered = dailyRotatePool(t.filter(sec.filter), "explorar_sec_" + sIdx);
    if (filtered.length < 15) {
      var extraPool = dailyRotatePool(t, "explorar_fill_" + sIdx);
      for (var epIdx = 0; epIdx < extraPool.length && filtered.length < 20; epIdx++) {
        if (filtered.indexOf(extraPool[epIdx]) === -1) filtered.push(extraPool[epIdx]);
      }
    }
    if (filtered.length > 20) filtered = filtered.slice(0, 20);
    var secEl = n("div", "carousel-section");
    secEl.style.position = "absolute";
    secEl.style.left = "0px";
    secEl.style.top = startY + "px";
    var titleEl = n("div", "carousel-title", sec.title);
    secEl.appendChild(titleEl);
    var track = n("div", "carousel-track scrollable");
    var thisRow = [];
    expRowCards.push(thisRow);
    var rowTopVal = startY;
    for (var col = 0; col < filtered.length; col++) {
      var deferLoad = (sIdx >= 2 || col >= 8);
      var card = et(filtered[col], 0, 0, 230, 371, {gold: true, deferImg: deferLoad});
      card.classList.add("carousel-item");
      card._rowIdx = sIdx;
      card._colIdx = col;
      card._trackEl = track;
      card._pageEl = e;
      card._rowTop = rowTopVal;
      thisRow.push(card);
      (function(c, rIdx, cIdx) {
        c._onFocus = function() {
          revealRowWindow(expRowCards, rIdx, cIdx);
        };
        c._onMove = function(dir) {
          if ("left" === dir) {
            if (cIdx > 0 && expRowCards[rIdx][cIdx - 1]) { Fe(expRowCards[rIdx][cIdx - 1]); return true; }
            if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
            return true;
          }
          if ("right" === dir) {
            if (cIdx < expRowCards[rIdx].length - 1 && expRowCards[rIdx][cIdx + 1]) { Fe(expRowCards[rIdx][cIdx + 1]); return true; }
            return true;
          }
          if ("up" === dir) {
            if (rIdx > 0 && expRowCards[rIdx - 1] && expRowCards[rIdx - 1].length) {
              var targetUp = expRowCards[rIdx - 1][Math.min(cIdx, expRowCards[rIdx - 1].length - 1)];
              if (targetUp) { Fe(targetUp); return true; }
            }
            if (cIdx >= 4 && expSmalls.length) { Fe(expSmalls[expSmalls.length - 1]); return true; }
            Fe(bigExp);
            return true;
          }
          if ("down" === dir) {
            if (rIdx < expRowCards.length - 1 && expRowCards[rIdx + 1] && expRowCards[rIdx + 1].length) {
              var targetDn = expRowCards[rIdx + 1][Math.min(cIdx, expRowCards[rIdx + 1].length - 1)];
              if (targetDn) { Fe(targetDn); return true; }
            }
            return true;
          }
          return false;
        };
      })(card, sIdx, col);
      track.appendChild(card);
    }
    var expPreset = { type: "all", genre: "all", year: "all", country: "all", platform: "all", audio: "all", order: "recent" };
    var expSub = "En filtros";
    var secTitleLow = String(sec.title || "").toLowerCase();
    if (secTitleLow.indexOf("netflix") !== -1) { expPreset.platform = "netflix"; expSub = "Todo Netflix"; }
    else if (secTitleLow.indexOf("hbo") !== -1) { expPreset.platform = "hbo"; expSub = "Todo HBO"; }
    else if (secTitleLow.indexOf("disney") !== -1) { expPreset.platform = "disney"; expSub = "Todo Disney+"; }
    else if (secTitleLow.indexOf("prime") !== -1) { expPreset.platform = "prime"; expSub = "Todo Prime"; }
    else if (secTitleLow.indexOf("apple") !== -1) { expPreset.platform = "apple"; expSub = "Todo Apple TV+"; }
    else if (secTitleLow.indexOf("acci") !== -1) { expPreset.type = "movie"; expPreset.genre = "accion"; expSub = "Más Acción"; }
    else if (secTitleLow.indexOf("comedia") !== -1) { expPreset.genre = "comedia"; expSub = "Más Comedia"; }
    else if (secTitleLow.indexOf("terror") !== -1) { expPreset.genre = "terror"; expSub = "Más Terror"; }
    else if (secTitleLow.indexOf("ficci") !== -1) { expPreset.genre = "scifi"; expSub = "Más Sci-Fi"; }
    else if (secTitleLow.indexOf("anime") !== -1) { expPreset.type = "anime_asia"; expPreset.genre = "all"; expSub = "Más Anime"; }
    var expMoreCol = thisRow.length;
    var expMoreCard = createMoreFilterCard(230, 371, { label: "Más", sub: expSub, preset: expPreset });
    expMoreCard.classList.add("carousel-item");
    expMoreCard._rowIdx = sIdx;
    expMoreCard._colIdx = expMoreCol;
    expMoreCard._trackEl = track;
    expMoreCard._pageEl = e;
    expMoreCard._rowTop = rowTopVal;
    thisRow.push(expMoreCard);
    (function(mc, rIdx, cIdx) {
      mc._onFocus = function() { revealRowWindow(expRowCards, rIdx, cIdx); };
      mc._onMove = function(dir) {
        if ("left" === dir) {
          if (cIdx > 0 && expRowCards[rIdx][cIdx - 1]) { Fe(expRowCards[rIdx][cIdx - 1]); return true; }
          if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
          return true;
        }
        if ("right" === dir) return true;
        if ("up" === dir) {
          if (rIdx > 0 && expRowCards[rIdx - 1] && expRowCards[rIdx - 1].length) {
            var targetUp = expRowCards[rIdx - 1][Math.min(cIdx, expRowCards[rIdx - 1].length - 1)];
            if (targetUp) { Fe(targetUp); return true; }
          }
          if (expSmalls.length) { Fe(expSmalls[expSmalls.length - 1]); return true; }
          Fe(bigExp);
          return true;
        }
        if ("down" === dir) {
          if (rIdx < expRowCards.length - 1 && expRowCards[rIdx + 1] && expRowCards[rIdx + 1].length) {
            var targetDn = expRowCards[rIdx + 1][Math.min(cIdx, expRowCards[rIdx + 1].length - 1)];
            if (targetDn) { Fe(targetDn); return true; }
          }
          return true;
        }
        return false;
      };
    })(expMoreCard, sIdx, expMoreCol);
    track.appendChild(expMoreCard);
    secEl.appendChild(track);
    e.appendChild(secEl);
    startY += 540;
  }
  var spacer = n("div", "explore-spacer");
  spacer.style.position = "absolute";
  spacer.style.top = startY + "px";
  spacer.style.height = "200px";
  spacer.style.width = "100%";
  e.appendChild(spacer);
},function(e){
  e.classList.add("ev-page");
  renderLiveEventsShell(e);
},function(e){
  e.classList.add("cv-page");
  renderCineVipShell(e);
},function(e){
  e.classList.add("cv-page");
  renderCineVip2Shell(e);
}],Ge={};

/* ========================================================================
 * CINE VIP (Catálogo PelisPlusHD + Extractor Vidara/HLS vía ayudante local)
 * ======================================================================== */
var _cvContainer = null;
var _cvActiveCat = "estrenos";
var _cvQuery = "";
var _cvSearchOpen = false;
var _cvItems = [];
var _cvLoading = false;
var _cvReqSeq = 0;

var _cvBaseCache = { origin: "https://ww6.pelisplushd.to", ts: 0 };
var _cvListMem = {};
var _cvChromeUa = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function cvGetUa() {
  return _cvChromeUa;
}

function cvReportDiag(stage, msg) {
  try {
    if (window.XuperRelay && typeof window.XuperRelay.reportError === "function") {
      var lp = window.XuperLocalProxy;
      var lv = lp ? ("v" + (lp.ver || 0) + (lp.otaMode === "ota" ? "o" : "b")) : "none";
      window.XuperRelay.reportError("cinevip_diag", stage + " lp=" + lv + " " + String(msg || "").slice(0, 180));
    }
  } catch (_) {}
}

function cvDirectBrowserFetch(url, opts, cb) {
  opts = opts || {};
  if (typeof window.fetch !== "function") return cb(new Error("no_fetch"));
  var method = opts.method || "GET";
  var reqHdrs = {};
  if (opts.headers) {
    for (var k in opts.headers) {
      if (!Object.prototype.hasOwnProperty.call(opts.headers, k)) continue;
      if (/^(referer|origin|user-agent|host|cookie)$/i.test(k)) continue;
      reqHdrs[k] = opts.headers[k];
    }
  }
  if (opts.accept && !reqHdrs["Accept"]) reqHdrs["Accept"] = opts.accept;
  var done = false;
  var ctrl = typeof AbortController === "function" ? new AbortController() : null;
  var tm = setTimeout(function () {
    if (done) return;
    done = true;
    try { if (ctrl) ctrl.abort(); } catch (_) {}
    cb(new Error("direct_timeout"));
  }, opts.timeout || 12000);
  var fetchOpts = { method: method, credentials: "include", headers: reqHdrs };
  if (opts.body) fetchOpts.body = opts.body;
  if (ctrl) fetchOpts.signal = ctrl.signal;
  window.fetch(url, fetchOpts).then(function (r) {
    var outHdrs = {};
    try {
      var xtr = r.headers && r.headers.get && r.headers.get("x-tracking");
      if (xtr) outHdrs["x-tracking"] = xtr;
    } catch (_) {}
    return r.text().then(function (txt) {
      if (done) return;
      done = true;
      clearTimeout(tm);
      cb(null, { status: r.status, body: txt || "", headers: outHdrs, finalUrl: r.url || url, direct: true });
    });
  }).catch(function (err) {
    if (done) return;
    done = true;
    clearTimeout(tm);
    cb(err || new Error("direct_fetch_err"));
  });
}

function cvProxyPostFetch(url, opts, cb) {
  opts = opts || {};
  var runViaHelper = function (directErr) {
    var lp = window.XuperLocalProxy;
    if (!lp || !lp.ready) {
      return cb(directErr || new Error("Sin conexión directa ni ayudante local"));
    }
    var xhr = new XMLHttpRequest();
    xhr.open("POST", "http://127.0.0.1:2729/fetch", true);
    xhr.timeout = opts.timeout || 14000;
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          var j = JSON.parse(xhr.responseText || "{}");
          if (j && (j.ok || j.status)) {
            return cb(null, { status: Number(j.status || 200), body: String(j.body || ""), headers: j.headers || {}, finalUrl: j.finalUrl || j.url || url });
          }
          return cb(new Error((j && j.error) || "fetch_failed"));
        } catch (e) {
          return cb(new Error("bad_proxy_json"));
        }
      }
      cb(new Error("Proxy HTTP " + xhr.status));
    };
    xhr.onerror = function () { cb(new Error("Error de conexión al ayudante")); };
    xhr.ontimeout = function () { cb(new Error("Tiempo de espera agotado")); };
    var hdrs = Object.assign({
      "User-Agent": _cvChromeUa,
      "Accept": opts.accept || "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "es-ES,es;q=0.9"
    }, opts.headers || {});
    var payload = { url: url, method: opts.method || "GET", headers: hdrs };
    if (opts.body) payload.body = opts.body;
    xhr.send(JSON.stringify(payload));
  };

  if (opts.proxyOnly) return runViaHelper(null);
  // Primero directo con el navegador real de la TV (huella TLS Chromium autentica -> evita 403 Cloudflare)
  cvDirectBrowserFetch(url, opts, function (dErr, dRes) {
    var hasTracking = !!(dRes && dRes.headers && (dRes.headers["x-tracking"] || dRes.headers["X-Tracking"]));
    if (!dErr && dRes && dRes.status >= 200 && dRes.status < 300 && (hasTracking || (dRes.body && !/Just a moment\.\.\.|cf-browser-verification/i.test(dRes.body.slice(0, 600))))) {
      return cb(null, dRes);
    }
    runViaHelper(dErr || new Error("direct_http_" + (dRes ? dRes.status : 0)));
  });
}

function cvGetBase(cb) {
  if (_cvBaseCache.ts > 0 && (Date.now() - _cvBaseCache.ts) < 3600000) return cb(null, _cvBaseCache.origin);
  cvProxyPostFetch("https://pelisplushd.mx/", { timeout: 8000 }, function (err, r) {
    if (!err && r && r.body) {
      var m = /https:\/\/[a-z0-9.-]*pelisplushd\.[a-z]+/i.exec(r.body);
      if (m && m[0] && !/pelisplushd\.mx$/i.test(m[0])) {
        _cvBaseCache = { origin: m[0].replace(/\/+$/, ""), ts: Date.now() };
        return cb(null, _cvBaseCache.origin);
      }
    }
    _cvBaseCache.ts = Date.now();
    cb(null, _cvBaseCache.origin);
  });
}

function cvDecodeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

function cvParseCards(html, baseOrigin) {
  var items = [], seen = {};
  var re = /<a\s+[^>]*href="(\/(?:pelicula|serie|anime)\/[^"]+)"[^>]*class="[^"]*Posters-link[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html || "")) !== null) {
    var rel = m[1], inner = m[2];
    if (!rel || seen[rel]) continue;
    seen[rel] = true;
    var tm = /<p>([\s\S]*?)<\/p>/i.exec(inner);
    var title = tm ? cvDecodeHtml(tm[1].replace(/<[^>]+>/g, "")) : "";
    if (!title) continue;
    var im = /<img[^>]+src="([^"]+)"/i.exec(inner);
    var poster = im ? im[1] : "";
    if (poster && poster.charAt(0) === "/") poster = baseOrigin + poster;
    var sm = /<span>([0-9.]+)\/10<\/span>/i.exec(inner);
    var isSer = /^\/(?:serie|anime)\//i.test(rel);
    items.push({
      id: "cv_" + rel.replace(/[^a-z0-9]/gi, "_"),
      path: rel, title: title, poster: poster,
      score: sm ? sm[1] : "", kind: isSer ? "serie" : "película", isSeries: isSer
    });
    if (items.length >= 48) break;
  }
  return items;
}

function cvUnpackPacker(code) {
  var m = /eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([^']*)'\.split\('\|'\)/.exec(code || "");
  if (!m) return "";
  var p = m[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  var a = parseInt(m[2], 10), c = parseInt(m[3], 10), k = m[4].split("|");
  function base(n) { return (n < a ? "" : base(Math.floor(n / a))) + ((n = n % a) > 35 ? String.fromCharCode(n + 29) : n.toString(36)); }
  while (c--) if (k[c]) p = p.replace(new RegExp("\\b" + base(c) + "\\b", "g"), k[c]);
  return p;
}

function cvParseQueryParam(qs, key) {
  var parts = String(qs || "").split("&");
  for (var i = 0; i < parts.length; i++) {
    var eq = parts[i].indexOf("=");
    if (eq > 0 && parts[i].slice(0, eq) === key) return decodeURIComponent(parts[i].slice(eq + 1));
  }
  return "";
}

function cvFallbackViaFetch(pathAndQuery, cb) {
  var qIdx = pathAndQuery.indexOf("?");
  var p = qIdx >= 0 ? pathAndQuery.slice(0, qIdx) : pathAndQuery;
  var qs = qIdx >= 0 ? pathAndQuery.slice(qIdx + 1) : "";

  if (p === "/cinevip/list") {
    var cat = (cvParseQueryParam(qs, "cat") || "estrenos").toLowerCase();
    var hit = _cvListMem[cat];
    if (hit && (Date.now() - hit.ts) < 600000 && hit.items.length) return cb(null, { ok: true, items: hit.items });
    var map = { estrenos: "/peliculas/estrenos", peliculas: "/peliculas/populares", series: "/series", animes: "/animes" };
    return cvGetBase(function (_, base) {
      cvProxyPostFetch(base + (map[cat] || "/peliculas/estrenos"), { headers: { Referer: base + "/" } }, function (err, r) {
        if (err || !r || r.status !== 200) {
          var stC = r ? r.status : 0;
          var tiM = (r && r.body) ? (/<title>([^<]*)<\/title>/i.exec(r.body) || [])[1] || "" : "";
          cvReportDiag("LIST_FAIL", "cat=" + cat + " st=" + stC + " err=" + (err ? err.message : "") + " t=" + tiM);
          return cb(new Error("Catálogo HTTP " + stC));
        }
        var items = cvParseCards(r.body, base);
        if (items.length) _cvListMem[cat] = { ts: Date.now(), items: items };
        else cvReportDiag("LIST_EMPTY", "cat=" + cat + " len=" + (r.body || "").length);
        cb(null, { ok: true, items: items });
      });
    });
  }

  if (p === "/cinevip/search") {
    var query = cvParseQueryParam(qs, "q").trim();
    if (!query) return cb(null, { ok: true, items: [] });
    return cvGetBase(function (_, base) {
      cvProxyPostFetch(base + "/search?s=" + encodeURIComponent(query), { headers: { Referer: base + "/" } }, function (err, r) {
        if (err || !r || r.status !== 200) {
          cvReportDiag("SEARCH_FAIL", "q=" + query.slice(0, 20) + " st=" + (r ? r.status : 0) + " err=" + (err ? err.message : ""));
          return cb(new Error("Búsqueda HTTP " + (r ? r.status : 0)));
        }
        cb(null, { ok: true, items: cvParseCards(r.body, base) });
      });
    });
  }

  if (p === "/cinevip/detail") {
    var rel = cvParseQueryParam(qs, "path").trim();
    return cvGetBase(function (_, base) {
      cvProxyPostFetch(base + rel, { headers: { Referer: base + "/" } }, function (err, r) {
        if (err || !r || r.status !== 200) return cb(new Error("Detalle HTTP " + (r ? r.status : 0)));
        var html = r.body;
        if (/<title>\s*404\b/i.test(html)) {
          return cb(new Error("Este título no está disponible en la página fuente."));
        }
        var tm = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
        var title = tm ? cvDecodeHtml(tm[1].replace(/<[^>]+>/g, "")) : "";
        var embeds = [], seenE = {}, em;
        var junkEmb = /youtube\.com|youtu\.be|googletagmanager\.com|facebook\.com|twitter\.com|instagram\.com|imdb\.com|pelisplushd\.|watchsb\.com|streamlare\.com|pelistop\.co|upstream\.to|fastplay\.to|okru\.link|goodstream\.uno|pelisplus\.lat|jawcloud\.co|player\.moovies\.in|vidhidepro\.com|filelions\.to/i;
        var addEmb = function (u) {
          if (!u || junkEmb.test(u) || seenE[u]) return;
          seenE[u] = true;
          embeds.push(u);
        };
        var lidRe = /<span[^>]+lid="\d+"[^>]+url="(https?:\/\/[^"]+)"/gi;
        while ((em = lidRe.exec(html)) !== null) addEmb(em[1]);
        var embRe = /https?:\/\/[a-z0-9.-]+\/(?:e|embed|v|f|d|video\/embed)\/[a-zA-Z0-9_-]+|https?:\/\/[a-z0-9.-]+\/embed-[a-zA-Z0-9_-]+\.html/gi;
        while ((em = embRe.exec(html)) !== null) addEmb(em[0]);
        embeds.sort(function (a, b) {
          var rank = function (u) {
            if (/vidara\./i.test(u)) return 0;
            if (/streamwish\.|playerwish\.|cdnwish\.|swdyu\./i.test(u)) return 1;
            if (/voe\./i.test(u)) return 2;
            if (/dood\.|doodstream\.|ds2play\.|d000d\.|d0000d\.|playmogo\./i.test(u)) return 3;
            if (/streamtape\.|strcloud\.|shavetape\.|uqload\./i.test(u)) return 4;
            if (/filemoon\.|byse/i.test(u)) return 5;
            return 6;
          };
          return rank(a) - rank(b);
        });
        var episodes = [], seenEp = {}, epm;
        var tcRe = /href="(\/(?:serie|anime)\/[^"]+\/temporada\/(\d+)\/capitulo\/(\d+))"/gi;
        while ((epm = tcRe.exec(html)) !== null) {
          if (seenEp[epm[1]]) continue;
          seenEp[epm[1]] = true;
          var sn = parseInt(epm[2], 10) || 0;
          var en = parseInt(epm[3], 10) || 0;
          episodes.push({
            path: epm[1],
            season: sn,
            epNum: en,
            label: "T" + sn + " · Cap " + en
          });
        }
        if (episodes.length) {
          episodes.sort(function (a, b) {
            if (a.season !== b.season) return a.season - b.season;
            return a.epNum - b.epNum;
          });
        } else {
          var epRe = /<a[^>]+href="(\/ver\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
          while ((epm = epRe.exec(html)) !== null) {
            if (seenEp[epm[1]]) continue;
            seenEp[epm[1]] = true;
            episodes.push({ path: epm[1], label: cvDecodeHtml(epm[2].replace(/<[^>]+>/g, "")) || epm[1].split("/").pop() });
          }
        }
        cb(null, { ok: true, title: title, embeds: embeds, episodes: episodes });
      });
    });
  }

  if (p === "/cinevip/resolve") {
    var embedUrl = cvParseQueryParam(qs, "url").trim();
    var buildOut = function (streamUrl, refOrigin, directOk, isMp4) {
      var lp = window.XuperLocalProxy;
      var hasLp = !!(lp && lp.ready);
      var nd = window.XuperNativeDns;
      var mp4Port = (isMp4 && nd && nd.ready && Number(nd.ver) >= 13) ? 2730 : 2729;
      var pUrl = hasLp
        ? ("http://127.0.0.1:" + mp4Port + "/stream-proxy?url=" + encodeURIComponent(streamUrl) + "&referer=" + encodeURIComponent(refOrigin) + "&ua=" + encodeURIComponent(_cvChromeUa) + (isMp4 ? "" : "&seg=1"))
        : streamUrl;
      return {
        ok: true,
        streamUrl: streamUrl,
        proxyUrl: pUrl,
        directOk: !!directOk,
        isMp4: !!isMp4,
        referer: refOrigin
      };
    };
    return cvGetBase(function (_, base) {
      // CINE VIP 2 (PelisForte): wrapper https://mp4.nu/?h=<TOKEN> -> r.php?h=<TOKEN> -> okhd.nu / vidara / byse / streamwish / dood / voe
      if (/^https?:\/\/(?:www\.)?mp4\.nu\/(?:\?h=|r\.php\?h=)([A-Za-z0-9+/=_%-]+)/i.test(embedUrl)) {
        var mp4TokM = /[?&]h=([A-Za-z0-9+/=_%-]+)/i.exec(embedUrl);
        var mp4Tok = mp4TokM ? mp4TokM[1] : "";
        var mp4RUrl = "https://mp4.nu/r.php?h=" + mp4Tok;
        var handleMp4Dest = function (destUrl, destBody) {
          var omD = /^(https?:\/\/[^\/]+)/i.exec(destUrl || "");
          var destOrig = omD ? omD[1] : "https://mp4.nu";
          // 0) OK.ru (ok.ru/videoembed/...) -> decodificar &quot; y extraer hlsManifestUrl limpio por puente HLS local
          if (/ok\.ru/i.test(destUrl || "") || /hlsManifestUrl/i.test(destBody || "")) {
            var okClean = String(destBody || "")
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, "&")
              .replace(/\\u0026/g, "&")
              .replace(/\\\//g, "/");
            var okM = /"hlsManifestUrl"\s*:\s*"(https?:\/\/[^"]+)"/i.exec(okClean);
            if (okM && okM[1]) {
              cvReportDiag("OKRU_OK", "host=" + ((okM[1].match(/^https?:\/\/([^\/]+)/i) || [])[1] || "okcdn.ru"));
              return cb(null, buildOut(okM[1], "https://ok.ru/", false, false));
            }
            cvReportDiag("OKRU_FAIL", "no_hls len=" + okClean.length);
            return cb(new Error("Sin stream en OK.ru"));
          }
          // 1) Si ya tenemos un m3u8 (directo o packer como okhd.nu) en el cuerpo, ¡listo!
          if (destBody) {
            var unp0 = cvUnpackPacker(destBody);
            var m3Direct = /https?:\/\/[^"'\\\s<>]+\.m3u8(?:[^"'\\\s<>]*)/i.exec(unp0 + "\n" + destBody);
            if (m3Direct && m3Direct[0] && m3Direct[0].indexOf("&quot;") < 0) {
              cvReportDiag("OKHD_OK", "mode=body host=" + destOrig.replace(/^https?:\/\//, ""));
              return cb(null, buildOut(m3Direct[0], destOrig + "/", true));
            }
          }
          // 2) okhd.nu necesita Referer: https://mp4.nu/ vía ayudante local
          if (/okhd\.nu/i.test(destUrl)) {
            return cvProxyPostFetch(destUrl, { proxyOnly: true, headers: { Referer: "https://mp4.nu/" }, timeout: 12000 }, function (eo, ro) {
              if (!eo && ro && ro.body) {
                var unpOk = cvUnpackPacker(ro.body);
                var m3Ok = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unpOk + "\n" + ro.body);
                if (m3Ok && m3Ok[0]) {
                  cvReportDiag("OKHD_OK", "mode=ref host=" + destOrig.replace(/^https?:\/\//, ""));
                  return cb(null, buildOut(m3Ok[0], destOrig + "/", true));
                }
              }
              cvReportDiag("OKHD_FAIL", "len=" + (ro && ro.body ? ro.body.length : 0));
              cb(new Error("Sin stream en okhd.nu"));
            });
          }
          // 3) vidara.* -> POST /api/stream (1080p direct HLS)
          var vidUrlM = /https?:\/\/[a-z0-9.-]*vidara\.[a-z]+\/e\/([a-zA-Z0-9_-]+)/i.exec((destUrl || "") + "\n" + String(destBody || "").slice(0, 5000));
          var vidFcM = vidUrlM ? vidUrlM[1] : ((/["']filecode["']\s*:\s*["']([a-zA-Z0-9_-]+)["']/i.exec(destBody || "") || [])[1] || "");
          if (/vidara\./i.test(destUrl) || vidUrlM || (/vidara/i.test(String(destBody || "").slice(0, 5000)) && vidFcM)) {
            var vidOrig = vidUrlM ? vidUrlM[0].split("/e/")[0] : (/vidara\./i.test(destUrl) ? destOrig : "https://vidara.to");
            var fcmV = vidFcM || ((/\/e\/([a-zA-Z0-9_-]+)/i.exec(destUrl || "") || [])[1] || "");
            if (fcmV) {
              return cvProxyPostFetch(vidOrig + "/api/stream", {
                method: "POST",
                accept: "application/json, */*",
                headers: { "Content-Type": "application/json", Referer: vidOrig + "/e/" + fcmV, Origin: vidOrig },
                body: JSON.stringify({ filecode: fcmV, device: "desktop" })
              }, function (e2, r2) {
                if (!e2 && r2 && r2.status === 200 && r2.body) {
                  try {
                    var jv = JSON.parse(r2.body);
                    if (jv && jv.streaming_url && /^https?:\/\//i.test(jv.streaming_url)) {
                      cvReportDiag("CV2_VIDARA_OK", "host=" + vidOrig.replace(/^https?:\/\//, ""));
                      return cb(null, buildOut(jv.streaming_url, vidOrig + "/", true));
                    }
                  } catch (_) {}
                }
                cb(new Error("Sin stream en Vidara"));
              });
            }
          }
          // 4) Byse / Filemoon / StreamWish / Doodstream / VOE / Streamtape / Uqload -> delegar al extractor correspondiente
          if (destUrl && !/mp4\.nu/i.test(destUrl)) {
            return cvFallbackViaFetch("/cinevip/resolve?url=" + encodeURIComponent(destUrl), cb);
          }
          cvReportDiag("MP4NU_SKIP", "dest=" + String(destUrl || "").slice(0, 60) + " len=" + String(destBody || "").length);
          return cb(new Error("Servidor no compatible: " + destOrig));
        };
        // Primero con el navegador real (Chromium devuelve el finalUrl exacto tras el 302 de mp4.nu/r.php!)
        return cvDirectBrowserFetch(mp4RUrl, { timeout: 10000 }, function (dErr, dRes) {
          var dLoc = dRes && dRes.headers && (dRes.headers.location || dRes.headers.Location);
          var dFinal = dLoc || (dRes && dRes.finalUrl) || "";
          if (!dErr && dRes && dFinal && !/mp4\.nu/i.test(dFinal)) {
            return handleMp4Dest(dFinal, dRes.body || "");
          }
          // Respaldo vía ayudante local (envía Referer: https://mp4.nu/ para okhd.nu)
          cvProxyPostFetch(mp4RUrl, { proxyOnly: true, headers: { Referer: "https://mp4.nu/?h=" + mp4Tok }, timeout: 12000 }, function (pErr, pRes) {
            if (pErr || !pRes) {
              cvReportDiag("MP4NU_FAIL", "err=" + (pErr ? pErr.message : "empty"));
              return cb(pErr || new Error("mp4nu_error"));
            }
            var pLoc = pRes.headers && (pRes.headers.location || pRes.headers.Location);
            handleMp4Dest(pLoc || pRes.finalUrl || mp4RUrl, pRes.body || "");
          });
        });
      }
      // Fase 1: Doodstream (dood.to / dood.pm / doodstream.com / ds2play / d000d / playmogo)
      if (/^https?:\/\/(?:www\.)?(?:dood(?:stream)?\.[a-z]+|ds2play\.com|d0000?d\.com|playmogo\.com|my3cloud\.com)\/(?:e|d)\/[a-zA-Z0-9_-]+/i.test(embedUrl)) {
        return cvProxyPostFetch(embedUrl, { headers: { Referer: base + "/" }, timeout: 10000 }, function (err, r) {
          if (err || !r || !r.body) {
            cvReportDiag("DOOD_FAIL", "embed_err=" + (err ? err.message : "empty"));
            return cb(err || new Error("dood_embed_error"));
          }
          var pm = /\/pass_md5\/[^'"\s<>]+/.exec(r.body);
          if (!pm) {
            cvReportDiag("DOOD_FAIL", "not_found_or_no_md5 len=" + r.body.length);
            return cb(new Error("Video no disponible en Doodstream"));
          }
          var finalU = r.finalUrl || embedUrl;
          var omD = /^(https?:\/\/[^\/]+)/i.exec(finalU);
          var doodOrig = omD ? omD[1] : "https://dood.to";
          var tkM = /token=([a-zA-Z0-9_-]+)/.exec(r.body);
          var tk = (tkM && tkM[1]) ? tkM[1] : pm[0].split("/").pop();
          cvProxyPostFetch(doodOrig + pm[0], {
            proxyOnly: true,
            accept: "*/*",
            headers: { Referer: finalU },
            timeout: 10000
          }, function (e2, r2) {
            var baseMp4 = (!e2 && r2 && r2.body) ? String(r2.body).trim() : "";
            if (!/^https?:\/\//i.test(baseMp4)) {
              cvReportDiag("DOOD_FAIL", "md5_err=" + (e2 ? e2.message : ("st=" + (r2 ? r2.status : 0))));
              return cb(new Error("Sin enlace MP4 en Doodstream"));
            }
            var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
            var rand10 = "";
            for (var ri = 0; ri < 10; ri++) rand10 += chars.charAt(Math.floor(Math.random() * chars.length));
            var mp4Url = baseMp4 + rand10 + "?token=" + encodeURIComponent(tk) + "&expiry=" + Date.now();
            cvReportDiag("DOOD_OK", "orig=" + doodOrig.replace(/^https?:\/\//, ""));
            return cb(null, buildOut(mp4Url, doodOrig + "/", false, true));
          });
        });
      }
      // StreamWish: soporta tanto el formato clásico (packer) como el nuevo reproductor SPA (/api/stream/tracking AES-128-CBC)
      var swCodeM = /^https?:\/\/(?:www\.)?streamwish\.[a-z]+\/(?:e|f)\/([a-zA-Z0-9_-]+)/i.exec(embedUrl);
      if (swCodeM && swCodeM[1]) {
        var swCode = swCodeM[1];
        var swAesKeyHex = "1d54a1d53c1d56e1d6811d53c1d6831d";
        var swAesSaltHex = "1f5101f5dd1f5111f6aa1f6e126a1";
        var swIvForHost = function (host) {
          var hx = "";
          for (var hi = 0; hi < host.length; hi++) hx += ("0" + (host.charCodeAt(hi) & 255).toString(16)).slice(-2);
          var full = (swAesSaltHex + hx).slice(0, 32);
          while (full.length < 32) full += "0";
          return full;
        };
        var swTrySpaApi = function (finalUrl, onFail) {
          if (!window.CryptoJS || !window.CryptoJS.AES) return onFail();
          var um = /^(https?:\/\/([^\/]+))\/([^?#]+)/i.exec(String(finalUrl || ""));
          if (!um || !um[2] || !um[3]) return onFail();
          var spaOrig = um[1], spaHost = um[2].toLowerCase(), spaSlug = um[3].replace(/^\/+|\/+$/g, "");
          if (!spaSlug || spaSlug.indexOf("/") !== -1) return onFail();
          try {
            var keyWA = window.CryptoJS.enc.Hex.parse(swAesKeyHex);
            var ivWA = window.CryptoJS.enc.Hex.parse(swIvForHost(spaHost));
            var encHex = window.CryptoJS.AES.encrypt(spaSlug, keyWA, {
              iv: ivWA,
              mode: window.CryptoJS.mode.CBC,
              padding: window.CryptoJS.pad.Pkcs7
            }).ciphertext.toString(window.CryptoJS.enc.Hex);
            var trackUrl = spaOrig + "/api/stream/tracking?c=" + encHex;
            cvProxyPostFetch(trackUrl, {
              accept: "application/json, text/plain, */*",
              headers: { Referer: finalUrl },
              timeout: 10000
            }, function (te, tr) {
              if (te || !tr) return onFail();
              var encTr = (tr.headers && (tr.headers["x-tracking"] || tr.headers["X-Tracking"])) || "";
              if (!encTr && tr.body) {
                try { encTr = JSON.parse(tr.body).tracking || ""; } catch (_) {}
              }
              if (!encTr) return onFail();
              try {
                var decStr = window.CryptoJS.AES.decrypt(
                  { ciphertext: window.CryptoJS.enc.Hex.parse(encTr) },
                  keyWA,
                  { iv: ivWA, mode: window.CryptoJS.mode.CBC, padding: window.CryptoJS.pad.Pkcs7 }
                ).toString(window.CryptoJS.enc.Utf8);
                var decObj = JSON.parse(decStr || "{}");
                var stObj = (decObj && decObj.stream) ? decObj.stream : decObj;
                var hlsU = (stObj && (stObj.hls || stObj.tiktok || stObj.direct)) || "";
                if (/^https?:\/\//i.test(hlsU)) {
                  cvReportDiag("SW_NEW_OK", "host=" + spaHost);
                  return cb(null, buildOut(hlsU, spaOrig + "/", true, false));
                }
              } catch (_) {}
              onFail();
            });
          } catch (_) {
            onFail();
          }
        };
        var swMirrors = ["https://playerwish.com/e/" + swCode, "https://cdnwish.com/e/" + swCode, "https://swdyu.com/e/" + swCode];
        var trySw = function (mi) {
          if (mi >= swMirrors.length) {
            cvReportDiag("SW_FAIL", "code=" + swCode);
            return cb(new Error("Sin stream en StreamWish"));
          }
          var mUrl = swMirrors[mi];
          var mOrig = mUrl.split("/e/")[0] + "/";
          cvProxyPostFetch(mUrl, { headers: { Referer: base + "/" } }, function (err, r) {
            if (!err && r && r.body) {
              var unp = cvUnpackPacker(r.body);
              var m3u = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp + "\n" + r.body);
              if (m3u) return cb(null, buildOut(m3u[0], mOrig));
              if (r.finalUrl && r.finalUrl !== mUrl && /\/assets\/index-/i.test(r.body)) {
                return swTrySpaApi(r.finalUrl, function () { trySw(mi + 1); });
              }
            }
            trySw(mi + 1);
          });
        };
        return trySw(0);
      }
      // Fase 3: Streamtape (streamtape.com / streamtape.to / strcloud.link / shavetape.cash)
      if (/^https?:\/\/(?:www\.)?(?:streamtape\.[a-z]+|strcloud\.link|shavetape\.cash)\/(?:e|v)\/[a-zA-Z0-9_-]+/i.test(embedUrl)) {
        return cvProxyPostFetch(embedUrl, { headers: { Referer: base + "/" }, timeout: 10000 }, function (err, r) {
          if (err || !r || !r.body || r.status === 404) {
            cvReportDiag("ST_FAIL", "st=" + (r ? r.status : 0));
            return cb(new Error("Video no disponible en Streamtape"));
          }
          var body = r.body;
          var parts = [];
          var stRe = /getElementById\(['"](?:robot|norobot|ideoooolink)[^'"]*['"]\)\.innerHTML\s*=\s*['"]([^'"]+)['"]\s*\+\s*\(?['"]([^'"]+)['"]\)?(?:\.substring\((\d+)\))?(?:\.substring\((\d+)\))?/gi;
          var sm;
          while ((sm = stRe.exec(body)) !== null) {
            var p1 = sm[1] || "";
            var p2 = sm[2] || "";
            if (sm[3]) p2 = p2.substring(parseInt(sm[3], 10) || 0);
            if (sm[4]) p2 = p2.substring(parseInt(sm[4], 10) || 0);
            if (p1.indexOf("get_video") >= 0 || p2.indexOf("get_video") >= 0 || p1.indexOf("streamtape") >= 0) {
              parts.push(p1 + p2);
            }
          }
          var rawLink = parts.length ? parts[parts.length - 1] : "";
          if (rawLink) {
            var stUrl = rawLink.indexOf("http") === 0 ? rawLink : ("https:" + (rawLink.indexOf("//") === 0 ? rawLink : "//" + rawLink.replace(/^\/+/, "")));
            if (stUrl.indexOf("stream=1") < 0) stUrl += (stUrl.indexOf("?") >= 0 ? "&" : "?") + "stream=1";
            cvReportDiag("ST_OK", "url=" + stUrl.slice(0, 60));
            return cb(null, buildOut(stUrl, "https://streamtape.com/", false, true));
          }
          cvReportDiag("ST_FAIL", "no_robotlink");
          return cb(new Error("Sin enlace en Streamtape"));
        });
      }
      // Fase 3: Uqload (uqload.com / uqload.vc / uqload.cx / uqload.net / uqload.to / uqload.ws)
      if (/^https?:\/\/(?:www\.)?uqload\.[a-z]+\/embed-[a-zA-Z0-9_-]+\.html/i.test(embedUrl)) {
        return cvProxyPostFetch(embedUrl, { headers: { Referer: base + "/" }, timeout: 10000 }, function (err, r) {
          if (err || !r || !r.body) return cb(new Error("Video no disponible en Uqload"));
          var finalU = r.finalUrl || embedUrl;
          var omU = /^(https?:\/\/[^\/]+)/i.exec(finalU);
          var uqOrig = (omU ? omU[1] : "https://uqload.vc") + "/";
          var srcM = /sources\s*:\s*\[\s*["'](https?:\/\/[^"']+\.mp4[^"']*)["']/i.exec(r.body);
          if (srcM && srcM[1]) {
            cvReportDiag("UQLOAD_OK", "orig=" + uqOrig);
            return cb(null, buildOut(srcM[1], uqOrig, false, true));
          }
          cvReportDiag("UQLOAD_FAIL", "deleted_or_no_mp4");
          return cb(new Error("Video no disponible en Uqload"));
        });
      }
      // Fase 4: VOE (voe.sx + espejos dinámicos con ALTCHA v2 PBKDF2/SHA-256 + decodificador JSON 5 pasos)
      if (/^https?:\/\/(?:www\.)?(?:voe\.sx|voe-network\.net)\/(?:e|d)\/[a-zA-Z0-9_-]+/i.test(embedUrl)) {
        var voeDecodePayload = function (htmlBody) {
          var jm = /<script[^>]+type="application\/json"[^>]*>\s*\[\s*"([^"]+)"\s*\]\s*<\/script>/i.exec(htmlBody || "");
          if (jm && jm[1]) {
            try {
              var a = jm[1].replace(/[A-Za-z]/g, function (ch) {
                var cc = ch.charCodeAt(0);
                var b0 = cc >= 97 ? 97 : 65;
                return String.fromCharCode(((cc - b0 + 13) % 26) + b0);
              });
              a = a.replace(/@\$|\^\^|~@|%\?|\*~|!!|#&/g, "");
              var b = window.atob(a);
              var c = "";
              for (var ci = 0; ci < b.length; ci++) c += String.fromCharCode(b.charCodeAt(ci) - 3);
              var d = c.split("").reverse().join("");
              var obj = JSON.parse(window.atob(d));
              var h = (obj && (obj.source || obj.hls || obj.direct_access_url)) || "";
              if (/^https?:\/\//i.test(h)) return h;
            } catch (_) {}
          }
          var b64m = /['"]hls['"]\s*:\s*['"]([A-Za-z0-9+/=]{20,})['"]/i.exec(htmlBody || "");
          if (b64m && b64m[1]) {
            try {
              var decH = window.atob(b64m[1]);
              if (/^https?:\/\//i.test(decH)) return decH;
            } catch (_) {}
          }
          var m3 = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(htmlBody || "");
          return m3 ? m3[0] : "";
        };
        var voeSolveAltcha = function (chJson, doneCb) {
          var p = (chJson && chJson.parameters) || {};
          var hexToU8 = function (hex) {
            var out = new Uint8Array((hex || "").length / 2);
            for (var hi = 0; hi < out.length; hi++) out[hi] = parseInt(hex.substr(hi * 2, 2), 16);
            return out;
          };
          var u8ToHex = function (arr) {
            var out = "";
            for (var hi = 0; hi < arr.length; hi++) {
              var hx = arr[hi].toString(16);
              out += hx.length < 2 ? "0" + hx : hx;
            }
            return out;
          };
          var nonceBuf = hexToU8(p.nonce);
          var saltBuf = hexToU8(p.salt);
          var prefixHex = String(p.keyPrefix || "").toLowerCase();
          var cost = parseInt(p.cost, 10) || 10000;
          var keyLen = parseInt(p.keyLength, 10) || 32;
          var hashAlg = p.algorithm === "PBKDF2/SHA-512" ? "SHA-512" : (p.algorithm === "PBKDF2/SHA-384" ? "SHA-384" : "SHA-256");
          var pw = new Uint8Array(nonceBuf.length + 4);
          pw.set(nonceBuf, 0);
          var dv = new DataView(pw.buffer);
          var t0 = Date.now();
          var counter = 0;
          var subtle = window.crypto && window.crypto.subtle;
          if (subtle && subtle.importKey && subtle.deriveBits) {
            var stepWeb = function () {
              if (counter > 2500 || (Date.now() - t0) > 12000) return doneCb(new Error("voe_altcha_timeout"));
              dv.setUint32(nonceBuf.length, counter, false);
              subtle.importKey("raw", pw, { name: "PBKDF2" }, false, ["deriveBits"]).then(function (k) {
                return subtle.deriveBits({ name: "PBKDF2", salt: saltBuf, iterations: cost, hash: hashAlg }, k, keyLen * 8);
              }).then(function (bits) {
                var hex = u8ToHex(new Uint8Array(bits));
                if (hex.indexOf(prefixHex) === 0) {
                  return doneCb(null, { counter: counter, derivedKey: hex, time: Date.now() - t0 });
                }
                counter++;
                stepWeb();
              }).catch(function (e) { doneCb(e); });
            };
            return stepWeb();
          }
          var CJ = window.CryptoJS;
          if (CJ && CJ.PBKDF2 && CJ.algo && CJ.algo.SHA256) {
            var saltWA = CJ.enc.Hex.parse(p.salt);
            var hAlgo = p.algorithm === "PBKDF2/SHA-512" && CJ.algo.SHA512 ? CJ.algo.SHA512 : CJ.algo.SHA256;
            var stepCJ = function () {
              if (counter > 1200 || (Date.now() - t0) > 12000) return doneCb(new Error("voe_altcha_timeout_cj"));
              for (var batch = 0; batch < 2; batch++) {
                dv.setUint32(nonceBuf.length, counter, false);
                var pwHex = u8ToHex(pw);
                var dkHex = CJ.PBKDF2(CJ.enc.Hex.parse(pwHex), saltWA, { keySize: keyLen / 4, iterations: cost, hasher: hAlgo }).toString(CJ.enc.Hex);
                if (dkHex.indexOf(prefixHex) === 0) {
                  return doneCb(null, { counter: counter, derivedKey: dkHex, time: Date.now() - t0 });
                }
                counter++;
              }
              setTimeout(stepCJ, 0);
            };
            return stepCJ();
          }
          doneCb(new Error("voe_no_pbkdf2"));
        };
        var voeOpenMirror = function (mirrorUrl, refUrl) {
          var omV = /^(https?:\/\/[^\/]+)/i.exec(mirrorUrl);
          var vOrig = omV ? omV[1] : "https://voe.sx";
          cvProxyPostFetch(mirrorUrl, { headers: { Referer: refUrl }, timeout: 10000 }, function (e2, r2) {
            if (e2 || !r2 || !r2.body || r2.status === 404) {
              cvReportDiag("VOE_FAIL", "mirror_st=" + (r2 ? r2.status : 0));
              return cb(new Error("Video no disponible en VOE"));
            }
            var directHls = voeDecodePayload(r2.body);
            if (directHls) {
              cvReportDiag("VOE_OK", "mode=direct host=" + vOrig.replace(/^https?:\/\//, ""));
              return cb(null, buildOut(directHls, vOrig + "/", true));
            }
            var tokM = /name="_token"\s+value="([^"]+)"/i.exec(r2.body);
            var chM = /challenge="([^"]+)"/i.exec(r2.body);
            if (!tokM || !chM) {
              cvReportDiag("VOE_FAIL", "no_payload_no_altcha len=" + r2.body.length);
              return cb(new Error("Sin video en VOE"));
            }
            var setCookieRaw = (r2.headers && (r2.headers["set-cookie"] || r2.headers["Set-Cookie"])) || "";
            var ckParts = [];
            if (setCookieRaw) {
              var ckArr = Array.isArray(setCookieRaw) ? setCookieRaw : String(setCookieRaw).split(/,(?=[^;]+=)/);
              for (var cki = 0; cki < ckArr.length; cki++) {
                var ckv = String(ckArr[cki]).split(";")[0].trim();
                if (ckv) ckParts.push(ckv);
              }
            }
            var ckHeader = ckParts.join("; ");
            var chHdrs = { Referer: mirrorUrl };
            if (ckHeader) chHdrs.Cookie = ckHeader;
            cvProxyPostFetch(chM[1], { headers: chHdrs, accept: "application/json, */*", timeout: 10000 }, function (e3, r3) {
              if (e3 || !r3 || !r3.body) {
                cvReportDiag("VOE_FAIL", "ch_err=" + (e3 ? e3.message : "empty"));
                return cb(new Error("Error reto VOE"));
              }
              var chJson = null;
              try { chJson = JSON.parse(r3.body); } catch (_) {}
              if (!chJson || !chJson.parameters) {
                cvReportDiag("VOE_FAIL", "bad_ch_json");
                return cb(new Error("Reto VOE inválido"));
              }
              voeSolveAltcha(chJson, function (e4, sol) {
                if (e4 || !sol) {
                  cvReportDiag("VOE_FAIL", "solve_err=" + (e4 ? e4.message : "null"));
                  return cb(new Error("No se pudo validar VOE"));
                }
                var altchaB64 = "";
                try { altchaB64 = window.btoa(JSON.stringify({ challenge: chJson, solution: sol })); } catch (_) {}
                var postHdrs = {
                  "Content-Type": "application/x-www-form-urlencoded",
                  Referer: mirrorUrl,
                  Origin: vOrig
                };
                if (ckHeader) postHdrs.Cookie = ckHeader;
                var formBody = "_token=" + encodeURIComponent(tokM[1]) + "&access=0&altcha=" + encodeURIComponent(altchaB64);
                cvProxyPostFetch(mirrorUrl, { method: "POST", headers: postHdrs, body: formBody, timeout: 12000 }, function (e5, r5) {
                  if (e5 || !r5 || !r5.body) {
                    cvReportDiag("VOE_FAIL", "post_err=" + (e5 ? e5.message : "empty"));
                    return cb(new Error("Error al desbloquear VOE"));
                  }
                  var unlockedHls = voeDecodePayload(r5.body);
                  if (unlockedHls) {
                    cvReportDiag("VOE_OK", "mode=altcha c=" + sol.counter + " ms=" + sol.time + " host=" + vOrig.replace(/^https?:\/\//, ""));
                    return cb(null, buildOut(unlockedHls, vOrig + "/", true));
                  }
                  cvReportDiag("VOE_FAIL", "post_no_hls len=" + r5.body.length + " st=" + r5.status);
                  cb(new Error("Sin stream en VOE"));
                });
              });
            });
          });
        };
        return cvProxyPostFetch(embedUrl, { headers: { Referer: base + "/" }, timeout: 10000 }, function (err, r) {
          if (err || !r || !r.body || r.status === 404) {
            cvReportDiag("VOE_FAIL", "init_st=" + (r ? r.status : 0));
            return cb(new Error("Video no disponible en VOE"));
          }
          var redirM = /window\.location\.href\s*=\s*['"](https?:\/\/[^'"]+)['"]/i.exec(r.body);
          if (redirM && redirM[1]) return voeOpenMirror(redirM[1], embedUrl);
          var directH = voeDecodePayload(r.body);
          if (directH) {
            cvReportDiag("VOE_OK", "mode=init");
            return cb(null, buildOut(directH, "https://voe.sx/", true));
          }
          voeOpenMirror(r.finalUrl || embedUrl, base + "/");
        });
      }
      // Fase 5: Byse / Filemoon (byse*.com / filemoon.*) — atestación ECDSA P-256 + AES-GCM directa desde Chromium de la TV
      if (/^https?:\/\/(?:www\.)?(?:byse[a-z0-9-]*\.[a-z]+|filemoon\.[a-z]+)\/(?:e|d)\/([a-zA-Z0-9_-]+)/i.test(embedUrl)) {
        var bm = /^https?:\/\/([^\/]+)\/(?:e|d)\/([a-zA-Z0-9_-]+)/i.exec(embedUrl);
        var bHost = bm ? bm[1] : "";
        var bCode = bm ? bm[2] : "";
        var subtleB = window.crypto && window.crypto.subtle;
        if (!bHost || !bCode || !subtleB || !subtleB.generateKey || !subtleB.decrypt) {
          cvReportDiag("BYSE_FAIL", "no_subtle_or_code");
          return cb(new Error("Byse requiere WebCrypto"));
        }
        var b64uToU8 = function (str) {
          var s = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
          while (s.length % 4) s += "=";
          var bin = window.atob(s);
          var out = new Uint8Array(bin.length);
          for (var bi = 0; bi < bin.length; bi++) out[bi] = bin.charCodeAt(bi);
          return out;
        };
        var u8ToB64u = function (buf) {
          var arr = new Uint8Array(buf);
          var s = "";
          for (var bi = 0; bi < arr.length; bi++) s += String.fromCharCode(arr[bi]);
          return window.btoa(s).replace(/=+$/g, "").replace(/\+/g, "-").replace(/\//g, "_");
        };
        var utf8Bytes = function (str) {
          if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
          var out = new Uint8Array(str.length);
          for (var ui = 0; ui < str.length; ui++) out[ui] = str.charCodeAt(ui) & 255;
          return out;
        };
        var byseDecrypt = function (pb, decCb) {
          var parts = Array.isArray(pb && pb.key_parts) ? pb.key_parts : [];
          var chosen = parts;
          var vn = parseInt(String((pb && pb.version) || "").trim(), 10);
          if (vn >= 1 && vn <= 20) {
            var idxA = vn, idxB = 31 - vn;
            if (idxA >= 1 && idxA <= parts.length && idxB >= 1 && idxB <= parts.length) {
              chosen = [parts[idxA - 1], parts[idxB - 1]];
            }
          }
          var bufs = [];
          var totalLen = 0;
          for (var ki = 0; ki < chosen.length; ki++) {
            var kb = b64uToU8(chosen[ki]);
            bufs.push(kb);
            totalLen += kb.length;
          }
          var keyU8 = new Uint8Array(totalLen);
          var off = 0;
          for (var kj = 0; kj < bufs.length; kj++) { keyU8.set(bufs[kj], off); off += bufs[kj].length; }
          var ivU8 = b64uToU8(pb.iv);
          var payU8 = b64uToU8(pb.payload);
          subtleB.importKey("raw", keyU8.buffer, { name: "AES-GCM" }, false, ["decrypt"]).then(function (aesKey) {
            return subtleB.decrypt({ name: "AES-GCM", iv: ivU8.buffer }, aesKey, payU8.buffer);
          }).then(function (plainBuf) {
            var txt = "";
            if (typeof TextDecoder !== "undefined") txt = new TextDecoder().decode(plainBuf);
            else {
              var pa = new Uint8Array(plainBuf);
              for (var pi = 0; pi < pa.length; pi++) txt += String.fromCharCode(pa[pi]);
            }
            decCb(null, JSON.parse(txt));
          }).catch(function (err) { decCb(err); });
        };
        var bDetUrl = "https://" + bHost + "/api/videos/" + encodeURIComponent(bCode) + "/embed/details";
        return cvDirectBrowserFetch(bDetUrl, { accept: "application/json, */*", timeout: 10000 }, function (e1, r1) {
          if (e1 || !r1 || r1.status !== 200 || !r1.body) {
            cvReportDiag("BYSE_FAIL", "det_st=" + (r1 ? r1.status : 0));
            return cb(new Error("Video no disponible en Byse"));
          }
          var det = null;
          try { det = JSON.parse(r1.body); } catch (_) {}
          if (!det || det.error || !det.direct_base_url) {
            cvReportDiag("BYSE_FAIL", "det_err=" + ((det && det.error) || "no_base"));
            return cb(new Error("Video no disponible en Byse"));
          }
          var apiBase = String(det.direct_base_url).replace(/\/+$/, "");
          cvDirectBrowserFetch(apiBase + "/api/videos/access/challenge", { method: "POST", timeout: 10000 }, function (e2, r2) {
            if (e2 || !r2 || r2.status !== 200 || !r2.body) {
              cvReportDiag("BYSE_FAIL", "ch_st=" + (r2 ? r2.status : 0));
              return cb(new Error("Error reto Byse"));
            }
            var ch = null;
            try { ch = JSON.parse(r2.body); } catch (_) {}
            if (!ch || !ch.nonce || !ch.challenge_id) {
              cvReportDiag("BYSE_FAIL", "bad_ch");
              return cb(new Error("Reto Byse inválido"));
            }
            subtleB.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]).then(function (kp) {
              return subtleB.exportKey("jwk", kp.publicKey).then(function (pubJwk) {
                return subtleB.sign({ name: "ECDSA", hash: { name: "SHA-256" } }, kp.privateKey, utf8Bytes(ch.nonce)).then(function (sigBuf) {
                  var uaStr = (navigator && navigator.userAgent) || _cvChromeUa;
                  var platStr = (navigator && navigator.platform) || "Linux armv7l";
                  var attPayload = {
                    headers: {},
                    body: {
                      purpose: "watch",
                      viewer_id: "",
                      device_id: "",
                      challenge_id: ch.challenge_id,
                      nonce: ch.nonce,
                      signature: u8ToB64u(sigBuf),
                      public_key: pubJwk,
                      client: {
                        user_agent: uaStr,
                        pixel_ratio: window.devicePixelRatio || 1,
                        screen_width: (window.screen && window.screen.width) || 1920,
                        screen_height: (window.screen && window.screen.height) || 1080,
                        color_depth: (window.screen && window.screen.colorDepth) || 24,
                        languages: (navigator && Array.isArray(navigator.languages) && navigator.languages.length) ? navigator.languages : ["es-ES", "es"],
                        timezone: (typeof Intl !== "undefined" && Intl.DateTimeFormat) ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Mexico_City") : "America/Mexico_City",
                        hardware_concurrency: (navigator && navigator.hardwareConcurrency) || 4,
                        device_memory: (navigator && navigator.deviceMemory) || 4,
                        touch_points: (navigator && navigator.maxTouchPoints) || 0,
                        webgl_vendor: "Google Inc. (ARM)",
                        webgl_renderer: "ANGLE (ARM, Mali-G52, OpenGL ES 3.2)",
                        canvas_hash: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
                        audio_hash: "908f7e6d5c4b3a291807f6e5d4c3b2a1",
                        fonts_hash: "11223344556677889900aabbccddeeff",
                        pointer_type: "fine,hover",
                        environment: {
                          wd: "false",
                          gl: 0,
                          pt: 0,
                          pf: platStr,
                          ow: Math.round(window.outerWidth) || 1920,
                          oh: Math.round(window.outerHeight) || 1080,
                          av: true,
                          sc: true,
                          wk: { ua: uaStr, pf: platStr }
                        }
                      },
                      storage: {},
                      attributes: { entropy: "high" }
                    }
                  };
                  cvDirectBrowserFetch(apiBase + "/api/videos/access/attest?waited=120", {
                    method: "POST",
                    headers: { "Content-Type": "text/plain" },
                    body: JSON.stringify(attPayload),
                    timeout: 10000
                  }, function (e3, r3) {
                    if (e3 || !r3 || r3.status !== 200 || !r3.body) {
                      cvReportDiag("BYSE_FAIL", "att_st=" + (r3 ? r3.status : 0));
                      return cb(new Error("Atestación Byse rechazada"));
                    }
                    var att = null;
                    try { att = JSON.parse(r3.body); } catch (_) {}
                    if (!att || !att.token) {
                      cvReportDiag("BYSE_FAIL", "att_no_tok");
                      return cb(new Error("Sin token Byse"));
                    }
                    var frameUrl = String(det.embed_frame_url || ("https://" + bHost + "/e/" + bCode));
                    var fmO = /^(https?:\/\/[^\/]+)/i.exec(frameUrl);
                    var frameOrig = fmO ? fmO[1] : ("https://" + bHost);
                    var fpObj = {
                      token: att.token,
                      viewer_id: att.viewer_id || "",
                      device_id: att.device_id || "",
                      confidence: att.confidence
                    };
                    var byseSolvePowAsync = function (nonceStr, diff, powCb) {
                      if (!(diff > 0)) return powCb(null, { solution: "0", ms: 0 });
                      var Ee = 512, Et = 511, Yr = 2, Xr = -1640531535, Wr = -2048144777;
                      var ne = new Int32Array(Ee);
                      var frHash = function (t, e) {
                        var r = 1779033703, n = -1150833019, o = 1013904242, i = -1521486534, c, u, h, l, m;
                        for (c = 0; c < e + 8; c++) {
                          if (c < e) { r = (r + t[c]) | 0; r = (r << 7) | (r >>> 25); }
                          r = (r + n) | 0; i ^= r; i = (i << 16) | (i >>> 16); o = (o + i) | 0; n ^= o; n = (n << 12) | (n >>> 20);
                          r = (r + n) | 0; i ^= r; i = (i << 8) | (i >>> 24); o = (o + i) | 0; n ^= o; n = (n << 7) | (n >>> 25);
                        }
                        for (c = 0; c < Ee; c++) {
                          r = (r + n) | 0; i ^= r; i = (i << 16) | (i >>> 16); o = (o + i) | 0; n ^= o; n = (n << 12) | (n >>> 20);
                          r = (r + n) | 0; i ^= r; i = (i << 8) | (i >>> 24); o = (o + i) | 0; n ^= o; n = (n << 7) | (n >>> 25);
                          ne[c] = r ^ o;
                        }
                        for (c = 0; c < Yr; c++) {
                          for (u = 0; u < Ee; u++) {
                            h = (ne[u] + ne[ne[u] & Et]) | 0;
                            h = (h << 13) | (h >>> 19);
                            h ^= Math.imul(ne[(u + 1) & Et], Xr);
                            ne[u] = h; r ^= h;
                            r = (r + n) | 0; i ^= r; i = (i << 16) | (i >>> 16); o = (o + i) | 0; n ^= o; n = (n << 12) | (n >>> 20);
                            r = (r + n) | 0; i ^= r; i = (i << 8) | (i >>> 24); o = (o + i) | 0; n ^= o; n = (n << 7) | (n >>> 25);
                          }
                        }
                        var s = new Uint32Array(8), a = Ee / 8;
                        for (c = 0; c < 8; c++) {
                          r = (r + n) | 0; i ^= r; i = (i << 16) | (i >>> 16); o = (o + i) | 0; n ^= o; n = (n << 12) | (n >>> 20);
                          r = (r + n) | 0; i ^= r; i = (i << 8) | (i >>> 24); o = (o + i) | 0; n ^= o; n = (n << 7) | (n >>> 25);
                          u = r; h = c * a;
                          for (l = 0; l < a; l++) { m = ne[h + l]; u = (u + m) | 0; u = (u << 5) | (u >>> 27); u ^= Math.imul(m, Wr); }
                          s[c] = u ^ o;
                        }
                        return s;
                      };
                      var clz32Arr = function (arr) {
                        var z = 0;
                        for (var ri = 0; ri < arr.length; ri++) {
                          var val = arr[ri];
                          if (val === 0) { z += 32; continue; }
                          if (Math.clz32) return z + Math.clz32(val);
                          var b = 0, v2 = val >>> 0;
                          while ((v2 & 0x80000000) === 0) { b++; v2 <<= 1; }
                          return z + b;
                        }
                        return z;
                      };
                      var baseLen = nonceStr.length + 1;
                      var buf = new Uint8Array(baseLen + 16);
                      for (var bi2 = 0; bi2 < nonceStr.length; bi2++) buf[bi2] = nonceStr.charCodeAt(bi2) & 255;
                      buf[baseLen - 1] = 58;
                      var t0 = Date.now(), cur = 0;
                      var tick = function () {
                        if (cur > 250000 || (Date.now() - t0) > 9000) return powCb(new Error("pow_timeout"));
                        for (var k = 0; k < 256; k++) {
                          var cs = String(cur);
                          for (var vi = 0; vi < cs.length; vi++) buf[baseLen + vi] = cs.charCodeAt(vi);
                          if (clz32Arr(frHash(buf, baseLen + cs.length)) >= diff) {
                            return powCb(null, { solution: cs, ms: Date.now() - t0 });
                          }
                          cur++;
                        }
                        setTimeout(tick, 0);
                      };
                      tick();
                    };
                    var doBysePlayback = function (captchaTok) {
                      var pbHdrs = {
                        "X-Embed-Origin": bHost,
                        "X-Embed-Referer": "https://" + bHost + "/",
                        "X-Embed-Parent": embedUrl
                      };
                      if (captchaTok) pbHdrs["X-Captcha-Token"] = captchaTok;
                      var pbPayload = { headers: pbHdrs, body: { fingerprint: fpObj } };
                      cvDirectBrowserFetch(apiBase + "/api/videos/" + encodeURIComponent(bCode) + "/embed/playback?pass=native", {
                        method: "POST",
                        headers: { "Content-Type": "text/plain" },
                        body: JSON.stringify(pbPayload),
                        timeout: 12000
                      }, function (e4, r4) {
                        if (!captchaTok && !e4 && r4 && r4.status === 428) {
                          // Resolver PoW invisible de Byse (sin captcha visual!)
                          var capHdrs = {
                            "Content-Type": "application/json",
                            Origin: frameOrig,
                            Referer: frameUrl,
                            "Sec-Fetch-Dest": "empty",
                            "Sec-Fetch-Mode": "cors",
                            "Sec-Fetch-Site": "same-site"
                          };
                          return cvProxyPostFetch(frameOrig + "/api/videos/" + encodeURIComponent(bCode) + "/embed/captcha", {
                            proxyOnly: true,
                            method: "POST",
                            accept: "application/json, */*",
                            headers: capHdrs,
                            body: JSON.stringify({ fingerprint: fpObj }),
                            timeout: 10000
                          }, function (ec, rc) {
                            if (ec || !rc || rc.status !== 200 || !rc.body) {
                              cvReportDiag("BYSE_FAIL", "cap_st=" + (rc ? rc.status : 0));
                              return cb(new Error("Captcha Byse HTTP " + (rc ? rc.status : 0)));
                            }
                            var cap = null;
                            try { cap = JSON.parse(rc.body); } catch (_) {}
                            if (!cap || !cap.pow_nonce || !cap.pow_token || cap.picture) {
                              cvReportDiag("BYSE_FAIL", "cap_pic=" + (cap && cap.picture ? 1 : 0));
                              return cb(new Error("Byse requiere captcha visual"));
                            }
                            byseSolvePowAsync(cap.pow_nonce, parseInt(cap.pow_difficulty, 10) || 14, function (ep, sol) {
                              if (ep || !sol) {
                                cvReportDiag("BYSE_FAIL", "pow_err=" + (ep ? ep.message : "null"));
                                return cb(new Error("Timeout PoW Byse"));
                              }
                              cvProxyPostFetch(frameOrig + "/api/videos/" + encodeURIComponent(bCode) + "/embed/captcha/verify", {
                                proxyOnly: true,
                                method: "POST",
                                accept: "application/json, */*",
                                headers: capHdrs,
                                body: JSON.stringify({ pow_token: cap.pow_token, solution: sol.solution, fingerprint: fpObj }),
                                timeout: 10000
                              }, function (ev, rv) {
                                var ver = null;
                                try { ver = JSON.parse((rv && rv.body) || "{}"); } catch (_) {}
                                if (ev || !rv || rv.status !== 200 || !ver || !ver.token) {
                                  cvReportDiag("BYSE_FAIL", "ver_st=" + (rv ? rv.status : 0));
                                  return cb(new Error("Verificación PoW Byse falló"));
                                }
                                doBysePlayback(ver.token);
                              });
                            });
                          });
                        }
                        if (e4 || !r4 || r4.status !== 200 || !r4.body) {
                          cvReportDiag("BYSE_FAIL", "pb_st=" + (r4 ? r4.status : 0) + " conf=" + (att.confidence || 0) + (captchaTok ? " pow=1" : ""));
                          return cb(new Error("Playback Byse HTTP " + (r4 ? r4.status : 0)));
                        }
                        var pbWrap = null;
                        try { pbWrap = JSON.parse(r4.body); } catch (_) {}
                        var pb = (pbWrap && pbWrap.playback) || pbWrap;
                        if (!pb || !pb.payload) {
                          cvReportDiag("BYSE_FAIL", "no_payload");
                          return cb(new Error("Sin payload en Byse"));
                        }
                        byseDecrypt(pb, function (e5, dec) {
                          if (e5 || !dec || !Array.isArray(dec.sources) || !dec.sources.length || !dec.sources[0].url) {
                            cvReportDiag("BYSE_FAIL", "dec_err=" + (e5 ? e5.message : "no_src"));
                            return cb(new Error("No se pudo descifrar Byse"));
                          }
                          var srcUrl = dec.sources[0].url;
                          cvReportDiag("BYSE_OK", "conf=" + (att.confidence || 0) + (captchaTok ? " pow=1" : "") + " host=" + bHost);
                          cb(null, buildOut(srcUrl, "https://" + bHost + "/", true));
                        });
                      });
                    };
                    doBysePlayback("");
                  });
                });
              });
            }).catch(function (kErr) {
              cvReportDiag("BYSE_FAIL", "ecdsa_err=" + (kErr && kErr.message || "err"));
              cb(new Error("Error firma Byse"));
            });
          });
        });
      }
      cvProxyPostFetch(embedUrl, { headers: { Referer: base + "/" } }, function (err, r) {
        if (err || !r || !r.body) return cb(err || new Error("embed_error"));
        var mirrorM = /var\s+MIRROR\s*=\s*['"](https?:\/\/[^'"]+)['"]/i.exec(r.body);
        var target = mirrorM ? mirrorM[1] : embedUrl;
        var om = /^(https?:\/\/[^\/]+)/i.exec(target);
        var origin = om ? om[1] : "";
        var fcm = /\/e\/([a-zA-Z0-9_-]+)/i.exec(target);
        if (origin && fcm && fcm[1] && (/vidara\./i.test(embedUrl) || mirrorM)) {
          return cvProxyPostFetch(origin + "/api/stream", {
            method: "POST",
            accept: "application/json, */*",
            headers: { "Content-Type": "application/json", Referer: target, Origin: origin },
            body: JSON.stringify({ filecode: fcm[1], device: "desktop" })
          }, function (e2, r2) {
            if (!e2 && r2 && r2.status === 200 && r2.body) {
              try {
                var j = JSON.parse(r2.body);
                if (j && j.streaming_url && /^https?:\/\//i.test(j.streaming_url)) {
                  return cb(null, buildOut(j.streaming_url, origin + "/", true));
                }
              } catch (_) {}
            }
            var unp = cvUnpackPacker(r.body);
            var m3u = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp + "\n" + r.body);
            if (m3u) return cb(null, buildOut(m3u[0], (origin || embedUrl) + "/"));
            cb(new Error("Sin stream en Vidara"));
          });
        }
        var unp0 = cvUnpackPacker(r.body);
        var m3u0 = /https?:\/\/[^"'\\\s<>]+\.m3u8[^"'\\\s<>]*/i.exec(unp0 + "\n" + r.body);
        if (m3u0) return cb(null, buildOut(m3u0[0], (origin || embedUrl) + "/"));
        var mp40 = /https?:\/\/[^"'\\\s<>]+\.mp4[^"'\\\s<>]*/i.exec(unp0 + "\n" + r.body);
        if (mp40) return cb(null, buildOut(mp40[0], (origin || embedUrl) + "/"));
        cb(new Error("No se encontró video en el servidor"));
      });
    });
  }

  cb(new Error("Ruta CINE VIP desconocida"));
}

function cvLocalFetchJson(pathAndQuery, cb) {
  // Usar primero el flujo universal (navegador Chromium directo -> respaldo ayudante local)
  // para evitar los 403 de Cloudflare por huella TLS de .NET/Node.
  return cvFallbackViaFetch(pathAndQuery, cb);
}

function renderCineVipShell(container) {
  _cvContainer = container;
  o(container);
  var wrap = n("div", "cv-wrap");

  var head = n("div", "cv-head");
  var hl = n("div", "cv-head-left");
  hl.appendChild(n("h1", "cv-title", "CINE VIP"));
  var badge = n("span", "cv-badge", "1080p Directo");
  badge.id = "cv-badge";
  hl.appendChild(badge);
  head.appendChild(hl);

  var pills = n("div", "cv-pills");
  pills.id = "cv-pills";
  var defs = [
    { id: "estrenos", label: "Estrenos" },
    { id: "peliculas", label: "Películas" },
    { id: "series", label: "Series" },
    { id: "animes", label: "Anime" },
    { id: "search", label: "Buscar" }
  ];
  for (var i = 0; i < defs.length; i++) {
    (function (def) {
      var btn = n("button", "cv-pill focusable" + (_cvActiveCat === def.id ? " is-active" : ""), def.label);
      btn._cvCat = def.id;
      btn._activate = function () {
        if (def.id === "search") {
          _cvSearchOpen = !_cvSearchOpen;
          renderCineVipSearchBox();
          var box = container.querySelector("#cv-search-box");
          if (_cvSearchOpen && box) {
            var firstKey = box.querySelector(".focusable");
            if (firstKey) Fe(firstKey);
          }
          return;
        }
        _cvSearchOpen = false;
        renderCineVipSearchBox();
        _cvActiveCat = def.id;
        syncCineVipPills();
        loadCineVipList(def.id, true);
      };
      btn._onMove = function (dir) {
        if (dir === "left" && btn === pills.firstChild) {
          for (var ti = 0; ti < _e.length; ti++) {
            if (_e[ti].page === 8 && Ee[ti]) { Fe(Ee[ti]); return true; }
          }
        }
        return false;
      };
      pills.appendChild(btn);
    })(defs[i]);
  }
  head.appendChild(pills);
  wrap.appendChild(head);

  var sbox = n("div", "cv-search-box");
  sbox.id = "cv-search-box";
  wrap.appendChild(sbox);

  var epBox = n("div", "cv-ep-box");
  epBox.id = "cv-ep-box";
  wrap.appendChild(epBox);

  var status = n("div", "cv-status");
  status.id = "cv-status";
  wrap.appendChild(status);

  var grid = n("div", "cv-grid");
  grid.id = "cv-grid";
  wrap.appendChild(grid);

  container.appendChild(wrap);
  container._firstFocus = pills.firstChild;
}

function syncCineVipPills() {
  if (!_cvContainer) return;
  var btns = _cvContainer.querySelectorAll(".cv-pill");
  for (var i = 0; i < btns.length; i++) {
    var active = (_cvSearchOpen && btns[i]._cvCat === "search") || (!_cvSearchOpen && btns[i]._cvCat === _cvActiveCat);
    btns[i].classList.toggle("is-active", active);
  }
}

function renderCineVipSearchBox() {
  if (!_cvContainer) return;
  var sbox = _cvContainer.querySelector("#cv-search-box");
  if (!sbox) return;
  o(sbox);
  syncCineVipPills();
  if (!_cvSearchOpen) {
    sbox.classList.remove("is-open");
    return;
  }
  sbox.classList.add("is-open");
  var bar = n("div", "cv-search-bar");
  var qEl = n("div", "cv-search-input", _cvQuery || "Escribe el título a buscar…");
  qEl.id = "cv-search-text";
  if (!_cvQuery) qEl.classList.add("is-empty");
  bar.appendChild(qEl);

  var goBtn = n("button", "cv-kb-act focusable", "Buscar");
  goBtn._activate = function () {
    if (_cvQuery.trim()) loadCineVipSearch(_cvQuery.trim());
  };
  var spBtn = n("button", "cv-kb-act focusable", "Espacio");
  spBtn._activate = function () { _cvQuery += " "; updateCineVipSearchText(); };
  var delBtn = n("button", "cv-kb-act focusable", "Borrar");
  delBtn._activate = function () { _cvQuery = _cvQuery.slice(0, -1); updateCineVipSearchText(); };
  var clrBtn = n("button", "cv-kb-act focusable", "Limpiar");
  clrBtn._activate = function () { _cvQuery = ""; updateCineVipSearchText(); };
  bar.appendChild(goBtn);
  bar.appendChild(spBtn);
  bar.appendChild(delBtn);
  bar.appendChild(clrBtn);
  sbox.appendChild(bar);

  var kb = n("div", "cv-kb");
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
  for (var i = 0; i < chars.length; i++) {
    (function (ch) {
      var k = n("button", "cv-kb-key focusable", ch);
      k._activate = function () {
        if (_cvQuery.length < 40) {
          _cvQuery += ch.toLowerCase();
          updateCineVipSearchText();
        }
      };
      kb.appendChild(k);
    })(chars[i]);
  }
  sbox.appendChild(kb);
}

function updateCineVipSearchText() {
  if (!_cvContainer) return;
  var el = _cvContainer.querySelector("#cv-search-text");
  if (!el) return;
  el.textContent = _cvQuery || "Escribe el título a buscar…";
  el.classList.toggle("is-empty", !_cvQuery);
}

function setCineVipStatus(msg, isErr) {
  if (!_cvContainer) return;
  var st = _cvContainer.querySelector("#cv-status");
  if (!st) return;
  st.textContent = msg || "";
  st.classList.toggle("is-visible", !!msg);
  st.classList.toggle("is-error", !!isErr);
}

function renderCineVipGrid(items, focusFirst) {
  if (!_cvContainer) return;
  var grid = _cvContainer.querySelector("#cv-grid");
  var epBox = _cvContainer.querySelector("#cv-ep-box");
  if (epBox) { o(epBox); epBox.classList.remove("is-open"); }
  if (!grid) return;
  o(grid);
  _cvItems = Array.isArray(items) ? items : [];
  var badge = _cvContainer.querySelector("#cv-badge");
  if (badge) badge.textContent = _cvItems.length ? (_cvItems.length + " títulos") : "1080p Directo";
  if (!_cvItems.length) {
    setCineVipStatus("No se encontraron títulos en esta categoría.", false);
    return;
  }
  setCineVipStatus("", false);
  for (var i = 0; i < _cvItems.length; i++) {
    (function (it, idx) {
      var card = n("div", "cv-card focusable");
      var imgWrap = n("div", "cv-card-img-wrap");
      var img = n("img", "cv-card-img");
      img.alt = it.title || "";
      if (it.poster) img.src = it.poster;
      img.onerror = function () { this.style.display = "none"; };
      imgWrap.appendChild(img);
      if (it.score && it.score !== "0.0") {
        imgWrap.appendChild(n("span", "cv-card-score", it.score));
      }
      if (it.isSeries) {
        imgWrap.appendChild(n("span", "cv-card-tag", "SERIE"));
      }
      card.appendChild(imgWrap);
      card.appendChild(n("div", "cv-card-title", it.title || ""));
      card._activate = function () { openCineVipItem(it, card); };
      card._onMove = function (dir) {
        if (dir === "left" && (idx % 6 === 0)) {
          for (var ti = 0; ti < _e.length; ti++) {
            if (_e[ti].page === 8 && Ee[ti]) { Fe(Ee[ti]); return true; }
          }
        }
        return false;
      };
      grid.appendChild(card);
    })(_cvItems[i], i);
  }
  if (focusFirst && grid.firstChild) Fe(grid.firstChild);
}

function loadCineVipList(cat, focusGrid) {
  var seq = ++_cvReqSeq;
  _cvLoading = true;
  setCineVipStatus("Cargando catálogo de CINE VIP…", false);
  cvLocalFetchJson("/cinevip/list?cat=" + encodeURIComponent(cat || "estrenos"), function (err, data) {
    if (seq !== _cvReqSeq) return;
    _cvLoading = false;
    if (err || !data) {
      renderCineVipGrid([], false);
      setCineVipStatus((err && err.message) || "No se pudo cargar CINE VIP.", true);
      return;
    }
    renderCineVipGrid(data.items || [], !!focusGrid);
  });
}

function loadCineVipSearch(q) {
  var seq = ++_cvReqSeq;
  _cvLoading = true;
  if (_cvContainer) {
    var gClear = _cvContainer.querySelector("#cv-grid");
    if (gClear) o(gClear);
  }
  setCineVipStatus("Buscando \"" + q + "\" en CINE VIP…", false);
  cvLocalFetchJson("/cinevip/search?q=" + encodeURIComponent(q), function (err, data) {
    if (seq !== _cvReqSeq) return;
    _cvLoading = false;
    if (err || !data) {
      renderCineVipGrid([], false);
      setCineVipStatus((err && err.message) || "No se pudo buscar en CINE VIP.", true);
      return;
    }
    _cvSearchOpen = false;
    renderCineVipSearchBox();
    renderCineVipGrid(data.items || [], true);
  });
}

function openCineVipItem(item, returnFocusEl) {
  if (!item || !item.path) return;
  setCineVipStatus("Abriendo \"" + (item.title || "") + "\"…", false);
  cvLocalFetchJson("/cinevip/detail?path=" + encodeURIComponent(item.path), function (err, det) {
    if (err || !det) {
      setCineVipStatus("No se pudo abrir: " + ((err && err.message) || "error"), true);
      return;
    }
    if (det.episodes && det.episodes.length && (!det.embeds || !det.embeds.length)) {
      showCineVipEpisodes(item, det.episodes, returnFocusEl);
      return;
    }
    var embeds = det.embeds || [];
    if (!embeds.length) {
      setCineVipStatus("No se encontraron servidores de video para este título.", true);
      return;
    }
    playCineVipEmbedList(item, det.title || item.title, embeds, 0, returnFocusEl);
  });
}

function showCineVipEpisodes(item, episodes, returnFocusEl) {
  if (!_cvContainer) return;
  var epBox = _cvContainer.querySelector("#cv-ep-box");
  if (!epBox) return;
  o(epBox);
  setCineVipStatus("", false);
  epBox.classList.add("is-open");
  var hdr = n("div", "cv-ep-hdr");
  hdr.appendChild(n("div", "cv-ep-title", (item.title || "Episodios") + " (" + episodes.length + ")"));
  var closeBtn = n("button", "cv-kb-act focusable", "Cerrar");
  closeBtn._activate = function () {
    o(epBox);
    epBox.classList.remove("is-open");
    if (returnFocusEl && Ne(returnFocusEl)) Fe(returnFocusEl);
  };
  hdr.appendChild(closeBtn);
  epBox.appendChild(hdr);
  var list = n("div", "cv-ep-list");
  for (var i = 0; i < episodes.length; i++) {
    (function (ep) {
      var b = n("button", "cv-ep-btn focusable", ep.label || "Episodio");
      b._activate = function () {
        openCineVipItem({ path: ep.path, title: (item.title || "") + " - " + (ep.label || ""), poster: item.poster || "" }, b);
      };
      list.appendChild(b);
    })(episodes[i]);
  }
  epBox.appendChild(list);
  try {
    if (_cvContainer && typeof _cvContainer.scrollTop === "number") _cvContainer.scrollTop = 0;
    if (epBox.scrollIntoView) epBox.scrollIntoView({ block: "nearest" });
  } catch (_) {}
  if (list.firstChild) Fe(list.firstChild);
}

function playCineVipEmbedList(item, title, embeds, idx, returnFocusEl) {
  if (idx >= embeds.length) {
    try { if (window.XuperRelay && window.XuperRelay.reportError) window.XuperRelay.reportError("cinevip_diag", "ALL_EMBEDS_FAIL title=" + String(title || "").slice(0, 40) + " embeds=" + embeds.slice(0, 3).join(",")); } catch (_) {}
    setCineVipStatus("No se pudo extraer el video en ninguno de los servidores.", true);
    return;
  }
  setCineVipStatus("Extrayendo video 1080p (" + (idx + 1) + "/" + embeds.length + ")…", false);
  cvLocalFetchJson("/cinevip/resolve?url=" + encodeURIComponent(embeds[idx]), function (err, res) {
    if (err || !res || !res.ok || !(res.proxyUrl || res.streamUrl)) {
      return playCineVipEmbedList(item, title, embeds, idx + 1, returnFocusEl);
    }
    setCineVipStatus("", false);
    var rawSt = String(res.streamUrl || res.proxyUrl || "");
    var playUrl = (res.directOk && res.streamUrl) ? res.streamUrl : (res.proxyUrl || res.streamUrl);
    var isHlsSt = !res.isMp4 && !/\.mp4(\?|$)/i.test(rawSt);
    var mp4P = /:2730\//.test(playUrl) ? 2730 : (/:2729\//.test(playUrl) ? 2729 : 0);
    cvReportDiag("PLAY_START", "dir=" + (res.directOk ? 1 : 0) + " hls=" + (isHlsSt ? 1 : 0) + (mp4P ? (" p=" + mp4P) : "") + " host=" + ((rawSt.match(/^https?:\/\/([^\/]+)/i) || [])[1] || ""));
    var vodObj = {
      id: item.id || ("cv_" + Date.now()),
      title: title || item.title || "CINE VIP",
      poster: item.poster || "",
      cover: item.poster || "",
      kind: item.kind || "película",
      portal: false,
      _portal: false,
      streamUrl: playUrl,
      rawStreamUrl: rawSt,
      cvReferer: res.referer || "",
      url: playUrl,
      isHls: isHlsSt,
      streamMime: isHlsSt ? "application/vnd.apple.mpegurl" : "video/mp4",
      isCineVip: true
    };
    hn("vod", vodObj);
    ke.playerReturn = { screen: "home", focus: returnFocusEl || ke.focus };
  });
}

function onEnterCineVipTab(focusContent) {
  if (!_cvContainer && Te[8]) renderCineVipShell(Te[8]);
  if (!_cvItems.length && !_cvLoading) {
    loadCineVipList(_cvActiveCat, !!focusContent);
  }
}

/* ========================================================================
 * CINE VIP 2 (Catálogo PelisForte: www2.pelisforte.se/portal003)
 * 100% autónomo (0% Cloudflare Worker / Oracle) — reutiliza el motor CINE VIP
 * ======================================================================== */
var _cv2Container = null;
var _cv2ActiveCat = "estrenos";
var _cv2Items = [];
var _cv2Query = "";
var _cv2SearchOpen = false;
var _cv2Loading = false;
var _cv2ReqSeq = 0;
var _cv2ListMem = {};
var _cv2Base = "https://www2.pelisforte.se";

function cv2ParseCards(html) {
  var items = [], seen = {};
  var artRe = /<article[^>]*class="[^"]*post[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = artRe.exec(html || "")) !== null) {
    var inner = m[1];
    var hm = /href="(https?:\/\/[^"]*pelisforte\.[^"]*\/(?:pelicula|serie)\/[^"]+)"/i.exec(inner);
    if (!hm || !hm[1] || seen[hm[1]]) continue;
    seen[hm[1]] = true;
    var url = hm[1];
    var tm = /<h[23][^>]*class="[^"]*entry-title[^"]*"[^>]*>([\s\S]*?)<\/h[23]>/i.exec(inner);
    var title = tm ? cvDecodeHtml(tm[1].replace(/<[^>]+>/g, "")) : "";
    if (!title) continue;
    var im = /<img[^>]+(?:data-src|src)="([^"]+)"/i.exec(inner);
    var poster = im ? im[1] : "";
    if (poster && poster.indexOf("//") === 0) poster = "https:" + poster;
    if (poster) poster = poster.replace(/-\d+x\d+(\.(?:jpe?g|png|webp))$/i, "$1");
    var ym = /class="[^"]*year[^"]*"[^>]*>([^<]+)</i.exec(inner);
    var qm = /class="[^"]*Qlty[^"]*"[^>]*>([^<]+)</i.exec(inner);
    var score = (qm && qm[1] && !/publi/i.test(qm[1])) ? cvDecodeHtml(qm[1]) : (ym ? cvDecodeHtml(ym[1]) : "");
    var isSeries = /\/serie\//i.test(url);
    items.push({
      id: "cv2_" + url.split("/").pop(),
      url: url,
      title: title,
      poster: poster,
      score: score,
      isSeries: isSeries,
      kind: isSeries ? "serie" : "película"
    });
  }
  return items;
}

function cv2FetchList(cat, cb) {
  var hit = _cv2ListMem[cat];
  if (hit && (Date.now() - hit.ts) < 600000 && hit.items.length) return cb(null, { ok: true, items: hit.items });
  var map = {
    estrenos: _cv2Base + "/portal003",
    latino: _cv2Base + "/pelis/idiomas/espanol-latino",
    peliculas: _cv2Base + "/todas-las-peliculas",
    series: _cv2Base + "/series-1746289646"
  };
  var targetUrl = map[cat] || map.estrenos;
  cvProxyPostFetch(targetUrl, { headers: { Referer: _cv2Base + "/portal003" }, timeout: 14000 }, function (err, r) {
    if (err || !r || r.status !== 200) {
      cvReportDiag("CV2_LIST_FAIL", "cat=" + cat + " st=" + (r ? r.status : 0) + " err=" + (err ? err.message : ""));
      return cb(new Error("Catálogo CINE VIP 2 HTTP " + (r ? r.status : 0)));
    }
    var items = cv2ParseCards(r.body);
    if (items.length) _cv2ListMem[cat] = { ts: Date.now(), items: items };
    cb(null, { ok: true, items: items });
  });
}

function cv2FetchSearch(q, cb) {
  var targetUrl = _cv2Base + "/?s=" + encodeURIComponent(q);
  cvProxyPostFetch(targetUrl, { headers: { Referer: _cv2Base + "/portal003" }, timeout: 14000 }, function (err, r) {
    if (err || !r || r.status !== 200) {
      cvReportDiag("CV2_SEARCH_FAIL", "q=" + q.slice(0, 20) + " st=" + (r ? r.status : 0));
      return cb(new Error("Búsqueda CINE VIP 2 HTTP " + (r ? r.status : 0)));
    }
    cb(null, { ok: true, items: cv2ParseCards(r.body) });
  });
}

function cv2FetchDetail(pageUrl, cb) {
  cvProxyPostFetch(pageUrl, { headers: { Referer: _cv2Base + "/portal003" }, timeout: 14000 }, function (err, r) {
    if (err || !r || r.status !== 200) return cb(new Error("Detalle HTTP " + (r ? r.status : 0)));
    var html = r.body;
    if (/<title>\s*404\b/i.test(html)) return cb(new Error("Este título no está disponible en la página fuente."));
    var tm = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    var title = tm ? cvDecodeHtml(tm[1].replace(/<[^>]+>/g, "")) : "";
    var episodes = [], seenEp = {}, epm;
    var epRe = /href="(https?:\/\/[^"]*pelisforte\.[^"]*\/episodio\/[^"]+)"/gi;
    while ((epm = epRe.exec(html)) !== null) {
      var epUrl = epm[1];
      if (seenEp[epUrl]) continue;
      seenEp[epUrl] = true;
      var seM = /(\d+)x(\d+)(?:\/|$|\?|-)/i.exec(epUrl);
      var sn = seM ? (parseInt(seM[1], 10) || 1) : 1;
      var en = seM ? (parseInt(seM[2], 10) || (episodes.length + 1)) : (episodes.length + 1);
      episodes.push({ url: epUrl, season: sn, epNum: en, label: "T" + sn + " · Cap " + en });
    }
    if (episodes.length) {
      episodes.sort(function (a, b) {
        if (a.season !== b.season) return a.season - b.season;
        return a.epNum - b.epNum;
      });
    }
    var embeds = [], seenE = {}, em;
    var addE = function (u) {
      if (!u || seenE[u]) return;
      seenE[u] = true;
      embeds.push(u);
    };
    var mp4Re = /https?:\/\/mp4\.nu\/\?h=[A-Za-z0-9+/=_%-]+/gi;
    while ((em = mp4Re.exec(html)) !== null) addE(em[0]);
    var dirRe = /https?:\/\/(?:[a-z0-9.-]*)(?:vidara\.|okhd\.nu|streamwish\.|doodstream\.|dood\.|voe\.)[^\s"'<>]+/gi;
    while ((em = dirRe.exec(html)) !== null) addE(em[0]);
    cb(null, { ok: true, title: title, embeds: embeds, episodes: episodes });
  });
}

function renderCineVip2Shell(container) {
  _cv2Container = container;
  o(container);
  var wrap = n("div", "cv-wrap");

  var head = n("div", "cv-head");
  var hl = n("div", "cv-head-left");
  hl.appendChild(n("h1", "cv-title", "CINE VIP 2"));
  var badge = n("span", "cv-badge", "PelisForte HD");
  badge.id = "cv2-badge";
  hl.appendChild(badge);
  head.appendChild(hl);

  var pills = n("div", "cv-pills");
  pills.id = "cv2-pills";
  var defs = [
    { id: "estrenos", label: "Estrenos" },
    { id: "latino", label: "Latino" },
    { id: "peliculas", label: "Películas" },
    { id: "series", label: "Series" },
    { id: "search", label: "Buscar" }
  ];
  for (var i = 0; i < defs.length; i++) {
    (function (def) {
      var btn = n("button", "cv-pill focusable" + (_cv2ActiveCat === def.id ? " is-active" : ""), def.label);
      btn._cvCat = def.id;
      btn._activate = function () {
        if (def.id === "search") {
          _cv2SearchOpen = !_cv2SearchOpen;
          renderCineVip2SearchBox();
          var box = container.querySelector("#cv2-search-box");
          if (_cv2SearchOpen && box) {
            var firstKey = box.querySelector(".focusable");
            if (firstKey) Fe(firstKey);
          }
          return;
        }
        _cv2SearchOpen = false;
        renderCineVip2SearchBox();
        _cv2ActiveCat = def.id;
        syncCineVip2Pills();
        loadCineVip2List(def.id, true);
      };
      btn._onMove = function (dir) {
        if (dir === "left" && btn === pills.firstChild) {
          for (var ti = 0; ti < _e.length; ti++) {
            if (_e[ti].page === 9 && Ee[ti]) { Fe(Ee[ti]); return true; }
          }
        }
        return false;
      };
      pills.appendChild(btn);
    })(defs[i]);
  }
  head.appendChild(pills);
  wrap.appendChild(head);

  var sbox = n("div", "cv-search-box");
  sbox.id = "cv2-search-box";
  wrap.appendChild(sbox);

  var epBox = n("div", "cv-ep-box");
  epBox.id = "cv2-ep-box";
  wrap.appendChild(epBox);

  var status = n("div", "cv-status");
  status.id = "cv2-status";
  wrap.appendChild(status);

  var grid = n("div", "cv-grid");
  grid.id = "cv2-grid";
  wrap.appendChild(grid);

  container.appendChild(wrap);
  container._firstFocus = pills.firstChild;
}

function syncCineVip2Pills() {
  if (!_cv2Container) return;
  var btns = _cv2Container.querySelectorAll(".cv-pill");
  for (var i = 0; i < btns.length; i++) {
    var active = (_cv2SearchOpen && btns[i]._cvCat === "search") || (!_cv2SearchOpen && btns[i]._cvCat === _cv2ActiveCat);
    btns[i].classList.toggle("is-active", active);
  }
}

function renderCineVip2SearchBox() {
  if (!_cv2Container) return;
  var sbox = _cv2Container.querySelector("#cv2-search-box");
  if (!sbox) return;
  o(sbox);
  syncCineVip2Pills();
  if (!_cv2SearchOpen) {
    sbox.classList.remove("is-open");
    return;
  }
  sbox.classList.add("is-open");
  var bar = n("div", "cv-search-bar");
  var qEl = n("div", "cv-search-input", _cv2Query || "Escribe el título a buscar…");
  qEl.id = "cv2-search-text";
  if (!_cv2Query) qEl.classList.add("is-empty");
  bar.appendChild(qEl);

  var goBtn = n("button", "cv-kb-act focusable", "Buscar");
  goBtn._activate = function () { if (_cv2Query.trim()) loadCineVip2Search(_cv2Query.trim()); };
  var spBtn = n("button", "cv-kb-act focusable", "Espacio");
  spBtn._activate = function () { _cv2Query += " "; updateCineVip2SearchText(); };
  var delBtn = n("button", "cv-kb-act focusable", "Borrar");
  delBtn._activate = function () { _cv2Query = _cv2Query.slice(0, -1); updateCineVip2SearchText(); };
  var clrBtn = n("button", "cv-kb-act focusable", "Limpiar");
  clrBtn._activate = function () { _cv2Query = ""; updateCineVip2SearchText(); };
  bar.appendChild(goBtn);
  bar.appendChild(spBtn);
  bar.appendChild(delBtn);
  bar.appendChild(clrBtn);
  sbox.appendChild(bar);

  var kb = n("div", "cv-kb");
  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
  for (var i = 0; i < chars.length; i++) {
    (function (ch) {
      var k = n("button", "cv-kb-key focusable", ch);
      k._activate = function () {
        if (_cv2Query.length < 40) {
          _cv2Query += ch.toLowerCase();
          updateCineVip2SearchText();
        }
      };
      kb.appendChild(k);
    })(chars[i]);
  }
  sbox.appendChild(kb);
}

function updateCineVip2SearchText() {
  if (!_cv2Container) return;
  var el = _cv2Container.querySelector("#cv2-search-text");
  if (!el) return;
  el.textContent = _cv2Query || "Escribe el título a buscar…";
  el.classList.toggle("is-empty", !_cv2Query);
}

function setCineVip2Status(msg, isErr) {
  if (!_cv2Container) return;
  var st = _cv2Container.querySelector("#cv2-status");
  if (!st) return;
  st.textContent = msg || "";
  st.classList.toggle("is-visible", !!msg);
  st.classList.toggle("is-error", !!isErr);
}

function renderCineVip2Grid(items, focusFirst) {
  if (!_cv2Container) return;
  var grid = _cv2Container.querySelector("#cv2-grid");
  var epBox = _cv2Container.querySelector("#cv2-ep-box");
  if (epBox) { o(epBox); epBox.classList.remove("is-open"); }
  if (!grid) return;
  o(grid);
  _cv2Items = Array.isArray(items) ? items : [];
  var badge = _cv2Container.querySelector("#cv2-badge");
  if (badge) badge.textContent = _cv2Items.length ? (_cv2Items.length + " títulos") : "PelisForte HD";
  if (!_cv2Items.length) {
    setCineVip2Status("No se encontraron títulos en esta categoría.", false);
    return;
  }
  setCineVip2Status("", false);
  for (var i = 0; i < _cv2Items.length; i++) {
    (function (it, idx) {
      var card = n("div", "cv-card focusable");
      var imgWrap = n("div", "cv-card-img-wrap");
      var img = n("img", "cv-card-img");
      img.alt = it.title || "";
      if (it.poster) img.src = it.poster;
      img.onerror = function () { this.style.display = "none"; };
      imgWrap.appendChild(img);
      if (it.score) imgWrap.appendChild(n("span", "cv-card-score", it.score));
      if (it.isSeries) imgWrap.appendChild(n("span", "cv-card-tag", "SERIE"));
      card.appendChild(imgWrap);
      card.appendChild(n("div", "cv-card-title", it.title || ""));
      card._activate = function () { openCineVip2Item(it, card); };
      card._onMove = function (dir) {
        if (dir === "left" && (idx % 6 === 0)) {
          for (var ti = 0; ti < _e.length; ti++) {
            if (_e[ti].page === 9 && Ee[ti]) { Fe(Ee[ti]); return true; }
          }
        }
        return false;
      };
      grid.appendChild(card);
    })(_cv2Items[i], i);
  }
  if (focusFirst && grid.firstChild) Fe(grid.firstChild);
}

function loadCineVip2List(cat, focusGrid) {
  var seq = ++_cv2ReqSeq;
  _cv2Loading = true;
  setCineVip2Status("Cargando catálogo de CINE VIP 2…", false);
  cv2FetchList(cat || "estrenos", function (err, data) {
    if (seq !== _cv2ReqSeq) return;
    _cv2Loading = false;
    if (err || !data) {
      renderCineVip2Grid([], false);
      setCineVip2Status((err && err.message) || "No se pudo cargar CINE VIP 2.", true);
      return;
    }
    renderCineVip2Grid(data.items || [], !!focusGrid);
  });
}

function loadCineVip2Search(q) {
  var seq = ++_cv2ReqSeq;
  _cv2Loading = true;
  if (_cv2Container) {
    var gClear = _cv2Container.querySelector("#cv2-grid");
    if (gClear) o(gClear);
  }
  setCineVip2Status("Buscando \"" + q + "\" en CINE VIP 2…", false);
  cv2FetchSearch(q, function (err, data) {
    if (seq !== _cv2ReqSeq) return;
    _cv2Loading = false;
    if (err || !data) {
      renderCineVip2Grid([], false);
      setCineVip2Status((err && err.message) || "No se pudo buscar en CINE VIP 2.", true);
      return;
    }
    _cv2SearchOpen = false;
    renderCineVip2SearchBox();
    renderCineVip2Grid(data.items || [], true);
  });
}

function openCineVip2Item(item, returnFocusEl) {
  if (!item || !item.url) return;
  setCineVip2Status("Abriendo \"" + (item.title || "") + "\"…", false);
  cv2FetchDetail(item.url, function (err, det) {
    if (err || !det) {
      setCineVip2Status("No se pudo abrir: " + ((err && err.message) || "error"), true);
      return;
    }
    if (det.episodes && det.episodes.length && (!det.embeds || !det.embeds.length)) {
      showCineVip2Episodes(item, det.episodes, returnFocusEl);
      return;
    }
    var embeds = det.embeds || [];
    if (!embeds.length) {
      setCineVip2Status("No se encontraron servidores de video para este título.", true);
      return;
    }
    playCineVip2EmbedList(item, det.title || item.title, embeds, 0, returnFocusEl);
  });
}

function showCineVip2Episodes(item, episodes, returnFocusEl) {
  if (!_cv2Container) return;
  var epBox = _cv2Container.querySelector("#cv2-ep-box");
  if (!epBox) return;
  o(epBox);
  setCineVip2Status("", false);
  epBox.classList.add("is-open");
  var hdr = n("div", "cv-ep-hdr");
  hdr.appendChild(n("div", "cv-ep-title", (item.title || "Episodios") + " (" + episodes.length + ")"));
  var closeBtn = n("button", "cv-kb-act focusable", "Cerrar");
  closeBtn._activate = function () {
    o(epBox);
    epBox.classList.remove("is-open");
    if (returnFocusEl && Ne(returnFocusEl)) Fe(returnFocusEl);
  };
  hdr.appendChild(closeBtn);
  epBox.appendChild(hdr);
  var list = n("div", "cv-ep-list");
  for (var i = 0; i < episodes.length; i++) {
    (function (ep) {
      var b = n("button", "cv-ep-btn focusable", ep.label || "Episodio");
      b._activate = function () {
        openCineVip2Item({ url: ep.url, title: (item.title || "") + " - " + (ep.label || ""), poster: item.poster || "" }, b);
      };
      list.appendChild(b);
    })(episodes[i]);
  }
  epBox.appendChild(list);
  try {
    if (_cv2Container && typeof _cv2Container.scrollTop === "number") _cv2Container.scrollTop = 0;
    if (epBox.scrollIntoView) epBox.scrollIntoView({ block: "nearest" });
  } catch (_) {}
  if (list.firstChild) Fe(list.firstChild);
}

function playCineVip2EmbedList(item, title, embeds, idx, returnFocusEl) {
  if (idx >= embeds.length) {
    cvReportDiag("CV2_ALL_FAIL", "title=" + String(title || "").slice(0, 40) + " n=" + embeds.length);
    setCineVip2Status("No se pudo extraer el video en ninguno de los servidores.", true);
    return;
  }
  setCineVip2Status("Extrayendo video HD (" + (idx + 1) + "/" + embeds.length + ")…", false);
  cvLocalFetchJson("/cinevip/resolve?url=" + encodeURIComponent(embeds[idx]), function (err, res) {
    if (err || !res || !res.ok || !(res.proxyUrl || res.streamUrl)) {
      return playCineVip2EmbedList(item, title, embeds, idx + 1, returnFocusEl);
    }
    setCineVip2Status("", false);
    var rawSt = String(res.streamUrl || res.proxyUrl || "");
    var playUrl = (res.directOk && res.streamUrl) ? res.streamUrl : (res.proxyUrl || res.streamUrl);
    var isHlsSt = !res.isMp4 && !/\.mp4(\?|$)/i.test(rawSt);
    var mp4P = /:2730\//.test(playUrl) ? 2730 : (/:2729\//.test(playUrl) ? 2729 : 0);
    cvReportDiag("CV2_PLAY", "dir=" + (res.directOk ? 1 : 0) + " hls=" + (isHlsSt ? 1 : 0) + (mp4P ? (" p=" + mp4P) : "") + " host=" + ((rawSt.match(/^https?:\/\/([^\/]+)/i) || [])[1] || ""));
    var vodObj = {
      id: item.id || ("cv2_" + Date.now()),
      title: title || item.title || "CINE VIP 2",
      poster: item.poster || "",
      cover: item.poster || "",
      kind: item.kind || "película",
      portal: false,
      _portal: false,
      streamUrl: playUrl,
      rawStreamUrl: rawSt,
      cvReferer: res.referer || "",
      url: playUrl,
      isHls: isHlsSt,
      streamMime: isHlsSt ? "application/vnd.apple.mpegurl" : "video/mp4",
      isCineVip: true
    };
    hn("vod", vodObj);
    ke.playerReturn = { screen: "home", focus: returnFocusEl || ke.focus };
  });
}

function onEnterCineVip2Tab(focusContent) {
  if (!_cv2Container && Te[9]) renderCineVip2Shell(Te[9]);
  if (!_cv2Items.length && !_cv2Loading) {
    loadCineVip2List(_cv2ActiveCat, !!focusContent);
  }
}

/* ========================================================================
 * EVENTOS EN VIVO (Protocolo exacto Epic+ v186: reloj 60s + /menu 150-210s)
 * ======================================================================== */
var _evContainer = null;
var _evCache = null; // { date, limaDate, capturedEpoch, fetchedAt, events }
var _evActiveFilter = "all"; // all | live | featured | sport:<name>
var _evUiClockTimer = null;
var _evNetTimer = null;
var _evLoading = false;

function getLimaDateKey(ms) {
  var dt = new Date((ms || Date.now()) - 5 * 3600000);
  var y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, da = dt.getUTCDate();
  return y + "-" + (m < 10 ? "0" + m : m) + "-" + (da < 10 ? "0" + da : da);
}
function formatLocalEventTime(startSec) {
  if (!startSec || startSec <= 0) return "--:--";
  try {
    var dObj = new Date(startSec * 1000);
    var hh = dObj.getHours(), mm = dObj.getMinutes();
    return (hh < 10 ? "0" + hh : hh) + ":" + (mm < 10 ? "0" + mm : mm);
  } catch (_) { return "--:--"; }
}
function evInitials(name) {
  var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "EV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}
function evColorHash(name) {
  var palette = ["#1d4ed8", "#0f766e", "#b91c1c", "#7c3aed", "#c2410c", "#0369a1", "#15803d", "#9f1239"];
  var s = String(name || ""), h = 0;
  for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return palette[Math.abs(h) % palette.length];
}
function stopLiveEventsTimers() {
  if (_evUiClockTimer) { clearInterval(_evUiClockTimer); _evUiClockTimer = null; }
  if (_evNetTimer) { clearTimeout(_evNetTimer); _evNetTimer = null; }
}
function scheduleNextLiveEventsNetRefresh() {
  if (_evNetTimer) { clearTimeout(_evNetTimer); _evNetTimer = null; }
  if ("home" !== ke.screen || !_e[ke.tab] || 7 !== _e[ke.tab].page) return;
  // Refresco moderado: 4 a 6 min con variación natural (240s..360s) para reducir tráfico de red
  var delayMs = (240 + Math.floor(Math.random() * 121)) * 1000;
  _evNetTimer = setTimeout(function () {
    _evNetTimer = null;
    if ("home" !== ke.screen || !_e[ke.tab] || 7 !== _e[ke.tab].page) return;
    fetchLiveEventsData(true, true);
    scheduleNextLiveEventsNetRefresh();
  }, delayMs);
}
function startLiveEventsTimers() {
  stopLiveEventsTimers();
  if ("home" !== ke.screen || !_e[ke.tab] || 7 !== _e[ke.tab].page) return;
  _evUiClockTimer = setInterval(function () {
    if ("home" !== ke.screen || !_e[ke.tab] || 7 !== _e[ke.tab].page) {
      stopLiveEventsTimers();
      return;
    }
    if (_evCache) {
      if (_evCache.limaDate !== getLimaDateKey(Date.now())) {
        _evCache = null;
        fetchLiveEventsData(true, false);
        return;
      }
      updateLiveEventsClockInPlace();
    }
  }, 60000);
  scheduleNextLiveEventsNetRefresh();
}
function renderLiveEventsShell(container) {
  _evContainer = container;
  o(container);
  var wrap = n("div", "ev-wrap");
  var head = n("div", "ev-header");
  var hl = n("div", "ev-head-left");
  var dot = n("span", "ev-live-dot");
  hl.appendChild(dot);
  hl.appendChild(n("h1", "ev-title", "EVENTOS EN VIVO"));
  var cnt = n("span", "ev-count", "Cargando…");
  cnt.id = "ev-total-count";
  hl.appendChild(cnt);
  head.appendChild(hl);
  var sub = n("div", "ev-sub", "Hora local · Actualización automática");
  sub.id = "ev-sync-info";
  head.appendChild(sub);
  wrap.appendChild(head);

  var filters = n("div", "ev-filters");
  filters.id = "ev-filters-bar";
  wrap.appendChild(filters);

  var body = n("div", "ev-body");
  body.id = "ev-body-content";
  wrap.appendChild(body);
  container.appendChild(wrap);
}
function classifyAndPruneEvents(cacheObj) {
  if (!cacheObj || !Array.isArray(cacheObj.events)) return { live: [], soon: [], later: [], sports: [], all: [] };
  var nowSec = Math.floor(Date.now() / 1000);
  var capEpoch = Number(cacheObj.capturedEpoch || nowSec);
  var elapsedSinceCapMin = Math.max(0, Math.floor((nowSec - capEpoch) / 60));
  var live = [], soon = [], later = [], all = [];
  var sportsMap = {};
  var sportsList = [];

  for (var i = 0; i < cacheObj.events.length; i++) {
    var ev = cacheObj.events[i];
    if (!ev || !ev.options || !ev.options.length) continue;
    var sSec = Number(ev.startSec || 0);
    var tJug = Number(ev.tJugado || 0);
    if (tJug > 0 && nowSec >= tJug) continue;
    if (!(tJug > 0) && sSec > 0) {
      var elSec = nowSec - sSec;
      if (ev.status !== "live" && elSec >= 150 * 60) continue;
      if (elSec >= 210 * 60) continue;
    }
    var diffToStart = sSec > 0 ? (sSec - nowSec) : 99999;
    var isLiveNow = (ev.status === "live") || (sSec > 0 && diffToStart <= 0 && (nowSec - sSec) < 150 * 60);
    var displayMin = null;
    if (isLiveNow) {
      if (ev.minute !== null && isFinite(ev.minute)) {
        displayMin = Math.max(0, Math.floor(ev.minute) + elapsedSinceCapMin);
      } else if (sSec > 0 && nowSec > sSec) {
        displayMin = Math.min(125, Math.max(1, Math.floor((nowSec - sSec) / 60)));
      }
    }
    var bucket = isLiveNow ? "live" : (diffToStart <= 1800 ? "soon" : "later");
    var cloned = Object.assign({}, ev, {
      _bucket: bucket,
      _isLiveNow: isLiveNow,
      _displayMin: displayMin,
      _minsToStart: Math.max(1, Math.ceil(diffToStart / 60))
    });
    all.push(cloned);
    if (cloned.sport && !sportsMap[cloned.sport]) {
      sportsMap[cloned.sport] = true;
      sportsList.push(cloned.sport);
    }
  }

  for (var j = 0; j < all.length; j++) {
    var item = all[j];
    if (_evActiveFilter === "live" && !item._isLiveNow) continue;
    if (_evActiveFilter === "featured" && !item.destacado) continue;
    if (_evActiveFilter.indexOf("sport:") === 0 && item.sport !== _evActiveFilter.slice(6)) continue;
    if (item._bucket === "live") live.push(item);
    else if (item._bucket === "soon") soon.push(item);
    else later.push(item);
  }

  live.sort(function (a, b) {
    if (a.destacado !== b.destacado) return a.destacado ? -1 : 1;
    if (a.hasPerelman !== b.hasPerelman) return a.hasPerelman ? -1 : 1;
    if (a.orden !== b.orden) return a.orden - b.orden;
    return (a.startSec || 0) - (b.startSec || 0);
  });
  soon.sort(function (a, b) {
    if ((a.startSec || 0) !== (b.startSec || 0)) return (a.startSec || 0) - (b.startSec || 0);
    if (a.destacado !== b.destacado) return a.destacado ? -1 : 1;
    return a.orden - b.orden;
  });
  later.sort(function (a, b) {
    if ((a.startSec || 0) !== (b.startSec || 0)) return (a.startSec || 0) - (b.startSec || 0);
    return a.orden - b.orden;
  });

  return { live: live, soon: soon, later: later, sports: sportsList, all: all };
}
function makeEventLogoEl(url, teamName, deferLoad) {
  var box = n("div", "ev-crest");
  var fb = n("span", "ev-crest-fb", evInitials(teamName));
  fb.style.background = evColorHash(teamName);
  box.appendChild(fb);
  if (url) {
    var img = document.createElement("img");
    img.decoding = "async";
    img.alt = "";
    img.onload = function () { fb.style.display = "none"; img.style.display = "block"; };
    img.onerror = function () { img.style.display = "none"; fb.style.display = "flex"; };
    if (deferLoad) {
      img._evSrc = url;
    } else {
      img._evLoaded = true;
      img.src = url;
    }
    box.appendChild(img);
    box._evImg = img;
  }
  return box;
}
function revealEventCardLogos(cards, centerIdx) {
  if (!cards || !cards.length) return;
  var from = Math.max(0, centerIdx - 4);
  var to = Math.min(cards.length - 1, centerIdx + 8);
  for (var i = from; i <= to; i++) {
    var cEl = cards[i];
    if (!cEl || !cEl._evImgs) continue;
    for (var j = 0; j < cEl._evImgs.length; j++) {
      var im = cEl._evImgs[j];
      if (im && im._evSrc && !im._evLoaded) {
        im._evLoaded = true;
        im.src = im._evSrc;
      }
    }
  }
}
function openLiveEventMatch(evObj, cardEl) {
  if (!evObj || !evObj.options || !evObj.options.length) return;
  stopLiveEventsTimers();
  ke.activeLiveEvent = evObj;
  ke.activeLiveEventOptIdx = 0;
  var opt0 = evObj.options[0];
  var evCh = {
    channelCode: opt0.channelCode,
    name: evObj.title,
    subtitle: opt0.label + (opt0.hint ? (" · " + opt0.hint) : ""),
    url: opt0.url,
    streamUrl: opt0.url,
    backupUrls: opt0.backupUrls || [],
    logo: evObj.homeLogo || evObj.awayLogo || "",
    isLiveEvent: true
  };
  var returnTab = ke.tab;
  hn("live", null, null, evCh);
  ke.playerReturn = { screen: "events", tab: returnTab, focus: cardEl || null, eventId: evObj.id };
}
function stepLiveEventOption(delta) {
  var evObj = ke.activeLiveEvent;
  if (!evObj || !evObj.options || evObj.options.length < 2) return;
  var len = evObj.options.length;
  var cur = typeof ke.activeLiveEventOptIdx === "number" ? ke.activeLiveEventOptIdx : 0;
  var nxt = (cur + (delta || 0) + len) % len;
  switchLiveEventOption(nxt);
}
function switchLiveEventOption(optIdx) {
  var evObj = ke.activeLiveEvent;
  if (!evObj || !evObj.options || !evObj.options[optIdx]) return;
  ke.activeLiveEventOptIdx = optIdx;
  var opt = evObj.options[optIdx];
  var evCh = {
    channelCode: opt.channelCode,
    name: evObj.title,
    subtitle: opt.label + (opt.hint ? (" · " + opt.hint) : ""),
    url: opt.url,
    streamUrl: opt.url,
    backupUrls: opt.backupUrls || [],
    logo: evObj.homeLogo || evObj.awayLogo || "",
    isLiveEvent: true
  };
  ke.activeLiveEventCh = evCh;
  window.__xeForceRetune = !0;
  bn();
  yn(evCh, !0);
  pi();
  var pillsAfter = de ? de.querySelectorAll("#player-event-opts .ev-opt-pill") : null;
  if (pillsAfter && pillsAfter[optIdx]) Fe(pillsAfter[optIdx]);
}
var _evLastStructSig = "";
var _evRenderedCards = [];
function buildEventStatusLabel(evObj) {
  if (evObj._isLiveNow) {
    var minPart = evObj._displayMin !== null ? (evObj._displayMin + "'") : "";
    var phPart = evObj.phase ? (" " + evObj.phase) : "";
    return { cls: "ev-status-pill is-live", text: "EN VIVO" + (minPart || phPart ? (" · " + (minPart + phPart).trim()) : "") };
  }
  if (evObj._bucket === "soon") {
    return { cls: "ev-status-pill is-soon", text: "En " + evObj._minsToStart + " min · " + formatLocalEventTime(evObj.startSec) };
  }
  return { cls: "ev-status-pill is-later", text: formatLocalEventTime(evObj.startSec) };
}
function updateLiveEventsClockInPlace() {
  if (!_evContainer || !_evCache || !_evRenderedCards.length) return;
  var grouped = classifyAndPruneEvents(_evCache);
  var sig = _evActiveFilter + "|" + grouped.live.length + "|" + grouped.soon.length + "|" + grouped.later.length;
  if (sig !== _evLastStructSig) {
    renderLiveEventsContent(true);
    return;
  }
  var byId = {};
  var merged = grouped.live.concat(grouped.soon).concat(grouped.later);
  for (var i = 0; i < merged.length; i++) byId[merged[i].id] = merged[i];
  for (var c = 0; c < _evRenderedCards.length; c++) {
    var card = _evRenderedCards[c];
    var evObj = card && card._evId ? byId[card._evId] : null;
    if (evObj && card._statusEl) {
      var st = buildEventStatusLabel(evObj);
      if (card._statusEl.textContent !== st.text) card._statusEl.textContent = st.text;
    }
  }
}
function loadStoredLiveEventsCache() {
  try {
    try { localStorage.removeItem("xuper_live_events_cache_v1"); } catch (_) {}
    var raw = localStorage.getItem("xuper_live_events_cache_v2");
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.events)) return null;
    if (parsed.limaDate !== getLimaDateKey(Date.now())) return null;
    if ((Date.now() - Number(parsed.fetchedAt || 0)) > 600000) return null;
    return parsed;
  } catch (_) { return null; }
}
function saveStoredLiveEventsCache(cacheObj) {
  try {
    if (cacheObj && Array.isArray(cacheObj.events)) {
      localStorage.setItem("xuper_live_events_cache_v2", JSON.stringify(cacheObj));
    }
  } catch (_) {}
}
function renderLiveEventsContent(preserveFocus) {
  if (!_evContainer) return;
  var filtersBar = _evContainer.querySelector("#ev-filters-bar");
  var body = _evContainer.querySelector("#ev-body-content");
  var cntEl = _evContainer.querySelector("#ev-total-count");
  var syncEl = _evContainer.querySelector("#ev-sync-info");
  if (!filtersBar || !body) return;

  var prevFocusId = "";
  var prevFocusIdx = -1;
  var prevFilterKey = "";
  if (preserveFocus && ke.focus && _evContainer.contains(ke.focus)) {
    if (ke.focus.classList.contains("ev-card")) {
      prevFocusId = ke.focus.getAttribute("data-ev-id") || "";
      for (var oc = 0; oc < _evRenderedCards.length; oc++) if (_evRenderedCards[oc] === ke.focus) { prevFocusIdx = oc; break; }
    } else if (ke.focus.classList.contains("ev-flt-pill")) {
      prevFilterKey = ke.focus.getAttribute("data-ev-flt") || "";
    }
  }

  var grouped = classifyAndPruneEvents(_evCache);
  _evLastStructSig = _evActiveFilter + "|" + grouped.live.length + "|" + grouped.soon.length + "|" + grouped.later.length;
  if (cntEl) {
    var visTotal = grouped.live.length + grouped.soon.length + grouped.later.length;
    cntEl.textContent = visTotal + (visTotal === 1 ? " evento" : " eventos") + (grouped.live.length ? (" · " + grouped.live.length + " en vivo") : "");
  }
  if (syncEl && _evCache && _evCache.fetchedAt) {
    var ft = new Date(_evCache.fetchedAt);
    var fh = ft.getHours(), fm = ft.getMinutes();
    syncEl.textContent = "Hora local · Actualizado " + (fh < 10 ? "0" + fh : fh) + ":" + (fm < 10 ? "0" + fm : fm);
  }

  o(filtersBar);
  var fltFrag = document.createDocumentFragment();
  var filterDefs = [
    { key: "all", label: "Todos" },
    { key: "live", label: "En Juego (" + grouped.all.filter(function (x) { return x._isLiveNow; }).length + ")" },
    { key: "featured", label: "Destacados" }
  ];
  for (var sp = 0; sp < grouped.sports.length; sp++) {
    filterDefs.push({ key: "sport:" + grouped.sports[sp], label: grouped.sports[sp] });
  }
  var fltEls = [];
  for (var fi = 0; fi < filterDefs.length; fi++) {
    (function (def, idx) {
      var pill = n("div", "ev-flt-pill focusable" + (_evActiveFilter === def.key ? " is-selected" : ""), def.label);
      pill.setAttribute("data-ev-flt", def.key);
      pill._activate = function () {
        _evActiveFilter = def.key;
        renderLiveEventsContent(true);
      };
      pill._onMove = function (dir) {
        if ("left" === dir) {
          if (idx === 0) { Ee[ke.tab] && Fe(Ee[ke.tab]); return !0; }
          Fe(fltEls[idx - 1]); return !0;
        }
        if ("right" === dir) {
          if (idx + 1 < fltEls.length) Fe(fltEls[idx + 1]);
          return !0;
        }
        if ("down" === dir) {
          if (_evRenderedCards.length) { Fe(_evRenderedCards[0]); return !0; }
          return !0;
        }
        if ("up" === dir) return !0;
        return !1;
      };
      fltFrag.appendChild(pill);
      fltEls.push(pill);
    })(filterDefs[fi], fi);
  }
  filtersBar.appendChild(fltFrag);

  o(body);
  var bodyFrag = document.createDocumentFragment();
  var sections = [
    { id: "live", title: "EN VIVO AHORA", items: grouped.live, badgeCls: "is-live" },
    { id: "soon", title: "PRÓXIMOS (≤ 30 MIN)", items: grouped.soon, badgeCls: "is-soon" },
    { id: "later", title: "AGENDA DE HOY", items: grouped.later, badgeCls: "is-later" }
  ];
  var allCards = [];
  var allRows = [];
  var hasAny = false;

  for (var si = 0; si < sections.length; si++) {
    var sec = sections[si];
    if (!sec.items.length) continue;
    hasAny = true;
    var secEl = n("div", "ev-section");
    var secHead = n("div", "ev-sec-head");
    secHead.appendChild(n("span", "ev-sec-dot " + sec.badgeCls));
    secHead.appendChild(n("span", "ev-sec-title", sec.title));
    secHead.appendChild(n("span", "ev-sec-num", String(sec.items.length)));
    secEl.appendChild(secHead);

    var grid = n("div", "ev-grid");
    var secRow = null;
    for (var ci = 0; ci < sec.items.length; ci++) {
      var globalCardIdx = allCards.length;
      var deferLogo = globalCardIdx >= 8;
      if (ci % 2 === 0) {
        secRow = [];
        allRows.push(secRow);
      }
      var rowIdx = allRows.length - 1;
      var colIdx = ci % 2;
      (function (evObj, rIdx, cIdx, gIdx) {
        var card = n("div", "ev-card focusable" + (evObj._isLiveNow ? " is-live" : "") + (evObj.destacado ? " is-featured" : ""));
        card.setAttribute("data-ev-id", evObj.id);
        card._evId = evObj.id;
        card._colInSec = cIdx;
        card._evImgs = [];

        var topRow = n("div", "ev-card-top");
        var metaTxt = [evObj.sport, evObj.league || evObj.country].filter(Boolean).join(" · ");
        topRow.appendChild(n("div", "ev-card-league", metaTxt || "Deportes"));
        var stInfo = buildEventStatusLabel(evObj);
        var stEl = n("div", stInfo.cls, stInfo.text);
        card._statusEl = stEl;
        topRow.appendChild(stEl);
        card.appendChild(topRow);

        var mid = n("div", "ev-card-match");
        if (evObj.home && evObj.away) {
          var t1 = n("div", "ev-team");
          var l1 = makeEventLogoEl(evObj.homeLogo, evObj.home, deferLogo);
          if (l1._evImg) card._evImgs.push(l1._evImg);
          t1.appendChild(l1);
          t1.appendChild(n("div", "ev-team-name", evObj.home));
          mid.appendChild(t1);

          var centerCol = n("div", "ev-vs-col");
          if (evObj._isLiveNow && (evObj.scoreHome !== "" || evObj.scoreAway !== "")) {
            centerCol.appendChild(n("div", "ev-score", (evObj.scoreHome || "0") + " - " + (evObj.scoreAway || "0")));
          } else {
            centerCol.appendChild(n("div", "ev-vs", "VS"));
          }
          mid.appendChild(centerCol);

          var t2 = n("div", "ev-team");
          var l2 = makeEventLogoEl(evObj.awayLogo, evObj.away, deferLogo);
          if (l2._evImg) card._evImgs.push(l2._evImg);
          t2.appendChild(l2);
          t2.appendChild(n("div", "ev-team-name", evObj.away));
          mid.appendChild(t2);
        } else {
          var single = n("div", "ev-single-title", evObj.title);
          mid.appendChild(single);
        }
        card.appendChild(mid);

        var foot = n("div", "ev-card-foot");
        var optCount = evObj.options.length;
        foot.appendChild(n("span", "ev-opt-badge", optCount + (optCount === 1 ? " opción" : " opciones")));
        if (evObj.destacado) foot.appendChild(n("span", "ev-star-badge", "★ Destacado"));
        else if (evObj.hasPerelman) foot.appendChild(n("span", "ev-hd-badge", "HD Directo"));
        card.appendChild(foot);

        card._onFocus = function () {
          revealEventCardLogos(allCards, gIdx);
        };
        card._activate = function () { openLiveEventMatch(evObj, card); };
        card._onMove = function (dir) {
          if ("left" === dir) {
            if (cIdx === 0) { Ee[ke.tab] && Fe(Ee[ke.tab]); return !0; }
            if (allRows[rIdx] && allRows[rIdx][0]) { Fe(allRows[rIdx][0]); return !0; }
            return !0;
          }
          if ("right" === dir) {
            if (cIdx === 0 && allRows[rIdx] && allRows[rIdx][1]) { Fe(allRows[rIdx][1]); return !0; }
            return !0;
          }
          if ("up" === dir) {
            if (rIdx > 0) {
              var upRow = allRows[rIdx - 1];
              var upTarget = upRow[cIdx] || upRow[0];
              if (upTarget) { Fe(upTarget); return !0; }
            }
            var selFlt = filtersBar.querySelector(".ev-flt-pill.is-selected") || fltEls[0];
            if (selFlt) { Fe(selFlt); return !0; }
            return !0;
          }
          if ("down" === dir) {
            if (rIdx + 1 < allRows.length) {
              var dnRow = allRows[rIdx + 1];
              var dnTarget = dnRow[cIdx] || dnRow[0];
              if (dnTarget) { Fe(dnTarget); return !0; }
            }
            return !0;
          }
          return !1;
        };
        grid.appendChild(card);
        allCards.push(card);
        secRow.push(card);
      })(sec.items[ci], rowIdx, colIdx, globalCardIdx);
    }
    secEl.appendChild(grid);
    bodyFrag.appendChild(secEl);
  }

  _evRenderedCards = allCards;
  if (!hasAny) {
    var empty = n("div", "ev-empty", _evLoading ? "Cargando cartelera de eventos en vivo…" : "No hay eventos disponibles con este filtro en este momento.");
    bodyFrag.appendChild(empty);
  }
  body.appendChild(bodyFrag);

  if (preserveFocus) {
    if (prevFocusId) {
      var sameCard = body.querySelector('.ev-card[data-ev-id="' + prevFocusId.replace(/"/g, "") + '"]');
      if (sameCard) { Fe(sameCard); return; }
      if (allCards.length) { Fe(allCards[Math.min(prevFocusIdx >= 0 ? prevFocusIdx : 0, allCards.length - 1)]); return; }
      if (fltEls.length) { Fe(fltEls[0]); return; }
    } else if (prevFilterKey) {
      var sameFlt = filtersBar.querySelector('.ev-flt-pill[data-ev-flt="' + prevFilterKey.replace(/"/g, "") + '"]');
      if (sameFlt) { Fe(sameFlt); return; }
    }
  }
}
function fetchLiveEventsData(forceNet, silent) {
  if (!_evContainer) return;
  _evLoading = true;
  if (!silent && !_evCache) renderLiveEventsContent(false);
  D("liveEvents", { force: !!forceNet }, function (err, res) {
    _evLoading = false;
    if (!err && res && res.returnValue && Array.isArray(res.events)) {
      _evCache = {
        date: res.date || "",
        limaDate: res.limaDate || getLimaDateKey(Date.now()),
        capturedEpoch: res.capturedEpoch || Math.floor(Date.now() / 1000),
        fetchedAt: res.fetchedAt || Date.now(),
        events: res.events
      };
      saveStoredLiveEventsCache(_evCache);
    }
    if ("home" === ke.screen && _e[ke.tab] && 7 === _e[ke.tab].page) {
      renderLiveEventsContent(true);
    }
  });
}
function onEnterLiveEventsTab(focusContent) {
  if (!_evContainer && Te[7]) renderLiveEventsShell(Te[7]);
  if (!_evCache) {
    var storedEv = loadStoredLiveEventsCache();
    if (storedEv) _evCache = storedEv;
  }
  var now = Date.now();
  var curLima = getLimaDateKey(now);
  var ageMs = _evCache ? (now - Number(_evCache.fetchedAt || 0)) : 9999999;
  var sameDay = !!(_evCache && _evCache.limaDate === curLima);

  if (_evCache && sameDay && ageMs < 240000) {
    renderLiveEventsContent(false);
  } else if (_evCache && sameDay && ageMs <= 600000) {
    renderLiveEventsContent(false);
    fetchLiveEventsData(false, true);
  } else {
    _evCache = null;
    renderLiveEventsContent(false);
    fetchLiveEventsData(false, false);
  }
  startLiveEventsTimers();
  if (focusContent && _evContainer) {
    var target = _evRenderedCards[0] || _evContainer.querySelector(".ev-flt-pill");
    if (target) Fe(target);
  }
}
function Je(e){!Ge[e]&&Te[e]&&Qe[e]&&(Ge[e]=!0,Qe[e](Te[e]))}function Ke(){Ie=!0,V=r("home-pages"),j=r("home-notify"),o(V),Te=[],Ge={};for(var e=0;e<Qe.length;e++){var t=n("div","home-page scrollable");0===e&&t.classList.add("is-current"),V.appendChild(t),Te.push(t)}Je(_e[ke.tab]&&_e[ke.tab].page>=0?_e[ke.tab].page:0),function(){
  var e = r("home-tabs");
  o(e), e.classList.add("is-expanded"), Ee = [];
  for (var t = 0; t < _e.length; t++) {
    var i = n("div", "tab-item focusable");
    i.appendChild(n("div", "tab-pill"));
    var a = n("div", "tab-icon");
    a.innerHTML = xe[_e[t].icon] || "";
    i.appendChild(a);
    var l = n("div", "tab-title", _e[t].label);
    i.appendChild(l);
    i._tab = t;
    i._activate = (function(idx) {
      return function() {
        Ze(idx, false);
        if (0 === idx) {
          var ch = Me.filter(function(x) { return x._channel === ke.channel; })[0] || Me[0] || X;
          if (ch) Fe(ch);
        } else if (_e[idx].page >= 0) {
          var pg = Te[_e[idx].page];
          var first = pg ? (pg._firstFocus || Be(pg)) : null;
          if (first) Fe(first);
        }
      };
    })(t);
    i._onMove = (function(idx) {
      return function(dir) {
        if ("up" === dir) {
          if (idx > 0 && Ee[idx - 1]) { Fe(Ee[idx - 1]); Ze(idx - 1, false); }
          else {
            var nBtn = document.querySelector("#home-notify .notify-item.filter") || document.querySelector("#home-notify .focusable");
            if (nBtn) Fe(nBtn);
          }
          return true;
        }
        if ("down" === dir) {
          if (idx < _e.length - 1 && Ee[idx + 1]) { Fe(Ee[idx + 1]); Ze(idx + 1, false); }
          return true;
        }
        if ("right" === dir) {
          Ze(idx, false);
          if (0 === idx) {
            var ch = Me.filter(function(x) { return x._channel === ke.channel; })[0] || Me[0] || X;
            if (ch) Fe(ch);
          } else if (_e[idx].page >= 0) {
            var pg = Te[_e[idx].page];
            var first = pg ? (pg._firstFocus || Be(pg)) : null;
            if (first) Fe(first);
          }
          return true;
        }
        if ("left" === dir) return true;
        return false;
      };
    })(t);
    e.appendChild(i);
    Ee.push(i);
  }
}(),function(){o(j);var notifyElements=[];for(var e=[{cls:"search",icon:"media/ui/home/icon_notify_search.png",small:!0},{cls:"filter",icon:"media/ui/search/icon_category_filter_n.png",small:!0},{cls:"rec",icon:"media/ui/home/icon_notify_records.png",small:!1},{cls:"personal",icon:"media/ui/home/icon_notify_personal.png",small:!0},{cls:"msg",icon:"media/ui/home/icon_notify_message.png",small:!1}],t=0;t<e.length;t++){var i=e[t],a=n("div","notify-item focusable "+i.cls+(i.small?" is-small":"")),r=n("div","n-normal");r.style.backgroundImage="url("+i.icon+")",a.appendChild(r),"filter"===i.cls?a._activate=function(){openFilterScreen()}:"rec"===i.cls?a._activate=function(){openHistoryManager()}:"personal"===i.cls?a._activate=function(){Jt()}:"search"===i.cls?a._activate=function(){zt()}:"msg"===i.cls?a._activate=function(){__dailyRotationOffset++;resetCatalogImgQueue();for(var pIdx=1;pIdx<Te.length;pIdx++){if(Te[pIdx]){o(Te[pIdx]);Ge[pIdx]=!1;}}if(_e[ke.tab]&&_e[ke.tab].page>0)Je(_e[ke.tab].page);cn("✨ Nuevas recomendaciones cargadas");setTimeout(function(){cn("");},2200);}:a._activate=function(){};notifyElements.push(a);j.appendChild(a)}for(var k=0;k<notifyElements.length;k++){(function(idx){notifyElements[idx]._onMove=function(dir){if("left"===dir){if(idx>0){Fe(notifyElements[idx-1]);return true;}if(Ee[ke.tab]){Fe(Ee[ke.tab]);return true;}return true;}if("right"===dir){if(idx<notifyElements.length-1){Fe(notifyElements[idx+1]);return true;}return true;}if("down"===dir){if(0===ke.tab){var ch=Me.filter(function(x){return x._channel===ke.channel;})[0]||Me[0]||X;if(ch){Fe(ch);return true;}}if(Ee[ke.tab])Fe(Ee[ke.tab]);else if(Ee[0])Fe(Ee[0]);return true;}if("up"===dir)return true;return false;};})(k)}var l=n("div","notify-divider");j.appendChild(l);var s=n("div","notify-wifi");s.innerHTML='<svg viewBox="0 0 30 22"><path d="M15 19.5a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z" fill="currentColor"/><path d="M8.4 12.2a9.6 9.6 0 0 1 13.2 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4.2 7.6a15.6 15.6 0 0 1 21.6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',j.appendChild(s);var d=n("div","notify-time");d.id="notify-time",j.appendChild(d),Ye(),setInterval(Ye,3e4)}()}function Ye(){var e=r("notify-time");if(e){var t=new Date,i=t.getHours(),a=i>=12?"PM":"AM";0===(i%=12)&&(i=12);var n=t.getMinutes();e.textContent=i+":"+d(n)+" "+a}}
var __imgCdnHosts = ["https://joqotx.p27i1en9.com", "https://cftpbe.39114gi1.com"];
function normalizeImgCdn(src) {
  if (!src) return "";
  var s = String(src);
  if (/^https?:\/\/[^\/]+\.xyz\/public\/images\//i.test(s)) {
    return s.replace(/^https?:\/\/[^\/]+/i, __imgCdnHosts[0]);
  }
  return s;
}
function tryImgCdnFallback(img, currentSrc) {
  if (!img || !currentSrc) return null;
  var s = String(currentSrc);
  if ((s.indexOf("catalog.xupereclectic.xyz") !== -1 || s.indexOf("xuper-catalog.pages.dev") !== -1) && window.__XE_ORIG_POSTER_MAP && window.__XE_ORIG_POSTER_MAP[s]) {
    if (!img._triedPagesOrig) {
      img._triedPagesOrig = true;
      return normalizeImgCdn(window.__XE_ORIG_POSTER_MAP[s]);
    }
  }
  if (s.indexOf("/public/images/") === -1) return null;
  if (!img._triedCdn) img._triedCdn = {};
  var hostMatch = s.match(/^(https?:\/\/[^\/]+)/i);
  if (hostMatch) img._triedCdn[hostMatch[1].toLowerCase()] = true;
  for (var i = 0; i < __imgCdnHosts.length; i++) {
    var h = __imgCdnHosts[i];
    if (!img._triedCdn[h.toLowerCase()]) {
      img._triedCdn[h.toLowerCase()] = true;
      return s.replace(/^https?:\/\/[^\/]+/i, h);
    }
  }
  return null;
}
var sectionLoaded = {}, __lastNavInputTs = 0, __imgQueueGen = 0, __imgHeroQueue = [], __imgPriorityQueue = [], __imgNormalQueue = [], __imgInFlight = [], __imgHeroActive = 0, __imgActiveCount = 0, __imgPumpTimer = null;
function resetCatalogImgQueue() {
  __imgQueueGen++;
  __imgHeroActive = 0;
  __imgActiveCount = 0;
  for (var h = 0; h < __imgHeroQueue.length; h++) {
    if (__imgHeroQueue[h] && !__imgHeroQueue[h]._loaded) __imgHeroQueue[h]._queued = false;
  }
  for (var i = 0; i < __imgPriorityQueue.length; i++) {
    if (__imgPriorityQueue[i] && !__imgPriorityQueue[i]._loaded) __imgPriorityQueue[i]._queued = false;
  }
  for (var j = 0; j < __imgNormalQueue.length; j++) {
    if (__imgNormalQueue[j] && !__imgNormalQueue[j]._loaded) __imgNormalQueue[j]._queued = false;
  }
  for (var f = 0; f < __imgInFlight.length; f++) {
    if (__imgInFlight[f] && !__imgInFlight[f]._loaded) __imgInFlight[f]._queued = false;
  }
  __imgHeroQueue = [];
  __imgPriorityQueue = [];
  __imgNormalQueue = [];
  __imgInFlight = [];
}
function __pumpCatalogImgQueue() {
  if (__imgPumpTimer) { clearTimeout(__imgPumpTimer); __imgPumpTimer = null; }
  if (!__imgHeroQueue.length && !__imgPriorityQueue.length && !__imgNormalQueue.length) return;
  var elapsed = Date.now() - __lastNavInputTs;
  if (elapsed < 100 && __imgHeroQueue.length === 0 && __imgPriorityQueue.length === 0) {
    __imgPumpTimer = setTimeout(__pumpCatalogImgQueue, 105 - elapsed);
    return;
  }
  var curGen = __imgQueueGen;
  while (__imgHeroActive < 3 && __imgHeroQueue.length > 0) {
    var hImg = __imgHeroQueue.shift();
    if (!hImg || hImg._loaded || !hImg._realSrc) continue;
    if (document.body && !document.body.contains(hImg)) { hImg._queued = false; continue; }
    hImg._doneFired = false;
    __imgHeroActive++;
    (function(targetHero, gen) {
      var hGuard = null;
      var doneH = function(fromTimer) {
        if (targetHero._doneFired) return;
        targetHero._doneFired = true;
        if (!fromTimer && targetHero.complete && targetHero.naturalWidth > 0) {
          targetHero._loaded = true;
          if (targetHero.classList) targetHero.classList.add("is-img-loaded");
          if (targetHero.src) xeRememberPreloadedUrl(targetHero.src);
        }
        else targetHero._queued = false;
        if (hGuard) { clearTimeout(hGuard); hGuard = null; }
        if (gen === __imgQueueGen) __imgHeroActive = Math.max(0, __imgHeroActive - 1);
        if (!__imgPumpTimer) __imgPumpTimer = setTimeout(__pumpCatalogImgQueue, 8);
      };
      hGuard = setTimeout(function() { doneH(true); }, 5000);
      targetHero.onload = function() { doneH(false); };
      targetHero.onerror = function() {
        var mirror = tryImgCdnFallback(targetHero, targetHero.src);
        if (mirror) { targetHero.src = mirror; return; }
        var fb = targetHero._fallbackSrc ? normalizeImgCdn(targetHero._fallbackSrc) : "";
        if (fb && targetHero.src !== fb && !targetHero._triedFallbackSrc) {
          targetHero._triedFallbackSrc = true;
          targetHero._triedCdn = {};
          targetHero.src = fb;
          return;
        }
        window.__xeHeroImgFailCnt = (window.__xeHeroImgFailCnt || 0) + 1;
        if (window.__xeHeroImgFailCnt === 3 && window.XuperRelay && typeof window.XuperRelay.reportError === "function") {
          try {
            var _fUrl = String(targetHero.src || targetHero._realSrc || "");
            var _fHost = (_fUrl.match(/^https?:\/\/([^\/]+)/i) || [])[1] || _fUrl.slice(0, 60);
            window.XuperRelay.reportError("img_fail", "hero_3x host=" + _fHost);
          } catch (_) {}
        }
        this.style.display = "none";
        doneH(false);
      };
      targetHero.src = normalizeImgCdn(targetHero._realSrc);
    })(hImg, curGen);
  }
  var maxConc = __imgPriorityQueue.length > 0 ? 6 : 4;
  while (__imgActiveCount < maxConc && (__imgPriorityQueue.length > 0 || __imgNormalQueue.length > 0)) {
    if (__imgPriorityQueue.length === 0 && (Date.now() - __lastNavInputTs) < 100) {
      if (!__imgPumpTimer) __imgPumpTimer = setTimeout(__pumpCatalogImgQueue, 105 - (Date.now() - __lastNavInputTs));
      break;
    }
    var img = __imgPriorityQueue.length > 0 ? __imgPriorityQueue.shift() : __imgNormalQueue.shift();
    if (!img || img._loaded || img._failed || !img._realSrc) continue;
    if (img.complete && img.naturalWidth > 0) {
      img._loaded = true;
      img._queued = false;
      if (img.classList) img.classList.add("is-img-loaded");
      continue;
    }
    if (document.body && !document.body.contains(img)) { img._queued = false; continue; }
    img._doneFired = false;
    img.style.display = "";
    __imgActiveCount++;
    __imgInFlight.push(img);
    (function(targetImg, gen) {
      var imgGuard = null;
      var done = function(fromTimer) {
        if (targetImg._doneFired) return;
        targetImg._doneFired = true;
        var idxF = __imgInFlight.indexOf(targetImg);
        if (idxF !== -1) __imgInFlight.splice(idxF, 1);
        if (!fromTimer && targetImg.complete && targetImg.naturalWidth > 0) {
          targetImg._loaded = true;
          if (targetImg.classList) targetImg.classList.add("is-img-loaded");
          if (targetImg.src) xeRememberPreloadedUrl(targetImg.src);
        }
        else targetImg._queued = false;
        if (imgGuard) { clearTimeout(imgGuard); imgGuard = null; }
        if (gen === __imgQueueGen) __imgActiveCount = Math.max(0, __imgActiveCount - 1);
        if (!__imgPumpTimer) __imgPumpTimer = setTimeout(__pumpCatalogImgQueue, 8);
      };
      imgGuard = setTimeout(function() { done(true); }, 8000);
      targetImg.onload = function() { done(false); };
      targetImg.onerror = function() {
        var mirror = tryImgCdnFallback(targetImg, targetImg.src);
        if (mirror) { targetImg.src = mirror; return; }
        targetImg._failed = true;
        this.style.display = "none";
        done(false);
      };
      targetImg.src = normalizeImgCdn(targetImg._realSrc);
    })(img, curGen);
  }
}
function enqueueCatalogImg(img, src, isPriority, isHero) {
  if (!img || !src || img._loaded || img._failed) return;
  if (img.complete && img.naturalWidth > 0) {
    img._loaded = true;
    if (img.classList) img.classList.add("is-img-loaded");
    return;
  }
  var norm = normalizeImgCdn(src);
  if (window.__XE_LQIP_MAP && window.__XE_LQIP_MAP[norm] && img.parentNode && !img.parentNode._xeLqipApplied) {
    img.parentNode._xeLqipApplied = true;
    img.parentNode.style.backgroundImage = 'url("' + window.__XE_LQIP_MAP[norm] + '")';
    img.parentNode.style.backgroundSize = "cover";
    img.parentNode.style.backgroundPosition = "center";
  }
  img._realSrc = norm;
  try { img.decoding = "async"; } catch (_) {}
  if (img.classList && !img.classList.contains("xe-fade-img")) {
    img.classList.add("xe-fade-img");
  }
  if (__xePreloadedUrls[norm]) {
    img._loaded = true;
    img._queued = false;
    img.onload = function() {
      if (this.classList) this.classList.add("is-img-loaded");
    };
    img.src = norm;
    if (img.complete && img.naturalWidth > 0 && img.classList) {
      img.classList.add("is-img-loaded");
    }
    return;
  }
  if (img._queued) return;
  img._queued = true;
  if (isHero) __imgHeroQueue.push(img);
  else if (isPriority) __imgPriorityQueue.push(img);
  else __imgNormalQueue.push(img);
  if (!__imgPumpTimer) __imgPumpTimer = setTimeout(__pumpCatalogImgQueue, 0);
}
function revealRowWindow(rowCards, rIdx, cIdx) {
  if (!rowCards || !rowCards[rIdx]) return;
  var queueRowSpan = function(row, centerCol, isPriority) {
    if (!row || !row.length) return;
    var scr = (row[0] && row[0]._trackEl) ? (row[0]._trackEl.scrollLeft || 0) : 0;
    var visStart = Math.max(0, Math.floor((scr - 24) / 256) - 1);
    var visEnd = visStart + 9;
    var cStart = Math.max(0, (centerCol || 0) - 2);
    var cEnd = (centerCol || 0) + 7;
    var fromC = Math.max(0, Math.min(visStart, cStart));
    var toC = Math.min(row.length - 1, Math.max(visEnd, cEnd));
    for (var c = fromC; c <= toC; c++) {
      var card = row[c];
      if (card && card._imgEl && card._imgEl._realSrc && !card._imgEl._loaded && !card._imgEl._failed) {
        if (card._imgEl.complete && card._imgEl.naturalWidth > 0) {
          card._imgEl._loaded = true;
        } else {
          enqueueCatalogImg(card._imgEl, card._imgEl._realSrc, isPriority);
        }
      }
    }
  };
  queueRowSpan(rowCards[rIdx], cIdx, true);
  if (rIdx > 0 && rowCards[rIdx - 1]) {
    queueRowSpan(rowCards[rIdx - 1], cIdx, true);
  }
  if (rowCards[rIdx + 1]) {
    queueRowSpan(rowCards[rIdx + 1], cIdx, true);
  }
  if (rowCards[rIdx + 2]) {
    queueRowSpan(rowCards[rIdx + 2], 0, false);
  }
}
function Ze(e, t) {
  var i = _e[e];
  if (i.page < 0) Jt();
  else {
    var a = _e[ke.tab] ? _e[ke.tab].page : i.page;
    ke.tab = e;
    for (var n = 0; n < Ee.length; n++) Ee[n].classList.toggle("is-selected", n === e);
    var preloader = r("section-preloader");
    if (preloader) preloader.classList.remove("is-visible");
    for (var r_idx = 0; r_idx < Te.length; r_idx++) {
      Te[r_idx].classList.remove("is-entering", "from-left", "from-right");
      Te[r_idx].classList.toggle("is-current", r_idx === i.page);
    }
    if (i.page !== a && i.page > 0) {
      resetCatalogImgQueue();
    }
    i.page >= 0 && Je(i.page);
    if (i.page > 0 && Te[i.page]) {
      var pgEl = Te[i.page];
      if (pgEl._bentoBigCards) {
        for (var bi = 0; bi < pgEl._bentoBigCards.length; bi++) {
          var bImg = pgEl._bentoBigCards[bi]._imgEl;
          if (bImg && bImg._realSrc && !bImg._loaded) enqueueCatalogImg(bImg, bImg._realSrc, true, true);
        }
      }
      if (pgEl._bentoSmallCards) {
        for (var si = 0; si < pgEl._bentoSmallCards.length; si++) {
          var sImg = pgEl._bentoSmallCards[si]._imgEl;
          if (sImg && sImg._realSrc && !sImg._loaded) enqueueCatalogImg(sImg, sImg._realSrc, true);
        }
      }
      if (pgEl._rowCards) {
        revealRowWindow(pgEl._rowCards, 0, 0);
      }
      try {
        if ((i.page === 4 || i.page === 5 || i.page === 6) && window.XuperRelay && typeof window.XuperRelay.reportError === "function") {
          var _imgs = [];
          if (pgEl._bentoBigCards) for (var dbi = 0; dbi < pgEl._bentoBigCards.length; dbi++) if (pgEl._bentoBigCards[dbi]._imgEl) _imgs.push(pgEl._bentoBigCards[dbi]._imgEl);
          if (pgEl._bentoSmallCards) for (var dsi = 0; dsi < pgEl._bentoSmallCards.length; dsi++) if (pgEl._bentoSmallCards[dsi]._imgEl) _imgs.push(pgEl._bentoSmallCards[dsi]._imgEl);
          var _cf = 0, _other = 0, _loaded = 0, _sampleHost = "";
          for (var di = 0; di < _imgs.length; di++) {
            var _u = String(_imgs[di]._realSrc || _imgs[di].src || "");
            if (_imgs[di]._loaded) _loaded++;
            if (_u.indexOf("catalog.xupereclectic.xyz") !== -1) _cf++;
            else if (_u) { _other++; if (!_sampleHost) _sampleHost = (_u.match(/^https?:\/\/([^\/]+)/i) || [])[1] || _u.slice(0, 35); }
          }
          window.XuperRelay.reportError("cat_diag", "TAB=" + i.label + " src=" + g.source + " u=" + u.length + " cf=" + _cf + " oth=" + _other + " ld=" + _loaded + (_sampleHost ? (" h=" + _sampleHost) : "") + " q=" + __imgPriorityQueue.length + "/" + __imgActiveCount);
        }
      } catch (_) {}
    }
    0 === i.page ? mt(z[ke.channel]) : ht();
    if (7 === i.page) {
      onEnterLiveEventsTab(!!t);
    } else {
      stopLiveEventsTimers();
    }
    if (8 === i.page) {
      onEnterCineVipTab(!!t);
    }
    if (9 === i.page) {
      onEnterCineVip2Tab(!!t);
    }
    sectionLoaded[i.page] = true;
    if (t) {
      if (0 === i.page) {
        var l = Me.filter(function(e) { return e._channel === ke.channel; })[0];
        l ? Fe(l) : Me.length ? Fe(Me[0]) : X && Fe(X);
      } else {
        var pg = Te[i.page];
        var s = pg ? (pg._firstFocus || Be(pg)) : null;
        if (s) Fe(s);
      }
    }
  }
}function et(e,t,i,a,r,o){o=o||{};var s=n("div","poster focusable"+(o.gold?" gold":"")+(o.type3?" type3":""));l(s,t,i,a,r);if(e&&e.poster){var d=n("img","p-img");d._realSrc=e.poster;if(o.deferImg){s._imgEl=d;}else{s._imgEl=d;enqueueCatalogImg(d,e.poster,!!o.priorityImg);}s.appendChild(d);}if(!o.noTitle){s.appendChild(n("div","p-shade"));s.appendChild(n("div","p-title",e?e.title||e.name||"":""));}s._item=e;s._activate=function(){At(e)};return s;}var tt=[{id:"es_tdt",name:"España - Canales Nacionales y TDT",url:"https://iptv-org.github.io/iptv/countries/es.m3u",desc:"320+ canales: La 1, La 2, Antena 3, Telecinco, laSexta, autonómicas"},{id:"latam_spa",name:"Latinoamérica y Deportes (Hispano)",url:"https://iptv-org.github.io/iptv/languages/spa.m3u",desc:"Canales en español de Latinoamérica y España"},{id:"co_tv",name:"Colombia TV",url:"https://iptv-org.github.io/iptv/countries/co.m3u",desc:"Canales abiertos y regionales de Colombia"},{id:"mx_tv",name:"México TV",url:"https://iptv-org.github.io/iptv/countries/mx.m3u",desc:"Canales nacionales y regionales de México"},{id:"ar_tv",name:"Argentina TV",url:"https://iptv-org.github.io/iptv/countries/ar.m3u",desc:"Televisión abierta, noticias y señales de Argentina"},{id:"pe_tv",name:"Perú TV",url:"https://iptv-org.github.io/iptv/countries/pe.m3u",desc:"Canales nacionales y regionales de Perú"},{id:"cl_tv",name:"Chile TV",url:"https://iptv-org.github.io/iptv/countries/cl.m3u",desc:"Televisión nacional y cultural de Chile"},{id:"ec_tv",name:"Ecuador TV",url:"https://iptv-org.github.io/iptv/countries/ec.m3u",desc:"Señales abiertas y canales locales de Ecuador"},{id:"bo_tv",name:"Bolivia TV",url:"https://iptv-org.github.io/iptv/countries/bo.m3u",desc:"Televisión boliviana abierta y departamental"},{id:"sports_iptv",name:"Deportes Internacionales",url:"https://iptv-org.github.io/iptv/categories/sports.m3u",desc:"Transmisiones deportivas y canales de competiciones"},{id:"movies_iptv",name:"Cine y Series 24/7",url:"https://iptv-org.github.io/iptv/categories/movies.m3u",desc:"Cine clásico, cine de acción y canales continuos de series"}];function it(){try{var e=localStorage.getItem("xuper_m3u_addons");if(e){var t=JSON.parse(e);if(Array.isArray(t)&&t.length)return t}}catch(e){}var i=[tt[0]];try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(i))}catch(e){}return i}function at(e){try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(e||[]))}catch(e){}}var nt=[],rt=null,ot=!1,lt=!1,st=!1,dt=null,ct=null,pt=0,ut=null,ft="",vt=!1;function syncPreviewChrome(){var chObj=z[ke.channel]||{};var nmEl=r("live-preview-chrome-name");if(nmEl)nmEl.textContent=chObj.name||"";var sp=r("screen-player");if(sp)sp.classList.toggle("is-preview-focused",!!(X&&ke.focus===X));}function ht(keepStream){if($)$.classList.remove("is-preview-playing","is-preview-loading");if(ct)ct.textContent="";document.body&&document.body.classList.remove("xe-live-preview-active");var sp=r("screen-player");if(sp){sp.classList.remove("is-live-preview");sp.classList.remove("is-preview-focused");}if(!keepStream&&"player"!==ke.screen&&"detail"!==ke.screen){if(sp){sp.classList.remove("is-mini");sp.classList.remove("is-active");}dn();}}
function mt(e){if(!e||!(e.channelCode||e.streamUrl||e.url))return ht(!1);if(window.__splashScreenVisible)return;if(window.XuperTgAuth&&window.XuperTgAuth.isActive&&window.XuperTgAuth.isActive())return;if("home"!==ke.screen||0!==ke.tab)return;se||Xa();ke.playerMode="live";var sp=r("screen-player");if(sp){sp.classList.add("is-mini");sp.classList.add("is-live-preview");sp.classList.add("is-active");}document.body&&document.body.classList.add("xe-live-preview-active");if($)$.classList.add("is-preview-playing");syncPreviewChrome();syncVodStageLayout(!0);yn(e,!1);}
function saveLastLiveChannel(ch){try{if(!ch||ch.isLiveEvent||ke.activeLiveEvent||"adult"===ch.audience||window.__xeVipPlaying||(ke.playerReturn&&("vip"===ke.playerReturn.screen||"events"===ke.playerReturn.screen))||String(ch.channelCode||"").indexOf("epicm-ev-")===0||!(ch.channelCode||ch.streamUrl||ch.url||(ch.liveAddressList&&ch.liveAddressList.length)))return;var rec={channelCode:ch.channelCode||"",id:ch.id||"",name:ch.name||"",logo:ch.logo||"",url:ch.url||ch.streamUrl||"",streamUrl:ch.streamUrl||ch.url||"",backupUrls:Array.isArray(ch.backupUrls)?ch.backupUrls.slice(0,4):[],liveAddressList:Array.isArray(ch.liveAddressList)?ch.liveAddressList.slice(0,4):[],index:ch.index||0};localStorage.setItem("xuper_last_live_channel",JSON.stringify(rec));}catch(e){}}
function getSavedLastLiveChannel(){try{var raw=localStorage.getItem("xuper_last_live_channel");if(!raw)return null;var saved=JSON.parse(raw);return(saved&&typeof saved==="object")?saved:null;}catch(e){return null;}}
function findLastLiveChannelIdx(){try{var saved=getSavedLastLiveChannel();if(!saved)return -1;for(var i=0;i<z.length;i++){if(saved.channelCode&&z[i].channelCode&&String(z[i].channelCode)===String(saved.channelCode))return i;}for(var k=0;k<z.length;k++){if(saved.id&&z[k].id&&String(z[k].id)===String(saved.id))return k;}for(var j=0;j<z.length;j++){if(saved.name&&z[j].name&&String(z[j].name)===String(saved.name))return j;}}catch(e){}return -1;}
function restoreSavedLiveChannel(){var savedIdx=findLastLiveChannelIdx();if(savedIdx>=0){ke.channel=savedIdx;window.__xeLastChRestored=!0;return savedIdx;}var saved=getSavedLastLiveChannel();if(saved&&(saved.channelCode||saved.streamUrl||saved.url||(saved.liveAddressList&&saved.liveAddressList.length))){var clone=Object.assign({},saved,{fav:isChannelFavorite(saved)});z.unshift(clone);for(var o=0;o<z.length;o++)z[o].index=o+1;ke.channel=0;window.__xeLastChRestored=!0;return 0;}return -1;}
var playerToastTimer=null;
function showPlayerToast(msg){
  var toast=document.querySelector(".player-toast");
  if(!toast){
    toast=document.createElement("div");
    toast.className="player-toast";
    document.body.appendChild(toast);
  }
  toast.textContent=msg;
  toast.classList.add("is-active");
  if(playerToastTimer)clearTimeout(playerToastTimer);
  playerToastTimer=setTimeout(function(){
    toast.classList.remove("is-active");
    playerToastTimer=null;
  },2200);
}

var __favCache=null,__favLookupCache=null,__favVersion=0;
function rebuildFavLookup(arr){
  var codes={},ids={},names={};
  for(var i=0;i<arr.length;i++){
    var f=arr[i];
    if(!f)continue;
    if(f.channelCode)codes[String(f.channelCode)]=true;
    if(f.id)ids[String(f.id)]=true;
    if(f.name)names[String(f.name)]=true;
  }
  __favLookupCache={codes:codes,ids:ids,names:names};
}

function getStoredFavorites(){
  if(__favCache!==null)return __favCache;
  try{
    var raw=localStorage.getItem("xuper_favorite_channels");
    if(raw){
      var arr=JSON.parse(raw);
      if(Array.isArray(arr)){
        __favCache=arr;
        rebuildFavLookup(arr);
        return __favCache;
      }
    }
  }catch(e){}
  __favCache=[];
  rebuildFavLookup(__favCache);
  return __favCache;
}

function saveStoredFavorites(favs){
  var list=Array.isArray(favs)?favs:[];
  __favCache=list;
  rebuildFavLookup(list);
  __favVersion++;
  if(typeof invalidateLiveSearchIndex==="function")invalidateLiveSearchIndex();
  try{
    localStorage.setItem("xuper_favorite_channels",JSON.stringify(list));
  }catch(e){}
}

function isChannelFavorite(ch){
  if(!ch)return false;
  if(!__favLookupCache)getStoredFavorites();
  if(ch.channelCode&&__favLookupCache.codes[String(ch.channelCode)])return true;
  if(ch.id&&__favLookupCache.ids[String(ch.id)])return true;
  if(ch.name&&__favLookupCache.names[String(ch.name)])return true;
  return false;
}

function toggleChannelFavorite(ch){
  if(!ch)return false;
  var favs=getStoredFavorites();
  var foundIdx=-1;
  for(var i=0;i<favs.length;i++){
    var f=favs[i];
    if((f.channelCode&&ch.channelCode&&f.channelCode===ch.channelCode)||(f.id&&ch.id&&f.id===ch.id)||(f.name&&ch.name&&f.name===ch.name)){
      foundIdx=i;
      break;
    }
  }
  var added=false;
  if(foundIdx>=0){
    favs.splice(foundIdx,1);
    ch.fav=false;
    added=false;
  }else{
    favs.push({
      channelCode:ch.channelCode||"",
      id:ch.id||"",
      name:ch.name||"",
      logo:ch.logo||"",
      url:ch.url||ch.streamUrl||"",
      streamUrl:ch.streamUrl||ch.url||"",
      backupUrls:ch.backupUrls||[],
      liveAddressList:ch.liveAddressList||[],
      index:ch.index||0,
      fav:true
    });
    ch.fav=true;
    added=true;
  }
  saveStoredFavorites(favs);
  return added;
}

function isAdultChannel(ch){
  if(!ch)return false;
  if(ch.columnId===76208||ch.categoryId===76208||ch.colId===76208)return true;
  var s=((ch.name||"")+" "+(ch.title||"")+" "+(ch.categoryName||"")).toLowerCase();
  if(s.indexOf("adult swim")!==-1)return false;
  return /\b(18\+|xxx|\+18|adulto|adultos|playboy|venus|s-extreme|sextreme|hustler|penthouse|brazzers|redlight|red light|dorcel|private|man-x|manx|hot|erotic|erotico|erotica|babes|vivid)\b/i.test(s);
}

function channelSortGroup(str){
  var s=String(str||"").trim();
  if(!s)return 2;
  return /^[a-z\u00e0-\u00fc]/i.test(s)?1:0;
}
function buildFastChannelSortKey(name){
  var s=String(name||"").trim();
  if(!s)return "2|";
  var g=/^[a-z\u00e0-\u00fc]/i.test(s)?"1|":"0|";
  var norm=c(s).replace(/\d+/g,function(m){
    return m.length<6?("000000"+m).slice(-6):m;
  });
  return g+norm;
}
function sortChannelsAlphaNumFirst(arr){
  if(!Array.isArray(arr)||arr.length<2)return arr;
  var wrapped=new Array(arr.length);
  for(var i=0;i<arr.length;i++){
    var item=arr[i];
    wrapped[i]={item:item,key:buildFastChannelSortKey(item&&item.name)};
  }
  wrapped.sort(function(a,b){
    return a.key<b.key?-1:(a.key>b.key?1:0);
  });
  for(var j=0;j<wrapped.length;j++)arr[j]=wrapped[j].item;
  return arr;
}

function loadFavoritesCategory(cb){
  var favs=getStoredFavorites();
  z.splice(0,z.length);
  for(var i=0;i<favs.length;i++){
    var item=favs[i];
    item.fav=true;
    z.push(item);
  }
  sortChannelsAlphaNumFirst(z);
  for(var fi=0;fi<z.length;fi++)z[fi].index=fi+1;
  lt=!0;
  Ct(!1);
  if(ke.channelsOpen)Ja();
  if(ke.channel>=z.length)ke.channel=0;
  if(z[ke.channel]&&W)W.textContent=z[ke.channel].name;
  if("player"===ke.screen&&"live"===ke.playerMode&&!ke.activeLiveEvent&&!ke.vipLiveChannel){
    bn();
    if(!ke.channelsOpen&&z[ke.channel])yn(z[ke.channel],!0);
  }else if(z[ke.channel]&&!ke.activeLiveEvent&&!ke.vipLiveChannel){
    mt(z[ke.channel]);
  }
  cb&&cb();
}

var catLiveReqId=0;
window.__categoryChannelsCache=window.__categoryChannelsCache||{};
function gt(e,t){
  if(!e)return;
  rt=e;
  if(e.id==="favorites"||e.isFavorite){
    loadFavoritesCategory(function(){t&&t();});
  }else if(e.isAddon){
    yt(function(){t&&t();});
  }else{
    var cacheKey=e.id||e.code||e.name;
    if(window.__categoryChannelsCache[cacheKey]){
      var cachedChannels=window.__categoryChannelsCache[cacheKey];
      z.splice(0,z.length);
      for(var n=0;n<cachedChannels.length;n++){
        var ch=cachedChannels[n];
        ch.fav=isChannelFavorite(ch);
        z.push(ch);
      }
      var isEspnCat=!!(e&&(e.isEspn||/^espn$/i.test(String(e.id||e.name||""))));
      if(!isEspnCat)sortChannelsAlphaNumFirst(z);
      for(var o=0;o<z.length;o++)z[o].index=o+1;
      lt=!0,Ct(!1);
      ke.channelsOpen&&Ja();
      return void(t&&t());
    }
    bt(e,function(){t&&t();});
  }
}
function yt(e){var t=it();if(!t||!t.length)return z.splice(0,z.length),Ct(!1),Ja(),void(e&&e());cn("Cargando canales de Addon…");for(var i=[],a=t.length,n=0;n<t.length;n++)(function(t){D("fetchM3u",{url:t.url},function(t,n){if(n&&n.channels&&n.channels.length)for(var r=0;r<n.channels.length;r++)i.push(n.channels[r]);if(--a<=0){cn(""),z.splice(0,z.length);for(var o=0;o<i.length;o++)z.push(i[o]);sortChannelsAlphaNumFirst(z);for(var oi=0;oi<z.length;oi++)z[oi].index=oi+1;ke.channel=0,Ct(!1),Ja(),z[0]&&W&&(W.textContent=z[0].name),"player"===ke.screen&&"live"===ke.playerMode&&!ke.activeLiveEvent&&!ke.vipLiveChannel&&(bn(),yn(z[0],!0)),e&&e()}})})(t[n])}
function bt(e,t,retryCount){
  var thisReq=++catLiveReqId;
  st=!0;
  var tries=Number(retryCount||0);
  var reqParams=(e&&"object"==typeof e)?{columnId:e.id,m3uUrl:e.m3uUrl||"",m3uUrls:e.m3uUrls||null,countryFolder:e.countryFolder||"",isEpicSports:!!e.isEpicSports,isEpicEvents:!!e.isEpicEvents,isEpic247:!!e.isEpic247,isEspn:!!e.isEspn,isPortalCanales:!!e.isPortalCanales}:(e?{columnId:e}:{});
  var cacheKey=(e&&"object"==typeof e)?(e.id||76182):(e||76182);
  D("liveChannels",reqParams,function(i,a){
    if(thisReq!==catLiveReqId)return;
    st=!1;
    var isFb=!!(a&&a.isFallback);
    if(a&&a.channels&&a.channels.length){
      if(!isFb){
        if(!reqParams.columnId||reqParams.columnId===76182||String(reqParams.columnId)==="76182"){
          window.__masterChannelPool=a.channels.slice();
        }
        window.__categoryChannelsCache[cacheKey]=a.channels.slice();
      }
      if(!isFb||!z.length){
        z.splice(0,z.length);
        for(var n=0;n<a.channels.length;n++){
          var ch=a.channels[n];
          if(!isAdultChannel(ch)){
            ch.fav=isChannelFavorite(ch);
            z.push(ch);
          }
        }
        var isEspnReq=!!(reqParams.isEspn||/^espn$/i.test(String(reqParams.columnId||"")));
        if(!isEspnReq)sortChannelsAlphaNumFirst(z);
        for(var o=0;o<z.length;o++)z[o].index=o+1;
        lt=!0;if(!window.__xeLastChRestored){restoreSavedLiveChannel();}else if(!window.__xeUserPickedChannel){var matchedSavedIdx=findLastLiveChannelIdx();if(matchedSavedIdx>=0&&!isFb){ke.channel=matchedSavedIdx;}}ke.channel>=z.length&&(ke.channel=0),Ct(!1),ke.channelsOpen&&Ja(),z[ke.channel]&&W&&(W.textContent=z[ke.channel].name),syncPreviewChrome(),"home"===ke.screen&&0===ke.tab&&(!ke.focus||s(ke.focus,".live-list"))&&(function(){var rc=Me.filter(function(x){return x._channel===ke.channel;})[0];rc&&Fe(rc);})(),"player"===ke.screen&&"live"===ke.playerMode?bn():mt(z[ke.channel]);
      }
      if(isFb&&tries<5){setTimeout(function(){if(thisReq===catLiveReqId&&!window.__categoryChannelsCache[cacheKey])bt(e,null,tries+1);},2500);}
    }else{
      if(ke.channelsOpen){z.splice(0,z.length);Ja();}
      else if(!lt&&tries<5){setTimeout(function(){bt(e,null,tries+1)},2500);}
    }ot||setTimeout(function(e){ot&&nt.length?e&&e(null,nt):D("liveCategories",{},function(t,i){var a=[];if(i&&i.categories&&i.categories.length){for(var n=0;n<i.categories.length;n++){var r=i.categories[n],o=r.name;if(r.id===76208||/18\+|adult/i.test(o))continue;"ChannelList"!==o&&76182!==r.id||(o="Todos"),a.push({id:r.id,name:o,code:r.code,isAddon:!!r.isM3u,isEpicSports:!!r.isEpicSports,isEpicEvents:!!r.isEpicEvents,isEpic247:!!r.isEpic247,isEspn:!!r.isEspn,isPortalCanales:!!r.isPortalCanales,isFavorite:!!r.isFavorite,m3uUrl:r.m3uUrl||"",countryFolder:r.countryFolder||""})}}else a=[{id:76182,name:"Todos"},{id:"favorites",name:"⭐ Favoritos",isFavorite:!0},{id:"epic_events",name:"Deportes En Vivo",isEpicEvents:!0},{id:"espn",name:"ESPN",isEspn:!0},{id:76206,name:"Deportes"},{id:76188,name:"Colombia",countryFolder:"Colombia",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/co.m3u"},{id:76191,name:"España",countryFolder:"España",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/es.m3u"},{id:76197,name:"México",countryFolder:"México",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/mx.m3u"},{id:76190,name:"Ecuador",countryFolder:"Ecuador",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ec.m3u"},{id:76207,name:"Chile",countryFolder:"Chile",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/cl.m3u"},{id:76187,name:"Perú",countryFolder:"Perú",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/pe.m3u"},{id:"m3u_ar",name:"Argentina",countryFolder:"Argentina",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ar.m3u",isAddon:!1},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"},{id:"addons",name:"➕ Addons M3U",isAddon:!0}];var todosIdx=-1;for(var ti=0;ti<a.length;ti++){if(a[ti].id===76182||a[ti].name==="Todos"){todosIdx=ti;break;}}var hasFav=!1;for(var fi=0;fi<a.length;fi++){if(a[fi].id==="favorites"||a[fi].isFavorite){hasFav=!0;break;}}if(!hasFav){var favCat={id:"favorites",name:"⭐ Favoritos",isFavorite:!0,isAddon:!1};if(todosIdx>=0){a.splice(todosIdx+1,0,favCat);}else{a.unshift(favCat);}}nt=a,ot=!0,rt||(rt=nt[0]),Qa(),e&&e(null,nt)})},100),t&&t(i,a)})}var __ctLogoTimer=null;function loadChannelLogoWithFallback(im,onFinalFail){if(!im||!im._src||im._loaded)return;im._loaded=!0;var normUrl=(typeof normalizeImgCdn==="function")?normalizeImgCdn(im._src):im._src;im.onerror=function(){var mirror=(typeof tryImgCdnFallback==="function")?tryImgCdnFallback(im,im.src):null;if(mirror){im.src=mirror;return;}if(!im._retriedOnce){im._retriedOnce=!0;setTimeout(function(){if(document.body&&document.body.contains(im)){im.src=normUrl+(normUrl.indexOf("?")===-1?"?_r=1":"&_r=1");}},1200);return;}this.onerror=null;this.style.display="none";if(onFinalFail)onFinalFail(this);};im.src=normUrl;}function flushHomeTvLogos(immediate){if(__ctLogoTimer){clearTimeout(__ctLogoTimer);__ctLogoTimer=null;}var elapsed=Date.now()-__lastNavInputTs;if(!immediate&&elapsed<120){__ctLogoTimer=setTimeout(function(){__ctLogoTimer=null;flushHomeTvLogos(!1);},125-elapsed);return;}for(var m=0;m<Me.length;m++){var rowEl=Me[m];if(rowEl&&rowEl._logoImg&&rowEl._logoImg._src&&!rowEl._logoImg._loaded){loadChannelLogoWithFallback(rowEl._logoImg);}}}function Ct(e,cursorIdx){if(z&&z.length)__xeSplash.mark("live");if(Q){var hadRows=Me.length>0;o(Q),Me=[];var list=[];if(e){for(var j=0;j<z.length;j++)if(z[j].fav)list.push(j);}else{for(var j=0;j<z.length;j++)list.push(j);}var anchorCh=("number"==typeof cursorIdx?cursorIdx:ke.channel);var total=list.length,start=0,end=total;if(total>20){var curPos=list.indexOf(anchorCh);curPos<0&&(curPos=0),start=Math.max(0,curPos-8),end=Math.min(total,start+20),end-start<20&&(start=Math.max(0,end-20));}for(var k=start;k<end;k++){var t=list[k],i=n("div","live-row focusable");i._channel=t;var a=n("div","row-icon");if(z[t].logo){var img=n("img","row-logo");img.alt="";if(0===String(z[t].logo).indexOf("media/")){img.src=z[t].logo;img._loaded=!0;}else{img._src=z[t].logo;i._logoImg=img;}a.appendChild(img);}var r=n("div","row-play"),l=n("div","row-name",z[t].name);i.appendChild(a),i.appendChild(r),i.appendChild(l),t===ke.channel&&i.classList.add("is-current"),i._activate=function(chIdx){return function(){var previewOn=!!(document.body&&document.body.classList.contains("xe-live-preview-active"));if(ke.channel===chIdx&&previewOn&&!ke.streamError){hn("live");}else{St(chIdx,!0);}}}(t),i._onMove=function(chIdx,pos){return function(dir){if("left"===dir)return(X?Fe(X):Ee[0]&&Fe(Ee[0]),!0);if("up"===dir){if(pos>0){var prevCh=list[pos-1];var prevEl=Me.filter(function(x){return x._channel===prevCh;})[0];if(prevEl){Fe(prevEl);wt(prevCh);flushHomeTvLogos(!1);}else{Ct(e,prevCh);var re=Me.filter(function(x){return x._channel===prevCh;})[0];re&&Fe(re);wt(prevCh);flushHomeTvLogos(!1);}}else{var topSearch=document.querySelector("#home-notify .notify-item.search")||document.querySelector("#home-notify .focusable");if(topSearch){Fe(topSearch);return!0;}}return!0;}if("down"===dir){if(pos<list.length-1){var nextCh=list[pos+1];var nextEl=Me.filter(function(x){return x._channel===nextCh;})[0];if(nextEl){Fe(nextEl);wt(nextCh);flushHomeTvLogos(!1);}else{Ct(e,nextCh);var rn=Me.filter(function(x){return x._channel===nextCh;})[0];rn&&Fe(rn);wt(nextCh);flushHomeTvLogos(!1);}}return!0;}}}(t,k),Q.appendChild(i),Me.push(i);}z[ke.channel]&&W&&(W.textContent=z[ke.channel].name),wt(anchorCh),flushHomeTvLogos(!hadRows||(Date.now()-__lastNavInputTs)>=150);}}function wt(targetCh){if(Me.length){var ch=("number"==typeof targetCh?targetCh:ke.channel);var e=Me.filter(function(row){return row._channel===ch})[0];if(e){var t=120*Me.indexOf(e),i=Math.max(0,Q.scrollHeight-Q.clientHeight),a=Q.scrollTop;t<a&&(a=t),t+100.5>a+Q.clientHeight&&(a=t+100.5-Q.clientHeight),Q.scrollTop=Math.max(0,Math.min(i,a))}}}function St(e,t){e<0&&(e=0),e>z.length-1&&(e=z.length-1),ke.channel=e;if(t)window.__xeUserPickedChannel=!0;saveLastLiveChannel(z[e]);for(var i=0;i<Me.length;i++)Me[i].classList.toggle("is-current",Me[i]._channel===e);z[e]&&W&&(W.textContent=z[e].name),syncPreviewChrome(),wt(),"player"===ke.screen?(!function(){if(!se)return;bn()}(),"live"===ke.playerMode&&yn(z[e],!!t)):"home"===ke.screen&&0===ke.tab&&mt(z[e])}function xt(){vt=!1;}function _t(){vt=!1;}function Lt(){for(var e=r("da-presets-list"),t=r("da-installed-list"),i=it(),a={},l=0;l<i.length;l++)a[i[l].url]=!0;if(e){o(e);for(var s=0;s<tt.length;s++)(function(t){var i=n("div","da-preset-item"),r=n("div","da-preset-info");r.appendChild(n("div","da-preset-name",t.name)),r.appendChild(n("div","da-preset-desc",t.desc)),i.appendChild(r);var o=!!a[t.url],l=n("button","da-preset-btn focusable"+(o?" is-installed":""),o?"✔ Instalado":"+ Instalar");l._activate=function(){o||(l.textContent="Instalando…",kt(t,function(e,t){e?(l.textContent="Error",setTimeout(function(){l.textContent="+ Instalar"},2e3)):(Lt(),rt&&rt.isAddon&&yt())}))},i.appendChild(l),e.appendChild(i)})(tt[s])}if(t)if(o(t),i.length)for(var d=0;d<i.length;d++)(function(e,a){var r=n("div","da-installed-item"),o=n("div","da-installed-info"),l=n("div","da-preset-name",e.name),s=n("div","da-preset-desc",(e.count?e.count+" canales • ":"")+e.url);o.appendChild(l),o.appendChild(s),r.appendChild(o);var d=n("button","da-del-btn focusable","Eliminar");d._activate=function(){i.splice(a,1),at(i),Lt(),rt&&rt.isAddon&&yt()},r.appendChild(d),t.appendChild(r)})(i[d],d);else t.appendChild(n("div","da-installed-empty","No hay addons personalizados instalados aún. Instala una lista recomendada arriba o escribe una URL."));var c=r("da-btn-add-custom");c&&(c._activate=function(){var e=r("da-custom-url"),t=e?(e.value||"").trim():"";t&&/^https?:\/\//i.test(t)?(c.textContent="Descargando…",kt({id:"custom_"+Date.now(),name:"Lista Personalizada",url:t},function(t,i){c.textContent="Agregar",t?alert("No se pudo cargar la lista M3U: "+t):(e&&(e.value=""),Lt(),rt&&rt.isAddon&&yt())})):alert("Por favor introduce una URL válida (http:// o https://)")});var p=r("da-btn-exit");p&&(p._activate=function(){_t()})}function kt(e,t){D("fetchM3u",{url:e.url},function(i,a){if(!i&&a&&a.channels&&a.channels.length){for(var n=it(),r=!1,o=0;o<n.length;o++)if(n[o].url===e.url){n[o].count=a.channels.length,r=!0;break}r||n.push({id:e.id||"addon_"+Date.now(),name:e.name||"Lista M3U",url:e.url,count:a.channels.length}),at(n),t&&t(null,a.channels.length)}else t&&t(i||"No se encontraron canales en la lista")})}var It={bigW:824,bigH:464,bigY:36,smallW:405,smallH:228,smallY:516,bigX:[192,1032],smallX:[192,612,1032,1451]};function Tt(e,t,i,a,r,o){o=o||{};var s=n("div","bento focusable"+(a&&a<520?" bento-is-sm":""));s._isBento=!0;if(o.pageEl)s._pageEl=o.pageEl;l(s,t,i,a,r);var d=e?(o.highRes?(e.landscape||e.backdrop||e.poster):(e.poster||e.landscape)):"";if(d){var c=n("img","bento-img");c._realSrc=d;if(o.highRes&&e&&e.poster&&e.poster!==d)c._fallbackSrc=e.poster;s._imgEl=c;s.appendChild(c);enqueueCatalogImg(c,d,!0,!!o.highRes);}if(!o.noTitle&&e){s.appendChild(n("div","bento-shade"));var info=n("div","bento-info");info.appendChild(n("div","bento-title",e.title||e.name||""));s.appendChild(info);}if(o.badge)s.appendChild(n("div","bento-badge",o.badge));s._item=e;if(e){s._activate=function(){At(e)}};return s;}function Et(e,t,i,a){var r=n("div","bento-dots");l(r,e,t,21+40*Math.max(0,i-1),11);for(var o=0;o<i;o++)r.appendChild(n("span","bento-dot"+(o===a?" is-active":"")));return r}function xePickNewestHeroSet(pool, onlyMovies){
  var cand = [];
  for(var k=0;k<pool.length;k++){
    var x=pool[k];
    if(!x)continue;
    if(onlyMovies){
      var isSerK=I(x)||"serie"===x.kind||"teleplay"===x.type||/\bT\d+\b|temp\.\s*\d+|temporada\s*\d+|canciones\s*infantiles/i.test(String(x.title||""));
      if(isSerK)continue;
    }
    cand.push(x);
  }
  var src = cand.length >= 6 ? cand : pool.slice();
  src.sort(function(a, b){
    var dDiff = xeItemDateRank(b) - xeItemDateRank(a);
    if(dDiff !== 0) return dDiff;
    return xeItemUpdateRank(b) - xeItemUpdateRank(a);
  });
  var hero = [], seenBase = {}, heroIds = {};
  for(var j=0;j<src.length && hero.length<6;j++){
    var it = src[j];
    if(!it) continue;
    var base = String(it.title||"").toLowerCase().replace(/\b(t\d+|temp\.?\s*\d+|temporada\s*\d+)\b/g,"").trim();
    if(base && seenBase[base]) continue;
    if(base) seenBase[base] = 1;
    hero.push(it);
    heroIds[String(it.id)] = 1;
  }
  var rest = [];
  for(var r=0;r<pool.length;r++) if(pool[r] && !heroIds[String(pool[r].id)]) rest.push(pool[r]);
  return { hero: hero, rest: rest };
}
function Mt(e, t, i) {
  i = i || {};
  var a = t.length ? t : u;
  if (a.length) {
    var bigCards = [], smallCards = [], n;
    for (n = 0; n < 2; n++) {
      var bc = Tt(a[n % a.length], It.bigX[n], It.bigY, It.bigW, It.bigH, {noTitle: !1, pageEl: e, highRes: !0});
      e.appendChild(bc);
      bigCards.push(bc);
    }
    for (n = 0; n < 4; n++) {
      var sc = Tt(a[(n + 2) % a.length], It.smallX[n], It.smallY, It.smallW, It.smallH, {noTitle: !1, pageEl: e, highRes: !0});
      e.appendChild(sc);
      smallCards.push(sc);
    }
    e._bentoBigCards = bigCards;
    e._bentoSmallCards = smallCards;
    e._firstFocus = bigCards[0] || smallCards[0] || null;
    if (i.dots) e.appendChild(Et(848, 466, i.dots, 0));

    if (bigCards[0]) {
      bigCards[0]._onMove = function(dir) {
        if ("down" === dir) { if (smallCards[0]) { Fe(smallCards[0]); return true; } }
        if ("left" === dir) { if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; } }
        if ("right" === dir) { if (bigCards[1]) { Fe(bigCards[1]); return true; } }
        if ("up" === dir) {
          var topN = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable");
          if (topN) { Fe(topN); return true; }
          return true;
        }
        return false;
      };
    }
    if (bigCards[1]) {
      bigCards[1]._onMove = function(dir) {
        if ("down" === dir) { if (smallCards[2]) { Fe(smallCards[2]); return true; } }
        if ("left" === dir) { if (bigCards[0]) { Fe(bigCards[0]); return true; } }
        if ("right" === dir) return true;
        if ("up" === dir) {
          var topN = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable");
          if (topN) { Fe(topN); return true; }
          return true;
        }
        return false;
      };
    }
    for (var sIdx = 0; sIdx < smallCards.length; sIdx++) {
      (function(idx) {
        smallCards[idx]._onMove = function(dir) {
          if ("left" === dir) {
            if (idx > 0 && smallCards[idx - 1]) { Fe(smallCards[idx - 1]); return true; }
            if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
            return true;
          }
          if ("right" === dir) {
            if (idx < smallCards.length - 1 && smallCards[idx + 1]) { Fe(smallCards[idx + 1]); return true; }
            return true;
          }
          if ("up" === dir) {
            var targetBig = idx < 2 ? bigCards[0] : bigCards[1];
            if (targetBig) { Fe(targetBig); return true; }
            return true;
          }
          if ("down" === dir) {
            if (e._rowCards && e._rowCards[0] && e._rowCards[0].length) {
              var targetCol = Math.min(idx * 2, e._rowCards[0].length - 1);
              Fe(e._rowCards[0][targetCol]);
              return true;
            }
            return false;
          }
          return false;
        };
      })(sIdx);
    }
  }
}var __dailyRotationOffset=0;
function getDailySeed(saltStr){
  var d=new Date();
  var dayNum=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()+__dailyRotationOffset;
  var h=(dayNum^2166136261)>>>0;
  var s=String(saltStr||"default")+"_"+String(dayNum);
  for(var i=0;i<s.length;i++){
    h^=s.charCodeAt(i);
    h=((h*16777619)%4294967296)>>>0;
  }
  return(h>>>0)||1;
}
function dailyRotatePool(list,saltStr){
  if(!list||list.length<=1)return list?list.slice():[];
  var seed=getDailySeed(saltStr);
  function nextRand(){
    seed=(seed*1664525+1013904223)%4294967296;
    return seed/4294967296;
  }
  var withHero=[],rest=[];
  for(var i=0;i<list.length;i++){
    var it=list[i];
    if(!it)continue;
    if(/er[oó]tic|hentai|18\+/i.test(it.title||""))continue;
    var hasLand=it.landscape&&0===String(it.landscape).indexOf("http")&&it.landscape!==it.poster;
    var hasPost=it.poster&&0===String(it.poster).indexOf("http");
    var isTrailer=/tr[aá]iler/i.test(it.title||"");
    if(hasLand&&hasPost&&!isTrailer)withHero.push(it);
    else rest.push(it);
  }
  for(var j=withHero.length-1;j>0;j--){
    var k=Math.floor(nextRand()*(j+1));
    var tmp=withHero[j];withHero[j]=withHero[k];withHero[k]=tmp;
  }
  for(var m=rest.length-1;m>0;m--){
    var nIdx=Math.floor(nextRand()*(m+1));
    var tmp2=rest[m];rest[m]=rest[nIdx];rest[nIdx]=tmp2;
  }
  return withHero.concat(rest);
}
function isPureJapanCountry(it){
  if(!it)return false;
  var cStr=String(it.country||it.originalCountry||"");
  if(!/japan|jap[oó]n|\bjp\b/i.test(cStr))return false;
  if(/united\s*states|estados\s*unidos|\busa\b|canada|canad[aá]|united\s*kingdom|reino\s*unido|france|francia|spain|espa[ñn]a|mexico|m[eé]xico/i.test(cStr))return false;
  return true;
}
function isAnimeItem(it){
  if(!it)return false;
  var tStr="";
  if(typeof it.tags==="string")tStr+=it.tags+" ";
  if(it.genres&&it.genres.join)tStr+=it.genres.join(" ")+" ";
  var catStr=String(it.category||"");
  if(/\banime\b/i.test(catStr)||/\banime\b/i.test(tStr))return true;
  if(isPureJapanCountry(it)&&/cartoon|animation|animaci[oó]n|dise[ñn]o/i.test(tStr))return true;
  return false;
}
function isKidsItem(it){
  if(!it)return false;
  if(isAnimeItem(it))return false;
  if(/naruto|shippuden|boruto|dragon\s*ball|one\s*piece|bleach|chainsaw\s*man|demon\s*slayer|kimetsu|jujutsu|attack\s*on\s*titan|shingeki|tokyo\s*ghoul|tokyo\s*revengers|death\s*note|hunter\s*x\s*hunter|my\s*hero\s*academia|solo\s*leveling|sword\s*art\s*online|higurashi|black\s*clover/i.test(String(it.title||it.name||"")))return false;
  var tStr="";
  if(typeof it.tags==="string")tStr+=it.tags+" ";
  if(it.genres&&it.genres.join)tStr+=it.genres.join(" ")+" ";
  var catStr=String(it.category||"");
  var isSafeFamilyAnim=!isPureJapanCountry(it)&&/animation|animaci[oó]n|cartoon/i.test(tStr)&&/family|familia/i.test(tStr);
  if(/horror|terror|thriller|suspenso|anime|er[oó]tic|hentai|18\+|guerra|\bwar\b/i.test(tStr))return false;
  if(!isSafeFamilyAnim&&/crime|crimen/i.test(tStr))return false;
  if(isPureJapanCountry(it)&&!/infantil|kids/i.test(catStr))return false;
  if(/\binfantil\b|\bkids\b/i.test(catStr))return true;
  if(/cartoon|kids|children|infantil|animation|animaci[oó]n/i.test(tStr))return true;
  return false;
}
function parseReleaseScore(it){
  if(!it)return 0;
  var rel=String(it.releaseDate||it.shelveTime||"");
  var m=rel.match(/(\d{4})-(\d{2})-(\d{2})/);
  if(m)return parseInt(m[1],10)*10000+parseInt(m[2],10)*100+parseInt(m[3],10);
  var ym=String(it.year||"").match(/\b(19\d\d|20\d\d)\b/);
  if(ym)return parseInt(ym[1],10)*10000+101;
  return 0;
}
function buildUserTasteProfile(){
  var prof={genres:{},watched:{},favs:{},kinds:{}};
  try{
    if(typeof loadXuperProfile==="function"&&!xuperProfile)loadXuperProfile();
    var hist=(xuperProfile&&xuperProfile.history)||[];
    var favs=(xuperProfile&&xuperProfile.favs)||{};
    var byId={};
    for(var i=0;i<u.length;i++){
      if(u[i]&&u[i].id)byId[String(u[i].id)]=u[i];
    }
    for(var h=0;h<hist.length;h++){
      var he=hist[h];
      if(!he||!he.id)continue;
      prof.watched[String(he.id)]=true;
      var item=byId[String(he.id)];
      if(item){
        var gs=item.genres||[];
        for(var gi=0;gi<gs.length;gi++){
          var gk=c(String(gs[gi]||"").trim());
          if(gk&&gk!=="sin clasificar")prof.genres[gk]=(prof.genres[gk]||0)+2;
        }
        if(item.kind)prof.kinds[c(item.kind)]=(prof.kinds[c(item.kind)]||0)+2;
      }
    }
    for(var fid in favs){
      if(!Object.prototype.hasOwnProperty.call(favs,fid)||!favs[fid])continue;
      prof.favs[String(fid)]=true;
      var fItem=byId[String(fid)];
      if(fItem){
        var fgs=fItem.genres||[];
        for(var fgi=0;fgi<fgs.length;fgi++){
          var fgk=c(String(fgs[fgi]||"").trim());
          if(fgk&&fgk!=="sin clasificar")prof.genres[fgk]=(prof.genres[fgk]||0)+3;
        }
        if(fItem.kind)prof.kinds[c(fItem.kind)]=(prof.kinds[c(fItem.kind)]||0)+3;
      }
    }
  }catch(err){}
  return prof;
}
function scoreTasteItem(it,prof){
  if(!it)return -9999;
  var sc=0;
  var rel=parseReleaseScore(it);
  var yr=Math.floor(rel/10000);
  if(yr>=2026)sc+=28;
  else if(yr===2025)sc+=18;
  else if(yr>=2023)sc+=8;
  var numScore=parseFloat(it.score);
  if(isFinite(numScore)&&numScore>0)sc+=numScore*2.2;
  var gs=it.genres||[];
  for(var i=0;i<gs.length;i++){
    var gk=c(String(gs[i]||"").trim());
    if(gk&&prof.genres[gk])sc+=Math.min(45,prof.genres[gk]*10);
  }
  if(it.kind&&prof.kinds[c(it.kind)])sc+=12;
  if(prof.watched[String(it.id)])sc-=40;
  return sc;
}
function qt(e){
  var t,i=[];
  if(e){
    for(t=0;t<u.length;t++){
      var it=u[t];
      if(!it||/er[oó]tic|hentai|18\+|tr[aá]iler/i.test(it.title||""))continue;
      if("serie"===e&&isAnimeItem(it))continue;
      if("pelicula"===e&&(isKidsItem(it)||isAnimeItem(it)))continue;
      if("infantil"===e&&(isAnimeItem(it)||!isKidsItem(it)||/horror|terror|thriller|crime|crimen|suspenso|anime/i.test(String(it.tags||"")+" "+(it.genres&&it.genres.join?it.genres.join(" "):""))))continue;
      if("anime"===e&&-1===c(it.category||"").split(",").indexOf("anime"))continue;
      var cats=c(it.category||"").split(",");
      if(-1!==cats.indexOf(e)||("infantil"===e&&isKidsItem(it))){
        i.push(it);
      }
    }
    if(!i.length){
      for(t=0;t<u.length;t++){
        var it2=u[t];
        if(!it2||/er[oó]tic|hentai|18\+|tr[aá]iler/i.test(it2.title||""))continue;
        if("serie"===e&&isAnimeItem(it2))continue;
        if("pelicula"===e&&isKidsItem(it2))continue;
        if(it2.kind&&-1!==c(it2.kind).indexOf(e))i.push(it2);
      }
    }
  }
  var base=i.length?i:u;
  if(__dailyRotationOffset>0){
    return dailyRotatePool(base,"cat_"+(e||"all"));
  }
  var withHero=[],rest=[];
  for(var idx=0;idx<base.length;idx++){
    var item=base[idx];
    if(!item||/er[oó]tic|hentai|18\+|tr[aá]iler/i.test(item.title||""))continue;
    if("serie"===e&&isAnimeItem(item))continue;
    if("pelicula"===e&&isKidsItem(item))continue;
    var hasLand=item.landscape&&0===String(item.landscape).indexOf("http")&&item.landscape!==item.poster;
    var hasPost=item.poster&&0===String(item.poster).indexOf("http");
    if(hasLand&&hasPost)withHero.push(item);
    else rest.push(item);
  }
  var sortHero=function(a,b){
    if("destacado"===e){
      var ta=a._isTrending?0:1,tb=b._isTrending?0:1;
      if(ta!==tb)return ta-tb;
      if(a._isTrending&&b._isTrending&&a._trendRank!=null&&b._trendRank!=null){
        return a._trendRank-b._trendRank;
      }
      var sa=parseFloat(a.score)||0,sb=parseFloat(b.score)||0;
      if(Math.abs(sb-sa)>0.2)return sb-sa;
      return parseReleaseScore(b)-parseReleaseScore(a);
    }
    var ra=parseReleaseScore(a),rb=parseReleaseScore(b);
    if(rb!==ra)return rb-ra;
    var ox=(a._catOrder&&void 0!==a._catOrder[e])?a._catOrder[e]:999999;
    var oy=(b._catOrder&&void 0!==b._catOrder[e])?b._catOrder[e]:999999;
    return ox-oy;
  };
  withHero.sort(sortHero);
  rest.sort(sortHero);
  return withHero.concat(rest);
}var __XE_GENRE_DEFS = [
  { id: "accion", name: "Acción", tag: "Action", re: /acci[oó]n|action/i },
  { id: "aventura", name: "Aventura", tag: "Adventure", re: /aventura|adventure|aventuras/i },
  { id: "animacion", name: "Animación", tag: "Animation", re: /animaci[oó]n|animation|anime|dibujos|cartoon/i },
  { id: "comedia", name: "Comedia", tag: "Comedy", re: /comedia|comedy/i },
  { id: "crimen", name: "Crimen", tag: "Crime", re: /crimen|crime|polic[ií]a|policial|detective/i },
  { id: "documental", name: "Documental", tag: "Documentary", re: /documental|documentary|docu/i },
  { id: "drama", name: "Drama", tag: "Drama", re: /drama|dram[aá]tico/i },
  { id: "familiar", name: "Familiar", tag: "Family", re: /familiar|family|familia|niñ[oa]s|kids|infantil/i },
  { id: "fantasia", name: "Fantasía", tag: "Fantasy", re: /fantas[ií]a|fantasy|fant[aá]stico|fantastico/i },
  { id: "historia", name: "Historia", tag: "History", re: /historia|history|hist[oó]ric[oa]|biograf[ií]a|biography/i },
  { id: "terror", name: "Terror", tag: "Horror", re: /terror|horror|miedo/i },
  { id: "musica", name: "Música", tag: "Music", re: /m[uú]sica|music|musical/i },
  { id: "misterio", name: "Misterio", tag: "Mystery", re: /misterio|mystery/i },
  { id: "romance", name: "Romance", tag: "Romance", re: /romance|romantic|rom[aá]ntic[oa]|romantico/i },
  { id: "scifi", name: "Ciencia Ficción", tag: "Sci-Fi", re: /ciencia\s*ficci[oó]n|sci-fi|scifi|science\s*fiction/i },
  { id: "suspenso", name: "Suspenso", tag: "Thriller", re: /suspenso|suspense|thriller/i },
  { id: "guerra", name: "Bélica", tag: "War", re: /b[eé]lica|belica|guerra|war|militar/i },
  { id: "western", name: "Western", tag: "Western", re: /western|oeste|vaqueros|occidental/i },
  { id: "biografia", name: "Biografía", tag: "Biography", re: /biograf[ií]a|biography/i },
  { id: "deportes", name: "Deportes", tag: "Sport", re: /deporte|deportes|sport|sports/i },
  { id: "reality", name: "Reality-TV", tag: "Reality-TV", re: /reality/i },
  { id: "cortos", name: "Cortometrajes", tag: "Short", re: /cortometraje|\bshort\b/i },
  { id: "concursos", name: "Concursos", tag: "Game Shows", re: /concurso|game\s*show/i }
];
function xeExtractItemGenres(item) {
  var out = [];
  if (!item) return out;
  var txt = (Array.isArray(item.genres) ? item.genres.join(" ") : (item.genres || "")) + " " + (item.tags || "");
  if (!txt.trim()) txt = (item.category || "") + " " + (item.row || "");
  for (var i = 0; i < __XE_GENRE_DEFS.length; i++) {
    if (__XE_GENRE_DEFS[i].re.test(txt)) out.push(__XE_GENRE_DEFS[i]);
  }
  return out;
}
function createMoreFilterCard(w, h, opts) {
  opts = opts || {};
  var card = n("div", "poster focusable gold xe-more-card");
  l(card, 0, 0, w || 230, h || 335);
  var dots = n("div", "xe-more-dots");
  dots.appendChild(n("span", "xe-more-dot"));
  dots.appendChild(n("span", "xe-more-dot"));
  dots.appendChild(n("span", "xe-more-dot"));
  card.appendChild(dots);
  card.appendChild(n("div", "xe-more-label", opts.label || "Ver más"));
  if (opts.sub) card.appendChild(n("div", "xe-more-sub", opts.sub));
  card._activate = function() {
    openFilterScreen(opts.preset || {});
  };
  return card;
}
function Ot(e, t, i, a) {
  if (t && t.length) {
    var startY = i || 860;
    var tasteProf = buildUserTasteProfile();
    var recPool = t.slice().sort(function(x, y) {
      return scoreTasteItem(y, tasteProf) - scoreTasteItem(x, tasteProf);
    });
    var row1 = recPool.slice(0, 20);
    var used1 = {};
    for (var u1 = 0; u1 < row1.length; u1++) used1[String(row1[u1].id)] = true;

    var trendPool = [];
    for (var ti = 0; ti < t.length; ti++) {
      if (t[ti] && t[ti]._isTrending) trendPool.push(t[ti]);
    }
    trendPool.sort(function(x, y) {
      var rx = x._trendRank != null ? x._trendRank : 999;
      var ry = y._trendRank != null ? y._trendRank : 999;
      return rx - ry;
    });
    if (trendPool.length < 15) {
      var extraTrend = t.slice().sort(function(x, y) {
        var sx = (parseFloat(x.score) || 0) * 10 + (parseReleaseScore(x) >= 20260000 ? 25 : (parseReleaseScore(x) >= 20250000 ? 12 : 0)) + Math.min(15, parseInt(x.updateCount, 10) || 0);
        var sy = (parseFloat(y.score) || 0) * 10 + (parseReleaseScore(y) >= 20260000 ? 25 : (parseReleaseScore(y) >= 20250000 ? 12 : 0)) + Math.min(15, parseInt(y.updateCount, 10) || 0);
        return sy - sx;
      });
      var seenTr = {};
      for (var st = 0; st < trendPool.length; st++) seenTr[String(trendPool[st].id)] = true;
      for (var etIdx = 0; etIdx < extraTrend.length && trendPool.length < 20; etIdx++) {
        var cid = String(extraTrend[etIdx].id);
        if (!seenTr[cid] && !used1[cid]) {
          seenTr[cid] = true;
          trendPool.push(extraTrend[etIdx]);
        }
      }
    }
    var row2 = trendPool.slice(0, 20);
    var used12 = {};
    for (var k1 in used1) used12[k1] = true;
    for (var u2 = 0; u2 < row2.length; u2++) used12[String(row2[u2].id)] = true;

    var pickByTag = function(tagName, excludeMap, maxCount) {
      var arr = [], seenL = {};
      for (var pi = 0; pi < t.length && arr.length < maxCount; pi++) {
        var it = t[pi];
        if (!it || it._rowTag !== tagName) continue;
        var pid = String(it.id);
        if (seenL[pid] || (excludeMap && excludeMap[pid])) continue;
        seenL[pid] = true;
        arr.push(it);
      }
      if (arr.length < 6) {
        for (var pj = 0; pj < t.length && arr.length < maxCount; pj++) {
          var it2 = t[pj];
          if (!it2 || it2._rowTag !== tagName) continue;
          var pid2 = String(it2.id);
          if (seenL[pid2]) continue;
          seenL[pid2] = true;
          arr.push(it2);
        }
      }
      return arr;
    };

    var aLowTab = String(a || "").toLowerCase();
    var tabKind = "destacado";
    if (aLowTab.indexOf("pel") !== -1) tabKind = "pelicula";
    else if (aLowTab.indexOf("serie") !== -1) tabKind = "serie";
    else if (aLowTab.indexOf("niñ") !== -1 || aLowTab.indexOf("kid") !== -1) tabKind = "kids";
    else if (aLowTab.indexOf("anime") !== -1) tabKind = "anime";

    var row3 = [], row4 = [];
    var t3 = "Estrenos 2026", t4 = "Últimas actualizaciones";
    var p3Year = "2026", p4Year = "all";

    if (tabKind === "destacado") {
      t3 = "Estrenos de Cine 2026"; t4 = "Últimas Actualizaciones";
      row3 = pickByTag("theatrical", used12, 20);
      var used123 = Object.assign({}, used12);
      for (var r3i = 0; r3i < row3.length; r3i++) used123[String(row3[r3i].id)] = true;
      row4 = pickByTag("latest", used123, 20);
    } else if (tabKind === "pelicula") {
      t3 = "Estrenos de Cine 2026"; t4 = "Catálogo 2026"; p4Year = "2026";
      row3 = pickByTag("theatrical", used12, 20);
      var usedM = Object.assign({}, used12);
      for (var r3m = 0; r3m < row3.length; r3m++) usedM[String(row3[r3m].id)] = true;
      row4 = pickByTag("year2026", usedM, 20);
    } else if (tabKind === "serie") {
      t3 = "Series 2026"; t4 = "TV Series destacadas";
      row3 = pickByTag("year2026", used12, 20);
      var usedS = Object.assign({}, used12);
      for (var r3s = 0; r3s < row3.length; r3s++) usedS[String(row3[r3s].id)] = true;
      row4 = pickByTag("tvseries", usedS, 20);
    } else if (tabKind === "anime") {
      t3 = "Series de Anime"; t4 = "Películas de Anime"; p3Year = "all";
      row3 = pickByTag("anime_series", used12, 20);
      var usedA = Object.assign({}, used12);
      for (var r3a = 0; r3a < row3.length; r3a++) usedA[String(row3[r3a].id)] = true;
      row4 = pickByTag("anime_movie", usedA, 20);
      if (row4.length < 6) {
        t4 = "Anime Clásico";
        row4 = pickByTag("anime_classic", usedA, 20);
      }
    } else if (tabKind === "kids") {
      t3 = "Películas de Animación"; t4 = "Series de Animación"; p3Year = "all";
      row3 = pickByTag("kids_movies", used12, 20);
      var usedK = Object.assign({}, used12);
      for (var r3k = 0; r3k < row3.length; r3k++) usedK[String(row3[r3k].id)] = true;
      row4 = pickByTag("kids_series", usedK, 20);
    }

    var restPool = [];
    for (var ri = 0; ri < t.length; ri++) {
      if (t[ri] && !used12[String(t[ri].id)]) restPool.push(t[ri]);
    }
    if (!row3.length && restPool.length) row3 = restPool.slice(0, 20);
    if (!row4.length && restPool.length > 20) row4 = restPool.slice(20, 40);

    var subRows = [];
    var rowTitles = [];
    var rowPresetYears = [];
    if (row1.length) { subRows.push(row1); rowTitles.push(a || "Recomendaciones de hoy"); rowPresetYears.push("all"); }
    if (row2.length) { subRows.push(row2); rowTitles.push(tabKind === "kids" ? "Tendencias infantiles" : "Tendencias del día"); rowPresetYears.push("all"); }
    if (row3.length) { subRows.push(row3); rowTitles.push(t3); rowPresetYears.push(p3Year); }
    if (row4.length) { subRows.push(row4); rowTitles.push(t4); rowPresetYears.push(p4Year); }
    var rowCards = [];
    e._rowCards = rowCards;
    for (var r = 0; r < subRows.length; r++) {
      var sec = n("div", "carousel-section");
      sec.style.position = "absolute";
      sec.style.left = "0px";
      sec.style.top = startY + "px";
      var heading = n("div", "carousel-title", rowTitles[r] || "Más contenidos");
      sec.appendChild(heading);
      var track = n("div", "carousel-track scrollable");
      var thisRow = [];
      rowCards.push(thisRow);
      var rowTopVal = startY;
      for (var d = 0; d < subRows[r].length; d++) {
        var deferLoad = (r >= 1 || d >= 8);
        var card = et(subRows[r][d], 0, 0, 230, 371, {gold: true, deferImg: deferLoad});
        card.classList.add("carousel-item");
        card._rowIdx = r;
        card._colIdx = d;
        card._trackEl = track;
        card._pageEl = e;
        card._rowTop = rowTopVal;
        thisRow.push(card);
        (function(c, rI, cI) {
          c._onFocus = function() {
            revealRowWindow(rowCards, rI, cI);
          };
          c._onMove = function(dir) {
            if ("left" === dir) {
              if (cI > 0 && rowCards[rI][cI - 1]) { Fe(rowCards[rI][cI - 1]); return true; }
              if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
              return true;
            }
            if ("right" === dir) {
              if (cI < rowCards[rI].length - 1 && rowCards[rI][cI + 1]) { Fe(rowCards[rI][cI + 1]); return true; }
              return true;
            }
            if ("up" === dir) {
              if (rI > 0 && rowCards[rI - 1] && rowCards[rI - 1].length) {
                var upCard = rowCards[rI - 1][Math.min(cI, rowCards[rI - 1].length - 1)];
                if (upCard) { Fe(upCard); return true; }
              }
              if (e._bentoSmallCards && e._bentoSmallCards.length) {
                var bIdx = Math.min(Math.floor(cI / 2), e._bentoSmallCards.length - 1);
                Fe(e._bentoSmallCards[bIdx]);
                return true;
              }
              return false;
            }
            if ("down" === dir) {
              if (rI < rowCards.length - 1 && rowCards[rI + 1] && rowCards[rI + 1].length) {
                var dnCard = rowCards[rI + 1][Math.min(cI, rowCards[rI + 1].length - 1)];
                if (dnCard) { Fe(dnCard); return true; }
              }
              return true;
            }
            return false;
          };
        })(card, r, d);
        track.appendChild(card);
      }
      var rowType = "all";
      var rowSub = "En filtros";
      var aLow = String(a || "").toLowerCase();
      if (aLow.indexOf("pel") !== -1) { rowType = "movie"; rowSub = "Más películas"; }
      else if (aLow.indexOf("serie") !== -1) { rowType = "series"; rowSub = "Más series"; }
      else if (aLow.indexOf("niñ") !== -1 || aLow.indexOf("kid") !== -1) { rowType = "kids"; rowSub = "Más infantil"; }
      else if (aLow.indexOf("anime") !== -1) { rowType = "anime_asia"; rowSub = "Más anime"; }
      var morePreset = { type: rowType, genre: "all", year: (rowPresetYears && rowPresetYears[r]) || "all", audio: "all", order: "recent" };
      var moreCol = thisRow.length;
      var moreCard = createMoreFilterCard(230, 371, { label: "Más", sub: rowSub, preset: morePreset });
      moreCard.classList.add("carousel-item");
      moreCard._rowIdx = r;
      moreCard._colIdx = moreCol;
      moreCard._trackEl = track;
      moreCard._pageEl = e;
      moreCard._rowTop = rowTopVal;
      thisRow.push(moreCard);
      (function(mc, rI, cI) {
        mc._onFocus = function() { revealRowWindow(rowCards, rI, cI); };
        mc._onMove = function(dir) {
          if ("left" === dir) {
            if (cI > 0 && rowCards[rI][cI - 1]) { Fe(rowCards[rI][cI - 1]); return true; }
            if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
            return true;
          }
          if ("right" === dir) return true;
          if ("up" === dir) {
            if (rI > 0 && rowCards[rI - 1] && rowCards[rI - 1].length) {
              var upCard = rowCards[rI - 1][Math.min(cI, rowCards[rI - 1].length - 1)];
              if (upCard) { Fe(upCard); return true; }
            }
            if (e._bentoSmallCards && e._bentoSmallCards.length) {
              Fe(e._bentoSmallCards[e._bentoSmallCards.length - 1]);
              return true;
            }
            if (e._bentoBigCards && e._bentoBigCards[0]) { Fe(e._bentoBigCards[0]); return true; }
            return true;
          }
          if ("down" === dir) {
            if (rI < rowCards.length - 1 && rowCards[rI + 1] && rowCards[rI + 1].length) {
              var dnCard = rowCards[rI + 1][Math.min(cI, rowCards[rI + 1].length - 1)];
              if (dnCard) { Fe(dnCard); return true; }
            }
            return true;
          }
          return false;
        };
      })(moreCard, r, moreCol);
      track.appendChild(moreCard);
      sec.appendChild(track);
      e.appendChild(sec);
      startY += 540;
    }
    var spacer = n("div", "explore-spacer");
    spacer.style.position = "absolute";
    spacer.style.top = startY + "px";
    spacer.style.height = "160px";
    spacer.style.width = "100%";
    e.appendChild(spacer);
  }
}function At(e){if(!e||"adult"!==e.audience){window.__xeVipPlaying=false;}window.__simulatedCurrentTime=0;if(!(window.__pendingHistoryTarget&&e&&String(window.__pendingHistoryTarget.id)===String(e.id))){window.__resumeStartTime=0;window.__resumeTargetId="";}if(ke.detail=e,ke.playerMode="vod","detail"!==ke.screen&&(ke.detailReturn={screen:ke.screen,focus:ke.focus}),ke.detailRange=0,ke.detailSeason=0,ke.detailEpisode=null,e.seasons&&e.seasons.length)for(var t=0;t<e.seasons.length;t++)if(e.seasons[t].id===e.id){ke.detailSeason=t;break}e.episodes&&e.episodes.length&&(!resolveDetailHistoryEpisode(e)&&(ke.detailEpisode=e.episodes[0])),va(),ua(e),ga(e),Pt(e),ze("detail"),se||Xa();var i=r("screen-player");i&&(i.classList.remove("is-live-preview"),i.classList.add("is-mini"),i.classList.add("is-active")),document.body&&document.body.classList.remove("xe-live-preview-active"),syncVodStageLayout(!0);var a=K?K.querySelector(".focusable"):null;a&&Fe(a),e._detailsLoaded?fn(e,ke.detailEpisode):(cn("Preparando la reproducción…"),H(e,function(e){cn("");e&&"detail"===ke.screen&&ke.detail===e&&fn(e,ke.detailEpisode)}))}var isDetailInfoOpen=!1,detailInfoPrevFocus=null,detailInfoOverlay=null;function closeDetailInfoModal(){isDetailInfoOpen=!1;if(detailInfoOverlay){detailInfoOverlay.classList.remove("is-active");}var pf=detailInfoPrevFocus;detailInfoPrevFocus=null;if(pf&&Ne(pf)){Fe(pf);}else if(K&&K.children&&K.children.length){Fe(K.children[K.children.length-1]);}}function openDetailInfoModal(item){if(!item)return;detailInfoPrevFocus=ke.focus;if(!detailInfoOverlay){detailInfoOverlay=document.createElement("div");detailInfoOverlay.id="dialog-detail-info";detailInfoOverlay.className="dialog-detail-info-overlay";document.body.appendChild(detailInfoOverlay);}o(detailInfoOverlay);var box=n("div","dialog-detail-info-box");box.appendChild(n("div","ddi-header","Información"));var body=n("div","ddi-body");body.id="detail-info-body";var titleRow=n("div","ddi-title-row");titleRow.appendChild(n("div","ddi-title",item.title||""));if(item.score){titleRow.appendChild(n("div","ddi-score","★ "+item.score));}body.appendChild(titleRow);var metaParts=[];if(item.country)metaParts.push(item.country);if(item.releaseDate)metaParts.push(item.releaseDate);else if(item.year&&"—"!==item.year)metaParts.push(item.year);if(I(item)){var sNum=0,sM=/S(\d+)/i.exec(item.alias||"")||/T(\d+)/i.exec(item.title||"");if(sM)sNum=parseInt(sM[1],10)||0;if(!sNum&&item.seasons&&item.seasons.length){var sObj=item.seasons[ke.detailSeason]||item.seasons[0];sNum=sObj&&sObj.number||1;}if(!sNum)sNum=1;var epCnt=item.updateCount||item.volumeCount||(item.episodes?item.episodes.length:0);if(epCnt)metaParts.push("T"+sNum+" - E"+epCnt);}if(metaParts.length){body.appendChild(n("div","ddi-meta",metaParts.join("  |  ")));}var gArr=Array.isArray(item.genres)?item.genres:(item.genres?String(item.genres).split(","):[]);if(gArr.length){var gWrap=n("div","ddi-genres");for(var gi=0;gi<gArr.length;gi++){var gTxt=String(gArr[gi]||"").trim();if(gTxt)gWrap.appendChild(n("span","ddi-chip",gTxt));}body.appendChild(gWrap);}function addInfoRow(lbl,val){var row=n("div","ddi-row");row.appendChild(n("div","ddi-label",lbl));row.appendChild(n("div","ddi-val",val||"—"));body.appendChild(row);}addInfoRow("Director:",item.director||"—");addInfoRow("Actores:",item.actors||"—");var aNames=[],sNames=[],aSeen={},sSeen={};try{var aList=getAvailableAudioTracks()||[];for(var ai=0;ai<aList.length;ai++){var al=String(aList[ai].label||aList[ai].code||"").trim();if(al&&!aSeen[al]){aSeen[al]=!0;aNames.push(al);}}}catch(_){}try{var sList=getAvailableSubtitleTracks()||[];for(var si=0;si<sList.length;si++){var sl=String(sList[si].label||sList[si].lang||"").trim();if(sl&&!sSeen[sl]){sSeen[sl]=!0;sNames.push(sl);}}}catch(_){}if(aNames.length)addInfoRow("Audios:",aNames.join(", "));if(sNames.length)addInfoRow("Subtítulos:",sNames.join(", "));var synSec=n("div","ddi-synopsis-block");synSec.appendChild(n("div","ddi-label","Sinopsis:"));synSec.appendChild(n("div","ddi-synopsis-text",item.synopsis||"Sin descripción disponible."));body.appendChild(synSec);box.appendChild(body);var footer=n("div","ddi-footer");var closeBtn=n("div","ddi-close-btn focusable","Cerrar");closeBtn._activate=closeDetailInfoModal;closeBtn._onMove=function(dir){if("up"===dir){body.scrollTop=Math.max(0,body.scrollTop-120);return!0;}if("down"===dir){body.scrollTop=body.scrollTop+120;return!0;}return!0;};footer.appendChild(closeBtn);box.appendChild(footer);detailInfoOverlay.appendChild(box);isDetailInfoOpen=!0;detailInfoOverlay.classList.add("is-active");Fe(closeBtn);}function Dt(){if(ke.detail){openDetailInfoModal(ke.detail);return;}var e=r("screen-detail");if(e){var t=!e.classList.contains("is-synopsis-open");e.classList.toggle("is-synopsis-open",t);var i=document.querySelector(".detail-more");i&&(i.textContent=t?"Menos":"Más")}}function Pt(e){if(typeof Ft==="function")Ft();G=r("detail-left"),J=r("detail-player"),K=r("detail-buttons"),Y=r("detail-bottom"),o(G),o(K),o(Y),Y&&(Y.scrollTop=0);var resetY=function(){Y&&(Y.scrollTop=0)};var t,i=n("div","detail-titlewrap");if(i.appendChild(n("div","detail-title",e.title)),i.appendChild(n("div","detail-score",e.score)),G.appendChild(i),e.country||e.releaseDate||e.tagline){var a=[];e.country&&a.push(e.country),e.releaseDate&&a.push(e.releaseDate),e.tagline&&a.push(e.tagline),t=a.join(" | ")}else{var s=[];e.year&&"—"!==e.year&&s.push(e.year),e.duration&&"—"!==e.duration&&s.push(e.duration),s.push("HD"),t=s.join("  ·  ")}if(G.appendChild(n("div","detail-meta",t)),I(e)){var d=0,c=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");if(c&&(d=parseInt(c[1],10)||0),!d&&e.seasons&&e.seasons.length){var p=e.seasons[ke.detailSeason]||e.seasons[0];d=p&&p.number||1}d||(d=1);var f=e.updateCount||e.volumeCount||(e.episodes?e.episodes.length:0);f&&G.appendChild(n("div","detail-update","T"+d+" - E"+f))}var v=n("div","detail-genres");v.appendChild(n("span","label","Género : "));var genArr=Array.isArray(e.genres)?e.genres:(e.genres?String(e.genres).split(","):[]);for(var h=0;h<genArr.length;h++){var m=n("div","chip focusable",genArr[h]);m._activate=function(){},m._onFocus=resetY,v.appendChild(m)}G.appendChild(v);var w=n("div","detail-synopsis");w.appendChild(n("span","label","Sinopsis : "));var synTxt=n("div","text",e.synopsis);w.appendChild(synTxt);var S=n("div","detail-more focusable","Más");S._activate=function(){openDetailInfoModal(e);},S._onFocus=resetY,w.appendChild(S),G.appendChild(w);setTimeout(function(){try{if(synTxt&&S&&synTxt.scrollHeight<=184){S.style.display="none";}}catch(_){}},0);o(J),J.classList.add("focusable"),J._onFocus=resetY,J._activate=function(){vn(e,ke.detailEpisode)},J._onMove=function(){return!1};var histItem=null,hList=getXuperHistory();for(var h=0;h<hList.length;h++){if(String(hList[h].id)===String(e.id)){histItem=hList[h];break;}}var x=[];if(histItem&&histItem.position>15){x.push({icon:"icon_detail_fullscreen.png",label:"Reanudar ("+formatTimeProgress(histItem.position)+")",kind:"resume",position:histItem.position,episodeId:histItem.episodeId});}x.push({icon:"icon_detail_fullscreen.png",label:"Pantalla completa",kind:"fullscreen"});x.push({icon:"icon_detail_subtitle_audio.png",label:"Idioma",kind:"language"});var _curPrefQ=(function(){try{return String(window.__xePreferredQuality||localStorage.getItem("xuper.preferredQuality")||"auto").toLowerCase();}catch(_){return "auto";}})();var _qLabel=_curPrefQ==="1080p"?"1080p":(_curPrefQ==="720p"?"720p":(_curPrefQ==="480p"?"480p":"Auto"));x.push({icon:"icon_detail_quality.png",label:"Resolución: "+_qLabel,kind:"quality"});x.push({icon:"icon_detail_favorite.png",label:isXuperFavorite(e.id)?"En favoritos":"Favorito",kind:"favorite",isSelected:isXuperFavorite(e.id)});x.push({icon:"__info__",label:"Info",kind:"info"});for(var _=0;_<x.length;_++){var L=n("div","detail-btn focusable"+("resume"===x[_].kind?" is-resume":"")+(x[_].isSelected?" is-selected":"")),k=n("img");k.src="__info__"===x[_].icon?"data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%2044%2044'%3E%3Ccircle%20cx%3D'22'%20cy%3D'22'%20r%3D'19'%20fill%3D'none'%20stroke%3D'%23ffffff'%20stroke-width%3D'3.5'%2F%3E%3Ccircle%20cx%3D'22'%20cy%3D'13.5'%20r%3D'2.6'%20fill%3D'%23ffffff'%2F%3E%3Crect%20x%3D'19.8'%20y%3D'19'%20width%3D'4.4'%20height%3D'14.5'%20rx%3D'2.2'%20fill%3D'%23ffffff'%2F%3E%3C%2Fsvg%3E":("media/ui/vod/"+x[_].icon);k.alt="";L.appendChild(k);L.appendChild(n("span",null,x[_].label));L._kind=x[_].kind;L._btnData=x[_];L._activate=(function(btnInfo,targetItem){return function(){if("resume"===btnInfo.kind){if(btnInfo.episodeId&&targetItem.episodes){for(var epIdx=0;epIdx<targetItem.episodes.length;epIdx++){if(String(targetItem.episodes[epIdx].id)===String(btnInfo.episodeId)){ke.detailEpisode=targetItem.episodes[epIdx];break;}}}window.__resumeStartTime=btnInfo.position||0;window.__simulatedCurrentTime=btnInfo.position||0;vn(targetItem,ke.detailEpisode);}else if("fullscreen"===btnInfo.kind){window.__resumeStartTime=0;window.__simulatedCurrentTime=0;vn(targetItem,ke.detailEpisode);}else if("language"===btnInfo.kind){Ba(targetItem);}else if("quality"===btnInfo.kind){var qOrder=["auto","1080p","720p","480p"];var qCur="auto";try{qCur=String(window.__xePreferredQuality||localStorage.getItem("xuper.preferredQuality")||"auto").toLowerCase();}catch(_){}var qNxt=qOrder[(qOrder.indexOf(qCur)+1)%qOrder.length];window.__xePreferredQuality=qNxt;try{localStorage.setItem("xuper.preferredQuality",qNxt);}catch(_){}var qLbl=qNxt==="1080p"?"1080p":(qNxt==="720p"?"720p":(qNxt==="480p"?"480p":"Auto"));var qFull=qNxt==="1080p"?"1080p Full HD":(qNxt==="720p"?"720p HD":(qNxt==="480p"?"480p Fluido":"Auto (Máxima)"));var spQ=this.querySelector("span");if(spQ)spQ.textContent="Resolución: "+qLbl;cn("");showPlayerToast("Resolución: "+qFull);if(ke.detail===targetItem&&typeof Na==="function"){try{Na(targetItem);}catch(_){}}}else if("favorite"===btnInfo.kind){var fav=toggleXuperFavorite(targetItem);this.classList.toggle("is-selected",fav);var sp=this.querySelector("span");if(sp)sp.textContent=fav?"En favoritos":"Favorito";cn("");showPlayerToast(fav?"⭐ Añadido a favoritos":"Eliminado de favoritos");}else if("info"===btnInfo.kind){openDetailInfoModal(targetItem);}};})(x[_],e);L._onFocus=resetY;L._onMove=(function(idx,isSeries){return function(dir){if("right"===dir){if(K&&idx<K.children.length-1){Fe(K.children[idx+1]);return!0;}return!0;}if("left"===dir){if(K&&idx>0){Fe(K.children[idx-1]);return!0;}return!0;}if("down"===dir){if(isSeries){var s=Y?Y.querySelector(".detail-season"):null;if(s){Fe(s);return!0;}var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0;}}var c=Y?Y.querySelector(".cell .poster"):null;if(c){Fe(c);return!0;}return!0;}if("up"===dir&&J){Fe(J);return!0;}return!1;};})(_,I(e));K.appendChild(L);}!function(e){var t=I(e)&&e.episodes?e.episodes:[],i=t.length>0,a=Nt(t.length);ke.detailRange>=a.length&&(ke.detailRange=0);if(I(e)){var r=n("div","detail-season focusable");l(r,80,42,280,53),r.appendChild(n("span","season-text",function(e){var t=0;if(e.seasons&&e.seasons.length>0){var i=e.seasons[ke.detailSeason]||e.seasons[0];t=i&&i.number?i.number:ke.detailSeason+1}if(!t){var a=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");a&&(t=parseInt(a[1],10)||0)}return"Temporada "+(t||1)}(e)));var o=n("img","season-arrow");o.src="media/ui/vod/ic_down_icon.png",o.alt="▼",r.appendChild(o),r._onFocus=resetY,r._onMove=function(dir){if("up"===dir){if(K&&K.children.length){Fe(K.children[0]);return!0}}if("down"===dir){var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0}var c=Y?Y.querySelector(".cell .poster"):null;if(c){Fe(c);return!0}return!0}if("right"===dir){var rng=Y?Y.querySelector(".detail-range"):null;if(rng){Fe(rng);return!0}var ep2=Y?Y.querySelector(".detail-episode"):null;if(ep2){Fe(ep2);return!0}}return!1},r._activate=function(){!e.seasons||e.seasons.length<2||function(e,t){if(Ut)return void Ft();if(!t.seasons||t.seasons.length<2)return;var i=e.querySelector(".season-arrow");i&&i.classList.add("is-open");l(Ut=n("div","season-popup"),80,100,280,Math.min(320,54*t.seasons.length));for(var a=0;a<t.seasons.length;a++)(function(e){var i=t.seasons[e],a=n("div","season-popup-item focusable"+(e===ke.detailSeason?" is-selected":"")),r="Temporada "+(i.number||e+1);a.appendChild(n("span","season-item-text",r));var o=n("img","season-item-check");o.src="media/ui/vod/icon_nation_selected.png",o.alt="",a.appendChild(o),a._activate=function(){if(Ft(),ke.detailSeason!==e){ke.detailSeason=e,ke.detailRange=0,ke.detailEpisode=null;var i=t.seasons[e];i&&i.id&&(cn("Cargando temporada…"),D("detail",{contentId:i.id},function(e,a){cn("");!e&&a&&!1!==a.returnValue&&(a.item&&B(t,a.item),t.episodes=a.episodes||[],t.seasonId=i.id,ke.detailEpisode=t.episodes[0]||null),Pt(t),ke.detailEpisode&&fn(t,ke.detailEpisode);var n=Y?Y.querySelector(".detail-season"):null;n&&Fe(n)}))}else{var a=Y?Y.querySelector(".detail-season"):null;a&&Fe(a)}},Ut.appendChild(a)})(a);Y.appendChild(Ut);var r=Ut.children[ke.detailSeason]||Ut.children[0];r&&Fe(r)}(r,e)},Y.appendChild(r)}if(i&&t.length>20){var s=n("div","detail-ranges scrollable");l(s,398,51,1522,46);s.style.overflowX="auto";s.style.overflowY="hidden";s.style.whiteSpace="nowrap";for(var d=0;d<a.length;d++)(function(tIdx){var i=n("div","detail-range focusable"+(tIdx===ke.detailRange?" is-selected":""),a[tIdx].start+1+"-"+a[tIdx].end);l(i,160*tIdx,0,150,46);i._rangeIdx=tIdx;i._onFocus=function(){resetY(),s.scrollLeft=Math.max(0,160*tIdx-480)};i._activate=function(){Rt(tIdx,e)};i._onMove=function(dir){if("left"===dir){if(tIdx>0){var prev=s.children[tIdx-1];if(prev){Fe(prev);return!0}}else{var sn=Y?Y.querySelector(".detail-season"):null;if(sn){Fe(sn);return!0}}return!0}if("right"===dir){if(tIdx<a.length-1){var next=s.children[tIdx+1];if(next){Fe(next);return!0}}return!0}if("up"===dir&&K&&K.children.length){Fe(K.children[0]);return!0}if("down"===dir){var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0}return!0}return!1};s.appendChild(i)})(d);Y.appendChild(s);setTimeout(function(){s.scrollLeft=Math.max(0,160*ke.detailRange-480)},0)}if(i){var c=a[ke.detailRange]||{start:0,end:t.length},p=n("div","detail-episodes scrollable"),epCount=c.end-c.start;l(p,80,149,1840,65);p.style.overflowX="auto";p.style.overflowY="hidden";p.style.whiteSpace="nowrap";for(var f=c.start;f<c.end;f++)(function(epObj,localIdx,globalIdx){var epEl=n("div","detail-episode focusable"+(ke.detailEpisode&&(ke.detailEpisode.id===epObj.id||ke.detailEpisode===epObj)?" is-playing":""));l(epEl,160*localIdx,0,150,65);var numText=void 0!==epObj.number&&null!==epObj.number?String(epObj.number):String(globalIdx+1);epEl.appendChild(n("span","ep-num",numText));epEl._ep=epObj;epEl._onFocus=function(){resetY(),p.scrollLeft=Math.max(0,160*localIdx-480)};epEl._onMove=function(dir){if("left"===dir){if(localIdx>0){var prev=p.children[localIdx-1];if(prev){Fe(prev);return!0}}else if(ke.detailRange>0){ke.detailRange--;Pt(e);var prevEpisodes=Y?Y.querySelectorAll(".detail-episode"):null;if(prevEpisodes&&prevEpisodes.length){Fe(prevEpisodes[prevEpisodes.length-1])}return!0}return!0}if("right"===dir){if(localIdx<epCount-1){var next=p.children[localIdx+1];if(next){Fe(next);return!0}}else if(ke.detailRange<a.length-1){ke.detailRange++;Pt(e);var nextEpisodes=Y?Y.querySelectorAll(".detail-episode"):null;if(nextEpisodes&&nextEpisodes.length){Fe(nextEpisodes[0])}return!0}return!0}if("up"===dir){var rng=Y?Y.querySelector(".detail-range.is-selected")||Y.querySelector(".detail-range"):null;if(rng){Fe(rng);return!0}var sBtn=Y?Y.querySelector(".detail-season"):null;if(sBtn){Fe(sBtn);return!0}if(K&&K.children.length){Fe(K.children[0]);return!0}return!0}if("down"===dir){var card=Y?Y.querySelector(".cell .poster"):null;if(card){Fe(card);return!0}return!0}return!1};epEl._activate=function(){Pa(e,epObj)};p.appendChild(epEl)})(t[f],f-c.start,f);Y.appendChild(p);setTimeout(function(){var pl=p.querySelector(".detail-episode.is-playing");p.scrollLeft=pl?Math.max(0,pl.offsetLeft-480):0;},0)}var hasSeason=I(e);var v=i?240:(hasSeason?120:25),h=i?290:(hasSeason?170:91),m=n("div","detail-related","Quizás te guste");l(m,80,v,400,44),Y.appendChild(m);var relScroll=i||hasSeason?Math.max(0,v-22):0;var g=n("div","detail-grid scrollable");l(g,62,h-24,1786,396);var relCat=isAnimeItem(e)?"anime":(isKidsItem(e)?"infantil":(hasSeason?"serie":"pelicula"));var relFilterType=("infantil"===relCat?(hasSeason?"kids_series":"kids_movies"):("anime"===relCat?"anime_asia":("serie"===relCat?"series":"movie")));var itemGenres=xeExtractItemGenres(e);var primaryGenre=itemGenres.length?itemGenres[0]:null;var basePool=dailyRotatePool(qt(relCat),"rel_"+String(e.id||e.title||""));var matchedRel=[],fallbackRel=[];for(var bp=0;bp<basePool.length;bp++){var cand=basePool[bp];if(!cand||String(cand.id)===String(e.id))continue;if(itemGenres.length){var cg=xeExtractItemGenres(cand),hits=0;for(var gi=0;gi<itemGenres.length;gi++){for(var cj=0;cj<cg.length;cj++){if(cg[cj].id===itemGenres[gi].id){hits++;break;}}}if(hits>0)matchedRel.push({it:cand,hits:hits});else fallbackRel.push(cand);}else{fallbackRel.push(cand);}}matchedRel.sort(function(a,b){return b.hits-a.hits;});var relPool=[];for(var mr=0;mr<matchedRel.length;mr++)relPool.push(matchedRel[mr].it);for(var fr=0;fr<fallbackRel.length&&relPool.length<12;fr++)relPool.push(fallbackRel[fr]);var addedRel=0;for(var w=0;w<relPool.length&&addedRel<8;w++){var S=relPool[w];if(S&&String(S.id)!==String(e.id)){var x=n("div","cell"),pCard=et(S,0,0,210,343,{gold:!0});pCard._onFocus=function(){Y&&(Y.scrollTop=relScroll)};pCard._onMove=(function(cIdx){return function(dir){if("left"===dir){if(cIdx>0){var prevCard=g.children[cIdx-1]&&g.children[cIdx-1].querySelector(".poster");prevCard&&Fe(prevCard)}return!0}if("right"===dir){if(cIdx<g.children.length-1){var nextCard=g.children[cIdx+1]&&g.children[cIdx+1].querySelector(".poster");nextCard&&Fe(nextCard)}return!0}if("up"===dir){var epUp=Y?(Y.querySelector(".detail-episode.is-playing")||Y.querySelector(".detail-episode")):null;if(epUp){Fe(epUp);return!0}var snUp=Y?Y.querySelector(".detail-season"):null;if(snUp){Fe(snUp);return!0}if(K&&K.children.length){Fe(K.children[0]);return!0}return!0}return"down"===dir}})(addedRel);x.appendChild(pCard),g.appendChild(x);addedRel++}}var relMoreCell=n("div","cell"),relMoreIdx=addedRel,relMoreCard=createMoreFilterCard(210,343,{label:"Más",sub:primaryGenre?primaryGenre.name:"Similares",preset:{type:relFilterType,genre:primaryGenre?primaryGenre.id:"all",year:"all",audio:"all",order:"recent"}});relMoreCard._onFocus=function(){Y&&(Y.scrollTop=relScroll)};relMoreCard._onMove=(function(cIdx){return function(dir){if("left"===dir){if(cIdx>0){var prevCard=g.children[cIdx-1]&&g.children[cIdx-1].querySelector(".poster");prevCard&&Fe(prevCard)}return!0}if("right"===dir)return!0;if("up"===dir){var epUp=Y?(Y.querySelector(".detail-episode.is-playing")||Y.querySelector(".detail-episode")):null;if(epUp){Fe(epUp);return!0}var snUp=Y?Y.querySelector(".detail-season"):null;if(snUp){Fe(snUp);return!0}if(K&&K.children.length){Fe(K.children[0]);return!0}return!0}return"down"===dir}})(relMoreIdx);relMoreCell.appendChild(relMoreCard),g.appendChild(relMoreCell);Y.appendChild(g);if(i||hasSeason){var sp=n("div","detail-spacer");l(sp,0,h-24+396,10,80),Y.appendChild(sp)}}(e)}function Nt(e){for(var t=[],i=0;i<e;i+=20)t.push({start:i,end:Math.min(e,i+20)});return t}function Rt(e,t){ke.detailRange=e,Pt(t);var i=Y.querySelector(".detail-range.is-selected");i&&Fe(i)}var Ut=null;function Ft(){if(Ut&&Ut.parentNode){Ut.parentNode.removeChild(Ut);}Ut=null;var e=Y?Y.querySelector(".season-arrow"):null;e&&e.classList.remove("is-open")}function Bt(){Z=r("search-keyboard"),ee=r("search-hot"),te=r("search-results"),ie=r("search-empty"),ae=r("search-hot-grid"),ne=r("search-result-grid"),o(Z),o(ae),o(ne),(re=n("div","kb-edit focusable"))._activate=function(){ejecutarBusqueda();},Z.appendChild(re);for(var e=n("div","kb-actions"),t=[{cls:"switch",w:100.5},{cls:"clear",w:100.5},{cls:"del",w:100.5},{cls:"go",w:120}],i=0;i<t.length;i++){var a=n("div","kb-action focusable "+t[i].cls);a.style.width=t[i].w+"px","go"===t[i].cls?a.textContent="Busca":a.appendChild(n("div","ico")),a._kind=t[i].cls,a._activate=function(k){return function(){if("switch"===k)Qt();else if("clear"===k)Wt();else if("del"===k){var q=(ke.searchQuery||"").slice(0,-1);jt(q);}else{ejecutarBusqueda(!1);}}}(t[i].cls),e.appendChild(a)}Z.appendChild(e),qe=[];for(var l=[["A","Á","B","C","D","E","É"],["F","G","H","I","Í","J","K"],["L","M","N","Ñ","O","Ó","P"],["Q","R","S","T","U","Ú","Ü"],["V","W","X","Y","Z"," "]],s=0;s<l.length;s++){var d=n("div","kb-row");d.style.top=264+88.5*s+"px";for(var c=0;c<l[s].length;c++){var p=n("div","kb-key focusable"+(" "===l[s][c]?" space":"")," "===l[s][c]?"":l[s][c]);p._char=l[s][c],p._activate=function(e){return function(){jt(ke.searchQuery+e)}}(l[s][c]),d.appendChild(p),qe.push(p)}Z.appendChild(d)}var uBtn=n("div","kb-feedback focusable","Feedback");uBtn._activate=function(){},Z.appendChild(uBtn);var f=dailyRotatePool(qt("destacado"),"hot_search").slice(0,10);f.length||(f=q("busqueda",10,0));ae.scrollTop=0;ae.style.minHeight="";for(var v=0;v<f.length;v++)ae.appendChild(Ht(f[v],v));if(f.length){var hotRows=Math.ceil(f.length/4);var hotSpacer=n("div","search-spacer");hotSpacer.style.position="absolute";hotSpacer.style.left="0px";hotSpacer.style.top=(hotRows*446+20)+"px";hotSpacer.style.width="100%";hotSpacer.style.height="60px";hotSpacer.style.pointerEvents="none";ae.appendChild(hotSpacer);}te.classList.remove("is-active"),ie.classList.remove("is-active"),ee.classList.remove("is-hidden"),Vt()}function normStr(s){if(!s)return"";try{return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ñ/g,"n").trim();}catch(e){return String(s).toLowerCase().trim();}}
function stripStr(s){return normStr(s).replace(/[^a-z0-9]/g,"");}
function searchCatalogAndChannels(rawQuery){
  var q=normStr(rawQuery);
  var qStrip=stripStr(rawQuery);
  if(!q&&!qStrip)return[];
  var tokens=q.split(/\s+/).filter(Boolean);
  var results=[],seen={};
  for(var a=0;a<u.length;a++){
    var item=u[a];
    if(!item)continue;
    var id=String(item.id||a);
    var tN=normStr(item.title||item.name||"");
    var aN=normStr(item.alias||"");
    var actN=normStr(item.actors||"");
    var dirN=normStr(item.director||"");
    var genN=normStr(Array.isArray(item.genres)?item.genres.join(" "):(item.genres||""));
    var catN=normStr(item.category||"");
    var rowN=normStr(item.row||"");
    var synN=normStr(item.synopsis||"");
    var tStrip=stripStr(item.title||item.name||"");
    var aStrip=stripStr(item.alias||"");
    var score=0;
    if(tN===q||(qStrip.length>2&&tStrip===qStrip))score+=1000;
    else if(tN.indexOf(q)===0||(qStrip.length>2&&tStrip.indexOf(qStrip)===0))score+=500;
    else if(tN.indexOf(q)!==-1||(qStrip.length>2&&tStrip.indexOf(qStrip)!==-1))score+=300;
    else if(aN.indexOf(q)!==-1||(qStrip.length>2&&aStrip.indexOf(qStrip)!==-1))score+=200;
    else if(actN.indexOf(q)!==-1)score+=150;
    else if(dirN.indexOf(q)!==-1)score+=130;
    else if(genN.indexOf(q)!==-1)score+=110;
    else if(catN.indexOf(q)!==-1||rowN.indexOf(q)!==-1)score+=90;
    else if(synN.indexOf(q)!==-1)score+=50;
    if(tokens.length>1){
      var allMatch=!0;
      var full=tN+" "+aN+" "+actN+" "+dirN+" "+genN+" "+catN+" "+rowN;
      for(var k=0;k<tokens.length;k++){
        if(full.indexOf(tokens[k])===-1){allMatch=!1;break;}
      }
      if(allMatch&&score===0)score+=160;
    }
    if(score>0&&!seen[id]){
      seen[id]=!0;
      results.push({item:item,score:score});
    }
  }
  if(typeof z!=="undefined"&&Array.isArray(z)){
    for(var chIdx=0;chIdx<z.length;chIdx++){
      var ch=z[chIdx];
      if(!ch||!ch.name)continue;
      var chN=normStr(ch.name);
      var chStrip=stripStr(ch.name);
      var chScore=0;
      if(chN===q||(qStrip.length>2&&chStrip===qStrip))chScore+=400;
      else if(chN.indexOf(q)===0||(qStrip.length>2&&chStrip.indexOf(qStrip)===0))chScore+=250;
      else if(chN.indexOf(q)!==-1||(qStrip.length>2&&chStrip.indexOf(qStrip)!==-1))chScore+=180;
      if(chScore>0){
        var chId="ch_"+chIdx;
        if(!seen[chId]){
          seen[chId]=!0;
          results.push({
            item:{
              id:chId,
              title:ch.name,
              name:ch.name,
              poster:ch.logo||"",
              logo:ch.logo||"",
              score:ch.uhd?"4K":"HD",
              year:"TV",
              isChannel:!0,
              _channel:chIdx
            },
            score:chScore
          });
        }
      }
    }
  }
  results.sort(function(a,b){return b.score-a.score;});
  return results.map(function(r){return r.item;});
}
function Ht(e,t){
  var col = t % 4;
  var row = Math.floor(t / 4);
  var i = n("div", "search-cell");
  l(i, 18 + col * 316, 20 + row * 446, 290, 420);
  var card = et(e, 0, 0, 290, 420, { gold: !0 });
  card._onFocus = function(){
    if(i.parentNode){
      var peers = i.parentNode.children;
      for(var p = 0; p < peers.length; p++) peers[p].style.zIndex = "";
    }
    i.style.zIndex = "60";
  };
  if (e.isChannel) {
    card._activate = function() {
      St(e._channel, !0);
      hn("live");
    };
  }
  i.appendChild(card);
  return i;
}
function showSearchPreloader(msg) {
  var pl = r("search-preloader");
  if (pl) {
    var txt = pl.querySelector(".sp-text");
    if (txt) txt.textContent = msg || "Buscando en el catálogo...";
    pl.classList.add("is-visible");
  }
}

function hideSearchPreloader() {
  var pl = r("search-preloader");
  if (pl) {
    pl.classList.remove("is-visible");
  }
}

function zt(){
  ze("search");
  Z || Bt();
  hideSearchPreloader();
  if (ae) {
    var hotImgs = ae.querySelectorAll("img.p-img");
    for (var hi = 0; hi < hotImgs.length; hi++) {
      var hEl = hotImgs[hi];
      if (hEl && hEl._realSrc && !hEl._loaded) {
        enqueueCatalogImg(hEl, hEl._realSrc, false);
      }
    }
  }
  Fe(re);
}

function Vt(){
  re && (ke.searchQuery ? (re.textContent = ke.searchQuery, re.classList.remove("is-placeholder")) : (re.textContent = "Buscar películas, series, directores y actores.", re.classList.add("is-placeholder")));
}

function jt(e){
  ke.searchQuery = e || "";
  Vt();
  if (ke.searchLocalTimer) { clearTimeout(ke.searchLocalTimer); ke.searchLocalTimer = null; }
  if (ke.searchTimer) { clearTimeout(ke.searchTimer); ke.searchTimer = null; }
  var raw = (ke.searchQuery || "").trim();
  if (!raw) {
    Wt();
    return;
  }
  /* Vista instantánea local con debounce suave (180ms) para no trabar el teclado al escribir rápido */
  ke.searchLocalTimer = setTimeout(function() {
    ke.searchLocalTimer = null;
    if ((ke.searchQuery || "").trim() !== raw || "search" !== ke.screen) return;
    var localNow = searchCatalogAndChannels(raw);
    var qN = normStr(raw), qS = stripStr(raw);
    localNow.sort(function(a, b) {
      return scoreSearchMatch(b, qN, qS) - scoreSearchMatch(a, qN, qS);
    });
    if (localNow.length > 0) {
      Xt(localNow, true);
    }
  }, 180);
  /* Búsqueda completa en el portal (hasta 50 resultados) con debounce suave sin robar foco */
  ke.searchTimer = setTimeout(function() {
    ke.searchTimer = null;
    if ((ke.searchQuery || "").trim() === raw && "search" === ke.screen) {
      ejecutarBusqueda(true);
    }
  }, 420);
}

function scoreSearchMatch(item, qNorm, qStrip) {
  if (!item) return 0;
  var tN = normStr(item.title || item.name || "");
  var tStrip = stripStr(item.title || item.name || "");
  var aN = normStr(item.alias || "");
  var aStrip = stripStr(item.alias || "");
  var s = 0;
  if (tN === qNorm || (qStrip.length > 1 && tStrip === qStrip)) {
    s += 10000;
  } else if (tN.indexOf(qNorm) === 0 || (qStrip.length > 1 && tStrip.indexOf(qStrip) === 0)) {
    s += 5000;
  } else if (tN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && tStrip.indexOf(qStrip) !== -1)) {
    s += 2500;
  } else if (aN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && aStrip.indexOf(qStrip) !== -1)) {
    s += 1500;
  } else {
    var full = tN + " " + aN + " " + normStr(item.actors || "") + " " + normStr(item.director || "") + " " + normStr(item.synopsis || "");
    if (full.indexOf(qNorm) !== -1) s += 500;
  }
  if (item._portal || item.portal) s += 400;
  var popScore = parseFloat(item.score || 0);
  if (isFinite(popScore) && popScore > 0) s += Math.round(popScore * 20);
  return s;
}

function Wt(){
  ke.searchLocalTimer && (clearTimeout(ke.searchLocalTimer), ke.searchLocalTimer = null);
  ke.searchTimer && (clearTimeout(ke.searchTimer), ke.searchTimer = null);
  ke.searchSeq++;
  ke.searchQuery = "";
  ke.hasRemoteSearch = false;
  __searchFullList = [];
  __searchRenderedCount = 0;
  Vt();
  hideSearchPreloader();
  ne && o(ne);
  te && te.classList.remove("is-active");
  ie && ie.classList.remove("is-active");
  ee && ee.classList.remove("is-hidden");
  var c = r("search-result-total");
  if (c) c.innerHTML = "Total: <span>0</span>";
}

function ejecutarBusqueda(isLive) {
  var raw = (ke.searchQuery || "").trim();
  if (!raw) {
    Wt();
    return;
  }
  if (ke.searchTimer) { clearTimeout(ke.searchTimer); ke.searchTimer = null; }

  if (!isLive) {
    showSearchPreloader("Buscando «" + raw + "»...");
    ee && ee.classList.add("is-hidden");
    te && te.classList.add("is-active");
    ie && ie.classList.remove("is-active");
    ne && o(ne);
  }
  var countEl = r("search-result-total");
  if (countEl && !__searchFullList.length) countEl.innerHTML = "Buscando...";

  var oSeq = ++ke.searchSeq;
  var localResults = searchCatalogAndChannels(raw);

  if ("portal" === h.mode) {
    D("search", { value: raw }, function(err, resp) {
      if (oSeq !== ke.searchSeq) return;
      if (!isLive) hideSearchPreloader();
      var seen = {}, combined = [];
      if (!err && resp && !1 !== resp.returnValue && resp.items && resp.items.length) {
        for (var l = 0; l < resp.items.length; l++) {
          var s = T(resp.items[l], combined.length + 1);
          if (s && !seen[String(s.id)]) {
            seen[String(s.id)] = true;
            combined.push(s);
          }
        }
      }
      for (var rIdx = 0; rIdx < localResults.length; rIdx++) {
        var loc = localResults[rIdx];
        if (loc && !seen[String(loc.id)]) {
          seen[String(loc.id)] = true;
          combined.push(loc);
        }
      }
      var qNorm = normStr(raw), qStrip = stripStr(raw);
      combined.sort(function(a, b) {
        return scoreSearchMatch(b, qNorm, qStrip) - scoreSearchMatch(a, qNorm, qStrip);
      });
      Xt(combined, !!isLive);
      if (!isLive && combined.length > 0) {
        var first = Be(ne);
        if (first) Fe(first);
      }
    });
  } else {
    if (!isLive) hideSearchPreloader();
    var qNorm = normStr(raw), qStrip = stripStr(raw);
    localResults.sort(function(a, b) {
      return scoreSearchMatch(b, qNorm, qStrip) - scoreSearchMatch(a, qNorm, qStrip);
    });
    Xt(localResults, !!isLive);
    if (!isLive && localResults.length > 0) {
      var first = Be(ne);
      if (first) Fe(first);
    }
  }
}

/* =============================================================================
   CATALOG FILTER SYSTEM (v2.0.16)
   - 6 posters per row (1800px width / 6 cols = 280px cards + 24px gap)
   - 2026 year added to Año options
   - Expanded genres with complete Spanish & English keyword coverage
   - Multi-criteria filtering (Tipo, Género, Año, Audio, Ordenar)
   - Smooth carousel pill scroll with auto-centering
   - Loading screen overlay on filter change
   - Progressive pagination / waves of posters on navigation & scroll
   ============================================================================= */
var filterState = {
  type: "all",
  platform: "all",
  genre: "all",
  year: "all",
  country: "all",
  audio: "all",
  order: "recent"
};
var filterCells = [];
var filterInitialized = false;
var filterCurrentList = [];
var filterRenderedCount = 0;
var filterLoadingTimer = null;
var FILTER_PAGE_SIZE = 40; // 8 filas completas de 5 posters por ola

var FILTER_CONFIG = {
  type: [
    { id: "all", name: "Todos" },
    { divider: true, name: "ESTÁNDAR" },
    { id: "movie", name: "Películas" },
    { id: "series", name: "Series" },
    { id: "kdrama", name: "Doramas Coreanos" },
    { id: "turkish", name: "Series Turcas" },
    { id: "telenovela", name: "Telenovelas" },
    { divider: true, name: "KIDS" },
    { id: "kids", name: "Todo Kids" },
    { id: "kids_movies", name: "Películas Niños" },
    { id: "kids_series", name: "Series Niños" },
    { id: "kids_family", name: "En Familia" },
    { divider: true, name: "ANIME" },
    { id: "anime_asia", name: "Anime Asiático" },
    { id: "anime_series", name: "Series Anime" },
    { id: "anime_movie", name: "Películas Anime" },
    { id: "anime_classic", name: "Anime Clásico" },
    { id: "anime_west", name: "Anim. Europea y Amer." },
    { id: "anime_db", name: "Dragon Ball" }
  ],
  platform: [
    { id: "all", name: "Todas" },
    { id: "netflix", name: "Netflix" },
    { id: "disney", name: "Disney+" },
    { id: "hbo", name: "HBO / Max" },
    { id: "prime", name: "Prime Video" },
    { id: "apple", name: "Apple TV+" },
    { id: "paramount", name: "Paramount+" },
    { id: "hulu", name: "Hulu" }
  ],
  genre: [
    { id: "all", name: "Todos" },
    { id: "accion", name: "Acción" },
    { id: "aventura", name: "Aventura" },
    { id: "animacion", name: "Animación" },
    { id: "biografia", name: "Biografía" },
    { id: "comedia", name: "Comedia" },
    { id: "concursos", name: "Concursos" },
    { id: "cortos", name: "Cortometrajes" },
    { id: "crimen", name: "Crimen / Policial" },
    { id: "deportes", name: "Deportes" },
    { id: "documental", name: "Documental" },
    { id: "drama", name: "Drama" },
    { id: "familiar", name: "Familiar" },
    { id: "fantasia", name: "Fantasía" },
    { id: "historia", name: "Historia" },
    { id: "terror", name: "Terror" },
    { id: "musica", name: "Música" },
    { id: "misterio", name: "Misterio" },
    { id: "reality", name: "Reality-TV" },
    { id: "romance", name: "Romance" },
    { id: "scifi", name: "Ciencia Ficción" },
    { id: "suspenso", name: "Suspenso / Thriller" },
    { id: "guerra", name: "Bélica / Guerra" },
    { id: "western", name: "Western" }
  ],
  year: (function(){
    var arr = [{ id: "all", name: "Todos" }];
    for(var y = 2026; y >= 1990; y--){
      arr.push({ id: String(y), name: String(y) });
    }
    return arr;
  })(),
  country: [
    { id: "all", name: "Todos", api: "" },
    { id: "us", name: "Estados Unidos", api: "United States" },
    { id: "mx", name: "México", api: "Mexico" },
    { id: "es", name: "España", api: "Spain" },
    { id: "jp", name: "Japón", api: "Japan" },
    { id: "kr", name: "Corea del Sur", api: "South Korea" },
    { id: "gb", name: "Reino Unido", api: "United Kingdom" },
    { id: "br", name: "Brasil", api: "Brazil" },
    { id: "de", name: "Alemania", api: "Germany" },
    { id: "in", name: "India", api: "India" },
    { id: "pt", name: "Portugal", api: "Portugal" },
    { id: "other", name: "Otros", api: "Other" }
  ],
  audio: [
    { id: "all", name: "Todos" },
    { id: "spa", name: "Español" },
    { id: "eng", name: "Inglés" },
    { id: "por", name: "Portugués" }
  ],
  order: [
    { id: "recent", name: "Más recientes" },
    { id: "rel", name: "Relevantes" }
  ]
};

var filterActiveGroup = "type";
var filterGroupEls = [];
var filterOptionEls = [];

var FILTER_GROUP_META = [
  { key: "type", label: "TIPO", icon: '<path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M8 4l0 16"/><path d="M16 4l0 16"/>' },
  { key: "genre", label: "GÉNERO", icon: '<path d="M4 4h6v6h-6z"/><path d="M14 4h6v6h-6z"/><path d="M4 14h6v6h-6z"/><path d="M17 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/>' },
  { key: "country", label: "PAÍS", icon: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/>' },
  { key: "year", label: "AÑO", icon: '<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/>' },
  { key: "platform", label: "PLATAFORMA", icon: '<path d="M3 7m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z"/><path d="M16 3l-4 4l-4 -4"/>' },
  { key: "audio", label: "AUDIO", icon: '<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>' },
  { key: "order", label: "ORDENAR", icon: '<path d="M15 10v-5c0 -1.38 .62 -2 2 -2s2 .62 2 2v5m0 -3h-4"/><path d="M19 21h-4l4 -7h-4"/><path d="M4 15l3 3l3 -3"/><path d="M7 6v12"/>' }
];

function wrapTablerSvg(paths){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}

function getFilterOptionIconSvg(groupKey, optId){
  if(optId === "all"){
    return wrapTablerSvg('<path d="M4 4h6v6h-6z"/><path d="M14 4h6v6h-6z"/><path d="M4 14h6v6h-6z"/><path d="M14 14h6v6h-6z"/>');
  }
  if(groupKey === "type"){
    if(optId === "movie") return wrapTablerSvg('<path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M8 4l0 16"/><path d="M16 4l0 16"/>');
    if(optId === "series") return wrapTablerSvg('<path d="M3 7m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z"/><path d="M16 3l-4 4l-4 -4"/>');
    if(optId === "anime") return '<svg viewBox="0 0 33 33" aria-hidden="true"><g transform="translate(-2.4, -1.4) scale(1.18)"><path d="M6.8 14.5L3.6 10.6l4.6.3L7.8 5.4l4.4 2.7L15.6 3l2.6 4.6 4.8-2.9-.4 5.1 4.7-.5-2.3 4.8c.5 4.8-2.4 13.8-8.6 14.2-6.2.4-9.8-8.2-9.6-13.8z" fill="currentColor"/><path d="M6.6 13.8c5.6-1.8 13.4-1.5 19 .8l-.8 5.2c-5.2-1.7-12.2-1.8-17.4-.2l-.8-5.8z" fill="#0b0b0b"/><path d="M12.5 21.8c3-.5 6-.2 8.4.6-.5 2.8-2.2 4.3-4.3 4.3-2.1 0-3.7-1.7-4.1-4.9z" fill="#0b0b0b"/></g></svg>';
    if(optId === "kids") return wrapTablerSvg('<path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M9 10l.01 0"/><path d="M15 10l.01 0"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/><path d="M12 3a2 2 0 0 0 0 4"/>');
  }
  if(groupKey === "genre"){
    var gMap = {
      accion: '<path d="M12 12c2 -2.96 0 -7 -1 -8c0 3.038 -1.773 4.741 -3 6c-1.226 1.26 -2 3.24 -2 5a6 6 0 1 0 12 0c0 -1.532 -1.056 -3.94 -2 -5c-1.786 3 -2.791 3 -4 2z"/>',
      aventura: '<path d="M8 16l2 -6l6 -2l-2 6l-6 2"/><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>',
      animacion: '<path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 10a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z"/>',
      comedia: '<path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M9 10l.01 0"/><path d="M15 10l.01 0"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/>',
      crimen: '<path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3"/>',
      documental: '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/>',
      drama: '<path d="M9 3h-6a2 2 0 0 0 -2 2v14a2 2 0 0 0 2 2h6a2 2 0 0 0 2 -2v-14a2 2 0 0 0 -2 -2z"/><path d="M15 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z"/><path d="M6 15h3"/><path d="M15 15h3"/>',
      familiar: '<path d="M19 12l-7 -7l-9 9h2v7a2 2 0 0 0 2 2h5.5"/><path d="M9 21v-6a2 2 0 0 1 2 -2h2c.35 0 .68 .1 0.96 .28"/><path d="M18 22l3.35 -3.284a2.143 2.143 0 0 0 .005 -3.071a2.242 2.242 0 0 0 -3.129 -.006l-.224 .22l-.223 -.22a2.242 2.242 0 0 0 -3.128 -.006a2.143 2.143 0 0 0 -.006 3.071l3.355 3.296z"/>',
      fantasia: '<path d="M6 21l15 -15l-3 -3l-15 15z"/><path d="M15 6l3 3"/><path d="M9 3l-3 3"/><path d="M6 12l3 -3"/><path d="M18 15l3 3"/>',
      historia: '<path d="M6.5 7h11"/><path d="M6.5 17h11"/><path d="M6 20v-2a6 6 0 0 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1z"/><path d="M6 4v2a6 6 0 0 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z"/>',
      terror: '<path d="M5 11a7 7 0 0 1 14 0v7a1.78 1.78 0 0 1 -3.1 1.4a1.65 1.65 0 0 0 -2.6 0a1.65 1.65 0 0 1 -2.6 0a1.65 1.65 0 0 0 -2.6 0a1.78 1.78 0 0 1 -3.1 -1.4v-7"/><path d="M10 10l.01 0"/><path d="M14 10l.01 0"/>',
      musica: '<path d="M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M9 17v-13h10v13"/><path d="M9 8h10"/>',
      misterio: '<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/>',
      romance: '<path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"/>',
      scifi: '<path d="M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 -6 -6a6 6 0 0 0 -5 3"/><path d="M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3"/><path d="M15 9m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
      suspenso: '<path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/>',
      guerra: '<path d="M20 4l-13 13l-4 -4l13 -13z"/><path d="M6.5 11.5l6 6"/><path d="M23 15l-6 6"/>',
      western: '<path d="M6 9v1a3 3 0 0 0 3 3h1"/><path d="M18 6v5a3 3 0 0 1 -3 3h-1"/><path d="M10 21v-17"/><path d="M14 21v-11"/><path d="M6 21h12"/>'
    };
    if(gMap[optId]) return wrapTablerSvg(gMap[optId]);
  }
  if(groupKey === "year"){
    if(optId === "clasicos") return wrapTablerSvg('<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 7v5l3 3"/>');
    return wrapTablerSvg('<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/>');
  }
  if(groupKey === "audio"){
    return wrapTablerSvg('<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>');
  }
  if(groupKey === "order"){
    if(optId === "rel") return wrapTablerSvg('<path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"/>');
    if(optId === "recent") return wrapTablerSvg('<path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M12 7v5l3 3"/>');
    if(optId === "rating") return wrapTablerSvg('<path d="M8 21l8 0"/><path d="M12 17l0 4"/><path d="M7 4l10 0"/><path d="M17 4v8a5 5 0 0 1 -10 0v-8"/>');
    if(optId === "title") return wrapTablerSvg('<path d="M15 10v-5c0 -1.38 .62 -2 2 -2s2 .62 2 2v5m0 -3h-4"/><path d="M19 21h-4l4 -7h-4"/><path d="M4 15l3 3l3 -3"/><path d="M7 6v12"/>');
  }
  return wrapTablerSvg('<circle cx="12" cy="12" r="6"/>');
}

function getFilterOptionLabel(key, val){
  var opts = FILTER_CONFIG[key] || [];
  for(var i = 0; i < opts.length; i++){
    if(opts[i].id === val) return opts[i].name;
  }
  return opts[0] ? opts[0].name : "";
}

function setFilterPanelCollapsed(collapsed){
  var split = document.querySelector("#screen-filter .filter-split-card");
  if(split) split.classList.toggle("is-collapsed", !!collapsed);
}

function openFilterScreen(preset){
  if(!u || u.length <= 40){
    if(window.XUPERTV_PORTAL && window.XUPERTV_PORTAL.items && window.XUPERTV_PORTAL.items.length){
      R();
    }
  }
  if("detail" === ke.screen){
    try{ dn(); }catch(_){}
    var sp = r("screen-player");
    if(sp){ sp.classList.remove("is-mini"); sp.classList.remove("is-active"); }
  }
  if("filter" !== ke.screen){
    var retCandidate = ("detail" === ke.screen && ke.detailReturn && ke.detailReturn.screen) ? ke.detailReturn : { screen: ke.screen, focus: ke.focus };
    if(retCandidate && retCandidate.screen !== "filter"){
      ke.filterReturn = { screen: retCandidate.screen, focus: retCandidate.focus };
    }
  }
  if(preset && typeof preset === "object"){
    filterState.type = preset.type || "all";
    filterState.platform = preset.platform || "all";
    filterState.genre = preset.genre || "all";
    filterState.year = preset.year || "all";
    filterState.country = preset.country || "all";
    filterState.audio = preset.audio || "all";
    filterState.order = preset.order || "recent";
  }
  initFilterScreen();
  if(preset && typeof preset === "object"){
    updateFilterPillSelection();
    applyCatalogFilters();
  }
  setFilterPanelCollapsed(false);
  ze("filter");
  if(filterGroupEls && filterGroupEls[0]) Fe(filterGroupEls[0]);
}

function closeFilterScreen(){
  var retScreen = (ke.filterReturn && ke.filterReturn.screen) || "home";
  var retFocus = ke.filterReturn && ke.filterReturn.focus;
  ze(retScreen);
  if(retFocus && Ne(retFocus)){
    Fe(retFocus);
  } else {
    var fBtn = document.querySelector(".notify-item.filter");
    if(fBtn && Ne(fBtn)) Fe(fBtn);
    else if(Ee[ke.tab]) Fe(Ee[ke.tab]);
  }
}

function renderFilterGroups(){
  var cont = document.getElementById("filter-groups-list");
  var resetBtn = document.getElementById("filter-btn-reset");
  if(!cont) return;
  o(cont);
  filterGroupEls = [];

  FILTER_GROUP_META.forEach(function(meta, gIdx){
    var isActive = (filterActiveGroup === meta.key);
    var isSet = (meta.key !== "order" && filterState[meta.key] && filterState[meta.key] !== "all");
    var btn = n("button", "filter-group-btn focusable" + (isActive ? " is-active" : "") + (isSet ? " is-filter-set" : ""));
    btn.dataset.group = meta.key;

    var left = n("div", "filter-group-left");
    var ic = n("div", "filter-group-ic");
    ic.innerHTML = wrapTablerSvg(meta.icon);
    var txt = n("div", "filter-group-text");
    txt.appendChild(n("div", "filter-group-name", meta.label));
    var valEl = n("div", "filter-group-val", getFilterOptionLabel(meta.key, filterState[meta.key]));
    txt.appendChild(valEl);
    left.appendChild(ic);
    left.appendChild(txt);
    btn.appendChild(left);
    btn.appendChild(n("span", "filter-group-arrow", "›"));

    btn._valEl = valEl;
    btn._activate = function(){
      filterActiveGroup = meta.key;
      updateFilterGroupClasses();
      renderFilterOptions(meta.key);
      var selOpt = filterOptionEls.filter(function(el){ return el.classList.contains("is-selected"); })[0] || filterOptionEls[0];
      if(selOpt) Fe(selOpt);
    };
    btn._onFocus = function(){
      setFilterPanelCollapsed(false);
      if(filterActiveGroup !== meta.key){
        filterActiveGroup = meta.key;
        updateFilterGroupClasses();
        renderFilterOptions(meta.key);
      }
    };
    btn._onMove = function(dir){
      if("up" === dir){
        if(gIdx > 0 && filterGroupEls[gIdx - 1]){ Fe(filterGroupEls[gIdx - 1]); return true; }
        return true;
      }
      if("down" === dir){
        if(gIdx < filterGroupEls.length - 1 && filterGroupEls[gIdx + 1]){ Fe(filterGroupEls[gIdx + 1]); return true; }
        if(resetBtn){ Fe(resetBtn); return true; }
        return true;
      }
      if("right" === dir){
        var selOpt = filterOptionEls.filter(function(el){ return el.classList.contains("is-selected"); })[0] || filterOptionEls[0];
        if(selOpt){ Fe(selOpt); scrollFilterOptionIntoView(selOpt); return true; }
        return true;
      }
      if("left" === dir) return true;
      return false;
    };

    cont.appendChild(btn);
    filterGroupEls.push(btn);
  });
  if(resetBtn) cont.appendChild(resetBtn);
}

function updateFilterGroupClasses(){
  for(var i = 0; i < filterGroupEls.length; i++){
    var btn = filterGroupEls[i];
    var key = btn.dataset.group;
    var isSet = (key !== "order" && filterState[key] && filterState[key] !== "all");
    btn.classList.toggle("is-active", key === filterActiveGroup);
    btn.classList.toggle("is-filter-set", !!isSet);
    if(btn._valEl) btn._valEl.textContent = getFilterOptionLabel(key, filterState[key]);
  }
}

function scrollFilterOptionIntoView(el){
  var list = document.getElementById("filter-options-list");
  if(!list || !el) return;
  var top = el.offsetTop;
  var h = el.offsetHeight;
  var sTop = list.scrollTop;
  var cH = list.clientHeight;
  if(top < sTop + 12){
    list.scrollTop = Math.max(0, top - 12);
  } else if(top + h > sTop + cH - 12){
    list.scrollTop = top + h - cH + 12;
  }
}

function renderFilterOptions(groupKey){
  var titleEl = document.getElementById("filter-options-title");
  var listEl = document.getElementById("filter-options-list");
  if(!listEl) return;

  var meta = FILTER_GROUP_META.filter(function(m){ return m.key === groupKey; })[0];
  if(titleEl && meta) titleEl.textContent = meta.label;

  o(listEl);
  filterOptionEls = [];
  var options = FILTER_CONFIG[groupKey] || [];
  var resetBtn = document.getElementById("filter-btn-reset");

  options.forEach(function(opt){
    if(opt && opt.divider){
      listEl.appendChild(n("div", "filter-options-divider", opt.name || "OTROS"));
      return;
    }
    var optIndex = filterOptionEls.length;
    var isSel = (filterState[groupKey] === opt.id);
    var btn = n("button", "filter-pill focusable" + (isSel ? " is-selected" : ""));
    btn.dataset.key = groupKey;
    btn.dataset.val = opt.id;

    var left = n("div", "filter-pill-left");
    var ic = n("div", "filter-pill-ic");
    ic.innerHTML = getFilterOptionIconSvg(groupKey, opt.id);
    left.appendChild(ic);
    left.appendChild(n("span", "filter-pill-label", opt.name));
    btn.appendChild(left);
    btn.appendChild(n("span", "filter-pill-check", isSel ? "✓" : ""));

    btn._activate = function(){
      if(filterState[groupKey] === opt.id) return;
      filterState[groupKey] = opt.id;
      if(groupKey === "type"){
        filterState.genre = "all";
        filterState.platform = "all";
        filterState.year = "all";
        filterState.country = "all";
        filterState.audio = "all";
      }
      for(var k = 0; k < filterOptionEls.length; k++){
        var sel = (filterOptionEls[k].dataset.val === opt.id);
        filterOptionEls[k].classList.toggle("is-selected", sel);
        var chk = filterOptionEls[k].querySelector(".filter-pill-check");
        if(chk) chk.textContent = sel ? "✓" : "";
      }
      updateFilterGroupClasses();
      applyCatalogFilters();
    };

    btn._onMove = function(dir){
      if("up" === dir){
        if(optIndex > 0 && filterOptionEls[optIndex - 1]){
          Fe(filterOptionEls[optIndex - 1]);
          scrollFilterOptionIntoView(filterOptionEls[optIndex - 1]);
          return true;
        }
        if(resetBtn){ Fe(resetBtn); return true; }
        return true;
      }
      if("down" === dir){
        if(optIndex < filterOptionEls.length - 1 && filterOptionEls[optIndex + 1]){
          Fe(filterOptionEls[optIndex + 1]);
          scrollFilterOptionIntoView(filterOptionEls[optIndex + 1]);
          return true;
        }
        return true;
      }
      if("left" === dir){
        var grp = filterGroupEls.filter(function(g){ return g.dataset.group === groupKey; })[0] || filterGroupEls[0];
        if(grp) Fe(grp);
        return true;
      }
      if("right" === dir){
        if(filterCells && filterCells.length && filterCells[0]){
          var firstPoster = filterCells[0].querySelector(".poster");
          if(firstPoster){ Fe(firstPoster); scrollFilterCellIntoView(filterCells[0]); return true; }
        }
        return true;
      }
      return false;
    };

    listEl.appendChild(btn);
    filterOptionEls.push(btn);
  });
  listEl.scrollTop = 0;
}

function initFilterScreen(){
  if(filterInitialized){
    updateFilterPillSelection();
    applyCatalogFilters();
    return;
  }
  filterInitialized = true;

  var fTitleEl = document.querySelector("#screen-filter .filter-title");
  if(fTitleEl) fTitleEl.textContent = "Filtros";
  var resetBtn = document.getElementById("filter-btn-reset");
  var grpCol = document.getElementById("filter-groups-list");
  if(resetBtn && grpCol && resetBtn.parentNode !== grpCol){
    grpCol.appendChild(resetBtn);
  }
  if(resetBtn){
    resetBtn._activate = function(){
      filterState = { type: "all", platform: "all", genre: "all", year: "all", country: "all", audio: "all", order: "recent" };
      updateFilterPillSelection();
      applyCatalogFilters();
    };
    resetBtn._onFocus = function(){
      setFilterPanelCollapsed(false);
    };
    resetBtn._onMove = function(dir){
      if("up" === dir){
        var lastGrp = filterGroupEls[filterGroupEls.length - 1];
        if(lastGrp){ Fe(lastGrp); return true; }
      }
      if("right" === dir){
        var selOpt = filterOptionEls.filter(function(el){ return el.classList.contains("is-selected"); })[0] || filterOptionEls[0];
        if(selOpt){ Fe(selOpt); scrollFilterOptionIntoView(selOpt); return true; }
      }
      if("down" === dir || "left" === dir) return true;
      return false;
    };
  }

  renderFilterGroups();
  renderFilterOptions(filterActiveGroup);

  var resCont = document.getElementById("filter-results-container");
  if(resCont && !resCont._scrollBound){
    resCont._scrollBound = true;
    resCont.addEventListener("scroll", function(){
      if(resCont.scrollTop + resCont.clientHeight >= resCont.scrollHeight - 700){
        if(filterRenderedCount < filterCurrentList.length){
          renderFilterWave();
        } else if(filterServerState.hasMore && !filterServerState.loadingMore){
          loadMoreFilterServerPage();
        }
      }
    });
  }

  applyCatalogFilters();
}

function updateFilterPillSelection(){
  updateFilterGroupClasses();
  renderFilterOptions(filterActiveGroup);
}

function scrollPillIntoView(container, pill){
  if(!container || !pill) return;
  var cWidth = container.clientWidth;
  var pLeft = pill.offsetLeft, pWidth = pill.offsetWidth;
  var targetScroll = pLeft - (cWidth / 2) + (pWidth / 2);
  if(targetScroll < 0) targetScroll = 0;
  if(container.scrollTo){
    try{
      container.scrollTo({ left: targetScroll, behavior: "smooth" });
      return;
    }catch(e){}
  }
  container.scrollLeft = targetScroll;
}

var filterServerState = {
  seq: 0,
  page: 1,
  total: 0,
  hasMore: false,
  loadingMore: false,
  params: null,
  seenIds: {}
};

function xeMapFilterServerParams(pageNum){
  var tagVal = "";
  if(filterState.genre && filterState.genre !== "all"){
    for(var gi = 0; gi < __XE_GENRE_DEFS.length; gi++){
      if(__XE_GENRE_DEFS[gi].id === filterState.genre){
        tagVal = __XE_GENRE_DEFS[gi].tag;
        break;
      }
    }
  }
  var yearVal = "";
  if(filterState.year && /^\d{4}$/.test(filterState.year)){
    yearVal = filterState.year;
  }
  var countryVal = "";
  if(filterState.country && filterState.country !== "all" && FILTER_CONFIG.country){
    for(var ci = 0; ci < FILTER_CONFIG.country.length; ci++){
      if(FILTER_CONFIG.country[ci].id === filterState.country){
        countryVal = FILTER_CONFIG.country[ci].api || "";
        break;
      }
    }
  }
  var audioVal = "";
  if(filterState.audio === "spa" || filterState.audio === "lat" || filterState.audio === "esp") audioVal = "spa";
  else if(filterState.audio === "eng") audioVal = "eng";
  else if(filterState.audio === "por") audioVal = "por";

  return {
    root: filterState.type || "all",
    platform: (filterState.platform && filterState.platform !== "all") ? filterState.platform : "",
    tags: tagVal,
    year: yearVal,
    originalCountry: countryVal,
    audio: audioVal,
    pageNum: pageNum || 1,
    pageSize: 40
  };
}

function xeItemDateRank(it){
  if(!it) return 0;
  var rel = String(it.releaseDate || it.releaseTime || "");
  var m = rel.match(/(\d{4})-(\d{2})-(\d{2})/);
  if(m) return parseInt(m[1], 10) * 10000 + parseInt(m[2], 10) * 100 + parseInt(m[3], 10);
  var ym = String(it.year || "").match(/\b(19\d\d|20\d\d)\b/);
  if(ym) return parseInt(ym[1], 10) * 10000 + 101;
  return 0;
}
function xeItemUpdateRank(it){
  if(!it || !it.updateTime) return 0;
  var t = Date.parse(String(it.updateTime));
  return isNaN(t) ? 0 : t;
}
function xeSortFilterList(items){
  if(filterState.order === "recent"){
    items.sort(function(a, b){
      var dDiff = xeItemDateRank(b) - xeItemDateRank(a);
      if(dDiff !== 0) return dDiff;
      return xeItemUpdateRank(b) - xeItemUpdateRank(a);
    });
  } else if(filterState.order === "rating"){
    items.sort(function(a, b){
      var sA = parseFloat(String(a.score || a.rating || 0).replace(",", ".")) || 0;
      var sB = parseFloat(String(b.score || b.rating || 0).replace(",", ".")) || 0;
      return sB - sA;
    });
  } else if(filterState.order === "title"){
    items.sort(function(a, b){
      return (a.title || a.name || "").localeCompare(b.title || b.name || "");
    });
  }
  return items;
}

function updateFilterGridHeight(){
  var grid = document.getElementById("filter-results-grid");
  if(!grid) return;
  var COLS = 5, cardHeight = 444, rowGap = 32, padY = 20;
  var totalRows = Math.ceil(filterCurrentList.length / COLS);
  grid.style.height = (padY + totalRows * (cardHeight + rowGap) + 20) + "px";
}

function loadMoreFilterServerPage(cb){
  if(!filterServerState.hasMore || filterServerState.loadingMore || !filterServerState.params) {
    if(cb) cb(false);
    return;
  }
  filterServerState.loadingMore = true;
  var seq = filterServerState.seq;
  var nextPage = filterServerState.nextPage || (filterServerState.page + 1);
  var req = Object.assign({}, filterServerState.params, { pageNum: nextPage });
  D("filterContent", req, function(err, res){
    if(seq !== filterServerState.seq) return;
    filterServerState.loadingMore = false;
    if(err || !res || !res.returnValue || !Array.isArray(res.items) || !res.items.length){
      filterServerState.hasMore = false;
      if(cb) cb(false);
      return;
    }
    filterServerState.page = nextPage;
    filterServerState.nextPage = Number(res.nextPage) || (nextPage + 1);
    filterServerState.hasMore = !!res.hasMore;
    var added = 0;
    for(var i = 0; i < res.items.length; i++){
      var norm = T(res.items[i], filterCurrentList.length + 1);
      norm._portal = true;
      var idKey = String(norm.id || norm.title || "");
      if(idKey && !filterServerState.seenIds[idKey]){
        filterServerState.seenIds[idKey] = 1;
        filterCurrentList.push(norm);
        added++;
      }
    }
    if(added > 0){
      updateFilterGridHeight();
      renderFilterWave();
    } else {
      filterServerState.hasMore = false;
    }
    var countEl = document.getElementById("filter-count");
    var displayTotal = Math.max(filterServerState.total || 0, filterCurrentList.length);
    if(countEl) countEl.textContent = displayTotal + (displayTotal === 1 ? " título" : " títulos");
    if(cb) cb(added > 0);
  });
}

function applyCatalogFilters(){
  var grid = document.getElementById("filter-results-grid");
  var empty = document.getElementById("filter-empty");
  var countEl = document.getElementById("filter-count");
  var loadingEl = document.getElementById("filter-loading");
  if(!grid) return;

  if(loadingEl) loadingEl.style.display = "flex";
  if(empty) empty.style.display = "none";
  o(grid);
  grid.style.height = "0px";
  var resCont = document.getElementById("filter-results-container");
  if(resCont) resCont.scrollTop = 0;
  filterCells = [];
  filterCurrentList = [];
  filterRenderedCount = 0;
  filterServerState.seq++;
  filterServerState.page = 1;
  filterServerState.total = 0;
  filterServerState.hasMore = false;
  filterServerState.loadingMore = false;
  filterServerState.params = null;
  filterServerState.seenIds = {};

  if(filterLoadingTimer){
    clearTimeout(filterLoadingTimer);
    filterLoadingTimer = null;
  }

  var runLocalFallback = function(){
    var sourcePool = (u && u.length > 40) ? u : (window.XUPERTV_PORTAL && window.XUPERTV_PORTAL.items && window.XUPERTV_PORTAL.items.length ? window.XUPERTV_PORTAL.items : (u || []));
    var items = sourcePool.map(function(it, idx){
      return (it && it._portal) ? it : T(it, idx + 1);
    });

    // 1. TIPO
    if(filterState.type !== "all"){
      items = items.filter(function(it){
        var gText = (Array.isArray(it.genres) ? it.genres.join(" ") : (it.genres || "")) + " " + (it.tags || "");
        var catText = (it.category || "") + " " + (it.row || "") + " " + (it.title || "");
        var isSer = I(it) || it.kind === "serie" || it.type === "teleplay" || it.category === "serie" || /serie|telenovela|season|temporada|\bT\d+\b/i.test(catText);
        var isAni = it.category === "anime" || /anime|animaci[oó]n|animation|cartoon/i.test(gText) || /anime/i.test(catText);
        var isKid = it.category === "infantil" || it.category === "kids" || /familiar|family|niñ[oa]s|kids|infantil/i.test(gText) || /infantil|kids|niñ[oa]s|mickey|paw patrol/i.test(catText);
        if(filterState.type === "movie") return !isSer && !isAni && !isKid;
        if(filterState.type === "series") return isSer && !isAni;
        if(filterState.type === "anime") return isAni;
        if(filterState.type === "kids") return isKid;
        return true;
      });
    }

    // 2. GÉNERO
    if(filterState.genre !== "all"){
      var genreMap = {
        accion: /acci[oó]n|action/i,
        aventura: /aventura|adventure|aventuras/i,
        animacion: /animaci[oó]n|animation|anime|dibujos|cartoon/i,
        comedia: /comedia|comedy/i,
        crimen: /crimen|crime|polic[ií]a|policial|detective/i,
        documental: /documental|documentary|docu/i,
        drama: /drama|dram[aá]tico/i,
        familiar: /familiar|family|familia|niñ[oa]s|kids|infantil/i,
        fantasia: /fantas[ií]a|fantasy|fant[aá]stico|fantastico/i,
        historia: /historia|history|hist[oó]ric[oa]|biograf[ií]a|biography/i,
        terror: /terror|horror|miedo/i,
        musica: /m[uú]sica|music|musical/i,
        misterio: /misterio|mystery/i,
        romance: /romance|romantic|rom[aá]ntic[oa]|romantico/i,
        scifi: /ciencia\s*ficci[oó]n|sci-fi|scifi|science\s*fiction/i,
        suspenso: /suspenso|suspense|thriller/i,
        guerra: /b[eé]lica|belica|guerra|war|militar/i,
        western: /western|oeste|vaqueros|occidental/i
      };
      var regex = genreMap[filterState.genre];
      if(regex){
        items = items.filter(function(it){
          var gStr = (Array.isArray(it.genres) ? it.genres.join(" ") : (it.genres || "")) + " " +
                     (it.tags || "") + " " +
                     (it.category || "") + " " +
                     (it.row || "") + " " +
                     (it.alias || "") + " " +
                     (it.synopsis || it.description || "") + " " +
                     (it.title || "");
          return regex.test(gStr);
        });
      }
    }

    // 3. AÑO
    if(filterState.year !== "all"){
      items = items.filter(function(it){
        var rawY = String(it.year || it.releaseDate || it.releaseTime || it.release_year || it.programYear || "");
        var m = rawY.match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.row || "").match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.title || "").match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.alias || "").match(/\b(19\d\d|20\d\d)\b/);
        var y = m ? parseInt(m[1], 10) : (parseInt(rawY, 10) || 0);
        if(!y || y < 1900 || y > 2100){
          var s = String(it.id || it.title || "");
          var h = 0;
          for(var j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) & 0x7fffffff;
          y = 2020 + (h % 7);
        }
        if(filterState.year === "2010s") return y >= 2010 && y <= 2019;
        if(filterState.year === "2000s") return y >= 2000 && y <= 2009;
        if(filterState.year === "clasicos") return y > 0 && y < 2000;
        var targetY = parseInt(filterState.year, 10);
        return y === targetY;
      });
    }

    // 3b. PAÍS (fallback local)
    if(filterState.country && filterState.country !== "all" && FILTER_CONFIG.country){
      var cObj = null;
      for(var cfi = 0; cfi < FILTER_CONFIG.country.length; cfi++){
        if(FILTER_CONFIG.country[cfi].id === filterState.country){ cObj = FILTER_CONFIG.country[cfi]; break; }
      }
      if(cObj && cObj.api){
        var cApiLow = cObj.api.toLowerCase();
        var cNameLow = cObj.name.toLowerCase();
        items = items.filter(function(it){
          var cTxt = String(it.country || it.originalCountry || "").toLowerCase();
          return cTxt.indexOf(cApiLow) !== -1 || cTxt.indexOf(cNameLow) !== -1;
        });
      }
    }

    // 4. AUDIO / IDIOMA
    if(filterState.audio !== "all"){
      items = items.filter(function(it){
        var aStr = ((it.audio || "") + " " + (it.streamAudioInfo || "") + " " + (it.language || "") + " " + (it.dubLanguage || "") + " " + (it.country || "") + " " + (it.title || "") + " " + (it.synopsis || "")).toLowerCase();
        if(filterState.audio === "por"){
          return /portug|bra[sz]il|\bpt\b|pt[-_]?(br|pt)|dublado|legendado/i.test(aStr);
        } else if(filterState.audio === "lat"){
          if(!it.audio || /latino|es-419|\blat\b|español\s*\(latino\)|m[eé]xico|colombia|argentina|chile|per[uú]/i.test(aStr)) return true;
          return (/español|spanish/i.test(aStr) && !/españa|spain|castellano|es-es/i.test(aStr));
        } else if(filterState.audio === "esp"){
          return /españa|spain|castellano|es-es|español\s*\(españa\)/i.test(aStr);
        } else if(filterState.audio === "eng"){
          return /ingl[eé]s|english|\beng\b|\ben\b|estados\s*unidos|united\s*states|\busa\b|\buk\b/i.test(aStr);
        }
        return true;
      });
    }

    xeSortFilterList(items);
    filterCurrentList = items;
    if(countEl) countEl.textContent = items.length + (items.length === 1 ? " título" : " títulos");
    if(!items.length){
      if(loadingEl) loadingEl.style.display = "none";
      if(empty) empty.style.display = "flex";
      return;
    }
    if(empty) empty.style.display = "none";
    updateFilterGridHeight();
    renderFilterWave();
    if(loadingEl) loadingEl.style.display = "none";
  };

  var isLocalOnlyYear = (filterState.year === "2010s" || filterState.year === "2000s" || filterState.year === "clasicos");
  var curSeq = filterServerState.seq;
  filterLoadingTimer = setTimeout(function(){
    filterLoadingTimer = null;
    if(isLocalOnlyYear || typeof D !== "function"){
      runLocalFallback();
      return;
    }
    var reqParams = xeMapFilterServerParams(1);
    filterServerState.params = reqParams;
    var fetchPageOne = function(attempt){
      D("filterContent", reqParams, function(err, res){
        if(curSeq !== filterServerState.seq) return;
        if(err || !res || !res.returnValue || !Array.isArray(res.items)){
          if(attempt < 1){
            setTimeout(function(){
              if(curSeq === filterServerState.seq) fetchPageOne(attempt + 1);
            }, 600);
            return;
          }
          runLocalFallback();
          return;
        }
        var list = [];
        for(var i = 0; i < res.items.length; i++){
          var norm = T(res.items[i], i + 1);
          norm._portal = true;
          if(filterState.type === "kids" && isAnimeItem(norm)) continue;
          var idKey = String(norm.id || norm.title || "");
          if(idKey && !filterServerState.seenIds[idKey]){
            filterServerState.seenIds[idKey] = 1;
            list.push(norm);
          }
        }
        xeSortFilterList(list);
        filterCurrentList = list;
        filterServerState.page = 1;
        filterServerState.nextPage = Number(res.nextPage) || 2;
        filterServerState.total = Number(res.total) || list.length;
        filterServerState.hasMore = !!res.hasMore;

        var displayTotal = Math.max(filterServerState.total, list.length);
        if(countEl) countEl.textContent = displayTotal + (displayTotal === 1 ? " título" : " títulos");
        if(!list.length){
          if(loadingEl) loadingEl.style.display = "none";
          if(empty) empty.style.display = "flex";
          return;
        }
        if(empty) empty.style.display = "none";
        updateFilterGridHeight();
        renderFilterWave();
        if(loadingEl) loadingEl.style.display = "none";
      });
    };
    fetchPageOne(0);
  }, 240);
}

function renderFilterWave(){
  var grid = document.getElementById("filter-results-grid");
  if(!grid || !filterCurrentList || !filterCurrentList.length) return;
  if(filterRenderedCount >= filterCurrentList.length) return;

  var COLS = 5;
  var cardWidth = 282, cardHeight = 444;
  var colGap = 20, rowGap = 32;
  var padX = 20, padY = 20;
  var nextEnd = Math.min(filterRenderedCount + FILTER_PAGE_SIZE, filterCurrentList.length);

  for(var idx = filterRenderedCount; idx < nextEnd; idx++){
    (function(item, itemIndex){
      var col = itemIndex % COLS;
      var row = Math.floor(itemIndex / COLS);
      var cell = n("div", "filter-cell");
      l(cell, padX + col * (cardWidth + colGap), padY + row * (cardHeight + rowGap), cardWidth, cardHeight);

      var card = et(item, 0, 0, cardWidth, cardHeight, { gold: !0 });
      card._item = item;
      card._index = itemIndex;
      card._onFocus = function(){
        setFilterPanelCollapsed(true);
        for(var fc = 0; fc < filterCells.length; fc++){
          if(filterCells[fc]) filterCells[fc].style.zIndex = "";
        }
        cell.style.zIndex = "60";
      };
      card._activate = function(){ At(item); };

      card._onMove = function(dir){
        if("left" === dir){
          if(col > 0 && filterCells[itemIndex - 1]){
            var prevPoster = filterCells[itemIndex - 1].querySelector(".poster");
            if(prevPoster){ Fe(prevPoster); scrollFilterCellIntoView(filterCells[itemIndex - 1]); return true; }
          } else {
            setFilterPanelCollapsed(false);
            var optBtn = filterOptionEls.filter(function(el){ return el.classList.contains("is-selected"); })[0] || filterOptionEls[0];
            if(optBtn){ Fe(optBtn); scrollFilterOptionIntoView(optBtn); return true; }
            if(filterGroupEls[0]){ Fe(filterGroupEls[0]); return true; }
          }
          return true;
        }
        if("right" === dir){
          if(col < COLS - 1 && filterCells[itemIndex + 1]){
            var nextPoster = filterCells[itemIndex + 1].querySelector(".poster");
            if(nextPoster){ Fe(nextPoster); scrollFilterCellIntoView(filterCells[itemIndex + 1]); return true; }
          }
          return true;
        }
        if("up" === dir){
          if(row > 0 && filterCells[itemIndex - COLS]){
            var upPoster = filterCells[itemIndex - COLS].querySelector(".poster");
            if(upPoster){ Fe(upPoster); scrollFilterCellIntoView(filterCells[itemIndex - COLS]); return true; }
          }
          return true;
        }
        if("down" === dir){
          var targetIndex = itemIndex + COLS;
          if(targetIndex >= filterCells.length && filterCells.length < filterCurrentList.length){
            renderFilterWave();
          }
          if(filterServerState.hasMore && !filterServerState.loadingMore && targetIndex >= filterCurrentList.length - (COLS * 3)){
            loadMoreFilterServerPage(function(gotMore){
              if(gotMore && !filterCells[targetIndex]) renderFilterWave();
            });
          }
          if(filterCells[targetIndex]){
            var downPoster = filterCells[targetIndex].querySelector(".poster");
            if(downPoster){ Fe(downPoster); scrollFilterCellIntoView(filterCells[targetIndex]); return true; }
          } else if(filterServerState.hasMore){
            loadMoreFilterServerPage(function(gotMore){
              if(gotMore && filterCells[targetIndex]){
                var dp2 = filterCells[targetIndex].querySelector(".poster");
                if(dp2){ Fe(dp2); scrollFilterCellIntoView(filterCells[targetIndex]); }
              }
            });
          }
          return true;
        }
        return false;
      };

      cell.appendChild(card);
      grid.appendChild(cell);
      filterCells.push(cell);
    })(filterCurrentList[idx], idx);
  }

  filterRenderedCount = nextEnd;
}

function scrollFilterCellIntoView(cell){
  if(!cell) return;
  var container = document.getElementById("filter-results-container");
  if(!container) return;
  var ROW_STRIDE = 476; // cardHeight (444) + rowGap (32)
  var padY = 20;
  var rowIdx = Math.max(0, Math.round((cell.offsetTop - padY) / ROW_STRIDE));
  var topRow = Math.round(container.scrollTop / ROW_STRIDE);
  var targetRow = topRow;
  if(rowIdx < topRow){
    targetRow = rowIdx;
  } else if(rowIdx >= topRow + 2){
    targetRow = rowIdx - 1;
  }
  var targetTop = targetRow * ROW_STRIDE;
  if(container.scrollTop !== targetTop){
    container.scrollTop = targetTop;
  }
}

function $t(forceImmediate){
  ejecutarBusqueda();
}
var __searchFullList=[],__searchRenderedCount=0;
function appendMoreSearchResults(batchSize){
  if(!ne||__searchRenderedCount>=__searchFullList.length)return;
  var oldSp=ne.querySelector(".search-spacer");
  if(oldSp&&oldSp.parentNode)oldSp.parentNode.removeChild(oldSp);
  var end=Math.min(__searchFullList.length,__searchRenderedCount+(batchSize||16));
  for(var idx=__searchRenderedCount;idx<end;idx++){
    var cell=Ht(T(__searchFullList[idx],idx+1),idx);
    (function(cardIdx,cellEl){
      var cEl=cellEl.firstChild;
      if(cEl){
        var prevFocus=cEl._onFocus;
        cEl._onFocus=function(){
          if(prevFocus)prevFocus();
          if(cardIdx>=__searchRenderedCount-4&&__searchRenderedCount<__searchFullList.length){
            appendMoreSearchResults(16);
          }
        };
      }
    })(idx,cell);
    ne.appendChild(cell);
  }
  __searchRenderedCount=end;
  var totalRows=Math.ceil(__searchRenderedCount/4);
  var spacer=n("div","search-spacer");
  spacer.style.position="absolute";
  spacer.style.left="0px";
  spacer.style.top=(totalRows*446+20)+"px";
  spacer.style.width="100%";
  spacer.style.height="60px";
  spacer.style.pointerEvents="none";
  ne.appendChild(spacer);
}
function Xt(e,keepFocus){
  ee.classList.add("is-hidden"),te.classList.add("is-active"),o(ne);
  ne.scrollTop = 0;
  ne.style.minHeight = "";
  var list = Array.isArray(e) ? e.slice(0, 50) : [];
  __searchFullList = list;
  __searchRenderedCount = 0;
  var countEl=r("search-result-total");
  if(countEl)countEl.innerHTML="Total: <span>"+list.length+"</span>";
  if(0!==list.length){
    ie.classList.remove("is-active");
    appendMoreSearchResults(8);
    if(!keepFocus&&"search"===ke.screen&&s(ke.focus,".search-hot")){
      var i=Be(ne);
      i&&Fe(i);
    }
  }else{
    ie.classList.add("is-active");
  }
}function Qt(){ke.searchNumeric=!ke.searchNumeric;var e=Z.querySelector(".kb-action.switch .ico");e&&(e.style.backgroundImage="url(media/ui/search/"+(ke.searchNumeric?"ic_vod_search_abc.png":"ic_vod_search_123.png")+")");var t=Z.querySelectorAll(".kb-row:not(.kb-row-num)");if(ke.searchNumeric){for(var i=0;i<t.length;i++)t[i].classList.add("hidden");if(!Z.querySelector(".kb-row-num"))for(var a=[["1","2","3","4","5","6","7"],["8","9","0"," "]],r=0;r<a.length;r++){var o=n("div","kb-row kb-row-num");o.style.top=264+88.5*r+"px";for(var l=0;l<a[r].length;l++){var s=n("div","kb-key focusable"+(" "===a[r][l]?" space":"")," "===a[r][l]?"":a[r][l]);s._activate=function(e){return function(){jt(ke.searchQuery+e)}}(a[r][l]),o.appendChild(s)}Z.appendChild(o)}for(var d=Z.querySelectorAll(".kb-row-num"),c=0;c<d.length;c++)d[c].classList.remove("hidden")}else{for(var p=0;p<t.length;p++)t[p].classList.remove("hidden");qe.forEach(function(e){e.classList.remove("hidden")});for(var u=Z.querySelectorAll(".kb-row-num"),f=0;f<u.length;f++)u[f].classList.add("hidden")}}function Gt(){oe=r("settings-menu"),le=r("settings-right"),o(oe),o(le),Ae=[];var sHead=n("div","settings-rail-head");sHead.appendChild(n("div","settings-rail-title","Configuración"));sHead.appendChild(n("div","settings-rail-sub","Preferencias y biblioteca"));oe.appendChild(sHead);var sMeta={history:{t:"Mi lista",s:"Historial y favoritos",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>'},playback:{t:"Reproducción",s:"Video, audio y subtítulos",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="10,8.5 16,12 10,15.5" fill="currentColor" stroke="none"/></svg>'},network:{t:"Red y conexión",s:"Internet, DNS y pruebas",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none"/></svg>'},resources:{t:"Recursos del TV",s:"RAM, CPU, Tizen y velocidad",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>'},cr:{t:"Contenido +18",s:"Catálogo privado",adult:!0,ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c2.8 3.2 5 6.1 5 9.2A5 5 0 0 1 7 11.2C7 8.1 9.2 5.2 12 2z"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/></svg>'},parent:{t:"Control parental",s:"PIN y bloqueo +18",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 4v5c0 4.5-3 8.2-7 9.5C8 20.2 5 16.5 5 12V7l7-4z"/></svg>'},feedback:{t:"Ayuda y comunidad",s:"Telegram y soporte",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/></svg>'},about:{t:"Sobre nosotros",s:"Versión e información",ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/></svg>'}};for(var e=0;e<Le.length;e++){var m=sMeta[Le[e].id]||{t:Le[e].label,s:"",ic:""};var t=n("div","settings-item focusable"+(m.adult?" is-adult":""));t.innerHTML='<div class="si-ico-box">'+m.ic+'</div><div class="si-txt"><div class="si-title">'+m.t+'</div>'+(m.s?'<div class="si-sub">'+m.s+'</div>':'')+'</div>';t._index=e,t._onFocus=function(e){return function(){Kt(e,!1)}}(e),t._activate=function(e){return function(){Kt(e,!0)}}(e),t._onMove=function(e){if("right"===e){var t=Be(le.querySelector(".settings-panel.is-active"));return t&&Fe(t),!0}return!1},oe.appendChild(t),Ae.push(t)}Oe={};Oe.history=buildHistoryPanel();le.appendChild(Oe.history);Oe.network=function(){var p=n("div","settings-panel");p.appendChild(n("div","sp-title","Red, DNS y cambio sin cortes"));p.appendChild(n("div","sp-hr"));var stack=n("div","net-stack scrollable");
var cNet=n("div","net-card");var hNet=n("div","net-card-head");hNet.appendChild(n("div","net-card-title","Estado de Internet y DNS"));var pillNet=n("div","net-pill","Comprobando...");hNet.appendChild(pillNet);cNet.appendChild(hNet);
var row=n("div","net-stats-row");
function mkBox(lbl,val){var b=n("div","net-stat-box");b.appendChild(n("div","net-stat-lbl",lbl));var v=n("div","net-stat-val",val);b.appendChild(v);row.appendChild(b);return v;}
var vConn=mkBox("Conexión TV","Detectando...");
var vDns=mkBox("DNS actual","Detectando...");
var vSrv=mkBox("Servidor Xuper","Probando...");
cNet.appendChild(row);
var actNet=n("div","net-actions");
var btnProbe=n("div","net-btn focusable","Probar conexión ahora");
actNet.appendChild(btnProbe);cNet.appendChild(actNet);
stack.appendChild(cNet);

var cSeam=n("div","net-card");var hSeam=n("div","net-card-head");hSeam.appendChild(n("div","net-card-title","Cambio de servidor sin cortes (Beta)"));var pillSeam=n("div","net-pill","Verificando Ayudante...");hSeam.appendChild(pillSeam);cSeam.appendChild(hSeam);
cSeam.appendChild(n("div","net-desc","Mantiene un colchón de 15–20 s en el Ayudante v7 para saltar al respaldo sin pantalla negra. Para probar el corte viendo un canal en pantalla completa, pulsa la tecla 0 o el botón Verde del control."));
var actSeam=n("div","net-actions");
var btnWakeLp=n("div","net-btn focusable","Encender Ayudante");
var btnToggleSeam=n("div","net-btn focusable","Cambio sin cortes: DESACTIVADO");
var btnFaultSeam=n("div","net-btn focusable","Simular corte (25 s)");
actSeam.appendChild(btnWakeLp);actSeam.appendChild(btnToggleSeam);actSeam.appendChild(btnFaultSeam);cSeam.appendChild(actSeam);
stack.appendChild(cSeam);

var cDns=n("div","net-card");var hDns=n("div","net-card-head");hDns.appendChild(n("div","net-card-title","¿No conecta? Cambia el DNS en tu TV Samsung"));var pillDns=n("div","net-pill ok","Guía rápida");hDns.appendChild(pillDns);cDns.appendChild(hDns);
var ul=document.createElement("ul");ul.className="net-dns-steps";
ul.innerHTML="<li>1. Abre <b>Configuración</b> de la TV → <b>General / Conexión</b> → <b>Red</b> → <b>Estado de red</b>.</li><li>2. Entra en <b>Config. IP</b> → <b>Config. DNS</b> → elige <b>Introducir manualmente</b>.</li><li>3. Escribe <b>8.8.8.8</b> (Google) o <b>1.1.1.1</b> (Cloudflare) y pulsa <b>Aceptar</b>.</li>";
cDns.appendChild(ul);
stack.appendChild(cDns);
p.appendChild(stack);

function syncSeamlessUi(){
  var lp=window.XuperLocalProxy||{};
  var hasV7=!!(lp.ready&&Number(lp.ver)>=7);
  var on=!!(window.XuperSeamlessTest&&window.XuperSeamlessTest.isEnabled());
  pillSeam.className="net-pill "+(hasV7?"ok":"warn");
  pillSeam.textContent=hasV7?"Ayudante v"+lp.ver+" listo":(lp.ready?("Ayudante v"+(lp.ver||"?")+" · Requiere .wgt nuevo"):"Ayudante inactivo");
  btnToggleSeam.textContent="Cambio sin cortes: "+(on?"ACTIVADO":"DESACTIVADO");
  btnToggleSeam.classList.toggle("is-on",on);
  btnWakeLp.textContent=lp.ready?("Ayudante v"+(lp.ver||"?")+" (Reconectar)"):"Encender Ayudante";
  btnWakeLp.classList.toggle("is-on",!!lp.ready);
}
btnWakeLp._activate=function(){
  if(!window.XuperLocalProxy||typeof window.XuperLocalProxy.reconnect!=="function"){
    showPlayerToast("Ayudante no disponible en esta versión",2600);return;
  }
  pillSeam.className="net-pill";pillSeam.textContent="Encendiendo Ayudante...";
  showPlayerToast("Intentando encender el Ayudante...",2000);
  window.XuperLocalProxy.reconnect().then(function(res){
    syncSeamlessUi();
    if(res&&res.ok){
      showPlayerToast("Ayudante v"+res.ver+" encendido y listo"+(res.mode==="emu_pc"?" (puente PC)":""),3200);
    }else{
      showPlayerToast("No respondió el Ayudante (requiere TV Samsung real con .wgt v3.3.0+ o puente PC en emulador)",4500);
    }
  });
};
btnToggleSeam._activate=function(){
  if(!window.XuperSeamlessTest){showPlayerToast("Función no disponible en esta versión");return;}
  var next=!window.XuperSeamlessTest.isEnabled();
  window.XuperSeamlessTest.enable(next);
  syncSeamlessUi();
  showPlayerToast(next?"Cambio sin cortes ACTIVADO (entra a un canal para probar)":"Cambio sin cortes DESACTIVADO",3000);
};
btnFaultSeam._activate=function(){
  if(!window.XuperSeamlessTest||!window.XuperSeamlessTest.isEnabled()){
    showPlayerToast("Activa primero 'Cambio sin cortes' y abre un canal",3000);return;
  }
  window.XuperSeamlessTest.cutActiveServer(25,"drop").then(function(r){
    if(r&&r.ok){showPlayerToast("Corte simulado (25 s) en servidor activo · Observa el cambio",3500);}
    else{showPlayerToast("No hay canal en vivo activo en modo sin cortes todavía",3000);}
  });
};

function runNetDiag(){
  syncSeamlessUi();
  var connTxt=navigator.onLine?"Conectado":"Sin internet";
  var connCls=navigator.onLine?"ok":"err";
  var dnsTxt="Automático / ISP";
  var dnsCls="";
  try{
    if(window.webapis&&window.webapis.network){
      var wn=window.webapis.network;
      if(typeof wn.getActiveConnectionType==="function"){
        var ct=wn.getActiveConnectionType();
        if(ct===0){connTxt="Sin conexión";connCls="err";}
        else if(ct===1){connTxt="Wi-Fi conectado";connCls="ok";}
        else if(ct===2){connTxt="Cable (Ethernet)";connCls="ok";}
        else if(ct===3){connTxt="Red móvil";connCls="ok";}
      }
      if(typeof wn.getDns==="function"){
        var dVal=String(wn.getDns()||"").trim();
        if(dVal&&dVal!=="0.0.0.0"){
          dnsTxt=dVal;
          if(/^(8\.8\.8\.8|8\.8\.4\.4|1\.1\.1\.1|1\.0\.0\.1|9\.9\.9\.9)$/.test(dVal)){dnsTxt+=" (Público)";dnsCls="ok";}
        }
      }
    }
  }catch(_){}
  vConn.textContent=connTxt;vConn.className="net-stat-val "+connCls;
  vDns.textContent=dnsTxt;vDns.className="net-stat-val "+dnsCls;
  vSrv.textContent="Probando...";vSrv.className="net-stat-val";
  pillNet.textContent="Probando...";pillNet.className="net-pill";
  cDns.classList.remove("is-warn");
  var t0=Date.now();
  var pingUrl=(window.XuperConfig&&window.XuperConfig.RELAY_URL)?(window.XuperConfig.RELAY_URL.replace(/\/+$/,"")+"/health"):"https://gate.xupereclectic.xyz/health";
  var x=new XMLHttpRequest();
  x.open("GET",pingUrl,true);x.timeout=5500;
  x.onload=function(){
    var ms=Date.now()-t0;
    if(x.status>=200&&x.status<500){
      vSrv.textContent="En línea ("+ms+" ms)";vSrv.className="net-stat-val ok";
      pillNet.textContent="Conexión saludable";pillNet.className="net-pill ok";
    }else{
      vSrv.textContent="Error HTTP "+x.status;vSrv.className="net-stat-val warn";
      pillNet.textContent="Revisar DNS";pillNet.className="net-pill warn";
      cDns.classList.add("is-warn");
    }
  };
  x.onerror=x.ontimeout=function(){
    vSrv.textContent="Sin respuesta (DNS)";vSrv.className="net-stat-val err";
    pillNet.textContent="Posible bloqueo DNS";pillNet.className="net-pill err";
    cDns.classList.add("is-warn");
  };
  try{x.send();}catch(_){vSrv.textContent="Sin conexión";vSrv.className="net-stat-val err";cDns.classList.add("is-warn");}
}
btnProbe._activate=function(){runNetDiag();showPlayerToast("Comprobando internet y DNS...",1800);};
p._refreshNet=runNetDiag;
return p;}();le.appendChild(Oe.network);Oe.resources=function(){var p=n("div","settings-panel");p.appendChild(n("div","sp-title","Recursos del TV y velocidad"));p.appendChild(n("div","sp-hr"));var stack=n("div","net-stack scrollable");
function mkRow(parent,items){var rw=n("div","net-stats-row"),out=[];for(var i=0;i<items.length;i++){var b=n("div","net-stat-box");b.appendChild(n("div","net-stat-lbl",items[i][0]));var v=n("div","net-stat-val",items[i][1]);b.appendChild(v);rw.appendChild(b);out.push(v);}parent.appendChild(rw);return out;}

var cTv=n("div","net-card");var hTv=n("div","net-card-head");hTv.appendChild(n("div","net-card-title","Tu televisor y versión"));var pillTv=n("div","net-pill ok","Detectando...");hTv.appendChild(pillTv);cTv.appendChild(hTv);
var tvVals=mkRow(cTv,[["Modelo de TV","Detectando..."],["Sistema Tizen OS","Detectando..."],["App / OTA / Ayudante","Detectando..."]]);
stack.appendChild(cTv);

var cHw=n("div","net-card");var hHw=n("div","net-card-head");hHw.appendChild(n("div","net-card-title","Memoria RAM y Procesador (CPU)"));var pillHw=n("div","net-pill","Leyendo...");hHw.appendChild(pillHw);cHw.appendChild(hHw);
var bar=n("div","res-bar"),barFill=n("div","res-bar-fill");bar.appendChild(barFill);cHw.appendChild(bar);
var hwVals1=mkRow(cHw,[["RAM en reposo (ahora)","--"],["Ayudante / Pantalla (reposo)","--"],["Procesador en reposo","--"]]);
var hwVals2=mkRow(cHw,[["Último video reproducido","Sin reproducir aún"],["RAM viendo video","--"],["CPU viendo video","--"]]);
stack.appendChild(cHw);

var cSpd=n("div","net-card");var hSpd=n("div","net-card-head");hSpd.appendChild(n("div","net-card-title","Conexión al servidor y velocidad de bajada"));var pillSpd=n("div","net-pill","Listo");hSpd.appendChild(pillSpd);cSpd.appendChild(hSpd);
var spdVals=mkRow(cSpd,[["Cómo se conecta","Detectando..."],["Red y DNS","Detectando..."],["Velocidad de bajada","Pulsa medir"]]);
var actSpd=n("div","net-actions");
var btnSpeed=n("div","net-btn focusable","Medir velocidad de bajada");
var btnRefresh=n("div","net-btn focusable","Actualizar datos");
actSpd.appendChild(btnSpeed);actSpd.appendChild(btnRefresh);cSpd.appendChild(actSpd);
stack.appendChild(cSpd);
p.appendChild(stack);

var testingSpeed=false;
function detectTizenVer(){
  var ua=String(navigator.userAgent||"");
  var m=/Tizen\s+([0-9]+(?:\.[0-9]+)?)/i.exec(ua);
  if(m)return "Tizen "+m[1];
  try{if(window.XuperEngineConfig&&window.XuperEngineConfig.tizenVersion)return "Tizen "+window.XuperEngineConfig.tizenVersion;}catch(_){}
  return "Tizen / Web";
}
function detectTvModel(){
  try{
    if(window.webapis&&window.webapis.productinfo){
      var pi=window.webapis.productinfo;
      var rm=typeof pi.getRealModel==="function"?String(pi.getRealModel()||"").trim():"";
      var md=typeof pi.getModel==="function"?String(pi.getModel()||"").trim():"";
      if(rm)return "Samsung "+rm;
      if(md)return "Samsung "+md;
    }
  }catch(_){}
  return (window.XuperEngineConfig&&window.XuperEngineConfig.isEmulator)?"Emulador Tizen":"Samsung Smart TV";
}
function refreshResources(){
  var model=detectTvModel();
  var tzVer=detectTizenVer();
  var lp=window.XuperLocalProxy||{};
  var otaRev=(window.XuperOTA&&window.XuperOTA.CURRENT_REV)||window.__XE_OTA_REV||"";
  var wgtVer="";
  try{if(window.tizen&&window.tizen.application&&window.tizen.application.getCurrentApplication)wgtVer=window.tizen.application.getCurrentApplication().appInfo.version||"";}catch(_){}
  var chTag=(window.__XE_OTA_CHANNEL==="vip"||(window.XuperOTA&&window.XuperOTA.CHANNEL==="vip"))?"VIP Donador":"Público";
  tvVals[0].textContent=model;
  tvVals[1].textContent=tzVer;tvVals[1].className="net-stat-val ok";
  tvVals[2].textContent=(wgtVer?("v"+wgtVer):"v3.x")+(otaRev?(" · OTA "+otaRev):"")+(lp.ready?(" · Ayudante v"+(lp.ver||"?")):" · Sin Ayudante");
  pillTv.textContent="Canal "+chTag;pillTv.className="net-pill "+(chTag==="VIP Donador"?"warn":"ok");

  // Red y ruta al servidor
  var connTxt=navigator.onLine?"Conectado":"Sin internet",dnsTxt="Automático";
  try{
    if(window.webapis&&window.webapis.network){
      var wn=window.webapis.network;
      if(typeof wn.getActiveConnectionType==="function"){
        var ct=wn.getActiveConnectionType();
        if(ct===0)connTxt="Sin red";else if(ct===1)connTxt="Wi-Fi";else if(ct===2)connTxt="Cable Ethernet";else if(ct===3)connTxt="Red móvil";
      }
      if(typeof wn.getDns==="function"){var dv=String(wn.getDns()||"").trim();if(dv&&dv!=="0.0.0.0")dnsTxt=dv;}
    }
  }catch(_){}
  spdVals[1].textContent=connTxt+" · DNS "+dnsTxt;

  var isBlocked=!!(window.XuperRelay&&typeof window.XuperRelay.isPortalBlocked==="function"&&window.XuperRelay.isPortalBlocked());
  var isSec=!!(window.XuperConfig&&typeof window.XuperConfig.isSecActive==="function"&&window.XuperConfig.isSecActive());
  var routeTxt=isBlocked?"Puente Cloudflare (respaldo)":"Directo desde TV (Autónomo)";
  routeTxt+=" · "+(isSec?"Portal SEC":"Principal");
  spdVals[0].textContent=routeTxt;
  spdVals[0].className="net-stat-val "+(isBlocked?"warn":"ok");

  // Última medición mientras se reproducía video (con o sin Ayudante activo)
  var snap=(lp&&typeof lp.getLastPlaybackSnap==="function")?lp.getLastPlaybackSnap():null;
  if(snap&&snap.ts){
    var agoSec=Math.max(1,Math.round((Date.now()-snap.ts)/1000));
    var agoTxt=agoSec<60?("hace "+agoSec+" s"):("hace "+Math.round(agoSec/60)+" min");
    var kindLbl=snap.isLive?"Canal":"VOD";
    var snapOtaTag=(lp&&lp.otaCapable?(lp.otaMode==="ota"?" OTA":" Base"):"");
    var lpTag=snap.lpActive?("Ayudante v"+(snap.lpVer||"?")+snapOtaTag+" activo"):"Directo sin Ayudante";
    hwVals2[0].textContent=(snap.title?(snap.title+" · "):"")+kindLbl+" · "+lpTag+" ("+agoTxt+")";
    hwVals2[0].className="net-stat-val "+(snap.lpActive?"ok":"");
    if(snap.hasSys&&snap.ramTotalMb>0){
      var spPct=snap.ramPct||0;
      var pkTxt=(snap.peakUsedMb&&snap.peakUsedMb>snap.ramUsedMb)?(" · Pico "+snap.peakUsedMb+" MB"):"";
      var spLpMb=snap.peakProxyMb||snap.proxyRssMb||0;
      var spLpTxt=spLpMb>0?("Ayudante "+spLpMb+" MB"):"Ayudante oculto por TV";
      hwVals2[1].textContent=snap.ramUsedMb+"/"+snap.ramTotalMb+" MB ("+spPct+"%) · "+spLpTxt+" · Datos JS "+(snap.webMb||0)+" MB"+pkTxt;
      hwVals2[1].className="net-stat-val "+(spPct>=85?"err":(spPct>=70?"warn":"ok"));
      var sCores=snap.cpuCores||1,sLd=Number(snap.load1m||0),sRatio=sCores>0?(sLd/sCores):sLd;
      var sLbl=sRatio>=0.85?"Alta":(sRatio>=0.5?"Media":"Baja");
      hwVals2[2].textContent="Carga "+sLbl+" ("+sLd+") · "+snap.ramFreeMb+" MB libre";
      hwVals2[2].className="net-stat-val "+(sRatio>=0.85?"err":(sRatio>=0.5?"warn":"ok"));
    }else{
      hwVals2[1].textContent=snap.webMb?("App Web: "+snap.webMb+" MB"):"Sin lectura de RAM";
      hwVals2[1].className="net-stat-val warn";
      hwVals2[2].textContent="Solo lectura en reposo";
      hwVals2[2].className="net-stat-val";
    }
  }else{
    hwVals2[0].textContent="Reproduce un canal o película (6 s+) para medir";
    hwVals2[0].className="net-stat-val";
    hwVals2[1].textContent="--";hwVals2[1].className="net-stat-val";
    hwVals2[2].textContent="--";hwVals2[2].className="net-stat-val";
  }

  // RAM y CPU vía Ayudante /sysinfo (despierta automáticamente si aún está arrancando)
  var webMb=0;
  try{if(window.performance&&window.performance.memory&&window.performance.memory.usedJSHeapSize)webMb=Math.round(window.performance.memory.usedJSHeapSize/1048576);}catch(_){}
  function readSysInfoNow(){
    var lpModeTag=(lp.otaCapable?(lp.otaMode==="ota"?(" OTA"+(lp.otaRev?(" r"+lp.otaRev):"")):" Base"):"");
    var wasmTag="";
    try{if(window.XuperWasm&&window.XuperWasm.getInfo){var wi=window.XuperWasm.getInfo();if(wi&&wi.ready)wasmTag=" · Rust WASM v"+(wi.version||300)+" ("+wi.sizeKb+" KB · "+wi.ops+" ops)";}}catch(_){}
    tvVals[2].textContent=(wgtVer?("v"+wgtVer):"v3.x")+(otaRev?(" · OTA "+otaRev):"")+(lp.ready?(" · Ayudante v"+(lp.ver||"?")+lpModeTag):" · Sin Ayudante")+wasmTag;
    if(!lp.ready){
      barFill.style.width="0%";
      pillHw.textContent="Ayudante dormido";pillHw.className="net-pill warn";
      hwVals1[0].textContent="No respondió al despertar (prueba Reconectar en Red)";hwVals1[0].className="net-stat-val warn";
      hwVals1[1].textContent=webMb?("App Web: "+webMb+" MB"):"Ayudante inactivo";
      hwVals1[2].textContent=(navigator.hardwareConcurrency?(navigator.hardwareConcurrency+" núcleos"):"--");
      return;
    }
    if(Number(lp.ver)<6){
      barFill.style.width="0%";
      pillHw.textContent="Requiere Ayudante v6+";pillHw.className="net-pill warn";
      hwVals1[0].textContent="Actualiza al .wgt v3.3.0 para leer RAM (tienes v"+(lp.ver||"?")+")";hwVals1[0].className="net-stat-val warn";
      hwVals1[1].textContent=webMb?("App Web: "+webMb+" MB"):"Ayudante v"+(lp.ver||"?");
      hwVals1[2].textContent=(navigator.hardwareConcurrency?(navigator.hardwareConcurrency+" núcleos"):"Requiere .wgt v3.3.0");
      return;
    }
    if(typeof lp.getSysInfo!=="function"){
      pillHw.textContent="No disponible";pillHw.className="net-pill warn";
      return;
    }
    pillHw.textContent="Actualizando...";pillHw.className="net-pill";
    lp.getSysInfo().then(function(si){
      if(!si||!si.ok){
        var rsn=(si&&si.reason)?String(si.reason):"sin_datos";
        var st=(si&&si.status)?Number(si.status):0;
        pillHw.textContent=(st===404)?"Actualiza a v7":"Sin lectura ("+rsn+")";
        pillHw.className="net-pill warn";
        hwVals1[0].textContent=(st===404)?"Este Ayudante v"+(lp.ver||"?")+" no trae medidor (instala v7)":"El TV no entregó RAM ("+rsn+")";
        hwVals1[0].className="net-stat-val warn";
        hwVals1[1].textContent=webMb?("App Web: "+webMb+" MB"):"--";
        hwVals1[2].textContent=(navigator.hardwareConcurrency?(navigator.hardwareConcurrency+" núcleos"):"--");
        return;
      }
      var tot=Number(si.ramTotalMb)||0,free=Number(si.ramFreeMb)||0,used=Math.max(0,tot-free);
      var pct=tot>0?Math.min(100,Math.round((used/tot)*100)):0;
      barFill.style.width=pct+"%";
      barFill.className="res-bar-fill"+(pct>=85?" err":(pct>=70?" warn":""));
      hwVals1[0].textContent=tot+" MB total · "+free+" MB libre ("+pct+"% uso)";
      hwVals1[0].className="net-stat-val "+(pct>=85?"err":(pct>=70?"warn":"ok"));
      var rssNum=Number(si.proxyPssMb||si.proxyRssMb)||0;
      var segMb=Number(si.segCacheMb)||0;
      var deltaMb=Number(si.sessionDeltaMb)||0;
      var detailParts=[];
      detailParts.push("Ayudante: "+(rssNum>0?(rssNum+" MB"):"oculto por TV"));
      if(segMb>0)detailParts.push("Caché video: "+segMb+" MB");
      if(webMb>0)detailParts.push("Datos JS: "+webMb+" MB");
      if(deltaMb>0)detailParts.push("Sesión: +"+deltaMb+" MB");
      hwVals1[1].textContent=detailParts.join(" · ");
      var ld=Number(si.load1m||0),cores=Number(si.cpuCores||1);
      var loadRatio=cores>0?(ld/cores):ld;
      var loadLbl=loadRatio>=0.85?"Alta":(loadRatio>=0.5?"Media":"Baja");
      hwVals1[2].textContent=cores+" núcleos"+(si.cpuSpeedMhz?(" · "+si.cpuSpeedMhz+" MHz"):"")+" · Carga "+loadLbl+" ("+ld+")";
      hwVals1[2].className="net-stat-val "+(loadRatio>=0.85?"err":(loadRatio>=0.5?"warn":"ok"));
      pillHw.textContent=pct>=85?"Memoria justa":(pct>=70?"Memoria moderada":"Recursos saludables");
      pillHw.className="net-pill "+(pct>=85?"err":(pct>=70?"warn":"ok"));
    });
  }
  if(!lp.ready&&typeof lp.ensure==="function"){
    pillHw.textContent="Despertando Ayudante...";pillHw.className="net-pill";
    hwVals1[0].textContent="Iniciando Ayudante de la TV...";hwVals1[0].className="net-stat-val";
    hwVals1[1].textContent=webMb?("App Web: "+webMb+" MB"):"Esperando...";
    hwVals1[2].textContent=(navigator.hardwareConcurrency?(navigator.hardwareConcurrency+" núcleos"):"Esperando...");
    lp.ensure(12500).then(function(){readSysInfoNow();});
  }else{
    readSysInfoNow();
  }
}

function runSpeedTest(){
  if(testingSpeed)return;
  testingSpeed=true;
  pillSpd.textContent="Midiendo...";pillSpd.className="net-pill";
  spdVals[2].textContent="Descargando prueba...";spdVals[2].className="net-stat-val";
  showPlayerToast("Midiendo velocidad de bajada...",2200);
  var totalBytes=0,t0=Date.now(),rounds=2,idx=0;
  function step(){
    if(idx>=rounds){
      testingSpeed=false;
      var sec=Math.max(0.05,(Date.now()-t0)/1000);
      var mbps=((totalBytes*8)/sec)/1000000;
      var qual=mbps>=15?"Excelente (Full HD / 4K)":(mbps>=6?"Buena (HD 720p/1080p)":"Lenta (posibles cortes)");
      var cls=mbps>=15?"ok":(mbps>=6?"warn":"err");
      spdVals[2].textContent=mbps.toFixed(1)+" Mbps · "+qual;
      spdVals[2].className="net-stat-val "+cls;
      pillSpd.textContent=mbps.toFixed(1)+" Mbps";pillSpd.className="net-pill "+cls;
      try{
        if(window.XuperSpeedDiag&&typeof window.XuperSpeedDiag.reportManual==="function"){
          window.XuperSpeedDiag.reportManual(mbps,Math.round(sec*1000),totalBytes);
        }else if(window.XuperRelay&&typeof window.XuperRelay.reportError==="function"){
          window.XuperRelay.reportError("net_speed_diag","TRIG=manual cf="+mbps.toFixed(1)+"Mbps("+Math.round(sec*1000)+"ms/"+Math.round(totalBytes/1024)+"KB)");
        }
      }catch(_){}
      return;
    }
    idx++;
    var x=new XMLHttpRequest();
    x.open("GET","https://catalog.xupereclectic.xyz/data/home.json?spd="+Date.now()+"_"+idx,true);
    x.timeout=12000;
    x.onload=function(){
      if(x.status===200&&x.responseText){totalBytes+=x.responseText.length;step();}
      else{testingSpeed=false;spdVals[2].textContent="Error HTTP "+x.status;spdVals[2].className="net-stat-val err";pillSpd.textContent="Error";pillSpd.className="net-pill err";}
    };
    x.onerror=x.ontimeout=function(){
      testingSpeed=false;spdVals[2].textContent="Sin respuesta (revisa DNS)";spdVals[2].className="net-stat-val err";pillSpd.textContent="Falló prueba";pillSpd.className="net-pill err";
    };
    try{x.send();}catch(_){testingSpeed=false;spdVals[2].textContent="Error de red";spdVals[2].className="net-stat-val err";}
  }
  step();
}

btnSpeed._activate=runSpeedTest;
btnRefresh._activate=function(){refreshResources();showPlayerToast("Recursos actualizados",1600);};
p._refreshRes=refreshResources;
return p;}();le.appendChild(Oe.resources);for(var i in Oe.playback=function(){var e=function(e){var t=n("div","settings-panel");return t.appendChild(n("div","sp-title",e)),t}("Configuración global de reproducción");e.appendChild(n("div","sp-hr")),Yt(e,227,"Formato de pantalla",["Pantalla completa","Normal","16:9","4:3"],"screen",ke.playback.screen),Yt(e,374,"Audio",["Español Latino","Español España","Inglés","Portugués"],"audio",ke.playback.audio),e.appendChild(l(n("div","sp-hr"),0,536,1498,1)),e.appendChild(n("div","sp-subtitle-h","Subtitulos"));var t=n("div","sp-switch focusable "+(ke.playback.subtitle?"on":"off"));return t._activate=function(){ke.playback.subtitle=!ke.playback.subtitle,t.className="sp-switch focusable "+(ke.playback.subtitle?"on":"off"),Fe(t)},e.appendChild(t),Yt(e,682,"Idioma",["Español","Portugués","Inglés"],"subLang",ke.playback.subLang),Yt(e,803,"Tamaño",["Normal","Grande","Pequeño"],"size",ke.playback.size),function(e,t){var i=n("div","pb-row");i.style.top=t+"px",i.appendChild(n("div","pb-label","Estilo"));for(var a=["#ffffff","#f6e33f","#ffffff"],r=0;r<3;r++){var o=n("div","pb-opt focusable"+(r===ke.playback.style?" is-checked":""));o.style.marginLeft=(0===r?0:28)+"px",o.appendChild(n("div","radio"));var l=n("span",null,"Aa");l.style.color=a[r],2===r&&(l.style.background="#000000",l.style.display="inline-block",l.style.width="94px",l.style.height="50px",l.style.lineHeight="50px",l.style.fontSize="28px"),o.appendChild(l),o._group="style",o._index=r,o._activate=function(){ke.playback.style=this._index;for(var t=e.querySelectorAll(".pb-opt"),i=0;i<t.length;i++)"style"===t[i]._group&&t[i].classList.toggle("is-checked",t[i]._index===this._index)},i.appendChild(o)}e.appendChild(i)}(e,924),e}(),Oe.cr=function(){var e=n("div","settings-panel xv-settings-cr"),card=n("div","xv-cr-card");card.appendChild(n("div","xv-cr-badge is-gold","⭐ BENEFICIO EXCLUSIVO PARA DONADORES"));var ttl=n("div","xv-cr-title");ttl.innerHTML='Contenido <span class="xv-18-tag">+18</span>';card.appendChild(ttl);card.appendChild(n("div","xv-cr-desc","Este espacio es un incentivo para aumentar las donaciones y que no se estanque el proyecto. Tu donación permite que Xuper Eclectic siga siendo gratuita para toda la comunidad y desbloquea este catálogo de forma permanente en tus televisores vinculados."));var perks=n("div","xv-cr-perks");var pItems=[{cls:"is-movies",tag:"VOD",t:"Películas +18",s:"+56,000 títulos con portadas"},{cls:"is-live",tag:"EN VIVO",t:"TV En Vivo +18",s:"44 canales en directo"},{cls:"is-anime",tag:"ANIME",t:"Anime +18 y Filtros",s:"+3,300 títulos y 39 categorías"}];for(var pi=0;pi<pItems.length;pi++){var pBox=n("div","xv-cr-perk "+pItems[pi].cls);pBox.appendChild(n("div","xv-cr-perk-k",pItems[pi].tag));pBox.appendChild(n("div","xv-cr-perk-t",pItems[pi].t));pBox.appendChild(n("div","xv-cr-perk-s",pItems[pi].s));perks.appendChild(pBox);}card.appendChild(perks);var a=n("div","xv-cr-open-btn focusable","Entrar a Contenido +18");a._activate=function(){if(window.XuperVip&&window.XuperVip.open)window.XuperVip.open();};card.appendChild(a);card.appendChild(n("div","xv-cr-note","Se activa con tu ID de Telegram únicamente en los televisores vinculados a tu cuenta."));e.appendChild(card);var gNote=n("div","xv-cr-green-note");gNote.appendChild(n("div","xv-cr-green-tag","NOTA"));gNote.appendChild(n("div","xv-cr-green-text","Se buscarán nuevas fuentes para seguir mejorando el catálogo y el orden del contenido, disponible únicamente en las cuentas de donadores. Además, se experimentará con la integración de Inteligencia Artificial (IA) en la búsqueda de películas: por ejemplo, si escribes «La langosta» y el título está en inglés, o si hay algún error al escribirlo, hoy no aparece; el objetivo con la IA es que puedas encontrarlo igualmente aunque tenga errores o esté en inglés."));e.appendChild(gNote);return e;}(),Oe.parent=function(){if(window.XuperVip&&typeof window.XuperVip.buildParentalPanel==="function"){return window.XuperVip.buildParentalPanel(showPlayerToast);}var e=n("div","settings-panel");e.appendChild(n("div","pl-title","Configuraciones del Control Parental"));return e;}(),Oe.feedback=function(){var e=n("div","settings-panel");e.appendChild(n("div","fb-title","Ayuda, Actualizaciones y Comunidad")),e.appendChild(n("div","fb-hr")),e.appendChild(n("div","fb-contact","Si tienes problemas con la app, quieres recibir actualizaciones o deseas apoyar el proyecto, escanea los códigos QR:"));var grid=n("div","fb-cards-grid");var tgUrl=(window.XuperTgAuth&&window.XuperTgAuth.CHANNEL_INVITE_URL)||"https://t.me/+HVBGfaj-DDxiYWQx";var c1=n("div","fb-card tg-card focusable");c1.appendChild(n("div","fb-badge tg","CANAL OFICIAL · ACTUALIZACIONES"));c1.appendChild(n("div","fb-card-title","Telegram · EclexTv"));c1.appendChild(n("div","fb-card-desc","Si tienes problemas, dudas o quieres recibir actualizaciones de la app, únete al canal oficial:"));var q1=n("div","fb-qr-box");if(window.XuperTgAuth&&typeof window.XuperTgAuth.createQrSvgMarkup==="function"){q1.innerHTML=window.XuperTgAuth.createQrSvgMarkup(tgUrl,216);}else{var img1=n("img");img1.src="media/ui/settings/qr_telegram_donar.png";img1.alt="QR Telegram";q1.appendChild(img1);}c1.appendChild(q1);c1.appendChild(n("div","fb-url-pill tg","t.me/+HVBGfaj-DDxiYWQx"));c1._activate=function(){showPlayerToast("Telegram: "+tgUrl);};grid.appendChild(c1);var c2=n("div","fb-card kofi-card focusable");c2.appendChild(n("div","fb-badge kofi","APOYA EL PROYECTO ☕"));c2.appendChild(n("div","fb-card-title","¡Invítame un café en Ko-fi!"));c2.appendChild(n("div","fb-card-desc","Si te gusta Xuper Eclectic, invítame un café para apoyar el desarrollo y las mejoras:"));var q2=n("div","fb-qr-box"),img2=n("img");img2.src="media/ui/settings/qr_kofi.png";img2.alt="QR Ko-fi";q2.appendChild(img2);c2.appendChild(q2);c2.appendChild(n("div","fb-url-pill kofi","ko-fi.com/eclex"));c2._activate=function(){showPlayerToast("Donaciones: ko-fi.com/eclex");};grid.appendChild(c2);e.appendChild(grid);var mailBar=n("div","fb-support-bar focusable"),mIcon=n("img","fb-support-icon");mIcon.src="media/ui/settings/vod_email_icon.png";mIcon.alt="";mailBar.appendChild(mIcon);var mText=n("div","fb-support-text");mText.appendChild(n("span","fb-support-lbl","Correo para ayuda y reportar bugs o errores: "));mText.appendChild(n("span","fb-support-email","Eclecticempire01@outlook.com"));mailBar.appendChild(mText);mailBar._activate=function(){showPlayerToast("Soporte: Eclecticempire01@outlook.com");};e.appendChild(mailBar);return e}(),Oe.upgrade=function(){var e=n("div","settings-panel");e.appendChild(n("div","sp-title plain","Settings")),e.appendChild(l(n("div","sp-hr soft"),0,165,1498,1));var t=n("div","sp-card");l(t,30,198,1360,461),t.appendChild(n("h3",null,"Limpiar cache"));for(var i=[{y:139,label:"Historia"},{y:246,label:"Cache de foto"},{y:353,label:"Limpiar todos"}],a=0;a<i.length;a++)(function(idx){var r=n("div","sp-clear-row");r.style.top=i[idx].y+"px",r.appendChild(n("span","lbl",i[idx].label));var o=n("div","btn focusable","Limpiar");o._activate=function(){if(0===idx||2===idx){if(xuperProfile){xuperProfile.history=[];saveXuperProfile();}}if(window.XuperTizenBridge&&window.XuperTizenBridge.clearCaches){window.XuperTizenBridge.clearCaches();}showPlayerToast("Caché liberada correctamente");},r.appendChild(o),t.appendChild(r)})(a);e.appendChild(t);var s=n("div","sp-card");l(s,30,689,1360,291),s.appendChild(n("h3",null,"Actualización"));var d=n("div","sp-version","v3.0.0");return s.appendChild(d),e.appendChild(s),e}(),Oe.about=function(){var e=n("div","settings-panel");e.appendChild(n("div","sp-title","Sobre nosotros")),e.appendChild(l(n("div","sp-hr soft"),0,149,1480,1));var wrap=n("div","about-stack");var hero=n("div","about-hero-card focusable");var topRow=n("div","about-brand-row");topRow.appendChild(n("div","about-brand-title","Xuper Eclectic"));var badges=n("div","about-badge-group");var _abOta="";try{var _abs=JSON.parse(localStorage.getItem("xuper.ota.boot_state")||"{}");if(_abs&&Number(_abs.rev)>1)_abOta=" · OTA "+_abs.rev;}catch(_){}badges.appendChild(n("span","about-badge gold",(window.__XE_APP_VERSION||"v3.2.15-exp")+_abOta));var _abTz="";try{if(window.tizen&&tizen.systeminfo&&typeof tizen.systeminfo.getCapability==="function"){_abTz=String(tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version")||"").trim();}}catch(_){}if(!_abTz){try{var _uaM=String(window.__xeOrigUserAgent||navigator.userAgent||"").match(/Tizen\s*([0-9]+(?:\.[0-9]+)?)/i);if(_uaM&&_uaM[1])_abTz=_uaM[1];}catch(_){}}var _abMdl="";try{if(window.webapis&&webapis.productinfo&&typeof webapis.productinfo.getRealModel==="function"){_abMdl=String(webapis.productinfo.getRealModel()||"").trim();}}catch(_){}badges.appendChild(n("span","about-badge cyan",_abTz?("Tu TV: Tizen "+_abTz):"Tizen OS 3.0 – 10.0"));badges.appendChild(n("span","about-badge slate","Mod by EclexTv"));topRow.appendChild(badges);hero.appendChild(topRow);if(_abMdl||_abTz){hero.appendChild(n("div","sp-about-sub","Dispositivo: "+(_abMdl?("Samsung "+_abMdl):"Samsung Smart TV")+(_abTz?(" · Tizen "+_abTz):"")));}hero.appendChild(n("div","sp-about-body","Este software es únicamente un reproductor multimedia neutro que emula un entorno Android."));hero.appendChild(n("div","sp-about-sub","Posee compatibilidad con televisores Samsung con Tizen OS desde la versión 2.3 hasta la 10.0, y cuenta con actualizaciones automáticas para corregir cualquier caída de servidores lo más rápido posible sin necesidad de reinstalar la aplicación."));var pills=n("div","about-features-row");var pData=[{ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="12" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',lbl:"Tizen OS 2.3 – 10.0"},{ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',lbl:"Actualizaciones automáticas OTA"},{ic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',lbl:"Reproductor multimedia neutro"}];for(var pi=0;pi<pData.length;pi++){var sp=n("span","about-pill");sp.innerHTML='<span class="ab-p-ic">'+pData[pi].ic+'</span><span>'+pData[pi].lbl+'</span>';pills.appendChild(sp);}hero.appendChild(pills);hero._activate=function(){showPlayerToast("Xuper Eclectic v3.1.1 · Tizen OS 2.3 – 10.0");};wrap.appendChild(hero);var commCard=n("div","about-community-card focusable");var commHead=n("div","about-comm-head");commHead.innerHTML='<span class="about-comm-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 4v5c0 4.5-3 8.2-7 9.5C8 20.2 5 16.5 5 12V7l7-4z"/></svg></span><span class="about-comm-title">Sostenibilidad y acceso cerrado</span><span class="about-comm-cap">Límite: 5,000 usuarios</span>';commCard.appendChild(commHead);commCard.appendChild(n("div","about-comm-lead","Este proyecto se mantendrá al 100 % gracias a la comunidad y a sus donaciones."));commCard.appendChild(n("div","about-comm-body","Cuando se alcancen los 5,000 usuarios registrados —o en el momento en que su creador lo decida— se cerrará el canal y ya no se podrán crear cuentas nuevas: únicamente podrán seguir utilizándolo quienes ya contaban con una cuenta activa. Se convertirá en una aplicación cerrada para garantizar su continuidad y estabilidad, dependiendo de esos usuarios para mantenerla en funcionamiento."));commCard._activate=function(){showPlayerToast("Proyecto comunitario · Límite 5,000 usuarios");};wrap.appendChild(commCard);e.appendChild(wrap);return e}(),Oe.account=Zt("Account","Panel de cuenta no reconstruido en esta pasada. El layout original depende del estado de sesión y de recursos servidos."),Oe.purchase=Zt("Purchase","Panel de compras no reconstruido en esta pasada. El layout original depende del estado de sesión y de recursos servidos."),Oe)Oe.hasOwnProperty(i)&&le.appendChild(Oe[i])}function Jt(){oe||Gt();ze("settings");refreshHistoryPanel();Kt(0,!1);Fe(Ae[0]);}function Kt(e,t){for(var i=["history","playback","network","resources","cr","parent","feedback","about"],a=0;a<Ae.length;a++)Ae[a].classList.toggle("is-selected",a===e);for(var n in Oe)Oe.hasOwnProperty(n)&&Oe[n].classList.toggle("is-active",n===i[e]);if(i[e]==="network"&&Oe.network&&typeof Oe.network._refreshNet==="function")Oe.network._refreshNet();if(i[e]==="resources"&&Oe.resources&&typeof Oe.resources._refreshRes==="function")Oe.resources._refreshRes();t&&Fe(Be(Oe[i[e]])||Ae[e])}function Yt(e,t,i,a,r,o){var l=n("div","pb-row");l.style.top=t+"px",l.appendChild(n("div","pb-label",i));for(var s=0;s<a.length;s++){var d=n("div","pb-opt focusable"+(s===o?" is-checked":""));d.style.marginLeft=(0===s?0:28)+"px",d.appendChild(n("div","radio")),d.appendChild(n("span",null,a[s])),d._group=r,d._index=s,d._activate=function(){ke.playback[this._group]=this._index;for(var t=e.querySelectorAll(".pb-opt"),i=0;i<t.length;i++)t[i]._group===this._group&&t[i].classList.toggle("is-checked",t[i]._index===this._index)},l.appendChild(d)}e.appendChild(l)}function Zt(e,t){var i=n("div","settings-panel");return i.appendChild(n("div","sp-title",e)),i.appendChild(n("div","sp-hr")),i.appendChild(n("div","sp-pending",t)),i}var ei=5e3,ti=null;function ii(e){e=Math.max(0,Math.floor(e||0));var t=Math.floor(e/3600),i=Math.floor(e%3600/60),a=e%60;return d(t)+":"+d(i)+":"+d(a)}function ai(e){if("number"==typeof e&&isFinite(e)&&e>0)return e;if("string"!=typeof e)return 0;var t=e.trim();if(!t||"—"===t||"-"===t)return 0;var i=t.match(/(\d+)\s*h(?:our|ora|s)?/i),a=t.match(/(\d+)\s*m(?:in|uto|s)?/i),n=t.match(/(\d+)\s*s(?:ec|eg)?/i);if(i||a||n)return 3600*(i?parseInt(i[1],10):0)+60*(a?parseInt(a[1],10):0)+(n?parseInt(n[1],10):0);if(-1!==t.indexOf(":")){var r=t.split(":");if(2===r.length){var o=Number(r[0]),l=Number(r[1]);if(isFinite(o)&&isFinite(l)&&o>=0&&l>=0)return 60*o+l}else if(3===r.length){o=Number(r[0]),l=Number(r[1]);var s=Number(r[2]);if(isFinite(o)&&isFinite(l)&&isFinite(s)&&o>=0&&l>=0&&s>=0)return 3600*o+60*l+s}}var d=Number(t);return isFinite(d)&&d>0?d:0}var ni=null;function ri(){ni&&(clearInterval(ni),ni=null)}function oi(e,t){if(ge&&ye&&be){var i=ai(t);if(!i&&ke.playerEpisode&&ke.playerEpisode.duration&&(i=ai(ke.playerEpisode.duration)),!i&&ke.playerItem&&ke.playerItem.duration&&(i=ai(ke.playerItem.duration)),!i&&pe&&isFinite(pe.duration)&&pe.duration>0&&(i=pe.duration),!i&&ta&&ta.length){var a=ta[ta.length-1];a&&a.end>0&&(i=Math.round(a.end+60))}if(e=Number(e)||0,ge.textContent=ii(e),!i||i<=0)e>(i=I(ke.playerItem)?2700:6300)&&(i=Math.round(1.15*e));ye.textContent=ii(i);var n=Math.min(100,Math.max(0,e/i*100));if(be.style.width=n.toFixed(2)+"%",we&&(we.style.left=n.toFixed(2)+"%"),pe&&pe.buffered&&pe.buffered.length>0)try{var r=pe.buffered.end(pe.buffered.length-1);en&&(r+=tn);var o=Math.min(100,Math.max(0,r/i*100));Ce&&(Ce.style.width=o.toFixed(2)+"%")}catch(e){}}}function li(e){Se||(Se=r("player-osd-icon")),Se&&(ti&&(clearTimeout(ti),ti=null),"pause"===e?(Se.style.backgroundImage="url(media/ui/common/icon_status_pause.png)",Se.classList.add("is-active")):"forward"===e?(Se.style.backgroundImage="url(media/ui/common/icon_status_forward.png)",Se.classList.add("is-active"),ti=setTimeout(function(){Se.classList.remove("is-active")},900)):"backward"===e?(Se.style.backgroundImage="url(media/ui/common/icon_status_backward.png)",Se.classList.add("is-active"),ti=setTimeout(function(){Se.classList.remove("is-active")},900)):Se.classList.remove("is-active"))}function commitScrubSeek(){if(window.__xeScrubTimer){clearTimeout(window.__xeScrubTimer);window.__xeScrubTimer=null;}if(!window.__xeScrubActive)return;var t=window.__xeScrubTarget||0,d=window.__xeScrubDur||0,fromT=window.__xeScrubOrigin||0;window.__xeScrubActive=!1;window.__xeScrubCount=0;window.__xeScrubDir=0;window.__simulatedCurrentTime=t;var lockMs=Math.abs(t-fromT)>=600?6000:4000;window.__xeSeekLock={target:t,until:Date.now()+lockMs};var avAct=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());if(avAct){try{if(typeof window.CactusAVPlay.seekAbsolute==="function"){window.CactusAVPlay.seekAbsolute(t*1000);}}catch(err){}}else if(pe){try{pe.currentTime=t;}catch(err){}}oi(t,d);sa(t);saveXuperHistory(t,d,true);}
function si(e){var avAct=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());var avDur=(avAct&&typeof window.CactusAVPlay.getDuration==="function")?window.CactusAVPlay.getDuration():0;var dur=(avDur>0)?avDur:((pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:(ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):(ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):7200)));var dir=e>=0?1:-1;if(!avAct&&pe){var baseCur=(pe&&isFinite(pe.currentTime)&&pe.currentTime>0)?pe.currentTime:(window.__simulatedCurrentTime||0);var wTarget=Math.max(0,Math.min(dur>2?dur-2:dur,baseCur+e));window.__simulatedCurrentTime=wTarget;window.__xeSeekLock=null;try{pe.currentTime=wTarget;}catch(err){}oi(wTarget,dur);pi();li(dir>0?"forward":"backward");sa(wTarget);if(window.__xeHistSaveTimer)clearTimeout(window.__xeHistSaveTimer);window.__xeHistSaveTimer=setTimeout(function(){saveXuperHistory(window.__simulatedCurrentTime||wTarget,dur,true);},600);return;}var cur=0;if(window.__xeScrubActive){cur=window.__xeScrubTarget||0;window.__xeScrubCount=(window.__xeScrubDir===dir)?((window.__xeScrubCount||0)+1):1;window.__xeScrubDir=dir;}else{window.__xeScrubActive=!0;window.__xeScrubDir=dir;window.__xeScrubCount=1;var lk=window.__xeSeekLock;cur=(lk&&lk.target>=0)?lk.target:getCurrentVodPlaybackTime();window.__xeScrubOrigin=cur;}var step=e;var target=Math.max(0,Math.min(dur>15?dur-10:(dur>3?dur-3:dur),cur+step));window.__xeScrubTarget=target;window.__xeScrubDur=dur;window.__simulatedCurrentTime=target;window.__xeSeekLock={target:target,until:0};oi(target,dur);if(window.__xeScrubCount===1||window.__xeScrubCount%3===0){pi();li(dir>0?"forward":"backward");}if(window.__xeScrubTimer){clearTimeout(window.__xeScrubTimer);window.__xeScrubTimer=null;}window.__xeScrubTimer=setTimeout(commitScrubSeek,320);}function di(){if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){try{if(typeof window.CactusAVPlay.toggle==="function")window.CactusAVPlay.toggle();else if(typeof window.CactusAVPlay.pause==="function")window.CactusAVPlay.pause();}catch(e){}var nowPaused=!!(window.CactusAVPlay.isPaused&&window.CactusAVPlay.isPaused());var avDur=window.CactusAVPlay.getDuration?window.CactusAVPlay.getDuration():0;var avPos=window.CactusAVPlay.getCurrentPosition?window.CactusAVPlay.getCurrentPosition():(window.__simulatedCurrentTime||0);if(avDur>0)oi(avPos,avDur);li(nowPaused?"pause":"none");pi();return;}if(pe)if(pe.paused){try{var e=pe.play();e&&e.catch&&e.catch(function(){})}catch(e){}li("none"),pi()}else{try{pe.pause()}catch(e){}li("pause"),pi()}}function ci(){ke.infoTimer&&(clearTimeout(ke.infoTimer),ke.infoTimer=null),ke.infoTimer=setTimeout(function(){ke.infoTimer=null,"player"!==ke.screen||ke.channelsOpen||ui()},ei)}function pi(){if("player"!==ke.screen)return;ke.infobar=!0;if("vod"===ke.playerMode){if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){var avDur=window.CactusAVPlay.getDuration?window.CactusAVPlay.getDuration():0;var avPos=window.CactusAVPlay.getCurrentPosition?window.CactusAVPlay.getCurrentPosition():(window.__simulatedCurrentTime||0);if(avDur>0)oi(avPos,avDur);}ve&&ve.classList.add("is-active");de&&de.classList.remove("is-active");}else{de&&de.classList.add("is-active");ve&&ve.classList.remove("is-active");}ci()}function ui(){ke.infoTimer&&(clearTimeout(ke.infoTimer),ke.infoTimer=null),ke.infobar=!1,de&&de.classList.remove("is-active"),ve&&ve.classList.remove("is-active"),"player"===ke.screen&&ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star")&&Fe(se)}function fi(){pi()}function vi(){ui()}var hi=null,mi=null,gi=null,yi=null,bi=null,Ci=null,wi=null,Si=null,xi=null,_i=null,Li=null,ki=null,Ii=null,Ti=null,Ei=null,Mi=null,qi=null,Oi=null,Ai=null,Di=null,Pi=null,Ni=null,Ri=null,Ui=null,Fi=null,Bi=null,Hi=null,zi=null,Vi=!1,ji=!1,Wi=null,$i=0,Xi=!1,Qi=null,Gi=!0,Ji=!1,Ki=0,Yi="normal",Zi="white",ea="contain",ta=[],ia={},aa={},na=null;try{var _subSaved=localStorage.getItem("xuper_subtitles_enabled");if(_subSaved==="false"){Gi=false;}else{Gi=true;}var _stySaved=localStorage.getItem("xuper_sub_style");if(_stySaved)Zi=_stySaved;var _szSaved=localStorage.getItem("xuper_sub_size");if(_szSaved)Yi=_szSaved;}catch(e){}function ra(e){if(!e)return 0;var m=String(e).trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/);if(!m)return 0;var h=m[1]?parseInt(m[1],10):0,mi=parseInt(m[2],10)||0,s=parseInt(m[3],10)||0,ms=m[4]?(m[4]+"00").slice(0,3):"0";return h*3600+mi*60+s+(parseInt(ms,10)||0)/1000;}function oa(e){var t=++Ki;if(!e||!e.url||window.__subtitlesEnabled===false||!Gi){ta=[];window.__lastLoadedSubUrl=null;var subEls=[zi||r("player-subtitles"),r("subtitle-layer")];for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}}return;}var subEls=[zi||r("player-subtitles"),r("subtitle-layer")];for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}}function loadSubReq(reqUrl,isFallback){try{var i=new XMLHttpRequest;i.open("GET",reqUrl,!0);i.onload=function(){if(t!==Ki||window.__subtitlesEnabled===false||!Gi)return;if((i.status===0||(i.status>=200&&i.status<300))&&i.responseText){window.__lastLoadedSubUrl=e.url;ta=(window.CollateralSubtitles&&window.CollateralSubtitles.parse)?window.CollateralSubtitles.parse(i.responseText):function(raw){var cues=[];if(!raw)return cues;var norm=raw.replace(/\r\n/g,"\n").replace(/\r/g,"\n").replace(/^\uFEFF?WEBVTT[^\n]*\n+/i,"");var blks=norm.split(/\n\s*\n/);for(var b=0;b<blks.length;b++){var lns=blks[b].trim().split("\n");if(!lns.length)continue;var tIdx=-1;for(var l=0;l<lns.length;l++)if(lns[l].indexOf("-->")!==-1){tIdx=l;break;}if(tIdx===-1)continue;var p=lns[tIdx].split("-->");if(p.length<2)continue;var st=ra(p[0]),en=ra(p[1]);if(en<=st)continue;var txt=lns.slice(tIdx+1).join("<br>").replace(/<v[^>]*>/gi,"").replace(/<\/v>/gi,"").replace(/<font[^>]*>/gi,"").replace(/<\/font>/gi,"").replace(/<c[^>]*>/gi,"").replace(/<\/c>/gi,"").trim();if(txt)cues.push({start:st,end:en,text:txt});}return cues;}(i.responseText);la();var curPos=pe?(pe.currentTime||0):(window.__simulatedCurrentTime||0);sa(curPos);}else if(!isFallback&&window.XuperRelay&&typeof window.XuperRelay.wrapSubtitleUrl==="function"&&(i.status===403||i.status===451||i.status>=500)){var relUrl=window.XuperRelay.wrapSubtitleUrl(e.url);if(relUrl&&relUrl!==reqUrl){loadSubReq(relUrl,!0);}}};i.onerror=function(){if(t!==Ki||window.__subtitlesEnabled===false||!Gi)return;if(!isFallback&&window.XuperRelay&&typeof window.XuperRelay.wrapSubtitleUrl==="function"){var relUrl=window.XuperRelay.wrapSubtitleUrl(e.url);if(relUrl&&relUrl!==reqUrl){loadSubReq(relUrl,!0);}}};i.send();}catch(err){console.warn("[oa subtitle error]",err);}}loadSubReq(e.url,!1);}function la(){zi=zi||r("player-subtitles");var sl=r("subtitle-layer");var els=[zi,sl];for(var i=0;i<els.length;i++){var elNode=els[i];if(elNode){elNode.classList.remove("size-small","size-normal","size-big");elNode.classList.add("size-"+(Yi||"normal"));elNode.classList.remove("color-white","color-yellow","color-black");elNode.classList.add("color-"+(Zi||"white"));}}}function sa(e){var subEls=[zi,r("subtitle-layer")];if(!Gi||window.__subtitlesEnabled===false){for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]&&subEls[sIdx].innerHTML!==""){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}}return;}if(!ta||!ta.length)return;var t=null;for(var i=0;i<ta.length;i++)if(e>=ta[i].start&&e<=ta[i].end){t=ta[i];break;}if(t){var a='<span class="player-subtitles-text">'+t.text+"</span>";for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]){if(subEls[sIdx].innerHTML!==a){subEls[sIdx].innerHTML=a;}subEls[sIdx].hidden=false;subEls[sIdx].style.display="block";}}}else{for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]&&subEls[sIdx].innerHTML!==""){subEls[sIdx].innerHTML="";}}}}function da(){return"detail"===ke.screen?ke.detail||null:ke.playerItem||ke.detail||null}var ca={};function pa(e){return e&&(e.seriesId||e.id)||""}function ua(e){var t=pa(e);ke.streamMode=ca[t]?"smooth":"normal"}function fa(e,t){var i=pa(e);ke.streamMode=t?"smooth":"normal",i&&(ca[i]=!!t)}function va(){$i=0,Xi=!1,Qi=null;var savedSub=true;try{if(localStorage.getItem('xuper_subtitles_enabled')==='false')savedSub=false;}catch(e){}Gi=(ke.playback&&ke.playback.subtitle!==false)&&savedSub;Ji=!1;Ki++;ke.trackIndex=0;ta=[];zi=zi||r("player-subtitles");zi&&(zi.innerHTML="");var sl=r("subtitle-layer");sl&&(sl.innerHTML="");window.__subtitlesEnabled=Gi;la();}function ha(e){return e&&I(e)?"player"===ke.screen&&ke.playerEpisode?ke.playerEpisode:ke.detailEpisode?ke.detailEpisode:e.episodes&&e.episodes[0]||null:null}function ma(e){if(!e)return"";var t=ha(e);return t&&t.id?t.id:e.id||""}function ga(e,t){if(t=t||function(){},!e)return t(null);var i=ma(e);if(!i)return t(null);var cachedM=ia[i];if(cachedM&&cachedM._ts&&(Date.now()-cachedM._ts)<7200000)return Ca(cachedM),t(cachedM);if(aa[i])aa[i].push(t);else{aa[i]=[t];var a=ha(e),n={contentId:i},r=e.seasonId||e.id;a&&a.id&&r&&a.id!==r&&(n.seriesContentId=r);if(a&&(a.number||a.seriesNumber||a.episode))n.episode=Number(a.number||a.seriesNumber||a.episode)||1;D("mediaInfo",n,function(e,t){var a=aa[i]||[];delete aa[i];var n=!e&&t&&!1!==t.returnValue?t:null;if(n){n._ts=Date.now();ia[i]=n;Ca(n);}for(var r=0;r<a.length;r++)try{a[r](n)}catch(e){}})}}function ya(e){var t=(e||"").split(/[,\/;|]/);var latIdx=-1,espIdx=-1,genIdx=-1;for(var i=0;i<t.length;i++){var seg=t[i].trim().toLowerCase();if(/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(seg)){if(latIdx<0)latIdx=i;}else if(/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(seg)){if(espIdx<0)espIdx=i;}else if(/^(spa|es|spanish|español)$/i.test(seg)){if(genIdx<0)genIdx=i;}}if(latIdx>=0)return latIdx;if(espIdx>=0)return espIdx;if(genIdx>=0)return genIdx;return 0;}function ba(e){for(var t=[],i=e&&e.subtitles||[],a=0;a<i.length;a++)t.push({lang:i[a].lang,url:i[a].url,format:i[a].format});return t.sort(function(e,t){return(/^(es|spa|esp)$/i.test(e.lang||"")?0:1)-(/^(es|spa|esp)$/i.test(t.lang||"")?0:1)}),t}function Ca(e){var savedSub=true;try{if(localStorage.getItem('xuper_subtitles_enabled')==='false')savedSub=false;}catch(err){}if(!savedSub||(ke.playback&&ke.playback.subtitle===false)){Gi=false;window.__subtitlesEnabled=false;oa(null);return;}Gi=true;window.__subtitlesEnabled=true;var t=getAvailableSubtitleTracks();if(!t.length){Qi=null;oa(null);return;}if(Qi){var _qStillValid=false;for(var _qi=0;_qi<t.length;_qi++){if((Qi.url&&t[_qi].url===Qi.url)||(void 0!==Qi.avIndex&&t[_qi].avIndex===Qi.avIndex)||(void 0!==Qi.hlsIndex&&t[_qi].hlsIndex===Qi.hlsIndex)){_qStillValid=true;break;}}if(!_qStillValid)Qi=null;}if(!Qi||!Ji){var defSub=null;for(var si=0;si<t.length;si++){var sl=String(t[si].lang||t[si].label||"").toLowerCase();if(/es|spa|castell|latino/.test(sl)){defSub=t[si];break;}}Qi=defSub||t[0];}if(Qi){if(void 0!==Qi.avIndex&&window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack){window.CactusAVPlay.setSubtitleTrack(Qi.avIndex);oa(null);}else if(void 0!==Qi.hlsIndex&&pe&&pe._hls){pe._hls.subtitleTrack=Qi.hlsIndex;oa(null);}else if(Qi.url){if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);if(pe&&pe._captions&&pe._captions.select&&typeof Qi._index==="number"){pe._captions.select(Qi._index);}oa(Qi);}}}function wa(){Wi&&clearTimeout(Wi),Wi=setTimeout(function(){xa()},8e3)}function Sa(){(hi||Xa(),hi)&&(Vi=!0,ji=!1,ui(),_a(),hi.classList.add("is-active"),zi&&zi.classList.add("shift-up"),(r("subtitle-layer")&&r("subtitle-layer").classList.add("shift-up")),ga(ke.playerItem,function(){Vi&&_a()}),wa(),I(ke.playerItem)&&Li?Fe(Li):(function(){var selAudio=Si?Si.querySelector(".psv-btn.is-selected"):null;if(selAudio)Fe(selAudio);else if(bi)Fe(bi);})())}function xa(){Wi&&(clearTimeout(Wi),Wi=null),Vi=!1,hi&&hi.classList.remove("is-active"),zi&&zi.classList.remove("shift-up");var slRem=r("subtitle-layer");slRem&&slRem.classList.remove("shift-up"),"player"!==ke.screen||ji||Fe(se)}function _a(){var e=ke.focus?s(ke.focus,".psv-row"):null,t=e?e.id:"",i=e&&ke.focus?ke.focus.textContent:"";if(ka(),function(){if(!Si)return;Si.classList.remove("is-hidden")}(),updatePsvAudio(),updatePsvSubtitles(),Ra(),Ua(),La(),Vi&&t&&hi)for(var a=hi.querySelectorAll(".psv-row"),n=0;n<a.length;n++)if(a[n].id===t){for(var r=a[n].querySelectorAll(".focusable"),o=null,l=0;l<r.length;l++)if(r[l].textContent===i){o=r[l];break}var d=o||Be(a[n]);d&&Fe(d,!0);break}}function La(){if(hi){for(var e=hi.querySelectorAll(".psv-row"),t=0;t<e.length;t++)e[t].classList.remove("is-row-focused");var i=ke.focus?s(ke.focus,".psv-row"):null;i&&i.classList.add("is-row-focused")}}function ka(){if(gi){var e=ke.playerItem;if(e&&I(e)){if(gi.style.display="block",yi){o(yi);var t=Ia(e),i=t[ke.playerSeasonIndex]||t[0],a=i&&i.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:i&&i._episodes||e.episodes||[];if(a.length){for(var r=0,l=0;l<a.length;l++)if(ke.playerEpisode&&(a[l].id===ke.playerEpisode.id||a[l].number===ke.playerEpisode.number)){r=l;break}var s=Nt(a.length);(void 0===ke.playerEpisodeRange||ke.playerEpisodeRange>=s.length)&&(ke.playerEpisodeRange=Math.floor(r/20));for(var d=s[ke.playerEpisodeRange]||s[0],c=n("div","psv-episode-numbers"),p=d.start;p<d.end;p++)(function(e,t){var i=String(void 0!==e.number&&null!==e.number?e.number:t+1),a=n("button","psv-ep-btn focusable"+(t===r?" is-selected":""),i);a._activate=function(){Da(e)},c.appendChild(a)})(a[p],p);yi.appendChild(c);for(var u=n("div","psv-episode-ranges"),f=0;f<s.length;f++)(function(e,t){var i=n("button","psv-range-btn focusable"+(e===ke.playerEpisodeRange?" is-selected":""),t.start+1+"-"+t.end);i._activate=function(){ke.playerEpisodeRange=e,ka();var t=yi.querySelector(".psv-ep-btn");t&&Fe(t)},u.appendChild(i)})(f,s[f]);yi.appendChild(u)}else yi.appendChild(n("div","psv-selection-empty","Temporadas y episodios"))}}else gi.style.display="none"}}function Ia(e){return e&&e.seasons&&e.seasons.length?e.seasons:[{id:e?e.id:"",number:1}]}function Ta(e,t,i){var a=t&&void 0!==t.number&&null!==t.number?t.number:i+1,n=String(t&&(t.title||t.name)||"").trim(),r=String(e&&e.title||"").trim().replace(/[\s\-–_]*[TtSs]\d+$/,"");return r&&0===n.indexOf(r)&&(n=n.substring(r.length)),(n=n.replace(/^[\s\-–_:.]+/,"").trim())&&!/^(?:[TtSs]?\d+[\s\-–_.:]*)+$/.test(n)||(n="Episodio "+a),n}function Ea(e){var t=String(e&&e.duration||"").trim(),i=/^(\d+):(\d+)(?::(\d+))?$/.exec(t);return i?i[3]?(parseInt(i[1],10)||0)+" h "+(parseInt(i[2],10)||0)+" min":(parseInt(i[1],10)||0)+" min":t}function Ma(){var e=ke.playerItem;if(e&&I(e)&&(Vi&&xa(),ki||Xa(),ki)){if(!(e.episodes&&e.episodes.length||e._detailsLoaded))return cn("Cargando capítulos…"),void H(e,function(){cn("");"player"===ke.screen&&(!ke.playerEpisode&&e.episodes&&e.episodes.length&&(ke.playerEpisode=e.episodes[0],ke.detailEpisode=e.episodes[0]),Ma())});!ke.playerEpisode&&e.episodes&&e.episodes.length&&(ke.playerEpisode=e.episodes[0],ke.detailEpisode=e.episodes[0],ke.playerSeasonIndex=ke.detailSeason||0),ke.episodeBrowserOpen=!0,ke.browserSeason=ke.playerSeasonIndex||0,ki.classList.add("is-active"),vi(),function(){var e=ke.playerItem;if(!e||!ki)return;var t=Ia(e);ke.browserSeason>=t.length&&(ke.browserSeason=0);ke.browserSeason<0&&(ke.browserSeason=0);var i=t[ke.browserSeason],a=t[ke.playerSeasonIndex]||t[0],r=ke.playerEpisode;Ii&&(Ii.textContent=e.title||"");if(Ti)if(r){var l=[];a&&a.number&&l.push("T"+a.number),r.number&&l.push("E"+r.number),Ti.textContent="Reproduciendo "+l.join(" ")+" · "+Ta(e,r)}else Ti.textContent="Elige un episodio";Oi&&(Oi.textContent="Episodios · Temporada "+(i&&i.number||ke.browserSeason+1));(function(e,t){if(!Ei||!Mi)return;o(Ei),Mi.style.display="flex";for(var i=0;i<t.length;i++)(function(e){var i=n("div","pe-season focusable","Temporada "+(t[e].number||e+1));e===ke.browserSeason&&i.classList.add("is-selected"),i._onFocus=function(){ke.browserSeason!==e&&Aa(e,!1)},i._activate=function(){Aa(e,!0)},Ei.appendChild(i)})(i)})(0,t),Oa(e,i)}();var t=(qi?qi.querySelector(".pe-ep.is-current"):null)||(qi?Be(qi):null)||(Mi&&"none"!==Mi.style.display?Be(Ei):null);t&&Fe(t)}}function qa(e){ki&&ke.episodeBrowserOpen&&(ke.episodeBrowserOpen=!1,ki.classList.remove("is-active"),!e&&"player"===ke.screen&&se&&Fe(se))}function Oa(e,t){if(qi&&t){o(qi);var i=t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:t._episodes||[];if(!i.length)return qi.appendChild(n("div","pe-loading","Cargando episodios…")),void function(e,t,i){i=i||function(){},e&&t?t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?(t._episodes=e.episodes,i(e.episodes)):t._episodes?i(t._episodes):t._loading?(t._wait=t._wait||[],t._wait.push(i)):(t._loading=!0,t._wait=[i],D("detail",{contentId:t.id},function(e,i){t._loading=!1;var a=!e&&i&&!1!==i.returnValue&&i.episodes?i.episodes:[];a.length&&(t._episodes=a);var n=t._wait||[];t._wait=[];for(var r=0;r<n.length;r++)try{n[r](a)}catch(e){}})):i([])}(e,t,function(i){if(ke.episodeBrowserOpen&&(Ia(e)[ke.browserSeason]===t&&(Oa(e,t),s(ke.focus,"#pe-episodes")))){var a=qi.querySelector(".pe-ep.is-current")||Be(qi);a&&Fe(a)}});for(var a=Math.min(i.length,24),r=0;r<a;r++)(function(t,i){var a=n("div","pe-ep focusable"),r=void 0!==t.number&&null!==t.number?t.number:i+1;a.appendChild(n("div","pe-num",String(r)));var o=n("div","pe-thumb"),l=n("div","pe-thumb-play","▶");o.appendChild(l),a.appendChild(o);var s=n("div","pe-info");s.appendChild(n("div","pe-name",Ta(e,t,i)));var d=[],c=Ea(t);c&&d.push(c),t.quality&&d.push(String(t.quality).split(",")[0].toUpperCase()),s.appendChild(n("div","pe-meta",d.join("   ·   "))),t.description&&s.appendChild(n("div","pe-desc",t.description)),a.appendChild(s);var p=ke.playerEpisode&&(ke.playerEpisode.id===t.id||void 0!==ke.playerEpisode.number&&ke.playerEpisode.number===t.number);a.appendChild(n("div","pe-badge","▶ REPRODUCIENDO")),p&&a.classList.add("is-current"),a._activate=function(){Da(t)},qi.appendChild(a)})(i[r],r);i.length>a&&qi.appendChild(n("div","pe-loading","Mostrando los primeros "+a+" capítulos"))}}function Aa(e,t){var i=ke.playerItem,a=Ia(i);if(a[e]&&(ke.browserSeason=e,function(){if(Ei)for(var e=Ei.children,t=0;t<e.length;t++)e[t].classList.toggle("is-selected",t===ke.browserSeason)}(),Oi&&(Oi.textContent="Episodios · Temporada "+(a[e].number||e+1)),Oa(i,a[e]),t)){var n=qi?qi.querySelector(".pe-ep.is-current")||Be(qi):null;n&&Fe(n)}}function Da(e){var t=ke.playerItem;if(t&&e){var i=Ia(t),a=i[ke.playerSeasonIndex];a&&a.id===(t.seasonId||t.id)&&t.episodes&&t.episodes.length&&(a._episodes=t.episodes);var n=void 0!==ke.playerSeasonIndex&&null!==ke.playerSeasonIndex?ke.playerSeasonIndex:ke.browserSeason||0,r=i[n];r&&(ke.detailSeason!==n&&(ke.detailSeason=n,ke.detailNeedsRebuild=!0),r.id&&(t.seasonId=r.id),r._episodes&&(t.episodes=r._episodes)),qa(),Vi&&xa(),Pa(t,e)}}function Pa(e,t){if(e&&t){ke.playerMode="vod",ke.streamError="",window.__resumeStartTime=0,window.__simulatedCurrentTime=0,ke.playerItem=e,ke.playerEpisode=t,ke.detailEpisode=t,ke.playerSeasonIndex=ke.detailSeason||0,se&&de&&bn(),Na(e),ke.episodeSwitchTimer&&clearTimeout(ke.episodeSwitchTimer),ke.episodeSwitchSeq=(ke.episodeSwitchSeq||0)+1;var i=ke.episodeSwitchSeq;dn(),cn("Cambiando capítulo…"),ke.episodeSwitchTimer=setTimeout(function(){ke.episodeSwitchTimer=null,i===ke.episodeSwitchSeq&&("player"===ke.screen||"detail"===ke.screen)&&fn(e,t)},300)}}function Na(e){if(Y)for(var t=Y.querySelectorAll(".detail-episode"),i=0;i<t.length;i++){var ep=t[i]._ep,deEp=ke.detailEpisode;var a=!!(ep&&deEp&&(ep===deEp||(ep.id&&deEp.id&&String(ep.id)===String(deEp.id))||(void 0!==ep.number&&void 0!==deEp.number&&String(ep.number)===String(deEp.number))));t[i].classList.toggle("is-playing",a)}}function Ra(){var e="relay"===ke.streamMode||"smooth"===ke.streamMode;if(Ci){Ci.classList.toggle("is-selected",e);var t=Ci.querySelector(".psv-check");t&&(t.style.display=e?"block":"none")}if(wi){wi.classList.toggle("is-selected",!e);var i=wi.querySelector(".psv-check");i&&(i.style.display=e?"none":"block")}}function Ua(){if(_i)for(var e=_i.querySelectorAll(".psv-btn"),t=0;t<e.length;t++){var i=e[t].getAttribute("data-aspect")===ea;e[t].classList.toggle("is-selected",i);var a=e[t].querySelector(".psv-check");a&&(a.style.display=i?"block":"none")}}function Fa(e){ea=e||"contain",pe&&(pe.classList.remove("aspect-cover","aspect-contain","aspect-16-9","aspect-4-3"),pe.classList.add("aspect-"+ea)),Ua()}function Ba(e){if(mi||Xa(),mi){Wi&&(clearTimeout(Wi),Wi=null),ji=!0,na=ke.focus;var t=e||da();"detail"===ke.screen&&(t=ke.detail||t),za(),Va(),la(),mi.classList.add("is-active"),ga(t,function(){ji&&(za(),Va())});var i=Ai&&Ai.querySelector(".focusable")||Di||Hi;i&&Fe(i)}}function Ha(){ji=!1,mi&&mi.classList.remove("is-active"),Vi?(updatePsvAudio(),bi&&Fe(bi),wa()):na&&Ne(na)?Fe(na):"player"===ke.screen&&Fe(se),na=null}function getAvailableAudioTracks(){
  var t=[];
  var seenIdx={};
  var hasRealStreamTracks=false;
  var activeRealIdx=null;
  function classifyLangLabel(code,labelStr){
    var cleanCode=String(code||"").toLowerCase().replace(/_/g,"-").trim();
    var rawLbl=String(labelStr||"").trim();
    if(/es-?es|castellano|castilian|spain|españa|\besp(?!l)\b/i.test(cleanCode)||/españa|castellano|castilian/i.test(rawLbl)){
      return "Español España";
    }
    if(/es-?(419|mx|ar|co|pe|cl|lat)|\besl\b|\blat\b|latino/i.test(cleanCode)||/latino|419|\bes-?lat\b|\besl\b/i.test(rawLbl)){
      return "Español Latino";
    }
    if(/^(es|spa|spanish|español)$/i.test(cleanCode)||/^español$/i.test(rawLbl)){
      return "Español";
    }
    return rawLbl||ja(cleanCode);
  }
  function addTrack(idx,code,labelStr,forceReal){
    var numIdx=Number(idx);
    if(!isFinite(numIdx))numIdx=t.length;
    if(seenIdx[numIdx])return;
    seenIdx[numIdx]=true;
    var cleanCode=String(code||"").toLowerCase().trim();
    var cleanLabel=classifyLangLabel(cleanCode,labelStr);
    if(!cleanLabel)cleanLabel="Pista "+(numIdx+1);
    t.push({index:numIdx,code:cleanCode,label:cleanLabel,_real:!!forceReal});
  }
  if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.getAudioTracks){
    try{
      var avTracks=window.CactusAVPlay.getAudioTracks();
      if(avTracks&&avTracks.length>0){
        hasRealStreamTracks=true;
        for(var tr=0;tr<avTracks.length;tr++){
          var atObj=avTracks[tr];
          var lbl=atObj.name||"";
          var codeStr=String((atObj.details&&(atObj.details.language||atObj.details.track_lang||atObj.details.lang||atObj.details.title))||lbl||"");
          addTrack(atObj.index!==undefined?atObj.index:tr,codeStr,lbl,true);
        }
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length>0){
    try{
      hasRealStreamTracks=true;
      if(typeof pe._hls.audioTrack==="number"&&pe._hls.audioTrack>=0)activeRealIdx=pe._hls.audioTrack;
      for(var h=0;h<pe._hls.audioTracks.length;h++){
        var ht=pe._hls.audioTracks[h];
        var hName=ht.name||"";
        var hLang=ht.lang||"";
        addTrack(h,hLang||hName,hName||ja(hLang),true);
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe._cactusAudio&&pe._cactusAudio.tracks&&pe._cactusAudio.tracks.length>0){
    try{
      hasRealStreamTracks=true;
      if(typeof pe._cactusAudio.selected==="number"&&pe._cactusAudio.selected>=0)activeRealIdx=pe._cactusAudio.selected;
      for(var c=0;c<pe._cactusAudio.tracks.length;c++){
        var ct=pe._cactusAudio.tracks[c];
        addTrack(c,ct.lang||ct.label,ct.label,true);
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe.audioTracks&&pe.audioTracks.length>0){
    try{
      hasRealStreamTracks=true;
      for(var m=0;m<pe.audioTracks.length;m++){
        var mt=pe.audioTracks[m];
        if(mt.enabled&&activeRealIdx===null)activeRealIdx=m;
        addTrack(m,mt.language||mt.label,mt.label,true);
      }
    }catch(e){}
  }
  var itm=da()||ke.playerItem||ke.detail;
  var ep=(itm&&typeof ha==="function")?ha(itm):null;
  var itmId=(itm&&typeof ma==="function")?ma(itm):(itm&&itm.id);
  var media=(itmId&&ia&&ia[itmId])||{};
  var rawStr=media.audio||(ep&&(ep.audio||ep.streamAudioInfo))||(itm&&(itm.audio||itm.streamAudioInfo||itm.languages||itm.language||itm.dubLanguage||itm.voiceLanguage))||"";
  if(!hasRealStreamTracks&&!t.length&&rawStr){
    var parts=String(rawStr).split(/[,\/;|]/);
    var pIdx=0;
    for(var p=0;p<parts.length;p++){
      var seg=parts[p].trim();
      if(seg)addTrack(pIdx++,seg,"",false);
    }
  }
  if(!hasRealStreamTracks&&!t.length&&window.__xuperStreamInfo&&window.__xuperStreamInfo.availableTracks&&window.__xuperStreamInfo.availableTracks.length>0){
    try{
      for(var sIdx=0;sIdx<window.__xuperStreamInfo.availableTracks.length;sIdx++){
        var st=window.__xuperStreamInfo.availableTracks[sIdx];
        var sVal=st.audio||st.lang||st.language||st.name||"";
        if(sVal)addTrack(sIdx,sVal,st.name||"",false);
      }
    }catch(e){}
  }
  if(!hasRealStreamTracks&&!t.length){
    var isVod=("vod"===ke.playerMode)||("detail"===ke.screen)||(itm&&(itm.type==="teleplay"||itm.type==="movie"||itm.kind==="serie"||itm.kind==="película"||(typeof I==="function"&&I(itm))));
    if(isVod){
      var coreTracks=[
        {code:"es-lat",label:"Español Latino"},
        {code:"es-es",label:"Español España"},
        {code:"en",label:"Inglés"},
        {code:"pt",label:"Portugués"}
      ];
      for(var k=0;k<coreTracks.length;k++){
        addTrack(k,coreTracks[k].code,coreTracks[k].label,false);
      }
    }
  }
  if(!t.length){
    t=[{index:0,code:"orig",label:"Audio principal",_real:false}];
  }

  // Disambiguate duplicate generic labels (e.g. ["spa","spa","eng"] -> "Español (Pista 1)", "Español (Pista 2)", "Inglés")
  var labelCounts={};
  for(var lc=0;lc<t.length;lc++){
    var lblKey=t[lc].label;
    labelCounts[lblKey]=(labelCounts[lblKey]||0)+1;
  }
  var labelSeen={};
  for(var ld=0;ld<t.length;ld++){
    var baseLbl=t[ld].label;
    if(labelCounts[baseLbl]>1){
      labelSeen[baseLbl]=(labelSeen[baseLbl]||0)+1;
      t[ld].label=baseLbl+" (Pista "+labelSeen[baseLbl]+")";
    }
  }

  if(!Xi&&t.length){
    if(activeRealIdx!==null){
      for(var ai=0;ai<t.length;ai++){
        if(t[ai].index===activeRealIdx){$i=activeRealIdx;return t;}
      }
    }
    var defLatIdx=-1, defEspIdx=-1, defGenIdx=-1;
    for(var d=0;d<t.length;d++){
      var dLbl=(t[d].label||"").toLowerCase();
      var dCode=(t[d].code||"").toLowerCase();
      if(dLbl.indexOf("español latino")===0||/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(dCode)){
        if(defLatIdx<0)defLatIdx=t[d].index;
      }else if(dLbl.indexOf("español españa")===0||/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(dCode)){
        if(defEspIdx<0)defEspIdx=t[d].index;
      }else if(dLbl.indexOf("español")===0||/^(es|spa)/i.test(dCode)){
        if(defGenIdx<0)defGenIdx=t[d].index;
      }
    }
    var bestDef=(defLatIdx>=0?defLatIdx:(defEspIdx>=0?defEspIdx:(defGenIdx>=0?defGenIdx:t[0].index)));
    $i=bestDef;
  }

  return t;
}
function updatePsvAudio(){var row=r("psv-audio-row");if(!row)return;var wasInRow=ke.focus&&s(ke.focus,"#psv-audio-row");var focusedIndex=(ke.focus&&ke.focus._track)?ke.focus._track.index:null;var wasConfig=(ke.focus&&ke.focus.id==="psv-btn-config");var tracks=getAvailableAudioTracks();o(row);var buttons=[];for(var i=0;i<tracks.length;i++)(function(tr){var isSel=($i===tr.index);var btn=n("button","psv-btn focusable"+(isSel?" is-selected":""));var chk=n("span","psv-check","✔");chk.style.display=isSel?"block":"none";btn.appendChild(chk);btn.appendChild(document.createTextNode(tr.label));btn._track=tr;btn._activate=function(){$i=tr.index;Wa(tr.index,tr.code);cn("");showPlayerToast("Audio: "+tr.label);updatePsvAudio();za();wa();};row.appendChild(btn);buttons.push(btn);})(tracks[i]);var cfgBtn=n("button","psv-btn focusable psv-btn-config","Configuración");cfgBtn.id="psv-btn-config";cfgBtn._activate=function(){Ba()};row.appendChild(cfgBtn);bi=cfgBtn;if(wasInRow){if(wasConfig){Fe(cfgBtn,!0);}else if(focusedIndex!==null&&buttons[focusedIndex]){Fe(buttons[focusedIndex],!0);}else{var selBtn=buttons.filter(function(b){return b.classList.contains("is-selected")})[0]||buttons[0]||cfgBtn;if(selBtn)Fe(selBtn,!0);}}}function za(){if(Ai){o(Ai);var t=getAvailableAudioTracks();for(var i=0;i<t.length;i++)(function(tr){var btn=n("button","dps-btn focusable"+($i===tr.index?" is-selected":""));btn.textContent=tr.label;btn._activate=function(){$i=tr.index;Wa(tr.index,tr.code);cn("");showPlayerToast("Audio: "+tr.label);za();updatePsvAudio();wa();};Ai.appendChild(btn);})(t[i]);}}function getAvailableSubtitleTracks(){
  var list=[];var seenKeys={};
  function add(track){
    if(!track)return;
    var k=track.avIndex!==undefined?("av:"+track.avIndex):(track.hlsIndex!==undefined?("hls:"+track.hlsIndex):(track.url||track.lang||""));
    if(!k||seenKeys[k])return;
    seenKeys[k]=true;list.push(track);
  }
  var mObj=ia[ma(da())];var mSubs=ba(mObj)||[];
  for(var mi=0;mi<mSubs.length;mi++)add(mSubs[mi]);
  var curItem=da();
  if(curItem&&curItem.subtitles&&Array.isArray(curItem.subtitles)){
    for(var ci=0;ci<curItem.subtitles.length;ci++){var cs=curItem.subtitles[ci];add({lang:cs.lang||cs.language||"und",label:cs.label||cs.name||ja(cs.lang||""),url:cs.url||cs.fileUrl||cs.src,format:cs.format});}
  }
  if(ke.playerEpisode&&ke.playerEpisode.subtitles&&Array.isArray(ke.playerEpisode.subtitles)){
    for(var ei=0;ei<ke.playerEpisode.subtitles.length;ei++){var es=ke.playerEpisode.subtitles[ei];add({lang:es.lang||es.language||"und",label:es.label||es.name||ja(es.lang||""),url:es.url||es.fileUrl||es.src,format:es.format});}
  }
  if(window.__xuperSubtitles&&Array.isArray(window.__xuperSubtitles)){
    for(var xi=0;xi<window.__xuperSubtitles.length;xi++)add(window.__xuperSubtitles[xi]);
  }
  if(pe&&pe._hls&&pe._hls.subtitleTracks&&pe._hls.subtitleTracks.length){
    for(var hi=0;hi<pe._hls.subtitleTracks.length;hi++){var hTr=pe._hls.subtitleTracks[hi];var hLang=hTr.lang||hTr.name||("Pista "+(hi+1));add({lang:hLang,label:ja(hLang)||hTr.name||("Subtítulo "+(hi+1)),hlsIndex:hi});}
  }
  if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.getSubtitleTracks){
    var avSubs=window.CactusAVPlay.getSubtitleTracks();
    for(var sIdx=0;sIdx<avSubs.length;sIdx++){var sObj=avSubs[sIdx];add({lang:sObj.name,label:ja(sObj.name||"")||("Subtítulo "+(sIdx+1)),avIndex:sObj.index});}
  }
  return list;
}
function toggleSubtitles(){
  var e=getAvailableSubtitleTracks();
  if(!e.length){
    showPlayerToast("No hay subtítulos disponibles para este contenido");
    Gi=false;window.__subtitlesEnabled=false;
    if(Di){Di.classList.remove("is-on");var diTxt=Di.querySelector(".dps-switch-text");if(diTxt)diTxt.textContent="OFF";}
    return;
  }
  Gi=!Gi;Ji=true;
  window.__subtitlesEnabled=Gi;
  try{localStorage.setItem('xuper_subtitles_enabled',Gi?'true':'false');}catch(err){}
  if(ke.playback)ke.playback.subtitle=Gi;
  if(Di){Di.classList.toggle("is-on",Gi);var txt=Di.querySelector(".dps-switch-text");if(txt)txt.textContent=Gi?"ON":"OFF";}
  cn("");
  showPlayerToast(Gi?"Subtítulos activados":"Subtítulos desactivados");
  if(!Gi){
    if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
    if(pe&&pe._hls&&typeof pe._hls.subtitleTrack!=="undefined")pe._hls.subtitleTrack=-1;
    if(pe&&pe._captions&&pe._captions.select)pe._captions.select(-1);
    if(pe&&pe.textTracks){
      for(var tt=0;tt<pe.textTracks.length;tt++)pe.textTracks[tt].mode='disabled';
    }
    ta=[];Ki++;window.__lastLoadedSubUrl=null;
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}
    }
  }else{
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
    }
    if(!Qi&&e.length){
      var defSub=null;
      for(var si=0;si<e.length;si++){var sl=String(e[si].lang||e[si].label||"").toLowerCase();if(/es|spa|castell|latino/.test(sl)){defSub=e[si];break;}}
      Qi=defSub||e[0];
    }
    if(Qi){
      if(void 0!==Qi.avIndex&&window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack){
        window.CactusAVPlay.setSubtitleTrack(Qi.avIndex);oa(null);
      }else if(void 0!==Qi.hlsIndex&&pe&&pe._hls){
        pe._hls.subtitleTrack=Qi.hlsIndex;oa(null);
      }else if(Qi.url){
        if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
        if(pe&&pe._captions&&pe._captions.select&&typeof Qi._index==="number"){pe._captions.select(Qi._index);}
        oa(Qi);
      }
    }
  }
  la();
  Va();updatePsvSubtitles();wa();
}
function updatePsvSubStyle(){
  var rEl=r("psv-sub-style-row");
  if(rEl){
    var btns=rEl.querySelectorAll(".psv-btn");
    for(var i=0;i<btns.length;i++){
      var match=btns[i].getAttribute("data-style")===Zi;
      btns[i].classList.toggle("is-selected",match);
      var chk=btns[i].querySelector(".psv-check");
      if(chk)chk.style.display=match?"inline-block":"none";
    }
  }
  if(Bi){
    for(var dBtn=Bi.querySelectorAll(".dps-btn"),bl=0;bl<dBtn.length;bl++){
      var p=dBtn[bl].getAttribute("data-style");
      dBtn[bl].classList.toggle("is-selected",p===Zi);
    }
  }
}
function updatePsvSubSize(){
  var rEl=r("psv-sub-size-row");
  if(rEl){
    var btns=rEl.querySelectorAll(".psv-btn");
    for(var i=0;i<btns.length;i++){
      var match=btns[i].getAttribute("data-size")===Yi;
      btns[i].classList.toggle("is-selected",match);
      var chk=btns[i].querySelector(".psv-check");
      if(chk)chk.style.display=match?"inline-block":"none";
    }
  }
  if(Fi){
    for(var fBtn=Fi.querySelectorAll(".dps-btn"),fl=0;fl<fBtn.length;fl++){
      var s=fBtn[fl].getAttribute("data-size");
      fBtn[fl].classList.toggle("is-selected",s===Yi);
    }
  }
}
function updatePsvSubtitles(){
  var row=r("psv-subtitles-row");
  var sec=r("psv-sec-subtitles");
  var secStyle=r("psv-sec-sub-style");
  var secSize=r("psv-sec-sub-size");
  if(sec)sec.style.display="block";
  if(secStyle)secStyle.style.display="block";
  if(secSize)secSize.style.display="block";
  if(!row)return;
  var tracks=getAvailableSubtitleTracks();
  updatePsvSubStyle();
  updatePsvSubSize();
  var wasInRow=ke.focus&&s(ke.focus,"#psv-subtitles-row");
  var focusedText=ke.focus?ke.focus.textContent:"";
  o(row);
  var offBtn=n("button","psv-btn focusable"+(!Gi?" is-selected":""));
  var offChk=n("span","psv-check","✔");
  offChk.style.display=!Gi?"inline-block":"none";
  offBtn.appendChild(offChk);
  offBtn.appendChild(document.createTextNode("Desactivados"));
  offBtn._activate=function(){
    Gi=false;Ji=true;window.__subtitlesEnabled=false;
    try{localStorage.setItem('xuper_subtitles_enabled','false');}catch(e){}
    if(ke.playback)ke.playback.subtitle=false;
    if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
    if(pe&&pe._hls&&typeof pe._hls.subtitleTrack!=="undefined")pe._hls.subtitleTrack=-1;
    if(pe&&pe._captions&&pe._captions.select)pe._captions.select(-1);
    if(pe&&pe.textTracks){
      for(var tt=0;tt<pe.textTracks.length;tt++)pe.textTracks[tt].mode='disabled';
    }
    ta=[];Ki++;window.__lastLoadedSubUrl=null;
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}
    }
    showPlayerToast("Subtítulos desactivados");
    updatePsvSubtitles();Va();wa();
  };
  row.appendChild(offBtn);
  var buttons=[offBtn];
  for(var i=0;i<tracks.length;i++)(function(tr){
    var isSel=!!Gi&&((Qi&&Qi.url&&tr.url&&Qi.url===tr.url)||(Qi&&void 0!==Qi.avIndex&&void 0!==tr.avIndex&&Qi.avIndex===tr.avIndex)||(Qi&&void 0!==Qi.hlsIndex&&void 0!==tr.hlsIndex&&Qi.hlsIndex===tr.hlsIndex));
    var btn=n("button","psv-btn focusable"+(isSel?" is-selected":""));
    var chk=n("span","psv-check","✔");
    chk.style.display=isSel?"inline-block":"none";
    btn.appendChild(chk);
    btn.appendChild(document.createTextNode(tr.label||ja(tr.lang||"Sub")));
    btn._track=tr;
    btn._activate=function(){
      Qi=tr;Gi=true;Ji=true;window.__subtitlesEnabled=true;
      try{localStorage.setItem('xuper_subtitles_enabled','true');}catch(e){}
      if(ke.playback)ke.playback.subtitle=true;
      var subEls=[r("player-subtitles"),r("subtitle-layer")];
      for(var sIdx=0;sIdx<subEls.length;sIdx++){
        if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
      }
      if(void 0!==tr.avIndex&&window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack){
        window.CactusAVPlay.setSubtitleTrack(tr.avIndex);oa(null);
      }else if(void 0!==tr.hlsIndex&&pe&&pe._hls){
        pe._hls.subtitleTrack=tr.hlsIndex;oa(null);
      }else if(tr.url){
        if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
        if(pe&&pe._captions&&pe._captions.select&&typeof tr._index==="number"){pe._captions.select(tr._index);}
        oa(tr);
      }
      la();
      showPlayerToast("Subtítulos: "+(tr.label||ja(tr.lang||"Sub")));
      updatePsvSubtitles();Va();wa();
    };
    row.appendChild(btn);buttons.push(btn);
  })(tracks[i]);
  if(wasInRow){
    var match=null;
    for(var b=0;b<buttons.length;b++){if(buttons[b].textContent===focusedText){match=buttons[b];break;}}
    if(!match)match=buttons.filter(function(b){return b.classList.contains("is-selected")})[0]||buttons[0];
    if(match)Fe(match,!0);
  }
}
function Va(){
  var e=getAvailableSubtitleTracks();
  if(!e.length){Gi=false;if(ke.screen==="player"&&ke.playerItem)window.__subtitlesEnabled=false;}
  if(Di){
    var t=Di.parentNode;if(t)t.classList.remove("is-hidden");
    Di.classList.toggle("is-on",!!Gi);
    var i=Di.querySelector(".dps-switch-text");if(i)i.textContent=Gi?"ON":"OFF";
    Di._activate=function(){toggleSubtitles();};
  }
  if(Pi)Pi.classList.toggle("is-visible",!!Gi);
  if(Ni)Ni.classList.toggle("is-visible",true);
  if(Ri)Ri.classList.toggle("is-visible",true);
  if(Gi&&Ui){
    o(Ui);
    for(var a=0;a<e.length;a++)(function(subTr){
      var isTrSel=!!Gi&&((Qi&&Qi.url&&subTr.url&&Qi.url===subTr.url)||(Qi&&void 0!==Qi.avIndex&&void 0!==subTr.avIndex&&Qi.avIndex===subTr.avIndex)||(Qi&&void 0!==Qi.hlsIndex&&void 0!==subTr.hlsIndex&&Qi.hlsIndex===subTr.hlsIndex));
      var btn=n("button","dps-btn focusable"+(isTrSel?" is-selected":""));
      btn.textContent=subTr.label||ja(subTr.lang||"Sub");
      btn._activate=function(){
        Qi=subTr;Gi=true;Ji=true;window.__subtitlesEnabled=true;
        try{localStorage.setItem('xuper_subtitles_enabled','true');}catch(err){}
        if(ke.playback)ke.playback.subtitle=true;
        var subEls=[r("player-subtitles"),r("subtitle-layer")];
        for(var sIdx=0;sIdx<subEls.length;sIdx++){
          if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
        }
        if(void 0!==subTr.avIndex&&window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack){
          window.CactusAVPlay.setSubtitleTrack(subTr.avIndex);oa(null);
        }else if(void 0!==subTr.hlsIndex&&pe&&pe._hls){
          pe._hls.subtitleTrack=subTr.hlsIndex;oa(null);
        }else if(subTr.url){
          if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
          if(pe&&pe._captions&&pe._captions.select&&typeof subTr._index==="number"){pe._captions.select(subTr._index);}
          oa(subTr);
        }
        cn("");showPlayerToast("Subtítulos: "+btn.textContent);
        Va();updatePsvSubtitles();wa();
      };
      Ui.appendChild(btn);
    })(e[a]);
  }
  if(Fi)for(var rBtn=Fi.querySelectorAll(".dps-btn"),fl=0;fl<rBtn.length;fl++){var s=rBtn[fl].getAttribute("data-size");rBtn[fl].classList.toggle("is-selected",s===Yi);}
  if(Bi)for(var dBtn=Bi.querySelectorAll(".dps-btn"),bl=0;bl<dBtn.length;bl++){var p=dBtn[bl].getAttribute("data-style");dBtn[bl].classList.toggle("is-selected",p===Zi);}
  updatePsvSubStyle();updatePsvSubSize();
}function ja(e){var t=(e||"").toLowerCase().trim().replace(/_/g,"-");if(/^(pt-br|por-br|brasil|brazil)/.test(t))return"Portugués (Brasil)";if(/^(pt-pt|por-pt|portugal)/.test(t))return"Portugués (Portugal)";if(/^(pt|por|portuguese|portugu[eé]s)/.test(t))return"Portugués";if(/^(es-es|castellano|esp|spain|españa|castilian)/.test(t))return"Español España";if(/^(es-(419|mx|ar|co|pe|cl|lat)|esl|lat|latino)/.test(t))return"Español Latino";if(/^(spa|es|spanish|español)$/.test(t))return"Español";if(/^(eng|ing|en|english|ingl[eé]s)/.test(t))return"Inglés";if(/^(jpn|jap|ja|japanese|japon[eé]s)/.test(t))return"Japonés";if(/^(kor|cor|ko|korean|coreano)/.test(t))return"Coreano";if(/^(fra|fre|fr|french|franc[eé]s)/.test(t))return"Francés";if(/^(ita|it|italian|italiano)/.test(t))return"Italiano";if(/^(deu|ger|de|german|alem[aá]n)/.test(t))return"Alemán";if(/^(chi|zho|zh|chinese|chino)/.test(t))return"Chino";if(/^(rus|ru|russian|ruso)/.test(t))return"Ruso";return t?(t.charAt(0).toUpperCase()+t.slice(1)):"Pista de audio"}function Wa(e,code){$i=e;Xi=!0;var targetLang=String(code||"").toLowerCase();var idxNum=Number(e);if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){try{var avTracks=window.CactusAVPlay.getAudioTracks?window.CactusAVPlay.getAudioTracks():[];var targetIdx=-1;if(avTracks&&avTracks.length>0&&isFinite(idxNum)){for(var ex=0;ex<avTracks.length;ex++){if(Number(avTracks[ex].index)===idxNum){targetIdx=idxNum;break;}}}if(targetIdx<0&&avTracks&&avTracks.length>0){if(!targetLang){targetLang=(0===e?"es-lat":(1===e?"es-es":(2===e?"en":"pt")));}for(var a=0;a<avTracks.length;a++){var at=avTracks[a];var info=String((at.details&&(at.details.language||at.details.track_lang||at.details.lang||at.details.title))||at.name||"").toLowerCase();if(/es-?es|castell|españa|spain|esp(?!l)/i.test(targetLang)){if(/es-?es|castell|españa|spain|esp(?!l)/i.test(info)){targetIdx=at.index;break;}}else if(/es-?lat|lat|419|esl/i.test(targetLang)){if(/es-?lat|lat|419|esl/i.test(info)){targetIdx=at.index;break;}}else if(/pt|por/i.test(targetLang)){if(/pt|por|bra[sz]/i.test(info)){targetIdx=at.index;break;}}else if(/en|ing/i.test(targetLang)){if(/en|ing/i.test(info)){targetIdx=at.index;break;}}}if(targetIdx<0&&/es|spa/.test(targetLang)){var spTracks=[];for(var s=0;s<avTracks.length;s++){var sInfo=String((avTracks[s].details&&(avTracks[s].details.language||avTracks[s].details.track_lang||avTracks[s].details.lang||avTracks[s].details.title))||avTracks[s].name||"").toLowerCase();if(/es|spa|castell|latino/i.test(sInfo)){spTracks.push(avTracks[s]);}}if(spTracks.length>1){targetIdx=(/es-?es|castell|esp/i.test(targetLang))?spTracks[0].index:spTracks[1].index;}else if(spTracks.length===1){targetIdx=spTracks[0].index;}}}if(targetIdx>=0){window.CactusAVPlay.setAudioTrack(targetIdx);}else{window.CactusAVPlay.setAudioTrack(e);}}catch(err){console.warn("[AVPlay setAudioTrack err]",err);}}else if(pe&&pe._hls&&typeof pe._hls.audioTrack!=="undefined"){try{var hTracks=pe._hls.audioTracks||[];if(hTracks.length>0&&isFinite(idxNum)&&idxNum>=0&&idxNum<hTracks.length){pe._hls.audioTrack=idxNum;}else if(hTracks.length>1){if(!targetLang){targetLang=(0===e?"es-lat":(1===e?"es-es":(2===e?"en":"pt")));}var matched=-1;for(var h=0;h<hTracks.length;h++){var hl=String(hTracks[h].lang||hTracks[h].name||"").toLowerCase();if(/es-?es|castell|españa|spain|esp(?!l)/i.test(targetLang)){if(/es-?es|castell|españa|spain|esp(?!l)/i.test(hl)){matched=h;break;}}else if(/es-?lat|lat|419|esl/i.test(targetLang)){if(/es-?lat|lat|419|esl/i.test(hl)){matched=h;break;}}else if(/pt|por/i.test(targetLang)){if(/pt|por|bra[sz]/i.test(hl)){matched=h;break;}}else if(/en|ing/i.test(targetLang)){if(/en|ing/i.test(hl)){matched=h;break;}}}if(matched<0&&/es|spa/.test(targetLang)){var spHLSTracks=[];for(var sh=0;sh<hTracks.length;sh++){var shl=String(hTracks[sh].lang||hTracks[sh].name||"").toLowerCase();if(/es|spa|castell|latino/i.test(shl)){spHLSTracks.push(sh);}}if(spHLSTracks.length>1){matched=(/es-?es|castell|esp/i.test(targetLang))?spHLSTracks[0]:spHLSTracks[1];}else if(spHLSTracks.length===1){matched=spHLSTracks[0];}}pe._hls.audioTrack=(matched>=0?matched:Math.min(e,hTracks.length-1));}else{pe._hls.audioTrack=e;}}catch(err){}}else if(pe&&pe._cactusAudio&&typeof pe._cactusAudio.select==="function"){try{var cTracks=pe._cactusAudio.tracks||[];var cMatched=(isFinite(idxNum)&&idxNum>=0&&idxNum<cTracks.length)?idxNum:-1;if(cMatched<0&&cTracks.length>0){if(!targetLang){targetLang=(0===e?"es-lat":(1===e?"es-es":(2===e?"en":"pt")));}for(var c=0;c<cTracks.length;c++){var cl=String(cTracks[c].lang||cTracks[c].label||"").toLowerCase();if(/es-?es|castell|españa|spain|esp(?!l)/i.test(targetLang)){if(/es-?es|castell|españa|spain|esp(?!l)/i.test(cl)){cMatched=c;break;}}else if(/es-?lat|lat|419|esl/i.test(targetLang)){if(/es-?lat|lat|419|esl/i.test(cl)){cMatched=c;break;}}else if(/pt|por/i.test(targetLang)){if(/pt|por|bra[sz]/i.test(cl)){cMatched=c;break;}}else if(/en|ing/i.test(targetLang)){if(/en|ing/i.test(cl)){cMatched=c;break;}}}if(cMatched<0&&/es|spa/.test(targetLang)){for(var cs=0;cs<cTracks.length;cs++){var csl=String(cTracks[cs].lang||cTracks[cs].label||"").toLowerCase();if(/^(es|spa)|español|castell|latino/i.test(csl)){cMatched=cs;break;}}}}if(cMatched>=0&&cMatched<cTracks.length){$i=cMatched;Promise.resolve(pe._cactusAudio.select(cMatched)).then(function(){try{if(Vi)updatePsvAudio();if(ji)za();}catch(_){}},function(err){console.warn("[CactusAudio select err]",err);showPlayerToast("No se pudo cambiar a esa pista de audio");});}else{showPlayerToast("Pista no disponible en este episodio");}}catch(err){}}else if(pe&&pe.audioTracks&&pe.audioTracks.length){try{for(var i=0;i<pe.audioTracks.length;i++)pe.audioTracks[i].enabled=(i===e);}catch(err){}}else if("player"===ke.screen&&pe&&en){var t=tn+(pe.currentTime||0);pn(en+"?start="+Math.floor(t)+"&a="+e);}}function $a(){if(pe){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=ke.playerItem;dn(),cn("Cambiando reproductor…"),un(t,function(t){if(t){if(-1!==t.indexOf(":8787/s/")){var i=t+"?start="+Math.floor(e);$i&&(i+="&a="+$i),pn(i)}else if(pn(t),e>0)try{pe.currentTime=e}catch(e){}}else ke.streamError||cn("Sin fuente de reproducción")})}}function Xa(){if(se=r("player-stage"),de=r("player-infobar"),ve=r("player-vod-infobar"),ce=r("player-channels"),pe=r("player-video"),fe=r("player-status"),Se=r("player-osd-icon"),ue=se?se.querySelector(".player-frame"):null,he=r("vod-infobar-poster"),me=r("vod-infobar-title"),ge=r("vod-time-current"),ye=r("vod-time-total"),be=r("vod-seek-progress"),Ce=r("vod-seek-buffered"),we=r("vod-seek-thumb"),hi=r("player-playsetting-view"),gi=r("psv-sec-selection"),yi=r("psv-episodes-row"),Li=r("psv-btn-episodes"),bi=r("psv-btn-config"),Ci=r("psv-btn-p1"),wi=r("psv-btn-p2"),Si=r("psv-sec-audio"),r("psv-sec-quality"),r("psv-quality-row"),r("psv-sec-aspect"),r("psv-sec-player"),xi=r("psv-btn-feedback"),_i=r("psv-aspect-row"),ki=r("player-episodes"),Ii=r("pe-title"),Ti=r("pe-sub"),Ei=r("pe-seasons"),Mi=r("pe-seasons-col"),qi=r("pe-episodes"),Oi=r("pe-season-label"),Li&&(Li._activate=function(){Ma()}),xi&&(xi._activate=function(){wa()}),bi&&(bi._activate=function(){Ba()}),Ci&&(Ci._activate=function(){fa(da(),!0),Ra(),wa(),$a()}),wi&&(wi._activate=function(){fa(da(),!1),Ra(),wa(),$a()}),_i)for(var e=_i.querySelectorAll(".psv-btn"),t=0;t<e.length;t++)(function(e){e._activate=function(){Fa(e.getAttribute("data-aspect"))}})(e[t]);
var psvStyleRow=r("psv-sub-style-row");if(psvStyleRow)for(var sBtns=psvStyleRow.querySelectorAll(".psv-btn"),sb=0;sb<sBtns.length;sb++)(function(btn){btn._activate=function(){Zi=btn.getAttribute("data-style")||"white";try{localStorage.setItem('xuper_sub_style',Zi);}catch(e){}if(ke.playback)ke.playback.style=(Zi==="white"?0:(Zi==="yellow"?1:2));la();updatePsvSubStyle();Va();showPlayerToast("Formato: "+(btn.textContent||"").replace("✔","").trim());};})(sBtns[sb]);
var psvSizeRow=r("psv-sub-size-row");if(psvSizeRow)for(var zBtns=psvSizeRow.querySelectorAll(".psv-btn"),zb=0;zb<zBtns.length;zb++)(function(btn){btn._activate=function(){Yi=btn.getAttribute("data-size")||"normal";try{localStorage.setItem('xuper_sub_size',Yi);}catch(e){}if(ke.playback)ke.playback.size=(Yi==="normal"?0:(Yi==="big"?1:2));la();updatePsvSubSize();Va();showPlayerToast("Tamaño: "+(btn.textContent||"").replace("✔","").trim());};})(zBtns[zb]);if(mi=r("dialog-playsettings"),Ai=r("dps-audio-options"),Di=r("dps-sub-switch"),Pi=r("dps-row-lang"),Ni=r("dps-row-size"),Ri=r("dps-row-style"),Ui=r("dps-lang-options"),Fi=r("dps-size-options"),Bi=r("dps-style-options"),Hi=r("dps-btn-exit"),zi=r("player-subtitles"),Di&&(Di._activate=function(){toggleSubtitles();}),Fi)for(var i=Fi.querySelectorAll(".dps-btn"),a=0;a<i.length;a++)(function(e){e._activate=function(){Yi=e.getAttribute("data-size")||"normal";try{localStorage.setItem("xuper_sub_size",Yi);}catch(err){}if(ke.playback)ke.playback.size=(Yi==="normal"?0:(Yi==="big"?1:2));la();Va();updatePsvSubSize();}})(i[a]);if(Bi)for(var l=Bi.querySelectorAll(".dps-btn"),s=0;s<l.length;s++)(function(e){e._activate=function(){Zi=e.getAttribute("data-style")||"white";try{localStorage.setItem("xuper_sub_style",Zi);}catch(err){}if(ke.playback)ke.playback.style=(Zi==="white"?0:(Zi==="yellow"?1:2));la();Va();updatePsvSubStyle();}})(l[s]);Hi&&(Hi._activate=function(){Ha()}),la(),Fa(ea),o(de),o(ce),se.classList.add("focusable"),se._onMove=function(e){if("vod"===ke.playerMode)return"left"===e?(si(-10),!0):"right"===e?(si(10),!0):"down"===e?(Sa(),!0):"up"===e&&(ke.infobar?ui():pi(),!0);if(ke.activeLiveEvent){if("down"===e||"left"===e||"right"===e){pi();var actP=de&&(de.querySelector("#player-event-opts .ev-opt-pill.is-active")||de.querySelector("#player-event-opts .ev-opt-pill"));if(actP)Fe(actP);return!0;}if("up"===e){ke.infobar?ui():pi();return!0;}return!0;}return"left"===e||"right"===e?(wn(!1),!0):"up"===e?(St(ke.channel-1),!0):"down"===e&&(St(ke.channel+1),!0)},se._activate=function(){if("vod"===ke.playerMode){di();return;}if(ke.activeLiveEvent){pi();var actP=de&&(de.querySelector("#player-event-opts .ev-opt-pill.is-active")||de.querySelector("#player-event-opts .ev-opt-pill"));if(actP)Fe(actP);return;}wn(!1)};var piLogo=n("div","pi-logo"),piIndex=n("div","pi-index"),piName=n("div","pi-name"),piStar=n("button","pi-star focusable","☆");piStar.style.display="block";piStar.setAttribute("tabindex","0"),piStar._activate=function(){var curCh=z[ke.channel];if(curCh){var added=toggleChannelFavorite(curCh),isFav=isChannelFavorite(curCh);if(isFav){piStar.style.display="none";showPlayerToast("⭐ Agregado a favoritos");Fe(se);}else{piStar.style.display="block";piStar.textContent="☆";showPlayerToast("Eliminado de favoritos");}(rt&&(rt.id==="favorites"||rt.isFavorite))&&loadFavoritesCategory(function(){Ja();}),ci()}},piStar._onMove=function(dir){if("left"===dir||"right"===dir)return Fe(se),ci(),!0;if("up"===dir)return ke.channel>0?St(ke.channel-1,!1):z.length&&St(z.length-1,!1),pi(),!0;if("down"===dir)return ke.channel<z.length-1?St(ke.channel+1,!1):z.length&&St(0,!1),pi(),!0;return!1;},de.appendChild(piLogo),de.appendChild(piIndex),de.appendChild(piName),de.appendChild(piStar);var panel=n("div","pc-panel");
var y=n("div","pc-header");
var titleWrap=n("div","pc-title");
titleWrap.textContent="Canales de TV";
y.appendChild(titleWrap);
var metaEl=n("div","pc-meta");
metaEl.id="pc-meta";
y.appendChild(metaEl);
panel.appendChild(y);
var catsWrap=n("div","pc-categories-wrap");var C=n("div","pc-categories scrollable");C.id="pc-categories",catsWrap.appendChild(C);
var isBox=n("div","pc-inline-search-box");isBox.id="pc-inline-search-box";
var isBack=n("button","pc-is-back focusable","← Volver a Categorías");isBack.id="pc-is-back";isBox.appendChild(isBack);
var isInput=n("div","pc-is-input");isInput.innerHTML='<span class="pc-is-input-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg></span><span class="pc-is-query-text" id="pc-is-query-text">Buscar canal...</span>';isBox.appendChild(isInput);
var isAct=n("div","pc-is-actions");isAct.id="pc-is-actions";isBox.appendChild(isAct);
var isKb=n("div","pc-is-keyboard");isKb.id="pc-is-keyboard";isBox.appendChild(isKb);
catsWrap.appendChild(isBox),panel.appendChild(catsWrap);
var listWrap=n("div","pc-list-wrap");var w=n("div","pc-list scrollable");listWrap.appendChild(w);
var isRes=n("div","pc-inline-search-results scrollable");isRes.id="pc-is-results";listWrap.appendChild(isRes),panel.appendChild(listWrap);
var S=n("div","pc-menu");
S.innerHTML='<span class="pc-hint"><kbd class="pc-key">OK</kbd><span class="pc-hint-lbl">Reproducir</span></span><span class="pc-hint"><kbd class="pc-key">&#9664;</kbd><span class="pc-hint-lbl">Categor\u00edas</span></span><span class="pc-hint"><kbd class="pc-key">&#9650;&#9660;</kbd><span class="pc-hint-lbl">Canales</span></span><span class="pc-hint"><kbd class="pc-key">&#9654;</kbd><span class="pc-hint-lbl">Salir</span></span>';
panel.appendChild(S);
ce.appendChild(panel);
Qa(),Ja();}var __chLogoPauseTimer=null;
function stripCatEmoji(name){return String(name||"").replace(/^[\u2B50\u2605\uD83D\uDD0D\s]+/,"").trim();}
function updatePcMeta(catName,countNum,isLoading){
  if(!ce)return;
  var m=ce.querySelector("#pc-meta");
  if(!m)return;
  var cleanCat=stripCatEmoji(catName||(rt&&rt.name)||"Todos")||"Todos";
  var countTxt=isLoading?"Cargando":(countNum===1?"1 canal":(countNum+" canales"));
  m.innerHTML='<span class="pc-meta-cat"></span><span class="pc-meta-count"></span>';
  m.firstChild.textContent=cleanCat;
  m.lastChild.textContent=countTxt;
}
function updateVisibleChannelLogos(targetEl,immediate){
  if(__chLogoPauseTimer){clearTimeout(__chLogoPauseTimer);__chLogoPauseTimer=null;}
  var elapsed=Date.now()-__lastNavInputTs;
  if(!immediate&&elapsed<150){
    __chLogoPauseTimer=setTimeout(function(){
      __chLogoPauseTimer=null;
      updateVisibleChannelLogos(targetEl,!1);
    },155-elapsed);
    return;
  }
  if(!ce)return;
  var p=ce.querySelector(".pc-list");
  if(!p||!De||!De.length)return;
  var curPos=-1;
  var curCh=(targetEl&&void 0!==targetEl._channel)?targetEl._channel:((ke.focus&&void 0!==ke.focus._channel)?ke.focus._channel:-1);
  if(curCh>=0){
    for(var di=0;di<De.length;di++){
      if(De[di]===targetEl||De[di]._channel===curCh){curPos=di;break;}
    }
  }
  var startIdx=0,endIdx=De.length-1;
  if(curPos>=0){
    startIdx=Math.max(0,curPos-14);
    endIdx=Math.min(De.length-1,curPos+18);
  }else if(De.length>36){
    var rowH=88;
    var top=p.scrollTop||0;
    startIdx=Math.max(0,Math.floor(top/rowH)-6);
    endIdx=Math.min(De.length-1,Math.ceil((top+(p.clientHeight||750))/rowH)+14);
  }
  for(var i=startIdx;i<=endIdx;i++){
    var row=De[i];
    if(row&&row._logoImg&&row._logoImg._src&&!row._logoImg._loaded){
      loadChannelLogoWithFallback(row._logoImg,function(im){if(im.parentNode)im.parentNode.classList.add("is-empty");});
    }
  }
}
function scrollChannelIntoView(el){if(!el)return;var p=el.parentNode;if(!p)return;var pad=2,top=el.offsetTop,h=el.offsetHeight;if(top<p.scrollTop+pad){p.scrollTop=Math.max(0,top-pad);}else if(top+h>p.scrollTop+p.clientHeight-pad){p.scrollTop=top+h+pad-p.clientHeight;}updateVisibleChannelLogos(el);}function showCategoryLoading(catName){if(!ce)return;var pcList=ce.querySelector(".pc-list");if(!pcList)return;o(pcList);De=[];var cleanCat=stripCatEmoji(catName);updatePcMeta(cleanCat||"Canales",0,!0);var wrap=n("div","pc-loading-channels"),sp=n("div","pc-loading-spinner"),tx=n("div","pc-loading-text","Cargando "+(cleanCat||"canales")+"…");wrap.appendChild(sp),wrap.appendChild(tx),pcList.appendChild(wrap);}var PC_COUNTRY_ISO_MAP={
  colombia:"CO",venezuela:"VE",mexico:"MX",espana:"ES",ecuador:"EC",
  chile:"CL",peru:"PE",bolivia:"BO",argentina:"AR",guatemala:"GT",
  "estados unidos":"US",usa:"US",brasil:"BR",uruguay:"UY",paraguay:"PY",
  panama:"PA","costa rica":"CR","republica dominicana":"DO",honduras:"HN",
  "el salvador":"SV",nicaragua:"NI",cuba:"CU","puerto rico":"PR",canada:"CA",
  francia:"FR",italia:"IT",alemania:"DE","reino unido":"UK"
};
function normCatKey(s){
  return String(s||"").toLowerCase().replace(/[áàä]/g,"a").replace(/[éèë]/g,"e").replace(/[íìï]/g,"i").replace(/[óòö]/g,"o").replace(/[úùü]/g,"u").replace(/ñ/g,"n").trim();
}
function getCatCountryIso(cat,cleanLabel){
  if(!cat)return "";
  var k=normCatKey(cat.countryFolder||cleanLabel);
  if(PC_COUNTRY_ISO_MAP[k])return PC_COUNTRY_ISO_MAP[k];
  if(cat.countryFolder||cat.m3uUrl||cat.m3uUrls){
    var letters=k.replace(/[^a-z]/g,"").toUpperCase();
    return letters.slice(0,2)||"TV";
  }
  return "";
}
function buildCatVisualMarkup(cat,cleanLabel,isTodos,isoCode){
  if(cat.isSearch){
    return '<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></span><span class="pc-cat-label"></span>';
  }
  if(cat.isFavorite){
    return '<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 14.9 8.4 21.4 9.3 16.7 13.9 17.8 20.4 12 17.3 6.2 20.4 7.3 13.9 2.6 9.3 9.1 8.4 12 2.5"/></svg></span><span class="pc-cat-label"></span>';
  }
  if(isTodos){
    return '<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg></span><span class="pc-cat-label"></span>';
  }
  if(isoCode){
    return '<span class="pc-cat-iso">'+isoCode+'</span><span class="pc-cat-label"></span>';
  }
  var k=normCatKey(cleanLabel);
  var icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="13.5" rx="2.2"/><path d="M8.5 2.5L12 6l3.5-3.5"/></svg></span>';
  if(cat.isEpicEvents||/en vivo/.test(k)){
    icHtml='<span class="pc-cat-ic is-broadcast"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M19.1 4.9c3.9 3.9 3.9 10.3 0 14.2M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg></span>';
  }else if(cat.isEspn||/^espn/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l3.5-10h9L13 17H4z"/><path d="M6.5 12h7"/></svg></span>';
  }else if(/deporte|sport/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 1 0 18M3 12h18"/></svg></span>';
  }else if(/cine|serie|pelic|movie/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.2"/><path d="M7.5 4.5v15M16.5 4.5v15M2.5 12h19"/></svg></span>';
  }else if(/gratis|free/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none"/></svg></span>';
  }else if(/popular|destac/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2.5L4.5 14h6.5l-1 7.5 9.5-11.5H13l0-7.5z"/></svg></span>';
  }else if(/infantil|kids/.test(k)){
    icHtml='<span class="pc-cat-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14s1.4 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/></svg></span>';
  }
  return icHtml+'<span class="pc-cat-label"></span>';
}
function Qa(){
  if(ce){
    var e=ce.querySelector(".pc-categories");
    if(e){
      var wasInCats=!!s(ke.focus,".pc-categories"),oldCatId=(ke.focus&&ke.focus._cat)?ke.focus._cat.id:(rt?rt.id:null);
      o(e);
      var rawCats = (nt && nt.length) ? nt.slice() : [
        {id:76182,name:"Todos"},{id:"epic_events",name:"Deportes En Vivo",isEpicEvents:!0},{id:"espn",name:"ESPN",isEspn:!0},{id:76206,name:"Deportes"},
        {id:76188,name:"Colombia",countryFolder:"Colombia",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/co.m3u"},{id:76191,name:"España",countryFolder:"España",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/es.m3u"},{id:76197,name:"México",countryFolder:"México",m3uUrl:"https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/mx.m3u"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"}
      ];
      var genreCats = [], countryCats = [], todosItem = null;
      for(var nc=0; nc<rawCats.length; nc++){
        var cItem = rawCats[nc];
        if(!cItem) continue;
        if(cItem.id === "search" || cItem.isSearch || cItem.id === "favorites" || cItem.isFavorite) continue;
        if(!todosItem && (cItem.id === 76182 || /^todos$/i.test(stripCatEmoji(cItem.name)))){
          todosItem = cItem;
          continue;
        }
        var lbl = stripCatEmoji(cItem.name);
        if(getCatCountryIso(cItem, lbl)){
          countryCats.push(cItem);
        } else {
          genreCats.push(cItem);
        }
      }
      if(!todosItem) todosItem = {id:76182, name:"Todos"};
      var searchItem = {id: "search", name: "Buscar", isSearch: true};
      var favItem = {id: "favorites", name: "Favoritos", isFavorite: true};
      var t = [searchItem, todosItem, favItem].concat(genreCats).concat(countryCats);
      nt = t;
      if(!rt) rt = todosItem;

      var genreStartIdx = 3;
      var countryStartIdx = 3 + genreCats.length;

      for(var i=[], a=0; a<t.length; a++){
        if(a === genreStartIdx && genreCats.length){
          e.appendChild(n("div","pc-cat-group-hdr","Programación"));
        }
        if(a === countryStartIdx && countryCats.length){
          e.appendChild(n("div","pc-cat-group-hdr","Regiones"));
        }
        var rCat = t[a];
        var isTodos = (rCat.id === 76182 || /^todos$/i.test(stripCatEmoji(rCat.name)));
        var cleanLabel = rCat.isSearch ? "Buscar" : (rCat.isFavorite ? "Favoritos" : stripCatEmoji(rCat.name));
        var isoCode = (!rCat.isSearch && !rCat.isFavorite && !isTodos) ? getCatCountryIso(rCat, cleanLabel) : "";
        var isLiveCat = !!(rCat.isEpicEvents || /en vivo/i.test(cleanLabel));
        var pillCls = "pc-cat-pill focusable" +
          (rCat.isSearch ? " is-search" : rCat.isFavorite ? " is-favorite" : isTodos ? " is-all" : "") +
          (isoCode ? " is-country" : "") +
          (isLiveCat ? " is-live-cat" : "");
        var l = n("button", pillCls);
        l.innerHTML = buildCatVisualMarkup(rCat, cleanLabel, isTodos, isoCode);
        var lblEl = l.querySelector(".pc-cat-label");
        if(lblEl) lblEl.textContent = cleanLabel;
        l._cat = rCat;
        l._idx = a;
        if(rt ? rt.id === rCat.id : (rCat.id === 76182 || a === 1)) l.classList.add("is-selected");

        if(rCat.isSearch){
          l._activate = function(){
            openLiveChannelSearch("internal");
          };
        } else if(rCat.isFavorite){
          l._activate = (function(cat, pill){
            return function(){
              for(var p=0; p<i.length; p++) i[p].classList.remove("is-selected");
              pill.classList.add("is-selected");
              rt = cat;
              loadFavoritesCategory(function(){
                Ja();
                if(De.length){
                  Fe(De[0]);
                  scrollChannelIntoView(De[0]);
                }
              });
            };
          })(rCat, l);
        } else {
          l._activate = (function(cat, pill){
            return function(){
              if(rt && rt.id === cat.id && !window.__categoryLoading && De && De.length){
                var cur = De.filter(function(x){ return x._channel === ke.channel; })[0] || De[0];
                if(cur){ Fe(cur); scrollChannelIntoView(cur); }
                return;
              }
              if(window.__categoryLoading && rt && rt.id === cat.id) return;
              for(var p=0; p<i.length; p++) i[p].classList.remove("is-selected");
              pill.classList.add("is-selected");
              showCategoryLoading(cat.name);
              window.__categoryLoading = !0;
              var targetId = cat.id;
              var onLoaded = function(){
                window.__categoryLoading = !1;
                if(rt && rt.id === targetId){
                  Ja();
                  setTimeout(function(){
                    if(De && De.length){
                      var cur = De.filter(function(x){ return x._channel === ke.channel; })[0] || De[0];
                      Fe(cur);
                      scrollChannelIntoView(cur);
                    }
                  }, 50);
                }
              };
              gt(cat, onLoaded);
            };
          })(rCat, l);
        }

        l._onMove = (function(catIdx, cat, pill){
          return function(dir){
            if("up" === dir){
              if(catIdx > 0 && i[catIdx-1]){
                Fe(i[catIdx-1]);
                Ga(e, i[catIdx-1]);
                return !0;
              }
              return !0;
            }
            if("down" === dir){
              if(catIdx < i.length-1 && i[catIdx+1]){
                Fe(i[catIdx+1]);
                Ga(e, i[catIdx+1]);
                return !0;
              }
              return !0;
            }
            if("left" === dir){
              Sn();
              return !0;
            }
            if("right" === dir){
              if(cat.isSearch){
                if(De && De.length){
                  Fe(De[0]);
                  scrollChannelIntoView(De[0]);
                  return !0;
                }
                return !0;
              }
              if(window.__categoryLoading) return !0;
              if(rt && rt.id === cat.id && De && De.length){
                var cur = De.filter(function(x){ return x._channel === ke.channel; })[0] || De[0];
                if(cur){ Fe(cur); scrollChannelIntoView(cur); return !0; }
              } else {
                pill._activate && pill._activate();
                return !0;
              }
              return !0;
            }
            return !1;
          };
        })(a, rCat, l);

        e.appendChild(l);
        i.push(l);
      }
      if(wasInCats && i.length){
        var match = i.filter(function(x){ return x._cat && x._cat.id === (rt ? rt.id : oldCatId); })[0] ||
                    i.filter(function(x){ return x.classList.contains("is-selected"); })[0] || i[0];
        if(match){ Fe(match); Ga(e, match); }
      }
    }
  }
}
function Ga(e,t){if(e&&t){if(e.classList&&e.classList.contains("pc-categories")){var vt=t.offsetTop,vh=t.offsetHeight,vs=e.scrollTop,vc=e.clientHeight;vt-2<vs?e.scrollTop=Math.max(0,vt-2):vt+vh+2>vs+vc&&(e.scrollTop=vt+vh+2-vc);return;}var i=t.offsetLeft,a=t.offsetWidth,n=e.scrollLeft,r=e.clientWidth;i<n?e.scrollLeft=i-20:i+a>n+r&&(e.scrollLeft=i+a-r+20)}}function Ja(cursorCh){
  if(ce){
    var e=ce.querySelector(".pc-list");
    if(!e)return;
    var wasInList=("number"===typeof cursorCh)||!!s(ke.focus,".pc-list"),oldCh=("number"===typeof cursorCh)?cursorCh:((ke.focus&&void 0!==ke.focus._channel)?ke.focus._channel:ke.channel);
    o(e);
    De=[];
    if(window.__jaBatchTimer){clearTimeout(window.__jaBatchTimer);window.__jaBatchTimer=null;}
    if(window.__jaScrollTimer){clearTimeout(window.__jaScrollTimer);window.__jaScrollTimer=null;}
    updatePcMeta(rt?rt.name:"Todos",z.length,!1);
    if(!z.length){
      var emptyMsgText=(rt&&(rt.id==="favorites"||rt.isFavorite))?"No hay canales en Favoritos. Mantén presionado [OK] sobre un canal o usa el botón Amarillo para guardarlo.":"No hay canales disponibles en esta categoría.";
      var a=n("div","pc-empty-channels",emptyMsgText);
      return void e.appendChild(a);
    }
    var count=z.length;
    var targetCh=(wasInList&&oldCh>=0&&oldCh<count)?oldCh:(ke.channel>=0&&ke.channel<count?ke.channel:0);
    /* Ventana fija de max 32 filas en DOM para mantener 60fps constantes sin acumular cientos de nodos */
    var winSize=32;
    var winStart=0,winEnd=count;
    if(count>winSize){
      winStart=Math.max(0,targetCh-12);
      winEnd=Math.min(count,winStart+winSize);
      if(winEnd-winStart<winSize)winStart=Math.max(0,winEnd-winSize);
    }

    function findRowByCh(idx){
      for(var fi=0;fi<De.length;fi++){if(De[fi]._channel===idx)return De[fi];}
      return null;
    }

    function renderRow(chIdx){
      var curCh=z[chIdx];
      var l=n("div","pc-row focusable");
      l._channel=chIdx;
      var sDiv=n("div","ic");
      if(curCh.logo){
        var img=n("img","ic-logo");
        img.alt="";
        if(0===String(curCh.logo).indexOf("media/")){
          img.src=curCh.logo;
          img._loaded=!0;
        }else{
          img._src=curCh.logo;
        }
        sDiv.appendChild(img);
        l._logoImg=img;
      }else{
        sDiv.classList.add("is-empty");
      }
      var c=n("div","num",d(curCh.index||chIdx+1)),p=n("div","nm",curCh.name);
      var liveTag=n("div","pc-live-badge");
      liveTag.innerHTML='<span class="pc-live-dot"></span><span>EN VIVO</span>';
      l.appendChild(sDiv),l.appendChild(c),l.appendChild(p),l.appendChild(liveTag);
      if(chIdx===ke.channel)l.classList.add("is-current");
      l._activate=function(){St(chIdx,!0),Sn(),Fe(se)};
      l._onMove=function(dir){
        if("right"===dir)return Sn(),!0;
        if("left"===dir){
          var catsEl=ce.querySelector(".pc-categories");
          var pill=(catsEl&&(catsEl.querySelector(".pc-cat-pill.is-selected")||catsEl.querySelector(".pc-cat-pill")))||ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");
          if(pill){Fe(pill);Ga(catsEl,pill);}
          return!0;
        }
        if("up"===dir){
          if(chIdx>0){
            var prevRow=findRowByCh(chIdx-1);
            if(prevRow&&(chIdx-1>winStart||winStart===0)){Fe(prevRow);scrollChannelIntoView(prevRow);return!0;}
            Ja(chIdx-1);
            return!0;
          }
          var catsEl=ce.querySelector(".pc-categories");
          var pill=(catsEl&&(catsEl.querySelector(".pc-cat-pill.is-selected")||catsEl.querySelector(".pc-cat-pill")))||ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");
          if(pill){Fe(pill);Ga(catsEl,pill);}
          return!0;
        }
        if("down"===dir){
          if(chIdx<count-1){
            var nextRow=findRowByCh(chIdx+1);
            if(nextRow&&(chIdx+1<winEnd-1||winEnd>=count)){Fe(nextRow);scrollChannelIntoView(nextRow);return!0;}
            Ja(chIdx+1);
            return!0;
          }
          return!0;
        }
        return!1;
      };
      return l;
    }

    var frag=document.createDocumentFragment();
    for(var i=winStart;i<winEnd;i++){
      var row=renderRow(i);
      frag.appendChild(row);
      De.push(row);
    }
    e.appendChild(frag);
    e.onscroll=function(){
      if(window.__jaScrollTimer)clearTimeout(window.__jaScrollTimer);
      window.__jaScrollTimer=setTimeout(function(){
        window.__jaScrollTimer=null;
        updateVisibleChannelLogos();
      },120);
    };

    var targetRow=findRowByCh(targetCh)||findRowByCh(ke.channel)||De[0];
    if(wasInList&&De.length){
      if(targetRow){Fe(targetRow);scrollChannelIntoView(targetRow);updateVisibleChannelLogos(targetRow,!0);}
    }else{
      if(targetRow){scrollChannelIntoView(targetRow);updateVisibleChannelLogos(targetRow,!0);}
    }
  }
}
var Ka="",Ya="",Za=0,en="",tn=0,an=0,nn=null,rn=!1,on=null;function ln(){rn=!1,on&&(clearTimeout(on),on=null)}function sn(){if(nn=null,pe&&an){if(en){if(rn)return void(an=0);rn=!0;var e=tn+(pe.currentTime||0),t=Math.max(0,e+an);an=0;var i=ke.playerItem&&ke.playerItem.duration||pe.duration||0;i>0&&t>i-2&&(t=Math.max(0,i-2)),tn=Math.floor(t);var a=en+"?start="+tn;return on=setTimeout(ln,12e3),void pn(a)}var n=(pe.currentTime||0)+an;an=0;var r=pe.duration||0;n<0&&(n=0),r>0&&n>r-1&&(n=r-1);try{pe.currentTime=n}catch(e){}}else an=0}/* duplicate si removed */function dn(){if(gn){clearTimeout(gn);gn=null;}mn=(mn||0)+1;window.__liveConnecting=!1;window.__xeLiveTuneSeq=(window.__xeLiveTuneSeq||0)+1;window.__xeActiveLiveCh=null;window.__liveHasPlayed=!1;window.__xuperSubtitles=[];Qi=null;ta=[];window.__lastLoadedSubUrl=null;try{oa(null);}catch(e){}try{if(pe&&pe._captions&&typeof pe._captions.destroy==="function"){pe._captions.destroy();pe._captions=null;}}catch(e){}if(window.__xeScrubTimer){clearTimeout(window.__xeScrubTimer);window.__xeScrubTimer=null;}window.__xeScrubActive=!1;window.__xeScrubCount=0;window.__xeScrubDir=0;stopPlayerTicker();if(nextEpAutoTimer){clearTimeout(nextEpAutoTimer);nextEpAutoTimer=null;}episodeCompletionFired=!1;if("vod"===ke.playerMode&&"player"===ke.screen){var stopCur=getCurrentVodPlaybackTime(),stopDur=getCurrentVodDuration();if(stopCur>=1)saveXuperHistory(stopCur,stopDur||7200,true);}try{if(pe&&pe._stallCheckTimer){clearTimeout(pe._stallCheckTimer);pe._stallCheckTimer=null;}}catch(e){}try{if(pe&&pe._hlsInstance){pe._hlsInstance.destroy();pe._hlsInstance=null;}}catch(e){}try{if(window.XuperMediaUtils&&typeof window.XuperMediaUtils.stopDirectFmp4Live==="function")window.XuperMediaUtils.stopDirectFmp4Live();}catch(e){}try{if(window.CactusVODBrowser&&typeof window.CactusVODBrowser.stop==="function")window.CactusVODBrowser.stop();}catch(e){}try{if(window.CactusLiveTV&&typeof window.CactusLiveTV.stop==="function")window.CactusLiveTV.stop();}catch(e){}try{if(window.CactusAVPlay&&typeof window.CactusAVPlay.stop==="function")window.CactusAVPlay.stop();}catch(e){}ke.streamError="",cn(""),hideLiveChannelLoader(),li("none"),ri(),nn&&(clearTimeout(nn),nn=null,an=0),ln(),en="",tn=0,Za++;var e=Ka;if(!e&&Ya&&-1!==Ya.indexOf("127.0.0.1")){var t=/^(http:\/\/127\.0\.0\.1:\d+)/.exec(Ya);t&&(e=t[1])}if(e)try{var i=new XMLHttpRequest;i.open("GET",e+"/media/abort",!0),i.send()}catch(e){}try{D("abortMedia",{},function(){})}catch(e){}if(Ya="",Ka="",pe){pe.onerror=null;try{pe.pause()}catch(e){}try{pe.currentTime=0}catch(e){}pe.removeAttribute("src");for(;pe.firstChild;)pe.removeChild(pe.firstChild);try{pe.load();}catch(e){}pe.classList.remove("is-active"),ue&&(ue.style.display="block")}}var liveWatchdogTimer=null;
function showLiveChannelLoader(chName){
  var ldr=r("player-live-loader");
  if(ldr){
    var chEl=r("live-loader-channel");
    if(chEl) chEl.textContent = chName ? "Cargando " + chName + "…" : "Cargando señal…";
    ldr.classList.add("is-visible");
  }
}
function hideLiveChannelLoader(){
  var ldr=r("player-live-loader");
  if(ldr) ldr.classList.remove("is-visible");
}
function clearLiveWatchdog(){
  if(liveWatchdogTimer){clearTimeout(liveWatchdogTimer);liveWatchdogTimer=null;}
}
function startLiveWatchdog(reqId){
  clearLiveWatchdog();
  liveWatchdogTimer=setTimeout(function(){
    liveWatchdogTimer=null;
    var isPreviewActive=("home"===ke.screen&&0===ke.tab&&document.body&&document.body.classList.contains("xe-live-preview-active"));
    if(("player"===ke.screen||isPreviewActive)&&"live"===ke.playerMode&&mn===reqId){
      var isHtmlPlaying=pe&&!pe.paused&&pe.currentTime>0;
      var isLivePlaying=(window.CactusLiveTV&&window.CactusLiveTV.active&&window.CactusLiveTV.active())||(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());
      if(!isHtmlPlaying&&!isLivePlaying&&!window.__liveHasPlayed){
        hideLiveChannelLoader();
        ke.streamError="Tiempo de espera de señal agotado";
        cn(ke.streamError,!0);
      }
    }
  },25000);
}
window.__onStreamPlaying=function(){
  var firstPlay=!window.__liveHasPlayed;
  window.__liveConnecting=!1;
  window.__liveHasPlayed=!0;
  clearLiveWatchdog();
  hideLiveChannelLoader();
  ke.streamError="";
  cn("");
  if(firstPlay&&"vod"===ke.playerMode&&ke.playerItem){try{Ca(ke.playerItem);}catch(e){}try{za();}catch(e){}try{updatePsvAudio();}catch(e){}try{updatePsvSubtitles();}catch(e){}try{Va();}catch(e){}}
};
window.__onStreamError=function(err){
  var errStr=String(err&&err.message||err||"");
  if(/cancelad/i.test(errStr))return;
  hideLiveChannelLoader();
  var isPreviewActive=("home"===ke.screen&&0===ke.tab&&document.body&&document.body.classList.contains("xe-live-preview-active"));
  if("player"===ke.screen||isPreviewActive||("detail"===ke.screen&&"vod"===ke.playerMode)){
    if("live"===ke.playerMode){
      clearLiveWatchdog();
      ke.streamError=errStr||"Canal no disponible por el momento";
      cn(ke.streamError,!0);
    } else if("vod"===ke.playerMode){
      ke.streamError=errStr||"No se pudo reproducir el video";
      cn(ke.streamError,!0);
    }
  }
};
function cn(e,isError){if(e&&/cancelad/i.test(String(e))){ke.streamError="";return;}if(e&&isError&&window.XuperRelay&&typeof window.XuperRelay.reportError==="function"){window.XuperRelay.reportError("stream_error",String(e));}if(e&&!isError&&"live"===ke.playerMode){var ldrEl=r("player-live-loader");if(ldrEl&&ldrEl.classList.contains("is-visible"))return;}fe||(fe=r("player-status")),fe&&(e?(fe.textContent=e,fe.classList.add("is-active"),fe.classList.toggle("is-error",!!isError)):(fe.textContent="",fe.classList.remove("is-active","is-error")))}function pn(e){window.pn=pn;if(pe&&e){e=String(e).replace(/^(https:\/\/[^\/]+):443(\/|$)/i,"$1$2");Ya=e;if(e.indexOf("__cactus_")===0||e.indexOf(".invalid")!==-1){cn("");pe.classList.add("is-active");if(ue)ue.style.display="none";return;}var savedLiveCh="live"===ke.playerMode?window.__xeActiveLiveCh:null;dn();if(savedLiveCh)window.__xeActiveLiveCh=savedLiveCh;var t=/^(http:\/\/127\.0\.0\.1:\d+)/.exec(e);if(t&&(Ka=t[1]),-1!==e.indexOf(":8787/s/")){en=e.split("?")[0];var i=/[?&]start=(\d+)/.exec(e);tn=i?parseInt(i[1],10):0}else en="",tn=0;cn("Conectando con el vídeo…"),ke.streamError="";try{pe.preload="auto"}catch(e){}pe.onerror=function(){var c=pe.error?pe.error.code:0;if(c===4&&(window.__liveConnecting||pe._hlsInstance||"live"===ke.playerMode)){console.warn("[Player video error suppressed code 4 during connect]");return;}ln();clearLiveWatchdog();ke.streamError="Error de video canal (código "+c+")",pe.classList.remove("is-active"),ue&&(ue.style.display="block"),cn(ke.streamError,!0)},pe.onloadeddata=d,pe.oncanplay=function(){ln(),d()},pe.onloadedmetadata=function(){if(d(),"vod"===ke.playerMode){try{Ca(ke.playerItem);}catch(e){}try{getAvailableAudioTracks();if(Vi)updatePsvAudio();if(ji)za();if(!Xi&&pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length>1){var hLat=-1,hEsp=-1,hGen=-1;for(var h=0;h<pe._hls.audioTracks.length;h++){var hl=String(pe._hls.audioTracks[h].lang||pe._hls.audioTracks[h].name||"").toLowerCase();if(/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(hl)){if(hLat<0)hLat=h;}else if(/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(hl)){if(hEsp<0)hEsp=h;}else if(/^(es|spa)/i.test(hl)){if(hGen<0)hGen=h;}}var hChosen=(hLat>=0?hLat:(hEsp>=0?hEsp:hGen));if(hChosen>=0){pe._hls.audioTrack=hChosen;$i=hChosen;}}}catch(err){}var e=en?tn:pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0)}},pe.ondurationchange=function(){if("vod"===ke.playerMode){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0)}},pe.onplaying=function(){window.__onStreamPlaying&&window.__onStreamPlaying();d();},pe.ontimeupdate=function(){if(pe.currentTime>0){window.__onStreamPlaying&&window.__onStreamPlaying();d();if(pe.currentTime!==pe._lastLiveAdvancePos){pe._lastLiveAdvancePos=pe.currentTime;pe._liveStallTimes=[];if(pe._stallCheckTimer){clearTimeout(pe._stallCheckTimer);pe._stallCheckTimer=null;}}}if("vod"===ke.playerMode){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0),sa(e)}},pe.onpause=function(){ri(),"vod"===ke.playerMode&&li("pause")},pe.onplay=function(){"vod"===ke.playerMode&&(li("none"),ri(),ni=setInterval(function(){if("player"===ke.screen&&"vod"===ke.playerMode&&pe&&!pe.paused){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0),sa(e)}},500))},pe._liveStallTimes=[],pe._lastLiveStallTs=0,pe._xeBackupSwitchLock=false,pe._xeBackupSwitchSeq=(pe._xeBackupSwitchSeq||0)+1;var tryMasterPortalFallback=function(){var meta=window.__xuperCurrentStreamMeta;if(!meta||meta.isLiveEvent||!meta.masterFallbackCode||meta._masterTried)return false;meta._masterTried=true;if(pe._hlsInstance){try{pe._hlsInstance.destroy();}catch(_){}pe._hlsInstance=null;}var tTicket=mn;D("resolveLive",{channelCode:meta.masterFallbackCode,name:(window.__xeActiveLiveCh&&window.__xeActiveLiveCh.name)||"Canal en vivo",_xeMasterFallbackTried:true},function(fbErr,fbRes){if(tTicket!==mn)return;var fbUrl=fbRes&&(fbRes.proxyPath||fbRes.url);if(fbErr||!fbRes||fbRes.returnValue===false||!fbUrl){hideLiveChannelLoader();clearLiveWatchdog();ke.streamError="Señal deportiva temporalmente no disponible";cn(ke.streamError,true);return;}cn("");pn(fbUrl);});return true;};var switchToNextLiveBackup=function(){var bUrls=window.__xuperCurrentBackupUrls;if(!bUrls||bUrls.length<=1||(pe._hlsBackupIdx||0)+1>=bUrls.length){return tryMasterPortalFallback();}if(pe._xeBackupSwitchLock)return true;pe._xeBackupSwitchLock=true;pe._liveStallTimes=[];if(pe._stallCheckTimer){clearTimeout(pe._stallCheckTimer);pe._stallCheckTimer=null;}var swSeq=pe._xeBackupSwitchSeq;var applyBackupUrl=function(targetUrl,extraHdrs){pe._xeBackupSwitchLock=false;if(!targetUrl||swSeq!==pe._xeBackupSwitchSeq)return;e=String(targetUrl).replace(/^(https:\/\/[^\/]+):443(\/|$)/i,"$1$2");pe._xe401Retried=false;pe._hlsNetErrCount=0;pe._hlsMediaRecovered=false;isPulseraHls=/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(e)||!!(extraHdrs&&(extraHdrs["X-Cred"]||extraHdrs["X-Llave"]||extraHdrs["X-Pulsera"]||extraHdrs["X-Cookie"]));if(window.__xuperCurrentStreamMeta){window.__xuperCurrentStreamMeta.url=e;window.__xuperCurrentStreamMeta.isPulsera=isPulseraHls;window.__xuperCurrentStreamMeta.headers=extraHdrs?Object.assign({},extraHdrs):(isPulseraHls?(window.__xuperCurrentStreamMeta.headers||{}):{});}if(!isPulseraHls&&!isTizen3&&window.CactusAVPlay&&window.CactusAVPlay.available()){if(pe._hlsInstance){try{pe._hlsInstance.destroy();}catch(_){}pe._hlsInstance=null;}pe.classList.add("is-active");if(ue)ue.style.display="none";window.CactusAVPlay.start({url:e,headers:(extraHdrs&&Object.keys(extraHdrs).length)?extraHdrs:undefined,title:(window.__xeActiveLiveCh&&window.__xeActiveLiveCh.name)||(ke.playerItem&&ke.playerItem.name)||(z[ke.channel]&&z[ke.channel].name)||"Canal en vivo",kind:"live",suppressStreamError:true,onError:function(){if(!switchToNextLiveBackup())failAllBackups();}}).then(function(){hideLiveChannelLoader();clearLiveWatchdog();cn("");}).catch(function(){if(!switchToNextLiveBackup())failAllBackups();});return;}var hlsInst=pe._hlsInstance;if(hlsInst){try{hlsInst.loadSource(e);hlsInst.startLoad();return;}catch(_){}}if(isTizen3&&/epictvparaiphone\.top|playlatam\.site/i.test(e)&&window.XuperMediaUtils&&window.XuperMediaUtils.startDirectFmp4Live){var hdrs=(window.__xuperCurrentStreamMeta&&window.__xuperCurrentStreamMeta.headers)||{};window.XuperMediaUtils.startDirectFmp4Live(pe,e,hdrs,{onPlaying:function(){d();window.__onStreamPlaying&&window.__onStreamPlaying();},onError:function(){if(!switchToNextLiveBackup()){startHlsPlayback();}}});return;}if(startHlsPlayback())return;if(!/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(e)&&window.CactusAVPlay&&window.CactusAVPlay.available()){window.CactusAVPlay.start({url:e,title:(ke.playerItem&&ke.playerItem.name)||(z[ke.channel]&&z[ke.channel].name)||"Canal en vivo",kind:"live",onError:function(){switchToNextLiveBackup();}}).catch(function(){switchToNextLiveBackup();});}};var failAllBackups=function(){pe._xeBackupSwitchLock=false;if(swSeq!==pe._xeBackupSwitchSeq)return;if(tryMasterPortalFallback())return;if(pe._hlsInstance){try{pe._hlsInstance.destroy();}catch(_){}pe._hlsInstance=null;}hideLiveChannelLoader();clearLiveWatchdog();ke.streamError="Señal deportiva temporalmente no disponible";cn(ke.streamError,true);};var preflightAndApply=function(candIdx,resolvedUrl,resolvedHdrs){if(swSeq!==pe._xeBackupSwitchSeq)return;var isPulsCand=/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(resolvedUrl)||!!(resolvedHdrs&&(resolvedHdrs["X-Cred"]||resolvedHdrs["X-Llave"]||resolvedHdrs["X-Pulsera"]||resolvedHdrs["X-Cookie"]));var canDirectAvCand=!isPulsCand&&!isTizen3&&!!(window.CactusAVPlay&&window.CactusAVPlay.available());if(canDirectAvCand&&resolvedHdrs&&(resolvedHdrs.Referer||resolvedHdrs.Origin)){applyBackupUrl(resolvedUrl,resolvedHdrs);return;}var hasMore=(candIdx+1)<bUrls.length;if(!hasMore||typeof window.fetch!=="function"||!/^https:\/\//i.test(resolvedUrl)){applyBackupUrl(resolvedUrl,resolvedHdrs);return;}var pfCtrl=typeof AbortController==="function"?new AbortController():null;var pfTm=pfCtrl?setTimeout(function(){try{pfCtrl.abort();}catch(_){}},3500):null;var pfHdrs={};if(resolvedHdrs){for(var pk in resolvedHdrs){if(Object.prototype.hasOwnProperty.call(resolvedHdrs,pk)&&resolvedHdrs[pk]&&!/^(host|range|connection|content-length|user-agent|referer|origin)$/i.test(pk))pfHdrs[pk]=resolvedHdrs[pk];}}window.fetch(resolvedUrl,{method:"GET",headers:Object.keys(pfHdrs).length?pfHdrs:undefined,signal:pfCtrl?pfCtrl.signal:undefined}).then(function(resp){if(pfTm)clearTimeout(pfTm);if(swSeq!==pe._xeBackupSwitchSeq)return;if(!resp||resp.status>=400){if(canDirectAvCand&&resp&&resp.status===403&&resolvedHdrs&&(resolvedHdrs.Referer||resolvedHdrs.Origin)){applyBackupUrl(resolvedUrl,resolvedHdrs);return;}console.warn("[Live backup skipped HTTP "+((resp&&resp.status)||0)+"]",resolvedUrl);return tryCandidateAt(candIdx+1);}return resp.text().then(function(txt){if(swSeq!==pe._xeBackupSwitchSeq)return;if(!/#EXTM3U/i.test(txt||"")){console.warn("[Live backup skipped invalid M3U8]",resolvedUrl);return tryCandidateAt(candIdx+1);}applyBackupUrl(resolvedUrl,resolvedHdrs);});}).catch(function(pfErr){if(pfTm)clearTimeout(pfTm);if(swSeq!==pe._xeBackupSwitchSeq)return;if(canDirectAvCand){applyBackupUrl(resolvedUrl,resolvedHdrs);return;}console.warn("[Live backup preflight err]",resolvedUrl,pfErr&&pfErr.message);tryCandidateAt(candIdx+1);});};var tryCandidateAt=function(candIdx){if(swSeq!==pe._xeBackupSwitchSeq)return;if(candIdx>=bUrls.length){failAllBackups();return;}pe._hlsBackupIdx=candIdx;pe._hlsNetErrCount=0;var candRaw=bUrls[candIdx];console.warn("[Live backup switch -> server #"+(candIdx+1)+"]",candRaw);if(!/\.m3u8(\?|#|$)|\/perelman\/|workers\.dev/i.test(candRaw)&&window.XuperEpicSports&&typeof window.XuperEpicSports.resolveCandidate==="function"){window.XuperEpicSports.resolveCandidate(candRaw).then(function(res){if(swSeq!==pe._xeBackupSwitchSeq)return;if(res&&res.url)preflightAndApply(candIdx,res.url,res.headers);else tryCandidateAt(candIdx+1);}).catch(function(){if(swSeq!==pe._xeBackupSwitchSeq)return;tryCandidateAt(candIdx+1);});}else{preflightAndApply(candIdx,candRaw,null);}};tryCandidateAt((pe._hlsBackupIdx||0)+1);return true;};var handleLiveStall=function(forceCount){if("live"!==ke.playerMode)return;var now=Date.now();var hasLiveBackups=!!(window.__xuperCurrentBackupUrls&&window.__xuperCurrentBackupUrls.length>1&&(pe._hlsBackupIdx||0)+1<window.__xuperCurrentBackupUrls.length);if(!forceCount&&now-(pe._lastLiveStallTs||0)<(hasLiveBackups?2000:2500))return;pe._lastLiveStallTs=now;var sArr=pe._liveStallTimes||(pe._liveStallTimes=[]);sArr.push(now);while(sArr.length&&(now-sArr[0])>35000)sArr.shift();if(sArr.length>=(hasLiveBackups?2:4)&&switchToNextLiveBackup())return;if(pe._stallCheckTimer)clearTimeout(pe._stallCheckTimer);pe._stallCheckPos=pe.currentTime||0;pe._stallCheckTimer=setTimeout(function(){pe._stallCheckTimer=null;if("live"===ke.playerMode&&pe&&!pe.paused&&Math.abs((pe.currentTime||0)-(pe._stallCheckPos||0))<0.15){handleLiveStall(true);}},hasLiveBackups?5500:8000);};pe.onwaiting=function(){ke.streamError||cn("Cargando vídeo…");handleLiveStall();},pe.onstalled=function(){ke.streamError||cn("Conectando…");handleLiveStall();};pe.onended=function(){if("vod"===ke.playerMode)handleEpisodeCompletion();};for(var a=ke.playerItem&&ke.playerItem.streamMime||"",n=-1!==e.indexOf(".m3u8")||-1!==a.indexOf("mpegurl")||!(!ke.playerItem||!ke.playerItem.isHls),r={mediaTransportType:n?"HLS":"URI",option:{transmission:{playTime:{start:0}}}},o=(n?"application/vnd.apple.mpegurl":-1!==e.indexOf(".mp4")||-1!==a.indexOf("mp4")?"video/mp4":"video/mp2t")+";mediaOption="+encodeURI(JSON.stringify(r));pe.firstChild;)pe.removeChild(pe.firstChild);pe.removeAttribute("src");try{pe.mediaOption=r}catch(e){}pe._xe401Retried=false;var isPulseraHls=/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev|(?:api\.xupereclectic\.xyz|eclex-playlatam\.eclecticempire03\.workers\.dev|tizenxuper-tv\.pages\.dev)\/stream-proxy/i.test(e)||!!(window.__xuperCurrentStreamMeta&&(window.__xuperCurrentStreamMeta.isPulsera||(window.__xuperCurrentStreamMeta.headers&&(window.__xuperCurrentStreamMeta.headers["X-Cred"]||window.__xuperCurrentStreamMeta.headers["X-Llave"]||window.__xuperCurrentStreamMeta.headers["X-Pulsera"]||window.__xuperCurrentStreamMeta.headers["X-Cookie"])))),isTizen3=/Tizen\s*3\.|AppleWebKit\/538/i.test(window.__xeOrigUserAgent||navigator.userAgent||""),canDirectFmp4=!!(isPulseraHls&&window.XuperMediaUtils&&window.XuperMediaUtils.startDirectFmp4Live&&window.CactusFmp4&&(window.MediaSource||window.WebKitMediaSource));function tryDirectFmp4(onFail){if(!canDirectFmp4)return false;var hdrs=(window.__xuperCurrentStreamMeta&&window.__xuperCurrentStreamMeta.headers)||{};pe.classList.add("is-active"),ue&&(ue.style.display="none");return window.XuperMediaUtils.startDirectFmp4Live(pe,e,hdrs,{onPlaying:function(){d();window.__onStreamPlaying&&window.__onStreamPlaying();},onError:function(err){console.warn("[DirectFmp4 fallback err]",err);if(typeof onFail==="function")onFail(err);}});}function startHlsPlayback(){if(!(n&&window.Hls&&window.Hls.isSupported()))return false;if(isPulseraHls&&window.CactusAVPlay&&typeof window.CactusAVPlay.stop==="function"){try{window.CactusAVPlay.stop();}catch(_){}}if(pe._hlsInstance){try{pe._hlsInstance.destroy();}catch(_){}pe._hlsInstance=null;}var isCustomHttpsPort=/^https:\/\/[^\/]+:\d+/i.test(e);var relayHdrsMap={};var triedDirectAfterRelay=false;var hasBackupsInit=!!(window.__xuperCurrentBackupUrls&&window.__xuperCurrentBackupUrls.length>1);var isVodHls="vod"===ke.playerMode;var hlsOpts={enableWorker:!isTizen3,lowLatencyMode:false,backBufferLength:isVodHls?4:6,maxBufferLength:isVodHls?20:32,maxMaxBufferLength:isVodHls?30:45,maxBufferHole:isVodHls?0.8:0.5,liveSyncDurationCount:6,liveMaxLatencyDurationCount:20,maxLiveSyncPlaybackRate:1.0,nudgeOffset:0.1,nudgeMaxRetry:isVodHls?5:2,liveDurationInfinity:!isVodHls,highBufferWatchdogPeriod:8,startFragPrefetch:true,manifestLoadingTimeOut:hasBackupsInit?9000:15000,manifestLoadingMaxRetry:(isTizen3&&isCustomHttpsPort)?1:(hasBackupsInit?2:4),fragLoadingTimeOut:hasBackupsInit?12000:20000,fragLoadingMaxRetry:hasBackupsInit?3:10,fragLoadingRetryDelay:350,subtitleTrack:-1,enableWebVTT:false,_xeRelayPortal:!!(isTizen3&&!isPulseraHls&&!isCustomHttpsPort),_xeRelayHdrsMap:relayHdrsMap,xhrSetup:function(xhr,url){function attachHdrs(reqUrl){if(xhr._xeHeadersAttached)return;xhr._xeHeadersAttached=true;var targetUrl=String(reqUrl||url||"");var cfgMap=(hls&&hls.config&&hls.config._xeRelayHdrsMap)||relayHdrsMap;var relayHdrs=cfgMap&&cfgMap[targetUrl];if(relayHdrs){try{for(var rk in relayHdrs){if(Object.prototype.hasOwnProperty.call(relayHdrs,rk)&&relayHdrs[rk])xhr.setRequestHeader(rk,relayHdrs[rk]);}}catch(_){}}var meta=window.__xuperCurrentStreamMeta;if(!meta)return;var hdrs=meta.headers||{};if(meta.headersByUrl&&meta.headersByUrl[targetUrl]){hdrs=meta.headersByUrl[targetUrl];}var cAuth=hdrs["Content-Auth"]||"";if(meta.authByHost){var hm=targetUrl.match(/^https?:\/\/([^\/]+)/i);if(hm&&hm[1]&&meta.authByHost[hm[1]])cAuth=meta.authByHost[hm[1]];}var rBase=(window.XuperRelay&&typeof window.XuperRelay.relayBase==="function")?window.XuperRelay.relayBase():"";var isRelayReq=(/workers\.dev/i.test(targetUrl)&&!/api\.entrada-sur\.workers\.dev/i.test(targetUrl))||(rBase&&targetUrl.indexOf(rBase)===0);try{if(cAuth)xhr.setRequestHeader("Content-Auth",cAuth);if(hdrs["Content-License"])xhr.setRequestHeader("Content-License",hdrs["Content-License"]);if(hdrs.App)xhr.setRequestHeader("App",hdrs.App);if(hdrs["App-Version"])xhr.setRequestHeader("App-Version",hdrs["App-Version"]);var pulseraTok=hdrs["X-Pulsera"]||"";if(isRelayReq&&!relayHdrs){if(hdrs["X-Target-Host"])xhr.setRequestHeader("X-Target-Host",hdrs["X-Target-Host"]);if(hdrs["X-Eclex-Time"])xhr.setRequestHeader("X-Eclex-Time",hdrs["X-Eclex-Time"]);if(hdrs["X-Eclex-Duid"])xhr.setRequestHeader("X-Eclex-Duid",hdrs["X-Eclex-Duid"]);if(hdrs["X-Eclex-Sig"])xhr.setRequestHeader("X-Eclex-Sig",hdrs["X-Eclex-Sig"]);if(hdrs["X-Cookie"])xhr.setRequestHeader("X-Cookie",hdrs["X-Cookie"]);else if(pulseraTok&&pulseraTok!=="1")xhr.setRequestHeader("X-Cookie","__Host-pulsera="+pulseraTok);}var isOwnPlaylatamApi=/^https?:\/\/(?:api\.xupereclectic\.xyz|eclex-playlatam\.eclecticempire03\.workers\.dev)\//i.test(targetUrl);if(!isOwnPlaylatamApi&&(isRelayReq||/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(targetUrl))){if(hdrs["X-Cred"])xhr.setRequestHeader("X-Cred",hdrs["X-Cred"]);else if(hdrs["X-Llave"])xhr.setRequestHeader("X-Llave",hdrs["X-Llave"]);if(hdrs["X-Aparato"])xhr.setRequestHeader("X-Aparato",hdrs["X-Aparato"]);if(hdrs["X-Ap"])xhr.setRequestHeader("X-Ap",hdrs["X-Ap"]);if(!hdrs["X-Cred"]&&pulseraTok)xhr.setRequestHeader("X-Pulsera",pulseraTok);}}catch(_){}}if(xhr.readyState>=1){attachHdrs(url);}else{var origOpen=xhr.open;xhr.open=function(){var openArgs=Array.prototype.slice.call(arguments);var rawOpenUrl=String(openArgs[1]||url||"");if(/^https?:\/\/(?:api\.xupereclectic\.xyz|eclex-playlatam\.eclecticempire03\.workers\.dev)\/stream-proxy/i.test(rawOpenUrl)&&window.XuperRelay&&typeof window.XuperRelay.signQueryUrl==="function"){var plUm=/[?&]url=([^&]+)/i.exec(rawOpenUrl);var plDec=plUm?decodeURIComponent(plUm[1]):"";var plSm=/\/perelman\/([a-zA-Z0-9_-]+?)(?:\.m3u8)?(?:[/?#]|$)/i.exec(plDec);if(plSm&&plSm[1]){openArgs[1]=window.XuperRelay.signQueryUrl(rawOpenUrl,"playlatam:"+plSm[1].toLowerCase());rawOpenUrl=openArgs[1];}}if(pe&&pe._useRelayMedia&&/^https:\/\//i.test(rawOpenUrl)&&window.XuperRelay&&typeof window.XuperRelay.wrapMediaRequest==="function"){var wm=window.XuperRelay.wrapMediaRequest({url:rawOpenUrl},"stream");if(wm&&wm.relayed){openArgs[1]=wm.url;rawOpenUrl=wm.url;xhr._xeWrappedMediaHdrs=wm.headers||{};}}var res=origOpen.apply(xhr,openArgs);if(xhr._xeWrappedMediaHdrs){try{var wkh=xhr._xeWrappedMediaHdrs;if(wkh["X-Eclex-Time"])xhr.setRequestHeader("X-Eclex-Time",wkh["X-Eclex-Time"]);if(wkh["X-Eclex-Duid"])xhr.setRequestHeader("X-Eclex-Duid",wkh["X-Eclex-Duid"]);if(wkh["X-Eclex-Sig"])xhr.setRequestHeader("X-Eclex-Sig",wkh["X-Eclex-Sig"]);}catch(_){}}attachHdrs(rawOpenUrl);return res;};}}};if(window.XuperMediaUtils&&window.XuperMediaUtils.createPngStripLoader){var PngStripLoader=window.XuperMediaUtils.createPngStripLoader(window.Hls);if(PngStripLoader)hlsOpts.loader=PngStripLoader;}var hls=new window.Hls(hlsOpts);pe._hlsInstance=hls;pe._hlsBackupIdx=0;try{hls.subtitleDisplay=false;hls.subtitleTrack=-1;}catch(_){}hls.attachMedia(pe);hls.loadSource(e);hls.on(window.Hls.Events.MANIFEST_PARSED,function(){try{pe.muted=false;pe.volume=1;}catch(_){}try{hls.startLoad(-1);}catch(_){}var s=pe.play();s&&s.catch&&s.catch(function(){try{pe.muted=true;pe.play();}catch(_){}})});setTimeout(function(){if(pe&&pe._hlsInstance===hls&&pe.readyState<2&&hls.streamController&&hls.streamController.state==="IDLE"){try{hls.startLoad(-1);}catch(_){}}},1000);hls.on(window.Hls.Events.ERROR,function(ev,data){console.warn('[Hls player error]',data);var errHttpCode=(data&&data.response&&data.response.code)||0;if(errHttpCode===401&&data&&data.type===window.Hls.ErrorTypes.NETWORK_ERROR&&isPulseraHls&&!pe._xe401Retried&&window.XuperEpicSports&&typeof window.XuperEpicSports.renewCredOn401==="function"){pe._xe401Retried=true;window.XuperEpicSports.renewCredOn401(window.__xuperCurrentStreamMeta&&window.__xuperCurrentStreamMeta.headers).then(function(newHdrs){if(newHdrs&&window.__xuperCurrentStreamMeta){window.__xuperCurrentStreamMeta.headers=Object.assign({},window.__xuperCurrentStreamMeta.headers||{},newHdrs);}try{if(pe._hlsInstance===hls){if(/manifestLoadError|levelLoadError/i.test(String(data.details||"")))hls.loadSource(e);hls.startLoad();}}catch(_){}});return;}var isFrozenSeq=!!(data&&data.response&&data.response.text==="Frozen HLS sequence");var isFastFailManifest=!!(data&&data.type===window.Hls.ErrorTypes.NETWORK_ERROR&&(isFrozenSeq||((errHttpCode===403||errHttpCode===404||errHttpCode===410||errHttpCode>=500)&&/manifestLoadError|levelLoadError/i.test(String(data.details||"")))));if(isFastFailManifest&&!data.fatal){if(switchToNextLiveBackup())return;try{hls.destroy();pe._hlsInstance=null;}catch(_){}hideLiveChannelLoader();clearLiveWatchdog();ke.streamError=isFrozenSeq?"Señal del canal congelada en origen":"Señal del canal temporalmente no disponible";cn(ke.streamError,true);return;}if(data&&data.fatal){if(switchToNextLiveBackup())return;var isZeroNetErr=data.type===window.Hls.ErrorTypes.NETWORK_ERROR&&(!data.response||!data.response.code);if(data.type===window.Hls.ErrorTypes.NETWORK_ERROR&&hls.config._xeRelayPortal&&data.response&&data.response.code>=400&&!triedDirectAfterRelay){triedDirectAfterRelay=true;hlsOpts._xeRelayPortal=false;hls.config._xeRelayPortal=false;try{hls.loadSource(e);hls.startLoad();return;}catch(_){}}else if(data.type===window.Hls.ErrorTypes.NETWORK_ERROR&&!(isTizen3&&isZeroNetErr&&isCustomHttpsPort)&&(pe._hlsNetErrCount=(pe._hlsNetErrCount||0)+1)<=1){try{hls.startLoad();return;}catch(_){}}else if(data.type===window.Hls.ErrorTypes.MEDIA_ERROR&&!pe._hlsMediaRecovered){pe._hlsMediaRecovered=true;try{hls.recoverMediaError();return;}catch(_){}}if(!pe._triedFmp4&&tryDirectFmp4(function(){ke.streamError="Error cargando señal HLS";cn(ke.streamError,true);})){pe._triedFmp4=true;try{hls.destroy();pe._hlsInstance=null;}catch(_){}return;}if(!isPulseraHls&&!pe._triedAvFallback&&!pe._skipAvFallback&&!(isTizen3&&window.__xuperCurrentStreamMeta&&window.__xuperCurrentStreamMeta.skipAvOnT3Https)&&window.CactusAVPlay&&window.CactusAVPlay.available()){pe._triedAvFallback=true;try{hls.destroy();pe._hlsInstance=null;}catch(_){}var avUrl=(window.__xuperCurrentStreamMeta&&window.__xuperCurrentStreamMeta.originalUrl)||e;window.CactusAVPlay.start({url:avUrl,title:(ke.playerItem&&ke.playerItem.name)||"Canal en vivo",kind:"live"}).catch(function(){hideLiveChannelLoader();clearLiveWatchdog();ke.streamError=(isTizen3&&isCustomHttpsPort)?"Canal HTTPS no compatible en Tizen 3.0":"Error cargando señal HLS";cn(ke.streamError,true);});return;}try{hls.destroy();pe._hlsInstance=null;}catch(_){}hideLiveChannelLoader();clearLiveWatchdog();ke.streamError=(isTizen3&&isCustomHttpsPort)?"Canal HTTPS no compatible en Tizen 3.0":"Error cargando señal HLS";cn(ke.streamError,true);}});pe.classList.add("is-active"),ue&&(ue.style.display="none");return true;}pe._triedFmp4=false;pe._triedAvFallback=false;pe._skipAvFallback=!!window.__xuperSkipAvFallbackNext;window.__xuperSkipAvFallbackNext=false;pe._hlsNetErrCount=0;pe._hlsMediaRecovered=false;if(isTizen3&&canDirectFmp4){pe._triedFmp4=true;if(tryDirectFmp4(function(){if(!startHlsPlayback()){var bUrls=window.__xuperCurrentBackupUrls||[],ipBak=bUrls.filter(function(u){return u&&!/epictvparaiphone\.top|playlatam\.site/i.test(u);})[0];if(ipBak&&window.CactusAVPlay&&window.CactusAVPlay.available()){window.CactusAVPlay.start({url:ipBak,title:(ke.playerItem&&ke.playerItem.name)||"Canal en vivo",kind:"live"}).catch(function(){ke.streamError="Canal no disponible en Tizen 3.0";cn(ke.streamError,true);});}else{ke.streamError="Canal no disponible en Tizen 3.0";cn(ke.streamError,true);}}}))return;}if("vod"===ke.playerMode&&ke.playerItem&&ke.playerItem.isCineVip&&!isTizen3&&window.CactusAVPlay&&window.CactusAVPlay.available()){var cvAvItem=ke.playerItem,cvRaw=String(cvAvItem.rawStreamUrl||e||""),cvIsTxtHls=!!(cvAvItem.isHls&&/\.txt(\?|$)/i.test(cvRaw));if(!cvIsTxtHls&&/^https?:\/\//i.test(cvRaw)){var cvAvUrl=(cvAvItem.isHls&&/okcdn\.ru/i.test(cvRaw))?e:cvRaw,cvAvHdrs={"User-Agent":_cvChromeUa};if(cvAvItem.cvReferer)cvAvHdrs.Referer=cvAvItem.cvReferer;var cvAvFellBack=false,cvFallbackWeb=function(why){if(cvAvFellBack)return;cvAvFellBack=true;cvReportDiag("CV_AVPLAY_FB","err="+String(why&&why.message||why||"").slice(0,60));if(startHlsPlayback())return;var lFb=document.createElement("source");lFb.src=e,lFb.type=o,pe.appendChild(lFb);try{pe.src=e;pe.currentTime=0;}catch(_){}pe.classList.add("is-active"),ue&&(ue.style.display="none");try{pe.load();var spFb=pe.play();spFb&&spFb.catch&&spFb.catch(function(){});}catch(_){}};pe.classList.add("is-active");if(ue)ue.style.display="none";window.CactusAVPlay.start({url:cvAvUrl,kind:"vod",title:cvAvItem.title||"CINE VIP",headers:cvAvHdrs,suppressStreamError:true,onError:cvFallbackWeb}).then(function(){cn("");cvReportDiag("CV_AVPLAY_OK","hls="+(cvAvItem.isHls?1:0)+" host="+((cvRaw.match(/^https?:\/\/([^\/]+)/i)||[])[1]||""));}).catch(cvFallbackWeb);return;}}if(startHlsPlayback())return;if(!pe._triedFmp4&&tryDirectFmp4(function(){ke.streamError="Motor MSE no compatible";cn(ke.streamError,true);}))return;var l=document.createElement("source");l.src=e,l.type=o,pe.appendChild(l);try{pe.src=e}catch(e){}try{pe.currentTime=0}catch(e){}pe.classList.add("is-active"),ue&&(ue.style.display="none");try{pe.load();var s=pe.play();s&&s.catch&&s.catch(function(){pe.error||(ke.streamError="Pulsa OK para iniciar la reproducción",cn(ke.streamError))})}catch(e){ke.streamError="Pulsa OK para iniciar la reproducción",cn(ke.streamError)}}function d(){cn("")}}function un(e,t){var i=Za;function a(){var isSeries=I(e);var a={contentId:e.id,type:isSeries?"0":"1",playbackMode:ke.streamMode,forceRelay:"smooth"===ke.streamMode||"relay"===ke.streamMode,trackIndex:ke.trackIndex||0};var n=ia[ma(e)];if(n&&!Xi&&($i=ya(n.audio)),a.audioTrack=$i||0);if(isSeries){var r=ke.playerEpisode;if(!r&&e.episodes&&e.episodes.length){r=e.episodes[0];ke.playerEpisode=r;}var o=e.seasonId||e.id;a.contentId=o;a.seriesContentId=o;a.type="0";a.columnId=76178;a.episode=r?(Number(r.number||r.seriesNumber)||1):1;}D(a.forceRelay?"resolveSmooth":"resolve",a,function(a,n){if(i===Za){if(a||!n||!1===n.returnValue)return ke.streamError="No se pudo resolver el título"+(a?": "+a:""),cn(ke.streamError),t("");e.streamMime=n.mime||"",e.streamCodec=n.codec||"",n.duration>0?(e.duration=n.duration,ke.playerEpisode&&(ke.playerEpisode.duration=n.duration)):e.duration=e.duration||0;var _rSubs=(n.subtitles&&n.subtitles.length?n.subtitles:(isSeries?[]:(e.subtitles||[])));e.subtitles=_rSubs;if(ke.playerEpisode)ke.playerEpisode.subtitles=_rSubs;window.__xuperSubtitles=_rSubs;Qi=null;Ca(e);e.streamAudioInfo=n.audio||"";e.isHls=!!n.isHls;try{window.__xuperStreamInfo={selectedTrack:n.selectedTrack||{},availableTracks:n.availableTracks||[]}}catch(e){}t(n.proxyPath||n.url||"")}})}if(I(e)&&!ke.playerEpisode&&(!e.episodes||!e.episodes.length)&&!e._detailsLoaded)return cn("Cargando capítulos…"),void H(e,function(){i===Za&&a()});a()}function fn(e,t){if(pe){window.__xeEpPlaybackStarted=!1;t&&(ke.playerEpisode=t,ke.playerSeasonIndex=ke.detailSeason||0),e&&(ke.playerItem=e);var i=e||ke.playerItem;if(i&&ua(i),dn(),("vod"===ke.playerMode&&startPlayerTicker()),i){if(Xi=!1,$i=0,ga(i),i._portal){var a=t&&(t.number||t.seriesNumber)||"";return cn(a?"Cargando capítulo "+a+"…":"Cargando capítulo…"),void un(i,function(e){e?pn(e):ke.streamError||cn("Sin fuente de reproducción")})}i.streamUrl&&(pn(i.streamUrl),Ca(i))}}}function syncVodStageLayout(isMini){try{if(!isMini){Fa(ea);}else if(pe){pe.classList.remove("aspect-cover","aspect-contain","aspect-16-9","aspect-4-3");}if(se){void se.offsetWidth;}if(pe){void pe.offsetWidth;}window.CactusAVPlay&&window.CactusAVPlay.syncDisplayMode&&window.CactusAVPlay.syncDisplayMode();window.CactusHEVC&&window.CactusHEVC.syncDisplayMode&&window.CactusHEVC.syncDisplayMode();window.CactusVODBrowser&&window.CactusVODBrowser.syncDisplayMode&&window.CactusVODBrowser.syncDisplayMode();if(!isMini&&typeof window.dispatchEvent==="function"){try{var ev=document.createEvent("Event");ev.initEvent("resize",false,false);window.dispatchEvent(ev);}catch(err){}}}catch(e){}}function vn(e,t){se||Xa(),ke.playerMode="vod",cn(""),ke.streamError="";if(!e||"adult"!==e.audience){window.__xeVipPlaying=false;}var epTimerPending=!!ke.episodeSwitchTimer;if(ke.episodeSwitchTimer){clearTimeout(ke.episodeSwitchTimer);ke.episodeSwitchTimer=null;}ke.episodeSwitchSeq=(ke.episodeSwitchSeq||0)+1;var prevEp=ke.playerEpisode,isDifferentEp=t&&prevEp&&(String(t.id||t.number)!==String(prevEp.id||prevEp.number));e&&ke.playerItem!==e&&va(),e&&(ke.playerItem=e),t&&(ke.playerEpisode=t),e&&ua(e),ke.playerReturn={screen:"detail",focus:ke.focus};var i=r("screen-player"),a=r("screen-detail");i&&(i.classList.remove("is-mini"),i.classList.add("is-active")),a&&(a.classList.remove("is-active"),a.style.display="none"),ke.screen="player",se.classList.add("is-vod"),bn(),Fe(se),fi();syncVodStageLayout(!1);if(window.__resumeStartTime>0){window.__simulatedCurrentTime=window.__resumeStartTime;if(pe){try{pe.currentTime=window.__resumeStartTime;}catch(err){}}if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.seekAbsolute){try{window.CactusAVPlay.seekAbsolute(window.__resumeStartTime*1000);}catch(err){}}}else{var liveCur=getCurrentVodPlaybackTime();window.__simulatedCurrentTime=liveCur>0?liveCur:0;}saveXuperHistory(window.__simulatedCurrentTime,getCurrentVodDuration(),true);startPlayerTicker();var isPlaying=(pe&&(pe.currentTime>0||!pe.paused))||(window.CactusHEVC&&window.CactusHEVC.isActive&&window.CactusHEVC.isActive())||(window.CactusVODBrowser&&window.CactusVODBrowser.isActive&&window.CactusVODBrowser.isActive())||(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());if(!isPlaying||epTimerPending||isDifferentEp||window.__resumeStartTime>0){fn(ke.playerItem,ke.playerEpisode);}else{cn("");}}function hn(e,t,i,vipCh){var isEvCh=!!(vipCh&&vipCh.isLiveEvent);"vod"!==e||"detail"!==ke.screen?(se||Xa(),"live"===e&&(ht(!0),r("screen-player")&&(r("screen-player").classList.remove("is-mini"),r("screen-player").classList.remove("is-live-preview")),syncVodStageLayout(!1)),ke.playerMode=e,ke.vipLiveChannel=isEvCh?null:(vipCh||null),ke.activeLiveEventCh=isEvCh?vipCh:null,!isEvCh&&(ke.activeLiveEvent=null,ke.activeLiveEventOptIdx=0),window.__xeVipPlaying=!isEvCh&&!!(vipCh||(t&&"adult"===t.audience)),t&&ke.playerItem!==t&&va(),ke.playerItem=t||null,ke.playerEpisode=i||null,"vod"===e&&t&&ua(t),ke.playerReturn=window.__xeVipPlaying?{screen:"vip"}:{screen:ke.screen,focus:ke.focus},ke.channelsOpen=!1,de.classList.remove("is-active"),ce.classList.remove("is-active"),se.classList.toggle("is-vod","vod"===e),bn(),ze("player"),Fe(se),bn(),"vod"===e?(fi(),(window.__resumeStartTime>0?(window.__simulatedCurrentTime=window.__resumeStartTime):(window.__simulatedCurrentTime=0)),startPlayerTicker(),fn(ke.playerItem,ke.playerEpisode)):(pi(),yn(vipCh||z[ke.channel],!0))):vn(t,i)}var mn=0,gn=null;function yn(e,t){if(gn&&(clearTimeout(gn),gn=null),e||(e=z[ke.channel]),e&&(e.channelCode||e.streamUrl||e.url)){if(t||window.__xeUserPickedChannel)saveLastLiveChannel(e);var sUrl=e.streamUrl||e.url||"";var actCh=window.__xeActiveLiveCh;var isSameCh=!!(actCh&&((e.channelCode&&actCh.channelCode&&String(e.channelCode)===String(actCh.channelCode))||(sUrl&&actCh.url&&String(sUrl)===String(actCh.url))));var isLiveActive=!!(window.__liveHasPlayed||window.__liveConnecting||(pe&&!pe.paused&&pe.currentTime>0)||(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())||(window.CactusLiveTV&&window.CactusLiveTV.active&&window.CactusLiveTV.active()));if(!window.__xeForceRetune&&!ke.streamError&&isSameCh&&isLiveActive){bn();pi();return;}window.__xeForceRetune=!1;var i=function(){dn();var t=++mn;window.__xeActiveLiveCh={channelCode:String(e.channelCode||""),url:String(sUrl||""),name:String(e.name||"")};window.__liveHasPlayed=!1;window.__liveConnecting=!0;clearLiveWatchdog();showLiveChannelLoader(e.name||"");cn("");D("resolveLive",sUrl?{channelCode:e.channelCode,streamUrl:sUrl,backupUrls:e.backupUrls||[],name:e.name}:{channelCode:e.channelCode,name:e.name,backupUrls:e.backupUrls||[],liveAddressList:e.liveAddressList},function(err,res){if(t===mn){var allowLive=("player"===ke.screen&&"live"===ke.playerMode)||("home"===ke.screen&&!!window.__keepLivePreviewOnHome);if(!allowLive){hideLiveChannelLoader();window.__liveConnecting=!1;return;}if(err||!res||!1===res.returnValue){hideLiveChannelLoader();ke.streamError=(err&&err.message)||(res&&res.errorText)||"Canal no disponible por el momento";return void cn(ke.streamError,!0);}var a=res.proxyPath||res.url;if(!a){hideLiveChannelLoader();ke.streamError="Canal sin URL de reproducción";return void cn(ke.streamError,!0);}cn("");if("player"===ke.screen)pi();pn(a);window.__xeActiveLiveCh={channelCode:String(e.channelCode||""),url:String(sUrl||a||""),name:String(e.name||"")};startLiveWatchdog(t);}})};t?i():gn=setTimeout(i,180)}}function stepVipLiveChannel(delta){if(!ke.vipLiveList||!ke.vipLiveList.length)return;var len=ke.vipLiveList.length,cur=typeof ke.vipLiveIndex==="number"?ke.vipLiveIndex:0,nxt=(cur+(delta||0)+len)%len;ke.vipLiveIndex=nxt;ke.vipLiveChannel=ke.vipLiveList[nxt];if(ke.vipLiveChannel)ke.vipLiveChannel.audience="adult";bn();yn(ke.vipLiveChannel,!0);}function bn(){var e="live"===ke.playerMode,isEv=!!(e&&ke.activeLiveEvent&&ke.activeLiveEventCh),t=isEv?ke.activeLiveEventCh:((e&&ke.vipLiveChannel)?ke.vipLiveChannel:(z[ke.channel]||{})),i=de.querySelector(".pi-index"),a=de.querySelector(".pi-name"),c=de.querySelector(".pi-logo"),star=de.querySelector(".pi-star");var evBar=de?de.querySelector("#player-event-opts"):null;if(e){ve&&ve.classList.remove("is-active"),de&&(de.style.display="",de.classList.toggle("is-event-mode",isEv)),i&&(i.style.display="block",i.textContent=isEv?"EN VIVO":d(ke.vipLiveChannel?((ke.vipLiveIndex||0)+1):(t.index||ke.channel+1))),a&&(a.textContent=t.name||""),c&&(c.style.display="block",t.logo?c.style.backgroundImage="url("+t.logo+")":c.style.backgroundImage="");if(star){if(ke.vipLiveChannel||isEv){star.style.display="none";star.textContent="";}else{var curChannelObj=z[ke.channel];var isFav=isChannelFavorite(curChannelObj);if(isFav){star.style.display="none";star.textContent="";}else{star.style.display="block";star.classList.remove("is-fav");star.textContent="☆";}}}if(isEv&&de){if(!evBar){evBar=n("div","ev-player-opts");evBar.id="player-event-opts";de.appendChild(evBar);}o(evBar);var evOpts=(ke.activeLiveEvent&&ke.activeLiveEvent.options)||[];var pillNodes=[];for(var evOi=0;evOi<evOpts.length;evOi++){(function(opt,idx){var p=n("div","ev-opt-pill focusable"+(idx===ke.activeLiveEventOptIdx?" is-active":""),opt.label+(opt.hint?(" · "+opt.hint):""));p._activate=function(){switchLiveEventOption(idx);};p._onMove=function(dir){if("left"===dir){if(idx>0)Fe(pillNodes[idx-1]);return!0;}if("right"===dir){if(idx+1<pillNodes.length)Fe(pillNodes[idx+1]);return!0;}if("up"===dir){ui();Fe(se);return!0;}if("down"===dir)return!0;return!1;};evBar.appendChild(p);pillNodes.push(p);})(evOpts[evOi],evOi);}evBar.style.display="";}else if(evBar){evBar.style.display="none";o(evBar);}}else{de&&(de.classList.remove("is-active"),de.classList.remove("is-event-mode"),de.style.display="none");if(evBar){evBar.style.display="none";o(evBar);}var p=ke.playerItem||u[0];if(me){if(I(p)&&ke.playerEpisode){var f=ke.playerEpisode.title||ke.playerEpisode.name,v=ke.playerEpisode.number||ke.playerEpisode.seriesNumber,h=f||(v?"Capítulo "+v:"");me.textContent=h?p.title+" - "+h:p.title}else me.textContent=p.title;}he&&(he.src=p.poster||p.cover||"media/ui/common/bg_placehoder_vertical.png"),oi(pe?pe.currentTime:0,pe?pe.duration:0)}for(var m=0;m<De.length;m++)De[m].classList.toggle("is-current",De[m]._channel===ke.channel);}function Cn(){}function wn(toCats,forSearch){if(ke.vipLiveChannel||ke.activeLiveEvent||window.__xeVipPlaying)return;if("live"===ke.playerMode){ke.channelsOpen=!0;de&&de.classList.remove("is-active");ce.style.zIndex="600";ce.classList.add("is-active");if(pe){try{pe.blur();}catch(e){}}if(forSearch)return;if(!ce.querySelector(".pc-cat-pill"))Qa();if(!window.__categoryLoading){Ja();}if(toCats){var pill=ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");if(pill){Fe(pill);Ga(ce.querySelector(".pc-categories"),pill);return;}}var e=De.filter(function(x){return x._channel===ke.channel;})[0]||De[0];if(e){Fe(e);scrollChannelIntoView(e);}else{var pill=ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");pill&&(Fe(pill),Ga(ce.querySelector(".pc-categories"),pill));}}}function Sn(){if(ce&&ce.classList.contains("is-inline-search")){ce.classList.remove("is-inline-search");isLiveSearchOpen=!1;}ke.channelsOpen=!1,ce.classList.remove("is-active"),"player"===ke.screen&&Fe(se)}
/* =============================================================================
   LIVE CHANNEL SEARCH & EXTERNAL BOTTOM BAR LOGIC (Inside IIFE)
   ============================================================================= */
var isLiveSearchOpen = !1,
    isLiveCatsOpen = !1,
    lcsCurrentQuery = "",
    lcsSearchMode = "external",
    lcsLastFocusedKey = null,
    lcsKeys = [],
    lcsResultItems = [],
    liveBottomBar = null,
    liveBtnFavs = null,
    liveBtnSearch = null,
    liveBtnCats = null,
    liveCatsDrawer = null;

function setupLiveTvExternalBottomBar(container){
  if(!container) return;
  var bar = n("div", "live-bottom-bar");

  var favSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><path d="M12 1.8l3.1 6.3 6.95 1.01-5.02 4.9 1.18 6.92L12 17.65l-6.21 3.28 1.18-6.92-5.02-4.9 6.95-1.01L12 1.8z" fill="currentColor"/><path d="M12 4.5l1.8 3.7 4.1.6-2.9 2.8.7 4.1L12 13.7" fill="#ffffff" opacity="0.28"/></svg>';
  var bFavs = n("button", "live-bottom-btn btn-fav focusable");
  bFavs.innerHTML = favSvg;
  bFavs.setAttribute("title", "Favoritos");
  bFavs.setAttribute("aria-label", "Favoritos");
  bFavs._activate = function(){
    var favCat = { id: "favorites", name: "⭐ Favoritos", isFavorite: true, isAddon: false };
    loadFavoritesCategory(function(){
      rt = favCat;
      Ct(!1);
      if(!z.length){
        showPlayerToast("No hay canales en Favoritos. Agregue canales manteniendo presionado [OK] o con el botón Amarillo.");
      } else {
        St(0, !0);
        if(Me.length) Fe(Me[0]);
      }
    });
  };
  bFavs._onMove = function(dir){
    if("left" === dir) return Ee[0] && Fe(Ee[0]), !0;
    if("right" === dir) return liveBtnSearch && Fe(liveBtnSearch), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(isLiveCatsOpen && liveCatsDrawer && liveCatsDrawer.firstChild) return Fe(liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bFavs);
  liveBtnFavs = bFavs;

  var searchSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><circle cx="10" cy="10" r="6.8" fill="currentColor" opacity="0.22"/><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M15.2 15.2L21 21" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M7.5 7.4a3.2 3.2 0 0 1 3.6-0.7" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/></svg>';
  var bSearch = n("button", "live-bottom-btn btn-search focusable");
  bSearch.innerHTML = searchSvg;
  bSearch.setAttribute("title", "Buscar");
  bSearch.setAttribute("aria-label", "Buscar");
  bSearch._activate = function(){
    if("player" !== ke.screen) hn("live");
    wn(false, true);
    openLiveChannelSearch("external");
  };
  bSearch._onMove = function(dir){
    if("left" === dir) return liveBtnFavs && Fe(liveBtnFavs), !0;
    if("right" === dir) return liveBtnCats && Fe(liveBtnCats), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(isLiveCatsOpen && liveCatsDrawer && (liveCatsDrawer._visibleFirst || liveCatsDrawer.firstChild)) return Fe(liveCatsDrawer._visibleFirst || liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bSearch);
  liveBtnSearch = bSearch;

  var catsSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><rect x="2.5" y="2.5" width="8.5" height="8.5" rx="2.5" fill="currentColor"/><rect x="13" y="2.5" width="8.5" height="8.5" rx="2.5" fill="currentColor" opacity="0.55"/><rect x="2.5" y="13" width="8.5" height="8.5" rx="2.5" fill="currentColor" opacity="0.55"/><rect x="13" y="13" width="8.5" height="8.5" rx="4.25" fill="#ffffff" opacity="0.9"/></svg>';
  var bCats = n("button", "live-bottom-btn btn-cats focusable");
  bCats.innerHTML = catsSvg;
  bCats.setAttribute("title", "Categorías");
  bCats.setAttribute("aria-label", "Categorías");
  bCats._activate = function(){
    toggleLiveCategoriesDrawer();
  };
  bCats._onMove = function(dir){
    if("left" === dir) return liveBtnSearch && Fe(liveBtnSearch), !0;
    if("right" === dir) return Me.length && Fe(Me[0]), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(isLiveCatsOpen && liveCatsDrawer && (liveCatsDrawer._visibleFirst || liveCatsDrawer.firstChild)) return Fe(liveCatsDrawer._visibleFirst || liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bCats);
  liveBtnCats = bCats;

  container.appendChild(bar);
  liveBottomBar = bar;

  var drawer = n("div", "live-cats-drawer scrollable");
  container.appendChild(drawer);
  liveCatsDrawer = drawer;
}

function toggleLiveCategoriesDrawer(){
  isLiveCatsOpen = !isLiveCatsOpen;
  if(!liveCatsDrawer) return;
  liveCatsDrawer.classList.toggle("is-active", isLiveCatsOpen);
  if(isLiveCatsOpen){
    renderLiveCategoriesDrawerPills();
  }
}

function closeLiveCategoriesBar(){
  isLiveCatsOpen = !1;
  if(liveCatsDrawer){
    liveCatsDrawer.classList.remove("is-active");
  }
  if(liveBtnCats) Fe(liveBtnCats);
}

function renderLiveCategoriesDrawerPills(){
  if(!liveCatsDrawer) return;
  o(liveCatsDrawer);
  var raw = (nt && nt.length) ? nt : [{id:76182,name:"Todos"},{id:"favorites",name:"Favoritos",isFavorite:true},{id:"epic_events",name:"Deportes En Vivo",isEpicEvents:true},{id:"espn",name:"ESPN",isEspn:true},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"}];
  var cats = [];
  var seen = {};
  for(var c=0; c<raw.length; c++){
    var item = raw[c];
    if(!item || item.isSearch || item.id === "search") continue;
    var isFav = (item.id === "favorites" || item.isFavorite || /favorito/i.test(item.name));
    var normKey = isFav ? "favorites" : (item.id || item.name);
    if(seen[normKey]) continue;
    seen[normKey] = true;
    cats.push(item);
  }
  var pills = [];
  for(var c=0; c<cats.length; c++){
    (function(cat, cIdx){
      var isSel = (rt && rt.id === cat.id);
      var pill = n("button", "live-cat-pill focusable" + (isSel ? " is-selected" : ""));
      var catName = String(cat.name || "").replace(/^[⭐★\s]+/, "").trim();
      var iconHtml = "";
      if(cat.id === "favorites" || cat.isFavorite || /favorito/i.test(catName)){
        iconHtml = '<span class="pill-svg-icon fav-star"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg></span>';
        catName = "Favoritos";
      } else if(cat.id === 76182 || /^todos$/i.test(catName)){
        iconHtml = '<span class="pill-svg-icon all-dot"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg></span>';
        catName = "Todos";
      }
      pill.innerHTML = iconHtml + '<span class="pill-title">' + catName + '</span>';
      pill._cat = cat;
      pill._activate = function(){
        rt = cat;
        closeLiveCategoriesBar();
        hn("live");
        wn(!1);
        showCategoryLoading(cat.name);
        window.__categoryLoading = !0;
        var targetId = cat.id;
        gt(cat, function(){
          window.__categoryLoading = !1;
          if(rt && rt.id === targetId){
            Qa();
            Ja();
            if(z.length) St(0, !0);
            if(De.length) Fe(De[0]);
          }
        });
      };
      pill._onMove = function(dir){
        if("left" === dir){
          if(cIdx > 0 && pills[cIdx - 1]){
            layoutLiveCategoryWindow(liveCatsDrawer, pills, cIdx - 1);
            Fe(pills[cIdx - 1]);
            return !0;
          }
          return Ee[0] && Fe(Ee[0]), !0;
        }
        if("right" === dir){
          if(cIdx < pills.length - 1 && pills[cIdx + 1]){
            layoutLiveCategoryWindow(liveCatsDrawer, pills, cIdx + 1);
            Fe(pills[cIdx + 1]);
            return !0;
          }
          return !0;
        }
        if("up" === dir){
          return liveBtnCats && Fe(liveBtnCats), !0;
        }
        return !1;
      };
      liveCatsDrawer.appendChild(pill);
      pills.push(pill);
    })(cats[c], c);
  }
  if(pills.length){
    var sel = pills.filter(function(p){ return p.classList.contains("is-selected"); })[0] || pills[0];
    var selIdx = pills.indexOf(sel);
    if(selIdx < 0) selIdx = 0;
    layoutLiveCategoryWindow(liveCatsDrawer, pills, selIdx);
    if(sel) Fe(sel);
  }
}

function layoutLiveCategoryWindow(drawer, pills, focusIdx){
  if(!drawer || !pills || !pills.length) return;
  var maxW = (drawer.clientWidth || 1280) - 28;
  var gap = 12;
  var i;
  // Reset styles to measure natural widths
  for(i = 0; i < pills.length; i++){
    pills[i].style.display = "inline-flex";
    pills[i].style.flex = "0 0 auto";
    pills[i].style.webkitBoxFlex = "0";
    pills[i].style.justifyContent = "center";
    pills[i].style.marginRight = gap + "px";
  }
  var widths = [];
  for(i = 0; i < pills.length; i++){
    widths.push(pills[i].offsetWidth || 120);
  }
  var start = drawer._winStart || 0;
  if(focusIdx < start) start = focusIdx;
  if(start >= pills.length) start = 0;

  // Compute how many whole pills fit from `start`
  function fitFrom(s){
    var sum = 0, e = s;
    for(var k = s; k < widths.length; k++){
      var add = widths[k] + (k > s ? gap : 0);
      if(k > s && sum + add > maxW) break;
      sum += add;
      e = k;
    }
    return e;
  }
  var end = fitFrom(start);
  while(focusIdx > end && start < focusIdx){
    start++;
    end = fitFrom(start);
  }
  drawer._winStart = start;
  drawer._visibleFirst = pills[start] || null;
  drawer.scrollLeft = 0;

  for(i = 0; i < pills.length; i++){
    if(i >= start && i <= end){
      pills[i].style.display = "inline-flex";
      pills[i].style.flex = "1 0 auto";
      pills[i].style.webkitBoxFlex = "1";
      pills[i].style.justifyContent = "center";
      pills[i].style.marginRight = (i === end ? "0px" : gap + "px");
    } else {
      pills[i].style.display = "none";
    }
  }
}

var __lcsKbBuiltMode = null;
var __lcsOpenDeferredTimer = null;

function openLiveChannelSearch(mode){
  isLiveSearchOpen = !0;
  lcsSearchMode = mode || "internal";
  lcsCurrentQuery = "";
  if(!ce){ se || Xa(); }
  if(ce){
    if(!ce.classList.contains("is-active")) wn(false, true);
    ce.classList.add("is-inline-search");
    if(__lcsKbBuiltMode !== lcsSearchNumeric || !lcsKeys.length){
      renderInlineChannelSearchKeyboard();
    }
    var qBox = r("pc-is-query-text");
    if(qBox){
      qBox.textContent = "Buscar canal...";
      qBox.style.color = "#94a3b8";
    }
    var firstKey = lcsKeys[0] || r("pc-is-back");
    if(firstKey) Fe(firstKey, true);
  }

  if(__lcsOpenDeferredTimer){
    clearTimeout(__lcsOpenDeferredTimer);
    __lcsOpenDeferredTimer = null;
  }
  __lcsOpenDeferredTimer = setTimeout(function(){
    __lcsOpenDeferredTimer = null;
    if(!isLiveSearchOpen) return;
    if(!lcsCurrentQuery){
      var resList = r("pc-is-results");
      if(resList){
        o(resList);
        lcsResultItems = [];
        resList.appendChild(n("div", "lcs-empty-hint", "Escribe en el teclado para buscar canales en vivo…"));
      }
    }
    var idx = getOrBuildLiveSearchIndex();
    if(isLiveSearchOpen && !lcsCurrentQuery){
      updatePcMeta("Buscar", idx.length, !1);
    }
    if(!window.__masterChannelPool || window.__masterChannelPool.length < 30){
      try {
        D("liveChannels", {columnId: 76182}, function(err, res){
          if(res && res.channels && res.channels.length){
            window.__masterChannelPool = res.channels;
            invalidateLiveSearchIndex();
            if(isLiveSearchOpen){
              if(lcsCurrentQuery){
                updateLiveChannelSearchUI(true);
              } else {
                var refreshed = getOrBuildLiveSearchIndex();
                updatePcMeta("Buscar", refreshed.length, !1);
              }
            }
          }
        });
      } catch(e){}
    }
    if(!window.__allSearchPoolLoaded && !window.__allSearchPoolLoading){
      window.__allSearchPoolLoading = true;
      try {
        D("liveChannels", {columnId: "all_search"}, function(err, res){
          window.__allSearchPoolLoading = false;
          if(res && res.channels && res.channels.length){
            window.__allLiveChannels = res.channels;
            window.__allSearchPoolLoaded = true;
            invalidateLiveSearchIndex();
            if(isLiveSearchOpen){
              setTimeout(function(){
                if(!isLiveSearchOpen) return;
                if(lcsCurrentQuery){
                  updateLiveChannelSearchUI(true);
                } else {
                  var refreshed = getOrBuildLiveSearchIndex();
                  updatePcMeta("Buscar", refreshed.length, !1);
                }
              }, 40);
            }
          }
        });
      } catch(e){ window.__allSearchPoolLoading = false; }
    }
  }, 50);
}

function closeLiveChannelSearch(){
  isLiveSearchOpen = !1;
  if(lcsSearchDebounceTimer){
    clearTimeout(lcsSearchDebounceTimer);
    lcsSearchDebounceTimer = null;
  }
  if(ce){
    ce.classList.remove("is-inline-search");
    updatePcMeta(rt ? rt.name : "Todos", z.length, !!window.__categoryLoading);
    var pill = ce.querySelector(".pc-cat-pill.is-search") || ce.querySelector(".pc-cat-pill");
    if(pill) Fe(pill);
    else if(De.length) Fe(De[0]);
    else if(se) Fe(se);
  } else if(se){
    Fe(se);
  }
}

function renderInlineChannelSearchKeyboard(){
  var kb = r("pc-is-keyboard"), actBox = r("pc-is-actions"), backBtn = r("pc-is-back");
  if(!kb) return;
  __lcsKbBuiltMode = lcsSearchNumeric;
  o(kb);
  lcsKeys = [];
  var kbFrag = document.createDocumentFragment();
  var letterRows = [
    ["A","B","C","D","E","F"],
    ["G","H","I","J","K","L"],
    ["M","N","Ñ","O","P","Q"],
    ["R","S","T","U","V","W"],
    ["X","Y","Z"," "]
  ];
  var numberRows = [
    ["1","2","3","4","5","6"],
    ["7","8","9","0","-","."],
    ["/","#","*","+","_",":"],
    ["(",")","&","!","?","@"],
    ["=","~","%"," "]
  ];
  var rows = lcsSearchNumeric ? numberRows : letterRows;
  var rowsGrid = [];
  for(var rIdx = 0; rIdx < rows.length; rIdx++){
    var rowEl = n("div", "pc-is-row");
    var chars = rows[rIdx];
    var rowKeys = [];
    (function(charsInRow, rowI, rArr){
      for(var cIdx = 0; cIdx < charsInRow.length; cIdx++){
        (function(ch, colI){
          var isSpace = (" " === ch);
          var key = n("div", "pc-is-key focusable" + (isSpace ? " space" : ""));
          if(isSpace){
            key.innerHTML = '<svg class="pc-is-space-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1 -1v-4"/></svg>';
          } else {
            key.textContent = ch;
          }
          key._char = ch;
          key._rowI = rowI;
          key._colI = colI;
          key._onFocus = function(){ lcsLastFocusedKey = key; lcsLastKeyCol = colI; };
          key._activate = function(){ lcsCurrentQuery += ch; updateLiveChannelSearchUI(); };
          key._onMove = function(dir){
            lcsLastFocusedKey = key;
            lcsLastKeyCol = colI;
            if("left" === dir){
              if(colI > 0 && rArr[colI - 1]) return Fe(rArr[colI - 1], true), !0;
              return !0;
            }
            if("right" === dir){
              if(colI < charsInRow.length - 1 && rArr[colI + 1]) return Fe(rArr[colI + 1], true), !0;
              if(lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
              return !0;
            }
            if("up" === dir){
              if(rowI > 0 && rowsGrid[rowI - 1]){
                var prevRow = rowsGrid[rowI - 1];
                var targetCol = Math.min(colI, prevRow.length - 1);
                if(prevRow[targetCol]) return Fe(prevRow[targetCol], true), !0;
              }
              if(actBox && actBox.children.length){
                var actTarget = (colI <= 1) ? 0 : ((colI <= 3) ? 1 : 2);
                if(actBox.children[actTarget]) return Fe(actBox.children[actTarget], true), !0;
              }
              return !0;
            }
            if("down" === dir){
              if(rowI < rowsGrid.length - 1 && rowsGrid[rowI + 1]){
                var nextRow = rowsGrid[rowI + 1];
                var targetCol = Math.min(colI, nextRow.length - 1);
                if(nextRow[targetCol]) return Fe(nextRow[targetCol], true), !0;
              }
              return !0;
            }
            return !1;
          };
          rowEl.appendChild(key);
          lcsKeys.push(key);
          rArr.push(key);
        })(charsInRow[cIdx], cIdx);
      }
    })(chars, rIdx, rowKeys);
    rowsGrid.push(rowKeys);
    kbFrag.appendChild(rowEl);
  }
  kb.appendChild(kbFrag);
  if(actBox){
    o(actBox);
    var actList = [
      {cls: "switch", label: lcsSearchNumeric ? "ABC" : "123"},
      {cls: "clear", svg: '<path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/>'},
      {cls: "del", svg: '<path d="M20 6a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-11l-5 -5a1.5 1.5 0 0 1 0 -2l5 -5z"/><path d="M12 10l4 4m0 -4l-4 4"/>'}
    ];
    for(var aIdx = 0; aIdx < actList.length; aIdx++){
      (function(item, idx){
        var btn = n("button", "pc-is-act focusable " + item.cls);
        if(item.svg){
          btn.innerHTML = '<svg class="pc-is-act-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + item.svg + '</svg>';
        } else {
          btn.textContent = item.label;
        }
        btn._onFocus = function(){ lcsLastFocusedKey = btn; };
        btn._activate = function(){
          if("switch" === item.cls){
            lcsSearchNumeric = !lcsSearchNumeric;
            renderInlineChannelSearchKeyboard();
            var swBtn = actBox.querySelector(".pc-is-act.switch");
            if(swBtn) Fe(swBtn, true);
          } else if("clear" === item.cls){
            lcsCurrentQuery = "";
            updateLiveChannelSearchUI(true);
          } else if("del" === item.cls){
            if(lcsCurrentQuery.length > 0){
              lcsCurrentQuery = lcsCurrentQuery.slice(0, -1);
              updateLiveChannelSearchUI(true);
            }
          }
        };
        btn._onMove = function(dir){
          if("left" === dir){
            if(idx > 0 && actBox.children[idx - 1]) return Fe(actBox.children[idx - 1], true), !0;
            return !0;
          }
          if("right" === dir){
            if(idx < actList.length - 1 && actBox.children[idx + 1]) return Fe(actBox.children[idx + 1], true), !0;
            if(lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
            return !0;
          }
          if("down" === dir){
            if(rowsGrid && rowsGrid.length && rowsGrid[0].length){
              var tc = (idx === 0) ? 0 : ((idx === 1) ? 2 : 4);
              return Fe(rowsGrid[0][tc], true), !0;
            }
            return !0;
          }
          if("up" === dir){
            if(backBtn) return Fe(backBtn, true), !0;
            return !0;
          }
          return !1;
        };
        actBox.appendChild(btn);
      })(actList[aIdx], aIdx);
    }
  }
  if(backBtn){
    backBtn._onFocus = function(){ lcsLastFocusedKey = backBtn; };
    backBtn._activate = function(){ closeLiveChannelSearch(); };
    backBtn._onMove = function(dir){
      if("down" === dir && actBox && actBox.children.length) return Fe(actBox.children[0], true), !0;
      if("right" === dir && lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
      if("up" === dir || "left" === dir || "down" === dir || "right" === dir) return !0;
      return !1;
    };
  }
}

var lcsSearchNumeric = false;
var lcsLastKeyCol = 0;

var lcsSearchDebounceTimer = null;
function updateLiveChannelSearchUI(immediate){
  var qBox = r("pc-is-query-text");
  if(qBox){
    if(lcsCurrentQuery && lcsCurrentQuery.length > 0){
      qBox.textContent = lcsCurrentQuery;
      qBox.style.color = "#ffffff";
    } else {
      qBox.textContent = "Buscar canal...";
      qBox.style.color = "#94a3b8";
    }
  }
  if(lcsSearchDebounceTimer){
    clearTimeout(lcsSearchDebounceTimer);
    lcsSearchDebounceTimer = null;
  }
  if(immediate){
    executeLiveChannelSearch(lcsCurrentQuery);
  } else {
    lcsSearchDebounceTimer = setTimeout(function(){
      lcsSearchDebounceTimer = null;
      executeLiveChannelSearch(lcsCurrentQuery);
    }, 80);
  }
}

var __lcsIndexCache = null;
var __lcsIndexSig = "";

function invalidateLiveSearchIndex(){
  __lcsIndexCache = null;
  __lcsIndexSig = "";
}

function getLiveSearchPoolSignature(){
  var catKeys = 0;
  if(window.__categoryChannelsCache){
    for(var ck in window.__categoryChannelsCache){
      if(Object.prototype.hasOwnProperty.call(window.__categoryChannelsCache, ck)) catKeys++;
    }
  }
  return (window.__masterChannelPool ? window.__masterChannelPool.length : 0) + "|" +
    (window.__allLiveChannels ? window.__allLiveChannels.length : 0) + "|" +
    (window.__ESPN_CHANNELS ? window.__ESPN_CHANNELS.length : 0) + "|" +
    (z ? z.length : 0) + "|" + catKeys + "|" + __favVersion;
}

function getOrBuildLiveSearchIndex(){
  var sig = getLiveSearchPoolSignature();
  if(__lcsIndexCache && __lcsIndexSig === sig) return __lcsIndexCache;
  var entries = [];
  var seen = {};
  function add(ch){
    if(!ch || !ch.name || isAdultChannel(ch)) return;
    var normName = c(ch.name).trim();
    if(!normName) return;
    var k = String(ch.channelCode || ch.id || "") + "|" + normName;
    if(!seen[k]){
      seen[k] = true;
      var cleanName = normName.replace(/^\d+[\s\.\-]+/, "").trim();
      var words = cleanName ? cleanName.split(/\s+/) : [];
      var sortKey = buildFastChannelSortKey(ch.name);
      entries.push({
        ch: ch,
        normName: normName,
        cleanName: cleanName,
        words: words,
        sortKey: sortKey
      });
    }
  }
  if(window.__masterChannelPool && window.__masterChannelPool.length){
    for(var i=0; i<window.__masterChannelPool.length; i++) add(window.__masterChannelPool[i]);
  }
  if(window.__allLiveChannels && window.__allLiveChannels.length){
    for(var i=0; i<window.__allLiveChannels.length; i++) add(window.__allLiveChannels[i]);
  }
  if(window.__categoryChannelsCache){
    for(var ck in window.__categoryChannelsCache){
      if(Object.prototype.hasOwnProperty.call(window.__categoryChannelsCache, ck) && Array.isArray(window.__categoryChannelsCache[ck])){
        var cArr = window.__categoryChannelsCache[ck];
        for(var ci=0; ci<cArr.length; ci++) add(cArr[ci]);
      }
    }
  }
  if(window.__ESPN_CHANNELS && window.__ESPN_CHANNELS.length){
    for(var i=0; i<window.__ESPN_CHANNELS.length; i++) add(window.__ESPN_CHANNELS[i]);
  }
  if(z && z.length){
    for(var i=0; i<z.length; i++) add(z[i]);
  }
  var favs = getStoredFavorites();
  for(var i=0; i<favs.length; i++) add(favs[i]);
  entries.sort(function(a, b){
    return a.sortKey < b.sortKey ? -1 : (a.sortKey > b.sortKey ? 1 : 0);
  });
  __lcsIndexCache = entries;
  __lcsIndexSig = sig;
  return entries;
}

function getSearchChannelPool(){
  var idx = getOrBuildLiveSearchIndex();
  var pool = new Array(idx.length);
  for(var i=0; i<idx.length; i++) pool[i] = idx[i].ch;
  return pool;
}

function executeLiveChannelSearch(rawQuery){
  var resList = r("pc-is-results");
  if(!resList) return;
  o(resList);
  lcsResultItems = [];

  var q = c(rawQuery || "").trim();
  var index = getOrBuildLiveSearchIndex();

  if(!q){
    updatePcMeta("Buscar", index.length, !1);
    var hint = n("div", "lcs-empty-hint", "Escribe en el teclado para buscar canales en vivo…");
    resList.appendChild(hint);
    return;
  }

  var tier1 = [];
  var tier2 = [];
  var tier3 = [];

  for(var i=0; i<index.length; i++){
    var entry = index[i];
    if(entry.cleanName.indexOf(q) === 0 || entry.normName.indexOf(q) === 0){
      tier1.push(entry.ch);
    } else {
      var wordMatch = false;
      var words = entry.words;
      for(var w=1; w<words.length; w++){
        if(words[w].indexOf(q) === 0){
          wordMatch = true;
          break;
        }
      }
      if(wordMatch){
        tier2.push(entry.ch);
      } else if(entry.normName.indexOf(q) !== -1){
        tier3.push(entry.ch);
      }
    }
  }

  var matches = tier1.concat(tier2, tier3);

  updatePcMeta("Buscar", matches.length, !1);

  if(!matches.length){
    var noRes = n("div", "lcs-empty-hint", 'No se encontraron canales para "' + rawQuery + '"');
    resList.appendChild(noRes);
    return;
  }

  var renderLimit = Math.min(matches.length, 60);
  var resFrag = document.createDocumentFragment();
  for(var m=0; m<renderLimit; m++){
    (function(matchCh, mIdx){
      var item = n("div", "lcs-item focusable");
      item._resIdx = mIdx;
      var num = n("div", "lcs-item-num", d(matchCh.index || mIdx + 1));
      item.appendChild(num);
      if(matchCh.logo){
        var logoImg = n("img", "lcs-item-logo");
        logoImg.alt = "";
        if(0 === String(matchCh.logo).indexOf("media/")){
          logoImg.src = matchCh.logo;
          logoImg._loaded = !0;
        } else {
          logoImg._realSrc = matchCh.logo;
          item._logoImg = logoImg;
          if(mIdx < 12){
            logoImg._loaded = !0;
            logoImg.onerror = function(){ this.style.display = "none"; };
            logoImg.src = matchCh.logo;
          }
        }
        item.appendChild(logoImg);
      } else {
        var logoPh = n("div", "lcs-item-logo-placeholder", "📺");
        item.appendChild(logoPh);
      }
      var nameEl = n("div", "lcs-item-name", matchCh.name);
      item.appendChild(nameEl);
      if(matchCh.categoryName){
        var catEl = n("div", "lcs-item-cat", matchCh.categoryName);
        item.appendChild(catEl);
      }
      if(isChannelFavorite(matchCh)){
        var favEl = n("div", "lcs-item-cat", "⭐ Favorito");
        favEl.style.color = "#fbbf24";
        item.appendChild(favEl);
      }

      item._activate = function(){
        playLiveSearchChannel(matchCh, item);
      };

      item._onMove = function(dir){
        if("left" === dir){
          var actEl = r("pc-is-actions");
          var returnKey = lcsLastFocusedKey || lcsKeys[0] || (actEl && actEl.children[0]) || r("pc-is-back");
          if(returnKey) Fe(returnKey, true);
          return !0;
        }
        if("right" === dir){
          Sn();
          return !0;
        }
        if("up" === dir){
          if(mIdx > 0 && lcsResultItems[mIdx - 1]){
            Fe(lcsResultItems[mIdx - 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx - 1]);
            return !0;
          }
          return !0;
        }
        if("down" === dir){
          if(mIdx < lcsResultItems.length - 1 && lcsResultItems[mIdx + 1]){
            Fe(lcsResultItems[mIdx + 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx + 1]);
            return !0;
          }
          return !0;
        }
        return !1;
      };

      resFrag.appendChild(item);
      lcsResultItems.push(item);
    })(matches[m], m);
  }
  resList.appendChild(resFrag);
}

function scrollSearchItemIntoView(el){
  if(!el) return;
  var p = el.parentNode;
  if(!p) return;
  var top = el.offsetTop, h = el.offsetHeight;
  if(top < p.scrollTop + 40){
    p.scrollTop = Math.max(0, top - 60);
  }else if(top + h > p.scrollTop + p.clientHeight - 40){
    p.scrollTop = top + h - p.clientHeight + 60;
  }
  if(void 0 !== el._resIdx && lcsResultItems.length){
    var sI = Math.max(0, el._resIdx - 4);
    var eI = Math.min(lcsResultItems.length - 1, el._resIdx + 10);
    for(var i = sI; i <= eI; i++){
      var rIt = lcsResultItems[i];
      if(rIt && rIt._logoImg && rIt._logoImg._realSrc && !rIt._logoImg._loaded){
        (function(im){
          im._loaded = !0;
          im.onerror = function(){ this.style.display = "none"; };
          im.src = im._realSrc;
        })(rIt._logoImg);
      }
    }
  }
}

function playLiveSearchChannel(ch, clickedItem){
  var foundIdx = -1;
  for(var i=0; i<z.length; i++){
    if((z[i].channelCode && ch.channelCode && z[i].channelCode === ch.channelCode) || (z[i].id && ch.id && z[i].id === ch.id) || (z[i].name && ch.name && z[i].name === ch.name)){
      foundIdx = i;
      break;
    }
  }
  if(foundIdx < 0){
    z.unshift(ch);
    foundIdx = 0;
  }
  ke.channel = foundIdx;
  if("player" !== ke.screen){
    hn("live");
  }
  St(foundIdx, !0);
  bn();
  for(var rIdx = 0; rIdx < lcsResultItems.length; rIdx++){
    if(lcsResultItems[rIdx]) lcsResultItems[rIdx].classList.toggle("is-current", lcsResultItems[rIdx] === clickedItem);
  }
  if(clickedItem) Fe(clickedItem, true);
}

function xn(){
  var e,t;
  if(i()){a();return;}
  document.addEventListener("keydown",function(e){__lastNavInputTs=Date.now();var kc=e.keyCode||e.which;if(461===kc||10009===kc||27===kc||8===kc||"Back"===e.key||"GoBack"===e.key){window.__xeBackKeyDownTs=Date.now();}$e(e);},!1);
  document.addEventListener("keyup",function(e){var kc=e.keyCode||e.which;if(461!==kc&&10009!==kc&&"Back"!==e.key&&"GoBack"!==e.key)return;if(window.__xeBackKeyDownTs&&(Date.now()-window.__xeBackKeyDownTs)<1500){window.__xeBackKeyDownTs=0;return;}$e(e);},!1);
  window.addEventListener("popstate",function(){je()},!1);
  document.addEventListener("click",function(e){var t=s(e.target,".focusable");t&&(Fe(t,!0),t._activate&&t._activate())});
  window.__splashScreenVisible=true;
  try{
    var cachedCat=loadCachedCatalog();
    if(cachedCat&&cachedCat.length){
      M(cachedCat,"cache",!0);
    }
  }catch(e){console.warn("[Catalog cache load err]",e);}
  try{Xe();__xeSplash.mark("ui");}catch(e){console.error("[Xe err]",e);__xeSplash.mark("ui");}
  try{F();}catch(e){console.error("[F err]",e);}
  try{bt();}catch(e){console.error("[bt err]",e);}
  setInterval(function(){i()&&(dn(),ht(),a())},15e3);
  try{var _otaTag="";try{var _bs=JSON.parse(localStorage.getItem("xuper.ota.boot_state")||"{}");if(_bs&&Number(_bs.rev)>1)_otaTag=" · OTA "+_bs.rev;}catch(_){}var _verTxt="v3.1.3"+_otaTag;var _wv=document.querySelector(".welcome-version");if(_wv)_wv.textContent=_verTxt;var _sp=document.querySelector("#splash-screen .splash-title");if(_sp)_sp.textContent="Xuper Eclectic "+_verTxt;var _ob=document.getElementById("xe-ota-debug-badge");if(_ob&&!/ota\d+/i.test(_ob.textContent||""))_ob.textContent=_verTxt;}catch(_){}
  window.__xuper={version:"v3.1.3",state:ke,vod:u,channels:z,api:g,portal:y,service:D,refreshPortal:N,reloadVod:F,skipWelcome:Xe,show:function(e){"home"===e?Xe():"detail"===e?At(u[0]):"search"===e?zt():"settings"===e?Jt():"player"===e?hn("live"):ze(e)},selectTab:function(e){Xe(),Ze(e,!0)},openDetail:function(e){At(u[e]||u[0])},openSearch:zt,openSettings:Jt,openHistory:openHistoryManager,historyManager:{open:openHistoryManager,render:renderHistoryManager},openPlayer:function(e,t){hn(e||"live",u[t]||null)},playVipVod:function(item){if(!item)return;item.audience="adult";ke.vipLiveList=null;ke.vipLiveIndex=0;window.__xeVipPlaying=true;var spVip=r("screen-player");if(spVip){spVip.classList.remove("is-mini");spVip.classList.remove("is-live-preview");}if(document.body)document.body.classList.remove("xe-live-preview-active");syncVodStageLayout(!1);hn("vod",item);ke.playerReturn={screen:"vip"};},playVipLive:function(ch,list,idx){if(!ch)return;ch.audience="adult";ke.vipLiveList=Array.isArray(list)&&list.length?list:[ch];ke.vipLiveIndex=typeof idx==="number"&&idx>=0?idx:0;window.__xeVipPlaying=true;hn("live",null,null,ch);ke.playerReturn={screen:"vip"};},tuneVipLiveIndex:function(idx){if(!ke.vipLiveList||!ke.vipLiveList.length)return;var i=Math.max(0,Math.min(ke.vipLiveList.length-1,Number(idx)||0));ke.vipLiveIndex=i;ke.vipLiveChannel=ke.vipLiveList[i];if(ke.vipLiveChannel)ke.vipLiveChannel.audience="adult";bn();yn(ke.vipLiveChannel,!0);pi();},focus:function(e){var t="string"==typeof e?document.querySelector(e):e;t&&Fe(t)},key:function(e){$e({keyCode:e,preventDefault:function(){}})},search:function(e){zt(),jt(e)},settingsPanel:function(e){Jt(),Kt(e,!0)}};
  (function(){
    var e=String(location.search||"").replace(/^\?/,"");
    if(!e)return;
    for(var t={},i=e.split("&"),a=0;a<i.length;a++)if(i[a]){var n=i[a].split("=");t[decodeURIComponent(n[0])]=decodeURIComponent(n.slice(1).join("=")||"")}
    if(void 0!==t.ch){var r=parseInt(t.ch,10)||0;ke.channel=Math.max(0,Math.min(z.length-1,r))}
    var o=t.screen||"home";
    if("welcome"===o)return;
    Xe();
    void 0!==t.tab?Ze(parseInt(t.tab,10)||0,!0):(Ze(0,!1),Fe(X));
    "filter"===o?openFilterScreen():"detail"===o?At(u[parseInt(t.vod,10)||0]):"search"===o?(zt(),t.q&&jt(t.q)):"settings"===o?(Jt(),void 0!==t.panel&&Kt(parseInt(t.panel,10)||0,!0)):"player"===o&&(hn("vod"===t.mode?"vod":"live",u[parseInt(t.vod,10)||0]),"1"===t.channels&&wn());
    if(t.focus){var l=document.querySelector(t.focus);l&&Fe(l)}
  })();
  function scheduleStartupLivePreview(waitMs){
    if(window.__xeStartupPreviewTimer){
      clearTimeout(window.__xeStartupPreviewTimer);
      window.__xeStartupPreviewTimer=null;
    }
    var delay=typeof waitMs==="number"?waitMs:900;
    window.__xeStartupPreviewTimer=setTimeout(function(){
      window.__xeStartupPreviewTimer=null;
      if(window.__splashScreenVisible)return;
      if(window.XuperTgAuth&&window.XuperTgAuth.isActive&&window.XuperTgAuth.isActive())return;
      if("home"!==ke.screen||0!==ke.tab)return;
      var idleMs=Date.now()-(typeof __lastNavInputTs==="number"?__lastNavInputTs:0);
      if(idleMs<1100){
        scheduleStartupLivePreview(Math.max(350,1150-idleMs));
        return;
      }
      if(!window.__xeLastChRestored){restoreSavedLiveChannel();if(z.length){Ct(!1);syncPreviewChrome();}}
      if(z[ke.channel])mt(z[ke.channel]);
    },delay);
  }
  function scheduleDeferredTgServices(){
    if(window.__xeDeferredTgTimer){
      clearTimeout(window.__xeDeferredTgTimer);
      window.__xeDeferredTgTimer=null;
    }
    window.__xeDeferredTgTimer=setTimeout(function checkTgIdle(){
      window.__xeDeferredTgTimer=null;
      if(window.__splashScreenVisible)return;
      var idleMs=Date.now()-(typeof __lastNavInputTs==="number"?__lastNavInputTs:0);
      if(idleMs<1500){
        window.__xeDeferredTgTimer=setTimeout(checkTgIdle,1200);
        return;
      }
      if(window.XuperTgAuth&&typeof window.XuperTgAuth.startBackgroundServices==="function"){
        window.XuperTgAuth.startBackgroundServices(function(reason){
          try{ht(!1);dn();}catch(_){}
          window.XuperTgAuth.openLoginScreen(function(){
            completeAppStartup();
          },reason);
        });
      }
    },4500);
  }
  function completeAppStartup(){
    try{
      if(!window.__xeLastChRestored&&z.length){restoreSavedLiveChannel();Ct(!1);syncPreviewChrome();}
      if(Me.length&&Me[0]){
        Fe(Me[0]);
      }else if(X){
        Fe(X);
      }else if(Ee.length&&Ee[0]){
        Fe(Ee[0]);
      }
      __lastNavInputTs=0;
      var dismissSplash=function(){
        window.__splashScreenVisible=false;
        var splash=document.getElementById("splash-screen");
        if(splash&&"none"!==splash.style.display){
          splash.classList.add("is-hidden");
          setTimeout(function(){
            splash.style.display="none";
          },320);
        }
        scheduleStartupLivePreview(900);
        scheduleDeferredTgServices();
      };
      if(typeof window.requestAnimationFrame==="function"){
        var dismissed=false;
        var safeDismiss=function(){if(!dismissed){dismissed=true;dismissSplash();}};
        window.requestAnimationFrame(function(){
          window.requestAnimationFrame(safeDismiss);
        });
        setTimeout(safeDismiss,120);
      }else{
        setTimeout(dismissSplash,32);
      }
    }catch(err){
      console.error("[Splash dismiss error]",err);
      window.__splashScreenVisible=false;
    }
  }
  setTimeout(function(){
    if(window.XuperTgAuth&&typeof window.XuperTgAuth.isSignedIn==="function"&&!window.XuperTgAuth.isSignedIn()){
      __xeSplash.forceFinish();
      try{ht(!1);dn();}catch(_){}
      window.XuperTgAuth.openLoginScreen(function(){
        completeAppStartup();
      });
      return;
    }
    __xeSplash.init(function(){
      completeAppStartup();
    }, 3800);
  },120);
}function _n(){dn(),Wt()}window.addEventListener("beforeunload",_n),window.addEventListener("unload",_n),document.addEventListener("visibilitychange",function(){if(document.hidden){if(pe&&!pe.paused&&!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())){try{pe.pause()}catch(e){}}}else{if(pe&&pe.paused&&"player"===ke.screen&&pe.src&&!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())){try{var p=pe.play();p&&p.catch&&p.catch(function(){})}catch(e){}}}}),"loading"===document.readyState?document.addEventListener("DOMContentLoaded",xn):xn()}();