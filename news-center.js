/* مركز الأخبار المباشر من المصادر الرسمية (مستوحى من قسم أخبار كيب بوك) */
(function () {
  'use strict';

  var SAVED_NEWS_KEY = 'ta3lemy_kb_saved_news_v1';
  var CUSTOM_FEEDS_KEY = 'ta3lemy_kb_custom_feeds_v1';
  var STYLE_ID = 'hafezNewsCenterStyles';
  var SCREEN_ID = 'newsCenterScreen';

  var CATEGORIES = [
    { id: 'all', label: 'كل المصادر', icon: '🌐' },
    { id: 'edu', label: 'تعليم وأزهر', icon: '🎓' },
    { id: 'egypt', label: 'صحافة مصر', icon: '🇪🇬' },
    { id: 'arab', label: 'عربي وعاجل', icon: '📰' },
    { id: 'world', label: 'دولي', icon: '🌍' },
    { id: 'sports', label: 'رياضة', icon: '⚽' },
    { id: 'clubs', label: 'أخبار الأندية', icon: '🏆' },
    { id: 'economy', label: 'اقتصاد', icon: '📈' },
    { id: 'tech', label: 'تكنولوجيا', icon: '💡' },
    { id: 'custom', label: 'روابط مضافة', icon: '➕' }
  ];

  var state = {
    category: 'all',
    sourceId: '',
    customFeedUrl: '',
    customFeedName: '',
    query: '',
    items: [],
    sources: [],
    loading: false,
    error: ''
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function safeUrl(v) {
    try {
      var u = new URL(String(v || '').trim());
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
    } catch (_) { return ''; }
  }

  function readJson(k, fb) {
    try { var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : fb; } catch (_) { return fb; }
  }

  function writeJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function notify(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
    else console.log('[news-center]', msg);
  }

  function relativeAr(ts) {
    var diff = Math.max(0, Math.floor((Date.now() - (Number(ts) || Date.now())) / 1000));
    if (diff < 60) return 'الآن';
    if (diff < 3600) return 'منذ ' + Math.floor(diff / 60) + ' د';
    if (diff < 86400) return 'منذ ' + Math.floor(diff / 3600) + ' س';
    return 'منذ ' + Math.floor(diff / 86400) + ' يوم';
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + SCREEN_ID + ' .nc-top-actions{display:flex;align-items:center;gap:6px}',
      '#' + SCREEN_ID + ' .nc-search-wrap{display:flex;gap:8px;margin-bottom:10px}',
      '#' + SCREEN_ID + ' .nc-search{flex:1;display:flex;align-items:center;gap:8px;background:var(--kb-card,#fff);border:1px solid var(--kb-border,#dce9e7);border-radius:14px;padding:9px 12px;box-shadow:0 2px 8px rgba(0,0,0,.04)}',
      '#' + SCREEN_ID + ' .nc-search input{flex:1;border:0;outline:0;background:transparent;font:inherit;font-size:13.5px;color:inherit}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-search{background:#1E1E1E;border-color:#333;color:#f1f5f9}',
      '#' + SCREEN_ID + ' .nc-chip-btn{border:1px solid var(--kb-border,#cfd8dc);background:var(--kb-card,#fff);color:#334155;border-radius:12px;padding:8px 11px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-chip-btn{background:#27272a;border-color:#3f3f46;color:#e2e8f0}',
      '#' + SCREEN_ID + ' .nc-pills{display:flex;gap:7px;overflow-x:auto;padding:2px 1px 10px;scrollbar-width:thin}',
      '#' + SCREEN_ID + ' .nc-pill{white-space:nowrap;border:1px solid var(--kb-border,#cfd8dc);background:var(--kb-card,#fff);color:#334155;border-radius:999px;padding:7px 13px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:all .15s}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-pill{background:#27272a;border-color:#3f3f46;color:#e2e8f0}',
      '#' + SCREEN_ID + ' .nc-pill.is-active{background:var(--primary,#2E7D32);border-color:var(--primary,#2E7D32);color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.14)}',
      '#' + SCREEN_ID + ' .nc-sub-sources{display:flex;gap:6px;overflow-x:auto;padding:0 1px 12px}',
      '#' + SCREEN_ID + ' .nc-src-chip{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;border:1px solid var(--kb-border,#e2e8f0);background:var(--kb-card,#f8fafc);color:#334155;border-radius:10px;padding:5px 10px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
      '#' + SCREEN_ID + ' .nc-src-chip img{width:15px;height:15px;border-radius:4px;object-fit:contain}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-src-chip{background:#1f2937;border-color:#374151;color:#e5e7eb}',
      '#' + SCREEN_ID + ' .nc-src-chip.is-active{border-color:var(--primary,#2E7D32);background:var(--primary-pale,#E8F5E9);color:var(--primary,#2E7D32)}',
      '#' + SCREEN_ID + ' .nc-community-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--primary-pale,#E8F5E9);border:1px solid var(--primary-soft,#A5D6A7);border-radius:14px;padding:10px 13px;margin-bottom:12px;font-size:12.5px;color:var(--primary-dark,#1B5E20);font-weight:700}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-community-bar{background:#1a2e1d;border-color:#2e5931;color:#a5d6a7}',
      '#' + SCREEN_ID + ' .nc-community-btn{border:0;border-radius:10px;padding:7px 12px;background:var(--primary,#2E7D32);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}',
      '#' + SCREEN_ID + ' .nc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}',
      '#' + SCREEN_ID + ' .nc-card{display:flex;flex-direction:column;background:var(--kb-card,#fff);border:1px solid var(--kb-border,#e2e8f0);border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.05);transition:transform .16s ease,border-color .16s ease}',
      '#' + SCREEN_ID + ' .nc-card:hover{transform:translateY(-2px);border-color:var(--primary-soft,#A5D6A7)}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-card{background:#1E1E1E;border-color:#333;color:#f1f5f9}',
      '#' + SCREEN_ID + ' .nc-thumb{position:relative;width:100%;aspect-ratio:16/9;background:linear-gradient(135deg,var(--primary-pale,#E8F5E9),#e2e8f0);overflow:hidden;display:grid;place-items:center;font-size:38px}',
      '#' + SCREEN_ID + ' .nc-thumb img{width:100%;height:100%;object-fit:cover;display:block}',
      '#' + SCREEN_ID + ' .nc-body{padding:12px 13px;display:flex;flex-direction:column;flex:1;gap:6px}',
      '#' + SCREEN_ID + ' .nc-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;color:#64748b}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-meta{color:#94a3b8}',
      '#' + SCREEN_ID + ' .nc-source-badge{display:inline-flex;align-items:center;gap:5px;color:var(--primary,#2E7D32);font-weight:800}',
      '#' + SCREEN_ID + ' .nc-source-badge img{width:14px;height:14px;border-radius:3px}',
      '#' + SCREEN_ID + ' .nc-title{margin:0;font-size:14.5px;font-weight:800;line-height:1.55;color:#0f172a;text-decoration:none}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-title{color:#f8fafc}',
      '#' + SCREEN_ID + ' .nc-summary{margin:0;font-size:12px;line-height:1.65;color:#475569;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-summary{color:#cbd5e1}',
      '#' + SCREEN_ID + ' .nc-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:9px;border-top:1px solid var(--kb-border,#edf2f7)}',
      '#' + SCREEN_ID + ' .nc-read{display:inline-flex;align-items:center;gap:5px;text-decoration:none;color:var(--primary,#2E7D32);font-size:12px;font-weight:800}',
      '#' + SCREEN_ID + ' .nc-act-btn{border:1px solid var(--kb-border,#e2e8f0);background:transparent;color:#475569;border-radius:9px;padding:4px 9px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
      'body.dark-mode #' + SCREEN_ID + ' .nc-act-btn{border-color:#3f3f46;color:#cbd5e1}',
      '#' + SCREEN_ID + ' .nc-act-btn.is-saved{background:var(--primary-pale,#E8F5E9);border-color:var(--primary,#2E7D32);color:var(--primary,#2E7D32)}',
      '#' + SCREEN_ID + ' .nc-status{text-align:center;padding:28px 16px;color:#64748b;font-size:13.5px;line-height:1.8}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function ensureScreen() {
    ensureStyles();
    var screen = document.getElementById(SCREEN_ID);
    if (screen) return screen;
    screen = document.createElement('div');
    screen.id = SCREEN_ID;
    screen.className = 'screen';
    screen.innerHTML =
      '<div class="top-bar">' +
        '<button class="icon-btn" onclick="goBack()" aria-label="رجوع">→</button>' +
        '<div class="logo"><span>📰 مركز الأخبار</span></div>' +
        '<div class="nc-top-actions">' +
          '<button type="button" class="icon-btn" id="ncAddFeedBtn" title="إضافة مصدر RSS" aria-label="إضافة مصدر RSS">＋</button>' +
          '<button type="button" class="icon-btn" id="ncRefreshBtn" title="تحديث الأخبار" aria-label="تحديث الأخبار">↻</button>' +
        '</div>' +
      '</div>' +
      '<div class="content" style="max-width:980px;margin:0 auto;width:100%;">' +
        '<div class="nc-community-bar">' +
          '<span>👥 منشورات الأعضاء ومجتمع المنصة</span>' +
          '<button type="button" class="nc-community-btn" id="ncOpenCommunityBtn">فتح أخبار فيسبوك</button>' +
        '</div>' +
        '<div class="nc-search-wrap">' +
          '<div class="nc-search"><span>🔍</span><input id="ncSearchInput" type="search" placeholder="ابحث في العناوين أو المصادر..."></div>' +
          '<button type="button" class="nc-chip-btn" id="ncSavedOnlyBtn">🔖 المحفوظة</button>' +
        '</div>' +
        '<div id="ncCategoryPills" class="nc-pills"></div>' +
        '<div id="ncSubSources" class="nc-sub-sources"></div>' +
        '<div id="ncFeedBody"></div>' +
      '</div>';
    document.body.appendChild(screen);

    document.getElementById('ncRefreshBtn').onclick = function () { fetchNews(true); };
    document.getElementById('ncAddFeedBtn').onclick = openAddCustomFeedModal;
    document.getElementById('ncOpenCommunityBtn').onclick = function () {
      if (typeof window.openSocialCommunityNews === 'function') window.openSocialCommunityNews();
      else notify('قسم منشورات الأعضاء غير متاح الآن.');
    };
    document.getElementById('ncSavedOnlyBtn').onclick = function () {
      if (typeof window.openSavedHub === 'function') window.openSavedHub('news');
      else notify('افتح المحفوظات من القائمة الشاملة.');
    };
    document.getElementById('ncSearchInput').addEventListener('input', function (e) {
      state.query = String(e.target.value || '').trim().toLowerCase();
      renderArticles();
    });
    return screen;
  }

  function renderPills() {
    var host = document.getElementById('ncCategoryPills');
    if (!host) return;
    host.innerHTML = CATEGORIES.map(function (c) {
      var active = state.category === c.id;
      return '<button type="button" class="nc-pill' + (active ? ' is-active' : '') + '" data-nc-cat="' + esc(c.id) + '">' + c.icon + ' ' + esc(c.label) + '</button>';
    }).join('');
    host.querySelectorAll('[data-nc-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.category = btn.getAttribute('data-nc-cat') || 'all';
        state.sourceId = '';
        state.customFeedUrl = '';
        renderPills();
        renderSubSources();
        fetchNews(false);
      });
    });
  }

  function renderSubSources() {
    var host = document.getElementById('ncSubSources');
    if (!host) return;
    if (state.category === 'custom') {
      var custom = readJson(CUSTOM_FEEDS_KEY, []) || [];
      if (!custom.length) {
        host.innerHTML = '<button type="button" class="nc-src-chip" id="ncAddFirstFeed">＋ أضف رابط RSS مفضل لديك</button>';
        var addB = document.getElementById('ncAddFirstFeed');
        if (addB) addB.onclick = openAddCustomFeedModal;
        return;
      }
      host.innerHTML = custom.map(function (cf, idx) {
        var active = state.customFeedUrl === cf.url;
        return '<button type="button" class="nc-src-chip' + (active ? ' is-active' : '') + '" data-nc-custom="' + idx + '">🔗 ' + esc(cf.name) + '</button>';
      }).join('');
      host.querySelectorAll('[data-nc-custom]').forEach(function (b) {
        b.addEventListener('click', function () {
          var cf = custom[Number(b.getAttribute('data-nc-custom'))];
          if (!cf) return;
          state.customFeedUrl = cf.url;
          state.customFeedName = cf.name;
          renderSubSources();
          fetchNews(false);
        });
      });
      return;
    }

    var matching = state.sources.filter(function (s) {
      return state.category !== 'all' && s.category === state.category;
    });
    if (!matching.length) { host.innerHTML = ''; return; }
    var html = '<button type="button" class="nc-src-chip' + (!state.sourceId ? ' is-active' : '') + '" data-nc-src="">كل القسم</button>';
    html += matching.map(function (s) {
      var active = state.sourceId === s.id;
      var fav = s.domain ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(s.domain) + '&sz=32' : '';
      return '<button type="button" class="nc-src-chip' + (active ? ' is-active' : '') + '" data-nc-src="' + esc(s.id) + '">' +
        (fav ? '<img src="' + esc(fav) + '" alt="" loading="lazy">' : '') + esc(s.name) + '</button>';
    }).join('');
    host.innerHTML = html;
    host.querySelectorAll('[data-nc-src]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sourceId = b.getAttribute('data-nc-src') || '';
        renderSubSources();
        fetchNews(false);
      });
    });
  }

  function isSaved(link) {
    var list = readJson(SAVED_NEWS_KEY, []) || [];
    return list.some(function (x) { return x.link === link; });
  }

  function toggleSaveArticle(item) {
    var list = readJson(SAVED_NEWS_KEY, []) || [];
    var idx = list.findIndex(function (x) { return x.link === item.link; });
    if (idx >= 0) {
      list.splice(idx, 1);
      writeJson(SAVED_NEWS_KEY, list);
      notify('تمت إزالة الخبر من المحفوظات.');
      return false;
    }
    list.unshift({
      title: item.title,
      link: item.link,
      sourceName: item.sourceName,
      date: new Date().toLocaleDateString('ar-EG')
    });
    writeJson(SAVED_NEWS_KEY, list.slice(0, 60));
    notify('🔖 تم حفظ الخبر في المحفوظات.');
    return true;
  }

  function renderArticles() {
    var body = document.getElementById('ncFeedBody');
    if (!body) return;
    if (state.loading) {
      body.innerHTML = '<div class="nc-status">⏳ جاري جلب أحدث الأخبار من المصادر…</div>';
      return;
    }
    if (state.error) {
      body.innerHTML = '<div class="nc-status">⚠️ ' + esc(state.error) + '<br><button type="button" class="nc-community-btn" style="margin-top:10px;" id="ncRetryBtn">إعادة المحاولة</button></div>';
      var r = document.getElementById('ncRetryBtn');
      if (r) r.onclick = function () { fetchNews(true); };
      return;
    }
    var list = state.items.filter(function (it) {
      if (!state.query) return true;
      return String(it.title || '').toLowerCase().indexOf(state.query) !== -1 ||
        String(it.sourceName || '').toLowerCase().indexOf(state.query) !== -1 ||
        String(it.summary || '').toLowerCase().indexOf(state.query) !== -1;
    });
    if (!list.length) {
      body.innerHTML = '<div class="nc-status">لا توجد أخبار مطابقة حاليًا في هذا القسم.</div>';
      return;
    }

    body.innerHTML = '<div class="nc-grid">' + list.map(function (it, idx) {
      var img = safeUrl(it.imageUrl);
      var link = safeUrl(it.link);
      var saved = isSaved(link);
      var fav = it.sourceDomain ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(it.sourceDomain) + '&sz=32' : '';
      return '<article class="nc-card">' +
        '<a class="nc-thumb" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' +
          (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '<span>📰</span>') +
        '</a>' +
        '<div class="nc-body">' +
          '<div class="nc-meta">' +
            '<span class="nc-source-badge">' + (fav ? '<img src="' + esc(fav) + '" alt="" loading="lazy">' : '') + esc(it.sourceName) + '</span>' +
            '<span>' + esc(relativeAr(it.timestamp)) + '</span>' +
          '</div>' +
          '<a class="nc-title" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(it.title) + '</a>' +
          (it.summary ? '<p class="nc-summary">' + esc(it.summary) + '</p>' : '') +
          '<div class="nc-actions">' +
            '<a class="nc-read" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">قراءة من المصدر ↗</a>' +
            '<div style="display:flex;gap:5px;">' +
              '<button type="button" class="nc-act-btn' + (saved ? ' is-saved' : '') + '" data-nc-save="' + idx + '">' + (saved ? '★ محفوظ' : '☆ حفظ') + '</button>' +
              '<button type="button" class="nc-act-btn" data-nc-share="' + idx + '">مشاركة</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';

    body.querySelectorAll('[data-nc-save]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var it = list[Number(btn.getAttribute('data-nc-save'))];
        if (!it) return;
        var nowSaved = toggleSaveArticle(it);
        btn.classList.toggle('is-saved', nowSaved);
        btn.textContent = nowSaved ? '★ محفوظ' : '☆ حفظ';
      });
    });
    body.querySelectorAll('[data-nc-share]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var it = list[Number(btn.getAttribute('data-nc-share'))];
        if (!it) return;
        if (navigator.share) {
          navigator.share({ title: it.title, url: it.link }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(it.title + '\n' + it.link).then(function () { notify('تم نسخ رابط الخبر.'); }).catch(function () {});
        }
      });
    });
  }

  async function fetchNews(force) {
    if (state.category === 'custom' && !state.customFeedUrl) {
      var list = readJson(CUSTOM_FEEDS_KEY, []) || [];
      if (!list.length) {
        state.items = [];
        state.loading = false;
        state.error = '';
        var b = document.getElementById('ncFeedBody');
        if (b) b.innerHTML = '<div class="nc-status">لم تضف أي رابط RSS بعد — اضغط زر <strong>＋</strong> بالأعلى لإضافة موقعك الإخباري المفضل.</div>';
        return;
      }
      state.customFeedUrl = list[0].url;
      state.customFeedName = list[0].name;
      renderSubSources();
    }

    state.loading = true;
    state.error = '';
    renderArticles();

    var qs = '?category=' + encodeURIComponent(state.category);
    if (state.sourceId) qs += '&source=' + encodeURIComponent(state.sourceId);
    if (state.customFeedUrl) qs += '&customUrl=' + encodeURIComponent(state.customFeedUrl) + '&customName=' + encodeURIComponent(state.customFeedName || 'مصدر مخصص');
    if (force) qs += '&refresh=1';

    try {
      var r = await fetch('/api/news-feed' + qs, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var data = await r.json();
      if (!data || !data.ok) throw new Error((data && data.error) || 'تعذر قراءة الأخبار');
      if (Array.isArray(data.sources) && data.sources.length) state.sources = data.sources;
      state.items = Array.isArray(data.items) ? data.items : [];
      state.loading = false;
      renderSubSources();
      renderArticles();
    } catch (_) {
      state.loading = false;
      state.error = 'تعذر جلب الأخبار من الخادم الآن. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.';
      renderArticles();
    }
  }

  function openAddCustomFeedModal() {
    var old = document.getElementById('ncCustomModal');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'ncCustomModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="إضافة مصدر أخبار RSS">' +
        '<div class="kb-sheet-head"><h2>➕ إضافة مصدر أخبار RSS</h2><button type="button" class="kb-close-btn" id="ncCustClose">×</button></div>' +
        '<form id="ncCustForm" style="display:grid;gap:10px;">' +
          '<input id="ncCustName" class="form-input" required maxlength="60" placeholder="اسم المصدر (مثال: موقع أخباري مفضل)">' +
          '<input id="ncCustUrl" class="form-input" type="url" required placeholder="https://example.com/rss.xml" style="direction:ltr;text-align:left;">' +
          '<button type="submit" class="kb-primary-btn">حفظ المصدر وجلب أخباره</button>' +
        '</form>' +
      '</div>';
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    document.getElementById('ncCustClose').onclick = function () { overlay.remove(); };
    document.getElementById('ncCustForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = String(document.getElementById('ncCustName').value || '').trim();
      var url = safeUrl(document.getElementById('ncCustUrl').value || '');
      if (!name || !url || url.indexOf('https://') !== 0) return notify('أدخل اسم المصدر ورابط HTTPS صالحًا.');
      var list = readJson(CUSTOM_FEEDS_KEY, []) || [];
      list.unshift({ name: name, url: url });
      writeJson(CUSTOM_FEEDS_KEY, list.slice(0, 15));
      state.category = 'custom';
      state.customFeedUrl = url;
      state.customFeedName = name;
      overlay.remove();
      renderPills();
      renderSubSources();
      fetchNews(true);
    });
  }

  function openNewsCenter() {
    ensureScreen();
    try {
      if (typeof window.screenHistory !== 'undefined' && Array.isArray(window.screenHistory) && typeof window.currentScreen !== 'undefined' && window.currentScreen !== SCREEN_ID) {
        window.screenHistory.push(window.currentScreen);
      }
    } catch (_) {}
    if (typeof window.showScreen === 'function') window.showScreen(SCREEN_ID);
    else {
      document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
      document.getElementById(SCREEN_ID).classList.add('active');
    }
    renderPills();
    renderSubSources();
    if (!state.items.length) fetchNews(false);
    else renderArticles();
  }

  function hookOpenNews() {
    if (typeof window.openNews === 'function' && !window.openNews.__kbNewsCenter) {
      window.openSocialCommunityNews = window.openNews;
    }
    var wrapped = function () { openNewsCenter(); };
    wrapped.__kbNewsCenter = true;
    window.openNews = wrapped;
    window.openNewsCenter = openNewsCenter;
  }

  hookOpenNews();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      hookOpenNews();
      setTimeout(hookOpenNews, 1200);
    });
  } else {
    setTimeout(hookOpenNews, 1200);
  }
})();
