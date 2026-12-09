/* Tastify: ana kütüphane = her şeyin ana listesi.
   Kural 1: herhangi bir koleksiyondaki içerik, aynı kategorinin ana kütüphane rafında yoksa oraya da eklenir (her kayıtta kontrol edilir).
   Kural 2: ana kütüphaneden silinen içerik, ek koleksiyonlardan da silinir (yoksa kural 1 onu geri getirirdi).
   Ana kütüphaneye eklenenler ek koleksiyonlara GİTMEZ. */
(function () {
  'use strict';
  let ref = null; const snap = new Map(); const titles = new Map();                       // koleksiyon id → o koleksiyondaki içerik kimlikleri
  const key = (t) => String(t || '').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');
  // bir içeriğin tüm adları (Türkçe başlık + özgün ad); Letterboxd'dan gelen İngilizce ad, TMDB'den eklenen Türkçe adlı kayıtla eşleşsin
  const names = (it) => [key(it.title), key(it.altTitle)].filter(Boolean);
  const yr = (it) => { const m = String(it.subtitle || '').match(/\b(1[89]\d\d|20\d\d)\b/); return m ? m[1] : ''; };
  const same = (a, b) => { if (a === b) return true; const y1 = yr(a), y2 = yr(b); if (y1 && y2 && y1 !== y2) return false; const n2 = names(b); return names(a).some((n) => n2.includes(n)); };
  const ids = (col) => { const s = new Set(); Object.keys(col.shelves || {}).forEach((c) => (col.shelves[c] || []).forEach((it) => s.add(c + '|' + it.id))); return s; };
  const rebase = () => { snap.clear(); titles.clear(); (appState.collections || []).forEach((c) => { snap.set(c.id, ids(c)); Object.keys(c.shelves || {}).forEach((cat) => (c.shelves[cat] || []).forEach((it) => titles.set(c.id + '|' + cat + '|' + it.id, { names: names(it), y: yr(it) }))); }); ref = appState; };

  function mirror() {
    if (typeof appState === 'undefined' || !appState || !Array.isArray(appState.collections) || !appState.collections.length) return 0;
    if (ref !== appState) rebase();                              // ilk görüş / hesap değişimi: başlangıç durumu alınır (silme sayılmaz), eksikler yine de tamamlanır
    const main = appState.collections[0]; let added = 0, removed = 0, dedup = 0;
    main.shelves = main.shelves || {};
    // Temizlik: eskiden yanlışlıkla çoğaltılmış (mirroredFrom'lu) kopyaları, aynı içeriğin asıl kaydı varsa kaldır (Letterboxd'dan gelen asıl kayıt kalır)
    Object.keys(main.shelves).forEach((cat) => {
      const l = main.shelves[cat]; if (!Array.isArray(l)) return;
      const keep = l.filter((x) => !x.mirroredFrom || !l.some((o) => o !== x && !o.mirroredFrom && same(o, x)));
      if (keep.length !== l.length) { main.shelves[cat] = keep; dedup += l.length - keep.length; }
    });
    // Kural 2: ana kütüphaneden silinenleri ek koleksiyonlardan da sil
    const oldMain = snap.get(main.id);
    if (oldMain) {
      const now = ids(main);
      oldMain.forEach((cid) => {
        if (now.has(cid)) return;
        const cat = cid.split('|')[0], k = titles.get(main.id + '|' + cid);
        if (!k) return;
        const ghost = { title: k.names[0] || '', altTitle: k.names[1] || '', subtitle: k.y };
        if ((main.shelves[cat] || []).some((x) => same(x, ghost))) return;   // aynı içerik hâlâ ana rafta (kimliği değişmiş olabilir)
        appState.collections.slice(1).forEach((col) => {
          const l = col.shelves && col.shelves[cat]; if (!Array.isArray(l)) return;
          const keep = l.filter((x) => !same(x, ghost)); if (keep.length !== l.length) { removed += l.length - keep.length; col.shelves[cat] = keep; }
        });
      });
    }
    // Kural 1: ek koleksiyonlardaki her içerik ana rafta da olsun
    appState.collections.slice(1).forEach((col) => {
      Object.keys(col.shelves || {}).forEach((cat) => (col.shelves[cat] || []).forEach((it) => {
        if (!it.title) return;
        const list = main.shelves[cat] = main.shelves[cat] || [];
        if (list.some((x) => same(x, it))) return;
        list.unshift(Object.assign({}, it, { id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), mirroredFrom: col.id }));
        if (Array.isArray(main.hiddenCats) && main.hiddenCats.includes(cat)) main.hiddenCats = main.hiddenCats.filter((c) => c !== cat);
        added++;
      }));
    });
    if (removed && typeof showToast === 'function') showToast(`${removed} içerik ana kütüphaneden silindiği için diğer koleksiyonlardan da kaldırıldı.`);
    // yeni koleksiyonları da tanı (boşsa olduğu gibi, doluysa içerik baz alınır)
    rebase();
    return added;
  }

  const orig = window.savePersistentState;
  if (typeof orig === 'function') {
    window.savePersistentState = function (state) {
      let n = 0; try { if (state === appState) n = mirror(); } catch (e) { console.warn('mirror', e); }
      if (n && typeof showToast === 'function') showToast(`${n} içerik ana kütüphanene de eklendi.`);
      return orig.apply(this, arguments);
    };
  }
  // Tek seferlik: raflar “en yeni başta” olacak şekilde sıralanır (izlenme tarihi / eklenme zamanı, kararlı sıralama)
  // Listeler (izlenecekler vb.) da en yeni başta: eski sıra “eskiden yeniye” olduğundan bir kereliğine ters çevrilir
  function listsNewestFirst() {
    const h = (window.TASTIFY_SESSION || {}).handle; if (!h || !Array.isArray(appState.lists)) return;
    const k = 'tastify_listsnewest_v1:' + h; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
    appState.lists.forEach((l) => { if (Array.isArray(l.items) && l.items.length > 1) l.items.reverse(); });
    savePersistentState(appState); if (typeof refreshCurrentView === 'function') refreshCurrentView();
  }
  function newestFirst() {
    const h = (window.TASTIFY_SESSION || {}).handle; if (!h || typeof appState === 'undefined') return;
    const k = 'tastify_newest_v1:' + h; try { if (localStorage.getItem(k)) return; } catch (e) { return; }
    const ts = (it) => (it.watchedAt && Date.parse(it.watchedAt)) || it.addedAt || 0;
    appState.collections.forEach((c) => Object.keys(c.shelves || {}).forEach((cat) => { const l = c.shelves[cat]; if (Array.isArray(l) && l.length > 1) c.shelves[cat] = l.map((it, i) => [it, i]).sort((a, b) => (ts(b[0]) - ts(a[0])) || (a[1] - b[1])).map((x) => x[0]); }));
    try { localStorage.setItem(k, '1'); } catch (e) {}
    savePersistentState(appState); if (typeof refreshCurrentView === 'function') refreshCurrentView();
  }
  // Tek seferlik: mirror kuralı gelmeden önce ek koleksiyonlara eklenmiş içerikleri ana kütüphaneye de ekle (sayımlar tutarlı olsun)
  function backfill() {
    const h = (window.TASTIFY_SESSION || {}).handle; if (!h || typeof appState === 'undefined') return;
    const k = 'tastify_backfill_v1:' + h; try { if (localStorage.getItem(k)) return; } catch (e) { return; }
    const main = appState.collections[0]; if (!main) return; let n = 0;
    appState.collections.slice(1).forEach((col) => Object.keys(col.shelves || {}).forEach((cat) => (col.shelves[cat] || []).slice().reverse().forEach((it) => {
      if (!it.title) return; main.shelves[cat] = main.shelves[cat] || [];
      if (main.shelves[cat].some((x) => same(x, it))) return;
      main.shelves[cat].unshift(Object.assign({}, it, { id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), mirroredFrom: col.id })); n++;
      if (Array.isArray(main.hiddenCats) && main.hiddenCats.includes(cat)) main.hiddenCats = main.hiddenCats.filter((c) => c !== cat);
    })));
    try { localStorage.setItem(k, '1'); } catch (e) {}
    if (n) { rebase(); savePersistentState(appState); if (typeof refreshCurrentView === 'function') refreshCurrentView(); if (typeof showToast === 'function') showToast(`${n} içerik ana kütüphanene de eklendi (ek koleksiyonlardakiler).`); }
  }
  const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { clearInterval(iv); try { backfill(); newestFirst(); listsNewestFirst(); } catch (e) { console.warn(e); } } }, 300);
  window.TastifyMirror = { mirror, rebase };
})();
