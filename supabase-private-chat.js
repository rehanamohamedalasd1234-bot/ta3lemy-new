/* Private chat backend & professional messaging UI for Al-Ostad Hafez Educational Platform.
 * Persistent identity backed by localStorage + Firestore session backup, deduplicated friend directory,
 * realtime bidirectional friend/message sync, media & voice messaging, WebRTC calls, and per-account custom device ringtones.
 */
(function () {
  'use strict';

  var config = window.SUPABASE_CHAT_CONFIG || {};
  var sdk = window.supabase;
  var client = null;
  var clientScope = '';

  var state = {
    mode: 'home',
    user: null,
    profile: null,
    homeTab: 'chats',
    conversationId: '',
    friend: null,
    messageChannel: null,
    requestsChannel: null,
    requestsOutChannel: null,
    callsInboxChannel: null,
    conversationsChannel: null,
    presenceChannel: null,
    presenceUserId: '',
    presenceUsers: {},
    presenceVisibilityHandler: null,
    presenceConnected: false,
    call: null,
    peer: null,
    localStream: null,
    remoteStream: null,
    callRowChannel: null,
    candidateChannel: null,
    candidateQueue: [],
    pendingCandidates: [],
    seenCandidateIds: null,
    missedTimer: null,
    disconnectTimer: null,
    recorder: null,
    recordingStream: null,
    incomingCallId: '',
    incomingCallTimer: null,
    authSub: null,
    lastMessageId: '',
    ringtonePanelOpen: false,
    counts: { chats: 0, friends: 0, requests: 0 }
  };

  var maxMediaBytes = 25 * 1024 * 1024;
  var legacyOpenPublicChat = window.openPublicChat;
  var legacySendMessage = window.sendMessage;
  var legacyLogout = window.logout;
  var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var quickEmojis = ['😊', '❤️', '👍', '😂', '🔥', '✨', '📚', '✅', '🎉', '🤲', '👏', '🌟'];

  function toast(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
    else console.log(message);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character];
    });
  }

  function appUser() {
    return window.currentUser || null;
  }

  function currentAccountKey() {
    var account = appUser();
    if (account && account.uid) return 'uid-' + String(account.uid).trim();
    if (account && (account.name || account.displayName)) {
      return 'name-' + String(account.name || account.displayName).trim().toLowerCase();
    }
    if (state.user && state.user.id) return 'supa-' + String(state.user.id);
    return 'default';
  }

  function randomHandle() {
    var bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    var value = '';
    for (var i = 0; i < bytes.length; i++) value += alphabet[bytes[i] & 31];
    return value;
  }

  function randomFileToken() {
    var bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
  }

  function memberLabel(value) {
    var name = value && typeof value === 'object' ? (value.display_name || value.name) : value;
    return String(name || 'مستخدم').trim() || 'مستخدم';
  }

  function normalizedDisplayName(value) {
    return memberLabel(value)
      .replace(/[\u0640\u064B-\u065F\u0670\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function dedupeNameKey(profile, fallbackId) {
    var raw = profile && typeof profile === 'object' ? (profile.display_name || profile.name) : profile;
    var trimmed = String(raw || '').trim();
    if (trimmed && trimmed !== 'صديق' && trimmed !== 'مستخدم') {
      var norm = normalizedDisplayName(trimmed);
      if (norm) return 'name:' + norm;
    }
    return 'id:' + String(fallbackId || (profile && (profile.profile_id || profile.id)) || '');
  }

  function selfNameKey() {
    if (!state.profile || !state.profile.display_name) return '';
    return dedupeNameKey(state.profile, state.user && state.user.id);
  }

  function avatarSource(profile) {
    var value = String(profile && profile.avatar_url || '').trim();
    return /^https:\/\//i.test(value) && value.length <= 2048 ? value : '';
  }

  function firestoreDb() {
    try {
      if (typeof db !== 'undefined' && db && typeof db.collection === 'function') return db;
      if (window.firebase && typeof window.firebase.firestore === 'function') return window.firebase.firestore();
    } catch (_) {}
    return null;
  }

  function accountCollectionName(account) {
    var role = (account && account.role) || window.currentRole;
    return role === 'teacher' ? 'teacher_accounts' : 'users';
  }

  function accountProfileDetails() {
    var account = appUser() || {};
    var displayName = String(account.displayName || account.display_name || account.name || '')
      .replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'عضو';
    var avatarKeys = ['photo_url', 'photoURL', 'avatar_url', 'avatarUrl'];
    var hasAvatar = false;
    var avatarValue = '';
    for (var i = 0; i < avatarKeys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(account, avatarKeys[i])) {
        hasAvatar = true;
        avatarValue = account[avatarKeys[i]];
        break;
      }
    }
    var avatar = String(avatarValue || '').trim();
    if (!/^https:\/\//i.test(avatar) || avatar.length > 2048) avatar = null;
    return { display_name: displayName, avatar_url: avatar, has_avatar: hasAvatar };
  }

  async function hydrateAccountProfile() {
    var account = appUser();
    if (!account || !account.uid) return;
    var hasName = !!String(account.displayName || account.display_name || '').trim();
    var avatarKeys = ['photo_url', 'photoURL', 'avatar_url', 'avatarUrl'];
    var hasAvatar = avatarKeys.some(function (key) { return Object.prototype.hasOwnProperty.call(account, key); });
    if (hasName && hasAvatar) return;
    try {
      var fs = firestoreDb();
      if (!fs) return;
      var snapshot = await fs.collection(accountCollectionName(account)).doc(String(account.uid)).get();
      if (!snapshot || !snapshot.exists) return;
      var data = snapshot.data() || {};
      if (!hasName) {
        var savedName = data.displayName || data.display_name || data.name;
        if (savedName) account.displayName = savedName;
      }
      if (!hasAvatar) {
        if (Object.prototype.hasOwnProperty.call(data, 'photo_url')) account.photo_url = data.photo_url;
        else if (Object.prototype.hasOwnProperty.call(data, 'photoURL')) account.photo_url = data.photoURL;
      }
    } catch (error) { console.warn('[private-chat] could not load the account avatar', error); }
  }

  function reportError(error, fallback) {
    console.error('[private-chat]', error);
    if (error && (error.code === '42501' || error.code === 'PGRST301')) {
      toast('تعذر الوصول الآمن إلى الدردشة. تحقق من الاتصال ثم أعد المحاولة.');
    } else {
      toast(fallback || 'حدث خطأ؛ حاول مرة أخرى بعد التأكد من الاتصال بالإنترنت.');
    }
  }

  function chatStorageKeys(account) {
    account = account || {};
    var uid = String(account.uid || '').trim();
    var name = String(account.name || account.displayName || account.display_name || '').trim().toLowerCase();
    var keys = [];
    function add(scope) {
      if (!scope) return;
      var base = 'hafez-chat-' + encodeURIComponent(scope);
      if (keys.indexOf(base) < 0) keys.push(base);
      var legacySuffix = base + '-auth-token';
      if (keys.indexOf(legacySuffix) < 0) keys.push(legacySuffix);
    }
    if (uid) add('uid-' + uid);
    if (uid) add(uid);
    if (name) {
      add('name-' + name);
      var legacyNameBase = 'hafez-chat-' + encodeURIComponent('name-' + encodeURIComponent(name));
      if (keys.indexOf(legacyNameBase) < 0) keys.push(legacyNameBase);
      if (keys.indexOf(legacyNameBase + '-auth-token') < 0) keys.push(legacyNameBase + '-auth-token');
    }
    return keys;
  }

  function migrateStoredChatSession(account, canonicalKey) {
    try {
      if (!window.localStorage || !canonicalKey || localStorage.getItem(canonicalKey)) return;
      var keys = chatStorageKeys(account);
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] === canonicalKey) continue;
        var token = localStorage.getItem(keys[i]);
        if (token) {
          localStorage.setItem(canonicalKey, token);
          return;
        }
      }
    } catch (error) { console.warn('[private-chat] could not migrate saved chat session', error); }
  }

  async function saveSessionBackup(session) {
    var account = appUser();
    if (!session || !session.access_token || !session.refresh_token || !session.user || !session.user.id) return;
    var payload = {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      supabaseUserId: session.user.id,
      updatedAt: Date.now()
    };
    if (account && account.uid) {
      try {
        localStorage.setItem('hafez_chat_backup_' + encodeURIComponent(String(account.uid)), JSON.stringify(payload));
      } catch (_) {}
      try {
        var fs = firestoreDb();
        if (fs) {
          await fs.collection(accountCollectionName(account)).doc(String(account.uid)).set({
            chatSessionBackup: payload,
            chatSupabaseId: session.user.id
          }, { merge: true });
        }
      } catch (err) {
        console.warn('[private-chat] Firestore session backup skipped:', err);
      }
    }
  }

  async function loadSessionBackup(account) {
    if (!account || !account.uid) return null;
    var uidStr = String(account.uid);
    try {
      var localRaw = localStorage.getItem('hafez_chat_backup_' + encodeURIComponent(uidStr));
      if (localRaw) {
        var parsedLocal = JSON.parse(localRaw);
        if (parsedLocal && parsedLocal.access_token && parsedLocal.refresh_token) return parsedLocal;
      }
    } catch (_) {}
    try {
      var fs = firestoreDb();
      if (!fs) return null;
      var snap = await fs.collection(accountCollectionName(account)).doc(uidStr).get();
      if (!snap || !snap.exists) return null;
      var data = snap.data() || {};
      var backup = data.chatSessionBackup;
      if (backup && backup.access_token && backup.refresh_token) return backup;
    } catch (_) {}
    return null;
  }

  function resetClientChannelsAndCall() {
    if (!client) return;
    var previousClient = client;
    [
      state.messageChannel,
      state.requestsChannel,
      state.requestsOutChannel,
      state.callsInboxChannel,
      state.conversationsChannel,
      state.callRowChannel,
      state.candidateChannel,
      state.presenceChannel
    ].forEach(function (channel) {
      if (channel) { try { previousClient.removeChannel(channel); } catch (_) {} }
    });
    clearTimeout(state.missedTimer);
    clearTimeout(state.disconnectTimer);
    stopIncomingCallAlert();
    if (state.peer) { try { state.peer.close(); } catch (_) {} }
    if (state.localStream) state.localStream.getTracks().forEach(function (track) { track.stop(); });
    if (state.remoteStream) state.remoteStream.getTracks().forEach(function (track) { track.stop(); });
    state.messageChannel = null;
    state.requestsChannel = null;
    state.requestsOutChannel = null;
    state.callsInboxChannel = null;
    state.conversationsChannel = null;
    state.presenceChannel = null;
    state.presenceUserId = '';
    state.presenceUsers = {};
    state.presenceConnected = false;
    if (state.presenceVisibilityHandler) document.removeEventListener('visibilitychange', state.presenceVisibilityHandler);
    state.presenceVisibilityHandler = null;
    state.callRowChannel = null;
    state.candidateChannel = null;
    state.call = null;
    state.peer = null;
    state.localStream = null;
    state.remoteStream = null;
    state.user = null;
    state.profile = null;
    state.conversationId = '';
    state.friend = null;
    state.pendingCandidates = [];
    state.candidateQueue = [];
    if (state.authSub && state.authSub.data && state.authSub.data.subscription) {
      try { state.authSub.data.subscription.unsubscribe(); } catch (_) {}
    }
    state.authSub = null;
    var callUi = document.getElementById('spcActiveCall'); if (callUi) callUi.remove();
    var incomingUi = document.getElementById('spcIncomingCall'); if (incomingUi) incomingUi.remove();
  }

  function ensureClient() {
    if (!sdk || typeof sdk.createClient !== 'function' || !config.url || !config.publishableKey) {
      throw new Error('خدمة الدردشة لم تُحمّل. أعد فتح المنصة مع اتصال بالإنترنت.');
    }
    var currentAppUser = appUser();
    var accountUid = currentAppUser && currentAppUser.uid ? String(currentAppUser.uid).trim() : '';
    var accountName = currentAppUser && (currentAppUser.name || currentAppUser.displayName || currentAppUser.display_name);
    var scope = accountUid ? 'uid-' + accountUid : (accountName ? 'name-' + String(accountName).trim().toLowerCase() : 'guest');
    var nextScope = 'hafez-chat-' + encodeURIComponent(scope);
    migrateStoredChatSession(currentAppUser, nextScope);

    if (client && clientScope !== nextScope) {
      resetClientChannelsAndCall();
      client = null;
      clientScope = '';
    }
    if (!client || clientScope !== nextScope) {
      client = sdk.createClient(config.url, config.publishableKey, {
        auth: {
          storageKey: nextScope,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });
      clientScope = nextScope;
      state.authSub = client.auth.onAuthStateChange(function (event, session) {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
          saveSessionBackup(session);
        }
      });
    }
    if (window.HafezCallAlerts && typeof window.HafezCallAlerts.setAccount === 'function') {
      window.HafezCallAlerts.setAccount(currentAccountKey());
    }
    return client;
  }

  async function ensureIdentity() {
    ensureClient();
    var sessionResult = await client.auth.getSession();
    if (sessionResult.error) throw sessionResult.error;
    var session = sessionResult.data && sessionResult.data.session;
    var user = session && session.user;

    if (!user) {
      var backup = await loadSessionBackup(appUser());
      if (backup && backup.access_token && backup.refresh_token) {
        try {
          var restored = await client.auth.setSession({
            access_token: backup.access_token,
            refresh_token: backup.refresh_token
          });
          if (!restored.error && restored.data && restored.data.user) {
            session = restored.data.session;
            user = restored.data.user;
          }
        } catch (restoreErr) {
          console.warn('[private-chat] session restore from backup failed, creating fresh session', restoreErr);
        }
      }
    }

    if (!user) {
      var signIn = await client.auth.signInAnonymously();
      if (signIn.error) throw signIn.error;
      session = signIn.data && signIn.data.session;
      user = signIn.data && signIn.data.user;
    }

    if (!user || !user.id) throw new Error('تعذر إنشاء هوية الدردشة.');
    state.user = user;
    if (session) saveSessionBackup(session);

    await hydrateAccountProfile();
    var details = accountProfileDetails();
    var existing = await client.from('chat_profiles').select('id,handle,display_name,avatar_url').eq('id', user.id).maybeSingle();
    if (existing.error) throw existing.error;

    if (existing.data) {
      var profileUpdate = { display_name: details.display_name };
      if (details.has_avatar) profileUpdate.avatar_url = details.avatar_url;
      var updated = await client.from('chat_profiles').update(profileUpdate).eq('id', user.id)
        .select('id,handle,display_name,avatar_url').single();
      if (updated.error) throw updated.error;
      state.profile = updated.data;
      startPresence();
      return state.profile;
    }

    for (var attempt = 0; attempt < 5; attempt++) {
      var inserted = await client.from('chat_profiles')
        .insert({ id: user.id, handle: randomHandle(), display_name: details.display_name, avatar_url: details.avatar_url })
        .select('id,handle,display_name,avatar_url').single();
      if (!inserted.error && inserted.data) {
        state.profile = inserted.data;
        startPresence();
        return state.profile;
      }
      if (inserted.error && inserted.error.code === '23505') continue;
      throw inserted.error || new Error('تعذر إنشاء ملف الحساب في الدردشة.');
    }
    throw new Error('تعذر إعداد حساب الدردشة؛ أعد المحاولة.');
  }

  function presenceIsActive(userId) {
    var id = String(userId || '');
    if (id && id === state.presenceUserId) return state.presenceConnected && document.visibilityState !== 'hidden';
    return !!state.presenceUsers[id];
  }

  function updatePresenceBadge(badge, userId) {
    if (!badge) return;
    var active = presenceIsActive(userId);
    badge.classList.toggle('active', active);
    badge.classList.toggle('inactive', !active);
    badge.setAttribute('aria-label', active ? 'نشط الآن' : 'غير نشط');
    var label = badge.querySelector('[data-spc-presence-label]');
    if (label) label.textContent = active ? 'متصل' : 'غير متصل';
  }

  function presenceBadge(userId) {
    var badge = document.createElement('span'); badge.className = 'spc-presence';
    badge.setAttribute('data-spc-presence-id', String(userId || ''));
    var dot = document.createElement('i'); dot.className = 'spc-presence-dot'; dot.setAttribute('aria-hidden', 'true');
    var label = document.createElement('span'); label.setAttribute('data-spc-presence-label', 'true');
    badge.appendChild(dot); badge.appendChild(label); updatePresenceBadge(badge, userId);
    return badge;
  }

  function updatePresenceIndicators() {
    document.querySelectorAll('[data-spc-presence-id]').forEach(function (badge) {
      updatePresenceBadge(badge, badge.getAttribute('data-spc-presence-id'));
    });
    var selfStatus = document.getElementById('spcSelfPresence');
    if (selfStatus && state.user) updatePresenceBadge(selfStatus, state.user.id);
  }

  function refreshPresenceState(channel) {
    if (!channel || channel !== state.presenceChannel) return;
    var snapshot = channel.presenceState() || {};
    var activeUsers = {};
    Object.keys(snapshot).forEach(function (key) {
      var metas = Array.isArray(snapshot[key]) ? snapshot[key] : [];
      if (key === state.presenceUserId) return;
      if (metas.some(function (meta) { return meta && meta.active === true; })) activeUsers[key] = true;
    });
    state.presenceUsers = activeUsers;
    updatePresenceIndicators();
  }

  function stopPresence() {
    if (state.presenceVisibilityHandler) document.removeEventListener('visibilitychange', state.presenceVisibilityHandler);
    state.presenceVisibilityHandler = null;
    var channel = state.presenceChannel;
    state.presenceChannel = null; state.presenceUserId = ''; state.presenceUsers = {}; state.presenceConnected = false;
    if (channel && client) { try { client.removeChannel(channel); } catch (error) { console.warn('[private-chat] presence cleanup failed', error); } }
    updatePresenceIndicators();
  }

  function trackPresence(channel) {
    if (!channel || channel !== state.presenceChannel) return;
    var tracking;
    try { tracking = channel.track({ active: document.visibilityState !== 'hidden' }); }
    catch (error) {
      state.presenceConnected = false;
      updatePresenceIndicators();
      return;
    }
    Promise.resolve(tracking).then(function (result) {
      if (channel !== state.presenceChannel) return;
      state.presenceConnected = result === 'ok';
      updatePresenceIndicators();
    }).catch(function () {
      if (channel !== state.presenceChannel) return;
      state.presenceConnected = false;
      updatePresenceIndicators();
    });
  }

  function startPresence() {
    if (!client || !state.user || !state.user.id) return;
    var userId = String(state.user.id);
    if (state.presenceChannel && state.presenceUserId === userId) return;
    stopPresence();
    state.presenceUserId = userId;
    var channel = client.channel('ta3lemy-platform-presence-v1', { config: { presence: { key: userId } } });
    state.presenceChannel = channel;
    channel.on('presence', { event: 'sync' }, function () { refreshPresenceState(channel); });
    channel.on('presence', { event: 'join' }, function () { refreshPresenceState(channel); });
    channel.on('presence', { event: 'leave' }, function () { refreshPresenceState(channel); });
    channel.subscribe(function (status) {
      if (channel !== state.presenceChannel) return;
      if (status === 'SUBSCRIBED') {
        state.presenceConnected = false;
        trackPresence(channel);
        refreshPresenceState(channel);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        state.presenceConnected = false; state.presenceUsers = {}; updatePresenceIndicators();
      }
    });
    state.presenceVisibilityHandler = function () {
      if (state.presenceChannel !== channel) return;
      trackPresence(channel);
    };
    document.addEventListener('visibilitychange', state.presenceVisibilityHandler);
  }

  function addChatStyles() {
    if (document.getElementById('supabasePrivateChatStyle')) return;
    var style = document.createElement('style');
    style.id = 'supabasePrivateChatStyle';
    style.textContent = [
      '.spc-hero{background:linear-gradient(135deg,#1b5e20,#2e7d32 62%,#00796b);color:#fff;border-radius:16px;padding:16px;margin:4px 0 14px;box-shadow:0 8px 20px rgba(27,94,32,.16)}',
      '.spc-hero-top{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}',
      '.spc-hero-id{display:flex;align-items:center;gap:11px;min-width:0;flex:1}',
      '.spc-hero-avatar{width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;overflow:hidden;flex:0 0 48px;border:2px solid rgba(255,255,255,.4)}',
      '.spc-hero-avatar img{width:100%;height:100%;object-fit:cover}',
      '.spc-hero-name{font-size:17px;font-weight:800;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.spc-hero-meta{font-size:12px;opacity:.92;margin-top:3px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.spc-hero .spc-presence{color:#e8f5e9}.spc-hero .spc-presence.active{color:#b9f6ca}.spc-hero .spc-presence.active .spc-presence-dot{background:#69f0ae}',
      '.spc-hero-actions{display:flex;gap:8px;flex-wrap:wrap}',
      '.spc-hero-btn{border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.15);color:#fff;border-radius:11px;padding:8px 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;min-height:40px}',
      '.spc-hero-btn:hover{background:rgba(255,255,255,.24)}',
      '.spc-ringtone-card{background:#fff;border:1px solid #d7e6da;border-radius:16px;padding:15px;margin:0 0 14px;box-shadow:0 4px 14px rgba(0,0,0,.04)}',
      '.spc-ringtone-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
      '.spc-ringtone-title{font-size:15px;font-weight:800;color:#1b4d27}',
      '.spc-ringtone-sub{font-size:12px;color:#5d6f62;margin-bottom:12px;line-height:1.7}',
      '.spc-ringtone-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px}',
      '.spc-ring-opt{border:1.5px solid #d5e2d7;background:#f8fbf8;color:#27442d;border-radius:11px;padding:9px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;min-height:42px;text-align:center;transition:all .15s}',
      '.spc-ring-opt.active{background:#2e7d32;color:#fff;border-color:#2e7d32}',
      '.spc-ringtone-upload-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
      '.spc-note{background:#f2f8f3;border:1px solid #d2e6d5;color:#24482c;padding:11px 13px;border-radius:12px;line-height:1.75;font-size:12px;margin:8px 0 12px}',
      '.spc-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;background:#edf3ee;padding:4px;border-radius:12px;margin-bottom:12px}',
      '.spc-tab{border:0;border-radius:9px;background:transparent;color:#35553c;padding:9px 6px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;min-height:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:all .15s}',
      '.spc-tab.active{background:#fff;color:#1b5e20;box-shadow:0 2px 6px rgba(0,0,0,.08)}',
      '.spc-top-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}',
      '@media (max-width:480px){.spc-top-actions{grid-template-columns:1fr}.spc-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '.spc-home-exit{border:0;border-radius:9px;background:#fff;color:#2E7D32;padding:8px 10px;font:inherit;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer;min-height:38px}',
      '.spc-card{background:#fff;border:1px solid #e4ece6;border-radius:14px;padding:12px;margin:0 0 9px;display:flex;align-items:center;gap:11px;transition:box-shadow .15s}',
      '.spc-card:hover{box-shadow:0 3px 10px rgba(0,0,0,.05)}',
      '.spc-avatar{width:46px;height:46px;flex:0 0 46px;border-radius:50%;background:#e8f5e9;color:#2E7D32;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;overflow:hidden}.spc-avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%}',
      '.spc-info{flex:1;min-width:0}.spc-name-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.spc-small{font-size:12px;color:#627066;margin-top:4px;overflow-wrap:anywhere;line-height:1.5}',
      '.spc-presence{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;white-space:nowrap}.spc-presence-dot{width:7px;height:7px;border-radius:50%;background:#9e9e9e;display:inline-block}.spc-presence.active{color:#1b7e34}.spc-presence.active .spc-presence-dot{background:#22c55e;box-shadow:0 0 0 2px rgba(34,197,94,.2)}.spc-presence.inactive{color:#7a857d}.spc-header-presence{font-size:11px;margin-right:6px}',
      '.spc-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.spc-btn{border:0;border-radius:10px;padding:9px 13px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:5px}',
      '.spc-green{background:#2E7D32;color:#fff}.spc-blue{background:#1565C0;color:#fff}.spc-red{background:#C62828;color:#fff}.spc-gray{background:#ecefec;color:#2e3f33}.spc-outline{background:#fff;border:1px solid #cbd8cd;color:#24482c}',
      '.spc-search{display:flex;gap:8px;margin:8px 0 14px}.spc-search input{min-width:0;flex:1}',
      '.spc-section-head{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;font-size:14px;font-weight:800;color:#1f4326}',
      '.spc-chat-screen .content{padding-bottom:108px}',
      '.spc-messages{display:flex;flex-direction:column;gap:8px;padding:12px;overflow:auto;height:calc(100vh - 210px);box-sizing:border-box}',
      '.spc-date-sep{align-self:center;font-size:11px;font-weight:700;color:#5f6f64;margin:8px 0 4px}',
      '.spc-bubble{position:relative;max-width:85%;padding:10px 13px;border-radius:15px;white-space:pre-wrap;word-break:break-word;line-height:1.7;box-shadow:0 1px 4px rgba(0,0,0,.05)}',
      '.spc-bubble.mine{align-self:flex-end;background:linear-gradient(135deg,#2E7D32,#1B5E20);color:#fff;border-bottom-left-radius:4px}',
      '.spc-bubble.other{align-self:flex-start;background:#fff;color:#1e2620;border:1px solid #e2ebe4;border-bottom-right-radius:4px}',
      '.spc-bubble-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;font-size:10px;opacity:.75}',
      '.spc-copy-btn{border:0;background:transparent;color:inherit;cursor:pointer;font-size:12px;padding:2px 4px;opacity:.8}',
      '.spc-media{display:block;max-width:min(76vw,380px);max-height:320px;border-radius:10px;margin-top:6px;cursor:pointer}',
      '.spc-composer{position:fixed;bottom:0;left:0;right:0;background:#fff;padding:9px 10px;display:flex;align-items:center;gap:6px;z-index:150;box-shadow:0 -3px 14px rgba(0,0,0,.08);box-sizing:border-box}',
      '.spc-composer input[type=text]{flex:1;min-width:0;padding:11px 14px;border:1px solid #d5dfd7;border-radius:14px;font:inherit;font-size:14px}',
      '.spc-composer button{border:0;background:#2E7D32;color:#fff;min-width:42px;height:42px;border-radius:12px;font-size:18px;cursor:pointer}',
      '.spc-composer .spc-icon-tool{background:#f0f5f1;color:#204929}',
      '.spc-emoji-tray{position:fixed;bottom:64px;left:10px;right:10px;max-width:460px;margin:0 auto;background:#fff;border:1px solid #dce6de;border-radius:14px;padding:10px;box-shadow:0 8px 28px rgba(0,0,0,.16);z-index:155;display:none;grid-template-columns:repeat(6,1fr);gap:6px}',
      '.spc-emoji-tray.open{display:grid}.spc-emoji-tray button{border:0;background:#f4f8f5;border-radius:9px;font-size:20px;padding:7px;cursor:pointer}',
      '.spc-lightbox{position:fixed;inset:0;z-index:100005;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.spc-lightbox img{max-width:95vw;max-height:88vh;border-radius:12px;object-fit:contain}',
      '.spc-call-actions{display:flex;gap:6px}.spc-call-actions button{border:0;background:rgba(255,255,255,.22);color:#fff;border-radius:10px;width:38px;height:38px;font-size:17px;cursor:pointer}',
      '.spc-call{position:fixed;inset:0;z-index:100001;background:#14251a;color:#fff;display:flex;flex-direction:column;padding:14px;box-sizing:border-box}',
      '.spc-call-stage{position:relative;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:18px;background:#20382a}',
      '.spc-remote-video{width:100%;height:100%;object-fit:cover}.spc-local-video{position:absolute;right:12px;top:12px;width:110px;height:150px;object-fit:cover;border:2px solid white;border-radius:12px;background:#334}',
      '.spc-call-controls{display:flex;justify-content:center;gap:14px;padding:16px}.spc-call-controls button{border:0;border-radius:50%;width:56px;height:56px;font-size:22px;cursor:pointer}',
      '.spc-incoming{position:fixed;z-index:100002;inset:0;background:#0009;display:flex;align-items:center;justify-content:center;padding:20px}',
      '.spc-incoming-card{width:100%;max-width:360px;background:#fff;border-radius:20px;padding:22px;text-align:center;color:#233}',
      '.spc-incoming-card .spc-avatar{margin:8px auto;width:76px;height:76px;font-size:32px}',
      '[data-theme="dark"] .spc-card,[data-theme="dark"] .spc-ringtone-card,[data-theme="dark"] .spc-incoming-card,[data-theme="dark"] .spc-composer,[data-theme="dark"] .spc-emoji-tray,[data-theme="dark"] .spc-bubble.other{background:#1d2621;color:#e8f0eb;border-color:#2f3d35}',
      '[data-theme="dark"] .spc-small,[data-theme="dark"] .spc-ringtone-sub{color:#b6c6bc}[data-theme="dark"] .spc-section-head,[data-theme="dark"] .spc-ringtone-title{color:#cce8d4}',
      '[data-theme="dark"] .spc-note{background:#1a2920;color:#d6eadb;border-color:#2c4734}',
      '[data-theme="dark"] .spc-tabs{background:#19211d}[data-theme="dark"] .spc-tab{color:#b9cabf}[data-theme="dark"] .spc-tab.active{background:#2a3830;color:#fff}',
      '[data-theme="dark"] .spc-ring-opt{background:#233029;color:#e2eee6;border-color:#35473c}[data-theme="dark"] .spc-ring-opt.active{background:#2e7d32;color:#fff}'
    ].join('');
    document.head.appendChild(style);
  }

  function pushScreen(id) {
    if (window.screenHistory && window.currentScreen && window.currentScreen !== id) window.screenHistory.push(window.currentScreen);
    if (typeof window.showScreen === 'function') window.showScreen(id);
  }

  function returnToAppHome() {
    if (state.messageChannel) { stopChannel(state.messageChannel); state.messageChannel = null; }
    state.mode = 'home'; state.conversationId = ''; state.friend = null;
    if (typeof window.showScreen === 'function') window.showScreen('homeScreen');
    if (Array.isArray(window.screenHistory)) window.screenHistory.length = 0;
  }

  function ensureHomeButton(screen) {
    if (!screen) return;
    var topBar = screen.querySelector('.top-bar');
    if (!topBar || topBar.querySelector('[data-spc-home]')) return;
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'spc-home-exit';
    button.setAttribute('data-spc-home', 'true');
    button.setAttribute('aria-label', 'العودة إلى الشاشة الرئيسية');
    button.title = 'العودة إلى الشاشة الرئيسية'; button.textContent = 'الرئيسية';
    button.addEventListener('click', returnToAppHome);
    topBar.appendChild(button);
  }

  function currentHomeContent() {
    var screen = document.getElementById('messagesScreen');
    return screen && screen.querySelector('.content');
  }

  function renderRingtoneSettingsCard() {
    var box = document.getElementById('spcRingtoneCard');
    if (!box) return;
    if (!state.ringtonePanelOpen) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    var alerts = window.HafezCallAlerts;
    var key = currentAccountKey();
    var meta = alerts && alerts.getSettings ? alerts.getSettings(key) : { preset: 'classic', fileName: '', hasCustom: false, messageChime: true };

    var presets = [
      { id: 'classic', label: '📞 كلاسيكي ناعم' },
      { id: 'calm', label: '🌿 رنين هادئ' },
      { id: 'chime', label: '🔔 تنبيه مزدوج' },
      { id: 'melody', label: '🎵 نغمة متدرجة' }
    ];
    if (meta.hasCustom) {
      presets.push({ id: 'custom', label: '🎧 نغمتي (' + (meta.fileName || 'من جهازي').slice(0, 18) + ')' });
    }

    var currentLabel = meta.preset === 'custom' && meta.hasCustom
      ? 'نغمة مخصصة من جهازك: ' + (meta.fileName || 'ملف صوتي')
      : (presets.filter(function (p) { return p.id === meta.preset; })[0] || presets[0]).label;

    box.innerHTML = [
      '<div class="spc-ringtone-head">',
      '<div class="spc-ringtone-title">🎵 نغمة الرنين والتنبيهات لهذا الحساب</div>',
      '<button type="button" class="spc-btn spc-gray" id="spcCloseRingtoneBtn" style="min-height:34px;padding:5px 10px;">✕</button>',
      '</div>',
      '<div class="spc-ringtone-sub">النغمة المفعّلة حالياً: <b>' + escapeHtml(currentLabel) + '</b> · تُحفظ بشكل مستقل لكل حساب على هذا الجهاز.</div>',
      '<div class="spc-ringtone-grid" id="spcPresetGrid"></div>',
      '<div class="spc-ringtone-upload-row">',
      '<input type="file" id="spcRingtoneFileInput" accept="audio/*" hidden>',
      '<button type="button" class="spc-btn spc-blue" id="spcUploadRingtoneBtn">📁 اختيار نغمة من جهازي</button>',
      '<button type="button" class="spc-btn spc-green" id="spcPreviewRingtoneBtn">▶️ تجربة النغمة</button>',
      '<button type="button" class="spc-btn spc-outline" id="spcStopPreviewRingtoneBtn">⏹️ إيقاف</button>',
      (meta.hasCustom ? '<button type="button" class="spc-btn spc-red" id="spcClearRingtoneBtn">🗑️ حذف المخصصة</button>' : ''),
      '</div>',
      '<label style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;">',
      '<input type="checkbox" id="spcMsgChimeToggle" ' + (meta.messageChime ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#2E7D32;">',
      '<span>تشغيل صوت تنبيه عند وصول رسالة جديدة</span>',
      '</label>'
    ].join('');

    var grid = document.getElementById('spcPresetGrid');
    presets.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spc-ring-opt' + (meta.preset === p.id ? ' active' : '');
      btn.textContent = p.label;
      btn.onclick = function () {
        if (alerts && alerts.setPreset) alerts.setPreset(p.id, key);
        renderRingtoneSettingsCard();
        if (alerts && alerts.preview) alerts.preview(key).catch(function () {});
        toast('✅ تم اختيار النغمة لهذا الحساب.');
      };
      grid.appendChild(btn);
    });

    document.getElementById('spcCloseRingtoneBtn').onclick = function () {
      state.ringtonePanelOpen = false;
      if (alerts && alerts.stopPreview) alerts.stopPreview();
      renderRingtoneSettingsCard();
    };

    var fileInput = document.getElementById('spcRingtoneFileInput');
    document.getElementById('spcUploadRingtoneBtn').onclick = function () { fileInput.click(); };
    fileInput.onchange = async function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!f || !alerts || !alerts.saveCustomRingtone) return;
      try {
        toast('⏳ جاري حفظ نغمة الرنين من جهازك...');
        await alerts.saveCustomRingtone(f, key);
        renderRingtoneSettingsCard();
        toast('✅ تم تعيين نغمة الرنين المخصصة لهذا الحساب!');
        alerts.preview(key).catch(function () {});
      } catch (err) {
        toast('❌ ' + (err && err.message ? err.message : 'تعذر حفظ النغمة'));
      }
    };

    document.getElementById('spcPreviewRingtoneBtn').onclick = function () {
      if (!alerts || !alerts.preview) return;
      alerts.preview(key).catch(function (err) {
        toast('⚠️ ' + (err && err.message ? err.message : 'تعذر تشغيل النغمة.'));
      });
    };
    document.getElementById('spcStopPreviewRingtoneBtn').onclick = function () {
      if (alerts && alerts.stopPreview) alerts.stopPreview();
    };
    var clearBtn = document.getElementById('spcClearRingtoneBtn');
    if (clearBtn) {
      clearBtn.onclick = async function () {
        if (!alerts || !alerts.clearCustomRingtone) return;
        await alerts.clearCustomRingtone(key);
        alerts.stopPreview();
        renderRingtoneSettingsCard();
        toast('تمت استعادة النغمة الافتراضية.');
      };
    }
    document.getElementById('spcMsgChimeToggle').onchange = function (e) {
      if (alerts && alerts.setMessageChime) alerts.setMessageChime(!!e.target.checked, key);
    };
  }

  function updateTabLabels() {
    var map = {
      chats: '💬 محادثاتي' + (state.counts.chats ? ' (' + state.counts.chats + ')' : ''),
      friends: '👥 الأصدقاء' + (state.counts.friends ? ' (' + state.counts.friends + ')' : ''),
      requests: '📩 الطلبات' + (state.counts.requests ? ' (' + state.counts.requests + ')' : ''),
      calls: '📞 المكالمات'
    };
    document.querySelectorAll('[data-spc-tab]').forEach(function (btn) {
      var key = btn.getAttribute('data-spc-tab');
      if (map[key]) btn.textContent = map[key];
    });
    var homeBadge = document.getElementById('msgBadge');
    if (homeBadge) {
      if (state.counts.requests > 0) {
        homeBadge.textContent = String(state.counts.requests);
        homeBadge.style.display = 'flex';
      } else {
        homeBadge.style.display = 'none';
      }
    }
  }

  async function refreshTabCounts() {
    if (!client || !state.user) return;
    try {
      var uid = state.user.id;
      var reqRes = await client.from('chat_friend_requests')
        .select('id,sender_id,recipient_id,status,created_at,updated_at')
        .or('sender_id.eq.' + uid + ',recipient_id.eq.' + uid)
        .order('updated_at', { ascending: false })
        .limit(500);
      if (!reqRes.error && reqRes.data) {
        notifyNewFriendRequests(reqRes.data, uid);
        var rels = buildRelationshipMap(reqRes.data, uid);
        var acceptedIds = Object.keys(rels).filter(function (id) { return rels[id] && rels[id].status === 'accepted'; });
        var pendingIncoming = reqRes.data.filter(function (r) { return r.status === 'pending' && r.recipient_id === uid; });
        var idsForLookup = acceptedIds.concat(pendingIncoming.map(function (r) { return r.sender_id; }));
        var profMap = idsForLookup.length ? await profilesById(idsForLookup) : {};
        var uniqueFriends = Object.create(null);
        acceptedIds.forEach(function (id) { uniqueFriends[dedupeNameKey(profMap[id], id)] = true; });
        var uniqueIncoming = Object.create(null);
        pendingIncoming.forEach(function (r) { uniqueIncoming[dedupeNameKey(profMap[r.sender_id], r.sender_id)] = true; });
        state.counts.friends = Object.keys(uniqueFriends).length;
        state.counts.requests = Object.keys(uniqueIncoming).length;
      }
      var convRes = await client.from('chat_conversations')
        .select('id,user_low,user_high')
        .or('user_low.eq.' + uid + ',user_high.eq.' + uid)
        .limit(200);
      if (!convRes.error && convRes.data) {
        var peerIds = convRes.data.map(function (c) { return c.user_low === uid ? c.user_high : c.user_low; });
        var peerMap = peerIds.length ? await profilesById(peerIds) : {};
        var uniqueChats = Object.create(null);
        convRes.data.forEach(function (c) {
          var pid = c.user_low === uid ? c.user_high : c.user_low;
          uniqueChats[dedupeNameKey(peerMap[pid], pid)] = true;
        });
        state.counts.chats = Object.keys(uniqueChats).length;
      }
      updateTabLabels();
    } catch (_) {}
  }

  function notifyNewFriendRequests(rows, uid) {
    var incoming = (rows || []).filter(function (row) {
      return row && row.status === 'pending' && row.recipient_id === uid;
    });
    var key = 'hafez_friend_request_notice_' + String(uid);
    var seen = [];
    try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    var fresh = incoming.filter(function (row) { return seen.indexOf(row.id) < 0; });
    try { localStorage.setItem(key, JSON.stringify(incoming.map(function (row) { return row.id; }).slice(-100))); } catch (_) {}
    if (fresh.length) {
      toast('📩 لديك ' + fresh.length + ' طلب صداقة جديد. افتح تبويب «الطلبات» للمراجعة.');
      if (window.HafezCallAlerts && window.HafezCallAlerts.playMessageChime) {
        window.HafezCallAlerts.playMessageChime(currentAccountKey());
      }
    }
  }

  function makeHomeShell() {
    var content = currentHomeContent();
    if (!content) return null;
    ensureHomeButton(document.getElementById('messagesScreen'));
    content.innerHTML = [
      '<div id="spcIdentityHero" class="spc-hero">',
      '<div class="spc-hero-top">',
      '<div class="spc-hero-id">',
      '<div class="spc-hero-avatar" id="spcHeroAvatar">👤</div>',
      '<div style="min-width:0;flex:1">',
      '<div class="spc-hero-name" id="spcHeroName">جارٍ تجهيز حساب الدردشة…</div>',
      '<div class="spc-hero-meta" id="spcHeroMeta"></div>',
      '</div></div>',
      '<div class="spc-hero-actions">',
      '<button type="button" class="spc-hero-btn" id="spcRingtoneToggleBtn">🎵 نغمة الرنين</button>',
      '<button type="button" class="spc-hero-btn" id="spcCallAlertButton">🔔 التنبيهات</button>',
      '</div></div></div>',
      '<div id="spcRingtoneCard" class="spc-ringtone-card" style="display:none"></div>',
      '<div class="spc-tabs" role="tablist">',
      '<button class="spc-tab active" data-spc-tab="chats">💬 محادثاتي</button>',
      '<button class="spc-tab" data-spc-tab="friends">👥 الأصدقاء</button>',
      '<button class="spc-tab" data-spc-tab="requests">📩 الطلبات</button>',
      '<button class="spc-tab" data-spc-tab="calls">📞 المكالمات</button></div>',
      '<div class="spc-top-actions">',
      '<button class="spc-btn spc-blue" id="spcGroupButton">👥 الدردشة الجماعية</button>',
      '<button class="spc-btn spc-outline" id="spcAddFriendQuickBtn">➕ إضافة أصدقاء جدد</button>',
      '</div>',
      '<div id="spcHomeContent"><div class="empty-state">⏳ جارٍ التحميل…</div></div>'
    ].join('');

    content.querySelectorAll('[data-spc-tab]').forEach(function (button) {
      button.addEventListener('click', function () { openHomeTab(button.getAttribute('data-spc-tab')); });
    });
    var groupButton = document.getElementById('spcGroupButton');
    if (groupButton) groupButton.onclick = window.openPublicChat;
    var addQuick = document.getElementById('spcAddFriendQuickBtn');
    if (addQuick) addQuick.onclick = function () { openHomeTab('friends'); };
    var ringtoneBtn = document.getElementById('spcRingtoneToggleBtn');
    if (ringtoneBtn) {
      ringtoneBtn.onclick = function () {
        state.ringtonePanelOpen = !state.ringtonePanelOpen;
        renderRingtoneSettingsCard();
      };
    }
    var callAlertButton = document.getElementById('spcCallAlertButton');
    if (window.HafezCallAlerts) window.HafezCallAlerts.bindButton(callAlertButton);
    renderRingtoneSettingsCard();
    return content;
  }

  function refreshIdentityNote() {
    var nameEl = document.getElementById('spcHeroName');
    var metaEl = document.getElementById('spcHeroMeta');
    var avatarEl = document.getElementById('spcHeroAvatar');
    if (!nameEl || !state.profile) return;
    var displayName = memberLabel(state.profile);
    nameEl.textContent = displayName;
    if (avatarEl) {
      var img = avatarSource(state.profile);
      avatarEl.innerHTML = '';
      if (img) {
        var imgNode = document.createElement('img');
        imgNode.src = img;
        imgNode.alt = displayName;
        imgNode.referrerPolicy = 'no-referrer';
        imgNode.onerror = function () { imgNode.remove(); avatarEl.textContent = Array.from(displayName)[0] || '👤'; };
        avatarEl.appendChild(imgNode);
      } else {
        avatarEl.textContent = Array.from(displayName)[0] || '👤';
      }
    }
    if (metaEl) {
      metaEl.innerHTML = '';
      var selfBadge = presenceBadge(state.user && state.user.id);
      selfBadge.id = 'spcSelfPresence';
      metaEl.appendChild(selfBadge);
      var sep = document.createElement('span');
      sep.textContent = ' · ';
      metaEl.appendChild(sep);
      var savedNote = document.createElement('span');
      savedNote.textContent = 'محادثاتك وأصدقاؤك محفوظون تلقائياً';
      metaEl.appendChild(savedNote);
    }
  }

  function rowCard(icon, title, subtitle, actions, photoUrl, presenceUserId) {
    var row = document.createElement('div'); row.className = 'spc-card';
    var avatar = document.createElement('div'); avatar.className = 'spc-avatar';
    var fallback = icon || Array.from(String(title || 'مستخدم').trim())[0] || '👤';
    var imageUrl = avatarSource({ avatar_url: photoUrl });
    if (imageUrl) {
      var image = document.createElement('img'); image.src = imageUrl; image.alt = title || 'صورة الحساب';
      image.loading = 'lazy'; image.referrerPolicy = 'no-referrer';
      image.onerror = function () { image.remove(); avatar.textContent = fallback; };
      avatar.appendChild(image);
    } else avatar.textContent = fallback;
    var info = document.createElement('div'); info.className = 'spc-info';
    var nameRow = document.createElement('div'); nameRow.className = 'spc-name-row';
    var name = document.createElement('b'); name.textContent = title || 'مستخدم';
    nameRow.appendChild(name);
    if (presenceUserId) nameRow.appendChild(presenceBadge(presenceUserId));
    var detail = document.createElement('div'); detail.className = 'spc-small'; detail.textContent = subtitle || '';
    info.appendChild(nameRow); info.appendChild(detail); row.appendChild(avatar); row.appendChild(info);
    if (actions) row.appendChild(actions);
    return row;
  }

  function actionButton(label, className, handler) {
    var button = document.createElement('button'); button.type = 'button'; button.className = 'spc-btn ' + (className || 'spc-green');
    button.textContent = label; button.onclick = handler; return button;
  }

  function twoActions(first, second) {
    var box = document.createElement('div'); box.className = 'spc-actions';
    box.appendChild(first); if (second) box.appendChild(second); return box;
  }

  function peerIdFromConversation(conversation) {
    return conversation.user_low === state.user.id ? conversation.user_high : conversation.user_low;
  }

  async function profilesById(ids) {
    var unique = Array.from(new Set((ids || []).filter(Boolean)));
    if (!unique.length) return {};
    var map = {};
    var result = await client.from('chat_profiles').select('id,display_name,avatar_url').in('id', unique);
    if (!result.error && result.data) {
      result.data.forEach(function (profile) { map[profile.id] = profile; });
    }
    var missing = unique.filter(function (id) { return !map[id]; });
    if (missing.length) {
      try {
        var offset = 0;
        for (var pageIdx = 0; pageIdx < 6 && missing.length; pageIdx++) {
          var dirRes = await client.rpc('chat_list_directory_page', { p_query: '', p_limit: 250, p_offset: offset });
          if (dirRes.error || !dirRes.data || !dirRes.data.length) break;
          dirRes.data.forEach(function (row) {
            if (missing.indexOf(row.profile_id) >= 0) {
              map[row.profile_id] = { id: row.profile_id, display_name: row.display_name, avatar_url: row.avatar_url };
            }
          });
          missing = unique.filter(function (id) { return !map[id]; });
          if (dirRes.data.length < 250) break;
          offset += 250;
        }
      } catch (_) {}
    }
    return map;
  }

  function buildRelationshipMap(rows, uid) {
    var priority = { accepted: 3, pending: 2, rejected: 1 };
    var relationships = {};
    (rows || []).forEach(function (req) {
      var otherId = req.sender_id === uid ? req.recipient_id : req.sender_id;
      var current = relationships[otherId];
      if (!current) {
        relationships[otherId] = req;
        return;
      }
      var curScore = priority[current.status] || 0;
      var nextScore = priority[req.status] || 0;
      if (nextScore > curScore) {
        relationships[otherId] = req;
      }
    });
    return relationships;
  }

  function deduplicateDirectory(list, relationships, options) {
    options = options || {};
    var ownKey = selfNameKey();
    var groups = Object.create(null);
    var order = [];
    (list || []).forEach(function (profile, idx) {
      if (!profile || !profile.profile_id || (state.user && profile.profile_id === state.user.id)) return;
      var key = dedupeNameKey(profile, profile.profile_id);
      if (options.hideSelfName && ownKey && key === ownKey && !relationships[profile.profile_id]) return;
      if (!groups[key]) {
        groups[key] = [];
        order.push(key);
      }
      groups[key].push({ profile: profile, idx: idx });
    });

    function profileRank(entry) {
      var p = entry.profile;
      var rel = relationships[p.profile_id];
      var score = 0;
      if (rel && rel.status === 'accepted') score += 10000;
      else if (rel && rel.status === 'pending') score += 5000;
      if (presenceIsActive(p.profile_id)) score += 1000;
      if (avatarSource(p)) score += 100;
      return score - (entry.idx * 0.001);
    }

    return order.map(function (key) {
      var candidates = groups[key];
      if (candidates.length === 1) return candidates[0].profile;
      candidates.sort(function (a, b) { return profileRank(b) - profileRank(a); });
      return candidates[0].profile;
    });
  }

  function formatSmartTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('ar-EG');
  }

  async function openHomeTab(tab) {
    if (!client || !state.user) return;
    state.homeTab = tab || 'chats';
    document.querySelectorAll('[data-spc-tab]').forEach(function (button) {
      button.classList.toggle('active', button.getAttribute('data-spc-tab') === state.homeTab);
    });
    var box = document.getElementById('spcHomeContent');
    if (!box) return;
    box.innerHTML = '<div class="empty-state">⏳ جارٍ التحميل…</div>';
    try {
      refreshTabCounts();
      if (state.homeTab === 'friends') return await renderFriends(box);
      if (state.homeTab === 'requests') return await renderRequests(box);
      if (state.homeTab === 'calls') return await renderCallHistory(box);
      return await renderChats(box);
    } catch (error) { reportError(error, 'تعذر تحميل هذا القسم. تحقق من الشبكة وحاول مجددًا.'); }
  }

  async function latestMessagesForConversations(convIds) {
    var map = {};
    if (!convIds || !convIds.length) return map;
    try {
      var res = await client.from('chat_messages')
        .select('conversation_id,sender_id,body,kind,created_at')
        .in('conversation_id', convIds.slice(0, 40))
        .order('created_at', { ascending: false })
        .limit(120);
      if (!res.error && res.data) {
        res.data.forEach(function (msg) {
          if (!map[msg.conversation_id]) map[msg.conversation_id] = msg;
        });
      }
    } catch (_) {}
    return map;
  }

  async function renderChats(box) {
    var uid = state.user.id;
    var result = await client.from('chat_conversations')
      .select('id,user_low,user_high,updated_at')
      .or('user_low.eq.' + uid + ',user_high.eq.' + uid)
      .order('updated_at', { ascending: false }).limit(200);
    if (result.error) throw result.error;
    var rawConversations = result.data || [];

    box.innerHTML = '';
    if (!rawConversations.length) {
      state.counts.chats = 0;
      updateTabLabels();
      var empty = document.createElement('div'); empty.className = 'empty-state';
      empty.innerHTML = '<div class="empty-state-icon">💬</div><p>لا توجد محادثات بعد.</p><p style="font-size:12px">أضف أصدقاءك من تبويب «الأصدقاء» وبمجرد قبول الصداقة ستظهر المحادثة هنا.</p>';
      box.appendChild(empty); return;
    }

    var convIds = rawConversations.map(function (c) { return c.id; });
    var peersPromise = profilesById(rawConversations.map(peerIdFromConversation));
    var latestPromise = latestMessagesForConversations(convIds);
    var peers = await peersPromise;
    var latestMap = await latestPromise;

    var groupedChats = Object.create(null);
    var chatOrder = [];
    rawConversations.forEach(function (conv) {
      var pid = peerIdFromConversation(conv);
      var key = dedupeNameKey(peers[pid], pid);
      if (!groupedChats[key]) {
        groupedChats[key] = [];
        chatOrder.push(key);
      }
      groupedChats[key].push(conv);
    });

    function chatRank(conv) {
      var pid = peerIdFromConversation(conv);
      var lastMsg = latestMap[conv.id];
      var msgTime = lastMsg && lastMsg.created_at ? Date.parse(lastMsg.created_at) || 0 : 0;
      var convTime = conv.updated_at ? Date.parse(conv.updated_at) || 0 : 0;
      return (lastMsg ? 1e15 : 0) + (presenceIsActive(pid) ? 1e13 : 0) + Math.max(msgTime, convTime);
    }

    var conversations = chatOrder.map(function (key) {
      var group = groupedChats[key];
      if (group.length === 1) return group[0];
      group.sort(function (a, b) { return chatRank(b) - chatRank(a); });
      return group[0];
    });

    state.counts.chats = conversations.length;
    updateTabLabels();

    conversations.forEach(function (conversation) {
      var peerId = peerIdFromConversation(conversation);
      var peer = peers[peerId] || { id: peerId, display_name: 'صديق' };
      var lastMsg = latestMap[conversation.id];
      var preview = 'محادثة خاصة';
      if (lastMsg) {
        var prefix = lastMsg.sender_id === uid ? 'أنت: ' : '';
        if (lastMsg.kind === 'image') preview = prefix + '📷 صورة';
        else if (lastMsg.kind === 'video') preview = prefix + '🎥 فيديو';
        else if (lastMsg.kind === 'audio') preview = prefix + '🎙️ رسالة صوتية';
        else preview = prefix + String(lastMsg.body || '').slice(0, 42);
      }
      var time = formatSmartTime((lastMsg && lastMsg.created_at) || conversation.updated_at);
      var subtitle = time ? preview + ' · ' + time : preview;
      var open = actionButton('💬 فتح', 'spc-green', function () { window.openChat(conversation.id, peerId, peer); });
      box.appendChild(rowCard('💬', memberLabel(peer), subtitle, open, peer.avatar_url, peerId));
    });
  }

  async function renderFriends(box) {
    box.innerHTML = '';
    var searchBar = document.createElement('div'); searchBar.className = 'spc-search';
    var input = document.createElement('input'); input.type = 'search'; input.className = 'form-input'; input.maxLength = 80;
    input.autocomplete = 'off'; input.placeholder = 'ابحث باسم الصديق أو صاحب الحساب...';
    var searchButton = actionButton('🔎 بحث', 'spc-blue', function () { updateDirectorySearch(); input.focus(); });
    searchButton.setAttribute('aria-label', 'بحث عن صديق بالاسم');
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); updateDirectorySearch(); }
    });
    searchBar.appendChild(input); searchBar.appendChild(searchButton); box.appendChild(searchBar);

    var uid = state.user.id;
    var reqPromise = client.from('chat_friend_requests')
      .select('id,sender_id,recipient_id,status,created_at,updated_at')
      .or('sender_id.eq.' + uid + ',recipient_id.eq.' + uid)
      .order('updated_at', { ascending: false }).limit(1000);
    var convPromise = client.from('chat_conversations')
      .select('id,user_low,user_high,updated_at')
      .or('user_low.eq.' + uid + ',user_high.eq.' + uid)
      .order('updated_at', { ascending: false }).limit(200);

    var requestResult = await reqPromise;
    if (requestResult.error) throw requestResult.error;
    var convResult = await convPromise;
    var convByPeer = Object.create(null);
    if (!convResult.error && convResult.data) {
      convResult.data.forEach(function (c) {
        var pid = c.user_low === uid ? c.user_high : c.user_low;
        if (!convByPeer[pid]) convByPeer[pid] = c;
      });
    }

    var relationships = buildRelationshipMap(requestResult.data || [], uid);
    var rawFriendIds = Object.keys(relationships).filter(function (id) {
      return relationships[id] && relationships[id].status === 'accepted';
    });

    var friendProfiles = await profilesById(rawFriendIds);
    var friendGroups = Object.create(null);
    var friendOrder = [];
    rawFriendIds.forEach(function (id) {
      var prof = friendProfiles[id] || { id: id, display_name: 'صديق' };
      var key = dedupeNameKey(prof, id);
      if (!friendGroups[key]) {
        friendGroups[key] = [];
        friendOrder.push(key);
      }
      friendGroups[key].push(id);
    });

    function friendRank(id) {
      var prof = friendProfiles[id] || {};
      var rel = relationships[id] || {};
      var conv = convByPeer[id];
      var score = 0;
      if (conv) score += 1e14 + (Date.parse(conv.updated_at || '') || 0);
      if (presenceIsActive(id)) score += 1e13;
      if (avatarSource(prof)) score += 1e12;
      score += (Date.parse(rel.updated_at || rel.created_at || '') || 0);
      return score;
    }

    var friendIds = friendOrder.map(function (key) {
      var group = friendGroups[key];
      if (group.length === 1) return group[0];
      group.sort(function (a, b) { return friendRank(b) - friendRank(a); });
      return group[0];
    });

    var dedupedAcceptedNames = Object.create(null);
    friendIds.forEach(function (id) {
      var prof = friendProfiles[id];
      if (prof) dedupedAcceptedNames[dedupeNameKey(prof, id)] = id;
    });

    state.counts.friends = friendIds.length;
    updateTabLabels();

    var friendsTitle = document.createElement('div'); friendsTitle.className = 'spc-section-head';
    friendsTitle.textContent = '👥 أصدقائي (' + friendIds.length + ')';
    box.appendChild(friendsTitle);
    var friendsBox = document.createElement('div'); box.appendChild(friendsBox);

    var suggestionsTitle = document.createElement('div'); suggestionsTitle.className = 'spc-section-head';
    suggestionsTitle.textContent = '✨ اقتراحات صداقة';
    box.appendChild(suggestionsTitle);
    var suggestionsBox = document.createElement('div'); box.appendChild(suggestionsBox);

    var directoryTitle = document.createElement('div'); directoryTitle.className = 'spc-section-head';
    directoryTitle.textContent = '🌐 كل الحسابات';
    box.appendChild(directoryTitle);
    var directoryBox = document.createElement('div'); box.appendChild(directoryBox);
    var loadMoreButton = actionButton('عرض المزيد', 'spc-gray', function () { loadDirectoryPage(false); });
    loadMoreButton.style.display = 'none'; box.appendChild(loadMoreButton);

    friendsBox.innerHTML = '';
    if (!friendIds.length) {
      friendsBox.innerHTML = '<div class="spc-note">لا توجد صداقات مقبولة بعد. ابحث عن صديقك بالاسم أدناه واضغط «إضافة صديق»، أو راجع تبويب «الطلبات» لقبول الطلبات الواردة.</div>';
    }
    friendIds.forEach(function (id) {
      var profile = friendProfiles[id] || { id: id, display_name: 'صديق' };
      var key = dedupeNameKey(profile, id);
      var duplicateIds = friendGroups[key] || [id];
      var duplicateRequestIds = duplicateIds.map(function (fid) { return relationships[fid] && relationships[fid].id; }).filter(Boolean);
      var actions = twoActions(
        actionButton('💬 مراسلة', 'spc-green', function () { openConversationFor(id, profile); }),
        actionButton('إزالة', 'spc-outline', function () { removeFriendship(duplicateRequestIds, memberLabel(profile)); })
      );
      friendsBox.appendChild(rowCard('👤', memberLabel(profile), 'صديق مؤكد · محفوظ دائماً', actions, profile.avatar_url, id));
    });

    var directory = [];
    var directoryOffset = 0;
    var directoryQuery = '';
    var directoryHasMore = false;
    var directoryRequestToken = 0;

    function effectiveRelation(profile) {
      var direct = relationships[profile.profile_id];
      if (direct) return direct;
      var matchedFriendId = dedupedAcceptedNames[dedupeNameKey(profile, profile.profile_id)];
      if (matchedFriendId && relationships[matchedFriendId]) return relationships[matchedFriendId];
      return null;
    }

    function accountAction(profile) {
      var prior = effectiveRelation(profile);
      var targetId = prior ? (prior.sender_id === uid ? prior.recipient_id : prior.sender_id) : profile.profile_id;
      if (prior && prior.status === 'accepted') {
        return actionButton('💬 مراسلة', 'spc-green', function () { openConversationFor(targetId, profile); });
      }
      if (prior && prior.status === 'pending') {
        if (prior.sender_id === uid) {
          return actionButton('⏳ تم الإرسال (إلغاء)', 'spc-gray', function () { cancelOutgoingRequest(prior.id); });
        }
        return actionButton('✅ قبول الطلب', 'spc-green', function () { answerFriendRequest(prior.id, 'accepted', prior.sender_id); });
      }
      return actionButton('➕ إضافة صديق', 'spc-blue', function () { sendFriendRequest(profile); });
    }

    function appendAccounts(target, list, emptyText) {
      target.innerHTML = '';
      if (!list.length) { target.innerHTML = '<div class="spc-small">' + emptyText + '</div>'; return; }
      list.forEach(function (profile) {
        var relation = effectiveRelation(profile);
        var status = relation && relation.status === 'accepted' ? 'صديق مؤكد'
          : relation && relation.status === 'pending' ? (relation.sender_id === uid ? 'طلب صداقة مُرسل' : 'أرسل لك طلب صداقة')
          : 'حساب على المنصة';
        target.appendChild(rowCard('👤', memberLabel(profile), status, accountAction(profile), profile.avatar_url, profile.profile_id));
      });
    }

    function renderSuggestions() {
      var unique = deduplicateDirectory(directory, relationships, { hideSelfName: true });
      var candidates = unique.filter(function (profile) { return !effectiveRelation(profile); });
      appendAccounts(suggestionsBox, candidates.slice(0, 8), 'ستظهر اقتراحات عند توافر حسابات أخرى.');
    }

    async function loadDirectoryPage(reset) {
      if (reset) {
        directoryQuery = String(input.value || '').trim();
        directory = []; directoryOffset = 0; directoryHasMore = true;
        directoryRequestToken++;
        directoryBox.innerHTML = '<div class="spc-small">⏳ جارٍ تحميل الحسابات…</div>';
      }
      if (!directoryHasMore) return;
      var token = directoryRequestToken;
      loadMoreButton.disabled = true;
      try {
        var response = await client.rpc('chat_list_directory_page', {
          p_query: directoryQuery, p_limit: 250, p_offset: directoryOffset
        });
        if (response.error) throw response.error;
        if (token !== directoryRequestToken) return;
        var page = (response.data || []).map(function (profile) {
          return { profile_id: profile.profile_id, display_name: profile.display_name, avatar_url: profile.avatar_url };
        });
        directory = directory.concat(page);
        directoryOffset += page.length;
        directoryHasMore = page.length === 250;
        var cleanList = deduplicateDirectory(directory, relationships, { hideSelfName: !directoryQuery });
        appendAccounts(directoryBox, cleanList, directoryQuery
          ? 'لا توجد حسابات بهذا الاسم.'
          : 'ستظهر الحسابات هنا بعد دخول أصحابها إلى المنصة.');
        loadMoreButton.style.display = directoryHasMore ? '' : 'none';
        if (!directoryQuery) renderSuggestions();
      } catch (error) {
        if (token === directoryRequestToken) {
          directoryBox.innerHTML = '<div class="spc-small">تعذر تحميل الحسابات؛ حاول مرة أخرى.</div>';
          loadMoreButton.style.display = 'none';
          reportError(error, 'تعذر تحميل الحسابات.');
        }
      } finally {
        if (token === directoryRequestToken) loadMoreButton.disabled = false;
      }
    }

    var searchTimer = null;
    function updateDirectorySearch() {
      var hasQuery = !!String(input.value || '').trim();
      suggestionsTitle.style.display = hasQuery ? 'none' : '';
      suggestionsBox.style.display = hasQuery ? 'none' : '';
      if (searchTimer) window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () { loadDirectoryPage(true); }, 220);
    }
    input.addEventListener('input', updateDirectorySearch);
    await loadDirectoryPage(true);
  }

  async function requestBetween(userA, userB) {
    var first = await client.from('chat_friend_requests').select('id,sender_id,recipient_id,status,created_at,updated_at')
      .eq('sender_id', userA).eq('recipient_id', userB).order('updated_at', { ascending: false }).limit(100);
    if (first.error) throw first.error;
    var second = await client.from('chat_friend_requests').select('id,sender_id,recipient_id,status,created_at,updated_at')
      .eq('sender_id', userB).eq('recipient_id', userA).order('updated_at', { ascending: false }).limit(100);
    if (second.error) throw second.error;
    var rows = (first.data || []).concat(second.data || []);
    var priority = { accepted: 3, pending: 2, rejected: 1 };
    rows.sort(function (a, b) {
      var score = (priority[b.status] || 0) - (priority[a.status] || 0);
      if (score) return score;
      return (Date.parse(b.updated_at || b.created_at || '') || 0) - (Date.parse(a.updated_at || a.created_at || '') || 0);
    });
    return rows[0] || null;
  }

  async function sendFriendRequest(profile) {
    try {
      var prior = await requestBetween(state.user.id, profile.profile_id);
      if (prior && prior.status === 'accepted') {
        toast('أنتما صديقان بالفعل!');
        openHomeTab('friends');
        return;
      }
      if (prior && prior.status === 'pending') {
        if (prior.recipient_id === state.user.id) {
          return await answerFriendRequest(prior.id, 'accepted', prior.sender_id);
        }
        return toast('يوجد طلب صداقة معلّق بالفعل.');
      }
      var result = await client.from('chat_friend_requests').insert({
        sender_id: state.user.id, recipient_id: profile.profile_id, status: 'pending'
      }).select('id');
      if (result.error) throw result.error;
      toast('✅ تم إرسال طلب الصداقة.');
      openHomeTab('friends');
    } catch (error) { reportError(error, 'تعذر إرسال الطلب.'); }
  }

  async function cancelOutgoingRequest(requestId) {
    if (!requestId) return;
    try {
      var res = await client.from('chat_friend_requests').delete()
        .eq('id', requestId).eq('sender_id', state.user.id).eq('status', 'pending');
      if (res.error) throw res.error;
      toast('تم إلغاء طلب الصداقة.');
      openHomeTab(state.homeTab);
    } catch (error) { reportError(error, 'تعذر إلغاء الطلب.'); }
  }

  function askInlineConfirm(titleText, bodyText, onConfirm) {
    var existing = document.getElementById('spcInlineConfirm');
    if (existing) existing.remove();
    var overlay = document.createElement('div');
    overlay.id = 'spcInlineConfirm';
    overlay.className = 'spc-incoming';
    overlay.innerHTML = '<div class="spc-incoming-card" style="max-width:340px;"><h3 style="margin:0 0 8px;"></h3><p style="margin:0 0 16px;font-size:13px;line-height:1.7;"></p><div class="spc-actions" style="justify-content:center;"><button type="button" class="spc-btn spc-red" data-yes>نعم، إزالة</button><button type="button" class="spc-btn spc-gray" data-no>تراجع</button></div></div>';
    overlay.querySelector('h3').textContent = titleText;
    overlay.querySelector('p').textContent = bodyText;
    overlay.querySelector('[data-no]').onclick = function () { overlay.remove(); };
    overlay.querySelector('[data-yes]').onclick = function () { overlay.remove(); onConfirm(); };
    document.body.appendChild(overlay);
  }

  async function removeFriendship(requestIds, friendName) {
    var ids = Array.isArray(requestIds) ? requestIds.filter(Boolean) : (requestIds ? [requestIds] : []);
    if (!ids.length) return;
    askInlineConfirm('إزالة الصداقة', 'هل تريد إزالة «' + friendName + '» من قائمة الأصدقاء؟', async function () {
      try {
        var res = await client.from('chat_friend_requests').delete().in('id', ids);
        if (res.error) throw res.error;
        toast('تمت إزالة الصداقة.');
        openHomeTab('friends');
      } catch (error) { reportError(error, 'تعذر إزالة الصداقة.'); }
    });
  }

  async function renderRequests(box) {
    var uid = state.user.id;
    var result = await client.from('chat_friend_requests').select('id,sender_id,recipient_id,status,created_at')
      .or('sender_id.eq.' + uid + ',recipient_id.eq.' + uid)
      .order('created_at', { ascending: false }).limit(200);
    if (result.error) throw result.error;
    var requests = result.data || [];
    var pending = requests.filter(function (request) { return request.status === 'pending'; });
    var profiles = await profilesById(pending.map(function (request) { return request.sender_id === uid ? request.recipient_id : request.sender_id; }));
    box.innerHTML = '';

    var seenIn = Object.create(null);
    var incoming = [];
    pending.filter(function (request) { return request.recipient_id === uid; }).forEach(function (req) {
      var key = dedupeNameKey(profiles[req.sender_id], req.sender_id);
      if (seenIn[key]) return;
      seenIn[key] = true;
      incoming.push(req);
    });
    state.counts.requests = incoming.length;
    updateTabLabels();

    var incomingTitle = document.createElement('div'); incomingTitle.className = 'spc-section-head';
    incomingTitle.textContent = '📩 طلبات صداقة واردة (' + incoming.length + ')';
    box.appendChild(incomingTitle);
    if (!incoming.length) {
      var none = document.createElement('div'); none.className = 'spc-small'; none.textContent = 'لا توجد طلبات واردة حالياً.'; box.appendChild(none);
    }
    incoming.forEach(function (request) {
      var profile = profiles[request.sender_id] || { id: request.sender_id, display_name: 'مستخدم' };
      var actions = twoActions(
        actionButton('✅ قبول', 'spc-green', function () { answerFriendRequest(request.id, 'accepted', request.sender_id); }),
        actionButton('❌ رفض', 'spc-red', function () { answerFriendRequest(request.id, 'rejected', request.sender_id); })
      );
      box.appendChild(rowCard('📩', memberLabel(profile), 'يرغب في إضافتك كصديق', actions, profile.avatar_url, request.sender_id));
    });

    var seenOut = Object.create(null);
    var outgoing = [];
    pending.filter(function (request) { return request.sender_id === uid; }).forEach(function (req) {
      var key = dedupeNameKey(profiles[req.recipient_id], req.recipient_id);
      if (seenOut[key]) return;
      seenOut[key] = true;
      outgoing.push(req);
    });
    var outgoingTitle = document.createElement('div'); outgoingTitle.className = 'spc-section-head';
    outgoingTitle.textContent = '⏳ طلبات أرسلتها (' + outgoing.length + ')';
    box.appendChild(outgoingTitle);
    if (!outgoing.length) {
      var noneOut = document.createElement('div'); noneOut.className = 'spc-small'; noneOut.textContent = 'لا توجد طلبات معلقة أرسلتها.'; box.appendChild(noneOut);
    }
    outgoing.forEach(function (request) {
      var profile = profiles[request.recipient_id] || { id: request.recipient_id, display_name: 'مستخدم' };
      var cancelBtn = actionButton('إلغاء الطلب', 'spc-outline', function () { cancelOutgoingRequest(request.id); });
      box.appendChild(rowCard('⏳', memberLabel(profile), 'بانتظار موافقة الطرف الآخر', cancelBtn, profile.avatar_url, request.recipient_id));
    });
  }

  async function answerFriendRequest(requestId, status, senderId) {
    try {
      var result = await client.from('chat_friend_requests').update({ status: status })
        .eq('id', requestId).eq('recipient_id', state.user.id).eq('status', 'pending')
        .select('id,sender_id,recipient_id,status');
      if (result.error) throw result.error;
      if (!result.data || !result.data.length) {
        throw new Error('لم يتم تحديث الطلب؛ ربما تمت الإجابة عليه مسبقاً.');
      }
      var otherId = senderId || result.data[0].sender_id;
      if (status === 'accepted' && otherId) {
        try {
          await client.rpc('chat_open_conversation', { p_other_user: otherId });
        } catch (convErr) {
          console.warn('[private-chat] pre-open conversation note:', convErr);
        }
        toast('✅ تم قبول الصداقة وحفظها! أصبحت المحادثة متاحة.');
        openHomeTab('friends');
      } else {
        toast('تم رفض الطلب.');
        openHomeTab('requests');
      }
    } catch (error) { reportError(error, 'تعذر تحديث طلب الصداقة.'); }
  }

  async function openConversationFor(friendId, profile) {
    try {
      var result = await client.rpc('chat_open_conversation', { p_other_user: friendId });
      if (result.error) throw result.error;
      var friendProfile = profile && typeof profile === 'object' ? profile : { display_name: String(profile || 'مستخدم') };
      await window.openChat(result.data, friendId, friendProfile);
    } catch (error) { reportError(error, 'لا يمكن فتح المحادثة قبل قبول طلب الصداقة.'); }
  }

  async function renderCallHistory(box) {
    var uid = state.user.id;
    var result = await client.from('chat_calls')
      .select('id,conversation_id,caller_id,callee_id,call_type,status,created_at')
      .or('caller_id.eq.' + uid + ',callee_id.eq.' + uid)
      .order('created_at', { ascending: false }).limit(50);
    if (result.error) throw result.error;
    var calls = result.data || [];
    box.innerHTML = '';
    if (!calls.length) { box.innerHTML = '<div class="empty-state">لا توجد مكالمات بعد.</div>'; return; }
    var peers = await profilesById(calls.map(function (call) { return call.caller_id === uid ? call.callee_id : call.caller_id; }));
    var labels = { ringing: 'يرن', active: 'تم الاتصال', rejected: 'مرفوضة', missed: 'فائتة', busy: 'مشغول', ended: 'منتهية' };
    calls.forEach(function (call) {
      var other = call.caller_id === uid ? call.callee_id : call.caller_id;
      var profile = peers[other] || {};
      var when = call.created_at ? new Date(call.created_at).toLocaleString('ar-EG') : '';
      box.appendChild(rowCard(call.call_type === 'video' ? '📹' : '📞', memberLabel(profile), (labels[call.status] || call.status) + (when ? ' · ' + when : ''), null, profile.avatar_url, other));
    });
  }

  function stopChannel(channel) {
    if (!channel || !client) return;
    try { client.removeChannel(channel); } catch (error) { console.warn(error); }
  }

  function listenForInbox() {
    if (!client || !state.user) return;
    var uid = state.user.id;

    if (!state.requestsChannel) {
      state.requestsChannel = client.channel('spc-requests-in-' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_friend_requests', filter: 'recipient_id=eq.' + uid }, function (payload) {
          if (payload && payload.eventType === 'INSERT') {
            toast('📩 وصلك طلب صداقة جديد!');
            if (window.HafezCallAlerts && window.HafezCallAlerts.playMessageChime) {
              window.HafezCallAlerts.playMessageChime(currentAccountKey());
            }
          }
          refreshTabCounts();
          if (state.mode === 'home' && (state.homeTab === 'requests' || state.homeTab === 'friends' || state.homeTab === 'chats')) {
            openHomeTab(state.homeTab);
          }
        }).subscribe();
    }

    if (!state.requestsOutChannel) {
      state.requestsOutChannel = client.channel('spc-requests-out-' + uid)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_friend_requests', filter: 'sender_id=eq.' + uid }, function (payload) {
          var row = payload && payload.new;
          if (row && row.status === 'accepted') {
            toast('🎉 تمت الموافقة على طلب الصداقة! يمكنك المراسلة الآن.');
          }
          refreshTabCounts();
          if (state.mode === 'home' && (state.homeTab === 'friends' || state.homeTab === 'requests' || state.homeTab === 'chats')) {
            openHomeTab(state.homeTab);
          }
        }).subscribe();
    }

    if (!state.conversationsChannel) {
      state.conversationsChannel = client.channel('spc-convs-' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_conversations' }, function (payload) {
          var row = payload && (payload.new || payload.old);
          if (!row || (row.user_low !== uid && row.user_high !== uid)) return;
          refreshTabCounts();
          if (state.mode === 'home' && state.homeTab === 'chats') {
            openHomeTab('chats');
          }
        }).subscribe();
    }

    if (!state.callsInboxChannel) {
      var inboxUserId = uid;
      state.callsInboxChannel = client.channel('spc-incoming-calls-' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_calls', filter: 'callee_id=eq.' + uid }, function (payload) {
          var call = payload && (payload.new || payload.old);
          if (!call) return;
          if (payload.eventType === 'INSERT' && call.status === 'ringing') showIncomingCall(call);
          if (payload.eventType === 'UPDATE' && call.status !== 'ringing') {
            stopIncomingCallAlert(call.id);
            var modal = document.getElementById('spcIncomingCall');
            if (modal && modal.dataset.callId === call.id) modal.remove();
          }
        }).subscribe(function (status) {
          if (status !== 'SUBSCRIBED') return;
          client.from('chat_calls').select('id,conversation_id,caller_id,callee_id,call_type,status,created_at')
            .eq('callee_id', inboxUserId).eq('status', 'ringing')
            .gte('created_at', new Date(Date.now() - 60000).toISOString())
            .order('created_at', { ascending: true }).limit(5)
            .then(function (result) {
              if (result.error) { console.warn('[private-chat] could not load pending calls', result.error); return; }
              (result.data || []).forEach(showIncomingCall);
            });
        });
    }
  }

  window.openMessages = async function () {
    if (!appUser()) return toast('سجّل الدخول إلى المنصة أولًا.');
    if (window.HafezCallAlerts) window.HafezCallAlerts.unlock();
    addChatStyles();
    makeHomeShell();
    state.mode = 'home';
    pushScreen('messagesScreen');
    try {
      await ensureIdentity();
      refreshIdentityNote();
      renderRingtoneSettingsCard();
      listenForInbox();
      await openHomeTab(state.homeTab || 'chats');
    } catch (error) {
      reportError(error, 'تعذر تشغيل الدردشة الآن. تأكد من الاتصال ثم أعد فتحها.');
      var box = document.getElementById('spcHomeContent');
      if (box) box.innerHTML = '<div class="empty-state">تعذر تهيئة الدردشة. أعد المحاولة عند توفر الإنترنت.</div>';
    }
  };

  window.openNewMessage = function () { return window.openFriendsDirectory(); };
  window.openFriendsDirectory = function () { state.homeTab = 'friends'; return window.openMessages(); };
  window.openFriendRequests = function () { state.homeTab = 'requests'; return window.openMessages(); };
  window.openCallHistory = function () { state.homeTab = 'calls'; return window.openMessages(); };
  window.openPublicChat = function () {
    state.mode = 'group';
    if (typeof legacyOpenPublicChat === 'function') return legacyOpenPublicChat.apply(this, arguments);
    toast('الدردشة الجماعية غير متاحة حاليًا.');
  };

  window.openChat = async function (conversationId, friendId, profile) {
    if (!conversationId || !friendId) return toast('بيانات المحادثة غير مكتملة.');
    addChatStyles();
    state.mode = 'private'; state.conversationId = conversationId; state.lastMessageId = '';
    state.friend = profile && typeof profile === 'object'
      ? { id: friendId, display_name: memberLabel(profile), avatar_url: avatarSource(profile) }
      : { id: friendId, display_name: memberLabel(profile), avatar_url: '' };
    var screen = document.getElementById('supabasePrivateChatScreen');
    if (!screen) screen = createPrivateChatScreen();
    var title = screen.querySelector('[data-spc-title]');
    if (title) title.textContent = memberLabel(state.friend.display_name);
    var header = screen.querySelector('.logo');
    if (header) {
      var oldPresence = header.querySelector('[data-spc-header-presence]');
      if (oldPresence) oldPresence.remove();
      var headerPresence = presenceBadge(friendId);
      headerPresence.classList.add('spc-header-presence');
      headerPresence.setAttribute('data-spc-header-presence', 'true');
      if (title) title.after(headerPresence); else header.appendChild(headerPresence);
    }
    if (state.messageChannel) { stopChannel(state.messageChannel); state.messageChannel = null; }
    pushScreen('supabasePrivateChatScreen');
    await loadMessages();
    state.messageChannel = client.channel('spc-messages-' + conversationId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: 'conversation_id=eq.' + conversationId }, function (payload) {
        var row = payload && payload.new;
        if (payload && payload.eventType === 'INSERT' && row && state.user && row.sender_id !== state.user.id) {
          if (window.HafezCallAlerts && window.HafezCallAlerts.playMessageChime) {
            window.HafezCallAlerts.playMessageChime(currentAccountKey());
          }
        }
        loadMessages();
      })
      .subscribe();
  };

  function createPrivateChatScreen() {
    var screen = document.createElement('div'); screen.id = 'supabasePrivateChatScreen';
    screen.className = 'screen spc-chat-screen';
    screen.innerHTML = '<div class="top-bar"><button class="icon-btn" data-spc-back>→</button><div class="logo"><span data-spc-title>محادثة خاصة</span></div><div class="spc-call-actions"><button type="button" data-call-audio title="مكالمة صوتية">📞</button><button type="button" data-call-video title="مكالمة فيديو">📹</button></div></div><div class="content"><div id="spcMessages" class="spc-messages"></div></div><div id="spcEmojiTray" class="spc-emoji-tray"></div><div class="spc-composer"><input id="spcFileInput" type="file" accept="image/*,video/mp4,video/webm,audio/*" hidden><button type="button" class="spc-icon-tool" id="spcEmojiBtn" title="رموز تعبيرية">😊</button><button type="button" class="spc-icon-tool" id="spcAttach" title="إرسال صورة أو فيديو أو صوت">📎</button><button type="button" class="spc-icon-tool" id="spcRecord" title="تسجيل رسالة صوتية">🎙️</button><input type="text" id="spcMessageInput" maxlength="4000" placeholder="اكتب رسالة…"><button type="button" id="spcSend">➤</button></div>';
    document.body.appendChild(screen);
    screen.querySelector('[data-spc-back]').onclick = closePrivateChat;
    screen.querySelector('[data-call-audio]').onclick = function () { window.startChatCall('audio'); };
    ensureHomeButton(screen);
    screen.querySelector('[data-call-video]').onclick = function () { window.startChatCall('video'); };

    var tray = document.getElementById('spcEmojiTray');
    var inputEl = document.getElementById('spcMessageInput');
    quickEmojis.forEach(function (emoji) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = emoji;
      b.onclick = function () {
        if (inputEl) {
          inputEl.value += emoji;
          inputEl.focus();
        }
        tray.classList.remove('open');
      };
      tray.appendChild(b);
    });
    document.getElementById('spcEmojiBtn').onclick = function () {
      tray.classList.toggle('open');
    };

    var file = document.getElementById('spcFileInput');
    document.getElementById('spcAttach').onclick = function () { file.click(); };
    file.onchange = function () { if (file.files && file.files[0]) uploadMedia(file.files[0]); file.value = ''; };
    document.getElementById('spcSend').onclick = sendPrivateMessage;
    inputEl.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendPrivateMessage(); }
    });
    document.getElementById('spcRecord').onclick = toggleVoiceRecording;
    return screen;
  }

  function closePrivateChat() {
    if (state.messageChannel) { stopChannel(state.messageChannel); state.messageChannel = null; }
    var tray = document.getElementById('spcEmojiTray');
    if (tray) tray.classList.remove('open');
    state.mode = 'home'; state.conversationId = ''; state.friend = null;
    if (!Array.isArray(window.screenHistory)) window.screenHistory = [];
    var history = window.screenHistory;
    var current = window.currentScreen;
    while (history.length && history[history.length - 1] === current) history.pop();
    if (history[history.length - 1] !== 'messagesScreen') history.push('messagesScreen');
    if (typeof window.goBack === 'function') window.goBack();
    else if (typeof window.showScreen === 'function') window.showScreen('messagesScreen');
    openHomeTab(state.homeTab || 'chats');
  }

  function dayLabel(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var today = new Date();
    var yesterday = new Date(today.getTime() - 86400000);
    if (d.toDateString() === today.toDateString()) return 'اليوم';
    if (d.toDateString() === yesterday.toDateString()) return 'أمس';
    return d.toLocaleDateString('ar-EG');
  }

  function openImageLightbox(url) {
    if (!url) return;
    var ov = document.createElement('div');
    ov.className = 'spc-lightbox';
    var img = document.createElement('img');
    img.src = url;
    img.alt = 'معاينة الصورة';
    ov.appendChild(img);
    ov.onclick = function () { ov.remove(); };
    document.body.appendChild(ov);
  }

  async function loadMessages() {
    if (!client || !state.conversationId) return;
    var box = document.getElementById('spcMessages');
    if (!box) return;
    var result = await client.from('chat_messages')
      .select('id,sender_id,body,kind,media_path,media_mime,created_at')
      .eq('conversation_id', state.conversationId)
      .order('created_at', { ascending: false }).limit(150);
    if (result.error) { reportError(result.error, 'تعذر تحميل الرسائل.'); return; }
    var messages = (result.data || []).reverse();
    box.innerHTML = '';
    if (!messages.length) {
      var empty = document.createElement('div'); empty.className = 'empty-state'; empty.textContent = 'لا توجد رسائل بعد؛ ابدأ المحادثة الآن.'; box.appendChild(empty); return;
    }
    var prevDay = '';
    for (var i = 0; i < messages.length; i++) {
      var message = messages[i];
      var dLabel = dayLabel(message.created_at);
      if (dLabel && dLabel !== prevDay) {
        prevDay = dLabel;
        var sep = document.createElement('div');
        sep.className = 'spc-date-sep';
        sep.textContent = dLabel;
        box.appendChild(sep);
      }
      var mine = message.sender_id === state.user.id;
      var bubble = document.createElement('div'); bubble.className = 'spc-bubble ' + (mine ? 'mine' : 'other');
      var sender = document.createElement('div'); sender.style.fontSize = '11px'; sender.style.fontWeight = 'bold'; sender.style.marginBottom = '2px';
      sender.textContent = mine ? 'أنت' : memberLabel(state.friend && state.friend.display_name);
      bubble.appendChild(sender);
      if (message.kind === 'text') {
        var body = document.createElement('div'); body.textContent = message.body || ''; bubble.appendChild(body);
      } else if (message.media_path) {
        await appendPrivateMedia(bubble, message);
      }
      var meta = document.createElement('div'); meta.className = 'spc-bubble-meta';
      var time = document.createElement('span');
      time.textContent = message.created_at ? new Date(message.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
      meta.appendChild(time);
      if (message.kind === 'text' && message.body) {
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'spc-copy-btn';
        copyBtn.title = 'نسخ الرسالة';
        copyBtn.textContent = '📋';
        (function (txt) {
          copyBtn.onclick = function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(txt).then(function () { toast('📋 تم نسخ الرسالة'); }).catch(function () {});
            }
          };
        })(message.body);
        meta.appendChild(copyBtn);
      }
      bubble.appendChild(meta);
      box.appendChild(bubble);
    }
    box.scrollTop = box.scrollHeight;
  }

  async function appendPrivateMedia(container, message) {
    var signed = await client.storage.from('chat-private-media').createSignedUrl(message.media_path, 3600);
    if (signed.error || !signed.data || !signed.data.signedUrl) {
      var unavailable = document.createElement('div'); unavailable.textContent = 'تعذر تحميل المرفق الخاص.'; container.appendChild(unavailable); return;
    }
    var url = signed.data.signedUrl;
    var node;
    if (message.kind === 'image') {
      node = document.createElement('img'); node.alt = 'صورة خاصة';
      node.onclick = function () { openImageLightbox(url); };
    } else if (message.kind === 'video') {
      node = document.createElement('video'); node.controls = true; node.playsInline = true;
    } else {
      node = document.createElement('audio'); node.controls = true;
    }
    node.className = 'spc-media'; node.src = url; container.appendChild(node);
  }

  async function sendPrivateMessage() {
    if (state.mode !== 'private' || !state.conversationId || !state.user) return;
    var input = document.getElementById('spcMessageInput');
    var body = input && input.value.trim();
    if (!body) return;
    var tray = document.getElementById('spcEmojiTray');
    if (tray) tray.classList.remove('open');
    var result = await client.from('chat_messages').insert({
      conversation_id: state.conversationId, sender_id: state.user.id, body: body, kind: 'text'
    });
    if (result.error) return reportError(result.error, 'تعذر إرسال الرسالة.');
    input.value = '';
    await loadMessages();
  }

  function normalizeMime(file) { return String(file && file.type || '').split(';')[0].trim().toLowerCase(); }
  function kindForMime(mime) {
    if (mime.indexOf('image/') === 0) return 'image';
    if (mime.indexOf('video/') === 0) return 'video';
    if (mime.indexOf('audio/') === 0) return 'audio';
    return '';
  }
  function extensionForMime(mime) {
    return ({
      'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/avif': 'avif',
      'video/mp4': 'mp4', 'video/webm': 'webm', 'audio/webm': 'webm', 'audio/ogg': 'ogg',
      'audio/mp4': 'm4a', 'audio/mpeg': 'mp3'
    })[mime] || '';
  }

  async function uploadMedia(fileOrBlob) {
    if (state.mode !== 'private' || !state.conversationId || !state.user) return;
    var mime = normalizeMime(fileOrBlob);
    var kind = kindForMime(mime);
    var allowed = ['image/jpeg','image/png','image/gif','image/webp','image/avif','video/mp4','video/webm','audio/webm','audio/ogg','audio/mp4','audio/mpeg'];
    if (!kind || allowed.indexOf(mime) < 0) return toast('النوع غير مدعوم؛ استخدم صورة أو MP4/WEBM أو صوتًا شائعًا.');
    if (fileOrBlob.size > maxMediaBytes) return toast('الحد الأقصى للمرفق 25 ميجابايت.');
    var extension = extensionForMime(mime);
    var path = state.conversationId + '/' + state.user.id + '/' + Date.now() + '-' + randomFileToken() + '.' + extension;
    toast('⏳ جارٍ رفع مرفق خاص…');
    var upload = await client.storage.from('chat-private-media').upload(path, fileOrBlob, {
      contentType: mime, cacheControl: '3600', upsert: false
    });
    if (upload.error) return reportError(upload.error, 'تعذر رفع المرفق الخاص.');
    var inserted = await client.from('chat_messages').insert({
      conversation_id: state.conversationId, sender_id: state.user.id, body: '', kind: kind,
      media_path: path, media_mime: mime
    });
    if (inserted.error) {
      await client.storage.from('chat-private-media').remove([path]).catch(function () {});
      return reportError(inserted.error, 'تم رفع الملف لكن تعذر إرفاقه بالرسالة.');
    }
    toast('تم إرسال المرفق الخاص.');
    await loadMessages();
  }

  async function toggleVoiceRecording() {
    var button = document.getElementById('spcRecord');
    if (state.recorder && state.recorder.state === 'recording') {
      state.recorder.stop(); if (button) button.textContent = '🎙️'; return;
    }
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        throw new Error('التسجيل الصوتي غير مدعوم في هذا المتصفح أو إصدار APK.');
      }
      state.recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      var options = {};
      var supported = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'].filter(function (type) {
        return window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(type);
      })[0];
      if (supported) options.mimeType = supported;
      var parts = [];
      state.recorder = new MediaRecorder(state.recordingStream, options);
      state.recorder.ondataavailable = function (event) { if (event.data && event.data.size) parts.push(event.data); };
      state.recorder.onstop = function () {
        var blobType = normalizeMime(parts[0] || { type: state.recorder && state.recorder.mimeType }) || 'audio/webm';
        var blob = new Blob(parts, { type: blobType });
        if (state.recordingStream) state.recordingStream.getTracks().forEach(function (track) { track.stop(); });
        state.recordingStream = null;
        if (blob.size) uploadMedia(blob);
      };
      state.recorder.start(); if (button) button.textContent = '⏹️'; toast('جارٍ التسجيل؛ اضغط مرة أخرى للإرسال.');
    } catch (error) {
      if (state.recordingStream) state.recordingStream.getTracks().forEach(function (track) { track.stop(); });
      state.recordingStream = null; reportError(error, error.message || 'تعذر استخدام الميكروفون.');
    }
  }

  function peerConfig() {
    var rtc = window.CHAT_RTC_CONFIG || {};
    return Array.isArray(rtc.iceServers) && rtc.iceServers.length ? rtc : { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  }

  function showCallUi(type, profile) {
    var callProfile = profile && typeof profile === 'object' ? profile : { display_name: profile };
    var previous = document.getElementById('spcActiveCall'); if (previous) previous.remove();
    var call = document.createElement('div'); call.id = 'spcActiveCall'; call.className = 'spc-call';
    call.innerHTML = '<div style="text-align:center;padding:8px"><b></b><div data-call-status style="font-size:13px;opacity:.85;margin-top:6px">جارٍ الاتصال…</div></div><div class="spc-call-stage"><video class="spc-remote-video" data-remote-video autoplay playsinline></video><audio data-remote-audio autoplay></audio><video class="spc-local-video" data-local-video autoplay playsinline muted></video><div data-audio-avatar style="position:absolute;font-size:64px;display:none">📞</div></div><div class="spc-call-controls"><button data-mute style="background:#456;color:#fff">🎙️</button><button data-camera style="background:#456;color:#fff">📹</button><button data-end style="background:#C62828;color:#fff">📵</button></div>';
    call.querySelector('b').textContent = memberLabel(callProfile);
    document.body.appendChild(call);
    var camera = call.querySelector('[data-camera]'); camera.style.display = type === 'video' ? '' : 'none';
    if (type === 'audio') {
      call.querySelector('[data-remote-video]').style.display = 'none';
      call.querySelector('[data-local-video]').style.display = 'none';
      var audioAvatar = call.querySelector('[data-audio-avatar]'); audioAvatar.style.display = 'block';
      var photo = avatarSource(callProfile);
      if (photo) {
        audioAvatar.textContent = ''; audioAvatar.style.width = '112px'; audioAvatar.style.height = '112px';
        audioAvatar.style.borderRadius = '50%'; audioAvatar.style.overflow = 'hidden'; audioAvatar.style.border = '3px solid #fff';
        var image = document.createElement('img'); image.src = photo; image.alt = memberLabel(callProfile);
        image.style.width = '100%'; image.style.height = '100%'; image.style.objectFit = 'cover';
        image.referrerPolicy = 'no-referrer'; image.onerror = function () { image.remove(); audioAvatar.textContent = '📞'; };
        audioAvatar.appendChild(image);
      }
    }
    call.querySelector('[data-end]').onclick = function () { finishCall(true); };
    call.querySelector('[data-mute]').onclick = toggleMute;
    camera.onclick = toggleCamera;
  }

  function bindLocalStream(stream) {
    state.localStream = stream;
    var video = document.querySelector('#spcActiveCall [data-local-video]');
    if (video) { video.srcObject = stream; video.play().catch(function () {}); }
  }

  async function pushCandidate(candidate) {
    if (!state.call || !state.call.id || !state.user) { state.pendingCandidates.push(candidate); return; }
    var result = await client.from('chat_call_signals').insert({ call_id: state.call.id, sender_id: state.user.id, candidate: candidate });
    if (result.error) console.warn('[private-chat] ICE signal failed', result.error);
  }

  function createPeerConnection() {
    var peer = new RTCPeerConnection(peerConfig()); state.peer = peer;
    peer.onicecandidate = function (event) { if (event.candidate) pushCandidate(event.candidate.toJSON()); };
    peer.ontrack = function (event) {
      state.remoteStream = event.streams && event.streams[0] || new MediaStream([event.track]);
      var call = document.getElementById('spcActiveCall'); if (!call) return;
      var video = call.querySelector('[data-remote-video]'); var audio = call.querySelector('[data-remote-audio]');
      if (state.call && state.call.type === 'video') { if (video) { video.srcObject = state.remoteStream; video.play().catch(function () {}); } }
      else if (audio) { audio.srcObject = state.remoteStream; audio.play().catch(function () {}); }
    };
    peer.onconnectionstatechange = function () {
      var status = document.querySelector('#spcActiveCall [data-call-status]');
      if (peer.connectionState === 'connected' && status) status.textContent = 'متصل';
      if (peer.connectionState === 'failed') toast('تعذر الاتصال بهذه الشبكة؛ قد تحتاج المكالمة إلى خادم TURN.');
      if (peer.connectionState === 'disconnected') {
        clearTimeout(state.disconnectTimer);
        state.disconnectTimer = setTimeout(function () {
          if (state.peer === peer && peer.connectionState === 'disconnected') finishCall(true);
        }, 8000);
      }
    };
    return peer;
  }

  function flushCandidates() {
    if (!state.peer || !state.peer.remoteDescription || !state.candidateQueue.length) return;
    var queued = state.candidateQueue.splice(0);
    queued.forEach(function (candidate) { state.peer.addIceCandidate(new RTCIceCandidate(candidate)).catch(function (error) { console.warn(error); }); });
  }

  function subscribeCall(callId, role) {
    stopChannel(state.callRowChannel); stopChannel(state.candidateChannel);
    state.callRowChannel = client.channel('spc-call-row-' + callId)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_calls', filter: 'id=eq.' + callId }, async function (payload) {
        var row = payload && payload.new;
        if (!row || !state.call || state.call.id !== callId) return;
        var status = document.querySelector('#spcActiveCall [data-call-status]');
        if (status) status.textContent = row.status === 'active' ? 'متصل' : row.status === 'ringing' ? 'جارٍ الرنين…' : 'جارٍ إنهاء المكالمة…';
        if (role === 'caller' && row.answer && state.peer && !state.peer.remoteDescription) {
          try { await state.peer.setRemoteDescription(new RTCSessionDescription(row.answer)); flushCandidates(); }
          catch (error) { console.warn(error); }
        }
        if (['rejected','missed','busy','ended'].indexOf(row.status) >= 0 && state.call && !state.call.localEnding) {
          toast(row.status === 'rejected' ? 'تم رفض المكالمة.' : row.status === 'missed' ? 'لم يتم الرد.' : row.status === 'busy' ? 'الطرف الآخر مشغول.' : 'انتهت المكالمة.');
          finishCall(false);
        }
      }).subscribe();
    state.candidateQueue = [];
    state.seenCandidateIds = Object.create(null);
    function acceptRemoteCandidate(row) {
      if (!row || !state.user || row.sender_id === state.user.id || !row.candidate) return;
      var candidateId = row.id || JSON.stringify(row.candidate);
      if (state.seenCandidateIds[candidateId]) return;
      state.seenCandidateIds[candidateId] = true;
      if (state.peer && state.peer.remoteDescription) {
        state.peer.addIceCandidate(new RTCIceCandidate(row.candidate)).catch(function (error) { console.warn(error); });
      } else state.candidateQueue.push(row.candidate);
    }
    state.candidateChannel = client.channel('spc-call-ice-' + callId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_call_signals', filter: 'call_id=eq.' + callId }, function (payload) {
        acceptRemoteCandidate(payload && payload.new);
      }).subscribe(function (status) {
        if (status !== 'SUBSCRIBED') return;
        client.from('chat_call_signals').select('id,sender_id,candidate')
          .eq('call_id', callId).neq('sender_id', state.user.id)
          .order('created_at', { ascending: true }).limit(250)
          .then(function (result) {
            if (result.error) { console.warn('[private-chat] could not load earlier ICE rows', result.error); return; }
            (result.data || []).forEach(acceptRemoteCandidate);
          });
      });
  }

  window.startChatCall = async function (type) {
    if (state.mode !== 'private' || !state.friend || !state.conversationId) return toast('المكالمات متاحة داخل المحادثة الخاصة فقط.');
    if (state.call) return toast('لديك مكالمة نشطة بالفعل.');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) throw new Error('المتصفح أو APK لا يدعم الكاميرا والميكروفون.');
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' });
      var peer = createPeerConnection(); stream.getTracks().forEach(function (track) { peer.addTrack(track, stream); });
      bindLocalStream(stream); showCallUi(type, state.friend);
      var offer = await peer.createOffer(); await peer.setLocalDescription(offer);
      var inserted = await client.from('chat_calls').insert({
        conversation_id: state.conversationId, caller_id: state.user.id, callee_id: state.friend.id,
        call_type: type === 'video' ? 'video' : 'audio', status: 'ringing', offer: peer.localDescription.toJSON()
      }).select('id,created_at').single();
      if (inserted.error) throw inserted.error;
      state.call = { id: inserted.data.id, role: 'caller', type: type, localEnding: false };
      subscribeCall(state.call.id, 'caller');
      var queued = state.pendingCandidates.splice(0); for (var i = 0; i < queued.length; i++) await pushCandidate(queued[i]);
      state.missedTimer = setTimeout(async function () {
        if (!state.call || state.call.id !== inserted.data.id) return;
        var current = await client.from('chat_calls').select('status').eq('id', inserted.data.id).maybeSingle();
        if (!current.error && current.data && current.data.status === 'ringing') {
          await client.from('chat_calls').update({ status: 'missed' }).eq('id', inserted.data.id);
        }
      }, 45000);
      toast('جارٍ الاتصال…');
    } catch (error) {
      reportError(error, error.message || 'تعذر بدء المكالمة.');
      if (state.localStream || state.peer) {
        if (!state.call) state.call = { id: null, localEnding: false };
        await finishCall(false);
      }
    }
  };

  async function showIncomingCall(row) {
    if (!row || row.status !== 'ringing' || !state.user || row.callee_id !== state.user.id) return;
    if (Date.now() - Date.parse(row.created_at || Date.now()) > 60000) return;
    if (state.call) {
      await client.from('chat_calls').update({ status: 'busy' }).eq('id', row.id).eq('callee_id', state.user.id);
      return;
    }
    var activeIncoming = document.getElementById('spcIncomingCall');
    if (activeIncoming) {
      if (activeIncoming.dataset.callId !== row.id) {
        await client.from('chat_calls').update({ status: 'busy' }).eq('id', row.id).eq('callee_id', state.user.id);
      }
      return;
    }
    var profile = await client.from('chat_profiles').select('id,display_name,avatar_url').eq('id', row.caller_id).maybeSingle();
    var callerProfile = profile.data || { display_name: 'مستخدم' };
    var callerName = memberLabel(callerProfile);
    var modal = document.createElement('div'); modal.id = 'spcIncomingCall'; modal.className = 'spc-incoming';
    modal.dataset.callId = row.id;
    modal.innerHTML = '<div class="spc-incoming-card"><div class="spc-avatar">📞</div><h2></h2><p></p><div class="spc-actions" style="justify-content:center"><button class="spc-btn spc-green" data-accept>✅ قبول</button><button class="spc-btn spc-red" data-reject>❌ رفض</button></div></div>';
    modal.querySelector('h2').textContent = callerName;
    modal.querySelector('p').textContent = row.call_type === 'video' ? 'مكالمة فيديو واردة' : 'مكالمة صوتية واردة';
    var callerAvatar = modal.querySelector('.spc-avatar');
    var callerPhoto = avatarSource(callerProfile);
    if (callerPhoto) {
      callerAvatar.textContent = '';
      var callerImage = document.createElement('img'); callerImage.src = callerPhoto; callerImage.alt = callerName;
      callerImage.referrerPolicy = 'no-referrer'; callerImage.onerror = function () { callerImage.remove(); callerAvatar.textContent = '📞'; };
      callerAvatar.appendChild(callerImage);
    }
    document.body.appendChild(modal);
    state.incomingCallId = String(row.id);
    if (window.HafezCallAlerts) window.HafezCallAlerts.start(row.id, callerName, currentAccountKey());
    if (state.incomingCallTimer) window.clearTimeout(state.incomingCallTimer);
    state.incomingCallTimer = window.setTimeout(function () {
      stopIncomingCallAlert(row.id);
      var expiredModal = document.getElementById('spcIncomingCall');
      if (expiredModal && expiredModal.dataset.callId === row.id) expiredModal.remove();
    }, 45000);
    modal.querySelector('[data-accept]').onclick = function () { stopIncomingCallAlert(row.id); modal.remove(); acceptIncomingCall(row.id); };
    modal.querySelector('[data-reject]').onclick = async function () {
      stopIncomingCallAlert(row.id);
      modal.remove();
      var update = await client.from('chat_calls').update({ status: 'rejected' }).eq('id', row.id).eq('callee_id', state.user.id);
      if (update.error) console.warn(update.error);
    };
  }

  function stopIncomingCallAlert(callId) {
    if (callId && state.incomingCallId && String(callId) !== state.incomingCallId) return;
    if (state.incomingCallTimer) window.clearTimeout(state.incomingCallTimer);
    state.incomingCallTimer = null;
    state.incomingCallId = '';
    if (window.HafezCallAlerts) window.HafezCallAlerts.stop(callId);
  }

  async function acceptIncomingCall(callId) {
    try {
      if (state.call) throw new Error('لديك مكالمة أخرى نشطة.');
      var result = await client.from('chat_calls').select('id,conversation_id,caller_id,callee_id,call_type,status,offer')
        .eq('id', callId).eq('callee_id', state.user.id).single();
      if (result.error) throw result.error;
      var row = result.data;
      if (row.status !== 'ringing') throw new Error('انتهت المكالمة أو لم تعد متاحة.');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) throw new Error('المتصفح لا يدعم الكاميرا والميكروفون.');
      var profile = await client.from('chat_profiles').select('id,display_name,avatar_url').eq('id', row.caller_id).maybeSingle();
      state.call = { id: row.id, role: 'callee', type: row.call_type, localEnding: false };
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: row.call_type === 'video' });
      showCallUi(row.call_type, profile.data || { display_name: 'مستخدم' }); bindLocalStream(stream);
      var peer = createPeerConnection(); stream.getTracks().forEach(function (track) { peer.addTrack(track, stream); });
      subscribeCall(row.id, 'callee');
      await peer.setRemoteDescription(new RTCSessionDescription(row.offer));
      var answer = await peer.createAnswer(); await peer.setLocalDescription(answer);
      var update = await client.from('chat_calls').update({ answer: peer.localDescription.toJSON(), status: 'active' })
        .eq('id', row.id).eq('callee_id', state.user.id);
      if (update.error) throw update.error;
      flushCandidates();
    } catch (error) { reportError(error, error.message || 'تعذر قبول المكالمة.'); await finishCall(false); }
  }

  async function finishCall(updateServer) {
    stopIncomingCallAlert();
    var active = state.call;
    if (!active) { var unused = document.getElementById('spcActiveCall'); if (unused) unused.remove(); return; }
    active.localEnding = true;
    if (updateServer && active.id) {
      var update = await client.from('chat_calls').update({ status: 'ended' }).eq('id', active.id);
      if (update.error) console.warn('[private-chat] could not mark call ended', update.error);
    }
    clearTimeout(state.missedTimer); clearTimeout(state.disconnectTimer);
    state.missedTimer = null; state.disconnectTimer = null;
    stopChannel(state.callRowChannel); stopChannel(state.candidateChannel);
    state.callRowChannel = null; state.candidateChannel = null;
    if (state.peer) { try { state.peer.close(); } catch (_) {} }
    if (state.localStream) state.localStream.getTracks().forEach(function (track) { track.stop(); });
    if (state.remoteStream) state.remoteStream.getTracks().forEach(function (track) { track.stop(); });
    state.peer = null; state.localStream = null; state.remoteStream = null; state.call = null;
    var modal = document.getElementById('spcIncomingCall'); if (modal) modal.remove();
    var screen = document.getElementById('spcActiveCall'); if (screen) screen.remove();
  }

  function toggleMute() {
    if (!state.localStream) return;
    var tracks = state.localStream.getAudioTracks(); tracks.forEach(function (track) { track.enabled = !track.enabled; });
    var button = document.querySelector('#spcActiveCall [data-mute]');
    if (button) button.textContent = tracks.some(function (track) { return track.enabled; }) ? '🎙️' : '🔇';
  }

  function toggleCamera() {
    if (!state.localStream) return;
    var tracks = state.localStream.getVideoTracks(); tracks.forEach(function (track) { track.enabled = !track.enabled; });
    var button = document.querySelector('#spcActiveCall [data-camera]');
    if (button) button.textContent = tracks.some(function (track) { return track.enabled; }) ? '📹' : '🚫';
  }

  window.endChatCall = finishCall;
  window.sendMessage = function () {
    if (state.mode === 'private') return sendPrivateMessage();
    if (typeof legacySendMessage === 'function') return legacySendMessage.apply(this, arguments);
  };

  window.syncPrivateChatProfile = async function () {
    var account = appUser();
    if (!account || !account.uid) return null;
    var profile = await ensureIdentity();
    listenForInbox();
    refreshTabCounts();
    return profile;
  };

  function syncCurrentAccountProfile() {
    var account = appUser();
    if (!account || !account.uid || typeof window.syncPrivateChatProfile !== 'function') return;
    window.syncPrivateChatProfile().catch(function (error) {
      console.warn('[private-chat] account profile sync deferred', error);
    });
  }

  var originalPlatformLogin = window.login;
  if (typeof originalPlatformLogin === 'function') {
    window.login = function () {
      var result = originalPlatformLogin.apply(this, arguments);
      Promise.resolve(result).then(syncCurrentAccountProfile).catch(function () {});
      return result;
    };
  }
  if (appUser()) window.setTimeout(syncCurrentAccountProfile, 0);
  window.addEventListener('load', syncCurrentAccountProfile);

  var originalLogout = window.logout;
  window.logout = async function () {
    stopPresence();
    await finishCall(true);
    resetClientChannelsAndCall();
    client = null;
    clientScope = '';
    state.mode = 'home';
    state.counts = { chats: 0, friends: 0, requests: 0 };
    updateTabLabels();
    if (typeof originalLogout === 'function') return originalLogout.apply(this, arguments);
    if (typeof legacyLogout === 'function') return legacyLogout.apply(this, arguments);
  };
})();
