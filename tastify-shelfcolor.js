/* Tastify — raf renkleri: (1) tema düzeyinde “Raf rengi” (profil ya da koleksiyon teması), (2) rafa özel renk (raf düzenle penceresi).
   Rafa özel renk her zaman temadakinin önüne geçer; renk açıksa yazılar otomatik koyulaşır (okunurluk). */
(function () {
  'use strict';
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const css = document.createElement('style');
  css.textContent = `
  .shelf-unit.tf-shelfc{background:var(--tf-shelf)!important;border-color:color-mix(in srgb,var(--tf-shelf) 45%,#fff)!important}
  .shelf-unit.tf-shelfc .shelf-plank{background:linear-gradient(180deg,color-mix(in srgb,var(--tf-shelf) 65%,#fff),var(--tf-shelf) 50%,color-mix(in srgb,var(--tf-shelf) 55%,#000))!important;border-top-color:color-mix(in srgb,var(--tf-shelf) 40%,#fff)!important}
  .shelf-unit.tf-shelfc.tf-shelf-light h3,.shelf-unit.tf-shelfc.tf-shelf-light p,.shelf-unit.tf-shelfc.tf-shelf-light .text-lime-300{color:#120d1d!important}
  .shelf-unit.tf-shelfc.tf-shelf-light [data-edit-shelf],.shelf-unit.tf-shelfc.tf-shelf-light [data-delete-shelf]{background:rgba(0,0,0,.15)!important;color:#120d1d!important}`;
  document.head.appendChild(css);
  const lum = (h) => { const n = parseInt(h.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  function themeShelf() { try { const col = getActiveCollection(); const t = (col && col.theme) || appState.profile.theme; return t && HEX.test(t.shelf || '') ? t.shelf : ''; } catch (e) { return ''; } }
  // preview: tema penceresinde canlı önizleme için (undefined = kayıtlı tema)
  let pv;   // önizleme değeri (tema penceresi açıkken); null ile temizlenir
  function apply(preview) {
    if (preview === null) pv = undefined; else if (preview !== undefined) pv = preview;
    preview = pv;
    let col; try { col = getActiveCollection(); } catch (e) { return; } if (!col) return;
    const base = preview !== undefined ? preview : themeShelf();
    document.querySelectorAll('#shelves-container > section.shelf-unit').forEach((sec) => {
      const id = sec.dataset.shelfId; const own = ((col.shelfMeta || {})[id] || {}).color;
      const c = HEX.test(own || '') ? own : (HEX.test(base || '') ? base : '');
      if (c) { sec.style.setProperty('--tf-shelf', c); sec.classList.add('tf-shelfc'); sec.classList.toggle('tf-shelf-light', lum(c) > 0.45); }
      else { sec.style.removeProperty('--tf-shelf'); sec.classList.remove('tf-shelfc', 'tf-shelf-light'); }
    });
  }
  let t = null; const sched = () => { clearTimeout(t); t = setTimeout(() => apply(), 40); };
  new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true });
  window.TastifyShelfColor = { apply };
})();
