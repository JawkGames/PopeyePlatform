// ATEŞ KABASAKAL — yere düşünce alev bırakan ateş topları, yerde ilerleyen alev dalgası.
import { Boss } from './Boss.js';

export class AtesBoss extends Boss {
    groundFlame(x) {
        const y = this.arena.floorY - 15;
        this.shoot('flame', 0, 0, {
            x, y, damage: 4, life: 2400, wall: 'pass', pierce: true, body: [18, 26],
            behavior: (s, time) => s.setScale(1, 0.85 + Math.sin(time / 60) * 0.15)
        });
    }

    fireball() {
        this.face();
        const dx = this.player.x - this.x;
        this.shoot('fireball', Math.max(-300, Math.min(300, dx * 1.3)), -260, {
            damage: 5, gravity: 800, life: 3000, body: [14, 14],
            wall: (s) => { this.groundFlame(s.x); s.destroy(); }
        });
    }

    *pattern() {
        this.fireball();
        yield 500;
        this.fireball();
        yield 700;
        // alev dalgası: yerde ilerleyen 3 alev
        this.face();
        for (let i = 0; i < 3; i++) {
            this.shoot('flame', this.facing * 190, 0, { damage: 5, y: this.arena.floorY - 15, wall: 'pass', pierce: true, body: [18, 26], life: 3000 });
            yield 220;
        }
        yield 500;
        this.jumpTo(this.player.x, 100);
        yield this.untilGround();
        this.stop();
        yield 400;
    }
}
