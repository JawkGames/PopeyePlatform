// Duraklatma + silah seçme menüsü. Oyun sahnesinin üstünde açılır.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, ENERGY_MAX } from '../config/game.js';
import { WEAPONS } from '../config/weapons.js';
import { TEXT, weaponName } from '../config/texts.js';
import { WEAPON_ICONS } from '../config/sprites.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard, uiCam, fitImage } from './ui-helpers.js';

export class PauseScene extends Phaser.Scene {
    constructor() { super('Pause'); }

    init(data) { this.from = data.from || 'Game'; }

    create() {
        uiCam(this);
        this.game_ = this.scene.get(this.from);
        this.weapons = this.game_.weapons;
        this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.72);
        text(this, GAME_WIDTH / 2, 24, TEXT.paused, 14, { color: '#ffe060' });

        this.items = [...this.weapons.list.map((id) => ({ kind: 'weapon', id })), { kind: 'resume' }, { kind: 'quit' }];
        this.rows = [];
        const top = 52, h = Math.min(30, 260 / this.items.length);
        this.items.forEach((it, i) => {
            const y = top + i * h + h / 2;
            const row = this.add.rectangle(GAME_WIDTH / 2, y, 340, h - 4, 0x1a1a30).setStrokeStyle(1, 0x404070);
            row.setInteractive().on('pointerdown', () => { this.index = i; this.refresh(); this.choose(); });
            if (it.kind === 'weapon') {
                const w = WEAPONS[it.id];
                const ico = WEAPON_ICONS[it.id];
                if (ico && this.textures.exists(ico)) fitImage(this.add.image(GAME_WIDTH / 2 - 150, y, ico), h - 6, h - 6);
                else this.add.rectangle(GAME_WIDTH / 2 - 150, y, 12, 12, w.color);
                text(this, GAME_WIDTH / 2 - 132, y, weaponName(it.id), 12).setOrigin(0, 0.5);
                if (it.id !== 'buster') {
                    const e = GameState.energy[it.id];
                    this.add.rectangle(GAME_WIDTH / 2 + 30, y, 112, 8, 0x000000).setOrigin(0, 0.5);
                    this.add.rectangle(GAME_WIDTH / 2 + 30, y, 112 * e / ENERGY_MAX, 8, w.color).setOrigin(0, 0.5);
                }
            } else {
                text(this, GAME_WIDTH / 2, y, it.kind === 'resume' ? TEXT.resume : TEXT.quit, 12,
                    { color: it.kind === 'quit' ? '#ff8080' : '#ffffff' });
            }
            this.rows.push(row);
        });
        text(this, GAME_WIDTH / 2, GAME_HEIGHT - 14, `${TEXT.lives} x${GameState.lives}`, 11, { color: '#a0a0c0' });
        this.index = Math.max(0, this.weapons.list.indexOf(this.weapons.current.id));
        this.refresh();
        this.ok = inputGuard(this, 250);
    }

    refresh() {
        this.rows.forEach((r, i) => r.setStrokeStyle(i === this.index ? 2 : 1, i === this.index ? 0xffe060 : 0x404070));
    }

    choose() {
        if (!this.ok()) return;
        const it = this.items[this.index];
        if (it.kind === 'weapon') { this.weapons.select(it.id); this.close(); }
        else if (it.kind === 'resume') this.close();
        else {
            Sfx.play('select');
            this.scene.stop(this.from);
            this.scene.start('StageSelect');
        }
    }

    close() {
        this.scene.resume(this.from);
        this.scene.stop();
    }

    update() {
        const p = Controls.pressed;
        const n = this.items.length;
        if (p.up || p.prev) { this.index = (this.index - 1 + n) % n; this.refresh(); Sfx.play('move'); }
        if (p.down || p.next) { this.index = (this.index + 1) % n; this.refresh(); Sfx.play('move'); }
        if (p.pause && this.ok()) { this.close(); return; }
        if (p.jump || p.shoot) this.choose();
    }
}
