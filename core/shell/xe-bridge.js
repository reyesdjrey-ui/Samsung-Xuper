/**
 * Xuper Eclectic - Tizen Bridge
 * Proporciona autoescalado universal (1366x768 hasta 4K),
 * mapeo de teclas de control remoto Tizen y puente directo con CactusDirect
 * con fallbacks locales pre-empaquetados para máxima resiliencia.
 */
(function (w, d) {
  'use strict';
  var channelCache = Object.create(null);

  // 1. Auto-escalador de resolución universal (1366x768, 720p, 1080p, 4K)
  function fitResolution() {
    try {
      var sw = w.innerWidth || (d.documentElement && d.documentElement.clientWidth) || 1920;
      var sh = w.innerHeight || (d.documentElement && d.documentElement.clientHeight) || 1080;
      var app = d.getElementById('app');
      if (!app) return;

      if (sw !== 1920 || sh !== 1080) {
        var scaleX = sw / 1920;
        var scaleY = sh / 1080;
        var scale = Math.min(scaleX, scaleY);
        app.style.transform = 'scale(' + scale + ')';
        app.style.transformOrigin = '0 0';
        app.style.position = 'absolute';
        app.style.left = Math.max(0, (sw - 1920 * scale) / 2) + 'px';
        app.style.top = Math.max(0, (sh - 1080 * scale) / 2) + 'px';
      } else {
        app.style.transform = '';
        app.style.position = 'relative';
        app.style.left = '0px';
        app.style.top = '0px';
      }
    } catch (e) {
      console.warn('[fitResolution err]', e);
    }
  }

  w.addEventListener('resize', fitResolution);
  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', fitResolution);
  } else {
    fitResolution();
  }

  // 2. Registro de teclas de control remoto Samsung Tizen (completo 25 teclas)
  function registerTizenKeys() {
    try {
      if (w.tizen && w.tizen.tvinputdevice) {
        var keys = [
          'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaFastForward',
          'MediaRewind', 'MediaStop', 'ChannelUp', 'ChannelDown', 'Info',
          'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue',
          '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'
        ];
        for (var i = 0; i < keys.length; i++) {
          try {
            w.tizen.tvinputdevice.registerKey(keys[i]);
          } catch (e) {}
        }
      }
    } catch (e) {}
  }
  registerTizenKeys();

  // 3. Limpieza de localStorage anterior para evitar bloqueos de flash/CPU
  try {
    ['xuper.cached_channels', 'xuper.cached_home_featured', 'xuper.cached_home_movies', 'xuper.cached_home_series', 'xuper.cached_home_anime', 'xuper.cached_home_kids', 'xuper.cached_home_free', 'xuper_Fatal_Errors'].forEach(function(k) {
      w.localStorage.removeItem(k);
    });
  } catch (e) {}

  // Memoria RAM exclusivamente para caché sin bloquear flash/CPU al arranque:
  // - Canales en vivo: 7 días (1 semana)
  // - Películas, series y categorías: hasta las 00:00 (medianoche local del país de la TV)
  var CHANNEL_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  var channelCacheTs = 0;
  var masterRefreshInflight = null;
  var homeCache = {};
  var homeCacheDay = "";
  var itemAudioCache = {};
  var itemAudioKeys = [];
  var itemSubtitleCache = {};
  var liveChannelsCache = {};
  var liveChannelsCacheTs = {};
  var lastActiveTs = Date.now();

  function getLocalDayStamp() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (day < 10 ? "0" + day : day);
  }

  function isLicenseValid(list) {
    if (!Array.isArray(list) || !list.length || !list[0] || !list[0].license) return false;
    var m = /[?&]expired=(\d+)/.exec(String(list[0].license));
    if (!m) return true;
    var expSec = Number(m[1]);
    if (!expSec) return true;
    return (expSec * 1000) > (Date.now() + 300000);
  }

  function clearAllCaches(includeSessionCheck) {
    channelCache = Object.create(null);
    channelCacheTs = 0;
    masterRefreshInflight = null;
    homeCache = {};
    itemAudioCache = {};
    itemAudioKeys = [];
    itemSubtitleCache = {};
    liveChannelsCache = {};
    liveChannelsCacheTs = {};
    w.__xePortalCache = null;
    w.__xePortalCacheTs = 0;
    w.__xeSharedCanalesArr = null;
    w.__xeSharedCanalesTs = 0;
    w.__xeEpicRawCache = null;
    w.__xeEpicRawCacheTs = 0;
    w.__xeEpicCache = null;
    w.__xeEpicMenuCache = null;
    w.__xeEpic247Cache = null;
    w.__xeEspnUnifiedCache = null;
    if (w.CactusDirect && w.CactusDirect.connect) {
      w.CactusDirect.connect().then(function(c) {
        if (c && c.catalog && c.catalog.clearCache) c.catalog.clearCache();
        if (c && c.stream) c.stream._slbCache = null;
        if (includeSessionCheck && c && c.session) {
          c.session.ensure();
        }
      }).catch(function(){});
    }
  }

  function onAppWakecheck() {
    var now = Date.now();
    if (now - lastActiveTs > 30 * 60 * 1000) {
      clearAllCaches(true);
    }
    lastActiveTs = now;
  }

  d.addEventListener('visibilitychange', function() {
    if (!d.hidden) onAppWakecheck();
  });
  w.addEventListener('focus', onAppWakecheck);
  function getBundledHome(root) {
    try {
      var portal = w.XUPERTV_PORTAL || {};
      var rawItems = portal.items || [];
      if (!rawItems.length) {
        rawItems = portal[root] || [];
      }
      if (!rawItems.length) return [];
      var items = rawItems.filter(function(it) {
        return it && !/er[oó]tic|hentai|18\+/i.test(it.title || '');
      });
      if (root === 'movies' || root === 'pelicula') {
        var m = items.filter(function(it){ return it.kind === 'película' || it.type === 'movie' || (it.category && it.category.indexOf('pelicula') !== -1); });
        return m.length ? m : items;
      }
      if (root === 'series' || root === 'serie') {
        var s = items.filter(function(it){ return it.kind === 'serie' || it.type === 'teleplay' || (it.category && it.category.indexOf('serie') !== -1); });
        return s.length ? s : items;
      }
      if (root === 'anime') {
        var a = items.filter(function(it){ return it.category && it.category.indexOf('anime') !== -1; });
        return a.length ? a : items;
      }
      if (root === 'kids' || root === 'infantil') {
        var k = items.filter(function(it){ return it.category && it.category.indexOf('infantil') !== -1; });
        return k.length ? k : items;
      }
      return items;
    } catch (e) {
      return [];
    }
  }

  function getBundledDetail(contentId) {
    try {
      var portal = w.XUPERTV_PORTAL || {};
      var items = portal.items || [];
      var found = null;
      for (var i = 0; i < items.length; i++) {
        if (String(items[i].id) === String(contentId)) { found = items[i]; break; }
      }
      if (!found && items.length) found = items[0];
      if (!found) return null;
      var isSeries = found.type === 'teleplay' || found.kind === 'serie';
      var episodes = [];
      var seasons = [];
      if (isSeries) {
        seasons = [{ id: String(found.id), number: 1 }];
        for (var ep = 1; ep <= 12; ep++) {
          episodes.push({
            id: String(found.id) + '_' + ep,
            title: 'Capítulo ' + ep,
            name: 'Capítulo ' + ep,
            number: ep,
            duration: '45:00',
            quality: 'HD',
            description: found.synopsis || ''
          });
        }
      }
      return {
        item: {
          id: String(found.id),
          title: found.title || found.name || '',
          score: found.score || '—',
          year: found.year || '—',
          duration: found.duration || '01:45:00',
          genres: found.genres || [],
          director: found.director || '',
          actors: found.actors || '',
          synopsis: found.synopsis || '',
          poster: found.poster || found.landscape,
          landscape: found.landscape || found.poster,
          backdrop: found.backdrop || found.landscape || found.poster,
          type: isSeries ? 'teleplay' : 'movie',
          alias: found.alias || '',
          country: found.country || '',
          releaseDate: found.releaseDate || found.year || '',
          audio: found.audio || (/bra[sz]il|portug/i.test((found.country || '') + ' ' + (found.title || '')) ? 'Portugués' : ''),
          portal: true
        },
        episodes: episodes,
        seasons: seasons
      };
    } catch(e) {
      return null;
    }
  }

  var isAdultChannel = function(c) {
    if (!c) return false;
    var s = ((c.name || '') + ' ' + (c.channelCode || '')).toLowerCase();
    if (s.indexOf('adult swim') !== -1) return false;
    return /18\+|\+18|xxx|playboy|venus|hustler|sextreme|penthouse|redlight|brazzers|dorcel|tokyo hot|heyzo|carib|1pon|nyokei|cr_sexy/i.test(s);
  };

  function normalizePortalChannelList(list, seenCodes) {
    var out = [];
    var seen = seenCodes || {};
    for (var i = 0; i < (list || []).length; i++) {
      var c = list[i];
      if (!c || isAdultChannel(c) || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
      if (c.channelCode && seen[c.channelCode]) continue;
      if (c.channelCode) seen[c.channelCode] = true;
      channelCache[c.channelCode] = c;
      out.push({
        channelCode: c.channelCode,
        index: c.channelNumber || (out.length + 1),
        name: c.name,
        logo: c.posterUrl || (c.posterList && c.posterList[0] && c.posterList[0].fileUrl) || '',
        uhd: /fhd|uhd|4k/i.test(c.name || ''),
        fav: false,
        now: 'En vivo',
        next: '',
        time: '',
        liveAddressList: c.liveAddressList,
        _hasValidLic: isLicenseValid(c.liveAddressList)
      });
    }
    return out;
  }

  function fetchAllLiveColumnPages(client, columnId) {
    var collected = [];
    var pageSize = 3000;
    function step(pageNum) {
      return client.live.getLiveData({ columnId: columnId, pageNum: pageNum, pageSize: pageSize }).then(function (res) {
        var list = (res && res.channelList) || [];
        var total = Number((res && res.channelListTotalSize) || 0);
        for (var i = 0; i < list.length; i++) collected.push(list[i]);
        if (total > collected.length && list.length > 0 && pageNum < 10) {
          return step(pageNum + 1);
        }
        return collected;
      });
    }
    return step(1);
  }

  function refreshMasterChannelCache(client, force) {
    if (!client || !client.live) return Promise.resolve([]);
    var now = Date.now();
    if (!force && liveChannelsReal[76182] && channelCacheTs > 0 && (now - channelCacheTs) < CHANNEL_CACHE_TTL && liveChannelsCache[76182] && liveChannelsCache[76182].length) {
      return Promise.resolve(liveChannelsCache[76182]);
    }
    if (masterRefreshInflight) return masterRefreshInflight;
    masterRefreshInflight = fetchAllLiveColumnPages(client, 76182).then(function (list) {
      masterRefreshInflight = null;
      var chs = normalizePortalChannelList(list);
      if (chs.length > 0) {
        liveChannelsCache[76182] = chs;
        liveChannelsCacheTs[76182] = Date.now();
        liveChannelsReal[76182] = true;
        channelCacheTs = Date.now();
      }
      return chs;
    }).catch(function (err) {
      masterRefreshInflight = null;
      throw err;
    });
    return masterRefreshInflight;
  }

  var liveChannelsReal = {};

  function getBundledChannels() {
    if (w.__BUNDLED_CHANNELS && w.__BUNDLED_CHANNELS.length > 0) {
      if (!w.__BUNDLED_FILTERED) {
        w.__BUNDLED_FILTERED = w.__BUNDLED_CHANNELS.filter(function(c) {
          return !isAdultChannel(c);
        });
      }
      return w.__BUNDLED_FILTERED;
    }
    var names = [
      "Canal de Películas HD", "Acción & Cine", "Series Estelares",
      "Deportes en Vivo", "Kids Animación", "Cine Clásico",
      "Mundo Documental", "Música & Hits", "Noticias 24h",
      "Comedia Internacional", "Anime Total", "Canal Familia"
    ];
    var chs = [];
    for (var i = 0; i < names.length; i++) {
      chs.push({
        channelCode: "ch_" + (i + 1),
        index: i + 1,
        name: names[i],
        logo: "",
        uhd: i % 2 === 0,
        fav: i < 3,
        now: "Transmisión en directo",
        next: "Programación habitual",
        time: "En emisión",
        liveAddressList: []
      });
    }
    return chs;
  }

  try {
    var initChs = getBundledChannels();
    if (initChs && initChs.length) {
      // Precargar solo el mapa de emergencia por channelCode sin envenenar el cache TTL de 76182 (Todos)
      for (var ci = 0; ci < initChs.length; ci++) {
        if (initChs[ci] && initChs[ci].channelCode) {
          channelCache[initChs[ci].channelCode] = initChs[ci];
        }
      }
    }
  } catch(e) {}

  var COUNTRY_S1_PAIR_MAP = {
    76188: [{ id: 76188, name: 'Colombia', countryFolder: 'Colombia' }],
    76191: [{ id: 76191, name: 'España', countryFolder: 'España' }],
    76197: [{ id: 76197, name: 'México', countryFolder: 'México' }],
    76190: [{ id: 76190, name: 'Ecuador', countryFolder: 'Ecuador' }],
    76207: [{ id: 76207, name: 'Chile', countryFolder: 'Chile' }],
    76187: [{ id: 76187, name: 'Perú', countryFolder: 'Perú' }],
    76202: [{ id: 76202, name: 'Bolivia', countryFolder: 'Bolivia' }],
    76194: [{ id: 76194, name: 'Estados Unidos', countryFolder: 'USA' }]
  };

  function getSecondaryLiveCategories() {
    return [
      { id: 'm3u_spa', name: 'Lista M3U', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/languages/spa.m3u', isM3u: true },
      { id: 'addons', name: '➕ Addons M3U', isM3u: true }
    ];
  }

  function buildPairedLiveCategories(mainCats) {
    var deportesCode = '';
    var i, mc;
    if (Array.isArray(mainCats)) {
      for (i = 0; i < mainCats.length; i++) {
        mc = mainCats[i];
        if (mc && Number(mc.id != null ? mc.id : mc.columnId) === 76206 && mc.code) {
          deportesCode = mc.code;
          break;
        }
      }
    }
    var out = [
      { id: 76182, name: 'Todos' },
      { id: 'favorites', name: '⭐ Favoritos', isFavorite: true },
      { id: 'epic_events', name: 'Deportes En Vivo', isEpicEvents: true },
      { id: 'espn', name: 'ESPN', isEspn: true },
      { id: 76206, name: 'Deportes', code: deportesCode }
    ];
    var addedColIds = {};
    if (Array.isArray(mainCats)) {
      for (i = 0; i < mainCats.length; i++) {
        mc = mainCats[i];
        if (!mc) continue;
        var colId = Number(mc.id != null ? mc.id : mc.columnId);
        var cName = String(mc.name || mc.title || '').trim();
        if (!colId || !cName) continue;
        if (cName === 'ChannelList' || colId === 76182 || colId === 76206 || /espn/i.test(cName)) continue;
        if (colId === 76208 || /18\+|adult|xxx/i.test(cName)) continue;
        var pairArr = COUNTRY_S1_PAIR_MAP[colId];
        var catEntry = {
          id: mc.id != null ? mc.id : mc.columnId,
          name: cName,
          code: mc.code || ''
        };
        if (pairArr && pairArr[0]) {
          if (pairArr[0].countryFolder) catEntry.countryFolder = pairArr[0].countryFolder;
          if (pairArr[0].m3uUrl) catEntry.m3uUrl = pairArr[0].m3uUrl;
          if (pairArr[0].m3uUrls) catEntry.m3uUrls = pairArr[0].m3uUrls;
        }
        out.push(catEntry);
        addedColIds[colId] = true;
      }
    }
    var pairColOrder = [76188, 76191, 76197, 76190, 76207, 76187, 76202, 76194];
    for (var pci = 0; pci < pairColOrder.length; pci++) {
      var cid = pairColOrder[pci];
      if (!addedColIds[cid] && COUNTRY_S1_PAIR_MAP[cid] && COUNTRY_S1_PAIR_MAP[cid][0]) {
        out.push(Object.assign({}, COUNTRY_S1_PAIR_MAP[cid][0]));
        addedColIds[cid] = true;
      }
    }
    return out.concat(getSecondaryLiveCategories());
  }

  function buildDefaultLiveCategories(full) {
    var mainCats = [
      { id: 76188, name: 'Colombia' },
      { id: 76191, name: 'España' },
      { id: 76197, name: 'México' },
      { id: 76190, name: 'Ecuador' },
      { id: 76207, name: 'Chile' },
      { id: 76187, name: 'Perú' },
      { id: 76202, name: 'Bolivia' },
      { id: 76194, name: 'Estados Unidos' },
      { id: 76205, name: 'Cine y Series' }
    ];
    if (full) {
      mainCats.push(
        { id: 79146, name: 'Infantil' },
        { id: 77690, name: 'Venezuela' },
        { id: 76201, name: 'Uruguay' },
        { id: 77688, name: 'Paraguay' },
        { id: 79134, name: 'Honduras' },
        { id: 79145, name: 'El Salvador' },
        { id: 76193, name: 'Noticias' },
        { id: 76183, name: 'Música' },
        { id: 76196, name: 'Cultura' }
      );
    }
    return buildPairedLiveCategories(mainCats);
  }

  // 4. Puente de servicios: Resuelve las llamadas internas de la app mediante CactusDirect nativo
  function serviceCall(method, params, callback) {
    params = params || {};
    callback = callback || function () {};

    if (method === 'ping' || method === 'keepAlive' || method === 'heartbeat') {
      return setTimeout(function () {
        callback(null, { returnValue: true, alive: true });
      }, 0);
    }

    if (method === 'mediaInfo') {
      var cid = String(params.contentId || '');
      var epNum = params.episode ? (Number(params.episode) || 0) : 0;
      var epKey = epNum > 0 ? (cid + ':ep:' + epNum) : '';
      var cachedAudio = itemAudioCache[cid] || '';
      var cachedSubs = (epKey && itemSubtitleCache[epKey] && itemSubtitleCache[epKey].length)
        ? itemSubtitleCache[epKey]
        : (itemSubtitleCache[cid] || []);
      if (!cachedAudio || !cachedSubs.length) {
        var bd = getBundledDetail(cid);
        if (bd && bd.item) {
          if (!cachedAudio && bd.item.audio) cachedAudio = bd.item.audio;
          if (!cachedSubs.length && bd.item.subtitles && bd.item.subtitles.length) cachedSubs = bd.item.subtitles;
        }
      }
      return setTimeout(function() {
        callback(null, {
          returnValue: true,
          name: params.title || '',
          audio: cachedAudio || '',
          subtitles: cachedSubs || [],
          tracks: [],
          duration: 0
        });
      }, 0);
    }

    if (method === 'netdiag') {
      return setTimeout(function() {
        callback(null, {
          returnValue: true,
          hosts: [
            { host: 'api.portal.magis', doh: { ok: true, ips: ['127.0.0.1'] }, system: { ok: true, ips: ['127.0.0.1'] } }
          ],
          layers: { portal: true, session: true, stream: true },
          version: '2.0.5'
        });
      }, 0);
    }

    if (method === 'home') {
      var rootCheck = params.root || 'movies';
      if (homeCache[rootCheck] && homeCache[rootCheck].length > 0) {
        return setTimeout(function () {
          callback(null, { returnValue: true, root: rootCheck, items: homeCache[rootCheck] });
        }, 0);
      }
      if (rootCheck === 'free') {
        var freeBundled = getBundledHome('free');
        homeCache['free'] = freeBundled;
        return setTimeout(function () {
          callback(null, { returnValue: true, root: 'free', items: freeBundled });
        }, 0);
      }
    }

    // =========================================================================
    // M3U Addons & Dynamic Sports LATAM (PlayLatam / Epic+ v7.34 v186 Protocol)
    // =========================================================================
    var EPIC_CRED_KEY = 'xuper_epic_cred_v186';
    var EPIC_ANDROID_SEED_KEY = 'xuper_epic_android_seed_v186';
    var EPIC_PA_STATE_KEY = 'xuper_epic_pa_state_v1';
    var EPIC_VER_STORAGE_KEY = 'xuper_epic_app_ver_code';
    var EPIC_VERSION_CODE = 187;

    function getEpicVersionCode() {
      if (w.__xeEpicVersionCode && w.__xeEpicVersionCode >= EPIC_VERSION_CODE) {
        return w.__xeEpicVersionCode;
      }
      try {
        var savedV = parseInt(w.localStorage && w.localStorage.getItem(EPIC_VER_STORAGE_KEY), 10);
        if (isFinite(savedV) && savedV >= EPIC_VERSION_CODE && savedV < 9999) {
          w.__xeEpicVersionCode = savedV;
          return savedV;
        }
      } catch (_) {}
      w.__xeEpicVersionCode = EPIC_VERSION_CODE;
      return EPIC_VERSION_CODE;
    }

    function updateEpicVersionFromRemote(verObj) {
      if (!verObj || typeof verObj !== 'object') return;
      var c = Math.max(parseInt(verObj.code, 10) || 0, parseInt(verObj.minima, 10) || 0);
      if (isFinite(c) && c > getEpicVersionCode() && c < 9999) {
        w.__xeEpicVersionCode = c;
        try {
          if (w.localStorage) w.localStorage.setItem(EPIC_VER_STORAGE_KEY, String(c));
        } catch (_) {}
      }
    }
    // Boveda binaria compilada en Rust (WASM MVP, 386 bytes) — llave nunca en texto plano
    var EPIC_VAULT_WASM_B64 = 'AGFzbQEAAAABDQNgAAF/YAF/AX9gAAADBAMAAQIFAwEAEQYJAX8BQYCAwAALBzAEBm1lbW9yeQIAC2dldF9idWZfcHRyAAAKdW5zZWFsX2tleQABCHdpcGVfYnVmAAIK9QEDCABBoIDAgAALvgEBA38jgICAgABBEGshAUEAIQICQCAAQbjilMIFRw0AIAFBmIDAgAA2AgwgAUGQgMCAADYCCCABQYiAwIAANgIEIAFBgIDAgAA2AgBBACECA0ACQCACQSBHDQBBICECDAILIAJBoIDAgABqIAJByQBsQdoAaiABIAJBAXZB/P///wdxaigCACACQQdxai0AACIAIAJBA3EiA0EBanYgACADQX9zQQdxdHJzQacBczoAACACQQFqIQIMAAsLIAILKgEBf0FAIQADQAJAIAANAA8LIABB4IDAgABqQQA6AAAgAEEBaiEADAALCwspAQBBgIDAAAsgm51xStkYlqlspC2brDtmVlzbV0U/F4lnSaMonCFtYWo=';
    var __epicVaultKey = '';
    function getEpicLlave() {
      if (__epicVaultKey) return __epicVaultKey;
      try {
        var binStr = (typeof w.atob === 'function') ? w.atob(EPIC_VAULT_WASM_B64) : '';
        if (!binStr) return '';
        var u8 = new Uint8Array(binStr.length);
        for (var bi = 0; bi < binStr.length; bi++) u8[bi] = binStr.charCodeAt(bi) & 0xFF;
        if (typeof w.WebAssembly === 'object' && typeof w.WebAssembly.Module === 'function' && typeof w.WebAssembly.Instance === 'function') {
          var inst = new w.WebAssembly.Instance(new w.WebAssembly.Module(u8));
          var kLen = inst.exports.unseal_key(0x58453138);
          var ptr = inst.exports.get_buf_ptr();
          var view = new Uint8Array(inst.exports.memory.buffer, ptr, kLen);
          var acc = '';
          for (var wi = 0; wi < kLen; wi++) acc += String.fromCharCode(view[wi]);
          inst.exports.wipe_buf();
          if (acc.length === 32) {
            __epicVaultKey = acc;
            return __epicVaultKey;
          }
        }
        // Fallback Tizen 4.0 (Chromium 56 sin WebAssembly): decodifica los 32 bytes enmascarados del segmento de datos del binario
        var off = u8.length - 32;
        var fb = '';
        for (var fi = 0; fi < 32; fi++) {
          var raw = u8[off + fi];
          var rot = (fi & 3) + 1;
          var mask = (((fi * 73) + 0x5A) ^ 0xA7) & 0xFF;
          var dec = (((raw >>> rot) | (raw << (8 - rot))) & 0xFF) ^ mask;
          fb += String.fromCharCode(dec);
        }
        __epicVaultKey = fb;
        return __epicVaultKey;
      } catch (_) {
        return '';
      }
    }
    var EPIC_APK_CERT_SHA256 = '272641302ba4c69e6518b9a620de018f850b5a2553b8d16d5fe7b113a79ba3b9';
    var EPIC_CRED_MAX_AGE_SEC = 150 * 24 * 3600; // 12960000 s (150 dias de vigencia cliente, z6/f8.java:115)
    var EPIC_CRED_TTL_SEC = 180 * 24 * 3600;     // 15552000 s (180 dias dura_dias servidor)
    var EPIC_RENEW_AFTER_SEC = 136 * 24 * 3600;  // Renovar proactivamente 14 dias antes del limite de 150 dias
    var EPIC_REG_BACKOFF_MS = [60000, 300000, 1800000, 21600000]; // 1m, 5m, 30m, 6h (z6/f8.java)
    var EPIC_BLACKLISTED_IDS = { '1fe6d1c6': true, 'a1b2c3d4': true, '4e594e92': true };
    var EPIC_DEVICE_PROFILES = [
      { m: 'SM-A546E', android: '14', build: 'UP1A.231005.007', dpi: 450, fab: 450, sw: 384, sim: 1, letra: '1.00' },
      { m: 'SM-S918B', android: '14', build: 'UP1A.231005.007', dpi: 480, fab: 480, sw: 360, sim: 1, letra: '1.00' },
      { m: 'SM-A346M', android: '13', build: 'TP1A.220624.014', dpi: 450, fab: 450, sw: 384, sim: 1, letra: '1.00' },
      { m: 'SM-A145M', android: '13', build: 'TP1A.220624.014', dpi: 420, fab: 420, sw: 411, sim: 1, letra: '1.00' },
      { m: 'SM-G991B', android: '13', build: 'TP1A.220624.014', dpi: 480, fab: 480, sw: 360, sim: 1, letra: '1.00' },
      { m: 'SM-X200', android: '13', build: 'TP1A.220624.014', dpi: 240, fab: 240, sw: 800, sim: 0, letra: '1.00' },
      { m: '2201117TG', android: '13', build: 'TKQ1.221114.001', dpi: 440, fab: 440, sw: 392, sim: 1, letra: '1.00' },
      { m: '23021RAA2Y', android: '13', build: 'TKQ1.221114.001', dpi: 440, fab: 440, sw: 392, sim: 1, letra: '1.00' },
      { m: '2312DRA50G', android: '14', build: 'UKQ1.231003.002', dpi: 440, fab: 440, sw: 392, sim: 1, letra: '1.00' },
      { m: 'M2101K6G', android: '13', build: 'TKQ1.221013.002', dpi: 440, fab: 440, sw: 392, sim: 1, letra: '1.15' },
      { m: 'moto g54 5G', android: '13', build: 'T3TD33.16-78-2', dpi: 400, fab: 400, sw: 432, sim: 1, letra: '1.00' },
      { m: 'moto g84 5G', android: '14', build: 'U1TC34.22-64-19', dpi: 400, fab: 400, sw: 432, sim: 1, letra: '1.00' },
      { m: 'motorola edge 40', android: '14', build: 'U1TL34.115-16', dpi: 440, fab: 440, sw: 392, sim: 1, letra: '1.00' },
      { m: 'Pixel 7', android: '14', build: 'AP1A.240505.004', dpi: 420, fab: 420, sw: 411, sim: 1, letra: '1.00' },
      { m: 'Pixel 6a', android: '14', build: 'AP2A.240605.024', dpi: 420, fab: 420, sw: 411, sim: 1, letra: '0.90' },
      { m: 'CPH2449', android: '14', build: 'UKQ1.230924.001', dpi: 480, fab: 480, sw: 412, sim: 1, letra: '1.00' }
    ];
    var EPIC_REGISTRAR_URL = 'https://playlatam.site/registrar';
    var EPIC_CANALES_URL = 'https://playlatam.site/canales';
    var EPIC_MENU_URL = 'https://playlatam.site/menu';
    var EPIC_TTL_MS = 20 * 60 * 60 * 1000;
    var EPIC_JSON_TTL_MS = 10 * 60 * 1000;
    var M3U_MEM_CACHE = w.__xeM3uMemCache || (w.__xeM3uMemCache = {});
    var M3U_TTL_MS = 12 * 60 * 60 * 1000;

    function getEpicDeviceProfile() {
      if (w.__xeEpicDevProfile) return w.__xeEpicDevProfile;
      var id = getPortalAparatoId();
      var acc = 0;
      for (var i = 0; i < id.length; i++) {
        acc = ((acc * 31) + id.charCodeAt(i)) >>> 0;
      }
      var base = EPIC_DEVICE_PROFILES[acc % EPIC_DEVICE_PROFILES.length];
      var prof = {
        m: base.m,
        android: base.android,
        build: base.build,
        dpi: base.dpi,
        fab: base.fab,
        sw: base.sw,
        sim: base.sim,
        letra: base.letra,
        red: 'wifi',
        ua: 'Dalvik/2.1.0 (Linux; U; Android ' + base.android + '; ' + base.m + ' Build/' + base.build + ')'
      };
      w.__xeEpicDevProfile = prof;
      return prof;
    }

    function readEpicPaState() {
      if (w.__xeEpicPaState) return w.__xeEpicPaState;
      var st = { d: 0, m: 1 };
      try {
        var raw = w.localStorage && w.localStorage.getItem(EPIC_PA_STATE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed.m === 'number' && parsed.m >= 0) {
            st = { d: 0, m: Math.min(parsed.m, 120) };
          }
        } else {
          var id = getPortalAparatoId();
          var initM = parseInt(id.slice(0, 2), 16) % 3;
          st = { d: 0, m: initM };
          if (w.localStorage) w.localStorage.setItem(EPIC_PA_STATE_KEY, JSON.stringify(st));
        }
      } catch (_) {}
      w.__xeEpicPaState = st;
      return st;
    }

    function bumpEpicPaTouch() {
      var st = readEpicPaState();
      if (st.m < 120) st.m += 1;
      try {
        if (w.localStorage) w.localStorage.setItem(EPIC_PA_STATE_KEY, JSON.stringify(st));
      } catch (_) {}
    }

    // Equivalente a ka.b(Context) + d0.A(Context) en z6/d0.java:550-570:
    // c.t0k1s<sim>b1f1x0.d0m<m>r0.g<0|2>.j0  (g=0 si m<3 [ESPERA], g=2 si m>=3 [DUDA])
    function getEpicPaString() {
      var prof = getEpicDeviceProfile();
      var st = readEpicPaState();
      var gOrd = st.m >= 3 ? 2 : 0;
      return 'c.t0k1s' + prof.sim + 'b1f1x0.d0m' + st.m + 'r0.g' + gOrd + '.j0';
    }

    var ORIG_USER_AGENT = w.__xeOrigUserAgent || (typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '');
    if (!w.__xeOrigUserAgent && ORIG_USER_AGENT) w.__xeOrigUserAgent = ORIG_USER_AGENT;
    var __xeEpicUaPromise = null;
    var __xeCurrentApId = '';

    function rotateEpicApId() {
      __xeCurrentApId = randomHexStr(8);
      w.__xeEpicApId = __xeCurrentApId;
      return __xeCurrentApId;
    }

    function getEpicApId() {
      return __xeCurrentApId || '';
    }

    function isEpicBlockedHost(url) {
      return /playlatam\.site|epictvparaiphone\.top|api\.entrada-sur\.workers\.dev|187\.127\.21\.89|84\.32\.109\.221|85\.121\.177\.8/i.test(String(url || ''));
    }

    function isPlaylatamHost(url) {
      return /playlatam\.site|api\.entrada-sur\.workers\.dev|187\.127\.21\.89|84\.32\.109\.221|85\.121\.177\.8/i.test(String(url || ''));
    }

    function isEpicStreamProxyUrl() {
      return false;
    }

    function extractPerelmanSlugFromUrl(rawUrl) {
      var m = /\/perelman\/([a-zA-Z0-9_-]+?)(?:\.m3u8)?(?:[/?#]|$)/i.exec(String(rawUrl || ''));
      return m ? m[1].toLowerCase() : '';
    }

    function isPortalCredExpired() {
      return !!w.__xePlaylatamAuthBlocked;
    }

    function isPulseraExpired() {
      return isPortalCredExpired();
    }

    function ensureEpicUserAgent() {
      try {
        var curUa = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
        var targetUa = getEpicDeviceProfile().ua;
        if (curUa === targetUa || w.__xeEpicUaApplied === targetUa) {
          return Promise.resolve(true);
        }
        if (w.__xeEpicUaPromise) return w.__xeEpicUaPromise;
        if (w.tizen && w.tizen.websetting && typeof w.tizen.websetting.setUserAgentString === 'function') {
          w.__xeEpicUaPromise = new Promise(function (resolve) {
            var done = false;
            var tm = setTimeout(function () {
              if (!done) { done = true; w.__xeEpicUaPromise = null; resolve(false); }
            }, 1200);
            try {
              w.tizen.websetting.setUserAgentString(targetUa, function () {
                if (!done) { done = true; clearTimeout(tm); w.__xeEpicUaApplied = targetUa; w.__xeEpicUaPromise = null; resolve(true); }
              }, function () {
                if (!done) { done = true; clearTimeout(tm); w.__xeEpicUaPromise = null; resolve(false); }
              });
            } catch (_) {
              if (!done) { done = true; clearTimeout(tm); w.__xeEpicUaPromise = null; resolve(false); }
            }
          });
          return w.__xeEpicUaPromise;
        }
      } catch (_) {}
      return Promise.resolve(false);
    }

    function getEpicTokenCached() {
      return getCachedEpicCred();
    }

    function isTizen3Device() {
      var ua = w.__xeOrigUserAgent || (typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '');
      return /Tizen\s*3\.|AppleWebKit\/538/i.test(ua);
    }

    var PORTAL_MIRRORS = w.__xePortalMirrors || (w.__xePortalMirrors = [
      'https://playlatam.site',
      'https://api.entrada-sur.workers.dev'
    ]);
    var PORTAL_BEST_HOST_KEY = 'xuper.portal_best_host';
    var PORTAL_BEST_HOST_TTL = 30 * 60 * 1000;
    var PORTAL_APARATO_KEY = 'xuper_epic_aparato_id';
    var PORTAL_LEGACY_APARATO_KEY = 'xuper.portal_aparato_id';

    function randomHexStr(len) {
      var out = '';
      for (var i = 0; i < len; i++) {
        out += Math.floor(Math.random() * 16).toString(16);
      }
      return out;
    }

    // Equivalente a fj.o(Context) en z6/fj.java:459-511:
    // inst_id_estable = SHA-256(android_id + "misstreams").substring(0, 8)
    function getPortalAparatoId() {
      if (w.__xePortalAparatoId && !EPIC_BLACKLISTED_IDS[w.__xePortalAparatoId]) {
        return w.__xePortalAparatoId;
      }
      try {
        var saved = w.localStorage && (w.localStorage.getItem(PORTAL_APARATO_KEY) || w.localStorage.getItem(PORTAL_LEGACY_APARATO_KEY));
        if (saved && /^[0-9a-f]{8}$/i.test(saved)) {
          var normSaved = saved.toLowerCase();
          if (!EPIC_BLACKLISTED_IDS[normSaved]) {
            w.__xePortalAparatoId = normSaved;
            try { w.localStorage.setItem(PORTAL_APARATO_KEY, normSaved); } catch (_) {}
            return normSaved;
          }
          try {
            w.localStorage.removeItem(PORTAL_APARATO_KEY);
            w.localStorage.removeItem(PORTAL_LEGACY_APARATO_KEY);
          } catch (_) {}
        }
      } catch (_) {}

      var androidSeed = '';
      try {
        androidSeed = (w.localStorage && w.localStorage.getItem(EPIC_ANDROID_SEED_KEY)) || '';
      } catch (_) {}
      if (!/^[0-9a-f]{16}$/i.test(androidSeed)) {
        var hwSeed = '';
        try {
          if (w.webapis && w.webapis.productinfo && typeof w.webapis.productinfo.getDuid === 'function') {
            hwSeed = String(w.webapis.productinfo.getDuid() || '');
          }
        } catch (_) {}
        if (w.CryptoJS && w.CryptoJS.SHA256) {
          androidSeed = w.CryptoJS.SHA256(hwSeed + ':' + randomHexStr(16) + ':' + Date.now()).toString().toLowerCase().slice(0, 16);
        } else {
          androidSeed = randomHexStr(16);
        }
        try {
          if (w.localStorage) w.localStorage.setItem(EPIC_ANDROID_SEED_KEY, androidSeed);
        } catch (_) {}
      }

      var hex = '';
      if (w.CryptoJS && w.CryptoJS.SHA256) {
        hex = w.CryptoJS.SHA256(androidSeed + 'misstreams').toString().toLowerCase().slice(0, 8);
      } else {
        hex = randomHexStr(8);
      }
      var idGuard = 0;
      while ((!/^[0-9a-f]{8}$/i.test(hex) || EPIC_BLACKLISTED_IDS[hex]) && idGuard++ < 10) {
        hex = randomHexStr(8);
      }
      w.__xePortalAparatoId = hex;
      try {
        if (w.localStorage) w.localStorage.setItem(PORTAL_APARATO_KEY, hex);
      } catch (_) {}
      return hex;
    }

    // Equivalente a ka.b(Context) + z4.a(Context) en z6/ka.java:244-289:
    // fs = HMAC-SHA256(key = X-Llave, msg = "<X-Aparato>|<SHA256_CERT>").slice(0, 10)
    function getEpicFirmaSig(aparatoId) {
      var id = String(aparatoId || getPortalAparatoId()).toLowerCase();
      var msg = id + '|' + EPIC_APK_CERT_SHA256;
      if (w.CryptoJS && typeof w.CryptoJS.HmacSHA256 === 'function') {
        return w.CryptoJS.HmacSHA256(msg, getEpicLlave()).toString().toLowerCase().slice(0, 10);
      }
      if (w.XuperWasm && w.XuperWasm.isReady && w.XuperWasm.isReady()) {
        var wEpicSig = w.XuperWasm.sha256Hex(getEpicLlave() + ':' + msg);
        if (wEpicSig) return wEpicSig.slice(0, 10);
      }
      if (w.CryptoJS && typeof w.CryptoJS.SHA256 === 'function') {
        return w.CryptoJS.SHA256(getEpicLlave() + ':' + msg).toString().toLowerCase().slice(0, 10);
      }
      return '0000000000';
    }

    // Validacion de X-Cred (<8hex>.<X-Aparato>.<desdeSec>.<64hex>) para esta TV (z6/f8.java:88-119)
    function parseEpicCredMeta(credStr, expectedId) {
      if (typeof credStr !== 'string' || credStr.length < 40) return null;
      var parts = credStr.trim().split('.');
      if (parts.length !== 4) return null;
      var devId = parts[1].toLowerCase();
      if (EPIC_BLACKLISTED_IDS[devId]) return null;
      if (expectedId && devId !== String(expectedId).toLowerCase()) return null;
      var desdeSec = parseInt(parts[2], 10);
      if (!isFinite(desdeSec) || desdeSec < 1700000000) return null;
      if (!/^[0-9a-f]{64}$/i.test(parts[3])) return null;
      return {
        cred: credStr.trim(),
        id: devId,
        desdeSec: desdeSec,
        expSec: desdeSec + EPIC_CRED_TTL_SEC
      };
    }

    function getCachedEpicCredObj() {
      var curId = getPortalAparatoId();
      var nowSec = Math.floor(Date.now() / 1000);
      if (w.__xeEpicCredObj && w.__xeEpicCredObj.id === curId && (nowSec - w.__xeEpicCredObj.desdeSec) <= EPIC_CRED_MAX_AGE_SEC) {
        return w.__xeEpicCredObj;
      }
      try {
        var raw = w.localStorage && w.localStorage.getItem(EPIC_CRED_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          var meta = parsed && parseEpicCredMeta(parsed.cred || parsed.credencial, curId);
          if (meta && (nowSec - meta.desdeSec) <= EPIC_CRED_MAX_AGE_SEC) {
            w.__xeEpicCredObj = meta;
            return meta;
          }
          try { w.localStorage.removeItem(EPIC_CRED_KEY); } catch (_) {}
        }
      } catch (_) {}
      return null;
    }

    function getCachedEpicCred() {
      var obj = getCachedEpicCredObj();
      return obj ? obj.cred : '';
    }

    function saveCachedEpicCred(credStr) {
      var curId = getPortalAparatoId();
      var meta = parseEpicCredMeta(credStr, curId);
      if (!meta) return '';
      w.__xeEpicCredObj = meta;
      w.__xePlaylatamAuthBlocked = false;
      try {
        if (w.localStorage) {
          w.localStorage.setItem(EPIC_CRED_KEY, JSON.stringify({
            cred: meta.cred,
            id: meta.id,
            desdeSec: meta.desdeSec,
            expSec: meta.expSec,
            ts: Date.now()
          }));
        }
      } catch (_) {}
      return meta.cred;
    }

    function clearCachedEpicCred() {
      w.__xeEpicCredObj = null;
      try {
        if (w.localStorage) w.localStorage.removeItem(EPIC_CRED_KEY);
      } catch (_) {}
    }

    function resetBackoffIfCredOlderThan6h() {
      try {
        var prevTs = 0;
        var raw = w.localStorage && w.localStorage.getItem(EPIC_CRED_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.ts) prevTs = parsed.ts;
        }
        var ageMs = Date.now() - prevTs;
        if (!prevTs || ageMs < 0 || ageMs >= 21600000) {
          w.__xeEpicRegFailCount = 0;
          w.__xeEpicRegNextAllowedTs = 0;
        }
      } catch (_) {}
    }

    function renewCredOn401(baseHdrs) {
      if (w.__xeEpic401RenewPromise) return w.__xeEpic401RenewPromise;
      resetBackoffIfCredOlderThan6h();
      clearCachedEpicCred();
      w.__xeEpic401RenewPromise = ensureEpicCred(true).then(function () {
        w.__xeEpic401RenewPromise = null;
        return getEpicAccessHeaders(baseHdrs, { ap: getEpicApId() });
      }, function () {
        w.__xeEpic401RenewPromise = null;
        return getEpicAccessHeaders(baseHdrs, { ap: getEpicApId() });
      });
      return w.__xeEpic401RenewPromise;
    }

    // Equivalente a n1.D() en z6/n1.java:175-214:
    // Envia X-Cred O X-Llave (nunca ambas a la vez), siempre con X-Aparato y X-Ap si existe
    function getEpicAccessHeaders(extra, opts) {
      var options = opts || {};
      var h = {};
      if (extra) {
        for (var k in extra) {
          if (Object.prototype.hasOwnProperty.call(extra, k) && extra[k] !== undefined && extra[k] !== null) {
            if (k === 'X-Pulsera' || k === 'X-Pantalla' || k === 'X-Llave' || k === 'X-Cred' || k === 'X-Ap') continue;
            h[k] = extra[k];
          }
        }
      }
      var id = getPortalAparatoId();
      var cred = options.forRegister ? '' : getCachedEpicCred();
      if (cred) {
        h['X-Cred'] = cred;
      } else {
        h['X-Llave'] = getEpicLlave();
      }
      h['X-Aparato'] = id;
      var apVal = options.ap || (options.includeActiveAp ? getEpicApId() : '');
      if (apVal) {
        h['X-Ap'] = String(apVal);
      }
      return h;
    }

    function rotatePortalAparatoId() {
      var prev = w.__xePortalAparatoId || '';
      if (prev) EPIC_BLACKLISTED_IDS[prev] = true;
      var fresh = randomHexStr(8);
      while (EPIC_BLACKLISTED_IDS[fresh]) fresh = randomHexStr(8);
      w.__xePortalAparatoId = fresh;
      w.__xeEpicDevProfile = null;
      w.__xeEpicCredObj = null;
      try {
        if (w.localStorage) {
          w.localStorage.setItem(PORTAL_APARATO_KEY, fresh);
          w.localStorage.removeItem(PORTAL_LEGACY_APARATO_KEY);
          w.localStorage.removeItem(EPIC_CRED_STORAGE_KEY);
        }
      } catch (_) {}
      return fresh;
    }

    // Auto-registro por TV en /registrar con backoff exponencial 1m -> 5m -> 30m -> 6h (z6/f8.java)
    function ensureEpicCred(forceRefresh) {
      var curObj = forceRefresh ? null : getCachedEpicCredObj();
      var nowMs = Date.now();
      var nowSec = Math.floor(nowMs / 1000);
      var nextAllowed = w.__xeEpicRegNextAllowedTs || 0;
      if (curObj) {
        // Renovacion proactiva en segundo plano cuando supera 136 dias (14 dias antes del limite de 150 dias)
        if ((nowSec - curObj.desdeSec) > EPIC_RENEW_AFTER_SEC && !w.__xeEpicRegPromise && nowMs >= nextAllowed) {
          setTimeout(function () { ensureEpicCred(true).catch(function () {}); }, 50);
        }
        return Promise.resolve(curObj.cred);
      }
      if (w.__xeEpicRegPromise) return w.__xeEpicRegPromise;
      if (nowMs < nextAllowed) {
        var fallbackObj = getCachedEpicCredObj();
        return Promise.resolve(fallbackObj ? fallbackObj.cred : '');
      }
      if (typeof w.fetch !== 'function') return Promise.resolve('');

      var runReg = function (rotatedOn401) {
        var regHdrs = getEpicAccessHeaders({
          'Accept': 'application/json'
        }, { forRegister: true });
        return epicFetch(EPIC_REGISTRAR_URL, 'GET', regHdrs, 5000)
          .then(function (j) {
            var rawCred = (j && (j.credencial || j.cred || j.token)) || '';
            var saved = saveCachedEpicCred(rawCred);
            if (saved) {
              w.__xeEpicRegFailCount = 0;
              w.__xeEpicRegNextAllowedTs = 0;
              return saved;
            }
            throw new Error('Credencial invalida en /registrar');
          })
          .catch(function (err) {
            var msg = String((err && err.message) || err || '');
            if (!rotatedOn401 && /401/.test(msg)) {
              rotatePortalAparatoId();
              return runReg(true);
            }
            throw err;
          });
      };

      w.__xeEpicRegPromise = runReg(false)
        .then(function (saved) {
          w.__xeEpicRegPromise = null;
          return saved;
        })
        .catch(function () {
          w.__xeEpicRegPromise = null;
          var failCnt = w.__xeEpicRegFailCount || 0;
          var bIdx = Math.min(failCnt, EPIC_REG_BACKOFF_MS.length - 1);
          w.__xeEpicRegNextAllowedTs = Date.now() + EPIC_REG_BACKOFF_MS[bIdx];
          w.__xeEpicRegFailCount = failCnt + 1;
          var prevObj = getCachedEpicCredObj();
          return prevObj ? prevObj.cred : '';
        });
      return w.__xeEpicRegPromise;
    }

    function ensureEpicMenuHandshake() {
      var now = Date.now();
      if (w.__xeEpicMenuHandshakeTs && (now - w.__xeEpicMenuHandshakeTs) < EPIC_JSON_TTL_MS) {
        return Promise.resolve(true);
      }
      if (w.__xeEpicMenuHandshakePromise) return w.__xeEpicMenuHandshakePromise;
      if (typeof w.fetch !== 'function' || isTizen3Device()) return Promise.resolve(false);
      w.__xeEpicMenuHandshakePromise = ensureEpicCred(false).then(function () {
        var hdrs = getEpicAccessHeaders({ 'Accept': 'application/json' }, { includeActiveAp: true });
        return epicFetch(buildEpicMenuUrl(), 'GET', hdrs, 6000).then(function (menuPayload) {
          w.__xeEpicMenuHandshakePromise = null;
          w.__xeEpicMenuHandshakeTs = Date.now();
          if (menuPayload && typeof menuPayload === 'object') {
            w.__xeEpicLastMenuPayload = menuPayload;
            registerDynamicMirrorsFromPayload(menuPayload);
          }
          return true;
        });
      }).catch(function () {
        w.__xeEpicMenuHandshakePromise = null;
        return false;
      });
      return w.__xeEpicMenuHandshakePromise;
    }

    function ensureEpicAccessHeaders(extra, opts) {
      return ensureEpicUserAgent().then(function () {
        return ensureEpicCred(false);
      }).then(function () {
        return getEpicAccessHeaders(extra, opts);
      });
    }

    function getEpicTimezone() {
      var tz = 'America/Mexico_City';
      try {
        if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
          var resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          if (resolvedTz) tz = resolvedTz;
        }
      } catch (_) {}
      return tz;
    }

    function getEpicPaisCode() {
      var tz = getEpicTimezone();
      if (/Bogota/i.test(tz)) return 'CO';
      if (/Argentina|Buenos_Aires|Cordoba|Mendoza|Rosario/i.test(tz)) return 'AR';
      if (/Lima/i.test(tz)) return 'PE';
      if (/Santiago/i.test(tz)) return 'CL';
      if (/Guayaquil/i.test(tz)) return 'EC';
      if (/Caracas/i.test(tz)) return 'VE';
      if (/Madrid|Ceuta|Canary/i.test(tz)) return 'ES';
      if (/Guatemala/i.test(tz)) return 'GT';
      if (/Montevideo/i.test(tz)) return 'UY';
      if (/Asuncion/i.test(tz)) return 'PY';
      if (/La_Paz/i.test(tz)) return 'BO';
      if (/Santo_Domingo/i.test(tz)) return 'DO';
      if (/Costa_Rica/i.test(tz)) return 'CR';
      if (/Panama/i.test(tz)) return 'PA';
      if (/El_Salvador/i.test(tz)) return 'SV';
      if (/Tegucigalpa/i.test(tz)) return 'HN';
      if (/Managua/i.test(tz)) return 'NI';
      if (/New_York|Chicago|Denver|Los_Angeles|Phoenix/i.test(tz)) return 'US';
      return 'MX';
    }

    function getEpicIdioma() {
      try {
        var lang = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) ? String(navigator.language || navigator.userLanguage) : 'es';
        var code = lang.split(/[-_]/)[0].toLowerCase();
        if (/^[a-z]{2,3}$/.test(code)) return code;
      } catch (_) {}
      return 'es';
    }

    // Equivalente a n1.h(pais, false) en z6/n1.java:560-581
    function buildEpicCanalesUrl(paisApp, devMode) {
      var p = encodeURIComponent(String(paisApp || getEpicPaisCode()));
      var d = devMode ? '1' : '0';
      return EPIC_CANALES_URL + '?pais=1&pais_app=' + p + '&dev=' + d + '&v=' + getEpicVersionCode() + '&recetas=aparte&forma=2';
    }

    // Equivalente a n1.p() + ka.b() en z6/n1.java / z6/ka.smali
    function buildEpicMenuUrl() {
      var id = getPortalAparatoId();
      var fs = getEpicFirmaSig(id);
      var prof = getEpicDeviceProfile();
      var tz = getEpicTimezone();
      var idioma = getEpicIdioma();
      var pa = getEpicPaString();
      return EPIC_MENU_URL +
        '?all=1&recetas=aparte' +
        '&id=' + encodeURIComponent(id) +
        '&v=' + getEpicVersionCode() +
        '&red=' + encodeURIComponent(prof.red) +
        '&m=' + encodeURIComponent(prof.m) +
        '&letra=' + encodeURIComponent(prof.letra) +
        '&dpi=' + prof.dpi +
        '&fab=' + prof.fab +
        '&sw=' + prof.sw +
        '&idioma=' + encodeURIComponent(idioma) +
        '&pa=' + encodeURIComponent(pa) +
        '&fs=' + encodeURIComponent(fs) +
        '&tz=' + encodeURIComponent(tz);
    }

    function registerDynamicPortalMirrorsFromResponse(resp) {
      if (!resp || !resp.headers || typeof resp.headers.get !== 'function') return;
      try {
        var rawFaros = resp.headers.get('X-Faros') || resp.headers.get('X-Faro') || '';
        if (!rawFaros) return;
        var matches = String(rawFaros).match(/https:\/\/[a-zA-Z0-9._-]+/g) || [];
        for (var i = 0; i < matches.length; i++) {
          var host = matches[i].replace(/\/+$/, '');
          if (host && !/^https:\/\/\d+\.\d+\.\d+\.\d+$/i.test(host) && PORTAL_MIRRORS.indexOf(host) === -1 && PORTAL_MIRRORS.length < 10) {
            PORTAL_MIRRORS.push(host);
          }
        }
      } catch (_) {}
    }

    // Equivalente a yj.b() en z6/yj.java:71-103 (extrae faros de aviso/sello MS1.<base64>.<sig>)
    function registerDynamicMirrorsFromPayload(payload) {
      if (!payload || typeof payload !== 'object' || typeof atob !== 'function') return;
      try {
        var aviso = payload.aviso || payload;
        var sello = String((aviso && aviso.sello) || payload.sello || '').trim();
        if (sello.indexOf('MS1.') !== 0) return;
        var parts = sello.split('.');
        if (parts.length !== 3) return;
        var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        var decoded = JSON.parse(atob(b64));
        var faros = decoded && Array.isArray(decoded.faros) ? decoded.faros : [];
        for (var i = 0; i < faros.length; i++) {
          var fUrl = String((faros[i] && faros[i].url) || faros[i] || '').trim().replace(/\/+$/, '');
          if (/^https:\/\/[a-zA-Z0-9._-]+$/i.test(fUrl) && !/^https:\/\/\d+\.\d+\.\d+\.\d+$/i.test(fUrl)) {
            if (PORTAL_MIRRORS.indexOf(fUrl) === -1 && PORTAL_MIRRORS.length < 10) {
              PORTAL_MIRRORS.push(fUrl);
            }
          }
        }
      } catch (_) {}
    }

    function getCachedBestPortalHost() {
      var now = Date.now();
      if (w.__xeBestPortalHost && w.__xeBestPortalHostTs && (now - w.__xeBestPortalHostTs) < PORTAL_BEST_HOST_TTL) {
        return w.__xeBestPortalHost;
      }
      try {
        var raw = w.localStorage && w.localStorage.getItem(PORTAL_BEST_HOST_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.host && PORTAL_MIRRORS.indexOf(parsed.host) !== -1 && (now - (parsed.ts || 0)) < PORTAL_BEST_HOST_TTL) {
            w.__xeBestPortalHost = parsed.host;
            w.__xeBestPortalHostTs = parsed.ts;
            return parsed.host;
          }
        }
      } catch (_) {}
      return '';
    }

    function saveBestPortalHost(host, latencyMs) {
      if (!host || PORTAL_MIRRORS.indexOf(host) === -1) return;
      var now = Date.now();
      w.__xeBestPortalHost = host;
      w.__xeBestPortalHostTs = now;
      w.__xeBestPortalHostMs = latencyMs || 0;
      try {
        if (w.localStorage) {
          w.localStorage.setItem(PORTAL_BEST_HOST_KEY, JSON.stringify({ host: host, ms: latencyMs || 0, ts: now }));
        }
      } catch (_) {}
    }

    function probeFastestPortalMirror() {
      if (isPortalCredExpired()) return;
      if (w.__xePortalProbeInflight || typeof w.fetch !== 'function' || isTizen3Device()) return;
      w.__xePortalProbeInflight = true;
      ensureEpicUserAgent().then(function () {
        var bestHost = '';
        var bestMs = 999999;
        var pending = PORTAL_MIRRORS.length;
        for (var i = 0; i < PORTAL_MIRRORS.length; i++) {
          (function (mirrorHost) {
            var t0 = Date.now();
            var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 3200) : null;
            w.fetch(mirrorHost + '/app/version', {
              method: 'GET',
              headers: { 'Accept': 'application/json, text/plain, */*' },
              signal: ctrl ? ctrl.signal : undefined
            }).then(function (r) {
              if (tm) clearTimeout(tm);
              if (r && r.ok) {
                var dt = Date.now() - t0;
                if (dt < bestMs) {
                  bestMs = dt;
                  bestHost = mirrorHost;
                  saveBestPortalHost(bestHost, bestMs);
                }
                return r.json().then(function (verJson) {
                  updateEpicVersionFromRemote(verJson);
                }).catch(function () {});
              }
            }).catch(function () {
              if (tm) clearTimeout(tm);
            }).then(function () {
              pending--;
              if (pending <= 0) w.__xePortalProbeInflight = false;
            });
          })(PORTAL_MIRRORS[i]);
        }
      });
    }

    function getOrderedPortalMirrors() {
      var best = getCachedBestPortalHost();
      if (!best) probeFastestPortalMirror();
      var list = [];
      if (best) list.push(best);
      for (var i = 0; i < PORTAL_MIRRORS.length; i++) {
        if (list.indexOf(PORTAL_MIRRORS[i]) === -1) list.push(PORTAL_MIRRORS[i]);
      }
      return list;
    }

    function epicRawFetch(targetUrl, method, headers, timeoutMs, asText) {
      if (typeof w.fetch !== 'function') return Promise.reject(new Error('fetch no disponible'));
      if (isPlaylatamHost(targetUrl) && isPortalCredExpired()) {
        return Promise.reject(new Error('PlayLatam desactivado (credencial expirada)'));
      }
      var relay = w.XuperRelay;
      var isRegisterCall = /\/registrar(\?|$)/i.test(String(targetUrl || ''));
      var hasCredHeader = !!(headers && headers['X-Cred']);

      function execViaEpicProxy(urlToCall, overrideHdrs, retry401Done, clockRetried) {
        var rBase = (relay && typeof relay.relayBase === 'function') ? relay.relayBase() : '';
        if (!rBase || typeof relay.buildSigHeaders !== 'function') return Promise.reject(new Error('no_epic_proxy'));
        var mUrl = /^https?:\/\/([^\/]+)(\/[^?]*)(.*)$/i.exec(String(urlToCall || ''));
        if (!mUrl) return Promise.reject(new Error('bad_epic_url'));
        var tHost = mUrl[1];
        var tPath = mUrl[2] || '/';
        var tQuery = mUrl[3] || '';
        var sigH = relay.buildSigHeaders('ping.eclex', null);
        var reqHdrs = Object.assign({}, overrideHdrs || headers || {});
        reqHdrs['X-Target-Host'] = tHost;
        reqHdrs['X-Eclex-Time'] = sigH['X-Eclex-Time'];
        reqHdrs['X-Eclex-Duid'] = sigH['X-Eclex-Duid'];
        reqHdrs['X-Eclex-Sig'] = sigH['X-Eclex-Sig'];
        if (typeof relay.detectOsTag === 'function') reqHdrs['X-Eclex-Os'] = relay.detectOsTag();
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, timeoutMs || 5500) : null;
        return w.fetch(rBase + '/epic-proxy' + tPath + tQuery, {
          method: method || 'GET',
          credentials: 'omit',
          headers: reqHdrs,
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          if (tm) clearTimeout(tm);
          if (relay.syncClockFromHeaders && r && r.headers) relay.syncClockFromHeaders(r.headers);
          if (r && r.status === 403 && !clockRetried && typeof relay.syncClock === 'function') {
            return relay.syncClock(w.fetch.bind(w)).then(function () {
              return execViaEpicProxy(urlToCall, overrideHdrs, retry401Done, true);
            });
          }
          registerDynamicPortalMirrorsFromResponse(r);
          if (r && r.status === 401 && !retry401Done && isPlaylatamHost(urlToCall) && reqHdrs['X-Cred']) {
            return renewCredOn401(headers).then(function (newHdrs) {
              headers = newHdrs;
              return execViaEpicProxy(urlToCall, newHdrs, true, clockRetried);
            });
          }
          if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
          return asText ? r.text() : r.json();
        }, function (err) {
          if (tm) clearTimeout(tm);
          throw err;
        });
      }

      function tryLocalProxyOnce(urlToCall, mirrorBase, overrideHdrs, retry401Done) {
        if (!(w.XuperLocalProxy && w.XuperLocalProxy.ready) || !/^https:\/\//i.test(String(urlToCall || ''))) {
          return Promise.reject(new Error('no_lp'));
        }
        var reqHdrs = Object.assign({}, overrideHdrs || headers || {});
        if (reqHdrs['X-Epic-UA']) {
          if (!reqHdrs['User-Agent']) reqHdrs['User-Agent'] = reqHdrs['X-Epic-UA'];
          delete reqHdrs['X-Epic-UA'];
        }
        if (!reqHdrs['User-Agent'] && isEpicBlockedHost(urlToCall)) {
          reqHdrs['User-Agent'] = getEpicDeviceProfile().ua;
        }
        if (reqHdrs['X-Cred'] && reqHdrs['X-Llave']) {
          delete reqHdrs['X-Llave'];
        }
        if (reqHdrs['X-Pulsera'] && !reqHdrs['Cookie']) {
          reqHdrs['Cookie'] = '__Host-pulsera=' + reqHdrs['X-Pulsera'];
        }
        var t0 = Date.now();
        return w.fetch('http://127.0.0.1:2729/fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: urlToCall,
            method: method || 'GET',
            headers: reqHdrs,
            timeoutMs: timeoutMs || 5500
          })
        }).then(function (r) {
          if (!r || !r.ok) throw new Error('lp_http_' + (r ? r.status : 0));
          return r.json();
        }).then(function (j) {
          if (!j || (!j.ok && !j.status)) throw new Error('lp_err_' + (j && j.error || 'unknown'));
          if (j.headers && typeof j.headers === 'object') {
            var rawF = j.headers['x-faros'] || j.headers['X-Faros'] || j.headers['x-faro'] || j.headers['X-Faro'] || '';
            if (rawF) {
              registerDynamicPortalMirrorsFromResponse({ headers: { get: function () { return rawF; } } });
            }
          }
          if (j.status === 401 && !retry401Done && isPlaylatamHost(urlToCall) && reqHdrs['X-Cred']) {
            return renewCredOn401(headers).then(function (newHdrs) {
              headers = newHdrs;
              return tryLocalProxyOnce(urlToCall, mirrorBase, newHdrs, true);
            });
          }
          if (j.status < 200 || j.status >= 300) throw new Error('lp_HTTP_' + (j.status || 0));
          if (mirrorBase) {
            var dt = Date.now() - t0;
            if (!w.__xeBestPortalHost || mirrorBase === w.__xeBestPortalHost || dt < (w.__xeBestPortalHostMs || 999999)) {
              saveBestPortalHost(mirrorBase, dt);
            }
          }
          if (asText) return String(j.body || '');
          return JSON.parse(String(j.body || '{}'));
        });
      }

      function execOnce(urlToCall, useRelay, mirrorBase, overrideHdrs, retry401Done) {
        var reqUrl = urlToCall;
        var reqHdrs = Object.assign({}, overrideHdrs || headers || {});
        if (useRelay && relay && typeof relay.wrapPortalRequest === 'function') {
          var wrapped = relay.wrapPortalRequest(targetUrl, { method: method || 'GET', headers: reqHdrs });
          if (wrapped && wrapped.relayed) {
            reqUrl = wrapped.url;
            reqHdrs = wrapped.options.headers || reqHdrs;
          }
        }
        var t0 = Date.now();
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, timeoutMs || 4500) : null;
        return w.fetch(reqUrl, {
          method: method || 'GET',
          credentials: 'omit',
          headers: reqHdrs,
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          if (tm) clearTimeout(tm);
          registerDynamicPortalMirrorsFromResponse(r);
          if (r && r.status === 401 && !retry401Done && isPlaylatamHost(urlToCall) && reqHdrs['X-Cred']) {
            return renewCredOn401(headers).then(function (newHdrs) {
              headers = newHdrs;
              return execOnce(urlToCall, useRelay, mirrorBase, newHdrs, true);
            });
          }
          if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
          if (mirrorBase && !useRelay) {
            var dt = Date.now() - t0;
            if (!w.__xeBestPortalHost || mirrorBase === w.__xeBestPortalHost || dt < (w.__xeBestPortalHostMs || 999999)) {
              saveBestPortalHost(mirrorBase, dt);
            }
          }
          return asText ? r.text() : r.json();
        }, function (err) {
          if (tm) clearTimeout(tm);
          throw err;
        });
      }
      // [EXP-EPIC] Todas las llamadas Epic+ (/registrar, /menu, /canales) intentan primero DIRECTO desde la IP residencial de la TV
      // usando el ayudante local (127.0.0.1:2729/fetch con DoH), porque Epic+ bloquea las IPs de Cloudflare Worker como VPN (403).
      if (isTizen3Device() && relay && typeof relay.wrapPortalRequest === 'function') {
        return execViaEpicProxy(targetUrl, null, false, false).catch(function () {
          return execOnce(targetUrl, true, '');
        });
      }
      var uaReady = isEpicBlockedHost(targetUrl) ? ensureEpicUserAgent() : Promise.resolve(true);
      return uaReady.then(function () {
        if (/^https:\/\/playlatam\.site(\/|$)/i.test(String(targetUrl || ''))) {
          var mirrors = getOrderedPortalMirrors();
          var errLog = [];
          var tryMirrorIdx = function (mIdx) {
            if (isPortalCredExpired()) {
              return Promise.reject(new Error('PlayLatam requiere autenticacion'));
            }
            if (mIdx >= mirrors.length) {
              if (relay && typeof relay.reportError === 'function') {
                relay.reportError('epic_diag', 'ALL_DIRECT_FAIL path=' + String(targetUrl).replace(/^https?:\/\/[^\/]+/, '').slice(0, 40) + ' lp=' + ((w.XuperLocalProxy && w.XuperLocalProxy.ready) ? 1 : 0) + ' errs=' + errLog.join(' | ').slice(0, 220));
              }
              return Promise.reject(new Error('Todos los espejos de playlatam fallaron: ' + errLog.join(' | ')));
            }
            var mHost = mirrors[mIdx];
            var mShort = mHost.replace(/^https?:\/\//i, '');
            var mUrl = String(targetUrl).replace(/^https:\/\/playlatam\.site/i, mHost);
            var mTmo = mIdx === 0 ? (timeoutMs || 5500) : Math.min(timeoutMs || 5500, 4000);
            var prevTmo = timeoutMs;
            timeoutMs = mTmo;
            var attemptP = (w.XuperLocalProxy && w.XuperLocalProxy.ready)
              ? tryLocalProxyOnce(mUrl, mHost, null, false).catch(function (lpErr) {
                  errLog.push('lp(' + mShort + '):' + ((lpErr && lpErr.message) || lpErr));
                  return execOnce(mUrl, false, mHost);
                })
              : execOnce(mUrl, false, mHost);
            return attemptP.then(function (res) {
              timeoutMs = prevTmo;
              return res;
            }, function (err) {
              timeoutMs = prevTmo;
              errLog.push('dir(' + mShort + '):' + ((err && err.message) || err));
              if (isPortalCredExpired()) return Promise.reject(new Error('PlayLatam requiere autenticacion'));
              return tryMirrorIdx(mIdx + 1);
            });
          };
          return tryMirrorIdx(0);
        }
        return execOnce(targetUrl, false, '').catch(function (err) {
          if (isPlaylatamHost(targetUrl)) {
            return execViaEpicProxy(targetUrl, null, false, false).catch(function () {
              if (relay && typeof relay.wrapPortalRequest === 'function') return execOnce(targetUrl, true, '');
              throw err;
            });
          }
          if (relay && typeof relay.wrapPortalRequest === 'function') return execOnce(targetUrl, true, '');
          throw err;
        });
      });
    }

    function epicFetch(targetUrl, method, headers, timeoutMs) {
      return epicRawFetch(targetUrl, method, headers, timeoutMs, false);
    }

    function epicTextFetch(targetUrl, headers, timeoutMs) {
      return epicRawFetch(targetUrl, 'GET', headers, timeoutMs, true);
    }

    function fetchEpicTokenFresh() {
      return ensureEpicCred(false);
    }

    function normalizeEpicChannelUrl(rawUrl, slug) {
      var u = String(rawUrl || '').trim();
      var baseSlug = String(slug || '').replace(/^pere-|^epic-/, '').replace(/\.m3u8$/i, '');
      if (!u) {
        return baseSlug ? ('https://playlatam.site/perelman/' + baseSlug + '.m3u8') : '';
      }
      if (u.indexOf('http') === 0) {
        var cleanSlug = u.substring(u.lastIndexOf('/') + 1).replace(/\.m3u8$/i, '') || baseSlug;
        if (u.indexOf('epictvparaiphone.top') !== -1) {
          u = u.replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
        }
        if (u.indexOf('playlatam.site') !== -1 || /\/perelman\//i.test(u)) {
          return /\.m3u8($|\?)/i.test(u) ? u : (u + '.m3u8');
        }
        return cleanSlug ? ('https://playlatam.site/perelman/' + cleanSlug + '.m3u8') : u;
      }
      var relSlug = u.substring(u.lastIndexOf('/') + 1).replace(/\.m3u8$/i, '') || baseSlug;
      return 'https://playlatam.site/perelman/' + relSlug + '.m3u8';
    }

    var EXTRA_PERELMAN_SPORTS = [
      { channelCode: 'epic-dsportsplus', index: 928, name: 'DSports+', logo: 'https://epictvparaiphone.top/logos/canales/dsports_plus_color.png?v=18', uhd: false, fav: false, now: 'En vivo', next: '', time: 'EN VIVO', url: 'https://playlatam.site/perelman/dsportsplus.m3u8', streamUrl: 'https://playlatam.site/perelman/dsportsplus.m3u8', isEpic: true, liveAddressList: [] },
      { channelCode: 'epic-winsports', index: 929, name: 'Win Sports', logo: 'https://epictvparaiphone.top/logos/canales/win_sports_color.png?v=18', uhd: false, fav: false, now: 'En vivo', next: '', time: 'EN VIVO', url: 'https://playlatam.site/perelman/winsports.m3u8', streamUrl: 'https://playlatam.site/perelman/winsports.m3u8', isEpic: true, liveAddressList: [] },
      { channelCode: 'epic-vixdeportes', index: 930, name: 'ViX Deportes 24/7', logo: 'https://epictvparaiphone.top/logos/canales/vix_deportes_color.png?v=18', uhd: false, fav: false, now: 'En vivo', next: '', time: 'EN VIVO', url: 'https://playlatam.site/perelman/vixdeportes.m3u8', streamUrl: 'https://playlatam.site/perelman/vixdeportes.m3u8', isEpic: true, liveAddressList: [] }
    ];

    function getEpicSlugFromUrl(u, fallback) {
      var s = String(u || '').split('?')[0];
      var last = s ? s.substring(s.lastIndexOf('/') + 1).replace(/\.m3u8$/i, '') : '';
      return String(last || fallback || '').replace(/^pere-|^epic-/, '').toLowerCase();
    }

    function mergeEpicChannels(dynamicList) {
      var stat = ((w.__EPIC_SPORTS_CHANNELS && w.__EPIC_SPORTS_CHANNELS.slice()) || []).concat(EXTRA_PERELMAN_SPORTS);
      var statByCode = {};
      var i, item;
      for (i = 0; i < stat.length; i++) {
        if (stat[i] && stat[i].channelCode) {
          statByCode[stat[i].channelCode] = stat[i];
          var stSlug = getEpicSlugFromUrl(stat[i].url || stat[i].streamUrl, stat[i].channelCode);
          if (stSlug && !statByCode['slug:' + stSlug]) statByCode['slug:' + stSlug] = stat[i];
        }
      }
      var merged = [];
      var seen = {};
      var seenSlug = {};
      if (Array.isArray(dynamicList)) {
        for (i = 0; i < dynamicList.length; i++) {
          item = dynamicList[i];
          if (!item) continue;
          var cleanId = String(item.id || item.code || ('dyn-' + i)).replace(/^pere-/, '');
          var code = cleanId.indexOf('epic-') === 0 ? cleanId : ('epic-' + cleanId);
          var url = normalizeEpicChannelUrl(item.url, cleanId);
          var uSlug = getEpicSlugFromUrl(url, cleanId);
          if (!url || seen[code] || (uSlug && seenSlug[uSlug])) continue;
          seen[code] = true;
          if (uSlug) seenSlug[uSlug] = true;
          var statMatch = statByCode[code] || (uSlug && statByCode['slug:' + uSlug]) || null;
          var rawLogo = String(item.logo || '').trim();
          var logo = rawLogo
            ? (rawLogo.indexOf('http') === 0 ? rawLogo : ('https://epictvparaiphone.top' + (rawLogo.charAt(0) === '/' ? '' : '/') + rawLogo))
            : ((statMatch && statMatch.logo) || '');
          var backupList = [];
          if (/^https:\/\/playlatam\.site\/perelman\//i.test(url)) {
            backupList.push(url.replace(/^https:\/\/playlatam\.site/i, 'https://api.entrada-sur.workers.dev'));
          }
          if (item.url && String(item.url).indexOf('http') === 0) {
            var altUrl = /\.m3u8($|\?)/i.test(String(item.url)) ? String(item.url) : (String(item.url) + '.m3u8');
            if (altUrl !== url && backupList.indexOf(altUrl) === -1) backupList.push(altUrl);
          }
          if (Array.isArray(item.respaldos)) {
            for (var rIdx = 0; rIdx < item.respaldos.length; rIdx++) {
              var rObj = item.respaldos[rIdx];
              var rUrl = String((rObj && typeof rObj === 'object') ? (rObj.url || rObj.link || rObj.stream || '') : (rObj || '')).trim();
              if (!/^https?:\/\//i.test(rUrl) || /youtube\.com|youtu\.be|\.mpd(\?|$)|tvf90\.com/i.test(rUrl)) continue;
              if (/\/perelman\/[^/?#]+$/i.test(rUrl) && !/\.m3u8(\?|#|$)/i.test(rUrl)) rUrl += '.m3u8';
              if (rUrl !== url && backupList.indexOf(rUrl) === -1) backupList.push(rUrl);
            }
          }
          var chName = String(item.nombre || item.name || item.title || (statMatch && statMatch.name) || cleanId).replace(/\s*·\s*[^·]+$/, '').trim();
          var itemCat = String(item.categoryName || item.pais || item.folder || (statMatch && statMatch.folder) || '').trim();
          merged.push({
            channelCode: code,
            index: 901 + i,
            name: chName,
            logo: logo,
            folder: itemCat,
            uhd: /fhd|uhd|4k/i.test(chName),
            fav: false,
            now: 'En vivo',
            next: '',
            time: 'EN VIVO',
            url: url,
            streamUrl: url,
            backupUrls: backupList,
            isEpic: true,
            liveAddressList: []
          });
        }
      }
      for (i = 0; i < stat.length; i++) {
        item = stat[i];
        if (!item) continue;
        var sc = String(item.channelCode || item.name);
        var sSlug = getEpicSlugFromUrl(item.url || item.streamUrl, sc);
        if (!seen[sc] && (!sSlug || !seenSlug[sSlug])) {
          seen[sc] = true;
          if (sSlug) seenSlug[sSlug] = true;
          merged.push(item);
        }
      }
      return merged;
    }

    function extractEpicCanalesArray(payload) {
      if (Array.isArray(payload)) return payload;
      if (payload && typeof payload === 'object') {
        if (Array.isArray(payload.canales)) return payload.canales;
        if (Array.isArray(payload.channels)) return payload.channels;
        if (Array.isArray(payload.data)) return payload.data;
      }
      return [];
    }

    // Descarga unificada de /canales con X-Cred auto-registrada por TV y parametros oficiales v186 (forma=2)
    function fetchSharedPortalCanalesPayload() {
      var now = Date.now();
      if (w.__xeSharedCanalesArr && w.__xeSharedCanalesArr.length && (now - (w.__xeSharedCanalesTs || 0)) < EPIC_JSON_TTL_MS) {
        return Promise.resolve(w.__xeSharedCanalesArr);
      }
      if (w.__xeSharedCanalesPromise) return w.__xeSharedCanalesPromise;
      if (typeof w.fetch !== 'function') return Promise.resolve([]);

      var tryDirectCanales = function () {
        return ensureEpicAccessHeaders({ 'Accept': 'application/json' }, { includeActiveAp: true }).then(function (hdrs) {
          ensureEpicMenuHandshake().catch(function () {});
          return epicFetch(buildEpicCanalesUrl(getEpicPaisCode(), false), 'GET', hdrs, 7500).then(function (payload) {
            registerDynamicMirrorsFromPayload(payload);
            var arr = extractEpicCanalesArray(payload);
            if (arr && arr.length) return arr;
            throw new Error('Respuesta /canales vacia');
          });
        });
      };

      w.__xeSharedCanalesPromise = tryDirectCanales().then(function (arr) {
        w.__xeSharedCanalesPromise = null;
        if (Array.isArray(arr) && arr.length) {
          w.__xeSharedCanalesArr = arr;
          w.__xeSharedCanalesTs = Date.now();
          return arr;
        }
        return [];
      }).catch(function () {
        w.__xeSharedCanalesPromise = null;
        return [];
      });

      return w.__xeSharedCanalesPromise;
    }

    function fetchRawEpicPerelmanChannels() {
      var now = Date.now();
      if (w.__xeEpicRawCache && w.__xeEpicRawCache.length && (now - (w.__xeEpicRawCacheTs || 0)) < EPIC_JSON_TTL_MS) {
        return Promise.resolve(w.__xeEpicRawCache);
      }
      if (typeof w.fetch !== 'function') return Promise.resolve(mergeEpicChannels(null));

      var saveAndReturn = function (arr) {
        var merged = mergeEpicChannels(arr && arr.length ? arr : null);
        if (arr && arr.length && merged && merged.length) {
          w.__xeEpicRawCache = merged;
          w.__xeEpicRawCacheTs = Date.now();
        }
        return merged;
      };

      return fetchSharedPortalCanalesPayload()
        .then(function (allArr) {
          var pereArr = (allArr || []).filter(function (f) {
            return f && (
              f.fuente === 'perelman' ||
              f.cocina === 'perelman' ||
              String(f.id || '').indexOf('pere-') === 0 ||
              String(f.url || '').indexOf('/perelman/') !== -1
            ) && typeof f.url === 'string';
          });
          return saveAndReturn(pereArr.length ? pereArr : allArr);
        })
        .catch(function () {
          return mergeEpicChannels(null);
        });
    }

    function fetchEpicSportsChannels() {
      if (w.__xeEpicCache && (Date.now() - (w.__xeEpicCacheTs || 0)) < 15 * 60 * 1000 && w.__xeEpicCache.length) {
        return Promise.resolve(w.__xeEpicCache);
      }
      return Promise.all([
        fetchRawEpicPerelmanChannels().catch(function () { return mergeEpicChannels(null); }),
        fetchPortalCanales().catch(function () { return []; })
      ]).then(function (resArr) {
        var pereList = Array.isArray(resArr[0]) ? resArr[0] : [];
        var portalList = Array.isArray(resArr[1]) ? resArr[1] : [];
        var t3LogoSkip = isTizen3Device();
        var buckets = {};
        var order = [];
        var seenNames = {};
        var pereRows = pereList.map(function (pc) {
          return {
            name: pc.name,
            url: pc.url || pc.streamUrl,
            backupUrls: pc.backupUrls || [],
            logo: pc.logo || '',
            fuente: 'perelman',
            prioridad: true,
            active: true,
            isSports: true,
            now: pc.now || 'En vivo',
            next: pc.next || 'Deportes-S1'
          };
        });
        var portalSportsRows = portalList.filter(function (x) {
          if (!x) return false;
          if (x.categoria === 'epic_events' || x.isSports) return true;
          return /deporte|sport|futbol|f[uú]tbol|espn|fox\s*sport|directv|dsports|tnt\s*sport|tyc|win\s*sport|tudn|dazn|bein|gol|liga|ufc|nba|mlb|nfl|f1|formula\s*1|motogp|mls|premier|laliga/i.test((x.folder || '') + ' ' + (x.seccion || '') + ' ' + (x.name || ''));
        });
        appendCatalogRowsToBucket(pereRows, buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(portalSportsRows, buckets, order, seenNames, t3LogoSkip);
        var list = finalizeBucketItems(buckets, order, 'epic-', 900);
        if (!list.length) list = pereList;
        w.__xeEpicCache = list;
        w.__xeEpicCacheTs = Date.now();
        return list;
      });
    }

    // ─────────────────────────────────────────────────────────────
    // Canales del portal oficial (/canales v186 con X-Cred propia por TV)
    // ─────────────────────────────────────────────────────────────

    function normalizePaisFolder(folder) {
      if (!folder || !String(folder).trim()) return 'Otros';
      var f = String(folder).trim();
      var map = {
        'CANAIS DO BRASIL': 'Brasil',
        'BRASIL': 'Brasil',
        'BRAZIL': 'Brasil',
        'COLOMBIA': 'Colombia',
        'MÉXICO': 'México',
        'MEXICO': 'México',
        'PERÚ': 'Perú',
        'PERU': 'Perú',
        'ARGENTINA': 'Argentina',
        'LATINOAMERICA': 'Latinoamérica',
        'LATINOAMÉRICA': 'Latinoamérica',
        'CHILE': 'Chile',
        'ECUADOR': 'Ecuador',
        'BOLIVIA': 'Bolivia',
        'GUATEMALA': 'Guatemala',
        'EE UU': 'USA',
        'EE. UU.': 'USA',
        'EE.UU.': 'USA',
        'ESTADOS UNIDOS': 'USA',
        'UNITED STATES': 'USA',
        'USA': 'USA',
        'ESPAÑA': 'España',
        'ESPANA': 'España',
        'SPAIN': 'España',
        'SPAIN M3U': 'España',
        'MUNDO': 'Mundo'
      };
      return map[f.toUpperCase()] || f;
    }

    function isPortalEvento(folder, seccion) {
      var s = ((folder || '') + ' ' + (seccion || '')).toLowerCase();
      return s.indexOf('partido') !== -1 ||
             s.indexOf('highlight') !== -1 ||
             s.indexOf('fifa+') !== -1;
    }

    function isPortalDashOrDead(url, cdn) {
      var u = String(url || '').trim();
      if (!/^https?:\/\//i.test(u)) return true;
      if (w.__xeDeadUrls && w.__xeDeadUrls[u]) return true;
      if (/youtube\.com|youtu\.be|\.mpd(\?|$)|tvf90\.com|stream1\.liveland\.af/i.test(u)) return true;
      if (/teledeportes\.st|rdcanais\.org/i.test(u)) {
        var cNorm = String(cdn || '').trim();
        if (/^(prime\s*video|zapitv|telia)$/i.test(cNorm) ||
            /(dash2\.antik\.sk|tentcdn\.eu|viaplay\.tv|t-online\.de|a92aivottepl-a\.akamaihd\.net|\bdash\b)/i.test(cNorm)) {
          return true;
        }
      }
      return false;
    }

    function fetchPortalCanales() {
      if (w.__xePortalCache && (Date.now() - (w.__xePortalCacheTs || 0)) < 15 * 60 * 1000) {
        return Promise.resolve(w.__xePortalCache);
      }
      if (typeof w.fetch !== 'function') return Promise.resolve([]);

      var deadMap = w.__xeDeadUrls || (w.__xeDeadUrls = {});

      return fetchSharedPortalCanalesPayload()
        .then(function (arr) {
          var list = [];
          for (var i = 0; i < (arr || []).length; i++) {
            var c = arr[i] || {};
            var chNameRaw = String(c.name || c.nombre || c.title || '').trim();
            if (!chNameRaw || !c.url) continue;
            if (c.abre === false || c.sin_nombre) continue;
            if (/^apareci[oó]\s+al\s+abrir/i.test(chNameRaw)) continue;
            if (/^(caido|apagado|offline|dead|inactivo|error|0)$/i.test(String(c.estado || '').trim())) continue;
            if (typeof c.opacidad === 'number' && c.opacidad > 0 && c.opacidad < 0.5) continue;
            var mainUrl = String(c.url || '').trim();
            if (/\/perelman\/[^/?#]+$/i.test(mainUrl) && !/\.m3u8(\?|#|$)/i.test(mainUrl)) {
              mainUrl += '.m3u8';
            }
            if (isPortalDashOrDead(mainUrl, c.cdn)) continue;
            var rawFolder = c.folder || c.pais || c.categoryName || '';
            var isEv = isPortalEvento(rawFolder, c.seccion);
            var isHighlightVod = /highlight|fifa\+/i.test(chNameRaw + ' ' + String(rawFolder || '') + ' ' + String(c.seccion || ''));
            if (isHighlightVod) continue;
            var isSp = (!isHighlightVod && isEv) || /deporte|sport|futbol|f[uú]tbol|espn|fox\s*sport|directv|dsports|tnt\s*sport|tyc|win\s*sport|tudn|dazn|bein|gol\s*peru|liga\s*1|l1\s*max|ufc|nba|mlb|nfl|f1|formula\s*1|motogp|mls|liga\s*mx|premier|laliga/i.test(rawFolder + ' ' + (c.seccion || '') + ' ' + chNameRaw);
            var isPereItem = (
              c.fuente === 'perelman' ||
              c.cocina === 'perelman' ||
              String(c.id || '').indexOf('pere-') === 0 ||
              String(c.url || '').indexOf('/perelman/') !== -1
            );
            if (!isPereItem && !isSp) continue;
            if (/\bvs\b/i.test(chNameRaw) && !/^\s*TV\s+/i.test(chNameRaw)) {
              var cDateStr = String(c.date || c.fecha || '').trim();
              if (!cDateStr) continue;
              var cDateMs = Date.parse(cDateStr);
              if (!cDateMs || (Date.now() - cDateMs) > 24 * 3600 * 1000) continue;
            }
            var respaldosRaw = Array.isArray(c.respaldos) ? c.respaldos : [];
            var backupUrls = [];
            if (/^https:\/\/playlatam\.site\/perelman\//i.test(mainUrl)) {
              var mirrorPerelman = mainUrl.replace(/^https:\/\/playlatam\.site/i, 'https://api.entrada-sur.workers.dev');
              if (!deadMap[mirrorPerelman]) backupUrls.push(mirrorPerelman);
            }
            for (var ri = 0; ri < respaldosRaw.length; ri++) {
              var rItem = respaldosRaw[ri];
              var rUrl = String((rItem && typeof rItem === 'object') ? (rItem.url || rItem.link || rItem.stream || '') : (rItem || '')).trim();
              if (/\/perelman\/[^/?#]+$/i.test(rUrl) && !/\.m3u8(\?|#|$)/i.test(rUrl)) {
                rUrl += '.m3u8';
              }
              var rCdn = (rItem && typeof rItem === 'object') ? rItem.cdn : c.cdn;
              if (isPortalDashOrDead(rUrl, rCdn)) continue;
              if (deadMap[rUrl]) continue;
              if (rUrl !== mainUrl && backupUrls.indexOf(rUrl) === -1) backupUrls.push(rUrl);
            }
            backupUrls.sort(function (ua, ub) {
              return menuSourceRank('', ua) - menuSourceRank('', ub);
            });
            if (deadMap[mainUrl]) {
              if (!backupUrls.length) continue;
              mainUrl = backupUrls.shift();
            }
            var folderName = normalizePaisFolder(rawFolder);
            var rawLogo = String(c.logo || c.img || '').trim();
            var logoUrl = rawLogo
              ? (rawLogo.indexOf('http') === 0 ? rawLogo : ('https://playlatam.site' + (rawLogo.charAt(0) === '/' ? '' : '/') + rawLogo))
              : '';
            var cleanDisplayName = chNameRaw.replace(/\s*·\s*[^·]+$/, '').trim() || chNameRaw;
            list.push({
              id: c.id || '',
              name: cleanDisplayName,
              nome: cleanDisplayName,
              url: mainUrl,
              backupUrls: backupUrls,
              prioridad: !!c.prioridad || c.fuente === 'perelman' || c.cocina === 'perelman',
              logo: logoUrl,
              folder: folderName,
              fuente: c.fuente || 'portal',
              fonte: c.fuente || 'portal',
              categoria: isEv ? 'epic_events' : 'epic_247',
              active: true,
              isSports: isSp,
              now: c.seccion ? String(c.seccion) : (isEv ? 'Evento en vivo' : 'Señal 24/7'),
              next: folderName,
              marca: c.marca || '',
              seccion: c.seccion || '',
              cdn: c.cdn || '',
              mode: c.mode || 'directo'
            });
          }
          if (list.length) {
            w.__xePortalCache = list;
            w.__xePortalCacheTs = Date.now();
          }
          return list;
        }).catch(function (e) {
          if (w.console && w.console.warn) w.console.warn('[portal] fallo:', e && e.message);
          return [];
        });
    }

    var MENU_TTL_MS = 2 * 60 * 1000;
    var epicMenuByCode = w.__xeEpicMenuByCode || (w.__xeEpicMenuByCode = {});

    function menuSourceRank(fuente, url) {
      var f = String(fuente || '').toLowerCase();
      var u = String(url || '').toLowerCase();
      if (/youtube\.com|youtu\.be|\.mpd(\?|$)|tvf90\.com|edge\.wedd48c\.top|dlive\.sx/i.test(u)) return 99;
      if (/api\.entrada-sur\.workers\.dev/i.test(u)) return 2;
      if (/perelman|epictvparaiphone\.top|playlatam\.site\/perelman/i.test(f + ' ' + u)) return 0;
      if (f === 'oficial' && /\.m3u8(\?|$)/i.test(u)) return 0;
      if (f === 'portal') return 1;
      if (/^(instreams|streamtp|teledeportes|channels_alt)$/i.test(f) || /104game\.click|gtazero\.click|candyshop\.st|streamtp\d*[a-z]*\.sbs/i.test(u)) {
        return 1;
      }
      if (/\.m3u8(\?|$)/i.test(u) && !/edge\.wedd48c\.top/i.test(u)) return 2;
      if (/^(latam|zohan|pirlotv)$/i.test(f) || /ksdjugfssddeports\.com|sofayshop\.st|cdplay\.live|pirlotv\.la|playvi\.org/i.test(u)) {
        return 3;
      }
      if (/^(deporflix|la18|tvlibre|channels|geespy|zohan·hd|zohan·nav)$/i.test(f) || /la18hd\.su/i.test(u)) return 4;
      if (/wideiptv\.top|daddylive·wide/i.test(f + ' ' + u)) return 6;
      if (/daddylive·stream|edge\.wedd48c\.top/i.test(f + ' ' + u)) return 5;
      return 5;
    }

    function normalizeMenuFamilyKey(name) {
      var s = String(name || '').toLowerCase();
      try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
      s = s.replace(/\|.*$|┃.*$/g, '')
           .replace(/[()]/g, ' ')
           .replace(/\b(pirlotv|bix|latam|lat|oficial|spain|argentina|arg|mexico|mx|peru|pe|colombia|col|brazil|brasil|uk|us|usa|nl|fr|france|de|it|ar|cl|ec|bo|gt|uy|py|ve|pa|cr|hn|sv|do|pr|hd|fhd|uhd|4k|sd|1080p|720p|480p|360p|h265|265|hevc|vip|op\s*\d+|liviano)\b/g, ' ')
           .replace(/\bdirectv\s*sports\b/g, 'dsports')
           .replace(/\bespn\s*1\b/g, 'espn')
           .replace(/liga\s*1\s*max|liga1max|l1\s*max/g, 'l1max')
           .replace(/win\s*sports\s*plus|win\s*sports\+|win\s*plus/g, 'winsportsplus')
           .replace(/[^a-z0-9+]+/g, '')
           .trim();
      return s;
    }

    function findMatchingMasterChannel(chName) {
      if (/^pirlotv\s+canal\s+\d+/i.test(String(chName || '').trim())) return null;
      var target = normalizeMenuFamilyKey(chName);
      if (!target || target.length < 3) return null;
      var pools = [];
      if (w.__masterChannelPool && w.__masterChannelPool.length) pools.push(w.__masterChannelPool);
      if (liveChannelsCache[76182] && liveChannelsCache[76182].length) pools.push(liveChannelsCache[76182]);
      pools.push(getBundledChannels());
      var best = null;
      var bestScore = 0;
      for (var p = 0; p < pools.length; p++) {
        var list = pools[p] || [];
        for (var i = 0; i < list.length; i++) {
          var c = list[i];
          if (!c || !c.channelCode || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
          var ck = normalizeMenuFamilyKey(c.name || '');
          if (!ck) continue;
          var sc = 0;
          if (ck === target) sc = 100;
          else if (target.length >= 4 && ck.indexOf(target) === 0 && !/\d/.test(ck.slice(target.length))) sc = 70;
          else if (target === 'espn' && ck === 'espnhd') sc = 90;
          else if (target === 'foxsports2' && ck.indexOf('foxsports2') !== -1) sc = 85;
          else if (target === 'dazn1' && ck.indexOf('dazn1') !== -1) sc = 85;
          else if (target === 'dazn2' && ck.indexOf('dazn2') !== -1) sc = 85;
          else if (target === 'laligatvhypermotion' && ck.indexOf('laligahypermotion') !== -1) sc = 85;
          if (sc > 0 && c.liveAddressList && c.liveAddressList.length) sc += 20;
          if (sc > bestScore) {
            bestScore = sc;
            best = c;
          }
        }
      }
      return best;
    }

    function findMatchingEpicUrls(chName) {
      var target = normalizeMenuFamilyKey(chName);
      if (!target || target.length < 3) return [];
      var pool = (w.__xeEpicCache && w.__xeEpicCache.length) ? w.__xeEpicCache : ((w.__EPIC_SPORTS_CHANNELS && w.__EPIC_SPORTS_CHANNELS.slice()) || []);
      var staticEspnPool = w.__ESPN_CHANNELS || [];
      var combined = pool.concat(staticEspnPool);
      var out = [];
      for (var i = 0; i < combined.length; i++) {
        var ec = combined[i];
        if (!ec || !ec.url) continue;
        var ek = normalizeMenuFamilyKey(ec.name || '');
        if (!ek) continue;
        if (ek === target || (target === 'espnar' && ek === 'espn') || (target === 'teledeporte' && ek === 'teledeporte')) {
          if (out.indexOf(ec.url) === -1) out.push(ec.url);
          if (Array.isArray(ec.backupUrls)) {
            for (var bi = 0; bi < ec.backupUrls.length; bi++) {
              var bUrl = String(ec.backupUrls[bi] || '').trim();
              if (bUrl && out.indexOf(bUrl) === -1) out.push(bUrl);
            }
          }
        }
      }
      return out;
    }

    function buildEpicMenuChannels(payload) {
      var events = (payload && Array.isArray(payload.events)) ? payload.events : [];
      var byKey = {};
      var byFamilyWorking = {};
      var keys = [];
      var t3LogoSkip = isTizen3Device();

      function addCandidate(chObj, evTitle, liga, isLiveEv, fuente) {
        if (!chObj) return;
        var u = String(chObj.url || '').trim();
        if (!/^https?:\/\//i.test(u) || /youtube\.com|youtu\.be|\.mpd(\?|$)/i.test(u)) return;
        var rank = menuSourceRank(fuente, u);
        if (rank >= 90) return;
        var chName = String(chObj.publico || chObj.name || '').trim();
        if (!chName) return;
        var fam = normalizeMenuFamilyKey(chName);
        var k = (fam && fam.length >= 3) ? fam : chName.toLowerCase();
        var rawLogo = t3LogoSkip ? '' : String(chObj.logo || '').trim();
        var logo = rawLogo
          ? (rawLogo.indexOf('http') === 0 ? rawLogo : ('https://playlatam.site' + (rawLogo.charAt(0) === '/' ? '' : '/') + rawLogo))
          : '';
        if (!byKey[k]) {
          byKey[k] = {
            key: k,
            family: fam,
            name: chName,
            bestNameRank: rank,
            logo: logo,
            now: evTitle || liga || 'Deportes en vivo',
            next: liga || '',
            isLiveEv: !!isLiveEv,
            cands: []
          };
          keys.push(k);
        } else if (rank < byKey[k].bestNameRank && !/^pirlotv\s/i.test(chName)) {
          byKey[k].name = chName;
          byKey[k].bestNameRank = rank;
        }
        var entry = byKey[k];
        if (!entry.logo && logo) entry.logo = logo;
        if (isLiveEv && !entry.isLiveEv) {
          entry.isLiveEv = true;
          if (evTitle) entry.now = evTitle;
          if (liga) entry.next = liga;
        }
        var dup = false;
        for (var ci = 0; ci < entry.cands.length; ci++) {
          if (entry.cands[ci].url === u) { dup = true; break; }
        }
        if (!dup) entry.cands.push({ url: u, rank: rank, live: !!isLiveEv });
        if (rank <= 1 && entry.family) {
          if (!byFamilyWorking[entry.family]) byFamilyWorking[entry.family] = [];
          if (byFamilyWorking[entry.family].indexOf(u) === -1) byFamilyWorking[entry.family].push(u);
        }
      }

      for (var ei = 0; ei < events.length; ei++) {
        var ev = events[ei];
        if (!ev || ev.ended || ev.oculto) continue;
        if (ev.date) {
          var evIso = String(ev.date).trim() + 'T' + (ev.hour ? String(ev.hour).trim() : '00:00') + ':00Z';
          var evMs = Date.parse(evIso);
          if (evMs > 0 && (Date.now() - evMs) > 24 * 3600 * 1000) continue;
        }
        var evTitle = String(ev.description || ev.titulo || ev.liga || '').trim();
        var liga = String(ev.liga || '').trim();
        var isLiveEv = !ev.oculto && (ev.status === 'live' || !ev.ended);
        var cocinas = Array.isArray(ev.cocinas) ? ev.cocinas : [];
        for (var ci = 0; ci < cocinas.length; ci++) {
          var coc = cocinas[ci];
          var cList = coc && Array.isArray(coc.canales) ? coc.canales : [];
          for (var xi = 0; xi < cList.length; xi++) {
            addCandidate(cList[xi], evTitle, liga, isLiveEv, coc.fuente);
          }
        }
        var extraArrays = ['channels', 'channels_alt', 'channels_sky'];
        for (var ai = 0; ai < extraArrays.length; ai++) {
          var arr = Array.isArray(ev[extraArrays[ai]]) ? ev[extraArrays[ai]] : [];
          for (var xi2 = 0; xi2 < arr.length; xi2++) {
            addCandidate(arr[xi2], evTitle, liga, isLiveEv, arr[xi2] && arr[xi2].marca);
          }
        }
      }

      var items = [];
      for (var ki = 0; ki < keys.length; ki++) {
        var entry = byKey[keys[ki]];
        entry.cands.sort(function (a, b) {
          if (a.rank !== b.rank) return a.rank - b.rank;
          return (b.live ? 1 : 0) - (a.live ? 1 : 0);
        });
        if (!entry.cands.length) continue;
        var urls = [];
        var tailUrls = [];
        for (var ci2 = 0; ci2 < entry.cands.length; ci2++) {
          var candObj = entry.cands[ci2];
          if (candObj.rank <= 1) {
            if (urls.indexOf(candObj.url) === -1) urls.push(candObj.url);
          } else {
            if (tailUrls.indexOf(candObj.url) === -1) tailUrls.push(candObj.url);
          }
        }
        var famUrls = entry.family ? (byFamilyWorking[entry.family] || []) : [];
        for (var fi = 0; fi < famUrls.length; fi++) {
          if (urls.indexOf(famUrls[fi]) === -1) urls.push(famUrls[fi]);
        }
        var pereUrls = findMatchingEpicUrls(entry.name);
        for (var pi = 0; pi < pereUrls.length; pi++) {
          if (urls.indexOf(pereUrls[pi]) === -1) urls.push(pereUrls[pi]);
        }
        for (var ti = 0; ti < tailUrls.length; ti++) {
          if (urls.indexOf(tailUrls[ti]) === -1) urls.push(tailUrls[ti]);
        }
        var masterMatch = findMatchingMasterChannel(entry.name);
        var effectiveRank = entry.cands[0].rank;
        if (effectiveRank > 1 && (famUrls.length || pereUrls.length)) effectiveRank = 1;
        else if (effectiveRank > 2 && masterMatch) effectiveRank = 2;

        var slug = entry.key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('ev-' + ki);
        var code = 'epicm-' + slug + '-' + ki;
        var chItem = {
          channelCode: code,
          index: ki + 1,
          name: entry.name,
          logo: entry.logo,
          uhd: /fhd|uhd|4k|hd\b/i.test(entry.name),
          fav: false,
          now: entry.now,
          next: entry.next,
          time: entry.isLiveEv ? 'EN VIVO' : 'HOY',
          url: urls[0],
          streamUrl: urls[0],
          backupUrls: urls.slice(1, 10),
          masterFallbackCode: masterMatch ? masterMatch.channelCode : '',
          isEpicMenu: true,
          bestRank: effectiveRank,
          isLiveEv: entry.isLiveEv,
          liveAddressList: []
        };
        epicMenuByCode[code] = chItem;
        items.push(chItem);
      }

      items.sort(function (a, b) {
        if (a.isLiveEv !== b.isLiveEv) return a.isLiveEv ? -1 : 1;
        if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
        return a.index - b.index;
      });
      for (var idx = 0; idx < items.length; idx++) items[idx].index = idx + 1;
      return items;
    }

    function decodeHelloHowKv(b64Text) {
      if (typeof atob !== 'function') {
        throw new Error('atob no disponible');
      }
      var clean = String(b64Text || '').trim().replace(/\s+/g, '');
      var bin = atob(clean);
      var bytes = [];
      for (var i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i));
      for (var j = 0; j + 1 < bytes.length; j += 2) {
        var tmp = bytes[j];
        bytes[j] = bytes[j + 1];
        bytes[j + 1] = tmp;
      }
      bytes.reverse();
      var cipherStr = '';
      for (var k = 0; k < bytes.length; k++) cipherStr += String.fromCharCode(bytes[k]);
      // Fast path: Pure Rust WASM AES-128-CBC (zero CryptoJS overhead)
      if (w.XuperWasm && w.XuperWasm.isReady && w.XuperWasm.isReady()) {
        try {
          var rawBin = atob(cipherStr.trim().replace(/\s+/g, ''));
          var cBytes = new Uint8Array(rawBin.length);
          for (var ci = 0; ci < rawBin.length; ci++) cBytes[ci] = rawBin.charCodeAt(ci);
          var kBytes = w.XuperWasm.strToUtf8('RT1zdnBRcVZvSU1t');
          var ivBytes = w.XuperWasm.strToUtf8('bkmlmKnk9i5Khs9n');
          var dec = w.XuperWasm.aes128CbcDecrypt(kBytes, ivBytes, cBytes);
          if (dec && dec.length > 0) {
            var wPlain = w.XuperWasm.utf8ToStr(dec, 0, dec.length);
            if (wPlain) return wPlain;
          }
        } catch (_) {}
      }
      if (!w.CryptoJS || !w.CryptoJS.AES) {
        throw new Error('CryptoJS AES no disponible');
      }
      var key = w.CryptoJS.enc.Utf8.parse('RT1zdnBRcVZvSU1t');
      var iv = w.CryptoJS.enc.Utf8.parse('bkmlmKnk9i5Khs9n');
      var plain = w.CryptoJS.AES.decrypt(cipherStr, key, { iv: iv }).toString(w.CryptoJS.enc.Utf8);
      if (!plain) throw new Error('Payload vacío');
      return plain;
    }

    function parseHelloHowDMY(d, t) {
      var dm = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(d || '').trim());
      if (!dm) return 0;
      var iso = dm[3] + '-' + dm[2] + '-' + dm[1] + 'T' + String(t || '00:00:00').trim() + 'Z';
      return Date.parse(iso) || 0;
    }

    function fetchClientPublicIp() {
      var now = Date.now();
      if (w.__xePublicIp && (now - (w.__xePublicIpTs || 0)) < 10 * 60 * 1000) {
        return Promise.resolve(w.__xePublicIp);
      }
      if (typeof w.fetch !== 'function') return Promise.resolve('127.0.0.1');
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 3000) : null;
      return w.fetch('https://api.ipify.org/', { signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          if (tm) clearTimeout(tm);
          return r && r.ok ? r.text() : '';
        })
        .then(function (txt) {
          var ip = String(txt || '').trim();
          if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
            w.__xePublicIp = ip;
            w.__xePublicIpTs = Date.now();
          }
          return w.__xePublicIp || '127.0.0.1';
        })
        .catch(function () {
          if (tm) clearTimeout(tm);
          return w.__xePublicIp || '127.0.0.1';
        });
    }

    function fetchHelloHowLiveEvents() {
      if (typeof w.fetch !== 'function' || !w.CryptoJS) return Promise.resolve([]);
      var url = 'https://hello-how.pages.dev/events.txt';
      var relay = w.XuperRelay;
      if (isTizen3Device() && relay && typeof relay.wrapPortalRequest === 'function') {
        var wr = relay.wrapPortalRequest(url, { method: 'GET' });
        if (wr && wr.relayed) url = wr.url;
      }
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 5000) : null;
      return w.fetch(url, { signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          if (tm) clearTimeout(tm);
          if (!r || !r.ok) return [];
          return r.text();
        })
        .then(function (txt) {
          if (!txt || typeof txt !== 'string') return [];
          var arr = JSON.parse(decodeHelloHowKv(txt));
          if (!Array.isArray(arr)) return [];
          var now = Date.now();
          var out = [];
          var seenLinks = {};
          for (var i = 0; i < arr.length; i++) {
            var a = arr[i];
            if (!a) continue;
            var ev = a.event ? (typeof a.event === 'string' ? JSON.parse(a.event) : a.event) : a;
            if (!ev || ev.visible === false || !ev.links) continue;
            var linksPath = String(ev.links || '').trim();
            if (!linksPath || seenLinks[linksPath]) continue;
            var stMs = parseHelloHowDMY(ev.date, ev.time);
            if (stMs <= 0) continue;
            var endMs = (ev.end_date && ev.end_time) ? parseHelloHowDMY(ev.end_date, ev.end_time) : (stMs + 3 * 3600 * 1000);
            if (endMs < stMs) endMs += 24 * 3600 * 1000;
            if (now < (stMs - 30 * 60 * 1000) || now > endMs) continue;
            seenLinks[linksPath] = true;
            var tA = String(ev.teamAName || '').trim();
            var tB = String(ev.teamBName || '').trim();
            var title = (tA && tB && tA !== tB) ? (tA + ' vs ' + tB) : (tA || tB || ev.eventName || 'Evento en vivo');
            var hhUrl = 'hellohow://' + linksPath.replace(/^\/+/, '');
            var code = 'epicm-hh-' + i;
            var item = {
              channelCode: code,
              index: 900 + i,
              name: title,
              logo: '',
              uhd: false,
              fav: false,
              now: String(ev.eventName || ev.category || 'Deportes en vivo'),
              next: String(ev.category || ''),
              time: 'EN VIVO',
              url: hhUrl,
              streamUrl: hhUrl,
              backupUrls: [],
              isEpicMenu: true,
              isHelloHow: true,
              bestRank: 1,
              isLiveEv: true,
              liveAddressList: []
            };
            epicMenuByCode[code] = item;
            out.push(item);
          }
          return out;
        })
        .catch(function () {
          if (tm) clearTimeout(tm);
          return [];
        });
    }

    function resolveHelloHowEventStreams(hhUrl) {
      var rel = String(hhUrl || '').replace(/^hellohow:\/\//i, '');
      var fullUrl = /^https?:\/\//i.test(rel) ? rel : ('https://hello-how.pages.dev/' + rel.replace(/^\/+/, ''));
      var relay = w.XuperRelay;
      var fetchUrl = fullUrl;
      var fetchHdrs = {};
      if (isTizen3Device() && relay && typeof relay.wrapPortalRequest === 'function') {
        var wr = relay.wrapPortalRequest(fullUrl, { method: 'GET' });
        if (wr && wr.relayed) {
          fetchUrl = wr.url;
          fetchHdrs = wr.options.headers || {};
        }
      }
      return w.fetch(fetchUrl, { headers: fetchHdrs }).then(function (r) {
        if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
        return r.text();
      }).then(function (txt) {
        var arr = JSON.parse(decodeHelloHowKv(txt));
        if (!Array.isArray(arr) || !arr.length) return [];
        return fetchClientPublicIp().then(function (pubIp) {
          var cands = [];
          for (var i = 0; i < arr.length; i++) {
            var st = arr[i];
            if (!st) continue;
            var raw = String(st.link || st.url || '').trim();
            var hdrs = {};
            if (raw.indexOf('|') !== -1) {
              var parts = raw.split('|');
              raw = parts[0].trim();
              var kvs = parts.slice(1).join('|').split('&');
              for (var ki = 0; ki < kvs.length; ki++) {
                var eq = kvs[ki].indexOf('=');
                if (eq > 0) {
                  var hk = kvs[ki].slice(0, eq).trim().toLowerCase();
                  var hv = kvs[ki].slice(eq + 1).trim();
                  if (hk === 'referer') hdrs.Referer = hv;
                  else if (hk === 'origin') hdrs.Origin = hv;
                  else if (hk === 'user-agent') hdrs['User-Agent'] = hv;
                }
              }
            }
            if (/\.mpd(\?|$)/i.test(raw)) continue;
            if (!raw && st.tokenApi) {
              try {
                var ta = JSON.parse(st.tokenApi);
                var tType = String(ta.type || '').toLowerCase();
                if ((tType === 'ls' || ta.default_string) && /^https?:\/\//i.test(ta.url || '')) {
                  var tgt = String(ta.url);
                  var mPath = /^https?:\/\/[^\/]+(\/[^?#]*)/i.exec(tgt);
                  var segs = (mPath ? mPath[1] : '').split('/').filter(Boolean);
                  if (segs.length >= 2 && w.CryptoJS && w.CryptoJS.SHA1) {
                    var slugSeg = segs[segs.length - 2];
                    var defStr = ta.default_string || '9HY(#b1q6';
                    var ts = Math.floor(Date.now() / 1000);
                    var sig = w.CryptoJS.SHA1(slugSeg + defStr + ts + pubIp).toString(w.CryptoJS.enc.Hex);
                    raw = tgt + (tgt.indexOf('?') !== -1 ? '&' : '?') + 'token=' + sig + '-' + (ts + 77) + '-' + ts;
                  }
                } else if (tType === 'embed' && ta.api && !isTizen3Device()) {
                  var apiUrl = String(ta.api).split('|')[0].trim();
                  if (/^https?:\/\//i.test(apiUrl)) raw = 'embed://' + apiUrl;
                }
              } catch (_) {}
            }
            if (/^(https?|embed):\/\//i.test(raw)) {
              cands.push({ url: raw, headers: Object.keys(hdrs).length ? hdrs : null });
            }
          }
          return cands;
        });
      });
    }

    function fetchStreamTpChannels() {
      var now = Date.now();
      if (w.__xeStpCache && (now - (w.__xeStpCacheTs || 0)) < 5 * 60 * 1000 && w.__xeStpCache.length) {
        return Promise.resolve(w.__xeStpCache);
      }
      var deadMap = w.__xeDeadUrls || (w.__xeDeadUrls = {});
      return Promise.all([
        epicTextFetch('https://streamtp99a.sbs/', { 'Accept': 'text/html' }, 5000).catch(function () { return ''; }),
        epicFetch('https://streamtp99a.sbs/status.json?id=' + now, 'GET', { 'Accept': 'application/json' }, 3500).catch(function () { return []; })
      ]).then(function (resArr) {
        var html = String(resArr[0] || '');
        var stArr = Array.isArray(resArr[1]) ? resArr[1] : [];
        var stMap = {};
        for (var si = 0; si < stArr.length; si++) {
          var row = stArr[si];
          if (row && row.Canal) stMap[String(row.Canal).toLowerCase()] = String(row.Estado || '').toLowerCase() === 'activo';
        }
        var out = [];
        var re = /['"]([^'"]{2,55})['"]\s*:\s*['"](https?:\/\/streamtp\d*[a-z]*\.sbs\/global\d*\.php\?stream=([a-z0-9_\-]+))['"]/gi;
        var m;
        while ((m = re.exec(html))) {
          var chName = m[1].trim();
          var chUrl = m[2].trim();
          var slug = String(m[3] || '').toLowerCase();
          var active = (slug in stMap) ? stMap[slug] : true;
          if (active === false || deadMap[chUrl]) continue;
          out.push({ name: chName, url: chUrl, fuente: 'streamtp', active: true, isSports: true });
        }
        if (out.length) {
          w.__xeStpCache = out;
          w.__xeStpCacheTs = Date.now();
        }
        return out;
      });
    }

    function fetchKsdChannels() {
      var now = Date.now();
      if (w.__xeKsdCache && (now - (w.__xeKsdCacheTs || 0)) < 5 * 60 * 1000 && w.__xeKsdCache.length) {
        return Promise.resolve(w.__xeKsdCache);
      }
      return epicTextFetch('https://embed.ksdjugfssddeports.com/', { 'Accept': 'text/html' }, 5000).then(function (html) {
        var txt = String(html || '');
        var regPos = txt.indexOf('id="regionales"');
        var out = [];
        var cardRe = /<div class="channel-name">([^<]+)<\/div>[\s\S]{0,180}?<a href="(https?:\/\/[^"]+)"/gi;
        var m;
        while ((m = cardRe.exec(txt))) {
          var nm = m[1].trim();
          var u = m[2].replace(/&amp;/gi, '&').trim();
          if (!nm || !/^https?:\/\//i.test(u)) continue;
          if (w.__xeDeadUrls && w.__xeDeadUrls[u]) continue;
          var isSp = (regPos === -1) || (m.index < regPos) || /espn|fox|tnt sports|tyc|directv|dsports|liga\s*1|dazn|movistar|bein|tudn|azteca deportes|win/i.test(nm);
          out.push({ name: nm, url: u, fuente: 'ksd', active: true, isSports: isSp });
        }
        if (out.length) {
          w.__xeKsdCache = out;
          w.__xeKsdCacheTs = Date.now();
        }
        return out;
      }).catch(function () { return w.__xeKsdCache || []; });
    }

    function fetchPirloTvChannels() {
      var now = Date.now();
      if (w.__xePirloCache && (now - (w.__xePirloCacheTs || 0)) < 5 * 60 * 1000 && w.__xePirloCache.length) {
        return Promise.resolve(w.__xePirloCache);
      }
      return epicTextFetch('https://pirlotv.la/canales.php', { 'Accept': 'text/html' }, 5000).then(function (html) {
        var txt = String(html || '');
        var out = [];
        var currentName = '';
        var re = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{1,120}?)<\/a>/gi;
        var m;
        while ((m = re.exec(txt))) {
          var href = m[1].trim();
          var label = m[2].replace(/<[^>]+>/g, '').trim();
          if (!label || /pirlo tv|canales|dmca|aviso/i.test(label)) continue;
          if (href === '#') {
            currentName = label.replace(/\s*\(En Vivo.*\)$/i, '').replace(/\s*\(DirecTV.*\)$/i, '').trim();
          } else if (href.indexOf('https://pirlotv.la/') === 0 && !/pirlotv\.la\/$/i.test(href)) {
            var chTitle = currentName || label;
            var cleanHref = href.replace(/&amp;/gi, '&');
            if (!chTitle || (w.__xeDeadUrls && w.__xeDeadUrls[cleanHref])) continue;
            out.push({ name: chTitle, url: cleanHref, fuente: 'pirlotv', active: true, isSports: true });
          }
        }
        if (out.length) {
          w.__xePirloCache = out;
          w.__xePirloCacheTs = Date.now();
        }
        return out;
      }).catch(function () { return w.__xePirloCache || []; });
    }

    function appendCatalogRowsToBucket(rows, bucketMap, orderList, nameSeenMap, skipLogo, customKeyFn) {
      var deadMap = w.__xeDeadUrls || (w.__xeDeadUrls = {});
      for (var i = 0; i < (rows || []).length; i++) {
        var row = rows[i];
        if (!row || !row.url || !row.name) continue;
        if (row.active === false) continue;
        var mainUrl = String(row.url).trim();
        if (!mainUrl || deadMap[mainUrl]) continue;
        var nm = String(row.name).trim();
        var nl = nm.toLowerCase();
        var fam = typeof customKeyFn === 'function' ? customKeyFn(nm, row) : normalizeMenuFamilyKey(nm);
        var bKey = (fam && fam.length >= 3) ? fam : nl;
        var rank = menuSourceRank(row.fuente || row.fonte, mainUrl);
        if (rank >= 90) continue;
        if (row.prioridad === true) rank = Math.max(0, rank - 1);
        if (!bucketMap[bKey]) {
          bucketMap[bKey] = {
            key: bKey,
            family: fam,
            name: nm,
            logo: skipLogo ? '' : (row.logo || ''),
            now: row.now || 'Señal 24/7',
            next: row.next || (row.isSports === false ? 'TV Internacional' : 'Deportes 24/7'),
            isLiveEv: !!row.active,
            cands: []
          };
          orderList.push(bKey);
        } else if (row.logo && !bucketMap[bKey].logo && !skipLogo) {
          bucketMap[bKey].logo = row.logo;
        }
        if (nameSeenMap) nameSeenMap[nl] = true;
        var cands = bucketMap[bKey].cands;
        var addCandToBucket = function (candUrl, candRank, isLiveFlag) {
          var cu = String(candUrl || '').trim();
          if (!cu || deadMap[cu] || /youtube\.com|youtu\.be|\.mpd(\?|$)/i.test(cu)) return;
          for (var ci = 0; ci < cands.length; ci++) {
            if (cands[ci].url === cu) {
              if (candRank < cands[ci].rank) cands[ci].rank = candRank;
              return;
            }
          }
          cands.push({ url: cu, rank: candRank, live: !!isLiveFlag });
        };
        addCandToBucket(mainUrl, rank, !!row.active);
        if (Array.isArray(row.backupUrls)) {
          for (var bi = 0; bi < row.backupUrls.length; bi++) {
            var bu = row.backupUrls[bi];
            var buStr = String((bu && typeof bu === 'object') ? (bu.url || bu.link || bu.stream || '') : (bu || '')).trim();
            if (buStr) {
              var bRank = Math.max(rank + 1, menuSourceRank('', buStr));
              if (bRank < 90) addCandToBucket(buStr, bRank, !!row.active);
            }
          }
        }
      }
    }

    function finalizeBucketItems(bucketMap, orderList, codePrefix, baseIndex) {
      var out = [];
      for (var ki = 0; ki < orderList.length; ki++) {
        var b = bucketMap[orderList[ki]];
        if (!b || !b.cands || !b.cands.length) continue;
        b.cands.sort(function (a, c) {
          if (a.rank !== c.rank) return a.rank - c.rank;
          return (c.live ? 1 : 0) - (a.live ? 1 : 0);
        });
        var urls = [];
        for (var ci = 0; ci < b.cands.length; ci++) {
          if (urls.indexOf(b.cands[ci].url) === -1) urls.push(b.cands[ci].url);
        }
        var pereUrls = findMatchingEpicUrls(b.name);
        for (var pi = 0; pi < pereUrls.length; pi++) {
          if (urls.indexOf(pereUrls[pi]) === -1) urls.push(pereUrls[pi]);
        }
        var masterMatch = findMatchingMasterChannel(b.name);
        var slug = b.key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('ch-' + ki);
        var code = codePrefix + slug + '-' + ki;
        var chObj = {
          channelCode: code,
          index: (baseIndex || 0) + out.length + 1,
          name: b.name,
          logo: b.logo || '',
          uhd: /fhd|uhd|4k|hd\b/i.test(b.name),
          fav: false,
          now: b.now,
          next: b.next,
          time: b.isLiveEv ? 'EN VIVO' : '24/7',
          url: urls[0],
          streamUrl: urls[0],
          backupUrls: urls.slice(1, 12),
          masterFallbackCode: masterMatch ? masterMatch.channelCode : '',
          isEpicMenu: true,
          bestRank: b.cands[0].rank,
          isLiveEv: !!b.isLiveEv,
          liveAddressList: []
        };
        epicMenuByCode[code] = chObj;
        out.push(chObj);
      }
      return out;
    }

    function normalizeEspnBucketKey(name, row) {
      var s = String(name || '').toLowerCase();
      try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
      var folderStr = row && row.folder ? String(row.folder).toLowerCase() : '';
      try { folderStr = folderStr.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
      s = s.replace(/\|.*$|┃.*$/g, '')
           .replace(/[()]/g, ' ')
           .replace(/\b(pirlotv|bix|latam|lat|oficial|hd|fhd|uhd|4k|sd|op\s*\d+|liviano)\b/g, ' ')
           .replace(/\bmx\b/g, 'mexico')
           .replace(/\bcol\b/g, 'colombia')
           .replace(/\barg\b|\bar\b/g, 'argentina')
           .replace(/\bcl\b/g, 'chile')
           .replace(/\bpe\b/g, 'peru')
           .replace(/\bec\b/g, 'ecuador')
           .replace(/\bbrazil\b|\bbr\b/g, 'brasil')
           .replace(/\bus\b/g, 'usa')
           .replace(/\bespn\s*1\b/g, 'espn');
      if (folderStr && /^(mexico|colombia|argentina|brasil|chile|peru|ecuador|usa|venezuela|bolivia|guatemala)$/.test(folderStr) && s.indexOf(folderStr) === -1) {
        s += ' ' + folderStr;
      }
      return s.replace(/[^a-z0-9+]+/g, '').trim() || 'espn';
    }

    function fetchUnifiedEspnChannels() {
      var now = Date.now();
      if (w.__xeEspnUnifiedCache && (now - (w.__xeEspnUnifiedCacheTs || 0)) < 10 * 60 * 1000 && w.__xeEspnUnifiedCache.length) {
        return Promise.resolve(w.__xeEspnUnifiedCache);
      }
      var masterLiveFetch = Promise.resolve([]);
      if (liveChannelsReal[76182] && liveChannelsCache[76182] && liveChannelsCache[76182].length) {
        masterLiveFetch = Promise.resolve(liveChannelsCache[76182]);
      } else if (w.CactusDirect && typeof w.CactusDirect.connect === 'function') {
        masterLiveFetch = Promise.race([
          w.CactusDirect.connect().then(function (portalCli) {
            if (!portalCli || !portalCli.live) return [];
            return fetchAllLiveColumnPages(portalCli, 76182).then(function (arr) {
              var norm = normalizePortalChannelList(arr || []);
              if (norm.length) {
                liveChannelsCache[76182] = norm;
                liveChannelsCacheTs[76182] = Date.now();
                liveChannelsReal[76182] = true;
              }
              return norm;
            });
          }).catch(function () { return []; }),
          new Promise(function (resolve) { setTimeout(function () { resolve([]); }, 3500); })
        ]);
      }
      return Promise.all([
        fetchEpicSportsChannels().catch(function () { return mergeEpicChannels(null); }),
        fetchPortalCanales().catch(function () { return []; }),
        masterLiveFetch
      ]).then(function (resArr) {
        var t3LogoSkip = isTizen3Device();
        var buckets = {};
        var order = [];
        var seenNames = {};
        var rows = [];
        var espnRe = /espn/i;

        function pushEspnCandidate(ch, defaultFuente, isPrio) {
          if (!ch || !espnRe.test(String(ch.name || ch.nome || ''))) return;
          var u = String(ch.url || ch.streamUrl || '').trim();
          if (!u) return;
          var chName = String(ch.name || ch.nome).trim();
          var fName = String(ch.folder || '').trim();
          if (fName && /^(México|Colombia|Argentina|Brasil|Chile|Perú|Ecuador|USA|Venezuela|Bolivia|Guatemala)$/i.test(fName)) {
            var normN = chName.toLowerCase();
            var normF = fName.toLowerCase();
            try {
              normN = normN.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
              normF = normF.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            } catch (_) {}
            if (normN.indexOf(normF) === -1) {
              chName = chName + ' (' + fName + ')';
            }
          }
          rows.push({
            name: chName,
            url: u,
            backupUrls: Array.isArray(ch.backupUrls) ? ch.backupUrls : [],
            logo: ch.logo || '',
            folder: fName,
            fuente: ch.fuente || ch.fonte || defaultFuente || 'portal',
            prioridad: !!(ch.prioridad || isPrio),
            active: ch.active !== false,
            isSports: true,
            now: ch.now || 'ESPN En Vivo',
            next: fName || ch.next || 'Deportes'
          });
        }

        var staticEspn = w.__ESPN_CHANNELS || [];
        var i;
        for (i = 0; i < staticEspn.length; i++) {
          pushEspnCandidate(staticEspn[i], /epictvparaiphone\.top|perelman/i.test(String(staticEspn[i] && staticEspn[i].url || '')) ? 'perelman' : 'oficial', true);
        }
        var staticEpic = w.__EPIC_SPORTS_CHANNELS || [];
        for (i = 0; i < staticEpic.length; i++) {
          pushEspnCandidate(staticEpic[i], 'perelman', true);
        }
        var dynEpic = Array.isArray(resArr[0]) ? resArr[0] : [];
        for (i = 0; i < dynEpic.length; i++) {
          pushEspnCandidate(dynEpic[i], dynEpic[i] && dynEpic[i].fuente || 'perelman', false);
        }
        var portalAll = Array.isArray(resArr[1]) ? resArr[1] : [];
        for (i = 0; i < portalAll.length; i++) {
          pushEspnCandidate(portalAll[i], 'portal', false);
        }

        var masterPool = (Array.isArray(resArr[2]) && resArr[2].length)
          ? resArr[2]
          : ((liveChannelsCache[76182] && liveChannelsCache[76182].length) ? liveChannelsCache[76182] : getBundledChannels());
        var masterLiveOnly = [];
        for (i = 0; i < (masterPool || []).length; i++) {
          var mc = masterPool[i];
          if (!mc || !espnRe.test(String(mc.name || ''))) continue;
          if (mc.url || mc.streamUrl) {
            pushEspnCandidate(mc, 'portal', false);
          } else if (Array.isArray(mc.liveAddressList) && mc.liveAddressList.length) {
            masterLiveOnly.push(mc);
          }
        }

        appendCatalogRowsToBucket(rows, buckets, order, seenNames, t3LogoSkip, normalizeEspnBucketKey);
        var items = finalizeBucketItems(buckets, order, 'espn-', 0);

        for (i = 0; i < masterLiveOnly.length; i++) {
          var mCh = masterLiveOnly[i];
          var mKey = normalizeEspnBucketKey(mCh.name, mCh);
          var matched = false;
          for (var ji = 0; ji < items.length; ji++) {
            if (normalizeEspnBucketKey(items[ji].name, items[ji]) === mKey) {
              if (!items[ji].masterFallbackCode) items[ji].masterFallbackCode = mCh.channelCode;
              if (!items[ji].liveAddressList || !items[ji].liveAddressList.length) items[ji].liveAddressList = mCh.liveAddressList;
              matched = true;
              break;
            }
          }
          if (!matched) {
            var copyCh = Object.assign({}, mCh, { index: items.length + 1 });
            items.push(copyCh);
          }
        }

        var coreEspnRank = function (ch) {
          var k = normalizeEspnBucketKey(ch && ch.name, ch);
          if (k === 'espn') return 1;
          if (k === 'espn2') return 2;
          if (k === 'espn3') return 3;
          if (k === 'espn4') return 4;
          if (k === 'espn5') return 5;
          if (k === 'espn6') return 6;
          if (k === 'espn7') return 7;
          if (k === 'espnpremium') return 8;
          if (k === 'espntheocho' || k === 'espn8') return 9;
          if (k === 'espnuhd' || k === 'espnu') return 10;
          return 100;
        };
        items.sort(function (a, b) {
          var ra = coreEspnRank(a);
          var rb = coreEspnRank(b);
          if (ra !== rb) return ra - rb;
          return String((a && a.name) || '').localeCompare(String((b && b.name) || ''));
        });

        for (i = 0; i < items.length; i++) {
          items[i].index = i + 1;
        }
        if (items.length) {
          w.__xeEspnUnifiedCache = items;
          w.__xeEspnUnifiedCacheTs = Date.now();
        }
        return items;
      });
    }

    var COUNTRY_S1_CONFIG = {
      m3u_co: { folder: 'Colombia', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/co.m3u' },
      m3u_es: { folder: 'España', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/es.m3u' },
      m3u_mx: { folder: 'México', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/mx.m3u' },
      m3u_ar: { folder: 'Argentina', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ar.m3u' },
      m3u_cl: { folder: 'Chile', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/cl.m3u' },
      m3u_pe: { folder: 'Perú', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/pe.m3u' },
      m3u_ec: { folder: 'Ecuador', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ec.m3u' },
      m3u_bo: { folder: 'Bolivia', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/bo.m3u' },
      m3u_gt: { folder: 'Guatemala', m3uUrl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/gt.m3u' },
      s1_us:  { folder: 'USA', m3uUrl: '' }
    };

    function fetchCountryS1Channels(colId, customM3uUrl, customFolder, customM3uUrls) {
      var cfg = COUNTRY_S1_CONFIG[colId] || {};
      var targetFolder = String(customFolder || cfg.folder || '').trim();
      var m3uListUrls = [];
      if (Array.isArray(customM3uUrls)) m3uListUrls = customM3uUrls.slice();
      else if (customM3uUrl || cfg.m3uUrl) m3uListUrls = [String(customM3uUrl || cfg.m3uUrl || '').trim()];
      var folderParts = targetFolder ? targetFolder.split('|').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean) : [];
      var m3uPromises = m3uListUrls.map(function (u) {
        return u ? fetchM3uPlaylist(u, colId).catch(function () { return []; }) : Promise.resolve([]);
      });
      return Promise.all([
        fetchPortalCanales().catch(function () { return []; }),
        Promise.all(m3uPromises).then(function (arrs) {
          var flat = [];
          for (var ai = 0; ai < arrs.length; ai++) {
            if (Array.isArray(arrs[ai])) flat = flat.concat(arrs[ai]);
          }
          return flat;
        })
      ]).then(function (resArr) {
        var portalAll = Array.isArray(resArr[0]) ? resArr[0] : [];
        var m3uList = Array.isArray(resArr[1]) ? resArr[1] : [];
        var t3LogoSkip = isTizen3Device();
        var buckets = {};
        var order = [];
        var seenNames = {};
        var portalCountryRows = [];
        if (folderParts.length) {
          for (var pi = 0; pi < portalAll.length; pi++) {
            var pc = portalAll[pi];
            if (pc && folderParts.indexOf(String(pc.folder || '').toLowerCase()) !== -1) {
              portalCountryRows.push(pc);
            }
          }
        }
        var m3uRows = [];
        for (var mi = 0; mi < m3uList.length; mi++) {
          var mc = m3uList[mi];
          if (!mc || !(mc.url || mc.streamUrl)) continue;
          m3uRows.push({
            name: mc.name,
            url: mc.url || mc.streamUrl,
            backupUrls: mc.backupUrls || [],
            logo: mc.logo || '',
            fuente: 'm3u',
            active: true,
            isSports: false,
            now: mc.now || 'En vivo',
            next: targetFolder || mc.group || 'TV Internacional'
          });
        }
        appendCatalogRowsToBucket(portalCountryRows, buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(m3uRows, buckets, order, seenNames, t3LogoSkip);
        return finalizeBucketItems(buckets, order, colId + '-', 0);
      });
    }

    function fetchEpicMenuChannels() {
      if (w.__xeEpicMenuCache && (Date.now() - (w.__xeEpicMenuCacheTs || 0)) < MENU_TTL_MS && w.__xeEpicMenuCache.length) {
        return Promise.resolve(w.__xeEpicMenuCache);
      }
      return fetchRawEpicPerelmanChannels().catch(function () {
        return mergeEpicChannels(null);
      }).then(function (pereList) {
        var t3LogoSkip = isTizen3Device();
        var orderMap = {
          dsportsperu: 1, dsports: 1,
          dsports2: 2,
          dsportsplus: 3,
          winsports: 4,
          winsportsplus: 5,
          l1max: 6,
          l1: 7,
          zappingsports: 8,
          zappingsportsplus: 9,
          dtvcplus: 10,
          entelgol: 11,
          entelgolplus: 12,
          futbolcanal: 13,
          vixdeportes: 14,
          bicolorplus: 15,
          bicolorpremium: 16,
          bicolorpremium2: 17
        };
        var nonSportsRe = /^(unitel|unitelscz|reduno|bolivision|atb|boliviatv|teleamazonas|antena3|cuatro|la1|lasexta|telecinco|americatv)$/i;
        var sportsKeywordRe = /dsports|win\s*sports|winsports|zapping\s*sports|deportes|sport|futbol|f[uú]tbol|bicolor|entel\s*gol|l1max|\bl1\b|dtvc|vix\s*deportes|tyc|tnt\s*sports|fox\s*sports|tudn|goltv|dazn/i;
        var seenSlugs = {};
        var sportsItems = [];

        for (var i = 0; i < (pereList || []).length; i++) {
          var pc = pereList[i];
          if (!pc) continue;
          var url = String(pc.url || pc.streamUrl || '').trim();
          var slug = getEpicSlugFromUrl(url, pc.channelCode || pc.name);
          var chName = String(pc.name || '').trim();
          if (!url || !slug || seenSlugs[slug]) continue;
          if (/^espn/i.test(slug) || /\bespn\b/i.test(chName)) continue;
          if (nonSportsRe.test(slug)) continue;
          if (!orderMap[slug] && !sportsKeywordRe.test(chName + ' ' + slug)) continue;
          seenSlugs[slug] = true;

          var code = 'epicm-dep-' + slug;
          var backups = Array.isArray(pc.backupUrls) ? pc.backupUrls.slice() : [];
          var masterMatch = findMatchingMasterChannel(chName);
          var chObj = {
            channelCode: code,
            index: sportsItems.length + 1,
            name: chName,
            logo: t3LogoSkip ? '' : (pc.logo || ''),
            uhd: /fhd|uhd|4k|plus|max/i.test(chName),
            fav: false,
            now: 'En vivo',
            next: 'Deportes En Vivo',
            time: 'EN VIVO',
            url: url,
            streamUrl: url,
            backupUrls: backups,
            masterFallbackCode: masterMatch ? masterMatch.channelCode : '',
            isEpicMenu: true,
            isSports: true,
            sortOrder: orderMap[slug] || 100,
            liveAddressList: []
          };
          epicMenuByCode[code] = chObj;
          sportsItems.push(chObj);
        }

        sportsItems.sort(function (a, b) {
          if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
          return String(a.name || '').localeCompare(String(b.name || ''));
        });
        for (var fi = 0; fi < sportsItems.length; fi++) {
          sportsItems[fi].index = fi + 1;
        }
        if (sportsItems.length) {
          w.__xeEpicMenuCache = sportsItems;
          w.__xeEpicMenuCacheTs = Date.now();
        }
        return sportsItems;
      });
    }

    function fetchEpic247Channels() {
      var now = Date.now();
      if (w.__xeEpic247Cache && (now - (w.__xeEpic247CacheTs || 0)) < 5 * 60 * 1000 && w.__xeEpic247Cache.length) {
        return Promise.resolve(w.__xeEpic247Cache);
      }
      return Promise.all([
        fetchEpicSportsChannels().catch(function () { return mergeEpicChannels(null); }),
        fetchPortalCanales().catch(function () { return []; }),
        fetchPirloTvChannels().catch(function () { return []; }),
        fetchStreamTpChannels().catch(function () { return []; }),
        fetchKsdChannels().catch(function () { return []; })
      ]).then(function (resArr) {
        var t3LogoSkip = isTizen3Device();
        var buckets = {};
        var order = [];
        var seenNames = {};
        var pereRows = (Array.isArray(resArr[0]) ? resArr[0] : []).map(function (pc) {
          return { name: pc.name, url: pc.url, logo: pc.logo, fuente: 'perelman', active: true, isSports: true, now: 'Señal directa 24/7', next: 'Deportes LATAM' };
        });
        var portal247Rows = (Array.isArray(resArr[1]) ? resArr[1] : []).filter(function (x) { return x && x.categoria === 'epic_247'; });
        appendCatalogRowsToBucket(pereRows, buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(portal247Rows, buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(resArr[2], buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(resArr[3], buckets, order, seenNames, t3LogoSkip);
        appendCatalogRowsToBucket(resArr[4], buckets, order, seenNames, t3LogoSkip);
        var items = finalizeBucketItems(buckets, order, 'epicm-247-', 0);
        if (items.length) {
          w.__xeEpic247Cache = items;
          w.__xeEpic247CacheTs = Date.now();
        }
        return items;
      });
    }

    function fetchPortalCategoryChannels() {
      return fetchPortalCanales().then(function (rows) {
        var t3LogoSkip = isTizen3Device();
        var buckets = {};
        var order = [];
        var seenNames = {};
        appendCatalogRowsToBucket(rows || [], buckets, order, seenNames, t3LogoSkip);
        return finalizeBucketItems(buckets, order, 'portal-', 0);
      });
    }

    function decodeBase64ParamUrl(u) {
      try {
        var m = /[?&]r=([A-Za-z0-9+/=_%-]+)/i.exec(String(u || ''));
        if (!m || !m[1] || typeof atob !== 'function') return '';
        var b64 = decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        var decoded = atob(b64).trim();
        return /^https?:\/\//i.test(decoded) ? decoded : '';
      } catch (_) {
        return '';
      }
    }

    function decodeEmbedObfuscatedHtml(html) {
      var out = String(html || '');
      if (typeof atob === 'function') {
        var charArrM = /var\s+\w+\s*=\s*(\[[^\]]+\])\s*;[\s\S]{0,300}?parseInt\(atob\([^)]+\)\.replace\([^)]+\)\)\s*-\s*(\d+)\s*\)/.exec(out);
        if (charArrM && charArrM[1]) {
          try {
            var strs = charArrM[1].match(/"([^"]+)"/g) || [];
            var off = parseInt(charArrM[2], 10) || 0;
            var dec = '';
            for (var ci = 0; ci < strs.length; ci++) {
              var b = strs[ci].slice(1, -1);
              var numStr = atob(b).replace(/\D/g, '');
              if (numStr) dec += String.fromCharCode(parseInt(numStr, 10) - off);
            }
            try { dec = decodeURIComponent(escape(dec)); } catch (_) {}
            if (dec) out += '\n' + dec;
          } catch (_) {}
        }
        var xorM = /var\s+\w+\s*=\s*\[([\d,\s]+)\]\s*,\s*\w+\s*=\s*(\d+)\s*,\s*\w+\s*=\s*(\d+)/.exec(out);
        if (xorM && xorM[1]) {
          try {
            var nums = xorM[1].split(',');
            var p1 = parseInt(xorM[2], 10) || 0;
            var p2 = parseInt(xorM[3], 10) || 0;
            var variants = [[p1, p2], [p2, p1]];
            for (var vi = 0; vi < variants.length; vi++) {
              var k1 = variants[vi][0], k2 = variants[vi][1], candTxt = '';
              for (var ni = 0; ni < nums.length; ni++) {
                var vNum = parseInt(nums[ni], 10);
                if (!isNaN(vNum)) candTxt += String.fromCharCode(((vNum ^ k1) - k2 + 65536) % 256);
              }
              if (/https?:\/\//i.test(candTxt)) out += '\n' + candTxt;
            }
          } catch (_) {}
        }
        var tupleFullRe = /([A-Za-z_$][\w$]*)\s*=\s*(\[\[\d+,"[A-Za-z0-9+/=]+"\]\s*(?:,\s*\[\d+,"[A-Za-z0-9+/=]+"\]\s*)+\])\s*;[\s\S]{0,260}?var\s+\w+\s*=\s*([A-Za-z_$][\w$]*)\(\)\s*\+\s*([A-Za-z_$][\w$]*)\(\)/g;
        var tupleM;
        while ((tupleM = tupleFullRe.exec(out))) {
          try {
            var fn1Re = new RegExp('function\\s+' + tupleM[3].replace(/\$/g, '\\$') + '\\s*\\(\\)\\s*\\{\\s*return\\s+(\\d+)\\s*;?\\s*\\}');
            var fn2Re = new RegExp('function\\s+' + tupleM[4].replace(/\$/g, '\\$') + '\\s*\\(\\)\\s*\\{\\s*return\\s+(\\d+)\\s*;?\\s*\\}');
            var fm1 = fn1Re.exec(out);
            var fm2 = fn2Re.exec(out);
            if (fm1 && fm2) {
              var tKey = parseInt(fm1[1], 10) + parseInt(fm2[1], 10);
              var pairRe = /\[(\d+),"([A-Za-z0-9+/=]+)"\]/g;
              var pairM, pairs = [];
              while ((pairM = pairRe.exec(tupleM[2]))) {
                pairs.push([parseInt(pairM[1], 10), pairM[2]]);
              }
              pairs.sort(function (a, b) { return a[0] - b[0]; });
              var tTxt = '';
              for (var pi = 0; pi < pairs.length; pi++) {
                var rawNum = atob(pairs[pi][1]).replace(/\D/g, '');
                if (rawNum) tTxt += String.fromCharCode(parseInt(rawNum, 10) - tKey);
              }
              if (/https?:\/\//i.test(tTxt)) out += '\n' + tTxt;
            }
          } catch (_) {}
        }
      }
      return out.replace(/\\u0026/gi, '&').replace(/\\x26/gi, '&').replace(/\\u003d/gi, '=').replace(/\\\//g, '/').replace(/&amp;/gi, '&');
    }

    function resolveDirectClientEmbed(startUrl, maxDepth) {
      if (isTizen3Device() || typeof w.fetch !== 'function') {
        return Promise.reject(new Error('Embed directo omitido en Tizen 3.0'));
      }
      var decodedTarget = decodeBase64ParamUrl(startUrl);
      if (!decodedTarget && /[?&](?:url|get)=(https?%3A%2F%2F[^&]+)/i.test(String(startUrl || ''))) {
        try {
          var qm = /[?&](?:url|get)=([^&]+)/i.exec(String(startUrl || ''));
          if (qm && qm[1]) {
            var qDec = decodeURIComponent(qm[1]);
            if (/^https?:\/\//i.test(qDec)) decodedTarget = qDec;
          }
        } catch (_) {}
      }
      var firstUrl = decodedTarget || startUrl;
      var firstRef = decodedTarget ? startUrl : '';

      function step(curUrl, refUrl, depth) {
        if (depth > (maxDepth || 4) || !/^https?:\/\//i.test(curUrl)) {
          return Promise.reject(new Error('Sin m3u8 en embed'));
        }
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 5000) : null;
        var h = {};
        if (refUrl && /^https?:\/\//i.test(refUrl)) h.Referer = refUrl;
        return w.fetch(curUrl, { method: 'GET', headers: h, signal: ctrl ? ctrl.signal : undefined })
          .then(function (r) {
            if (tm) clearTimeout(tm);
            if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
            return r.text();
          })
          .then(function (rawHtml) {
            var html = decodeEmbedObfuscatedHtml(rawHtml);
            if (typeof html === 'string' && (html.indexOf('\\/') !== -1 || html.indexOf('\\u0026') !== -1 || html.indexOf('&amp;') !== -1)) {
              html = html.replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/&amp;/gi, '&');
            }
            var m3uRe = /https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*/gi;
            var m3uM;
            while ((m3uM = m3uRe.exec(html))) {
              if (m3uM[0] && !/\.m3u8\.(?:png|jpg|js|css)/i.test(m3uM[0])) {
                var cleanStream = m3uM[0].replace(/^(https:\/\/[^\/]+):443(\/|$)/i, '$1$2');
                var om = /^(https?:\/\/[^\/]+)/i.exec(curUrl);
                var origin = om ? om[1] : '';
                var isWide = /wideiptv\.top/i.test(curUrl);
                var hdrs = {};
                if (origin) {
                  hdrs.Referer = origin + '/';
                  if (!isWide) hdrs.Origin = origin;
                }
                var wideMeta = null;
                if (isWide) {
                  var wSlugM = /channelSlug\s*:\s*["']([^"']+)["']/i.exec(html) || /\/player\/([^/?#]+)/i.exec(curUrl);
                  var wTokM = /currentToken\s*:\s*["']([^"']+)["']/i.exec(html) || /[?&]token=([^&#]+)/i.exec(cleanStream);
                  var wExpM = /tokenExpiresIn\s*:\s*(\d+)/i.exec(html);
                  wideMeta = {
                    slug: wSlugM ? wSlugM[1] : '',
                    token: wTokM ? decodeURIComponent(wTokM[1]) : '',
                    expiresIn: wExpM ? (parseInt(wExpM[1], 10) || 300) : 300,
                    ref: origin ? (origin + '/') : 'https://wideiptv.top/'
                  };
                }
                return { url: cleanStream, headers: Object.keys(hdrs).length ? hdrs : null, autoReauth: isWide, wideMeta: wideMeta };
              }
            }
            if (/\.mpd(\?|$)/i.test(html)) {
              throw new Error('DASH .mpd no compatible en este extractor');
            }
            var locMatch = html.match(/nuevoDominio\s*=\s*["'](https?:\/\/[^"']+)["']/i) ||
                           html.match(/window\.location\.replace\(\s*["'](https?:\/\/[^"']+)["']/i);
            if (locMatch && locMatch[1]) {
              var nextDom = locMatch[1].replace(/\/+$/, '');
              var nextU = curUrl.replace(/^https?:\/\/[^\/]+/i, nextDom);
              if (nextU !== curUrl) return step(nextU, curUrl, depth + 1);
            }
            if (/embed\.ksdjugfssddeports\.com/i.test(curUrl)) {
              var ksdEm = /embed2\/[a-z0-9_.-]+\.php(?:\?[^"'\s<>]+)?/i.exec(html);
              if (ksdEm && ksdEm[0]) {
                var ksdNext = 'https://embed.ksdjugfssddeports.com/' + ksdEm[0].replace(/^\/+/, '');
                if (ksdNext !== curUrl) return step(ksdNext, curUrl, depth + 1);
              }
            }
            var ifrRe = /<iframe[^>]+src=["']((?:https?:)?\/\/[^"']+)["']/gi;
            var ifr;
            while ((ifr = ifrRe.exec(html))) {
              var ifrU = ifr[1].indexOf('//') === 0 ? ('https:' + ifr[1]) : ifr[1];
              if (ifrU && ifrU !== curUrl && !/chat\.php|instreams\.click\/ad|acscdn|ad\d*\.html|doubleclick|histats|waust|whos\.amung|popads|adsterra/i.test(ifrU)) {
                return step(ifrU, curUrl, depth + 1);
              }
            }
            throw new Error('Sin iframe ni m3u8');
          }, function (err) {
            if (tm) clearTimeout(tm);
            throw err;
          });
      }

      return step(firstUrl, firstRef, 0);
    }

    function fetchEpicRecetaById(recetaId) {
      var rid = String(recetaId || '').trim();
      if (!rid) return Promise.resolve(null);
      w.__xeEpicRecetaCache = w.__xeEpicRecetaCache || {};
      if (w.__xeEpicRecetaCache[rid]) return Promise.resolve(w.__xeEpicRecetaCache[rid]);
      w.__xeEpicRecetaInflight = w.__xeEpicRecetaInflight || {};
      if (w.__xeEpicRecetaInflight[rid]) return w.__xeEpicRecetaInflight[rid];
      var apSess = getEpicApId() || rotateEpicApId();
      w.__xeEpicRecetaInflight[rid] = ensureEpicAccessHeaders({ 'Accept': 'application/json' }, { ap: apSess }).then(function (hdrs) {
        var rUrl = 'https://playlatam.site/receta?id=' + encodeURIComponent(rid);
        return epicFetch(rUrl, 'GET', hdrs, 6000);
      }).then(function (payload) {
        delete w.__xeEpicRecetaInflight[rid];
        var recObj = (payload && typeof payload === 'object') ? (payload.receta || payload) : null;
        if (recObj && typeof recObj === 'object') {
          w.__xeEpicRecetaCache[rid] = recObj;
          return recObj;
        }
        return null;
      }).catch(function () {
        delete w.__xeEpicRecetaInflight[rid];
        return null;
      });
      return w.__xeEpicRecetaInflight[rid];
    }

    function resolveViaEpicReceta(startUrl, recRef) {
      if (isTizen3Device() || typeof w.fetch !== 'function' || !recRef) {
        return Promise.reject(new Error('Receta omitida'));
      }
      var recPromise = (recRef.receta && typeof recRef.receta === 'object')
        ? Promise.resolve(recRef.receta)
        : fetchEpicRecetaById(recRef.recetaId);
      return recPromise.then(function (rec) {
        if (!rec || typeof rec !== 'object') throw new Error('Sin receta');
        if (String(rec.tipo || '').toLowerCase() === 'dash') {
          throw new Error('Receta DASH no compatible en Tizen');
        }
        var pasos = Array.isArray(rec.pasos) ? rec.pasos : [];
        if (!pasos.length) throw new Error('Receta sin pasos');
        var curUrl = String(startUrl || '').trim();
        var om0 = /^(https?:\/\/[^\/]+)/i.exec(curUrl);
        var defaultRef = (rec.ref && /^https?:\/\//i.test(String(rec.ref))) ? String(rec.ref).trim() : (om0 ? (om0[1] + '/') : '');

        function unescapeHtmlStr(s) {
          var t = String(s || '');
          if (t.indexOf('\\/') !== -1 || t.indexOf('\\u0026') !== -1 || t.indexOf('&amp;') !== -1) {
            t = t.replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/&amp;/gi, '&');
          }
          return t;
        }

        function runPaso(pIdx, pageUrl, lastBody) {
          if (pIdx >= pasos.length) {
            if (!/^https?:\/\//i.test(pageUrl)) throw new Error('Receta sin URL final');
            if (/\.mpd(\?|#|$)/i.test(pageUrl)) throw new Error('Receta devolvió DASH');
            var finalRef = defaultRef;
            if (!finalRef) {
              var omF = /^(https?:\/\/[^\/]+)/i.exec(startUrl);
              finalRef = omF ? (omF[1] + '/') : '';
            }
            var hdrs = finalRef ? { Referer: finalRef } : null;
            var renObj = (rec.renueva && typeof rec.renueva === 'object' && rec.renueva.url) ? rec.renueva : null;
            var renMeta = null;
            if (renObj) {
              var paramName = String(renObj.param || 'token');
              var pEsc = paramName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              var tokRe = null;
              try { tokRe = new RegExp('[?&]' + pEsc + '=([^&#]+)', 'i'); } catch (_) {}
              var tokM = tokRe ? tokRe.exec(pageUrl) : null;
              var slugM = /\/(?:player|channel|embed|live|stream)\/([^/?#]+)/i.exec(startUrl) || /\/([^/?#.]+)(?:\?|$)/.exec(startUrl);
              renMeta = {
                url: String(renObj.url),
                param: paramName,
                cuerpo: renObj.cuerpo && typeof renObj.cuerpo === 'object' ? renObj.cuerpo : null,
                campo: String(renObj.campo || 'token'),
                vidaField: String(renObj.vida || 'expires_in'),
                vidaSec: parseInt(renObj.vida_s, 10) || 300,
                antesSec: parseInt(renObj.antes_s, 10) || 60,
                canal: slugM ? slugM[1] : '',
                pase: tokM ? decodeURIComponent(tokM[1]) : '',
                ref: finalRef
              };
            }
            return {
              url: pageUrl.replace(/^(https:\/\/[^\/]+):443(\/|$)/i, '$1$2'),
              headers: hdrs,
              autoReauth: !!finalRef,
              recetaRenueva: renMeta
            };
          }
          var paso = pasos[pIdx] || {};
          if (paso.base64) {
            var b64Key = String(paso.base64).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            try {
              var bRe = new RegExp('[?&]' + b64Key + '=([^&#]+)', 'i');
              var bM = bRe.exec(pageUrl);
              if (bM && bM[1] && typeof atob === 'function') {
                var b64s = decodeURIComponent(bM[1]).replace(/-/g, '+').replace(/_/g, '/');
                while (b64s.length % 4) b64s += '=';
                var decU = atob(b64s).trim();
                if (/^https?:\/\//i.test(decU)) pageUrl = decU;
              }
            } catch (_) {}
            return runPaso(pIdx + 1, pageUrl, '');
          }
          var fetchHtml = lastBody ? Promise.resolve(lastBody) : (function () {
            var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 5500) : null;
            return w.fetch(pageUrl, { method: 'GET', signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
              if (tm) clearTimeout(tm);
              if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
              return r.text();
            }, function (e) {
              if (tm) clearTimeout(tm);
              throw e;
            });
          })();
          return fetchHtml.then(function (rawTxt) {
            var html = unescapeHtmlStr(decodeEmbedObfuscatedHtml(rawTxt));
            var found = '';
            if (paso.busca) {
              try {
                var rx = new RegExp(String(paso.busca), 'i');
                var m = rx.exec(html) || rx.exec(rawTxt);
                if (m) found = unescapeHtmlStr(m[1] || m[0] || '').trim();
              } catch (_) {}
            }
            if (!found) {
              var gm = /https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*/i.exec(html);
              if (gm && gm[0]) found = gm[0].trim();
            }
            if (!found) throw new Error('Paso receta sin coincidencia');
            if (found.indexOf('//') === 0) found = 'https:' + found;
            else if (found.charAt(0) === '/') {
              var omP = /^(https?:\/\/[^\/]+)/i.exec(pageUrl);
              if (omP) found = omP[1] + found;
            }
            return runPaso(pIdx + 1, found, '');
          });
        }

        return runPaso(0, curUrl, '');
      });
    }

    function resolveEpicMenuCandidate(cand) {
      var candObj = (cand && typeof cand === 'object') ? cand : null;
      var u = String(candObj ? (candObj.url || '') : (cand || '')).trim();
      var baseHdrs = (candObj && candObj.headers) ? Object.assign({}, candObj.headers) : null;
      if (u.indexOf('embed://') === 0) {
        return resolveDirectClientEmbed(u.replace(/^embed:\/\//i, ''), 4);
      }
      if (!/^https?:\/\//i.test(u)) return Promise.reject(new Error('URL inválida'));
      if (/\/perelman\/[^/?#]+$/i.test(u) && /playlatam\.site|epictvparaiphone\.top|api\.entrada-sur\.workers\.dev/i.test(u)) {
        u = u.replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
        if (!/\.m3u8(\?|#|$)/i.test(u)) u += '.m3u8';
      }
      if (/\.m3u8(\?|#|$)/i.test(u) || isEpicStreamProxyUrl(u)) {
        var cleanDirect = u.replace(/#mpegurl$/i, '');
        if (/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(cleanDirect) || isEpicStreamProxyUrl(cleanDirect)) {
          return ensureEpicAccessHeaders(baseHdrs, { ap: getEpicApId() || rotateEpicApId() }).then(function (h) {
            return { url: cleanDirect, headers: h, isPulsera: true };
          });
        }
        return Promise.resolve({ url: cleanDirect, headers: baseHdrs });
      }
      var tryServerResolve = function () {
        var apSess = getEpicApId() || rotateEpicApId();
        return ensureEpicAccessHeaders({ 'Accept': 'application/json' }, { ap: apSess }).then(function (rHdrs) {
          var apiUrl = 'https://playlatam.site/resolve?url=' + encodeURIComponent(u) + '&navegador=1';
          return epicFetch(apiUrl, 'GET', rHdrs, 8000).then(function (res) {
            var st = res && typeof res.stream === 'string' ? res.stream.trim() : '';
            if (!/^https?:\/\//i.test(st)) throw new Error((res && res.error) || 'Sin stream');
            if (res.tipo === 'dash' || /\.mpd(\?|$)/i.test(st)) throw new Error('DASH no compatible');
            st = st.replace(/#mpegurl$/i, '').replace(/([?&])[a-zA-Z0-9_]+=\[[A-Z0-9_]+\]/g, '$1').replace(/\?&+/, '?').replace(/&&+/g, '&').replace(/[?&]$/, '');
            var hdrs = {};
            var ref = res && typeof res.ref === 'string' ? res.ref.trim() : '';
            if (/^https?:\/\//i.test(ref)) {
              hdrs.Referer = ref;
              var om = /^(https?:\/\/[^\/]+)/i.exec(ref);
              if (om && om[1]) hdrs.Origin = om[1];
            }
            if (/epictvparaiphone\.top|playlatam\.site/i.test(st)) {
              hdrs = getEpicAccessHeaders(hdrs, { ap: apSess });
            }
            return { url: st, headers: Object.keys(hdrs).length ? hdrs : null };
          });
        });
      };
      var recRef = (w.__xeRecetaRefByUrl && w.__xeRecetaRefByUrl[u]) || null;
      if (/wideiptv\.top|gtazero\.click|futbolenvivotv\.live|golperutv\.xyz|quotarevival\.net|pirlotv\.la|cdplay\.live|playvi\.org|104game\.click|sofayshop\.st|la18hd\.su|streamtp\d*[a-z]*\.sbs|streamx[a-z0-9]*\.sbs|streamec\.st|ksdjugfssddeports\.com|saohgdassregions\.com|pelotalibretv\.net\.pe|tvf90\.com|rdcanais\.org|dadinhodetapioca\.fun|embed\.st|embedsports\.me/i.test(u)) {
        return resolveDirectClientEmbed(u, 4).catch(function () {
          if (recRef) {
            return resolveViaEpicReceta(u, recRef).catch(function () { return tryServerResolve(); });
          }
          return tryServerResolve();
        });
      }
      if (recRef) {
        return resolveViaEpicReceta(u, recRef).catch(function () {
          return resolveDirectClientEmbed(u, 4).catch(function () { return tryServerResolve(); });
        });
      }
      return tryServerResolve();
    }

    function getLimaDateStr(ms) {
      var d = new Date((ms || Date.now()) - 5 * 3600000);
      var y = d.getUTCFullYear();
      var m = d.getUTCMonth() + 1;
      var day = d.getUTCDate();
      return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }

    function normalizeEpicLogoUrl(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s;
      if (s.indexOf('//') === 0) return 'https:' + s;
      if (s.charAt(0) === '/') return 'https://epictvparaiphone.top' + s;
      return 'https://epictvparaiphone.top/' + s;
    }

    function isBlockedEventUrl(u) {
      var s = String(u || '').trim();
      if (!s || !/^https?:\/\//i.test(s)) return true;
      return /\.mpd(\?|#|$)|\/drm\/|cenc|tvf90\.com|tv-90\.com|youtube\.com|youtu\.be|dlive\.sx/i.test(s);
    }

    function isPlayableDirectEventUrl(u) {
      var s = String(u || '').trim();
      if (!s || isBlockedEventUrl(s)) return false;
      if (/\/perelman\/[^/?#]+/i.test(s)) return true;
      if (/\.m3u8(\?|#|$)|\/playlist\.m3u8|\/index\.m3u8|\/manifest\.m3u8|\.(ts|mp4)(\?|#|$)/i.test(s)) return true;
      return false;
    }

    function extractChannelHintFromEventUrl(rawUrl) {
      var u = String(rawUrl || '').trim();
      if (!u) return '';
      if (/[?&]r=[^&]+/i.test(u)) {
        var dec = decodeBase64ParamUrl(u);
        if (dec) u = dec;
      }
      var m = /[?&](?:stream|canal|ch|channel)=([a-z0-9_-]{3,40})/i.exec(u);
      var slug = m ? m[1] : '';
      if (!slug) {
        var m2 = /\/([a-z0-9_-]{3,40})\.(?:php|html?)(\?|#|$)/i.exec(u);
        if (m2) slug = m2[1];
      }
      if (!slug || /^(?:canal\d+|eventos?|global\d*|index|player|embed\d*|capodeportes\d*)$/i.test(slug)) return '';
      return slug.replace(/hd$/i, '').replace(/[_-]+/g, ' ').trim();
    }

    function normalizePerelmanWithMirror(rawUrl) {
      var u = String(rawUrl || '').trim();
      if (!/\/perelman\/[^/?#]+/i.test(u)) return { primary: u, mirror: '' };
      if (/^https?:\/\/epictvparaiphone\.top/i.test(u)) {
        u = u.replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
      } else if (u.charAt(0) === '/') {
        u = 'https://playlatam.site' + u;
      }
      var qPos = u.indexOf('?');
      var basePart = qPos >= 0 ? u.slice(0, qPos) : u;
      var qPart = qPos >= 0 ? u.slice(qPos) : '';
      if (!/\.m3u8$/i.test(basePart)) basePart += '.m3u8';
      var primary = basePart + qPart;
      var slugM = /\/perelman\/([^/?#]+?)(?:\.m3u8)?(?:\?|#|$)/i.exec(basePart);
      var mirror = (slugM && slugM[1]) ? ('https://api.entrada-sur.workers.dev/perelman/' + slugM[1] + '.m3u8') : '';
      return { primary: primary, mirror: mirror };
    }

    function eventSignalPriority(u, isPropia, label) {
      var s = String(u || '').toLowerCase();
      var lbl = String(label || '').toLowerCase();
      if (isPropia || /\/perelman\//i.test(s)) return 0;
      if (/streamtp|instreams|104game|streamec\.st|streame\./i.test(s) || /streamtp|instreams|streame/i.test(lbl)) return 1;
      if (/latam|ksdjugfssddeports|ksd/i.test(s) || /latam|ksd/i.test(lbl)) return 2;
      if (/la18|bix/i.test(s) || /la18|bix/i.test(lbl)) return 3;
      if (/zohan|pirlotv/i.test(s) || /zohan|pirlo/i.test(lbl)) return 4;
      return 5;
    }

    function parseEventStartSec(ev, payloadDate) {
      var ta = Number(ev && ev.t_ahora);
      if (isFinite(ta) && ta > 1000000000) return Math.floor(ta);
      var dt = String((ev && ev.date) || payloadDate || getLimaDateStr(Date.now())).trim();
      var hr = String((ev && ev.hour) || '00:00').trim();
      if (/^\d{1,2}:\d{2}$/.test(hr)) {
        if (hr.length === 4) hr = '0' + hr;
        var parsed = Date.parse(dt + 'T' + hr + ':00-05:00');
        if (isFinite(parsed) && parsed > 0) return Math.floor(parsed / 1000);
      }
      return 0;
    }

    function parseEpicLiveEventsPayload(menuPayload, fetchedAtMs) {
      var nowMs = fetchedAtMs || Date.now();
      var nowSec = Math.floor(nowMs / 1000);
      var payloadDate = String((menuPayload && menuPayload.date) || getLimaDateStr(nowMs));
      var capturedEpoch = Number((menuPayload && (menuPayload.captured_epoch || menuPayload.capturedEpoch)) || 0);
      if (!isFinite(capturedEpoch) || capturedEpoch <= 0) capturedEpoch = nowSec;
      var rawEvents = (menuPayload && (Array.isArray(menuPayload.events) ? menuPayload.events : (Array.isArray(menuPayload.eventos) ? menuPayload.eventos : []))) || [];
      var out = [];

      for (var i = 0; i < rawEvents.length; i++) {
        var ev = rawEvents[i];
        if (!ev || typeof ev !== 'object') continue;
        if (ev.ended === true || ev.oculto === true) continue;
        var senalSt = String(ev.senal || '').toLowerCase().trim();
        if (senalSt === 'rota' || senalSt === 'sin_link') continue;
        if (String(ev.suspendido || '').trim() !== '') continue;

        var startSec = parseEventStartSec(ev, payloadDate);
        var tJugado = Number(ev.t_jugado || 0);
        if (isFinite(tJugado) && tJugado > 0 && nowSec >= tJugado) continue;
        if (!(isFinite(tJugado) && tJugado > 0) && startSec > 0) {
          var elapsedSec = nowSec - startSec;
          if (ev.status !== 'live' && elapsedSec >= 150 * 60) continue;
          if (elapsedSec >= 210 * 60) continue;
        }

        var rawSignals = [];
        var cocinas = Array.isArray(ev.cocinas) ? ev.cocinas : [];
        for (var ci = 0; ci < cocinas.length; ci++) {
          var coc = cocinas[ci];
          if (!coc) continue;
          var cocRecId = (coc && typeof coc === 'object' && coc.receta_id) ? String(coc.receta_id).trim() : '';
          var cocRecObj = (coc && typeof coc === 'object' && coc.receta && typeof coc.receta === 'object') ? coc.receta : null;
          if (Array.isArray(coc.canales)) {
            for (var xi = 0; xi < coc.canales.length; xi++) {
              var chIt = coc.canales[xi];
              if (!chIt) continue;
              rawSignals.push({
                url: typeof chIt === 'string' ? chIt : (chIt.url || chIt.link || chIt.stream || ''),
                propia: !!(coc.propia === true || chIt.propia === true || /perelman/i.test(String(coc.fuente || ''))),
                label: String((chIt && (chIt.publico || chIt.name || chIt.canal || chIt.label)) || coc.fuente || '').trim(),
                fuente: String(coc.fuente || (chIt && chIt.marca) || '').trim(),
                recetaId: String((chIt && typeof chIt === 'object' && chIt.receta_id) || cocRecId || '').trim(),
                receta: (chIt && typeof chIt === 'object' && chIt.receta && typeof chIt.receta === 'object') ? chIt.receta : cocRecObj
              });
            }
          } else {
            rawSignals.push({
              url: typeof coc === 'string' ? coc : (coc.url || coc.link || coc.stream || ''),
              propia: !!(coc && coc.propia === true),
              label: String((coc && (coc.publico || coc.name || coc.canal || coc.fuente || coc.label)) || '').trim(),
              fuente: String((coc && coc.fuente) || '').trim(),
              recetaId: cocRecId,
              receta: cocRecObj
            });
          }
        }
        // Igual que Epic+ Android (h5.f.f0): si ev.cocinas ya trae señales, NO duplicar
        // con channels/channels_alt/channels_sky (solo usar como respaldo si cocinas viene vacío).
        if (!rawSignals.length) {
          var extraArrNames = ['channels', 'channels_alt', 'channels_sky'];
          for (var ea = 0; ea < extraArrNames.length; ea++) {
            var arrE = Array.isArray(ev[extraArrNames[ea]]) ? ev[extraArrNames[ea]] : [];
            for (var hi = 0; hi < arrE.length; hi++) {
              var hObj = arrE[hi];
              if (!hObj) continue;
              rawSignals.push({
                url: typeof hObj === 'string' ? hObj : (hObj.url || hObj.link || hObj.stream || ''),
                propia: !!(hObj && hObj.propia === true),
                label: String((hObj && (hObj.publico || hObj.name || hObj.canal || hObj.label)) || '').trim(),
                fuente: String((hObj && (hObj.marca || hObj.fuente)) || '').trim()
              });
            }
          }
        }

        var cleanedOpts = [];
        var seenUrls = {};
        var hasPerelman = false;
        var matchedChannelHint = '';
        var masterFallbackCode = '';

        function pushCleanOpt(rawUrl, isPropia, lbl, recId, recObj) {
          var u = String(rawUrl || '').trim();
          if (!u) return;
          if (u.charAt(0) === '/' && /\/perelman\//i.test(u)) {
            u = 'https://playlatam.site' + u;
          }
          if (/[?&]r=[^&]+/i.test(u)) {
            var dec = decodeBase64ParamUrl(u);
            if (!dec || isBlockedEventUrl(dec)) return;
            u = dec;
          }
          if (isBlockedEventUrl(u)) return;
          var norm = normalizePerelmanWithMirror(u);
          var finalUrl = norm.primary;
          if (isBlockedEventUrl(finalUrl)) return;
          if (seenUrls[finalUrl]) return;
          seenUrls[finalUrl] = true;
          if (recId || recObj) {
            w.__xeRecetaRefByUrl = w.__xeRecetaRefByUrl || {};
            var refEntry = { recetaId: String(recId || '').trim(), receta: recObj || null };
            w.__xeRecetaRefByUrl[finalUrl] = refEntry;
            if (u !== finalUrl) w.__xeRecetaRefByUrl[u] = refEntry;
          }
          var isPer = isPropia || /\/perelman\//i.test(finalUrl);
          if (isPer) hasPerelman = true;
          var prio = eventSignalPriority(finalUrl, isPer, lbl);
          cleanedOpts.push({
            url: finalUrl,
            mirror: norm.mirror || '',
            propia: isPer,
            prio: prio,
            label: String(lbl || '').trim()
          });
        }

        var channelHints = [];
        function addChHint(h) {
          var sH = String(h || '').trim();
          if (!sH) return;
          if (channelHints.indexOf(sH) === -1) channelHints.push(sH);
        }

        for (var si = 0; si < rawSignals.length; si++) {
          var sig = rawSignals[si];
          if (sig.label && /espn|tnt\s*sports|dsports|win\s*sports|l1\s*max|liga\s*1\s*max|fox\s*sports|fox\s*deportes|tyc\s*sports|tudn|gol\s*per[uú]|movistar|dazn|bein|vtv|directv|sportv|premiere|vix|disney|star\+|teleamazonas|laliga|hypermotion/i.test(sig.label)) {
            if (!matchedChannelHint) matchedChannelHint = sig.label;
            addChHint(sig.label);
          }
          var urlHint = extractChannelHintFromEventUrl(sig.url);
          if (urlHint && /espn|tnt|dsports|win|fox|tyc|tudn|gol|movistar|dazn|bein|vtv|directv|sportv|premiere|vix|laliga|hypermotion|teleamazonas/i.test(urlHint)) {
            if (!matchedChannelHint) matchedChannelHint = urlHint;
            addChHint(urlHint);
          }
          pushCleanOpt(sig.url, sig.propia, sig.label, sig.recetaId, sig.receta);
        }

        for (var hi2 = 0; hi2 < channelHints.length; hi2++) {
          var chH = channelHints[hi2];
          try {
            if (!masterFallbackCode && typeof findMatchingMasterChannel === 'function') {
              var mCh = findMatchingMasterChannel(chH);
              if (mCh && mCh.channelCode) masterFallbackCode = mCh.channelCode;
            }
            if (!hasPerelman && typeof findMatchingEpicUrls === 'function') {
              var injUrls = findMatchingEpicUrls(chH) || [];
              for (var ji = 0; ji < injUrls.length && ji < 2; ji++) {
                pushCleanOpt(injUrls[ji], true, chH);
              }
            }
          } catch (_) {}
        }

        if (!cleanedOpts.length) continue;
        cleanedOpts.sort(function (a, b) {
          if (a.prio !== b.prio) return a.prio - b.prio;
          return 0;
        });

        // Deduplicar opciones redundantes del mismo canal/fuente y limitar a máximo 5 botones visibles
        // (el resto de URLs quedan guardadas en allBackups para respaldo automático silencioso).
        var dedupOpts = [];
        var seenOptKey = {};
        for (var di = 0; di < cleanedOpts.length; di++) {
          var candO = cleanedOpts[di];
          var hostM = /^https?:\/\/([^\/]+)/i.exec(candO.url);
          var hostK = hostM ? hostM[1].toLowerCase() : '';
          var lblK = String(candO.label || '').toLowerCase().replace(/\bopci[oó]n\s*\d+\b/g, '').replace(/[^a-z0-9]/g, '');
          var dKey = (candO.propia ? 'p:' : ('e:' + hostK + ':')) + (lblK || ('idx' + di));
          if (lblK && seenOptKey[dKey]) continue;
          seenOptKey[dKey] = true;
          dedupOpts.push(candO);
        }
        var visibleOpts = dedupOpts.slice(0, 5);

        var evId = String(ev.id || ev.event_id || (payloadDate + '_' + i)).replace(/[^a-zA-Z0-9_-]/g, '_');
        var evTitle = String(ev.description || ev.titulo || ev.title || ev.name || '').trim();
        var homeTeam = String(ev.local || ev.home || ev.equipo_local || '').trim();
        var awayTeam = String(ev.visitante || ev.away || ev.equipo_visitante || '').trim();
        if (!homeTeam && !awayTeam && evTitle) {
          var cleanT = evTitle.replace(/^[^:]{2,36}:\s+/, '');
          var vsParts = cleanT.split(/\s+(?:vs\.?|v\.?|[-–])\s+/i);
          if (vsParts.length >= 2) {
            homeTeam = vsParts[0].trim();
            awayTeam = vsParts.slice(1).join(' - ').trim();
          }
        }
        if (!evTitle) evTitle = (homeTeam && awayTeam) ? (homeTeam + ' vs ' + awayTeam) : (homeTeam || awayTeam || 'Evento en vivo');
        var rawSport = ev.deporte || ev.sport || '';
        var sportName = (rawSport && typeof rawSport === 'object')
          ? String(rawSport.nombre || rawSport.name || rawSport.label || rawSport.clave || 'Otros').trim()
          : String(rawSport || 'Otros').trim();
        if (!sportName) sportName = 'Otros';
        var rawLiga = ev.liga || (ev.filtro_liga && typeof ev.filtro_liga === 'object' ? (ev.filtro_liga.nombre || ev.filtro_liga.name) : '') || ev.league || ev.torneo || '';
        var leagueName = String(rawLiga || '').trim();
        if (!leagueName && ev.description && ev.description.indexOf(':') > 0 && ev.description.indexOf(':') < 38) {
          leagueName = ev.description.slice(0, ev.description.indexOf(':')).trim();
        }
        var countryName = String(ev.pais_es || ev.pais || ev.country || '').trim();

        var allBackups = [];
        for (var bi = 0; bi < cleanedOpts.length; bi++) {
          if (allBackups.indexOf(cleanedOpts[bi].url) === -1) allBackups.push(cleanedOpts[bi].url);
          if (cleanedOpts[bi].mirror && allBackups.indexOf(cleanedOpts[bi].mirror) === -1) allBackups.push(cleanedOpts[bi].mirror);
        }

        var mainCode = 'epicm-ev-' + evId;
        var optionsOut = [];
        for (var oi = 0; oi < visibleOpts.length; oi++) {
          var opt = visibleOpts[oi];
          var optCode = mainCode + '-opt-' + oi;
          var optBackups = [];
          if (opt.mirror && opt.mirror !== opt.url) optBackups.push(opt.mirror);
          var rawLbl = String(opt.label || '').trim();
          var isGenericOptLbl = /^opci[oó]n\s*\d*/i.test(rawLbl);
          var isHdTag = /\bhd\b/i.test(rawLbl);
          var shortLbl = '';
          if (rawLbl && !isGenericOptLbl) {
            shortLbl = rawLbl.slice(0, 14);
          } else if (opt.propia) {
            shortLbl = 'HD';
          } else if (isHdTag) {
            shortLbl = 'HD';
          }
          var optTitle = 'Opción ' + (oi + 1) + (shortLbl ? (' · ' + shortLbl) : '');
          epicMenuByCode[optCode] = {
            channelCode: optCode,
            name: evTitle + ' (' + optTitle + ')',
            url: opt.url,
            streamUrl: opt.url,
            backupUrls: optBackups,
            masterFallbackCode: '',
            isEpicMenu: true,
            isLiveEvent: true
          };
          optionsOut.push({
            index: oi,
            channelCode: optCode,
            label: 'Opción ' + (oi + 1),
            hint: shortLbl,
            propia: opt.propia,
            url: opt.url,
            backupUrls: optBackups
          });
        }

        epicMenuByCode[mainCode] = {
          channelCode: mainCode,
          name: evTitle,
          url: cleanedOpts[0].url,
          streamUrl: cleanedOpts[0].url,
          backupUrls: (cleanedOpts[0].mirror && cleanedOpts[0].mirror !== cleanedOpts[0].url) ? [cleanedOpts[0].mirror] : [],
          masterFallbackCode: '',
          isEpicMenu: true,
          isLiveEvent: true
        };

        out.push({
          id: evId,
          channelCode: mainCode,
          title: evTitle,
          home: homeTeam,
          away: awayTeam,
          homeLogo: normalizeEpicLogoUrl(ev.escudo_local || ev.logo_local || ''),
          awayLogo: normalizeEpicLogoUrl(ev.escudo_visitante || ev.logo_visitante || ''),
          league: leagueName,
          country: countryName,
          sport: sportName,
          status: String(ev.status || '').toLowerCase().trim(),
          minute: (ev.minute !== undefined && ev.minute !== null && ev.minute !== '') ? Number(ev.minute) : null,
          phase: String(ev.phase || ev.tiempo || ev.period || '').trim(),
          scoreHome: (ev.goles_local !== undefined && ev.goles_local !== null) ? String(ev.goles_local) : ((ev.score_local !== undefined && ev.score_local !== null) ? String(ev.score_local) : ''),
          scoreAway: (ev.goles_visitante !== undefined && ev.goles_visitante !== null) ? String(ev.goles_visitante) : ((ev.score_visitante !== undefined && ev.score_visitante !== null) ? String(ev.score_visitante) : ''),
          hour: String(ev.hour || '').trim(),
          date: String(ev.date || payloadDate).trim(),
          startSec: startSec,
          tJugado: (isFinite(tJugado) && tJugado > 0) ? Math.floor(tJugado) : 0,
          destacado: !!(ev.destacado === true || ev.destacado === 1 || ev.featured === true),
          hasPerelman: hasPerelman,
          orden: isFinite(Number(ev.orden)) ? Number(ev.orden) : 9999,
          options: optionsOut
        });
      }

      return {
        ok: true,
        date: payloadDate,
        limaDate: getLimaDateStr(nowMs),
        capturedEpoch: capturedEpoch,
        fetchedAt: nowMs,
        events: out
      };
    }

    function fetchEpicLiveEvents(opts) {
      opts = opts || {};
      var force = !!opts.force;
      var now = Date.now();
      var curLima = getLimaDateStr(now);
      var lastTs = Number(w.__xeEpicMenuHandshakeTs || 0);
      var lastPayload = w.__xeEpicLastMenuPayload || null;
      var ageMs = now - lastTs;
      var lastLima = lastPayload ? getLimaDateStr(lastTs || now) : '';
      var sameDay = !!(lastPayload && lastLima === curLima);

      if (!force && lastPayload && sameDay && ageMs < 240000) {
        return Promise.resolve(parseEpicLiveEventsPayload(lastPayload, lastTs));
      }

      var doFetch = function () {
        if (w.__xeEpicLiveEventsInFlight) return w.__xeEpicLiveEventsInFlight;
        w.__xeEpicLiveEventsInFlight = ensureEpicUserAgent().then(function () {
          return ensureEpicCred(false);
        }).then(function () {
          var hdrs = getEpicAccessHeaders({ 'Accept': 'application/json' }, { includeActiveAp: true });
          return epicFetch(buildEpicMenuUrl(), 'GET', hdrs, 7500);
        }).then(function (menuPayload) {
          w.__xeEpicLiveEventsInFlight = null;
          if (menuPayload && typeof menuPayload === 'object') {
            w.__xeEpicLastMenuPayload = menuPayload;
            w.__xeEpicMenuHandshakeTs = Date.now();
            registerDynamicMirrorsFromPayload(menuPayload);
            return parseEpicLiveEventsPayload(menuPayload, w.__xeEpicMenuHandshakeTs);
          }
          throw new Error('Cartelera /menu vacía');
        }).catch(function (err) {
          w.__xeEpicLiveEventsInFlight = null;
          if (lastPayload && sameDay && ageMs <= 600000) {
            return parseEpicLiveEventsPayload(lastPayload, lastTs);
          }
          throw err;
        });
        return w.__xeEpicLiveEventsInFlight;
      };

      return doFetch();
    }

    w.XuperEpicSports = {
      getAparatoId: getPortalAparatoId,
      getFirmaSig: getEpicFirmaSig,
      ensureCred: ensureEpicCred,
      renewCredOn401: renewCredOn401,
      rotateApId: rotateEpicApId,
      getDeviceProfile: getEpicDeviceProfile,
      getPaString: getEpicPaString,
      buildMenuUrl: buildEpicMenuUrl,
      buildCanalesUrl: buildEpicCanalesUrl,
      getPulseraToken: fetchEpicTokenFresh,
      getCachedToken: getEpicTokenCached,
      resolveCandidate: resolveEpicMenuCandidate,
      fetchChannels: fetchEpicSportsChannels,
      fetchMenuChannels: fetchEpicMenuChannels,
      fetchLiveEvents: fetchEpicLiveEvents,
      fetch247Channels: fetchEpic247Channels,
      fetchPortalChannels: fetchPortalCanales,
      fetchEspnChannels: fetchUnifiedEspnChannels,
      fetchCountryS1Channels: fetchCountryS1Channels
    };

    if (method === '__initEpic') {
      return callback(null, { returnValue: true });
    }

    function parseM3uPlaylist(rawText, sourceUrl) {
      var channels = [];
      var pending = null;
      var adultRe = /18\+|adult|xxx|porn|hentai|er[oó]tic|sex\b/i;
      var limitedRe = /\[geo-blocked\]|\[not 24\/7\]/i;
      var deadMap = w.__xeDeadUrls || (w.__xeDeadUrls = {});
      var totalCount = 0;
      var wasmEntries = null;
      if (w.XuperWasm && w.XuperWasm.isReady && w.XuperWasm.isReady()) {
        try { wasmEntries = w.XuperWasm.parseM3uEntries(rawText); } catch (_) { wasmEntries = null; }
      }
      if (wasmEntries && wasmEntries.length > 0) {
        for (var wi = 0; wi < wasmEntries.length; wi++) {
          var we = wasmEntries[wi];
          var wUrl = String(we.url || '').trim();
          if (!/^https?:\/\//i.test(wUrl)) continue;
          var wExt = String(we.extinf || '');
          var wLogoM = wExt.match(/tvg-logo=["']([^"']*)["']/i);
          var wGrpM = wExt.match(/group-title=["']([^"']*)["']/i);
          var wComma = wExt.lastIndexOf(',');
          var wName = (wComma !== -1 ? wExt.slice(wComma + 1).trim() : '') || ('Canal ' + (totalCount + 1));
          var wGrp = (wGrpM && wGrpM[1]) || 'M3U';
          if (adultRe.test(wName) || adultRe.test(wGrp)) continue;
          if (limitedRe.test(wName) || limitedRe.test(wGrp)) continue;
          if (deadMap[wUrl]) continue;
          channels.push({
            channelCode: 'm3u_' + totalCount + '_' + wName.replace(/[^a-z0-9]/gi, '').slice(0, 12),
            index: totalCount + 1,
            name: wName,
            logo: (wLogoM && wLogoM[1]) || '',
            group: wGrp,
            uhd: /fhd|uhd|4k|1080/i.test(wName),
            fav: false,
            now: 'En vivo',
            next: '',
            time: 'EN VIVO',
            url: wUrl,
            streamUrl: wUrl,
            isM3u: true,
            sourceUrl: sourceUrl || '',
            liveAddressList: []
          });
          totalCount++;
          if (totalCount >= 600) break;
        }
        return channels;
      }
      var lines = String(rawText || '').split(/\r?\n/);
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line) continue;
        if (line.indexOf('#EXTINF:') === 0) {
          var logoMatch = line.match(/tvg-logo=["']([^"']*)["']/i);
          var grpMatch = line.match(/group-title=["']([^"']*)["']/i);
          var commaIdx = line.lastIndexOf(',');
          var chName = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : 'Canal';
          pending = {
            name: chName || 'Canal',
            logo: (logoMatch && logoMatch[1]) || '',
            group: (grpMatch && grpMatch[1]) || 'M3U'
          };
        } else if (line.charAt(0) === '#') {
          continue;
        } else if (/^https?:\/\//i.test(line)) {
          var meta = pending || { name: 'Canal ' + (totalCount + 1), logo: '', group: 'M3U' };
          pending = null;
          if (adultRe.test(meta.name) || adultRe.test(meta.group)) continue;
          if (limitedRe.test(meta.name) || limitedRe.test(meta.group)) continue;
          if (deadMap[line]) continue;
          var chObj = {
            channelCode: 'm3u_' + totalCount + '_' + meta.name.replace(/[^a-z0-9]/gi, '').slice(0, 12),
            index: totalCount + 1,
            name: meta.name,
            logo: meta.logo,
            group: meta.group,
            uhd: /fhd|uhd|4k|1080/i.test(meta.name),
            fav: false,
            now: 'En vivo',
            next: '',
            time: 'EN VIVO',
            url: line,
            streamUrl: line,
            isM3u: true,
            sourceUrl: sourceUrl || '',
            liveAddressList: []
          };
          channels.push(chObj);
          totalCount++;
          if (totalCount >= 600) break;
        } else {
          pending = null;
        }
      }
      for (var c = 0; c < channels.length; c++) {
        channels[c].index = c + 1;
      }
      return channels;
    }

    function buildM3uFetchCandidates(rawUrl) {
      var u = String(rawUrl || '').trim();
      var ghMatch = /^https?:\/\/iptv-org\.github\.io\/iptv\/(.+)$/i.exec(u);
      if (ghMatch) {
        return [
          'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/' + ghMatch[1],
          u
        ];
      }
      var jsdMatch = /^https?:\/\/cdn\.jsdelivr\.net\/gh\/iptv-org\/iptv@gh-pages\/(.+)$/i.exec(u);
      if (jsdMatch) {
        return [
          u,
          'https://iptv-org.github.io/iptv/' + jsdMatch[1]
        ];
      }
      return [u];
    }

    function inferM3uPresetId(columnId, url) {
      if (columnId && String(columnId).indexOf('m3u_') === 0) return String(columnId);
      var s = String(url || '');
      if (/\/languages\/spa\.m3u$/i.test(s)) return 'm3u_spa';
      var cm = /\/countries\/([a-z]{2})\.m3u$/i.exec(s);
      return cm ? ('m3u_' + cm[1].toLowerCase()) : '';
    }

    function getBundledM3uFallback(columnId, sourceUrl) {
      var map = w.__BUNDLED_M3U_LISTS;
      if (!map) return [];
      var key = inferM3uPresetId(columnId, sourceUrl);
      var rows = key ? map[key] : null;
      if (!Array.isArray(rows) || !rows.length) return [];
      var list = [];
      var limitedRe = /\[geo-blocked\]|\[not 24\/7\]/i;
      var deadMap = w.__xeDeadUrls || (w.__xeDeadUrls = {});
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (!Array.isArray(row) || row.length < 2) continue;
        var chName = String(row[0] || ('Canal ' + (i + 1)));
        var chUrl = String(row[1] || '').trim();
        var chLogo = String(row[2] || '');
        if (!/^https?:\/\//i.test(chUrl)) continue;
        if (limitedRe.test(chName) || deadMap[chUrl]) continue;
        var chObj = {
          channelCode: 'm3u_' + i + '_' + chName.replace(/[^a-z0-9]/gi, '').slice(0, 12),
          index: list.length + 1,
          name: chName,
          logo: chLogo,
          group: 'M3U',
          uhd: /fhd|uhd|4k|1080/i.test(chName),
          fav: false,
          now: 'En vivo',
          next: '',
          time: 'EN VIVO',
          url: chUrl,
          streamUrl: chUrl,
          isM3u: true,
          sourceUrl: sourceUrl || '',
          liveAddressList: []
        };
        list.push(chObj);
      }
      return list;
    }

    function fetchM3uTextOnce(targetUrl) {
      if (typeof w.fetch !== 'function') {
        return Promise.reject(new Error('fetch no disponible para M3U'));
      }
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 6000) : null;
      return w.fetch(targetUrl, {
        method: 'GET',
        headers: { 'Accept': '*/*' },
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (tm) clearTimeout(tm);
        if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
        return r.text();
      }).catch(function (err) {
        if (tm) clearTimeout(tm);
        throw err;
      });
    }

    function fetchM3uPlaylist(m3uUrl, columnId) {
      var url = String(m3uUrl || '').trim();
      if (!/^https?:\/\//i.test(url)) {
        return Promise.reject(new Error('URL M3U no válida'));
      }
      // Las listas -S1 curadas solo conservan enlaces verificados; no reinyectar listas remotas sin filtrar.
      var presetKey = inferM3uPresetId(columnId, url);
      if (presetKey && w.__BUNDLED_M3U_LISTS && Array.isArray(w.__BUNDLED_M3U_LISTS[presetKey]) && w.__BUNDLED_M3U_LISTS[presetKey].length) {
        var curatedList = getBundledM3uFallback(columnId, url);
        if (curatedList.length) {
          M3U_MEM_CACHE[url] = { ts: Date.now(), channels: curatedList };
          return Promise.resolve(curatedList);
        }
      }
      var candidates = buildM3uFetchCandidates(url);
      var primaryKey = candidates[0] || url;
      var now = Date.now();
      var mem = M3U_MEM_CACHE[primaryKey] || M3U_MEM_CACHE[url];
      if (mem && (now - mem.ts) < M3U_TTL_MS && mem.channels && mem.channels.length) {
        return Promise.resolve(mem.channels);
      }
      var storageKey = 'xuper.m3u.v3::' + primaryKey;
      try {
        var rawLs = w.localStorage && w.localStorage.getItem(storageKey);
        if (rawLs) {
          var parsedLs = JSON.parse(rawLs);
          if (parsedLs && (now - (parsedLs.ts || 0)) < M3U_TTL_MS && Array.isArray(parsedLs.channels) && parsedLs.channels.length) {
            M3U_MEM_CACHE[primaryKey] = { ts: parsedLs.ts, channels: parsedLs.channels };
            return Promise.resolve(parsedLs.channels);
          }
        }
      } catch (_) {}

      function tryMirror(idx) {
        if (idx >= candidates.length) {
          var fbList = getBundledM3uFallback(columnId, url);
          if (fbList.length) {
            M3U_MEM_CACHE[primaryKey] = { ts: Date.now(), channels: fbList };
            return Promise.resolve(fbList);
          }
          return Promise.reject(new Error('No se pudo cargar la lista M3U'));
        }
        return fetchM3uTextOnce(candidates[idx]).then(function (txt) {
          var list = parseM3uPlaylist(txt, candidates[idx]);
          if (!list.length) throw new Error('Lista M3U vacía');
          M3U_MEM_CACHE[primaryKey] = { ts: Date.now(), channels: list };
          try {
            if (w.localStorage && list.length <= 450) {
              w.localStorage.setItem(storageKey, JSON.stringify({ ts: Date.now(), channels: list }));
            }
          } catch (_) {}
          return list;
        }).catch(function () {
          return tryMirror(idx + 1);
        });
      }

      return tryMirror(0);
    }

    if (method === 'fetchM3u') {
      var targetM3u = params && (params.url || params.m3uUrl || '');
      fetchM3uPlaylist(targetM3u, params && params.columnId).then(function (channels) {
        callback(null, { returnValue: true, channels: channels, url: targetM3u });
      }).catch(function (err) {
        callback(err, { returnValue: false, channels: [], errorText: String((err && err.message) || err) });
      });
      return true;
    }

    if (method === 'liveChannels' && params && (params.columnId === 'espn' || params.columnId === 'ESPN' || params.isEspn)) {
      fetchUnifiedEspnChannels().then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function () {
        var espnFallback = (w.__ESPN_CHANNELS && w.__ESPN_CHANNELS.length) ? w.__ESPN_CHANNELS.slice() : [];
        callback(null, { returnValue: true, channels: espnFallback });
      });
      return true;
    }

    if (method === 'liveChannels' && params && (params.columnId === 'portal_canales' || params.isPortalCanales)) {
      fetchPortalCategoryChannels().then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function () {
        callback(null, { returnValue: true, channels: [] });
      });
      return true;
    }

    if (method === 'liveChannels' && params && (params.columnId === 'epic_sports' || params.isEpicSports)) {
      fetchEpicSportsChannels().then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function () {
        callback(null, { returnValue: true, channels: mergeEpicChannels(null) });
      });
      return true;
    }

    if (method === 'liveEvents') {
      fetchEpicLiveEvents(params || {}).then(function (res) {
        callback(null, Object.assign({ returnValue: true }, res));
      }).catch(function (err) {
        callback(null, { returnValue: false, events: [], errorText: String((err && err.message) || err || 'Error cargando eventos') });
      });
      return;
    }

    if (method === 'liveChannels' && params && (params.columnId === 'epic_events' || params.isEpicEvents)) {
      fetchEpicMenuChannels().then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function () {
        callback(null, { returnValue: true, channels: w.__xeEpicMenuCache || [] });
      });
      return true;
    }

    if (method === 'liveChannels' && params && (params.columnId === 'epic_247' || params.isEpic247)) {
      fetchEpic247Channels().then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function () {
        callback(null, { returnValue: true, channels: w.__xeEpic247Cache || [] });
      });
      return true;
    }

    if (method === 'liveChannels' && params && COUNTRY_S1_CONFIG[params.columnId]) {
      fetchCountryS1Channels(String(params.columnId || ''), params.m3uUrl, params.countryFolder).then(function (channels) {
        callback(null, { returnValue: true, channels: channels });
      }).catch(function (err) {
        callback(err, { returnValue: false, channels: [], errorText: String((err && err.message) || err) });
      });
      return true;
    }

    if (method === 'liveChannels' && params && params.columnId === 'all_search') {
      Promise.all([
        fetchUnifiedEspnChannels().catch(function () { return []; }),
        fetchEpicSportsChannels().catch(function () { return []; }),
        fetchEpicMenuChannels().catch(function () { return []; }),
        fetchEpic247Channels().catch(function () { return []; }),
        fetchPortalCategoryChannels().catch(function () { return []; })
      ]).then(function (groups) {
        var combined = [];
        var seen = {};
        var pushUnique = function (list, catLabel) {
          if (!Array.isArray(list)) return;
          for (var i = 0; i < list.length; i++) {
            var item = list[i];
            if (!item || !item.name) continue;
            var key = String(item.channelCode || item.id || '') + '|' + String(item.name || '').trim().toLowerCase();
            if (seen[key]) continue;
            seen[key] = true;
            if (!item.categoryName && catLabel) item.categoryName = catLabel;
            combined.push(item);
          }
        };
        pushUnique(w.__masterChannelPool, 'Principal');
        pushUnique(groups[0], 'ESPN');
        pushUnique(groups[1], 'Deportes-S1');
        pushUnique(groups[2], 'Deportes En Vivo');
        pushUnique(groups[3], 'Canales 24/7-S1');
        pushUnique(groups[4], 'Portal');
        callback(null, { returnValue: true, channels: combined });
      }).catch(function () {
        callback(null, { returnValue: true, channels: w.__masterChannelPool || [] });
      });
      return true;
    }

    if (method === 'liveChannels' && params && (String(params.columnId || '').indexOf('m3u_') === 0 || (params.m3uUrl && !(Number(params.columnId) > 0)))) {
      var presetM3uMap = {
        m3u_spa: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/languages/spa.m3u',
        m3u_es: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/es.m3u',
        m3u_mx: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/mx.m3u',
        m3u_co: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/co.m3u',
        m3u_ar: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ar.m3u',
        m3u_pe: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/pe.m3u',
        m3u_cl: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/cl.m3u',
        m3u_ec: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/ec.m3u',
        m3u_bo: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/bo.m3u',
        m3u_gt: 'https://cdn.jsdelivr.net/gh/iptv-org/iptv@gh-pages/countries/gt.m3u'
      };
      var m3uEndpoint = params.m3uUrl || presetM3uMap[params.columnId];
      if (m3uEndpoint) {
        fetchM3uPlaylist(m3uEndpoint, params.columnId).then(function (channels) {
          callback(null, { returnValue: true, channels: channels });
        }).catch(function (err) {
          callback(err, { returnValue: false, channels: [], errorText: String((err && err.message) || err) });
        });
        return true;
      }
    }

    if (method === 'resolveLive' && params && /^(https?|hellohow):\/\//i.test(String(params.streamUrl || params.url || ''))) {
      var primaryDirect = String(params.streamUrl || params.url);
      var backupCandidates = [primaryDirect];
      if (Array.isArray(params.backupUrls)) {
        for (var bIdx = 0; bIdx < params.backupUrls.length; bIdx++) {
          if (params.backupUrls[bIdx] && backupCandidates.indexOf(params.backupUrls[bIdx]) === -1) {
            backupCandidates.push(params.backupUrls[bIdx]);
          }
        }
      }
      var poolsToCheck = (w.__ESPN_CHANNELS || []).concat(w.__EPIC_SPORTS_CHANNELS || []);
      for (var pIdx = 0; pIdx < poolsToCheck.length; pIdx++) {
        var pc = poolsToCheck[pIdx];
        if (pc && pc.channelCode === params.channelCode && Array.isArray(pc.backupUrls)) {
          for (var pb = 0; pb < pc.backupUrls.length; pb++) {
            if (pc.backupUrls[pb] && backupCandidates.indexOf(pc.backupUrls[pb]) === -1) {
              backupCandidates.push(pc.backupUrls[pb]);
            }
          }
        }
      }
      var menuEntry = params.channelCode ? epicMenuByCode[params.channelCode] : null;
      if (menuEntry && Array.isArray(menuEntry.backupUrls)) {
        for (var mb = 0; mb < menuEntry.backupUrls.length; mb++) {
          if (menuEntry.backupUrls[mb] && backupCandidates.indexOf(menuEntry.backupUrls[mb]) === -1) {
            backupCandidates.push(menuEntry.backupUrls[mb]);
          }
        }
      }

      if (isTizen3Device()) {
        var chLabelT3 = String((params && params.name) || (menuEntry && menuEntry.name) || (params && params.channelCode) || '');
        if (/espn/i.test(chLabelT3) && w.__BUNDLED_M3U_LISTS && typeof w.__BUNDLED_M3U_LISTS === 'object') {
          var wantNumM = /espn\s*([2-7]|plus|premium|extra|deportes)/i.exec(chLabelT3);
          var wantTag = wantNumM ? wantNumM[1].toLowerCase() : '';
          var m3uKeys = Object.keys(w.__BUNDLED_M3U_LISTS);
          for (var mk = 0; mk < m3uKeys.length; mk++) {
            var arrM = w.__BUNDLED_M3U_LISTS[m3uKeys[mk]];
            if (!Array.isArray(arrM)) continue;
            for (var mi = 0; mi < arrM.length; mi++) {
              var rowM = arrM[mi];
              if (!Array.isArray(rowM) || rowM.length < 2) continue;
              var nmM = String(rowM[0] || '');
              var urlM = String(rowM[1] || '').trim();
              if (!/^http:\/\//i.test(urlM) || !/espn/i.test(nmM)) continue;
              if (wantTag) {
                if (nmM.toLowerCase().indexOf(wantTag) === -1) continue;
              } else if (/espn\s*[2-7]|premium|plus|extra/i.test(nmM)) {
                continue;
              }
              if (backupCandidates.indexOf(urlM) === -1) backupCandidates.push(urlM);
            }
          }
        }
      }

      if (isTizen3Device() && backupCandidates.length > 1) {
        var t3Http = [];
        var t3Other = [];
        for (var t3i = 0; t3i < backupCandidates.length; t3i++) {
          var t3u = backupCandidates[t3i];
          if (/^http:\/\//i.test(String(t3u || ''))) t3Http.push(t3u);
          else t3Other.push(t3u);
        }
        if (t3Http.length) {
          backupCandidates = t3Http.concat(t3Other);
          primaryDirect = backupCandidates[0];
        }
      }

      var liveTicket = (w.__xuperLiveResolveTicket = (w.__xuperLiveResolveTicket || 0) + 1);
      var playAp = rotateEpicApId();
      bumpEpicPaTouch();
      var pulseraRe = /epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev|(?:api\.xupereclectic\.xyz|eclex-playlatam\.eclecticempire03\.workers\.dev|tizenxuper-tv\.pages\.dev)\/stream-proxy/i;
      var isEpicMenuItem = !!(menuEntry && menuEntry.isEpicMenu) || /^(epicm-|epic247-|espn-|wiwy-espn-|epic-|portal-)/i.test(String(params.channelCode || ''));
      if (isEpicMenuItem) {
        if (backupCandidates.length > 12) backupCandidates = backupCandidates.slice(0, 12);
        var verifyMenuManifest = function (checkUrl, checkHdrs) {
          if (typeof w.fetch !== 'function') return Promise.resolve({ url: checkUrl });
          var relay = w.XuperRelay;
          var fetchOnce = function (useRelay, overrideUrl, overrideHdrs, retry401) {
            var targetU = overrideUrl || checkUrl;
            var uReq = targetU;
            var hReq = Object.assign({}, overrideHdrs !== undefined ? overrideHdrs : (checkHdrs || {}));
            if (useRelay && relay && typeof relay.wrapPortalRequest === 'function' && /^https:\/\//i.test(targetU) && !/workers\.dev|localhost|127\.0\.0\.1|10\.0\.2\.2/i.test(targetU)) {
              if (hReq['X-Pulsera'] && !hReq['X-Cookie']) hReq['X-Cookie'] = '__Host-pulsera=' + hReq['X-Pulsera'];
              if (hReq.Referer && !hReq['X-Referer']) hReq['X-Referer'] = hReq.Referer;
              if (hReq.Origin && !hReq['X-Origin']) hReq['X-Origin'] = hReq.Origin;
              var wrp = relay.wrapPortalRequest(targetU, { method: 'GET', headers: hReq });
              if (wrp && wrp.relayed) {
                uReq = wrp.url;
                hReq = wrp.options.headers || hReq;
              }
            }
            var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            var tm = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 3500) : null;
            return w.fetch(uReq, {
              method: 'GET',
              headers: hReq,
              signal: ctrl ? ctrl.signal : undefined
            }).then(function (resp) {
              if (tm) clearTimeout(tm);
              if (resp && resp.status === 401 && !retry401 && !useRelay && isPlaylatamHost(targetU) && hReq['X-Cred']) {
                return renewCredOn401(checkHdrs).then(function (newHdrs) {
                  checkHdrs = newHdrs;
                  return fetchOnce(useRelay, targetU, newHdrs, true);
                });
              }
              if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 0));
              return resp.text().then(function (txt) {
                if (!/#EXTM3U/i.test(txt || '')) throw new Error('Manifiesto no válido');
                if (!isTizen3Device() && !useRelay && !/#EXT-X-STREAM-INF/i.test(txt)) {
                  var pLines = String(txt || '').split(/\r?\n/);
                  var segLines = [];
                  for (var li = 0; li < pLines.length; li++) {
                    var ln = String(pLines[li] || '').trim();
                    if (ln && ln.charAt(0) !== '#') segLines.push(ln);
                  }
                  if (!segLines.length) throw new Error('Manifiesto no válido (sin segmentos)');
                  var lastSeg = segLines[segLines.length - 1];
                  var lastSegUrl = lastSeg;
                  if (!/^https?:\/\//i.test(lastSegUrl)) {
                    try {
                      lastSegUrl = new URL(lastSeg, targetU).toString();
                    } catch (_) {
                      var mBase = /^(https?:\/\/[^\/?#]+)(\/[^?#]*)?/i.exec(targetU);
                      if (mBase) {
                        if (lastSeg.charAt(0) === '/') {
                          lastSegUrl = mBase[1] + lastSeg;
                        } else {
                          var pDir = (mBase[2] || '/').replace(/[^\/]*$/, '');
                          lastSegUrl = mBase[1] + pDir + lastSeg;
                        }
                      }
                    }
                  }
                  if (/^https?:\/\//i.test(lastSegUrl) && !isEpicStreamProxyUrl(targetU) && !pulseraRe.test(targetU) && !/tiktokcdn/i.test(lastSegUrl)) {
                    var sCtrl = typeof AbortController === 'function' ? new AbortController() : null;
                    var sTm = sCtrl ? setTimeout(function () { try { sCtrl.abort(); } catch (_) {} }, 2500) : null;
                    var sHdrs = /epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(lastSegUrl) ? Object.assign({}, checkHdrs || {}) : {};
                    sHdrs.Range = 'bytes=0-31';
                    return w.fetch(lastSegUrl, {
                      method: 'GET',
                      headers: sHdrs,
                      signal: sCtrl ? sCtrl.signal : undefined
                    }).then(function (sResp) {
                      if (sTm) clearTimeout(sTm);
                      if (sResp && (sResp.status === 404 || sResp.status === 410)) {
                        throw new Error('Manifiesto no válido (segmento HTTP ' + sResp.status + ')');
                      }
                      return { url: targetU };
                    }, function () {
                      if (sTm) clearTimeout(sTm);
                      return { url: targetU };
                    });
                  }
                }
                return { url: targetU };
              });
            }, function (err) {
              if (tm) clearTimeout(tm);
              throw err;
            });
          };
          var hasCustomHdrs = !!(checkHdrs && (checkHdrs.Referer || checkHdrs.Origin || checkHdrs['X-Cred'] || checkHdrs['X-Pulsera'] || checkHdrs['X-Llave']));
          var canDirectAvFallback = !pulseraRe.test(checkUrl) && !!(w.CactusAVPlay && w.CactusAVPlay.available());
          var allowBypassIfBrowserBlocked = function (err) {
            var msg = String(err && err.message || '');
            if (/HTTP\s+(404|410|451|5\d\d)|Manifiesto no v/i.test(msg)) throw err;
            if (isTizen3Device()) return { url: checkUrl };
            if (canDirectAvFallback && ((/HTTP\s+403/i.test(msg) && hasCustomHdrs) || /^https?:\/\//i.test(checkUrl) || !/HTTP\s+\d+/i.test(msg))) {
              return { url: checkUrl };
            }
            throw err;
          };
          if (canDirectAvFallback && hasCustomHdrs && (checkHdrs.Referer || checkHdrs.Origin) && !pulseraRe.test(checkUrl)) {
            return Promise.resolve({ url: checkUrl });
          }
          if (/epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev/i.test(checkUrl) && /\/perelman\//i.test(checkUrl) && !isEpicStreamProxyUrl(checkUrl)) {
            var canonPerelman = String(checkUrl).replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
            var mirrorPerelman = canonPerelman.replace(/^https:\/\/playlatam\.site/i, 'https://api.entrada-sur.workers.dev');
            return ensureEpicUserAgent().then(function () {
              return fetchOnce(false, canonPerelman, checkHdrs);
            }).catch(function () {
              return fetchOnce(false, mirrorPerelman, checkHdrs);
            });
          }
          return fetchOnce(false).catch(function (err) {
            var msg = String(err && err.message || '');
            if (/HTTP\s+(403|404|410)/i.test(msg)) {
              try {
                w.__xeDeadUrls = w.__xeDeadUrls || {};
                w.__xeDeadUrls[checkUrl] = Date.now();
              } catch (_) {}
            }
            if (/HTTP\s+(404|410|451|5\d\d)|Manifiesto no v/i.test(msg)) throw err;
            if (/HTTP\s+4\d\d/i.test(msg) && !(hasCustomHdrs && /403/.test(msg))) throw err;
            return allowBypassIfBrowserBlocked(err);
          });
        };
        var unlockStreamWithTizenDownload = function (targetUrl, refererUrl, timeoutMs) {
          return new Promise(function (resolve) {
            try {
              if (!w.tizen || !w.tizen.download || typeof w.tizen.DownloadRequest !== 'function') {
                return resolve(false);
              }
              var done = false;
              var dlId = null;
              var finish = function (ok) {
                if (done) return;
                done = true;
                if (tm) { clearTimeout(tm); tm = null; }
                if (!ok && dlId !== null) {
                  try { w.tizen.download.cancel(dlId); } catch (_) {}
                }
                resolve(!!ok);
              };
              var tm = setTimeout(function () { finish(false); }, timeoutMs || 3800);
              var fn = 'xe_u_' + Date.now() + '.m3u8';
              var req = new w.tizen.DownloadRequest(targetUrl, 'downloads', fn, 'ALL', {
                'Referer': refererUrl || 'https://wideiptv.top/',
                'User-Agent': 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
              });
              dlId = w.tizen.download.start(req, {
                oncompleted: function (_id, fullPath) {
                  try {
                    if (w.tizen.filesystem && typeof w.tizen.filesystem.resolve === 'function' && fullPath) {
                      w.tizen.filesystem.resolve('downloads', function (dir) {
                        try { dir.deleteFile(fullPath, function () {}, function () {}); } catch (_) {}
                      }, function () {}, 'rw');
                    }
                  } catch (_) {}
                  finish(true);
                },
                onfailed: function () { finish(false); },
                oncanceled: function () { finish(false); }
              });
            } catch (_) {
              resolve(false);
            }
          });
        };
        var scheduleWideIptvProactiveRefresh = function (ticket, currentUrl, refreshMeta) {
          if (w.__xeWideRefreshTimer) {
            clearTimeout(w.__xeWideRefreshTimer);
            w.__xeWideRefreshTimer = null;
          }
          if (!refreshMeta) return;
          var isGeneric = !!refreshMeta.url;
          var curPase = isGeneric ? refreshMeta.pase : refreshMeta.token;
          if (!curPase) return;
          if (!isGeneric && !refreshMeta.slug) return;
          var vidaSec = isGeneric ? (refreshMeta.vidaSec || 300) : (refreshMeta.expiresIn || 300);
          var antesSec = isGeneric ? (refreshMeta.antesSec || 60) : 60;
          var delayMs = Math.max(90000, (vidaSec - antesSec) * 1000);
          w.__xeWideRefreshTimer = setTimeout(function () {
            w.__xeWideRefreshTimer = null;
            if (ticket !== w.__xuperLiveResolveTicket) return;
            var vEl = (typeof document !== 'undefined') ? document.getElementById('player-video') : null;
            if (!vEl || !vEl._hlsInstance) return;
            var reqUrl = isGeneric
              ? String(refreshMeta.url).replace(/\{pase\}/g, encodeURIComponent(curPase)).replace(/\{canal\}/g, encodeURIComponent(refreshMeta.canal || ''))
              : 'https://wideiptv.top/api/refresh_token.php';
            var reqOpts = { method: 'POST', headers: { 'Content-Type': 'application/json' } };
            if (isGeneric) {
              if (refreshMeta.cuerpo && typeof refreshMeta.cuerpo === 'object') {
                var bodyObj = {};
                var ks = Object.keys(refreshMeta.cuerpo);
                for (var ki = 0; ki < ks.length; ki++) {
                  var k = ks[ki];
                  var val = refreshMeta.cuerpo[k];
                  bodyObj[k] = (typeof val === 'string')
                    ? val.replace(/\{canal\}/g, refreshMeta.canal || '').replace(/\{pase\}/g, curPase)
                    : val;
                }
                reqOpts.body = JSON.stringify(bodyObj);
              } else {
                reqOpts.method = 'GET';
                delete reqOpts.headers;
              }
            } else {
              reqOpts.body = JSON.stringify({ channel: refreshMeta.slug, current_token: curPase });
            }
            w.fetch(reqUrl, reqOpts).then(function (r) {
              return r && r.ok ? r.json() : null;
            }).then(function (data) {
              if (!data || ticket !== w.__xuperLiveResolveTicket) return;
              var tokField = isGeneric ? (refreshMeta.campo || 'token') : 'token';
              var newTok = data[tokField];
              if (!newTok || (!isGeneric && !data.success)) return;
              var paramName = isGeneric ? (refreshMeta.param || 'token') : 'token';
              var pEsc = String(paramName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              var newUrl = String(currentUrl);
              try {
                var repRe = new RegExp('([?&]' + pEsc + '=)[^&]+', 'i');
                if (repRe.test(newUrl)) newUrl = newUrl.replace(repRe, '$1' + encodeURIComponent(String(newTok)));
              } catch (_) {}
              if (newUrl === currentUrl) return;
              return unlockStreamWithTizenDownload(newUrl, refreshMeta.ref || 'https://wideiptv.top/', 3800).then(function (ok) {
                if (!ok || ticket !== w.__xuperLiveResolveTicket) return;
                if (isGeneric) {
                  refreshMeta.pase = String(newTok);
                  var vf = refreshMeta.vidaField || 'expires_in';
                  if (data[vf]) refreshMeta.vidaSec = parseInt(data[vf], 10) || refreshMeta.vidaSec || 300;
                } else {
                  refreshMeta.token = String(newTok);
                  if (data.expires_in) refreshMeta.expiresIn = parseInt(data.expires_in, 10) || 300;
                }
                if (w.__xuperCurrentStreamMeta) w.__xuperCurrentStreamMeta.url = newUrl;
                var liveV = (typeof document !== 'undefined') ? document.getElementById('player-video') : null;
                if (liveV && liveV._hlsInstance) {
                  try {
                    liveV._hlsInstance.loadSource(newUrl);
                    liveV._hlsInstance.startLoad();
                  } catch (_) {}
                  scheduleWideIptvProactiveRefresh(ticket, newUrl, refreshMeta);
                }
              });
            }).catch(function () {});
          }, delayMs);
        };
        var playResolved = function (idx, resolvedCb) {
          if (liveTicket !== w.__xuperLiveResolveTicket) return;
          if (idx >= backupCandidates.length) {
            var isLiveEvEntry = !!(menuEntry && menuEntry.isLiveEvent);
            var fbCode = !isLiveEvEntry && menuEntry && menuEntry.masterFallbackCode;
            var fbCh = !isLiveEvEntry ? ((fbCode && channelCache[fbCode]) || findMatchingMasterChannel(params.name || (menuEntry && menuEntry.name) || '')) : null;
            if (!isLiveEvEntry && !params._xeMasterFallbackTried && fbCh && fbCh.channelCode && fbCh.channelCode !== params.channelCode && Array.isArray(fbCh.liveAddressList) && fbCh.liveAddressList.length) {
              return serviceCall('resolveLive', {
                channelCode: fbCh.channelCode,
                name: params.name || fbCh.name || 'Canal en vivo',
                liveAddressList: fbCh.liveAddressList,
                _xeMasterFallbackTried: true
              }, function (fbErr, fbRes) {
                if (liveTicket !== w.__xuperLiveResolveTicket) return;
                if (!resolvedCb) return callback(fbErr, fbRes);
                if (fbErr || !fbRes || fbRes.returnValue === false) {
                  if (w.__onStreamError) w.__onStreamError('Señal deportiva no disponible por el momento');
                } else if (fbRes.url && fbRes.url !== '__cactus_live__' && fbRes.url !== '__cactus_avplay__' && typeof w.pn === 'function') {
                  w.pn(fbRes.proxyPath || fbRes.url);
                }
              });
            }
            var _isEpicCh = !!(params.isEpic || /^epic/i.test(String(params.channelCode || '')) || /playlatam|perelman/i.test(String(primaryDirect || '')));
            var _failMsg = isLiveEvEntry
              ? 'Esta opción no tiene señal ahora. Prueba otra opción.'
              : (_isEpicCh ? 'Señal deportiva no disponible (protegida o sin respuesta)' : 'Canal temporalmente sin señal');
            if (resolvedCb) {
              if (w.__onStreamError) w.__onStreamError(_failMsg);
            } else {
              callback(new Error(_failMsg), { returnValue: false, errorText: _failMsg });
            }
            return;
          }
          resolveEpicMenuCandidate(backupCandidates[idx]).then(function (resolved) {
            if (liveTicket !== w.__xuperLiveResolveTicket) return;
            var rUrl = String(resolved.url || '').replace(/^(https:\/\/[^\/]+):443(\/|$)/i, '$1$2');
            var rHdrs = resolved.headers ? Object.assign({}, resolved.headers) : {};
            var rWrappedMap = {};
            var isPulseraResolved = pulseraRe.test(rUrl) || !!resolved.isPulsera;
            if (isPulseraResolved && rUrl.indexOf('epictvparaiphone.top/perelman/') !== -1) {
              rUrl = rUrl.replace(/https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
              if (!/\.m3u8($|\?)/i.test(rUrl)) rUrl += '.m3u8';
            }
            var preStep = ((resolved.autoReauth || resolved.recetaRenueva) && !isPulseraResolved)
              ? unlockStreamWithTizenDownload(rUrl, (resolved.wideMeta && resolved.wideMeta.ref) || (resolved.recetaRenueva && resolved.recetaRenueva.ref) || rHdrs.Referer || 'https://wideiptv.top/', 3800).then(function (unlocked) {
                  if (unlocked) return { url: rUrl, wideUnlocked: true };
                  return verifyMenuManifest(rUrl, rHdrs);
                })
              : verifyMenuManifest(rUrl, rHdrs);
            return preStep.then(function (vRes) {
              if (liveTicket !== w.__xuperLiveResolveTicket) return;
              if (vRes && vRes.url) rUrl = vRes.url;
              var wideUnlockedByDl = !!(vRes && vRes.wideUnlocked);
              if (wideUnlockedByDl) {
                rHdrs = {};
              }
              isPulseraResolved = pulseraRe.test(rUrl) || isPulseraResolved;
              var origDirectClean = String(resolved.url || '').replace(/#mpegurl$/i, '').replace(/^(https:\/\/[^\/]+):443(\/|$)/i, '$1$2');
              var canonDirectClean = origDirectClean.replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
              var allResolvedBackups = [rUrl];
              for (var bk = idx + 1; bk < backupCandidates.length; bk++) {
                var bCand = backupCandidates[bk];
                var bUrl = String((bCand && typeof bCand === 'object') ? (bCand.url || '') : (bCand || '')).trim();
                if (!/^https?:\/\//i.test(bUrl)) continue;
                bUrl = bUrl.replace(/#mpegurl$/i, '').replace(/^(https:\/\/[^\/]+):443(\/|$)/i, '$1$2');
                if (bUrl.indexOf('epictvparaiphone.top/perelman/') !== -1) {
                  bUrl = bUrl.replace(/https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
                  if (!/\.m3u8($|\?)/i.test(bUrl)) bUrl += '.m3u8';
                }
                if (allResolvedBackups.indexOf(bUrl) === -1) allResolvedBackups.push(bUrl);
              }
              if (isPulseraResolved) {
                rHdrs = getEpicAccessHeaders(rHdrs, { ap: playAp });
              } else if (!rHdrs['X-Cred'] && !rHdrs['X-Pulsera']) {
                for (var pi2 = 0; pi2 < allResolvedBackups.length; pi2++) {
                  if (pulseraRe.test(allResolvedBackups[pi2])) {
                    rHdrs = getEpicAccessHeaders(rHdrs, { ap: playAp });
                    break;
                  }
                }
              }
              var _isLiveEvMeta = !!(menuEntry && menuEntry.isLiveEvent);
              var _masterFbMeta = (!_isLiveEvMeta && ((menuEntry && menuEntry.masterFallbackCode) || (function () {
                var m = findMatchingMasterChannel(params.name || (menuEntry && menuEntry.name) || '');
                return (m && m.channelCode && m.channelCode !== params.channelCode) ? m.channelCode : '';
              })())) || '';
              w.__xuperCurrentStreamMeta = {
                url: rUrl,
                originalUrl: resolved.url,
                headers: rHdrs,
                headersByUrl: rWrappedMap,
                isPulsera: isPulseraResolved,
                skipAvOnT3Https: false,
                backupUrls: allResolvedBackups,
                isLiveEvent: _isLiveEvMeta,
                masterFallbackCode: _masterFbMeta
              };
              w.__xuperCurrentBackupUrls = allResolvedBackups;
              var useHlsFirst = wideUnlockedByDl || isPulseraResolved || (isTizen3Device() && /^https:\/\//i.test(rUrl) && !!(w.Hls && w.Hls.isSupported()));
              var activeRefreshMeta = resolved.wideMeta || resolved.recetaRenueva || null;
              if (wideUnlockedByDl && activeRefreshMeta) {
                scheduleWideIptvProactiveRefresh(liveTicket, rUrl, activeRefreshMeta);
              } else if (w.__xeWideRefreshTimer) {
                clearTimeout(w.__xeWideRefreshTimer);
                w.__xeWideRefreshTimer = null;
              }
              if (useHlsFirst && w.CactusAVPlay && typeof w.CactusAVPlay.stop === 'function') {
                try { w.CactusAVPlay.stop(); } catch (_) {}
              }
              if (!useHlsFirst && w.CactusAVPlay && w.CactusAVPlay.available()) {
                var avOk = false;
                var canAutoReauth = !!resolved.autoReauth;
                w.CactusAVPlay.start({
                  url: rUrl,
                  title: params.name || 'Deportes En Vivo',
                  kind: 'live',
                  suppressStreamError: true,
                  headers: Object.keys(rHdrs).length ? rHdrs : undefined,
                  onError: function () {
                    if (liveTicket !== w.__xuperLiveResolveTicket) return;
                    if (avOk && canAutoReauth) {
                      var nowRe = Date.now();
                      w.__xeWideReauthCount = (w.__xeWideReauthTicket === liveTicket) ? (w.__xeWideReauthCount || 0) : 0;
                      w.__xeWideReauthLastTs = (w.__xeWideReauthTicket === liveTicket) ? (w.__xeWideReauthLastTs || 0) : 0;
                      if (w.__xeWideReauthCount < 25 && (nowRe - w.__xeWideReauthLastTs) >= 15000) {
                        w.__xeWideReauthTicket = liveTicket;
                        w.__xeWideReauthCount += 1;
                        w.__xeWideReauthLastTs = nowRe;
                        playResolved(idx, true);
                        return;
                      }
                    }
                    if (avOk && idx + 1 < backupCandidates.length) playResolved(idx + 1, true);
                  }
                }).then(function () {
                  avOk = true;
                }).catch(function () {
                  if (liveTicket !== w.__xuperLiveResolveTicket) return;
                  if (idx + 1 < backupCandidates.length) {
                    playResolved(idx + 1, true);
                  } else if (typeof w.pn === 'function') {
                    w.__xuperSkipAvFallbackNext = true;
                    w.pn(rUrl);
                  }
                });
                if (!resolvedCb) {
                  callback(null, { returnValue: true, url: '__cactus_live__', proxyPath: '__cactus_live__', isHls: true, backupUrls: allResolvedBackups });
                }
                return;
              }
              if (resolvedCb && typeof w.pn === 'function') {
                w.pn(rUrl);
              } else {
                callback(null, { returnValue: true, url: rUrl, proxyPath: rUrl, isHls: true, headers: Object.keys(rHdrs).length ? rHdrs : undefined, backupUrls: allResolvedBackups });
              }
            });
          }).catch(function () {
            var failedCand = backupCandidates[idx];
            var failedUrl = String((failedCand && typeof failedCand === 'object') ? (failedCand.url || '') : (failedCand || '')).trim();
            if (failedUrl && !/(?:epictvparaiphone\.top|playlatam\.site|api\.entrada-sur\.workers\.dev)\/perelman\//i.test(failedUrl)) {
              w.__xeDeadUrls = w.__xeDeadUrls || {};
              w.__xeDeadUrls[failedUrl] = true;
            }
            playResolved(idx + 1, resolvedCb);
          });
        };
        if (primaryDirect.indexOf('hellohow://') === 0) {
          resolveHelloHowEventStreams(primaryDirect).then(function (hhCands) {
            if (liveTicket !== w.__xuperLiveResolveTicket) return;
            backupCandidates = Array.isArray(hhCands) ? hhCands.slice(0, 10) : [];
            playResolved(0, false);
          }).catch(function () {
            if (liveTicket !== w.__xuperLiveResolveTicket) return;
            callback(new Error('Evento deportivo no disponible por el momento'), { returnValue: false, errorText: 'Evento deportivo no disponible por el momento' });
          });
          return true;
        }
        playResolved(0, false);
        return true;
      }
      var primaryNeedsPulsera = pulseraRe.test(primaryDirect);
      var expandedCandidates = [];
      var deferredMirrors = [];
      for (var cIdx = 0; cIdx < backupCandidates.length; cIdx++) {
        var cand = backupCandidates[cIdx];
        if (!cand) continue;
        if (/^https?:\/\/epictvparaiphone\.top\/perelman\//i.test(cand)) {
          cand = cand.replace(/^https?:\/\/epictvparaiphone\.top/i, 'https://playlatam.site');
          if (!/\.m3u8($|\?)/i.test(cand)) cand += '.m3u8';
          if (cIdx === 0) primaryDirect = cand;
        }
        if (/playlatam\.site\/perelman\//i.test(cand)) {
          if (!(isPlaylatamHost(cand) && isPortalCredExpired()) && expandedCandidates.indexOf(cand) === -1) {
            expandedCandidates.push(cand);
          }
          var mirrorCand = cand.replace(/^https:\/\/playlatam\.site/i, 'https://api.entrada-sur.workers.dev');
          if (deferredMirrors.indexOf(mirrorCand) === -1) deferredMirrors.push(mirrorCand);
        }
        if (!(isPlaylatamHost(cand) && isPortalCredExpired()) && expandedCandidates.indexOf(cand) === -1) {
          expandedCandidates.push(cand);
        }
      }
      for (var dmi = 0; dmi < deferredMirrors.length; dmi++) {
        if (expandedCandidates.indexOf(deferredMirrors[dmi]) === -1) expandedCandidates.push(deferredMirrors[dmi]);
      }
      expandedCandidates.sort(function (ua, ub) {
        if (ua === primaryDirect) return -1;
        if (ub === primaryDirect) return 1;
        return menuSourceRank('', ua) - menuSourceRank('', ub);
      });
      if (!expandedCandidates.length) expandedCandidates = backupCandidates.slice();
      backupCandidates = expandedCandidates;
      if (isPlaylatamHost(primaryDirect) && isPortalCredExpired() && backupCandidates.length) {
        primaryDirect = backupCandidates[0];
      }
      var anyNeedsPulsera = primaryNeedsPulsera || backupCandidates.some(function (u) { return pulseraRe.test(u); });
      var hdrPromise = anyNeedsPulsera
        ? ensureEpicAccessHeaders({}, { ap: playAp })
        : Promise.resolve(null);

      hdrPromise.then(function (extraHdrs) {
        if (liveTicket !== w.__xuperLiveResolveTicket) return;
        var streamHdrs = extraHdrs ? Object.assign({}, extraHdrs) : {};
        var wrappedMap = {};
        // En Tizen 3.0 (WebKit 538.1), epictvparaiphone.top / playlatam.site fallan en TLS SNI/ECDSA;
        // enrutar via HTTP Worker con X-Target-Host y X-Cookie: __Host-pulsera.
        if (false && anyNeedsPulsera && isTizen3Device() && w.XuperRelay && typeof w.XuperRelay.wrapPortalRequest === 'function') {
          var wrapUrlIfNeeded = function (u) {
            if (!u || !pulseraRe.test(u)) return u;
            var hObj = Object.assign({}, streamHdrs);
            if (hObj['X-Pulsera'] && !hObj['X-Cookie']) {
              hObj['X-Cookie'] = '__Host-pulsera=' + hObj['X-Pulsera'];
            }
            var wr = w.XuperRelay.wrapPortalRequest(u, { method: 'GET', headers: hObj });
            if (wr && wr.relayed) {
              wrappedMap[wr.url] = wr.options.headers;
              if (!streamHdrs['X-Target-Host']) {
                Object.assign(streamHdrs, wr.options.headers);
              }
              return wr.url;
            }
            return u;
          };
          primaryDirect = wrapUrlIfNeeded(primaryDirect);
          for (var wi = 0; wi < backupCandidates.length; wi++) {
            backupCandidates[wi] = wrapUrlIfNeeded(backupCandidates[wi]);
          }
          if (Object.keys(wrappedMap).length) {
            extraHdrs = streamHdrs;
          }
        }
        w.__xuperCurrentStreamMeta = {
          url: primaryDirect,
          headers: extraHdrs || {},
          headersByUrl: wrappedMap,
          isPulsera: primaryNeedsPulsera,
          backupUrls: backupCandidates
        };
        w.__xuperCurrentBackupUrls = backupCandidates;

        // epictvparaiphone.top / playlatam.site requieren header X-Pulsera y desencapsulado PNG en segmentos .image;
        // en Tizen 3.0, AVPlay nativo tambien falla TLS moderno en streams HTTPS .m3u8 mientras WebKit/Hls.js los reproduce en HD.
        var preferHlsOnT3Https = isTizen3Device() && /^https:\/\//i.test(primaryDirect) && /\.m3u8($|\?)/i.test(primaryDirect) && !!(w.Hls && w.Hls.isSupported());
        if (!primaryNeedsPulsera && !preferHlsOnT3Https && w.CactusAVPlay && w.CactusAVPlay.available()) {
          var tryCandidate = function (idx) {
            if (liveTicket !== w.__xuperLiveResolveTicket) return;
            var curUrl = backupCandidates[idx];
            if ((pulseraRe.test(curUrl) || !!wrappedMap[curUrl]) && typeof w.pn === 'function') {
              try { w.CactusAVPlay.stop(); } catch (_) {}
              w.__xuperCurrentStreamMeta.url = curUrl;
              w.__xuperCurrentBackupUrls = backupCandidates.slice(idx);
              w.pn(curUrl);
              return;
            }
            w.__xuperCurrentStreamMeta.url = curUrl;
            var avResolved = false;
            var avFailedHandled = false;
            var handleAvFailure = function (err) {
              if (avFailedHandled || liveTicket !== w.__xuperLiveResolveTicket) return;
              avFailedHandled = true;
              console.warn('[AVPlay live candidate failed]', idx, curUrl, err);
              if (idx + 1 < backupCandidates.length) {
                tryCandidate(idx + 1);
              } else if (avResolved || (err && err.mpeg2Unsupported)) {
                if (w.__onStreamError) {
                  w.__onStreamError(String((err && err.message) || err || 'Señal interrumpida por el servidor del canal'));
                }
              } else if (typeof w.pn === 'function') {
                w.__xuperSkipAvFallbackNext = true;
                w.pn(primaryDirect);
              } else if (w.__onStreamError) {
                w.__onStreamError(String((err && err.message) || err || 'Canal no disponible por el momento'));
              }
            };
            w.CactusAVPlay.start({
              url: curUrl,
              title: params.name || 'Canal en vivo',
              kind: 'live',
              suppressStreamError: true,
              headers: extraHdrs || undefined,
              onError: function (err) {
                if (avResolved) handleAvFailure(err);
              }
            }).then(function () {
              avResolved = true;
              if (liveTicket !== w.__xuperLiveResolveTicket) return;
              console.log('[AVPlay live direct success]', curUrl);
            }).catch(function (err) {
              if (!avResolved) handleAvFailure(err);
            });
          };
          tryCandidate(0);
          return callback(null, { returnValue: true, url: '__cactus_live__', proxyPath: '__cactus_live__', isHls: true, backupUrls: backupCandidates });
        }
        return callback(null, { returnValue: true, url: primaryDirect, proxyPath: primaryDirect, isHls: true, headers: extraHdrs || undefined, backupUrls: backupCandidates });
      });
      return true;
    }

    try {
      if (!w.CactusDirect || !w.CactusDirect.connect) {
        // Fallbacks automáticos sin arrojar excepción
        if (method === 'home') {
          var rFallback = params.root || 'movies';
          return callback(null, { returnValue: true, root: rFallback, items: getBundledHome(rFallback) });
        }
        if (method === 'detail') {
          var bd = getBundledDetail(params.contentId);
          if (bd) return callback(null, { returnValue: true, item: bd.item, episodes: bd.episodes, seasons: bd.seasons });
        }
        if (method === 'liveChannels') {
          return callback(null, { returnValue: true, channels: getBundledChannels(), isFallback: true });
        }
        if (method === 'liveCategories') {
          return callback(null, { returnValue: true, categories: buildDefaultLiveCategories(false) });
        }
        return setTimeout(function () {
          callback(new Error('CactusDirect no disponible'), { returnValue: false });
        }, 0);
      }

      if (method === 'home' && !params.force && typeof fetch === 'function') {
        var fastRootName = params.root || 'movies';
        var fastDay = getLocalDayStamp();
        if (homeCacheDay !== fastDay) {
          homeCache = {};
          homeCacheDay = fastDay;
          w.__xeFastSnapData = null;
          w.__xeFastSnapPromise = null;
        }
        if (Array.isArray(homeCache[fastRootName]) && homeCache[fastRootName].length > 0) {
          setTimeout(function () {
            callback(null, { returnValue: true, root: fastRootName, items: homeCache[fastRootName], _fastSnapshot: true });
          }, 0);
          return true;
        }
        var fastCanonRoot = (fastRootName === 'pelicula' || fastRootName === 'movies') ? 'movies'
          : (fastRootName === 'serie' || fastRootName === 'series') ? 'series'
          : (fastRootName === 'destacado' || fastRootName === 'featured') ? 'featured'
          : (fastRootName === 'infantil' || fastRootName === 'kids') ? 'kids'
          : (fastRootName === 'anime' ? 'anime' : '');
        if (fastCanonRoot) {
          var getFastSnap = function () {
            if (w.__xeFastSnapData && w.__xeFastSnapData.roots) return Promise.resolve(w.__xeFastSnapData);
            if (w.__xeFastSnapPromise) return w.__xeFastSnapPromise;
            var tFast0 = Date.now();
            var pF = fetch('https://catalog.xupereclectic.xyz/data/home.json', { method: 'GET', cache: 'default' }).then(function (r) {
              if (!r || !r.ok) {
                if (!w.__xeFastCatDiagSent && w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                  w.__xeFastCatDiagSent = true;
                  try { w.XuperRelay.reportError('fast_cat_diag', 'HTTP_' + (r ? r.status : 0) + ' ms=' + (Date.now() - tFast0)); } catch (_) {}
                }
                return null;
              }
              return r.json();
            }).then(function (j) {
              if (!j || !j.roots) return null;
              w.__XE_LQIP_MAP = w.__XE_LQIP_MAP || {};
              w.__XE_ORIG_POSTER_MAP = w.__XE_ORIG_POSTER_MAP || {};
              function toCatHost(u) {
                return u ? String(u).replace('https://xuper-catalog.pages.dev/', 'https://catalog.xupereclectic.xyz/') : u;
              }
              var ks = Object.keys(j.roots);
              var lqipCnt = 0;
              for (var k = 0; k < ks.length; k++) {
                var arr = j.roots[ks[k]] || [];
                for (var idx = 0; idx < arr.length; idx++) {
                  var it = arr[idx];
                  if (!it) continue;
                  if (it.poster) it.poster = toCatHost(it.poster);
                  if (it.backdrop) it.backdrop = toCatHost(it.backdrop);
                  if (it.landscape) it.landscape = toCatHost(it.landscape);
                  if (it.poster && it._lqip) { w.__XE_LQIP_MAP[it.poster] = it._lqip; lqipCnt++; }
                  if (it.backdrop && it._lqip) w.__XE_LQIP_MAP[it.backdrop] = it._lqip;
                  if (it.landscape && it._lqip) w.__XE_LQIP_MAP[it.landscape] = it._lqip;
                  if (it.poster && it._origPoster) w.__XE_ORIG_POSTER_MAP[it.poster] = it._origPoster;
                  if (it.backdrop && it._origBackdrop) w.__XE_ORIG_POSTER_MAP[it.backdrop] = it._origBackdrop;
                  if (it.landscape && it._origBackdrop) w.__XE_ORIG_POSTER_MAP[it.landscape] = it._origBackdrop;
                }
              }
              w.__xeFastSnapData = j;
              if (!w.__xeFastCatDiagSent && w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                w.__xeFastCatDiagSent = true;
                try { w.XuperRelay.reportError('fast_cat_diag', 'OK lqip=' + lqipCnt + ' ms=' + (Date.now() - tFast0)); } catch (_) {}
              }
              return j;
            }).catch(function (fErr) {
              if (!w.__xeFastCatDiagSent && w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                w.__xeFastCatDiagSent = true;
                try { w.XuperRelay.reportError('fast_cat_diag', 'FETCH_ERR ' + String(fErr && fErr.message || fErr).slice(0, 60) + ' ms=' + (Date.now() - tFast0)); } catch (_) {}
              }
              return null;
            });
            var pT = new Promise(function (res) { setTimeout(function () { res(null); }, 3500); });
            w.__xeFastSnapPromise = Promise.race([pF, pT]).then(function (v) {
              if (!v) w.__xeFastSnapPromise = null;
              return v;
            });
            return w.__xeFastSnapPromise;
          };
          getFastSnap().then(function (snap) {
            var items = snap && snap.roots && snap.roots[fastCanonRoot];
            if (Array.isArray(items) && items.length > 0) {
              homeCache[fastRootName] = items;
              callback(null, { returnValue: true, root: fastRootName, items: items, _fastSnapshot: true });
              try { w.CactusDirect.connect().catch(function () {}); } catch (_) {}
              return;
            }
            serviceCall('home', Object.assign({}, params, { force: true }), callback);
          });
          return true;
        }
      }

      w.CactusDirect.connect().then(function (client) {

        function normalizePortalImgUrl(url) {
          if (!url) return '';
          var s = String(url);
          if (/^https?:\/\/[^\/]+\.xyz\/public\/images\//i.test(s)) {
            return s.replace(/^https?:\/\/[^\/]+/i, 'https://joqotx.p27i1en9.com');
          }
          return s;
        }

        function getPosterUrl(node) {
          if (!node) return '';
          var list = node.posterList || [];
          for (var j = 0; j < list.length; j++) {
            if (list[j] && list[j].fileType === 'icon' && list[j].fileUrl) return normalizePortalImgUrl(list[j].fileUrl);
          }
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].fileType === 'poster' && list[i].fileUrl) return normalizePortalImgUrl(list[i].fileUrl);
          }
          for (var k = 0; k < list.length; k++) {
            if (list[k] && list[k].fileUrl) return normalizePortalImgUrl(list[k].fileUrl);
          }
          return normalizePortalImgUrl(node.posterUrl || node.poster || node.fileUrl || node.cover || node.imageUrl || node.landscape || '');
        }

        function getBackdropUrl(node) {
          if (!node) return '';
          var list = node.posterList || [];
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].fileType === 'poster' && list[i].fileUrl) return normalizePortalImgUrl(list[i].fileUrl);
          }
          for (var j = 0; j < list.length; j++) {
            if (list[j] && list[j].fileType === 'stage' && list[j].fileUrl) return normalizePortalImgUrl(list[j].fileUrl);
          }
          return normalizePortalImgUrl(node.backdrop || node.landscape || '');
        }

        if (method === 'home') {
          var rootName = params.root || 'movies';
          var curDayStamp = getLocalDayStamp();
          if (homeCacheDay !== curDayStamp) {
            homeCache = {};
            homeCacheDay = curDayStamp;
          }
          if (!params.force && Array.isArray(homeCache[rootName]) && homeCache[rootName].length > 0) {
            return setTimeout(function() {
              callback(null, { returnValue: true, root: rootName, items: homeCache[rootName] });
            }, 0);
          }
          var fetchShelf = function(colId, pgSize) {
            if (!client || !client.api || !client.catalog || !w.XuperConfig) return Promise.resolve([]);
            return client.api.call(w.XuperConfig.EP.getShelveData, client.catalog._base({
              columnId: colId,
              columnType: '2',
              pageNum: 1,
              pageSize: pgSize || 40,
              encryptVersion: 0
            })).then(function(r) {
              return (r && r.data && r.data.assetList) || [];
            }).catch(function() { return []; });
          };
          var isAnimePortalNode = function(a) {
            if (!a) return false;
            var tStr = '';
            if (typeof a.tags === 'string') tStr = a.tags;
            else if (a.tags && a.tags.join) tStr = a.tags.join(',');
            else if (a.genres && a.genres.join) tStr = a.genres.join(',');
            return /anime|animation|animaci[oó]n|cartoon|dise[ñn]o/i.test(tStr);
          };

          var isKidsPortalNode = function(a) {
            if (!a) return false;
            var tStr = '';
            if (typeof a.tags === 'string') tStr = a.tags;
            else if (a.tags && a.tags.join) tStr = a.tags.join(',');
            else if (a.genres && a.genres.join) tStr = a.genres.join(',');
            var countryStr = String(a.originalCountry || a.country || '');
            if (/horror|terror|thriller|crime|crimen|anime|er[oó]tic|hentai|18\+/i.test(tStr)) return false;
            if (/japan|jap[oó]n|\bjp\b/i.test(countryStr) && /animation|animaci[oó]n/i.test(tStr)) return false;
            if (/cartoon|kids|children|infantil|animation|animaci[oó]n/i.test(tStr)) return true;
            return false;
          };

          var mapServerNode = function(a, catTag, forceKind, extraMeta) {
            if (!a || !(a.contentId || a.id)) return null;
            var titleStr = a.name || a.title || '';
            if (/er[oó]tic|hentai|18\+|tr[aá]iler/i.test(titleStr)) return null;
            var isSer = forceKind === 'serie' || a.programType === 'teleplay' || a.programType === 'series' || String(a.type) === '0' || (a.volumnCount && parseInt(a.volumnCount, 10) > 1);
            var pUrl = getPosterUrl(a);
            if (!pUrl) return null;
            var bUrl = getBackdropUrl(a) || pUrl;
            var rel = String(a.releaseTime || a.releaseDate || '');
            var yr = rel.slice(0, 4) || (a.year ? String(a.year) : '2026');
            var gArr = a.tags ? (typeof a.tags === 'string' ? a.tags.split(',') : a.tags) : (a.genres || []);
            var obj = {
              id: String(a.contentId || a.id),
              contentId: String(a.contentId || a.id),
              rawType: isSer ? '0' : '1',
              type: isSer ? 'teleplay' : 'movie',
              programType: isSer ? 'teleplay' : 'movie',
              title: titleStr,
              alias: a.alias || '',
              category: catTag,
              score: a.score != null ? String(a.score) : '8.0',
              year: yr,
              releaseDate: rel,
              shelveTime: a.shelveTime || a.updateTime || '',
              duration: a.duration || '',
              genres: gArr,
              tags: typeof a.tags === 'string' ? a.tags : (gArr.join ? gArr.join(',') : ''),
              director: a.director || '—',
              actors: a.actorDisplay || a.actors || '—',
              synopsis: a.description || a.synopsis || 'Sin sinopsis disponible.',
              kind: isSer ? 'serie' : 'película',
              poster: pUrl,
              landscape: bUrl,
              backdrop: bUrl,
              country: a.originalCountry || a.country || '',
              volumeCount: parseInt(a.volumnCount || a.volumeCount, 10) || 0,
              updateCount: parseInt(a.updateCount, 10) || 0,
              portal: true,
              _portal: true
            };
            if (extraMeta) {
              if (extraMeta._isTrending) obj._isTrending = true;
              if (extraMeta._trendRank != null) obj._trendRank = extraMeta._trendRank;
              if (extraMeta._rowTag) obj._rowTag = extraMeta._rowTag;
            }
            return obj;
          };

          var isShortBabyNode = function(a) {
            if (!a) return false;
            var nm = String(a.name || a.title || '');
            var tg = typeof a.tags === 'string' ? a.tags : (Array.isArray(a.tags) ? a.tags.join(',') : '');
            if (/bongo\s*(cat|dog)|sesame\s*street|plaza\s*s[eé]samo|topa\s+el|peppa\s*pig|paw\s*patrol|cocomelon|baby\s*shark|mickey|minnie|pluto|snoopy|fraggle\s*rock|diario\s*de\s*greg|wimpy\s*kid|bebefinn|firebuds|gumball|pitufo|smurf|dasher/i.test(nm)) return true;
            if (/\bshort\b/i.test(tg) && /cartoon|animation|animaci[oó]n|family|familia/i.test(tg)) return true;
            return false;
          };
          var isShonenAnimeName = function(nm) {
            return /naruto|shippuden|boruto|dragon\s*ball|one\s*piece|bleach|chainsaw\s*man|demon\s*slayer|kimetsu|jujutsu|attack\s*on\s*titan|shingeki|tokyo\s*ghoul|tokyo\s*revengers|death\s*note|hunter\s*x\s*hunter|my\s*hero\s*academia|boku\s*no\s*hero|solo\s*leveling|sword\s*art\s*online|higurashi|black\s*clover|fullmetal|evangelion|berserk|vinland\s*saga|dan\s*da\s*dan|dandadan|kaiju\s*no|spy\s*x\s*family|frieren|overlord|re:zero|mushoku|shield\s*hero|tate\s*no\s*yuusha/i.test(String(nm || ''));
          };
          var isWesternCartoonNode = function(a) {
            if (!a) return false;
            var nm = String(a.name || a.title || '');
            if (isShortBabyNode(a)) return true;
            if (/los\s*tipos\s*malos|the\s*bad\s*guys|lilo\s*(y|&)\s*stitch|c[oó]mo\s*entrenar\s*a\s*tu\s*drag|zootr[oó]polis|zootopia|toy\s*story|minions|frozen|encanto|elio\b|despicable\s*me|mi\s*villano|ice\s*age|era\s*de\s*hielo|era\s*do\s*gelo|hora\s*de\s*aventura|adventure\s*time|fionna|rick\s*(y|&)\s*morty|simpson|family\s*guy|south\s*park|sponge\s*bob|bob\s*esponja|ben\s*10|scooby|looney\s*tunes|tom\s*(y|&)\s*jerry|marvel|avengers|spider-man|batman|superman|justice\s*league|kung\s*fu\s*panda|shrek|madagascar|cars\b|finding\s*nemo|buscando\s*a\s*nemo|incredibles|incre[ií]bles|ferdinand|christmas|navidad|santa\s*claus/i.test(nm)) return true;
            var cStr = String(a.originalCountry || a.country || '');
            if (/united\s*states|estados\s*unidos|\busa\b|united\s*kingdom|reino\s*unido|canada|france|francia|spain|espa[ñn]a/i.test(cStr) && !/japan|jap[oó]n|\bjp\b/i.test(cStr)) return true;
            return false;
          };
          var isKidsOrAnimeForMovies = function(a) {
            if (!a) return false;
            if (isShortBabyNode(a)) return true;
            var nm = String(a.name || a.title || '');
            if (isShonenAnimeName(nm) || isWesternCartoonNode(a)) return true;
            if (isKidsPortalNode(a) || isAnimePortalNode(a)) return true;
            return false;
          };
          var isUnsafeKidsHome = function(a) {
            if (!a) return true;
            var nm = String(a.name || a.title || '');
            if (isShonenAnimeName(nm)) return true;
            var tg = typeof a.tags === 'string' ? a.tags : (Array.isArray(a.tags) ? a.tags.join(',') : '');
            var cStr = String(a.originalCountry || a.country || '');
            var isPureJp = /japan|jap[oó]n|\bjp\b/i.test(cStr) && !/united\s*states|estados\s*unidos|\busa\b|canada|united\s*kingdom|france|spain|mexico/i.test(cStr);
            var isSafeFamilyAnim = !isPureJp && /animation|animaci[oó]n|cartoon/i.test(tg) && /family|familia/i.test(tg);
            if (/horror|terror|thriller|suspenso|anime|er[oó]tic|hentai|18\+|guerra|\bwar\b/i.test(tg)) return true;
            if (!isSafeFamilyAnim && /crime|crimen/i.test(tg)) return true;
            if (isPureJp && /action|acci[oó]n|drama/i.test(tg) && !/family|familia/i.test(tg)) return true;
            return false;
          };

          var homePromise;
          if (rootName === 'movies' || rootName === 'pelicula') {
            homePromise = Promise.all([fetchShelf(76264, 45), fetchShelf(79105, 35), fetchShelf(76290, 20), fetchShelf(76263, 45)]).then(function(lists) {
              var out = [];
              var topMovies = lists[2] || [];
              for (var t = 0; t < topMovies.length; t++) {
                if (isKidsOrAnimeForMovies(topMovies[t])) continue;
                var tm = mapServerNode(topMovies[t], 'pelicula', 'película', { _isTrending: true, _trendRank: t });
                if (tm) out.push(tm);
              }
              var theatrical = lists[1] || [];
              for (var th = 0; th < theatrical.length; th++) {
                if (isKidsOrAnimeForMovies(theatrical[th])) continue;
                var mTh = mapServerNode(theatrical[th], 'pelicula', 'película', { _rowTag: 'theatrical' });
                if (mTh) out.push(mTh);
              }
              var y26 = lists[0] || [];
              for (var y = 0; y < y26.length; y++) {
                if (isKidsOrAnimeForMovies(y26[y])) continue;
                var mY = mapServerNode(y26[y], 'pelicula', 'película', { _rowTag: 'year2026' });
                if (mY) out.push(mY);
              }
              var allM = lists[3] || [];
              for (var i = 0; i < allM.length; i++) {
                if (isKidsOrAnimeForMovies(allM[i])) continue;
                var m = mapServerNode(allM[i], 'pelicula', 'película');
                if (m) out.push(m);
              }
              return out;
            });
          } else if (rootName === 'series' || rootName === 'serie') {
            homePromise = Promise.all([
              fetchShelf(76237, 45),
              fetchShelf(79785, 35),
              fetchShelf(76291, 20),
              fetchShelf(76243, 25),
              fetchShelf(76238, 25),
              fetchShelf(76235, 45)
            ]).then(function(lists) {
              var out = [];
              var topSeries = lists[2] || [];
              for (var t = 0; t < topSeries.length; t++) {
                if (isAnimePortalNode(topSeries[t]) || isShortBabyNode(topSeries[t])) continue;
                var ts = mapServerNode(topSeries[t], 'serie', 'serie', { _isTrending: true, _trendRank: t });
                if (ts) out.push(ts);
              }
              var s26 = lists[0] || [];
              for (var y = 0; y < s26.length; y++) {
                if (isAnimePortalNode(s26[y]) || isShortBabyNode(s26[y])) continue;
                var sy = mapServerNode(s26[y], 'serie', 'serie', { _rowTag: 'year2026' });
                if (sy) out.push(sy);
              }
              var tvS = lists[1] || [];
              for (var tv = 0; tv < tvS.length; tv++) {
                if (isAnimePortalNode(tvS[tv]) || isShortBabyNode(tvS[tv])) continue;
                var stv = mapServerNode(tvS[tv], 'serie', 'serie', { _rowTag: 'tvseries' });
                if (stv) out.push(stv);
              }
              var raw = [].concat(lists[3] || [], lists[4] || [], lists[5] || []);
              for (var i = 0; i < raw.length; i++) {
                if (isAnimePortalNode(raw[i]) || isShortBabyNode(raw[i])) continue;
                var s = mapServerNode(raw[i], 'serie', 'serie');
                if (s) out.push(s);
              }
              return out;
            });
          } else if (rootName === 'featured' || rootName === 'destacado') {
            homePromise = Promise.all([
              fetchShelf(76290, 20),
              fetchShelf(76291, 20),
              fetchShelf(76293, 30),
              fetchShelf(79673, 35)
            ]).then(function(resArr) {
              var out = [];
              var topM = resArr[0] || [];
              var topS = resArr[1] || [];
              var maxT = Math.max(topM.length, topS.length);
              for (var t = 0; t < maxT; t++) {
                if (topM[t] && !isShortBabyNode(topM[t])) {
                  var fm = mapServerNode(topM[t], 'destacado', null, { _isTrending: true, _trendRank: t * 2 });
                  if (fm) out.push(fm);
                }
                if (topS[t] && !isShortBabyNode(topS[t])) {
                  var fs = mapServerNode(topS[t], 'destacado', null, { _isTrending: true, _trendRank: t * 2 + 1 });
                  if (fs) out.push(fs);
                }
              }
              var theat = resArr[2] || [];
              for (var th = 0; th < theat.length; th++) {
                if (isShortBabyNode(theat[th])) continue;
                var fTh = mapServerNode(theat[th], 'destacado', null, { _rowTag: 'theatrical' });
                if (fTh) out.push(fTh);
              }
              var latest = resArr[3] || [];
              for (var lt = 0; lt < latest.length; lt++) {
                if (isShortBabyNode(latest[lt])) continue;
                var fLt = mapServerNode(latest[lt], 'destacado', null, { _rowTag: 'latest' });
                if (fLt) out.push(fLt);
              }
              return out;
            });
          } else if (rootName === 'anime') {
            var fetchAnimeAsiaPage = function(pg, sz) {
              return client.api.call(w.XuperConfig.EP.getShelveData, client.catalog._base({
                columnId: 76219,
                columnType: '2',
                pageNum: pg,
                pageSize: sz,
                encryptVersion: 0
              })).then(function(r) {
                return (r && r.data && r.data.assetList) || [];
              }).catch(function() { return []; });
            };
            homePromise = Promise.all([
              fetchAnimeAsiaPage(1, 50),
              fetchAnimeAsiaPage(2, 50)
            ]).then(function(lists) {
              var out = [];
              var allAsia = [].concat(lists[0] || [], lists[1] || []);
              for (var a0 = 0; a0 < allAsia.length; a0++) {
                var rawA = allAsia[a0];
                if (!rawA) continue;
                var isSerA = rawA.programType === 'teleplay' || rawA.programType === 'series' || String(rawA.type) === '0' || (rawA.volumnCount && parseInt(rawA.volumnCount, 10) > 1);
                var extraA = { _rowTag: isSerA ? 'anime_series' : 'anime_movie' };
                if (a0 < 20) { extraA._isTrending = true; extraA._trendRank = a0; }
                var an0 = mapServerNode(rawA, 'anime', isSerA ? 'serie' : 'película', extraA);
                if (an0) out.push(an0);
              }
              return out;
            });
          } else if (rootName === 'kids' || rootName === 'infantil') {
            homePromise = Promise.all([
              fetchShelf(76794, 40),
              fetchShelf(76795, 30),
              fetchShelf(76805, 30),
              fetchShelf(76806, 30),
              fetchShelf(76807, 25)
            ]).then(function(resArr) {
              var out = [];
              var kAll = [].concat(resArr[0] || [], resArr[1] || [], resArr[4] || []);
              for (var n = 0; n < kAll.length; n++) {
                if (isUnsafeKidsHome(kAll[n])) continue;
                var kn = mapServerNode(kAll[n], 'infantil', null, n < 20 ? { _isTrending: true, _trendRank: n } : null);
                if (kn) out.push(kn);
              }
              var kMov = resArr[2] || [];
              for (var km = 0; km < kMov.length; km++) {
                if (isUnsafeKidsHome(kMov[km])) continue;
                var kmo = mapServerNode(kMov[km], 'infantil', 'película', { _rowTag: 'kids_movies' });
                if (kmo) out.push(kmo);
              }
              var kSer = resArr[3] || [];
              for (var ks = 0; ks < kSer.length; ks++) {
                if (isUnsafeKidsHome(kSer[ks])) continue;
                var kso = mapServerNode(kSer[ks], 'infantil', 'serie', { _rowTag: 'kids_series' });
                if (kso) out.push(kso);
              }
              return out;
            });
          } else {
            homePromise = Promise.resolve([]);
          }

          var homeTimeout = new Promise(function(_, reject) {
            setTimeout(function() { reject(new Error('home live timeout')); }, 14000);
          });

          return Promise.race([homePromise, homeTimeout]).then(function(liveItems) {
            var localFallback = getBundledHome(rootName);
            var seen = {}, merged = [];
            for (var i = 0; i < liveItems.length; i++) {
              var lid = String(liveItems[i].id);
              if (!seen[lid]) {
                seen[lid] = true;
                merged.push(liveItems[i]);
              }
            }
            for (var j = 0; j < localFallback.length; j++) {
              var bid = String(localFallback[j].id);
              if (!seen[bid]) {
                seen[bid] = true;
                merged.push(localFallback[j]);
              }
            }
            if ((!liveItems || !liveItems.length) && (rootName === 'movies' || rootName === 'series' || rootName === 'featured') && w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('home_empty', rootName + ': 0 portal items (fb=' + (localFallback ? localFallback.length : 0) + ')');
            }
            homeCache[rootName] = merged;
            return callback(null, { returnValue: true, root: rootName, items: merged });
          }).catch(function(err) {
            if ((rootName === 'movies' || rootName === 'series' || rootName === 'featured') && w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('home_empty', rootName + ' catch: ' + (err && err.message || 'err'));
            }
            console.warn('[home live fetch fallback]', rootName, err && err.message);
            var fallback = getBundledHome(rootName);
            return callback(null, { returnValue: true, root: rootName, items: fallback });
          });
        }

        if (method === 'detail') {
          var contentId = params.contentId;
          var reqType = String(params.type != null ? params.type : (params.isSeries ? '0' : (params.rawType != null ? params.rawType : '0')));
          var tryGetDetail = function(t) {
            return client.catalog.getItemData(contentId, t);
          };
          return tryGetDetail(reqType).catch(function () {
            var altType = (reqType === '0') ? '1' : '0';
            return tryGetDetail(altType);
          }).then(function (data) {
            var item = null;
            var episodes = [];
            var seasons = [];
            if (data && data.assetData) {
              var a = data.assetData;
              var pType = String(a.programType || a.type || a.contentType || '').toLowerCase();
              var isMovie = (pType === 'movie' || pType === 'pelicula' || pType === 'película' || pType === '1');
              var isSeries = !isMovie && (pType === 'teleplay' || pType === 'series' || pType === '0' || (a.volumnCount && parseInt(a.volumnCount, 10) > 1) || (a.volumeCount && parseInt(a.volumeCount, 10) > 1) || (a.sameSeasonSeriesList && a.sameSeasonSeriesList.length > 1) || (a.simpleProgramList && a.simpleProgramList.length > 1));
              var posterUrl = getPosterUrl(a);
              var backdropUrl = getBackdropUrl(a) || posterUrl;
              var audioStr = a.audio || a.audioInfo || a.language || a.languages || a.dubLanguage || a.voiceLanguage || '';
              if (!audioStr && (a.movieList || a.simpleProgramList)) {
                var mList = a.movieList || a.simpleProgramList;
                for (var mi = 0; mi < mList.length; mi++) {
                  if (mList[mi] && (mList[mi].audio || mList[mi].audioInfo)) {
                    audioStr = mList[mi].audio || mList[mi].audioInfo;
                    break;
                  }
                }
              }
              if (!audioStr && /bra[sz]il|portug/i.test((a.originalCountry || a.country || '') + ' ' + (a.name || a.title || ''))) {
                audioStr = 'Portugués';
              }
              if (audioStr) {
                itemAudioCache[String(contentId)] = audioStr;
              }
              var extractedSubs = (w.CactusTracks ? w.CactusTracks.collect(a) : (a.subtitles || [])) || [];
              if (extractedSubs.length) {
                itemSubtitleCache[String(contentId)] = extractedSubs;
              }
              item = {
                id: String(a.contentId),
                contentId: String(a.contentId),
                title: a.name || a.title || '',
                score: a.score || '—',
                year: a.releaseTime ? a.releaseTime.slice(0, 4) : '—',
                duration: a.duration || '',
                genres: a.tags ? (typeof a.tags === 'string' ? a.tags.split(',') : a.tags) : (a.genres || []),
                director: a.director || '',
                actors: a.actorDisplay || a.actors || '',
                synopsis: a.description || a.synopsis || '',
                poster: posterUrl,
                landscape: backdropUrl,
                backdrop: backdropUrl,
                type: isSeries ? 'teleplay' : 'movie',
                kind: isSeries ? 'serie' : 'película',
                rawType: isSeries ? '0' : '1',
                alias: a.alias || '',
                country: a.originalCountry || a.country || '',
                releaseDate: a.releaseTime || a.releaseDate || '',
                audio: audioStr || '',
                subtitles: extractedSubs,
                portal: true,
                _portal: true
              };

              if (isSeries) {
                var progList = a.simpleProgramList || a.itemList || [];
                for (var e = 0; e < progList.length; e++) {
                  var ep = progList[e];
                  episodes.push({
                    id: String(ep.contentId || ep.id),
                    title: ep.name || ep.title || ('Capítulo ' + (e + 1)),
                    name: ep.name || ep.title || ('Capítulo ' + (e + 1)),
                    number: ep.seriesNumber || ep.number || (e + 1),
                    duration: ep.duration || '',
                    quality: ep.quality || 'HD',
                    description: ep.description || ep.synopsis || ''
                  });
                }

                var ssList = a.sameSeasonSeriesList || [];
                for (var s = 0; s < ssList.length; s++) {
                  seasons.push({
                    id: String(ssList[s].contentId),
                    number: ssList[s].seasonNumber || (s + 1)
                  });
                }
              }
            }
            callback(null, { returnValue: true, item: item, episodes: episodes, seasons: seasons });
          }).catch(function (err) {
            console.warn('[detail error, using bundled]', err);
            var bd = getBundledDetail(contentId);
            if (bd) return callback(null, { returnValue: true, item: bd.item, episodes: bd.episodes, seasons: bd.seasons });
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'search') {
          var query = params.value || '';
          var normBridge = function(s) {
            if (!s) return '';
            try {
              return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/g, 'n').trim();
            } catch(e) { return String(s).toLowerCase().trim(); }
          };
          var stripBridge = function(s) {
            return normBridge(s).replace(/[^a-z0-9]/g, '');
          };
          var scoreBridgeItem = function(it, qNorm, qStrip) {
            var tN = normBridge(it.title || it.name || '');
            var tStrip = stripBridge(it.title || it.name || '');
            var aN = normBridge(it.alias || '');
            var aStrip = stripBridge(it.alias || '');
            var s = 0;
            if (tN === qNorm || (qStrip.length > 1 && tStrip === qStrip)) s += 10000;
            else if (tN.indexOf(qNorm) === 0 || (qStrip.length > 1 && tStrip.indexOf(qStrip) === 0)) s += 5000;
            else if (tN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && tStrip.indexOf(qStrip) !== -1)) s += 2500;
            else if (aN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && aStrip.indexOf(qStrip) !== -1)) s += 1500;
            else {
              var full = tN + ' ' + aN + ' ' + normBridge(it.actors || '') + ' ' + normBridge(it.director || '') + ' ' + normBridge(it.synopsis || '');
              if (full.indexOf(qNorm) !== -1) s += 500;
            }
            if (it._portal || it.portal) s += 300;
            return s;
          };

          var searchLocalPool = function(q) {
            var nq = normBridge(q);
            var sq = stripBridge(q);
            if (!nq && !sq) return [];
            var pool = ((w.XUPERTV_PORTAL && w.XUPERTV_PORTAL.items) || []).concat((w.XUPERTV_CATALOG && w.XUPERTV_CATALOG.items) || []);
            var matches = [], seen = {};
            for (var k = 0; k < pool.length; k++) {
              var it = pool[k];
              if (!it) continue;
              var cid = String(it.id || k);
              var sc = scoreBridgeItem(it, nq, sq);
              if (sc > 0 && !seen[cid]) {
                seen[cid] = true;
                matches.push({ item: it, score: sc });
              }
            }
            matches.sort(function(a, b) { return b.score - a.score; });
            return matches.map(function(m) { return m.item; });
          };

          var extractFromApi = function(obj) {
            var res = [], seenMap = {};
            var walk = function(node) {
              if (!node || typeof node !== 'object') return;
              if (node.contentId || (node.id && (node.title || node.name))) {
                var id = String(node.contentId || node.id);
                if (!seenMap[id]) {
                  seenMap[id] = true;
                  var isSeries = (node.programType === 'teleplay' || node.programType === 'series' || String(node.type) === '0' || (node.volumnCount && parseInt(node.volumnCount, 10) > 1));
                  var pUrl = getPosterUrl(node);
                  var bUrl = getBackdropUrl(node) || pUrl;
                  res.push({
                    id: id,
                    contentId: id,
                    title: node.name || node.title || '',
                    score: node.score || '—',
                    year: node.releaseTime ? String(node.releaseTime).slice(0, 4) : (node.year || '—'),
                    poster: pUrl,
                    landscape: bUrl,
                    backdrop: bUrl,
                    type: isSeries ? 'teleplay' : 'movie',
                    kind: isSeries ? 'serie' : 'película',
                    programType: isSeries ? 'teleplay' : 'movie',
                    rawType: isSeries ? '0' : '1',
                    genres: node.tags ? (typeof node.tags === 'string' ? node.tags.split(',') : node.tags) : (node.genres || []),
                    director: node.director || '',
                    actors: node.actorDisplay || node.actors || '',
                    synopsis: node.description || node.synopsis || node.programUpdateContent || '',
                    portal: true,
                    _portal: true
                  });
                }
                return;
              }
              for (var key in node) {
                if (Object.prototype.hasOwnProperty.call(node, key)) {
                  walk(node[key]);
                }
              }
            }
            walk(obj);
            return res;
          }

          var bilingualCache = w.__xeBilingualSearchCache || (w.__xeBilingualSearchCache = {});
          var fetchJsonXhr = function(url, timeoutMs) {
            return new Promise(function(resolve) {
              try {
                var x = new XMLHttpRequest();
                var done = false;
                var finish = function(val) { if (!done) { done = true; resolve(val); } };
                x.open('GET', url, true);
                x.timeout = timeoutMs || 1500;
                x.onreadystatechange = function() {
                  if (x.readyState === 4) {
                    if (x.status >= 200 && x.status < 300) {
                      try { finish(JSON.parse(x.responseText)); } catch (e) { finish(null); }
                    } else {
                      finish(null);
                    }
                  }
                };
                x.onerror = function() { finish(null); };
                x.ontimeout = function() { finish(null); };
                x.send();
              } catch (e) {
                resolve(null);
              }
            });
          };
          var resolveBilingualQueries = function(q) {
            var qClean = String(q || '').trim();
            var qN = normBridge(qClean);
            if (qN.length < 3) return Promise.resolve([]);
            if (bilingualCache[qN]) return Promise.resolve(bilingualCache[qN]);
            var enc = encodeURIComponent(qClean);
            var wdEs = fetchJsonXhr('https://www.wikidata.org/w/api.php?action=wbsearchentities&search=' + enc + '&language=es&format=json&limit=4&origin=*', 1500);
            var mmEsEn = fetchJsonXhr('https://api.mymemory.translated.net/get?q=' + enc + '&langpair=es|en', 1500);
            var mmEnEs = fetchJsonXhr('https://api.mymemory.translated.net/get?q=' + enc + '&langpair=en|es', 1500);
            return Promise.all([wdEs, mmEsEn, mmEnEs]).then(function(resArr) {
              var variants = [], seenV = {};
              seenV[qN] = true;
              var addVar = function(txt) {
                if (!txt || typeof txt !== 'string') return;
                var clean = txt.replace(/\s*\([^)]*\)\s*$/g, '').trim();
                var n = normBridge(clean);
                if (n.length >= 2 && !seenV[n] && clean.length <= 60) {
                  seenV[n] = true;
                  variants.push(clean);
                }
              };
              var wd = resArr[0];
              if (wd && wd.search && wd.search.length) {
                for (var wi = 0; wi < wd.search.length; wi++) {
                  var ent = wd.search[wi];
                  var desc = String((ent && ent.description) || '');
                  if (/film|movie|pel[ií]cula|series|serie|television|anime|animaci[oó]n|animated/i.test(desc)) {
                    addVar(ent.label || (ent.display && ent.display.label && ent.display.label.value));
                  }
                }
              }
              var m1 = resArr[1];
              if (m1 && m1.responseData && m1.responseData.translatedText && Number(m1.responseStatus) === 200) {
                addVar(m1.responseData.translatedText);
              }
              var m2 = resArr[2];
              if (m2 && m2.responseData && m2.responseData.translatedText && Number(m2.responseStatus) === 200) {
                addVar(m2.responseData.translatedText);
              }
              var finalVars = variants.slice(0, 3);
              bilingualCache[qN] = finalVars;
              return finalVars;
            }).catch(function() { return []; });
          };

          return Promise.all([
            client.catalog.search(query, 1, 50, '4').catch(function() { return null; }),
            resolveBilingualQueries(query)
          ]).then(function (both) {
            var data = both[0];
            var altQueries = both[1] || [];
            var qNorm = normBridge(query), qStrip = stripBridge(query);
            var apiItems = data ? extractFromApi(data) : [];
            var localItems = searchLocalPool(query);

            var altSearches = [];
            for (var ai = 0; ai < altQueries.length; ai++) {
              altSearches.push(
                client.catalog.search(altQueries[ai], 1, 25, '4').then(function(d) {
                  return d ? extractFromApi(d) : [];
                }).catch(function() { return []; })
              );
            }
            return Promise.all(altSearches).then(function(altLists) {
              var seen = {}, merged = [];
              var altNorms = altQueries.map(function(aq) { return { n: normBridge(aq), s: stripBridge(aq) }; });
              var calcScore = function(it) {
                var best = scoreBridgeItem(it, qNorm, qStrip);
                for (var j = 0; j < altNorms.length; j++) {
                  var scAlt = Math.floor(scoreBridgeItem(it, altNorms[j].n, altNorms[j].s) * 0.85);
                  if (scAlt > best) best = scAlt;
                }
                return best;
              };
              for (var a = 0; a < apiItems.length; a++) {
                var idA = String(apiItems[a].id);
                if (!seen[idA]) { seen[idA] = true; merged.push(apiItems[a]); }
              }
              for (var li = 0; li < altLists.length; li++) {
                var list = altLists[li] || [];
                for (var bi = 0; bi < list.length; bi++) {
                  var idB = String(list[bi].id);
                  if (!seen[idB]) { seen[idB] = true; merged.push(list[bi]); }
                }
                var altLocals = searchLocalPool(altQueries[li]);
                for (var al = 0; al < altLocals.length; al++) {
                  var idAL = String(altLocals[al].id);
                  if (!seen[idAL]) { seen[idAL] = true; merged.push(altLocals[al]); }
                }
              }
              for (var b = 0; b < localItems.length; b++) {
                var idL = String(localItems[b].id);
                if (!seen[idL]) { seen[idL] = true; merged.push(localItems[b]); }
              }
              merged.sort(function(x, y) { return calcScore(y) - calcScore(x); });
              callback(null, { returnValue: true, items: merged, total: merged.length });
            });
          }).catch(function (err) {
            console.warn('[search API error, using local search pool]', err);
            var localItems = searchLocalPool(query);
            callback(null, { returnValue: true, items: localItems, total: localItems.length });
          });
        }

        if (method === 'liveChannels') {
          var colId = params.columnId || 76182;
          if (colId === 'espn' || colId === 'ESPN' || params.isEspn) {
            return fetchUnifiedEspnChannels().then(function (channels) {
              callback(null, { returnValue: true, channels: channels });
            }).catch(function () {
              var espnList = (w.__ESPN_CHANNELS && w.__ESPN_CHANNELS.length) ? w.__ESPN_CHANNELS.slice() : [];
              callback(null, { returnValue: true, channels: espnList });
            });
          }
          if (colId === 'favorites') {
            var favList = [];
            try {
              var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem('xuper_favorite_channels') : null;
              var favCodes = raw ? JSON.parse(raw) : [];
              if (Array.isArray(favCodes) && favCodes.length > 0) {
                var pool = (liveChannelsCache[76182] && liveChannelsCache[76182].length) ? liveChannelsCache[76182] : getBundledChannels();
                for (var f = 0; f < pool.length; f++) {
                  var pch = pool[f];
                  if (favCodes.indexOf(pch.channelCode || pch.name) !== -1 || pch.fav) {
                    favList.push(pch);
                  }
                }
              }
            } catch(e) {}
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: favList });
            }, 0);
          }
          if (Number(colId) === 76208 || colId === 'addons') {
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: [] });
            }, 0);
          }
          var nowMs = Date.now();
          if (liveChannelsReal[colId] && liveChannelsCache[colId] && liveChannelsCache[colId].length && (nowMs - (liveChannelsCacheTs[colId] || 0)) < CHANNEL_CACHE_TTL) {
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: liveChannelsCache[colId] });
            }, 0);
          }
          if (client && client.live) {
            var cidNum = Number(colId);
            var countryPair = COUNTRY_S1_PAIR_MAP[cidNum] && COUNTRY_S1_PAIR_MAP[cidNum][0];
            var timeoutMs = (cidNum === 76182) ? 15000 : 12000;
            var timeoutPromise = new Promise(function(_, reject) {
              setTimeout(function() { reject(new Error('liveChannels fetch timeout')); }, timeoutMs);
            });
            return Promise.race([
              fetchAllLiveColumnPages(client, colId),
              timeoutPromise
            ]).then(function (list) {
              var seenPortalCodes = {};
              var chs = normalizePortalChannelList(list, seenPortalCodes);

              var normalizeExactKey = function (name) {
                var s = String(name || '').toLowerCase();
                try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
                return s.replace(/[^a-z0-9+]+/g, '').trim();
              };

              var mergeUnifiedExtras = function (baseList, extraGroups) {
                var byExact = {};
                var byCode = {};
                var outList = baseList.slice();
                for (var bi = 0; bi < outList.length; bi++) {
                  var bCh = outList[bi];
                  if (bCh.channelCode) byCode[bCh.channelCode] = bCh;
                  var bKey = normalizeExactKey(bCh.name || '');
                  if (bKey && !byExact[bKey]) byExact[bKey] = bCh;
                }
                for (var gi = 0; gi < extraGroups.length; gi++) {
                  var grp = Array.isArray(extraGroups[gi]) ? extraGroups[gi] : [];
                  for (var ei = 0; ei < grp.length; ei++) {
                    var ech = grp[ei];
                    if (!ech || !ech.name) continue;
                    var eKey = normalizeExactKey(ech.name);
                    var existing = (ech.channelCode && byCode[ech.channelCode]) || (eKey && byExact[eKey]);
                    if (existing) {
                      var eUrl = ech.streamUrl || ech.url || '';
                      if (eUrl && /^https?:\/\//i.test(eUrl)) {
                        existing.backupUrls = Array.isArray(existing.backupUrls) ? existing.backupUrls : [];
                        if (!existing._hasValidLic && !existing.streamUrl) {
                          existing.streamUrl = eUrl;
                          existing.url = eUrl;
                        } else if (existing.backupUrls.indexOf(eUrl) === -1) {
                          existing.backupUrls.push(eUrl);
                        }
                        if (Array.isArray(ech.backupUrls)) {
                          for (var ebi = 0; ebi < ech.backupUrls.length; ebi++) {
                            var ebUrl = ech.backupUrls[ebi];
                            if (ebUrl && /^https?:\/\//i.test(ebUrl) && existing.backupUrls.indexOf(ebUrl) === -1 && ebUrl !== existing.streamUrl) {
                              existing.backupUrls.push(ebUrl);
                            }
                          }
                        }
                      }
                      continue;
                    }
                    if (ech.channelCode) byCode[ech.channelCode] = ech;
                    if (eKey) byExact[eKey] = ech;
                    outList.push(ech);
                  }
                }
                return outList;
              };

              if (chs.length > 0) {
                if (cidNum !== 76182 && liveChannelsReal[76182] && Array.isArray(liveChannelsCache[76182])) {
                  var masterSeen = {};
                  for (var mi = 0; mi < liveChannelsCache[76182].length; mi++) {
                    if (liveChannelsCache[76182][mi] && liveChannelsCache[76182][mi].channelCode) {
                      masterSeen[liveChannelsCache[76182][mi].channelCode] = true;
                    }
                  }
                  for (var ci = 0; ci < chs.length; ci++) {
                    if (chs[ci] && chs[ci].channelCode && !masterSeen[chs[ci].channelCode]) {
                      masterSeen[chs[ci].channelCode] = true;
                      liveChannelsCache[76182].push(chs[ci]);
                    }
                  }
                }
                var extraPromise = null;
                if (cidNum === 76182) {
                  // Todos (76182): SOLO canales del servidor principal (completando subcategorías del mismo portal que el índice 76182 omite)
                  var extraPortalCols = [77977, 76205, 76197, 76191, 76194, 76192];
                  var extraPortalPromise = Promise.race([
                    Promise.all(extraPortalCols.map(function (exCid) {
                      return fetchAllLiveColumnPages(client, exCid).then(function (exList) {
                        return normalizePortalChannelList(exList);
                      }).catch(function () { return []; });
                    })).then(function (colArrays) {
                      var flat = [];
                      for (var cai = 0; cai < colArrays.length; cai++) {
                        var arr = colArrays[cai] || [];
                        for (var ai = 0; ai < arr.length; ai++) {
                          if (arr[ai] && arr[ai].channelCode && !seenPortalCodes[arr[ai].channelCode]) {
                            seenPortalCodes[arr[ai].channelCode] = true;
                            flat.push(arr[ai]);
                          }
                        }
                      }
                      return flat;
                    }),
                    new Promise(function (resolve) { setTimeout(function () { resolve([]); }, 5000); })
                  ]);
                  extraPromise = Promise.all([extraPortalPromise]);
                } else if (cidNum === 76206) {
                  extraPromise = Promise.all([
                    fetchEpicSportsChannels().catch(function () { return []; }),
                    fetchPortalCanales().then(function (rows) {
                      var sp = [];
                      for (var ri = 0; ri < (rows || []).length; ri++) {
                        if (rows[ri] && rows[ri].isSports) sp.push(rows[ri]);
                      }
                      var b = {}, o = [], s = {};
                      appendCatalogRowsToBucket(sp, b, o, s, isTizen3Device());
                      return finalizeBucketItems(b, o, 'portal-sp-', 0);
                    }).catch(function () { return []; })
                  ]);
                } else if (countryPair || params.countryFolder || params.m3uUrl || params.m3uUrls) {
                  var cFolder = params.countryFolder || (countryPair && countryPair.countryFolder) || '';
                  var cM3u = params.m3uUrl || (countryPair && countryPair.m3uUrl) || '';
                  var cM3us = params.m3uUrls || (countryPair && countryPair.m3uUrls) || null;
                  extraPromise = fetchCountryS1Channels(String(colId), cM3u, cFolder, cM3us).then(function (arr) { return [arr]; }).catch(function () { return []; });
                }
                var finalizeLiveResult = function (finalChs) {
                  liveChannelsCache[colId] = finalChs;
                  liveChannelsCacheTs[colId] = Date.now();
                  liveChannelsReal[colId] = true;
                  if (cidNum === 76182) {
                    channelCacheTs = Date.now();
                  }
                  return callback(null, { returnValue: true, channels: finalChs });
                };
                if (extraPromise) {
                  return extraPromise.then(function (groups) {
                    return finalizeLiveResult(mergeUnifiedExtras(chs, groups));
                  });
                }
                return finalizeLiveResult(chs);
              }
              if (countryPair || params.countryFolder || params.m3uUrl || params.m3uUrls) {
                var fbFolder = params.countryFolder || (countryPair && countryPair.countryFolder) || '';
                var fbM3u = params.m3uUrl || (countryPair && countryPair.m3uUrl) || '';
                var fbM3us = params.m3uUrls || (countryPair && countryPair.m3uUrls) || null;
                return fetchCountryS1Channels(String(colId), fbM3u, fbFolder, fbM3us).then(function (arr) {
                  return callback(null, { returnValue: true, channels: arr || [] });
                });
              }
              var hasCachedTodos = !!(liveChannelsReal[76182] && liveChannelsCache[76182] && liveChannelsCache[76182].length && cidNum === 76182);
              var fallback = hasCachedTodos ? liveChannelsCache[76182] : getBundledChannels();
              return callback(null, { returnValue: true, channels: cidNum === 76182 ? fallback : [], isFallback: !hasCachedTodos });
            }).catch(function (err) {
              console.warn('[liveChannels category fetch error, using fallback]', err);
              if (countryPair || params.countryFolder || params.m3uUrl || params.m3uUrls) {
                var erFolder = params.countryFolder || (countryPair && countryPair.countryFolder) || '';
                var erM3u = params.m3uUrl || (countryPair && countryPair.m3uUrl) || '';
                var erM3us = params.m3uUrls || (countryPair && countryPair.m3uUrls) || null;
                return fetchCountryS1Channels(String(colId), erM3u, erFolder, erM3us).then(function (arr) {
                  return callback(null, { returnValue: true, channels: arr || [] });
                }).catch(function () {
                  return callback(null, { returnValue: true, channels: [] });
                });
              }
              var hasCachedErr = !!(liveChannelsReal[76182] && liveChannelsCache[76182] && liveChannelsCache[76182].length);
              var fallback = hasCachedErr ? liveChannelsCache[76182] : getBundledChannels();
              return callback(null, { returnValue: true, channels: fallback, isFallback: !hasCachedErr });
            });
          }
          var hasCachedOffline = !!(liveChannelsReal[colId] && liveChannelsCache[colId] && liveChannelsCache[colId].length);
          var fallbackChs = hasCachedOffline ? liveChannelsCache[colId] : getBundledChannels();
          return setTimeout(function() {
            callback(null, { returnValue: true, channels: fallbackChs, isFallback: !hasCachedOffline });
          }, 0);
        }

        if (method === 'liveCategories') {
          return client.catalog.getNextColumns('masnew_live', 1, 50).then(function (r) {
            var rec = r && r.recommendList || [];
            var categories = rec.length ? buildPairedLiveCategories(rec) : buildDefaultLiveCategories(true);
            callback(null, { returnValue: true, categories: categories });
          }).catch(function (err) {
            console.warn('[liveCategories error, using default]', err);
            callback(null, { returnValue: true, categories: buildDefaultLiveCategories(true) });
          });
        }

        if (method === 'filterOptions') {
          var ROOT_COL_IDS_OPT = { featured: 76176, movie: 76177, movies: 76177, series: 76178, anime: 76180, kids: 76783, all: 76177 };
          var rootKeyOpt = String((params && (params.root || params.columnCode)) || 'movies').toLowerCase();
          var colIdOpt = ROOT_COL_IDS_OPT[rootKeyOpt] || 76177;
          return client.api.call(w.XuperConfig.EP.filterGenre, client.catalog._base({ columnId: colIdOpt })).then(function (res) {
            callback(null, { returnValue: true, data: (res && res.data) || res || {} });
          }).catch(function (err) {
            console.warn('[filterOptions error]', err);
            callback(null, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'filterContent') {
          var ROOT_COL_IDS = { featured: 76176, movie: 76177, movies: 76177, series: 76178, anime: 76180, kids: 76783 };
          var rootKey = String((params && (params.root || params.columnCode || params.type)) || 'movies').toLowerCase();
          var pgNum = Math.max(1, parseInt(params && params.pageNum, 10) || 1);
          var pgSize = Math.max(1, Math.min(60, parseInt(params && params.pageSize, 10) || 40));
          var fTags = String((params && params.tags) || '').trim();
          var fYear = String((params && params.year) || '').trim();
          var fCountry = String((params && params.originalCountry) || '').trim();
          var fAudio = String((params && params.audio) || '').trim();
          var fPlatform = String((params && params.platform) || '').trim().toLowerCase();
          var cacheKey = [rootKey, fPlatform, fTags, fYear, fCountry, fAudio, pgNum, pgSize].join('|');
          w.__xeFilterCache = w.__xeFilterCache || {};
          var cachedF = w.__xeFilterCache[cacheKey];
          if (cachedF && (Date.now() - cachedF.ts) < 600000) {
            return callback(null, {
              returnValue: true,
              items: cachedF.items,
              total: cachedF.total,
              hasMore: cachedF.hasMore,
              pageNum: pgNum,
              nextPage: cachedF.nextPage || (pgNum + 1),
              cached: true
            });
          }
          var extractFilterItems = function (obj) {
            var res = [], seenMap = {};
            var pushNode = function (node) {
              if (!node || typeof node !== 'object') return;
              if (node.contentId || (node.id && (node.title || node.name))) {
                var id = String(node.contentId || node.id);
                if (!seenMap[id]) {
                  seenMap[id] = true;
                  var isSeries = (node.programType === 'teleplay' || node.programType === 'series' || String(node.type) === '0' || (node.volumnCount && parseInt(node.volumnCount, 10) > 1));
                  var pUrl = getPosterUrl(node);
                  var bUrl = getBackdropUrl(node) || pUrl;
                  res.push({
                    id: id,
                    contentId: id,
                    title: node.name || node.title || '',
                    score: node.score || '—',
                    year: node.releaseTime ? String(node.releaseTime).slice(0, 4) : (node.year || '—'),
                    poster: pUrl,
                    landscape: bUrl,
                    backdrop: bUrl,
                    type: isSeries ? 'teleplay' : 'movie',
                    kind: isSeries ? 'serie' : 'película',
                    programType: isSeries ? 'teleplay' : 'movie',
                    rawType: isSeries ? '0' : '1',
                    genres: node.tags ? (typeof node.tags === 'string' ? node.tags.split(',') : node.tags) : (node.genres || []),
                    director: node.director || '',
                    actors: node.actorDisplay || node.actors || '',
                    synopsis: node.description || node.synopsis || '',
                    alias: node.alias || node.enName || node.name || '',
                    country: node.originalCountry || node.country || '',
                    releaseDate: node.releaseTime || node.releaseDate || '',
                    updateTime: node.updateTime || node.shelveTime || '',
                    updateCount: parseInt(node.updateCount, 10) || 0,
                    volumeCount: parseInt(node.volumnCount || node.volumeCount, 10) || 0,
                    _portal: true
                  });
                }
              }
            };
            if (obj && Array.isArray(obj.assetList)) {
              for (var ai = 0; ai < obj.assetList.length; ai++) pushNode(obj.assetList[ai]);
            }
            if (!res.length && obj && typeof obj === 'object') {
              var walk = function (node) {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) walk(node[i]); return; }
                pushNode(node);
                var ks = Object.keys(node);
                for (var k = 0; k < ks.length; k++) {
                  if (typeof node[ks[k]] === 'object') walk(node[ks[k]]);
                }
              };
              walk(obj);
            }
            return res;
          };
          var isAnimatedNode = function (it) {
            if (!it) return false;
            var gTxt = (Array.isArray(it.genres) ? it.genres.join(' ') : String(it.genres || '')) + ' ' + String(it.tags || '');
            return /\banimation\b|\banimaci[oó]n\b|\bcartoon\b|\banime\b|\bdise[ñn]o\b/i.test(gTxt);
          };
          var isPureJapanNode = function (it) {
            if (!it) return false;
            var cTxt = String(it.country || '');
            if (!/japan|jap[oó]n|\bjp\b/i.test(cTxt)) return false;
            if (/united\s*states|estados\s*unidos|\busa\b|canada|united\s*kingdom|reino\s*unido|france|francia|spain|espa[ñn]a|mexico|m[eé]xico/i.test(cTxt)) return false;
            return true;
          };
          var isUnsafeKidsNode = function (it) {
            if (!it) return false;
            var nm = String(it.title || it.name || '');
            if (/naruto|shippuden|boruto|dragon\s*ball|one\s*piece|bleach|chainsaw\s*man|demon\s*slayer|kimetsu|jujutsu|attack\s*on\s*titan|shingeki|tokyo\s*ghoul|tokyo\s*revengers|death\s*note|hunter\s*x\s*hunter|my\s*hero\s*academia|boku\s*no\s*hero|solo\s*leveling|sword\s*art\s*online|higurashi|black\s*clover|fullmetal|evangelion|berserk|vinland\s*saga|dandadan|dan\s*da\s*dan|kaiju\s*no|frieren|overlord|re:zero|mushoku|shield\s*hero|tate\s*no\s*yuusha|ataque\s*a\s*los\s*titanes/i.test(nm)) return true;
            if (isPureJapanNode(it)) return true;
            var gTxt = (Array.isArray(it.genres) ? it.genres.join(' ') : String(it.genres || '')) + ' ' + String(it.tags || '');
            var isSafeFamilyAnim = /animation|animaci[oó]n|cartoon/i.test(gTxt) && /family|familia/i.test(gTxt);
            if (/horror|terror|thriller|suspenso|er[oó]tic|hentai|18\+|guerra|\bwar\b|\banime\b/i.test(gTxt)) return true;
            if (!isSafeFamilyAnim && /crime|crimen/i.test(gTxt)) return true;
            return false;
          };
          var callFilterCol = function (colId, size, forceKind, pageOverride, countryOverride) {
            var usePage = pageOverride || pgNum;
            var useCountry = (typeof countryOverride === 'string') ? countryOverride : fCountry;
            var baseOpts = {
              columnId: colId,
              pageNum: usePage,
              pageSize: size
            };
            if (fTags) baseOpts.tags = fTags;
            if (fYear) baseOpts.year = fYear;
            if (useCountry) baseOpts.originalCountry = useCountry;
            if (fAudio) baseOpts.audio = fAudio;
            var payload = client.catalog._base(baseOpts);
            return client.api.call(w.XuperConfig.EP.filterByContent, payload).then(function (res) {
              var data = (res && res.data) || res || {};
              var rawItems = extractFilterItems(data);
              if (forceKind) {
                for (var fi = 0; fi < rawItems.length; fi++) {
                  if (rawItems[fi] && !rawItems[fi].category) rawItems[fi].category = forceKind;
                }
              }
              var totalSz = Number(data.totalSize || data.assetListTotalSize || data.total) || rawItems.length;
              return { items: rawItems, total: totalSz };
            });
          };
          var PLATFORM_COLS = {
            netflix:   { all: 77473, movie: 77429, series: 77430 },
            disney:    { all: 76804, movie: 77431, series: 77432 },
            hbo:       { all: 77589, movie: 76266, series: 76243 },
            prime:     { all: 77407, movie: 76267, series: 76238 },
            apple:     { all: 77579, movie: 76268, series: 83897 },
            paramount: { all: 79782, movie: 83893, series: 83899 },
            hulu:      { all: 77584, movie: 76270, series: 83898 }
          };
          var SPECIAL_SHELF_COLS = {
            kdrama: 79106,
            turkish: 84219,
            telenovela: 76236,
            kids_family: 76807,
            anime_asia: 76219,
            anime_classic: 76220,
            anime_west: 76218,
            anime_db: 76215
          };
          var runShelfFiltered = function (shelfColId, forceCat) {
            var pCollected = [], pSeen = {}, pCur = pgNum, pTotal = 0, pRawMore = true, pAttempts = 0;
            var tagLow = fTags ? fTags.toLowerCase() : '';
            var fetchStep = function () {
              var pPayload = client.catalog._base({
                columnId: shelfColId,
                columnType: '2',
                pageNum: pCur,
                pageSize: pgSize,
                encryptVersion: 0
              });
              return client.api.call(w.XuperConfig.EP.getShelveData, pPayload).then(function (res) {
                var data = (res && res.data) || res || {};
                var rawItems = extractFilterItems(data);
                pTotal = Number(data.assetListTotalSize || data.totalSize || data.total) || pTotal || rawItems.length;
                pRawMore = (pTotal > pCur * pgSize) && rawItems.length > 0;
                for (var pi = 0; pi < rawItems.length; pi++) {
                  var pit = rawItems[pi];
                  if (!pit) continue;
                  if (forceCat === 'infantil' && isUnsafeKidsNode(pit)) continue;
                  if (forceCat && !pit.category) pit.category = forceCat;
                  if (tagLow) {
                    var pgTxt = (Array.isArray(pit.genres) ? pit.genres.join(' ') : String(pit.genres || '')).toLowerCase();
                    if (pgTxt.indexOf(tagLow) === -1) continue;
                  }
                  if (fYear && String(pit.year || '').indexOf(fYear) !== 0) continue;
                  var pid = String(pit.id || '');
                  if (pid && !pSeen[pid]) {
                    pSeen[pid] = 1;
                    pCollected.push(pit);
                  }
                }
                pCur++;
                pAttempts++;
                if ((tagLow || fYear || forceCat === 'infantil') && pCollected.length < pgSize && pRawMore && pAttempts < 6) {
                  return fetchStep();
                }
                return {
                  items: pCollected,
                  total: Math.max((tagLow || fYear) ? pCollected.length : pTotal, pCollected.length),
                  hasMore: pRawMore,
                  nextPage: pCur
                };
              });
            };
            return fetchStep();
          };
          var reqPromise;
          if (fPlatform && PLATFORM_COLS[fPlatform]) {
            var pMap = PLATFORM_COLS[fPlatform];
            var pColId = (rootKey === 'movie' || rootKey === 'movies') ? pMap.movie : (rootKey === 'series' ? pMap.series : pMap.all);
            reqPromise = runShelfFiltered(pColId, null);
          } else if (rootKey === 'kids_movies' || rootKey === 'kids_series') {
            var kmColId = (rootKey === 'kids_movies') ? 76177 : 76783;
            var kmCollected = [], kmSeen = {}, kmCur = pgNum, kmTotal = 0, kmRawMore = true, kmAttempts = 0;
            var kmExtraTag = (fTags && fTags.toLowerCase() !== 'animation') ? fTags.toLowerCase() : '';
            var fetchKidsPureStep = function () {
              var kmOpts = {
                columnId: kmColId,
                pageNum: kmCur,
                pageSize: pgSize
              };
              if (rootKey === 'kids_movies') kmOpts.tags = 'Animation';
              else if (fTags) kmOpts.tags = fTags;
              if (fYear) kmOpts.year = fYear;
              if (fCountry) kmOpts.originalCountry = fCountry;
              if (fAudio) kmOpts.audio = fAudio;
              return client.api.call(w.XuperConfig.EP.filterByContent, client.catalog._base(kmOpts)).then(function (res) {
                var data = (res && res.data) || res || {};
                var rawItems = extractFilterItems(data);
                kmTotal = Number(data.totalSize || data.assetListTotalSize || data.total) || kmTotal || rawItems.length;
                kmRawMore = (kmTotal > kmCur * pgSize) && rawItems.length > 0;
                for (var mi = 0; mi < rawItems.length; mi++) {
                  var it = rawItems[mi];
                  if (!it || isUnsafeKidsNode(it)) continue;
                  var isSerK = (it.type === 'teleplay' || it.programType === 'teleplay' || it.kind === 'serie' || String(it.rawType) === '0');
                  if (rootKey === 'kids_series' && !isSerK) continue;
                  if (rootKey === 'kids_movies' && isSerK) continue;
                  if (rootKey === 'kids_movies' && kmExtraTag) {
                    var kgTxt = (Array.isArray(it.genres) ? it.genres.join(' ') : String(it.genres || '')).toLowerCase();
                    if (kgTxt.indexOf(kmExtraTag) === -1) continue;
                  }
                  it.category = 'infantil';
                  var kidId = String(it.id || '');
                  if (kidId && !kmSeen[kidId]) {
                    kmSeen[kidId] = 1;
                    kmCollected.push(it);
                  }
                }
                kmCur++;
                kmAttempts++;
                if (kmCollected.length < pgSize && kmRawMore && kmAttempts < 4) {
                  return fetchKidsPureStep();
                }
                return {
                  items: kmCollected,
                  total: Math.max((kmExtraTag || rootKey === 'kids_series') ? kmCollected.length : kmTotal, kmCollected.length),
                  hasMore: kmRawMore,
                  nextPage: kmCur
                };
              });
            };
            reqPromise = fetchKidsPureStep();
          } else if (rootKey === 'anime_movie' || rootKey === 'anime_series') {
            var anColId = (rootKey === 'anime_movie') ? 76177 : 76178;
            var anCollected = [], anSeen = {}, anCur = pgNum, anTotal = 0, anRawMore = true, anAttempts = 0;
            var extraTagLow = (fTags && fTags.toLowerCase() !== 'animation') ? fTags.toLowerCase() : '';
            var fetchAnimePureStep = function () {
              var anOpts = {
                columnId: anColId,
                tags: 'Animation',
                originalCountry: fCountry || 'Japan',
                pageNum: anCur,
                pageSize: pgSize
              };
              if (fYear) anOpts.year = fYear;
              if (fAudio) anOpts.audio = fAudio;
              return client.api.call(w.XuperConfig.EP.filterByContent, client.catalog._base(anOpts)).then(function (res) {
                var data = (res && res.data) || res || {};
                var rawItems = extractFilterItems(data);
                anTotal = Number(data.totalSize || data.assetListTotalSize || data.total) || anTotal || rawItems.length;
                anRawMore = (anTotal > anCur * pgSize) && rawItems.length > 0;
                for (var ai = 0; ai < rawItems.length; ai++) {
                  var ait = rawItems[ai];
                  if (!ait) continue;
                  if (!fCountry && !isPureJapanNode(ait)) continue;
                  if (extraTagLow) {
                    var agTxt = (Array.isArray(ait.genres) ? ait.genres.join(' ') : String(ait.genres || '')).toLowerCase();
                    if (agTxt.indexOf(extraTagLow) === -1) continue;
                  }
                  ait.category = 'anime';
                  var aid = String(ait.id || '');
                  if (aid && !anSeen[aid]) {
                    anSeen[aid] = 1;
                    anCollected.push(ait);
                  }
                }
                anCur++;
                anAttempts++;
                if (anCollected.length < pgSize && anRawMore && anAttempts < 3) {
                  return fetchAnimePureStep();
                }
                return {
                  items: anCollected,
                  total: Math.max(extraTagLow ? anCollected.length : anTotal, anCollected.length),
                  hasMore: anRawMore,
                  nextPage: anCur
                };
              });
            };
            reqPromise = fetchAnimePureStep();
          } else if (SPECIAL_SHELF_COLS[rootKey]) {
            var spCat = (rootKey.indexOf('kids_') === 0) ? 'infantil' : ((rootKey.indexOf('anime_') === 0) ? 'anime' : 'serie');
            reqPromise = runShelfFiltered(SPECIAL_SHELF_COLS[rootKey], spCat);
          } else if (rootKey === 'all') {
            var halfSize = Math.max(12, Math.floor(pgSize / 2));
            reqPromise = Promise.all([
              callFilterCol(76177, halfSize, 'pelicula').catch(function () { return { items: [], total: 0 }; }),
              callFilterCol(76178, halfSize, 'serie').catch(function () { return { items: [], total: 0 }; })
            ]).then(function (arr) {
              var mList = arr[0].items || [], sList = arr[1].items || [];
              var merged = [], seenIds = {};
              var maxLen = Math.max(mList.length, sList.length);
              for (var mi = 0; mi < maxLen; mi++) {
                if (mList[mi] && !seenIds[String(mList[mi].id)]) { seenIds[String(mList[mi].id)] = 1; merged.push(mList[mi]); }
                if (sList[mi] && !seenIds[String(sList[mi].id)]) { seenIds[String(sList[mi].id)] = 1; merged.push(sList[mi]); }
              }
              var tot = (arr[0].total || 0) + (arr[1].total || 0);
              var more = (pgNum * halfSize < (arr[0].total || 0)) || (pgNum * halfSize < (arr[1].total || 0));
              return { items: merged, total: Math.max(tot, merged.length), hasMore: more, nextPage: pgNum + 1 };
            });
          } else if (rootKey === 'anime' && !fTags && !fYear && !fCountry && !fAudio) {
            var shelfPayload = client.catalog._base({
              columnId: 76219,
              columnType: '2',
              pageNum: pgNum,
              pageSize: pgSize,
              encryptVersion: 0
            });
            reqPromise = client.api.call(w.XuperConfig.EP.getShelveData, shelfPayload).then(function (res) {
              var data = (res && res.data) || res || {};
              var rawItems = extractFilterItems(data);
              for (var fi = 0; fi < rawItems.length; fi++) {
                if (rawItems[fi]) rawItems[fi].category = 'anime';
              }
              var totalSz = Number(data.assetListTotalSize || data.totalSize || data.total) || rawItems.length;
              var more = totalSz > (pgNum * pgSize) && rawItems.length > 0;
              return { items: rawItems, total: Math.max(totalSz, rawItems.length), hasMore: more, nextPage: pgNum + 1 };
            });
          } else if (rootKey === 'anime') {
            var animeCountry = fCountry || 'Japan';
            reqPromise = callFilterCol(76180, pgSize, 'anime', pgNum, animeCountry).then(function (r) {
              var more = r.total > (pgNum * pgSize) && r.items.length > 0;
              return { items: r.items, total: Math.max(r.total, r.items.length), hasMore: more, nextPage: pgNum + 1 };
            });
          } else if (rootKey === 'series') {
            var collected = [], seenSer = {}, curP = pgNum, lastTotal = 0, rawMore = true, attempts = 0;
            var fetchSeriesStep = function () {
              return callFilterCol(76178, pgSize, 'serie', curP).then(function (r) {
                lastTotal = r.total || lastTotal;
                var list = r.items || [];
                rawMore = (lastTotal > curP * pgSize) && list.length > 0;
                for (var si = 0; si < list.length; si++) {
                  var it = list[si];
                  if (!it || isAnimatedNode(it)) continue;
                  var sid = String(it.id || '');
                  if (sid && !seenSer[sid]) {
                    seenSer[sid] = 1;
                    collected.push(it);
                  }
                }
                curP++;
                attempts++;
                if (collected.length < pgSize && rawMore && attempts < 3) {
                  return fetchSeriesStep();
                }
                return {
                  items: collected,
                  total: Math.max(lastTotal, collected.length),
                  hasMore: rawMore,
                  nextPage: curP
                };
              });
            };
            reqPromise = fetchSeriesStep();
          } else if (rootKey === 'kids') {
            reqPromise = callFilterCol(76783, pgSize, 'infantil').then(function (r) {
              var clean = [];
              for (var ki = 0; ki < r.items.length; ki++) {
                if (r.items[ki] && !isUnsafeKidsNode(r.items[ki])) clean.push(r.items[ki]);
              }
              var more = r.total > (pgNum * pgSize) && r.items.length > 0;
              return { items: clean, total: Math.max(r.total, clean.length), hasMore: more, nextPage: pgNum + 1 };
            });
          } else {
            var colId = ROOT_COL_IDS[rootKey] || 76177;
            reqPromise = callFilterCol(colId, pgSize, 'pelicula').then(function (r) {
              var more = r.total > (pgNum * pgSize) && r.items.length > 0;
              return { items: r.items, total: Math.max(r.total, r.items.length), hasMore: more, nextPage: pgNum + 1 };
            });
          }
          return reqPromise.then(function (out) {
            var keys = Object.keys(w.__xeFilterCache);
            if (keys.length >= 40) delete w.__xeFilterCache[keys[0]];
            w.__xeFilterCache[cacheKey] = { ts: Date.now(), items: out.items, total: out.total, hasMore: out.hasMore, nextPage: out.nextPage || (pgNum + 1) };
            callback(null, {
              returnValue: true,
              items: out.items,
              total: out.total,
              hasMore: out.hasMore,
              pageNum: pgNum,
              nextPage: out.nextPage || (pgNum + 1)
            });
          }).catch(function (err) {
            console.warn('[filterContent error]', err);
            callback(null, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'resolve' || method === 'resolveSmooth') {
          var isSeries = String(params.type) === '0';
          var sId = params.contentId;
          var item = {
            contentId: sId,
            type: isSeries ? '0' : '1',
            episode: isSeries ? (Number(params.episode) || 1) : 1
          };
          if (isSeries) {
            item.seriesContentId = params.seriesContentId || sId;
            item.columnId = params.columnId || 76178;
          }
          return w.CactusDirect.http('play', [item]).then(function (res) {
            return res.json().then(function (json) {
              var data = json && json.data;
              if (!data) {
                return callback(new Error(json && json.error || 'No se pudo resolver el enlace de reproducción'), { returnValue: false });
              }
              var rSubs = data.subtitles || [];
              if (rSubs.length) {
                if (isSeries) {
                  var epSubKey = String(sId) + ':ep:' + (Number(params.episode) || 1);
                  itemSubtitleCache[epSubKey] = rSubs;
                  if (!params.seriesContentId || String(sId) !== String(params.seriesContentId)) {
                    itemSubtitleCache[String(sId)] = rSubs;
                  }
                } else {
                  itemSubtitleCache[String(sId)] = rSubs;
                }
              }
              var matchResume = (w.__resumeStartTime > 0 && (!w.__resumeTargetId || String(w.__resumeTargetId) === String(sId))) ? w.__resumeStartTime : 0;
              var startPos = params.startTime || params.resume || matchResume;
              w.__resumeStartTime = 0;
              w.__resumeTargetId = '';
              if (data.engine === 'cactus-vod-ts' && data.needsAvPlay && (data.container === 'ts' || data.container === 'mp4') && w.CactusAVPlay && w.CactusAVPlay.available() && (data.avplayReq || (data.session && typeof data.session.mediaRequest === 'function'))) {
                var mp4AvReq = data.avplayReq || null;
                if (!mp4AvReq) {
                  try {
                    var mrMp4 = data.session.mediaRequest();
                    if (mrMp4 && mrMp4.url) {
                      var qMp4 = mrMp4.url.indexOf('?');
                      var cleanMp4Url = qMp4 > 0 ? mrMp4.url.slice(0, qMp4) : mrMp4.url;
                      var qMp4Str = qMp4 > 0 ? mrMp4.url.slice(qMp4 + 1) : '';
                      var mp4Hdrs = {};
                      if (mrMp4.headers && typeof mrMp4.headers === 'object') {
                        for (var mk in mrMp4.headers) {
                          if (Object.prototype.hasOwnProperty.call(mrMp4.headers, mk) && !/^range$/i.test(mk)) {
                            mp4Hdrs[mk] = mrMp4.headers[mk];
                          }
                        }
                      }
                      if (qMp4Str && !mp4Hdrs['Content-Auth']) mp4Hdrs['Content-Auth'] = '/vod/?' + qMp4Str;
                      mp4AvReq = { url: cleanMp4Url, headers: mp4Hdrs };
                    }
                  } catch (_) {}
                }
                if (mp4AvReq) {
                  console.log('[xe-bridge] VOD (HEVC/fallback) -> Samsung AVPlay nativo:', mp4AvReq.url);
                  w.CactusAVPlay.start({
                    url: mp4AvReq.url,
                    headers: mp4AvReq.headers,
                    backupUrls: mp4AvReq.backupUrls || [],
                    buildAvPlayReq: data.buildAvPlayReq || null,
                    title: params.title || 'Reproducción',
                    kind: 'vod',
                    subtitles: data.subtitles || [],
                    startTime: startPos,
                    resume: startPos
                  }).catch(function (avErr) {
                    var avStr = String(avErr && avErr.message || avErr || '');
                    if (!/cancelad/i.test(avStr)) {
                      if (w.CactusVODBrowser && data.segments && data.segments.length) {
                        console.warn('[xe-bridge] AVPlay falló, intentando CactusVODBrowser:', avStr);
                        w.CactusVODBrowser.start(data, {
                          title: params.title || 'Reproducción',
                          resume: startPos,
                          startTime: startPos,
                          subtitles: data.subtitles || []
                        }).catch(function (e2) {
                          var s2 = String(e2 && e2.message || e2 || '');
                          if (!/cancelad/i.test(s2) && w.__onStreamError) w.__onStreamError(s2);
                        });
                      } else if (w.__onStreamError) {
                        w.__onStreamError(avStr);
                      }
                    }
                  });
                  return callback(null, {
                    returnValue: true,
                    proxyPath: '__cactus_avplay__',
                    url: '__cactus_avplay__',
                    mime: 'video/mp4',
                    duration: data.duration || 0,
                    subtitles: data.subtitles || [],
                    data: data
                  });
                }
              }
              if (data.engine === 'cactus-vod-ts' && w.CactusVODBrowser) {
                // Asegurar que AVPlay (Live TV anterior) esté detenido y oculto para que <video> nunca quede negro
                try { if (w.CactusAVPlay && typeof w.CactusAVPlay.stop === 'function') w.CactusAVPlay.stop(); } catch (_) {}
                w.CactusVODBrowser.start(data, {
                  title: params.title || 'Reproducción',
                  resume: startPos,
                  startTime: startPos,
                  subtitles: data.subtitles || []
                }).then(function () {
                  console.log('[CactusVODBrowser] Started successfully (Motor Web MSE)');
                }).catch(function (err) {
                  var errStr = String(err && err.message || err || '');
                  if (/cancelad/i.test(errStr)) return;
                  var fbAvReq = data.avplayReq || null;
                  if (!fbAvReq && data.session && typeof data.session.mediaRequest === 'function') {
                    try {
                      var mrFb = data.session.mediaRequest();
                      if (mrFb && mrFb.url) {
                        var qFb = mrFb.url.indexOf('?');
                        var cleanFbUrl = qFb > 0 ? mrFb.url.slice(0, qFb) : mrFb.url;
                        var qFbStr = qFb > 0 ? mrFb.url.slice(qFb + 1) : '';
                        var fbHdrs = {};
                        if (mrFb.headers && typeof mrFb.headers === 'object') {
                          for (var fk in mrFb.headers) {
                            if (Object.prototype.hasOwnProperty.call(mrFb.headers, fk) && !/^range$/i.test(fk)) {
                              fbHdrs[fk] = mrFb.headers[fk];
                            }
                          }
                        }
                        if (qFbStr && !fbHdrs['Content-Auth']) fbHdrs['Content-Auth'] = '/vod/?' + qFbStr;
                        fbAvReq = { url: cleanFbUrl, headers: fbHdrs };
                      }
                    } catch (_) {}
                  }
                  if (fbAvReq && w.CactusAVPlay && w.CactusAVPlay.available()) {
                    console.warn('[xe-bridge] CactusVODBrowser falló, activando respaldo AVPlay:', errStr);
                    try {
                      if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                        w.XuperRelay.reportError('vod_diag', 'WEB_TO_AVPLAY err=' + errStr.slice(0, 160), { ch: params.title || '' });
                      }
                      if (w.XuperSpeedDiag && typeof w.XuperSpeedDiag.measure === 'function') {
                        var _sdErr = errStr.slice(0, 110);
                        setTimeout(function () {
                          try { w.XuperSpeedDiag.measure('web_to_avplay', { vodUrl: fbAvReq.url, headers: fbAvReq.headers, backupUrls: fbAvReq.backupUrls, title: params.title || '', reason: _sdErr }); } catch (_) {}
                        }, 1500);
                      }
                    } catch (_) {}
                    w.CactusAVPlay.start({
                      url: fbAvReq.url,
                      headers: fbAvReq.headers,
                      title: params.title || 'Reproducción',
                      kind: 'vod',
                      subtitles: data.subtitles || [],
                      startTime: startPos,
                      resume: startPos
                    }).catch(function (avErr) {
                      var avStr = String(avErr && avErr.message || avErr || '');
                      if (!/cancelad/i.test(avStr) && w.__onStreamError) w.__onStreamError(avStr);
                    });
                    return;
                  }
                  console.error('[CactusVODBrowser error]', err);
                  if (w.__onStreamError) w.__onStreamError(errStr);
                });
                return callback(null, {
                  returnValue: true,
                  proxyPath: '__cactus_vod__',
                  url: '__cactus_vod__',
                  mime: 'application/vnd.apple.mpegurl',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || [],
                  isHls: true,
                  data: data
                });
              }
              var streamUrl = data.url || '';
              if (w.CactusAVPlay && w.CactusAVPlay.available() && streamUrl) {
                w.CactusAVPlay.start({
                  url: streamUrl,
                  headers: data.headers || null,
                  title: params.title || 'Reproducción',
                  kind: 'vod',
                  subtitles: data.subtitles || [],
                  startTime: startPos,
                  resume: startPos
                }).catch(function(err){
                  console.error('[CactusAVPlay error]', err);
                  var errStr = String(err && err.message || err || '');
                  if (!/cancelad/i.test(errStr) && w.__onStreamError) w.__onStreamError(errStr);
                });
                return callback(null, {
                  returnValue: true,
                  proxyPath: '__cactus_avplay__',
                  url: '__cactus_avplay__',
                  mime: 'video/mp4',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || []
                });
              }
              callback(null, {
                returnValue: true,
                proxyPath: streamUrl,
                url: streamUrl,
                mime: 'video/mp4',
                duration: data.duration || 0,
                subtitles: data.subtitles || [],
                isHls: streamUrl.indexOf('.m3u8') !== -1,
                data: data
              });
            });
          }).catch(function (err) {
            console.error('[resolve error]', err);
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'resolveLive') {
          var reqTuneSeq = w.__xeLiveTuneSeq || 0;
          var directStream = params.streamUrl || params.url || '';
          if (directStream && /^https?:\/\//i.test(directStream)) {
            if (w.CactusAVPlay && w.CactusAVPlay.available()) {
              var directResolved = false, directFailHandled = false;
              var handleDirectFail = function(err){
                if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                if (directFailHandled) return;
                directFailHandled = true;
                console.warn('[AVPlay live direct error, falling back to Hls.js]', err);
                if (directResolved || (err && err.mpeg2Unsupported)) {
                  if (w.__onStreamError) w.__onStreamError(String((err && err.message) || err || 'Señal interrumpida por el servidor del canal'));
                } else if (typeof w.pn === 'function') {
                  w.__xuperSkipAvFallbackNext = true;
                  w.pn(directStream);
                } else if (w.__onStreamError) {
                  w.__onStreamError(String((err && err.message) || err || 'Canal no disponible por el momento'));
                }
              };
              w.CactusAVPlay.start({
                url: directStream,
                title: params.name || 'Canal en vivo',
                kind: 'live',
                suppressStreamError: true,
                onError: function(err){ if (directResolved) handleDirectFail(err); }
              }).then(function(){
                directResolved = true;
                console.log('[AVPlay live direct success]');
              }).catch(function(err){
                if (!directResolved) handleDirectFail(err);
              });
              return callback(null, { returnValue: true, url: '__cactus_live__', proxyPath: '__cactus_live__', isHls: true });
            }
            return callback(null, { returnValue: true, url: directStream, proxyPath: directStream, isHls: true });
          }
          var tuneWithItem = function(chItem) {
            var addrList = Array.isArray(chItem.liveAddressList) ? chItem.liveAddressList : [];
            function tryAddressVariant(addrIdx) {
              if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return Promise.resolve();
              var variantItem = addrList.length > 1
                ? Object.assign({}, chItem, { liveAddressList: [addrList[addrIdx]].concat(addrList.filter(function(_, x) { return x !== addrIdx; })) })
                : chItem;
              return w.CactusDirect.http('play', [variantItem]).then(function (res) {
                if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                return res.json().then(function (json) {
                  if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                  var data = json && json.data;
                  if (data && data.engine === 'cactus-live-15' && w.CactusAVPlay) {
                    w.CactusAVPlay.start({
                      kind: 'live',
                      engine: 'cactus-live-15',
                      title: variantItem.name,
                      item: variantItem,
                      hasNextVariant: (addrIdx + 1 < addrList.length)
                    }).then(function() {
                      console.log('[CactusLiveTV] Playing channel successfully');
                    }).catch(function (err) {
                      if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                      console.error('[CactusAVPlay live error]', err);
                      if (addrIdx + 1 < addrList.length) {
                        tryAddressVariant(addrIdx + 1);
                      } else if (w.__onStreamError) {
                        w.__onStreamError(String(err && err.message || err));
                      }
                    });
                    return callback(null, {
                      returnValue: true,
                      url: '__cactus_live__',
                      proxyPath: '__cactus_live__',
                      isHls: true
                    });
                  }
                  var directUrl = data && data.url;
                  if (directUrl) {
                    if (w.CactusAVPlay && w.CactusAVPlay.available()) {
                      w.CactusAVPlay.start({
                        url: directUrl,
                        title: variantItem.name,
                        kind: 'live'
                      }).catch(function(err){
                        if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                        console.error('[AVPlay live]', err);
                        if (addrIdx + 1 < addrList.length) tryAddressVariant(addrIdx + 1);
                      });
                      return callback(null, { returnValue: true, url: '__cactus_live__', proxyPath: '__cactus_live__', isHls: true });
                    }
                    return callback(null, { returnValue: true, url: directUrl, proxyPath: directUrl, isHls: true });
                  }
                  if (addrIdx + 1 < addrList.length) {
                    return tryAddressVariant(addrIdx + 1);
                  }
                  callback(new Error(json && json.error || 'No se pudo sintonizar el canal'), { returnValue: false });
                });
              }).catch(function (err) {
                if ((w.__xeLiveTuneSeq || 0) !== reqTuneSeq) return;
                if (addrIdx + 1 < addrList.length) return tryAddressVariant(addrIdx + 1);
                throw err;
              });
            }
            return tryAddressVariant(0);
          };

          var isCacheFresh = channelCacheTs > 0 && (Date.now() - channelCacheTs) < CHANNEL_CACHE_TTL;
          var cached = channelCache[params.channelCode] || {};
          var fastList = (isCacheFresh && isLicenseValid(cached.liveAddressList))
            ? cached.liveAddressList
            : ((params.liveAddressList && params.liveAddressList.length && params.liveAddressList[0].license && isLicenseValid(params.liveAddressList))
                ? params.liveAddressList
                : (isLicenseValid(cached.liveAddressList) ? cached.liveAddressList : null));

          var tryExternalBackupFallback = function () {
            if (params._xeExternalBackupTried) return false;
            var bUrls = [];
            if (Array.isArray(params.backupUrls)) {
              for (var bi = 0; bi < params.backupUrls.length; bi++) {
                var bu = String(params.backupUrls[bi] || '').trim();
                if (/^https?:\/\//i.test(bu) && bUrls.indexOf(bu) === -1) bUrls.push(bu);
              }
            }
            if (!bUrls.length && params.name) {
              var famTarget = normalizeMenuFamilyKey(params.name);
              var extraLists = [w.__EPIC_SPORTS_CHANNELS, w.__xePortalCache];
              for (var eli = 0; eli < extraLists.length; eli++) {
                var elArr = extraLists[eli];
                if (!Array.isArray(elArr)) continue;
                for (var ei2 = 0; ei2 < elArr.length; ei2++) {
                  var ec = elArr[ei2];
                  if (ec && famTarget && normalizeMenuFamilyKey(ec.name || '') === famTarget) {
                    var eu = String(ec.streamUrl || ec.url || '').trim();
                    if (/^https?:\/\//i.test(eu) && bUrls.indexOf(eu) === -1) bUrls.push(eu);
                  }
                }
              }
            }
            if (bUrls.length) {
              return serviceCall('resolveLive', {
                channelCode: params.channelCode || 'backup-live',
                name: params.name || 'Canal en vivo',
                streamUrl: bUrls[0],
                backupUrls: bUrls.slice(1),
                _xeExternalBackupTried: true
              }, callback);
            }
            return false;
          };

          if (fastList && fastList.length && fastList[0].license) {
            return tuneWithItem({
              channelCode: params.channelCode,
              name: params.name || cached.name || 'Canal en vivo',
              liveAddressList: fastList
            }).catch(function (err) {
              console.warn('[resolveLive fastList tune failed, attempting refreshMasterChannelCache]', err);
              return refreshMasterChannelCache(client, true).then(function() {
                var fresh = channelCache[params.channelCode];
                var freshList = (fresh && isLicenseValid(fresh.liveAddressList)) ? fresh.liveAddressList : null;
                if (freshList && freshList.length) {
                  return tuneWithItem({
                    channelCode: params.channelCode,
                    name: params.name || (fresh && fresh.name) || 'Canal en vivo',
                    liveAddressList: freshList
                  });
                }
                throw err;
              }).catch(function (err2) {
                if (tryExternalBackupFallback()) return;
                console.error('[resolveLive error]', err2);
                callback(err2, { returnValue: false, errorText: String(err2 && err2.message || err2) });
              });
            });
          }

          return refreshMasterChannelCache(client, !isCacheFresh).then(function () {
            var fresh = channelCache[params.channelCode];
            var fallbackList = (fresh && isLicenseValid(fresh.liveAddressList))
              ? fresh.liveAddressList
              : (isLicenseValid(params.liveAddressList) ? params.liveAddressList : ((fresh && fresh.liveAddressList) || params.liveAddressList || []));
            if (fallbackList && fallbackList.length) {
              return tuneWithItem({
                channelCode: params.channelCode,
                name: params.name || (fresh && fresh.name) || 'Canal en vivo',
                liveAddressList: fallbackList
              });
            }
            throw new Error('Canal sin licencia de emisión disponible');
          }).catch(function (err) {
            var fallback = isLicenseValid(params.liveAddressList) ? params.liveAddressList : (cached.liveAddressList || []);
            if (fallback && fallback.length) {
              return tuneWithItem({
                channelCode: params.channelCode,
                name: params.name || cached.name || 'Canal en vivo',
                liveAddressList: fallback
              }).catch(function (err2) {
                if (tryExternalBackupFallback()) return;
                callback(err2, { returnValue: false, errorText: String(err2 && err2.message || err2) });
              });
            }
            if (tryExternalBackupFallback()) return;
            console.error('[resolveLive error after refresh]', err);
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'vipAdultCategories') {
          if (w.__vipAdultCatsCache && (Date.now() - (w.__vipAdultCatsTs || 0)) < 3600000) {
            return callback(null, { returnValue: true, categories: w.__vipAdultCatsCache });
          }
          return client.catalog.getColumnContents('masnew_adult', 1, 100).then(function (col) {
            var kids = (col && col.childColumnList) || [];
            var cats = [];
            for (var i = 0; i < kids.length; i++) {
              if (!kids[i] || !kids[i].id) continue;
              cats.push({
                id: Number(kids[i].id),
                code: kids[i].code || '',
                name: kids[i].name || kids[i].alias || ('Cat ' + kids[i].id)
              });
            }
            w.__vipAdultCatsCache = cats;
            w.__vipAdultCatsTs = Date.now();
            callback(null, { returnValue: true, categories: cats });
          }).catch(function (err) {
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'vipAdultShelf') {
          var colIdVip = Number((params && params.columnId) || 76302);
          var pgNumVip = Math.max(1, Number((params && params.pageNum) || 1));
          var pgSizeVip = Math.max(12, Math.min(48, Number((params && params.pageSize) || 30)));
          return client.api.call(w.XuperConfig.EP.getShelveData, client.catalog._base({
            columnId: colIdVip,
            columnType: '2',
            pageNum: pgNumVip,
            pageSize: pgSizeVip,
            encryptVersion: 0
          })).then(function (res) {
            var data = (res && res.data) || {};
            var list = data.assetList || [];
            var total = Number(data.assetListTotalSize || list.length || 0);
            var out = [];
            for (var i = 0; i < list.length; i++) {
              var a = list[i];
              if (!a || !a.contentId) continue;
              var pUrl = a.posterUrl || (a.posterList && a.posterList[0] && a.posterList[0].fileUrl) || '';
              var lUrl = a.landscapeUrl || pUrl;
              out.push({
                id: String(a.contentId),
                contentId: String(a.contentId),
                title: a.name || a.title || 'Sin título',
                poster: pUrl,
                landscape: lUrl,
                backdrop: lUrl,
                score: a.score || '',
                year: a.releaseTime || a.year || '',
                duration: a.duration || '',
                genres: [],
                kind: 'pelicula',
                type: '1',
                audience: 'adult',
                portal: true,
                _portal: true
              });
            }
            callback(null, {
              returnValue: true,
              columnId: colIdVip,
              pageNum: pgNumVip,
              totalSize: total,
              hasMore: (pgNumVip * pgSizeVip) < total && list.length > 0,
              items: out
            });
          }).catch(function (err) {
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'vipAdultLive') {
          return fetchAllLiveColumnPages(client, 76208).then(function (list) {
            var out = [];
            var seen = {};
            for (var i = 0; i < (list || []).length; i++) {
              var c = list[i];
              if (!c || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
              if (c.channelCode && seen[c.channelCode]) continue;
              if (c.channelCode) {
                seen[c.channelCode] = true;
                channelCache[c.channelCode] = c;
              }
              out.push({
                channelCode: c.channelCode,
                index: c.channelNumber || (out.length + 1),
                name: c.name,
                logo: c.posterUrl || (c.posterList && c.posterList[0] && c.posterList[0].fileUrl) || '',
                uhd: /fhd|uhd|4k/i.test(c.name || ''),
                fav: false,
                now: 'En vivo +18',
                next: '',
                time: '',
                audience: 'adult',
                liveAddressList: c.liveAddressList,
                _hasValidLic: isLicenseValid(c.liveAddressList)
              });
            }
            callback(null, { returnValue: true, channels: out });
          }).catch(function (err) {
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        callback(new Error('Método desconocido: ' + method), { returnValue: false });
      }).catch(function (err) {
        console.warn('[CactusDirect.connect rejected, using local fallback]', method, err);
        if (method === 'home') {
          return callback(null, { returnValue: true, root: params.root || 'movies', items: getBundledHome(params.root || 'movies') });
        }
        if (method === 'liveChannels') {
          return callback(null, { returnValue: true, channels: getBundledChannels(), isFallback: true });
        }
        if (method === 'liveCategories') {
          return callback(null, { returnValue: true, categories: buildDefaultLiveCategories(false) });
        }
        callback(err, { returnValue: false, errorText: String(err && err.message || err) });
      });
    } catch (syncErr) {
      console.error('[Tizen Bridge Sync Error]', method, syncErr);
      if (method === 'home') {
        return callback(null, { returnValue: true, root: params.root || 'movies', items: getBundledHome(params.root || 'movies') });
      }
      if (method === 'liveChannels') {
        return callback(null, { returnValue: true, channels: getBundledChannels() });
      }
      if (method === 'liveCategories') {
        return callback(null, { returnValue: true, categories: [{ id: 76182, name: 'Todos' }] });
      }
      callback(syncErr, { returnValue: false, errorText: String(syncErr && syncErr.message || syncErr) });
    }
    return true;
  }

  // Exportar el puente nativo de Tizen para el controlador
  w.XuperTizenBridge = {
    call: serviceCall,
    fitResolution: fitResolution,
    clearCaches: function() { clearAllCaches(true); }
  };

  try {
    setTimeout(function () {
      try {
        var ua0 = w.__xeOrigUserAgent || (typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '');
        if (ua0 && !w.__xeOrigUserAgent) w.__xeOrigUserAgent = ua0;
        if (!w.XuperEpicSports) serviceCall('__initEpic', {}, function () {});
        if (!/Tizen\s*3\.|AppleWebKit\/538/i.test(ua0) &&
            typeof navigator !== 'undefined' &&
            w.tizen && w.tizen.websetting && typeof w.tizen.websetting.setUserAgentString === 'function') {
          var bootEpicUa = (w.XuperEpicSports && typeof w.XuperEpicSports.getDeviceProfile === 'function')
            ? w.XuperEpicSports.getDeviceProfile().ua
            : 'Dalvik/2.1.0 (Linux; U; Android 14; SM-A546E Build/UP1A.231005.007)';
          var runCredWarmup = function () {
            try {
              if (w.XuperEpicSports && typeof w.XuperEpicSports.ensureCred === 'function') {
                w.XuperEpicSports.ensureCred(false).catch(function () {});
              }
            } catch (_) {}
          };
          if (navigator.userAgent === bootEpicUa) {
            runCredWarmup();
          } else {
            w.tizen.websetting.setUserAgentString(bootEpicUa, runCredWarmup, function () {});
          }
        }
      } catch (_) {}
    }, 6000);
  } catch (_) {}

  try {
    setTimeout(function () {
      try {
        var ver = (w.XuperOTA && w.XuperOTA.BASE_VERSION) || '3.0.1';
        if (!/-exp/i.test(ver)) return;
        var stRaw = w.localStorage && w.localStorage.getItem('xuper.ota.boot_state');
        var rev = 0;
        if (stRaw) { try { rev = JSON.parse(stRaw).rev || 0; } catch (_) {} }
        var mode = (w.XuperConfig && w.XuperConfig.isSecActive && w.XuperConfig.isSecActive()) ? 'SEC' : 'LEGACY';
        var el = d.getElementById('xe-ota-debug-badge');
        if (!el && d.body) {
          el = d.createElement('div');
          el.id = 'xe-ota-debug-badge';
          el.style.cssText = 'position:fixed;bottom:10px;right:16px;z-index:99999;font:600 13px/1.2 sans-serif;color:rgba(255,255,255,.78);background:rgba(0,0,0,.55);padding:4px 10px;border-radius:6px;pointer-events:none;';
          d.body.appendChild(el);
        }
        if (el) el.textContent = 'v' + ver + ' · ota' + rev + ' · ' + mode;
      } catch (_) {}
    }, 2500);
  } catch (_) {}

  /* =========================================================================
     OTA STARTUP UPDATE MODAL (Solo boton "Actualizar ahora")
     ========================================================================= */
  try {
    (function initOtaStartupModal() {
      var modalOpen = false;
      var busy = false;
      var overlayEl = null;

      function getCurrentOtaRev() {
        try {
          var raw = w.localStorage && w.localStorage.getItem('xuper.ota.boot_state');
          if (raw) {
            var st = JSON.parse(raw);
            if (st && Number(st.rev)) return Number(st.rev);
          }
        } catch (_) {}
        return (w.XuperOTA && Number(w.XuperOTA.BASE_REV)) || 105;
      }

      function fetchManifestFresh(cb) {
        if (w.__XE_OTA_CHANNEL === 'vip' || (w.XuperOTA && w.XuperOTA.CHANNEL === 'vip')) {
          return cb(null, null);
        }
        var baseUrl = (w.XuperOTA && w.XuperOTA.MANIFEST_URL)
          || 'https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen4/ota/manifest.json';
        var fallbackUrl = baseUrl.replace(
          'https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen4/',
          'https://cdn.jsdelivr.net/gh/reyesdjrey-ui/Samsung-Xuper@exp-tizen4/'
        );
        var qs = '?t=' + Date.now();
        function tryUrl(u, next) {
          try {
            var x = new XMLHttpRequest();
            x.open('GET', u + qs, true);
            x.timeout = 5000;
            x.onload = function () {
              if (x.status >= 200 && x.status < 300 && x.responseText) {
                try { return cb(JSON.parse(x.responseText)); } catch (_) {}
              }
              if (next) next(); else cb(null);
            };
            x.onerror = x.ontimeout = function () { if (next) next(); else cb(null); };
            x.send();
          } catch (_) {
            if (next) next(); else cb(null);
          }
        }
        tryUrl(baseUrl, function () { tryUrl(fallbackUrl, null); });
      }

      var SEEN_REV_KEY = 'xuper.ota.seen_rev';
      var POST_QR_KEY = 'xuper.ota.post_qr_ver';
      var TG_CHAT_URL = 'https://t.me/+dk41Z35swOBjNTA5';

      function getSeenOtaRev() {
        try {
          var v = w.localStorage && w.localStorage.getItem(SEEN_REV_KEY);
          return v ? Number(v) : 0;
        } catch (_) { return 0; }
      }

      function setSeenOtaRev(rev) {
        try {
          if (w.localStorage && rev) w.localStorage.setItem(SEEN_REV_KEY, String(rev));
        } catch (_) {}
      }

      function showPostUpdateQrModal(verLabel) {
        if (!d.body) return;
        if (overlayEl) {
          try { if (overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl); } catch (_) {}
          overlayEl = null;
        }
        modalOpen = true;
        busy = false;

        var ov = d.createElement('div');
        ov.id = 'xe-ota-update-modal';
        ov.className = 'xe-ota-overlay';

        var tgQrHtml = (w.XuperTgAuth && typeof w.XuperTgAuth.createQrSvgMarkup === 'function')
          ? w.XuperTgAuth.createQrSvgMarkup(TG_CHAT_URL, 186)
          : '<img src="media/ui/settings/qr_telegram_donar.png" alt="QR Telegram" />';

        ov.innerHTML =
          '<div class="xe-ota-card is-wide">' +
            '<div class="xe-ota-accent"></div>' +
            '<div class="xe-ota-icon">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M20 6L9 17l-5-5"/>' +
              '</svg>' +
            '</div>' +
            '<div class="xe-ota-kicker">ACTUALIZACIÓN COMPLETADA</div>' +
            '<div class="xe-ota-title">¡Listo! Ya tienes la nueva versión</div>' +
            '<div class="xe-ota-ver"></div>' +
            '<div class="xe-ota-qr-grid">' +
              '<div class="xe-ota-qr-col is-tg">' +
                '<div class="xe-ota-qr-head">' +
                  '<svg class="xe-ota-qr-ico is-tg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
                    '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>' +
                  '</svg>' +
                  '<span>Chat oficial de Telegram</span>' +
                '</div>' +
                '<div class="xe-ota-qr-sub">Avisos, soporte y novedades de la comunidad</div>' +
                '<div class="xe-ota-qr-box">' + tgQrHtml + '</div>' +
                '<div class="xe-ota-qr-pill tg">t.me/+dk41Z35swOBjNTA5</div>' +
              '</div>' +
              '<div class="xe-ota-qr-col is-kofi">' +
                '<div class="xe-ota-qr-head">' +
                  '<svg class="xe-ota-qr-ico is-heart" viewBox="0 0 24 24" fill="currentColor">' +
                    '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>' +
                  '</svg>' +
                  '<span>Apoya el proyecto en Ko-fi</span>' +
                '</div>' +
                '<div class="xe-ota-qr-sub">Tu donación mantiene los servidores activos</div>' +
                '<div class="xe-ota-qr-box"><img src="media/ui/settings/qr_kofi.png" alt="QR Ko-fi" /></div>' +
                '<div class="xe-ota-qr-pill kofi">ko-fi.com/eclex</div>' +
              '</div>' +
            '</div>' +
            '<div class="xe-ota-btn" id="xe-ota-enter-btn">Entrar a la app</div>' +
          '</div>';

        ov.querySelector('.xe-ota-ver').textContent = String(verLabel || (w.__XE_APP_VERSION || 'v3.1.3'));
        d.body.appendChild(ov);
        overlayEl = ov;

        setTimeout(function () {
          if (overlayEl) overlayEl.classList.add('is-visible');
        }, 30);

        function closeQrModal() {
          modalOpen = false;
          if (overlayEl) {
            overlayEl.classList.remove('is-visible');
            var ref = overlayEl;
            overlayEl = null;
            setTimeout(function () {
              try { if (ref.parentNode) ref.parentNode.removeChild(ref); } catch (_) {}
            }, 240);
          }
        }

        var enterBtn = d.getElementById('xe-ota-enter-btn');
        if (enterBtn) enterBtn.onclick = closeQrModal;

        var onQrKey = function (ev) {
          if (!modalOpen) {
            w.removeEventListener('keydown', onQrKey, true);
            return;
          }
          var kc = ev.keyCode || ev.which || 0;
          ev.preventDefault();
          ev.stopImmediatePropagation();
          if (kc === 13 || kc === 65376 || kc === 10009 || kc === 27 || kc === 8) {
            w.removeEventListener('keydown', onQrKey, true);
            closeQrModal();
          }
        };
        w.addEventListener('keydown', onQrKey, true);
      }

      function showUpdateModal(manifest, alreadyDownloaded) {
        if (modalOpen || !d.body) return;
        modalOpen = true;
        busy = false;

        var ov = d.createElement('div');
        ov.id = 'xe-ota-update-modal';
        ov.className = 'xe-ota-overlay';

        var verTxt = String((manifest && manifest.version) || 'Nueva versión');
        var revNum = Number((manifest && manifest.rev) || getCurrentOtaRev() || 0);
        var notesTxt = String((manifest && manifest.notes) || 'Mejoras de velocidad: portadas instantáneas y mayor estabilidad.');

        ov.innerHTML =
          '<div class="xe-ota-card">' +
            '<div class="xe-ota-accent"></div>' +
            '<div class="xe-ota-icon">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M12 3v12"/>' +
                '<path d="M7 11l5 5 5-5"/>' +
                '<path d="M4 19h16"/>' +
              '</svg>' +
            '</div>' +
            '<div class="xe-ota-kicker">ACTUALIZACIÓN DE XUPER ECLECTIC</div>' +
            '<div class="xe-ota-title">¡Nueva actualización disponible!</div>' +
            '<div class="xe-ota-ver"></div>' +
            '<div class="xe-ota-notes"></div>' +
            '<div class="xe-ota-progress-wrap" id="xe-ota-prog"><div class="xe-ota-progress-bar"></div></div>' +
            '<div class="xe-ota-status" id="xe-ota-status">NOTA: No te preocupes, aunque actualices sigue siendo gratis, no rompe nada, solo mejora con cada actualización.</div>' +
            '<div class="xe-ota-btn" id="xe-ota-btn">Actualizar ahora</div>' +
          '</div>';

        ov.querySelector('.xe-ota-ver').textContent = verTxt;
        ov.querySelector('.xe-ota-notes').textContent = notesTxt;
        d.body.appendChild(ov);
        overlayEl = ov;

        setTimeout(function () {
          if (overlayEl) overlayEl.classList.add('is-visible');
        }, 30);

        var btnEl = d.getElementById('xe-ota-btn');
        var progEl = d.getElementById('xe-ota-prog');
        var statusEl = d.getElementById('xe-ota-status');
        var failedOnce = false;

        function closeUpdateModal() {
          modalOpen = false;
          busy = false;
          w.removeEventListener('keydown', onKey, true);
          if (overlayEl) {
            overlayEl.classList.remove('is-visible');
            var ref = overlayEl;
            overlayEl = null;
            setTimeout(function () {
              try { if (ref.parentNode) ref.parentNode.removeChild(ref); } catch (_) {}
            }, 240);
          }
        }

        var onKey = function (ev) {
          if (!modalOpen) {
            w.removeEventListener('keydown', onKey, true);
            return;
          }
          var kc = ev.keyCode || ev.which || 0;
          ev.preventDefault();
          ev.stopImmediatePropagation();
          if (kc === 13 || kc === 65376) {
            triggerUpdate();
          } else if (failedOnce && (kc === 10009 || kc === 27 || kc === 8)) {
            closeUpdateModal();
          }
        };

        function triggerUpdate() {
          if (busy) return;
          busy = true;
          if (btnEl) {
            btnEl.classList.add('is-busy');
            btnEl.textContent = alreadyDownloaded ? 'Aplicando actualización...' : 'Descargando actualización...';
          }
          if (progEl) progEl.classList.add('is-active');
          if (statusEl) {
            statusEl.classList.remove('is-error');
            statusEl.textContent = 'No apagues tu televisor, solo tomará unos segundos...';
          }
          if (alreadyDownloaded) {
            setSeenOtaRev(revNum);
            setTimeout(function () {
              if (btnEl) btnEl.textContent = '¡Actualización lista!';
              if (statusEl) statusEl.textContent = 'Disfruta la nueva versión de Xuper Eclectic';
              setTimeout(function () {
                w.removeEventListener('keydown', onKey, true);
                modalOpen = false;
                if (overlayEl) {
                  overlayEl.classList.remove('is-visible');
                  var ref = overlayEl;
                  overlayEl = null;
                  setTimeout(function () {
                    try { if (ref.parentNode) ref.parentNode.removeChild(ref); } catch (_) {}
                  }, 240);
                }
              }, 700);
            }, 1100);
            return;
          }
          if (w.XuperOTA && typeof w.XuperOTA.checkAfterLogin === 'function') {
            w.XuperOTA.checkAfterLogin(function (updated) {
              if (updated) {
                setSeenOtaRev(revNum);
                if (btnEl) btnEl.textContent = '¡Listo! Reiniciando...';
                if (statusEl) statusEl.textContent = 'Aplicando nueva versión...';
                setTimeout(function () { w.location.reload(); }, 650);
              } else {
                busy = false;
                failedOnce = true;
                if (progEl) progEl.classList.remove('is-active');
                if (btnEl) {
                  btnEl.classList.remove('is-busy');
                  btnEl.textContent = 'Reintentar actualización';
                }
                if (statusEl) {
                  statusEl.classList.add('is-error');
                  statusEl.textContent = 'No se pudo descargar ahora. Presiona OK para reintentar o ATRÁS para continuar.';
                }
              }
            });
          } else {
            setSeenOtaRev(revNum);
            setTimeout(function () { w.location.reload(); }, 400);
          }
        }

        if (btnEl) btnEl.onclick = triggerUpdate;
        w.addEventListener('keydown', onKey, true);
      }

      function checkStartupOta() {
        try {
          var postQrVer = w.localStorage && w.localStorage.getItem(POST_QR_KEY);
          if (postQrVer) {
            w.localStorage.removeItem(POST_QR_KEY);
            showPostUpdateQrModal(postQrVer);
            return;
          }
        } catch (_) {}
        var curRev = getCurrentOtaRev();
        var seenRev = getSeenOtaRev();
        fetchManifestFresh(function (m) {
          if (m && Number(m.rev) > curRev) {
            showUpdateModal(m, false);
            return;
          }
          if (curRev > seenRev) {
            var info = (m && Number(m.rev) === curRev) ? m : {
              rev: curRev,
              version: (w.__XE_APP_VERSION || 'v3.1.3'),
              notes: 'Mejoras de velocidad: portadas instantáneas y mayor estabilidad.'
            };
            showUpdateModal(info, true);
          }
        });
      }

      w.XuperUpdateUI = {
        checkNow: checkStartupOta,
        showModal: showUpdateModal,
        showQrModal: showPostUpdateQrModal
      };

      setTimeout(checkStartupOta, 1200);
    })();
  } catch (_) {}

  /* =========================================================================
     XUPER LOCAL PROXY MANAGER (127.0.0.1:2729 — HLS prefetch + /fetch v3)
     ========================================================================= */
  try {
    (function initLocalProxyManager() {
      var BASE = 'http://127.0.0.1:2729';
      var mgr = {
        ready: false,
        ver: 0,
        rulesVer: 0,
        otaCapable: false,
        otaMode: 'base',
        otaRev: 0,
        otaSha256: '',
        caps: [],
        _starting: false,
        _otaSyncDone: false,
        _rulesSyncDone: false,
        _waiters: [],
        _probeReported: false
      };
      function reportProbe(msg, t0) {
        if (mgr._probeReported) return;
        mgr._probeReported = true;
        try {
          if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
            w.XuperRelay.reportError('local_proxy_probe', msg + ' ms=' + (Date.now() - t0));
          }
        } catch (_) {}
      }
      function notifyWaiters(ok) {
        var list = mgr._waiters.splice(0, mgr._waiters.length);
        for (var i = 0; i < list.length; i++) {
          try { list[i](!!ok); } catch (_) {}
        }
      }
      function checkHealth(cb) {
        try {
          var x = new XMLHttpRequest();
          x.open('GET', BASE + '/health', true);
          x.timeout = 1200;
          x.onload = function () {
            if (x.status === 200 && x.responseText) {
              try {
                var j = JSON.parse(x.responseText);
                if (j && j.ok) {
                  mgr.ready = true;
                  mgr._everReady = true;
                  mgr.ver = Number(j.ver) || 1;
                  mgr.rulesVer = Number(j.rulesVer || 0);
                  mgr.otaCapable = !!j.otaCapable;
                  mgr.otaMode = String(j.otaMode || 'base');
                  mgr.otaRev = Number(j.otaRev || 0);
                  mgr.otaSha256 = String(j.otaSha256 || '');
                  mgr.caps = Array.isArray(j.caps) ? j.caps : ['hls'];
                  trySyncProxyOta();
                  if (mgr.ver >= 14 && !mgr._rulesSyncDone) {
                    setTimeout(function () { mgr.syncRulesOta(); }, 1800);
                  }
                  return cb(true, j);
                }
              } catch (_) {}
            }
            cb(false, null);
          };
          x.onerror = x.ontimeout = function () { cb(false, null); };
          x.send();
        } catch (_) { cb(false, null); }
      }
      function trySyncProxyOta() {
        if (mgr._otaSyncDone || !mgr.otaCapable) return;
        var pkg = w.__XE_OTA_PROXY;
        if (!pkg || !pkg.code || !pkg.sha256 || !pkg.sig) return;
        var targetSha = String(pkg.sha256).toLowerCase();
        var targetVer = Number(pkg.ver || 0);
        var targetRev = Number(pkg.rev || 0);
        if (mgr.otaMode === 'ota' && mgr.otaSha256 === targetSha) {
          mgr._otaSyncDone = true;
          return;
        }
        if (mgr.otaMode === 'base' && targetVer <= mgr.ver && targetRev <= mgr.otaRev) {
          mgr._otaSyncDone = true;
          return;
        }
        mgr._otaSyncDone = true;
        try {
          var x = new XMLHttpRequest();
          x.open('POST', BASE + '/ota-update', true);
          x.timeout = 6000;
          x.setRequestHeader('Content-Type', 'application/json');
          x.onload = function () {
            if (x.status === 200) {
              setTimeout(function () {
                checkHealth(function () {});
              }, 900);
            }
          };
          x.send(JSON.stringify({
            code: pkg.code,
            ver: targetVer,
            rev: targetRev,
            sha256: targetSha,
            sig: pkg.sig
          }));
        } catch (_) {}
      }
      mgr.syncRulesOta = function (manifestUrl) {
        if (!mgr.ready || mgr.ver < 14 || mgr._rulesSyncing) return Promise.resolve({ ok: false, skipped: true });
        mgr._rulesSyncDone = true;
        mgr._rulesSyncing = true;
        var url = manifestUrl || ('https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen4/ota/native-dns-ota.json?t=' + Date.now());
        var loadManifest = function () {
          if (typeof mgr.fetch === 'function') {
            return mgr.fetch({ url: url, method: 'GET', timeoutMs: 8000 }).then(function (r) {
              if (r && r.ok && r.status === 200 && r.body) return JSON.parse(r.body);
              return null;
            }).catch(function () { return null; });
          }
          return Promise.resolve(null);
        };
        var loadFallbackXhr = function () {
          return new Promise(function (resolve) {
            try {
              var x = new XMLHttpRequest();
              x.open('GET', url, true);
              x.timeout = 8000;
              x.onload = function () {
                if (x.status === 200 && x.responseText) {
                  try { return resolve(JSON.parse(x.responseText)); } catch (_) {}
                }
                resolve(null);
              };
              x.onerror = x.ontimeout = function () { resolve(null); };
              x.send();
            } catch (_) { resolve(null); }
          });
        };
        return loadManifest().then(function (mf) {
          return mf || loadFallbackXhr();
        }).then(function (mf) {
          if (!mf || !mf.rules || !mf.rules.data || !mf.rules.sha256 || !mf.rules.sig) {
            return { ok: true, skipped: 'no_rules' };
          }
          var targetVer = Number(mf.rules.ver) || 0;
          if (targetVer <= (Number(mgr.rulesVer) || 0)) {
            return { ok: true, skipped: 'up_to_date', rulesVer: mgr.rulesVer };
          }
          var rStr = typeof mf.rules.data === 'string' ? mf.rules.data : JSON.stringify(mf.rules.data);
          return new Promise(function (resolve) {
            try {
              var x = new XMLHttpRequest();
              x.open('POST', BASE + '/ota-rules', true);
              x.timeout = 5000;
              x.setRequestHeader('Content-Type', 'application/json');
              x.onload = function () {
                if (x.status === 200 && x.responseText) {
                  try {
                    var j = JSON.parse(x.responseText);
                    if (j && j.ok) {
                      mgr.rulesVer = Number(j.rulesVer || targetVer);
                      try {
                        if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                          w.XuperRelay.reportError('local_proxy_probe', 'LP_RULES_OTA_OK ver=' + mgr.ver + ' rules=' + mgr.rulesVer);
                        }
                      } catch (_) {}
                      return resolve({ ok: true, rulesVer: mgr.rulesVer });
                    }
                  } catch (_) {}
                }
                resolve({ ok: false, status: x.status || 0 });
              };
              x.onerror = x.ontimeout = function () { resolve({ ok: false, status: 0 }); };
              x.send(JSON.stringify({ rules: rStr, sha256: mf.rules.sha256, sig: mf.rules.sig, ver: targetVer }));
            } catch (_) { resolve({ ok: false }); }
          });
        }).catch(function () {
          return { ok: false };
        }).then(function (out) {
          mgr._rulesSyncing = false;
          return out;
        });
      };
      function getServiceId() {
        var svcId = 'XupEcExp01.LocalProxyService';
        try {
          if (w.tizen && w.tizen.application && typeof w.tizen.application.getCurrentApplication === 'function') {
            var appInfo = w.tizen.application.getCurrentApplication().appInfo;
            if (appInfo && appInfo.packageId) return String(appInfo.packageId).trim() + '.LocalProxyService';
            var curId = String((appInfo && appInfo.id) || '');
            var dot = curId.indexOf('.');
            if (dot > 0) svcId = curId.slice(0, dot) + '.LocalProxyService';
          }
        } catch (_) {}
        return svcId;
      }
      function startService(t0) {
        if (mgr.ready) { notifyWaiters(true); return; }
        if (mgr._starting) return;
        mgr._starting = true;
        checkHealth(function (ok, info) {
          if (ok) {
            mgr._starting = false;
            reportProbe('ALIVE_ALREADY ver=' + (info && info.ver || 1), t0);
            notifyWaiters(true);
            if (typeof mgr._tryReportSysInfo === 'function') setTimeout(mgr._tryReportSysInfo, 1200);
            return;
          }
          var svcId = getServiceId();
          if (!w.tizen || !w.tizen.application) {
            mgr._starting = false;
            reportProbe('NO_TIZEN_APP_API', t0);
            notifyWaiters(false);
            return;
          }
          try {
            if (w.tizen.systeminfo && typeof w.tizen.systeminfo.getCapability === 'function') {
              var pvStr = String(w.tizen.systeminfo.getCapability('http://tizen.org/feature/platform.version') || '');
              var pvMajor = parseFloat(pvStr) || 0;
              var hasWebSvc = w.tizen.systeminfo.getCapability('http://tizen.org/feature/web.service');
              var preferNative = false;
              try { preferNative = (w.localStorage && w.localStorage.getItem('xe.prefer_native_proxy') === '1'); } catch (_) {}
              if ((pvMajor >= 8 && hasWebSvc === false) || (pvMajor >= 8 && preferNative)) {
                // En Tizen 8-10 sin web.service (webSvc=0) o si ya memorizó que el Ayudante Nativo es ganador, ir directo sin perder tiempo
                svcId = 'XupEcExp01.XEDnsService';
              }
            }
          } catch (_) {}
          function pollAfterLaunch(usedAc) {
            var tries = 0;
            var acTried = !!usedAc;
            function step() {
              tries++;
              checkHealth(function (ok2, info2) {
                if (ok2) {
                  mgr._starting = false;
                  mgr._lastDiag = 'ALIVE ver=' + (info2 && info2.ver || 1) + ' tries=' + tries + (acTried ? ' via=ac' : ' via=launch');
                  reportProbe('ALIVE_AFTER_LAUNCH ver=' + (info2 && info2.ver || 1) + ' tries=' + tries + (acTried ? ' ac=1' : ''), t0);
                  notifyWaiters(true);
                  if (typeof mgr._tryReportSysInfo === 'function') setTimeout(mgr._tryReportSysInfo, 1500);
                } else if (tries === 4 && !acTried && w.tizen && w.tizen.application && typeof w.tizen.application.launchAppControl === 'function') {
                  acTried = true;
                  try {
                    var ac2 = new w.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
                    w.tizen.application.launchAppControl(ac2, svcId, function () { setTimeout(step, 500); }, function (eAc) {
                      mgr._lastDiag = 'AC_FB_ERR:' + String(eAc && (eAc.name || eAc.message) || eAc).slice(0, 60);
                      setTimeout(step, 700);
                    });
                    return;
                  } catch (exAc) {}
                  setTimeout(step, 700);
                } else if (tries < 26) {
                  setTimeout(step, 700);
                } else {
                  mgr._starting = false;
                  mgr._lastDiag = 'LAUNCH_OK_NO_HEALTH svc=' + svcId + ' tries=' + tries + (acTried ? ' ac=1' : '');
                  reportProbe(mgr._lastDiag, t0);
                  notifyWaiters(false);
                  // Reintento silencioso tardio por si Node.js termino de arrancar justo despues del timeout
                  setTimeout(function () {
                    if (!mgr.ready) checkHealth(function () {});
                  }, 6000);
                }
              });
            }
            setTimeout(step, 350);
          }
          // En Tizen 8.0/9.0/10.0, launchAppControl despierta <tizen:service> al instante sin perder 5s en launch()
          var tzMajLp = 0;
          try {
            var mTzLp = /Tizen\s+(\d+)/i.exec(navigator.userAgent || '');
            if (mTzLp) tzMajLp = parseInt(mTzLp[1], 10) || 0;
          } catch (_) {}
          if (tzMajLp >= 8 && typeof w.tizen.application.launchAppControl === 'function') {
            try {
              var acFirst = new w.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
              w.tizen.application.launchAppControl(acFirst, svcId, function () { pollAfterLaunch(true); }, function () {
                if (typeof w.tizen.application.launch === 'function') {
                  try { w.tizen.application.launch(svcId, function () { pollAfterLaunch(true); }, function () { mgr._starting = false; notifyWaiters(false); }); return; } catch (_) {}
                }
                mgr._starting = false;
                notifyWaiters(false);
              });
              return;
            } catch (_) {}
          }
          // Tizen 3.0-7.0: usar tizen.application.launch() primero (silencioso en segundo plano)
          if (typeof w.tizen.application.launch === 'function') {
            try {
              w.tizen.application.launch(svcId, function () { pollAfterLaunch(false); }, function (err) {
                var eStr = String(err && (err.name || err.message) || err).slice(0, 80);
                mgr._lastDiag = 'LAUNCH_ERR:' + eStr;
                if (typeof w.tizen.application.launchAppControl === 'function') {
                  try {
                    var acFb = new w.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
                    w.tizen.application.launchAppControl(acFb, svcId, function () { pollAfterLaunch(true); }, function (err2) {
                      mgr._starting = false;
                      mgr._lastDiag = 'LAUNCH_ERR:' + eStr + '|AC_ERR:' + String(err2 && (err2.name || err2.message) || err2).slice(0, 60);
                      reportProbe(mgr._lastDiag, t0);
                      notifyWaiters(false);
                    });
                    return;
                  } catch (exFb) {}
                }
                mgr._starting = false;
                reportProbe('LAUNCH_ERR svc=' + svcId + ' err=' + eStr, t0);
                notifyWaiters(false);
              });
              return;
            } catch (ex1) {}
          }
          if (typeof w.tizen.application.launchAppControl === 'function') {
            try {
              var ac = new w.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
              w.tizen.application.launchAppControl(ac, svcId, function () { pollAfterLaunch(true); }, function (err2) {
                mgr._starting = false;
                mgr._lastDiag = 'LAUNCH_AC_ERR svc=' + svcId + ' err=' + String(err2 && (err2.name || err2.message) || err2).slice(0, 80);
                reportProbe(mgr._lastDiag, t0);
                notifyWaiters(false);
              });
              return;
            } catch (ex2) {}
          }
          mgr._starting = false;
          reportProbe('NO_LAUNCH_METHOD', t0);
          notifyWaiters(false);
        });
      }
      mgr.ensure = function (timeoutMs) {
        if (mgr.ready) return Promise.resolve(true);
        return new Promise(function (resolve) {
          var done = false;
          function fin(ok) { if (!done) { done = true; resolve(!!ok); } }
          mgr._waiters.push(fin);
          setTimeout(function () { fin(mgr.ready); }, Math.max(400, Number(timeoutMs) || 2500));
          startService(Date.now());
        });
      };
      function wakeAndRetry(fn) {
        if (!mgr._everReady) return Promise.resolve(null);
        mgr.ready = false;
        return mgr.ensure(2400).then(function (ok) {
          return ok ? fn(true) : null;
        });
      }
      mgr.openStream = function (origin, mediaCode, headers, _retried) {
        if (!mgr.ready) {
          if (!_retried && mgr._everReady) return wakeAndRetry(function () { return mgr.openStream(origin, mediaCode, headers, true); });
          return Promise.resolve(null);
        }
        return new Promise(function (resolve) {
          try {
            var h = headers || {};
            var x = new XMLHttpRequest();
            x.open('POST', BASE + '/open', true);
            x.timeout = 1800;
            x.setRequestHeader('Content-Type', 'application/json');
            x.onload = function () {
              if (x.status === 200 && x.responseText) {
                try {
                  var j = JSON.parse(x.responseText);
                  if (j && j.ok && j.playlistUrl) return resolve(j.playlistUrl);
                } catch (_) {}
              }
              resolve(null);
            };
            x.onerror = x.ontimeout = function () {
              if (!_retried && mgr._everReady && x.status === 0) {
                wakeAndRetry(function () { return mgr.openStream(origin, mediaCode, headers, true); }).then(resolve, function () { resolve(null); });
                return;
              }
              resolve(null);
            };
            x.send(JSON.stringify({
              origin: origin,
              mediaCode: mediaCode,
              auth: h['Content-Auth'] || h['content-auth'] || '',
              license: h['Content-License'] || h['content-license'] || '',
              ua: h['User-Agent'] || h['user-agent'] || 'Ranger/4.13.9-e84208b9'
            }));
          } catch (_) { resolve(null); }
        });
      };
      mgr.fetch = function (reqObj, _retried) {
        if (!mgr.ready) {
          if (!_retried && mgr._everReady && mgr.ver >= 3) return wakeAndRetry(function () { return mgr.fetch(reqObj, true); });
          return Promise.resolve(null);
        }
        if (mgr.ver < 3) return Promise.resolve(null);
        return new Promise(function (resolve) {
          try {
            var x = new XMLHttpRequest();
            x.open('POST', BASE + '/fetch', true);
            x.timeout = Math.min(22000, (Number(reqObj && reqObj.timeoutMs) || 10000) + 2000);
            x.setRequestHeader('Content-Type', 'application/json');
            x.onload = function () {
              if (x.status === 200 && x.responseText) {
                try { return resolve(JSON.parse(x.responseText)); } catch (_) {}
              }
              resolve(null);
            };
            x.onerror = x.ontimeout = function () {
              if (!_retried && mgr._everReady && x.status === 0) {
                wakeAndRetry(function () { return mgr.fetch(reqObj, true); }).then(resolve, function () { resolve(null); });
                return;
              }
              resolve(null);
            };
            x.send(JSON.stringify(reqObj || {}));
          } catch (_) { resolve(null); }
        });
      };
      mgr.isSeamlessEnabled = function () {
        if (w.__XE_SEAMLESS_PROTO === true) return true;
        try { return localStorage.getItem('xe_seamless_proto') === '1'; } catch (_) { return false; }
      };
      function seamlessJsonReq(method, path, bodyObj, timeoutMs, _retried) {
        if (!mgr.ready) {
          if (!_retried && mgr._everReady && mgr.ver >= 7) {
            return wakeAndRetry(function () { return seamlessJsonReq(method, path, bodyObj, timeoutMs, true); });
          }
          return Promise.resolve(null);
        }
        if (mgr.ver < 7) return Promise.resolve(null);
        return new Promise(function (resolve) {
          try {
            var x = new XMLHttpRequest();
            x.open(method, BASE + path, true);
            x.timeout = timeoutMs || 3500;
            if (bodyObj !== null && bodyObj !== undefined) x.setRequestHeader('Content-Type', 'application/json');
            x.onload = function () {
              if (x.status === 200 && x.responseText) {
                try { return resolve(JSON.parse(x.responseText)); } catch (_) {}
              }
              resolve(null);
            };
            x.onerror = x.ontimeout = function () {
              if (!_retried && mgr._everReady && x.status === 0) {
                wakeAndRetry(function () { return seamlessJsonReq(method, path, bodyObj, timeoutMs, true); }).then(resolve, function () { resolve(null); });
                return;
              }
              resolve(null);
            };
            x.send(bodyObj !== null && bodyObj !== undefined ? JSON.stringify(bodyObj) : null);
          } catch (_) { resolve(null); }
        });
      }
      mgr.openSeamless = function (sources, opts) {
        var payload = Object.assign({ sources: sources || [] }, opts || {});
        return seamlessJsonReq('POST', '/seamless/open', payload, 4000, false);
      };
      mgr.updateSeamlessSources = function (sid, sources) {
        if (!sid) return Promise.resolve(null);
        return seamlessJsonReq('POST', '/seamless/' + sid + '/update-sources', { sources: sources || [] }, 3000, false);
      };
      mgr.faultSeamless = function (sid, opts) {
        if (!sid) return Promise.resolve(null);
        return seamlessJsonReq('POST', '/seamless/' + sid + '/fault', opts || { mode: 'drop', sec: 25 }, 2500, false);
      };
      mgr.getSeamlessEvents = function (sid) {
        if (!sid) return Promise.resolve(null);
        return seamlessJsonReq('GET', '/seamless/' + sid + '/events', null, 2000, false);
      };
      mgr.closeSeamless = function (sid) {
        if (!sid) return Promise.resolve(null);
        return seamlessJsonReq('POST', '/seamless/' + sid + '/close', {}, 1500, false);
      };
      mgr.getSysInfo = function (_retried) {
        if (!mgr.ready) {
          if (!_retried && mgr._everReady && mgr.ver >= 6) {
            return wakeAndRetry(function () { return mgr.getSysInfo(true); });
          }
          return Promise.resolve({ ok: false, status: 0, reason: 'not_ready' });
        }
        if (mgr.ver < 6) return Promise.resolve({ ok: false, status: 0, reason: 'ver_old_' + mgr.ver });
        return new Promise(function (resolve) {
          try {
            var x = new XMLHttpRequest();
            x.open('GET', BASE + '/sysinfo', true);
            x.timeout = 3000;
            x.onload = function () {
              if (x.status === 200 && x.responseText) {
                try {
                  var parsed = JSON.parse(x.responseText);
                  if (parsed && parsed.ok) return resolve(parsed);
                  return resolve({ ok: false, status: 200, reason: String(parsed && parsed.error || 'ok_false').slice(0, 60) });
                } catch (_) {
                  return resolve({ ok: false, status: 200, reason: 'bad_json' });
                }
              }
              resolve({ ok: false, status: x.status || 0, reason: 'http_' + (x.status || 0) });
            };
            x.onerror = function () {
              if (!_retried && mgr._everReady && x.status === 0) {
                wakeAndRetry(function () { return mgr.getSysInfo(true); }).then(resolve, function () { resolve({ ok: false, status: 0, reason: 'net_err' }); });
                return;
              }
              resolve({ ok: false, status: x.status || 0, reason: 'net_err' });
            };
            x.ontimeout = function () {
              resolve({ ok: false, status: 0, reason: 'timeout' });
            };
            x.send();
          } catch (ex) { resolve({ ok: false, status: 0, reason: 'ex_' + String(ex && ex.message || ex).slice(0, 40) }); }
        });
      };
      mgr.lastPlaySnap = null;
      mgr.getLastPlaybackSnap = function () {
        if (mgr.lastPlaySnap) return mgr.lastPlaySnap;
        try {
          var raw = sessionStorage.getItem('xe_last_play_snap');
          if (raw) {
            var p = JSON.parse(raw);
            if (p && p.ts) { mgr.lastPlaySnap = p; return p; }
          }
        } catch (_) {}
        return null;
      };
      mgr.capturePlaybackSnap = function (meta) {
        meta = meta || {};
        var webMb = 0;
        try {
          if (w.performance && w.performance.memory && w.performance.memory.usedJSHeapSize) {
            webMb = Math.round(w.performance.memory.usedJSHeapSize / 1048576);
          }
        } catch (_) {}
        var saveSnap = function (si) {
          var tot = (si && si.ok) ? (Number(si.ramTotalMb) || 0) : 0;
          var free = (si && si.ok) ? (Number(si.ramFreeMb) || 0) : 0;
          var used = tot > 0 ? Math.max(0, tot - free) : 0;
          var pct = tot > 0 ? Math.min(100, Math.round((used / tot) * 100)) : 0;
          var prev = mgr.getLastPlaybackSnap();
          var sameTitle = !!(prev && prev.title && meta.title && prev.title === meta.title && (Date.now() - (prev.ts || 0)) < 600000);
          var peakUsed = sameTitle ? Math.max(prev.peakUsedMb || 0, used) : used;
          var peakProxy = sameTitle ? Math.max(prev.peakProxyMb || 0, (si && si.proxyRssMb) || 0) : ((si && si.proxyRssMb) || 0);
          var snap = {
            ts: Date.now(),
            title: String(meta.title || '').slice(0, 40),
            isLive: !!meta.isLive,
            engine: String(meta.engine || 'AVPlay'),
            lpActive: !!meta.localProxy,
            lpReady: !!mgr.ready,
            lpVer: Number(mgr.ver) || 0,
            hasSys: !!(si && si.ok),
            ramTotalMb: tot,
            ramFreeMb: free,
            ramUsedMb: used,
            ramPct: pct,
            proxyRssMb: (si && si.ok) ? (Number(si.proxyRssMb) || 0) : 0,
            webMb: webMb,
            cpuCores: (si && si.ok) ? (Number(si.cpuCores) || 0) : 0,
            cpuSpeedMhz: (si && si.ok) ? (Number(si.cpuSpeedMhz) || 0) : 0,
            load1m: (si && si.ok && si.load1m != null) ? Number(si.load1m) : 0,
            peakUsedMb: peakUsed,
            peakProxyMb: peakProxy
          };
          mgr.lastPlaySnap = snap;
          try { sessionStorage.setItem('xe_last_play_snap', JSON.stringify(snap)); } catch (_) {}
        };
        if (mgr.ready && mgr.ver >= 6 && typeof mgr.getSysInfo === 'function') {
          mgr.getSysInfo().then(saveSnap, function () { saveSnap(null); });
        } else {
          saveSnap(null);
        }
      };
      mgr._tryReportSysInfo = function () {
        if (mgr._sysReported || !mgr.ready || mgr.ver < 6) return;
        mgr._sysReported = true;
        mgr.getSysInfo().then(function (si) {
          if (!si || !si.ok) {
            var rsn = (si && si.reason) ? si.reason : 'empty';
            try {
              if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                w.XuperRelay.reportError('sysinfo_diag', 'FAIL ver=' + (mgr.ver || 0) + ' st=' + (si && si.status || 0) + ' reason=' + rsn);
              }
            } catch (_) {}
            return;
          }
          var usedMb = Math.max(0, (Number(si.ramTotalMb) || 0) - (Number(si.ramFreeMb) || 0));
          var webMb = 0;
          try {
            if (w.performance && w.performance.memory && w.performance.memory.usedJSHeapSize) {
              webMb = Math.round(w.performance.memory.usedJSHeapSize / 1048576);
            }
          } catch (_) {}
          var msg = 'ram=' + usedMb + '/' + (si.ramTotalMb || 0) + 'MB free=' + (si.ramFreeMb || 0) + 'MB lp=' + (si.proxyRssMb || 0) + 'MB web=' + webMb + 'MB cpu=' + (si.cpuCores || 0) + 'x' + (si.cpuSpeedMhz || 0) + 'MHz load=' + (si.load1m != null ? si.load1m : '?');
          try {
            if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('sysinfo_diag', msg);
            }
          } catch (_) {}
        });
      };
      setTimeout(mgr._tryReportSysInfo, 8500);
      mgr.reconnect = function () {
        var t0 = Date.now();
        mgr.ready = false;
        mgr._starting = false;
        mgr._lastDiag = '';
        return mgr.ensure(12500).then(function (ok) {
          var ms = Date.now() - t0;
          if (ok) {
            try { if (w.XuperRelay && w.XuperRelay.reportError) w.XuperRelay.reportError('lp_reconnect_diag', 'OK ver=' + mgr.ver + ' ms=' + ms + ' ' + (mgr._lastDiag || '')); } catch (_) {}
            if (typeof mgr._tryReportSysInfo === 'function') setTimeout(mgr._tryReportSysInfo, 600);
            return { ok: true, ver: mgr.ver, mode: 'tv' };
          }
          var isEmu = !!(w.XuperEngineConfig && w.XuperEngineConfig.isEmulator);
          if (!isEmu) {
            try { if (w.XuperRelay && w.XuperRelay.reportError) w.XuperRelay.reportError('lp_reconnect_diag', 'FAIL ms=' + ms + ' ' + (mgr._lastDiag || 'timeout')); } catch (_) {}
            return { ok: false, ver: 0, mode: 'tv' };
          }
          return new Promise(function (resolve) {
            try {
              var emuBase = 'http://10.0.2.2:2730';
              var x = new XMLHttpRequest();
              x.open('GET', emuBase + '/health', true);
              x.timeout = 1800;
              x.onload = function () {
                if (x.status === 200 && x.responseText) {
                  try {
                    var j = JSON.parse(x.responseText);
                    if (j && j.ok) {
                      BASE = emuBase;
                      mgr.base = emuBase;
                      mgr.ready = true;
                      mgr._everReady = true;
                      mgr.ver = Number(j.ver) || 1;
                      mgr.caps = Array.isArray(j.caps) ? j.caps : ['hls'];
                      return resolve({ ok: true, ver: mgr.ver, mode: 'emu_pc' });
                    }
                  } catch (_) {}
                }
                resolve({ ok: false, ver: 0, mode: 'emu_pc' });
              };
              x.onerror = x.ontimeout = function () { resolve({ ok: false, ver: 0, mode: 'emu_pc' }); };
              x.send();
            } catch (_) { resolve({ ok: false, ver: 0, mode: 'emu_pc' }); }
          });
        });
      };
      w.XuperSeamlessTest = {
        enable: function (on) {
          var v = on !== false;
          w.__XE_SEAMLESS_PROTO = v;
          try { localStorage.setItem('xe_seamless_proto', v ? '1' : '0'); } catch (_) {}
          return v;
        },
        isEnabled: function () { return mgr.isSeamlessEnabled(); },
        cutActiveServer: function (sec, mode) {
          var sid = w.__xeActiveSeamlessSid || '';
          if (!sid) return Promise.resolve({ ok: false, error: 'no_active_seamless_session' });
          return mgr.faultSeamless(sid, { sec: sec || 25, mode: mode || 'drop' });
        },
        status: function () {
          var sid = w.__xeActiveSeamlessSid || '';
          if (!sid) return Promise.resolve({ ok: false, error: 'no_active_seamless_session' });
          return mgr.getSeamlessEvents(sid);
        }
      };
      w.XuperLocalProxy = mgr;
      startService(Date.now());
    })();
  } catch (_) {}

  // Módulo Nativo DNS para Tizen 10+ (MessagePort + DoH + OTA en memoria)
  try {
    (function () {
      var DNS_SVC_IDS = ['XupEcExp01.XEDnsService', 'org.tizen.example.XEDnsService'];
      var DNS_SVC_ID = DNS_SVC_IDS[0];
      var DNS_PORT_NAME = 'XE_DNS_PORT';
      var nd = {
        ready: false,
        ver: 0,
        baseVer: 0,
        otaMode: 'base',
        providers: 0,
        serviceId: DNS_SVC_ID,
        _starting: false,
        _localPort: null,
        _remotePort: null,
        _pending: Object.create(null),
        _waiters: []
      };

      function notifyWaiters(ok) {
        var list = nd._waiters.splice(0, nd._waiters.length);
        for (var i = 0; i < list.length; i++) {
          try { list[i](ok); } catch (_) {}
        }
      }

      function ensurePorts() {
        if (nd._localPort && nd._remotePort) return true;
        if (!w.tizen || !w.tizen.messageport) return false;
        try {
          if (!nd._localPort) {
            nd._localPort = w.tizen.messageport.requestLocalMessagePort('XE_WEB_DNS_' + String(Date.now()).slice(-6));
            nd._localPort.addMessagePortListener(function (data) {
              try {
                var obj = {};
                for (var i = 0; i < data.length; i++) obj[data[i].key] = data[i].value;
                var p = nd._pending[obj.id];
                if (!p) return;
                var seq = Number(obj.seq) || 0;
                var total = Number(obj.total) || 1;
                p.chunks[seq] = obj.data || '';
                p.got++;
                if (p.got >= total) {
                  clearTimeout(p.timer);
                  delete nd._pending[obj.id];
                  try { p.resolve(JSON.parse(p.chunks.join(''))); } catch (e) { p.reject(e); }
                }
              } catch (_) {}
            });
          }
          if (!nd._remotePort) {
            nd._remotePort = w.tizen.messageport.requestRemoteMessagePort(DNS_SVC_ID, DNS_PORT_NAME);
          }
          return true;
        } catch (_) {
          return false;
        }
      }

      function sendMsg(items, timeoutMs) {
        return new Promise(function (resolve, reject) {
          if (!ensurePorts()) return reject(new Error('messageport_unavailable'));
          var reqId = String(Date.now()).slice(-6) + '_' + String(Math.floor(Math.random() * 100000));
          nd._pending[reqId] = {
            chunks: [],
            got: 0,
            resolve: resolve,
            reject: reject,
            timer: setTimeout(function () {
              delete nd._pending[reqId];
              reject(new Error('native_dns_timeout'));
            }, timeoutMs || 12000)
          };
          try {
            var payload = [{ key: 'id', value: reqId }].concat(items || []);
            nd._remotePort.sendMessage(payload, nd._localPort);
          } catch (e) {
            clearTimeout(nd._pending[reqId].timer);
            delete nd._pending[reqId];
            reject(e);
          }
        });
      }

      nd.health = function () {
        return sendMsg([{ key: 'op', value: 'health' }], 4000).then(function (r) {
          if (r && r.ok) {
            nd.ready = true;
            nd.ver = Number(r.ver) || 1;
            nd.baseVer = Number(r.baseVer) || 1;
            nd.otaMode = String(r.otaMode || 'base');
            nd.providers = Number(r.providers) || 8;
          }
          return r;
        });
      };

      nd.resolve = function (host) {
        return sendMsg([{ key: 'op', value: 'resolve' }, { key: 'host', value: String(host || '') }], 8000);
      };

      nd.fetch = function (opts) {
        var o = opts || {};
        var items = [
          { key: 'op', value: 'fetch' },
          { key: 'url', value: String(o.url || '') },
          { key: 'method', value: String(o.method || 'GET').toUpperCase() },
          { key: 'headers', value: JSON.stringify(o.headers || {}) }
        ];
        if (o.body != null) items.push({ key: 'body', value: String(o.body) });
        return sendMsg(items, Math.max(8000, Number(o.timeoutMs) || 15000));
      };

      nd.updateOta = function (dllBase64, sha256, sig, ver) {
        return sendMsg([
          { key: 'op', value: 'ota_update' },
          { key: 'dll', value: String(dllBase64 || '') },
          { key: 'sha256', value: String(sha256 || '') },
          { key: 'sig', value: String(sig || '') },
          { key: 'ver', value: String(ver || 2) }
        ], 15000).then(function (r) {
          if (r && r.ok) {
            nd.ver = Number(r.ver) || nd.ver;
            nd.otaMode = String(r.otaMode || 'ota_dll');
          }
          return r;
        });
      };

      nd.updateOtaJs = function (code, sha256, sig, ver) {
        return sendMsg([
          { key: 'op', value: 'ota_update_js' },
          { key: 'code', value: String(code || '') },
          { key: 'sha256', value: String(sha256 || '') },
          { key: 'sig', value: String(sig || '') },
          { key: 'ver', value: String(ver || 2) }
        ], 15000).then(function (r) {
          if (r && r.ok) {
            nd.ver = Number(r.ver) || nd.ver;
            nd.otaMode = String(r.otaMode || 'ota_js');
          }
          return r;
        });
      };

      nd.updateOtaRules = function (rulesJson, sha256, sig, ver) {
        return sendMsg([
          { key: 'op', value: 'ota_update_rules' },
          { key: 'rules', value: String(rulesJson || '') },
          { key: 'sha256', value: String(sha256 || '') },
          { key: 'sig', value: String(sig || '') },
          { key: 'ver', value: String(ver || 1) }
        ], 10000).then(function (r) {
          if (r && r.ok) {
            nd.rulesVer = Number(r.rulesVer) || nd.rulesVer || 1;
            if (r.providers) nd.providers = Number(r.providers);
          }
          return r;
        });
      };

      nd.syncOta = function () {
        if (!nd.ready || nd._syncingOta) return Promise.resolve({ skipped: true });
        nd._syncingOta = true;
        var manifestUrl = 'https://raw.githubusercontent.com/reyesdjrey-ui/Samsung-Xuper/exp-tizen4/ota/native-dns-ota.json?t=' + Math.floor(Date.now() / 60000);
        var reportOta = function (msg) {
          try {
            if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('local_proxy_probe', msg);
            }
          } catch (_) {}
        };
        var fetchManifest = function () {
          if (typeof w.fetch === 'function') {
            return w.fetch(manifestUrl, { cache: 'no-store' }).then(function (r) {
              if (!r || !r.ok) throw new Error('http_' + (r ? r.status : 0));
              return r.text().then(function (txt) { return { ok: true, body: txt }; });
            }).catch(function () {
              return nd.fetch({ url: manifestUrl, method: 'GET', timeoutMs: 12000 });
            });
          }
          return nd.fetch({ url: manifestUrl, method: 'GET', timeoutMs: 12000 });
        };
        return fetchManifest().then(function (res) {
          if (!res || !res.ok || !res.body) {
            reportOta('NATIVE_DNS_OTA_FAIL step=manifest err=' + String(res && res.error || 'empty'));
            return { ok: false, error: 'manifest_fetch_failed' };
          }
          var mf = null;
          try { mf = JSON.parse(res.body); } catch (_) {
            reportOta('NATIVE_DNS_OTA_FAIL step=json len=' + String(res.body || '').length);
            return { ok: false, error: 'manifest_bad_json' };
          }
          var chain = Promise.resolve({ ok: true, applied: [] });
          var applied = [];

          // Plan C: JSON Rules
          if (mf.rules && Number(mf.rules.ver) > (Number(nd.rulesVer) || 0) && mf.rules.data && mf.rules.sha256 && mf.rules.sig) {
            chain = chain.then(function () {
              var rStr = typeof mf.rules.data === 'string' ? mf.rules.data : JSON.stringify(mf.rules.data);
              return nd.updateOtaRules(rStr, mf.rules.sha256, mf.rules.sig, mf.rules.ver).then(function (rr) {
                if (rr && rr.ok) applied.push('rules_v' + rr.rulesVer);
              });
            });
          }

          // Plan A (.dll) with automatic fallback to Plan B (Jint JS)
          if (mf.brain && Number(mf.brain.ver) > (Number(nd.ver) || 0)) {
            chain = chain.then(function () {
              var tryPlanB = function () {
                if (!mf.brain.js || !mf.brain.js.code || !mf.brain.js.sha256 || !mf.brain.js.sig) return Promise.resolve();
                return nd.updateOtaJs(mf.brain.js.code, mf.brain.js.sha256, mf.brain.js.sig, mf.brain.ver).then(function (jr) {
                  if (jr && jr.ok) applied.push('js_v' + jr.ver);
                });
              };
              if (mf.brain.dll && mf.brain.dll.b64 && mf.brain.dll.sha256 && mf.brain.dll.sig) {
                return nd.updateOta(mf.brain.dll.b64, mf.brain.dll.sha256, mf.brain.dll.sig, mf.brain.ver).then(function (dr) {
                  if (dr && dr.ok) { applied.push('dll_v' + dr.ver); return; }
                  reportOta('NATIVE_DNS_OTA_FAIL step=dll err=' + String(dr && dr.error || 'unknown') + ' ver=' + mf.brain.ver);
                  return tryPlanB();
                }).catch(function (de) {
                  reportOta('NATIVE_DNS_OTA_FAIL step=dll_exc err=' + String(de && de.message || de));
                  return tryPlanB();
                });
              }
              return tryPlanB();
            });
          }

          return chain.then(function () {
            if (applied.length) {
              reportOta('NATIVE_DNS_OTA_OK applied=' + applied.join(',') + ' ver=' + nd.ver + ' mode=' + nd.otaMode + ' rules=' + (nd.rulesVer || 0));
            }
            return { ok: true, applied: applied, ver: nd.ver, otaMode: nd.otaMode, rulesVer: nd.rulesVer || 0 };
          });
        }).catch(function (e) {
          reportOta('NATIVE_DNS_OTA_FAIL step=catch err=' + String(e && e.message || e));
          return { ok: false, error: String(e && e.message || e) };
        }).then(function (out) {
          nd._syncingOta = false;
          return out;
        });
      };

      nd.init = function (cb) {
        if (typeof cb === 'function') nd._waiters.push(cb);
        if (nd.ready) { notifyWaiters(true); return; }
        if (nd._starting) return;
        if (!w.tizen || !w.tizen.messageport || !w.tizen.application) { notifyWaiters(false); return; }
        nd._starting = true;

        function onAlive(r) {
          nd._starting = false;
          if (r && r.rulesVer != null) nd.rulesVer = Number(r.rulesVer) || 0;
          notifyWaiters(true);
          try {
            if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('local_proxy_probe', 'NATIVE_DNS_OK pkg=T8-10(.NET) ver=' + nd.ver + ' mode=' + nd.otaMode + ' rules=' + (nd.rulesVer || 0) + ' doh=' + nd.providers);
            }
          } catch (_) {}
          setTimeout(function () { nd.syncOta(); }, 3000);
        }

        function probeLoop(triesLeft) {
          nd.health().then(function (r) {
            if (r && r.ok) {
              onAlive(r);
            } else if (triesLeft > 0) {
              setTimeout(function () { probeLoop(triesLeft - 1); }, 600);
            } else {
              nd._starting = false;
              notifyWaiters(false);
            }
          }).catch(function () {
            if (triesLeft > 0) {
              setTimeout(function () { probeLoop(triesLeft - 1); }, 600);
            } else {
              nd._starting = false;
              notifyWaiters(false);
            }
          });
        }

        var lastNdErr = '';
        function tryCandidate(idx) {
          if (idx >= DNS_SVC_IDS.length) {
            nd._starting = false;
            try {
              var tzM = /Tizen\s+(\d+)/i.exec((w.navigator && w.navigator.userAgent) || '');
              var tzMaj = tzM ? parseInt(tzM[1], 10) : 0;
              var isWrongWgt = (tzMaj >= 8 && /NotFoundError/i.test(lastNdErr));
              if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
                if (isWrongWgt) {
                  w.XuperRelay.reportError('local_proxy_probe', 'WRONG_WGT_PKG pkg=T3-7_en_TV_T' + tzMaj + ' (' + (lastNdErr || 'NotFoundError') + ')');
                } else {
                  w.XuperRelay.reportError('local_proxy_probe', 'NATIVE_DNS_FAIL ' + (lastNdErr || 'all_candidates_failed'));
                }
              }
              if (isWrongWgt && !w.__xeWrongWgtNotified) {
                w.__xeWrongWgtNotified = true;
                setTimeout(function () {
                  try {
                    if (typeof w.showPlayerToast === 'function') {
                      w.showPlayerToast('Aviso: tu TV es Tizen ' + tzMaj + ' pero tiene instalado el paquete de Tizen 3-7. Instala la versión Tizen 8-10.', 8000);
                    }
                  } catch (_) {}
                }, 4000);
              }
            } catch (_) {}
            notifyWaiters(false);
            return;
          }
          DNS_SVC_ID = DNS_SVC_IDS[idx];
          nd.serviceId = DNS_SVC_ID;
          nd._remotePort = null;
          nd.health().then(function (r) {
            if (r && r.ok) {
              onAlive(r);
              return;
            }
            throw new Error('not_alive');
          }).catch(function () {
            try {
              var ac = new w.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
              w.tizen.application.launchAppControl(ac, DNS_SVC_ID, function () {
                setTimeout(function () { probeLoop(8); }, 500);
              }, function (acErr) {
                lastNdErr = DNS_SVC_ID + ':' + String(acErr && (acErr.name || acErr.message) || acErr || 'ac_err').slice(0, 60);
                tryCandidate(idx + 1);
              });
            } catch (ex) {
              lastNdErr = DNS_SVC_ID + ':ex_' + String(ex && ex.message || ex).slice(0, 50);
              tryCandidate(idx + 1);
            }
          });
        }

        tryCandidate(0);
      };

      w.XuperNativeDns = nd;
      // En Tizen 10 (web.service === false) iniciar automáticamente al arrancar;
      // en Tizen 8-9, iniciar como respaldo silencioso solo si el Ayudante Node.js no arranca en 9s
      try {
        var pvStr2 = w.tizen && w.tizen.systeminfo && typeof w.tizen.systeminfo.getCapability === 'function'
          ? String(w.tizen.systeminfo.getCapability('http://tizen.org/feature/platform.version') || '')
          : '';
        var pvMajor2 = parseFloat(pvStr2) || 0;
        var hasWs = w.tizen && w.tizen.systeminfo && typeof w.tizen.systeminfo.getCapability === 'function'
          ? w.tizen.systeminfo.getCapability('http://tizen.org/feature/web.service')
          : true;
        var preferNative2 = false;
        try { preferNative2 = (w.localStorage && w.localStorage.getItem('xe.prefer_native_proxy') === '1'); } catch (_) {}
        if ((pvMajor2 >= 8 && hasWs === false) || (pvMajor2 >= 8 && preferNative2)) {
          nd.init(function (ok) {
            if (ok) {
              try { w.localStorage.setItem('xe.prefer_native_proxy', '1'); } catch (_) {}
              if (w.XuperLocalProxy && !w.XuperLocalProxy.ready && typeof w.XuperLocalProxy.reconnect === 'function') {
                w.XuperLocalProxy.reconnect();
              }
            } else if (preferNative2) {
              try { w.localStorage.removeItem('xe.prefer_native_proxy'); } catch (_) {}
            }
          });
        } else if (pvMajor2 >= 8) {
          setTimeout(function () {
            if (!w.XuperLocalProxy || !w.XuperLocalProxy.ready) {
              nd.init(function (ok) {
                if (ok) {
                  try { w.localStorage.setItem('xe.prefer_native_proxy', '1'); } catch (_) {}
                  if (w.XuperLocalProxy && typeof w.XuperLocalProxy.reconnect === 'function') {
                    w.XuperLocalProxy.reconnect();
                  }
                }
              });
            }
          }, 9000);
        }
      } catch (_) {}
    })();
  } catch (_) {}

  // Medidor de velocidad automático + doble lectura (Internet general + Servidores VOD) -> Caja Negra Exp
  try {
    (function () {
      var sd = {
        _busy: false,
        _lastAutoAt: 0,
        lastCfMbps: 0
      };
      function extractHost(u) {
        try {
          var s = String(u || '');
          if (s.indexOf('127.0.0.1:2729') !== -1) {
            var m = /[?&](?:url|u)=([^&]+)/i.exec(s);
            if (m && m[1]) s = decodeURIComponent(m[1]);
          }
          var hm = /^https?:\/\/([^\/]+)/i.exec(s);
          return hm ? hm[1].toLowerCase() : '';
        } catch (_) { return ''; }
      }
      function measureCf(rounds) {
        return new Promise(function (resolve) {
          var totalBytes = 0, t0 = Date.now(), idx = 0, maxR = rounds || 1;
          function step() {
            if (idx >= maxR) {
              var ms = Math.max(20, Date.now() - t0);
              var mbps = ((totalBytes * 8) / (ms / 1000)) / 1000000;
              sd.lastCfMbps = Number(mbps.toFixed(1));
              return resolve({ ok: true, mbps: mbps.toFixed(1), ms: ms, kb: Math.round(totalBytes / 1024) });
            }
            idx++;
            try {
              var x = new XMLHttpRequest();
              x.open('GET', 'https://catalog.xupereclectic.xyz/data/home.json?spd=' + Date.now() + '_' + idx, true);
              x.timeout = 8000;
              x.onload = function () {
                if (x.status === 200 && x.responseText) {
                  totalBytes += x.responseText.length;
                  step();
                } else {
                  resolve({ ok: false, err: 'HTTP' + x.status, ms: Date.now() - t0 });
                }
              };
              x.onerror = function () { resolve({ ok: false, err: 'NET_ERR', ms: Date.now() - t0 }); };
              x.ontimeout = function () { resolve({ ok: false, err: 'TMO', ms: Date.now() - t0 }); };
              x.send();
            } catch (_) { resolve({ ok: false, err: 'EX', ms: Date.now() - t0 }); }
          }
          step();
        });
      }
      function probeUrlRange(rawUrl, hdrs) {
        return new Promise(function (resolve) {
          var host = extractHost(rawUrl);
          if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) return resolve(null);
          var t0 = Date.now();
          var targetUrl = rawUrl;
          // Si viene envuelta en 127.0.0.1:2729/stream-proxy, extraer destino real si lp esta apagado
          if (targetUrl.indexOf('127.0.0.1:2729') !== -1 && !(w.XuperLocalProxy && w.XuperLocalProxy.ready)) {
            var mu = /[?&](?:url|u)=([^&]+)/i.exec(targetUrl);
            if (mu && mu[1]) {
              try { targetUrl = decodeURIComponent(mu[1]); } catch (_) {}
            }
          }
          try {
            var reqHdrs = { 'Range': 'bytes=0-262143' };
            if (hdrs && typeof hdrs === 'object' && targetUrl.indexOf('127.0.0.1:2729') === -1) {
              if (hdrs['Content-Auth']) reqHdrs['Content-Auth'] = hdrs['Content-Auth'];
              if (hdrs['Content-License']) reqHdrs['Content-License'] = hdrs['Content-License'];
            }
            var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
            var tmo = setTimeout(function () { if (ctrl) try { ctrl.abort(); } catch (_) {} }, 7500);
            w.fetch(targetUrl, { method: 'GET', headers: reqHdrs, redirect: 'follow', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
              .then(function (r) {
                if (r.status !== 200 && r.status !== 206) {
                  clearTimeout(tmo);
                  return resolve((host || '?') + ':HTTP' + r.status + '(' + (Date.now() - t0) + 'ms)');
                }
                return r.arrayBuffer().then(function (buf) {
                  clearTimeout(tmo);
                  var ms = Math.max(15, Date.now() - t0);
                  var mbps = ((buf.byteLength * 8) / (ms / 1000)) / 1000000;
                  resolve((host || '?') + ':' + mbps.toFixed(1) + 'Mbps(' + ms + 'ms/' + Math.round(buf.byteLength / 1024) + 'KB)');
                });
              })
              .catch(function (e) {
                clearTimeout(tmo);
                var ms = Date.now() - t0;
                var tag = (e && e.name === 'AbortError') ? 'TMO' : 'ERR';
                resolve((host || '?') + ':' + tag + '(' + ms + 'ms)');
              });
          } catch (_) {
            resolve((host || '?') + ':EX');
          }
        });
      }
      function probeSlbVodHosts() {
        var c = (w.XuperCactus && w.XuperCactus.client) ? w.XuperCactus.client : null;
        var slbProm = (c && c.stream && c.stream._slbCache)
          ? Promise.resolve(c.stream._slbCache)
          : ((w.CactusDirect && typeof w.CactusDirect.connect === 'function')
            ? w.CactusDirect.connect().then(function (cl) { return (cl && cl.stream && cl.stream._slbCache) ? cl.stream._slbCache : (cl && cl.stream ? cl.stream.getSlbInfo({ forceRefresh: false }) : null); }).catch(function () { return null; })
            : Promise.resolve(null));
        return slbProm.then(function (slb) {
          var list = (slb && slb.cdn_list) || [];
          var hosts = [];
          var seen = Object.create(null);
          for (var i = 0; i < list.length; i++) {
            var x = list[i];
            if (!x || x.tag !== 'vod' || !x.url_list || !x.url_list.length) continue;
            var u0 = x.url_list[0] && x.url_list[0].url || '';
            if (/sign_type=cs/i.test(u0)) continue;
            var h = extractHost(x.main_addr);
            if (h && !seen[h]) { seen[h] = true; hosts.push(h); }
          }
          if (!hosts.length) return [];
          var probes = [];
          for (var j = 0; j < Math.min(2, hosts.length); j++) {
            (function (hName) {
              probes.push(new Promise(function (resolve) {
                var t0 = Date.now();
                var x = new XMLHttpRequest();
                x.open('GET', 'http://' + hName + '/ping_xe?t=' + Date.now(), true);
                x.timeout = 5000;
                x.onload = function () { resolve(hName + ':HTTP' + x.status + '(' + (Date.now() - t0) + 'ms)'); };
                x.onerror = function () { resolve(hName + ':BLOCK/ERR(' + (Date.now() - t0) + 'ms)'); };
                x.ontimeout = function () { resolve(hName + ':TMO(' + (Date.now() - t0) + 'ms)'); };
                try { x.send(); } catch (_) { resolve(hName + ':EX'); }
              }));
            })(hosts[j]);
          }
          return Promise.all(probes);
        }).catch(function () { return []; });
      }
      sd.measure = function (trigger, opts) {
        opts = opts || {};
        var isManual = (trigger === 'manual');
        var now = Date.now();
        if (sd._busy) return Promise.resolve(false);
        if (!isManual && sd._lastAutoAt && (now - sd._lastAutoAt) < 45000) return Promise.resolve(false);
        sd._busy = true;
        if (!isManual) sd._lastAutoAt = now;
        var cfProm = measureCf(isManual ? 2 : 1);
        var vodProm;
        if (opts.vodUrl) {
          var vList = [probeUrlRange(opts.vodUrl, opts.headers)];
          if (opts.backupUrls && opts.backupUrls.length && opts.backupUrls[0] && opts.backupUrls[0].url) {
            vList.push(probeUrlRange(opts.backupUrls[0].url, opts.backupUrls[0].headers));
          }
          vodProm = Promise.all(vList).then(function (arr) { return arr.filter(Boolean); });
        } else {
          vodProm = probeSlbVodHosts();
        }
        return Promise.all([cfProm, vodProm]).then(function (res) {
          var cf = res[0] || {};
          var vods = res[1] || [];
          var cfTxt = cf.ok ? (cf.mbps + 'Mbps(' + cf.ms + 'ms/' + cf.kb + 'KB)') : ('FAIL:' + (cf.err || '?') + '(' + (cf.ms || 0) + 'ms)');
          var rsnTxt = opts.reason ? (' err=' + String(opts.reason).slice(0, 110)) : '';
          var msg = 'TRIG=' + String(trigger || 'auto') + ' cf=' + cfTxt + (vods.length ? (' | ' + vods.join(' | ')) : '') + rsnTxt;
          try {
            if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('net_speed_diag', msg, { ch: opts.title || '' });
            }
          } catch (_) {}
          sd._busy = false;
          return true;
        }).catch(function () {
          sd._busy = false;
          return false;
        });
      };
      sd.reportManual = function (mbps, ms, bytes) {
        sd.lastCfMbps = Number(Number(mbps || 0).toFixed(1));
        probeSlbVodHosts().then(function (vods) {
          var msg = 'TRIG=manual cf=' + Number(mbps || 0).toFixed(1) + 'Mbps(' + (ms || 0) + 'ms/' + Math.round((bytes || 0) / 1024) + 'KB)' + (vods.length ? (' | ' + vods.join(' | ')) : '');
          try {
            if (w.XuperRelay && typeof w.XuperRelay.reportError === 'function') {
              w.XuperRelay.reportError('net_speed_diag', msg);
            }
          } catch (_) {}
        });
      };
      w.XuperSpeedDiag = sd;
      // Medición silenciosa única al arrancar (14s después del boot) para registrar Mbps reales en Caja Negra Exp
      setTimeout(function () {
        sd.measure('boot');
      }, 14000);
    })();
  } catch (_) {}

})(window, document);
