/* Tastify insanlar: "Eşleşme" sekmesi (uygulama içi + konum bazlı), tam kapsamlı kullanıcı profili,
   "Arkadaşlar" sekmesi ve arkadaşların raf/koleksiyon/3D kütüphane erişimi.
   Veri kaynağı: TastifyBackend (yerel demo ya da Supabase). Sahte oran/uydurma veri yoktur; yalnızca radar için
   uygulamada zaten bulunan simüle "yakındaki kullanıcılar" havuzu, açıkça "Demo profil" etiketiyle gösterilir. */
(function () {
  'use strict';
  const B = window.TastifyBackend, S = window.TASTIFY_SESSION;
  if (!B || !S) return;
  const TYPES = ['movies', 'series', 'comics', 'music', 'games'];
  const LBL = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Müzik', games: 'Oyun' };
  const ICON = { movies: '🎬', series: '📺', comics: '📖', music: '🎵', games: '🎮' };
  const NOUN = { movies: 'film', series: 'dizi', comics: 'kitap', music: 'müzik', games: 'oyun' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const TT = () => window.TastifyTaste;
  const SOC = () => window.TastifySocial;
  const toast = (m) => { if (typeof showToast === 'function') showToast(m); };
  const crewTag = () => (SOC() ? SOC().crewTag : '');
  const ini = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';
  const avatar = (p) => (p.avatar ? `<img src="${esc(p.avatar)}" class="w-full h-full object-cover" alt=""/>` : esc(ini(p.name)));
  const pctColor = (p) => (p >= 75 ? 'text-lime-300' : p >= 50 ? 'text-purple-200' : 'text-purple-300/70');
  const btnPri = 'px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 hover:brightness-110 transition cursor-pointer';
  const btnSec = 'px-4 py-2 rounded-xl text-xs font-extrabold bg-purple-600/30 text-purple-100 border border-purple-400/30 hover:bg-purple-600/50 transition cursor-pointer';
  const btnOff = 'px-4 py-2 rounded-xl text-xs font-extrabold bg-white/5 text-purple-300/70 border border-purple-400/20 cursor-default';

  /* ======================= veri ======================= */
  const D = { libs: new Map(), users: [], fr: [], at: 0, loading: null };
  async function load(force) {
    if (D.loading) return D.loading;
    if (!force && Date.now() - D.at < 6000) return;
    D.loading = (async () => {
      try {
        const [libs, users, fr] = await Promise.all([B.listLibraries().catch(() => []), B.listUsers().catch(() => []), B.listFriendships ? B.listFriendships(S).catch(() => []) : []]);
        D.libs = new Map(libs.map((l) => [l.handle, l])); D.users = users; D.fr = fr; D.at = Date.now();
        try { await TT().load(force); } catch (e) {}
        updateBadge();
      } finally { D.loading = null; }
    })();
    return D.loading;
  }
  const demoFr = () => (typeof appState !== 'undefined' && Array.isArray(appState.demoFriends) ? appState.demoFriends : []);
  function fstate(h) {
    if (sims().some((x) => x.handle === h)) return demoFr().includes(h) ? 'friends' : 'none';
    const f = D.fr.find((x) => (x.a === h && x.b === S.handle) || (x.b === h && x.a === S.handle));
    if (!f) return 'none';
    if (f.status === 'accepted') return 'friends';
    return f.a === S.handle ? 'sent' : 'received';
  }
  const groupBy = (items) => { const by = {}; TYPES.forEach((t) => { by[t] = items.filter((i) => i.t === t); }); return by; };
  let simCache = null;
  function sims() {
    if (simCache) return simCache;
    const real = new Set((B.DEMO || []).map((d) => d.handle)); // gerçek demo hesaplarıyla aynı adlı simüle kayıtlar gerçek hesaba devredilir
    const BOTS = window.TastifyBots;
    simCache = (typeof APP_USERS !== 'undefined' ? APP_USERS : []).filter((u) => !real.has(u.handle.replace(/^@/, ''))).map((u) => {
      const handle = u.handle.replace(/^@/, '');
      const nk0 = (t) => (window.TastifyMeta ? TastifyMeta.norm(t) : String(t).toLowerCase());
      // 200–300 içeriklik demo kütüphane + kullanıcının özgün (görselli) içerikleri
      const items = BOTS ? BOTS.library(handle).map((x) => Object.assign({}, x)) : [];
      const have = new Map(items.map((x) => [x.t + '::' + nk0(x.n), x]));
      (u.items || []).forEach((it) => {
        const k = it.category + '::' + nk0(it.title), ex = have.get(k);
        if (ex) { if (it.image) ex.i = it.image; if (it.rating != null && ex.r == null) ex.r = it.rating; return; }
        const g = BOTS ? BOTS.genresOf(it.category, it.title) : [];
        items.push({ t: it.category, n: it.title, s: it.subtitle || '', i: it.image || '', r: it.rating != null ? it.rating : 85, l: 1, g, y: '', d: '' });
      });
      return { handle, id: u.id, name: u.name, bio: u.bio, sim: true, items, ix: TT().index({ handle, items }), spot: u.spot, time: u.time };
    });
    return simCache;
  }
  function person(handle) {
    handle = String(handle || '').replace(/^@/, '');
    const sm = sims().find((x) => x.handle === handle);
    if (sm) return { handle, id: sm.id, name: sm.name, bio: sm.bio, avatar: '', crew: false, sim: true, items: sm.items, ix: sm.ix, cols: [{ id: 'main', name: 'Ana Koleksiyon', by: groupBy(sm.items) }], pro: false, hideCrossing: false };
    const lib = D.libs.get(handle), u = D.users.find((x) => x.handle === handle);
    if (!lib && !u) return null;
    const L = (lib && lib.lib) || {}; const items = L.items || [];
    const cols = (L.cols && L.cols.length) ? L.cols.map((c) => ({ id: c.id, name: c.n, theme: c.th || null, avatar: c.av || '', sm: c.sm || null, by: Object.fromEntries(TYPES.map((t) => [t, ((c.c || {})[t] || []).map((i) => items[i]).filter(Boolean)])) })) : [{ id: 'main', name: 'Tüm İçerikler', by: groupBy(items) }];
    return { handle, name: (u && u.name) || L.name || handle, bio: (u && u.bio) || L.bio || '', avatar: (u && u.avatar) || '', crew: !!(u && u.crew), sim: false, items, ix: TT().index({ handle, items }), cols, pro: !!L.pro, hideCrossing: !!L.hideCrossing, theme: L.theme || null, social: L.social || {} };
  }
  const toTile = (it) => ({ title: it.n, subtitle: it.s, image: it.i, rating: it.r, liked: !!it.l, genres: it.g || [], year: it.y, desc: it.d });
  const myIx = () => TT().results().me;
  const candidates = () => {
    const hs = new Set([...D.libs.keys(), ...D.users.map((u) => u.handle)]); hs.delete(S.handle);
    return [...hs].map(person).filter(Boolean).concat(sims().map((s) => person(s.handle)));
  };
  const crossingHidden = (p) => !!((typeof appState !== 'undefined' && appState.radarSettings && appState.radarSettings.hideCrossing) || (p && p.hideCrossing));

  /* ======================= arkadaşlık eylemleri ======================= */
  async function act(fn, okMsg) {
    try { const r = await fn(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); } catch (e) { toast(e.message || 'İşlem yapılamadı.'); }
    await load(true); refreshActive();
  }
  const requestFriend = (h) => act(() => B.requestFriend(S, h), (r) => (r === 'accepted' ? 'Artık arkadaşsınız!' : 'Arkadaşlık isteği gönderildi.'));
  const acceptFriend = (h) => act(() => B.respondFriend(S, h, true), 'Arkadaşlık isteği kabul edildi.');
  const declineFriend = (h) => act(() => B.respondFriend(S, h, false), 'İstek reddedildi.');
  const removeFriend = (h) => { if (!confirm('@' + h + ' arkadaş listenden çıkarılsın mı?')) return; return act(() => B.removeFriend(S, h), 'Arkadaşlıktan çıkarıldı.'); };
  function friendBtn(p, cls) {
    const st = fstate(p.handle);
    const base = cls || '';
    if (p.sim) return st === 'friends'
      ? `<button type="button" data-fa="remove" data-h="${esc(p.handle)}" class="${btnOff} ${base}" title="Demo arkadaşlıktan çıkarmak için tıkla">✓ Demo arkadaş</button>`
      : `<button type="button" data-fa="add" data-h="${esc(p.handle)}" class="${btnPri} ${base}" title="Demo profil: gerçek bir hesap değildir">＋ Arkadaş Ekle (demo)</button>`;
    if (st === 'friends') return `<button type="button" data-fa="remove" data-h="${esc(p.handle)}" class="${btnOff} ${base}" title="Arkadaşlıktan çıkarmak için tıkla">✓ Arkadaşsınız</button>`;
    if (st === 'sent') return `<button type="button" data-fa="cancel" data-h="${esc(p.handle)}" class="${btnOff} ${base}" title="İsteği geri çek">İstek gönderildi • geri çek</button>`;
    if (st === 'received') return `<button type="button" data-fa="accept" data-h="${esc(p.handle)}" class="${btnPri} ${base}">Arkadaşlık İsteğini Kabul Et</button>`;
    return `<button type="button" data-fa="add" data-h="${esc(p.handle)}" class="${btnPri} ${base}">＋ Arkadaş Ekle</button>`;
  }
  function bindFriendBtns(root) {
    root.querySelectorAll('[data-fa]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const h = b.dataset.h, a = b.dataset.fa;
      if (sims().some((x) => x.handle === h) && (a === 'add' || a === 'remove')) return demoFriend(h, a === 'add');
      if (a === 'add') requestFriend(h); else if (a === 'accept') acceptFriend(h); else if (a === 'cancel') act(() => B.removeFriend(S, h), 'İstek geri çekildi.'); else if (a === 'remove') removeFriend(h);
    }));
  }
  async function demoFriend(h, on) { // demo profiller gerçek hesap olmadığı için arkadaşlık yalnızca bu cihazda tutulur
    const cur = new Set(demoFr()); if (on) cur.add(h); else cur.delete(h);
    appState.demoFriends = [...cur]; await savePersistentState(appState, true);
    toast(on ? 'Demo profil arkadaş listene eklendi (gerçek bir hesap değildir).' : 'Demo arkadaşlıktan çıkarıldı.');
    refreshActive();
  }
  function updateBadge() {
    const n = D.fr.filter((f) => f.status === 'pending' && f.b === S.handle).length, el = $('friends-badge');
    if (!el) return; el.textContent = n; el.classList.toggle('hidden', !n);
  }

  /* ======================= Eşleşme sekmesi ======================= */
  const EM = { tab: 'app', cat: 'all' };
  function setTab(t) {
    EM.tab = t;
    $('em-pane-app').classList.toggle('hidden', t !== 'app'); $('em-pane-loc').classList.toggle('hidden', t !== 'loc');
    [['app', 'em-tab-app'], ['loc', 'em-tab-loc']].forEach(([k, id]) => {
      const b = $(id), on = k === t; b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.style.background = on ? '#a3e635' : 'transparent'; b.style.color = on ? '#0d0a14' : '#c4b5fd';
    });
    if (t === 'app') renderApp(); else { if (typeof renderLocationView === 'function') renderLocationView(); }
  }
  function syncCrossing() {
    const on = !!(appState.radarSettings && appState.radarSettings.hideCrossing), b = $('btn-hide-crossing'), k = $('hide-crossing-knob');
    if (!b) return; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.style.background = on ? 'rgba(163,230,53,.85)' : 'rgba(255,255,255,.08)'; k.style.left = on ? '27px' : '3px'; k.style.background = on ? '#0d0a14' : '#c4b5fd';
  }
const dkey = (h) => String(h || '').replace(/^@/, '').toLowerCase();
  const decisions = () => { appState.matchDecisions = appState.matchDecisions || {}; return appState.matchDecisions; };
  // eşleşmeyi onayla / reddet kutusu (yalnızca eşleşme ekranlarından açılan profilde)
  function decideBox(el, handle, name) {
    const k = dkey(handle);
    const paint = () => {
      const st = decisions()[k];
      el.innerHTML = st === 'waiting'
        ? `<div class="space-y-2 w-full"><div class="w-full py-3 rounded-2xl text-xs font-extrabold text-center bg-purple-600/35 text-lime-300 border border-lime-400/40">✓ Onayın kaydedildi • karşı taraf bekleniyor</div><button type="button" data-undo class="w-full py-2 rounded-2xl text-[11px] font-bold text-purple-200 hover:underline cursor-pointer">Onayı geri al</button></div>`
        : `<div class="space-y-2 w-full"><button type="button" data-ok class="w-full py-3 rounded-2xl text-xs font-extrabold bg-[#a78bfa] hover:brightness-110 text-slate-950 transition cursor-pointer">Eşleşmeyi onayla ve karşı tarafı bekle</button><button type="button" data-no class="w-full py-3 rounded-2xl text-xs font-extrabold bg-[#dc2640] hover:brightness-110 text-white transition cursor-pointer">Eşleşmeyi reddet</button></div>`;
      const ok = el.querySelector('[data-ok]'), no = el.querySelector('[data-no]'), un = el.querySelector('[data-undo]');
      if (ok) ok.addEventListener('click', async () => { decisions()[k] = 'waiting'; await savePersistentState(appState, true); toast(name + ' için onayın kaydedildi.'); paint(); refreshLists(); });
      if (no) no.addEventListener('click', async () => { decisions()[k] = 'rejected'; await savePersistentState(appState, true); toast(name + ' eşleşmelerinden kaldırıldı.'); closeOverlay(); refreshLists(); });
      if (un) un.addEventListener('click', async () => { delete decisions()[k]; await savePersistentState(appState, true); paint(); refreshLists(); });
    };
    paint();
  }
  function refreshLists() { if (typeof currentRoute !== 'undefined' && currentRoute === 'location') { if (EM.tab === 'app') renderApp(); else if (typeof renderLocationView === 'function') renderLocationView(); } if (currentRoute === 'home' && typeof renderHomeMatches === 'function') renderHomeMatches(); }
  async function renderApp() {
    const box = $('em-pane-app'); if (!box) return;
    if (!box.dataset.ready) box.innerHTML = '<div class="rounded-3xl bg-[#161122] border border-purple-500/25 p-8 text-center text-sm text-purple-200/70">Eşleşmeler hesaplanıyor…</div>';
    await load();
    const mine = TT().myLib();
    if (!mine.items.length) { box.dataset.ready = '1'; box.innerHTML = '<div class="rounded-3xl border border-dashed border-purple-500/40 bg-[#161122] p-8 text-center space-y-3"><p class="text-base font-extrabold text-white">Önce kütüphanene içerik ekle</p><p class="text-xs text-purple-200/70">Uyum yüzdeleri; film, dizi, kitap, müzik ve oyun zevkine ve türlerine göre hesaplanır.</p><button type="button" id="em-go-search" class="' + btnPri + '">İçerik Ara ve Ekle</button></div>'; const g = $('em-go-search'); if (g) g.onclick = () => navigateTo('search'); return; }
    const me = myIx();
    const rows = candidates().filter((p) => decisions()[dkey(p.handle)] !== 'rejected').map((p) => ({ p, m: TT().pair(me, p.ix) })).filter((x) => x.m);
    const emptyReal = candidates().filter((p) => !p.sim && !p.items.length).length;
    const cats = TYPES.filter((t) => rows.some((r) => r.m.cats[t]));
    if (EM.cat !== 'all' && !cats.includes(EM.cat)) EM.cat = 'all';
    const val = (r) => (EM.cat === 'all' ? r.m.overall : r.m.cats[EM.cat] ? r.m.cats[EM.cat].score : -1);
    const list = rows.filter((r) => val(r) >= 0).sort((a, b) => val(b) - val(a));
    box.dataset.ready = '1';
    box.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-black text-white brand-font">Zevk Eşleşmeleri</h2><p class="text-xs text-purple-200/70">Tür, puan ve ortak içeriklerine göre sana en yakın kullanıcılar.</p></div>
      <div class="flex flex-wrap gap-1.5" id="em-chips">${['all', ...cats].map((c) => `<button type="button" data-cat="${c}" class="px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${EM.cat === c ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-[#161122] text-purple-100 border-purple-500/40'}">${c === 'all' ? 'Tümü' : LBL[c]}</button>`).join('')}</div></div>
      ${emptyReal ? `<p class="text-[11px] text-purple-300/60">${emptyReal} kullanıcı henüz kütüphanesine içerik eklemediği için listelenmedi.</p>` : ''}
      <div id="em-list" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>`;
    box.querySelectorAll('#em-chips button').forEach((b) => b.addEventListener('click', () => { EM.cat = b.dataset.cat; renderApp(); }));
    const grid = $('em-list');
    if (!list.length) { grid.innerHTML = '<div class="col-span-full rounded-3xl border border-dashed border-purple-500/40 p-6 text-center text-sm text-purple-100">Bu kategoride eşleşen kullanıcı yok.</div>'; return; }
    list.forEach(({ p, m }) => {
      const key = EM.cat === 'all' ? m.best : EM.cat, c = m.cats[key];
      const shared = (c && c.shared || []).slice(0, 3).map((s) => s.a.n);
      const waved = typeof appState !== 'undefined' && (appState.wavedUsers || []).includes(p.sim ? p.id : 'h:' + p.handle);
      const el = document.createElement('div');
      el.className = 'rounded-3xl bg-[#161122] border border-purple-500/30 hover:border-lime-400/60 p-4 space-y-3 transition cursor-pointer'; el.dataset.match = p.handle;
      el.innerHTML = `<div class="flex items-center gap-3"><div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[2px] flex-shrink-0"><div class="w-full h-full rounded-[14px] bg-[#0D0A14] flex items-center justify-center text-sm font-black text-lime-300 overflow-hidden">${avatar(p)}</div></div>
        <div class="min-w-0 flex-1"><p class="text-sm font-extrabold text-white truncate">${esc(p.name)} <span class="text-[11px] font-normal text-purple-300/70">@${esc(p.handle)}</span>${p.crew ? crewTag() : ''}${p.sim ? '<span class="ml-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-md bg-white/10 text-purple-200">DEMO PROFİL</span>' : ''}</p>
        <p class="text-[11px] text-purple-200/70 truncate">${esc(p.bio || '')}</p></div>
        <div class="text-right flex-shrink-0"><div class="text-2xl font-black ${pctColor(val({ m }))} brand-font">%${val({ m })}</div><div class="text-[10px] text-purple-300/70">${EM.cat === 'all' ? 'genel uyum' : LBL[EM.cat] + ' uyumu'}</div></div></div>
        <div class="space-y-1">${TYPES.filter((t) => m.cats[t]).map((t) => `<div class="flex items-center gap-2 text-[10px]"><span class="w-12 text-purple-300/80">${LBL[t]}</span><div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#7C3AED] to-[#84CC16]" style="width:${m.cats[t].score}%"></div></div><span class="w-8 text-right font-bold ${pctColor(m.cats[t].score)}">%${m.cats[t].score}</span></div>`).join('')}</div>
        ${shared.length ? `<div class="flex flex-wrap gap-1.5"><span class="text-[10px] font-bold uppercase tracking-wider text-purple-300/70 mr-1">Ortak:</span>${shared.map((t) => `<span class="px-2 py-0.5 rounded-lg bg-[#0D0A14] border border-purple-500/25 text-[11px] font-semibold text-purple-100">${esc(t)}</span>`).join('')}</div>` : '<p class="text-[11px] text-purple-300/60">Ortak içerik yok; uyum tür tercihlerine dayanıyor.</p>'}
        <div class="pt-1"><button type="button" data-open class="w-full py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${decisions()[dkey(p.handle)] === 'waiting' ? 'bg-purple-600/35 text-lime-300 border border-lime-400/40' : 'bg-gradient-to-r from-[#84CC16] to-[#a3e635] text-slate-950 hover:brightness-110'}">${decisions()[dkey(p.handle)] === 'waiting' ? '✓ Onayın kaydedildi • profili aç' : 'Profili İncele'}</button></div>`;
      el.addEventListener('click', () => openFull(p.handle, { decide: true }));
      el.querySelector('[data-open]').addEventListener('click', (e) => { e.stopPropagation(); openFull(p.handle, { decide: true }); });
      bindFriendBtns(el);
      grid.appendChild(el);
    });
  }

  /* ======================= Arkadaşlar sekmesi ======================= */
  const FQ = { q: '' };
  async function renderFriends() {
    const box = $('view-friends'); if (!box) return;
    if (!box.dataset.ready) box.innerHTML = '<div class="rounded-3xl bg-[#161122] border border-purple-500/25 p-8 text-center text-sm text-purple-200/70">Arkadaşlar yükleniyor…</div>';
    await load();
    box.dataset.ready = '1';
    const me = TT().myLib().items.length ? myIx() : null;
    const incoming = D.fr.filter((f) => f.status === 'pending' && f.b === S.handle), outgoing = D.fr.filter((f) => f.status === 'pending' && f.a === S.handle);
    const friends = D.fr.filter((f) => f.status === 'accepted').map((f) => (f.a === S.handle ? f.b : f.a)).concat(demoFr().filter((h) => sims().some((x) => x.handle === h)));
    const known = new Set([S.handle, ...D.fr.flatMap((f) => [f.a, f.b]), ...demoFr()]);
    const qn = (FQ.q || '').replace(/^@/, '').toLowerCase();
    const hit = (u) => !qn || (u.handle + ' ' + u.name).toLowerCase().includes(qn);
    const addable = D.users.filter((u) => !known.has(u.handle) && hit(u)).concat(sims().filter((x) => !known.has(x.handle) && hit(x)).map((x) => ({ handle: x.handle, name: x.name, sim: true })));
    const row = (h, extra) => {
      const p = person(h) || { handle: h, name: h, bio: '', items: [], cols: [], ix: TT().index({ handle: h, items: [] }) };
      const m = me ? TT().pair(me, p.ix) : null;
      return `<div class="rounded-2xl bg-[#161122] border border-purple-500/30 p-3.5 flex flex-wrap items-center gap-3" data-friend="${esc(h)}"><div data-open class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"><div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[2px] flex-shrink-0"><div class="w-full h-full rounded-[14px] bg-[#0D0A14] flex items-center justify-center text-sm font-black text-lime-300 overflow-hidden">${avatar(p)}</div></div>
        <div class="min-w-0"><p class="text-sm font-extrabold text-white truncate">${esc(p.name)} <span class="text-[11px] font-normal text-purple-300/70">@${esc(h)}</span>${p.crew ? crewTag() : ''}${p.sim ? '<span class="ml-1.5 text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-600/40 text-purple-200 align-middle">DEMO PROFİL</span>' : ''}</p><p class="text-[11px] text-purple-200/70 truncate">${m ? `%${m.overall} uyum • ${m.shared} ortak içerik • ` : ''}${p.items.length} içerik</p></div></div><div class="flex flex-wrap gap-2">${extra(p)}</div></div>`;
    };
    const section = (title, count, body, empty) => `<section class="space-y-3"><div class="flex items-center gap-2.5"><div class="w-2 h-6 rounded-full bg-gradient-to-b from-lime-400 to-purple-500"></div><h2 class="text-lg font-black text-white brand-font">${title}</h2><span class="text-xs text-purple-300/65">${count}</span></div>${body || `<p class="text-xs text-purple-300/60 rounded-2xl border border-dashed border-purple-500/30 p-4">${empty}</p>`}</section>`;
    box.innerHTML = `<div><h1 class="text-2xl font-black text-white brand-font">Arkadaşlar</h1><p class="text-xs text-purple-200/70">Arkadaşların profilini, raflarını, koleksiyonlarını ve 3D kütüphaneni birbirinize açar.</p></div>
      ${section('Gelen İstekler', incoming.length, incoming.length ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">${incoming.map((f) => row(f.a, () => `<button type="button" data-fa="accept" data-h="${esc(f.a)}" class="${btnPri}">Kabul Et</button><button type="button" data-fa2="decline" data-h="${esc(f.a)}" class="${btnSec}">Reddet</button>`)).join('')}</div>` : '', 'Bekleyen arkadaşlık isteği yok.')}
      ${section('Arkadaşlarım', friends.length, friends.length ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">${friends.map((h) => row(h, (p) => `<button type="button" data-open class="${btnSec}">Profil</button><button type="button" data-3d="${esc(h)}" class="${btnSec}">🧊 3D Kütüphane</button><button type="button" data-fa="remove" data-h="${esc(h)}" class="${btnOff}">Çıkar</button>`)).join('')}</div>` : '', 'Henüz arkadaşın yok. Aşağıdan kullanıcı ekleyebilir ya da Eşleşme sekmesinden profillere göz atabilirsin.')}
      ${outgoing.length ? section('Gönderilen İstekler', outgoing.length, `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">${outgoing.map((f) => row(f.b, () => `<button type="button" data-fa="cancel" data-h="${esc(f.b)}" class="${btnOff}">İsteği geri çek</button>`)).join('')}</div>`, '') : ''}
      ${section('Kişi Ekle', addable.length, `<input id="fr-search" value="${esc(FQ.q)}" placeholder="Kullanıcı adı veya isim ara…" class="w-full mb-3 bg-[#0D0A14] border border-purple-500/40 rounded-xl px-3 py-2.5 text-sm text-white outline-none"/><div class="grid grid-cols-1 lg:grid-cols-2 gap-3">${addable.map((u) => row(u.handle, () => `<button type="button" data-fa="add" data-h="${esc(u.handle)}" class="${btnPri}">${u.sim ? '＋ Arkadaş Ekle (demo)' : '＋ Arkadaş Ekle'}</button>`)).join('')}</div>`, 'Eklenebilecek başka kullanıcı yok.')}`;
    box.querySelectorAll('[data-friend]').forEach((r) => r.querySelectorAll('[data-open]').forEach((o) => o.addEventListener('click', () => openFull(r.dataset.friend))));
    box.querySelectorAll('[data-3d]').forEach((b) => b.addEventListener('click', () => open3D(person(b.dataset['3d']))));
    box.querySelectorAll('[data-fa2="decline"]').forEach((b) => b.addEventListener('click', () => declineFriend(b.dataset.h)));
    bindFriendBtns(box);
    const si = $('fr-search'); if (si) { si.addEventListener('input', () => { FQ.q = si.value; const pos = si.selectionStart; renderFriends().then(() => { const n = $('fr-search'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }); }); }
  }

  /* ======================= 3D (yalnızca arkadaşlar) ======================= */
  let loading3d = null;
  function load3d() {
    if (window.Tastify3D) return Promise.resolve(window.Tastify3D);
    return loading3d || (loading3d = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'tastify-3d.js?v=20261209d'; s.onload = () => res(window.Tastify3D); s.onerror = () => { loading3d = null; rej(new Error('3D modülü yüklenemedi')); }; document.head.appendChild(s); }));
  }
  async function open3D(p) {
    if (!p) return;
    if (p.sim) return toast('Demo profillerin 3D kütüphanesi yoktur.');
    if (fstate(p.handle) !== 'friends') return toast('3D kütüphane yalnızca arkadaşlara açıktır. Önce arkadaş ol.');
    if (!p.pro) return toast('@' + p.handle + ' kullanıcısının 3D kütüphanesi (PRO) etkin değil.');
    if (!p.items.length) return toast('Bu kullanıcının kütüphanesinde henüz içerik yok.');
    toast('3D kütüphane yükleniyor…');
    try {
      const lib = await load3d();
      const cols = p.cols.map((c) => ({ id: c.id, name: c.name, shelves: Object.fromEntries(TYPES.map((t) => [t, (c.by[t] || []).map(toTile)])) }));
      lib.open({ owner: { handle: p.handle, name: p.name }, cols, template: 'neon' });
    } catch (e) { toast(e.message); }
  }

  /* ======================= Tam kapsamlı profil ======================= */
  const VERB = { added: 'kütüphanesine ekledi', rated: 'puanladı', liked: 'beğendi', removed: 'kütüphanesinden çıkardı', created_collection: 'yeni koleksiyon oluşturdu', imported: 'içe aktardı' };
  function statsOf(items) {
    const rated = items.filter((i) => i.r != null), avg = (a) => (a.length ? Math.round(a.reduce((x, i) => x + i.r, 0) / a.length) : null);
    const gc = new Map(); items.forEach((i) => (i.g || []).forEach((g) => gc.set(g, (gc.get(g) || 0) + 1)));
    return { total: items.length, avg: avg(rated), liked: items.filter((i) => i.l).length, ratedN: rated.length, byType: TYPES.map((t) => { const l = items.filter((i) => i.t === t); return { t, n: l.length, avg: avg(l.filter((i) => i.r != null)) }; }), genres: [...gc].sort((a, b) => b[1] - a[1]).slice(0, 8) };
  }

  // Salt okunur raf bölümü (kendi profildeki raf tasarımı): kart + kapaklar + raf çizgisi
  function shelfUnit(t, tiles, o) {
    o = o || {};
    const cat = (typeof findCategory === 'function' && findCategory(t)) || null;
    const sec2 = document.createElement('section'); sec2.className = 'shelf-unit rounded-3xl p-5 sm:p-6 transition'; sec2.dataset.shelf = t;
    sec2.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3 mb-5"><div class="flex items-center gap-3"><div class="flex items-center gap-2.5"><h3 class="text-lg sm:text-xl font-extrabold text-white tracking-tight">${ICON[t]} ${LBL[t]}</h3><span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/5 text-purple-200 border border-purple-400/20">${tiles.length} ${o.noun || NOUN[t]}</span></div></div></div><div class="shelf-stage"><div class="shelf-items-row shelf-scroll flex items-end gap-3.5 sm:gap-4 overflow-x-auto pt-4 pb-3 px-2 min-h-[188px]"></div><div class="shelf-plank"></div></div>`;
    const row = sec2.querySelector('.shelf-items-row');
    tiles.forEach((tile, k) => {
      tile.id = tile.id || ('d' + k);
      let el;
      if (cat && typeof createShelfItemElement === 'function') el = createShelfItemElement(cat, tile).cloneNode(true);
      else { el = document.createElement('div'); el.className = 'media-front-cover'; el.innerHTML = `<img src="${esc(tile.image || '')}" class="front-cover-artwork" alt="">`; }
      el.style.cursor = 'pointer'; el.title = tile.title + (tile.note ? ' — ' + tile.note : '');
      el.addEventListener('click', () => { if (window.openContentPage) openContentPage(t, tile); });
      const img = el.querySelector('img'); if (img) img.loading = 'lazy';
      row.appendChild(el);
    });
    return sec2;
  }

  /* Zevk uyumu + istatistikleri tek pencerede (profil sayfası kalabalık olmasın) */
  function openTaste(p, box) {
    let m = document.getElementById('tf-taste-modal'); if (m) m.remove();
    m = document.createElement('div'); m.id = 'tf-taste-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(5,3,10,.8);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px';
    m.innerHTML = `<div style="width:100%;max-width:900px;max-height:92vh;display:flex;flex-direction:column;background:#0D0A14;border:1px solid rgba(168,85,247,.45);border-radius:24px;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid rgba(168,85,247,.25)"><div><div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#bef264">@${esc(p.handle)}</div><div style="font-size:18px;font-weight:800;color:#fff">Zevk Uyumu ve İstatistikler</div></div><button type="button" id="tf-taste-x" style="width:36px;height:36px;border-radius:12px;background:rgba(255,255,255,.07);color:#ddd;border:0;cursor:pointer">✕</button></div>
      <div id="tf-taste-body" style="overflow-y:auto;padding:4px 22px 22px"></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#tf-taste-body').appendChild(box);
    const close = () => m.remove();
    m.querySelector('#tf-taste-x').onclick = close; m.addEventListener('click', (e) => { if (e.target === m) close(); });
  }
  async function openFull(handle, opts) {
    opts = opts || {};
    handle = String(handle || '').replace(/^@/, '');
    if (handle === S.handle) return navigateTo('profile');
    await load();
    const p = person(handle);
    if (!p) return toast('Kullanıcı bulunamadı.');
    const me = TT().myLib().items.length ? myIx() : null, m = me ? TT().pair(me, p.ix) : null;
    const st = statsOf(p.items); const view = { col: 'all' };
    openOverlay(`${p.name} @${p.handle}`, (body) => {
      const render = () => {
        const isFriend = fstate(p.handle) === 'friends';
        const waved = (appState.wavedUsers || []).includes(p.sim ? p.id : 'h:' + p.handle);
        body.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'rounded-3xl bg-[#161122] border border-purple-500/30 p-5 sm:p-6 space-y-4';
        head.setAttribute('data-keep-anim', '1'); head.innerHTML = `<div class="flex flex-col md:flex-row gap-5 md:items-center md:justify-between"><div class="flex items-center gap-4 min-w-0"><div class="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[2px] flex-shrink-0"><div class="w-full h-full rounded-[22px] bg-[#0D0A14] flex items-center justify-center text-3xl font-black text-lime-300 brand-font overflow-hidden">${avatar(p)}</div></div>
          <div class="min-w-0 space-y-1"><h3 class="text-xl sm:text-2xl font-extrabold text-white">${esc(p.name)}${p.crew ? crewTag() : ''}</h3><p class="text-xs font-bold text-purple-300/80">@${esc(p.handle)}${p.sim ? ' • <span class="text-purple-200">Demo profil</span>' : ''}</p><p class="text-sm text-purple-100/90">${esc(p.bio || 'Henüz bir biyografi yazılmamış.')}</p>
          ${m ? `<p class="text-sm font-extrabold ${pctColor(m.overall)}">%${m.overall} zevk uyumu • ${m.shared} ortak içerik</p>` : '<p class="text-xs text-purple-300/65">Uyum hesabı için kütüphanene içerik ekle.</p>'}</div></div>
          <div class="flex flex-wrap gap-2 md:justify-end" id="fp-actions">${opts.decide ? '<div id="fp-decide" class="w-full md:w-72"></div>' : friendBtn(p)}${p.sim ? '' : `<button type="button" data-3d class="${isFriend && p.pro ? btnPri : btnOff}" title="${isFriend ? '' : '3D kütüphane yalnızca arkadaşlara açık'}">🧊 3D Kütüphane${isFriend ? '' : ' (arkadaşlara özel)'}</button>`}</div></div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${[['Toplam içerik', st.total], ['Ortalama puan', st.avg == null ? '—' : st.avg + '/100'], ['Beğenilen', st.liked], ['Koleksiyon', p.cols.length]].map(([k, v]) => `<div class="px-3 py-2.5 rounded-2xl bg-[#0D0A14]/90 border border-purple-500/25 text-center"><span class="block text-lg font-black text-white brand-font">${v}</span><span class="block text-[10px] text-purple-300/70">${k}</span></div>`).join('')}</div>`;
        body.appendChild(head);
        const curCol = view.col === 'all' ? null : p.cols.find((c) => c.id === view.col);
        const pv = Object.assign({}, p, { theme: (curCol && curCol.theme) || p.theme });
        if (curCol && curCol.avatar) { const ab = head.querySelector('.w-24 > div'); if (ab) ab.innerHTML = `<img src="${esc(curCol.avatar)}" class="w-full h-full object-cover" alt=""/>`; }
        if (window.TastifyProfile) TastifyProfile.decorate(head, pv);
        bindFriendBtns(head);
        if (window.TastifyModeration) TastifyModeration.decorate(head, p);
        { const dz = head.querySelector('#fp-decide'); if (dz) decideBox(dz, p.handle, p.name); }
        const b3 = head.querySelector('[data-3d]'); if (b3) b3.addEventListener('click', () => open3D(p));

        let host = body;   // bölümlerin ekleneceği yer (zevk bölümleri açılır pencereye gider)
        const sec = (title, sub) => { const s = document.createElement('section'); s.className = 'mt-7 space-y-3'; s.innerHTML = `<div class="flex items-center gap-2.5"><div class="w-2 h-6 rounded-full bg-gradient-to-b from-lime-400 to-purple-500"></div><h3 class="text-base sm:text-lg font-black text-white brand-font">${title}</h3>${sub ? `<span class="text-xs text-purple-300/65">${sub}</span>` : ''}</div>`; host.appendChild(s); return s; };

        // Zevk uyumu + istatistikler: profilde yer kaplamasın diye düğmeyle açılan pencerede
        const tasteBox = document.createElement('div'); host = tasteBox;
        if (m) {
          const s = sec('Zevk Uyumu', 'tür, puan ve ortak içeriklere göre');
          const g = document.createElement('div'); g.className = 'grid grid-cols-1 md:grid-cols-2 gap-3';
          g.innerHTML = TYPES.filter((t) => m.cats[t]).map((t) => { const c = m.cats[t]; return `<div class="rounded-2xl bg-[#161122] border border-purple-500/25 p-3.5 space-y-1.5"><div class="flex justify-between text-sm font-extrabold text-white"><span>${ICON[t]} %${c.score} ${LBL[t]} uyumu</span><span class="text-[11px] font-normal text-purple-300/70">${c.shared.length} ortak</span></div>${c.genres.slice(0, 4).map((x) => `<div class="flex items-center gap-2 text-[11px]"><span class="w-24 text-purple-100 truncate">${esc(x.g)}</span><div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#7C3AED] to-[#84CC16]" style="width:${x.score}%"></div></div><span class="w-9 text-right font-bold ${pctColor(x.score)}">%${x.score}</span></div>`).join('') || `<p class="text-[11px] text-purple-300/60">${c.haveG ? '' : 'Tür verisi yok: oran ortak içeriklere dayanıyor.'}</p>`}</div>`; }).join('');
          s.appendChild(g);
          // ortak beğeniler / içerikler
          const common = TYPES.flatMap((t) => (m.cats[t] ? m.cats[t].shared.map((x) => ({ t, a: x.a, b: x.b })) : []));
          if (common.length) {
            const s2 = sec('Ortak İçerikler ve Beğeniler', common.length + ' ortak');
            const grid = document.createElement('div'); grid.className = 'grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3';
            common.sort((x, y) => (y.a.l && y.b.l ? 1 : 0) - (x.a.l && x.b.l ? 1 : 0)).slice(0, 36).forEach((x) => { const tile = buildCoverTile(toTile(x.b), x.t, { shared: true }); if (x.a.l && x.b.l) { const h = document.createElement('p'); h.className = 'text-[10px] text-rose-300 font-bold'; h.textContent = '♥ İkiniz de beğendiniz'; tile.appendChild(h); } grid.appendChild(tile); });
            s2.appendChild(grid);
          }
        }
        // İstatistikler
        {
          const s = sec('Zevk İstatistikleri');
          const maxN = Math.max(1, ...st.byType.map((x) => x.n)), maxG = Math.max(1, ...st.genres.map((x) => x[1]));
          const g = document.createElement('div'); g.className = 'grid grid-cols-1 md:grid-cols-2 gap-3';
          g.innerHTML = `<div class="rounded-2xl bg-[#161122] border border-purple-500/25 p-3.5 space-y-2"><p class="text-xs font-extrabold text-white">Kategorilere göre dağılım</p>${st.byType.map((x) => `<div class="flex items-center gap-2 text-[11px]"><span class="w-16 text-purple-100">${ICON[x.t]} ${LBL[x.t]}</span><div class="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#7C3AED] to-[#84CC16]" style="width:${Math.round((x.n / maxN) * 100)}%"></div></div><span class="w-20 text-right text-purple-200">${x.n}${x.avg != null ? ' • ort. ' + x.avg : ''}</span></div>`).join('')}</div>
            <div class="rounded-2xl bg-[#161122] border border-purple-500/25 p-3.5 space-y-2"><p class="text-xs font-extrabold text-white">En çok sevdiği türler</p>${st.genres.length ? st.genres.map(([gn, c]) => `<div class="flex items-center gap-2 text-[11px]"><span class="w-24 text-purple-100 truncate">${esc(gn)}</span><div class="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#84CC16] to-[#a3e635]" style="width:${Math.round((c / maxG) * 100)}%"></div></div><span class="w-8 text-right text-purple-200">${c}</span></div>`).join('') : '<p class="text-[11px] text-purple-300/60">Tür verisi henüz hazır değil.</p>'}</div>`;
          s.appendChild(g);
        }
        host = body;
        { const ab = head.querySelector('#fp-actions'); if (ab) { const tb = document.createElement('button'); tb.type = 'button'; tb.id = 'fp-taste-btn';
          tb.className = 'px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 hover:brightness-110 cursor-pointer'; tb.textContent = m ? '🎯 Zevk Uyumu %' + m.overall : '🎯 Zevk Uyumu';
          tb.addEventListener('click', () => openTaste(p, tasteBox)); ab.prepend(tb); } }
        // Koleksiyonlar
        {
          const s = sec('Koleksiyonlar', p.cols.length + ' koleksiyon');
          const strip = document.createElement('div'); strip.className = 'flex gap-3 overflow-x-auto pb-2'; strip.id = 'fp-cols';
          p.cols.forEach((c, ci) => {
            const flat = TYPES.flatMap((t) => c.by[t] || []), on = view.col === c.id || (view.col === 'all' && ci === 0);   // Tümü kartı yok: ana kütüphane (her şey) varsayılan seçili
            const card = document.createElement('button'); card.type = 'button'; card.dataset.col = c.id;
            card.className = 'flex-shrink-0 w-44 rounded-2xl p-3 text-left border cursor-pointer transition ' + (on ? 'bg-purple-600/30 border-lime-400/70' : 'bg-[#161122] border-purple-500/30 hover:border-purple-400/60');
            card.innerHTML = `<div class="flex -space-x-3 mb-2 h-16">${flat.filter((i) => i.i).slice(0, 4).map((i) => `<img src="${esc(i.i)}" alt="" loading="lazy" class="w-11 h-16 object-cover rounded-lg border border-[#161122] bg-black/40"/>`).join('') || '<div class="w-11 h-16 rounded-lg bg-purple-500/10"></div>'}</div><p class="text-xs font-extrabold text-white truncate">${esc(c.name)}</p><p class="text-[10px] text-purple-300/70">${flat.length} içerik</p>`;
            card.addEventListener('click', () => { const ov = document.getElementById('overlay-view'), y = ov ? ov.scrollTop : 0; view.col = c.id; render(); if (ov) { ov.scrollTop = y; requestAnimationFrame(() => { ov.scrollTop = y; }); } });   // sayfa yerinde kalır, raflara inmez
            strip.appendChild(card);
          });
          s.appendChild(strip);
        }
        // Raflar
        {
          const col = view.col === 'all' ? { by: groupBy(p.items), name: 'Tüm raflar' } : p.cols.find((c) => c.id === view.col);
          const s = sec('Raflar', col ? col.name : ''); s.id = 'fp-shelves';
          // Kendi profilindeki raf tasarımının aynısı (salt okunur): bölüm kartı + kapaklar + raf çizgisi + raf rengi
          const baseShelf = ((curCol && curCol.theme) || p.theme || {}).shelf || '';
          const lumOf = (h) => { const n = parseInt(h.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
          const HX = /^#[0-9a-f]{6}$/i;
          let no = 0;
          TYPES.forEach((t) => {
            const list = (col && col.by[t]) || []; if (!list.length) return;
            const cat = (typeof findCategory === 'function' && findCategory(t)) || null;
            const smt = col && col.sm && col.sm[t]; no++;
            const sec2 = document.createElement('section'); sec2.className = 'shelf-unit rounded-3xl p-5 sm:p-6 transition mt-3'; sec2.dataset.shelf = t;
            const sc = HX.test((smt && smt.c) || '') ? smt.c : (HX.test(baseShelf) ? baseShelf : '');
            if (sc) { sec2.style.setProperty('--tf-shelf', sc); sec2.classList.add('tf-shelfc'); if (lumOf(sc) > 0.45) sec2.classList.add('tf-shelf-light'); }
            sec2.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3 mb-5"><div class="flex items-center gap-3"><span class="w-7 h-7 rounded-xl bg-purple-600/30 border border-purple-400/35 text-xs font-black text-lime-300 flex items-center justify-center">${String(no).padStart(2, '0')}</span><div class="flex items-center gap-2.5"><h3 class="text-lg sm:text-xl font-extrabold text-white tracking-tight">${smt && smt.l ? esc(smt.l) : ICON[t] + ' ' + LBL[t]}</h3><span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/5 text-purple-200 border border-purple-400/20">${list.length} ${NOUN[t]}</span></div></div></div><div class="shelf-stage"><div class="shelf-items-row shelf-scroll flex items-end gap-3.5 sm:gap-4 overflow-x-auto pt-4 pb-3 px-2 min-h-[188px]"></div><div class="shelf-plank"></div></div>`;
            const row = sec2.querySelector('.shelf-items-row'); let shown = 0;
            const more = document.createElement('button'); more.type = 'button'; more.className = btnSec + ' mt-3';
            const paint = () => {
              list.slice(shown, shown + 40).forEach((it, k) => {
                const tile = Object.assign(toTile(it), { id: 'f' + (shown + k) });
                let el;
                if (cat && typeof createShelfItemElement === 'function') { el = createShelfItemElement(cat, tile); el = el.cloneNode(true); }   // kendi tıklama davranışı (düzenleme penceresi) bu görünümde kapalı
                else { el = document.createElement('div'); el.className = 'media-front-cover'; el.innerHTML = `<img src="${esc(tile.image || '')}" class="front-cover-artwork" alt="">`; }
                el.style.cursor = 'pointer'; el.title = tile.title + (tile.rating != null ? ' • ' + tile.rating + '/100' : '');
                if (me && me.keys.has(t + '::' + (window.TastifyMeta ? TastifyMeta.norm(it.n) : it.n.toLowerCase()))) el.style.outline = '2px solid #a3e635';
                el.addEventListener('click', () => { if (window.openContentPage) openContentPage(t, tile); });
                const img = el.querySelector('img'); if (img) img.loading = 'lazy';
                row.appendChild(el);
              });
              shown = Math.min(list.length, shown + 40); more.style.display = shown >= list.length ? 'none' : ''; more.textContent = `Daha fazla göster (${list.length - shown})`;
            };
            more.addEventListener('click', paint); paint(); sec2.appendChild(more); s.appendChild(sec2);
          });
          if (!p.items.length) s.insertAdjacentHTML('beforeend', '<p class="text-xs text-purple-300/60 rounded-2xl border border-dashed border-purple-500/30 p-4">Bu kullanıcı henüz kütüphanesine içerik eklememiş.</p>');
        }
        // Aktivite
        {
          const s = sec('Son Aktiviteler'); const box = document.createElement('div'); box.className = 'space-y-2'; box.innerHTML = '<p class="text-xs text-purple-300/60">Yükleniyor…</p>'; s.appendChild(box);
          if (p.sim) box.innerHTML = '<p class="text-xs text-purple-300/60 rounded-2xl border border-dashed border-purple-500/30 p-4">Demo profillerin etkinlik geçmişi yoktur.</p>';
          else B.listActivities(200).then((acts) => {
            const mine = acts.filter((a) => a.handle === p.handle).slice(0, 8);
            box.innerHTML = mine.length ? mine.map((a) => `<div class="flex items-center gap-3 rounded-2xl bg-[#161122] border border-purple-500/25 p-2.5" data-act="${esc(a.verb)}">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy" class="w-10 h-14 object-cover rounded-lg bg-black/40"/>` : '<div class="w-10 h-14 rounded-lg bg-purple-500/10"></div>'}<div class="min-w-0 text-xs"><p class="text-white font-bold truncate">${esc(a.title || '')}</p><p class="text-purple-200/70">${a.verb === 'imported' ? esc((a.count || '') + ' içerik içe aktardı') : esc(VERB[a.verb] || a.verb)}${a.rating != null && a.verb !== 'imported' ? ' • ' + a.rating + '/100' : ''} • ${esc(agoTxt(a.at))}</p></div></div>`).join('') : '<p class="text-xs text-purple-300/60 rounded-2xl border border-dashed border-purple-500/30 p-4">Henüz etkinlik yok.</p>';
            box.querySelectorAll('[data-act]').forEach((row, k) => { const a = mine[k]; if (!a || a.verb === 'imported' || !a.title) return; row.style.cursor = 'pointer'; row.addEventListener('click', () => { if (window.openContentPage) openContentPage(a.type, { id: 'a' + k, title: a.title, subtitle: a.subtitle || '', image: a.image || '', rating: a.rating }); }); });
          }).catch(() => { box.innerHTML = '<p class="text-xs text-purple-300/60">Etkinlikler alınamadı.</p>'; });
        }
        // Ortak keşif fırsatları
        if (m && TT().discover) {
          const s = sec('Ortak Keşif Fırsatları', 'ikinizin de henüz eklemediği'); const d = document.createElement('div'); d.className = 'space-y-5'; s.appendChild(d);
          (async () => {
            for (const t of TYPES.filter((x) => m.cats[x])) {
              const w = document.createElement('div'); w.innerHTML = `<p class="text-sm font-extrabold text-white mb-2">${ICON[t]} ${LBL[t]}</p><div class="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3"><p class="col-span-full text-xs text-purple-300/60">Aranıyor…</p></div>`; d.appendChild(w);
              const g = w.querySelector('div'); let items = []; try { items = await TT().discover(me, p.ix, t, 6); } catch (e) {}
              if (!items.length) { g.innerHTML = '<p class="col-span-full text-xs text-purple-300/60">Şu an ortak bir fırsat bulunamadı.</p>'; continue; }
              w.replaceWith(shelfUnit(t, items.map((it) => ({ title: it.n, subtitle: it.s, image: it.i, rating: it.r, note: it.reason })), { noun: 'öneri' }));
            }
          })();
        }
      };
      render();
      window.__fpRerender = render;
    });
  }
  const agoTxt = (t) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? 'az önce' : s < 3600 ? Math.round(s / 60) + ' dk önce' : s < 86400 ? Math.round(s / 3600) + ' sa önce' : Math.round(s / 86400) + ' gün önce'; };

  /* ======================= yönlendirme / entegrasyon ======================= */
  function refreshActive() {
    updateBadge();
    if (typeof currentRoute !== 'undefined') {
      if (currentRoute === 'friends') renderFriends();
      if (currentRoute === 'location' && EM.tab === 'app') renderApp();
    }
    const ov = $('overlay-view'); if (ov && !ov.classList.contains('hidden') && window.__fpRerender) window.__fpRerender();
  }
  const origNav = window.navigateTo;
  window.navigateTo = function (route) {
    const prev = typeof currentRoute !== 'undefined' ? currentRoute : null;
    const r = origNav.apply(this, arguments);
    if (route === 'location') { if (prev !== 'location') EM.tab = 'app'; setTab(EM.tab); }
    if (route === 'friends') {
      renderFriends();
      document.querySelectorAll('.nav-tab-btn').forEach((btn) => { if (btn.getAttribute('data-nav') === 'profile') { btn.classList.remove('text-purple-300/70'); btn.classList.add('text-lime-300'); } });
    }
    return r;
  };
  // Arkadaşlar: profildeki koleksiyon kutularının yanında
  function addFriendsPill() {
    const strip = $('collections-strip'); if (!strip || $('tf-friends-pill')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'tf-friends-pill';
    b.className = 'inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#0D0A14]/90 hover:bg-purple-900/30 text-lime-300 border border-lime-400/40 transition cursor-pointer text-xs font-extrabold';
    b.innerHTML = '<span>👥 Arkadaşlar</span><span id="friends-badge" class="hidden px-2 py-0.5 rounded-full text-[10px] font-black bg-lime-400 text-slate-950"></span>';
    b.addEventListener('click', () => navigateTo('friends'));
    strip.appendChild(b); updateBadge();
  }
  const origRPV = window.renderProfileView;
  window.renderProfileView = function () { const r = origRPV.apply(this, arguments); try { addFriendsPill(); } catch (e) {} return r; };
  const origRL = window.renderLocationView;
  window.renderLocationView = function () { const r = origRL.apply(this, arguments); syncCrossing(); return r; };
  window.openUserProfileByHandle = function (h) { return openFull(h); };
  window.openUserProfile = function (id, opts) { const u = (typeof APP_USERS !== 'undefined' ? APP_USERS : []).find((x) => x.id === id); return openFull(u ? u.handle : id, opts); };

  // Konum radarı + eski ana sayfa eşleşmeleri: tür/puan tabanlı zevk motorunu kullan.
  // (Eski formül ortak/√(benim×onun) idi: 1000 içerikli bir kütüphanede uyum hep %10'un altına düşüyordu.)
  window.computeUserMatches = function (mineLib) {
    if (!mineLib || !mineLib.size) return [];
    const me = myIx();
    return sims().map((sm) => {
      const m = TT().pair(me, sm.ix); if (!m) return null;
      const user = (typeof APP_USERS !== 'undefined' ? APP_USERS : []).find((u) => u.id === sm.id); if (!user) return null;
      const common = TYPES.flatMap((t) => (m.cats[t] ? m.cats[t].shared : [])).sort((a, b) => ((b.a.l && b.b.l ? 2 : 0) + (b.b.r || 0) / 100) - ((a.a.l && a.b.l ? 2 : 0) + (a.b.r || 0) / 100));
      return { user, shared: common.slice(0, 6).map((x) => ({ title: x.a.n, type: x.a.t })), sharedTotal: m.shared, sim: m.overall / 100, pct: Math.min(100, Math.max(1, m.overall)) };
    }).filter((x) => x && x.sharedTotal > 0).sort((a, b) => b.pct - a.pct);
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('em-tab-app').addEventListener('click', () => setTab('app'));
    $('em-tab-loc').addEventListener('click', () => setTab('loc'));
    $('btn-hide-crossing').addEventListener('click', async () => {
      appState.radarSettings.hideCrossing = !appState.radarSettings.hideCrossing;
      await savePersistentState(appState, true); syncCrossing(); renderLocationView();
      if (SOC()) SOC().publishLib(); // gizlilik tercihi karşı tarafa hemen yansısın
      toast(appState.radarSettings.hideCrossing ? 'Yolunun kesiştiği yer ve zaman artık kimseye gösterilmeyecek.' : 'Yol kesişimi bilgisi yeniden gösterilebilir.');
    });
    setTab('app');
    const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { clearInterval(iv); load().then(updateBadge); } }, 200);
    setInterval(() => { if (document.visibilityState === 'visible') load(true).then(() => { if (typeof currentRoute !== 'undefined' && currentRoute === 'friends') renderFriends(); }); }, 60000);
  });
  window.addEventListener('tastify:library-published', () => { D.at = 0; });

  window.TastifyPeople = { openFull, open3D, load, person, fstate, setTab, renderApp, renderFriends, crossingHidden, sims, state: EM };
})();
