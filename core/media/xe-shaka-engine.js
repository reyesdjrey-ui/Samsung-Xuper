/* Xuper Eclectic Shaka Player Engine v1.0.0 (Tizen 4.0-10.0, H.264/H.265 TS via virtual HLS) */
(function (w, d) {
  'use strict';

  var active = null;
  var startSeq = 0;
  var polyfilled = false;
  var schemeRegistered = false;

  function q(id) { return d.getElementById(id); }

  function isMiniPanel(panel) {
    var det = q('screen-detail');
    if (panel && panel.classList && panel.classList.contains('is-mini')) return true;
    if (det && det.classList && det.classList.contains('is-active')) return true;
    return false;
  }

  function encodeUtf8(str) {
    if (typeof w.TextEncoder === 'function') {
      return new w.TextEncoder().encode(str).buffer;
    }
    var utf8 = unescape(encodeURIComponent(str));
    var arr = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i++) arr[i] = utf8.charCodeAt(i);
    return arr.buffer;
  }

  function buildMasterM3u8(encodeFormat) {
    var isHevc = /265|hevc|hvc1|hev1/i.test(String(encodeFormat || ''));
    var codecs = isHevc ? 'hvc1.1.6.L120.90,mp4a.40.2' : 'avc1.640028,mp4a.40.2';
    return [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-STREAM-INF:BANDWIDTH=3500000,CODECS="' + codecs + '"',
      'xupershaka://media.m3u8'
    ].join('\n') + '\n';
  }

  function buildVirtualM3u8(segments) {
    var maxDur = 1;
    for (var i = 0; i < segments.length; i++) {
      var dur = Number(segments[i] && segments[i].duration) || 2;
      if (dur > maxDur) maxDur = dur;
    }
    var lines = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-TARGETDURATION:' + Math.ceil(maxDur),
      '#EXT-X-MEDIA-SEQUENCE:0',
      '#EXT-X-PLAYLIST-TYPE:VOD'
    ];
    for (var j = 0; j < segments.length; j++) {
      var dSec = Math.max(0.1, Number(segments[j] && segments[j].duration) || 2);
      lines.push('#EXTINF:' + dSec.toFixed(3) + ',');
      lines.push('xupershaka://seg/' + j + '.ts');
    }
    lines.push('#EXT-X-ENDLIST');
    return lines.join('\n') + '\n';
  }

  function renewSession(s) {
    if (!s || !s.sessionOpts) return Promise.resolve(s && s.session);
    if (s._renewing) return s._renewing;
    var c = w.XuperCactus && w.XuperCactus.client ? w.XuperCactus.client : null;
    if (!c || !c.stream || typeof c.stream.getSlbInfo !== 'function') return Promise.resolve(s.session);
    s._renewing = c.stream.getSlbInfo({ forceRefresh: true }).then(function (slb) {
      var fresh = c.stream.createCflSession('vod', s.sessionOpts, slb);
      s.session = fresh;
      if (s.source) s.source.session = fresh;
      s._renewing = null;
      return fresh;
    }).catch(function (err) {
      s._renewing = null;
      throw err;
    });
    return s._renewing;
  }

  function fetchSegmentBytes(s, segIdx, attempt, abortState) {
    attempt = attempt || 0;
    if (!s || s.ended || active !== s || (abortState && abortState.aborted)) {
      return Promise.reject(new Error('Aborted'));
    }
    var part = s.segments && s.segments[segIdx];
    if (!part) return Promise.reject(new Error('Segmento no encontrado: ' + segIdx));

    // Renovación proactiva de token SLB antes de vencer (soporta películas de 3+ horas)
    if (s.session && s.session.expired && (Date.now() / 1000) >= (s.session.expired - 150)) {
      renewSession(s).catch(function () {});
    }

    var req = s.session && s.session.mediaRequest ? s.session.mediaRequest('bytes=' + part.start + '-' + part.end) : null;
    if (!req || !/^https?:\/\//i.test(req.url)) {
      return Promise.reject(new Error('URL multimedia no válida'));
    }

    var cfg = w.XuperEngineConfig || {};
    var isT4 = !!(cfg && cfg.tizenVersion > 0 && cfg.tizenVersion <= 4.0);
    var hasBackupHost = !!(s.session && typeof s.session.hasNextHost === 'function' && s.session.hasNextHost());
    var segTimeoutMs = (attempt === 0 && hasBackupHost) ? (isT4 ? 7000 : 8000) : (isT4 ? 14000 : 15000);

    var ctrl = (typeof w.AbortController === 'function') ? new w.AbortController() : null;
    if (abortState && ctrl) abortState.ctrl = ctrl;
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      if (ctrl) try { ctrl.abort(); } catch (_) {}
    }, segTimeoutMs);

    var lpV12 = !!(w.XuperLocalProxy && w.XuperLocalProxy.ready && Number(w.XuperLocalProxy.ver || 0) >= 12);
    var useDohNow = !!(lpV12 && typeof w.__xeBuildVodProxyFetch === 'function');
    var effReq = useDohNow ? w.__xeBuildVodProxyFetch(req) : req;
    var fetchOpts = {
      method: 'GET',
      headers: effReq.headers || {},
      redirect: 'follow',
      cache: 'no-store'
    };
    if (ctrl) fetchOpts.signal = ctrl.signal;

    return fetch(effReq.url, fetchOpts).catch(function (fe) {
      if (!useDohNow && ((fe instanceof TypeError) || timedOut) && typeof w.__xeBuildVodProxyFetch === 'function' && typeof w.__xeEnsureVodProxy === 'function') {
        return w.__xeEnsureVodProxy(7000).then(function (ok) {
          if (!ok) throw fe;
          var pf = w.__xeBuildVodProxyFetch(req);
          return fetch(pf.url, { method: 'GET', headers: pf.headers || {}, redirect: 'follow', cache: 'no-store' });
        });
      }
      throw fe;
    }).then(function (r) {
      clearTimeout(timer);
      if (abortState && abortState.aborted) throw new Error('Aborted');

      if ((r.status === 401 || r.status === 403) && attempt < 3 && s.sessionOpts) {
        return renewSession(s).then(function () {
          return fetchSegmentBytes(s, segIdx, attempt + 1, abortState);
        });
      }
      if ((r.status === 404 || r.status >= 500) && attempt < Math.max(3, (s.session && s.session.hostCount ? s.session.hostCount + 1 : 3))) {
        if (s.session && typeof s.session.rotateHost === 'function' && s.session.hasNextHost && s.session.hasNextHost() && attempt < (s.session.hostCount || 1)) {
          if (typeof s.session.penalizeCurrentHost === 'function') try { s.session.penalizeCurrentHost(); } catch (_) {}
          s.session.rotateHost();
          return fetchSegmentBytes(s, segIdx, attempt + 1, abortState);
        }
        if (s.sessionOpts && (!s._lastSlbRenewAt || (Date.now() - s._lastSlbRenewAt) > 20000)) {
          s._lastSlbRenewAt = Date.now();
          return renewSession(s).then(function () {
            return fetchSegmentBytes(s, segIdx, attempt + 1, abortState);
          });
        }
      }
      if (r.status !== 206 && r.status !== 200) {
        throw new Error('CDN HTTP ' + r.status);
      }
      return r.arrayBuffer();
    }).then(function (buf) {
      if (!buf || buf.byteLength < 188) throw new Error('Segmento demasiado corto');
      if (buf.byteLength % 188 !== 0) {
        var validLen = Math.floor(buf.byteLength / 188) * 188;
        if (validLen >= 188) buf = buf.slice(0, validLen);
      }
      return buf;
    }).catch(function (err) {
      clearTimeout(timer);
      if (s.ended || active !== s || (abortState && abortState.aborted)) throw err;
      if (attempt < 3) {
        if (s.session && typeof s.session.rotateHost === 'function' && s.session.hasNextHost && s.session.hasNextHost()) {
          if (typeof s.session.penalizeCurrentHost === 'function') try { s.session.penalizeCurrentHost(); } catch (_) {}
          try { s.session.rotateHost(); } catch (_) {}
        }
        return new Promise(function (res) { setTimeout(res, timedOut ? 150 : 500 * (attempt + 1)); }).then(function () {
          return fetchSegmentBytes(s, segIdx, attempt + 1, abortState);
        });
      }
      throw err;
    });
  }

  function ensureShakaReady() {
    if (!w.shaka || !w.shaka.Player) return false;
    if (!polyfilled) {
      try { if (w.shaka.polyfill && w.shaka.polyfill.installAll) w.shaka.polyfill.installAll(); } catch (_) {}
      polyfilled = true;
    }
    if (!w.shaka.Player.isBrowserSupported || !w.shaka.Player.isBrowserSupported()) return false;
    if (!schemeRegistered && w.shaka.net && w.shaka.net.NetworkingEngine && w.shaka.net.NetworkingEngine.registerScheme) {
      w.shaka.net.NetworkingEngine.registerScheme('xupershaka', function (uri, request, requestType) {
        var abortState = { aborted: false, ctrl: null };
        var p = new Promise(function (resolve, reject) {
          var s = active;
          if (!s || s.ended) {
            return reject(new w.shaka.util.Error(w.shaka.util.Error.Severity.RECOVERABLE, w.shaka.util.Error.Category.NETWORK, w.shaka.util.Error.Code.OPERATION_ABORTED));
          }
          if (/master\.m3u8/i.test(uri)) {
            return resolve({
              uri: uri,
              originalUri: uri,
              data: encodeUtf8(s.masterM3u8),
              headers: { 'content-type': 'application/vnd.apple.mpegurl' }
            });
          }
          if (/media\.m3u8|playlist\.m3u8/i.test(uri)) {
            return resolve({
              uri: uri,
              originalUri: uri,
              data: encodeUtf8(s.m3u8Text),
              headers: { 'content-type': 'application/vnd.apple.mpegurl' }
            });
          }
          var m = /\/seg\/(\d+)\.ts/i.exec(uri);
          if (!m) {
            return reject(new w.shaka.util.Error(w.shaka.util.Error.Severity.CRITICAL, w.shaka.util.Error.Category.NETWORK, w.shaka.util.Error.Code.MALFORMED_DATA_URI));
          }
          var segIdx = parseInt(m[1], 10);
          fetchSegmentBytes(s, segIdx, 0, abortState).then(function (buf) {
            resolve({
              uri: uri,
              originalUri: uri,
              data: buf,
              headers: { 'content-type': 'video/mp2t' }
            });
          }).catch(function (err) {
            var code = abortState.aborted ? w.shaka.util.Error.Code.OPERATION_ABORTED : w.shaka.util.Error.Code.HTTP_ERROR;
            reject(new w.shaka.util.Error(w.shaka.util.Error.Severity.RECOVERABLE, w.shaka.util.Error.Category.NETWORK, code, uri, err && err.message || ''));
          });
        });
        return new w.shaka.util.AbortableOperation(p, function () {
          abortState.aborted = true;
          if (abortState.ctrl) try { abortState.ctrl.abort(); } catch (_) {}
          return Promise.resolve();
        });
      });
      schemeRegistered = true;
    }
    return true;
  }

  function buildAudioAdapter(s) {
    var adapter = {
      selected: 0,
      tracks: function () {
        if (!s || !s.player) return [];
        try {
          var langs = s.player.getAudioLanguages ? s.player.getAudioLanguages() : [];
          if (!langs || !langs.length) {
            var vars = s.player.getVariantTracks ? s.player.getVariantTracks() : [];
            var seen = {};
            langs = [];
            for (var v = 0; v < vars.length; v++) {
              var lg = String(vars[v].language || 'und');
              if (!seen[lg]) { seen[lg] = true; langs.push(lg); }
            }
          }
          var out = [];
          for (var i = 0; i < langs.length; i++) {
            var code = String(langs[i] || 'und');
            var label = (w.CactusTracks && w.CactusTracks.languageLabel) ? w.CactusTracks.languageLabel(code, i) : (code.toUpperCase() || ('Audio ' + (i + 1)));
            out.push({ id: i, index: i, lang: code, language: code, label: label, name: label });
          }
          return out;
        } catch (_) {
          return [];
        }
      },
      select: function (idx) {
        if (!s || !s.player) return false;
        var list = adapter.tracks();
        var item = list[Number(idx) || 0];
        if (!item) return false;
        adapter.selected = item.index;
        try {
          if (typeof s.player.selectAudioLanguage === 'function') {
            s.player.selectAudioLanguage(item.lang);
            return true;
          }
        } catch (_) {}
        return false;
      }
    };
    return adapter;
  }

  function fallbackToAvPlay(s, reason) {
    try {
      if (!w.CactusAVPlay || typeof w.CactusAVPlay.available !== 'function' || !w.CactusAVPlay.available() || typeof w.CactusAVPlay.start !== 'function') return false;
      if (!s || !s.source || (!s.source.buildAvPlayReq && !s.source.avplayReq)) return false;
      var resumeAt = (s.video && isFinite(s.video.currentTime) && s.video.currentTime > 0) ? s.video.currentTime : (s.resumeSec || 0);
      var srcRef = s.source;
      var subRef = s.subtitles;
      var titleRef = s.info && s.info.title;
      var audioLangRef = s.info && s.info.audioLanguage;
      console.warn('[CactusShaka] Fallback a AVPlay hardware (' + reason + ') en ' + resumeAt.toFixed(1) + 's');
      if (typeof w.showPlayerToast === 'function') try { w.showPlayerToast('Cambiando a reproductor TV…', 2500); } catch (_) {}
      var getFreshSlb = function () {
        try {
          var c = w.XuperCactus && w.XuperCactus.client ? w.XuperCactus.client : null;
          if (c && c.stream && typeof c.stream.getSlbInfo === 'function') return c.stream.getSlbInfo({ forceRefresh: true });
        } catch (_) {}
        return Promise.resolve(null);
      };
      dispose();
      getFreshSlb().catch(function () { return null; }).then(function (freshSlb) {
        var avReq = typeof srcRef.buildAvPlayReq === 'function' ? srcRef.buildAvPlayReq(freshSlb) : srcRef.avplayReq;
        if (!avReq || !avReq.url) return;
        var avP = w.CactusAVPlay.start({
          url: avReq.url,
          headers: avReq.headers || {},
          backupUrls: avReq.backupUrls || [],
          buildAvPlayReq: srcRef.buildAvPlayReq || null,
          title: titleRef || '',
          startTime: resumeAt,
          resume: resumeAt,
          subtitles: subRef || [],
          audioLanguage: audioLangRef
        });
        if (avP && typeof avP.catch === 'function') avP.catch(function () {});
      });
      return true;
    } catch (e) {
      console.warn('[CactusShaka] fallbackToAvPlay err:', e);
      return false;
    }
  }

  function dispose() {
    startSeq++;
    var s = active;
    if (!s) return;
    active = null;
    s.ended = true;
    if (s.startTimer) { clearTimeout(s.startTimer); s.startTimer = null; }
    if (s.video) {
      if (s.onTimeUpdate) s.video.removeEventListener('timeupdate', s.onTimeUpdate);
      if (s.onEnded) s.video.removeEventListener('ended', s.onEnded);
      if (s.onPlaying) s.video.removeEventListener('playing', s.onPlaying);
      if (s.video._cactusAudio === s.audioAdapter) s.video._cactusAudio = null;
      if (s.video._captions) { try { s.video._captions.destroy(); } catch (_) {} s.video._captions = null; }
    }
    if (s.player) {
      try { s.player.destroy(); } catch (_) {}
      s.player = null;
    }
    if (s.panel) {
      s.panel.classList.remove('cactus-browser-vod', 'cactus-hevc-vod');
    }
    d.documentElement.classList.remove('modal-open');
    if (s.video) {
      try { s.video.pause(); s.video.removeAttribute('src'); s.video.load(); } catch (_) {}
    }
  }

  function start(source, info) {
    if (!ensureShakaReady()) {
      return Promise.reject(new Error('Shaka Player no soportado en este navegador'));
    }
    if (!source || !source.segments || !source.segments.length) {
      return Promise.reject(new Error('No hay segmentos para Shaka Player'));
    }

    var mySeq = ++startSeq;
    dispose();
    startSeq = mySeq;

    var panel = q('screen-player') || q('player');
    var video = q('player-video') || q('video');
    if (!panel || !video) return Promise.reject(new Error('No se encontró el elemento <video>'));

    if (w.CactusAVPlay && w.CactusAVPlay.stop) try { w.CactusAVPlay.stop(); } catch (_) {}
    if (w.CactusHEVC && w.CactusHEVC.stop) try { w.CactusHEVC.stop(); } catch (_) {}

    var mini = isMiniPanel(panel);
    if (!mini) {
      panel.classList.remove('is-mini');
      d.documentElement.classList.add('modal-open');
    } else {
      panel.classList.add('is-mini');
      d.documentElement.classList.remove('modal-open');
    }
    panel.classList.add('cactus-browser-vod', 'cactus-hevc-vod');
    var titleEl = q('vod-infobar-title') || q('player-title');
    if (titleEl) titleEl.textContent = (info && info.title) || 'Película';
    if (!q('cactus-hevc-vod-style')) {
      var style = d.createElement('style');
      style.id = 'cactus-hevc-vod-style';
      style.textContent =
        '#screen-player:not(.is-mini).cactus-hevc-vod #player-video,#player:not(.is-mini).cactus-hevc-vod #video{display:block!important;position:absolute;top:0;left:0;width:1920px;height:1080px;z-index:5;object-fit:contain;background:#000}' +
        '#screen-player.is-mini.cactus-hevc-vod #player-video{display:block!important;position:absolute;top:0;left:0;width:765px!important;height:430px!important;z-index:5;background:#000;object-fit:contain}' +
        '#screen-player.is-mini #cactus-hevc-hint{display:none!important}' +
        '#player.cactus-hevc-vod #player-ui{display:none!important}' +
        '#cactus-hevc-hint{display:none!important}';
      d.head.appendChild(style);
    }
    video.style.display = 'block';
    video.style.visibility = 'visible';
    video.muted = !!(info && info.mutedAfterStart);
    if (!video.muted) video.volume = 1;

    var resumeSec = Number(info && (info.startTime || info.resume) || 0);
    var s = {
      source: source,
      info: info || {},
      segments: source.segments,
      session: source.session,
      sessionOpts: source.sessionOpts,
      subtitles: source.subtitles || (info && info.subtitles) || [],
      masterM3u8: buildMasterM3u8(source.encodeFormat),
      m3u8Text: buildVirtualM3u8(source.segments),
      video: video,
      panel: panel,
      resumeSec: resumeSec,
      started: false,
      ended: false,
      player: null
    };
    active = s;

    return new Promise(function (resolve, reject) {
      var settled = false;
      function ok() {
        if (settled) return;
        settled = true;
        s.started = true;
        if (s.startTimer) { clearTimeout(s.startTimer); s.startTimer = null; }
        resolve(true);
      }
      function fail(err) {
        if (settled) return;
        settled = true;
        if (s.startTimer) { clearTimeout(s.startTimer); s.startTimer = null; }
        dispose();
        reject(err instanceof Error ? err : new Error(String(err || 'Error en Shaka Player')));
      }

      s.startTimer = setTimeout(function () {
        if (!settled && active === s && !s.ended) {
          fail(new Error('Shaka Player excedió el tiempo de arranque (18s)'));
        }
      }, 18000);

      var player = new w.shaka.Player();
      s.player = player;

      player.attach(video).then(function () {
        if (s.ended || active !== s || mySeq !== startSeq) return;
        var _ecfg = w.XuperEngineConfig || {};
        var _isT4 = !!(_ecfg && _ecfg.tizenVersion > 0 && _ecfg.tizenVersion <= 4.0);
        player.configure({
          preferredAudioLanguage: (info && info.audioLanguage) || 'es',
          streaming: {
            bufferingGoal: _isT4 ? 14 : 20,
            rebufferingGoal: 2,
            bufferBehind: _isT4 ? 10 : 12,
            ignoreTextStreamFailures: true,
            stallEnabled: true,
            stallThreshold: 1,
            stallSkip: 0.25,
            retryParameters: {
              maxAttempts: 4,
              baseDelay: 500,
              backoffFactor: 2,
              fuzzFactor: 0.3,
              timeout: _isT4 ? 16000 : 18000
            }
          }
        });

        player.addEventListener('error', function (ev) {
          if (s.ended || active !== s) return;
          var detail = ev && ev.detail;
          var code = detail ? detail.code : '?';
          console.warn('[CactusShaka] error code=' + code, detail);
          if (!settled) {
            fail(new Error('Shaka error ' + code));
          } else if (detail && detail.severity === w.shaka.util.Error.Severity.CRITICAL) {
            if (!fallbackToAvPlay(s, 'shaka_crit_' + code)) {
              if (typeof w.showPlayerToast === 'function') try { w.showPlayerToast('Error de reproducción (' + code + ')', 3000); } catch (_) {}
            }
          }
        });

        s.audioAdapter = buildAudioAdapter(s);
        video._cactusAudio = s.audioAdapter;

        if (w.CactusCaptions && s.subtitles && s.subtitles.length) {
          try {
            video._captions = w.CactusCaptions.create(video, panel, s.subtitles, info && info.subtitleLanguage);
          } catch (_) {}
        }

        s.onPlaying = function () {
          if (s.ended || active !== s) return;
          // Aplicar preferencia de idioma si hay múltiples pistas
          try {
            var tracks = s.audioAdapter.tracks();
            if (tracks.length > 1 && w.CactusTracks && w.CactusTracks.preferredIndex) {
              var prefIdx = w.CactusTracks.preferredIndex(tracks, info && info.audioLanguage);
              if (prefIdx >= 0 && prefIdx !== s.audioAdapter.selected) s.audioAdapter.select(prefIdx);
            }
          } catch (_) {}
          ok();
        };
        s.onTimeUpdate = function () {
          if (s.ended || active !== s) return;
          if (typeof w.__xuperUpdateProgress === 'function') {
            try { w.__xuperUpdateProgress(video.currentTime, video.duration); } catch (_) {}
          }
        };
        s.onEnded = function () {
          if (s.ended || active !== s) return;
          if (w.CactusPlaybackActions && typeof w.CactusPlaybackActions.completed === 'function') {
            try { w.CactusPlaybackActions.completed(); } catch (_) {}
          }
        };
        video.addEventListener('playing', s.onPlaying, { once: true });
        video.addEventListener('timeupdate', s.onTimeUpdate);
        video.addEventListener('ended', s.onEnded);

        var startTimeArg = (resumeSec > 2) ? resumeSec : null;
        return player.load('xupershaka://master.m3u8', startTimeArg, 'application/x-mpegurl');
      }).then(function () {
        if (s.ended || active !== s || mySeq !== startSeq) return;
        if (info && info.pausedAfterStart) {
          ok();
          return;
        }
        var pPlay = video.play();
        if (pPlay && typeof pPlay.catch === 'function') {
          pPlay.catch(function (pe) {
            if (s.ended || active !== s) return;
            var msg = String((pe && pe.message) || pe || '');
            if ((pe && pe.name === 'AbortError') || /interrupted/i.test(msg)) return;
            fail(pe);
          });
        }
      }).catch(function (err) {
        if (s.ended || active !== s) return;
        fail(err);
      });
    });
  }

  w.CactusShaka = {
    start: start,
    stop: dispose,
    isActive: function () { return !!active && !active.ended; },
    isSupported: ensureShakaReady,
    version: '1.0.0'
  };
})(window, document);
