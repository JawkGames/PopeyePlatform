// Boss tanıtım şeridi: portre + isim + zayıf noktası (silah ikonu). Oyunun üstünde kısa süre görünür.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.js';
import { STAGE_ART, WEAPON_ICONS } from '../config/sprites.js';
import { BOSS_DAMAGE } from '../config/weapons.js';
import { DOKTOR } from '../config/bosses.js';
import { t, weaponName } from '../config/texts.js';
import { text, uiCam, fitImage } from './ui-helpers.js';

const SHOW_MS = 1800;

/** Hedefe en çok hasar veren silah (buster hariç). */
function weakWeapon(target) {
    let best = null, dmg = 1;
    for (const [w, tab] of Object.entries(BOSS_DAMAGE)) {
        if (w !== 'buster' && (tab[target] || 0) > dmg) { dmg = tab[target]; best = w; }
    }
    return best;
}

export class BossIntroScene extends Phaser.Scene {
    constructor() { super('BossIntro'); }

    init(data) { this.data_ = data; }

    create() {
        uiCam(this);
        const { boss, phase = 0, name } = this.data_;
        const target = boss === 'doktor' ? DOKTOR.phases[phase].key : boss;
        const art = STAGE_ART[boss];
        const cy = GAME_HEIGHT / 2 - 20;
        const root = this.add.container(0, 0);

        root.add(this.add.rectangle(GAME_WIDTH / 2, cy, GAME_WIDTH, 104, 0x000000, 0.78));
        root.add(this.add.rectangle(GAME_WIDTH / 2, cy - 52, GAME_WIDTH, 3, 0xffe060));
        root.add(this.add.rectangle(GAME_WIDTH / 2, cy + 52, GAME_WIDTH, 3, 0xffe060));
        if (art && this.textures.exists(art.portrait)) {
            root.add(fitImage(this.add.image(120, cy, art.portrait), 96, 96));
        }
        root.add(text(this, 190, cy - 18, name, 22, { color: '#ffe060', strokeThickness: 5 }).setOrigin(0, 0.5));
        const weak = weakWeapon(target);
        if (weak) {
            root.add(text(this, 190, cy + 18, t('bossIntroSub') + ':', 12, { color: '#a0a0c0' }).setOrigin(0, 0.5));
            const ico = WEAPON_ICONS[weak];
            let x = 300;
            if (ico && this.textures.exists(ico)) { root.add(fitImage(this.add.image(x + 12, cy + 18, ico), 26, 26)); x += 30; }
            root.add(text(this, x, cy + 18, weaponName(weak), 13, { color: '#9fe6ff' }).setOrigin(0, 0.5));
        }

        root.x = -GAME_WIDTH;
        this.tweens.add({ targets: root, x: 0, duration: 260, ease: 'Back.easeOut' });
        this.time.delayedCall(SHOW_MS, () => {
            this.tweens.add({ targets: root, x: GAME_WIDTH, alpha: 0, duration: 240, ease: 'Sine.easeIn', onComplete: () => this.scene.stop() });
        });
    }
}
