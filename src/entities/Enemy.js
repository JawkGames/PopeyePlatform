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
        if (this.invulnerable || this.isShielded?.(shot)) { Sfx.play('deflect'); return 'deflect'; }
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
//  DÜŞMAN DAVRANIŞLARI — 1987 klasiğinin bölüm içi davranış kalıpları,
//  kendi karakterlerimizle. Sayılar tek tabloda (B), ince ayar oradan.
// ---------------------------------------------------------------------
export const B = {
    bullet: 220,                                       // düşman mermisi hızı
    walker:  { hp: 1, contact: 2, wake: 170, hide: 1300, peek: 520, walk: 650, speed: 70, spread: 0.3 },
    flyer:   { hp: 1, contact: 3, hover: 70, dive: 210, rise: 150, trigger: 110 },
    turret:  { hp: 3, contact: 2, range: 240, closed: 1500, open: 900, volleys: 2 },
    jumper:  { hp: 1, contact: 2, wait: 260, low: -330, high: -540, vx: 115 },
    bomber:  { hp: 8, contact: 4, guard: 1600, gap: 220, shots: 3, jump: -430 },
    saw:     { contact: 4, slow: 60, fast: 175, range: 3 },
    wave:    { hp: 1, contact: 3, vx: 115, amp: 38, period: 1300 },
    spawner: { every: 1500, max: 2 },
    crusher: { hp: 16, contact: 8, wait: 520, low: -380, high: -620, lowVx: 125, highVx: 90, range: 330 },
    penguin: { hp: 3, contact: 3 },
    spark:   { hp: 3, contact: 3 }
};

/** Baretli yengeç: baretin altına saklanır (mermi seker), oyuncu yaklaşınca
 *  başını kaldırıp üç yöne ateş eder, birkaç adım yürür, yine saklanır. */
class Walker extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_walker', { hp: B.walker.hp, contact: B.walker.contact }); }
    onSetup() { this.state = 'hide'; this.until = 0; }
    isShielded() { return this.state === 'hide'; }
    think(time) {
        const c = B.walker;
        const near = Math.abs(this.player.x - this.x) < c.wake;
        if (this.state === 'hide') {
            this.body.setVelocityX(0);
            if (!this.until) this.until = time + c.hide;
            if (near && time > this.until) {
                this.state = 'peek'; this.until = time + c.peek; this.facePlayer();
                for (const off of [-c.spread, 0, c.spread]) {
                    spawnShot(this.scene, this.scene.enemyShots, this.x + this.facing * 8, this.y - 2, 'enemy_bullet', {
                        owner: 'enemy', damage: 2, vx: this.facing * Math.cos(off) * B.bullet, vy: Math.sin(off) * B.bullet
                    });
                }
               
            }
        } else if (this.state === 'peek') {
            this.body.setVelocityX(0);
            if (time > this.until) { this.state = 'walk'; this.until = time + c.walk; }
        } else {
            if (this.onGround && this.blockedAhead()) this.face(-this.facing);
            this.body.setVelocityX(this.facing * c.speed);
            if (time > this.until) { this.state = 'hide'; this.until = time + c.hide; }
        }
    }
    pose() { return this.state === 'hide' ? 'met_hide' : this.state === 'peek' ? 'met_shoot' : 'met_walk'; }
}

/** Pervaneli dron: yüksekte süzülür, oyuncunun üstüne gelince çapraz dalış yapıp
 *  aynı yönde yükselerek uzaklaşır, sonra yeniden yaklaşır. Duvarlardan geçer. */
class Flyer extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_flyer', { hp: B.flyer.hp, contact: B.flyer.contact, gravity: false }); }
    onSetup() { this.baseY = this.y; this.state = 'hover'; this.dir = -1; }
    think(time) {
        const c = B.flyer;
        const dx = this.player.x - this.x;
        if (this.state === 'hover') {
            this.dir = dx < 0 ? -1 : 1;
            this.face(this.dir);
            this.body.setVelocity(this.dir * c.hover, (this.baseY - this.y) * 3 + Math.sin(time / 220) * 30);
            if (Math.abs(dx) < c.trigger && this.player.y > this.y + 20) {
                this.state = 'dive';
                const ty = this.player.y - 4, tx = this.player.x;
                const d = Math.hypot(tx - this.x, ty - this.y) || 1;
                this.body.setVelocity((tx - this.x) / d * c.dive, (ty - this.y) / d * c.dive);
                this.diveY = ty;
            }
        } else if (this.state === 'dive') {
            if (this.y >= this.diveY - 2) this.state = 'rise';
        } else {
            this.body.setVelocity(this.dir * c.rise, -c.rise);
            if (this.y <= this.baseY) { this.y = this.baseY; this.state = 'hover'; }
        }
    }
    pose(time) { return this.state === 'dive' ? 'drone_dive' : (Math.floor(time / 110) % 2 ? 'drone_1' : 'drone_2'); }
}

/** Vidalı kule: kapalıyken zırhlı. Oyuncu menzile girince açılır, iki kez beş yöne
 *  yelpaze ateşler, kapanır. Tavana yapışık olanı (üstü dolu hücre) aşağı ateşler. */
class Turret extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_turret', { hp: B.turret.hp, contact: B.turret.contact }); }
    onSetup() {
        this.body.setImmovable(true);
        this.open = false; this.until = 0; this.volley = 0;
        this.ceiling = this.scene.isSolidAt(this.x, this.y - TILE) && !this.scene.isSolidAt(this.x, this.y + TILE);
        if (this.ceiling) {
            this.body.setAllowGravity(false);
            this.setFlipY(true);
            this.y = Math.floor(this.y / TILE) * TILE + this.body.height / 2 + 1;
        }
    }
    isShielded() { return !this.open; }
    fan() {
        const up = this.ceiling ? 1 : -1;
        for (const a of [0, 0.25, 0.5, 0.75, 1]) {
            const r = a * Math.PI;
            spawnShot(this.scene, this.scene.enemyShots, this.x, this.y + up * 6, 'enemy_bullet', {
                owner: 'enemy', damage: 2, vx: Math.cos(r) * B.bullet * 0.85, vy: up * Math.sin(r) * B.bullet * 0.85
            });
        }
       
    }
    think(time) {
        const c = B.turret;
        this.body.setVelocityX(0);
        if (!this.art) this.setAlpha(this.open ? 1 : 0.55);
        if (!this.until) this.until = time + c.closed;
        if (time < this.until) return;
        if (!this.open) {
            if (Math.abs(this.player.x - this.x) > c.range) return;
            this.open = true; this.volley = 0;
        }
        if (this.volley < c.volleys) { this.fan(); this.volley++; this.until = time + c.open / c.volleys; }
        else { this.open = false; this.until = time + c.closed; }
    }
    pose() { return this.open ? 'turret_fire' : 'turret_closed'; }
}

/** Yaylı pire: oyuncuya doğru kısa ve sık seker, her üçüncüsü yüksek. */
class Jumper extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_jumper', { hp: B.jumper.hp, contact: B.jumper.contact }); }
    onSetup() { this.landedAt = 0; this.n = 0; }
    think(time) {
        const c = B.jumper;
        if (!this.onGround) return;
        this.body.setVelocityX(0);
        if (!this.landedAt) this.landedAt = time;
        if (time - this.landedAt > c.wait && Math.abs(this.player.x - this.x) < 300) {
            this.facePlayer();
            this.n++;
            this.body.setVelocity(this.facing * c.vx, this.n % 3 ? c.low : c.high);
            this.landedAt = 0;
        }
    }
    pose() { return this.onGround ? 'hopper_crouch' : (this.body.velocity.y < 0 ? 'hopper_leap' : 'hopper_burst'); }
}

/** Kalkanlı korsan: kalkanı önündeyken önden gelen mermiyi seker. Kalkanı indirip
 *  arka arkaya üç mermi atar. Oyuncu ateş edince bazen zıplar. Bomba bölümünde
 *  her üçüncü saldırısı el bombasıdır. */
class Bomber extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_bomber', { hp: B.bomber.hp, contact: B.bomber.contact, score: 400 }); }
    onSetup() {
        this.until = 0; this.firing = 0; this.n = 0;
        this.onShoot = () => {
            if (this.active && this.onGround && !this.firing && this.nearCamera(0) && Math.random() < 0.45) this.body.setVelocityY(B.bomber.jump);
        };
        this.scene.events.on('player-shoot', this.onShoot);
        const sc = this.scene;
        this.once('destroy', () => sc.events.off('player-shoot', this.onShoot));
    }
    isShielded(shot) {
        if (this.firing || !shot || !shot.body) return false;
        return Math.sign(shot.body.velocity.x || (shot.x - this.x)) === -this.facing;
    }
    think(time) {
        const c = B.bomber;
        if (this.onGround) this.body.setVelocityX(0);
        if (!this.firing) this.facePlayer();
        if (!this.until) this.until = time + c.guard;
        if (time < this.until || Math.abs(this.player.x - this.x) > 340) return;
        if (!this.firing) {
            this.n++;
            if (this.scene.stageId === 'bomba' && this.n % 3 === 0) {
                this.scene.attacks.lobBomb(this, this.player.x, { damage: 4, radius: 40, flight: 0.85 });
                this.until = time + c.guard; this.firedAt = time;
                return;
            }
            this.firing = c.shots;
        }
        spawnShot(this.scene, this.scene.enemyShots, this.x + this.facing * 14, this.y - 4, 'enemy_bullet', { owner: 'enemy', damage: 2, vx: this.facing * B.bullet, vy: 0 });
       
        this.firedAt = time;
        this.firing--;
        this.until = time + (this.firing ? c.gap : c.guard);
    }
    pose(time) {
        if (!this.onGround) return 'corsair_jump';
        return this.firing || time - (this.firedAt || -9999) < 260 ? 'corsair_fire' : 'corsair_shield';
    }
}

/** Testere: rayında gider gelir, yok edilemez; oyuncu aynı kattaysa hızlanır. */
class Saw extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'saw', { hp: 999, contact: B.saw.contact, gravity: false, invulnerable: true, noDrop: true }); }
    onSetup() { this.minX = this.x - B.saw.range * TILE; this.maxX = this.x + B.saw.range * TILE; this.dir = 1; }
    nearCamera() { return true; }
    think(time, delta) {
        if (this.x >= this.maxX) this.dir = -1;
        if (this.x <= this.minX) this.dir = 1;
        const fast = Math.abs(this.player.body.bottom - this.body.bottom) < 18;
        const v = fast ? B.saw.fast : B.saw.slow;
        this.body.setVelocity(this.dir * v, 0);
        this.angle += this.dir * v * 6 * delta / 1000;
    }
    freeze() { /* testere donmaz */ }
}

// ---------------- Gemini sürümünden gelen düşmanlar ----------------

/** Makas kuşu: yatayda düz bir hatta dalgalanarak uçar (takip etmez), duvardan geçer. */
class Bird extends Enemy {
    constructor(s, x, y, key = 'enemy_bird') { super(s, x, y, key, { hp: B.wave.hp, contact: B.wave.contact, gravity: false, score: 200 }); }
    onSetup() { this.baseY = this.y; this.dir = 0; this.t0 = 0; }
    think(time) {
        const c = B.wave;
        if (!this.dir) { this.dir = this.player.x < this.x ? -1 : 1; this.t0 = time; this.face(this.dir); }
        const ph = (time - this.t0) / c.period * Math.PI * 2;
        this.body.setVelocityX(this.dir * c.vx);
        this.y = this.baseY + Math.sin(ph) * c.amp;
        this.body.setVelocityY(0);
    }
    pose() { return this.texKey === 'enemy_penguin' ? 'penguin_slide' : 'cutter_bird'; }
}

/** Dalga düşmanı: üreticiden doğar, ekrandan çıkınca kendini siler. */
class Wave extends Bird {
    think(time, delta) {
        super.think(time, delta);
        const v = this.scene.cameras.main.worldView;
        if (this.x < v.x - 80 || this.x > v.right + 80) this.destroy();
    }
    nearCamera() { return true; }
}

/** Görünmez üretici (legend u): kameradayken ekranın sağ kenarından dalga düşmanı salar. */
class Spawner extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_bird', { hp: 1, contact: 0, gravity: false, invulnerable: true, noDrop: true }); }
    setup() {
        this.setVisible(false);
        this.body.enable = false;
        this.next = 0; this.kids = [];
        this.waveKey = this.scene.stageId === 'buz' ? 'enemy_penguin' : 'enemy_bird';
        return this;
    }
    get harmful() { return false; }
    update(time) {
        if (!this.active || this.scene.intro) return;
        const v = this.scene.cameras.main.worldView;
        if (this.x < v.x || this.x > v.right + TILE || this.y < v.y || this.y > v.bottom) return;
        this.kids = this.kids.filter((k) => k.active);
        if (time < this.next || this.kids.length >= B.spawner.max) return;
        this.next = time + B.spawner.every;
        const y = Phaser.Math.Clamp(this.y + Phaser.Math.Between(-1, 1) * 20, v.y + 40, v.bottom - 40);
        const k = new Wave(this.scene, v.right + 14, y, this.waveKey);
        this.scene.enemies.add(k);
        k.setup();
        k.dir = -1; k.face(-1);
        this.kids.push(k);
    }
}

/** Buz pengueni: yavaş yürür, oyuncuyla aynı hizaya gelince karnı üstünde kayar. */
class Penguin extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_penguin', { hp: B.penguin.hp, contact: B.penguin.contact, score: 250 }); }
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

/** Ezici (tek gözlü dev): oyuncuya doğru iki alçak bir yüksek sıçrar; yüksek
 *  sıçrayıştan inince yer sarsılır. Çok canlıdır, değmesi ağır yaralar. */
class Crusher extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_crusher', { hp: B.crusher.hp, contact: B.crusher.contact, score: 800 }); }
    onSetup() { this.landAt = 0; this.air = false; this.n = 0; this.high = false; }
    think(time) {
        const c = B.crusher;
        if (!this.onGround) return;
        this.body.setVelocityX(0);
        if (this.air) {
            this.air = false;
            this.landAt = time;
            if (this.high) {
                this.scene.cameras.main.shake(160, 0.006);
                Sfx.play('stomp');
                if (this.player.onGround) this.player.stun?.(350);
            }
        }
        if (time - this.landAt > c.wait && Math.abs(this.player.x - this.x) < c.range) {
            this.facePlayer();
            this.n++;
            this.high = this.n % 3 === 0;
            this.body.setVelocity(this.facing * (this.high ? c.highVx : c.lowVx), this.high ? c.high : c.low);
            this.air = true;
        }
    }
    pose(time) {
        if (!this.onGround) return 'crusher_leap';
        return time - this.landAt < 300 ? 'crusher_land' : 'crusher_crouch';
    }
}

/** Yer kıvılcımı: zeminde gezer, aynı sırada oyuncuyu görünce hızla atılır. */
class Spark extends Enemy {
    constructor(s, x, y) { super(s, x, y, 'enemy_spark', { hp: B.spark.hp, contact: B.spark.contact, score: 300 }); }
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
    bird: Bird, penguin: Penguin, crusher: Crusher, spark: Spark, spawner: Spawner
};

/** Bölüm içinde ekrandan çıkıp geri gelince yeniden doğmayan türler. */
export const NO_RESPAWN = new Set(['guardian', 'saw', 'spawner']);
