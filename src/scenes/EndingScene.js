// DR. KABASAKAL yenilince oyun biter: son ekranı (puan + süre).
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { BOSSES, BOSS_ORDER } from '../config/bosses.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { poseImage } from '../systems/Textures.js';
import { text, inputGuard, uiCam } from './ui-helpers.js';

function clock(ms) {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return (h ? h + ':' + p(m) : m) + ':' + p(sec);
}

export class EndingScene extends Phaser.Scene {
    constructor() { super('Ending'); }

    create() {
        uiCam(this).setBackgroundColor(0x02020a);
        if (this.textures.exists('bg_victory')) {
            const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_victory');
            bg.setScale(Math.max(GAME_WIDTH / bg.width, GAME_HEIGHT / bg.height)).setAlpha(0.75);
        } else {
            for (let i = 0; i < 60; i++) {
                const s = this.add.rectangle(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT, 2, 2, 0xffffff, Math.random());
                this.tweens.add({ targets: s, alpha: 0.1, yoyo: true, repeat: -1, duration: 400 + Math.random() * 1200 });
            }
        }
        text(this, GAME_WIDTH / 2, 44, TEXT.endingTitle, 30, { color: '#ffe060', strokeThickness: 5 });
        TEXT.endingLines.forEach((line, i) => {
            const t = text(this, GAME_WIDTH / 2, 96 + i * 22, line, 13).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 1, delay: 700 + i * 700, duration: 500 });
        });
        const stats = TEXT.endingStats.replace('{s}', GameState.score).replace('{t}', clock(GameState.playMs || 0));
        const st = text(this, GAME_WIDTH / 2, 96 + TEXT.endingLines.length * 22 + 10, stats, 14, { color: '#9fe6ff' }).setAlpha(0);
        this.tweens.add({ targets: st, alpha: 1, delay: 700 + TEXT.endingLines.length * 700, duration: 500 });

        // Popeye zafer pozu, teslim olan DR. KABASAKAL (çizim yoksa eski kareler)
        const y = 300;
        const hero = poseImage(this, GAME_WIDTH / 2 - 60, y, 'pp_act', 'victory', 80);
        const dr = poseImage(this, GAME_WIDTH / 2 + 80, y, 'bs_dr', 'surrender', 70);
        if (!hero) this.add.image(GAME_WIDTH / 2, y - 16, 'player').setDisplaySize(32, 32);
        if (!dr) {
            BOSS_ORDER.forEach((id, i) => {
                const x = 90 + i * 92 + (i >= 3 ? 44 : 0);
                const img = this.add.image(x, y - 12, BOSSES[id].texture);
                img.setDisplaySize(26, 26 * img.height / img.width).setAlpha(0.6);
            });
        } else dr.setFlipX(true);
        this.hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 18, TEXT.endingHint, 11).setVisible(false);
        const wait = 700 + (TEXT.endingLines.length + 1) * 700;
        this.ok = inputGuard(this, wait);
        this.time.delayedCall(wait, () => this.hint.setVisible(true));
        this.input.on('pointerdown', () => this.go());
        Sfx.music('victory');
    }

    go() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        this.scene.start('Title');
    }

    update() { if (Controls.confirmPressed()) this.go(); }
}
