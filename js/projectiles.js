// Player weapons, projectiles, Magnet Bridges, enemy projectiles, particles & destructible terrain FX
import { TILE, VIEW_W, WEAPONS, TILE_TYPES, SOLID_TILES } from './config.js';

export function createProjectileSystem(audio) {
  const playerShots = [];
  const enemyShots = [];
  const bridges = [];
  const particles = [];
  const popups = [];

  function clearAll() {
    playerShots.length = 0;
    enemyShots.length = 0;
    bridges.length = 0;
    particles.length = 0;
    popups.length = 0;
  }

  function clearRoomShots() {
    playerShots.length = 0;
    enemyShots.length = 0;
    bridges.length = 0;
  }

  function spawnBurst(x, y, color = '#facc15', count = 10, speed = 150, size = 4) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.52,
        color,
        size: size * (0.7 + Math.random() * 0.6),
      });
    }
  }

  function spawnExplosion(x, y, big = false) {
    particles.push({
      kind: 'boom',
      x, y,
      vx: 0, vy: 0,
      life: big ? 0.42 : 0.30,
      maxLife: big ? 0.42 : 0.30,
      size: big ? 76 : 48,
      sprite: big ? 'fx_boom3' : 'fx_boom2',
    });
    spawnBurst(x, y, '#fb923c', big ? 14 : 8, big ? 220 : 140, big ? 6 : 4);
  }

  function spawnPopup(x, y, text, color = '#fde047') {
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function countActive(weaponId) {
    return playerShots.filter((s) => s.weapon === weaponId && !s.isShard).length;
  }

  function spawnPlayerWeapon(player, room, consumeEnergy) {
    const wid = player.weapon;
    const spec = WEAPONS[wid];
    if (!spec) return false;

    // Special case: Kaya Popeye throwing already-carried overhead boulder!
    if (wid === 'kaya' && player.carryingBoulder) {
      player.carryingBoulder = false;
      player.shootAnimTimer = 0.22;
      audio.sfx('boulder_smash');
      playerShots.push({
        weapon: 'kaya',
        kind: 'boulder',
        x: player.cx + player.facing * 18,
        y: player.y + 10,
        vx: player.facing * 360,
        vy: -135,
        gravity: 680,
        r: 15,
        damage: 5,
        pierce: true,
        life: 2.2,
        facing: player.facing,
        sprite: 'proj_boulder',
        splitOnHit: true,
      });
      return true;
    }

    if (wid === 'kopru') {
      if (player.energy.kopru < spec.cost) return false;
      consumeEnergy('kopru', spec.cost);
      if (bridges.length >= spec.maxActive) bridges.shift();
      const bx = player.facing > 0 ? player.cx + 12 : player.cx - 12 - TILE * 3.5;
      const by = Math.round((player.bottom + 2) / TILE) * TILE;
      const clampedY = Math.max(TILE * 2, Math.min(TILE * 13, by));
      bridges.push({
        x: bx,
        y: clampedY,
        w: TILE * 3.5,
        h: 14,
        timer: 4.8,
        maxTimer: 4.8,
      });
      player.shootAnimTimer = 0.24;
      audio.sfx('magnet_beam');
      spawnBurst(bx + (player.facing > 0 ? 18 : TILE * 3), clampedY + 6, '#34d399', 8, 90, 4);
      return true;
    }

    if (countActive(wid) >= spec.maxActive) return false;
    if (wid !== 'classic' && player.energy[wid] < spec.cost) return false;

    // Kaya lift check: if adjacent to BOULDER tile ('B'), lift it!
    if (wid === 'kaya') {
      const lookTx = Math.floor((player.cx + player.facing * 26) / TILE);
      const midTy = Math.floor((player.y + player.h * 0.5) / TILE);
      const lowTy = Math.floor((player.bottom - 6) / TILE);
      const candidates = [[lookTx, midTy], [lookTx, lowTy], [Math.floor(player.cx / TILE) + player.facing, midTy]];
      for (const [tx, ty] of candidates) {
        if (room.grid[ty]?.[tx] === TILE_TYPES.BOULDER) {
          room.grid[ty][tx] = TILE_TYPES.EMPTY;
          player.carryingBoulder = true;
          player.shootAnimTimer = 0.20;
          audio.sfx('boulder_lift');
          spawnBurst(tx * TILE + TILE / 2, ty * TILE + TILE / 2, '#facc15', 10, 120, 5);
          return true;
        }
      }
      // Otherwise throw compact rock chunk
      consumeEnergy('kaya', spec.cost);
      player.shootAnimTimer = 0.20;
      audio.sfx('boulder_lift');
      playerShots.push({
        weapon: 'kaya',
        kind: 'boulder',
        x: player.cx + player.facing * 20,
        y: player.y + 18,
        vx: player.facing * 330,
        vy: -175,
        gravity: 780,
        r: 12,
        damage: 4,
        life: 1.8,
        facing: player.facing,
        sprite: 'proj_boulder',
        splitOnHit: true,
      });
      return true;
    }

    if (wid !== 'classic') consumeEnergy(wid, spec.cost);
    player.shootAnimTimer = 0.20;
    const mx = player.cx + player.facing * 22;
    const my = player.y + 20;

    if (wid === 'classic') {
      audio.sfx('shoot');
      playerShots.push({
        weapon: 'classic',
        kind: 'bolt',
        x: mx, y: my,
        vx: player.facing * spec.speed,
        vy: 0,
        r: 9,
        damage: 2,
        life: 1.3,
        facing: player.facing,
        sprite: 'proj_punch',
      });
    } else if (wid === 'makas') {
      audio.sfx('shears');
      playerShots.push({
        weapon: 'makas',
        kind: 'boomerang',
        x: mx, y: my,
        vx: player.facing * 390,
        vy: -35,
        r: 13,
        damage: 3,
        life: 2.0,
        age: 0,
        returning: false,
        pierce: true,
        hitSet: new Set(),
        facing: player.facing,
        sprite: 'proj_shears1',
      });
    } else if (wid === 'bomba') {
      audio.sfx('bomb_throw');
      playerShots.push({
        weapon: 'bomba',
        kind: 'bomb',
        x: mx, y: my - 4,
        vx: player.facing * 245,
        vy: -320,
        gravity: 820,
        r: 12,
        damage: 5,
        life: 1.15,
        facing: player.facing,
        sprite: 'proj_bomb',
      });
    } else if (wid === 'ates') {
      audio.sfx('fire_storm');
      player.fireShieldTimer = 0.65;
      playerShots.push({
        weapon: 'ates',
        kind: 'fire',
        x: mx, y: my,
        vx: player.facing * spec.speed,
        vy: 0,
        r: 13,
        damage: 4,
        pierce: false,
        life: 1.35,
        facing: player.facing,
        sprite: 'proj_fireball',
      });
    } else if (wid === 'buz') {
      audio.sfx('ice_slash');
      playerShots.push({
        weapon: 'buz',
        kind: 'ice',
        x: mx, y: my,
        vx: player.facing * spec.speed,
        vy: 0,
        r: 15,
        damage: 3,
        pierce: true,
        hitSet: new Set(),
        life: 1.25,
        facing: player.facing,
        sprite: 'proj_ice_blade',
      });
    } else if (wid === 'simsek') {
      audio.sfx('thunder');
      const dirs = [
        [player.facing * spec.speed, 0, 0],
        [0, -spec.speed, -Math.PI / 2],
        [0, spec.speed, Math.PI / 2],
      ];
      for (const [vx, vy, rot] of dirs) {
        playerShots.push({
          weapon: 'simsek',
          kind: 'thunder',
          x: mx, y: my,
          vx, vy, rot,
          r: 14,
          damage: 4,
          pierce: true,
          hitSet: new Set(),
          life: 1.1,
          facing: vx < 0 ? -1 : 1,
          sprite: 'proj_thunder',
        });
      }
    }
    return true;
  }

  function spawnEnemyShot(x, y, vx, vy, opts = {}) {
    enemyShots.push({
      x, y, vx, vy,
      gravity: opts.gravity || 0,
      r: opts.r || 7,
      damage: opts.damage || 3,
      life: opts.life || 2.8,
      kind: opts.kind || 'pellet',
      color: opts.color || '#f97316',
      sprite: opts.sprite || null,
      boomerang: opts.boomerang || false,
      returnTarget: opts.returnTarget || null,
      age: 0,
      splitShards: opts.splitShards || false,
      bombBlast: opts.bombBlast || false,
    });
  }

  function shatterBoulder(shot) {
    audio.sfx('boulder_smash');
    spawnBurst(shot.x, shot.y, '#d6d3d1', 12, 180, 5);
    const angles = [[-220, -240], [220, -240], [-250, -90], [250, -90]];
    for (const [svx, svy] of angles) {
      playerShots.push({
        weapon: 'kaya',
        kind: 'shard',
        isShard: true,
        x: shot.x, y: shot.y,
        vx: svx, vy: svy,
        gravity: 720,
        r: 7,
        damage: 2,
        life: 0.75,
        facing: svx >= 0 ? 1 : -1,
        sprite: 'proj_boulder',
      });
    }
  }

  function detonateBomb(shot, room, enemies, boss) {
    audio.sfx('explosion');
    spawnExplosion(shot.x, shot.y, true);
    const blastR = 88;
    // Break BLAST_WALL tiles in blast radius
    const minTx = Math.max(0, Math.floor((shot.x - blastR) / TILE));
    const maxTx = Math.min(room.width - 1, Math.floor((shot.x + blastR) / TILE));
    const minTy = Math.max(0, Math.floor((shot.y - blastR) / TILE));
    const maxTy = Math.min(room.height - 1, Math.floor((shot.y + blastR) / TILE));
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (room.grid[ty]?.[tx] === TILE_TYPES.BLAST_WALL) {
          room.grid[ty][tx] = TILE_TYPES.EMPTY;
          spawnBurst(tx * TILE + TILE / 2, ty * TILE + TILE / 2, '#fb7185', 10, 140, 5);
        }
      }
    }
    // Splash damage to nearby enemies and boss
    for (const en of enemies) {
      if (en.dead) continue;
      const dx = en.cx - shot.x;
      const dy = en.cy - shot.y;
      if (dx * dx + dy * dy <= (blastR + 18) ** 2) {
        en.hit(4, 'bomba');
      }
    }
    if (boss && !boss.dead) {
      const dx = boss.cx - shot.x;
      const dy = boss.cy - shot.y;
      if (dx * dx + dy * dy <= (blastR + 30) ** 2) {
        boss.hit('bomba', 4);
      }
    }
  }

  function update(dt, player, room, enemies, boss, camX) {
    // Bridges
    for (let i = bridges.length - 1; i >= 0; i--) {
      bridges[i].timer -= dt;
      if (bridges[i].timer <= 0) bridges.splice(i, 1);
    }

    // Player shots
    for (let i = playerShots.length - 1; i >= 0; i--) {
      const s = playerShots[i];
      s.life -= dt;
      s.age = (s.age || 0) + dt;
      if (s.gravity) s.vy += s.gravity * dt;

      if (s.kind === 'boomerang') {
        // Curve gently back toward player after 0.35s
        if (s.age > 0.35) {
          s.returning = true;
          const dx = player.cx - s.x;
          const dy = (player.y + 20) - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          s.vx += (dx / dist) * 1150 * dt;
          s.vy += (dy / dist) * 1150 * dt;
          const spd = Math.hypot(s.vx, s.vy);
          if (spd > 430) { s.vx = (s.vx / spd) * 430; s.vy = (s.vy / spd) * 430; }
          if (dist < 20) { playerShots.splice(i, 1); continue; }
        }
        s.sprite = Math.floor(s.age * 16) % 2 === 0 ? 'proj_shears1' : 'proj_shears2';
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // Off-screen cull (keep boomerangs slightly wider)
      if (s.x < camX - 90 || s.x > camX + VIEW_W + 90 || s.y < -100 || s.y > 640 || s.life <= 0) {
        if (s.kind === 'bomb') detonateBomb(s, room, enemies, boss);
        playerShots.splice(i, 1);
        continue;
      }

      // Terrain & special barrier interactions
      const tx = Math.floor(s.x / TILE);
      const ty = Math.floor(s.y / TILE);
      const tile = room.grid[ty]?.[tx];

      if (s.weapon === 'makas' && tile === TILE_TYPES.CABLE_GATE) {
        room.grid[ty][tx] = TILE_TYPES.EMPTY;
        spawnBurst(tx * TILE + TILE / 2, ty * TILE + TILE / 2, '#38bdf8', 10, 150, 4);
        audio.sfx('shears');
      } else if (s.weapon === 'ates' && tile === TILE_TYPES.ICE_WALL) {
        room.grid[ty][tx] = TILE_TYPES.EMPTY;
        spawnBurst(tx * TILE + TILE / 2, ty * TILE + TILE / 2, '#fb923c', 12, 160, 5);
        audio.sfx('fire_storm');
        playerShots.splice(i, 1);
        continue;
      } else if (s.weapon === 'simsek' && tile === TILE_TYPES.BOULDER) {
        room.grid[ty][tx] = TILE_TYPES.EMPTY;
        spawnBurst(tx * TILE + TILE / 2, ty * TILE + TILE / 2, '#fde047', 12, 180, 5);
        audio.sfx('boulder_smash');
      } else if (s.weapon === 'buz') {
        // Freeze FIRE_JET tiles in path into solid climbable ice columns!
        for (const jet of room.fireJets) {
          if (Math.abs(s.x - (jet.tx * TILE + TILE / 2)) < 24 && Math.abs(s.y - (jet.ty * TILE - TILE * 0.8)) < TILE * 1.9) {
            const key = `${jet.tx},${jet.ty}`;
            if (!room.frozenJets.has(key)) {
              room.frozenJets.set(key, 5.5);
              audio.sfx('freeze');
              spawnBurst(jet.tx * TILE + TILE / 2, jet.ty * TILE - TILE, '#67e8f9', 10, 120, 4);
            }
          }
        }
      }

      // Solid wall collisions
      if (tile && SOLID_TILES.has(tile) && !s.pierce) {
        if (s.kind === 'bomb') {
          detonateBomb(s, room, enemies, boss);
        } else if (s.splitOnHit) {
          shatterBoulder(s);
        } else {
          spawnBurst(s.x, s.y, WEAPONS[s.weapon]?.color || '#fff', 5, 90, 3);
        }
        playerShots.splice(i, 1);
        continue;
      }

      // Enemy hits
      let consumed = false;
      for (const en of enemies) {
        if (en.dead) continue;
        if (s.hitSet && s.hitSet.has(en)) continue;
        if (Math.abs(s.x - en.cx) < (en.w * 0.5 + s.r) && Math.abs(s.y - en.cy) < (en.h * 0.5 + s.r)) {
          if (s.kind === 'bomb') {
            detonateBomb(s, room, enemies, boss);
            consumed = true;
            break;
          }
          const hitResult = en.hit(s.damage, s.weapon, s.vx);
          if (hitResult === 'deflect') {
            audio.sfx('deflect');
            spawnBurst(s.x, s.y, '#e2e8f0', 6, 130, 3);
            if (!s.pierce) {
              s.vx = -s.vx * 0.65;
              s.vy = -190;
              s.kind = 'deflected';
              s.damage = 0;
            }
          } else {
            if (s.hitSet) s.hitSet.add(en);
            if (s.splitOnHit) shatterBoulder(s);
            if (!s.pierce) {
              consumed = true;
              break;
            }
          }
        }
      }
      if (consumed) {
        playerShots.splice(i, 1);
        continue;
      }

      // Boss hits
      if (boss && !boss.dead && !boss.intro) {
        if (!(s.hitSet && s.hitSet.has(boss))) {
          if (Math.abs(s.x - boss.cx) < (boss.w * 0.5 + s.r) && Math.abs(s.y - boss.cy) < (boss.h * 0.5 + s.r)) {
            if (s.kind === 'bomb') {
              detonateBomb(s, room, enemies, boss);
              playerShots.splice(i, 1);
              continue;
            }
            const res = boss.hit(s.weapon, s.damage);
            if (s.hitSet) s.hitSet.add(boss);
            if (res === 'deflect') {
              audio.sfx('deflect');
              spawnBurst(s.x, s.y, '#e2e8f0', 6, 120, 3);
              playerShots.splice(i, 1);
              continue;
            }
            if (s.splitOnHit) shatterBoulder(s);
            if (!s.pierce) {
              playerShots.splice(i, 1);
              continue;
            }
          }
        }
      }
    }

    // Player Fire Shield melee contact (when firing ates)
    if (player.fireShieldTimer > 0) {
      for (const en of enemies) {
        if (en.dead) continue;
        if (Math.hypot(en.cx - player.cx, en.cy - player.cy) < 46) {
          en.hit(2, 'ates', player.facing * 200);
        }
      }
    }

    // Enemy shots
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const s = enemyShots[i];
      s.life -= dt;
      s.age += dt;
      if (s.gravity) s.vy += s.gravity * dt;

      if (s.boomerang && s.age > 0.5 && s.returnTarget && !s.returnTarget.dead) {
        const dx = s.returnTarget.cx - s.x;
        const dy = s.returnTarget.cy - s.y;
        const dist = Math.hypot(dx, dy) || 1;
        s.vx += (dx / dist) * 780 * dt;
        s.vy += (dy / dist) * 780 * dt;
        if (dist < 26) { enemyShots.splice(i, 1); continue; }
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.x < camX - 80 || s.x > camX + VIEW_W + 80 || s.y < -80 || s.y > 620 || s.life <= 0) {
        if (s.bombBlast) {
          audio.sfx('explosion');
          spawnExplosion(s.x, s.y, false);
        }
        enemyShots.splice(i, 1);
        continue;
      }

      const tx = Math.floor(s.x / TILE);
      const ty = Math.floor(s.y / TILE);
      if ((s.splitShards || s.bombBlast) && SOLID_TILES.has(room.grid[ty]?.[tx])) {
        if (s.bombBlast) {
          audio.sfx('explosion');
          spawnExplosion(s.x, s.y, false);
          if (Math.hypot(player.cx - s.x, player.cy - s.y) < 58) {
            player.hurt(4, s.x);
          }
        }
        if (s.splitShards) {
          audio.sfx('boulder_smash');
          spawnBurst(s.x, s.y, '#d6d3d1', 8, 160, 4);
          for (const [svx, svy] of [[-175, -180], [175, -180]]) {
            enemyShots.push({ x: s.x, y: s.y - 6, vx: svx, vy: svy, gravity: 640, r: 6, damage: 2, life: 1.2, age: 0, color: '#a8a29e' });
          }
        }
        enemyShots.splice(i, 1);
        continue;
      }

      if (Math.abs(s.x - player.cx) < (player.w * 0.5 + s.r - 2) && Math.abs(s.y - player.cy) < (player.h * 0.5 + s.r - 2)) {
        if (s.bombBlast) {
          audio.sfx('explosion');
          spawnExplosion(s.x, s.y, false);
        }
        player.hurt(s.damage, s.x);
        enemyShots.splice(i, 1);
      }
    }

    // Particles & popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.kind === 'spark') p.vy += 320 * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].life -= dt;
      popups[i].y -= 32 * dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }
  }

  return {
    playerShots,
    enemyShots,
    bridges,
    particles,
    popups,
    clearAll,
    clearRoomShots,
    spawnBurst,
    spawnExplosion,
    spawnPopup,
    spawnPlayerWeapon,
    spawnEnemyShot,
    update,
  };
}
