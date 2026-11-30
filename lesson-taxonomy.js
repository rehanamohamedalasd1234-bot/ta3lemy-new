(function () {
  'use strict';
  if (window.LessonTaxonomy) return;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function norm(value) {
    return String(value == null ? '' : value)
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ');
  }

  function parseTagsInput(raw) {
    if (Array.isArray(raw)) {
      return dedupeStrings(raw.map(function (t) { return String(t || '').trim(); }));
    }
    var text = String(raw || '');
    if (!text.trim()) return [];
    return dedupeStrings(
      text.split(/[,،;\n|#]+/).map(function (part) {
        return part.trim().replace(/^#+/, '').trim();
      })
    ).slice(0, 12);
  }

  function dedupeStrings(list) {
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = String(list[i] || '').trim();
      if (!item) continue;
      var key = norm(item);
      if (!key || seen[key]) continue;
      seen[key] = true;
      out.push(item);
    }
    return out;
  }

  function subjectFamily(subject) {
    var s = norm(subject);
    if (!s) return 'general';
    if (/عربي|نحو|صرف|بلاغه|ادب|مطالعه|انشاء|املاء|قراءه|نصوص/.test(s)) return 'arabic';
    if (/رياضيات|math|جبر|هندسه|احصاء|تفاضل|تكامل|حساب/.test(s)) return 'math';
    if (/علوم|فيزياء|كيمياء|احياء|اكتشف|science|physics|chemistry|biology/.test(s)) return 'science';
    if (/دراسات|تاريخ|جغرافيا|فلسفه|منطق|نفس|اقتصاد|محاسبه|وطنيه/.test(s)) return 'social';
    if (/انجليز|english|فرنس|المان|لغه اجنبيه/.test(s)) return 'english';
    if (/دين|قران|تفسير|حديث|فقه|عقيده|توحيد|سيره|اصول/.test(s)) return 'religion';
    if (/حاسب|برمجه|تكنولوجيا|ذكاء اصطناعي|رقميه|فنيه|رسم/.test(s)) return 'tech';
    return 'general';
  }

  var SUBCATEGORY_PRESETS = {
    arabic: ['النحو والصرف', 'القراءة والنصوص', 'البلاغة والأدب', 'الاستماع والتعبير', 'الحروف والخط', 'مراجعة وامتحانات'],
    math: ['الأعداد والعمليات', 'الجبر والمعادلات', 'الهندسة والقياس', 'حساب المثلثات', 'الإحصاء والاحتمال', 'تدريبات ومسائل'],
    science: ['المادة والذرة', 'القوى والطاقة', 'الأحياء والخلية', 'البيئة والفضاء', 'التجارب والقياس', 'اختبارات ومراجعة'],
    social: ['التاريخ والحضارة', 'الجغرافيا والخرائط', 'المفاهيم والمجتمع', 'التفكير والمنطق', 'مراجعة واختبارات'],
    english: ['القواعد (Grammar)', 'المفردات (Vocabulary)', 'القراءة والكتابة', 'الاستماع والمحادثة', 'اختبارات ومراجعة'],
    religion: ['القرآن والتفسير', 'الحديث والسيرة', 'الفقه والأحكام', 'العقيدة والتوحيد', 'القيم والأخلاق', 'تقييم ومراجعة'],
    tech: ['الخوارزميات والبرمجة', 'الذكاء الاصطناعي', 'البيانات والأمن الرقمي', 'الوسائط والتصميم', 'تدريبات عملية'],
    general: ['شرح أساسي', 'أمثلة وتطبيقات', 'تدريبات وأنشطة', 'امتحانات ونماذج', 'مراجعة مركزة', 'وسائط وفيديو']
  };

  function subcategoriesForSubject(subject) {
    var fam = subjectFamily(subject);
    return (SUBCATEGORY_PRESETS[fam] || SUBCATEGORY_PRESETS.general).slice();
  }

  var SUBCATEGORY_RULES = [
    { re: /نحو|اعراب|مبتدا|خبر|فاعل|مفعول|كان واخواتها|ان واخواتها|مضاف|نعت|حال|تمييز|منادي|بدل|توكيد|عطف|جمله اسميه|جمله فعليه|صرف|مشتقات|مصدر/, sub: 'النحو والصرف', fam: 'arabic' },
    { re: /بلاغه|تشبيه|استعاره|كنايه|مجاز|طباق|جناس|ادب|شعر|شاعر|قصيده/, sub: 'البلاغة والأدب', fam: 'arabic' },
    { re: /حرف|حروف|فتحه|كسره|ضمه|سكون|مد|تنوين|خط|املاء|هجاء/, sub: 'الحروف والخط', fam: 'arabic' },
    { re: /قراءه|نص|نصوص|مطالعه|قصه/, sub: 'القراءة والنصوص', fam: 'arabic' },
    { re: /استماع|تعبير|انشاء|تحدث|محادثه/, sub: 'الاستماع والتعبير', fam: 'arabic' },

    { re: /معادله|معادلات|جبر|داله|دوال|حدود|متباين|اسس|لوغاريتم|مصفوف/, sub: 'الجبر والمعادلات', fam: 'math' },
    { re: /مثلث|زاويه|زوايا|دائره|مساحه|محيط|حجم|هندسه|مضلع|تطابق|تشابه|فيثاغورس/, sub: 'الهندسة والقياس', fam: 'math' },
    { re: /جا|جتا|ظا|مثلثات/, sub: 'حساب المثلثات', fam: 'math' },
    { re: /احصاء|احتمال|وسط|وسيط|منوال|بيان/, sub: 'الإحصاء والاحتمال', fam: 'math' },
    { re: /جمع|طرح|ضرب|قسمه|كسر|كسور|اعداد|رقم|عد|عشري|نسبه|تناسب/, sub: 'الأعداد والعمليات', fam: 'math' },

    { re: /ذره|ماده|عنصر|مركب|كيمياء|تفاعل|حمض|قلوي|محلول|جدول دوري|وزن معادله/, sub: 'المادة والذرة', fam: 'science' },
    { re: /قوه|قوي|طاقه|حركه|سرعه|كهرباء|مغناطيس|ضوء|صوت|موج|حراره|فيزياء|شغل/, sub: 'القوى والطاقة', fam: 'science' },
    { re: /خليه|جهاز|تنفس|هضم|قلب|دم|نبات|حيوان|وراثه|احياء|انسان|كائن/, sub: 'الأحياء والخلية', fam: 'science' },
    { re: /بيئه|ارض|شمس|قمر|فضاء|مناخ|تكيف|نظام بيئي/, sub: 'البيئة والفضاء', fam: 'science' },
    { re: /تجربه|تجارب|مختبر|قياس/, sub: 'التجارب والقياس', fam: 'science' },

    { re: /تاريخ|حضاره|فرعون|دوله|فتح|غزوه|ثوره|عصر|ملوك|خلافه/, sub: 'التاريخ والحضارة', fam: 'social' },
    { re: /جغرافيا|خريطه|قاره|مناخ|سكان|تضاريس|نهر|موارد|بيئات/, sub: 'الجغرافيا والخرائط', fam: 'social' },
    { re: /فلسفه|منطق|استدلال|قياس منطقي|تفكير|اخلاق/, sub: 'التفكير والمنطق', fam: 'social' },
    { re: /اقتصاد|محاسبه|ميزانيه|سوق|تجاره|مجتمع|مواطنه|نفس/, sub: 'المفاهيم والمجتمع', fam: 'social' },

    { re: /grammar|tense|verb|noun|pronoun|adjective|passive|conditional|قواعد/, sub: 'القواعد (Grammar)', fam: 'english' },
    { re: /vocab|vocabulary|words|letter|alphabet|phonics|مفردات|كلمات/, sub: 'المفردات (Vocabulary)', fam: 'english' },
    { re: /reading|writing|story|essay|paragraph|قراءه|كتابه/, sub: 'القراءة والكتابة', fam: 'english' },
    { re: /listen|speak|dialogue|conversation|استماع|محادثه/, sub: 'الاستماع والمحادثة', fam: 'english' },

    { re: /قران|سوره|ايه|تفسير|تلاوه|تجويد/, sub: 'القرآن والتفسير', fam: 'religion' },
    { re: /حديث|نبي|رسول|سيره|غزوه|صحابه/, sub: 'الحديث والسيرة', fam: 'religion' },
    { re: /فقه|صلاه|زكاه|صوم|حج|وضوء|طهاره|احكام|مذهب|شافعي|مالكي|حنفي/, sub: 'الفقه والأحكام', fam: 'religion' },
    { re: /عقيده|توحيد|ايمان|اسماء الله|القدر|النبوات|السمعيات/, sub: 'العقيدة والتوحيد', fam: 'religion' },
    { re: /اخلاق|قيم|امانه|صدق|بر الوالدين|تعاون/, sub: 'القيم والأخلاق', fam: 'religion' },

    { re: /برمجه|خوارزم|كود|بايثون|html|متغير|حلقات|شروط/, sub: 'الخوارزميات والبرمجة', fam: 'tech' },
    { re: /ذكاء اصطناعي|ai|تعلم الاله|بيانات/, sub: 'الذكاء الاصطناعي', fam: 'tech' },
    { re: /امن|حمايه|شبكه|انترنت|تشفير|معلومات/, sub: 'البيانات والأمن الرقمي', fam: 'tech' }
  ];

  var TAG_RULES = [
    { re: /نحو|اعراب|جمله|فاعل|مفعول|مبتدا|خبر/, tag: 'نحو' },
    { re: /صرف|مشتقات|وزن|مصدر/, tag: 'صرف' },
    { re: /بلاغه|تشبيه|استعاره|كنايه/, tag: 'بلاغة' },
    { re: /ادب|شعر|نص|نصوص|قصيده/, tag: 'أدب ونصوص' },
    { re: /قراءه|مطالعه|قصه|فهم مقروء/, tag: 'قراءة' },
    { re: /حرف|حروف|ابجد|هجاء|phonics|alphabet/, tag: 'تأسيس وحروف' },
    { re: /جبر|معادله|داله|حدود/, tag: 'جبر' },
    { re: /هندسه|مثلث|زاويه|مساحه|دائره/, tag: 'هندسة' },
    { re: /حساب|جمع|طرح|ضرب|قسمه|كسر|كسور/, tag: 'عمليات حسابية' },
    { re: /احصاء|احتمال/, tag: 'إحصاء' },
    { re: /فيزياء|طاقه|قوه|كهرباء|ضوء|حركه/, tag: 'فيزياء وطاقة' },
    { re: /كيمياء|ذره|عنصر|تفاعل|مركب/, tag: 'كيمياء ومادة' },
    { re: /احياء|خليه|نبات|جسم|تنفس|وراثه/, tag: 'أحياء' },
    { re: /تاريخ|حضاره|غزوه|دوله|ثوره/, tag: 'تاريخ' },
    { re: /جغرافيا|خريطه|مناخ|قاره|سكان/, tag: 'جغرافيا' },
    { re: /grammar|قواعد/, tag: 'Grammar' },
    { re: /vocab|كلمات|مفردات/, tag: 'Vocabulary' },
    { re: /قران|تفسير|سوره|تجويد/, tag: 'قرآن وتفسير' },
    { re: /حديث|سيره/, tag: 'حديث وسيرة' },
    { re: /فقه|صلاه|وضوء|زكاه|صوم|مذهب/, tag: 'فقه' },
    { re: /عقيده|توحيد|ايمان/, tag: 'عقيدة' },
    { re: /امتحان|اختبار|تقييم|نماذج|بوكليت|mock/, tag: 'امتحانات' },
    { re: /تدريب|اسئله|تمارين|نشاط|انشطه|اجب|سؤال/, tag: 'أسئلة وتدريبات' },
    { re: /مراجعه|ملخص|مكثف|تجميع|خلاصه/, tag: 'مراجعة' },
    { re: /فيديو|مرئي|مشاهده|video/, tag: 'فيديو' },
    { re: /صوت|استماع|audio/, tag: 'صوتي' },
    { re: /pdf|ملف|مذكره/, tag: 'ملف PDF' },
    { re: /تفاعلي|اختبر فهمك|لعبه|تطبيق/, tag: 'تفاعلي' },
    { re: /شرح الاستاذ|teacher_explanation|مستر حافظ/, tag: 'شرح الأستاذ' },
    { re: /امثله|محلول|تطبيقات/, tag: 'أمثلة محلولة' }
  ];

  var UNIT_MATCHERS = [
    { re: /الوحده الاولي|وحدة 1|unit\s*1|\bu1\b/i, tag: 'الوحدة الأولى' },
    { re: /الوحده الثانيه|وحدة 2|unit\s*2|\bu2\b/i, tag: 'الوحدة الثانية' },
    { re: /الوحده الثالثه|وحدة 3|unit\s*3|\bu3\b/i, tag: 'الوحدة الثالثة' },
    { re: /الوحده الرابعه|وحدة 4|unit\s*4|\bu4\b/i, tag: 'الوحدة الرابعة' },
    { re: /الوحده الخامسه|وحدة 5|unit\s*5|\bu5\b/i, tag: 'الوحدة الخامسة' },
    { re: /الوحده السادسه|وحدة 6|unit\s*6|\bu6\b/i, tag: 'الوحدة السادسة' }
  ];

  var SECTION_FALLBACK_SUB = {
    lessons: 'شرح أساسي',
    exercises: 'تدريبات وأنشطة',
    exams: 'امتحانات ونماذج',
    reviews: 'مراجعة مركزة',
    videos: 'وسائط وفيديو',
    teacher_explanation: 'شرح الأستاذ'
  };

  var SECTION_TAG = {
    lessons: 'شرح الدرس',
    exercises: 'أسئلة وتدريبات',
    exams: 'امتحانات',
    reviews: 'مراجعة',
    videos: 'فيديو',
    teacher_explanation: 'شرح الأستاذ'
  };

  function classifyItem(item, fallbackSubject, fallbackType) {
    item = item || {};
    var subject = item.subjectLabel || item.subject || fallbackSubject || '';
    var type = item.teacherContentType || item.type || fallbackType || '';
    var title = String(item.title || '');
    var content = String(item.content || '');
    var subText = String(item.sub || item.subtitle || '');
    var branch = String(item.branch || item.curriculumSubgroup || '');
    var explicitSub = String(item.subcategory || item.subCategory || '').trim();
    var explicitTags = parseTagsInput(item.tags);

    var combined = norm([title, subText, subject, branch, content.slice(0, 350)].join(' '));
    var fam = subjectFamily(subject);

    var subcategory = explicitSub;
    if (!subcategory) {
      for (var i = 0; i < SUBCATEGORY_RULES.length; i++) {
        var r = SUBCATEGORY_RULES[i];
        if ((r.fam === fam || fam === 'general') && r.re.test(combined)) {
          subcategory = r.sub;
          break;
        }
      }
    }
    if (!subcategory) {
      for (var j = 0; j < SUBCATEGORY_RULES.length; j++) {
        if (SUBCATEGORY_RULES[j].re.test(combined)) {
          subcategory = SUBCATEGORY_RULES[j].sub;
          break;
        }
      }
    }
    if (!subcategory) {
      if (type && SECTION_FALLBACK_SUB[type] && type !== 'lessons') {
        subcategory = SECTION_FALLBACK_SUB[type];
      } else {
        var presets = subcategoriesForSubject(subject);
        subcategory = presets[0] || 'شرح أساسي';
      }
    }

    var autoTags = [];
    for (var k = 0; k < TAG_RULES.length; k++) {
      if (TAG_RULES[k].re.test(combined)) autoTags.push(TAG_RULES[k].tag);
    }
    for (var u = 0; u < UNIT_MATCHERS.length; u++) {
      if (UNIT_MATCHERS[u].re.test(title + ' ' + subText)) {
        autoTags.push(UNIT_MATCHERS[u].tag);
        break;
      }
    }
    if (type && SECTION_TAG[type]) autoTags.push(SECTION_TAG[type]);
    if (item.video_url) autoTags.push('فيديو');
    if (item.audio_url) autoTags.push('صوتي');
    if (item.pdf_url) autoTags.push('ملف PDF');
    if (item.image_url || (Array.isArray(item.image_urls) && item.image_urls.length)) autoTags.push('شرح بالصور');
    if (item.hafezInteractive || (Array.isArray(item.interactiveQuestions) && item.interactiveQuestions.length)) autoTags.push('تفاعلي');
    if (branch) autoTags.push(branch);

    var tags = dedupeStrings(explicitTags.concat(autoTags)).slice(0, 6);
    if (!tags.length) tags.push('محتوى تعليمي');

    return {
      subcategory: subcategory,
      tags: tags,
      explicit: !!(explicitSub || explicitTags.length)
    };
  }

  function suggestTagsForSubject(subject, title, content, type) {
    var info = classifyItem({ title: title, content: content, subject: subject, type: type }, subject, type);
    var fam = subjectFamily(subject);
    var extra = {
      arabic: ['نحو', 'بلاغة', 'قراءة', 'نصوص', 'تعبير', 'إملاء', 'مراجعة'],
      math: ['جبر', 'هندسة', 'عمليات حسابية', 'مسائل كلامية', 'إحصاء', 'مراجعة'],
      science: ['تجارب', 'فيزياء وطاقة', 'كيمياء ومادة', 'أحياء', 'رسوم توضيحية', 'مراجعة'],
      social: ['تاريخ', 'جغرافيا', 'خرائط', 'شخصيات', 'مفاهيم', 'مراجعة'],
      english: ['Grammar', 'Vocabulary', 'Reading', 'Writing', 'Listening', 'مراجعة'],
      religion: ['قرآن وتفسير', 'حديث وسيرة', 'فقه', 'عقيدة', 'أحكام', 'أخلاق'],
      tech: ['برمجة', 'خوارزميات', 'ذكاء اصطناعي', 'تطبيق عملي', 'أمن رقمي'],
      general: ['شرح أساسي', 'أمثلة محلولة', 'أسئلة وتدريبات', 'امتحانات', 'مراجعة', 'فيديو', 'تفاعلي']
    }[fam] || [];
    return dedupeStrings(info.tags.concat(extra)).slice(0, 10);
  }

  // Runtime lesson index for lookups across Firestore + offline cache
  var lessonIndexById = Object.create(null);
  var lessonIndexByTitle = Object.create(null);
  var allCachedLessons = null;
  var loadingAllPromise = null;

  function indexRecord(rec) {
    if (!rec) return;
    if (rec.id != null) lessonIndexById[String(rec.id)] = rec;
    if (rec.title) lessonIndexByTitle[norm(rec.title)] = rec;
  }

  async function loadLessonDirectory(forceRefresh) {
    if (allCachedLessons && !forceRefresh) return allCachedLessons;
    if (loadingAllPromise && !forceRefresh) return loadingAllPromise;

    loadingAllPromise = (async function () {
      var byId = Object.create(null);
      var out = [];
      function addItem(item, fallbackId) {
        if (!item) return;
        var id = String(item.id != null ? item.id : fallbackId || '');
        if (!id || byId[id]) return;
        if (id.indexOf('__study_') === 0 || item.grade === '__system__' || String(item.type || '').indexOf('__study_') === 0) return;
        var merged = Object.assign({ id: id }, item);
        byId[id] = merged;
        out.push(merged);
        indexRecord(merged);
      }

      try {
        var offline = window.readOfflineLessons
          ? await window.readOfflineLessons()
          : JSON.parse(localStorage.getItem('offline_lessons') || '[]');
        if (Array.isArray(offline)) {
          offline.forEach(function (it, idx) { addItem(it, 'offline_' + idx); });
        }
      } catch (_) {}

      if (typeof db !== 'undefined' && db && navigator.onLine) {
        try {
          var snap = await db.collection('lessons').limit(400).get();
          snap.forEach(function (doc) {
            addItem(Object.assign({ id: doc.id }, doc.data() || {}), doc.id);
          });
        } catch (err) {
          console.warn('LessonTaxonomy: Firestore fetch skipped', err);
        }
      }

      allCachedLessons = out;
      loadingAllPromise = null;
      return out;
    })();

    return loadingAllPromise;
  }

  function injectStyles() {
    if (document.getElementById('lessonTaxonomyStyles')) return;
    var style = document.createElement('style');
    style.id = 'lessonTaxonomyStyles';
    style.textContent = [
      '.lt-panel{background:var(--white,#fff);border:1px solid #e2ece4;border-radius:16px;padding:14px;margin-bottom:14px;box-shadow:var(--shadow,0 2px 8px rgba(0,0,0,.06));}',
      '.lt-search-row{display:flex;gap:8px;align-items:center;margin-bottom:10px;}',
      '.lt-search-input{flex:1;min-width:0;min-height:42px;padding:8px 12px;border:1px solid #d5e2d8;border-radius:12px;background:#fafdfb;color:var(--black,#212121);font:inherit;font-size:14px;outline:none;}',
      '.lt-search-input:focus{border-color:var(--primary,#2E7D32);box-shadow:0 0 0 3px rgba(46,125,50,.12);}',
      '.lt-clear-btn{min-height:42px;padding:0 12px;border:1px solid #d5e2d8;border-radius:12px;background:#f4f8f5;color:#2e5a36;font:inherit;font-size:12px;font-weight:700;cursor:pointer;}',
      '.lt-group-label{font-size:12px;font-weight:700;color:#4f6655;margin:8px 0 6px;display:block;}',
      '.lt-filter-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;}',
      '.lt-filter-btn{min-height:40px;padding:7px 12px;border:1px solid #d5e2d8;border-radius:10px;background:#f7faf7;color:#27442d;font:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:background .15s,color .15s,border-color .15s;display:inline-flex;align-items:center;gap:5px;}',
      '.lt-filter-btn:hover{border-color:#81c784;background:#eef7ef;}',
      '.lt-filter-btn.is-active{background:#2E7D32;color:#fff;border-color:#2E7D32;}',
      '.lt-filter-count{opacity:.8;font-size:11px;font-weight:600;}',
      '.lt-status-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #edf3ee;font-size:12px;color:#526958;}',
      '.lt-reset-btn{min-height:36px;padding:5px 10px;border:1px solid #cfdcd1;border-radius:8px;background:transparent;color:#2E7D32;font:inherit;font-size:12px;font-weight:700;cursor:pointer;}',
      /* Zero-Pill static inline metadata on cards and viewer */
      '.lt-meta{margin-top:5px;font-size:12px;line-height:1.6;color:#2e6b36;font-weight:600;}',
      '.lt-viewer-taxonomy{margin:0 0 14px;padding-bottom:10px;border-bottom:1px solid #e6efe7;font-size:13px;line-height:1.8;color:#35663c;font-weight:600;}',
      /* Home search & quick tags */
      '.lt-home-tags{display:flex;flex-wrap:wrap;gap:6px;margin:-6px 0 14px;}',
      '.lt-home-results{background:var(--white,#fff);border:1px solid #dce8de;border-radius:16px;padding:12px;margin-bottom:16px;box-shadow:var(--shadow,0 2px 8px rgba(0,0,0,.08));max-height:420px;overflow-y:auto;}',
      '.lt-home-results-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:13px;font-weight:700;color:#245b35;}',
      '.lt-result-item{width:100%;text-align:right;background:#f9fcf9;border:1px solid #e3eee5;border-radius:12px;padding:11px 12px;margin-bottom:8px;cursor:pointer;font:inherit;display:flex;align-items:center;justify-content:space-between;gap:10px;}',
      '.lt-result-item:hover{border-color:#81c784;background:#eff8f0;}',
      '.lt-result-title{font-size:14px;font-weight:700;color:#1b2e20;margin-bottom:3px;}',
      '.lt-result-sub{font-size:12px;color:#526958;line-height:1.5;}',
      /* Modals & Tag picker helpers */
      '.lt-suggest-wrap{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.lt-suggest-btn{min-height:38px;padding:6px 10px;border:1px solid #cfe0d2;border-radius:8px;background:#f5faf6;color:#245b35;font:inherit;font-size:12px;font-weight:700;cursor:pointer;}',
      '.lt-suggest-btn.is-picked{background:#2E7D32;color:#fff;border-color:#2E7D32;}',
      '.lt-modal-overlay{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;}',
      '.lt-modal-card{width:min(480px,100%);max-height:90vh;overflow-y:auto;background:var(--white,#fff);color:var(--black,#212121);border-radius:18px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.28);border:1px solid #dce8de;}',
      '@media (max-width:600px){.lt-filter-btn,.lt-suggest-btn{min-height:44px;}}',
      'body.dark-mode .lt-panel,body.dark-mode .lt-home-results,body.dark-mode .lt-modal-card,[data-theme="dark"] .lt-panel,[data-theme="dark"] .lt-home-results,[data-theme="dark"] .lt-modal-card{background:#1E1E1E;color:#E8ECE9;border-color:#333;}',
      'body.dark-mode .lt-search-input,[data-theme="dark"] .lt-search-input{background:#262626;color:#F0F0F0;border-color:#3a3a3a;}',
      'body.dark-mode .lt-filter-btn,body.dark-mode .lt-clear-btn,body.dark-mode .lt-suggest-btn,[data-theme="dark"] .lt-filter-btn,[data-theme="dark"] .lt-clear-btn,[data-theme="dark"] .lt-suggest-btn{background:#292929;color:#D8E8DA;border-color:#3d3d3d;}',
      'body.dark-mode .lt-filter-btn.is-active,body.dark-mode .lt-suggest-btn.is-picked,[data-theme="dark"] .lt-filter-btn.is-active,[data-theme="dark"] .lt-suggest-btn.is-picked{background:#2E7D32;color:#fff;border-color:#2E7D32;}',
      'body.dark-mode .lt-meta,body.dark-mode .lt-viewer-taxonomy,body.dark-mode .lt-group-label,body.dark-mode .lt-status-row,[data-theme="dark"] .lt-meta,[data-theme="dark"] .lt-viewer-taxonomy{color:#9fd3a6;border-color:#333;}',
      'body.dark-mode .lt-result-item,[data-theme="dark"] .lt-result-item{background:#262626;border-color:#383838;}',
      'body.dark-mode .lt-result-title,[data-theme="dark"] .lt-result-title{color:#F2F5F2;}',
      'body.dark-mode .lt-result-sub,[data-theme="dark"] .lt-result-sub{color:#B8C4BA;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  // Content Screen Filter Bar
  var contentFilterState = {
    query: '',
    subcategory: '',
    tag: ''
  };
  var isApplyingContentFilter = false;
  var contentRefreshTimer = null;

  function currentSubjectGuess() {
    if (typeof currentSubject !== 'undefined' && currentSubject) return currentSubject;
    var h = document.getElementById('contentHeaderTitle');
    if (h && h.textContent) return h.textContent.split('-')[0].trim();
    var th = document.getElementById('termsTitle');
    return th ? th.textContent.trim() : '';
  }

  function currentSectionGuess() {
    if (typeof currentSection !== 'undefined' && currentSection) return currentSection;
    return '';
  }

  function ensureContentTaxonomyBar() {
    var list = document.getElementById('contentList');
    if (!list || !list.parentNode) return null;
    var bar = document.getElementById('lessonTaxonomyBar');
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'lessonTaxonomyBar';
      bar.className = 'lt-panel';
      bar.setAttribute('aria-label', 'تصنيف الدروس والبحث داخل المادة');
      bar.style.display = 'none';
      list.parentNode.insertBefore(bar, list);
    }
    return bar;
  }

  function extractItemMetaFromElement(el) {
    var titleEl = el.querySelector('.content-item-title') || el;
    var subEl = el.querySelector('.content-item-sub');
    var title = titleEl ? titleEl.textContent.trim() : '';
    var sub = subEl ? subEl.textContent.trim() : '';

    var onclickAttr = el.getAttribute('onclick') || '';
    var idMatch = onclickAttr.match(/viewContent\(['"]([^'"]+)['"]\)/);
    var docId = el.getAttribute('data-lesson-id') || (idMatch ? idMatch[1] : '');
    var matchedRecord = (docId && lessonIndexById[docId]) || lessonIndexByTitle[norm(title)] || null;

    var itemObj = Object.assign(
      {
        title: title,
        sub: sub,
        subcategory: el.getAttribute('data-subcategory') || '',
        tags: el.getAttribute('data-tags') || ''
      },
      matchedRecord || {},
      {
        title: title || (matchedRecord && matchedRecord.title) || '',
        sub: sub
      }
    );
    return classifyItem(itemObj, currentSubjectGuess(), currentSectionGuess());
  }

  function updateContentTaxonomyBar() {
    injectStyles();
    var list = document.getElementById('contentList');
    var bar = ensureContentTaxonomyBar();
    if (!list || !bar) return;

    // Hide when an open lesson body is rendered directly inside #contentList
    if (list.querySelector('article.lesson-body, .lesson-body')) {
      bar.style.display = 'none';
      return;
    }

    var items = Array.prototype.slice.call(list.querySelectorAll('.content-item'));
    if (!items.length) {
      bar.style.display = 'none';
      return;
    }

    isApplyingContentFilter = true;
    try {
      var subCounts = Object.create(null);
      var tagCounts = Object.create(null);
      var subOrder = [];
      var tagOrder = [];

      items.forEach(function (el) {
        var meta = extractItemMetaFromElement(el);
        el.setAttribute('data-lt-sub', meta.subcategory);
        el.setAttribute('data-lt-tags', meta.tags.join('|'));

        if (!subCounts[meta.subcategory]) subOrder.push(meta.subcategory);
        subCounts[meta.subcategory] = (subCounts[meta.subcategory] || 0) + 1;

        meta.tags.forEach(function (t) {
          if (!tagCounts[t]) tagOrder.push(t);
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        });

        var infoBox = el.querySelector('.content-item-info') || el;
        var metaEl = infoBox.querySelector('.lt-meta');
        if (!metaEl) {
          metaEl = document.createElement('div');
          metaEl.className = 'lt-meta';
          infoBox.appendChild(metaEl);
        }
        var metaText = 'التصنيف: ' + meta.subcategory + (meta.tags.length ? ' · ' + meta.tags.slice(0, 4).join(' · ') : '');
        if (metaEl.textContent !== metaText) metaEl.textContent = metaText;
      });

      if (contentFilterState.subcategory && !subCounts[contentFilterState.subcategory]) {
        contentFilterState.subcategory = '';
      }
      if (contentFilterState.tag && !tagCounts[contentFilterState.tag]) {
        contentFilterState.tag = '';
      }

      var q = norm(contentFilterState.query);
      var visibleCount = 0;
      items.forEach(function (el) {
        var sub = el.getAttribute('data-lt-sub') || '';
        var tagsStr = el.getAttribute('data-lt-tags') || '';
        var tagsList = tagsStr ? tagsStr.split('|') : [];
        var hay = norm((el.textContent || '') + ' ' + sub + ' ' + tagsStr);

        var ok = true;
        if (contentFilterState.subcategory && sub !== contentFilterState.subcategory) ok = false;
        if (ok && contentFilterState.tag && tagsList.indexOf(contentFilterState.tag) < 0) ok = false;
        if (ok && q && hay.indexOf(q) < 0) ok = false;

        el.style.display = ok ? '' : 'none';
        if (ok) visibleCount++;
      });

      var emptyNotice = document.getElementById('ltContentFilterEmpty');
      if (visibleCount === 0) {
        if (!emptyNotice) {
          emptyNotice = document.createElement('div');
          emptyNotice.id = 'ltContentFilterEmpty';
          emptyNotice.className = 'empty-state';
          emptyNotice.innerHTML = '<div class="empty-state-icon">🔎</div><p>لا توجد دروس تطابق التصنيف أو كلمة البحث الحالية</p>';
          list.appendChild(emptyNotice);
        }
      } else if (emptyNotice) {
        emptyNotice.remove();
      }

      tagOrder.sort(function (a, b) { return (tagCounts[b] || 0) - (tagCounts[a] || 0); });
      var topTags = tagOrder.slice(0, 10);

      bar.style.display = 'block';
      var focusSearch = document.activeElement && document.activeElement.id === 'ltContentSearchInput';
      var selStart = focusSearch ? document.activeElement.selectionStart : null;

      var html = '';
      html += '<div class="lt-search-row">';
      html += '<input id="ltContentSearchInput" type="search" class="lt-search-input" placeholder="ابحث داخل المادة بالعنوان أو الوسم..." value="' + esc(contentFilterState.query) + '" aria-label="بحث داخل المادة">';
      if (contentFilterState.query) {
        html += '<button type="button" id="ltContentSearchClear" class="lt-clear-btn">مسح</button>';
      }
      html += '</div>';

      if (subOrder.length > 0) {
        html += '<span class="lt-group-label">الفئة الفرعية</span><div class="lt-filter-row" role="group" aria-label="تصفية بالفئة الفرعية">';
        html += '<button type="button" class="lt-filter-btn' + (!contentFilterState.subcategory ? ' is-active' : '') + '" data-lt-sub-btn="">الكل <span class="lt-filter-count">(' + items.length + ')</span></button>';
        subOrder.forEach(function (subName) {
          var active = contentFilterState.subcategory === subName;
          html += '<button type="button" class="lt-filter-btn' + (active ? ' is-active' : '') + '" data-lt-sub-btn="' + esc(subName) + '">' + esc(subName) + ' <span class="lt-filter-count">(' + subCounts[subName] + ')</span></button>';
        });
        html += '</div>';
      }

      if (topTags.length > 0) {
        html += '<span class="lt-group-label">الوسوم</span><div class="lt-filter-row" role="group" aria-label="تصفية بالوسوم">';
        html += '<button type="button" class="lt-filter-btn' + (!contentFilterState.tag ? ' is-active' : '') + '" data-lt-tag-btn="">الكل</button>';
        topTags.forEach(function (tagName) {
          var active = contentFilterState.tag === tagName;
          html += '<button type="button" class="lt-filter-btn' + (active ? ' is-active' : '') + '" data-lt-tag-btn="' + esc(tagName) + '">' + esc(tagName) + ' <span class="lt-filter-count">(' + tagCounts[tagName] + ')</span></button>';
        });
        html += '</div>';
      }

      var hasActiveFilter = !!(contentFilterState.query || contentFilterState.subcategory || contentFilterState.tag);
      html += '<div class="lt-status-row"><span>عرض ' + visibleCount + ' من أصل ' + items.length + ' درس</span>' + (hasActiveFilter ? '<button type="button" id="ltResetFiltersBtn" class="lt-reset-btn">إظهار الكل</button>' : '') + '</div>';

      bar.innerHTML = html;

      var searchInput = document.getElementById('ltContentSearchInput');
      if (searchInput) {
        searchInput.addEventListener('input', function () {
          contentFilterState.query = this.value;
          updateContentTaxonomyBar();
        });
        if (focusSearch) {
          searchInput.focus();
          if (selStart != null && searchInput.setSelectionRange) {
            try { searchInput.setSelectionRange(selStart, selStart); } catch (_) {}
          }
        }
      }
      var clearBtn = document.getElementById('ltContentSearchClear');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          contentFilterState.query = '';
          updateContentTaxonomyBar();
        });
      }
      var resetBtn = document.getElementById('ltResetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          contentFilterState.query = '';
          contentFilterState.subcategory = '';
          contentFilterState.tag = '';
          updateContentTaxonomyBar();
        });
      }
      Array.prototype.forEach.call(bar.querySelectorAll('[data-lt-sub-btn]'), function (btn) {
        btn.addEventListener('click', function () {
          var val = btn.getAttribute('data-lt-sub-btn') || '';
          contentFilterState.subcategory = contentFilterState.subcategory === val ? '' : val;
          updateContentTaxonomyBar();
        });
      });
      Array.prototype.forEach.call(bar.querySelectorAll('[data-lt-tag-btn]'), function (btn) {
        btn.addEventListener('click', function () {
          var val = btn.getAttribute('data-lt-tag-btn') || '';
          contentFilterState.tag = contentFilterState.tag === val ? '' : val;
          updateContentTaxonomyBar();
        });
      });
    } finally {
      isApplyingContentFilter = false;
    }
  }

  function scheduleContentRefresh() {
    if (isApplyingContentFilter) return;
    clearTimeout(contentRefreshTimer);
    contentRefreshTimer = setTimeout(updateContentTaxonomyBar, 35);
  }

  // Terms Screen Explorer (searches & filters across Term 1 + Term 2 or Grade 1 units)
  var termsFilterState = { query: '', subcategory: '', tag: '' };

  function ensureTermsExplorer() {
    var termsList = document.getElementById('termsList');
    if (!termsList || !termsList.parentNode) return null;
    var box = document.getElementById('subjectTaxonomyExplorer');
    if (!box) {
      box = document.createElement('section');
      box.id = 'subjectTaxonomyExplorer';
      box.className = 'lt-panel';
      box.style.marginTop = '14px';
      box.setAttribute('aria-label', 'تصفح وبحث دروس المادة بالوسوم');
      termsList.parentNode.appendChild(box);
    }
    return box;
  }

  function matchesCurrentSubjectScope(item) {
    var subj = typeof currentSubject !== 'undefined' && currentSubject ? currentSubject : '';
    var grade = typeof currentGrade !== 'undefined' && currentGrade ? currentGrade : '';
    var stage = typeof currentStage !== 'undefined' && currentStage ? currentStage : '';
    if (!subj) return false;

    if (window.Ta3lemyCurriculumFix && typeof window.Ta3lemyCurriculumFix.normalizeSubject === 'function') {
      var targetSub = window.Ta3lemyCurriculumFix.normalizeSubject(subj);
      var itemSub = window.Ta3lemyCurriculumFix.normalizeSubject(item.subjectLabel || item.subject || '');
      if (itemSub !== targetSub) return false;
    } else if (norm(item.subjectLabel || item.subject || '') !== norm(subj)) {
      return false;
    }

    if (grade && item.grade && norm(item.grade) !== norm(grade)) return false;
    if (stage && item.stage && String(item.stage) !== String(stage)) return false;
    return true;
  }

  async function renderTermsExplorer() {
    injectStyles();
    var termsList = document.getElementById('termsList');
    var box = ensureTermsExplorer();
    if (!termsList || !box) return;

    var subj = typeof currentSubject !== 'undefined' && currentSubject ? currentSubject : '';
    if (!subj) { box.style.display = 'none'; return; }

    var menuItems = Array.prototype.slice.call(termsList.querySelectorAll('.menu-item'));
    if (menuItems.length) {
      // Grade 1 unit list rendered directly inside #termsList
      box.style.display = 'block';
      if (termsList.parentNode && box.nextSibling !== termsList) {
        termsList.parentNode.insertBefore(box, termsList);
      }
      var subs = subcategoriesForSubject(subj);
      var q = norm(termsFilterState.query);
      var visible = 0;
      menuItems.forEach(function (el) {
        var meta = classifyItem({ title: el.textContent || '' }, subj, 'lessons');
        var ok = true;
        if (termsFilterState.subcategory && meta.subcategory !== termsFilterState.subcategory) ok = false;
        if (ok && termsFilterState.tag && meta.tags.indexOf(termsFilterState.tag) < 0) ok = false;
        if (ok && q && norm(el.textContent + ' ' + meta.subcategory + ' ' + meta.tags.join(' ')).indexOf(q) < 0) ok = false;
        el.style.display = ok ? '' : 'none';
        if (ok) visible++;
      });
      box.innerHTML =
        '<div class="lt-group-label" style="margin-top:0">تصفية دروس ' + esc(subj) + '</div>' +
        '<div class="lt-search-row"><input id="ltTermsSearchInput" type="search" class="lt-search-input" placeholder="ابحث في وحدات المادة..." value="' + esc(termsFilterState.query) + '"></div>' +
        '<div class="lt-filter-row">' +
        '<button type="button" class="lt-filter-btn' + (!termsFilterState.subcategory ? ' is-active' : '') + '" data-lt-term-sub="">الكل</button>' +
        subs.slice(0, 5).map(function (s) {
          return '<button type="button" class="lt-filter-btn' + (termsFilterState.subcategory === s ? ' is-active' : '') + '" data-lt-term-sub="' + esc(s) + '">' + esc(s) + '</button>';
        }).join('') +
        '</div>' +
        '<div class="lt-status-row"><span>عرض ' + visible + ' من ' + menuItems.length + '</span></div>';
      bindTermsExplorerEvents(box);
      return;
    }

    // Standard Term 1 / Term 2 view: place explorer after term cards
    if (termsList.parentNode && termsList.nextSibling !== box) {
      termsList.parentNode.appendChild(box);
    }

    var all = await loadLessonDirectory(false);
    var scoped = all.filter(matchesCurrentSubjectScope);
    if (!scoped.length) {
      box.style.display = 'block';
      var quickTags = suggestTagsForSubject(subj, '', '', '');
      box.innerHTML =
        '<div class="lt-group-label" style="margin-top:0">الفئات الفرعية والوسوم في ' + esc(subj) + '</div>' +
        '<div style="font-size:12px;color:#5d7262;margin-bottom:8px;line-height:1.7">افتح أي قسم أعلاه (الدروس، التدريبات، الامتحانات، الفيديوهات) لتصفية المحتوى مباشرة حسب الفئة الفرعية أو الوسوم:</div>' +
        '<div class="lt-meta">' + esc(subcategoriesForSubject(subj).slice(0, 4).join(' · ')) + (quickTags.length ? ' · ' + esc(quickTags.slice(0, 4).join(' · ')) : '') + '</div>';
      return;
    }

    box.style.display = 'block';
    var subCounts = Object.create(null);
    var tagCounts = Object.create(null);
    var enriched = scoped.map(function (item) {
      var meta = classifyItem(item, subj, item.type);
      subCounts[meta.subcategory] = (subCounts[meta.subcategory] || 0) + 1;
      meta.tags.forEach(function (t) { tagCounts[t] = (tagCounts[t] || 0) + 1; });
      return { item: item, meta: meta };
    });

    var qTerm = norm(termsFilterState.query);
    var filtered = enriched.filter(function (entry) {
      if (termsFilterState.subcategory && entry.meta.subcategory !== termsFilterState.subcategory) return false;
      if (termsFilterState.tag && entry.meta.tags.indexOf(termsFilterState.tag) < 0) return false;
      if (qTerm) {
        var hay = norm([entry.item.title, entry.item.content, entry.meta.subcategory, entry.meta.tags.join(' ')].join(' '));
        if (hay.indexOf(qTerm) < 0) return false;
      }
      return true;
    });

    var subsKeys = Object.keys(subCounts);
    var tagsKeys = Object.keys(tagCounts).sort(function (a, b) { return tagCounts[b] - tagCounts[a]; }).slice(0, 8);
    var showResultsList = !!(qTerm || termsFilterState.subcategory || termsFilterState.tag);

    var html = '';
    html += '<div class="lt-group-label" style="margin-top:0">بحث وتصنيف سريع داخل ' + esc(subj) + ' (' + enriched.length + ' محتوى محفوظ)</div>';
    html += '<div class="lt-search-row"><input id="ltTermsSearchInput" type="search" class="lt-search-input" placeholder="ابحث في الترمين بالعنوان أو الوسم..." value="' + esc(termsFilterState.query) + '">';
    if (termsFilterState.query) html += '<button type="button" id="ltTermsClearBtn" class="lt-clear-btn">مسح</button>';
    html += '</div>';

    html += '<div class="lt-filter-row"><button type="button" class="lt-filter-btn' + (!termsFilterState.subcategory ? ' is-active' : '') + '" data-lt-term-sub="">كل الفئات</button>';
    subsKeys.forEach(function (s) {
      html += '<button type="button" class="lt-filter-btn' + (termsFilterState.subcategory === s ? ' is-active' : '') + '" data-lt-term-sub="' + esc(s) + '">' + esc(s) + ' <span class="lt-filter-count">(' + subCounts[s] + ')</span></button>';
    });
    html += '</div>';

    if (tagsKeys.length) {
      html += '<div class="lt-filter-row"><button type="button" class="lt-filter-btn' + (!termsFilterState.tag ? ' is-active' : '') + '" data-lt-term-tag="">كل الوسوم</button>';
      tagsKeys.forEach(function (t) {
        html += '<button type="button" class="lt-filter-btn' + (termsFilterState.tag === t ? ' is-active' : '') + '" data-lt-term-tag="' + esc(t) + '">' + esc(t) + '</button>';
      });
      html += '</div>';
    }

    if (showResultsList) {
      html += '<div style="margin-top:10px">';
      if (!filtered.length) {
        html += '<div style="font-size:13px;color:#68756d;padding:8px 0">لا توجد نتائج مطابقة في هذه المادة.</div>';
      } else {
        filtered.slice(0, 15).forEach(function (entry) {
          var it = entry.item;
          var m = entry.meta;
          html += '<button type="button" class="lt-result-item" data-lt-open-id="' + esc(it.id) + '">' +
            '<span><span class="lt-result-title" style="display:block">' + esc(it.title || 'بدون عنوان') + '</span>' +
            '<span class="lt-result-sub" style="display:block">' + esc(m.subcategory) + ' · ' + esc(m.tags.slice(0, 3).join(' · ')) + (it.term ? ' · الترم ' + esc(it.term) : '') + '</span></span>' +
            '<span style="font-size:20px;color:#68756d">‹</span></button>';
        });
      }
      html += '</div>';
    }

    box.innerHTML = html;
    bindTermsExplorerEvents(box);
  }

  function bindTermsExplorerEvents(box) {
    var focusSearch = document.activeElement && document.activeElement.id === 'ltTermsSearchInput';
    var input = document.getElementById('ltTermsSearchInput');
    if (input) {
      input.addEventListener('input', function () {
        termsFilterState.query = this.value;
        renderTermsExplorer();
      });
      if (focusSearch) input.focus();
    }
    var clearBtn = document.getElementById('ltTermsClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        termsFilterState.query = '';
        renderTermsExplorer();
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('[data-lt-term-sub]'), function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-lt-term-sub') || '';
        termsFilterState.subcategory = termsFilterState.subcategory === val ? '' : val;
        renderTermsExplorer();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-lt-term-tag]'), function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-lt-term-tag') || '';
        termsFilterState.tag = termsFilterState.tag === val ? '' : val;
        renderTermsExplorer();
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-lt-open-id]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-lt-open-id');
        if (id && typeof window.viewContent === 'function') window.viewContent(id);
      });
    });
  }

  // Viewer Screen taxonomy header
  function enhanceViewerTaxonomy() {
    injectStyles();
    var viewer = document.getElementById('viewerBody');
    if (!viewer) return;
    if (viewer.querySelector('.lt-viewer-taxonomy')) return;
    var heading = viewer.querySelector('h2, h3');
    if (!heading) return;
    var titleText = heading.textContent.trim();
    var rec = lessonIndexByTitle[norm(titleText)] || null;
    var meta = classifyItem(rec || { title: titleText }, currentSubjectGuess(), currentSectionGuess());
    var info = document.createElement('div');
    info.className = 'lt-viewer-taxonomy';
    info.textContent = 'التصنيف الفرعي: ' + meta.subcategory + ' · الوسوم: ' + meta.tags.join(' · ');
    heading.parentNode.insertBefore(info, heading.nextSibling);
  }

  // Global Search on Home Screen
  var homeActiveTag = '';
  var homeSearchDebounce = null;

  function ensureHomeSearchUI() {
    injectStyles();
    var home = document.getElementById('homeScreen');
    if (!home) return null;
    var searchBox = home.querySelector('.search-box');
    if (!searchBox || !searchBox.parentNode) return null;

    var searchInput = searchBox.querySelector('input');
    if (searchInput && !searchInput.getAttribute('data-lt-bound')) {
      searchInput.setAttribute('data-lt-bound', '1');
      searchInput.placeholder = 'ابحث عن درس، مادة، فئة فرعية أو وسم...';
    }

    var tagBar = document.getElementById('homeQuickTagBar');
    if (!tagBar) {
      tagBar = document.createElement('div');
      tagBar.id = 'homeQuickTagBar';
      tagBar.className = 'lt-home-tags';
      tagBar.setAttribute('role', 'group');
      tagBar.setAttribute('aria-label', 'تصنيفات البحث السريع');
      var quickTags = ['', 'نحو', 'رياضيات', 'علوم', 'فيديو', 'امتحانات', 'مراجعة', 'شرح الأستاذ'];
      tagBar.innerHTML = quickTags.map(function (tag) {
        return '<button type="button" class="lt-filter-btn' + (tag === homeActiveTag ? ' is-active' : '') + '" data-home-tag="' + esc(tag) + '">' + (tag ? esc(tag) : 'الكل') + '</button>';
      }).join('');
      searchBox.parentNode.insertBefore(tagBar, searchBox.nextSibling);
      Array.prototype.forEach.call(tagBar.querySelectorAll('[data-home-tag]'), function (btn) {
        btn.addEventListener('click', function () {
          var t = btn.getAttribute('data-home-tag') || '';
          homeActiveTag = homeActiveTag === t ? '' : t;
          Array.prototype.forEach.call(tagBar.querySelectorAll('[data-home-tag]'), function (b) {
            b.classList.toggle('is-active', (b.getAttribute('data-home-tag') || '') === homeActiveTag);
          });
          var inp = searchBox.querySelector('input');
          runGlobalSearch(inp ? inp.value : '');
        });
      });
    }

    var resultsBox = document.getElementById('globalSearchResults');
    if (!resultsBox) {
      resultsBox = document.createElement('div');
      resultsBox.id = 'globalSearchResults';
      resultsBox.className = 'lt-home-results';
      resultsBox.style.display = 'none';
      tagBar.parentNode.insertBefore(resultsBox, tagBar.nextSibling);
    }
    return { searchInput: searchInput, resultsBox: resultsBox, tagBar: tagBar };
  }

  async function runGlobalSearch(rawQuery) {
    var ui = ensureHomeSearchUI();
    if (!ui) return;
    var q = String(rawQuery || '').trim();
    var qNorm = norm(q);

    if (!qNorm && !homeActiveTag) {
      ui.resultsBox.style.display = 'none';
      ui.resultsBox.innerHTML = '';
      return;
    }

    ui.resultsBox.style.display = 'block';
    ui.resultsBox.innerHTML = '<div style="font-size:13px;color:#526958;padding:6px">⏳ جاري البحث في المناهج والدروس والوسوم...</div>';

    var lessons = await loadLessonDirectory(false);
    var matches = [];

    lessons.forEach(function (item) {
      var meta = classifyItem(item, item.subject, item.type);
      var haystack = norm([
        item.title,
        item.subjectLabel || item.subject,
        item.grade,
        item.branch,
        item.teacherName,
        meta.subcategory,
        meta.tags.join(' '),
        String(item.content || '').slice(0, 220)
      ].join(' '));

      if (homeActiveTag) {
        var tagNorm = norm(homeActiveTag);
        var hasTag = meta.tags.some(function (t) { return norm(t).indexOf(tagNorm) >= 0; }) ||
          norm(meta.subcategory).indexOf(tagNorm) >= 0 ||
          norm(item.subjectLabel || item.subject || '').indexOf(tagNorm) >= 0;
        if (!hasTag) return;
      }

      if (qNorm && haystack.indexOf(qNorm) < 0) return;

      var score = 0;
      if (qNorm && norm(item.title).indexOf(qNorm) >= 0) score += 4;
      if (qNorm && (norm(meta.subcategory).indexOf(qNorm) >= 0 || meta.tags.some(function (t) { return norm(t).indexOf(qNorm) >= 0; }))) score += 3;
      if (qNorm && norm(item.subjectLabel || item.subject).indexOf(qNorm) >= 0) score += 2;
      matches.push({ item: item, meta: meta, score: score });
    });

    matches.sort(function (a, b) { return b.score - a.score; });

    // Match subjects too when typing text
    var subjectMatches = [];
    if (qNorm) {
      var seenSubj = Object.create(null);
      var allSubs = []
        .concat(typeof generalSubjects !== 'undefined' && Array.isArray(generalSubjects) ? generalSubjects : [])
        .concat(typeof azharSubjects !== 'undefined' && Array.isArray(azharSubjects) ? azharSubjects : []);
      allSubs.forEach(function (s) {
        if (!s || !s.name || seenSubj[s.name]) return;
        seenSubj[s.name] = true;
        var subsList = subcategoriesForSubject(s.name);
        if (norm(s.name).indexOf(qNorm) >= 0 || subsList.some(function (x) { return norm(x).indexOf(qNorm) >= 0; })) {
          subjectMatches.push({ subject: s, subs: subsList });
        }
      });
    }

    var html = '<div class="lt-home-results-head"><span>نتائج البحث (' + (matches.length + subjectMatches.length) + ')</span><button type="button" id="ltCloseHomeSearch" class="lt-reset-btn">إغلاق</button></div>';

    if (!matches.length && !subjectMatches.length) {
      html += '<div style="font-size:13px;color:#68756d;padding:10px 4px">لا توجد نتائج مطابقة. جرّب اسم مادة أو وسماً آخر مثل: نحو، جبر، فيزياء، امتحانات.</div>';
    } else {
      subjectMatches.slice(0, 4).forEach(function (entry) {
        html += '<button type="button" class="lt-result-item" data-lt-subject="' + esc(entry.subject.name) + '">' +
          '<span><span class="lt-result-title" style="display:block">' + esc((entry.subject.icon || '📚') + ' مادة ' + entry.subject.name) + '</span>' +
          '<span class="lt-result-sub" style="display:block">الفئات: ' + esc(entry.subs.slice(0, 3).join(' · ')) + '</span></span>' +
          '<span style="font-size:18px;color:#2E7D32">‹</span></button>';
      });

      matches.slice(0, 20).forEach(function (entry) {
        var it = entry.item;
        var m = entry.meta;
        var subjName = it.subjectLabel || it.subject || '';
        html += '<button type="button" class="lt-result-item" data-lt-lesson-id="' + esc(it.id) + '">' +
          '<span><span class="lt-result-title" style="display:block">' + esc(it.title || 'بدون عنوان') + '</span>' +
          '<span class="lt-result-sub" style="display:block">' + esc(subjName) + (it.grade ? ' · الصف ' + esc(it.grade) : '') + ' · ' + esc(m.subcategory) + ' · ' + esc(m.tags.slice(0, 3).join(' · ')) + '</span></span>' +
          '<span style="font-size:18px;color:#68756d">‹</span></button>';
      });
    }

    ui.resultsBox.innerHTML = html;

    var closeBtn = document.getElementById('ltCloseHomeSearch');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        homeActiveTag = '';
        if (ui.searchInput) ui.searchInput.value = '';
        Array.prototype.forEach.call(ui.tagBar.querySelectorAll('[data-home-tag]'), function (b, idx) {
          b.classList.toggle('is-active', idx === 0);
        });
        ui.resultsBox.style.display = 'none';
      });
    }
    Array.prototype.forEach.call(ui.resultsBox.querySelectorAll('[data-lt-lesson-id]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-lt-lesson-id');
        if (id && typeof window.viewContent === 'function') window.viewContent(id);
      });
    });
    Array.prototype.forEach.call(ui.resultsBox.querySelectorAll('[data-lt-subject]'), function (btn) {
      btn.addEventListener('click', function () {
        if (typeof window.openEducation === 'function') window.openEducation();
      });
    });
  }

  window.globalSearch = function (q) {
    clearTimeout(homeSearchDebounce);
    homeSearchDebounce = setTimeout(function () {
      runGlobalSearch(q);
    }, 180);
  };

  // Authoring helpers for #addLessonScreen and #teacherUploadScreen
  function bindTagSuggestions(subjectEl, titleEl, typeEl, subInputEl, subListId, tagsInputEl, suggestContainerEl) {
    if (!subjectEl || !tagsInputEl || !suggestContainerEl) return;

    function refreshSuggestions() {
      var subj = subjectEl.value || '';
      var title = titleEl ? titleEl.value : '';
      var type = typeEl ? typeEl.value : '';

      var subList = subListId ? document.getElementById(subListId) : null;
      var subs = subcategoriesForSubject(subj);
      if (subList) {
        subList.innerHTML = subs.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join('');
      }
      if (subInputEl && !subInputEl.placeholder) {
        subInputEl.placeholder = 'مثال: ' + (subs[0] || 'شرح أساسي');
      }

      var currentPicked = parseTagsInput(tagsInputEl.value).map(norm);
      var suggested = suggestTagsForSubject(subj, title, '', type);
      suggestContainerEl.innerHTML = suggested.map(function (tag) {
        var picked = currentPicked.indexOf(norm(tag)) >= 0;
        return '<button type="button" class="lt-suggest-btn' + (picked ? ' is-picked' : '') + '" data-lt-pick-tag="' + esc(tag) + '">' + (picked ? '✓ ' : '+ ') + esc(tag) + '</button>';
      }).join('');

      Array.prototype.forEach.call(suggestContainerEl.querySelectorAll('[data-lt-pick-tag]'), function (btn) {
        btn.addEventListener('click', function () {
          var tag = btn.getAttribute('data-lt-pick-tag');
          var list = parseTagsInput(tagsInputEl.value);
          var idx = -1;
          for (var i = 0; i < list.length; i++) {
            if (norm(list[i]) === norm(tag)) { idx = i; break; }
          }
          if (idx >= 0) list.splice(idx, 1);
          else list.push(tag);
          tagsInputEl.value = list.join('، ');
          refreshSuggestions();
        });
      });
    }

    if (tagsInputEl.getAttribute('data-lt-bound') !== '1') {
      tagsInputEl.setAttribute('data-lt-bound', '1');
      subjectEl.addEventListener('change', refreshSuggestions);
      if (titleEl) titleEl.addEventListener('input', refreshSuggestions);
      if (typeEl) typeEl.addEventListener('change', refreshSuggestions);
      tagsInputEl.addEventListener('input', refreshSuggestions);
    }
    refreshSuggestions();
  }

  function attachAddLessonFormHelpers() {
    var subj = document.getElementById('newLessonSubject');
    var title = document.getElementById('newLessonTitle');
    var type = document.getElementById('newLessonType');
    var subInput = document.getElementById('newLessonSubcategory');
    var tagsInput = document.getElementById('newLessonTags');
    var suggestBox = document.getElementById('newLessonTagSuggestions');
    if (subj && tagsInput && suggestBox) {
      bindTagSuggestions(subj, title, type, subInput, 'newLessonSubcategoryList', tagsInput, suggestBox);
    }
  }

  // Modal for Owner to update Subcategory & Tags on any existing lesson
  function openEditLessonTaxonomyModal(lessonId, currentData, onSaved) {
    injectStyles();
    var old = document.getElementById('ltEditTaxonomyModal');
    if (old) old.remove();

    currentData = currentData || lessonIndexById[String(lessonId)] || {};
    var classified = classifyItem(currentData, currentData.subjectLabel || currentData.subject, currentData.type);
    var initialSub = currentData.subcategory || '';
    var initialTags = Array.isArray(currentData.tags) && currentData.tags.length
      ? currentData.tags.join('، ')
      : '';
    var subs = subcategoriesForSubject(currentData.subjectLabel || currentData.subject || '');

    var overlay = document.createElement('div');
    overlay.id = 'ltEditTaxonomyModal';
    overlay.className = 'lt-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<div class="lt-modal-card">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
      '<h3 style="margin:0;font-size:17px;color:#2E7D32">🏷️ تصنيف ووسوم الدرس</h3>' +
      '<button type="button" id="ltModalClose" style="border:0;background:#f2f5f3;width:36px;height:36px;border-radius:10px;font-size:18px;cursor:pointer">✕</button>' +
      '</div>' +
      '<div style="font-size:13px;font-weight:700;margin-bottom:12px;color:#3b4d3e">' + esc(currentData.title || 'بدون عنوان') + '</div>' +
      '<div class="form-group"><label class="form-label" for="ltModalSubInput">الفئة الفرعية</label>' +
      '<input id="ltModalSubInput" type="text" class="form-input" list="ltModalSubList" value="' + esc(initialSub) + '" placeholder="مقترح: ' + esc(classified.subcategory) + '">' +
      '<datalist id="ltModalSubList">' + subs.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join('') + '</datalist>' +
      '<div class="lt-suggest-wrap">' + subs.map(function (s) {
        return '<button type="button" class="lt-suggest-btn" data-lt-pick-sub="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="form-group"><label class="form-label" for="ltModalTagsInput">الوسوم (افصل بفاصلة)</label>' +
      '<input id="ltModalTagsInput" type="text" class="form-input" value="' + esc(initialTags) + '" placeholder="مثال: ' + esc(classified.tags.slice(0, 3).join('، ')) + '">' +
      '<div id="ltModalTagSuggestions" class="lt-suggest-wrap"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px">' +
      '<button type="button" id="ltModalSaveBtn" class="btn-primary" style="flex:1">💾 حفظ التصنيف</button>' +
      '<button type="button" id="ltModalCancelBtn" class="lt-clear-btn" style="min-height:48px;padding:0 16px">إلغاء</button>' +
      '</div></div>';

    document.body.appendChild(overlay);

    var closeModal = function () { overlay.remove(); };
    document.getElementById('ltModalClose').onclick = closeModal;
    document.getElementById('ltModalCancelBtn').onclick = closeModal;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });

    var subEl = document.getElementById('ltModalSubInput');
    var tagsEl = document.getElementById('ltModalTagsInput');
    var suggestEl = document.getElementById('ltModalTagSuggestions');

    Array.prototype.forEach.call(overlay.querySelectorAll('[data-lt-pick-sub]'), function (btn) {
      btn.addEventListener('click', function () {
        subEl.value = btn.getAttribute('data-lt-pick-sub') || '';
      });
    });

    var fakeSubject = { value: currentData.subjectLabel || currentData.subject || '', addEventListener: function () {} };
    var fakeTitle = { value: currentData.title || '', addEventListener: function () {} };
    var fakeType = { value: currentData.type || '', addEventListener: function () {} };
    bindTagSuggestions(fakeSubject, fakeTitle, fakeType, subEl, null, tagsEl, suggestEl);

    document.getElementById('ltModalSaveBtn').onclick = async function () {
      var saveBtn = this;
      var newSub = subEl.value.trim();
      var newTags = parseTagsInput(tagsEl.value);
      saveBtn.disabled = true;
      saveBtn.textContent = '⏳ جاري الحفظ...';
      try {
        await db.collection('lessons').doc(String(lessonId)).set({
          subcategory: newSub,
          tags: newTags,
          updated_at: new Date().toISOString()
        }, { merge: true });
        if (lessonIndexById[String(lessonId)]) {
          lessonIndexById[String(lessonId)].subcategory = newSub;
          lessonIndexById[String(lessonId)].tags = newTags;
        }
        allCachedLessons = null;
        if (window.showToast) window.showToast('✅ تم تحديث تصنيف ووسوم الدرس');
        closeModal();
        if (typeof onSaved === 'function') onSaved({ subcategory: newSub, tags: newTags });
      } catch (err) {
        console.error('Save taxonomy failed', err);
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 حفظ التصنيف';
        if (window.showToast) window.showToast('❌ تعذر حفظ التصنيف؛ تحقق من الاتصال');
      }
    };
  }

  function initObservers() {
    injectStyles();
    ensureHomeSearchUI();
    attachAddLessonFormHelpers();

    var contentList = document.getElementById('contentList');
    if (contentList && window.MutationObserver) {
      var obs = new window.MutationObserver(scheduleContentRefresh);
      obs.observe(contentList, { childList: true, subtree: true });
    }

    var termsList = document.getElementById('termsList');
    if (termsList && window.MutationObserver) {
      var termsObs = new window.MutationObserver(function () {
        termsFilterState.query = '';
        termsFilterState.subcategory = '';
        termsFilterState.tag = '';
        setTimeout(renderTermsExplorer, 40);
      });
      termsObs.observe(termsList, { childList: true });
    }

    var viewerBody = document.getElementById('viewerBody');
    if (viewerBody && window.MutationObserver) {
      var viewerObs = new window.MutationObserver(function () {
        setTimeout(enhanceViewerTaxonomy, 20);
      });
      viewerObs.observe(viewerBody, { childList: true });
    }

    if (typeof window.openContent === 'function' && !window.openContent.__ltWrapped) {
      var origOpenContent = window.openContent;
      var wrappedOpenContent = function () {
        contentFilterState.query = '';
        contentFilterState.subcategory = '';
        contentFilterState.tag = '';
        return origOpenContent.apply(this, arguments);
      };
      wrappedOpenContent.__ltWrapped = true;
      window.openContent = wrappedOpenContent;
    }

    if (typeof window.openSubject === 'function' && !window.openSubject.__ltWrapped) {
      var origOpenSubject = window.openSubject;
      var wrappedOpenSubject = function () {
        termsFilterState.query = '';
        termsFilterState.subcategory = '';
        termsFilterState.tag = '';
        var res = origOpenSubject.apply(this, arguments);
        setTimeout(renderTermsExplorer, 60);
        return res;
      };
      wrappedOpenSubject.__ltWrapped = true;
      window.openSubject = wrappedOpenSubject;
    }

    if (typeof window.openAddLesson === 'function' && !window.openAddLesson.__ltWrapped) {
      var origAdd = window.openAddLesson;
      var wrappedAdd = function () {
        var r = origAdd.apply(this, arguments);
        setTimeout(attachAddLessonFormHelpers, 50);
        return r;
      };
      wrappedAdd.__ltWrapped = true;
      window.openAddLesson = wrappedAdd;
    }

    scheduleContentRefresh();
  }

  window.LessonTaxonomy = {
    parseTagsInput: parseTagsInput,
    subcategoriesForSubject: subcategoriesForSubject,
    suggestTagsForSubject: suggestTagsForSubject,
    classifyItem: classifyItem,
    bindTagSuggestions: bindTagSuggestions,
    openEditLessonTaxonomyModal: openEditLessonTaxonomyModal,
    refreshContentBar: updateContentTaxonomyBar,
    refreshTermsExplorer: renderTermsExplorer,
    indexRecord: indexRecord
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObservers);
  } else {
    initObservers();
  }
  window.addEventListener('load', function () {
    initObservers();
    loadLessonDirectory(false);
  });
})();
