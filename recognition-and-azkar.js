/* أذكار ومسبحة وشهادات تقدير — منصة الأستاذ حافظ التعليمية */
(function () {
  'use strict';

  var morning = [
    { text: 'أَصْبَحْنا وأَصْبَحَ المُلكُ لله، والحمدُ لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير. ربِّ أسألك خير ما في هذا اليوم وخير ما بعده، وأعوذ بك من شر ما في هذا اليوم وشر ما بعده. ربِّ أعوذ بك من الكسل وسوء الكِبَر، ربِّ أعوذ بك من عذاب في النار وعذاب في القبر.', count: 1, source: 'صحيح مسلم، كتاب الذكر والدعاء، حديث 2723' },
    { text: 'اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.', count: 1, source: 'سنن أبي داود 5068؛ جامع الترمذي 3391' },
    { text: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت. أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليَّ، وأبوء بذنبي، فاغفر لي؛ فإنه لا يغفر الذنوب إلا أنت.', count: 1, source: 'صحيح البخاري 6306 — سيد الاستغفار' },
    { text: 'رضيت بالله ربًّا، وبالإسلام دينًا، وبمحمد ﷺ نبيًّا.', count: 3, source: 'سنن أبي داود 5072؛ جامع الترمذي 3389' },
    { text: 'قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ.', count: 3, source: 'سورة الإخلاص؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، مِنْ شَرِّ مَا خَلَقَ، وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ، وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ، وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ.', count: 3, source: 'سورة الفلق؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ، مَلِكِ النَّاسِ، إِلَهِ النَّاسِ، مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ، الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ، مِنَ الْجِنَّةِ وَالنَّاسِ.', count: 3, source: 'سورة الناس؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'سبحان الله وبحمده.', count: 100, source: 'صحيح مسلم 2692' }
  ];
  var evening = [
    { text: 'أَمْسَيْنا وأَمْسَى المُلكُ لله، والحمدُ لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير. ربِّ أسألك خير ما في هذه الليلة وخير ما بعدها، وأعوذ بك من شر ما في هذه الليلة وشر ما بعدها. ربِّ أعوذ بك من الكسل وسوء الكِبَر، ربِّ أعوذ بك من عذاب في النار وعذاب في القبر.', count: 1, source: 'صحيح مسلم، كتاب الذكر والدعاء، حديث 2723' },
    { text: 'اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير.', count: 1, source: 'سنن أبي داود 5068؛ جامع الترمذي 3391' },
    { text: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت. أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليَّ، وأبوء بذنبي، فاغفر لي؛ فإنه لا يغفر الذنوب إلا أنت.', count: 1, source: 'صحيح البخاري 6306 — سيد الاستغفار' },
    { text: 'رضيت بالله ربًّا، وبالإسلام دينًا، وبمحمد ﷺ نبيًّا.', count: 3, source: 'سنن أبي داود 5072؛ جامع الترمذي 3389' },
    { text: 'قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ.', count: 3, source: 'سورة الإخلاص؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، مِنْ شَرِّ مَا خَلَقَ، وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ، وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ، وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ.', count: 3, source: 'سورة الفلق؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ، مَلِكِ النَّاسِ، إِلَهِ النَّاسِ، مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ، الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ، مِنَ الْجِنَّةِ وَالنَّاسِ.', count: 3, source: 'سورة الناس؛ من أذكار الصباح والمساء، سنن أبي داود 5082' },
    { text: 'سبحان الله وبحمده.', count: 100, source: 'صحيح مسلم 2692' }
  ];

  var style = `
    #azkarScreen,#tasbeehScreen,#certificatesScreen{direction:rtl}
    .new-feature-card{border-radius:18px;padding:19px 20px;margin:12px 0;color:#fff;cursor:pointer;box-shadow:0 5px 16px rgba(0,0,0,.12);display:flex;align-items:center;gap:14px}
    .new-feature-card .nf-icon{font-size:36px}.new-feature-card .nf-title{font-size:17px;font-weight:800}.new-feature-card .nf-sub{font-size:12px;opacity:.92;margin-top:4px}
    .azkar-card{background:#fff;border-radius:16px;padding:18px;margin:12px 0;box-shadow:0 3px 12px rgba(0,0,0,.07);border-right:4px solid #2e7d32}
    .azkar-text{font-family:'Amiri','Traditional Arabic',serif;font-size:21px;line-height:2.1;color:#27352c;white-space:pre-wrap}
    .azkar-source{font-size:12px;color:#607d68;margin-top:12px}.azkar-controls{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
    .azkar-progress{color:#49634f;font-size:13px;font-weight:700}.azkar-done{border:0;border-radius:12px;padding:10px 18px;background:#2e7d32;color:#fff;font-family:inherit;font-weight:700;cursor:pointer}
    .tasbeeh-counter{width:230px;height:230px;max-width:70vw;max-height:70vw;border-radius:50%;border:10px solid #b9d9bd;background:radial-gradient(circle at 35% 30%,#fff,#e8f5e9 72%);box-shadow:0 8px 24px rgba(46,125,50,.18);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;margin:20px auto 14px;cursor:pointer;user-select:none;touch-action:manipulation;color:#205c2a;text-align:center;padding:20px;box-sizing:border-box;transition:transform .12s,box-shadow .12s}.tasbeeh-counter:active{transform:scale(.97);box-shadow:0 4px 14px rgba(46,125,50,.2)}
    .tasbeeh-current-phrase{font-family:'Amiri','Traditional Arabic',serif;font-size:22px;font-weight:800;line-height:1.45;max-width:100%;overflow-wrap:anywhere}.tasbeeh-count{font-size:54px;font-weight:800;line-height:1}.tasbeeh-label{font-size:13px;color:#49634f}.tasbeeh-sound-row{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:16px auto 8px}.tasbeeh-sound-btn{border:1px solid #b9d9bd;border-radius:12px;padding:9px 16px;background:#f2faf3;color:#205c2a;font:inherit;font-size:14px;font-weight:700;cursor:pointer;min-height:42px;transition:transform .12s,background .15s,color .15s,border-color .15s}.tasbeeh-sound-btn:active{transform:scale(.98)}.tasbeeh-gender-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:420px;margin:8px auto 12px}.tasbeeh-gender-btn{border:1.5px solid #b9d9bd;border-radius:14px;padding:10px 12px;background:#f7fcf8;color:#205c2a;font:inherit;font-size:14px;font-weight:800;cursor:pointer;min-height:46px;display:flex;align-items:center;justify-content:center;gap:6px;transition:transform .12s,background .15s,color .15s,border-color .15s,box-shadow .15s}.tasbeeh-gender-btn.active{background:linear-gradient(135deg,#087e75,#26a69a);color:#fff;border-color:#087e75;box-shadow:0 4px 12px rgba(8,126,117,.22)}.tasbeeh-gender-btn:active{transform:scale(.98)}.tasbeeh-option-row{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;margin:8px auto;color:#35583c;font-size:13px}.tasbeeh-option-row label{display:flex;align-items:center;gap:6px;cursor:pointer}.tasbeeh-option-row input{accent-color:#2e7d32}.tasbeeh-sound-help{font-size:12px;line-height:1.7;color:#69766c;text-align:center;margin:4px 0 8px}.tasbeeh-status{font-size:12px;line-height:1.7;color:#52705a;text-align:center;min-height:22px;margin:4px 0 10px}.owner-sign-canvas{width:100%;height:110px;border:1px dashed #9e9e9e;border-radius:12px;background:#fff;touch-action:none}
    .certificate-paper{background:#fffdf5;border:9px double #c69b32;outline:1px solid #c69b32;outline-offset:-17px;padding:40px 30px;text-align:center;color:#203b2c;min-height:400px;display:flex;flex-direction:column;justify-content:space-between}
    .certificate-title{font-size:32px;font-weight:900;color:#a07813}.certificate-name{font-size:28px;font-weight:800;margin:18px 0;color:#1e6232}.certificate-reason{font-size:18px;line-height:1.9}.certificate-signature{font-family:'Amiri',serif;font-size:24px;font-style:italic;border-top:1px solid #aaa;display:inline-block;padding:7px 22px 0;margin-top:12px}
    @media print{body *{visibility:hidden!important}#certificatesScreen,#certificatesScreen.active{display:block!important;visibility:visible!important;position:absolute!important;inset:0!important;width:100%!important;height:auto!important;background:#fff!important}#certificatePreview,#certificatePreview *{visibility:visible!important}#certificatePreview{display:block!important;position:absolute!important;inset:0!important;width:100%!important;margin:0!important;padding:10mm!important;box-shadow:none!important}.certificate-paper{min-height:250mm;break-inside:avoid}}
  `;
  function addStyles() { if (document.getElementById('newFeaturesStyle')) return; var s=document.createElement('style');s.id='newFeaturesStyle';s.textContent=style;document.head.appendChild(s); }
  function escapeHtml(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function addScreen(id,title,body) { if(document.getElementById(id)) return;var d=document.createElement('div');d.id=id;d.className='screen';d.innerHTML='<div class="top-bar"><button class="icon-btn" onclick="goBack()">→</button><div class="logo"><span>'+title+'</span></div><div style="width:42px"></div></div><div class="content">'+body+'</div>';document.body.appendChild(d); }
  function install() {
    addStyles();
    var obsoleteHomeCard=document.getElementById('azkarHomeCard');
    if(obsoleteHomeCard&&obsoleteHomeCard.parentNode)obsoleteHomeCard.parentNode.remove();
    addScreen('azkarScreen','🌿 الأذكار','<div class="content-header" style="background:linear-gradient(135deg,#155e45,#43a047)"><div class="content-header-title">أذكار الصباح والمساء</div><div class="content-header-sub">اقرأ الذكر واضغط «تم» حتى تكمل العدد الوارد.</div></div><div style="display:flex;gap:10px;margin-bottom:14px"><button class="btn-primary" id="azkarMorningTab" onclick="openAzkar(\'morning\')">🌅 أذكار الصباح</button><button class="btn-primary" id="azkarEveningTab" onclick="openAzkar(\'evening\')" style="background:#34506e">🌙 أذكار المساء</button></div><div id="azkarList"></div><p style="font-size:12px;line-height:1.8;color:#68756d">المراجع مذكورة مع كل ذكر. قد تختلف أرقام الأحاديث باختلاف الطبعات.</p>');
    addScreen('tasbeehScreen','📿 المسبحة الإلكترونية','<div class="content-header" style="background:linear-gradient(135deg,#087e75,#26a69a)"><div class="content-header-title">مسبحتك الإلكترونية</div><div class="content-header-sub">اضغط الدائرة لزيادة العداد. يُحفظ العدد على هذا الجهاز.</div></div><label for="tasbeehPhrase" style="font-weight:700">الذكر</label><select id="tasbeehPhrase" class="form-input" style="margin-top:8px" onchange="tasbeehPhraseChanged()"><option>سبحان الله</option><option>الحمد لله</option><option>الله أكبر</option><option>لا إله إلا الله</option><option>أستغفر الله</option><option>سبحان الله وبحمده</option></select><label for="tasbeehGoal" style="display:block;margin-top:14px;font-weight:700">هدف اختياري</label><input id="tasbeehGoal" class="form-input" type="number" min="1" max="99999" value="33" onchange="saveTasbeeh()"><div id="tasbeehButton" class="tasbeeh-counter" role="button" tabindex="0" aria-label="سبحان الله، زيادة عداد التسبيح" onclick="incrementTasbeeh()" onkeydown="tasbeehKeydown(event)"><div class="tasbeeh-current-phrase" id="tasbeehCurrentPhrase">سبحان الله</div><div class="tasbeeh-count" id="tasbeehCount">0</div><div class="tasbeeh-label">اضغط للتسبيح</div></div><div class="tasbeeh-sound-row"><button type="button" id="tasbeehSoundButton" class="tasbeeh-sound-btn" onclick="toggleTasbeehSound()" aria-pressed="false">🔇 تشغيل صوت الذكر</button><button type="button" class="tasbeeh-sound-btn" onclick="testTasbeehSound()">🔉 اختبار الصوت</button></div><div class="tasbeeh-gender-row" role="group" aria-label="اختيار صوت الذكر أو الأنثى"><button type="button" id="tasbeehMaleBtn" class="tasbeeh-gender-btn" onclick="selectTasbeehGender(\'male\')" aria-pressed="false">👨 صوت ذكر</button><button type="button" id="tasbeehFemaleBtn" class="tasbeeh-gender-btn" onclick="selectTasbeehGender(\'female\')" aria-pressed="false">👩 صوت أنثى</button></div><label for="tasbeehSoundSelect" style="display:block;margin:8px 0 6px;font-weight:700">خيارات الصوت الإضافية</label><select id="tasbeehSoundSelect" class="form-input" onchange="tasbeehSoundChanged()" aria-label="اختيار صوت المسبحة"></select><div class="tasbeeh-option-row"><label><input type="checkbox" id="tasbeehVibration" onchange="toggleTasbeehVibration()"> اهتزاز مع كل ضغطة</label></div><div class="tasbeeh-sound-help">اختر «صوت ذكر» أو «صوت أنثى» لنطق الذكر بوضوح مع كل ضغطة، أو اختر النغمة الهادئة حسب رغبتك.</div><div id="tasbeehStatus" class="tasbeeh-status"></div><button class="btn-primary" onclick="resetTasbeeh()" style="background:#607d8b">إعادة العداد</button>');
    addScreen('certificatesScreen','🏅 شهادات التقدير','<div class="content-header" style="background:linear-gradient(135deg,#a07813,#d7b44a)"><div class="content-header-title">شهادات التقدير</div><div class="content-header-sub">اختيار المكرَّم وتوقيع الشهادة من صلاحية المالك.</div></div><div id="certificateOwnerArea" style="display:none"><div class="section-title">✍️ إصدار شهادة جديدة</div><label class="form-label" for="certificateRecipient">الطالب أو المعلم</label><select id="certificateRecipient" class="form-input"><option value="">جارٍ تحميل المستخدمين...</option></select><label class="form-label" for="certificateReason" style="display:block;margin-top:12px">سبب التكريم</label><textarea id="certificateReason" class="form-input" rows="3" maxlength="350" placeholder="مثال: التفوق الدراسي، النشاط، المبادرة، الإبداع..."></textarea><label class="form-label" for="certificateOwnerName" style="display:block;margin-top:12px">اسم المالك الموقّع</label><input id="certificateOwnerName" class="form-input" maxlength="80" placeholder="اسم المالك"><div style="margin:12px 0 6px;font-weight:700">التوقيع بخط اليد</div><canvas id="ownerSignatureCanvas" class="owner-sign-canvas" aria-label="لوحة توقيع المالك"></canvas><button type="button" class="btn-primary" onclick="clearOwnerSignature()" style="background:#607d8b;margin-top:8px">مسح التوقيع</button><button class="btn-primary" onclick="createCertificate()" style="background:linear-gradient(135deg,#a07813,#d7b44a);margin-top:10px">إنشاء الشهادة</button></div><div id="certificatePreview" style="display:none;margin:20px 0"><div id="certificatePaper" class="certificate-paper"></div><button class="btn-primary" onclick="printCertificate()" style="background:#2e7d32;margin-top:12px">🖨️ طباعة / حفظ PDF</button></div><div class="section-title">📜 الشهادات</div><div id="certificateList"><p class="empty-state">سجّل الدخول لعرض شهاداتك.</p></div>');
    var admin=document.querySelector('#adminScreen .content');
    if(admin&&!document.getElementById('ownerCertificatesMenu')) { var m=document.createElement('div');m.id='ownerCertificatesMenu';m.className='menu-item';m.innerHTML='<span style="font-size:26px">🏅</span><span style="flex:1;font-weight:700">إصدار شهادات التقدير</span><span style="color:#999;font-size:24px">‹</span>';m.onclick=function(){openCertificates();};admin.appendChild(m); }
    if(!document.getElementById('certificateToolMenu')) {var profile=document.querySelector('#profileScreen .content');if(profile){var m2=document.createElement('div');m2.id='certificateToolMenu';m2.className='menu-item';m2.innerHTML='<span style="font-size:26px">📜</span><span style="flex:1;font-weight:700">شهاداتي</span><span style="color:#999;font-size:24px">‹</span>';m2.onclick=function(){openCertificates();};var rewards=profile.querySelector('.menu-item[onclick="openRewards()"]');if(rewards)rewards.after(m2);else profile.appendChild(m2);}}
  }
  function getDb(){return window.db|| (window.firebase&&firebase.firestore?firebase.firestore():null);}
  function azkarStorageKey(kind){var d=new Date();return 'ta3lemy_azkar_'+kind+'_'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  window.openAzkar=function(kind){if(!window.currentUser)return window.showToast?showToast('⚠️ سجّل الدخول أولاً'):null;window.__azkarKind=kind==='evening'?'evening':'morning';var list=document.getElementById('azkarList');if(!list)return;var rows=window.__azkarKind==='evening'?evening:morning;var key=azkarStorageKey(window.__azkarKind);var progress=JSON.parse(localStorage.getItem(key)||'{}');document.getElementById('azkarMorningTab').style.opacity=window.__azkarKind==='morning'?'1':'.68';document.getElementById('azkarEveningTab').style.opacity=window.__azkarKind==='evening'?'1':'.68';list.innerHTML=rows.map(function(a,i){var done=Math.min(Number(progress[i]||0),a.count);return '<article class="azkar-card"><div class="azkar-text">'+escapeHtml(a.text)+'</div><div class="azkar-source">📚 '+escapeHtml(a.source)+' · التكرار '+a.count+' مرات</div><div class="azkar-controls"><span class="azkar-progress" id="azkarProgress'+i+'">'+done+' / '+a.count+'</span><button class="azkar-done" id="azkarDone'+i+'" onclick="completeAzkar('+i+')" '+(done>=a.count?'disabled style="opacity:.55"':'')+'>'+(done>=a.count?'اكتمل ✓':'تم')+'</button></div></article>';}).join('');if(window.screenHistory)screenHistory.push(currentScreen);showScreen('azkarScreen');};
  window.completeAzkar=function(i){var kind=window.__azkarKind==='evening'?'evening':'morning',rows=kind==='evening'?evening:morning,key=azkarStorageKey(kind),progress=JSON.parse(localStorage.getItem(key)||'{}');progress[i]=Math.min(Number(progress[i]||0)+1,rows[i].count);localStorage.setItem(key,JSON.stringify(progress));var p=document.getElementById('azkarProgress'+i),b=document.getElementById('azkarDone'+i);if(p)p.textContent=progress[i]+' / '+rows[i].count;if(b&&progress[i]>=rows[i].count){b.textContent='اكتمل ✓';b.disabled=true;b.style.opacity='.55';}};
  var tasbeehPhrases = ['سبحان الله','الحمد لله','الله أكبر','لا إله إلا الله','أستغفر الله','سبحان الله وبحمده'];
  function readTasbeeh(){
    try {
      var saved=JSON.parse(localStorage.getItem('ta3lemy_tasbeeh_v1')||'{}');
      if(!saved||typeof saved!=='object')saved={};
      if(!Number.isFinite(Number(saved.count))||Number(saved.count)<0)saved.count=0;
      saved.count=Math.floor(Number(saved.count));
      if(tasbeehPhrases.indexOf(saved.phrase)<0)saved.phrase='سبحان الله';
      if(!Number.isFinite(Number(saved.goal))||Number(saved.goal)<1)saved.goal=33;
      saved.goal=Math.min(99999,Math.floor(Number(saved.goal)));
      saved.soundEnabled=saved.soundEnabled===true;
      saved.soundMode=typeof saved.soundMode==='string'&&saved.soundMode? saved.soundMode : 'male';
      saved.vibrationEnabled=saved.vibrationEnabled===true;
      return saved;
    } catch(e) { return {count:0,phrase:'سبحان الله',goal:33,soundEnabled:false,soundMode:'male',vibrationEnabled:false}; }
  }
  function storeTasbeeh(data){localStorage.setItem('ta3lemy_tasbeeh_v1',JSON.stringify(data));}
  function tasbeehSoundChoices(){
    var choices=[
      {value:'male',label:'👨 صوت ذكر (واضح ومميز)'},
      {value:'female',label:'👩 صوت أنثى (واضح ومميز)'},
      {value:'speech',label:'🗣️ نطق عربي تلقائي (المتصفح)'}
    ];
    getTasbeehVoices().filter(function(v){return /^ar(?:-|_|$)/i.test(String(v.lang||''));}).forEach(function(v){
      choices.push({value:'voice:'+String(v.voiceURI||v.name||''),label:'🗣️ '+String(v.name||'صوت عربي')+' — '+String(v.lang||'ar')});
    });
    choices.push({value:'tone-soft',label:'🔔 نغمة هادئة'});
    choices.push({value:'tone-deep',label:'🎵 نغمة عميقة'});
    choices.push({value:'click',label:'🫧 نقرة خفيفة'});
    return choices;
  }
  function renderTasbeehSoundChoices(selected){
    var select=document.getElementById('tasbeehSoundSelect');if(!select)return;
    var choices=tasbeehSoundChoices();select.innerHTML='';
    choices.forEach(function(choice){var option=document.createElement('option');option.value=choice.value;option.textContent=choice.label;select.appendChild(option);});
    var found=choices.some(function(choice){return choice.value===selected;});
    select.value=found?selected:'male';
  }
  function paintTasbeeh(){
    var d=readTasbeeh(),c=document.getElementById('tasbeehCount'),p=document.getElementById('tasbeehPhrase'),g=document.getElementById('tasbeehGoal'),s=document.getElementById('tasbeehStatus'),inside=document.getElementById('tasbeehCurrentPhrase'),circle=document.getElementById('tasbeehButton'),sound=document.getElementById('tasbeehSoundButton'),vibration=document.getElementById('tasbeehVibration'),maleBtn=document.getElementById('tasbeehMaleBtn'),femaleBtn=document.getElementById('tasbeehFemaleBtn');
    if(c)c.textContent=d.count;
    if(p)p.value=d.phrase;
    if(g)g.value=d.goal||33;
    if(inside)inside.textContent=d.phrase;
    if(circle)circle.setAttribute('aria-label',d.phrase+'، زيادة عداد التسبيح');
    if(sound){sound.textContent=d.soundEnabled?'🔊 كتم صوت الذكر':'🔇 تشغيل صوت الذكر';sound.setAttribute('aria-pressed',d.soundEnabled?'true':'false');}
    if(maleBtn){var isMale=d.soundMode==='male';maleBtn.classList.toggle('active',isMale);maleBtn.setAttribute('aria-pressed',isMale?'true':'false');}
    if(femaleBtn){var isFemale=d.soundMode==='female';femaleBtn.classList.toggle('active',isFemale);femaleBtn.setAttribute('aria-pressed',isFemale?'true':'false');}
    if(vibration)vibration.checked=d.vibrationEnabled;
    renderTasbeehSoundChoices(d.soundMode);
    if(s)s.textContent=d.goal&&d.count>=d.goal?'أحسنت، أتممت الهدف المحدد.':'المتبقي للهدف: '+Math.max(0,(d.goal||33)-d.count);
  }
  var tasbeehAudioContext=null,tasbeehArabicVoice=null,tasbeehVoicesReady=false;
  var tasbeehDecodedCache={},tasbeehBlobCache={},tasbeehPendingFetches={},tasbeehActiveSource=null,tasbeehActiveAudioEl=null;
  function getTasbeehVoices(){if(!window.speechSynthesis||typeof window.speechSynthesis.getVoices!=='function')return [];try{return window.speechSynthesis.getVoices()||[];}catch(e){return [];}}
  function chooseTasbeehVoice(genderHint){
    var voices=getTasbeehVoices(),arabic=voices.filter(function(v){return /^ar(?:-|_|$)/i.test(String(v.lang||''));});
    if(genderHint==='female'){
      var femaleVoice=arabic.filter(function(v){return /female|woman|laila|layla|salma|mariam|amira|rana|sara|zeina|fatima|hoda|nahed|zahra|nour|ayla|amany|tarik?a/i.test(String(v.name||''));})[0];
      if(femaleVoice)return femaleVoice;
    }else if(genderHint==='male'){
      var maleVoice=arabic.filter(function(v){return /male|man|naayf|hamed|tariq|omar|ahmed|mohamed|kareem|shakir|bassam|khaled|majed/i.test(String(v.name||''));})[0];
      if(maleVoice)return maleVoice;
    }
    arabic.sort(function(a,b){return (/(EG|SA|AE|JO|KW|MA)/i.test(b.lang)?1:0)-(/(EG|SA|AE|JO|KW|MA)/i.test(a.lang)?1:0);});
    tasbeehArabicVoice=arabic[0]||null;tasbeehVoicesReady=voices.length>0;return tasbeehArabicVoice;
  }
  function primeTasbeehAudio(){try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;if(!tasbeehAudioContext)tasbeehAudioContext=new C();if(tasbeehAudioContext.state==='suspended'&&tasbeehAudioContext.resume)tasbeehAudioContext.resume();return tasbeehAudioContext;}catch(e){return null;}}
  function stopTasbeehServerAudio(){
    try{if(tasbeehActiveSource){tasbeehActiveSource.stop();tasbeehActiveSource.disconnect();tasbeehActiveSource=null;}}catch(e){}
    try{if(tasbeehActiveAudioEl){tasbeehActiveAudioEl.pause();tasbeehActiveAudioEl.currentTime=0;tasbeehActiveAudioEl=null;}}catch(e){}
  }
  function playDecodedTasbeehBuffer(audioBuf){
    var ctx=primeTasbeehAudio();if(!ctx||!audioBuf)return false;
    try{
      stopTasbeehServerAudio();
      if(window.speechSynthesis)window.speechSynthesis.cancel();
      var src=ctx.createBufferSource();
      src.buffer=audioBuf;
      src.connect(ctx.destination);
      src.onended=function(){if(tasbeehActiveSource===src)tasbeehActiveSource=null;};
      tasbeehActiveSource=src;
      src.start(0);
      return true;
    }catch(e){return false;}
  }
  function playBlobTasbeehAudio(url){
    if(!url)return false;
    try{
      stopTasbeehServerAudio();
      if(window.speechSynthesis)window.speechSynthesis.cancel();
      var el=new Audio(url);
      el.volume=1;
      tasbeehActiveAudioEl=el;
      var p=el.play();
      if(p&&typeof p.catch==='function')p.catch(function(){});
      return true;
    }catch(e){return false;}
  }
  function fetchTasbeehTts(phrase,gender,playWhenReady){
    var g=gender==='female'?'female':'male';
    var key=g+'::'+phrase;
    if(tasbeehDecodedCache[key])return Promise.resolve(tasbeehDecodedCache[key]);
    if(tasbeehBlobCache[key])return Promise.resolve(tasbeehBlobCache[key]);
    if(tasbeehPendingFetches[key])return tasbeehPendingFetches[key];
    var url='/api/tasbeeh/tts?phrase='+encodeURIComponent(phrase)+'&gender='+encodeURIComponent(g);
    var p=fetch(url).then(function(resp){
      if(!resp.ok)throw new Error('TTS HTTP '+resp.status);
      return resp.arrayBuffer();
    }).then(function(buf){
      try{
        var blob=new Blob([buf],{type:'audio/wav'});
        tasbeehBlobCache[key]=URL.createObjectURL(blob);
      }catch(e){}
      var ctx=primeTasbeehAudio();
      if(ctx&&typeof ctx.decodeAudioData==='function'){
        return new Promise(function(resolve){
          ctx.decodeAudioData(buf.slice(0),function(decoded){
            tasbeehDecodedCache[key]=decoded;
            if(playWhenReady)playDecodedTasbeehBuffer(decoded);
            resolve(decoded);
          },function(){
            if(playWhenReady&&tasbeehBlobCache[key])playBlobTasbeehAudio(tasbeehBlobCache[key]);
            resolve(tasbeehBlobCache[key]||null);
          });
        });
      }
      if(playWhenReady&&tasbeehBlobCache[key])playBlobTasbeehAudio(tasbeehBlobCache[key]);
      return tasbeehBlobCache[key]||null;
    }).catch(function(err){
      console.warn('Tasbeeh server TTS unavailable:',err);
      return null;
    }).finally(function(){
      delete tasbeehPendingFetches[key];
    });
    tasbeehPendingFetches[key]=p;
    return p;
  }
  function prefetchTasbeehCurrent(){
    var d=readTasbeeh();
    if(d.soundMode==='male'||d.soundMode==='female'){
      fetchTasbeehTts(d.phrase,d.soundMode,false);
    }
  }
  window.openTasbeeh=function(){if(!window.currentUser)return window.showToast?showToast('⚠️ سجّل الدخول أولاً'):null;if(window.screenHistory)screenHistory.push(currentScreen);showScreen('tasbeehScreen');paintTasbeeh();prefetchTasbeehCurrent();};
  window.tasbeehPhraseChanged=function(){var d=readTasbeeh(),select=document.getElementById('tasbeehPhrase');if(!select)return;d.phrase=tasbeehPhrases.indexOf(select.value)>=0?select.value:'سبحان الله';storeTasbeeh(d);paintTasbeeh();prefetchTasbeehCurrent();};
  window.saveTasbeeh=function(){var d=readTasbeeh(),input=document.getElementById('tasbeehGoal');d.goal=Math.max(1,Math.min(99999,Number(input&&input.value)||33));storeTasbeeh(d);paintTasbeeh();};
  function playTasbeehTone(mode){var ctx=primeTasbeehAudio();if(!ctx||!ctx.createOscillator)return false;try{var now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain(),frequency=mode==='tone-deep'?440:mode==='click'?1100:660,duration=mode==='click'?0.07:0.16;osc.type=mode==='tone-deep'?'triangle':'sine';osc.frequency.value=frequency;gain.gain.setValueAtTime(0.0001,now);gain.gain.exponentialRampToValueAtTime(mode==='click'?0.08:0.12,now+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+duration+0.02);return true;}catch(e){return false;}}
  function updateTasbeehAudioStatus(message){var status=document.getElementById('tasbeehStatus');if(status)status.textContent=message||'';}
  function speakTasbeeh(phrase,preferredVoiceURI,genderHint){
    if(!('speechSynthesis' in window)||typeof window.SpeechSynthesisUtterance!=='function')return false;
    var voice=chooseTasbeehVoice(genderHint);
    if(preferredVoiceURI){var voices=getTasbeehVoices();voice=voices.filter(function(v){return String(v.voiceURI||v.name||'')===preferredVoiceURI;})[0]||voice;}
    if(!voice)return false;
    try{
      window.speechSynthesis.cancel();
      var utterance=new window.SpeechSynthesisUtterance(phrase);
      utterance.lang=voice.lang||'ar-EG';
      utterance.voice=voice;
      utterance.rate=0.9;
      utterance.pitch=genderHint==='female'?1.22:genderHint==='male'?0.8:1;
      window.speechSynthesis.speak(utterance);
      return true;
    }catch(error){console.warn('تعذر نطق الذكر على هذا الجهاز',error);return false;}
  }
  function playTasbeehGenderVoice(phrase,gender){
    var g=gender==='female'?'female':'male';
    var key=g+'::'+phrase;
    if(tasbeehDecodedCache[key]&&playDecodedTasbeehBuffer(tasbeehDecodedCache[key]))return g==='female'?'صوت أنثى':'صوت ذكر';
    if(tasbeehBlobCache[key]&&playBlobTasbeehAudio(tasbeehBlobCache[key]))return g==='female'?'صوت أنثى':'صوت ذكر';
    fetchTasbeehTts(phrase,g,true);
    if(speakTasbeeh(phrase,null,g))return g==='female'?'صوت أنثى':'صوت ذكر';
    return 'جاري التحميل';
  }
  function playTasbeehFeedback(phrase){
    var mode=readTasbeeh().soundMode||'male';
    if(mode==='male'||mode==='female')return playTasbeehGenderVoice(phrase,mode);
    if(mode.indexOf('voice:')===0&&speakTasbeeh(phrase,mode.slice(6)))return 'نطق عربي';
    if(mode==='speech'&&speakTasbeeh(phrase))return 'نطق عربي';
    if((mode==='tone-soft'||mode==='tone-deep'||mode==='click')&&playTasbeehTone(mode))return mode==='click'?'نقرة خفيفة':'نغمة';
    if((mode==='speech'||mode.indexOf('voice:')===0)&&playTasbeehTone('tone-soft'))return 'نغمة';
    return '';
  }
  window.selectTasbeehGender=function(gender){
    var g=gender==='female'?'female':'male';
    var d=readTasbeeh();
    d.soundMode=g;
    d.soundEnabled=true;
    storeTasbeeh(d);
    primeTasbeehAudio();
    paintTasbeeh();
    var res=playTasbeehGenderVoice(d.phrase,g);
    updateTasbeehAudioStatus(g==='female'?'✅ تم اختيار صوت الأنثى ('+d.phrase+').':'✅ تم اختيار صوت الذكر ('+d.phrase+').');
    if(res==='جاري التحميل')updateTasbeehAudioStatus(g==='female'?'⏳ جاري تجهيز صوت الأنثى وتشغيله...':'⏳ جاري تجهيز صوت الذكر وتشغيله...');
  };
  window.tasbeehSoundChanged=function(){
    var d=readTasbeeh(),select=document.getElementById('tasbeehSoundSelect');
    d.soundMode=select&&select.value||'male';
    storeTasbeeh(d);
    if(window.showToast)showToast('✅ تم اختيار صوت المسبحة.');
    paintTasbeeh();
    prefetchTasbeehCurrent();
  };
  window.testTasbeehSound=function(){
    var d=readTasbeeh();
    primeTasbeehAudio();
    var mode=playTasbeehFeedback(d.phrase);
    if(mode==='صوت ذكر'||mode==='صوت أنثى')updateTasbeehAudioStatus('✅ تم اختبار '+mode+' بنجاح.');
    else if(mode==='جاري التحميل')updateTasbeehAudioStatus('⏳ جاري تجهيز الصوت الآن، سيتم التشغيل تلقائياً...');
    else if(mode==='نطق عربي')updateTasbeehAudioStatus('✅ تم اختبار النطق العربي.');
    else if(mode==='نقرة خفيفة')updateTasbeehAudioStatus('✅ تم اختبار النقرة الخفيفة.');
    else if(mode==='نغمة')updateTasbeehAudioStatus('✅ تم اختبار النغمة المختارة.');
    else updateTasbeehAudioStatus('⚠️ لم يستطع المتصفح تشغيل الصوت. اضغط مرة أخرى بعد السماح بالصوت.');
  };
  window.toggleTasbeehVibration=function(){var d=readTasbeeh(),input=document.getElementById('tasbeehVibration');d.vibrationEnabled=!!(input&&input.checked);storeTasbeeh(d);if(d.vibrationEnabled&&navigator.vibrate)navigator.vibrate(25);paintTasbeeh();};
  window.toggleTasbeehSound=function(){
    var d=readTasbeeh();
    if(!d.soundEnabled){primeTasbeehAudio();prefetchTasbeehCurrent();if(!('speechSynthesis' in window)&&d.soundMode!=='male'&&d.soundMode!=='female'&&!playTasbeehTone(d.soundMode)){if(window.showToast)showToast('الصوت غير مدعوم في هذا المتصفح.');return;}}
    d.soundEnabled=!d.soundEnabled;storeTasbeeh(d);
    if(!d.soundEnabled){stopTasbeehServerAudio();if(window.speechSynthesis)window.speechSynthesis.cancel();}
    paintTasbeeh();
    if(window.showToast)showToast(d.soundEnabled?'🔊 تم تشغيل الصوت. اختر صوت ذكر أو صوت أنثى للتسبيح.':'🔇 تم كتم صوت الذكر');
  };
  window.incrementTasbeeh=function(){
    var d=readTasbeeh();d.count++;storeTasbeeh(d);
    if(d.vibrationEnabled&&navigator.vibrate)navigator.vibrate(25);
    paintTasbeeh();
    if(d.soundEnabled){
      var mode=playTasbeehFeedback(d.phrase);
      if(!mode)updateTasbeehAudioStatus('⚠️ تعذر تشغيل الصوت على هذا المتصفح.');
      else if(mode==='نغمة')updateTasbeehAudioStatus('يعمل الآن بالنغمة الاحتياطية.');
    }
    if(d.goal&&d.count===d.goal&&window.showToast)showToast('🌟 أتممت هدفك!');
  };
  window.tasbeehKeydown=function(event){if(event&&(event.key==='Enter'||event.key===' ')){event.preventDefault();window.incrementTasbeeh();}};
  window.resetTasbeeh=function(){if(!confirm('هل تريد إعادة عداد التسبيح إلى الصفر؟'))return;var d=readTasbeeh();d.count=0;storeTasbeeh(d);stopTasbeehServerAudio();if(window.speechSynthesis)window.speechSynthesis.cancel();paintTasbeeh();};
  if(window.speechSynthesis&&window.speechSynthesis.addEventListener){window.speechSynthesis.addEventListener('voiceschanged',function(){chooseTasbeehVoice();if(document.getElementById('tasbeehSoundSelect'))paintTasbeeh();});}

  var signatureCanvas,signatureContext,drawing=false,signatureData='';
  function initSignatureCanvas(){signatureCanvas=document.getElementById('ownerSignatureCanvas');if(!signatureCanvas||signatureCanvas.dataset.ready)return;signatureCanvas.dataset.ready='1';signatureContext=signatureCanvas.getContext('2d');function resize(){var r=signatureCanvas.getBoundingClientRect(),ratio=window.devicePixelRatio||1;signatureCanvas.width=Math.max(1,Math.round(r.width*ratio));signatureCanvas.height=Math.max(1,Math.round(r.height*ratio));signatureContext.setTransform(ratio,0,0,ratio,0,0);signatureContext.strokeStyle='#183c27';signatureContext.lineWidth=2.2;signatureContext.lineCap='round';signatureContext.lineJoin='round';}resize();window.addEventListener('resize',resize);function point(e){var r=signatureCanvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}signatureCanvas.addEventListener('pointerdown',function(e){drawing=true;signatureCanvas.setPointerCapture(e.pointerId);var p=point(e);signatureContext.beginPath();signatureContext.moveTo(p.x,p.y);});signatureCanvas.addEventListener('pointermove',function(e){if(!drawing)return;var p=point(e);signatureContext.lineTo(p.x,p.y);signatureContext.stroke();});['pointerup','pointercancel','pointerleave'].forEach(function(n){signatureCanvas.addEventListener(n,function(){if(drawing){drawing=false;signatureData=signatureCanvas.toDataURL('image/png');}});});}
  window.clearOwnerSignature=function(){if(signatureContext){signatureContext.clearRect(0,0,signatureCanvas.width,signatureCanvas.height);signatureData='';}};
  function ownerOnly(){if(!window.currentUser||window.currentRole!=='owner'){if(window.showToast)showToast('هذه الخاصية متاحة للمالك فقط.');return false;}return true;}
  window.openCertificates=async function(){if(!window.currentUser)return window.showToast?showToast('⚠️ سجّل الدخول أولاً'):null;var owner=window.currentRole==='owner',area=document.getElementById('certificateOwnerArea'),entry=document.getElementById('openCertificatesFromRewards');if(entry)entry.textContent=owner?'🏅 إصدار شهادة تقدير للطالب أو المعلم':'📜 عرض شهاداتي';area.style.display=owner?'block':'none';document.getElementById('certificatePreview').style.display='none';if(window.screenHistory)screenHistory.push(currentScreen);showScreen('certificatesScreen');initSignatureCanvas();if(owner){var signer=document.getElementById('certificateOwnerName');signer.value=window.currentUser.name||'';await loadCertificateUsers();}await loadCertificates();};
  async function loadCertificateUsers(){var select=document.getElementById('certificateRecipient');select.innerHTML='<option value="">جارٍ تحميل المستخدمين...</option>';try{var db=getDb();if(!db)throw new Error('Firestore unavailable');var snap=await db.collection('users').get(),users=[];snap.forEach(function(doc){var u=doc.data();if(u.role==='student'||u.role==='teacher')users.push({id:doc.id,name:u.name||'مستخدم',role:u.role});});users.sort(function(a,b){return a.name.localeCompare(b.name,'ar');});select.innerHTML='<option value="">اختر الطالب أو المعلم...</option>'+users.map(function(u){return '<option value="'+escapeHtml(u.id)+'" data-name="'+escapeHtml(u.name)+'" data-role="'+u.role+'">'+escapeHtml(u.name)+' — '+(u.role==='teacher'?'معلم':'طالب')+'</option>';}).join('');if(!users.length)select.innerHTML='<option value="">لا يوجد طلاب أو معلمون</option>';}catch(e){console.error(e);select.innerHTML='<option value="">تعذر تحميل المستخدمين</option>';if(window.showToast)showToast('تعذر تحميل قائمة المستخدمين.');}}
  window.createCertificate=async function(){if(!ownerOnly())return;var select=document.getElementById('certificateRecipient'),opt=select.options[select.selectedIndex],reason=document.getElementById('certificateReason').value.trim(),signer=document.getElementById('certificateOwnerName').value.trim();if(!select.value||!opt)return showToast('اختر الطالب أو المعلم أولاً.');if(!reason)return showToast('اكتب سبب التكريم.');if(!signer)return showToast('اكتب اسم المالك الموقّع.');if(!signatureData)return showToast('وقّع الشهادة بخط اليد قبل الإنشاء.');var record={recipientId:select.value,recipientName:opt.dataset.name||opt.textContent.split(' — ')[0],recipientRole:opt.dataset.role||'',reason:reason,ownerId:currentUser.uid,ownerName:signer,signatureData:signatureData,createdAt:new Date().toISOString()};try{var db=getDb();if(!db)throw new Error('Firestore unavailable');var ref=await db.collection('certificates').add(record);record.id=ref.id;showCertificate(record);await loadCertificates();showToast('✅ تم إصدار الشهادة وحفظها.');}catch(e){console.error('createCertificate:',e);showToast('تعذر حفظ الشهادة؛ تحقق من الاتصال وصلاحيات قاعدة البيانات.');}};
  function showCertificate(c){var paper=document.getElementById('certificatePaper');paper.innerHTML='<div><div style="font-size:50px;color:#c69b32">✦</div><div class="certificate-title">شهادة تقدير</div><div style="font-size:16px;margin-top:8px">منصة الأستاذ حافظ التعليمية</div></div><div><div style="font-size:18px">تُمنح هذه الشهادة إلى</div><div class="certificate-name">'+escapeHtml(c.recipientName)+'</div><div style="font-size:14px;color:#69756c">'+(c.recipientRole==='teacher'?'المعلم/ة المتميز/ة':'الطالب/ة المتميز/ة')+'</div><div class="certificate-reason">تقديرًا لـ '+escapeHtml(c.reason)+'</div></div><div style="display:flex;align-items:end;justify-content:space-between;gap:10px"><div style="font-size:12px;color:#657368">'+escapeHtml(new Date(c.createdAt).toLocaleDateString('ar-EG'))+'</div><div style="text-align:center"><img src="'+escapeHtml(c.signatureData)+'" alt="توقيع المالك" style="max-width:190px;height:55px;object-fit:contain;display:block;margin:auto"><div class="certificate-signature">'+escapeHtml(c.ownerName)+'</div><div style="font-size:12px">المالك — منصة الأستاذ حافظ</div></div></div>';document.getElementById('certificatePreview').style.display='block';}
  window.printCertificate=function(){if(!document.getElementById('certificatePaper').innerHTML)return showToast('لا توجد شهادة للطباعة.');window.print();};
  async function loadCertificates(){var box=document.getElementById('certificateList');if(!window.currentUser)return;box.innerHTML='<p style="text-align:center;color:#888">جارٍ تحميل الشهادات...</p>';try{var db=getDb();if(!db)throw new Error('Firestore unavailable');var q=db.collection('certificates');if(window.currentRole!=='owner')q=q.where('recipientId','==',window.currentUser.uid);var snap=await q.get(),rows=[];snap.forEach(function(doc){rows.push(Object.assign({id:doc.id},doc.data()));});rows.sort(function(a,b){return String(b.createdAt||'').localeCompare(String(a.createdAt||''));});box.innerHTML=rows.length?rows.map(function(c){return '<div class="content-item" style="cursor:default"><div class="content-item-icon">🏅</div><div class="content-item-info"><div class="content-item-title">'+escapeHtml(c.recipientName)+' — '+(c.recipientRole==='teacher'?'معلم':'طالب')+'</div><div class="content-item-sub">'+escapeHtml(c.reason)+' · '+escapeHtml(new Date(c.createdAt).toLocaleDateString('ar-EG'))+'</div></div><button class="azkar-done" onclick="viewCertificate(\''+escapeHtml(c.id)+'\')">عرض</button></div>';}).join(''):'<div class="empty-state"><div class="empty-state-icon">📜</div><p>لا توجد شهادات بعد.</p></div>';window.__certificates=rows;}catch(e){console.error('loadCertificates:',e);box.innerHTML='<div class="empty-state">تعذر تحميل الشهادات. تحقق من قواعد Firestore.</div>';}}
  window.viewCertificate=function(id){if(window.currentRole!=='owner'){var list=window.__certificates||[];var c=list.find(function(x){return x.id===id&&x.recipientId===window.currentUser.uid;});if(!c)return showToast('لا تملك صلاحية عرض هذه الشهادة.');showCertificate(c);return;}var own=(window.__certificates||[]).find(function(x){return x.id===id;});if(own)showCertificate(own);};
  window.addEventListener('load',function(){install();});
})();
