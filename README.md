# Tastify — Kurulum ve Notlar

## Çalıştırma (Live Server)
1. Bu klasörü VS Code'da aç, `index.html` üzerinde sağ tık → **Open with Live Server**.
2. Uygulama giriş ekranı **göstermez**: misafir olarak gezilir. Hesap gereken bir şey (rafa ekleme, puanlama, arkadaşlar, profil, konum eşleşmesi) olunca giriş / hesap oluştur paneli açılır. Yerel modda `@spidey`, `@efe`, `@toprak` demo hesapları vardır (şifre kodda düz metin değil, tuzlu SHA-256 özeti). Hesap oluştur sekmesi yerel modda tarayıcıya, bulut modunda gerçek Supabase Auth'a hesap açar.
3. **Yerel mod** (varsayılan): hesaplar/etkinlikler tarayıcının IndexedDB'sinde durur; veri yalnızca **aynı tarayıcıda** paylaşılır.

## Bulut modu (gerçek ortak backend — Supabase)
1. supabase.com'da proje aç → SQL Editor'de `supabase/schema.sql` dosyasını çalıştır (tablolar, RLS, engelle/raporla). Şemayı daha önce çalıştırdıysan yeniden çalıştırmak güvenlidir.
2. `tastify-config.js` içine `supabaseUrl` ve `supabaseAnonKey` yaz. (Şemayı daha önce çalıştırdıysan yeni `user_states` tablosu için `supabase/schema.sql` dosyasını yeniden çalıştır.) Anahtar yalnızca **anon (public)** anahtar olmalı; service-role anahtarını asla koyma.
3. **Hesap oluştur** için Supabase › Authentication › Sign In / Providers › Email › **Confirm email** kapalı olmalı (açıksa uygulama bunu açıkça söyler).
4. Demo hesapların şifresini Dashboard › Authentication › Users'tan sen belirle (SQL'de şifre yok). CREW/PRO için schema.sql sonundaki yorumlu `update` satırını çalıştır.
5. **Raporları okumak:** Dashboard › Table Editor › `reports`. Kullanıcılar rapor ekleyebilir ama okuyamaz. Engeller `blocks` tablosundadır.
6. Public repoda `supabase/` klasörünü tutmak zorunda değilsin; şema zaten Supabase'de çalışmış olur.
> Not: Bulut modu sahte (mock) bir Supabase sunucusuna karşı test edildi (giriş, RLS reddi, tarayıcılar arası etkinlik). Gerçek Supabase projesinde henüz denenmedi (kayıt, engelle/raporla SQL ve RLS politikaları dahil).

## Anahtarlar
- TMDB anahtarı `tastify-config.js` içinde (ücretsiz). Oyun türleri/geniş oyun kataloğu için ücretsiz **RAWG** anahtarı al ve `rawgKey` alanına yaz; yoksa CheapShark yedeği kullanılır.

## Letterboxd içe aktarma
Tam geçmiş için: Letterboxd → Settings → Data → **Export your data** → ZIP'i film rafında "İçe aktar"a yükle (veya watched/ratings/diary CSV). Önizleme, tekrar tespiti ve rapor vardır.
Kullanıcı adıyla aktarım yalnızca herkese açık RSS'teki **son ~50** kaydı getirir. Tarayıcı CORS'u için isteğe bağlı `worker/letterboxd-rss-proxy.js` (Cloudflare Worker) dağıtıp URL'yi `letterboxdProxy` alanına yaz. Sayfa kazıma yapılmaz.

## PRO / 3D Kütüphane
CREW hesapları veya konsolda `localStorage.tastify_pro='1'` ile açılır (geliştirme bayrağı; gerçek yetki Supabase `profiles.pro`). 3D sahne saf CSS 3D'dir (Three.js değil); zayıf cihazlarda hafif moda geçer, 2D ızgara alternatifi vardır.

## Eşleşme, Arkadaşlar ve profiller
- **Eşleşme** sekmesi iki parçadır: *Uygulama İçi Eşleşme* (varsayılan; tür/puan/ortak içerik uyumu) ve *Konum Bazlı Eşleşme* (250 m radar). Konum kartlarında **mesafe hiçbir koşulda gösterilmez**; "Yolumun nerede kesiştiği bilgisi verilmesin" anahtarı açıkken yer ve zaman da (hem sende hem karşı tarafta) gizlenir. Tercih yayınlanan profil özetine yazılır.
- Bir profile tıklayınca tam profil açılır: biyografi, zevk uyumu, ortak içerikler/beğeniler, istatistikler, koleksiyonlar, raflar, aktiviteler, ortak keşifler.
- **Arkadaşlar** sekmesi: istek gönder/kabul/reddet/geri çek, arkadaş listesi. **3D kütüphane yalnızca arkadaşlara** açıktır (sahibi PRO ise) ve salt okunurdur.
- Bulut modunda arkadaşlık için `friendships` tablosu `supabase/schema.sql` içinde (RLS dahil). Şemayı güncel haliyle yeniden çalıştır.
- Radardaki "yakındaki kullanıcılar" hâlâ uygulamada hazır duran **simüle** havuzdur; eşleşme listesinde "DEMO PROFİL" etiketiyle görünür. Gerçek kullanıcı oldukça gerçek hesaplar öne çıkar.

## Gündemdeki içerikler (GTA VI vb.)
`tastify-curated.js` dosyası, API'lerde henüz olmayan/geç gelen güncel yapımları (örn. GTA VI) elle eklemeni sağlar. Ana sayfadaki "Popüler …" satırlarında ve "Tümünü Göster" ekranında bu liste en üstte, canlı API sonuçları altında birleşir. Kapak bulunamazsa uydurma afiş yerine tasarımlı yer tutucu çizilir; kendi kapağını `image: 'covers/gta6.jpg'` ile verebilirsin. Müzik için kaynak zinciri: Apple RSS (2 sunucu) → eski iTunes RSS → iTunes arama; hepsi başarısız olursa boş ekran yerine "Yeniden dene" gösterilir.

## Son güncelleme (yedi madde)
- **Önerilenler → Tümünü Gör:** kategori seçicili (Hepsi/Film/Dizi/Kitap/Müzik/Oyun) tam öneri ekranı.
- **Kapaklar (`tastify-covers.js`):** kırık ya da 1x1 boş kitap/oyun görselleri otomatik onarılır (Open Library, Google Books, Steam, CheapShark, iTunes, TMDB…), bulunan kapak önbelleğe alınır. Oyun kapakları için isteğe bağlı ücretsiz anahtar: **RAWG** (rawg.io/apidocs) → `tastify-config.js` içindeki `rawgKey`. Kitaplar için anahtar gerekmez.
- **Konum bazlı eşleşme:** uyum formülü büyük kütüphanelerde (1000+ içerik) düşmeyecek şekilde düzeltildi. Demo profillerin (`tastify-bots.js`) her birinde 200–300 içerik var; hepsi “DEMO PROFİL” etiketli ve gerçek hesap değildir.
- **Arkadaşlar → Kişi Ekle:** Uygulama İçi Eşleşme’de görünen herkes ad veya @kullanıcıadı ile aranabilir. Demo arkadaşlıklar yalnızca bu cihazda tutulur.
- **Profil özelleştirme (`tastify-profile.js`):** renk paleti (hazır + özel), arka plan fotoğrafı, banner ve sosyal hesaplar (yalnızca http/https ve ilgili sitenin adresi kabul edilir). Tema, profilini açan diğer kullanıcılara da görünür.
- **Alternatif afişler (`tastify-posters.js`):** puanlarken/eklerken ve detay penceresinde “Afişi Değiştir”; film/dizide TMDB afişleri, kitap/oyun/müzikte ilgili kaynakların kapakları.
- **Üst bar:** kayıt kartı, arşiv sayısı ve Yedek İndir/Yükle kaldırıldı; sağ üst düğmede profil fotoğrafı yuvarlak görünür.
- **3D kütüphane:** Ön solda, Yan sağda; “Yan” şu an pasif ve bunu söyler.

## İkinci güncelleme (altı madde)
- **Kapaksız kartlar:** başlık yazılı yer tutucu kartlar artık otomatik çözülür (oyun: Steam → CheapShark → RAWG → Wikipedia; kitap: Open Library → Google Books → Wikipedia, yazarsız yedek aramalarla). Hiçbir kaynakta yoksa yer tutucu kalır, uydurma afiş çizilmez. Yatay (kutu) oyun görselleri kırpılmadan tam gösterilir.
- **Raf görünümü:** Ön solda, 🔒 Yan sağda; Yan’a basınca “Bu özellik şu an için aktif değil.” uyarısı çıkar (3D görüntüleyicide de aynı).
- **Alternatif afiş seçici:** kartlar 2:3 oranında, büyük ve tam boy; yatay/banner görseller elenir.
- **Ana kütüphane yansıtması (`tastify-mirror.js`):** ek bir koleksiyona eklenen içerik, aynı kategoriden ana kütüphane rafına da eklenir; ana kütüphaneye eklenenler ek koleksiyonlara gitmez. Ana kütüphaneden silinen içerik kendiliğinden geri gelmez.
- **İçe aktarma:** kategoriye göre yönlendirme. Film: Letterboxd. Dizi: IMDb CSV. Kitap: Goodreads / StoryGraph CSV. Müzik: kullanıcı adıyla ListenBrainz (anahtarsız) ve Last.fm (`lastfmKey`), dosyayla Last.fm/Spotify dinleme kaydı ve playlist CSV (albümlere toplanır). Oyun: başlık sütunlu CSV/JSON.
- **Tema:** banner ve arka plan için Fotoğraf / Düz renk / Gradyan (iki renk + yön) seçeneği. Başkasından gelen renk değerleri doğrulanmadan CSS’e girmez.

## Üçüncü güncelleme
- **RAWG anahtarı** `tastify-config.js` içine eklendi: oyun kataloğu RAWG üzerinden gelir (tür filtresi açılır) ve kapak aramalarında RAWG kullanılır. Anahtar herkese açık bir ön yüz dosyasında durur; ücretsiz ve yalnızca okuma amaçlıdır, projeyi herkese açık yayınlarsan yenisini alıp değiştirebilirsin.
- **Banner / arka plan konumlandırma:** görsel seçilince açılan pencerede sürükleyerek yön, kaydırıcı ya da tekerlekle boyut ayarlanır (banner 3:1, arka plan 16:9). “Boyut / yön ayarla” düğmesi ile sonradan yeniden açılır.

## Dördüncü güncelleme
- **Oyun afişleri artık RAWG’den** (afiş seçici, kapak onarımı, katalog). Steam/CheapShark’ın bulanık ad eşleşmesi kaldırıldı: eski kod “Grand Theft Auto VI” aramasını “…Vice City” ile eşleştiriyordu (ad önek kontrolü sözcük sınırı gözetmiyordu). Oyun afiş seçicide RAWG’nin ana görseli, ek görseli ve ekran görüntüleri listelenir; yanlış oyun çıkarsa üstteki eşleşme çiplerinden doğru oyun seçilir. Önbellek anahtarları yenilendi (eski yanlış eşleşmeler silinmiş sayılır). Kaydedilmiş bir içeriğin yanlış afişi kendiliğinden değişmez; detaydan “Afişi Değiştir” ile düzeltilir.
- **Rafa eklerken afiş sorusu:** kartlardaki “+ Rafa Ekle” önce “Bu afişle ekle / Afişi değiştir / Vazgeç” sorar. Ekleme formunda geniş “Afişi Değiştir” düğmesi ve her arama sonucunda “Başka afişler” bağlantısı var; arama sonuçlarındaki afişler büyütüldü.
- **Demo profillerde kapaklar:** boş görsel adresli kartlar (ekrandaki ve yakınındakiler) otomatik çözülür.

## Bilinen sınırlar
- Radar hâlâ özgün simüle yakın kullanıcılarla çalışır.
- Arka kapak görselleri otomatik çekilmez: meta veriden tasarlanır ya da kullanıcı kendi görselini yükler.
- IGDB uygulanmadı.

## Beşinci güncelleme
- **Öneriler**: veri gelmeden “Öneriler hazırlanıyor…” iskeleti görünür, eski statik liste artık hiç çıkmaz. Demo profiller (DEMO etiketiyle) de aday havuzuna girer; ana sayfada 24, “Tümünü Gör”de 120’ye kadar öneri.
- **Yenilemede sayfa korunur**: aktif sayfa URL’deki `#profile`, `#friends` vb. ile tutulur.
- **5 sabit liste**: İzlenecek Filmler, İzlenecek Diziler, Okunacaklar, Dinlenecekler, Oynanacaklar. Silinemez; eski tek “İzlenecekler” listesi otomatik film/dizi olarak bölünür, aynı içerik tek kalır.
- **Letterboxd izleme listesi** yalnızca bu listelere gider (rafa asla eklenmez). Her başlık önce film, bulunamazsa dizi olarak aranır; TMDB erişimi yoksa film sayılır.
- **Tümünü Göster** (`tastify-viewall.js`): her rafta, her listede ve “Tüm Kütüphane” için; ada, süreye, genel puana, kendi puana, yapım yılına, son eklenene göre sıralama + yön + arama. Süre/genel puan/yıl eksikse ilk kullanımda TMDB / OpenLibrary / RAWG’den bir kez tamamlanıp kaydedilir. Süre sıralaması kategoriler karışık olduğunda kategori kategori yapılır (film/oyun dakika, kitap sayfa). Müzikte süre kaynağı olmadığı için süreyi bilinmeyenler sonda kalır.

## Altıncı güncelleme
- **Letterboxd sayıları düzeltildi**: kayıtlar artık başlık+yıl ile birleşiyor (günlük/yorum satırlarının URI’ı filme değil kayda aittir; bu yüzden aynı film tekrar sayılıp 796 → 1100+ oluyordu). Rafa yalnızca izlenmiş filmler (watched/ratings/diary/reviews) girer; izlenmemiş beğeniler (likes) girmez, izleme listesi sabit listelere gider.
- **Günlük (diary)**: `diary.csv` kayıtları rafa değil profil kartındaki “📖 Günlük” sekmesine gider (ay ay, tarih/puan/tekrar/yorum/etiket; yıl, puan, tekrar ve yorum filtresi, arama).
- **Eski hatalı aktarım temizliği**: içe aktarma ekranında, önceki aktarımdan kalan fazla/yinelenen filmler için onaylı bir temizlik kutusu çıkar (elle eklenenlere dokunulmaz).
- **Tümünü Göster hızlandı**: ilk 72 içerik çizilir, kaydırdıkça devamı gelir; kütüphane taraması bir kez yapılır. Filtreler: tür, dönem, kendi puanım (≥ / puan vermediklerim), favoriler, kategori, arama. “Tüm Kütüphane” düğmesi profil kartındaki sekme satırına taşındı.
- **Ana sayfa popülerleri**: eski sabit liste hiçbir zaman çizilmez; canlı (kendi API) liste gelene kadar iskelet gösterilir, son başarılı liste 12 saat tarayıcıda saklanıp yenilemede anında gösterilir.

## Yedinci güncelleme
- **“+ Rafa Ekle” artık doğrudan eklemez**: kart, öneri, arama, liste, gündem satırlarının hepsinde puan / yorum / kalp / afişi değiştir sekmeli düzenleme penceresi ad ve afişle dolu açılır; “Rafa Yerleştir” deyince eklenir, vazgeçince eklenmez. Aynı ad rafta varsa uyarır. (Eski “bu afişle mi eklensin?” sorusu kaldırıldı; afiş değiştirme pencerede.)
- **En yeni başta**: elle ya da karttan eklenenler rafın başına girer. Letterboxd aktarımında izlenme tarihi en yeni olan en öne gelir. Güncelleme sonrası ilk açılışta mevcut raflar bir kereliğine tarihe göre (yeni → eski) sıralanır; sonraki elle sürükle-bırak sıran korunur.
- **Koleksiyona özel tasarım**: Özelleştir penceresinde “Yalnızca bu koleksiyon / Tüm profil” seçimi. Ana olmayan koleksiyonda varsayılan “yalnızca bu koleksiyon”. Özel tasarımı olmayan koleksiyonlar profil tasarımını kullanır. Diğer koleksiyonlar ve ana kütüphane etkilenmez. Sosyal bağlantılar tüm profil için ortaktır. Başkalarının gördüğü genel profil tasarımı ana (profil) tasarımdır.

## Sekizinci güncelleme
- **Sayımlar**: profil sayıları yalnızca ana kütüphaneden hesaplanır. Ek koleksiyonlarda (ör. Spider-Man) mirror kuralından önce eklenmiş içerikler ilk açılışta bir kereliğine ana kütüphaneye de eklenir (aynı adlı olanlar atlanır), böylece raf ve profil sayısı tutar.
- **Günlük**: Film / Dizi / Kitap / Müzik / Oyun sekmeleri. Filmlerde Letterboxd günlüğü (varsa), diğer kategorilerde ana kütüphanedeki içerikler izlenme/okunma tarihiyle (yoksa eklenme tarihiyle, “eklendi:” etiketli) listelenir.
- **Afiş seçici**: yıl biliniyorsa kayıtlı (yanlış olabilen) kimlik yerine yıla en yakın eşleşme kullanılır; 2 sayfa + yıl filtreli arama birleştirilir, eşleşme çipleri yıla göre sıralı (16’ya kadar); seçicide kendi başlık/yıl arama kutusu. TMDB aramasında yıl tutmazsa ±1 yıl denenir.
- **İzleme listesi**: Letterboxd’a eklenme tarihine göre en son eklenen en başta; listeye elle eklenenler de başa girer. Mevcut listeler bir kereliğine ters çevrilir.
- **Yeni Kategori Ekle** düğmesi dolgulu (tema değişince okunur).
- **Raf renkleri**: Özelleştir → “Raf rengi” (tüm raflar; profil ya da koleksiyon kapsamı) ve rafı düzenle penceresinde “Bu rafa özel renk”. Rafa özel renk temadakinin önüne geçer; açık renklerde yazılar otomatik koyulaşır.

## Dokuzuncu güncelleme
- **İçerik sayfası** (`tastify-content.js`): film, dizi, kitap, müzik ve oyunların her biri için kendi sayfası. Banner/afiş, künye (yönetmen, yazar, sanatçı, geliştirici), özet, oyuncu / parça listesi / ekran görüntüleri, dış kaynaktaki genel puan (TMDB, Open Library, RAWG), Tastify topluluğundaki puan dağılımı, kütüphanesinde tutanlar ve yorumlar. Kaynağı sayfada yazar.
- **Kartlara basınca** (kapak, öneri, popüler, gündem, liste, arama sonucu, günlük kaydı, Tümünü Göster) içerik sayfası açılır. Detay penceresinde “İçerik Sayfası” düğmesi de var.
- **Kaldırıldı**: “Rafa Ekle”, “Hızlı Ekle”, “Puanla”. “☰ Liste” her yerde duruyor.
- **Sayfadan işlem**: puan, yorum, beğeni ya da “Kütüphaneme ekle” içeriği ana kütüphanedeki ilgili rafa koyar (hangi koleksiyon açık olursa olsun). Aynı içerik ikinci kez eklenmez.
- **Günlük** artık yalnızca bilinçli kayıtları gösterir: Letterboxd diary.csv + içerik sayfasında “Günlüğe kaydet” (tarih, tekrar). Her kayıt bir kategoriye bağlıdır, ✕ ile silinir, tıklanınca içerik sayfası açılır. Önceki sürümde raftan türetilen kayıtlar artık günlükte görünmez.
- **Yorumlar herkese açık**: kütüphane özetine yorumun ilk 400 karakteri eklendi; başkalarının sayfasında görünür. Demo profiller etiketli (DEMO) ve yorum üretmez.
- Test: `tests/t21.js`.

## Onuncu güncelleme
- **Puan 1–100**: içerik sayfasında yıldız yok; kaydırıcı + sayı kutusu. Günlük ve topluluk puanları da /100 gösterilir.
- **Günlüğe kaydet** artık “film düzenle” penceresini açar (puan, yorum, beğeni) ve içinde “Günlüğe de ekle” + tarih + tekrar bölümü vardır. Ayrı bir mini form yok.
- **Hız**: topluluk verisi ayrı yüklenir, ayrıntıyı beklemez; kayıtlı açıklama/türler anında görünür; TMDB TR/EN istekleri paralel; zaman aşımı 6 sn; önbellek anahtarı yenilendi (eski hatalı kayıtlar silinmiş olur).
- **Doğru veri**: albümde sanatçı + ad, kitapta yazar + ad, film/dizide ad + yıl, oyunda ad birebir doğrulanır. Eşleşme yoksa başka içeriğin verisi gösterilmez; sayfa “doğrulanamadı” der (ör. Kanye West “Bully” ↔ Shawn Lee soundtrack karışmaz).

- **Arama sekmesi**: yalnızca 5 ana kategori (Film, Dizi, Kitap, Müzik, Oyun); raflara eklenen özel kategoriler (ör. Soundtrack) artık arama sekmelerinde çıkmaz.
- **Oyun araması**: önce RAWG (gerçek kapak, yıl, platform); görseli olmayan ve “başlık yazılı” yer tutucu kartlar kaldırıldı.

## On birinci güncelleme
- **“Selam” kaldırıldı**: eşleşme kartlarında, tam profilde, ana sayfa eşleşmelerinde ve konum radarında.
- **Eşleşme akışı**: kartlarda “Profili İncele” (radar kartında “Ortak Zevkten Sohbet Başlat” yerine). Profilde **Eşleşmeyi onayla ve karşı tarafı bekle** (mor) ve **Eşleşmeyi reddet** (kırmızı) düğmeleri çıkar. Onay → “karşı taraf bekleniyor” durumu (geri alınabilir); ret → kişi eşleşme/radar listelerinden kalkar. Kararlar `appState.matchDecisions` içinde saklanır. Not: şu an karşı tarafa giden bir bildirim/çift taraflı onay altyapısı yoktur; durum yalnızca sende görünür (demo profiller yanıt vermez).
- **Ana sayfa arkadaş etkinlikleri** tek satır; fazlası başlıktaki **Tümünü Gör →** ile açılan sekmede (60 etkinliğe kadar).
- Test: `tests/t23.js`.
- **Eşleşme profilinde “Arkadaş Ekle” yok** (konum ve uygulama içi eşleşme): yalnızca onayla / reddet. Arkadaş ekleme, Arkadaşlar sekmesi ve normal profillerde duruyor.
- **Uygulama içi eşleşme kartı**: “Profili İncele” düğmesi konum kartındaki gibi geniş yeşil düğme.

- **Listeler profil kartındaki sekme satırında**: “☰ Listeler (sayı)” düğmesi (Koleksiyonlar • Listeler • Günlük • Tüm Kütüphane). Ana kütüphane sayfasında Listelerim kartı artık yok; sekme aynı kartı pencerede açar. Test: `tests/t24.js`.

- **Raf açıklaması gerçekten isteğe bağlı**: varsayılan yazılar (“Plak (LP) Albüm”, “DVD / Blu-ray Sırtı” vb.) artık otomatik girilmez; eski sürümlerin kaydettiği varsayılanlar da gizlenir. Boş açıklama başlıkta satır olarak görünmez. Test: `tests/t25.js`.


## On ikinci güncelleme — hesaplar cihazlar arası aynı (Bulut senkronu)
- Önceden Bulut modunda bile kütüphane/profil yalnızca o tarayıcıda duruyordu, buluta sadece özet gidiyordu. Artık `tastify-cloudstate.js` hesabın **tüm durumunu** (raflar, koleksiyonlar, profil, temalar, günlük, listeler) Supabase `user_states` tablosuna yazar (her kayıttan ~2 sn sonra) ve girişte buluttaki daha yeni sürümü indirir.
- Yerel demo modunda (Supabase bilgisi boş) hiçbir şey değişmez; cihazlar arası paylaşım olmaz.
- Çakışma: iki cihazda aynı anda düzenleme birleştirilmez. Başka cihaz daha yeni bir şey yazdıysa bu cihaz buluta yazmaz, uyarı çıkar; sayfayı yenileyince bulut sürümü gelir.
- Gerçek Supabase projesinde henüz denenmedi (mock sunucuyla t26 geçti).

## On üçüncü güncelleme — Profilde GIF banner / arka plan
- Banner ve arka plan için GIF yüklenebilir. GIF, JPEG'e çevrilmeden olduğu gibi kaydedilir (hareket korunur); kırpma/konumlama GIF'te yoktur.
- Sınır: GIF en fazla 6 MB. 3 MB sınırı herkese açık profilde de geçerlidir.
- Bulut senkron sınırı 8 MB'tan 14 MB'a çıkarıldı. Test: tests/t27.js

## On dördüncü güncelleme — Koleksiyona özel profil fotoğrafı, arkadaşta koleksiyon tasarımı
- Özelleştir → "Yalnızca bu koleksiyon" seçiliyken o koleksiyona özel profil fotoğrafı seçilebilir; koleksiyon değişince fotoğraf da değişir.
- Arkadaşın profilinde koleksiyona basınca onun banner/arka plan/renk tasarımı, profil fotoğrafı, raf adları ve raf renkleri görünür. Testler: t30, t31.
- Profil fotoğraflarında GIF kaldırıldı (hız): yüklenen GIF tek kare görsele çevrilir, eski GIF fotoğraflar ilk girişte otomatik çevrilir. Banner/arka plan GIF'leri duruyor.
- Arkadaş profilinde raflar kendi profildeki raf tasarımıyla (bölüm kartı, kapaklar, raf çizgisi, raf rengi) çizilir; kapağa basınca içerik sayfası açılır.
- Hız: arkadaş/eşleşme yenilemesi 60 sn, akış 45 sn, bulut yazımı 5 sn aralığa çıkarıldı.
