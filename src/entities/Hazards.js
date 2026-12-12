// =====================================================================
//  TEHLİKELER — elektrik ışını (Z) ve ateş sütunu (F).
//  Bunlar fizik gövdesi kullanmaz; her kare oyuncuyla dikdörtgen kesişimi kontrol edilir.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';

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
            if (this.on) {
                g.fillStyle(0xfff35c, Math.floor(time / 50) % 2 ? 1 : 0.6).fillRect(x + 10, y, TILE - 20, TILE);
                g.fillStyle(0xffffff, 1).fillRect(x + 14, y, 4, TILE);
            } else if (warn) {
                g.fillStyle(0xfff35c, 0.35).fillRect(x + 14, y, 4, TILE);
            }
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
    }

    update(time) {
        const cycle = PILLAR.idle + PILLAR.warn + PILLAR.active;
        const t = (time + this.offset) % cycle;
        const g = this.gfx;
        g.clear();
        const x = this.cell.x * TILE, bottom = (this.cell.y + 1) * TILE;
        g.fillStyle(0x502010, 1).fillRect(x + 6, bottom - 6, TILE - 12, 6); // ağız
        if (t < PILLAR.idle) return;
        if (t < PILLAR.idle + PILLAR.warn) {
            g.fillStyle(0xff9020, Math.floor(time / 70) % 2 ? 0.9 : 0.4).fillRect(x + 8, bottom - 14, TILE - 16, 10);
            return;
        }
        const k = Math.min(1, (t - PILLAR.idle - PILLAR.warn) / 120);
        const h = this.rect.height * k;
        g.fillStyle(0xff4a10, 1).fillRect(this.rect.x, bottom - h, this.rect.width, h);
        g.fillStyle(0xffd040, 1).fillRect(this.rect.x + 6, bottom - h + 6, this.rect.width - 12, Math.max(0, h - 6));
        const pb = this.scene.player.body;
        const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
        const active = new Phaser.Geom.Rectangle(this.rect.x, bottom - h, this.rect.width, h);
        if (Phaser.Geom.Intersects.RectangleToRectangle(active, pr)) this.scene.player.hurt(PILLAR.damage, active.centerX);
    }
}
