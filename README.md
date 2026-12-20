# Satranç Kaşifi · Okul v2

Okullar ve satranç kulüpleri için Türkçe pilot sürüm. Bağımsız sürüm kendi Node.js sunucusunda çalışır. Bir yönetici okul açar, öğretmenler sınıf ve turnuva oluşturur. Oyuncu ve veli, ayrı davetlerle bir öğrenci profiline bağlanır.

## Bilgisayarda çalıştırma

Node.js 24 ve npm kullanın. Komutları proje klasöründe çalıştırın.

```sh
npm ci
npm test
npm run okul
```

[Okul panelini açın](http://127.0.0.1:8787). Kurulumdan sonra dersler ve satranç motoru için harici bir servis gerekmez. Aynı bilgisayarda iki farklı hesabı denemek için ayrı tarayıcı profilleri kullanın.

- **Hızlı deneme** — Üye olmadan dersleri dene → Akademi → At çatalı. Örnek maç için Turnuvalar → Sınıflar Arası Kupa → Maç tekrarı ve analiz → Maç seç → Tüm maçı analiz et.
- **Yönetici** — Hesap oluşturun, ardından Okul oluştur ile devam edin. Sınıf açın, her satıra ayrı bir takma ad yazarak öğrencileri ekleyin. Üyelikler bölümünden öğrenci başına ayrı oyuncu ve veli kodları oluşturun. Her kod tek kullanımlıktır ve 7 gün geçerlidir.
- **Öğretmen** — Akademi bölümünde 103 anlatımlı ders veya 6.000 bulmacadan birini seçin, sınıf ve teslim gününü belirleyin. Öğrenciler bulmacaları oynayabilir ve ödevleri çözebilir. Gelişim bölümünde ilk denemede başarı, toplam deneme, tamamlanan ödev, haftalık hedef ve rozetler gösterilir.
- **Veli** — Bağlı öğrencinin ödevlerini, maçlarını ve raporunu takip edebilir. Başka öğrencilerin adları maskelenir.
- **Yüz yüze turnuva** — Lig, eleme veya İsviçre turnuvası açın. Okullar arası karşılaşmalarda ilk turdan önce diğer yöneticilere ayrı davet kodları verin. Misafir yöneticiler Yönetim bölümünde takım seçer. Ev sahibi okul adını ve sıra numarasını görür, sonuçları yönetir ve belgeleri yazdırır. Misafirlerin isimlerle numaraları eşleştiren listesini kendi okullarında tutması gerekir.
- **Çevrimiçi turnuva** — Her oyuncuya bir hesap bağlayın. Süre ve hamle artışını belirleyin. Herkes hazır olduğunda turu başlatın. Oyuncu masasına girip önce taşı, sonra hedef kareyi seçer. Öğretmenler izleyebilir. Yetkili yönetici gerekirse hakem kararıyla sonuç girebilir. Bağlantı kesilse de saat işler. Son tur tamamlanınca sonuçlar kilitlenir.
- **Analiz** — Bitmiş turnuvalarda kaydedilen hamleleri yeniden oynatın. Tek hamle için motor derinliği 12, tüm maç için 10 kullanılır. Yüz yüze maçlarda yalnız sonuç kaydedildiği için hamle analizi sunulmaz.

## Kurulum ve veri güvenliği

- Bağımsız sistemin giriş noktaları `platform/server.mjs` ve `platform/main.jsx` dosyalarıdır. `npm run okul:build` statik istemciyi üretir. Daha sonra `node platform/server.mjs` ile tekrar çalıştırılabilir.
- Sunucu varsayılan olarak yerel çalışır. Gerçek pilot için TLS sonlandırması yapan ters vekilde HTTPS ve WebSocket yükseltmesi ayarlayın. `ORIGIN` değerini dış HTTPS adresine, sonuna eğik çizgi koymadan ayarlayın. `PORT` varsayılan olarak 8787, `HOST` ise 127.0.0.1 olur. İç portu doğrudan internete açmayın. Kayıt açık olduğu için deneme ortamına erişimi okul ağıyla sınırlayın.
- Tek Node süreci ve yerel kalıcı disk kullanın. SQLite WAL verisi `school-data/kasif.sqlite` altında saklanır. Üye, davet, öğrenci, turnuva, maç, ödev, deneme ve işlem geçmişi ayrı tablolardadır. Yedek almak için sunucuyu durdurup school-data klasörünün tamamını korumalı konuma kopyalayın. Yedekleri Git’e eklemeyin. Geri yüklemeyi önce ayrı test klasöründe deneyin.
- Parolalar bireysel tuz ve scrypt ile işlenir. Oturum süresi 12 saattir. E-posta ve otomatik parola kurtarma yoktur. Profilde takma ad kullanın. Çocuk hesaplarını veli gözetiminde yönetin. Gelişim bölümündeki hesap silme işlemi giriş hesabını ve üyeliklerini kaldırır. Okulda tutulan öğrenci kaydını yönetici ayrıca silebilir. Aktif turnuva bitmeden sporcu silinmez. Geçmiş sonuçlar anonim tutulur. Okulun tek yöneticisi hesabını silmeden önce yetkiyi bir öğretmene devretmelidir.
- Bildirimler izin verilmişse uygulama açık ve sekme arka plandayken çalışır. Önbellek uygulama kabuğu ve dersler içindir. Hesap verileri, canlı maçlar ve ödev teslimi ağ gerektirir.
- Eski ChatGPT Sites sürümünün komutları `npm run dev` ve `npm run build` olarak korunur. Bunlar ayrı kimlik ve D1 depolama kullanır. Yeni hesaplar ve eski kayıtlar kendiliğinden eşitlenmez. Bu sürüm mevcut siteye otomatik dağıtım yapmaz.

## Ölçüm ve sınırlar

- Eşleştirme 2–100 katılımcı içindir. İsviçre sistemi puan farkını, son iki rengi, toplam renk dengesini, tekrar eşleşmeyi ve bay geçmişini gözetir. Sınırlı arama kullanır. Resmî FIDE turnuva yazılımı olarak onaylanmamıştır. Lig ve İsviçre sıralamasında puan, rakip puanları ve galibiyet sayısı dikkate alınır. Elemede finali kazanan birinci olur.
- Elo katsayısı 24, başlangıç puanı 1500. Glicko-2 için başlangıç RD 350, oynaklık 0,06 ve tau 0,5. Her biten turnuva bir dönemdir. Baylar dahil edilmez. Oyuncu ve veli görünümünde yalnız erişilebilen turnuvalar kullanılır. Resmî federasyon puanı verilmez.
- Hakem incelemesi açılıştan sonra en az 10 hamle boyunca birbirine çok yakın düşünme sürelerini işaretler. Motor tercihleri ayrıca maç raporunda görünür. Bunlar bağımsız hile kanıtı değildir. Otomatik ceza uygulanmaz.
- Gerçek öğrencilerle eğitim etkisi, yüksek eşzamanlı yük, farklı telefonlarda kurulum, yedekten dönüş ve bağımsız güvenlik denetimi ayrıca doğrulanmalıdır. Okul kaydı isteklerde yeniden okunur. Çok sunuculu dağıtım için ortak yayın altyapısı ve yük testleri gerekir.

## İçerik ve lisanslar

Dersler önceki Satranç Kaşifi eğitim arşivinden alınmıştır. Bulmacalar Lichess CC0 derlemesinden gelir. JSON kayıtları kaynak bağlantılarını içerir. Satranç kuralları için chess.js lisansı public/chess-license.txt dosyasındadır. Tarayıcı, npm üzerinden kurulan Stockfish.js 17.1.0 tek iş parçacıklı Lite motorunu ayrı bir Worker içinde çalıştırır. [Kaynak kod](https://github.com/nmrugg/stockfish.js) ve kurulan paketteki GPL lisansı ile dağıtım koşullarını inceleyin. Depo derlenmiş motoru içermez.
