/* Tastify 3D Sanal Kütüphane (PRO) — bağımlılıksız CSS 3D motoru (WebGL gerekmez, mobilde de çalışır).
   Sahne: yürünebilir koridor + duvar raflar. İçerik: 360° döndürülebilir fiziksel kutu (DVD / dizi kutusu / oyun / kitap / plak). */
(function () {
  'use strict';
  const TYPES = ['movies', 'series', 'comics', 'music', 'games'];
  const LBL = { movies: 'Filmler', series: 'Diziler', comics: 'Kitaplar', music: 'Müzikler', games: 'Oyunlar' };
  const PAGE_LBL = { movies: 'Filmin sayfasına git', series: 'Dizinin sayfasına git', comics: 'Kitabın sayfasına git', music: 'Müziğin sayfasına git', games: 'Oyunun sayfasına git' };
  const NOUN = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Müzik', games: 'Oyun' };
  // floor: wood|tile|concrete|carpet • wall: plain|panel|brick|stripe • rug: orta halı rengi • lamp: tavan lambası rengi • sky: uç duvardaki pencere (day|night|none)
  const TEMPLATES = {
    minimal: { name: 'Modern Minimalist', wall: '#d9dbe3', wall2: '#c6c9d6', floor: '#b9a487', floor2: '#a89377', ceil: '#eceef5', shelf: '#f7f7fb', edge: '#ffffff', back: '#e6e8f0', accent: '#7C3AED', text: '#2a2540', light: .25, floorType: 'wood', wallType: 'panel', rug: '#8b93ad', lamp: '#fff7e0', sky: 'day', base: '#f5f5f8' },
    wood: { name: 'Klasik Ahşap', wall: '#4a3020', wall2: '#3a2417', floor: '#5b3a22', floor2: '#4a2e1a', ceil: '#2c1b10', shelf: '#8a5a33', edge: '#b07a49', back: '#3b2415', accent: '#e6b36a', text: '#f2e0c4', light: .45, floorType: 'wood', wallType: 'panel', rug: '#6b1f2a', lamp: '#ffd9a0', sky: 'day', base: '#2a1a0e' },
    neon: { name: 'Fütüristik Oyun Odası', wall: '#0d0a1c', wall2: '#080614', floor: '#0b0818', floor2: '#120d27', ceil: '#05040d', shelf: '#1a1233', edge: '#84CC16', back: '#0a0716', accent: '#a78bfa', text: '#d9f99d', light: .6, floorType: 'tile', wallType: 'plain', rug: null, lamp: '#a78bfa', sky: 'night', base: '#1a1233' },
    cinema: { name: 'Sinema Arşivi', wall: '#3a0d14', wall2: '#2a080e', floor: '#2a1214', floor2: '#341a1c', ceil: '#140708', shelf: '#2a2a2f', edge: '#d4af37', back: '#1a0a0d', accent: '#d4af37', text: '#f5e6b8', light: .5, floorType: 'carpet', wallType: 'stripe', rug: '#7a1220', lamp: '#f5d27a', sky: 'none', base: '#1a0709' },
    vinyl: { name: 'Plak Odası', wall: '#5a3b24', wall2: '#46301f', floor: '#6b4a2c', floor2: '#7a5733', ceil: '#3a2616', shelf: '#c68a45', edge: '#f0b35c', back: '#3a2616', accent: '#f97316', text: '#ffe7c2', light: .5, floorType: 'wood', wallType: 'panel', rug: '#c2410c', lamp: '#ffcf8a', sky: 'day', base: '#2d1c0e' },
    library: { name: 'Eski Kütüphane', wall: '#1f3a2e', wall2: '#16291f', floor: '#4a2f1a', floor2: '#3c2514', ceil: '#101a14', shelf: '#5a3a1e', edge: '#c9a227', back: '#1a2f25', accent: '#e2c46a', text: '#f3e8c8', light: .5, floorType: 'wood', wallType: 'panel', rug: '#7f1d1d', lamp: '#ffd58a', sky: 'night', base: '#2a1a0c' },
    scandi: { name: 'İskandinav Salon', wall: '#f1efe9', wall2: '#e2dfd5', floor: '#d7b98a', floor2: '#c9a977', ceil: '#faf9f5', shelf: '#f5efe3', edge: '#b08968', back: '#ece8dd', accent: '#b08968', text: '#3a3226', light: .2, floorType: 'wood', wallType: 'plain', rug: '#cbd5e1', lamp: '#fff4d6', sky: 'day', base: '#ffffff' },
    cyber: { name: 'Cyberpunk Sokağı', wall: '#12081f', wall2: '#0a0414', floor: '#0b0716', floor2: '#150a26', ceil: '#05020b', shelf: '#1b0f33', edge: '#ff2bd6', back: '#0b0516', accent: '#22d3ee', text: '#fbcfe8', light: .65, floorType: 'tile', wallType: 'stripe', rug: null, lamp: '#22d3ee', sky: 'night', base: '#1b0f33' },
    loft: { name: 'Endüstriyel Loft', wall: '#7a3f33', wall2: '#63332a', floor: '#6b6f76', floor2: '#5d6168', ceil: '#2b2f36', shelf: '#1f2328', edge: '#9aa4af', back: '#4f2a23', accent: '#f59e0b', text: '#e5e7eb', light: .4, floorType: 'concrete', wallType: 'brick', rug: '#374151', lamp: '#ffe2a8', sky: 'day', base: '#1f2328' },
    forest: { name: 'Orman Kulübesi', wall: '#5b4026', wall2: '#4a3320', floor: '#4b3621', floor2: '#3f2d1b', ceil: '#2a1d10', shelf: '#6b4a2a', edge: '#84cc16', back: '#47321d', accent: '#a3e635', text: '#ecfccb', light: .45, floorType: 'wood', wallType: 'panel', rug: '#14532d', lamp: '#fde68a', sky: 'day', base: '#2a1d10' },
    space: { name: 'Uzay İstasyonu', wall: '#0f172a', wall2: '#0b1220', floor: '#1e293b', floor2: '#172033', ceil: '#070b14', shelf: '#1e293b', edge: '#38bdf8', back: '#0b1322', accent: '#7dd3fc', text: '#e0f2fe', light: .55, floorType: 'tile', wallType: 'panel', rug: null, lamp: '#e0f2fe', sky: 'night', base: '#1e293b' }
  };
  const FRONT = 130, ROOM_W = 900, ROOM_H = 440, TIERS = 3, COLS = 6, BAY_W = 470, DEPTH = 70, TIER_H = 128;
  const root = { el: null };
  const st = { tpl: 'neon', x: 0, z: -80, yaw: 0, pitch: 0, keys: {}, items: {}, zones: [], bays: new Map(), L: 0, raf: 0, last: 0, light: false, colId: null, mode3d: true };
  const q = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const hue = (s) => hash(s) % 360;
  const ph = (t, type) => (typeof placeholderCover === 'function' ? placeholderCover(t, 600) : '');
  const imgOf = (it, type) => it.image || ph(it.title, type);

  /* ---------------- CSS ---------------- */
  function injectCss() {
    if (document.getElementById('tf3d-css')) return;
    const c = document.createElement('style'); c.id = 'tf3d-css';
    c.textContent = `
#tf3d{position:fixed;inset:0;z-index:200;background:#05040d;color:#fff;font-family:"DM Sans",system-ui,sans-serif;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
#tf3d *{box-sizing:border-box}
.tf3d-view{position:absolute;inset:0;perspective:760px;perspective-origin:50% 46%;overflow:hidden}
.tf3d-world{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;will-change:transform}
.tf3d-plane{position:absolute;left:0;top:0;transform-origin:0 0;backface-visibility:visible}
.tf3d-grp{position:absolute;left:0;top:0;transform-style:preserve-3d;transform-origin:0 0}
.tf3d-item{position:absolute;cursor:pointer;background-size:cover,cover;background-position:center;border-radius:2px;box-shadow:0 3px 5px rgba(0,0,0,.5);transition:transform .15s;outline:0;backface-visibility:hidden}
.tf3d-item:hover{transform:translateZ(18px);outline:2px solid #a3e635}
.tf3d-light .tf3d-item{box-shadow:none}
.tf3d-light .tf3d-vig{display:none}
#tf3d.tf3d-drag .tf3d-item{pointer-events:none}
.tf3d-plank{position:absolute;transform-origin:0 0}
.tf3d-sign{position:absolute;transform-origin:50% 50%;text-align:center;font-weight:900;letter-spacing:.3em;text-transform:uppercase;font-size:44px;white-space:nowrap;text-shadow:0 0 22px currentColor}
.tf3d-hud{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:10px 12px;background:linear-gradient(#05040dee,#05040d00);z-index:5;flex-wrap:wrap}
.tf3d-hud button,.tf3d-hud select{background:#161122;border:1px solid #7c3aed66;color:#e9e3ff;border-radius:12px;padding:7px 11px;font:700 12px "DM Sans",system-ui,sans-serif;cursor:pointer}
.tf3d-hud button:hover,.tf3d-hud select:hover{border-color:#a3e635}
.tf3d-hud .on{background:#a3e635;color:#0d0a14;border-color:#a3e635}
.tf3d-title{font-weight:900;font-size:15px;margin-right:6px}
.tf3d-pro{font-size:9px;background:#a3e635;color:#0d0a14;border-radius:6px;padding:1px 5px;margin-left:5px}
.tf3d-tip{position:absolute;left:50%;bottom:104px;transform:translateX(-50%);background:#0d0a14ee;border:1px solid #7c3aed88;border-radius:12px;padding:6px 12px;font-size:12px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .15s;z-index:5;max-width:80%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tf3d-help{position:absolute;left:12px;bottom:12px;font-size:11px;color:#c4b5fd;background:#0d0a14cc;border-radius:10px;padding:6px 10px;z-index:5}
.tf3d-pad{position:absolute;right:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,52px);gap:6px;z-index:6}
.tf3d-pad button{background:#161122dd;border:1px solid #7c3aed99;color:#fff;border-radius:14px;font-size:20px;touch-action:none}
.tf3d-pad button:active{background:#a3e635;color:#0d0a14}
.tf3d-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 45%,rgba(0,0,0,.65) 100%);z-index:2}
.tf3d-grid2d{position:absolute;inset:56px 0 0 0;overflow:auto;padding:14px;z-index:4;background:#0d0a14}
.tf3d-grid2d h3{margin:18px 4px 8px;font-size:15px;font-weight:900;color:#a3e635}
.tf3d-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.tf3d-g div{aspect-ratio:2/3;background-size:cover;background-position:center;border-radius:8px;cursor:pointer;border:1px solid #7c3aed44}
.tf3d-g div.sq{aspect-ratio:1}
/* kutu görüntüleyici */
#tf3d-viewer{position:absolute;inset:0;z-index:20;background:radial-gradient(circle at 50% 40%,#2a1850ee,#05040df5);display:flex;flex-direction:column;align-items:center;justify-content:center}
.tf3d-stage{position:relative;width:100%;flex:1;perspective:1300px;display:flex;align-items:center;justify-content:center;cursor:grab;overflow:hidden}
.tf3d-stage:active{cursor:grabbing}
.tf3d-box{position:relative;transform-style:preserve-3d;will-change:transform}
.tf3d-face{position:absolute;backface-visibility:hidden;overflow:hidden;background-size:cover;background-position:center}
.tf3d-vbar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;padding:10px;z-index:3;width:100%;max-width:760px;margin:0 auto}
.tf3d-vbar button{background:#161122;border:1px solid #7c3aed88;color:#e9e3ff;border-radius:12px;padding:8px 12px;font:700 12px "DM Sans",system-ui,sans-serif;cursor:pointer}
.tf3d-vbar button:hover{border-color:#a3e635}
.tf3d-vbar .tf3d-sp{flex:1}
.tf3d-vbar button.tf3d-off{opacity:.5;border-style:dashed}
.tf3d-vnote{text-align:center;font:700 12px "DM Sans",system-ui,sans-serif;color:#fde68a;min-height:18px;opacity:0;transition:opacity .2s;z-index:3}
.tf3d-vnote.on{opacity:1}
.tf3d-vinfo{text-align:center;padding:4px 14px 0;z-index:3}
.tf3d-vinfo b{font-size:18px}
.tf3d-vinfo small{display:block;color:#c4b5fd;margin-top:2px}
.tf3d-back{position:absolute;inset:0;padding:14px 13px;display:flex;flex-direction:column;gap:8px;color:#eee;font-size:10.5px;line-height:1.45}
.tf3d-back h4{margin:0;font-size:15px;font-weight:900;line-height:1.15}
.tf3d-chip{display:inline-block;border:1px solid #ffffff44;border-radius:99px;padding:1px 7px;margin:0 3px 3px 0;font-size:9px}
.tf3d-desc{display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden;opacity:.92}
.tf3d-note{margin-top:auto;font-size:8px;opacity:.55}
`;
    document.head.appendChild(c);
  }

  /* ---------------- veri ---------------- */
  function collect() {
    const seen = new Set(); st.items = {};
    if (st.remote) { // arkadaşın kütüphanesi (salt okunur): yayınlanan koleksiyonlar
      const col = st.remote.cols.find((c) => c.id === st.colId) || st.remote.cols[0] || { id: '', name: '', shelves: {} };
      st.colId = col.id; st.colName = col.name;
      TYPES.forEach((t) => { const arr = st.items[t] || (st.items[t] = []); (col.shelves[t] || []).forEach((it) => { const k = t + '|' + (window.TastifyMeta ? TastifyMeta.norm(it.title) : it.title); if (seen.has(k)) return; seen.add(k); arr.push({ it, type: t, catId: t }); }); });
    } else {
      const col = appState.collections.find((c) => c.id === st.colId) || getActiveCollection();
      st.colId = col.id; st.colName = col.name;
      getCollectionCategories(col).forEach((cat) => {
        const type = typeOf(cat.id); const list = (col.shelves[cat.id] || []);
        const arr = st.items[type] || (st.items[type] = []);
        list.forEach((it) => { const k = type + '|' + (window.TastifyMeta ? TastifyMeta.norm(it.title) : it.title); if (seen.has(k)) return; seen.add(k); arr.push({ it, type, catId: cat.id }); });
      });
    }
    st.zones = []; let z = 0;
    TYPES.forEach((t) => {
      const list = st.items[t] || []; if (!list.length) return;
      const per = TIERS * COLS * (st.light ? 1 : 1);
      const bays = Math.ceil(list.length / per);
      const perSide = Math.ceil(bays / 2);
      st.zones.push({ type: t, z0: z, bays, perSide, per, len: perSide * BAY_W + 160 });
      z += perSide * BAY_W + 160;
    });
    st.L = Math.max(900, z + 200);
  }

  /* ---------------- sahne ---------------- */
  const T = () => TEMPLATES[st.tpl] || TEMPLATES.neon;
  function plane(w, h, tr, bg, extra) { const d = document.createElement('div'); d.className = 'tf3d-plane'; d.style.cssText = `width:${w}px;height:${h}px;transform:${tr};background:${bg};${extra || ''}`; return d; }
  const PERIOD = 430;
  function wallBg(t) {
    const bs = t.base || t.shelf;
    const trim = `linear-gradient(to top,${bs} 0 16px,rgba(255,255,255,.2) 16px 18px,transparent 18px),linear-gradient(to bottom,${bs} 0 12px,rgba(0,0,0,.28) 12px 14px,transparent 14px)`;
    const base = `linear-gradient(${t.wall},${t.wall2})`;
    let mid = base;
    if (t.wallType === 'panel') mid = `linear-gradient(to bottom,transparent 0 60%,rgba(0,0,0,.3) 60% 61%,rgba(255,255,255,.06) 61% 62%,rgba(0,0,0,.16) 62%),repeating-linear-gradient(90deg,transparent 0 118px,rgba(0,0,0,.22) 118px 121px,transparent 121px 240px),${base}`;
    else if (t.wallType === 'brick') mid = `repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0 3px,transparent 3px 22px),repeating-linear-gradient(90deg,rgba(0,0,0,.22) 0 3px,transparent 3px 56px),${base}`;
    else if (t.wallType === 'stripe') mid = `repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 40px,rgba(0,0,0,.14) 40px 80px),${base}`;
    return trim + ',' + mid;
  }
  function floorBg(t) {
    const lamp = t.lamp || '#fff';
    const pools = `radial-gradient(circle 190px at 50% 215px,${lamp}38,transparent 68%) 50% 5px/380px ${PERIOD}px repeat-y`;
    const rug = t.rug ? `linear-gradient(rgba(255,255,255,.07),rgba(255,255,255,.07)) 50% 144px/368px calc(100% - 288px) no-repeat,linear-gradient(${t.rug},${t.rug}) 50% 130px/396px calc(100% - 260px) no-repeat,linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.22)) 50% 124px/408px calc(100% - 248px) no-repeat,` : '';
    let base;
    if (t.floorType === 'tile') base = `linear-gradient(rgba(255,255,255,.08) 0 2px,transparent 2px) 0 0/150px 150px,linear-gradient(90deg,rgba(255,255,255,.08) 0 2px,transparent 2px) 0 0/150px 150px,linear-gradient(${t.floor},${t.floor2})`;
    else if (t.floorType === 'concrete') base = `repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 2px,transparent 2px 300px),repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,transparent 2px 300px),radial-gradient(circle at 30% 40%,${t.floor2},${t.floor})`;
    else if (t.floorType === 'carpet') base = `repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 3px,transparent 3px 7px),${t.floor}`;
    else base = `repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 2px,transparent 2px 90px),repeating-linear-gradient(0deg,${t.floor} 0 120px,${t.floor2} 120px 240px)`;
    return rug + pools + ',' + base;
  }
  function ceilBg(t) {
    const lamp = t.lamp || '#fff';
    return `linear-gradient(to bottom,${lamp} 0 90px,transparent 90px) 50% 175px/90px ${PERIOD}px repeat-y,radial-gradient(circle 100px at 50% 100px,${lamp}99,transparent) 50% 120px/200px ${PERIOD}px repeat-y,${t.ceil}`;
  }
  function skyBg(t) {
    if (t.sky === 'night') return 'radial-gradient(circle at 20% 30%,#fff 0 1px,transparent 2px),radial-gradient(circle at 70% 20%,#fff 0 1px,transparent 2px),radial-gradient(circle at 55% 70%,#cfe 0 1px,transparent 2px),radial-gradient(circle at 85% 60%,#fff 0 1px,transparent 2px),linear-gradient(#0b1030,#1b2a5a)';
    return 'linear-gradient(#7cc4ff,#e8f6ff 70%,#bfe3a8 70%)';
  }
  function buildRoom(world) {
    const t = T(), L = st.L, W = ROOM_W, H = ROOM_H;
    world.innerHTML = '';
    const wb = wallBg(t);
    // yalnızca 6 kabuk katmanı: süpürgelik, silme, halı, lamba ve ışık lekeleri arka plan olarak çizilir (katman sayısı = performans)
    world.appendChild(plane(L, H, `translate3d(${-W / 2}px,${-H / 2}px,0) rotateY(90deg)`, wb, 'backface-visibility:hidden'));
    world.appendChild(plane(L, H, `translate3d(${W / 2}px,${-H / 2}px,${-L}px) rotateY(-90deg)`, wb, 'backface-visibility:hidden'));
    world.appendChild(plane(W, L, `translate3d(${-W / 2}px,${H / 2}px,0) rotateX(-90deg)`, floorBg(t)));
    world.appendChild(plane(W, L, `translate3d(${-W / 2}px,${-H / 2}px,0) rotateX(-90deg)`, ceilBg(t), 'backface-visibility:hidden'));
    world.appendChild(plane(W, H, `translate3d(${-W / 2}px,${-H / 2}px,${-L}px)`, wb, 'backface-visibility:hidden'));
    world.appendChild(plane(W, H, `translate3d(${-W / 2}px,${-H / 2}px,2px)`, wb)); // giriş duvarı
    // uç duvar: pencere (veya sinema perdesi) + giriş kapısı
    const ex = (w, h, x, y, z, bg, extra) => world.appendChild(plane(w, h, `translate3d(${x}px,${y}px,${z}px)`, bg, extra));
    if (t.sky && t.sky !== 'none') ex(260, 200, -130, -H / 2 + 90, -L + 2, `linear-gradient(${t.edge},${t.edge}) 50% 0/8px 100% no-repeat,linear-gradient(${t.edge},${t.edge}) 0 96px/100% 8px no-repeat,${skyBg(t)}`, `border:8px solid ${t.edge}`);
    else ex(300, 180, -150, -H / 2 + 100, -L + 2, `linear-gradient(135deg,#0a0a0a,#1c1c22)`, `border:6px solid ${t.edge}`);
    ex(120, 230, -60, H / 2 - 230, 1, `linear-gradient(90deg,${t.shelf},${t.edge})`, `border:6px solid ${t.base || t.edge};border-radius:6px 6px 0 0`);
    if (['neon', 'cinema', 'cyber', 'space'].includes(st.tpl)) {
      [-(W / 2 - 4), (W / 2 - 4)].forEach((x) => world.appendChild(plane(6, L, `translate3d(${x}px,${H / 2 - 3}px,0) rotateX(-90deg)`, t.edge)));
    }
    st.zones.forEach((zn) => {
      const sg = document.createElement('div'); sg.className = 'tf3d-sign';
      sg.textContent = LBL[zn.type]; sg.style.cssText += `color:${t.accent};transform:translate3d(-180px,${-H / 2 + 28}px,${-(zn.z0 + 80)}px);width:360px`;
      world.appendChild(sg);
    });
    st.bayLayer = document.createElement('div'); st.bayLayer.className = 'tf3d-grp'; world.appendChild(st.bayLayer);
  }
  function itemSize(type) { return type === 'music' ? [74, 74] : type === 'comics' ? [58, 88] : [62, 90]; }
  function buildBay(zn, side, idx) { // idx: bölge içi raf sırası (0..perSide-1), side: 0 sol 1 sağ
    const t = T(); const g = document.createElement('div'); g.className = 'tf3d-grp';
    const z0 = zn.z0 + 80 + idx * BAY_W;
    g.style.transform = side === 0 ? `translate3d(${-ROOM_W / 2}px,${-ROOM_H / 2 + 12}px,${-z0}px) rotateY(90deg)` : `translate3d(${ROOM_W / 2}px,${-ROOM_H / 2 + 12}px,${-(z0 + BAY_W)}px) rotateY(-90deg)`;
    g.appendChild(plane(BAY_W, ROOM_H - 24, 'translate3d(0,0,1px)', `linear-gradient(90deg,rgba(0,0,0,.4),transparent 14%,transparent 86%,rgba(0,0,0,.4)),${t.back}`, 'backface-visibility:hidden'));
    for (let k = 0; k <= TIERS; k++) {
      const y = 20 + k * TIER_H;
      g.appendChild(plane(BAY_W, DEPTH, `translate3d(0,${y}px,0) rotateX(90deg)`, t.shelf, `border-top:4px solid ${t.edge}`));
    }
    const globalBay = side + 2 * idx; // 0,1,2,3… (sol/sağ dönüşümlü)
    const start = globalBay * zn.per; const list = (st.items[zn.type] || []).slice(start, start + zn.per);
    const [iw, ih] = itemSize(zn.type);
    const gap = (BAY_W - COLS * iw) / (COLS + 1);
    list.forEach((e, i) => {
      const r = Math.floor(i / COLS), c = i % COLS;
      const d = document.createElement('div'); d.className = 'tf3d-item';
      d.style.cssText = `width:${iw}px;height:${ih}px;left:0;top:0;transform:translate3d(${gap + c * (iw + gap)}px,${20 + (r + 1) * TIER_H - ih - 2}px,${DEPTH - 22}px);background-image:url("${esc(imgOf(e.it, zn.type)).replace(/"/g, '%22')}")`;
      d.title = e.it.title; d.dataset.k = zn.type + ':' + (start + i);
      d.addEventListener('pointerover', () => tip(e.it.title + (e.it.rating != null ? '  •  ' + e.it.rating : '')));
      d.addEventListener('pointerout', () => tip(''));
      d.addEventListener('click', (ev) => { if (st.dragged) return; openBox(e); });
      d.onerror = null;
      g.appendChild(d);
    });
    return g;
  }
  function refreshBays() {
    if (!st.mode3d || !st.bayLayer || !st.bayLayer.isConnected) return;
    const zpos = -st.z; const want = new Set();
    st.zones.forEach((zn) => { for (let side = 0; side < 2; side++) for (let idx = 0; idx < zn.perSide; idx++) {
      const gb = side + 2 * idx; if (gb >= zn.bays) continue;
      const z0 = zn.z0 + 80 + idx * BAY_W; if (z0 + BAY_W < zpos - 380 || z0 > zpos + (st.light ? 800 : 1100)) continue;
      want.add(zn.type + '|' + side + '|' + idx);
    } });
    st.bays.forEach((el, k) => { if (!want.has(k)) { el.remove(); st.bays.delete(k); } });
    want.forEach((k) => { if (st.bays.has(k)) return; const [type, side, idx] = k.split('|'); const zn = st.zones.find((z) => z.type === type); const el = buildBay(zn, +side, +idx); st.bayLayer.appendChild(el); st.bays.set(k, el); });
  }
  function tip(t) { const e = q('.tf3d-tip', root.el); if (!e) return; e.textContent = t; e.style.opacity = t ? 1 : 0; }

  /* ---------------- kamera ---------------- */
  function applyCam() {
    const w = q('.tf3d-world', root.el); if (!w) return;
    w.style.transform = `translateZ(760px) rotateX(${st.pitch}deg) rotateY(${st.yaw}deg) translate3d(${-st.x}px,0,${-st.z}px)`;
  }
  let lastRefresh = 0;
  function loop(ts) {
    st.raf = requestAnimationFrame(loop);
    const raw = (ts - (st.last || ts)) / 1000; const dt = Math.min(0.05, raw); st.last = ts;
    const k = st.keys; const sp = 340, rot = 95;
    let f = (k.w || k.ArrowUp ? 1 : 0) - (k.s || k.ArrowDown ? 1 : 0), s = (k.e ? 1 : 0) - (k.q ? 1 : 0), r = (k.d || k.ArrowRight ? 1 : 0) - (k.a || k.ArrowLeft ? 1 : 0);
    if (st.pad) { f += st.pad.f || 0; r += st.pad.r || 0; }
    if (st.goto) { const dz = st.goto.z - st.z, dx = st.goto.x - st.x; st.z += dz * Math.min(1, dt * 4); st.x += dx * Math.min(1, dt * 4); if (Math.abs(dz) < 3 && Math.abs(dx) < 3) st.goto = null; }
    if (f || s || r) {
      st.goto = null;
      st.yaw += r * rot * dt * (k.shift ? 1 : 0.9);
      const a = st.yaw * Math.PI / 180, fx = Math.sin(a), fz = -Math.cos(a);
      st.x += (fx * f + Math.cos(a) * s) * sp * dt; st.z += (fz * f + Math.sin(a) * s) * sp * dt;
    }
    st.x = Math.max(-ROOM_W / 2 + FRONT, Math.min(ROOM_W / 2 - FRONT, st.x)); st.z = Math.max(-st.L + 160, Math.min(-FRONT, st.z));
    const ck = st.x.toFixed(1) + '|' + st.z.toFixed(1) + '|' + st.yaw.toFixed(2) + '|' + st.pitch.toFixed(2);
    if (ck !== st.camKey) { st.camKey = ck;
      // kamera hareket ederken kare süresini izle; yavaşsa otomatik hafif moda geç
      if (!st.light && raw > 0 && raw < 0.5) { st.fa = (st.fa || 0) + raw; st.fn = (st.fn || 0) + 1; if (st.fn >= 50) { const avg = st.fa / st.fn; st.fa = st.fn = 0; if (avg > 0.028) { st.light = true; if (root.el) root.el.classList.add('tf3d-light'); lastRefresh = 0; } } } applyCam(); if (ts - lastRefresh > 160) { lastRefresh = ts; refreshBays(); } }
  }
  function bindInput() {
    const view = q('.tf3d-view', root.el);
    const kd = (e) => { if (!root.el || q('#tf3d-viewer', root.el)) return; const key = e.key.length === 1 ? e.key.toLowerCase() : e.key; st.keys[key] = true; st.keys.shift = e.shiftKey; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); if (e.key === 'Escape') { const v = q('#tf3d-viewer', root.el); if (v) closeBox(); else close(); } };
    const ku = (e) => { const key = e.key.length === 1 ? e.key.toLowerCase() : e.key; st.keys[key] = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    root.cleanup = [() => window.removeEventListener('keydown', kd), () => window.removeEventListener('keyup', ku)];
    let drag = null;
    view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: false }; st.dragged = false; });
    window.addEventListener('pointermove', onMove); function onMove(e) { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) { if (!drag.moved && root.el) root.el.classList.add('tf3d-drag'); drag.moved = true; st.dragged = true; } if (drag.moved) { st.yaw = drag.yaw + dx * 0.18; st.pitch = Math.max(-16, Math.min(16, drag.pitch - dy * 0.1)); } }
    window.addEventListener('pointerup', onUp); function onUp() { drag = null; if (root.el) root.el.classList.remove('tf3d-drag'); setTimeout(() => { st.dragged = false; }, 30); }
    root.cleanup.push(() => window.removeEventListener('pointermove', onMove), () => window.removeEventListener('pointerup', onUp));
    view.addEventListener('wheel', (e) => { e.preventDefault(); const a = st.yaw * Math.PI / 180; const d = -e.deltaY * 0.6; st.x += Math.sin(a) * d; st.z += -Math.cos(a) * d; }, { passive: false });
  }

  /* ---------------- arayüz ---------------- */
  function open(remote) {
    if (root.el) return;
    st.remote = remote && remote.cols ? remote : null; // {owner:{handle,name}, cols:[{id,name,shelves}], template}
    injectCss();
    const el = document.createElement('div'); el.id = 'tf3d'; root.el = el;
    const pref = localStorage.getItem('tastify_3d'); // 'full' | 'light' | '2d' (elle seçim)
    st.light = pref === 'light' || (pref !== 'full' && (window.matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2));
    const supports3d = window.CSS && CSS.supports && CSS.supports('transform-style', 'preserve-3d');
    st.mode3d = supports3d && pref !== '2d' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    st.tpl = st.remote ? (st.remote.template || 'neon') : ((appState.virtualLibrary && appState.virtualLibrary.template) || 'neon');
    st.colId = st.remote ? (st.remote.cols[0] || {}).id : appState.activeCollectionId;
    el.innerHTML = `<div class="tf3d-view"><div class="tf3d-world"></div></div><div class="tf3d-vig"></div>
      <div class="tf3d-hud"><span class="tf3d-title">🧊 ${st.remote ? esc((st.remote.owner.name || st.remote.owner.handle) + ' • @' + st.remote.owner.handle) : '3D Kütüphane'}<span class="tf3d-pro">${st.remote ? 'ARKADAŞ' : 'PRO'}</span></span>
        <select id="tf3d-col" title="Koleksiyon"></select><select id="tf3d-tpl" title="Şablon"></select>
        <span id="tf3d-zones" style="display:flex;gap:6px;flex-wrap:wrap"></span>
        <span style="flex:1"></span><button id="tf3d-mode" type="button"></button><button id="tf3d-close" type="button">✕ Kapat</button></div>
      <div class="tf3d-tip"></div>
      <div class="tf3d-help">WASD / ok tuşları: yürü • sürükle: etrafına bak • tekerlek: ileri-geri • bir kapağa tıkla: 360° incele</div>
      <div class="tf3d-pad"><span></span><button data-p="f">▲</button><span></span><button data-p="l">◀</button><button data-p="b">▼</button><button data-p="r">▶</button></div>`;
    document.body.appendChild(el); document.body.classList.add('overflow-hidden');
    const colSel = q('#tf3d-col', el); colSel.innerHTML = (st.remote ? st.remote.cols : appState.collections).map((c) => `<option value="${esc(c.id)}"${c.id === st.colId ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
    colSel.addEventListener('change', () => { st.colId = colSel.value; rebuild(); });
    const tplSel = q('#tf3d-tpl', el); tplSel.innerHTML = Object.keys(TEMPLATES).map((k) => `<option value="${k}"${k === st.tpl ? ' selected' : ''}>${esc(TEMPLATES[k].name)}</option>`).join('');
    tplSel.addEventListener('change', async () => { st.tpl = tplSel.value; if (!st.remote) { appState.virtualLibrary = { template: st.tpl }; await savePersistentState(appState, true); } rebuild(); });
    q('#tf3d-close', el).addEventListener('click', close);
    q('#tf3d-mode', el).addEventListener('click', () => { st.mode3d = !st.mode3d; rebuild(); });
    el.querySelectorAll('.tf3d-pad button').forEach((b) => { const k = b.dataset.p; const set = (v) => { st.pad = st.pad || {}; if (k === 'f') st.pad.f = v; if (k === 'b') st.pad.f = -v; if (k === 'l') st.pad.r = -v; if (k === 'r') st.pad.r = v; }; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); set(1); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => set(0))); });
    bindInput(); rebuild();
    el.classList.toggle('tf3d-light', !!st.light);
    st.last = 0; st.raf = requestAnimationFrame(loop);
  }
  function rebuild() {
    collect();
    const el = root.el; if (!el) return;
    const total = Object.values(st.items).reduce((n, a) => n + a.length, 0);
    q('#tf3d-mode', el).textContent = st.mode3d ? '▦ 2D Görünüm' : '🧊 3D Görünüm';
    const zbox = q('#tf3d-zones', el);
    zbox.innerHTML = st.zones.map((z) => `<button type="button" data-z="${z.type}">${LBL[z.type]} ${st.items[z.type].length}</button>`).join('');
    zbox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (!st.mode3d) { const h = q('#tf3d-g-' + b.dataset.z, el); if (h) h.scrollIntoView({ behavior: 'smooth' }); return; } const z = st.zones.find((x) => x.type === b.dataset.z); st.yaw = 0; st.goto = { x: 0, z: -Math.max(z.z0 - 60, FRONT) }; }));
    q('.tf3d-view', el).style.display = st.mode3d ? '' : 'none'; q('.tf3d-vig', el).style.display = st.mode3d ? '' : 'none';
    q('.tf3d-pad', el).style.display = st.mode3d ? '' : 'none'; q('.tf3d-help', el).style.display = st.mode3d ? '' : 'none';
    const old = q('.tf3d-grid2d', el); if (old) old.remove();
    if (!total) { const e = document.createElement('div'); e.className = 'tf3d-grid2d'; e.innerHTML = '<p style="padding:30px;color:#c4b5fd">Bu koleksiyonda henüz içerik yok. Raflara içerik ekledikçe sanal kütüphane otomatik dolar.</p>'; el.appendChild(e); return; }
    if (st.mode3d) {
      st.bays.forEach((b) => b.remove()); st.bays.clear();
      buildRoom(q('.tf3d-world', el)); st.x = 0; st.z = -FRONT - 20; st.yaw = 0; st.pitch = 0; st.camKey = ''; refreshBays(); applyCam();
    } else {
      const g = document.createElement('div'); g.className = 'tf3d-grid2d';
      st.zones.forEach((z) => { const list = st.items[z.type]; g.insertAdjacentHTML('beforeend', `<h3 id="tf3d-g-${z.type}">${LBL[z.type]} (${list.length})</h3><div class="tf3d-g" data-t="${z.type}"></div>`); const grid = q(`[data-t="${z.type}"]`, g);
        list.slice(0, 400).forEach((e) => { const d = document.createElement('div'); if (z.type === 'music') d.className = 'sq'; d.style.backgroundImage = `url("${imgOf(e.it, z.type).replace(/"/g, '%22')}")`; d.title = e.it.title; d.addEventListener('click', () => openBox(e)); grid.appendChild(d); }); });
      el.appendChild(g);
    }
  }
  function close() { cancelAnimationFrame(st.raf); (root.cleanup || []).forEach((f) => f()); if (root.el) root.el.remove(); root.el = null; st.bays.clear(); st.keys = {}; document.body.classList.remove('overflow-hidden'); st.remote = null; }

  /* ---------------- 360° kutu görüntüleyici ---------------- */
  const BOX = { movies: { w: 150, h: 212, d: 16, kind: 'dvd' }, series: { w: 150, h: 212, d: 42, kind: 'season' }, games: { w: 160, h: 205, d: 15, kind: 'game' }, comics: { w: 142, h: 212, d: 30, kind: 'book' }, music: { w: 200, h: 200, d: 5, kind: 'album' } };
  const face = (cls, w, h, tr, css) => `<div class="tf3d-face ${cls}" style="width:${w}px;height:${h}px;left:50%;top:50%;margin-left:${-w / 2}px;margin-top:${-h / 2}px;transform:${tr};${css || ''}"></div>`;
  function backHtml(e, spec) {
    const it = e.it, h = hue(it.title); const gen = (it.genres || []).slice(0, 4);
    const bg = e.type === 'comics' ? `linear-gradient(160deg,hsl(${h} 25% 16%),hsl(${h} 30% 9%))` : `linear-gradient(160deg,hsl(${h} 35% 14%),#0b0914)`;
    const desc = it.desc || (it.review ? '“' + it.review + '”' : '');
    return `<div class="tf3d-back" style="background:${bg}"><h4>${esc(it.title)}</h4>
      <div>${[it.year, NOUN[e.type]].filter(Boolean).map((x) => `<span class="tf3d-chip">${esc(x)}</span>`).join('')}${gen.map((g) => `<span class="tf3d-chip" style="border-color:hsl(${h} 70% 60%)">${esc(g)}</span>`).join('')}</div>
      <div class="tf3d-desc">${desc ? esc(desc) : `<i style="opacity:.6">Bu içerik için açıklama bulunamadı.${it.subtitle ? ' ' + esc(it.subtitle) : ''}</i>`}</div>
      ${it.rating != null ? `<div style="font-weight:900;color:hsl(${h} 80% 65%);font-size:13px">${st.remote ? 'Puanı' : 'Puanın'}: ${it.rating}</div>` : ''}
      <div class="tf3d-note">Arka kapak Tastify tarafından açıklama ve metaveriyle tasarlandı • ${esc(st.colName || '')}</div></div>`;
  }
  async function openBox(e) {
    const spec = BOX[e.type] || BOX.movies; const it = e.it; const S = 1.55;
    const w = spec.w * S, h = spec.h * S, d = spec.d * S;
    if (!it.desc && window.TastifyMeta && (e.type === 'movies' || e.type === 'series')) { TastifyMeta.lookup(e.type, it.title, { year: it.year, tmdbId: it.tmdbId }).then((v) => { if (v && v.desc && !it.desc) { it.desc = v.desc; const b = q('.tf3d-backwrap', root.el); if (b) b.innerHTML = backHtml(e, spec); } }); }
    const hh = hue(it.title); const spineBg = `linear-gradient(90deg,hsl(${hh} 45% 22%),hsl(${hh} 45% 12%))`;
    const img = imgOf(it, e.type).replace(/"/g, '%22').replace(/'/g, '%27');
    const spLabel = it.title + (spec.kind === 'season' ? ' • SEZON KUTUSU' : '');
    const spW = h - 24; const spFs = Math.max(9, Math.min(d * 0.5, 15, spW / (spLabel.length * 0.58)));
    const spineTxt = d < 14 ? '' : `<div style="position:absolute;left:50%;top:50%;width:${spW}px;height:${d - 4}px;margin:${-(d - 4) / 2}px 0 0 ${-spW / 2}px;transform:rotate(90deg);display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;font-weight:900;font-size:${spFs}px;line-height:1.05;color:#fff;letter-spacing:.02em;word-break:break-word">${esc(spLabel)}</div>`;
    let faces = '';
    const front = `background-image:url('${img}');background-size:cover`;
    const plastic = spec.kind === 'dvd' || spec.kind === 'game' || spec.kind === 'season';
    faces += face('f', w, h, `translateZ(${d / 2}px)`, front + (plastic ? ';border-radius:3px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.08), inset 6px 0 10px rgba(255,255,255,.1)' : ''));
    faces += `<div class="tf3d-face b tf3d-backwrap" style="width:${w}px;height:${h}px;left:50%;top:50%;margin-left:${-w / 2}px;margin-top:${-h / 2}px;transform:rotateY(180deg) translateZ(${d / 2}px);${it.backImage ? `background-image:url('${it.backImage.replace(/'/g, '%27')}')` : ''}">${it.backImage ? '' : backHtml(e, spec)}</div>`;
    faces += `<div class="tf3d-face" style="width:${d}px;height:${h}px;left:50%;top:50%;margin-left:${-d / 2}px;margin-top:${-h / 2}px;transform:rotateY(-90deg) translateZ(${w / 2}px);background:${spineBg}">${spineTxt}</div>`;
    faces += face('r', d, h, `rotateY(90deg) translateZ(${w / 2}px)`, spec.kind === 'book' ? 'background:repeating-linear-gradient(0deg,#f3ecd9 0 2px,#d9cfb4 2px 3px)' : 'background:#111');
    faces += face('t', w, d, `rotateX(90deg) translateZ(${h / 2}px)`, spec.kind === 'book' ? 'background:repeating-linear-gradient(90deg,#f3ecd9 0 2px,#d9cfb4 2px 3px)' : 'background:#0c0c0c');
    faces += face('bt', w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, spec.kind === 'book' ? 'background:repeating-linear-gradient(90deg,#f3ecd9 0 2px,#d9cfb4 2px 3px)' : 'background:#0c0c0c');
    let extra = '';
    if (spec.kind === 'album') extra = `<div style="position:absolute;left:50%;top:50%;width:${h * 0.94}px;height:${h * 0.94}px;margin:${-h * 0.47 - h * 0.34}px 0 0 ${-h * 0.47}px;border-radius:50%;background:radial-gradient(circle,#c0392b 0 17%,#111 17.5% 19%,#1c1c1c 19.5%,#0a0a0a 60%,#1a1a1a 61%,#050505);transform:translateZ(0);box-shadow:0 0 0 2px #222"></div>`;
    const v = document.createElement('div'); v.id = 'tf3d-viewer';
    v.innerHTML = `<div class="tf3d-stage"><div class="tf3d-box" style="width:${w}px;height:${h}px">${extra}${faces}</div></div>
      <div class="tf3d-vinfo"><b>${esc(it.title)}</b><small>${esc([it.year, it.subtitle].filter(Boolean).join(' • '))}${(it.genres || []).length ? ' • ' + esc(it.genres.slice(0, 3).join(', ')) : ''}</small></div>
      <div class="tf3d-vnote" role="status" aria-live="polite"></div>
      <div class="tf3d-vbar"><button data-v="front" class="tf3d-seg">Ön</button><button data-v="back">Arka</button><button data-v="auto">⟳ Otomatik</button><button data-v="in">＋</button><button data-v="out">－</button>
        ${st.remote ? '' : '<button data-v="img" title="Arka kapak görselini kendin yükle">Arka kapak yükle</button>'}<span class="tf3d-sp"></span><button data-v="page" class="tf3d-seg" title="İçeriğin sayfasını aç">${PAGE_LBL[e.type] || 'Sayfasına git'}</button><button data-v="spine" class="tf3d-seg tf3d-off" aria-disabled="true" title="Bu özellik şu an için aktif değil">🔒 Yan</button><button data-v="close">✕ Kapat</button></div><input type="file" accept="image/*" style="display:none"/>`;
    root.el.appendChild(v);
    const box = q('.tf3d-box', v), stage = q('.tf3d-stage', v);
    const vs = { rx: -12, ry: -28, z: 1, vx: 0, vy: 0, auto: false, drag: null, tx: null };
    const sc = Math.min(1.3, (Math.min(innerHeight * 0.62, 560)) / h);
    const paint = () => { box.style.transform = `scale(${vs.z * sc}) rotateX(${vs.rx}deg) rotateY(${vs.ry}deg)`; };
    const ticker = () => { vs.raf = requestAnimationFrame(ticker); if (vs.tx) { vs.ry += (vs.tx.ry - vs.ry) * 0.12; vs.rx += (vs.tx.rx - vs.rx) * 0.12; if (Math.abs(vs.tx.ry - vs.ry) < 0.4 && Math.abs(vs.tx.rx - vs.rx) < 0.4) vs.tx = null; } else if (vs.auto) vs.ry += 0.6; else if (!vs.drag) { vs.ry += vs.vx; vs.rx += vs.vy; vs.vx *= 0.94; vs.vy *= 0.94; } vs.rx = Math.max(-80, Math.min(80, vs.rx)); paint(); };
    ticker();
    const norm = (a) => ((a % 360) + 540) % 360 - 180;
    const go = (ry, rx) => { vs.auto = false; vs.vx = vs.vy = 0; vs.ry = norm(vs.ry); vs.tx = { ry: ry, rx: rx }; };
    stage.addEventListener('pointerdown', (ev) => { vs.drag = { x: ev.clientX, y: ev.clientY, ry: vs.ry, rx: vs.rx, lx: ev.clientX, ly: ev.clientY }; vs.auto = false; vs.tx = null; stage.setPointerCapture(ev.pointerId); });
    stage.addEventListener('pointermove', (ev) => { if (!vs.drag) return; vs.ry = vs.drag.ry + (ev.clientX - vs.drag.x) * 0.5; vs.rx = vs.drag.rx - (ev.clientY - vs.drag.y) * 0.4; vs.vx = (ev.clientX - vs.drag.lx) * 0.25; vs.vy = -(ev.clientY - vs.drag.ly) * 0.2; vs.drag.lx = ev.clientX; vs.drag.ly = ev.clientY; });
    ['pointerup', 'pointercancel'].forEach((n) => stage.addEventListener(n, () => { vs.drag = null; }));
    stage.addEventListener('wheel', (ev) => { ev.preventDefault(); vs.z = Math.max(0.5, Math.min(2.6, vs.z * (ev.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });
    const pts = new Map(); let pd = 0;
    stage.addEventListener('pointerdown', (ev) => { pts.set(ev.pointerId, ev); }); stage.addEventListener('pointermove', (ev) => { if (!pts.has(ev.pointerId)) return; pts.set(ev.pointerId, ev); if (pts.size === 2) { const [a, b] = [...pts.values()]; const dd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) vs.z = Math.max(0.5, Math.min(2.6, vs.z * dd / pd)); pd = dd; vs.drag = null; } });
    ['pointerup', 'pointercancel'].forEach((n) => stage.addEventListener(n, (ev) => { pts.delete(ev.pointerId); pd = 0; }));
    const file = q('input[type=file]', v);
    v.querySelector('.tf3d-vbar').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.v;
      if (a === 'front') go(0, 0); if (a === 'back') go(180, 0); if (a === 'spine') { const n = q('.tf3d-vnote', v); n.textContent = 'Yan görünüm şu an için aktif değil.'; n.classList.add('on'); clearTimeout(v._nt); v._nt = setTimeout(() => n.classList.remove('on'), 2600); } if (a === 'auto') { vs.auto = !vs.auto; vs.tx = null; }
      if (a === 'page') { const cat = e.catId || e.type; closeBox(); close(); if (window.openContentPage) setTimeout(() => window.openContentPage(cat, it), 30); }
      if (a === 'in') vs.z = Math.min(2.6, vs.z * 1.2); if (a === 'out') vs.z = Math.max(0.5, vs.z / 1.2); if (a === 'close') closeBox(); if (a === 'img') file.click(); });
    file.addEventListener('change', () => { const f = file.files[0]; if (!f) return; readImageFileAsDataUrl(f, async (url) => { it.backImage = url; const bw = q('.tf3d-backwrap', v); bw.style.backgroundImage = `url('${url}')`; bw.innerHTML = ''; await savePersistentState(appState, true); showToast('Arka kapak görselin kaydedildi.'); }); });
    v._stop = () => cancelAnimationFrame(vs.raf); v._vs = vs;
    window.__tf3dViewer = vs;
  }
  function closeBox() { const v = q('#tf3d-viewer', root.el); if (v) { v._stop && v._stop(); v.remove(); } }

  window.Tastify3D = { open, close, state: st, templates: TEMPLATES };
})();
