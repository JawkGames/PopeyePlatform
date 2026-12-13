// =====================================================================
//  BÖLÜM HARİTASI KARAKTER TABLOSU
//  Her bölüm, 20x12 karakterlik "ekranlar"dan oluşur. Her karakter 1 karo.
//
//  ZEMİN / KARO
//   .  boş                       #  zemin (katı)
//   =  buz zemin (kaygan)        -  tek yönlü platform (alttan geçilir)
//   <  sola taşıyan bant         >  sağa taşıyan bant
//   H  merdiven                  ^  diken (öldürür)
//   ~  lav (öldürür)
//
//  NESNELER
//   B  kırılabilir blok (sadece BOMBA kırar)
//   R  taş (sadece TAŞ KALDIR ile alınır, BOMBA ile kırılır, boss da kullanır)
//   M  yatay hareketli platform (3 karo genişlik, ±3 karo gider gelir)
//   V  dikey hareketli platform (4 karo yukarı çıkar iner)
//   Z  elektrik ışını (yanıp söner, değince hasar)
//   F  ateş sütunu (yerden belli aralıkla fışkırır)
//   C  kontrol noktası (ölünce buradan başlarsın)
//   D  boss kapısı (üst üste D'ler tek kapı olur)
//   P  oyuncu başlangıcı          X  boss
//   I  buz duvarı (ATEŞ eritir, BOMBA kırar)
//   L  halat kapısı (sadece KESİCİ keser)
//   O  ritim bloğu (sırayla yanıp söner; yanıkken üstünde durulur.
//      Yan yana O'lar bir grup; gruplar soldan sağa sırayla yanar)
//
//  DÜŞMANLAR
//   w  yürüyen     f  uçan      t  taret     j  zıplayan
//   b  bombacı     s  testere (yok edilemez, ±3 karo gider)
//   k  makas kuş (havada takip eder)   g  penguen (aynı hizada kayarak saldırır)
//   q  ezici (sıçrar, inince yer sarsılır)   y  kıvılcım (yerde devriye, atılır)
//   u  üretici (görünmez; ekrandayken sağdan dalga düşmanı salar)
//   G  DEMİR KORUYUCU (ara boss: yaklaşınca ekran kilitlenir, yenince açılır)
//
//  TOPLANABİLİR
//   h  küçük can   +  büyük can   e  küçük enerji   E  büyük enerji   1  ekstra can
//   K  gizli güç: IŞIN KÖPRÜSÜ (bir kez alınır)
// =====================================================================

/** Karo seti sırası (Textures.js ile aynı). */
export const T = {
    SOLID: 0,
    ICE: 1,
    CONV_L: 2,
    CONV_R: 3,
    ONEWAY: 4,
    LADDER: 5,
    SPIKE: 6,
    LAVA: 7
};

export const CHAR_TO_TILE = {
    '#': T.SOLID,
    '=': T.ICE,
    '<': T.CONV_L,
    '>': T.CONV_R,
    '-': T.ONEWAY,
    'H': T.LADDER,
    '^': T.SPIKE,
    '~': T.LAVA
};

export const SOLID_TILES = [T.SOLID, T.ICE, T.CONV_L, T.CONV_R];
export const DEADLY_TILES = [T.SPIKE, T.LAVA];

export const ENEMY_CHARS = {
    w: 'walker', f: 'flyer', t: 'turret', j: 'jumper', b: 'bomber', s: 'saw',
    k: 'bird', g: 'penguin', q: 'crusher', y: 'spark', u: 'spawner', G: 'guardian'
};

/** Kırılabilir blok harfleri → blok türü (config: GameScene BLOCK_KINDS). */
export const BLOCK_CHARS = { B: 'breakable', R: 'rock', I: 'ice', L: 'cable' };
export const PICKUP_CHARS = { h: 'hp_s', '+': 'hp_l', e: 'en_s', E: 'en_l', '1': '1up', K: 'kopru' };
