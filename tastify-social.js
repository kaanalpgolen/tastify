/* Tastify sosyal katman: giriş kapısı, hesap menüsü, CREW etiketi, etkinlik akışı, kütüphane yayını. */
(function () {
  'use strict';
  const B = window.TastifyBackend;
  const S = window.TASTIFY_SESSION;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';
  const crewTag = '<span class="ml-1.5 align-middle text-[9px] font-black tracking-widest px-1.5 py-0.5 rounded-md bg-gradient-to-r from-[#7C3AED] to-[#84CC16] text-[#0D0A14]">CREW</span>';
  let userCache = [];

  /* ---------------- Giriş ekranı ---------------- */
  function showLogin(prefill) {
    let ov = $('tf-login');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'tf-login';
      ov.className = 'fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#0D0A14]';
      ov.innerHTML = `
        <form id="tf-login-form" class="w-full max-w-sm rounded-3xl bg-[#161122] border border-purple-500/30 p-6 space-y-4 shadow-2xl">
          <div class="flex items-center gap-3"><img src="tastify_logo.png" width="44" height="44" alt="Tastify" class="w-11 h-11 object-contain"/>
            <div><div class="text-2xl font-extrabold text-white brand-font">Tastify</div><div class="text-xs text-purple-200/65">Hesabınla giriş yap</div></div></div>
          <div class="space-y-1"><label class="text-[11px] font-bold uppercase text-purple-300">Kullanıcı adı</label>
            <input id="tf-login-user" autocomplete="username" placeholder="@spidey" class="w-full rounded-xl bg-[#0D0A14] border border-purple-500/30 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400"/></div>
          <div class="space-y-1"><label class="text-[11px] font-bold uppercase text-purple-300">Şifre</label>
            <input id="tf-login-pass" type="password" autocomplete="current-password" class="w-full rounded-xl bg-[#0D0A14] border border-purple-500/30 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400"/></div>
          <p id="tf-login-err" class="hidden text-xs text-red-300"></p>
          <button id="tf-login-btn" type="submit" class="w-full rounded-xl bg-lime-400 text-[#0D0A14] font-black py-2.5 text-sm hover:bg-lime-300 transition">Giriş Yap</button>
          <div class="pt-1"><div class="text-[11px] text-purple-300/70 mb-1.5">Demo hesapları (kullanıcı adını doldurur):</div>
            <div class="flex gap-2 flex-wrap">${B.DEMO.map((a) => `<button type="button" data-fill="${a.handle}" class="text-xs font-bold px-3 py-1.5 rounded-full bg-purple-500/15 border border-purple-500/35 text-purple-100 hover:border-lime-400">@${a.handle}</button>`).join('')}</div></div>
          <p class="text-[10px] text-purple-300/50">${B.mode === 'cloud' ? 'Bulut modu: kimlik doğrulama sunucuda yapılır.' : 'Yerel demo modu: bu tarayıcıda çalışır. Gerçek çok-cihazlı kullanım için README’deki Bulut moduna bak.'}</p>
        </form>`;
      document.body.appendChild(ov);
      ov.querySelectorAll('[data-fill]').forEach((b) => b.addEventListener('click', () => { $('tf-login-user').value = '@' + b.dataset.fill; $('tf-login-pass').focus(); }));
      $('tf-login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = $('tf-login-err'); err.classList.add('hidden');
        $('tf-login-btn').disabled = true; $('tf-login-btn').textContent = 'Giriş yapılıyor…';
        try {
          await B.signIn($('tf-login-user').value, $('tf-login-pass').value);
          location.reload();
        } catch (ex) {
          err.textContent = ex.message || 'Giriş başarısız.'; err.classList.remove('hidden');
          $('tf-login-btn').disabled = false; $('tf-login-btn').textContent = 'Giriş Yap';
        }
      });
    }
    ov.classList.remove('hidden');
    prefill = prefill || sessionStorage.getItem('tf_prefill'); sessionStorage.removeItem('tf_prefill');
    if (prefill) $('tf-login-user').value = '@' + prefill;
    setTimeout(() => ($('tf-login-user').value ? $('tf-login-pass') : $('tf-login-user')).focus(), 50);
  }

  if (!S) { document.addEventListener('DOMContentLoaded', () => showLogin()); return; }

  /* ---------------- Hesap menüsü ---------------- */
  function buildAccountMenu() {
    const header = document.querySelector('header > div');
    if (!header || $('tf-acc')) return;
    const wrap = document.createElement('div');
    wrap.id = 'tf-acc'; wrap.className = 'relative flex-shrink-0';
    wrap.innerHTML = `<button id="tf-acc-btn" type="button" class="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/35 hover:border-lime-400 transition">
        <span id="tf-acc-av" class="w-7 h-7 rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] text-[#0D0A14] text-[11px] font-black flex items-center justify-center overflow-hidden">${esc(initials(S.name))}</span>
        <span class="text-xs font-bold text-white hidden sm:inline">@${esc(S.handle)}</span>${S.crew ? crewTag : ''}</button>
      <div id="tf-acc-menu" class="hidden absolute right-0 mt-2 w-60 rounded-2xl bg-[#161122] border border-purple-500/35 shadow-2xl p-2 z-50">
        <div class="px-3 py-2 text-[11px] text-purple-300/70">Hesap değiştir</div>
        <div id="tf-acc-list"></div>
        <button id="tf-logout" type="button" class="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-red-300 hover:bg-red-500/10 mt-1">Çıkış yap</button></div>`;
    header.appendChild(wrap);
    const list = wrap.querySelector('#tf-acc-list');
    list.innerHTML = B.DEMO.filter((a) => a.handle !== S.handle).map((a) => `<button type="button" data-sw="${a.handle}" class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-white hover:bg-purple-500/15"><span class="font-bold">@${a.handle}</span>${crewTag}</button>`).join('');
    list.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => { flushNow(); B.signOut(); sessionStorage.setItem('tf_prefill', b.dataset.sw); location.reload(); }));
    $('tf-logout').addEventListener('click', () => { flushNow(); B.signOut(); location.reload(); });
    $('tf-acc-btn').addEventListener('click', (e) => { e.stopPropagation(); $('tf-acc-menu').classList.toggle('hidden'); });
    document.addEventListener('click', () => $('tf-acc-menu').classList.add('hidden'));
  }

  /* ---------------- Anlık görüntü ve fark → etkinlik ---------------- */
  let snap = null, timer = null, libTimer = null;
  function snapshot(st) {
    const m = new Map();
    (st.collections || []).forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => {
      m.set(c.id + '|' + cat + '|' + it.id, { cat, title: it.title, subtitle: it.subtitle, image: it.image, rating: it.rating, liked: !!it.liked, col: c.name });
    })));
    return { items: m, cols: new Map((st.collections || []).map((c) => [c.id, c.name])) };
  }
  const typeOfCat = (cat) => (typeof typeOf === 'function' ? typeOf(cat) : cat);
  const safeImg = (u) => (u && !String(u).startsWith('data:') ? u : '');
  function diff(a, b) {
    const acts = [], added = [], rated = [];
    b.items.forEach((v, k) => {
      const o = a.items.get(k);
      if (!o) added.push(v);
      else if (o.rating !== v.rating && v.rating != null) rated.push(v);
      else if (!o.liked && v.liked) acts.push({ verb: 'liked', type: typeOfCat(v.cat), title: v.title, subtitle: v.subtitle, image: safeImg(v.image), rating: v.rating });
    });
    const removed = [];
    a.items.forEach((v, k) => { if (!b.items.has(k)) removed.push(v); });
    if (added.length > 8) acts.push({ verb: 'imported', count: added.length, covers: added.filter((x) => safeImg(x.image)).slice(0, 3).map((x) => safeImg(x.image)), type: typeOfCat(added[0].cat), title: added[0].title });
    else added.forEach((v) => acts.push({ verb: 'added', type: typeOfCat(v.cat), title: v.title, subtitle: v.subtitle, image: safeImg(v.image), rating: v.rating, col: v.col }));
    rated.slice(0, 5).forEach((v) => acts.push({ verb: 'rated', type: typeOfCat(v.cat), title: v.title, subtitle: v.subtitle, image: safeImg(v.image), rating: v.rating }));
    if (removed.length && removed.length <= 3) removed.forEach((v) => acts.push({ verb: 'removed', type: typeOfCat(v.cat), title: v.title, subtitle: v.subtitle, image: safeImg(v.image) }));
    b.cols.forEach((n, id) => { if (!a.cols.has(id)) acts.push({ verb: 'created_collection', title: n }); });
    return acts;
  }
  async function processChange() {
    if (!window.stateLoaded && typeof stateLoaded !== 'undefined' && !stateLoaded) return;
    const cur = snapshot(appState);
    if (!snap) { snap = cur; return; }
    const acts = diff(snap, cur);
    snap = cur;
    for (const a of acts.slice(0, 12)) { try { await B.pushActivity(S, a); } catch (e) { console.warn('etkinlik gönderilemedi', e); } }
    if (acts.length) refreshFeed();
  }
  function isPro() { return !!S.crew || localStorage.getItem('tastify_pro') === '1'; }
  // raf başlık/renk özelleştirmeleri (yalnızca dolu olanlar)
  function shelfMetaOf(c) { const o = {}; Object.keys(c.shelfMeta || {}).forEach((k) => { const m = c.shelfMeta[k] || {}; if (m.label || m.color) o[typeOfCat(k)] = { l: m.label || '', c: m.color || '' }; }); return Object.keys(o).length ? o : null; }
  function libPayload() {
    const map = new Map(), order = [];
    (appState.collections || []).forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => {
      const type = typeOfCat(cat), k = itemKey(type, it.title);
      if (!map.has(k)) { map.set(k, order.length); order.push({ t: type, n: it.title, s: it.subtitle || '', r: it.rating, l: it.liked ? 1 : 0, g: it.genres || [], y: it.year || '', i: safeImg(it.image), d: (it.desc || '').slice(0, 300), v: (it.review || '').slice(0, 400) }); }
    })));
    // koleksiyonlar: içerikler yukarıdaki listeye indeksle bağlanır (boyut küçük kalır)
    const cols = (appState.collections || []).map((c) => { const by = {}; Object.keys(c.shelves || {}).forEach((cat) => { const type = typeOfCat(cat); (c.shelves[cat] || []).forEach((it) => { const ix = map.get(itemKey(type, it.title)); if (ix != null) (by[type] = by[type] || []).push(ix); }); }); return { id: c.id, n: c.name, c: by, th: c.theme || null, av: c.avatar || '', sm: shelfMetaOf(c) }; });
    return { name: appState.profile.name, bio: appState.profile.bio, theme: publicTheme(appState.profile.theme), social: appState.profile.social || {}, items: order, cols, pro: isPro(), hideCrossing: !!(appState.radarSettings && appState.radarSettings.hideCrossing) };
  }
  async function publishLib() {
    try {
      const p = libPayload();
      await B.publishLibrary(S, p);
      await B.saveProfile(S, { name: appState.profile.name, avatar: appState.profile.avatar || '', bio: appState.profile.bio || '' });
      window.dispatchEvent(new CustomEvent('tastify:library-published'));
    } catch (e) { console.warn('kütüphane yayınlanamadı', e); }
  }
  function flushNow() { if (stateLoaded) { try { processChange(); publishLib(); } catch (e) {} } }
  const origSave = window.savePersistentState;
  window.savePersistentState = async function (st, silent) {
    const r = await origSave.apply(this, arguments);
    clearTimeout(timer); timer = setTimeout(processChange, 500);
    clearTimeout(libTimer); libTimer = setTimeout(publishLib, 2500);
    return r;
  };

  // Herkese açık özetten çok büyük (GIF) görselleri çıkar: listeyi çeken herkesin indirmesini önler
  function publicTheme(t) { return t || null; }

  /* ---------------- Etkinlik akışı ---------------- */
  const VERB = { added: 'kütüphanesine ekledi', rated: 'puanladı', liked: 'beğendi', removed: 'kütüphanesinden çıkardı', created_collection: 'yeni koleksiyon oluşturdu', imported: 'içe aktardı' };
  function ago(t) {
    const s = Math.max(1, Math.round((Date.now() - t) / 1000));
    if (s < 60) return 'az önce'; if (s < 3600) return Math.round(s / 60) + ' dk önce';
    if (s < 86400) return Math.round(s / 3600) + ' sa önce'; return Math.round(s / 86400) + ' gün önce';
  }
  async function refreshUsers() { try { userCache = await B.listUsers(); } catch (e) { userCache = []; } return userCache; }
  async function refreshFeed() {
    const box = $('home-friends-feed'); if (!box) return;
    let acts = [];
    try { acts = (await B.listActivities(80)).filter((a) => a.handle !== S.handle).slice(0, 60); } catch (e) {}
    await refreshUsers();
    box.innerHTML = '';
    box.style.cssText = 'grid-template-columns:repeat(auto-fill,minmax(270px,1fr));grid-template-rows:auto;grid-auto-rows:0;row-gap:0;overflow:hidden';   // tek satır; fazlası “Tümünü Gör”de
    if (!acts.length) {
      box.innerHTML = '<div class="col-span-full rounded-3xl border border-dashed border-purple-500/30 p-6 text-center text-sm text-purple-200/70">Henüz arkadaş etkinliği yok. Diğer CREW hesaplarından biri içerik eklediğinde burada görünecek.</div>';
      return;
    }
    lastActs = acts;
    acts.forEach((a) => box.appendChild(makeCard(a)));
  }
  let lastActs = [];
  function makeCard(a) {
    {
      const u = userCache.find((x) => x.handle === a.handle) || { handle: a.handle, name: a.handle };
      const cat = (typeof CATEGORIES !== 'undefined' && CATEGORIES.find((c) => c.id === a.type)) || {};
      const av = u.avatar ? `<img src="${esc(u.avatar)}" class="w-full h-full object-cover"/>` : esc(initials(u.name));
      const cover = a.verb === 'imported'
        ? `<div class="flex -space-x-3">${(a.covers || []).map((c) => `<img src="${esc(c)}" class="w-12 h-[4.5rem] object-cover rounded-lg border border-[#161122]"/>`).join('')}</div>`
        : (a.image ? `<img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy" class="w-14 h-20 object-cover rounded-xl flex-shrink-0 bg-black/50"/>` : '<div class="w-14 h-20 rounded-xl bg-purple-500/10 flex-shrink-0"></div>');
      const what = a.verb === 'imported' ? `${a.count} ${esc((typeof TYPE_NOUN !== 'undefined' && TYPE_NOUN[a.type]) || 'içerik')} içe aktardı` : esc(VERB[a.verb] || a.verb);
      const card = document.createElement('div');
      card.className = 'rounded-3xl bg-[#161122]/95 border border-purple-500/25 p-4 space-y-3 shadow-lg';
      card.dataset.activity = a.verb; card.dataset.handle = a.handle;
      card.innerHTML = `<div class="flex items-center gap-2.5 min-w-0 cursor-pointer" data-user-link>
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[1.5px] flex-shrink-0"><div class="w-full h-full rounded-[10px] bg-[#0D0A14] flex items-center justify-center text-xs font-black text-lime-300 overflow-hidden">${av}</div></div>
          <div class="min-w-0"><p class="text-xs font-extrabold text-white truncate">${esc(u.name)} <span class="font-normal text-purple-300/65">@${esc(a.handle)}</span>${u.crew ? crewTag : ''}</p>
          <p class="text-[11px] text-purple-200/70 truncate">${what} • ${ago(a.at)}</p></div>
          ${a.rating != null && a.verb !== 'imported' ? `<span class="ml-auto text-xs font-black px-2.5 py-1 rounded-xl bg-lime-400/15 text-lime-300 border border-lime-400/35">${typeof formatRating === 'function' ? formatRating(a.rating) : a.rating}</span>` : ''}</div>
        <div class="flex gap-3 p-2.5 rounded-2xl bg-[#0D0A14]/90 border border-purple-500/20">${cover}
          <div class="min-w-0 flex-1"><span class="text-[10px] font-bold uppercase text-purple-300">${esc(cat.label || '')}</span>
          <h4 class="text-sm font-extrabold text-white truncate">${esc(a.title)}</h4><p class="text-[11px] text-purple-200/65 truncate">${esc(a.subtitle || a.col || '')}</p></div></div>`;
      if (a.verb !== 'imported' && a.title) { const cb = card.children[1]; if (cb) { cb.style.cursor = 'pointer'; cb.addEventListener('click', () => { if (window.openContentPage) openContentPage(a.type, { id: 'act_' + a.at, title: a.title, subtitle: a.subtitle || '', image: a.image || '', rating: a.rating }); }); } }
      card.querySelector('[data-user-link]').addEventListener('click', () => { if (typeof openUserProfileByHandle === 'function') openUserProfileByHandle('@' + a.handle); });
      return card;
    }
  }
  function openAllFeed() {
    if (typeof openOverlay !== 'function') return;
    openOverlay('Arkadaşlarının Son Etkinlikleri', (body) => {
      body.innerHTML = '<div id="feed-all" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>';
      const g = body.querySelector('#feed-all');
      if (!lastActs.length) g.innerHTML = '<div class="col-span-full text-sm text-purple-200/70">Henüz arkadaş etkinliği yok.</div>';
      lastActs.forEach((a) => g.appendChild(makeCard(a)));
    });
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-feed-all')) openAllFeed(); });
  window.TastifySocial = { refreshFeed, refreshUsers, users: () => userCache, publishLib, flushNow, session: S, crewTag, initials };

  const origHome = window.renderHomeView;
  window.renderHomeView = function () { const r = origHome.apply(this, arguments); refreshFeed(); return r; };
  const origProfile = window.renderProfileSection;
  window.renderProfileSection = function () {
    const r = origProfile.apply(this, arguments);
    const u = $('profile-username');
    if (u && S.crew && !u.querySelector('.tf-crew')) { u.insertAdjacentHTML('beforeend', crewTag.replace('<span ', '<span data-crew="1" ').replace('class="', 'class="tf-crew ')); }
    return r;
  };

  document.addEventListener('DOMContentLoaded', () => {
    buildAccountMenu();
    const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { clearInterval(iv); snap = snapshot(appState); publishLib(); refreshFeed(); } }, 150);
    setInterval(() => { if (document.visibilityState === 'visible' && currentRoute === 'home') refreshFeed(); }, 45000);
  });
  window.addEventListener('storage', () => {});
})();
