/* Enhanced teacher answer review dashboard. Works with the existing Firestore answers collection. */
(function () {
  'use strict';
  var state = { answers: [], lessons: Object.create(null), filters: {}, drafts: Object.create(null), loading: false };
  var DRAFT_PREFIX = 'ta3lemy_teacher_answer_drafts_v1_';
  var READ_PREFIX = 'ta3lemy_seen_teacher_evaluations_v1_';
  var TEMPLATES = [
    { label: 'إجابة صحيحة وممتازة', grade: 10, text: 'إجابة صحيحة وممتازة، أحسنت.' },
    { label: 'إجابة جيدة مع ملاحظة', grade: 8, text: 'إجابة جيدة. راجع الملاحظة واستمر في المحاولة.' },
    { label: 'تحتاج مراجعة', grade: 5, text: 'راجع شرح الدرس وحاول مرة أخرى. بالتوفيق.' },
    { label: 'تشجيع دون ملاحظة', grade: 7, text: 'أقدّر اجتهادك، واصل التقدم.' }
  ];
  function db() { return window.firebase && window.firebase.firestore ? window.firebase.firestore() : null; }
  function currentUid() { return window.currentUser && window.currentUser.uid ? String(window.currentUser.uid) : ''; }
  function isTeacher() { return window.currentRole === 'teacher' && !!currentUid(); }
  function toast(text) { if (window.showToast) window.showToast(text); else console.log(text); }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function attr(value) { return esc(value).replace(/`/g, '&#96;'); }
  function parseArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') { try { var parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch (_) {} }
    return [];
  }
  function lessonImages(lesson) {
    var options = [lesson.image_urls, lesson.image_urls_json, lesson.imageUrls, lesson.images];
    var list = [];
    options.forEach(function (value) { var candidate = parseArray(value); if (candidate.length > list.length) list = candidate; });
    if (!list.length && (lesson.image_url || lesson.imageUrl)) list = [lesson.image_url || lesson.imageUrl];
    return list.map(function (url) { return String(url || '').trim(); }).filter(function (url) { return /^https:\/\//i.test(url) && !/[\s"'<>]/.test(url); });
  }
  function dateMillis(value) {
    if (!value) return NaN;
    try { if (typeof value.toDate === 'function') return value.toDate().getTime(); } catch (_) {}
    if (typeof value === 'object' && Number.isFinite(value.seconds)) return value.seconds * 1000;
    var result = Date.parse(value);
    return Number.isFinite(result) ? result : NaN;
  }
  function formatDate(value) {
    var time = dateMillis(value);
    return Number.isFinite(time) ? new Date(time).toLocaleString('ar-EG') : '—';
  }
  function readJson(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (_) { return fallback; } }
  function writeJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function draftKey() { return DRAFT_PREFIX + currentUid(); }
  function readDrafts() { state.drafts = readJson(draftKey(), Object.create(null)); }
  function persistDrafts() {
    var keys = Object.keys(state.drafts);
    if (keys.length > 250) keys.slice(0, keys.length - 250).forEach(function (key) { delete state.drafts[key]; });
    writeJson(draftKey(), state.drafts);
  }
  function getDraft(answer) {
    var draft = state.drafts[answer.id];
    return draft || { grade: answer.teacherGrade == null ? '' : String(answer.teacherGrade), feedback: answer.teacherFeedback || '', teacherAnnotations: parseArray(answer.teacherAnnotations) };
  }
  function notesMarkup(notes, answerId, pageIndex) {
    return notes.map(function (note, index) {
      if (Number(note.pageIndex) !== pageIndex) return '';
      var x = Math.max(0, Math.min(1, Number(note.x) || 0)) * 100;
      var y = Math.max(0, Math.min(1, Number(note.y) || 0)) * 100;
      return '<span class="tad-note-pin" data-note-pin style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%" title="' + attr(note.text || '') + '" aria-label="ملاحظة المعلم ' + (index + 1) + '">' + (index + 1) + '</span>';
    }).join('');
  }
  function studentStrokesMarkup(page) {
    if (!page || !Array.isArray(page.strokes)) return '';
    return page.strokes.map(function (stroke) {
      if (!stroke || !Array.isArray(stroke.points) || !stroke.points.length) return '';
      var d = stroke.points.slice(0, 1600).map(function (point, index) {
        var x = Math.max(0, Math.min(1, Number(point && point[0]) || 0)) * 1000;
        var y = Math.max(0, Math.min(1, Number(point && point[1]) || 0)) * 1000;
        return (index ? 'L ' : 'M ') + x.toFixed(1) + ' ' + y.toFixed(1);
      }).join(' ');
      return '<path d="' + d + '" fill="none" stroke="#d32f2f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
    }).join('');
  }
  function pagesMarkup(answer, lesson, notes) {
    var images = lessonImages(lesson);
    var strokes = parseArray(answer.imageAnnotations);
    if (!images.length) return '';
    var html = '<div class="tad-pages"><div class="tad-subtitle">✍️ إجابة الطالب وملاحظاتك الموضعية</div><div class="tad-hint">اضغط على موضع في الصفحة لإضافة تعليق. اضغط حفظ التقييم لحفظ التعليقات مع الدرجة.</div>';
    images.forEach(function (src, index) {
      var page = strokes.find(function (item) { return Number(item && item.pageIndex) === index; });
      var strokeSvg = studentStrokesMarkup(page);
      var pageNotes = notesMarkup(notes, answer.id, index);
      var noteText = notes.filter(function (note) { return Number(note.pageIndex) === index; }).map(function (note, noteIndex) {
        return '<div class="tad-note-row"><span class="tad-note-number">' + (noteIndex + 1) + '</span><span>' + esc(note.text || '') + '</span><button type="button" class="tad-remove-note" data-remove-note="' + noteIndex + '" data-answer-id="' + attr(answer.id) + '" data-page-index="' + index + '" aria-label="حذف الملاحظة">حذف</button></div>';
      }).join('');
      html += '<figure class="tad-page"><div class="tad-stage" data-note-stage data-answer-id="' + attr(answer.id) + '" data-page-index="' + index + '"><img loading="lazy" src="' + attr(src) + '" alt="صفحة الشرح ' + (index + 1) + '"/><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="رسم الطالب" class="tad-student-strokes">' + strokeSvg + '</svg><div class="tad-note-pins">' + pageNotes + '</div></div><figcaption>صفحة ' + (index + 1) + ' · انقر لإضافة تعليق موضعي</figcaption>' + (noteText ? '<div class="tad-notes-list">' + noteText + '</div>' : '') + '</figure>';
    });
    return html + '</div>';
  }
  function answerWithDraft(answer) {
    var draft = state.drafts[answer.id];
    if (!draft) return answer;
    return Object.assign({}, answer, { teacherGrade: draft.grade === '' ? answer.teacherGrade : draft.grade, teacherFeedback: draft.feedback == null ? answer.teacherFeedback : draft.feedback, teacherAnnotations: draft.teacherAnnotations || answer.teacherAnnotations });
  }
  function filteredAnswers() {
    var f = state.filters;
    var query = String(f.search || '').trim().toLocaleLowerCase('ar');
    return state.answers.filter(function (raw) {
      var answer = answerWithDraft(raw), lesson = state.lessons[raw.lessonId] || {};
      var hasGrade = answer.teacherGrade !== null && answer.teacherGrade !== undefined && answer.teacherGrade !== '';
      if (f.status === 'pending' && hasGrade) return false;
      if (f.status === 'graded' && !hasGrade) return false;
      if (f.subject && String(lesson.subject || '') !== f.subject) return false;
      if (f.grade && String(lesson.grade || '') !== f.grade) return false;
      if (f.lesson && raw.lessonId !== f.lesson) return false;
      if (query && ![answer.studentName, answer.studentId, lesson.title, lesson.subject].some(function (x) { return String(x || '').toLocaleLowerCase('ar').indexOf(query) >= 0; })) return false;
      return true;
    }).sort(function (a, b) { return dateMillis(b.createdAt) - dateMillis(a.createdAt); });
  }
  function statsMarkup(answers) {
    var pending = 0, graded = 0, scoreSum = 0, scoreCount = 0, durations = [];
    answers.forEach(function (raw) {
      var answer = answerWithDraft(raw);
      if (answer.teacherGrade === null || answer.teacherGrade === undefined || answer.teacherGrade === '') pending++;
      else {
        graded++;
        var grade = Number(answer.teacherGrade);
        if (Number.isFinite(grade)) { scoreSum += grade; scoreCount++; }
        var diff = dateMillis(answer.evaluatedAt) - dateMillis(answer.createdAt);
        if (Number.isFinite(diff) && diff >= 0) durations.push(diff);
      }
    });
    var pct = answers.length ? Math.round(graded * 100 / answers.length) : 0;
    var avgDuration = durations.length ? durations.reduce(function (a, b) { return a + b; }, 0) / durations.length : NaN;
    var avgLabel = Number.isFinite(avgDuration) ? (avgDuration < 3600000 ? Math.max(1, Math.round(avgDuration / 60000)) + ' دقيقة' : (avgDuration / 3600000).toFixed(1) + ' ساعة') : '—';
    var avgScore = scoreCount ? (scoreSum / scoreCount).toFixed(1) + '/10' : '—';
    return '<div class="tad-kpis"><div class="tad-kpi"><b>' + answers.length + '</b><span>إجابة ضمن النتائج</span></div><div class="tad-kpi tad-pending"><b>' + pending + '</b><span>بانتظار التقييم</span></div><div class="tad-kpi tad-graded"><b>' + graded + ' · ' + pct + '%</b><span>اكتمل تصحيحها</span></div><div class="tad-kpi"><b>' + avgLabel + '</b><span>متوسط زمن المراجعة</span></div><div class="tad-kpi"><b>' + avgScore + '</b><span>متوسط الدرجة</span></div></div>';
  }
  function lessonSummaryMarkup(answers) {
    var groups = Object.create(null);
    answers.forEach(function (raw) {
      var lesson = state.lessons[raw.lessonId] || {}, key = raw.lessonId;
      if (!groups[key]) groups[key] = { lesson: lesson, total: 0, graded: 0, bins: [0, 0, 0, 0] };
      var group = groups[key], answer = answerWithDraft(raw); group.total++;
      if (answer.teacherGrade !== null && answer.teacherGrade !== undefined && answer.teacherGrade !== '') {
        group.graded++;
        var grade = Number(answer.teacherGrade);
        if (Number.isFinite(grade)) group.bins[grade >= 9 ? 0 : grade >= 7 ? 1 : grade >= 5 ? 2 : 3]++;
      }
    });
    var keys = Object.keys(groups);
    if (!keys.length) return '';
    return '<details class="tad-summary"><summary>ملخص أداء الدروس وتوزيع الدرجات</summary><div class="tad-summary-list">' + keys.map(function (key) {
      var g = groups[key], pct = g.total ? Math.round(g.graded * 100 / g.total) : 0;
      return '<div class="tad-lesson-summary"><b>' + esc(g.lesson.title || 'درس') + '</b><span>الإجابات المرسلة: ' + g.total + ' · اكتمل تصحيح ' + pct + '% (' + g.graded + '/' + g.total + ')</span><span>توزيع الدرجات: 9–10: ' + g.bins[0] + ' · 7–8.5: ' + g.bins[1] + ' · 5–6.5: ' + g.bins[2] + ' · أقل من 5: ' + g.bins[3] + '</span></div>';
    }).join('') + '</div></details>';
  }
  function templatesMarkup(answerId) {
    return '<div class="tad-templates"><span>قوالب سريعة:</span>' + TEMPLATES.map(function (item, index) {
      return '<button type="button" class="tad-template" data-template="' + index + '" data-answer-id="' + attr(answerId) + '">' + esc(item.label) + '</button>';
    }).join('') + '</div>';
  }
  function answerCard(raw, index, total) {
    var answer = answerWithDraft(raw), lesson = state.lessons[raw.lessonId] || {};
    var token = String(raw.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 100) || 'answer';
    var hasGrade = answer.teacherGrade !== null && answer.teacherGrade !== undefined && answer.teacherGrade !== '';
    var grade = hasGrade ? Number(answer.teacherGrade) : '';
    var choice = answer.answerChoice ? '<div class="tad-answer-choice"><b>اختيار الطالب:</b> ' + esc(answer.answerChoice) + '</div>' : '';
    var text = answer.answer ? '<div class="tad-answer-text">' + esc(answer.answer) + '</div>' : '<div class="tad-muted">لا توجد إجابة نصية.</div>';
    var notes = parseArray(answer.teacherAnnotations);
    var nav = '<div class="tad-nav"><button type="button" data-nav="prev" data-answer-id="' + attr(raw.id) + '" ' + (index === 0 ? 'disabled' : '') + '>← السابقة</button><span>' + (index + 1) + ' من ' + total + '</span><button type="button" data-nav="next" data-answer-id="' + attr(raw.id) + '" ' + (index === total - 1 ? 'disabled' : '') + '>التالية →</button></div>';
    return '<article class="tad-card" data-answer-card data-answer-id="' + attr(raw.id) + '"><details><summary><div class="tad-title">' + esc(answer.studentName || 'طالب') + ' — ' + esc(lesson.title || 'شرح الأستاذ') + '</div><div class="tad-meta">' + esc(lesson.subject || '') + ' · ' + esc(lesson.grade || '') + ' · ' + esc(formatDate(answer.createdAt)) + (hasGrade ? ' · الدرجة ' + esc(grade) + '/10' : ' · بانتظار التقييم') + '</div></summary><div class="tad-body">' + choice + text + pagesMarkup(answer, lesson, notes) + '<div class="tad-review"><label for="tadGrade_' + token + '">الدرجة من 0 إلى 10</label><input id="tadGrade_' + token + '" class="tad-grade" type="number" min="0" max="10" step="0.5" value="' + esc(grade) + '" inputmode="decimal" placeholder="مثال: 8"><label for="tadFeedback_' + token + '">ملاحظة للطالب</label><textarea id="tadFeedback_' + token + '" class="tad-feedback" maxlength="800" rows="3" placeholder="اكتب ملاحظة أو استخدم قالبًا جاهزًا">' + esc(answer.teacherFeedback || '') + '</textarea>' + templatesMarkup(raw.id) + '<div class="tad-save-row"><span class="tad-draft-status" aria-live="polite">المسودة تحفظ تلقائيًا على هذا الجهاز</span><button type="button" class="tad-save" data-save-answer="' + attr(raw.id) + '">💾 حفظ التقييم</button></div></div>' + nav + '</div></details></article>';
  }
  function uniqueValues(key, list) {
    return Array.from(new Set(list.map(function (answer) { return String((state.lessons[answer.lessonId] || {})[key] || ''); }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
  }
  function selectOptions(items, selected, emptyLabel) {
    return '<option value="">' + emptyLabel + '</option>' + items.map(function (item) { return '<option value="' + attr(item.value) + '" ' + (item.value === selected ? 'selected' : '') + '>' + esc(item.label) + '</option>'; }).join('');
  }
  function filtersMarkup(answers) {
    var lessons = Object.keys(state.lessons).map(function (id) { var lesson = state.lessons[id]; return { value: id, label: lesson.title || 'درس' }; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'ar'); });
    return '<div class="tad-filters"><label>المادة<select data-filter="subject">' + selectOptions(uniqueValues('subject', answers).map(function (x) { return { value: x, label: x }; }), state.filters.subject || '', 'كل المواد') + '</select></label><label>الصف<select data-filter="grade">' + selectOptions(uniqueValues('grade', answers).map(function (x) { return { value: x, label: x }; }), state.filters.grade || '', 'كل الصفوف') + '</select></label><label>الدرس<select data-filter="lesson">' + selectOptions(lessons, state.filters.lesson || '', 'كل الدروس') + '</select></label><label>الحالة<select data-filter="status"><option value="all" ' + (!state.filters.status || state.filters.status === 'all' ? 'selected' : '') + '>كل الإجابات</option><option value="pending" ' + (state.filters.status === 'pending' ? 'selected' : '') + '>بانتظار التقييم</option><option value="graded" ' + (state.filters.status === 'graded' ? 'selected' : '') + '>تم تقييمها</option></select></label><label class="tad-search-label">بحث عن طالب أو درس<input type="search" data-filter="search" value="' + attr(state.filters.search || '') + '" placeholder="اكتب اسم الطالب أو عنوان الدرس"></label><button type="button" class="tad-clear" data-clear-filters>مسح الفلاتر</button></div>';
  }
  function filteredForExport() { return filteredAnswers(); }
  function safeCsvCell(value) {
    var text = String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').trim();
    if (/^[=+\-@\t]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function exportCsv() {
    var answers = filteredForExport();
    if (!answers.length) return toast('لا توجد إجابات لتصديرها بعد تطبيق الفلاتر.');
    var rows = [['اسم الطالب', 'معرّف الطالب', 'الدرس', 'المادة', 'الصف', 'الإجابة النصية', 'اختيار صح/خطأ', 'تاريخ الإرسال', 'الدرجة من 10', 'ملاحظة المعلم', 'تاريخ التقييم']];
    answers.forEach(function (raw) {
      var a = answerWithDraft(raw), l = state.lessons[raw.lessonId] || {};
      rows.push([a.studentName, a.studentId, l.title, l.subject, l.grade, a.answer, a.answerChoice, formatDate(a.createdAt), a.teacherGrade, a.teacherFeedback, formatDate(a.evaluatedAt)]);
    });
    var csv = '\ufeff' + rows.map(function (row) { return row.map(safeCsvCell).join(','); }).join('\r\n');
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'إجابات_الطلاب_' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    } catch (error) { console.error('CSV export failed', error); toast('تعذر إنشاء ملف التصدير على هذا الجهاز.'); }
  }
  function render() {
    var panel = document.getElementById('teacherStudentAnswersPanel');
    if (!panel) return;
    var activeFilter = panel.contains(document.activeElement) && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-filter') : null;
    var activeStart = activeFilter && typeof document.activeElement.selectionStart === 'number' ? document.activeElement.selectionStart : null;
    var answers = filteredAnswers();
    var html = '<div class="tad-toolbar"><div><b>متابعة الإجابات والتقييم</b><small>ابحث، صفِّ النتائج، ثم راجع بطاقة واحدة أو تنقّل بينها.</small></div><button type="button" class="tad-export" data-export>⬇️ تصدير CSV</button></div>';
    html += filtersMarkup(state.answers) + statsMarkup(answers) + lessonSummaryMarkup(answers);
    if (!state.answers.length) html += '<div class="tw-empty">لا توجد إجابات بعد. ستظهر هنا كل إجابة تخص الدروس المنشورة بحسابك.</div>';
    else if (!answers.length) html += '<div class="tw-empty">لا توجد نتائج مطابقة للفلاتر. جرّب مسح الفلاتر.</div>';
    else html += '<div class="tad-results">' + answers.map(function (answer, index) { return answerCard(answer, index, answers.length); }).join('') + '</div>';
    panel.innerHTML = html;
    bind(panel);
    if (activeFilter) {
      var restored = panel.querySelector('[data-filter="' + activeFilter + '"]');
      if (restored) { restored.focus(); if (activeStart !== null && restored.setSelectionRange) restored.setSelectionRange(activeStart, activeStart); }
    }
  }
  function saveDraftFromCard(answerId, card) {
    var grade = card.querySelector('.tad-grade'), feedback = card.querySelector('.tad-feedback');
    var raw = state.answers.find(function (item) { return item.id === answerId; });
    if (!raw) return;
    state.drafts[answerId] = { grade: grade ? grade.value : '', feedback: feedback ? feedback.value : '', teacherAnnotations: parseArray(raw.teacherAnnotations) };
    persistDrafts();
    var status = card.querySelector('.tad-draft-status');
    if (status) status.textContent = '✓ حُفظت المسودة على هذا الجهاز';
  }
  function escapeSelector(value) {
    var text = String(value);
    return window.CSS && typeof window.CSS.escape === 'function' ? window.CSS.escape(text) : text.replace(/[^A-Za-z0-9_-]/g, '\\$&');
  }
  function updateNotes(answerId, notes, card) {
    var raw = state.answers.find(function (item) { return item.id === answerId; });
    if (!raw) return;
    raw.teacherAnnotations = notes.slice();
    var grade = card.querySelector('.tad-grade'), feedback = card.querySelector('.tad-feedback');
    state.drafts[answerId] = { grade: grade ? grade.value : '', feedback: feedback ? feedback.value : '', teacherAnnotations: notes.slice() };
    persistDrafts(); render();
    var target = document.querySelector('.tad-card[data-answer-id="' + escapeSelector(answerId) + '"] details');
    if (target) target.open = true;
  }
  function bind(panel) {
    Array.prototype.forEach.call(panel.querySelectorAll('[data-filter]'), function (control) {
      control.addEventListener(control.tagName === 'INPUT' ? 'input' : 'change', function () { state.filters[control.getAttribute('data-filter')] = control.value; render(); });
    });
    var clear = panel.querySelector('[data-clear-filters]');
    if (clear) clear.addEventListener('click', function () { state.filters = { status: 'all' }; render(); });
    var exportButton = panel.querySelector('[data-export]'); if (exportButton) exportButton.addEventListener('click', exportCsv);
    Array.prototype.forEach.call(panel.querySelectorAll('.tad-grade,.tad-feedback'), function (input) {
      input.addEventListener('input', function () { var card = input.closest('[data-answer-card]'); if (card) saveDraftFromCard(card.getAttribute('data-answer-id'), card); });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-template]'), function (button) {
      button.addEventListener('click', function () {
        var index = Number(button.getAttribute('data-template')), template = TEMPLATES[index], card = button.closest('[data-answer-card]');
        if (!template || !card) return;
        card.querySelector('.tad-grade').value = template.grade; card.querySelector('.tad-feedback').value = template.text; saveDraftFromCard(button.getAttribute('data-answer-id'), card);
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-save-answer]'), function (button) { button.addEventListener('click', function () { save(button.getAttribute('data-save-answer')); }); });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-nav]'), function (button) {
      button.addEventListener('click', function () {
        var cards = Array.prototype.slice.call(panel.querySelectorAll('[data-answer-card]')), index = cards.findIndex(function (card) { return card.getAttribute('data-answer-id') === button.getAttribute('data-answer-id'); });
        var next = cards[index + (button.getAttribute('data-nav') === 'next' ? 1 : -1)];
        if (next) { next.querySelector('details').open = true; next.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-note-stage]'), function (stage) {
      stage.addEventListener('click', function (event) {
        if (event.target && event.target.closest && event.target.closest('[data-note-pin]')) return;
        var answerId = stage.getAttribute('data-answer-id'), card = stage.closest('[data-answer-card]'), note = window.prompt('اكتب ملاحظة قصيرة لهذا الموضع (حتى 300 حرف):');
        if (!note || !note.trim() || !card) return;
        note = note.trim().slice(0, 300);
        var rect = stage.getBoundingClientRect(), x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        var raw = state.answers.find(function (item) { return item.id === answerId; }); if (!raw) return;
        var notes = parseArray(raw.teacherAnnotations).concat([{ pageIndex: Number(stage.getAttribute('data-page-index')), x: x, y: y, text: note }]); updateNotes(answerId, notes, card);
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-remove-note]'), function (button) {
      button.addEventListener('click', function () {
        var card = button.closest('[data-answer-card]'), raw = state.answers.find(function (item) { return item.id === button.getAttribute('data-answer-id'); });
        if (!raw || !card) return;
        var page = Number(button.getAttribute('data-page-index')), removeIndex = Number(button.getAttribute('data-remove-note')), seen = 0;
        var notes = parseArray(raw.teacherAnnotations).filter(function (note) { if (Number(note.pageIndex) !== page) return true; if (seen++ === removeIndex) return false; return true; });
        updateNotes(raw.id, notes, card);
      });
    });
  }
  async function load() {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    var panel = document.getElementById('teacherStudentAnswersPanel');
    if (!panel) return;
    panel.innerHTML = '<div class="tw-empty">⏳ جاري تحميل إجابات الطلاب...</div>';
    if (state.loading) return; state.loading = true;
    try {
      var firestore = db(); if (!firestore) throw new Error('Firestore unavailable');
      readDrafts();
      var lessonSnapshot = await firestore.collection('lessons').where('teacherId', '==', currentUid()).get();
      state.lessons = Object.create(null); state.answers = [];
      var lessonIds = [];
      lessonSnapshot.forEach(function (doc) { state.lessons[doc.id] = doc.data() || {}; lessonIds.push(doc.id); });
      for (var start = 0; start < lessonIds.length; start += 10) {
        var snapshot = await firestore.collection('answers').where('lessonId', 'in', lessonIds.slice(start, start + 10)).get();
        snapshot.forEach(function (doc) { state.answers.push(Object.assign({ id: doc.id }, doc.data() || {})); });
      }
      state.answers.sort(function (a, b) { return dateMillis(b.createdAt) - dateMillis(a.createdAt); });
      if (!state.filters.status) state.filters.status = 'all';
      render();
    } catch (error) {
      console.error('Loading teacher answers failed', error);
      panel.innerHTML = '<div class="tw-empty">تعذر تحميل الإجابات. تحقق من الاتصال وصلاحيات قراءة إجابات الدروس.</div>';
    } finally { state.loading = false; }
  }
  async function save(answerId) {
    if (!isTeacher()) return toast('دخول المعلم المعتمد مطلوب');
    var card = document.querySelector('.tad-card[data-answer-id="' + escapeSelector(answerId) + '"]');
    if (!card) return;
    var gradeInput = card.querySelector('.tad-grade'), feedbackInput = card.querySelector('.tad-feedback');
    var grade = gradeInput ? Number(gradeInput.value) : NaN;
    if (!Number.isFinite(grade) || grade < 0 || grade > 10) return toast('أدخل درجة من 0 إلى 10');
    var feedback = feedbackInput ? feedbackInput.value.trim().slice(0, 800) : '';
    var raw = state.answers.find(function (item) { return item.id === answerId; }); if (!raw) return;
    var now = new Date().toISOString();
    try {
      await db().collection('answers').doc(answerId).update({ teacherGrade: grade, teacherFeedback: feedback, teacherAnnotations: parseArray(raw.teacherAnnotations), evaluatedAt: now, evaluatedBy: currentUid(), evaluatorName: window.currentUser.name || 'المعلم', evaluationNoticeRead: false, evaluationNoticeAt: now });
      raw.teacherGrade = grade; raw.teacherFeedback = feedback; raw.evaluatedAt = now; raw.evaluationNoticeRead = false; raw.teacherAnnotations = parseArray(raw.teacherAnnotations);
      delete state.drafts[answerId]; persistDrafts(); toast('✅ تم حفظ التقييم والملاحظات وإشعار الطالب'); render();
    } catch (error) { console.error('Saving teacher answer review failed', error); toast('تعذر حفظ التقييم. تحقق من صلاحيات التعديل في قاعدة البيانات.'); }
  }
  function installStyles() {
    if (document.getElementById('teacherAnswerDashboardStyles')) return;
    var style = document.createElement('style'); style.id = 'teacherAnswerDashboardStyles';
    style.textContent = '.tad-toolbar{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:12px 0;flex-wrap:wrap}.tad-toolbar small{display:block;color:#68766c;margin-top:4px}.tad-export,.tad-clear,.tad-template,.tad-nav button,.tad-remove-note{font:inherit;cursor:pointer;border:1px solid #d5e2d7;border-radius:9px;background:#fff;padding:9px 12px}.tad-export,.tad-save{background:#176b45;color:#fff;border:0}.tad-filters{display:grid;grid-template-columns:repeat(4,minmax(125px,1fr));gap:9px;background:#f4f8f4;border-radius:12px;padding:12px;margin:10px 0}.tad-filters label,.tad-review label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700;color:#36523d}.tad-filters input,.tad-filters select,.tad-review input,.tad-review textarea{font:inherit;border:1px solid #ccd9ce;border-radius:8px;padding:10px;min-height:42px;background:#fff;color:#1c2c20}.tad-search-label{grid-column:span 2}.tad-kpis{display:grid;grid-template-columns:repeat(5,minmax(105px,1fr));gap:8px;margin:12px 0}.tad-kpi{background:#eaf3ed;border-radius:11px;padding:12px;text-align:center;min-height:72px}.tad-kpi b{display:block;font-size:20px;color:#176b45}.tad-kpi span{font-size:12px;color:#536458}.tad-pending{background:#fff6df}.tad-pending b{color:#9b6200}.tad-graded{background:#e8f5e9}.tad-summary{background:#fff;border:1px solid #d8e3da;border-radius:11px;padding:11px;margin-bottom:12px}.tad-summary summary{cursor:pointer;font-weight:700}.tad-summary-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:10px}.tad-lesson-summary{display:flex;flex-direction:column;gap:5px;background:#f7faf7;padding:10px;border-radius:9px;font-size:12px}.tad-results{display:grid;gap:11px}.tad-card{background:#fff;border:1px solid #d9e4dc;border-radius:13px;padding:12px;box-shadow:0 2px 8px #18351f0b;scroll-margin-top:16px}.tad-card summary{cursor:pointer;list-style:none}.tad-card summary::-webkit-details-marker{display:none}.tad-title{font-weight:800;color:#173d2a}.tad-meta,.tad-muted{font-size:12px;color:#65736a;margin-top:5px}.tad-body{padding-top:12px}.tad-answer-choice{padding:10px;background:#eaf4ff;border-radius:9px;margin:7px 0}.tad-answer-text{white-space:pre-wrap;line-height:1.8;background:#f7faf7;border-radius:8px;padding:10px;margin:8px 0}.tad-pages{margin:12px 0}.tad-subtitle{font-weight:800;color:#245b35}.tad-hint{font-size:12px;color:#68766c;margin:5px 0}.tad-page{margin:8px 0;padding:8px;border:1px solid #e1e9e2;border-radius:10px;background:#fbfefb}.tad-stage{position:relative;max-width:760px;margin:auto;line-height:0;cursor:crosshair;touch-action:manipulation}.tad-stage img{display:block;width:100%;height:auto;border-radius:6px}.tad-student-strokes{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.tad-note-pins{position:absolute;inset:0;pointer-events:none}.tad-note-pin{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;background:#1565c0;color:#fff;display:flex;align-items:center;justify-content:center;font:bold 13px sans-serif;border:2px solid #fff;box-shadow:0 2px 6px #0005}.tad-page figcaption{font-size:12px;color:#65736a;text-align:center;margin-top:7px}.tad-notes-list{display:grid;gap:5px;margin-top:8px}.tad-note-row{display:flex;align-items:center;gap:8px;font-size:13px;background:#eaf3ff;border-radius:8px;padding:7px}.tad-note-number{background:#1565c0;color:#fff;border-radius:50%;width:21px;height:21px;text-align:center;line-height:21px;flex:none}.tad-note-row span:nth-child(2){flex:1;white-space:pre-wrap}.tad-remove-note{padding:4px 8px;color:#9f2f2f}.tad-review{display:grid;gap:7px;background:#f5faf6;border:1px solid #d9e8dc;padding:12px;border-radius:11px;margin-top:12px}.tad-review .tad-grade{max-width:180px}.tad-templates{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px}.tad-templates>span{font-size:12px;color:#647268}.tad-template{font-size:12px;padding:7px 9px}.tad-save-row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.tad-draft-status{font-size:11px;color:#5c735f}.tad-save{font:inherit;cursor:pointer;border-radius:9px;padding:11px 16px;min-height:44px}.tad-nav{display:flex;justify-content:space-between;align-items:center;gap:9px;margin-top:12px}.tad-nav button{min-height:42px}.tad-nav button:disabled{opacity:.45;cursor:not-allowed}.tad-notice{background:#fff8df;border:1px solid #f0d27a;color:#604d0a;border-radius:12px;padding:13px;margin:0 0 14px}.tad-notice-card{background:#fff;border-radius:9px;padding:10px;margin-top:8px}.tad-notice-card p{white-space:pre-wrap;margin:6px 0}.tad-notice-card button{font:inherit;border:0;border-radius:8px;background:#176b45;color:#fff;padding:8px 12px;cursor:pointer}@media(max-width:720px){.tad-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.tad-search-label{grid-column:span 2}.tad-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.tad-kpi:last-child{grid-column:span 2}.tad-save-row{align-items:stretch;flex-direction:column}.tad-save{width:100%}.tad-nav button{flex:1}.tad-template{flex:1 1 45%}}@media(max-width:380px){.tad-filters{grid-template-columns:1fr}.tad-search-label{grid-column:auto}.tad-toolbar{align-items:stretch}.tad-export{width:100%}}';
    document.head.appendChild(style);
  }
  async function loadStudentNotices() {
    var box = document.getElementById('studentEvaluationNotifications');
    if (!box) return;
    if (window.currentRole !== 'student' || !currentUid()) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = '<div class="tad-notice">⏳ جارٍ التحقق من تقييمات المعلم الجديدة...</div>';
    try {
      var snapshot = await db().collection('answers').where('studentId', '==', currentUid()).get();
      var locallyRead = readJson(READ_PREFIX + currentUid(), []);
      var notices = [];
      snapshot.forEach(function (doc) { var answer = doc.data() || {}; if (answer.teacherGrade != null && answer.evaluationNoticeRead === false && locallyRead.indexOf(doc.id) < 0) notices.push(Object.assign({ id: doc.id }, answer)); });
      notices.sort(function (a, b) { return dateMillis(b.evaluationNoticeAt || b.evaluatedAt) - dateMillis(a.evaluationNoticeAt || a.evaluatedAt); });
      if (!notices.length) { box.hidden = true; box.innerHTML = ''; return; }
      box.innerHTML = '<div class="tad-notice"><b>🔔 لديك ' + notices.length + ' تقييم جديد من المعلم</b>' + notices.slice(0, 15).map(function (answer) { return '<div class="tad-notice-card"><b>الدرجة: ' + esc(answer.teacherGrade) + '/10 · ' + esc(formatDate(answer.evaluationNoticeAt || answer.evaluatedAt)) + '</b>' + (answer.teacherFeedback ? '<p>' + esc(answer.teacherFeedback) + '</p>' : '<p>راجع المعلم إجابتك.</p>') + '<button type="button" data-mark-notice="' + attr(answer.id) + '">تمت المشاهدة</button></div>'; }).join('') + '</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-mark-notice]'), function (button) { button.addEventListener('click', function () { markNoticeRead(button.getAttribute('data-mark-notice')); }); });
    } catch (error) { console.warn('Unable to load student evaluation notices', error); box.hidden = true; }
  }
  async function markNoticeRead(answerId) {
    var key = READ_PREFIX + currentUid(), locallyRead = readJson(key, []);
    if (locallyRead.indexOf(answerId) < 0) locallyRead.push(answerId); writeJson(key, locallyRead);
    try { await db().collection('answers').doc(answerId).update({ evaluationNoticeRead: true }); } catch (error) { console.warn('Notice read state remains local on this device', error); }
    loadStudentNotices();
  }
  function addStyles() { try { installStyles(); } catch (error) { console.warn('Teacher answer dashboard styles unavailable', error); } }
  window.TeacherAnswerDashboard = { load: load, save: save, render: render, loadStudentNotices: loadStudentNotices, markNoticeRead: markNoticeRead, filteredAnswers: filteredAnswers, safeCsvCell: safeCsvCell, dateMillis: dateMillis };
  addStyles();
})();
