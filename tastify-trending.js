/* Tastify gündem: kürasyonlu güncel popülerler + canlı API sonuçlarını birleştirir.
   - Ana sayfa "Popüler …" satırları ve "Tümünü Göster" ekranı: önce gündemdeki (kürasyonlu) yapımlar, sonra canlı veri.
   - Müzik için sağlam kaynak zinciri: Apple RSS (2 sunucu) → eski iTunes RSS → iTunes arama (her zaman çalışan uç).
   - Hiçbir kapak uydurulmaz: bulunamazsa kategoriye uygun tasarımlı yer tutucu çizilir. */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const M = () => window.TastifyMeta;
  const TYPES = ['movies', 'series', 'comics', 'music', 'games'];
  const TTL = 6 * 3600e3;
  const norm = (s) => (M() ? M().norm(s) : String(s).toLowerCase());
  const STORES = ['us', 'gb', 'tr', 'de', 'fr', 'jp', 'br', 'mx', 'ca', 'au', 'es', 'it', 'nl', 'se', 'kr', 'in'];
  const TERMS = ['top hits 2026', 'pop', 'rock', 'hip hop', 'rap', 'r&b', 'soul', 'electronic', 'dance', 'house', 'techno', 'indie', 'alternative', 'jazz', 'classical', 'country', 'latin', 'reggaeton', 'k-pop', 'metal', 'punk', 'folk', 'blues', 'reggae', 'soundtrack', 'ambient', 'lofi', 'trap', 'drill', 'afrobeats', 'turkish pop', 'türkçe rap', 'arabesk', 'anadolu rock', 'synthwave', 'shoegaze', 'grunge', 'disco', 'funk', 'gospel', 'new wave', 'britpop', 'emo', 'hardcore', 'edm', 'trip hop', 'neo soul', 'bossa nova', 'j-pop', 'bedroom pop', 'hyperpop', 'singer songwriter', 'deluxe edition 2026', 'best of', 'greatest hits', 'live album', 'acoustic', 'christmas'];
  const LS_NS = 'trend:';

  async function getJson(url) {
    try {
      const hit = M() && await M().cget(LS_NS + url);
      if (hit && Date.now() - hit.at < TTL) return hit.v;
    } catch (e) {}
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 10000);
    try {
      const r = await fetch(url, { signal: c.signal }); if (!r.ok) return null;
      const v = await r.json(); try { M() && await M().cput(LS_NS + url, { at: Date.now(), v }); } catch (e) {} return v;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }

  /* ---------- tasarımlı yer tutucu kapak (veri URL'si; hata onarım zincirine girmez) ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAL = { movies: ['#4c1d95', '#7c3aed'], series: ['#1e1b4b', '#6d28d9'], comics: ['#3b0764', '#a21caf'], music: ['#312e81', '#84cc16'], games: ['#1e1b4b', '#84cc16'] };
  function placeholder(title, type, cover) {
    const sq = type === 'music', w = 400, h = sq ? 400 : 600, pal = (cover && cover.gradient) || PAL[type] || PAL.movies;
    const words = String(title).split(/\s+/); const lines = []; let cur = '';
    words.forEach((wd) => { if ((cur + ' ' + wd).trim().length > 14 && cur) { lines.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }); if (cur) lines.push(cur);
    const L = lines.slice(0, 5), fs = L.length > 3 ? 40 : 52, y0 = h / 2 - ((L.length - 1) * fs * 1.1) / 2;
    const tag = (cover && cover.tag) ? `<text x="${w / 2}" y="${h - 36}" text-anchor="middle" font-family="Arial Black,Arial" font-size="22" letter-spacing="6" fill="#fff" opacity=".85">${esc(cover.tag)}</text>` : '';
    const svg = `<!--tfph--><svg xmlns="http://www.w3.org/2000/svg" data-tfph="1" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" rx="8"/>${L.map((l, i) => `<text x="${w / 2}" y="${y0 + i * fs * 1.1}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${fs}" fill="#fff">${esc(l)}</text>`).join('')}${tag}</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ---------- kürasyonlu liste: kapakları çöz ---------- */
  const curCache = {};
  const subtitleOf = (type, c, v) => c.subtitle || [(c.year || (v && v.year) || ''), c.artist || '', ({ movies: 'Film', series: 'Dizi' })[type] || ''].filter(Boolean).join(' • ');
  async function resolveOne(type, c) {
    let v = null;
    if (!c.image) { try { v = await M().lookup(type, c.title, { year: c.year, artist: c.artist, strict: type === 'games' || type === 'comics' }); } catch (e) {} }
    const img = c.image || (v && v.image) || placeholder(c.title, type, c.cover);
    return { title: c.title, altTitle: (v && v.altTitle) || '', subtitle: subtitleOf(type, c, v), image: img, rating: null, genres: (v && v.genres) || [], tmdbId: v && v.tmdbId, note: c.note || 'Gündemde', trend: true, real: !!(c.image || (v && v.image)) };
  }
  function curated(type) {
    if (curCache[type]) return curCache[type];
    const list = ((window.TASTIFY_CURATED || {})[type]) || [];
    curCache[type] = (async () => { const out = []; let i = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (i < list.length) { const k = i++; out[k] = await resolveOne(type, list[k]); } })); return out.filter(Boolean); })();
    return curCache[type];
  }

  /* ---------- müzik: sağlam kaynak zinciri ---------- */
  const mapRss = (a) => ({ title: a.name, subtitle: [a.artistName, (a.releaseDate || '').slice(0, 4)].filter(Boolean).join(' • '), image: (a.artworkUrl100 || '').replace('100x100bb', '600x600bb'), rating: null, genres: (a.genres || []).map((x) => x.name).filter((n) => n && n !== 'Music') });
  const mapSearch = (a) => ({ title: a.collectionName, subtitle: [a.artistName, (a.releaseDate || '').slice(0, 4)].filter(Boolean).join(' • '), image: (a.artworkUrl100 || '').replace('100x100bb', '600x600bb'), rating: null, genres: a.primaryGenreName ? [a.primaryGenreName] : [] });
  async function storefront(cc) {
    for (const host of ['rss.marketingtools.apple.com', 'rss.applemarketingtools.com']) {
      const d = await getJson(`https://${host}/api/v2/${cc}/music/most-played/100/albums.json`);
      const r = d && d.feed && d.feed.results; if (r && r.length) return r.map(mapRss);
    }
    const d = await getJson(`https://itunes.apple.com/${cc}/rss/topalbums/limit=100/json`);
    const e = d && d.feed && d.feed.entry;
    if (Array.isArray(e) && e.length) return e.map((x) => ({ title: x['im:name'].label, subtitle: [x['im:artist'].label, ((x['im:releaseDate'] || {}).label || '').slice(0, 4)].filter(Boolean).join(' • '), image: ((x['im:image'] || []).slice(-1)[0] || {}).label ? x['im:image'].slice(-1)[0].label.replace(/\d+x\d+bb/, '600x600bb') : '', rating: null, genres: x.category && x.category.attributes && x.category.attributes.label && x.category.attributes.label !== 'Music' ? [x.category.attributes.label] : [] }));
    return [];
  }
  async function searchTerm(term) {
    const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=album&limit=200`);
    return ((d && d.results) || []).filter((a) => a.collectionName).map(mapSearch);
  }
  const MUSIC_PAGES = STORES.length + TERMS.length;
  async function musicPage(i, genre) {
    if (genre) { if (i > 0) return []; return searchTerm(genre); }
    if (i < STORES.length) { const r = await storefront(STORES[i]); if (r.length) return r; return searchTerm(TERMS[i % TERMS.length]); }
    return i < MUSIC_PAGES ? searchTerm(TERMS[i - STORES.length]) : [];
  }

  /* ---------- ana sayfa satırları için canlı kısa liste ---------- */
  async function liveHome(type) {
    const tm = (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
    if (type === 'movies' || type === 'series') {
      const kind = type === 'movies' ? 'movie' : 'tv', map = type === 'series' ? M().TV_G : M().MOVIE_G;
      const d = await getJson(`https://api.themoviedb.org/3/trending/${kind}/week?api_key=${encodeURIComponent(tm)}&language=tr-TR`);
      return ((d && d.results) || []).filter((m) => m.poster_path).map((m) => ({ title: m.title || m.name, altTitle: m.original_title || m.original_name || '', subtitle: [(m.release_date || m.first_air_date || '').slice(0, 4), type === 'series' ? 'Dizi' : 'Film'].filter(Boolean).join(' • '), image: 'https://image.tmdb.org/t/p/w500' + m.poster_path, rating: Math.round((m.vote_average || 0) * 10), genres: [...new Set((m.genre_ids || []).flatMap((x) => map[x] || []))], tmdbId: m.id }));
    }
    if (type === 'comics') {
      const d = await getJson('https://openlibrary.org/trending/daily.json?limit=40');
      return ((d && d.works) || []).filter((w) => w.cover_i).map((w) => ({ title: w.title, subtitle: [w.first_publish_year || '', Array.isArray(w.author_name) ? w.author_name[0] : 'Kitap'].filter(Boolean).join(' • '), image: `https://covers.openlibrary.org/b/id/${w.cover_i}-L.jpg`, rating: null }));
    }
    if (type === 'music') { const us = await storefront('us'); return us.length ? us : searchTerm(TERMS[0]); }
    if (type === 'games') {
      const d = await getJson('https://www.cheapshark.com/api/1.0/deals?storeID=1&sortBy=Metacritic&pageSize=30&onSale=0');
      return (Array.isArray(d) ? d : []).filter((x) => x.steamAppID).map((x) => ({ title: x.title, subtitle: `PC • Metacritic ${x.metacriticScore || '-'}`, image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${x.steamAppID}/library_600x900.jpg`, rating: Number(x.metacriticScore) || null }));
    }
    return [];
  }
  const dedupe = (arr) => { const seen = new Set(); return arr.filter((it) => { const k = norm(it.title); if (!k || seen.has(k)) return false; seen.add(k); return !!it.image; }); };
  async function merged(type) { const [c, l] = await Promise.all([curated(type), liveHome(type).catch(() => [])]); return dedupe(c.concat(l)); }

  /* ---------- ana sayfa: Popüler satırlarını güncelle ---------- */
  // Son başarılı gündem listesi tarayıcıda saklanır: yenilemede kendi API listemiz anında görünür (eski sabit liste hiç gösterilmez)
  const CK = 'tastify_pop_v2', CTTL = 12 * 3600e3;
  const slim = (l) => l.filter((x) => /^https?:/.test(x.image || '')).map((x) => ({ title: x.title, subtitle: x.subtitle, image: x.image, rating: x.rating, trend: x.trend }));
  function fromCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CK) || 'null'); if (!c || !c.l) return false;
      let any = false; Object.keys(c.l).forEach((t) => { if (Array.isArray(c.l[t]) && c.l[t].length >= 4 && typeof POPULAR_CATALOG !== 'undefined') { POPULAR_CATALOG[t] = c.l[t]; any = true; } });
      if (any) window.TF_POP_READY = true;
      return any && (Date.now() - c.at < CTTL);
    } catch (e) { return false; }
  }
  const warm = (typeof POPULAR_CATALOG !== 'undefined') ? fromCache() : false;
  let applied = false;
  async function applyHome() {
    if (applied || typeof POPULAR_CATALOG === 'undefined') return; applied = true;
    const got = {};
    await Promise.all(TYPES.map(async (t) => {
      try { const list = (await merged(t)).slice(0, 20); if (list.length >= 4) { POPULAR_CATALOG[t] = list; got[t] = slim(list); } } catch (e) { console.warn('gündem', t, e); }
    }));
    if (Object.keys(got).length) { try { const old = JSON.parse(localStorage.getItem(CK) || 'null') || { l: {} }; localStorage.setItem(CK, JSON.stringify({ at: Date.now(), l: Object.assign(old.l || {}, got) })); } catch (e) {} }
    window.TF_POP_READY = true;   // canlı liste (ya da boşsa iskelet) — eski sabit liste hiçbir zaman çizilmez
    if (typeof currentRoute !== 'undefined' && currentRoute === 'home' && typeof renderHomeView === 'function') renderHomeView();
  }
  // bekleme yok: sayfa açılır açılmaz başlar (eskiden durum yüklenip 0,4 sn daha beklenirdi)
  document.addEventListener('DOMContentLoaded', () => { const iv = setInterval(() => { if (window.TastifyMeta && typeof TYPES !== 'undefined') { clearInterval(iv); if (warm) setTimeout(applyHome, 1500); else applyHome(); } }, 50); });

  window.TastifyTrending = { curated, merged, musicPage, MUSIC_PAGES, placeholder, applyHome, storefront, searchTerm };
})();
