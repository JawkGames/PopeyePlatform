// =====================================================================
//  KARO ÇİZİMİ + ARKA PLAN (Gemini görselleri)
//  Çarpışma eski 32'lik karo katmanında kalır (görünmez).
//  Görünen karolar ayrı bir katmanda, 2 kat çözünürlükte (64 px) çizilir.
// =====================================================================
import { TILE, RS, GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { T, SOLID_TILES } from '../levels/legend.js';
import { TILE_SHEET, STAGE_ART } from '../config/sprites.js';

const P = TILE * RS; // görünen karonun doku pikseli

// görünen karo sırası
const V = { TOP: 0, WALL: 1, DECO: 2, LADDER: 3, SPIKE: 4, ICE: 5, LAVA: 6, ONEWAY: 7, CONV_L: 8, CONV_R: 9 };

function cell(name) {
    const i = TILE_SHEET.names.indexOf(name);
    const S = TILE_SHEET.size;
    return { x: (i % 5) * S, y: Math.floor(i / 5) * S, S };
}

/** Bölümün görünen karo setini üret (bir kez, sonra önbellekte). */
function buildTileset(scene, theme) {
    const key = 'tv_' + theme;
    if (scene.textures.exists(key)) return key;
    if (!scene.textures.exists('tl')) return null;
    const src = scene.textures.get('tl').getSourceImage();
    const tex = scene.textures.createCanvas(key, P * 10, P);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const put = (slot, name, crop) => {
        const c = cell(name);
        const [cx, cy, cw, ch] = crop || [0, 0, c.S, c.S];
        const dh = crop ? Math.round(P * ch / cw) : P;
        ctx.drawImage(src, c.x + cx, c.y + cy, cw, ch, slot * P, 0, P, Math.min(P, dh));
    };
    put(V.TOP, theme + '_top');
    put(V.WALL, theme + '_wall');
    put(V.DECO, theme + '_deco');
    put(V.LADDER, theme + '_ladder');
    put(V.SPIKE, (theme === 'ates' ? 'fortress' : theme) + '_hazard');
    put(V.ICE, 'buz_top');
    put(V.LAVA, 'ates_hazard');
    put(V.ONEWAY, 'moving_pad', [6, 30, 116, 52]);
    // taşıyıcı bantlar: çizim yok, kodla
    for (const [slot, dir] of [[V.CONV_L, -1], [V.CONV_R, 1]]) {
        const x = slot * P;
        ctx.fillStyle = '#2a2a33'; ctx.fillRect(x, 0, P, P);
        ctx.fillStyle = '#5a5a6c'; ctx.fillRect(x, 0, P, P * 0.32);
        ctx.fillStyle = '#16161c'; ctx.fillRect(x, P * 0.32, P, 3);
        ctx.fillStyle = '#ffd23a';
        for (let k = 0; k < 2; k++) {
            const ax = x + P * 0.2 + k * P * 0.42, w = P * 0.2, y0 = 3, y1 = P * 0.28;
            ctx.beginPath();
            if (dir > 0) { ctx.moveTo(ax, y0); ctx.lineTo(ax + w, (y0 + y1) / 2); ctx.lineTo(ax, y1); }
            else { ctx.moveTo(ax + w, y0); ctx.lineTo(ax, (y0 + y1) / 2); ctx.lineTo(ax + w, y1); }
            ctx.fill();
        }
        ctx.fillStyle = '#3c3c48';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + P * (0.125 + k * 0.25), P * 0.66, P * 0.09, 0, Math.PI * 2); ctx.fill(); }
    }
    tex.refresh();
    return key;
}

/** Görünen karo katmanını kur. lv: parseLevel çıktısı. */
export function buildTileArt(scene, lv, stageId) {
    const theme = (STAGE_ART[stageId] || STAGE_ART.kesici).tiles;
    const key = buildTileset(scene, theme);
    if (!key) return null;
    const isSolid = (r, c) => r >= 0 && r < lv.rows && SOLID_TILES.includes(lv.tiles[r][c]);
    const data = lv.tiles.map((row, r) => row.map((t, c) => {
        switch (t) {
            case T.SOLID: return isSolid(r - 1, c) ? (((c * 7 + r * 13) % 11) === 0 ? V.DECO : V.WALL) : V.TOP;
            case T.ICE: return V.ICE;
            case T.CONV_L: return V.CONV_L;
            case T.CONV_R: return V.CONV_R;
            case T.ONEWAY: return V.ONEWAY;
            case T.LADDER: return V.LADDER;
            case T.SPIKE: return V.SPIKE;
            case T.LAVA: return V.LAVA;
            default: return -1;
        }
    }));
    const map = scene.make.tilemap({ data, tileWidth: P, tileHeight: P });
    const ts = map.addTilesetImage('tv', key, P, P, 0, 0);
    const layer = map.createLayer(0, ts, 0, 0);
    layer.setScale(1 / RS).setDepth(2);
    return layer;
}

/** Kaydırmalı arka plan (kameraya sabit, yavaş kayar). */
export function addBackground(scene, stageId) {
    const key = (STAGE_ART[stageId] || {}).bg;
    if (!key || !scene.textures.exists(key)) return null;
    const img = scene.textures.get(key).getSourceImage();
    const ox = GAME_WIDTH * (RS - 1) / 2, oy = GAME_HEIGHT * (RS - 1) / 2;
    const bg = scene.add.tileSprite(ox, oy, GAME_WIDTH, GAME_HEIGHT, key).setOrigin(0).setScrollFactor(0).setDepth(-10);
    const sc = GAME_HEIGHT / img.height;
    bg.setTileScale(sc, sc);
    bg.setTint(0xa8a8b4);
    bg.follow = (cam) => { bg.tilePositionX = cam.scrollX * 0.25 / sc; };
    return bg;
}
