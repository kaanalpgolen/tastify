/* Tastify Letterboxd içe aktarma v2: ZIP (resmî dışa aktarma) / CSV / kullanıcı adı (RSS) → önizleme → onay → rapor. */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const origOpen = window.openImportModal;
  let ctx = null; // { catId, merged, watchlist, stats, source }
  let busy = false;

  /* ---------- CSV ---------- */
  function parseCsv(text) {
    text = text.replace(/^﻿/, '');
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
    return rows.filter((r) => r.length > 1 || (r[0] || '').trim());
  }
  function csvObjects(text) {
    const rows = parseCsv(text); if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((r) => { const o = {}; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); }); return o; });
  }
  function kindOf(name, rows) {
    const n = (name || '').toLowerCase();
    if (/watchlist/.test(n)) return 'watchlist';
    if (/likes[\\/]?films|(^|\/)films\.csv/.test(n) || /likes/.test(n)) return 'likes';
    if (/reviews/.test(n)) return 'reviews';
    if (/diary/.test(n)) return 'diary';
    if (/ratings/.test(n)) return 'ratings';
    if (/watched/.test(n)) return 'watched';
    const h = rows.length ? Object.keys(rows[0]) : [];
    if (h.includes('review')) return 'reviews';
    if (h.includes('watched date')) return 'diary';
    if (h.includes('rating')) return 'ratings';
    return 'watched';
  }

  /* ---------- birleştirme ---------- */
  // Film kimliği: başlık+yıl. (Letterboxd URI’ı günlük/yorum kayıtlarında filme değil o kayda aittir; URI ile birleştirmek aynı filmi tekrar tekrar saydırıyordu.)
  const nrm = (t) => (window.TastifyMeta ? TastifyMeta.norm(t) : String(t).toLowerCase());
  const keyOf = (r) => nrm(r.name) + '|' + (r.year || '');
  const fnum = (v) => { const x = parseFloat(String(v || '').replace(',', '.')); return x > 0 ? Math.round(x * 20) : null; };
  function merge(files) {
    const m = new Map(), wl = new Map(), diary = [], st = { watched: 0, ratings: 0, diary: 0, reviews: 0, likes: 0, watchlist: 0, likesOnly: 0 };
    const get = (r) => { const k = keyOf(r); let e = m.get(k); if (!e) { e = { key: k, title: r.name, year: r.year || '', rating: null, liked: false, review: '', watchedAt: '', tmdbId: '', uri: '' }; m.set(k, e); } return e; };
    const prio = ['watched', 'ratings', 'diary', 'reviews', 'likes'];
    files.sort((a, b) => prio.indexOf(a.kind) - prio.indexOf(b.kind));
    const dIdx = new Map();   // günlük kaydı: film+izlenme tarihi
    files.forEach(({ kind, rows }) => {
      rows.forEach((r) => {
        if (!r.name) return;
        if (kind === 'watchlist') { wl.set(keyOf(r), { title: r.name, year: r.year || '', date: r.date || '' }); st.watchlist++; return; }
        if (kind === 'likes') { const e = m.get(keyOf(r)); st.likes++; if (e) e.liked = true; else st.likesOnly++; return; }   // beğenilip izlenmemiş filmler rafa girmez
        const e = get(r); st[kind]++;
        if (kind === 'watched') { if (!e.uri) e.uri = r['letterboxd uri'] || ''; if (r.date && !e.watchedAt) e.watchedAt = r.date; return; }
        if (kind === 'ratings') { const v = fnum(r.rating); if (v != null) e.rating = v; return; }
        // diary / reviews: film rafa (izlenmiş sayılır), kayıt günlüğe
        const v = fnum(r.rating); if (v != null && kind === 'diary') { if (e.rating == null) e.rating = v; }
        const wd = r['watched date'] || r.date || '';
        if (wd && (!e.watchedAt || wd > e.watchedAt)) e.watchedAt = wd;
        const dk = keyOf(r) + '|' + wd;
        let d = dIdx.get(dk);
        if (!d) { d = { title: r.name, year: r.year || '', watchedAt: wd, loggedAt: r.date || '', rating: null, rewatch: false, tags: '', review: '', liked: false }; dIdx.set(dk, d); diary.push(d); }
        if (v != null) d.rating = v;
        if (/^yes$/i.test(r.rewatch || '')) d.rewatch = true;
        if (r.tags) d.tags = r.tags;
        if (kind === 'reviews' && r.review) { d.review = r.review.slice(0, 1500); if (!e.review) e.review = r.review.slice(0, 1500); }
      });
    });
    // beğeniler günlük kayıtlarına da yansır
    diary.forEach((d) => { const e = m.get(nrm(d.title) + '|' + d.year); if (e && e.liked) d.liked = true; });
    // izleme listesindeki film izlenmişse listeden çıkar
    m.forEach((_, k) => wl.delete(k));
    return { merged: [...m.values()], watchlist: [...wl.values()], diary, stats: st };
  }

  async function ensureJSZip() {
    if (window.JSZip) return window.JSZip;
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/jszip.min.js'; s.onload = res; s.onerror = () => rej(new Error('ZIP kütüphanesi yüklenemedi')); document.head.appendChild(s); });
    return window.JSZip;
  }
  async function readFiles(fileList) {
    const out = [];
    for (const f of fileList) {
      if (/\.zip$/i.test(f.name)) {
        const Z = await ensureJSZip(); const zip = await Z.loadAsync(f);
        const names = Object.keys(zip.files).filter((n) => /\.csv$/i.test(n) && !zip.files[n].dir);
        for (const n of names) {
          if (/(^|\/)(lists?|comments|orphaned|deleted)\//i.test(n) && !/likes\/films/i.test(n)) continue;
          if (/(^|\/)(profile|comments)\.csv$/i.test(n)) continue;
          if (/likes\//i.test(n) && !/likes\/films\.csv$/i.test(n)) continue;
          const rows = csvObjects(await zip.files[n].async('string'));
          if (rows.length && 'name' in rows[0]) out.push({ kind: kindOf(n, rows), rows, name: n });
        }
      } else if (/\.csv$/i.test(f.name)) {
        const rows = csvObjects(await f.text());
        if (rows.length && 'name' in rows[0]) out.push({ kind: kindOf(f.name, rows), rows, name: f.name });
      }
    }
    return out;
  }

  /* ---------- kullanıcı adı (RSS) ---------- */
  async function fetchRss(user) {
    const url = `https://letterboxd.com/${user}/rss/`;
    const P = (CFG.letterboxdProxy || '').replace(/\/$/, '');
    if (P) {
      const r = await fetch(`${P}/api/rss?u=${encodeURIComponent(user)}`);
      if (r.status === 404) return { notFound: true };
      if (!r.ok) return { blocked: true };
      return { xml: await r.text() };
    }
    const xml = typeof fetchViaProxies === 'function' ? await fetchViaProxies(url) : null;
    return xml ? { xml } : { blocked: true };
  }
  function parseRss(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const out = [];
    Array.from(doc.getElementsByTagName('item')).forEach((el) => {
      const tag = (n) => { const t = el.getElementsByTagName(n)[0]; return t ? t.textContent.trim() : ''; };
      const name = tag('letterboxd:filmTitle'); if (!name) return;
      const desc = tag('description');
      const rating = parseFloat(tag('letterboxd:memberRating'));
      const review = desc.replace(/<img[^>]*>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      out.push({ name, year: tag('letterboxd:filmYear'), rating: rating > 0 ? String(rating) : '', 'watched date': tag('letterboxd:watchedDate'), date: tag('letterboxd:watchedDate'),
        'letterboxd uri': tag('link').replace(/\/\d+\/?$/, ''), tmdb: tag('tmdb:movieId'), liked: /yes/i.test(tag('letterboxd:memberLike')), review: /^Watched on/i.test(review) ? '' : review });
    });
    return out;
  }
  function diaryRss(rows) { return rows.filter((r) => r['watched date']).map((r) => ({ title: r.name, year: r.year || '', watchedAt: r['watched date'], loggedAt: '', rating: r.rating ? Math.round(parseFloat(r.rating) * 20) : null, rewatch: false, tags: '', review: r.review || '', liked: !!r.liked })); }
  function mergeRss(rows) {
    const m = new Map();
    rows.forEach((r) => { const k = keyOf(r); const e = m.get(k); const v = r.rating ? Math.round(parseFloat(r.rating) * 20) : null;
      if (!e) m.set(k, { key: k, title: r.name, year: r.year, rating: v, liked: r.liked, review: r.review, watchedAt: r['watched date'], tmdbId: r.tmdb || '', uri: r['letterboxd uri'] });
      else { if (e.rating == null && v != null) e.rating = v; if (r.liked) e.liked = true; if (!e.review && r.review) e.review = r.review; if (!e.tmdbId && r.tmdb) e.tmdbId = r.tmdb; } });
    return [...m.values()];
  }

  /* ---------- arayüz ---------- */
  function build() {
    if ($('tf-import')) return;
    const el = document.createElement('div');
    el.id = 'tf-import'; el.className = 'fixed inset-0 z-[70] hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md';
    el.innerHTML = `<div class="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-[#161122] border border-purple-500/35 p-5 space-y-4 shadow-2xl">
      <div class="flex items-start justify-between gap-3"><div><h3 class="text-lg font-extrabold text-white">Letterboxd’tan İçeri Aktar</h3><p id="tfi-badge" class="text-xs text-purple-300/70"></p></div>
        <button id="tfi-close" type="button" class="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-purple-200">✕</button></div>
      <div class="flex gap-2"><button id="tfi-tab-zip" type="button" class="flex-1 px-3 py-2.5 rounded-xl text-xs font-extrabold">Dışa aktarma ZIP / CSV (tüm arşiv)</button>
        <button id="tfi-tab-user" type="button" class="flex-1 px-3 py-2.5 rounded-xl text-xs font-extrabold">Kullanıcı adı (son etkinlikler)</button></div>
      <div id="tfi-pane-zip" class="space-y-3">
        <p class="text-[11px] text-purple-200/80 leading-relaxed"><b>Tüm geçmiş için en güvenilir yol:</b> Letterboxd → Ayarlar → <i>Import &amp; Export</i> → <i>Export your data</i>. İndirdiğin ZIP dosyasını (veya içindeki ratings, watched, diary, reviews, watchlist CSV’lerini) buraya bırak. Hepsi ya da bir kısmı yeterli.</p>
        <input id="tfi-files" type="file" multiple accept=".zip,.csv,text/csv,application/zip" class="w-full text-xs text-purple-200 file:mr-3 file:px-4 file:py-2 file:rounded-xl file:border-0 file:bg-lime-400 file:text-slate-950 file:font-bold"/></div>
      <div id="tfi-pane-user" class="hidden space-y-3">
        <p class="text-[11px] text-purple-200/80 leading-relaxed">Profil herkese açıksa Letterboxd’un resmî herkese açık RSS akışından <b>son etkinlikler</b> (genelde ~50 kayıt) alınır. Tüm arşiv için soldaki ZIP yöntemini kullan.</p>
        <div class="flex gap-2"><input id="tfi-user" placeholder="Letterboxd kullanıcı adı" class="flex-1 rounded-xl bg-[#0D0A14] border border-purple-500/30 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400"/>
          <button id="tfi-check" type="button" class="px-4 rounded-xl bg-lime-400 text-slate-950 text-xs font-extrabold">Kontrol et</button></div></div>
      <div id="tfi-status" class="hidden text-xs rounded-xl border border-purple-500/25 bg-[#0D0A14] p-3 text-purple-100"></div>
      <div id="tfi-preview" class="hidden space-y-3">
        <div id="tfi-stats" class="grid grid-cols-2 gap-2 text-xs"></div>
        <label id="tfi-clean-row" class="hidden flex items-start gap-2 text-xs text-amber-100"><input id="tfi-clean" type="checkbox" checked class="mt-0.5"/><span id="tfi-clean-txt"></span></label>
        <label id="tfi-wl-row" class="hidden flex items-center gap-2 text-xs text-purple-100"><input id="tfi-wl" type="checkbox" checked/> İzleme listesini “İzlenecek Filmler” / “İzlenecek Diziler” listelerine ekle (rafa eklenmez)</label>
        <button id="tfi-go" type="button" class="w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider bg-gradient-to-r from-[#84CC16] to-[#a3e635] text-slate-950">Onayla ve Kütüphaneye Ekle</button></div>
      <div id="tfi-progress" class="hidden space-y-2"><p id="tfi-ptext" class="text-xs font-semibold text-purple-100"></p><div class="w-full h-2 rounded-full bg-white/10 overflow-hidden"><div id="tfi-pbar" class="h-full bg-lime-400 transition-all" style="width:0%"></div></div></div>
      <div id="tfi-report" class="hidden text-xs rounded-xl border border-lime-400/30 bg-lime-400/5 p-3 text-purple-100 space-y-1"></div></div>`;
    document.body.appendChild(el);
    $('tfi-close').addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    $('tfi-tab-zip').addEventListener('click', () => tab('zip'));
    $('tfi-tab-user').addEventListener('click', () => tab('user'));
    $('tfi-files').addEventListener('change', onFiles);
    $('tfi-check').addEventListener('click', onUser);
    $('tfi-user').addEventListener('keydown', (e) => { if (e.key === 'Enter') onUser(); });
    $('tfi-go').addEventListener('click', run);
  }
  function tab(t) {
    const on = 'flex-1 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950', off = 'flex-1 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[#0D0A14] text-purple-200 border border-purple-500/30';
    $('tfi-tab-zip').className = t === 'zip' ? on : off; $('tfi-tab-user').className = t === 'user' ? on : off;
    $('tfi-pane-zip').classList.toggle('hidden', t !== 'zip'); $('tfi-pane-user').classList.toggle('hidden', t !== 'user');
  }
  function status(msg, tone) { const s = $('tfi-status'); s.classList.remove('hidden'); s.className = 'text-xs rounded-xl border p-3 ' + (tone === 'err' ? 'border-rose-400/40 bg-rose-500/10 text-rose-100' : 'border-purple-500/25 bg-[#0D0A14] text-purple-100'); s.textContent = msg; }
  function open(catId) {
    build(); ctx = { catId }; busy = false;
    const col = getActiveCollection(), cat = findCategory(catId);
    $('tfi-badge').textContent = `${col.name} • ${getShelfMeta(col, cat).label}`;
    ['tfi-status', 'tfi-preview', 'tfi-progress', 'tfi-report'].forEach((i) => $(i).classList.add('hidden'));
    $('tfi-files').value = ''; $('tfi-user').value = ''; tab('zip');
    const m = $('tf-import'); m.classList.remove('hidden'); m.classList.add('flex');
  }
  function close() { if (busy) return; const m = $('tf-import'); m.classList.add('hidden'); m.classList.remove('flex'); }
  window.openImportModal = function (catId) { if (typeOf(catId) === 'movies') return open(catId); return origOpen.apply(this, arguments); };

  function existingKeys() {
    const set = new Set(), shelf = new Set();
    const mine = buildMyLibrary();
    const col = getActiveCollection();
    (col.shelves[ctx.catId] || []).forEach((it) => { shelf.add(itemKey('movies', it.title)); if (it.altTitle) shelf.add(itemKey('movies', it.altTitle)); });
    mine.map.forEach((_, k) => set.add(k));
    return { all: set, shelf };
  }
  // Eski (hatalı) aktarımlardan kalanlar: içe aktarılmış (imp_) olup bu dosyada izlenmiş görünmeyen ya da aynı filmin 2. kopyası olanlar
  function junkOf(merged) {
    const col = getActiveCollection(); const shelf = col.shelves[ctx.catId] || [];
    const inFile = new Set(); merged.forEach((e) => { inFile.add(itemKey('movies', e.title)); });
    const seen = new Set(); const out = [];
    shelf.forEach((it) => {
      const k = itemKey('movies', it.title), k2 = it.altTitle ? itemKey('movies', it.altTitle) : k;
      const imp = /^imp_/.test(String(it.id));
      if (imp && !inFile.has(k) && !inFile.has(k2)) { out.push(it.id); return; }
      if (imp && seen.has(k)) { out.push(it.id); return; }
      seen.add(k);
    });
    return out;
  }
  function showPreview(merged, watchlist, stats, label) {
    ctx.merged = merged; ctx.watchlist = watchlist;
    const ex = existingKeys();
    const dup = merged.filter((e) => ex.shelf.has(itemKey('movies', e.title))).length;
    const inOther = merged.filter((e) => !ex.shelf.has(itemKey('movies', e.title)) && ex.all.has(itemKey('movies', e.title))).length;
    ctx.stats = { total: merged.length, dup, fresh: merged.length - dup };
    const cell = (a, b) => `<div class="rounded-xl bg-[#0D0A14] border border-purple-500/20 p-2.5"><div class="text-lg font-black text-lime-300">${a}</div><div class="text-[11px] text-purple-300/75">${b}</div></div>`;
    $('tfi-stats').innerHTML = cell(merged.length, 'benzersiz film') + cell(merged.filter((e) => e.rating != null).length, 'puanlı') + cell(merged.filter((e) => e.liked).length, 'beğenilen') +
      cell(merged.filter((e) => e.watchedAt).length, 'izlenme tarihli') + cell(merged.filter((e) => e.review).length, 'yorumlu') + cell(watchlist.length, 'izleme listesi') + cell((ctx.diary || []).length, 'günlük kaydı (Günlük sekmesine)') +
      cell(dup, 'bu rafta zaten var (atlanır)') + cell(ctx.stats.fresh, 'yeni eklenecek') + (inOther ? cell(inOther, 'başka rafta/koleksiyonda var (bu rafa da eklenir, sayıya 1 kez girer)') : '');
    $('tfi-wl-row').classList.toggle('hidden', !watchlist.length);
    ctx.junk = ctx.source === 'dosya' ? junkOf(merged) : [];
    $('tfi-clean-row').classList.toggle('hidden', !ctx.junk.length);
    if (ctx.junk.length) $('tfi-clean-txt').textContent = `Önceki aktarımdan kalan ${ctx.junk.length} fazla/yinelenen film bu raftan temizlensin (Letterboxd’ta izlenmiş görünmeyen beğeniler ve tekrar eden kayıtlar; elle eklediklerine dokunulmaz).`;
    $('tfi-preview').classList.remove('hidden');
    status(`${label}: ${merged.length} film bulundu. Onayladığında posterler ve türler eşleştirilip kütüphaneye eklenecek.`);
    $('tfi-go').disabled = !ctx.stats.fresh && !merged.length;
  }
  async function onFiles() {
    const files = [...$('tfi-files').files]; if (!files.length) return;
    $('tfi-preview').classList.add('hidden'); $('tfi-report').classList.add('hidden');
    try {
      status('Dosyalar okunuyor…');
      const parsed = await readFiles(files);
      if (!parsed.length) return status('Dosyalarda Letterboxd formatında (Name, Year, Letterboxd URI sütunlu) CSV bulunamadı.', 'err');
      const { merged, watchlist, stats, diary } = merge(parsed);
      ctx.source = 'dosya'; ctx.fileStats = stats; ctx.diary = diary;
      showPreview(merged, watchlist, stats, `${parsed.map((p) => p.kind).filter((v, i, a) => a.indexOf(v) === i).join(', ')} dosyaları`);
    } catch (e) { status('Dosya okunamadı: ' + e.message, 'err'); }
  }
  async function onUser() {
    const u = $('tfi-user').value.trim().replace(/^@/, '').replace(/^.*letterboxd\.com\//, '').replace(/\/.*$/, '');
    if (!/^[A-Za-z0-9_]{2,40}$/.test(u)) return status('Geçerli bir Letterboxd kullanıcı adı yaz.', 'err');
    $('tfi-preview').classList.add('hidden'); $('tfi-report').classList.add('hidden');
    status('Profil kontrol ediliyor…');
    try {
      const r = await fetchRss(u);
      if (r.notFound) return status(`“${u}” adlı bir Letterboxd profili bulunamadı.`, 'err');
      if (r.blocked) return status('Letterboxd’a bu bağlantıdan ulaşılamadı (profil gizli olabilir ya da tarayıcı bağlantıyı engelliyor). Çözüm: “Dışa aktarma ZIP” sekmesinden Letterboxd’un resmî dışa aktarımını yükle — tüm arşivi alır.', 'err');
      const rows = parseRss(r.xml);
      if (!rows.length) return status('Profil herkese açık görünmüyor ya da paylaşılmış film etkinliği yok.', 'err');
      ctx.source = 'rss'; ctx.diary = diaryRss(rows);
      showPreview(mergeRss(rows), [], {}, `@${u} herkese açık akışı`);
      status(`@${u}: herkese açık akıştan ${ctx.merged.length} film bulundu. (RSS yalnızca son etkinlikleri verir; tüm arşiv için ZIP yöntemini kullan.)`);
    } catch (e) { status('Bağlantı hatası: ' + e.message, 'err'); }
  }

  /* ---------- aktarım ---------- */
  async function pool(list, size, fn, tick) {
    let i = 0, done = 0; const out = new Array(list.length);
    await Promise.all(Array.from({ length: size }, async () => { while (true) { const k = i++; if (k >= list.length) return; out[k] = await fn(list[k]); tick(++done); } }));
    return out;
  }
  const ph = (t) => (typeof placeholderCover === 'function' ? placeholderCover(t, 600) : '');
  async function run() {
    if (busy || !ctx || !ctx.merged) return; busy = true;
    $('tfi-preview').classList.add('hidden'); $('tfi-progress').classList.remove('hidden'); $('tfi-report').classList.add('hidden');
    const t0 = performance.now();
    const col = getActiveCollection(); const shelf = col.shelves[ctx.catId] || (col.shelves[ctx.catId] = []);
    let cleaned = 0;
    if ($('tfi-clean') && $('tfi-clean').checked && ctx.junk && ctx.junk.length) { const bad = new Set(ctx.junk); const before = shelf.length; for (let q = shelf.length - 1; q >= 0; q--) if (bad.has(shelf[q].id)) shelf.splice(q, 1); cleaned = before - shelf.length; }
    const have = new Map(); shelf.forEach((it) => { have.set(itemKey('movies', it.title), it); if (it.altTitle) have.set(itemKey('movies', it.altTitle), it); });
    const todo = [], merged = [];
    ctx.merged.forEach((e) => { const ex = have.get(itemKey('movies', e.title)); if (ex) { if (ex.rating == null && e.rating != null) { ex.rating = e.rating; merged.push(ex.title); } if (!ex.liked && e.liked) ex.liked = true; if (!ex.watchedAt && e.watchedAt) ex.watchedAt = e.watchedAt; if (!ex.review && e.review) ex.review = e.review; } else todo.push(e); });
    const wlTodo = ($('tfi-wl') && $('tfi-wl').checked && ctx.watchlist) ? ctx.watchlist : [];
    const jobs = todo.map((e) => ({ e, wl: false })).concat(wlTodo.map((e) => ({ e, wl: true })));
    const prog = (d) => { $('tfi-ptext').textContent = `Posterler ve türler eşleştiriliyor… ${d}/${jobs.length}`; $('tfi-pbar').style.width = Math.round(d / Math.max(1, jobs.length) * 100) + '%'; };
    prog(0);
    const metas = await pool(jobs, 8, async (j) => {
      try {
        if (!j.wl) return await TastifyMeta.lookup('movies', j.e.title, { year: j.e.year, tmdbId: j.e.tmdbId });
        // izleme listesi: önce film olarak birebir eşleşme; yoksa dizi olarak birebir eşleşme (Letterboxd’a karışmış diziler); ikisi de yoksa film
        const mv = await TastifyMeta.lookup('movies', j.e.title, { year: j.e.year, tmdbId: j.e.tmdbId, strict: true });
        if (mv && !mv.none && !mv.error) return Object.assign({}, mv, { kind: 'movies' });
        const tv = await TastifyMeta.lookup('series', j.e.title, { year: j.e.year, strict: true });
        if (tv && !tv.none && !tv.error) return Object.assign({}, tv, { kind: 'series' });
        const fb = await TastifyMeta.lookup('movies', j.e.title, { year: j.e.year, tmdbId: j.e.tmdbId });
        return Object.assign({}, fb, { kind: 'movies' });
      } catch (x) { return { error: true }; }
    }, prog);
    let matched = 0, noMeta = 0, netErr = 0; const added = [], wlItems = [];
    jobs.forEach((j, i) => {
      const m = metas[i] || {}; const e = j.e;
      if (m.error) netErr++; else if (m.none) noMeta++; else matched++;
      if (j.wl) { const kind = m.kind === 'series' ? 'series' : 'movies'; wlItems.push({ id: 'li_' + Date.now() + '_' + i, category: kind, title: e.title, subtitle: [m.year || e.year, kind === 'series' ? 'Dizi' : 'Film'].filter(Boolean).join(' • '), image: m.image || ph(e.title), addedAt: (e.date && Date.parse(e.date)) || Date.now(), year: m.year || e.year || '' }); return; }
      added.push(normalizeItem({ id: 'imp_' + Date.now().toString(36) + '_' + i, title: e.title, subtitle: [m.year || e.year, 'Film'].filter(Boolean).join(' • '), rating: e.rating, liked: e.liked, review: e.review, addedAt: (e.watchedAt && Date.parse(e.watchedAt)) || Date.now(),
        image: m.image || ph(e.title), genres: m.genres || [], desc: m.desc || '', year: m.year || e.year, watchedAt: e.watchedAt, tmdbId: m.tmdbId || e.tmdbId, altTitle: m.altTitle && TastifyMeta.norm(m.altTitle) !== TastifyMeta.norm(e.title) ? m.altTitle : '', enriched: m.error ? 0 : Date.now(), addedAt: Date.now() }));
    });
    // en yeni izlenen en başa: tarihe göre azalan (aynı gün kendi sırasını korur), mevcut içeriğin önüne
    added.sort((a, b) => String(b.watchedAt || '').localeCompare(String(a.watchedAt || '')));
    shelf.unshift(...added);
    let wlAdded = 0, wlSeries = 0;
    // izleme listesi ASLA rafa girmez: sabit "İzlenecek Filmler" / "İzlenecek Diziler" listelerine, tekrarsız eklenir
    const byList = {};
    wlItems.forEach((w) => { const id = w.category === 'series' ? 'list_watch_series' : 'list_watch_movies'; (byList[id] = byList[id] || []).push(w); });
    Object.keys(byList).forEach((id) => {
      const list = ensureLists().find((l) => l.id === id); if (!list) return;
      const keys = new Set(list.items.map((i) => listItemKey(i.category, i.title)));
      const fresh = [];
      byList[id].sort((a, b) => b.addedAt - a.addedAt).forEach((w) => { const k = listItemKey(w.category, w.title); if (keys.has(k)) return; keys.add(k); fresh.push(w); wlAdded++; if (w.category === 'series') wlSeries++; });
      list.items.unshift(...fresh);     // en son eklenen izleme listesi filmi en başta
    });
    // günlük kayıtları: raftan ayrı saklanır
    let dAdded = 0;
    if (ctx.diary && ctx.diary.length) {
      const dk = (d) => d.title.toLowerCase() + '|' + (d.year || '') + '|' + (d.watchedAt || '') + '|' + (d.loggedAt || '');
      appState.diary = Array.isArray(appState.diary) ? appState.diary : [];
      const seen = new Set(appState.diary.map(dk)); const img = new Map(); shelf.forEach((it) => { if (/^https?:/.test(it.image || '')) { img.set(itemKey('movies', it.title), it); } });
      ctx.diary.forEach((d, i) => { if (seen.has(dk(d))) return; seen.add(dk(d)); const it = img.get(itemKey('movies', d.title)); appState.diary.push(Object.assign({ id: 'dy_' + Date.now().toString(36) + '_' + i, image: it ? it.image : '', tmdbId: it ? it.tmdbId : '' }, d)); dAdded++; });
      appState.diary = normalizeDiary(appState.diary);
    }
    $('tfi-ptext').textContent = 'Kaydediliyor…';
    await savePersistentState(appState);
    const sec = ((performance.now() - t0) / 1000).toFixed(1);
    $('tfi-progress').classList.add('hidden');
    const rp = $('tfi-report'); rp.classList.remove('hidden');
    rp.innerHTML = `<div class="font-extrabold text-lime-300 text-sm">Aktarım tamamlandı (${sec} sn)</div><div>✔ ${added.length} film eklendi</div>` +
      (ctx.stats.dup ? `<div>↺ ${ctx.stats.dup} film bu rafta zaten vardı, atlandı${merged.length ? ` (${merged.length} tanesinin puanı tamamlandı)` : ''}</div>` : '') +
      (dAdded ? `<div>📖 ${dAdded} günlük kaydı “Günlük” sekmesine eklendi (profil kartında)</div>` : '') + (cleaned ? `<div>🧹 ${cleaned} fazla/yinelenen film raftan temizlendi</div>` : '') +
      (wlAdded ? `<div>✔ ${wlAdded - wlSeries} film “İzlenecek Filmler”, ${wlSeries} dizi “İzlenecek Diziler” listesine eklendi (rafa eklenmedi)</div>` : '') +
      `<div>🎞 ${matched} film için poster/tür eşleşti</div>` +
      (noMeta ? `<div class="text-amber-200">⚠ ${noMeta} film TMDB’de bulunamadı (yer tutucu kapakla eklendi)</div>` : '') +
      (netErr ? `<div class="text-amber-200">⚠ ${netErr} film için ağ hatası: kapak/tür sonra otomatik tamamlanacak</div>` : '');
    busy = false;
    renderProfileView();
    if (typeof showToast === 'function') showToast(`${added.length} film içeri aktarıldı.`);
    TastifyMeta.enrichLibrary({ concurrency: 3 });
  }
  window.TastifyImport = { parseCsv, csvObjects, merge, parseRss, mergeRss, readFiles };
})();
