/* Tastify: koleksiyondan ana kütüphaneye tek yönlü yansıtma.
   Kural: ana kütüphane DIŞINDAki bir koleksiyona (örn. "Spider-Man") eklenen içerik, aynı kategorinin
   ana kütüphanedeki rafına da eklenir (çizgi roman → Kitaplar). Ana kütüphaneye eklenenler ek koleksiyonlara GİTMEZ.
   Yalnızca YENİ eklenen içerik yansıtılır; ana kütüphaneden silinen bir içerik bir daha kendiliğinden geri gelmez. */
(function () {
  'use strict';
  let ref = null; const snap = new Map();                       // koleksiyon id → o koleksiyondaki içerik kimlikleri
  const key = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const ids = (col) => { const s = new Set(); Object.keys(col.shelves || {}).forEach((c) => (col.shelves[c] || []).forEach((it) => s.add(c + '|' + it.id))); return s; };
  const rebase = () => { snap.clear(); (appState.collections || []).forEach((c) => snap.set(c.id, ids(c))); ref = appState; };

  function mirror() {
    if (typeof appState === 'undefined' || !appState || !Array.isArray(appState.collections) || !appState.collections.length) return 0;
    if (ref !== appState) { rebase(); return 0; }                // ilk görüş / hesap değişimi: sadece başlangıç durumu
    const main = appState.collections[0]; let added = 0;
    appState.collections.slice(1).forEach((col) => {
      const old = snap.get(col.id);
      if (!old) return;                                          // yeni koleksiyon: içeriği boşken kaydedilir, sonraki eklemeler izlenir
      Object.keys(col.shelves || {}).forEach((cat) => (col.shelves[cat] || []).forEach((it) => {
        if (old.has(cat + '|' + it.id) || !it.title) return;
        main.shelves = main.shelves || {};
        const list = main.shelves[cat] = main.shelves[cat] || [];
        if (list.some((x) => key(x.title) === key(it.title))) return;
        list.unshift(Object.assign({}, it, { id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), mirroredFrom: col.id }));
        if (Array.isArray(main.hiddenCats) && main.hiddenCats.includes(cat)) main.hiddenCats = main.hiddenCats.filter((c) => c !== cat);
        added++;
      }));
    });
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
      if (main.shelves[cat].some((x) => key(x.title) === key(it.title))) return;
      main.shelves[cat].unshift(Object.assign({}, it, { id: 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), mirroredFrom: col.id })); n++;
      if (Array.isArray(main.hiddenCats) && main.hiddenCats.includes(cat)) main.hiddenCats = main.hiddenCats.filter((c) => c !== cat);
    })));
    try { localStorage.setItem(k, '1'); } catch (e) {}
    if (n) { rebase(); savePersistentState(appState); if (typeof refreshCurrentView === 'function') refreshCurrentView(); if (typeof showToast === 'function') showToast(`${n} içerik ana kütüphanene de eklendi (ek koleksiyonlardakiler).`); }
  }
  const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { clearInterval(iv); try { backfill(); newestFirst(); listsNewestFirst(); } catch (e) { console.warn(e); } } }, 300);
  window.TastifyMirror = { mirror, rebase };
})();
