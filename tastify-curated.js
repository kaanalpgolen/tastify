/* Tastify – kürasyonlu "gündemdeki" içerikler (elle güncellenebilir).
   Neden var? Harici API'ler (TMDB, Apple, CheapShark, Open Library) çok yeni çıkan ya da geç indekslenen yapımları
   (örn. GTA VI) bazen içermez. Bu liste, "Popülerler" bölümünde ve "Tümünü Göster" ekranında API sonuçlarının
   ÜSTÜNE eklenir; aynı başlık API'den de gelirse tek kez gösterilir.

   Alanlar:  title (zorunlu) · subtitle · year · artist (müzik/kitap yazarı) · note (kart etiketi)
             image (isteğe bağlı: kendi kapak dosyan, örn. 'covers/gta6.jpg' ya da https url)
   Kapak yoksa çalışma zamanında TMDB / Open Library / iTunes / Steam'den aranır; bulunamazsa kategoriye uygun
   tasarımlı bir yer tutucu çizilir (sahte afiş UYDURULMAZ).

   Kaynaklar (7 Aralık 2026 itibarıyla web taraması): Rockstar/Take-Two açıklamaları (GTA VI: 19 Kasım 2026, PS5 ve
   Xbox Series X|S), The Numbers günlük gişe (1–2 Aralık 2026), Netflix Tudum 2026 en çok izlenenler, Billboard 200
   (2026), VGChartz/Valve Steam haftalık satışlar (Kasım 2026), NYT çok satanlar (Ekim 2026). */
window.TASTIFY_CURATED = {
  asOf: '2026-12-07',
  movies: [
    { title: 'The Hunger Games: Sunrise on the Reaping', year: 2026, note: 'Gişe lideri' },
    { title: 'Focker In-Law', year: 2026 },
    { title: 'Ebenezer', year: 2026 },
    { title: 'Hexed', year: 2026, subtitle: 'Disney animasyonu' },
    { title: 'I Play Rocky', year: 2026 },
    { title: 'Hershey', year: 2026 },
    { title: 'The Further Mis-Adventures of Cliff Booth', year: 2026 },
    { title: 'The Cat in the Hat', year: 2026 },
    { title: 'Wildwood', year: 2026 },
    { title: 'Avatar: Fire and Ash', year: 2025 },
    { title: 'Zootopia 2', year: 2025 }
  ],
  series: [
    { title: 'His & Hers', year: 2026, note: '2026’nın en çok izlenen Netflix dizisi' },
    { title: 'Stranger Things', year: 2016, note: 'Final sezonu' },
    { title: 'Run Away', year: 2026 },
    { title: 'One Piece', year: 2023, note: '2. sezon' },
    { title: 'The Night Agent', year: 2023, note: '3. sezon' },
    { title: 'Man on Fire', year: 2026 }
  ],
  comics: [
    { title: 'Threshing Day', artist: 'Rebecca Yarros', note: 'Çok satanlar' },
    { title: 'The Witch', artist: 'Freida McFadden' },
    { title: 'Other Worlds Than These', artist: 'Stephen King' },
    { title: 'Victorious', artist: 'V. E. Schwab' },
    { title: 'The Eye of the Bedlam Bride', artist: 'Matt Dinniman' },
    { title: 'Mad Mabel', artist: 'Sally Hepworth' },
    { title: 'Theo of Golden', artist: 'Allen Levi' },
    { title: 'Whistler', artist: 'Ann Patchett' },
    { title: 'Yesteryear', artist: 'Caro Claire Burke' },
    { title: 'The Calamity Club', artist: 'Kathryn Stockett' }
  ],
  music: [
    { title: 'ARIRANG', artist: 'BTS', note: 'Billboard 200 zirvesi' },
    { title: 'Bully', artist: 'Ye' },
    { title: 'Hades', artist: 'Melanie Martinez' },
    { title: 'The Fall-Off', artist: 'J. Cole' },
    { title: 'Don’t Be Dumb', artist: 'A$AP Rocky' },
    { title: 'With Heaven On Top', artist: 'Zach Bryan' },
    { title: 'Debí Tirar Más Fotos', artist: 'Bad Bunny' },
    { title: 'The Life of a Showgirl', artist: 'Taylor Swift' },
    { title: 'I’m the Problem', artist: 'Morgan Wallen' },
    { title: 'The Art of Loving', artist: 'Olivia Dean' },
    { title: 'Am I the Drama?', artist: 'Cardi B' },
    { title: 'So Close to What', artist: 'Tate McRae' },
    { title: 'Man’s Best Friend', artist: 'Sabrina Carpenter' }
  ],
  games: [
    { title: 'Grand Theft Auto VI', year: 2026, subtitle: 'PS5 / Xbox Series X|S • Rockstar Games', note: '19 Kasım 2026’da çıktı', cover: { gradient: ['#ff4f9a', '#ffb347'], tag: 'GTA VI' } },
    { title: 'Call of Duty: Modern Warfare 4', year: 2026 },
    { title: 'Phantom Blade Zero', year: 2026 },
    { title: 'AION 2', year: 2026 },
    { title: 'ARC Raiders', year: 2025 },
    { title: 'Battlefield 6', year: 2025 },
    { title: 'Halo: Campaign Evolved', year: 2026 },
    { title: 'Clair Obscur: Expedition 33', year: 2025 },
    { title: 'Hollow Knight: Silksong', year: 2025 },
    { title: 'EA SPORTS FC 27', year: 2026 },
    { title: 'Football Manager 27', year: 2026 },
    { title: 'Euro Truck Simulator 2', year: 2012 },
    { title: 'Counter-Strike 2', year: 2023 },
    { title: 'Marvel Rivals', year: 2024 }
  ]
};
