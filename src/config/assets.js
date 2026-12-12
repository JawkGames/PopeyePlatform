// =====================================================================
//  GÖRSEL ANAHTARLARI (TEK YER)
//
//  Şu an her şey basit renkli şekil olarak otomatik çiziliyor.
//  Kendi görselini koymak için:
//    1) PNG dosyasını  public/assets/  klasörüne koy
//    2) Aşağıda ilgili satırda  url: null  yerine  url: 'assets/dosya.png'  yaz
//  Görsel, w x h boyutuna otomatik ölçeklenir; çarpışma kutusu değişmez.
//
//  shape: 'circle' | 'rect' | 'diamond' | 'tri'
//  face:  true ise karakterin baktığı yönü gösteren göz çizilir
// =====================================================================

export const ASSETS = {
    // --- Oyuncu -------------------------------------------------------
    player:        { url: null, shape: 'circle', w: 28, h: 28, color: 0xffffff, face: true },

    // --- Bosslar (renkleri config/bosses.js ile aynı tut) -------------
    boss_kesici:   { url: null, shape: 'rect', w: 40, h: 44, color: 0xb8c0cc, face: true },
    boss_tas:      { url: null, shape: 'rect', w: 52, h: 52, color: 0x8b5a2b, face: true },
    boss_elektrik: { url: null, shape: 'rect', w: 40, h: 44, color: 0xffe12e, face: true },
    boss_buz:      { url: null, shape: 'rect', w: 40, h: 44, color: 0x9fe6ff, face: true },
    boss_ates:     { url: null, shape: 'rect', w: 42, h: 46, color: 0xff5a1e, face: true },
    boss_bomba:    { url: null, shape: 'rect', w: 44, h: 46, color: 0x3c3c48, face: true },
    boss_doktor1:  { url: null, shape: 'rect', w: 112, h: 80, color: 0x7a2fd0, face: true },
    boss_doktor2:  { url: null, shape: 'circle', w: 56, h: 56, color: 0xb05cff, face: true },
    boss_guardian: { url: null, shape: 'rect', w: 70, h: 72, color: 0x6a7080, face: true },
    boss_guardian_iron: { url: null, shape: 'rect', w: 56, h: 84, color: 0x7a5a40, face: true },

    // --- Düşmanlar ----------------------------------------------------
    enemy_walker:  { url: null, shape: 'rect', w: 26, h: 24, color: 0xe04848, face: true },
    enemy_flyer:   { url: null, shape: 'diamond', w: 26, h: 20, color: 0xff8ad8 },
    enemy_turret:  { url: null, shape: 'rect', w: 28, h: 22, color: 0x2fa84f },
    enemy_jumper:  { url: null, shape: 'rect', w: 24, h: 24, color: 0xffa23a, face: true },
    enemy_bomber:  { url: null, shape: 'rect', w: 26, h: 28, color: 0x707088, face: true },
    enemy_bird:    { url: null, shape: 'diamond', w: 24, h: 20, color: 0xc0c8d8 },
    enemy_penguin: { url: null, shape: 'rect', w: 22, h: 26, color: 0x203050, face: true },
    enemy_crusher: { url: null, shape: 'rect', w: 34, h: 38, color: 0x8a4a2a, face: true },
    enemy_spark:   { url: null, shape: 'circle', w: 24, h: 20, color: 0xfff35c },
    saw:           { url: 'assets/extra/saw.webp', shape: 'circle', w: 30, h: 30, color: 0xd0d0d8 },

    // --- Mermiler / efektler ------------------------------------------
    bullet:        { url: null, shape: 'circle', w: 9,  h: 9,  color: 0xffffaa },
    enemy_bullet:  { url: 'assets/extra/enemy_bullet.webp', shape: 'circle', w: 9,  h: 9,  color: 0xff6060 },
    cutter:        { url: null, shape: 'tri',    w: 20, h: 20, color: 0xe8eef8 },
    rock:          { url: null, shape: 'rect',   w: 32, h: 32, color: 0x9a6b3c },
    rock_frag:     { url: null, shape: 'rect',   w: 12, h: 12, color: 0x9a6b3c },
    bolt:          { url: null, shape: 'diamond', w: 26, h: 12, color: 0xfff35c },
    ice_shard:     { url: null, shape: 'diamond', w: 20, h: 12, color: 0xc8f4ff },
    fireball:      { url: null, shape: 'circle', w: 16, h: 16, color: 0xff7a1a },
    flame:         { url: null, shape: 'tri',    w: 22, h: 30, color: 0xff4a10 },
    bomb:          { url: null, shape: 'circle', w: 16, h: 16, color: 0x222228 },
    explosion:     { url: null, shape: 'circle', w: 64, h: 64, color: 0xffd040 },
    spark:         { url: 'assets/extra/spark.webp', shape: 'circle', w: 8,  h: 8,  color: 0xffffff },
    missile:       { url: 'assets/extra/missile.webp', shape: 'diamond', w: 20, h: 12, color: 0xff3060 },

    // --- Nesneler -----------------------------------------------------
    platform:      { url: null, shape: 'rect', w: 96, h: 16, color: 0xc49a3c },
    door:          { url: null, shape: 'rect', w: 32, h: 32, color: 0x5560a0 },
    breakable:     { url: null, shape: 'rect', w: 32, h: 32, color: 0xa07850 },
    checkpoint:    { url: 'assets/extra/checkpoint.webp', shape: 'rect', w: 8,  h: 32, color: 0x40ff90 },
    bridge:        { url: null, shape: 'rect', w: 96, h: 12, color: 0x6ad0ff },

    // --- Toplanabilirler ----------------------------------------------
    pickup_hp_s:   { url: null, shape: 'rect', w: 12, h: 12, color: 0xff4a6a },
    pickup_hp_l:   { url: null, shape: 'rect', w: 20, h: 20, color: 0xff4a6a },
    pickup_en_s:   { url: null, shape: 'diamond', w: 12, h: 12, color: 0x4ad0ff },
    pickup_en_l:   { url: null, shape: 'diamond', w: 20, h: 20, color: 0x4ad0ff },
    pickup_1up:    { url: null, shape: 'circle', w: 22, h: 22, color: 0x6aff6a },
    pickup_kopru:  { url: null, shape: 'diamond', w: 20, h: 20, color: 0x6ad0ff }
};

/**
 * Karo görselleri. url null ise her bölüm için kendi renkleriyle otomatik çizilir.
 * Kendi karo setini kullanmak istersen: 8 karo yan yana (her biri 32x32, toplam 256x32) tek PNG:
 *   sıra: zemin, buz, bant-sol, bant-sağ, tek-yönlü platform, merdiven, diken, lav
 */
export const TILESET = { url: null };
