// =====================================================================
//  BÖLÜM KURUCU — ASCII ekranları birleştirip karo verisi + nesne listesi çıkarır.
// =====================================================================
import { SCREEN_COLS, SCREEN_ROWS } from '../config/game.js';
import { CHAR_TO_TILE, ENEMY_CHARS, PICKUP_CHARS, BLOCK_CHARS } from '../levels/legend.js';

/** Ekranları layout ızgarasına göre birleştirir. null = tamamen dolu duvar ekranı. */
export function assembleGrid(def) {
    const layout = def.layout;
    const rows = [];
    for (let ly = 0; ly < layout.length; ly++) {
        const line = layout[ly];
        for (let r = 0; r < SCREEN_ROWS; r++) {
            let s = '';
            for (let lx = 0; lx < line.length; lx++) {
                const name = line[lx];
                if (name === null || name === undefined) {
                    s += '#'.repeat(SCREEN_COLS);
                    continue;
                }
                const scr = def.screens[name];
                if (!scr) throw new Error(`Bölüm "${def.id}": "${name}" adlı ekran yok`);
                const row = (scr[r] ?? '').padEnd(SCREEN_COLS, '.').slice(0, SCREEN_COLS);
                s += row;
            }
            rows.push(s);
        }
    }
    return rows;
}

/** Karakter ızgarasını oyun verisine çevirir. */
export function parseLevel(def) {
    const grid = assembleGrid(def);
    const rows = grid.length;
    const cols = grid[0].length;
    const tiles = [];
    const o = {
        player: null, boss: null,
        checkpoints: [], doors: [], enemies: [], pickups: [],
        platforms: [], beams: [], pillars: [], blocks: [], rhythm: []
    };
    const beamCells = [];
    const doorCells = [];
    const rhythmCells = [];

    for (let y = 0; y < rows; y++) {
        const line = [];
        for (let x = 0; x < cols; x++) {
            const ch = grid[y][x];
            line.push(CHAR_TO_TILE[ch] ?? -1);
            const cell = { x, y };
            switch (ch) {
                case 'P': o.player = cell; break;
                case 'X': o.boss = cell; break;
                case 'C': o.checkpoints.push(cell); break;
                case 'D': doorCells.push(cell); break;
                case 'O': rhythmCells.push(cell); break;
                case 'M': o.platforms.push({ ...cell, axis: 'x' }); break;
                case 'V': o.platforms.push({ ...cell, axis: 'y' }); break;
                case 'Z': beamCells.push(cell); break;
                case 'F': o.pillars.push(cell); break;
                default:
                    if (BLOCK_CHARS[ch]) o.blocks.push({ ...cell, kind: BLOCK_CHARS[ch] });
                    else if (ENEMY_CHARS[ch]) o.enemies.push({ ...cell, type: ENEMY_CHARS[ch] });
                    else if (PICKUP_CHARS[ch]) o.pickups.push({ ...cell, type: PICKUP_CHARS[ch] });
            }
        }
        tiles.push(line);
    }

    // Kapılar: aynı sütunda üst üste D'ler tek kapı
    doorCells.sort((a, b) => a.x - b.x || a.y - b.y);
    for (const c of doorCells) {
        const last = o.doors[o.doors.length - 1];
        if (last && last.x === c.x && last.y2 === c.y - 1) last.y2 = c.y;
        else o.doors.push({ x: c.x, y: c.y, y2: c.y });
    }

    // Elektrik ışınları: birbirine değen Z'ler bir grup (aynı anda yanıp söner)
    const key = (c) => c.x + ',' + c.y;
    const left = new Map(beamCells.map((c) => [key(c), c]));
    let group = 0;
    while (left.size) {
        const [k0, start] = left.entries().next().value;
        left.delete(k0);
        const stack = [start];
        const cells = [];
        while (stack.length) {
            const c = stack.pop();
            cells.push(c);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const k = (c.x + dx) + ',' + (c.y + dy);
                if (left.has(k)) { stack.push(left.get(k)); left.delete(k); }
            }
        }
        o.beams.push({ group: group++, cells });
    }

    // Ritim blokları: aynı satırda yan yana O'lar bir grup; gruplar soldan sağa sıra alır
    rhythmCells.sort((a, b) => a.x - b.x || a.y - b.y);
    for (const c of rhythmCells) {
        const g = o.rhythm.find((r) => r.y === c.y && r.x2 === c.x - 1);
        if (g) g.x2 = c.x;
        else o.rhythm.push({ x: c.x, x2: c.x, y: c.y });
    }
    o.rhythm.forEach((g, i) => { g.order = i; });

    o.checkpoints.sort((a, b) => a.x - b.x);
    return { rows, cols, grid, tiles, objects: o };
}
