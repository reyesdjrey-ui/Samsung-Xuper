/* Xuper Eclectic Tizen AVPlay Engine v2.0.19 */
(function (window, document) {
  'use strict';
  var av = null, obj = null, active = false, session = 0, preparingSession = 0, tick = null, hideTimer = null, toastTimer = null;
  var panel = null, ui = null, pop = null, toast = null, progress = null, playing = false, busy = false, isBuffering = false;
  var isLive = false, mode = '', currentError = null, selected = 0, menu = null, menuIndex = 0;
  var audioTracks = [], subtitleTracks = [], currentAudio = -1, currentSubtitle = -1, duration = 0;
  var externalCaptions=null,captionClock=null,captionTimer=null,imageCaptionWarned=false;
  var SAMPLE = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
  var btns = [], lastSeekAt = 0, queuedSeek = null, seekTarget = 0, seekTimer = null, seekTimeout = null, lastPosition = 0, seekingResetStamp = 0;
  var initialSeekMs = 0, seekAfterBuffer = null, seekTicket = 0, seekLockUntil = 0, seekLockTarget = 0, seekFromMs = 0;
  function el(id) {
    if (id === 'player') return document.getElementById('screen-player') || document.getElementById('player');
    if (id === 'video') return document.getElementById('player-video') || document.getElementById('video');
    return document.getElementById(id);
  }
  function available() { return !!(window.webapis && window.webapis.avplay && typeof window.webapis.avplay.open === 'function'); }
  function errorText(err) {
    if (!err) return 'Error desconocido';
    if (typeof err === 'string') return err;
    return (String(err.message || err.name || err.type || err)).slice(0, 180);
  }
  function safely(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }
  function state() { return av ? safely(function(){ return av.getState(); }, 'NONE') : 'NONE'; }
  function livePlaying() { return active && (state() === 'PLAYING' || state() === 'PAUSED'); }
  function fmt(ms) {
    var sec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    function f(n){ return (n < 10 ? '0' : '') + n; }
    return h ? h + ':' + f(m) + ':' + f(s) : m + ':' + f(s);
  }
  function isMiniPanel() {
    var det = document.getElementById('screen-detail');
    if (det && det.classList.contains('is-active')) return true;
    var p = panel || el('screen-player') || el('player');
    if (p && p.classList.contains('is-mini')) return true;
    return false;
  }
  function applyDisplayRect() {
    if (!av || !active || preparingSession !== 0) return;
    try {
      var p = panel || el('screen-player') || el('player');
      var vw = window.innerWidth || 1920;
      var vh = window.innerHeight || 1080;
      var s = Math.min(vw / 1920, vh / 1080);
      if (!isFinite(s) || s <= 0) s = 1;
      var ox = Math.max(0, Math.round((vw - 1920 * s) / 2));
      var oy = Math.max(0, Math.round((vh - 1080 * s) / 2));
      function evenPx(v) { return Math.max(0, Math.round(v / 2) * 2); }
      if (isX86Emulator()) {
        av.setDisplayRect(0, 0, vw, vh);
      } else if (p && p.classList.contains('is-live-preview')) {
        var box = p.getBoundingClientRect ? p.getBoundingClientRect() : null;
        if (!box || box.width < 100 || box.height < 60) {
          var lm = document.querySelector('.live-main');
          if (lm && lm.getBoundingClientRect) box = lm.getBoundingClientRect();
        }
        if (box && box.width >= 100 && box.height >= 60) {
          av.setDisplayRect(evenPx(box.left), evenPx(box.top), evenPx(box.width), evenPx(box.height));
        } else {
          av.setDisplayRect(evenPx(ox + 192 * s), evenPx(oy + 140 * s), evenPx(1280 * s), evenPx(720 * s));
        }
      } else if (isMiniPanel()) {
        av.setDisplayRect(evenPx(ox + 1072 * s), evenPx(oy + 50 * s), evenPx(768 * s), evenPx(432 * s));
      } else {
        av.setDisplayRect(ox, oy, Math.round(1920 * s), Math.round(1080 * s));
      }
    } catch (_) {}
  }
  function syncDisplayMode() {
    panel = panel || el('screen-player') || el('player');
    applyDisplayRect();
    if (!active) return;
    setTimeout(applyDisplayRect, 50);
    if (isMiniPanel()) {
      hideHUD();
      if (toast) toast.hidden = true;
      closeMenu();
    } else if (playing) {
      if (toast) toast.hidden = true;
    }
  }
  function stylesheet() {
    if (el('cactus-osd-style')) return;
    var s=document.createElement('style'); s.id='cactus-osd-style';
    s.textContent = '#screen-player.cactus-av-active #player-ui,#player.cactus-av-active #player-ui{display:none!important}' +
    '#screen-player.cactus-av-live #cactus-osd,#screen-player.cactus-av-live #cactus-toast,#player.cactus-av-live #cactus-osd,#player.cactus-av-live #cactus-toast{display:none!important}' +
    '#screen-player.cactus-av-active:not(.is-mini) #player-video{display:none!important}' +
    '#screen-player.is-mini #cactus-osd,#screen-player.is-mini #cactus-track-menu,#screen-player.is-mini #cactus-toast{display:none!important}' +
    '#screen-player.cactus-av-active #cactus-osd,#player.cactus-av-active #cactus-osd{box-sizing:border-box;position:absolute;left:0;right:0;bottom:0;z-index:15;color:#f5faff;font-family:Arial,Helvetica,sans-serif;background:linear-gradient(0deg,rgba(5,10,22,.98),rgba(5,12,27,.9) 70%,rgba(5,12,27,0));padding:90px 5% 3%;transition:opacity .2s ease}' +
    '#screen-player #cactus-osd[hidden],#screen-player #cactus-track-menu[hidden],#screen-player #cactus-toast[hidden],#player #cactus-osd[hidden],#player #cactus-track-menu[hidden],#player #cactus-toast[hidden]{display:none!important}' +
    '.cactus-osd-title{font-size:28px;font-weight:700;margin:0 0 15px;color:#f8fdff}' +
    '.cactus-osd-line{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;margin-bottom:17px}' +
    '#cactus-progress{-webkit-flex:1;flex:1;min-width:0;margin-right:16px;height:22px;cursor:pointer}' +
    '#cactus-progress:disabled{opacity:.28;cursor:default}' +
    '.cactus-osd-clock{font-size:21px;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.cactus-osd-actions{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;-webkit-align-items:center;align-items:center}' +
    '.cactus-osd-actions button,.cactus-track-row{background:rgba(22,38,58,.94);border:2px solid #466277;color:white;font-size:21px;font-weight:600;padding:12px 22px;margin:0 12px 10px 0;border-radius:12px;min-height:55px}' +
    '.cactus-osd-actions button:disabled{opacity:.3}' +
    '.cactus-osd-actions button:focus,.cactus-osd-actions button.cactus-selected,.cactus-track-row:focus,.cactus-track-row.cactus-selected{outline:3px solid #42f8dc;outline-offset:2px;background:#167d8a;color:white;box-shadow:0 0 18px rgba(36,233,215,.3)}' +
    '.cactus-osd-tip{font-size:16px;color:#c7d7e7;margin:15px 0 0}' +
    '#cactus-track-menu{position:absolute;left:18%;right:18%;top:12%;bottom:9%;z-index:30;box-sizing:border-box;background:rgba(8,17,31,.98);border:2px solid #3eeed4;border-radius:18px;padding:3% 4%;overflow-y:auto;color:white;font-family:Arial,sans-serif;box-shadow:0 0 100px #000}' +
    '#cactus-track-menu h2{font-size:32px;margin:0 0 20px}' +
    '#cactus-track-menu .cactus-track-row{display:block;width:100%;text-align:left;margin:12px 0}' +
    '#cactus-track-menu .cactus-track-help{color:#b9c8dc;font-size:18px;margin-top:20px}' +
    '#cactus-toast{position:absolute;left:50%;top:30%;-webkit-transform:translateX(-50%);transform:translateX(-50%);z-index:40;color:white;background:rgba(7,21,36,.95);border:2px solid #42e7d6;border-radius:12px;padding:15px 25px;font:600 26px Arial,sans-serif;text-align:center;max-width:80%}';
    document.head.appendChild(s);
  }
  function mk(tag, cls, txt) { var v = document.createElement(tag); if (cls) v.className=cls; if (txt !== undefined) v.textContent=txt; return v; }
  function button(text, handler){ var b=mk('button','cactus-action',text); b.type='button'; b.onclick=handler; return b; }
  function buildUI() {
    stylesheet();
    panel=el('screen-player')||el('player'); if (!panel) throw Error('No existe el panel de reproduccion');
    ui=el('cactus-osd');
    if (!ui) {
      ui=mk('div'); ui.id='cactus-osd';ui.hidden=true;ui.setAttribute('aria-label','Controles del reproductor');
      var title=mk('div','cactus-osd-title');title.id='cactus-osd-title';ui.appendChild(title);
      var line=mk('div','cactus-osd-line');
      progress=mk('input');progress.type='range';progress.min='0';progress.max='100';progress.step='1';progress.value='0';progress.id='cactus-progress';progress.setAttribute('aria-label','Posición de reproducción');
      progress.addEventListener('change',function(){ if(!isLive && duration>0) seekAbsolute(Number(progress.value)*1000); });
      var clock=mk('span','cactus-osd-clock');clock.id='cactus-clock';
      line.appendChild(progress);line.appendChild(clock);ui.appendChild(line);
      var actions=mk('div','cactus-osd-actions');
      btns=[
        button('❚❚ Pausar',toggle),
        button('◀ −10 s',function(){seekBy(-10000);}),
        button('+10 s ▶',function(){seekBy(10000);}),
        button('Audio',function(){openMenu('AUDIO');}),
        button('Subtítulos',function(){openMenu('TEXT');}),
        button('← Volver',exitPlayer),
        button('↺ Desde el inicio',function(){seekAbsolute(0);}),
        button('Siguiente episodio ▶',function(){var api=window.CactusPlaybackActions;if(!api||!api.next)return;
          btns[7].disabled=true;Promise.resolve(api.next()).then(updateActions,function(){showToast('No se pudo abrir el siguiente episodio');updateActions();});})
      ];
      btns.forEach(function(b,index){b.addEventListener('focus',function(){selected=index;highlight(false);});actions.appendChild(b); }); ui.appendChild(actions);
      ui.appendChild(mk('div','cactus-osd-tip','↑ Barra de progreso · ←/→ Elegir o mover · ↓ Botones · OK Confirmar · Atrás Ocultar / salir'));
      panel.appendChild(ui);
    } else { progress=el('cactus-progress'); btns=Array.prototype.slice.call(ui.querySelectorAll('.cactus-action')); }
    pop=el('cactus-track-menu');
    if (!pop){ pop=mk('section');pop.id='cactus-track-menu';pop.hidden=true;pop.setAttribute('aria-label','Seleccionar pista');panel.appendChild(pop); }
    toast=el('cactus-toast');
    if(!toast){toast=mk('div');toast.id='cactus-toast';toast.hidden=true;toast.setAttribute('role','status');panel.appendChild(toast);}
  }
  function showToast(msg, ms){
    if(!toast||isMiniPanel()||isLive)return;
    toast.textContent=msg;toast.hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(function(){if(toast)toast.hidden=true;},ms||2100);
  }
  function updateActions(){
    if(!btns.length)return;
    btns[0].textContent=playing?'❚❚ Pausar':'▶ Continuar';
    btns[1].disabled=btns[2].disabled=isLive||duration<=1000;
    if(progress)progress.disabled=isLive||duration<=1000;
    if(btns[6])btns[6].hidden=isLive||duration<=1000;
    var next=window.CactusPlaybackActions&&window.CactusPlaybackActions.getNext();
    if(btns[7]){btns[7].hidden=!next;btns[7].disabled=!next;if(next)btns[7].textContent='Siguiente: Ep '+next.number+' ▶';}
  }
  function dispatchTimeUpdate(target){
    if(!target||!target.dispatchEvent)return;
    try{
      var ev=document.createEvent('Event');
      ev.initEvent('timeupdate',false,false);
      target.dispatchEvent(ev);
    }catch(e){
      try{target.dispatchEvent(new Event('timeupdate'));}catch(e2){}
    }
  }
  function updateProgress(position){
    if(!active||!ui)return;
    duration = isLive ? 0 : Number(safely(function(){return av.getDuration();},duration))||0;
    var now=typeof position==='number' ? position : (queuedSeek!==null ? queuedSeek : (busy ? seekTarget : (Number(safely(function(){return av.getCurrentTime();},0))||0)));
    lastPosition=now;if(!isLive&&window.CactusProgress)window.CactusProgress.nativeTick(now/1000,duration/1000);
    if(captionClock){captionClock.currentTime=now/1000;dispatchTimeUpdate(captionClock);}
    if(progress){progress.max=String(Math.max(1,Math.floor(duration/1000)));progress.value=String(Math.max(0,Math.min(Math.floor(now/1000),Math.floor(duration/1000))));}
    var clock=el('cactus-clock');if(clock)clock.textContent=isLive?'● EN VIVO':fmt(now)+' / '+(duration>0?fmt(duration):'--:--');
    updateActions();
    if(window.__xuperUpdateProgress){
      try{window.__xuperUpdateProgress(now/1000, duration/1000);}catch(e){}
    }
  }
  function highlight(focus){
    btns.forEach(function(b,i){ b.classList.toggle('cactus-selected',i===selected);});
    if(focus&&btns[selected]&&!btns[selected].disabled){try{btns[selected].focus();}catch(e){}}
  }
  function showHUD(focus){
    // Xuper Eclectic ya usa su propia barra VOD (#player-vod-infobar); ocultar siempre el HUD antiguo
    if(el('player-vod-infobar')){if(ui)ui.hidden=true;return;}
    if(!active||isMiniPanel()||isLive)return;
    ui.hidden=false;panel.classList.remove('idle');
    if(focus){if(btns[selected]&&btns[selected].disabled)selected=0;highlight(true);}else highlight(false);
    scheduleHide();
  }
  function hideHUD(){if(!ui)return;ui.hidden=true;clearTimeout(hideTimer);}
  function scheduleHide(){
    clearTimeout(hideTimer);
    if(playing&&!menu)hideTimer=setTimeout(function(){if(active&&!menu)hideHUD();},6500);
  }
  function changeSelection(delta){
    if(!active)return;
    if(ui.hidden){showHUD(true);return;}
    for(var n=0;n<btns.length;n++){
      selected=(selected+delta+btns.length)%btns.length;
      if(!btns[selected].disabled&&!btns[selected].hidden)break;
    }
    highlight(true);scheduleHide();
  }
  var errorWhilePaused=false, vodBufTimer=null, currentVodOpts=null;
  function clearVodBufTimer(){if(vodBufTimer){clearTimeout(vodBufTimer);vodBufTimer=null;}}
  function toggle(){
    if(errorWhilePaused&&!isLive&&currentVodOpts){
      errorWhilePaused=false;
      var rpSec=Math.max(0,Math.floor((lastPosition||0)/1000));
      var rOpts=Object.assign({},currentVodOpts,{startTime:rpSec,resume:rpSec});
      var stFn=(window.CactusAVPlay&&typeof window.CactusAVPlay.start==='function')?window.CactusAVPlay.start:start;
      stFn(rOpts).catch(function(){});
      return;
    }
    if(!livePlaying()) {showToast('El video aun no esta preparado');return;}
    try {
      if(state()==='PLAYING'){av.pause();playing=false;if(!el('player-vod-infobar'))showToast('Pausado');}
      else {av.play();playing=true;if(window.__onStreamPlaying)window.__onStreamPlaying();if(!isLive&&window.CactusProgress)window.CactusProgress.ready(true);if(!el('player-vod-infobar'))showToast('Reproduciendo');}
      updateActions();showHUD(false);
    }catch(e){showToast('No se pudo pausar: '+errorText(e),4000);}
  }
  function seekBy(delta){
    if(isLive||duration<=1000){showToast('Este canal no permite adelantar ni retroceder',3000);return;}
    var now=queuedSeek!==null?queuedSeek:(busy?seekTarget:Number(safely(function(){return av.getCurrentTime();},0))||0);
    seekAbsolute(now+delta);
  }
  function safeSeekMs(ms){
    var marginMs=duration>15000?8000:1000;
    var maxMs=duration>1000?Math.max(100,Math.floor(duration-marginMs)):Infinity;
    return Math.round(Math.min(Math.max(100,Math.floor(Number(ms)||0)),maxMs));
  }
  function seekAbsolute(value){
    if(!active||isLive)return;
    var target=safeSeekMs(value);
    clearCaption();
    lastPosition=target;
    seekingResetStamp++;
    if(captionClock){captionClock.currentTime=target/1000;dispatchTimeUpdate(captionClock);}
    var st=state();
    if(st==='NONE'||st==='IDLE'||st==='READY'){
      initialSeekMs=target;
      return;
    }
    if(busy){
      queuedSeek=target;
      return;
    }
    var curNow=Number(safely(function(){return av.getCurrentTime();},lastPosition))||0;
    lastSeekAt=Date.now();
    busy=true;seekTarget=target;seekAfterBuffer=null;
    seekFromMs=curNow;seekLockTarget=target;seekLockUntil=Date.now()+2500;
    var my=session, myTicket=++seekTicket, finished=false;
    function stillMine(){return my===session&&myTicket===seekTicket;}
    function finish(error){
      if(!stillMine()||finished)return;
      finished=true;clearTimeout(seekTimeout);busy=false;seekAfterBuffer=null;
      clearCaption();
      var next=queuedSeek;queuedSeek=null;
      if(error){
        seekLockUntil=0;
        try{window.__xeSeekLock=null;}catch(_){}
        var realNow=Number(safely(function(){return av.getCurrentTime();},0))||0;
        if(realNow>0){lastPosition=realNow;updateProgress(realNow);}
        var errStr=errorText(error);
        if(next===null&&!/INVALID_STATE/i.test(errStr))showToast('No se pudo mover el video a ese punto',3500);
      }else{
        seekLockTarget=target;seekLockUntil=Date.now()+1800;
        var landedMs=Number(safely(function(){return av.getCurrentTime();},target))||target;
        if(Math.abs(landedMs-seekFromMs)>2500||Math.abs(target-seekFromMs)<=2500){
          seekLockUntil=0;
          try{window.__xeSeekLock=null;}catch(_){}
          lastPosition=landedMs;
          updateProgress(landedMs);
        }else{
          lastPosition=target;
          updateProgress(target);
        }
        if(!el('player-vod-infobar'))showToast('Posición: '+fmt(landedMs));
      }
      if(next!==null&&next!==target)seekAbsolute(next);
    }
    var isLongJump=Math.abs(curNow-target)>=600000;
    if(isLongJump){try{if(typeof av.setTimeoutForBuffering==='function')av.setTimeoutForBuffering(30);}catch(_){}}
    seekTimeout=setTimeout(function(){
      if(stillMine()&&busy){seekTicket++;finish('seek_timeout');}
    },isLongJump?25000:15000);
    function onFail(retriesLeft,err){
      if(!stillMine()||finished)return;
      var msg=errorText(err);
      if(isBuffering&&seekAfterBuffer===null){
        seekAfterBuffer=target;
        return;
      }
      if(retriesLeft>0){
        setTimeout(function(){
          if(stillMine()&&!finished){
            if(active)attempt(retriesLeft-1);
            else finish(err);
          }
        },(4-retriesLeft)*220);
        return;
      }
      var curMs=Number(safely(function(){return av.getCurrentTime();},lastPosition))||0;
      var delta=target-curMs;
      if(delta>500&&typeof av.jumpForward==='function'){
        try{av.jumpForward(delta,function(){if(stillMine())finish();},function(e2){finish(e2);});return;}catch(_){}
      }else if(delta<-500&&typeof av.jumpBackward==='function'){
        try{av.jumpBackward(Math.abs(delta),function(){if(stillMine())finish();},function(e2){finish(e2);});return;}catch(_){}
      }
      finish(err);
    }
    function attempt(retriesLeft){
      try{
        if(!isLive&&typeof av.setBufferingParam==='function'){
          try{av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME','PLAYER_BUFFER_SIZE_IN_SECOND',1);}catch(_){}
        }
        av.seekTo(target,function(){if(stillMine())finish();},function(err){onFail(retriesLeft,err);});
      }catch(e){onFail(retriesLeft,e);}
    }
    attempt(3);
    showHUD(false);
  }
  function parseExtra(value){
    if(!value)return{};
    if(typeof value==='object')return value;
    try{return JSON.parse(String(value));}catch(e){return{};}
  }
  function humanLanguage(lang){
    if(window.CactusTracks && typeof window.CactusTracks.label==='function')return window.CactusTracks.label(lang);
    var code=String(lang||'').toLowerCase().replace(/_/g,'-').trim();
    if(/^(pt-br|por-br|brasil|brazil)/.test(code))return 'Portugués (Brasil)';
    if(/^(pt-pt|por-pt|portugal)/.test(code))return 'Portugués (Portugal)';
    if(/^(pt|por|portuguese|portugu[eé]s)/.test(code))return 'Portugués';
    if(/^(es-es|castellano|esp|spain|españa)/.test(code))return 'Español España';
    if(/^(es-(419|mx|ar|co|pe|cl|lat)|esl|lat|latino)/.test(code))return 'Español Latino';
    if(/^(es|spa|spanish|español)$/.test(code))return 'Español';
    var names={es:'Español',spa:'Español',esp:'Español España','es-es':'Español España',esl:'Español Latino','es-lat':'Español Latino',en:'Inglés',eng:'Inglés',fr:'Francés',fre:'Francés',fra:'Francés',ja:'Japonés',jpn:'Japonés',de:'Alemán',ger:'Alemán',deu:'Alemán',ita:'Italiano',it:'Italiano',ko:'Coreano',kor:'Coreano',und:'Idioma no identificado'};
    return names[code]||names[code.split('-')[0]]||String(lang||'Idioma no identificado');
  }
  function tracks(){
    audioTracks=[];subtitleTracks=[];
    if(!livePlaying())return;
    var arr=safely(function(){return av.getTotalTrackInfo();},[]);if(!Array.isArray(arr))arr=[];
    arr.forEach(function(t){
      if(!t||typeof t!=='object')return;
      var type=String(t.type||'').toUpperCase();
      if(type!=='AUDIO'&&type!=='TEXT')return;
      var extra=parseExtra(t.extra_info);
      var lang=extra.language||extra.track_lang||extra.lang||'';
      var item={index:Number(t.index),name:window.CactusTracks?window.CactusTracks.label(lang):humanLanguage(lang),details:extra};
      if(!Number.isFinite(item.index))return;
      (type==='AUDIO'?audioTracks:subtitleTracks).push(item);
    });
    var chosen=safely(function(){return av.getCurrentStreamInfo();},[]);
    if(Array.isArray(chosen))chosen.forEach(function(t){if(!t)return;if(t.type==='AUDIO')currentAudio=Number(t.index);if(t.type==='TEXT'&&typeof currentSubtitle!=='string')currentSubtitle=Number(t.index);});
  }
  function summarizeTracks(){
    try{
      var arr=safely(function(){return av.getTotalTrackInfo();},[]);
      if(!Array.isArray(arr)||!arr.length)return 'no_tracks';
      var vPart='',aPart='';
      for(var i=0;i<arr.length;i++){
        var t=arr[i];if(!t)continue;
        var tp=String(t.type||'').toUpperCase();
        var ex=parseExtra(t.extra_info);
        if(tp==='VIDEO'&&!vPart){
          var vc=ex.fourCC||ex.codec||ex.video_codec||ex.Video_Codec||'V';
          var w=ex.Width||ex.width||'',h=ex.Height||ex.height||'';
          vPart='V:'+vc+(w&&h?('('+w+'x'+h+')'):'');
        }else if(tp==='AUDIO'&&!aPart){
          var ac=ex.fourCC||ex.codec||ex.audio_codec||ex.Audio_Codec||'A';
          aPart='A:'+ac;
        }
      }
      return (vPart||'NO_V')+'/'+(aPart||'NO_A');
    }catch(_){return 'tr_err';}
  }
  function clearCaption(){
    clearTimeout(captionTimer);
    var layers=[el('subtitle-layer'),el('player-subtitles')];
    for(var li=0;li<layers.length;li++){
      var lyr=layers[li];
      if(lyr){lyr.innerHTML='';lyr.hidden=true;lyr.style.display='none';}
    }
  }
  function renderSubtitle(ms,text,type){
    if(isLive||window.__subtitlesEnabled===false||busy||queuedSeek!==null){
      clearCaption();
      return;
    }
    if(String(type)==='1'){clearCaption();if(!imageCaptionWarned){imageCaptionWarned=true;showToast('Esta pista usa subtítulos gráficos no compatibles con este modo.',4500);}return;}
    clearTimeout(captionTimer);
    var content=String(text||'').replace(/<br\s*\/?\s*>/gi,'\n');
    if(window.CollateralSubtitles){var parsed=window.CollateralSubtitles.parse('1\n00:00:00,000 --> 00:00:10,000\n'+content);content=parsed.length?parsed[0].text:'';}else content=content.replace(/<[^>]*>/g,'');
    var layers=[el('subtitle-layer'),el('player-subtitles')];
    for(var li=0;li<layers.length;li++){
      var lyr=layers[li];
      if(lyr){
        lyr.innerHTML=content?'<span class="player-subtitles-text">'+content+'</span>':'';
        lyr.hidden=!content;
        lyr.style.display=content?'block':'none';
      }
    }
    captionTimer=setTimeout(clearCaption,Math.max(50,Number(ms)||3000));
  }
  function closeMenu(){
    menu=null;menuIndex=0;if(pop)pop.hidden=true;
    showHUD(true);
  }
  function openMenu(type){
    if(!active)return;
    tracks();menu=type;menuIndex=0;
    while(pop.firstChild)pop.removeChild(pop.firstChild);pop.hidden=false;
    pop.appendChild(mk('h2','',type==='AUDIO'?'Seleccionar audio':'Seleccionar subtítulos'));
    var options=[];
    if(type==='TEXT')options.push({index:-1,name:'Desactivados'});
    var list=type==='AUDIO'?audioTracks:subtitleTracks;
    list.forEach(function(t,i){options.push({index:t.index,name:t.name+' · Pista '+(i+1)});});
    if(type==='TEXT'&&externalCaptions)externalCaptions.tracks.forEach(function(track,index){options.push({index:'external:'+index,name:track.label||track.lang});});
    if(!options.length) options.push({index:null,name:'No hay pistas adicionales en este contenido'});
    options.forEach(function(o,i){
      var selectedTrack=type==='AUDIO'?currentAudio:currentSubtitle;
      var b=mk('button','cactus-track-row',(o.index===selectedTrack?'✓ ':'')+o.name);
      b.type='button';b.disabled=o.index===null;
      b.onclick=function(){menuIndex=i;chooseTrack();};
      pop.appendChild(b);
    });
    pop.appendChild(mk('div','cactus-track-help','↑ ↓ selecciona · OK confirma · Atrás regresa al reproductor'));
    pop._options=options;
    var match=options.findIndex(function(o){return o.index===(type==='AUDIO'?currentAudio:currentSubtitle);});
    menuIndex=match>=0?match:0;
    highlightMenu();clearTimeout(hideTimer);
  }
  function highlightMenu(){
    if(!pop)return;
    var buttons=pop.querySelectorAll('.cactus-track-row');
    Array.prototype.forEach.call(buttons,function(b,i){b.classList.toggle('cactus-selected',i===menuIndex);});
    if(buttons[menuIndex]){try{buttons[menuIndex].focus();}catch(e){}}
  }
  function moveMenu(delta){
    var buttons=pop.querySelectorAll('.cactus-track-row');
    if(!buttons.length)return;
    menuIndex=(menuIndex+delta+buttons.length)%buttons.length;
    highlightMenu();
  }
  function chooseTrack(){
    var item=pop._options&&pop._options[menuIndex]; if(!item||item.index===null)return;
    try{
      if(menu==='AUDIO'){
        if(state()!=='PLAYING'){showToast('Continúa la reproducción antes de cambiar de audio',4200);return;}
        av.setSelectTrack('AUDIO',item.index); currentAudio=item.index;
      }else{
        imageCaptionWarned=false;clearCaption();if(externalCaptions)externalCaptions.select(-1);
        if(typeof item.index==='string'&&item.index.indexOf('external:')===0){av.setSilentSubtitle(true);currentSubtitle=item.index;externalCaptions.select(Number(item.index.slice(9)));}
        else if(item.index===-1){av.setSilentSubtitle(true);currentSubtitle=-1;}
        else{av.setSilentSubtitle(true);av.setSelectTrack('TEXT',item.index);currentSubtitle=item.index;}
      }
      closeMenu();showToast('Pista seleccionada: '+item.name,2400);
    }catch(e){showToast('No disponible en este video: '+errorText(e),4200);}
  }
  function exitPlayer(){
    if(typeof window.__xuperExitPlayer==='function'){window.__xuperExitPlayer();return;}
    var close=el('player-close'); if(close&&typeof close.onclick==='function')close.click();else stop();
  }
  function keydown(e){
    if(!active||e.metaKey||e.ctrlKey||e.altKey||isMiniPanel())return;
    if(isLive && !menu)return;
    if(!menu && el('player-vod-infobar'))return;
    var code=e.keyCode||e.which||0;var key=e.key||'';
    var back=code===10009||code===461||code===27||code===8||key==='Escape'||key==='Backspace';
    var enter=code===13||key==='Enter';
    var up=code===38||key==='ArrowUp';var down=code===40||key==='ArrowDown';
    var left=code===37||key==='ArrowLeft';var right=code===39||key==='ArrowRight';
    if(isLive&&(code===10252||code===415||code===19)&&window.XuperSeamlessTest&&window.XuperSeamlessTest.isEnabled())return;
    var handled=back||enter||up||down||left||right||[10252,415,19,412,417,413].indexOf(code)>=0;
    if(!handled)return;
    // Conserva la navegacion completa en vivo (canales, lista interna con izq, salir con der/atras, etc.)
    if(isLive && !menu && (up||down||left||right||enter||back))return;
    e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
    if(back){
      if(e.repeat)return;
      if(menu){closeMenu();return;}
      if(!ui.hidden){hideHUD();return;}
      exitPlayer();return;
    }
    if(code===10252){toggle();return;}
    if(code===415){if(!playing)toggle();return;}
    if(code===19){if(playing)toggle();return;}
    if(code===412){seekBy(-10000);return;}
    if(code===417){seekBy(10000);return;}
    if(code===413){exitPlayer();return;}
    if(menu){
      if(up||left)moveMenu(-1);
      else if(down||right)moveMenu(1);
      else if(enter)chooseTrack();
      return;
    }
    if(progress&&!progress.disabled){
      if(document.activeElement===progress){
        if(left||right){seekBy((right?1:-1)*Math.max(10000,duration/100));return;}
        if(down||enter){highlight(true);scheduleHide();return;}
      }
      if(up){showHUD(false);progress.focus();scheduleHide();return;}
    }
    if(enter){
      if(ui.hidden){selected=0;showHUD(true);}
      else if(btns[selected]&&!btns[selected].disabled)btns[selected].click();
      return;
    }
    if(left||right){changeSelection(left?-1:1);return;}
    if(up||down){changeSelection(up?-1:1);}
  }
  function registerMediaKeys(){
    try{
      if(window.tizen&&window.tizen.tvinputdevice){
        var dev=window.tizen.tvinputdevice;
        ['MediaPlayPause','MediaPlay','MediaPause','MediaRewind','MediaFastForward','MediaStop'].forEach(function(k){try{dev.registerKey(k);}catch(e){}});
      }
    }catch(e){}
  }
  function keepScreenOn() {
    try {
      if (window.webapis && window.webapis.appcommon && typeof window.webapis.appcommon.setScreenSaver === 'function') {
        window.webapis.appcommon.setScreenSaver(window.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF, function(){}, function(){});
      }
    } catch(_) {}
    try {
      if (window.tizen && window.tizen.power && typeof window.tizen.power.request === 'function') {
        window.tizen.power.request('SCREEN', 'SCREEN_NORMAL');
      }
    } catch(_) {}
  }
  function restoreScreenSaver() {
    try {
      if (window.webapis && window.webapis.appcommon && typeof window.webapis.appcommon.setScreenSaver === 'function') {
        window.webapis.appcommon.setScreenSaver(window.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_ON, function(){}, function(){});
      }
    } catch(_) {}
    try {
      if (window.tizen && window.tizen.power && typeof window.tizen.power.release === 'function') {
        window.tizen.power.release('SCREEN');
      }
    } catch(_) {}
  }
  function isX86Emulator(){
    try{
      var plat=String((typeof navigator!=='undefined'&&navigator.platform)||'');
      var ua=String((typeof navigator!=='undefined'&&navigator.userAgent)||'');
      if(/x86|i\d86|amd64|wow64|emul/i.test(plat+' '+ua))return true;
      var pi=window.webapis&&window.webapis.productinfo;
      var rm=pi&&typeof pi.getRealModel==='function'?String(pi.getRealModel()||''):'';
      var mc=pi&&typeof pi.getModelCode==='function'?String(pi.getModelCode()||''):'';
      if(/emulator|sdk|qemu/i.test(rm+' '+mc))return true;
      if(!plat&&!rm&&!mc&&/Tizen/i.test(ua))return true;
    }catch(_){}
    return false;
  }
  function resolveRelUrl(base,rel){
    try{return new URL(rel,base).href;}catch(_){}
    if(/^https?:\/\//i.test(rel))return rel;
    var m=/^(https?:\/\/[^\/]+)(\/.*)?$/i.exec(base);
    if(!m)return rel;
    if(rel.charAt(0)==='/')return m[1]+rel;
    var p=m[2]||'/';var idx=p.lastIndexOf('/');
    return m[1]+(idx>=0?p.slice(0,idx+1):'/')+rel;
  }
  function firstM3u8Uri(text,baseUrl){
    var lines=String(text||'').split(/\r?\n/);
    for(var i=0;i<lines.length;i++){
      var l=lines[i].trim();
      if(!l||l.charAt(0)==='#')continue;
      return resolveRelUrl(baseUrl,l);
    }
    return '';
  }
  function scanTsMpeg2Only(buf){
    if(!buf||buf.length<376)return false;
    var start=-1;
    for(var i=0;i<Math.min(buf.length-376,2048);i++){
      if(buf[i]===0x47&&buf[i+188]===0x47&&buf[i+376]===0x47){start=i;break;}
    }
    if(start<0)return false;
    var pmtPid=-1;
    for(var o=start;o+188<=buf.length;o+=188){
      if(buf[o]!==0x47)continue;
      var pid=((buf[o+1]&0x1f)<<8)|buf[o+2];
      var pusi=(buf[o+1]&0x40)!==0;
      var afc=(buf[o+3]>>4)&3;
      if(!pusi||(afc!==1&&afc!==3))continue;
      var pos=o+4;
      if(afc===3){var al=buf[pos];pos+=1+al;}
      if(pos>=o+188)continue;
      var ptr=buf[pos];pos+=1+ptr;
      if(pos+8>=o+188)continue;
      if(pid===0&&pmtPid<0&&buf[pos]===0x00){
        var patLen=(((buf[pos+1]&0x0f)<<8)|buf[pos+2])+3;
        var patEnd=Math.min(o+188,pos+patLen-4);
        for(var p=pos+8;p+4<=patEnd;p+=4){
          var prog=(buf[p]<<8)|buf[p+1];
          if(prog!==0){pmtPid=((buf[p+2]&0x1f)<<8)|buf[p+3];break;}
        }
      }else if(pmtPid>=0&&pid===pmtPid&&buf[pos]===0x02){
        var pmtLen=(((buf[pos+1]&0x0f)<<8)|buf[pos+2])+3;
        var pil=((buf[pos+10]&0x0f)<<8)|buf[pos+11];
        var esPos=pos+12+pil;
        var esEnd=Math.min(o+188,pos+pmtLen-4);
        var hasMpeg2=false,hasAvcOrHevc=false;
        while(esPos+5<=esEnd){
          var st=buf[esPos];
          if(st===0x01||st===0x02)hasMpeg2=true;
          if(st===0x1b||st===0x24)hasAvcOrHevc=true;
          var esInfo=((buf[esPos+3]&0x0f)<<8)|buf[esPos+4];
          esPos+=5+esInfo;
        }
        return hasMpeg2&&!hasAvcOrHevc;
      }
    }
    return false;
  }
  function fetchSliceBytes(url,maxBytes,headersObj,timeoutMs){
    return new Promise(function(resolve){
      if(typeof fetch!=='function'){resolve(null);return;}
      var ctrl=typeof AbortController==='function'?new AbortController():null;
      var done=false;
      var timer=setTimeout(function(){if(!done){done=true;try{if(ctrl)ctrl.abort();}catch(_){}resolve(null);}},timeoutMs||2200);
      var hdrs={};
      var hasCustomHdr=false;
      if(headersObj&&typeof headersObj==='object'){
        for(var k in headersObj){
          if(Object.prototype.hasOwnProperty.call(headersObj,k)&&headersObj[k]&&!/^(host|range|connection|content-length|user-agent|referer|origin)$/i.test(k)){hdrs[k]=headersObj[k];hasCustomHdr=true;}
        }
      }
      var fetchOpts={method:'GET',signal:ctrl?ctrl.signal:undefined};
      if(hasCustomHdr)fetchOpts.headers=hdrs;
      fetch(url,fetchOpts).then(function(res){
        if(!res||!res.ok){clearTimeout(timer);if(!done){done=true;resolve(null);}return;}
        if(!res.body||typeof res.body.getReader!=='function'){
          return res.arrayBuffer().then(function(ab){
            clearTimeout(timer);
            if(!done){done=true;resolve(new Uint8Array(ab.slice(0,maxBytes||65536)));}
          });
        }
        var reader=res.body.getReader(),chunks=[],total=0,limit=maxBytes||65536;
        function finish(){
          clearTimeout(timer);
          if(done)return;done=true;
          try{reader.cancel().catch(function(){});}catch(_){}
          try{if(ctrl)ctrl.abort();}catch(_){}
          var out=new Uint8Array(Math.min(total,limit)),off=0;
          for(var i=0;i<chunks.length&&off<out.length;i++){
            var take=Math.min(chunks[i].length,out.length-off);
            out.set(chunks[i].subarray(0,take),off);off+=take;
          }
          resolve(out);
        }
        function pump(){
          reader.read().then(function(r){
            if(done)return;
            if(r.done){finish();return;}
            if(r.value&&r.value.length){chunks.push(r.value);total+=r.value.length;}
            if(total>=limit){finish();return;}
            pump();
          }).catch(function(){clearTimeout(timer);if(!done){done=true;resolve(null);}});
        }
        pump();
      }).catch(function(){clearTimeout(timer);if(!done){done=true;resolve(null);}});
    });
  }
  function checkMpeg2UnsupportedOnEmu(url,headersObj){
    var isT3=(typeof navigator!=='undefined'&&/Tizen\s*3\.|AppleWebKit\/538/i.test(navigator.userAgent||''));
    var checkEmu=isX86Emulator();
    if((!checkEmu&&!isT3)||!/^https?:\/\//i.test(String(url||'')))return Promise.resolve({mpeg2:false,preferHls:false});
    return fetchSliceBytes(url,65536,headersObj,2000).then(function(bytes){
      if(!bytes||bytes.length<16)return {mpeg2:false,preferHls:false};
      if(bytes[0]===0x47&&bytes.length>=376)return {mpeg2:checkEmu?scanTsMpeg2Only(bytes):false,preferHls:false};
      var txt='';
      try{txt=typeof TextDecoder==='function'?new TextDecoder('utf-8').decode(bytes):String.fromCharCode.apply(null,bytes.subarray(0,4096));}catch(_){return {mpeg2:false,preferHls:false};}
      if(txt.indexOf('#EXTM3U')===-1)return {mpeg2:false,preferHls:false};
      if(isT3&&isLive&&/#EXT-X-MEDIA:[^\r\n]*TYPE=AUDIO/i.test(txt)&&!/ac-?3|ec-?3/i.test(txt)&&window.Hls&&window.Hls.isSupported()){
        return {mpeg2:false,preferHls:true};
      }
      if(!checkEmu)return {mpeg2:false,preferHls:false};
      var nextUri=firstM3u8Uri(txt,url);
      if(!nextUri)return {mpeg2:false,preferHls:false};
      if(txt.indexOf('#EXT-X-STREAM-INF')!==-1){
        return fetchSliceBytes(nextUri,65536,headersObj,1800).then(function(subBytes){
          if(!subBytes||subBytes.length<16)return {mpeg2:false,preferHls:false};
          var subTxt='';
          try{subTxt=typeof TextDecoder==='function'?new TextDecoder('utf-8').decode(subBytes):String.fromCharCode.apply(null,subBytes.subarray(0,4096));}catch(_){return {mpeg2:false,preferHls:false};}
          var segUrl=firstM3u8Uri(subTxt,nextUri);
          if(!segUrl||/\.(m4s|mp4|m4v|aac|mp3)(\?|$)/i.test(segUrl))return {mpeg2:false,preferHls:false};
          return fetchSliceBytes(segUrl,65536,headersObj,2000).then(function(b){return {mpeg2:scanTsMpeg2Only(b),preferHls:false};});
        });
      }
      if(/\.(m4s|mp4|m4v|aac|mp3)(\?|$)/i.test(nextUri))return {mpeg2:false,preferHls:false};
      return fetchSliceBytes(nextUri,65536,headersObj,2000).then(function(b){return {mpeg2:scanTsMpeg2Only(b),preferHls:false};});
    }).catch(function(){return {mpeg2:false,preferHls:false};});
  }
  var lastCloseAt=0;
  function stop(keepLiveTicket){
    if(!keepLiveTicket)window.__xuperLiveResolveTicket=(window.__xuperLiveResolveTicket||0)+1;
    var wasLive=isLive;
    restoreScreenSaver();
    if(active&&window.CactusProgress)window.CactusProgress.suspend();
    if(externalCaptions){externalCaptions.destroy();externalCaptions=null;}captionClock=null;clearCaption();
    clearVodBufTimer();errorWhilePaused=false;
    clearTimeout(seekTimer);clearTimeout(seekTimeout);queuedSeek=null;lastSeekAt=0;lastPosition=0;
    session++; currentError=null;clearInterval(tick);tick=null;clearTimeout(hideTimer);clearTimeout(toastTimer);
    var closedActive=false;
    if(av){
      if(wasLive&&preparingSession!==0){
        console.warn('[Cactus AVPlay] Deferring stop/close while prepareAsync is in flight');
      }else{
        if(preparingSession!==0)preparingSession=0;
        try{var s=state();if(s==='PLAYING'||s==='PAUSED'||s==='READY'){av.stop();closedActive=true;}}catch(e){}
        try{if(state()!=='NONE'){av.close();closedActive=true;}}catch(e){}
        if(closedActive)lastCloseAt=Date.now();
      }
    }
    active=false;playing=false;busy=false;isBuffering=false;initialSeekMs=0;seekAfterBuffer=null;seekTicket++;seekLockUntil=0;seekLockTarget=0;seekTarget=0;seekFromMs=0;lastPosition=0;isLive=false;mode='';duration=0;menu=null;
    if(obj){
      obj.style.left='-9999px';
      obj.style.top='-9999px';
      obj.style.width='1px';
      obj.style.height='1px';
    }
    if(ui)ui.hidden=true;if(pop)pop.hidden=true;if(toast)toast.hidden=true;
    panel=el('screen-player')||el('player');if(panel){panel.classList.remove('cactus-av-active');panel.classList.remove('cactus-av-live');panel.classList.remove('idle');}
    try{document.documentElement.classList.remove('cactus-av-active');document.documentElement.classList.remove('modal-open');document.body.classList.remove('cactus-av-active');}catch(_){}
    var original=el('player-video')||el('video');if(original)original.style.display='';
    var spinner=el('vspin');if(spinner)spinner.hidden=true;
    return closedActive;
  }
  function start(opts){
    opts=opts||{};var prevClosed=stop(true);
    if(opts.kind!=='live')window.__xuperLiveResolveTicket=(window.__xuperLiveResolveTicket||0)+1;
    if(!available())return Promise.reject(Error('Samsung AVPlay no esta disponible'));
    if(!opts.url||!/^https?:\/\//i.test(opts.url)){
      if(opts.engine==='cactus-live-15'&&window.CactusLiveTV&&window.CactusLiveTV.start&&opts.item){
        return window.CactusLiveTV.start(opts.item,opts);
      }
      return Promise.reject(Error('El catalogo no entrego una URL valida de video'));
    }
    var my=++session; av=window.webapis.avplay;active=true;
    isLive=opts.kind==='live'||opts.engine==='cactus-live-15'||!!opts.item;
    mode=isLive?'live':(opts.kind||'vod');
    currentVodOpts=isLive?null:opts;
    errorWhilePaused=false;
    var onError=typeof opts.onError==='function'?opts.onError:null;
    function tryVodBackup(resumeSec,reason){
      if(isLive||my!==session)return false;
      clearVodBufTimer();
      try{
        var S=window.XuperStream&&window.XuperStream.Stream;
        if(S&&typeof S.reportCdnFailure==='function'&&opts.url)S.reportCdnFailure('vod',opts.url);
      }catch(_){}
      var bList=Array.isArray(opts.backupUrls)?opts.backupUrls:[];
      var bIdx=Number(opts._backupIdx)||0;
      var starter=(window.CactusAVPlay&&typeof window.CactusAVPlay.start==='function')?window.CactusAVPlay.start:start;
      var rSec=Math.max(0,Math.floor(Number(resumeSec)||0));
      if(bIdx<bList.length){
        var nxt=bList[bIdx];
        var nxtUrl=typeof nxt==='string'?nxt:(nxt&&nxt.url);
        var nxtHdrs=(nxt&&nxt.headers)?nxt.headers:opts.headers;
        if(nxtUrl&&/^https?:\/\//i.test(nxtUrl)){
          console.warn('[Cactus AVPlay] VOD cambio a servidor de respaldo ('+(reason||'')+') #'+(bIdx+1)+' en '+rSec+'s:',nxtUrl);
          if(!el('player-vod-infobar'))showToast('Cambiando a servidor de respaldo…',2800);
          var nextOpts=Object.assign({},opts,{url:nxtUrl,headers:nxtHdrs,_backupIdx:bIdx+1,startTime:rSec,resume:rSec});
          starter(nextOpts).catch(function(){});
          return true;
        }
      }
      var slbTries=Number(opts._slbRefreshRetry)||0;
      if(typeof opts.buildAvPlayReq==='function'&&slbTries<2){
        console.warn('[Cactus AVPlay] VOD renovando boleto SLB ('+(reason||'')+') en '+rSec+'s');
        var getSlb=function(){
          try{
            var c=window.XuperCactus&&window.XuperCactus.client?window.XuperCactus.client:null;
            if(c&&c.stream&&typeof c.stream.getSlbInfo==='function')return c.stream.getSlbInfo({forceRefresh:true});
          }catch(_){}
          return Promise.resolve(null);
        };
        getSlb().catch(function(){return null;}).then(function(freshSlb){
          if(my!==session&&active)return;
          var freshReq=null;
          try{freshReq=opts.buildAvPlayReq(freshSlb);}catch(_){}
          if(!freshReq||!freshReq.url)return;
          var freshOpts=Object.assign({},opts,{
            url:freshReq.url,
            headers:freshReq.headers||opts.headers,
            backupUrls:freshReq.backupUrls||[],
            _backupIdx:0,
            _slbRefreshRetry:slbTries+1,
            startTime:rSec,
            resume:rSec
          });
          starter(freshOpts).catch(function(){});
        });
        return true;
      }
      return false;
    }
    return new Promise(function(resolve,reject){
      var done=false,timeout=null;
      function clear(){if(timeout){clearTimeout(timeout);timeout=null;}}
      function fail(err,extraFlags){
        if(my!==session)return;
        clear();var message=(extraFlags&&extraFlags.mpeg2Unsupported)?String(err):('AVPlay: '+errorText(err));console.error('[Cactus AVPlay]',message);
        stop(true);
        var eObj=new Error(message);
        if(extraFlags&&extraFlags.mpeg2Unsupported)eObj.mpeg2Unsupported=true;
        if(onError)onError(eObj);if(!opts.suppressStreamError&&window.__onStreamError)window.__onStreamError(message);
        if(!done){done=true;reject(eObj);}
      }
      try{
        buildUI();
        if(opts.subtitles&&opts.subtitles.length&&window.CollateralSubtitles){captionClock=document.createElement('span');captionClock.currentTime=0;externalCaptions=window.CollateralSubtitles.create(captionClock,el('subtitle-layer')||el('player-subtitles'),opts.subtitles,{onStatus:function(message){if(message)showToast(message,4500);}});}
        var isMini = isMiniPanel();
        if (!isMini) {
          panel.classList.remove('is-mini');
          document.documentElement.classList.add('modal-open');
        } else {
          panel.classList.add('is-mini');
          document.documentElement.classList.remove('modal-open');
        }
        panel.classList.add('cactus-av-active');panel.classList.toggle('cactus-av-live',!!isLive);panel.classList.remove('idle');
        try{document.documentElement.classList.add('cactus-av-active');document.body.classList.add('cactus-av-active');}catch(_){}
        var old=el('player-video')||el('video');if(old){try{old.pause();}catch(_){}try{if(old.getAttribute('src')){old.removeAttribute('src');old.load();}}catch(_){}old.style.display='none';}
        var stage=el('player-stage')||panel;
        if(!obj||!obj.parentNode){
          obj=el('cactus-native-video');
          if(!obj){
            obj=document.createElement('object');
            obj.id='cactus-native-video';
            obj.type='application/avplayer';
          }
          obj.style.cssText='position:fixed;top:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none;';
          obj.tabIndex=-1;
        }
        if(obj.parentNode!==document.body){
          document.body.insertBefore(obj,document.body.firstChild);
        }
        obj.style.left='0';
        obj.style.top='0';
        obj.style.width='100%';
        obj.style.height='100%';
        obj.style.display='block';
        try{void obj.offsetWidth;}catch(_){}
        var spinner=el('vspin');if(spinner)spinner.hidden=false;
        var title=el('cactus-osd-title');if(title)title.textContent=opts.title||'Cactus TV';
        selected=0;currentAudio=-1;currentSubtitle=-1;
        showHUD(false);
        if(!isMini&&!isLive&&!el('player-vod-infobar'))showToast('Conectando con el video…',5000);
        keepScreenOn();
        window.__cactusLastAvUrl = opts.url;
        window.__cactusLastAvOpts = opts;
        function beginOpen(){
          if(my!==session)return;
          if(preparingSession!==0){
            console.warn('[Cactus AVPlay] Previous prepareAsync still pending, skipping AVPlay open');
            fail('AVPlay esperando respuesta anterior');
            return;
          }
          try{
            var curSt=state();
            if(curSt!=='NONE'){
              try{if(curSt==='PLAYING'||curSt==='PAUSED'||curSt==='READY')av.stop();}catch(_){}
              try{av.close();}catch(_){}
            }
            // Liberar AudioContext y <video> HTML5 previos para evitar conflicto en el Audio HAL de Tizen
            try {
              if (window.__xeSharedAudioCtx && window.__xeSharedAudioCtx.state === 'running' && typeof window.__xeSharedAudioCtx.suspend === 'function') {
                var spAv = window.__xeSharedAudioCtx.suspend();
                if (spAv && spAv.catch) spAv.catch(function () {});
              }
            } catch (_) {}
            try {
              var vids = document.querySelectorAll('video');
              for (var vi = 0; vi < vids.length; vi++) {
                var veEl = vids[vi];
                if (veEl && (!veEl.paused || veEl.src)) {
                  try { veEl.pause(); } catch (_) {}
                  if (veEl.id === 'player-video' && veEl.src && String(veEl.src).indexOf('blob:') === 0) {
                    try { veEl.removeAttribute('src'); veEl.load(); } catch (_) {}
                  }
                }
              }
            } catch (_) {}
            av.open(opts.url);
            var isFastLive = !!(isLive && opts.fastLive);
            try {
              if (typeof av.setStreamingProperty === 'function') {
                var ua = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36';
                var cookieHdr = '';
                var hdrLines = [];
                if (opts.headers && typeof opts.headers === 'object') {
                  for (var hk in opts.headers) {
                    if (!Object.prototype.hasOwnProperty.call(opts.headers, hk) || !opts.headers[hk]) continue;
                    var lhk = String(hk).toLowerCase();
                    if (lhk === 'user-agent') { ua = String(opts.headers[hk]); continue; }
                    if (lhk === 'cookie') { cookieHdr = String(opts.headers[hk]); continue; }
                    if (lhk === 'range' || lhk === 'connection' || lhk === 'host' || lhk === 'content-length') continue;
                    hdrLines.push(hk + ': ' + String(opts.headers[hk]));
                  }
                }
                if (isFastLive && !opts.localProxy) {
                  hdrLines.push('Connection: close');
                }
                if (cookieHdr) {
                  try { av.setStreamingProperty('COOKIE', cookieHdr); } catch (_) {}
                }
                // Samsung Tizen AVPlay ignora CUSTOM_HEADER: los headers de autorización (Content-Auth, Content-License, etc.)
                // se inyectan dentro de USER_AGENT separados por \r\n (mismo método verificado en Samsung Tizen 3.0-10.0)
                var uaWithHeaders = hdrLines.length ? (ua + '\r\n' + hdrLines.join('\r\n')) : ua;
                av.setStreamingProperty('USER_AGENT', uaWithHeaders);
              }
            } catch (hdrErr) {
              console.warn('[AVPlay header config warn]', hdrErr);
            }
            try {
              if (isLive && typeof av.setStreamingProperty === 'function') {
                var tzMaj = parseInt((/Tizen\s+(\d+)/i.exec(navigator.userAgent || '') || [])[1], 10);
                // Idea 1 activa: arranque rapido directo en maxima calidad (HIGHEST en Tizen 5+, AVERAGE en Tizen <=4).
                // Nota (Opcion 2 guardada): si en redes lentas tarda en abrir, cambiar HIGHEST por STARTBITRATE=AVERAGE.
                var startBitrate = (tzMaj > 0 && tzMaj <= 4) ? 'AVERAGE' : 'HIGHEST';
                av.setStreamingProperty('ADAPTIVE_INFO', 'STARTBITRATE=' + startBitrate);
              }
            } catch (_) {}
            try {
              if (typeof av.setTimeoutForBuffering === 'function') av.setTimeoutForBuffering(isFastLive ? 20 : (isLive ? 20 : 30));
            } catch (bufErr1) {
              console.warn('[AVPlay timeout config warn]', bufErr1);
            }
            // Idea 1: colchon inicial corto (2s) para arranque rapido + colchon estable de respaldo (6s) en vivo.
            var bufPlaySec = isFastLive ? 2 : (isLive ? 2 : 5);
            var bufResumeSec = isFastLive ? 6 : (isLive ? 4 : 6);
            try {
              if (typeof av.setBufferingParam === 'function') {
                av.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', bufPlaySec);
                av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', bufResumeSec);
              }
            } catch (bufErr2) {
              console.warn('[AVPlay buffer config warn]', bufErr2);
            }
            var avLiveStallTimes = [];
            var hasStartedPlayback = false;
            var liveOpenAt = Date.now();
            var liveOpenMs = 0;
            var liveBufCount = 0;
            var liveBufMs = 0;
            var liveBufStartedAt = 0;
            var liveStallCount = 0;
            var liveModeTag = opts.seamlessSid ? 'seamless' : 'normal';
            function reportLivePerf(tag, extra) {
              if (!isLive) return;
              try {
                if (window.XuperRelay && typeof window.XuperRelay.reportError === 'function') {
                  var curBufMs = liveBufMs + (liveBufStartedAt > 0 ? Math.max(0, Date.now() - liveBufStartedAt) : 0);
                  var line = tag + ' mode=' + liveModeTag + ' lp=' + (opts.localProxy ? 1 : 0) +
                    ' bufCfg=' + bufPlaySec + 's/' + bufResumeSec + 's' +
                    ' openMs=' + liveOpenMs + ' buf=' + liveBufCount + ' bufMs=' + curBufMs +
                    ' stalls=' + liveStallCount + (extra ? (' ' + extra) : '');
                  window.XuperRelay.reportError('live_perf_diag', line, { ch: opts.title || '' });
                }
              } catch (_) {}
            }
            var vodOpenT0 = Date.now();
            var vodOkReported = false;
            function extractDiagHost(rawU) {
              try {
                var sU = String(rawU || '');
                if (sU.indexOf('127.0.0.1:2729') !== -1) {
                  var mU = /[?&]u=([^&]+)/i.exec(sU);
                  if (mU && mU[1]) {
                    var decU = decodeURIComponent(mU[1]);
                    var mH = /^https?:\/\/([^\/]+)/i.exec(decU);
                    if (mH && mH[1]) return 'lp->' + mH[1].slice(0, 42);
                  }
                  return 'lp->127.0.0.1';
                }
                var mD = /^https?:\/\/([^\/]+)/i.exec(sU);
                return mD && mD[1] ? mD[1].slice(0, 42) : '?';
              } catch (_) { return '?'; }
            }
            av.setListener({
              onbufferingstart:function(){
                if(my!==session)return;
                isBuffering=true;
                if(!isLive){
                  try{
                    if(hasStartedPlayback&&window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                      var _nd=Date.now();
                      if(!window.__xeAvBufDiagAt||(_nd-window.__xeAvBufDiagAt)>18000){
                        window.__xeAvBufDiagAt=_nd;
                        var _pSec=Math.round((Number(safely(function(){return av.getCurrentTime();},0))||0)/1000);
                        var _dSec=Math.round((Number(duration)||0)/1000);
                        window.XuperRelay.reportError('vod_diag','AVPLAY_BUF t='+_pSec+'s/'+_dSec+'s st='+state()+' lp='+(opts.localProxy?1:0)+' host='+extractDiagHost(url),{ch:opts.title||''});
                      }
                    }
                  }catch(_){}
                  if(!el('player-vod-infobar'))showToast('Cargando video…',2600);
                  clearVodBufTimer();
                  if(hasStartedPlayback&&playing&&!busy&&queuedSeek===null){
                    vodBufTimer=setTimeout(function(){
                      if(my===session&&isBuffering&&playing&&!busy&&queuedSeek===null){
                        var curSec=Math.max(0,Math.floor((Number(safely(function(){return av.getCurrentTime();},lastPosition))||lastPosition||0)/1000));
                        tryVodBackup(curSec,'buf_12s');
                      }
                    },12000);
                  }
                  return;
                }
                clearVodBufTimer();
                if (opts.seamlessSid) {
                  try { window.__xeSeamlessBufCount = (window.__xeSeamlessBufCount || 0) + 1; } catch (_) {}
                }
                if (hasStartedPlayback && playing) {
                  liveBufCount++;
                  liveBufStartedAt = Date.now();
                }
                if (isFastLive && hasStartedPlayback && playing) {
                  try {
                    if (!window.__t4LastBufDiagAt || (Date.now() - window.__t4LastBufDiagAt) > 15000) {
                      window.__t4LastBufDiagAt = Date.now();
                      if (opts.localProxy) {
                        var sx4 = new XMLHttpRequest();
                        sx4.open('GET', 'http://127.0.0.1:2729/stats', true);
                        sx4.timeout = 1200;
                        sx4.onload = function () {
                          try {
                            var sj4 = JSON.parse(sx4.responseText || '{}');
                            var arr4 = (sj4 && sj4.recent) || [];
                            var vid4 = [];
                            for (var vi4 = 0; vi4 < arr4.length; vi4++) {
                              var vk4 = String((arr4[vi4] && arr4[vi4].k) || '');
                              if (vk4 && vk4.indexOf('f_') !== 0) vid4.push(arr4[vi4]);
                            }
                            var use4 = vid4.length ? vid4 : arr4;
                            var tail4 = [];
                            for (var si4 = Math.max(0, use4.length - 5); si4 < use4.length; si4++) {
                              var it4 = use4[si4];
                              tail4.push(it4.k + ':' + it4.ms + 'ms/' + it4.kb + 'k' + (it4.x ? ('(' + it4.x + ')') : ''));
                            }
                            if (window.XuperRelay && typeof window.XuperRelay.reportError === 'function') {
                              window.XuperRelay.reportError('t4_av_diag', 'BUF_LP pos=' + Math.round(lastPosition / 1000) + 's ' + summarizeTracks() + ' ' + tail4.join(' | '), { ch: opts.title || '' });
                            }
                          } catch (_) {}
                        };
                        sx4.send();
                      } else if (window.XuperRelay && typeof window.XuperRelay.reportError === 'function') {
                        window.XuperRelay.reportError('t4_av_diag', 'BUF_DIR pos=' + Math.round(lastPosition / 1000) + 's ' + summarizeTracks(), { ch: opts.title || '' });
                      }
                    }
                  } catch (_) {}
                  vodBufTimer = setTimeout(function () {
                    if (my === session && isBuffering && playing) {
                      liveStallCount++;
                      reportLivePerf('STALL_BUF12S', 'pos=' + Math.round((lastPosition || 0) / 1000) + 's');
                      fail('Señal congelada en AVPlay (buffering > 12s)');
                    }
                  }, 12000);
                }
                if(playing&&(onError||isFastLive)){
                  var now=Date.now();
                  avLiveStallTimes.push(now);
                  var winMs=isFastLive?60000:30000;
                  var maxStalls=isFastLive?3:5;
                  while(avLiveStallTimes.length&&(now-avLiveStallTimes[0])>winMs)avLiveStallTimes.shift();
                  if(avLiveStallTimes.length>=maxStalls){
                    avLiveStallTimes=[];
                    liveStallCount++;
                    reportLivePerf('STALL_MULTI_BUF', 'pos=' + Math.round((lastPosition || 0) / 1000) + 's');
                    fail('Señal inestable, cambiando a servidor de respaldo');
                  }
                }
              },
              onbufferingprogress:function(){},
              onbufferingcomplete:function(){if(my===session){isBuffering=false;if(liveBufStartedAt>0){liveBufMs+=Math.max(0,Date.now()-liveBufStartedAt);liveBufStartedAt=0;}clearVodBufTimer();applyDisplayRect();if(toast)toast.hidden=true;if(initialSeekMs>0){var rMs=initialSeekMs;initialSeekMs=0;busy=false;seekAbsolute(rMs);}else if(seekAfterBuffer!==null){var sMs=seekAfterBuffer;seekAfterBuffer=null;clearTimeout(seekTimeout);seekTicket++;busy=false;seekAbsolute(sMs);}else if(!isFastLive){try{if(typeof av.setBufferingParam==='function')av.setBufferingParam('PLAYER_BUFFER_FOR_RESUME','PLAYER_BUFFER_SIZE_IN_SECOND',isLive?8:6);}catch(_){}}if(window.__onStreamPlaying)window.__onStreamPlaying();}},
              oncurrentplaytime:function(t){if(my===session){isBuffering=false;clearVodBufTimer();var curT=Number(t)||0;if(curT>0){hasStartedPlayback=true;if(!isLive&&!vodOkReported){vodOkReported=true;try{if(window.XuperRelay&&typeof window.XuperRelay.reportError==='function')window.XuperRelay.reportError('vod_ok','AVPLAY_OK ms='+(Date.now()-vodOpenT0)+' lp='+(opts.localProxy?1:0)+' host='+extractDiagHost(url)+' '+summarizeTracks(),{ch:opts.title||''});}catch(_){}}}if(busy&&curT>0&&Math.abs(curT-seekFromMs)>2500){busy=false;clearTimeout(seekTimeout);seekAfterBuffer=null;seekLockUntil=0;var nxtQ=queuedSeek;queuedSeek=null;updateProgress(curT);if(nxtQ!==null&&Math.abs(nxtQ-curT)>2500)seekAbsolute(nxtQ);}else if(!busy){if(seekLockUntil>Date.now()){if(Math.abs(curT-seekFromMs)>2500||Math.abs(curT-seekLockTarget)<=4500){seekLockUntil=0;updateProgress(curT);}}else{seekLockUntil=0;updateProgress(curT);}}if(curT>0&&window.__onStreamPlaying)window.__onStreamPlaying();}},
              onstreamcompleted:function(){if(my===session){clearVodBufTimer();playing=false;busy=false;seekLockUntil=0;try{window.__xeSeekLock=null;}catch(_){}if(isLive){try{if(window.XuperRelay&&typeof window.XuperRelay.reportError==='function')window.XuperRelay.reportError('t4_av_diag','LIVE_END pos='+Math.round((lastPosition||0)/1000)+'s lp='+(opts.localProxy?1:0)+' '+summarizeTracks(),{ch:opts.title||''});}catch(_){}fail('Señal interrumpida en vivo, cambiando a respaldo');return;}updateActions();showHUD(false);
                var realCurEnd=Number(safely(function(){return av.getCurrentTime();},0))||0;
                var effectiveEndPos=Math.max(lastPosition||0,realCurEnd,seekTarget||0);
                // Liberar pipeline GStreamer/AVPlay inmediatamente al finalizar (requisito oficial Samsung Tizen)
                try{var stEnd=state();if(stEnd==='PLAYING'||stEnd==='PAUSED'||stEnd==='READY')av.stop();}catch(_){}
                try{if(state()!=='NONE')av.close();}catch(_){}
                if(!hasStartedPlayback){return;}
                if(duration>30000&&effectiveEndPos<duration-20000){
                  if(tryVodBackup(Math.floor(effectiveEndPos/1000),'premature_end'))return;
                  showToast('La reproducción se interrumpió antes del final. Puedes retomarla.',5000);
                  return;
                }
                if(window.CactusProgress)window.CactusProgress.completed();
                var api=window.CactusPlaybackActions;
                if(api&&api.getNext&&api.getNext()){if(!el('player-vod-infobar'))showToast('Siguiente episodio en 2 segundos',3200);if(api.completed)api.completed();}
                else showToast('Reproducción finalizada');
              }},
              onerror:function(t){
                if(my!==session)return;
                clearVodBufTimer();
                if(!isLive&&!playing&&!busy&&hasStartedPlayback){
                  console.warn('[Cactus AVPlay] Error en pausa ('+errorText(t)+'): se reabrirá al reanudar');
                  errorWhilePaused=true;
                  return;
                }
                try{
                  if(isLive&&window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                    window.XuperRelay.reportError('t4_av_diag','AVPLAY_ERR err='+errorText(t).slice(0,60)+' pos='+Math.round((lastPosition||0)/1000)+'s lp='+(opts.localProxy?1:0)+' host='+extractDiagHost(url)+' '+summarizeTracks(),{ch:opts.title||''});
                  }
                  if(!isLive&&window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                    window.XuperRelay.reportError('vod_diag','AVPLAY_ERR err='+errorText(t).slice(0,80)+' st='+state()+' lp='+(opts.localProxy?1:0)+' ms='+(Date.now()-vodOpenT0)+' host='+extractDiagHost(url),{ch:opts.title||''});
                    if(window.XuperSpeedDiag&&typeof window.XuperSpeedDiag.measure==='function'){
                      window.XuperSpeedDiag.measure('vod_av_err',{vodUrl:url,headers:opts.headers,backupUrls:opts.backupUrls,title:opts.title||''});
                    }
                  }
                }catch(_){}
                if(!isLive&&tryVodBackup(Math.floor((lastPosition||0)/1000),'avplay_err'))return;
                fail('Error del reproductor: '+errorText(t));
              },
              onevent:function(){},onsubtitlechange:function(ms,text,type){if(my===session)renderSubtitle(ms,text,type);},ondrmevent:function(){}
            });
            if(typeof av.setDisplayMethod==='function')av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX');
            applyDisplayRect();
            var isTizen3Av = typeof navigator !== 'undefined' && /Tizen\s*3\.|AppleWebKit\/538/i.test(navigator.userAgent || '');
            timeout=setTimeout(function(){
              try{
                if(window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                  window.XuperRelay.reportError(isLive?'t4_av_diag':'vod_diag','AVPLAY_TIMEOUT mode='+(isLive?'live':'vod')+' st='+state()+' lp='+(opts.localProxy?1:0)+' ms='+(Date.now()-vodOpenT0)+' host='+extractDiagHost(url),{ch:opts.title||''});
                  if(!isLive&&window.XuperSpeedDiag&&typeof window.XuperSpeedDiag.measure==='function'){
                    window.XuperSpeedDiag.measure('vod_av_tmo',{vodUrl:url,headers:opts.headers,backupUrls:opts.backupUrls,title:opts.title||''});
                  }
                }
              }catch(_){}
              fail('El video no respondio a tiempo');
            },isFastLive?(isTizen3Av?7000:11500):(isLive?(isTizen3Av?10000:20000):25000));
            preparingSession=my;
            av.prepareAsync(function(){
              if(preparingSession===my)preparingSession=0;
              if(my!==session){
                try{var st=state();if(st==='PLAYING'||st==='PAUSED'||st==='READY')av.stop();}catch(_){}
                try{if(state()!=='NONE')av.close();}catch(_){}
                return;
              }
              clear();
              try{
                duration = isLive ? 0 : Number(safely(function(){return av.getDuration();},duration))||0;
                applyDisplayRect();
                var resumePos=Number(opts.startTime||opts.resume||0);
                var startPrepared=function(){
                  if(my!==session)return;
                  applyDisplayRect();
                  av.play();playing=true;
                  liveOpenMs = Math.max(0, Date.now() - liveOpenAt);
                  applyDisplayRect();
                  tracks();
                  if(isLive){
                    setTimeout(function(){
                      if(my!==session||!active)return;
                      reportLivePerf('OPEN', summarizeTracks()+' pos='+Math.round((lastPosition||0)/1000)+'s');
                      try{
                        if(window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                          window.XuperRelay.reportError('t4_av_diag','LIVE_INFO '+summarizeTracks()+' st='+state()+' pos='+Math.round((lastPosition||0)/1000)+'s lp='+(opts.localProxy?1:0),{ch:opts.title||''});
                        }
                      }catch(_){}
                    },2500);
                    setTimeout(function(){
                      if(my!==session||!active)return;
                      reportLivePerf('SUMMARY_60S', 'pos='+Math.round((lastPosition||0)/1000)+'s');
                    },60000);
                  }
                  var capPlaySnap=function(){
                    if(my!==session||!active)return;
                    try{
                      if(window.XuperLocalProxy&&typeof window.XuperLocalProxy.capturePlaybackSnap==='function'){
                        window.XuperLocalProxy.capturePlaybackSnap({title:opts.title||'',isLive:!!isLive,engine:'AVPlay',localProxy:!!opts.localProxy});
                      }
                    }catch(_){}
                  };
                  setTimeout(capPlaySnap,6000);
                  setTimeout(capPlaySnap,25000);
                  if(window.__onStreamPlaying)window.__onStreamPlaying();
                  if(audioTracks&&audioTracks.length>1){
                    var spLatIdx=-1, spEspIdx=-1, spGenericIdx=-1;
                    for(var at=0;at<audioTracks.length;at++){
                      var tItem=audioTracks[at];
                      var details=tItem.details||{};
                      var langCode=String(details.language||details.track_lang||details.lang||tItem.name||'').toLowerCase();
                      if(/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(langCode)||/latino/i.test(tItem.name||'')){
                        if(spLatIdx<0)spLatIdx=tItem.index;
                      }else if(/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(langCode)||/españa|castellano/i.test(tItem.name||'')){
                        if(spEspIdx<0)spEspIdx=tItem.index;
                      }else if(/^(es|spa)/i.test(langCode)||/español/i.test(tItem.name||'')){
                        if(spGenericIdx<0)spGenericIdx=tItem.index;
                      }
                    }
                    var chosenIdx=(spLatIdx>=0?spLatIdx:(spEspIdx>=0?spEspIdx:spGenericIdx));
                    var isDefaultFirstTrack=(currentAudio<0&&audioTracks[0]&&chosenIdx===audioTracks[0].index);
                    if(chosenIdx>=0&&chosenIdx!==currentAudio&&!isDefaultFirstTrack){
                      var applyTrack=function(){
                        if(my!==session||!active||state()!=='PLAYING')return;
                        try{
                          var tInfoNow=safely(function(){return av.getTotalTrackInfo();},[])||[];
                          var validTrack=false;
                          for(var ti2=0;ti2<tInfoNow.length;ti2++){
                            if(tInfoNow[ti2]&&tInfoNow[ti2].type==='AUDIO'&&Number(tInfoNow[ti2].index)===Number(chosenIdx)){validTrack=true;break;}
                          }
                          if(!validTrack)return;
                          av.setSelectTrack('AUDIO',chosenIdx);
                          currentAudio=chosenIdx;
                          console.log('[AVPlay] Auto-selected Spanish audio track:',chosenIdx);
                        }catch(e){console.warn('[AVPlay auto-select audio err]',e);}
                      };
                      var isLegacyTizenAv=isTizen3Av||/Tizen\s*4\./i.test(String(navigator.userAgent||''));
                      if(isLegacyTizenAv){setTimeout(applyTrack,1200);}
                      else{applyTrack();}
                    }
                  }
                  if(externalCaptions&&window.CactusTracks){var subtitleChoice=window.CactusTracks.preferredIndex(externalCaptions.tracks,opts.subtitleLanguage);
                    if(subtitleChoice>=0){av.setSilentSubtitle(true);currentSubtitle='external:'+subtitleChoice;externalCaptions.select(subtitleChoice);}}
                  if(spinner)spinner.hidden=true;
                  if(toast)toast.hidden=true;
                  updateProgress();showHUD(true);
                  var stallLastPos=-1,stallSec=0,liveTicks=0,liveHealthyTicks=0,vodStallSec=0,lastSeekStamp=seekingResetStamp;
                  tick=setInterval(function(){
                    if(my!==session||!active)return;
                    if(!busy)updateProgress();
                    if(lastSeekStamp!==seekingResetStamp){lastSeekStamp=seekingResetStamp;vodStallSec=0;stallLastPos=lastPosition;}
                    if(isLive&&playing&&state()==='PLAYING'){
                      liveTicks++;
                      if(lastPosition===stallLastPos&&(lastPosition>0||liveTicks>8)){
                        liveHealthyTicks=0;
                        stallSec++;
                        var liveStallLimit=isFastLive?10:15;
                        if(stallSec>=liveStallLimit){
                          stallSec=0;
                          liveStallCount++;
                          reportLivePerf('STALL_POS', 'pos='+Math.round((lastPosition||0)/1000)+'s '+summarizeTracks());
                          try{
                            if(window.XuperRelay&&typeof window.XuperRelay.reportError==='function'){
                              window.XuperRelay.reportError('t4_av_diag','LIVE_STALL pos='+Math.round((lastPosition||0)/1000)+'s st='+state()+' lp='+(opts.localProxy?1:0)+' '+summarizeTracks(),{ch:opts.title||''});
                            }
                          }catch(_){}
                          if(isFastLive){
                            fail('Señal congelada en AVPlay, cambiando a respaldo');
                          }else if((opts._stallRetry||0)<2){
                            console.warn('[Cactus AVPlay] Live frozen >=15s, reconnecting:',opts.url);
                            var retryOpts=Object.assign({},opts,{_stallRetry:(opts._stallRetry||0)+1});
                            var starter=(window.CactusAVPlay&&typeof window.CactusAVPlay.start==='function')?window.CactusAVPlay.start:start;
                            starter(retryOpts).catch(function(){});
                          }else{
                            fail('La señal en vivo se congeló o se interrumpió');
                          }
                        }
                      }else{
                        stallLastPos=lastPosition;stallSec=0;
                        liveHealthyTicks++;
                        if(liveHealthyTicks>=30&&opts._stallRetry)opts._stallRetry=0;
                      }
                    }else if(!isLive&&playing&&state()==='PLAYING'&&!busy&&queuedSeek===null){
                      if(lastPosition===stallLastPos&&lastPosition>0){
                        vodStallSec++;
                        if(vodStallSec>=15){
                          vodStallSec=0;
                          var resumeSec=Math.floor(lastPosition/1000);
                          if(tryVodBackup(resumeSec,'stall_15s'))return;
                          if((opts._vodStallRetry||0)<2){
                            console.warn('[Cactus AVPlay] VOD frozen >=15s, resuming at '+resumeSec+'s:',opts.url);
                            var vodRetryOpts=Object.assign({},opts,{startTime:resumeSec,resume:resumeSec,_vodStallRetry:(opts._vodStallRetry||0)+1});
                            var vodStarter=(window.CactusAVPlay&&typeof window.CactusAVPlay.start==='function')?window.CactusAVPlay.start:start;
                            vodStarter(vodRetryOpts).catch(function(){});
                          }
                        }
                      }else{
                        stallLastPos=lastPosition;vodStallSec=0;
                        liveHealthyTicks++;
                        if(liveHealthyTicks>=15){opts._vodStallRetry=0;opts._slbRefreshRetry=0;}
                      }
                    }
                  },1000);
                  done=true;resolve();
                };
                if(!isLive&&resumePos>2){
                  initialSeekMs=safeSeekMs(resumePos*1000);
                  var started=false;
                  var goPlay=function(){if(!started&&my===session){started=true;startPrepared();}};
                  var rGuard=setTimeout(goPlay,8000);
                  try{
                    av.seekTo(initialSeekMs,function(){clearTimeout(rGuard);initialSeekMs=0;goPlay();},function(){clearTimeout(rGuard);goPlay();});
                  }catch(_){clearTimeout(rGuard);goPlay();}
                  return;
                }
                startPrepared();
              }catch(e){fail(e);}
            },function(prepErr){
              if(preparingSession===my)preparingSession=0;
              if(my!==session){
                try{if(state()!=='NONE')av.close();}catch(_){}
                return;
              }
              fail(prepErr);
            });
          }catch(openErr){if(preparingSession===my)preparingSession=0;fail(openErr);}
        }
        var waitPromise=isLive?checkMpeg2UnsupportedOnEmu(opts.url,opts.headers):Promise.resolve({mpeg2:false,preferHls:false});
        waitPromise.then(function(probeRes){
          if(my!==session)return;
          if(probeRes&&probeRes.mpeg2){
            console.warn('[Cactus AVPlay] Blocked MPEG-2 TS stream on x86 emulator before av.open:',opts.url);
            fail('Señal MPEG-2 no compatible en emulador (compatible en TV física)',{mpeg2Unsupported:true});
            return;
          }
          if(probeRes&&probeRes.preferHls){
            console.log('[Cactus AVPlay] Delegating demuxed AAC HLS to Hls.js on Tizen 3.0:',opts.url);
            fail('Usando motor Hls.js para audio demuxed en Tizen 3.0');
            return;
          }
          if(prevClosed){setTimeout(beginOpen,200);}
          else{setTimeout(beginOpen,50);}
        });
      }catch(err){fail(err);}
    });
  }
  function diagnostics(msg){
    var overlay=el('cactus-feedback');
    if(!overlay){
      overlay=mk('div');overlay.id='cactus-feedback';overlay.style.cssText='position:fixed;z-index:900;top:14%;right:14%;bottom:14%;left:14%;background:#101b2c;color:white;border:3px solid #3ef1d1;border-radius:16px;padding:6%;font-size:24px;';
      var p=mk('p');p.id='cactus-feedback-message';var b=button('Cerrar diagnóstico',function(){overlay.hidden=true;});
      overlay.appendChild(p);overlay.appendChild(b);document.body.appendChild(overlay);
    }
    el('cactus-feedback-message').textContent=msg;overlay.hidden=false;overlay.querySelector('button').focus();
  }
  var suspendedForBg=false;
  function resumeAfterSuspend(attempt){
    if(!active||!av||document.hidden){suspendedForBg=false;return;}
    try{
      if(window.webapis&&window.webapis.network&&typeof window.webapis.network.isConnectedToGateway==='function'){
        if(!window.webapis.network.isConnectedToGateway()&&attempt<3){
          setTimeout(function(){resumeAfterSuspend(attempt+1);},1000);
          return;
        }
      }
    }catch(_){}
    try{
      if(typeof av.restore==='function'&&window.__cactusLastAvUrl){
        av.restore(window.__cactusLastAvUrl,isLive?0:(lastPosition||0),false);
        keepScreenOn();
        playing=true;
        suspendedForBg=false;
        return;
      }
    }catch(resErr){
      console.warn('[AVPlay restore fallback]',resErr);
    }
    suspendedForBg=false;
    if(window.__cactusLastAvOpts){
      var retryOpts=Object.assign({},window.__cactusLastAvOpts);
      if(!isLive&&lastPosition>2000)retryOpts.startTime=Math.floor(lastPosition/1000);
      start(retryOpts).catch(function(){});
    }
  }
  function init(){
    registerMediaKeys();
    var btn=el('cactus-avplay-test');if(btn){btn.onclick=function(){start({url:SAMPLE,title:'Prueba técnica AVPlay · Big Buck Bunny',kind:'vod',onError:function(e){diagnostics(errorText(e));}}).catch(function(e){diagnostics(errorText(e));});};}
    var releaseAll=function(){
      if(av){
        try{var st=state();if(st==='PLAYING'||st==='PAUSED'||st==='READY')av.stop();}catch(_){}
        try{if(state()!=='NONE')av.close();}catch(_){}
      }
      active=false;playing=false;
    };
    window.addEventListener('beforeunload',releaseAll);
    window.addEventListener('pagehide',releaseAll);
    document.addEventListener('visibilitychange',function(){
      if(document.hidden){
        if(active&&av){
          try{
            if(typeof av.suspend==='function'){av.suspend();suspendedForBg=true;restoreScreenSaver();return;}
          }catch(e){}
          stop();
        }
      }else if(suspendedForBg){
        if(isLive){
          suspendedForBg=false;
          stop();
        }else{
          resumeAfterSuspend(0);
        }
      }
    });
  }
  function setAudioTrack(index){
    if(!av||!active)return false;
    try{
      if(state()!=='PLAYING')return false;
      av.setSelectTrack('AUDIO',Number(index));
      currentAudio=Number(index);
      return true;
    }catch(e){
      console.warn('[AVPlay setAudioTrack err]',e);
      return false;
    }
  }
  function setSubtitleTrack(index){
    if(!av||!active)return false;
    try{
      if(externalCaptions)externalCaptions.select(-1);
      var st=state();
      var canControl=(st==='READY'||st==='PLAYING'||st==='PAUSED');
      if(index===-1){
        if(canControl)av.setSilentSubtitle(true);
        currentSubtitle=-1;
        clearCaption();
      }else{
        if(!canControl)return false;
        av.setSilentSubtitle(true);
        av.setSelectTrack('TEXT',Number(index));
        currentSubtitle=Number(index);
      }
      return true;
    }catch(e){
      console.warn('[AVPlay setSubtitleTrack err]',e);
      return false;
    }
  }
  function waitAudioFree(maxWaitMs){
    var limit=Number(maxWaitMs)||600;
    var minGap=220;
    if(!av||(preparingSession===0&&state()==='NONE'&&(Date.now()-lastCloseAt)>=minGap)){
      return Promise.resolve();
    }
    var startedAt=Date.now();
    return new Promise(function(resolve){
      function check(){
        if(!av||active)return resolve();
        if(preparingSession===0){
          try{
            var st=state();
            if(st!=='NONE'){
              if(st==='PLAYING'||st==='PAUSED'||st==='READY')try{av.stop();}catch(_){}
              try{av.close();}catch(_){}
              lastCloseAt=Date.now();
            }
          }catch(_){}
          if((Date.now()-lastCloseAt)>=minGap)return resolve();
        }
        if((Date.now()-startedAt)>=limit)return resolve();
        setTimeout(check,40);
      }
      check();
    });
  }
  // Registrar en fase de carga (antes de app.js) para no romper los botones del reproductor
  // ni el zapping existente cuando el panel de controles esta oculto.
  window.addEventListener('keydown',keydown,true);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.CactusAVPlay={
    available:available,
    start:start,
    stop:stop,
    waitAudioFree:waitAudioFree,
    isPreparing:function(){return preparingSession!==0;},
    pause:toggle,
    toggle:toggle,
    isPaused:function(){return state()==='PAUSED';},
    getDuration:function(){return duration>0?duration/1000:0;},
    seek:seekBy,
    seekAbsolute:seekAbsolute,
    isSeeking:function(){return !!(busy||queuedSeek!==null);},
    getTargetPosition:function(){return (queuedSeek!==null?queuedSeek:(busy?seekTarget:lastPosition))/1000;},
    getCurrentPosition:function(){if(queuedSeek!==null)return queuedSeek/1000;var rawMs=Number(safely(function(){return av.getCurrentTime();},lastPosition))||0;if(busy){if(rawMs>0&&Math.abs(rawMs-seekFromMs)>2500){busy=false;clearTimeout(seekTimeout);seekAfterBuffer=null;seekLockUntil=0;return rawMs/1000;}return seekTarget/1000;}if(seekLockUntil>Date.now()){if(Math.abs(rawMs-seekFromMs)>2500||Math.abs(rawMs-seekLockTarget)<=4500){seekLockUntil=0;return rawMs/1000;}return seekLockTarget/1000;}return rawMs/1000;},
    tracks:tracks,
    getAudioTracks:function(){try{tracks();}catch(e){}return audioTracks.slice();},
    getSubtitleTracks:function(){try{tracks();}catch(e){}return subtitleTracks.slice();},
    getCurrentAudioTrack:function(){return currentAudio;},
    getCurrentSubtitleTrack:function(){return currentSubtitle;},
    errorString:errorText,
    setAudioTrack:setAudioTrack,
    setSubtitleTrack:setSubtitleTrack,
    syncDisplayMode:syncDisplayMode,
    isActive:function(){return !!active;}
  };
})(window,document);
