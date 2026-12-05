/* Live TV directory. Restricted broadcasters remain inside the TV stage through their official channel pages. */
(function () {
  'use strict';

  var config = window.SUPABASE_CHAT_CONFIG || {};
  var publicClient = null;
  var channels = [];
  var activeHls = null;
  var activeChannel = null;
  var verifiedOwnerSession = null;
  var managerOpen = false;
  var selectedCategory = 'all';
  var categories = {
    all: 'الكل',
    sports: 'رياضة',
    rotana: 'باقة روتانا',
    news: 'أخبار',
    aljazeera: 'باقة الجزيرة',
    nile: 'باقة النيل',
    education: 'تعليم',
    heritage: 'تراث وترفيه',
    custom: 'محطاتي الخاصة'
  };
  var fallbackChannels = [
    // ═══ القنوات الرياضية (تعمل داخل المنصة) ═══
    {
      id: 'bein-sports-xtra-live',
      name: 'beIN SPORTS XTRA — رياضة مفتوحة',
      category: 'sports',
      behavior: 'official-link',
      watch_url: 'https://www.beinsportsxtra.com/',
      description: 'افتح صفحة beIN SPORTS XTRA الرسمية؛ توفر البث المجاني قد يختلف حسب القناة والمنطقة.'
    },
    {
      id: 'bein-sports-xtra-es-live',
      name: 'beIN SPORTS XTRA 2 — مباريات دولية',
      category: 'sports',
      behavior: 'official-link',
      watch_url: 'https://www.beinsportsxtra.com/',
      description: 'افتح صفحة beIN SPORTS XTRA الرسمية؛ توفر البث المجاني قد يختلف حسب القناة والمنطقة.'
    },
    {
      id: 'bein-sports-mena-official',
      name: 'beIN SPORTS — البث الرسمي المفتوح',
      category: 'sports',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCJUCcJUeh0Cz2xyKwkw5Q1w/live',
      description: 'القناة الرسمية لشبكة beIN SPORTS — تفتح تلقائيًا داخل المنصة أثناء المباريات والفعاليات والمؤتمرات المفتوحة.'
    },
    {
      id: 'bein-sports-usa-official',
      name: 'beIN SPORTS USA — بث الأحداث المفتوحة',
      category: 'sports',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UC0YatYmg5JRYzXJPxIdRd8g/live',
      description: 'القناة الرسمية لـ beIN SPORTS USA — تفتح داخل المنصة عند توفر بث مباشر مجاني.'
    },
    {
      id: 'mbc-masr-2-sports-live',
      name: 'MBC مصر 2 — رياضة ومباريات',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-mbc-masr-2/754931856515075b0aabf0e583495c68/index.m3u8',
      description: 'بث مباشر لقناة MBC مصر 2 (مباريات واستوديوهات تحليلية وبرامج).'
    },
    {
      id: 'ktv-sport-live',
      name: 'الكويت الرياضية (KTV Sport)',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://kwtspta.cdn.mangomolo.com/sp/smil:sp.stream.smil/chunklist.m3u8',
      description: 'البث المباشر لقناة الكويت الرياضية — بطولات ومباريات عربية مباشرة.'
    },
    {
      id: 'ktv-sport-plus-live',
      name: 'الكويت الرياضية بلس',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://kwtsplta.cdn.mangomolo.com/spl/smil:spl.stream.smil/chunklist.m3u8',
      description: 'القناة الثانية للرياضة الكويتية — تغطية مباشرة للمنافسات الرياضية.'
    },
    {
      id: 'bahrain-sports-1-live',
      name: 'البحرين الرياضية 1',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8',
      description: 'بث مباشر لقناة البحرين الرياضية الأولى داخل مشغل المنصة.'
    },
    {
      id: 'bahrain-sports-2-live',
      name: 'البحرين الرياضية 2',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8',
      description: 'بث مباشر لقناة البحرين الرياضية الثانية.'
    },
    {
      id: 'oman-sports-live',
      name: 'عُمان الرياضية',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8',
      description: 'البث المباشر لقناة عُمان الرياضية داخل المنصة.'
    },
    {
      id: 'iraqia-sport-live',
      name: 'العراقية الرياضية',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8',
      description: 'البث المباشر لقناة العراقية الرياضية — مباريات وبرامج رياضية.'
    },
    {
      id: 'jordan-sport-live',
      name: 'الأردن الرياضية',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://jrtv-live.ercdn.net/jordansporthd/jordansporthd.m3u8',
      description: 'البث المباشر لقناة الأردن الرياضية.'
    },
    {
      id: 'eurovision-sport-live',
      name: 'Eurovision Sport — بطولات أولمبية',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://amg26268-amg26268c34-amgplt0018.playout.now3.amagi.tv/ts-us-e2-n1/playlist/amg26268-amg26268c34-amgplt0018/playlist.m3u8',
      description: 'بث رياضي مفتوح للبطولات الأوروبية والألعاب الأولمبية.'
    },
    {
      id: 'fubo-sports-live',
      name: 'Fubo Sports — رياضة عالمية',
      category: 'sports',
      behavior: 'hls',
      watch_url: 'https://dnf08l6u6uxnz.cloudfront.net/master.m3u8',
      description: 'قناة رياضية مفتوحة تعمل مباشرة داخل شاشة المنصة.'
    },
    {
      id: 'on-sport-official-live',
      name: 'ON Sport — رياضة مصرية رسمية',
      category: 'sports',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCo2TvjBHS1BtyIkeGGTMe6w',
      description: 'البث الرسمي لقناة ON Sport داخل المنصة عند توفر بث مباشر.'
    },
    {
      id: 'ontime-sports-official-live',
      name: 'ONTime Sports — البث الرسمي',
      category: 'sports',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCKDpgAqxLXCt9tJwWaZS8CQ',
      description: 'البث الرسمي لقناة ONTime Sports داخل المنصة عند توفر بث حي.'
    },
    {
      id: 'fifa-plus-official-live',
      name: 'FIFA+ — مباريات مجانية',
      category: 'sports',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCc-wT5WN6__3k8It-_HM_lA',
      description: 'قناة FIFA+ الرسمية داخل المنصة.'
    },

    // ═══ القنوات الإخبارية (بث حي مباشر داخل المنصة) ═══
    {
      id: 'aljazeera-mubasher-official-live',
      name: 'الجزيرة مباشر — البث الرسمي',
      category: 'aljazeera',
      behavior: 'hls',
      watch_url: 'https://live-hls-apps-ajm-v3-fa.getaj.net/AJM/index.m3u8',
      official_url: 'https://www.aljazeeramubasher.net/',
      description: 'قائمة HLS تصل شبكيًا لكنها لا تعلن CORS؛ قد يتعذر تشغيلها داخل التطبيق. عند الفشل افتح المصدر الرسمي.'
    },
    {
      id: 'aljazeera-arabic-live',
      name: 'الجزيرة الإخبارية — بث حي',
      category: 'aljazeera',
      behavior: 'hls',
      watch_url: 'https://live-hls-apps-aja-v3-fa.getaj.net/AJA/index.m3u8',
      official_url: 'https://www.aljazeera.net/video/live',
      description: 'قائمة HLS تصل شبكيًا لكنها لا تعلن CORS؛ قد يتعذر تشغيلها داخل التطبيق. عند الفشل افتح المصدر الرسمي.'
    },
    {
      id: 'aljazeera-arabic-youtube-live',
      name: 'الجزيرة العربية — البث الرسمي على YouTube',
      category: 'aljazeera',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/watch?v=bNyUyrR0PHo',
      description: 'بث حي منشور على قناة الجزيرة العربية الرسمية؛ قد يتغير توفر البث أو معرّفه.'
    },
    {
      id: 'aljazeera-english-official-live',
      name: 'الجزيرة الإنجليزية — بث رسمي',
      category: 'aljazeera',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/watch?v=gCNeDWCI0vo',
      description: 'البث الرسمي للجزيرة الإنجليزية عبر مشغل YouTube داخل المنصة.'
    },
    {
      id: 'aljazeera-documentary-official-live',
      name: 'الجزيرة الوثائقية — البث الرسمي',
      category: 'aljazeera',
      behavior: 'official-link',
      watch_url: 'https://www.aljazeera.net/video/live/%D8%A7%D9%84%D8%AC%D8%B2%D9%8A%D8%B1%D8%A9-%D8%A7%D9%84%D9%88%D8%AB%D8%A7%D8%A6%D9%82%D9%8A%D8%A9',
      description: 'صفحة البث الرسمية؛ يفتح المصدر خارجيًا لأن موقع الجزيرة يمنع تضمين الصفحة داخل المنصة.'
    },

    // ═══ صفحات البث الرسمية المتاحة من باقة النيل ═══
    {
      id: 'maspero-nile-news-official',
      name: 'النيل للأخبار',
      category: 'nile',
      behavior: 'external',
      watch_url: 'https://www.maspero.eg/stream/1',
      description: 'صفحة البث الرسمية لماسبيرو تُعرض داخل المنصة؛ تشغيل الفيديو نفسه غير مؤكد.'
    },
    {
      id: 'maspero-nile-international-official',
      name: 'النيل الدولية',
      category: 'nile',
      behavior: 'external',
      watch_url: 'https://www.maspero.eg/stream/5',
      description: 'صفحة البث الرسمية لماسبيرو تُعرض داخل المنصة؛ تشغيل الفيديو نفسه غير مؤكد.'
    },
    {
      id: 'maspero-nile-drama-official',
      name: 'النيل للدراما',
      category: 'nile',
      behavior: 'external',
      watch_url: 'https://www.maspero.eg/stream/19',
      description: 'صفحة البث الرسمية لماسبيرو تُعرض داخل المنصة؛ تشغيل الفيديو نفسه غير مؤكد.'
    },
    {
      id: 'maspero-nile-cinema-official',
      name: 'النيل سينما',
      category: 'nile',
      behavior: 'external',
      watch_url: 'https://www.maspero.eg/stream/20',
      description: 'صفحة البث الرسمية لماسبيرو تُعرض داخل المنصة؛ تشغيل الفيديو نفسه غير مؤكد.'
    },
    {
      id: 'alhadath-live',
      name: 'الحدث الإخبارية — بث مباشر',
      category: 'news',
      behavior: 'hls',
      watch_url: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-hadath/2ff87ec4c2f3ede35295a20637d9f8fd/index.m3u8',
      description: 'البث المباشر لقناة الحدث داخل المنصة.'
    },
    {
      id: 'asharq-news-live',
      name: 'الشرق للأخبار — بث مباشر',
      category: 'news',
      behavior: 'hls',
      watch_url: 'https://live-news.asharq.com/asharq.m3u8',
      description: 'بث مباشر لقناة الشرق للأخبار داخل شاشة المنصة.'
    },
    {
      id: 'alghad-tv-live',
      name: 'قناة الغد الإخبارية',
      category: 'news',
      behavior: 'hls',
      watch_url: 'https://eazyvwqssi.erbvr.com/alghadtv/alghadtv.m3u8',
      description: 'البث المباشر لقناة الغد داخل المنصة.'
    },
    {
      id: 'alaraby-one-official-live',
      name: 'العربي 1 — العربي أخبار',
      category: 'news',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UC65i3Fyq91uiUkIS0i5GLNQ/live',
      description: 'البث المباشر لقناة العربي أخبار داخل المنصة.'
    },
    {
      id: 'alaraby-two-official-live',
      name: 'العربي 2 — ثقافة وترفيه',
      category: 'heritage',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCuCtlmcyOPNqdBf_FfrS7kg/live',
      description: 'البث المباشر لقناة العربي 2 داخل المنصة.'
    },
    {
      id: 'extra-news-official-live',
      name: 'إكسترا نيوز — البث الرسمي',
      category: 'news',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UC65F33K2cXk9hGDbOQYhTOw/live',
      description: 'البث المباشر الرسمي لقناة إكسترا نيوز داخل المنصة.'
    },

    // ═══ القنوات التعليمية والقرآن الكريم ═══
    {
      id: 'qatar-quran-tv-live',
      name: 'تلفزيون قطر للقرآن الكريم',
      category: 'education',
      behavior: 'hls',
      watch_url: 'https://qatartv.akamaized.net/hls/live/20000612/qtvquran/master.m3u8',
      description: 'تلاوات قرآنية مباركة على مدار الساعة داخل المنصة.'
    },
    {
      id: 'iqraa-quran-live',
      name: 'قناة اقرأ للقرآن الكريم',
      category: 'education',
      behavior: 'hls',
      watch_url: 'https://playlist.fasttvcdn.com/pl/dlkqw1ftuvuuzkcb4pxdcg/Iqraafasttv2/playlist.m3u8',
      description: 'بث مباشر لتلاوات القرآن الكريم داخل شاشة المنصة.'
    },
    {
      id: 'saudi-thaqafiya-live',
      name: 'السعودية الثقافية',
      category: 'education',
      behavior: 'hls',
      watch_url: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-thaqafeyyah/28c0d2a20dbf1dc049ce15d3973f494b/index.m3u8',
      description: 'برامج ثقافية ومعرفية وتاريخية مباشرة داخل المنصة.'
    },
    {
      id: 'maspero-channel-one-official',
      name: 'القناة الأولى المصرية — بث رسمي',
      category: 'education',
      behavior: 'external',
      watch_url: 'https://geo.dailymotion.com/player/xi5eg.html?video=x856hbh',
      description: 'مشغل رسمي يعمل مباشرة داخل شاشة المنصة.'
    },
    {
      id: 'moe-madrasetna-official',
      name: 'قناة مدرستنا الرسمية',
      category: 'education',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCnxju7_Ug6VbC6en6tBL6Aw',
      description: 'قناة تعليمية تابعة لوزارة التربية والتعليم داخل المنصة.'
    },
    {
      id: 'moe-edu-stream',
      name: 'قناة وزارة التعليم التعليمية',
      category: 'education',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCGgeDgjIJ3GXZcLUnExAybw',
      description: 'قناة التسجيلات التعليمية الرسمية لوزارة التربية والتعليم.'
    },
    {
      id: 'nasa-official-live',
      name: 'NASA الرسمي — علوم وفضاء',
      category: 'education',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCLA_DiR1FfKNvjuUpBHmylQ/live',
      description: 'بث NASA الرسمي للعلوم والفضاء داخل مشغل المنصة؛ يتوفر حسب جدول البث.'
    },
    {
      id: 'aljazeera-english-official-live',
      name: 'الجزيرة الإنجليزية — أخبار مباشرة',
      category: 'news',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/watch?v=gCNeDWCI0vo',
      description: 'البث المباشر الرسمي من قناة الجزيرة الإنجليزية داخل المنصة.'
    },
    {
      id: 'natgeo-kids-official-live',
      name: 'Nat Geo Kids — أطفال وعلوم',
      category: 'education',
      behavior: 'youtube',
      watch_url: 'https://www.youtube.com/channel/UCXVCgDuD_QCkI7gTKU7-tpg',
      description: 'علوم وحيوانات وتجارب للأطفال داخل المنصة.'
    },

    // ═══ التراث والأسرة والأطفال ═══
    {
      id: 'mbc-masr-live',
      name: 'MBC مصر — بث مباشر',
      category: 'heritage',
      behavior: 'hls',
      watch_url: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-mbc-masr/956eac069c78a35d47245db6cdbb1575/index.m3u8',
      description: 'البث المباشر لقناة MBC مصر داخل شاشة المنصة.'
    },
    // ═══ باقة قنوات روتانا (بث حي مباشر داخل المنصة) ═══
    {
      id: 'rotana-cinema-live',
      name: 'روتانا سينما (السعودية) — أفلام عربية',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-cinema',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-cinema-egypt-live',
      name: 'روتانا سينما (مصر) — بث مباشر',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-cinemamasr',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-comedy-live',
      name: 'روتانا كوميدي — بث مباشر',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-comedy',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-classic-official',
      name: 'روتانا كلاسيك — تراث السينما',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-classical',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-drama-live',
      name: 'روتانا دراما — مسلسلات عربية',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-drama',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-khaleejia-live',
      name: 'روتانا خليجية — برامج ودراما',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-khaleejiya',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-music-live',
      name: 'روتانا موسيقى — بث مباشر',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-music',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-clip-live',
      name: 'روتانا كليب — بث مباشر',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-clip',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-lbc-sat-live',
      name: 'روتانا LBC الفضائية — منوعات',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-lbc',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'rotana-resalah-live',
      name: 'قناة الرسالة (شبكة روتانا) — دينية وثقافية',
      category: 'rotana',
      behavior: 'rotana',
      watch_url: 'https://rotana.net/en/channels/#/live/rotana-risala',
      description: 'صفحة روتانا الرسمية داخل مساحة العرض؛ توفر البث يعتمد على القناة والمنطقة.'
    },
    {
      id: 'atfal-mawaheb-live',
      name: 'أطفال ومواهب — برامج أطفال',
      category: 'heritage',
      behavior: 'hls',
      watch_url: 'https://5aafcc5de91f1.streamlock.net/atfal1.com/atfal2/playlist.m3u8',
      description: 'قناة أطفال ومواهب التعليمية والترفيهية داخل المنصة.'
    },
    {
      id: 'al-saudiya-live',
      name: 'القناة السعودية الأولى',
      category: 'heritage',
      behavior: 'hls',
      watch_url: 'https://shd-gcp-live.edgenextcdn.net/live/bitmovin-saudi-tv/2ad66056b51fd8c1b624854623112e43/index.m3u8',
      description: 'البث المباشر للقناة السعودية الأولى داخل المنصة.'
    }
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function ownerRole() {
    var value = '';
    try { value = typeof currentRole !== 'undefined' ? currentRole : ''; } catch (_) {}
    value = String(value || window.currentRole || (window.currentUser && window.currentUser.role) || '').toLowerCase();
    return value === 'owner';
  }

  function notify(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
    else console.log('[tv-channels]', message);
  }

  function safeHttps(value) {
    try {
      var url = new URL(String(value || '').trim());
      if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 2048) return '';
      return url.href;
    } catch (_) { return ''; }
  }

  function getPublicClient() {
    var sdk = window.supabase;
    if (!sdk || typeof sdk.createClient !== 'function' || !config.url || !config.publishableKey) {
      throw new Error('تعذر تحميل خدمة القنوات. افتحي المنصة مع الإنترنت ثم أعيدي المحاولة.');
    }
    if (!publicClient) {
      publicClient = sdk.createClient(config.url, config.publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    }
    return publicClient;
  }

  function ensureScreen() {
    var screen = document.getElementById('tvChannelsScreen');
    if (screen) return screen;
    screen = document.createElement('div');
    screen.id = 'tvChannelsScreen';
    screen.className = 'screen';
    var styles = document.createElement('style');
    styles.id = 'tvChannelStyles';
    styles.textContent = `
      #tvChannelsScreen .tv-console{background:#111827;border-radius:24px;padding:10px;box-shadow:0 14px 35px rgba(15,23,42,.25);margin-bottom:14px}
      #tvChannelsScreen .tv-live-stage{position:relative;display:grid;place-items:center;width:100%;height:56.25vw;height:min(56.25vw,62svh,62dvh);max-height:520px;min-height:180px;aspect-ratio:auto;overflow:hidden;border-radius:17px;background:radial-gradient(circle at 50% 35%,#164e63,#020617 70%);color:#fff;text-align:center}
      #tvChannelsScreen .tv-live-stage video,#tvChannelsScreen .tv-live-stage iframe{display:block;width:100%;height:100%;min-width:0;min-height:0;border:0;object-fit:contain;background:#000}
      #tvChannelsScreen .tv-stage-placeholder{padding:25px;color:#d1fae5}.tv-stage-placeholder strong{display:block;font-size:25px;margin:8px 0}.tv-stage-placeholder span{font-size:12px;color:#b6c8d0}
      #tvChannelsScreen .tv-live-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#fff;padding:10px 5px 2px;font-size:13px}.tv-live-dot{width:9px;height:9px;background:#ef4444;border-radius:50%;display:inline-block;margin-left:5px;box-shadow:0 0 0 4px rgba(239,68,68,.18)}
      #tvChannelsScreen .tv-source-link{display:block;margin:8px 3px 0;padding:8px 10px;border-radius:9px;background:#263238;color:#fff;text-decoration:none;text-align:center;font:700 12px Cairo,Arial,sans-serif}
      #tvChannelsScreen .tv-channel-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:12px;padding:5px 2px 12px;align-items:stretch}
      #tvChannelsScreen .tv-channel-strip::-webkit-scrollbar{height:5px}#tvChannelsScreen .tv-channel-strip::-webkit-scrollbar-thumb{background:#80cbc4;border-radius:8px}
      #tvChannelsScreen .tv-channel-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
      #tvChannelsScreen .tv-channel-card{position:relative;overflow:hidden;min-width:0;display:flex;flex-direction:column;border:1px solid #dce9e7;border-radius:16px;background:linear-gradient(145deg,#fff 0%,#fbfefd 100%);box-shadow:0 7px 22px rgba(0,77,64,.08);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
      #tvChannelsScreen .tv-channel-card:before{content:"";position:absolute;inset:0 0 auto;height:4px;background:linear-gradient(90deg,#00796b,#4db6ac)}
      #tvChannelsScreen .tv-channel-card[data-category="sports"]:before{background:linear-gradient(90deg,#d84343,#ffb74d)}
      #tvChannelsScreen .tv-channel-card[data-category="rotana"]:before{background:linear-gradient(90deg,#991b1b,#d97706)}
      #tvChannelsScreen .tv-channel-card[data-category="news"]:before{background:linear-gradient(90deg,#b71c1c,#ef5350)}
      #tvChannelsScreen .tv-channel-card[data-category="aljazeera"]:before{background:linear-gradient(90deg,#7b1fa2,#f9a825)}
      #tvChannelsScreen .tv-channel-card[data-category="nile"]:before{background:linear-gradient(90deg,#1565c0,#26a69a)}
      #tvChannelsScreen .tv-channel-card[data-category="education"]:before{background:linear-gradient(90deg,#3949ab,#26a69a)}
      #tvChannelsScreen .tv-channel-card[data-category="heritage"]:before{background:linear-gradient(90deg,#8d6e63,#d4a373)}
      #tvChannelsScreen .tv-channel-card[data-category="custom"]:before{background:linear-gradient(90deg,#00897b,#80cbc4)}
      #tvChannelsScreen .tv-channel-card:hover{transform:translateY(-3px);border-color:#80cbc4;box-shadow:0 12px 28px rgba(0,77,64,.14)}
      #tvChannelsScreen .tv-card-open{display:flex;flex:1;flex-direction:column;width:100%;padding:13px 12px 12px;border:0;background:transparent;color:inherit;text-align:right;font:inherit;cursor:pointer}
      #tvChannelsScreen .tv-card-open:focus-visible{outline:3px solid #26a69a;outline-offset:-4px;border-radius:20px}
      #tvChannelsScreen .tv-card-head{display:block;min-height:115px}.tv-channel-info{margin-top:9px}
      #tvChannelsScreen .tv-logo-box{position:relative;display:grid;place-items:center;width:100%;height:82px;overflow:hidden;border:1px solid #edf2f1;border-radius:13px;background:#fff;box-shadow:0 4px 12px rgba(38,50,56,.08)}
      #tvChannelsScreen .tv-logo-box img{display:block;width:100%;height:100%;padding:5px;box-sizing:border-box;object-fit:contain;background:#fff}
      #tvChannelsScreen .tv-logo-fallback{display:none;position:absolute;inset:0;place-items:center;background:linear-gradient(145deg,#e0f2f1,#b2dfdb);color:#00695c;font-size:29px}
      #tvChannelsScreen .tv-brand-bein{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;background:linear-gradient(145deg,#58258b,#32145b);color:#fff;font-family:Arial,sans-serif;font-weight:800;letter-spacing:-1px}
      #tvChannelsScreen .tv-brand-bein strong{font-size:25px;line-height:1}
      #tvChannelsScreen .tv-brand-bein small{margin-top:4px;font-size:9px;letter-spacing:2px}
      #tvChannelsScreen .tv-brand-rotana{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;padding:4px;box-sizing:border-box;background:linear-gradient(145deg,#881337,#450a0a);color:#fff;font-family:Cairo,Arial,sans-serif;font-weight:900;text-align:center}
      #tvChannelsScreen .tv-brand-rotana[data-variant="comedy"]{background:linear-gradient(145deg,#c2410c,#7c2d12)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="classic"]{background:linear-gradient(145deg,#78350f,#451a03)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="drama"]{background:linear-gradient(145deg,#6b21a8,#3b0764)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="khaleejia"]{background:linear-gradient(145deg,#065f46,#022c22)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="music"]{background:linear-gradient(145deg,#1d4ed8,#172554)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="clip"]{background:linear-gradient(145deg,#be185d,#500724)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="lbc"]{background:linear-gradient(145deg,#3730a3,#1e1b4b)}
      #tvChannelsScreen .tv-brand-rotana[data-variant="resalah"]{background:linear-gradient(145deg,#047857,#064e3b)}
      #tvChannelsScreen .tv-brand-rotana strong{font-size:17px;line-height:1.1;color:#fde68a}
      #tvChannelsScreen .tv-brand-rotana small{margin-top:3px;font-size:10px;font-weight:800;letter-spacing:.3px;color:#fff}
      #tvChannelsScreen .tv-channel-info{min-width:0}
      #tvChannelsScreen .tv-category-pill{display:inline-flex;align-items:center;gap:5px;margin-bottom:6px;padding:4px 9px;border-radius:99px;background:#eef7f5;color:#28766d;font-size:10px;font-weight:800}
      #tvChannelsScreen .tv-channel-name{margin:0;color:#203a37;font-size:16px;font-weight:800;line-height:1.45;overflow-wrap:anywhere}
      #tvChannelsScreen .tv-channel-desc{margin:8px 0 0;color:#61716f;font-size:11px;line-height:1.65;min-height:36px}
      #tvChannelsScreen .tv-card-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:15px;padding-top:11px;border-top:1px solid #edf2f1}
      #tvChannelsScreen .tv-card-cta{display:inline-flex;align-items:center;gap:7px;color:#00796b;font-size:12px;font-weight:800}
      #tvChannelsScreen .tv-card-cta-icon{display:grid;place-items:center;width:25px;height:25px;border-radius:50%;background:#e0f2f1;font-size:12px}
      #tvChannelsScreen .tv-card-source{color:#879592;font-size:10px;font-weight:700}
      #tvChannelsScreen .tv-card-admin{display:flex;justify-content:flex-end;padding:0 15px 13px}
      #tvChannelsScreen .tv-card-delete{border:1px solid #ffdde0;border-radius:9px;padding:6px 9px;background:#fff8f8;color:#b71c1c;font:inherit;font-size:11px;font-weight:700;cursor:pointer}
      @media(max-width:700px){#tvChannelsScreen .tv-console{padding:7px;border-radius:18px}#tvChannelsScreen .tv-live-stage{height:56.25vw;height:min(56.25vw,62svh,62dvh);min-height:180px;border-radius:13px}#tvChannelsScreen .tv-channel-strip{grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}#tvChannelsScreen .tv-channel-card{border-radius:11px}#tvChannelsScreen .tv-card-open{padding:5px;align-items:stretch}#tvChannelsScreen .tv-card-head{min-height:0}#tvChannelsScreen .tv-logo-box{height:56px;border-radius:9px}#tvChannelsScreen .tv-channel-info,#tvChannelsScreen .tv-channel-desc,#tvChannelsScreen .tv-card-footer{display:none}#tvChannelsScreen .tv-card-admin{display:none}#tvChannelsScreen .tv-channel-card:before{height:3px}}
      @media (orientation:landscape) and (max-height:600px){#tvChannelsScreen .tv-live-stage{height:calc(100dvh - 175px);min-height:150px;max-height:calc(100dvh - 175px)}#tvChannelsScreen .tv-live-bar{font-size:11px;padding-top:6px}}
      @media(max-width:360px){#tvChannelsScreen .tv-channel-strip{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}#tvChannelsScreen .tv-logo-box{height:50px}#tvChannelsScreen .tv-channel-name{font-size:9px}}
      @media(max-width:700px){#tvChannelsScreen .content{padding:0 0 100px;max-width:none}#tvChannelsScreen .tv-console{margin:0 0 10px;padding:0;border-radius:0;background:#111827}#tvChannelsScreen .tv-live-stage{width:100%;border-radius:0}#tvChannelsScreen .tv-live-bar{padding:8px 10px 2px}#tvChannelsScreen .tv-channel-strip{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:7px!important;padding:4px 10px 14px!important}#tvChannelsScreen .tv-channel-card{min-width:0!important;width:auto!important;display:block!important;border-radius:10px}#tvChannelsScreen .tv-card-open{display:block!important;width:100%;padding:5px!important}#tvChannelsScreen .tv-card-head{display:block!important;min-height:0!important}#tvChannelsScreen .tv-logo-box{width:100%;height:56px;margin:0;border-radius:8px}#tvChannelsScreen .tv-channel-info{display:block!important;margin-top:3px;text-align:center}#tvChannelsScreen .tv-category-pill,#tvChannelsScreen .tv-channel-desc,#tvChannelsScreen .tv-card-footer{display:none!important}#tvChannelsScreen .tv-card-admin{display:flex!important;justify-content:center;padding:0 4px 6px!important}#tvChannelsScreen .tv-card-delete{width:100%;min-height:36px;padding:4px 2px;font-size:9px;line-height:1.2;white-space:normal}#tvChannelsScreen .tv-channel-name{display:block;margin:0;color:#203a37;font-size:10px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
      @media(prefers-reduced-motion:reduce){#tvChannelsScreen .tv-channel-card{transition:none}}
    `;
    screen.innerHTML = `
      <div class="top-bar" style="background:linear-gradient(135deg,#00695C,#26A69A);">
        <button class="icon-btn" onclick="goBack()" aria-label="رجوع">→</button>
        <div class="logo"><span>📺 قنوات مباشرة</span></div>
        <button class="icon-btn" id="tvManageToggle" type="button" onclick="toggleTvManage()" aria-label="إدارة القنوات" title="إدارة القنوات" style="display:none;">⚙️</button>
      </div>
      <div class="content" style="padding:14px;max-width:900px;margin:0 auto;">
        <div style="background:linear-gradient(135deg,#e7f5f2,#f4fbf9);border:1px solid #cce6e1;border-radius:16px;padding:13px 15px;margin-bottom:14px;color:#24524D;font-size:13px;line-height:1.8;">
          يمكن تشغيل بعض القنوات داخل المنصة. إذا لم يسمح المصدر بالتضمين، ستجد رابط الصفحة الرسمية للمشاهدة.
        </div>
        <button id="tvAddChannelCta" type="button" onclick="toggleTvManage()" style="width:100%;border:0;border-radius:14px;padding:13px 15px;margin-bottom:12px;background:linear-gradient(135deg,#00796B,#26A69A);color:#fff;font:inherit;font-weight:800;box-shadow:0 5px 16px rgba(0,121,107,.18);">➕ إضافة قناة إلى محطتي الخاصة</button>
        <div style="background:#FFF8E1;color:#6D4C41;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:12px;line-height:1.8;">اضغط على شعار القناة لفتح مشغلها أو صفحة مصدرها الرسمي. أُضيفت باقتا النيل والجزيرة، وقد يختلف تشغيل بعض البث حسب المصدر والجهاز.</div>
        <div id="tvOwnerPanel" style="display:none;"></div>
        <section class="tv-console" aria-label="مشغل التلفزيون">
          <div id="tvLiveStage" class="tv-live-stage"><div class="tv-stage-placeholder">📺<strong>شاشة التلفزيون</strong><span>اختر قناة من الشريط بالأسفل لبدء المشاهدة</span></div></div>
          <div class="tv-live-bar"><span><span class="tv-live-dot"></span><b id="tvNowTitle">لا توجد قناة مختارة</b></span><div style="display:flex;align-items:center;gap:6px;"><span id="tvNowStatus">جاهز</span><button type="button" id="tvMuteToggleBtn" style="display:none;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:3px 8px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:11px;cursor:pointer;">🔊 الصوت</button><button type="button" id="tvFullscreenBtn" style="display:none;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:3px 8px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:11px;cursor:pointer;">⛶ ملء الشاشة</button></div></div>
        </section>
        <div id="tvCategoryFilters" style="display:flex;gap:7px;overflow:auto;padding:2px 1px 10px;margin-bottom:4px;"></div>
        <div id="tvChannelStatus" role="status" style="padding:12px;color:#607D8B;text-align:center;">جاري تحميل القنوات…</div>
        <div id="tvChannelList" class="tv-channel-strip" aria-label="شريط القنوات"></div>
      </div>`;
    screen.appendChild(styles);
    document.body.appendChild(screen);
    renderFilters();
    return screen;
  }

  function renderFilters() {
    var host = document.getElementById('tvCategoryFilters');
    if (!host) return;
    host.innerHTML = Object.keys(categories).map(function (key) {
      var active = selectedCategory === key;
      return '<button type="button" data-tv-filter="' + esc(key) + '" style="white-space:nowrap;border:1px solid ' + (active ? '#00796B' : '#CFD8DC') + ';border-radius:20px;padding:8px 13px;background:' + (active ? '#00796B' : '#fff') + ';color:' + (active ? '#fff' : '#455A64') + ';font:inherit;font-size:12px;font-weight:700;">' + esc(categories[key]) + '</button>';
    }).join('');
    host.querySelectorAll('[data-tv-filter]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectedCategory = button.getAttribute('data-tv-filter') || 'all';
        renderFilters();
        renderChannels();
      });
    });
  }

  function categoryIcon(category) {
    return category === 'sports' ? '🏆' : category === 'rotana' ? '🎬' : category === 'news' || category === 'aljazeera' ? '📰' : category === 'nile' ? '📺' : category === 'education' ? '🎓' : '📡';
  }

  function defaultLogo(channel) {
    var name = String(channel.name || '').toLowerCase();
    if (name.indexOf('on time') !== -1 || name.indexOf('on sport') !== -1 || name.indexOf('أون') !== -1) return './assets/tv-channels/onsport.webp';
    if (name.indexOf('al ahly') !== -1 || name.indexOf('الأهلي') !== -1) return './assets/tv-channels/alahly-tv.webp';
    if (name.indexOf('madrasetna') !== -1 || name.indexOf('مدرستنا') !== -1) return './assets/tv-channels/madrasetna.webp';
    return '';
  }

  function logoMarkup(channel) {
    var customLogo = safeHttps(channel.logo_url);
    var src = customLogo || defaultLogo(channel);
    var name = String(channel.name || '').toLowerCase();
    if (src) {
      return '<div class="tv-logo-box"><img data-tv-logo src="' + esc(src) + '" alt="شعار ' + esc(channel.name) + '" loading="lazy" decoding="async"><span class="tv-logo-fallback" aria-hidden="true">' + categoryIcon(channel.category) + '</span></div>';
    }
    if (name.indexOf('bein') !== -1 || name.indexOf('بي إن') !== -1 || name.indexOf('بين سبورت') !== -1) {
      var beinSub = name.indexOf('xtra 2') !== -1 ? 'XTRA 2' : name.indexOf('xtra') !== -1 ? 'XTRA LIVE' : name.indexOf('usa') !== -1 ? 'USA LIVE' : 'SPORTS';
      return '<div class="tv-logo-box" aria-label="beIN SPORTS"><span class="tv-brand-bein"><strong>beIN</strong><small>' + esc(beinSub) + '</small></span></div>';
    }
    if (name.indexOf('روتانا') !== -1 || name.indexOf('rotana') !== -1 || name.indexOf('الرسالة') !== -1) {
      var variant = 'cinema';
      var subLabel = 'سينما';
      if (name.indexOf('مصر') !== -1) { variant = 'cinema'; subLabel = 'سينما مصر'; }
      else if (name.indexOf('كوميدي') !== -1 || name.indexOf('comedy') !== -1) { variant = 'comedy'; subLabel = 'كوميدي'; }
      else if (name.indexOf('كلاسيك') !== -1 || name.indexOf('classic') !== -1) { variant = 'classic'; subLabel = 'كلاسيك'; }
      else if (name.indexOf('دراما') !== -1 || name.indexOf('drama') !== -1) { variant = 'drama'; subLabel = 'دراما'; }
      else if (name.indexOf('خليجية') !== -1 || name.indexOf('khaleej') !== -1) { variant = 'khaleejia'; subLabel = 'خليجية'; }
      else if (name.indexOf('موسيقى') !== -1 || name.indexOf('music') !== -1) { variant = 'music'; subLabel = 'موسيقى'; }
      else if (name.indexOf('كليب') !== -1 || name.indexOf('clip') !== -1) { variant = 'clip'; subLabel = 'كليب'; }
      else if (name.indexOf('lbc') !== -1) { variant = 'lbc'; subLabel = 'LBC'; }
      else if (name.indexOf('الرسالة') !== -1 || name.indexOf('resalah') !== -1) { variant = 'resalah'; subLabel = 'الرسالة'; }
      return '<div class="tv-logo-box" aria-label="' + esc(channel.name) + '"><span class="tv-brand-rotana" data-variant="' + esc(variant) + '"><strong>روتانا</strong><small>' + esc(subLabel) + '</small></span></div>';
    }
    return '<div class="tv-logo-box" aria-hidden="true"><span class="tv-logo-fallback" style="display:grid;position:static;">' + categoryIcon(channel.category) + '</span></div>';
  }

  function safeYoutubeId(value) {
    try {
      var url = new URL(String(value || ''));
      var host = url.hostname.toLowerCase().replace(/^www\./, '');
      if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtu.be') return '';
      var id = host === 'youtu.be' ? url.pathname.split('/').filter(Boolean)[0] : url.searchParams.get('v');
      if (!id) {
        var match = url.pathname.match(/^\/(?:embed|live|shorts)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
        id = match && match[1];
      }
      return /^[A-Za-z0-9_-]{11}$/.test(String(id || '')) ? String(id) : '';
    } catch (_) { return ''; }
  }

  function youtubeEmbedUrl(value) {
    var url;
    try { url = new URL(String(value || '')); } catch (_) { return ''; }
    var id = safeYoutubeId(value);
    if (id) return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    var match = url.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{20,})/i);
    if (match) return 'https://www.youtube-nocookie.com/embed/live_stream?channel=' + encodeURIComponent(match[1]) + '&autoplay=1';
    if (url.hostname.toLowerCase().replace(/^www\./, '') === 'youtube.com' && /^\/@[^/]+\/live/i.test(url.pathname)) return url.href;
    return '';
  }

  function channelActionMarkup(channel) {
    var behavior = String(channel.behavior || 'external');
    var url = safeHttps(channel.watch_url);
    if (!url) return '<span class="tv-card-cta" style="color:#B71C1C;">المصدر غير متاح</span>';
    if (behavior === 'rotana') {
      return '<span class="tv-card-cta"><span class="tv-card-cta-icon">▶</span>اختيار القناة داخل التلفزيون</span><span class="tv-card-source">صفحة روتانا الرسمية</span>';
    }
    if (behavior === 'official-link') {
      return '<span class="tv-card-cta"><span class="tv-card-cta-icon">↗</span>مشاهدة من المصدر الرسمي</span><span class="tv-card-source">موقع القناة</span>';
    }
    if (behavior === 'hls' || behavior === 'video') {
      return '<span class="tv-card-cta"><span class="tv-card-cta-icon">▶</span>تشغيل مباشر داخل المنصة</span><span class="tv-card-source">بث حي</span>';
    }
    if (behavior === 'youtube') {
      return '<span class="tv-card-cta"><span class="tv-card-cta-icon">▶</span>مشاهدة عبر YouTube</span><span class="tv-card-source">مشغّل رسمي</span>';
    }
    if (behavior === 'external') {
      return '<span class="tv-card-cta"><span class="tv-card-cta-icon">▶</span>عرض صفحة المصدر</span><span class="tv-card-source">صفحة رسمية</span>';
    }
    return '<span class="tv-card-cta"><span class="tv-card-cta-icon">▶</span>تشغيل القناة</span><span class="tv-card-source">مشغّل داخلي</span>';
  }

  function renderChannels() {
    var host = document.getElementById('tvChannelList');
    var status = document.getElementById('tvChannelStatus');
    if (!host || !status) return;
    var shown = channels.filter(function (channel) {
      return channel.is_active !== false && (selectedCategory === 'all' || channel.category === selectedCategory);
    });
    if (!shown.length) {
      host.innerHTML = '';
      status.textContent = channels.length ? 'لا توجد قنوات في هذا التصنيف.' : 'لا توجد قنوات متاحة الآن.';
      return;
    }
    status.textContent = 'اضغط على شعار القناة أو بطاقتها لفتحها.';
    host.innerHTML = shown.map(function (channel) {
      var logo = logoMarkup(channel);
      var canDelete = ownerRole() && !!verifiedOwnerSession;
      return '<article class="tv-channel-card" data-category="' + esc(channel.category || '') + '">' +
        '<button class="tv-card-open" type="button" data-tv-open="' + esc(channel.id) + '" aria-label="فتح ' + esc(channel.name) + '">' +
          '<div class="tv-card-head">' + logo + '<div class="tv-channel-info"><span class="tv-category-pill">' + categoryIcon(channel.category) + ' ' + esc(categories[channel.category] || 'قناة') + '</span><h3 class="tv-channel-name">' + esc(channel.name) + '</h3></div></div>' +
          (channel.description ? '<p class="tv-channel-desc">' + esc(channel.description) + '</p>' : '') +
          '<div class="tv-card-footer">' + channelActionMarkup(channel) + '</div>' +
        '</button>' +
        (canDelete ? '<div class="tv-card-admin"><button class="tv-card-delete" type="button" data-tv-delete="' + esc(channel.id) + '">حذف القناة</button></div>' : '') +
        '</article>';
    }).join('');
    host.querySelectorAll('[data-tv-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        var item = channels.find(function (channel) { return String(channel.id) === String(button.getAttribute('data-tv-open')); });
        if (!item) return;
        playInTvStage(item);
      });
    });
    host.querySelectorAll('[data-tv-logo]').forEach(function (image) {
      image.addEventListener('error', function () {
        image.hidden = true;
        var fallback = image.parentElement && image.parentElement.querySelector('.tv-logo-fallback');
        if (fallback) fallback.style.display = 'grid';
      });
    });
    host.querySelectorAll('[data-tv-delete]').forEach(function (button) {
      button.addEventListener('click', function () {
        var item = channels.find(function (channel) { return String(channel.id) === String(button.getAttribute('data-tv-delete')); });
        if (item) deleteChannel(item);
      });
    });
  }

  async function loadChannels() {
    var status = document.getElementById('tvChannelStatus');
    if (status) status.textContent = 'جاري تحميل القنوات…';
    // اعرض القنوات الرسمية المضمنة فورًا؛ لا تجعل تأخر Supabase يحوّل الشاشة إلى قائمة فارغة.
    channels = fallbackChannels.slice();
    renderChannels();
    try {
      var remoteChannels = [];
      var offset = 0;
      var pageSize = 500;
      while (offset < 5000) {
        var result = await getPublicClient().from('tv_channels')
          .select('id,name,category,behavior,watch_url,logo_url,description,sort_order,is_active')
          .eq('is_active', true).order('sort_order', { ascending: true }).order('name', { ascending: true }).range(offset, offset + pageSize - 1);
        if (result.error) throw result.error;
        var page = Array.isArray(result.data) ? result.data : [];
        remoteChannels = remoteChannels.concat(page);
        if (page.length < pageSize) break;
        offset += pageSize;
      }
      var fallbackIds = {};
      fallbackChannels.forEach(function (ch) { fallbackIds[String(ch.id)] = true; });
      var filteredRemote = remoteChannels.filter(function (ch) {
        // احتفظ بالنسخة المحلية المحدّثة للقنوات الأساسية حتى تبقى تعمل بالبث المباشر الداخلي
        if (fallbackIds[String(ch.id)]) return false;
        return true;
      });
      channels = fallbackChannels.concat(filteredRemote);
      verifiedOwnerSession = null;
      if (ownerRole() && window.HafezOwnerAuth) {
        try { verifiedOwnerSession = await window.HafezOwnerAuth.getVerifiedSession(); } catch (_) {}
      }
      renderOwnerPanel();
      renderChannels();
    } catch (error) {
      console.error('[tv-channels] load failed', error && error.message || 'unknown error');
      channels = fallbackChannels.slice();
      if (status) status.textContent = 'اضغط على شعار أي قناة لتشغيلها مباشرة داخل المنصة.';
      renderChannels();
    }
  }

  function ownerPanelMarkup() {
    if (!ownerRole()) return '';
    if (!verifiedOwnerSession) {
      return '<section style="background:#E8F5E9;border:1px solid #C8E6C9;border-radius:15px;padding:14px;margin-bottom:12px;">' +
        '<div style="font-weight:800;color:#1B5E20;margin-bottom:6px;">🔐 إدارة القنوات</div>' +
        '<div style="font-size:12px;color:#455A64;line-height:1.8;margin-bottom:10px;">يلزم دخول المالك بكلمة المرور لإضافة أو حذف محطة خاصة. القنوات الرسمية الجاهزة متاحة للمشاهدة دون هذا الإجراء، وصفة الحساب الظاهرة في التطبيق وحدها لا تمنح صلاحية الإدارة.</div>' +
        '<button type="button" id="tvOwnerLoginBtn" style="border:0;border-radius:10px;padding:10px 14px;background:#2E7D32;color:#fff;font:inherit;font-weight:700;">🔐 دخول الإدارة بكلمة المرور</button>' +
        '<div id="tvOwnerAuthStatus" role="status" style="font-size:12px;line-height:1.7;margin-top:8px;"></div></section>';
    }
    return '<section style="background:#E8F5E9;border:1px solid #C8E6C9;border-radius:15px;padding:14px;margin-bottom:12px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><div style="font-weight:800;color:#1B5E20;">✅ دخول المالك مفعّل</div><button type="button" id="tvOwnerLogoutBtn" style="border:1px solid #A5D6A7;border-radius:9px;padding:7px 10px;background:#fff;color:#1B5E20;font:inherit;font-size:12px;">تسجيل خروج الإدارة</button></div>' +
      '<form id="tvChannelForm" style="display:grid;gap:8px;margin-top:12px;">' +
          '<label style="font-size:12px;font-weight:700;color:#455A64;">اسم القناة أو المحطة<input name="name" required maxlength="100" autocomplete="off" placeholder="مثال: محطتي التعليمية" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<label style="font-size:12px;font-weight:700;color:#455A64;">التصنيف<select name="category" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"><option value="custom">محطة خاصة</option><option value="sports">رياضة</option><option value="education">تعليم</option></select></label>' +
          '<label style="font-size:12px;font-weight:700;color:#455A64;">طريقة العرض<select name="behavior" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"><option value="video">فيديو مرفوع من الجهاز (الأسهل)</option><option value="youtube">فيديو YouTube مسموح تضمينه</option><option value="hls">بث HLS أملكه أو أملك إذنًا به</option><option value="external">رابط رسمي خارجي</option></select></label>' +
        '</div>' +
        '<label style="font-size:12px;font-weight:700;color:#455A64;">فيديو القناة من الهاتف (الطريقة الأسهل)<input name="video_file" type="file" accept="video/mp4,video/webm,video/quicktime,video/ogg" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:9px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"><small style="display:block;margin-top:4px;color:#607D8B;line-height:1.7;">اختر «فيديو مرفوع من الجهاز» ثم اختر ملف الفيديو. سيعمل داخل شاشة التلفزيون دون كتابة رابط.</small></label>' +
          '<label style="font-size:12px;font-weight:700;color:#455A64;">رابط HTTPS (اتركيه فارغًا عند رفع فيديو من الجهاز)<input name="watch_url" type="url" maxlength="2048" placeholder="https://..." style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;direction:ltr;text-align:left;"></label>' +
        '<label style="font-size:12px;font-weight:700;color:#455A64;">رابط شعار اختياري<input name="logo_url" type="url" maxlength="2048" placeholder="https://..." style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;direction:ltr;text-align:left;"></label>' +
        '<label style="font-size:12px;font-weight:700;color:#455A64;">وصف مختصر<textarea name="description" maxlength="240" rows="2" placeholder="مثال: بث محاضرات قناتك الخاصة" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;resize:vertical;"></textarea></label>' +
        '<div style="background:#FFF8E1;color:#6D4C41;border-radius:9px;padding:9px;font-size:11px;line-height:1.8;">أضيفي فقط بثًا تملكينه أو لديك إذن صريح لاستخدامه. قنوات beIN وON Time ومدرستنا تفتح من مصادرها الرسمية؛ لا نعيد بثها أو نتجاوز الاشتراك أو قيود التضمين.</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" id="tvChannelPreviewBtn" style="border:1px solid #2E7D32;border-radius:10px;padding:11px;background:#fff;color:#2E7D32;font:inherit;font-weight:800;">👁 معاينة داخل الشاشة</button><button type="submit" style="border:0;border-radius:10px;padding:11px;background:#2E7D32;color:#fff;font:inherit;font-weight:800;">＋ إضافة قناة / محطة</button></div>' +
        '<div id="tvChannelFormStatus" role="status" style="font-size:12px;line-height:1.7;"></div>' +
      '</form></section>';
  }

  function renderOwnerPanel() {
    var panel = document.getElementById('tvOwnerPanel');
    var toggle = document.getElementById('tvManageToggle');
    if (!panel || !toggle) return;
    var xtreamManager = panel.querySelector('#tvXtreamManager');
    if (!ownerRole()) {
      if (xtreamManager) xtreamManager.remove();
      panel.style.display = 'none';
      toggle.style.display = 'none';
      return;
    }
    toggle.style.display = 'flex';
    toggle.setAttribute('aria-expanded', managerOpen ? 'true' : 'false');
    panel.style.display = managerOpen ? 'block' : 'none';
    panel.innerHTML = managerOpen ? ownerPanelMarkup() : '';
    if (xtreamManager && managerOpen) panel.appendChild(xtreamManager);
    var loginButton = document.getElementById('tvOwnerLoginBtn');
    if (loginButton) loginButton.addEventListener('click', function () {
      if (!window.HafezOwnerAuth || !window.HafezOwnerAuth.requestPasswordLogin) return notify('خدمة تسجيل دخول المالك غير جاهزة.');
      window.HafezOwnerAuth.requestPasswordLogin('tvOwnerAuthStatus').then(async function (ok) {
        if (!ok) return;
        try { verifiedOwnerSession = await window.HafezOwnerAuth.getVerifiedSession(); } catch (_) { verifiedOwnerSession = null; }
        renderOwnerPanel();
        renderChannels();
      });
    });
    var logoutButton = document.getElementById('tvOwnerLogoutBtn');
    if (logoutButton) logoutButton.addEventListener('click', async function () {
      try {
        await window.HafezOwnerAuth.signOut();
        verifiedOwnerSession = null;
        renderOwnerPanel();
        renderChannels();
        notify('تم تسجيل خروج الإدارة.');
      } catch (_) { notify('تعذر تسجيل الخروج الآن.'); }
    });
    var form = document.getElementById('tvChannelForm');
    if (form) form.addEventListener('submit', addChannel);
    var previewButton = document.getElementById('tvChannelPreviewBtn');
    if (previewButton) previewButton.addEventListener('click', previewChannelForm);
  }

  async function ownerSession() {
    if (!ownerRole() || !window.HafezOwnerAuth) return null;
    verifiedOwnerSession = await window.HafezOwnerAuth.getVerifiedSession();
    if (!verifiedOwnerSession) throw new Error('سجّلي دخول الإدارة بكلمة المرور أولًا.');
    return verifiedOwnerSession;
  }

  async function adminRequest(payload) {
    var session = await ownerSession();
    var base = String(config.url || '').replace(/\/$/, '');
    var response = await fetch(base + '/functions/v1/tv-channel-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.publishableKey,
        'Authorization': 'Bearer ' + session.access_token
      },
      body: JSON.stringify(payload)
    });
    var body;
    try { body = await response.json(); } catch (_) { body = {}; }
    if (!response.ok || !body.ok) throw new Error(body.error || 'تعذر تنفيذ العملية.');
    return body.data;
  }

  function previewChannelForm() {
    var form = document.getElementById('tvChannelForm');
    var status = document.getElementById('tvChannelFormStatus');
    if (!form) return;
    var data = new FormData(form);
    var url = String(data.get('watch_url') || '').trim();
    var behavior = String(data.get('behavior') || 'external');
    var file = form.querySelector('[name="video_file"]') && form.querySelector('[name="video_file"]').files[0];
    if (behavior === 'video' && file) {
      url = URL.createObjectURL(file);
    }
    if (!url || !safeHttps(url)) {
      if (status) { status.textContent = 'للمعاينة: أدخلي رابط HTTPS أو اختاري ملف فيديو أولًا.'; status.style.color = '#B71C1C'; }
      return;
    }
    playInTvStage({ id: 'preview', name: String(data.get('name') || 'معاينة القناة'), behavior: behavior, watch_url: url, logo_url: String(data.get('logo_url') || ''), description: String(data.get('description') || '') });
    if (status) { status.textContent = 'تم تشغيل المعاينة داخل شاشة التلفزيون. لم تُحفظ القناة بعد.'; status.style.color = '#1B5E20'; }
  }

  async function addChannel(event) {
    event.preventDefault();
    var form = event.currentTarget;
    var data = new FormData(form);
    var videoFile = form.querySelector('[name="video_file"]') && form.querySelector('[name="video_file"]').files[0];
    var status = document.getElementById('tvChannelFormStatus');
    var input = {
      action: 'add',
      name: String(data.get('name') || '').trim(),
      category: String(data.get('category') || 'custom'),
      behavior: String(data.get('behavior') || 'external'),
      watch_url: String(data.get('watch_url') || '').trim(),
      logo_url: String(data.get('logo_url') || '').trim(),
      description: String(data.get('description') || '').trim()
    };
    if (input.behavior === 'video' && videoFile) {
      if (!/^video\/(mp4|webm|quicktime|ogg)$/i.test(String(videoFile.type || '')) || videoFile.size > 50 * 1024 * 1024) {
        if (status) { status.textContent = 'اختاري فيديو MP4 أو WebM أو MOV أو OGG لا يتجاوز 50 ميجابايت.'; status.style.color = '#B71C1C'; }
        return;
      }
      if (status) { status.textContent = 'جاري رفع فيديو القناة…'; status.style.color = '#455A64'; }
      try {
        if (typeof window.uploadFile !== 'function') throw new Error('خدمة رفع الملفات غير جاهزة');
        input.watch_url = await window.uploadFile(videoFile, 'tv-channels/videos');
      } catch (error) {
        if (status) { status.textContent = error.message || 'تعذر رفع فيديو القناة.'; status.style.color = '#B71C1C'; }
        return;
      }
    }
    if (!input.name || !safeHttps(input.watch_url) || input.logo_url && !safeHttps(input.logo_url)) {
      if (status) { status.textContent = 'اكتبي اسم القناة واختاري فيديو أو أدخلي رابط HTTPS صالحًا.'; status.style.color = '#B71C1C'; }
      return;
    }
    if (status) { status.textContent = 'جاري إضافة المحطة…'; status.style.color = '#455A64'; }
    try {
      await adminRequest(input);
      form.reset();
      if (status) { status.textContent = 'تمت الإضافة بنجاح.'; status.style.color = '#1B5E20'; }
      await loadChannels();
    } catch (error) {
      if (status) { status.textContent = error.message || 'تعذرت الإضافة.'; status.style.color = '#B71C1C'; }
    }
  }

  async function deleteChannel(channel) {
    if (!window.confirm('حذف «' + String(channel.name || 'القناة') + '» من قائمة القنوات؟')) return;
    try {
      await adminRequest({ action: 'delete', id: String(channel.id) });
      notify('تم حذف القناة.');
      await loadChannels();
    } catch (error) {
      notify(error.message || 'تعذر حذف القناة.');
    }
  }

  function loadHlsJs() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (window.__ta3lemyHlsLoading) return window.__ta3lemyHlsLoading;
    window.__ta3lemyHlsLoading = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.6.15/dist/hls.min.js';
      script.onload = function () { resolve(window.Hls || null); };
      script.onerror = function () { reject(new Error('HLS player download failed')); };
      document.head.appendChild(script);
    });
    return window.__ta3lemyHlsLoading;
  }

  function playInTvStage(channel) {
    var stage = document.getElementById('tvLiveStage');
    var title = document.getElementById('tvNowTitle');
    var status = document.getElementById('tvNowStatus');
    var muteBtn = document.getElementById('tvMuteToggleBtn');
    var fsBtn = document.getElementById('tvFullscreenBtn');
    var url = safeHttps(channel && channel.watch_url);
    if (!stage || !url) { notify('مصدر القناة غير متاح حاليًا.'); return; }
    if (activeHls) { try { activeHls.destroy(); } catch (_) {} activeHls = null; }
    activeChannel = channel;
    var oldSourceLink = stage.parentNode && stage.parentNode.querySelector('.tv-source-link');
    if (oldSourceLink) oldSourceLink.remove();
    stage.innerHTML = '';
    if (muteBtn) muteBtn.style.display = 'none';
    if (fsBtn) fsBtn.style.display = 'none';
    if (title) title.textContent = channel.name || 'القناة';
    if (status) status.textContent = 'جاري تشغيل البث داخل المنصة…';

    if (channel.behavior === 'rotana') {
      var rotanaChannels = channels.filter(function (item) {
        return item && item.is_active !== false && item.category === 'rotana' && safeHttps(item.watch_url);
      });
      var rotanaBox = document.createElement('div');
      rotanaBox.className = 'tv-stage-placeholder';
      rotanaBox.style.cssText = 'height:100%;min-height:320px;display:flex;flex-direction:column;gap:12px;padding:14px;box-sizing:border-box;';
      var rotanaHeading = document.createElement('strong');
      rotanaHeading.textContent = 'باقة روتانا داخل مساحة العرض';
      var rotanaNote = document.createElement('span');
      rotanaNote.textContent = 'اختر أي قناة من الأزرار التالية. سيتم تحميل صفحة القناة الرسمية هنا دون فتح نافذة خارجية.';
      var rotanaChoices = document.createElement('div');
      rotanaChoices.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;';
      rotanaChannels.forEach(function (item) {
        var choice = document.createElement('button');
        choice.type = 'button';
        choice.textContent = item.name || 'قناة روتانا';
        choice.style.cssText = 'border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:8px 10px;background:#16213b;color:#fff;cursor:pointer;';
        choice.setAttribute('aria-label', 'اختيار ' + String(item.name || 'قناة روتانا'));
        choice.onclick = function () { playInTvStage(item); };
        if (String(item.id) === String(channel.id)) choice.style.background = '#9b6cff';
        rotanaChoices.appendChild(choice);
      });
      var rotanaFrame = document.createElement('iframe');
      rotanaFrame.src = url;
      rotanaFrame.title = String(channel.name || 'قنوات روتانا');
      rotanaFrame.allow = 'autoplay; fullscreen; picture-in-picture';
      rotanaFrame.referrerPolicy = 'strict-origin-when-cross-origin';
      rotanaFrame.allowFullscreen = true;
      rotanaFrame.style.cssText = 'width:100%;flex:1;min-height:220px;border:0;border-radius:12px;background:#000;';
      rotanaBox.appendChild(rotanaHeading);
      rotanaBox.appendChild(rotanaNote);
      rotanaBox.appendChild(rotanaChoices);
      rotanaBox.appendChild(rotanaFrame);
      stage.appendChild(rotanaBox);
      if (status) status.textContent = 'صفحة روتانا الرسمية تعمل داخل مساحة العرض.';
      return;
    }

    if (channel.behavior === 'official-link') {
      var officialBox = document.createElement('div');
      officialBox.className = 'tv-stage-placeholder';
      var officialHeading = document.createElement('strong');
      officialHeading.textContent = 'مشاهدة من الموقع الرسمي';
      var officialNote = document.createElement('span');
      officialNote.textContent = 'سيفتح مصدر القناة الرسمي في نافذة جديدة، وقد يختلف توفر البث حسب المنطقة.';
      var officialAnchor = document.createElement('a');
      officialAnchor.className = 'tv-source-link';
      officialAnchor.href = url;
      officialAnchor.target = '_blank';
      officialAnchor.rel = 'noopener noreferrer';
      officialAnchor.textContent = 'فتح موقع القناة الرسمي';
      officialBox.appendChild(officialHeading);
      officialBox.appendChild(officialNote);
      officialBox.appendChild(officialAnchor);
      stage.appendChild(officialBox);
      if (status) status.textContent = 'المشاهدة من المصدر الرسمي';
      return;
    }

    if (channel.behavior === 'youtube') {
      var embedUrl = youtubeEmbedUrl(url);
      if (!embedUrl) {
        if (status) status.textContent = 'رابط YouTube غير قابل للتضمين';
        stage.innerHTML = '<div class="tv-stage-placeholder">⚠️<strong>لا يمكن تشغيل هذه القناة</strong><span>تأكد من أن البث يسمح بالتضمين الداخلي.</span></div>';
        return;
      }
      var frame = document.createElement('iframe');
      frame.src = embedUrl;
      frame.title = String(channel.name || 'مشغل القناة');
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      stage.appendChild(frame);
      if (status) status.textContent = 'مشغل YouTube مفتوح داخل المنصة؛ تحقق من توفر البث.';
      return;
    }

    if (channel.behavior === 'external') {
      var externalFrame = document.createElement('iframe');
      externalFrame.src = url;
      externalFrame.title = String(channel.name || 'القناة');
      externalFrame.allow = 'autoplay; fullscreen; picture-in-picture';
      externalFrame.referrerPolicy = 'strict-origin-when-cross-origin';
      externalFrame.style.cssText = 'width:100%;height:100%;border:0;background:#000;';
      externalFrame.onload = function () {
        if (status) status.textContent = 'صفحة المصدر مفتوحة داخل المنصة؛ تحقق من ظهور البث.';
      };
      stage.appendChild(externalFrame);
      var officialPageLink = document.createElement('a');
      officialPageLink.className = 'tv-source-link';
      officialPageLink.href = url;
      officialPageLink.target = '_blank';
      officialPageLink.rel = 'noopener noreferrer';
      officialPageLink.textContent = 'فتح صفحة القناة الرسمية إذا لم يظهر البث';
      stage.parentNode.insertBefore(officialPageLink, stage.nextSibling);
      if (status) status.textContent = 'جاري تحميل صفحة المصدر الرسمية داخل المنصة…';
      return;
    }

    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    video.muted = false;
    video.preload = 'auto';
    stage.appendChild(video);

    if (muteBtn) {
      muteBtn.style.display = 'inline-block';
      muteBtn.textContent = video.muted ? '🔇 صامت' : '🔊 الصوت';
      muteBtn.onclick = function () {
        video.muted = !video.muted;
        muteBtn.textContent = video.muted ? '🔇 صامت' : '🔊 الصوت';
      };
    }
    if (fsBtn) {
      fsBtn.style.display = 'inline-block';
      fsBtn.onclick = function () {
        if (video.requestFullscreen) video.requestFullscreen().catch(function () {});
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      };
    }

    video.addEventListener('playing', function () {
      if (status) status.textContent = '🔴 بث مباشر داخل المنصة';
    });

    function startPlayback() {
      video.play().catch(function () {
        // إذا منع المتصفح التشغيل بالصوت، ابدأ مكتومًا ثم يضغط المستخدم على زر الصوت
        video.muted = true;
        if (muteBtn) muteBtn.textContent = '🔇 اضغط للصوت';
        video.play().catch(function () {
          if (status) status.textContent = 'اضغط زر التشغيل ▶';
        });
      });
    }

    if (channel.behavior === 'video') {
      video.src = url;
      video.addEventListener('error', function () { if (status) status.textContent = 'تعذر تشغيل هذا الفيديو'; });
      startPlayback();
      return;
    }

    if (typeof stage.scrollIntoView === 'function') {
      try { stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
    }

    var candidateUrls = [url];
    var extraUrl = safeHttps(channel && channel.fallback_url);
    if (extraUrl && extraUrl !== url) candidateUrls.push(extraUrl);

    var attemptQueue = candidateUrls.map(function (u) { return { src: u }; });
    var attemptIdx = 0;

    function showOfficialPageFallback() {
      var officialUrl = safeHttps(channel && channel.official_url);
      stage.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'tv-stage-placeholder';
      var heading = document.createElement('strong');
      heading.textContent = officialUrl ? 'تعذر تشغيل البث داخل المنصة' : 'البث متوقف مؤقتًا';
      var note = document.createElement('span');
      note.textContent = officialUrl ? 'المصدر لا يسمح بالتشغيل هنا؛ استخدم الصفحة الرسمية.' : 'جرّب قناة أخرى من القائمة بالأسفل.';
      box.appendChild(heading);
      box.appendChild(note);
      if (officialUrl) {
        var source = document.createElement('a');
        source.className = 'tv-source-link';
        source.href = officialUrl;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = 'فتح البث من المصدر الرسمي';
        box.appendChild(source);
      }
      stage.appendChild(box);
      if (status) status.textContent = officialUrl ? 'تعذر التشغيل الداخلي؛ يتوفر رابط المصدر الرسمي' : 'البث متوقف مؤقتًا من المصدر';
    }

    function tryNextSource() {
      attemptIdx += 1;
      if (attemptIdx < attemptQueue.length) {
        var nextAttempt = attemptQueue[attemptIdx];
        if (status) status.textContent = 'جاري تجربة المصدر البديل…';
        attachHls(nextAttempt.src);
      } else {
        showOfficialPageFallback();
      }
    }

    function attachHls(sourceUrl) {
      if (activeHls) { try { activeHls.destroy(); } catch (_) {} activeHls = null; }
      if (video.canPlayType('application/vnd.apple.mpegurl') && !window.Hls) {
        video.src = sourceUrl;
        startPlayback();
        return;
      }
      loadHlsJs().then(function (Hls) {
        if (!Hls || !Hls.isSupported()) {
          if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = sourceUrl;
            startPlayback();
            return;
          }
          throw new Error('HLS unsupported');
        }
        activeHls = new Hls({ enableWorker: true, lowLatencyMode: true });
        activeHls.loadSource(sourceUrl);
        activeHls.attachMedia(video);
        activeHls.on(Hls.Events.MANIFEST_PARSED, function () {
          startPlayback();
        });
        activeHls.on(Hls.Events.ERROR, function (_event, data) {
          if (data && data.fatal) {
            tryNextSource();
          }
        });
      }).catch(function () { tryNextSource(); });
    }

    video.addEventListener('error', function () {
      tryNextSource();
    });

    attachHls(attemptQueue[0].src);
  }

  function openPlayer(channel) {
    var overlay = document.createElement('div');
    overlay.id = 'tvPlayerOverlay';
    overlay.dir = 'rtl';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:12px;font-family:Cairo,Arial,sans-serif;';
    var panel = document.createElement('section');
    panel.style.cssText = 'width:min(920px,100%);background:#101820;color:#fff;border-radius:16px;padding:12px;box-sizing:border-box;';
    var heading = document.createElement('div');
    heading.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;';
    var title = document.createElement('strong');
    title.textContent = channel.name || 'مشاهدة القناة';
    var close = document.createElement('button');
    close.type = 'button'; close.textContent = 'إغلاق';
    close.style.cssText = 'border:0;border-radius:9px;padding:8px 12px;background:#fff;color:#263238;font:inherit;font-weight:700;';
    close.onclick = function () { overlay.remove(); };
    heading.appendChild(title); heading.appendChild(close);
    panel.appendChild(heading);
    var frame = document.createElement('div');
    frame.style.cssText = 'width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;display:grid;place-items:center;';
    panel.appendChild(frame);
    overlay.appendChild(panel);
    overlay.addEventListener('click', function (event) { if (event.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    var url = safeHttps(channel.watch_url);
    if (!url) { frame.textContent = 'الرابط غير صالح.'; return; }

    if (channel.behavior === 'youtube') {
      var videoId = safeYoutubeId(url);
      if (!videoId) { frame.textContent = 'اختاري رابط فيديو YouTube قابلًا للتضمين.'; return; }
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?autoplay=1&rel=0';
      iframe.title = String(channel.name || 'YouTube player');
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'border:0;width:100%;height:100%;';
      frame.appendChild(iframe);
      return;
    }

    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.style.cssText = 'width:100%;height:100%;background:#000;';
    frame.appendChild(video);
    if (channel.behavior === 'video') {
      video.src = url;
      return;
    }
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      return;
    }
    loadHlsJs().then(function (Hls) {
      if (!Hls || !Hls.isSupported()) throw new Error('HLS unsupported');
      var hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(video);
      overlay.addEventListener('remove', function () { try { hls.destroy(); } catch (_) {} });
      close.addEventListener('click', function () { try { hls.destroy(); } catch (_) {} });
    }).catch(function () {
      var note = document.createElement('div');
      note.textContent = 'لم يعمل هذا البث داخل المشغّل. تأكدي أن رابط HLS يسمح بالتشغيل وأنه يخصك أو لديك إذن باستخدامه.';
      note.style.cssText = 'position:absolute;inset:auto 20px 20px;color:#fff;background:#263238;padding:10px;border-radius:8px;text-align:center;font-size:12px;';
      panel.appendChild(note);
    });
  }

  window.toggleTvManage = function () {
    if (!ownerRole()) { notify('إدارة القنوات للمالك فقط.'); return; }
    managerOpen = !managerOpen;
    renderOwnerPanel();
  };

  window.openTvChannels = function () {
    ensureScreen();
    try {
      if (typeof currentScreen !== 'undefined' && currentScreen !== 'tvChannelsScreen' && typeof screenHistory !== 'undefined' && Array.isArray(screenHistory)) {
        screenHistory.push(currentScreen);
      }
    } catch (_) {}
    if (typeof window.showScreen === 'function') window.showScreen('tvChannelsScreen');
    else {
      document.querySelectorAll('.screen').forEach(function (screen) { screen.classList.remove('active'); });
      document.getElementById('tvChannelsScreen').classList.add('active');
    }
    renderOwnerPanel();
    loadChannels();
  };

  window.addEventListener('ta3lemy-owner-auth-changed', function () {
    if (document.getElementById('tvChannelsScreen')) loadChannels();
  });
  window.addEventListener('ta3lemy-tv-channels-refresh', function () {
    if (document.getElementById('tvChannelsScreen')) loadChannels();
  });
})();
