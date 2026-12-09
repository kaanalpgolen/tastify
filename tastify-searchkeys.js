/* Arama kutuları: Enter aramayı çalıştırır (formu göndermez / alttaki alana atlamaz), yazarken kısa beklemeyle otomatik arar (telefonda "Ara"ya basmak gerekmez). */
(function () {
  'use strict';
  const PAIRS = [['page-search-input', 'btn-page-search-run'], ['api-search-input', 'btn-api-search'], ['create-api-query', 'btn-create-api-search']];
  const DELAY = 550, MIN = 2;

  // Eski (geç dönen) sonuçlar yenisinin üstüne yazılmasın: yalnızca arama kutularından gelen (strict) çağrılar için
  const orig = window.fetchCatalogResultsByCategory;
  if (typeof orig === 'function') {
    let seq = 0;
    window.fetchCatalogResultsByCategory = async function (cat, q, opt) {
      if (!opt || !opt.strict) return orig.apply(this, arguments);
      const my = ++seq; const r = await orig.apply(this, arguments);
      if (my !== seq) return new Promise(() => {});   // araya yeni arama girdi: bu sonuç gösterilmez
      return r;
    };
  }

  PAIRS.forEach(([iid, bid]) => {
    const inp = document.getElementById(iid), btn = document.getElementById(bid); if (!inp || !btn) return;
    let t = null, last = '';
    inp.setAttribute('enterkeyhint', 'search'); inp.setAttribute('autocomplete', 'off');
    const run = () => { clearTimeout(t); const v = inp.value.trim(); if (v.length < MIN) return; last = v; btn.click(); };
    inp.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault(); e.stopPropagation(); run();
    });
    inp.addEventListener('input', () => {
      clearTimeout(t); const v = inp.value.trim();
      if (!v) { last = ''; return; }
      if (v.length < MIN || v === last) return;
      t = setTimeout(run, DELAY);
    });
  });
})();
