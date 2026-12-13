// =====================================================================
//  BÖLÜM GÖRÜNÜMÜ (v0.05) — 2018 tarzı dolu, katmanlı sahne; çizimler bizim.
//   1) Arka plan resmi (uzak) + derinlik puslu geçiş
//   2) Orta plan: temaya göre kodla çizilen yapı siluetleri (vinç, kule, baca...)
//      ışık kenarı ve yanan pencerelerle, ayrı hızda kayar (paralaks)
//   3) İç mekân ekranlarında koyu arka duvar + karoların dibinde yumuşak gölge
//   4) Karakter ve düşmanların altında zemine düşen gölge
//   5) Temaya göre hafif hava efekti (kar, kıvılcım, toz, yağmur, duman)
//   6) Kenar karartması (vinyet)
//  Pahalı işler bir kez (bölüm açılırken) yapılır; her karede sadece kaydırma.
// =====================================================================
import { TILE, RS, GAME_WIDTH, GAME_HEIGHT, SCREEN_COLS, SCREEN_ROWS } from '../config/game.js';
import { STAGE_ART, TILE_SHEET } from '../config/sprites.js';
import { SOLID_TILES } from '../levels/legend.js';

/** Tema ayarları: pus rengi, silüet rengi, ışık kenarı, pencere ışığı, yapı türü, hava efekti. */
export const LOOK = {
    kesici:   { haze: '#8cc4e4', sil: '#1f3a52', rim: '#ffe1a0', glow: '#ffd36a', kind: 'harbor',  fx: 'mist',   parallax: 0.5 },
    tas:      { haze: '#d8b080', sil: '#4c3020', rim: '#ffd2a0', glow: '#ffb860', kind: 'quarry',  fx: 'dust',   parallax: 0.5 },
    elektrik: { haze: '#6070b8', sil: '#141a36', rim: '#a8d8ff', glow: '#fff07a', kind: 'plant',   fx: 'rain',   parallax: 0.55 },
    buz:      { haze: '#c4ecff', sil: '#3e6f96', rim: '#ffffff', glow: '#dcf6ff', kind: 'glacier', fx: 'snow',   parallax: 0.5 },
    ates:     { haze: '#ff9c5c', sil: '#3a1410', rim: '#ffb468', glow: '#ff8024', kind: 'foundry', fx: 'embers', parallax: 0.5 },
    bomba:    { haze: '#a8ae84', sil: '#272c20', rim: '#ffe0a0', glow: '#ffcc58', kind: 'depot',   fx: 'smoke',  parallax: 0.5 },
    doktor:   { haze: '#a07ccc', sil: '#1c1430', rim: '#d8b0ff', glow: '#80ffd8', kind: 'castle',  fx: 'motes',  parallax: 0.5 }
};

/** Mobil sınırı: aynı anda en çok bu kadar hava parçacığı. */
const FX_MAX = { mist: 14, dust: 22, rain: 40, snow: 36, embers: 26, smoke: 10, motes: 22 };

// ------------------------------------------------------------------ yardımcılar
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function hexMix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
    return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0');
}

function screenLayer(scene, depth) {
    return scene.add.container(GAME_WIDTH * (RS - 1) / 2, GAME_HEIGHT * (RS - 1) / 2).setScrollFactor(0).setDepth(depth);
}

// ------------------------------------------------------------------ 2) ORTA PLAN SİLUETLERİ
const MID_W = 960;              // dokunun mantıksal eni (1.5 ekran, yatay tekrar eder)
const MID_H = GAME_HEIGHT;

/** Silüeti dolgu + ışık kenarıyla çiz. path: ctx üzerinde yol kuran fonksiyon. */
function shape(ctx, L, top, bottom, path, rimSide = -1) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, hexMix(L.sil, L.haze, 0.42));
    g.addColorStop(1, L.sil);
    ctx.beginPath(); path(); ctx.fillStyle = g; ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.translate(rimSide * 2, 2);
    ctx.beginPath(); path();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = L.rim; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
}

function windows(ctx, L, r, x, y, w, h, gap = 9) {
    ctx.fillStyle = L.glow;
    for (let yy = y + 5; yy < y + h - 6; yy += gap) {
        for (let xx = x + 4; xx < x + w - 5; xx += gap) {
            if (r() < 0.38) { ctx.globalAlpha = 0.55 + r() * 0.45; ctx.fillRect(xx, yy, 3, 4); }
        }
    }
    ctx.globalAlpha = 1;
}

const KINDS = {
    harbor(ctx, L, r) {
        for (let x = 30; x < MID_W; x += 150 + r() * 70) {
            const base = MID_H - 70 - r() * 20, h = 150 + r() * 60, top = base - h, bw = 16;
            shape(ctx, L, top, base, () => { ctx.rect(x, top, bw, h); ctx.rect(x - 10, top - 8, 110 + r() * 30, 10); });
            ctx.strokeStyle = L.sil; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2;
            for (let y = top + 4; y < base; y += 12) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + bw, y + 12); ctx.stroke(); }
            ctx.beginPath(); ctx.moveTo(x + 80, top); ctx.lineTo(x + 80, top + 40 + r() * 40); ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.fillStyle = L.glow; ctx.beginPath(); ctx.arc(x + bw / 2, top - 12, 2.5, 0, 7); ctx.fill();
        }
        for (let x = -40; x < MID_W; x += 260 + r() * 90) {
            const y = MID_H - 60, w = 200 + r() * 60, h = 34;
            shape(ctx, L, y - h - 40, y, () => {
                ctx.moveTo(x, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x + w - 24, y); ctx.lineTo(x + 18, y); ctx.closePath();
                ctx.rect(x + 40, y - h - 26, 60, 26); ctx.rect(x + 56, y - h - 48, 12, 22);
            });
            windows(ctx, L, r, x + 40, y - h - 26, 60, 26, 8);
        }
    },
    quarry(ctx, L, r) {
        for (let x = -60; x < MID_W; x += 120 + r() * 80) {
            const w = 110 + r() * 90, h = 110 + r() * 120, b = MID_H - 50, t = b - h;
            shape(ctx, L, t, b, () => {
                ctx.moveTo(x, b); ctx.lineTo(x + w * 0.18, t + 20); ctx.lineTo(x + w * 0.35, t);
                ctx.lineTo(x + w * 0.62, t + 6); ctx.lineTo(x + w * 0.8, t + 34); ctx.lineTo(x + w, b); ctx.closePath();
            });
            ctx.strokeStyle = L.sil; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
            for (let k = 1; k < 4; k++) { const y = t + h * k / 4; ctx.beginPath(); ctx.moveTo(x + w * 0.12, y); ctx.lineTo(x + w * 0.88, y + 4); ctx.stroke(); }
            ctx.globalAlpha = 1;
        }
        for (let x = 80; x < MID_W; x += 320) {
            const b = MID_H - 50, t = b - 90;
            shape(ctx, L, t, b, () => { ctx.rect(x, t, 4, 90); ctx.rect(x + 46, t, 4, 90); ctx.rect(x, t, 50, 4); ctx.rect(x, t + 44, 50, 3); });
            ctx.fillStyle = L.glow; ctx.beginPath(); ctx.arc(x + 25, t - 6, 3, 0, 7); ctx.fill();
        }
    },
    plant(ctx, L, r) {
        for (let x = 0; x < MID_W; x += 300) {
            const b = MID_H - 50, t = b - 150;
            shape(ctx, L, t, b, () => {
                ctx.moveTo(x + 40, b); ctx.quadraticCurveTo(x + 62, t + 90, x + 48, t);
                ctx.lineTo(x + 112, t); ctx.quadraticCurveTo(x + 98, t + 90, x + 120, b); ctx.closePath();
            });
            ctx.globalAlpha = 0.25; ctx.fillStyle = L.haze;
            ctx.beginPath(); ctx.ellipse(x + 80, t - 18, 34, 14, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        }
        const tops = [];
        for (let x = 170; x < MID_W + 150; x += 150) {
            const b = MID_H - 50, t = b - 190 - r() * 20; tops.push([x, t]);
            shape(ctx, L, t, b, () => {
                ctx.moveTo(x - 26, b); ctx.lineTo(x - 3, t); ctx.lineTo(x + 3, t); ctx.lineTo(x + 26, b); ctx.closePath();
                ctx.rect(x - 30, t + 30, 60, 4); ctx.rect(x - 22, t + 70, 44, 3);
            });
            ctx.fillStyle = L.glow; ctx.beginPath(); ctx.arc(x, t - 4, 2.5, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = L.sil; ctx.lineWidth = 1.2;
        for (let i = 0; i < tops.length - 1; i++) {
            for (const dy of [30, 70]) {
                const [ax, ay] = tops[i], [bx, by] = tops[i + 1];
                ctx.beginPath(); ctx.moveTo(ax + 28, ay + dy); ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + dy + 26, bx - 28, by + dy); ctx.stroke();
            }
        }
    },
    glacier(ctx, L, r) {
        for (let x = -40; x < MID_W; x += 70 + r() * 60) {
            const w = 60 + r() * 70, h = 80 + r() * 170, b = MID_H - 40, t = b - h;
            shape(ctx, L, t, b, () => {
                ctx.moveTo(x, b); ctx.lineTo(x + w * 0.42, t); ctx.lineTo(x + w * 0.56, t + h * 0.18); ctx.lineTo(x + w, b); ctx.closePath();
            }, 1);
            ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(x + w * 0.42, t); ctx.lineTo(x + w * 0.3, t + h * 0.5); ctx.lineTo(x + w * 0.46, t + h * 0.3); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
        }
    },
    foundry(ctx, L, r) {
        for (let x = 0; x < MID_W; x += 130 + r() * 60) {
            const b = MID_H - 50, w = 22 + r() * 12, h = 150 + r() * 90, t = b - h;
            shape(ctx, L, t, b, () => { ctx.rect(x, t, w, h); ctx.rect(x - 3, t, w + 6, 8); });
            ctx.fillStyle = L.glow; ctx.globalAlpha = 0.8;
            for (let y = t + 30; y < b - 20; y += 34) ctx.fillRect(x + 3, y, w - 6, 3);
            ctx.globalAlpha = 1;
        }
        for (let x = 60; x < MID_W; x += 240 + r() * 60) {
            const b = MID_H - 50, t = b - 70;
            shape(ctx, L, t, b, () => { ctx.rect(x, t, 150, 70); ctx.rect(x - 20, t + 20, 200, 8); });
            ctx.fillStyle = L.glow; ctx.globalAlpha = 0.9; ctx.fillRect(x + 20, t + 36, 110, 10); ctx.globalAlpha = 1;
        }
    },
    depot(ctx, L, r) {
        for (let x = -30; x < MID_W; x += 190 + r() * 60) {
            const b = MID_H - 50, w = 150 + r() * 40, h = 70 + r() * 30, t = b - h;
            shape(ctx, L, t - 26, b, () => { ctx.moveTo(x, b); ctx.lineTo(x, t); ctx.lineTo(x + w / 2, t - 26); ctx.lineTo(x + w, t); ctx.lineTo(x + w, b); ctx.closePath(); });
            windows(ctx, L, r, x + 10, t + 4, w - 20, 24, 11);
        }
        for (let x = 100; x < MID_W; x += 210 + r() * 40) {
            const b = MID_H - 50;
            for (let k = 0; k < 3; k++) shape(ctx, L, b - 60, b, () => ctx.rect(x + (k === 2 ? 14 : k * 28), b - (k === 2 ? 52 : 26), 26, 26));
        }
    },
    castle(ctx, L, r) {
        for (let x = 0; x < MID_W; x += 110 + r() * 50) {
            const b = MID_H - 40, w = 34 + r() * 22, h = 120 + r() * 140, t = b - h;
            shape(ctx, L, t - 30, b, () => { ctx.rect(x, t, w, h); ctx.moveTo(x - 6, t); ctx.lineTo(x + w / 2, t - 30); ctx.lineTo(x + w + 6, t); ctx.closePath(); });
            windows(ctx, L, r, x, t + 10, w, h - 20, 12);
            if (r() < 0.5) { ctx.strokeStyle = L.sil; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + w / 2, t - 30); ctx.lineTo(x + w / 2, t - 54); ctx.stroke(); ctx.fillStyle = L.glow; ctx.beginPath(); ctx.arc(x + w / 2, t - 56, 2.5, 0, 7); ctx.fill(); }
        }
    }
};

function buildMidground(scene, stageId, L) {
    const key = 'mid_' + stageId;
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, MID_W * RS, MID_H * RS);
    const ctx = tex.getContext();
    ctx.scale(RS, RS);
    const r = rng(stageId.length * 7919 + stageId.charCodeAt(0));
    (KINDS[L.kind] || KINDS.harbor)(ctx, L, r);
    // alt kısım zemine doğru koyulaşır (oyun alanıyla birleşir)
    const g = ctx.createLinearGradient(0, MID_H - 90, 0, MID_H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, L.sil);
    ctx.fillStyle = g; ctx.fillRect(0, MID_H - 90, MID_W, 90);
    tex.refresh();
    return key;
}

/** Ekranı kaplayan dikey renk geçişi (pus) dokusu. */
function gradientTex(scene, key, stops) {
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, 4, 256);
    const ctx = tex.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
    tex.refresh();
    return key;
}

function vignetteTex(scene) {
    const key = 'look_vignette';
    if (scene.textures.exists(key)) return key;
    const w = 320, h = 180;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    tex.refresh();
    return key;
}

// ------------------------------------------------------------------ 3) ARKA DUVAR + GÖLGE KAROLARI
const P = TILE * RS;
const SH = 16;                 // 4 kenar gölge maskesi (üst=1, sol=2, sağ=4, alt=8)

function sheetCell(name) {
    const i = TILE_SHEET.names.indexOf(name);
    const S = TILE_SHEET.size;
    return i < 0 ? null : { x: (i % 5) * S, y: Math.floor(i / 5) * S, S };
}

/** 0..15: sadece gölge (dış mekân), 16..31: arka duvar + gölge (iç mekân). */
function buildShadeSet(scene, theme) {
    const key = 'shade_' + theme;
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, P * SH * 2, P);
    const ctx = tex.getContext();
    const wall = scene.textures.exists('tl') ? sheetCell(theme + '_wall') : null;
    const src = wall ? scene.textures.get('tl').getSourceImage() : null;
    const edge = (x, m, a) => {
        const d = P * 0.42;
        const pairs = [[1, x, 0, x, d, 0, 0, P, d], [2, x, 0, x + d, 0, 0, 0, d, P], [4, x + P, 0, x + P - d, 0, P - d, 0, d, P], [8, x, P, x, P - d, 0, P - d, P, d]];
        for (const [bit, x0, y0, x1, y1, rx, ry, rw, rh] of pairs) {
            if (!(m & bit)) continue;
            const g = ctx.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, `rgba(0,0,12,${a})`); g.addColorStop(1, 'rgba(0,0,12,0)');
            ctx.fillStyle = g; ctx.fillRect(x + rx, ry, rw, rh);
        }
    };
    for (let m = 0; m < SH; m++) {
        edge(m * P, m, 0.38);
        const x = (SH + m) * P;
        if (src) {
            ctx.drawImage(src, wall.x, wall.y, wall.S, wall.S, x, 0, P, P);
            ctx.fillStyle = 'rgba(8,10,26,0.68)'; ctx.fillRect(x, 0, P, P);
        } else { ctx.fillStyle = '#141824'; ctx.fillRect(x, 0, P, P); }
        ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, 0, P, 2);
        edge(x, m, 0.6);
    }
    tex.refresh();
    return key;
}

/** İç mekân ekranı: tavanı büyük ölçüde dolu ya da iki yanı duvarla kapalı. */
function indoorScreens(lv) {
    const sw = SCREEN_COLS, sh = SCREEN_ROWS;
    const solid = (r, c) => SOLID_TILES.includes(lv.tiles[r][c]);
    const res = new Set();
    for (let sy = 0; sy * sh < lv.rows; sy++) {
        for (let sx = 0; sx * sw < lv.cols; sx++) {
            const r0 = sy * sh, c0 = sx * sw;
            let roof = 0, sides = true, empty = 0;
            for (let c = c0; c < c0 + sw; c++) if (solid(r0, c)) roof++;
            for (let r = r0; r < r0 + sh - 2; r++) if (!solid(r, c0) || !solid(r, c0 + sw - 1)) sides = false;
            for (let r = r0; r < r0 + sh; r++) for (let c = c0; c < c0 + sw; c++) if (!solid(r, c)) empty++;
            if (empty > 0 && (roof >= sw / 2 || sides)) res.add(sx + ',' + sy);
        }
    }
    return res;
}

function buildShadeLayer(scene, lv, stageId) {
    const theme = (STAGE_ART[stageId] || STAGE_ART.kesici).tiles;
    const key = buildShadeSet(scene, theme);
    const inside = indoorScreens(lv);
    const solid = (r, c) => r >= 0 && r < lv.rows && c >= 0 && c < lv.cols && SOLID_TILES.includes(lv.tiles[r][c]);
    const data = lv.tiles.map((row, r) => row.map((t, c) => {
        if (solid(r, c)) return -1;
        const m = (solid(r - 1, c) ? 1 : 0) | (solid(r, c - 1) ? 2 : 0) | (solid(r, c + 1) ? 4 : 0) | (solid(r + 1, c) ? 8 : 0);
        const indoor = inside.has(Math.floor(c / SCREEN_COLS) + ',' + Math.floor(r / SCREEN_ROWS));
        if (indoor) return SH + (m & 7);
        return (m & 7) ? (m & 7) : -1;              // dışarıda zemin üstüne gölge koyma (sadece tavan/yan altı)
    }));
    const map = scene.make.tilemap({ data, tileWidth: P, tileHeight: P });
    const ts = map.addTilesetImage('shade', key, P, P, 0, 0);
    const layer = map.createLayer(0, ts, 0, 0);
    layer.setScale(1 / RS).setDepth(1);
    return layer;
}

// ------------------------------------------------------------------ 5) HAVA EFEKTİ
function dotTex(scene) {
    const key = 'look_dot';
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, 16, 16);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 16);
    tex.refresh();
    return key;
}

const FX = {
    snow:   { tint: 0xffffff, size: [2, 4.5], vx: [-14, 10], vy: [22, 46], alpha: [0.55, 0.95], wob: 18, depth: [0.6, 1.3] },
    rain:   { tint: 0xb8d0ff, size: [1, 1.4], vx: [-60, -50], vy: [420, 520], alpha: [0.35, 0.6], stretch: 9, depth: [0.8, 1.4] },
    embers: { tint: 0xffa040, size: [1.5, 3.5], vx: [-12, 12], vy: [-60, -28], alpha: [0.6, 1], wob: 22, flicker: true, depth: [0.6, 1.3] },
    dust:   { tint: 0xf0d8b0, size: [1.2, 2.6], vx: [10, 34], vy: [-6, 6], alpha: [0.2, 0.5], wob: 10, depth: [0.5, 1.2] },
    mist:   { tint: 0xe8f4ff, size: [26, 48], vx: [8, 18], vy: [-2, 2], alpha: [0.05, 0.11], depth: [0.4, 0.8], low: true },
    smoke:  { tint: 0xc8c8b8, size: [20, 40], vx: [6, 16], vy: [-14, -6], alpha: [0.06, 0.13], depth: [0.4, 0.8], low: true },
    motes:  { tint: 0x90ffe0, size: [1.2, 2.6], vx: [-8, 8], vy: [-16, -6], alpha: [0.3, 0.8], wob: 14, flicker: true, depth: [0.6, 1.2] }
};

class Weather {
    constructor(scene, kind) {
        this.cfg = FX[kind];
        this.layer = screenLayer(scene, 30);
        const key = dotTex(scene);
        const n = FX_MAX[kind] || 20;
        this.p = [];
        const R = Math.random;
        const lerp = (a, t) => a[0] + (a[1] - a[0]) * t;
        for (let i = 0; i < n; i++) {
            const c = this.cfg;
            const img = scene.add.image(0, 0, key).setTint(c.tint);
            const s = lerp(c.size, R()) / 8;
            img.setScale(s, c.stretch ? s * c.stretch : s);
            if (c.stretch) img.setRotation(Math.atan2(-lerp(c.vx, 0.5), lerp(c.vy, 0.5)));
            this.layer.add(img);
            this.p.push({ img, x: R() * GAME_WIDTH, y: R() * GAME_HEIGHT, vx: lerp(c.vx, R()), vy: lerp(c.vy, R()), a: lerp(c.alpha, R()), d: lerp(c.depth, R()), ph: R() * 6.28 });
        }
        this.lastX = null; this.lastY = null;
    }

    update(cam, time, delta) {
        const dt = Math.min(delta, 50) / 1000, c = this.cfg;
        const dx = this.lastX === null ? 0 : cam.scrollX - this.lastX, dy = this.lastY === null ? 0 : cam.scrollY - this.lastY;
        this.lastX = cam.scrollX; this.lastY = cam.scrollY;
        const W = GAME_WIDTH + 40, H = GAME_HEIGHT + 40;
        for (const q of this.p) {
            q.x += q.vx * dt - dx * q.d + (c.wob ? Math.sin(time / 600 + q.ph) * c.wob * dt : 0);
            q.y += q.vy * dt - dy * q.d;
            if (q.x < -20) q.x += W; else if (q.x > W - 20) q.x -= W;
            if (q.y < -20) { q.y += H; } else if (q.y > H - 20) { q.y -= H; }
            if (c.low && q.y < GAME_HEIGHT * 0.45) q.y += GAME_HEIGHT * 0.5;
            q.img.setPosition(q.x, q.y).setAlpha(c.flicker ? q.a * (0.6 + 0.4 * Math.sin(time / 120 + q.ph)) : q.a);
        }
    }
}

// ------------------------------------------------------------------ 4) ZEMİN GÖLGELERİ
class Shadows {
    constructor(scene) {
        this.scene = scene;
        this.g = scene.add.graphics().setDepth(3);
    }

    floorBelow(x, y) {
        const s = this.scene;
        for (let k = 0; k < 5; k++) {
            const yy = y + k * TILE;
            if (s.isSolidAt(x, yy) || s.isFloorAt(x, yy)) return Math.floor(yy / TILE) * TILE;
        }
        return null;
    }

    draw(x, bottom, w) {
        const fy = this.floorBelow(x, bottom + 2);
        if (fy === null) return;
        const dist = Math.max(0, fy - bottom);
        const k = 1 - Math.min(1, dist / (TILE * 4));
        if (k <= 0.05) return;
        this.g.fillStyle(0x000010, 0.34 * k);
        this.g.fillEllipse(x, fy + 1, w * (0.6 + 0.4 * k), 6 * (0.6 + 0.4 * k));
    }

    update() {
        const s = this.scene;
        this.g.clear();
        const p = s.player;
        if (p && p.visible && !p.dead && p.body) this.draw(p.x, p.body.bottom, p.body.width * 1.25);
        const v = s.cameras.main.worldView;
        for (const e of s.enemies.getChildren()) {
            if (!e.active || !e.visible || !e.body || !e.body.enable) continue;
            if (e.x < v.x - 40 || e.x > v.right + 40) continue;
            this.draw(e.x, e.body.bottom, e.body.width * 1.2);
        }
        const b = s.boss;
        if (b && b.active && b.body && !b.dead) this.draw(b.x, b.body.bottom, b.body.width * 1.2);
    }
}

// ------------------------------------------------------------------ KURULUM
/**
 * Bölüm görünümünü kur. Dönen nesnenin update(time, delta) her kare çağrılır.
 * Arka plan resmi (addBackground) ayrıca kurulur; bu katmanlar onun önüne gelir.
 */
export function addStageLook(scene, lv, stageId) {
    const L = LOOK[stageId] || LOOK.kesici;
    const parts = [];

    // pus: uzak arka planı derinleştirir (üst açık, alt renkli)
    const back = screenLayer(scene, -9);
    const hz = scene.add.image(0, 0, gradientTex(scene, 'haze_' + stageId, [[0, 'rgba(0,0,0,0)'], [0.55, hexMix(L.haze, '#000000', 0) + '22'], [1, L.haze + '66']]))
        .setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    back.add(hz);

    // orta plan silüetleri (paralaks)
    const midKey = buildMidground(scene, stageId, L);
    const mid = scene.add.tileSprite(0, 0, GAME_WIDTH * RS, GAME_HEIGHT * RS, midKey).setOrigin(0).setScale(1 / RS);
    back.add(mid);
    parts.push((cam) => {
        mid.tilePositionX = cam.scrollX * L.parallax * RS;
        // dikey: yukarı çıktıkça yapılar biraz aşağı iner (uzun haritada belirgin)
        const span = Math.max(1, scene.mapH - GAME_HEIGHT);
        const frac = Math.min(1, Math.max(0, cam.scrollY / span));
        mid.y = Math.round(30 * Math.min(1, span / 400) * (1 - frac));
    });

    // arka duvar + gölge
    buildShadeLayer(scene, lv, stageId);

    // zemin gölgeleri
    const shadows = new Shadows(scene);

    // hava
    const weather = FX[L.fx] ? new Weather(scene, L.fx) : null;

    // vinyet
    const vig = screenLayer(scene, 90);
    vig.add(scene.add.image(0, 0, vignetteTex(scene)).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT));

    return {
        update(time, delta) {
            const cam = scene.cameras.main;
            for (const f of parts) f(cam);
            shadows.update();
            weather?.update(cam, time, delta);
        }
    };
}
