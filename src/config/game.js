// =====================================================================
//  GENEL OYUN AYARLARI
//  Fizik, oyuncu hızı, can, ekran boyutu gibi her şey burada.
//  Değerleri değiştirip oyunun hissini kolayca ayarlayabilirsin.
// =====================================================================

export const GAME_TITLE = 'POPEYE';

/** Ekranda görünen sürüm (her değişiklikte artır). */
export const VERSION = 'v0.05';

/**
 * Çizim ölçeği: oyun mantığı 640x360'ta çalışır, ekran 2 kat çözünürlükte (1280x720) çizilir.
 * Görseller böylece keskin görünür; fizik ve bölüm ölçüleri değişmez.
 */
export const RS = 2;

/** Bir karonun (tile) piksel boyutu. Bölüm haritalarındaki her karakter = 1 karo. */
export const TILE = 32;

/** Oyunun iç çözünürlüğü (yatay). Ekrana sığacak şekilde otomatik büyütülür. */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

/** Bölümler kaç "ekran"lık parçalardan oluşuyor (levels/ klasörüne bak). */
export const SCREEN_COLS = 20;
export const SCREEN_ROWS = 12;

export const PHYS = {
    gravity: 1500,      // yerçekimi (px/s²)
    maxFall: 640        // en yüksek düşme hızı
};

export const PLAYER = {
    bodyW: 22,          // çarpışma kutusu
    bodyH: 28,
    speed: 165,         // yürüme hızı (1987 ölçüsü: 5.2 karo/sn)
    jump: -615,         // zıplama gücü (yaklaşık 3.3 karo yükseklik)
    jumpCut: -100,      // zıplama tuşu erken bırakılırsa hız buna düşer (değişken zıplama, keskin kesilir)
    gravityExtra: 300,  // oyuncuya özel ek yerçekimi (toplam 1800: kısa, keskin zıplama)
    maxFall: 720,       // oyuncunun en yüksek düşme hızı
    climbSpeed: 120,    // merdiven hızı
    iceAccel: 260,      // buzda hızlanma (düşük = daha kaygan)
    iceDecel: 140,      // buzda yavaşlama
    maxHp: 28,          // can çubuğu (8-bit klasiği: 28 çentik)
    iframes: 1300,      // hasar sonrası dokunulmazlık (ms)
    knockback: 120,     // hasar alınca geri itilme hızı
    knockbackTime: 320, // geri itilme süresi (ms)
    maxShots: 3,        // ekranda aynı anda en fazla temel mermi
    startLives: 3,
    freezeTime: 700     // buz saldırısıyla donma süresi (ms)
};

/** Puan (Gemini sürümündeki değerler). */
export const SCORE = { enemy: 150, pickupS: 100, pickupL: 300, secret: 5000, boss: 10000, final: 50000 };

export const ENERGY_MAX = 28;          // her özel silahın enerji çubuğu

export const CONVEYOR_SPEED = 70;      // bant hızı

export const TOUCH = {
    show: true,     // 'auto' = sadece dokunmatik cihazda, true = her zaman (PC dahil), false = asla
    alpha: 0.38     // tuşların şeffaflığı
};

/** true yaparsan çarpışma kutuları görünür (bölüm tasarlarken işine yarar). */
export const DEBUG_PHYSICS = false;

/** Ses efektleri (basit sentez, dosya gerekmez). */
export const SOUND = { enabled: true, volume: 0.18, music: 0.22 };

/** İlerleme tarayıcıya kaydedilsin mi (yenilen bosslar). */
export const SAVE_PROGRESS = true;
