# Popeye: Kabasakal İstilası

Mobil öncelikli 2D aksiyon platform oyunu. **Phaser 4** (yerel kopya `lib/phaser.esm.min.js`, derleme yok).

## Birleşik sürüm (v0.04)
- Oynanış ve kod: Claude'un Phaser 4 sürümü (`src/`).
- Görseller ve animasyonlar: Gemini sürümünün çizimleri (`assets/`), oyuna hazır kesilmiş hâli `assets/game/`.
- Gemini'den eklenenler: müzik (chiptune), puan, yeni düşmanlar (makas kuş, penguen, ezici, kıvılcım), gizli 8. güç **Işın Köprüsü**, boss tanıtım şeridi, kapak / zafer görselleri, bölüm portreleri, silah ikonları, dokunmatik tuş çizimleri.
- Ek görseller (`assets/extra`, v0.03): testere, düşman mermisi, füze, kıvılcım, kontrol noktası bayrağı, taşıyıcı bant (kayar), elektrik ışını, ateş sütunu bağlı. 
- Yeni nesneler (v0.04, `levels/legend.js`):
  - `I` buz duvarı: ATEŞ eritir, BOMBA kırar (eriyen / kırık hâl görseli). Buz bölümünde gizli oda, kalede zorunlu.
  - `L` halat kapısı: sadece KESİCİ keser (kesik hâl görseli). Bomba bölümünde gizli oda, kalede zorunlu.
  - `O` ritim bloğu: gruplar sırayla yanar, sönükken geçilir (sönük hâl görseli). Elektrik bölümünde.
  - `G` Demir Koruyucu ara bossu: kalenin ortasında; yaklaşınca ekran kilitlenir, yenince açılır (hasar / ağır hasar / yenilgi görselleri).
  - Blok türleri tek tabloda: `src/config/blocks.js` (yeni kırılabilir blok = bir satır).
- Eski Gemini sürümü olduğu gibi duruyor: `gemini.html` (kodu `js/`, `css/`).

## Çalıştırma
`index.html` dosyasını bir web sunucusundan aç (GitHub Pages veya raw.githack yeterli).

## Görselleri yeniden kesmek
Gemini sayfaları değişirse:
```bash
python3 tools/bake_sprites.py
```
Çıktı: `assets/game/*.webp` + `src/config/atlas.gen.js`. Hangi nesnenin hangi kareyle çizildiği `src/config/sprites.js` içinde.

## Kontrol
```bash
node tools/check-levels.mjs
```

## Bölüm haritası karakterleri
`src/levels/legend.js` (yeni: `k` makas kuş, `g` penguen, `q` ezici, `y` kıvılcım, `K` Işın Köprüsü).

---

## Eski Gemini sürümü notları

Modern **2.5D** çizimli, **Mega Man (1987)** oynanış ve bölüm mimarisinden ilham alan saf tarayıcı tabanlı (sıfır harici bağımlılıklı) aksiyon platform oyunu. **JawkGames** tarafından geliştirilmiştir.

## Özellikler

- **7 Oynanabilir Popeye Modeli & Kostüm Gücü:**
  - **Klasik Popeye** — *Ispanak Yumruğu* (Sınırsız hızlı enerji yumruğu)
  - **Makas Popeye** — *Çelik Makas* (Geri dönen bumerang makas, halat kapıları keser)
  - **Kaya Popeye** — *Kaya Kaldırma* (Dev kaya bloklarını kaldırıp fırlatarak 4 parçaya böler)
  - **Bomba Popeye** — *Deniz Bombası* (Geniş patlama alanlı bomba, çatlak duvarları yıkar)
  - **Ateş Popeye** — *Alev Fırtınası* (Ateş topu + dönen alev kalkanı, buz engelleri eritir)
  - **Buz Popeye** — *Buz Kılıcı* (Düşmanları ve alev sütunlarını basılabilir buza dondurur)
  - **Şimşek Popeye** — *Yıldırım Işını* (3 yönlü elektrik ışını, kaya blokları parçalar)
  - **Işın Köprüsü (8. Gizli Güç)** — Boşluklara geçici basılabilir enerji köprüleri kurar (Şimşek Kabasakal üssünde ve Kale girişinde gizli Kaya bloklarının arkasında).
- **6 Seçilebilir Kabasakal Komutanı + Zayıflık Zinciri:**
  1. **Makas Kabasakal** (*Tersane Kulesi*) — Zayıflığı: *Kaya Kaldırma*
  2. **Kaya Kabasakal** (*Taş Ocağı Hattı*) — Zayıflığı: *Deniz Bombası*
  3. **Bomba Kabasakal** (*Cephanelik İskelesi*) — Zayıflığı: *Alev Fırtınası*
  4. **Ateş Kabasakal** (*Kazan Dairesi*) — Zayıflığı: *Buz Kılıcı*
  5. **Buz Kabasakal** (*Buzul Fiyordu*) — Zayıflığı: *Yıldırım Işını*
  6. **Şimşek Kabasakal** (*Fırtına Feneri*) — Zayıflığı: *Çelik Makas*
- **Dr. Kabasakal Kalesi & Kesin Bitiş:**
  - 6 komutan yenildiğinde açılan son kale: tüm mekaniklerin birleştiği tuzaklı tırmanış, **Demir Çamur Koruyucusu** ara bossu ve **2 Fazlı Dr. Kabasakal Zırhlısı** final savaşı.
  - Dr. Kabasakal yenilince oyun beyaz bayrak teslimiyeti, Zafer Limanı kutlaması ve final istatistikleriyle tamamlanır.
- **8K Şeffaf Ana Sprite Atlası & WebP Paketi:**
  - Tüm 198 şeffaf görsel tek sayfada toplanmış 8K RGBA atlası: [`assets/sheets/master_all_transparent_8k.png`](./assets/sheets/master_all_transparent_8k.png)
  - Kategori sayfaları: `popeye_forms_transparent.png`, `bosses_transparent.png`, `enemies_ui_fx_transparent.png`, `tiles_transparent.png`
  - Çalışma zamanı için optimize edilmiş WebP sayfalar: `assets/sprites/`, `assets/ui/`, `assets/backgrounds/`.

## Kontroller

| Eylem | Tuşlar |
|---|---|
| Hareket & Merdiven | `Ok Tuşları` veya `W A S D` |
| Zıplama | `Space`, `Z`, `K` (kısa bas = alçak, basılı tut = yüksek) |
| Saldırı / Özel Güç | `X`, `J`, `Shift` |
| Kostüm / Silah Menüsü | `Tab`, `C` veya HUD `⚙` |
| Hızlı Silah Değişimi | `Q` / `E` veya `1`–`8` |
| Duraklat | `Esc` veya `P` |

## Yerel Çalıştırma & Doğrulama

```bash
# Seviye ve JS sözdizimi doğrulaması
node tools/validate_levels.mjs

# Sprite paketleme / 8K sayfa yenileme
python3 tools/paketle.py

# Yerel web sunucusu
python3 -m http.server 8765
```
Tarayıcıdan `http://localhost:8765` adresini aç (`?debug` ile hızlı test çubuğu etkinleşir).
