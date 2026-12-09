/* Tastify hesap paneli: "Giriş Yap" / "Hesap Oluştur" + misafir modu.
   Uygulama artık giriş ekranıyla açılmaz: oturum yoksa misafir olarak gezilir (Ana Sayfa, Arama, içerik sayfaları).
   Hesap gerektiren bir şeye (Oluştur, Eşleşme, Arkadaşlar, Profil, rafa ekleme…) dokunulunca bu panel açılır.
   Misafirin hiçbir verisi kaydedilmez ve buluta gönderilmez. */
(function () {
  'use strict';
  const B = window.TastifyBackend;
  if (!B) return;
  const GUEST = !!window.TASTIFY_GUEST;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GATE = {
    create: 'İçerik oluşturmak için hesap gerekli.',
    location: 'Eşleşmeleri görmek için hesap gerekli.',
    friends: 'Arkadaşlarını görmek ve eklemek için hesap gerekli.',
    profile: 'Profilini ve raflarını görmek için hesap gerekli.'
  };
  const ADD_MSG = 'Rafına içerik eklemek için hesap gerekli.';
  const inputCls = 'w-full rounded-xl bg-[#0D0A14] border border-purple-500/30 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400';
  const lblCls = 'text-[11px] font-bold uppercase text-purple-300';
  const tabCls = 'flex-1 rounded-xl py-2 text-sm font-extrabold transition cursor-pointer';
  const ON = ' bg-lime-400 text-[#0D0A14]', OFF = ' bg-purple-500/15 text-purple-100 hover:bg-purple-500/25';
  let mode = 'login';

  function build() {
    let ov = $('tf-login');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'tf-login';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:300;display:none;align-items:center;justify-content:center;padding:1rem;background:rgba(13,10,20,.95);overflow-y:auto';
    ov.innerHTML = `
      <div class="w-full max-w-sm rounded-3xl bg-[#161122] border border-purple-500/30 p-6 space-y-4 shadow-2xl relative" style="margin:auto">
        <button type="button" id="tf-auth-close" aria-label="Kapat" class="absolute top-3 right-3 w-8 h-8 rounded-full text-purple-200/80 hover:text-white hover:bg-purple-500/20 text-lg leading-none cursor-pointer">×</button>
        <div class="flex items-center gap-3"><img src="tastify_logo.png" width="44" height="44" alt="Tastify" class="w-11 h-11 object-contain"/>
          <div><div class="text-2xl font-extrabold text-white brand-font">Tastify</div><div class="text-xs text-purple-200/65" id="tf-auth-sub">Hesabınla giriş yap</div></div></div>
        <p id="tf-auth-reason" class="hidden text-xs font-bold text-lime-300 bg-lime-400/10 border border-lime-400/30 rounded-xl px-3 py-2"></p>
        <div class="flex gap-2 p-1 rounded-2xl bg-[#0D0A14]" role="tablist">
          <button type="button" id="tf-tab-login" data-tab="login" role="tab" class="${tabCls}">Giriş Yap</button>
          <button type="button" id="tf-tab-signup" data-tab="signup" role="tab" class="${tabCls}">Hesap Oluştur</button>
        </div>

        <form id="tf-login-form" class="space-y-3" novalidate>
          <div class="space-y-1"><label for="tf-login-user" class="${lblCls}">Kullanıcı adı</label>
            <input id="tf-login-user" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="@kullaniciadi" class="${inputCls}"/></div>
          <div class="space-y-1"><label for="tf-login-pass" class="${lblCls}">Şifre</label>
            <input id="tf-login-pass" type="password" autocomplete="current-password" class="${inputCls}"/></div>
          <p id="tf-login-err" class="hidden text-xs text-red-300"></p>
          <button id="tf-login-btn" type="submit" class="w-full rounded-xl bg-lime-400 text-[#0D0A14] font-black py-2.5 text-sm hover:bg-lime-300 transition cursor-pointer">Giriş Yap</button>
        </form>

        <form id="tf-signup-form" class="space-y-3 hidden" novalidate>
          <div class="space-y-1"><label for="tf-su-user" class="${lblCls}">Kullanıcı adı</label>
            <input id="tf-su-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="@kullaniciadi" class="${inputCls}"/>
            <p class="text-[10px] text-purple-300/60">2–30 karakter: küçük harf, rakam, alt çizgi. Sonradan değiştirilemez.</p></div>
          <div class="space-y-1"><label for="tf-su-name" class="${lblCls}">Görünen ad <span class="normal-case font-normal text-purple-300/60">(isteğe bağlı)</span></label>
            <input id="tf-su-name" autocomplete="nickname" maxlength="40" placeholder="Adın" class="${inputCls}"/></div>
          <div class="space-y-1"><label for="tf-su-pass" class="${lblCls}">Şifre</label>
            <input id="tf-su-pass" type="password" autocomplete="new-password" maxlength="72" class="${inputCls}"/>
            <p class="text-[10px] text-purple-300/60">En az 6 karakter.</p></div>
          <div class="space-y-1"><label for="tf-su-pass2" class="${lblCls}">Şifre (tekrar)</label>
            <input id="tf-su-pass2" type="password" autocomplete="new-password" maxlength="72" class="${inputCls}"/></div>
          <p id="tf-su-err" class="hidden text-xs text-red-300"></p>
          <button id="tf-su-btn" type="submit" class="w-full rounded-xl bg-lime-400 text-[#0D0A14] font-black py-2.5 text-sm hover:bg-lime-300 transition cursor-pointer">Hesap Oluştur</button>
        </form>

        <button type="button" id="tf-auth-guest" class="w-full text-xs font-bold text-purple-300 hover:text-lime-300 transition cursor-pointer">Misafir olarak gezmeye devam et</button>
        <p class="text-[10px] text-purple-300/50">${B.mode === 'cloud' ? 'Bulut modu: kimlik doğrulama sunucuda yapılır; hesabınla her cihazdan girebilirsin.' : 'Yerel demo modu: hesaplar yalnızca bu tarayıcıda saklanır. Çok cihazlı kullanım için README’deki Bulut moduna bak.'}</p>
      </div>`;
    document.body.appendChild(ov);

    ov.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.tab)));
    $('tf-auth-close').addEventListener('click', hide);
    $('tf-auth-guest').addEventListener('click', hide);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) hide(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov.style.display !== 'none') hide(); });

    const busy = (btn, on, txt) => { btn.disabled = on; btn.style.opacity = on ? '.7' : ''; btn.textContent = txt; };
    const showErr = (id, m) => { const el = $(id); el.textContent = m; el.classList.remove('hidden'); };
    $('tf-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('tf-login-err'); err.classList.add('hidden');
      const u = $('tf-login-user').value.trim(), p = $('tf-login-pass').value;
      if (!u || !p) return showErr('tf-login-err', 'Kullanıcı adı ve şifreyi yaz.');
      busy($('tf-login-btn'), true, 'Giriş yapılıyor…');
      try { await B.signIn(u, p); location.reload(); }
      catch (ex) { showErr('tf-login-err', ex.message || 'Giriş başarısız.'); busy($('tf-login-btn'), false, 'Giriş Yap'); }
    });
    $('tf-signup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('tf-su-err').classList.add('hidden');
      const u = $('tf-su-user').value, n = $('tf-su-name').value, p = $('tf-su-pass').value, p2 = $('tf-su-pass2').value;
      if (!u.trim() || !p) return showErr('tf-su-err', 'Kullanıcı adı ve şifreyi yaz.');
      if (p !== p2) return showErr('tf-su-err', 'Şifreler aynı değil.');
      busy($('tf-su-btn'), true, 'Hesap oluşturuluyor…');
      try { await B.register(u, n, p); location.reload(); }
      catch (ex) { showErr('tf-su-err', ex.message || 'Hesap oluşturulamadı.'); busy($('tf-su-btn'), false, 'Hesap Oluştur'); }
    });
    return ov;
  }

  function setMode(m) {
    mode = m === 'signup' ? 'signup' : 'login';
    build();
    $('tf-login-form').classList.toggle('hidden', mode !== 'login');
    $('tf-signup-form').classList.toggle('hidden', mode !== 'signup');
    $('tf-tab-login').className = tabCls + (mode === 'login' ? ON : OFF);
    $('tf-tab-signup').className = tabCls + (mode === 'signup' ? ON : OFF);
    $('tf-tab-login').setAttribute('aria-selected', mode === 'login'); $('tf-tab-signup').setAttribute('aria-selected', mode === 'signup');
    $('tf-auth-sub').textContent = mode === 'login' ? 'Hesabınla giriş yap' : 'Yeni hesap oluştur';
    setTimeout(() => { const f = $(mode === 'login' ? 'tf-login-user' : 'tf-su-user'); const t = mode === 'login' && f.value ? $('tf-login-pass') : f; if (t) t.focus(); }, 30);
  }

  /* show('login'|'signup', 'neden hesap gerekli', 'önceden doldurulacak kullanıcı adı') */
  function show(m, reason, prefill) {
    const ov = build();
    const r = $('tf-auth-reason');
    r.textContent = reason ? '🔒 ' + reason : ''; r.classList.toggle('hidden', !reason);
    $('tf-auth-guest').style.display = GUEST ? '' : 'none';
    if (prefill) $('tf-login-user').value = '@' + String(prefill).replace(/^@/, '');
    ov.style.display = 'flex';
    document.body.classList.add('overflow-hidden');
    setMode(m);
  }
  function hide() { const ov = $('tf-login'); if (ov) ov.style.display = 'none'; if (!($('overlay-view') && !$('overlay-view').classList.contains('hidden'))) document.body.classList.remove('overflow-hidden'); }
  const need = (msg) => show('login', msg || 'Bu özellik için hesap gerekli.');
  window.TastifyAuth = { show, hide, need, isOpen: () => { const o = $('tf-login'); return !!o && o.style.display !== 'none'; } };
  window.addEventListener('tastify:need-account', () => need());

  /* Hesap değiştir (CREW menüsü) sonrası: giriş sekmesi kullanıcı adı dolu açılır */
  document.addEventListener('DOMContentLoaded', () => {
    const pre = sessionStorage.getItem('tf_prefill');
    if (pre && GUEST) { sessionStorage.removeItem('tf_prefill'); show('login', '', pre); }
  });

  /* Giriş yapılmışsa: kayıtlı veri buluttan gelene kadar sayfa boş (0 içerik) görünmesin, "Yükleniyor" göster. */
  if (!window.TASTIFY_GUEST) {
    const st = document.createElement('style');
    st.textContent = 'body.tf-loading [id^="view-"]{opacity:.15;pointer-events:none;transition:opacity .2s}#tf-loadbar{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:9000;padding:8px 16px;border-radius:999px;background:#161122;border:1px solid rgba(132,204,22,.6);color:#d9f99d;font-size:12px;font-weight:800;box-shadow:0 6px 24px rgba(0,0,0,.5)}';
    document.head.appendChild(st);
    document.addEventListener('DOMContentLoaded', () => {
      document.body.classList.add('tf-loading');
      const bar = document.createElement('div'); bar.id = 'tf-loadbar'; bar.textContent = 'Kütüphanen yükleniyor…'; document.body.appendChild(bar);
      const t0 = Date.now();
      const iv = setInterval(() => {
        if ((typeof stateLoaded !== 'undefined' && stateLoaded) || Date.now() - t0 > 20000) {
          clearInterval(iv);
          setTimeout(() => { document.body.classList.remove('tf-loading'); bar.remove(); }, 120);   // refreshCurrentView önce çizsin
        }
      }, 60);
    });
  }

  if (!GUEST) return;

  /* ===================== Misafir modu ===================== */
  { const h = String(location.hash || '').replace(/^#/, ''); if (GATE[h]) { try { history.replaceState(null, '', '#home'); } catch (e) {} } }   // yenilemede hesap isteyen sayfada kalma

  // Hesap gerektiren sekmeler: sayfaya gitme, paneli aç
  const origNav = window.navigateTo;
  window.navigateTo = function (route) {
    if (GATE[route]) { need(GATE[route]); return; }
    return origNav.apply(this, arguments);
  };
  // Rafa / listeye ekleme: hesap iste
  ['openItemModal', 'quickAddItemToShelf', 'addItemDirect', 'openListModal', 'addWithPosterChoice'].forEach((n) => {
    if (typeof window[n] === 'function') window[n] = function () { need(ADD_MSG); return Promise.resolve(); };
  });
  // Profil görüntüleme (kişi kartları vb.): hesap iste
  ['openUserProfileByHandle', 'openUserProfile'].forEach((n) => { window[n] = function () { need('Profilleri görmek için hesap gerekli.'); }; });
  // İçerik sayfasındaki puan / yorum / beğeni / liste / günlük düğmeleri: hesap iste
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#tfc-rsave, #tfc-unrate, #tfc-review-save, #tfc-like, #tfc-list, #tfc-log-btn, #tfc-poster');
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    need('Puan vermek, yorum yazmak ve beğenmek için hesap gerekli.');
  }, true);
  // Güvenlik ağı: misafirin değişiklikleri hiçbir yere yazılmaz
  window.savePersistentState = async function () { return true; };

  // Üst çubukta Giriş / Kayıt düğmesi
  function headerBtn() {
    const header = document.querySelector('header > div');
    if (!header || $('tf-guest-btn')) return;
    const w = document.createElement('div'); w.id = 'tf-guest-btn'; w.className = 'flex items-center gap-2 flex-shrink-0';
    w.innerHTML = '<button type="button" data-g="login" class="text-xs font-extrabold px-3 py-2 rounded-full bg-purple-500/15 border border-purple-500/35 text-purple-100 hover:border-lime-400 transition cursor-pointer">Giriş Yap</button>' +
      '<button type="button" data-g="signup" class="text-xs font-extrabold px-3 py-2 rounded-full bg-lime-400 text-[#0D0A14] hover:bg-lime-300 transition cursor-pointer">Hesap Oluştur</button>';
    w.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => show(b.dataset.g)));
    header.appendChild(w);
  }

  // Ana sayfa: arkadaş etkinliği ve eşleşmeler hesap ister
  const cta = (text) => `<div class="col-span-full rounded-3xl border border-dashed border-purple-500/30 p-6 text-center space-y-3"><p class="text-sm text-purple-200/80">${esc(text)}</p><button type="button" data-g-cta class="px-4 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 hover:brightness-110 transition cursor-pointer">Hesap Oluştur</button></div>`;
  function paintCta() {
    const f = $('home-friends-feed');
    if (f) { f.style.cssText = ''; f.innerHTML = cta('Arkadaşlarının son etkinliklerini görmek için hesap oluştur ya da giriş yap.'); }
    const m = $('home-matches-list') || document.querySelector('[data-home-matches]');
    if (m) m.innerHTML = cta('Zevk eşleşmelerini görmek için hesap oluştur ya da giriş yap.');
    document.querySelectorAll('[data-g-cta]').forEach((b) => { if (!b._b) { b._b = 1; b.addEventListener('click', () => show('signup')); } });
  }
  const origHome = window.renderHomeView;
  if (typeof origHome === 'function') window.renderHomeView = function () { const r = origHome.apply(this, arguments); paintCta(); return r; };
  window.renderHomeMatches = function () { paintCta(); };   // eşleşmeler hesaba bağlıdır: yalnızca bilgilendirme kartı

  document.addEventListener('DOMContentLoaded', () => { headerBtn(); });

})();
