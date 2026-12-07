/* Tastify yapılandırması.
   Bulut modu (gerçek backend) için Supabase bilgilerini doldur (README.md'ye bak).
   Boş bırakılırsa "yerel demo" modu çalışır (aynı tarayıcıdaki sekmeler arası paylaşım). */
window.TASTIFY_CONFIG = {
  supabaseUrl: 'https://emnutetoibmgfwypvbqu.supabase.co/rest/v1/',          // örn. https://abcd1234.supabase.co
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVtbnV0ZXRvaWJtZ2Z3eXB2YnF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NjkzOTUsImV4cCI6MjExMjI0NTM5NX0.8CtV2OitJ_YiC3QiKQUGFAdag8Y9P1UN90ODyhB0e2Y',      // "anon public" anahtar (herkese açıktır, RLS ile korunur)
  letterboxdProxy: '',      // Cloudflare Worker adresi, örn. https://tastify-lb.kullanici.workers.dev
  tmdbKey: 'a7631aba2c274ecfaee0b1bc2fe10632',
  lastfmKey: '',           // isteğe bağlı: Last.fm kullanıcı adından müzik aktarımı için ücretsiz anahtar (last.fm/api)
  rawgKey: 'a7f5d422343c45bf8eb0752ad90ef038'   // RAWG (oyun kapakları için ücretsiz anahtar)
};
