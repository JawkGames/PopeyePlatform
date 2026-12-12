// =====================================================================
//  HUD — can çubuğu, silah enerjisi, boss çubuğu, silah ikonu/adı, can, puan.
//  Kameraya sabit kapta (ui-helpers hudLayer), 640x360 ekran koordinatı.
// =====================================================================
import { PLAYER, ENERGY_MAX, GAME_WIDTH } from '../config/game.js';
import { WEAPON_ICONS } from '../config/sprites.js';
import { weaponName, t } from '../config/texts.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { FONT, hudLayer } from '../scenes/ui-helpers.js';

const SEG = 3;              // her çentik yüksekliği (2px dolu + 1px boşluk)
const BOSS_BAR = { x: GAME_WIDTH - 24, y: 56 };   // sağ üst düğmelerin altında

export class Hud {
    constructor(scene) {
        this.scene = scene;
        this.layer = hudLayer(scene, 100);
        this.g = scene.add.graphics();
        this.icon = scene.add.image(52, 22, WEAPON_ICONS.buster).setVisible(false);
        this.label = scene.add.text(46, 12, '', { ...FONT, fontSize: '11px' });
        this.scoreText = scene.add.text(GAME_WIDTH / 2, 8, '', { ...FONT, fontSize: '12px' }).setOrigin(0.5, 0);
        this.layer.add([this.g, this.icon, this.label, this.scoreText]);
        this.bossVisible = false;
        this.bossHp = 0;
        this.bossMax = 28;
        this.bossColor = 0xff4040;
        this.lastScore = -1;
        this.refresh();
    }

    /** Ekrana sabit başka bir nesne ekle (HAZIR yazısı vb.). */
    add(obj) { this.layer.add(obj); return obj; }

    bar(x, y, value, max, color) {
        const g = this.g;
        const h = max * SEG + 2;
        g.fillStyle(0x000000, 0.85).fillRect(x - 1, y - 1, 10, h + 2);
        for (let i = 0; i < max; i++) {
            const yy = y + h - 2 - (i + 1) * SEG + 1;
            g.fillStyle(i < value ? color : 0x303030, 1).fillRect(x + 1, yy, 6, 2);
        }
    }

    refresh() {
        const s = this.scene;
        const g = this.g;
        g.clear();
        const hp = s.player ? s.player.hp : PLAYER.maxHp;
        this.bar(14, 12, hp, PLAYER.maxHp, 0xfff0a0);
        const w = s.weapons?.current;
        const special = w && w.id !== 'buster';
        if (special) this.bar(28, 12, GameState.energy[w.id], ENERGY_MAX, w.color);
        if (this.bossVisible) this.bar(BOSS_BAR.x, BOSS_BAR.y, this.bossHp, this.bossMax, this.bossColor);
        const x = special ? 44 : 30;
        const key = w ? WEAPON_ICONS[w.id] : null;
        const hasIcon = key && s.textures.exists(key);
        if (hasIcon) {
            this.icon.setTexture(key).setVisible(true);
            this.icon.setScale(20 / this.icon.height).setPosition(x + 10, 22);
        } else this.icon.setVisible(false);
        this.label.setPosition(hasIcon ? x + 24 : x, 12);
        this.label.setText(`${w ? weaponName(w.id) : ''}\n${t('lives')} x${Math.max(0, GameState.lives)}`);
        this.updateScore();
    }

    updateScore() {
        if (GameState.score === this.lastScore) return;
        this.lastScore = GameState.score;
        this.scoreText.setText(`${t('score')} ${String(GameState.score).padStart(7, '0')}`);
    }

    showBoss(max, color) {
        this.bossVisible = true;
        this.bossMax = max;
        this.bossHp = 0;
        this.bossColor = color ?? 0xff4040;
        this.refresh();
    }

    /** Klasik boss girişi: çubuk tek tek dolar. */
    fillBoss(target, onDone) {
        this.bossHp = 0;
        const ev = this.scene.time.addEvent({
            delay: 40, repeat: target - 1, callback: () => {
                this.bossHp++;
                Sfx.play('bossFill');
                this.refresh();
                if (this.bossHp >= target) { ev.remove(); onDone && onDone(); }
            }
        });
    }

    setBossHp(hp, max) { this.bossHp = hp; this.bossMax = max; this.refresh(); }

    hideBoss() { this.bossVisible = false; this.refresh(); }
}
