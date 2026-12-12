// KESİCİ KABASAKAL — bumerang bıçak fırlatır, oyuncuya doğru sıçrar.
// Oyuncu ateş edince bazen zıplayarak kaçar.
import Phaser from 'phaser';
import { Boss } from './Boss.js';

export class KesiciBoss extends Boss {
    constructor(scene, x, y, cfg) {
        super(scene, x, y, cfg);
        this.cutter = null;
        this.onShoot = () => {
            if (this.fighting && this.onGround && Math.random() < 0.3) this.jumpTo(this.x + this.facing * 40, 70);
        };
        scene.events.on('player-shoot', this.onShoot);
        this.once('destroy', () => scene.events.off('player-shoot', this.onShoot));
    }

    throwCutter() {
        if (this.cutter && this.cutter.active) return;
        this.face();
        const tx = this.player.x, ty = this.player.y;
        const t0 = this.now;
        const a = this.aim(330);
        const dist = Phaser.Math.Clamp(Phaser.Math.Distance.Between(this.x, this.y, tx, ty), 120, 340);
        const outTime = dist / 330 * 1000;
        this.cutter = this.shoot('cutter', a.vx, a.vy, {
            damage: 4, wall: 'pass', spin: -900, life: 5000, offscreenKill: false, y: this.y - 10,
            behavior: (s, time) => {
                if (time - t0 < outTime) return;
                if (!this.active || this.dead) { s.destroy(); return; }
                const dx = this.x - s.x, dy = this.y - s.y, d = Math.hypot(dx, dy) || 1;
                s.body.setVelocity(dx / d * 380, dy / d * 380);
                if (d < 20) s.destroy();
            }
        });
    }

    *pattern() {
        this.throwCutter();
        yield 450;
        this.face();
        this.jumpTo(this.player.x, 90);
        yield this.untilGround();
        this.stop();
        yield 250;
        if (Math.random() < 0.5) {
            this.jumpTo(this.x + this.facing * 60, 50);
            yield this.untilGround();
            this.stop();
        }
        yield () => !this.cutter || !this.cutter.active;
        yield 300;
    }
}
