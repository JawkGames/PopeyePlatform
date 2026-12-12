// =====================================================================
//  DÜŞMANLAR — ortak taban sınıf + 10 tür.
//  Yeni düşman eklemek: Enemy'den türet, think() yaz, (çizimi varsa) pose() yaz,
//  ENEMY_TYPES'a ekle, levels/legend.js'de bir harf ver.
//  Puan: cfg.score (config/game.js SCORE.enemy varsayılan).
// =====================================================================
import Phaser from 'phaser';
import { TILE, SCORE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize, setPose, hitOf, hasArt } from '../systems/Textures.js';
import { GameState } from '../systems/GameState.js';
import { spawnShot } from './Projectile.js';
import { rollDrop } from './Pickup.js';
import { Sfx } from '../systems/Sfx.js';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, key, cfg = {}) {
        super(scene, x, y, key);
        scene.add.existing(this);
        this.texKey = key;
        this.cfg = cfg;
        this.hp = cfg.hp ?? 2;
        this.contactDamage = cfg.contact ?? 3;
        this.invulnerable = !!cfg.invulnerable;
        this.frozenUntil = 0;
        this.facing = -1;
        this.t0 = 0;
    }

    setup() {
        applyDisplay(this, this.texKey);
        this.art = hasArt(this.scene, this.texKey);
        const h = hitOf(this.texKey);
        setBodyWorldSize(this, h.w * 0.9, h.h * 0.92);
        this.body.setAllowGravity(this.cfg.gravity !== false);
        if (this.cfg.gravity !== false) this.body.setMaxVelocityY(640);
        this.setDepth(9);
        this.onSetup?.();
        return this;
    }

    get player() { return this.scene.player; }
    get frozen() { return this.scene.time.now < this.frozenUntil; }
    get harmful() { return !this.frozen && this.active; }
    get onGround() { return this.body.blocked.down || this.body.touching.down; }

    /** Sadece kameraya yakınken düşünür (performans + adil oyun). */
    nearCamera(margin = 96) {
        const v = this.scene.cameras.main.worldView;
        return this.x > v.x - margin && this.x < v.right + margin && this.y > v.y - margin && this.y < v.bottom + margin;
    }

    update(time, delta) {
        if (!this.active) return;
        if (this.y > this.scene.mapH + 64) { this.destroy(); return; }
        if (this.frozen) {
            this.body.setVelocityX(0);
            if (!this.body.allowGravity) this.body.setVelocityY(0);
            return;
        }
        if (this.iceTinted) { this.iceTinted = false; this.clearTint(); }
        if (!this.nearCamera()) {
            if (this.body.allowGravity) this.body.setVelocityX(0);
            else this.body.setVelocity(0, 0);
            return;
        }
        this.think(time, delta);
        if (this.art && this.active) { const f = this.pose(time); if (f) setPose(this, f); }
    }

    think() {}
    /** Çizim karesi (çizimi olan düşmanlarda). */
    pose() { return null; }

    face(dir) { this.facing = dir; this.setFlipX(dir < 0); }
    facePlayer() { this.face(this.player.x < this.x ? -1 : 1); }

    freeze(ms) {
        this.frozenUntil = this.scene.time.now + ms;
        this.setTint(0x9fe6ff);
        this.iceTinted = true;
    }

    /** Hasar al. Dönüş: 'hit' | 'deflect' */
    hurt(dmg, shot) {
        if (this.invulnerable || this.isShielded?.()) { Sfx.play('deflect'); return 'deflect'; }
        if (shot && shot.weapon === 'buz') this.freeze(2600);
        this.hp -= dmg;
        Sfx.play('enemyHit');
        if (this.hp <= 0) { this.die(); return 'hit'; }
        if (!this.frozen) {
            this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.scene.time.delayedCall(70, () => this.active && !this.frozen && this.clearTint());
        }
        return 'hit';
    }

    die() {
        if (!this.active) return;
        this.scene.fx.explosion(this.x, this.y, 22);
        Sfx.play('explode');
        GameState.addScore(this.cfg.score ?? SCORE.enemy);
        const drop = this.cfg.noDrop ? null : rollDrop();
        if (drop) this.scene.spawnPickup(this.x, this.y - 6, drop, true);
        this.destroy();
    }

    /** Önümde uçurum ya da duvar var mı? */
    blockedAhead() {
        const b = this.body;
        const fx = this.facing > 0 ? b.right + 2 : b.left - 2;
        const wall = this.scene.isSolidAt(fx, b.center.y);
        const floor = this.scene.isSolidAt(fx, b.bottom + 6) || this.scene.isFloorAt(fx, b.bottom + 6);
        return wall || !floor;
    }

    shootAt(key, speed, opts = {}) {
        const dx = this.player.x - this.x, dy = this.player.y - this.y;
        const a = Math.atan2(dy, dx) + (opts.angleOffset || 0);
        return spawnShot(this.scene, this.scene.enemyShots, this.x, this.y, key, {
            owner: 'enemy', damage: opts.damage ?? 2, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, ...opts
        });
    }
}

// ---------------------------------------------------------------------
class Walker extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_walker', { hp: 3, contact: 3 }); }
    think() {
        if (this.onGround && this.blockedAhead()) this.face(-this.facing);
        this.body.setVelocityX(this.facing * 55);
    }
    pose() { return 'met_walk'; }
}

class Flyer extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_flyer', { hp: 1, contact: 3, gravity: false }); }
    onSetup() { this.baseY = this.y; }
    think(time) {
        const dx = this.player.x - this.x;
        this.face(dx < 0 ? -1 : 1);
        const vx = Phaser.Math.Clamp(dx, -85, 85);
        const targetY = Phaser.Math.Linear(this.baseY, this.player.y, 0.5);
        const vy = Math.sin(time / 260) * 70 + Phaser.Math.Clamp(targetY - this.y, -40, 40);
        this.body.setVelocity(vx, vy);
    }
    pose(time) { return this.body.velocity.y > 60 ? 'drone_dive' : (Math.floor(time / 110) % 2 ? 'drone_1' : 'drone_2'); }
}

class Turret extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_turret', { hp: 4, contact: 2 }); }
    onSetup() { this.body.setImmovable(true); this.nextFire = 0; this.open = false; }
    isShielded() { return !this.open; }
    think(time) {
        this.body.setVelocityX(0);
        const cycle = 2600;
        const t = (time + this.x) % cycle;
        const wasOpen = this.open;
        this.open = t > 1500;
        if (!this.art) this.setAlpha(this.open ? 1 : 0.55);
        this.facePlayer();
        if (this.open && !wasOpen && Math.abs(this.player.x - this.x) < 300) {
            for (const off of [-0.25, 0, 0.25]) this.shootAt('enemy_bullet', 170, { angleOffset: off, damage: 2 });
        }
    }
    pose() { return this.open ? 'turret_fire' : 'turret_closed'; }
}

class Jumper extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_jumper', { hp: 2, contact: 3 }); }
    onSetup() { this.landedAt = 0; }
    think(time) {
        if (this.onGround) {
            this.body.setVelocityX(0);
            if (!this.landedAt) this.landedAt = time;
            if (time - this.landedAt > 750) {
                this.facePlayer();
                this.body.setVelocity(this.facing * 115, -470);
                this.landedAt = 0;
            }
        }
    }
    pose() { return this.onGround ? 'hopper_crouch' : (this.body.velocity.y < 0 ? 'hopper_leap' : 'hopper_burst'); }
}

class Bomber extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_bomber', { hp: 3, contact: 3 }); }
    onSetup() { this.nextThrow = 0; }
    think(time) {
        this.body.setVelocityX(0);
        this.facePlayer();
        if (!this.nextThrow) this.nextThrow = time + 1200;
        if (time > this.nextThrow && Math.abs(this.player.x - this.x) < 330) {
            this.nextThrow = time + 2400;
            this.scene.attacks.lobBomb(this, this.player.x, { damage: 4, radius: 40, flight: 0.85 });
            this.firedAt = time;
        }
    }
    pose(time) {
        if (!this.onGround) return 'corsair_jump';
        return time - (this.firedAt || -9999) < 450 ? 'corsair_fire' : 'corsair_shield';
    }
}

class Saw extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'saw', { hp: 999, contact: 6, gravity: false, invulnerable: true, noDrop: true }); }
    onSetup() { this.minX = this.x - 3 * TILE; this.maxX = this.x + 3 * TILE; this.dir = 1; }
    nearCamera() { return true; }
    think(time, delta) {
        if (this.x >= this.maxX) this.dir = -1;
        if (this.x <= this.minX) this.dir = 1;
        this.body.setVelocity(this.dir * 90, 0);
        this.angle += this.dir * 540 * delta / 1000;
    }
    freeze() { /* testere donmaz */ }
}

// ---------------- Gemini sürümünden gelen düşmanlar ----------------

/** Makas kuşu: oyuncuya doğru sallanarak süzülür. */
class Bird extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_bird', { hp: 2, contact: 3, gravity: false, score: 200 }); }
    think(time) {
        const dx = this.player.x - this.x, dy = this.player.y - 6 - this.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = 128;
        this.face(dx < 0 ? -1 : 1);
        this.body.setVelocity(dx / d * sp, dy / d * sp + Math.sin(time / 140 + this.x) * 60);
    }
    pose() { return 'cutter_bird'; }
}

/** Buz pengueni: yavaş yürür, oyuncuyla aynı hizaya gelince karnı üstünde kayar. */
class Penguin extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_penguin', { hp: 4, contact: 4, score: 250 }); }
    onSetup() { this.sliding = false; this.rest = 0; }
    think(time) {
        if (!this.onGround) return;
        const dx = this.player.x - this.x;
        if (this.sliding) {
            this.body.setVelocityX(this.facing * 235);
            if (this.blockedAhead()) { this.sliding = false; this.rest = time + 700; this.face(-this.facing); }
            return;
        }
        if (time > this.rest && Math.abs(this.player.y - this.y) < 26 && Math.abs(dx) < 260) {
            this.face(dx < 0 ? -1 : 1);
            this.sliding = true;
            return;
        }
        if (this.blockedAhead()) this.face(-this.facing);
        this.body.setVelocityX(this.facing * 35);
    }
    pose(time) { return this.sliding ? 'penguin_slide' : (Math.floor(time / 220) % 2 ? 'penguin_1' : 'penguin_2'); }
}

/** Ezici: ağır, çok canlı; oyuncunun üstüne sıçrar, inince ekran sarsılır. */
class Crusher extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_crusher', { hp: 12, contact: 6, score: 800 }); }
    onSetup() { this.next = 0; this.landAt = 0; this.air = false; }
    think(time) {
        if (this.onGround) {
            this.body.setVelocityX(0);
            if (this.air) {
                this.air = false;
                this.landAt = time;
                this.scene.cameras.main.shake(160, 0.006);
                Sfx.play('stomp');
                this.player.stun?.(350);
            }
            if (!this.next) this.next = time + 1300;
            if (time > this.next && Math.abs(this.player.x - this.x) < 300) {
                this.facePlayer();
                const dx = Phaser.Math.Clamp(this.player.x - this.x, -160, 160);
                this.body.setVelocity(dx * 0.9, -520);
                this.air = true;
                this.next = 0;
            }
        }
    }
    pose(time) {
        if (!this.onGround) return 'crusher_leap';
        return time - this.landAt < 300 ? 'crusher_land' : 'crusher_crouch';
    }
}

/** Yer kıvılcımı: zeminde gezer, aynı sırada oyuncuyu görünce hızla atılır. */
class Spark extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_spark', { hp: 4, contact: 3, score: 300 }); }
    onSetup() { this.dash = false; }
    think() {
        if (!this.onGround) return;
        const dx = this.player.x - this.x;
        if (!this.dash && Math.abs(this.player.y - this.y) < 24 && Math.abs(dx) < 220 && Math.sign(dx) === this.facing) this.dash = true;
        if (this.blockedAhead()) { this.face(-this.facing); this.dash = false; }
        this.body.setVelocityX(this.facing * (this.dash ? 185 : 60));
    }
    pose(time) { return this.dash ? 'spark_dash' : (Math.floor(time / 90) % 2 ? 'spark_1' : 'spark_2'); }
}

export const ENEMY_TYPES = {
    walker: Walker, flyer: Flyer, turret: Turret, jumper: Jumper, bomber: Bomber, saw: Saw,
    bird: Bird, penguin: Penguin, crusher: Crusher, spark: Spark
};
