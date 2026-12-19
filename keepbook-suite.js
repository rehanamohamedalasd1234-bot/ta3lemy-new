/* ميزات مختارة مستوحاة من قائمة «كيب بوك» ومكيّفة لمنصة الأستاذ حافظ التعليمية:
 * 1) القائمة الشاملة المنسّقة (سريعة وجميلة)
 * 2) تخصيص المظهر والألوان والخط العربي وحجم النص
 * 3) وضع الهدوء والتركيز + مؤقت المذاكرة الذكي (بومودورو)
 * 4) المحفوظات والمفضلة (ملاحظات دراسية + قنوات مفضلة)
 * 5) بطاقة الدعوة وكود QR ومشاركة المنصة
 * 6) إعدادات الأصوات والتنبيهات
 */
(function () {
  'use strict';

  var THEME_KEY = 'ta3lemy_kb_theme_v1';
  var QUIET_KEY = 'ta3lemy_kb_quiet_v1';
  var NOTES_KEY = 'ta3lemy_kb_notes_v1';
  var FAV_TV_KEY = 'ta3lemy_kb_fav_tv_v1';
  var SAVED_NEWS_KEY = 'ta3lemy_kb_saved_news_v1';
  var SOUND_KEY = 'ta3lemy_kb_sound_v1';
  var STYLE_ID = 'hafezKbSuiteStyles';
  var APP_URL = 'https://rehanamohamedalasd1234-bot.github.io/ta3lemy-new/';

  var THEMES = [
    { id: 'emerald', name: 'زمردي حافظ', primary: '#2E7D32', light: '#4CAF50', dark: '#1B5E20', soft: '#A5D6A7', pale: '#E8F5E9' },
    { id: 'cobalt', name: 'أزرق ملكي', primary: '#1D4ED8', light: '#3B82F6', dark: '#1E3A8A', soft: '#93C5FD', pale: '#EFF6FF' },
    { id: 'sky', name: 'سماوي هادئ', primary: '#0284C7', light: '#38BDF8', dark: '#075985', soft: '#7DD3FC', pale: '#F0F9FF' },
    { id: 'cyan', name: 'فيروزي محيطي', primary: '#0891B2', light: '#06B6D4', dark: '#155E75', soft: '#67E8F9', pale: '#ECFEFF' },
    { id: 'teal', name: 'تركواز هادئ', primary: '#0D9488', light: '#14B8A6', dark: '#115E59', soft: '#5EEAD4', pale: '#F0FDFA' },
    { id: 'lime', name: 'أخضر ليموني', primary: '#4D7C0F', light: '#84CC16', dark: '#365314', soft: '#BEF264', pale: '#F7FEE7' },
    { id: 'amber', name: 'ذهبي أزهري', primary: '#B45309', light: '#D97706', dark: '#78350F', soft: '#FCD34D', pale: '#FFFBEB' },
    { id: 'orange', name: 'برتقالي دافئ', primary: '#C2410C', light: '#EA580C', dark: '#7C2D12', soft: '#FDBA74', pale: '#FFF7ED' },
    { id: 'crimson', name: 'أحمر قرمزي', primary: '#B91C1C', light: '#DC2626', dark: '#7F1D1D', soft: '#FCA5A5', pale: '#FEF2F2' },
    { id: 'wine', name: 'عنابي ملكي', primary: '#9F1239', light: '#E11D48', dark: '#881337', soft: '#FDA4AF', pale: '#FFF1F2' },
    { id: 'rose', name: 'وردي ناعم', primary: '#BE123C', light: '#FB7185', dark: '#881337', soft: '#FECDD3', pale: '#FFF1F2' },
    { id: 'fuchsia', name: 'فوشيا عصري', primary: '#A21CAF', light: '#D946EF', dark: '#701A75', soft: '#F0ABFC', pale: '#FDF4FF' },
    { id: 'violet', name: 'بنفسجي ملكي', primary: '#7C3AED', light: '#8B5CF6', dark: '#5B21B6', soft: '#C4B5FD', pale: '#F5F3FF' },
    { id: 'indigo', name: 'نيلي عميق', primary: '#4338CA', light: '#6366F1', dark: '#312E81', soft: '#A5B4FC', pale: '#EEF2FF' },
    { id: 'coffee', name: 'بني دافئ', primary: '#78350F', light: '#92400E', dark: '#451A03', soft: '#FDE68A', pale: '#FEF3C7' },
    { id: 'slate', name: 'فحمي أنيق', primary: '#334155', light: '#475569', dark: '#0F172A', soft: '#CBD5E1', pale: '#F1F5F9' }
  ];

  var COVER_STYLES = [
    { id: 'classic', label: 'كلاسيكي هادئ', icon: '🤍', hint: 'خلفية مريحة وهادئة بألوان محايدة' },
    { id: 'tinted', label: 'كافر ملوّن', icon: '🎨', hint: 'لمسة لونية ناعمة على كامل المنصة' },
    { id: 'vibrant', label: 'كافر مشبع', icon: '✨', hint: 'حضور قوي للون في الهيدر والبطاقات' }
  ];

  var FONTS = [
    { id: 'Cairo', label: 'القاهرة (Cairo)', family: "'Cairo','Segoe UI',Tahoma,sans-serif" },
    { id: 'Tajawal', label: 'تجوّل (Tajawal)', family: "'Tajawal','Cairo',sans-serif", google: 'Tajawal:wght@400;500;700;800' },
    { id: 'IBM Plex Sans Arabic', label: 'عصري واضح (IBM Plex)', family: "'IBM Plex Sans Arabic','Cairo',sans-serif", google: 'IBM+Plex+Sans+Arabic:wght@400;500;600;700' },
    { id: 'Noto Kufi Arabic', label: 'كوفي أنيق (Noto Kufi)', family: "'Noto Kufi Arabic','Cairo',sans-serif", google: 'Noto+Kufi+Arabic:wght@400;600;700' },
    { id: 'Amiri', label: 'تراثي أصيل (Amiri)', family: "'Amiri','Cairo',serif", google: 'Amiri:wght@400;700' }
  ];

  var pomoState = {
    focusMin: 25,
    breakMin: 5,
    remainingSec: 25 * 60,
    phase: 'focus',
    running: false,
    timerId: null
  };

  function notify(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
    else console.log('[kb-suite]', msg);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function getThemeState() {
    var def = { themeId: 'emerald', customHex: '', coverStyle: 'classic', fontId: 'Cairo', scale: 100 };
    var saved = readJson(THEME_KEY, def);
    var merged = Object.assign({}, def, saved || {});
    if (['classic', 'tinted', 'vibrant'].indexOf(merged.coverStyle) === -1) merged.coverStyle = 'classic';
    return merged;
  }

  function getQuietState() {
    var def = { enabled: false, scheduleEnabled: false, start: '22:00', end: '07:00' };
    return Object.assign({}, def, readJson(QUIET_KEY, def) || {});
  }

  function getSoundState() {
    var def = { enabled: true, volume: 0.55 };
    return Object.assign({}, def, readJson(SOUND_KEY, def) || {});
  }

  function isQuietModeActive() {
    var q = getQuietState();
    if (q.enabled) return true;
    if (!q.scheduleEnabled) return false;
    try {
      var now = new Date();
      var mins = now.getHours() * 60 + now.getMinutes();
      var sp = String(q.start || '22:00').split(':');
      var ep = String(q.end || '07:00').split(':');
      var sMin = (Number(sp[0]) || 0) * 60 + (Number(sp[1]) || 0);
      var eMin = (Number(ep[0]) || 0) * 60 + (Number(ep[1]) || 0);
      if (sMin <= eMin) return mins >= sMin && mins < eMin;
      return mins >= sMin || mins < eMin;
    } catch (_) { return false; }
  }

  function playGentleTone(type) {
    if (isQuietModeActive()) return;
    var s = getSoundState();
    if (!s.enabled) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var notes = type === 'finish' ? [523.25, 659.25, 783.99] : [587.33, 880];
      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        var t0 = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.04, Math.min(0.25, (s.volume || 0.5) * 0.25)), t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      });
    } catch (_) {}
  }

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length !== 6) return { r: 46, g: 125, b: 50 };
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function mixHex(hex, targetHex, ratio) {
    var a = hexToRgb(hex);
    var b = hexToRgb(targetHex);
    var mix = function (x, y) { return Math.max(0, Math.min(255, Math.round(x * (1 - ratio) + y * ratio))); };
    var toH = function (n) { return n.toString(16).padStart(2, '0'); };
    return '#' + toH(mix(a.r, b.r)) + toH(mix(a.g, b.g)) + toH(mix(a.b, b.b));
  }

  function ensureFontLoaded(fontObj) {
    if (!fontObj || !fontObj.google) return;
    var linkId = 'kb-font-' + fontObj.id.replace(/\s+/g, '-').toLowerCase();
    if (document.getElementById(linkId)) return;
    var link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + fontObj.google + '&display=swap';
    document.head.appendChild(link);
  }

  function resolvePalette(state) {
    var preset = THEMES.find(function (t) { return t.id === state.themeId; }) || THEMES[0];
    var primary = state.customHex && /^#[0-9a-f]{6}$/i.test(state.customHex) ? state.customHex : preset.primary;
    var light = state.customHex ? mixHex(primary, '#FFFFFF', 0.22) : preset.light;
    var dark = state.customHex ? mixHex(primary, '#000000', 0.25) : preset.dark;
    var soft = state.customHex ? mixHex(primary, '#FFFFFF', 0.62) : preset.soft;
    var pale = state.customHex ? mixHex(primary, '#FFFFFF', 0.90) : preset.pale;
    var coverStyle = ['classic', 'tinted', 'vibrant'].indexOf(state.coverStyle) >= 0 ? state.coverStyle : 'classic';
    var isDark = !!(document.body && document.body.classList && document.body.classList.contains('dark-mode'));

    var canvas, card, border, headerBg;
    if (isDark) {
      if (coverStyle === 'vibrant') {
        canvas = mixHex(primary, '#090D12', 0.72);
        card = mixHex(primary, '#0F172A', 0.64);
        border = mixHex(primary, '#000000', 0.22);
        headerBg = 'linear-gradient(135deg,' + mixHex(primary, '#000000', 0.36) + ',' + light + ')';
      } else if (coverStyle === 'tinted') {
        canvas = mixHex(primary, '#0B0F14', 0.86);
        card = mixHex(primary, '#111827', 0.80);
        border = mixHex(primary, '#1E293B', 0.65);
        headerBg = 'linear-gradient(135deg,' + mixHex(primary, '#000000', 0.42) + ',' + mixHex(primary, '#000000', 0.08) + ')';
      } else {
        canvas = '#121212';
        card = '#1E1E1E';
        border = '#333333';
        headerBg = 'linear-gradient(135deg,' + dark + ',' + primary + ')';
      }
    } else {
      if (coverStyle === 'vibrant') {
        canvas = mixHex(primary, '#FFFFFF', 0.80);
        card = mixHex(primary, '#FFFFFF', 0.92);
        border = mixHex(primary, '#FFFFFF', 0.60);
        headerBg = 'linear-gradient(135deg,' + mixHex(primary, '#000000', 0.34) + ',' + primary + ')';
      } else if (coverStyle === 'tinted') {
        canvas = mixHex(primary, '#FFFFFF', 0.91);
        card = mixHex(primary, '#FFFFFF', 0.97);
        border = mixHex(primary, '#FFFFFF', 0.78);
        headerBg = 'linear-gradient(135deg,' + dark + ',' + primary + ')';
      } else {
        canvas = '#F8FAF9';
        card = '#FFFFFF';
        border = '#E2E8F0';
        headerBg = 'linear-gradient(135deg,' + primary + ',' + light + ')';
      }
    }

    return {
      preset: preset,
      primary: primary,
      light: light,
      dark: dark,
      soft: soft,
      pale: pale,
      coverStyle: coverStyle,
      isDark: isDark,
      canvas: canvas,
      card: card,
      border: border,
      headerBg: headerBg
    };
  }

  function applyTheme(state) {
    var root = document.documentElement;
    if (!root || !root.style) return;
    var p = resolvePalette(state);

    root.style.setProperty('--primary', p.primary);
    root.style.setProperty('--primary-light', p.light);
    root.style.setProperty('--primary-dark', p.dark);
    root.style.setProperty('--primary-soft', p.soft);
    root.style.setProperty('--primary-pale', p.pale);
    root.style.setProperty('--kb-canvas', p.canvas);
    root.style.setProperty('--kb-card', p.card);
    root.style.setProperty('--kb-border', p.border);
    root.style.setProperty('--kb-header-bg', p.headerBg);

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', p.primary);

    var fontObj = FONTS.find(function (f) { return f.id === state.fontId; }) || FONTS[0];
    ensureFontLoaded(fontObj);
    if (document.body) {
      document.body.style.fontFamily = fontObj.family;
      document.body.setAttribute('data-kb-cover', p.coverStyle);
    }
    var scale = Math.max(90, Math.min(120, Number(state.scale) || 100));
    root.style.fontSize = scale + '%';
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.kb-topbar-actions{display:flex;align-items:center;gap:6px}',
      '.kb-overlay{position:fixed;inset:0;z-index:100015;background:rgba(15,23,42,.58);backdrop-filter:blur(3px);display:flex;justify-content:center;align-items:center;padding:14px;font-family:inherit}',
      '.kb-overlay.kb-drawer-mode{justify-content:flex-start;align-items:stretch;padding:0}',
      '.kb-drawer{width:min(360px,88vw);height:100%;background:#fff;color:#1e293b;display:flex;flex-direction:column;box-shadow:0 12px 45px rgba(0,0,0,.32);overflow:hidden;animation:kbSlideIn .22s ease}',
      'body.dark-mode .kb-drawer{background:#18181b;color:#f1f5f9}',
      '@keyframes kbSlideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}',
      '.kb-drawer-head{background:linear-gradient(135deg,var(--primary,#2E7D32),var(--primary-light,#4CAF50));color:#fff;padding:18px 16px;display:flex;align-items:center;gap:12px}',
      '.kb-drawer-avatar{width:50px;height:50px;border-radius:15px;background:rgba(255,255,255,.2);display:grid;place-items:center;font-size:24px;font-weight:800;flex-shrink:0;overflow:hidden;border:2px solid rgba(255,255,255,.45)}',
      '.kb-drawer-avatar img{width:100%;height:100%;object-fit:cover}',
      '.kb-drawer-body{flex:1;overflow-y:auto;padding:12px}',
      '.kb-drawer-group-title{font-size:11px;font-weight:800;color:#64748b;margin:12px 6px 6px;letter-spacing:.3px}',
      'body.dark-mode .kb-drawer-group-title{color:#94a3b8}',
      '.kb-menu-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}',
      '.kb-menu-tile{border:1px solid #e2e8f0;background:#f8fafc;border-radius:14px;padding:11px 10px;display:flex;align-items:center;gap:9px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;color:#1e293b;text-align:right;transition:transform .12s,border-color .15s}',
      '.kb-menu-tile:active{transform:scale(.97);border-color:var(--primary,#2E7D32)}',
      'body.dark-mode .kb-menu-tile{background:#27272a;border-color:#3f3f46;color:#f1f5f9}',
      '.kb-menu-tile .kb-t-ico{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-size:18px;flex-shrink:0;background:var(--primary-pale,#E8F5E9)}',
      'body.dark-mode .kb-menu-tile .kb-t-ico{background:rgba(255,255,255,.08)}',
      '.kb-menu-row{width:100%;border:1px solid #e2e8f0;background:#fff;border-radius:13px;padding:11px 12px;display:flex;align-items:center;gap:10px;cursor:pointer;font:inherit;font-size:13px;font-weight:700;color:#1e293b;text-align:right;margin-bottom:7px}',
      'body.dark-mode .kb-menu-row{background:#27272a;border-color:#3f3f46;color:#f1f5f9}',
      '.kb-badge{font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:var(--primary-pale,#E8F5E9);color:var(--primary,#2E7D32)}',
      '.kb-sheet{width:min(460px,100%);max-height:90vh;overflow-y:auto;background:#fff;color:#1e293b;border-radius:24px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.32)}',
      'body.dark-mode .kb-sheet{background:#18181b;color:#f1f5f9;border:1px solid #3f3f46}',
      '.kb-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}',
      '.kb-sheet-head h2{margin:0;font-size:18px;font-weight:800;color:var(--primary,#2E7D32)}',
      '.kb-close-btn{border:0;width:34px;height:34px;border-radius:10px;background:#f1f5f9;color:#334155;font-size:18px;cursor:pointer;display:grid;place-items:center}',
      'body.dark-mode .kb-close-btn{background:#27272a;color:#e2e8f0}',
      '.kb-swatch-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 14px}',
      '.kb-swatch{border:2px solid transparent;border-radius:13px;padding:8px 4px;background:#f8fafc;cursor:pointer;text-align:center;font:inherit;font-size:10.5px;font-weight:700;color:#334155}',
      'body.dark-mode .kb-swatch{background:#27272a;color:#e2e8f0}',
      '.kb-swatch.is-active{border-color:var(--primary,#2E7D32);box-shadow:0 0 0 2px var(--primary-pale,#E8F5E9)}',
      '.kb-swatch-dot{width:28px;height:28px;border-radius:50%;margin:0 auto 5px;box-shadow:0 2px 6px rgba(0,0,0,.18)}',
      '.kb-pill-row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 14px}',
      '.kb-pill{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:7px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      'body.dark-mode .kb-pill{background:#27272a;border-color:#3f3f46;color:#e2e8f0}',
      '.kb-pill.is-active{background:var(--primary,#2E7D32);color:#fff;border-color:var(--primary,#2E7D32)}',
      '.kb-primary-btn{width:100%;border:0;border-radius:13px;padding:12px 16px;background:linear-gradient(135deg,var(--primary,#2E7D32),var(--primary-light,#4CAF50));color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}',
      '.kb-soft-btn{width:100%;border:1px solid #cbd5e1;border-radius:12px;padding:10px 14px;background:#f8fafc;color:#334155;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-top:8px}',
      'body.dark-mode .kb-soft-btn{background:#27272a;border-color:#3f3f46;color:#e2e8f0}',
      '.kb-pomo-circle{width:170px;height:170px;border-radius:50%;margin:10px auto 14px;display:grid;place-items:center;background:conic-gradient(var(--primary,#2E7D32) var(--pomo-deg,360deg), #e2e8f0 0);padding:10px}',
      'body.dark-mode .kb-pomo-circle{background:conic-gradient(var(--primary-light,#4CAF50) var(--pomo-deg,360deg), #3f3f46 0)}',
      '.kb-pomo-inner{width:100%;height:100%;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}',
      'body.dark-mode .kb-pomo-inner{background:#18181b}',
      '.kb-pomo-time{font-size:32px;font-weight:800;color:var(--primary,#2E7D32);direction:ltr;font-variant-numeric:tabular-nums}',
      '.kb-note-item{border:1px solid #e2e8f0;background:#f8fafc;border-radius:13px;padding:10px 12px;margin-bottom:8px;display:flex;align-items:flex-start;gap:10px}',
      'body.dark-mode .kb-note-item{background:#27272a;border-color:#3f3f46}',
      '.kb-qr-card{background:linear-gradient(145deg,var(--primary-dark,#1B5E20),var(--primary,#2E7D32));color:#fff;border-radius:20px;padding:18px;text-align:center;margin-bottom:12px}',
      '.kb-qr-box{background:#fff;padding:10px;border-radius:14px;display:inline-block;margin:10px auto;box-shadow:0 6px 18px rgba(0,0,0,.22)}',
      '.kb-qr-box img{display:block;width:180px;height:180px}',
      '.kb-quiet-chip{position:fixed;top:68px;left:12px;z-index:9990;background:rgba(15,23,42,.82);color:#fff;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;display:flex;align-items:center;gap:5px;cursor:pointer;backdrop-filter:blur(4px)}',
      '.kb-switch-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:13px;margin-bottom:8px;background:#f8fafc}',
      'body.dark-mode .kb-switch-row{background:#27272a;border-color:#3f3f46}',
      '.kb-fav-star{border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:3px 8px;background:rgba(255,255,255,.12);color:#fde68a;font:inherit;font-size:12px;cursor:pointer}',
      '.kb-preview-card{border-radius:18px;overflow:hidden;border:1px solid var(--kb-border,#e2e8f0);margin-bottom:14px;box-shadow:0 8px 24px rgba(0,0,0,.08);transition:all .2s ease}',
      '.kb-preview-head{background:var(--kb-header-bg,linear-gradient(135deg,var(--primary,#2E7D32),var(--primary-light,#4CAF50)));color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.kb-preview-body{background:var(--kb-canvas,#f8faf9);padding:12px;display:grid;gap:8px}',
      '.kb-preview-mini-card{background:var(--kb-card,#fff);border:1px solid var(--kb-border,#e2e8f0);border-radius:12px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:700}',
      '.kb-cover-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 14px}',
      '.kb-cover-btn{border:2px solid var(--kb-border,#e2e8f0);background:var(--kb-card,#f8fafc);color:inherit;border-radius:14px;padding:10px 6px;text-align:center;cursor:pointer;font:inherit;font-size:11.5px;font-weight:800;transition:all .15s}',
      '.kb-cover-btn.is-active{border-color:var(--primary,#2E7D32);background:var(--primary-pale,#E8F5E9);color:var(--primary-dark,#1B5E20)}',
      'body.dark-mode .kb-cover-btn.is-active{background:rgba(255,255,255,.10);color:#fff}',
      'body[data-kb-cover]{background:var(--kb-canvas) !important}',
      'body[data-kb-cover] .screen{background:var(--kb-canvas)}',
      'body[data-kb-cover] .top-bar,body[data-kb-cover] .content-header,body[data-kb-cover] .kb-drawer-head{background:var(--kb-header-bg) !important}',
      'body[data-kb-cover="tinted"] .bottom-nav,body[data-kb-cover="vibrant"] .bottom-nav{background:var(--kb-card) !important;border-top-color:var(--kb-border) !important}',
      'body[data-kb-cover="tinted"] .menu-item,body[data-kb-cover="tinted"] .tool-btn,body[data-kb-cover="tinted"] .stats-card,body[data-kb-cover="tinted"] .search-box,body[data-kb-cover="tinted"] .stage-item,body[data-kb-cover="tinted"] .subject-card,body[data-kb-cover="tinted"] .term-card,body[data-kb-cover="tinted"] .content-item,body[data-kb-cover="tinted"] .lesson-body,body[data-kb-cover="tinted"] .azhar-subject-item,body[data-kb-cover="vibrant"] .menu-item,body[data-kb-cover="vibrant"] .tool-btn,body[data-kb-cover="vibrant"] .stats-card,body[data-kb-cover="vibrant"] .search-box,body[data-kb-cover="vibrant"] .stage-item,body[data-kb-cover="vibrant"] .subject-card,body[data-kb-cover="vibrant"] .term-card,body[data-kb-cover="vibrant"] .content-item,body[data-kb-cover="vibrant"] .lesson-body,body[data-kb-cover="vibrant"] .azhar-subject-item{background:var(--kb-card) !important;border-color:var(--kb-border) !important}',
      '.kb-news-saved-link{color:var(--primary,#2E7D32);text-decoration:none;font-weight:800;font-size:13px;line-height:1.55;display:block}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function closeOverlay(id) {
    var el = document.getElementById(id);
    if (el) el.remove();
  }

  function getCurrentUserLabel() {
    var u = window.currentUser || null;
    var r = String(window.currentRole || (u && u.role) || 'student');
    var roleAr = r === 'owner' ? 'المالك' : r === 'teacher' ? 'معلم' : r === 'parent' ? 'ولي أمر' : 'طالب';
    return {
      name: (u && (u.displayName || u.name)) || 'زائر منصة حافظ',
      role: roleAr,
      points: (u && Number(u.points)) || 0,
      photo: (u && (u.photo_url || u.photoURL)) || ''
    };
  }

  function getPublicShareUrl() {
    try {
      if (window.location && /^https?:/.test(window.location.href)) {
        var host = window.location.hostname || '';
        if (host && host !== 'localhost' && host !== '127.0.0.1') return window.location.origin + '/';
      }
    } catch (_) {}
    return APP_URL;
  }

  function copyText(txt, okMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(txt).then(function () { notify(okMsg || 'تم النسخ بنجاح.'); }).catch(function () { notify(txt); });
    } else {
      notify(txt);
    }
  }

  function safeCall(fnName) {
    closeOverlay('kbQuickMenuDrawer');
    if (typeof window[fnName] === 'function') {
      try { window[fnName](); } catch (e) { console.warn(fnName, e); }
    } else {
      notify('هذه الأداة غير جاهزة الآن.');
    }
  }

  function syncQuietBadge() {
    var existing = document.getElementById('kbQuietActiveChip');
    var active = isQuietModeActive() || pomoState.running;
    if (!active) {
      if (existing) existing.remove();
      return;
    }
    ensureStyles();
    if (!existing && document.body) {
      existing = document.createElement('button');
      existing.type = 'button';
      existing.id = 'kbQuietActiveChip';
      existing.className = 'kb-quiet-chip';
      existing.addEventListener('click', openQuietFocusMode);
      document.body.appendChild(existing);
    }
    if (existing) {
      if (pomoState.running) {
        var m = String(Math.floor(pomoState.remainingSec / 60)).padStart(2, '0');
        var s = String(pomoState.remainingSec % 60).padStart(2, '0');
        existing.textContent = (pomoState.phase === 'focus' ? '⏱️ مذاكرة ' : '☕ استراحة ') + m + ':' + s;
      } else {
        existing.textContent = '🔕 وضع الهدوء مفعّل';
      }
    }
  }

  /* ─── 1. القائمة الشاملة المنسّقة ─── */
  function openQuickMenu() {
    ensureStyles();
    closeOverlay('kbQuickMenuDrawer');
    var info = getCurrentUserLabel();
    var quietOn = isQuietModeActive();
    var favCount = (readJson(FAV_TV_KEY, []) || []).length + (readJson(NOTES_KEY, []) || []).length + (readJson(SAVED_NEWS_KEY, []) || []).length;
    var installed = typeof window.isPwaInstalled === 'function' ? window.isPwaInstalled() : false;

    var overlay = document.createElement('div');
    overlay.id = 'kbQuickMenuDrawer';
    overlay.className = 'kb-overlay kb-drawer-mode';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<aside class="kb-drawer" role="dialog" aria-label="القائمة الشاملة">' +
        '<div class="kb-drawer-head">' +
          '<div class="kb-drawer-avatar">' + (info.photo ? '<img src="' + esc(info.photo) + '" alt="">' : esc(info.name.slice(0, 1))) + '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(info.name) + '</div>' +
            '<div style="font-size:11.5px;opacity:.92;">' + esc(info.role) + ' • ⭐ ' + esc(info.points) + ' نقطة</div>' +
          '</div>' +
          '<button type="button" class="kb-close-btn" id="kbCloseDrawer" style="background:rgba(255,255,255,.2);color:#fff;" aria-label="إغلاق">×</button>' +
        '</div>' +
        '<div class="kb-drawer-body">' +
          '<div class="kb-drawer-group-title">✨ أدوات التخصيص والتركيز</div>' +
          '<div class="kb-menu-grid">' +
            '<button type="button" class="kb-menu-tile" data-kb-act="theme"><span class="kb-t-ico">🎨</span><span>المظهر والألوان</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-act="quiet"><span class="kb-t-ico">' + (quietOn ? '🔕' : '⏱️') + '</span><span>الهدوء والمذاكرة</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-act="saved"><span class="kb-t-ico">🔖</span><span>المحفوظات (' + favCount + ')</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-act="invite"><span class="kb-t-ico">🪪</span><span>بطاقة الدعوة وQR</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-act="sounds"><span class="kb-t-ico">🔔</span><span>النغمات والصوت</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-act="dark"><span class="kb-t-ico">🌙</span><span>الوضع الليلي</span></button>' +
          '</div>' +

          '<div class="kb-drawer-group-title">📚 التعلم والقرآن</div>' +
          '<div class="kb-menu-grid">' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openTeacherDirectory"><span class="kb-t-ico">👨‍🏫</span><span>شرح الأستاذ</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openQuran"><span class="kb-t-ico">📖</span><span>القرآن الكريم</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openAzhar"><span class="kb-t-ico">🕌</span><span>الأزهر الشريف</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openExamCapsules"><span class="kb-t-ico">💊</span><span>الكبسولات</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openExamSimulator"><span class="kb-t-ico">📝</span><span>محاكي الامتحان</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openRecitationTrainer"><span class="kb-t-ico">🗣️</span><span>التسميع</span></button>' +
          '</div>' +

          '<div class="kb-drawer-group-title">📺 البث والإبداع والترفيه</div>' +
          '<div class="kb-menu-grid">' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openTvChannels"><span class="kb-t-ico">📺</span><span>قنوات مباشرة</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openRadio"><span class="kb-t-ico">📻</span><span>الإذاعات</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openNews"><span class="kb-t-ico">📰</span><span>الأخبار</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openEducationalGames"><span class="kb-t-ico">🎮</span><span>الألعاب</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openDrawing"><span class="kb-t-ico">🎨</span><span>استوديو الإبداع</span></button>' +
            '<button type="button" class="kb-menu-tile" data-kb-fn="openMessages"><span class="kb-t-ico">💬</span><span>الدردشة</span></button>' +
          '</div>' +

          '<div class="kb-drawer-group-title">⚙️ التطبيق والحساب</div>' +
          '<button type="button" class="kb-menu-row" data-kb-act="install"><span style="font-size:20px;">' + (installed ? '✅' : '📲') + '</span><span style="flex:1;">' + (installed ? 'التطبيق مثبّت بالفعل' : 'تثبيت التطبيق على الجهاز') + '</span><span class="kb-badge">' + (installed ? 'مفعّل' : 'PWA') + '</span></button>' +
          '<button type="button" class="kb-menu-row" data-kb-fn="openAppUpdate"><span style="font-size:20px;">🔄</span><span style="flex:1;">فحص التحديثات</span><span style="color:#94a3b8;">‹</span></button>' +
          '<button type="button" class="kb-menu-row" data-kb-fn="openCertificates"><span style="font-size:20px;">🏅</span><span style="flex:1;">شهاداتي والتكريم</span><span style="color:#94a3b8;">‹</span></button>' +
          '<button type="button" class="kb-menu-row" data-kb-fn="goToProfile"><span style="font-size:20px;">👤</span><span style="flex:1;">حسابي والإعدادات</span><span style="color:#94a3b8;">‹</span></button>' +
        '</div>' +
      '</aside>';

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbQuickMenuDrawer'); });
    document.body.appendChild(overlay);

    var closeBtn = document.getElementById('kbCloseDrawer');
    if (closeBtn) closeBtn.addEventListener('click', function () { closeOverlay('kbQuickMenuDrawer'); });

    overlay.querySelectorAll('[data-kb-fn]').forEach(function (btn) {
      btn.addEventListener('click', function () { safeCall(btn.getAttribute('data-kb-fn')); });
    });
    overlay.querySelectorAll('[data-kb-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-kb-act');
        closeOverlay('kbQuickMenuDrawer');
        if (act === 'theme') openThemeCustomizer();
        else if (act === 'quiet') openQuietFocusMode();
        else if (act === 'saved') openSavedHub();
        else if (act === 'invite') openInviteCardModal();
        else if (act === 'sounds') openSoundSettings();
        else if (act === 'install') { if (typeof window.openPwaInstall === 'function') window.openPwaInstall(); }
        else if (act === 'dark') { if (typeof window.toggleDark === 'function') window.toggleDark(); }
      });
    });
  }

  /* ─── 2. ألوان وكافر المنصة والخط العربي (مستوحى من كيب بوك) ─── */
  function openThemeCustomizer() {
    ensureStyles();
    closeOverlay('kbThemeModal');
    var st = getThemeState();

    var overlay = document.createElement('div');
    overlay.id = 'kbThemeModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';

    function coverLabel(id) {
      var found = COVER_STYLES.find(function (c) { return c.id === id; });
      return found ? found.label : 'كلاسيكي هادئ';
    }

    function refreshPreview() {
      var p = resolvePalette(st);
      var hexEl = document.getElementById('kbPrevHex');
      var modeEl = document.getElementById('kbPrevMode');
      var covEl = document.getElementById('kbPrevCover');
      var picker = document.getElementById('kbCustomColor');
      if (hexEl) hexEl.textContent = p.primary.toUpperCase();
      if (modeEl) modeEl.textContent = p.isDark ? 'الوضع الليلي' : 'الوضع النهاري';
      if (covEl) covEl.textContent = coverLabel(p.coverStyle);
      if (picker && !st.customHex) picker.value = p.primary;
      var lightBtn = document.getElementById('kbModeLightBtn');
      var darkBtn = document.getElementById('kbModeDarkBtn');
      if (lightBtn) lightBtn.classList.toggle('is-active', !p.isDark);
      if (darkBtn) darkBtn.classList.toggle('is-active', p.isDark);
    }

    var coverBtns = COVER_STYLES.map(function (c) {
      var active = st.coverStyle === c.id;
      return '<button type="button" class="kb-cover-btn' + (active ? ' is-active' : '') + '" data-kb-cover="' + esc(c.id) + '" title="' + esc(c.hint) + '">' +
        '<div style="font-size:18px;margin-bottom:3px;">' + c.icon + '</div>' +
        '<div>' + esc(c.label) + '</div></button>';
    }).join('');

    var swatches = THEMES.map(function (t) {
      var active = !st.customHex && st.themeId === t.id;
      return '<button type="button" class="kb-swatch' + (active ? ' is-active' : '') + '" data-kb-theme="' + esc(t.id) + '">' +
        '<span class="kb-swatch-dot" style="background:linear-gradient(135deg,' + t.primary + ',' + t.light + ');"></span>' +
        '<span>' + esc(t.name) + '</span></button>';
    }).join('');

    var fonts = FONTS.map(function (f) {
      var active = st.fontId === f.id;
      return '<button type="button" class="kb-pill' + (active ? ' is-active' : '') + '" data-kb-font="' + esc(f.id) + '">' + esc(f.label) + '</button>';
    }).join('');

    var curPalette = resolvePalette(st);

    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="ألوان وكافر المنصة">' +
        '<div class="kb-sheet-head"><h2>🎨 ألوان وكافر المنصة</h2><button type="button" class="kb-close-btn" id="kbThemeClose">×</button></div>' +
        '<div class="kb-preview-card" id="kbThemePreview">' +
          '<div class="kb-preview-head">' +
            '<div><div style="font-size:14px;font-weight:800;">منصة الأستاذ حافظ التعليمية</div><div style="font-size:11px;opacity:.92;">معاينة فورية للهيدر والخلفيات</div></div>' +
            '<span style="font-size:10.5px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.22);">معاينة مباشرة</span>' +
          '</div>' +
          '<div class="kb-preview-body">' +
            '<div class="kb-preview-mini-card">' +
              '<span><span id="kbPrevCover">' + esc(coverLabel(curPalette.coverStyle)) + '</span> • <span id="kbPrevMode">' + (curPalette.isDark ? 'الوضع الليلي' : 'الوضع النهاري') + '</span></span>' +
              '<span id="kbPrevHex" style="direction:ltr;color:var(--primary,#2E7D32);">' + esc(curPalette.primary.toUpperCase()) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;">وضع العرض</div>' +
        '<div class="kb-pill-row">' +
          '<button type="button" class="kb-pill' + (!curPalette.isDark ? ' is-active' : '') + '" id="kbModeLightBtn" style="flex:1;">☀️ الوضع النهاري</button>' +
          '<button type="button" class="kb-pill' + (curPalette.isDark ? ' is-active' : '') + '" id="kbModeDarkBtn" style="flex:1;">🌙 الوضع الليلي</button>' +
        '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;">نمط كافر المنصة</div>' +
        '<div class="kb-cover-grid">' + coverBtns + '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;">اختر لون المنصة (16 لونًا احترافيًا)</div>' +
        '<div class="kb-swatch-grid">' + swatches + '</div>' +
        '<div class="kb-switch-row">' +
          '<span style="font-size:13px;font-weight:700;">🌈 لون مخصص حر</span>' +
          '<input type="color" id="kbCustomColor" value="' + esc(curPalette.primary) + '" style="width:46px;height:32px;border:0;background:transparent;cursor:pointer;">' +
        '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;margin-top:10px;">نوع الخط العربي</div>' +
        '<div class="kb-pill-row">' + fonts + '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;">حجم الخط: <span id="kbScaleVal">' + esc(st.scale) + '%</span></div>' +
        '<input type="range" id="kbScaleInput" min="90" max="120" step="5" value="' + esc(st.scale) + '" style="width:100%;accent-color:var(--primary,#2E7D32);margin:6px 0 12px;">' +
        '<button type="button" class="kb-primary-btn" id="kbThemeDone">✓ حفظ وإغلاق</button>' +
        '<button type="button" class="kb-soft-btn" id="kbThemeReset">استعادة المظهر الافتراضي</button>' +
      '</div>';

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbThemeModal'); });
    document.body.appendChild(overlay);

    function update(patch) {
      st = Object.assign({}, st, patch);
      writeJson(THEME_KEY, st);
      applyTheme(st);
      refreshPreview();
    }

    function setDarkMode(wantDark) {
      var curDark = !!(document.body && document.body.classList && document.body.classList.contains('dark-mode'));
      if (curDark !== wantDark) {
        if (typeof window.toggleDark === 'function') window.toggleDark();
        else if (document.body) document.body.classList.toggle('dark-mode', wantDark);
      }
      applyTheme(st);
      refreshPreview();
    }

    var modeLight = document.getElementById('kbModeLightBtn');
    var modeDark = document.getElementById('kbModeDarkBtn');
    if (modeLight) modeLight.addEventListener('click', function () { setDarkMode(false); });
    if (modeDark) modeDark.addEventListener('click', function () { setDarkMode(true); });

    overlay.querySelectorAll('[data-kb-cover]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        update({ coverStyle: btn.getAttribute('data-kb-cover') || 'classic' });
        overlay.querySelectorAll('[data-kb-cover]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });

    overlay.querySelectorAll('[data-kb-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        update({ themeId: btn.getAttribute('data-kb-theme'), customHex: '' });
        overlay.querySelectorAll('[data-kb-theme]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });
    var picker = document.getElementById('kbCustomColor');
    if (picker) picker.addEventListener('input', function () {
      update({ customHex: picker.value });
      overlay.querySelectorAll('[data-kb-theme]').forEach(function (b) { b.classList.remove('is-active'); });
    });
    overlay.querySelectorAll('[data-kb-font]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        update({ fontId: btn.getAttribute('data-kb-font') });
        overlay.querySelectorAll('[data-kb-font]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });
    var scaleInp = document.getElementById('kbScaleInput');
    if (scaleInp) scaleInp.addEventListener('input', function () {
      var val = Number(scaleInp.value) || 100;
      var lbl = document.getElementById('kbScaleVal');
      if (lbl) lbl.textContent = val + '%';
      update({ scale: val });
    });
    var closeBtn = document.getElementById('kbThemeClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { closeOverlay('kbThemeModal'); });
    var doneBtn = document.getElementById('kbThemeDone');
    if (doneBtn) doneBtn.addEventListener('click', function () { closeOverlay('kbThemeModal'); notify('✅ تم حفظ ألوان وكافر المنصة.'); });
    var resetBtn = document.getElementById('kbThemeReset');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      update({ themeId: 'emerald', customHex: '', coverStyle: 'classic', fontId: 'Cairo', scale: 100 });
      closeOverlay('kbThemeModal');
      notify('تمت استعادة المظهر الأصلي.');
    });
  }

  /* ─── 3. وضع الهدوء والتركيز + مؤقت المذاكرة الذكي ─── */
  function refreshPomoUi() {
    var timeEl = document.getElementById('kbPomoTime');
    var phaseEl = document.getElementById('kbPomoPhase');
    var circleEl = document.getElementById('kbPomoCircle');
    var startBtn = document.getElementById('kbPomoStart');
    var total = (pomoState.phase === 'focus' ? pomoState.focusMin : pomoState.breakMin) * 60;
    var deg = total > 0 ? Math.max(0, Math.min(360, (pomoState.remainingSec / total) * 360)) : 0;
    if (timeEl) timeEl.textContent = String(Math.floor(pomoState.remainingSec / 60)).padStart(2, '0') + ':' + String(pomoState.remainingSec % 60).padStart(2, '0');
    if (phaseEl) phaseEl.textContent = pomoState.phase === 'focus' ? 'وقت المذاكرة' : 'استراحة قصيرة';
    if (circleEl && circleEl.style) circleEl.style.setProperty('--pomo-deg', deg + 'deg');
    if (startBtn) startBtn.textContent = pomoState.running ? '⏸ إيقاف مؤقت' : '▶ ابدأ التركيز';
    syncQuietBadge();
  }

  function startStopPomo() {
    if (pomoState.running) {
      pomoState.running = false;
      if (pomoState.timerId) { clearInterval(pomoState.timerId); pomoState.timerId = null; }
      refreshPomoUi();
      return;
    }
    pomoState.running = true;
    pomoState.timerId = setInterval(function () {
      pomoState.remainingSec -= 1;
      if (pomoState.remainingSec <= 0) {
        playGentleTone('finish');
        if (pomoState.phase === 'focus') {
          pomoState.phase = 'break';
          pomoState.remainingSec = pomoState.breakMin * 60;
          notify('🎉 أحسنت! حان وقت الاستراحة (' + pomoState.breakMin + ' دقائق).');
        } else {
          pomoState.phase = 'focus';
          pomoState.remainingSec = pomoState.focusMin * 60;
          notify('📚 انتهت الاستراحة — لنبدأ جلسة مذاكرة جديدة!');
        }
      }
      refreshPomoUi();
    }, 1000);
    refreshPomoUi();
  }

  function openQuietFocusMode() {
    ensureStyles();
    closeOverlay('kbQuietModal');
    var q = getQuietState();

    var overlay = document.createElement('div');
    overlay.id = 'kbQuietModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="وضع الهدوء والتركيز ومؤقت المذاكرة">' +
        '<div class="kb-sheet-head"><h2>🔕 الهدوء ومؤقت المذاكرة</h2><button type="button" class="kb-close-btn" id="kbQuietClose">×</button></div>' +
        '<div class="kb-pomo-circle" id="kbPomoCircle"><div class="kb-pomo-inner"><div class="kb-pomo-time" id="kbPomoTime">25:00</div><div id="kbPomoPhase" style="font-size:12px;color:#64748b;font-weight:700;">وقت المذاكرة</div></div></div>' +
        '<div class="kb-pill-row" style="justify-content:center;">' +
          '<button type="button" class="kb-pill' + (pomoState.focusMin === 25 ? ' is-active' : '') + '" data-kb-pomo="25,5">25 / 5 د</button>' +
          '<button type="button" class="kb-pill' + (pomoState.focusMin === 45 ? ' is-active' : '') + '" data-kb-pomo="45,10">45 / 10 د</button>' +
          '<button type="button" class="kb-pill' + (pomoState.focusMin === 60 ? ' is-active' : '') + '" data-kb-pomo="60,15">60 / 15 د</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:14px;">' +
          '<button type="button" class="kb-primary-btn" id="kbPomoStart" style="flex:2;">▶ ابدأ التركيز</button>' +
          '<button type="button" class="kb-soft-btn" id="kbPomoReset" style="flex:1;margin:0;">↺ إعادة</button>' +
        '</div>' +
        '<div class="kb-switch-row">' +
          '<div><div style="font-size:13px;font-weight:800;">🔕 تفعيل وضع الهدوء الآن</div><div style="font-size:11px;color:#64748b;">يُوقف أصوات التنبيهات مؤقتًا أثناء المذاكرة</div></div>' +
          '<input type="checkbox" id="kbQuietToggle" ' + (q.enabled ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--primary,#2E7D32);">' +
        '</div>' +
        '<div class="kb-switch-row">' +
          '<div><div style="font-size:13px;font-weight:800;">🕒 جدول الهدوء اليومي</div><div style="font-size:11px;color:#64748b;">من <input type="time" id="kbQuietStart" value="' + esc(q.start) + '"> إلى <input type="time" id="kbQuietEnd" value="' + esc(q.end) + '"></div></div>' +
          '<input type="checkbox" id="kbQuietSched" ' + (q.scheduleEnabled ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--primary,#2E7D32);">' +
        '</div>' +
        '<button type="button" class="kb-soft-btn" id="kbQuietDone">إغلاق (يستمر المؤقت في الخلفية)</button>' +
      '</div>';

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbQuietModal'); });
    document.body.appendChild(overlay);
    refreshPomoUi();

    document.getElementById('kbQuietClose').onclick = function () { closeOverlay('kbQuietModal'); };
    document.getElementById('kbQuietDone').onclick = function () { closeOverlay('kbQuietModal'); };
    document.getElementById('kbPomoStart').onclick = startStopPomo;
    document.getElementById('kbPomoReset').onclick = function () {
      pomoState.running = false;
      if (pomoState.timerId) { clearInterval(pomoState.timerId); pomoState.timerId = null; }
      pomoState.phase = 'focus';
      pomoState.remainingSec = pomoState.focusMin * 60;
      refreshPomoUi();
    };
    overlay.querySelectorAll('[data-kb-pomo]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-kb-pomo').split(',');
        pomoState.running = false;
        if (pomoState.timerId) { clearInterval(pomoState.timerId); pomoState.timerId = null; }
        pomoState.focusMin = Number(parts[0]) || 25;
        pomoState.breakMin = Number(parts[1]) || 5;
        pomoState.phase = 'focus';
        pomoState.remainingSec = pomoState.focusMin * 60;
        overlay.querySelectorAll('[data-kb-pomo]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        refreshPomoUi();
      });
    });

    function saveQuiet() {
      q.enabled = !!document.getElementById('kbQuietToggle').checked;
      q.scheduleEnabled = !!document.getElementById('kbQuietSched').checked;
      q.start = document.getElementById('kbQuietStart').value || '22:00';
      q.end = document.getElementById('kbQuietEnd').value || '07:00';
      writeJson(QUIET_KEY, q);
      syncQuietBadge();
    }
    ['kbQuietToggle', 'kbQuietSched', 'kbQuietStart', 'kbQuietEnd'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', saveQuiet);
    });
  }

  /* ─── 4. المحفوظات والمفضلة (ملاحظات + قنوات مفضلة + أخبار محفوظة) ─── */
  function openSavedHub(initialTab) {
    ensureStyles();
    closeOverlay('kbSavedModal');
    var activeTab = (initialTab === 'tv' || initialTab === 'news') ? initialTab : 'notes';

    var overlay = document.createElement('div');
    overlay.id = 'kbSavedModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';

    function safeNewsUrl(v) {
      try {
        var u = new URL(String(v || '').trim());
        return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
      } catch (_) { return ''; }
    }

    function renderBody() {
      var sheet = overlay.querySelector('.kb-sheet');
      if (!sheet) return;
      var notes = readJson(NOTES_KEY, []) || [];
      var favTv = readJson(FAV_TV_KEY, []) || [];
      var savedNews = readJson(SAVED_NEWS_KEY, []) || [];
      var body = '';

      if (activeTab === 'notes') {
        body =
          '<form id="kbNoteForm" style="display:flex;gap:6px;margin-bottom:12px;">' +
            '<input id="kbNoteInput" type="text" maxlength="200" placeholder="اكتب ملاحظة دراسية أو تذكير..." style="flex:1;padding:10px 12px;border:1px solid #cbd5e1;border-radius:11px;font:inherit;font-size:13px;">' +
            '<button type="submit" style="border:0;border-radius:11px;padding:0 14px;background:var(--primary,#2E7D32);color:#fff;font:inherit;font-weight:800;cursor:pointer;">حفظ</button>' +
          '</form>' +
          (notes.length
            ? notes.map(function (n, idx) {
                return '<div class="kb-note-item"><span style="font-size:18px;">📌</span><div style="flex:1;font-size:13px;line-height:1.6;">' + esc(n.text) + '<div style="font-size:10.5px;color:#64748b;">' + esc(n.date || '') + '</div></div><button type="button" data-kb-del-note="' + idx + '" style="border:0;background:transparent;color:#dc2626;cursor:pointer;font-size:16px;" aria-label="حذف">🗑️</button></div>';
              }).join('')
            : '<div style="text-align:center;padding:24px;color:#64748b;font-size:13px;">لا توجد ملاحظات محفوظة بعد — أضف أول ملاحظة الآن!</div>');
      } else if (activeTab === 'tv') {
        body = favTv.length
          ? favTv.map(function (ch, idx) {
              return '<div class="kb-note-item" style="align-items:center;"><span style="font-size:20px;">📺</span><div style="flex:1;font-size:13px;font-weight:700;">' + esc(ch.name) + '</div><button type="button" data-kb-del-fav="' + idx + '" style="border:0;background:transparent;color:#dc2626;cursor:pointer;font-size:15px;" aria-label="إزالة">✕</button></div>';
            }).join('') + '<button type="button" class="kb-primary-btn" id="kbOpenTvFromFav">📺 فتح قسم القنوات المباشرة</button>'
          : '<div style="text-align:center;padding:24px;color:#64748b;font-size:13px;">اضغط على نجمة ☆ بجانب اسم القناة أثناء تشغيلها لحفظها هنا.</div><button type="button" class="kb-soft-btn" id="kbOpenTvFromFav">استعراض القنوات المباشرة</button>';
      } else {
        body = savedNews.length
          ? savedNews.map(function (art, idx) {
              var href = safeNewsUrl(art.link);
              return '<div class="kb-note-item">' +
                '<span style="font-size:18px;">📰</span>' +
                '<div style="flex:1;min-width:0;">' +
                  (href ? '<a class="kb-news-saved-link" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(art.title) + '</a>' : '<div style="font-size:13px;font-weight:700;">' + esc(art.title) + '</div>') +
                  '<div style="font-size:10.5px;color:#64748b;margin-top:2px;">' + esc(art.sourceName || 'مصدر إخباري') + (art.date ? ' • ' + esc(art.date) : '') + '</div>' +
                '</div>' +
                '<button type="button" data-kb-del-news="' + idx + '" style="border:0;background:transparent;color:#dc2626;cursor:pointer;font-size:16px;" aria-label="إزالة">🗑️</button>' +
              '</div>';
            }).join('') + '<button type="button" class="kb-primary-btn" id="kbOpenNewsFromFav">📰 فتح مركز الأخبار</button>'
          : '<div style="text-align:center;padding:24px;color:#64748b;font-size:13px;">لا توجد أخبار محفوظة بعد — اضغط زر «☆ حفظ» أسفل أي خبر في مركز الأخبار.</div><button type="button" class="kb-soft-btn" id="kbOpenNewsFromFav">تصفح مركز الأخبار</button>';
      }

      sheet.innerHTML =
        '<div class="kb-sheet-head"><h2>🔖 المحفوظات والمفضلة</h2><button type="button" class="kb-close-btn" id="kbSavedClose">×</button></div>' +
        '<div class="kb-pill-row">' +
          '<button type="button" class="kb-pill' + (activeTab === 'notes' ? ' is-active' : '') + '" data-kb-tab="notes">📌 ملاحظاتي (' + notes.length + ')</button>' +
          '<button type="button" class="kb-pill' + (activeTab === 'tv' ? ' is-active' : '') + '" data-kb-tab="tv">⭐ قنواتي (' + favTv.length + ')</button>' +
          '<button type="button" class="kb-pill' + (activeTab === 'news' ? ' is-active' : '') + '" data-kb-tab="news">📰 أخبار محفوظة (' + savedNews.length + ')</button>' +
        '</div>' + body;

      document.getElementById('kbSavedClose').onclick = function () { closeOverlay('kbSavedModal'); };
      sheet.querySelectorAll('[data-kb-tab]').forEach(function (b) {
        b.addEventListener('click', function () { activeTab = b.getAttribute('data-kb-tab'); renderBody(); });
      });
      var noteForm = document.getElementById('kbNoteForm');
      if (noteForm) noteForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('kbNoteInput');
        var text = String((inp && inp.value) || '').trim();
        if (!text) return;
        var list = readJson(NOTES_KEY, []) || [];
        list.unshift({ text: text, date: new Date().toLocaleDateString('ar-EG') });
        writeJson(NOTES_KEY, list.slice(0, 50));
        renderBody();
      });
      sheet.querySelectorAll('[data-kb-del-note]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.getAttribute('data-kb-del-note'));
          var list = readJson(NOTES_KEY, []) || [];
          list.splice(i, 1);
          writeJson(NOTES_KEY, list);
          renderBody();
        });
      });
      sheet.querySelectorAll('[data-kb-del-fav]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.getAttribute('data-kb-del-fav'));
          var list = readJson(FAV_TV_KEY, []) || [];
          list.splice(i, 1);
          writeJson(FAV_TV_KEY, list);
          renderBody();
        });
      });
      sheet.querySelectorAll('[data-kb-del-news]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.getAttribute('data-kb-del-news'));
          var list = readJson(SAVED_NEWS_KEY, []) || [];
          list.splice(i, 1);
          writeJson(SAVED_NEWS_KEY, list);
          renderBody();
        });
      });
      var goTv = document.getElementById('kbOpenTvFromFav');
      if (goTv) goTv.onclick = function () { closeOverlay('kbSavedModal'); safeCall('openTvChannels'); };
      var goNews = document.getElementById('kbOpenNewsFromFav');
      if (goNews) goNews.onclick = function () {
        closeOverlay('kbSavedModal');
        if (typeof window.openNewsCenter === 'function') window.openNewsCenter();
        else safeCall('openNews');
      };
    }

    var sheet = document.createElement('div');
    sheet.className = 'kb-sheet';
    overlay.appendChild(sheet);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbSavedModal'); });
    document.body.appendChild(overlay);
    renderBody();
  }

  /* ─── 5. بطاقة الدعوة وكود QR ─── */
  function openInviteCardModal() {
    ensureStyles();
    closeOverlay('kbInviteModal');
    var info = getCurrentUserLabel();
    var shareUrl = getPublicShareUrl();
    var qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=' + encodeURIComponent(shareUrl);

    var overlay = document.createElement('div');
    overlay.id = 'kbInviteModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="بطاقة الدعوة وكود QR">' +
        '<div class="kb-sheet-head"><h2>🪪 بطاقة الدعوة وكود QR</h2><button type="button" class="kb-close-btn" id="kbInviteClose">×</button></div>' +
        '<div class="kb-qr-card">' +
          '<div style="font-size:16px;font-weight:800;">منصة الأستاذ حافظ التعليمية</div>' +
          '<div style="font-size:12px;opacity:.9;margin-top:2px;">دعوة من: ' + esc(info.name) + '</div>' +
          '<div class="kb-qr-box"><img src="' + esc(qrSrc) + '" alt="QR Code لرابط المنصة" loading="eager"></div>' +
          '<div style="font-size:11.5px;opacity:.92;direction:ltr;word-break:break-all;">' + esc(shareUrl) + '</div>' +
        '</div>' +
        '<button type="button" class="kb-primary-btn" id="kbShareInviteBtn">📤 مشاركة الدعوة الآن</button>' +
        '<button type="button" class="kb-soft-btn" id="kbCopyInviteBtn">🔗 نسخ رابط المنصة</button>' +
      '</div>';

    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbInviteModal'); });
    document.body.appendChild(overlay);
    document.getElementById('kbInviteClose').onclick = function () { closeOverlay('kbInviteModal'); };
    document.getElementById('kbCopyInviteBtn').onclick = function () { copyText(shareUrl, 'تم نسخ رابط الدعوة بنجاح.'); };
    document.getElementById('kbShareInviteBtn').onclick = function () {
      if (navigator.share) {
        navigator.share({
          title: 'منصة الأستاذ حافظ التعليمية',
          text: 'انضم إليّ في منصة الأستاذ حافظ التعليمية — مناهج، قرآن، قنوات مباشرة، ومراجعات شاملة:',
          url: shareUrl
        }).catch(function () {});
      } else {
        copyText(shareUrl, 'تم نسخ رابط الدعوة لمشاركته مع أصدقائك.');
      }
    };
  }

  /* ─── 6. إعدادات النغمات والصوت ─── */
  function openSoundSettings() {
    ensureStyles();
    closeOverlay('kbSoundModal');
    var s = getSoundState();
    var overlay = document.createElement('div');
    overlay.id = 'kbSoundModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="إعدادات النغمات والأصوات">' +
        '<div class="kb-sheet-head"><h2>🔔 النغمات والتنبيهات</h2><button type="button" class="kb-close-btn" id="kbSoundClose">×</button></div>' +
        '<div class="kb-switch-row">' +
          '<span style="font-size:13px;font-weight:700;">تفعيل نغمات المؤقت والتنبيهات</span>' +
          '<input type="checkbox" id="kbSoundEnabled" ' + (s.enabled ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--primary,#2E7D32);">' +
        '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:#64748b;">مستوى الصوت</div>' +
        '<input type="range" id="kbSoundVol" min="0.1" max="1" step="0.1" value="' + esc(s.volume) + '" style="width:100%;accent-color:var(--primary,#2E7D32);margin:8px 0 14px;">' +
        '<button type="button" class="kb-primary-btn" id="kbSoundTestBtn">🔊 تجربة النغمة</button>' +
        '<button type="button" class="kb-soft-btn" id="kbSoundDone">حفظ وإغلاق</button>' +
      '</div>';
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay('kbSoundModal'); });
    document.body.appendChild(overlay);
    function save() {
      s.enabled = !!document.getElementById('kbSoundEnabled').checked;
      s.volume = Number(document.getElementById('kbSoundVol').value) || 0.5;
      writeJson(SOUND_KEY, s);
    }
    document.getElementById('kbSoundEnabled').addEventListener('change', save);
    document.getElementById('kbSoundVol').addEventListener('input', save);
    document.getElementById('kbSoundTestBtn').onclick = function () { save(); playGentleTone('finish'); };
    document.getElementById('kbSoundClose').onclick = function () { closeOverlay('kbSoundModal'); };
    document.getElementById('kbSoundDone').onclick = function () { save(); closeOverlay('kbSoundModal'); notify('✅ تم حفظ إعدادات الصوت.'); };
  }

  /* ─── حقن زر القائمة الشاملة، خيارات حسابي، ونجمة المفضلة للقنوات ─── */
  function injectTopbarMenuButton() {
    var topbar = document.querySelector('#homeScreen .top-bar');
    if (!topbar || document.getElementById('kbHomeMenuBtn')) return;
    var profileBtn = topbar.querySelector('button[onclick*="goToProfile"]');
    var menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.id = 'kbHomeMenuBtn';
    menuBtn.className = 'icon-btn';
    menuBtn.setAttribute('aria-label', 'القائمة الشاملة');
    menuBtn.title = 'القائمة الشاملة';
    menuBtn.textContent = '☰';
    menuBtn.addEventListener('click', openQuickMenu);
    if (profileBtn && profileBtn.parentNode === topbar) {
      var wrap = document.createElement('div');
      wrap.className = 'kb-topbar-actions';
      topbar.insertBefore(wrap, profileBtn);
      wrap.appendChild(menuBtn);
      wrap.appendChild(profileBtn);
    } else {
      topbar.appendChild(menuBtn);
    }
  }

  function injectProfileEntries() {
    var content = document.querySelector('#profileScreen .content');
    if (!content || document.getElementById('kbProfileSectionInjected')) return;
    var marker = document.createElement('div');
    marker.id = 'kbProfileSectionInjected';
    marker.style.display = 'none';
    content.appendChild(marker);

    var items = [
      { id: 'kbProfTheme', icon: '🎨', label: 'ألوان وكافر المنصة والخط', fn: openThemeCustomizer },
      { id: 'kbProfQuiet', icon: '🔕', label: 'وضع الهدوء ومؤقت المذاكرة', fn: openQuietFocusMode },
      { id: 'kbProfSaved', icon: '🔖', label: 'المحفوظات والملاحظات والمفضلة', fn: openSavedHub },
      { id: 'kbProfInvite', icon: '🪪', label: 'بطاقة الدعوة وكود QR', fn: openInviteCardModal },
      { id: 'kbProfSound', icon: '🔔', label: 'إعدادات النغمات والأصوات', fn: openSoundSettings }
    ];
    var anchor = Array.from(content.querySelectorAll('.section-title')).find(function (el) {
      return el.textContent.indexOf('الإعدادات') >= 0;
    });
    var ref = anchor ? anchor.nextSibling : null;
    items.forEach(function (it) {
      var row = document.createElement('div');
      row.id = it.id;
      row.className = 'menu-item';
      row.innerHTML = '<span style="font-size:26px;">' + it.icon + '</span><span style="flex:1;font-weight:700;">' + esc(it.label) + '</span><span style="color:#999;font-size:24px;">‹</span>';
      row.addEventListener('click', it.fn);
      if (ref && ref.parentNode) ref.parentNode.insertBefore(row, ref);
      else content.appendChild(row);
    });
  }

  function injectTvFavoriteButton() {
    var bar = document.querySelector('#tvChannelsScreen .tv-live-bar > div');
    if (!bar || document.getElementById('kbTvFavBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'kbTvFavBtn';
    btn.className = 'kb-fav-star';
    btn.textContent = '☆ حفظ';
    btn.addEventListener('click', function () {
      var titleEl = document.getElementById('tvNowTitle');
      var name = String((titleEl && titleEl.textContent) || '').trim();
      if (!name || name === 'لا توجد قناة مختارة') return notify('اختر قناة أولًا لحفظها في المفضلة.');
      var list = readJson(FAV_TV_KEY, []) || [];
      var idx = list.findIndex(function (x) { return x.name === name; });
      if (idx >= 0) {
        list.splice(idx, 1);
        btn.textContent = '☆ حفظ';
        notify('تمت إزالة القناة من المفضلة.');
      } else {
        list.unshift({ name: name });
        btn.textContent = '★ محفوظة';
        notify('⭐ تم حفظ «' + name + '» في المفضلة.');
      }
      writeJson(FAV_TV_KEY, list.slice(0, 40));
    });
    bar.insertBefore(btn, bar.firstChild);
  }

  var darkObserverStarted = false;
  function init() {
    ensureStyles();
    applyTheme(getThemeState());
    injectTopbarMenuButton();
    injectProfileEntries();
    injectTvFavoriteButton();
    syncQuietBadge();
    if (!darkObserverStarted && document.body && typeof MutationObserver === 'function') {
      darkObserverStarted = true;
      try {
        new MutationObserver(function () {
          applyTheme(getThemeState());
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      } catch (_) {}
    }
  }

  window.openQuickMenu = openQuickMenu;
  window.openThemeCustomizer = openThemeCustomizer;
  window.openQuietFocusMode = openQuietFocusMode;
  window.openSavedHub = openSavedHub;
  window.openInviteCardModal = openInviteCardModal;
  window.openSoundSettings = openSoundSettings;
  window.isQuietModeActive = isQuietModeActive;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      init();
      setTimeout(init, 1600);
    });
  } else {
    init();
    setTimeout(init, 1600);
  }
  setInterval(function () {
    injectTvFavoriteButton();
    syncQuietBadge();
  }, 4000);
})();
