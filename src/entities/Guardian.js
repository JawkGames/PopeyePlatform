'use strict';
// =====================================================================
//  DEMİR KORUYUCU — ara boss (legend: G).
//  Oyuncu yaklaşınca ekran kilitlenir, boss çubuğu dolar, dövüş başlar.
//  Döngü: yürü → çömel (uyarı) → sıçra, inince iki yana moloz dalgası
//         → (her ikinci turda) çapa-çamur yelpazesi fırlat.
//  Canı yarıya inince "hasarlı" görünür ve hızlanır. Yenilince kilit açılır.
//  Görseller: boss_guardian_iron, guardian_hurt, guardian_damaged, guardian_defeated.
// =====================================================================
import Phaser from 'phaser';
import { TILE, GAME_WIDTH, SCORE } from '../config/game.js';
import { STAGE_MUSIC } from '../config/music.js';
import { GameState } from '../systems/GameState.js';
import { applyDisplay, setBodyWorldSize, hasArt } from '../systems/Textures.js';
import { Sfx } from '../systems/Sfx.js';
import { spawnShot } from './Projectile.js';
import { Enemy, ENEMY_TYPES } from './Enemy.js';

const G = {
    hp: 28, contact: 6, color: 0xb07040,
    wake: TILE * 4,            // ekranın solundan bu kadar girince uyanır
    walk: [1600, 1000],        // yürüme süresi (normal, hasarlı)
    speed: [45, 75],
    crouch: [420, 300],
    leapVy: -470,
    wave: { speed: 230, damage: 4 },
    spit: { speed: 210, damage: 3, spread: 0.28 },
    hurtMs: 160,
    hit: { w: 54, h: 84 }
};

class Guardian extends Enemy {
    constructor(s, x, y) {
        super(s, x, y, 'boss_guardian_iron', { hp: G.hp, contact: G.contact, score: SCORE.boss / 2, noDrop: true });
    }

    onSetup() {
        this.state = 'sleep';
        this.until = 0;
        this.turn = 0;
        this.hurtUntil = 0;
        this.look = 'boss_guardian_iron';
        this.screenX = Math.floor(this.x / GAME_WIDTH) * GAME_WIDTH;
        this.key = `${this.scene.stageId}:G:${Math.round(this.x)}`;
        // bu bölüm girişinde zaten yenildiyse (kontrol noktasından dönüş) hiç çıkma
        if (this.scene.checkpointIndex < 0) GameState.collected?.delete(this.key);
        if (GameState.collected?.has(this.key)) { this.destroy(); return; }
        this.face(-1);
    }

    get damaged() { return this.hp <= G.hp / 2; }
    get harmful() { return this.active && this.state !== 'dead'; }
    isShielded() { return this.state === 'sleep' || this.state === 'fill'; }

    /** Hâl görseline geç; ölçek/orijin değişse de gövde aynı yerde kalır. */
    setLook(key) {
        if (!hasArt(this.scene, key) || this.look === key) return;
        this.look = key;
        applyDisplay(this, key, G.hit);
        setBodyWorldSize(this, G.hit.w * 0.9, G.hit.h * 0.92);
    }

    update(time, delta) {
        if (!this.active) return;
        if (this.state === 'sleep') {
            if (this.player.x > this.screenX + G.wake && this.player.x < this.screenX + GAME_WIDTH) this.wake();
            return;
        }
        if (this.state === 'fill' || this.state === 'dead') return;
        this.think(time, delta);
        const look = time < this.hurtUntil ? 'guardian_hurt' : this.damaged ? 'guardian_damaged' : 'boss_guardian_iron';
        this.setLook(look);
    }

    wake() {
        const s = this.scene;
        this.state = 'fill';
        this.body.setVelocityX(0);
        s.lockScreen(this.screenX);
        Sfx.music('boss');
        s.hud.showBoss(G.hp, G.color);
        s.hud.fillBoss(G.hp, () => { if (this.active) { this.state = 'walk'; this.until = 0; } });
    }

    think(time) {
        const i = this.damaged ? 1 : 0;
        const ground = this.onGround;
        switch (this.state) {
            case 'walk':
                if (!this.until) this.until = time + G.walk[i];
                this.facePlayer();
                this.body.setVelocityX(this.blockedAhead() ? 0 : this.facing * G.speed[i]);
                if (time > this.until) { this.state = 'crouch'; this.until = time + G.crouch[i]; this.setTint(0xffb060); }
                break;
            case 'crouch':
                this.body.setVelocityX(0);
                if (time > this.until) {
                    this.clearTint();
                    if (this.turn % 2 === 1) this.spit();
                    const dx = Phaser.Math.Clamp(this.player.x - this.x, -170, 170);
                    this.body.setVelocity(dx * 0.9, G.leapVy);
                    this.state = 'air';
                }
                break;
            case 'air':
                if (ground && this.body.velocity.y >= 0) {
                    this.body.setVelocityX(0);
                    this.land();
                    this.turn++;
                    this.state = 'walk';
                    this.until = 0;
                }
                break;
        }
    }

    /** İnişte iki yana yerden moloz dalgası: üstünden zıplanır. */
    land() {
        const s = this.scene;
        s.fx.shake(220, 0.01);
        Sfx.play('stomp');
        const y = this.body.bottom - 8;
        for (const dir of [-1, 1]) {
            spawnShot(s, s.enemyShots, this.x + dir * 30, y, 'rock_frag', {
                owner: 'enemy', damage: G.wave.damage, vx: dir * G.wave.speed, life: 2600, wall: 'destroy', body: [14, 12], spin: 600
            });
        }
    }

    /** Çapa-çamur yelpazesi: oyuncuya doğru üç atış. */
    spit() {
        for (const a of [-G.spit.spread, 0, G.spit.spread]) {
            this.shootAt('enemy_bullet', G.spit.speed, { damage: G.spit.damage, angleOffset: a, life: 2600, body: [10, 10] });
        }
        Sfx.play('shoot');
    }

    hurt(dmg, shot) {
        if (this.isShielded() || this.state === 'dead') { Sfx.play('deflect'); return 'deflect'; }
        this.hp = Math.max(0, this.hp - dmg);
        this.scene.hud.setBossHp(this.hp, G.hp);
        Sfx.play('enemyHit');
        if (this.hp <= 0) { this.die(); return 'hit'; }
        this.hurtUntil = this.scene.time.now + G.hurtMs;
        return 'hit';
    }

    die() {
        if (this.state === 'dead') return;
        const s = this.scene;
        this.state = 'dead';
        this.clearTint();
        this.body.setVelocityX(0);
        this.setLook('guardian_defeated');
        GameState.collected = GameState.collected || new Set();
        GameState.collected.add(this.key);
        GameState.addScore(this.cfg.score);
        // sıralı patlamalar, sonra kaybolur ve ekran açılır
        s.time.addEvent({ delay: 180, repeat: 5, callback: () => {
            if (!this.active) return;
            s.fx.explosion(this.x + Phaser.Math.Between(-24, 24), this.y + Phaser.Math.Between(-30, 20), 20);
            Sfx.play('explode');
        } });
        s.time.delayedCall(1300, () => {
            if (!this.active) return;
            s.fx.explosion(this.x, this.y, 44);
            Sfx.play('bigExplode');
            s.spawnPickup(this.x, this.y - 10, 'hp_l', true);
            s.hud.hideBoss();
            s.unlockScreen();
            Sfx.music(STAGE_MUSIC[s.stageId] || 'stage_upbeat');
            this.destroy();
        });
    }
}

ENEMY_TYPES.guardian = Guardian;
