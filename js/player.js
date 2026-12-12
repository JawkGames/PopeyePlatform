// Popeye Player Controller — Movement, Ladders, Moving Platforms, Costumes, Health & Teleport
import { PHYS, TILE, ROOM_ROWS, MAX_HP, MAX_EN, WEAPON_ORDER, WEAPONS, SOLID_TILES, TILE_TYPES } from './config.js';

export function createPlayer(audio) {
  const player = {
    x: 72,
    y: 360,
    w: 24,
    h: 44,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    onIce: false,
    onLadder: false,
    ladderX: 0,
    coyoteTimer: 0,
    jumpBufTimer: 0,
    invulnTimer: 0,
    knockbackTimer: 0,
    stunTimer: 0,
    shootCooldown: 0,
    shootAnimTimer: 0,
    fireShieldTimer: 0,
    carryingBoulder: false,
    teleportState: 'idle', // 'in' | 'idle' | 'out'
    teleportY: -80,
    hp: MAX_HP,
    weapon: 'classic',
    unlockedWeapons: new Set(['classic']),
    energy: {
      classic: MAX_EN, makas: MAX_EN, kaya: MAX_EN, bomba: MAX_EN,
      ates: MAX_EN, buz: MAX_EN, simsek: MAX_EN, kopru: MAX_EN,
    },
    animTimer: 0,
    climbTimer: 0,
    dead: false,
    godMode: false,

    get cx() { return this.x + this.w * 0.5; },
    get cy() { return this.y + this.h * 0.5; },
    get bottom() { return this.y + this.h; },

    resetForStage(unlockedSet, spawnX, spawnY) {
      this.unlockedWeapons = new Set(unlockedSet);
      this.weapon = 'classic';
      this.hp = MAX_HP;
      for (const k of WEAPON_ORDER) this.energy[k] = MAX_EN;
      this.spawnAt(spawnX, spawnY, true);
    },

    spawnAt(px, py, beamIn = false) {
      this.x = px;
      this.y = py - this.h;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
      this.onLadder = false;
      this.carryingBoulder = false;
      this.invulnTimer = 0;
      this.knockbackTimer = 0;
      this.stunTimer = 0;
      this.fireShieldTimer = 0;
      this.dead = false;
      if (beamIn) {
        this.teleportState = 'in';
        this.teleportY = -72;
      } else {
        this.teleportState = 'idle';
      }
    },

    consumeEnergy(wid, amount) {
      if (this.godMode || wid === 'classic') return;
      this.energy[wid] = Math.max(0, (this.energy[wid] || 0) - amount);
    },

    heal(amount) {
      this.hp = Math.min(MAX_HP, this.hp + amount);
    },

    refillEnergy(amount) {
      if (this.weapon !== 'classic') {
        this.energy[this.weapon] = Math.min(MAX_EN, this.energy[this.weapon] + amount);
        return;
      }
      // If holding classic, top up most depleted unlocked weapon
      let target = null, lowest = MAX_EN;
      for (const w of this.unlockedWeapons) {
        if (w !== 'classic' && this.energy[w] < lowest) {
          lowest = this.energy[w];
          target = w;
        }
      }
      if (target) this.energy[target] = Math.min(MAX_EN, this.energy[target] + amount);
    },

    hurt(dmg, srcX = null) {
      if (this.dead || this.godMode || this.invulnTimer > 0 || this.teleportState !== 'idle') return false;
      this.hp = Math.max(0, this.hp - dmg);
      this.invulnTimer = PHYS.INVULN_MS / 1000;
      this.knockbackTimer = PHYS.KNOCKBACK_MS / 1000;
      this.onLadder = false;
      const dir = srcX != null ? (this.cx >= srcX ? 1 : -1) : -this.facing;
      this.vx = dir * 135;
      this.vy = -190;
      audio.sfx('hurt');
      if (this.hp <= 0) {
        this.dead = true;
      }
      return true;
    },

    cycleWeapon(dir) {
      const list = WEAPON_ORDER.filter((w) => this.unlockedWeapons.has(w));
      if (list.length <= 1) return;
      const idx = list.indexOf(this.weapon);
      const next = list[(idx + dir + list.length) % list.length];
      this.setWeapon(next);
    },

    setWeapon(wid) {
      if (!this.unlockedWeapons.has(wid)) return;
      if (this.weapon !== wid) {
        this.weapon = wid;
        this.carryingBoulder = false;
        audio.sfx('menu_move');
      }
    },

    pose() {
      const armored = this.weapon !== 'classic' && this.weapon !== 'kopru';
      if (this.knockbackTimer > 0) return armored ? 'armor_hurt' : 'hurt';
      if (this.onLadder) {
        const frame = Math.floor(this.climbTimer * 7) % 2 === 0 ? '1' : '2';
        return (armored ? 'armor_climb' : 'climb') + frame;
      }
      if (this.carryingBoulder) return 'attack';
      if (!this.grounded) return 'jump';
      if (this.shootAnimTimer > 0) {
        return this.weapon === 'kopru' ? 'magnet_aim' : 'attack';
      }
      if (Math.abs(this.vx) > 22) {
        const seq = ['run1', 'run2', 'run3', 'run2'];
        return seq[Math.floor(this.animTimer * 10) % seq.length];
      }
      return 'idle';
    },

    update(dt, inp, room, projSys, onRoomExit, onStageHazard) {
      if (this.dead) return;

      // Teleport entrance beam animation
      if (this.teleportState === 'in') {
        this.teleportY += 980 * dt;
        if (this.teleportY >= this.bottom) {
          this.teleportState = 'idle';
          audio.sfx('land');
          projSys.spawnBurst(this.cx, this.bottom - 4, '#38bdf8', 10, 110, 4);
        }
        return;
      }

      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.knockbackTimer > 0) this.knockbackTimer -= dt;
      if (this.stunTimer > 0) this.stunTimer -= dt;
      if (this.shootCooldown > 0) this.shootCooldown -= dt;
      if (this.shootAnimTimer > 0) this.shootAnimTimer -= dt;
      if (this.fireShieldTimer > 0) this.fireShieldTimer -= dt;

      // Weapon quick switching
      if (inp.prevW) this.cycleWeapon(-1);
      if (inp.nextW) this.cycleWeapon(1);
      if (inp.directWeapon >= 0 && inp.directWeapon < WEAPON_ORDER.length) {
        this.setWeapon(WEAPON_ORDER[inp.directWeapon]);
      }

      const txCenter = Math.floor(this.cx / TILE);
      const tyBody = Math.floor(this.cy / TILE);
      const tyFeet = Math.floor((this.bottom + 2) / TILE);
      const onLadderTile = room.isLadder(txCenter, tyBody) || room.isLadder(txCenter, Math.floor((this.bottom - 4) / TILE));
      const ladderBelow = room.isLadder(txCenter, tyFeet);

      // Grab ladder when pressing UP or DOWN near ladder
      if (!this.onLadder && this.knockbackTimer <= 0 && this.stunTimer <= 0) {
        if ((inp.up && onLadderTile) || (inp.down && ladderBelow && this.grounded)) {
          this.onLadder = true;
          this.carryingBoulder = false;
          this.ladderX = txCenter * TILE + TILE * 0.5 - this.w * 0.5;
          this.x = this.ladderX;
          this.vx = 0;
          this.vy = 0;
          if (inp.down && ladderBelow) this.y += 8;
        }
      }

      if (this.onLadder) {
        this.x = this.ladderX;
        this.vx = 0;
        if (inp.left) this.facing = -1;
        if (inp.right) this.facing = 1;

        if (inp.jumpPressed) {
          this.onLadder = false;
          this.vy = -120;
        } else {
          let moveY = 0;
          if (inp.up) moveY = -1;
          else if (inp.down) moveY = 1;
          this.vy = moveY * PHYS.LADDER_SPEED;
          if (moveY !== 0) this.climbTimer += dt;
          this.y += this.vy * dt;

          // Transition up/down across rooms via ladder!
          if (this.y < -12 && room.exits?.up !== undefined) {
            onRoomExit('up', this.cx);
            return;
          }
          if (this.bottom > ROOM_ROWS * TILE + 12 && room.exits?.down !== undefined) {
            onRoomExit('down', this.cx);
            return;
          }

          // Top/Bottom dismount check
          const headTy = Math.floor((this.y + 4) / TILE);
          const feetTy = Math.floor((this.bottom - 2) / TILE);
          if (moveY < 0 && !room.isLadder(txCenter, Math.floor((this.bottom - 8) / TILE))) {
            // Reached top of ladder -> snap cleanly onto top!
            this.onLadder = false;
            this.y = (Math.floor((this.bottom - 6) / TILE)) * TILE - this.h;
            this.vy = 0;
            this.grounded = true;
          } else if (moveY > 0 && (room.isSolid(txCenter, Math.floor(this.bottom / TILE)) || (!room.isLadder(txCenter, feetTy) && !room.isLadder(txCenter, headTy)))) {
            this.onLadder = false;
            this.vy = 0;
          }
        }

        if (inp.firePressed && this.shootCooldown <= 0) {
          if (projSys.spawnPlayerWeapon(this, room, (w, c) => this.consumeEnergy(w, c))) {
            this.shootCooldown = WEAPONS[this.weapon].cooldown;
          }
        }
        return;
      }

      // Horizontal Movement
      if (this.knockbackTimer <= 0 && this.stunTimer <= 0) {
        const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        if (moveDir !== 0) this.facing = moveDir;
        if (this.onIce && this.grounded) {
          this.vx += moveDir * PHYS.ICE_ACCEL * dt;
          if (moveDir === 0) this.vx *= Math.pow(PHYS.ICE_FRICTION, dt * 60);
          this.vx = Math.max(-PHYS.RUN_SPEED * 1.15, Math.min(PHYS.RUN_SPEED * 1.15, this.vx));
        } else {
          this.vx = moveDir * PHYS.RUN_SPEED;
        }
      } else if (this.stunTimer > 0) {
        this.vx *= 0.8;
      }

      // Jump buffering & coyote time
      if (this.grounded) this.coyoteTimer = PHYS.COYOTE_MS / 1000;
      else if (this.coyoteTimer > 0) this.coyoteTimer -= dt;

      if (inp.jumpPressed) this.jumpBufTimer = PHYS.JUMP_BUF_MS / 1000;
      else if (this.jumpBufTimer > 0) this.jumpBufTimer -= dt;

      if (this.jumpBufTimer > 0 && this.coyoteTimer > 0 && this.knockbackTimer <= 0 && this.stunTimer <= 0) {
        this.vy = PHYS.JUMP_VY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufTimer = 0;
        audio.sfx('jump');
      }

      if (inp.jumpReleased && this.vy < -140) {
        this.vy *= PHYS.JUMP_CUT;
      }

      // Gravity
      this.vy = Math.min(PHYS.MAX_FALL, this.vy + PHYS.GRAVITY * dt);

      // Fire weapon
      if (inp.firePressed && this.shootCooldown <= 0 && this.knockbackTimer <= 0 && this.stunTimer <= 0) {
        if (projSys.spawnPlayerWeapon(this, room, (w, c) => this.consumeEnergy(w, c))) {
          this.shootCooldown = WEAPONS[this.weapon].cooldown;
        }
      }

      // Apply Horizontal & Solid Collision
      this.x += this.vx * dt;
      this.resolveHorizontal(room, onRoomExit);

      // Apply Vertical & Solid / Platform / Bridge / Frozen Enemy Collision
      const wasGrounded = this.grounded;
      this.grounded = false;
      this.onIce = false;
      const prevBottom = this.bottom;
      this.y += this.vy * dt;
      this.resolveVertical(room, prevBottom, projSys.bridges);

      if (!wasGrounded && this.grounded && this.vy === 0) {
        audio.sfx('land');
      }

      if (Math.abs(this.vx) > 20 && this.grounded) {
        this.animTimer += dt;
      }

      // Pit death / down room transition
      if (this.y > ROOM_ROWS * TILE + 24) {
        if (room.exits?.down !== undefined) {
          onRoomExit('down', this.cx);
          return;
        }
        onStageHazard('pit');
        return;
      }

      // Check hazard tiles (spikes / lava / high-voltage electrodes)
      const hLeft = Math.floor((this.x + 4) / TILE);
      const hRight = Math.floor((this.x + this.w - 4) / TILE);
      const hTop = Math.floor((this.y + 8) / TILE);
      const hBot = Math.floor((this.bottom - 3) / TILE);
      for (let ty = hTop; ty <= hBot; ty++) {
        for (let tx = hLeft; tx <= hRight; tx++) {
          if (room.grid[ty]?.[tx] === TILE_TYPES.SPIKE) {
            onStageHazard('spike');
            return;
          }
        }
      }
    },

    resolveHorizontal(room, onRoomExit) {
      // Check boss door touch on right edge
      const rTx = Math.floor((this.x + this.w) / TILE);
      const tTop = Math.floor((this.y + 4) / TILE);
      const tBot = Math.floor((this.bottom - 4) / TILE);
      if (room.exits?.bossDoor !== undefined) {
        for (let ty = tTop; ty <= tBot; ty++) {
          if (room.grid[ty]?.[rTx] === TILE_TYPES.BOSS_DOOR) {
            onRoomExit('bossDoor', this.bottom);
            return;
          }
        }
      }

      // Check room right/left boundary exit
      if (this.x + this.w > room.width * TILE - 4 && room.exits?.right !== undefined && !room.lockedExit) {
        onRoomExit('right', this.bottom);
        return;
      }
      if (this.x < 4 && room.exits?.left !== undefined && !room.isBossRoom) {
        onRoomExit('left', this.bottom);
        return;
      }

      // Solid tiles
      const leftTx = Math.floor(this.x / TILE);
      const rightTx = Math.floor((this.x + this.w - 0.01) / TILE);
      for (let ty = tTop; ty <= tBot; ty++) {
        for (let tx = leftTx; tx <= rightTx; tx++) {
          if (room.isSolid(tx, ty)) {
            if (this.vx > 0) {
              this.x = tx * TILE - this.w;
              this.vx = 0;
            } else if (this.vx < 0) {
              this.x = (tx + 1) * TILE;
              this.vx = 0;
            }
          }
        }
      }
      // Clamp outer edges if no exit
      if (this.x < 0) { this.x = 0; this.vx = 0; }
      if (this.x + this.w > room.width * TILE) { this.x = room.width * TILE - this.w; this.vx = 0; }
    },

    resolveVertical(room, prevBottom, bridges) {
      const leftTx = Math.floor((this.x + 2) / TILE);
      const rightTx = Math.floor((this.x + this.w - 2) / TILE);
      const topTy = Math.floor(this.y / TILE);
      const botTy = Math.floor((this.bottom - 0.01) / TILE);

      // Solid terrain
      for (let ty = topTy; ty <= botTy; ty++) {
        for (let tx = leftTx; tx <= rightTx; tx++) {
          if (room.isSolid(tx, ty)) {
            if (this.vy >= 0) {
              this.y = ty * TILE - this.h;
              this.vy = 0;
              this.grounded = true;
              if (room.grid[ty]?.[tx] === TILE_TYPES.ICE) this.onIce = true;
            } else if (this.vy < 0) {
              this.y = (ty + 1) * TILE;
              this.vy = 0;
            }
          } else if (this.vy >= 0 && room.isLadder(tx, ty) && !room.isLadder(tx, ty - 1)) {
            // One-way ladder top platform
            const topY = ty * TILE;
            if (prevBottom <= topY + 7 && this.bottom >= topY) {
              this.y = topY - this.h;
              this.vy = 0;
              this.grounded = true;
            }
          }
        }
      }

      // Moving platforms, rail carts & Magnet Bridges (one-way top landing)
      if (this.vy >= 0) {
        const plats = [
          ...room.movingPlats,
          ...room.railCarts.filter((c) => c.dropTimer <= 0),
          ...bridges,
        ];
        for (const p of plats) {
          if (this.x + this.w > p.x + 2 && this.x < p.x + p.w - 2) {
            if (prevBottom <= p.y + 10 && this.bottom >= p.y) {
              this.y = p.y - this.h;
              this.vy = 0;
              this.grounded = true;
              if (p.dx) this.x += p.dx;
            }
          }
        }
      }
    },
  };

  return player;
}
