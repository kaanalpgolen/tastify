/* Tastify katalog: kategori başına ~1000 içerik (sayfalı, sonsuz kaydırma, önbellekli) + kapak onarımı. */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const M = () => window.TastifyMeta;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TTL = 12 * 3600e3;
  const TMDB = () => (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
  const ALTS = new Map(); // kaynak url → alternatif url listesi
  const STORES = ['us', 'gb', 'tr', 'de', 'fr', 'jp', 'br', 'mx', 'ca', 'au', 'es', 'it', 'nl', 'se', 'kr', 'in'];
  const BOOK_SUBJ = [['Kurgu', 'fiction'], ['Bilim Kurgu', 'science_fiction'], ['Fantastik', 'fantasy'], ['Gizem', 'mystery_and_detective_stories'], ['Romantik', 'romance'], ['Tarih', 'history'], ['Gerilim', 'thrillers'], ['Korku', 'horror'], ['Biyografi', 'biography'], ['Klasik', 'classic_literature'], ['Felsefe', 'philosophy'], ['Grafik Roman', 'graphic_novels']];
  const MUSIC_G = ['Pop', 'Rock', 'Hip-Hop/Rap', 'Electronic', 'R&B/Soul', 'Alternative', 'Jazz', 'Klasik', 'Country', 'Latin', 'Metal', 'Indie'];
  const GAME_G = ['Aksiyon', 'Macera', 'Rol Yapma', 'Nişancı', 'Strateji', 'Bulmaca', 'Simülasyon', 'Yarış', 'Spor', 'Indie', 'Platform', 'Dövüş'];
  const RAWG_ID = { Aksiyon: 'action', Macera: 'adventure', 'Rol Yapma': 'role-playing-games-rpg', Nişancı: 'shooter', Strateji: 'strategy', Bulmaca: 'puzzle', Simülasyon: 'simulation', Yarış: 'racing', Spor: 'sports', Indie: 'indie', Platform: 'platformer', Dövüş: 'fighting' };
  const norm = (s) => (M() ? M().norm(s) : String(s).toLowerCase());

  async function getJson(url) {
    const hit = await M().cget('u:' + url);
    if (hit && Date.now() - hit.at < TTL) return hit.v;
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
    try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) return null; const v = await r.json(); await M().cput('u:' + url, { at: Date.now(), v }); return v; } catch (e) { return null; } finally { clearTimeout(t); }
  }
  const tmdbG = (type) => { const map = type === 'series' ? M().TV_G : M().MOVIE_G; const names = {}; Object.keys(map).forEach((id) => { if (map[id].length === 1) names[map[id][0]] = id; }); return names; };

  /* ---- kaynak sayfalayıcılar: pageIdx → [{title,subtitle,image,rating,genres}] ---- */
  const SRC = {
    async movies(i, g) { return tmdbPage('movies', i, g); },
    async series(i, g) { return tmdbPage('series', i, g); },
    async comics(i, g) {
      const subj = g ? BOOK_SUBJ.find((x) => x[0] === g)[1] : BOOK_SUBJ[i % BOOK_SUBJ.length][1];
      const page = g ? i + 1 : Math.floor(i / BOOK_SUBJ.length) + 1;
      const d = await getJson(`https://openlibrary.org/search.json?q=${encodeURIComponent('subject:"' + subj.replace(/_/g, ' ') + '"')}&sort=readinglog&limit=60&page=${page}&fields=title,author_name,cover_i,first_publish_year,ratings_average`);
      let out = ((d && d.docs) || []).filter((w) => w.cover_i).map((w) => ({ title: w.title, subtitle: [w.first_publish_year || '', (w.author_name || [])[0] || 'Kitap'].filter(Boolean).join(' • '), image: `https://covers.openlibrary.org/b/id/${w.cover_i}-L.jpg`, rating: w.ratings_average ? Math.round(w.ratings_average * 20) : null, genres: [BOOK_SUBJ.find((x) => x[1] === subj)[0]] }));
      if (!out.length) { // yedek: Google Books
        const gb = await getJson(`https://www.googleapis.com/books/v1/volumes?q=subject:${encodeURIComponent(subj.replace(/_/g, ' '))}&orderBy=relevance&maxResults=40&startIndex=${(page - 1) * 40}`);
        out = ((gb && gb.items) || []).filter((v) => v.volumeInfo && v.volumeInfo.imageLinks).map((v) => ({ title: v.volumeInfo.title, subtitle: [(v.volumeInfo.publishedDate || '').slice(0, 4), (v.volumeInfo.authors || [])[0]].filter(Boolean).join(' • '), image: v.volumeInfo.imageLinks.thumbnail.replace('http://', 'https://').replace('zoom=1', 'zoom=2'), rating: v.volumeInfo.averageRating ? Math.round(v.volumeInfo.averageRating * 20) : null, genres: [] }));
      }
      return out;
    },
    async music(i, g) { return window.TastifyTrending ? window.TastifyTrending.musicPage(i, g) : []; },
    async games(i, g) {
      if (CFG.rawgKey) {
        const d = await getJson(`https://api.rawg.io/api/games?key=${CFG.rawgKey}&ordering=-added&page_size=40&page=${i + 1}${g && RAWG_ID[g] ? '&genres=' + RAWG_ID[g] : ''}`);
        return ((d && d.results) || []).filter((x) => x.background_image).map((x) => ({ title: x.name, subtitle: ['PC / Konsol', (x.released || '').slice(0, 4)].filter(Boolean).join(' • '), image: x.background_image, rating: x.metacritic || (x.rating ? Math.round(x.rating * 20) : null), genres: (x.genres || []).map((y) => y.name) }));
      }
      if (g) return [];
      const d = await getJson(`https://www.cheapshark.com/api/1.0/deals?storeID=1&sortBy=Metacritic&pageSize=60&pageNumber=${i}&onSale=0`);
      return (Array.isArray(d) ? d : []).filter((x) => x.steamAppID).map((x) => { const base = `https://cdn.cloudflare.steamstatic.com/steam/apps/${x.steamAppID}`; const img = `${base}/library_600x900.jpg`; ALTS.set(img, [`${base}/header.jpg`, x.thumb].filter(Boolean)); return { title: x.title, subtitle: `PC • Metacritic ${x.metacriticScore || '-'}`, image: img, rating: Number(x.metacriticScore) || null, genres: [] }; });
    }
  };
  const albumFromItunes = (a) => ({ title: a.collectionName, subtitle: [a.artistName, (a.releaseDate || '').slice(0, 4)].filter(Boolean).join(' • '), image: (a.artworkUrl100 || '').replace('100x100bb', '600x600bb'), rating: null, genres: a.primaryGenreName ? [a.primaryGenreName] : [] });
  async function tmdbPage(type, i, g) {
    const kind = type === 'series' ? 'tv' : 'movie', ids = tmdbG(type), gid = g && ids[g];
    const url = gid ? `https://api.themoviedb.org/3/discover/${kind}?api_key=${TMDB()}&language=tr-TR&sort_by=popularity.desc&with_genres=${gid}&page=${i + 1}` : `https://api.themoviedb.org/3/${kind}/popular?api_key=${TMDB()}&language=tr-TR&page=${i + 1}`;
    const d = await getJson(url); const map = type === 'series' ? M().TV_G : M().MOVIE_G;
    return ((d && d.results) || []).filter((m) => m.poster_path).map((m) => ({ title: m.title || m.name, altTitle: m.original_title || m.original_name || '', subtitle: [(m.release_date || m.first_air_date || '').slice(0, 4), type === 'series' ? 'Dizi' : 'Film'].filter(Boolean).join(' • '), image: 'https://image.tmdb.org/t/p/w500' + m.poster_path, rating: Math.round((m.vote_average || 0) * 10), genres: [...new Set((m.genre_ids || []).flatMap((x) => map[x] || []))], tmdbId: m.id }));
  }
  const MAXPAGE = { movies: 50, series: 50, comics: 60, music: 16 + 58, games: 40 };
  const genresFor = (type) => (type === 'movies' || type === 'series' ? Object.keys(tmdbG(type)) : type === 'comics' ? BOOK_SUBJ.map((x) => x[0]) : type === 'music' ? MUSIC_G : CFG.rawgKey ? GAME_G : []);

  function pager(type, genre) {
    const seen = new Set(); const st = { items: [], page: 0, done: false, loading: null, type, genre };
    let empty = 0;
    st.next = () => st.loading || (st.loading = (async () => {
      try {
        let added = 0, guard = 0;
        if (!genre && !st.seeded && window.TastifyTrending) { // gündemdeki (kürasyonlu) yapımlar en üstte
          st.seeded = true;
          try { (await window.TastifyTrending.curated(type)).forEach((it) => { const k = norm(it.title); if (k && !seen.has(k)) { seen.add(k); st.items.push(it); added++; } }); } catch (e) {}
        }
        while (!st.done && added < 20 && guard++ < 6) {
          if (st.page >= MAXPAGE[type]) { st.done = true; break; }
          const batch = await SRC[type](st.page++, genre);
          if (!batch.length) { if (++empty >= 2) st.done = true; continue; }
          batch.forEach((it) => { const k = norm(it.title); if (!k || seen.has(k) || !it.image) return; seen.add(k); st.items.push(it); added++; });
        }
      } finally { st.loading = null; }
      return st.items;
    })());
    return st;
  }

  /* ---- Tam ekran popüler katalog ---- */
  window.openPopularOverlay = function (cat) {
    const type = typeOf(cat.id);
    openOverlay(cat.popularTitle, (body) => {
      body.innerHTML = `<div class="tfc-bar" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><input class="tfc-q" placeholder="Katalogda ara…" style="flex:1;min-width:180px;background:#0D0A14;border:1px solid #7c3aed55;border-radius:12px;padding:9px 12px;color:#fff;font-size:13px;outline:none"/><span class="tfc-count" style="font-size:12px;color:#c4b5fd"></span></div>
        <div class="tfc-chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px"></div><div class="tfc-grid ${tileGridClass(cat.id)}"></div><div class="tfc-sent" style="height:60px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#c4b5fd"></div>`;
      const grid = body.querySelector('.tfc-grid'), sent = body.querySelector('.tfc-sent'), cnt = body.querySelector('.tfc-count'), chips = body.querySelector('.tfc-chips'), qi = body.querySelector('.tfc-q');
      let pg = pager(type, null), rendered = 0, query = '', genre = null, io = null, busy = false;
      const chipBtn = (label, on) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = `border:1px solid ${on ? '#a3e635' : '#7c3aed66'};background:${on ? '#a3e635' : '#161122'};color:${on ? '#0d0a14' : '#e9e3ff'};border-radius:99px;padding:5px 12px;font:700 11px "DM Sans",sans-serif;cursor:pointer`; return b; };
      const gs = genresFor(type);
      const paintChips = () => { chips.innerHTML = ''; if (!gs.length) { chips.innerHTML = type === 'games' ? '<span style="font-size:11px;color:#a78bfa99">Tür filtresi için config.js içine RAWG anahtarı ekle.</span>' : ''; return; } [null, ...gs].forEach((g) => { const b = chipBtn(g || 'Tümü', g === genre); b.addEventListener('click', () => { genre = g; reset(); }); chips.appendChild(b); }); };
      const visible = () => (query ? pg.items.filter((it) => norm(it.title + ' ' + it.subtitle).includes(norm(query))) : pg.items);
      const paint = () => { const list = visible(); const slice = list.slice(rendered, rendered + 60); slice.forEach((it, k) => grid.appendChild(buildCoverTile(it, cat.id, { rank: query || genre ? 0 : rendered + k + 1, note: it.trend ? it.note : '' }))); rendered += slice.length; cnt.textContent = `${list.length}${pg.done ? '' : '+'} ${typeNoun(cat.id)}`; };
      const more = async () => {
        if (busy) return; busy = true;
        try {
          if (rendered < visible().length) paint();
          else if (!pg.done) { sent.textContent = 'Yükleniyor…'; await pg.next(); paint(); if (query && rendered === 0 && !pg.done) { /* sonraki sayfa */ } }
          if (pg.done && rendered >= visible().length) {
            if (rendered) sent.textContent = 'Hepsi bu kadar.';
            else if (query) sent.textContent = 'Sonuç bulunamadı.';
            else { sent.innerHTML = 'Katalog kaynağına şu an ulaşılamadı. '; const rb = document.createElement('button'); rb.type = 'button'; rb.textContent = 'Yeniden dene'; rb.style.cssText = 'margin-left:8px;padding:6px 12px;border-radius:10px;background:#a3e635;color:#0d0a14;font:800 11px sans-serif;cursor:pointer'; rb.onclick = () => { reset(); }; sent.appendChild(rb); }
          } else sent.textContent = '';
        } finally { busy = false; }
        if (io && !(pg.done && rendered >= visible().length)) { io.unobserve(sent); io.observe(sent); }  // hâlâ görünürse yeniden tetikle
        else if (!io) { const r = sent.getBoundingClientRect(); if (r.top < innerHeight + 200 && !(pg.done && rendered >= visible().length)) setTimeout(more, 30); }
      };
      const reset = () => { grid.innerHTML = ''; rendered = 0; pg = pager(type, genre); paintChips(); more(); };
      qi.addEventListener('input', () => { query = qi.value.trim(); grid.innerHTML = ''; rendered = 0; more(); });
      const scroller = document.getElementById('overlay-view');
      if ('IntersectionObserver' in window) { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) more(); }, { root: scroller, rootMargin: '600px' }); io.observe(sent); }
      else { const b = document.createElement('button'); b.textContent = 'Daha Fazla Göster'; b.onclick = more; sent.appendChild(b); }
      const stat = (POPULAR_CATALOG[type] || []);
      paintChips(); more();
      window.__tfcState = () => ({ items: pg.items.length, rendered, dom: grid.children.length, done: pg.done });
    });
  };

  /* Kapak onarımı artık tastify-covers.js içinde (hem kırık hem 1x1 boş görselleri çözer). */
  window.TastifyCatalog = { pager, genresFor, ALTS };
})();
