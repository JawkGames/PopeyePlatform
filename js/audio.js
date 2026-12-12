// Procedural Web Audio API sound effects & chiptune/arcade BGM engine

const NOTE_HZ = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.30, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5,
};

const TRACKS = {
  menu: {
    bpm: 136,
    lead: ['E4','G4','C5','B4','A4','G4','E4','-', 'F4','A4','D5','C5','B4','A4','G4','-', 'E4','G4','C5','E5','D5','C5','B4','A4', 'G4','A4','B4','G4','C5','-','-','-'],
    bass: ['C3','C3','G3','G3','A3','A3','E3','E3', 'F3','F3','D3','D3','G3','G3','G3','G3', 'C3','C3','E3','E3','F3','F3','D3','D3', 'G3','G3','G3','G3','C3','G3','C3','-'],
  },
  select: {
    bpm: 148,
    lead: ['E4','E4','G4','A4','B4','A4','G4','E4', 'D4','D4','F4','G4','A4','G4','F4','D4', 'E4','G4','B4','D5','C5','B4','A4','G4', 'A4','B4','C5','D5','E5','-','-','-'],
    bass: ['E3','E3','B3','E3','E3','E3','B3','E3', 'D3','D3','A3','D3','D3','D3','A3','D3', 'E3','E3','B3','E3','A3','A3','E3','A3', 'B3','B3','B3','B3','E3','B3','E3','-'],
  },
  stage_upbeat: {
    bpm: 152,
    lead: ['C5','B4','A4','G4','E4','G4','A4','C5', 'D5','C5','B4','A4','G4','-','E4','G4', 'A4','C5','E5','D5','C5','A4','G4','E4', 'F4','G4','A4','B4','C5','-','G4','-'],
    bass: ['C3','C4','C3','C4','A3','A3','E3','E3', 'D3','D4','D3','D4','G3','G3','B3','G3', 'A3','A3','E3','E3','F3','F3','C3','C3', 'F3','G3','G3','G3','C3','G3','C3','-'],
  },
  stage_intense: {
    bpm: 158,
    lead: ['E4','G4','B4','E5','D5','B4','G4','B4', 'C5','B4','A4','G4','Fs4','G4','A4','B4', 'E4','B4','E5','Fs5','G5','Fs5','E5','D5', 'C5','B4','A4','Fs4','E4','-','B4','-'],
    bass: ['E3','E3','E3','E3','B3','B3','E3','E3', 'C3','C3','A3','A3','B3','B3','B3','B3', 'E3','E3','G3','G3','A3','A3','B3','B3', 'C3','A3','B3','B3','E3','B3','E3','-'],
  },
  fortress: {
    bpm: 156,
    lead: ['D4','F4','A4','D5','C5','Bb4','A4','G4', 'A4','G4','F4','E4','D4','-','A4','-', 'Bb4','D5','F5','E5','D5','C5','Bb4','A4', 'G4','A4','Bb4','C5','D5','-','-','-'],
    bass: ['D3','D3','D3','A3','D3','D3','A3','D3', 'Bb3','Bb3','G3','G3','A3','A3','A3','A3', 'Bb3','Bb3','F3','F3','G3','G3','A3','A3', 'G3','A3','A3','A3','D3','A3','D3','-'],
  },
  boss: {
    bpm: 168,
    lead: ['E5','E5','D5','E5','G5','Fs5','E5','D5', 'C5','C5','B4','C5','E5','D5','C5','B4', 'A4','B4','C5','D5','E5','G5','Fs5','D5', 'E5','B4','G4','Fs4','E4','-','-','-'],
    bass: ['E3','E4','E3','E4','E3','E4','E3','E4', 'C3','C4','C3','C4','C3','C4','C3','C4', 'A3','A3','B3','B3','C3','C3','D3','D3', 'E3','B3','G3','B3','E3','E3','E3','-'],
  },
  weapon_get: {
    bpm: 142,
    lead: ['C5','E5','G5','C6','G5','E5','F5','A5', 'G5','E5','D5','G5','C5','-','-','-'],
    bass: ['C3','G3','C4','G3','F3','C4','G3','D4', 'C3','G3','G3','B3','C3','G3','C3','-'],
  },
  victory: {
    bpm: 138,
    lead: ['C5','D5','E5','G5','E5','G5','C6','-', 'A5','G5','F5','E5','D5','E5','F5','G5', 'E5','G5','C6','B5','A5','G5','F5','D5', 'E5','F5','G5','B5','C6','-','-','-'],
    bass: ['C3','G3','C4','G3','C3','G3','C4','G3', 'F3','C4','F3','C4','G3','D4','G3','D4', 'C3','G3','A3','E3','F3','C4','D3','A3', 'G3','D4','G3','G3','C3','G3','C3','-'],
  },
};

export function createAudio(initialMuted = false) {
  let ctx = null;
  let muted = Boolean(initialMuted);
  let musicTimer = null;
  let curTrack = null;
  let stepIdx = 0;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.08, endFreq = null, delay = 0) {
    const c = ensureCtx();
    if (!c || !freq) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol = 0.12, filterHz = 900, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(filterHz, now);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function tickMusic() {
    if (muted || !curTrack) return;
    const tr = TRACKS[curTrack];
    if (!tr) return;
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    const i = stepIdx % tr.lead.length;
    const ln = tr.lead[i];
    const bn = tr.bass[i];
    const stepSec = (60 / tr.bpm) / 2;
    if (ln && ln !== '-') tone(NOTE_HZ[ln], stepSec * 0.82, 'square', 0.042);
    if (bn && bn !== '-') tone(NOTE_HZ[bn], stepSec * 0.88, 'triangle', 0.055);
    stepIdx++;
  }

  function playMusic(name) {
    if (curTrack === name && musicTimer) return;
    stopMusic();
    curTrack = name;
    stepIdx = 0;
    const tr = TRACKS[name];
    if (!tr) return;
    const intervalMs = Math.round(((60 / tr.bpm) / 2) * 1000);
    musicTimer = setInterval(tickMusic, intervalMs);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    curTrack = null;
  }

  function playSfx(id) {
    if (muted) return;
    switch (id) {
      case 'shoot':         tone(720, 0.09, 'square', 0.07, 260); break;
      case 'shears':        tone(920, 0.08, 'sawtooth', 0.06, 520); tone(1180, 0.08, 'square', 0.04, 620, 0.04); break;
      case 'boulder_lift':  tone(160, 0.14, 'triangle', 0.11, 310); break;
      case 'boulder_smash': noise(0.20, 0.16, 650); tone(150, 0.18, 'sawtooth', 0.09, 55); break;
      case 'bomb_throw':    tone(380, 0.12, 'triangle', 0.08, 620); break;
      case 'explosion':     noise(0.32, 0.22, 520); tone(120, 0.28, 'sawtooth', 0.11, 38); break;
      case 'fire_storm':    noise(0.22, 0.13, 1400); tone(460, 0.16, 'sawtooth', 0.07, 220); break;
      case 'ice_slash':     tone(1320, 0.12, 'sine', 0.07, 760); tone(1760, 0.09, 'triangle', 0.05, 980, 0.03); break;
      case 'freeze':        tone(1100, 0.07, 'sine', 0.08, 1650); tone(1650, 0.10, 'sine', 0.07, 2100, 0.05); break;
      case 'thunder':       noise(0.18, 0.14, 2400); tone(880, 0.15, 'sawtooth', 0.09, 240); break;
      case 'magnet_beam':   tone(320, 0.18, 'sine', 0.08, 760); break;
      case 'jump':          tone(240, 0.11, 'square', 0.065, 520); break;
      case 'land':          tone(125, 0.05, 'triangle', 0.07, 75); break;
      case 'hurt':          noise(0.14, 0.15, 700); tone(260, 0.18, 'sawtooth', 0.10, 95); break;
      case 'deflect':       tone(1620, 0.06, 'square', 0.07, 1980); break;
      case 'enemy_hit':     tone(520, 0.06, 'square', 0.07, 280); break;
      case 'enemy_die':     noise(0.16, 0.13, 1100); tone(380, 0.14, 'square', 0.07, 120); break;
      case 'boss_door':     tone(180, 0.28, 'sawtooth', 0.08, 110); break;
      case 'hp_tick':       tone(680, 0.035, 'square', 0.055, 740); break;
      case 'pickup':        tone(587, 0.07, 'square', 0.07); tone(880, 0.11, 'square', 0.07, null, 0.06); break;
      case 'one_up':        tone(523, 0.08, 'square', 0.08); tone(659, 0.08, 'square', 0.08, null, 0.08); tone(784, 0.08, 'square', 0.08, null, 0.16); tone(1046, 0.18, 'square', 0.09, null, 0.24); break;
      case 'rhythm_beep':   tone(880, 0.05, 'sine', 0.045); break;
      case 'zap':           noise(0.12, 0.10, 2600); tone(660, 0.10, 'sawtooth', 0.06, 440); break;
      case 'menu_move':     tone(520, 0.045, 'square', 0.05); break;
      case 'menu_select':   tone(660, 0.06, 'square', 0.07); tone(990, 0.12, 'square', 0.07, null, 0.06); break;
      case 'die':           tone(440, 0.14, 'sawtooth', 0.10, 120); noise(0.35, 0.16, 650, 0.08); break;
    }
  }

  return {
    unlock: ensureCtx,
    isMuted: () => muted,
    setMuted(m) {
      muted = Boolean(m);
      if (muted && musicTimer) { /* keeps curTrack pointer silent */ }
    },
    playMusic,
    stopMusic,
    sfx: playSfx,
  };
}
