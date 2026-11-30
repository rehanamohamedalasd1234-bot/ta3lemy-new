/* مُنظّم المذاكرة ومؤقت التركيز Pomodoro — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var STATS_KEY = 'ta3lemy_study_stats_v1';
  var SCHEDULE_KEY = 'ta3lemy_study_schedule_v1';

  var DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var STAGE_PRESETS = {
    general: ['اللغة العربية', 'الرياضيات', 'اللغة الإنجليزية', 'العلوم', 'الدراسات الاجتماعية', 'التربية الدينية'],
    secondary: ['اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'الفيزياء', 'الكيمياء', 'الأحياء / التاريخ'],
    azhar: ['القرآن الكريم', 'الفقه', 'التوحيد والتفسير', 'الحديث والسيرة', 'النحو والصرف', 'اللغة الإنجليزية']
  };

  var activeTab = 'pomodoro';
  var selectedDay = DAYS[0];
  var presetFocusMins = 25;
  var presetBreakMins = 5;
  var phase = 'focus'; // focus | break
  var remainingSec = 25 * 60;
  var running = false;
  var intervalId = null;
  var currentSubject = 'اللغة العربية';

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function yesterdayStr() {
    var d = new Date(Date.now() - 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function loadStats() {
    try {
      var s = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      if (s.todayDate !== todayStr()) {
        s.todayMinutes = 0;
        s.todayDate = todayStr();
      }
      return s;
    } catch (_) {
      return { streak: 0, lastDay: '', totalSessions: 0, totalMinutes: 0, todayMinutes: 0, todayDate: todayStr(), bySubject: {} };
    }
  }

  function saveStats(s) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (_) {}
    if (typeof window.refreshStudyHubBadges === 'function') window.refreshStudyHubBadges();
  }

  window.getTa3lemyStudyStreak = function () {
    var s = loadStats();
    if (s.lastDay === todayStr() || s.lastDay === yesterdayStr()) return Number(s.streak || 0);
    return 0;
  };

  function recordCompletedSession(mins, subj) {
    var s = loadStats();
    var today = todayStr();
    var yest = yesterdayStr();
    if (s.lastDay !== today) {
      s.streak = s.lastDay === yest ? Number(s.streak || 0) + 1 : 1;
      s.lastDay = today;
    }
    s.totalSessions = Number(s.totalSessions || 0) + 1;
    s.totalMinutes = Number(s.totalMinutes || 0) + mins;
    s.todayMinutes = Number(s.todayMinutes || 0) + mins;
    s.todayDate = today;
    s.bySubject = s.bySubject || {};
    s.bySubject[subj] = Number(s.bySubject[subj] || 0) + mins;
    saveStats(s);
  }

  function loadSchedule() {
    try {
      var data = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || 'null');
      if (data && typeof data === 'object') return data;
    } catch (_) {}
    return buildDefaultSchedule('general');
  }

  function saveSchedule(data) {
    try { localStorage.setItem(SCHEDULE_KEY, JSON.stringify(data)); } catch (_) {}
  }

  function buildDefaultSchedule(track) {
    var subjects = STAGE_PRESETS[track] || STAGE_PRESETS.general;
    var out = {};
    DAYS.forEach(function (day, idx) {
      if (day === 'الجمعة') {
        out[day] = [
          { id: 't_' + idx + '_1', text: 'مراجعة أسبوعية شاملة + بنك الأخطاء', done: false },
          { id: 't_' + idx + '_2', text: 'حل اختبار محاكاة رسمي', done: false }
        ];
      } else {
        var s1 = subjects[(idx * 2) % subjects.length];
        var s2 = subjects[(idx * 2 + 1) % subjects.length];
        out[day] = [
          { id: 't_' + idx + '_1', text: 'مذاكرة درس جديد في ' + s1 + ' (25 دقيقة)', done: false },
          { id: 't_' + idx + '_2', text: 'حل تدريبات وبطاقات ' + s2, done: false }
        ];
      }
    });
    return out;
  }

  function playChime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.16);
        osc.stop(ctx.currentTime + i * 0.16 + 0.45);
      });
    } catch (_) {}
  }

  function ensureScreen() {
    if (document.getElementById('studyPlannerScreen')) return;
    var screen = document.createElement('div');
    screen.id = 'studyPlannerScreen';
    screen.className = 'screen ss-screen';
    screen.innerHTML =
      '<div class="top-bar" style="background:linear-gradient(135deg,#00695c,#26a69a)">' +
        '<button class="icon-btn" onclick="goBack()">→</button>' +
        '<div class="logo"><span>⏱️ مُنظّم المذاكرة والتركيز</span></div>' +
        '<div style="width:42px"></div>' +
      '</div>' +
      '<div class="content" id="studyPlannerContent"></div>';
    document.body.appendChild(screen);
  }

  window.openStudyPlanner = function (tab) {
    ensureScreen();
    if (tab === 'schedule' || tab === 'pomodoro') activeTab = tab;
    if (window.screenHistory && window.currentScreen && window.currentScreen !== 'studyPlannerScreen') {
      window.screenHistory.push(window.currentScreen);
    }
    if (typeof window.showScreen === 'function') window.showScreen('studyPlannerScreen');
    render();
  };

  function formatMMSS(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function updateRingOnly() {
    var total = (phase === 'focus' ? presetFocusMins : presetBreakMins) * 60;
    var ratio = total > 0 ? remainingSec / total : 0;
    var r = 88;
    var circ = 2 * Math.PI * r;
    var circle = document.getElementById('pomoCircle');
    var timeEl = document.getElementById('pomoTimeDisplay');
    var phaseEl = document.getElementById('pomoPhaseDisplay');
    if (circle) circle.style.strokeDashoffset = String(circ * (1 - ratio));
    if (timeEl) timeEl.textContent = formatMMSS(remainingSec);
    if (phaseEl) phaseEl.textContent = phase === 'focus' ? '🎯 وقت التركيز: ' + currentSubject : '☕ وقت الراحة القصيرة';
  }

  function tick() {
    if (!running) return;
    remainingSec -= 1;
    if (remainingSec <= 0) {
      playChime();
      if (phase === 'focus') {
        recordCompletedSession(presetFocusMins, currentSubject);
        phase = 'break';
        remainingSec = presetBreakMins * 60;
        running = false;
        clearInterval(intervalId);
        intervalId = null;
        if (typeof window.showToast === 'function') {
          window.showToast('🎉 أحسنت! أنهيت جلسة ' + presetFocusMins + ' دقيقة في ' + currentSubject);
        }
        render();
        return;
      } else {
        phase = 'focus';
        remainingSec = presetFocusMins * 60;
        running = false;
        clearInterval(intervalId);
        intervalId = null;
        if (typeof window.showToast === 'function') window.showToast('🔔 انتهت الاستراحة، هل أنت مستعد لجلسة جديدة؟');
        render();
        return;
      }
    }
    updateRingOnly();
  }

  function render() {
    var box = document.getElementById('studyPlannerContent');
    if (!box) return;
    var stats = loadStats();
    var streak = window.getTa3lemyStudyStreak();

    var header =
      '<div class="ss-hero" style="background:linear-gradient(135deg,#004d40,#00897b)">' +
        '<h2>⏱️ مُنظّم المذاكرة والتركيز (Pomodoro)</h2>' +
        '<p>قسّم وقتك بذكاء بين التركيز والراحة، وحافظ على سلسلة التزامك اليومية.</p>' +
      '</div>' +
      '<div class="streak-banner">' +
        '<div class="streak-box"><div class="streak-val">🔥 ' + streak + '</div><div class="streak-lbl">أيام الالتزام</div></div>' +
        '<div class="streak-box"><div class="streak-val">' + Number(stats.todayMinutes || 0) + ' د</div><div class="streak-lbl">مذاكرة اليوم</div></div>' +
        '<div class="streak-box"><div class="streak-val">' + Number(stats.totalSessions || 0) + '</div><div class="streak-lbl">جلسات مكتملة</div></div>' +
      '</div>' +
      '<div class="ss-tabs">' +
        '<button class="ss-tab ' + (activeTab === 'pomodoro' ? 'active' : '') + '" id="spTabPomo">⏱️ مؤقت التركيز</button>' +
        '<button class="ss-tab ' + (activeTab === 'schedule' ? 'active' : '') + '" id="spTabSchedule">📅 جدولي الأسبوعي</button>' +
      '</div>';

    box.innerHTML = header + (activeTab === 'pomodoro' ? renderPomodoro(stats) : renderSchedule());
    document.getElementById('spTabPomo').onclick = function () { activeTab = 'pomodoro'; render(); };
    document.getElementById('spTabSchedule').onclick = function () { activeTab = 'schedule'; render(); };
    bindEvents();
  }

  function renderPomodoro(stats) {
    var r = 88;
    var circ = 2 * Math.PI * r;
    var total = (phase === 'focus' ? presetFocusMins : presetBreakMins) * 60;
    var ratio = total > 0 ? remainingSec / total : 0;
    var strokeColor = phase === 'focus' ? '#2e7d32' : '#ef6c00';

    var subjects = ['اللغة العربية', 'الرياضيات', 'اللغة الإنجليزية', 'العلوم / الفيزياء', 'الدراسات', 'المواد الشرعية', 'القرآن الكريم'];
    var presets = [
      { f: 25, b: 5, label: '25 د تركيز / 5 د راحة' },
      { f: 45, b: 10, label: '45 د عميق / 10 د راحة' },
      { f: 15, b: 3, label: '15 د سريع / 3 د راحة' }
    ];

    var bySubj = stats.bySubject || {};
    var subjRows = Object.keys(bySubj).map(function (k) {
      return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef2ee;font-size:13px"><span>📘 ' + esc(k) + '</span><b>' + bySubj[k] + ' دقيقة</b></div>';
    }).join('');

    return '<div class="ss-card" style="text-align:center">' +
      '<div class="ss-chips" style="justify-content:center">' +
        presets.map(function (p) {
          var active = presetFocusMins === p.f && presetBreakMins === p.b;
          return '<button class="ss-chip ' + (active ? 'active' : '') + '" data-pomo-preset="' + p.f + ':' + p.b + '">' + p.label + '</button>';
        }).join('') +
      '</div>' +
      '<select class="ss-select" id="pomoSubjectSelect" style="max-width:300px;margin:0 auto 10px">' +
        subjects.map(function (s) {
          return '<option value="' + esc(s) + '"' + (s === currentSubject ? ' selected' : '') + '>المادة الحالية: ' + esc(s) + '</option>';
        }).join('') +
      '</select>' +
      '<div class="pomo-ring-wrap">' +
        '<svg class="pomo-ring-svg" viewBox="0 0 210 210">' +
          '<circle cx="105" cy="105" r="' + r + '" fill="none" stroke="#e6ede7" stroke-width="12"></circle>' +
          '<circle id="pomoCircle" cx="105" cy="105" r="' + r + '" fill="none" stroke="' + strokeColor + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + (circ * (1 - ratio)).toFixed(1) + '"></circle>' +
        '</svg>' +
        '<div class="pomo-ring-center">' +
          '<div class="pomo-time" id="pomoTimeDisplay">' + formatMMSS(remainingSec) + '</div>' +
          '<div class="pomo-phase" id="pomoPhaseDisplay">' + (phase === 'focus' ? '🎯 وقت التركيز: ' + esc(currentSubject) : '☕ وقت الراحة القصيرة') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
        '<button class="ss-btn ss-btn-primary" id="pomoStartPause" style="min-width:130px">' + (running ? '⏸ إيقاف مؤقت' : '▶️ ابدأ التركيز') + '</button>' +
        '<button class="ss-btn ss-btn-soft" id="pomoReset">↺ إعادة</button>' +
        '<button class="ss-btn ss-btn-gold" id="pomoSwitchPhase">' + (phase === 'focus' ? '☕ تبديل للراحة' : '🎯 عودة للتركيز') + '</button>' +
      '</div>' +
    '</div>' +
    (subjRows ? '<div class="ss-card"><h4 style="margin:0 0 8px">📊 توزيع وقت مذاكرتك حسب المادة</h4>' + subjRows + '</div>' : '');
  }

  function renderSchedule() {
    var sched = loadSchedule();
    var totalTasks = 0;
    var doneTasks = 0;
    DAYS.forEach(function (d) {
      (sched[d] || []).forEach(function (t) {
        totalTasks += 1;
        if (t.done) doneTasks += 1;
      });
    });
    var pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    var dayTasks = sched[selectedDay] || [];

    return '<div class="ss-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:13px;font-weight:700">' +
        '<span>إنجاز الأسبوع: ' + doneTasks + ' من ' + totalTasks + ' مهام</span><span>' + pct + '%</span>' +
      '</div>' +
      '<div class="quiz-progress-wrap" style="margin:0 0 12px"><div class="quiz-progress-fill" style="width:' + pct + '%"></div></div>' +
      '<div style="font-size:12.5px;font-weight:700;color:#4a5d50;margin-bottom:8px">توليد جدول أسبوعي تلقائي حسب مرحلتك:</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<button class="ss-btn ss-btn-soft" data-gen-sched="general" style="flex:1;min-height:38px;font-size:12px">🎒 ابتدائي / إعدادي</button>' +
        '<button class="ss-btn ss-btn-soft" data-gen-sched="secondary" style="flex:1;min-height:38px;font-size:12px">🎓 ثانوي / بكالوريا</button>' +
        '<button class="ss-btn ss-btn-soft" data-gen-sched="azhar" style="flex:1;min-height:38px;font-size:12px">🕌 الأزهر الشريف</button>' +
      '</div>' +
    '</div>' +
    '<div class="ss-chips">' +
      DAYS.map(function (d) {
        return '<button class="ss-chip ' + (selectedDay === d ? 'active' : '') + '" data-sched-day="' + esc(d) + '">' + esc(d) + '</button>';
      }).join('') +
    '</div>' +
    '<div class="ss-card">' +
      '<h4 style="margin:0 0 10px">📌 مهام يوم ' + esc(selectedDay) + '</h4>' +
      (dayTasks.length
        ? dayTasks.map(function (t) {
            return '<div style="display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #e7ece8;border-radius:12px;margin-bottom:8px;background:' + (t.done ? '#f1f8e9' : '#fff') + '">' +
              '<input type="checkbox" data-task-toggle="' + esc(t.id) + '" ' + (t.done ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2e7d32;cursor:pointer">' +
              '<span style="flex:1;font-size:14px;font-weight:600;' + (t.done ? 'text-decoration:line-through;color:#687a6c' : '') + '">' + esc(t.text) + '</span>' +
              '<button class="ss-btn ss-btn-danger" data-task-del="' + esc(t.id) + '" style="min-height:32px;padding:4px 10px;font-size:12px">✕</button>' +
            '</div>';
          }).join('')
        : '<p style="color:#777;font-size:13px">لا توجد مهام لهذا اليوم. أضف مهمة بالأسفل!</p>') +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<input class="ss-input" id="newTaskInput" placeholder="أضف مهمة مذاكرة ليوم ' + esc(selectedDay) + '..." style="margin-bottom:0;flex:1">' +
        '<button class="ss-btn ss-btn-primary" id="addTaskBtn">إضافة</button>' +
      '</div>' +
    '</div>';
  }

  function bindEvents() {
    document.querySelectorAll('[data-pomo-preset]').forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute('data-pomo-preset').split(':');
        presetFocusMins = Number(parts[0]);
        presetBreakMins = Number(parts[1]);
        running = false;
        clearInterval(intervalId);
        intervalId = null;
        phase = 'focus';
        remainingSec = presetFocusMins * 60;
        render();
      };
    });
    var subjSel = document.getElementById('pomoSubjectSelect');
    if (subjSel) subjSel.onchange = function () { currentSubject = subjSel.value; updateRingOnly(); };
    var startPause = document.getElementById('pomoStartPause');
    if (startPause) startPause.onclick = function () {
      if (running) {
        running = false;
        clearInterval(intervalId);
        intervalId = null;
      } else {
        running = true;
        if (intervalId) clearInterval(intervalId);
        intervalId = setInterval(tick, 1000);
      }
      render();
    };
    var resetBtn = document.getElementById('pomoReset');
    if (resetBtn) resetBtn.onclick = function () {
      running = false;
      clearInterval(intervalId);
      intervalId = null;
      remainingSec = (phase === 'focus' ? presetFocusMins : presetBreakMins) * 60;
      render();
    };
    var switchBtn = document.getElementById('pomoSwitchPhase');
    if (switchBtn) switchBtn.onclick = function () {
      running = false;
      clearInterval(intervalId);
      intervalId = null;
      phase = phase === 'focus' ? 'break' : 'focus';
      remainingSec = (phase === 'focus' ? presetFocusMins : presetBreakMins) * 60;
      render();
    };

    document.querySelectorAll('[data-sched-day]').forEach(function (b) {
      b.onclick = function () { selectedDay = b.getAttribute('data-sched-day'); render(); };
    });
    document.querySelectorAll('[data-gen-sched]').forEach(function (b) {
      b.onclick = function () {
        var track = b.getAttribute('data-gen-sched');
        saveSchedule(buildDefaultSchedule(track));
        if (typeof window.showToast === 'function') window.showToast('📅 تم إنشاء الجدول الأسبوعي بنجاح');
        render();
      };
    });
    document.querySelectorAll('[data-task-toggle]').forEach(function (cb) {
      cb.onchange = function () {
        var id = cb.getAttribute('data-task-toggle');
        var sched = loadSchedule();
        (sched[selectedDay] || []).forEach(function (t) {
          if (t.id === id) t.done = cb.checked;
        });
        saveSchedule(sched);
        render();
      };
    });
    document.querySelectorAll('[data-task-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-task-del');
        var sched = loadSchedule();
        sched[selectedDay] = (sched[selectedDay] || []).filter(function (t) { return t.id !== id; });
        saveSchedule(sched);
        render();
      };
    });
    var addBtn = document.getElementById('addTaskBtn');
    if (addBtn) addBtn.onclick = function () {
      var input = document.getElementById('newTaskInput');
      var txt = input ? input.value.trim() : '';
      if (!txt) return;
      var sched = loadSchedule();
      sched[selectedDay] = sched[selectedDay] || [];
      sched[selectedDay].push({ id: 't_' + Date.now(), text: txt, done: false });
      saveSchedule(sched);
      render();
    };
  }
})();
