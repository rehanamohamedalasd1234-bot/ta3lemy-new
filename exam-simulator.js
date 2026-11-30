/* محاكاة الامتحان الرسمي (بابل شيت + مؤقت حقيقي + تحليل الوحدات + تحكم المالك) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var LETTERS = ['أ', 'ب', 'ج', 'د'];
  var HISTORY_KEY = 'ta3lemy_official_exams_v1';
  var CUSTOM_EXAMS_KEY = 'ta3lemy_owner_exams_v2';
  var DELETED_BUILTIN_KEY = 'ta3lemy_owner_deleted_exams_v2';
  var CLOUD_COLLECTION = 'study_exams';

  var DEFAULT_EXAMS = [
    {
      id: 'primary_comprehensive',
      stage: 'الابتدائية',
      title: 'امتحان تأسيس وشامل المرحلة الابتدائية',
      subtitle: 'عربي • رياضيات • علوم • دراسات (الصفوف 4–6)',
      icon: '🎒',
      color: '#00838f',
      minutes: 10,
      questions: [
        { unit: 'اللغة العربية', q: '«أشرقتْ الشمسُ صباحًا» — إعراب كلمة «الشمسُ»:', opts: ['مبتدأ مرفوع بالضمة', 'فاعل مرفوع بالضمة', 'مفعول به منصوب', 'خبر مرفوع بالضمة'], ans: 1, exp: 'الشمس هي التي قامت بالفعل (أشرقت) فتُعرب فاعلًا مرفوعًا وعلامة رفعه الضمة.' },
        { unit: 'اللغة العربية', q: 'نوع اللام في كلمة «القمر»:', opts: ['لام شمسية تُكتب ولا تُنطق', 'لام قمرية تُكتب وتُنطق', 'حرف جر', 'لام التعليل'], ans: 1, exp: 'حرف القاف من حروف (ابغ حجك وخف عقيمه)، فاللام قمرية ساكنة تُكتب وتُنطق.' },
        { unit: 'الرياضيات', q: 'محيط مستطيل طوله 8 سم وعرضه 5 سم يساوي:', opts: ['13 سم', '26 سم', '40 سم', '16 سم'], ans: 1, exp: 'محيط المستطيل = (الطول + العرض) × 2 = (8 + 5) × 2 = 26 سم.' },
        { unit: 'الرياضيات', q: 'قيمة الكسر المكافئ للكسر 3/4 هي:', opts: ['6/8', '4/6', '6/12', '3/8'], ans: 0, exp: 'بضرب البسط والمقام في 2 نحصل على 6/8.' },
        { unit: 'العلوم', q: 'تُعرف العملية التي يصنع بها النبات غذاءه باستخدام ضوء الشمس بـ:', opts: ['التنفس الخلوي', 'البناء الضوئي', 'التبخر', 'الانصهار'], ans: 1, exp: 'البناء الضوئي عملية ينتج بها النبات الغذاء والأكسجين في وجود ضوء الشمس والكلوروفيل.' },
        { unit: 'العلوم', q: 'وحدة قياس الكتلة المناسبة لقياس وزن خاتم ذهبي هي:', opts: ['الكيلوجرام', 'الطن', 'الجرام', 'اللتر'], ans: 2, exp: 'الجرام يناسب الكتل الصغيرة كالمجوهرات.' },
        { unit: 'الدراسات الاجتماعية', q: 'أطول أنهار العالم ويمر عبر الأراضي المصرية من الجنوب إلى الشمال هو:', opts: ['نهر دجلة', 'نهر النيل', 'نهر الفرات', 'نهر الأمازون'], ans: 1, exp: 'نهر النيل شريان الحياة في مصر ويمر من الجنوب إلى الشمال ليصب في البحر المتوسط.' },
        { unit: 'اللغة الإنجليزية', q: 'My sister ____ to school by bus every day.', opts: ['go', 'goes', 'going', 'went'], ans: 1, exp: 'مع الفاعل المفرد (My sister) في المضارع البسيط نضيف للفعل es: goes.' }
      ]
    },
    {
      id: 'arabic_official',
      stage: 'الإعدادية',
      title: 'امتحان اللغة العربية الرسمي',
      subtitle: 'نحو • بلاغة • قراءة وأدب (إعدادي وثانوي)',
      icon: '📘',
      color: '#1565c0',
      minutes: 10,
      questions: [
        { unit: 'النحو', q: '«إنَّ المؤمنين صادقون» — إعراب كلمة «المؤمنين»:', opts: ['اسم إن منصوب بالفتحة', 'اسم إن منصوب بالياء', 'مبتدأ مرفوع بالواو', 'خبر إن مرفوع بالياء'], ans: 1, exp: 'جمع المذكر السالم يُنصب وعلامة نصبه الياء.' },
        { unit: 'النحو', q: 'الفعل المضارع «لم يسعَ المؤمن في الشر» مجزوم وعلامة جزمه:', opts: ['السكون', 'حذف النون', 'حذف حرف العلة', 'الفتحة المقدرة'], ans: 2, exp: 'يسعى معتل الآخر بالألف، فيُجزم بحذف حرف العلة.' },
        { unit: 'النحو', q: 'أي الكلمات الآتية ممنوعة من الصرف لعلة واحدة؟', opts: ['عمر', 'أحمد', 'مصابيح', 'إبراهيم'], ans: 2, exp: 'مصابيح صيغة منتهى الجموع (جمع تكسير بعد ألفه ثلاثة أحرف أوسطها ساكن).' },
        { unit: 'النحو', q: '«ما أروعَ الصدقَ!» — إعراب كلمة «الصدق»:', opts: ['فاعل مرفوع', 'مفعول به منصوب', 'خبر مرفوع', 'تمييز منصوب'], ans: 1, exp: 'المتعجب منه في صيغة (ما أفعله) يُعرب مفعولًا به منصوبًا.' },
        { unit: 'البلاغة', q: '«العلمُ نورٌ يهدي الحائرين» — نوع الصورة البيانية في «العلم نور»:', opts: ['تشبيه بليغ', 'استعارة مكنية', 'مجاز مرسل', 'كناية عن موصوف'], ans: 0, exp: 'تكون من المشبه (العلم) والمشبه به (نور) فقط، فهو تشبيه بليغ.' },
        { unit: 'البلاغة', q: '«ابتسمَ الصبحُ للناجحين» — نوع الصورة البيانية:', opts: ['تشبيه مفصل', 'استعارة مكنية', 'تشبيه تمثيلي', 'جناس تام'], ans: 1, exp: 'شُبِّه الصبح بإنسان يبتسم وحُذف المشبه به ودلَّ عليه لازم من لوازمه (ابتسم).' },
        { unit: 'البلاغة', q: 'العلاقة بين كلمتي «الليل والنهار» في بيت شعر تُسمى:', opts: ['سجعًا', 'طباقًا', 'جناسًا', 'تورية'], ans: 1, exp: 'الجمع بين الكلمة وضدها يُسمى طباق إيجاب.' },
        { unit: 'الأدب والنصوص', q: 'من أبرز سمات مدرسة الإحياء والبعث في الشعر العربي الحديث:', opts: ['الالتزام بالوزن والقافية واستلهام التراث', 'كتابة قصيدة النثر فقط', 'تجاهل القضايا الوطنية', 'هجر اللغة العربية الفصحى'], ans: 0, exp: 'حافظت مدرسة الإحياء والبعث على عمود الشعر العربي مع معالجة قضايا العصر.' },
        { unit: 'الإملاء والكتابة', q: 'أي الجمل التالية كُتبت فيها الهمزة كتابة صحيحة؟', opts: ['إن علمائنا مخلصون', 'إن علماءَنا مخلصون', 'إن علماءُنا مخلصون', 'إن علماءِنا مخلصون'], ans: 1, exp: 'علماء اسم إن منصوب، لذا تُرسم الهمزة المتوسطة على السطر (علماءَنا).' },
        { unit: 'الأدب والنصوص', q: 'تبدأ القراءة التحليلية الناقدة للنص بـ:', opts: ['حفظ النص دون فهم', 'تحديد الفكرة الرئيسة والأدلة', 'الاكتفاء بالعنوان', 'إهمال السياق التاريخي'], ans: 1, exp: 'الفهم الناقد يقوم على استخلاص الفكرة المحورية والأدلة المؤيدة لها.' }
      ]
    },
    {
      id: 'math_official',
      stage: 'الإعدادية',
      title: 'امتحان الرياضيات الرسمي',
      subtitle: 'جبر • هندسة • حساب مثلثات',
      icon: '📐',
      color: '#6a1b9a',
      minutes: 12,
      questions: [
        { unit: 'الجبر', q: 'مجموعة حل المعادلة س² - 9 = 0 في ح هي:', opts: ['{3}', '{-3}', '{3 , -3}', '{9 , -9}'], ans: 2, exp: 'س² = 9 ومنها س = ±3.' },
        { unit: 'الجبر', q: 'إذا كان للمعادلة أس² + ب س + جـ = 0 جذران حقيقيان متساويان فإن المميز:', opts: ['أكبر من الصفر', 'أصغر من الصفر', 'يساوي الصفر', 'يساوي 1'], ans: 2, exp: 'يتساوى الجذران الحقيقيان عندما ب² - 4أجـ = 0.' },
        { unit: 'الجبر', q: 'إذا كانت د(س) = 3س - 5 فإن د(4) =', opts: ['7', '12', '17', '2'], ans: 0, exp: 'د(4) = 3(4) - 5 = 12 - 5 = 7.' },
        { unit: 'الهندسة', q: 'مثلث قائم الزاوية طولا ضلعي القائمة فيه 6 سم و 8 سم، طول وتره يساوي:', opts: ['14 سم', '10 سم', '12 سم', '48 سم'], ans: 1, exp: 'الوتر = √(36 + 64) = √100 = 10 سم.' },
        { unit: 'الهندسة', q: 'قياس الزاوية المحيطية المرسومة في نصف دائرة يساوي:', opts: ['45°', '60°', '90°', '180°'], ans: 2, exp: 'الزاوية المحيطية المقابلة لقطر الدائرة قائمة (90°).' },
        { unit: 'الهندسة', q: 'مساحة مربع محيطه 24 سم تساوي:', opts: ['24 سم²', '36 سم²', '16 سم²', '48 سم²'], ans: 1, exp: 'طول الضلع = 24 ÷ 4 = 6 سم، والمساحة = 6 × 6 = 36 سم².' },
        { unit: 'حساب المثلثات', q: 'قيمة جا 30° + جتا 60° تساوي:', opts: ['0', '0.5', '1', '2'], ans: 2, exp: 'جا 30° = 0.5 وجتا 60° = 0.5 ومجموعهما = 1.' },
        { unit: 'حساب المثلثات', q: 'إذا كان جا²س + جتا²س =', opts: ['صفر', '1', '2', 'ظاس'], ans: 1, exp: 'هذه هي المتطابقة المثلثية الأساسية وقيمتها دائمًا 1.' },
        { unit: 'الجبر', q: 'الوسيط لمجموعة القيم {12 ، 5 ، 9 ، 15 ، 7} هو:', opts: ['5', '9', '12', '15'], ans: 1, exp: 'نرتب القيم: 5، 7، 9، 12، 15 فالوسيط هو القيمة الوسطى 9.' },
        { unit: 'الهندسة', q: 'مجموع قياسات الزوايا الداخلة للشكل الرباعي يساوي:', opts: ['180°', '270°', '360°', '540°'], ans: 2, exp: '(ن - 2) × 180 = (4 - 2) × 180 = 360°.' }
      ]
    },
    {
      id: 'prep_science_english',
      stage: 'الإعدادية',
      title: 'امتحان العلوم واللغة الإنجليزية (الإعدادي)',
      subtitle: 'تفاعلات كيميائية • كهرباء ووراثة • Grammar & Vocabulary',
      icon: '🔬',
      color: '#00695c',
      minutes: 10,
      questions: [
        { unit: 'العلوم', q: 'وحدة قياس شدة التيار الكهربائي هي:', opts: ['الفولت', 'الأمبير', 'الأوم', 'الكولوم'], ans: 1, exp: 'تُقاس شدة التيار الكهربائي بالأمبير (A).' },
        { unit: 'العلوم', q: 'في التفاعل الكيميائي، مجموع كتل المواد المتفاعلة ____ مجموع كتل المواد الناتجة:', opts: ['أكبر من', 'أصغر من', 'يساوي', 'نصف'], ans: 2, exp: 'تبعًا لقانون بقاء الكتلة في النظام المغلق.' },
        { unit: 'العلوم', q: 'تحمل المعلومات الوراثية المسؤولة عن نقل الصفات في الكائنات الحية عبر:', opts: ['الجينات والـ DNA', 'الهواء فقط', 'الماء فقط', 'كرات الدم الحمراء غير المنواة'], ans: 0, exp: 'الجينات المحمولة على الحمض النووي DNA هي المسؤولة عن وراثة الصفات.' },
        { unit: 'اللغة الإنجليزية', q: 'We should protect our ____ from pollution.', opts: ['environment', 'invention', 'station', 'schedule'], ans: 0, exp: 'environment تعني البيئة، وهو المعنى المناسب لحمايتها من التلوث.' },
        { unit: 'اللغة الإنجليزية', q: 'While I ____ my homework, the phone rang.', opts: ['do', 'did', 'was doing', 'am doing'], ans: 2, exp: 'بعد While يأتي الماضي المستمر (was/were + V-ing) ثم الماضي البسيط للحدث القاطع.' },
        { unit: 'اللغة الإنجليزية', q: 'This book is ____ interesting than the last one.', opts: ['much', 'more', 'most', 'very'], ans: 1, exp: 'في المقارنة مع الصفات الطويلة نستخدم more + الصفة + than.' }
      ]
    },
    {
      id: 'mixed_bakkalorya',
      stage: 'الثانوية والبكالوريا',
      title: 'امتحان شامل متعدد المواد (محاكاة البكالوريا والثانوي)',
      subtitle: 'عربي • إنجليزي • علوم متكاملة وفيزياء • رياضيات',
      icon: '🎓',
      color: '#2e7d32',
      minutes: 12,
      questions: [
        { unit: 'اللغة الإنجليزية', q: 'By next year, she ____ her secondary studies.', opts: ['finishes', 'will have finished', 'finished', 'was finishing'], ans: 1, exp: 'مع (By + وقت مستقبلي) نستخدم المستقبل التام (will have + P.P).' },
        { unit: 'اللغة الإنجليزية', q: 'He has lived in Cairo ____ 2018.', opts: ['for', 'since', 'ago', 'during'], ans: 1, exp: 'since تُستخدم مع بداية المدة الزمنية المحددة.' },
        { unit: 'اللغة الإنجليزية', q: 'If I ____ enough time, I would visit the museum.', opts: ['have', 'had', 'will have', 'having'], ans: 1, exp: 'الحالة الشرطية الثانية: If + Past Simple , would + inf.' },
        { unit: 'العلوم المتكاملة والفيزياء', q: 'وحدة قياس المقاومة الكهربائية هي:', opts: ['الأمبير', 'الفولت', 'الأوم', 'الواط'], ans: 2, exp: 'تُقاس المقاومة الكهربائية بوحدة الأوم (Ω).' },
        { unit: 'الأحياء', q: 'العضية المسؤولة عن إنتاج الطاقة (ATP) داخل الخلية هي:', opts: ['الرايبوسوم', 'الميتوكوندريا', 'النواة', 'جهاز جولجي'], ans: 1, exp: 'الميتوكوندريا هي مصنع الطاقة في الخلية.' },
        { unit: 'الكيمياء', q: 'الرقم الهيدروجيني (pH) للمحلول المتعادل يساوي:', opts: ['0', '5', '7', '14'], ans: 2, exp: 'المتعادل = 7، وأقل من 7 حمضي، وأكبر من 7 قلوي.' },
        { unit: 'اللغة العربية', q: '«كاد المطرُ ينزل» — حكم اقتران خبر «كاد» بـ(أنْ):', opts: ['يجب', 'يكثر', 'يقل', 'يمتنع'], ans: 2, exp: 'أفعال المقاربة (كاد وكرب) يقل اقتران خبرها بـ(أنْ).' },
        { unit: 'اللغة العربية', q: 'اسم الفاعل من الفعل «استخرج» هو:', opts: ['مستخرَج', 'مستخرِج', 'خارج', 'مخروج'], ans: 1, exp: 'من غير الثلاثي نأتي بالمضارع ونبدل حرف المضارعة ميمًا مضمومة ونكسر ما قبل الآخر.' },
        { unit: 'الرياضيات', q: 'ميل الخط المستقيم المار بالنقطتين (1، 2) و (3، 8) يساوي:', opts: ['2', '3', '4', '6'], ans: 1, exp: 'الميل = (8 - 2) ÷ (3 - 1) = 6 ÷ 2 = 3.' },
        { unit: 'الرياضيات', q: 'إذا كان احتمال نجاح طالب 0.85 فإن احتمال عدم نجاحه يساوي:', opts: ['0.15', '0.25', '0.85', '1.00'], ans: 0, exp: '1 - 0.85 = 0.15.' }
      ]
    },
    {
      id: 'azhar_official',
      stage: 'الأزهر الشريف',
      title: 'امتحان المواد الشرعية (الأزهر الشريف)',
      subtitle: 'فقه • توحيد • حديث • تفسير',
      icon: '🕌',
      color: '#b8860b',
      minutes: 10,
      questions: [
        { unit: 'الفقه', q: 'من فرائض الوضوء المتفق عليها بين المذاهب:', opts: ['التسمية', 'المضمضة', 'غسل الوجه', 'تخليل اللحية'], ans: 2, exp: 'غسل الوجه من فرائض الوضوء بنص الآية الكريمة.' },
        { unit: 'الفقه', q: 'حكم صلاة الوتر عند الإمام الشافعي ومالك:', opts: ['فرض عين', 'سنة مؤكدة', 'مباحة', 'فرض كفاية'], ans: 1, exp: 'الوتر سنة مؤكدة عند الجمهور، وواجب عند أبي حنيفة.' },
        { unit: 'الفقه', q: 'مقدار زكاة الفطر عن الفرد الواحد في الغالب:', opts: ['مد واحد', 'صاع', 'عشرة أصوع', 'ربع العشر'], ans: 1, exp: 'فرض رسول الله ﷺ زكاة الفطر صاعًا من تمر أو شعير أو غالب قوت البلد.' },
        { unit: 'التوحيد', q: 'الصفة التي يُستحال اتصاف الله تعالى بضدها وتنقسم للسلبيات والمعاني هي الصفات:', opts: ['الجائزة', 'الواجبة', 'المستحيلة', 'العارضة'], ans: 1, exp: 'الصفات الواجبة لله تعالى هي التي لا يقبل العقل انتفاءها.' },
        { unit: 'التوحيد', q: 'السمعيات في علم التوحيد تثبت بطريق:', opts: ['التجربة المعملية فقط', 'النقل الصحيح (الكتاب والسنة)', 'القياس العقلي المحض', 'العرف الاجتماعي'], ans: 1, exp: 'السمعيات كالبعث والحساب والجنة والنار لا تُدرك إلا بالخبر الصادق.' },
        { unit: 'الحديث', q: 'الحديث الذي رواه عدد كبير تحيل العادة تواطؤهم على الكذب في كل طبقة يُسمى:', opts: ['غريبًا', 'عزيزًا', 'متواترًا', 'موقوفًا'], ans: 2, exp: 'الحديث المتواتر يفيد العلم اليقيني الضروري.' },
        { unit: 'الحديث', q: 'انقطاع السند بسقوط الصحابي ورفع التابعي الحديث إلى النبي ﷺ يُسمى حديثًا:', opts: ['مرسلًا', 'معلقًا', 'معضلًا', 'متصلًا'], ans: 0, exp: 'المرسل ما رفعه التابعي إلى النبي ﷺ دون ذكر الصحابي.' },
        { unit: 'التفسير', q: 'أفضل طرق تفسير القرآن الكريم هو:', opts: ['تفسير القرآن بالقرآن', 'الرأي المجرد', 'القصص الإسرائيلية', 'التأويل البعيد'], ans: 0, exp: 'تفسير القرآن بالقرآن ثم بالسنة النبوية هو أصح مناهج التفسير.' },
        { unit: 'التفسير', q: 'المكي من القرآن غالبًا ما نزلت آياته:', opts: ['قبل الهجرة', 'بعد الهجرة في المدينة', 'في غزوة تبوك فقط', 'في حجة الوداع فقط'], ans: 0, exp: 'المشهور عند العلماء أن المكي ما نزل قبل الهجرة والمدني ما نزل بعدها.' },
        { unit: 'الفقه', q: 'إذا أدرك المأموم الإمام في الركوع مطمئنًا قبل الرفع فقد أدرك:', opts: ['التشهد فقط', 'الركعة كاملة', 'السجود فقط', 'لا يدرك شيئًا'], ans: 1, exp: 'من أدرك الركوع مع الإمام فقد أدرك الركعة عند جمهور الفقهاء.' }
      ]
    }
  ];

  var timerId = null;
  var activeExam = null;
  var editingExamId = null;
  var currentQ = 0;
  var answers = [];
  var flagged = {};
  var remainingSec = 0;
  var startedAt = 0;
  var viewMode = 'list'; // list | exam | result | editor
  var stageFilter = 'الكل';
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

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (_) { return []; }
  }

  function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25))); } catch (_) {}
  }

  function loadOwnerExamsMap() {
    try {
      var parsed = JSON.parse(localStorage.getItem(CUSTOM_EXAMS_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) { return {}; }
  }

  function saveOwnerExamsMap(map) {
    try { localStorage.setItem(CUSTOM_EXAMS_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function loadDeletedBuiltinMap() {
    try {
      var parsed = JSON.parse(localStorage.getItem(DELETED_BUILTIN_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) { return {}; }
  }

  function saveDeletedBuiltinMap(map) {
    try { localStorage.setItem(DELETED_BUILTIN_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function getMergedExams() {
    var ownerMap = loadOwnerExamsMap();
    var deletedMap = loadDeletedBuiltinMap();
    var out = [];
    var seen = {};

    DEFAULT_EXAMS.forEach(function (ex) {
      if (deletedMap[ex.id]) return;
      if (ownerMap[ex.id] && !ownerMap[ex.id].__deleted) {
        out.push(ownerMap[ex.id]);
      } else {
        out.push(JSON.parse(JSON.stringify(ex)));
      }
      seen[ex.id] = true;
    });

    Object.keys(ownerMap).forEach(function (id) {
      if (seen[id]) return;
      var item = ownerMap[id];
      if (item && !item.__deleted) out.push(item);
    });

    return out;
  }

  async function syncExamsFromCloud(forceRender) {
    if (typeof db === 'undefined' || !db || !navigator.onLine) return;
    var map = loadOwnerExamsMap();
    var delMap = loadDeletedBuiltinMap();
    var changed = false;
    try {
      var snap = await db.collection(CLOUD_COLLECTION).get();
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        if (d.__deleted) { delMap[doc.id] = true; delete map[doc.id]; }
        else { map[doc.id] = Object.assign({ id: doc.id }, d); delete delMap[doc.id]; }
        changed = true;
      });
    } catch (_) {
      try {
        var fbSnap = await db.collection('lessons').where('grade', '==', '__system__').get();
        fbSnap.forEach(function (doc) {
          if (String(doc.id).indexOf('__study_exam_') !== 0) return;
          var data = doc.data() || {};
          if (data.type !== '__study_exam' || !data.payload) return;
          try {
            var parsed = JSON.parse(data.payload);
            var eid = doc.id.replace(/^__study_exam_/, '');
            if (parsed.__deleted) { delMap[eid] = true; delete map[eid]; }
            else { map[eid] = Object.assign({ id: eid }, parsed); delete delMap[eid]; }
            changed = true;
          } catch (_) {}
        });
      } catch (err2) {
        console.warn('Exam simulator cloud sync skipped:', err2);
      }
    }
    if (changed) {
      saveOwnerExamsMap(map);
      saveDeletedBuiltinMap(delMap);
      if (forceRender && viewMode === 'list') render();
    }
    cloudSynced = true;
  }

  async function persistExamCloud(examObj) {
    var map = loadOwnerExamsMap();
    var delMap = loadDeletedBuiltinMap();
    delete delMap[examObj.id];
    map[examObj.id] = examObj;
    saveOwnerExamsMap(map);
    saveDeletedBuiltinMap(delMap);

    if (typeof db === 'undefined' || !db || !navigator.onLine) return false;
    var payload = Object.assign({}, examObj, { updatedAt: new Date().toISOString() });
    try {
      await db.collection(CLOUD_COLLECTION).doc(examObj.id).set(payload);
      return true;
    } catch (_) {
      try {
        await db.collection('lessons').doc('__study_exam_' + examObj.id).set({
          grade: '__system__',
          type: '__study_exam',
          title: examObj.title,
          payload: JSON.stringify(payload),
          created_at: new Date().toISOString()
        });
        return true;
      } catch (err2) {
        console.warn('Exam cloud write fallback failed:', err2);
        return false;
      }
    }
  }

  async function deleteExamCloud(examId) {
    var map = loadOwnerExamsMap();
    var delMap = loadDeletedBuiltinMap();
    var isBuiltin = DEFAULT_EXAMS.some(function (x) { return x.id === examId; });
    delete map[examId];
    if (isBuiltin) delMap[examId] = true;
    saveOwnerExamsMap(map);
    saveDeletedBuiltinMap(delMap);

    if (typeof db === 'undefined' || !db || !navigator.onLine) return;
    try {
      if (isBuiltin) await db.collection(CLOUD_COLLECTION).doc(examId).set({ id: examId, __deleted: true });
      else await db.collection(CLOUD_COLLECTION).doc(examId).delete();
    } catch (_) {
      try {
        var docRef = db.collection('lessons').doc('__study_exam_' + examId);
        if (isBuiltin) {
          await docRef.set({ grade: '__system__', type: '__study_exam', payload: JSON.stringify({ id: examId, __deleted: true }), created_at: new Date().toISOString() });
        } else {
          await docRef.delete();
        }
      } catch (err2) {
        console.warn('Exam cloud delete failed:', err2);
      }
    }
  }

  function ensureScreen() {
    if (document.getElementById('examSimulatorScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'examSimulatorScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#1a237e,#3949ab)">' +
        '<button class="icon-btn" type="button" id="esBackBtn">→</button>' +
        '<div class="logo"><span>📝 محاكاة الامتحان الرسمي</span></div>' +
        '<div style="width:42px"></div>' +
      '</div>' +
      '<div class="content" id="examSimulatorContent"></div>';
    document.body.appendChild(screen);
    document.getElementById('esBackBtn').onclick = function () {
      stopTimer();
      if (viewMode === 'editor' || viewMode === 'exam' || viewMode === 'result') {
        activeExam = null;
        editingExamId = null;
        viewMode = 'list';
        render();
        return;
      }
      if (typeof window.goBack === 'function') window.goBack();
    };
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  window.openExamSimulator = function () {
    ensureScreen();
    stopTimer();
    viewMode = 'list';
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'examSimulatorScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('examSimulatorScreen');
    render();
    if (!cloudSynced) syncExamsFromCloud(true);
  };

  function formatMMSS(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function startExam(examId) {
    var exams = getMergedExams();
    var found = exams.find(function (e) { return e.id === examId; });
    if (!found || !Array.isArray(found.questions) || !found.questions.length) {
      toast('⚠️ هذا الامتحان لا يحتوي على أسئلة بعد');
      return;
    }
    activeExam = found;
    currentQ = 0;
    answers = new Array(found.questions.length).fill(null);
    flagged = {};
    remainingSec = Math.max(1, Number(found.minutes || 10)) * 60;
    startedAt = Date.now();
    viewMode = 'exam';
    stopTimer();
    timerId = setInterval(function () {
      remainingSec -= 1;
      var el = document.getElementById('esTimerText');
      if (el) {
        el.textContent = '⏱️ ' + formatMMSS(Math.max(0, remainingSec));
        el.classList.toggle('urgent', remainingSec <= 60);
      }
      if (remainingSec <= 0) submitExam(true);
    }, 1000);
    render();
  }

  function submitExam(autoTimeout) {
    stopTimer();
    if (!activeExam) return;
    var qs = activeExam.questions;
    var correctCount = 0;
    var unitStats = {};

    qs.forEach(function (q, i) {
      var u = q.unit || 'عام';
      unitStats[u] = unitStats[u] || { total: 0, correct: 0 };
      unitStats[u].total += 1;
      var isOk = answers[i] === Number(q.ans);
      if (isOk) {
        correctCount += 1;
        unitStats[u].correct += 1;
      } else if (typeof window.recordTa3lemyMistake === 'function') {
        window.recordTa3lemyMistake({
          subject: activeExam.title + ' — ' + u,
          q: q.q,
          options: q.opts,
          correctIndex: Number(q.ans),
          correctAnswer: q.opts[Number(q.ans)],
          wrongAnswer: answers[i] !== null ? q.opts[answers[i]] : 'لم يتم التظليل',
          explanation: q.exp
        });
      }
    });

    var elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    var pct = Math.round((correctCount / qs.length) * 100);
    var hist = loadHistory();
    hist.unshift({
      title: activeExam.title,
      score: correctCount,
      total: qs.length,
      pct: pct,
      date: new Date().toLocaleDateString('ar-EG')
    });
    saveHistory(hist);

    if (typeof window.recordCurriculumEvaluation === 'function') {
      window.recordCurriculumEvaluation({
        subject: activeExam.title,
        grade: activeExam.stage || 'عام',
        skill: 'محاكاة الامتحان الرسمي',
        type: 'امتحان محاكاة بابل شيت',
        score: correctCount,
        max: qs.length,
        note: 'الزمن: ' + formatMMSS(elapsedSec)
      });
    }

    viewMode = 'result';
    renderResult({
      correctCount: correctCount,
      total: qs.length,
      pct: pct,
      elapsedSec: elapsedSec,
      unitStats: unitStats,
      autoTimeout: !!autoTimeout
    });
  }

  function render() {
    var box = document.getElementById('examSimulatorContent');
    if (!box) return;

    if (viewMode === 'editor') {
      renderEditor(box);
      return;
    }

    if (viewMode === 'list') {
      var exams = getMergedExams();
      var stages = ['الكل', 'الابتدائية', 'الإعدادية', 'الثانوية والبكالوريا', 'الأزهر الشريف'];
      var filtered = exams.filter(function (ex) {
        if (stageFilter === 'الكل') return true;
        return (ex.stage || 'عام') === stageFilter;
      });
      var hist = loadHistory();
      var owner = isOwner();

      box.innerHTML =
        '<div class="ss-hero" style="background:linear-gradient(135deg,#1a237e,#283593)">' +
          '<h2>📝 محاكاة الامتحان الرسمي (بابل شيت)</h2>' +
          '<p>تدرب على جو الامتحان الحقيقي: عدّاد وقت تنازلي، ورقة تظليل (أ / ب / ج / د)، وتحليل دقيق لوحدات القوة والضعف.</p>' +
        '</div>' +
        (owner
          ? '<div class="ss-owner-bar">' +
              '<span class="ss-owner-bar-title">🛡️ تحكم المالك في محاكاة الامتحان</span>' +
              '<div class="ss-owner-actions">' +
                '<button type="button" class="ss-btn-mini" id="esOwnerNewExam" style="background:#1a237e;color:#fff">➕ إضافة امتحان جديد</button>' +
              '</div>' +
            '</div>'
          : '') +
        '<div class="ss-chips">' +
          stages.map(function (st) {
            return '<button type="button" class="ss-chip ' + (stageFilter === st ? 'active' : '') + '" data-es-stage="' + esc(st) + '">' + esc(st) + '</button>';
          }).join('') +
        '</div>' +
        (filtered.length
          ? filtered.map(function (ex) {
              var qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
              return '<div class="ss-card" style="border-right:5px solid ' + esc(ex.color || '#1565c0') + '">' +
                '<div style="display:flex;align-items:center;gap:12px">' +
                  '<div style="width:48px;height:48px;border-radius:14px;background:#f2f4f8;display:grid;place-items:center;font-size:26px;flex:0 0 48px">' + esc(ex.icon || '📝') + '</div>' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="ss-meta-line">' + esc(ex.stage || 'جميع المراحل') + '</div>' +
                    '<div style="font-weight:800;font-size:15px">' + esc(ex.title) + '</div>' +
                    '<div style="font-size:12px;color:#5f6c7b;margin-top:3px">' + esc(ex.subtitle) + '</div>' +
                    '<div style="font-size:11.5px;color:#1a237e;font-weight:700;margin-top:4px">⏱️ ' + esc(ex.minutes) + ' دقائق • ' + qCount + ' سؤال بابل شيت</div>' +
                  '</div>' +
                  '<button type="button" class="ss-btn ss-btn-blue" data-es-start="' + esc(ex.id) + '">ابدأ</button>' +
                '</div>' +
                (owner
                  ? '<div style="display:flex;gap:8px;margin-top:10px;padding-top:10px;border-top:1px dashed #e1e6ea;flex-wrap:wrap">' +
                      '<button type="button" class="ss-btn-mini" data-es-edit="' + esc(ex.id) + '" style="background:#e8eaf6;color:#1a237e">✏️ تعديل الامتحان والأسئلة</button>' +
                      '<button type="button" class="ss-btn-mini" data-es-del="' + esc(ex.id) + '" style="background:#ffebee;color:#c62828">🗑️ حذف الامتحان</button>' +
                    '</div>'
                  : '') +
              '</div>';
            }).join('')
          : '<div class="ss-card" style="text-align:center;padding:24px"><p style="margin:0;color:#68756d">لا توجد امتحانات مسجلة في هذه المرحلة حاليًا.</p></div>') +
        (hist.length ? '<div class="ss-card"><h4 style="margin:0 0 8px">📜 سجل امتحاناتك الأخيرة</h4>' +
          hist.slice(0, 6).map(function (h) {
            return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eef1f5;font-size:13px"><span>' + esc(h.title) + '</span><b>' + h.score + '/' + h.total + ' (' + h.pct + '%)</b></div>';
          }).join('') + '</div>' : '');

      document.querySelectorAll('[data-es-stage]').forEach(function (b) {
        b.onclick = function () { stageFilter = b.getAttribute('data-es-stage'); render(); };
      });
      document.querySelectorAll('[data-es-start]').forEach(function (b) {
        b.onclick = function () { startExam(b.getAttribute('data-es-start')); };
      });
      var newBtn = document.getElementById('esOwnerNewExam');
      if (newBtn) newBtn.onclick = function () { openExamEditor(null); };
      document.querySelectorAll('[data-es-edit]').forEach(function (b) {
        b.onclick = function () { openExamEditor(b.getAttribute('data-es-edit')); };
      });
      document.querySelectorAll('[data-es-del]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-es-del');
          if (!confirm('حذف هذا الامتحان؟')) return;
          deleteExamCloud(id);
          toast('🗑️ تم حذف الامتحان');
          render();
        };
      });
      return;
    }

    if (viewMode === 'exam' && activeExam) {
      var qs = activeExam.questions;
      var q = qs[currentQ];
      var answeredCount = answers.filter(function (a) { return a !== null; }).length;

      box.innerHTML =
        '<div class="omr-top-bar">' +
          '<div><div style="font-weight:800;font-size:13.5px">' + esc(activeExam.title) + '</div><div style="font-size:11.5px;color:#666">تم تظليل ' + answeredCount + ' من ' + qs.length + '</div></div>' +
          '<div class="omr-timer ' + (remainingSec <= 60 ? 'urgent' : '') + '" id="esTimerText">⏱️ ' + formatMMSS(Math.max(0, remainingSec)) + '</div>' +
          '<button type="button" class="ss-btn ss-btn-primary" id="esSubmitBtn" style="min-height:36px;padding:7px 14px;font-size:12.5px">تسليم الورقة ✓</button>' +
        '</div>' +
        '<div class="ss-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap">' +
            '<span class="ss-meta-line" style="margin:0">سؤال ' + (currentQ + 1) + ' / ' + qs.length + ' · ' + esc(q.unit) + '</span>' +
            '<button type="button" class="ss-btn ss-btn-soft" id="esFlagBtn" style="min-height:36px;padding:5px 10px;font-size:12px">' + (flagged[currentQ] ? '🚩 مُعلَّم للمراجعة' : '🏳️ علِّم للمراجعة') + '</button>' +
          '</div>' +
          '<h3 style="font-size:17px;line-height:1.8;margin:6px 0 14px">' + esc(q.q) + '</h3>' +
          q.opts.map(function (opt, idx) {
            var isSel = answers[currentQ] === idx;
            return '<button type="button" class="omr-opt-btn ' + (isSel ? 'selected' : '') + '" data-es-opt="' + idx + '">' +
              '<span class="omr-letter">' + LETTERS[idx] + '</span>' +
              '<span>' + esc(opt) + '</span>' +
            '</button>';
          }).join('') +
          '<div style="display:flex;gap:8px;margin-top:12px">' +
            '<button type="button" class="ss-btn ss-btn-soft" id="esPrevQ" style="flex:1"' + (currentQ === 0 ? ' disabled' : '') + '>→ السابق</button>' +
            '<button type="button" class="ss-btn ss-btn-blue" id="esNextQ" style="flex:1">' + (currentQ === qs.length - 1 ? 'مراجعة البابل شيت' : 'التالي ←') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="omr-sheet">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<strong style="font-size:14px">📄 ورقة البابل شيت (اضغط لتظليل أو الانتقال)</strong>' +
            '<span style="font-size:11.5px;color:#666">🚩 = للمراجعة</span>' +
          '</div>' +
          qs.map(function (_, qi) {
            return '<div class="omr-row ' + (qi === currentQ ? 'is-current' : '') + '">' +
              '<div class="omr-qnum" data-omr-jump="' + qi + '">س' + (qi + 1) + (flagged[qi] ? ' 🚩' : '') + '</div>' +
              '<div class="omr-bubbles">' +
                LETTERS.map(function (ltr, oi) {
                  var sel = answers[qi] === oi;
                  return '<button type="button" class="omr-bubble ' + (sel ? 'selected' : '') + '" data-omr-q="' + qi + '" data-omr-o="' + oi + '">' + ltr + '</button>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';

      document.querySelectorAll('[data-es-opt]').forEach(function (b) {
        b.onclick = function () { answers[currentQ] = Number(b.getAttribute('data-es-opt')); render(); };
      });
      document.querySelectorAll('[data-omr-q]').forEach(function (b) {
        b.onclick = function () {
          answers[Number(b.getAttribute('data-omr-q'))] = Number(b.getAttribute('data-omr-o'));
          currentQ = Number(b.getAttribute('data-omr-q'));
          render();
        };
      });
      document.querySelectorAll('[data-omr-jump]').forEach(function (el) {
        el.onclick = function () { currentQ = Number(el.getAttribute('data-omr-jump')); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      });
      document.getElementById('esFlagBtn').onclick = function () { flagged[currentQ] = !flagged[currentQ]; render(); };
      document.getElementById('esPrevQ').onclick = function () { if (currentQ > 0) { currentQ -= 1; render(); } };
      document.getElementById('esNextQ').onclick = function () {
        if (currentQ < qs.length - 1) { currentQ += 1; render(); }
        else document.querySelector('.omr-sheet').scrollIntoView({ behavior: 'smooth' });
      };
      document.getElementById('esSubmitBtn').onclick = function () {
        var unanswered = answers.filter(function (a) { return a === null; }).length;
        if (unanswered > 0) {
          var warn = document.getElementById('esConfirmWarn');
          if (!warn) {
            var bar = document.querySelector('.omr-top-bar');
            var div = document.createElement('div');
            div.id = 'esConfirmWarn';
            div.style.cssText = 'width:100%;background:#fff3e0;color:#8d4b00;padding:8px 10px;border-radius:10px;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:8px';
            div.innerHTML = '<span>⚠️ لديك ' + unanswered + ' سؤالًا لم يُظلَّل بعد. هل تريد التسليم؟</span><button type="button" class="ss-btn ss-btn-primary" id="esForceSubmit" style="min-height:36px;padding:4px 12px;font-size:12px">نعم، سلّم الآن</button>';
            bar.appendChild(div);
            document.getElementById('esForceSubmit').onclick = function () { submitExam(false); };
          }
          return;
        }
        submitExam(false);
      };
    }
  }

  function openExamEditor(examId) {
    if (!isOwner()) return;
    if (examId) {
      var found = getMergedExams().find(function (e) { return e.id === examId; });
      if (!found) return;
      activeExam = JSON.parse(JSON.stringify(found));
      editingExamId = found.id;
    } else {
      editingExamId = 'owner_exam_' + Date.now();
      activeExam = {
        id: editingExamId,
        stage: 'الإعدادية',
        title: '',
        subtitle: '',
        icon: '📝',
        color: '#1565c0',
        minutes: 10,
        questions: []
      };
    }
    viewMode = 'editor';
    render();
  }

  function renderEditor(box) {
    if (!activeExam) { viewMode = 'list'; render(); return; }
    var stageOpts = ['الابتدائية', 'الإعدادية', 'الثانوية والبكالوريا', 'الأزهر الشريف'];
    var iconOpts = ['📝', '📘', '📐', '🔬', '🇬🇧', '🕌', '🎓', '🎒'];

    box.innerHTML =
      '<div class="ss-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px">' +
          '<h3 style="margin:0;color:#1a237e">🛡️ محرر الامتحان والأسئلة</h3>' +
          '<button type="button" class="ss-btn-mini" id="esEdBack" style="background:#f1f5f2;color:#222">← رجوع للقائمة</button>' +
        '</div>' +
        '<label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">المرحلة التعليمية</label>' +
        '<select class="ss-select" id="esEdStage">' +
          stageOpts.map(function (st) { return '<option' + (activeExam.stage === st ? ' selected' : '') + '>' + esc(st) + '</option>'; }).join('') +
        '</select>' +
        '<label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">عنوان الامتحان</label>' +
        '<input class="ss-input" id="esEdTitle" value="' + esc(activeExam.title) + '" placeholder="مثال: امتحان الشهر الأول في النحو - الصف الثاني الإعدادي">' +
        '<label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">الوصف المختصر / المواد</label>' +
        '<input class="ss-input" id="esEdSub" value="' + esc(activeExam.subtitle) + '" placeholder="مثال: نحو • قراءة • نصوص">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div><label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">مدة الامتحان (دقيقة)</label><input class="ss-input" type="number" min="1" max="180" id="esEdMin" value="' + esc(activeExam.minutes || 10) + '"></div>' +
          '<div><label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">الأيقونة</label><select class="ss-select" id="esEdIcon">' + iconOpts.map(function (ic) { return '<option' + (activeExam.icon === ic ? ' selected' : '') + '>' + ic + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<button type="button" class="ss-btn ss-btn-primary" id="esEdSaveMeta" style="width:100%">💾 حفظ بيانات الامتحان</button>' +
      '</div>' +
      '<div class="ss-card">' +
        '<h4 style="margin:0 0 10px">➕ إضافة أو تعديل سؤال بابل شيت</h4>' +
        '<input type="hidden" id="esQEditIdx" value="-1">' +
        '<input class="ss-input" id="esQUnit" placeholder="الوحدة / الفرع (مثال: النحو، الجبر، الوحدة الأولى)">' +
        '<textarea class="ss-textarea" id="esQText" rows="2" placeholder="نص السؤال..."></textarea>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<input class="ss-input" id="esQOpt0" placeholder="الاختيار (أ)">' +
          '<input class="ss-input" id="esQOpt1" placeholder="الاختيار (ب)">' +
          '<input class="ss-input" id="esQOpt2" placeholder="الاختيار (ج)">' +
          '<input class="ss-input" id="esQOpt3" placeholder="الاختيار (د)">' +
        '</div>' +
        '<label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">الإجابة الصحيحة</label>' +
        '<select class="ss-select" id="esQAns"><option value="0">أ</option><option value="1">ب</option><option value="2">ج</option><option value="3">د</option></select>' +
        '<input class="ss-input" id="esQExp" placeholder="تفسير الإجابة (يظهر للطالب بعد التسليم)">' +
        '<div style="display:flex;gap:8px">' +
          '<button type="button" class="ss-btn ss-btn-blue" id="esQSaveBtn" style="flex:1">➕ حفظ السؤال في الامتحان</button>' +
          '<button type="button" class="ss-btn ss-btn-soft" id="esQClearBtn">تفريغ</button>' +
        '</div>' +
      '</div>' +
      '<div class="ss-card">' +
        '<h4 style="margin:0 0 10px">📋 أسئلة الامتحان الحالية (' + activeExam.questions.length + ')</h4>' +
        (activeExam.questions.length
          ? activeExam.questions.map(function (q, idx) {
              return '<div class="ss-q-edit-item">' +
                '<div style="font-weight:800;font-size:13.5px;margin-bottom:4px">' + (idx + 1) + '. [' + esc(q.unit || 'عام') + '] ' + esc(q.q) + '</div>' +
                '<div style="font-size:12px;color:#2e7d32;margin-bottom:6px">الصحيح: <b>' + LETTERS[Number(q.ans)] + ') ' + esc(q.opts[Number(q.ans)] || '') + '</b></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                  '<button type="button" class="ss-btn-mini" data-esq-edit="' + idx + '" style="background:#e3f2fd;color:#1565c0">✏️ تعديل</button>' +
                  '<button type="button" class="ss-btn-mini" data-esq-del="' + idx + '" style="background:#ffebee;color:#c62828">🗑️ حذف</button>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<p style="color:#68756d;font-size:13px;margin:0">لا توجد أسئلة بعد. أضف السؤال الأول أعلاه.</p>') +
      '</div>';

    document.getElementById('esEdBack').onclick = function () { viewMode = 'list'; activeExam = null; render(); };

    function collectMeta() {
      activeExam.stage = document.getElementById('esEdStage').value;
      activeExam.title = document.getElementById('esEdTitle').value.trim();
      activeExam.subtitle = document.getElementById('esEdSub').value.trim() || 'امتحان تفاعلي';
      activeExam.minutes = Math.max(1, Number(document.getElementById('esEdMin').value || 10));
      activeExam.icon = document.getElementById('esEdIcon').value || '📝';
    }

    document.getElementById('esEdSaveMeta').onclick = async function () {
      collectMeta();
      if (!activeExam.title) { toast('⚠️ أدخل عنوان الامتحان'); return; }
      await persistExamCloud(activeExam);
      toast('✅ تم حفظ الامتحان ومزامنته للطلاب');
    };

    document.getElementById('esQClearBtn').onclick = function () {
      document.getElementById('esQEditIdx').value = '-1';
      ['esQUnit', 'esQText', 'esQOpt0', 'esQOpt1', 'esQOpt2', 'esQOpt3', 'esQExp'].forEach(function (id) {
        document.getElementById(id).value = '';
      });
      document.getElementById('esQAns').value = '0';
      document.getElementById('esQSaveBtn').textContent = '➕ حفظ السؤال في الامتحان';
    };

    document.getElementById('esQSaveBtn').onclick = async function () {
      collectMeta();
      if (!activeExam.title) { toast('⚠️ اكتب عنوان الامتحان أولًا'); return; }
      var qText = document.getElementById('esQText').value.trim();
      var opts = [
        document.getElementById('esQOpt0').value.trim(),
        document.getElementById('esQOpt1').value.trim(),
        document.getElementById('esQOpt2').value.trim(),
        document.getElementById('esQOpt3').value.trim()
      ];
      if (!qText || opts.some(function (o) { return !o; })) {
        toast('⚠️ أدخل نص السؤال والاختيارات الأربعة');
        return;
      }
      var item = {
        unit: document.getElementById('esQUnit').value.trim() || 'عام',
        q: qText,
        opts: opts,
        ans: Number(document.getElementById('esQAns').value || 0),
        exp: document.getElementById('esQExp').value.trim() || 'راجع درس هذه الوحدة للتأكد من القاعدة.'
      };
      var idx = Number(document.getElementById('esQEditIdx').value);
      if (idx >= 0 && idx < activeExam.questions.length) {
        activeExam.questions[idx] = item;
      } else {
        activeExam.questions.push(item);
      }
      await persistExamCloud(activeExam);
      toast('✅ تم حفظ السؤال وتحديث الامتحان');
      render();
    };

    document.querySelectorAll('[data-esq-edit]').forEach(function (b) {
      b.onclick = function () {
        var idx = Number(b.getAttribute('data-esq-edit'));
        var q = activeExam.questions[idx];
        if (!q) return;
        document.getElementById('esQEditIdx').value = String(idx);
        document.getElementById('esQUnit').value = q.unit || '';
        document.getElementById('esQText').value = q.q || '';
        document.getElementById('esQOpt0').value = (q.opts && q.opts[0]) || '';
        document.getElementById('esQOpt1').value = (q.opts && q.opts[1]) || '';
        document.getElementById('esQOpt2').value = (q.opts && q.opts[2]) || '';
        document.getElementById('esQOpt3').value = (q.opts && q.opts[3]) || '';
        document.getElementById('esQAns').value = String(q.ans || 0);
        document.getElementById('esQExp').value = q.exp || '';
        document.getElementById('esQSaveBtn').textContent = '💾 تحديث هذا السؤال';
        document.getElementById('esQText').scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });

    document.querySelectorAll('[data-esq-del]').forEach(function (b) {
      b.onclick = async function () {
        var idx = Number(b.getAttribute('data-esq-del'));
        if (!confirm('حذف هذا السؤال؟')) return;
        activeExam.questions.splice(idx, 1);
        await persistExamCloud(activeExam);
        toast('🗑️ تم حذف السؤال');
        render();
      };
    });
  }

  function renderResult(res) {
    var box = document.getElementById('examSimulatorContent');
    if (!box || !activeExam) return;
    var badge = res.pct >= 85 ? '🏆 ممتاز' : res.pct >= 70 ? '🌟 جيد جدًا' : res.pct >= 50 ? '👍 جيد' : '📚 يحتاج مراجعة';
    var wrongTotal = res.total - res.correctCount;

    var unitHtml = Object.keys(res.unitStats).map(function (u) {
      var st = res.unitStats[u];
      var upct = Math.round((st.correct / st.total) * 100);
      var col = upct >= 75 ? '#2e7d32' : upct >= 50 ? '#ef6c00' : '#c62828';
      return '<div style="margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:4px"><span>' + esc(u) + ' (' + st.correct + '/' + st.total + ')</span><span style="color:' + col + '">' + upct + '% — ' + (upct >= 75 ? 'نقطة قوة' : 'تحتاج تركيزًا') + '</span></div>' +
        '<div style="height:8px;background:#e8ece9;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + upct + '%;background:' + col + '"></div></div>' +
      '</div>';
    }).join('');

    box.innerHTML =
      '<div class="ss-card" style="text-align:center">' +
        (res.autoTimeout ? '<div style="background:#ffebee;color:#b71c1c;padding:8px;border-radius:10px;font-size:12.5px;font-weight:700;margin-bottom:10px">⏱️ انتهى وقت الامتحان الرسمي وتم سحب الورقة تلقائيًا</div>' : '') +
        '<div style="font-size:28px;font-weight:900;color:#1a237e">' + badge + '</div>' +
        '<div style="font-size:44px;font-weight:900;color:#2e7d32;margin:6px 0">' + res.correctCount + ' / ' + res.total + '</div>' +
        '<div style="font-size:14px;color:#556">النسبة المئوية: <b>' + res.pct + '%</b> • الزمن المستغرق: <b>' + formatMMSS(res.elapsedSec) + '</b></div>' +
        (wrongTotal > 0 ? '<div style="margin-top:10px;background:#fce4ec;color:#ad1457;padding:8px 12px;border-radius:10px;font-size:12.5px;font-weight:700">🎯 تم حفظ ' + wrongTotal + ' أسئلة أخطأت فيها تلقائيًا داخل «بنك أخطائي» للمراجعة!</div>' : '') +
      '</div>' +
      '<div class="ss-card"><h4 style="margin:0 0 12px">📊 تحليل نقاط القوة والضعف حسب الوحدة</h4>' + unitHtml + '</div>' +
      '<div class="ss-card"><h4 style="margin:0 0 10px">🔍 نموذج الإجابة والمراجعة الكاملة</h4>' +
        activeExam.questions.map(function (q, i) {
          var ok = answers[i] === Number(q.ans);
          return '<div style="padding:10px;border-radius:12px;margin-bottom:8px;background:' + (ok ? '#e8f5e9' : '#ffebee') + '">' +
            '<div style="font-weight:800;font-size:13.5px;margin-bottom:4px;color:#1d2820">' + (ok ? '✅' : '❌') + ' ' + (i + 1) + '. ' + esc(q.q) + '</div>' +
            '<div style="font-size:12.5px;color:#263238">إجابتك: <b>' + esc(answers[i] !== null ? LETTERS[answers[i]] + ') ' + q.opts[answers[i]] : 'غير مظللة') + '</b></div>' +
            (!ok ? '<div style="font-size:12.5px;color:#1b5e20">الإجابة الصحيحة: <b>' + LETTERS[Number(q.ans)] + ') ' + esc(q.opts[Number(q.ans)]) + '</b></div>' : '') +
            '<div style="font-size:12px;color:#4a5a4e;margin-top:3px">💡 ' + esc(q.exp) + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="ss-btn ss-btn-blue" id="esRetryBtn" style="flex:1">🔄 إعادة هذا الامتحان</button>' +
        (wrongTotal > 0 && typeof window.openMistakesFlashcards === 'function' ? '<button type="button" class="ss-btn ss-btn-primary" id="esGoMistakesBtn" style="flex:1">🎯 راجع أخطائي الآن</button>' : '') +
        '<button type="button" class="ss-btn ss-btn-soft" id="esListBtn" style="flex:1">📋 قائمة الامتحانات</button>' +
      '</div>';

    document.getElementById('esRetryBtn').onclick = function () { startExam(activeExam.id); };
    var gm = document.getElementById('esGoMistakesBtn');
    if (gm) gm.onclick = function () { window.openMistakesFlashcards('mistakes'); };
    document.getElementById('esListBtn').onclick = function () { viewMode = 'list'; render(); };
  }
})();
