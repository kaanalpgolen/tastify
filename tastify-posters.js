/* Tastify alternatif afiş seçici.
   Bir film/dizi/kitap/oyun/albümün tek bir afişi olmaz; bu pencere ilgili kaynaklardaki TÜM görselleri listeler:
     film & dizi : TMDB /images (dile göre: TR, EN, dil yok) → w500
     kitap       : Open Library (çalışmanın tüm baskı kapakları) + Google Books + Wikipedia
     oyun        : Steam (dikey, kutu, yatay) + CheapShark + RAWG (anahtar varsa ekran görüntüleri) + Wikipedia
     müzik       : iTunes (standart, deluxe, remaster… sürümler)
   Seçilen adres, ekleme formuna (#item-form) ya da detay penceresindeki öğeye uygulanır. */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => (window.TastifyMeta ? TastifyMeta.norm(s) : String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
  const tmdbKey = () => (localStorage.getItem('tastify_tmdb_api_key') || CFG.tmdbKey || '').trim();
  const jget = (url, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 9000); return fetch(url, { signal: c.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(t)); };
  const STEAM = ['cdn.cloudflare.steamstatic.com', 'shared.akamai.steamstatic.com', 'cdn.akamai.steamstatic.com'];
  const LANG = { tr: 'Türkçe', en: 'İngilizce', null: 'Yazısız', ja: 'Japonca', fr: 'Fransızca', de: 'Almanca', es: 'İspanyolca', it: 'İtalyanca', ko: 'Korece', ru: 'Rusça', pt: 'Portekizce', zh: 'Çince' };

  /* ---- kaynaklar: her biri { label, items:[{url, thumb, tag}] } döndürür ---- */
  const SRC = {
    async movies(q, kind) {
      const key = tmdbKey(); if (!key) return { error: 'TMDB anahtarı yok (tastify-config.js → tmdbKey).' };
      const k = kind === 'series' ? 'tv' : 'movie';
      let id = q.tmdbId || '';
      if (!q.pickId) {
        // yıl filtreli + filtresiz (2 sayfa) aranır, birleştirilir: yanlış yıldaki popüler yapım (ör. 2023 “Inside”) doğru (2008) filmi gölgelemesin
        const y = q.year ? (k === 'tv' ? `&first_air_date_year=${q.year}` : `&year=${q.year}`) : '';
        const base = `https://api.themoviedb.org/3/search/${k}?api_key=${key}&language=tr-TR&query=${encodeURIComponent(q.title)}`;
        const pages = await Promise.all([y ? jget(base + y) : null, jget(base), jget(base + '&page=2')]);
        const seenId = new Set(); const all = [];
        pages.forEach((pg) => ((pg && pg.results) || []).forEach((m) => { if (!seenId.has(m.id)) { seenId.add(m.id); all.push(m); } }));
        const nt = norm(q.title), ty = parseInt(q.year, 10) || 0;
        const yr = (m) => parseInt(((m.release_date || m.first_air_date) || '').slice(0, 4), 10) || 0;
        const score = (m) => ((norm(m.title || m.name) === nt || norm(m.original_title || m.original_name) === nt) ? 0 : 100) + (ty && yr(m) ? Math.min(Math.abs(yr(m) - ty), 60) : (ty ? 30 : 0));
        const list = all.map((m, i) => [m, i]).sort((x, z) => (score(x[0]) - score(z[0])) || (x[1] - z[1])).map((x) => x[0]).slice(0, 16);
        q.matches = list.map((m) => { const on = m.original_title || m.original_name; const t = m.title || m.name; return { id: m.id, label: `${t}${on && norm(on) !== norm(t) ? ' / ' + on : ''}${(m.release_date || m.first_air_date) ? ' (' + (m.release_date || m.first_air_date).slice(0, 4) + ')' : ''}` }; });
        const best = list[0];
        id = (q.year ? '' : id) || (best && best.id) || '';   // yıl biliniyorsa kayıtlı (yanlış olabilen) kimlik yerine yıla en yakın eşleşme
      } else id = q.pickId;
      q.activeId = id;
      if (!id) return { items: [] };
      const d = await jget(`https://api.themoviedb.org/3/${k}/${id}/images?api_key=${key}&include_image_language=tr,en,null`);
      const posters = ((d && d.posters) || []).filter((p) => !p.aspect_ratio || (p.aspect_ratio > 0.55 && p.aspect_ratio < 0.8)).slice().sort((a, b) => (b.vote_average - a.vote_average) || (b.vote_count - a.vote_count));
      return { items: posters.slice(0, 80).map((p) => ({ url: 'https://image.tmdb.org/t/p/w500' + p.file_path, thumb: 'https://image.tmdb.org/t/p/w500' + p.file_path, tag: LANG[p.iso_639_1 == null ? 'null' : p.iso_639_1] || String(p.iso_639_1).toUpperCase() })) };
    },
    async comics(q) {
      const items = []; const seen = new Set();
      const add = (url, thumb, tag) => { if (url && !seen.has(url)) { seen.add(url); items.push({ url, thumb: thumb || url, tag }); } };
      const d = await jget(`https://openlibrary.org/search.json?title=${encodeURIComponent(q.title)}${q.author ? '&author=' + encodeURIComponent(q.author) : ''}&limit=6&fields=key,title,author_name,cover_i,first_publish_year`);
      const docs = ((d && d.docs) || []).filter((x) => x.cover_i || x.key);
      const nt = norm(q.title);
      const ordered = docs.filter((x) => norm(x.title) === nt).concat(docs.filter((x) => norm(x.title) !== nt)).slice(0, 3);
      for (const w of ordered) {
        if (w.cover_i) add(`https://covers.openlibrary.org/b/id/${w.cover_i}-L.jpg?default=false`, `https://covers.openlibrary.org/b/id/${w.cover_i}-M.jpg?default=false`, 'Open Library');
        const wk = w.key ? await jget(`https://openlibrary.org${w.key}.json`) : null;
        ((wk && wk.covers) || []).filter((c) => c > 0).slice(0, 30).forEach((c) => add(`https://covers.openlibrary.org/b/id/${c}-L.jpg?default=false`, `https://covers.openlibrary.org/b/id/${c}-M.jpg?default=false`, 'Baskı'));
      }
      const g = await jget(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent('intitle:"' + q.title + '"' + (q.author ? ' inauthor:"' + q.author + '"' : ''))}&maxResults=20&printType=books`);
      ((g && g.items) || []).forEach((v) => { const l = v.volumeInfo && v.volumeInfo.imageLinks; if (l) { const u = (l.thumbnail || l.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', ''); if (u) add(u.replace('zoom=1', 'zoom=2'), u, 'Google Books'); } });
      return { items };
    },
    async games(q) {
      /* Oyunlar yalnızca RAWG'den: Steam / CheapShark adı bulanık eşleştirip yanlış oyunun (ör. GTA VI → Vice City) afişini getiriyordu. */
      const key = CFG.rawgKey; if (!key) return { error: 'RAWG anahtarı yok (tastify-config.js → rawgKey).' };
      const nt = norm(q.title); const wp = (a) => a === nt || a.startsWith(nt + ' ');
      let id = q.pickId || '';
      if (!id) {
        const r = await jget(`https://api.rawg.io/api/games?key=${key}&search=${encodeURIComponent(q.title)}&page_size=8`);
        const list = ((r && r.results) || []).slice(0, 8);
        q.matches = list.map((m) => ({ id: m.id, label: `${m.name}${m.released ? ' (' + m.released.slice(0, 4) + ')' : ''}` }));
        const best = list.find((x) => norm(x.name) === nt) || list.find((x) => wp(norm(x.name)));
        id = (best && best.id) || '';
        if (!id) return { items: [], note: 'RAWG’de bu adla birebir oyun bulunamadı; yukarıdaki eşleşmelerden birini seçebilirsin.' };
      }
      q.activeId = id;
      const items = []; const seen = new Set();
      const add = (url, tag) => { if (url && !seen.has(url)) { seen.add(url); items.push({ url, thumb: url, tag, wide: true }); } };
      const [d, sh] = await Promise.all([jget(`https://api.rawg.io/api/games/${id}?key=${key}`), jget(`https://api.rawg.io/api/games/${id}/screenshots?key=${key}`)]);
      if (d) { add(d.background_image, 'RAWG • ana görsel'); add(d.background_image_additional, 'RAWG • ek görsel'); }
      ((sh && sh.results) || []).slice(0, 24).forEach((s2) => add(s2.image, 'RAWG • görüntü'));
      return { items };
    },
    async music(q) {
      const d = await jget(`https://itunes.apple.com/search?term=${encodeURIComponent(q.title + (q.author ? ' ' + q.author : ''))}&entity=album&limit=25`);
      const seen = new Set(); const items = [];
      ((d && d.results) || []).forEach((a) => { if (!a.artworkUrl100) return; const url = a.artworkUrl100.replace('100x100bb', '600x600bb'); if (seen.has(url)) return; seen.add(url); items.push({ url, thumb: a.artworkUrl100.replace('100x100bb', '300x300bb'), tag: `${a.collectionName} • ${a.artistName}`.slice(0, 40) }); });
      return { items };
    }
  };

  function ensureModal() {
    let m = document.getElementById('poster-picker'); if (m) return m;
    m = document.createElement('div'); m.id = 'poster-picker';
    m.className = 'fixed inset-0 z-[70] hidden items-center justify-center p-4 bg-black/85 backdrop-blur-md';
    m.innerHTML = `<div class="w-full max-w-5xl rounded-3xl bg-[#161122] border border-purple-500/45 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
      <div class="px-5 py-4 border-b border-purple-500/25 flex items-center justify-between gap-3 flex-shrink-0"><div class="min-w-0"><span class="text-[11px] font-bold uppercase tracking-wider text-lime-300">Alternatif afişler</span><h3 id="pp-title" class="text-base font-extrabold text-white truncate"></h3></div>
        <button type="button" id="pp-close" class="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-purple-200 cursor-pointer">✕</button></div>
      <div class="px-5 pt-3 flex flex-wrap items-center gap-2 flex-shrink-0"><input id="pp-q" type="text" placeholder="Başlık" class="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-[#0D0A14] border border-purple-400/30 text-xs text-white"/><input id="pp-y" type="text" inputmode="numeric" maxlength="4" placeholder="Yıl" class="w-20 px-3 py-2 rounded-xl bg-[#0D0A14] border border-purple-400/30 text-xs text-white"/><button type="button" id="pp-go" class="px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">Ara</button></div>
      <div id="pp-matches" class="px-5 pt-3 flex flex-wrap gap-1.5 flex-shrink-0 overflow-y-auto" style="max-height:96px"></div>
      <p id="pp-info" class="px-5 pt-3 text-[11px] text-purple-200/70 flex-shrink-0"></p>
      <div id="pp-grid" class="p-5 overflow-y-auto grid gap-4" style="grid-template-columns:repeat(auto-fill,minmax(168px,1fr));align-content:start;grid-auto-rows:max-content;min-height:0"></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    m.querySelector('#pp-close').addEventListener('click', close);
    const go = () => { if (m.__go) m.__go(); }; m.querySelector('#pp-go').addEventListener('click', go); ['#pp-q', '#pp-y'].forEach((sel) => m.querySelector(sel).addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.classList.contains('hidden')) close(); });
    return m;
  }
  function close() { const m = document.getElementById('poster-picker'); if (m) { m.classList.add('hidden'); m.classList.remove('flex'); } }

  async function open(opts) {
    const type = opts.type; const q = { title: String(opts.title || '').trim(), year: opts.year || '', author: opts.author || '', tmdbId: opts.tmdbId || '', steamId: '' };
    if (!q.title) { if (typeof showToast === 'function') showToast('Önce içeriğin adını yaz.'); return; }
    const m = ensureModal(); const grid = m.querySelector('#pp-grid'), info = m.querySelector('#pp-info'), matches = m.querySelector('#pp-matches');
    m.querySelector('#pp-title').textContent = q.title; m.querySelector('#pp-q').value = q.title; m.querySelector('#pp-y').value = q.year || '';
    m.classList.remove('hidden'); m.classList.add('flex');
    let token = 0; let run = null;
    m.__go = () => { const t = m.querySelector('#pp-q').value.trim(); if (!t) return; q.title = t; q.year = m.querySelector('#pp-y').value.trim(); q.pickId = ''; q.tmdbId = ''; q.matches = null; m.querySelector('#pp-title').textContent = t; run(); };
    run = async () => {
      const my = ++token; grid.innerHTML = ''; info.textContent = 'Afişler aranıyor…';
      const fn = SRC[type === 'series' ? 'movies' : type]; let r = { items: [] };
      try { r = await fn(q, type); } catch (e) { r = { items: [] }; }
      if (my !== token) return;
      matches.innerHTML = '';
      if (q.matches && q.matches.length > 1) q.matches.forEach((mt) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.pickId = mt.id; b.textContent = mt.label; b.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ' + (String(mt.id) === String(q.activeId) ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-white/5 text-purple-100 border-purple-400/30 hover:border-lime-400/60'); b.addEventListener('click', () => { q.pickId = mt.id; run(); }); matches.appendChild(b); });
      if (r.error) { info.textContent = r.error; return; }
      const items = r.items || [];
      if (!items.length) { info.textContent = r.note || 'Bu başlık için alternatif afiş bulunamadı. Kendi görselini yükleyebilirsin.'; return; }
      info.textContent = `${items.length} afiş bulundu • birine tıklayarak seç`;
      let shown = 0;
      items.forEach((it) => {
        const sq = type === 'music';
        const b = document.createElement('button'); b.type = 'button'; b.dataset.poster = it.url;
        b.style.flex = 'none'; b.className = 'group text-left rounded-xl overflow-hidden border bg-black/50 cursor-pointer transition ' + (it.url === opts.current ? 'border-lime-400' : 'border-purple-500/30 hover:border-lime-400/70');
        if (it.wide) b.style.gridColumn = 'span 2';
        b.innerHTML = `<div class="${sq ? 'aspect-square' : 'aspect-[2/3]'} overflow-hidden bg-black/60" style="aspect-ratio:${sq ? '1/1' : it.wide ? '16/9' : '2/3'};width:100%"><img src="${esc(it.thumb)}" alt="" loading="lazy" class="w-full h-full" style="width:100%;height:100%;object-fit:contain;display:block"/></div><div class="px-1.5 py-1 text-[9px] font-bold text-purple-200/80 truncate">${esc(it.tag || '')}${it.url === opts.current ? ' • şu an' : ''}</div>`;
        const img = b.querySelector('img');
        const drop = () => { b.remove(); };
        img.addEventListener('error', drop);
        img.addEventListener('load', () => { if (img.naturalWidth <= 2 || (!sq && !it.wide && img.naturalWidth > img.naturalHeight * 0.95)) drop(); else { shown++; } });
        b.addEventListener('click', () => { close(); opts.onPick(it.url); });
        grid.appendChild(b);
      });
    };
    run();
  }

  /* ---- arayüze bağlama: ekleme formu + detay penceresi ---- */
  const subYear = (s) => (/\b(19|20)\d{2}\b/.exec(s || '') || [''])[0];
  const subAuthor = (s) => String(s || '').split('•').map((x) => x.trim()).filter((x) => x && !/^\d{4}$/.test(x))[0] || '';
  function wire() {
    const lab = Array.from(document.querySelectorAll('#tab-panel-general label')).find((l) => /Kapak Görseli/.test(l.textContent));
    if (lab && !document.getElementById('btn-pick-poster')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-pick-poster';
      b.className = 'w-full mt-2 py-2.5 rounded-xl text-xs font-extrabold bg-purple-600/30 text-purple-100 border border-purple-400/40 hover:bg-purple-600/50 transition cursor-pointer'; b.textContent = '🖼 Afişi Değiştir — alternatif afişlere göz at';
      const dz = document.getElementById('drop-zone'); if (dz) dz.parentNode.insertBefore(b, dz.nextSibling); else lab.parentNode.insertBefore(b, lab.nextSibling);
      b.addEventListener('click', () => {
        const catId = document.getElementById('item-category').value; const type = typeOf(catId);
        const sub = document.getElementById('item-subtitle').value;
        open({ type, title: document.getElementById('item-title').value, year: subYear(sub), author: subAuthor(sub), current: (typeof pendingImageDataUrl !== 'undefined' && pendingImageDataUrl) || '', onPick: (url) => { setModalPreviewImage(url); if (typeof showToast === 'function') showToast('Afiş değiştirildi. Kaydetmeyi unutma.'); } });
      });
    }
    const act = document.querySelector('#btn-edit-from-detail');
    if (act && !document.getElementById('btn-poster-from-detail')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-poster-from-detail';
      b.className = 'px-3.5 py-2.5 rounded-xl text-xs font-bold bg-purple-600/30 text-purple-100 border border-purple-400/30 hover:bg-purple-600/50 transition cursor-pointer'; b.textContent = '🖼 Afişi Değiştir';
      act.parentNode.insertBefore(b, act);
      b.addEventListener('click', () => {
        if (typeof currentDetailRef === 'undefined' || !currentDetailRef) return;
        const ref = { ...currentDetailRef }; const col = getActiveCollection();
        const item = (col.shelves[ref.categoryId] || []).find((it) => it.id === ref.itemId); if (!item) return;
        open({ type: typeOf(ref.categoryId), title: item.title, year: item.year || subYear(item.subtitle), author: subAuthor(item.subtitle), tmdbId: item.tmdbId, current: item.image, onPick: async (url) => {
          item.image = url; document.getElementById('detail-cover-img').src = url;
          await savePersistentState(appState); renderProfileView();
          if (typeof showToast === 'function') showToast('Afiş değiştirildi.');
        } });
      });
    }
  }
  /* ---- kartlardan “+ Rafa Ekle”: artık düzenleme penceresi açılır (puan, yorum, kalp, afişi değiştir/yükle) ---- */
  function addWithPosterChoice(catId, item) { return Promise.resolve(quickAddItemToShelf(catId, item)); }
  window.addWithPosterChoice = addWithPosterChoice;
  document.addEventListener('DOMContentLoaded', wire);
  window.TastifyPosters = { open, SRC };
})();
