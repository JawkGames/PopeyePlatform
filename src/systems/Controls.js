// =====================================================================
//  KONTROLLER — klavye + dokunmatik + gamepad tek yerde birleşir.
//  Oyunun geri kalanı sadece Controls.down.X / Controls.pressed.X okur.
//
//  Klavye:
//    Yön: Ok tuşları veya WASD
//    Zıpla: Space / Z / K
//    Ateş: X / J / Shift
//    Silah değiştir: Q / E  (veya PageUp / PageDown)
//    Duraklat / Silah menüsü: Enter / Esc / P
// =====================================================================

import { RS } from '../config/game.js';

export const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'shoot', 'prev', 'next', 'pause'];

const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
    KeyX: 'shoot', KeyJ: 'shoot', ShiftLeft: 'shoot', ShiftRight: 'shoot',
    KeyQ: 'prev', PageUp: 'prev',
    KeyE: 'next', PageDown: 'next',
    Enter: 'pause', Escape: 'pause', KeyP: 'pause'
};

function blank() {
    const o = {};
    for (const a of ACTIONS) o[a] = false;
    return o;
}

class ControlsImpl {
    constructor() {
        this.down = blank();       // şu an basılı mı
        this.pressed = blank();    // bu karede yeni mi basıldı
        this.released = blank();   // bu karede mi bırakıldı
        this.keys = blank();
        this.touch = blank();
        this.pad = blank();
        this.zones = [];           // dokunmatik bölgeler (TouchScene kaydeder)
        this.game = null;
        this.lastInputWasTouch = false;
    }

    /** main.js tarafından bir kez çağrılır. */
    attach(game) {
        this.game = game;
        window.addEventListener('keydown', (e) => {
            const a = KEYMAP[e.code];
            if (a) {
                this.keys[a] = true;
                this.lastInputWasTouch = false;
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', (e) => {
            const a = KEYMAP[e.code];
            if (a) { this.keys[a] = false; e.preventDefault(); }
        });
        window.addEventListener('blur', () => { this.keys = blank(); });
    }

    /** Dokunmatik bölgeleri ayarla. zone: {action, x, y, r} veya {type:'dpad', x, y, r} */
    setZones(zones) { this.zones = zones; }

    _readTouch() {
        const t = blank();
        if (!this.game || !this.zones.length) return t;
        const pointers = this.game.input.pointers || [];
        for (const p of pointers) {
            if (!p || !p.isDown) continue;
            for (const z of this.zones) {
                // dokunuş tuval pikseli (RS kat), bölgeler 640x360 biriminde
                const dx = p.x / RS - z.x;
                const dy = p.y / RS - z.y;
                const dist = Math.hypot(dx, dy);
                if (z.type === 'dpad') {
                    // d-pad: merkezden açıya göre 8 yön. Biraz geniş alan = parmak kayınca kopmasın.
                    if (dist > z.r * 1.7 || dist < z.r * 0.18) continue;
                    const ang = Math.atan2(dy, dx); // sağ = 0
                    const deg = (ang * 180 / Math.PI + 360) % 360;
                    if (deg > 292.5 || deg < 67.5) t.right = true;
                    if (deg > 112.5 && deg < 247.5) t.left = true;
                    if (deg > 22.5 && deg < 157.5) t.down = true;
                    if (deg > 202.5 && deg < 337.5) t.up = true;
                    this.lastInputWasTouch = true;
                } else if (dist <= z.r * 1.25) {
                    t[z.action] = true;
                    this.lastInputWasTouch = true;
                }
            }
        }
        return t;
    }

    _readPad() {
        const t = blank();
        if (!navigator.getGamepads) return t;
        const pads = navigator.getGamepads();
        for (const gp of pads) {
            if (!gp) continue;
            const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
            const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
            t.left ||= b(14) || ax < -0.5;
            t.right ||= b(15) || ax > 0.5;
            t.up ||= b(12) || ay < -0.5;
            t.down ||= b(13) || ay > 0.5;
            t.jump ||= b(0);
            t.shoot ||= b(2) || b(1);
            t.prev ||= b(4);
            t.next ||= b(5);
            t.pause ||= b(9);
        }
        return t;
    }

    /** Her karede oyun döngüsünün başında bir kez çağrılır (main.js). */
    update() {
        this.touch = this._readTouch();
        this.pad = this._readPad();
        for (const a of ACTIONS) {
            const now = this.keys[a] || this.touch[a] || this.pad[a];
            const was = this.down[a];
            this.pressed[a] = now && !was;
            this.released[a] = !now && was;
            this.down[a] = now;
        }
    }

    /** Menülerde "onay" (zıpla, ateş veya enter). */
    confirmPressed() {
        return this.pressed.jump || this.pressed.shoot || this.pressed.pause;
    }

    /** Test / otomasyon için tuşu programla bas-bırak. */
    setVirtual(action, value) { this.keys[action] = value; }
}

export const Controls = new ControlsImpl();
