// Popeye: Kabasakal İstilası — Core Constants, Weapons, Boss Weakness Matrix & Stage Metadata

export const VIEW_W = 960;
export const VIEW_H = 540;
export const TILE = 36;
export const ROOM_ROWS = 15; // 15 * 36 = 540 px

export const PHYS = {
  GRAVITY: 1520,
  MAX_FALL: 680,
  RUN_SPEED: 232,
  ICE_ACCEL: 540,
  ICE_FRICTION: 0.945,
  JUMP_VY: -598,
  JUMP_CUT: 0.44,
  LADDER_SPEED: 152,
  COYOTE_MS: 85,
  JUMP_BUF_MS: 115,
  INVULN_MS: 1350,
  KNOCKBACK_MS: 270,
};

export const MAX_HP = 28;
export const MAX_EN = 28;
export const START_LIVES = 3;

export const WEAPON_ORDER = [
  'classic', 'makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek', 'kopru',
];

export const WEAPONS = {
  classic: {
    id: 'classic',
    cost: 0,
    maxActive: 3,
    cooldown: 0.14,
    speed: 520,
    color: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.55)',
    icon: 'ico_classic',
    projSprite: 'proj_punch',
    formSprite: 'popeye_classic',
  },
  makas: {
    id: 'makas',
    cost: 2,
    maxActive: 2,
    cooldown: 0.28,
    speed: 380,
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    icon: 'ico_makas',
    projSprite: 'proj_shears1',
    formSprite: 'popeye_makas',
  },
  kaya: {
    id: 'kaya',
    cost: 2,
    maxActive: 2,
    cooldown: 0.34,
    speed: 350,
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.55)',
    icon: 'ico_kaya',
    projSprite: 'proj_boulder',
    formSprite: 'popeye_kaya',
  },
  bomba: {
    id: 'bomba',
    cost: 3,
    maxActive: 2,
    cooldown: 0.40,
    speed: 255,
    color: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.55)',
    icon: 'ico_bomba',
    projSprite: 'proj_bomb',
    formSprite: 'popeye_bomba',
  },
  ates: {
    id: 'ates',
    cost: 3,
    maxActive: 2,
    cooldown: 0.30,
    speed: 440,
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.6)',
    icon: 'ico_ates',
    projSprite: 'proj_fireball',
    formSprite: 'popeye_ates',
  },
  buz: {
    id: 'buz',
    cost: 2,
    maxActive: 2,
    cooldown: 0.30,
    speed: 380,
    color: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.55)',
    icon: 'ico_buz',
    projSprite: 'proj_ice_blade',
    formSprite: 'popeye_buz',
  },
  simsek: {
    id: 'simsek',
    cost: 3,
    maxActive: 1,
    cooldown: 0.34,
    speed: 540,
    color: '#fde047',
    glow: 'rgba(253, 224, 71, 0.65)',
    icon: 'ico_simsek',
    projSprite: 'proj_thunder',
    formSprite: 'popeye_simsek',
  },
  kopru: {
    id: 'kopru',
    cost: 2,
    maxActive: 3,
    cooldown: 0.32,
    speed: 0,
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.55)',
    icon: 'ico_kopru',
    projSprite: 'proj_magnet_beam',
    formSprite: 'popeye_classic',
  },
};

// Authentic Mega Man 1987 style weakness chart
export const BOSS_DAMAGE = {
  makas:         { classic: 2, makas: 1, kaya: 7, bomba: 2, ates: 2, buz: 1, simsek: 2 },
  kaya:          { classic: 2, makas: 1, kaya: 0, bomba: 7, ates: 2, buz: 1, simsek: 2 },
  bomba:         { classic: 2, makas: 2, kaya: 3, bomba: 1, ates: 7, buz: 2, simsek: 2 },
  ates:          { classic: 2, makas: 1, kaya: 3, bomba: 2, ates: 0, buz: 7, simsek: 2 },
  buz:           { classic: 2, makas: 1, kaya: 2, bomba: 2, ates: 4, buz: 0, simsek: 7 },
  simsek:        { classic: 2, makas: 7, kaya: 3, bomba: 2, ates: 2, buz: 2, simsek: 1 },
  guardian:      { classic: 2, makas: 2, kaya: 3, bomba: 4, ates: 4, buz: 2, simsek: 5 },
  dr_kabasakal1: { classic: 2, makas: 2, kaya: 5, bomba: 3, ates: 5, buz: 2, simsek: 2 },
  dr_kabasakal2: { classic: 2, makas: 5, kaya: 2, bomba: 3, ates: 2, buz: 3, simsek: 5 },
};

// 3x3 Stage Select layout slots: 6 outer bosses + center fortress
export const STAGE_SLOTS = [
  'makas', 'kaya', 'bomba',
  'ates',  'fortress', 'buz',
  'simsek',
];

export const STAGES = {
  makas: {
    id: 'makas',
    bossId: 'makas',
    unlockWeapon: 'makas',
    weakness: 'kaya',
    bg: 'bg_makas',
    tileTheme: 'makas',
    accent: '#38bdf8',
    music: 'stage_upbeat',
    portrait: 'portrait_makas',
    slotPos: [0, 0],
  },
  kaya: {
    id: 'kaya',
    bossId: 'kaya',
    unlockWeapon: 'kaya',
    weakness: 'bomba',
    bg: 'bg_kaya',
    tileTheme: 'kaya',
    accent: '#facc15',
    music: 'stage_upbeat',
    portrait: 'portrait_kaya',
    slotPos: [0, 1],
  },
  bomba: {
    id: 'bomba',
    bossId: 'bomba',
    unlockWeapon: 'bomba',
    weakness: 'ates',
    bg: 'bg_bomba',
    tileTheme: 'bomba',
    accent: '#fb7185',
    music: 'stage_upbeat',
    portrait: 'portrait_bomba',
    slotPos: [0, 2],
  },
  ates: {
    id: 'ates',
    bossId: 'ates',
    unlockWeapon: 'ates',
    weakness: 'buz',
    bg: 'bg_ates',
    tileTheme: 'ates',
    accent: '#fb923c',
    music: 'stage_intense',
    portrait: 'portrait_ates',
    slotPos: [1, 0],
  },
  fortress: {
    id: 'fortress',
    bossId: 'dr_kabasakal',
    unlockWeapon: null,
    weakness: 'ates',
    bg: 'bg_fortress',
    tileTheme: 'fortress',
    accent: '#ef4444',
    music: 'fortress',
    portrait: 'portrait_dr_kabasakal',
    slotPos: [1, 1],
    isFinal: true,
  },
  buz: {
    id: 'buz',
    bossId: 'buz',
    unlockWeapon: 'buz',
    weakness: 'simsek',
    bg: 'bg_buz',
    tileTheme: 'buz',
    accent: '#22d3ee',
    music: 'stage_intense',
    portrait: 'portrait_buz',
    slotPos: [1, 2],
  },
  simsek: {
    id: 'simsek',
    bossId: 'simsek',
    unlockWeapon: 'simsek',
    weakness: 'makas',
    bg: 'bg_simsek',
    tileTheme: 'simsek',
    accent: '#fde047',
    music: 'stage_intense',
    portrait: 'portrait_simsek',
    slotPos: [2, 1],
  },
};

export const TILE_TYPES = {
  EMPTY: '.',
  TOP: '#',        // Top surface platform tile (solid)
  WALL: '@',       // Deep wall tile (solid)
  DECO: '%',       // Decorative solid wall panel
  LADDER: 'H',     // Climbable ladder (one-way standable top)
  SPIKE: '^',      // Instant hazard spikes / mines / lava / electrics
  ICE: 'I',        // Slippery ice floor (solid)
  BOULDER: 'B',    // Liftable by Kaya Popeye, shatterable by Simsek Popeye
  BLAST_WALL: 'X', // Shatterable by Bomba Popeye
  ICE_WALL: 'W',   // Meltable by Ates Popeye
  CABLE_GATE: 'C', // Cuttable by Makas Popeye
  FIRE_JET: 'F',   // Periodic rising flame pillar; Buz Popeye freezes into solid column!
  RHYTHM: 'R',     // Disappearing timed block (group phase via room meta)
  RAIL_TRACK: '-', // Overhead mine rail track (visual)
  RAIL_NOTCH: '_', // Drop notch along rail track
  BOSS_DOOR: 'D',  // Boss shutter door
  SPAWN: 'S',      // Player start / checkpoint
  PICKUP_HP_S: 'h',
  PICKUP_HP_L: 'Q',
  PICKUP_EN_S: 'e',
  PICKUP_EN_L: 'E',
  PICKUP_1UP: '1',
  PICKUP_ANCHOR: 'A',
  PICKUP_KOPRU: 'K', // Magnet Beam secret pickup!
};

export const SOLID_TILES = new Set([
  TILE_TYPES.TOP,
  TILE_TYPES.WALL,
  TILE_TYPES.DECO,
  TILE_TYPES.ICE,
  TILE_TYPES.BOULDER,
  TILE_TYPES.BLAST_WALL,
  TILE_TYPES.ICE_WALL,
  TILE_TYPES.CABLE_GATE,
]);
