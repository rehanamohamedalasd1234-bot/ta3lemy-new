/* محاكاة الامتحان الرسمي (بابل شيت + مؤقت حقيقي + تحليل الوحدات) — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var LETTERS = ['أ', 'ب', 'ج', 'د'];
  var HISTORY_KEY = 'ta3lemy_official_exams_v1';

  var EXAMS = [
    {
      id: 'arabic_official',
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
      id: 'azhar_official',
      title: 'امتحان المواد الشرعية (الأزهر)',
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
    },
    {
      id: 'mixed_bakkalorya',
      title: 'امتحان شامل متعدد المواد (محاكاة البكالوريا)',
      subtitle: 'عربي • إنجليزي • علوم • رياضيات',
      icon: '🎓',
      color: '#2e7d32',
      minutes: 12,
      questions: [
        { unit: 'اللغة الإنجليزية', q: 'By next year, she ____ her secondary studies.', opts: ['finishes', 'will have finished', 'finished', 'was finishing'], ans: 1, exp: 'مع (By + وقت مستقبلي) نستخدم المستقبل التام (will have + P.P).' },
        { unit: 'اللغة الإنجليزية', q: 'He has lived in Cairo ____ 2018.', opts: ['for', 'since', 'ago', 'during'], ans: 1, exp: 'since تُستخدم مع بداية المدة الزمنية المحددة.' },
        { unit: 'اللغة الإنجليزية', q: 'If I ____ enough time, I would visit the museum.', opts: ['have', 'had', 'will have', 'having'], ans: 1, exp: 'الحالة الشرطية الثانية: If + Past Simple , would + inf.' },
        { unit: 'العلوم المتكاملة', q: 'وحدة قياس المقاومة الكهربائية هي:', opts: ['الأمبير', 'الفولت', 'الأوم', 'الواط'], ans: 2, exp: 'تُقاس المقاومة الكهربائية بوحدة الأوم (Ω).' },
        { unit: 'العلوم المتكاملة', q: 'العضية المسؤولة عن إنتاج الطاقة (ATP) داخل الخلية هي:', opts: ['الرايبوسوم', 'الميتوكوندريا', 'النواة', 'جهاز جولجي'], ans: 1, exp: 'الميتوكوندريا هي مصنع الطاقة في الخلية.' },
        { unit: 'العلوم المتكاملة', q: 'الرقم الهيدروجيني (pH) للمحلول المتعادل يساوي:', opts: ['0', '5', '7', '14'], ans: 2, exp: 'المتعادل = 7، وأقل من 7 حمضي، وأكبر من 7 قلوي.' },
        { unit: 'اللغة العربية', q: '«كاد المطرُ ينزل» — حكم اقتران خبر «كاد» بـ(أنْ):', opts: ['يجب', 'يكثر', 'يقل', 'يمتنع'], ans: 2, exp: 'أفعال المقاربة (كاد وكرب) يقل اقتران خبرها بـ(أنْ).' },
        { unit: 'اللغة العربية', q: 'اسم الفاعل من الفعل «استخرج» هو:', opts: ['مستخرَج', 'مستخرِج', 'خارج', 'مخروج'], ans: 1, exp: 'من غير الثلاثي نأتي بالمضارع ونبدل حرف المضارعة ميمًا مضمومة ونكسر ما قبل الآخر.' },
        { unit: 'الرياضيات', q: 'ميل الخط المستقيم المار بالنقطتين (1، 2) و (3، 8) يساوي:', opts: ['2', '3', '4', '6'], ans: 1, exp: 'الميل = (8 - 2) ÷ (3 - 1) = 6 ÷ 2 = 3.' },
        { unit: 'الرياضيات', q: 'إذا كان احتمال نجاح طالب 0.85 فإن احتمال عدم نجاحه يساوي:', opts: ['0.15', '0.25', '0.85', '1.00'], ans: 0, exp: '1 - 0.85 = 0.15.' }
      ]
    }
  ];

  var timerId = null;
  var activeExam = null;
  var currentQ = 0;
  var answers = [];
  var flagged = {};
  var remainingSec = 0;
  var startedAt = 0;
  var viewMode = 'list'; // list | exam | result

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (_) { return []; }
  }

  function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 20))); } catch (_) {}
  }

  function ensureScreen() {
    if (document.getElementById('examSimulatorScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'examSimulatorScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#1a237e,#3949ab)">' +
        '<button class="icon-btn" id="esBackBtn">→</button>' +
        '<div class="logo"><span>📝 محاكاة الامتحان الرسمي</span></div>' +
        '<div style="width:42px"></div>' +
      '</div>' +
      '<div class="content" id="examSimulatorContent"></div>';
    document.body.appendChild(screen);
    document.getElementById('esBackBtn').onclick = function () {
      stopTimer();
      activeExam = null;
      viewMode = 'list';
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
  };

  function formatMMSS(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function startExam(examId) {
    var found = EXAMS.find(function (e) { return e.id === examId; });
    if (!found) return;
    activeExam = found;
    currentQ = 0;
    answers = new Array(found.questions.length).fill(null);
    flagged = {};
    remainingSec = found.minutes * 60;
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
      if (remainingSec <= 0) {
        submitExam(true);
      }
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
      var isOk = answers[i] === q.ans;
      if (isOk) {
        correctCount += 1;
        unitStats[u].correct += 1;
      } else if (typeof window.recordTa3lemyMistake === 'function') {
        window.recordTa3lemyMistake({
          subject: activeExam.title + ' — ' + u,
          q: q.q,
          options: q.opts,
          correctIndex: q.ans,
          correctAnswer: q.opts[q.ans],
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
    if (viewMode === 'list') {
      var hist = loadHistory();
      box.innerHTML =
        '<div class="ss-hero" style="background:linear-gradient(135deg,#1a237e,#283593)">' +
          '<h2>📝 محاكاة الامتحان الرسمي (بابل شيت)</h2>' +
          '<p>تدرب على جو الامتحان الحقيقي: عدّاد وقت تنازلي، ورقة تظليل (أ / ب / ج / د)، بدون تلميحات فورية، وتحليل دقيق لوحدات القوة والضعف.</p>' +
        '</div>' +
        EXAMS.map(function (ex) {
          return '<div class="ss-card" style="border-right:5px solid ' + ex.color + '">' +
            '<div style="display:flex;align-items:center;gap:12px">' +
              '<div style="width:48px;height:48px;border-radius:14px;background:#f2f4f8;display:grid;place-items:center;font-size:26px">' + ex.icon + '</div>' +
              '<div style="flex:1">' +
                '<div style="font-weight:800;font-size:15px">' + esc(ex.title) + '</div>' +
                '<div style="font-size:12px;color:#5f6c7b;margin-top:3px">' + esc(ex.subtitle) + '</div>' +
                '<div style="font-size:11.5px;color:#1a237e;font-weight:700;margin-top:4px">⏱️ ' + ex.minutes + ' دقائق • ' + ex.questions.length + ' سؤال بابل شيت</div>' +
              '</div>' +
              '<button class="ss-btn ss-btn-blue" data-es-start="' + esc(ex.id) + '">ابدأ</button>' +
            '</div>' +
          '</div>';
        }).join('') +
        (hist.length ? '<div class="ss-card"><h4 style="margin:0 0 8px">📜 سجل امتحاناتك الأخيرة</h4>' +
          hist.slice(0, 5).map(function (h) {
            return '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eef1f5;font-size:13px"><span>' + esc(h.title) + '</span><b>' + h.score + '/' + h.total + ' (' + h.pct + '%)</b></div>';
          }).join('') + '</div>' : '');

      document.querySelectorAll('[data-es-start]').forEach(function (b) {
        b.onclick = function () { startExam(b.getAttribute('data-es-start')); };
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
          '<button class="ss-btn ss-btn-primary" id="esSubmitBtn" style="min-height:36px;padding:7px 14px;font-size:12.5px">تسليم الورقة ✓</button>' +
        '</div>' +
        '<div class="ss-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<span style="background:#e8eaf6;color:#1a237e;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">سؤال ' + (currentQ + 1) + ' / ' + qs.length + ' • ' + esc(q.unit) + '</span>' +
            '<button class="ss-btn ss-btn-soft" id="esFlagBtn" style="min-height:34px;padding:5px 10px;font-size:12px">' + (flagged[currentQ] ? '🚩 مُعلَّم للمراجعة' : '🏳️ علِّم للمراجعة') + '</button>' +
          '</div>' +
          '<h3 style="font-size:17px;line-height:1.8;margin:6px 0 14px">' + esc(q.q) + '</h3>' +
          q.opts.map(function (opt, idx) {
            var isSel = answers[currentQ] === idx;
            return '<button class="omr-opt-btn ' + (isSel ? 'selected' : '') + '" data-es-opt="' + idx + '">' +
              '<span class="omr-letter">' + LETTERS[idx] + '</span>' +
              '<span>' + esc(opt) + '</span>' +
            '</button>';
          }).join('') +
          '<div style="display:flex;gap:8px;margin-top:12px">' +
            '<button class="ss-btn ss-btn-soft" id="esPrevQ" style="flex:1"' + (currentQ === 0 ? ' disabled' : '') + '>→ السابق</button>' +
            '<button class="ss-btn ss-btn-blue" id="esNextQ" style="flex:1">' + (currentQ === qs.length - 1 ? 'مراجعة البابل شيت' : 'التالي ←') + '</button>' +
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
                  return '<button class="omr-bubble ' + (sel ? 'selected' : '') + '" data-omr-q="' + qi + '" data-omr-o="' + oi + '">' + ltr + '</button>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';

      document.querySelectorAll('[data-es-opt]').forEach(function (b) {
        b.onclick = function () {
          answers[currentQ] = Number(b.getAttribute('data-es-opt'));
          render();
        };
      });
      document.querySelectorAll('[data-omr-q]').forEach(function (b) {
        b.onclick = function () {
          var qi = Number(b.getAttribute('data-omr-q'));
          var oi = Number(b.getAttribute('data-omr-o'));
          answers[qi] = oi;
          currentQ = qi;
          render();
        };
      });
      document.querySelectorAll('[data-omr-jump]').forEach(function (el) {
        el.onclick = function () {
          currentQ = Number(el.getAttribute('data-omr-jump'));
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });
      document.getElementById('esFlagBtn').onclick = function () {
        flagged[currentQ] = !flagged[currentQ];
        render();
      };
      document.getElementById('esPrevQ').onclick = function () {
        if (currentQ > 0) { currentQ -= 1; render(); }
      };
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
            div.innerHTML = '<span>⚠️ لديك ' + unanswered + ' سؤالًا لم يُظلَّل بعد. هل تريد التسليم؟</span><button class="ss-btn ss-btn-primary" id="esForceSubmit" style="min-height:32px;padding:4px 12px;font-size:12px">نعم، سلّم الآن</button>';
            bar.appendChild(div);
            document.getElementById('esForceSubmit').onclick = function () { submitExam(false); };
          }
          return;
        }
        submitExam(false);
      };
    }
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
          var ok = answers[i] === q.ans;
          return '<div style="padding:10px;border-radius:12px;margin-bottom:8px;background:' + (ok ? '#e8f5e9' : '#ffebee') + '">' +
            '<div style="font-weight:800;font-size:13.5px;margin-bottom:4px">' + (ok ? '✅' : '❌') + ' ' + (i + 1) + '. ' + esc(q.q) + '</div>' +
            '<div style="font-size:12.5px">إجابتك: <b>' + esc(answers[i] !== null ? LETTERS[answers[i]] + ') ' + q.opts[answers[i]] : 'غير مظللة') + '</b></div>' +
            (!ok ? '<div style="font-size:12.5px;color:#1b5e20">الإجابة الصحيحة: <b>' + LETTERS[q.ans] + ') ' + esc(q.opts[q.ans]) + '</b></div>' : '') +
            '<div style="font-size:12px;color:#4a5a4e;margin-top:3px">💡 ' + esc(q.exp) + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="ss-btn ss-btn-blue" id="esRetryBtn" style="flex:1">🔄 إعادة هذا الامتحان</button>' +
        (wrongTotal > 0 && typeof window.openMistakesFlashcards === 'function' ? '<button class="ss-btn ss-btn-primary" id="esGoMistakesBtn" style="flex:1">🎯 راجع أخطائي الآن</button>' : '') +
        '<button class="ss-btn ss-btn-soft" id="esListBtn" style="flex:1">📋 قائمة الامتحانات</button>' +
      '</div>';

    document.getElementById('esRetryBtn').onclick = function () { startExam(activeExam.id); };
    var gm = document.getElementById('esGoMistakesBtn');
    if (gm) gm.onclick = function () { window.openMistakesFlashcards('mistakes'); };
    document.getElementById('esListBtn').onclick = function () { viewMode = 'list'; render(); };
  }
})();
