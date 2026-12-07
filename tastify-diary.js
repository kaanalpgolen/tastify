/* Tastify — Günlük (Letterboxd diary): profil kartındaki “📖 Günlük” sekmesi.
   Film başına birden çok izleme kaydı; izlenme tarihine göre ay ay gruplanır. Raflardan bağımsızdır. */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const stars = (r) => (r == null ? '' : Math.round(r) + '/100');
  const norm = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const PAGE = 60;

  const CATS = [['movies', '🎬 Film'], ['series', '📺 Dizi'], ['comics', '📖 Kitap'], ['music', '🎵 Müzik'], ['games', '🎮 Oyun']];
  const iso = (v) => { if (!v) return ''; if (/^\d{4}-\d{2}-\d{2}/.test(String(v))) return String(v).slice(0, 10); const t = typeof v === 'number' ? v : Date.parse(v); return t ? new Date(t).toISOString().slice(0, 10) : ''; };
  function entriesFor(cat) {   // yalnızca bilinçli günlük kayıtları (Letterboxd diary + içerik sayfasından “Günlüğe kaydet”)
    const d = Array.isArray(appState.diary) ? appState.diary : [];
    return d.filter((x) => (x.category || 'movies') === cat).map((x) => Object.assign({ dated: true }, x));
  }
  function entries() { return entriesFor('movies'); }
  function imageMap() { // başlık → afiş (raftaki filmlerden), bir kez hesaplanır
    const m = new Map();
    try { appState.collections.forEach((c) => (c.shelves.movies || []).forEach((it) => { if (it.image && !m.has(norm(it.title))) m.set(norm(it.title), it.image); })); } catch (e) {}
    return m;
  }
  function open() {
    const st = { dir: 'desc', q: '', year: 'all', min: 0, rew: false, rev: false, shown: PAGE, cat: 'movies' };
    window.openOverlay('📖 Günlük', (body) => {
      body.innerHTML = `<div id="dy-cats" class="flex flex-wrap gap-2 mb-3"></div><div class="flex flex-wrap items-center gap-2 mb-3">
          <input id="dy-q" type="search" placeholder="Günlükte ara…" class="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs text-white"/>
          <select id="dy-year" aria-label="Yıl" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer"></select>
          <select id="dy-min" aria-label="Puan" class="px-3 py-2 rounded-xl bg-[#161122] border border-purple-400/30 text-xs font-bold text-white cursor-pointer"><option value="0">Tüm puanlar</option><option value="60">60+</option><option value="80">80+</option><option value="90">90+</option></select>
          <label class="flex items-center gap-1.5 text-xs text-purple-100 cursor-pointer"><input id="dy-rew" type="checkbox"/> Tekrar izlenenler</label>
          <label class="flex items-center gap-1.5 text-xs text-purple-100 cursor-pointer"><input id="dy-rev" type="checkbox"/> Yorumlular</label>
          <button type="button" id="dy-dir" class="px-3 py-2 rounded-xl bg-white/5 border border-purple-400/30 text-xs font-extrabold text-lime-300 cursor-pointer">↓ Yeniden eskiye</button>
        </div><p id="dy-info" class="text-xs text-purple-200/70 mb-3"></p><div id="dy-body" class="space-y-5"></div><div class="flex justify-center py-4"><button type="button" id="dy-more" class="hidden px-5 py-2 rounded-xl bg-white/5 border border-purple-400/30 text-xs font-extrabold text-purple-100 cursor-pointer">Daha fazla göster</button></div>`;
      const $ = (id) => body.querySelector('#' + id);
      const imgs = imageMap(); let all = [];
      function setCat(c) {
        st.cat = c; st.year = 'all'; st.rew = false; $('dy-rew').checked = false; st.shown = PAGE; all = entriesFor(c);
        const years = [...new Set(all.map((d) => (d.watchedAt || '').slice(0, 4)).filter(Boolean))].sort().reverse();
        $('dy-year').innerHTML = '<option value="all">Tüm yıllar</option>' + years.map((y) => `<option value="${y}">${y}</option>`).join('') + (all.some((d) => !d.watchedAt) ? '<option value="none">Tarihsiz</option>' : '');
        $('dy-cats').innerHTML = CATS.map(([id, lb]) => `<button type="button" data-dy-cat="${id}" class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer ${id === c ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-white/5 text-purple-100 border-purple-400/30'}">${lb} <span class="opacity-70">${entriesFor(id).length}</span></button>`).join('');
        $('dy-cats').querySelectorAll('[data-dy-cat]').forEach((b) => b.addEventListener('click', () => setCat(b.dataset.dyCat)));
        $('dy-rew').parentElement.style.display = '';
        render();
      }
      function render() {
        $('dy-dir').textContent = st.dir === 'desc' ? '↓ Yeniden eskiye' : '↑ Eskiden yeniye';
        let list = all.filter((d) => (st.year === 'all' || (st.year === 'none' ? !d.watchedAt : (d.watchedAt || '').startsWith(st.year))) && (!st.min || (d.rating != null && d.rating >= st.min)) && (!st.rew || d.rewatch) && (!st.rev || d.review) && (!st.q || norm(d.title).includes(norm(st.q))));
        const sgn = st.dir === 'desc' ? -1 : 1;
        list = list.slice().sort((a, b) => { const x = a.watchedAt || a.loggedAt || '', y = b.watchedAt || b.loggedAt || ''; if (!x && !y) return 0; if (!x) return 1; if (!y) return -1; return sgn * (x < y ? -1 : x > y ? 1 : 0); });
        $('dy-info').textContent = all.length ? `${list.length} kayıt${list.length !== all.length ? ` (toplam ${all.length})` : ''}` : '';
        const out = $('dy-body'); out.innerHTML = '';
        if (!all.length) { out.innerHTML = '<div class="rounded-3xl border border-dashed border-purple-500/40 p-6 text-center text-sm text-purple-100">Bu kategoride henüz günlük kaydı yok. Bir içeriğin sayfasında <b>Günlüğe kaydet</b>’e bas; Letterboxd <b>diary.csv</b> kayıtların da filmlerde burada görünür.</div>'; $('dy-more').classList.add('hidden'); return; }
        if (!list.length) { out.innerHTML = '<p class="text-xs text-purple-300/65 italic">Bu filtreyle kayıt yok.</p>'; $('dy-more').classList.add('hidden'); return; }
        const part = list.slice(0, st.shown); let curKey = null, grid = null; const frag = document.createDocumentFragment();
        part.forEach((d) => {
          const key = d.watchedAt ? d.watchedAt.slice(0, 7) : 'none';
          if (key !== curKey) { curKey = key; const sec = document.createElement('section'); const h = document.createElement('h3'); h.className = 'text-sm font-extrabold text-lime-300 mb-2'; h.textContent = key === 'none' ? 'Tarihsiz' : `${MONTHS[parseInt(key.slice(5), 10) - 1]} ${key.slice(0, 4)}`; grid = document.createElement('div'); grid.className = 'grid grid-cols-1 md:grid-cols-2 gap-2.5'; sec.appendChild(h); sec.appendChild(grid); frag.appendChild(sec); }
          const img = d.image || imgs.get(norm(d.title)) || '';
          const el = document.createElement('div'); el.className = 'dy-entry flex gap-3 rounded-2xl bg-[#161122] border border-purple-500/25 p-2.5'; el.dataset.coverType = st.cat; el.dataset.coverSub = d.sub || ''; el.dataset.title = d.title;
          el.innerHTML = `<img loading="lazy" decoding="async" src="${esc(img)}" alt="${esc(d.title)}" class="w-14 h-20 object-cover rounded-lg bg-black/50 flex-shrink-0"/>
            <div class="min-w-0 flex-1"><p class="text-xs font-extrabold text-white line-clamp-1">${esc(d.title)} <span class="font-normal text-purple-300/70">${esc(d.year || d.sub || '')}</span></p>
            <p class="text-[11px] text-purple-200/70">${d.dated === false ? 'eklendi: ' : ''}${d.watchedAt ? new Date(d.watchedAt + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'tarih yok'}${d.rewatch ? ' • 🔁 tekrar' : ''}${d.liked ? ' • ❤️' : ''}</p>
            <p class="text-[12px] font-black text-lime-300">${stars(d.rating)}</p>${d.review ? `<p class="text-[11px] text-purple-100/80 line-clamp-2 mt-0.5">${esc(d.review)}</p>` : ''}${d.tags ? `<p class="text-[10px] text-purple-300/60 line-clamp-1">#${esc(d.tags.split(/,\s*/).join(' #'))}</p>` : ''}</div><button type="button" data-dy-del="${esc(d.id || '')}" title="Kaydı sil" class="self-start text-rose-300 text-xs cursor-pointer px-1">✕</button>`;
          el.style.cursor = 'pointer';
          el.addEventListener('click', async (ev) => {
            const del = ev.target.closest('[data-dy-del]');
            if (del) { appState.diary = (appState.diary || []).filter((x) => x.id !== del.dataset.dyDel); await savePersistentState(appState); setCat(st.cat); return; }
            if (typeof openContentPage === 'function') openContentPage(st.cat, { title: d.title, subtitle: d.sub || '', image: d.image || imgs.get(norm(d.title)) || '', year: d.year, tmdbId: d.tmdbId });
          });
          grid.appendChild(el);
        });
        out.appendChild(frag);
        $('dy-more').classList.toggle('hidden', list.length <= st.shown); $('dy-more').textContent = `Daha fazla göster (${list.length - st.shown} kayıt daha)`;
      }
      let tm = null;
      $('dy-q').addEventListener('input', (e) => { clearTimeout(tm); tm = setTimeout(() => { st.q = e.target.value; st.shown = PAGE; render(); }, 120); });
      $('dy-year').addEventListener('change', (e) => { st.year = e.target.value; st.shown = PAGE; render(); });
      $('dy-min').addEventListener('change', (e) => { st.min = +e.target.value; st.shown = PAGE; render(); });
      $('dy-rew').addEventListener('change', (e) => { st.rew = e.target.checked; st.shown = PAGE; render(); });
      $('dy-rev').addEventListener('change', (e) => { st.rev = e.target.checked; st.shown = PAGE; render(); });
      $('dy-dir').addEventListener('click', () => { st.dir = st.dir === 'desc' ? 'asc' : 'desc'; st.shown = PAGE; render(); });
      $('dy-more').addEventListener('click', () => { st.shown += PAGE; render(); });
      setCat('movies');
    });
  }
  const badge = () => { const b = document.getElementById('tab-diary-badge'); if (!b || typeof appState === 'undefined') return; b.textContent = (appState.diary || []).length; };
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-diary-tab')) open(); });
  new MutationObserver(() => { clearTimeout(badge.t); badge.t = setTimeout(badge, 80); }).observe(document.documentElement, { childList: true, subtree: true });
  window.TastifyDiary = { open, badge };
})();
