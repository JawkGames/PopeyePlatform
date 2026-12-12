// =====================================================================
//  GİRİŞ NOKTASI — Phaser 4 oyun ayarları.
// =====================================================================
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PHYS, DEBUG_PHYSICS, RS } from './config/game.js';
import { Controls } from './systems/Controls.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { WeaponGetScene } from './scenes/WeaponGetScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { TouchScene } from './scenes/TouchScene.js';
import { BossIntroScene } from './scenes/BossIntroScene.js';
import { Shell } from './systems/Shell.js';

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH * RS,
    height: GAME_HEIGHT * RS,
    backgroundColor: '#000000',
    pixelArt: false,
    antialias: true,
    roundPixels: false,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    input: { activePointers: 4 },
    physics: {
        default: 'arcade',
        arcade: { gravity: { x: 0, y: PHYS.gravity }, debug: DEBUG_PHYSICS }
    },
    scene: [BootScene, TitleScene, StageSelectScene, GameScene, WeaponGetScene,
        BossIntroScene, PauseScene, GameOverScene, EndingScene, TouchScene]
});

Controls.attach(game);
game.events.on(Phaser.Core.Events.PRE_STEP, () => Controls.update());

// Sayfa kabuğu: yükleme ekranı, tam ekran / ses / dil düğmeleri, dikey uyarısı
Shell.attach(game);

// Konsoldan test için
window.__game = game;
