// =====================================================================
//  OYUNCU — yürüme, değişken zıplama, merdiven, buz, bant, hasar, ölüm.
// =====================================================================
import Phaser from 'phaser';
import { PLAYER, PHYS, TILE, CONVEYOR_SPEED } from '../config/game.js';
import { T } from '../levels/legend.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { applyDisplay, setBodyWorldSize, setPose, hasArt } from '../systems/Textures.js';
import { PLAYER_FORMS } from '../config/sprites.js';

const COYOTE_MS = 90;       // kenardan düştükten hemen sonra hâlâ zıplayabilme süresi
const JUMP_BUFFER_MS = 110; // yere değmeden az önce basılan zıplamayı hatırla

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player');
        scene.add.existing(this);
        scene.physics.add.existing(this);
        applyDisplay(this, 'player');
        setBodyWorldSize(this, PLAYER.bodyW, PLAYER.bodyH);
        this.body.setMaxVelocityY(PLAYER.maxFall ?? PHYS.maxFall);
        this.body.setGravityY(PLAYER.gravityExtra || 0);
        this.setCollideWorldBounds(true);
        this.setDepth(10);

        this.hp = PLAYER.maxHp;
        this.facing = 1;
        this.climbing = false;
        this.dead = false;
        this.locked = false;          // kapı geçişi / giriş animasyonu sırasında kontrol kapalı
        this.autoWalk = 0;            // kilitliyken otomatik yürüme yönü
        this.invulnUntil = 0;
        this.knockUntil = 0;
        this.frozenUntil = 0;
        this.moveVx = 0;
        this.lastGroundTime = 0;
        this.jumpPressedAt = -9999;
        this.ridePlatform = null;
        this.wasOnGround = false;
        this.shootPoseUntil = 0;
        this.form = PLAYER_FORMS.buster;   // kostüm dokusu (silaha göre)
        this.pose = null;                  // geçici zorunlu poz {frame, tex, until}
        this.art = hasArt(scene, 'player');
    }

    /** Belli bir süre sabit poz (giriş ışınlanması, zafer...). */
    holdPose(frame, ms, tex = 'pp_act') {
        this.pose = { frame, tex, until: this.scene.time.now + ms };
    }

    /** Her karede update'ten sonra: duruma göre çizim karesi. */
    animate(time) {
        if (!this.art || this.dead) return;
        const act = 'pp_act';
        const classic = this.form === PLAYER_FORMS.buster;
        const b = this.body;
        if (this.pose && time < this.pose.until) return setPose(this, this.pose.frame, this.pose.tex);
        this.pose = null;
        if (time < this.frozenUntil && !this.isTinted) return setPose(this, 'dizzy', act);
        if (time < this.knockUntil) return setPose(this, classic ? 'hurt' : 'armor_hurt', act);
        if (this.climbing) {
            if (time < this.shootPoseUntil) return setPose(this, 'attack', this.form);
            const step = Math.floor(this.y / 10) % 2 ? 1 : 2;
            return setPose(this, (classic ? 'climb' : 'armor_climb') + step, act);
        }
        if (this.scene.weapons?.heldRock) return setPose(this, 'carry_ready', act);
        if (time < this.shootPoseUntil) return setPose(this, 'attack', this.form);
        if (!this.onGround) return setPose(this, 'jump', this.form);
        if (Math.abs(b.velocity.x) > 12 && !b.blocked.left && !b.blocked.right) {
            return setPose(this, 'run' + (1 + Math.floor(time / 95) % 3), this.form);
        }
        setPose(this, 'idle', this.form);
    }

    get onGround() {
        return this.body.blocked.down || this.body.touching.down;
    }

    /** Tile tipi: (dünya x,y) → T.* ya da -1 */
    tileAt(x, y) { return this.scene.tileIndexAt(x, y); }

    update(time, delta) {
        if (this.dead) return;
        const dt = delta / 1000;
        const c = Controls;
        const body = this.body;

        // Çukura düştü
        if (this.y > this.scene.mapH + 40) { this.die(true); return; }

        // Öldürücü karo (diken / lav). Hasar sonrası dokunulmazken diken öldürmez (klasik kural).
        if (time > this.invulnUntil && this.touchingDeadlyTile()) { this.die(); return; }

        // Yanıp sönme (dokunulmazlık)
        this.setAlpha(time < this.invulnUntil ? (Math.floor(time / 60) % 2 ? 0.25 : 1) : 1);

        // Platformla taşınma
        if (this.ridePlatform && this.ridePlatform.body) {
            const p = this.ridePlatform.body;
            this.x += p.deltaX();
            if (p.deltaY() > 0) this.y += p.deltaY();
        }
        this.ridePlatform = null;

        const ground = this.onGround;
        if (ground) {
            this.lastGroundTime = time;
            if (!this.wasOnGround && body.velocity.y >= 0) Sfx.play('land');
        }
        this.wasOnGround = ground;

        // Donmuş / sersemlemiş
        if (time < this.frozenUntil) {
            body.setVelocityX(0);
            this.moveVx = 0;
            return;
        }
        // Geri itilme
        if (time < this.knockUntil) {
            body.setVelocityX(-this.facing * PLAYER.knockback);
            return;
        }

        // Kilitli (kapı geçişi vs.)
        if (this.locked) {
            if (this.climbing) this.stopClimb();
            body.setVelocityX(this.autoWalk * PLAYER.speed * 0.6);
            if (this.autoWalk) this.setFacing(this.autoWalk);
            return;
        }

        if (c.pressed.jump) this.jumpPressedAt = time;

        // ---------------- MERDİVEN ----------------
        if (!this.climbing) {
            const center = this.tileAt(this.x, this.y);
            const below = this.tileAt(this.x, body.bottom + 4);
            if (c.down.up && center === T.LADDER) {
                this.startClimb();
            } else if (c.down.down && ground && below === T.LADDER && center !== T.LADDER) {
                this.startClimb();
                this.y += 10; // merdiven tepesinden içeri gir
            }
        }

        if (this.climbing) {
            this.updateClimb(time);
            return;
        }

        // ---------------- YATAY HAREKET ----------------
        const input = (c.down.right ? 1 : 0) - (c.down.left ? 1 : 0);
        if (input !== 0) this.setFacing(input);
        const target = input * PLAYER.speed;

        const surface = ground ? this.tileAt(this.x, body.bottom + 2) : -1;
        if (surface === T.ICE) {
            const rate = input !== 0 ? PLAYER.iceAccel : PLAYER.iceDecel;
            this.moveVx = approach(this.moveVx, target, rate * dt);
        } else {
            this.moveVx = target;
        }
        let extra = 0;
        if (surface === T.CONV_L) extra = -CONVEYOR_SPEED;
        if (surface === T.CONV_R) extra = CONVEYOR_SPEED;
        body.setVelocityX(this.moveVx + extra);
        // duvara çarpınca buz momentumunu sıfırla
        if ((body.blocked.left && this.moveVx < 0) || (body.blocked.right && this.moveVx > 0)) this.moveVx = 0;

        // ---------------- ZIPLAMA ----------------
        const canJump = time - this.lastGroundTime < COYOTE_MS;
        if (time - this.jumpPressedAt < JUMP_BUFFER_MS && canJump && body.velocity.y >= -10) {
            body.setVelocityY(PLAYER.jump);
            this.jumpPressedAt = -9999;
            this.lastGroundTime = -9999;
        }
        // değişken yükseklik: tuş bırakılınca kes
        if (!c.down.jump && body.velocity.y < PLAYER.jumpCut) body.setVelocityY(PLAYER.jumpCut);

        // tavana çarpınca hemen düş
        if (body.blocked.up && body.velocity.y < 0) body.setVelocityY(0);
    }

    setFacing(dir) {
        this.facing = dir;
        this.setFlipX(dir < 0);
    }

    startClimb() {
        const col = Math.floor(this.x / TILE);
        this.climbing = true;
        this.x = col * TILE + TILE / 2;
        this.body.setAllowGravity(false);
        this.body.setVelocity(0, 0);
        this.moveVx = 0;
    }

    stopClimb() {
        this.climbing = false;
        this.body.setAllowGravity(true);
    }

    updateClimb(time) {
        const c = Controls;
        const body = this.body;
        body.setVelocityX(0);
        const input = (c.down.right ? 1 : 0) - (c.down.left ? 1 : 0);
        if (input !== 0) this.setFacing(input);

        // ateş ederken merdivende durur
        const shooting = time < this.shootPoseUntil;
        const v = shooting ? 0 : ((c.down.down ? 1 : 0) - (c.down.up ? 1 : 0)) * PLAYER.climbSpeed;
        body.setVelocityY(v);

        if (c.pressed.jump) { this.stopClimb(); return; }

        const feet = this.tileAt(this.x, body.bottom - 1);
        const center = this.tileAt(this.x, this.y);
        // tepeye çıktı: ayaklar artık merdiven karosunda değil → tepenin üstüne otur
        if (v < 0 && feet !== T.LADDER) {
            const row = Math.floor((body.bottom - 1) / TILE);
            this.stopClimb();
            this.y -= body.bottom - (row + 1) * TILE;
            body.setVelocityY(0);
            return;
        }
        // aşağıda yere değdi
        if (v > 0 && body.blocked.down) { this.stopClimb(); return; }
        // merdiven bitti (havada)
        if (center !== T.LADDER && feet !== T.LADDER) this.stopClimb();
    }

    touchingDeadlyTile() {
        const b = this.body;
        const pts = [
            [b.left + 4, b.top + 4], [b.right - 4, b.top + 4],
            [b.left + 4, b.bottom - 3], [b.right - 4, b.bottom - 3], [b.center.x, b.center.y]
        ];
        for (const [x, y] of pts) {
            const t = this.tileAt(x, y);
            if (t === T.SPIKE || t === T.LAVA) return true;
        }
        return false;
    }

    /** Hasar al. fromX: saldırının geldiği yön (geri itilme için). */
    hurt(amount, fromX = null, opts = {}) {
        const time = this.scene.time.now;
        if (this.dead || time < this.invulnUntil || amount <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.scene.hud?.refresh();
        if (this.hp <= 0) { this.die(); return true; }
        Sfx.play('hurt');
        this.invulnUntil = time + PLAYER.iframes;
        if (this.climbing) this.stopClimb();
        if (fromX !== null) this.setFacing(fromX > this.x ? 1 : -1);
        this.knockUntil = time + PLAYER.knockbackTime;
        this.body.setVelocityY(Math.min(this.body.velocity.y, -120));
        if (opts.freeze) {
            this.frozenUntil = time + PLAYER.freezeTime;
            this.setTint(0x9fe6ff);
            this.scene.time.delayedCall(PLAYER.freezeTime, () => this.scene && this.updateTint());
        }
        return true;
    }

    /** Hasarsız sersemletme (ör. Koca Kabasakal yere vurunca). */
    stun(ms) {
        if (this.dead || !this.onGround) return;
        this.frozenUntil = this.scene.time.now + ms;
        this.body.setVelocityX(0);
    }

    heal(n) { this.hp = Math.min(PLAYER.maxHp, this.hp + n); this.scene.hud?.refresh(); }

    /** Silaha göre kostüm (çizim yoksa eski renk boyaması). */
    updateTint() {
        const w = this.scene.weapons?.current;
        const id = w ? w.id : 'buster';
        this.form = PLAYER_FORMS[id] || PLAYER_FORMS.buster;
        if (this.art) { this.clearTint(); this.animate(this.scene.time.now); return; }
        if (id === 'buster') this.clearTint();
        else this.setTint(w.color);
    }

    die(fell = false) {
        if (this.dead) return;
        this.dead = true;
        this.hp = 0;
        this.scene.hud?.refresh();
        this.body.setVelocity(0, 0);
        this.body.enable = false;
        this.setVisible(false);
        Sfx.play('death');
        if (!fell) this.scene.fx.deathBurst(this.x, this.y, 0xffffff);
        this.scene.onPlayerDeath();
    }
}

function approach(v, target, step) {
    if (v < target) return Math.min(target, v + step);
    if (v > target) return Math.max(target, v - step);
    return v;
}
