# AternosSMP Node.js bot backend

Bu proje iki ayrı Mineflayer botu ve web sitenin çağırabileceği küçük bir API içerir.

- `Site_Report`: `/report <şikayet edilen oyuncu> <tür: açıklama>`
- `Site_Market`: `/report <ürün> <satın alan oyuncu>`

## 1) Gereksinimler

- Node.js 20 veya üstü
- Minecraft sunucusu açık ve erişilebilir olmalı
- Sunucu `online-mode=false` ise `MC_AUTH=offline` kullanılabilir
- Sunucunun sahibi/yöneticisi olarak bu bot adlarının girişine izin vermelisin

**Önemli cracked/offline-mode uyarısı:** Offline-mode sunucularda kullanıcı adları çevrimiçi hesapla doğrulanmaz. Bu bot adlarının başkası tarafından taklit edilmesini önlemek için sunucu erişimini/izinlerini koru; botları yalnızca kendi sunucunda kullan. Bu proje herhangi bir oyuncu hesabını ele geçirmez veya premium doğrulamasını atlatmaz; sadece sunucunun offline-mode girişini kullanır.

## 2) Yerelde test

```bash
npm install
```

`.env.example` dosyasını `.env` olarak kopyala ve değerleri düzenle:

```env
MC_HOST=aternossmpAT.aternos.me
MC_PORT=25565
MC_AUTH=offline
MC_VERSION=
REPORT_BOT_NAME=Site_Report
MARKET_BOT_NAME=Site_Market
PORT=3000
ADMIN_API_KEY=buraya-uzun-rastgele-bir-anahtar
SITE_ORIGIN=
```

Ardından:

```bash
npm start
```

Kontrol:
`GET http://localhost:3000/health`

## 3) Report API

`POST /api/report` JSON örneği:

```json
{
  "reporter": "Mehmet123",
  "reported": "Oyuncu456",
  "type": "Hile",
  "reason": "Duvar arkasından vuruyor"
}
```

Bu endpoint basit IP rate-limit içerir. Herkese açmadan önce Cloudflare Turnstile/reCAPTCHA, daha güçlü kötüye kullanım önlemleri ve sunucu logları ekle.

## 4) Market API — ödeme entegrasyonu henüz yok

`POST /api/admin/market-notification` çağrısı `x-admin-key` başlığı ister:

```json
{
  "paid": true,
  "product": "ELITE",
  "username": "Mehmet123"
}
```

Bu endpoint'i doğrudan web tarayıcısından çağırma ve `ADMIN_API_KEY` değerini Netlify HTML/JS dosyalarına koyma. Gerçek ödeme sağlayıcısı bağlandığında yalnızca backend, sağlayıcının imzalı webhook'unu doğrulayıp ödemenin kesinleştiğini gördükten sonra bu endpoint mantığını çalıştırmalı. Şu an örnek ödeme doğrulaması içermez; sahte `paid:true` isteğiyle ürün teslim edilmemelidir.

## 5) Hosting

Bu Node.js uygulamasını sürekli çalışan Node.js hosting/VPS üzerinde çalıştır. Netlify statik site barındırır; Mineflayer botlarını orada sürekli çalıştıramaz. Hosting ortam değişkenlerine `.env` değerlerini gir; `.env` dosyasını GitHub'a veya herkese açık yere yükleme.

Aternos sunucusu kapalıysa bot bağlanamaz. Aternos'un bot/otomatik bağlantı politikalarını ve dış bağlantı erişimini kontrol et. Sunucuya bağlantı reddedilirse hosting değiştirmek tek başına bunu çözmeyebilir.

## 6) Komut biçimini doğrula

Bu örnek şu komut biçimini varsayar:
- `/report <oyuncu> <reason...>`
- market bildirimi için `/report <ürün> <oyuncu>`

Kullandığın report eklentisi farklı sözdizimi istiyorsa `bot-worker.js` içindeki komut satırlarını değiştir. Bot komut yanıtını otomatik olarak doğrulamaz; sunucudaki eklenti konsolundan test et.

## Güvenlik notları

- Botları yalnızca sahibi olduğun/yönetme iznin olan sunucuda çalıştır.
- Bot kullanıcı adları ve API anahtarları gizli kalmalı.
- Kart numarası, CVV veya banka bilgisi bu projeye eklenmez.
- Gerçek ödeme işlemleri için yetkili bir ödeme sağlayıcısı kullan.


## Railway ile yayınlama (önerilen kurulum akışı)

1. Bu bot klasörünü GitHub'a yükle (`.env` dosyasını asla yükleme; yalnızca `.env.example` bulunmalı).
2. Railway'de yeni proje oluşturup GitHub deposunu bağla.
3. Railway Variables bölümüne `.env.example` içindeki değişkenleri tek tek ekle.
4. `MC_HOST`, `MC_PORT`, `MC_AUTH=offline`, bot adları ve güçlü `ADMIN_API_KEY` değerini ayarla.
5. Deploy tamamlanınca Railway'in verdiği HTTPS domainini not et.
6. Netlify sitesindeki `config.js` dosyasında `window.ATERNOS_API_URL` değerine bu domaini yazıp siteyi yeniden deploy et.
7. Railway `SITE_ORIGIN` değişkenine Netlify sitenin tam origin adresini yaz (sonunda `/` olmadan), sonra backend'i yeniden deploy et.

Örnek:
`SITE_ORIGIN=https://ornek-site.netlify.app`

Railway'in ücret, deneme kredisi ve sürekli çalışma koşulları değişebilir; hesap oluşturmadan önce güncel plan şartlarını kontrol et. Reşit değilsen ödeme/hesap işlemlerinde velinden yardım al.

**Bağlantı sınırı:** Aternos sunucusu açık ve dış bağlantılara izin veriyor olmalı. Aternos bot bağlantısını engelliyorsa korumaları atlatmaya çalışma; Aternos'un izin verdiği bağlantı yöntemini veya bot kullanımına izin veren bir sunucu barındırma çözümünü kullan.
