// Bölüm seçimi: 3x3 ızgara, ortada oyuncu. 6 boss yenilince orta kutu DOKTOR olur.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { BOSSES, BOSS_ORDER } from '../config/bosses.js';
import { TEXT, bossName } from '../config/texts.js';
import { STAGE_ART } from '../config/sprites.js';
import { poseImage } from '../systems/Textures.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard, uiCam, fitImage } from './ui-helpers.js';

const CELL_W = 160, CELL_H = 100, BOX_W = 146, BOX_H = 88;

export class StageSelectScene extends Phaser.Scene {
    constructor() { super('StageSelect'); }

    create() {
        uiCam(this).setBackgroundColor(0x0a0a1a);
        Sfx.music('select');
        text(this, GAME_WIDTH / 2, 14, TEXT.stageSelect, 14, { color: '#ffe060' });
        this.slots = new Array(9).fill(null);
        for (const id of BOSS_ORDER) this.slots[BOSSES[id].selectSlot] = id;
        this.slots[4] = 'doktor';
        this.ok = inputGuard(this);

        this.cells = [];
        for (let i = 0; i < 9; i++) {
            const cx = GAME_WIDTH / 2 + ((i % 3) - 1) * CELL_W;
            const cy = 34 + CELL_H / 2 + Math.floor(i / 3) * CELL_H;
            const id = this.slots[i];
            const box = this.add.rectangle(cx, cy, BOX_W, BOX_H, 0x14142a).setStrokeStyle(2, 0x3a3a60);
            this.cells.push({ cx, cy, box });
            if (!id) continue;
            box.setInteractive().on('pointerdown', () => { this.cursor = i; this.updateCursor(); this.choose(); });
            if (id === 'doktor') {
                if (GameState.allBossesDefeated()) {
                    this.portrait(id, cx, cy - 8) || this.add.image(cx, cy - 10, 'boss_doktor2').setDisplaySize(44, 44);
                    text(this, cx, cy + 32, bossName('doktor'), 11);
                } else {
                    poseImage(this, cx, cy + 20, 'pp_classic', 'idle', 52) || this.add.image(cx, cy - 8, 'player').setDisplaySize(36, 36);
                    text(this, cx, cy + 32, TEXT.doktorLocked, 9, { color: '#8080a0' });
                }
                continue;
            }
            const b = BOSSES[id];
            let img = this.portrait(id, cx, cy - 8);
            if (!img) {
                img = this.add.image(cx, cy - 10, b.texture);
                img.setDisplaySize(44, 44 * img.height / img.width);
            }
            text(this, cx, cy + 32, bossName(id), 10, { wordWrap: { width: BOX_W - 8 }, align: 'center' });
            if (GameState.isDefeated(id)) {
                img.setAlpha(0.35);
                text(this, cx + 46, cy - 26, '✓', 18, { color: '#60ff80' });
            }
        }
        this.cursorRect = this.add.rectangle(0, 0, BOX_W + 6, BOX_H + 6).setStrokeStyle(3, 0xffe060);
        this.cursor = BOSSES[BOSS_ORDER.find((id) => !GameState.isDefeated(id)) || BOSS_ORDER[0]].selectSlot;
        if (GameState.allBossesDefeated()) this.cursor = 4;
        this.updateCursor();

        // kaydı sil
        this.resetText = text(this, GAME_WIDTH - 50, GAME_HEIGHT - 10, TEXT.resetSave, 9, { color: '#806070' })
            .setInteractive().on('pointerdown', () => this.askReset());
    }

    askReset() {
        if (this.resetArmed) {
            GameState.reset();
            this.scene.restart();
            return;
        }
        this.resetArmed = true;
        this.resetText.setText(TEXT.resetConfirm).setColor('#ff6060');
        this.time.delayedCall(2500, () => { this.resetArmed = false; this.resetText.setText(TEXT.resetSave).setColor('#806070'); });
    }

    /** Bölümün portresi (Gemini çizimi); yoksa null. */
    portrait(id, x, y) {
        const key = STAGE_ART[id] && STAGE_ART[id].portrait;
        if (!key || !this.textures.exists(key)) return null;
        return fitImage(this.add.image(x, y, key), 66, 66);
    }

    updateCursor() {
        const c = this.cells[this.cursor];
        this.cursorRect.setPosition(c.cx, c.cy);
    }

    move(dx, dy) {
        let col = this.cursor % 3, row = Math.floor(this.cursor / 3);
        for (let tries = 0; tries < 3; tries++) {
            col = (col + dx + 3) % 3;
            row = (row + dy + 3) % 3;
            if (this.slots[row * 3 + col]) break;
        }
        if (this.slots[row * 3 + col]) {
            this.cursor = row * 3 + col;
            this.updateCursor();
            Sfx.play('move');
        }
    }

    choose() {
        if (!this.ok() || this.leaving) return;
        const id = this.slots[this.cursor];
        if (!id) return;
        if (id === 'doktor' && !GameState.allBossesDefeated()) { Sfx.play('error'); return; }
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        GameState.refillEnergy();
        this.cameras.main.flash(200, 255, 255, 255);
        this.time.delayedCall(250, () => this.scene.start('Game', { stage: id }));
    }

    update() {
        const p = Controls.pressed;
        if (p.left) this.move(-1, 0);
        if (p.right) this.move(1, 0);
        if (p.up) this.move(0, -1);
        if (p.down) this.move(0, 1);
        if (Controls.confirmPressed()) this.choose();
    }
}
