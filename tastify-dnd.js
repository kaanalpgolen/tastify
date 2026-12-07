/* Tastify sürükle-bırak: Pointer Events tabanlı (fare + dokunmatik).
   - Raftaki içerikler, raflar (tutamaçtan) ve koleksiyonlar sıralanır; sıra hesaba özel kalıcıdır. */
(function () {
  'use strict';
  const LONG_PRESS = 260, MOVE_START = 6;
  let active = null;

  // dokunmatikte sürükleme başladıktan sonra sayfanın kaymasını engelle
  document.addEventListener('touchmove', (e) => { if (active && active.dragging) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (active) e.preventDefault(); });
  /* KÖK NEDEN DÜZELTMESİ: kapak <img> öğesi tarayıcının yerleşik HTML5 resim sürüklemesini başlatıyordu;
     bu da pointer akışını iptal edip (pointercancel) resmi ekranda kaydırıyor ama bırakmayı hiç tetiklemiyordu. */
  document.addEventListener('dragstart', (e) => { const t = e.target; if (t && t.closest && t.closest('[data-tf-sort]')) e.preventDefault(); }, true);
  const st0 = document.createElement('style');
  st0.textContent = '[data-tf-sort] img,[data-tf-sort] [data-item-id],[data-tf-sort] [data-col-id]{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}[data-tf-sort] [data-item-id]{cursor:grab}body.tf-is-dragging,body.tf-is-dragging *{cursor:grabbing!important}';
  document.head.appendChild(st0);

  let indicator = null;
  function getIndicator() {
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.className = 'tf-drop-indicator';
      indicator.style.cssText = 'position:fixed;z-index:9998;pointer-events:none;border-radius:4px;background:#A3E635;box-shadow:0 0 14px 2px rgba(163,230,53,.65);transition:left .08s,top .08s,width .08s,height .08s;display:none';
      document.body.appendChild(indicator);
    }
    return indicator;
  }

  /* container: sıralanacak çocukları tutan öğe
     opts.item: seçici (sıralanabilir çocuklar), opts.handle: tutamaç seçici (yoksa tüm öğe)
     opts.axis: 'x' | 'y' | 'grid', opts.id(el): kimlik, opts.onReorder(ids, movedId) */
  function makeSortable(container, opts) {
    if (!container || container.__tfSortable) return;
    container.__tfSortable = true;
    container.setAttribute('data-tf-sort', '1');
    const noDrag = () => container.querySelectorAll('img').forEach((im) => { im.draggable = false; });
    noDrag(); new MutationObserver(noDrag).observe(container, { childList: true, subtree: true });
    const itemSel = opts.item;
    container.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const plain = itemSel.replace(/^:scope\s*>\s*/, '');
      const el = e.target.closest ? e.target.closest(plain) : null;
      if (!el || !container.contains(el) || el === container) return;
      if (opts.handle && !e.target.closest(opts.handle)) return;
      if (!opts.allowButtons && e.target.closest('button:not(' + (opts.handle || '.__none') + '), a, input, textarea, select')) return;
      const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      const st = { el, container, opts, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dragging: false, touch, pid: e.pointerId, timer: null };
      active = st;
      if (touch && !opts.handle) {
        st.timer = setTimeout(() => { if (active === st && !st.dragging) begin(st); }, LONG_PRESS);
      }
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }

  function onMove(e) {
    const st = active; if (!st || e.pointerId !== st.pid) return;
    st.x = e.clientX; st.y = e.clientY;
    if (!st.dragging) {
      const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (st.touch && !st.opts.handle) { if (d > 10) cancelPending(st); return; } // uzun basma öncesi kaydırma serbest
      if (d > MOVE_START) begin(st);
      else return;
    }
    e.preventDefault();
    place(st);
    autoScroll(st);
  }

  function cancelPending(st) { clearTimeout(st.timer); cleanup(st, false); }

  function begin(st) {
    st.dragging = true;
    const r = st.el.getBoundingClientRect();
    st.offX = st.x0 - r.left; st.offY = st.y0 - r.top;
    const clone = st.el.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.cssText = `position:fixed;left:0;top:0;width:${r.width}px;height:${r.height}px;margin:0;z-index:9999;pointer-events:none;opacity:.95;transform:translate(${r.left}px,${r.top}px) scale(1.06) rotate(1.5deg);box-shadow:0 18px 40px rgba(0,0,0,.55);transition:box-shadow .15s;will-change:transform`;
    document.body.appendChild(clone);
    st.clone = clone;
    st.el.classList.add('tf-dragging');
    st.el.style.opacity = '.28';
    document.body.classList.add('tf-is-dragging');
    document.body.style.userSelect = 'none'; document.body.style.webkitUserSelect = 'none';
    const peek = document.getElementById('cover-peek'); if (peek) peek.classList.remove('visible');
    try { st.container.setPointerCapture && 0; } catch (e) {}
    if (navigator.vibrate && st.touch) navigator.vibrate(12);
    place(st);
  }

  function siblings(st) { return [...st.container.querySelectorAll(st.opts.item)].filter((n) => n !== st.el && n.closest('[data-tf-clone]') == null); }

  function place(st) {
    st.clone.style.transform = `translate(${st.x - st.offX}px,${st.y - st.offY}px) scale(1.06) rotate(1.5deg)`;
    const sibs = siblings(st);
    const ind = getIndicator();
    if (!sibs.length) { ind.style.display = 'none'; st.target = null; return; }
    const axis = st.opts.axis || 'x';
    let best = null, bd = Infinity;
    for (const n of sibs) {
      const r = n.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const inside = st.x >= r.left && st.x <= r.right && st.y >= r.top && st.y <= r.bottom;
      let d = inside ? 0 : Math.hypot(st.x - cx, st.y - cy);
      if (axis === 'x') d = inside ? 0 : Math.abs(st.x - cx) + Math.abs(st.y - cy) * 3;
      if (axis === 'y') d = inside ? 0 : Math.abs(st.y - cy) + Math.abs(st.x - cx) * 0.2;
      if (d < bd) { bd = d; best = { n, r, cx, cy }; }
    }
    if (!best) return;
    const after = axis === 'y' ? st.y > best.cy : st.x > best.cx;
    st.target = { node: best.n, after };
    ind.style.display = 'block';
    if (axis === 'y') {
      const y = after ? best.r.bottom + 4 : best.r.top - 8;
      ind.style.left = best.r.left + 'px'; ind.style.width = best.r.width + 'px'; ind.style.top = y + 'px'; ind.style.height = '4px';
    } else {
      const x = after ? best.r.right + 2 : best.r.left - 6;
      ind.style.left = x + 'px'; ind.style.top = best.r.top + 'px'; ind.style.width = '4px'; ind.style.height = best.r.height + 'px';
    }
  }

  let raf = 0;
  function autoScroll(st) {
    cancelAnimationFrame(raf);
    const step = () => {
      if (!active || !active.dragging) return;
      const edge = 70, sp = 16; let moved = false;
      if (st.y < edge) { window.scrollBy(0, -sp); moved = true; } else if (st.y > innerHeight - edge) { window.scrollBy(0, sp); moved = true; }
      const sc = st.container;
      if ((st.opts.axis || 'x') === 'x' && sc.scrollWidth > sc.clientWidth) {
        const r = sc.getBoundingClientRect();
        if (st.x < r.left + 60) { sc.scrollLeft -= sp; moved = true; } else if (st.x > r.right - 60) { sc.scrollLeft += sp; moved = true; }
      }
      if (moved) { place(st); raf = requestAnimationFrame(step); }
    };
    raf = requestAnimationFrame(step);
  }

  function onUp(e) {
    const st = active; if (!st) return;
    if (e && e.pointerId !== undefined && e.pointerId !== st.pid) return;
    clearTimeout(st.timer);
    cancelAnimationFrame(raf);
    if (st.dragging && e && e.type === 'pointerup' && st.target) drop(st);
    cleanup(st, st.dragging);
  }

  function drop(st) {
    const { node, after } = st.target;
    const all = [...st.container.querySelectorAll(st.opts.item)];
    const before = new Map(all.map((n) => [n, n.getBoundingClientRect()])); // FLIP: önceki konumlar
    const ref = after ? node.nextSibling : node;
    if (ref === st.el || (after && node.nextSibling === st.el)) { /* yerinde */ }
    st.container.insertBefore(st.el, ref);
    all.forEach((n) => {
      const a = before.get(n), b = n.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if ((dx || dy) && n.animate) n.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    const ids = [...st.container.querySelectorAll(st.opts.item)].map((n) => st.opts.id(n));
    st.moved = true;
    try { st.opts.onReorder(ids, st.opts.id(st.el)); } catch (err) { console.error(err); }
  }

  function cleanup(st, wasDragging) {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (st.clone) st.clone.remove();
    if (st.el) { st.el.classList.remove('tf-dragging'); st.el.style.opacity = ''; }
    if (indicator) indicator.style.display = 'none';
    document.body.classList.remove('tf-is-dragging');
    document.body.style.userSelect = ''; document.body.style.webkitUserSelect = '';
    if (wasDragging) { // sürükleme sonrası tıklamayı yut
      const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', kill, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', kill, { capture: true }), 80);
    }
    active = null;
  }

  /* ---------------- Tastify entegrasyonu ---------------- */
  const save = () => (typeof savePersistentState === 'function' ? savePersistentState(appState) : null);

  // koleksiyon içinde raf sırası
  const origGCC = window.getCollectionCategories;
  window.getCollectionCategories = function (col) {
    const list = origGCC.apply(this, arguments);
    const order = (col && col.shelfOrder) || [];
    if (!order.length) return list;
    const pos = (c) => { const i = order.indexOf(c.id); return i < 0 ? 1e6 + list.indexOf(c) : i; };
    return list.slice().sort((a, b) => pos(a) - pos(b));
  };

  const origItemEl = window.createShelfItemElement;
  window.createShelfItemElement = function (cat, item) {
    const el = origItemEl.apply(this, arguments);
    if (el) { el.dataset.itemId = item.id; el.dataset.cat = cat.id; }
    return el;
  };

  const origRender = window.renderProfileView;
  window.renderProfileView = function () {
    const r = origRender.apply(this, arguments);
    try { enhance(); } catch (e) { console.error('dnd', e); }
    return r;
  };

  function enhance() {
    const col = getActiveCollection();
    const cats = getCollectionCategories(col);
    const wrap = document.getElementById('shelves-container');
    const sections = [...wrap.querySelectorAll(':scope > section.shelf-unit')];
    sections.forEach((sec, i) => {
      const cat = cats[i]; if (!cat) return;
      sec.dataset.shelfId = cat.id;
      const row = sec.querySelector('.shelf-items-row'); row.dataset.cat = cat.id;
      if (!sec.querySelector('.tf-grip')) {
        const grip = document.createElement('button');
        grip.type = 'button'; grip.className = 'tf-grip';
        grip.title = 'Rafı taşımak için sürükle';
        grip.setAttribute('aria-label', 'Rafı sürükle');
        grip.style.cssText = 'touch-action:none;cursor:grab;width:28px;height:28px;border-radius:10px;background:rgba(255,255,255,.05);color:#C4B5FD;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0';
        grip.textContent = '⠿';
        const head = sec.querySelector('.flex.items-center.gap-3');
        if (head) head.insertBefore(grip, head.firstChild);
      }
      makeSortable(row, {
        item: '[data-item-id]', axis: 'x', id: (n) => n.dataset.itemId,
        onReorder: async (ids) => {
          const c = getActiveCollection();
          const arr = c.shelves[cat.id] || [];
          const byId = new Map(arr.map((it) => [it.id, it]));
          const next = ids.map((id) => byId.get(id)).filter(Boolean);
          arr.forEach((it) => { if (!ids.includes(it.id)) next.push(it); });
          c.shelves[cat.id] = next;
          await save();
          if (typeof showToast === 'function') showToast('Sıralama kaydedildi');
        }
      });
    });
    makeSortable(wrap, {
      item: ':scope > section.shelf-unit', handle: '.tf-grip', axis: 'y', id: (n) => n.dataset.shelfId,
      onReorder: async (ids) => {
        const c = getActiveCollection();
        c.shelfOrder = ids.slice();
        await save();
        wrap.querySelectorAll(':scope > section.shelf-unit').forEach((s, i) => { const b = s.querySelector('span.w-7'); if (b) b.textContent = String(i + 1).padStart(2, '0'); });
        if (typeof showToast === 'function') showToast('Raf sırası kaydedildi');
      }
    });
    // koleksiyonlar
    const strip = document.getElementById('collections-strip');
    [...strip.children].forEach((pill, i) => { const c = appState.collections[i]; if (c) { pill.dataset.colId = c.id; } });
    makeSortable(strip, {
      item: '[data-col-id]', axis: 'x', allowButtons: true, id: (n) => n.dataset.colId,
      onReorder: async (ids) => {
        const byId = new Map(appState.collections.map((c) => [c.id, c]));
        appState.collections = ids.map((id) => byId.get(id)).filter(Boolean);
        await save();
        if (typeof showToast === 'function') showToast('Koleksiyon sırası kaydedildi');
      }
    });
  }
  window.TastifyDnD = { makeSortable };
})();
