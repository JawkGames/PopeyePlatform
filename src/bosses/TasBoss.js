// KOCA KABASAKAL — odadaki taşları kaldırıp fırlatır. Taş bitince yere vurur:
// ekran sallanır, yerdeki oyuncu sersemler ve tavandan yeni taşlar düşer.
import Phaser from 'phaser';
import { applyDisplay } from '../systems/Textures.js';
import { Boss } from './Boss.js';
import { TILE } from '../config/game.js';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from '../systems/Sfx.js';

export class TasBoss extends Boss {
    constructor(scene, x, y, cfg) {
        super(scene, x, y, cfg);
        this.held = null;
    }

    tick() {
        if (this.held) this.held.setPosition(this.x, this.y - this.hit.h / 2 - 16);
    }

    rocksInArena() {
        return this.scene.blocks.getChildren().filter((b) => b.kind === 'rock' && b.active &&
            b.x > this.arena.x && b.x < this.arena.right);
    }

    stomp() {
        Sfx.play('stomp');
        this.scene.fx.shake(350, 0.012);
        this.player.stun(900);
        // tavandan 2 taş düşer, yere inince normal taş olur
        for (let i = 0; i < 2; i++) {
            const x = Math.floor(this.randomArenaX(60) / TILE) * TILE + TILE / 2;
            spawnShot(this.scene, this.scene.enemyShots, x, this.arena.y + 40 + i * 30, 'rock', {
                damage: 4, gravity: 900, life: 4000, offscreenKill: false, body: [26, 26],
                wall: (s) => { this.scene.placeRock(s.x, s.y); s.destroy(); }
            });
        }
    }

    throwHeld() {
        if (!this.held) return;
        this.held.destroy();
        this.held = null;
        this.face();
        const dx = this.player.x - this.x;
        this.shoot('rock', Phaser.Math.Clamp(dx * 1.4, -330, 330), -230, {
            damage: 7, gravity: 900, life: 4000, body: [26, 26], y: this.y - 40,
            wall: (s) => { this.scene.attacks.shatterRock(s.x, s.y, 'enemy'); s.destroy(); },
            onHit: (s) => { this.scene.attacks.shatterRock(s.x, s.y, 'enemy'); s.destroy(); }
        });
    }

    *pattern() {
        const rocks = this.rocksInArena();
        if (rocks.length) {
            const rock = rocks.sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
            // taşa yürü
            const t0 = this.now;
            yield () => {
                if (!rock.active) return true;
                const dx = rock.x - this.x;
                this.face(dx < 0 ? -1 : 1);
                if (Math.abs(dx) < this.hit.w * 0.5 + TILE * 0.6 || this.now - t0 > 2500) { this.stop(); return true; }
                this.body.setVelocityX(Math.sign(dx) * 90);
                if (this.onGround && (this.body.blocked.left || this.body.blocked.right)) this.body.setVelocityY(-380);
                return false;
            };
            if (rock.active) {
                rock.destroy();
                this.held = applyDisplay(this.scene.add.image(this.x, this.y - 40, 'rock'), 'rock', { w: 32, h: 32 }).setDepth(11);
                yield 450;
                this.throwHeld();
                yield 700;
            }
        } else {
            this.face();
            this.jumpTo(this.x + this.facing * 20, 120);
            yield this.untilGround();
            this.stop();
            this.stomp();
            yield 900;
        }
        // ağır adımlarla oyuncuya yürü
        this.face();
        this.body.setVelocityX(this.facing * 70);
        yield 600;
        this.stop();
        yield 300;
    }

    onDefeat() { if (this.held) { this.held.destroy(); this.held = null; } }
}
