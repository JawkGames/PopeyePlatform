// =====================================================================
//  MERMİ — oyuncu ve düşman mermilerinin ortak sınıfı.
//  Davranışı "opts" ile verilir; yeni silah eklemek için yeni bir opts yeter.
// =====================================================================
import Phaser from 'phaser';
import { PHYS } from '../config/game.js';
import { applyDisplay, setBodyWorldSize, hitOf, hasArt } from '../systems/Textures.js';
import { ART } from '../config/sprites.js';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, key) {
        super(scene, x, y, key);
        scene.add.existing(this);
        this.texKey = key;
    }

    /**
     * opts:
     *  owner: 'player' | 'enemy'
     *  weapon: silah id'si (hasar tablosu için)
     *  damage: sabit hasar (verilmezse tablodan)
     *  vx, vy, gravity (mutlak yerçekimi, verilmezse yerçekimsiz), bounce
     *  pierce: düşmanların içinden geçer mi
     *  wall: 'destroy' | 'pass' | 'bounce' | fonksiyon(shot, tile)
     *  life: ms, sonra yok olur
     *  behavior(shot, time, delta): her kare çalışır
     *  onHit(shot, target): hedefe değince
     *  onExpire(shot): süre/duvar ile yok olurken
     *  freeze: oyuncuyu dondurur (düşman buzu)
     *  spin: derece/saniye dönme
     *  body: [w,h] çarpışma kutusu
     */
    setup(opts) {
        const o = this.opts = opts;
        this.owner = o.owner || 'enemy';
        this.weapon = o.weapon || null;
        this.damage = o.damage;
        this.pierce = !!o.pierce;
        this.wall = o.wall ?? 'destroy';
        this.life = o.life ?? 4000;
        this.born = this.scene.time.now;
        this.behavior = o.behavior || null;
        this.onHit = o.onHit || null;
        this.onExpire = o.onExpire || null;
        this.freeze = !!o.freeze;
        this.spin = o.spin || 0;
        this.shield = !!o.shield;
        this.fragment = !!o.fragment;
        this.offscreenKill = o.offscreenKill ?? true;
        this.hitTimes = new Map();
        this.data2 = {};

        applyDisplay(this, this.texKey);
        if (o.body) setBodyWorldSize(this, o.body[0], o.body[1]);
        else { const h = hitOf(this.texKey); setBodyWorldSize(this, h.w * 0.8, h.h * 0.8); }
        if (o.gravity) {
            this.body.setAllowGravity(true);
            this.body.setGravityY(o.gravity - PHYS.gravity);
        } else {
            this.body.setAllowGravity(false);
        }
        this.body.setVelocity(o.vx || 0, o.vy || 0);
        if (o.bounce) this.body.setBounce(o.bounce, o.bounce);
        // çizimi belli bir yöne bakan mermi (füze): her kare gidiş yönüne çevrilir
        this.faceDeg = hasArt(this.scene, this.texKey) ? ART[this.texKey].face : undefined;
        if (this.faceDeg !== undefined) this.aimToVelocity();
        else if (o.vx < 0) this.setFlipX(true);
        this.setDepth(12);
        return this;
    }

    /** Delen mermiler aynı hedefe sürekli vurmasın. */
    canHit(target, time, cooldown = 300) {
        const last = this.hitTimes.get(target) ?? -9999;
        if (time - last < cooldown) return false;
        this.hitTimes.set(target, time);
        return true;
    }

    update(time, delta) {
        if (!this.active) return;
        if (time - this.born > this.life) { this.expire(); return; }
        if (this.offscreenKill) {
            const v = this.scene.cameras.main.worldView;
            if (this.x < v.x - 80 || this.x > v.right + 80 || this.y < v.y - 160 || this.y > v.bottom + 80) {
                this.destroy();
                return;
            }
        }
        if (this.spin) this.angle += this.spin * delta / 1000;
        else if (this.faceDeg !== undefined) this.aimToVelocity();
        if (this.behavior) this.behavior(this, time, delta);
    }

    aimToVelocity() {
        const v = this.body.velocity;
        if (v.x || v.y) this.angle = Phaser.Math.RadToDeg(Math.atan2(v.y, v.x)) - this.faceDeg;
    }

    expire() {
        if (!this.active) return;
        if (this.onExpire) this.onExpire(this);
        if (this.active) this.destroy();
    }
}

/** Mermi üret ve gruba ekle. */
export function spawnShot(scene, group, x, y, key, opts) {
    const p = new Projectile(scene, x, y, key);
    group.add(p);
    p.setup(opts);
    return p;
}
