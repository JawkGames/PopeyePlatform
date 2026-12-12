// =====================================================================
//  OYUNCU SİLAHLARI — her silahın nasıl ateşlendiği burada.
//  Yeni silah: config/weapons.js'e ekle + burada FIRE[id] fonksiyonu yaz.
// =====================================================================
import { applyDisplay } from '../systems/Textures.js';
import { WEAPONS, WEAPON_ORDER } from '../config/weapons.js';
import { PLAYER, TILE } from '../config/game.js';
import { GameState } from '../systems/GameState.js';
import { spawnShot } from '../entities/Projectile.js';
import { Sfx } from '../systems/Sfx.js';
import { Controls } from '../systems/Controls.js';

export class PlayerWeapons {
    constructor(scene, player) {
        this.scene = scene;
        this.player = player;
        this.index = 0;
        this.heldRock = null;     // TAŞ KALDIR: elde tutulan taş
        this.shieldOrbs = [];     // ATEŞ KALKANI: dönen ateş topları
    }

    get list() { return GameState.unlockedWeapons(); }
    get current() { return WEAPONS[this.list[this.index] || 'buster']; }
    get energy() { return GameState.energy[this.current.id]; }

    select(id) {
        const i = this.list.indexOf(id);
        if (i < 0) return;
        this.dropHeld();
        this.index = i;
        this.player.updateTint();
        this.scene.hud?.refresh();
        Sfx.play('select');
    }

    cycle(dir) {
        const n = this.list.length;
        if (n <= 1) return;
        this.select(this.list[(this.index + dir + n) % n]);
    }

    useEnergy(cost) {
        const id = this.current.id;
        if (id === 'buster') return true;
        if (GameState.energy[id] < cost) { Sfx.play('error'); return false; }
        GameState.energy[id] -= cost;
        this.scene.hud?.refresh();
        return true;
    }

    count(weapon) {
        return this.scene.playerShots.getChildren().filter((s) => s.active && s.weapon === weapon && !s.fragment).length;
    }

    /** Ateş tuşuna basıldı. */
    fire() {
        const p = this.player;
        if (p.dead || p.locked) return;
        const fn = FIRE[this.current.id];
        if (!fn) return;
        const ok = fn.call(this, p);
        if (ok) {
            p.shootPoseUntil = this.scene.time.now + 260;
            this.scene.events.emit('player-shoot', this.current.id);
        }
    }

    /** Her kare: elde taş varsa başın üstünde tut. */
    update() {
        if (this.heldRock && this.heldRock.active) {
            this.heldRock.setPosition(this.player.x, this.player.y - 36);
            if (this.player.dead) this.dropHeld();
        }
        this.shieldOrbs = this.shieldOrbs.filter((o) => o.active);
    }

    dropHeld() {
        if (this.heldRock) { this.heldRock.destroy(); this.heldRock = null; }
    }

    front(offset = 18) {
        const p = this.player;
        return { x: p.x + p.facing * offset, y: p.y - 2 };
    }

    shot(key, opts) {
        const f = this.front();
        return spawnShot(this.scene, this.scene.playerShots, f.x, f.y, key, { owner: 'player', ...opts });
    }
}

// ---------------------------------------------------------------------
//  Her silahın ateşleme fonksiyonu. "this" = PlayerWeapons
// ---------------------------------------------------------------------
const FIRE = {
    buster(p) {
        if (this.count('buster') >= PLAYER.maxShots) return false;
        this.shot('bullet', { weapon: 'buster', vx: p.facing * 380, life: 2000, body: [8, 8] });
        Sfx.play('shoot');
        return true;
    },

    // Bumerang bıçak: ileri gider, geri döner, düşmanları deler.
    kesici(p) {
        if (this.count('kesici') >= 1 || !this.useEnergy(WEAPONS.kesici.cost)) return false;
        const t0 = this.scene.time.now;
        this.shot('cutter', {
            weapon: 'kesici', pierce: true, wall: 'pass', life: 3000, spin: 900, offscreenKill: false,
            vx: p.facing * 360, vy: Controls.down.up ? -160 : 0,
            behavior: (s, time) => {
                if (time - t0 < 330) return;
                const dx = p.x - s.x, dy = p.y - s.y;
                const d = Math.hypot(dx, dy) || 1;
                s.body.setVelocity(dx / d * 400, dy / d * 400);
                if (d < 18 || p.dead) s.destroy();
            }
        });
        Sfx.play('special');
        return true;
    },

    // Taş: yakında taş varsa kaldır; elde taş varsa fırlat.
    tas(p) {
        const scene = this.scene;
        if (this.heldRock) {
            if (!this.useEnergy(WEAPONS.tas.cost)) return false;
            this.dropHeld();
            spawnShot(scene, scene.playerShots, p.x, p.y - 36, 'rock', {
                owner: 'player', weapon: 'tas', vx: p.facing * 300, vy: -160, gravity: 900, life: 3000,
                body: [26, 26], pierce: false,
                wall: (s) => { scene.attacks.shatterRock(s.x, s.y, 'player', 'tas'); s.destroy(); },
                onHit: (s) => { scene.attacks.shatterRock(s.x, s.y, 'player', 'tas'); s.destroy(); }
            });
            Sfx.play('special');
            return true;
        }
        // yakındaki taşı bul (yanında ya da ayağının altında)
        const rock = scene.blocks.getChildren().find((b) => b.kind === 'rock' && b.active &&
            Math.abs(b.x - p.x) < TILE * 1.2 && Math.abs(b.y - p.y) < TILE * 1.2);
        if (!rock) { Sfx.play('error'); return false; }
        rock.destroy();
        this.heldRock = applyDisplay(scene.add.image(p.x, p.y - 36, 'rock'), 'rock', { w: 28, h: 28 }).setDepth(11);
        Sfx.play('select');
        return false; // kaldırmak "atış" sayılmaz
    },

    // Şimşek: üç yöne delici ışın.
    elektrik(p) {
        if (this.count('elektrik') > 0 || !this.useEnergy(WEAPONS.elektrik.cost)) return false;
        for (const a of [-0.38, 0, 0.38]) {
            const s = this.shot('bolt', {
                weapon: 'elektrik', pierce: true, life: 1500, body: [22, 10],
                vx: Math.cos(a) * 440 * p.facing, vy: Math.sin(a) * 440
            });
            s.setRotation(p.facing > 0 ? a : Math.PI - a).setFlipX(false);
        }
        Sfx.play('special');
        return true;
    },

    // Buz: tek mermi, vurduğunu dondurur.
    buz(p) {
        if (this.count('buz') >= 2 || !this.useEnergy(WEAPONS.buz.cost)) return false;
        this.shot('ice_shard', { weapon: 'buz', vx: p.facing * 400, life: 1800, body: [18, 10] });
        Sfx.play('special');
        return true;
    },

    // Ateş kalkanı: 4 ateş topu etrafında döner; tekrar basınca ileri fırlar.
    ates(p) {
        const scene = this.scene;
        if (this.shieldOrbs.length) {
            const dir = p.facing;
            for (const o of this.shieldOrbs) {
                o.behavior = null;
                o.shield = false;
                o.wall = 'destroy';
                o.body.setVelocity(dir * 320, (o.y - p.y) * 1.5);
                o.born = scene.time.now;
                o.life = 1600;
                o.offscreenKill = true;
            }
            this.shieldOrbs = [];
            Sfx.play('special');
            return true;
        }
        if (!this.useEnergy(WEAPONS.ates.cost)) return false;
        const t0 = scene.time.now;
        for (let i = 0; i < 4; i++) {
            const orb = spawnShot(scene, scene.playerShots, p.x, p.y, 'fireball', {
                owner: 'player', weapon: 'ates', pierce: true, wall: 'pass', shield: true, life: 6000, offscreenKill: false,
                behavior: (s, time) => {
                    const a = (time - t0) / 1000 * Math.PI * 2 * 0.8 + i * Math.PI / 2;
                    s.body.reset(p.x + Math.cos(a) * 36, p.y + Math.sin(a) * 36);
                    if (p.dead) s.destroy();
                }
            });
            this.shieldOrbs.push(orb);
        }
        Sfx.play('special');
        return true;
    },

    // Işın Köprüsü (gizli güç): önüne 4 sn duran bir platform kurar.
    kopru(p) {
        const scene = this.scene;
        if (scene.bridges?.some((b) => b.active) || !this.useEnergy(WEAPONS.kopru.cost)) return false;
        const x = p.x + p.facing * TILE * 2.2;
        scene.addBridge(x, p.onGround ? p.body.bottom : p.body.bottom + 8, 4000);
        Sfx.play('select');
        return true;
    },

    // Bomba: kavisli atış, yerde fitil, alan hasarı, B blokları ve taşları kırar.
    bomba(p) {
        if (this.count('bomba') >= 1 || !this.useEnergy(WEAPONS.bomba.cost)) return false;
        this.scene.attacks.lobBomb(p, p.x + p.facing * 150, {
            owner: 'player', weapon: 'bomba', damage: 4, radius: 56, flight: 0.6, fuse: 450, breakBlocks: true
        });
        Sfx.play('special');
        return true;
    }
};

