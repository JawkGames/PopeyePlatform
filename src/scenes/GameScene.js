// =====================================================================
//  OYUN SAHNESİ — bir bölümü kurar ve oynatır.
//  Akış: HAZIR → bölüm → boss kapısı → boss odası → boss → silah kazan
// =====================================================================
import Phaser from 'phaser';
import { TILE, GAME_WIDTH, SCREEN_ROWS, ENERGY_MAX, PLAYER, RS, SCORE } from '../config/game.js';
import { BOSSES, DOKTOR } from '../config/bosses.js';
import { ENEMY_DAMAGE } from '../config/weapons.js';
import { TEXT, bossName, t } from '../config/texts.js';
import { STAGE_MUSIC } from '../config/music.js';
import { LEVELS } from '../levels/index.js';
import { T, SOLID_TILES } from '../levels/legend.js';
import { parseLevel } from '../systems/LevelBuilder.js';
import { getTilesetKey, attachArt, applyDisplay, setBodyWorldSize, hasArt } from '../systems/Textures.js';
import { buildTileArt, addBackground, addConveyors } from '../systems/TileArt.js';
import { addStageLook } from '../systems/StageLook.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { Fx } from '../systems/Fx.js';
import { Attacks } from '../systems/Attacks.js';
import { Player } from '../entities/Player.js';
import { ENEMY_TYPES, NO_RESPAWN } from '../entities/Enemy.js';
import { Pickup } from '../entities/Pickup.js';
import { MovingPlatform } from '../entities/MovingPlatform.js';
import { ElectricBeam, FirePillar, RhythmBlocks } from '../entities/Hazards.js';
import '../entities/Guardian.js'; // ENEMY_TYPES.guardian (ara boss) kaydı
import { BLOCK_KINDS, breaksBlock } from '../config/blocks.js';
import { PlayerWeapons } from '../weapons/PlayerWeapons.js';
import { BOSS_CLASSES } from '../bosses/index.js';
import { Hud } from '../ui/Hud.js';
import { FONT } from './ui-helpers.js';

export class GameScene extends Phaser.Scene {
    constructor() { super('Game'); }

    init(data) {
        this.stageId = data.stage || 'kesici';
        this.checkpointIndex = data.checkpoint ?? -1;
    }

    create() {
        const def = this.def = LEVELS[this.stageId];
        const lv = this.lv = parseLevel(def);
        const o = lv.objects;
        this.mapW = lv.cols * TILE;
        this.mapH = lv.rows * TILE;
        this.cameras.main.setBackgroundColor(def.theme.bg);
        this.boss = null;
        this.bossPhase = 0;
        this.doorState = 'idle';
        this.ending = false;
        this.intro = true;

        // ---------------- KARO HARİTASI ----------------
        const map = this.make.tilemap({ data: lv.tiles, tileWidth: TILE, tileHeight: TILE });
        const tileset = map.addTilesetImage('tiles', getTilesetKey(this, def.theme, def.id), TILE, TILE, 0, 0);
        this.layer = map.createLayer(0, tileset, 0, 0);
        this.layer.setCollision(SOLID_TILES);
        // görünen karolar (Gemini çizimleri) + arka plan; çarpışma katmanı görünmez olur
        this.tileArt = buildTileArt(this, lv, def.id);
        if (this.tileArt) this.layer.setVisible(false);
        this.belts = this.tileArt ? addConveyors(this, lv) : null;
        this.bg = addBackground(this, def.id);
        if (this.bg) this.cameras.main.setBackgroundColor(0x000000);
        this.look = this.tileArt ? addStageLook(this, lv, def.id) : null;
        // tek yönlü platformlar ve merdiven tepeleri sadece üstten katı
        this.layer.forEachTile((t) => {
            if (t.index === T.ONEWAY) t.setCollision(false, false, true, false, false);
            else if (t.index === T.LADDER) {
                const above = this.layer.getTileAt(t.x, t.y - 1);
                if (!above || above.index !== T.LADDER) t.setCollision(false, false, true, false, false);
            }
        });
        this.physics.world.setBounds(0, 0, this.mapW, this.mapH, true, true, true, false);

        // ---------------- GRUPLAR ----------------
        this.fx = new Fx(this);
        this.attacks = new Attacks(this);
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.playerShots = this.physics.add.group({ runChildUpdate: true });
        this.enemyShots = this.physics.add.group({ runChildUpdate: true });
        this.pickups = this.physics.add.group({ runChildUpdate: true });
        this.platforms = this.physics.add.group({ allowGravity: false, immovable: true, runChildUpdate: true });
        this.blocks = this.physics.add.staticGroup();
        this.rhythm = this.physics.add.staticGroup();
        this.doors = this.physics.add.staticGroup();
        this.hazards = [];
        this.bridges = [];

        // ---------------- NESNELER ----------------
        for (const c of o.blocks) this.addBlock(c.x, c.y, c.kind);
        if (o.rhythm.length) this.hazards.push(new RhythmBlocks(this, o.rhythm));
        for (const c of o.platforms) { const p = new MovingPlatform(this, c); this.platforms.add(p); p.setup(); }
        for (const b of o.beams) this.hazards.push(new ElectricBeam(this, b));
        for (const c of o.pillars) this.hazards.push(new FirePillar(this, c));
        // kontrol noktası bayrakları (çizim varsa)
        if (hasArt(this, 'checkpoint')) {
            for (const c of o.checkpoints) applyDisplay(this.add.image(c.x * TILE + 16, c.y * TILE + 16, 'checkpoint'), 'checkpoint', { w: 8, h: 32 }).setDepth(3);
        }
        // 1987 kuralı: düşmanlar ekrana girince doğar, ekrandan çıkınca silinir,
        // doğduğu yer ekrandan çıkıp geri gelince yeniden doğar (ara boss, testere hariç).
        this.spawns = [];
        for (const c of o.enemies) {
            if (NO_RESPAWN.has(c.type)) this.spawnEnemy(c);
            else this.spawns.push({ c, x: c.x * TILE + 16, y: c.y * TILE + 16, e: null, armed: true });
        }
        for (const c of o.pickups) {
            const key = `${this.stageId}:${c.x},${c.y}`;
            if (c.type === '1up' && GameState.collected?.has(key)) continue;
            if (c.type === 'kopru' && GameState.secrets.includes('kopru')) continue;
            const p = this.spawnPickup(c.x * TILE + 16, c.y * TILE + 16, c.type, false);
            p.saveKey = key;
        }
        this.door = o.doors[0] || null;
        if (this.door) {
            this.door.parts = [];
            for (let y = this.door.y; y <= this.door.y2; y++) {
                const d = this.doors.create(this.door.x * TILE + 16, y * TILE + 16, 'door');
                d.setDisplaySize(TILE, TILE).refreshBody();
                attachArt(d, 'door', 4);
                this.door.parts.push(d);
            }
        }
        this.setupArena();

        // ---------------- OYUNCU ----------------
        const cp = o.checkpoints[this.checkpointIndex];
        const start = cp || o.player;
        this.player = new Player(this, start.x * TILE + 16, start.y * TILE + 32 - PLAYER.bodyH / 2);
        this.weapons = new PlayerWeapons(this, this.player);
        this.player.updateTint();

        this.setupColliders();

        // ---------------- KAMERA + HUD ----------------
        const cam = this.cameras.main;
        cam.setZoom(RS);
        cam.setBounds(0, 0, this.mapW, this.mapH);
        cam.startFollow(this.player, true, 0.18, 0.18);
        cam.setDeadzone(60, 90);
        this.hud = new Hud(this);
        Sfx.music(STAGE_MUSIC[this.stageId] || 'stage_upbeat');

        // ---------------- GİRİŞ "HAZIR" ----------------
        this.player.locked = true;
        this.player.setVisible(false);
        const ready = this.hud.add(this.add.text(GAME_WIDTH / 2, 150, TEXT.ready, {
            ...FONT, fontSize: '26px', color: '#ffe060', strokeThickness: 5
        }).setOrigin(0.5));
        this.time.addEvent({ delay: 180, repeat: 7, callback: () => ready.setVisible(!ready.visible) });
        this.time.delayedCall(1500, () => {
            ready.destroy();
            this.player.setVisible(true);
            this.player.holdPose('teleport', 260);
            this.fx.pop(this.player.x, this.player.y, 0xffffff);
            this.player.locked = false;
            this.intro = false;
        });

        this.events.once('shutdown', () => { this.events.off('player-shoot'); });
    }

    // =================================================================
    //  KURULUM YARDIMCILARI
    // =================================================================
    addBlock(cx, cy, kind) {
        const k = BLOCK_KINDS[kind] || BLOCK_KINDS.breakable;
        const b = this.blocks.create(cx * TILE + 16, cy * TILE + 16, k.tex);
        b.setDisplaySize(TILE, TILE).refreshBody();
        b.kind = kind;
        b.setDepth(5);
        if (!attachArt(b, k.art, 5) && k.tint) b.setTint(k.color);
        return b;
    }

    /** IŞIN KÖPRÜSÜ: üstünden yürünen geçici platform (top = üst kenar). */
    addBridge(x, top, ms) {
        const b = this.physics.add.image(x, top + 6, 'bridge');
        applyDisplay(b, 'bridge', { w: 96, h: 12 });
        if (!hasArt(this, 'bridge')) b.setTint(0x6ad0ff);
        setBodyWorldSize(b, 96, 12);
        this.platforms.add(b);
        b.body.setAllowGravity(false).setImmovable(true);
        b.body.checkCollision.down = b.body.checkCollision.left = b.body.checkCollision.right = false;
        b.setDepth(6).setAlpha(0.9);
        this.bridges = this.bridges.filter((o) => o.active);
        this.bridges.push(b);
        this.time.delayedCall(ms - 700, () => b.active && this.tweens.add({ targets: b, alpha: 0.3, yoyo: true, repeat: 3, duration: 90 }));
        this.time.delayedCall(ms, () => b.destroy());
        return b;
    }

    /** Boss'un fırlattığı/düşürdüğü taşı ızgaraya oturt. */
    placeRock(x, y) {
        const cx = Math.floor(x / TILE);
        let cy = Math.floor(y / TILE);
        while (cy < this.lv.rows - 1 && !this.isSolidAt(cx * TILE + 16, (cy + 1) * TILE + 16)) cy++;
        const cxw = cx * TILE + 16, cyw = cy * TILE + 16;
        if (this.isSolidAt(cxw, cyw)) return;
        const pb = this.player.body;
        if (Math.abs(pb.center.x - cxw) < 27 && Math.abs(pb.center.y - cyw) < 30) return; // oyuncuyu gömme
        if (this.boss && Math.abs(this.boss.x - cxw) < this.boss.hit.w / 2 + 16 && Math.abs(this.boss.y - cyw) < this.boss.hit.h / 2 + 16) return;
        this.addBlock(cx, cy, 'rock');
    }

    /** Bloğu kır; silahın bir kırılma hâli görseli varsa kısa süre gösterip söndür. */
    breakBlock(b, weapon) {
        if (!b.active) return;
        const k = BLOCK_KINDS[b.kind] || BLOCK_KINDS.breakable;
        const state = weapon && k.by?.[weapon];
        this.fx.pop(b.x, b.y, k.color);
        if (state && hasArt(this, state)) {
            const img = applyDisplay(this.add.image(b.x, b.y, state), state, { w: TILE, h: TILE }).setDepth(5);
            this.tweens.add({ targets: img, alpha: 0, delay: 450, duration: 400, onComplete: () => img.destroy() });
        }
        Sfx.play(weapon === 'bomba' ? 'explode' : 'deflect');
        b.destroy();
    }

    /** Silaha özel bloklar: kesici halatı keser, ateş buzu eritir (mermi delip geçer). */
    shotBreaksBlock(s, b) {
        if (!s.active || !b.active) return;
        this.breakBlock(b, s.weapon);
        if (!s.pierce) s.destroy();
    }

    spawnEnemy(c) {
        const Cls = ENEMY_TYPES[c.type];
        if (!Cls) return null;
        const e = new Cls(this, c.x * TILE + 16, c.y * TILE + 16);
        this.enemies.add(e);
        e.setup();
        if (!e.active) return null; // ör. daha önce yenilmiş ara boss
        // yere otur
        if (e.body.allowGravity) e.y = (c.y + 1) * TILE - e.body.height / 2 - 1;
        return e;
    }

    /** Doğma noktaları: kameraya girince düşmanı doğur, uzaklaşınca sil. */
    updateSpawns() {
        const v = this.cameras.main.worldView, m = 16, far = 160;
        for (const sp of this.spawns) {
            if (sp.e && !sp.e.active) sp.e = null;
            if (sp.e) {
                const e = sp.e;
                if (e.x < v.x - far || e.x > v.right + far || e.y < v.y - far || e.y > v.bottom + far) { e.destroy(); sp.e = null; }
                continue;
            }
            const inView = sp.x > v.x - m && sp.x < v.right + m && sp.y > v.y - m && sp.y < v.bottom + m;
            if (!inView) { sp.armed = true; continue; }
            if (sp.armed) { sp.armed = false; sp.e = this.spawnEnemy(sp.c); }
        }
    }

    /** Ara boss: kamerayı ve oyuncuyu x'ten başlayan tek ekrana kilitle. */
    lockScreen(x) {
        this.cameras.main.setBounds(x, 0, GAME_WIDTH, this.mapH);
        this.physics.world.setBounds(x, 0, GAME_WIDTH, this.mapH, true, true, true, false);
    }

    unlockScreen() {
        this.cameras.main.setBounds(0, 0, this.mapW, this.mapH);
        this.physics.world.setBounds(0, 0, this.mapW, this.mapH, true, true, true, false);
    }

    spawnPickup(x, y, type, temporary) {
        const p = new Pickup(this, x, y, type);
        this.pickups.add(p);
        p.setup(temporary);
        return p;
    }

    setupArena() {
        const o = this.lv.objects;
        if (!o.boss || !this.door) return;
        const bx = o.boss.x;
        let floorRow = o.boss.y + 1;
        while (floorRow < this.lv.rows && !SOLID_TILES.includes(this.lv.tiles[floorRow][bx])) floorRow++;
        const x = (this.door.x + 1) * TILE;
        const bottom = Math.min(this.mapH, (floorRow + 2) * TILE);
        const y = Math.max(0, bottom - SCREEN_ROWS * TILE);
        this.arena = {
            x, y, w: GAME_WIDTH, h: SCREEN_ROWS * TILE,
            right: x + GAME_WIDTH - TILE,
            floorY: floorRow * TILE,
            spawnX: bx * TILE + 16
        };
    }

    setupColliders() {
        const P = this.physics;
        const p = this.player;
        P.add.collider(p, this.layer, null, (pl, tile) => (tile.index === T.LADDER || tile.index === T.ONEWAY) ? !pl.climbing : true);
        P.add.collider(p, this.blocks);
        P.add.collider(p, this.rhythm);
        P.add.collider(p, this.doors, (pl, door) => this.touchDoor(door));
        P.add.collider(p, this.platforms,
            (pl, plat) => { if (pl.body.bottom <= plat.body.top + 6) pl.ridePlatform = plat; },
            (pl, plat) => !pl.climbing && pl.body.velocity.y >= -1 && pl.body.bottom <= plat.body.top + 12);

        const gravOnly = (e) => e.body.allowGravity;
        P.add.collider(this.enemies, this.layer, null, gravOnly);
        P.add.collider(this.enemies, this.blocks, null, gravOnly);
        P.add.collider(this.enemies, this.rhythm, null, gravOnly);
        P.add.overlap(p, this.enemies, (pl, e) => { if (e.harmful) pl.hurt(e.contactDamage, e.x); });

        const shotTile = (s, tile) => s.wall !== 'pass' && tile.index !== T.LADDER && tile.index !== T.ONEWAY;
        P.add.overlap(this.playerShots, this.enemies, (s, e) => this.shotHitsEnemy(s, e));
        P.add.collider(this.playerShots, this.layer, (s, t) => this.shotHitsWall(s, t), shotTile);
        P.add.overlap(this.playerShots, this.blocks, (s, b) => this.shotBreaksBlock(s, b), (s, b) => s.weapon !== 'bomba' && breaksBlock(b.kind, s.weapon));
        P.add.collider(this.playerShots, this.blocks, (s, b) => this.shotHitsBlock(s, b), (s, b) => s.wall !== 'pass' && b.active);
        P.add.collider(this.playerShots, this.doors, (s) => this.shotHitsWall(s), (s) => s.wall !== 'pass');
        P.add.overlap(this.playerShots, this.enemyShots, (a, b) => { if (b.active) { this.fx.pop(b.x, b.y, 0xff9030); b.destroy(); } }, (a) => a.shield);

        P.add.overlap(p, this.enemyShots, (pl, s) => this.enemyShotHitsPlayer(s));
        P.add.collider(this.enemyShots, this.layer, (s, t) => this.shotHitsWall(s, t), shotTile);
        P.add.collider(this.enemyShots, this.blocks, (s) => this.shotHitsWall(s), (s) => s.wall !== 'pass');

        P.add.collider(this.pickups, this.layer);
        P.add.collider(this.pickups, this.blocks);
        P.add.collider(this.pickups, this.rhythm);
        P.add.collider(this.pickups, this.platforms);
        P.add.overlap(p, this.pickups, (pl, k) => this.collect(k));
    }

    // =================================================================
    //  KARO SORGULARI
    // =================================================================
    tileIndexAt(x, y) {
        const t = this.layer.getTileAtWorldXY(x, y, true);
        return t ? t.index : -1;
    }

    blockAt(x, y) {
        return this.blocks.getChildren().find((b) => b.active && Math.abs(b.x - x) < 16 && Math.abs(b.y - y) < 16);
    }

    isSolidAt(x, y) {
        if (x < 0 || x >= this.mapW) return true;
        return SOLID_TILES.includes(this.tileIndexAt(x, y)) || !!this.blockAt(x, y);
    }

    isFloorAt(x, y) {
        const t = this.layer.getTileAtWorldXY(x, y, true);
        return !!(t && t.collideUp);
    }

    // =================================================================
    //  ÇARPIŞMA SONUÇLARI
    // =================================================================
    damageEnemy(e, shot) {
        const dmg = shot.damage ?? ENEMY_DAMAGE[shot.weapon] ?? 1;
        return e.hurt(dmg, shot);
    }

    shotHitsEnemy(s, e) {
        if (!s.active || !e.active) return;
        if (s.pierce && !s.canHit(e, this.time.now)) return;
        if (s.isBomb) { s.onHit(s, e); return; }
        const r = this.damageEnemy(e, s);
        if (s.onHit) s.onHit(s, e);
        else if (!s.pierce || (r === 'deflect' && !s.shield && s.weapon !== 'kesici')) s.destroy();
    }

    bossHitByShot(boss, s) {
        if (!s.active || !boss.active) return;
        if (s.pierce && !s.canHit(boss, this.time.now, 200)) return;
        if (s.isBomb) { s.onHit(s, boss); return; }
        boss.takeHit(s);
        if (s.onHit) s.onHit(s, boss);
        else if (!s.pierce) s.destroy();
    }

    shotHitsWall(s, tile) {
        if (!s.active) return;
        if (typeof s.wall === 'function') s.wall(s, tile);
        else if (s.wall === 'destroy') s.expire();
    }

    shotHitsBlock(s, b) {
        if (!s.active) return;
        this.shotHitsWall(s);
    }

    enemyShotHitsPlayer(s) {
        if (!s.active) return;
        const hurt = this.player.hurt(s.damage ?? 2, s.x, { freeze: s.freeze });
        if (s.onHit) s.onHit(s, this.player);
        else if (hurt && !s.pierce) s.destroy();
    }

    collect(k) {
        if (!k.active) return;
        const d = k.def;
        if (d.hp) this.player.heal(d.hp);
        if (d.energy) {
            let id = this.weapons.current.id;
            if (id === 'buster') {
                const specials = GameState.unlockedWeapons().filter((w) => w !== 'buster');
                id = specials.sort((a, b) => GameState.energy[a] - GameState.energy[b])[0];
            }
            if (id) GameState.energy[id] = Math.min(ENERGY_MAX, GameState.energy[id] + d.energy);
        }
        if (d.secret) {
            if (!GameState.secrets.includes(d.secret)) GameState.secrets.push(d.secret);
            GameState.energy[d.secret] = ENERGY_MAX;
            GameState.addScore(SCORE.secret);
            GameState.save();
            Sfx.play('oneUp');
            this.toast(t('bridgeFound'));
            k.destroy();
            this.hud.refresh();
            return;
        }
        GameState.addScore(d.hp >= 12 || d.energy >= 12 ? SCORE.pickupL : SCORE.pickupS);
        if (d.life) {
            GameState.lives++;
            GameState.collected = GameState.collected || new Set();
            if (k.saveKey) GameState.collected.add(k.saveKey);
            Sfx.play('oneUp');
        } else Sfx.play('pickup');
        k.destroy();
        this.hud.refresh();
    }

    // =================================================================
    //  BOSS KAPISI VE BOSS
    // =================================================================
    touchDoor() {
        if (this.doorState !== 'idle' || this.player.dead) return;
        if (this.player.x > this.door.x * TILE) return; // sadece soldan
        this.doorState = 'walking';
        Sfx.play('door');
        this.setDoorOpen(true);
        this.player.locked = true;
        this.player.autoWalk = 1;
        this.weapons.dropHeld();
        // kamerayı boss odasına kaydır
        const cam = this.cameras.main;
        cam.stopFollow();
        const a = this.arena;
        cam.pan(a.x + a.w / 2, a.y + a.h / 2, 900, 'Sine.easeInOut', true, (c, prog) => {
            if (prog >= 1) {
                cam.setBounds(a.x, a.y, a.w, a.h);
                cam.startFollow(this.player, true, 0.18, 0.18);
            }
        });
        // odada kalan düşmanları/mermileri temizle
        this.enemyShots.clear(true, true);
    }

    closeDoorAndStartBoss() {
        this.doorState = 'closed';
        this.player.autoWalk = 0;
        this.setDoorOpen(false);
        Sfx.play('door');
        this.spawnBoss();
    }

    setDoorOpen(open) {
        for (const d of this.door.parts) {
            d.body.enable = !open;
            if (d.art) d.art.setFrame(open ? 'boss_door_open' : 'boss_door_closed');
            else d.setAlpha(open ? 0.25 : 1);
        }
    }

    /** Ekranın üstünde kısa bilgi yazısı. */
    toast(str) {
        const tx = this.hud.add(this.add.text(GAME_WIDTH / 2, 86, str, { ...FONT, fontSize: '16px', color: '#9fe6ff', strokeThickness: 4 }).setOrigin(0.5));
        this.tweens.add({ targets: tx, y: 70, alpha: 0, delay: 1600, duration: 500, onComplete: () => tx.destroy() });
    }

    bossConfig(phaseIndex) {
        if (this.def.boss === 'doktor') {
            const ph = DOKTOR.phases[phaseIndex];
            return { damageKey: ph.key, name: bossName(ph.key), texture: ph.texture, hp: ph.hp, contactDamage: ph.contactDamage, color: DOKTOR.color, classKey: ph.key };
        }
        const b = BOSSES[this.def.boss];
        return { damageKey: b.id, name: bossName(b.id), texture: b.texture, hp: b.hp, contactDamage: b.contactDamage, color: b.color, classKey: b.id };
    }

    spawnBoss() {
        const cfg = this.bossConfig(this.bossPhase);
        const Cls = BOSS_CLASSES[cfg.classKey];
        const a = this.arena;
        const flying = cfg.classKey === 'doktor2';
        const y = flying ? a.floorY - 140 : a.y + 60;
        const boss = this.boss = new Cls(this, a.spawnX, y, cfg);
        const P = this.physics;
        this.bossColliders = [
            P.add.collider(boss, this.layer),
            P.add.collider(boss, this.blocks),
            P.add.collider(boss, this.doors),
            P.add.overlap(this.player, boss, (pl, b) => { if (b.harmful) pl.hurt(b.contactDamage, b.x); }),
            P.add.overlap(boss, this.playerShots, (b, s) => this.bossHitByShot(b, s))
        ];
        // boss tanıtım şeridi (portre + isim + zayıf noktası)
        this.scene.launch('BossIntro', { boss: this.def.boss, phase: this.bossPhase, name: cfg.name });
        Sfx.music('boss');
        this.player.locked = true;
        const begin = () => {
            this.hud.showBoss(cfg.hp, cfg.color);
            this.hud.fillBoss(cfg.hp, () => {
                this.player.locked = false;
                boss.startFight();
            });
        };
        if (flying) this.time.delayedCall(600, begin);
        else {
            // boss yukarıdan düşer, yere inince çubuk dolar
            const wait = this.time.addEvent({
                delay: 50, loop: true, callback: () => {
                    if (boss.onGround) { wait.remove(); Sfx.play('stomp'); this.time.delayedCall(300, begin); }
                }
            });
        }
    }

    onBossDefeated(boss) {
        this.enemyShots.clear(true, true);
        this.player.locked = true;
        this.player.invulnUntil = this.time.now + 99999;
        // Doktor'un ikinci aşaması
        if (this.def.boss === 'doktor' && this.bossPhase < DOKTOR.phases.length - 1) {
            this.time.delayedCall(1900, () => {
                this.bossColliders.forEach((c) => c.destroy());
                boss.destroy();
                this.bossPhase++;
                this.player.invulnUntil = 0;
                this.hud.hideBoss();
                this.spawnBoss();
            });
            return;
        }
        this.ending = true;
        GameState.addScore(this.def.boss === 'doktor' ? SCORE.final : SCORE.boss);
        Sfx.stopMusic();
        this.time.delayedCall(1200, () => { if (!this.player.dead) this.player.holdPose('victory', 99999); });
        this.time.delayedCall(1600, () => { Sfx.play('victory'); Sfx.music('victory'); });
        this.time.delayedCall(3600, () => {
            if (this.def.boss === 'doktor') {
                GameState.finished = true;
                GameState.save();
                this.scene.start('Ending');
            } else {
                GameState.defeat(this.def.boss);
                GameState.refillEnergy();
                this.scene.start('WeaponGet', { boss: this.def.boss });
            }
        });
    }

    onPlayerDeath() {
        this.weapons.dropHeld();
        this.time.delayedCall(2300, () => {
            GameState.lives--;
            if (GameState.lives < 0) {
                GameState.lives = PLAYER.startLives;
                this.scene.start('GameOver', { stage: this.stageId });
            } else {
                this.scene.restart({ stage: this.stageId, checkpoint: this.checkpointIndex });
            }
        });
    }

    // =================================================================
    //  ANA DÖNGÜ
    // =================================================================
    update(time, delta) {
        const p = this.player;
        const c = Controls;

        if (c.pressed.pause && !this.intro && !p.locked && !p.dead && !this.ending) {
            this.scene.launch('Pause', { from: 'Game' });
            this.scene.pause();
            return;
        }

        if (!p.locked && !p.dead) {
            if (c.pressed.shoot) this.weapons.fire();
            if (c.pressed.prev) this.weapons.cycle(-1);
            if (c.pressed.next) this.weapons.cycle(1);
        }

        p.update(time, delta);
        p.animate(time);
        this.weapons.update();
        if (this.bg) this.bg.follow(this.cameras.main);
        if (this.look) this.look.update(time, delta);
        if (this.belts) this.belts.update(delta);
        if (!this.intro && !this.ending && !p.dead) GameState.playMs += delta;
        this.hud.updateScore();
        if (this.boss && !this.boss.dead) this.boss.update(time, delta);
        for (const h of this.hazards) h.update(time);
        if (!this.intro) this.updateSpawns();

        // kontrol noktası
        const cps = this.lv.objects.checkpoints;
        for (let i = this.checkpointIndex + 1; i < cps.length; i++) {
            if (Math.abs(p.x - (cps[i].x * TILE + 16)) < TILE * 1.5 && Math.abs(p.y - (cps[i].y * TILE + 16)) < TILE * 4) { this.checkpointIndex = i; this.fx.pop(cps[i].x * TILE + 16, cps[i].y * TILE + 16, 0x40ff90); }
        }

        // kapıdan geçiş bitti mi
        if (this.doorState === 'walking' && p.body.left > (this.door.x + 1) * TILE + 12) this.closeDoorAndStartBoss();
    }
}

