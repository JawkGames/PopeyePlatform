// =====================================================================
//  KIRILABİLİR BLOKLAR — harfler levels/legend.js BLOCK_CHARS'ta.
//  Her tür: görsel (art), çizim yoksa doku + renk, hangi silahın kırdığı (by).
//  by[silah] = kırılınca kısa süre görünen hâl görseli (null = sadece toz).
//  Bomba patlaması by.bomba olan her bloğu kırar.
// =====================================================================
export const BLOCK_KINDS = {
    breakable: { art: 'breakable', tex: 'breakable', color: 0xa07850, by: { bomba: null } },
    rock:      { art: 'rock', tex: 'rock', color: 0x9a6b3c, by: { bomba: null } },
    ice:       { art: 'ice_wall', tex: 'breakable', color: 0x9fe6ff, tint: true, by: { ates: 'ice_wall_melt', bomba: 'ice_wall_shatter' } },
    cable:     { art: 'cable_gate', tex: 'breakable', color: 0xc89a5a, tint: true, by: { kesici: 'cable_gate_cut' } }
};

/** Bu silah bu bloğu kırar mı? */
export function breaksBlock(kind, weapon) {
    const by = BLOCK_KINDS[kind]?.by;
    return !!by && !!weapon && weapon in by;
}

/** Ritim blokları: her adımda bir grup yanar; sonraki grup adımın sonuna doğru erken yanar. */
export const RHYTHM = { step: 870, phases: 3, warn: 0.45, early: 0.75 };
