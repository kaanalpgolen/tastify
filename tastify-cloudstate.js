/* Tastify — hesap durumunu buluta (Supabase user_states) senkronlar: kütüphane, profil, temalar, günlük, listeler.
   Yalnızca Bulut modunda çalışır; yerel demo modunda hiçbir şey yapmaz.
   Giriş: bulutta daha yeni kayıt varsa cihaza indirilir. Her kayıttan ~2 sn sonra bulut güncellenir.
   Çakışma kuralı: son yazan kazanır (iki cihazda aynı anda düzenleme birleştirilmez). */
(function () {
  'use strict';
  const B = () => window.TastifyBackend, S = () => window.TASTIFY_SESSION;
  const cloud = () => B() && typeof B().loadState === 'function' && S() && S().mode === 'cloud' && S().uid;
  let known = 0, stale = false, ready = false, pulling = false, timer = null, pending = false, lastErr = '';
  const MAX = 40 * 1024 * 1024;

  async function push() {
    clearTimeout(timer); timer = null;
    if (!cloud() || !ready || stale || typeof appState === 'undefined') return;
    try {
      const at = B().stateAt ? await B().stateAt(S()) : ((await B().loadState(S())) || {}).at || 0;   // başka cihaz daha yeni bir şey yazdıysa onu ezme (yalnızca zaman kontrolü, veri indirilmez)
      if (at && at !== known) {
        stale = true; pending = false; lastErr = 'Başka bir cihazda daha yeni değişiklik var';
        if (typeof showToast === 'function') showToast('Başka bir cihazda daha yeni değişiklik var. Sayfayı yenile; bu cihazdaki son değişikliklerin buluta yazılmadı.');
        return;
      }
      const data = JSON.parse(JSON.stringify(appState));
      if (JSON.stringify(data).length > MAX) { lastErr = 'Veri çok büyük (40 MB sınırı): bulut senkronu atlandı.'; console.warn(lastErr); return; }
      await B().saveState(S(), data, data._savedAt || Date.now());
      setKnown(data._savedAt || known); pending = false; lastErr = '';
    } catch (e) { pending = true; lastErr = String(e && e.message || e); console.warn('Bulut senkronu başarısız:', lastErr); }
  }
  function schedule() { if (!cloud() || !ready || pulling) return; pending = true; clearTimeout(timer); timer = setTimeout(push, 2000); }

  const prevSave = window.savePersistentState;
  window.savePersistentState = async function () { const r = await prevSave.apply(this, arguments); schedule(); return r; };

  // Bu cihazdaki son kayıt zamanı (tastify-patch.js kaydı her yazışta _savedAt damgalar)
  const kKey = () => 'tastify_cloud_known:' + S().handle;   // bu cihazın buluttan en son aldığı/yazdığı sürüm
  const getKnown = () => +localStorage.getItem(kKey()) || 0;
  const setKnown = (v) => { known = v; try { localStorage.setItem(kKey(), String(v)); } catch (e) {} };
  function localSavedAt() { try { const j = JSON.parse(localStorage.getItem('tastify_v2_state' + (window.TASTIFY_SCOPE || ''))); return (j && j._savedAt) || 0; } catch (e) { return 0; } }

  const prevLoad = window.loadPersistentState;
  window.loadPersistentState = async function () {
    if (!cloud()) return prevLoad.apply(this, arguments);
    known = getKnown();
    let c, failed = false;
    try {
      const at = B().stateAt ? await B().stateAt(S()) : -1;
      if (at !== -1 && at && at === known) c = { data: null, at };      // bu cihaz zaten güncel: büyük veriyi indirme (sayfa hızlı açılır)
      else c = await B().loadState(S());
    } catch (e) { failed = true; console.warn('Bulut durumu okunamadı; bu oturumda buluta yazılmayacak:', e); }
    const st = await prevLoad.apply(this, arguments);
    if (failed) return st;   // okuyamadıysak yerel veriyi bulutun üstüne yazma
    const cs = c && c.data ? (c.data._savedAt || c.at || 0) : 0;
    if (cs && cs !== known) {   // bulutta bu cihazdakinden yeni kayıt var → indir (aynı nesne üzerinde, arka plan kaydı eski veriyi geri yazmasın)
      const ns = normalizeAppState(c.data); ns._savedAt = cs;
      Object.keys(st).forEach((k) => delete st[k]); Object.assign(st, ns);
      pulling = true; try { await prevSave(st, true); } finally { pulling = false; }
      setKnown(cs); ready = true;
    } else if (c && !c.data && c.at && c.at === known) {
      ready = true;   // zaten güncel: ne indir ne yükle
    } else {
      ready = true; pending = true; setTimeout(push, 800);   // bu cihaz yeni ya da bulut boş: yerel durumu buluta yükle
    }
    return st;
  };

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pending) push(); });
  window.addEventListener('pagehide', () => { if (pending) push(); });
  window.TastifyCloudState = { push, status: () => ({ ready, pending, lastErr, }) };
})();
