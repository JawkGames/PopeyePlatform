// =====================================================================
//  TOPLANABİLİR — can, enerji, ekstra can.
// =====================================================================
import Phaser from 'phaser';
import { applyDisplay, setBodyWorldSize, hitOf } from '../systems/Textures.js';

export const PICKUP_DEFS = {
    hp_s: { tex: 'pickup_hp_s', hp: 4 },
    hp_l: { tex: 'pickup_hp_l', hp: 12 },
    en_s: { tex: 'pickup_en_s', energy: 4 },
    en_l: { tex: 'pickup_en_l', energy: 12 },
    '1up': { tex: 'pickup_1up', life: 1 },
    kopru: { tex: 'pickup_kopru', secret: 'kopru' }   // gizli 8. güç: IŞIN KÖPRÜSÜ
};

export class Pickup extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, type) {
        const def = PICKUP_DEFS[type];
        super(scene, x, y, def.tex);
        scene.add.existing(this);
        this.type = type;
        this.def = def;
    }

    setup(temporary) {
        applyDisplay(this, this.def.tex);
        const h = hitOf(this.def.tex);
        setBodyWorldSize(this, h.w, h.h);
        this.baseY = this.y;
        this.temporary = temporary;
        this.born = this.scene.time.now;
        this.setDepth(8);
        if (temporary) this.body.setVelocityY(-180);
        return this;
    }

    update(time) {
        if (this.def.secret) { this.body.setAllowGravity(false); this.y = this.baseY + Math.sin(time / 260) * 3; }
        if (!this.temporary) return;
        const age = time - this.born;
        if (age > 7000) this.destroy();
        else if (age > 5000) this.setVisible(Math.floor(time / 80) % 2 === 0);
    }
}

/** Düşman ölünce rastgele düşen ödül. */
export function rollDrop() {
    const r = Math.random();
    if (r < 0.015) return '1up';
    if (r < 0.055) return 'en_l';
    if (r < 0.105) return 'hp_l';
    if (r < 0.225) return 'en_s';
    if (r < 0.45) return 'hp_s';
    return null;
}
