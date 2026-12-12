// Boss yenilince: yeni silah ekranı.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { BOSSES } from '../config/bosses.js';
import { WEAPONS } from '../config/weapons.js';
import { TEXT, weaponName, bossName } from '../config/texts.js';
import { PLAYER_FORMS } from '../config/sprites.js';
import { poseImage } from '../systems/Textures.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard, uiCam, hex } from './ui-helpers.js';

export class WeaponGetScene extends Phaser.Scene {
    constructor() { super('WeaponGet'); }

    init(data) { this.bossId = data.boss; }

    create() {
        const boss = BOSSES[this.bossId];
        const w = WEAPONS[boss.weapon];
        uiCam(this).setBackgroundColor(0x000010);
        text(this, GAME_WIDTH / 2, 60, TEXT.weaponGet, 22, { color: '#ffe060' });
        // ıspanak parıltısı → yeni kostüm (çizim yoksa eski renk yanıp sönmesi)
        const pose = poseImage(this, GAME_WIDTH / 2, 196, 'pp_act', 'spinach_glow', 96);
        if (pose) {
            this.time.addEvent({ delay: 140, repeat: 12, callback: () => pose.setAlpha(pose.alpha < 1 ? 1 : 0.55) });
            this.time.delayedCall(1900, () => {
                pose.destroy();
                poseImage(this, GAME_WIDTH / 2, 196, PLAYER_FORMS[boss.weapon], 'idle', 96);
            });
        } else {
            const pl = this.add.image(GAME_WIDTH / 2, 160, 'player').setDisplaySize(64, 64);
            this.time.addEvent({
                delay: 120, repeat: 14,
                callback: () => { pl.setTint(pl.tintTopLeft === w.color ? 0xffffff : w.color); }
            });
            this.time.delayedCall(1900, () => pl.setTint(w.color));
        }
        text(this, GAME_WIDTH / 2, 230, weaponName(boss.weapon), 20, { color: hex(w.color) });
        text(this, GAME_WIDTH / 2, 262, `${bossName(this.bossId)} ${TEXT.defeated}`, 12, { color: '#a0a0c0' });
        if (GameState.allBossesDefeated()) {
            text(this, GAME_WIDTH / 2, 290, TEXT.fortressOpen, 13, { color: '#ff80ff' });
        }
        this.hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 26, TEXT.continueHint, 11).setVisible(false);
        this.ok = inputGuard(this, 1800);
        this.time.delayedCall(1800, () => this.hint.setVisible(true));
        this.input.on('pointerdown', () => this.go());
        Sfx.music('weapon_get');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.play('select');
        this.scene.start('StageSelect');
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
