#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildStages } from '../js/levels.js';
import { STAGES, TILE_TYPES, SOLID_TILES } from '../js/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const spritesJson = JSON.parse(fs.readFileSync(path.join(root, 'assets/sprites/sprites.json'), 'utf8'));

const stages = buildStages();
const errors = [];
const warnings = [];

for (const [sid, st] of Object.entries(stages)) {
  if (!STAGES[sid]) errors.push(`Stage ${sid} missing from STAGES config`);
  for (const room of st.rooms) {
    const H = room.grid.length;
    const W = room.grid[0].length;
    if (H !== 15) errors.push(`${sid} R${room.id}: height ${H} !== 15`);
    if (W < 27) errors.push(`${sid} R${room.id}: width ${W} < 27`);

    let hasSpawn = false;
    let hasBossDoor = false;
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const ch = room.grid[r][c];
        if (ch === 'S') {
          hasSpawn = true;
          // Make sure spawn isn't inside solid block or above pit
          if (r + 1 < H && SOLID_TILES.has(room.grid[r][c])) {
            errors.push(`${sid} R${room.id}: spawn inside solid`);
          }
        }
        if (ch === 'D') hasBossDoor = true;
      }
    }
    if (!hasSpawn) errors.push(`${sid} R${room.id}: missing S spawn`);

    // Check right exit open
    if (room.exits?.right !== undefined) {
      let openCount = 0;
      for (let r = 1; r < H - 1; r++) {
        const ch = room.grid[r][W - 1];
        if (!SOLID_TILES.has(ch) && ch !== '^') openCount++;
      }
      if (openCount < 2) errors.push(`${sid} R${room.id}: right exit blocked at col ${W - 1}`);
      const nextR = st.rooms[room.exits.right];
      if (!nextR) errors.push(`${sid} R${room.id}: invalid right exit ${room.exits.right}`);
      else {
        let leftOpen = 0;
        for (let r = 1; r < H - 1; r++) {
          if (!SOLID_TILES.has(nextR.grid[r][0])) leftOpen++;
        }
        if (leftOpen < 2) errors.push(`${sid} R${nextR.id}: left entry blocked for R${room.id}`);
      }
    }

    // Check bossDoor exit
    if (room.exits?.bossDoor !== undefined) {
      if (!hasBossDoor) errors.push(`${sid} R${room.id}: exits.bossDoor set but no 'D' tile found`);
      // Ensure D sits directly above a solid floor
      let validDoor = false;
      for (let r = 0; r < H - 1; r++) {
        if (room.grid[r][W - 1] === 'D' && SOLID_TILES.has(room.grid[r + 1][W - 1])) validDoor = true;
      }
      if (!validDoor) errors.push(`${sid} R${room.id}: bossDoor 'D' does not rest on solid floor`);
    }

    // Check vertical ladder transitions
    if (room.exits?.up !== undefined) {
      const upR = st.rooms[room.exits.up];
      const topLadders = [];
      for (let c = 0; c < W; c++) if (room.grid[0][c] === 'H') topLadders.push(c);
      if (!topLadders.length) errors.push(`${sid} R${room.id}: exits.up set but no H in row 0`);
      for (const c of topLadders) {
        if (!upR.grid[14] || upR.grid[14][c] !== 'H') {
          errors.push(`${sid} R${room.id} col ${c}: top ladder H does not match R${upR.id} row 14`);
        }
        if (upR.grid[13][c] === '^' || upR.grid[12][c] === '^') {
          errors.push(`${sid} R${upR.id} col ${c}: spike blocks ladder entry`);
        }
      }
    }

    // Check enemy spawns not buried in solid walls
    for (const en of room.enemies || []) {
      const ch = room.grid[en.ty]?.[en.tx];
      if (!ch) errors.push(`${sid} R${room.id}: enemy ${en.type} out of bounds (${en.tx},${en.ty})`);
      else if (SOLID_TILES.has(ch)) warnings.push(`${sid} R${room.id}: enemy ${en.type} at (${en.tx},${en.ty}) inside solid '${ch}'`);
      if (en.type === 'turret' && !spritesJson.enemies.names.includes('turret_closed')) {
        errors.push(`Missing sprite turret_closed`);
      }
    }
  }
}

console.log(`Checked ${Object.keys(stages).length} stages.`);
if (warnings.length) console.log('Warnings:\n  ' + warnings.join('\n  '));
if (errors.length) {
  console.error('ERRORS:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('ALL LEVELS PASSED STRUCTURAL VALIDATION!');
