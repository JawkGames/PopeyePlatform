// 2.5D Canvas Renderer — Parallax, 2.5D Depth Shadows, Tiles, Gimmicks, Sprites, FX & Classic HUD Bars
import { TILE, VIEW_W, VIEW_H, MAX_HP, MAX_EN, TILE_TYPES, SOLID_TILES, WEAPONS } from './config.js';
import { drawParallaxBg, drawTileSprite, drawFxProp, drawEnemy, drawBoss, drawPopeye, getUIImage } from './sprites.js';

export function renderGame(ctx, state) {
  const { stage, room, player, enemies, boss, projSys, camX, shakeX, shakeY, time, screenPhase } = state;
  const theme = stage.tileTheme;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Parallax 2.5D Stage Background
  drawParallaxBg(ctx, stage.bg, camX, VIEW_W, VIEW_H);

  const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
  const endCol = Math.min(room.width - 1, Math.ceil((camX + VIEW_W) / TILE) + 1);

  ctx.save();
  ctx.translate(-Math.round(camX), 0);

  // 2. 2.5D Relief Drop Shadow behind solid tiles
  ctx.fillStyle = 'rgba(6, 10, 20, 0.36)';
  for (let ty = 0; ty < room.height; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      const ch = room.grid[ty][tx];
      if (SOLID_TILES.has(ch) && ch !== TILE_TYPES.BOULDER && ch !== TILE_TYPES.BLAST_WALL && ch !== TILE_TYPES.ICE_WALL && ch !== TILE_TYPES.CABLE_GATE) {
        ctx.fillRect(tx * TILE + 5, ty * TILE + 5, TILE, TILE);
      }
    }
  }

  // 3. Static & Interactive Tiles
  for (let ty = 0; ty < room.height; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      const ch = room.grid[ty][tx];
      const px = tx * TILE;
      const py = ty * TILE;
      if (ch === TILE_TYPES.EMPTY || ch === TILE_TYPES.SPAWN) continue;

      if (ch === TILE_TYPES.TOP) {
        drawTileSprite(ctx, `${theme}_top`, px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.WALL) {
        drawTileSprite(ctx, `${theme}_wall`, px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.DECO) {
        drawTileSprite(ctx, `${theme}_deco`, px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.LADDER) {
        drawTileSprite(ctx, `${theme}_ladder`, px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.SPIKE) {
        drawTileSprite(ctx, `${theme}_hazard`, px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.ICE) {
        drawTileSprite(ctx, 'buz_top', px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.RAIL_TRACK) {
        drawTileSprite(ctx, 'rail_straight', px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.RAIL_NOTCH) {
        drawTileSprite(ctx, 'rail_notch', px, py, TILE, TILE);
      } else if (ch === TILE_TYPES.BOSS_DOOR) {
        drawTileSprite(ctx, room.doorOpen ? 'boss_door_open' : 'boss_door_closed', px - 4, py - 4, TILE + 8, TILE + 4);
      } else if (ch === TILE_TYPES.BOULDER) {
        drawFxProp(ctx, 'prop_boulder', px + TILE / 2, py + TILE / 2, TILE + 4, TILE + 4);
      } else if (ch === TILE_TYPES.BLAST_WALL) {
        drawFxProp(ctx, 'prop_blast_wall', px + TILE / 2, py + TILE / 2, TILE + 4, TILE + 4);
      } else if (ch === TILE_TYPES.ICE_WALL) {
        drawFxProp(ctx, 'prop_ice_barrier', px + TILE / 2, py + TILE / 2, TILE + 4, TILE + 4);
      } else if (ch === TILE_TYPES.CABLE_GATE) {
        drawFxProp(ctx, 'prop_cable_gate', px + TILE / 2, py + TILE / 2, TILE + 4, TILE + 4);
      }
    }
  }

  // 4. Fire Jets (normal flaming column OR Buz-frozen standable ice pillar!)
  for (const jet of room.fireJets) {
    const px = jet.tx * TILE;
    const py = jet.ty * TILE;
    const frozenTimer = room.frozenJets.get(`${jet.tx},${jet.ty}`) || 0;
    if (frozenTimer > 0) {
      // Flicker in last 1.2s
      if (frozenTimer > 1.2 || Math.floor(time * 14) % 2 === 0) {
        drawFxProp(ctx, 'prop_ice_barrier', px + TILE / 2, py + TILE / 2, TILE, TILE);
        drawFxProp(ctx, 'prop_ice_barrier', px + TILE / 2, py - TILE / 2, TILE, TILE);
      }
    } else {
      // Base burner nozzle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px + 6, py + TILE - 10, TILE - 12, 10);
      if (jet.active) {
        const flicker = Math.sin(time * 28) * 3;
        drawFxProp(ctx, 'proj_fireball', px + TILE / 2, py - TILE * 0.4 + flicker, 40, 74, 1, -Math.PI / 2);
      } else if (jet.warn) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.7)';
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE - 12, 6 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Rhythm Disappearing Blocks
  for (const rg of room.rhythmBlocks) {
    for (let dx = 0; dx < rg.w; dx++) {
      const bx = (rg.x + dx) * TILE;
      const by = rg.y * TILE;
      if (rg.active) {
        drawFxProp(ctx, 'prop_rhythm_block', bx + TILE / 2, by + TILE / 2, TILE + 4, TILE + 4);
      } else if (rg.preWarn) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
      }
    }
  }

  // 6. Moving Platforms & Rail Carts
  for (const mp of room.movingPlats) {
    drawTileSprite(ctx, 'moving_pad', mp.x - 4, mp.y - 2, mp.w + 8, mp.h + 12);
  }
  for (const rc of room.railCarts) {
    const dropAlpha = rc.dropTimer > 0 ? 0.45 : 1;
    drawFxProp(ctx, 'prop_rail_cart', rc.x + rc.w / 2, rc.y + rc.h / 2 - 4, rc.w + 10, rc.h + 14, 1, rc.dropTimer > 0 ? 0.3 : 0, dropAlpha);
  }

  // 7. Pulsing Electric Zap Beams
  for (const zb of room.zapBeams) {
    if (zb.active) {
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(zb.x1, zb.y + 18);
      for (let x = zb.x1 + 24; x < zb.x2; x += 24) {
        ctx.lineTo(x, zb.y + 18 + (Math.random() - 0.5) * 14);
      }
      ctx.lineTo(zb.x2, zb.y + 18);
      ctx.stroke();
      ctx.restore();
    } else if (zb.warn) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(zb.x1, zb.y + 18);
      ctx.lineTo(zb.x2, zb.y + 18);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 8. Temporary Magnet Bridges (Işın Köprüsü)
  for (const br of projSys.bridges) {
    if (br.timer > 1.2 || Math.floor(time * 16) % 2 === 0) {
      drawFxProp(ctx, 'proj_magnet_beam', br.x + br.w / 2, br.y + 7, br.w + 10, 22);
    }
  }

  // 9. Pickups
  for (const pk of room.pickups) {
    if (pk.collected) continue;
    const bob = Math.sin(time * 5 + pk.x * 0.05) * 3;
    if (pk.ttl != null && pk.ttl < 2.0 && Math.floor(time * 16) % 2 === 0) continue;
    if (pk.type === 'item_kopru') {
      const ico = getUIImage('ico_kopru');
      if (ico) {
        ctx.save();
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 14;
        ctx.drawImage(ico, pk.x - 18, pk.y - 18 + bob, 36, 36);
        ctx.restore();
      }
    } else {
      const sz = pk.type.includes('_l') || pk.type === 'item_anchor' ? 34 : 26;
      drawFxProp(ctx, pk.type, pk.x, pk.y + bob, sz, sz);
    }
  }

  // 10. Enemies
  for (const en of enemies) {
    if (en.dead) continue;
    if (en.x + en.w < camX - 60 || en.x > camX + VIEW_W + 60) continue;
    // Ground contact shadow
    if (en.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(en.cx, en.bottom, en.w * 0.45, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawEnemy(ctx, en.spriteName, en.facing, en.cx, en.bottom, en.drawH, en.flashTimer > 0);
    if (en.frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.fillRect(en.x - 3, en.y - 3, en.w + 6, en.h + 6);
      ctx.strokeRect(en.x - 3, en.y - 3, en.w + 6, en.h + 6);
    }
  }

  // 11. Boss & Guardian Blobs
  if (boss) {
    if (boss.id === 'guardian' && boss.aiState === 'splitting') {
      for (const b of boss.blobs) {
        if (b.active && !b.done) {
          drawBoss(ctx, 'guardian', 'blob', 1, b.x + 20, b.y + 34, 44, false);
        }
      }
    } else if (!boss.dead || boss.surrendered || Math.floor(time * 20) % 2 === 0) {
      if (boss.id !== 'dr_kabasakal') {
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.beginPath();
        ctx.ellipse(boss.cx, boss.bottom, boss.w * 0.55, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBoss(ctx, boss.spriteKey, boss.pose, boss.facing, boss.cx, boss.bottom, null, boss.flashTimer > 0);
    }
  }

  // 12. Player Popeye (7 Costumes + Teleport Beam + Boulder Carry + Fire Shield)
  if (!player.dead) {
    if (player.teleportState === 'in') {
      drawPopeye(ctx, player.weapon, 'teleport', 1, player.cx, player.teleportY, false);
    } else {
      const flickerHide = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
      if (!flickerHide) {
        if (player.grounded) {
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.beginPath();
          ctx.ellipse(player.cx, player.bottom, 15, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        drawPopeye(ctx, player.weapon, player.pose(), player.facing, player.cx, player.bottom, false);
        if (player.carryingBoulder) {
          drawFxProp(ctx, 'prop_boulder', player.cx, player.y - 12, 34, 34);
        }
        if (player.fireShieldTimer > 0) {
          for (let k = 0; k < 4; k++) {
            const ang = time * 12 + (Math.PI * 2 * k) / 4;
            drawFxProp(ctx, 'proj_fireball', player.cx + Math.cos(ang) * 32, player.cy + Math.sin(ang) * 32, 24, 24, 1, ang);
          }
        }
      }
    }
  }

  // 13. Player & Enemy Projectiles
  for (const s of projSys.playerShots) {
    const sz = s.isShard ? 18 : s.kind === 'boulder' ? 32 : s.kind === 'thunder' ? 42 : 34;
    const rot = s.kind === 'boulder' ? s.age * 10 : s.rot || 0;
    drawFxProp(ctx, s.sprite, s.x, s.y, sz, sz, s.facing, rot);
  }
  for (const s of projSys.enemyShots) {
    if (s.sprite) {
      const rot = s.boomerang ? s.age * 14 : 0;
      drawFxProp(ctx, s.sprite, s.x, s.y, s.r * 2.7, s.r * 2.7, s.vx >= 0 ? 1 : -1, rot);
    } else {
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(s.x - 1, s.y - 1, s.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 14. Particles & Popups
  for (const p of projSys.particles) {
    if (p.kind === 'boom') {
      const sc = 0.75 + (1 - p.life / p.maxLife) * 0.5;
      drawFxProp(ctx, p.sprite, p.x, p.y, p.size * sc, p.size * sc, 1, 0, Math.min(1, (p.life / p.maxLife) * 1.4));
    } else {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.globalAlpha = 1;
    }
  }
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (const pop of projSys.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = '#000';
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.globalAlpha = 1;
  }

  ctx.restore(); // end camX world space

  // 15. Classic Mega Man Segmented Vertical Health & Weapon Bars (Screen Space!)
  drawSegmentedBar(ctx, 20, 62, player.hp, MAX_HP, '#facc15', '#fef08a');
  if (player.weapon !== 'classic') {
    const wCol = WEAPONS[player.weapon]?.color || '#38bdf8';
    drawSegmentedBar(ctx, 42, 62, player.energy[player.weapon] ?? MAX_EN, MAX_EN, wCol, '#ffffff');
  }
  // Active Form Icon above bars
  const wIcon = getUIImage(WEAPONS[player.weapon]?.icon || 'ico_classic');
  if (wIcon) {
    ctx.drawImage(wIcon, 16, 18, 38, 38);
  }

  // Boss HP Bar on top right during boss battle
  if (boss && (!boss.dead || boss.defeatTimer > 0.3)) {
    drawSegmentedBar(ctx, VIEW_W - 44, 62, boss.displayHp, boss.maxHp, '#ef4444', '#fca5a5');
    const port = getUIImage(boss.id === 'dr_kabasakal' ? 'portrait_dr_kabasakal' : stage.portrait);
    if (port) {
      ctx.drawImage(port, VIEW_W - 56, 16, 40, 40);
    }
  }

  // Stage Ready banner
  if (screenPhase === 'ready' && Math.floor(time * 9) % 2 === 0) {
    ctx.save();
    ctx.font = '900 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillText(state.readyText, VIEW_W / 2 + 3, VIEW_H / 2 + 3);
    ctx.fillStyle = '#fde047';
    ctx.fillText(state.readyText, VIEW_W / 2, VIEW_H / 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawSegmentedBar(ctx, x, y, val, maxVal, fillColor, hiColor) {
  const w = 16;
  const h = 118;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 15, 28, 0.88)';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  const segs = 28;
  const filled = Math.max(0, Math.min(segs, Math.round((val / maxVal) * segs)));
  const segH = (h - 6) / segs;
  for (let i = 0; i < filled; i++) {
    const sy = y + h - 3 - (i + 1) * segH;
    ctx.fillStyle = fillColor;
    ctx.fillRect(x + 3, sy + 0.5, w - 6, Math.max(1.5, segH - 1.2));
    ctx.fillStyle = hiColor;
    ctx.fillRect(x + 4, sy + 0.5, 3, Math.max(1.5, segH - 1.2));
  }
  ctx.restore();
}
