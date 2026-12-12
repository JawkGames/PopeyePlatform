// ELEKTRİK KABASAKAL — üç yöne şimşek, yüksek zıplayıp havadan atış, yerden kıvılcım.
import { Boss } from './Boss.js';

export class ElektrikBoss extends Boss {
    bolts(angles, speed = 330) {
        this.face();
        const base = this.facing > 0 ? 0 : Math.PI;
        for (const a0 of angles) {
            const a = base + a0 * this.facing;
            const s = this.shoot('bolt', Math.cos(a) * speed, Math.sin(a) * speed, { damage: 6, body: [22, 10], life: 2500 });
            s.setRotation(a).setFlipX(false);
        }
    }

    spark() {
        this.face();
        const floorY = this.arena.floorY - 8;
        this.shoot('spark', this.facing * 230, 0, {
            damage: 4, y: floorY, life: 3000, body: [10, 10],
            behavior: (s, time) => {
                s.data2.k ??= Math.abs(s.scaleX);   // çizimin taban ölçeği
                s.setScale(s.data2.k * (1.5 + Math.sin(time / 30) * 0.6));
            }
        });
    }

    *pattern() {
        this.bolts([-0.35, 0, 0.35]);
        yield 650;
        this.jumpTo(this.randomArenaX(), 150);
        yield () => this.body.velocity.y >= 0;      // tepe noktası
        const a = this.aim(360);
        const s = this.shoot('bolt', a.vx, a.vy, { damage: 6, body: [22, 10], life: 2500 });
        s.setRotation(a.angle).setFlipX(false);
        yield this.untilGround();
        this.stop();
        yield 200;
        this.spark();
        yield 450;
        for (let i = 0; i < 2; i++) {
            this.jumpTo(this.player.x, 60);
            yield this.untilGround();
            this.stop();
            yield 120;
        }
        this.bolts([-0.2, 0.2]);
        yield 700;
    }
}
