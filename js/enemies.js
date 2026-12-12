// 8 Nautical Mechanical Enemy Behaviors + Freezing + Shield Deflection + Classic Pickups
import { TILE, SOLID_TILES, VIEW_W } from './config.js';

const ENEMY_STATS = {
  met_crab:    { w: 28, h: 26, drawH: 36, hp: 2,  dmg: 3, score: 150 },
  drone:       { w: 30, h: 26, drawH: 40, hp: 3,  dmg: 3, score: 200 },
  corsair:     { w: 30, h: 42, drawH: 54, hp: 6,  dmg: 4, score: 350 },
  turret:      { w: 30, h: 30, drawH: 42, hp: 4,  dmg: 3, score: 250 },
  cutter_bird: { w: 30, h: 28, drawH: 44, hp: 2,  dmg: 3, score: 200 },
  ice_penguin: { w: 26, h: 36, drawH: 46, hp: 4,  dmg: 4, score: 250 },
  fire_hopper: { w: 28, h: 38, drawH: 50, hp: 5,  dmg: 4, score: 300 },
  crusher:     { w: 38, h: 48, drawH: 64, hp: 12, dmg: 6, score: 800 },
  floor_spark: { w: 30, h: 24, drawH: 38, hp: 4,  dmg: 3, score: 300 },
};

export function createEnemy(spec) {
  const st = ENEMY_STATS[spec.type] || ENEMY_STATS.drone;
  const x0 = spec.tx * TILE + (TILE - st.w) * 0.5;
  const y0 = (spec.ty + 1) * TILE - st.h;

  const en = {
    type: spec.type,
    x: x0,
    y: y0,
    spawnX: x0,
    spawnY: y0,
    w: st.w,
    h: st.h,
    drawH: st.drawH,
    vx: 0,
    vy: 0,
    facing: spec.dir || -1,
    hp: st.hp,
    maxHp: st.hp,
    dmg: st.dmg,
    score: st.score,
    dead: false,
    timer: Math.random() * 1.2,
    state: 'idle',
    flashTimer: 0,
    frozenTimer: 0,
    grounded: false,
    spriteName: 'drone_1',

    get cx() { return this.x + this.w * 0.5; },
    get cy() { return this.y + this.h * 0.5; },
    get bottom() { return this.y + this.h; },

    hit(dmg, weaponId, shotVx = 0) {
      if (this.dead) return false;
      // Shielded enemies deflect weak frontal hits when protected
      const frontHit = shotVx !== 0 && ((shotVx > 0 && this.facing < 0) || (shotVx < 0 && this.facing > 0));
      const breaksShield = ['bomba', 'ates', 'simsek', 'kaya'].includes(weaponId);

      if (this.type === 'met_crab' && this.state === 'hide' && !breaksShield && weaponId !== 'buz') {
        return 'deflect';
      }
      if (this.type === 'corsair' && this.state === 'shield' && frontHit && !breaksShield) {
        return 'deflect';
      }
      if (this.type === 'turret' && this.state === 'closed' && !breaksShield) {
        return 'deflect';
      }

      if (weaponId === 'buz' && !this.frozenTimer) {
        this.frozenTimer = 3.5;
        this.flashTimer = 0.1;
        this.hp -= Math.max(1, Math.floor(dmg * 0.5));
      } else {
        this.hp -= dmg;
        this.flashTimer = 0.09;
        this.frozenTimer = 0; // shatter frozen enemy cleanly
      }
      if (this.hp <= 0) {
        this.dead = true;
        return 'killed';
      }
      return 'hit';
    },

    update(dt, player, room, projSys, audio, onShake) {
      if (this.dead) return;
      if (this.flashTimer > 0) this.flashTimer -= dt;
      if (this.frozenTimer > 0) {
        this.frozenTimer -= dt;
        return;
      }

      this.timer += dt;
      const dx = player.cx - this.cx;
      const dy = player.cy - this.cy;
      const dist = Math.hypot(dx, dy);

      if (this.type === 'met_crab') {
        if (this.state === 'idle') this.state = 'hide';
        if (this.state === 'hide') {
          this.spriteName = 'met_hide';
          this.facing = dx >= 0 ? 1 : -1;
          if (dist < 240 && this.timer > 1.2) {
            this.state = 'pop';
            this.timer = 0;
          }
        } else if (this.state === 'pop') {
          this.spriteName = this.timer < 0.45 ? 'met_walk' : 'met_shoot';
          if (this.timer > 0.45 && this.timer < 0.45 + dt * 1.5) {
            const dir = dx >= 0 ? 1 : -1;
            this.facing = dir;
            projSys.spawnEnemyShot(this.cx + dir * 14, this.cy, dir * 210, -70, { r: 5, damage: 2 });
            projSys.spawnEnemyShot(this.cx + dir * 14, this.cy, dir * 225, 0, { r: 5, damage: 2 });
            projSys.spawnEnemyShot(this.cx + dir * 14, this.cy, dir * 210, 70, { r: 5, damage: 2 });
          }
          if (this.timer > 1.1) {
            this.state = 'hide';
            this.timer = 0;
          }
        }
      } else if (this.type === 'drone') {
        this.facing = dx >= 0 ? 1 : -1;
        this.vx = this.facing * 82;
        this.x += this.vx * dt;
        this.y = this.spawnY + Math.sin(this.timer * 3.8) * 26;
        if (Math.abs(dx) < 90 && dy > 20 && this.timer > 2.2) {
          this.y += 45 * dt;
          this.spriteName = 'drone_dive';
        } else {
          this.spriteName = Math.floor(this.timer * 10) % 2 === 0 ? 'drone_1' : 'drone_2';
        }
      } else if (this.type === 'corsair') {
        this.facing = dx >= 0 ? 1 : -1;
        const cycle = this.timer % 2.8;
        if (cycle < 1.5) {
          this.state = 'shield';
          this.spriteName = 'corsair_shield';
          this.vx = 0;
        } else if (cycle < 2.2) {
          this.state = 'fire';
          this.spriteName = 'corsair_fire';
          if (cycle - dt < 1.65 && cycle >= 1.65) {
            projSys.spawnEnemyShot(this.cx + this.facing * 16, this.cy - 4, this.facing * 240, 0, { r: 6, damage: 3 });
          }
        } else {
          this.state = 'jump';
          this.spriteName = 'corsair_jump';
          if (this.grounded) {
            this.vy = -340;
            this.vx = this.facing * 90;
            this.grounded = false;
          }
        }
        this.applyGravityAndCollide(dt, room);
      } else if (this.type === 'turret') {
        const cycle = this.timer % 2.6;
        if (cycle < 1.5) {
          this.state = 'closed';
          this.spriteName = 'turret_closed';
        } else {
          this.state = 'fire';
          this.spriteName = 'turret_fire';
          if ((cycle - dt < 1.65 && cycle >= 1.65) || (cycle - dt < 2.0 && cycle >= 2.0)) {
            const ang = Math.atan2(dy, dx);
            projSys.spawnEnemyShot(this.cx + this.facing * 12, this.cy, Math.cos(ang) * 210, Math.sin(ang) * 210, { r: 6, damage: 3 });
          }
        }
      } else if (this.type === 'cutter_bird') {
        this.spriteName = 'cutter_bird';
        this.facing = dx >= 0 ? 1 : -1;
        const spd = 128;
        const ang = Math.atan2(dy, dx);
        this.x += Math.cos(ang) * spd * dt;
        this.y += (Math.sin(ang) * spd * 0.7 + Math.cos(this.timer * 5) * 42) * dt;
      } else if (this.type === 'ice_penguin') {
        if (this.state === 'idle') {
          this.facing = dx >= 0 ? 1 : -1;
          this.vx = this.facing * 58;
          this.spriteName = Math.floor(this.timer * 6) % 2 === 0 ? 'penguin_1' : 'penguin_2';
          if (Math.abs(dy) < 50 && Math.abs(dx) < 220 && this.timer > 1.4) {
            this.state = 'slide';
            this.timer = 0;
            this.vx = this.facing * 235;
          }
        } else {
          this.spriteName = 'penguin_slide';
          if (this.timer > 1.0) {
            this.state = 'idle';
            this.timer = 0;
          }
        }
        this.applyGravityAndCollide(dt, room, true);
      } else if (this.type === 'fire_hopper') {
        if (this.grounded) {
          this.vx = 0;
          this.spriteName = 'hopper_crouch';
          if (this.timer > 1.15) {
            this.facing = dx >= 0 ? 1 : -1;
            this.vy = -440;
            this.vx = this.facing * 135;
            this.grounded = false;
            this.timer = 0;
          }
        } else {
          this.spriteName = this.vy < 0 ? 'hopper_leap' : 'hopper_burst';
        }
        this.applyGravityAndCollide(dt, room);
      } else if (this.type === 'crusher') {
        this.facing = dx >= 0 ? 1 : -1;
        if (this.grounded) {
          this.vx = 0;
          this.spriteName = this.timer < 0.25 ? 'crusher_land' : 'crusher_crouch';
          if (this.timer > 1.25) {
            this.vy = -480;
            this.vx = this.facing * 145;
            this.grounded = false;
            this.timer = 0;
          }
        } else {
          this.spriteName = 'crusher_leap';
        }
        const prevG = this.grounded;
        this.applyGravityAndCollide(dt, room);
        if (!prevG && this.grounded) {
          onShake(0.18, 5);
          audio.sfx('land');
        }
      } else if (this.type === 'floor_spark') {
        const sameRow = Math.abs(dy) < 42;
        const spd = sameRow ? 185 : 95;
        if (sameRow && Math.abs(dx) > 12) this.facing = dx >= 0 ? 1 : -1;
        this.vx = this.facing * spd;
        this.spriteName = sameRow ? 'spark_dash' : (Math.floor(this.timer * 8) % 2 === 0 ? 'spark_1' : 'spark_2');
        this.applyGravityAndCollide(dt, room, true);
      }
    },

    applyGravityAndCollide(dt, room, turnAtLedge = false) {
      this.vy = Math.min(620, this.vy + 1350 * dt);
      this.x += this.vx * dt;

      // Wall bounce
      const topTy = Math.floor((this.y + 4) / TILE);
      const botTy = Math.floor((this.bottom - 4) / TILE);
      const checkTx = this.vx >= 0 ? Math.floor((this.x + this.w) / TILE) : Math.floor(this.x / TILE);
      for (let ty = topTy; ty <= botTy; ty++) {
        if (room.isSolid(checkTx, ty) || checkTx <= 0 || checkTx >= room.width - 1) {
          this.facing = -this.facing;
          this.vx = -this.vx;
          this.x += this.vx * dt * 2;
          break;
        }
      }

      this.y += this.vy * dt;
      this.grounded = false;
      const leftTx = Math.floor((this.x + 2) / TILE);
      const rightTx = Math.floor((this.x + this.w - 2) / TILE);
      const footTy = Math.floor((this.bottom - 1) / TILE);
      for (let tx = leftTx; tx <= rightTx; tx++) {
        if (this.vy >= 0 && room.isSolid(tx, footTy)) {
          this.y = footTy * TILE - this.h;
          this.vy = 0;
          this.grounded = true;
        }
      }

      if (turnAtLedge && this.grounded) {
        const aheadTx = Math.floor((this.cx + this.facing * (this.w * 0.6)) / TILE);
        const underTy = Math.floor((this.bottom + 4) / TILE);
        if (!room.isSolid(aheadTx, underTy)) {
          this.facing = -this.facing;
          this.vx = this.facing * Math.abs(this.vx);
        }
      }
    },
  };

  // Set default sprite cleanly
  const defaultSprites = {
    met_crab: 'met_hide',
    drone: 'drone_1',
    corsair: 'corsair_shield',
    turret: 'turret_closed',
    cutter_bird: 'cutter_bird',
    ice_penguin: 'penguin_1',
    fire_hopper: 'hopper_crouch',
    crusher: 'crusher_crouch',
    floor_spark: 'spark_1',
  };
  en.spriteName = defaultSprites[spec.type] || 'drone_1';
  return en;
}

export function rollEnemyDrop(x, y) {
  const r = Math.random();
  if (r < 0.03) return { x, y, type: 'item_1up', vy: -180, ttl: 9.0 };
  if (r < 0.14) return { x, y, type: 'item_spinach_l', vy: -180, ttl: 8.5 };
  if (r < 0.25) return { x, y, type: 'item_energy_l', vy: -180, ttl: 8.5 };
  if (r < 0.42) return { x, y, type: 'item_spinach_s', vy: -180, ttl: 8.0 };
  if (r < 0.56) return { x, y, type: 'item_energy_s', vy: -180, ttl: 8.0 };
  return null;
}
