# 🎯 Moorhuhn Kod Avı: Fonksiyon Çıktısı Nişancısı

9. sınıf öğrencilerine algoritma ve fonksiyon makinelerini (`Sqrt`, `Abs`, `Integer`, `Sum`, `Average`, `Length`, `Left`, `Right`, `Mid`, `Value`, `String`, `Random`, `Time`, `Parametre`) klasik **Moorhuhn Winter** tarzında eğlenceli, çok oyunculu ve rekabetçi bir arcade oyunuyla öğreten web uygulaması.

## ✨ Öne Çıkan Özellikler

- **3 Katmanlı Parallax Kış Sahnesi:** Karlı dağ zirveleri, bacasından duman tüten ahşap kulübe, çam ağaçları, korkuluk, şapkası vurulabilen kardan adam, uçan zeplin/altın yumurta, karlı çitler ve saman balyaları.
- **Komik Moorhuhn Tavukları:** Uçan (uzak/keskin nişancı `+150` ve yakın `+100`), çit/ağaç/korkuluk arkasından aniden fırlayan ve balon/paraşütle süzülen atkılı-bereli tavuklar.
- **40 Soruluk 9. Sınıf Fonksiyon Havuzu:** Her oyunda dengeli 12 rastgele tur, yanlış tavuk vurulduğunda 1 cümlelik öğretici ipucu.
- **Klasik Arcade Mekanikler:** 8 mermilik şarjör (`SPACE` / Sağ Tık / Şarjör simgesi), kombo çarpanı (`x2` / `x3`), 2 stratejik joker (**Buzul Dondurucu** & **Hedef 50:50**) ve 4 otomatik rozet (**Keskin Nişancı**, **Şimşek Tetik**, **Kelime Avcısı**, **Son Mermi Kahramanı**).
- **Kalıcı Firebase Realtime Database Senkronizasyonu:** Farklı ağlardan ve telefon/bilgisayarlardan üyelik gerektirmeden gerçek zamanlı çok oyunculu yarış. Skorlar otomatik silinmez.
- **Öğretmen Kontrol Paneli (`PIN: 1234`):** Akıllı tahta tam ekran canlı projeksiyon modu, şube filtreleme, link paylaşımı ve çift onaylı sıfırlama.
- **Web Audio API Ses Motoru:** Harici dosya gerektirmeyen av tüfeği, şarjör doldurma, gıdaklama, tüy uçuşması ve zafer müziği efektleri.

## 🔥 Firebase Realtime Database Kurulumu (2 Dakika)

Tüm sınıfın farklı ağlardan gerçek zamanlı yarışması için:

1. [Firebase Console](https://console.firebase.google.com/) adresine girin ve yeni bir ücretsiz proje oluşturun.
2. Sol menüden **Build → Realtime Database → Create Database** seçeneğini seçin.
3. **Rules** sekmesine bu projedeki [`database.rules.json`](./database.rules.json) içeriğini yapıştırıp yayınlayın (**Publish**).
4. **Data** sekmesinin üstündeki veritabanı adresini kopyalayın (örnek: `https://moorhuhn-kod-avi-default-rtdb.europe-west1.firebasedatabase.app`).
5. **Bağlama Seçenekleri (iki yoldan biri):**
   - **Yol A (Kod üzerinden kalıcı):** `js/firebase-config.js` dosyasındaki `databaseURL` alanına adresi yazın ve klasörü GitHub Pages / Netlify / Vercel üzerine yükleyin.
   - **Yol B (Kod düzenlemeden panelden):** Oyunu açıp sağ üstteki **Öğretmen (`PIN: 1234`) → Firebase Veritabanı & Paylaşım** sekmesine adresi yapıştırıp **Bağlan & Test Et** butonuna basın, ardından üretilen öğrenci linkini sınıfınızla paylaşın.

## ▶️ Yerel Çalıştırma

Herhangi bir derleme aracı (`npm`, `node` vb.) gerektirmez:

```bash
python3 -m http.server 8080
```

Tarayıcıda `http://localhost:8080` adresini açabilirsiniz.
