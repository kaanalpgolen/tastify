/* Tastify — "Tümünü Göster": her raf, liste, kategori ve tüm kütüphane için sıralanabilir tam görünüm.
   Sıralama: ada göre, süreye göre, genel puana göre, kendi puana göre, yapım yılına göre, son eklenene göre.
   Süre/genel puan/yıl eksikse ilk kullanımda ilgili katalogdan (TMDB, OpenLibrary, RAWG) bir kez tamamlanır ve öğeye kaydedilir. */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAT_LBL = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Müzik', games: 'Oyun' };
  const catLabel = (id) => { try { const c = findCategory(id); return c ? (c.label || c.name || CAT_LBL[id]) : CAT_LBL[id] || id; } catch (e) { return CAT_LBL[id] || id; } };
  const SORTS = [
    ['added', 'Son eklenenler', 'desc'], ['name', 'Ada göre (A-Z)', 'asc'], ['len', 'Süreye göre', 'desc'],
    ['gr', 'Genel puana göre', 'desc'], ['own', 'Kendi puanıma göre', 'desc'], ['year', 'Yapım yılına göre', 'desc']
  ];
  const NEEDS = { len: 'len', gr: 'gr', year: 'year' };
  const typeOfCat = (id) => { try { return typeOf(id); } catch (e) { return id; } };
  const fmtLen = (it) => !it.len ? '' : (it.lenU === 'p' ? it.len + ' sayfa' : (it.len >= 60 ? Math.floor(it.len / 60) + ' sa ' + (it.len % 60 ? it.len % 60 + ' dk' : '') : it.len + ' dk'));
  const norm = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();

  function ownRatingOf(it, cat) { // listelerde puan yok: kütüphanede aynı başlık varsa onun puanı
    if (it.rating != null) return it.rating;
    try { const l = buildMyLibrary().lookup(typeOfCat(cat), it.title); return l && l.rating != null ? l.rating : null; } catch (e) { return null; }
  }
  function cmpBy(key, dir) {
    const sgn = dir === 'asc' ? 1 : -1;
    return (a, b) => {
      let x, y;
      if (key === 'name') return sgn * String(a.it.title).localeCompare(String(b.it.title), 'tr');
      if (key === 'added') { x = a.it.addedAt || 0; y = b.it.addedAt || 0; }
      else if (key === 'len') { x = a.it.len || null; y = b.it.len || null; }
      else if (key === 'gr') { x = a.it.gr; y = b.it.gr; }
      else if (key === 'own') { x = a.own; y = b.own; }
      else { x = parseInt(a.it.year, 10) || null; y = parseInt(b.it.year, 10) || null; }
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; // değeri olmayanlar hep sonda
      return sgn * (x - y);
    };
  }
  function infoLine(key, r) {
    const it = r.it;
    if (key === 'len') return fmtLen(it) || 'süre yok';
    if (key === 'gr') return it.gr != null ? '★ ' + it.gr + ' genel' : 'genel puan yok';
    if (key === 'own') return r.own != null ? '★ ' + (typeof formatRating === 'function' ? formatRating(r.own) : r.own) : 'puan vermedin';
    if (key === 'year') return it.year || 'yıl yok';
    if (key === 'added') return it.addedAt ? new Date(it.addedAt).toLocaleDateString('tr-TR') : '';
    return '';
  }

  const CHUNK = 72;
  // src: { title, entries: () => [{ it, cat }] }
  function open(src) {
    const st = { key: 'added', dir: 'desc', q: '', cat: 'all', genre: 'all', decade: 'all', own: 0, liked: false, shown: CHUNK };
    window.openOverlay(src.title, (body) => {
      body.innerHTML = `<div class="flex flex-wrap items-center gap-2 mb-2" id="va-bar">
          <select id="va-sort" aria-label="Sıralama" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer">${SORTS.map((s) => `<option value="${s[0]}">${s[1]}</option>`).join('')}</select>
          <button type="button" id="va-dir" title="Yönü değiştir" class="px-3 py-2 rounded-xl bg-white/5 border border-purple-400/30 text-xs font-extrabold text-lime-300 cursor-pointer">↓ Çoktan aza</button>
          <input id="va-q" type="search" placeholder="Bu listede ara…" class="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs text-white"/>
        </div>
        <div class="flex flex-wrap items-center gap-2 mb-3" id="va-filters">
          <select id="va-genre" aria-label="Tür" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer"></select>
          <select id="va-decade" aria-label="Dönem" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer"></select>
          <select id="va-own" aria-label="Kendi puanım" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer"><option value="0">Tüm puanlarım</option><option value="-1">Puan vermediklerim</option><option value="60">★★★ ve üstü</option><option value="80">★★★★ ve üstü</option><option value="100">★★★★★</option></select>
          <label class="flex items-center gap-1.5 text-xs text-purple-100 cursor-pointer"><input id="va-liked" type="checkbox"/> ❤ Favoriler</label>
          <button type="button" id="va-reset" class="hidden px-3 py-1.5 rounded-lg bg-white/5 border border-purple-400/25 text-[11px] font-bold text-purple-200 cursor-pointer">Filtreleri temizle</button>
        </div><div id="va-cats" class="flex flex-wrap gap-2 mb-3"></div><p id="va-info" class="text-xs text-purple-200/70 mb-3"></p><div id="va-body" class="space-y-6"></div><div id="va-sentinel" class="h-8"></div>`;
      const $ = (id) => body.querySelector('#' + id);
      let rows = [];   // kaynak satırları: bir kez hesaplanır (kütüphane aramaları pahalı)
      const loadRows = () => { let lookup = null; try { const lib = buildMyLibrary(); lookup = (c, t) => lib.lookup(typeOfCat(c), t); } catch (e) {}
        rows = src.entries().map((e) => { let own = e.it.rating; if (own == null && lookup) { const l = lookup(e.cat, e.it.title); own = l && l.rating != null ? l.rating : null; } return { it: e.it, cat: e.cat, own, hay: norm(e.it.title + ' ' + (e.it.subtitle || '')) }; }); };
      const dirLabel = () => ($('va-dir').textContent = st.key === 'name' ? (st.dir === 'asc' ? '↑ A → Z' : '↓ Z → A') : st.key === 'added' ? (st.dir === 'desc' ? '↓ Yeniden eskiye' : '↑ Eskiden yeniye') : (st.dir === 'desc' ? '↓ Çoktan aza' : '↑ Azdan çoğa'));
      const decOf = (y) => { const n = parseInt(y, 10); return n ? Math.floor(n / 10) * 10 : null; };

      function optionsFor(list) { // seçenekler, kategori filtresine göre yenilenir
        const g = new Map(); const dec = new Set();
        list.forEach((r) => { (r.it.genres || []).forEach((x) => g.set(x, (g.get(x) || 0) + 1)); const d = decOf(r.it.year); if (d) dec.add(d); });
        const gs = [...g.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
        $('va-genre').innerHTML = '<option value="all">Tüm türler</option>' + gs.map(([k, n]) => `<option value="${esc(k)}">${esc(k)} (${n})</option>`).join('');
        $('va-decade').innerHTML = '<option value="all">Tüm dönemler</option>' + [...dec].sort((a, b) => b - a).map((d) => `<option value="${d}">${d}’ler</option>`).join('');
        if (!gs.some(([k]) => k === st.genre)) st.genre = 'all'; if (st.decade !== 'all' && !dec.has(+st.decade)) st.decade = 'all';
        $('va-genre').value = st.genre; $('va-decade').value = String(st.decade); $('va-own').value = String(st.own);
      }
      const passes = (r) => (st.cat === 'all' || r.cat === st.cat) && (st.genre === 'all' || (r.it.genres || []).includes(st.genre)) && (st.decade === 'all' || decOf(r.it.year) === +st.decade)
        && (st.own === 0 || (st.own === -1 ? r.own == null : (r.own != null && r.own >= st.own))) && (!st.liked || r.it.liked) && (!st.q || r.hay.includes(st.q));

      async function fill(list) { // eksik süre/puan/yıl bilgisini tamamla (yalnız ilgili sıralama seçiliyken)
        const f = NEEDS[st.key]; if (!f || !window.TastifyMeta || !TastifyMeta.metrics) return false;
        const miss = list.filter((r) => !r.it.mAt && (f === 'len' ? !r.it.len : f === 'gr' ? r.it.gr == null : !r.it.year));
        if (!miss.length) return false;
        const total = miss.length;
        miss.forEach((r) => { r.it.__type = typeOfCat(r.cat); });
        try { await TastifyMeta.metrics(miss.map((r) => r.it), (n) => { $('va-info').textContent = `Süre / puan / yıl bilgisi tamamlanıyor… ${n}/${total}`; }); }
        finally { miss.forEach((r) => { delete r.it.__type; }); }
        try { await savePersistentState(appState); } catch (e) {}
        return true;
      }
      const tileHtml = (r) => { const sq = typeOfCat(r.cat) === 'music';
        return `<div class="min-w-0 va-tile" data-cover-type="${typeOfCat(r.cat)}" data-cover-sub="${esc(r.it.subtitle || '')}" data-title="${esc(r.it.title)}"><div class="relative overflow-hidden rounded-xl bg-black/50 border border-purple-500/25 ${sq ? 'aspect-square' : 'aspect-[2/3]'}"><img loading="lazy" decoding="async" src="${esc(r.it.image)}" alt="${esc(r.it.title)}" class="w-full h-full object-cover"/>${r.it.liked ? '<span class="absolute top-1.5 right-1.5 text-xs">❤️</span>' : ''}</div>
          <p class="mt-1.5 text-[11px] font-bold text-white line-clamp-1" title="${esc(r.it.title)}">${esc(r.it.title)}</p><p class="text-[10px] text-purple-200/60 line-clamp-1">${esc(r.it.subtitle || '')}</p><p class="va-meta text-[10px] font-extrabold text-lime-300">${esc(infoLine(st.key, r))}</p></div>`; };

      let sortedCache = [], gen = 0, drawn = 0;
      function drawChunk(reset) { // yalnızca ilk parça çizilir; kaydırdıkça devamı eklenir (554+ afişi bir anda çizmez)
        const out = $('va-body');
        if (reset) { out.innerHTML = ''; st.shown = CHUNK; }
        if (!sortedCache.length) { out.innerHTML = '<p class="text-xs text-purple-300/65 italic">Gösterilecek içerik yok.</p>'; return; }
        const upto = Math.min(st.shown, sortedCache.length);
        const cats0 = new Set(sortedCache.map((r) => r.cat));
        if (!reset && !(st.key === 'len' && cats0.size > 1) && out.lastElementChild) { // devam parçası: yalnızca yeni afişleri ekle
          const g = out.querySelector('[data-va-grid]'); if (g) { g.insertAdjacentHTML('beforeend', sortedCache.slice(drawn, upto).map(tileHtml).join('')); drawn = upto; return; }
        }
        out.innerHTML = ''; drawn = upto;
        const cats = [...new Set(sortedCache.map((r) => r.cat))];
        const grouped = st.key === 'len' && cats.length > 1;
        const parts = grouped ? cats.map((c) => [c, sortedCache.filter((r) => r.cat === c)]) : [[null, sortedCache]];
        let left = upto;
        parts.forEach(([c, list]) => {
          if (left <= 0 || !list.length) return; const take = list.slice(0, left); left -= take.length;
          const sec = document.createElement('section');
          sec.innerHTML = (c ? `<h3 class="text-sm font-extrabold text-lime-300 mb-2">${esc(catLabel(c))}${list[0].it.lenU === 'p' ? ' (sayfa sayısı)' : ' (süre)'}</h3>` : '') + `<div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3" data-va-grid="1">${take.map(tileHtml).join('')}</div>`;
          out.appendChild(sec);
        });
      }
      async function render(opts) {
        dirLabel();
        const my = ++gen;
        let base = st.cat === 'all' ? rows : rows.filter((r) => r.cat === st.cat);
        const cats = [...new Set(rows.map((r) => r.cat))];
        const cb = $('va-cats'); cb.innerHTML = '';
        if (cats.length > 1) ['all'].concat(cats).forEach((c) => {
          const b = document.createElement('button'); b.type = 'button'; b.dataset.vaCat = c;
          b.className = 'px-3 py-1.5 rounded-full text-[11px] font-extrabold border cursor-pointer ' + (st.cat === c ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-white/5 text-purple-100 border-purple-400/30');
          b.textContent = c === 'all' ? 'Hepsi' : catLabel(c); b.addEventListener('click', () => { st.cat = c; st.genre = 'all'; st.decade = 'all'; render({ opts: true }); }); cb.appendChild(b);
        });
        if (!opts || opts.opts) optionsFor(base);
        let list = rows.filter(passes);
        if (await fill(list)) { if (my !== gen) return; optionsFor(base); list = rows.filter(passes); }
        if (my !== gen) return;
        sortedCache = list.slice().sort(cmpBy(st.key, st.dir));
        const known = st.key === 'len' ? sortedCache.filter((r) => r.it.len).length : st.key === 'gr' ? sortedCache.filter((r) => r.it.gr != null).length : st.key === 'own' ? sortedCache.filter((r) => r.own != null).length : st.key === 'year' ? sortedCache.filter((r) => r.it.year).length : sortedCache.length;
        const filtered = st.genre !== 'all' || st.decade !== 'all' || st.own !== 0 || st.liked || st.q || st.cat !== 'all';
        $('va-reset').classList.toggle('hidden', !(st.genre !== 'all' || st.decade !== 'all' || st.own !== 0 || st.liked || st.q));
        $('va-info').textContent = `${sortedCache.length} içerik${filtered ? ` (toplam ${rows.length})` : ''}${NEEDS[st.key] || st.key === 'own' ? ` • ${known} tanesinde bu bilgi var, diğerleri sonda` : ''}`;
        drawChunk(true);
      }
      const more = () => { if (st.shown < sortedCache.length) { st.shown += CHUNK; drawChunk(false); } };
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) more(); }, { root: null, rootMargin: '600px' }).observe($('va-sentinel'));
      const ovEl = document.getElementById('overlay-view'); if (ovEl) ovEl.addEventListener('scroll', () => { const s = $('va-sentinel'); if (s && s.getBoundingClientRect().top < window.innerHeight + 600) more(); }, { passive: true });
      body.__more = more;
      let tm = null;
      $('va-sort').addEventListener('change', (e) => { st.key = e.target.value; st.dir = SORTS.find((s) => s[0] === st.key)[2]; render({}); });
      $('va-dir').addEventListener('click', () => { st.dir = st.dir === 'asc' ? 'desc' : 'asc'; render({}); });
      $('va-q').addEventListener('input', (e) => { clearTimeout(tm); tm = setTimeout(() => { st.q = norm(e.target.value); render({}); }, 120); });
      $('va-genre').addEventListener('change', (e) => { st.genre = e.target.value; render({}); });
      $('va-decade').addEventListener('change', (e) => { st.decade = e.target.value; render({}); });
      $('va-own').addEventListener('change', (e) => { st.own = +e.target.value; render({}); });
      $('va-liked').addEventListener('change', (e) => { st.liked = e.target.checked; render({}); });
      $('va-reset').addEventListener('click', () => { st.genre = 'all'; st.decade = 'all'; st.own = 0; st.liked = false; st.q = ''; $('va-q').value = ''; $('va-liked').checked = false; render({ opts: true }); });
      loadRows(); render({ opts: true });
    });
  }

  /* ---------- kaynaklar ---------- */
  const shelfSrc = (catId) => ({ title: () => '', entries: () => (getActiveCollection().shelves[catId] || []).map((it) => ({ it, cat: catId })) });
  window.openShelfAll = (catId) => { const c = findCategory(catId); open({ title: `${c ? (getShelfMeta(getActiveCollection(), c).label) : catId} — Tümü`, entries: shelfSrc(catId).entries }); };
  window.openLibraryAll = () => open({ title: `${getActiveCollection().name} — Tüm Kütüphane`, entries: () => getCollectionCategories(getActiveCollection()).flatMap((c) => (getActiveCollection().shelves[c.id] || []).map((it) => ({ it, cat: c.id }))) });
  window.openListAll = (listId) => { const l = ensureLists().find((x) => x.id === listId); if (l) open({ title: `${l.name} — Tümü`, entries: () => (ensureLists().find((x) => x.id === listId) || l).items.map((it) => ({ it, cat: it.category })) }); };

  /* ---------- düğmeleri yerleştir (idempotent) ---------- */
  const BTN = 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-white/5 hover:bg-purple-600/40 text-purple-100 border border-purple-400/30 transition cursor-pointer';
  function mk(attr, val, text, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = BTN; b.setAttribute(attr, val); b.textContent = text; b.addEventListener('click', fn); return b; }
  function inject() {
    document.querySelectorAll('[data-import-shelf]').forEach((imp) => {
      const id = imp.getAttribute('data-import-shelf');
      if (!imp.parentNode.querySelector('[data-viewall-shelf]')) imp.parentNode.insertBefore(mk('data-viewall-shelf', id, 'Tümünü Göster', () => window.openShelfAll(id)), imp);
    });
    const panel = document.getElementById('list-items-panel');
    if (panel) { const head = panel.firstElementChild; const act = (typeof activeListId !== 'undefined') ? activeListId : null;
      if (head && act && !head.querySelector('[data-viewall-list]')) head.appendChild(mk('data-viewall-list', act, 'Tümünü Göster', () => window.openListAll(act)));
      else if (head && act && head.querySelector('[data-viewall-list]').getAttribute('data-viewall-list') !== act) head.querySelector('[data-viewall-list]').remove(); }
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-library-all')) window.openLibraryAll(); });
  let t = null; const sched = () => { clearTimeout(t); t = setTimeout(inject, 60); };
  new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', sched); sched();
  window.TastifyViewAll = { open, inject, SORTS };
})();
