# E-posta kurulum rehberi (teknik olmayan site sahibi için)

Bu rehber, sitenin e-posta göndermesini ve proje talebindeki e-posta adresinin **tek kullanımlık kodla doğrulanmasını** nasıl açacağınızı anlatır. Kod yazmanız gerekmez; yalnızca bir hizmet seçip birkaç ayarı `.env.local` dosyasına (yerelde) veya Vercel'in **Environment Variables** ekranına (yayında) gireceksiniz.

> **Şu anki durum:** Henüz bir e-posta sağlayıcısı seçilmedi. Site bu yüzden e-posta **göndermiyor**. Proje talepleri yine kaydediliyor, ancak e-posta adresleri doğrulanamıyor; site ve yönetim paneli bunu açıkça gösteriyor ("E-posta yapılandırılmadı"). Aşağıdaki kararları verdiğinizde sistem hazır.

---

## 1. İki farklı e-posta türü var

| | **Bildirim e-postası** | **Doğrulama kodu e-postası** |
|---|---|---|
| Ne işe yarar? | Bilgi verir: "talebiniz alındı", "teklif hazırlanıyor", şirkete "yeni talep var" | Formdaki e-posta adresinin gerçekten o kişiye ait olduğunu kanıtlar |
| Kime gider? | Müşteriye (yalnızca doğrulanmış adrese) veya şirket ekibine | Yalnızca proje talebi formuna yazılan adrese |
| İçerik | Proje numarası, takip numarası, aşama bilgisi | 6 haneli kod, 10 dakika geçerli, tek kullanımlık |
| Hesap oluşturur mu? | Hayır | **Hayır.** Sitede müşteri hesabı, giriş veya profil yoktur. Kod yalnızca o talepteki adresi doğrular. |

**Sitede e-postanın kullanıldığı yerler:**

| Olay | Kime | Ne zaman |
|---|---|---|
| Sipariş doğrulama kodu | Alıcı | Ödeme formunda "Doğrulama kodu gönder" düğmesine basınca. Kod doğrulanmadan sipariş oluşmaz. |
| "Siparişiniz alındı" + sipariş numarası + ürün listesi | Alıcı | Kod doğru girilip sipariş oluşunca |
| Sipariş durum güncellemesi | Alıcı | Panelde durum **Hazırlanıyor, Kargoya verildi, Teslim edildi** veya **İptal edildi** yapılınca |
| Proje doğrulama kodu | Talep sahibi | Teklif formu gönderilince |
| Proje özeti + proje numarası + takip numarası | Talep sahibi | Kod doğru girilince |
| Proje durum güncellemesi | Talep sahibi | Panelde durum yalnızca **İncelemede, Teklif gönderildi, Kabul edildi** veya **Kapatıldı** yapılınca ("Ek bilgi bekleniyor" ve "Teklif hazırlanıyor" iç aşamalardır, e-posta gitmez) |
| Yeni sipariş / yeni proje bildirimi | Şirket ekibi (`NOTIFY_*`) | Sipariş oluşunca / proje e-postası doğrulanınca |

Panelde not veya ödeme durumu değiştirmek e-posta göndermez. Doğrulanmamış adreslere durum e-postası gönderilmez.

Şirkete giden bildirim bilinçli olarak kısadır: proje numarası, iletişim bilgisi, kullanım alanı, doğrulama durumu ve yönetim paneli bağlantısı. **Mühendislik raporu ve iç notlar hiçbir e-postaya konmaz**; yalnızca yetkili girişle panelde görülür.

---

## 2. Hangi hizmeti seçmeliyim? (SMTP mi, API mi?)

Site iki yöntemi de destekler. Seçim sizin; aşağıdaki karşılaştırma karar vermenize yardım eder.

| | **SMTP** | **E-posta API'si (HTTP)** |
|---|---|---|
| Nedir? | Klasik e-posta gönderme protokolü. Kurumsal e-posta hizmetiniz (ör. Google Workspace, Microsoft 365 veya hosting firmanız) genellikle verir. | Transactional e-posta hizmetlerinin (ör. Resend, Postmark, SendGrid, Amazon SES) sunduğu web servis bağlantısı. |
| Ne zaman uygun? | Zaten kurumsal e-posta hizmetiniz varsa, gönderim hacmi düşükse ve ek bir hizmete üye olmak istemiyorsanız. | Site **Vercel** gibi sunucusuz bir ortamda yayındaysa, güvenilir teslim ve gönderim kayıtları istiyorsanız. |
| Dikkat | Vercel, SMTP'nin 25 numaralı portunu engeller; 465 ve 587 açıktır. Sunucusuz fonksiyonlarda bağlantı süresi ve yeniden deneme yoktur. Kişisel Gmail hesapları günlük gönderim sınırına takılabilir. | Hizmete üye olmanız, alan adınızı doğrulamanız ve bir API anahtarı almanız gerekir. Ücretlendirme hizmete göre değişir; güncel fiyatı sağlayıcının sitesinden kontrol edin. |
| Bu sitede hazır mı? | Evet (her SMTP sağlayıcısıyla çalışır). | **Resend** için hazır uyarlama var. Başka bir API sağlayıcısı seçerseniz küçük bir uyarlama yazılması gerekir. |

**Önerimiz:** Site Vercel'de yayında olduğu için bir **e-posta API'si** daha uygundur; Vercel'in kendi rehberi de sunucusuz fonksiyonlardan e-posta için HTTP tabanlı API'leri önerir. Kurumsal e-posta hizmetinizi kullanmak isterseniz **SMTP (587 portu)** de sorunsuz çalışır. Hangisini seçerseniz seçin, gönderen adresinin bulunduğu alan adını (ör. `eisenenergy.com`) sağlayıcıda doğrulamanız gerekir (bkz. bölüm 5).

> Biz sizin adınıza bir sağlayıcı **seçmedik** ve sağlayıcıya özel değer (sunucu adı, port, DNS kaydı) **uydurmadık**. Bu değerleri seçtiğiniz sağlayıcının panelinden alacaksınız.

---

## 3. Sağlayıcıdan almanız gereken bilgiler

**SMTP seçerseniz** sağlayıcınızdan şunları isteyin:

1. **SMTP sunucu adresi** (ör. `smtp.sağlayıcınız.com` biçiminde)
2. **Port**: genellikle `587` (STARTTLS) veya `465` (doğrudan TLS)
3. **Kullanıcı adı** (çoğunlukla e-posta adresinin kendisi)
4. **Parola**: hesabınızda iki adımlı doğrulama açıksa çoğu sağlayıcı normal parola yerine **uygulama parolası** (app password) ister. Normal hesap parolanızı kullanmayın.
5. **Gönderen adres**: göndermeye yetkili olduğunuz bir adres (ör. `bildirim@eisenenergy.com`)

**Resend (API) seçerseniz:**

1. Resend hesabı açın ve alan adınızı ekleyip doğrulayın (bölüm 5).
2. Bir **API anahtarı** oluşturun (yalnızca "gönderme" yetkili olması yeterli).
3. **Gönderen adres**: doğrulanmış alan adınızdan bir adres.

**Her iki durumda:**

- **Şirket bildirim adresi/adresleri**: yeni proje ve sipariş bildirimlerinin gideceği ekip adresleri (ör. `info@eisenenergy.com`).

---

## 4. Girmeniz gereken ayarlar

Yerelde proje klasöründeki `.env.local` dosyasına, yayında ise **Vercel → Proje → Settings → Environment Variables** ekranına girin. Aşağıdaki değerler **örnektir; gerçek anahtar veya parola değildir.**

### Seçenek A — SMTP

```env
SMTP_HOST=smtp.saglayiciniz.com          # sağlayıcınızın verdiği sunucu
SMTP_PORT=587
SMTP_SECURE=                             # 465 kullanıyorsanız true yazın, 587 için boş bırakın
SMTP_USER=bildirim@eisenenergy.com
SMTP_PASS=uygulama-parolasi-buraya       # örnek; gerçek değeri sağlayıcıdan alın
MAIL_FROM="Eisen Energy <bildirim@eisenenergy.com>"
NOTIFY_PROJECTS_TO=info@eisenenergy.com
NOTIFY_ORDERS_TO=info@eisenenergy.com
VERIFICATION_SECRET=en-az-32-karakterlik-rastgele-bir-dizi
```

### Seçenek B — Resend (HTTP API)

```env
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx   # örnek biçim; gerçek anahtarı Resend panelinden alın
MAIL_FROM="Eisen Energy <bildirim@eisenenergy.com>"
NOTIFY_PROJECTS_TO=info@eisenenergy.com
NOTIFY_ORDERS_TO=info@eisenenergy.com
VERIFICATION_SECRET=en-az-32-karakterlik-rastgele-bir-dizi
```

### Ayarların anlamı

| Ayar | Ne işe yarar? | Zorunlu mu? |
|---|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | SMTP sunucusuna bağlanma bilgileri | Seçenek A için evet |
| `EMAIL_PROVIDER`, `RESEND_API_KEY` | Resend API ile gönderim | Seçenek B için evet |
| `MAIL_FROM` | E-postalarda görünen gönderen ad ve adres | Evet |
| `NOTIFY_PROJECTS_TO`, `NOTIFY_ORDERS_TO` | Şirket bildirimlerinin alıcıları (virgülle birden fazla) | Önerilir |
| `VERIFICATION_SECRET` | Doğrulama kodlarının veritabanında **açık değil, özet olarak** saklanması için gizli anahtar | Önerilir (yoksa `SESSION_SECRET` kullanılır) |
| `EMAIL_TEST_MODE` | `1` olursa hiçbir e-posta gönderilmez, iletiler `.data/outbox` klasörüne yazılır | Yalnızca yerel deneme |

`VERIFICATION_SECRET` üretmek için bilgisayarınızda şu komutu çalıştırıp çıkan değeri kopyalayın:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**Güvenlik kuralları:**

- Bu değerlerin hiçbirini `NEXT_PUBLIC_` ile başlatmayın; aksi hâlde tarayıcıya gider.
- Vercel'de parola ve anahtarları **Sensitive / Secret** türünde kaydedin.
- `.env.local` dosyasını kimseyle paylaşmayın ve GitHub'a göndermeyin (proje zaten bu dosyayı hariç tutar).
- Site kodları, parolaları veya API anahtarlarını hiçbir zaman tarayıcıya, loglara veya e-posta kayıtlarına yazmaz. Panelde yalnızca "gönderildi / test / hata" bilgisi görünür.

---

## 5. Alan adı doğrulaması (SPF, DKIM, DMARC)

E-postalarınızın spam'e düşmemesi için gönderen alan adınızı (ör. `eisenenergy.com`) doğrulamanız gerekir. Bu işlem alan adınızın DNS ayarlarına birkaç kayıt eklemekten ibarettir (alan adınızı aldığınız firmanın panelinden veya IT desteğinizden yapılır).

1. **Sağlayıcının panelinde alan adınızı ekleyin.** Sağlayıcı size eklemeniz gereken DNS kayıtlarını (genellikle **SPF** ve **DKIM**, bazen bir doğrulama kaydı) **tam değerleriyle** gösterir. Bu değerleri başka yerden kopyalamayın; yalnızca kendi sağlayıcınızın panelindekileri kullanın.
2. **SPF**: alan adınız adına hangi sunucuların e-posta gönderebileceğini söyler. Alan adınızda zaten bir SPF kaydı varsa (ör. kurumsal e-posta için) yeni bir tane açmayın; sağlayıcının verdiği ifadeyi mevcut kayda ekleyin. Bir alan adında yalnızca bir SPF kaydı olmalıdır.
3. **DKIM**: e-postalarınızı dijital olarak imzalar. Sağlayıcının verdiği kaydı aynen ekleyin.
4. **DMARC**: SPF/DKIM kontrolünden geçemeyen e-postalara ne yapılacağını söyler. Başlangıç için yalnızca raporlayan bir politika (`p=none`) yaygın bir başlangıçtır; IT desteğinizle birlikte karar verin.
5. Sağlayıcı panelinde alan adı **"Verified / Doğrulandı"** görünene kadar bekleyin (DNS değişiklikleri birkaç dakika ile birkaç saat sürebilir).

Google'ın gönderici kurallarına göre Gmail adreslerine e-posta gönderen **herkes** en az SPF veya DKIM kullanmalıdır; günde 5.000'den fazla e-posta gönderenler SPF, DKIM ve DMARC'ın üçünü de kurmalıdır. Bağlantılar TLS ile şifrelenmelidir (sitenin SMTP ayarı 587'de şifrelemeyi zorunlu tutar).

---

## 6. Yerelde test etme (gerçek e-posta göndermeden)

1. `.env.local` dosyasına **yalnızca** şunu ekleyin (SMTP/API alanları boş kalsın):
   ```env
   EMAIL_TEST_MODE=1
   ```
2. Geliştirme sunucusunu yeniden başlatın: terminalde çalışan sunucuyu **Ctrl + C** ile durdurun, ardından:
   ```bash
   npm run dev
   ```
3. `http://localhost:3000/proje-olustur` sayfasında bir proje oluşturup teklif isteyin. Ekranda **"Test modu: e-posta gerçek bir adrese gönderilmedi"** uyarısı çıkar.
4. Proje klasöründeki `.data/outbox` klasörünü açın. En yeni `…project.verification.json` dosyasının içinde 6 haneli kod yazar. Kodu sitedeki alana girin.
5. Doğrulamadan sonra aynı klasörde müşteri onay e-postası (`project.customer`) ve şirket bildirimi (`project.company`) dosyalarını görürsünüz.
6. Yönetim paneli → **Ayarlar ve kayıtlar** sayfasında e-posta kayıtları "Test (gönderilmedi)" olarak görünür. Doğrulama kodları bu kayıtlarda **yer almaz**.

**Gerçek sağlayıcıyla test:** Ayarları girdikten sonra yalnızca **size ait** bir test adresiyle deneyin. Gerçek müşteri adreslerine izinsiz test e-postası göndermeyin. Bazı sağlayıcıların test/sandbox modu vardır (ör. Amazon SES yeni hesapları sandbox'ta başlar ve yalnızca doğrulanmış adreslere gönderebilir); sağlayıcınızın belgelerine bakın.

Ayarları değiştirdikten sonra **her seferinde** sunucuyu yeniden başlatın (yerelde Ctrl + C → `npm run dev`; Vercel'de ayarı kaydedip **Redeploy**).

---

## 7. Yayın öncesi kontrol listesi

- [ ] Sağlayıcı seçildi (SMTP veya API) ve hesap açıldı
- [ ] Gönderen alan adı sağlayıcıda **doğrulandı** (SPF + DKIM eklendi, DMARC kararlaştırıldı)
- [ ] Vercel'de şu değişkenler girildi: `MAIL_FROM`, SMTP alanları **veya** `EMAIL_PROVIDER` + `RESEND_API_KEY`, `NOTIFY_PROJECTS_TO`, `NOTIFY_ORDERS_TO`, `VERIFICATION_SECRET`, `SESSION_SECRET`, `SITE_URL`
- [ ] `EMAIL_TEST_MODE` yayında **boş** (test modu kapalı)
- [ ] Parola/anahtarlar Vercel'de "Sensitive" olarak işaretli; hiçbiri `NEXT_PUBLIC_` ile başlamıyor
- [ ] Redeploy yapıldı; yönetim paneli → Ayarlar'da "E-posta gönderimi" ve "E-posta doğrulama kodu" satırları yeşil
- [ ] Kendi adresinizle uçtan uca deneme: kod geldi mi, spam klasörüne düştü mü, onay e-postası ve takip numarası doğru mu?
- [ ] Şirket bildirimi doğru adrese geldi mi?
- [ ] **KVKK aydınlatma metni** e-posta doğrulaması ve bildirimler için işlenen veriyi (e-posta adresi, doğrulama zamanı, gönderim kayıtları) kapsıyor ve hukuk onayından geçti (sitede taslak bölüm hazır)
- [ ] E-posta sağlayıcısı verinin yurt dışında işlenmesine yol açıyorsa bu durum hukuk danışmanınızla değerlendirildi
- [ ] Teslim edilebilirlik: sağlayıcı panelinde geri dönen (bounce) ve şikâyet oranları izleniyor

---

## 8. Güvenlik özellikleri (bilgi için)

- Kodlar güvenli rastgele üretilir, **10 dakika** geçerlidir ve **tek kullanımlıktır**.
- Veritabanında kodun kendisi değil, gizli anahtarla alınmış özeti (HMAC-SHA256) saklanır.
- Bir kod için en fazla **5 yanlış deneme** yapılabilir; sonra yeni kod istenmelidir.
- Yeni kod istemek için **60 saniye** beklenir; bir talep için en fazla 5 kod gönderilir; aynı adrese saatte en fazla 6 kod gider. Ayrıca IP başına istek sınırları vardır.
- Kod gönderilemezse talep **silinmez**, mükerrer talep **oluşturulmaz**; kullanıcı açık bir hata mesajı ve "yeni kod gönder" seçeneği görür.
- Adres doğrulanmadan talep "doğrulandı" sayılmaz ve panelden durum değişikliği e-postası doğrulanmamış adrese gönderilmez.

---

## 9. Sizden beklenen kararlar

1. **Sağlayıcı:** SMTP mi (hangi hizmet?), API mi (Resend veya başka bir hizmet)?
2. **Gönderen adres:** Örn. `bildirim@eisenenergy.com` veya `noreply@…` (yanıtlar şirket adresine yönlendirilir).
3. **Bildirim alıcıları:** Proje ve sipariş bildirimleri hangi adreslere gitsin?
4. **DNS erişimi:** `eisenenergy.com` alan adının DNS ayarlarını kim yapacak?
5. **Hukuki metin:** KVKK aydınlatma metninin e-posta doğrulaması bölümü kim tarafından onaylanacak?

---

## Kaynaklar

- Vercel — Can I use SMTP with Vercel?: https://vercel.com/kb/guide/serverless-functions-and-smtp
- Vercel — How to send emails from an application on Vercel: https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel
- Google — Email sender guidelines: https://support.google.com/mail/answer/81126
- Google — Email sender guidelines FAQ: https://support.google.com/mail/answer/14229414
- Google Workspace — SMTP relay: https://support.google.com/a/answer/176600
- Google Workspace — Gmail sending limits: https://support.google.com/a/answer/166852
- Resend — Send email API: https://resend.com/docs/api-reference/emails/send-email
- Resend — Idempotency keys: https://resend.com/docs/dashboard/emails/idempotency-keys
- MDN — One-time passwords (`autocomplete="one-time-code"`): https://developer.mozilla.org/en-US/docs/Web/Security/Authentication/OTP
- Duende — Security best practices (OTP deneme/gönderim sınırları): https://docs.duendesoftware.com/identityserver/usermanagement/fundamentals/security/
- GitLab — Email one-time passwords: https://docs.gitlab.com/development/email_one_time_passwords
- Open Government Products — Implementing email OTP: https://eng-curriculum.open.gov.sg/docs/authentication/guides/implementing-email-otp
