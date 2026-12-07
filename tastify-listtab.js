/* Tastify — Listeler artık profil kartındaki sekme satırında (Koleksiyonlar • Listeler • Günlük • Tüm Kütüphane).
   Listelerim kartı sayfada durmaz; “☰ Listeler” ile açılan pencerede gösterilir (aynı kart, aynı işlevler). */
(function () {
  'use strict';
  const card = () => document.getElementById('lists-card');
  const home = () => document.getElementById('lists-section');
  function restore() { const c = card(), h = home(); if (c && h && !h.contains(c)) h.appendChild(c); }
  const origOpen = window.openOverlay, origClose = window.closeOverlay;
  window.openOverlay = function () { restore(); return origOpen.apply(this, arguments); };
  window.closeOverlay = function () { restore(); return origClose.apply(this, arguments); };
  function open() {
    const c = card(); if (!c) return;
    window.openOverlay('☰ Listelerim', (body) => { body.innerHTML = ''; body.appendChild(c); if (typeof renderProfileLists === 'function') renderProfileLists(); });
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-lists-tab')) open(); });
  const badge = () => { const b = document.getElementById('tab-lists-badge'); if (b && typeof appState !== 'undefined' && Array.isArray(appState.lists)) b.textContent = appState.lists.length; };
  new MutationObserver(() => { clearTimeout(badge.t); badge.t = setTimeout(badge, 80); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(badge, 1000); badge();
  window.TastifyListTab = { open, badge };
})();
