/* Tastify backend katmanı: kimlik doğrulama + etkinlik akışı + herkese açık kütüphane özeti.
   İki mod: 'cloud' (Supabase REST + GoTrue) ve 'local' (demo; IndexedDB, aynı tarayıcı). */
(function () {
  'use strict';
  const CFG = window.TASTIFY_CONFIG || {};
  const SESSION_KEY = 'tastify_session_v1';
  const DEMO = [
    { handle: 'spidey', name: 'Kaan Alp', crew: true, bio: 'with great power comes great responsibility • Sinema, kitap, oyun ve albüm arşivimi raflarda yaşatıyorum.' },
    { handle: 'efe', name: 'İsmail Efe', crew: true, bio: 'Sinema ve bilim kurgu romanları.' },
    { handle: 'toprak', name: 'Toprak Ay', crew: true, bio: 'Plak biriktiriyorum, albüm dinlemeden uyumam.' }
  ];
  // Yerel demo: yalnızca tuzlu SHA-256 özetleri saklanır (düz şifre kodda yok). Üretimde Supabase kullan.
  const DEMO_HASH = {
    spidey: '2ebdcfba386cdf2d5a9a3245816aa9edaf935da200fbedc75e7d702b9ad339fe',
    efe: '7defb124205d9bef26156e898f8f98de7dc9bc74d945e3bc57010bc705660a04',
    toprak: '4baa2b51e8c59598f28e2b7c41f1692836322d1f3a65eba69d45ac5c480dd62d'
  };

  function sha256Fallback(str) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes = Array.from(unescape(encodeURIComponent(str))).map((c) => c.charCodeAt(0));
    const l = bytes.length * 8; bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) w[i] = (bytes[o+4*i]<<24)|(bytes[o+4*i+1]<<16)|(bytes[o+4*i+2]<<8)|bytes[o+4*i+3];
      for (let i = 16; i < 64; i++) { const s0 = rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3), s1 = rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10); w[i] = (w[i-16]+s0+w[i-7]+s1)|0; }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e,6)^rr(e,11)^rr(e,25), ch = (e&f)^(~e&g), t1 = (h+S1+ch+K[i]+w[i])|0;
        const S0 = rr(a,2)^rr(a,13)^rr(a,22), mj = (a&b)^(a&c)^(b&c), t2 = (S0+mj)|0;
        h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function sha256(str) {
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    return sha256Fallback(str);
  }

  /* ---- Oturum (eşzamanlı okunur; sayfa yüklenmeden kapı için gerekli) ---- */
  function readSession() {
    try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return s && s.handle ? s : null; } catch (e) { return null; }
  }
  const sess = readSession();
  window.TASTIFY_SESSION = sess;
  // spidey = mevcut kullanıcı: eski anahtarlar korunur (veri kaybı yok). Diğerleri ayrı alan.
  window.TASTIFY_SCOPE = sess && sess.handle !== 'spidey' ? '__' + sess.handle : '';

  /* ---- Yerel demo (IndexedDB) ---- */
  const idb = { db: null };
  function openLocal() {
    if (idb.db) return Promise.resolve(idb.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('TastifyDemoBackend', 1);
      r.onupgradeneeded = () => { const d = r.result; ['kv', 'activities', 'libs'].forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
      r.onsuccess = () => { idb.db = r.result; res(idb.db); };
      r.onerror = () => rej(r.error);
    });
  }
  async function lget(store, key) { const d = await openLocal(); return new Promise((res) => { const q = d.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); }
  async function lput(store, key, val) { const d = await openLocal(); return new Promise((res) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(val, key); t.oncomplete = () => res(true); t.onerror = () => res(false); }); }
  async function lall(store) { const d = await openLocal(); return new Promise((res) => { const out = []; const q = d.transaction(store).objectStore(store).openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out.push(c.value); c.continue(); } else res(out); }; q.onerror = () => res(out); }); }

  const Local = {
    mode: 'local',
    async login(handle, password) {
      handle = String(handle || '').trim().replace(/^@/, '').toLowerCase();
      const acc = DEMO.find((a) => a.handle === handle);
      const h = await sha256('tastify-demo-v1:' + handle + ':' + password);
      if (!acc || DEMO_HASH[handle] !== h) throw new Error('Kullanıcı adı veya şifre hatalı.');
      return { handle: acc.handle, name: acc.name, crew: acc.crew, mode: 'local' };
    },
    async listUsers() {
      const out = [];
      for (const a of DEMO) {
        const p = await lget('kv', 'profile:' + a.handle);
        out.push({ handle: a.handle, name: (p && p.name) || a.name, avatar: (p && p.avatar) || '', bio: (p && p.bio) || a.bio, crew: a.crew });
      }
      return out;
    },
    async saveProfile(s, p) { await lput('kv', 'profile:' + s.handle, p); },
    async pushActivity(s, act) { const id = Date.now() + '-' + Math.random().toString(36).slice(2, 7); await lput('activities', id, Object.assign({ id, handle: s.handle, at: Date.now() }, act)); },
    async listActivities(limit) { const all = await lall('activities'); all.sort((a, b) => b.at - a.at); return all.slice(0, limit || 60); },
    async publishLibrary(s, lib) { await lput('libs', s.handle, { handle: s.handle, at: Date.now(), lib }); },
    async listLibraries() { return lall('libs'); },
    /* Arkadaşlık: {a: isteği gönderen, b: alan, status: 'pending'|'accepted', at} */
    async listFriendships(s) { const all = (await lget('kv', 'friendships')) || []; return all.filter((f) => f.a === s.handle || f.b === s.handle); },
    async requestFriend(s, other) {
      other = String(other).replace(/^@/, '');
      if (other === s.handle) throw new Error('Kendine istek gönderemezsin.');
      const all = (await lget('kv', 'friendships')) || [];
      const rev = all.find((f) => f.a === other && f.b === s.handle);
      if (rev) { rev.status = 'accepted'; await lput('kv', 'friendships', all); return 'accepted'; }
      if (all.some((f) => f.a === s.handle && f.b === other)) return 'pending';
      all.push({ a: s.handle, b: other, status: 'pending', at: Date.now() }); await lput('kv', 'friendships', all); return 'pending';
    },
    async respondFriend(s, requester, accept) {
      requester = String(requester).replace(/^@/, '');
      let all = (await lget('kv', 'friendships')) || [];
      const f = all.find((x) => x.a === requester && x.b === s.handle && x.status === 'pending'); if (!f) return;
      if (accept) f.status = 'accepted'; else all = all.filter((x) => x !== f);
      await lput('kv', 'friendships', all);
    },
    async removeFriend(s, other) {
      other = String(other).replace(/^@/, '');
      const all = (await lget('kv', 'friendships')) || [];
      await lput('kv', 'friendships', all.filter((f) => !((f.a === s.handle && f.b === other) || (f.a === other && f.b === s.handle))));
    }
  };

  /* ---- Supabase (gerçek backend) ---- */
  function sb() {
    const url = CFG.supabaseUrl.replace(/\/$/, ''), key = CFG.supabaseAnonKey;
    const tok = () => (readSession() || {}).token || key;
    const AVC = {}, LBC = {};   // avatar / herkese açık özet önbelleği (yenileme başına büyük indirmeyi önler)
    const hdr = (extra) => Object.assign({ apikey: key, Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' }, extra || {});
    let refreshing = null;
    const fresh = async () => { // jeton süresi dolmak üzereyse refresh_token ile yenile
      const cur = readSession(); if (!cur || !cur.refresh || !cur.exp || cur.exp - Date.now() > 90000) return;
      refreshing = refreshing || (async () => {
        try {
          const r = await fetch(url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: cur.refresh }) });
          if (!r.ok) throw new Error('refresh');
          const j = await r.json();
          localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign({}, cur, { token: j.access_token, refresh: j.refresh_token || cur.refresh, exp: Date.now() + (j.expires_in || 3600) * 1000 })));
        } catch (e) { localStorage.removeItem(SESSION_KEY); location.reload(); } finally { refreshing = null; }
      })();
      await refreshing;
    };
    const rest = async (path, opt) => { await fresh(); opt = Object.assign({}, opt); if (!opt.keepAuth) opt.headers = Object.assign({}, opt.headers, { Authorization: 'Bearer ' + tok() }); const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000); let r; try { r = await fetch(url + '/rest/v1/' + path, Object.assign(opt, { signal: ac.signal })); } catch (e) { throw new Error(e && e.name === 'AbortError' ? 'Sunucu 30 sn içinde yanıt vermedi' : (e && e.message) || 'Ağ hatası'); } finally { clearTimeout(to); } if (!r.ok) throw new Error('Sunucu hatası ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null; };
    return {
      mode: 'cloud',
      async login(handle, password) {
        handle = String(handle || '').trim().replace(/^@/, '').toLowerCase();
        const r = await fetch(url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: handle + '@tastify.app', password }) });
        if (!r.ok) { let m = ''; try { const e = await r.json(); m = e.error_description || e.msg || e.message || ''; } catch (e) {} throw new Error(r.status === 400 ? 'Kullanıcı adı veya şifre hatalı.' : 'Giriş sunucusu hata verdi (' + r.status + ')' + (m ? ': ' + m : '')); }
        const j = await r.json();
        const prof = await rest('profiles?select=*&handle=eq.' + encodeURIComponent(handle), { keepAuth: true, headers: hdr({ Authorization: 'Bearer ' + j.access_token }) });
        const p = (prof && prof[0]) || {};
        return { handle, name: p.name || handle, crew: !!p.crew, token: j.access_token, refresh: j.refresh_token, uid: j.user && j.user.id, exp: Date.now() + (j.expires_in || 3600) * 1000, mode: 'cloud' };
      },
      /* Hesabın tüm kütüphane/profil durumu (cihazlar arası senkron) — tablo: user_states, RLS: yalnızca sahibi */
      async loadState(s) { const rows = (await rest('user_states?select=data,updated_at&user_id=eq.' + encodeURIComponent(s.uid), { headers: hdr() })) || []; return rows[0] ? { data: rows[0].data, at: Date.parse(rows[0].updated_at) } : null; },
      async stateAt(s) { const rows = (await rest('user_states?select=updated_at&user_id=eq.' + encodeURIComponent(s.uid), { headers: hdr() })) || []; return rows[0] ? Date.parse(rows[0].updated_at) : 0; },   // yalnızca sürüm zamanı (büyük veriyi indirmeden)
      async saveState(s, data, at) { await rest('user_states', { method: 'POST', headers: hdr({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ user_id: s.uid, data, updated_at: new Date(at).toISOString() }) }); },
      // Profil fotoğrafları (GIF olabilir) büyüktür: ilk seferde indirilir, sonraki yenilemelerde yalnızca yeni kişilerinki; sayfa yenilenince tazelenir.
      async listUsers() {
        const light = (await rest('profiles?select=handle,name,bio,crew', { headers: hdr() })) || [];
        const miss = light.filter((u) => !(u.handle in AVC)).map((u) => u.handle);
        if (miss.length) { const rows = (await rest('profiles?select=handle,avatar&handle=in.(' + miss.map(encodeURIComponent).join(',') + ')', { headers: hdr() })) || []; rows.forEach((r) => { AVC[r.handle] = r.avatar || ''; }); miss.forEach((h) => { if (!(h in AVC)) AVC[h] = ''; }); }
        return light.map((u) => Object.assign({}, u, { avatar: AVC[u.handle] || '' }));
      },
      async saveProfile(s, p) { await rest('profiles?handle=eq.' + s.handle, { method: 'PATCH', headers: hdr({ Prefer: 'return=minimal' }), body: JSON.stringify({ name: p.name, avatar: p.avatar, bio: p.bio }) }); },
      async pushActivity(s, act) { await rest('activities', { method: 'POST', headers: hdr({ Prefer: 'return=minimal' }), body: JSON.stringify({ user_id: s.uid, handle: s.handle, data: act }) }); },
      async listActivities(limit) { const rows = (await rest('activities?select=id,handle,data,created_at&order=created_at.desc&limit=' + (limit || 60), { headers: hdr() })) || []; return rows.map((r) => Object.assign({ id: r.id, handle: r.handle, at: Date.parse(r.created_at) }, r.data)); },
      async publishLibrary(s, lib) { await rest('public_libraries', { method: 'POST', headers: hdr({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ user_id: s.uid, handle: s.handle, data: lib, updated_at: new Date().toISOString() }) }); },
      // Herkese açık özetler büyüktür: önce yalnızca sürüm zamanları alınır, sadece değişenler indirilir.
      async listLibraries() {
        const meta = (await rest('public_libraries?select=handle,updated_at', { headers: hdr() })) || [];
        const need = meta.filter((m) => !LBC[m.handle] || LBC[m.handle].u !== m.updated_at).map((m) => m.handle);
        if (need.length) { const rows = (await rest('public_libraries?select=handle,data,updated_at&handle=in.(' + need.map(encodeURIComponent).join(',') + ')', { headers: hdr() })) || []; rows.forEach((r) => { LBC[r.handle] = { u: r.updated_at, lib: r.data }; }); }
        return meta.filter((m) => LBC[m.handle]).map((m) => ({ handle: m.handle, at: Date.parse(m.updated_at), lib: LBC[m.handle].lib }));
      },
      /* Arkadaşlık (tablo: friendships requester/addressee/status). RLS: yalnızca taraflar okur/yazar. */
      async listFriendships(s) { const h = encodeURIComponent(s.handle); const rows = (await rest('friendships?select=requester,addressee,status,created_at&or=(requester.eq.' + h + ',addressee.eq.' + h + ')', { headers: hdr() })) || []; return rows.map((r) => ({ a: r.requester, b: r.addressee, status: r.status, at: Date.parse(r.created_at) })); },
      async requestFriend(s, other) {
        other = String(other).replace(/^@/, ''); if (other === s.handle) throw new Error('Kendine istek gönderemezsin.');
        const cur = await this.listFriendships(s);
        if (cur.find((f) => f.a === other && f.b === s.handle)) { await this.respondFriend(s, other, true); return 'accepted'; }
        if (cur.find((f) => f.a === s.handle && f.b === other)) return 'pending';
        await rest('friendships', { method: 'POST', headers: hdr({ Prefer: 'return=minimal' }), body: JSON.stringify({ requester: s.handle, addressee: other, status: 'pending' }) }); return 'pending';
      },
      async respondFriend(s, requester, accept) {
        const r = encodeURIComponent(String(requester).replace(/^@/, '')), me = encodeURIComponent(s.handle);
        if (accept) await rest('friendships?requester=eq.' + r + '&addressee=eq.' + me, { method: 'PATCH', headers: hdr({ Prefer: 'return=minimal' }), body: JSON.stringify({ status: 'accepted' }) });
        else await rest('friendships?requester=eq.' + r + '&addressee=eq.' + me, { method: 'DELETE', headers: hdr({ Prefer: 'return=minimal' }) });
      },
      async removeFriend(s, other) {
        const o = encodeURIComponent(String(other).replace(/^@/, '')), me = encodeURIComponent(s.handle);
        await rest('friendships?or=(and(requester.eq.' + me + ',addressee.eq.' + o + '),and(requester.eq.' + o + ',addressee.eq.' + me + '))', { method: 'DELETE', headers: hdr({ Prefer: 'return=minimal' }) });
      }
    };
  }

  const impl = CFG.supabaseUrl && CFG.supabaseAnonKey ? sb() : Local;
  window.TastifyBackend = Object.assign({ DEMO, SESSION_KEY }, impl, {
    session: readSession,
    async signIn(handle, password) {
      const s = await impl.login(handle, password);
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      return s;
    },
    signOut() { localStorage.removeItem(SESSION_KEY); }
  });
})();
