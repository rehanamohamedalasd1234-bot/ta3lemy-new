/* تثبيت منصة الأستاذ حافظ التعليمية كتطبيق على الهاتف أو الحاسوب (PWA) + مؤشر الاتصال */
(function () {
  'use strict';

  var deferredPrompt = null;
  var DISMISS_KEY = 'ta3lemy_pwa_banner_dismissed_v1';
  var BANNER_ID = 'hafezPwaInstallBanner';
  var TOOL_ID = 'hafezPwaInstallTool';
  var PROFILE_ENTRY_ID = 'hafezPwaProfileEntry';
  var MODAL_ID = 'hafezPwaInstallModal';
  var OFFLINE_ID = 'hafezOfflineIndicator';
  var STYLE_ID = 'hafezPwaInstallStyles';
  var APP_URL = 'https://rehanamohamedalasd1234-bot.github.io/ta3lemy-new/';

  function notify(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
    else console.log('[pwa-install]', msg);
  }

  function isStandaloneMode() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
      if (window.navigator && window.navigator.standalone === true) return true;
    } catch (_) {}
    return false;
  }

  function isIOSDevice() {
    var ua = String((window.navigator && window.navigator.userAgent) || '').toLowerCase();
    return /iphone|ipad|ipod/.test(ua) || (ua.indexOf('macintosh') !== -1 && navigator.maxTouchPoints > 1);
  }

  function isInAppBrowser() {
    var ua = String((window.navigator && window.navigator.userAgent) || '').toLowerCase();
    return /fbav|fban|instagram|telegram|whatsapp|wv\)|line\//.test(ua);
  }

  function isBannerDismissed() {
    try {
      var val = Number(sessionStorage.getItem(DISMISS_KEY) || 0);
      return val === 1;
    } catch (_) { return false; }
  }

  function setBannerDismissed() {
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (_) {}
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + BANNER_ID + '{order:-3;display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#1B5E20 0%,#2E7D32 60%,#43A047 100%);color:#fff;border-radius:18px;padding:13px 14px;box-shadow:0 8px 24px rgba(27,94,32,.26);margin:0 0 14px;position:relative;overflow:hidden}',
      '#' + BANNER_ID + '::after{content:"";position:absolute;left:-26px;top:-26px;width:96px;height:96px;border-radius:50%;background:rgba(255,255,255,.09);pointer-events:none}',
      '#' + BANNER_ID + ' .pwa-b-icon{width:48px;height:48px;border-radius:13px;flex-shrink:0;background:#fff;padding:3px;box-shadow:0 3px 10px rgba(0,0,0,.22);object-fit:contain}',
      '#' + BANNER_ID + ' .pwa-b-text{flex:1;min-width:0;line-height:1.45}',
      '#' + BANNER_ID + ' .pwa-b-title{font-size:14px;font-weight:800;margin-bottom:2px}',
      '#' + BANNER_ID + ' .pwa-b-sub{font-size:11.5px;opacity:.92}',
      '#' + BANNER_ID + ' .pwa-b-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;position:relative;z-index:1}',
      '#' + BANNER_ID + ' .pwa-b-install{border:0;border-radius:11px;padding:9px 14px;background:#fff;color:#1B5E20;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.15)}',
      '#' + BANNER_ID + ' .pwa-b-install:active{transform:scale(.96)}',
      '#' + BANNER_ID + ' .pwa-b-close{border:1px solid rgba(255,255,255,.45);border-radius:10px;width:30px;height:30px;background:rgba(255,255,255,.12);color:#fff;font-size:16px;line-height:1;cursor:pointer;display:grid;place-items:center}',
      '#' + BANNER_ID + '.is-hidden{display:none!important}',
      '#' + MODAL_ID + '{position:fixed;inset:0;z-index:100020;background:rgba(15,23,42,.62);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Cairo,Segoe UI,Tahoma,sans-serif}',
      '#' + MODAL_ID + ' .pwa-m-card{width:min(440px,100%);max-height:90vh;overflow-y:auto;background:#fff;color:#1e293b;border-radius:24px;padding:22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.32);text-align:right;position:relative}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-card{background:#1E1E1E;color:#E2E8F0;border:1px solid #333}',
      '#' + MODAL_ID + ' .pwa-m-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}',
      '#' + MODAL_ID + ' .pwa-m-logo{width:56px;height:56px;border-radius:15px;box-shadow:0 4px 14px rgba(27,94,32,.2);background:#fff;flex-shrink:0}',
      '#' + MODAL_ID + ' .pwa-m-title{font-size:18px;font-weight:800;color:#1B5E20;margin:0}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-title{color:#81C784}',
      '#' + MODAL_ID + ' .pwa-m-sub{font-size:12.5px;color:#64748b;margin-top:2px}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-sub{color:#94a3b8}',
      '#' + MODAL_ID + ' .pwa-m-steps{background:#F1F8E9;border:1px solid #DCEDC8;border-radius:15px;padding:13px 15px;margin:12px 0;font-size:13.5px;line-height:1.9;color:#1B5E20}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-steps{background:#162817;border-color:#2E5931;color:#C8E6C9}',
      '#' + MODAL_ID + ' .pwa-m-step{display:flex;align-items:flex-start;gap:9px;margin-bottom:8px}',
      '#' + MODAL_ID + ' .pwa-m-step:last-child{margin-bottom:0}',
      '#' + MODAL_ID + ' .pwa-m-num{width:23px;height:23px;border-radius:50%;background:#2E7D32;color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center;flex-shrink:0;margin-top:3px}',
      '#' + MODAL_ID + ' .pwa-m-primary{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:13px;padding:13px 16px;background:linear-gradient(135deg,#1B5E20,#43A047);color:#fff;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;margin-top:10px;box-shadow:0 4px 14px rgba(46,125,50,.28)}',
      '#' + MODAL_ID + ' .pwa-m-secondary{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:1px solid #CBD5E1;border-radius:12px;padding:10px 14px;background:#F8FAFC;color:#334155;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-top:8px}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-secondary{background:#2A2A2A;border-color:#444;color:#E2E8F0}',
      '#' + MODAL_ID + ' .pwa-m-close{display:block;width:100%;border:0;border-radius:12px;padding:10px;background:transparent;color:#64748b;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-top:6px}',
      '#' + MODAL_ID + ' .pwa-m-benefits{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}',
      '#' + MODAL_ID + ' .pwa-m-ben{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:9px 6px;text-align:center;font-size:11px;font-weight:700;color:#334155}',
      'body.dark-mode #' + MODAL_ID + ' .pwa-m-ben{background:#262626;border-color:#3a3a3a;color:#cbd5e1}',
      '#' + MODAL_ID + ' .pwa-m-ben b{display:block;font-size:18px;margin-bottom:3px}',
      '#' + OFFLINE_ID + '{position:fixed;bottom:84px;right:14px;z-index:99990;display:flex;align-items:center;gap:7px;background:#F59E0B;color:#fff;padding:7px 13px;border-radius:999px;font-family:Cairo,sans-serif;font-size:12px;font-weight:800;box-shadow:0 4px 16px rgba(245,158,11,.35);pointer-events:none}',
      '#' + OFFLINE_ID + ' .pwa-dot{width:8px;height:8px;border-radius:50%;background:#fff;animation:hafezPwaPulse 1.4s infinite}',
      '@keyframes hafezPwaPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.85)}}',
      '#' + PROFILE_ENTRY_ID + ' .pwa-status-badge{font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:#E8F5E9;color:#1B5E20;margin-left:6px}',
      'body.dark-mode #' + PROFILE_ENTRY_ID + ' .pwa-status-badge{background:#1b3a1e;color:#81C784}',
      '@media(max-width:420px){#' + BANNER_ID + '{padding:11px 12px;gap:9px}#' + BANNER_ID + ' .pwa-b-icon{width:42px;height:42px}#' + BANNER_ID + ' .pwa-b-title{font-size:13px}#' + BANNER_ID + ' .pwa-b-install{padding:8px 11px;font-size:12px}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function closeModal() {
    var modal = document.getElementById(MODAL_ID);
    if (modal) modal.remove();
  }

  function copyShareLink() {
    var url = APP_URL;
    try {
      if (window.location && /^https?:/.test(window.location.href)) {
        var host = window.location.hostname || '';
        if (host && host !== 'localhost' && host !== '127.0.0.1') url = window.location.origin + '/';
      }
    } catch (_) {}
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(function () {
        notify('تم نسخ رابط المنصة — افتحه في Chrome أو Safari للتثبيت.');
      }).catch(function () {
        notify('الرابط: ' + url);
      });
    } else {
      notify('الرابط: ' + url);
    }
  }

  function openInstallModal() {
    ensureStyles();
    closeModal();
    var installed = isStandaloneMode();
    var ios = isIOSDevice();
    var inApp = isInAppBrowser();
    var canPrompt = !!deferredPrompt;

    var overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.dir = 'rtl';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'تثبيت تطبيق منصة الأستاذ حافظ');

    var bodyHtml = '';
    if (installed) {
      bodyHtml =
        '<div class="pwa-m-steps" style="text-align:center;">' +
          '<div style="font-size:34px;margin-bottom:6px;">✅</div>' +
          '<div style="font-weight:800;font-size:15px;">التطبيق مثبّت بالفعل على جهازك!</div>' +
          '<div style="font-size:12.5px;margin-top:4px;opacity:.9;">يمكنك تشغيل المنصة مباشرة من الشاشة الرئيسية والوصول للدروس المحفوظة بدون إنترنت.</div>' +
        '</div>';
    } else if (ios) {
      bodyHtml =
        '<div class="pwa-m-steps">' +
          '<div style="font-weight:800;margin-bottom:8px;">خطوات التثبيت على iPhone / iPad (Safari):</div>' +
          '<div class="pwa-m-step"><span class="pwa-m-num">1</span><span>افتح المنصة في متصفح <strong>Safari</strong>.</span></div>' +
          '<div class="pwa-m-step"><span class="pwa-m-num">2</span><span>اضغط على زر <strong>المشاركة (Share) ⬆️</strong> أسفل الشاشة.</span></div>' +
          '<div class="pwa-m-step"><span class="pwa-m-num">3</span><span>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</span></div>' +
          '<div class="pwa-m-step"><span class="pwa-m-num">4</span><span>اضغط <strong>إضافة (Add)</strong> لتظهر أيقونة المنصة بجانب تطبيقاتك.</span></div>' +
        '</div>';
    } else if (canPrompt) {
      bodyHtml =
        '<div class="pwa-m-steps">' +
          'اضغط على الزر بالأسفل ليتم تثبيت <strong>منصة الأستاذ حافظ التعليمية</strong> مباشرة على جهازك بدون الحاجة لمتجر التطبيقات أو تحميل ملف APK.' +
        '</div>' +
        '<button type="button" class="pwa-m-primary" id="hafezPwaPromptNowBtn">📲 تثبيت التطبيق الآن</button>';
    } else {
      bodyHtml =
        '<div class="pwa-m-steps">' +
          (inApp
            ? '<div style="font-weight:800;margin-bottom:8px;color:#b45309;">أنت تتصفح داخل تطبيق آخر (مثل واتساب أو فيسبوك).</div>' +
              '<div class="pwa-m-step"><span class="pwa-m-num">1</span><span>اضغط القائمة <strong>⋮</strong> ثم اختر <strong>فتح في المتصفح (Chrome / Safari)</strong> أو انسخ الرابط بالأسفل.</span></div>' +
              '<div class="pwa-m-step"><span class="pwa-m-num">2</span><span>من المتصفح اضغط القائمة <strong>⋮</strong> واختر <strong>تثبيت التطبيق / إضافة إلى الشاشة الرئيسية</strong>.</span></div>'
            : '<div style="font-weight:800;margin-bottom:8px;">خطوات التثبيت السريعة على Android أو الكمبيوتر:</div>' +
              '<div class="pwa-m-step"><span class="pwa-m-num">1</span><span>اضغط زر القائمة <strong>⋮</strong> أعلى متصفح Chrome أو Edge.</span></div>' +
              '<div class="pwa-m-step"><span class="pwa-m-num">2</span><span>اختر <strong>تثبيت التطبيق (Install app)</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</span></div>' +
              '<div class="pwa-m-step"><span class="pwa-m-num">3</span><span>اضغط <strong>تثبيت</strong> وستعمل المنصة كتطبيق مستقل بشاشة كاملة.</span></div>') +
        '</div>';
    }

    var card = document.createElement('div');
    card.className = 'pwa-m-card';
    card.innerHTML =
      '<div class="pwa-m-head">' +
        '<img class="pwa-m-logo" src="./icon-192.png" alt="شعار منصة الأستاذ حافظ">' +
        '<div>' +
          '<h2 class="pwa-m-title">تثبيت تطبيق منصة حافظ</h2>' +
          '<div class="pwa-m-sub">سريع • خفيف • يعمل بدون إنترنت</div>' +
        '</div>' +
      '</div>' +
      '<div class="pwa-m-benefits">' +
        '<div class="pwa-m-ben"><b>⚡</b>فتح فوري</div>' +
        '<div class="pwa-m-ben"><b>📶</b>بدون نت</div>' +
        '<div class="pwa-m-ben"><b>🔄</b>تحديث تلقائي</div>' +
      '</div>' +
      bodyHtml +
      (!installed ? '<button type="button" class="pwa-m-secondary" id="hafezPwaCopyLinkBtn">🔗 نسخ رابط المنصة للمتصفح</button>' : '') +
      '<button type="button" class="pwa-m-close" id="hafezPwaCloseModalBtn">إغلاق</button>';

    overlay.appendChild(card);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);

    var promptBtn = document.getElementById('hafezPwaPromptNowBtn');
    if (promptBtn) promptBtn.addEventListener('click', function () { triggerInstall(true); });
    var copyBtn = document.getElementById('hafezPwaCopyLinkBtn');
    if (copyBtn) copyBtn.addEventListener('click', copyShareLink);
    var closeBtn = document.getElementById('hafezPwaCloseModalBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }

  async function triggerInstall(fromModal) {
    if (isStandaloneMode()) {
      notify('✅ التطبيق مثبّت بالفعل على جهازك.');
      closeModal();
      syncUI();
      return true;
    }
    if (!deferredPrompt) {
      if (!fromModal) openInstallModal();
      return false;
    }
    try {
      await deferredPrompt.prompt();
      var choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        deferredPrompt = null;
        closeModal();
        syncUI();
        notify('🎉 تم تثبيت منصة الأستاذ حافظ على جهازك بنجاح!');
        return true;
      }
      if (fromModal) closeModal();
      return false;
    } catch (_) {
      openInstallModal();
      return false;
    }
  }

  function ensureBanner() {
    var content = document.querySelector('#homeScreen .content');
    if (!content) return;
    var existing = document.getElementById(BANNER_ID);
    if (!existing) {
      existing = document.createElement('div');
      existing.id = BANNER_ID;
      existing.dir = 'rtl';
      existing.innerHTML =
        '<img class="pwa-b-icon" src="./icon-192.png" alt="منصة حافظ">' +
        '<div class="pwa-b-text">' +
          '<div class="pwa-b-title">📲 ثبّت منصة الأستاذ حافظ كتطبيق</div>' +
          '<div class="pwa-b-sub">وصول أسرع من الشاشة الرئيسية وتصفح بدون إنترنت</div>' +
        '</div>' +
        '<div class="pwa-b-actions">' +
          '<button type="button" class="pwa-b-install" id="hafezPwaBannerBtn">تثبيت</button>' +
          '<button type="button" class="pwa-b-close" id="hafezPwaBannerClose" aria-label="إخفاء مؤقتًا">×</button>' +
        '</div>';
      content.insertBefore(existing, content.firstChild);
      var btn = document.getElementById('hafezPwaBannerBtn');
      if (btn) btn.addEventListener('click', function () { triggerInstall(false); });
      var close = document.getElementById('hafezPwaBannerClose');
      if (close) close.addEventListener('click', function () {
        setBannerDismissed();
        existing.classList.add('is-hidden');
      });
    }
    var shouldHide = isStandaloneMode() || isBannerDismissed();
    existing.classList.toggle('is-hidden', shouldHide);
  }

  function ensureToolButton() {
    var grid = document.querySelector('#homeScreen .tools-grid');
    if (!grid) return;
    var btn = document.getElementById(TOOL_ID);
    if (!btn) {
      btn = document.createElement('div');
      btn.id = TOOL_ID;
      btn.className = 'tool-btn';
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.setAttribute('aria-label', 'تثبيت التطبيق');
      btn.innerHTML =
        '<div class="tool-icon" style="background:#E8F5E9;color:#1B5E20;">📲</div>' +
        '<div class="tool-label">تثبيت</div>';
      btn.addEventListener('click', function () { triggerInstall(false); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerInstall(false); }
      });
      var updateBtn = grid.querySelector('[onclick*="openAppUpdate"]');
      if (updateBtn && updateBtn.nextSibling) grid.insertBefore(btn, updateBtn.nextSibling);
      else grid.appendChild(btn);
    }
    btn.style.display = isStandaloneMode() ? 'none' : '';
  }

  function ensureProfileEntry() {
    var content = document.querySelector('#profileScreen .content');
    if (!content) return;
    var entry = document.getElementById(PROFILE_ENTRY_ID);
    if (!entry) {
      entry = document.createElement('div');
      entry.id = PROFILE_ENTRY_ID;
      entry.className = 'menu-item';
      entry.setAttribute('role', 'button');
      entry.setAttribute('tabindex', '0');
      entry.addEventListener('click', function () { triggerInstall(false); });
      entry.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerInstall(false); }
      });
      var titles = Array.from(content.querySelectorAll('.section-title'));
      var settingsTitle = titles.find(function (el) { return el.textContent.indexOf('الإعدادات') >= 0; });
      if (settingsTitle && settingsTitle.parentNode) settingsTitle.parentNode.insertBefore(entry, settingsTitle.nextSibling);
      else content.appendChild(entry);
    }
    var installed = isStandaloneMode();
    entry.innerHTML =
      '<span style="font-size:26px;">' + (installed ? '✅' : '📲') + '</span>' +
      '<span style="flex:1;font-weight:700;">' + (installed ? 'التطبيق مثبّت على جهازك' : 'تثبيت التطبيق على الجهاز') + '</span>' +
      (installed
        ? '<span class="pwa-status-badge">مفعّل</span>'
        : '<span style="color:#999;font-size:24px;">‹</span>');
  }

  function syncOfflineIndicator() {
    var online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    var existing = document.getElementById(OFFLINE_ID);
    if (online) {
      if (existing) existing.remove();
      return;
    }
    ensureStyles();
    if (!existing && document.body) {
      existing = document.createElement('div');
      existing.id = OFFLINE_ID;
      existing.setAttribute('role', 'status');
      existing.innerHTML = '<span class="pwa-dot"></span><span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة</span>';
      document.body.appendChild(existing);
    }
  }

  function syncUI() {
    ensureStyles();
    ensureBanner();
    ensureToolButton();
    ensureProfileEntry();
    syncOfflineIndicator();
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    syncUI();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    closeModal();
    syncUI();
    notify('🎉 تم تثبيت منصة الأستاذ حافظ على جهازك بنجاح!');
  });

  window.addEventListener('online', function () {
    syncOfflineIndicator();
  });
  window.addEventListener('offline', function () {
    syncOfflineIndicator();
  });

  if (window.matchMedia) {
    try {
      var mq = window.matchMedia('(display-mode: standalone)');
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', syncUI);
    } catch (_) {}
  }

  window.openPwaInstall = function () { triggerInstall(false); };
  window.showPwaInstallGuide = openInstallModal;
  window.isPwaInstalled = isStandaloneMode;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      syncUI();
      setTimeout(syncUI, 1500);
    });
  } else {
    syncUI();
    setTimeout(syncUI, 1500);
  }
})();
