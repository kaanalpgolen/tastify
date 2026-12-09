/* 3D Sanal Kütüphane (PRO) giriş noktası. Ağır sahne kodu (tastify-3d.js) yalnızca butona basılınca yüklenir. */
(function () {
  'use strict';
  let loading = null;
  function isPro() {
    const s = (window.TastifyBackend && window.TastifyBackend.session && window.TastifyBackend.session()) || {};
    return !!s.crew || localStorage.getItem('tastify_pro') === '1';
  }
  function load() {
    if (window.Tastify3D) return Promise.resolve(window.Tastify3D);
    return loading || (loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'tastify-3d.js?v=20261209d'; s.onload = () => res(window.Tastify3D); s.onerror = () => { loading = null; rej(new Error('3D modülü yüklenemedi')); }; document.head.appendChild(s); }));
  }
  async function launch() {
    if (!isPro()) { showToast('3D Sanal Kütüphane PRO hesaplara özeldir. CREW hesapları PRO yetkisine sahiptir.'); return; }
    showToast('3D kütüphane yükleniyor…');
    try { (await load()).open(); } catch (e) { showToast(e.message); }
  }
  function addButton() {
    const front = document.getElementById('btn-view-front'); if (!front || document.getElementById('btn-open-3d')) return;
    const b = document.createElement('button');
    b.id = 'btn-open-3d'; b.type = 'button';
    b.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase cursor-pointer bg-gradient-to-r from-[#7C3AED] to-[#84CC16] text-slate-950 ml-2';
    b.innerHTML = '🧊 3D Kütüphane <span style="font-size:9px;background:#0D0A14;color:#BEF264;border-radius:6px;padding:1px 5px;margin-left:4px">PRO</span>';
    b.addEventListener('click', launch);
    front.parentElement.appendChild(b);
  }
  const orig = window.renderProfileView;
  window.renderProfileView = function () { const r = orig.apply(this, arguments); try { addButton(); } catch (e) {} return r; };
  window.TastifyOpen3D = launch;
})();
