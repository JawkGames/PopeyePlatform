// BUZ KABASAKAL — üç yükseklikte buz parçası dalgası (değen donar), buzda kayarak saldırı.
// Oyuncu ateş edince sık sık zıplayıp kaçar.
import Phaser from 'phaser';
import { Boss } from './Boss.js';

export class BuzBoss extends Boss {
    constructor(scene, x, y, cfg) {
        super(scene, x, y, cfg);
        this.onShoot = () => {
            if (this.fighting && !this.sliding && this.onGround && Math.random() < 0.4) this.body.setVelocityY(-520);
        };
        scene.events.on('player-shoot', this.onShoot);
        this.once('destroy', () => scene.events.off('player-shoot', this.onShoot));
    }

    *pattern() {
        // buz dalgası: 3 yükseklikten 2'si
        this.face();
        const heights = Phaser.Utils.Array.Shuffle([-36, -8, 18]).slice(0, 2);
        for (const h of heights) {
            this.shoot('ice_shard', this.facing * 280, 0, { damage: 4, freeze: true, y: this.y + h, body: [18, 10] });
            yield 180;
        }
        yield 600;
        // kayarak saldırı: karşı duvara kadar
        this.face();
        this.sliding = true;
        const dir = this.facing;
        const t0 = this.now;
        yield () => {
            this.body.setVelocityX(dir * 300);
            return this.now - t0 > 200 && (this.body.blocked.left || this.body.blocked.right || this.now - t0 > 2500);
        };
        this.sliding = false;
        this.stop();
        yield 300;
        this.face();
        this.jumpTo(this.player.x, 110);
        yield this.untilGround();
        this.stop();
        yield 350;
    }
}
