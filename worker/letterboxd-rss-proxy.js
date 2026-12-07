/* Tastify – Letterboxd herkese açık RSS yardımcısı (Cloudflare Worker).
   Tarayıcılar Letterboxd'a CORS yüzünden doğrudan ulaşamaz; bu Worker YALNIZCA resmî, herkese açık
   RSS akışını (https://letterboxd.com/<kullanıcı>/rss/) alıp CORS başlığıyla iletir.
   - Erişim engellerini/Cloudflare korumalarını aşmaya çalışmaz; engel gelirse hatayı olduğu gibi döndürür.
   - Sayfa kazıma (scraping) YAPMAZ. Tüm arşiv için Letterboxd'un resmî "Export your data" ZIP'i kullanılır.
   Kurulum: wrangler deploy → URL'yi tastify-config.js içindeki letterboxdProxy alanına yaz. */
const ALLOW_ORIGINS = ['*']; // üretimde kendi alan adınla sınırla: ['https://tastify.example']
const cors = (req) => ({ 'access-control-allow-origin': ALLOW_ORIGINS.includes('*') ? '*' : (ALLOW_ORIGINS.includes(req.headers.get('origin')) ? req.headers.get('origin') : ALLOW_ORIGINS[0]), 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '86400' });

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    const user = (url.searchParams.get('u') || '').trim();
    if (!/^[A-Za-z0-9_]{2,40}$/.test(user)) return new Response('geçersiz kullanıcı adı', { status: 400, headers: cors(req) });
    if (url.pathname !== '/api/rss') return new Response('yok', { status: 404, headers: cors(req) });
    const r = await fetch(`https://letterboxd.com/${user}/rss/`, { headers: { 'user-agent': 'TastifyImport/1.0 (+kullanıcı onaylı içe aktarım)', accept: 'application/rss+xml,application/xml' }, cf: { cacheTtl: 300, cacheEverything: true } });
    if (r.status === 404) return new Response('profil yok', { status: 404, headers: cors(req) });
    if (!r.ok) return new Response('Letterboxd ' + r.status, { status: 502, headers: cors(req) });
    return new Response(await r.text(), { status: 200, headers: Object.assign({ 'content-type': 'application/xml; charset=utf-8' }, cors(req)) });
  }
};
