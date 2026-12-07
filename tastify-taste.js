/* Tastify zevk eşleşmesi: kategori başına tür tabanlı uyum + ortak keşif fırsatları.
   Veri: kullanıcıların gerçek (herkese açık özet) kütüphaneleri. Rastgele/sahte oran yok. */
(function () {
  'use strict';
  const B = window.TastifyBackend, SOC = () => window.TastifySocial;
  const TYPES = ['movies', 'series', 'comics', 'music', 'games'];
  const LBL = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Müzik', games: 'Oyun' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = (t) => (window.TastifyMeta ? TastifyMeta.norm(t) : String(t).toLowerCase());
  const S = { others: [], users: [], loadedAt: 0, loading: null };

  /* ---------- kütüphane yardımcıları ---------- */
  function myLib() {
    const map = new Map();
    appState.collections.forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => {
      const t = typeOf(cat), k = t + '::' + nk(it.title);
      if (!map.has(k)) map.set(k, { t, n: it.title, s: it.subtitle || '', r: it.rating, l: it.liked ? 1 : 0, g: it.genres || [], y: it.year || '', i: it.image && !it.image.startsWith('data:') ? it.image : '', alt: it.altTitle || '' });
    })));
    return { handle: S.me, items: [...map.values()] };
  }
  function index(lib) {
    const by = {}; TYPES.forEach((t) => { by[t] = []; });
    const keys = new Set();
    lib.items.forEach((it) => { if (by[it.t]) { by[it.t].push(it); keys.add(it.t + '::' + nk(it.n)); if (it.alt) keys.add(it.t + '::' + nk(it.alt)); } });
    return { by, keys, handle: lib.handle };
  }
  const has = (ix, t, title) => ix.keys.has(t + '::' + nk(title));

  /* ---------- skor ---------- */
  const w = (it) => Math.max(0.2, 1 + (it.r != null && it.r >= 80 ? 1 : 0) + (it.r != null && it.r < 40 ? -0.6 : 0) + (it.l ? 1 : 0));
  function genreVec(items) {
    const v = new Map(); let tot = 0; const rat = new Map();
    items.forEach((it) => (it.g || []).forEach((g) => {
      v.set(g, (v.get(g) || 0) + w(it)); tot += w(it);
      if (it.r != null) { const a = rat.get(g) || [0, 0]; a[0] += it.r; a[1]++; rat.set(g, a); }
    }));
    const p = new Map(); v.forEach((x, g) => p.set(g, x / (tot || 1)));
    return { p, rat, n: items.filter((i) => (i.g || []).length).length };
  }
  const cosine = (a, b) => { let d = 0, na = 0, nb = 0; a.forEach((x, g) => { na += x * x; if (b.has(g)) d += x * b.get(g); }); b.forEach((x) => { nb += x * x; }); return na && nb ? d / Math.sqrt(na * nb) : 0; };

  function catScore(A, Bx, type) {
    const a = A.by[type], b = Bx.by[type];
    if (!a.length || !b.length) return null;
    const ga = genreVec(a), gb = genreVec(b);
    const bMap = new Map(); b.forEach((it) => { bMap.set(nk(it.n), it); if (it.alt) bMap.set(nk(it.alt), it); });
    const shared = [];
    a.forEach((it) => { const o = bMap.get(nk(it.n)) || (it.alt && bMap.get(nk(it.alt))); if (o) shared.push({ a: it, b: o }); });
    const comp = []; // [değer 0..1, ağırlık]
    const haveG = ga.n >= 1 && gb.n >= 1;
    const G = haveG ? cosine(ga.p, gb.p) : null;
    if (G != null) comp.push([G, 0.55]);
    const rp = shared.filter((s) => s.a.r != null && s.b.r != null);
    if (rp.length) comp.push([rp.reduce((x, s) => x + (1 - Math.abs(s.a.r - s.b.r) / 100), 0) / rp.length, 0.2]);
    comp.push([Math.min(1, shared.length / Math.max(3, 0.1 * Math.min(a.length, b.length))), 0.15]);
    if (shared.length) comp.push([shared.filter((s) => !!s.a.l === !!s.b.l).length / shared.length, 0.1]);
    const wsum = comp.reduce((x, c) => x + c[1], 0);
    let raw = comp.reduce((x, c) => x + c[0] * c[1], 0) / wsum;
    if (G == null) raw *= 0.6; // tür verisi yoksa yalnızca ortak içeriklere dayanır → ihtiyatlı
    const conf = Math.min(1, Math.min(a.length, b.length) / 10);
    const genres = [];
    ga.p.forEach((pa, g) => {
      if (!gb.p.has(g)) return;
      const pb = gb.p.get(g), prox = Math.sqrt(Math.min(pa, pb) / Math.max(pa, pb));
      const ra = ga.rat.get(g), rb = gb.rat.get(g);
      const cl = ra && rb ? 1 - Math.abs(ra[0] / ra[1] - rb[0] / rb[1]) / 100 : prox;
      genres.push({ g, score: Math.round(100 * (0.6 * prox + 0.4 * cl)), weight: pa + pb });
    });
    genres.sort((x, y) => y.weight - x.weight);
    return { score: Math.round(100 * raw * (0.6 + 0.4 * conf)), nA: a.length, nB: b.length, shared, genres: genres.slice(0, 6), haveG, lowData: Math.min(a.length, b.length) < 5, topA: [...ga.p].sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]), topB: [...gb.p].sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]) };
  }
  function pair(A, Bx) {
    const cats = {}; let ws = 0, acc = 0;
    TYPES.forEach((t) => { const c = catScore(A, Bx, t); if (c) { cats[t] = c; const wt = Math.sqrt(Math.min(c.nA, c.nB)); ws += wt; acc += wt * c.score; } });
    if (!ws) return null;
    const dist = (ix) => { const m = new Map(); TYPES.forEach((t) => m.set(t, ix.by[t].length)); return m; };
    const interest = cosine(dist(A), dist(Bx));
    const overall = Math.round(0.8 * (acc / ws) + 0.2 * 100 * interest);
    const best = Object.keys(cats).sort((x, y) => cats[y].score * Math.min(1, cats[y].shared.length + 1) - cats[x].score * Math.min(1, cats[x].shared.length + 1))[0];
    return { overall, cats, best, shared: Object.values(cats).reduce((x, c) => x + c.shared.length, 0) };
  }

  /* ---------- veri yükleme ---------- */
  async function load(force) {
    if (S.loading) return S.loading;
    if (!force && Date.now() - S.loadedAt < 15000) return;
    S.loading = (async () => {
      try {
        S.me = (window.TASTIFY_SESSION || {}).handle;
        const [libs, users] = await Promise.all([B.listLibraries(), B.listUsers()]);
        S.users = users;
        S.others = libs.filter((l) => l.handle !== S.me).map((l) => { const lib = l.lib || {}; const ix = index({ handle: l.handle, items: lib.items || [] }); ix.at = l.at; ix.user = users.find((u) => u.handle === l.handle) || { handle: l.handle, name: l.handle }; return ix; });
        S.loadedAt = Date.now();
      } catch (e) { console.warn('eşleşme verisi alınamadı', e); } finally { S.loading = null; }
    })();
    return S.loading;
  }
  function compute() {
    const me = index(myLib());
    const res = S.others.map((o) => ({ user: o.user, ix: o, m: pair(me, o) })).filter((x) => x.m).sort((a, b) => b.m.overall - a.m.overall);
    return { me, res };
  }
  const cache = { sig: '', val: null };
  function results() {
    const sig = appState.collections.map((c) => countCollectionItems(c)).join(',') + '|' + S.loadedAt + '|' + JSON.stringify(appState.collections.map((c) => Object.keys(c.shelves).map((k) => (c.shelves[k] || []).filter((i) => i.genres && i.genres.length).length)));
    if (cache.sig !== sig) { cache.sig = sig; cache.val = compute(); }
    return cache.val;
  }

  /* ---------- keşif fırsatları ---------- */
  const dcache = new Map();
  async function jget(url) { const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
  async function catalogFor(type, genres) {
    const key = type + '|' + genres.join(',');
    const hit = dcache.get(key); if (hit && Date.now() - hit.at < 12 * 3600e3) return hit.v;
    let out = [];
    try {
      const K = (window.TASTIFY_CONFIG || {}).tmdbKey;
      if (type === 'movies' || type === 'series') {
        const map = type === 'series' ? TastifyMeta.TV_G : TastifyMeta.MOVIE_G;
        const ids = []; genres.slice(0, 2).forEach((g) => { const id = Object.keys(map).find((k) => map[k].length === 1 && map[k][0] === g) || Object.keys(map).find((k) => map[k].includes(g)); if (id) ids.push(id); });
        const kind = type === 'series' ? 'tv' : 'movie';
        const q = `https://api.themoviedb.org/3/discover/${kind}?api_key=${K}&language=tr-TR&sort_by=vote_average.desc&vote_count.gte=${type === 'series' ? 800 : 2500}${ids.length ? '&with_genres=' + ids.join(',') : ''}`;
        const pages = await Promise.all([1, 2].map((p) => jget(q + '&page=' + p).catch(() => ({ results: [] }))));
        out = pages.flatMap((p) => p.results || []).filter((m) => m.poster_path).map((m) => ({ t: type, n: m.title || m.name, s: ((m.release_date || m.first_air_date || '').slice(0, 4)) + ' • ' + (type === 'series' ? 'Dizi' : 'Film'), r: Math.round(m.vote_average * 10), i: 'https://image.tmdb.org/t/p/w500' + m.poster_path, pop: m.vote_average * Math.log10(2 + (m.vote_count || 0)) }));
      } else if (type === 'comics') {
        const subj = (genres[0] || 'fiction').toLowerCase().replace(/ /g, '_').replace('bilim_kurgu', 'science_fiction').replace('fantastik', 'fantasy').replace('gizem', 'mystery').replace('korku', 'horror').replace('romantik', 'romance').replace('tarih', 'history');
        const d = await jget(`https://openlibrary.org/subjects/${encodeURIComponent(subj)}.json?limit=40`);
        out = (d.works || []).filter((w) => w.cover_id).map((w) => ({ t: type, n: w.title, s: ((w.authors || [])[0] || {}).name || '', r: null, i: `https://covers.openlibrary.org/b/id/${w.cover_id}-L.jpg`, pop: (w.edition_count || 1) }));
      } else if (type === 'music') {
        const d = await jget(`https://itunes.apple.com/search?term=${encodeURIComponent(genres[0] || 'top albums')}&entity=album&limit=40`);
        out = (d.results || []).map((a) => ({ t: type, n: a.collectionName, s: a.artistName + ' • ' + (a.releaseDate || '').slice(0, 4), r: null, i: (a.artworkUrl100 || '').replace('100x100bb', '600x600bb'), pop: 1 }));
      } else if (type === 'games') {
        const d = await jget('https://www.cheapshark.com/api/1.0/deals?storeID=1&sortBy=Metacritic&pageSize=40');
        out = (d || []).map((g) => ({ t: type, n: g.title, s: 'Metacritic ' + g.metacriticScore, r: parseInt(g.metacriticScore) || null, i: `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.steamAppID}/library_600x900.jpg`, pop: parseInt(g.metacriticScore) || 1 }));
      }
    } catch (e) { out = []; }
    dcache.set(key, { at: Date.now(), v: out });
    return out;
  }
  // me + other için: ikisinin de kütüphanesinde olmayan ortak keşifler
  async function discover(me, other, type, limit) {
    const m = pair(me, other); const c = m && m.cats[type];
    const topShared = c ? c.genres.slice().sort((a, b) => b.score * b.weight - a.score * a.weight).map((x) => x.g).slice(0, 2) : [];
    const picked = [], seen = new Set();
    const add = (it, reason, src) => { const k = nk(it.n); if (seen.has(k) || has(me, type, it.n) || has(other, type, it.n)) return; seen.add(k); picked.push(Object.assign({}, it, { reason, src })); };
    // 1) üçüncü kullanıcıların kütüphanesinden
    let nSoc = 0;
    S.others.filter((o) => o.handle !== other.handle).forEach((o) => o.by[type].forEach((it) => {
      if (nSoc >= 3) return;
      const fits = !topShared.length || !(it.g || []).length || (it.g || []).some((g) => topShared.includes(g));
      if (fits && (it.r == null || it.r >= 70 || it.l)) { const before = picked.length; add(it, `@${o.handle} kütüphanesinde${it.r != null ? ' (' + it.r + ' puan)' : ''}`, 'social'); if (picked.length > before) nSoc++; }
    }));
    // 2) katalogdan: ortak türlerde yüksek puanlı
    const cat = await catalogFor(type, topShared);
    cat.sort((a, b) => (b.pop || 0) - (a.pop || 0)).forEach((it) => add(it, topShared.length ? `İkiniz de ${topShared.join(' ve ')} ${type === 'music' ? 'dinliyorsunuz' : 'seviyorsunuz'}` : 'Yüksek puanlı ve popüler', 'catalog'));
    return picked.slice(0, limit || 8);
  }

  /* ---------- Arayüz: ana sayfa ---------- */
  const pctColor = (p) => (p >= 75 ? 'text-lime-300' : p >= 50 ? 'text-purple-200' : 'text-purple-300/70');
  const avatarOf = (u) => (u.avatar ? `<img src="${esc(u.avatar)}" class="w-full h-full object-cover"/>` : esc((SOC() ? SOC().initials(u.name) : '?')));
  window.renderHomeMatches = function () {
    const box = document.getElementById('home-matches-list'); if (!box) return;
    load().then(() => paintMatches());
    paintMatches();
  };
  function paintMatches() {
    const box = document.getElementById('home-matches-list'); if (!box) return;
    const mine = myLib();
    if (!mine.items.length) { box.innerHTML = '<div class="col-span-full rounded-3xl border border-dashed border-purple-500/40 p-6 text-center text-sm text-purple-100">Eşleşmeler kütüphanene göre hesaplanır. Birkaç içerik eklediğinde burada gerçek uyum oranları görünecek.</div>'; return; }
    const { res } = results();
    if (!res.length) { box.innerHTML = '<div class="col-span-full rounded-3xl border border-dashed border-purple-500/40 p-6 text-center text-sm text-purple-100">Henüz karşılaştırılabilecek bir kullanıcı yok. Diğer hesaplar kütüphanelerine içerik ekleyince burada eşleşirsin.</div>'; return; }
    box.innerHTML = '';
    res.forEach(({ user, ix, m }) => {
      const best = m.cats[m.best];
      const el = document.createElement('div');
      el.className = 'rounded-3xl bg-[#161122] border border-purple-500/30 hover:border-lime-400/60 p-4 space-y-3 transition cursor-pointer';
      el.dataset.match = user.handle;
      const bars = TYPES.filter((t) => m.cats[t]).map((t) => `<div class="flex items-center gap-2 text-[10px]"><span class="w-12 text-purple-300/80">${LBL[t]}</span><div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#7C3AED] to-[#84CC16]" style="width:${m.cats[t].score}%"></div></div><span class="w-8 text-right font-bold ${pctColor(m.cats[t].score)}">%${m.cats[t].score}</span></div>`).join('');
      el.innerHTML = `<div class="flex items-center gap-3"><div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[2px] flex-shrink-0"><div class="w-full h-full rounded-[14px] bg-[#0D0A14] flex items-center justify-center text-sm font-black text-lime-300 overflow-hidden">${avatarOf(user)}</div></div>
        <div class="min-w-0 flex-1"><p class="text-sm font-extrabold text-white truncate">${esc(user.name)} <span class="text-[11px] font-normal text-purple-300/70">@${esc(user.handle)}</span>${user.crew && SOC() ? SOC().crewTag : ''}</p>
        <p class="text-[11px] text-purple-200/70">${m.shared} ortak içerik</p></div>
        <div class="text-right"><div class="text-2xl font-black ${pctColor(m.overall)} brand-font">%${m.overall}</div><div class="text-[10px] text-purple-300/70">genel uyum</div></div></div>
        <div class="rounded-2xl bg-[#0D0A14]/80 border border-purple-500/20 p-3 space-y-2"><div class="text-xs font-extrabold text-white">%${best.score} ${LBL[m.best]} Uyumu${best.lowData ? ' <span class="text-[10px] font-normal text-amber-200">(az veri)</span>' : ''}</div>
          <div class="space-y-1">${best.genres.slice(0, 4).map((g) => `<div class="flex justify-between text-[11px]"><span class="text-purple-100">${esc(g.g)}</span><span class="font-bold ${pctColor(g.score)}">%${g.score}</span></div>`).join('') || '<div class="text-[11px] text-purple-300/60">Tür verisi hazırlanıyor…</div>'}</div></div>
        <div class="space-y-1">${bars}</div><button type="button" class="w-full py-2 rounded-xl text-[11px] font-extrabold bg-lime-400/15 text-lime-300 border border-lime-400/40 hover:bg-lime-400 hover:text-slate-950 transition">Detay ve ortak keşifler →</button>`;
      el.addEventListener('click', () => openDetail(user.handle));
      box.appendChild(el);
    });
  }

  /* ---------- Öneriler (kütüphaneme göre, yalnızca bende olmayanlar) ---------- */
  // Öneri adaylarını hesaplar: önce uyumlu kullanıcıların kütüphanelerinden, azsa katalogdan.
  async function recList(max, onlyType) {
    const mine = myLib();
    if (!mine.items.length) return { empty: 'mine', list: [] };
    const { me, res: real } = results();
    // demo profiller (DEMO etiketli) de aday havuzuna girer: gerçek hesap az olduğunda öneri sayısı yetersiz kalıyordu
    let demo = [];
    try { if (window.TastifyPeople && TastifyPeople.sims) demo = TastifyPeople.sims().map((sm) => ({ user: { handle: sm.handle, name: sm.name, demo: true }, ix: sm.ix, m: pair(me, sm.ix) })).filter((x) => x.m); } catch (e) {}
    const res = real.concat(demo);
    const cand = new Map();
    res.forEach(({ user, ix, m }) => TYPES.forEach((t) => { if (onlyType && t !== onlyType) return; ix.by[t].forEach((it) => {
      if (has(me, t, it.n)) return;
      const cs = m.cats[t] ? m.cats[t].score : m.overall * 0.5;
      const aff = it.r != null ? it.r / 100 : it.l ? 0.9 : 0.55;
      const k = t + '::' + nk(it.n); let c = cand.get(k);
      if (!c) { c = { it, t, score: 0, owners: [] }; cand.set(k, c); }
      c.score += (cs / 100) * aff; c.owners.push({ user, cs, r: it.r });
    }); }));
    let list = [...cand.values()].sort((a, b) => b.score - a.score);
    // dengeli liste: tek tür baskın olmasın (kategori seçilmediyse her türden sırayla al)
    if (!onlyType) {
      const per = {}; TYPES.forEach((t) => { per[t] = list.filter((x) => x.t === t); });
      const out = []; let i = 0;
      while (out.length < max && TYPES.some((t) => per[t][i])) { TYPES.forEach((t) => { if (per[t][i] && out.length < max) out.push(per[t][i]); }); i++; }
      list = out.sort((a, b) => b.score - a.score);
    } else list = list.slice(0, max);
    const want = onlyType ? Math.min(max, 40) : Math.min(max, 40);
    if (list.length < want) { // sosyal veri azsa: kendi baskın türlerime göre katalogdan
      for (const t of (onlyType ? [onlyType] : TYPES)) {
        const mi = me.by[t]; if (!mi.length) continue;
        const gv = genreVec(mi); const top = [...gv.p].sort((x, y) => y[1] - x[1]).slice(0, 2).map((x) => x[0]);
        if (!top.length) continue;
        (await catalogFor(t, top)).sort((a, b) => (b.pop || 0) - (a.pop || 0)).filter((c) => !has(me, t, c.n)).slice(0, onlyType ? 30 : 8).forEach((c) => { if (!list.some((x) => x.t === t && nk(x.it.n) === nk(c.n))) list.push({ it: c, t, score: 0, owners: [], reason: `${top.join(' / ')} türlerini sevdiğin için` }); });
      }
    }
    return { empty: list.length ? null : 'none', list: list.slice(0, max), me };
  }
  const recWhy = (rec) => {
    const top = rec.owners.slice().sort((a, b) => b.cs - a.cs)[0];
    return top ? `${top.user.demo ? 'DEMO ' : ''}@${top.user.handle} (%${Math.round(top.cs)} uyum) kütüphanesinde${top.r != null ? ' • ' + top.r + ' puan' : ''}${rec.owners.length > 1 ? ` ve ${rec.owners.length - 1} kişi daha` : ''}` : (rec.reason || '');
  };
  const skeleton = (container) => { container.innerHTML = Array.from({ length: 4 }, () => '<div class="w-72 sm:w-80 h-36 flex-shrink-0 rounded-3xl bg-[#161122] border border-purple-500/20 animate-pulse flex items-center justify-center text-[11px] text-purple-300/50">Öneriler hazırlanıyor…</div>').join(''); };
  window.renderHomeRecommendations = function (container) {
    skeleton(container);                      // veri gelmeden yarım/varsayılan liste gösterme
    let token = 0;
    const paint = async () => {
      const my = ++token;
      const empty = (msg) => { container.innerHTML = ''; const e = document.createElement('div'); e.className = 'w-full rounded-3xl bg-[#161122] border border-dashed border-purple-500/40 p-6 text-center space-y-3'; e.innerHTML = `<p class="text-sm font-bold text-white">${msg}</p><button type="button" class="px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">Arayıp Kütüphaneme Ekle</button>`; e.querySelector('button').addEventListener('click', () => navigateTo('search')); container.appendChild(e); };
      const r = await recList(24);
      if (my !== token) return;
      if (r.empty === 'mine') return empty('Önerilerin kütüphanene göre oluşur. Birkaç film, dizi, kitap, müzik veya oyun eklediğinde burada sana özel bir liste görünecek.');
      if (r.empty) return empty('Şimdilik kütüphanende olmayan bir öneri bulunamadı. İçerik ekledikçe liste güncellenir.');
      container.innerHTML = '';
      r.list.forEach((rec) => {
        const item = { category: rec.t, title: rec.it.n, subtitle: rec.it.s, image: rec.it.i, rating: rec.it.r };
        const why = recWhy(rec);
        const card = document.createElement('div');
        card.dataset.coverType = rec.t; card.dataset.coverSub = item.subtitle || '';
        card.className = 'w-72 sm:w-80 flex-shrink-0 rounded-3xl bg-[#161122] border border-purple-500/30 hover:border-lime-400/60 p-4 flex gap-3.5 transition shadow-xl';
        card.innerHTML = `<img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" decoding="async" class="w-20 h-28 object-cover rounded-2xl border border-white/15 flex-shrink-0 bg-black/50"/>
          <div class="flex-1 min-w-0 flex flex-col justify-between"><div><span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-purple-600/35 text-purple-200">${LBL[rec.t]}</span>
          <h3 class="text-sm font-extrabold text-white line-clamp-1 mt-1">${esc(item.title)}</h3><p class="text-[11px] text-purple-200/70 line-clamp-1">${esc(item.subtitle)}</p><p class="text-[10px] text-purple-300/65 line-clamp-2 mt-1">${esc(why)}</p></div>
          <div class="mt-2 flex gap-1.5">
          <button type="button" class="btn-rec-list flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-purple-600/30 text-purple-100 border border-purple-400/30 hover:bg-purple-600/50 transition cursor-pointer">☰ Liste</button></div></div>`;
        card.querySelector('.btn-rec-list').addEventListener('click', (e) => { e.stopPropagation(); openListModal(item.category, item); });
        card.style.cursor = 'pointer'; card.addEventListener('click', (e) => { if (!e.target.closest('button')) openContentPage(item.category, item); });
        container.appendChild(card);
      });
    };
    load().then(paint);
    // tür verileri tamamlanınca (arka plan zenginleştirme) bir kez daha yenile
    const again = () => { if (container.isConnected) paint(); else window.removeEventListener('tastify:enriched', again); };
    window.addEventListener('tastify:enriched', again);
  };

  /* ---------- Önerilerin tamamı: kategori seçmeli ekran ---------- */
  let recCat = 'all';
  window.openAllRecommendations = function (startCat) {
    recCat = startCat || 'all';
    openOverlay('Sana Özel Öneriler', (body) => {
      const chips = document.createElement('div'); chips.className = 'flex flex-wrap gap-2 mb-4'; chips.id = 'rec-all-chips';
      const info = document.createElement('p'); info.className = 'text-xs text-purple-200/70 mb-3'; info.id = 'rec-all-info';
      const grid = document.createElement('div'); grid.id = 'rec-all-grid'; grid.className = 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3';
      body.appendChild(chips); body.appendChild(info); body.appendChild(grid);
      const defs = [['all', 'Hepsi']].concat(TYPES.map((t) => [t, LBL[t]]));
      let token = 0;
      const draw = async () => {
        chips.innerHTML = '';
        defs.forEach(([id, label]) => {
          const b = document.createElement('button'); b.type = 'button'; b.dataset.recCat = id;
          b.className = 'px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ' + (recCat === id ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-white/5 text-purple-100 border-purple-400/30 hover:border-lime-400/60');
          b.textContent = label; b.addEventListener('click', () => { recCat = id; draw(); });
          chips.appendChild(b);
        });
        const my = ++token;
        grid.innerHTML = ''; info.textContent = 'Öneriler hazırlanıyor…';
        await load();
        const r = await recList(recCat === 'all' ? 120 : 60, recCat === 'all' ? null : recCat);
        if (my !== token) return;
        if (r.empty) { info.textContent = r.empty === 'mine' ? 'Öneriler için önce kütüphanene birkaç içerik ekle.' : `Bu kategoride şu an yeni öneri bulunamadı.`; return; }
        info.textContent = `${r.list.length} öneri${recCat === 'all' ? '' : ' • ' + LBL[recCat]}`;
        r.list.forEach((rec) => {
          const tile = buildCoverTile({ title: rec.it.n, subtitle: rec.it.s, image: rec.it.i, rating: rec.it.r }, rec.t, {});
          const w = document.createElement('p'); w.className = 'text-[9px] text-lime-300/80 line-clamp-2'; w.textContent = recWhy(rec); tile.appendChild(w);
          grid.appendChild(tile);
        });
      };
      draw();
    });
  };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#btn-rec-all'); if (b) window.openAllRecommendations('all'); });

  /* ---------- Detay ekranı: kategori uyumları, türler, keşif fırsatları ---------- */
  async function openDetail(handle) {
    await load();
    const { me, res } = results();
    const r = res.find((x) => x.user.handle === handle); if (!r) return;
    openOverlay(`${r.user.name} @${handle} • Uyum`, (body) => {
      const m = r.m;
      const head = document.createElement('div');
      head.className = 'rounded-3xl bg-[#161122] border border-purple-500/30 p-5 space-y-4';
      head.innerHTML = `<div class="flex items-center justify-between gap-3"><div><div class="text-3xl font-black ${pctColor(m.overall)} brand-font">%${m.overall} genel uyum</div><p class="text-xs text-purple-200/75">${m.shared} ortak içerik • tür, puan ve ilgi alanlarına göre hesaplandı</p></div>
        <button type="button" id="tf-open-prof" class="px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950">Profili Aç</button></div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${TYPES.filter((t) => m.cats[t]).map((t) => { const c = m.cats[t]; return `<div class="rounded-2xl bg-[#0D0A14]/80 border border-purple-500/20 p-3 space-y-1.5"><div class="flex justify-between text-sm font-extrabold text-white"><span>%${c.score} ${LBL[t]} Uyumu</span><span class="text-[11px] font-normal text-purple-300/70">${c.nA} / ${c.nB} • ${c.shared.length} ortak</span></div>${c.genres.map((g) => `<div class="flex items-center gap-2 text-[11px]"><span class="w-24 text-purple-100 truncate">${esc(g.g)}</span><div class="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full bg-gradient-to-r from-[#7C3AED] to-[#84CC16]" style="width:${g.score}%"></div></div><span class="w-9 text-right font-bold ${pctColor(g.score)}">%${g.score}</span></div>`).join('') || `<p class="text-[11px] text-purple-300/60">${c.haveG ? '' : 'Tür verisi yok: oran yalnızca ortak içeriklere dayanıyor.'}</p>`}</div>`; }).join('')}</div>`;
      body.appendChild(head);
      head.querySelector('#tf-open-prof').addEventListener('click', () => openUserProfileByHandle('@' + handle));
      const disc = document.createElement('div'); disc.className = 'mt-6 space-y-6'; body.appendChild(disc);
      (async () => {
        for (const t of TYPES.filter((x) => m.cats[x])) {
          const sec = document.createElement('section'); sec.className = 'space-y-3';
          sec.innerHTML = `<div class="flex items-center gap-2.5"><div class="w-2 h-6 rounded-full bg-gradient-to-b from-lime-400 to-purple-500"></div><h3 class="text-base font-extrabold text-white">Ortak ${LBL[t]} Keşif Fırsatları</h3><span class="text-[11px] text-purple-300/65">ikinizin de henüz eklemediği</span></div><div class="tf-grid grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3"><p class="col-span-full text-xs text-purple-300/60">Aranıyor…</p></div>`;
          disc.appendChild(sec);
          const grid = sec.querySelector('.tf-grid');
          let items = []; try { items = await discover(me, r.ix, t, 6); } catch (e) {}
          grid.innerHTML = '';
          if (!items.length) { grid.innerHTML = '<p class="col-span-full text-xs text-purple-300/60">Şu an ortak bir fırsat bulunamadı (katalog bağlantısı yok ya da ikinizin de listesinde).</p>'; continue; }
          items.forEach((it) => { const tile = buildCoverTile({ title: it.n, subtitle: it.s, image: it.i, rating: it.r }, t, {}); const why = document.createElement('p'); why.className = 'text-[9px] text-lime-300/80 line-clamp-2'; why.textContent = it.reason; tile.appendChild(why); grid.appendChild(tile); });
        }
      })();
    });
  }

  /* ---------- Gerçek kullanıcı profili ---------- */
  const origByHandle = window.openUserProfileByHandle;
  window.openUserProfileByHandle = async function (handle) {
    const h = String(handle).replace(/^@/, '');
    await load();
    const o = S.others.find((x) => x.handle === h);
    if (!o) { if (h === S.me) return navigateTo('profile'); return origByHandle.apply(this, arguments); }
    const { me } = results(); const m = pair(me, o);
    openOverlay(`${o.user.name} @${h}`, (body) => {
      const head = document.createElement('div');
      head.className = 'rounded-3xl bg-[#161122] border border-purple-500/30 p-5 flex flex-col md:flex-row gap-4 md:items-center md:justify-between';
      head.innerHTML = `<div class="flex items-center gap-4"><div class="w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#7C3AED] to-[#84CC16] p-[2px]"><div class="w-full h-full rounded-[22px] bg-[#0D0A14] flex items-center justify-center text-2xl font-black text-lime-300 overflow-hidden">${avatarOf(o.user)}</div></div>
        <div><h3 class="text-xl font-extrabold text-white">${esc(o.user.name)} <span class="text-xs font-bold text-purple-300/70">@${esc(h)}</span>${o.user.crew && SOC() ? SOC().crewTag : ''}</h3><p class="text-xs text-purple-200/80">${esc(o.user.bio || '')}</p>
        ${m ? `<p class="text-xs font-extrabold text-lime-300 mt-1">%${m.overall} uyum • ${m.shared} ortak içerik</p>` : '<p class="text-xs text-purple-300/65 mt-1">Uyum için kütüphanene içerik ekle.</p>'}</div></div>
        <div class="grid grid-cols-5 gap-2">${TYPES.map((t) => `<div class="px-2 py-2 rounded-2xl bg-[#0D0A14]/90 border border-purple-500/25 text-center"><span class="block text-sm font-black text-white">${o.by[t].length}</span><span class="block text-[10px] text-purple-300/70">${LBL[t]}</span></div>`).join('')}</div>`;
      body.appendChild(head);
      TYPES.forEach((t) => {
        const list = o.by[t]; if (!list.length) return;
        const sec = document.createElement('section'); sec.className = 'mt-7 space-y-3';
        sec.innerHTML = `<div class="flex items-center gap-2.5"><div class="w-2 h-6 rounded-full bg-gradient-to-b from-lime-400 to-purple-500"></div><h3 class="text-base font-extrabold text-white">${LBL[t]} <span class="text-xs font-normal text-purple-300/65">${list.length}</span></h3></div>`;
        const grid = document.createElement('div'); grid.className = 'grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3';
        list.slice(0, 60).forEach((it) => grid.appendChild(buildCoverTile({ title: it.n, subtitle: it.s, image: it.i, rating: it.r }, t, { shared: has(me, t, it.n) })));
        sec.appendChild(grid); body.appendChild(sec);
      });
    });
  };
  window.addEventListener('tastify:library-published', () => { S.loadedAt = 0; if (typeof currentRoute !== 'undefined' && currentRoute === 'home') { load(true).then(paintMatches); } });
  window.addEventListener('tastify:enriched', () => { cache.sig = ''; if (currentRoute === 'home') paintMatches(); });
  window.TastifyTaste = { load, results, pair, catScore, index, discover, myLib, genreVec, S };
})();
