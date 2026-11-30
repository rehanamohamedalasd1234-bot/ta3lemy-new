/* Foreground incoming-call & message alerts with per-account custom device ringtones (IndexedDB + Web Audio).
 * Web Push is not included; realtime alerts require the app to remain open and connected.
 */
(function () {
  'use strict';

  var DB_NAME = 'ta3lemy_ringtones_v1';
  var STORE_NAME = 'ringtones';
  var META_PREFIX = 'hafez_ringtone_meta_v1_';
  var VALID_PRESETS = ['classic', 'calm', 'chime', 'melody', 'custom'];

  var audioContext = null;
  var activeCallId = '';
  var ringtoneInterval = null;
  var stopTimer = null;
  var activeOscillators = [];
  var activeNotification = null;
  var activeCustomAudio = null;
  var activeCustomUrl = '';
  var previewAudio = null;
  var previewUrl = '';
  var previewInterval = null;
  var previewStopTimer = null;
  var currentAccountKey = 'default';

  function normalizeAccountKey(key) {
    var clean = String(key || currentAccountKey || '').trim();
    if (!clean && window.currentUser && window.currentUser.uid) {
      clean = 'uid-' + String(window.currentUser.uid).trim();
    }
    return clean || 'default';
  }

  function setAccount(key) {
    var next = normalizeAccountKey(key);
    if (next !== currentAccountKey) {
      stopPreview();
    }
    currentAccountKey = next;
    return currentAccountKey;
  }

  function readMeta(accountKey) {
    var key = normalizeAccountKey(accountKey);
    try {
      var raw = localStorage.getItem(META_PREFIX + encodeURIComponent(key));
      var parsed = raw ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== 'object') parsed = {};
      return {
        accountKey: key,
        preset: VALID_PRESETS.indexOf(parsed.preset) >= 0 ? parsed.preset : 'classic',
        fileName: typeof parsed.fileName === 'string' ? parsed.fileName : '',
        mimeType: typeof parsed.mimeType === 'string' ? parsed.mimeType : '',
        hasCustom: parsed.hasCustom === true,
        messageChime: parsed.messageChime !== false
      };
    } catch (_) {
      return {
        accountKey: key,
        preset: 'classic',
        fileName: '',
        mimeType: '',
        hasCustom: false,
        messageChime: true
      };
    }
  }

  function writeMeta(accountKey, meta) {
    var key = normalizeAccountKey(accountKey);
    try {
      localStorage.setItem(META_PREFIX + encodeURIComponent(key), JSON.stringify(meta));
    } catch (_) {}
  }

  function openRingtoneDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('المتصفح لا يدعم حفظ الملفات الصوتية محلياً.'));
        return;
      }
      var req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'accountKey' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('تعذر فتح قاعدة النغمات.')); };
    });
  }

  async function getCustomRecord(accountKey) {
    var key = normalizeAccountKey(accountKey);
    try {
      var db = await openRingtoneDb();
      return await new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var req = store.get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      });
    } catch (_) {
      return null;
    }
  }

  async function saveCustomRingtone(file, accountKey) {
    var key = normalizeAccountKey(accountKey);
    if (!file) throw new Error('اختر ملفاً صوتياً أولاً.');
    var mime = String(file.type || '').toLowerCase();
    var name = String(file.name || 'ringtone.mp3');
    if (mime && mime.indexOf('audio/') !== 0 && !/\.(mp3|wav|m4a|ogg|aac|webm|opus)$/i.test(name)) {
      throw new Error('يرجى اختيار ملف صوتي صالح (MP3, WAV, M4A, OGG).');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('الحد الأقصى لحجم نغمة الرنين هو 10 ميجابايت.');
    }

    var buffer = await file.arrayBuffer();
    var blob = new Blob([buffer], { type: mime || 'audio/mpeg' });
    var db = await openRingtoneDb();
    await new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_NAME, 'readwrite');
      var store = tx.objectStore(STORE_NAME);
      var req = store.put({
        accountKey: key,
        fileName: name,
        mimeType: mime || 'audio/mpeg',
        blob: blob,
        updatedAt: Date.now()
      });
      req.onsuccess = function () { resolve(true); };
      req.onerror = function () { reject(req.error || new Error('تعذر حفظ النغمة.')); };
    });

    var current = readMeta(key);
    var next = {
      accountKey: key,
      preset: 'custom',
      fileName: name,
      mimeType: mime || 'audio/mpeg',
      hasCustom: true,
      messageChime: current.messageChime
    };
    writeMeta(key, next);
    return next;
  }

  async function clearCustomRingtone(accountKey) {
    var key = normalizeAccountKey(accountKey);
    try {
      var db = await openRingtoneDb();
      await new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        var req = store.delete(key);
        req.onsuccess = function () { resolve(true); };
        req.onerror = function () { resolve(false); };
      });
    } catch (_) {}
    var current = readMeta(key);
    var next = {
      accountKey: key,
      preset: 'classic',
      fileName: '',
      mimeType: '',
      hasCustom: false,
      messageChime: current.messageChime
    };
    writeMeta(key, next);
    return next;
  }

  function setPreset(preset, accountKey) {
    var key = normalizeAccountKey(accountKey);
    var current = readMeta(key);
    var cleanPreset = VALID_PRESETS.indexOf(preset) >= 0 ? preset : 'classic';
    if (cleanPreset === 'custom' && !current.hasCustom) {
      cleanPreset = 'classic';
    }
    var next = Object.assign({}, current, { accountKey: key, preset: cleanPreset });
    writeMeta(key, next);
    return next;
  }

  function setMessageChime(enabled, accountKey) {
    var key = normalizeAccountKey(accountKey);
    var current = readMeta(key);
    var next = Object.assign({}, current, { accountKey: key, messageChime: !!enabled });
    writeMeta(key, next);
    return next;
  }

  function ensureAudioContext() {
    if (audioContext) return audioContext;
    var AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return null;
    try { audioContext = new AudioContextType(); }
    catch (error) { console.warn('[call-alerts] AudioContext unavailable', error); }
    return audioContext;
  }

  function unlock() {
    var context = ensureAudioContext();
    if (!context) return Promise.resolve(false);
    if (context.state === 'running') return Promise.resolve(true);
    return context.resume().then(function () { return context.state === 'running'; }).catch(function () { return false; });
  }

  function playTone(frequency, offset, duration, waveType, peakGain) {
    var context = audioContext;
    if (!context || context.state !== 'running') return;
    try {
      var oscillator = context.createOscillator();
      var volume = context.createGain();
      var startAt = context.currentTime + offset;
      var level = typeof peakGain === 'number' ? peakGain : 0.13;
      oscillator.type = waveType || 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      volume.gain.setValueAtTime(0.0001, startAt);
      volume.gain.linearRampToValueAtTime(level, startAt + 0.025);
      volume.gain.setValueAtTime(level, Math.max(startAt + 0.03, startAt + duration - 0.045));
      volume.gain.linearRampToValueAtTime(0.0001, startAt + duration);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.onended = function () {
        try { oscillator.disconnect(); volume.disconnect(); } catch (_) {}
        var index = activeOscillators.indexOf(oscillator);
        if (index >= 0) activeOscillators.splice(index, 1);
      };
      activeOscillators.push(oscillator);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration + 0.02);
    } catch (error) { console.warn('[call-alerts] Could not play ringtone', error); }
  }

  function playPresetPattern(preset) {
    if (!audioContext || audioContext.state !== 'running') return;
    if (preset === 'calm') {
      playTone(523.25, 0, 0.35, 'sine', 0.11);
      playTone(659.25, 0.32, 0.35, 'sine', 0.11);
      playTone(783.99, 0.64, 0.48, 'sine', 0.10);
      return;
    }
    if (preset === 'chime') {
      playTone(987.77, 0, 0.22, 'triangle', 0.11);
      playTone(1318.51, 0.24, 0.38, 'triangle', 0.10);
      return;
    }
    if (preset === 'melody') {
      playTone(587.33, 0, 0.22, 'sine', 0.12);
      playTone(739.99, 0.22, 0.22, 'sine', 0.12);
      playTone(880.00, 0.44, 0.24, 'sine', 0.12);
      playTone(1174.66, 0.68, 0.42, 'sine', 0.11);
      return;
    }
    // classic
    playTone(880, 0, 0.28, 'sine', 0.12);
    playTone(660, 0.36, 0.28, 'sine', 0.12);
    playTone(880, 0.72, 0.30, 'sine', 0.12);
  }

  function playMessageChime(accountKey) {
    var meta = readMeta(accountKey);
    if (!meta.messageChime) return;
    unlock().then(function (ready) {
      if (!ready) return;
      playTone(784, 0, 0.11, 'sine', 0.08);
      playTone(1046.5, 0.11, 0.18, 'sine', 0.08);
    });
  }

  function stopCustomAudio() {
    if (activeCustomAudio) {
      try {
        activeCustomAudio.pause();
        activeCustomAudio.currentTime = 0;
      } catch (_) {}
      activeCustomAudio = null;
    }
    if (activeCustomUrl) {
      try { URL.revokeObjectURL(activeCustomUrl); } catch (_) {}
      activeCustomUrl = '';
    }
  }

  function stopPreview() {
    if (previewInterval) { window.clearInterval(previewInterval); previewInterval = null; }
    if (previewStopTimer) { window.clearTimeout(previewStopTimer); previewStopTimer = null; }
    if (previewAudio) {
      try { previewAudio.pause(); previewAudio.currentTime = 0; } catch (_) {}
      previewAudio = null;
    }
    if (previewUrl) {
      try { URL.revokeObjectURL(previewUrl); } catch (_) {}
      previewUrl = '';
    }
  }

  async function preview(accountKey) {
    stopPreview();
    var key = normalizeAccountKey(accountKey);
    var meta = readMeta(key);
    if (meta.preset === 'custom' && meta.hasCustom) {
      var rec = await getCustomRecord(key);
      if (rec && rec.blob) {
        previewUrl = URL.createObjectURL(rec.blob);
        previewAudio = new Audio(previewUrl);
        previewAudio.loop = false;
        previewAudio.volume = 1;
        await previewAudio.play();
        previewStopTimer = window.setTimeout(stopPreview, 8000);
        return { mode: 'custom', fileName: rec.fileName || meta.fileName };
      }
    }
    var ready = await unlock();
    if (!ready) throw new Error('لم يسمح المتصفح بتشغيل الصوت.');
    playPresetPattern(meta.preset);
    previewInterval = window.setInterval(function () { playPresetPattern(meta.preset); }, 2400);
    previewStopTimer = window.setTimeout(stopPreview, 5200);
    return { mode: meta.preset };
  }

  function stop(callId) {
    if (callId && activeCallId && String(callId) !== activeCallId) return;
    activeCallId = '';
    if (ringtoneInterval) window.clearInterval(ringtoneInterval);
    if (stopTimer) window.clearTimeout(stopTimer);
    ringtoneInterval = null;
    stopTimer = null;
    stopCustomAudio();
    activeOscillators.splice(0).forEach(function (oscillator) {
      try { oscillator.stop(); } catch (_) {}
      try { oscillator.disconnect(); } catch (_) {}
    });
    if (activeNotification) {
      try { activeNotification.close(); } catch (_) {}
      activeNotification = null;
    }
    if (navigator.vibrate) navigator.vibrate(0);
  }

  function start(callId, callerLabel, accountKey) {
    if (!callId) return;
    stop();
    stopPreview();
    activeCallId = String(callId);
    var key = normalizeAccountKey(accountKey);
    var meta = readMeta(key);

    if (navigator.vibrate) navigator.vibrate([450, 200, 450, 200, 700]);

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        activeNotification = new Notification('مكالمة واردة', {
          body: String(callerLabel || 'أحد الأصدقاء') + ' يتصل بك',
          tag: 'hafez-private-call-' + activeCallId,
          icon: './icon-512.png',
          requireInteraction: true,
          vibrate: [450, 200, 450]
        });
        activeNotification.onclick = function () { try { window.focus(); } catch (_) {} };
      } catch (error) { console.warn('[call-alerts] System notification unavailable', error); }
    }

    var thisCall = activeCallId;
    var startSynthLoop = function () {
      if (activeCallId !== thisCall) return;
      var context = ensureAudioContext();
      if (!context) return;
      unlock().then(function (ready) {
        if (ready && activeCallId === thisCall) playPresetPattern(meta.preset);
      });
      ringtoneInterval = window.setInterval(function () {
        if (activeCallId === thisCall) playPresetPattern(meta.preset);
      }, 2600);
    };

    if (meta.preset === 'custom' && meta.hasCustom) {
      getCustomRecord(key).then(function (rec) {
        if (activeCallId !== thisCall) return;
        if (!rec || !rec.blob) {
          startSynthLoop();
          return;
        }
        try {
          activeCustomUrl = URL.createObjectURL(rec.blob);
          activeCustomAudio = new Audio(activeCustomUrl);
          activeCustomAudio.loop = true;
          activeCustomAudio.volume = 1;
          var p = activeCustomAudio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function () {
              stopCustomAudio();
              startSynthLoop();
            });
          }
        } catch (_) {
          stopCustomAudio();
          startSynthLoop();
        }
      }).catch(startSynthLoop);
    } else {
      startSynthLoop();
    }

    stopTimer = window.setTimeout(function () { stop(activeCallId); }, 45000);
  }

  function permissionLabel() {
    if (!('Notification' in window)) return '🔔 تفعيل نغمة المكالمة';
    if (Notification.permission === 'granted') return '✅ تنبيهات المكالمات مفعّلة';
    if (Notification.permission === 'denied') return '🔔 تفعيل نغمة المكالمة';
    return '🔔 تفعيل تنبيهات المكالمات';
  }

  function refreshButton(button) {
    if (!button) return;
    button.textContent = permissionLabel();
    button.title = 'تعمل النغمة والتنبيهات عندما تكون المنصة مفتوحة ومتّصلة بالإنترنت.';
  }

  async function enable(button) {
    var audioReady = await unlock();
    var permission = 'unsupported';
    if ('Notification' in window) {
      permission = Notification.permission;
      if (permission === 'default') {
        try { permission = await Notification.requestPermission(); }
        catch (_) { permission = 'denied'; }
      }
    }
    refreshButton(button);
    if (permission === 'granted') {
      if (typeof window.showToast === 'function') window.showToast('تم تفعيل تنبيهات المكالمات.');
    } else if (audioReady) {
      if (typeof window.showToast === 'function') window.showToast('تم تجهيز نغمة المكالمات داخل المنصة.');
    } else if (typeof window.showToast === 'function') {
      window.showToast('لم يسمح المتصفح بالصوت؛ استخدم زر التفعيل داخل التطبيق.');
    }
  }

  function bindButton(button) {
    if (!button) return;
    refreshButton(button);
    button.onclick = function () { enable(button); };
  }

  window.HafezCallAlerts = {
    unlock: unlock,
    start: start,
    stop: stop,
    bindButton: bindButton,
    setAccount: setAccount,
    getSettings: readMeta,
    setPreset: setPreset,
    setMessageChime: setMessageChime,
    saveCustomRingtone: saveCustomRingtone,
    clearCustomRingtone: clearCustomRingtone,
    preview: preview,
    stopPreview: stopPreview,
    playMessageChime: playMessageChime
  };
  window.addEventListener('pagehide', function () { stop(); stopPreview(); });
})();
