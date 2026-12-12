// LocalStorage save manager with corrupted-data fallback

const SAVE_KEY = 'popeye_kabasakal_istilasi_v1';

const DEFAULT_SAVE = () => ({
  defeated: [],        // boss ids: 'makas','kaya','bomba','ates','buz','simsek'
  gameCleared: false,  // true after defeating Dr. Kabasakal
  hasKopru: false,     // Magnet Bridge utility unlocked
  bestScore: 0,
  bestTimeSec: null,
  lang: 'tr',
  muted: false,
  touchMode: 'auto',   // 'auto' | 'on' | 'off'
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return DEFAULT_SAVE();
    const parsed = JSON.parse(raw);
    const base = DEFAULT_SAVE();
    return {
      defeated: Array.isArray(parsed.defeated)
        ? [...new Set(parsed.defeated.filter((x) => typeof x === 'string'))]
        : [],
      gameCleared: Boolean(parsed.gameCleared),
      hasKopru: Boolean(parsed.hasKopru),
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      bestTimeSec: typeof parsed.bestTimeSec === 'number' && parsed.bestTimeSec > 0 ? parsed.bestTimeSec : null,
      lang: parsed.lang === 'en' ? 'en' : 'tr',
      muted: Boolean(parsed.muted),
      touchMode: ['auto', 'on', 'off'].includes(parsed.touchMode) ? parsed.touchMode : 'auto',
    };
  } catch (_) {
    return DEFAULT_SAVE();
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (_) {
    // ignore storage quota errors
  }
}

export function resetProgress(state) {
  state.defeated = [];
  state.gameCleared = false;
  state.hasKopru = false;
  writeSave(state);
}
