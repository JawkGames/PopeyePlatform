// =====================================================================
//  ORTAK SALDIRILAR — bomba atma, patlama, taş parçalanması.
//  Hem bosslar, hem düşmanlar, hem oyuncu silahları kullanır.
// =====================================================================
import Phaser from 'phaser';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from './Sfx.js';
import { breaksBlock } from '../config/blocks.js';

export class Attacks {
    constructor(scene) { this.scene = scene; }

    /**
     * Hedef x'e kavisli bomba at.
     * opts: owner ('enemy'|'player'), damage, radius, flight (saniye), breakBlocks
     */
    lobBomb(src, tx, opts = {}) {
        const s = this.scene;
        const g = 900;
        const flight = opts.flight ?? 0.9;
        const vx = Phaser.Math.Clamp((tx - src.x) / flight, -320, 320);
        const vy = -0.5 * g * flight;
        const owner = opts.owner || 'enemy';
        const group = owner === 'player' ? s.playerShots : s.enemyShots;
        const bomb = spawnShot(s, group, src.x, src.y - 16, 'bomb', {
            owner, weapon: opts.weapon || null, damage: 0, vx, vy, gravity: g, life: 5000,
            wall: (shot) => {
                // duvara/yere değince dur ve fitil
                if (!shot.data2.fuse) shot.data2.fuse = s.time.now + (opts.fuse ?? 350);
                shot.body.setVelocityX(0);
            },
            behavior: (shot, time) => {
                if (shot.data2.fuse && time > shot.data2.fuse) this.detonate(shot, opts);
                else if (shot.data2.fuse) shot.setVisible(Math.floor(time / 50) % 2 === 0);
            },
            onHit: (shot) => this.detonate(shot, opts),
            spin: 360
        });
        bomb.isBomb = true;
        return bomb;
    }

    detonate(shot, opts) {
        if (!shot.active) return;
        const x = shot.x, y = shot.y;
        shot.destroy();
        this.explode(x, y, opts.radius ?? 48, {
            owner: opts.owner || 'enemy', damage: opts.damage ?? 4, weapon: opts.weapon || null,
            breakBlocks: opts.breakBlocks ?? false
        });
    }

    /** Alan hasarı. */
    explode(x, y, radius, opts) {
        const s = this.scene;
        s.fx.explosion(x, y, radius, opts.owner === 'player' ? 0xffe070 : 0xff8040);
        Sfx.play('explode');
        const inRange = (o) => o.active && Phaser.Math.Distance.Between(x, y, o.x, o.y) < radius + (o.body ? Math.max(o.body.width, o.body.height) : 32) * 0.4;
        if (opts.owner === 'enemy') {
            if (inRange(s.player)) s.player.hurt(opts.damage, x);
        } else {
            for (const e of s.enemies.getChildren().slice()) if (inRange(e)) s.damageEnemy(e, { weapon: opts.weapon, damage: opts.damage, pierce: true });
            if (s.boss && inRange(s.boss)) s.boss.takeHit({ weapon: opts.weapon, fragment: false, x });
        }
        if (opts.breakBlocks) {
            for (const b of s.blocks.getChildren().slice()) {
                if (breaksBlock(b.kind, 'bomba') && inRange(b)) s.breakBlock(b, 'bomba');
            }
        }
    }

    /** Taş fırlatıldığında parçalara ayrılır. */
    shatterRock(x, y, owner, weapon) {
        const s = this.scene;
        const group = owner === 'player' ? s.playerShots : s.enemyShots;
        s.fx.pop(x, y, 0x9a6b3c);
        Sfx.play('explode');
        const dirs = [[-1, -1.3], [1, -1.3], [-1, -0.6], [1, -0.6]];
        for (const [dx, dy] of dirs) {
            spawnShot(s, group, x, y, 'rock_frag', {
                owner, weapon, fragment: true, damage: owner === 'player' ? 2 : 3,
                vx: dx * 160, vy: dy * 220, gravity: 1100, life: 1200, wall: 'destroy', pierce: owner === 'player'
            });
        }
    }
}
