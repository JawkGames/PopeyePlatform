// Menü sahneleri için küçük yardımcılar.
import { RS, GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';

export const FONT = { fontFamily: '"Trebuchet MS", Verdana, sans-serif', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 3, resolution: RS };

export function text(scene, x, y, str, size = 14, extra = {}) {
    return scene.add.text(x, y, str, { ...FONT, fontSize: size + 'px', ...extra }).setOrigin(0.5);
}

/** Menü sahnesi kamerası: 640x360 koordinatla çalış, 2 kat çözünürlükte çiz. */
export function uiCam(scene) {
    return scene.cameras.main.setOrigin(0, 0).setZoom(RS);
}

/**
 * Oyun sahnesinde kameraya sabit arayüz kabı (kamera ortadan yakınlaştığı için kayık başlar).
 * İçine eklenen her şey 640x360 ekran koordinatıyla yerleşir.
 */
export function hudLayer(scene, depth = 100) {
    return scene.add.container(GAME_WIDTH * (RS - 1) / 2, GAME_HEIGHT * (RS - 1) / 2).setScrollFactor(0).setDepth(depth);
}

/** Görseli verilen kutuya sığdır (oran korunur). */
export function fitImage(img, w, h) {
    const s = Math.min(w / img.width, h / img.height);
    return img.setScale(s);
}

/** Sahne açıldıktan kısa süre sonra girişi kabul et (önceki sahnedeki basış taşmasın). */
export function inputGuard(scene, ms = 450) {
    const t = scene.time.now + ms;
    return () => scene.time.now > t;
}

export function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }
