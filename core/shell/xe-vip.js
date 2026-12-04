/* Xuper Eclectic - Mini-App VIP +18 Exclusiva para Donadores (Tizen 4.0 - 10.0 ES5) */
(function (w, d) {
  "use strict";

  var DONATE_BOT_URL = "https://t.me/donacion_eclextv_bot";
  var DONATE_BOT_HANDLE = "@donacion_eclextv_bot";
  var COL_MOVIES = 76302;
  var COL_ANIME = 76326;

  var _active = false;
  var _pausedForPlayer = false;
  var _lastBackGuardTs = 0;
  var _rootEl = null;
  var _styleInjected = false;
  var _focusEl = null;
  var _savedMainFocus = null;
  var _activeTab = "movies"; // movies | live | anime | filters
  var _activeFilterId = COL_MOVIES;
  var _activeFilterName = "Recentes";
  var _verifiedThisOpen = false;
  var _state = {
    movies: { items: [], page: 0, hasMore: true, loading: false, total: 0 },
    anime: { items: [], page: 0, hasMore: true, loading: false, total: 0 },
    live: { items: [], loaded: false, loading: false },
    filters: { cats: [], catsLoaded: false, items: [], page: 0, hasMore: true, loading: false, total: 0, colId: COL_MOVIES }
  };

  function el(tag, cls, text) {
    var node = d.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function clearEl(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function normImg(src) {
    if (!src) return "";
    var s = String(src);
    if (/^https?:\/\/[^\/]+\.xyz\/public\/images\//i.test(s)) {
      return s.replace(/^https?:\/\/[^\/]+/i, "https://joqotx.p27i1en9.com");
    }
    return s;
  }

  function injectStyles() {
    if (_styleInjected) return;
    _styleInjected = true;
    var css = [
      /* Shared +18 ruby badge */
      ".xv-18-tag{display:inline-block;padding:4px 16px;border-radius:12px;background:linear-gradient(135deg,#e11d48 0%,#f43f5e 100%);color:#ffffff;font-size:34px;font-weight:900;letter-spacing:0.6px;vertical-align:middle;margin-left:12px;box-shadow:0 6px 22px rgba(225,29,72,0.55);}",

      /* Settings -> Contenido adulto panel (obsidian navy + gold/ruby/cyan/violet accents) */
      ".xv-settings-cr{padding:64px 72px;box-sizing:border-box;}",
      ".xv-cr-card{max-width:1180px;background:linear-gradient(145deg,rgba(15,23,42,0.92) 0%,rgba(22,16,38,0.88) 100%);border:1px solid rgba(251,191,36,0.28);border-radius:24px;padding:46px 54px;box-sizing:border-box;box-shadow:0 24px 64px rgba(0,0,0,0.58);}",
      ".xv-cr-badge{display:inline-block;padding:8px 18px;border-radius:999px;background:rgba(245,158,11,0.16);border:1px solid rgba(251,191,36,0.55);color:#fcd34d;font-size:18px;font-weight:800;letter-spacing:0.9px;margin-bottom:20px;}",
      ".xv-cr-title{font-size:46px;font-weight:800;color:#ffffff;line-height:1.15;margin:0 0 18px 0;letter-spacing:-0.3px;}",
      ".xv-cr-desc{font-size:23px;line-height:1.58;color:#cbd5e1;margin:0 0 32px 0;}",
      ".xv-cr-perks{display:-webkit-flex;display:flex;-webkit-align-items:stretch;align-items:stretch;margin:0 0 36px 0;}",
      ".xv-cr-perk{-webkit-flex:1;flex:1;background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.18);border-top:4px solid #fb7185;border-radius:16px;padding:20px 22px;margin-right:18px;box-sizing:border-box;}",
      ".xv-cr-perk:last-child{margin-right:0;}",
      ".xv-cr-perk.is-movies{border-top-color:#f43f5e;background:linear-gradient(180deg,rgba(244,63,94,0.12) 0%,rgba(15,23,42,0.82) 100%);}",
      ".xv-cr-perk.is-live{border-top-color:#38bdf8;background:linear-gradient(180deg,rgba(56,189,248,0.12) 0%,rgba(15,23,42,0.82) 100%);}",
      ".xv-cr-perk.is-anime{border-top-color:#c084fc;background:linear-gradient(180deg,rgba(192,132,252,0.12) 0%,rgba(15,23,42,0.82) 100%);}",
      ".xv-cr-perk-k{display:inline-block;font-size:14px;font-weight:800;letter-spacing:1.1px;padding:3px 10px;border-radius:6px;margin-bottom:10px;}",
      ".xv-cr-perk.is-movies .xv-cr-perk-k{background:rgba(244,63,94,0.22);color:#fda4af;}",
      ".xv-cr-perk.is-live .xv-cr-perk-k{background:rgba(56,189,248,0.22);color:#7dd3fc;}",
      ".xv-cr-perk.is-anime .xv-cr-perk-k{background:rgba(192,132,252,0.22);color:#e9d5ff;}",
      ".xv-cr-perk-t{font-size:22px;font-weight:800;color:#ffffff;margin-bottom:6px;}",
      ".xv-cr-perk-s{font-size:19px;color:#94a3b8;}",
      ".xv-cr-open-btn{display:inline-block;padding:19px 44px;border-radius:14px;background:linear-gradient(135deg,#e11d48 0%,#f43f5e 100%);border:2px solid rgba(253,224,71,0.5);color:#ffffff;font-size:24px;font-weight:800;cursor:pointer;transition:transform 140ms ease,box-shadow 140ms ease,border-color 140ms ease;}",
      ".xv-cr-open-btn.is-focused{background:linear-gradient(135deg,#f43f5e 0%,#fb7185 100%);border-color:#fde047;transform:translateZ(0) scale(1.05);box-shadow:0 10px 30px rgba(244,63,94,0.62);}",
      ".xv-cr-note{font-size:19px;color:#94a3b8;margin-top:22px;}",

      /* Fullscreen Contenido +18 Mini-App overlay (solid obsidian base + subtle ruby/violet ambient glow) */
      "#xe-vip-root{position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:99920;background-color:#060912;background-image:radial-gradient(circle at 18% 12%,rgba(225,29,72,0.22) 0%,rgba(15,23,42,0.92) 48%,#060912 100%);color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;overflow:hidden;box-sizing:border-box;display:none;}",
      "#xe-vip-root.is-open{display:block;}",

      /* Locked Donor Gate — balanced centered 10-foot card */
      ".xv-gate{position:absolute;left:0;top:0;width:1920px;height:1080px;padding:84px 120px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;}",
      ".xv-gate-card{width:1480px;background:linear-gradient(145deg,rgba(14,20,36,0.97) 0%,rgba(22,15,34,0.97) 100%);border:1px solid rgba(251,191,36,0.34);border-radius:26px;padding:52px 58px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:space-between;justify-content:space-between;box-shadow:0 32px 90px rgba(0,0,0,0.8);}",
      ".xv-gate-left{width:865px;padding-right:44px;box-sizing:border-box;}",
      ".xv-gate-badge{display:inline-block;padding:8px 18px;border-radius:999px;background:rgba(245,158,11,0.16);border:1px solid rgba(251,191,36,0.55);color:#fcd34d;font-size:19px;font-weight:800;letter-spacing:1px;margin-bottom:20px;}",
      ".xv-gate-title{font-size:50px;font-weight:800;color:#ffffff;line-height:1.12;margin:0 0 18px 0;letter-spacing:-0.4px;}",
      ".xv-gate-desc{font-size:23px;color:#cbd5e1;line-height:1.55;margin:0 0 24px 0;}",
      ".xv-gate-perks{margin:0 0 26px 0;padding:18px 22px;list-style:none;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.18);border-radius:16px;}",
      ".xv-gate-perks li{font-size:21px;color:#e2e8f0;margin-bottom:10px;}",
      ".xv-gate-perks li:last-child{margin-bottom:0;}",
      ".xv-dot-rose{color:#fb7185;font-weight:900;margin-right:10px;}",
      ".xv-dot-cyan{color:#38bdf8;font-weight:900;margin-right:10px;}",
      ".xv-dot-violet{color:#c084fc;font-weight:900;margin-right:10px;}",
      ".xv-gate-idbox{background:rgba(245,158,11,0.1);border:1px solid rgba(251,191,36,0.42);border-radius:14px;padding:16px 22px;margin-bottom:24px;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:space-between;justify-content:space-between;}",
      ".xv-gate-idlbl{font-size:20px;color:#e2e8f0;}",
      ".xv-gate-idval{font-size:32px;font-weight:900;color:#fcd34d;letter-spacing:1.6px;font-family:monospace;}",
      ".xv-gate-status{font-size:21px;color:#fbbf24;min-height:28px;margin-bottom:16px;font-weight:600;}",
      ".xv-gate-actions{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;}",
      ".xv-btn{display:inline-block;padding:17px 32px;border-radius:14px;font-size:22px;font-weight:800;border:2px solid transparent;cursor:pointer;margin-right:18px;transition:transform 140ms ease,border-color 140ms ease,background-color 140ms ease;}",
      ".xv-btn-primary{background:linear-gradient(135deg,#e11d48 0%,#f43f5e 100%);color:#ffffff;border-color:rgba(253,224,71,0.5);}",
      ".xv-btn-secondary{background:rgba(30,41,59,0.88);color:#e2e8f0;border-color:rgba(148,163,184,0.3);}",
      ".xv-btn.is-focused{transform:translateZ(0) scale(1.05);border-color:#fde047;box-shadow:0 10px 28px rgba(244,63,94,0.58);}",
      ".xv-btn-primary.is-focused{background:linear-gradient(135deg,#f43f5e 0%,#fb7185 100%);}",
      ".xv-btn-secondary.is-focused{background:rgba(51,65,85,0.95);color:#ffffff;border-color:#38bdf8;box-shadow:0 8px 24px rgba(56,189,248,0.4);}",
      ".xv-gate-right{width:430px;text-align:center;background:rgba(15,23,42,0.75);border:1px solid rgba(56,189,248,0.28);border-radius:22px;padding:30px 26px;box-sizing:border-box;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-qr-wrap{width:296px;height:296px;margin:0 auto 18px auto;background:#ffffff;border-radius:18px;padding:14px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;}",
      ".xv-qr-wrap svg,.xv-qr-wrap img{width:268px;height:268px;display:block;}",
      ".xv-qr-handle{font-size:24px;font-weight:800;color:#38bdf8;margin-bottom:8px;}",
      ".xv-qr-hint{font-size:19px;color:#94a3b8;line-height:1.4;}",

      /* Unlocked Mini-App Shell */
      ".xv-shell{position:absolute;left:0;top:0;width:1920px;height:1080px;padding:38px 56px 36px 56px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;}",
      ".xv-header{height:78px;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:space-between;justify-content:space-between;margin-bottom:22px;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-brand{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;}",
      ".xv-brand-title{font-size:32px;font-weight:800;color:#ffffff;letter-spacing:0.4px;margin-right:12px;}",
      ".xv-brand-18{padding:5px 14px;border-radius:10px;background:#e11d48;color:#ffffff;font-size:22px;font-weight:900;margin-right:14px;}",
      ".xv-brand-vip{padding:5px 14px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(16,185,129,0.5);color:#6ee7b7;font-size:18px;font-weight:700;}",
      ".xv-tabs{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;}",
      ".xv-tab{padding:13px 26px;border-radius:14px;background:rgba(30,41,59,0.72);border:2px solid rgba(148,163,184,0.14);color:#cbd5e1;font-size:22px;font-weight:700;margin-right:14px;cursor:pointer;transition:transform 140ms ease,background-color 140ms ease,border-color 140ms ease;}",
      ".xv-tab.is-selected{background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.65);color:#ffffff;}",
      ".xv-tab.is-focused{background:linear-gradient(135deg,#059669 0%,#10b981 100%);border-color:#ffffff;color:#ffffff;transform:translateZ(0) scale(1.06);box-shadow:0 0 22px rgba(16,185,129,0.55);}",
      ".xv-exit-btn{padding:12px 24px;border-radius:14px;background:rgba(30,41,59,0.78);border:2px solid rgba(148,163,184,0.2);color:#e2e8f0;font-size:21px;font-weight:700;cursor:pointer;transition:transform 140ms ease,border-color 140ms ease,background-color 140ms ease;}",
      ".xv-exit-btn.is-focused{background:rgba(51,65,85,0.95);border-color:#6ee7b7;color:#ffffff;transform:translateZ(0) scale(1.06);}",

      /* Subbar / Filters strip */
      ".xv-subbar{margin-bottom:18px;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-section-meta{font-size:21px;color:#94a3b8;margin-bottom:8px;}",
      ".xv-section-meta b{color:#6ee7b7;}",
      ".xv-filter-strip{display:-webkit-flex;display:flex;-webkit-flex-wrap:nowrap;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;padding:6px 4px 10px 4px;}",
      ".xv-filter-strip::-webkit-scrollbar{display:none;}",
      ".xv-chip{-webkit-flex-shrink:0;flex-shrink:0;padding:11px 22px;border-radius:999px;background:rgba(30,41,59,0.75);border:2px solid rgba(148,163,184,0.16);color:#cbd5e1;font-size:20px;font-weight:700;margin-right:12px;cursor:pointer;transition:transform 130ms ease,border-color 130ms ease,background-color 130ms ease;}",
      ".xv-chip.is-selected{background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.68);color:#6ee7b7;}",
      ".xv-chip.is-focused{background:linear-gradient(135deg,#059669 0%,#10b981 100%);border-color:#ffffff;color:#ffffff;transform:translateZ(0) scale(1.06);}",

      /* Scrollable Content Grid */
      ".xv-body{-webkit-flex:1;flex:1;overflow-y:auto;overflow-x:hidden;padding:10px 8px 40px 8px;box-sizing:border-box;}",
      ".xv-body::-webkit-scrollbar{width:8px;}",
      ".xv-body::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.28);border-radius:4px;}",
      ".xv-grid{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;}",

      /* Movie / Anime Poster Cards (5 per row inside 1792px) */
      ".xv-card{width:332px;height:252px;margin:0 22px 24px 0;border-radius:16px;background:#0f172a;border:3px solid rgba(148,163,184,0.12);overflow:hidden;position:relative;box-sizing:border-box;cursor:pointer;transition:transform 140ms ease,border-color 140ms ease,box-shadow 140ms ease;}",
      ".xv-card.is-row-end{margin-right:0;}",
      ".xv-card-img{width:100%;height:190px;object-fit:cover;display:block;background:#1e293b;}",
      ".xv-card-title{position:absolute;left:0;right:0;bottom:0;height:62px;padding:8px 14px;box-sizing:border-box;background:#0b1222;font-size:20px;font-weight:600;color:#f1f5f9;line-height:1.22;overflow:hidden;}",
      ".xv-card-tag{position:absolute;top:10px;right:10px;padding:4px 10px;border-radius:8px;background:rgba(225,29,72,0.92);color:#ffffff;font-size:16px;font-weight:800;}",
      ".xv-card.is-focused{transform:translateZ(0) scale(1.05);border-color:#34d399;box-shadow:0 12px 30px rgba(16,185,129,0.42);z-index:4;}",

      /* Live Channel Cards (4 per row inside 1792px) */
      ".xv-live-card{width:426px;height:142px;margin:0 22px 22px 0;border-radius:16px;background:rgba(15,23,42,0.9);border:3px solid rgba(148,163,184,0.14);padding:18px 20px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;cursor:pointer;transition:transform 140ms ease,border-color 140ms ease,box-shadow 140ms ease;}",
      ".xv-live-card.is-row-end{margin-right:0;}",
      ".xv-live-logo{width:104px;height:104px;border-radius:14px;background:#070a12;object-fit:contain;margin-right:20px;-webkit-flex-shrink:0;flex-shrink:0;padding:6px;box-sizing:border-box;}",
      ".xv-live-info{overflow:hidden;-webkit-flex:1;flex:1;}",
      ".xv-live-name{font-size:24px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:8px;}",
      ".xv-live-sub{font-size:18px;font-weight:700;color:#34d399;}",
      ".xv-live-card.is-focused{transform:translateZ(0) scale(1.04);border-color:#34d399;background:rgba(16,185,129,0.18);box-shadow:0 10px 28px rgba(16,185,129,0.42);z-index:4;}",

      /* Split-panel Filters layout (matches #screen-filter in Movies & Series) */
      ".xv-filter-layout{display:-webkit-flex;display:flex;height:100%;box-sizing:border-box;overflow:hidden;}",
      ".xv-filter-sidebar{width:360px;-webkit-flex-shrink:0;flex-shrink:0;background:rgba(13,20,36,0.92);border:1px solid rgba(148,163,184,0.16);border-radius:20px;margin-right:26px;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;overflow:hidden;box-sizing:border-box;}",
      ".xv-filter-sb-head{padding:20px 24px 16px 24px;border-bottom:1px solid rgba(148,163,184,0.14);font-size:21px;font-weight:800;color:#fcd34d;letter-spacing:0.3px;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-filter-sb-list{-webkit-flex:1;flex:1;overflow-y:auto;overflow-x:hidden;padding:12px 14px 20px 14px;box-sizing:border-box;}",
      ".xv-filter-sb-list::-webkit-scrollbar{width:6px;}",
      ".xv-filter-sb-list::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.28);border-radius:3px;}",
      ".xv-filter-opt{display:block;width:100%;text-align:left;padding:14px 18px;margin-bottom:8px;border-radius:12px;background:rgba(30,41,59,0.55);border:2px solid transparent;color:#cbd5e1;font-size:20px;font-weight:700;cursor:pointer;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform 130ms ease,background-color 130ms ease,border-color 130ms ease;}",
      ".xv-filter-opt.is-selected{background:rgba(244,63,94,0.2);border-color:rgba(244,63,94,0.65);color:#ffffff;box-shadow:inset 4px 0 0 #f43f5e;}",
      ".xv-filter-opt.is-focused{background:linear-gradient(135deg,#e11d48 0%,#f43f5e 100%);border-color:#fde047;color:#ffffff;transform:translateZ(0) scale(1.03);}",
      ".xv-filter-results{-webkit-flex:1;flex:1;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;overflow:hidden;box-sizing:border-box;}",
      ".xv-filter-res-head{padding:4px 6px 14px 6px;font-size:22px;font-weight:700;color:#cbd5e1;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-filter-res-head b{color:#fcd34d;}",
      ".xv-filter-res-scroll{-webkit-flex:1;flex:1;overflow-y:auto;overflow-x:hidden;padding:6px 6px 36px 6px;box-sizing:border-box;}",
      ".xv-filter-res-scroll::-webkit-scrollbar{width:8px;}",
      ".xv-filter-res-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.28);border-radius:4px;}",
      ".xv-fcard{width:326px;height:248px;margin:0 20px 22px 0;border-radius:16px;background:#0f172a;border:3px solid rgba(148,163,184,0.12);overflow:hidden;position:relative;box-sizing:border-box;cursor:pointer;transition:transform 140ms ease,border-color 140ms ease,box-shadow 140ms ease;}",
      ".xv-fcard.is-row-end{margin-right:0;}",
      ".xv-fcard.is-focused{transform:translateZ(0) scale(1.05);border-color:#fde047;box-shadow:0 12px 28px rgba(244,63,94,0.45);z-index:4;}",

      /* Internal +18 Live Channel Drawer Overlay (over playing video) */
      "#xe-vip-drawer{position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:99950;background:linear-gradient(90deg,rgba(6,9,18,0.94) 0%,rgba(6,9,18,0.82) 34%,rgba(6,9,18,0.15) 68%,rgba(6,9,18,0) 100%);display:none;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}",
      "#xe-vip-drawer.is-open{display:block;}",
      ".xv-drw-panel{position:absolute;left:0;top:0;width:580px;height:1080px;background:rgba(10,15,28,0.96);border-right:1px solid rgba(244,63,94,0.35);padding:38px 28px 34px 36px;box-sizing:border-box;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column;box-shadow:16px 0 60px rgba(0,0,0,0.75);}",
      ".xv-drw-head{margin-bottom:18px;padding-bottom:16px;border-bottom:1px solid rgba(148,163,184,0.18);-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-drw-title{font-size:30px;font-weight:800;color:#ffffff;margin-bottom:6px;}",
      ".xv-drw-sub{font-size:18px;color:#94a3b8;}",
      ".xv-drw-sub b{color:#38bdf8;}",
      ".xv-drw-list{-webkit-flex:1;flex:1;overflow-y:auto;overflow-x:hidden;padding-right:6px;}",
      ".xv-drw-list::-webkit-scrollbar{width:6px;}",
      ".xv-drw-list::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.32);border-radius:3px;}",
      ".xv-drw-row{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;padding:12px 16px;margin-bottom:10px;border-radius:14px;background:rgba(30,41,59,0.52);border:2px solid transparent;cursor:pointer;box-sizing:border-box;transition:transform 120ms ease,background-color 120ms ease,border-color 120ms ease;}",
      ".xv-drw-row.is-current{background:rgba(244,63,94,0.2);border-color:rgba(244,63,94,0.55);}",
      ".xv-drw-row.is-focused{background:linear-gradient(135deg,#e11d48 0%,#f43f5e 100%);border-color:#fde047;transform:translateZ(0) scale(1.03);}",
      ".xv-drw-num{width:46px;font-size:20px;font-weight:800;color:#fcd34d;-webkit-flex-shrink:0;flex-shrink:0;}",
      ".xv-drw-logo{width:54px;height:54px;border-radius:10px;background:#070a12;object-fit:contain;margin-right:16px;-webkit-flex-shrink:0;flex-shrink:0;padding:4px;box-sizing:border-box;}",
      ".xv-drw-name{font-size:22px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-flex:1;flex:1;}",
      ".xv-drw-now{font-size:15px;font-weight:800;color:#6ee7b7;margin-left:10px;-webkit-flex-shrink:0;flex-shrink:0;}",

      /* Load more & empty/loading states */
      ".xv-more-wrap{width:100%;text-align:center;padding:18px 0 10px 0;}",
      ".xv-empty{width:100%;text-align:center;padding:120px 40px;font-size:26px;color:#94a3b8;}"
    ].join("\n");
    var st = d.createElement("style");
    st.id = "xe-vip-styles";
    st.type = "text/css";
    st.textContent = css;
    (d.head || d.documentElement).appendChild(st);
  }

  function ensureRoot() {
    injectStyles();
    if (_rootEl && _rootEl.parentNode) return _rootEl;
    _rootEl = el("div", "");
    _rootEl.id = "xe-vip-root";
    var parent = d.getElementById("app") || d.body;
    parent.appendChild(_rootEl);
    _rootEl.addEventListener("click", function (ev) {
      var target = ev.target;
      while (target && target !== _rootEl) {
        if (target.classList && target.classList.contains("xv-focusable")) {
          setFocus(target);
          if (typeof target._activate === "function") target._activate();
          break;
        }
        target = target.parentNode;
      }
    });
    return _rootEl;
  }

  function getFocusableList() {
    if (!_rootEl) return [];
    var all = _rootEl.querySelectorAll(".xv-focusable");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      if (r.width > 1 && r.height > 1) out.push(all[i]);
    }
    return out;
  }

  function setFocus(node) {
    if (!node) return;
    if (_focusEl && _focusEl !== node) _focusEl.classList.remove("is-focused");
    _focusEl = node;
    _focusEl.classList.add("is-focused");
    try {
      var scrollContainers = [
        _rootEl ? _rootEl.querySelector(".xv-body") : null,
        _rootEl ? _rootEl.querySelector(".xv-filter-sb-list") : null,
        _rootEl ? _rootEl.querySelector(".xv-filter-res-scroll") : null
      ];
      for (var si = 0; si < scrollContainers.length; si++) {
        var box = scrollContainers[si];
        if (box && box.contains(node)) {
          var top = node.offsetTop;
          var h = node.offsetHeight;
          if (top < box.scrollTop + 20) box.scrollTop = Math.max(0, top - 24);
          else if (top + h > box.scrollTop + box.clientHeight - 20) {
            box.scrollTop = top + h - box.clientHeight + 28;
          }
        }
      }
    } catch (_) {}
  }

  function moveFocus(dir) {
    var list = getFocusableList();
    if (!list.length) return;
    if (!_focusEl || list.indexOf(_focusEl) === -1) {
      setFocus(list[0]);
      return;
    }
    var cur = _focusEl.getBoundingClientRect();
    var cx = cur.left + cur.width / 2;
    var cy = cur.top + cur.height / 2;
    var best = null;
    var bestScore = 1e12;
    for (var i = 0; i < list.length; i++) {
      var cand = list[i];
      if (cand === _focusEl) continue;
      var cr = cand.getBoundingClientRect();
      var tx = cr.left + cr.width / 2;
      var ty = cr.top + cr.height / 2;
      var dx = tx - cx;
      var dy = ty - cy;
      var primary = 0;
      var secondary = 0;
      var aligned = false;
      if (dir === "left") {
        if (dx >= -6) continue;
        primary = Math.max(0, cur.left - cr.right);
        secondary = Math.abs(dy);
        aligned = (cr.bottom > cur.top + 4 && cr.top < cur.bottom - 4);
      } else if (dir === "right") {
        if (dx <= 6) continue;
        primary = Math.max(0, cr.left - cur.right);
        secondary = Math.abs(dy);
        aligned = (cr.bottom > cur.top + 4 && cr.top < cur.bottom - 4);
      } else if (dir === "up") {
        if (dy >= -6) continue;
        primary = Math.max(0, cur.top - cr.bottom);
        secondary = Math.abs(dx);
        aligned = (cr.right > cur.left + 4 && cr.left < cur.right - 4);
      } else {
        if (dy <= 6) continue;
        primary = Math.max(0, cr.top - cur.bottom);
        secondary = Math.abs(dx);
        aligned = (cr.right > cur.left + 4 && cr.left < cur.right - 4);
      }
      var score = primary + secondary * 2.2 + (aligned ? 0 : 420);
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    if (best) setFocus(best);
  }

  function bridgeCall(method, params, cb) {
    if (w.XuperTizenBridge && typeof w.XuperTizenBridge.call === "function") {
      w.XuperTizenBridge.call(method, params || {}, cb);
    } else {
      cb(new Error("Puente no disponible"), null);
    }
  }

  function renderLockedGate(statusMsg) {
    var root = ensureRoot();
    clearEl(root);
    var sess = (w.XuperTgAuth && w.XuperTgAuth.getSession) ? w.XuperTgAuth.getSession() : null;
    var tgId = (sess && sess.id) ? String(sess.id) : "No vinculado";

    var wrap = el("div", "xv-gate");
    var card = el("div", "xv-gate-card");

    var left = el("div", "xv-gate-left");
    left.appendChild(el("div", "xv-gate-badge", "⭐ BENEFICIO EXCLUSIVO PARA DONADORES"));
    var gTitle = el("h1", "xv-gate-title");
    gTitle.innerHTML = 'Contenido <span class="xv-18-tag">+18</span>';
    left.appendChild(gTitle);
    left.appendChild(el("p", "xv-gate-desc", "Este espacio es un incentivo de agradecimiento exclusivo para donadores. Tu donación permite que Xuper Eclectic siga siendo gratuita para toda la comunidad y desbloquea este catálogo de forma permanente en tus televisores vinculados."));

    var perks = el("ul", "xv-gate-perks");
    var li1 = el("li", ""); li1.innerHTML = '<span class="xv-dot-rose">●</span><b>Películas +18</b> con portadas (más de 56,000 títulos)';
    var li2 = el("li", ""); li2.innerHTML = '<span class="xv-dot-cyan">●</span><b>TV En Vivo +18</b> (44 canales en directo)';
    var li3 = el("li", ""); li3.innerHTML = '<span class="xv-dot-violet">●</span><b>Anime +18</b> (+3,300 títulos) y <b>39 categorías</b> con filtros';
    perks.appendChild(li1);
    perks.appendChild(li2);
    perks.appendChild(li3);
    left.appendChild(perks);

    var idBox = el("div", "xv-gate-idbox");
    idBox.appendChild(el("div", "xv-gate-idlbl", "Tu ID de Telegram (envíalo al donar):"));
    idBox.appendChild(el("div", "xv-gate-idval", tgId));
    left.appendChild(idBox);

    var statusEl = el("div", "xv-gate-status", statusMsg || "");
    left.appendChild(statusEl);

    var actions = el("div", "xv-gate-actions");
    var btnVerify = el("button", "xv-btn xv-btn-primary xv-focusable", "⭐ Ya soy donador · Verificar");
    btnVerify._activate = function () {
      statusEl.textContent = "Verificando tu cuenta de donador en el servidor...";
      if (!w.XuperTgAuth || typeof w.XuperTgAuth.refreshSession !== "function") {
        statusEl.textContent = "No se pudo verificar la sesión en este momento.";
        return;
      }
      w.XuperTgAuth.refreshSession(function (err, info) {
        if (!_active) return;
        if (info && info.revoked) {
          statusEl.textContent = info.reason || "Tu sesión fue cerrada. Vuelve a vincular tu TV.";
          return;
        }
        if (info && info.premium) {
          renderUnlockedShell();
          return;
        }
        if (err) {
          statusEl.textContent = "Error de conexión al verificar. Intenta de nuevo.";
        } else {
          statusEl.textContent = "Tu ID (" + tgId + ") aún no figura como donador activo en este televisor.";
        }
      });
    };

    var btnBack = el("button", "xv-btn xv-btn-secondary xv-focusable", "Volver");
    btnBack._activate = function () { close(); };

    actions.appendChild(btnVerify);
    actions.appendChild(btnBack);
    left.appendChild(actions);

    var right = el("div", "xv-gate-right");
    var qrWrap = el("div", "xv-qr-wrap");
    try {
      if (w.XuperTgAuth && typeof w.XuperTgAuth.createQrSvgMarkup === "function") {
        qrWrap.innerHTML = w.XuperTgAuth.createQrSvgMarkup(DONATE_BOT_URL, 7);
      } else {
        qrWrap.textContent = DONATE_BOT_HANDLE;
      }
    } catch (_) {
      qrWrap.textContent = DONATE_BOT_HANDLE;
    }
    right.appendChild(qrWrap);
    right.appendChild(el("div", "xv-qr-handle", DONATE_BOT_HANDLE));
    right.appendChild(el("div", "xv-qr-hint", "Escanea el QR con tu celular para apoyar el proyecto y activar tu acceso permanente en tus TVs vinculadas."));

    card.appendChild(left);
    card.appendChild(right);
    wrap.appendChild(card);
    root.appendChild(wrap);
    setFocus(btnVerify);
  }

  function renderUnlockedShell() {
    var root = ensureRoot();
    clearEl(root);

    var shell = el("div", "xv-shell");
    var header = el("div", "xv-header");

    var brand = el("div", "xv-brand");
    brand.appendChild(el("span", "xv-brand-title", "Contenido"));
    brand.appendChild(el("span", "xv-brand-18", "+18"));
    brand.appendChild(el("span", "xv-brand-vip", "⭐ Donador"));
    header.appendChild(brand);

    var tabsWrap = el("div", "xv-tabs");
    var tabDefs = [
      { id: "movies", label: "Películas +18" },
      { id: "live", label: "TV En Vivo +18" },
      { id: "anime", label: "Anime +18" },
      { id: "filters", label: "Filtros" }
    ];
    var tabBtns = {};
    for (var i = 0; i < tabDefs.length; i++) {
      (function (td) {
        var tb = el("button", "xv-tab xv-focusable" + (_activeTab === td.id ? " is-selected" : ""), td.label);
        tb._tabId = td.id;
        tb._activate = function () {
          selectTab(td.id, true);
        };
        tabBtns[td.id] = tb;
        tabsWrap.appendChild(tb);
      })(tabDefs[i]);
    }
    header.appendChild(tabsWrap);

    var exitBtn = el("button", "xv-exit-btn xv-focusable", "✕ Salir a Xuper");
    exitBtn._activate = function () { close(); };
    header.appendChild(exitBtn);

    var subbar = el("div", "xv-subbar");
    subbar.id = "xv-subbar";

    var body = el("div", "xv-body");
    body.id = "xv-body";

    shell.appendChild(header);
    shell.appendChild(subbar);
    shell.appendChild(body);
    root.appendChild(shell);

    selectTab(_activeTab, false);
    if (tabBtns[_activeTab]) setFocus(tabBtns[_activeTab]);
  }

  function updateTabHeaderSelection() {
    if (!_rootEl) return;
    var tabs = _rootEl.querySelectorAll(".xv-tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("is-selected", tabs[i]._tabId === _activeTab);
    }
  }

  function selectTab(tabId, focusContent) {
    _activeTab = tabId || "movies";
    updateTabHeaderSelection();
    var subbar = d.getElementById("xv-subbar");
    var body = d.getElementById("xv-body");
    clearEl(subbar);
    clearEl(body);

    if (_activeTab === "movies") {
      if (_state.movies.items.length) {
        renderVodGrid(_state.movies, "Películas +18 · Recientes", function () { loadVodPage("movies", COL_MOVIES, false); }, focusContent);
      } else {
        body.appendChild(el("div", "xv-empty", "Cargando Películas +18..."));
        loadVodPage("movies", COL_MOVIES, focusContent);
      }
      return;
    }

    if (_activeTab === "anime") {
      if (_state.anime.items.length) {
        renderVodGrid(_state.anime, "Anime +18", function () { loadVodPage("anime", COL_ANIME, false); }, focusContent);
      } else {
        body.appendChild(el("div", "xv-empty", "Cargando Anime +18..."));
        loadVodPage("anime", COL_ANIME, focusContent);
      }
      return;
    }

    if (_activeTab === "live") {
      if (_state.live.loaded) {
        renderLiveGrid(focusContent);
      } else {
        body.appendChild(el("div", "xv-empty", "Cargando canales TV En Vivo +18..."));
        loadLiveChannels(focusContent);
      }
      return;
    }

    if (_activeTab === "filters") {
      renderFiltersTab(focusContent);
    }
  }

  function loadVodPage(bucketKey, columnId, focusFirst) {
    var st = _state[bucketKey];
    if (!st || st.loading) return;
    st.loading = true;
    var nextPage = (st.page || 0) + 1;
    bridgeCall("vipAdultShelf", { columnId: columnId, pageNum: nextPage, pageSize: 30 }, function (err, res) {
      st.loading = false;
      if (!_active) return;
      if (!err && res && res.returnValue && Array.isArray(res.items)) {
        st.page = nextPage;
        st.total = Number(res.totalSize || st.total || res.items.length);
        st.hasMore = !!res.hasMore;
        for (var i = 0; i < res.items.length; i++) st.items.push(res.items[i]);
      }
      if (_activeTab === bucketKey) {
        var titleLbl = bucketKey === "movies" ? "Películas +18 · Recientes" : "Anime +18";
        renderVodGrid(st, titleLbl, function () { loadVodPage(bucketKey, columnId, false); }, focusFirst);
      } else if (_activeTab === "filters" && bucketKey === "filters") {
        renderFilterResults(focusFirst);
      }
    });
  }

  function renderVodGrid(st, label, onLoadMore, focusFirst) {
    var subbar = d.getElementById("xv-subbar");
    var body = d.getElementById("xv-body");
    if (!body) return;
    if (_activeTab !== "filters" && subbar) {
      clearEl(subbar);
      var meta = el("div", "xv-section-meta", "");
      meta.innerHTML = label + " · <b>" + (st.total || st.items.length) + "</b> títulos disponibles";
      subbar.appendChild(meta);
    }
    var prevScroll = body.scrollTop;
    clearEl(body);

    if (!st.items.length) {
      body.appendChild(el("div", "xv-empty", "No se pudieron cargar títulos en esta sección. Intenta de nuevo."));
      return;
    }

    var grid = el("div", "xv-grid");
    var firstCard = null;
    for (var i = 0; i < st.items.length; i++) {
      (function (item, idx) {
        var isEnd = ((idx + 1) % 5 === 0);
        var card = el("div", "xv-card xv-focusable" + (isEnd ? " is-row-end" : ""));
        var img = d.createElement("img");
        img.className = "xv-card-img";
        img.alt = "";
        img.src = normImg(item.poster || item.landscape) || "media/ui/common/bg_placehoder_vertical.png";
        img.onerror = function () {
          if (this._fbDone) return;
          this._fbDone = true;
          this.src = "media/ui/common/bg_placehoder_vertical.png";
        };
        card.appendChild(img);
        card.appendChild(el("div", "xv-card-tag", "+18"));
        card.appendChild(el("div", "xv-card-title", item.title || "Video +18"));
        card._activate = function () {
          launchVipVod(item);
        };
        if (!firstCard) firstCard = card;
        grid.appendChild(card);
      })(st.items[i], i);
    }
    body.appendChild(grid);

    if (st.hasMore) {
      var moreWrap = el("div", "xv-more-wrap");
      var moreBtn = el("button", "xv-btn xv-btn-secondary xv-focusable", st.loading ? "Cargando..." : "Cargar más títulos (" + st.items.length + " cargados)");
      moreBtn._activate = function () {
        moreBtn.textContent = "Cargando más...";
        onLoadMore();
      };
      moreWrap.appendChild(moreBtn);
      body.appendChild(moreWrap);
    }
    body.scrollTop = prevScroll;
    if (focusFirst && firstCard) setFocus(firstCard);
  }

  function loadLiveChannels(focusFirst) {
    if (_state.live.loading) return;
    _state.live.loading = true;
    bridgeCall("vipAdultLive", {}, function (err, res) {
      _state.live.loading = false;
      _state.live.loaded = true;
      if (!err && res && res.returnValue && Array.isArray(res.channels)) {
        _state.live.items = res.channels;
      }
      if (_active && _activeTab === "live") {
        renderLiveGrid(focusFirst);
      }
    });
  }

  function renderLiveGrid(focusFirst) {
    var subbar = d.getElementById("xv-subbar");
    var body = d.getElementById("xv-body");
    if (!body) return;
    if (subbar) {
      clearEl(subbar);
      var meta = el("div", "xv-section-meta", "");
      meta.innerHTML = "TV En Vivo +18 · <b>" + _state.live.items.length + "</b> canales en directo";
      subbar.appendChild(meta);
    }
    clearEl(body);
    if (!_state.live.items.length) {
      body.appendChild(el("div", "xv-empty", "No hay canales +18 disponibles en este momento."));
      return;
    }
    var grid = el("div", "xv-grid");
    var firstCard = null;
    for (var i = 0; i < _state.live.items.length; i++) {
      (function (ch, idx) {
        var isEnd = ((idx + 1) % 4 === 0);
        var card = el("div", "xv-live-card xv-focusable" + (isEnd ? " is-row-end" : ""));
        var logo = d.createElement("img");
        logo.className = "xv-live-logo";
        logo.alt = "";
        logo.src = normImg(ch.logo) || "icon.png";
        logo.onerror = function () {
          if (this._fbDone) return;
          this._fbDone = true;
          this.src = "icon.png";
        };
        card.appendChild(logo);
        var info = el("div", "xv-live-info");
        info.appendChild(el("div", "xv-live-name", ch.name || "Canal +18"));
        info.appendChild(el("div", "xv-live-sub", "● EN VIVO · +18"));
        card.appendChild(info);
        card._activate = function () {
          launchVipLive(ch, _state.live.items, idx);
        };
        if (!firstCard) firstCard = card;
        grid.appendChild(card);
      })(_state.live.items[i], i);
    }
    body.appendChild(grid);
    if (focusFirst && firstCard) setFocus(firstCard);
  }

  function renderFilterResults(focusFirst) {
    var head = d.getElementById("xv-filter-res-head");
    var scroll = d.getElementById("xv-filter-res-scroll");
    if (!scroll) return;
    var st = _state.filters;
    if (head) {
      head.innerHTML = "Categoría: <b>" + _activeFilterName + "</b> · <b>" + (st.total || st.items.length) + "</b> títulos";
    }
    var prevScroll = scroll.scrollTop;
    clearEl(scroll);
    if (!st.items.length) {
      scroll.appendChild(el("div", "xv-empty", st.loading ? ("Cargando " + _activeFilterName + "...") : "No hay títulos disponibles en esta categoría."));
      return;
    }
    var grid = el("div", "xv-grid");
    var firstCard = null;
    for (var i = 0; i < st.items.length; i++) {
      (function (item, idx) {
        var isEnd = ((idx + 1) % 4 === 0);
        var card = el("div", "xv-fcard xv-focusable" + (isEnd ? " is-row-end" : ""));
        var img = d.createElement("img");
        img.className = "xv-card-img";
        img.alt = "";
        img.src = normImg(item.poster || item.landscape) || "media/ui/common/bg_placehoder_vertical.png";
        img.onerror = function () {
          if (this._fbDone) return;
          this._fbDone = true;
          this.src = "media/ui/common/bg_placehoder_vertical.png";
        };
        card.appendChild(img);
        card.appendChild(el("div", "xv-card-tag", "+18"));
        card.appendChild(el("div", "xv-card-title", item.title || "Video +18"));
        card._activate = function () {
          launchVipVod(item);
        };
        if (!firstCard) firstCard = card;
        grid.appendChild(card);
      })(st.items[i], i);
    }
    scroll.appendChild(grid);
    if (st.hasMore) {
      var moreWrap = el("div", "xv-more-wrap");
      var moreBtn = el("button", "xv-btn xv-btn-secondary xv-focusable", st.loading ? "Cargando..." : "Cargar más (" + st.items.length + " cargados)");
      moreBtn._activate = function () {
        moreBtn.textContent = "Cargando más...";
        loadVodPage("filters", _activeFilterId, false);
      };
      moreWrap.appendChild(moreBtn);
      scroll.appendChild(moreWrap);
    }
    scroll.scrollTop = prevScroll;
    if (focusFirst && firstCard) setFocus(firstCard);
  }

  function renderFiltersTab(focusFirst) {
    var subbar = d.getElementById("xv-subbar");
    var body = d.getElementById("xv-body");
    if (!subbar || !body) return;
    clearEl(subbar);
    clearEl(body);

    function buildSplit(cats) {
      clearEl(body);
      var layout = el("div", "xv-filter-layout");

      var sidebar = el("div", "xv-filter-sidebar");
      sidebar.appendChild(el("div", "xv-filter-sb-head", "Filtros +18 (" + cats.length + ")"));
      var sbList = el("div", "xv-filter-sb-list");
      var activeOpt = null;
      for (var i = 0; i < cats.length; i++) {
        (function (cat) {
          var isSel = Number(cat.id) === Number(_activeFilterId);
          var btn = el("button", "xv-filter-opt xv-focusable" + (isSel ? " is-selected" : ""), cat.name);
          btn._catId = Number(cat.id);
          btn._activate = function () {
            _activeFilterId = Number(cat.id);
            _activeFilterName = cat.name;
            _state.filters.items = [];
            _state.filters.page = 0;
            _state.filters.hasMore = true;
            _state.filters.total = 0;
            _state.filters.colId = _activeFilterId;
            var allOpts = sbList.querySelectorAll(".xv-filter-opt");
            for (var k = 0; k < allOpts.length; k++) {
              allOpts[k].classList.toggle("is-selected", allOpts[k]._catId === _activeFilterId);
            }
            var resScroll = d.getElementById("xv-filter-res-scroll");
            var resHead = d.getElementById("xv-filter-res-head");
            if (resHead) resHead.innerHTML = "Categoría: <b>" + _activeFilterName + "</b>";
            if (resScroll) {
              clearEl(resScroll);
              resScroll.appendChild(el("div", "xv-empty", "Cargando " + cat.name + "..."));
            }
            loadVodPage("filters", _activeFilterId, false);
          };
          if (isSel) activeOpt = btn;
          sbList.appendChild(btn);
        })(cats[i]);
      }
      sidebar.appendChild(sbList);

      var resCol = el("div", "xv-filter-results");
      var resHead = el("div", "xv-filter-res-head");
      resHead.id = "xv-filter-res-head";
      resHead.innerHTML = "Categoría: <b>" + _activeFilterName + "</b>";
      var resScroll = el("div", "xv-filter-res-scroll");
      resScroll.id = "xv-filter-res-scroll";
      resCol.appendChild(resHead);
      resCol.appendChild(resScroll);

      layout.appendChild(sidebar);
      layout.appendChild(resCol);
      body.appendChild(layout);

      if (focusFirst && activeOpt) setFocus(activeOpt);
    }

    if (_state.filters.catsLoaded && _state.filters.cats.length) {
      buildSplit(_state.filters.cats);
      if (_state.filters.items.length && Number(_state.filters.colId) === Number(_activeFilterId)) {
        renderFilterResults(false);
      } else {
        var rs = d.getElementById("xv-filter-res-scroll");
        if (rs) rs.appendChild(el("div", "xv-empty", "Cargando " + _activeFilterName + "..."));
        loadVodPage("filters", _activeFilterId, false);
      }
      return;
    }

    body.appendChild(el("div", "xv-empty", "Cargando las categorías +18..."));
    bridgeCall("vipAdultCategories", {}, function (err, res) {
      if (!_active || _activeTab !== "filters") return;
      var cats = (!err && res && res.returnValue && Array.isArray(res.categories)) ? res.categories : [];
      _state.filters.cats = cats;
      _state.filters.catsLoaded = true;
      if (cats.length) {
        _activeFilterId = Number(cats[0].id);
        _activeFilterName = cats[0].name;
        _state.filters.colId = _activeFilterId;
        buildSplit(cats);
        var rs2 = d.getElementById("xv-filter-res-scroll");
        if (rs2) rs2.appendChild(el("div", "xv-empty", "Cargando " + _activeFilterName + "..."));
        loadVodPage("filters", _activeFilterId, false);
      } else {
        clearEl(body);
        body.appendChild(el("div", "xv-empty", "No se pudieron cargar las categorías en este momento."));
      }
    });
  }

  function launchVipVod(item) {
    if (!w.__xuper || typeof w.__xuper.playVipVod !== "function") return;
    _pausedForPlayer = true;
    _active = false;
    if (_rootEl) _rootEl.classList.remove("is-open");
    w.__xuper.playVipVod(item);
  }

  function launchVipLive(ch, list, idx) {
    if (!w.__xuper || typeof w.__xuper.playVipLive !== "function") return;
    _pausedForPlayer = true;
    _active = false;
    if (_rootEl) _rootEl.classList.remove("is-open");
    w.__xuper.playVipLive(ch, list || _state.live.items, typeof idx === "number" ? idx : 0);
  }

  /* ========================================================================
   * INTERNAL +18 LIVE CHANNEL DRAWER (while playing a +18 channel fullscreen)
   * ======================================================================== */
  var _drawerOpen = false;
  var _drawerEl = null;
  var _drawerRows = [];
  var _drawerFocusIdx = 0;

  function ensureDrawer() {
    injectStyles();
    if (_drawerEl && _drawerEl.parentNode) return _drawerEl;
    _drawerEl = el("div", "");
    _drawerEl.id = "xe-vip-drawer";
    var parent = d.getElementById("app") || d.body;
    parent.appendChild(_drawerEl);
    return _drawerEl;
  }

  function setDrawerFocus(idx) {
    if (!_drawerRows.length) return;
    var clamped = Math.max(0, Math.min(_drawerRows.length - 1, idx));
    if (_drawerRows[_drawerFocusIdx]) _drawerRows[_drawerFocusIdx].classList.remove("is-focused");
    _drawerFocusIdx = clamped;
    var row = _drawerRows[_drawerFocusIdx];
    if (row) {
      row.classList.add("is-focused");
      try {
        var listEl = _drawerEl ? _drawerEl.querySelector(".xv-drw-list") : null;
        if (listEl) {
          var top = row.offsetTop;
          var h = row.offsetHeight;
          if (top < listEl.scrollTop + 16) listEl.scrollTop = Math.max(0, top - 20);
          else if (top + h > listEl.scrollTop + listEl.clientHeight - 16) {
            listEl.scrollTop = top + h - listEl.clientHeight + 24;
          }
        }
      } catch (_) {}
    }
  }

  function openLiveDrawer(channels, currentIdx) {
    var list = Array.isArray(channels) && channels.length ? channels : _state.live.items;
    if (!list || !list.length) return;
    var drw = ensureDrawer();
    clearEl(drw);
    _drawerRows = [];
    _drawerOpen = true;
    _lastBackGuardTs = Date.now();

    var panel = el("div", "xv-drw-panel");
    var head = el("div", "xv-drw-head");
    head.appendChild(el("div", "xv-drw-title", "TV En Vivo +18"));
    var sub = el("div", "xv-drw-sub");
    sub.innerHTML = "<b>" + list.length + " canales</b> · ↑↓ Navegar · OK Sintonizar · Atrás Cerrar";
    head.appendChild(sub);
    panel.appendChild(head);

    var listBox = el("div", "xv-drw-list");
    var curI = Math.max(0, Math.min(list.length - 1, Number(currentIdx) || 0));
    for (var i = 0; i < list.length; i++) {
      (function (ch, idx) {
        var row = el("div", "xv-drw-row" + (idx === curI ? " is-current" : ""));
        row.appendChild(el("div", "xv-drw-num", (idx + 1 < 10 ? "0" : "") + (idx + 1)));
        var logo = d.createElement("img");
        logo.className = "xv-drw-logo";
        logo.alt = "";
        logo.src = normImg(ch.logo) || "icon.png";
        logo.onerror = function () { if (!this._fbDone) { this._fbDone = true; this.src = "icon.png"; } };
        row.appendChild(logo);
        row.appendChild(el("div", "xv-drw-name", ch.name || ("Canal " + (idx + 1))));
        if (idx === curI) row.appendChild(el("div", "xv-drw-now", "▶ EN VIVO"));
        row.onclick = function () {
          closeLiveDrawer();
          if (w.__xuper && typeof w.__xuper.tuneVipLiveIndex === "function") {
            w.__xuper.tuneVipLiveIndex(idx);
          }
        };
        row._idx = idx;
        _drawerRows.push(row);
        listBox.appendChild(row);
      })(list[i], i);
    }
    panel.appendChild(listBox);
    drw.appendChild(panel);
    drw.classList.add("is-open");
    _drawerFocusIdx = curI;
    setDrawerFocus(curI);
  }

  function closeLiveDrawer() {
    _drawerOpen = false;
    _lastBackGuardTs = Date.now();
    if (_drawerEl) _drawerEl.classList.remove("is-open");
  }

  function open() {
    _savedMainFocus = (w.__xuper && w.__xuper.state && w.__xuper.state.focus) || null;
    _pausedForPlayer = false;
    _lastBackGuardTs = Date.now();
    _active = true;
    var root = ensureRoot();
    root.classList.add("is-open");

    var isPrem = !!(w.XuperTgAuth && typeof w.XuperTgAuth.isPremium === "function" && w.XuperTgAuth.isPremium());
    if (isPrem) {
      renderUnlockedShell();
    } else {
      renderLockedGate("");
    }

    // Verificación silenciosa en tiempo real contra gate.xupereclectic.xyz (valida ID + TV conectada)
    if (w.XuperTgAuth && typeof w.XuperTgAuth.refreshSession === "function") {
      w.XuperTgAuth.refreshSession(function (err, info) {
        if (!_active || _pausedForPlayer) return;
        if (info && info.revoked) {
          renderLockedGate(info.reason || "Tu sesión fue cerrada o esta TV fue desvinculada.");
          return;
        }
        if (info && typeof info.premium === "boolean") {
          if (info.premium && !isPrem) {
            renderUnlockedShell();
          } else if (!info.premium && isPrem) {
            renderLockedGate("Tu acceso Premium fue desactivado en el servidor.");
          }
        }
      });
    }
  }

  function close() {
    if (_drawerOpen) closeLiveDrawer();
    _active = false;
    _pausedForPlayer = false;
    if (_rootEl) _rootEl.classList.remove("is-open");
    if (w.__xuper && typeof w.__xuper.focus === "function") {
      var backTarget = _savedMainFocus || d.querySelector(".xv-cr-open-btn");
      if (backTarget) w.__xuper.focus(backTarget);
    }
  }

  function resumeFromPlayer() {
    if (_drawerOpen) closeLiveDrawer();
    if (!_pausedForPlayer) return;
    _pausedForPlayer = false;
    _lastBackGuardTs = Date.now();
    _active = true;
    if (_rootEl) _rootEl.classList.add("is-open");
    if (_focusEl && _rootEl && _rootEl.contains(_focusEl)) {
      setFocus(_focusEl);
    } else {
      var list = getFocusableList();
      if (list.length) setFocus(list[0]);
    }
  }

  function handleKey(e) {
    if (!_active && !_drawerOpen) return false;
    var code = e.keyCode || e.which;
    var key = e.key || "";
    if (!code && key) {
      if (key === "ArrowLeft") code = 37;
      else if (key === "ArrowUp") code = 38;
      else if (key === "ArrowRight") code = 39;
      else if (key === "ArrowDown") code = 40;
      else if (key === "Enter") code = 13;
    }

    if (_drawerOpen) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (e.type === "keyup") return true;
      if (code === 461 || code === 10009 || code === 27 || code === 8 || code === 39 || key === "Back" || key === "GoBack" || key === "Escape") {
        var nowD = Date.now();
        if (nowD - _lastBackGuardTs < 350) return true;
        _lastBackGuardTs = nowD;
        closeLiveDrawer();
        return true;
      }
      if (code === 38 || code === 427) {
        setDrawerFocus(_drawerFocusIdx - 1);
        return true;
      }
      if (code === 40 || code === 428) {
        setDrawerFocus(_drawerFocusIdx + 1);
        return true;
      }
      if (code === 13) {
        var row = _drawerRows[_drawerFocusIdx];
        if (row && typeof row.onclick === "function") row.onclick();
        return true;
      }
      return true;
    }

    if (code === 461 || code === 10009 || code === 27 || code === 8 || key === "Back" || key === "GoBack" || key === "Escape") {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (e.type === "keyup") return true;
      var nowTs = Date.now();
      if (nowTs - _lastBackGuardTs < 450) return true;
      _lastBackGuardTs = nowTs;
      close();
      return true;
    }
    if (code === 37) { if (e.preventDefault) e.preventDefault(); moveFocus("left"); return true; }
    if (code === 38) { if (e.preventDefault) e.preventDefault(); moveFocus("up"); return true; }
    if (code === 39) { if (e.preventDefault) e.preventDefault(); moveFocus("right"); return true; }
    if (code === 40) { if (e.preventDefault) e.preventDefault(); moveFocus("down"); return true; }
    if (code === 13) {
      if (e.preventDefault) e.preventDefault();
      if (_focusEl && typeof _focusEl._activate === "function") _focusEl._activate();
      return true;
    }
    return false;
  }

  // Inyectar estilos del botón +18 en la barra superior apenas cargue el módulo
  try {
    injectStyles();
  } catch (_) {}

  w.XuperVip = {
    open: open,
    close: close,
    resumeFromPlayer: resumeFromPlayer,
    openLiveDrawer: openLiveDrawer,
    closeLiveDrawer: closeLiveDrawer,
    isActive: function () { return _active || _drawerOpen; },
    handleKey: handleKey
  };
})(typeof globalThis !== "undefined" ? globalThis : window, document);
