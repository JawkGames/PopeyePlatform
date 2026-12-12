// =====================================================================
//  TEHLİKELER — elektrik ışını (Z), ateş sütunu (F), ritim blokları (O).
//  Bunlar fizik gövdesi kullanmaz; her kare oyuncuyla dikdörtgen kesişimi kontrol edilir.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { HAZARD_ART } from '../config/sprites.js';
import { RHYTHM } from '../config/blocks.js';
import { applyDisplay, hasArt } from '../systems/Textures.js';
import { Sfx } from '../systems/Sfx.js';

const BEAM = { on: 1300, off: 1300, warn: 300, damage: 6 };
const PILLAR = { idle: 1700, warn: 550, active: 1000, height: 3, damage: 6 };

export class ElectricBeam {
    constructor(scene, beam) {
        this.scene = scene;
        this.cells = beam.cells;
        this.offset = (beam.group % 2) * (BEAM.on);
        this.rects = this.cells.map((c) => new Phaser.Geom.Rectangle(c.x * TILE + 10, c.y * TILE, TILE - 20, TILE));
        this.gfx = scene.add.graphics().setDepth(7);
        this.on = false;
        // çizim varsa: her sütun için tek şimşek görseli (yatay çizim 90° döndürülür)
        this.imgs = [];
        if (scene.textures.exists(HAZARD_ART.beam)) {
            const cols = new Map();
            for (const c of this.cells) {
                const r = cols.get(c.x) || { min: c.y, max: c.y };
                r.min = Math.min(r.min, c.y); r.max = Math.max(r.max, c.y);
                cols.set(c.x, r);
            }
            for (const [x, r] of cols) {
                const len = (r.max - r.min + 1) * TILE;
                const img = scene.add.image(x * TILE + TILE / 2, r.min * TILE + len / 2, HAZARD_ART.beam)
                    .setAngle(90).setDisplaySize(len + 6, TILE * 0.8).setDepth(7).setVisible(false);
                this.imgs.push(img);
            }
        }
    }

    update(time) {
        const cycle = BEAM.on + BEAM.off;
        const t = (time + this.offset) % cycle;
        this.on = t < BEAM.on;
        const warn = !this.on && t > cycle - BEAM.warn;
        const g = this.gfx;
        g.clear();
        for (const c of this.cells) {
            const x = c.x * TILE, y = c.y * TILE;
            g.fillStyle(0x606070, 1).fillRect(x + 12, y, 8, 3); // uç noktalar
            if (this.imgs.length) continue;
            if (this.on) {
                g.fillStyle(0xfff35c, Math.floor(time / 50) % 2 ? 1 : 0.6).fillRect(x + 10, y, TILE - 20, TILE);
                g.fillStyle(0xffffff, 1).fillRect(x + 14, y, 4, TILE);
            } else if (warn) {
                g.fillStyle(0xfff35c, 0.35).fillRect(x + 14, y, 4, TILE);
            }
        }
        for (const img of this.imgs) {
            img.setVisible(this.on || warn);
            img.setAlpha(this.on ? (Math.floor(time / 50) % 2 ? 1 : 0.7) : 0.25);
            img.setFlipY(Math.floor(time / 90) % 2 === 1);
        }
        if (this.on) {
            const pb = this.scene.player.body;
            const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
            for (const r of this.rects) {
                if (Phaser.Geom.Intersects.RectangleToRectangle(r, pr)) {
                    this.scene.player.hurt(BEAM.damage, r.centerX);
                    break;
                }
            }
        }
    }
}

export class FirePillar {
    constructor(scene, cell) {
        this.scene = scene;
        this.cell = cell;
        this.offset = (cell.x * 397) % (PILLAR.idle + PILLAR.warn + PILLAR.active);
        const x = cell.x * TILE, bottom = (cell.y + 1) * TILE;
        this.rect = new Phaser.Geom.Rectangle(x + 4, bottom - PILLAR.height * TILE, TILE - 8, PILLAR.height * TILE);
        this.gfx = scene.add.graphics().setDepth(7);
        // çizim varsa alev görseli (alt kenar ağızda, boyu sütunla büyür)
        this.img = scene.textures.exists(HAZARD_ART.pillar)
            ? scene.add.image(x + TILE / 2, bottom, HAZARD_ART.pillar).setOrigin(0.5, 1).setDepth(7).setVisible(false)
            : null;
    }

    /** Alev görselini h yüksekliğinde göster (0 = gizle). */
    flame(h, alpha = 1) {
        if (!this.img) return false;
        this.img.setVisible(h > 0).setAlpha(alpha);
        if (h > 0) this.img.setDisplaySize(this.rect.width + 12, h);
        return true;
    }

    update(time) {
        const cycle = PILLAR.idle + PILLAR.warn + PILLAR.active;
        const t = (time + this.offset) % cycle;
        const g = this.gfx;
        g.clear();
        const x = this.cell.x * TILE, bottom = (this.cell.y + 1) * TILE;
        g.fillStyle(0x502010, 1).fillRect(x + 6, bottom - 6, TILE - 12, 6); // ağız
        if (t < PILLAR.idle) { this.flame(0); return; }
        if (t < PILLAR.idle + PILLAR.warn) {
            const blink = Math.floor(time / 70) % 2 ? 0.9 : 0.4;
            if (!this.flame(14, blink)) g.fillStyle(0xff9020, blink).fillRect(x + 8, bottom - 14, TILE - 16, 10);
            return;
        }
        const k = Math.min(1, (t - PILLAR.idle - PILLAR.warn) / 120);
        const h = this.rect.height * k;
        if (!this.flame(h + 8)) {
            g.fillStyle(0xff4a10, 1).fillRect(this.rect.x, bottom - h, this.rect.width, h);
            g.fillStyle(0xffd040, 1).fillRect(this.rect.x + 6, bottom - h + 6, this.rect.width - 12, Math.max(0, h - 6));
        }
        const pb = this.scene.player.body;
        const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
        const active = new Phaser.Geom.Rectangle(this.rect.x, bottom - h, this.rect.width, h);
        if (Phaser.Geom.Intersects.RectangleToRectangle(active, pr)) this.scene.player.hurt(PILLAR.damage, active.centerX);
    }
}

/**
 * Ritim blokları (O): gruplar sırayla yanar. Yanık blok katıdır, sönük blok geçilir.
 * Sonraki grup adımın sonuna doğru önce yanıp söner (uyarı), sonra erken yanar
 * ki zıplayan oyuncu boşluğa düşmesin. Fizik: scene.rhythm (statik grup).
 */
export class RhythmBlocks {
    constructor(scene, groups) {
        this.scene = scene;
        this.phases = Math.min(RHYTHM.phases, groups.length) || 1;
        this.art = hasArt(scene, 'rhythm');
        this.groups = groups.map((g) => {
            const blocks = [];
            for (let x = g.x; x <= g.x2; x++) {
                const b = scene.rhythm.create(x * TILE + 16, g.y * TILE + 16, 'breakable');
                b.setDisplaySize(TILE, TILE).refreshBody().setDepth(5);
                if (this.art) {
                    b.setVisible(false);
                    b.art = applyDisplay(scene.add.image(b.x, b.y, 'rhythm'), 'rhythm').setDepth(5);
                } else b.setTint(0x40e0ff);
                blocks.push(b);
            }
            return { phase: g.order % this.phases, blocks, on: null };
        });
    }

    /** Grubu yanık/sönük çiz ve katılığını ayarla. */
    show(g, on, warn, time) {
        const blink = warn && Math.floor(time / 80) % 2 === 0;
        const state = on ? 'on' : blink ? 'blink' : 'off';
        if (g.state === state) return;
        g.state = state;
        for (const b of g.blocks) {
            b.body.enable = on;
            if (b.art) {
                applyDisplay(b.art, on || blink ? 'rhythm' : 'rhythm_off');
                b.art.setAlpha(on ? 1 : blink ? 0.8 : 0.5);
            } else b.setAlpha(on ? 1 : blink ? 0.6 : 0.25);
        }
    }

    update(time) {
        const pos = time / RHYTHM.step;
        const step = Math.floor(pos);
        const frac = pos - step;
        const cur = step % this.phases;
        const next = (step + 1) % this.phases;
        const view = this.scene.cameras.main.worldView;
        for (const g of this.groups) {
            const isNext = g.phase === next && g.phase !== cur;
            const on = g.phase === cur || (isNext && frac > RHYTHM.early);
            const warn = !on && isNext && frac > RHYTHM.warn;
            const b0 = g.blocks[0];
            if (on && g.on === false && view.contains(b0.x, b0.y)) Sfx.play('move');
            g.on = on;
            this.show(g, on, warn, time);
        }
    }
}
