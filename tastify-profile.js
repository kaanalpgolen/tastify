/* SURUM-GIF-3: GIF banner sığdırma düzeltildi */
/* Tastify profil özelleştirme: renk paleti, arka plan fotoğrafı, banner, sosyal medya bağlantıları.
   Ayarlar appState.profile.theme / appState.profile.social içinde saklanır, herkese açık kütüphane özetiyle yayınlanır;
   başkaları profilini açtığında aynı görünümü görür. Ayrıca sağ üstteki hesap düğmesinde profil fotoğrafını gösterir. */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const toast = (m) => (typeof showToast === 'function' ? showToast(m) : null);
  const HEX = /^#[0-9a-fA-F]{6}$/;

  const PRESETS = [
    { id: 'tastify', name: 'Tastify', a: '#a3e635', b: '#7c3aed', card: '#161122' },
    { id: 'sunset', name: 'Gün Batımı', a: '#fb923c', b: '#e11d48', card: '#1f1217' },
    { id: 'ocean', name: 'Okyanus', a: '#22d3ee', b: '#2563eb', card: '#0f1a2b' },
    { id: 'forest', name: 'Orman', a: '#34d399', b: '#0f766e', card: '#0e1c19' },
    { id: 'rose', name: 'Gül', a: '#f472b6', b: '#a21caf', card: '#1d1022' },
    { id: 'gold', name: 'Altın', a: '#facc15', b: '#b45309', card: '#1c1710' },
    { id: 'mono', name: 'Gümüş', a: '#e5e7eb', b: '#64748b', card: '#15171c' }
  ];
  const NETS = [
    ['instagram', 'Instagram', 'kullanıcıadı', 'instagram.com', (h) => 'https://instagram.com/' + h, '📷'],
    ['x', 'X (Twitter)', 'kullanıcıadı', 'x.com|twitter.com', (h) => 'https://x.com/' + h, '𝕏'],
    ['youtube', 'YouTube', '@kanal', 'youtube.com|youtu.be', (h) => 'https://youtube.com/@' + h, '▶'],
    ['tiktok', 'TikTok', '@kullanıcıadı', 'tiktok.com', (h) => 'https://tiktok.com/@' + h, '♪'],
    ['spotify', 'Spotify', 'kullanıcı kimliği', 'spotify.com', (h) => 'https://open.spotify.com/user/' + h, '🎧'],
    ['letterboxd', 'Letterboxd', 'kullanıcıadı', 'letterboxd.com', (h) => 'https://letterboxd.com/' + h, '🎞'],
    ['github', 'GitHub', 'kullanıcıadı', 'github.com', (h) => 'https://github.com/' + h, '💻'],
    ['steam', 'Steam', 'profil adı', 'steamcommunity.com', (h) => 'https://steamcommunity.com/id/' + h, '🎮'],
    ['web', 'Web sitesi', 'https://…', '*', null, '🔗']
  ];

  /* ---- sosyal bağlantı güvenliği: yalnızca http(s) + beklenen alan adı ---- */
  function socialUrl(key, raw) {
    const net = NETS.find((n) => n[0] === key); if (!net) return '';
    let v = String(raw || '').trim(); if (!v || v.length > 200) return '';
    if (/^https?:\/\//i.test(v) || (net[0] === 'web' && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v))) {
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      let u; try { u = new URL(v); } catch (e) { return ''; }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      if (net[3] !== '*' && !net[3].split('|').some((d) => u.hostname === d || u.hostname.endsWith('.' + d))) return '';
      return u.href;
    }
    const h = v.replace(/^@/, '');
    if (net[0] === 'web' || !/^[A-Za-z0-9._-]{1,50}$/.test(h)) return '';
    return net[4](h);
  }
  const cleanSocial = (obj) => { const out = {}; NETS.forEach(([k]) => { const raw = obj && obj[k]; if (raw && socialUrl(k, raw)) out[k] = String(raw).trim().slice(0, 200); }); return out; };
  function socialHtml(obj) {
    const items = NETS.map(([k, label, , , , icon]) => ({ k, label, icon, url: socialUrl(k, obj && obj[k]) })).filter((x) => x.url);
    if (!items.length) return '';
    return items.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow" data-social="${x.k}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-600/25 text-purple-100 border border-purple-400/30 hover:border-lime-400/70 transition"><span aria-hidden="true">${x.icon}</span>${esc(x.label)}</a>`).join('');
  }

  /* ---- tema uygulama ---- */
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  /* düz renk / gradyan (görsel yerine): yalnızca doğrulanmış HEX + sayı kabul edilir; başkasından gelen veri CSS'e ham girmez */
  const fxCss = (fx) => {
    if (!fx || typeof fx !== 'object' || !HEX.test(fx.c1 || '')) return '';
    if (fx.m === 'color') return `linear-gradient(${fx.c1},${fx.c1})`;
    if (fx.m === 'gradient' && HEX.test(fx.c2 || '')) { const a = Math.max(0, Math.min(360, Math.round(Number(fx.ang) || 0))); return `linear-gradient(${a}deg,${fx.c1},${fx.c2})`; }
    return '';
  };
  const cleanFx = (fx) => { const css = fxCss(fx); return css ? { m: fx.m, c1: fx.c1, c2: fx.m === 'gradient' ? fx.c2 : '', ang: fx.m === 'gradient' ? Math.max(0, Math.min(360, Math.round(Number(fx.ang) || 0))) : 0 } : null; };
  const valid = (t) => !!(t && typeof t === 'object' && (HEX.test(t.a || '') || HEX.test(t.b || '') || HEX.test(t.card || '') || t.banner || t.bg || fxCss(t.bannerFx) || fxCss(t.bgFx)));
  function applyTheme(el, t, opts) {
    if (!el) return;
    opts = opts || {};
    const old = el.querySelector(':scope > .tf-bgl'); if (old) old.remove();
    if (!valid(t)) { el.classList.remove('tf-themed'); ['--tf-a', '--tf-b', '--tf-card', '--tf-on-a'].forEach((p) => el.style.removeProperty(p)); el.style.removeProperty('isolation'); return; }
    const a = HEX.test(t.a || '') ? t.a : '#a3e635', b = HEX.test(t.b || '') ? t.b : '#7c3aed', card = HEX.test(t.card || '') ? t.card : '#161122';
    el.classList.add('tf-themed');
    el.style.setProperty('--tf-a', a); el.style.setProperty('--tf-b', b); el.style.setProperty('--tf-card', card);
    el.style.setProperty('--tf-on-a', lum(a) > 0.45 ? '#0d0a14' : '#ffffff');
    if (opts.isolate) { el.style.isolation = 'isolate'; }
    const bgImg = t.bg && /^(data:image\/|https:\/\/)/.test(t.bg), bgFx = !bgImg && fxCss(t.bgFx);
    if (bgImg || bgFx) {
      const l = document.createElement('div'); l.className = 'tf-bgl';
      l.style.backgroundImage = bgImg ? `url("${String(t.bg).replace(/"/g, '%22')}")` : bgFx;
      l.style.setProperty('--tf-dim', bgImg ? String(Math.max(0, Math.min(0.92, (Number(t.dim) || 0) / 100))) : '0');
      el.insertBefore(l, el.firstChild);
    }
  }
  function bannerEl(t, pad) {
    if (!t) return null;
    const img = t.banner && /^(data:image\/|https:\/\/)/.test(t.banner), fx = !img && fxCss(t.bannerFx);
    if (!img && !fx) return null;
    const d = document.createElement('div'); d.className = 'tf-banner'; d.dataset.banner = '1';
    const u = img ? `url("${String(t.banner).replace(/"/g, '%22')}")` : '';
    if (img && /^data:image\/gif/.test(t.banner)) {
      // GIF kırpılmasın: tamamı görünür (kenarlarda bulanık dolgu), yükseklik GIF oranına göre, en çok 20rem
      d.classList.add('tf-banner-gif'); d.style.cssText = `margin:-${pad}rem -${pad}rem 1.25rem;width:calc(100% + ${pad * 2}rem);aspect-ratio:3 / 1`;
      ['tf-bfill', 'tf-bimg'].forEach((c) => { const e = document.createElement('div'); e.className = c; e.style.backgroundImage = u; d.appendChild(e); });   // DOM ile kur (veri adresindeki tırnaklar HTML'i bozmasın)
      const pr = new Image(); pr.onload = () => { if (pr.naturalWidth && pr.naturalHeight) d.style.aspectRatio = pr.naturalWidth + ' / ' + pr.naturalHeight; }; pr.src = t.banner;
      return d;
    }
    d.style.cssText = `background-image:${img ? u : fx};margin:-${pad}rem -${pad}rem 1.25rem`;
    return d;
  }

  const STYLE = `
  .tf-themed [class*="text-lime-"]{color:var(--tf-a)!important}
  .tf-themed .bg-lime-400,.tf-themed [class*="from-[#84CC16]"]{background-color:var(--tf-a)!important;background-image:none!important;color:var(--tf-on-a)!important}
  .tf-themed [class*="bg-lime-400/"]{background-color:color-mix(in srgb,var(--tf-a) 16%,transparent)!important}
  .tf-themed [class*="border-lime-"]{border-color:color-mix(in srgb,var(--tf-a) 55%,transparent)!important}
  .tf-themed [class*="text-purple-"]{color:color-mix(in srgb,var(--tf-b) 35%,#fff)!important}
  .tf-themed [class*="border-purple-"]{border-color:color-mix(in srgb,var(--tf-b) 45%,transparent)!important}
  .tf-themed [class*="bg-purple-"]{background-color:color-mix(in srgb,var(--tf-b) 28%,transparent)!important}
  .tf-themed [class*="bg-[#161122]"],.tf-themed [class*="from-[#161122]"]{background-color:var(--tf-card)!important;background-image:none!important}
  .tf-themed [class*="bg-[#0D0A14]"]{background-color:color-mix(in srgb,var(--tf-card) 55%,#000)!important}
  .tf-themed [class*="from-[#7C3AED]"]{--tw-gradient-from:var(--tf-b)!important;--tw-gradient-to:var(--tf-a)!important;--tw-gradient-stops:var(--tf-b),var(--tf-a)!important}
  .tf-themed .tf-social a{color:var(--tf-a)!important}
  .tf-bgl{position:fixed;inset:0;z-index:-1;background-size:cover;background-position:center;pointer-events:none}
  .tf-bgl::after{content:'';position:absolute;inset:0;background:rgba(11,7,22,var(--tf-dim,.6))}
  .tt-mode{padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;background:rgba(255,255,255,.05);color:#e9d5ff;border:1px solid rgba(167,139,250,.3)}
  .tt-mode.on{background:#a3e635;color:#0d0a14;border-color:#a3e635}
  :has(> .tf-banner){overflow:hidden;isolation:isolate}
  .tf-banner{border-radius:inherit;border-bottom-left-radius:0;border-bottom-right-radius:0;position:relative;z-index:0;max-width:none;height:9rem;background-size:cover;background-position:center;border-bottom:1px solid color-mix(in srgb,var(--tf-b,#7c3aed) 40%,transparent)}
  @media(min-width:640px){.tf-banner{height:11rem}}
  .tf-banner.tf-banner-gif{height:auto;max-height:20rem;position:relative;overflow:hidden;background:none}
  .tf-banner-gif .tf-bfill,.tf-banner-gif .tf-bimg{position:absolute;inset:0;background-position:center;background-repeat:no-repeat}
  .tf-banner-gif .tf-bfill{background-size:cover;filter:blur(22px) brightness(.65);transform:scale(1.15)}
  .tf-banner-gif .tf-bimg{background-size:contain}
  #tf-theme-modal input[type=color]{width:44px;height:36px;padding:0;border:1px solid #7c3aed66;border-radius:10px;background:none;cursor:pointer}
  `;
  const style = document.createElement('style'); style.textContent = STYLE; document.head.appendChild(style);

  const GIF_MAX = 6 * 1024 * 1024, GIF_PUBLIC_MAX = Infinity;   // GIF üst sınırı / başkalarına gösterilen profilde yer alabilecek en büyük GIF
  /* ---- görsel sıkıştırma (veri küçük kalsın: banner ~1200x400, arka plan ~1280 genişlik) ---- */
  function compress(file, maxW, maxH, quality, cover) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Lütfen bir görsel dosyası seç.'));
      if (file.size > 12 * 1024 * 1024) return rej(new Error('Görsel çok büyük (en fazla 12 MB).'));
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0, dw, dh;
        if (cover) { const r = maxW / maxH; if (sw / sh > r) { const nw = sh * r; sx = (sw - nw) / 2; sw = nw; } else { const nh = sw / r; sy = (sh - nh) / 2; sh = nh; } dw = maxW; dh = maxH; if (sw < dw) { dw = Math.round(sw); dh = Math.round(sh); } }
        else { const k = Math.min(1, maxW / sw, maxH / sh); dw = Math.round(sw * k); dh = Math.round(sh * k); }
        const c = document.createElement('canvas'); c.width = dw; c.height = dh;
        c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, dw, dh); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', quality));
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Görsel okunamadı.')); };
      im.src = url;
    });
  }

  /* ---- kendi profil görünümü ---- */
  // aktif koleksiyonun kendi teması varsa o, yoksa profil teması (varsayılan) geçerli
  function colOf() { try { return getActiveCollection(); } catch (e) { return null; } }
  function activeTheme() { const c = colOf(); return (c && c.theme) || appState.profile.theme || null; }
  function renderOwn() {
    const view = $('view-profile'); if (!view || typeof appState === 'undefined' || !appState.profile) return;
    const t = activeTheme();
    const card = view.querySelector('section > div'); if (!card) return;
    // Her 1,2 sn'de GIF/arka planı baştan kurmak siteyi kasıyordu: tasarım değişmediyse yeniden kurma
    const sg = (v) => (typeof v === 'string' ? v.length + ':' + v.slice(-24) : '');
    const key = t ? [t.a, t.b, t.card, t.shelf, t.dim, sg(t.banner), sg(t.bg), JSON.stringify(t.bannerFx || ''), JSON.stringify(t.bgFx || '')].join('|') : '-';
    const intact = view.dataset.tfKey === key && (!(t && (t.bg || t.bgFx)) || view.querySelector(':scope > .tf-bgl')) && (!(t && (t.banner || t.bannerFx)) || card.querySelector(':scope > .tf-banner'));
    if (!intact) {
      applyTheme(view, t, { isolate: true });
      if (window.TastifyShelfColor) TastifyShelfColor.apply();
      const oldB = card.querySelector(':scope > .tf-banner'); if (oldB) oldB.remove();
      const b = valid(t) ? bannerEl(t, 1.5) : null; if (b) { b.style.margin = '-1.5rem -1.5rem 1.25rem'; card.insertBefore(b, card.firstChild); }
      view.dataset.tfKey = key;
    }
    { const c = colOf(), im = $('profile-avatar-img'), ini = $('profile-avatar-initials');
      if (c && c.avatar && im) { if (im.getAttribute('src') !== c.avatar) im.src = c.avatar; im.classList.remove('hidden'); if (ini) ini.classList.add('hidden'); } }
    let soc = $('tf-social'); const bio = $('profile-bio');
    if (bio && !soc) { soc = document.createElement('div'); soc.id = 'tf-social'; soc.className = 'tf-social flex flex-wrap gap-1.5 pt-1 justify-center sm:justify-start'; bio.after(soc); }
    if (soc) soc.innerHTML = socialHtml(appState.profile.social);
    { const old = $('btn-customize-profile'); if (old) old.remove(); }   // Özelleştir artık Profili Düzenle içinde (Tasarım sekmesi)
  }

  /* ---- başkasının profili (tastify-people.js çağırır) ---- */
  function decorate(head, p) {
    const ov = $('overlay-view');
    applyTheme(ov, p && p.theme, { isolate: true });
    if (!head) return;
    const old = head.querySelector(':scope > .tf-banner'); if (old) old.remove();
    const b = p && valid(p.theme) ? bannerEl(p.theme, 1.25) : null; if (b) { b.style.margin = '-1.25rem -1.25rem 1rem'; head.insertBefore(b, head.firstChild); }
    const soc = socialHtml(p && p.social);
    const sh = head.querySelector('.tf-social'); if (sh) sh.remove();
    if (soc) { const d = document.createElement('div'); d.className = 'tf-social flex flex-wrap gap-1.5'; d.innerHTML = soc; head.appendChild(d); }
  }
  const origOpen = window.openOverlay;
  window.openOverlay = function () { const ov = $('overlay-view'); if (ov) applyTheme(ov, null); return origOpen.apply(this, arguments); };
  const origClose = window.closeOverlay;
  window.closeOverlay = function () { const ov = $('overlay-view'); if (ov) applyTheme(ov, null); return origClose.apply(this, arguments); };

  /* ---- özelleştirme penceresi ---- */
  let draft = null, saved = null, draft_src = {};
  function buildModal() {
    if ($('tf-theme-modal')) return $('tf-theme-modal');
    const m = document.createElement('div'); m.id = 'tf-theme-modal';
    m.className = 'fixed inset-0 z-[65] hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md';
    m.innerHTML = `<div class="w-full max-w-xl rounded-3xl bg-[#161122] border border-purple-500/45 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
      <div class="px-6 py-4 border-b border-purple-500/25 flex items-center justify-between flex-shrink-0"><div><span class="text-[11px] font-bold uppercase tracking-wider text-lime-300">Profil</span><h3 class="text-lg font-bold text-white">Profili Düzenle</h3></div><button type="button" id="tt-x" class="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-purple-200 cursor-pointer">✕</button></div>
      <div class="p-6 space-y-6 overflow-y-auto">
        <section class="space-y-2"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Bu tasarım nereye uygulansın?</h4>
          <div class="flex flex-col sm:flex-row gap-2"><button type="button" id="tt-scope-col" class="tt-mode" style="text-align:left"></button><button type="button" id="tt-scope-all" class="tt-mode" style="text-align:left">Tüm profil (varsayılan tasarım)</button></div>
          <p id="tt-scope-note" class="text-[11px] text-purple-300/65"></p></section>
        <section id="tt-av-sec" class="space-y-2"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Bu koleksiyonun profil fotoğrafı</h4>
          <div class="flex items-center gap-3"><div id="tt-av-prev" class="w-14 h-14 rounded-2xl border border-purple-500/40 bg-[#0D0A14] bg-cover bg-center flex items-center justify-center text-[10px] text-purple-300/70"></div>
          <button type="button" id="tt-av-btn" class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-purple-600/30 border border-purple-400/40 text-white">Fotoğraf seç</button>
          <button type="button" id="tt-av-rm" class="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 text-purple-200">Genel fotoğrafa dön</button>
          <input type="file" id="tt-av-file" accept="image/*" class="hidden"></div>
          <p class="text-[11px] text-purple-300/65">Yalnızca “bu koleksiyon” seçiliyken geçerli. Koleksiyonu açınca ve arkadaşların o koleksiyona bakınca bu fotoğraf görünür.</p></section>
        <section class="space-y-2.5"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Renk paleti</h4><div id="tt-presets" class="flex flex-wrap gap-2"></div>
          <div class="flex flex-wrap items-end gap-4 pt-1">
            <label class="text-[11px] font-bold text-purple-200 space-y-1 block">Vurgu<br/><input type="color" id="tt-a"/></label>
            <label class="text-[11px] font-bold text-purple-200 space-y-1 block">İkincil<br/><input type="color" id="tt-b"/></label>
            <label class="text-[11px] font-bold text-purple-200 space-y-1 block">Kart<br/><input type="color" id="tt-card"/></label>
            <span class="text-[11px] text-purple-300/60 pb-2">Kendi renklerini seçerek özgün bir palet oluşturabilirsin.</span></div></section>
        <section class="space-y-2.5"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Raf rengi</h4>
          <div class="flex flex-wrap items-center gap-3"><input type="color" id="tt-shelf" value="#161122"/><button type="button" id="tt-shelf-rm" class="tt-mode">Varsayılan raf rengi</button><span id="tt-shelf-note" class="text-[11px] text-purple-300/60">Tüm raflara uygulanır; tek tek rafı düzenleyerek rafa özel renk de seçebilirsin.</span></div></section>
        <section class="space-y-2.5"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Banner</h4>
          <div class="flex flex-wrap gap-1.5" data-modes="banner"><button type="button" data-mode="image" class="tt-mode">Fotoğraf</button><button type="button" data-mode="color" class="tt-mode">Düz renk</button><button type="button" data-mode="gradient" class="tt-mode">Gradyan</button></div>
          <div data-fxbox="banner" class="flex flex-wrap items-end gap-4"><label class="text-[11px] font-bold text-purple-200 block">Renk 1<br/><input type="color" id="tt-banner-c1"/></label><label class="text-[11px] font-bold text-purple-200 block" data-c2="banner">Renk 2<br/><input type="color" id="tt-banner-c2"/></label><label class="text-[11px] font-bold text-purple-200 flex items-center gap-2 pb-2" data-ang="banner">Yön <input type="range" id="tt-banner-ang" min="0" max="360" step="5" class="tastify-slider w-32"/><span id="tt-banner-angv" class="w-10 text-right text-lime-300">135</span>°</label></div>
          <div id="tt-banner-prev" class="h-24 rounded-2xl border border-purple-500/30 bg-[#0D0A14] bg-cover bg-center flex items-center justify-center text-[11px] text-purple-300/60">Banner seçilmedi</div>
          <div class="flex gap-2" data-imgbox="banner"><button type="button" id="tt-banner-btn" class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">Banner yükle</button><button type="button" id="tt-banner-adj" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 text-purple-200 border border-purple-400/30 cursor-pointer">Boyut / yön ayarla</button><button type="button" id="tt-banner-rm" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 text-purple-200 border border-purple-400/30 cursor-pointer">Kaldır</button></div><input type="file" accept="image/*" id="tt-banner-file" class="hidden"/></section>
        <section class="space-y-2.5"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Arka plan</h4>
          <div class="flex flex-wrap gap-1.5" data-modes="bg"><button type="button" data-mode="image" class="tt-mode">Fotoğraf</button><button type="button" data-mode="color" class="tt-mode">Düz renk</button><button type="button" data-mode="gradient" class="tt-mode">Gradyan</button></div>
          <div data-fxbox="bg" class="flex flex-wrap items-end gap-4"><label class="text-[11px] font-bold text-purple-200 block">Renk 1<br/><input type="color" id="tt-bg-c1"/></label><label class="text-[11px] font-bold text-purple-200 block" data-c2="bg">Renk 2<br/><input type="color" id="tt-bg-c2"/></label><label class="text-[11px] font-bold text-purple-200 flex items-center gap-2 pb-2" data-ang="bg">Yön <input type="range" id="tt-bg-ang" min="0" max="360" step="5" class="tastify-slider w-32"/><span id="tt-bg-angv" class="w-10 text-right text-lime-300">135</span>°</label></div>
          <div id="tt-bg-prev" class="h-24 rounded-2xl border border-purple-500/30 bg-[#0D0A14] bg-cover bg-center flex items-center justify-center text-[11px] text-purple-300/60">Arka plan seçilmedi</div>
          <div class="flex flex-wrap items-center gap-2" data-imgbox="bg"><button type="button" id="tt-bg-btn" class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-lime-400 text-slate-950 cursor-pointer">Fotoğraf yükle</button><button type="button" id="tt-bg-adj" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 text-purple-200 border border-purple-400/30 cursor-pointer">Boyut / yön ayarla</button><button type="button" id="tt-bg-rm" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 text-purple-200 border border-purple-400/30 cursor-pointer">Kaldır</button>
            <label class="flex items-center gap-2 text-[11px] font-bold text-purple-200 ml-auto">Karartma <input type="range" id="tt-dim" min="0" max="90" step="5" class="tastify-slider w-32"/><span id="tt-dim-v" class="w-8 text-right text-lime-300">60</span>%</label></div><input type="file" accept="image/*" id="tt-bg-file" class="hidden"/></section>
        <section class="space-y-2.5"><h4 class="text-xs font-extrabold uppercase tracking-wider text-purple-200">Sosyal medya hesapları</h4><p class="text-[11px] text-purple-300/60">Kullanıcı adını ya da profil bağlantını yaz. Yalnızca ilgili sitenin adresleri kabul edilir.</p>
          <div id="tt-social" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"></div></section>
        <p id="tt-err" class="hidden text-xs text-rose-300"></p>
      </div>
      <div class="px-6 py-4 border-t border-purple-500/25 flex items-center justify-between gap-3 flex-shrink-0"><button type="button" id="tt-reset" class="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/30 cursor-pointer">Varsayılana dön</button>
        <div class="flex gap-2"><button type="button" id="tt-cancel" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-purple-200 hover:bg-white/10 cursor-pointer">Vazgeç</button><button type="button" id="tt-save" class="px-6 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-gradient-to-r from-[#84CC16] to-[#a3e635] text-slate-950 cursor-pointer">Kaydet</button></div></div></div>`;
    document.body.appendChild(m);
    const pr = m.querySelector('#tt-presets');
    PRESETS.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.preset = p.id; b.title = p.name; b.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-400/30 bg-white/5 text-[11px] font-bold text-purple-100 cursor-pointer hover:border-lime-400/70'; b.innerHTML = `<span style="display:inline-flex"><i style="width:12px;height:12px;border-radius:50%;background:${p.a};display:block"></i><i style="width:12px;height:12px;border-radius:50%;background:${p.b};display:block;margin-left:-4px"></i><i style="width:12px;height:12px;border-radius:50%;background:${p.card};display:block;margin-left:-4px;border:1px solid #fff3"></i></span>${p.name}`; b.addEventListener('click', () => { Object.assign(draft, { a: p.a, b: p.b, card: p.card }); sync(); }); pr.appendChild(b); });
    const so = m.querySelector('#tt-social');
    NETS.forEach(([k, label, ph]) => { const l = document.createElement('label'); l.className = 'block text-[11px] font-bold text-purple-200 space-y-1'; l.innerHTML = `${label}<input type="text" data-net="${k}" maxlength="200" placeholder="${esc(ph)}" class="w-full px-3 py-2 rounded-xl bg-[#0D0A14] border border-purple-500/35 text-white text-sm font-normal focus:outline-none focus:border-lime-400"/>`; so.appendChild(l); });
    const err = (t) => { const e = $('tt-err'); e.textContent = t || ''; e.classList.toggle('hidden', !t); };
    ['a', 'b', 'card'].forEach((k) => $('tt-' + k).addEventListener('input', (e) => { draft[k] = e.target.value; sync(true); }));
    $('tt-dim').addEventListener('input', (e) => { draft.dim = Number(e.target.value); sync(true); });
    const CROP = { banner: { aw: 3, ah: 1, outW: 1200, outH: 400, q: 0.78, title: 'Banner’ı konumlandır' }, bg: { aw: 16, ah: 9, outW: 1280, outH: 720, q: 0.62, title: 'Arka planı konumlandır' } };
    draft_src = {};
    const adjust = async (key, src) => { const r = await openCropper(Object.assign({ src }, CROP[key])); if (r) { draft[key] = r; draft[key + 'Mode'] = 'image'; sync(); } };
    const pick = (btn, file, key) => { $(btn).addEventListener('click', () => $(file).click()); $(file).addEventListener('change', async () => { const f = $(file).files[0]; $(file).value = ''; if (!f) return; err(''); try {
        if (f.type === 'image/gif') {   // GIF: JPEG'e çevirmeden, hareketi koruyarak olduğu gibi kaydedilir (kırpma/konumlama yok)
          if (f.size > GIF_MAX) { err(`GIF çok büyük (${(f.size / 1048576).toFixed(1)} MB). En fazla ${GIF_MAX / 1048576} MB; ezgif.com gibi bir araçla küçültebilirsin.`); return; }
          const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(new Error('GIF okunamadı.')); fr.readAsDataURL(f); });
          draft_src[key] = ''; draft[key] = url; draft[key + 'Mode'] = 'image'; sync();
          if (false) err(`Bu GIF kendi ekranında hareketli görünür. ${Math.round(GIF_PUBLIC_MAX / 1024)} KB üstü olduğu için başkalarının gördüğü profilinde yer almaz (yavaşlatmasın diye). Başkalarında da görünsün istersen daha küçük bir GIF seç.`);
          return;
        }
        const src = await compress(f, 1800, 1800, 0.88, false); draft_src[key] = src; await adjust(key, src); } catch (e) { err(e.message); } }); $(btn.replace('-btn', '-adj')).addEventListener('click', () => { const src = draft_src[key] || draft[key]; if (!src) return; if (/^data:image\/gif/.test(src)) { err('GIF olduğu için konumlandırılamaz (hareketi korumak için olduğu gibi kullanılır).'); return; } adjust(key, src); }); };
    $('tt-av-btn').addEventListener('click', () => $('tt-av-file').click());
    $('tt-av-file').addEventListener('change', () => { const f = $('tt-av-file').files[0]; $('tt-av-file').value = ''; if (!f) return; readImageFileAsDataUrl(f, (u) => { draftAv = u; paintAv(); }); });
    $('tt-av-rm').addEventListener('click', () => { draftAv = ''; paintAv(); });
    pick('tt-banner-btn', 'tt-banner-file', 'banner');
    pick('tt-bg-btn', 'tt-bg-file', 'bg');
    ['banner', 'bg'].forEach((k) => {
      m.querySelectorAll(`[data-modes="${k}"] .tt-mode`).forEach((b) => b.addEventListener('click', () => { draft[k + 'Mode'] = b.dataset.mode; sync(); }));
      $(`tt-${k}-c1`).addEventListener('input', (e) => { draft[k + 'C1'] = e.target.value; sync(true); });
      $(`tt-${k}-c2`).addEventListener('input', (e) => { draft[k + 'C2'] = e.target.value; sync(true); });
      $(`tt-${k}-ang`).addEventListener('input', (e) => { draft[k + 'Ang'] = Number(e.target.value); sync(true); });
    });
    $('tt-shelf').addEventListener('input', (e) => { draft.shelf = e.target.value; sync(true); }); $('tt-shelf-rm').addEventListener('click', () => { draft.shelf = ''; sync(true); });
    $('tt-banner-rm').addEventListener('click', () => { draft.banner = ''; sync(); });
    $('tt-bg-rm').addEventListener('click', () => { draft.bg = ''; sync(); });
    m.querySelectorAll('[data-net]').forEach((i) => i.addEventListener('input', () => { draft.social[i.dataset.net] = i.value; i.style.borderColor = i.value && !socialUrl(i.dataset.net, i.value) ? '#fb7185' : ''; }));
    $('tt-reset').addEventListener('click', () => { draft = { a: '', b: '', card: '', shelf: '', banner: '', bg: '', dim: 60, bannerMode: 'image', bannerC1: DEF_FX.c1, bannerC2: DEF_FX.c2, bannerAng: DEF_FX.ang, bgMode: 'image', bgC1: DEF_FX.c1, bgC2: DEF_FX.c2, bgAng: DEF_FX.ang, social: draft.social }; draft.a = PRESETS[0].a; draft.b = PRESETS[0].b; draft.card = PRESETS[0].card; sync(); });
    const closeM = (revert) => { if (revert) { applyOwnTheme(saved); } if (window.TastifyShelfColor) TastifyShelfColor.apply(null); m.classList.add('hidden'); m.classList.remove('flex'); };
    $('tt-scope-col').addEventListener('click', () => setScope('col')); $('tt-scope-all').addEventListener('click', () => setScope('all'));
    $('tt-x').addEventListener('click', () => { closeM(true); try { closeProfileModal(); } catch (e) {} }); $('tt-cancel').addEventListener('click', () => { closeM(true); try { closeProfileModal(); } catch (e) {} });
    m.addEventListener('click', (e) => { if (e.target === m) { closeM(true); try { closeProfileModal(); } catch (e2) {} } });
    $('tt-save').addEventListener('click', async () => {
      if (!applyInfo()) return;
      const bad = NETS.filter(([k]) => draft.social[k] && !socialUrl(k, draft.social[k])).map((n) => n[1]);
      if (bad.length) { err('Geçersiz bağlantı: ' + bad.join(', ') + '. Kullanıcı adı ya da o sitenin adresini yaz.'); return; }
      const ct = curTheme(draft);
      const isDefault = draft.a === PRESETS[0].a && draft.b === PRESETS[0].b && draft.card === PRESETS[0].card && !ct.shelf && !ct.banner && !ct.bg && !ct.bannerFx && !ct.bgFx;
      const built = { a: draft.a, b: draft.b, card: draft.card, shelf: ct.shelf || '', banner: ct.banner || '', bannerFx: ct.bannerFx || null, bg: ct.bg || '', bgFx: ct.bgFx || null, dim: draft.dim };
      const col = colOf();
      if (scope === 'col' && col) { col.theme = built; col.avatar = draftAv || ''; }                       // yalnızca bu koleksiyon; diğerleri ve ana tasarım etkilenmez
      else appState.profile.theme = isDefault ? null : built;
      appState.profile.social = cleanSocial(draft.social);
      await savePersistentState(appState, true);
      closeM(false); renderOwn(); try { closeProfileModal(); renderProfileView(); } catch (e) {}
      if (window.TastifySocial) window.TastifySocial.publishLib();
      toast(scope === 'col' && colOf() ? `“${colOf().name}” koleksiyonunun tasarımı kaydedildi (diğerleri etkilenmedi).` : 'Profil görünümün kaydedildi.');
    });
    return m;
  }

  /* ---- görsel konumlandırma penceresi (banner / arka plan): sürükle = yön, kaydırıcı/tekerlek = boyut ---- */
  function openCropper(o) {
    return new Promise((resolve) => {
      let m = $('tf-crop-modal'); if (m) m.remove();
      m = document.createElement('div'); m.id = 'tf-crop-modal';
      m.className = 'fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md';
      m.innerHTML = `<div class="w-full max-w-xl rounded-3xl bg-[#161122] border border-purple-500/45 shadow-2xl p-5 space-y-4">
        <div><span class="text-[11px] font-bold uppercase tracking-wider text-lime-300">Konumlandır</span><h3 class="text-base font-bold text-white">${esc(o.title)}</h3></div>
        <div id="cr-frame" style="position:relative;width:100%;aspect-ratio:${o.aw}/${o.ah};overflow:hidden;border-radius:16px;background:#0d0a14;border:2px solid #a3e635;touch-action:none;cursor:grab;user-select:none"><img id="cr-img" alt="" draggable="false" style="position:absolute;max-width:none;pointer-events:none;user-select:none"/></div>
        <p class="text-[11px] text-purple-300/70">Görseli sürükleyerek yönünü, kaydırıcı ya da fare tekerleği ile boyutunu ayarla. Çerçevenin içi, profilde görünecek kısımdır.</p>
        <label class="flex items-center gap-3 text-[11px] font-bold text-purple-200">Boyut <input type="range" id="cr-zoom" min="100" max="400" step="1" value="100" class="tastify-slider flex-1"/><span id="cr-zoom-v" class="w-12 text-right text-lime-300">100%</span></label>
        <div class="flex items-center justify-between gap-2"><button type="button" id="cr-reset" class="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-purple-200 bg-white/5 border border-purple-400/30 cursor-pointer">Ortala / Sıfırla</button>
          <div class="flex gap-2"><button type="button" id="cr-cancel" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-purple-200 hover:bg-white/10 cursor-pointer">Vazgeç</button><button type="button" id="cr-ok" class="px-6 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-gradient-to-r from-[#84CC16] to-[#a3e635] text-slate-950 cursor-pointer">Uygula</button></div></div></div>`;
      document.body.appendChild(m);
      const fr = $('cr-frame'), im = $('cr-img'), zr = $('cr-zoom');
      let nw = 0, nh = 0, zoom = 1, ox = 0, oy = 0, W = 0, H = 0, drag = null;
      const geom = () => { W = fr.clientWidth; H = fr.clientHeight; const s0 = Math.max(W / nw, H / nh), sc = s0 * zoom; return { sc, w: nw * sc, h: nh * sc }; };
      const clamp = () => { const g = geom(); const mx = Math.max(0, (g.w - W) / 2), my = Math.max(0, (g.h - H) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); return g; };
      const paint = () => { if (!m.isConnected) return; const g = clamp(); im.style.width = g.w + 'px'; im.style.height = g.h + 'px'; im.style.left = (W / 2 + ox - g.w / 2) + 'px'; im.style.top = (H / 2 + oy - g.h / 2) + 'px'; zr.value = Math.round(zoom * 100); $('cr-zoom-v').textContent = Math.round(zoom * 100) + '%'; };
      const setZoom = (z) => { zoom = Math.max(1, Math.min(4, z)); paint(); };
      const done = (v) => { document.removeEventListener('keydown', onKey); m.remove(); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') done(null); };
      document.addEventListener('keydown', onKey);
      im.onload = () => { nw = im.naturalWidth; nh = im.naturalHeight; if (o.pos) { zoom = o.pos.zoom || 1; } paint(); };
      im.onerror = () => done(null);
      im.src = o.src;
      fr.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox, oy }; fr.setPointerCapture(e.pointerId); fr.style.cursor = 'grabbing'; });
      fr.addEventListener('pointermove', (e) => { if (!drag) return; ox = drag.ox + (e.clientX - drag.x); oy = drag.oy + (e.clientY - drag.y); paint(); });
      ['pointerup', 'pointercancel'].forEach((n) => fr.addEventListener(n, () => { drag = null; fr.style.cursor = 'grab'; }));
      fr.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 0.92)); }, { passive: false });
      zr.addEventListener('input', () => setZoom(Number(zr.value) / 100));
      $('cr-reset').addEventListener('click', () => { zoom = 1; ox = 0; oy = 0; paint(); });
      $('cr-cancel').addEventListener('click', () => done(null));
      m.addEventListener('click', (e) => { if (e.target === m) done(null); });
      $('cr-ok').addEventListener('click', () => {
        const g = clamp(), k = o.outW / W;
        const c = document.createElement('canvas'); c.width = o.outW; c.height = o.outH;
        const cx = c.getContext('2d'); cx.fillStyle = '#0d0a14'; cx.fillRect(0, 0, c.width, c.height);
        cx.drawImage(im, (W / 2 + ox - g.w / 2) * k, (H / 2 + oy - g.h / 2) * k, g.w * k, g.h * k);
        done(c.toDataURL('image/jpeg', o.q));
      });
    });
  }

  const DEF_FX = { c1: '#7c3aed', c2: '#a3e635', ang: 135 };
  function curTheme(d) {
    const fx = (k) => (d[k + 'Mode'] === 'image' ? null : cleanFx({ m: d[k + 'Mode'], c1: d[k + 'C1'], c2: d[k + 'C2'], ang: d[k + 'Ang'] }));
    return { a: d.a, b: d.b, card: d.card, shelf: HEX.test(d.shelf || '') ? d.shelf : '', banner: d.bannerMode === 'image' ? d.banner : '', bannerFx: fx('banner'), bg: d.bgMode === 'image' ? d.bg : '', bgFx: fx('bg'), dim: d.dim };
  }
  function applyOwnTheme(t) { const v = $('view-profile'); applyTheme(v, t, { isolate: true }); }
  let designDirty = false;
  function sync(light) {
    designDirty = true;
    const m = $('tf-theme-modal');
    ['a', 'b', 'card'].forEach((k) => { $('tt-' + k).value = HEX.test(draft[k]) ? draft[k] : '#000000'; });
    $('tt-dim').value = draft.dim; $('tt-dim-v').textContent = draft.dim;
    const pv = (id, url, empty) => { const e = $(id); e.style.backgroundImage = url ? `url("${url}")` : ''; e.textContent = url ? '' : empty; };
    const ct = curTheme(draft);
    pv('tt-banner-prev', draft.bannerMode === 'image' ? draft.banner : '', 'Banner seçilmedi'); pv('tt-bg-prev', draft.bgMode === 'image' ? draft.bg : '', 'Arka plan seçilmedi');
    ['banner', 'bg'].forEach((k) => {
      const mode = draft[k + 'Mode'], fx = ct[k + 'Fx'];
      m.querySelectorAll(`[data-modes="${k}"] .tt-mode`).forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
      m.querySelector(`[data-fxbox="${k}"]`).style.display = mode === 'image' ? 'none' : 'flex';
      m.querySelector(`[data-c2="${k}"]`).style.display = mode === 'gradient' ? '' : 'none';
      m.querySelector(`[data-ang="${k}"]`).style.display = mode === 'gradient' ? 'flex' : 'none';
      m.querySelector(`[data-imgbox="${k}"]`).style.display = mode === 'image' ? 'flex' : 'none';
      $(`tt-${k}-c1`).value = draft[k + 'C1']; $(`tt-${k}-c2`).value = draft[k + 'C2']; $(`tt-${k}-ang`).value = draft[k + 'Ang']; $(`tt-${k}-angv`).textContent = draft[k + 'Ang'];
      const pe = $(`tt-${k}-prev`); if (mode !== 'image') { pe.style.backgroundImage = (fx && fxCss(fx)) || ''; pe.textContent = ''; pe.dataset.fx = '1'; } else delete pe.dataset.fx;
    });
    $('tt-dim').disabled = draft.bgMode !== 'image';
    $('tt-banner-adj').disabled = !draft.banner; $('tt-bg-adj').disabled = !draft.bg;
    ['tt-banner-adj', 'tt-bg-adj'].forEach((i) => { $(i).style.opacity = $(i).disabled ? '.4' : ''; });
    m.querySelectorAll('[data-net]').forEach((i) => { if (document.activeElement !== i) i.value = draft.social[i.dataset.net] || ''; });
    m.querySelectorAll('[data-preset]').forEach((b) => { const p = PRESETS.find((x) => x.id === b.dataset.preset); const on = p.a === draft.a && p.b === draft.b && p.card === draft.card; b.style.borderColor = on ? '#a3e635' : ''; });
    // canlı önizleme: profil sayfası arkada anında değişir
    $('tt-shelf').value = HEX.test(draft.shelf || '') ? draft.shelf : '#161122'; $('tt-shelf-note').style.opacity = draft.shelf ? '.5' : '1';
    applyOwnTheme(ct); if (window.TastifyShelfColor) TastifyShelfColor.apply(ct.shelf || '');
    const card = $('view-profile') && $('view-profile').querySelector('section > div');
    if (card && !light) { const ob = card.querySelector(':scope > .tf-banner'); if (ob) ob.remove(); const nb = bannerEl(ct, 1.5); if (nb) card.insertBefore(nb, card.firstChild); }
  }
  let scope = 'all', draftAv = '';
  function paintAv() { const e = $('tt-av-prev'); if (!e) return; e.style.backgroundImage = draftAv ? `url("${draftAv.replace(/"/g, '%22')}")` : ''; e.textContent = draftAv ? '' : 'genel'; }
  function setScope(v) {
    scope = v; const col = colOf();
    const bc = $('tt-scope-col'), ba = $('tt-scope-all'); if (!bc) return;
    bc.textContent = col ? `Yalnızca bu koleksiyon: “${col.name}”` : 'Yalnızca bu koleksiyon';
    bc.classList.toggle('on', v === 'col'); ba.classList.toggle('on', v === 'all');
    { const as = $('tt-av-sec'); if (as) as.style.display = v === 'col' && col ? '' : 'none'; }
    $('tt-scope-note').textContent = v === 'col' ? 'Diğer koleksiyonların ve ana tasarımın görünümü değişmez.' + (col && col.theme ? ' Bu koleksiyonun özel tasarımı var.' : '') : 'Kendi tasarımı olmayan tüm koleksiyonlar bu tasarımı kullanır.';
  }
  function openCustomize() {
    const m = buildModal();
    const col = colOf(); const idx = col ? appState.collections.indexOf(col) : 0;
    scope = col && (col.theme || idx > 0) ? 'col' : 'all';     // ana koleksiyonda varsayılan: tüm profil; diğerlerinde: yalnız o koleksiyon
    const t = activeTheme() || {};
    saved = activeTheme() ? JSON.parse(JSON.stringify(activeTheme())) : null;
    setScope(scope);
    const fxd = (fx) => (fx && fxCss(fx) ? { c1: fx.c1, c2: HEX.test(fx.c2 || '') ? fx.c2 : DEF_FX.c2, ang: fx.m === 'gradient' ? fx.ang : DEF_FX.ang } : { c1: DEF_FX.c1, c2: DEF_FX.c2, ang: DEF_FX.ang });
    const bf = fxd(t.bannerFx), gf = fxd(t.bgFx);
    draft = { a: t.a || PRESETS[0].a, b: t.b || PRESETS[0].b, card: t.card || PRESETS[0].card, shelf: HEX.test(t.shelf || '') ? t.shelf : '', banner: t.banner || '', bg: t.bg || '', dim: t.dim != null ? t.dim : 60,
      bannerMode: !t.banner && fxCss(t.bannerFx) ? t.bannerFx.m : 'image', bannerC1: bf.c1, bannerC2: bf.c2, bannerAng: bf.ang,
      bgMode: !t.bg && fxCss(t.bgFx) ? t.bgFx.m : 'image', bgC1: gf.c1, bgC2: gf.c2, bgAng: gf.ang,
      social: Object.assign({}, appState.profile.social || {}) };
    draftAv = col ? (col.avatar || '') : ''; paintAv();
    draft_src = {}; m.classList.remove('hidden'); m.classList.add('flex'); $('tt-err').classList.add('hidden');
    sync(); designDirty = false;
  }

  /* ---- sağ üst hesap düğmesi: profil fotoğrafı (yuvarlak) ---- */
  let lastAv = null;
  function syncHeaderAvatar() {
    const el = $('tf-acc-av'); if (!el || typeof appState === 'undefined' || !appState.profile) return;
    const av = appState.profile.avatar || '';
    const key = av ? 'i:' + av.length + ':' + av.slice(-24) : 'n:' + appState.profile.name;
    if (key === lastAv && el.dataset.tfAv === key) return; lastAv = key; el.dataset.tfAv = key; el.style.borderRadius = '50%'; el.style.overflow = 'hidden';
    if (av) el.innerHTML = `<img src="${esc(av)}" alt="" class="w-full h-full object-cover rounded-full" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>`;
    else { const n = String(appState.profile.name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase(); el.textContent = n || '?'; }
  }
  const origSec = window.renderProfileSection;
  if (typeof origSec === 'function') window.renderProfileSection = function () { const r = origSec.apply(this, arguments); try { renderOwn(); syncHeaderAvatar(); } catch (e) {} return r; };
  const origNav = window.navigateTo;
  window.navigateTo = function (route) { const r = origNav.apply(this, arguments); try { renderOwn(); syncHeaderAvatar(); } catch (e) {} return r; };
  document.addEventListener('DOMContentLoaded', () => { const iv = setInterval(() => { if (typeof stateLoaded !== 'undefined' && stateLoaded) { try { renderOwn(); } catch (e) {} } syncHeaderAvatar(); }, 1200); setTimeout(() => clearInterval(iv), 600000); });

  /* ---- Profili Düzenle: tek pencere, iki sekme (Bilgiler / Tasarım) ---- */
  function applyInfo() {
    const nm = $('input-profile-name'), un = $('input-profile-username');
    const pmod = $('profile-modal'); if (!nm || !un || !pmod || !pmod.dataset.tfEditing) return true;   // yalnızca Profili Düzenle içinden açıldıysa
    const name = nm.value.trim(); let username = un.value.trim();
    if (!name || !username) { showTab('info'); (!name ? nm : un).focus(); try { showToast('Görünen ad ve kullanıcı adı boş olamaz.'); } catch (e) {} return false; }
    if (!username.startsWith('@')) username = '@' + username;
    appState.profile.name = name; appState.profile.username = username; appState.profile.bio = $('input-profile-bio').value.trim();
    if (typeof pendingAvatarDataUrl !== 'undefined' && pendingAvatarDataUrl !== null) appState.profile.avatar = pendingAvatarDataUrl;
    return true;
  }
  function tabBar(active) {
    const d = document.createElement('div'); d.className = 'tf-tabs flex gap-1 px-6 pt-3 border-b border-purple-500/20 flex-shrink-0';
    d.innerHTML = [['info', 'Bilgiler'], ['design', 'Tasarım']].map(([k, t]) => `<button type="button" data-tab="${k}" class="px-4 py-2 rounded-t-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer ${k === active ? 'bg-lime-400 text-slate-950' : 'text-purple-200 hover:bg-white/10'}">${t}</button>`).join('');
    d.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    return d;
  }
  function showTab(tab) {
    const pm = $('profile-modal'), tm = $('tf-theme-modal'); if (!pm || !tm) return;
    const on = tab === 'design' ? tm : pm, off = tab === 'design' ? pm : tm;
    off.classList.add('hidden'); off.classList.remove('flex'); on.classList.remove('hidden'); on.classList.add('flex');
  }
  function openEditor(tab) {
    openProfileModal(); openCustomize();             // ikisi de hazırlanır, sekmeyle değiştirilir
    const pm = $('profile-modal'), tm = $('tf-theme-modal'); pm.dataset.tfEditing = '1';
    [[pm, 'info', pm.querySelector(':scope > div > div')], [tm, 'design', tm.querySelector(':scope > div > div')]].forEach(([mod, k, head]) => {
      mod.querySelectorAll('.tf-tabs').forEach((x) => x.remove()); if (head) head.after(tabBar(k));
    });
    const hs = pm.querySelector('h3'); if (hs) hs.textContent = 'Profili Düzenle';
    showTab(tab === 'design' ? 'design' : 'info');
  }
  function saveDesignIfChanged() {
    if (designDirty) { $('tt-save').click(); return true; }
    $('tt-cancel').click(); return false;           // tasarım değişmediyse yalnızca kapat (önizlemeyi geri al)
  }
  window.TastifyProfile = { openEditor, saveDesignIfChanged, applyTheme, decorate, socialUrl, socialHtml, cleanSocial, renderOwn, openCustomize, syncHeaderAvatar, PRESETS, NETS };
})();
