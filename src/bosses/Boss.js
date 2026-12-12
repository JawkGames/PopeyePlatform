// =====================================================================
//  BOSS TABAN SINIFI
//
//  Her boss bir "senaryo" (generator fonksiyonu) ile hareket eder:
//      *pattern() {
//          this.face();
//          this.shoot(...);
//          yield 500;                 // 500 ms bekle
//          this.jumpTo(x, 100);
//          yield this.untilGround();  // yere inene kadar bekle
//      }
//  pattern bitince baştan başlar. Kalıpları değiştirmek çok kolay.
// =====================================================================
import Phaser from 'phaser';
import { PHYS } from '../config/game.js';
import { BOSS_DAMAGE } from '../config/weapons.js';
import { applyDisplay, setBodyWorldSize, setPose, hitOf, hasArt } from '../systems/Textures.js';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from '../systems/Sfx.js';

export class Boss extends Phaser.Physics.Arcade.Sprite {
    /**
     * cfg: { damageKey, name, texture, hp, contactDamage, color, gravity }
     */
    constructor(scene, x, y, cfg) {
        super(scene, x, y, cfg.texture);
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.cfg = cfg;
        this.damageKey = cfg.damageKey;
        this.maxHp = cfg.hp;
        this.hp = cfg.hp;
        this.contactDamage = cfg.contactDamage;
        this.fighting = false;
        this.dead = false;
        this.invulnUntil = 0;
        this.frozenUntil = 0;
        this.facing = -1;
        this.script = null;
        this.waitUntil = 0;
        this.waitCond = null;
        this.hidden = false;      // ışınlanırken vb. hasar almaz

        applyDisplay(this, cfg.texture);
        this.art = hasArt(scene, cfg.texture);
        this.hit = hitOf(cfg.texture);
        this.lastShot = -9999;
        setBodyWorldSize(this, this.hit.w * 0.9, this.hit.h * 0.95);
        this.body.setAllowGravity(cfg.gravity !== false);
        this.body.setMaxVelocityY(900);
        this.setCollideWorldBounds(true);
        this.setDepth(9);
        this.face();
    }

    get player() { return this.scene.player; }
    get arena() { return this.scene.arena; }
    get now() { return this.scene.time.now; }
    get onGround() { return this.body.blocked.down || this.body.touching.down; }
    get harmful() { return this.fighting && !this.dead && !this.hidden; }

    startFight() {
        this.fighting = true;
        this.script = this.pattern();
    }

    /** Çizim karesi. Alt sınıf poseFor() ile değiştirebilir. */
    poseFor(time) {
        if (!this.fighting) return this.onGround ? 'intro' : 'jump';
        if (!this.onGround && this.body.allowGravity) return 'jump';
        if (time - this.lastShot < 240) return 'attack';
        if (Math.abs(this.body.velocity.x) > 10) return 'walk';
        return 'windup';
    }

    update(time, delta) {
        if (this.art && !this.dead) { const f = this.poseFor(time); if (f) setPose(this, f); }
        if (!this.fighting || this.dead) return;
        this.setAlpha(this.hidden ? this.alpha : (time < this.invulnUntil && Math.floor(time / 50) % 2 ? 0.4 : 1));
        if (time < this.frozenUntil) {
            this.body.setVelocityX(0);
            if (!this.body.allowGravity) this.body.setVelocityY(0);
            this.waitUntil += delta;
            return;
        }
        if (this.frozenTint) { this.frozenTint = false; this.clearTint(); }
        this.tick?.(time, delta);
        this.runScript(time);
    }

    runScript(time) {
        if (!this.script) return;
        for (let guard = 0; guard < 20; guard++) {
            if (this.waitCond) {
                if (!this.waitCond()) return;
                this.waitCond = null;
            }
            if (time < this.waitUntil) return;
            const r = this.script.next();
            if (r.done) { this.script = this.pattern(); continue; }
            const v = r.value;
            if (typeof v === 'number') { this.waitUntil = time + v; return; }
            if (typeof v === 'function') { this.waitCond = v; continue; }
        }
    }

    // ---------------- yardımcılar ----------------
    face(dir) {
        if (dir === undefined) dir = this.player && this.player.x < this.x ? -1 : 1;
        this.facing = dir;
        this.setFlipX(dir < 0);
    }

    /** Hedef x'e belirli yükseklikte zıpla. */
    jumpTo(tx, peak = 100) {
        const g = PHYS.gravity + (this.body.gravity.y || 0);
        const vy = -Math.sqrt(2 * g * peak);
        const t = 2 * Math.sqrt(2 * peak / g);
        tx = Phaser.Math.Clamp(tx, this.arena.x + 40, this.arena.right - 40);
        this.body.setVelocity(Phaser.Math.Clamp((tx - this.x) / t, -320, 320), vy);
        this.jumpStart = this.now;
    }

    /** yield this.untilGround() → yere inene kadar bekler. */
    untilGround() {
        const t0 = this.now;
        return () => this.now - t0 > 120 && this.onGround;
    }

    stop() { this.body.setVelocityX(0); }

    randomArenaX(margin = 60) {
        return Phaser.Math.Between(this.arena.x + margin, this.arena.right - margin);
    }

    /** Düşman mermisi at. */
    shoot(key, vx, vy, opts = {}) {
        const x = opts.x ?? this.x + this.facing * this.hit.w * 0.45;
        this.lastShot = this.now;
        const y = opts.y ?? this.y;
        return spawnShot(this.scene, this.scene.enemyShots, x, y, key, { owner: 'enemy', damage: 3, vx, vy, ...opts });
    }

    /** Oyuncuya nişan al: hız vektörü döndürür. */
    aim(speed, angleOffset = 0, fromX = this.x, fromY = this.y) {
        const a = Math.atan2(this.player.y - fromY, this.player.x - fromX) + angleOffset;
        return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, angle: a };
    }

    // ---------------- hasar ----------------
    /** shot: { weapon, fragment, x } */
    takeHit(shot) {
        if (!this.fighting || this.dead || this.hidden) return 'deflect';
        if (this.now < this.invulnUntil) return 'deflect';
        const table = BOSS_DAMAGE[shot.weapon] || BOSS_DAMAGE.buster;
        let dmg = table[this.damageKey] ?? 1;
        if (shot.fragment) dmg = Math.max(1, Math.ceil(dmg / 3));
        if (dmg <= 0) { Sfx.play('deflect'); return 'deflect'; }
        this.hp = Math.max(0, this.hp - dmg);
        this.invulnUntil = this.now + (dmg >= 4 ? 700 : 450);
        Sfx.play('enemyHit');
        if (shot.weapon === 'buz') {
            this.frozenUntil = this.now + 600;
            this.setTint(0x9fe6ff);
            this.frozenTint = true;
        }
        this.scene.hud?.setBossHp(this.hp, this.maxHp);
        this.onHurt?.(dmg, shot);
        if (this.hp <= 0) this.defeat();
        return 'hit';
    }

    defeat() {
        if (this.dead) return;
        this.dead = true;
        this.fighting = false;
        this.script = null;
        this.body.setVelocity(0, 0);
        this.body.enable = false;
        this.onDefeat?.();
        Sfx.play('bigExplode');
        this.scene.fx.deathBurst(this.x, this.y, this.cfg.color, true);
        this.scene.fx.flash(200);
        this.setVisible(false);
        this.scene.onBossDefeated(this);
    }
}
