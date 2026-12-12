// =====================================================================
//  SAYFA KABUĞU (index.html'deki DOM öğeleri)
//   - Yükleme ekranı: kapak siyah-beyaz başlar, yükleme ilerledikçe
//     soldan sağa renklenir; bitince doğrudan ana sayfa açılır.
//   - Sağ üst: dil (açılır liste), ses (3 durum), tam ekran (sadece tarayıcıda).
//   - Telefon dikey tutulursa "yan çevir" uyarısı.
// =====================================================================
import { LANGS, getLang, setLang, t } from '../config/texts.js';
import { Sfx } from './Sfx.js';

const $ = (id) => document.getElementById(id);

/** Uygulama olarak mı çalışıyor (Capacitor / ana ekrana eklenmiş)? Tarayıcıda false. */
export function isApp() {
    const cap = window.Capacitor;
    if (cap && (cap.isNativePlatform ? cap.isNativePlatform() : cap.platform && cap.platform !== 'web')) return true;
    if (navigator.standalone) return true;
    return ['standalone', 'fullscreen'].some((m) => window.matchMedia?.(`(display-mode: ${m})`).matches);
}

const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const SND_ICON = ['snd_all', 'snd_nomusic', 'snd_off'];
const SND_TXT = ['soundAll', 'soundNoMusic', 'soundOff'];

let game = null;

export const Shell = {
    attach(g) {
        game = g;
        // --- tam ekran: sadece tarayıcıda ve destekleniyorsa
        const fs = $('btnFs');
        const canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
        if (fs) {
            if (isApp() || !canFs) fs.remove();
            else fs.addEventListener('click', () => this.toggleFullscreen());
        }
        // --- ses
        $('btnSnd')?.addEventListener('click', () => { Sfx.unlock(); Sfx.cycleMode(); this.refresh(); });
        // --- dil
        const pop = $('langPop');
        $('btnLang')?.addEventListener('click', (e) => { e.stopPropagation(); pop.classList.toggle('open'); });
        document.addEventListener('pointerdown', (e) => { if (!pop.contains(e.target) && e.target.id !== 'btnLang') pop.classList.remove('open'); });
        pop.innerHTML = '';
        for (const code of Object.keys(LANGS)) {
            const b = document.createElement('button');
            b.dataset.lang = code;
            b.textContent = LANGS[code].langName || code.toUpperCase();
            b.addEventListener('click', () => { pop.classList.remove('open'); this.setLanguage(code); });
            pop.appendChild(b);
        }
        // --- oyun sırasında dil düğmesi gizli (bölüm yeniden başlamasın)
        g.events.on('poststep', () => {
            const inGame = g.scene.isActive('Game') || g.scene.isActive('Pause');
            if (inGame !== this._inGame) { this._inGame = inGame; $('btnLang')?.classList.toggle('hide', inGame); if (inGame) pop.classList.remove('open'); }
        });
        // --- dikey uyarısı
        const rot = () => { const el = $('rotate'); if (el) el.classList.toggle('show', innerHeight > innerWidth && innerWidth < 900); };
        addEventListener('resize', rot);
        rot();
        this.refresh();
    },

    toggleFullscreen() {
        const d = document.documentElement;
        if (!fsEl()) {
            const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' });
            p?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
        } else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    },

    setLanguage(code) {
        setLang(code);
        this.refresh();
        // açık menü sahnelerini yeni dille yeniden kur
        for (const s of game.scene.getScenes(true)) {
            if (!['Touch', 'Boot', 'Game', 'Pause'].includes(s.scene.key)) s.scene.restart();
        }
    },

    /** Yazılar ve simgeler (dil / ses değişince). */
    refresh() {
        document.documentElement.lang = getLang();
        const m = Sfx.mode;
        const snd = $('btnSnd');
        if (snd) { snd.className = 'tb ' + SND_ICON[m]; snd.title = t(SND_TXT[m]); }
        const lb = $('btnLang');
        if (lb) lb.textContent = getLang().toUpperCase();
        $('btnFs') && ($('btnFs').title = t('fullscreen'));
        $('rotate') && ($('rotate').lastElementChild.textContent = t('rotate'));
        $('loadText') && ($('loadText').textContent = t('loading'));
        for (const b of $('langPop')?.children || []) b.classList.toggle('on', b.dataset.lang === getLang());
    },

    /** Yükleme ilerlemesi 0..1 */
    progress(v) {
        const p = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
        $('loading')?.style.setProperty('--p', p);
    },

    /** Yükleme bitti: kapağı kaldır, ana sayfa görünsün. */
    ready() {
        this.progress(1);
        const el = $('loading');
        if (!el) return;
        setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), 450); }, 250);
    }
};
