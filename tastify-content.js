/* Tastify — İçerik sayfası (Letterboxd film sayfası gibi): her kategori için (film, dizi, kitap, müzik, oyun) içeriğe özel sayfa.
   Üstte afiş/banner, künye (yönetmen/yazar/sanatçı/geliştirici), özet, oyuncu/parça/ekran görüntüleri, genel puan,
   Tastify topluluğundaki puanlar ve yorumlar, sağda: puanla, beğen, yorum yaz, günlüğe kaydet, listeye ekle.
   Puan/yorum/beğeni/günlük işlemleri içeriği otomatik olarak ANA kütüphanedeki ilgili rafa koyar. */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const TYPES = ['movies', 'series', 'comics', 'music', 'games'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (t) => (window.TastifyMeta ? TastifyMeta.norm(t) : String(t || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]+/g, ' ').trim());
  const tmdbKey = () => (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
  const IMG = 'https://image.tmdb.org/t/p/';
  const NOUN = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Albüm', games: 'Oyun' };
  const jget = async (url, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 6000); try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); } };
  const stripP = (t) => norm(String(t || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' '));
  const titleOk = (a, b) => { const x = norm(a), y = norm(b); if (!x || !y) return false; if (x === y) return true; const px = stripP(a), py = stripP(b); return !!px && px === py; };
  const artistOk = (want, got) => { const w = norm(want), g = norm(got); if (!w || !g) return false; return w === g || g.includes(w) || w.includes(g); };
  const typeOfCat = (id) => { try { return typeOf(id); } catch (e) { return id; } };
  const yearOf = (it) => { const y = String(it.year || '').match(/\d{4}/) || String(it.subtitle || '').match(/(?:^|\D)((?:19|20)\d{2})(?:\D|$)/); return y ? (y[1] || y[0]) : ''; };
  const creditOf = (it) => { const first = String(it.subtitle || '').split('•')[0].trim(); return /^\d{4}$/.test(first) ? '' : first; };   // “Yazar • 1984” / “Sanatçı • 2019”

  /* ---------------- kaynaklar ---------------- */
  async function tmdbFind(kind, title, year) {
    const key = tmdbKey(); if (!key) return null;
    const q = encodeURIComponent(title);
    const ty = parseInt(year, 10) || 0;
    const yp = ty ? (kind === 'tv' ? `&first_air_date_year=${ty}` : `&year=${ty}`) : '';
    const pages = await Promise.all([ty ? jget(`https://api.themoviedb.org/3/search/${kind}?api_key=${key}&language=tr-TR&query=${q}${yp}`) : null, jget(`https://api.themoviedb.org/3/search/${kind}?api_key=${key}&language=tr-TR&query=${q}`)]);
    const seen = new Set(), all = [];
    pages.forEach((pg) => ((pg && pg.results) || []).forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); all.push(m); } }));
    const nt = norm(title); const yr = (m) => parseInt(((m.release_date || m.first_air_date) || '').slice(0, 4), 10) || 0;
    const score = (m) => ((norm(m.title || m.name) === nt || norm(m.original_title || m.original_name) === nt) ? 0 : 100) + (ty && yr(m) ? Math.min(Math.abs(yr(m) - ty), 60) : (ty ? 30 : 0));
    return all.map((m, i) => [m, i]).sort((a, b) => (score(a[0]) - score(b[0])) || (a[1] - b[1])).map((x) => x[0])[0] || null;
  }
  async function loadScreen(type, it) {
    const key = tmdbKey(); if (!key) return { error: 'TMDB anahtarı yok (tastify-config.js → tmdbKey).' };
    const kind = type === 'series' ? 'tv' : 'movie'; const year = parseInt(yearOf(it), 10) || 0;
    const id = it.tmdbId || '';
    const fetchOne = async (mid) => { const [tr, en] = await Promise.all([jget(`https://api.themoviedb.org/3/${kind}/${mid}?api_key=${key}&language=tr-TR&append_to_response=credits`, 7000), jget(`https://api.themoviedb.org/3/${kind}/${mid}?api_key=${key}&language=en-US`, 7000)]); if (tr && !tr.overview && en && en.overview) tr.overview = en.overview; return tr || (en ? Object.assign({ credits: {} }, en) : null); };
    const yrOf = (x) => parseInt(((x && (x.release_date || x.first_air_date)) || '').slice(0, 4), 10) || 0;
    const nameOk = (x) => titleOk(x.title || x.name, it.title) || titleOk(x.original_title || x.original_name, it.title);
    let d = id ? await fetchOne(id) : null;
    if (d && ((year && yrOf(d) && Math.abs(yrOf(d) - year) > 1) || !nameOk(d))) d = null;   // kayıtlı kimlik başka bir yapıma ait
    if (!d) { const m = await tmdbFind(kind, it.title, year); if (m && nameOk(m) && !(year && yrOf(m) && Math.abs(yrOf(m) - year) > 1)) d = await fetchOne(m.id); }
    if (!d) return { error: 'Bu içerik doğrulanamadı (başlık/yıl eşleşen kayıt yok ya da bağlantı yok); yanlış veri göstermemek için ayrıntı eklenmedi.' };
    const map = (window.TastifyMeta && (kind === 'tv' ? TastifyMeta.TV_G : TastifyMeta.MOVIE_G)) || {};
    const crew = (d.credits && d.credits.crew) || [];
    const dirs = kind === 'tv' ? (d.created_by || []).map((c) => c.name) : crew.filter((c) => c.job === 'Director').map((c) => c.name);
    const rt = kind === 'tv' ? ((d.episode_run_time || [])[0] || 0) : (d.runtime || 0);
    const facts = [];
    if (rt) facts.push(['Süre', rt >= 60 && kind === 'movie' ? `${Math.floor(rt / 60)} sa ${rt % 60} dk` : `${rt} dk${kind === 'tv' ? ' / bölüm' : ''}`]);
    if (kind === 'tv') { if (d.number_of_seasons) facts.push(['Sezon', `${d.number_of_seasons} sezon • ${d.number_of_episodes || '?'} bölüm`]); if (d.status) facts.push(['Durum', d.status]); }
    if ((d.original_title || d.original_name) && norm(d.original_title || d.original_name) !== norm(d.title || d.name)) facts.push(['Orijinal ad', d.original_title || d.original_name]);
    const rd = d.release_date || d.first_air_date; if (rd) facts.push(['Yayın', new Date(rd + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })]);
    if ((d.production_countries || []).length) facts.push(['Ülke', d.production_countries.map((c) => c.name).join(', ')]);
    return {
      src: 'TMDB', title: d.title || d.name, year: (rd || '').slice(0, 4), tagline: d.tagline || '', overview: d.overview || '',
      poster: d.poster_path ? IMG + 'w500' + d.poster_path : '', backdrop: d.backdrop_path ? IMG + 'w1280' + d.backdrop_path : '',
      credit: dirs.length ? [(kind === 'tv' ? 'Yaratıcı' : 'Yönetmen'), dirs.slice(0, 3).join(', ')] : null,
      genres: [...new Set((d.genres || []).flatMap((g) => map[g.id] || [g.name]))],
      cast: ((d.credits && d.credits.cast) || []).slice(0, 14).map((c) => ({ n: c.name, c: c.character || '' })),
      facts, len: rt || 0, lenU: rt ? 'm' : '', gr: d.vote_count > 0 && d.vote_average ? Math.round(d.vote_average * 10) : null, grNote: d.vote_count ? `${d.vote_count} oy (TMDB)` : '', tmdbId: String(d.id)
    };
  }
  async function loadBook(it) {
    const ti = it.title, au = creditOf(it);
    const d = await jget(`https://openlibrary.org/search.json?title=${encodeURIComponent(ti)}${au ? '&author=' + encodeURIComponent(au) : ''}&limit=6&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median,ratings_average,ratings_count,subject`);
    const docs = (d && d.docs) || [];
    const m = docs.find((x) => titleOk(x.title, ti) && (!au || (x.author_name || []).some((a) => artistOk(au, a))));
    if (!m) return { error: 'Bu kitap (başlık + yazar) Open Library’de doğrulanamadı; yanlış veri göstermemek için ayrıntı eklenmedi.' };
    let desc = ''; if (m.key) { const w = await jget(`https://openlibrary.org${m.key}.json`); const v = w && w.description; desc = typeof v === 'string' ? v : (v && v.value) || ''; }
    const facts = []; if (m.number_of_pages_median) facts.push(['Sayfa', String(m.number_of_pages_median)]); if (m.first_publish_year) facts.push(['İlk yayın', String(m.first_publish_year)]);
    const map = window.TastifyMeta && TastifyMeta.BOOK_MAP;
    return { src: 'Open Library', title: m.title, year: m.first_publish_year ? String(m.first_publish_year) : '', tagline: '', overview: desc.replace(/\r?\n+/g, '\n').slice(0, 1800), poster: m.cover_i ? `https://covers.openlibrary.org/b/id/${m.cover_i}-L.jpg` : '', backdrop: '',
      credit: (m.author_name || []).length ? ['Yazar', m.author_name.slice(0, 3).join(', ')] : null, genres: (m.subject || []).filter((x) => x.length < 28).slice(0, 8), cast: [], facts,
      len: m.number_of_pages_median || 0, lenU: m.number_of_pages_median ? 'p' : '', gr: m.ratings_average ? Math.round(m.ratings_average * 20) : null, grNote: m.ratings_count ? `${m.ratings_count} oy (Open Library)` : '' };
  }
  async function loadAlbum(it) {
    const ar = creditOf(it);
    const [d1, d2] = await Promise.all([jget(`https://itunes.apple.com/search?term=${encodeURIComponent(it.title + (ar ? ' ' + ar : ''))}&entity=album&limit=25`), ar ? jget(`https://itunes.apple.com/search?term=${encodeURIComponent(ar)}&entity=album&limit=50`) : null]);
    const res = [...((d1 && d1.results) || []), ...((d2 && d2.results) || [])].filter((x) => x.collectionName);
    const hits = res.filter((x) => titleOk(x.collectionName, it.title) && (!ar || artistOk(ar, x.artistName)));
    // sanatçı bilinmiyorsa yalnızca tek bir sanatçıya ait birebir eşleşme kabul edilir (karışıklık olmasın)
    const m = ar ? hits[0] : (new Set(hits.map((x) => norm(x.artistName))).size === 1 ? hits[0] : null);
    if (!m) return { error: ar ? `“${it.title}” albümü ${ar} adına iTunes’ta doğrulanamadı; başka sanatçının albümüyle karışmasın diye ayrıntı eklenmedi.` : 'Sanatçı bilgisi olmadığı için albüm güvenle eşleştirilemedi.' };
    const tr = await jget(`https://itunes.apple.com/lookup?id=${m.collectionId}&entity=song`);
    const tracks = ((tr && tr.results) || []).filter((x) => x.wrapperType === 'track').map((x) => ({ n: x.trackName, ms: x.trackTimeMillis || 0 }));
    const total = Math.round(tracks.reduce((a, t) => a + t.ms, 0) / 60000);
    const facts = [['Parça', String(m.trackCount || tracks.length)]]; if (total) facts.push(['Toplam süre', `${total} dk`]); if (m.releaseDate) facts.push(['Yayın', new Date(m.releaseDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })]); if (m.copyright) facts.push(['Telif', m.copyright]);
    return { src: 'iTunes', title: m.collectionName, year: (m.releaseDate || '').slice(0, 4), tagline: '', overview: '', poster: (m.artworkUrl100 || '').replace('100x100bb', '600x600bb'), backdrop: '',
      credit: m.artistName ? ['Sanatçı', m.artistName] : null, genres: m.primaryGenreName ? [m.primaryGenreName] : [], cast: [], tracks, facts, len: total, lenU: total ? 'm' : '', gr: null, grNote: '' };
  }
  async function loadGame(it) {
    const key = CFG.rawgKey; if (!key) return { error: 'RAWG anahtarı yok (tastify-config.js → rawgKey).' };
    const nt = norm(it.title);
    const r = await jget(`https://api.rawg.io/api/games?key=${key}&search=${encodeURIComponent(it.title)}&page_size=8`);
    const list = (r && r.results) || [];
    const m = list.find((x) => titleOk(x.name, it.title));
    if (!m) return { error: 'Bu oyun RAWG’de birebir bulunamadı.' };
    const [d, sh] = await Promise.all([jget(`https://api.rawg.io/api/games/${m.id}?key=${key}`), jget(`https://api.rawg.io/api/games/${m.id}/screenshots?key=${key}`)]);
    const g = d || m; const facts = [];
    if ((g.developers || []).length) facts.push(['Geliştirici', g.developers.map((x) => x.name).join(', ')]); if ((g.publishers || []).length) facts.push(['Yayıncı', g.publishers.map((x) => x.name).join(', ')]);
    if ((g.platforms || []).length) facts.push(['Platform', g.platforms.map((x) => (x.platform || x).name).slice(0, 6).join(', ')]); if (g.released) facts.push(['Çıkış', new Date(g.released + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })]);
    if (g.playtime) facts.push(['Ortalama oynama', `${g.playtime} saat`]);
    const GM = (window.TastifyMeta && TastifyMeta.GAME_MAP) || {};
    return { src: 'RAWG', title: g.name, year: (g.released || '').slice(0, 4), tagline: '', overview: (g.description_raw || '').slice(0, 1800), poster: '', backdrop: g.background_image || '',
      credit: (g.developers || []).length ? ['Geliştirici', g.developers.slice(0, 2).map((x) => x.name).join(', ')] : null, genres: [...new Set((g.genres || []).map((x) => GM[x.name] || x.name))], cast: [],
      shots: ((sh && sh.results) || []).slice(0, 6).map((x) => x.image), facts, len: g.playtime ? g.playtime * 60 : 0, lenU: g.playtime ? 'm' : '',
      gr: g.metacritic || (g.rating ? Math.round(g.rating * 20) : null), grNote: g.metacritic ? `Metacritic ${g.metacritic}` : (g.rating ? `RAWG` : '') };
  }
  async function loadDetails(type, it) {
    const ck = `c2|${type}|${norm(it.title)}|${yearOf(it)}|${norm(creditOf(it))}|${it.tmdbId || ''}`;
    try { const c = window.TastifyMeta && await TastifyMeta.cget(ck); if (c && Date.now() - c.at < 7 * 864e5 && c.v && !c.v.error) return c.v; } catch (e) {}
    let v; try { v = type === 'movies' || type === 'series' ? await loadScreen(type, it) : type === 'comics' ? await loadBook(it) : type === 'music' ? await loadAlbum(it) : await loadGame(it); } catch (e) { v = { error: 'İçerik ayrıntıları alınamadı.' }; }
    try { if (v && !v.error && window.TastifyMeta) await TastifyMeta.cput(ck, { at: Date.now(), v }); } catch (e) {}
    return v;
  }

  /* ---------------- ana kütüphane işlemleri ---------------- */
  const mainCol = () => appState.collections[0];
  function ownItem(cat, title, alt) {
    const sh = (mainCol().shelves[cat] || []); const k = norm(title), a = alt ? norm(alt) : '';
    return sh.find((i) => norm(i.title) === k || (i.altTitle && (norm(i.altTitle) === k || (a && norm(i.altTitle) === a)))) || null;
  }
  async function persist() { await savePersistentState(appState); if (typeof currentRoute !== 'undefined' && currentRoute === 'profile' && typeof renderProfileView === 'function') renderProfileView(); }
  function ensureOwn(cat, base, det) {
    let it = ownItem(cat, base.title, det && det.title);
    if (!it) {
      const col = mainCol(); if (!col.shelves[cat]) col.shelves[cat] = [];
      if (Array.isArray(col.hiddenCats) && col.hiddenCats.includes(cat)) col.hiddenCats = col.hiddenCats.filter((c) => c !== cat);
      const d = det && !det.error ? det : {};
      it = normalizeItem({ id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), title: base.title, subtitle: base.subtitle || '', image: base.image || d.poster || '', rating: null, liked: false, review: '',
        altTitle: d.title && norm(d.title) !== norm(base.title) ? d.title : '', addedAt: Date.now(), genres: d.genres || base.genres || [], year: d.year || yearOf(base), desc: (d.overview || base.desc || '').slice(0, 600),
        tmdbId: d.tmdbId || base.tmdbId || '', len: d.len || 0, lenU: d.lenU || '', gr: d.gr != null ? d.gr : null });
      col.shelves[cat].unshift(it);
    } else if (det && !det.error) { // eksik künyeyi tamamla (sıralama/filtre için)
      if (!it.genres || !it.genres.length) it.genres = det.genres || []; if (!it.year) it.year = det.year || ''; if (!it.len && det.len) { it.len = det.len; it.lenU = det.lenU; } if (it.gr == null && det.gr != null) it.gr = det.gr; if (!it.desc && det.overview) it.desc = det.overview.slice(0, 600);
    }
    return it;
  }

  /* ---------------- topluluk ---------------- */
  async function community(type, title, alt) {
    const rows = []; const k = norm(title), k2 = alt ? norm(alt) : '';
    const match = (x) => norm(x.n) === k || (k2 && norm(x.n) === k2) || (x.alt && norm(x.alt) === k);
    try { if (window.TastifyTaste) { await TastifyTaste.load(); (TastifyTaste.S.others || []).forEach((o) => { const x = (o.by[type] || []).find(match); if (x) rows.push({ handle: o.handle, name: (o.user && o.user.name) || o.handle, r: x.r, l: x.l, v: x.v || '', demo: false }); }); } } catch (e) {}
    try { if (window.TastifyPeople && TastifyPeople.sims) TastifyPeople.sims().forEach((sm) => { const x = (sm.ix.by[type] || []).find(match); if (x) rows.push({ handle: sm.handle, name: sm.name, r: x.r, l: x.l, v: '', demo: true }); }); } catch (e) {}
    return rows;
  }

  /* ---------------- görünüm ---------------- */
  const smallStars = (r) => (r == null ? '' : String(Math.round(r)));
  const todayIso = () => new Date().toISOString().slice(0, 10);

  function open(category, item) {
    if (!item || !item.title) return;
    const cat = category || item.category || 'movies'; const type = typeOfCat(cat);
    const base = Object.assign({}, item, { category: cat });
    let det = null; let comm = [];
    window.openOverlay(base.title, (body) => {
      body.innerHTML = '<div id="tfc" class="max-w-5xl mx-auto"></div>';
      const root = body.querySelector('#tfc');
      const sq = type === 'music';

      function render() {
        const d = det && !det.error ? det : null;
        const own = ownItem(cat, base.title, d && d.title);
        const poster = (d && d.poster) || (own && own.image) || base.image || '';
        const back = (d && d.backdrop) || '';
        const title = (d && d.title) || base.title; const year = (d && d.year) || yearOf(base) || (own && own.year) || '';
        const diary = (Array.isArray(appState.diary) ? appState.diary : []).filter((x) => (x.category || 'movies') === cat && norm(x.title) === norm(base.title));
        const rated = own && own.rating != null;
        const avg = comm.filter((c) => c.r != null);
        const dist = Array(10).fill(0); avg.forEach((c) => { dist[Math.min(9, Math.max(0, Math.ceil(c.r / 10) - 1))]++; });
        const dmax = Math.max(1, ...dist); const mean = avg.length ? avg.reduce((a, c) => a + c.r, 0) / avg.length / 20 : 0;
        const reviews = comm.filter((c) => c.v).slice(0, 12);
        root.innerHTML = `
        <div style="position:relative;height:${back || poster ? 260 : 120}px;border-radius:24px;overflow:hidden;background:#0D0A14">
          ${back ? `<div id="tfc-hero" style="position:absolute;inset:0;background:url('${esc(back)}') center 22%/cover"></div>` : (poster ? `<div id="tfc-hero" style="position:absolute;inset:-30px;background:url('${esc(poster)}') center/cover;filter:blur(26px) saturate(1.2);opacity:.55"></div>` : '')}
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,10,20,.15) 0%,rgba(13,10,20,.55) 60%,#0D0A14 100%)"></div>
        </div>
        <div style="display:grid;grid-template-columns:minmax(150px,200px) minmax(0,1fr) minmax(220px,280px);gap:24px;margin-top:-90px;position:relative;padding:0 18px;align-items:start" class="tfc-grid">
          <div>
            <div style="border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.2);box-shadow:0 18px 40px rgba(0,0,0,.6);aspect-ratio:${sq ? '1/1' : '2/3'};background:#161122" data-cover-type="${type}" data-cover-sub="${esc(base.subtitle || '')}"><img id="tfc-poster" src="${esc(poster)}" alt="${esc(title)}" style="width:100%;height:100%;object-fit:cover"/></div>
            ${d && d.src ? `<p class="text-[10px] text-purple-300/55 mt-2">Veri kaynağı: ${esc(d.src)}</p>` : ''}
          </div>
          <div style="min-width:0;padding-top:96px">
            <h2 class="text-2xl sm:text-3xl font-black text-white" style="line-height:1.15">${esc(title)} <span class="text-base font-semibold text-purple-300/80">${esc(year)}</span></h2>
            <p class="text-xs text-purple-200/80 mt-1"><span class="px-2 py-0.5 rounded-full bg-purple-600/30 border border-purple-400/30 font-bold">${NOUN[type]}</span>${d && d.credit ? ` &nbsp;${esc(d.credit[0])} <b class="text-white">${esc(d.credit[1])}</b>` : (creditOf(base) ? ` &nbsp;<b class="text-white">${esc(creditOf(base))}</b>` : '')}</p>
            ${!d && own && own.genres && own.genres.length ? `<div class="flex flex-wrap gap-1.5 mt-3">${own.genres.map((g) => `<span class="px-2.5 py-1 rounded-lg bg-white/5 border border-purple-400/25 text-[11px] font-bold text-purple-100">${esc(g)}</span>`).join('')}</div>` : ''}
            ${d && d.tagline ? `<p class="text-xs uppercase tracking-wider text-lime-300/90 mt-4 font-bold">${esc(d.tagline)}</p>` : ''}
            ${(d && d.overview) || (!d && own && own.desc) ? `<p class="text-sm text-purple-100/90 leading-relaxed mt-2" style="white-space:pre-line">${esc((d && d.overview) || own.desc)}</p>${!d ? '<p class="text-[11px] text-purple-300/60 mt-1 animate-pulse">Ayrıntılar yükleniyor…</p>' : ''}` : (det && det.error ? `<p class="text-xs text-amber-200 mt-4">${esc(det.error)} Puanını, yorumunu ve günlük kaydını yine de ekleyebilirsin.</p>` : (!det ? '<p class="text-xs text-purple-300/70 mt-4 animate-pulse">Ayrıntılar yükleniyor…</p>' : ''))}
            ${d && d.genres && d.genres.length ? `<div class="flex flex-wrap gap-1.5 mt-4">${d.genres.map((g) => `<span class="px-2.5 py-1 rounded-lg bg-white/5 border border-purple-400/25 text-[11px] font-bold text-purple-100">${esc(g)}</span>`).join('')}</div>` : ''}
            ${d && d.facts && d.facts.length ? `<dl class="mt-4 grid gap-x-6 gap-y-1" style="grid-template-columns:auto 1fr;font-size:12px">${d.facts.map((f) => `<dt class="text-purple-300/70 font-bold">${esc(f[0])}</dt><dd class="text-white">${esc(f[1])}</dd>`).join('')}</dl>` : ''}
            ${d && d.cast && d.cast.length ? `<h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mt-5 mb-2">Oyuncular</h3><div class="flex flex-wrap gap-1.5">${d.cast.map((c) => `<span class="px-2.5 py-1 rounded-lg bg-white/5 border border-purple-400/20 text-[11px] text-purple-100" title="${esc(c.c)}">${esc(c.n)}</span>`).join('')}</div>` : ''}
            ${d && d.tracks && d.tracks.length ? `<h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mt-5 mb-2">Parça listesi</h3><ol class="space-y-1 text-xs text-purple-100">${d.tracks.map((t, i) => `<li class="flex justify-between gap-3 border-b border-white/5 py-1"><span>${i + 1}. ${esc(t.n)}</span><span class="text-purple-300/70">${t.ms ? Math.floor(t.ms / 60000) + ':' + String(Math.round(t.ms / 1000) % 60).padStart(2, '0') : ''}</span></li>`).join('')}</ol>` : ''}
            ${d && d.shots && d.shots.length ? `<h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mt-5 mb-2">Ekran görüntüleri</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${d.shots.map((u) => `<img src="${esc(u)}" loading="lazy" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px"/>`).join('')}</div>` : ''}
          </div>
          <aside style="padding-top:96px">
            <div class="rounded-2xl bg-[#161122] border border-purple-500/35 p-4 space-y-3.5" id="tfc-panel">
              <div class="flex items-stretch gap-2 text-center text-[11px] font-bold">
                <button type="button" id="tfc-log-btn" class="flex-1 rounded-xl py-2 border border-purple-400/30 ${diary.length ? 'bg-lime-400/20 text-lime-300' : 'bg-white/5 text-purple-100'} cursor-pointer"><div style="font-size:18px">📖</div>${diary.length ? 'Günlükte (' + diary.length + ')' : 'Günlüğe kaydet'}</button>
                <button type="button" id="tfc-like" class="flex-1 rounded-xl py-2 border border-purple-400/30 ${own && own.liked ? 'bg-rose-500/20 text-rose-300' : 'bg-white/5 text-purple-100'} cursor-pointer"><div style="font-size:18px">${own && own.liked ? '♥' : '♡'}</div>Beğen</button>
                <button type="button" id="tfc-own" class="flex-1 rounded-xl py-2 border border-purple-400/30 ${own ? 'bg-lime-400/20 text-lime-300' : 'bg-white/5 text-purple-100'} cursor-pointer"><div style="font-size:18px">${own ? '✓' : '＋'}</div>${own ? 'Kütüphanemde' : 'Kütüphaneme ekle'}</button>
              </div>
              <div class="text-center"><p class="text-[11px] font-bold uppercase tracking-wider text-purple-300/80 mb-1">${rated ? 'Puanın' : 'Puanla'}</p>
                <div class="flex items-center gap-2 justify-center"><input id="tfc-rslider" type="range" min="1" max="100" value="${own && own.rating != null ? Math.round(own.rating) : 70}" class="tastify-slider flex-1 cursor-pointer"/><div class="flex items-center gap-1 bg-[#0D0A14] border border-lime-400/40 rounded-xl px-2 py-1"><input id="tfc-rnum" type="number" min="1" max="100" value="${own && own.rating != null ? Math.round(own.rating) : 70}" class="w-11 bg-transparent text-right text-sm font-extrabold text-lime-300 focus:outline-none"/><span class="text-[11px] font-bold text-purple-300/70">/100</span></div></div>
                <button type="button" id="tfc-rsave" class="mt-2 w-full py-1.5 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">${rated ? 'Puanı güncelle' : 'Puanı kaydet'}</button>
                <p class="text-[11px] text-purple-300/70 mt-1" id="tfc-rtext">${rated ? 'Puanın: <b class="text-lime-300">' + Math.round(own.rating) + ' / 100</b> <button type="button" id="tfc-unrate" class="underline cursor-pointer">kaldır</button>' : 'Puan ana kütüphanendeki rafa eklenir.'}</p></div>
              ${diary.length ? `<div class="text-[11px] text-purple-200/80 space-y-1">${diary.slice().sort((a, b) => String(b.watchedAt).localeCompare(String(a.watchedAt))).slice(0, 5).map((x) => `<div class="flex justify-between gap-2"><span>${x.watchedAt ? new Date(x.watchedAt + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'tarihsiz'}${x.rewatch ? ' 🔁' : ''}</span><button type="button" data-del-log="${esc(x.id)}" title="Kaydı sil" class="text-rose-300 cursor-pointer">✕</button></div>`).join('')}</div>` : ''}
              <button type="button" id="tfc-list" class="w-full py-2 rounded-xl text-xs font-extrabold bg-purple-600/30 text-purple-100 border border-purple-400/30 hover:bg-purple-600/50 cursor-pointer">☰ Listeye ekle</button>
            </div>
            <div class="rounded-2xl bg-[#161122] border border-purple-500/25 p-4 mt-3 space-y-2">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300">Puanlar</h3>
              ${d && d.gr != null ? `<p class="text-xs text-purple-100"><b class="text-2xl text-white">${Math.round(d.gr)}</b> / 100 <span class="text-purple-300/70">${esc(d.grNote || '')}</span></p>` : '<p class="text-[11px] text-purple-300/60">Bu içerik için dış kaynakta genel puan yok.</p>'}
              <div><p class="text-[11px] text-purple-300/80 mb-1">Tastify: ${avg.length ? `<b class="text-white">${Math.round(mean * 20)}</b> / 100 • ${avg.length} puan${comm.some((c) => c.demo) ? ` (${comm.filter((c) => c.demo && c.r != null).length} demo profil dahil)` : ''}` : 'henüz puan yok'}</p>
                <div style="display:flex;align-items:flex-end;gap:3px;height:48px" id="tfc-dist">${dist.map((n, i) => `<div title="${i * 10 + 1}-${(i + 1) * 10}: ${n}" style="flex:1;height:${Math.max(4, Math.round(n / dmax * 100))}%;background:${n ? 'var(--tf-a,#a3e635)' : 'rgba(255,255,255,.12)'};border-radius:3px 3px 0 0"></div>`).join('')}</div></div>
            </div>
          </aside>
        </div>
        <section class="mt-8 px-1" style="max-width:760px">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mb-2">Yorumun</h3>
          <textarea id="tfc-review" rows="3" maxlength="1000" placeholder="Bu ${NOUN[type].toLowerCase()} hakkında ne düşünüyorsun?" class="w-full px-3 py-2.5 rounded-2xl bg-[#0D0A14] border border-purple-500/35 text-sm text-white">${esc(own ? own.review : '')}</textarea>
          <div class="flex items-center gap-3 mt-2"><button type="button" id="tfc-review-save" class="px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">Yorumu kaydet</button><span id="tfc-saved" class="text-[11px] text-lime-300"></span></div>
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mt-7 mb-2">Bu içeriği kütüphanesinde tutanlar</h3>
          ${comm.length ? `<div class="flex flex-wrap gap-2" id="tfc-people">${comm.slice().sort((a, b) => (b.r || 0) - (a.r || 0)).slice(0, 24).map((c) => `<button type="button" data-handle="${esc(c.handle)}" class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/5 border border-purple-400/25 text-[11px] text-purple-100 cursor-pointer"><span style="width:22px;height:22px;border-radius:50%;background:#7C3AED;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:800">${esc((c.name || c.handle)[0] || '?').toUpperCase()}</span>@${esc(c.handle)}${c.demo ? ' <b class="text-amber-300">DEMO</b>' : ''}<span class="text-lime-300">${smallStars(c.r)}</span>${c.l ? '<span class="text-rose-300">♥</span>' : ''}</button>`).join('')}</div>` : '<p class="text-xs text-purple-300/60">Henüz kimsenin kütüphanesinde değil.</p>'}
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-lime-300 mt-7 mb-2">Yorumlar</h3>
          ${reviews.length ? reviews.map((c) => `<div class="rounded-2xl bg-[#161122] border border-purple-500/20 p-3 mb-2"><p class="text-[11px] text-purple-300/80"><b class="text-white">@${esc(c.handle)}</b> <span class="text-lime-300">${smallStars(c.r)}</span></p><p class="text-sm text-purple-100/90 mt-1" style="white-space:pre-line">${esc(c.v)}</p></div>`).join('') : '<p class="text-xs text-purple-300/60">Henüz yorum yok. İlk yorumu sen yaz.</p>'}
        </section>
        <style>@media (max-width:820px){.tfc-grid{grid-template-columns:1fr!important}.tfc-grid>*{padding-top:0!important}}</style>`;
        wire();
      }

      async function commit(patch, msg) {
        const it = ensureOwn(cat, base, det); Object.assign(it, patch);
        await persist(); render();
        const s = root.querySelector('#tfc-saved'); if (s) s.textContent = msg || 'Kaydedildi ✓';
      }
      function wire() {
        const q = (s) => root.querySelector(s);
        const rs = q('#tfc-rslider'), rn = q('#tfc-rnum');
        rs.addEventListener('input', () => { rn.value = rs.value; }); rn.addEventListener('input', () => { const v = Math.max(1, Math.min(100, Math.round(+rn.value || 1))); rs.value = v; });
        q('#tfc-rsave').addEventListener('click', () => commit({ rating: Math.max(1, Math.min(100, Math.round(+rn.value || 1))) }, 'Puanın ana kütüphanene kaydedildi ✓'));
        const un = q('#tfc-unrate'); if (un) un.addEventListener('click', () => commit({ rating: null }, 'Puan kaldırıldı'));
        q('#tfc-like').addEventListener('click', () => { const own = ownItem(cat, base.title, det && det.title); commit({ liked: !(own && own.liked) }); });
        q('#tfc-review-save').addEventListener('click', () => commit({ review: q('#tfc-review').value.trim().slice(0, 1000) }, 'Yorum kaydedildi ✓'));
        q('#tfc-own').addEventListener('click', async () => {
          const own = ownItem(cat, base.title, det && det.title);
          if (!own) { ensureOwn(cat, base, det); await persist(); render(); return; }
          if (typeof openConfirmModal === 'function') openConfirmModal(`${NOUN[type]} kütüphaneden kaldırılsın mı?`, `“${own.title}” ana kütüphanendeki raftan kaldırılır (puan ve yorumu da gider).`, async () => { mainCol().shelves[cat] = (mainCol().shelves[cat] || []).filter((i) => i.id !== own.id); await persist(); render(); });
        });
        q('#tfc-list').addEventListener('click', () => openListModal(cat, Object.assign({}, base, { image: (det && det.poster) || base.image })));
        q('#tfc-log-btn').addEventListener('click', async () => {   // film düzenle penceresi (puan + yorum + tarih) açılır
          const it = ensureOwn(cat, base, det); await persist();
          window.__tfDiaryNext = true; openItemModal(cat, it.id);
          const w = setInterval(() => { const m = document.getElementById('item-modal'); if (m && m.classList.contains('hidden')) { clearInterval(w); if (root.isConnected) render(); } }, 400); setTimeout(() => clearInterval(w), 600000);
        });
        root.querySelectorAll('[data-del-log]').forEach((b) => b.addEventListener('click', async () => { appState.diary = (appState.diary || []).filter((x) => x.id !== b.dataset.delLog); await persist(); render(); }));
        root.querySelectorAll('[data-handle]').forEach((b) => b.addEventListener('click', () => { if (typeof openUserProfileByHandle === 'function') openUserProfileByHandle('@' + b.dataset.handle); }));
      }

      render();
      (async () => {
        community(type, base.title, null).then((c) => { comm = c; if (root.isConnected) render(); });   // topluluk ayrı yüklenir, ayrıntıyı bekletmez
        det = await loadDetails(type, base); if (root.isConnected) render();
        if (det && !det.error && ownItem(cat, base.title, det.title)) { ensureOwn(cat, base, det); try { await savePersistentState(appState); } catch (e) {} }
      })();
    });
  }

  // Film düzenle penceresine “Günlüğe ekle” bölümü (yalnızca içerik sayfasından gelince açık)
  (function () {
    const orig = window.openItemModal;
    window.openItemModal = function (c, id, pre) {
      const want = !!window.__tfDiaryNext; window.__tfDiaryNext = false;
      const r = orig.apply(this, arguments);
      try {
        const form = document.getElementById('item-form'); let blk = document.getElementById('tf-diary-block');
        if (!blk && form) { blk = document.createElement('div'); blk.id = 'tf-diary-block'; blk.className = 'p-4 rounded-2xl bg-[#0D0A14]/90 border border-lime-400/30 space-y-2'; const foot = document.getElementById('cancel-item-modal').parentElement; foot.parentNode.insertBefore(blk, foot); }
        if (blk) {
          blk.innerHTML = `<label class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-lime-300 cursor-pointer"><input id="tf-dy-on" type="checkbox" ${want ? 'checked' : ''}/> Günlüğe de ekle</label>
            <div id="tf-dy-fields" class="${want ? '' : 'hidden'} flex flex-wrap items-center gap-3"><label class="text-[11px] font-bold text-purple-200">Tarih <input id="tf-dy-date" type="date" value="${todayIso()}" class="ml-1 px-2 py-1 rounded-lg bg-[#161122] border border-purple-400/30 text-xs text-white"/></label><label class="flex items-center gap-1.5 text-[11px] text-purple-100 cursor-pointer"><input id="tf-dy-rew" type="checkbox"/> Tekrar</label></div>`;
          blk.querySelector('#tf-dy-on').addEventListener('change', (e) => blk.querySelector('#tf-dy-fields').classList.toggle('hidden', !e.target.checked));
          blk.dataset.cat = c; if (!form._tfDy) { form._tfDy = true;
            form.addEventListener('submit', () => {
              const on = document.getElementById('tf-dy-on'); if (!on || !on.checked) return;
              const cat2 = document.getElementById('tf-diary-block').dataset.cat; const title = document.getElementById('item-title').value.trim(); const rating = +document.getElementById('item-rating-number').value || null; const review = document.getElementById('item-review').value.trim(); const date = document.getElementById('tf-dy-date').value || todayIso(); const rew = document.getElementById('tf-dy-rew').checked;
              const lk = document.getElementById('like-btn-label'); const w = setInterval(async () => { const m = document.getElementById('item-modal'); if (m && m.classList.contains('hidden')) { clearInterval(w); const own = ownItem(cat2, title, null) || {};
                appState.diary = Array.isArray(appState.diary) ? appState.diary : [];
                appState.diary.unshift({ id: 'dy_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), title, year: own.year || '', category: cat2, watchedAt: date, loggedAt: todayIso(), rating, rewatch: rew, liked: !!own.liked, review, tags: '', image: /^https?:/.test(own.image || '') ? own.image : '', tmdbId: own.tmdbId || '' });
                appState.diary = normalizeDiary(appState.diary); await savePersistentState(appState); if (typeof renderProfileView === 'function' && typeof currentRoute !== 'undefined' && currentRoute === 'profile') renderProfileView(); } }, 150); setTimeout(() => clearInterval(w), 8000);
            }); }
        }
      } catch (e) {}
      return r;
    };
  })();

  window.openContentPage = open;
  window.TastifyContent = { open, loadDetails, community };

  // Detay penceresine “İçerik sayfası” düğmesi
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#btn-content-from-detail'); if (!b || typeof currentDetailRef === 'undefined' || !currentDetailRef) return;
    const { categoryId, itemId } = currentDetailRef; const it = (getActiveCollection().shelves[categoryId] || []).find((x) => x.id === itemId);
    if (typeof closeDetailModal === 'function') closeDetailModal(); if (it) open(categoryId, it);
  });
  function addDetailButton() {
    const ref = document.getElementById('btn-edit-from-detail'); if (!ref || document.getElementById('btn-content-from-detail')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-content-from-detail'; b.className = ref.className; b.textContent = '📄 İçerik Sayfası'; ref.parentNode.insertBefore(b, ref);
  }
  new MutationObserver(() => addDetailButton()).observe(document.documentElement, { childList: true, subtree: true }); addDetailButton();
})();
