// Açılış: tüm görselleri yükler (ilerleme index.html'deki kapak ekranına gider),
// isimli kareleri kurar, görseli olmayanlar için basit şekilleri üretir.
import Phaser from 'phaser';
import { generatePlaceholders, loadArt, buildArtFrames } from '../systems/Textures.js';
import { GameState } from '../systems/GameState.js';
import { Shell } from '../systems/Shell.js';

export class BootScene extends Phaser.Scene {
    constructor() { super('Boot'); }

    preload() {
        loadArt(this);
        this.load.on('progress', (v) => Shell.progress(v));
        this.load.on('loaderror', (file) => console.warn('Görsel yüklenemedi, şekil kullanılacak:', file.key));
    }

    create() {
        buildArtFrames(this);
        generatePlaceholders(this);
        GameState.load();
        this.scene.launch('Touch');
        this.scene.start('Title');
        Shell.ready();
    }
}
