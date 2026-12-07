# Eisen Energy Web Platformu

Kurumsal site, misafir ödemeli e-ticaret ve akıllı batarya proje oluşturucuyu tek bir Next.js (App Router, TypeScript) uygulamasında birleştirir. Görsel dil eisenenergy.com ile uyumludur: antrasit zemin, adaçayı yeşili vurgular, logodaki metal tonları ve arka planda hareket eden enerji devre çizgileri.

## Yerelde çalıştırma

Gereksinim: Node.js 20.9 veya üzeri.

```bash
npm install
cp .env.example .env.local     # değerleri doldurun (boş bırakılabilir)
npm run dev                    # http://localhost:3000
```

Yayın derlemesi: `npm run build && npm run start`

Kontroller:

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (next/core-web-vitals + next/typescript)
npm test            # Hesap motoru ve promosyon birim testleri
```

Yazı tipleri (Sora, IBM Plex Sans/Mono) npm paketleriyle projeye gömülüdür; derleme ve çalışma sırasında Google'a istek atılmaz.

**Yönetim paneli:** `http://localhost:3000/yonetim`
- `ADMIN_USERS` tanımlı değilse, yalnızca geliştirme ortamında geçici hesap çalışır: `admin@eisen.local` / `eisen-gelistirme`. Bu hesap yayın ortamında hiçbir zaman çalışmaz.
- Gerçek kullanıcı eklemek için: `npm run admin:hash -- "GüçlüŞifre"` → çıkan özeti `ADMIN_USERS` içine yazın. Yayında `SESSION_SECRET` en az 32 karakter olmalıdır.

## Sayfalar

| Bölüm | Yol |
|---|---|
| Ana sayfa | `/` |
| Hakkımızda | `/hakkimizda` |
| Üretim ve kalite | `/uretim-ve-kalite` |
| Sertifikalar ve referanslar | `/sertifikalar` (yalnızca `src/content/certificates.ts` doluysa yayımlanır; şu an kapalı) |
| Kullanım alanları | `/cozumler`, `/cozumler/[slug]` (eisenenergy.com'daki 4 odak alanı) |
| Ürün kataloğu | `/urunler` (kategori, arama, teknoloji/satış şekli/stok filtresi, sıralama) |
| Ürün detayı | `/urunler/[slug]` |
| Sepet / misafir ödeme | `/sepet`, `/odeme` |
| Sipariş tamamlandı / takip | `/siparis-tamamlandi`, `/siparis-takip` (numara + e-posta ile, hesapsız) |
| Proje takip | `/proje-takip` (teklif talebinden sonra verilen takip numarasıyla; yalnızca aşama) |
| Akıllı proje oluşturucu | `/proje-olustur` (7 adım: metin → alan → yükler → gerilim/süre → ortam → kontrol → sonuç + teklif) |
| Bilgi merkezi | `/bilgi-merkezi`, `/bilgi-merkezi/[slug]` |
| SSS / İletişim | `/sss`, `/iletisim` |
| Yasal şablonlar | `/yasal/[slug]` (KVKK, çerez, mesafeli satış, iade/teslimat, kullanım koşulları) |
| Yönetim | `/yonetim` (genel bakış, proje talepleri, siparişler, ürün ve stok, mesajlar, ayarlar ve kayıtlar) |

## Çalışan özellikler

- Ortak başlık, açılır menüler, mobil çekmece menü, sepet çekmecesi, alt bilgi.
- Enerji devre çizgisi arka planı (canvas): sekme gizliyken durur, mobilde çizgi sayısı azalır, `prefers-reduced-motion` açıksa sabit tek kare çizer. Kaydırınca görünme, kart hover, buton ve adım geçiş animasyonları da bu ayara uyar.
- Sepet tarayıcıda saklanır. Fiyatlar sunucuda katalogdan **yeniden hesaplanır**; istemciden gelen fiyat kabul edilmez. Teklif ile satılan veya stokta olmayan ürünler ödemeye alınmaz.
- Misafir ödeme: iletişim, teslimat ve fatura bilgileri, KVKK ve mesafeli satış onayı. Sonunda sipariş numarası üretilir (`EE-S-AAGGYY-XXXXX`).
- Proje oluşturucu: serbest metin yorumlama, cihaz listesi veya toplam değerle yük girişi, eksik/çelişkili bilgi kontrolü, müşteri sonuç sayfası (özet, teknoloji, gerilim, kapasite aralığı, ekipman, gerekçeler, varsayımlar, doğrulanacaklar), yazdırma/PDF ve üyeliksiz teklif talebi (`EE-P-…`).
- **İki ayrı rapor:** Müşteriye yalnızca teknik özet gider. Şirket içi mühendislik raporu (paket taslağı, bileşen listesi, hesaplar, maliyet/tedarik notu) sunucuda üretilir, sadece yönetim panelinde görünür. Ne müşteri yanıtına ne de müşteri e-postasına eklenir.
- Hesaplar deterministiktir (`src/lib/sizing/engine.ts`). Tüm varsayımlar tek dosyada durur (`src/lib/sizing/assumptions.ts`) ve mühendis onayı bekler. Yapay zekâ yalnızca metni alanlara çevirir, sayısal tasarım kararı vermez.
- Yönetim paneli:
  - Talepleri listeleme, arama ve filtreleme; durum, sorumlu ve şirket içi not güncelleme; geçmiş; JSON ve CSV dışa aktarma.
  - Sipariş ve ödeme durumu yönetimi; talep veya sipariş durumu değişince müşteriye otomatik kısa e-posta (SMTP).
  - Ürün fiyatı, satış şekli, stok ve yayın durumu düzenleme.
  - İletişim mesajları, e-posta gönderim kayıtları, işlem (audit) kayıtları ve entegrasyon durumu.
- Güvenlik: HMAC imzalı httpOnly/SameSite=strict oturum çerezi, middleware ve sayfa düzeyinde çift kontrol, aynı kaynak (CSRF) kontrolü, scrypt şifre özeti, giriş/form hız sınırları, bal küpü alanı, istek boyutu sınırı, güvenlik başlıkları. `/yonetim` arama motorlarına kapalıdır.
- Erişilebilirlik: görünür odak halkaları, içeriğe atla bağlantısı, etiketli form alanları ve hata mesajları, klavye ile menü/çekmece (Esc ile kapanır), `aria` durumları.

## Yapılandırma bekleyen servisler

| Servis | Durum | Gerekli ayar |
|---|---|---|
| **Ödeme** | **Test modu.** Gerçek tahsilat yapılmaz; siparişler "test" olarak işaretlenir ve arayüzde açıkça belirtilir. | Sağlayıcı seçilince `src/lib/payments` altındaki adaptör yazılmalı. `PAYMENT_PROVIDER` girilip adaptör yoksa ödeme adımı kapanır. |
| **E-posta + doğrulama kodu** | **Sağlayıcı seçilmedi.** Yapılandırılmadıkça hiçbir e-posta gönderilmez ve proje talebindeki adres doğrulanamaz; talep yine kaydedilir, site ve panel bunu açıkça gösterir. `EMAIL_TEST_MODE=1` ile iletiler gönderilmeden `.data/outbox` klasörüne yazılır. Kurulum: **docs/EPOSTA_KURULUM.md** | SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` · veya API: `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` · ortak: `MAIL_FROM`, `NOTIFY_PROJECTS_TO`, `NOTIFY_ORDERS_TO`, `VERIFICATION_SECRET` |
| **Promosyon kodları** | Altyapı hazır, onaylı kural yok. Ödeme sayfasındaki alan "henüz etkin değil" olarak görünür; hiçbir kod kabul edilmez. | Kurallar `src/content/promotions.ts` dosyasına eklenir |
| **Yapay zekâ** | Anahtar yoksa kural tabanlı yorumlayıcı çalışır (arayüzde belirtilir). | `ANTHROPIC_API_KEY` (isteğe bağlı `ANTHROPIC_MODEL`) |
| **Veritabanı** | Upstash Redis adaptörü hazır (`src/lib/store/redis.ts`). Redis tanımlı değilse yerelde `.data/` JSON dosyaları kullanılır. Vercel'de Redis yoksa kayıtlar alınmaz ve kullanıcıya açık mesaj gösterilir. | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Vercel → Storage → Upstash for Redis) |
| **Yönetici hesapları** | Geliştirmede geçici hesap kullanılır. | `ADMIN_USERS`, `SESSION_SECRET` |
| **Hız sınırı** | Bellek içi (tek sunucu). | Çok sunucuda Redis/Upstash gibi paylaşımlı bir depo |

## Örnek veya geçici içerik

- **Ürünlerin tamamı örnektir** (`src/content/products.ts`): adlar, teknik değerler, fiyatlar ve stok durumları gerçek değildir. Arayüzde "Örnek ürün" / "Örnek fiyat" olarak işaretlidir.
- Ürün görselleri temsili SVG çizimlerdir. Gerçek fotoğraflar geldiğinde ürün verisine görsel alanı eklenmelidir.
- Hakkımızda ile üretim ve kalite sayfalarında doğrulanmamış kabiliyet, tesis, sertifika veya referans bilgisi **yoktur**; ilgili yerlerde "doğrulanmış içerik bekleniyor" işareti bulunur.
- Bilgi merkezi makaleleri genel teknik bilgidir ve "taslak" olarak işaretlidir.
- Yasal sayfalar yalnızca bölüm şablonudur ve "yayıma hazır değil" uyarısı taşır.
- Logo, sağlanan görsellerden koyu zemin için şeffaflaştırılarak üretilmiştir (`public/brand`).

## Vercel'e yayınlama

1. Vercel → proje → **Storage** → **Upstash for Redis** (Marketplace) ekleyin ve projeye bağlayın. `KV_REST_API_URL` ve `KV_REST_API_TOKEN` otomatik tanımlanır.
2. **Settings → Environment Variables** bölümüne ekleyin:
   - `SESSION_SECRET` (en az 32 karakter)
   - `ADMIN_USERS` (`npm run admin:hash` ile üretilen özetle)
   - `SITE_URL` (ör. `https://eisenenergy.vercel.app`)
   - E-posta için `SMTP_*` **veya** `EMAIL_PROVIDER` + `RESEND_API_KEY`, ayrıca `MAIL_FROM`, `NOTIFY_*`, `VERIFICATION_SECRET` (bkz. docs/EPOSTA_KURULUM.md)
3. Değişkenleri ekledikten sonra yeniden dağıtın (**Redeploy**). Ortam değişkenleri yalnızca yeni dağıtımda devreye girer.
4. `/yonetim/ayarlar` sayfasında "Veri deposu: Upstash Redis (kalıcı)" yazdığını kontrol edin.

Neden gerekli: Vercel'de uygulama sunucusuz çalışır ve dosya sistemi salt okunurdur. `.data/` klasörüne yazılamaz, yazılabilen `/tmp` ise geçicidir ve sunucu örnekleri arasında paylaşılmaz.

Bilinen sınır: Hız sınırlayıcı bellek içidir ve her sunucu örneğinde ayrı sayar. Daha sıkı koruma için Redis tabanlı bir sınırlayıcıya geçilebilir.

## Bu sürümde yapılan değişiklikler

### Sipariş öncesi e-posta doğrulaması ve durum e-postası kuralları
- Ödeme formunda "Doğrulama kodu gönder" → 6 haneli kod → "Doğrula ve siparişi tamamla". Sipariş kaydı ve "siparişiniz alındı" e-postası yalnızca doğrulanmış adres için oluşur. Doğrulama 30 dk içinde ve tek sipariş için geçerlidir; adres değişirse yeni kod gerekir (`lib/services/orderVerification.ts`, `/api/orders/verify`, `/api/orders/verify/confirm`).
- E-posta teslim yolu tanımlı değilse doğrulama adımı atlanır, sipariş "doğrulanamadı" olarak işaretlenir ve onay e-postası gönderilmez (arayüzde belirtilir).
- Panel durum e-postaları (iş kuralı, `lib/services/admin.ts`): sipariş → hazırlanıyor / kargoya verildi / teslim edildi / iptal edildi; proje → incelemede / teklif gönderildi / kabul edildi / kapatıldı. Diğer geçişlerde panel "bu aşama için e-posta gönderilmez" der.
- Proje onay e-postası artık talebin kısa özetini de içerir.

### Çok dilli site (Türkçe · English · Deutsch)
- Türkçe öneksiz kalır (`/urunler`); İngilizce `/en/urunler`, Almanca `/de/urunler`. **Mevcut adresler ve iç bağlantılar değişmedi**; aynı Türkçe yol adları her dilde kullanılır. `/tr/...` adresleri kalıcı olarak öneksiz adrese yönlenir.
- Yaklaşım: `src/i18n/` — ad alanı başına sözlük dosyaları (`dict/*.ts`, `dict({ tr, en, de })`). TypeScript her dilde aynı anahtarları zorunlu tutar; `tests/i18n.test.ts` anahtar ve `{yer tutucu}` uyumunu ayrıca denetler. Yeni metin = sözlüğe bir anahtar.
- İçerik dosyaları (`content/*.ts`) üç dilde metin taşır; ürün kodları, fiyat ve stok dilden bağımsızdır.
- Çevrilenler: gezinme, düğmeler, formlar ve doğrulama mesajları, sunucu hata mesajları (istek `x-eisen-locale` başlığıyla dil bildirir), proje oluşturucu ve müşteri raporu, takip ekranları, sepet/ödeme, yönetim paneli arayüzü, müşteri e-postaları, "doğrulanacak / örnek" etiketleri, 404.
- Bilinçli istisnalar: şirket içi mühendislik raporu, iç notlar ve panel geçmiş açıklamaları Türkçe üretilir (iç ekip dili); şirkete giden bildirim e-postaları Türkçedir. Serbest metin yorumlayıcı en iyi Türkçe metinde çalışır (arayüzde belirtilir). Sipariş satırlarındaki ürün adı Türkçe katalogdan kaydedilir; takip ekranında ziyaretçinin dilinde gösterilir.
- Dil seçici: başlıkta klavye/ekran okuyucu uyumlu açılır menü (`aria-expanded`, `aria-controls`, `lang`, `hreflang`, Esc ile kapanır, odak yönetimi), mobil menüde ve alt bilgide satır içi liste. Dil değişince aynı sayfanın karşılığına gidilir; sorgu parametreleri korunur.
- SEO: `<html lang>`, her sayfada dile göre başlık/açıklama, kanonik adres, `hreflang` (tr/en/de/x-default) alternatifleri, Open Graph `locale`/`alternateLocale`, üç dilli `sitemap.xml` (alternatiflerle), dil önekli yolları da kapsayan `robots.txt`.
- Para, sayı ve tarih biçimleri arayüz diline göre (`tr-TR`, `en-GB`, `de-DE`); para birimi ticari ayardan (`NEXT_PUBLIC_CURRENCY`) gelir.

### Hero: dar ekranlarda düzen
- Yerleşim artık ekran genişliğine değil, hero'nun **kendi genişliğine** bağlı (CSS container query). İki sütuna yer kalmadığında metin tek sütuna geçer, **animasyonlu görsel tamamen kaldırılır** ve yerine tasarımla uyumlu **sabit** devre çizgili arka plan gösterilir.
- Ek güvence: `ResizeObserver` ızgaranın gerçekten dikey yerleşime geçtiğini (yakınlaştırma, büyük yazı tipi vb.) algılayıp aynı sabit duruma geçirir (`data-stacked`).
- Yatay taşma ve metin üstüne binme yok (1440, 1000, 820, 390 ve 360 px genişlikte doğrulandı). `prefers-reduced-motion` açıkken görsel tamamlanmış, hareketsiz hâliyle gösterilir. Diğer sayfaların arka plan animasyonları değişmedi.

### E-posta doğrulama kodu (proje talebi)
- Teklif formu gönderilince talep **önce kaydedilir**, sonra formdaki adrese 6 haneli kod gider. Kod girilince adres "doğrulandı" olur, takip numarası üretilir ve ekranda + onay e-postasında verilir; şirkete kısa bildirim gider.
- **Müşteri hesabı değildir:** oturum, giriş veya profil oluşturulmaz.
- Güvenlik: Web Crypto ile eşit dağılımlı rastgele kod; veritabanında yalnızca sunucu sırrıyla HMAC-SHA256 özeti; 10 dk geçerlilik; tek kullanım; kod başına 5 yanlış deneme; 60 sn yeniden gönderim beklemesi; talep başına 5, adres başına saatte 6 gönderim; IP hız sınırları; sabit zamanlı karşılaştırma. Kod hiçbir yanıtta, logda veya e-posta kaydında yer almaz (e-posta konusu kod içermez).
- Gönderim başarısızsa talep silinmez, `submissionId` sayesinde mükerrer talep oluşmaz; kullanıcı açık hata ve "yeni kod gönder" seçeneği görür.
- E-posta yapılandırılmamışsa arayüz e-posta gönderilmiş gibi **davranmaz**: talep "doğrulanamadı" olarak kaydedilir, ziyaretçi talebini izleyebilsin diye takip numarası bir kez ekranda gösterilir.
- Panelden durum değişikliği e-postası yalnızca doğrulanmış adrese gider (doğrulama öncesi oluşturulmuş eski kayıtlar hariç). Panelde doğrulama rozeti, dil, CSV'de doğrulama sütunu ve "Doğrulanmamış e-posta" göstergesi var.
- E-posta teslimi: SMTP (nodemailer, 587'de STARTTLS zorunlu) veya isteğe bağlı **HTTP API (Resend)** uyarlaması (`Idempotency-Key` ile). Seçim ve kurulum: **docs/EPOSTA_KURULUM.md**.
- Testler: `tests/verification.test.ts` (sahte posta kutusu, gerçek adrese gönderim yok) ve `tests/i18n.test.ts`.


### 1. Proje oluşturucu: düzenle ve doğrudan sonuca dön
- Kontrol adımındaki **Düzenle** düğmesi yalnızca ilgili adımı açar. Diğer adımlar kilitlenir ve üstte "Yalnızca bu adımı düzenliyorsunuz" bandı görünür.
- Önceki cevaplar korunur. Eksik veya çelişkili alanlar sarı çerçeve, açıklama ve `aria-invalid` ile işaretlenir; kullanıcı alanı değiştirince işaret kalkar.
- **Kaydet ve sonuca geç** analizi sunucuda yeniden çalıştırır. Sorun kalmadıysa tamamlanmış adımları dolaşmadan doğrudan sonuca gider; kaldıysa kontrol ekranında yalnızca kalanlar listelenir.
- Uçtan uca testte doğrulandı: kullanım alanı ve sıcaklık eksikken iki ayrı düzeltme yapıldı ve akış doğru sonuca ulaştı.

### 2. Kullanılabilir kapasite hesabı (DoD) — araştırma ve düzeltme
Eski hesapta DoD sabit (%90 LFP / %85 NMC) ve DC verimi %95 olarak kullanılıyordu. Sonuç ekranında "Toplam verim %95" görünüyordu ve bu, kullanılabilir kapasiteyle karışabiliyordu. %95'i destekleyen evrensel bir kaynak bulunmadı. Kaynaklar arasındaki fark büyük:

| Kaynak | Bulgu |
|---|---|
| PNNL / DOE, *Grid Energy Storage Technology Cost and Performance Assessment 2020* (Lithium-ion Methodology, DOE/PA-0204) | LFP'nin tipik olarak "%80 DOD'de 2.000 çevrim" sağladığı belirtilir; çevrim ve takvim ömrü varsayımları %80 DOD esaslıdır. Sistem gidiş-dönüş verimi %86 alınmıştır. |
| NREL Annual Technology Baseline 2024, *Utility-Scale PV-Plus-Battery* | Bataryanın 78 MW nominal (etiket) gücüne karşılık 60 MW kullanılabilir olarak modellendiği; şarj durumu ve verim kısıtları sonrası kullanılabilir enerjinin nominalden düşük kaldığı belirtilir. Nominal ve kullanılabilir ayrımına birincil örnektir. |
| Victron Energy LiFePO4 Smart batarya veri sayfası | Çevrim ömrü "%80 DoD'de 2.500" (ömür sonu: kapasite ≥ nominalin %80'i), gidiş-dönüş enerji verimi %92. |
| EPEVER 51,2 V 100 Ah LFP veri sayfası | "Önerilen deşarj derinliği %80." |
| BSL B-LFP48-170E veri sayfası | 8.908 Wh nominal, 8.017 Wh kullanılabilir, DoD %90. |
| Tesla Powerwall 2 veri sayfası | 14 kWh toplam, 13,5 kWh kullanılabilir (≈ %96). Yalnızca o ürüne özgü bir beyan. |

**Seçilen yaklaşım** (`src/lib/sizing/assumptions.ts`, birim testleri `tests/engine.test.ts`):
- **Yük enerjisi**: E = max(sürekli güç × çalışma süresi, günlük enerji × otonomi).
- **Kullanılabilir enerji ihtiyacı** = E / (η × k_T). Verim (η) DoD'den ayrıdır:
  - batarya deşarj verimi %96 (Victron'daki %92 gidiş-dönüş veriminden √0,92 olarak türetildi),
  - DC dağıtım verimi %98 (geçici varsayım),
  - inverter verimi %90 (geçici varsayım; yalnızca inverter mimaride varsa uygulanır).
- **Nominal kapasite** = kullanılabilir enerji / kullanılabilir oran. Ürün seçilmediği için **%80–%90 aralığı** kullanılır: alt sınır PNNL, Victron ve EPEVER'e, üst sınır ESS sınıfı LFP veri sayfalarına dayanır. Sonuç tek değer yerine aralık olarak verilir.
- Gerçek ürün seçildiğinde veri sayfasındaki oran `productUsableFraction` olarak girilir; garanti koşullarındaki DoD sınırı aşılmamalıdır. %95 gibi yüksek oranlar yalnızca o ürünün belgesi beyan ediyorsa kullanılır.
- Her değer "kaynaklı / türetilmiş / geçici varsayım" etiketi taşır. Sonuç ekranında "Hesapta kullanılan değerler ve kaynakları" tablosu bulunur.
- Yaşlanma ve büyüme payı varsayılan olarak **eklenmez**; raporda bu açıkça belirtilir. Sıcaklık katsayıları ve hücre değerleri geçici varsayımdır.

### 3. İnverter bağlama göre
- İnverter yalnızca şu durumlarda gösterilir: AC yük "Evet" seçilmişse veya AC durumu belirsizken uygulama tipik olarak AC çıkış içeriyorsa (depolama, güneş, karavan, denizcilik, diğer).
- Mikromobilite, endüstriyel DC ekipman ve saha sistemlerinde inverter satırı, ekipmanı, bileşeni ve invertere özel eksik bilgi uyarısı gösterilmez.
- İnverter gücü yalnızca kullanıcının verdiği eşzamanlı güçten hesaplanır. Günlük enerjiden güç **türetilmez**; bu durumda "Güç bilgisi gerekli" gösterilir.
- Kalkış gücü verilmemişse tepe değer "Tahmin — doğrulanmalı" etiketiyle gösterilir ve eşzamanlı yük ile kalkış akımıyla doğrulanması gerektiği yazılır.

### 4. Arka plan animasyonu
Çizgi hızı yaklaşık yarıya indi (0,3–0,75 px/kare). Dönüş aralıkları uzadı, çizgi sayısı azaldı (masaüstü 16 → 9, tablet 11 → 6, mobil 7 → 4) ve parlaklık düşürüldü.

### 5. Takip numarasıyla proje durumu (`/proje-takip`)
- Teklif talebinde, proje numarasından **ayrı** bir takip numarası üretilir: `EE-T-XXXX-XXXX-XXXX-XXXX`, 16 karakter, 31 harfli alfabe, yaklaşık 79 bit rastgelelik.
- Numara müşteriye bir kez ekranda ve e-postada verilir. Sistemde yalnızca SHA-256 özeti saklanır; numaranın kendisi yönetici panelinde de görülemez.
- Yanıtta yalnızca aşama, tarih ve aşama geçmişi bulunur. İletişim bilgileri, notlar ve raporlar gösterilmez.
- Hatalı biçim ile kayıt yok durumu aynı mesajı alır. Hız sınırı IP başına 10 dakikada 10 istektir.
- Panelde her iç durum tek bir müşteri aşamasına eşlenir (`publicProjectStage`, `src/lib/store/types.ts`). Panel, seçilen durumun müşteriye nasıl görüneceğini gösterir.
- Bu sürümden önce oluşturulmuş kayıtların takip numarası yoktur.

### 6. Promosyon kodu
- Ödeme özetinde açılır, erişilebilir bir alan eklendi ("Promosyon kodunuz var mı?").
- Kod hem önizlemede (`/api/promo`) hem sipariş oluştururken sunucuda doğrulanır. İndirim, sunucunun katalogdan hesapladığı ara toplama uygulanır; tarayıcıdan gelen tutar veya oran kullanılmaz.
- Desteklenen koşullar: yüzde veya sabit tutar, geçerlilik tarihleri, alt tutar, kullanım sınırı.
- Onaylı kural olmadığı için alan devre dışıdır ve "henüz tanımlanmadı" yazar.
- Test modunda sipariş ekranı artık "Test siparişi kaydedildi; ödeme alınmadı, teslimat başlatılmaz" diyor. Gönder düğmesinin metni "Test siparişi oluştur (ödeme alınmaz)" oldu.

### 7. Yönetim paneli durum e-postaları (SMTP)
- Gmail API kaldırıldı; e-posta yalnızca sunucu tarafı SMTP (nodemailer) ile gönderilir. Kimlik bilgileri yalnızca ortam değişkenlerinde durur.
- Talep veya siparişin **durumu gerçekten değiştiğinde** müşteriye kısa bir güncelleme gider. Yalnızca not, sorumlu veya ödeme durumu değişikliği e-posta göndermez.
- E-postalarda iç notlar ve mühendislik raporu yer almaz.
- SMTP yoksa kayıt yine kaydedilir ve panelde açık uyarı çıkar. Her deneme "Ayarlar ve kayıtlar" sayfasında görünür.
- Testler gerçek müşteri adresi kullanılmadan yapıldı: SMTP kapalıyken "yapılandırılmadı" uyarısı, `EMAIL_TEST_MODE=1` ile `.data/outbox` yazımı.

## Müşteriden netleştirilecek kararlar

1. **Hedef pazar:** Türkiye, Avrupa veya çoklu pazar mı? Arayüz üç dilde (tr/en/de); para birimi tek (`NEXT_PUBLIC_CURRENCY`, şu an `TRY`). İngilizce/Almanca metinlerin ana dil kontrolü önerilir.
2. **Satış modeli:** Fiyat herkese açık mı, teklif ile mi, yoksa ürün bazlı karma mı? (Altyapı ürün bazında ikisini de destekler.)
3. **Ödeme sağlayıcısı:** Hangi sağlayıcı kullanılacak, taksit ve iade beklentileri neler?
4. **Vergi gösterimi:** Fiyatlar KDV dahil mi? (`commerceConfig.pricesIncludeTax` şu an "netleştirilecek".)
5. **Kargo ve teslimat:** Bölgeler, kargo firması, ücret hesabı, teslimat süreleri ve lityum batarya sevkiyat koşulları. (Şu an toplam tutara kargo eklenmiyor.)
6. **Ürün verisi:** Onaylı ürün listesi, teknik tablolar, fotoğraflar, stok ve garanti bilgileri.
7. **Mühendislik onayı:** Hesaplama varsayımları (%80–%90 DoD aralığı, verimler, sıcaklık katsayıları, inverter payı), hücre tercihleri, ömür sonu kapasite kriteri ve yaşlanma payı (`assumptions.ts`, `ASSUMPTIONS_APPROVED`). Ürün seçildiğinde veri sayfası oranı ve garanti DoD sınırı.
8. **Teklif operasyonu:** Sorumlular, durum akışı, yanıt süresi beklentisi ve bildirim alıcıları.
9. **Kurumsal içerik:** Şirket tanıtım metni, telefon, adres, sosyal medya, sertifika ve referans kanıtları.
10. **Hukuki metinler:** KVKK, çerez, mesafeli satış, iade/teslimat ve kullanım koşulları (hukuk danışmanı onayıyla).
11. **Promosyon kampanyaları:** Onaylı kodlar, indirim türü ve oranı, geçerlilik tarihleri, alt tutar, kullanım sınırı, diğer kampanyalarla birleşme kuralı ve iade durumunda indirimin nasıl ele alınacağı.
12. **E-posta sağlayıcısı (henüz seçilmedi):** SMTP mi API mi, gönderici adres, SPF/DKIM/DMARC kayıtları, bildirim alıcıları ve KVKK metninin doğrulama bölümü (bkz. docs/EPOSTA_KURULUM.md §9).
13. **Altyapı:** Barındırma ortamı (sunucu tarafı uygulama ve veritabanı desteği), alan adı/DNS ve gönderici e-posta hesabı.

## Kod yapısı

```
src/
  app/(site)/…          Herkese açık sayfalar (ince sayfa dosyaları)
  app/yonetim/…         Yönetici girişi ve korumalı panel
  app/api/…             Route handler'lar (form, sipariş, proje, yönetim)
  components/           Ortak bileşenler (başlık, alt bilgi, simgeler, görseller)
  features/             Sayfa görünümleri: corporate, shop, builder, admin
  content/              Düzenlenebilir içerik: ürünler, çözümler, makaleler, SSS, yasal
  lib/sizing/           Boyutlandırma motoru, varsayımlar, ortak yardımcılar
  lib/services/         İş mantığı (sipariş, proje, iletişim, yönetim, katalog)
  lib/store/            Depolama arayüzü + JSON dosya / bellek / Upstash Redis uygulamaları
  i18n/                 Dil yapılandırması, sözlükler (dict/), istemci/sunucu yardımcıları, SEO
  lib/email|payments|ai|auth/   Entegrasyon noktaları
  styles/               Tasarım belirteçleri ve bileşen stilleri
preview/                Tarayıcı önizlemesi (aynı bileşenler, sahte API) — yayına dahil değildir
```
