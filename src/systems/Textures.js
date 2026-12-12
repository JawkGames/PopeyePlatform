// =====================================================================
//  GEÇİCİ GÖRSELLER — config/assets.js'de url'si olmayan her şeyi
//  basit şekil olarak çizer. Gerçek görsel koyduğunda bu atlanır.
// =====================================================================
import { ASSETS, TILESET } from '../config/assets.js';
import { ATLAS } from '../config/atlas.gen.js';
import '../config/atlas.extra.js';
import { ART, TILE_SHEET, IMAGES, EXTRA } from '../config/sprites.js';
import { TILE } from '../config/game.js';
import { T } from '../levels/legend.js';

function darker(color, f = 0.55) {
    const r = ((color >> 16) & 255) * f, g = ((color >> 8) & 255) * f, b = (color & 255) * f;
    return (r << 16) | (g << 8) | b;
}

function lighter(color, f = 0.35) {
    const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
    return ((r + (255 - r) * f) << 16) | ((g + (255 - g) * f) << 8) | (b + (255 - b) * f);
}

function drawShape(g, a) {
    const { w, h, color } = a;
    const edge = darker(color);
    g.fillStyle(edge, 1);
    switch (a.shape) {
        case 'circle':
            g.fillEllipse(w / 2, h / 2, w, h);
            g.fillStyle(color, 1);
            g.fillEllipse(w / 2, h / 2, w - 4, h - 4);
            break;
        case 'diamond':
            g.fillPoints([{ x: w / 2, y: 0 }, { x: w, y: h / 2 }, { x: w / 2, y: h }, { x: 0, y: h / 2 }], true);
            g.fillStyle(color, 1);
            g.fillPoints([{ x: w / 2, y: 2 }, { x: w - 3, y: h / 2 }, { x: w / 2, y: h - 2 }, { x: 3, y: h / 2 }], true);
            break;
        case 'tri':
            g.fillTriangle(w / 2, 0, w, h, 0, h);
            g.fillStyle(color, 1);
            g.fillTriangle(w / 2, 3, w - 3, h - 2, 3, h - 2);
            break;
        default:
            g.fillRect(0, 0, w, h);
            g.fillStyle(color, 1);
            g.fillRect(2, 2, w - 4, h - 4);
            g.fillStyle(lighter(color), 1);
            g.fillRect(2, 2, w - 4, 3);
    }
    if (a.face) {
        // Sağa bakan göz (sprite flipX ile sola döner)
        const ey = Math.round(h * 0.36);
        const ex = Math.round(w * 0.62);
        const s = Math.max(3, Math.round(Math.min(w, h) * 0.14));
        g.fillStyle(0x000000, 1);
        g.fillRect(ex, ey, s, s + 1);
        g.fillRect(ex + s + 2, ey, s, s + 1);
    }
}

/** Boot'ta çağrılır: url'si olmayan tüm görselleri üretir. */
export function generatePlaceholders(scene) {
    for (const [key, a] of Object.entries(ASSETS)) {
        if (scene.textures.exists(key)) continue; // gerçek görsel yüklendiyse dokunma
        const g = scene.make.graphics({ x: 0, y: 0 }, false);
        drawShape(g, a);
        g.generateTexture(key, a.w, a.h);
        g.destroy();
    }
    // HUD ve efektler için düz beyaz piksel
    if (!scene.textures.exists('px')) {
        const g = scene.make.graphics({ x: 0, y: 0 }, false);
        g.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
        g.generateTexture('px', 4, 4);
        g.destroy();
    }
}

/**
 * Bölüm temasına göre karo seti üretir (8 karo, yan yana).
 * Kendi karo setin varsa (TILESET.url) onu kullanır.
 */
export function getTilesetKey(scene, theme, stageId) {
    if (TILESET.url && scene.textures.exists('tileset_custom')) return 'tileset_custom';
    const key = 'tiles_' + stageId;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const S = TILE;
    const solid = theme.solid ?? 0x6a6a7a;
    const dark = darker(solid, 0.6);
    const light = lighter(solid, 0.3);

    const at = (i) => i * S;

    // 0 zemin
    let x = at(T.SOLID);
    g.fillStyle(dark, 1).fillRect(x, 0, S, S);
    g.fillStyle(solid, 1).fillRect(x + 1, 1, S - 2, S - 2);
    g.fillStyle(light, 1).fillRect(x + 1, 1, S - 2, 3);
    g.fillStyle(dark, 1).fillRect(x + 1, S / 2, S - 2, 2).fillRect(x + S / 2, 1, 2, S / 2);

    // 1 buz
    x = at(T.ICE);
    g.fillStyle(0x5fb8e0, 1).fillRect(x, 0, S, S);
    g.fillStyle(0xbfefff, 1).fillRect(x + 1, 1, S - 2, S - 2);
    g.fillStyle(0xffffff, 1).fillRect(x + 4, 6, 10, 3).fillRect(x + 16, 16, 10, 3);

    // 2-3 bantlar
    for (const [idx, dir] of [[T.CONV_L, -1], [T.CONV_R, 1]]) {
        x = at(idx);
        g.fillStyle(0x303038, 1).fillRect(x, 0, S, S);
        g.fillStyle(0x58586a, 1).fillRect(x, 0, S, 10);
        g.fillStyle(0xffd23a, 1);
        for (let k = 0; k < 2; k++) {
            const cx = x + 8 + k * 14;
            if (dir > 0) g.fillTriangle(cx, 1, cx + 7, 5, cx, 9);
            else g.fillTriangle(cx + 7, 1, cx, 5, cx + 7, 9);
        }
    }

    // 4 tek yönlü platform
    x = at(T.ONEWAY);
    g.fillStyle(theme.accent ?? 0xc49a3c, 1).fillRect(x, 0, S, 10);
    g.fillStyle(darker(theme.accent ?? 0xc49a3c), 1).fillRect(x, 8, S, 2);

    // 5 merdiven
    x = at(T.LADDER);
    g.fillStyle(0xd8c070, 1).fillRect(x + 6, 0, 4, S).fillRect(x + S - 10, 0, 4, S);
    for (let y = 4; y < S; y += 9) g.fillRect(x + 6, y, S - 12, 3);

    // 6 diken
    x = at(T.SPIKE);
    g.fillStyle(0xe8e8f0, 1);
    for (let k = 0; k < 4; k++) g.fillTriangle(x + k * 8, S, x + k * 8 + 4, S - 18, x + k * 8 + 8, S);
    g.fillStyle(0x808090, 1).fillRect(x, S - 4, S, 4);

    // 7 lav
    x = at(T.LAVA);
    g.fillStyle(0xc02000, 1).fillRect(x, 0, S, S);
    g.fillStyle(0xff7a10, 1).fillRect(x, 4, S, S - 4);
    g.fillStyle(0xffd040, 1).fillRect(x + 3, 8, 8, 3).fillRect(x + 18, 14, 9, 3);

    g.generateTexture(key, S * 8, S);
    g.destroy();
    return key;
}

// =====================================================================
//  ÇİZİMLER (Gemini görselleri) — config/sprites.js ART tablosu
// =====================================================================

/** Boot preload'da çağrılır: tüm çizim dokularını ve tek görselleri yükler. */
export function loadArt(scene) {
    for (const [key, a] of Object.entries(ATLAS)) scene.load.image(key, a.url);
    scene.load.image('tl', TILE_SHEET.url);
    for (const [key, url] of Object.entries(IMAGES)) scene.load.image(key, url);
}

/** Boot create'te çağrılır: dokulara isimli kareler ekler (setFrame('idle') gibi). */
export function buildArtFrames(scene) {
    for (const [key, a] of Object.entries(ATLAS)) {
        if (!scene.textures.exists(key)) continue;
        const tex = scene.textures.get(key);
        const cols = Math.max(1, Math.floor(tex.source[0].width / a.fw));
        for (const [name, f] of Object.entries(a.frames)) {
            const i = f[0];
            tex.add(name, 0, (i % cols) * a.fw, Math.floor(i / cols) * a.fh, a.fw, a.fh);
        }
    }
    // tek parça ek görseller: tüm görsel tek kare ('img'), ayak = alt kenar
    for (const name of EXTRA) {
        const key = 'x_' + name;
        if (!scene.textures.exists(key)) continue;
        const tex = scene.textures.get(key);
        const w = tex.source[0].width, h = tex.source[0].height;
        tex.add('img', 0, 0, 0, w, h);
        ATLAS[key] = { fw: w, fh: h, foot: h, frames: { img: [0, 0, 0, w, h] } };
    }
    // karo sayfası
    if (scene.textures.exists('tl')) {
        const S = TILE_SHEET.size;
        const tex = scene.textures.get('tl');
        const cols = Math.floor(tex.source[0].width / S);
        const frames = {};
        TILE_SHEET.names.forEach((name, i) => {
            tex.add(name, 0, (i % cols) * S, Math.floor(i / cols) * S, S, S);
            const bb = TILE_SHEET.bb[name] || [0, 0, S, S];
            frames[name] = [i, ...bb];
        });
        ATLAS.tl = { fw: S, fh: S, foot: S, frames };
    }
}

/** Bu anahtarın çizimi yüklü mü? */
export function hasArt(scene, key) {
    const v = ART[key];
    return !!(v && ATLAS[v.tex] && scene.textures.exists(v.tex));
}

/** Çarpışma kutusu (dünya pikseli) — config/assets.js */
export function hitOf(key) {
    const a = ASSETS[key];
    return a ? { w: a.w, h: a.h } : { w: 16, h: 16 };
}

/**
 * Sprite'ı çizimiyle giydirir: doku, kare, ölçek ve orijin.
 * Orijin, çarpışma kutusunun ortası sprite'ın (x,y) noktasına gelecek şekilde ayarlanır,
 * böylece eski oyun mantığı (x,y = kutu ortası) hiç değişmez.
 * Çizim yoksa eski şekle ve ASSETS boyutuna döner.
 */
export function applyDisplay(sprite, key, hit) {
    const a = ASSETS[key];
    if (!hasArt(sprite.scene, key)) {
        if (sprite.texture.key !== key && sprite.scene.textures.exists(key)) sprite.setTexture(key);
        if (a) sprite.setDisplaySize(a.w, a.h);
        return sprite;
    }
    const v = ART[key];
    const A = ATLAS[v.tex];
    const ref = A.frames[v.frame];
    sprite.setTexture(v.tex, v.frame);
    let sx, sy;
    if (v.w && v.h) { sx = v.w / ref[3]; sy = v.h / ref[4]; }
    else if (v.w) sx = sy = v.w / ref[3];
    else sx = sy = (v.h || 32) / ref[4];
    sprite.setScale(sx, sy);
    const box = hit || (a ? { w: a.w, h: a.h } : { w: 16, h: 16 });
    const anchor = v.anchor || 'foot';
    let oy;
    if (anchor === 'center') oy = (ref[2] + ref[4] / 2) / A.fh;
    else if (anchor === 'top') oy = (ref[2] + box.h / 2 / sy) / A.fh;
    else oy = (A.foot - box.h / 2 / sy) / A.fh;
    const ox = anchor === 'center' || v.tex === 'tl' ? (ref[1] + ref[3] / 2) / A.fw : 0.5;
    sprite.setOrigin(ox, oy);
    sprite.artKey = key;
    return sprite;
}

/** Aynı dokudaki başka kareye geç (yoksa dokunmaz). */
export function setPose(sprite, frame, tex) {
    const t = tex || sprite.texture.key;
    const A = ATLAS[t];
    if (!A || !A.frames[frame]) return;
    if (sprite.texture.key !== t) sprite.setTexture(t, frame);
    else if (sprite.frame.name !== frame) sprite.setFrame(frame, false, false);
}

/**
 * Fizik gövdesini DÜNYA pikseli cinsinden ayarlar ve sprite'ın orijinine ortalar
 * (ölçek ve orijinden bağımsız: gövde ortası = sprite x,y).
 */
export function setBodyWorldSize(sprite, w, h) {
    const sx = Math.abs(sprite.scaleX) || 1, sy = Math.abs(sprite.scaleY) || 1;
    const lw = w / sx, lh = h / sy;
    sprite.body.setSize(lw, lh, false);
    sprite.body.setOffset(sprite.displayOriginX - lw / 2, sprite.displayOriginY - lh / 2);
}

/**
 * Statik nesneye (blok, kapı) ayrı bir çizim takar; nesnenin kendisi görünmez kalır,
 * fizik gövdesi eskisi gibi karo boyutunda çalışır. Nesne yok olunca çizim de gider.
 */
export function attachArt(obj, key, depth) {
    const scene = obj.scene;
    if (!hasArt(scene, key)) return null;
    const img = applyDisplay(scene.add.image(obj.x, obj.y, key), key, { w: obj.displayWidth, h: obj.displayHeight });
    img.setDepth(depth ?? obj.depth);
    obj.setVisible(false);
    obj.art = img;
    obj.once('destroy', () => img.destroy());
    return img;
}

/**
 * Menüler için çizim: tex/frame karesini ayak noktası (x, footY) olacak ve
 * görünür yüksekliği h olacak şekilde koyar. Çizim yoksa null.
 */
export function poseImage(scene, x, footY, tex, frame, h) {
    const A = ATLAS[tex];
    if (!A || !A.frames[frame] || !scene.textures.exists(tex)) return null;
    const f = A.frames[frame];
    const img = scene.add.image(x, footY, tex, frame);
    img.setScale(h / f[4]);
    img.setOrigin(0.5, (A.foot ?? (f[2] + f[4])) / A.fh);
    return img;
}
