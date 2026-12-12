// =====================================================================
//  GÖRSEL EŞLEME — oyundaki her nesnenin hangi çizimle görüneceği.
//  Çizimler assets/game/*.webp (tools/bake_sprites.py ile hazırlanır).
//
//  ART[anahtar] = { tex, frame, h | w, anchor }
//    tex    : doku adı (ATLAS'ta) — 'tl' karo sayfası
//    frame  : varsayılan kare
//    h / w  : ekranda görünür yükseklik / genişlik (dünya pikseli)
//    anchor : 'foot'   → ayak = çarpışma kutusunun altı (varsayılan)
//             'center' → görünür kısmın ortası = kutunun ortası
//             'top'    → görünür üst kenar = kutunun üstü
//  h ve w ikisi birden verilirse çizim o kutuya sığdırılır (orantısız)
//  Çarpışma kutusu değişmez: config/assets.js (w, h).
//  Bir anahtar burada yoksa eski basit şekil çizilir.
// =====================================================================

/** Oyuncunun kostüm dokusu: silah → Popeye kostümü */
export const PLAYER_FORMS = {
    buster: 'pp_classic', kesici: 'pp_makas', tas: 'pp_kaya', elektrik: 'pp_simsek',
    buz: 'pp_buz', ates: 'pp_ates', bomba: 'pp_bomba', kopru: 'pp_classic'
};

export const ART = {
    player:        { tex: 'pp_classic', frame: 'idle', h: 40 },

    boss_kesici:   { tex: 'bs_makas', frame: 'walk', h: 58 },
    boss_tas:      { tex: 'bs_kaya', frame: 'walk', h: 64 },
    boss_elektrik: { tex: 'bs_simsek', frame: 'walk', h: 58 },
    boss_buz:      { tex: 'bs_buz', frame: 'walk', h: 58 },
    boss_ates:     { tex: 'bs_ates', frame: 'walk', h: 58 },
    boss_bomba:    { tex: 'bs_bomba', frame: 'walk', h: 60 },
    boss_doktor1:  { tex: 'bs_dr', frame: 'phase1', h: 112 },
    boss_doktor2:  { tex: 'bs_dr', frame: 'phase2', h: 76, anchor: 'center' },
    boss_guardian: { tex: 'bs_guard', frame: 'closed', h: 96 },

    enemy_walker:  { tex: 'en', frame: 'met_walk', h: 24 },
    enemy_flyer:   { tex: 'en', frame: 'drone_1', h: 22, anchor: 'center' },
    enemy_turret:  { tex: 'en', frame: 'turret_closed', h: 28 },
    enemy_jumper:  { tex: 'en', frame: 'hopper_crouch', h: 30 },
    enemy_bomber:  { tex: 'en', frame: 'corsair_shield', h: 34 },
    enemy_bird:    { tex: 'en', frame: 'cutter_bird', h: 26, anchor: 'center' },
    enemy_penguin: { tex: 'en', frame: 'penguin_1', h: 28 },
    enemy_crusher: { tex: 'en', frame: 'crusher_crouch', h: 40 },
    enemy_spark:   { tex: 'en', frame: 'spark_1', h: 22 },
    enemy_met:     { tex: 'en', frame: 'met_hide', h: 22 },

    bullet:        { tex: 'fx', frame: 'proj_punch', w: 18, anchor: 'center' },
    cutter:        { tex: 'fx', frame: 'proj_shears1', w: 24, anchor: 'center' },
    rock:          { tex: 'fx', frame: 'prop_boulder', w: 33, anchor: 'center' },
    rock_frag:     { tex: 'fx', frame: 'proj_boulder', w: 13, anchor: 'center' },
    bolt:          { tex: 'fx', frame: 'proj_thunder', w: 30, anchor: 'center' },
    ice_shard:     { tex: 'fx', frame: 'proj_ice_blade', w: 24, anchor: 'center' },
    fireball:      { tex: 'fx', frame: 'proj_fireball', w: 20, anchor: 'center' },
    flame:         { tex: 'fx', frame: 'proj_fireball', w: 28, anchor: 'center' },
    bomb:          { tex: 'fx', frame: 'proj_bomb', w: 18, anchor: 'center' },
    beam:          { tex: 'fx', frame: 'proj_magnet_beam', w: 26, anchor: 'center' },
    explosion:     { tex: 'fx', frame: 'fx_boom1', w: 64, anchor: 'center' },

    // assets/extra (tek parça görseller, kare adı 'img')
    saw:           { tex: 'x_saw', frame: 'img', w: 32, anchor: 'center' },
    enemy_bullet:  { tex: 'x_enemy_bullet', frame: 'img', w: 11, anchor: 'center' },
    missile:       { tex: 'x_missile', frame: 'img', w: 26, anchor: 'center', face: 158 },
    spark:         { tex: 'x_spark', frame: 'img', h: 11, anchor: 'center' },
    checkpoint:    { tex: 'x_checkpoint', frame: 'img', h: 34 },
    boss_guardian_iron: { tex: 'x_boss_guardian_iron', frame: 'img', h: 96 },

    platform:      { tex: 'tl', frame: 'moving_pad', w: 100, h: 30, anchor: 'top' },
    bridge:        { tex: 'beam_bridge', frame: 'main', w: 100, h: 30, anchor: 'top' },
    door:          { tex: 'tl', frame: 'boss_door_closed', w: 34, h: 34, anchor: 'center' },
    breakable:     { tex: 'fx', frame: 'prop_blast_wall', w: 33, anchor: 'center' },
    ice_wall:      { tex: 'x_ice_wall', frame: 'img', w: 33, anchor: 'center' },
    cable_gate:    { tex: 'x_cable_gate', frame: 'img', w: 33, anchor: 'center' },
    rhythm:        { tex: 'x_rhythm_block', frame: 'img', w: 34, anchor: 'center' },
    rhythm_off:    { tex: 'x_rhythm_block_off', frame: 'img', w: 37, anchor: 'center' },
    // kırılma hâlleri: ayak noktası bloğun altında (geniş su birikintisi / kopuk halat)
    ice_wall_melt:    { tex: 'x_ice_wall_melt', frame: 'img', w: 55 },
    ice_wall_shatter: { tex: 'x_ice_wall_shatter', frame: 'img', w: 59 },
    cable_gate_cut:   { tex: 'x_cable_gate_cut', frame: 'img', w: 44 },
    // demir koruyucu (ara boss) hâlleri — aynı ölçek (96/228)
    guardian_hurt:     { tex: 'x_guardian_hurt', frame: 'img', h: 121 },
    guardian_damaged:  { tex: 'x_guardian_damaged', frame: 'img', h: 129 },
    guardian_defeated: { tex: 'x_guardian_defeated', frame: 'img', h: 94 },

    pickup_hp_s:   { tex: 'fx', frame: 'item_spinach_s', h: 15, anchor: 'center' },
    pickup_hp_l:   { tex: 'fx', frame: 'item_spinach_l', h: 23, anchor: 'center' },
    pickup_en_s:   { tex: 'fx', frame: 'item_energy_s', h: 15, anchor: 'center' },
    pickup_en_l:   { tex: 'fx', frame: 'item_energy_l', h: 23, anchor: 'center' },
    pickup_1up:    { tex: 'fx', frame: 'item_1up', w: 24, anchor: 'center' },
    pickup_kopru:  { tex: 'beam_pickup', frame: 'main', h: 24, anchor: 'center' }
};

/**
 * Tek parça ek görseller (assets/extra/<ad>.webp) → doku 'x_<ad>', tek kare 'img'.
 * ART'ta tex: 'x_<ad>' ile kullanılır; bant / ışın / ateş sütunu kendi kodunda çizilir.
 */
export const EXTRA = [
    'saw', 'enemy_bullet', 'missile', 'spark', 'checkpoint', 'conveyor', 'electric_beam',
    'fire_pillar', 'cable_gate', 'ice_wall', 'rhythm_block', 'boss_guardian_iron',
    'cable_gate_cut', 'ice_wall_melt', 'ice_wall_shatter', 'rhythm_block_off',
    'guardian_hurt', 'guardian_damaged', 'guardian_defeated'
];

/** Hazır yapılar için doku adları */
export const HAZARD_ART = { conveyor: 'x_conveyor', beam: 'x_electric_beam', pillar: 'x_fire_pillar' };

/** Patlama animasyonu kareleri */
export const BOOM_FRAMES = ['fx_boom1', 'fx_boom2', 'fx_boom3'];

/** Karo sayfası (assets/sprites/tiles.webp, 128x128 kareler) */
export const TILE_SHEET = {
    url: 'assets/sprites/tiles.webp', size: 128,
    // görünür kutu [x, y, en, boy] (verilmeyen kare tam dolu sayılır)
    bb: { moving_pad: [6, 30, 116, 67], boss_door_closed: [4, 18, 120, 106], boss_door_open: [4, 17, 120, 107] },
    names: [
        'makas_top', 'makas_wall', 'makas_deco', 'makas_ladder', 'makas_hazard',
        'kaya_top', 'kaya_wall', 'kaya_deco', 'kaya_ladder', 'kaya_hazard',
        'bomba_top', 'bomba_wall', 'bomba_deco', 'bomba_ladder', 'bomba_hazard',
        'ates_top', 'ates_wall', 'ates_deco', 'ates_ladder', 'ates_hazard',
        'buz_top', 'buz_wall', 'buz_deco', 'buz_ladder', 'buz_hazard',
        'simsek_top', 'simsek_wall', 'simsek_deco', 'simsek_ladder', 'simsek_hazard',
        'fortress_top', 'fortress_wall', 'fortress_deco', 'fortress_ladder', 'fortress_hazard',
        'boss_door_closed', 'boss_door_open', 'rail_straight', 'rail_notch', 'moving_pad'
    ]
};

/** Bölüm → görsel tema (karo satırı, arka plan, portre, ikon) */
export const STAGE_ART = {
    kesici:   { tiles: 'makas',    bg: 'bg_makas',    portrait: 'portrait_makas' },
    tas:      { tiles: 'kaya',     bg: 'bg_kaya',     portrait: 'portrait_kaya' },
    elektrik: { tiles: 'simsek',   bg: 'bg_simsek',   portrait: 'portrait_simsek' },
    buz:      { tiles: 'buz',      bg: 'bg_buz',      portrait: 'portrait_buz' },
    ates:     { tiles: 'ates',     bg: 'bg_ates',     portrait: 'portrait_ates' },
    bomba:    { tiles: 'bomba',    bg: 'bg_bomba',    portrait: 'portrait_bomba' },
    doktor:   { tiles: 'fortress', bg: 'bg_fortress', portrait: 'portrait_dr_kabasakal' }
};

/** Silah → menü ikonu (assets/ui) */
export const WEAPON_ICONS = {
    buster: 'ico_classic', kesici: 'ico_makas', tas: 'ico_kaya', elektrik: 'ico_simsek',
    buz: 'ico_buz', ates: 'ico_ates', bomba: 'ico_bomba', kopru: 'ico_kopru'
};

/** Açılışta yüklenen tek görseller */
export const IMAGES = {
    cover: 'assets/ui/cover.webp',
    bg_victory: 'assets/backgrounds/bg_victory.webp',
    ui_dpad: 'assets/ui/ui_dpad.webp',
    ui_btn_jump: 'assets/ui/ui_btn_jump.webp',
    ui_btn_fire: 'assets/ui/ui_btn_fire.webp',
    ui_btn_weapon: 'assets/ui/ui_btn_weapon.webp'
};
for (const s of Object.values(STAGE_ART)) {
    IMAGES[s.bg] = `assets/backgrounds/${s.bg}.webp`;
    IMAGES[s.portrait] = `assets/ui/${s.portrait}.webp`;
}
for (const k of Object.values(WEAPON_ICONS)) IMAGES[k] = `assets/ui/${k}.webp`;
for (const k of EXTRA) IMAGES['x_' + k] = `assets/extra/${k}.webp`;
