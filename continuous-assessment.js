/* التقييم المستمر والتقييمات الشهرية والنهائية وتقارير الأداء */
(function () {
  'use strict';

  var KEY = 'continuous_assessments_v1';

  var STAGE_GRADES = {
    'رياض الأطفال': ['KG1', 'KG2'],
    'المرحلة الابتدائية': ['الأول الابتدائي', 'الثاني الابتدائي', 'الثالث الابتدائي', 'الرابع الابتدائي', 'الخامس الابتدائي', 'السادس الابتدائي'],
    'المرحلة الإعدادية': ['الأول الإعدادي', 'الثاني الإعدادي', 'الثالث الإعدادي'],
    'المرحلة الثانوية': ['الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'],
    'البكالوريا': ['الأول بكالوريا', 'الثاني بكالوريا', 'الثالث بكالوريا'],
    'الأزهر الشريف': [
      'الأول الابتدائي الأزهري', 'الثاني الابتدائي الأزهري', 'الثالث الابتدائي الأزهري',
      'الرابع الابتدائي الأزهري', 'الخامس الابتدائي الأزهري', 'السادس الابتدائي الأزهري',
      'الأول الإعدادي الأزهري', 'الثاني الإعدادي الأزهري', 'الثالث الإعدادي الأزهري',
      'الأول الثانوي الأزهري', 'الثاني الثانوي الأزهري', 'الثالث الثانوي الأزهري'
    ]
  };

  var ALL_GRADES = [].concat(
    STAGE_GRADES['رياض الأطفال'],
    STAGE_GRADES['المرحلة الابتدائية'],
    STAGE_GRADES['المرحلة الإعدادية'],
    STAGE_GRADES['المرحلة الثانوية'],
    STAGE_GRADES['البكالوريا'],
    STAGE_GRADES['الأزهر الشريف']
  );

  var subjects = [
    'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'العلوم المتكاملة',
    'الفيزياء', 'الكيمياء', 'الأحياء', 'الدراسات الاجتماعية', 'التاريخ', 'الجغرافيا',
    'الفلسفة والمنطق', 'علم النفس', 'الاقتصاد', 'المحاسبة', 'الإحصاء',
    'التربية الدينية', 'اكتشف', 'القيم واحترام الآخر', 'تكنولوجيا المعلومات والاتصالات',
    'البرمجة والذكاء الاصطناعي', 'حاسب آلي', 'المهارات المهنية', 'التربية الفنية',
    'القرآن الكريم والتفسير', 'الحديث الشريف', 'الفقه', 'العقيدة والتوحيد',
    'السيرة النبوية', 'النحو والصرف', 'البلاغة والأدب', 'الميراث', 'Maths'
  ];

  var skills = [
    'الفهم والاستيعاب', 'القراءة والكتابة', 'التطبيق وحل المسائل',
    'التقييم الشهري الأول', 'التقييم الشهري الثاني', 'التقييم النهائي للترم',
    'المهارات العملية والتجارب', 'التعاون والمشاركة', 'الحفظ والتسميع'
  ];

  var activityTypes = [
    'تقييم شهر أول (أكتوبر / مارس)',
    'تقييم شهر ثانٍ (نوفمبر / أبريل)',
    'تقييم نهاية الفصل الدراسي',
    'مراجعة نهائية شاملة',
    'تدريب إلكتروني',
    'قراءة أو تسميع',
    'نشاط عملي / بحث',
    'ملاحظة صفية'
  ];

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function records() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }

  function saveAll(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (_) {}
  }

  function currentName() {
    return (window.currentUser && window.currentUser.name) || localStorage.getItem('lastStudentName') || '';
  }

  function css() {
    if (document.getElementById('assessmentStyles')) return;
    var s = document.createElement('style');
    s.id = 'assessmentStyles';
    s.textContent =
      '.assessment-card{background:#fff;border-radius:18px;padding:16px;margin-bottom:14px;box-shadow:0 3px 12px rgba(0,0,0,.06)}' +
      '.assessment-tabs{display:flex;gap:8px;overflow:auto;margin-bottom:14px}' +
      '.assessment-tab{border:0;border-radius:12px;padding:11px 14px;min-height:42px;background:#E8F5E9;color:#2E7D32;font-family:inherit;font-weight:700;white-space:nowrap;cursor:pointer}' +
      '.assessment-tab.active{background:#2E7D32;color:#fff}' +
      '.assessment-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
      '.assessment-grid .full{grid-column:1/-1}' +
      '.assessment-field{display:flex;flex-direction:column;gap:5px}' +
      '.assessment-field label{font-size:12px;color:#607D8B;font-weight:700}' +
      '.assessment-field input,.assessment-field select,.assessment-field textarea{border:1px solid #D6E4EA;border-radius:10px;padding:11px;font-family:inherit;font-size:13px;background:#FAFDFF}' +
      '.assessment-field textarea{min-height:72px;resize:vertical}' +
      '.assessment-primary{border:0;border-radius:12px;padding:12px 16px;min-height:44px;background:#1976D2;color:#fff;font-family:inherit;font-weight:700;cursor:pointer}' +
      '.assessment-secondary{border:0;border-radius:12px;padding:10px 14px;min-height:42px;background:#FFF3E0;color:#E65100;font-family:inherit;font-weight:700;cursor:pointer}' +
      '.assessment-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
      '.assessment-stat{background:#F5FAFF;border-radius:14px;padding:12px;text-align:center}' +
      '.assessment-stat strong{display:block;font-size:22px;color:#1565C0}' +
      '.assessment-stat span{font-size:11px;color:#607D8B}' +
      '.assessment-bar{height:9px;background:#ECEFF1;border-radius:9px;overflow:hidden}' +
      '.assessment-bar i{display:block;height:100%;background:linear-gradient(90deg,#43A047,#8BC34A);border-radius:9px}' +
      '.assessment-record{border-right:4px solid #43A047;background:#FAFFFA;border-radius:12px;padding:11px;margin-top:9px}' +
      '.assessment-record small{color:#78909C}' +
      '.assessment-note{background:#FFF8E1;border-radius:12px;padding:12px;color:#5D4037;line-height:1.8}' +
      '.assessment-print{background:#fff;border-radius:18px;padding:20px}' +
      '.assessment-report-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;border-bottom:2px solid #E8F5E9;padding-bottom:12px;margin-bottom:12px}' +
      '.assessment-empty{text-align:center;color:#78909C;padding:24px}' +
      '.assessment-role-note{font-size:12px;color:#607D8B;line-height:1.7}' +
      'body.dark-mode .assessment-card,body.dark-mode .assessment-print{background:#1E1E1E;color:#E8ECE9}' +
      'body.dark-mode .assessment-field input,body.dark-mode .assessment-field select,body.dark-mode .assessment-field textarea{background:#252525;border-color:#3a3a3a;color:#F0F0F0}' +
      'body.dark-mode .assessment-stat,body.dark-mode .assessment-record{background:#252827;color:#E8ECE9}' +
      '@media(max-width:520px){.assessment-grid{grid-template-columns:1fr}.assessment-grid .full{grid-column:auto}.assessment-stats{grid-template-columns:1fr 1fr 1fr}}' +
      '@media print{body *{visibility:hidden!important}.assessment-print,.assessment-print *{visibility:visible!important}.assessment-print{position:absolute;left:0;top:0;width:100%;box-shadow:none}}';
    document.head.appendChild(s);
  }

  function addHomeEntry() {
    var grid = document.querySelector('#homeScreen .tools-grid');
    if (!grid || grid.querySelector('[data-assessment-entry]')) return;
    var d = document.createElement('div');
    d.className = 'tool-btn';
    d.setAttribute('data-assessment-entry', '1');
    d.onclick = window.openAssessment;
    d.innerHTML = '<div class="tool-icon" style="background:#E3F2FD;color:#1976D2;">📊</div><div class="tool-label">التقييم الشهري والتقارير</div>';
    grid.appendChild(d);
  }

  function ensureScreen() {
    if (document.getElementById('assessmentScreen')) return;
    var d = document.createElement('div');
    d.id = 'assessmentScreen';
    d.className = 'screen';
    d.innerHTML =
      '<div class="top-bar"><button class="icon-btn" type="button" onclick="goBack()">→</button><div class="logo"><span>📊 التقييمات الشهرية والنهائية</span></div><div style="width:42px"></div></div>' +
      '<div class="content" style="padding-bottom:100px">' +
        '<div class="content-header"><div class="content-header-title">متابعة التقييمات والدرجات لجميع الصفوف</div><div class="content-header-sub">تقييمات شهرية • امتحانات نهاية الترم • تقارير الأداء</div></div>' +
        '<div class="assessment-tabs">' +
          '<button type="button" class="assessment-tab active" data-tab="entry">➕ تسجيل تقييم</button>' +
          '<button type="button" class="assessment-tab" data-tab="report">📈 تقرير الأداء</button>' +
          '<button type="button" class="assessment-tab" data-tab="parent">👨‍👩‍👧 تقرير ولي الأمر</button>' +
        '</div>' +
        '<div id="assessmentEntry"></div>' +
        '<div id="assessmentReport" style="display:none"></div>' +
        '<div id="assessmentParent" style="display:none"></div>' +
      '</div>';
    document.body.appendChild(d);
    d.querySelectorAll('.assessment-tab').forEach(function (b) {
      b.onclick = function () { switchTab(b.getAttribute('data-tab')); };
    });
  }

  function switchTab(tab) {
    ['entry', 'report', 'parent'].forEach(function (x) {
      var e = document.getElementById('assessment' + x.charAt(0).toUpperCase() + x.slice(1));
      if (e) e.style.display = x === tab ? 'block' : 'none';
    });
    document.querySelectorAll('.assessment-tab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
    if (tab === 'entry') renderEntry();
    if (tab === 'report') renderReport();
    if (tab === 'parent') renderParent();
  }

  function selectOptions(arr, selected) {
    return arr.map(function (x) {
      return '<option ' + (x === selected ? 'selected' : '') + '>' + esc(x) + '</option>';
    }).join('');
  }

  function groupedGradeOptions(selected) {
    return Object.keys(STAGE_GRADES).map(function (stage) {
      return '<optgroup label="' + esc(stage) + '">' +
        STAGE_GRADES[stage].map(function (g) {
          return '<option value="' + esc(g) + '"' + (g === selected ? ' selected' : '') + '>' + esc(g) + '</option>';
        }).join('') +
      '</optgroup>';
    }).join('');
  }

  function renderEntry() {
    var e = document.getElementById('assessmentEntry');
    if (!e) return;
    var allow = window.currentRole === 'teacher' || window.currentRole === 'owner';
    var defaultGrade = (typeof currentGrade !== 'undefined' && currentGrade) || window.currentGrade || 'الرابع الابتدائي';
    var defaultSubj = (typeof currentSubject !== 'undefined' && currentSubject) || window.currentSubject || subjects[0];
    if (subjects.indexOf(defaultSubj) < 0) defaultSubj = subjects[0];

    e.innerHTML =
      '<div class="assessment-card">' +
        '<div class="assessment-role-note">' +
          (allow
            ? '🛡️ وضع المعلم/المالك: يمكنك تسجيل التقييمات الشهرية وتقييمات نهاية الترم ومتابعة مستوى كل طالب في جميع المراحل.'
            : '📘 يمكنك متابعة درجاتك وتقييماتك الشهرية والنهائية أو تسجيل تقييمك الذاتي بعد المذاكرة.') +
        '</div>' +
        '<div class="assessment-grid" style="margin-top:14px">' +
          '<div class="assessment-field"><label>اسم الطالب</label><input id="assStudent" value="' + esc(currentName()) + '" placeholder="اكتب اسم الطالب"></div>' +
          '<div class="assessment-field"><label>الصف الدراسي (كل المراحل)</label><select id="assGrade">' + groupedGradeOptions(defaultGrade) + '</select></div>' +
          '<div class="assessment-field"><label>المادة</label><select id="assSubject">' + selectOptions(subjects, defaultSubj) + '</select></div>' +
          '<div class="assessment-field"><label>المهارة / المحور</label><select id="assSkill">' + selectOptions(skills, skills[0]) + '</select></div>' +
          '<div class="assessment-field"><label>نوع التقييم</label><select id="assType">' + selectOptions(activityTypes, activityTypes[0]) + '</select></div>' +
          '<div class="assessment-field"><label>التاريخ</label><input id="assDate" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div class="assessment-field"><label>الدرجة المحققة</label><input id="assScore" type="number" min="0" value="14"></div>' +
          '<div class="assessment-field"><label>الدرجة العظمى</label><input id="assMax" type="number" min="1" value="15"></div>' +
          '<div class="assessment-field full"><label>ملاحظة المعلم / خطة الدعم</label><textarea id="assNote" placeholder="نقاط التميز وما يحتاج مراجعة في التقييم القادم..."></textarea></div>' +
          '<div class="full"><button type="button" class="assessment-primary" onclick="saveAssessment()">💾 حفظ التقييم</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="assessment-card"><div class="assessment-note">💡 نصيحة المراجعة: اربط درجات «تقييم الشهر الأول» و«تقييم الشهر الثاني» بالمراجعات النهائية داخل كل مادة لتحصل على صورة متكاملة قبل امتحان نهاية الترم.</div></div>' +
      '<div id="recentAssessments"></div>';
    renderRecent();
  }

  function renderRecent() {
    var box = document.getElementById('recentAssessments');
    if (!box) return;
    var a = records().slice().reverse().slice(0, 10);
    box.innerHTML = '<div class="assessment-card"><b>آخر التقييمات والأنشطة المسجلة</b>' +
      (a.length ? a.map(recordHtml).join('') : '<div class="assessment-empty">لا توجد تقييمات مسجلة حتى الآن.</div>') +
      '</div>';
  }

  function recordHtml(r) {
    var pct = Math.round((Number(r.score || 0) / Math.max(1, Number(r.max || 10))) * 100);
    return '<div class="assessment-record">' +
      '<b>' + esc(r.student) + ' • ' + esc(r.subject) + '</b><br>' +
      '<small>' + esc(r.grade) + ' — ' + esc(r.type) + ' — ' + esc(r.skill) + ' — ' + esc(r.date) + '</small>' +
      '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><div class="assessment-bar" style="flex:1"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div><b>' + esc(r.score) + '/' + esc(r.max) + ' (' + pct + '%)</b></div>' +
      (r.note ? '<div style="font-size:12px;margin-top:5px;color:#546E7A">' + esc(r.note) + '</div>' : '') +
      '</div>';
  }

  window.recordCurriculumEvaluation = async function (payload) {
    if (!payload) return;
    var r = {
      id: 'ass_' + Date.now(),
      student: payload.student || currentName() || 'طالب المنصة',
      grade: payload.grade || 'عام',
      subject: payload.subject || 'مادة دراسية',
      skill: payload.skill || 'التقييم الشهري',
      type: payload.type || 'تقييم إلكتروني',
      date: new Date().toISOString().slice(0, 10),
      score: Number(payload.score || 0),
      max: Number(payload.max || 10),
      note: payload.note || '',
      createdBy: (window.currentUser && window.currentUser.name) || 'student',
      createdAt: new Date().toISOString()
    };
    var a = records();
    a.push(r);
    saveAll(a);
    try {
      if (window.db && window.navigator.onLine) {
        await window.db.collection('continuous_assessments').doc(r.id).set(r);
      }
    } catch (_) {}
    return r;
  };

  window.saveAssessment = async function () {
    var student = (document.getElementById('assStudent') || {}).value.trim();
    if (!student) { if (window.showToast) showToast('⚠️ اكتب اسم الطالب'); return; }
    var r = {
      id: 'ass_' + Date.now(),
      student: student,
      grade: document.getElementById('assGrade').value,
      subject: document.getElementById('assSubject').value,
      skill: document.getElementById('assSkill').value,
      type: document.getElementById('assType').value,
      date: document.getElementById('assDate').value,
      score: Number(document.getElementById('assScore').value || 0),
      max: Number(document.getElementById('assMax').value || 10),
      note: document.getElementById('assNote').value.trim(),
      createdBy: (window.currentUser && window.currentUser.name) || 'offline',
      createdAt: new Date().toISOString()
    };
    var a = records();
    a.push(r);
    saveAll(a);
    try {
      if (window.db && window.navigator.onLine) {
        await window.db.collection('continuous_assessments').doc(r.id).set(r);
      }
    } catch (e) { console.warn('assessment sync', e); }
    if (window.showToast) showToast('✅ تم حفظ التقييم في سجل الأداء');
    renderEntry();
  };

  function filtered() {
    var a = records();
    var name = (document.getElementById('reportStudent') || {}).value || '';
    var grade = (document.getElementById('reportGrade') || {}).value || 'الكل';
    var subject = (document.getElementById('reportSubject') || {}).value || 'الكل';
    return a.filter(function (r) {
      return (!name || r.student === name) && (grade === 'الكل' || r.grade === grade) && (subject === 'الكل' || r.subject === subject);
    });
  }

  function filters() {
    var allNames = Array.from(new Set(records().map(function (r) { return r.student; })));
    return '<div class="assessment-card"><div class="assessment-grid">' +
      '<div class="assessment-field"><label>الطالب</label><select id="reportStudent"><option value="">كل الطلاب</option>' + allNames.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
      '<div class="assessment-field"><label>الصف</label><select id="reportGrade"><option>الكل</option>' + selectOptions(ALL_GRADES) + '</select></div>' +
      '<div class="assessment-field"><label>المادة</label><select id="reportSubject"><option>الكل</option>' + selectOptions(subjects) + '</select></div>' +
      '<div style="display:flex;align-items:end"><button type="button" class="assessment-primary" onclick="refreshAssessmentReport()">عرض التقرير</button></div>' +
      '</div></div>';
  }

  function reportBody(a) {
    if (!a.length) return '<div class="assessment-card assessment-empty">لا توجد بيانات وفق الاختيارات الحالية. أضف نشاط تقييم أو نفّذ تقييمًا شهريًا أولًا.</div>';
    var total = a.reduce(function (n, r) { return n + Number(r.score || 0); }, 0);
    var max = a.reduce(function (n, r) { return n + Number(r.max || 10); }, 0);
    var pct = Math.round((total / Math.max(1, max)) * 100);
    var skillMap = {};
    a.forEach(function (r) {
      skillMap[r.skill] = skillMap[r.skill] || { s: 0, m: 0 };
      skillMap[r.skill].s += Number(r.score || 0);
      skillMap[r.skill].m += Number(r.max || 10);
    });
    var entries = Object.keys(skillMap).map(function (k) {
      var p = Math.round((skillMap[k].s / Math.max(1, skillMap[k].m)) * 100);
      return '<div style="margin:11px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>' + esc(k) + '</span><b>' + p + '%</b></div><div class="assessment-bar"><i style="width:' + p + '%"></i></div></div>';
    });
    var strong = Object.keys(skillMap).filter(function (k) { return skillMap[k].s / Math.max(1, skillMap[k].m) >= 0.8; }).join('، ') || 'لم تتحدد بعد';
    var support = Object.keys(skillMap).filter(function (k) { return skillMap[k].s / Math.max(1, skillMap[k].m) < 0.6; }).join('، ') || 'لا توجد مهارات عاجلة للدعم';
    return '<div class="assessment-card"><div class="assessment-stats">' +
      '<div class="assessment-stat"><strong>' + pct + '%</strong><span>المتوسط العام</span></div>' +
      '<div class="assessment-stat"><strong>' + a.length + '</strong><span>تقييمات مسجلة</span></div>' +
      '<div class="assessment-stat"><strong>' + new Set(a.map(function (r) { return r.subject; })).size + '</strong><span>مواد</span></div>' +
      '</div></div>' +
      '<div class="assessment-card"><b>مؤشرات المهارات والتقييمات</b>' + entries.join('') + '</div>' +
      '<div class="assessment-card"><div class="assessment-note"><b>نقاط القوة:</b> ' + esc(strong) + '<br><b>مجالات الدعم:</b> ' + esc(support) + '<br><b>الخطوة المقترحة:</b> راجع كبسولة المادة ثم حل نموذج مراجعة نهائية خلال هذا الأسبوع.</div></div>' +
      '<div class="assessment-card"><b>تفاصيل التقييمات</b>' + a.slice().reverse().map(recordHtml).join('') + '</div>';
  }

  function renderReport() {
    var e = document.getElementById('assessmentReport');
    if (!e) return;
    e.innerHTML = filters() + '<div id="assessmentReportBody"></div>';
    window.refreshAssessmentReport();
  }

  window.refreshAssessmentReport = function () {
    var b = document.getElementById('assessmentReportBody');
    if (b) b.innerHTML = reportBody(filtered());
  };

  function renderParent() {
    var e = document.getElementById('assessmentParent');
    if (!e) return;
    var a = records();
    var names = Array.from(new Set(a.map(function (r) { return r.student; })));
    e.innerHTML =
      '<div class="assessment-card">' +
        '<div class="assessment-note">هذا التقرير مخصص للمشاركة مع ولي الأمر: يعرض نتائج التقييمات الشهرية والنهائية ومستوى الطالب العام.</div>' +
        '<div class="assessment-field" style="margin-top:12px"><label>اختر اسم الطالب</label><select id="parentStudent"><option value="">اختر الطالب</option>' +
          names.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') +
        '</select></div>' +
        '<button type="button" class="assessment-primary" style="margin-top:10px" onclick="showParentReport()">عرض التقرير</button>' +
      '</div><div id="parentReportBody"></div>';
  }

  window.showParentReport = function () {
    var n = (document.getElementById('parentStudent') || {}).value;
    if (!n) { if (window.showToast) showToast('⚠️ اختر اسم الطالب'); return; }
    var a = records().filter(function (r) { return r.student === n; });
    var avg = a.length ? Math.round(a.reduce(function (x, r) { return x + (Number(r.score || 0) / Math.max(1, Number(r.max || 10))) * 100; }, 0) / a.length) : 0;
    var html = '<div class="assessment-print"><div class="assessment-report-head"><div><h2 style="margin:0;color:#1565C0">تقرير أداء الطالب</h2><div style="color:#607D8B">' + esc(n) + '</div></div><div style="font-size:28px">📊</div></div>' +
      '<p>تم إعداد هذا التقرير من التقييمات الشهرية والنهائية المسجلة داخل المنصة.</p>' +
      '<div class="assessment-stat"><strong>' + avg + '%</strong><span>متوسط الأداء العام</span></div>' +
      reportBody(a) +
      '<button type="button" class="assessment-secondary" onclick="window.print()">🖨️ طباعة / حفظ PDF</button></div>';
    document.getElementById('parentReportBody').innerHTML = html;
  };

  async function syncRemote() {
    if (!window.db || !window.navigator.onLine) return;
    try {
      var q = window.db.collection('continuous_assessments');
      if (window.currentRole === 'student' || window.currentRole === 'parent') q = q.where('student', '==', currentName());
      var snap = await q.get();
      var local = records();
      var ids = {};
      local.forEach(function (x) { ids[x.id] = true; });
      snap.forEach(function (doc) {
        if (!ids[doc.id]) local.push(Object.assign({ id: doc.id }, doc.data()));
      });
      saveAll(local);
    } catch (e) { console.warn('assessment remote read', e); }
  }

  window.openAssessment = async function () {
    css();
    ensureScreen();
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'assessmentScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('assessmentScreen');
    await syncRemote();
    switchTab('entry');
  };

  function init() { css(); addHomeEntry(); ensureScreen(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
