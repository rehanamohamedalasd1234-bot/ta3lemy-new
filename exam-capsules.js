/* كبسولات ليلة الامتحان (ملخصات مركزة وقوانين وخرائط ذهنية + وضع قراءة ليلي) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var CUSTOM_CAPSULES_KEY = 'ta3lemy_custom_capsules_v1';
  var FAVORITES_KEY = 'ta3lemy_fav_capsules_v1';
  var NIGHT_MODE_KEY = 'ta3lemy_capsules_night_v1';

  var CAPSULES = [
    {
      id: 'cap_nahw_core',
      stage: 'إعدادي وثانوي',
      subject: 'اللغة العربية — النحو',
      icon: '✍️',
      title: 'كبسولة الثوابت الإعرابية السريعة',
      points: [
        'الاسم النكرة المنصوب بعد (أفعل التفضيل) مثل «أكثر علمًا» يُعرب غالبًا: تمييزًا منصوبًا.',
        'الاسم المعرف بـ(أل) بعد اسم الإشارة يُعرب: بدلًا مطابقًا (مرفوعًا أو منصوبًا أو مجرورًا حسب المبدل منه).',
        'كلمات تُعرب حالًا دائمًا: جميعًا، معًا، قاطبة، كافة، وحدَ (مضافة لضمير)، أولًا، ثانيًا...',
        'أيها / أيتها: (أيّ) منادى مبني على الضم في محل نصب، وما بعدها إن كان مشتقًا فنعت مرفوع وإن كان جامدًا فبدل.',
        'لا النافية للجنس تعمل عمل (إنَّ) بشروط: اسمها وخبرها نكرتان، وألا يُفصل بينها وبين اسمها، وألا تُسبق بحرف جر.'
      ],
      formula: 'مفتاح ذهبي: «كل + اسم نكرة/معرفة مضاف» يُعرب مضافًا إليه، أما «كلهم / جميعهم» مع الضمير والاستغناء عنها فـ توكيد معنوي.'
    },
    {
      id: 'cap_balagha',
      stage: 'ثانوي وبكالوريا',
      subject: 'اللغة العربية — البلاغة',
      icon: '🎭',
      title: 'خريطة الصور البيانية والمحسنات',
      points: [
        'التشبيه البليغ: المشبه + المشبه به فقط (مثال: الجهل ظلام).',
        'الاستعارة المكنية: يُذكر المشبه ويُحذف المشبه به مع بقاء صفة من صفاته (ابتسم الأمل).',
        'الاستعارة التصريحية: يُحذف المشبه ويُصرَّح بالمشبه به (رأيتُ أسدًا في المعركة).',
        'الكناية: لفظ أُريد به لازم معناه مع جواز إرادة المعنى الأصلي (نقي الثوب = كناية عن العفة).',
        'المحسنات المعنوية: الطباق (تضاد)، المقابلة (جملة ضد جملة)، التورية. واللفظية: الجناس، السجع، التصريع.'
      ],
      formula: 'سر الجمال: (تشخيص) إذا شُبِّه غير العاقل بإنسان • (تجسيم) إذا شُبِّه المعنوي بمادي • (توضيح) فيما عدا ذلك.'
    },
    {
      id: 'cap_math_laws',
      stage: 'إعدادي وثانوي',
      subject: 'الرياضيات',
      icon: '📐',
      title: 'كبسولة القوانين الهندسية والمثلثية',
      points: [
        'محيط الدائرة = 2 ط نق | مساحة الدائرة = ط نق².',
        'مساحة المثلث = ½ × القاعدة × الارتفاع | مساحة المعين = ½ × حاصل ضرب القطرين.',
        'حجم المكعب = ل³ | حجم متوازي المستطيلات = الطول × العرض × الارتفاع.',
        'حجم الكرة = (4/3) ط نق³ | مساحة سطح الكرة = 4 ط نق².',
        'الميل = (ص₂ - ص₁) ÷ (س₂ - س₁) | شرط التوازي: م₁ = م₂ | شرط التعامد: م₁ × م₂ = -1.'
      ],
      formula: 'المتطابقات الثلاث: جا²س + جتا²س = 1  |  1 + ظا²س = قا²س  |  1 + ظتا²س = قتا²س'
    },
    {
      id: 'cap_azhar_fiqh',
      stage: 'الأزهر الشريف',
      subject: 'الفقه والتوحيد والحديث',
      icon: '🕌',
      title: 'كبسولة المقارنات الشرعية للأزهر',
      points: [
        'الركن vs الشرط: الركن داخل في العبادة (كالفاتحة والركوع)، والشرط متقدم عليها (كالطهارة واستقبال القبلة).',
        'الفرض vs الواجب عند الحنفية: الفرض ما ثبت بدليل قطعي (منكره يكفر)، والواجب ما ثبت بدليل ظني (منكره لا يكفر ويأثم بتركه).',
        'أقسام الصفات الواجبة لله (13 صفة): نفسية (الوجود)، سلبية (5: القِدم، البقاء، المخالفة للحوادث، القيام بالنفس، الوحدانية)، معاني (7: القدرة، الإرادة، العلم، الحياة، السمع، البصر، الكلام).',
        'الحديث الصحيح vs الحسن: يشتركان في اتصال السند والعدالة وانتفاء الشذوذ والعلة، ويفترقان في أن الصحيح تام الضبط والحسن خفيف الضبط.'
      ],
      formula: 'قاعدة أصولية: المشقة تجلب التيسير • اليقين لا يزول بالشك • الأمور بمقاصدها.'
    },
    {
      id: 'cap_science_physics',
      stage: 'إعدادي وثانوي',
      subject: 'العلوم والفيزياء والكيمياء',
      icon: '⚗️',
      title: 'كبسولة القوانين الفيزيائية والوحدات',
      points: [
        'السرعة (ع) = المسافة (ف) ÷ الزمن (ز) | العجلة (جـ) = التغير في السرعة ÷ الزمن.',
        'قانون نيوتن الثاني: القوة (ق) = الكتلة (ك) × العجلة (جـ) — الوحدة: نيوتن.',
        'الشغل (ش) = القوة × الإزاحة (جول) | القدرة = الشغل ÷ الزمن (واط).',
        'قانون أوم: فرق الجهد (جـ) = شدة التيار (ت) × المقاومة (م) | القدرة الكهربية = جـ × ت.',
        'التعادل الكيميائي: حمض + قاعدة ← ملح + ماء | و pH المتعادل = 7.'
      ],
      formula: 'تحويلات سريعة: من كم/س إلى م/ث اضرب في (5/18) • من م/ث إلى كم/س اضرب في (18/5).'
    },
    {
      id: 'cap_primary_basics',
      stage: 'المرحلة الابتدائية',
      subject: 'تأسيس ابتدائي شامل',
      icon: '🎒',
      title: 'كبسولة التأسيس السريع للمرحلة الابتدائية',
      points: [
        'اللام الشمسية: تُكتب ولا تُنطق والحرف بعدها مشدد (الشمس، السماء). اللام القمرية: تُكتب وتُنطق وساكنة (القمر، الكتاب).',
        'أقسام الكلام ثلاثة: اسم (يدل على إنسان أو حيوان أو نبات أو جماد)، فعل (ماضٍ، مضارع، أمر)، حرف (مثل: في، من، إلى، على، و، ثم).',
        'محيط المستطيل = (الطول + العرض) × 2 | مساحته = الطول × العرض.',
        'محيط المربع = طول الضلع × 4 | مساحته = طول الضلع × نفسه.',
        'الكسور المتكافئة: ضرب أو قسمة البسط والمقام في نفس العدد لا يغيّر قيمة الكسر (½ = 2/4 = 3/6).'
      ],
      formula: 'قاعدة الإملاء: التاء المربوطة (ة) تُنطق تاءً عند الوصل وهاءً عند الوقف، بينما الهاء (ه) تُنطق هاءً دائمًا.'
    },
    {
      id: 'cap_english_tenses',
      stage: 'إعدادي وثانوي',
      subject: 'اللغة الإنجليزية',
      icon: '🇬🇧',
      title: 'ملخص الأزمنة والروابط في ورقة واحدة',
      points: [
        'Present Simple (مضارع بسيط): للحقائق والعادات — he/she/it + verb(s/es) | النفي: don’t / doesn’t.',
        'Past Simple (ماضٍ بسيط): فعل + ed أو شاذ — للكلمات: yesterday, ago, last | النفي: didn’t + inf.',
        'Present Perfect (مضارع تام): have/has + P.P — مع since, for, already, yet, just, ever, never.',
        'While / As + ماضٍ مستمر (was/were + ing) ← ماضٍ بسيط (الحدث القاطع).',
        'Despite / In spite of + (Noun / V-ing)   |   Although / Even though + (جملة كاملة فاعل + فعل).'
      ],
      formula: 'قاعدة IF المختصرة: (1) مضارع ← will + inf  |  (2) ماضٍ بسيط ← would + inf  |  (3) ماضٍ تام ← would have + P.P.'
    }
  ];

  var stageFilter = 'الكل';
  var searchQuery = '';
  var nightMode = false;

  try { nightMode = localStorage.getItem(NIGHT_MODE_KEY) === '1'; } catch (_) {}

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function loadCustom() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_CAPSULES_KEY) || '[]'); } catch (_) { return []; }
  }

  function saveCustom(list) {
    try { localStorage.setItem(CUSTOM_CAPSULES_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function loadFavs() {
    try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '{}'); } catch (_) { return {}; }
  }

  function saveFavs(obj) {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(obj)); } catch (_) {}
  }

  function ensureScreen() {
    if (document.getElementById('examCapsulesScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'examCapsulesScreen';
    screen.className = 'screen ss-screen' + (nightMode ? ' night-mode' : '');
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#4a148c,#7b1fa2)">' +
        '<button class="icon-btn" onclick="goBack()">→</button>' +
        '<div class="logo"><span>💊 كبسولات ليلة الامتحان</span></div>' +
        '<button class="icon-btn" id="ecNightToggle" title="وضع القراءة الليلية" aria-label="وضع القراءة الليلية">' + (nightMode ? '☀️' : '🌙') + '</button>' +
      '</div>' +
      '<div class="content" id="examCapsulesContent"></div>';
    document.body.appendChild(screen);

    document.getElementById('ecNightToggle').onclick = function () {
      nightMode = !nightMode;
      try { localStorage.setItem(NIGHT_MODE_KEY, nightMode ? '1' : '0'); } catch (_) {}
      screen.classList.toggle('night-mode', nightMode);
      this.textContent = nightMode ? '☀️' : '🌙';
    };
  }

  window.openExamCapsules = function () {
    ensureScreen();
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'examCapsulesScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('examCapsulesScreen');
    render();
  };

  function render() {
    var box = document.getElementById('examCapsulesContent');
    if (!box) return;
    var all = loadCustom().concat(CAPSULES);
    var favs = loadFavs();
    var stages = ['الكل', 'المفضلة ⭐', 'المرحلة الابتدائية', 'إعدادي وثانوي', 'ثانوي وبكالوريا', 'الأزهر الشريف'];

    var filtered = all.filter(function (c) {
      if (stageFilter === 'المفضلة ⭐' && !favs[c.id]) return false;
      if (stageFilter !== 'الكل' && stageFilter !== 'المفضلة ⭐' && c.stage !== stageFilter) return false;
      if (searchQuery) {
        var q = searchQuery.toLowerCase();
        var hay = (c.title + ' ' + c.subject + ' ' + c.formula + ' ' + c.points.join(' ')).toLowerCase();
        return hay.indexOf(q) >= 0;
      }
      return true;
    });

    box.innerHTML =
      '<div class="ss-hero" style="background:linear-gradient(135deg,#311b92,#6a1b9a)">' +
        '<h2>💊 كبسولات ليلة الامتحان</h2>' +
        '<p>أهم القوانين، الثوابت الإعرابية، المقارنات الشرعية، وملخصات الأزمنة في بطاقات مركزة. اضغط 🌙 بالأعلى لوضع القراءة الليلية المريح.</p>' +
      '</div>' +
      '<input class="ss-input" id="ecSearchInput" value="' + esc(searchQuery) + '" placeholder="🔍 ابحث عن قانون أو قاعدة (مثل: فيثاغورس، كان، أوم، الطباق)...">' +
      '<div class="ss-chips">' +
        stages.map(function (st) {
          return '<button class="ss-chip ' + (stageFilter === st ? 'active' : '') + '" data-ec-stage="' + esc(st) + '">' + esc(st) + '</button>';
        }).join('') +
      '</div>' +
      '<button class="ss-btn ss-btn-soft" id="ecAddToggle" style="width:100%;margin-bottom:12px">➕ أضف كبسولة / ملخصًا خاصًا بك</button>' +
      '<div id="ecAddForm" class="ss-card" style="display:none">' +
        '<input class="ss-input" id="ecNewTitle" placeholder="عنوان الكبسولة (مثلاً: قوانين الفصل الأول فيزياء)">' +
        '<input class="ss-input" id="ecNewSubj" placeholder="المادة">' +
        '<textarea class="ss-textarea" id="ecNewBody" rows="3" placeholder="اكتب أهم النقاط (كل نقطة في سطر جديد)"></textarea>' +
        '<input class="ss-input" id="ecNewFormula" placeholder="الخلاصة أو القانون الذهبي (اختياري)">' +
        '<button class="ss-btn ss-btn-primary" id="ecSaveCustom" style="width:100%">حفظ الكبسولة</button>' +
      '</div>' +
      (filtered.length
        ? filtered.map(function (c) {
            var isFav = !!favs[c.id];
            return '<div class="ss-card" style="border-top:4px solid #7b1fa2">' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px">' +
                '<div>' +
                  '<span style="font-size:11.5px;font-weight:800;color:#7b1fa2">' + esc(c.icon) + ' ' + esc(c.subject) + ' • ' + esc(c.stage) + '</span>' +
                  '<h3 style="margin:4px 0 0;font-size:16.5px;line-height:1.5">' + esc(c.title) + '</h3>' +
                '</div>' +
                '<button class="ss-btn ss-btn-soft" data-ec-fav="' + esc(c.id) + '" style="min-height:36px;padding:6px 10px;font-size:15px">' + (isFav ? '⭐' : '☆') + '</button>' +
              '</div>' +
              '<ul style="padding-right:18px;margin:8px 0;line-height:1.9;font-size:13.5px">' +
                c.points.map(function (p) { return '<li style="margin-bottom:4px">' + esc(p) + '</li>'; }).join('') +
              '</ul>' +
              (c.formula ? '<div class="capsule-formula">💡 ' + esc(c.formula) + '</div>' : '') +
            '</div>';
          }).join('')
        : '<div class="ss-card" style="text-align:center;padding:24px"><p style="margin:0;color:#777">لا توجد كبسولات مطابقة لبحثك حاليًا.</p></div>');

    var sInput = document.getElementById('ecSearchInput');
    if (sInput) {
      sInput.oninput = function () {
        searchQuery = sInput.value.trim();
        var pos = sInput.selectionStart;
        render();
        var again = document.getElementById('ecSearchInput');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (_) {} }
      };
    }

    document.querySelectorAll('[data-ec-stage]').forEach(function (b) {
      b.onclick = function () { stageFilter = b.getAttribute('data-ec-stage'); render(); };
    });

    document.querySelectorAll('[data-ec-fav]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-ec-fav');
        var f = loadFavs();
        if (f[id]) delete f[id]; else f[id] = true;
        saveFavs(f);
        render();
      };
    });

    var addTgl = document.getElementById('ecAddToggle');
    if (addTgl) addTgl.onclick = function () {
      var f = document.getElementById('ecAddForm');
      f.style.display = f.style.display === 'none' ? 'block' : 'none';
    };

    var saveBtn = document.getElementById('ecSaveCustom');
    if (saveBtn) saveBtn.onclick = function () {
      var title = document.getElementById('ecNewTitle').value.trim();
      var body = document.getElementById('ecNewBody').value.trim();
      if (!title || !body) return window.showToast && window.showToast('أدخل العنوان ونقاط الكبسولة');
      var custom = loadCustom();
      custom.unshift({
        id: 'custom_cap_' + Date.now(),
        stage: 'كبسولاتي',
        subject: document.getElementById('ecNewSubj').value.trim() || 'ملخصاتي الخاصة',
        icon: '📝',
        title: title,
        points: body.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean),
        formula: document.getElementById('ecNewFormula').value.trim()
      });
      saveCustom(custom);
      stageFilter = 'الكل';
      render();
    };
  }
})();
