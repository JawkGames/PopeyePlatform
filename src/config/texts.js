// =====================================================================
//  YAZILAR (DİLLER)
//  Yeni dil: LANGS'a yeni blok ekle (eksik anahtar Türkçeden gelir).
//  Kod içinde: TEXT.anahtar  (seçili dile göre döner)
//  "Popeye" her dilde Popeye kalır.
// =====================================================================

export const LANGS = {
    tr: {
        _name: 'Türkçe',
        title: 'POPEYE',
        subtitle: 'KABASAKAL İSTİLASI',
        pressStart: 'BAŞLAMAK İÇİN DOKUN / ENTER',
        langName: 'Türkçe', loading: 'Yükleniyor…', rotate: 'Lütfen telefonu yan çevir', soundAll: 'Ses açık', soundNoMusic: 'Müzik kapalı', soundOff: 'Ses kapalı', fullscreen: 'Tam ekran', bossIntroSub: 'ZAYIF NOKTASI',
        stageSelect: 'BÖLÜM SEÇ',
        ready: 'HAZIR',
        gameOver: 'OYUN BİTTİ',
        continueHint: 'DEVAM İÇİN DOKUN',
        weaponGet: 'YENİ GÜÇ',
        paused: 'DURAKLATILDI — GÜÇ SEÇ',
        resume: 'DEVAM',
        quit: 'ÇIKIŞ',
        lives: 'CAN',
        score: 'PUAN',
        resetSave: 'KAYDI SİL',
        resetConfirm: 'EMİN MİSİN? TEKRAR DOKUN',
        doktorLocked: 'Önce 6 Kabasakal\'ı yen',
        fortressOpen: 'DR. KABASAKAL\'IN KALESİ AÇILDI!',
        defeated: 'YENİLDİ',
        endingTitle: 'TEBRİKLER!',
        endingLines: [
            'DR. KABASAKAL TESLİM OLDU.',
            'KABASAKAL ÇETESİ DAĞILDI.',
            'LİMAN YENİDEN GÜVENDE.',
            '',
            'OYNADIĞIN İÇİN TEŞEKKÜRLER'
        ],
        endingStats: 'PUAN {s}   SÜRE {t}',
        endingHint: 'BAŞA DÖNMEK İÇİN DOKUN',
        retry: 'TEKRAR DENE',
        stageMenu: 'BÖLÜM SEÇİMİ',
        language: 'DİL',
        bridgeFound: 'GİZLİ GÜÇ: IŞIN KÖPRÜSÜ!',
        // isimler
        b_kesici: 'MAKAS KABASAKAL', b_tas: 'KAYA KABASAKAL', b_elektrik: 'ŞİMŞEK KABASAKAL',
        b_buz: 'BUZ KABASAKAL', b_ates: 'ATEŞ KABASAKAL', b_bomba: 'BOMBA KABASAKAL',
        b_doktor: 'DR. KABASAKAL', b_doktor1: 'DR. KABASAKAL ZIRHLISI', b_doktor2: 'DR. KABASAKAL',
        b_guardian: 'DEMİR ÇAMUR KORUYUCUSU',
        s_kesici: 'TERSANE KULESİ', s_tas: 'TAŞ OCAĞI HATTI', s_elektrik: 'FIRTINA FENERİ',
        s_buz: 'BUZUL FİYORDU', s_ates: 'KAZAN DAİRESİ', s_bomba: 'CEPHANELİK İSKELESİ', s_doktor: 'KABASAKAL KALESİ',
        w_buster: 'YUMRUK', w_kesici: 'KESİCİ MAKAS', w_tas: 'TAŞ KALDIR', w_elektrik: 'ŞİMŞEK',
        w_buz: 'BUZ IŞINI', w_ates: 'ATEŞ KALKANI', w_bomba: 'BOMBA', w_kopru: 'IŞIN KÖPRÜSÜ'
    },
    en: {
        _name: 'English',
        title: 'POPEYE',
        subtitle: 'BLUTO INVASION',
        pressStart: 'TAP / ENTER TO START',
        langName: 'English', loading: 'Loading…', rotate: 'Please rotate your phone', soundAll: 'Sound on', soundNoMusic: 'Music off', soundOff: 'Sound off', fullscreen: 'Fullscreen', bossIntroSub: 'WEAK POINT',
        stageSelect: 'STAGE SELECT',
        ready: 'READY',
        gameOver: 'GAME OVER',
        continueHint: 'TAP TO CONTINUE',
        weaponGet: 'NEW POWER',
        paused: 'PAUSED — CHOOSE POWER',
        resume: 'RESUME',
        quit: 'QUIT',
        lives: 'LIVES',
        score: 'SCORE',
        resetSave: 'DELETE SAVE',
        resetConfirm: 'SURE? TAP AGAIN',
        doktorLocked: 'Beat all 6 Blutos first',
        fortressOpen: 'DR. BLUTO\'S FORTRESS IS OPEN!',
        defeated: 'DEFEATED',
        endingTitle: 'CONGRATULATIONS!',
        endingLines: [
            'DR. BLUTO SURRENDERED.',
            'THE BLUTO GANG IS BROKEN.',
            'THE HARBOR IS SAFE AGAIN.',
            '',
            'THANKS FOR PLAYING'
        ],
        endingStats: 'SCORE {s}   TIME {t}',
        endingHint: 'TAP TO RETURN',
        retry: 'TRY AGAIN',
        stageMenu: 'STAGE SELECT',
        language: 'LANGUAGE',
        bridgeFound: 'SECRET POWER: BEAM BRIDGE!',
        b_kesici: 'SCISSOR BLUTO', b_tas: 'BOULDER BLUTO', b_elektrik: 'THUNDER BLUTO',
        b_buz: 'ICE BLUTO', b_ates: 'FIRE BLUTO', b_bomba: 'BOMB BLUTO',
        b_doktor: 'DR. BLUTO', b_doktor1: 'DR. BLUTO MECH', b_doktor2: 'DR. BLUTO',
        b_guardian: 'IRON SLUDGE GUARDIAN',
        s_kesici: 'SHIPYARD TOWER', s_tas: 'QUARRY LINE', s_elektrik: 'STORM LIGHTHOUSE',
        s_buz: 'GLACIER FJORD', s_ates: 'BOILER ROOM', s_bomba: 'ARMORY PIER', s_doktor: 'BLUTO FORTRESS',
        w_buster: 'PUNCH', w_kesici: 'SHEAR CUTTER', w_tas: 'ROCK LIFT', w_elektrik: 'THUNDER',
        w_buz: 'ICE BEAM', w_ates: 'FIRE SHIELD', w_bomba: 'BOMB', w_kopru: 'BEAM BRIDGE'
    }
};

const KEY = 'popeye_lang';
let lang = 'tr';
try {
    const saved = localStorage.getItem(KEY);
    if (saved && LANGS[saved]) lang = saved;
    else if (!(navigator.language || '').toLowerCase().startsWith('tr')) lang = 'en';
} catch (e) { /* localStorage yok */ }

export function getLang() { return lang; }

export function setLang(l) {
    if (!LANGS[l]) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* yok */ }
}

/** Seçili dildeki yazı; yoksa Türkçesi. */
export function t(key) {
    const v = LANGS[lang][key];
    return v !== undefined ? v : LANGS.tr[key];
}

export const TEXT = new Proxy({}, { get: (o, k) => t(k) });

export const bossName = (id) => t('b_' + id);
export const stageName = (id) => t('s_' + id);
export const weaponName = (id) => t('w_' + id);
