/* مركز أدوات التفوق والمذاكرة الذكية على الصفحة الرئيسية — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  function refreshBadges() {
    var mBadge = document.getElementById('hubMistakesBadge');
    if (mBadge && typeof window.getTa3lemyMistakeCount === 'function') {
      var c = window.getTa3lemyMistakeCount();
      mBadge.textContent = c > 0 ? c + ' خطأ للمراجعة' : 'مُحدَّث تلقائيًا';
    }
    var sBadge = document.getElementById('hubStreakBadge');
    if (sBadge && typeof window.getTa3lemyStudyStreak === 'function') {
      var st = window.getTa3lemyStudyStreak();
      sBadge.textContent = st > 0 ? '🔥 ' + st + ' أيام التزام' : 'ابدأ جلستك الآن';
    }
  }

  window.refreshStudyHubBadges = refreshBadges;

  function installHub() {
    var home = document.querySelector('#homeScreen .content');
    if (!home || document.getElementById('smartStudyHubSection')) return;

    var wrap = document.createElement('div');
    wrap.id = 'smartStudyHubSection';
    wrap.className = 'study-hub-wrap';
    wrap.innerHTML =
      '<div class="section-title">🚀 أدوات التفوق والمذاكرة الذكية</div>' +
      '<div class="study-hub-grid">' +
        '<button class="study-hub-card wide" style="background:linear-gradient(135deg,#1a237e,#3949ab)" onclick="if(window.openExamSimulator) openExamSimulator()">' +
          '<div class="study-hub-icon">📝</div>' +
          '<div>' +
            '<div class="study-hub-title">محاكاة الامتحان الرسمي (بابل شيت)</div>' +
            '<div class="study-hub-sub">ورقة تظليل أ/ب/ج/د • عدّاد وقت حقيقي • تحليل نقاط القوة والضعف</div>' +
          '</div>' +
          '<span class="study-hub-badge">امتحان حقيقي</span>' +
        '</button>' +

        '<button class="study-hub-card" style="background:linear-gradient(135deg,#880e4f,#d81b60)" onclick="if(window.openMistakesFlashcards) openMistakesFlashcards(\'mistakes\')">' +
          '<div class="study-hub-icon">🎯</div>' +
          '<div>' +
            '<div class="study-hub-title">بنك أخطائي والبطاقات</div>' +
            '<div class="study-hub-sub">مراجعة الأخطاء + فلاش كاردز</div>' +
          '</div>' +
          '<span class="study-hub-badge" id="hubMistakesBadge">مُحدَّث تلقائيًا</span>' +
        '</button>' +

        '<button class="study-hub-card" style="background:linear-gradient(135deg,#004d40,#00897b)" onclick="if(window.openStudyPlanner) openStudyPlanner(\'pomodoro\')">' +
          '<div class="study-hub-icon">⏱️</div>' +
          '<div>' +
            '<div class="study-hub-title">مُنظّم المذاكرة والتركيز</div>' +
            '<div class="study-hub-sub">مؤقت بومودورو + جدول أسبوعي</div>' +
          '</div>' +
          '<span class="study-hub-badge" id="hubStreakBadge">ابدأ جلستك</span>' +
        '</button>' +

        '<button class="study-hub-card" style="background:linear-gradient(135deg,#00695c,#26a69a)" onclick="if(window.openRecitationTrainer) openRecitationTrainer(\'quran\')">' +
          '<div class="study-hub-icon">🗣️</div>' +
          '<div>' +
            '<div class="study-hub-title">التسميع التفاعلي والنطق</div>' +
            '<div class="study-hub-sub">تسميع القرآن + نطق الإنجليزي</div>' +
          '</div>' +
        '</button>' +

        '<button class="study-hub-card" style="background:linear-gradient(135deg,#4a148c,#7b1fa2)" onclick="if(window.openExamCapsules) openExamCapsules()">' +
          '<div class="study-hub-icon">💊</div>' +
          '<div>' +
            '<div class="study-hub-title">كبسولات ليلة الامتحان</div>' +
            '<div class="study-hub-sub">قوانين وملخصات + وضع ليلي</div>' +
          '</div>' +
        '</button>' +
      '</div>';

    var quizCard = document.getElementById('quizHomeCard');
    if (quizCard) {
      quizCard.after(wrap);
    } else {
      var edu = Array.from(home.querySelectorAll('.section-title')).find(function (x) {
        return x.textContent.indexOf('التعليم العام') >= 0;
      });
      if (edu && edu.nextElementSibling) edu.nextElementSibling.after(wrap);
      else home.appendChild(wrap);
    }
    refreshBadges();
  }

  window.addEventListener('load', installHub);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(installHub, 60);
  }
})();
