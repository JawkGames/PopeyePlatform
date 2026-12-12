// =====================================================================
//  DOKUNMATİK TUŞLAR — her zaman en üstte çalışan küçük bir sahne.
//  Sol alt: yön tuşu (d-pad). Sağ alt: ATEŞ ve ZIPLA. Üstte: silah
//  değiştir (◀ ▶) ve duraklat (II). Konumları aşağıdaki LAYOUT'tan değiştir.
//  Çoklu dokunma desteklenir (koşarken zıpla + ateş et).
// =====================================================================
import Phaser from 'phaser';
import { TOUCH } from '../config/game.js';
import { Controls } from '../systems/Controls.js';
import { text, uiCam, fitImage } from './ui-helpers.js';

export const LAYOUT = {
    dpad:  { x: 78,  y: 282, r: 46 },
    shoot: { x: 532, y: 304, r: 30, label: '●', img: 'ui_btn_fire' },
    jump:  { x: 600, y: 248, r: 30, label: '▲', img: 'ui_btn_jump' },
    prev:  { x: 474, y: 232, r: 17, label: '◀' },
    next:  { x: 526, y: 232, r: 17, label: '▶' },
    pause: { x: 320, y: 20,  r: 15, label: 'II' }
};

// Sadece oyun sırasında gösterilen tuşlar
const GAME_ONLY = ['dpad', 'shoot', 'jump', 'prev', 'next', 'pause'];

export class TouchScene extends Phaser.Scene {
    constructor() { super('Touch'); }

    create() {
        uiCam(this);
        const touchDevice = this.sys.game.device.input.touch || navigator.maxTouchPoints > 0;
        this.enabled = TOUCH.show === true || (TOUCH.show === 'auto' && touchDevice);
        this.input.on('pointerdown', (p) => { if (p.wasTouch && TOUCH.show === 'auto') this.enabled = true; });

        this.parts = {};
        const a = TOUCH.alpha;
        const d = LAYOUT.dpad;
        const dpad = this.add.container(d.x, d.y);
        // Gemini tuş çizimleri varsa onları kullan, yoksa basit şekiller
        const dImg = this.textures.exists('ui_dpad');
        if (dImg) dpad.add(fitImage(this.add.image(0, 0, 'ui_dpad'), d.r * 2.2, d.r * 2.2).setAlpha(Math.min(1, a * 2)));
        else dpad.add(this.add.circle(0, 0, d.r, 0xffffff, a * 0.5).setStrokeStyle(2, 0xffffff, a));
        this.dirs = {};
        for (const [dir, ang] of [['right', 0], ['down', 90], ['left', 180], ['up', 270]]) {
            const rad = Phaser.Math.DegToRad(ang);
            const tri = this.add.triangle(Math.cos(rad) * d.r * 0.6, Math.sin(rad) * d.r * 0.6,
                0, -9, 0, 9, 14, 0, 0xffffff, a * 1.6).setAngle(ang);
            if (dImg) tri.setFillStyle(0xffe060, 0.9).setVisible(false);
            dpad.add(tri);
            this.dirs[dir] = tri;
        }
        this.parts.dpad = dpad;

        for (const key of ['shoot', 'jump', 'prev', 'next', 'pause']) {
            const z = LAYOUT[key];
            const c = this.add.container(z.x, z.y);
            if (z.img && this.textures.exists(z.img)) {
                c.add(fitImage(this.add.image(0, 0, z.img), z.r * 2.3, z.r * 2.3).setAlpha(Math.min(1, a * 2)));
            } else {
                c.add(this.add.circle(0, 0, z.r, 0xffffff, a * 0.6).setStrokeStyle(2, 0xffffff, a * 1.5));
                c.add(text(this, 0, 0, z.label, z.r > 20 ? 11 : 10, { strokeThickness: 2 }).setAlpha(0.85));
            }
            this.parts[key] = c;
        }

        Controls.setZones([
            { type: 'dpad', ...LAYOUT.dpad },
            ...['shoot', 'jump', 'prev', 'next', 'pause'].map((k) => ({ action: k, ...LAYOUT[k] }))
        ]);
        this.zonesOn = true;
    }

    update() {
        const game = this.scene.get('Game');
        const inGame = game && this.scene.isActive('Game');
        const show = this.enabled && inGame;
        for (const k of GAME_ONLY) this.parts[k].setVisible(show);
        // Menülerde dokunma bölgeleri kapalı (menü butonlarına basınca ateş/zıplama tetiklenmesin)
        if (show !== this.zonesOn) {
            Controls.setZones(show ? [
                { type: 'dpad', ...LAYOUT.dpad },
                ...['shoot', 'jump', 'prev', 'next', 'pause'].map((k) => ({ action: k, ...LAYOUT[k] }))
            ] : []);
            this.zonesOn = show;
        }
        if (!show) return;
        const t = Controls.touch;
        for (const dir of ['left', 'right', 'up', 'down']) {
            const tri = this.dirs[dir];
            tri.setScale(t[dir] ? 1.35 : 1);
            if (tri.fillColor === 0xffe060) tri.setVisible(!!t[dir]);
        }
        for (const k of ['shoot', 'jump', 'prev', 'next', 'pause']) this.parts[k].setScale(t[k] ? 0.88 : 1);
        this.scene.bringToTop();
    }
}
