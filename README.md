# 🐄 Çiftlik Yönetim PWA

Türkiye çiftçileri için mobil uyumlu, offline çalışabilen hayvan yönetim uygulaması.

## Özellikler

- ✅ **Manuel Hayvan Kaydı** — Büyükbaş, Küçükbaş, Kümes — form doldurarak tek tek ekleyin
- 📄 **e-Devlet PDF Aktarımı** — Türkvet PDF'ini yükleyin, hayvanları otomatik içe aktarın
- 💉 **Aşı Takibi** — Yapılan aşılar, sonraki tarih hatırlatmaları
- 🏥 **Hastalık Kaydı** — Teşhis, tedavi, iyileşme takibi
- ✂️ **Bakım Takvimi** — Tırnak, kırkım, banyo, tartım kayıtları
- 📶 **Offline Çalışır** — İnternetsiz veri girilebilir, bağlantı gelince Firebase'e sync edilir
- 🔐 **Çok Kullanıcı** — Her çiftçi kendi hesabıyla giriş yapar

---

## Kurulum

### 1. Bağımlılıkları yükle
```bash
npm install
```

### 2. Firebase projesi oluştur
1. [Firebase Console](https://console.firebase.google.com) → Yeni proje
2. **Authentication** → Email/Password'ü etkinleştir
3. **Firestore** → Veritabanı oluştur (production mode)
4. **Project Settings** → Web app ekle → Config'i kopyala

### 3. .env.local dosyası oluştur
```bash
cp .env.example .env.local
# .env.local dosyasını açıp Firebase bilgilerini gir
```

### 4. Firestore Kuralları
Firebase Console → Firestore → Rules:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 5. Uygulamayı çalıştır
```bash
npm run dev
```

---

## Proje Yapısı

```
src/
├── pages/
│   ├── Login.jsx           # Giriş sayfası
│   ├── Register.jsx        # Kayıt sayfası
│   ├── Dashboard.jsx       # Ana sayfa (istatistikler + uyarılar)
│   ├── HayvanListesi.jsx   # Tüm hayvanlar (filtreli)
│   ├── HayvanEkle.jsx      # Manuel hayvan ekleme formu ⭐
│   ├── HayvanDetay.jsx     # Hayvan detayı + aşı/hastalık/bakım sekmeleri
│   ├── AsiTakibi.jsx       # Aşı takvimi (gecikmiş / yaklaşan)
│   └── PDFImport.jsx       # e-Devlet PDF aktarımı
├── hooks/
│   ├── useAuth.js          # Firebase Auth işlemleri
│   └── useHayvanlar.js     # Dexie live queries
├── store/
│   ├── db.js               # IndexedDB şeması (Dexie)
│   └── useStore.js         # Global state (Zustand)
└── utils/
    ├── sync.js             # Dexie ↔ Firestore senkronizasyon
    ├── hayvanCRUD.js       # Tüm veri işlemleri
    └── pdfParser.js        # e-Devlet PDF parse
```

---

## Build & Deploy

```bash
npm run build       # dist/ klasörü oluşur
npm run preview     # Build'i test et
```

**Ücretsiz hosting seçenekleri:**
- [Firebase Hosting](https://firebase.google.com/docs/hosting): `firebase deploy`
- [Vercel](https://vercel.com): `vercel deploy`
- [Netlify](https://netlify.com): dist/ klasörünü sürükle-bırak

---

## Gelir Modeli: Google AdSense

1. [AdSense başvurusu](https://adsense.google.com) yap
2. Onaylandıktan sonra `src/components/AdBanner.jsx` bileşenini sayfalara ekle
3. `index.html`'e AdSense script'ini ekle

> ℹ️ PWA'lar AdSense destekler. Minimum içerik ve trafik şartını sağlayın.
