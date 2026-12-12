import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { text, inputGuard, uiCam } from './ui-helpers.js';

export class GameOverScene extends Phaser.Scene {
    constructor() { super('GameOver'); }

    init(data) { this.stage = data.stage; }

    create() {
        uiCam(this).setBackgroundColor(0x100000);
        Sfx.stopMusic();
        text(this, GAME_WIDTH / 2, 110, TEXT.gameOver, 30, { color: '#ff5050', strokeThickness: 5 });
        this.options = [
            { label: TEXT.retry, action: () => { GameState.refillEnergy(); this.scene.start('Game', { stage: this.stage }); } },
            { label: TEXT.stageMenu, action: () => this.scene.start('StageSelect') }
        ];
        if (!this.stage) this.options.shift();
        this.labels = this.options.map((o, i) => text(this, GAME_WIDTH / 2, 200 + i * 40, o.label, 16)
            .setInteractive().on('pointerdown', () => { this.index = i; this.choose(); }));
        this.index = 0;
        this.refresh();
        this.ok = inputGuard(this, 900);
    }

    refresh() { this.labels.forEach((l, i) => l.setColor(i === this.index ? '#ffe060' : '#808080')); }

    choose() {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.play('select');
        this.options[this.index].action();
    }

    update() {
        const p = Controls.pressed;
        if (p.up || p.down) { this.index = (this.index + 1) % this.options.length; this.refresh(); Sfx.play('move'); }
        if (Controls.confirmPressed()) this.choose();
    }
}
