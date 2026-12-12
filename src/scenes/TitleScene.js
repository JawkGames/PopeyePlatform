import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { TEXT } from '../config/texts.js';
import { Controls } from '../systems/Controls.js';
import { Sfx } from '../systems/Sfx.js';
import { isApp } from '../systems/Shell.js';
import { text, inputGuard, uiCam } from './ui-helpers.js';

export class TitleScene extends Phaser.Scene {
    constructor() { super('Title'); }

    create() {
        uiCam(this).setBackgroundColor(0x05060c);
        if (this.textures.exists('cover')) {
            const c = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'cover');
            c.setScale(Math.max(GAME_WIDTH / c.width, GAME_HEIGHT / c.height));
            this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 40, GAME_WIDTH, 80, 0x000000, 0.45);
        } else {
            text(this, GAME_WIDTH / 2, 90, TEXT.title, 34, { strokeThickness: 6, color: '#ffe060' });
            text(this, GAME_WIDTH / 2, 128, TEXT.subtitle, 12, { color: '#a0a0c0' });
        }
        const hint = text(this, GAME_WIDTH / 2, GAME_HEIGHT - 34, TEXT.pressStart, 16, { strokeThickness: 4 });
        this.time.addEvent({ delay: 500, loop: true, callback: () => hint.setVisible(!hint.visible) });
        this.ok = inputGuard(this, 300);
        this.input.on('pointerdown', (p) => this.go(p.wasTouch));
        Sfx.music('menu');
    }

    go(touch) {
        if (!this.ok() || this.leaving) return;
        this.leaving = true;
        Sfx.unlock();
        Sfx.play('select');
        // dokunmatik tarayıcıda ilk dokunuşta tam ekran (uygulamada zaten tam ekran)
        if (touch && !isApp() && !this.scale.isFullscreen) {
            try { this.scale.startFullscreen(); } catch (e) { /* desteklenmiyor */ }
        }
        this.scene.start('StageSelect');
    }

    update() {
        if (Controls.confirmPressed()) this.go(false);
    }
}
