/* Tastify DEMO botları: simüle kullanıcıların kütüphaneleri (her biri 200–300 içerik).
   Bunlar gerçek hesap DEĞİLDİR; arayüzde "DEMO PROFİL" etiketiyle gösterilir. Kütüphaneler sabit bir tohumla
   (handle'a göre) deterministik üretilir: her açılışta aynıdır. Kapaklar çalışma zamanında tastify-covers.js ile bulunur.
   Satır biçimi:  film/dizi "Başlık|yıl|Tür,Tür"   kitap "Başlık|Yazar|yıl|Tür,Tür"   müzik "Albüm|Sanatçı|yıl|Tür,Tür"   oyun "Başlık|yıl|Tür,Tür" */
(function () {
  'use strict';
  const POOL = {
    movies: `Interstellar|2014|Bilim Kurgu,Dram,Macera
Inception|2010|Bilim Kurgu,Aksiyon,Gerilim
The Dark Knight|2008|Aksiyon,Suç,Dram
Oppenheimer|2023|Dram,Tarih
Dune|2021|Bilim Kurgu,Macera
Dune: Part Two|2024|Bilim Kurgu,Macera
Blade Runner 2049|2017|Bilim Kurgu,Gerilim
Blade Runner|1982|Bilim Kurgu,Gerilim
The Matrix|1999|Bilim Kurgu,Aksiyon
Arrival|2016|Bilim Kurgu,Dram
Ex Machina|2014|Bilim Kurgu,Gerilim
Gravity|2013|Bilim Kurgu,Gerilim
The Martian|2015|Bilim Kurgu,Macera,Dram
Tenet|2020|Bilim Kurgu,Aksiyon
Mad Max: Fury Road|2015|Aksiyon,Bilim Kurgu
Alien|1979|Bilim Kurgu,Korku
Aliens|1986|Bilim Kurgu,Aksiyon,Korku
2001: A Space Odyssey|1968|Bilim Kurgu,Gizem
Solaris|1972|Bilim Kurgu,Dram
Moon|2009|Bilim Kurgu,Gizem
Annihilation|2018|Bilim Kurgu,Korku
Edge of Tomorrow|2014|Bilim Kurgu,Aksiyon
Minority Report|2002|Bilim Kurgu,Suç,Gerilim
Her|2013|Bilim Kurgu,Romantik,Dram
Eternal Sunshine of the Spotless Mind|2004|Romantik,Dram,Bilim Kurgu
The Prestige|2006|Gizem,Dram,Gerilim
Memento|2000|Gizem,Gerilim
Shutter Island|2010|Gizem,Gerilim
Se7en|1995|Suç,Gerilim,Gizem
Zodiac|2007|Suç,Gizem,Gerilim
Prisoners|2013|Suç,Gerilim,Dram
Gone Girl|2014|Gizem,Gerilim,Dram
The Silence of the Lambs|1991|Suç,Gerilim,Korku
Parasite|2019|Gerilim,Dram,Komedi
Oldboy|2003|Aksiyon,Gizem,Gerilim
Joker|2019|Suç,Dram,Gerilim
Fight Club|1999|Dram,Gerilim
The Godfather|1972|Suç,Dram
The Godfather Part II|1974|Suç,Dram
Goodfellas|1990|Suç,Dram,Biyografi
Pulp Fiction|1994|Suç,Gerilim
Reservoir Dogs|1992|Suç,Gerilim
Scarface|1983|Suç,Dram
Heat|1995|Suç,Aksiyon,Gerilim
Taxi Driver|1976|Suç,Dram
No Country for Old Men|2007|Suç,Gerilim,Western
The Departed|2006|Suç,Gerilim,Dram
Drive|2011|Suç,Dram,Aksiyon
Nightcrawler|2014|Suç,Gerilim,Dram
Sicario|2015|Suç,Aksiyon,Gerilim
The Batman|2022|Suç,Gizem,Aksiyon
Logan|2017|Aksiyon,Dram,Bilim Kurgu
Spider-Man: Into the Spider-Verse|2018|Animasyon,Aksiyon,Macera
Spider-Man: Across the Spider-Verse|2023|Animasyon,Aksiyon,Macera
Spider-Man: No Way Home|2021|Aksiyon,Macera,Bilim Kurgu
Avengers: Endgame|2019|Aksiyon,Macera,Bilim Kurgu
Guardians of the Galaxy|2014|Aksiyon,Macera,Komedi
Iron Man|2008|Aksiyon,Bilim Kurgu
Black Panther|2018|Aksiyon,Macera,Bilim Kurgu
The Incredibles|2004|Animasyon,Aksiyon,Aile
Coco|2017|Animasyon,Aile,Müzikal
Spirited Away|2001|Animasyon,Fantastik,Aile
My Neighbor Totoro|1988|Animasyon,Aile,Fantastik
Princess Mononoke|1997|Animasyon,Fantastik,Macera
Howl's Moving Castle|2004|Animasyon,Fantastik,Romantik
Your Name|2016|Animasyon,Romantik,Fantastik
Akira|1988|Animasyon,Bilim Kurgu,Aksiyon
Ghost in the Shell|1995|Animasyon,Bilim Kurgu,Aksiyon
WALL·E|2008|Animasyon,Bilim Kurgu,Aile
Up|2009|Animasyon,Macera,Aile
Inside Out|2015|Animasyon,Komedi,Aile
Toy Story|1995|Animasyon,Aile,Komedi
Finding Nemo|2003|Animasyon,Aile,Macera
Shrek|2001|Animasyon,Komedi,Fantastik
The Lion King|1994|Animasyon,Aile,Dram
Soul|2020|Animasyon,Komedi,Fantastik
Ratatouille|2007|Animasyon,Komedi,Aile
The Lord of the Rings: The Fellowship of the Ring|2001|Fantastik,Macera
The Lord of the Rings: The Two Towers|2002|Fantastik,Macera
The Lord of the Rings: The Return of the King|2003|Fantastik,Macera
The Hobbit: An Unexpected Journey|2012|Fantastik,Macera
Harry Potter and the Prisoner of Azkaban|2004|Fantastik,Macera,Aile
Pan's Labyrinth|2006|Fantastik,Dram,Savaş
The Shape of Water|2017|Fantastik,Romantik,Dram
Gladiator|2000|Aksiyon,Dram,Tarih
Braveheart|1995|Aksiyon,Dram,Tarih
Troy|2004|Aksiyon,Tarih,Savaş
Saving Private Ryan|1998|Savaş,Dram,Aksiyon
Schindler's List|1993|Dram,Tarih,Savaş
Dunkirk|2017|Savaş,Aksiyon,Tarih
1917|2019|Savaş,Dram
Apocalypse Now|1979|Savaş,Dram
Full Metal Jacket|1987|Savaş,Dram
Inglourious Basterds|2009|Savaş,Aksiyon,Dram
Das Boot|1981|Savaş,Gerilim,Dram
The Shawshank Redemption|1994|Dram,Suç
Forrest Gump|1994|Dram,Romantik,Komedi
The Green Mile|1999|Dram,Fantastik,Suç
Good Will Hunting|1997|Dram,Romantik
A Beautiful Mind|2001|Dram,Biyografi,Romantik
The Pianist|2002|Dram,Savaş,Biyografi
12 Angry Men|1957|Dram,Suç
Casablanca|1942|Dram,Romantik,Savaş
Citizen Kane|1941|Dram,Gizem
Whiplash|2014|Dram,Müzikal
La La Land|2016|Müzikal,Romantik,Dram
The Greatest Showman|2017|Müzikal,Dram
Bohemian Rhapsody|2018|Dram,Müzikal,Biyografi
A Star Is Born|2018|Dram,Müzikal,Romantik
Amélie|2001|Romantik,Komedi
Before Sunrise|1995|Romantik,Dram
The Notebook|2004|Romantik,Dram
Pride & Prejudice|2005|Romantik,Dram
Titanic|1997|Romantik,Dram
Lost in Translation|2003|Romantik,Dram,Komedi
The Grand Budapest Hotel|2014|Komedi,Macera,Dram
Superbad|2007|Komedi
The Big Lebowski|1998|Komedi,Suç
Groundhog Day|1993|Komedi,Romantik,Fantastik
Monty Python and the Holy Grail|1975|Komedi,Fantastik
Hot Fuzz|2007|Komedi,Aksiyon,Suç
Knives Out|2019|Gizem,Komedi,Suç
Jojo Rabbit|2019|Komedi,Savaş,Dram
Get Out|2017|Korku,Gizem,Gerilim
Hereditary|2018|Korku,Gizem
The Shining|1980|Korku,Gerilim
A Quiet Place|2018|Korku,Bilim Kurgu,Gerilim
It|2017|Korku,Fantastik
The Exorcist|1973|Korku
Psycho|1960|Korku,Gerilim
Midsommar|2019|Korku,Dram
The Thing|1982|Korku,Bilim Kurgu
Jaws|1975|Gerilim,Macera
Jurassic Park|1993|Macera,Bilim Kurgu
Back to the Future|1985|Bilim Kurgu,Komedi,Macera
Raiders of the Lost Ark|1981|Macera,Aksiyon
Star Wars: A New Hope|1977|Bilim Kurgu,Macera,Aksiyon
The Empire Strikes Back|1980|Bilim Kurgu,Macera
Terminator 2: Judgment Day|1991|Aksiyon,Bilim Kurgu
Die Hard|1988|Aksiyon,Gerilim
John Wick|2014|Aksiyon,Gerilim,Suç
Casino Royale|2006|Aksiyon,Gerilim,Macera
Skyfall|2012|Aksiyon,Macera,Gerilim
Top Gun: Maverick|2022|Aksiyon,Dram
Mission: Impossible - Fallout|2018|Aksiyon,Gerilim,Macera
Kill Bill: Vol. 1|2003|Aksiyon,Suç
Django Unchained|2012|Western,Aksiyon,Dram
The Good, the Bad and the Ugly|1966|Western,Macera
Once Upon a Time in the West|1968|Western,Dram
There Will Be Blood|2007|Dram,Western
The Revenant|2015|Macera,Dram,Western
The Wolf of Wall Street|2013|Komedi,Dram,Suç
The Social Network|2010|Dram,Biyografi
Moneyball|2011|Dram,Biyografi
Hacksaw Ridge|2016|Savaş,Dram,Biyografi
The Imitation Game|2014|Dram,Biyografi,Savaş
Free Solo|2018|Belgesel,Macera
My Octopus Teacher|2020|Belgesel
The Social Dilemma|2020|Belgesel
Senna|2010|Belgesel,Biyografi
Amadeus|1984|Dram,Biyografi,Müzikal
Everything Everywhere All at Once|2022|Bilim Kurgu,Komedi,Aksiyon
Poor Things|2023|Komedi,Romantik,Bilim Kurgu
Barbie|2023|Komedi,Fantastik,Macera
Killers of the Flower Moon|2023|Suç,Dram,Western
Past Lives|2023|Romantik,Dram
The Holdovers|2023|Komedi,Dram
Anatomy of a Fall|2023|Gizem,Dram,Gerilim`,
    series: `Breaking Bad|2008|Suç,Dram,Gerilim
Better Call Saul|2015|Suç,Dram
The Sopranos|1999|Suç,Dram
The Wire|2002|Suç,Dram
True Detective|2014|Suç,Gizem,Dram
Fargo|2014|Suç,Dram,Komedi
Mindhunter|2017|Suç,Gerilim,Dram
Narcos|2015|Suç,Dram,Biyografi
Ozark|2017|Suç,Dram,Gerilim
Peaky Blinders|2013|Suç,Dram,Tarih
Dark|2017|Bilim Kurgu,Gizem,Gerilim
Severance|2022|Bilim Kurgu,Gizem,Gerilim
Black Mirror|2011|Bilim Kurgu,Gerilim,Dram
Stranger Things|2016|Bilim Kurgu,Korku,Fantastik
The Expanse|2015|Bilim Kurgu,Dram
Westworld|2016|Bilim Kurgu,Gizem,Western
Battlestar Galactica|2004|Bilim Kurgu,Dram,Savaş
Foundation|2021|Bilim Kurgu,Dram
Andor|2022|Bilim Kurgu,Aksiyon,Dram
The Mandalorian|2019|Bilim Kurgu,Macera,Western
Star Trek: The Next Generation|1987|Bilim Kurgu,Macera
Doctor Who|2005|Bilim Kurgu,Macera,Dram
The X-Files|1993|Bilim Kurgu,Gizem,Gerilim
Chernobyl|2019|Dram,Tarih,Gerilim
Band of Brothers|2001|Savaş,Dram,Tarih
The Pacific|2010|Savaş,Dram,Tarih
Game of Thrones|2011|Fantastik,Dram,Macera
House of the Dragon|2022|Fantastik,Dram,Macera
The Witcher|2019|Fantastik,Aksiyon,Macera
The Lord of the Rings: The Rings of Power|2022|Fantastik,Macera
Arcane|2021|Animasyon,Bilim Kurgu,Aksiyon
Avatar: The Last Airbender|2005|Animasyon,Fantastik,Macera
Rick and Morty|2013|Animasyon,Komedi,Bilim Kurgu
BoJack Horseman|2014|Animasyon,Komedi,Dram
Attack on Titan|2013|Animasyon,Aksiyon,Dram
Death Note|2006|Animasyon,Gizem,Gerilim
Cowboy Bebop|1998|Animasyon,Bilim Kurgu,Aksiyon
Fullmetal Alchemist: Brotherhood|2009|Animasyon,Aksiyon,Fantastik
One Piece|1999|Animasyon,Macera,Aksiyon
Naruto|2002|Animasyon,Aksiyon,Macera
Neon Genesis Evangelion|1995|Animasyon,Bilim Kurgu,Dram
Cyberpunk: Edgerunners|2022|Animasyon,Bilim Kurgu,Aksiyon
Samurai Champloo|2004|Animasyon,Aksiyon,Macera
The Last of Us|2023|Dram,Korku,Bilim Kurgu
Fallout|2024|Bilim Kurgu,Aksiyon,Dram
The Boys|2019|Aksiyon,Komedi,Bilim Kurgu
Daredevil|2015|Aksiyon,Suç,Dram
Loki|2021|Bilim Kurgu,Fantastik,Macera
WandaVision|2021|Bilim Kurgu,Fantastik,Gizem
Succession|2018|Dram,Komedi
Mad Men|2007|Dram,Tarih
The Crown|2016|Dram,Tarih,Biyografi
The Queen's Gambit|2020|Dram
Downton Abbey|2010|Dram,Tarih,Romantik
Sherlock|2010|Gizem,Suç,Dram
Mr. Robot|2015|Gerilim,Dram,Suç
House of Cards|2013|Dram,Gerilim
Homeland|2011|Gerilim,Dram
Lost|2004|Gizem,Macera,Dram
Twin Peaks|1990|Gizem,Dram,Korku
The Office|2005|Komedi
Parks and Recreation|2009|Komedi
Friends|1994|Komedi,Romantik
Seinfeld|1989|Komedi
How I Met Your Mother|2005|Komedi,Romantik
Brooklyn Nine-Nine|2013|Komedi,Suç
Community|2009|Komedi
Fleabag|2016|Komedi,Dram
Ted Lasso|2020|Komedi,Dram
The Bear|2022|Dram,Komedi
Atlanta|2016|Komedi,Dram
Schitt's Creek|2015|Komedi
What We Do in the Shadows|2019|Komedi,Korku,Fantastik
Hannibal|2013|Korku,Suç,Gerilim
American Horror Story|2011|Korku,Gizem
The Haunting of Hill House|2018|Korku,Dram,Gizem
Squid Game|2021|Dram,Gerilim,Aksiyon
Money Heist|2017|Suç,Aksiyon,Gerilim
Lupin|2021|Suç,Gizem,Macera
Shogun|2024|Dram,Tarih,Savaş
Planet Earth II|2016|Belgesel
Cosmos: A Spacetime Odyssey|2014|Belgesel,Bilim Kurgu
Our Planet|2019|Belgesel
Making a Murderer|2015|Belgesel,Suç
Anne with an E|2017|Dram,Aile
Gilmore Girls|2000|Dram,Komedi,Aile
Normal People|2020|Dram,Romantik
Bridgerton|2020|Romantik,Dram,Tarih`,
    comics: `1984|George Orwell|1949|Distopya,Bilim Kurgu,Klasik
Animal Farm|George Orwell|1945|Politik,Klasik,Distopya
Brave New World|Aldous Huxley|1932|Distopya,Bilim Kurgu,Klasik
Fahrenheit 451|Ray Bradbury|1953|Distopya,Bilim Kurgu,Klasik
The Handmaid's Tale|Margaret Atwood|1985|Distopya,Kurgu
We|Yevgeny Zamyatin|1924|Distopya,Bilim Kurgu,Klasik
Dune|Frank Herbert|1965|Bilim Kurgu,Macera,Klasik
Dune Messiah|Frank Herbert|1969|Bilim Kurgu
Foundation|Isaac Asimov|1951|Bilim Kurgu,Klasik
I, Robot|Isaac Asimov|1950|Bilim Kurgu,Klasik
Neuromancer|William Gibson|1984|Bilim Kurgu,Gerilim,Klasik
Snow Crash|Neal Stephenson|1992|Bilim Kurgu,Gerilim
Do Androids Dream of Electric Sheep?|Philip K. Dick|1968|Bilim Kurgu,Klasik
The Man in the High Castle|Philip K. Dick|1962|Bilim Kurgu,Distopya
Ubik|Philip K. Dick|1969|Bilim Kurgu
Ender's Game|Orson Scott Card|1985|Bilim Kurgu,Macera
Hyperion|Dan Simmons|1989|Bilim Kurgu,Macera
The Left Hand of Darkness|Ursula K. Le Guin|1969|Bilim Kurgu,Klasik
A Wizard of Earthsea|Ursula K. Le Guin|1968|Fantastik,Macera
The Martian|Andy Weir|2011|Bilim Kurgu,Macera
Project Hail Mary|Andy Weir|2021|Bilim Kurgu,Macera
The Three-Body Problem|Liu Cixin|2008|Bilim Kurgu
The Hitchhiker's Guide to the Galaxy|Douglas Adams|1979|Bilim Kurgu,Komedi
Solaris|Stanisław Lem|1961|Bilim Kurgu,Klasik
Frankenstein|Mary Shelley|1818|Klasik,Korku,Bilim Kurgu
The Time Machine|H. G. Wells|1895|Bilim Kurgu,Klasik
The War of the Worlds|H. G. Wells|1898|Bilim Kurgu,Klasik
Twenty Thousand Leagues Under the Seas|Jules Verne|1870|Macera,Bilim Kurgu,Klasik
The Hobbit|J. R. R. Tolkien|1937|Fantastik,Macera,Klasik
The Fellowship of the Ring|J. R. R. Tolkien|1954|Fantastik,Macera,Klasik
A Game of Thrones|George R. R. Martin|1996|Fantastik,Macera
The Name of the Wind|Patrick Rothfuss|2007|Fantastik,Macera
The Way of Kings|Brandon Sanderson|2010|Fantastik,Macera
Mistborn: The Final Empire|Brandon Sanderson|2006|Fantastik,Macera
Harry Potter and the Philosopher's Stone|J. K. Rowling|1997|Fantastik,Gençlik,Macera
The Lion, the Witch and the Wardrobe|C. S. Lewis|1950|Fantastik,Gençlik,Klasik
American Gods|Neil Gaiman|2001|Fantastik,Gizem
Good Omens|Terry Pratchett & Neil Gaiman|1990|Fantastik,Komedi
The Colour of Magic|Terry Pratchett|1983|Fantastik,Komedi
Crime and Punishment|Fyodor Dostoevsky|1866|Klasik,Psikoloji,Kurgu
The Brothers Karamazov|Fyodor Dostoevsky|1880|Klasik,Felsefe,Kurgu
Notes from Underground|Fyodor Dostoevsky|1864|Klasik,Felsefe,Psikoloji
Anna Karenina|Leo Tolstoy|1878|Klasik,Romantik
War and Peace|Leo Tolstoy|1869|Klasik,Tarih,Savaş
The Master and Margarita|Mikhail Bulgakov|1967|Klasik,Fantastik,Kurgu
The Stranger|Albert Camus|1942|Klasik,Felsefe,Kurgu
The Plague|Albert Camus|1947|Klasik,Felsefe
Nausea|Jean-Paul Sartre|1938|Klasik,Felsefe
The Trial|Franz Kafka|1925|Klasik,Kurgu
The Metamorphosis|Franz Kafka|1915|Klasik,Kurgu
Steppenwolf|Hermann Hesse|1927|Klasik,Felsefe,Psikoloji
Siddhartha|Hermann Hesse|1922|Klasik,Felsefe
Pride and Prejudice|Jane Austen|1813|Klasik,Romantik
Jane Eyre|Charlotte Brontë|1847|Klasik,Romantik,Gizem
Wuthering Heights|Emily Brontë|1847|Klasik,Romantik
Great Expectations|Charles Dickens|1861|Klasik,Kurgu
The Great Gatsby|F. Scott Fitzgerald|1925|Klasik,Kurgu,Romantik
To Kill a Mockingbird|Harper Lee|1960|Klasik,Kurgu
The Catcher in the Rye|J. D. Salinger|1951|Klasik,Kurgu,Gençlik
Of Mice and Men|John Steinbeck|1937|Klasik,Kurgu
Lolita|Vladimir Nabokov|1955|Klasik,Kurgu
One Hundred Years of Solitude|Gabriel García Márquez|1967|Klasik,Fantastik,Kurgu
The Picture of Dorian Gray|Oscar Wilde|1890|Klasik,Gotik,Fantastik
Dracula|Bram Stoker|1897|Klasik,Korku,Gotik
The Shining|Stephen King|1977|Korku,Gerilim
It|Stephen King|1986|Korku,Fantastik
Misery|Stephen King|1987|Korku,Gerilim
The Stand|Stephen King|1978|Korku,Distopya,Fantastik
Gone Girl|Gillian Flynn|2012|Gerilim,Gizem
The Girl with the Dragon Tattoo|Stieg Larsson|2005|Gizem,Suç,Gerilim
And Then There Were None|Agatha Christie|1939|Gizem,Suç,Klasik
Murder on the Orient Express|Agatha Christie|1934|Gizem,Suç,Klasik
The Hound of the Baskervilles|Arthur Conan Doyle|1902|Gizem,Suç,Klasik
The Da Vinci Code|Dan Brown|2003|Gizem,Gerilim
The Silence of the Lambs|Thomas Harris|1988|Gerilim,Suç
Sapiens|Yuval Noah Harari|2011|Tarih,Felsefe
Homo Deus|Yuval Noah Harari|2015|Tarih,Felsefe
A Brief History of Time|Stephen Hawking|1988|Bilim,Felsefe
Cosmos|Carl Sagan|1980|Bilim,Felsefe
Thinking, Fast and Slow|Daniel Kahneman|2011|Psikoloji,Felsefe
Man's Search for Meaning|Viktor E. Frankl|1946|Psikoloji,Felsefe,Biyografi
Meditations|Marcus Aurelius|M.S. 180|Felsefe,Klasik
Thus Spoke Zarathustra|Friedrich Nietzsche|1883|Felsefe,Klasik
The Art of War|Sun Tzu|M.Ö. 500|Felsefe,Klasik,Savaş
Steve Jobs|Walter Isaacson|2011|Biyografi
Long Walk to Freedom|Nelson Mandela|1994|Biyografi,Tarih,Politik
Watchmen|Alan Moore|1986|Grafik Roman,Bilim Kurgu,Gerilim
V for Vendetta|Alan Moore|1982|Grafik Roman,Distopya,Politik
Batman: The Dark Knight Returns|Frank Miller|1986|Grafik Roman,Aksiyon
Batman: Year One|Frank Miller|1987|Grafik Roman,Suç
Sandman: Preludes & Nocturnes|Neil Gaiman|1989|Grafik Roman,Fantastik,Korku
Maus|Art Spiegelman|1980|Grafik Roman,Tarih,Biyografi
Persepolis|Marjane Satrapi|2000|Grafik Roman,Biyografi,Tarih
Saga|Brian K. Vaughan|2012|Grafik Roman,Bilim Kurgu,Fantastik
The Walking Dead|Robert Kirkman|2003|Grafik Roman,Korku,Distopya
Spider-Man: Blue|Jeph Loeb|2002|Grafik Roman,Aksiyon
Ultimate Spider-Man|Brian Michael Bendis|2000|Grafik Roman,Aksiyon,Gençlik
Akira|Katsuhiro Otomo|1982|Grafik Roman,Bilim Kurgu,Aksiyon
Berserk|Kentaro Miura|1989|Grafik Roman,Fantastik,Aksiyon
Monster|Naoki Urasawa|1994|Grafik Roman,Gerilim,Gizem
Death Note|Tsugumi Ohba|2003|Grafik Roman,Gizem,Gerilim
One Piece|Eiichiro Oda|1997|Grafik Roman,Macera,Aksiyon
The Little Prince|Antoine de Saint-Exupéry|1943|Klasik,Fantastik,Felsefe
Don Quixote|Miguel de Cervantes|1605|Klasik,Macera,Komedi
The Count of Monte Cristo|Alexandre Dumas|1844|Klasik,Macera,Gerilim
Les Misérables|Victor Hugo|1862|Klasik,Tarih,Dram
The Alchemist|Paulo Coelho|1988|Kurgu,Felsefe,Macera
The Kite Runner|Khaled Hosseini|2003|Kurgu,Dram
Life of Pi|Yann Martel|2001|Kurgu,Macera,Fantastik
Norwegian Wood|Haruki Murakami|1987|Kurgu,Romantik
Kafka on the Shore|Haruki Murakami|2002|Kurgu,Fantastik,Felsefe
The Wind-Up Bird Chronicle|Haruki Murakami|1994|Kurgu,Gizem,Fantastik
Beyaz Kale|Orhan Pamuk|1985|Kurgu,Tarih
Kar|Orhan Pamuk|2002|Kurgu,Politik
Tutunamayanlar|Oğuz Atay|1971|Kurgu,Klasik,Psikoloji
İnce Memed|Yaşar Kemal|1955|Kurgu,Klasik,Macera
Çalıkuşu|Reşat Nuri Güntekin|1922|Klasik,Romantik
Huzur|Ahmet Hamdi Tanpınar|1949|Klasik,Kurgu
Kürk Mantolu Madonna|Sabahattin Ali|1943|Klasik,Romantik,Kurgu
Saatleri Ayarlama Enstitüsü|Ahmet Hamdi Tanpınar|1962|Klasik,Kurgu,Komedi`,
    music: `OK Computer|Radiohead|1997|Alternative,Rock
Kid A|Radiohead|2000|Alternative,Electronic
In Rainbows|Radiohead|2007|Alternative,Rock
The Dark Side of the Moon|Pink Floyd|1973|Rock,Progressive
Wish You Were Here|Pink Floyd|1975|Rock,Progressive
The Wall|Pink Floyd|1979|Rock,Progressive
Abbey Road|The Beatles|1969|Rock,Pop
Revolver|The Beatles|1966|Rock,Pop
Led Zeppelin IV|Led Zeppelin|1971|Rock,Hard Rock
Hotel California|Eagles|1976|Rock
Rumours|Fleetwood Mac|1977|Rock,Pop
Nevermind|Nirvana|1991|Rock,Alternative
In Utero|Nirvana|1993|Rock,Alternative
AM|Arctic Monkeys|2013|Indie,Rock
Whatever People Say I Am, That's What I'm Not|Arctic Monkeys|2006|Indie,Rock
Currents|Tame Impala|2015|Indie,Psychedelic
Lonerism|Tame Impala|2012|Indie,Psychedelic
Is This It|The Strokes|2001|Indie,Rock
Funeral|Arcade Fire|2004|Indie,Alternative
Turn On the Bright Lights|Interpol|2002|Indie,Alternative
Unknown Pleasures|Joy Division|1979|Alternative,Post-Punk
The Queen Is Dead|The Smiths|1986|Alternative,Indie
Disintegration|The Cure|1989|Alternative,Gothic
Siamese Dream|The Smashing Pumpkins|1993|Alternative,Rock
Ten|Pearl Jam|1991|Rock,Alternative
Master of Puppets|Metallica|1986|Metal
Paranoid|Black Sabbath|1970|Metal,Hard Rock
Back in Black|AC/DC|1980|Rock,Hard Rock
Reign in Blood|Slayer|1986|Metal
Random Access Memories|Daft Punk|2013|Electronic,Pop
Discovery|Daft Punk|2001|Electronic,Dance
Homework|Daft Punk|1997|Electronic,Dance
Selected Ambient Works 85-92|Aphex Twin|1992|Electronic,Ambient
Music Has the Right to Children|Boards of Canada|1998|Electronic,Ambient
Endtroducing.....|DJ Shadow|1996|Electronic,Hip-Hop/Rap
Mezzanine|Massive Attack|1998|Electronic,Trip Hop
Dummy|Portishead|1994|Electronic,Trip Hop
Blue Lines|Massive Attack|1991|Electronic,Trip Hop
Boy Meets Girl|Kavinsky|2013|Electronic,Synthwave
OutRun|Kavinsky|2013|Electronic,Synthwave
Blade Runner (Soundtrack)|Vangelis|1994|Electronic,Soundtrack
Drive (Soundtrack)|Cliff Martinez|2011|Electronic,Soundtrack
Pure Heroine|Lorde|2013|Pop,Alternative
After Hours|The Weeknd|2020|R&B/Soul,Pop,Synth-Pop
Starboy|The Weeknd|2016|R&B/Soul,Pop
Dawn FM|The Weeknd|2022|Pop,Synth-Pop,Electronic
1989|Taylor Swift|2014|Pop
Folklore|Taylor Swift|2020|Pop,Indie
Midnights|Taylor Swift|2022|Pop,Synth-Pop
Lemonade|Beyoncé|2016|R&B/Soul,Pop
Blonde|Frank Ocean|2016|R&B/Soul,Alternative
Channel Orange|Frank Ocean|2012|R&B/Soul,Alternative
SOS|SZA|2022|R&B/Soul,Pop
Thriller|Michael Jackson|1982|Pop,R&B/Soul
Purple Rain|Prince|1984|Pop,Rock,R&B/Soul
Back to Black|Amy Winehouse|2006|R&B/Soul,Pop,Jazz
21|Adele|2011|Pop,R&B/Soul
Future Nostalgia|Dua Lipa|2020|Pop,Dance
Happier Than Ever|Billie Eilish|2021|Pop,Alternative
When We All Fall Asleep, Where Do We Go?|Billie Eilish|2019|Pop,Alternative
To Pimp a Butterfly|Kendrick Lamar|2015|Hip-Hop/Rap,Jazz
good kid, m.A.A.d city|Kendrick Lamar|2012|Hip-Hop/Rap
DAMN.|Kendrick Lamar|2017|Hip-Hop/Rap
My Beautiful Dark Twisted Fantasy|Kanye West|2010|Hip-Hop/Rap
The College Dropout|Kanye West|2004|Hip-Hop/Rap
IGOR|Tyler, The Creator|2019|Hip-Hop/Rap,Alternative
Flower Boy|Tyler, The Creator|2017|Hip-Hop/Rap,Alternative
Illmatic|Nas|1994|Hip-Hop/Rap
The Blueprint|Jay-Z|2001|Hip-Hop/Rap
Astroworld|Travis Scott|2018|Hip-Hop/Rap
Utopia|Travis Scott|2023|Hip-Hop/Rap
Take Care|Drake|2011|Hip-Hop/Rap,R&B/Soul
Madvillainy|Madvillain|2004|Hip-Hop/Rap
Mm..Food|MF DOOM|2004|Hip-Hop/Rap
Graduation|Kanye West|2007|Hip-Hop/Rap
The Marshall Mathers LP|Eminem|2000|Hip-Hop/Rap
Kind of Blue|Miles Davis|1959|Jazz
A Love Supreme|John Coltrane|1965|Jazz
Time Out|The Dave Brubeck Quartet|1959|Jazz
Head Hunters|Herbie Hancock|1973|Jazz,Funk
Blue Train|John Coltrane|1958|Jazz
Ella and Louis|Ella Fitzgerald & Louis Armstrong|1956|Jazz,Vocal
The Four Seasons|Antonio Vivaldi|1725|Klasik
Goldberg Variations|Johann Sebastian Bach|1741|Klasik
Symphony No. 9|Ludwig van Beethoven|1824|Klasik
Clair de Lune|Claude Debussy|1905|Klasik
Nuvole Bianche|Ludovico Einaudi|2004|Klasik,Ambient
Gladiator (Soundtrack)|Hans Zimmer|2000|Soundtrack,Klasik
Interstellar (Soundtrack)|Hans Zimmer|2014|Soundtrack,Klasik,Ambient
Dune (Soundtrack)|Hans Zimmer|2021|Soundtrack,Electronic
The Lord of the Rings: The Fellowship of the Ring (Soundtrack)|Howard Shore|2001|Soundtrack,Klasik
Hollow Knight (Soundtrack)|Christopher Larkin|2017|Soundtrack,Ambient
Celeste (Soundtrack)|Lena Raine|2018|Soundtrack,Electronic
Stardew Valley (Soundtrack)|ConcernedApe|2016|Soundtrack,Ambient
Cyberpunk 2077 (Soundtrack)|Marcin Przybyłowicz|2020|Soundtrack,Electronic
Bad|Michael Jackson|1987|Pop
Born to Run|Bruce Springsteen|1975|Rock
Highway 61 Revisited|Bob Dylan|1965|Rock,Folk
Blue|Joni Mitchell|1971|Folk
Nebraska|Bruce Springsteen|1982|Folk,Rock
For Emma, Forever Ago|Bon Iver|2007|Folk,Indie
Illinois|Sufjan Stevens|2005|Folk,Indie
Carrie & Lowell|Sufjan Stevens|2015|Folk,Indie
Punisher|Phoebe Bridgers|2020|Indie,Folk
Titanic Rising|Weyes Blood|2019|Indie,Pop
Mr. Morale & the Big Steppers|Kendrick Lamar|2022|Hip-Hop/Rap
Debí Tirar Más Fotos|Bad Bunny|2025|Latin,Pop
El Último Tour del Mundo|Bad Bunny|2020|Latin,Hip-Hop/Rap
Un Verano Sin Ti|Bad Bunny|2022|Latin,Pop
Gülümse|Sezen Aksu|1991|Pop,Türk Pop
Karma|Tarkan|2001|Pop,Türk Pop
Belki Alışman Lazım|Duman|2001|Rock,Türk Rock
Dünya Yalan Söylüyor|Mor ve Ötesi|2004|Rock,Türk Rock
2023|Barış Manço|1975|Rock,Türk Rock`,
    games: `The Witcher 3: Wild Hunt|2015|Rol Yapma,Aksiyon,Macera
Cyberpunk 2077|2020|Rol Yapma,Aksiyon,Nişancı
Elden Ring|2022|Rol Yapma,Aksiyon
Dark Souls III|2016|Rol Yapma,Aksiyon
Dark Souls|2011|Rol Yapma,Aksiyon
Bloodborne|2015|Rol Yapma,Aksiyon,Korku
Sekiro: Shadows Die Twice|2019|Aksiyon,Macera
Baldur's Gate 3|2023|Rol Yapma,Strateji,Fantastik
The Elder Scrolls V: Skyrim|2011|Rol Yapma,Macera,Aksiyon
Fallout: New Vegas|2010|Rol Yapma,Nişancı
Fallout 4|2015|Rol Yapma,Aksiyon
Mass Effect 2|2010|Rol Yapma,Nişancı,Bilim Kurgu
Disco Elysium|2019|Rol Yapma,Gizem,Indie
Divinity: Original Sin 2|2017|Rol Yapma,Strateji
Dragon Age: Origins|2009|Rol Yapma,Fantastik
Persona 5 Royal|2019|Rol Yapma,Macera
Final Fantasy VII Remake|2020|Rol Yapma,Aksiyon
Red Dead Redemption 2|2018|Aksiyon,Macera,Western
Red Dead Redemption|2010|Aksiyon,Macera,Western
Grand Theft Auto V|2013|Aksiyon,Macera,Suç
Grand Theft Auto: San Andreas|2004|Aksiyon,Macera,Suç
The Last of Us Part I|2022|Aksiyon,Macera,Korku
The Last of Us Part II|2020|Aksiyon,Macera
God of War|2018|Aksiyon,Macera
God of War Ragnarök|2022|Aksiyon,Macera
Marvel's Spider-Man|2018|Aksiyon,Macera
Marvel's Spider-Man 2|2023|Aksiyon,Macera
Marvel's Spider-Man: Miles Morales|2020|Aksiyon,Macera
Ghost of Tsushima|2020|Aksiyon,Macera
Horizon Zero Dawn|2017|Aksiyon,Rol Yapma,Bilim Kurgu
Uncharted 4: A Thief's End|2016|Aksiyon,Macera
Batman: Arkham City|2011|Aksiyon,Macera
Assassin's Creed II|2009|Aksiyon,Macera
Assassin's Creed Odyssey|2018|Aksiyon,Rol Yapma
Death Stranding|2019|Aksiyon,Macera,Bilim Kurgu
Metal Gear Solid V: The Phantom Pain|2015|Aksiyon,Macera
Hades|2020|Aksiyon,Indie,Rol Yapma
Hollow Knight|2017|Aksiyon,Indie,Platform
Celeste|2018|Platform,Indie
Stardew Valley|2016|Simülasyon,Indie,Rol Yapma
Undertale|2015|Rol Yapma,Indie
Cuphead|2017|Platform,Aksiyon,Indie
Ori and the Will of the Wisps|2020|Platform,Macera,Indie
Dead Cells|2018|Aksiyon,Platform,Indie
Terraria|2011|Macera,Indie
Minecraft|2011|Macera,Simülasyon,Indie
Subnautica|2018|Macera,Indie
Outer Wilds|2019|Macera,Gizem,Indie
Return of the Obra Dinn|2018|Gizem,Bulmaca,Indie
Inside|2016|Bulmaca,Platform,Indie
Limbo|2010|Bulmaca,Platform,Indie
Portal|2007|Bulmaca,Bilim Kurgu
Portal 2|2011|Bulmaca,Bilim Kurgu
The Witness|2016|Bulmaca,Indie
Half-Life 2|2004|Nişancı,Bilim Kurgu
Half-Life: Alyx|2020|Nişancı,Bilim Kurgu
BioShock|2007|Nişancı,Bilim Kurgu,Korku
BioShock Infinite|2013|Nişancı,Bilim Kurgu
Doom Eternal|2020|Nişancı,Aksiyon
DOOM|2016|Nişancı,Aksiyon
Counter-Strike 2|2023|Nişancı
Valorant|2020|Nişancı,Strateji
Overwatch 2|2022|Nişancı
Apex Legends|2019|Nişancı,Aksiyon
Call of Duty: Modern Warfare|2019|Nişancı,Aksiyon
Battlefield 1|2016|Nişancı,Savaş
Resident Evil 4|2023|Korku,Aksiyon
Resident Evil 2|2019|Korku,Aksiyon
Silent Hill 2|2001|Korku,Gizem
Alien: Isolation|2014|Korku,Bilim Kurgu
Amnesia: The Dark Descent|2010|Korku,Macera,Indie
Control|2019|Aksiyon,Macera,Bilim Kurgu
Alan Wake 2|2023|Korku,Gizem,Macera
Civilization VI|2016|Strateji
Age of Empires II|1999|Strateji,Tarih
StarCraft II|2010|Strateji,Bilim Kurgu
XCOM 2|2016|Strateji,Bilim Kurgu
Total War: Warhammer III|2022|Strateji,Fantastik
Crusader Kings III|2020|Strateji,Tarih
Factorio|2020|Strateji,Simülasyon,Indie
Cities: Skylines|2015|Simülasyon,Strateji
RimWorld|2018|Simülasyon,Strateji,Indie
Euro Truck Simulator 2|2012|Simülasyon
The Sims 4|2014|Simülasyon
Planet Zoo|2019|Simülasyon
Forza Horizon 5|2021|Yarış,Spor
Gran Turismo 7|2022|Yarış,Spor
Need for Speed: Most Wanted|2005|Yarış,Aksiyon
Mario Kart 8 Deluxe|2017|Yarış,Aile
FIFA 23|2022|Spor
NBA 2K24|2023|Spor
Rocket League|2015|Spor,Yarış
The Legend of Zelda: Breath of the Wild|2017|Macera,Aksiyon,Rol Yapma
The Legend of Zelda: Tears of the Kingdom|2023|Macera,Aksiyon
Super Mario Odyssey|2017|Platform,Macera,Aile
Super Smash Bros. Ultimate|2018|Dövüş,Aile
Street Fighter 6|2023|Dövüş
Tekken 8|2024|Dövüş
Mortal Kombat 11|2019|Dövüş
Pokémon Scarlet|2022|Rol Yapma,Macera,Aile
Animal Crossing: New Horizons|2020|Simülasyon,Aile
Hogwarts Legacy|2023|Rol Yapma,Macera,Fantastik
Starfield|2023|Rol Yapma,Bilim Kurgu,Macera
No Man's Sky|2016|Macera,Bilim Kurgu
Detroit: Become Human|2018|Macera,Bilim Kurgu
Life Is Strange|2015|Macera,Gizem
Telltale: The Walking Dead|2012|Macera,Korku
Among Us|2018|Casual,Strateji
Fall Guys|2020|Casual,Platform
Vampire Survivors|2022|Aksiyon,Indie
Balatro|2024|Kart,Strateji,Indie
Helldivers 2|2024|Nişancı,Aksiyon
Black Myth: Wukong|2024|Aksiyon,Rol Yapma
Grand Theft Auto VI|2026|Aksiyon,Macera,Suç`
  };
  const ICON = { movies: 'Film', series: 'Dizi', comics: 'Kitap', music: 'Müzik', games: 'Oyun' };
  function parse(type, line) {
    const p = line.split('|');
    const g = (x) => String(x || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (type === 'movies' || type === 'series') return { t: type, n: p[0], s: [p[1], ICON[type]].filter(Boolean).join(' • '), y: p[1], g: g(p[2]) };
    if (type === 'games') return { t: type, n: p[0], s: [p[1], 'PC / Konsol'].filter(Boolean).join(' • '), y: p[1], g: g(p[2]) };
    return { t: type, n: p[0], s: [p[1], p[2]].filter(Boolean).join(' • '), y: p[2], g: g(p[3]), a: p[1] };
  }
  const ITEMS = {}; Object.keys(POOL).forEach((t) => { ITEMS[t] = POOL[t].split('\n').filter(Boolean).map((l) => parse(t, l)); });

  /* Tohumlu rastgelelik (mulberry32) */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* Zevk profilleri: sevilen türler + kategori payları */
  const TASTE = {
    zeynep: { pref: ['Bilim Kurgu', 'Distopya', 'Gizem', 'Klasik', 'Alternative', 'Electronic'], share: { movies: 0.3, series: 0.15, comics: 0.28, music: 0.2, games: 0.07 } },
    mert: { pref: ['Aksiyon', 'Rol Yapma', 'Macera', 'Nişancı', 'Fantastik', 'Metal'], share: { movies: 0.15, series: 0.1, comics: 0.05, music: 0.1, games: 0.6 } },
    deniz: { pref: ['Animasyon', 'Grafik Roman', 'Aksiyon', 'Macera', 'Aile', 'Indie'], share: { movies: 0.3, series: 0.2, comics: 0.25, music: 0.1, games: 0.15 } },
    ece: { pref: ['Dram', 'Suç', 'Gerilim', 'Gizem', 'Indie', 'Alternative', 'Romantik'], share: { movies: 0.25, series: 0.25, comics: 0.18, music: 0.27, games: 0.05 } },
    efe: { pref: ['Bilim Kurgu', 'Dram', 'Tarih', 'Gerilim', 'Rock'], share: { movies: 0.4, series: 0.15, comics: 0.2, music: 0.15, games: 0.1 } },
    toprak: { pref: ['Rock', 'Alternative', 'Electronic', 'Jazz', 'Indie', 'Bilim Kurgu'], share: { movies: 0.15, series: 0.1, comics: 0.1, music: 0.55, games: 0.1 } },
    selin: { pref: ['Klasik', 'Grafik Roman', 'Distopya', 'Felsefe', 'Kurgu', 'Psikoloji'], share: { movies: 0.15, series: 0.12, comics: 0.5, music: 0.18, games: 0.05 } },
    burak: { pref: ['Aksiyon', 'Suç', 'Nişancı', 'Hip-Hop/Rap', 'Gerilim', 'Western'], share: { movies: 0.25, series: 0.15, comics: 0.05, music: 0.2, games: 0.35 } },
    aylin: { pref: ['Animasyon', 'Indie', 'Bulmaca', 'Platform', 'Ambient', 'Folk', 'Aile'], share: { movies: 0.2, series: 0.2, comics: 0.1, music: 0.25, games: 0.25 } },
    can: { pref: ['Bilim Kurgu', 'Macera', 'Strateji', 'Felsefe', 'Klasik', 'Progressive'], share: { movies: 0.28, series: 0.12, comics: 0.22, music: 0.15, games: 0.23 } },
    elif: { pref: ['Dram', 'Klasik', 'Romantik', 'Simülasyon', 'Pop', 'Casual', 'Komedi'], share: { movies: 0.22, series: 0.28, comics: 0.22, music: 0.2, games: 0.08 } },
    kerem: { pref: ['Bilim Kurgu', 'Electronic', 'Synthwave', 'Aksiyon', 'Gerilim', 'Distopya'], share: { movies: 0.28, series: 0.15, comics: 0.15, music: 0.22, games: 0.2 } }
  };

  function build(handle) {
    const taste = TASTE[handle] || { pref: [], share: { movies: 0.3, series: 0.15, comics: 0.2, music: 0.2, games: 0.15 } };
    const R = rng(hash('tastify-bot:' + handle));
    const total = 200 + Math.floor(R() * 101);             // 200–300
    const out = []; const shareSum = Object.values(taste.share).reduce((a, b) => a + b, 0);
    Object.keys(ITEMS).forEach((t) => {
      const want = Math.min(ITEMS[t].length, Math.round(total * (taste.share[t] / shareSum)));
      // ağırlıklı örnekleme (Efraimidis–Spirakis): sevilen tür → yüksek ağırlık
      const keyed = ITEMS[t].map((it) => {
        const hit = it.g.filter((g) => taste.pref.includes(g)).length;
        const wgt = 0.15 + hit * 1.2;
        return { it, hit, key: Math.pow(R(), 1 / wgt) };
      }).sort((a, b) => b.key - a.key).slice(0, want);
      keyed.forEach(({ it, hit }) => {
        const base = hit ? 72 + Math.round(R() * 26) : 45 + Math.round(R() * 38);
        const r = Math.max(10, Math.min(100, base + (hit > 1 ? 4 : 0)));
        out.push({ t, n: it.n, s: it.s, i: '', r, l: r >= 90 && R() < 0.6 ? 1 : 0, g: it.g.slice(), y: it.y || '', d: '', a: it.a || '' });
      });
    });
    return out;
  }
  const cache = {};
  window.TastifyBots = {
    POOL: ITEMS,
    handles: Object.keys(TASTE),
    library(handle) { return cache[handle] || (cache[handle] = build(handle)); },
    genresOf(type, title) { const k = String(title).toLowerCase(); const it = (ITEMS[type] || []).find((x) => x.n.toLowerCase() === k); return it ? it.g.slice() : []; }
  };
})();
