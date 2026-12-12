// =====================================================================
//  BOSS LİSTESİ — İSİMLER, RENKLER, ZAYIFLIKLAR (TEK YER)
//
//  İsimleri istediğin gibi değiştirebilirsin; oyunun her yerine buradan gider.
//  id'leri (kesici, tas, ...) DEĞİŞTİRME; kod ve bölüm dosyaları onlara bağlı.
//
//  selectSlot: seçim ekranındaki 3x3 ızgarada yeri (orta = 4 = oyuncu / Doktor)
//      0 1 2
//      3 4 5
//      6 7 8
// =====================================================================

export const BOSSES = {
    kesici: {
        id: 'kesici',
        name: 'MAKAS KABASAKAL',
        weapon: 'kesici',          // yenince verdiği silah (config/weapons.js)
        texture: 'boss_kesici',    // config/assets.js anahtarı
        color: 0xb8c0cc,
        hp: 28,
        contactDamage: 5,          // değince verdiği hasar
        selectSlot: 0
    },
    tas: {
        id: 'tas',
        name: 'KAYA KABASAKAL',
        weapon: 'tas',
        texture: 'boss_tas',
        color: 0x8b5a2b,
        hp: 28,
        contactDamage: 7,
        selectSlot: 1
    },
    elektrik: {
        id: 'elektrik',
        name: 'ŞİMŞEK KABASAKAL',
        weapon: 'elektrik',
        texture: 'boss_elektrik',
        color: 0xffe12e,
        hp: 28,
        contactDamage: 5,
        selectSlot: 2
    },
    buz: {
        id: 'buz',
        name: 'BUZ KABASAKAL',
        weapon: 'buz',
        texture: 'boss_buz',
        color: 0x9fe6ff,
        hp: 28,
        contactDamage: 5,
        selectSlot: 3
    },
    ates: {
        id: 'ates',
        name: 'ATEŞ KABASAKAL',
        weapon: 'ates',
        texture: 'boss_ates',
        color: 0xff5a1e,
        hp: 28,
        contactDamage: 6,
        selectSlot: 5
    },
    bomba: {
        id: 'bomba',
        name: 'BOMBA KABASAKAL',
        weapon: 'bomba',
        texture: 'boss_bomba',
        color: 0x3c3c48,
        hp: 28,
        contactDamage: 6,
        selectSlot: 6
    }
};

/** Seçim ekranında 7 ve 8 numaralı kutular boş kalır; istersen yeni boss ekleyebilirsin. */
export const BOSS_ORDER = ['kesici', 'tas', 'elektrik', 'buz', 'ates', 'bomba'];

/** Final bossu: iki aşamalı. Önce dev makine, sonra uçan kapsül. */
export const DOKTOR = {
    id: 'doktor',
    name: 'DR. KABASAKAL',
    color: 0x7a2fd0,
    phases: [
        { key: 'doktor1', label: 'DR. KABASAKAL ZIRHLISI', texture: 'boss_doktor1', hp: 28, contactDamage: 8 },
        { key: 'doktor2', label: 'DR. KABASAKAL', texture: 'boss_doktor2', hp: 28, contactDamage: 6 }
    ]
};

/** Oyuncunun adı (sadece yazılarda geçer). */
export const PLAYER_NAME = 'POPEYE';
