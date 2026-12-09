/* TASTIFY – Kalıcı Kayıt Yaması v2
   Ana <script> bloğundan SONRA, </body> öncesinde yüklenir.
   Eski kayıt fonksiyonlarını değiştirir; verileri her kapat-aç sonrası geri yükler. */
(function () {
  'use strict';
  var SC = window.TASTIFY_SCOPE || '';   // hesaba özel alan (@spidey = eski anahtarlar)
  var K_STATE = 'tastify_v2_state' + SC, K_PROF = 'tastify_v2_profile' + SC, DB2 = 'TastifyPersistentAppDB_v2', ST2 = 'kv';

  /* ---------- depolama yardımcıları ---------- */
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }
  function idbOpen() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('yok'));
      var r = indexedDB.open(DB2, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST2); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  async function idbGet(k) {
    try { var db = await idbOpen(); return await new Promise(function (res) { var q = db.transaction(ST2).objectStore(ST2).get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }); } catch (e) { return null; }
  }
  async function idbSet(k, v) {
    try { var db = await idbOpen(); return await new Promise(function (res) { var t = db.transaction(ST2, 'readwrite'); t.objectStore(ST2).put(v, k); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); } catch (e) { return false; }
  }

  /* ---------- uyarı şeridi ---------- */
  function banner(msg) {
    var el = document.getElementById('tastify-storage-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tastify-storage-banner';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:70;padding:10px 16px;background:#d6283a;color:#fff;font:600 13px/1.4 "DM Sans",sans-serif;text-align:center';
      document.body.appendChild(el);
    }
    el.textContent = msg;
  }

  /* ---------- KAYDET ---------- */
  window.savePersistentState = async function (state, silent) {
    if (typeof stateLoaded !== 'undefined' && !stateLoaded) return;   // kayıtlı veri henüz okunmadı
    var now = Date.now();
    state._savedAt = now;
    var json = JSON.stringify(state);
    var okLS = lsSet(K_STATE, json);                       // eşzamanlı: sekme kapanırken bile yazılır
    lsSet(K_PROF, { profile: state.profile, _savedAt: now });
    if (!silent) updateStorageBadge('saving', 'Kaydediliyor...');
    var r = await Promise.all([idbSet(K_STATE, state), idbSet(K_PROF, { profile: state.profile, _savedAt: now }), writeOPFS(JSON.stringify(state, null, 2))]);
    var ok = okLS || r[0] || r[2];
    var t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    updateStorageBadge(ok ? 'saved' : 'error', ok ? 'Kayıtlı (' + t + ')' : 'Kayıt BAŞARISIZ');
    if (!ok) banner('Bu tarayıcıda kalıcı kayıt çalışmıyor. Verilerin sekme kapanınca silinir. Siteyi https:// adresinden aç veya "Yedek İndir" ile dosyaya kaydet.');
  };

  /* ---------- YÜKLE: en yeni kopya kazanır ---------- */
  window.loadPersistentState = async function () {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // beklemeden iste (açılışı geciktirmesin)
    updateStorageBadge('saving', 'Okunuyor...');
    var c = await Promise.all([
      idbGet(K_STATE), Promise.resolve(lsGet(K_STATE)), readOPFS(),
      readIDB(DB_NAME, DB_VERSION, STORE_NAME, STATE_KEY), Promise.resolve(readLS())
    ]);
    var best = null;
    c.forEach(function (x) { if (x && typeof x === 'object' && (!best || (x._savedAt || 0) > (best._savedAt || 0))) best = x; });
    var prof = (await idbGet(K_PROF)) || lsGet(K_PROF);
    var s = normalizeAppState(best);
    if (best && prof && prof.profile && (prof._savedAt || 0) >= (best._savedAt || 0)) s.profile = normalizeAppState({ profile: prof.profile }).profile;
    if (SC && !best && window.TASTIFY_SESSION) {   // yeni hesap: kendi profiliyle boş kütüphane
      var acc = ((window.TastifyBackend || {}).DEMO || []).find(function (x) { return x.handle === window.TASTIFY_SESSION.handle; });
      s.profile.name = acc ? acc.name : (window.TASTIFY_SESSION.name || window.TASTIFY_SESSION.handle);
      s.profile.username = '@' + window.TASTIFY_SESSION.handle;
      s.profile.bio = acc ? acc.bio : '';
    }
    s._savedAt = best ? best._savedAt || 0 : 0;
    stateLoaded = true;
    // sağlık testi ve ilk kayıt arka planda (ekranı bekletmez)
    (async function () {
      var test = lsSet('tastify_test', '1') && (await idbSet('test', 1));
      if (!test) banner('Bu tarayıcı oturumunda kalıcı kayıt kapalı (gizli sekme veya engellenmiş depolama). Verilerin kapanınca silinir.');
      else if (location.protocol === 'file:') banner('Dosya olarak açılmış (file://). Kayıt tarayıcıya göre güvenilmez olabilir; siteyi yayına alıp https:// ile aç.');
      await window.savePersistentState(s, true);
    })();
    return s;
  };

  /* ---------- görselleri küçült (kota taşmasını önler) ---------- */
  window.readImageFileAsDataUrl = function (file, cb) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); cb(c.toDataURL('image/jpeg', 0.86));
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  };


  /* ---------- profil fotoğrafı GIF'leri kaldırıldı: eski GIF fotoğraflar tek kare JPEG'e çevrilir (site hızlansın) ---------- */
  (function () {
    function still(u) {
      return new Promise(function (res) {
        var im = new Image();
        im.onload = function () { try { var m = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * m)); c.height = Math.max(1, Math.round(im.naturalHeight * m)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.86)); } catch (e) { res(''); } };
        im.onerror = function () { res(''); }; im.src = u;
      });
    }
    var iv = setInterval(async function () {
      if (typeof stateLoaded === 'undefined' || !stateLoaded || typeof appState === 'undefined' || !appState.profile) return;
      clearInterval(iv); var ch = false;
      try {
        if (/^data:image\/gif/.test(appState.profile.avatar || '')) { var a = await still(appState.profile.avatar); if (a) { appState.profile.avatar = a; ch = true; } }
        for (var k = 0; k < (appState.collections || []).length; k++) { var c = appState.collections[k]; if (/^data:image\/gif/.test(c.avatar || '')) { var b = await still(c.avatar); c.avatar = b || ''; ch = true; } }
        if (ch) { await savePersistentState(appState, true); if (typeof renderProfileSection === 'function') renderProfileSection(); }
      } catch (e) {}
    }, 500);
  })();

  /* ---------- GIF profil fotoğrafları: listelerde durağan (ilk kare), yalnızca profil sayfalarında hareketli ---------- */
  (function () {
    var cache = {};
    function freeze(im) {
      var src = im.getAttribute('src') || '';
      if (src.indexOf('data:image/gif') !== 0 || im.dataset.still === '1') return;
      if (im.closest('#profile-avatar-box, [data-keep-anim]')) return;
      if (cache[src]) { im.dataset.still = '1'; im.src = cache[src]; return; }
      var t = new Image();
      t.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = t.naturalWidth || 1; c.height = t.naturalHeight || 1;
          c.getContext('2d').drawImage(t, 0, 0); cache[src] = c.toDataURL('image/png');
          im.dataset.still = '1'; im.src = cache[src];
        } catch (e) {}
      };
      t.src = src;
    }
    function scan(root) { if (root.nodeType !== 1) return; if (root.tagName === 'IMG') freeze(root); else if (root.querySelectorAll) root.querySelectorAll('img[src^="data:image/gif"]').forEach(freeze); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'attributes') scan(m.target); else m.addedNodes.forEach(scan); }); })
      .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  })();

  /* kapanırken son bir kez yaz */
  window.addEventListener('beforeunload', function () { try { if (!stateLoaded) return; appState._savedAt = Date.now(); lsSet(K_STATE, JSON.stringify(appState)); lsSet(K_PROF, { profile: appState.profile, _savedAt: appState._savedAt }); } catch (e) {} });
  
})();
