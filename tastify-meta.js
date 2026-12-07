/* Tastify meta veri: tür / kapak / açıklama eşleştirme + önbellek + arka plan zenginleştirme.
   Kaynaklar: TMDB (film, dizi), Open Library (kitap), iTunes Search (müzik), RAWG (oyun; anahtar gerekir). */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const TMDB_KEY = () => (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
  const IMG = 'https://image.tmdb.org/t/p/w500';
  const MOVIE_G = { 28: ['Aksiyon'], 12: ['Macera'], 16: ['Animasyon'], 35: ['Komedi'], 80: ['Suç'], 99: ['Belgesel'], 18: ['Dram'], 10751: ['Aile'], 14: ['Fantastik'], 36: ['Tarih'], 27: ['Korku'], 10402: ['Müzikal'], 9648: ['Gizem'], 10749: ['Romantik'], 878: ['Bilim Kurgu'], 10770: ['TV Filmi'], 53: ['Gerilim'], 10752: ['Savaş'], 37: ['Western'] };
  const TV_G = Object.assign({}, MOVIE_G, { 10759: ['Aksiyon', 'Macera'], 10762: ['Çocuk'], 10763: ['Haber'], 10764: ['Reality'], 10765: ['Bilim Kurgu', 'Fantastik'], 10766: ['Pembe Dizi'], 10767: ['Talk Show'], 10768: ['Savaş', 'Politik'] });
  const BOOK_MAP = [[/science fiction|sci-fi|bilim kurgu/i, 'Bilim Kurgu'], [/fantasy|fantastik/i, 'Fantastik'], [/mystery|detective|crime|polisiye/i, 'Gizem'], [/thriller|suspense/i, 'Gerilim'], [/horror|gothic/i, 'Korku'], [/romance|love stor/i, 'Romantik'], [/histor/i, 'Tarih'], [/biograph|memoir/i, 'Biyografi'], [/philosoph/i, 'Felsefe'], [/classic/i, 'Klasik'], [/dystop/i, 'Distopya'], [/graphic novel|comic|manga/i, 'Grafik Roman'], [/poet|poem|şiir/i, 'Şiir'], [/adventure/i, 'Macera'], [/psycholog/i, 'Psikoloji'], [/politic|social/i, 'Politik'], [/humor|comedy/i, 'Komedi'], [/young adult|juvenile|children/i, 'Gençlik'], [/fiction|novel|roman/i, 'Kurgu']];
  const GAME_MAP = { Action: 'Aksiyon', Adventure: 'Macera', RPG: 'Rol Yapma', 'Role-playing (RPG)': 'Rol Yapma', Shooter: 'Nişancı', Strategy: 'Strateji', Puzzle: 'Bulmaca', Simulation: 'Simülasyon', Racing: 'Yarış', Sports: 'Spor', Indie: 'Indie', Platformer: 'Platform', Fighting: 'Dövüş', Arcade: 'Arcade', Casual: 'Casual', Family: 'Aile', 'Massively Multiplayer': 'Çok Oyunculu', 'Board Games': 'Masa Oyunu', Educational: 'Eğitim', Card: 'Kart' };

  /* ---- IndexedDB önbelleği ---- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('TastifyMetaCache', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  async function cget(k) { try { const d = await db(); return await new Promise((res) => { const q = d.transaction('m').objectStore('m').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } }
  async function cput(k, v) { try { const d = await db(); return await new Promise((res) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); }); } catch (e) { return false; } }

  const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  async function jget(url, ms) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms || 9000);
    try { const r = await fetch(url, { signal: ctrl.signal }); if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; } return await r.json(); } finally { clearTimeout(t); }
  }
  const uniq = (a) => [...new Set(a)];

  /* ---- Kaynak bazlı arama ---- */
  async function tmdbLookup(type, title, year, tmdbId, strict) {
    const kind = type === 'series' ? 'tv' : 'movie', map = type === 'series' ? TV_G : MOVIE_G, key = TMDB_KEY();
    if (!key) return null;
    let hit = null;
    if (tmdbId) {
      const d = await jget(`https://api.themoviedb.org/3/${kind}/${tmdbId}?api_key=${key}&language=tr-TR`);
      hit = { id: d.id, title: d.title || d.name, poster_path: d.poster_path, overview: d.overview, date: d.release_date || d.first_air_date, genres: uniq((d.genres || []).flatMap((g) => map[g.id] || [g.name])), va: d.vote_average, vc: d.vote_count, rt: d.runtime || (d.episode_run_time || [])[0] || 0 };
    } else {
      const yq = (yy) => (yy ? (kind === 'tv' ? `&first_air_date_year=${yy}` : `&year=${yy}`) : '');
      let list = [];
      // yıl tam tutmazsa (festival/vizyon yılı farkı) ±1 yıl denenir; yanlış yılın popüler yapımına düşülmez
      for (const yy of (year ? [year, +year - 1, +year + 1] : [''])) {
        const d = await jget(`https://api.themoviedb.org/3/search/${kind}?api_key=${key}&language=tr-TR&query=${encodeURIComponent(title)}${yq(yy)}`);
        list = (d && d.results) || []; if (list.length) break;
      }
      const nt = norm(title);
      const exact = list.find((r) => norm(r.title || r.name) === nt || norm(r.original_title || r.original_name) === nt);
      const m = exact || (strict ? null : ((year ? list[0] : null) || list.find((r) => r.poster_path)));
      if (!m) return { none: true };
      hit = { id: m.id, title: m.title || m.name, poster_path: m.poster_path, overview: m.overview, date: m.release_date || m.first_air_date, genres: uniq((m.genre_ids || []).flatMap((g) => map[g] || [])), va: m.vote_average, vc: m.vote_count };
    }
    return { tmdbId: hit.id, image: hit.poster_path ? IMG + hit.poster_path : '', desc: hit.overview || '', year: (hit.date || '').slice(0, 4), genres: hit.genres, altTitle: hit.title || '', gr: hit.vc > 0 && hit.va ? Math.round(hit.va * 10) : null, len: hit.rt || 0, lenU: hit.rt ? 'm' : '' };
  }
  async function bookLookup(title, author, strict) {
    const q = encodeURIComponent(title + (author ? ' ' + author : ''));
    const d = await jget(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=5&fields=title,author_name,first_publish_year,subject,cover_i,first_sentence,number_of_pages_median,ratings_average`);
    const nt = norm(title);
    const m = (d.docs || []).find((x) => norm(x.title) === nt) || (strict ? null : (d.docs || [])[0]);
    if (!m) return { none: true };
    const subj = (m.subject || []).slice(0, 40).join(' | ');
    const genres = uniq(BOOK_MAP.filter(([re]) => re.test(subj)).map(([, g]) => g)).slice(0, 5);
    return { image: m.cover_i ? `https://covers.openlibrary.org/b/id/${m.cover_i}-L.jpg` : '', year: m.first_publish_year ? String(m.first_publish_year) : '', genres, desc: '', altTitle: m.title || '', len: m.number_of_pages_median || 0, lenU: m.number_of_pages_median ? 'p' : '', gr: m.ratings_average ? Math.round(m.ratings_average * 20) : null };
  }
  async function musicLookup(title, artist, strict) {
    const d = await jget(`https://itunes.apple.com/search?term=${encodeURIComponent(title + (artist ? ' ' + artist : ''))}&entity=album&limit=8`);
    const nt = norm(title);
    const m = (d.results || []).find((x) => norm(x.collectionName) === nt || norm(x.collectionName).startsWith(nt + ' ')) || (strict ? null : (d.results || [])[0]);
    if (!m) return { none: true };
    return { image: (m.artworkUrl100 || '').replace('100x100bb', '600x600bb'), year: (m.releaseDate || '').slice(0, 4), genres: m.primaryGenreName ? [m.primaryGenreName] : [], altTitle: m.collectionName || '' };
  }
  async function gameLookup(title, strict) {
    const key = CFG.rawgKey;
    if (!key) { // anahtarsız: CheapShark ile Steam kimliği bul → Steam kapağı
      const d = await jget(`https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(title)}&limit=6`);
      const nt0 = norm(title); const g = (d || []).find((x) => norm(x.external) === nt0) || (strict ? null : (d || [])[0]);
      if (!g || !g.steamAppID) return { none: true };
      return { image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.steamAppID}/library_600x900.jpg`, genres: [], altTitle: g.external, steamId: g.steamAppID };
    }
    const d = await jget(`https://api.rawg.io/api/games?key=${key}&search=${encodeURIComponent(title)}&page_size=5`);
    const nt = norm(title);
    const m = (d.results || []).find((x) => norm(x.name) === nt) || (d.results || []).find((x) => norm(x.name).startsWith(nt + ' ')) || (strict ? null : (d.results || [])[0]);
    if (!m) return { none: true };
    return { image: m.background_image || '', year: (m.released || '').slice(0, 4), genres: uniq((m.genres || []).map((g) => GAME_MAP[g.name] || g.name)), altTitle: m.name, gr: m.metacritic || (m.rating ? Math.round(m.rating * 20) : null), len: m.playtime ? m.playtime * 60 : 0, lenU: m.playtime ? 'm' : '' };
  }

  async function lookup(type, title, o) {
    o = o || {};
    const key = `v5|${type}|${norm(title)}|${o.year || ''}|${o.tmdbId || ''}|${o.strict ? 's' : ''}`;
    const c = await cget(key);
    if (c && (Date.now() - c.at < 30 * 864e5)) return c.v;
    let v = null;
    try {
      if (type === 'movies' || type === 'series') v = await tmdbLookup(type, title, o.year, o.tmdbId, o.strict);
      else if (type === 'comics') v = await bookLookup(title, o.artist, o.strict);
      else if (type === 'music') v = await musicLookup(title, o.artist, o.strict);
      else if (type === 'games') v = await gameLookup(title, o.strict);
    } catch (e) { return { error: true }; }       // ağ hatası: önbelleğe yazma, sonra tekrar denenir
    if (v && !v.noKey) await cput(key, { at: Date.now(), v });
    return v || { none: true };
  }

  /* ---- arka plan zenginleştirme (tür boş olan içerikler) ---- */
  let running = false;
  const state = { done: 0, total: 0 };
  function chip(text) {
    let el = document.getElementById('tf-enrich');
    if (!text) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'tf-enrich'; el.style.cssText = 'position:fixed;left:12px;bottom:84px;z-index:55;padding:6px 12px;border-radius:999px;background:#161122;border:1px solid rgba(132,204,22,.45);color:#BEF264;font:700 11px "DM Sans",sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)'; document.body.appendChild(el); }
    el.textContent = text;
  }
  async function enrichLibrary(opts) {
    opts = opts || {};
    if (running) return; running = true;
    try {
      const now = Date.now();
      const todo = [];
      appState.collections.forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => {
        const type = typeOf(cat);
        const needsGenre = !(it.genres && it.genres.length), needsImg = !it.image || it.image.startsWith('data:image/svg') || /placehold|placeholder/i.test(it.image);
        if (!(needsGenre || needsImg)) return;
        if (it.enriched && now - it.enriched < 3 * 864e5 && !opts.force) return;
        if (type === 'games' && !CFG.rawgKey && !needsImg) return;
        todo.push({ it, type });
      })));
      state.total = todo.length; state.done = 0;
      if (!todo.length) return;
      let i = 0, dirty = 0, errs = 0;
      const worker = async () => {
        while (i < todo.length && errs < 12) {
          const { it, type } = todo[i++];
          const artist = type === 'music' || type === 'comics' ? String(it.subtitle || '').split('•')[0].trim() : '';
          const v = await lookup(type, it.title, { year: it.year, tmdbId: it.tmdbId, artist });
          if (v && v.error) errs++;
          else {
            if (v && !v.none) {
              if (v.genres && v.genres.length) it.genres = v.genres;
              if (v.image && (!it.image || /placeholder|placehold|^data:image\/svg/i.test(it.image))) it.image = v.image;
              if (v.desc && !it.desc) it.desc = v.desc;
              if (v.year && !it.year) it.year = v.year;
              if (v.tmdbId && !it.tmdbId) it.tmdbId = v.tmdbId;
              if (v.altTitle && !it.altTitle && norm(v.altTitle) !== norm(it.title)) it.altTitle = v.altTitle;
            }
            it.enriched = Date.now(); dirty++;
          }
          state.done++;
          if (opts.onProgress) opts.onProgress(state.done, state.total);
          chip(`Tür verileri hazırlanıyor… ${state.done}/${state.total}`);
          if (dirty >= 60) { dirty = 0; savePersistentState(appState, true); }
        }
      };
      await Promise.all(Array.from({ length: opts.concurrency || 4 }, worker));
      await savePersistentState(appState, true);
      window.dispatchEvent(new CustomEvent('tastify:enriched'));
    } finally { running = false; setTimeout(() => chip(''), 1500); }
  }
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
  document.addEventListener('DOMContentLoaded', () => {
    const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { clearInterval(iv); setTimeout(() => idle(() => enrichLibrary()), 2500); } }, 200);
  });
  // sıralama için süre/genel puan: öğe başına bir kez sorgulanır (it.mAt), sonuç öğeye yazılır
  async function metrics(items, onProgress) {
    const todo = items.filter((it) => !it.mAt && (it.len === undefined || !it.len || it.gr == null) && it.__type);
    let done = 0;
    const next = async () => { for (;;) { const it = todo.shift(); if (!it) return; try {
      const v = await lookup(it.__type, it.title, { year: it.year, tmdbId: it.tmdbId, artist: it.subtitle, strict: true });
      if (v && !v.error && !v.none) { if (!it.len && v.len) { it.len = v.len; it.lenU = v.lenU; } if (it.gr == null && v.gr != null) it.gr = v.gr; if (!it.year && v.year) it.year = v.year; it.mAt = Date.now(); }
      else if (v && v.none) it.mAt = Date.now();
    } catch (e) {} done++; if (onProgress) onProgress(done); } };
    await Promise.all([next(), next(), next(), next(), next()]);
  }
  window.TastifyMeta = { metrics, cget, cput, jget, lookup, enrichLibrary, norm, state, TV_G, MOVIE_G };
})();
