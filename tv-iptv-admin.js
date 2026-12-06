/* Owner-only Xtream importer. Credentials stay in memory and are sent only to the verified Supabase Edge Function. */
(function () {
  'use strict';

  var state = { channels: [], credentials: null, isBusy: false, observer: null };
  var config = window.SUPABASE_CHAT_CONFIG || {};
  var MAX_SELECTED = 500;

  function ownerRole() {
    var role = '';
    try { role = typeof currentRole !== 'undefined' ? currentRole : ''; } catch (_) {}
    var value = String(role || window.currentRole || (window.currentUser && window.currentUser.role) || '').toLowerCase();
    return value === 'owner';
  }

  function clearScanState() {
    state.channels = [];
    state.credentials = null;
  }

  function setStatus(message, bad) {
    var node = document.getElementById('tvXtreamStatus');
    if (!node) return;
    node.textContent = message || '';
    node.style.color = bad ? '#B71C1C' : '#1B5E20';
  }

  function buttonStyle(background, color) {
    return 'border:0;border-radius:10px;padding:10px 12px;background:' + background + ';color:' + color + ';font:inherit;font-weight:800;cursor:pointer;';
  }

  function createManager() {
    var card = document.createElement('section');
    card.id = 'tvXtreamManager';
    card.style.cssText = 'background:#F3F8FF;border:1px solid #BBDEFB;border-radius:15px;padding:14px;margin:12px 0;color:#263238;';
    card.innerHTML = '<div style="font-weight:800;color:#0D47A1;font-size:16px;">📡 استيراد قنوات IPTV / Xtream</div>' +
      '<p style="font-size:12px;line-height:1.8;margin:6px 0 12px;color:#455A64;">املأ أربع خانات فقط: اسم الاشتراك، رابط الخادم، اسم المستخدم، وكلمة المرور. بعد ذلك اضغط «فحص الاشتراك» واختر القنوات. بيانات الدخول لا تظهر للمستخدمين ولا تُحفظ في الهاتف.</p>' +
      '<div style="display:grid;gap:9px;">' +
        '<label style="font-size:12px;font-weight:700;">اسم الاشتراك<input id="tvXtreamLabel" maxlength="80" autocomplete="off" placeholder="مثال: اشتراكي الرياضي" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"></label>' +
        '<div style="display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:end;"><label style="font-size:12px;font-weight:700;">الصيغة<select id="tvXtreamScheme" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;"><option value="https">HTTPS</option><option value="http">HTTP</option></select></label><label style="font-size:12px;font-weight:700;">رابط خادم المزود<input id="tvXtreamServer" type="text" maxlength="512" inputmode="url" autocomplete="url" placeholder="0106262.xyz:80 أو https://0106262.xyz:80" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;direction:ltr;text-align:left;"></label></div><small style="display:block;margin-top:-3px;color:#607D8B;line-height:1.7;">جرّب HTTPS أولًا. إذا لم يستجب المزود، اختر HTTP وفعّل الموافقة أسفل الحقول. يمكنك كتابة الرابط كاملًا أو كتابة <bdi dir="ltr">0106262.xyz:80</bdi> فقط.</small>' +
        '<label style="font-size:12px;font-weight:700;">اسم المستخدم<input id="tvXtreamUsername" maxlength="120" autocomplete="username" autocapitalize="none" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;direction:ltr;text-align:left;"></label>' +
        '<label style="font-size:12px;font-weight:700;">كلمة المرور<input id="tvXtreamPassword" type="password" maxlength="300" autocomplete="current-password" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;direction:ltr;text-align:left;"></label>' +
        '<label style="display:flex;align-items:flex-start;gap:8px;padding:10px;border:1px solid #FFCC80;border-radius:9px;background:#FFF8E1;color:#6D4C41;font-size:12px;line-height:1.8;"><input id="tvXtreamHttpAck" type="checkbox" style="width:18px;height:18px;flex:0 0 auto;margin-top:2px;"><span>أوافق على تجربة HTTP غير المشفّر. أفهم أن بيانات الدخول والبث بين خادم المنصة ومزوّد القنوات قد يطّلع عليها من يعترض هذا الاتصال.</span></label>' +
        '<button id="tvXtreamScanBtn" type="button" style="' + buttonStyle('#1976D2', '#fff') + '">🔎 فحص الاشتراك وجلب القنوات</button>' +
      '</div>' +
      '<div id="tvXtreamResults" style="display:none;margin-top:12px;padding-top:12px;border-top:1px solid #D6E4F0;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<strong id="tvXtreamCount" style="font-size:13px;"></strong>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button id="tvXtreamSelectAll" type="button" style="' + buttonStyle('#E3F2FD', '#0D47A1') + '">تحديد الكل</button>' +
            '<button id="tvXtreamClear" type="button" style="' + buttonStyle('#ECEFF1', '#455A64') + '">إلغاء التحديد</button>' +
          '</div>' +
        '</div>' +
        '<input id="tvXtreamSearch" type="search" placeholder="ابحثي عن قناة…" aria-label="بحث في القنوات" style="width:100%;box-sizing:border-box;margin:10px 0;padding:10px;border:1px solid #CFD8DC;border-radius:9px;font:inherit;">' +
        '<div id="tvXtreamChannelList" style="max-height:300px;overflow:auto;display:grid;gap:6px;padding:2px;"></div>' +
        '<button id="tvXtreamSaveBtn" type="button" disabled style="' + buttonStyle('#2E7D32', '#fff') + 'width:100%;margin-top:10px;opacity:.55;">＋ إضافة القنوات المحددة إلى قنواتي</button>' +
      '</div>' +
      '<div id="tvXtreamStatus" role="status" aria-live="polite" style="font-size:12px;line-height:1.8;margin-top:9px;"></div>' +
      '<div style="margin-top:14px;padding-top:10px;border-top:1px solid #D6E4F0;"><strong style="font-size:13px;">اشتراكات Xtream المضافة</strong><div id="tvXtreamSources" style="display:grid;gap:7px;margin-top:8px;"></div></div>' +
      '<div style="font-size:11px;color:#6D4C41;line-height:1.8;margin-top:10px;">يُسمح بعنوان HTTP بعد تحديد الموافقة أعلاه فقط، ويُقصر اتصال HTTP على خادم المزود نفسه. قد لا يعمل البث إذا لم يدعم المزود HLS بصيغة m3u8 أو كان اسم الخادم غير متاح.</div>';
    return card;
  }

  function makeAuthorizedSession() {
    if (!window.HafezOwnerAuth || typeof window.HafezOwnerAuth.getVerifiedSession !== 'function') {
      throw new Error('خدمة تحقق المالك غير جاهزة. حدّثي الصفحة ثم سجّلي دخول الإدارة.');
    }
    return window.HafezOwnerAuth.getVerifiedSession().then(function (session) {
      if (!session || !session.access_token) throw new Error('سجّلي دخول الإدارة بكلمة المرور أولًا.');
      return session;
    });
  }

  async function adminRequest(payload) {
    if (!config.url || !config.publishableKey) throw new Error('إعداد خدمة القنوات غير مكتمل.');
    var session = await makeAuthorizedSession();
    var response = await fetch(String(config.url).replace(/\/$/, '') + '/functions/v1/tv-iptv-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.publishableKey,
        'Authorization': 'Bearer ' + session.access_token
      },
      cache: 'no-store',
      body: JSON.stringify(payload)
    });
    var body;
    try { body = await response.json(); } catch (_) { body = {}; }
    if (!response.ok || !body.ok) throw new Error(body.error || 'تعذر تنفيذ العملية.');
    return body.data;
  }

  function renderChannelList(query) {
    var host = document.getElementById('tvXtreamChannelList');
    var saveButton = document.getElementById('tvXtreamSaveBtn');
    if (!host) return;
    var filter = String(query || '').trim().toLowerCase();
    host.textContent = '';
    var visible = state.channels.filter(function (channel) {
      return !filter || (channel.name + ' ' + (channel.category_name || '')).toLowerCase().indexOf(filter) !== -1;
    });
    if (!visible.length) {
      var empty = document.createElement('div');
      empty.textContent = 'لا توجد قنوات مطابقة للبحث.';
      empty.style.cssText = 'padding:12px;color:#607D8B;font-size:12px;text-align:center;';
      host.appendChild(empty);
    }
    visible.forEach(function (channel) {
      var label = document.createElement('label');
      label.style.cssText = 'display:flex;align-items:center;gap:9px;padding:9px;border:1px solid #E0E7EE;border-radius:9px;background:#fff;font-size:12px;cursor:pointer;';
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.value = channel.stream_id;
      input.checked = !!channel.selected;
      input.style.cssText = 'width:18px;height:18px;flex:0 0 auto;';
      input.addEventListener('change', function () {
        channel.selected = input.checked;
        updateSaveButton();
      });
      var name = document.createElement('span');
      name.textContent = channel.name;
      name.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere;font-weight:700;';
      label.appendChild(input);
      label.appendChild(name);
      if (channel.category_name) {
        var category = document.createElement('small');
        category.textContent = channel.category_name;
        category.style.cssText = 'color:#607D8B;max-width:35%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        label.appendChild(category);
      }
      host.appendChild(label);
    });
    updateSaveButton();
  }

  function updateSaveButton() {
    var button = document.getElementById('tvXtreamSaveBtn');
    if (!button) return;
    var selected = state.channels.filter(function (channel) { return channel.selected; }).length;
    button.disabled = !selected || state.isBusy;
    button.style.opacity = button.disabled ? '.55' : '1';
    button.textContent = selected ? '＋ إضافة ' + selected + ' قناة محددة إلى قنواتي' : '＋ اختاري قناة واحدة على الأقل';
  }

  function selectChannels(selected) {
    state.channels.forEach(function (channel) { channel.selected = selected; });
    renderChannelList(document.getElementById('tvXtreamSearch') && document.getElementById('tvXtreamSearch').value);
  }

  async function scanXtream() {
    if (state.isBusy) return;
    var server = document.getElementById('tvXtreamServer');
    var username = document.getElementById('tvXtreamUsername');
    var password = document.getElementById('tvXtreamPassword');
    var label = document.getElementById('tvXtreamLabel');
    var httpAck = document.getElementById('tvXtreamHttpAck');
    var scheme = document.getElementById('tvXtreamScheme');
    if (!label || !label.value.trim() || !server || !username || !username.value.trim() || !password || !password.value) {
      setStatus('أدخل اسم الاشتراك ورابط الخادم واسم المستخدم وكلمة المرور.', true);
      return;
    }
    var serverValue = server.value.trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(serverValue)) serverValue = (scheme && scheme.value === 'http' ? 'http://' : 'https://') + serverValue;
    if (scheme && /^https?:/i.test(serverValue)) scheme.value = serverValue.slice(0, serverValue.indexOf(':')).toLowerCase();
    var allowInsecureHttp = !!(httpAck && httpAck.checked);
    if (/^http:\/\//i.test(serverValue) && !allowInsecureHttp) {
      setStatus('فعّل مربع الموافقة على HTTP بعد قراءة التحذير، ثم اضغط الفحص مرة أخرى.', true);
      return;
    }
    state.isBusy = true;
    updateSaveButton();
    var scanButton = document.getElementById('tvXtreamScanBtn');
    if (scanButton) scanButton.disabled = true;
    setStatus('جارٍ الاتصال بالمزود وجلب قائمة القنوات…');
    try {
      var candidates = [{ server_url: serverValue, allow_insecure_http: allowInsecureHttp }];
      if (/^https:\/\//i.test(serverValue) && allowInsecureHttp) {
        candidates.push({ server_url: serverValue.replace(/^https:\/\//i, 'http://'), allow_insecure_http: true });
      }
      var data;
      var usedCandidate = candidates[0];
      var lastError;
      for (var attempt = 0; attempt < candidates.length; attempt += 1) {
        try {
          usedCandidate = candidates[attempt];
          if (attempt > 0) setStatus('لم يستجب HTTPS؛ نجرب HTTP تلقائيًا…');
          data = await adminRequest({
            action: 'xtream_scan',
            server_url: usedCandidate.server_url,
            username: username.value.trim(),
            password: password.value,
            allow_insecure_http: usedCandidate.allow_insecure_http
          });
          break;
        } catch (error) {
          lastError = error;
          if (attempt === candidates.length - 1) throw lastError;
        }
      }
      server.value = usedCandidate.server_url;
      if (scheme) scheme.value = /^http:/i.test(usedCandidate.server_url) ? 'http' : 'https';
      if (!document.getElementById('tvXtreamManager')) {
        clearScanState();
        return;
      }
      state.credentials = { server_url: usedCandidate.server_url, username: username.value.trim(), password: password.value, allow_insecure_http: usedCandidate.allow_insecure_http };
      state.channels = (Array.isArray(data.channels) ? data.channels : []).map(function (channel) {
        return {
          stream_id: String(channel.stream_id || ''),
          name: String(channel.name || ''),
          category_name: String(channel.category_name || ''),
          category: String(channel.category || 'custom'),
          logo_url: channel.logo_url || null,
          selected: false
        };
      }).filter(function (channel) { return channel.stream_id && channel.name; });
      password.value = '';
      var results = document.getElementById('tvXtreamResults');
      var count = document.getElementById('tvXtreamCount');
      if (results) results.style.display = 'block';
      if (count) count.textContent = 'اختاري القنوات التي ستظهر (' + state.channels.length + ' قناة)';
      renderChannelList('');
      if (data.truncated) setStatus('تم جلب أول ' + state.channels.length + ' قناة من ' + data.total_available + '. يمكنك اختيار بعضها أو تحديد المعروض كله.', false);
      else setStatus('تم جلب ' + state.channels.length + ' قناة. اختاري بعضها أو اضغطي «تحديد الكل».', false);
    } catch (error) {
      clearScanState();
      if (password) password.value = '';
      var resultsBox = document.getElementById('tvXtreamResults');
      if (resultsBox) resultsBox.style.display = 'none';
      setStatus(error.message || 'تعذر الاتصال بالمزود.', true);
    } finally {
      state.isBusy = false;
      if (scanButton) scanButton.disabled = false;
      updateSaveButton();
    }
  }

  async function saveSelected() {
    if (state.isBusy || !state.credentials) return;
    var selected = state.channels.filter(function (channel) { return channel.selected; });
    if (!selected.length) { setStatus('حددي قناة واحدة على الأقل.', true); return; }
    if (selected.length > MAX_SELECTED) { setStatus('اختاري حتى ' + MAX_SELECTED + ' قناة في كل مرة.', true); return; }
    var labelInput = document.getElementById('tvXtreamLabel');
    var saveButton = document.getElementById('tvXtreamSaveBtn');
    state.isBusy = true;
    updateSaveButton();
    setStatus('جارٍ حفظ بيانات الاشتراك المشفّرة وإضافة القنوات المحددة…');
    try {
      var result = await adminRequest({
        action: 'xtream_import',
        label: labelInput ? labelInput.value.trim() : 'اشتراك Xtream',
        server_url: state.credentials.server_url,
        username: state.credentials.username,
        password: state.credentials.password,
        allow_insecure_http: state.credentials.allow_insecure_http === true,
        selected: selected.map(function (channel) { return channel.stream_id; })
      });
      setStatus('تمت إضافة ' + result.imported + ' قناة. ستظهر في «قنواتي»، ويمكن حذف كل قناة من بطاقتها أو حذف الاشتراك مع قنواته من قائمة الاشتراكات.');
      state.channels = [];
      state.credentials = null;
      var results = document.getElementById('tvXtreamResults');
      if (results) results.style.display = 'none';
      var passwordInput = document.getElementById('tvXtreamPassword');
      if (passwordInput) passwordInput.value = '';
      if (saveButton) saveButton.disabled = true;
      await loadSources();
      window.dispatchEvent(new CustomEvent('ta3lemy-tv-channels-refresh'));
    } catch (error) {
      setStatus(error.message || 'تعذر حفظ القنوات المحددة.', true);
    } finally {
      state.isBusy = false;
      updateSaveButton();
    }
  }

  async function loadSources() {
    var host = document.getElementById('tvXtreamSources');
    if (!host) return;
    host.textContent = 'جارٍ تحميل الاشتراكات…';
    try {
      var data = await adminRequest({ action: 'xtream_list_sources' });
      var sources = Array.isArray(data.sources) ? data.sources : [];
      host.textContent = '';
      if (!sources.length) {
        host.textContent = 'لم تتم إضافة اشتراكات بعد.';
        host.style.cssText = 'font-size:12px;color:#607D8B;margin-top:7px;';
        return;
      }
      host.style.cssText = 'display:grid;gap:7px;margin-top:8px;';
      sources.forEach(function (source) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px;background:#fff;border:1px solid #E0E7EE;border-radius:9px;';
        var text = document.createElement('span');
        text.textContent = source.label + ' — ' + source.channel_count + ' قناة';
        text.style.cssText = 'font-size:12px;font-weight:700;flex:1 1 140px;min-width:0;overflow-wrap:anywhere;';
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'حذف الاشتراك وقنواته';
        remove.style.cssText = buttonStyle('#FFEBEE', '#B71C1C') + 'font-size:11px;min-height:44px;white-space:normal;';
        remove.addEventListener('click', function () { deleteSource(String(source.id), String(source.label)); });
        row.appendChild(text);
        row.appendChild(remove);
        host.appendChild(row);
      });
    } catch (error) {
      host.textContent = error.message || 'تعذر تحميل قائمة الاشتراكات.';
      host.style.cssText = 'font-size:12px;color:#B71C1C;margin-top:7px;';
    }
  }

  async function deleteSource(id, label) {
    if (!window.confirm('هل تريدين حذف اشتراك «' + label + '» وجميع قنواته من المنصة؟')) return;
    try {
      var result = await adminRequest({ action: 'xtream_delete_source', source_id: id });
      setStatus('تم حذف الاشتراك وإزالة ' + result.channels_removed + ' قناة.');
      await loadSources();
      window.dispatchEvent(new CustomEvent('ta3lemy-tv-channels-refresh'));
    } catch (error) {
      setStatus(error.message || 'تعذر حذف الاشتراك.', true);
    }
  }

  function wireManager(card) {
    var scan = card.querySelector('#tvXtreamScanBtn');
    var save = card.querySelector('#tvXtreamSaveBtn');
    var all = card.querySelector('#tvXtreamSelectAll');
    var clear = card.querySelector('#tvXtreamClear');
    var search = card.querySelector('#tvXtreamSearch');
    var scheme = card.querySelector('#tvXtreamScheme');
    var server = card.querySelector('#tvXtreamServer');
    if (scan) scan.addEventListener('click', scanXtream);
    if (save) save.addEventListener('click', saveSelected);
    if (all) all.addEventListener('click', function () { selectChannels(true); });
    if (clear) clear.addEventListener('click', function () { selectChannels(false); });
    if (search) search.addEventListener('input', function () { renderChannelList(search.value); });
    if (scheme && server) scheme.addEventListener('change', function () {
      if (/^https?:\/\//i.test(server.value.trim())) server.value = server.value.trim().replace(/^https?:\/\//i, scheme.value + '://');
    });
    loadSources();
  }

  function mount() {
    var panel = document.getElementById('tvOwnerPanel');
    var existingForm = document.getElementById('tvChannelForm');
    var manager = document.getElementById('tvXtreamManager');
    if (!ownerRole() || !panel || !existingForm) {
      if (manager) manager.remove();
      clearScanState();
      return;
    }
    if (manager) return;
    var card = createManager();
    panel.appendChild(card);
    wireManager(card);
  }

  function start() {
    if (state.observer || !document.documentElement) return;
    state.observer = new MutationObserver(mount);
    state.observer.observe(document.documentElement, { childList: true, subtree: true });
    mount();
    window.addEventListener('ta3lemy-owner-auth-changed', mount);
    window.addEventListener('ta3lemy-owner-auth-signed-out', function () {
      clearScanState();
      var password = document.getElementById('tvXtreamPassword');
      var results = document.getElementById('tvXtreamResults');
      if (password) password.value = '';
      if (results) results.style.display = 'none';
      updateSaveButton();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
