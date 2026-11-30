/* بنك أخطائي وبطاقات المراجعة السريعة (Flashcards) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var MISTAKES_KEY = 'ta3lemy_mistake_bank_v1';
  var FLASH_CUSTOM_KEY = 'ta3lemy_flashcards_custom_v1';
  var FLASH_PROGRESS_KEY = 'ta3lemy_flashcards_progress_v1';

  var BUILTIN_DECKS = [
    {
      id: 'nahw',
      title: 'النحو والإعراب',
      icon: '✍️',
      cards: [
        { id: 'n1', front: 'ما عمل «كان وأخواتها»؟', back: 'ترفع المبتدأ ويُسمى اسمها، وتنصب الخبر ويُسمى خبرها.', note: 'مثال: كان الجوُّ معتدلًا.' },
        { id: 'n2', front: 'ما عمل «إنَّ وأخواتها»؟', back: 'تنصب المبتدأ ويُسمى اسمها، وترفع الخبر ويُسمى خبرها.', note: 'مثال: إنَّ العلمَ نورٌ.' },
        { id: 'n3', front: 'ما علامة جرّ الممنوع من الصرف إذا جُرِّد من (أل) والإضافة؟', back: 'يُجرّ بالفتحة نيابةً عن الكسرة.', note: 'مثال: صليت في مساجدَ كثيرةٍ.' },
        { id: 'n4', front: 'متى يُنصب الفعل المضارع؟', back: 'إذا سُبق بأداة نصب: أنْ، لن، كي، حتى، لام التعليل.', note: 'علامة النصب الفتحة أو حذف النون في الأفعال الخمسة.' },
        { id: 'n5', front: 'ما إعراب «الاسم الواقع بعد لولا» غالبًا؟', back: 'مبتدأ مرفوع خبره محذوف وجوبًا تقديره (موجود).', note: 'مثال: لولا العلمُ لهلك الناس.' },
        { id: 'n6', front: 'كيف تفرّق بين التمييز والحال؟', back: 'الحال يبيّن هيئة صاحبه ويصلح جوابًا لـ(كيف)، أما التمييز فيُزيل إبهام مفرد أو جملة.', note: 'مثال: جاء الطالبُ مسرورًا (حال) — ازداد الطالبُ علمًا (تمييز).' }
      ]
    },
    {
      id: 'sharia',
      title: 'المواد الشرعية (الأزهر)',
      icon: '🕌',
      cards: [
        { id: 's1', front: 'ما الفرق بين الركن والشرط في العبادات؟', back: 'الركن جزء من ماهية العبادة وداخل فيها (كالركوع)، والشرط خارج عن ماهيتها ويتوقف صحتها عليه (كالوضوء).', note: 'كلاهما لا تصح العبادة بدونه.' },
        { id: 's2', front: 'ما أقسام الحكم العقلي عند أهل السنة؟', back: 'ثلاثة أقسام: الواجب العقلي، والمستحيل العقلي، والجائز العقلي.', note: 'أساس دراسة علم التوحيد.' },
        { id: 's3', front: 'ما شروط الحديث الصحيح الخمسة؟', back: 'اتصال السند، عدالة الرواة، ضبط الرواة، عدم الشذوذ، وعدم العلة القادحة.', note: 'مصطلح الحديث.' },
        { id: 's4', front: 'ما الفرق بين القراءات السبع والحديث المتواتر؟', back: 'القراءة المتواترة هي ما نُقل بالتواتر مع موافقة الرسم العثماني والعربية.', note: 'علوم القرآن والتفسير.' },
        { id: 's5', front: 'ما معنى «المتشابه» في القرآن الكريم؟', back: 'هو ما خفي معناه واستأثر الله بعلمه أو احتمل أكثر من وجه، ويُرد إلى المحكم.', note: 'سورة آل عمران آية 7.' }
      ]
    },
    {
      id: 'math',
      title: 'قوانين الرياضيات',
      icon: '📐',
      cards: [
        { id: 'm1', front: 'ما نظرية فيثاغورس في المثلث القائم؟', back: 'مربع طول الوتر يساوي مجموع مربعي طولي ضلعي القائمة: أ² + ب² = جـ².', note: 'الوتر هو الضلع المقابل للزاوية القائمة.' },
        { id: 'm2', front: 'ما مساحة الدائرة ومحيطها؟', back: 'المساحة = ط × نق² | المحيط = 2 × ط × نق.', note: 'حيث نق = نصف القطر، وط ≈ 3.14.' },
        { id: 'm3', front: 'ما المتطابقة المثلثية الأساسية؟', back: 'جا²(س) + جتا²(س) = 1.', note: 'وكذلك ظا(س) = جا(س) ÷ جتا(س).' },
        { id: 'm4', front: 'ما قانون حجم الأسطوانة الدائرية القائمة؟', back: 'الحجم = مساحة القاعدة × الارتفاع = ط × نق² × ع.', note: 'تُقاس بوحدة مكعبة.' },
        { id: 'm5', front: 'ما القانون العام لحل المعادلة التربيعية أس² + ب س + جـ = 0؟', back: 'س = (-ب ± √(ب² - 4 أ جـ)) ÷ (2 أ).', note: 'المميّز Δ = ب² - 4 أ جـ يحدد عدد الجذور الحقيقية.' }
      ]
    },
    {
      id: 'science',
      title: 'العلوم والفيزياء',
      icon: '🔬',
      cards: [
        { id: 'sc1', front: 'ما نص قانون أوم؟', back: 'شدة التيار المار في موصل تتناسب طرديًا مع فرق الجهد عند ثبوت درجة الحرارة: جـ = ت × م.', note: 'الوحدة: الفولت = الأمبير × الأوم.' },
        { id: 'sc2', front: 'ما المعادلة اللفظية لعملية البناء الضوئي؟', back: 'ثاني أكسيد الكربون + ماء + ضوء الشمس ← جلوكوز + أكسجين.', note: 'تحدث في البلاستيدات الخضراء.' },
        { id: 'sc3', front: 'ما قانون نيوتن الثاني للحركة؟', back: 'القوة المحصلة = الكتلة × العجلة (ق = ك × جـ).', note: 'تُقاس القوة بوحدة النيوتن.' },
        { id: 'sc4', front: 'ما الفرق بين التغير الفيزيائي والتغير الكيميائي؟', back: 'الفيزيائي يغيّر الشكل أو الحالة دون تكوين مادة جديدة، والكيميائي ينتج مواد جديدة بخصائص مختلفة.', note: 'ذوبان الجليد فيزيائي، واحتراق الورق كيميائي.' }
      ]
    },
    {
      id: 'english',
      title: 'مفردات وقواعد الإنجليزية',
      icon: '🇬🇧',
      cards: [
        { id: 'e1', front: 'ما الفرق بين (Since) و (For) في المضارع التام؟', back: 'Since تأتي مع بداية الحدث (since 2020)، وFor تأتي مع المدة الزمنية الكاملة (for 3 years).', note: 'Present Perfect: have/has + P.P.' },
        { id: 'e2', front: 'ما معنى: Achieve — Ambition — Courage؟', back: 'Achieve: يحقق / ينجز | Ambition: طموح | Courage: شجاعة.', note: 'كلمات أساسية في المقال والترجمة.' },
        { id: 'e3', front: 'متى نستخدم قاعدة (If) الحالة الثانية؟', back: 'للتعبير عن موقف تخيلي غير محتمل في الحاضر: If + Past Simple, would + inf.', note: 'Example: If I studied harder, I would succeed.' },
        { id: 'e4', front: 'ما التصريف الثاني والثالث للفعل (Write / Go / Take)؟', back: 'Write → wrote → written | Go → went → gone | Take → took → taken.', note: 'Irregular Verbs (الأفعال الشاذة).' }
      ]
    }
  ];

  var activeTab = 'mistakes';
  var selectedSubject = 'الكل';
  var activeDeckId = 'nahw';
  var cardIdx = 0;
  var flipped = false;
  var practiceQueue = null;
  var practiceIdx = 0;
  var practiceLocked = false;

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function loadMistakes() {
    try { return JSON.parse(localStorage.getItem(MISTAKES_KEY) || '[]'); } catch (_) { return []; }
  }

  function saveMistakes(list) {
    try { localStorage.setItem(MISTAKES_KEY, JSON.stringify(list)); } catch (_) {}
    if (typeof window.refreshStudyHubBadges === 'function') window.refreshStudyHubBadges();
  }

  function loadCustomCards() {
    try { return JSON.parse(localStorage.getItem(FLASH_CUSTOM_KEY) || '[]'); } catch (_) { return []; }
  }

  function saveCustomCards(list) {
    try { localStorage.setItem(FLASH_CUSTOM_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(FLASH_PROGRESS_KEY) || '{}'); } catch (_) { return {}; }
  }

  function saveProgress(p) {
    try { localStorage.setItem(FLASH_PROGRESS_KEY, JSON.stringify(p)); } catch (_) {}
  }

  // واجهة عامة تلتقط الأخطاء من أي اختبار في المنصة
  window.recordTa3lemyMistake = function (item) {
    if (!item || !item.q) return;
    var list = loadMistakes();
    var existing = list.find(function (m) { return m.q === item.q; });
    if (existing) {
      existing.wrongAnswer = item.wrongAnswer || existing.wrongAnswer;
      existing.count = Number(existing.count || 1) + 1;
      existing.mastered = false;
      existing.updatedAt = Date.now();
    } else {
      list.unshift({
        id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        subject: item.subject || 'عام',
        q: item.q,
        options: Array.isArray(item.options) ? item.options : [],
        correctIndex: typeof item.correctIndex === 'number' ? item.correctIndex : 0,
        correctAnswer: item.correctAnswer || '',
        wrongAnswer: item.wrongAnswer || '',
        explanation: item.explanation || '',
        count: 1,
        mastered: false,
        updatedAt: Date.now()
      });
    }
    if (list.length > 150) list = list.slice(0, 150);
    saveMistakes(list);
  };

  window.getTa3lemyMistakeCount = function () {
    return loadMistakes().filter(function (m) { return !m.mastered; }).length;
  };

  // ربط تلقائي باختبارات quiz-competitions.js
  function hookQuizCompetitions() {
    if (window.__mistakesHookedQuiz || typeof window.answerQuiz !== 'function') return;
    var origAnswer = window.answerQuiz;
    window.answerQuiz = function (index) {
      try {
        var qEl = document.querySelector('#quizCenterContent .quiz-question-card h3');
        var optBtns = Array.from(document.querySelectorAll('#quizOptions .quiz-option'));
        var subjectEl = document.querySelector('#quizCenterContent .quiz-meta span');
        var qText = qEl ? qEl.textContent.trim() : '';
        var chosenText = index >= 0 && optBtns[index] ? optBtns[index].textContent.trim() : 'انتهى الوقت';
        var result = origAnswer.apply(this, arguments);
        setTimeout(function () {
          var correctBtn = document.querySelector('#quizOptions .quiz-option.is-correct');
          var wrongBtn = document.querySelector('#quizOptions .quiz-option.is-wrong');
          var fb = document.querySelector('#quizFeedback .quiz-feedback');
          if ((wrongBtn || index < 0) && qText && correctBtn) {
            var opts = Array.from(document.querySelectorAll('#quizOptions .quiz-option')).map(function (b) { return b.textContent.trim(); });
            var cIdx = opts.indexOf(correctBtn.textContent.trim());
            window.recordTa3lemyMistake({
              subject: subjectEl ? subjectEl.textContent.trim() : 'الاختبارات والمسابقات',
              q: qText,
              options: opts,
              correctIndex: cIdx >= 0 ? cIdx : 0,
              correctAnswer: correctBtn.textContent.trim(),
              wrongAnswer: chosenText,
              explanation: fb ? fb.textContent.replace(/^[^\u0600-\u06FF]+/, '').trim() : ''
            });
          }
        }, 10);
        return result;
      } catch (_) {
        return origAnswer.apply(this, arguments);
      }
    };
    window.__mistakesHookedQuiz = true;
  }

  function ensureScreen() {
    if (document.getElementById('mistakesFlashScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'mistakesFlashScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#ad1457,#d81b60)">' +
        '<button class="icon-btn" onclick="goBack()">→</button>' +
        '<div class="logo"><span>🎯 بنك الأخطاء والبطاقات</span></div>' +
        '<div style="width:42px"></div>' +
      '</div>' +
      '<div class="content" id="mistakesFlashContent"></div>';
    document.body.appendChild(screen);
  }

  window.openMistakesFlashcards = function (initialTab) {
    ensureScreen();
    if (initialTab === 'flashcards' || initialTab === 'mistakes') activeTab = initialTab;
    practiceQueue = null;
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'mistakesFlashScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('mistakesFlashScreen');
    render();
  };

  function getAllDecks() {
    var custom = loadCustomCards();
    var decks = BUILTIN_DECKS.slice();
    if (custom.length) {
      decks.unshift({ id: 'custom', title: 'بطاقاتي الخاصة (' + custom.length + ')', icon: '⭐', cards: custom });
    }
    return decks;
  }

  function render() {
    var box = document.getElementById('mistakesFlashContent');
    if (!box) return;
    var mistakes = loadMistakes();
    var activeCount = mistakes.filter(function (m) { return !m.mastered; }).length;

    var header =
      '<div class="ss-hero" style="background:linear-gradient(135deg,#880e4f,#d81b60)">' +
        '<h2>🎯 بنك أخطائي وبطاقات المراجعة</h2>' +
        '<p>كل خطأ في الاختبارات يُحفظ هنا تلقائيًا لتراجعه وتتقنه، ومعه بطاقات قلب سريعة للمراجعة الذكية.</p>' +
      '</div>' +
      '<div class="ss-tabs">' +
        '<button class="ss-tab ' + (activeTab === 'mistakes' ? 'active' : '') + '" id="mfTabMistakes">❌ بنك أخطائي (' + activeCount + ')</button>' +
        '<button class="ss-tab ' + (activeTab === 'flashcards' ? 'active' : '') + '" id="mfTabFlash">🃏 البطاقات السريعة</button>' +
      '</div>';

    if (activeTab === 'mistakes') {
      box.innerHTML = header + renderMistakesView(mistakes);
    } else {
      box.innerHTML = header + renderFlashcardsView();
    }

    document.getElementById('mfTabMistakes').onclick = function () { activeTab = 'mistakes'; practiceQueue = null; render(); };
    document.getElementById('mfTabFlash').onclick = function () { activeTab = 'flashcards'; practiceQueue = null; render(); };
    bindEvents();
  }

  function renderMistakesView(mistakes) {
    if (practiceQueue && practiceQueue.length) {
      return renderMistakePractice();
    }
    var pending = mistakes.filter(function (m) { return !m.mastered; });
    var mastered = mistakes.filter(function (m) { return m.mastered; });
    var subjects = ['الكل'];
    pending.forEach(function (m) {
      if (m.subject && subjects.indexOf(m.subject) < 0) subjects.push(m.subject);
    });
    var filtered = selectedSubject === 'الكل'
      ? pending
      : pending.filter(function (m) { return m.subject === selectedSubject; });

    var html =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
        (pending.length ? '<button class="ss-btn ss-btn-primary" id="mfPracticeBtn" style="flex:1">🔥 اختبرني في أخطائي (' + pending.length + ')</button>' : '') +
        '<button class="ss-btn ss-btn-soft" id="mfToggleAddBtn">➕ أضف سؤالًا صعبًا</button>' +
      '</div>' +
      '<div id="mfAddForm" class="ss-card" style="display:none">' +
        '<h4 style="margin:0 0 10px">إضافة ملاحظة أو سؤال إلى بنك الأخطاء</h4>' +
        '<input class="ss-input" id="mfNewSubject" placeholder="المادة (مثلاً: النحو / الفيزياء / الفقه)">' +
        '<input class="ss-input" id="mfNewQ" placeholder="نص السؤال أو الفكرة التي تخطئ فيها">' +
        '<input class="ss-input" id="mfNewAns" placeholder="الإجابة الصحيحة">' +
        '<textarea class="ss-textarea" id="mfNewExp" rows="2" placeholder="توضيح أو سبب الإجابة (اختياري)"></textarea>' +
        '<button class="ss-btn ss-btn-primary" id="mfSaveNewMistake" style="width:100%">حفظ في بنك الأخطاء</button>' +
      '</div>';

    if (subjects.length > 1) {
      html += '<div class="ss-chips">' + subjects.map(function (s) {
        return '<button class="ss-chip ' + (selectedSubject === s ? 'active' : '') + '" data-mf-subj="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('') + '</div>';
    }

    if (!filtered.length) {
      html +=
        '<div class="ss-card" style="text-align:center;padding:26px 16px">' +
          '<div style="font-size:44px;margin-bottom:8px">🌟</div>' +
          '<h3 style="margin:0 0 6px">بنك أخطائك نظيف الآن!</h3>' +
          '<p style="color:#607266;font-size:13.5px;line-height:1.8;margin:0">عندما تخطئ في أي سؤال داخل الاختبارات أو محاكاة البابل شيت، سيُحفظ هنا تلقائيًا لتراجعه.</p>' +
          (mastered.length ? '<p style="margin-top:10px;color:#2e7d32;font-weight:700">✅ أتقنت ' + mastered.length + ' سؤالًا سابقًا!</p>' : '') +
        '</div>';
      return html;
    }

    html += filtered.map(function (m) {
      return '<div class="ss-card" style="border-right:4px solid #d81b60">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<span style="background:#fce4ec;color:#ad1457;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">' + esc(m.subject) + '</span>' +
          '<span style="font-size:11.5px;color:#777">تكرر ' + Number(m.count || 1) + '×</span>' +
        '</div>' +
        '<div style="font-weight:800;font-size:15px;line-height:1.7;margin-bottom:8px">' + esc(m.q) + '</div>' +
        (m.wrongAnswer ? '<div style="font-size:12.5px;color:#c62828;margin-bottom:4px">❌ إجابتك السابقة: ' + esc(m.wrongAnswer) + '</div>' : '') +
        '<div style="font-size:13px;color:#1b5e20;font-weight:700;background:#e8f5e9;padding:8px 10px;border-radius:10px;margin-bottom:6px">✅ الإجابة الصحيحة: ' + esc(m.correctAnswer) + '</div>' +
        (m.explanation ? '<div style="font-size:12.5px;color:#4a5a4e;line-height:1.7;margin-bottom:10px">💡 ' + esc(m.explanation) + '</div>' : '') +
        '<div style="display:flex;gap:8px">' +
          '<button class="ss-btn ss-btn-primary" style="flex:1;min-height:38px;padding:8px" data-mf-master="' + esc(m.id) + '">✓ تم الإتقان</button>' +
          '<button class="ss-btn ss-btn-danger" style="min-height:38px;padding:8px 12px" data-mf-del="' + esc(m.id) + '">حذف</button>' +
        '</div>' +
      '</div>';
    }).join('');

    if (mastered.length) {
      html += '<div style="text-align:center;font-size:12.5px;color:#2e7d32;font-weight:700;margin-top:8px">🏆 الأسئلة التي أتقنتها حتى الآن: ' + mastered.length + ' سؤال</div>';
    }
    return html;
  }

  function renderMistakePractice() {
    var m = practiceQueue[practiceIdx];
    if (!m) {
      practiceQueue = null;
      return '<div class="ss-card" style="text-align:center;padding:24px"><div style="font-size:46px">🎉</div><h3>أنهيت جولة مراجعة الأخطاء!</h3><button class="ss-btn ss-btn-primary" id="mfPracticeDone" style="margin-top:12px">العودة لبنك الأخطاء</button></div>';
    }
    var opts = m.options && m.options.length >= 2 ? m.options : null;
    return '<div class="ss-card">' +
      '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:#607266;font-weight:700;margin-bottom:10px">' +
        '<span>' + esc(m.subject) + '</span><span>سؤال ' + (practiceIdx + 1) + ' من ' + practiceQueue.length + '</span>' +
      '</div>' +
      '<h3 style="font-size:17px;line-height:1.8;margin:0 0 14px">' + esc(m.q) + '</h3>' +
      (opts
        ? opts.map(function (o, i) {
            return '<button class="omr-opt-btn" data-mp-opt="' + i + '"><span class="omr-letter">' + String.fromCharCode(1571 + i) + '</span><span>' + esc(o) + '</span></button>';
          }).join('')
        : '<div id="mpSelfReveal" style="display:none;background:#e8f5e9;padding:12px;border-radius:12px;margin-bottom:12px"><b>✅ الإجابة:</b> ' + esc(m.correctAnswer) + (m.explanation ? '<br><small>' + esc(m.explanation) + '</small>' : '') + '</div>' +
          '<button class="ss-btn ss-btn-blue" id="mpShowSelfBtn" style="width:100%;margin-bottom:10px">إظهار الإجابة الصحيحة</button>' +
          '<div id="mpSelfActions" style="display:none;gap:8px"><button class="ss-btn ss-btn-primary" id="mpKnowBtn" style="flex:1">عرفتها ✓ (أتقنتها)</button><button class="ss-btn ss-btn-soft" id="mpNextSelfBtn" style="flex:1">تحتاج مراجعة لاحقًا</button></div>'
      ) +
      '<div id="mpFeedback"></div>' +
      '<button class="ss-btn ss-btn-soft" id="mpExitBtn" style="width:100%;margin-top:10px">إنهاء جولة المراجعة</button>' +
    '</div>';
  }

  function renderFlashcardsView() {
    var decks = getAllDecks();
    var deck = decks.find(function (d) { return d.id === activeDeckId; }) || decks[0];
    if (!deck) return '';
    activeDeckId = deck.id;
    if (cardIdx >= deck.cards.length) cardIdx = 0;
    var card = deck.cards[cardIdx];
    var progress = loadProgress();
    var knownCount = deck.cards.filter(function (c) { return progress[c.id] === 'easy'; }).length;

    var html =
      '<div class="ss-chips">' +
        decks.map(function (d) {
          return '<button class="ss-chip ' + (d.id === deck.id ? 'active' : '') + '" data-fc-deck="' + esc(d.id) + '">' + d.icon + ' ' + esc(d.title) + '</button>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:#4a5d50;margin-bottom:6px">' +
        '<span>البطاقة ' + (cardIdx + 1) + ' من ' + deck.cards.length + '</span>' +
        '<span>تم إتقان ' + knownCount + ' / ' + deck.cards.length + '</span>' +
      '</div>' +
      '<div class="fc-stage">' +
        '<div class="fc-card ' + (flipped ? 'is-flipped' : '') + '" id="fcFlipCard" role="button" tabindex="0">' +
          '<div class="fc-face fc-front">' +
            '<div class="fc-label">' + deck.icon + ' ' + esc(deck.title) + ' • اضغط لقلب البطاقة</div>' +
            '<div class="fc-main">' + esc(card.front) + '</div>' +
          '</div>' +
          '<div class="fc-face fc-back">' +
            '<div class="fc-label">💡 الإجابة / القاعدة</div>' +
            '<div class="fc-main">' + esc(card.back) + '</div>' +
            (card.note ? '<div class="fc-note">' + esc(card.note) + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">' +
        '<button class="ss-btn ss-btn-danger" data-fc-rate="hard">😓 صعبة</button>' +
        '<button class="ss-btn ss-btn-gold" data-fc-rate="medium">🤔 متوسطة</button>' +
        '<button class="ss-btn ss-btn-primary" data-fc-rate="easy">✅ سهلة</button>' +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px">' +
        '<button class="ss-btn ss-btn-soft" id="fcPrevBtn" style="flex:1">→ السابقة</button>' +
        '<button class="ss-btn ss-btn-blue" id="fcNextBtn" style="flex:1">التالية ←</button>' +
      '</div>' +
      '<button class="ss-btn ss-btn-soft" id="fcToggleCreate" style="width:100%">➕ إنشاء بطاقة مراجعة خاصة بي</button>' +
      '<div id="fcCreateBox" class="ss-card" style="display:none;margin-top:10px">' +
        '<input class="ss-input" id="fcNewFront" placeholder="وجه البطاقة (السؤال أو المصطلح)">' +
        '<textarea class="ss-textarea" id="fcNewBack" rows="2" placeholder="ظهر البطاقة (الإجابة أو الشرح)"></textarea>' +
        '<input class="ss-input" id="fcNewNote" placeholder="مثال أو ملاحظة (اختياري)">' +
        '<button class="ss-btn ss-btn-primary" id="fcSaveCustom" style="width:100%">حفظ في «بطاقاتي الخاصة»</button>' +
      '</div>';

    return html;
  }

  function bindEvents() {
    document.querySelectorAll('[data-mf-subj]').forEach(function (b) {
      b.onclick = function () { selectedSubject = b.getAttribute('data-mf-subj'); render(); };
    });
    document.querySelectorAll('[data-mf-master]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mf-master');
        var list = loadMistakes();
        var item = list.find(function (x) { return x.id === id; });
        if (item) item.mastered = true;
        saveMistakes(list);
        if (typeof window.showToast === 'function') window.showToast('🌟 ممتاز! تم نقل السؤال لقائمة المتقَن');
        render();
      };
    });
    document.querySelectorAll('[data-mf-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mf-del');
        saveMistakes(loadMistakes().filter(function (x) { return x.id !== id; }));
        render();
      };
    });
    var toggleAdd = document.getElementById('mfToggleAddBtn');
    if (toggleAdd) toggleAdd.onclick = function () {
      var f = document.getElementById('mfAddForm');
      f.style.display = f.style.display === 'none' ? 'block' : 'none';
    };
    var saveNew = document.getElementById('mfSaveNewMistake');
    if (saveNew) saveNew.onclick = function () {
      var q = document.getElementById('mfNewQ').value.trim();
      var ans = document.getElementById('mfNewAns').value.trim();
      if (!q || !ans) return window.showToast && window.showToast('اكتب السؤال والإجابة أولًا');
      window.recordTa3lemyMistake({
        subject: document.getElementById('mfNewSubject').value.trim() || 'ملاحظاتي',
        q: q,
        correctAnswer: ans,
        explanation: document.getElementById('mfNewExp').value.trim()
      });
      render();
    };
    var pBtn = document.getElementById('mfPracticeBtn');
    if (pBtn) pBtn.onclick = function () {
      practiceQueue = loadMistakes().filter(function (m) { return !m.mastered; });
      practiceIdx = 0;
      practiceLocked = false;
      render();
    };
    var doneBtn = document.getElementById('mfPracticeDone');
    if (doneBtn) doneBtn.onclick = function () { practiceQueue = null; render(); };
    var exitBtn = document.getElementById('mpExitBtn');
    if (exitBtn) exitBtn.onclick = function () { practiceQueue = null; render(); };

    document.querySelectorAll('[data-mp-opt]').forEach(function (btn) {
      btn.onclick = function () {
        if (practiceLocked) return;
        practiceLocked = true;
        var idx = Number(btn.getAttribute('data-mp-opt'));
        var m = practiceQueue[practiceIdx];
        var ok = idx === m.correctIndex;
        if (ok) {
          var list = loadMistakes();
          var found = list.find(function (x) { return x.id === m.id; });
          if (found) found.mastered = true;
          saveMistakes(list);
        }
        var fb = document.getElementById('mpFeedback');
        fb.innerHTML = '<div class="quiz-feedback ' + (ok ? 'good' : 'bad') + '" style="margin:12px 0">' +
          (ok ? '✅ أحسنت! تم تحديد هذا الخطأ كـ «مُتقَن». ' : '❌ راجع الإجابة الصحيحة: ' + esc(m.correctAnswer) + '. ') +
          esc(m.explanation || '') + '</div>' +
          '<button class="ss-btn ss-btn-primary" id="mpNextQBtn" style="width:100%">التالي ←</button>';
        document.getElementById('mpNextQBtn').onclick = function () {
          practiceIdx += 1;
          practiceLocked = false;
          render();
        };
      };
    });

    var showSelf = document.getElementById('mpShowSelfBtn');
    if (showSelf) showSelf.onclick = function () {
      document.getElementById('mpSelfReveal').style.display = 'block';
      document.getElementById('mpSelfActions').style.display = 'flex';
      showSelf.style.display = 'none';
    };
    var knowBtn = document.getElementById('mpKnowBtn');
    if (knowBtn) knowBtn.onclick = function () {
      var m = practiceQueue[practiceIdx];
      var list = loadMistakes();
      var found = list.find(function (x) { return x.id === m.id; });
      if (found) found.mastered = true;
      saveMistakes(list);
      practiceIdx += 1;
      render();
    };
    var nextSelf = document.getElementById('mpNextSelfBtn');
    if (nextSelf) nextSelf.onclick = function () { practiceIdx += 1; render(); };

    // Flashcards
    document.querySelectorAll('[data-fc-deck]').forEach(function (b) {
      b.onclick = function () {
        activeDeckId = b.getAttribute('data-fc-deck');
        cardIdx = 0;
        flipped = false;
        render();
      };
    });
    var flipEl = document.getElementById('fcFlipCard');
    if (flipEl) flipEl.onclick = function () {
      flipped = !flipped;
      flipEl.classList.toggle('is-flipped', flipped);
    };
    var prevBtn = document.getElementById('fcPrevBtn');
    if (prevBtn) prevBtn.onclick = function () {
      var deck = getAllDecks().find(function (d) { return d.id === activeDeckId; });
      if (!deck) return;
      cardIdx = (cardIdx - 1 + deck.cards.length) % deck.cards.length;
      flipped = false;
      render();
    };
    var nextBtn = document.getElementById('fcNextBtn');
    if (nextBtn) nextBtn.onclick = function () {
      var deck = getAllDecks().find(function (d) { return d.id === activeDeckId; });
      if (!deck) return;
      cardIdx = (cardIdx + 1) % deck.cards.length;
      flipped = false;
      render();
    };
    document.querySelectorAll('[data-fc-rate]').forEach(function (b) {
      b.onclick = function () {
        var deck = getAllDecks().find(function (d) { return d.id === activeDeckId; });
        if (!deck) return;
        var card = deck.cards[cardIdx];
        var prog = loadProgress();
        prog[card.id] = b.getAttribute('data-fc-rate');
        saveProgress(prog);
        cardIdx = (cardIdx + 1) % deck.cards.length;
        flipped = false;
        render();
      };
    });
    var toggleCreate = document.getElementById('fcToggleCreate');
    if (toggleCreate) toggleCreate.onclick = function () {
      var box = document.getElementById('fcCreateBox');
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    };
    var saveCustom = document.getElementById('fcSaveCustom');
    if (saveCustom) saveCustom.onclick = function () {
      var front = document.getElementById('fcNewFront').value.trim();
      var back = document.getElementById('fcNewBack').value.trim();
      if (!front || !back) return window.showToast && window.showToast('أدخل السؤال والإجابة');
      var custom = loadCustomCards();
      custom.push({
        id: 'fc_' + Date.now(),
        front: front,
        back: back,
        note: document.getElementById('fcNewNote').value.trim()
      });
      saveCustomCards(custom);
      activeDeckId = 'custom';
      cardIdx = custom.length - 1;
      flipped = false;
      render();
    };
  }

  window.addEventListener('load', hookQuizCompetitions);
  if (document.readyState === 'complete' || document.readyState === 'interactive') hookQuizCompetitions();
})();
