// Boşluk analizi: npm: node tools/gaps.mjs [bolum]  — dipsiz (düşünce ölünen) sütun gruplarını listeler
import { LEVELS } from '../src/levels/index.js';
import { parseLevel } from '../src/systems/LevelBuilder.js';
const only = process.argv[2];
for (const [id, def] of Object.entries(LEVELS)) {
    if (only && only !== id) continue;
    const lv = parseLevel(def), g = lv.grid, W = lv.cols, H = lv.rows;
    const solid = (c) => '#=<>BRO-HMV'.includes(c);
    const bad = [];
    for (let x = 0; x < W; x++) {
        // sütunun en altından yukarı: dipte tehlike/zemin var mı
        let ok = false;
        for (let y = 0; y < H; y++) if ('#=<>^~'.includes(g[y][x])) { ok = true; break; }
        // havada kalan boş geçit: en alt satır boş mu
        if (!'#=<>^~'.includes(g[H - 1][x]) && !ok) bad.push(x);
        else if (!'#=<>^~BRO'.includes(g[H - 1][x])) bad.push(x);
    }
    const runs = []; for (const x of bad) { const r = runs[runs.length - 1]; if (r && r[1] === x - 1) r[1] = x; else runs.push([x, x]); }
    console.log(id, `${W}x${H}`, runs.map(([a, b]) => `${a}-${b}(w${b - a + 1})`).join(' ') || 'yok');
}
