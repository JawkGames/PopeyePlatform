// =====================================================================
//  EFEKTLER — patlama, ölüm halkası, küçük parıltılar, ekran sarsıntısı.
//  Hepsi geçici görsel; oyun mantığını etkilemez.
// =====================================================================
import { hasArt, applyDisplay } from './Textures.js';
import { BOOM_FRAMES } from '../config/sprites.js';

export class Fx {
    constructor(scene) { this.scene = scene; this.boomArt = hasArt(scene, 'explosion'); }

    explosion(x, y, radius = 32, color = 0xffd040) {
        if (this.boomArt) {
            // çizimli patlama: 3 kare, büyüyerek söner (renk boyaması yok)
            const s = applyDisplay(this.scene.add.image(x, y, 'explosion'), 'explosion').setDepth(20);
            const k = radius * 2 / 64;
            const base = s.scaleX;
            s.setScale(base * k * 0.45);
            this.scene.tweens.add({
                targets: s, scale: base * k, duration: 330, ease: 'Quad.easeOut',
                onUpdate: (tw) => { s.setFrame(BOOM_FRAMES[Math.min(2, Math.floor(tw.progress * 3))]); s.setAlpha(1 - Math.max(0, tw.progress - 0.6) * 2.5); },
                onComplete: () => s.destroy()
            });
            return;
        }
        const s = this.scene.add.image(x, y, 'explosion').setDepth(20).setTint(color);
        s.setDisplaySize(radius * 0.6, radius * 0.6);
        this.scene.tweens.add({
            targets: s, displayWidth: radius * 2, displayHeight: radius * 2, alpha: 0,
            duration: 320, ease: 'Quad.easeOut', onComplete: () => s.destroy()
        });
    }

    pop(x, y, color = 0xffffff) {
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6;
            const s = this.scene.add.image(x, y, 'spark').setDepth(20).setTint(color);
            this.scene.tweens.add({
                targets: s, x: x + Math.cos(a) * 22, y: y + Math.sin(a) * 22, alpha: 0,
                duration: 260, onComplete: () => s.destroy()
            });
        }
    }

    /** Klasik "parçalara ayrılma": iki halka halinde dışa doğru uçan parçacıklar. */
    deathBurst(x, y, color = 0xffffff, big = false) {
        const rings = big ? 3 : 2;
        for (let r = 0; r < rings; r++) {
            const n = 8;
            for (let i = 0; i < n; i++) {
                const a = (Math.PI * 2 * i) / n + r * 0.4;
                const s = this.scene.add.image(x, y, 'spark').setDepth(25).setTint(color);
                s.setScale(big ? 2.2 : 1.6);
                const dist = (big ? 340 : 260) * (r + 1) / rings;
                this.scene.tweens.add({
                    targets: s, x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist,
                    duration: 1300, onComplete: () => s.destroy()
                });
            }
        }
    }

    shake(ms = 250, intensity = 0.008) { this.scene.cameras.main.shake(ms, intensity); }

    flash(ms = 120) { this.scene.cameras.main.flash(ms, 255, 255, 255); }
}
