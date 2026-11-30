/* التسميع التفاعلي للقرآن الكريم والكلمات (نطق وإملاء) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  // سور محفوظة محليًا لتعمل فورًا حتى دون إنترنت، مع إمكانية جلب أي سورة من المصحف الكامل
  var BUILTIN_SURAHS = [
    {
      number: 1,
      name: 'سورة الفاتحة',
      ayahs: [
        'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        'الرَّحْمَٰنِ الرَّحِيمِ',
        'مَالِكِ يَوْمِ الدِّينِ',
        'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
        'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'
      ]
    },
    {
      number: 103,
      name: 'سورة العصر',
      ayahs: [
        'وَالْعَصْرِ',
        'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ',
        'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ'
      ]
    },
    {
      number: 108,
      name: 'سورة الكوثر',
      ayahs: [
        'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
        'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
        'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ'
      ]
    },
    {
      number: 110,
      name: 'سورة النصر',
      ayahs: [
        'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ',
        'وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا',
        'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا'
      ]
    },
    {
      number: 112,
      name: 'سورة الإخلاص',
      ayahs: [
        'قُلْ هُوَ اللَّهُ أَحَدٌ',
        'اللَّهُ الصَّمَدُ',
        'لَمْ يَلِدْ وَلَمْ يُولَدْ',
        'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ'
      ]
    },
    {
      number: 113,
      name: 'سورة الفلق',
      ayahs: [
        'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
        'مِنْ شَرِّ مَا خَلَقَ',
        'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ',
        'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
        'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'
      ]
    },
    {
      number: 114,
      name: 'سورة الناس',
      ayahs: [
        'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
        'مَلِكِ النَّاسِ',
        'إِلَٰهِ النَّاسِ',
        'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
        'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
        'مِنَ الْجِنَّةِ وَالنَّاسِ'
      ]
    }
  ];

  var WORD_SETS = [
    {
      id: 'kg_primary',
      title: 'رياض الأطفال وابتدائي',
      words: [
        { en: 'Apple', ar: 'تفاحة', ex: 'I eat a red apple.' },
        { en: 'School', ar: 'مدرسة', ex: 'We go to school every morning.' },
        { en: 'Teacher', ar: 'معلم', ex: 'My teacher helps us learn.' },
        { en: 'Book', ar: 'كتاب', ex: 'Open your book on page five.' },
        { en: 'Family', ar: 'عائلة / أسرة', ex: 'I love my family.' },
        { en: 'Water', ar: 'ماء', ex: 'Drink clean water every day.' },
        { en: 'Friend', ar: 'صديق', ex: 'Ahmed is my best friend.' },
        { en: 'Sun', ar: 'شمس', ex: 'The sun shines in the sky.' }
      ]
    },
    {
      id: 'prep',
      title: 'المرحلة الإعدادية',
      words: [
        { en: 'Environment', ar: 'البيئة', ex: 'We must protect our environment.' },
        { en: 'Knowledge', ar: 'المعرفة', ex: 'Reading increases our knowledge.' },
        { en: 'Respect', ar: 'احترام', ex: 'Students show respect to teachers.' },
        { en: 'Success', ar: 'نجاح', ex: 'Hard work leads to success.' },
        { en: 'Journey', ar: 'رحلة', ex: 'We had a wonderful journey to Luxor.' },
        { en: 'Courage', ar: 'شجاعة', ex: 'He spoke with great courage.' },
        { en: 'Science', ar: 'علوم', ex: 'Science helps us understand nature.' },
        { en: 'History', ar: 'تاريخ', ex: 'Egypt has a rich history.' }
      ]
    },
    {
      id: 'sec',
      title: 'الثانوي والبكالوريا',
      words: [
        { en: 'Achievement', ar: 'إنجاز', ex: 'Graduating with honors is a great achievement.' },
        { en: 'Responsibility', ar: 'مسؤولية', ex: 'Time management is your responsibility.' },
        { en: 'Determination', ar: 'إصرار / عزيمة', ex: 'Determination overcomes difficult challenges.' },
        { en: 'Innovation', ar: 'ابتكار', ex: 'Innovation drives modern technology.' },
        { en: 'Confidence', ar: 'ثقة بالنفس', ex: 'Practice builds confidence before exams.' },
        { en: 'Sustainable', ar: 'مستدام', ex: 'Solar energy is a sustainable resource.' },
        { en: 'Opportunity', ar: 'فرصة', ex: 'Every challenge brings a new opportunity.' },
        { en: 'Comprehension', ar: 'فهم واستيعاب', ex: 'Reading comprehension requires focus.' }
      ]
    }
  ];

  var activeTab = 'quran';
  var hideRatio = 0.4; // 0.25 | 0.5 | 0.75 | 0.9
  var selectedSurahNum = 112;
  var currentSurah = BUILTIN_SURAHS[4];
  var revealedTokens = {};
  var loadingSurah = false;

  var wordSetId = 'kg_primary';
  var wordMode = 'list'; // list | dictation
  var dictIdx = 0;
  var dictScore = 0;
  var dictAnswered = false;
  var dictMsg = '';

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function speakEnglish(text, rate) {
    try {
      if (!('speechSynthesis' in window)) {
        if (typeof window.showToast === 'function') window.showToast('النطق الصوتي غير مدعوم في هذا المتصفح');
        return;
      }
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate || 0.95;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function ensureScreen() {
    if (document.getElementById('recitationTrainerScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'recitationTrainerScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#00695c,#00897b)">' +
        '<button class="icon-btn" onclick="goBack()">→</button>' +
        '<div class="logo"><span>🗣️ التسميع التفاعلي والنطق</span></div>' +
        '<div style="width:42px"></div>' +
      '</div>' +
      '<div class="content" id="recitationTrainerContent"></div>';
    document.body.appendChild(screen);
  }

  window.openRecitationTrainer = function (tab) {
    ensureScreen();
    if (tab === 'words' || tab === 'quran') activeTab = tab;
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'recitationTrainerScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('recitationTrainerScreen');
    render();
  };

  async function selectSurah(num) {
    selectedSurahNum = Number(num);
    revealedTokens = {};
    var builtin = BUILTIN_SURAHS.find(function (s) { return s.number === selectedSurahNum; });
    if (builtin) {
      currentSurah = builtin;
      render();
      return;
    }
    loadingSurah = true;
    render();
    try {
      var offline = JSON.parse(localStorage.getItem('offline_quran_full') || 'null');
      if (offline && offline[selectedSurahNum]) {
        var sd = offline[selectedSurahNum];
        currentSurah = {
          number: selectedSurahNum,
          name: sd.name,
          ayahs: (sd.ayahs || []).map(function (a) { return typeof a === 'string' ? a : a.text; })
        };
      } else {
        var r = await fetch('https://api.alquran.cloud/v1/surah/' + selectedSurahNum + '/quran-uthmani');
        var j = await r.json();
        if (j && j.data && Array.isArray(j.data.ayahs)) {
          currentSurah = {
            number: selectedSurahNum,
            name: j.data.name,
            ayahs: j.data.ayahs.map(function (a) { return a.text; })
          };
        }
      }
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('تعذر تحميل السورة — تحقق من الاتصال بالإنترنت');
    }
    loadingSurah = false;
    render();
  }

  function deterministicHide(ayahIdx, wordIdx, ratio) {
    var hash = ((selectedSurahNum * 31 + ayahIdx * 17 + wordIdx * 13) % 100) / 100;
    return hash < ratio;
  }

  function render() {
    var box = document.getElementById('recitationTrainerContent');
    if (!box) return;
    var header =
      '<div class="ss-hero" style="background:linear-gradient(135deg,#004d40,#00796b)">' +
        '<h2>🗣️ التسميع التفاعلي للقرآن والكلمات</h2>' +
        '<p>اختبر حفظك للقرآن بإخفاء الكلمات تدريجيًا، وتدرّب على نطق وإملاء كلمات الإنجليزية بالصوت.</p>' +
      '</div>' +
      '<div class="ss-tabs">' +
        '<button class="ss-tab ' + (activeTab === 'quran' ? 'active' : '') + '" id="rtTabQuran">📖 تسميع القرآن</button>' +
        '<button class="ss-tab ' + (activeTab === 'words' ? 'active' : '') + '" id="rtTabWords">🇬🇧 نطق وإملاء الكلمات</button>' +
      '</div>';

    box.innerHTML = header + (activeTab === 'quran' ? renderQuranTab() : renderWordsTab());
    document.getElementById('rtTabQuran').onclick = function () { activeTab = 'quran'; render(); };
    document.getElementById('rtTabWords').onclick = function () { activeTab = 'words'; render(); };
    bindEvents();
  }

  function renderQuranTab() {
    var surahIndex = [];
    try { surahIndex = JSON.parse(localStorage.getItem('ta3lemy_surahs') || '[]'); } catch (_) {}
    var optionsList = surahIndex.length
      ? surahIndex.map(function (s) { return { number: s.number, name: s.name }; })
      : BUILTIN_SURAHS.map(function (s) { return { number: s.number, name: s.name }; });

    var levels = [
      { r: 0.25, label: 'سهل (25%)' },
      { r: 0.5, label: 'متوسط (50%)' },
      { r: 0.75, label: 'صعب (75%)' },
      { r: 0.92, label: 'حفظ كامل' }
    ];

    var hiddenCount = 0;
    var revealedCount = 0;
    var ayahsHtml = loadingSurah
      ? '<div style="text-align:center;padding:24px">⏳ جاري تحميل الآيات للتسميع...</div>'
      : currentSurah.ayahs.map(function (ayahText, ai) {
          var words = String(ayahText || '').trim().split(/\s+/);
          var wHtml = words.map(function (w, wi) {
            var key = ai + '_' + wi;
            // نُظهر الكلمة الأولى في مستوى 25% و50% للمساعدة
            var shouldHide = wi === 0 && hideRatio < 0.75 ? false : deterministicHide(ai, wi, hideRatio);
            if (!shouldHide) return '<span>' + esc(w) + '</span> ';
            hiddenCount += 1;
            var isRev = !!revealedTokens[key];
            if (isRev) revealedCount += 1;
            return '<span class="blank-word ' + (isRev ? 'revealed' : '') + '" data-rt-word="' + key + '">' + esc(w) + '</span> ';
          }).join('');
          return wHtml + '<span style="color:#b8860b;font-size:17px"> ﴿' + (ai + 1) + '﴾ </span>';
        }).join('');

    return '<div class="ss-card">' +
      '<label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:6px">اختر السورة للتسميع:</label>' +
      '<select class="ss-select" id="rtSurahSelect">' +
        optionsList.map(function (s) {
          return '<option value="' + s.number + '"' + (Number(s.number) === selectedSurahNum ? ' selected' : '') + '>' + s.number + '. ' + esc(s.name) + '</option>';
        }).join('') +
      '</select>' +
      '<div style="font-size:12.5px;font-weight:700;margin-bottom:6px">مستوى إخفاء الكلمات:</div>' +
      '<div class="ss-chips">' +
        levels.map(function (lv) {
          return '<button class="ss-chip ' + (hideRatio === lv.r ? 'active' : '') + '" data-rt-ratio="' + lv.r + '">' + lv.label + '</button>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#4f6154;margin-bottom:8px">' +
        '<span>اضغط على أي فراغ أخضر لكشف الكلمة والتأكد من حفظك</span>' +
        '<span>كُشف ' + revealedCount + ' / ' + hiddenCount + '</span>' +
      '</div>' +
      '<div class="quran-recite-box">' + ayahsHtml + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
        '<button class="ss-btn ss-btn-soft" id="rtHideAllBtn" style="flex:1">🙈 إخفاء الكل مجددًا</button>' +
        '<button class="ss-btn ss-btn-gold" id="rtRevealAllBtn" style="flex:1">👁️ كشف السورة كاملة</button>' +
      '</div>' +
    '</div>';
  }

  function renderWordsTab() {
    var set = WORD_SETS.find(function (w) { return w.id === wordSetId; }) || WORD_SETS[0];
    var html =
      '<div class="ss-chips">' +
        WORD_SETS.map(function (s) {
          return '<button class="ss-chip ' + (s.id === set.id ? 'active' : '') + '" data-ws-id="' + esc(s.id) + '">' + esc(s.title) + '</button>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px">' +
        '<button class="ss-btn ' + (wordMode === 'list' ? 'ss-btn-primary' : 'ss-btn-soft') + '" id="wsModeList" style="flex:1">🔊 نطق وتسميع الكلمات</button>' +
        '<button class="ss-btn ' + (wordMode === 'dictation' ? 'ss-btn-blue' : 'ss-btn-soft') + '" id="wsModeDict" style="flex:1">⌨️ اختبار الإملاء السماعي</button>' +
      '</div>';

    if (wordMode === 'list') {
      html += set.words.map(function (w, i) {
        return '<div class="ss-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
          '<div style="flex:1;text-align:left" dir="ltr">' +
            '<div style="font-size:18px;font-weight:900;color:#1565c0">' + esc(w.en) + '</div>' +
            '<div style="font-size:12px;color:#607080;margin-top:2px">' + esc(w.ex) + '</div>' +
          '</div>' +
          '<div style="text-align:center;min-width:90px">' +
            '<span class="blank-word" id="wmMean_' + i + '" style="font-family:Cairo,sans-serif;font-size:13.5px;font-weight:700;padding:4px 10px" data-wm-toggle="' + i + '">' + esc(w.ar) + '</span>' +
            '<div style="font-size:10.5px;color:#777;margin-top:3px">اضغط للمعنى</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:5px">' +
            '<button class="ss-btn ss-btn-blue" style="min-height:36px;padding:6px 10px;font-size:12px" data-speak-word="' + esc(w.en) + '" data-speak-rate="0.95">🔊 نطق</button>' +
            '<button class="ss-btn ss-btn-soft" style="min-height:32px;padding:4px 10px;font-size:11px" data-speak-word="' + esc(w.en) + '" data-speak-rate="0.65">🐢 بطيء</button>' +
          '</div>' +
        '</div>';
      }).join('');
      return html;
    }

    // وضع الإملاء السماعي
    if (dictIdx >= set.words.length) {
      return html + '<div class="ss-card" style="text-align:center;padding:24px">' +
        '<div style="font-size:46px">🏆</div>' +
        '<h3>انتهى اختبار الإملاء!</h3>' +
        '<p style="font-size:16px;font-weight:800;color:#2e7d32">نتيجتك: ' + dictScore + ' من ' + set.words.length + '</p>' +
        '<button class="ss-btn ss-btn-primary" id="dictRestartBtn" style="margin-top:10px">إعادة الاختبار</button>' +
      '</div>';
    }

    var word = set.words[dictIdx];
    return html + '<div class="ss-card" style="text-align:center">' +
      '<div style="font-size:12.5px;color:#5f6c62;font-weight:700;margin-bottom:10px">كلمة ' + (dictIdx + 1) + ' من ' + set.words.length + ' • النقاط: ' + dictScore + '</div>' +
      '<div style="font-size:16px;font-weight:800;margin-bottom:12px">المعنى بالعربية: <span style="color:#1b5e20">' + esc(word.ar) + '</span></div>' +
      '<div style="display:flex;gap:8px;justify-content:center;margin-bottom:14px">' +
        '<button class="ss-btn ss-btn-blue" data-speak-word="' + esc(word.en) + '" data-speak-rate="0.9">🔊 اسمع الكلمة</button>' +
        '<button class="ss-btn ss-btn-soft" data-speak-word="' + esc(word.en) + '" data-speak-rate="0.6">🐢 نطق بطيء</button>' +
      '</div>' +
      '<input class="ss-input" id="dictInput" dir="ltr" placeholder="Type the English spelling here..." style="text-align:center;font-weight:800;font-size:17px">' +
      (dictMsg ? '<div style="padding:10px;border-radius:10px;margin-bottom:10px;font-size:13.5px;font-weight:700;background:' + (dictMsg.indexOf('✅') === 0 ? '#e8f5e9;color:#1b5e20' : '#ffebee;color:#b71c1c') + '">' + esc(dictMsg) + '</div>' : '') +
      (!dictAnswered
        ? '<button class="ss-btn ss-btn-primary" id="dictCheckBtn" style="width:100%">تحقق من الإملاء ✓</button>'
        : '<button class="ss-btn ss-btn-blue" id="dictNextBtn" style="width:100%">الكلمة التالية ←</button>') +
    '</div>';
  }

  function bindEvents() {
    var sel = document.getElementById('rtSurahSelect');
    if (sel) sel.onchange = function () { selectSurah(sel.value); };

    document.querySelectorAll('[data-rt-ratio]').forEach(function (b) {
      b.onclick = function () {
        hideRatio = Number(b.getAttribute('data-rt-ratio'));
        revealedTokens = {};
        render();
      };
    });

    document.querySelectorAll('[data-rt-word]').forEach(function (el) {
      el.onclick = function () {
        var key = el.getAttribute('data-rt-word');
        revealedTokens[key] = !revealedTokens[key];
        el.classList.toggle('revealed', revealedTokens[key]);
      };
    });

    var hideAll = document.getElementById('rtHideAllBtn');
    if (hideAll) hideAll.onclick = function () { revealedTokens = {}; render(); };

    var revAll = document.getElementById('rtRevealAllBtn');
    if (revAll) revAll.onclick = function () {
      document.querySelectorAll('[data-rt-word]').forEach(function (el) {
        var key = el.getAttribute('data-rt-word');
        revealedTokens[key] = true;
        el.classList.add('revealed');
      });
    };

    document.querySelectorAll('[data-ws-id]').forEach(function (b) {
      b.onclick = function () {
        wordSetId = b.getAttribute('data-ws-id');
        dictIdx = 0;
        dictScore = 0;
        dictAnswered = false;
        dictMsg = '';
        render();
      };
    });

    var mList = document.getElementById('wsModeList');
    if (mList) mList.onclick = function () { wordMode = 'list'; render(); };
    var mDict = document.getElementById('wsModeDict');
    if (mDict) mDict.onclick = function () { wordMode = 'dictation'; dictIdx = 0; dictScore = 0; dictAnswered = false; dictMsg = ''; render(); };

    document.querySelectorAll('[data-speak-word]').forEach(function (b) {
      b.onclick = function () {
        speakEnglish(b.getAttribute('data-speak-word'), Number(b.getAttribute('data-speak-rate') || 0.95));
      };
    });

    document.querySelectorAll('[data-wm-toggle]').forEach(function (el) {
      el.onclick = function () { el.classList.toggle('revealed'); };
    });

    var chk = document.getElementById('dictCheckBtn');
    if (chk) chk.onclick = function () {
      var set = WORD_SETS.find(function (w) { return w.id === wordSetId; }) || WORD_SETS[0];
      var word = set.words[dictIdx];
      var val = (document.getElementById('dictInput').value || '').trim().toLowerCase();
      if (!val) return;
      dictAnswered = true;
      if (val === word.en.toLowerCase()) {
        dictScore += 1;
        dictMsg = '✅ ممتاز! الإملاء صحيح: ' + word.en;
      } else {
        dictMsg = '❌ الصحيح هو: ' + word.en;
      }
      render();
    };

    var nxt = document.getElementById('dictNextBtn');
    if (nxt) nxt.onclick = function () {
      dictIdx += 1;
      dictAnswered = false;
      dictMsg = '';
      render();
    };

    var rst = document.getElementById('dictRestartBtn');
    if (rst) rst.onclick = function () {
      dictIdx = 0;
      dictScore = 0;
      dictAnswered = false;
      dictMsg = '';
      render();
    };
  }
})();
