// =====================================================================
//  HAREKETLİ PLATFORM — 'M' yatay, 'V' dikey (levels/legend.js).
//  Üstünden binilir, alttan içinden zıplanabilir.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';

export class MovingPlatform extends Phaser.Physics.Arcade.Image {
    constructor(scene, cell) {
        // 3 karo genişliğinde; hücrenin üst kenarına oturur
        const x = cell.x * TILE + TILE * 1.5;
        const y = cell.y * TILE + 8;
        super(scene, x, y, 'platform');
        scene.add.existing(this);
        this.axis = cell.axis;
        this.speed = 60;
        if (this.axis === 'x') { this.min = x - 3 * TILE; this.max = x + 3 * TILE; }
        else { this.min = y - 4 * TILE; this.max = y; }
    }

    setup() {
        applyDisplay(this, 'platform');
        setBodyWorldSize(this, 96, 16);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.body.checkCollision.down = false;
        this.body.checkCollision.left = false;
        this.body.checkCollision.right = false;
        this.dir = this.axis === 'x' ? 1 : -1;
        this.setDepth(6);
        return this;
    }

    update() {
        const pos = this.axis === 'x' ? this.x : this.y;
        if (pos >= this.max) this.dir = -1;
        if (pos <= this.min) this.dir = 1;
        if (this.axis === 'x') this.body.setVelocity(this.dir * this.speed, 0);
        else this.body.setVelocity(0, this.dir * this.speed);
    }
}
