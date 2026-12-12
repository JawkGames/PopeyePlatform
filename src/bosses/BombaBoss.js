// BOMBA BLUTO — oyuncunun olduğu yere kavisli bombalar atar (blokları da kırar), etrafa sıçrar.
import { Boss } from './Boss.js';

export class BombaBoss extends Boss {
    *pattern() {
        for (let i = 0; i < 3; i++) {
            this.face();
            // oyuncunun gittiği yöne biraz önden at
            const lead = this.player.body.velocity.x * 0.4;
            this.scene.attacks.lobBomb(this, this.player.x + lead, { damage: 6, radius: 56, flight: 0.8 + i * 0.1, breakBlocks: true });
            yield 480;
        }
        yield 300;
        this.jumpTo(this.randomArenaX(), 130);
        yield this.untilGround();
        this.stop();
        yield 450;
    }
}
