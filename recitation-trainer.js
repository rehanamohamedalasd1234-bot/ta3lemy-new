/* التسميع التفاعلي للقرآن الكريم (114 سورة + مقررات المالك) والكلمات الإنجليزية (مع إدارة المالك) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var CUSTOM_QURAN_KEY = 'ta3lemy_owner_quran_passages_v1';
  var CUSTOM_VOCAB_KEY = 'ta3lemy_owner_vocab_sets_v1';
  var DELETED_VOCAB_KEY = 'ta3lemy_owner_deleted_vocab_v1';
  var CLOUD_COLLECTION = 'study_recitation';

  // فهرس المصحف الشريف كاملًا (114 سورة) متاح فورًا حتى دون فتح شاشة المصحف مسبقًا
  var ALL_SURAHS_META = [
    [1,'الفاتحة',7],[2,'البقرة',286],[3,'آل عمران',200],[4,'النساء',176],[5,'المائدة',120],[6,'الأنعام',165],
    [7,'الأعراف',206],[8,'الأنفال',75],[9,'التوبة',129],[10,'يونس',109],[11,'هود',123],[12,'يوسف',111],
    [13,'الرعد',43],[14,'إبراهيم',52],[15,'الحجر',99],[16,'النحل',128],[17,'الإسراء',111],[18,'الكهف',110],
    [19,'مريم',98],[20,'طه',135],[21,'الأنبياء',112],[22,'الحج',78],[23,'المؤمنون',118],[24,'النور',64],
    [25,'الفرقان',77],[26,'الشعراء',227],[27,'النمل',93],[28,'القصص',88],[29,'العنكبوت',69],[30,'الروم',60],
    [31,'لقمان',34],[32,'السجدة',30],[33,'الأحزاب',73],[34,'سبأ',54],[35,'فاطر',45],[36,'يس',83],
    [37,'الصافات',182],[38,'ص',88],[39,'الزمر',75],[40,'غافر',85],[41,'فصلت',54],[42,'الشورى',53],
    [43,'الزخرف',89],[44,'الدخان',59],[45,'الجاثية',37],[46,'الأحقاف',35],[47,'محمد',38],[48,'الفتح',29],
    [49,'الحجرات',18],[50,'ق',45],[51,'الذاريات',60],[52,'الطور',49],[53,'النجم',62],[54,'القمر',55],
    [55,'الرحمن',78],[56,'الواقعة',96],[57,'الحديد',29],[58,'المجادلة',22],[59,'الحشر',24],[60,'الممتحنة',13],
    [61,'الصف',14],[62,'الجمعة',11],[63,'المنافقون',11],[64,'التغابن',18],[65,'الطلاق',12],[66,'التحريم',12],
    [67,'الملك',30],[68,'القلم',52],[69,'الحاقة',52],[70,'المعارج',44],[71,'نوح',28],[72,'الجن',28],
    [73,'المزمل',20],[74,'المدثر',56],[75,'القيامة',40],[76,'الإنسان',31],[77,'المرسلات',50],[78,'النبأ',40],
    [79,'النازعات',46],[80,'عبس',42],[81,'التكوير',29],[82,'الانفطار',19],[83,'المطففين',36],[84,'الانشقاق',25],
    [85,'البروج',22],[86,'الطارق',17],[87,'الأعلى',19],[88,'الغاشية',26],[89,'الفجر',30],[90,'البلد',20],
    [91,'الشمس',15],[92,'الليل',21],[93,'الضحى',11],[94,'الشرح',8],[95,'التين',8],[96,'العلق',19],
    [97,'القدر',5],[98,'البينة',8],[99,'الزلزلة',8],[100,'العاديات',11],[101,'القارعة',11],[102,'التكاثر',8],
    [103,'العصر',3],[104,'الهمزة',9],[105,'الفيل',5],[106,'قريش',4],[107,'الماعون',7],[108,'الكوثر',3],
    [109,'الكافرون',6],[110,'النصر',3],[111,'المسد',5],[112,'الإخلاص',4],[113,'الفلق',5],[114,'الناس',6]
  ];

  // سور محفوظة نصيًا محليًا للعمل الفوري بلا إنترنت
  var BUILTIN_SURAHS = [
    { number: 1, name: 'سورة الفاتحة', ayahs: ['بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'الرَّحْمَٰنِ الرَّحِيمِ', 'مَالِكِ يَوْمِ الدِّينِ', 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'] },
    { number: 94, name: 'سورة الشرح', ayahs: ['أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ', 'وَوَضَعْنَا عَنكَ وِزْرَكَ', 'الَّذِي أَنقَضَ ظَهْرَكَ', 'وَرَفَعْنَا لَكَ ذِكْرَكَ', 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', 'فَإِذَا فَرَغْتَ فَانصَبْ', 'وَإِلَىٰ رَبِّكَ فَارْغَب'] },
    { number: 95, name: 'سورة التين', ayahs: ['وَالتِّينِ وَالزَّيْتُونِ', 'وَطُورِ سِينِينَ', 'وَهَٰذَا الْبَلَدِ الْأَمِينِ', 'لَقَدْ خَلَقْنَا الْإِنسَانَ فِي أَحْسَنِ تَقْوِيمٍ', 'ثُمَّ رَدَدْنَاهُ أَسْفَلَ سَافِلِينَ', 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ فَلَهُمْ أَجْرٌ غَيْرُ مَمْنُونٍ', 'فَمَا يُكَذِّبُكَ بَعْدُ بِالدِّينِ', 'أَلَيْسَ اللَّهُ بِأَحْكَمِ الْحَاكِمِينَ'] },
    { number: 97, name: 'سورة القدر', ayahs: ['إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ', 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ', 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ', 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ', 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ'] },
    { number: 103, name: 'سورة العصر', ayahs: ['وَالْعَصْرِ', 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ', 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ'] },
    { number: 105, name: 'سورة الفيل', ayahs: ['أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ', 'أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ', 'وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ', 'تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ', 'فَجَعَلَهُمْ كَعَصْفٍ مَّأْكُولٍ'] },
    { number: 106, name: 'سورة قريش', ayahs: ['لِإِيلَافِ قُرَيْشٍ', 'إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ', 'فَلْيَعْبُدُوا رَبَّ هَٰذَا الْبَيْتِ', 'الَّذِي أَطْعَمَهُم مِّن جُوعٍ وَآمَنَهُم مِّنْ خَوْفٍ'] },
    { number: 107, name: 'سورة الماعون', ayahs: ['أَرَأَيْتَ الَّذِي يُكَذِّبُ بِالدِّينِ', 'فَذَٰلِكَ الَّذِي يَدُعُّ الْيَتِيمَ', 'وَلَا يَحُضُّ عَلَىٰ طَعَامِ الْمِسْكِينِ', 'فَوَيْلٌ لِّلْمُصَلِّينَ', 'الَّذِينَ هُمْ عَن صَلَاتِهِمْ سَاهُونَ', 'الَّذِينَ هُمْ يُرَاءُونَ', 'وَيَمْنَعُونَ الْمَاعُونَ'] },
    { number: 108, name: 'سورة الكوثر', ayahs: ['إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ', 'فَصَلِّ لِرَبِّكَ وَانْحَرْ', 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ'] },
    { number: 109, name: 'سورة الكافرون', ayahs: ['قُلْ يَا أَيُّهَا الْكَافِرُونَ', 'لَا أَعْبُدُ مَا تَعْبُدُونَ', 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ', 'وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ', 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ', 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ'] },
    { number: 110, name: 'سورة النصر', ayahs: ['إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ', 'وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا', 'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا'] },
    { number: 111, name: 'سورة المسد', ayahs: ['تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ', 'مَا أَغْنَىٰ عَنْهُ مَالُهُ وَمَا كَسَبَ', 'سَيَصْلَىٰ نَارًا ذَاتَ لَهَبٍ', 'وَامْرَأَتُهُ حَمَّالَةَ الْحَطَبِ', 'فِي جِيدِهَا حَبْلٌ مِّن مَّسَدٍ'] },
    { number: 112, name: 'سورة الإخلاص', ayahs: ['قُلْ هُوَ اللَّهُ أَحَدٌ', 'اللَّهُ الصَّمَدُ', 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'] },
    { number: 113, name: 'سورة الفلق', ayahs: ['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', 'مِن شَرِّ مَا خَلَقَ', 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ', 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ'] },
    { number: 114, name: 'سورة الناس', ayahs: ['قُلْ أَعُوذُ بِرَبِّ النَّاسِ', 'مَلِكِ النَّاسِ', 'إِلَٰهِ النَّاسِ', 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', 'مِنَ الْجِنَّةِ وَالنَّاسِ'] }
  ];

  var DEFAULT_WORD_SETS = [
    {
      id: 'kg_primary',
      title: 'رياض الأطفال والصفوف الأولى',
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
      id: 'upper_primary',
      title: 'ابتدائي (الصف 4 و 5 و 6)',
      words: [
        { en: 'Ecosystem', ar: 'نظام بيئي', ex: 'The desert is an amazing ecosystem.' },
        { en: 'Electricity', ar: 'كهرباء', ex: 'Do not touch electricity with wet hands.' },
        { en: 'Heritage', ar: 'تراث', ex: 'Egypt has a proud cultural heritage.' },
        { en: 'Monument', ar: 'أثر تاريخي', ex: 'The Pyramids are a famous monument.' },
        { en: 'Nutrition', ar: 'تغذية', ex: 'Good nutrition keeps your body strong.' },
        { en: 'Recycle', ar: 'يعيد تدوير', ex: 'We can recycle paper and plastic bottles.' }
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
    },
    {
      id: 'azhar_terms',
      title: 'الأزهر الشريف (مصطلحات إسلامية)',
      words: [
        { en: 'Mercy', ar: 'رحمة', ex: 'Islam teaches mercy to all creatures.' },
        { en: 'Patience', ar: 'صبر', ex: 'Patience is a key virtue in life.' },
        { en: 'Charity', ar: 'صدقة / زكاة', ex: 'Giving charity purifies wealth.' },
        { en: 'Honesty', ar: 'صدق وأمانة', ex: 'Honesty builds trust in society.' },
        { en: 'Mosque', ar: 'مسجد', ex: 'We pray together in the mosque.' },
        { en: 'Gratitude', ar: 'شكر الله', ex: 'Show gratitude for every blessing.' }
      ]
    }
  ];

  var activeTab = 'quran';
  var hideRatio = 0.4;
  var selectedSurahNum = '112'; // يمكن أن يكون رقم سورة '1'..'114' أو معرف مقطع مخصص 'qp_...'
  var surahSearch = '';
  var currentSurah = BUILTIN_SURAHS[12];
  var revealedTokens = {};
  var loadingSurah = false;
  var showOwnerQuranForm = false;
  var editQuranId = '';

  var wordSetId = 'kg_primary';
  var wordMode = 'list';
  var dictIdx = 0;
  var dictScore = 0;
  var dictAnswered = false;
  var dictMsg = '';
  var showOwnerWordSetForm = false;
  var showOwnerWordAddForm = false;
  var editWordIdx = -1;
  var cloudSynced = false;

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function isOwner() {
    return (typeof currentRole !== 'undefined' ? currentRole : window.currentRole) === 'owner';
  }

  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }

  function speakEnglish(text, rate) {
    try {
      if (!('speechSynthesis' in window)) {
        toast('النطق الصوتي غير مدعوم في هذا المتصفح');
        return;
      }
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate || 0.95;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function loadCustomQuran() {
    try {
      var list = JSON.parse(localStorage.getItem(CUSTOM_QURAN_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function saveCustomQuran(list) {
    try { localStorage.setItem(CUSTOM_QURAN_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function loadCustomVocabMap() {
    try {
      var parsed = JSON.parse(localStorage.getItem(CUSTOM_VOCAB_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) { return {}; }
  }

  function saveCustomVocabMap(map) {
    try { localStorage.setItem(CUSTOM_VOCAB_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function loadDeletedVocabMap() {
    try {
      var parsed = JSON.parse(localStorage.getItem(DELETED_VOCAB_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) { return {}; }
  }

  function saveDeletedVocabMap(map) {
    try { localStorage.setItem(DELETED_VOCAB_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function getMergedWordSets() {
    var map = loadCustomVocabMap();
    var delMap = loadDeletedVocabMap();
    var out = [];
    var seen = {};
    DEFAULT_WORD_SETS.forEach(function (s) {
      if (delMap[s.id]) return;
      out.push(map[s.id] ? JSON.parse(JSON.stringify(map[s.id])) : JSON.parse(JSON.stringify(s)));
      seen[s.id] = true;
    });
    Object.keys(map).forEach(function (id) {
      if (seen[id] || delMap[id]) return;
      if (map[id] && !map[id].__deleted) out.push(map[id]);
    });
    return out;
  }

  async function cloudSaveRecord(kind, id, payload) {
    if (typeof db === 'undefined' || !db || !navigator.onLine) return false;
    var docId = kind + '_' + id;
    var wrapped = Object.assign({ kind: kind, itemId: id, updatedAt: new Date().toISOString() }, payload);
    try {
      await db.collection(CLOUD_COLLECTION).doc(docId).set(wrapped);
      return true;
    } catch (_) {
      try {
        await db.collection('lessons').doc('__study_' + docId).set({
          grade: '__system__',
          type: '__study_' + kind,
          title: payload.title || payload.name || id,
          payload: JSON.stringify(wrapped),
          created_at: new Date().toISOString()
        });
        return true;
      } catch (err2) {
        console.warn('Recitation cloud save skipped:', err2);
        return false;
      }
    }
  }

  async function cloudDeleteRecord(kind, id, isBuiltin) {
    if (typeof db === 'undefined' || !db || !navigator.onLine) return;
    var docId = kind + '_' + id;
    try {
      if (isBuiltin) await db.collection(CLOUD_COLLECTION).doc(docId).set({ kind: kind, itemId: id, __deleted: true });
      else await db.collection(CLOUD_COLLECTION).doc(docId).delete();
    } catch (_) {
      try {
        var ref = db.collection('lessons').doc('__study_' + docId);
        if (isBuiltin) await ref.set({ grade: '__system__', type: '__study_' + kind, payload: JSON.stringify({ kind: kind, itemId: id, __deleted: true }), created_at: new Date().toISOString() });
        else await ref.delete();
      } catch (_) {}
    }
  }

  async function syncFromCloud(forceRender) {
    if (typeof db === 'undefined' || !db || !navigator.onLine) return;
    var qPassages = loadCustomQuran();
    var qMap = {};
    qPassages.forEach(function (q) { qMap[q.id] = q; });
    var vMap = loadCustomVocabMap();
    var vDel = loadDeletedVocabMap();
    var changed = false;

    function applyDoc(d) {
      if (!d || !d.kind) return;
      if (d.kind === 'quran') {
        if (d.__deleted) delete qMap[d.id];
        else qMap[d.id] = d;
        changed = true;
      } else if (d.kind === 'vocab') {
        var sid = d.id || d.itemId;
        if (d.__deleted) { vDel[sid] = true; delete vMap[sid]; }
        else { vMap[sid] = d; delete vDel[sid]; }
        changed = true;
      }
    }

    try {
      var snap = await db.collection(CLOUD_COLLECTION).get();
      snap.forEach(function (doc) { applyDoc(doc.data()); });
    } catch (_) {
      try {
        var fb = await db.collection('lessons').where('grade', '==', '__system__').get();
        fb.forEach(function (doc) {
          var idStr = String(doc.id);
          if (idStr.indexOf('__study_quran_') !== 0 && idStr.indexOf('__study_vocab_') !== 0) return;
          var data = doc.data() || {};
          if (!data.payload) return;
          try { applyDoc(JSON.parse(data.payload)); } catch (_) {}
        });
      } catch (err2) {
        console.warn('Recitation cloud sync skipped:', err2);
      }
    }

    if (changed) {
      saveCustomQuran(Object.keys(qMap).map(function (k) { return qMap[k]; }));
      saveCustomVocabMap(vMap);
      saveDeletedVocabMap(vDel);
      if (forceRender) render();
    }
    cloudSynced = true;
  }

  function ensureScreen() {
    if (document.getElementById('recitationTrainerScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'recitationTrainerScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#00695c,#00897b)">' +
        '<button class="icon-btn" type="button" onclick="goBack()">→</button>' +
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
    if (!cloudSynced) syncFromCloud(true);
  };

  async function selectSurah(key) {
    selectedSurahNum = String(key);
    revealedTokens = {};
    var customList = loadCustomQuran();
    var customFound = customList.find(function (p) { return String(p.id) === selectedSurahNum; });
    if (customFound) {
      currentSurah = {
        number: customFound.id,
        name: customFound.name,
        note: customFound.note || '',
        ayahs: customFound.ayahs || [],
        isCustom: true
      };
      render();
      return;
    }

    var num = Number(key);
    var builtin = BUILTIN_SURAHS.find(function (s) { return s.number === num; });
    if (builtin) {
      currentSurah = builtin;
      render();
      return;
    }
    loadingSurah = true;
    render();
    try {
      var offline = JSON.parse(localStorage.getItem('offline_quran_full') || 'null');
      if (offline && offline[num]) {
        var sd = offline[num];
        currentSurah = {
          number: num,
          name: sd.name,
          ayahs: (sd.ayahs || []).map(function (a) { return typeof a === 'string' ? a : a.text; })
        };
      } else {
        var r = await fetch('https://api.alquran.cloud/v1/surah/' + num + '/quran-uthmani');
        var j = await r.json();
        if (j && j.data && Array.isArray(j.data.ayahs)) {
          currentSurah = {
            number: num,
            name: j.data.name,
            ayahs: j.data.ayahs.map(function (a) { return a.text; })
          };
          // حفظ مؤقت لتعمل لاحقًا دون اتصال
          try {
            var cacheObj = offline || {};
            cacheObj[num] = { name: currentSurah.name, ayahs: currentSurah.ayahs };
            localStorage.setItem('offline_quran_full', JSON.stringify(cacheObj));
          } catch (_) {}
        }
      }
    } catch (_) {
      toast('تعذر تحميل السورة — تحقق من الاتصال أو أضف الآيات من لوحة المالك');
    }
    loadingSurah = false;
    render();
  }

  function deterministicHide(ayahIdx, wordIdx, ratio) {
    var seed = String(selectedSurahNum).split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0);
    var hash = ((seed * 31 + ayahIdx * 17 + wordIdx * 13) % 100) / 100;
    return hash < ratio;
  }

  function render() {
    var box = document.getElementById('recitationTrainerContent');
    if (!box) return;
    var header =
      '<div class="ss-hero" style="background:linear-gradient(135deg,#004d40,#00796b)">' +
        '<h2>🗣️ التسميع التفاعلي للقرآن والكلمات</h2>' +
        '<p>المصحف كاملًا (114 سورة) + مقررات الحفظ المضافة، وتدريب النطق والإملاء لكلمات اللغة الإنجليزية لجميع المراحل.</p>' +
      '</div>' +
      '<div class="ss-tabs">' +
        '<button type="button" class="ss-tab ' + (activeTab === 'quran' ? 'active' : '') + '" id="rtTabQuran">📖 تسميع القرآن (114 سورة)</button>' +
        '<button type="button" class="ss-tab ' + (activeTab === 'words' ? 'active' : '') + '" id="rtTabWords">🇬🇧 نطق وإملاء الكلمات</button>' +
      '</div>';

    box.innerHTML = header + (activeTab === 'quran' ? renderQuranTab() : renderWordsTab());
    document.getElementById('rtTabQuran').onclick = function () { activeTab = 'quran'; render(); };
    document.getElementById('rtTabWords').onclick = function () { activeTab = 'words'; render(); };
    bindEvents();
  }

  function getSurahCatalog() {
    var surahIndex = [];
    try { surahIndex = JSON.parse(localStorage.getItem('ta3lemy_surahs') || '[]'); } catch (_) {}
    if (Array.isArray(surahIndex) && surahIndex.length >= 114) {
      return surahIndex.map(function (s) {
        return { number: String(s.number), name: s.name, count: s.numberOfAyahs || '' };
      });
    }
    return ALL_SURAHS_META.map(function (m) {
      return { number: String(m[0]), name: 'سورة ' + m[1], count: m[2] };
    });
  }

  function renderQuranTab() {
    var customPassages = loadCustomQuran();
    var catalog = getSurahCatalog();
    var q = surahSearch.trim();
    var filteredCatalog = q
      ? catalog.filter(function (s) { return s.name.indexOf(q) >= 0 || String(s.number) === q; })
      : catalog;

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
      : (currentSurah.ayahs || []).map(function (ayahText, ai) {
          var words = String(ayahText || '').trim().split(/\s+/).filter(Boolean);
          var wHtml = words.map(function (w, wi) {
            var key = ai + '_' + wi;
            var shouldHide = wi === 0 && hideRatio < 0.75 ? false : deterministicHide(ai, wi, hideRatio);
            if (!shouldHide) return '<span>' + esc(w) + '</span> ';
            hiddenCount += 1;
            var isRev = !!revealedTokens[key];
            if (isRev) revealedCount += 1;
            return '<span class="blank-word ' + (isRev ? 'revealed' : '') + '" data-rt-word="' + key + '">' + esc(w) + '</span> ';
          }).join('');
          return wHtml + '<span style="color:#b8860b;font-size:17px"> ﴿' + (ai + 1) + '﴾ </span>';
        }).join('');

    var owner = isOwner();
    var editingObj = editQuranId ? customPassages.find(function (p) { return p.id === editQuranId; }) : null;

    var ownerBar = owner
      ? '<div class="ss-owner-bar">' +
          '<span class="ss-owner-bar-title">🛡️ تحكم المالك في التسميع القرآني</span>' +
          '<div class="ss-owner-actions">' +
            '<button type="button" class="ss-btn-mini" id="rtOwnerAddQuranBtn" style="background:#00695c;color:#fff">' + (showOwnerQuranForm ? '✕ إغلاق النموذج' : '➕ إضافة سورة / مقرر حفظ') + '</button>' +
          '</div>' +
        '</div>' +
        (showOwnerQuranForm
          ? '<div class="ss-card" style="border:1.5px solid #00897b">' +
              '<h4 style="margin:0 0 8px">' + (editingObj ? '✏️ تعديل المقرر / السورة' : '➕ إضافة سورة أو مقرر حفظ جديد') + '</h4>' +
              '<input class="ss-input" id="rtOqName" value="' + esc(editingObj ? editingObj.name : '') + '" placeholder="الاسم (مثال: مقرر الصف الرابع — سورة النبأ 1-20)">' +
              '<textarea class="ss-textarea" id="rtOqAyahs" rows="5" placeholder="اكتب كل آية في سطر مستقل...">' + esc(editingObj ? (editingObj.ayahs || []).join('\n') : '') + '</textarea>' +
              '<input class="ss-input" id="rtOqNote" value="' + esc(editingObj ? editingObj.note || '' : '') + '" placeholder="ملاحظة أو معاني كلمات مختصرة (اختياري)">' +
              '<button type="button" class="ss-btn ss-btn-primary" id="rtOqSaveBtn" style="width:100%">💾 حفظ ونشر للطلاب</button>' +
            '</div>'
          : '')
      : '';

    var customPassagesList = customPassages.length
      ? '<div class="ss-card" style="padding:12px">' +
          '<div style="font-size:12.5px;font-weight:800;color:#00695c;margin-bottom:8px">📌 المقررات والآيات المضافة من المعلم والمالك:</div>' +
          '<div class="ss-chips" style="margin-bottom:0">' +
            customPassages.map(function (p) {
              return '<div style="display:inline-flex;align-items:center;gap:4px">' +
                '<button type="button" class="ss-chip ' + (selectedSurahNum === String(p.id) ? 'active' : '') + '" data-rt-custom-q="' + esc(p.id) + '">' + esc(p.name) + '</button>' +
                (owner
                  ? '<button type="button" class="ss-btn-mini" data-rt-edit-q="' + esc(p.id) + '" style="background:#e3f2fd;color:#1565c0">✏️</button>' +
                    '<button type="button" class="ss-btn-mini" data-rt-del-q="' + esc(p.id) + '" style="background:#ffebee;color:#c62828">🗑️</button>'
                  : '') +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    return ownerBar + customPassagesList +
      '<div class="ss-card">' +
        '<label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:6px">🔍 ابحث في الـ 114 سورة أو اختر من القائمة:</label>' +
        '<input class="ss-input" id="rtSurahSearchInput" value="' + esc(surahSearch) + '" placeholder="اكتب اسم السورة أو رقمها (مثال: الكهف، يس، 67)...">' +
        '<select class="ss-select" id="rtSurahSelect">' +
          (customPassages.length
            ? '<optgroup label="📌 مقررات الحفظ المضافة">' +
                customPassages.map(function (p) {
                  return '<option value="' + esc(p.id) + '"' + (selectedSurahNum === String(p.id) ? ' selected' : '') + '>' + esc(p.name) + ' (' + (p.ayahs ? p.ayahs.length : 0) + ' آية)</option>';
                }).join('') +
              '</optgroup>'
            : '') +
          '<optgroup label="📖 المصحف الشريف كاملًا (114 سورة)">' +
            filteredCatalog.map(function (s) {
              return '<option value="' + esc(s.number) + '"' + (selectedSurahNum === String(s.number) ? ' selected' : '') + '>' + esc(s.number) + '. ' + esc(s.name) + (s.count ? ' (' + s.count + ' آية)' : '') + '</option>';
            }).join('') +
          '</optgroup>' +
        '</select>' +
        (currentSurah.note ? '<div style="background:#e8f5e9;color:#1b5e20;padding:8px 12px;border-radius:10px;font-size:12.5px;margin-bottom:10px">💡 ' + esc(currentSurah.note) + '</div>' : '') +
        '<div style="font-size:12.5px;font-weight:700;margin-bottom:6px">مستوى إخفاء الكلمات:</div>' +
        '<div class="ss-chips">' +
          levels.map(function (lv) {
            return '<button type="button" class="ss-chip ' + (hideRatio === lv.r ? 'active' : '') + '" data-rt-ratio="' + lv.r + '">' + lv.label + '</button>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#4f6154;margin-bottom:8px">' +
          '<span>اضغط على أي فراغ أخضر لكشف الكلمة والتأكد من حفظك</span>' +
          '<span>كُشف ' + revealedCount + ' / ' + hiddenCount + '</span>' +
        '</div>' +
        '<div class="quran-recite-box">' + ayahsHtml + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px">' +
          '<button type="button" class="ss-btn ss-btn-soft" id="rtHideAllBtn" style="flex:1">🙈 إخفاء الكل مجددًا</button>' +
          '<button type="button" class="ss-btn ss-btn-gold" id="rtRevealAllBtn" style="flex:1">👁️ كشف الكلمات كلها</button>' +
        '</div>' +
      '</div>';
  }

  function renderWordsTab() {
    var wordSets = getMergedWordSets();
    var set = wordSets.find(function (w) { return w.id === wordSetId; }) || wordSets[0];
    if (set) wordSetId = set.id;
    var owner = isOwner();

    var ownerBar = owner
      ? '<div class="ss-owner-bar">' +
          '<span class="ss-owner-bar-title">🛡️ تحكم المالك في كلمات الإنجليزي</span>' +
          '<div class="ss-owner-actions">' +
            '<button type="button" class="ss-btn-mini" id="wsOwnerNewSetBtn" style="background:#1565c0;color:#fff">' + (showOwnerWordSetForm ? '✕ إغلاق' : '➕ مجموعة كلمات جديدة') + '</button>' +
            (set ? '<button type="button" class="ss-btn-mini" id="wsOwnerAddWordBtn" style="background:#2e7d32;color:#fff">' + (showOwnerWordAddForm ? '✕ إغلاق' : '➕ إضافة / استيراد كلمات') + '</button>' : '') +
            (set && wordSets.length > 1 ? '<button type="button" class="ss-btn-mini" id="wsOwnerDelSetBtn" style="background:#ffebee;color:#c62828">🗑️ حذف المجموعة</button>' : '') +
          '</div>' +
        '</div>'
      : '';

    var newSetForm = owner && showOwnerWordSetForm
      ? '<div class="ss-card" style="border:1.5px solid #1565c0">' +
          '<h4 style="margin:0 0 8px">➕ إنشاء مجموعة كلمات إنجليزية جديدة</h4>' +
          '<input class="ss-input" id="wsNewSetTitle" placeholder="اسم المجموعة (مثال: الصف الثاني الثانوي — الوحدة الأولى)">' +
          '<textarea class="ss-textarea" id="wsNewSetBulk" rows="4" placeholder="أدخل الكلمات (اختياري) كل كلمة في سطر بالصيغة:\nword | المعنى بالعربية | Example sentence"></textarea>' +
          '<button type="button" class="ss-btn ss-btn-blue" id="wsSaveNewSetBtn" style="width:100%">💾 إنشاء المجموعة وحفظها للطلاب</button>' +
        '</div>'
      : '';

    var addWordForm = owner && showOwnerWordAddForm && set
      ? '<div class="ss-card" style="border:1.5px solid #2e7d32">' +
          '<h4 style="margin:0 0 8px">' + (editWordIdx >= 0 ? '✏️ تعديل الكلمة' : '➕ إضافة كلمة جديدة إلى: ' + esc(set.title)) + '</h4>' +
          '<input class="ss-input" id="wsWordEn" dir="ltr" value="' + esc(editWordIdx >= 0 && set.words[editWordIdx] ? set.words[editWordIdx].en : '') + '" placeholder="English word (e.g. Courage)">' +
          '<input class="ss-input" id="wsWordAr" value="' + esc(editWordIdx >= 0 && set.words[editWordIdx] ? set.words[editWordIdx].ar : '') + '" placeholder="المعنى بالعربية (مثال: شجاعة)">' +
          '<input class="ss-input" id="wsWordEx" dir="ltr" value="' + esc(editWordIdx >= 0 && set.words[editWordIdx] ? set.words[editWordIdx].ex : '') + '" placeholder="Example sentence (optional)">' +
          '<button type="button" class="ss-btn ss-btn-primary" id="wsSaveSingleWordBtn" style="width:100%;margin-bottom:10px">' + (editWordIdx >= 0 ? '💾 حفظ التعديل' : '➕ إضافة الكلمة') + '</button>' +
          (editWordIdx < 0
            ? '<details><summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:#1565c0">📥 أو استيراد عدة كلمات دفعة واحدة</summary>' +
                '<textarea class="ss-textarea" id="wsBulkWords" rows="4" style="margin-top:8px" placeholder="اكتب كل كلمة في سطر:\nAchieve | يحقق | Work hard to achieve your goals.\nRespect | احترام | Show respect to others."></textarea>' +
                '<button type="button" class="ss-btn ss-btn-blue" id="wsBulkImportBtn" style="width:100%">📥 استيراد الكلمات الآن</button>' +
              '</details>'
            : '') +
        '</div>'
      : '';

    var html = ownerBar + newSetForm + addWordForm +
      '<div class="ss-chips">' +
        wordSets.map(function (s) {
          return '<button type="button" class="ss-chip ' + (set && s.id === set.id ? 'active' : '') + '" data-ws-id="' + esc(s.id) + '">' + esc(s.title) + ' (' + s.words.length + ')</button>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px">' +
        '<button type="button" class="ss-btn ' + (wordMode === 'list' ? 'ss-btn-primary' : 'ss-btn-soft') + '" id="wsModeList" style="flex:1">🔊 نطق وتسميع الكلمات</button>' +
        '<button type="button" class="ss-btn ' + (wordMode === 'dictation' ? 'ss-btn-blue' : 'ss-btn-soft') + '" id="wsModeDict" style="flex:1">⌨️ اختبار الإملاء السماعي</button>' +
      '</div>';

    if (!set || !set.words.length) {
      return html + '<div class="ss-card" style="text-align:center;padding:24px"><p style="margin:0;color:#68756d">لا توجد كلمات في هذه المجموعة بعد.' + (owner ? ' اضغط «إضافة / استيراد كلمات» بالأعلى لإضافة كلمات.' : '') + '</p></div>';
    }

    if (wordMode === 'list') {
      html += set.words.map(function (w, i) {
        return '<div class="ss-card">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
            '<div style="flex:1;text-align:left" dir="ltr">' +
              '<div style="font-size:18px;font-weight:900;color:#1565c0">' + esc(w.en) + '</div>' +
              (w.ex ? '<div style="font-size:12px;color:#607080;margin-top:2px">' + esc(w.ex) + '</div>' : '') +
            '</div>' +
            '<div style="text-align:center;min-width:90px">' +
              '<span class="blank-word" id="wmMean_' + i + '" style="font-family:Cairo,sans-serif;font-size:13.5px;font-weight:700;padding:4px 10px" data-wm-toggle="' + i + '">' + esc(w.ar) + '</span>' +
              '<div style="font-size:10.5px;color:#777;margin-top:3px">اضغط للمعنى</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:5px">' +
              '<button type="button" class="ss-btn ss-btn-blue" style="min-height:36px;padding:6px 10px;font-size:12px" data-speak-word="' + esc(w.en) + '" data-speak-rate="0.95">🔊 نطق</button>' +
              '<button type="button" class="ss-btn ss-btn-soft" style="min-height:34px;padding:4px 10px;font-size:11px" data-speak-word="' + esc(w.en) + '" data-speak-rate="0.65">🐢 بطيء</button>' +
            '</div>' +
          '</div>' +
          (owner
            ? '<div style="display:flex;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed #e2e8e4">' +
                '<button type="button" class="ss-btn-mini" data-ws-edit-word="' + i + '" style="background:#e3f2fd;color:#1565c0">✏️ تعديل</button>' +
                '<button type="button" class="ss-btn-mini" data-ws-del-word="' + i + '" style="background:#ffebee;color:#c62828">🗑️ حذف</button>' +
              '</div>'
            : '') +
        '</div>';
      }).join('');
      return html;
    }

    if (dictIdx >= set.words.length) {
      return html + '<div class="ss-card" style="text-align:center;padding:24px">' +
        '<div style="font-size:46px">🏆</div>' +
        '<h3>انتهى اختبار الإملاء!</h3>' +
        '<p style="font-size:16px;font-weight:800;color:#2e7d32">نتيجتك: ' + dictScore + ' من ' + set.words.length + '</p>' +
        '<button type="button" class="ss-btn ss-btn-primary" id="dictRestartBtn" style="margin-top:10px">إعادة الاختبار</button>' +
      '</div>';
    }

    var word = set.words[dictIdx];
    return html + '<div class="ss-card" style="text-align:center">' +
      '<div style="font-size:12.5px;color:#5f6c62;font-weight:700;margin-bottom:10px">كلمة ' + (dictIdx + 1) + ' من ' + set.words.length + ' • النقاط: ' + dictScore + '</div>' +
      '<div style="font-size:16px;font-weight:800;margin-bottom:12px">المعنى بالعربية: <span style="color:#1b5e20">' + esc(word.ar) + '</span></div>' +
      '<div style="display:flex;gap:8px;justify-content:center;margin-bottom:14px">' +
        '<button type="button" class="ss-btn ss-btn-blue" data-speak-word="' + esc(word.en) + '" data-speak-rate="0.9">🔊 اسمع الكلمة</button>' +
        '<button type="button" class="ss-btn ss-btn-soft" data-speak-word="' + esc(word.en) + '" data-speak-rate="0.6">🐢 نطق بطيء</button>' +
      '</div>' +
      '<input class="ss-input" id="dictInput" dir="ltr" placeholder="Type the English spelling here..." style="text-align:center;font-weight:800;font-size:17px">' +
      (dictMsg ? '<div style="padding:10px;border-radius:10px;margin-bottom:10px;font-size:13.5px;font-weight:700;background:' + (dictMsg.indexOf('✅') === 0 ? '#e8f5e9;color:#1b5e20' : '#ffebee;color:#b71c1c') + '">' + esc(dictMsg) + '</div>' : '') +
      (!dictAnswered
        ? '<button type="button" class="ss-btn ss-btn-primary" id="dictCheckBtn" style="width:100%">تحقق من الإملاء ✓</button>'
        : '<button type="button" class="ss-btn ss-btn-blue" id="dictNextBtn" style="width:100%">الكلمة التالية ←</button>') +
    '</div>';
  }

  function bindEvents() {
    var searchEl = document.getElementById('rtSurahSearchInput');
    if (searchEl) {
      searchEl.oninput = function () {
        surahSearch = searchEl.value;
        var pos = searchEl.selectionStart;
        render();
        var again = document.getElementById('rtSurahSearchInput');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (_) {} }
      };
    }

    var sel = document.getElementById('rtSurahSelect');
    if (sel) sel.onchange = function () { selectSurah(sel.value); };

    document.querySelectorAll('[data-rt-custom-q]').forEach(function (b) {
      b.onclick = function () { selectSurah(b.getAttribute('data-rt-custom-q')); };
    });

    var addQBtn = document.getElementById('rtOwnerAddQuranBtn');
    if (addQBtn) addQBtn.onclick = function () {
      editQuranId = '';
      showOwnerQuranForm = !showOwnerQuranForm;
      render();
    };

    document.querySelectorAll('[data-rt-edit-q]').forEach(function (b) {
      b.onclick = function () {
        editQuranId = b.getAttribute('data-rt-edit-q');
        showOwnerQuranForm = true;
        render();
      };
    });

    document.querySelectorAll('[data-rt-del-q]').forEach(function (b) {
      b.onclick = async function () {
        var qid = b.getAttribute('data-rt-del-q');
        if (!confirm('حذف هذا المقرر القرآني؟')) return;
        var list = loadCustomQuran().filter(function (x) { return x.id !== qid; });
        saveCustomQuran(list);
        await cloudDeleteRecord('quran', qid, false);
        if (selectedSurahNum === qid) selectSurah('112');
        else render();
        toast('🗑️ تم الحذف');
      };
    });

    var saveQBtn = document.getElementById('rtOqSaveBtn');
    if (saveQBtn) saveQBtn.onclick = async function () {
      var name = document.getElementById('rtOqName').value.trim();
      var ayahsRaw = document.getElementById('rtOqAyahs').value.trim();
      var note = document.getElementById('rtOqNote').value.trim();
      var ayahs = ayahsRaw.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!name || !ayahs.length) { toast('⚠️ أدخل الاسم وآية واحدة على الأقل'); return; }
      var id = editQuranId || ('qp_' + Date.now());
      var obj = { id: id, name: name, ayahs: ayahs, note: note };
      var list = loadCustomQuran();
      var idx = list.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) list[idx] = obj; else list.unshift(obj);
      saveCustomQuran(list);
      await cloudSaveRecord('quran', id, obj);
      showOwnerQuranForm = false;
      editQuranId = '';
      toast('✅ تم حفظ المقرر القرآني ونشره للطلاب');
      selectSurah(id);
    };

    document.querySelectorAll('[data-rt-ratio]').forEach(function (b) {
      b.onclick = function () { hideRatio = Number(b.getAttribute('data-rt-ratio')); revealedTokens = {}; render(); };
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

    // Words tab bindings
    document.querySelectorAll('[data-ws-id]').forEach(function (b) {
      b.onclick = function () {
        wordSetId = b.getAttribute('data-ws-id');
        dictIdx = 0; dictScore = 0; dictAnswered = false; dictMsg = '';
        editWordIdx = -1;
        render();
      };
    });

    var newSetBtn = document.getElementById('wsOwnerNewSetBtn');
    if (newSetBtn) newSetBtn.onclick = function () { showOwnerWordSetForm = !showOwnerWordSetForm; render(); };

    var addWBtn = document.getElementById('wsOwnerAddWordBtn');
    if (addWBtn) addWBtn.onclick = function () { editWordIdx = -1; showOwnerWordAddForm = !showOwnerWordAddForm; render(); };

    var delSetBtn = document.getElementById('wsOwnerDelSetBtn');
    if (delSetBtn) delSetBtn.onclick = async function () {
      if (!confirm('حذف مجموعة الكلمات هذه بالكامل؟')) return;
      var vMap = loadCustomVocabMap();
      var vDel = loadDeletedVocabMap();
      var isBuiltin = DEFAULT_WORD_SETS.some(function (s) { return s.id === wordSetId; });
      delete vMap[wordSetId];
      if (isBuiltin) vDel[wordSetId] = true;
      saveCustomVocabMap(vMap);
      saveDeletedVocabMap(vDel);
      await cloudDeleteRecord('vocab', wordSetId, isBuiltin);
      var remain = getMergedWordSets();
      wordSetId = remain[0] ? remain[0].id : '';
      toast('🗑️ تم حذف المجموعة');
      render();
    };

    var saveSetBtn = document.getElementById('wsSaveNewSetBtn');
    if (saveSetBtn) saveSetBtn.onclick = async function () {
      var title = document.getElementById('wsNewSetTitle').value.trim();
      var bulk = document.getElementById('wsNewSetBulk').value.trim();
      if (!title) { toast('⚠️ أدخل اسم المجموعة'); return; }
      var words = parseBulkLines(bulk);
      var id = 'ws_' + Date.now();
      var obj = { id: id, title: title, words: words };
      var vMap = loadCustomVocabMap();
      vMap[id] = obj;
      saveCustomVocabMap(vMap);
      await cloudSaveRecord('vocab', id, obj);
      wordSetId = id;
      showOwnerWordSetForm = false;
      toast('✅ تم إنشاء المجموعة (' + words.length + ' كلمة)');
      render();
    };

    var saveSingleW = document.getElementById('wsSaveSingleWordBtn');
    if (saveSingleW) saveSingleW.onclick = async function () {
      var en = document.getElementById('wsWordEn').value.trim();
      var ar = document.getElementById('wsWordAr').value.trim();
      var ex = document.getElementById('wsWordEx').value.trim();
      if (!en || !ar) { toast('⚠️ أدخل الكلمة الإنجليزية ومعناها بالعربية'); return; }
      var sets = getMergedWordSets();
      var currentSet = sets.find(function (s) { return s.id === wordSetId; });
      if (!currentSet) return;
      if (editWordIdx >= 0 && currentSet.words[editWordIdx]) {
        currentSet.words[editWordIdx] = { en: en, ar: ar, ex: ex };
      } else {
        currentSet.words.unshift({ en: en, ar: ar, ex: ex });
      }
      var vMap = loadCustomVocabMap();
      vMap[currentSet.id] = currentSet;
      saveCustomVocabMap(vMap);
      await cloudSaveRecord('vocab', currentSet.id, currentSet);
      showOwnerWordAddForm = false;
      editWordIdx = -1;
      toast('✅ تم حفظ الكلمة ومزامنتها');
      render();
    };

    var bulkBtn = document.getElementById('wsBulkImportBtn');
    if (bulkBtn) bulkBtn.onclick = async function () {
      var raw = document.getElementById('wsBulkWords').value.trim();
      var items = parseBulkLines(raw);
      if (!items.length) { toast('⚠️ أدخل كلمة واحدة على الأقل بصيغة: word | المعنى'); return; }
      var sets = getMergedWordSets();
      var currentSet = sets.find(function (s) { return s.id === wordSetId; });
      if (!currentSet) return;
      currentSet.words = items.concat(currentSet.words);
      var vMap = loadCustomVocabMap();
      vMap[currentSet.id] = currentSet;
      saveCustomVocabMap(vMap);
      await cloudSaveRecord('vocab', currentSet.id, currentSet);
      showOwnerWordAddForm = false;
      toast('✅ تم استيراد ' + items.length + ' كلمة');
      render();
    };

    document.querySelectorAll('[data-ws-edit-word]').forEach(function (b) {
      b.onclick = function () {
        editWordIdx = Number(b.getAttribute('data-ws-edit-word'));
        showOwnerWordAddForm = true;
        render();
      };
    });

    document.querySelectorAll('[data-ws-del-word]').forEach(function (b) {
      b.onclick = async function () {
        var idx = Number(b.getAttribute('data-ws-del-word'));
        if (!confirm('حذف هذه الكلمة؟')) return;
        var sets = getMergedWordSets();
        var currentSet = sets.find(function (s) { return s.id === wordSetId; });
        if (!currentSet) return;
        currentSet.words.splice(idx, 1);
        var vMap = loadCustomVocabMap();
        vMap[currentSet.id] = currentSet;
        saveCustomVocabMap(vMap);
        await cloudSaveRecord('vocab', currentSet.id, currentSet);
        toast('🗑️ تم حذف الكلمة');
        render();
      };
    });

    var mList = document.getElementById('wsModeList');
    if (mList) mList.onclick = function () { wordMode = 'list'; render(); };
    var mDict = document.getElementById('wsModeDict');
    if (mDict) mDict.onclick = function () { wordMode = 'dictation'; dictIdx = 0; dictScore = 0; dictAnswered = false; dictMsg = ''; render(); };

    document.querySelectorAll('[data-speak-word]').forEach(function (b) {
      b.onclick = function () { speakEnglish(b.getAttribute('data-speak-word'), Number(b.getAttribute('data-speak-rate') || 0.95)); };
    });

    document.querySelectorAll('[data-wm-toggle]').forEach(function (el) {
      el.onclick = function () { el.classList.toggle('revealed'); };
    });

    var chk = document.getElementById('dictCheckBtn');
    if (chk) chk.onclick = function () {
      var sets = getMergedWordSets();
      var set = sets.find(function (w) { return w.id === wordSetId; }) || sets[0];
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
    if (nxt) nxt.onclick = function () { dictIdx += 1; dictAnswered = false; dictMsg = ''; render(); };

    var rst = document.getElementById('dictRestartBtn');
    if (rst) rst.onclick = function () { dictIdx = 0; dictScore = 0; dictAnswered = false; dictMsg = ''; render(); };
  }

  function parseBulkLines(raw) {
    if (!raw) return [];
    return raw.split(/\r?\n/).map(function (line) {
      var parts = line.split(/[|،\-:]+/);
      var en = (parts[0] || '').trim();
      var ar = (parts[1] || '').trim();
      var ex = (parts.slice(2).join(' ') || '').trim();
      if (!en || !ar) return null;
      return { en: en, ar: ar, ex: ex };
    }).filter(Boolean);
  }
})();
