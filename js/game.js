// Core Game Loop, Room Transitions, Gimmicks, Pickups, Checkpoints & Victory State Machine
import { TILE, VIEW_W, VIEW_H, ROOM_ROWS, STAGES, SOLID_TILES, TILE_TYPES, START_LIVES, WEAPON_ORDER } from './config.js';
import { buildStages } from './levels.js';
import { createPlayer } from './player.js';
import { createProjectileSystem } from './projectiles.js';
import { createEnemy, rollEnemyDrop } from './enemies.js';
import { createBoss } from './bosses.js';
import { renderGame } from './render.js';
import { writeSave } from './save.js';

export function createGame(canvas, input, audio, save, i18n, callbacks) {
  const ctx = canvas.getContext('2d');
  let stageTemplates = buildStages();
  const player = createPlayer(audio);
  const projSys = createProjectileSystem(audio);

  let active = false;
  let paused = false;
  let weaponMenuOpen = false;
  let stageId = null;
  let stageData = null;
  let roomsRuntime = [];
  let roomIdx = 0;
  let checkpointRoom = 0;
  let checkpointPos = { x: 72, y: 12 * TILE };
  let enemies = [];
  let boss = null;

  let lives = START_LIVES;
  let score = 0;
  let runTimer = 0;
  let camX = 0;
  let globalTime = 0;
  let screenPhase = 'idle'; // 'ready' | 'play' | 'door' | 'boss_defeat' | 'dead'
  let phaseTimer = 0;
  let shakeTimer = 0;
  let shakeMag = 0;
  let pendingExit = null;

  function triggerShake(dur = 0.2, mag = 5) {
    shakeTimer = Math.max(shakeTimer, dur);
    shakeMag = Math.max(shakeMag, mag);
  }

  function makeRoomRuntime(def) {
    const grid = def.grid.map((row) => [...row]);
    const h = grid.length;
    const w = grid[0].length;
    const fireJets = [];
    const pickups = [];
    let spawn = { x: 2 * TILE, y: 12 * TILE };

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const ch = grid[ty][tx];
        if (ch === TILE_TYPES.SPAWN) {
          spawn = { x: tx * TILE + 6, y: (ty + 1) * TILE };
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.FIRE_JET) {
          fireJets.push({ tx, ty, phase: (tx % 2) * 1.4, active: false, warn: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.RHYTHM) {
          grid[ty][tx] = TILE_TYPES.EMPTY; // Handled dynamically by rhythmBlocks!
        } else if (ch === TILE_TYPES.PICKUP_HP_S) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_spinach_s', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_HP_L) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_spinach_l', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_EN_S) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_energy_s', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_EN_L) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_energy_l', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_1UP) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_1up', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_ANCHOR) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_anchor', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        } else if (ch === TILE_TYPES.PICKUP_KOPRU) {
          pickups.push({ x: tx * TILE + 18, y: ty * TILE + 18, type: 'item_kopru', collected: false });
          grid[ty][tx] = TILE_TYPES.EMPTY;
        }
      }
    }

    const movingPlats = [];
    const railCarts = [];
    const rhythmBlocks = [];
    const zapBeams = [];
    for (const g of def.gimmicks || []) {
      if (g.type === 'moving_plat') {
        movingPlats.push({ x: g.x, y: g.y, w: 68, h: 16, minX: g.minX, maxX: g.maxX, speed: g.speed, dir: 1, dx: 0 });
      } else if (g.type === 'rail_cart') {
        railCarts.push({ x: g.minX, y: g.y, w: 72, h: 18, minX: g.minX, maxX: g.maxX, speed: g.speed, dir: 1, dx: 0, notches: g.notches || [], dropTimer: 0 });
      } else if (g.type === 'rhythm_seq') {
        for (const grp of g.groups) {
          rhythmBlocks.push({ ...grp, period: g.period || 1.0, active: false, preWarn: false });
        }
      } else if (g.type === 'zap_beam') {
        zapBeams.push({ ...g, active: false, warn: false });
      }
    }

    const frozenJets = new Map();
    const rt = {
      ...def,
      grid,
      width: w,
      height: h,
      spawn,
      fireJets,
      frozenJets,
      movingPlats,
      railCarts,
      rhythmBlocks,
      zapBeams,
      pickups,
      doorOpen: false,
      lockedExit: Boolean(def.isBossRoom && def.bossId === 'guardian'),
      isLadder(tx, ty) {
        return grid[ty]?.[tx] === TILE_TYPES.LADDER;
      },
      isSolid(tx, ty) {
        if (tx < 0 || tx >= w) return false;
        if (ty < 0) return true;
        if (ty >= h) return false;
        const ch = grid[ty][tx];
        if (SOLID_TILES.has(ch)) return true;
        if (ch === TILE_TYPES.BOSS_DOOR && !rt.doorOpen) return true;
        for (const rg of rhythmBlocks) {
          if (rg.active && ty === rg.y && tx >= rg.x && tx < rg.x + rg.w) return true;
        }
        for (const [key] of frozenJets) {
          const [jx, jy] = key.split(',').map(Number);
          if (tx === jx && (ty === jy || ty === jy - 1)) return true;
        }
        return false;
      },
    };
    return rt;
  }

  function enterRoom(idx, spawnX, spawnY, beamIn = false) {
    roomIdx = idx;
    const room = roomsRuntime[roomIdx];
    projSys.clearRoomShots();
    enemies = (room.enemies || []).map((spec) => createEnemy(spec));
    boss = null;
    player.spawnAt(spawnX, spawnY, beamIn);

    // Update checkpoint when entering forward
    if (!room.isBossRoom) {
      checkpointRoom = idx;
      checkpointPos = { x: room.spawn.x, y: room.spawn.y };
    }

    if (room.isBossRoom && !room.bossCleared) {
      boss = createBoss(room.bossId, room.width);
      audio.playMusic('boss');
    } else if (stageData) {
      audio.playMusic(stageData.music);
    }

    updateCamera(1.0);
  }

  function startStage(sid, keepScore = true) {
    stageId = sid;
    stageData = STAGES[sid];
    stageTemplates = buildStages();
    roomsRuntime = stageTemplates[sid].rooms.map((r) => makeRoomRuntime(r));
    if (!keepScore) {
      score = 0;
      lives = START_LIVES;
    }

    const unlocked = new Set(['classic', ...save.defeated]);
    if (save.hasKopru) unlocked.add('kopru');

    const startRoom = roomsRuntime[0];
    player.resetForStage(unlocked, startRoom.spawn.x, startRoom.spawn.y);
    checkpointRoom = 0;
    checkpointPos = { ...startRoom.spawn };

    enterRoom(0, startRoom.spawn.x, startRoom.spawn.y, true);
    active = true;
    paused = false;
    weaponMenuOpen = false;
    screenPhase = 'ready';
    phaseTimer = 1.05;
    audio.playMusic(stageData.music);
    callbacks.onHudUpdate(getHudSnapshot());
  }

  function respawnAtCheckpoint() {
    const r = roomsRuntime[checkpointRoom];
    // Reset boss room state if died in boss
    if (roomsRuntime[roomIdx].isBossRoom) {
      roomsRuntime[roomIdx].bossCleared = false;
    }
    enterRoom(checkpointRoom, checkpointPos.x, checkpointPos.y, true);
    player.hp = 28;
    player.dead = false;
    screenPhase = 'ready';
    phaseTimer = 0.85;
  }

  function handleRoomExit(dir, coord) {
    const room = roomsRuntime[roomIdx];
    if (dir === 'right' && room.exits?.right !== undefined) {
      const next = roomsRuntime[room.exits.right];
      enterRoom(room.exits.right, TILE * 0.8, Math.min(12.8 * TILE, coord), false);
    } else if (dir === 'left' && room.exits?.left !== undefined) {
      const prev = roomsRuntime[room.exits.left];
      enterRoom(room.exits.left, (prev.width - 1.8) * TILE, Math.min(12.8 * TILE, coord), false);
    } else if (dir === 'up' && room.exits?.up !== undefined) {
      const upR = roomsRuntime[room.exits.up];
      enterRoom(room.exits.up, coord - player.w * 0.5, (ROOM_ROWS - 1.4) * TILE, false);
      player.onLadder = true;
      player.ladderX = Math.floor(coord / TILE) * TILE + TILE * 0.5 - player.w * 0.5;
    } else if (dir === 'down' && room.exits?.down !== undefined) {
      enterRoom(room.exits.down, coord - player.w * 0.5, TILE * 1.4, false);
      player.onLadder = true;
      player.ladderX = Math.floor(coord / TILE) * TILE + TILE * 0.5 - player.w * 0.5;
    } else if (dir === 'bossDoor' && room.exits?.bossDoor !== undefined) {
      room.doorOpen = true;
      audio.sfx('boss_door');
      screenPhase = 'door';
      phaseTimer = 0.55;
      pendingExit = { idx: room.exits.bossDoor, coord };
    }
  }

  function handleStageHazard(kind) {
    if (player.godMode || player.dead) return;
    if (kind === 'pit') {
      player.hp = 0;
      player.dead = true;
      triggerDeath();
    } else if (kind === 'spike') {
      // Classic spike instant lethal (or heavy knockback if invuln? spikes are classic lethal!)
      player.hp = 0;
      player.dead = true;
      triggerDeath();
    }
  }

  function triggerDeath() {
    audio.sfx('die');
    projSys.spawnExplosion(player.cx, player.cy, true);
    screenPhase = 'dead';
    phaseTimer = 1.35;
  }

  function updateRoomGimmicks(dt, room) {
    // Frozen jets timer
    for (const [k, t] of room.frozenJets.entries()) {
      if (t - dt <= 0) room.frozenJets.delete(k);
      else room.frozenJets.set(k, t - dt);
    }

    // Fire jets cycling
    for (const jet of room.fireJets) {
      if (room.frozenJets.has(`${jet.tx},${jet.ty}`)) {
        jet.active = false;
        jet.warn = false;
        continue;
      }
      const cyc = (globalTime + jet.phase) % 2.8;
      jet.warn = cyc >= 1.1 && cyc < 1.4;
      jet.active = cyc >= 1.4;
      if (jet.active) {
        const jx = jet.tx * TILE + TILE * 0.5;
        const jyTop = jet.ty * TILE - TILE * 1.3;
        if (Math.abs(player.cx - jx) < 18 && player.bottom > jyTop && player.y < jet.ty * TILE + TILE) {
          player.hurt(4, jx);
        }
      }
    }

    // Rhythm disappearing blocks
    if (room.rhythmBlocks.length) {
      const step = Math.floor(globalTime * 1.15);
      const frac = (globalTime * 1.15) - step;
      const numG = room.rhythmBlocks.length;
      const curPhase = step % numG;
      const nextPhase = (step + 1) % numG;
      room.rhythmBlocks.forEach((rg) => {
        const was = rg.active;
        rg.active = rg.phase === curPhase || (rg.phase === nextPhase && frac > 0.75);
        rg.preWarn = rg.phase === nextPhase && frac > 0.45;
        if (!was && rg.active) audio.sfx('rhythm_beep');
      });
    }

    // Moving platforms
    for (const mp of room.movingPlats) {
      const oldX = mp.x;
      mp.x += mp.dir * mp.speed * dt;
      if (mp.x <= mp.minX) { mp.x = mp.minX; mp.dir = 1; }
      if (mp.x + mp.w >= mp.maxX) { mp.x = mp.maxX - mp.w; mp.dir = -1; }
      mp.dx = mp.x - oldX;
    }

    // Overhead rail carts with red drop notches
    for (const rc of room.railCarts) {
      const oldX = rc.x;
      rc.x += rc.dir * rc.speed * dt;
      if (rc.x <= rc.minX) { rc.x = rc.minX; rc.dir = 1; }
      if (rc.x + rc.w >= rc.maxX) { rc.x = rc.maxX - rc.w; rc.dir = -1; }
      rc.dx = rc.x - oldX;
      if (rc.dropTimer > 0) rc.dropTimer -= dt;
      const centerTx = Math.floor((rc.x + rc.w * 0.5) / TILE);
      if (rc.notches.includes(centerTx) && rc.dropTimer <= 0) {
        rc.dropTimer = 0.58;
      }
    }

    // Pulsing electric zap beams
    for (const zb of room.zapBeams) {
      const cyc = (globalTime + zb.phase) % zb.period;
      zb.warn = cyc >= zb.period * 0.42 && cyc < zb.period * 0.62;
      const wasActive = zb.active;
      zb.active = cyc >= zb.period * 0.62;
      if (!wasActive && zb.active) audio.sfx('zap');
      if (zb.active) {
        if (player.x + player.w > zb.x1 && player.x < zb.x2 && player.bottom > zb.y + 8 && player.y < zb.y + 28) {
          player.hurt(5, player.cx);
        }
      }
    }

    // Pickups physics + collection
    for (const pk of room.pickups) {
      if (pk.collected) continue;
      if (pk.ttl != null) {
        pk.ttl -= dt;
        if (pk.ttl <= 0) { pk.collected = true; continue; }
      }
      if (pk.vy !== undefined) {
        pk.vy = Math.min(480, pk.vy + 900 * dt);
        pk.y += pk.vy * dt;
        const tx = Math.floor(pk.x / TILE);
        const ty = Math.floor((pk.y + 12) / TILE);
        if (room.isSolid(tx, ty)) {
          pk.y = ty * TILE - 12;
          pk.vy = 0;
        }
      }
      if (Math.hypot(player.cx - pk.x, player.cy - pk.y) < 28) {
        pk.collected = true;
        if (pk.type === 'item_spinach_s') { player.heal(4); audio.sfx('pickup'); score += 100; }
        else if (pk.type === 'item_spinach_l') { player.heal(10); audio.sfx('pickup'); score += 300; }
        else if (pk.type === 'item_energy_s') { player.refillEnergy(4); audio.sfx('pickup'); score += 100; }
        else if (pk.type === 'item_energy_l') { player.refillEnergy(10); audio.sfx('pickup'); score += 300; }
        else if (pk.type === 'item_1up') { lives++; audio.sfx('one_up'); projSys.spawnPopup(pk.x, pk.y - 10, '1-UP!', '#facc15'); }
        else if (pk.type === 'item_anchor') { score += 5000; audio.sfx('one_up'); projSys.spawnPopup(pk.x, pk.y - 10, '+5000', '#fde047'); callbacks.onToast(i18n.t('anchorFoundToast')); }
        else if (pk.type === 'item_kopru') {
          save.hasKopru = true;
          player.unlockedWeapons.add('kopru');
          writeSave(save);
          audio.sfx('one_up');
          projSys.spawnPopup(pk.x, pk.y - 10, 'IŞIN KÖPRÜSÜ!', '#34d399');
          callbacks.onToast(i18n.t('kopruFoundToast'));
        }
      }
    }
  }

  function updateCamera(lerp = 0.16) {
    const room = roomsRuntime[roomIdx];
    const maxCam = Math.max(0, room.width * TILE - VIEW_W);
    const target = Math.max(0, Math.min(maxCam, player.cx - VIEW_W * 0.42));
    camX += (target - camX) * lerp;
  }

  function update(dt) {
    if (!active) return;
    const inp = input.snapshot();

    if (inp.pausePressed && !weaponMenuOpen && screenPhase === 'play') {
      paused = !paused;
      callbacks.onPauseChange(paused);
      return;
    }
    if (inp.menuW && !paused && screenPhase === 'play') {
      weaponMenuOpen = !weaponMenuOpen;
      audio.sfx('menu_move');
      callbacks.onWeaponMenuChange(weaponMenuOpen, player);
      return;
    }
    if (paused || weaponMenuOpen) return;

    globalTime += dt;
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    const room = roomsRuntime[roomIdx];

    if (screenPhase === 'ready') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) screenPhase = 'play';
      return;
    }

    if (screenPhase === 'door') {
      phaseTimer -= dt;
      if (phaseTimer <= 0 && pendingExit) {
        const destIdx = pendingExit.idx;
        const coord = pendingExit.coord;
        pendingExit = null;
        screenPhase = 'play';
        enterRoom(destIdx, TILE * 1.8, Math.min(12.8 * TILE, coord), false);
      }
      return;
    }

    if (screenPhase === 'dead') {
      phaseTimer -= dt;
      projSys.update(dt, player, room, enemies, boss, camX);
      if (phaseTimer <= 0) {
        lives--;
        if (lives <= 0) {
          active = false;
          audio.stopMusic();
          callbacks.onGameOver(score);
        } else {
          respawnAtCheckpoint();
        }
      }
      return;
    }

    if (screenPhase === 'boss_defeat') {
      phaseTimer -= dt;
      if (Math.random() < 0.35 && boss) {
        projSys.spawnExplosion(boss.cx + (Math.random() - 0.5) * 65, boss.cy + (Math.random() - 0.5) * 65, Math.random() < 0.4);
      }
      projSys.update(dt, player, room, enemies, boss, camX);
      if (phaseTimer <= 0) {
        finishBossVictory();
      }
      return;
    }

    // Active play!
    runTimer += dt;
    player.update(dt, inp, room, projSys, handleRoomExit, handleStageHazard);
    updateRoomGimmicks(dt, room);

    // Enemies update & contact damage
    for (const en of enemies) {
      if (en.dead) continue;
      if (Math.abs(en.cx - player.cx) > VIEW_W * 0.85) continue;
      en.update(dt, player, room, projSys, audio, triggerShake);
      if (en.dead) continue;

      if (en.frozenTimer <= 0 && Math.abs(player.cx - en.cx) < (player.w + en.w) * 0.44 && Math.abs(player.cy - en.cy) < (player.h + en.h) * 0.44) {
        player.hurt(en.dmg, en.cx);
      }
    }
    // Check newly killed enemies -> drops & score
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].dead) {
        const en = enemies[i];
        score += en.score;
        audio.sfx('enemy_die');
        projSys.spawnExplosion(en.cx, en.cy, en.type === 'crusher');
        const drop = rollEnemyDrop(en.cx, en.cy);
        if (drop) room.pickups.push(drop);
        enemies.splice(i, 1);
      }
    }

    // Boss update & contact damage
    if (boss) {
      boss.update(dt, player, room, projSys, audio, triggerShake);
      if (!boss.dead && !boss.intro && !(boss.id === 'guardian' && boss.aiState === 'splitting')) {
        if (Math.abs(player.cx - boss.cx) < (player.w + boss.w) * 0.45 && Math.abs(player.cy - boss.cy) < (player.h + boss.h) * 0.45) {
          player.hurt(boss.dmgContact, boss.cx);
        }
      }
      // Guardian blob contact damage
      if (boss.id === 'guardian' && boss.aiState === 'splitting') {
        for (const b of boss.blobs) {
          if (b.active && !b.done && Math.hypot(player.cx - (b.x + 20), player.cy - (b.y + 18)) < 26) {
            player.hurt(4, b.x + 20);
          }
        }
      }
      // Phase 2 transition check (only after intro HP fill completes!)
      if (boss.id === 'dr_kabasakal' && !boss.intro && boss.phase === 1 && boss.hp <= 0 && !boss.dead) {
        boss.triggerPhase2(audio, projSys, triggerShake);
        callbacks.onToast(i18n.t('phase2Alert'));
      }
      if (boss.dead && screenPhase === 'play') {
        screenPhase = 'boss_defeat';
        phaseTimer = boss.id === 'dr_kabasakal' ? 2.8 : 2.0;
        audio.sfx('explosion');
        triggerShake(0.6, 8);
        projSys.clearRoomShots();
      }
    }

    projSys.update(dt, player, room, enemies, boss, camX);

    if (player.dead && screenPhase === 'play') {
      triggerDeath();
    }

    updateCamera(0.18);
    callbacks.onHudUpdate(getHudSnapshot());
  }

  function finishBossVictory() {
    const room = roomsRuntime[roomIdx];
    room.bossCleared = true;
    if (boss.id === 'guardian') {
      room.lockedExit = false;
      boss = null;
      screenPhase = 'play';
      score += 5000;
      audio.playMusic(stageData.music);
      return;
    }

    if (boss.id === 'dr_kabasakal') {
      score += 50000;
      save.gameCleared = true;
      if (score > save.bestScore) save.bestScore = score;
      if (save.bestTimeSec === null || runTimer < save.bestTimeSec) save.bestTimeSec = Math.round(runTimer);
      writeSave(save);
      active = false;
      audio.playMusic('victory');
      callbacks.onGrandVictory({ score, timeSec: Math.round(runTimer), clearedCount: save.defeated.length });
      return;
    }

    // Standard Kabasakal commander defeated!
    score += 10000;
    if (score > save.bestScore) save.bestScore = score;
    const unlockedNew = !save.defeated.includes(stageData.unlockWeapon);
    if (unlockedNew) save.defeated.push(stageData.unlockWeapon);
    writeSave(save);
    active = false;
    audio.playMusic('weapon_get');
    callbacks.onStageClear({ stageId, unlockedWeapon: stageData.unlockWeapon, score });
  }

  function getHudSnapshot() {
    return {
      stageId,
      score,
      lives,
      weapon: player.weapon,
      hp: player.hp,
      en: player.energy[player.weapon],
      unlockedWeapons: [...player.unlockedWeapons],
    };
  }

  function draw() {
    if (!active || !stageData || !roomsRuntime[roomIdx]) return;
    const sx = shakeTimer > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const sy = shakeTimer > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    renderGame(ctx, {
      stage: stageData,
      room: roomsRuntime[roomIdx],
      player,
      enemies,
      boss,
      projSys,
      camX,
      shakeX: sx,
      shakeY: sy,
      time: globalTime,
      screenPhase,
      readyText: i18n.t('stageReady'),
    });
  }

  return {
    startStage,
    update,
    draw,
    player,
    getHudSnapshot,
    isActive: () => active,
    setPaused(p) { paused = p; },
    closeWeaponMenu() { weaponMenuOpen = false; },
    selectWeapon(wid) {
      player.setWeapon(wid);
      weaponMenuOpen = false;
      callbacks.onHudUpdate(getHudSnapshot());
    },
    stop() {
      active = false;
      paused = false;
      weaponMenuOpen = false;
      audio.stopMusic();
    },
    // Debug helpers for ?debug verification
    gotoBoss() {
      if (!active || !roomsRuntime.length) return;
      const last = roomsRuntime.length - 1;
      enterRoom(last, TILE * 2.5, 12 * TILE, false);
      screenPhase = 'play';
    },
    defeatCurrentBoss() {
      if (boss && !boss.dead) {
        boss.hp = 0;
        boss.displayHp = 0;
        if (boss.id === 'dr_kabasakal' && boss.phase === 1) {
          boss.triggerPhase2(audio, projSys, triggerShake);
          return;
        }
        boss.dead = true;
        if (boss.id === 'dr_kabasakal') boss.surrendered = true;
        finishBossVictory();
      }
    },
    getDebugState: () => ({
      active, stageId, roomIdx, screenPhase, score, lives,
      playerX: Math.round(player.x), playerY: Math.round(player.y),
      hp: player.hp, weapon: player.weapon,
      bossId: boss?.id || null, bossHp: boss?.hp ?? null, bossPhase: boss?.phase ?? null,
    }),
  };
}
