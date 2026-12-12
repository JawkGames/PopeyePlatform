// =====================================================================
//  SİLAHLAR VE HASAR TABLOSU (TAŞ-KAĞIT-MAKAS)
//
//  Zayıflık döngüsü:
//    ATEŞ  > BUZ       (ateş buzu eritir)
//    BUZ   > ELEKTRİK  (buz devreyi dondurur)
//    ELEKTRİK > KESİCİ (metal elektriği iletir)
//    KESİCİ > BOMBA    (fitili keser)
//    BOMBA > TAŞ       (patlama kayayı parçalar)
//    TAŞ   > ATEŞ      (taş ateşi boğar)
//  Her boss kendi silahına bağışıktır (0 hasar).
// =====================================================================

export const WEAPONS = {
    buster:   { id: 'buster',   name: 'MERMİ',        short: 'M', color: 0xffffaa, cost: 0 },
    kesici:   { id: 'kesici',   name: 'KESİCİ BIÇAK', short: 'K', color: 0xe8eef8, cost: 1 },
    tas:      { id: 'tas',      name: 'TAŞ KALDIR',   short: 'T', color: 0x9a6b3c, cost: 2 },
    elektrik: { id: 'elektrik', name: 'ŞİMŞEK',       short: 'Ş', color: 0xfff35c, cost: 1 },
    buz:      { id: 'buz',      name: 'BUZ IŞINI',    short: 'B', color: 0xc8f4ff, cost: 1 },
    ates:     { id: 'ates',     name: 'ATEŞ KALKANI', short: 'A', color: 0xff7a1a, cost: 4 },
    bomba:    { id: 'bomba',    name: 'BOMBA',        short: 'O', color: 0x9090a0, cost: 2 },
    // gizli güç: hiçbir boss vermez, bir bölümde saklı (legend: K)
    kopru:    { id: 'kopru',    name: 'IŞIN KÖPRÜSÜ', short: 'I', color: 0x6ad0ff, cost: 3, secret: true }
};

/** Silah değiştirme sırası. */
export const WEAPON_ORDER = ['buster', 'kesici', 'tas', 'elektrik', 'buz', 'ates', 'bomba', 'kopru'];

/**
 * Bosslara verilen hasar: BOSS_DAMAGE[silah][hedef]
 * hedef: boss id'si ya da doktor aşamaları (doktor1, doktor2)
 */
export const BOSS_DAMAGE = {
    //         kesici tas elektrik buz ates bomba doktor1 doktor2
    buster:   { kesici: 1, tas: 1, elektrik: 1, buz: 1, ates: 1, bomba: 1, doktor1: 1, doktor2: 1 },
    kesici:   { kesici: 0, tas: 2, elektrik: 2, buz: 2, ates: 2, bomba: 7, doktor1: 1, doktor2: 5 },
    tas:      { kesici: 2, tas: 0, elektrik: 2, buz: 2, ates: 7, bomba: 2, doktor1: 2, doktor2: 2 },
    elektrik: { kesici: 7, tas: 2, elektrik: 0, buz: 2, ates: 2, bomba: 2, doktor1: 2, doktor2: 2 },
    buz:      { kesici: 2, tas: 2, elektrik: 7, buz: 0, ates: 2, bomba: 2, doktor1: 1, doktor2: 4 },
    ates:     { kesici: 2, tas: 2, elektrik: 2, buz: 7, ates: 0, bomba: 2, doktor1: 2, doktor2: 2 },
    bomba:    { kesici: 2, tas: 7, elektrik: 2, buz: 2, ates: 2, bomba: 0, doktor1: 6, doktor2: 1 }
};
// IŞIN KÖPRÜSÜ ateş etmez (BOSS_DAMAGE'da yok = 0 hasar)

/** Normal düşmanlara verilen hasar. */
export const ENEMY_DAMAGE = {
    buster: 1, kesici: 3, tas: 4, elektrik: 4, buz: 1, ates: 3, bomba: 4, kopru: 0
};
