/* Tastify kapak onarımı.
   Sorun: sabit Open Library / Steam adresleri bazı içerikler için 404 döner ya da 1x1 boş görsel verir; liste boş görünür.
   Çözüm: sayfadaki HER <img> (alt = başlık) yüklenemezse ya da boş gelirse, kategoriye göre sırayla şu kaynaklar denenir:
     oyun  : Steam (tüm CDN adresleri, dikey → yatay) → CheapShark → RAWG (anahtar varsa) → Wikipedia
     kitap : Open Library arama → Google Books → Wikipedia
     müzik : iTunes arama
     film/dizi: TMDB arama → TVMaze (dizi) → Wikipedia
   Bulunan adres önbelleğe (IndexedDB) ve raftaki içeriğe yazılır; hiçbiri bulunamazsa kategoriye uygun tasarımlı
   bir yer tutucu çizilir (sahte afiş uydurulmaz). */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const M = () => window.TastifyMeta;
  const norm = (s) => (M() ? M().norm(s) : String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
  const STEAM_HOSTS = ['cdn.cloudflare.steamstatic.com', 'shared.akamai.steamstatic.com'];
  const TTL = 14 * 864e5, NEG_TTL = 864e5;

  /* ---- yardımcılar ---- */
  function jget(url, ms) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 9000);
    return fetch(url, { signal: c.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(t));
  }
  function loads(url, ms) { // görsel gerçekten yükleniyor mu (ve 1x1 değil mi)?
    return new Promise((res) => {
      const im = new Image(); let done = false;
      const fin = (v) => { if (!done) { done = true; clearTimeout(t); res(v); } };
      const t = setTimeout(() => fin(false), ms || 9000);
      im.onload = () => fin(im.naturalWidth > 2 && im.naturalHeight > 2);
      im.onerror = () => fin(false);
      im.src = url;
    });
  }
  async function firstLoading(urls) { for (const u of urls) { if (u && await loads(u)) return u; } return ''; }
  const steamId = (u) => { const m = /\/apps\/(\d+)\//.exec(u || ''); return m ? m[1] : ''; };
  const steamVariants = (id) => {
    const out = [];
    STEAM_HOSTS.forEach((h) => out.push(`https://${h}/steam/apps/${id}/library_600x900.jpg`));   // dikey kapak
    STEAM_HOSTS.forEach((h) => out.push(`https://${h}/steam/apps/${id}/header.jpg`));           // yoksa yatay kutu görseli
    return out;
  };
  const typeFromUrl = (u) => (/steamstatic|steam|rawg\.io|cheapshark/.test(u) ? 'games' : /mzstatic|itunes|apple/.test(u) ? 'music' : /openlibrary|books\.google|googleusercontent|archive\.org/.test(u) ? 'comics' : /tmdb|themoviedb|tvmaze/.test(u) ? 'movies' : '');
  const wp = (a, nt) => a === nt || a.startsWith(nt + ' ');   // tam kelime öneki: “gta vi” ≠ “gta vice city”
  const SUFFIX = { games: ' video game', comics: ' novel', movies: ' film', series: ' television series', music: ' album' };

  /* ---- kaynak bazlı adaylar (her biri bir adres listesi döndürür) ---- */
  async function wiki1(query, title) {
    const d = await jget(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=600`);
    const pages = d && d.query && d.query.pages ? Object.values(d.query.pages).sort((a, b) => (a.index || 9) - (b.index || 9)) : [];
    const nt = norm(title).split(' ').slice(0, 3).join(' ');
    return pages.filter((p) => p.thumbnail && norm(p.title).includes(nt)).map((p) => p.thumbnail.source);
  }
  async function wiki(type, title, hint) {
    const a = await wiki1(title + (SUFFIX[type] || '') + (hint ? ' ' + hint : ''), title);
    if (a.length) return a;
    const b = await wiki1(title + (SUFFIX[type] || ''), title);          // yazar adı yanlış yazıldıysa
    return b.length ? b : wiki1(title, title);
  }
  const SOURCES = {
    async games(title, o) {
      const urls = []; const nt = norm(title); const wp = (a) => a === nt || a.startsWith(nt + ' ');
      if (CFG.rawgKey) {                                        // oyun görselleri önce RAWG'den; yalnızca adı birebir uyanlar
        const r = await jget(`https://api.rawg.io/api/games?key=${CFG.rawgKey}&search=${encodeURIComponent(title)}&page_size=6`);
        const list = (r && r.results) || [];
        const m = list.find((x) => norm(x.name) === nt) || list.find((x) => wp(norm(x.name)));
        if (m && m.background_image) urls.push(m.background_image);
      }
      if (!urls.length) {
        const id0 = steamId(o.url);                             // kataloğun kendi Steam adresi (yalnızca RAWG bulamazsa)
        if (id0) urls.push(...steamVariants(id0));
        const d = await jget(`https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(title)}&limit=5`);
        const hit = (Array.isArray(d) ? d : []).find((x) => norm(x.external) === nt) || null;   // bulanık eşleşme yok: "…VI" ≠ "…Vice City"
        if (hit && hit.steamAppID && hit.steamAppID !== id0) urls.push(...steamVariants(hit.steamAppID));
      }
      return { urls, more: () => wiki('games', title) };
    },
    async comics(title, o) {
      const urls = [];
      const d = await jget(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}${o.author ? '&author=' + encodeURIComponent(o.author) : ''}&limit=6&fields=title,cover_i,isbn,editions`);
      const nt = norm(title);
      let docs = ((d && d.docs) || []).filter((x) => x.cover_i);
      if (!docs.length && o.author) { const d2 = await jget(`https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=6&fields=title,cover_i`); docs = ((d2 && d2.docs) || []).filter((x) => x.cover_i && norm(x.title) === nt); }
      (docs.filter((x) => norm(x.title) === nt).concat(docs)).slice(0, 3).forEach((x) => { urls.push(`https://covers.openlibrary.org/b/id/${x.cover_i}-L.jpg?default=false`, `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg?default=false`); });
      const g = await jget(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent('intitle:"' + title + '"' + (o.author ? ' inauthor:"' + o.author + '"' : ''))}&maxResults=5&printType=books`);
      const gadd = (g2) => ((g2 && g2.items) || []).forEach((v) => { const l = v.volumeInfo && v.volumeInfo.imageLinks; if (l && norm(v.volumeInfo.title || '').startsWith(nt.split(' ').slice(0, 2).join(' '))) { const u = (l.thumbnail || l.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', ''); if (u) urls.push(u.replace('zoom=1', 'zoom=2')); } });
      gadd(g);
      if (!urls.length) gadd(await jget(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent('intitle:"' + title + '"')}&maxResults=8&printType=books&orderBy=relevance`));
      return { urls, more: () => wiki('comics', title, o.author) };
    },
    async music(title, o) {
      const d = await jget(`https://itunes.apple.com/search?term=${encodeURIComponent(title + (o.author ? ' ' + o.author : ''))}&entity=album&limit=6`);
      const nt = norm(title);
      const list = ((d && d.results) || []).filter((x) => x.artworkUrl100);
      const best = list.filter((x) => wp(norm(x.collectionName), nt)).concat(list);
      return { urls: best.slice(0, 3).map((x) => x.artworkUrl100.replace('100x100bb', '600x600bb')), more: () => wiki('music', title, o.author) };
    },
    async movies(title, o, kind) {
      const urls = []; const key = (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
      const nt = norm(title);
      if (key) {
        for (const k of (kind === 'series' ? ['tv', 'movie'] : ['movie', 'tv'])) {
          const d = await jget(`https://api.themoviedb.org/3/search/${k}?api_key=${key}&language=tr-TR&query=${encodeURIComponent(title)}`);
          const list = ((d && d.results) || []).filter((x) => x.poster_path);
          const best = list.find((x) => norm(x.title || x.name) === nt || norm(x.original_title || x.original_name) === nt) || list[0];
          if (best) { urls.push('https://image.tmdb.org/t/p/w500' + best.poster_path); break; }
        }
      }
      if (kind === 'series') { const t = await jget(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`); if (t && t.image) urls.push((t.image.original || t.image.medium || '').replace(/^http:/, 'https:')); }
      return { urls, more: () => wiki(kind === 'series' ? 'series' : 'movies', title) };
    }
  };

  /* ---- çözümleyici: önbellek + sınırlı eşzamanlılık ---- */
  const pending = new Map(); let active = 0; const queue = [];
  const slot = () => new Promise((res) => { const go = () => { active++; res(); }; if (active < 6) go(); else queue.push(go); });
  const free = () => { active--; const n = queue.shift(); if (n) n(); };
  const placeholderFor = (title, type) => (window.TastifyTrending ? window.TastifyTrending.placeholder(title, type === 'series' ? 'series' : type) : (typeof placeholderCover === 'function' ? placeholderCover(title, 600) : ''));

  async function resolve(type, title, o) {
    o = o || {};
    const key = 'cov2|' + type + '|' + norm(title);
    if (pending.has(key)) return pending.get(key);
    const job = (async () => {
      const c = M() && await M().cget(key);
      if (c && Date.now() - c.at < (c.url ? TTL : NEG_TTL)) { if (c.url && (c.url.startsWith('data:') || await loads(c.url))) return c.url; if (!c.url) return ''; }
      await slot();
      try {
        if (o.alive && !o.alive()) return null;                 // ekrandan kalktıysa (overlay kapandı) boşuna arama yapma
        const src = SOURCES[type === 'series' ? 'movies' : type]; if (!src) return '';
        let url = '';
        const r = await src(title, o, type);
        url = await firstLoading(r.urls.filter((u) => u && u !== o.url));
        if (!url && r.more) { try { url = await firstLoading((await r.more()).filter((u) => u !== o.url)); } catch (e) {} }
        if (M()) await M().cput(key, { at: Date.now(), url });
        return url;
      } finally { free(); }
    })();
    pending.set(key, job); job.finally(() => setTimeout(() => pending.delete(key), 3000));
    return job;
  }

  /* ---- bulunan adresi raflara / popüler listeye yaz ---- */
  const saveSoon = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) savePersistentState(appState, true); }, 1500); }; })();
  function persist(oldUrl, newUrl) {
    try {
      appState.collections.forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => { if (it.image === oldUrl) { it.image = newUrl; saveSoon(); } })));
      Object.keys(POPULAR_CATALOG).forEach((t) => POPULAR_CATALOG[t].forEach((it) => { if (it.image === oldUrl) it.image = newUrl; }));
    } catch (e) {}
  }

  /* ---- img olaylarını yakala (error: kırık, load: 1x1 boş) ---- */
  const seen = new WeakSet();
  const isPh = (u) => !!u && u.startsWith('data:image/svg') && u.includes('%3C!--tfph--%3E');
  function typeOfImg(img, url) {
    const host = img.closest ? img.closest('[data-cover-type]') : null;
    return img.dataset.coverType || (host && host.dataset.coverType) || typeFromUrl(url) || '';
  }
  async function repair(img) {
    if (seen.has(img) || !img.alt || (img.closest && img.closest('#tf3d'))) return;
    const url = img.getAttribute('src') || ''; const ph = isPh(url);
    const hostEl = img.closest && img.closest('[data-cover-type]');
    if ((!url && !hostEl) || url.startsWith('blob:') || (url.startsWith('data:') && !ph)) return;   // src'si boş olsa da kategori kartındaysa çöz (demo profillerin içerikleri)
    const type = typeOfImg(img, url); if (!type) return;
    seen.add(img);
    // önce kataloğun bildiği alternatifler (varsa)
    const alts = (window.TastifyCatalog && window.TastifyCatalog.ALTS && window.TastifyCatalog.ALTS.get(url)) || [];
    let fixed = alts.length && !ph ? await firstLoading(alts) : '';
    if (!fixed) {
      const sub = img.closest && img.closest('[data-cover-sub]') ? img.closest('[data-cover-sub]').dataset.coverSub : '';
      fixed = await resolve(type, img.alt, { alive: () => document.contains(img), url, author: String(sub || img.dataset.coverAuthor || '').split('•').map((x) => x.trim()).filter((x) => x && !/^\d{4}$/.test(x))[0] || '' });
    }
    if (fixed === null || (!document.contains(img) && !fixed)) { seen.delete(img); return; }
    if (fixed) { img.src = fixed; if (url) persist(url, fixed); }
    else if (!ph) { const p2 = placeholderFor(img.alt, type); if (p2) img.src = p2; }
  }
  document.addEventListener('error', (e) => { const i = e.target; if (i && i.tagName === 'IMG') repair(i); }, true);
  document.addEventListener('load', (e) => { const i = e.target; if (i && i.tagName === 'IMG' && i.naturalWidth <= 2 && i.naturalHeight <= 2 && i.alt) repair(i); }, true);
  // sayfa yüklenmeden önce hata almış görseller
  const nearView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -500 && r.top < innerHeight + 900; };   // ekranda/yakınında olanlar (150 kartın hepsi için istek atma)
  const sweep = () => document.querySelectorAll('img[alt]').forEach((i) => { const u = i.getAttribute('src') || ''; if ((!u && i.closest && i.closest('[data-cover-type]') && nearView(i)) || (u && ((i.complete && i.naturalWidth <= 2) || isPh(u)))) repair(i); });
  setInterval(sweep, 1200);
  // yatay (kutu) görseller dikey kartta kırpılmasın: tam göster
  document.addEventListener('load', (e) => { const i = e.target; if (!i || i.tagName !== 'IMG' || !i.closest) return; const box = i.closest('[data-cover-type]'); if (!box || !i.parentElement || !/aspect-\[2\/3\]/.test(i.parentElement.className)) return; if (i.naturalWidth > i.naturalHeight * 1.05) { i.style.objectFit = 'contain'; i.parentElement.style.background = '#0d0a14'; } }, true);

  /* eski sürümde yanlış eşleşen kayıtlar (GTA VI → Vice City) bir kez düzeltilir */
  (function fixOld() {
    const iv = setInterval(async () => {
      if (typeof stateLoaded === 'undefined' || !stateLoaded || typeof appState === 'undefined') return; clearInterval(iv);
      try {
        const bad = []; appState.collections.forEach((c) => (c.shelves.games || []).forEach((it) => { if (norm(it.title) === 'grand theft auto vi' && /steamstatic|steam\/apps/.test(it.image || '')) bad.push(it); }));
        for (const it of bad) { const u = await resolve('games', it.title, {}); it.image = u || ''; }
        if (bad.length) saveSoon();
      } catch (e) {}
    }, 600);
  })();

  window.TastifyCovers = { resolve, repair, loads, steamVariants, sweep };
})();
