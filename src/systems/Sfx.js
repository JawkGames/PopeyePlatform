// =====================================================================
//  SES — dosya gerektirmeyen 8-bit sentez: efektler + müzik (config/music.js).
//  Ses düğmesi 3 durum: 0 hepsi açık, 1 müzik kapalı, 2 hepsi kapalı.
// =====================================================================
import { SOUND } from '../config/game.js';
import { NOTE_HZ, TRACKS } from '../config/music.js';

const MODE_KEY = 'popeye_sound';
let mode = Math.max(0, Math.min(2, parseInt(localStorage.getItem(MODE_KEY) || '0', 10) || 0));
const sfxOn = () => mode < 2;
const musicOn = () => mode === 0;

let ctx = null;

// ---- Gerçek ses dosyaları (assets/audio). Yüklenemezse eski sentez devreye girer. ----
const SFX_FILES = ['shoot','special','jump','land','hurt','enemyHit','deflect','explode','bigExplode','pickup','oneUp','select','move','door','error','death','bossFill','victory','stomp'];
const bufs = {};
let loading = false;
function loadAll(c) {
    if (loading) return;
    loading = true;
    const names = [...SFX_FILES, ...Object.keys(TRACKS).map((n) => 'music_' + n)];
    for (const n of names) {
        fetch(`assets/audio/${n}.wav`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
            .then((ab) => new Promise((ok, no) => c.decodeAudioData(ab, ok, no)))
            .then((b) => { bufs[n] = b; if (n === 'music_' + track) restartMusic(); })
            .catch(() => { /* dosya yok → sentez */ });
    }
}
let musicSrc = null;
function stopMusicSrc() { if (musicSrc) { try { musicSrc.stop(); } catch (e) { /* */ } musicSrc = null; } }
function restartMusic() {
    stopMusicSrc();
    const c = ctx;
    if (!c || !track || !musicOn() || !bufs['music_' + track]) return;
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = bufs['music_' + track]; s.loop = true; g.gain.value = SOUND.music * 2.2;
    s.connect(g).connect(c.destination); s.start();
    musicSrc = s;
}

function ac() {
    if (!SOUND.enabled || mode === 2) return null;
    if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ctx = new C(); } catch (e) { return null; }
        loadAll(ctx);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

function tone({ type = 'square', from = 440, to = from, dur = 0.08, vol = 1, delay = 0 }) {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(SOUND.volume * vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
}

function noise(dur = 0.25, vol = 1) {
    const c = ac();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource();
    const g = c.createGain();
    g.gain.value = SOUND.volume * vol;
    s.buffer = buf;
    s.connect(g).connect(c.destination);
    s.start();
}

const SOUNDS = {
    shoot: () => tone({ from: 880, to: 440, dur: 0.06, vol: 0.6 }),
    special: () => tone({ type: 'sawtooth', from: 300, to: 900, dur: 0.12, vol: 0.5 }),
    jump: () => tone({ from: 300, to: 600, dur: 0.07, vol: 0.3 }),
    land: () => tone({ type: 'triangle', from: 160, to: 90, dur: 0.05, vol: 0.5 }),
    hurt: () => { tone({ from: 600, to: 120, dur: 0.18 }); },
    enemyHit: () => tone({ type: 'triangle', from: 500, to: 250, dur: 0.05, vol: 0.6 }),
    deflect: () => tone({ from: 1200, to: 1500, dur: 0.05, vol: 0.4 }),
    explode: () => noise(0.3, 0.9),
    bigExplode: () => { noise(0.8, 1.2); tone({ type: 'sawtooth', from: 200, to: 40, dur: 0.8 }); },
    pickup: () => { tone({ from: 700, dur: 0.05 }); tone({ from: 1100, dur: 0.06, delay: 0.05 }); },
    oneUp: () => [523, 659, 784, 1046].forEach((f, i) => tone({ from: f, dur: 0.08, delay: i * 0.08 })),
    select: () => tone({ from: 660, to: 990, dur: 0.06, vol: 0.5 }),
    move: () => tone({ from: 440, dur: 0.03, vol: 0.4 }),
    door: () => tone({ type: 'triangle', from: 120, to: 240, dur: 0.4 }),
    error: () => tone({ from: 160, to: 140, dur: 0.1, vol: 0.5 }),
    death: () => [600, 450, 300, 150].forEach((f, i) => tone({ from: f, to: f * 0.7, dur: 0.12, delay: i * 0.1 })),
    bossFill: () => tone({ from: 300, to: 320, dur: 0.03, vol: 0.4 }),
    victory: () => [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone({ from: f, dur: 0.14, delay: i * 0.13 })),
    stomp: () => { noise(0.25, 1); tone({ type: 'triangle', from: 90, to: 40, dur: 0.3 }); }
};

// ---------------- MÜZİK ----------------
let track = null, step = 0, timer = null, nextAt = 0;

function musicTick() {
    const c = ctx;
    if (!c || !track || !musicOn() || c.state !== 'running') { nextAt = 0; return; }
    if (bufs['music_' + track]) { if (!musicSrc) restartMusic(); return; }
    const tr = TRACKS[track];
    const stepSec = 60 / tr.bpm / 2;
    if (!nextAt || nextAt < c.currentTime) nextAt = c.currentTime + 0.05;
    // 0.25 sn ileriyi planla (zamanlayıcı kaysa da ritim düzgün kalır)
    while (nextAt < c.currentTime + 0.25) {
        const i = step % tr.lead.length;
        const d = nextAt - c.currentTime;
        const ln = tr.lead[i], bn = tr.bass[i];
        if (ln && ln !== '-') tone({ from: NOTE_HZ[ln], dur: stepSec * 0.82, vol: SOUND.music, delay: d });
        if (bn && bn !== '-') tone({ type: 'triangle', from: NOTE_HZ[bn], dur: stepSec * 0.88, vol: SOUND.music * 1.4, delay: d });
        step++;
        nextAt += stepSec;
    }
}

export const Sfx = {
    play(name) {
        if (!sfxOn()) return;
        const c = ac();
        if (c && bufs[name]) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = bufs[name]; g.gain.value = SOUND.volume * 3; s.connect(g).connect(c.destination); s.start(); return; }
        try { SOUNDS[name] && SOUNDS[name](); } catch (e) { /* ses yoksa sorun değil */ } },
    unlock() { ac(); },

    /** Müzik çal (aynı parça çalıyorsa baştan başlatmaz). */
    music(name) {
        if (!TRACKS[name]) return;
        if (track !== name) { track = name; step = 0; nextAt = 0; stopMusicSrc(); }
        if (!timer) timer = setInterval(musicTick, 60);
    },
    stopMusic() { track = null; stopMusicSrc(); },

    get mode() { return mode; },
    /** Ses düğmesi: açık → müzik kapalı → hepsi kapalı → açık */
    cycleMode() {
        mode = (mode + 1) % 3;
        localStorage.setItem(MODE_KEY, String(mode));
        nextAt = 0;
        if (!musicOn()) stopMusicSrc();
        return mode;
    }
};
