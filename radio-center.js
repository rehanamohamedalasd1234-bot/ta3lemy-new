/* مركز الإذاعة والراديو + مساحة رفع ملفات MP3 الكبيرة (حتى 2 جيجابايت)
 * مستوحى ومطابق لمحطات راديو «كيب بوك» وميزة الرفع المجزّأ للملفات الكبيرة
 */
(function () {
  'use strict';

  var FAV_KEY = 'ta3lemy_kb_fav_radio_v1';
  var STYLE_ID = 'hafezRadioCenterStyles';
  var SCREEN_ID = 'radioCenterScreen';
  var MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
  var CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB chunks

  var CATEGORIES = [
    { id: 'all', label: 'جميع المحطات', icon: '📻' },
    { id: 'quran', label: 'إذاعة القرآن الكريم', icon: '📖' },
    { id: 'fm', label: 'إذاعات إف إم (FM)', icon: '📡' },
    { id: 'mp3', label: 'إذاعة ملفات MP3', icon: '🎵' },
    { id: 'favorites', label: 'المفضلة', icon: '⭐' }
  ];

  // جميع محطات كيب بوك الرسمية + المحافظ على المحطات السابقة للمنصة
  var PRESET_STATIONS = [
    { id: 'quran-cairo', name: 'إذاعة القرآن الكريم — القاهرة', subtitle: 'البث المباشر من القاهرة للتلاوات والبرامج الدينية', category: 'quran', frequency: '98.2 FM', country: 'مصر', streamUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv', fallbackUrl: 'https://n12.radiojar.com/8s5u5tpdtwzuv', officialUrl: 'https://www.maspero.eg/stream/7' },
    { id: 'quran-makkah', name: 'إذاعة القرآن الكريم — السعودية', subtitle: 'البث المباشر لإذاعة القرآن الكريم من المملكة العربية السعودية', category: 'quran', frequency: '100.0 FM', country: 'السعودية', streamUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv', fallbackUrl: 'https://qurango.net/radio/maher_al_meaqli' },
    { id: 'quran-abdulbasit', name: 'الشيخ عبد الباسط عبد الصمد', subtitle: 'المصحف المجود — تلاوات خاشعة على مدار الساعة', category: 'quran', frequency: 'بث مباشر', country: 'مصر', streamUrl: 'https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad', fallbackUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv' },
    { id: 'quran-minshawi', name: 'الشيخ محمد صديق المنشاوي', subtitle: 'تلاوات خاشعة بصوت فضيلة الشيخ المنشاوي', category: 'quran', frequency: 'بث مباشر', country: 'مصر', streamUrl: 'https://qurango.net/radio/mohammed_siddiq_alminshawi', fallbackUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv' },
    { id: 'quran-husary', name: 'الشيخ محمود خليل الحصري', subtitle: 'المصحف المرتل المتقن على مدار 24 ساعة', category: 'quran', frequency: 'بث مباشر', country: 'مصر', streamUrl: 'https://qurango.net/radio/mahmoud_khalil_alhussary', fallbackUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv' },
    { id: 'quran-alafasy', name: 'الشيخ مشاري راشد العفاسي', subtitle: 'تلاوات قرآنية عطرة برواية حفص عن عاصم', category: 'quran', frequency: 'بث مباشر', country: 'الكويت', streamUrl: 'https://qurango.net/radio/mishary_alafasi', fallbackUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv' },
    { id: 'quran-maher', name: 'الشيخ ماهر المعيقلي', subtitle: 'تلاوات مختارة من الحرم المكي الشريف', category: 'quran', frequency: 'بث مباشر', country: 'السعودية', streamUrl: 'https://qurango.net/radio/maher_al_meaqli', fallbackUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv' },
    { id: 'quran-dosari', name: 'الشيخ ياسر الدوسري', subtitle: 'تلاوات مؤثرة وخاشعة على مدار الساعة', category: 'quran', frequency: 'بث مباشر', country: 'السعودية', streamUrl: 'https://qurango.net/radio/yasser_aldosari', fallbackUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv' },
    { id: 'quran-ajmy', name: 'الشيخ أحمد العجمي', subtitle: 'تلاوات ندية متواصلة بدون انقطاع', category: 'quran', frequency: 'بث مباشر', country: 'السعودية', streamUrl: 'https://qurango.net/radio/ahmad_alajmy', fallbackUrl: 'https://stream.radiojar.com/0tpy1h0kxtzuv' },
    { id: 'quran-sakeenah', name: 'إذاعة آيات السكينة', subtitle: 'تلاوات هادئة مريحة للقلب وطمأنينة النفس', category: 'quran', frequency: 'بث مباشر', country: 'إذاعة متخصصة', streamUrl: 'https://qurango.net/radio/sakeenah', fallbackUrl: 'https://qurango.net/radio/tarateel' },
    { id: 'quran-tafseer', name: 'إذاعة تفسير القرآن الكريم', subtitle: 'تفسير وتدبر آيات الذكر الحكيم على مدار اليوم', category: 'quran', frequency: 'بث مباشر', country: 'إذاعة متخصصة', streamUrl: 'https://qurango.net/radio/tafseer', fallbackUrl: 'https://qurango.net/radio/tarateel' },
    { id: 'quran-kuwait', name: 'إذاعة القرآن الكريم — الكويت', subtitle: 'البث المباشر لإذاعة القرآن الكريم من دولة الكويت', category: 'quran', frequency: 'بث رسمي', country: 'الكويت', streamUrl: 'https://radio.mp3islam.com/listen/quran_radio/radio.mp3', fallbackUrl: 'https://qurango.net/radio/mishary_alafasi', officialUrl: 'https://onlineradiobox.com/kw/quran/' },
    { id: 'quran-algeria', name: 'إذاعة القرآن الكريم — الجزائر', subtitle: 'البث الرسمي لإذاعة القرآن الكريم الجزائرية', category: 'quran', frequency: 'بث رسمي', country: 'الجزائر', streamUrl: 'https://webradio1.tda.dz:8001/Coran_64K.mp3', fallbackUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv' },

    // إذاعات إف إم (FM) من كيب بوك
    { id: 'fm-general-program', name: 'إذاعة البرنامج العام — القاهرة', subtitle: 'البث الرسمي لإذاعة البرنامج العام العريقة من ماسبيرو', category: 'fm', frequency: '107.4 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6dt3&autoplay=1', officialUrl: 'https://www.maspero.eg/stream/10' },
    { id: 'fm-middle-east', name: 'إذاعة الشرق الأوسط', subtitle: 'البث الرسمي لبرامج وفنون ومنوعات إذاعة الشرق الأوسط المصرية', category: 'fm', frequency: '89.5 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6drt&autoplay=1' },
    { id: 'fm-youth-sports', name: 'إذاعة الشباب والرياضة', subtitle: 'البث الرسمي لمباريات الدوري وأخبار الرياضة وبرامج الشباب من ماسبيرو', category: 'fm', frequency: '108.0 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6dzo&autoplay=1' },
    { id: 'fm-onsport', name: 'إذاعة أون سبورت إف إم (On Sport FM)', subtitle: 'تغطية مباشرة للمباريات، التحليلات الكروية، والبرامج الرياضية المصرية', category: 'fm', frequency: '93.7 FM', country: 'مصر', streamUrl: 'https://carina.streamerr.co:2020/stream/OnSportFM' },
    { id: 'fm-radio-masr', name: 'إذاعة راديو مصر — ماسبيرو', subtitle: 'نشرات إخبارية كل ساعة وبرامج حوارية وموسيقى مصرية', category: 'fm', frequency: '88.7 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6dpk&autoplay=1', officialUrl: 'https://www.maspero.eg/stream/8' },
    { id: 'fm-sawt-alarab', name: 'إذاعة صوت العرب — القاهرة', subtitle: 'صوت الأمة العربية، نشرات، وبرامج ثقافية وتاريخية من ماسبيرو', category: 'fm', frequency: '106.3 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6dqq&autoplay=1' },
    { id: 'fm-aghani-maspero', name: 'إذاعة الأغاني المصرية — ماسبيرو', subtitle: 'تراث الطرب الأصيل وأجمل الأغاني المصرية الكلاسيكية 24 ساعة', category: 'fm', frequency: '105.8 FM', country: 'مصر', streamUrl: '', embedUrl: 'https://geo.dailymotion.com/player/xi5eg.html?video=x8n6dyz&autoplay=1' },
    { id: 'fm-9090', name: 'الراديو 9090 إف إم', subtitle: 'أخبار القاهرة، برامج ترفيهية، وحوارات يومية مباشرة', category: 'fm', frequency: '90.9 FM', country: 'مصر', streamUrl: 'https://9090streaming.mobtada.com/9090FMEGYPT', fallbackUrl: 'https://9090streaming.mobtada.com/9090FMEGYPT?type=.mp3' },
    { id: 'fm-nogoum', name: 'راديو هيتس 88.2 — القاهرة', subtitle: 'أشهر الأغاني المصرية والعربية والفقرات الشبابية المباشرة', category: 'fm', frequency: '88.2 FM', country: 'مصر', streamUrl: 'https://radiohits882.radioca.st/;', fallbackUrl: 'https://9090streaming.mobtada.com/9090FMEGYPT' },
    { id: 'fm-nogoumfm-1006', name: 'نجوم FM 100.6', subtitle: 'البث المباشر لإذاعة نجوم إف إم المصرية', category: 'fm', frequency: '100.6 FM', country: 'مصر', streamUrl: 'https://audio.nrpstream.com/listen/nogoumfm/radio.mp3', officialUrl: 'https://www.nogoumfm.net/live-radio-stream/' },
    { id: 'fm-egonair', name: 'راديو إيجونير — القاهرة (Egonair)', subtitle: 'برامج شبابية مصرية، منوعات، وأحدث الأغاني العربية', category: 'fm', frequency: 'بث مباشر', country: 'مصر', streamUrl: 'https://radio.socialgenix.com/8004/stream' },
    { id: 'fm-fayrouz', name: 'إذاعة طرب وأغاني الزمن الجميل', subtitle: 'بث متواصل لروائع فيروز وأم كلثوم وعبد الحليم والطرب العربي الأصيل', category: 'fm', frequency: 'طرب FM', country: 'عربي', streamUrl: 'https://medinatarab.ice.infomaniak.ch/medinatarab-128.mp3', fallbackUrl: 'https://radio.mosaiquefm.net/mosatarab' },
    { id: 'fm-mcd', name: 'مونت كارلو الدولية', subtitle: 'إذاعة إخبارية وثقافية عربية شاملة على مدار الساعة', category: 'fm', frequency: 'MCD FM', country: 'دولي', streamUrl: 'https://montecarlodoualiya128k.ice.infomaniak.ch/mc-doualiya.mp3' },
    { id: 'fm-bbc-arabic', name: 'راديو بي بي سي عربي', subtitle: 'تغطية إخبارية عاجلة ونشرات وتحليلات سياسية واقتصادية', category: 'fm', frequency: 'FM / AM', country: 'دولي', streamUrl: 'https://stream.live.vc.bbcmedia.co.uk/bbc_arabic_radio' },
    { id: 'fm-alaraby', name: 'راديو العربي FM', subtitle: 'برامج ثقافية وحوارية ومختارات موسيقية عربية راقية', category: 'fm', frequency: '99.6 FM', country: 'قطر', streamUrl: 'https://l3.itworkscdn.net/alarabyradiolive/alarabyradio_audio/icecast.audio' },
    { id: 'fm-orient', name: 'إذاعة الشرق — راديو أورينت', subtitle: 'أخبار الجاليات العربية، حوارات ثقافية، ومنوعات موسيقية', category: 'fm', frequency: '94.3 FM', country: 'دولي', streamUrl: 'https://stream.rcs.revma.com/7hnrkawf4p8uv.mp3' },
    { id: 'fm-jeunesse', name: 'جيل إف إم (Jil FM)', subtitle: 'إذاعة الشباب والموسيقى العصرية والبرامج التفاعلية', category: 'fm', frequency: '94.7 FM', country: 'الجزائر', streamUrl: 'https://webradio1.tda.dz:8001/Jeunesse_64K.mp3' },
    { id: 'fm-aswat', name: 'إذاعة أصوات إف إم', subtitle: 'برامج اجتماعية وخدمية وأخبار يومية مباشرة', category: 'fm', frequency: '104.3 FM', country: 'المغرب', streamUrl: 'https://broadcast.ice.infomaniak.ch/aswat-high.mp3' },
    { id: 'fm-sumer', name: 'سومر إف إم — بغداد', subtitle: 'أخبار العراق، برامج صباحية، ومختارات غنائية', category: 'fm', frequency: '99.9 FM', country: 'العراق', streamUrl: 'https://l3.itworkscdn.net/itwaudio/9012/stream' }
  ];

  var state = {
    category: 'all',
    query: '',
    uploadedMp3: [],
    totalUploadedBytes: 0,
    firestoreStations: [],
    loadingUploads: false,
    currentStation: null,
    playbackToken: 0,
    sleepTimerId: null,
    sleepMinutes: 0,
    activeUploadAbort: null,
    uploading: false
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function safeUrl(v) {
    var s = String(v || '').trim();
    if (!s) return '';
    if (s.indexOf('/api/radio/audio/') === 0) return s;
    try {
      var u = new URL(s);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (_) { return ''; }
  }

  function notify(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
    else console.log('[radio-center]', msg);
  }

  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n <= 0) return '0 ميجابايت';
    if (n >= 1024 * 1024 * 1024) return (n / (1024 * 1024 * 1024)).toFixed(2) + ' جيجابايت';
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' ميجابايت';
    return Math.max(1, Math.round(n / 1024)) + ' كيلوبايت';
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function getFavorites() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) { return []; }
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) >= 0;
  }

  function toggleFavorite(id) {
    var list = getFavorites();
    var idx = list.indexOf(id);
    if (idx >= 0) {
      list.splice(idx, 1);
      notify('تمت إزالة المحطة من المفضلة.');
    } else {
      list.unshift(id);
      notify('⭐ تمت إضافة المحطة إلى المفضلة.');
    }
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(0, 100))); } catch (_) {}
    renderList();
    updatePlayerFavBtn();
  }

  function getAllStations() {
    return state.uploadedMp3.concat(state.firestoreStations).concat(PRESET_STATIONS);
  }

  function getFilteredStations() {
    var favs = getFavorites();
    var q = state.query.trim().toLowerCase();
    return getAllStations().filter(function (st) {
      if (state.category === 'favorites' && favs.indexOf(st.id) < 0) return false;
      if (state.category !== 'all' && state.category !== 'favorites' && st.category !== state.category) return false;
      if (!q) return true;
      return String(st.name || '').toLowerCase().indexOf(q) >= 0 ||
        String(st.subtitle || '').toLowerCase().indexOf(q) >= 0 ||
        String(st.country || '').toLowerCase().indexOf(q) >= 0 ||
        String(st.frequency || '').toLowerCase().indexOf(q) >= 0;
    });
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + SCREEN_ID + ' .rc-top-actions{display:flex;align-items:center;gap:6px}',
      '#' + SCREEN_ID + ' .rc-player{background:var(--kb-header-bg,linear-gradient(135deg,var(--primary-dark,#1B5E20),var(--primary,#2E7D32)));color:#fff;border-radius:20px;padding:18px;margin-bottom:14px;box-shadow:0 10px 28px rgba(0,0,0,.18)}',
      '#' + SCREEN_ID + ' .rc-player-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
      '#' + SCREEN_ID + ' .rc-player-title{font-size:17px;font-weight:800;margin:0;line-height:1.4}',
      '#' + SCREEN_ID + ' .rc-player-sub{font-size:12px;opacity:.9;margin-top:2px}',
      '#' + SCREEN_ID + ' .rc-player-status{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.18);padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;margin-bottom:10px}',
      '#' + SCREEN_ID + ' .rc-audio{display:block;width:100%;margin:6px 0 10px;direction:ltr}',
      '#' + SCREEN_ID + ' .rc-embed{display:block;width:100%;height:210px;border:0;border-radius:14px;background:#000;margin:6px 0 10px}',
      '#' + SCREEN_ID + ' .rc-controls{display:flex;flex-wrap:wrap;gap:7px;align-items:center;justify-content:space-between}',
      '#' + SCREEN_ID + ' .rc-ctrl-btn{border:1px solid rgba(255,255,255,.32);background:rgba(255,255,255,.16);color:#fff;border-radius:10px;padding:7px 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      '#' + SCREEN_ID + ' .rc-ctrl-btn:hover{background:rgba(255,255,255,.26)}',
      '#' + SCREEN_ID + ' .rc-upload-banner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;background:var(--primary-pale,#E8F5E9);border:1px solid var(--primary-soft,#A5D6A7);border-radius:16px;padding:12px 14px;margin-bottom:12px}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-upload-banner{background:#1a2e1d;border-color:#2e5931;color:#e2e8f0}',
      '#' + SCREEN_ID + ' .rc-upload-btn{border:0;border-radius:12px;padding:9px 14px;background:var(--primary,#2E7D32);color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}',
      '#' + SCREEN_ID + ' .rc-search{display:flex;align-items:center;gap:8px;background:var(--kb-card,#fff);border:1px solid var(--kb-border,#dce4e0);border-radius:14px;padding:9px 12px;margin-bottom:10px}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-search{background:#1E1E1E;border-color:#333;color:#f1f5f9}',
      '#' + SCREEN_ID + ' .rc-search input{flex:1;border:0;outline:0;background:transparent;font:inherit;font-size:13.5px;color:inherit}',
      '#' + SCREEN_ID + ' .rc-pills{display:flex;gap:7px;overflow-x:auto;padding:2px 1px 12px}',
      '#' + SCREEN_ID + ' .rc-pill{white-space:nowrap;border:1px solid var(--kb-border,#cfd8dc);background:var(--kb-card,#fff);color:#334155;border-radius:999px;padding:7px 13px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-pill{background:#27272a;border-color:#3f3f46;color:#e2e8f0}',
      '#' + SCREEN_ID + ' .rc-pill.is-active{background:var(--primary,#2E7D32);border-color:var(--primary,#2E7D32);color:#fff}',
      '#' + SCREEN_ID + ' .rc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px}',
      '#' + SCREEN_ID + ' .rc-card{display:flex;align-items:center;gap:11px;background:var(--kb-card,#fff);border:1px solid var(--kb-border,#e2e8f0);border-radius:16px;padding:12px;cursor:pointer;transition:transform .14s,border-color .14s}',
      '#' + SCREEN_ID + ' .rc-card:hover{transform:translateY(-1px);border-color:var(--primary-soft,#A5D6A7)}',
      '#' + SCREEN_ID + ' .rc-card.is-playing{border:2px solid var(--primary,#2E7D32);background:var(--primary-pale,#E8F5E9)}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-card{background:#1E1E1E;border-color:#333;color:#f1f5f9}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-card.is-playing{background:#1b2f1f;border-color:var(--primary-light,#4CAF50)}',
      '#' + SCREEN_ID + ' .rc-ico{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:22px;flex-shrink:0;color:#fff;background:linear-gradient(135deg,var(--primary,#2E7D32),var(--primary-light,#4CAF50))}',
      '#' + SCREEN_ID + ' .rc-info{flex:1;min-width:0}',
      '#' + SCREEN_ID + ' .rc-name{font-size:13.5px;font-weight:800;line-height:1.4;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#' + SCREEN_ID + ' .rc-sub{font-size:11.5px;color:#64748b;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-sub{color:#94a3b8}',
      '#' + SCREEN_ID + ' .rc-badges{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}',
      '#' + SCREEN_ID + ' .rc-tag{font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,.06);color:#334155}',
      'body.dark-mode #' + SCREEN_ID + ' .rc-tag{background:rgba(255,255,255,.1);color:#e2e8f0}',
      '#' + SCREEN_ID + ' .rc-side{display:flex;flex-direction:column;align-items:center;gap:6px;flex-shrink:0}',
      '#' + SCREEN_ID + ' .rc-icon-act{border:0;background:transparent;font-size:17px;cursor:pointer;padding:3px 5px;color:#64748b}',
      '#' + SCREEN_ID + ' .rc-icon-act.is-fav{color:#eab308}',
      '.rc-dropzone{border:2px dashed var(--primary-soft,#A5D6A7);background:var(--primary-pale,#E8F5E9);border-radius:16px;padding:20px 14px;text-align:center;cursor:pointer;transition:all .15s}',
      'body.dark-mode .rc-dropzone{background:#1b2c1e;border-color:#3a6a3e;color:#e2e8f0}',
      '.rc-progress-wrap{background:#e2e8f0;border-radius:999px;height:12px;overflow:hidden;margin:10px 0 6px}',
      'body.dark-mode .rc-progress-wrap{background:#334155}',
      '.rc-progress-bar{height:100%;background:linear-gradient(90deg,var(--primary,#2E7D32),var(--primary-light,#4CAF50));width:0%;transition:width .2s ease}',
      '.rc-file-chip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;border:1px solid var(--kb-border,#e2e8f0);background:var(--kb-card,#f8fafc);font-size:12px;margin-top:6px}',
      'body.dark-mode .rc-file-chip{background:#27272a;border-color:#3f3f46;color:#f1f5f9}'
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
        '<div class="logo"><span>📻 الإذاعة والراديو</span></div>' +
        '<div class="rc-top-actions">' +
          '<button type="button" class="icon-btn" id="rcOpenUploadTop" title="رفع ملفات MP3 كبيرة (حتى 2 جيجابايت)" aria-label="رفع ملفات MP3">⬆</button>' +
          '<button type="button" class="icon-btn" id="rcRefreshBtn" title="تحديث القائمة" aria-label="تحديث">↻</button>' +
        '</div>' +
      '</div>' +
      '<div class="content" style="max-width:980px;margin:0 auto;width:100%;">' +
        '<div class="rc-player" id="rcPlayerBox" style="display:none;">' +
          '<div class="rc-player-top">' +
            '<div style="flex:1;min-width:0;">' +
              '<div class="rc-player-status" id="rcPlayerStatus">⏳ جاهز للتشغيل</div>' +
              '<h3 class="rc-player-title" id="rcPlayerTitle">--</h3>' +
              '<div class="rc-player-sub" id="rcPlayerSub">--</div>' +
            '</div>' +
            '<button type="button" class="rc-ctrl-btn" id="rcPlayerFavBtn" title="مفضلة">☆ حفظ</button>' +
          '</div>' +
          '<div id="rcMediaHost"></div>' +
          '<div class="rc-controls">' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="rc-ctrl-btn" id="rcPrevBtn">السابق →</button>' +
              '<button type="button" class="rc-ctrl-btn" id="rcNextBtn">← التالي</button>' +
              '<button type="button" class="rc-ctrl-btn" id="rcSleepBtn">⏱️ مؤقت النوم</button>' +
            '</div>' +
            '<button type="button" class="rc-ctrl-btn" id="rcStopBtn" style="background:rgba(220,38,38,.78);border-color:rgba(255,255,255,.35);">⏹️ إيقاف</button>' +
          '</div>' +
        '</div>' +
        '<div class="rc-upload-banner">' +
          '<div style="flex:1;min-width:200px;">' +
            '<div style="font-size:13.5px;font-weight:800;">🎵 مساحة رفع ملفات MP3 كبيرة (حتى 2 جيجابايت للملف)</div>' +
            '<div id="rcStorageInfo" style="font-size:11.5px;opacity:.88;margin-top:2px;">رفع ملف أو عدة ملفات صوتية بتقنية التجزئة مع تشغيل متتالٍ، أو إضافة رابط صوتي مباشر.</div>' +
          '</div>' +
          '<button type="button" class="rc-upload-btn" id="rcOpenUploadBtn">⬆ رفع MP3 / رابط صوتي</button>' +
        '</div>' +
        '<div class="rc-search"><span>🔍</span><input id="rcSearchInput" type="search" placeholder="ابحث باسم المحطة أو القارئ أو الدولة أو التردد..."></div>' +
        '<div class="rc-pills" id="rcCategoryPills"></div>' +
        '<div id="rcStationsHost"></div>' +
      '</div>';
    document.body.appendChild(screen);

    document.getElementById('rcOpenUploadTop').onclick = openMp3UploadModal;
    document.getElementById('rcOpenUploadBtn').onclick = openMp3UploadModal;
    document.getElementById('rcRefreshBtn').onclick = function () { loadUploadedMp3(true); loadFirestoreStations(); };
    document.getElementById('rcStopBtn').onclick = stopCenterPlayback;
    document.getElementById('rcPrevBtn').onclick = function () { stepStation(-1); };
    document.getElementById('rcNextBtn').onclick = function () { stepStation(1); };
    document.getElementById('rcSleepBtn').onclick = cycleSleepTimer;
    document.getElementById('rcPlayerFavBtn').onclick = function () {
      if (state.currentStation) toggleFavorite(state.currentStation.id);
    };
    document.getElementById('rcSearchInput').addEventListener('input', function (e) {
      state.query = String(e.target.value || '');
      renderList();
    });

    return screen;
  }

  function updateStorageBanner() {
    var el = document.getElementById('rcStorageInfo');
    if (!el) return;
    var count = state.uploadedMp3.length;
    el.textContent = count
      ? 'الملفات المضافة: ' + count + ' • المساحة المستخدمة: ' + formatBytes(state.totalUploadedBytes) + ' • الحد الأقصى للملف الواحد: 2 جيجابايت'
      : 'رفع ملف أو عدة ملفات صوتية بتقنية التجزئة (حتى 2 جيجابايت للملف الواحد) أو إضافة رابط صوتي مباشر.';
  }

  function renderPills() {
    var host = document.getElementById('rcCategoryPills');
    if (!host) return;
    var favCount = getFavorites().length;
    var mp3Count = state.uploadedMp3.length + state.firestoreStations.length;
    host.innerHTML = CATEGORIES.map(function (c) {
      var extra = '';
      if (c.id === 'mp3' && mp3Count) extra = ' (' + mp3Count + ')';
      if (c.id === 'favorites' && favCount) extra = ' (' + favCount + ')';
      if (c.id === 'quran') extra = ' (' + PRESET_STATIONS.filter(function (x) { return x.category === 'quran'; }).length + ')';
      if (c.id === 'fm') extra = ' (' + PRESET_STATIONS.filter(function (x) { return x.category === 'fm'; }).length + ')';
      var active = state.category === c.id;
      return '<button type="button" class="rc-pill' + (active ? ' is-active' : '') + '" data-rc-cat="' + esc(c.id) + '">' + c.icon + ' ' + esc(c.label) + extra + '</button>';
    }).join('');
    host.querySelectorAll('[data-rc-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.category = btn.getAttribute('data-rc-cat') || 'all';
        renderPills();
        renderList();
      });
    });
  }

  function iconForStation(st) {
    if (st.category === 'quran') return '📖';
    if (st.category === 'mp3') return '🎵';
    return '📡';
  }

  function renderList() {
    var host = document.getElementById('rcStationsHost');
    if (!host) return;
    var list = getFilteredStations();
    if (!list.length) {
      var emptyMsg = state.category === 'favorites'
        ? 'لا توجد محطات في المفضلة بعد — اضغط ☆ بجانب أي محطة لحفظها هنا.'
        : state.category === 'mp3'
          ? 'لا توجد ملفات MP3 مرفوعة بعد — اضغط زر «⬆ رفع MP3 / رابط صوتي» لرفع ملفات حتى 2 جيجابايت!'
          : 'لا توجد محطات مطابقة لبحثك حاليًا.';
      host.innerHTML = '<div style="text-align:center;padding:32px 16px;color:#64748b;font-size:13.5px;line-height:1.8;">' + emptyMsg + '</div>';
      return;
    }

    host.innerHTML = '<div class="rc-grid">' + list.map(function (st) {
      var playing = state.currentStation && state.currentStation.id === st.id;
      var fav = isFavorite(st.id);
      var sizeTag = st.sizeBytes ? '<span class="rc-tag">' + esc(formatBytes(st.sizeBytes)) + '</span>' : '';
      var durTag = st.durationSec ? '<span class="rc-tag">' + esc(formatDuration(st.durationSec)) + '</span>' : '';
      var canDelete = st.sourceType === 'upload' || st.sourceType === 'link';
      return '<div class="rc-card' + (playing ? ' is-playing' : '') + '" data-rc-play="' + esc(st.id) + '">' +
        '<div class="rc-ico">' + iconForStation(st) + '</div>' +
        '<div class="rc-info">' +
          '<div class="rc-name">' + esc(st.name) + '</div>' +
          '<div class="rc-sub">' + esc(st.subtitle || 'بث مباشر') + '</div>' +
          '<div class="rc-badges">' +
            (st.frequency ? '<span class="rc-tag">' + esc(st.frequency) + '</span>' : '') +
            (st.country ? '<span class="rc-tag">' + esc(st.country) + '</span>' : '') +
            sizeTag + durTag +
          '</div>' +
        '</div>' +
        '<div class="rc-side">' +
          '<button type="button" class="rc-icon-act' + (fav ? ' is-fav' : '') + '" data-rc-fav="' + esc(st.id) + '" aria-label="مفضلة">' + (fav ? '★' : '☆') + '</button>' +
          (canDelete ? '<button type="button" class="rc-icon-act" data-rc-del="' + esc(st.id) + '" title="حذف" aria-label="حذف" style="color:#dc2626;font-size:15px;">🗑️</button>' : '') +
        '</div>' +
      '</div>';
    }).join('') + '</div>';

    host.querySelectorAll('[data-rc-play]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target && e.target.closest && (e.target.closest('[data-rc-fav]') || e.target.closest('[data-rc-del]'))) return;
        var id = card.getAttribute('data-rc-play');
        var st = getAllStations().find(function (x) { return x.id === id; });
        if (st) playCenterStation(st);
      });
    });
    host.querySelectorAll('[data-rc-fav]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleFavorite(btn.getAttribute('data-rc-fav'));
        renderPills();
      });
    });
    host.querySelectorAll('[data-rc-del]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-rc-del');
        deleteUploadedMp3(id);
      });
    });
  }

  function updatePlayerFavBtn() {
    var b = document.getElementById('rcPlayerFavBtn');
    if (!b || !state.currentStation) return;
    var fav = isFavorite(state.currentStation.id);
    b.textContent = fav ? '★ مفضلة' : '☆ حفظ';
  }

  function setPlayerStatus(txt) {
    var el = document.getElementById('rcPlayerStatus');
    if (el) el.textContent = txt;
  }

  function stopCenterPlayback() {
    state.playbackToken += 1;
    var mediaHost = document.getElementById('rcMediaHost');
    if (mediaHost) {
      var aud = mediaHost.querySelector('audio');
      if (aud) { try { aud.pause(); aud.removeAttribute('src'); aud.load(); } catch (_) {} }
      mediaHost.innerHTML = '';
    }
    var box = document.getElementById('rcPlayerBox');
    if (box) box.style.display = 'none';
    state.currentStation = null;
    renderList();
  }

  function stepStation(delta) {
    var list = getFilteredStations();
    if (!list.length) return;
    var curIdx = state.currentStation ? list.findIndex(function (x) { return x.id === state.currentStation.id; }) : -1;
    var nextIdx = curIdx < 0 ? 0 : (curIdx + delta + list.length) % list.length;
    playCenterStation(list[nextIdx]);
  }

  function cycleSleepTimer() {
    var opts = [0, 15, 30, 60];
    var cur = opts.indexOf(state.sleepMinutes);
    var next = opts[(cur + 1) % opts.length];
    state.sleepMinutes = next;
    if (state.sleepTimerId) { clearTimeout(state.sleepTimerId); state.sleepTimerId = null; }
    var btn = document.getElementById('rcSleepBtn');
    if (next === 0) {
      if (btn) btn.textContent = '⏱️ مؤقت النوم';
      notify('تم إيقاف مؤقت النوم.');
    } else {
      if (btn) btn.textContent = '⏱️ إيقاف بعد ' + next + ' د';
      notify('سيتوقف البث تلقائيًا بعد ' + next + ' دقيقة.');
      state.sleepTimerId = setTimeout(function () {
        stopCenterPlayback();
        state.sleepMinutes = 0;
        if (btn) btn.textContent = '⏱️ مؤقت النوم';
        notify('🌙 تم إيقاف الإذاعة تلقائيًا (مؤقت النوم).');
      }, next * 60 * 1000);
    }
  }

  function playCenterStation(st) {
    ensureScreen();
    if (!st) return;
    state.currentStation = st;
    var token = ++state.playbackToken;
    var box = document.getElementById('rcPlayerBox');
    var titleEl = document.getElementById('rcPlayerTitle');
    var subEl = document.getElementById('rcPlayerSub');
    var mediaHost = document.getElementById('rcMediaHost');
    if (box) box.style.display = 'block';
    if (titleEl) titleEl.textContent = st.name || 'محطة إذاعية';
    if (subEl) subEl.textContent = [st.country, st.frequency, st.sizeBytes ? formatBytes(st.sizeBytes) : ''].filter(Boolean).join(' • ') || st.subtitle || '';
    updatePlayerFavBtn();
    renderList();

    if (mediaHost) mediaHost.innerHTML = '';

    // Official embed player (Maspero stations)
    if (st.embedUrl) {
      var emb = safeUrl(st.embedUrl);
      if (emb && mediaHost) {
        setPlayerStatus('▶️ المشغل الرسمي قيد التشغيل...');
        var frame = document.createElement('iframe');
        frame.className = 'rc-embed';
        frame.src = emb;
        frame.title = st.name || 'بث إذاعي رسمي';
        frame.allow = 'autoplay; fullscreen; picture-in-picture';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        mediaHost.appendChild(frame);
        if (st.officialUrl) {
          var a = document.createElement('a');
          a.href = safeUrl(st.officialUrl);
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = 'فتح المصدر الرسمي في صفحة مستقلة ↗';
          a.style.cssText = 'display:inline-block;color:#fff;font-size:12px;text-decoration:underline;margin-bottom:6px;';
          mediaHost.appendChild(a);
        }
        return;
      }
    }

    var urls = [safeUrl(st.streamUrl), safeUrl(st.fallbackUrl)].filter(function (u, i, arr) { return u && arr.indexOf(u) === i; });
    if (!urls.length) {
      setPlayerStatus('⚠️ لا يوجد رابط بث متاح لهذه المحطة.');
      return;
    }

    var audio = document.createElement('audio');
    audio.className = 'rc-audio';
    audio.controls = true;
    audio.autoplay = true;
    audio.setAttribute('playsinline', '');
    audio.preload = st.category === 'mp3' ? 'metadata' : 'none';
    if (mediaHost) mediaHost.appendChild(audio);

    // Sequential auto-advance for MP3 files
    audio.addEventListener('ended', function () {
      if (token !== state.playbackToken) return;
      if (st.category === 'mp3') stepStation(1);
    });

    function tryIdx(idx) {
      if (token !== state.playbackToken) return;
      if (!urls[idx]) {
        setPlayerStatus('❌ تعذر تشغيل البث الآن — جرّب محطة أخرى.');
        return;
      }
      setPlayerStatus(idx === 0 ? '⏳ جارٍ تجهيز البث الصوتي...' : '⏳ جارٍ تجربة الرابط البديل...');
      audio.src = urls[idx];
      audio.load();
      var failed = false;
      var onErr = function () {
        if (failed || token !== state.playbackToken) return;
        failed = true;
        setTimeout(function () { tryIdx(idx + 1); }, 350);
      };
      audio.onerror = onErr;
      audio.onplaying = function () { if (token === state.playbackToken) setPlayerStatus('🔴 يعمل الآن — ' + (st.frequency || 'بث مباشر')); };
      audio.onwaiting = function () { if (token === state.playbackToken) setPlayerStatus('⏳ جارٍ التحميل...'); };
      try {
        var p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function (err) {
            if (token !== state.playbackToken) return;
            if (err && err.name === 'NotAllowedError') setPlayerStatus('اضغط زر ▶ في المشغل لبدء الاستماع.');
            else onErr();
          });
        }
      } catch (_) { onErr(); }
    }
    tryIdx(0);
  }

  async function loadUploadedMp3(showToastOnOk) {
    state.loadingUploads = true;
    try {
      var r = await fetch('/api/radio/uploads', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var data = await r.json();
      if (data && data.ok && Array.isArray(data.items)) {
        state.uploadedMp3 = data.items;
        state.totalUploadedBytes = Number(data.totalBytes) || 0;
        if (Number(data.maxFileBytes) > 0) MAX_FILE_BYTES = Number(data.maxFileBytes);
        if (Number(data.chunkBytes) > 0) CHUNK_BYTES = Number(data.chunkBytes);
        if (showToastOnOk) notify('✅ تم تحديث قائمة الإذاعة والملفات.');
      }
    } catch (_) {}
    state.loadingUploads = false;
    updateStorageBanner();
    renderPills();
    renderList();
  }

  async function loadFirestoreStations() {
    try {
      if (typeof window.db === 'undefined' || !window.db) return;
      var snap = await window.db.collection('station').orderBy('created_at', 'desc').get();
      var list = [];
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        var url = safeUrl(d.url || d.audio_url || d.audioUrl || '');
        if (!url) return;
        list.push({
          id: 'fs_' + doc.id,
          name: d.title || 'ملف صوتي (محطتي)',
          subtitle: 'ملف محفوظ في محطتي الخاصة',
          category: 'mp3',
          frequency: 'محطتي',
          country: 'سحابي',
          streamUrl: url,
          isMp3File: true,
          sourceType: 'firestore'
        });
      });
      state.firestoreStations = list;
      renderPills();
      renderList();
    } catch (_) {}
  }

  async function deleteUploadedMp3(id) {
    if (!id) return;
    try {
      var r = await fetch('/api/radio/upload/' + encodeURIComponent(id), { method: 'DELETE' });
      var data = await r.json();
      if (!r.ok || !data.ok) throw new Error((data && data.error) || 'تعذر الحذف');
      if (state.currentStation && state.currentStation.id === id) stopCenterPlayback();
      notify('🗑️ تم حذف الملف من الإذاعة.');
      await loadUploadedMp3(false);
    } catch (e) {
      notify('❌ ' + (e && e.message ? e.message : 'تعذر الحذف'));
    }
  }

  function detectDurationSec(file) {
    return new Promise(function (resolve) {
      try {
        var url = URL.createObjectURL(file);
        var a = document.createElement('audio');
        a.preload = 'metadata';
        a.onloadedmetadata = function () {
          var d = Number.isFinite(a.duration) ? Math.round(a.duration) : 0;
          URL.revokeObjectURL(url);
          resolve(d);
        };
        a.onerror = function () { URL.revokeObjectURL(url); resolve(0); };
        a.src = url;
      } catch (_) { resolve(0); }
    });
  }

  async function uploadLargeAudioFile(file, meta, onProgress) {
    var totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_BYTES));
    var durationSec = await detectDurationSec(file);

    var initRes = await fetch('/api/radio/upload/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type || 'audio/mpeg',
        sizeBytes: file.size,
        totalChunks: totalChunks,
        title: meta.title,
        subtitle: meta.subtitle,
        frequency: meta.frequency,
        country: meta.country,
        durationSec: durationSec
      })
    });
    var initJson = await initRes.json();
    if (!initRes.ok || !initJson.ok || !initJson.uploadId) {
      throw new Error((initJson && initJson.error) || 'فشل تهيئة رفع الملف.');
    }

    var uploadId = initJson.uploadId;
    var cancelled = false;
    var activeXhr = null;
    state.activeUploadAbort = function () {
      cancelled = true;
      if (activeXhr) { try { activeXhr.abort(); } catch (_) {} }
      fetch('/api/radio/upload/' + encodeURIComponent(uploadId), { method: 'DELETE' }).catch(function () {});
    };

    var sentBytes = 0;
    for (var i = 0; i < totalChunks; i++) {
      if (cancelled) throw new Error('تم إلغاء الرفع.');
      var start = i * CHUNK_BYTES;
      var end = Math.min(file.size, start + CHUNK_BYTES);
      var chunk = file.slice(start, end);

      await new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        activeXhr = xhr;
        xhr.open('POST', '/api/radio/upload/chunk/' + encodeURIComponent(uploadId) + '/' + i, true);
        xhr.timeout = 0;
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');
        xhr.upload.onprogress = function (ev) {
          if (ev.lengthComputable && typeof onProgress === 'function') {
            var cur = Math.min(file.size, sentBytes + ev.loaded);
            onProgress(Math.min(99, Math.round((cur / file.size) * 100)), cur, file.size);
          }
        };
        xhr.onload = function () {
          activeXhr = null;
          try {
            var j = JSON.parse(xhr.responseText || '{}');
            if ((xhr.status >= 200 && xhr.status < 300 && j.ok) || (xhr.status === 409 && typeof j.expectedChunkIndex === 'number' && j.expectedChunkIndex > i)) {
              resolve();
              return;
            }
            reject(new Error(j.error || ('فشل رفع الجزء ' + (i + 1))));
          } catch (_) {
            reject(new Error('استجابة غير صالحة من الخادم.'));
          }
        };
        xhr.onerror = function () { activeXhr = null; reject(new Error('انقطع الاتصال أثناء الرفع.')); };
        xhr.onabort = function () { activeXhr = null; reject(new Error('تم إلغاء الرفع.')); };
        xhr.send(chunk);
      });

      sentBytes = end;
      if (typeof onProgress === 'function') {
        onProgress(Math.min(99, Math.round((sentBytes / file.size) * 100)), sentBytes, file.size);
      }
    }

    var compRes = await fetch('/api/radio/upload/complete/' + encodeURIComponent(uploadId), { method: 'POST' });
    var compJson = await compRes.json();
    state.activeUploadAbort = null;
    if (!compRes.ok || !compJson.ok) {
      throw new Error((compJson && compJson.error) || 'فشل إتمام حفظ الملف.');
    }
    if (typeof onProgress === 'function') onProgress(100, file.size, file.size);
    return compJson.item;
  }

  function openMp3UploadModal() {
    ensureStyles();
    var old = document.getElementById('rcUploadModal');
    if (old) old.remove();

    var mode = 'file';
    var selectedFiles = [];

    var overlay = document.createElement('div');
    overlay.id = 'rcUploadModal';
    overlay.className = 'kb-overlay';
    overlay.dir = 'rtl';
    overlay.innerHTML =
      '<div class="kb-sheet" role="dialog" aria-label="رفع ملفات MP3 كبيرة لإذاعة المنصة">' +
        '<div class="kb-sheet-head"><h2>🎵 رفع MP3 كبير / رابط إذاعي</h2><button type="button" class="kb-close-btn" id="rcUpClose">×</button></div>' +
        '<div class="kb-pill-row">' +
          '<button type="button" class="kb-pill is-active" id="rcModeFile" style="flex:1;">⬆ رفع ملفات MP3 (حتى 2 جيجابايت)</button>' +
          '<button type="button" class="kb-pill" id="rcModeLink" style="flex:1;">🔗 رابط صوتي مباشر</button>' +
        '</div>' +
        '<form id="rcUploadForm" style="display:grid;gap:10px;">' +
          '<input id="rcUpTitle" class="form-input" maxlength="100" placeholder="اسم المحطة أو الملف الصوتي (اختياري عند رفع عدة ملفات)">' +
          '<input id="rcUpSub" class="form-input" maxlength="180" placeholder="وصف مختصر (اختياري)">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
            '<input id="rcUpFreq" class="form-input" maxlength="40" value="MP3 مباشر" placeholder="التردد / النوع">' +
            '<input id="rcUpCountry" class="form-input" maxlength="60" value="إذاعة المنصة" placeholder="الدولة / المصدر">' +
          '</div>' +
          '<div id="rcFileSection">' +
            '<div class="rc-dropzone" id="rcDropZone">' +
              '<div style="font-size:32px;margin-bottom:4px;">🎧</div>' +
              '<div style="font-size:13.5px;font-weight:800;">اضغط هنا لاختيار ملف MP3 أو عدة ملفات معًا</div>' +
              '<div style="font-size:11.5px;opacity:.82;margin-top:3px;">يدعم MP3 / M4A / AAC / WAV / OGG / FLAC — حتى <strong>2 جيجابايت</strong> للملف الواحد</div>' +
              '<input id="rcFileInput" type="file" multiple accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac" style="display:none;">' +
            '</div>' +
            '<div id="rcSelectedList"></div>' +
          '</div>' +
          '<div id="rcLinkSection" style="display:none;">' +
            '<input id="rcLinkUrl" class="form-input" type="url" placeholder="https://example.com/audio.mp3" style="direction:ltr;text-align:left;">' +
          '</div>' +
          '<div id="rcProgressBox" style="display:none;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">' +
              '<span id="rcProgLabel">⏳ جارٍ الرفع...</span>' +
              '<span id="rcProgPct" style="direction:ltr;">0%</span>' +
            '</div>' +
            '<div class="rc-progress-wrap"><div class="rc-progress-bar" id="rcProgBar"></div></div>' +
            '<div id="rcProgBytes" style="font-size:11px;color:#64748b;text-align:left;direction:ltr;"></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="submit" class="kb-primary-btn" id="rcUpSubmit" style="flex:2;">⬆ بدء الرفع والنشر في الإذاعة</button>' +
            '<button type="button" class="kb-soft-btn" id="rcUpCancel" style="flex:1;margin:0;display:none;color:#dc2626;border-color:#fca5a5;">إلغاء الرفع</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay && !state.uploading) overlay.remove();
    });
    document.body.appendChild(overlay);

    var modeFileBtn = document.getElementById('rcModeFile');
    var modeLinkBtn = document.getElementById('rcModeLink');
    var fileSec = document.getElementById('rcFileSection');
    var linkSec = document.getElementById('rcLinkSection');
    var dropZone = document.getElementById('rcDropZone');
    var fileInput = document.getElementById('rcFileInput');
    var selectedHost = document.getElementById('rcSelectedList');
    var submitBtn = document.getElementById('rcUpSubmit');
    var cancelBtn = document.getElementById('rcUpCancel');
    var progBox = document.getElementById('rcProgressBox');
    var progLabel = document.getElementById('rcProgLabel');
    var progPct = document.getElementById('rcProgPct');
    var progBar = document.getElementById('rcProgBar');
    var progBytes = document.getElementById('rcProgBytes');

    function renderSelectedFiles() {
      if (!selectedFiles.length) { selectedHost.innerHTML = ''; return; }
      var total = selectedFiles.reduce(function (s, f) { return s + f.size; }, 0);
      selectedHost.innerHTML =
        '<div style="font-size:11.5px;font-weight:700;color:#64748b;margin-top:8px;">تم اختيار ' + selectedFiles.length + ' ملف • الإجمالي: ' + formatBytes(total) + '</div>' +
        selectedFiles.slice(0, 8).map(function (f) {
          return '<div class="rc-file-chip"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🎵 ' + esc(f.name) + '</span><span style="white-space:nowrap;font-weight:700;">' + formatBytes(f.size) + '</span></div>';
        }).join('');
    }

    function setMode(m) {
      mode = m;
      modeFileBtn.classList.toggle('is-active', m === 'file');
      modeLinkBtn.classList.toggle('is-active', m === 'link');
      fileSec.style.display = m === 'file' ? 'block' : 'none';
      linkSec.style.display = m === 'link' ? 'block' : 'none';
      submitBtn.textContent = m === 'file' ? '⬆ بدء الرفع والنشر في الإذاعة' : '➕ إضافة الرابط للإذاعة';
    }

    modeFileBtn.onclick = function () { setMode('file'); };
    modeLinkBtn.onclick = function () { setMode('link'); };
    dropZone.onclick = function () { if (!state.uploading) fileInput.click(); };
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      if (state.uploading) return;
      if (e.dataTransfer && e.dataTransfer.files) {
        selectedFiles = Array.from(e.dataTransfer.files);
        renderSelectedFiles();
      }
    });
    fileInput.addEventListener('change', function () {
      selectedFiles = Array.from(fileInput.files || []);
      renderSelectedFiles();
    });
    document.getElementById('rcUpClose').onclick = function () {
      if (state.uploading) return notify('انتظر اكتمال الرفع أو اضغط «إلغاء الرفع».');
      overlay.remove();
    };
    cancelBtn.onclick = function () {
      if (typeof state.activeUploadAbort === 'function') state.activeUploadAbort();
    };

    document.getElementById('rcUploadForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (state.uploading) return;

      var title = String(document.getElementById('rcUpTitle').value || '').trim();
      var subtitle = String(document.getElementById('rcUpSub').value || '').trim() || 'ملف MP3 مضاف لإذاعة المنصة';
      var frequency = String(document.getElementById('rcUpFreq').value || '').trim() || 'MP3 مباشر';
      var country = String(document.getElementById('rcUpCountry').value || '').trim() || 'إذاعة المنصة';

      if (mode === 'link') {
        var linkUrl = String(document.getElementById('rcLinkUrl').value || '').trim();
        if (!title || !/^https:\/\//i.test(linkUrl)) {
          return notify('أدخل اسم المحطة ورابط HTTPS صوتي مباشر صالح.');
        }
        submitBtn.disabled = true;
        try {
          var lr = await fetch('/api/radio/uploads/link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: title, subtitle: subtitle, frequency: frequency, country: country, streamUrl: linkUrl })
          });
          var lj = await lr.json();
          if (!lr.ok || !lj.ok) throw new Error((lj && lj.error) || 'تعذر حفظ الرابط.');
          overlay.remove();
          state.category = 'mp3';
          await loadUploadedMp3(false);
          notify('✅ تمت إضافة الرابط إلى إذاعة ملفات MP3.');
        } catch (err) {
          notify('❌ ' + (err && err.message ? err.message : 'فشل الإضافة'));
        } finally {
          submitBtn.disabled = false;
        }
        return;
      }

      if (!selectedFiles.length) return notify('اختر ملف MP3 أو عدة ملفات صوتية أولًا.');
      var oversize = selectedFiles.find(function (f) { return f.size > MAX_FILE_BYTES; });
      if (oversize) return notify('الملف «' + oversize.name + '» يتجاوز 2 جيجابايت.');

      state.uploading = true;
      submitBtn.disabled = true;
      cancelBtn.style.display = 'block';
      progBox.style.display = 'block';
      var doneCount = 0;

      try {
        for (var i = 0; i < selectedFiles.length; i++) {
          var f = selectedFiles[i];
          var baseName = f.name.replace(/\.[^.]+$/, '').trim() || ('ملف صوتي ' + (i + 1));
          var itemTitle = (selectedFiles.length === 1 && title) ? title : (title ? title + ' — ' + baseName : baseName);
          progLabel.textContent = '⏳ رفع (' + (i + 1) + '/' + selectedFiles.length + '): ' + f.name;
          progPct.textContent = '0%';
          progBar.style.width = '0%';

          await uploadLargeAudioFile(f, {
            title: itemTitle.slice(0, 100),
            subtitle: subtitle,
            frequency: frequency,
            country: country
          }, function (pct, loaded, total) {
            progPct.textContent = pct + '%';
            progBar.style.width = pct + '%';
            progBytes.textContent = formatBytes(loaded) + ' / ' + formatBytes(total);
          });
          doneCount += 1;
        }
        state.uploading = false;
        state.activeUploadAbort = null;
        overlay.remove();
        state.category = 'mp3';
        await loadUploadedMp3(false);
        notify(doneCount === 1 ? '✅ تم رفع الملف ونشره في إذاعة MP3 بنجاح!' : '✅ تم رفع ' + doneCount + ' ملفات صوتية للتشغيل المتتالي بنجاح!');
      } catch (err) {
        state.uploading = false;
        state.activeUploadAbort = null;
        submitBtn.disabled = false;
        cancelBtn.style.display = 'none';
        notify('⚠️ ' + (err && err.message ? err.message : 'توقف الرفع.'));
        if (doneCount > 0) loadUploadedMp3(false);
      }
    });
  }

  function openRadioCenter() {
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
    renderList();
    updateStorageBanner();
    loadUploadedMp3(false);
    loadFirestoreStations();
  }

  function hookOpenRadio() {
    if (typeof window.openRadio === 'function' && !window.openRadio.__kbRadioCenter) {
      window.openLegacyRadio = window.openRadio;
    }
    var wrapped = function () { openRadioCenter(); };
    wrapped.__kbRadioCenter = true;
    window.openRadio = wrapped;
    window.openRadioCenter = openRadioCenter;
    window.openMp3UploadModal = openMp3UploadModal;
    window.kbRadioStations = PRESET_STATIONS;
  }

  hookOpenRadio();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      hookOpenRadio();
      setTimeout(hookOpenRadio, 1200);
    });
  } else {
    setTimeout(hookOpenRadio, 1200);
  }
})();
