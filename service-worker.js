// Service Worker for the Hafez educational platform.
// Shell files are prefetched for offline launch; media is stored only when the user explicitly downloads it.
const CACHE_PREFIX = 'ta3lemy-shell-';
const CACHE_NAME = CACHE_PREFIX + '1.0.195';
const MEDIA_CACHE_NAME = 'ta3lemy-media-v1';
const APP_SHELL = [
  './', './index.html', './extras.js', './curriculum-display-fix.js', './offline-mode.js', './navigation-fix.js', './service-worker.js', './manifest.json', './version.json', './student-image-activity.js', './app-update.js', './auth-init.js', './fix-canvas.css',
  './teacher-auth.js', './teacher.js', './teacher-answer-dashboard.js', './owner-approvals.js', './azhar-curriculum.js', './hafez-lessons-data.js', './hafez-prep-december-arabic-data.js', './hafez-prep-december-english-data.js', './hafez-prep-social-studies-data.js', './hafez-english-unified-exam-data.js', './hafez-primary-social-studies-data.js', './teacher-workflow.js', './curriculum-links.js', './science-grade7-term1.js', './social-grade7-term1.js', './social-grade8-term1.js', './science-grade8-term1.js', './social-grade9-term1.js', './arabic-grade7-term1.js', './arabic-grade8-term1.js', './english-grade7-term1.js', './english-grade8-term1.js', './english-grade9-term1.js',
  './math-grade7-term1.js',
  './religion-grade7-term1.js', './computer-grade7-term1.js', './art-grade7-term1.js',
  './math-grade8-term1.js', './computer-grade8-term1.js', './religion-grade8-term1.js', './art-grade8-term1.js',
  './grade9-term1-content.js', './continuous-assessment.js', './primary-official-only.js', './grade1-math-expanded.js', './grade1-islamic-expanded.js', './primary-grade2-data.js', './primary-grade2-structure.js', './primary-grade2-detailed-content.json', './primary-grade3-structure.js', './primary-grade3-detailed-content.json', './primary-grade4-structure.js', './primary-grades456-detailed-content.json', './primary-grade5-structure.js', './primary-grade6-structure.js',
  './creativity-config.js', './creativity.js', './educational-games.js', './platform-stats.js', './gemini-fix.js', './chat-config.js', './chat-system.js',
  './supabase-chat-config.js', './owner-auth.js', './supabase-call-alerts.js', './supabase-private-chat.js', './feedback-system.js', './social-news.js', './tv-channels.js', './tv-iptv-admin.js', './session-restore.js', './poll-system.js',
  './admin-system.js', './kindergarten-languages.js', './kg1-arabic-structure.js', './kg1-arabic-2026-2027-t1.json', './kg1-english-structure.js', './kg1-english-2026-2027-t1.json', './kg2-english-structure.js', './kg2-english-2026-2027-t1.json', './azhar-sec3-balagha-structure.js', './azhar-sec3-balagha-content.json', './azhar-sec3-tawhid-structure.js', './azhar-sec3-tawhid-content.json', './azhar-sec3-hadith-structure.js', './azhar-sec3-hadith-content.json', './azhar-sec3-tafsir-structure.js', './azhar-sec3-ibn-aqil-structure.js', './azhar-sec3-adab-structure.js', './azhar-sec3-mock-exams.js', './azhar-sec3-fiqh-maliki-structure.js', './azhar-sec3-fiqh-maliki-content.json', './azhar-sec3-fiqh-shafii-structure.js', './azhar-sec3-fiqh-shafii-content.json', './azhar-sec2-fiqh-shafii-structure.js', './azhar-sec2-fiqh-shafii-content.json', './azhar-sec2-tawhid-structure.js', './azhar-sec2-tawhid-content.json', './icon-512.png'
];
APP_SHELL.push('./azhar-sec3-reading-insha-structure.js');
APP_SHELL.push('./recognition-and-azkar.js');
APP_SHELL.push('./quiz-competitions.js');
APP_SHELL.push('./certificate-workflow.js');
APP_SHELL.push('./azhar-sec1-fiqh-hanafi-structure.js');
APP_SHELL.push('./azhar-sec1-fiqh-hanafi-content.json');
APP_SHELL.push('./azhar-sec1-tawhid-structure.js');
APP_SHELL.push('./azhar-sec1-tawhid-content.json');
APP_SHELL.push('./tv-channels.js');
APP_SHELL.push('./assets/tv-channels/onsport.webp');
APP_SHELL.push('./assets/tv-channels/alahly-tv.webp');
APP_SHELL.push('./assets/tv-channels/madrasetna.webp');
APP_SHELL.push('./ask-question.js');
APP_SHELL.push('./ask-question.css');
APP_SHELL.push('./ask-question-config.js');
APP_SHELL.push('./library.js');
APP_SHELL.push('./library.css');
APP_SHELL.push('./library-config.js');
APP_SHELL.push('./radio-station-fix.js');
APP_SHELL.push('./kg2-arabic-structure.js');
APP_SHELL.push('./kg2-arabic-2026-2027-t1.json');
APP_SHELL.push('./secondary-grade1-content.js');
APP_SHELL.push('./account-migrations.js');
APP_SHELL.push('./study-suite.css');
APP_SHELL.push('./mistakes-flashcards.js');
APP_SHELL.push('./study-planner.js');
APP_SHELL.push('./exam-simulator.js');
APP_SHELL.push('./recitation-trainer.js');
APP_SHELL.push('./exam-capsules.js');
APP_SHELL.push('./study-hub.js');
APP_SHELL.push('./games-arcade.css');
APP_SHELL.push('./more-games.js');
APP_SHELL.push('./creativity-studio.css');
APP_SHELL.push('./creativity-studio.js');
APP_SHELL.push('./lesson-taxonomy.js');
APP_SHELL.push('./curriculum-complete-engine.js');
APP_SHELL.push('./pwa-install.js');
APP_SHELL.push('./icon-192.png');
APP_SHELL.push('./icon-maskable-512.png');
APP_SHELL.push('./apple-touch-icon.png');
APP_SHELL.push('./keepbook-suite.js');
APP_SHELL.push('./news-center.js');
APP_SHELL.push('./radio-center.js');
const APP_SHELL_PATHS = new Set(APP_SHELL.map(file => new URL(file, self.registration.scope).pathname));
const EXTERNAL_SHELL = [
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage-compat.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];
const APP_SHELL_FALLBACK = new URL('./index.html', self.registration.scope).href;

function isMediaRequest(request, url) {
  if (request.destination === 'audio' || request.destination === 'video' || request.destination === 'image') return true;
  return /\.(mp3|m4a|aac|wav|ogg|mp4|m4v|webm|mov|jpg|jpeg|png|gif|webp|avif|pdf)(?:$|[?#])/i.test(url.href);
}

async function mediaResponseForRequest(request) {
  const mediaCache = await caches.open(MEDIA_CACHE_NAME);
  const cached = await mediaCache.match(request, { ignoreVary: true });
  if (!cached) {
    try { return await fetch(request); }
    catch (_) { return new Response('', { status: 503, statusText: 'Offline Media Not Found' }); }
  }

  const range = request.headers && request.headers.get('range');
  if (!range || cached.type === 'opaque' || cached.status !== 200) return cached;

  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match) return cached;

  try {
    const body = await cached.arrayBuffer();
    const size = body.byteLength;
    let start = match[1] ? Number(match[1]) : null;
    let end = match[2] ? Number(match[2]) : null;
    if (start === null && end !== null) {
      start = Math.max(0, size - end);
      end = size - 1;
    } else {
      start = start === null ? 0 : start;
      end = end === null ? size - 1 : Math.min(end, size - 1);
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    }

    const headers = new Headers(cached.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(body.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers });
  } catch (_) {
    // Opaque or browser-managed media responses remain usable as complete cached assets.
    return cached;
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.all(EXTERNAL_SHELL.map(async asset => {
      const request = new Request(asset, { mode: 'cors', credentials: 'omit' });
      try {
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
      } catch (_) { /* Keep installation available even if an external CDN is temporarily down. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(key => {
        if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
          return caches.delete(key);
        }
      })
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Cross-origin media is served from the explicit download cache first; live streams still use the network.
  if (url.origin !== self.location.origin && isMediaRequest(event.request, url)) {
    event.respondWith(mediaResponseForRequest(event.request));
    return;
  }

  // Refresh app code/documents from the network when online; keep cached copies as the offline fallback.
  // A versioned query also bypasses stale browser HTTP caches on older Android WebViews.
  if (url.origin === self.location.origin && APP_SHELL_PATHS.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request, { ignoreSearch: true });
      const refreshFromNetwork = event.request.mode === 'navigate' || /\.(?:html|js|mjs|css|json)$/i.test(url.pathname);
      if (!refreshFromNetwork && cached) return cached;

      const networkUrl = new URL(event.request.url);
      if (refreshFromNetwork) networkUrl.searchParams.set('__ta3lemy_update', CACHE_NAME);
      try {
        const networkResponse = await fetch(refreshFromNetwork ? networkUrl.href : event.request);
        if (networkResponse.ok) {
          await cache.put(event.request, networkResponse.clone());
          return networkResponse;
        }
        return cached || networkResponse;
      } catch (_) {
        if (cached) return cached;
        if (url.pathname === new URL(APP_SHELL_FALLBACK).pathname) {
          const fallback = await cache.match(APP_SHELL_FALLBACK);
          if (fallback) return fallback;
        }
        return new Response('', { status: 503, statusText: 'Offline App Asset Not Found' });
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) {
    const isFirebaseSdk = url.hostname === 'www.gstatic.com' && /firebasejs\/10\.12\.0\//.test(url.pathname);
    const isSupabaseSdk = url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/npm/@supabase/supabase-js@2');
    if (!isFirebaseSdk && !isSupabaseSdk) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      try {
        const response = await fetch(event.request);
        if (response.ok || response.type === 'opaque') {
          try { await cache.put(event.request, response.clone()); } catch (_) {}
        }
        return response;
      } catch (_) {
        return cached || new Response('', { status: 503, statusText: 'Offline SDK Not Found' });
      }
    })());
    return;
  }

  // Network first for all other requests, with cached response as a fallback.
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
