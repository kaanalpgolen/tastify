/* Tastify — Oluştur formu: afişi değiştir (TMDB/diğer kaynaklar) + günlüğe de ekle. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const today = () => new Date().toISOString().slice(0, 10);
  function typeNow() { const c = $('create-item-category'); return (typeof typeOf === 'function' && c) ? typeOf(c.value) : 'movies'; }
  function wire() {
    const form = $('create-page-item-form'); if (!form || $('btn-create-poster')) return;
    const pickBtn = $('btn-create-pick-file'); if (!pickBtn) return;
    // 1) Afişi değiştir
    const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-create-poster';
    b.className = 'px-4 py-2.5 rounded-xl text-xs font-bold bg-lime-400/15 hover:bg-lime-400/25 text-lime-200 border border-lime-400/40 cursor-pointer';
    b.textContent = '🖼 Afişi Değiştir';
    pickBtn.parentNode.insertBefore(b, pickBtn);
    b.addEventListener('click', () => {
      const title = $('create-item-title').value.trim();
      if (!title) { if (typeof showToast === 'function') showToast('Önce başlığı yaz ya da katalogdan bir içerik seç.'); return; }
      if (!window.TastifyPosters) return;
      const sub = $('create-item-subtitle').value; const pk = window.__createPick || {};
      const year = pk.year || (/\b(19|20)\d{2}\b/.exec(sub) || [''])[0];
      TastifyPosters.open({ type: typeNow(), title, year, author: '', tmdbId: pk.tmdbId, current: (window.__createGetImage && window.__createGetImage()) || '', onPick: (url) => {
        if (window.__createSetImage) window.__createSetImage(url);
        const prev = $('create-cover-preview'); prev.src = url; prev.classList.remove('hidden');
        if (typeof showToast === 'function') showToast('Afiş seçildi.');
      } });
    });
    // 2) Günlüğe de ekle
    const sub = form.querySelector('button[type="submit"]'); const foot = sub && sub.parentElement;
    const blk = document.createElement('div'); blk.id = 'create-diary-block';
    blk.className = 'p-4 rounded-2xl bg-[#0D0A14]/90 border border-lime-400/30 space-y-2';
    blk.innerHTML = `<label class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-lime-300 cursor-pointer"><input id="create-dy-on" type="checkbox"/> Günlüğe de ekle</label>
      <div id="create-dy-fields" class="hidden flex flex-wrap items-center gap-3"><label class="text-[11px] font-bold text-purple-200">Tarih <input id="create-dy-date" type="date" value="${today()}" class="ml-1 px-2 py-1 rounded-lg bg-[#161122] border border-purple-400/30 text-xs text-white"/></label><label class="flex items-center gap-1.5 text-[11px] text-purple-100 cursor-pointer"><input id="create-dy-rew" type="checkbox"/> Tekrar</label></div>`;
    if (foot) foot.parentNode.insertBefore(blk, foot);
    blk.querySelector('#create-dy-on').addEventListener('change', (e) => blk.querySelector('#create-dy-fields').classList.toggle('hidden', !e.target.checked));
    form.addEventListener('submit', () => {
      const on = $('create-dy-on'); if (!on || !on.checked) return;
      const title = $('create-item-title').value.trim(); if (!title || !(window.__createGetImage && window.__createGetImage())) return;
      const d = { cat: $('create-item-category').value, title, sub: $('create-item-subtitle').value, rating: +$('create-rating-slider').value || null, review: $('create-item-review').value.trim(), date: $('create-dy-date').value || today(), rew: $('create-dy-rew').checked, img: window.__createGetImage(), pk: window.__createPick || {}, liked: /♥|❤/.test(($('create-like-icon') || {}).textContent || '') };
      const year = d.pk.year || (/\b(19|20)\d{2}\b/.exec(d.sub) || [''])[0];
      setTimeout(async () => {
        appState.diary = Array.isArray(appState.diary) ? appState.diary : [];
        appState.diary.unshift({ id: 'dy_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), title: d.title, year, category: d.cat, watchedAt: d.date, loggedAt: today(), rating: d.rating, rewatch: d.rew, liked: d.liked, review: d.review, tags: '', image: /^https?:/.test(d.img || '') ? d.img : '', tmdbId: d.pk.tmdbId || '' });
        if (typeof normalizeDiary === 'function') appState.diary = normalizeDiary(appState.diary);
        await savePersistentState(appState);
        const o = $('create-dy-on'); if (o) { o.checked = false; $('create-dy-fields').classList.add('hidden'); }
      }, 400);
    });
  }
  document.addEventListener('DOMContentLoaded', wire);
  if (document.readyState !== 'loading') wire();
})();
