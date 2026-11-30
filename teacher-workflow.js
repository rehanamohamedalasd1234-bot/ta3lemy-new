/*
 * Teacher workflow: verified teacher upload requests, owner approval, live room requests,
 * per-teacher admission lists, student join requests and owner broadcast controls.
 * UI checks improve flow only; Firestore rules and an authenticated Jitsi deployment are
 * required for enforceable security (see teacher-security-setup.md).
 */
(function () {
  'use strict';
  var db = window.firebase && window.firebase.firestore ? window.firebase.firestore() : null;
  var liveRefreshTimer = null;
  var teacherDirectoryState = null;
  var teacherDirectoryFilter = null;

  function toast(message) { if (window.showToast) window.showToast(message); else console.log(message); }
  function uid() { return window.currentUser && window.currentUser.uid ? String(window.currentUser.uid) : ''; }
  function isTeacher() { return window.currentRole === 'teacher' && !!uid(); }
  function isOwner() { return window.currentRole === 'owner' && !!uid(); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function attr(value) { return esc(value).replace(/`/g, '&#96;'); }
  var TEACHER_AVATAR_CACHE_KEY = 'ta3lemy_teacher_avatar_cache_v1';
  function safeTeacherAvatar(value) {
    var raw = String(value || '').trim();
    if (!/^https:\/\//i.test(raw) || /[\s"'<>]/.test(raw)) return '';
    try {
      var parsed = new URL(raw);
      var host = parsed.hostname.toLowerCase();
      var appHost = window.location && window.location.hostname ? window.location.hostname.toLowerCase() : '';
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
      return host === appHost || host === 'cloudinary.com' || host.endsWith('.cloudinary.com') ? parsed.href : '';
    } catch (_) { return ''; }
  }
  function readTeacherAvatarCache() {
    try { var cache = JSON.parse(localStorage.getItem(TEACHER_AVATAR_CACHE_KEY) || '{}'); return cache && typeof cache === 'object' ? cache : {}; }
    catch (_) { return {}; }
  }
  function writeTeacherAvatarCache(cache) {
    try {
      var ids = Object.keys(cache);
      if (ids.length > 100) ids.slice(0, ids.length - 100).forEach(function (id) { delete cache[id]; });
      localStorage.setItem(TEACHER_AVATAR_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }
  function cacheTeacherAvatarOffline(value) {
    var url = safeTeacherAvatar(value);
    if (!url || typeof navigator === 'undefined' || !navigator.onLine || typeof window.cacheOfflineMediaUrl !== 'function') return;
    try { Promise.resolve(window.cacheOfflineMediaUrl(url)).catch(function () {}); } catch (_) {}
  }
  function mountTeacherAvatar(index, value) {
    var container = document.getElementById('teacherDirectoryAvatar' + index);
    var url = safeTeacherAvatar(value);
    if (!container || !url) return;
    var image = container.querySelector('img');
    if (!image) {
      image = document.createElement('img');
      image.alt = '';
      image.referrerPolicy = 'no-referrer';
      image.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%';
      image.onerror = function () { this.style.display = 'none'; };
      container.appendChild(image);
    }
    image.style.display = 'block';
    image.src = url;
  }
  function clearTeacherAvatar(index) {
    var container = document.getElementById('teacherDirectoryAvatar' + index);
    var image = container && container.querySelector('img');
    if (image) image.remove();
  }
  async function loadTeacherAvatars(groups) {
    var cache = readTeacherAvatarCache();
    var lookups = [];
    groups.forEach(function (group, index) {
      var cached = group.id && safeTeacherAvatar(cache[group.id]);
      if (!group.photoUrl && cached) { group.photoUrl = cached; mountTeacherAvatar(index, cached); }
      if (!db || !db.collection) return;
      if (!group.id || group.id.length > 128 || /[\/\\?#]/.test(group.id)) return;
      lookups.push(db.collection('public_profiles').doc(group.id).get().then(function (snap) {
        if (!snap.exists) return;
        var profile = snap.data() || {};
        if (profile.role && profile.role !== 'teacher') return;
        var avatar = safeTeacherAvatar(profile.avatarURL || profile.avatarUrl || '');
        if (avatar) {
          group.photoUrl = avatar;
          cache[group.id] = avatar;
          writeTeacherAvatarCache(cache);
          mountTeacherAvatar(index, avatar);
          cacheTeacherAvatarOffline(avatar);
        } else if ((Object.prototype.hasOwnProperty.call(profile, 'avatarURL') || Object.prototype.hasOwnProperty.call(profile, 'avatarUrl')) && !String(profile.avatarURL || profile.avatarUrl || '').trim()) {
          group.photoUrl = '';
          delete cache[group.id];
          writeTeacherAvatarCache(cache);
          clearTeacherAvatar(index);
        }
      }).catch(function () {
        if (!group.photoUrl && cached) { group.photoUrl = cached; mountTeacherAvatar(index, cached); }
      }));
    });
    await Promise.all(lookups);
  }
  function now() { return new Date().toISOString(); }
  function screenBack() { if (typeof window.goBack === 'function') window.goBack(); }
  function enterScreen(id) {
    if (window.screenHistory && window.currentScreen) window.screenHistory.push(window.currentScreen);
    if (typeof window.showScreen === 'function') window.showScreen(id);
  }
  function newRoomId() {
    var bytes = new Uint8Array(14);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return 'hafez-' + Array.prototype.map.call(bytes, function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
  }
  function openRoom(roomId) {
    if (!roomId) return toast('رابط الغرفة غير متاح');
    var name = (window.currentUser && window.currentUser.name) || 'مشارك';
    window.open('https://meet.jit.si/' + encodeURIComponent(roomId) + '#userInfo.displayName=%22' + encodeURIComponent(name) + '%22', '_blank');
  }
  function screen(id, title, color) {
    var node = document.getElementById(id);
    if (!node) {
      node = document.createElement('div');
      node.id = id;
      node.className = 'screen';
      node.innerHTML = '<div class="top-bar" style="background:' + color + '"><button class="icon-btn" data-back="1">→</button><div class="logo"><span>' + title + '</span></div><div style="width:42px"></div></div><div class="content" id="' + id + 'Content"></div>';
      node.querySelector('[data-back]').onclick = screenBack;
      document.body.appendChild(node);
    }
    return node;
  }
  function styleOnce() {
    if (document.getElementById('teacherWorkflowStyle')) return;
    var style = document.createElement('style');
    style.id = 'teacherWorkflowStyle';
    style.textContent = '.tw-card{background:#fff;border:1px solid #e5ece5;border-radius:14px;padding:14px;margin:0 0 12px;box-shadow:0 2px 8px rgba(0,0,0,.05)}.tw-title{font-size:16px;font-weight:700;color:#245b35;margin-bottom:6px}.tw-meta{font-size:12px;color:#68756d;line-height:1.8;margin:5px 0}.tw-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.tw-btn{border:0;border-radius:9px;padding:10px 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.tw-empty{text-align:center;background:#fff;color:#778078;padding:25px 12px;border-radius:14px;line-height:1.8}.tw-form label{display:block;font-size:13px;font-weight:700;margin:0 0 5px}.tw-form .form-group{margin-bottom:12px}.tw-form .form-input{font-family:inherit}.tw-section{font-size:18px;font-weight:700;margin:18px 0 10px;color:#24653a}.tw-chip{display:inline-block;border-radius:20px;background:#f1f5f2;color:#49634f;padding:3px 9px;font-size:11px;margin:2px 3px 2px 0}';
    document.head.appendChild(style);
  }
  function addCardButton(container, label, color, handler) {
    var button = document.createElement('button');
    button.className = 'tw-btn';
    button.style.background = color;
    button.style.color = '#fff';
    button.textContent = label;
    button.onclick = handler;
    container.appendChild(button);
  }

  function teacherWorkKind(item) {
    return ({ lesson: 'درس / شرح', explanation: 'شرح', exercise: 'تدريب', exam: 'امتحان', review: 'مراجعة', image: 'صورة تعليمية', video: 'فيديو', audio: 'تسجيل صوتي' })[item.teacherContentType || item.type] || 'عمل تعليمي';
  }
  function taxonomyText(item, fallbackSubject, fallbackType) {
    if (window.LessonTaxonomy && typeof window.LessonTaxonomy.classifyItem === 'function') {
      var info = window.LessonTaxonomy.classifyItem(item, fallbackSubject || teacherSubjectName(item), fallbackType || item.teacherContentType || item.type);
      return info.subcategory + (info.tags && info.tags.length ? ' · ' + info.tags.slice(0, 3).join(' · ') : '');
    }
    var parts = [];
    if (item && item.subcategory) parts.push(item.subcategory);
    if (item && Array.isArray(item.tags) && item.tags.length) parts.push(item.tags.slice(0, 3).join(' · '));
    return parts.join(' · ');
  }
  function teacherWorkCard(doc) {
    var item = doc.data() || {};
    var content = typeof item.content === 'string' ? item.content : '';
    var summary = content ? esc(content.substring(0, 70)) + (content.length > 70 ? '…' : '') : (item.pdf_url ? '📕 ملف PDF' : item.video_url ? '🎥 فيديو' : item.audio_url ? '🔊 صوت للاستماع' : item.image_url ? '🖼️ صورة' : 'افتح العمل للمشاهدة');
    var curriculumDetail = item.branch ? ' • ' + esc(item.branch) : '';
    var tax = taxonomyText(item);
    var taxLine = tax ? '<div class="lt-meta">التصنيف: ' + esc(tax) + '</div>' : '';
    var tagsAttr = Array.isArray(item.tags) ? item.tags.join('|') : '';
    return '<div class="content-item" data-lesson-id="' + attr(doc.id) + '" data-subcategory="' + attr(item.subcategory || '') + '" data-tags="' + attr(tagsAttr) + '" onclick="viewContent(\'' + attr(doc.id) + '\')"><div class="content-item-icon">📚</div><div class="content-item-info"><div class="content-item-title">' + esc(item.title || 'بدون عنوان') + '</div><div class="content-item-sub">📌 ' + esc(teacherWorkKind(item)) + curriculumDetail + (summary ? ' • ' + summary : '') + '</div>' + taxLine + '</div><div class="content-item-arrow">‹</div></div>';
  }
  function regularContentCard(doc, type) {
    var item = doc.data() || {};
    var teacher = item.teacherName ? ' • 👨‍🏫 ' + esc(item.teacherName) : '';
    var kinds = { lesson: 'درس / شرح', explanation: 'شرح', exercise: 'تدريب', exam: 'امتحان', review: 'مراجعة', image: 'صورة تعليمية', video: 'فيديو', audio: 'تسجيل صوتي' };
    var workKind = type === 'teacher_explanation' && item.teacherContentType ? kinds[item.teacherContentType] || 'عمل تعليمي' : '';
    var content = typeof item.content === 'string' ? item.content : '';
    var contentSummary = content ? esc(content.substring(0, 70)) + (content.length > 70 ? '…' : '') : (item.pdf_url ? '📕 ملف PDF' : item.video_url ? '🎥 فيديو' : item.audio_url ? '🔊 صوت للاستماع' : item.image_url ? '🖼️ صورة' : '');
    var branchSummary = item.branch ? ' • ' + esc(item.branch) : '';
    var summary = (workKind ? '📌 ' + workKind + (contentSummary ? ' • ' : '') : '') + contentSummary + branchSummary;
    var tagsAttr = Array.isArray(item.tags) ? item.tags.join('|') : '';
    return '<div class="content-item" data-lesson-id="' + attr(doc.id) + '" data-subcategory="' + attr(item.subcategory || '') + '" data-tags="' + attr(tagsAttr) + '" onclick="viewContent(\'' + attr(doc.id) + '\')"><div class="content-item-icon">📄</div><div class="content-item-info"><div class="content-item-title">' + esc(item.title || 'بدون عنوان') + '</div><div class="content-item-sub">' + summary + teacher + '</div></div><div class="content-item-arrow">‹</div></div>';
  }
  function teacherStageName(stage) {
    return ({ primary: 'الابتدائية', prep: 'الإعدادية', sec: 'الثانوية', bakkalorya: 'البكالوريا', kindergarten_languages: 'رياض الأطفال لغات', azhar_primary: 'الابتدائية الأزهرية', azhar_prep: 'الإعدادية الأزهرية', azhar_sec: 'الثانوية الأزهرية' })[stage] || stage || 'مرحلة غير محددة';
  }
  function teacherSubjectName(item) { return item.subjectLabel || item.subject || '—'; }
  function teacherCurriculumDetail(item) {
    var details = [];
    if (item.curriculumGroup) details.push(item.curriculumGroup);
    if (item.curriculumSubgroup && item.curriculumSubgroup !== item.curriculumGroup) details.push(item.curriculumSubgroup);
    if (item.branch) details.push(item.branch);
    return details.join(' • ');
  }
  var HAFEZ_LESSONS = [
    { id: 'u1-l1', title: 'العلم بين القانون والضمير', content: 'العلم قدرة على الفهم والاختراع وتغيير العالم، لكن قيمته تظهر في طريقة استخدامه. القانون يضع حدودًا تحمي الإنسان، والضمير يجعلنا نسأل عن أثر ما نفعله ومسؤوليته.', question: 'هل تكفي معرفة الحقيقة العلمية أم يجب أن يصاحب العلم ضمير؟', answer: 'لا تكفي المعرفة وحدها؛ فالقانون والضمير يوجهان استخدام العلم ويحميان الإنسان.', options: ['العلم قوة بلا حدود', 'العلم يحتاج إلى قانون وضمير', 'القانون يلغي العلم'], correct: 1 },
    { id: 'u1-l2', title: 'الخلق جوهر الفضيلة', content: 'تظهر قيمة الأخلاق في السلوك اليومي، فالفضيلة ليست كلامًا نظريًا بل اختيارًا يتكرر في التعامل مع الناس وحفظ الحقوق والالتزام بالأمانة.', question: 'كيف تتحول الأخلاق إلى فضيلة؟', answer: 'تتحول إلى فضيلة عندما تظهر في السلوك والاختيارات اليومية.', options: ['بالحفظ فقط', 'بالممارسة والالتزام', 'بتجاهل الآخرين'], correct: 1 },
    { id: 'u1-l3', title: 'العلم نور', content: 'يصور النص الشعري العلم نورًا يهدي الإنسان ويكشف له الطريق، ويربط بين طلب المعرفة ورقي الفرد والمجتمع.', question: 'لماذا شُبّه العلم بالنور؟', answer: 'لأنه يكشف الجهل ويهدي الإنسان إلى الفهم والعمل الصحيح.', options: ['لأنه ضوء مادي فقط', 'لأنه يهدي ويكشف الحقيقة', 'لأنه يمنع السؤال'], correct: 1 },
    { id: 'u2-l1', title: 'التقنية وصناعة الرأي العام', content: 'تؤثر التقنية ووسائل التواصل في تشكيل الرأي العام، لذلك يحتاج المتلقي إلى التحقق من المصدر ومقارنة المعلومات قبل نشرها أو الحكم عليها.', question: 'ما التصرف المسؤول أمام خبر رقمي؟', answer: 'التحقق من المصدر ومقارنة المعلومات قبل المشاركة أو إصدار الحكم.', options: ['نشره فورًا', 'التحقق من مصدره', 'حذفه بلا قراءة'], correct: 1 },
    { id: 'u2-l2', title: 'بين الذوق والعقل', content: 'يجمع الحكم المتزن بين الذوق الذي يلتقط الجمال والعقل الذي يحلل ويميز، فلا نكتفي بالانطباع السريع ولا نلغي الإحساس.', question: 'ما الذي يحققه الجمع بين الذوق والعقل؟', answer: 'يحقق تذوقًا واعيًا وحكمًا متزنًا.', options: ['انطباعًا عشوائيًا', 'حكمًا متزنًا', 'رفض كل جمال'], correct: 1 },
    { id: 'u2-l3', title: 'أثر الكلمة وحفظ اللسان', content: 'للكلمة أثر في بناء العلاقات أو إفسادها. يعلّم النص أن اختيار اللفظ مسؤولية، وأن حفظ اللسان يحمي الإنسان من الأذى والندم.', question: 'لماذا نحتاج إلى حفظ اللسان؟', answer: 'لأن الكلمة قد تبني أو تؤذي، وصاحبها مسؤول عن أثرها.', options: ['لأن الكلام غير مهم', 'لأن للكلمة أثرًا ومسؤولية', 'لمنع الحوار دائمًا'], correct: 1 },
    { id: 'u3-l1', title: 'حقوق الإنسان بين العالمية والخصوصية', content: 'تقوم حقوق الإنسان على كرامة مشتركة، مع مراعاة اختلاف الثقافات والمجتمعات. الحوار والتوازن يساعدان على حماية الحقوق دون إلغاء الخصوصية.', question: 'ما الموقف المتزن من حقوق الإنسان؟', answer: 'حماية الكرامة الإنسانية مع فهم الخصوصيات الثقافية بالحوار.', options: ['إلغاء كل اختلاف', 'التوازن والحوار', 'رفض الحقوق'], correct: 1 },
    { id: 'u3-l2', title: 'الحرية الفكرية', content: 'الحرية الفكرية حق في التفكير والتعبير، لكنها ترتبط بالمسؤولية واحترام الإنسان وعدم تحويل الاختلاف إلى إساءة أو اعتداء.', question: 'ما الذي يرافق الحرية الفكرية؟', answer: 'المسؤولية واحترام حقوق الآخرين.', options: ['الفوضى', 'المسؤولية والاحترام', 'منع التفكير'], correct: 1 },
    { id: 'u3-l3', title: 'يا أخي الإنسان', content: 'يركز النص الشعري على الأخوة الإنسانية والتعاطف ورفض التمييز، ويدعو إلى رؤية الإنسان في الآخر قبل اختلاف اللغة أو المكان أو اللون.', question: 'ما الرسالة الإنسانية الأبرز؟', answer: 'احترام الإنسان والتعاون معه بعيدًا عن التمييز.', options: ['العزلة', 'الأخوة الإنسانية', 'التعصب'], correct: 1 }
  ];
  function hafezDemoData(lesson, kind, scope) {
    var labels = { lesson: 'شرح تفاعلي', exercise: 'تدريبات', exam: 'امتحان قصير', video: 'فيديو تفاعلي' };
    var data = { title: lesson.title + ' — ' + labels[kind], type: 'teacher_explanation', teacherContentType: kind, hafezInteractive: true,
      teacherName: 'مستر حافظ', teacherId: 'hafez_demo', teacherPhotoUrl: '', stage: scope.stage || window.currentStage || 'bakkalorya',
      grade: scope.grade || window.currentGrade || 'الثاني', subject: scope.subject || window.currentSubject || 'اللغة العربية', subjectLabel: scope.subject || window.currentSubject || 'اللغة العربية',
      term: Number(scope.term || (lesson.id.indexOf('u2-') === 0 ? 1 : 1)), created_at: '9999-01-01T00:00:00.000Z', content: lesson.content,
      question: lesson.question, answer: lesson.answer, video_search: 'فيديو تفاعلي مقترح: موقف قصير من الدرس يتوقف عند سؤال، ثم يختار الطالب التصرف أو الفكرة الأقرب إلى المعنى.' };
    data.practiceQuestions = [
      { type: 'mcq', prompt: lesson.question, options: lesson.options, correct: lesson.correct, explanation: lesson.answer },
      { type: 'tf', prompt: 'الفكرة الواردة في درس «' + lesson.title + '» لا تحتاج إلى تطبيق عملي.', options: ['صح', 'خطأ'], correct: 1, explanation: 'الدرس يتحول إلى قيمة عندما يظهر في الفهم والسلوك والتطبيق.' },
      { type: 'mcq', prompt: 'أي اختيار يعبّر عن الفهم الأعمق للدرس؟', options: [lesson.options[lesson.correct], 'الحفظ دون فهم', 'إصدار حكم سريع دون دليل'], correct: 0, explanation: 'الفهم الأعمق يربط الفكرة بالموقف والدليل والأثر.' },
      { type: 'tf', prompt: 'يمكن للطالب أن يربط فكرة الدرس بموقف من حياته اليومية.', options: ['صح', 'خطأ'], correct: 0, explanation: 'التطبيق على موقف حقيقي يثبت الفهم ويجعل التعلم وظيفيًا.' }
    ];
    data.examQuestions = [
      { type: 'mcq', prompt: lesson.question, options: lesson.options, correct: lesson.correct, explanation: lesson.answer },
      { type: 'tf', prompt: 'الفكرة الأساسية في الدرس قابلة للمناقشة والتحليل وليست للحفظ فقط.', options: ['صح', 'خطأ'], correct: 0, explanation: 'أسئلة البكالوريا تقيس الفهم والتحليل والتطبيق.' },
      { type: 'mcq', prompt: 'ما أفضل طريقة للإجابة عن سؤال تحليلي في هذا الدرس؟', options: ['ذكر الفكرة مع تعليل ومثال', 'كتابة كلمة واحدة', 'نسخ العنوان فقط'], correct: 0, explanation: 'الإجابة القوية تجمع الفكرة والتعليل والدليل أو المثال.' },
      { type: 'text', prompt: 'اكتب في سطرين تطبيقًا من حياتك يوضح فكرة الدرس.', correct: null, explanation: 'تُقبل الإجابة إذا ربطت بين فكرة الدرس وموقف واضح.' }
    ];
    if (kind === 'exercise' || kind === 'exam') data.interactiveQuestions = data.practiceQuestions;
    if (kind === 'video') data.content = lesson.content + '\n\n🎥 شاهد الموقف المقترح ثم أجب: ما القرار أو الفكرة الأكثر مسؤولية؟';
    return data;
  }
  function builtInHafezDemoDocs(filter) {
    var scope = filter || {}, docs = [];
    HAFEZ_LESSONS.forEach(function (lesson) { ['lesson', 'exercise', 'exam', 'video'].forEach(function (kind) { docs.push({ id: 'hafez-demo-' + lesson.id + '-' + kind, data: function () { return hafezDemoData(lesson, kind, scope); } }); }); });
    return docs;
  }
  window.getHafezDemoLesson = function (id) {
    var match = String(id || '').match(/^hafez-demo-(u[1-3]-l[1-3])-(lesson|exercise|exam|video)$/);
    if (!match) return null;
    var lesson = HAFEZ_LESSONS.find(function (item) { return item.id === match[1]; });
    return lesson ? hafezDemoData(lesson, match[2], {}) : null;
  };
  function teacherTermName(term) { return Number(term) === 2 ? 'الترم الثاني' : 'الترم الأول'; }
  function applyTeacherDirectoryFilter(docs) {
    if (!teacherDirectoryFilter) return docs;
    var filter = teacherDirectoryFilter;
    return docs.filter(function (doc) {
      var item = doc.data() || {};
      if (filter.stage && item.stage !== filter.stage) return false;
      if (filter.grade && item.grade !== filter.grade) return false;
      if (filter.subject && item.subject !== filter.subject) return false;
      if (filter.term !== null && filter.term !== undefined && Number(item.term || 1) !== Number(filter.term)) return false;
      if (filter.branch && item.branch !== filter.branch) return false;
      if (filter.curriculumId && item.curriculumId && item.curriculumId !== filter.curriculumId) return false;
      return true;
    });
  }
  function renderTeacherDirectory(docs) {
    var list = document.getElementById('teacherDirectoryScreenContent');
    if (!list) return;
    var groupsById = Object.create(null);
    var groups = [];
    docs.forEach(function (doc) {
      var item = doc.data() || {};
      var identity = String(item.teacherId || item.authUid || item.teacherName || 'teacher_unknown');
      if (!groupsById[identity]) {
        groupsById[identity] = { id: String(item.teacherId || item.authUid || ''), name: item.teacherName || 'المعلم', photoUrl: safeTeacherAvatar(item.teacherPhotoUrl || item.teacher_photo_url || ''), docs: [] };
        groups.push(groupsById[identity]);
      }
      if (!groupsById[identity].photoUrl) groupsById[identity].photoUrl = safeTeacherAvatar(item.teacherPhotoUrl || item.teacher_photo_url || '');
      groupsById[identity].docs.push(doc);
    });
    groups.sort(function (a, b) { return a.name.localeCompare(b.name); });
    teacherDirectoryState = { docs: docs.slice(), groups: groups };
    if (!groups.length) {
      list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><p>لا توجد أعمال معتمدة من المعلمين حتى الآن.</p><p style="font-size:12px;color:#777">ستظهر هنا أيقونة كل معلم بعد موافقة المالك على أعماله.</p></div>';
      return;
    }
    var html = '<div style="background:#E8F5E9;color:#245b35;padding:12px 14px;border-radius:12px;margin-bottom:12px;line-height:1.8;font-size:13px">👨‍🏫 اختر المعلم الذي تريده؛ ستجد داخل صفحته أعماله مرتبة حسب المرحلة والصف والمادة والترم.</div>';
    groups.forEach(function (group, index) {
      var scopes = [];
      group.docs.forEach(function (doc) {
        var item = doc.data() || {};
        var scope = teacherStageName(item.stage) + ' • الصف ' + (item.grade || '—') + ' • ' + teacherSubjectName(item) + (teacherCurriculumDetail(item) ? ' • ' + teacherCurriculumDetail(item) : '');
        if (scopes.indexOf(scope) < 0) scopes.push(scope);
      });
      var summary = scopes.slice(0, 2).join(' | ') + (scopes.length > 2 ? ' | +' + (scopes.length - 2) : '');
      var avatarMarkup = '<span id="teacherDirectoryAvatar' + index + '" style="position:relative;width:54px;height:54px;flex:0 0 54px;border-radius:50%;overflow:hidden;background:#E0F2F1;color:#00695C;display:flex;align-items:center;justify-content:center;font-size:27px">👨‍🏫';
      if (group.photoUrl) avatarMarkup += '<img src="' + attr(group.photoUrl) + '" alt="" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%">';
      avatarMarkup += '</span>';
      html += '<button type="button" onclick="openTeacherWorkGroup(' + index + ')" style="width:100%;display:flex;align-items:center;gap:12px;text-align:right;background:#fff;border:1px solid #e5ece5;border-radius:16px;padding:14px;margin:0 0 10px;box-shadow:0 2px 8px rgba(0,0,0,.05);font-family:inherit;cursor:pointer">' + avatarMarkup + '<span style="flex:1"><span style="display:block;font-weight:700;color:#245b35;font-size:15px">الأستاذ ' + esc(group.name) + '</span><span style="display:block;margin-top:4px;font-size:12px;color:#68756d">' + group.docs.length + ' عمل معتمد</span><span style="display:block;margin-top:4px;font-size:11px;color:#68756d">' + esc(summary) + '</span></span><span style="font-size:24px;color:#999">‹</span></button>';
    });
    list.innerHTML = html;
    groups.forEach(function (group) { if (group.photoUrl) cacheTeacherAvatarOffline(group.photoUrl); });
    loadTeacherAvatars(groups);
  }
  window.openTeacherDirectory = async function (filter) {
    teacherDirectoryFilter = filter || null;
    styleOnce();
    screen('teacherDirectoryScreen', '👨‍🏫 شرح الأستاذ', 'linear-gradient(135deg,#00695C,#26A69A)');
    enterScreen('teacherDirectoryScreen');
    await window.loadTeacherDirectory();
  };
  window.loadTeacherDirectory = async function () {
    var list = document.getElementById('teacherDirectoryScreenContent');
    if (!list) return;
    list.innerHTML = '<div class="tw-empty">⏳ جاري تحميل قائمة المعلمين...</div>';
    try {
      var snapshot = await db.collection('lessons').where('type', '==', 'teacher_explanation').get();
      var docs = snapshot.docs ? snapshot.docs.slice() : [];
      docs.push.apply(docs, builtInHafezDemoDocs(teacherDirectoryFilter || {}));
      if (!docs.length) {
        try {
          var saved = window.readOfflineLessons ? await window.readOfflineLessons() : JSON.parse(localStorage.getItem('offline_lessons') || '[]');
          docs = saved.filter(function (item) { return item && item.type === 'teacher_explanation'; }).map(function (item) { return { id: String(item.id), data: function () { return item; } }; });
        } catch (cacheError) { console.warn('Offline teacher content unavailable', cacheError); }
      }
      docs = applyTeacherDirectoryFilter(docs);
      docs.sort(function (a, b) { var ad = a.data() || {}; var bd = b.data() || {}; return String(bd.created_at || bd.createdAt || '').localeCompare(String(ad.created_at || ad.createdAt || '')); });
      renderTeacherDirectory(docs);
    } catch (error) {
      console.error('Teacher directory query failed', error);
      var savedDocs = [];
      try {
        var cached = window.readOfflineLessons ? await window.readOfflineLessons() : JSON.parse(localStorage.getItem('offline_lessons') || '[]');
        savedDocs = cached.filter(function (item) { return item && item.type === 'teacher_explanation'; }).map(function (item) { return { id: String(item.id), data: function () { return item; } }; });
      } catch (cacheError) { console.warn(cacheError); }
      savedDocs.push.apply(savedDocs, builtInHafezDemoDocs(teacherDirectoryFilter || {}));
      savedDocs = applyTeacherDirectoryFilter(savedDocs);
      if (savedDocs.length) renderTeacherDirectory(savedDocs);
      else list.innerHTML = '<div class="tw-empty">تعذر تحميل قائمة المعلمين. تحقق من الاتصال، أو افتحها بعد الاتصال بالإنترنت أول مرة.</div>';
    }
  };
  window.openTeacherWorkGroup = function (index) {
    if (!teacherDirectoryState) return;
    var group = teacherDirectoryState.groups[Number(index)];
    var list = document.getElementById('teacherDirectoryScreenContent');
    if (!group || !list) return;
    var scopesByKey = Object.create(null);
    var scopes = [];
    group.docs.forEach(function (doc) {
      var item = doc.data() || {};
      var key = [item.stage || '', item.grade || '', item.curriculumGroup || '', item.curriculumSubgroup || '', item.subject || '', item.branch || '', item.term || 1].join('|');
      if (!scopesByKey[key]) {
        var curriculumDetail = teacherCurriculumDetail(item);
        scopesByKey[key] = { title: teacherStageName(item.stage) + ' • الصف ' + (item.grade || '—') + ' • ' + teacherSubjectName(item) + (curriculumDetail ? ' • ' + curriculumDetail : '') + ' • ' + teacherTermName(item.term), docs: [] };
        scopes.push(scopesByKey[key]);
      }
      scopesByKey[key].docs.push(doc);
    });
    var html = '<button type="button" onclick="returnToTeacherDirectory()" style="width:100%;padding:11px;margin-bottom:12px;border:0;border-radius:10px;background:#E8F5E9;color:#245b35;font:inherit;font-weight:700;text-align:right">↩ العودة إلى قائمة المعلمين</button><div style="padding:13px 14px;background:#E0F2F1;border-radius:12px;margin-bottom:12px;color:#00695C;font-weight:700">أعمال الأستاذ ' + esc(group.name) + '</div>';
    if (group.docs.length > 1) {
      html += '<div style="margin-bottom:12px"><input id="teacherGroupSearchInput" type="search" class="form-input" placeholder="ابحث في أعمال الأستاذ بالعنوان أو الفئة أو الوسم..." aria-label="بحث في أعمال الأستاذ"></div>';
    }
    scopes.forEach(function (scope) {
      html += '<section class="tw-scope-section" style="background:#fff;border-radius:13px;padding:12px;margin-bottom:12px;border:1px solid #e5ece5"><h3 style="font-size:14px;color:#245b35;margin:0 0 10px">' + esc(scope.title) + '</h3>' + scope.docs.map(teacherWorkCard).join('') + '</section>';
    });
    list.innerHTML = html;
    var groupSearch = document.getElementById('teacherGroupSearchInput');
    if (groupSearch) {
      groupSearch.addEventListener('input', function () {
        var q = String(this.value || '').trim().toLowerCase();
        Array.prototype.forEach.call(list.querySelectorAll('.tw-scope-section'), function (sec) {
          var cards = sec.querySelectorAll('.content-item');
          var any = false;
          Array.prototype.forEach.call(cards, function (card) {
            var match = !q || (card.textContent || '').toLowerCase().indexOf(q) >= 0;
            card.style.display = match ? '' : 'none';
            if (match) any = true;
          });
          sec.style.display = any ? '' : 'none';
        });
      });
    }
  };
  window.returnToTeacherDirectory = function () {
    if (teacherDirectoryState) renderTeacherDirectory(teacherDirectoryState.docs);
  };

  window.openAzharTeacherDirectory = function (termNumber) {
    if (!window.openTeacherDirectory) return;
    var stageId = typeof currentStage !== 'undefined' ? currentStage : '';
    var azhar = String(stageId).indexOf('azhar_') === 0;
    return window.openTeacherDirectory({
      stage: stageId, grade: typeof currentGrade !== 'undefined' ? currentGrade : '',
      subject: typeof currentSubject !== 'undefined' ? currentSubject : '',
      curriculumId: azhar ? window.currentAzharCourseId || '' : '',
      branch: azhar ? window.currentAzharCourseBranch || '' : '',
      term: termNumber == null ? null : Number(termNumber)
    });
  };
  // Replace the exercise tile with the teacher's approved work feed.
  window.renderTerms = function () {
    var list = document.getElementById('termsList');
    if (!list) return;
    var terms = [{ num: 1, name: 'الترم الأول', icon: '📘' }, { num: 2, name: 'الترم الثاني', icon: '📙' }];
    list.innerHTML = terms.map(function (term) {
      return '<div class="term-card ' + (term.num === 2 ? 'term-2' : '') + '"><div class="term-header"><div class="term-icon">' + term.icon + '</div><div class="term-title">' + term.name + '</div><div class="term-count">منهج كامل</div></div><div class="term-sections"><div class="section-chip" onclick="openContent(\'lessons\',' + term.num + ',\'' + term.name + '\')">📄 الدروس</div><div class="section-chip" onclick="openContent(\'exercises\',' + term.num + ',\'' + term.name + '\')">✏️ تدريبات</div><div class="section-chip" onclick="openContent(\'exams\',' + term.num + ',\'' + term.name + '\')">📝 امتحانات</div><div class="section-chip" onclick="openContent(\'videos\',' + term.num + ',\'' + term.name + '\')">🎥 فيديوهات</div><div class="section-chip" data-azhar-teacher-course="1" onclick="openContent(\'teacher_explanation\',' + term.num + ',\'' + term.name + '\')">👨‍🏫 شرح الأستاذ</div></div></div>';
    }).join('');
    var teacherTiles = list.querySelectorAll('[data-azhar-teacher-course]');
    for (var tileIndex = 0; tileIndex < teacherTiles.length; tileIndex++) {
      teacherTiles[tileIndex].onclick = function () {
        var card = this.parentNode && this.parentNode.parentNode;
        var termTitle = card && card.querySelector('.term-title');
        var termNumber = termTitle && termTitle.textContent.indexOf('الثاني') >= 0 ? 2 : 1;
        window.openAzharTeacherDirectory(termNumber);
      };
    }
  };
  function ensureAzharTeacherCourseButtons() {
    if (String(window.currentStage || '').indexOf('azhar_') !== 0 || !window.currentAzharCourseId) return;
    var terms = document.getElementById('termsList');
    if (!terms) return;
    var sections = terms.querySelectorAll('.term-card .term-sections');
    for (var i = 0; i < sections.length; i++) {
      var existingLinks = sections[i].querySelectorAll('button, .section-chip');
      var hasTeacherLink = false;
      for (var j = 0; j < existingLinks.length; j++) {
        if (String(existingLinks[j].textContent || '').indexOf('شرح الأستاذ') >= 0) hasTeacherLink = true;
      }
      if (hasTeacherLink || sections[i].querySelector('[data-azhar-teacher-course]')) continue;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'section-chip';
      button.setAttribute('data-azhar-teacher-course', '1');
      button.textContent = '👨‍🏫 شرح الأستاذ';
      button.onclick = function () {
        if (window.openTeacherDirectory) window.openTeacherDirectory({
          stage: window.currentStage || '', grade: window.currentGrade || '', subject: window.currentSubject || '',
          curriculumId: window.currentAzharCourseId || '', branch: window.currentAzharCourseBranch || '', term: null
        });
      };
      sections[i].appendChild(button);
    }
  }
  var termsForTeacherFeed = document.getElementById('termsList');
  if (termsForTeacherFeed && window.MutationObserver) {
    var teacherFeedObserver = new window.MutationObserver(ensureAzharTeacherCourseButtons);
    teacherFeedObserver.observe(termsForTeacherFeed, { childList: true, subtree: true });
  }
  window.openContent = async function (type, termNumber, termName) {
    if (type === 'teacher_explanation') {
      await window.openTeacherDirectory({
        stage: currentStage || '', grade: currentGrade || '', subject: currentSubject || '',
        curriculumId: window.currentAzharCourseId || '', branch: window.currentAzharCourseBranch || '', term: termNumber
      });
      return;
    }
    currentTerm = termNumber;
    currentSection = type;
    var titles = { lessons: '📄 الدروس', teacher_explanation: '👨‍🏫 شرح الأستاذ', exercises: '✏️ تدريبات', exams: '📝 امتحانات', videos: '🎥 فيديوهات' };
    var title = titles[type] || 'المحتوى';
    var titleNode = document.getElementById('contentTitle');
    var header = document.getElementById('contentHeaderTitle');
    var subtitle = document.getElementById('contentHeaderSub');
    var list = document.getElementById('contentList');
    if (titleNode) titleNode.textContent = title;
    var displaySubject = String(currentStage || '').indexOf('azhar_') === 0 && window.currentAzharCourseLabel ? window.currentAzharCourseLabel : currentSubject;
    if (header) header.textContent = (displaySubject || '') + ' - ' + (termName || '');
    if (subtitle) subtitle.textContent = title;
    if (window.screenHistory && window.currentScreen) window.screenHistory.push(window.currentScreen);
    if (typeof window.showScreen === 'function') window.showScreen('contentScreen');
    if (!list) return;
    list.innerHTML = '<div class="empty-state">⏳ جاري التحميل...</div>';
    try {
      var query = db.collection('lessons').where('subject', '==', currentSubject).where('term', '==', termNumber).where('type', '==', type).where('grade', '==', currentGrade);
      if (currentStage) query = query.where('stage', '==', currentStage);
      var snapshot = await query.get();
      if (snapshot.empty) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><p>' + (type === 'teacher_explanation' ? 'لا توجد شروحات منشورة من المعلمين بعد' : 'لا يوجد محتوى بعد') + '</p></div>';
        return;
      }
      var docs = snapshot.docs.slice().sort(function (a, b) { return (a.data().order || 99) - (b.data().order || 99); });
      list.innerHTML = docs.map(function (doc) { return regularContentCard(doc, type); }).join('');
    } catch (error) {
      console.error('Teacher content query failed', error);
      list.innerHTML = '<div class="empty-state">تعذر تحميل المحتوى. تحقق من اتصال قاعدة البيانات.</div>';
    }
  };

  function selectFieldFromExisting(id) {
    var field = document.getElementById(id);
    if (!field || field.tagName === 'SELECT') return field;
    var select = document.createElement('select');
    select.id = field.id;
    select.className = field.className || 'form-input';
    select.setAttribute('aria-label', id === 'upGrade' ? 'الصف الدراسي' : 'المادة الدراسية');
    if (field.parentNode) field.parentNode.replaceChild(select, field);
    return select;
  }
  function setUploadSelectOptions(select, values, placeholder, previousValue) {
    select.innerHTML = '';
    var first = document.createElement('option'); first.value = ''; first.textContent = placeholder; select.appendChild(first);
    values.forEach(function (value) { var option = document.createElement('option'); option.value = value; option.textContent = value; select.appendChild(option); });
    if (values.indexOf(previousValue) >= 0) select.value = previousValue;
  }
  function ensureUploadSelectAfter(anchorId, id, labelText) {
    var existing = document.getElementById(id);
    if (existing) return existing;
    var anchor = document.getElementById(anchorId);
    if (!anchor || !anchor.parentNode) return null;
    var group = document.createElement('div');
    group.className = 'form-group';
    group.id = id + 'Group';
    var label = document.createElement('label');
    label.className = 'form-label';
    label.htmlFor = id;
    label.textContent = labelText;
    var select = document.createElement('select');
    select.id = id;
    select.className = 'form-input';
    select.setAttribute('aria-label', labelText);
    group.appendChild(label);
    group.appendChild(select);
    var form = anchor.parentNode.parentNode;
    if (!form) return null;
    form.insertBefore(group, anchor.parentNode.nextSibling);
    return select;
  }
  function setUploadObjectOptions(select, items, placeholder, previousValue, valueKey, labelKey) {
    select.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.appendChild(first);
    items.forEach(function (item) {
      var option = document.createElement('option');
      option.value = item[valueKey];
      option.textContent = item[labelKey];
      select.appendChild(option);
    });
    if (items.some(function (item) { return item[valueKey] === previousValue; })) select.value = previousValue;
  }
  function ensureUploadCurriculumSelectors() {
    var stage = document.getElementById('upStage');
    var grade = selectFieldFromExisting('upGrade');
    var subject = selectFieldFromExisting('upSubject');
    if (!stage || !grade || !subject) return;
    if (!Array.prototype.some.call(stage.options, function (option) { return option.value === 'kindergarten_languages'; })) {
      var kindergartenOption = document.createElement('option');
      kindergartenOption.value = 'kindergarten_languages';
      kindergartenOption.textContent = 'رياض الأطفال لغات';
      stage.appendChild(kindergartenOption);
    }
    var azharStages = [
      { value: 'azhar_primary', label: 'ابتدائي أزهري' },
      { value: 'azhar_prep', label: 'إعدادي أزهري' },
      { value: 'azhar_sec', label: 'ثانوي أزهري' }
    ];
    azharStages.forEach(function (item) {
      if (Array.prototype.some.call(stage.options, function (option) { return option.value === item.value; })) return;
      var option = document.createElement('option');
      option.value = item.value;
      option.textContent = item.label;
      stage.appendChild(option);
    });
    var subjectGroup = ensureUploadSelectAfter('upGrade', 'upSubjectGroup', 'مجموعة المنهج الأزهرى');
    var branch = ensureUploadSelectAfter('upSubject', 'upBranch', 'الفرع / التخصص');
    var subjectGroupWrapper = document.getElementById('upSubjectGroupGroup');
    var branchWrapper = document.getElementById('upBranchGroup');
    var subjectLabel = subject.parentNode && subject.parentNode.querySelector('label');
    var stageLabel = stage.parentNode && stage.parentNode.querySelector('label');
    if (subjectLabel) subjectLabel.textContent = 'المادة';
    if (stageLabel) stageLabel.textContent = 'المرحلة / النظام التعليمي';
    var gradeNames = function (stageId) {
      if (window.AZHAR_CURRICULUM && window.AZHAR_CURRICULUM.isAzharStage(stageId)) return window.AZHAR_CURRICULUM.getStage(stageId).grades.slice();
      if (typeof stagesData !== 'undefined' && stagesData[stageId] && stagesData[stageId].grades) return stagesData[stageId].grades.slice();
      if (stageId === 'bakkalorya') return ['الأول', 'الثاني', 'الثالث'];
      return [];
    };
    var subjectNames = function (stageId) {
      if (stageId === 'kindergarten_languages') return ['عربي', 'English', 'Maths'];
      if (stageId === 'bakkalorya') return ['اللغة العربية', 'اللغة الأجنبية الأولى', 'التاريخ', 'الرياضيات', 'العلوم المتكاملة', 'الفلسفة والمنطق', 'التربية الدينية', 'البرمجة والذكاء الاصطناعي', 'الأحياء', 'الكيمياء', 'الفيزياء', 'الاقتصاد', 'المحاسبة', 'الجغرافيا', 'علم النفس', 'الإحصاء'];
      if (typeof generalSubjects !== 'undefined' && generalSubjects.length) return generalSubjects.map(function (item) { return item.name; });
      return ['اللغة العربية', 'رياضيات', 'علوم', 'فيزياء', 'كيمياء', 'أحياء', 'إنجليزي', 'دراسات', 'تاريخ', 'جغرافيا', 'فلسفة ومنطق', 'تربية دينية', 'حاسب آلي', 'فنية'];
    };
    function populateAzharBranches(force) {
      if (!branch || !window.AZHAR_CURRICULUM || !window.AZHAR_CURRICULUM.isAzharStage(stage.value)) return;
      var selectedCourse = window.AZHAR_CURRICULUM.getCourse(stage.value, subject.value);
      var branches = selectedCourse ? selectedCourse.branches : [];
      var previousBranch = force ? '' : branch.value;
      setUploadSelectOptions(branch, branches, branches.length ? 'اختر الفرع / التخصص' : 'لا يوجد فرع إضافي', previousBranch);
      if (branchWrapper) branchWrapper.style.display = branches.length ? '' : 'none';
      branch.required = !!branches.length;
    }
    function populateAzharSubjects(force) {
      var curriculum = window.AZHAR_CURRICULUM;
      if (!curriculum || !curriculum.isAzharStage(stage.value) || !subjectGroup) return;
      var previousSubject = force ? '' : subject.value;
      var courses = curriculum.getCourses(stage.value, grade.value, subjectGroup.value);
      setUploadObjectOptions(subject, courses, 'اختر المادة من المنهج', previousSubject, 'id', 'name');
      populateAzharBranches(force);
    }
    function populate(force) {
      var stageId = stage.value;
      var azhar = !!(window.AZHAR_CURRICULUM && window.AZHAR_CURRICULUM.isAzharStage(stageId));
      if (subjectGroupWrapper) subjectGroupWrapper.style.display = azhar ? '' : 'none';
      if (!azhar && branchWrapper) branchWrapper.style.display = 'none';
      if (force || grade.getAttribute('data-curriculum-stage') !== stageId) {
        var previousGrade = force ? '' : grade.value;
        setUploadSelectOptions(grade, gradeNames(stageId), 'اختر الصف من المنهج', previousGrade);
        grade.setAttribute('data-curriculum-stage', stageId);
      }
      if (azhar && subjectGroup) {
        var curriculumStage = window.AZHAR_CURRICULUM.getStage(stageId);
        var previousGroup = force ? '' : subjectGroup.value;
        setUploadObjectOptions(subjectGroup, curriculumStage.groups, 'اختر مجموعة المواد', previousGroup, 'name', 'name');
        subjectGroup.setAttribute('data-curriculum-stage', stageId);
        subject.setAttribute('data-curriculum-stage', stageId);
        populateAzharSubjects(force);
      } else if (force || subject.getAttribute('data-curriculum-stage') !== stageId) {
        var previousSubject = force ? '' : subject.value;
        setUploadSelectOptions(subject, subjectNames(stageId), 'اختر المادة من المنهج', previousSubject);
        subject.setAttribute('data-curriculum-stage', stageId);
        if (subjectGroup) subjectGroup.value = '';
        if (branch) { branch.value = ''; branch.required = false; }
      }
    }
    if (stage.getAttribute('data-curriculum-bound') !== '1') {
      stage.setAttribute('data-curriculum-bound', '1');
      stage.addEventListener('change', function () { populate(true); });
    }
    if (grade.getAttribute('data-azhar-bound') !== '1') {
      grade.setAttribute('data-azhar-bound', '1');
      grade.addEventListener('change', function () { populateAzharSubjects(true); });
    }
    if (subjectGroup && subjectGroup.getAttribute('data-azhar-bound') !== '1') {
      subjectGroup.setAttribute('data-azhar-bound', '1');
      subjectGroup.addEventListener('change', function () { populateAzharSubjects(true); });
    }
    if (subject.getAttribute('data-azhar-bound') !== '1') {
      subject.setAttribute('data-azhar-bound', '1');
      subject.addEventListener('change', function () { populateAzharBranches(true); });
    }
    populate(false);
  }
  function ensureUploadForm() {
    var type = document.getElementById('upType');
    if (!type) return;
    var existingImageInput = document.getElementById('upImage');
    if (existingImageInput) {
      existingImageInput.setAttribute('multiple', 'multiple');
      existingImageInput.setAttribute('accept', 'image/*');
      var imageLabel = existingImageInput.parentNode && existingImageInput.parentNode.querySelector('label');
      if (imageLabel) imageLabel.textContent = '📷 صور صفحات المنهج (حتى 20 صورة دفعة واحدة)';
      var imageHint = existingImageInput.parentNode && existingImageInput.parentNode.querySelector('[data-multi-image-hint]');
      if (!imageHint) {
        imageHint = document.createElement('small');
        imageHint.setAttribute('data-multi-image-hint', '1');
        imageHint.style.cssText = 'display:block;margin-top:5px;color:#68756d;line-height:1.7';
        imageHint.textContent = 'حدّد حتى 20 صورة معًا من مدير الملفات. راجع المعاينة؛ ستُحفظ الصور بالترتيب بعد موافقة المالك.';
        existingImageInput.parentNode.appendChild(imageHint);
      }
      imageHint.id = 'teacherMultiImageHelp';
      imageHint.textContent = 'حدّد حتى 20 صورة معًا من مدير الملفات. راجع المعاينة؛ ستُحفظ الصور بالترتيب بعد موافقة المالك.';
      var imagePreview = existingImageInput.parentNode.querySelector('#teacherMultiImagePreview');
      if (!imagePreview) {
        imagePreview = document.createElement('div');
        imagePreview.id = 'teacherMultiImagePreview';
        imagePreview.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';
        existingImageInput.parentNode.appendChild(imagePreview);
      }
      if (existingImageInput.getAttribute('data-preview-bound') !== '1') {
        existingImageInput.setAttribute('data-preview-bound', '1');
        existingImageInput.addEventListener('change', function () {
          if (typeof window.previewCurriculumImages === 'function') window.previewCurriculumImages(existingImageInput, 'teacherMultiImageHelp', 'teacherMultiImagePreview');
        });
      }
    }
    var wanted = [
      ['lesson', 'درس / شرح'], ['explanation', 'شرح'], ['exercise', 'تدريب'],
      ['exam', 'امتحان'], ['review', 'مراجعة'], ['image', 'صورة تعليمية'], ['video', 'فيديو'], ['audio', 'تسجيل صوتي']
    ];
    if (type.getAttribute('data-teacher-options-ready') !== '1') {
      type.innerHTML = wanted.map(function (option) { return '<option value="' + option[0] + '">' + option[1] + '</option>'; }).join('');
      type.setAttribute('data-teacher-options-ready', '1');
    }
    if (!document.getElementById('upTeacherName')) {
      var content = document.getElementById('teacherUploadScreen').querySelector('.content');
      var group = document.createElement('div');
      group.className = 'form-group';
      group.innerHTML = '<label class="form-label" for="upTeacherName">اسم الأستاذ كما سيظهر للطلاب</label><input id="upTeacherName" class="form-input" maxlength="60" type="text" placeholder="اسم المعلم">';
      content.insertBefore(group, content.firstChild);
      var termGroup = document.createElement('div');
      termGroup.className = 'form-group';
      termGroup.innerHTML = '<label class="form-label" for="upTerm">الفصل الدراسي</label><select id="upTerm" class="form-input"><option value="1">الترم الأول</option><option value="2">الترم الثاني</option></select>';
      var stage = document.getElementById('upStage');
      if (stage && stage.parentElement) stage.parentElement.after(termGroup);
      var hint = document.createElement('p');
      hint.style.cssText = 'font-size:12px;color:#617568;line-height:1.8;margin:-4px 0 12px;';
      hint.textContent = 'اختر المرحلة والصف من القوائم. وعند اختيار مرحلة أزهرية، اختر مجموعة المواد والمادة والفرع أو المذهب المطابق للمنهج. ينتظر العمل موافقة المالك، ثم يظهر للطلاب في شرح الأستاذ مرتبًا حسب المرحلة والصف والمادة والفرع والترم.';
      var button = document.getElementById('upSubmitBtn');
      if (button) button.parentNode.insertBefore(hint, button);
    }
    var name = document.getElementById('upTeacherName');
    if (name && window.currentUser && name.getAttribute('data-prefilled') !== '1') {
      name.value = window.currentUser.name || '';
      name.setAttribute('data-prefilled', '1');
    }
    if (!document.getElementById('upAudio')) {
      var audioGroup = document.createElement('div');
      audioGroup.className = 'form-group';
      audioGroup.innerHTML = '<label class="form-label" for="upAudio">🔊 تسجيل صوتي للاستماع (اختياري)</label><input id="upAudio" class="form-input" type="file" accept="audio/*" style="padding:10px;">';
      var submitButton = document.getElementById('upSubmitBtn');
      if (submitButton && submitButton.parentNode) submitButton.parentNode.insertBefore(audioGroup, submitButton);
    }
    if (!document.getElementById('upPdf')) {
      var pdfGroup = document.createElement('div');
      pdfGroup.className = 'form-group';
      pdfGroup.innerHTML = '<label class="form-label" for="upPdf">📕 ملف PDF تعليمي (اختياري)</label><input id="upPdf" class="form-input" type="file" accept=".pdf,application/pdf" style="padding:10px;"><small style="display:block;margin-top:5px;color:#68756d;line-height:1.7">اختر ملف PDF لا يزيد حجمه على 10 ميجابايت. سيظهر للطلاب بعد موافقة المالك.</small>';
      var submitButton = document.getElementById('upSubmitBtn');
      if (submitButton && submitButton.parentNode) submitButton.parentNode.insertBefore(pdfGroup, submitButton);
    }
    if (!document.getElementById('upSubcategory')) {
      var subGroup = document.createElement('div');
      subGroup.className = 'form-group';
      subGroup.innerHTML = '<label class="form-label" for="upSubcategory">📂 الفئة الفرعية للدرس (اختياري)</label><input id="upSubcategory" class="form-input" list="upSubcategoryList" maxlength="60" placeholder="مثال: النحو والصرف، الجبر، المراجعة..."><datalist id="upSubcategoryList"></datalist>';
      var submitButton2 = document.getElementById('upSubmitBtn');
      if (submitButton2 && submitButton2.parentNode) submitButton2.parentNode.insertBefore(subGroup, submitButton2);
    }
    if (!document.getElementById('upTags')) {
      var tagsGroup = document.createElement('div');
      tagsGroup.className = 'form-group';
      tagsGroup.innerHTML = '<label class="form-label" for="upTags">🏷️ وسوم البحث والتصنيف (افصل بفاصلة)</label><input id="upTags" class="form-input" maxlength="200" placeholder="مثال: نحو، إعراب، مراجعة، الوحدة الأولى"><div id="upTagSuggestions" class="lt-suggest-wrap"></div>';
      var submitButton3 = document.getElementById('upSubmitBtn');
      if (submitButton3 && submitButton3.parentNode) submitButton3.parentNode.insertBefore(tagsGroup, submitButton3);
    }
    ensureUploadCurriculumSelectors();
    if (window.LessonTaxonomy && typeof window.LessonTaxonomy.bindTagSuggestions === 'function') {
      window.LessonTaxonomy.bindTagSuggestions(
        document.getElementById('upSubject'),
        document.getElementById('upTitle'),
        document.getElementById('upType'),
        document.getElementById('upSubcategory'),
        'upSubcategoryList',
        document.getElementById('upTags'),
        document.getElementById('upTagSuggestions')
      );
    }
  }

  window.submitTeacherUpload = async function () {
    if (!isTeacher()) return toast('يلزم الدخول بحساب معلم معتمد');
    var field = function (id) { var element = document.getElementById(id); return element ? element.value.trim() : ''; };
    var workType = field('upType');
    var stage = field('upStage');
    var grade = field('upGrade');
    var selectedSubject = field('upSubject');
    var subjectGroup = field('upSubjectGroup');
    var branch = field('upBranch');
    var curriculum = window.AZHAR_CURRICULUM;
    var isAzhar = !!(curriculum && curriculum.isAzharStage(stage));
    var azharCourse = isAzhar ? curriculum.getCourse(stage, selectedSubject) : null;
    var subject = azharCourse ? azharCourse.subject : selectedSubject;
    var subjectLabel = azharCourse ? azharCourse.name : subject;
    var curriculumGroup = azharCourse ? azharCourse.group : '';
    var curriculumSubgroup = azharCourse ? azharCourse.subgroup : '';
    var title = field('upTitle');
    var content = field('upContent');
    var subcategory = field('upSubcategory');
    var rawTags = field('upTags');
    var tags = window.LessonTaxonomy && typeof window.LessonTaxonomy.parseTagsInput === 'function'
      ? window.LessonTaxonomy.parseTagsInput(rawTags)
      : (rawTags ? rawTags.split(/[,،]+/).map(function (s) { return s.trim(); }).filter(Boolean) : []);
    var teacherName = field('upTeacherName') || (window.currentUser.name || '');
    var term = Number(field('upTerm') || 1);
    var imageInput = document.getElementById('upImage');
    var videoInput = document.getElementById('upVideo');
    var audioInput = document.getElementById('upAudio');
    var pdfInput = document.getElementById('upPdf');
    var imageFiles = imageInput && imageInput.files ? Array.prototype.slice.call(imageInput.files) : [];
    var videoFile = videoInput && videoInput.files && videoInput.files[0];
    var audioFile = audioInput && audioInput.files && audioInput.files[0];
    var pdfFile = pdfInput && pdfInput.files && pdfInput.files[0];
    var button = document.getElementById('upSubmitBtn');
    if (!teacherName || teacherName.length < 3 || !stage || !grade || !subject || !title) return toast('أكمل اسم الأستاذ والمرحلة والصف والمادة والعنوان');
    if (isAzhar) {
      if (!azharCourse || azharCourse.group !== subjectGroup || azharCourse.grades.length && azharCourse.grades.indexOf(grade) < 0) return toast('اختر المرحلة والصف ومجموعة المادة الصحيحة من قوائم الأزهر');
      if (azharCourse.branches.length && azharCourse.branches.indexOf(branch) < 0) return toast('اختر الفرع أو المذهب من القائمة');
    }
    if (!content && !imageFiles.length && !videoFile && !audioFile && !pdfFile) return toast('أضف شرحًا أو صورة أو فيديو أو تسجيلًا صوتيًا أو ملف PDF واحدًا على الأقل');
    if (stage === 'kindergarten_languages' && (['KG1', 'KG2'].indexOf(grade) < 0 || ['عربي', 'English', 'Maths'].indexOf(subject) < 0)) return toast('اختر KG1 أو KG2 ومادة عربي أو English أو Maths');
    if (audioFile && audioFile.size > 25 * 1024 * 1024) return toast('حجم التسجيل الصوتي يجب ألا يتجاوز 25 ميجابايت');
    if (pdfFile && !/\.pdf$/i.test(pdfFile.name || '')) return toast('اختر ملفًا بامتداد PDF');
    if (pdfFile && pdfFile.size > 10 * 1024 * 1024) return toast('حجم ملف PDF يجب ألا يتجاوز 10 ميجابايت على الخطة المجانية');
    if (imageFiles.length > 20) return toast('يمكن رفع 20 صورة كحد أقصى في العمل الواحد');
    if (imageFiles.some(function (file) { var validType = /^image\//i.test(file.type || '') || /\.(jpe?g|png|gif|webp|bmp|avif|heic|tiff?)$/i.test(file.name || ''); return !validType || file.size > 10 * 1024 * 1024; })) return toast('كل ملف يجب أن يكون صورة فعلية وألا يتجاوز 10 ميجابايت');
    if (button) { button.disabled = true; button.textContent = '⏳ جارٍ رفع العمل للمراجعة...'; }
    try {
      var imageUrls = [];
      var imageUrl = null;
      var videoUrl = null;
      var audioUrl = null;
      var pdfUrl = null;
      for (var imageIndex = 0; imageIndex < imageFiles.length; imageIndex += 1) {
        if (button) button.textContent = '⏳ رفع الصورة ' + (imageIndex + 1) + ' من ' + imageFiles.length + '...';
        var uploadedImage = await window.uploadFile(imageFiles[imageIndex], 'teacher_content', true);
        if (!uploadedImage) throw new Error('فشل رفع الصورة رقم ' + (imageIndex + 1));
        imageUrls.push(uploadedImage);
      }
      imageUrl = imageUrls[0] || null;
      if (videoFile) {
        videoUrl = await window.uploadFile(videoFile, 'teacher_content');
        if (!videoUrl) throw new Error('فشل رفع الفيديو');
      }
      if (audioFile) {
        audioUrl = await window.uploadFile(audioFile, 'teacher_content');
        if (!audioUrl) throw new Error('فشل رفع التسجيل الصوتي');
      }
      if (pdfFile) {
        pdfUrl = await window.uploadFile(pdfFile, 'teacher_content');
        if (!pdfUrl) throw new Error('فشل رفع ملف PDF. تحقق من إعدادات Cloudinary أو اتصال الإنترنت');
      }
      await db.collection('teacher_uploads').add({
        teacherId: uid(), teacherName: teacherName,
        teacherPhotoUrl: safeTeacherAvatar(window.currentUser.photo_url || window.currentUser.photoURL || ''),
        type: workType, stage: stage, grade: grade,
        subject: subject, subjectLabel: subjectLabel, curriculumGroup: curriculumGroup,
        curriculumSubgroup: curriculumSubgroup, branch: isAzhar ? branch : '',
        curriculumId: azharCourse ? azharCourse.id : '', term: term, title: title, content: content,
        subcategory: subcategory, tags: tags,
        image_url: imageUrl, image_urls: imageUrls, image_urls_json: JSON.stringify(imageUrls), image_count: imageUrls.length, video_url: videoUrl, audio_url: audioUrl, pdf_url: pdfUrl,
        pdf_name: pdfFile ? pdfFile.name : '', pdf_size: pdfFile ? pdfFile.size : 0,
        status: 'pending', createdAt: now(),
        authUid: uid()
      });
      toast('تم إرسال العمل للمالك، وسيظهر للطلاب بعد الموافقة');
      ['upTitle', 'upContent', 'upSubcategory', 'upTags'].forEach(function (id) { var element = document.getElementById(id); if (element) element.value = ''; });
      if (imageInput) {
        imageInput.value = '';
        if (typeof window.previewCurriculumImages === 'function') window.previewCurriculumImages(imageInput, 'teacherMultiImageHelp', 'teacherMultiImagePreview');
      }
      if (videoInput) videoInput.value = '';
      if (audioInput) audioInput.value = '';
      if (pdfInput) pdfInput.value = '';
      if (button) { button.disabled = false; button.textContent = '📤 إرسال العمل للمراجعة'; }
      screenBack();
    } catch (error) {
      console.error('Teacher upload failed', error);
      toast('تعذر رفع العمل: ' + (error.message || 'تحقق من الإنترنت'));
      if (button) { button.disabled = false; button.textContent = '📤 إرسال العمل للمراجعة'; }
    }
  };
  window.editMyTeacherUpload = async function (id) {
    if (!isTeacher()) return toast('يلزم الدخول بحساب معلم معتمد');
    try {
      var ref = db.collection('teacher_uploads').doc(id), snap = await ref.get();
      if (!snap.exists || (snap.data() || {}).teacherId !== uid()) return toast('لا تملك هذا العمل');
      var item = snap.data() || {}, title = window.prompt('عنوان العمل:', item.title || '');
      if (title === null) return;
      var content = window.prompt('نص الشرح:', item.content || '');
      if (content === null) return;
      var patch = { title: title.trim(), content: content, updatedAt: now(), updatedBy: uid() };
      await ref.update(patch);
      if (item.status === 'approved') await db.collection('lessons').doc(item.lessonId || ('teacher_' + id)).set({ title: patch.title, content: patch.content, updated_at: patch.updatedAt }, { merge: true });
      toast('✅ تم تعديل عملك.'); window.loadTeacherControl();
    } catch (error) { console.error(error); toast('تعذر تعديل العمل.'); }
  };
  window.deleteMyTeacherUpload = async function (id) {
    if (!isTeacher()) return toast('يلزم الدخول بحساب معلم معتمد');
    if (!window.confirm('حذف هذا العمل؟ لن تُحذف ملفات Cloudinary القديمة.')) return;
    try {
      var ref = db.collection('teacher_uploads').doc(id), snap = await ref.get(), item = snap.data() || {};
      if (!snap.exists || item.teacherId !== uid()) return toast('لا تملك هذا العمل');
      var batch = db.batch(); if (item.lessonId || item.status === 'approved') batch.delete(db.collection('lessons').doc(item.lessonId || ('teacher_' + id))); batch.delete(ref); await batch.commit();
      toast('تم حذف العمل مع إبقاء ملفاته القديمة.'); window.loadTeacherControl();
    } catch (error) { console.error(error); toast('تعذر حذف العمل.'); }
  };

  // Structured broadcast request; no teacher can create a live room directly.
  function ensureBroadcastRequestScreen() {
    if (document.getElementById('teacherLiveRequestScreen')) return;
    screen('teacherLiveRequestScreen', '📡 طلب فتح بث', 'linear-gradient(135deg,#B71C1C,#E53935)');
    var body = document.getElementById('teacherLiveRequestScreenContent');
    body.innerHTML = '<form id="teacherLiveRequestForm" class="tw-form" onsubmit="return false"><div class="form-group"><label>عنوان الحصة</label><input class="form-input" id="liveTitle" maxlength="100" placeholder="مثال: مراجعة الكسور"></div><div class="form-group"><label>المادة</label><input class="form-input" id="liveSubject" maxlength="60" placeholder="رياضيات"></div><div class="form-group"><label>المرحلة والصف</label><div style="display:flex;gap:8px"><select class="form-input" id="liveStage"><option value="primary">ابتدائي</option><option value="prep">إعدادي</option><option value="sec">ثانوي</option><option value="bakkalorya">بكالوريا</option></select><input class="form-input" id="liveGrade" maxlength="40" placeholder="الصف"></div></div><div class="form-group"><label>مدة البث (دقيقة)</label><input class="form-input" id="liveDuration" type="number" min="10" max="240" value="60"></div><div class="form-group"><label>آلية دخول الطلاب بعد موافقتك</label><select class="form-input" id="liveAccessMode"><option value="approval">المعلم يوافق على كل طالب</option><option value="open">دخول مفتوح (مع حد اختياري)</option></select></div><div class="form-group"><label>الحد الأقصى للطلاب (0 = بلا حد)</label><input class="form-input" id="liveCapacity" type="number" min="0" max="1000" value="0"></div><div style="font-size:12px;line-height:1.8;color:#607D8B;margin-bottom:12px">طلبك يصل للمالك. لن تُفتح الغرفة حتى يوافق عليه المالك ثم تبدأه من لوحة المعلم.</div><button id="liveRequestSubmit" class="btn-primary" onclick="window.submitTeacherLiveRequest()">📤 إرسال طلب البث للمالك</button></form>';
  }
  window.submitTeacherLiveRequest = async function () {
    if (!isTeacher()) return toast('يلزم حساب معلم معتمد');
    var title = document.getElementById('liveTitle').value.trim();
    var subject = document.getElementById('liveSubject').value.trim();
    var grade = document.getElementById('liveGrade').value.trim();
    var stage = document.getElementById('liveStage').value;
    var duration = Math.max(10, Math.min(240, Number(document.getElementById('liveDuration').value) || 60));
    var accessMode = document.getElementById('liveAccessMode').value === 'open' ? 'open' : 'approval';
    var capacity = Math.max(0, Math.min(1000, Number(document.getElementById('liveCapacity').value) || 0));
    if (!title || !subject || !grade) return toast('أكمل عنوان الحصة والمادة والصف');
    var button = document.getElementById('liveRequestSubmit');
    if (button) { button.disabled = true; button.textContent = '⏳ جارٍ الإرسال...'; }
    try {
      await db.collection('teacher_requests').add({
        teacherId: uid(), teacherName: window.currentUser.name, type: 'live',
        title: title, subject: subject, stage: stage, grade: grade,
        durationMinutes: duration, accessMode: accessMode, maxStudents: capacity,
        details: title + ' — ' + subject + ' — ' + grade,
        status: 'pending', createdAt: now()
      });
      toast('وصل طلب البث للمالك للموافقة');
      if (button) { button.disabled = false; button.textContent = '📤 إرسال طلب البث للمالك'; }
      screenBack();
      if (window.openTeacherControl) setTimeout(window.loadTeacherControl, 300);
    } catch (error) {
      console.error(error);
      toast('تعذر إرسال طلب البث');
      if (button) { button.disabled = false; button.textContent = '📤 إرسال طلب البث للمالك'; }
    }
  };

  function openTeacherRequestForm() {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    ensureBroadcastRequestScreen();
    enterScreen('teacherLiveRequestScreen');
  }
  window.openBroadcast = async function () {
    if (isTeacher()) return openTeacherRequestForm();
    if (isOwner()) return window.openOwnerBroadcasts();
    return window.openStudentBroadcasts();
  };
  window.openTeacherBroadcast = openTeacherRequestForm;

  function teacherLessonImageUrls(item) {
    function list(value) {
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') { try { var parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch (_) {} }
      return [];
    }
    var candidates = [list(item.image_urls), list(item.image_urls_json), list(item.imageUrls), list(item.images)];
    var urls = [];
    candidates.forEach(function (candidate) { if (candidate.length > urls.length) urls = candidate; });
    if (!urls.length && (item.image_url || item.imageUrl)) urls = [item.image_url || item.imageUrl];
    return urls.map(safeTeacherAvatar).filter(Boolean);
  }
  function renderTeacherImageAnnotations(lesson, annotations) {
    if (typeof annotations === 'string') { try { annotations = JSON.parse(annotations); } catch (_) { annotations = []; } }
    if (!Array.isArray(annotations) || !annotations.length) return '';
    var urls = teacherLessonImageUrls(lesson);
    var html = '<div style="margin-top:10px"><div class="tw-title">✍️ كتابة الطالب على صفحات الشرح</div>';
    annotations.forEach(function (page) {
      var index = Number(page && page.pageIndex);
      var src = urls[index];
      if (!src || !Array.isArray(page.strokes)) return;
      var paths = page.strokes.map(function (stroke) {
        if (!stroke || !Array.isArray(stroke.points) || !stroke.points.length) return '';
        var d = stroke.points.slice(0, 1800).map(function (point, i) {
          var x = Math.max(0, Math.min(1, Number(point && point[0]) || 0)) * 1000;
          var y = Math.max(0, Math.min(1, Number(point && point[1]) || 0)) * 1000;
          return (i ? 'L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
        }).join(' ');
        return '<path d="' + d + '" fill="none" stroke="#d32f2f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
      }).join('');
      if (!paths) return;
      html += '<figure style="margin:8px 0;padding:8px;border:1px solid #e5ece5;border-radius:10px;background:#fbfefb"><div style="position:relative;max-width:760px;margin:auto;line-height:0"><img src="' + attr(src) + '" alt="الصفحة ' + (index + 1) + ' وإجابة الطالب" style="display:block;width:100%;height:auto;border-radius:6px"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="كتابة الطالب" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">' + paths + '</svg></div><figcaption class="tw-meta" style="text-align:center">الصفحة ' + (index + 1) + '</figcaption></figure>';
    });
    return html + '</div>';
  }
  window.loadTeacherStudentAnswers = async function () {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    var panel = document.getElementById('teacherStudentAnswersPanel');
    if (!panel) return;
    panel.innerHTML = '<div class="tw-empty">⏳ جاري تحميل إجابات الطلاب...</div>';
    try {
      var lessonSnapshot = await db.collection('lessons').where('teacherId', '==', uid()).get();
      var lessonMap = Object.create(null);
      var lessonIds = [];
      lessonSnapshot.forEach(function (doc) { lessonMap[doc.id] = doc.data() || {}; lessonIds.push(doc.id); });
      if (!lessonIds.length) { panel.innerHTML = '<div class="tw-empty">لا توجد دروس منشورة مرتبطة بحسابك حتى الآن.</div>'; return; }
      var answerDocs = [];
      for (var start = 0; start < lessonIds.length; start += 10) {
        var chunk = lessonIds.slice(start, start + 10);
        var answerSnapshot = await db.collection('answers').where('lessonId', 'in', chunk).get();
        answerSnapshot.forEach(function (doc) { answerDocs.push(Object.assign({ id: doc.id }, doc.data() || {})); });
      }
      answerDocs.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      if (!answerDocs.length) { panel.innerHTML = '<div class="tw-empty">لا توجد إجابات بعد. ستظهر هنا إجابات الطلاب فور إرسالها من شرح الأستاذ.</div>'; return; }
      var html = '<div class="tw-meta">عدد الإجابات: ' + answerDocs.length + ' — افتح كل إجابة لمراجعة نص الطالب أو كتابته فوق صورة الدرس، ثم سجّل الدرجة والملاحظة.</div>';
      answerDocs.forEach(function (answer) {
        var lesson = lessonMap[answer.lessonId] || {};
        var token = String(answer.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 100) || 'answer';
        var choice = answer.answerChoice ? '<div class="tw-meta"><strong>اختيار صح/خطأ:</strong> ' + esc(answer.answerChoice) + '</div>' : '';
        var text = answer.answer ? '<div style="white-space:pre-wrap;line-height:1.8;background:#f7faf7;border-radius:8px;padding:10px;margin-top:8px">' + esc(answer.answer) + '</div>' : '<div class="tw-meta">لم يكتب إجابة نصية.</div>';
        var dateText = answer.createdAt ? new Date(answer.createdAt).toLocaleString('ar-EG') : '—';
        var savedGrade = answer.teacherGrade == null ? '' : esc(answer.teacherGrade);
        var savedFeedback = answer.teacherFeedback || '';
        html += '<details class="tw-card"><summary style="cursor:pointer"><div class="tw-title">👤 ' + esc(answer.studentName || 'طالب') + ' — ' + esc(lesson.title || 'شرح الأستاذ') + '</div><div class="tw-meta">' + esc(lesson.subject || '') + ' • ' + esc(lesson.grade || '') + ' • ' + esc(dateText) + (answer.teacherGrade == null ? ' • لم يُقيّم بعد' : ' • الدرجة: ' + savedGrade + '/10') + '</div></summary><div style="padding-top:10px">' + choice + text + renderTeacherImageAnnotations(lesson, answer.imageAnnotations) + '<div class="tw-form" style="margin-top:12px;padding:12px;background:#f7faf7;border-radius:10px"><label for="teacherAnswerGrade_' + token + '">الدرجة من 10</label><input id="teacherAnswerGrade_' + token + '" class="form-input" type="number" min="0" max="10" step="0.5" value="' + savedGrade + '" placeholder="مثال: 8"><label for="teacherAnswerFeedback_' + token + '" style="margin-top:10px">ملاحظة للطالب</label><textarea id="teacherAnswerFeedback_' + token + '" class="form-input" rows="3" maxlength="800" placeholder="اكتب ملاحظة تشجيعية أو وضّح التصحيح...">' + esc(savedFeedback) + '</textarea><button type="button" class="tw-btn teacher-answer-review-save" data-answer-id="' + attr(answer.id) + '" style="background:#2E7D32;color:#fff;margin-top:10px">💾 حفظ التقييم</button></div></div></details>';
      });
      panel.innerHTML = html;
      Array.prototype.forEach.call(panel.querySelectorAll('.teacher-answer-review-save'), function (button) {
        button.addEventListener('click', function () { window.saveTeacherAnswerReview(button.getAttribute('data-answer-id')); });
      });
    } catch (error) {
      console.error('Loading teacher answers failed', error);
      panel.innerHTML = '<div class="tw-empty">تعذر تحميل الإجابات. تحقق من اتصال الإنترنت وصلاحيات قراءة إجابات الدروس.</div>';
    }
  };
  window.openTeacherAnswersPanel = function () {
    var section = document.getElementById('teacherAnswersSection');
    if (section && section.scrollIntoView) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return window.loadTeacherStudentAnswers();
  };
  window.saveTeacherAnswerReview = async function (answerId) {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    var token = String(answerId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 100) || 'answer';
    var gradeInput = document.getElementById('teacherAnswerGrade_' + token);
    var feedbackInput = document.getElementById('teacherAnswerFeedback_' + token);
    var grade = gradeInput ? Number(gradeInput.value) : NaN;
    if (!Number.isFinite(grade) || grade < 0 || grade > 10) return toast('أدخل درجة من 0 إلى 10');
    var feedback = feedbackInput ? feedbackInput.value.trim().slice(0, 800) : '';
    try {
      await db.collection('answers').doc(answerId).update({ teacherGrade: grade, teacherFeedback: feedback, evaluatedAt: now(), evaluatedBy: uid(), evaluatorName: window.currentUser.name || 'المعلم' });
      toast('✅ تم حفظ تقييم الطالب وملاحظتك');
      window.loadTeacherStudentAnswers();
    } catch (error) {
      console.error('Saving teacher answer review failed', error);
      toast('تعذر حفظ التقييم. تحقق من صلاحيات التعديل في قاعدة البيانات.');
    }
  };

  window.openTeacherControl = function () {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    styleOnce();
    screen('teacherWorkflowScreen', '🎛️ لوحة المعلم', 'linear-gradient(135deg,#00695C,#00897B)');
    enterScreen('teacherWorkflowScreen');
    window.loadTeacherControl();
  };
  window.loadTeacherControl = async function () {
    if (!isTeacher()) return;
    styleOnce();
    var body = document.getElementById('teacherWorkflowScreenContent');
    if (!body) return;
    body.innerHTML = '<div class="tw-empty">⏳ جاري تحميل لوحة المعلم...</div>';
    try {
      var results = await Promise.all([
        db.collection('teacher_requests').where('teacherId', '==', uid()).get(),
        db.collection('broadcasts').where('teacherId', '==', uid()).get(),
        db.collection('teacher_uploads').where('teacherId', '==', uid()).get()
      ]);
      var requests = [];
      var broadcasts = [];
      var uploads = [];
      results[0].forEach(function (doc) { requests.push(Object.assign({ id: doc.id }, doc.data())); });
      results[1].forEach(function (doc) { broadcasts.push(Object.assign({ id: doc.id }, doc.data())); });
      results[2].forEach(function (doc) { uploads.push(Object.assign({ id: doc.id }, doc.data())); });
      requests.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      broadcasts.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      var html = '<div class="tw-actions"><button class="tw-btn" style="background:#1976D2;color:#fff" onclick="openTeacherUpload()">📤 رفع درس أو تدريب أو امتحان أو مراجعة</button><button class="tw-btn" style="background:#D32F2F;color:#fff" onclick="openBroadcast()">🔴 طلب بث جديد</button><button class="tw-btn" style="background:#6A1B9A;color:#fff" onclick="openTeacherAnswersPanel()">📝 متابعة إجابات الطلاب</button></div>';
      html += '<div class="tw-section">🔴 بثوثي</div>';
      var live = broadcasts.filter(function (b) { return b.status === 'live' && (!b.endAt || Date.parse(b.endAt) > Date.now()); });
      if (!live.length) html += '<div class="tw-empty">لا يوجد بث نشط الآن.</div>';
      live.forEach(function (b) {
        html += '<div class="tw-card"><div class="tw-title">' + esc(b.title) + '</div><div class="tw-meta">' + esc(b.subject) + ' • نهاية متوقعة: ' + esc(b.endAt || 'غير محددة') + '<br>دخول الطلاب: ' + (b.accessMode === 'open' ? 'مفتوح' : 'بموافقة المعلم') + ' • ' + (b.allowedStudents || []).length + (b.maxStudents ? '/' + b.maxStudents : '') + ' طالب</div><div class="tw-actions"><button class="tw-btn" style="background:#1976D2;color:#fff" onclick="openRoomFromPanel(\'' + attr(b.roomId) + '\')">🎥 دخول الغرفة</button><button class="tw-btn" style="background:#F9A825;color:#fff" onclick="openBroadcastRequests(\'' + attr(b.id) + '\')">👥 طلبات الطلاب (' + (b.pendingRequests || []).length + ')</button><button class="tw-btn" style="background:#616161;color:#fff" onclick="endTeacherBroadcast(\'' + attr(b.id) + '\')">⏹ إنهاء البث</button></div></div>';
      });
      html += '<div class="tw-section">📋 طلبات فتح البث</div>';
      var liveRequests = requests.filter(function (r) { return r.type === 'live'; });
      if (!liveRequests.length) html += '<div class="tw-empty">لم ترسل طلب بث بعد.</div>';
      liveRequests.forEach(function (r) {
        var status = r.status === 'approved' ? '✅ وافق المالك — يمكنك بدء الغرفة' : r.status === 'rejected' ? '❌ مرفوض' : r.status === 'activated' ? '🎥 تم إنشاء البث' : '⏳ ينتظر موافقة المالك';
        html += '<div class="tw-card"><div class="tw-title">' + esc(r.title || r.details) + '</div><div class="tw-meta">' + esc(r.subject) + ' • ' + esc(r.grade) + ' • ' + Number(r.durationMinutes || 60) + ' دقيقة<br>' + status + '</div>';
        if (r.status === 'approved') html += '<button class="tw-btn" style="background:#D32F2F;color:#fff" onclick="startApprovedLive(\'' + attr(r.id) + '\')">🎥 بدء البث بعد موافقة المالك</button>';
        html += '</div>';
      });
      html += '<div class="tw-section">📤 أعمالي المرفوعة</div>';
      if (!uploads.length) html += '<div class="tw-empty">لم ترفع محتوى بعد.</div>';
      uploads.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); }).forEach(function (item) {
        var status = item.status === 'approved' ? '✅ معتمد — يظهر في أيقونة شرح الأستاذ المستقلة' : item.status === 'rejected' ? '❌ مرفوض' : '⏳ عند المالك للمراجعة';
        var uploadSubject = teacherSubjectName(item);
        var uploadCurriculum = teacherCurriculumDetail(item);
        html += '<div class="tw-card"><div class="tw-title">' + esc(item.title) + '</div><div class="tw-meta">' + esc(teacherStageName(item.stage)) + ' • الصف ' + esc(item.grade) + ' • ' + esc(uploadSubject) + (uploadCurriculum ? ' • ' + esc(uploadCurriculum) : '') + ' • ' + status + '</div><div class="tw-actions"><button class="tw-btn" style="background:#1976D2;color:#fff" onclick="editMyTeacherUpload(\'' + attr(item.id) + '\')">✏️ تعديل</button><button class="tw-btn" style="background:#C62828;color:#fff" onclick="deleteMyTeacherUpload(\'' + attr(item.id) + '\')">🗑 حذف</button></div></div>';
      });
      html += '<section id="teacherAnswersSection"><div class="tw-section">📝 إجابات الطلاب وتقييمها</div><div id="teacherStudentAnswersPanel"><div class="tw-empty">اضغط زر متابعة إجابات الطلاب لتحميل الإجابات.</div></div></section>';
      body.innerHTML = html;
      window.loadTeacherStudentAnswers();
    } catch (error) {
      console.error('Teacher dashboard failed', error);
      body.innerHTML = '<div class="tw-empty">تعذر تحميل البيانات. قد تحتاج قواعد Firestore إلى إعداد صحيح.</div>';
    }
  };
  window.openRoomFromPanel = openRoom;
  window.openJitsiRoom = openRoom;
  window.startApprovedLive = async function (requestId) {
    if (!isTeacher()) return toast('هذه العملية للمعلم المعتمد فقط');
    try {
      var requestRef = db.collection('teacher_requests').doc(requestId);
      var requestDoc = await requestRef.get();
      if (!requestDoc.exists) throw new Error('لم أجد طلب البث');
      var request = requestDoc.data();
      if (request.teacherId !== uid() || request.type !== 'live' || request.status !== 'approved') throw new Error('لا يمكن بدء هذا البث قبل موافقة المالك على نفس الطلب');
      if (request.broadcastId) throw new Error('تم بدء هذا الطلب بالفعل');
      var roomId = newRoomId();
      var createdAt = new Date();
      var endAt = new Date(createdAt.getTime() + Math.max(10, Math.min(240, Number(request.durationMinutes) || 60)) * 60000);
      var broadcastRef = db.collection('broadcasts').doc();
      await broadcastRef.set({
        title: request.title || request.details || 'بث مباشر', subject: request.subject || '',
        stage: request.stage || '', grade: request.grade || '', teacherId: uid(),
        teacherName: window.currentUser.name, roomId: roomId, requestId: requestId,
        ownerApproved: true, status: 'live', accessMode: request.accessMode === 'open' ? 'open' : 'approval',
        maxStudents: Math.max(0, Number(request.maxStudents) || 0), allowedStudents: [], pendingRequests: [],
        createdAt: createdAt.toISOString(), endAt: endAt.toISOString()
      });
      await requestRef.update({ status: 'activated', broadcastId: broadcastRef.id, startedAt: createdAt.toISOString() });
      toast('تم فتح غرفة البث بعد موافقة المالك');
      openRoom(roomId);
      window.loadTeacherControl();
    } catch (error) {
      console.error('Start approved live failed', error);
      toast(error.message || 'تعذر فتح البث');
    }
  };
  window.endTeacherBroadcast = async function (broadcastId) {
    if (!isTeacher()) return toast('يلزم حساب معلم معتمد');
    if (!window.confirm('إنهاء البث داخل المنصة؟')) return;
    try {
      var ref = db.collection('broadcasts').doc(broadcastId);
      var doc = await ref.get();
      if (!doc.exists || doc.data().teacherId !== uid()) return toast('هذا البث ليس تابعًا لحسابك');
      await ref.update({ status: 'ended', endedAt: now(), endedBy: 'teacher' });
      toast('تم إنهاء البث في المنصة');
      window.loadTeacherControl();
    } catch (error) { console.error(error); toast('تعذر إنهاء البث'); }
  };

  // Owner panel: approve live requests and monitor/manage multiple active rooms.
  function ensureOwnerPanelEntry() {
    if (!isOwner()) return;
    var admin = document.getElementById('adminScreen');
    var content = admin && admin.querySelector('.content');
    if (!content) return;
    if (!document.getElementById('ownerBroadcastsEntry')) {
      var item = document.createElement('div');
      item.id = 'ownerBroadcastsEntry'; item.className = 'menu-item';
      item.innerHTML = '<span style="font-size:26px">📡</span><span style="flex:1;font-weight:700;color:#C62828">طلبات البث ومراقبة الغرف</span><span style="color:#999;font-size:24px">‹</span>';
      item.onclick = function () { window.openOwnerBroadcasts(); };
      content.insertBefore(item, content.firstChild);
    }
    if (!document.getElementById('ownerTeacherAccessEntry')) {
      var access = document.createElement('div');
      access.id = 'ownerTeacherAccessEntry'; access.className = 'menu-item';
      access.innerHTML = '<span style="font-size:26px">📱</span><span style="flex:1;font-weight:700;color:#00695C">طلبات تفعيل حسابات المعلمين</span><span style="color:#999;font-size:24px">‹</span>';
      access.onclick = function () { window.openTeacherAccessRequests(); };
      content.insertBefore(access, content.firstChild);
    }
  }
  window.openOwnerBroadcasts = async function () {
    if (!isOwner()) return toast('هذه الصفحة للمالك فقط');
    styleOnce(); screen('ownerBroadcastsScreen', '👑 إدارة البثوث', 'linear-gradient(135deg,#B71C1C,#E53935)');
    enterScreen('ownerBroadcastsScreen');
    await window.loadOwnerBroadcasts();
  };
  window.loadOwnerBroadcasts = async function () {
    if (!isOwner()) return;
    var body = document.getElementById('ownerBroadcastsScreenContent');
    if (!body) return;
    body.innerHTML = '<div class="tw-empty">⏳ جاري تحميل الطلبات والغرف...</div>';
    try {
      var all = await Promise.all([
        db.collection('teacher_requests').where('status', '==', 'pending').get(),
        db.collection('broadcasts').get()
      ]);
      var requests = []; var broadcasts = [];
      all[0].forEach(function (doc) { var request = doc.data(); if (request.type === 'live') requests.push(Object.assign({ id: doc.id }, request)); });
      all[1].forEach(function (doc) { broadcasts.push(Object.assign({ id: doc.id }, doc.data())); });
      requests.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      broadcasts.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      var html = '<div class="tw-section">⏳ طلبات فتح البث (' + requests.length + ')</div>';
      if (!requests.length) html += '<div class="tw-empty">لا توجد طلبات بث تنتظر موافقتك.</div>';
      requests.forEach(function (r) {
        html += '<div class="tw-card"><div class="tw-title">' + esc(r.title || r.details) + '</div><div class="tw-meta">👨‍🏫 ' + esc(r.teacherName) + '<br>' + esc(r.subject) + ' • ' + esc(r.stage) + ' • ' + esc(r.grade) + '<br>المدة: ' + Number(r.durationMinutes || 60) + ' دقيقة • الدخول: ' + (r.accessMode === 'open' ? 'مفتوح' : 'بموافقة المعلم') + ' • السعة: ' + (Number(r.maxStudents) || 'بلا حد') + '</div><div class="tw-actions"><button class="tw-btn" style="background:#2E7D32;color:#fff" onclick="approveLiveRequest(\'' + attr(r.id) + '\')">✅ موافقة</button><button class="tw-btn" style="background:#C62828;color:#fff" onclick="rejectLiveRequest(\'' + attr(r.id) + '\')">❌ رفض</button></div></div>';
      });
      var live = broadcasts.filter(function (b) { return b.status === 'live'; });
      html += '<div class="tw-section">🔴 الغرف المفتوحة (' + live.length + ')</div>';
      if (!live.length) html += '<div class="tw-empty">لا توجد غرف بث نشطة.</div>';
      live.forEach(function (b) {
        html += '<div class="tw-card"><div class="tw-title">' + esc(b.title) + '</div><div class="tw-meta">👨‍🏫 ' + esc(b.teacherName) + ' • ' + esc(b.subject) + '<br>الطلاب: ' + (b.allowedStudents || []).length + (b.maxStudents ? '/' + b.maxStudents : ' (مفتوح)') + '<br>نهاية المدة: ' + esc(b.endAt || 'غير محددة') + '</div><div class="tw-actions"><button class="tw-btn" style="background:#1976D2;color:#fff" onclick="openRoomFromPanel(\'' + attr(b.roomId) + '\')">👁️ مشاهدة الغرفة</button><button class="tw-btn" style="background:#C62828;color:#fff" onclick="ownerStopBroadcast(\'' + attr(b.id) + '\')">⏹ إيقاف</button><button class="tw-btn" style="background:#616161;color:#fff" onclick="ownerDeleteBroadcast(\'' + attr(b.id) + '\')">🗑 حذف السجل</button></div></div>';
      });
      body.innerHTML = html;
    } catch (error) {
      console.error('Owner broadcast panel failed', error);
      body.innerHTML = '<div class="tw-empty">تعذر تحميل غرف البث. تحقق من صلاحيات Firestore.</div>';
    }
  };
  window.approveLiveRequest = async function (id) {
    if (!isOwner()) return toast('هذه العملية للمالك فقط');
    try { await db.collection('teacher_requests').doc(id).update({ status: 'approved', approvedAt: now(), approvedBy: uid() }); toast('تمت الموافقة؛ يستطيع المعلم الآن بدء الغرفة'); await window.loadOwnerBroadcasts(); }
    catch (error) { console.error(error); toast('تعذرت الموافقة'); }
  };
  window.rejectLiveRequest = async function (id) {
    if (!isOwner()) return toast('هذه العملية للمالك فقط');
    if (!window.confirm('رفض طلب فتح البث؟')) return;
    try { await db.collection('teacher_requests').doc(id).update({ status: 'rejected', reviewedAt: now(), reviewedBy: uid() }); toast('تم رفض الطلب'); await window.loadOwnerBroadcasts(); }
    catch (error) { console.error(error); toast('تعذر تسجيل الرفض'); }
  };
  window.ownerStopBroadcast = async function (id) {
    if (!isOwner()) return toast('هذه العملية للمالك فقط');
    if (!window.confirm('إيقاف البث داخل المنصة الآن؟')) return;
    try { await db.collection('broadcasts').doc(id).update({ status: 'ended', endedAt: now(), endedBy: 'owner' }); toast('تم إيقاف البث في المنصة'); await window.loadOwnerBroadcasts(); }
    catch (error) { console.error(error); toast('تعذر إيقاف البث'); }
  };
  window.ownerDeleteBroadcast = async function (id) {
    if (!isOwner()) return toast('هذه العملية للمالك فقط');
    if (!window.confirm('حذف سجل البث نهائيًا؟')) return;
    try { await db.collection('broadcasts').doc(id).delete(); toast('تم حذف سجل البث'); await window.loadOwnerBroadcasts(); }
    catch (error) { console.error(error); toast('تعذر حذف سجل البث'); }
  };

  // Students request admission; teachers approve individual students. Open mode is an explicit teacher choice.
  window.openStudentBroadcasts = async function () {
    if (!window.currentUser || window.currentRole !== 'student') return toast('سجّل الدخول كطالب لعرض البث');
    styleOnce(); screen('studentBroadcastsScreen', '🔴 البثوث المتاحة', 'linear-gradient(135deg,#D32F2F,#E53935)');
    enterScreen('studentBroadcastsScreen');
    await window.loadStudentBroadcasts();
  };
  window.loadStudentBroadcasts = async function () {
    var body = document.getElementById('studentBroadcastsScreenContent');
    if (!body) return;
    body.innerHTML = '<div class="tw-empty">⏳ جاري البحث عن بث مباشر...</div>';
    try {
      var snap = await db.collection('broadcasts').where('status', '==', 'live').get();
      var list = [];
      snap.forEach(function (doc) {
        var item = Object.assign({ id: doc.id }, doc.data());
        var isCurrentKindergartenClass = typeof currentStage === 'undefined' || currentStage !== 'kindergarten_languages' || (item.stage === 'kindergarten_languages' && item.grade === currentGrade);
        if ((!item.endAt || Date.parse(item.endAt) > Date.now()) && isCurrentKindergartenClass) list.push(item);
      });
      list.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      if (!list.length) { body.innerHTML = '<div class="tw-empty">لا يوجد بث متاح الآن.</div>'; return; }
      body.innerHTML = '';
      list.forEach(function (b) {
        var card = document.createElement('div'); card.className = 'tw-card';
        var title = document.createElement('div'); title.className = 'tw-title'; title.textContent = b.title || 'بث مباشر';
        var meta = document.createElement('div'); meta.className = 'tw-meta';
        meta.textContent = '👨‍🏫 ' + (b.teacherName || 'المعلم') + ' • ' + (b.subject || '') + ' • ' + (b.grade || '') + ' — الحضور ' + (b.allowedStudents || []).length + (b.maxStudents ? '/' + b.maxStudents : '');
        card.appendChild(title); card.appendChild(meta);
        var uidNow = uid();
        var allowed = (b.allowedStudents || []).indexOf(uidNow) >= 0;
        var pending = (b.pendingRequests || []).indexOf(uidNow) >= 0;
        var actions = document.createElement('div'); actions.className = 'tw-actions';
        var button = document.createElement('button'); button.className = 'tw-btn'; button.style.background = allowed || b.accessMode === 'open' ? '#2E7D32' : '#1976D2'; button.style.color = '#fff';
        if (allowed) { button.textContent = '✅ دخول البث'; button.onclick = function () { window.joinTeacherBroadcast(b.id); }; }
        else if (pending) { button.textContent = '⏳ طلبك عند المعلم'; button.disabled = true; }
        else { button.textContent = b.accessMode === 'open' ? '🎥 انضمام مفتوح' : '📩 طلب الانضمام'; button.onclick = function () { window.joinTeacherBroadcast(b.id); }; }
        actions.appendChild(button); card.appendChild(actions); body.appendChild(card);
      });
    } catch (error) { console.error(error); body.innerHTML = '<div class="tw-empty">تعذر تحميل البثوث.</div>'; }
  };
  window.joinTeacherBroadcast = async function (broadcastId) {
    if (window.currentRole !== 'student' || !uid()) return toast('سجّل الدخول كطالب أولًا');
    try {
      var ref = db.collection('broadcasts').doc(broadcastId);
      var result = await db.runTransaction(async function (transaction) {
        var doc = await transaction.get(ref);
        if (!doc.exists) throw new Error('البث غير موجود');
        var b = doc.data();
        if (b.status !== 'live' || (b.endAt && Date.parse(b.endAt) <= Date.now())) throw new Error('انتهى هذا البث');
        var allowed = Array.isArray(b.allowedStudents) ? b.allowedStudents.slice() : [];
        var pending = Array.isArray(b.pendingRequests) ? b.pendingRequests.slice() : [];
        if (allowed.indexOf(uid()) >= 0) return { allowed: true, roomId: b.roomId };
        if (pending.indexOf(uid()) >= 0) return { pending: true };
        var cap = Number(b.maxStudents) || 0;
        if (cap > 0 && allowed.length + pending.length >= cap) throw new Error('اكتمل العدد المسموح به لهذا البث');
        if (b.accessMode === 'open') {
          allowed.push(uid());
          transaction.update(ref, { allowedStudents: allowed });
          return { allowed: true, roomId: b.roomId };
        }
        pending.push(uid());
        transaction.update(ref, { pendingRequests: pending });
        return { pending: true };
      });
      if (result.allowed) { toast('تم قبول دخولك'); openRoom(result.roomId); }
      else toast('أرسلنا طلبك للمعلم؛ ادخل مجددًا بعد الموافقة');
      await window.loadStudentBroadcasts();
    } catch (error) { console.error(error); toast(error.message || 'تعذر طلب الانضمام'); }
  };
  window.openBroadcastRequests = async function (broadcastId) {
    if (!isTeacher()) return toast('هذه العملية للمعلم فقط');
    var doc = await db.collection('broadcasts').doc(broadcastId).get();
    if (!doc.exists || doc.data().teacherId !== uid()) return toast('ليس لديك صلاحية إدارة هذه الغرفة');
    var data = doc.data();
    var pending = data.pendingRequests || [];
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);overflow:auto;padding:18px';
    var panel = document.createElement('div');
    panel.style.cssText = 'max-width:520px;margin:20px auto;background:#fff;border-radius:16px;padding:16px';
    var heading = document.createElement('h3'); heading.textContent = 'طلبات دخول الطلاب (' + pending.length + ')'; panel.appendChild(heading);
    if (!pending.length) { var empty = document.createElement('p'); empty.textContent = 'لا توجد طلبات معلقة'; panel.appendChild(empty); }
    for (var i = 0; i < pending.length; i++) {
      var studentId = pending[i];
      var userDoc = await db.collection('users').doc(studentId).get().catch(function () { return null; });
      var name = userDoc && userDoc.exists ? (userDoc.data().name || 'طالب') : 'طالب';
      var row = document.createElement('div'); row.className = 'tw-card';
      var label = document.createElement('span'); label.textContent = name + ' · ' + studentId;
      row.appendChild(label);
      var accept = document.createElement('button'); accept.className = 'tw-btn'; accept.style.cssText = 'background:#2E7D32;color:#fff;margin:6px'; accept.textContent = 'قبول'; accept.onclick = function (bid, sid) { return function () { window.approveBroadcastStudent(bid, sid).then(function () { box.remove(); window.openBroadcastRequests(bid); }); }; }(broadcastId, studentId);
      var reject = document.createElement('button'); reject.className = 'tw-btn'; reject.style.cssText = 'background:#C62828;color:#fff;margin:6px'; reject.textContent = 'رفض'; reject.onclick = function (bid, sid) { return function () { window.rejectBroadcastStudent(bid, sid).then(function () { box.remove(); window.openBroadcastRequests(bid); }); }; }(broadcastId, studentId);
      row.appendChild(accept); row.appendChild(reject); panel.appendChild(row);
    }
    var close = document.createElement('button'); close.className = 'tw-btn'; close.style.cssText = 'width:100%;background:#616161;color:#fff'; close.textContent = 'إغلاق'; close.onclick = function () { box.remove(); };
    panel.appendChild(close); box.appendChild(panel); document.body.appendChild(box);
  };
  window.approveBroadcastStudent = async function (broadcastId, studentId) {
    if (!isTeacher()) return toast('هذه العملية للمعلم فقط');
    try {
      var ref = db.collection('broadcasts').doc(broadcastId);
      await db.runTransaction(async function (transaction) {
        var doc = await transaction.get(ref);
        if (!doc.exists) throw new Error('الغرفة غير موجودة');
        var b = doc.data();
        if (b.teacherId !== uid() || b.status !== 'live') throw new Error('لا تملك صلاحية إدارة هذه الغرفة');
        var allowed = Array.isArray(b.allowedStudents) ? b.allowedStudents.slice() : [];
        var pending = Array.isArray(b.pendingRequests) ? b.pendingRequests.slice() : [];
        if (pending.indexOf(studentId) < 0) throw new Error('طلب الطالب لم يعد معلقًا');
        var cap = Number(b.maxStudents) || 0;
        if (cap > 0 && allowed.length >= cap) throw new Error('وصل البث إلى الحد الأقصى للطلاب');
        transaction.update(ref, { pendingRequests: pending.filter(function (id) { return id !== studentId; }), allowedStudents: allowed.indexOf(studentId) >= 0 ? allowed : allowed.concat([studentId]) });
      });
      toast('تم قبول الطالب');
    } catch (error) { console.error(error); toast(error.message || 'تعذر قبول الطالب'); }
  };
  window.rejectBroadcastStudent = async function (broadcastId, studentId) {
    if (!isTeacher()) return toast('هذه العملية للمعلم فقط');
    try {
      var ref = db.collection('broadcasts').doc(broadcastId);
      var doc = await ref.get();
      if (!doc.exists || doc.data().teacherId !== uid()) throw new Error('ليس لديك صلاحية لهذه الغرفة');
      var pending = (doc.data().pendingRequests || []).filter(function (id) { return id !== studentId; });
      await ref.update({ pendingRequests: pending });
      toast('تم رفض الطلب');
    } catch (error) { console.error(error); toast('تعذر رفض الطلب'); }
  };
  window.approveStudent = window.approveBroadcastStudent;
  window.rejectStudent = window.rejectBroadcastStudent;
  window.removeAllowedStudent = async function (broadcastId, studentId) {
    if (!isTeacher() && !isOwner()) return toast('ليس لديك صلاحية');
    try {
      var ref = db.collection('broadcasts').doc(broadcastId);
      var doc = await ref.get();
      if (!doc.exists || (!isOwner() && doc.data().teacherId !== uid())) return toast('ليس لديك صلاحية');
      await ref.update({ allowedStudents: (doc.data().allowedStudents || []).filter(function (id) { return id !== studentId; }) });
      toast('تمت إزالة الطالب');
    } catch (error) { console.error(error); toast('تعذر إزالة الطالب'); }
  };

  // Teacher activation applications are listed for the owner, but activation remains an Admin SDK/console action.
  window.openTeacherAccessRequests = async function () {
    if (!isOwner()) return toast('هذه الصفحة للمالك فقط');
    styleOnce(); screen('teacherAccessRequestsScreen', '📱 تفعيل حسابات المعلمين', 'linear-gradient(135deg,#00695C,#00897B)');
    enterScreen('teacherAccessRequestsScreen');
    var body = document.getElementById('teacherAccessRequestsScreenContent');
    body.innerHTML = '<div class="tw-empty">⏳ جاري تحميل الطلبات...</div>';
    try {
      var snap = await db.collection('teacher_access_requests').where('status', '==', 'pending').get();
      var items = []; snap.forEach(function (doc) { items.push(Object.assign({ id: doc.id }, doc.data())); });
      if (!items.length) { body.innerHTML = '<div class="tw-empty">لا توجد طلبات تفعيل معلقة.</div>'; return; }
      body.innerHTML = '<div class="tw-empty">لأمان الحساب، لا نعتمد المعلم بكتابة دور من واجهة المتصفح. بعد التحقق من صاحب الرقم، أنشئ/حدّث teacher_accounts/{UID} من Firebase Console أو خادم Admin SDK بالحالة approved. هذا يمنع الطالب من منح نفسه صلاحية.</div>';
      items.forEach(function (item) {
        var card = document.createElement('div'); card.className = 'tw-card';
        var title = document.createElement('div'); title.className = 'tw-title'; title.textContent = item.displayName || 'طلب معلم'; card.appendChild(title);
        var meta = document.createElement('div'); meta.className = 'tw-meta'; meta.textContent = 'الهاتف: ' + (item.phoneNumber || '') + ' • Auth UID: ' + (item.uid || item.id); card.appendChild(meta);
        var copy = document.createElement('button'); copy.className = 'tw-btn'; copy.style.cssText = 'background:#1976D2;color:#fff'; copy.textContent = 'نسخ UID'; copy.onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(item.uid || item.id).then(function () { toast('تم نسخ UID'); }); else window.prompt('انسخ UID', item.uid || item.id); }; card.appendChild(copy); body.appendChild(card);
      });
    } catch (error) { console.error(error); body.innerHTML = '<div class="tw-empty">تعذر قراءة الطلبات. راجع قواعد Firestore.</div>'; }
  };

  window.ensureTeacherDirectoryEntry = function () {
    var grid = document.querySelector('#homeScreen .tools-grid');
    if (!grid || document.getElementById('teacherDirectoryEntry')) return;
    var entry = document.createElement('button');
    entry.type = 'button'; entry.id = 'teacherDirectoryEntry'; entry.className = 'tool-btn';
    entry.style.fontFamily = 'inherit';
    entry.innerHTML = '<div class="tool-icon" style="background:#E0F2F1;color:#00695C">👨‍🏫</div><div class="tool-label">شرح الأستاذ</div>';
    entry.onclick = function () { window.openTeacherDirectory(); };
    grid.insertBefore(entry, grid.firstChild);
  };
  window.ensureTeacherEntry = function () {
    if (!isTeacher()) return;
    var grid = document.querySelector('#homeScreen .tools-grid');
    if (!grid) return;
    ['teacherReqBtn', 'teacherControlBtn', 'uploadBtn', 'teacherDashBtn'].forEach(function (id) { var old = document.getElementById(id); if (old) old.remove(); });
    if (!document.getElementById('teacherHubEntry')) {
      var entry = document.createElement('button'); entry.type = 'button'; entry.id = 'teacherHubEntry'; entry.className = 'tool-btn';
      entry.innerHTML = '<div class="tool-icon" style="background:#E0F2F1;color:#00695C">🎛️</div><div class="tool-label">لوحة المعلم</div>';
      entry.onclick = function () { window.openTeacherControl(); }; grid.insertBefore(entry, grid.firstChild);
    }
  };
  function ensureOwnerEntries() { ensureOwnerPanelEntry(); }
  function repairUploadScreen() { if (document.getElementById('teacherUploadScreen')) ensureUploadForm(); }
  var openUploadBeforeCurriculum = window.openTeacherUpload;
  window.openTeacherUpload = function () {
    if (!isTeacher()) return toast('يلزم الدخول بحساب معلم معتمد');
    ensureUploadForm();
    if (typeof openUploadBeforeCurriculum === 'function') return openUploadBeforeCurriculum.apply(this, arguments);
    enterScreen('teacherUploadScreen');
  };
  function initialize() {
    styleOnce(); ensureBroadcastRequestScreen(); repairUploadScreen();
    window.ensureTeacherDirectoryEntry(); window.ensureTeacherEntry(); ensureOwnerEntries();
    if (liveRefreshTimer) clearInterval(liveRefreshTimer);
    liveRefreshTimer = setInterval(function () { repairUploadScreen(); window.ensureTeacherDirectoryEntry(); window.ensureTeacherEntry(); ensureOwnerEntries(); }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize);
  else initialize();
  window.addEventListener('load', initialize);
})();
