/* Engelle / Raporla / Engellenenler. tastify-people.js profil başlığından decorate() ile çağrılır. */
(function () {
  'use strict';
  const B = window.TastifyBackend; if (!B || !B.blockUser) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m) => { try { showToast(m); } catch (e) { alert(m); } };
  const me = () => B.session && B.session();
  const REASONS = [['harassment', 'Taciz veya zorbalık'], ['spam', 'Spam / sahte hesap'], ['inappropriate', 'Uygunsuz içerik'], ['safety', 'Güvenlik endişesi'], ['other', 'Diğer']];
  const missing = (e) => /404|42P01|relation|schema cache|does not exist|Could not find/i.test(String(e && e.message));

  function refresh() {
    try { const P = window.TastifyPeople; if (P && P.load) P.load(true).then(() => { try { P.renderApp && P.renderApp(); } catch (e) {} try { P.renderFriends && P.renderFriends(); } catch (e) {} }); } catch (e) {}
    try { window.TastifyTaste && TastifyTaste.load && TastifyTaste.load(true); } catch (e) {}
  }
  function leaveProfile() { try { closeOverlay(); } catch (e) {} try { const P = window.TastifyPeople; P && P.setTab && P.setTab('people'); } catch (e) {} }

  function block(handle, name, after) {
    openConfirmModal('@' + handle + ' engellensin mi?', (name || handle) + ' seni ve kütüphaneni göremez, sen de onu görmezsin; arkadaşlığınız varsa kaldırılır. Engeli istediğin zaman kaldırabilirsin.', async () => {
      try { await B.blockUser(me(), handle); toast('@' + handle + ' engellendi.'); refresh(); after && after(); }
      catch (e) { toast(missing(e) ? 'Engelleme için veritabanı güncellemesi gerekli (supabase/schema.sql).' : 'Engellenemedi: ' + (e.message || e)); }
    });
  }

  function reportDialog(handle, name) {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,3,10,.75);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = `<div style="width:100%;max-width:420px;background:#161122;border:1px solid rgba(168,85,247,.4);border-radius:20px;padding:20px;color:#fff;font-family:inherit">
      <div style="font-weight:800;font-size:17px">@${esc(handle)} raporla</div>
      <div style="font-size:12px;color:#c4b5fd;margin:4px 0 12px">Raporu yalnızca yönetici görür. Karşı taraf bilgilendirilmez.</div>
      <div id="tf-rp-r">${REASONS.map(([v, t], i) => `<label style="display:flex;gap:8px;align-items:center;padding:7px 4px;font-size:14px;cursor:pointer"><input type="radio" name="tf-rp" value="${v}" ${i === 0 ? 'checked' : ''}/> ${t}</label>`).join('')}</div>
      <textarea id="tf-rp-d" maxlength="1000" rows="3" placeholder="İstersen ayrıntı yaz (isteğe bağlı)" style="width:100%;margin-top:8px;background:#0D0A14;border:1px solid rgba(168,85,247,.35);border-radius:12px;color:#fff;padding:10px;font-size:13px;resize:none"></textarea>
      <div id="tf-rp-e" style="color:#fca5a5;font-size:12px;min-height:16px;margin-top:6px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button id="tf-rp-x" type="button" style="padding:9px 16px;border-radius:12px;background:transparent;border:1px solid rgba(168,85,247,.4);color:#ddd;font-weight:700">Vazgeç</button><button id="tf-rp-ok" type="button" style="padding:9px 16px;border-radius:12px;background:#84CC16;color:#0D0A14;font-weight:800;border:0">Gönder</button></div></div>`;
    document.body.appendChild(ov);
    const q = (id) => ov.querySelector(id);
    q('#tf-rp-x').onclick = () => ov.remove();
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    q('#tf-rp-ok').onclick = async () => {
      const btn = q('#tf-rp-ok'); btn.disabled = true; q('#tf-rp-e').textContent = '';
      try {
        await B.reportUser(me(), handle, (ov.querySelector('input[name=tf-rp]:checked') || {}).value || 'other', q('#tf-rp-d').value.trim());
        ov.remove(); toast('Raporun alındı. Teşekkürler.');
      } catch (e) {
        btn.disabled = false;
        const m = String(e && e.message || e);
        q('#tf-rp-e').textContent = /409|duplicate|zaten/i.test(m) ? 'Bu kullanıcıyı bu nedenle zaten raporlamışsın.' : missing(e) ? 'Rapor için veritabanı güncellemesi gerekli (supabase/schema.sql).' : 'Gönderilemedi: ' + m;
      }
    };
  }

  /* Profil başlığındaki eylem alanına iki düğme ekler. */
  function decorate(head, p) {
    const s = me(); if (!s || !p || p.sim || p.handle === s.handle) return;
    const box = head.querySelector('#fp-actions'); if (!box || box.querySelector('[data-mod]')) return;
    const mk = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mod', '1'); b.className = 'px-3 py-2 rounded-xl text-xs font-bold border transition ' + cls; b.textContent = label; b.onclick = fn; box.appendChild(b); };
    mk('Raporla', 'border-purple-500/40 text-purple-200 hover:border-lime-400', () => reportDialog(p.handle, p.name));
    mk('Engelle', 'border-red-500/40 text-red-300 hover:bg-red-500/10', () => block(p.handle, p.name, leaveProfile));
  }

  /* Hesap menüsüne "Engellenen kullanıcılar". */
  function blockedList() {
    openOverlay('Engellenen kullanıcılar', async (body) => {
      body.innerHTML = '<div class="p-6 text-sm text-purple-300/80">Yükleniyor…</div>';
      let list = [];
      try { list = await B.listBlocks(me()); } catch (e) { body.innerHTML = '<div class="p-6 text-sm text-red-300">' + (missing(e) ? 'Engel listesi için veritabanı güncellemesi gerekli (supabase/schema.sql).' : 'Liste alınamadı.') + '</div>'; return; }
      if (!list.length) { body.innerHTML = '<div class="p-6 text-sm text-purple-300/80">Kimseyi engellemedin.</div>'; return; }
      body.innerHTML = '<div class="p-4 space-y-2">' + list.map((u) => `<div class="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#161122] border border-purple-500/25"><div class="min-w-0"><div class="font-bold text-white truncate">${esc(u.name || u.handle)}</div><div class="text-xs text-purple-300/70">@${esc(u.handle)}</div></div><button type="button" data-ub="${esc(u.handle)}" class="px-3 py-2 rounded-xl text-xs font-bold border border-lime-400/50 text-lime-300 hover:bg-lime-400/10">Engeli kaldır</button></div>`).join('') + '</div>';
      body.querySelectorAll('[data-ub]').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        try { await B.unblockUser(me(), b.dataset.ub); toast('Engel kaldırıldı.'); b.closest('div.flex').remove(); refresh(); } catch (e) { b.disabled = false; toast('Kaldırılamadı: ' + (e.message || e)); }
      }));
    });
  }
  function addMenuItem() {
    const out = document.getElementById('tf-logout'); if (!out || document.getElementById('tf-blocked-btn')) return !!out;
    const b = document.createElement('button'); b.id = 'tf-blocked-btn'; b.type = 'button';
    b.className = 'w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-purple-200 hover:bg-purple-500/10 mt-1'; b.textContent = 'Engellenen kullanıcılar';
    b.addEventListener('click', () => { const m = document.getElementById('tf-acc-menu'); m && m.classList.add('hidden'); blockedList(); });
    out.parentNode.insertBefore(b, out); return true;
  }
  document.addEventListener('DOMContentLoaded', () => { if (!me()) return; let n = 0; const t = setInterval(() => { if (addMenuItem() || ++n > 40) clearInterval(t); }, 150); });

  window.TastifyModeration = { decorate, block, reportDialog, blockedList };
})();
