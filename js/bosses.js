// 6 Kabasakal Commanders + Fortress Sludge Guardian + 2-Phase Dr. Kabasakal Dreadnought Final Boss
import { MAX_HP, TILE, BOSS_DAMAGE } from './config.js';

export function createBoss(bossId, roomWidth) {
  const arenaLeft = TILE + 6;
  const arenaRight = (roomWidth - 1) * TILE - 6;
  const floorY = 13 * TILE;

  const isBig = bossId === 'dr_kabasakal' || bossId === 'guardian';
  const boss = {
    id: bossId,
    spriteKey: bossId,
    x: arenaRight - (isBig ? 120 : 88),
    y: TILE * 2,
    w: isBig ? 74 : 52,
    h: isBig ? 104 : 74,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: 0,           // Fills up to MAX_HP during intro
    displayHp: 0,
    maxHp: MAX_HP,
    phase: 1,        // Dr. Kabasakal has Phase 1 + Phase 2!
    pose: bossId === 'dr_kabasakal' ? 'phase1' : bossId === 'guardian' ? 'closed' : 'intro',
    intro: true,
    introStep: 'drop', // 'drop' -> 'fill' -> done
    timer: 0,
    aiState: 'idle',
    aiTimer: 0,
    flashTimer: 0,
    dead: false,
    defeatTimer: 0,
    surrendered: false,
    invulnTimer: 0,
    dmgContact: isBig ? 6 : 5,

    // Fortress Guardian blob swarm state
    blobs: [],
    guardianSide: 1, // 1 = right, -1 = left

    get cx() { return this.x + this.w * 0.5; },
    get cy() { return this.y + this.h * 0.5; },
    get bottom() { return this.y + this.h; },

    hit(weaponId, baseDmg = 2) {
      if (this.dead || this.intro) return 'ignore';
      if (this.id === 'guardian' && this.aiState !== 'eye_open') {
        return 'deflect';
      }
      if (this.invulnTimer > 0) return 'ignore';

      const tableKey = this.id === 'dr_kabasakal'
        ? (this.phase === 1 ? 'dr_kabasakal1' : 'dr_kabasakal2')
        : this.id;
      const table = BOSS_DAMAGE[tableKey] || {};
      const dmg = table[weaponId] !== undefined ? table[weaponId] : baseDmg;

      if (dmg <= 0) return 'deflect';

      this.hp = Math.max(0, this.hp - dmg);
      this.displayHp = this.hp;
      this.flashTimer = 0.11;
      this.invulnTimer = 0.24;

      if (this.hp <= 0) {
        if (this.id === 'dr_kabasakal' && this.phase === 1) {
          return 'phase2';
        }
        this.dead = true;
        this.defeatTimer = this.id === 'dr_kabasakal' ? 2.6 : 1.9;
        if (this.id === 'dr_kabasakal') {
          this.surrendered = true;
          this.pose = 'surrender';
        }
        return 'killed';
      }
      return 'hit';
    },

    triggerPhase2(audio, projSys, onShake) {
      this.phase = 2;
      this.hp = MAX_HP;
      this.displayHp = MAX_HP;
      this.pose = 'phase2';
      this.aiState = 'hover';
      this.aiTimer = 0;
      this.invulnTimer = 1.0;
      audio.sfx('explosion');
      onShake(0.45, 9);
      for (let k = 0; k < 5; k++) {
        projSys.spawnExplosion(
          this.cx + (Math.random() - 0.5) * 60,
          this.cy + (Math.random() - 0.5) * 60,
          true
        );
      }
    },

    update(dt, player, room, projSys, audio, onShake) {
      if (this.flashTimer > 0) this.flashTimer -= dt;
      if (this.invulnTimer > 0) this.invulnTimer -= dt;

      if (this.dead) {
        this.defeatTimer -= dt;
        return;
      }

      // Intro: drop to floor -> fill HP segments smoothly
      if (this.intro) {
        if (this.introStep === 'drop') {
          if (this.id === 'dr_kabasakal') {
            this.y += 220 * dt;
            if (this.y >= TILE * 5) {
              this.y = TILE * 5;
              this.introStep = 'fill';
              this.timer = 0;
            }
          } else {
            this.vy = Math.min(620, this.vy + 1400 * dt);
            this.y += this.vy * dt;
            if (this.bottom >= floorY) {
              this.y = floorY - this.h;
              this.vy = 0;
              this.introStep = 'fill';
              this.timer = 0;
              onShake(0.16, 4);
              audio.sfx('land');
            }
          }
        } else if (this.introStep === 'fill') {
          this.timer += dt;
          const targetHp = Math.min(MAX_HP, Math.floor(this.timer * 34));
          if (targetHp > this.hp) {
            this.hp = targetHp;
            this.displayHp = targetHp;
            audio.sfx('hp_tick');
          }
          if (this.hp >= MAX_HP) {
            this.intro = false;
            this.aiTimer = 0;
            this.aiState = 'ready';
          }
        }
        return;
      }

      const dx = player.cx - this.cx;
      this.facing = dx >= 0 ? 1 : -1;
      this.aiTimer += dt;

      if (this.id === 'makas') this.aiMakas(dt, player, projSys, audio);
      else if (this.id === 'kaya') this.aiKaya(dt, player, projSys, audio, onShake);
      else if (this.id === 'bomba') this.aiBomba(dt, player, projSys, audio);
      else if (this.id === 'ates') this.aiAtes(dt, player, projSys, audio);
      else if (this.id === 'buz') this.aiBuz(dt, player, projSys, audio);
      else if (this.id === 'simsek') this.aiSimsek(dt, player, projSys, audio);
      else if (this.id === 'guardian') this.aiGuardian(dt, player, projSys, audio);
      else if (this.id === 'dr_kabasakal') this.aiDrKabasakal(dt, player, projSys, audio);

      // Physics for grounded/jumping bosses
      if (this.id !== 'dr_kabasakal' && this.id !== 'guardian') {
        this.vy = Math.min(680, this.vy + 1480 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.x < arenaLeft) { this.x = arenaLeft; this.vx = Math.abs(this.vx); }
        if (this.x + this.w > arenaRight) { this.x = arenaRight - this.w; this.vx = -Math.abs(this.vx); }

        if (this.bottom >= floorY) {
          const hitHard = this.vy > 360;
          this.y = floorY - this.h;
          this.vy = 0;
          if (hitHard && this.id === 'kaya') {
            onShake(0.32, 7);
            audio.sfx('boulder_smash');
            if (player.grounded) {
              player.stunTimer = 0.55;
            }
          }
        }
      }
    },

    aiMakas(dt, player, projSys, audio) {
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        this.vx = this.facing * 145;
        if (this.aiTimer > 0.75) {
          this.aiState = 'windup';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'windup') {
        this.pose = 'windup';
        if (this.aiTimer > 0.35) {
          this.aiState = 'throw';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('shears');
          const dx = player.cx - this.cx;
          const dy = player.cy - this.cy;
          const d = Math.hypot(dx, dy) || 1;
          projSys.spawnEnemyShot(this.cx + this.facing * 20, this.cy - 6, (dx / d) * 320, (dy / d) * 320, {
            r: 13, damage: 4, life: 2.2, sprite: 'proj_shears1', boomerang: true, returnTarget: this,
          });
        }
      } else if (this.aiState === 'throw') {
        if (this.aiTimer > 0.32) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -520;
          this.vx = this.facing * 185;
          this.pose = 'jump';
        }
      } else if (this.aiState === 'leap') {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.3) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiKaya(dt, player, projSys, audio, onShake) {
      void onShake;
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        this.vx = this.facing * 95;
        if (this.aiTimer > 0.9) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -560;
          this.vx = this.facing * 130;
        }
      } else if (this.aiState === 'leap') {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.3) {
          this.aiState = 'windup';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'windup') {
        this.pose = 'windup';
        if (this.aiTimer > 0.55) {
          this.aiState = 'throw';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('boulder_lift');
          projSys.spawnEnemyShot(this.cx + this.facing * 22, this.cy - 18, this.facing * 290, -210, {
            gravity: 660, r: 16, damage: 5, life: 2.4, sprite: 'proj_boulder', splitShards: true,
          });
        }
      } else {
        if (this.aiTimer > 0.45) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiBomba(dt, player, projSys, audio) {
      const dist = Math.abs(player.cx - this.cx);
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        // Try to keep tactical distance
        this.vx = dist < 170 ? -this.facing * 130 : this.facing * 110;
        if (this.aiTimer > 0.75) {
          this.aiState = 'windup';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'windup') {
        this.pose = 'windup';
        if (this.aiTimer > 0.42) {
          this.aiState = 'throw';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('bomb_throw');
          projSys.spawnEnemyShot(this.cx + this.facing * 16, this.cy - 10, this.facing * 220, -430, {
            gravity: 820, r: 12, damage: 4, life: 2.2, sprite: 'proj_bomb', bombBlast: true,
          });
          projSys.spawnEnemyShot(this.cx + this.facing * 16, this.cy - 10, this.facing * 320, -370, {
            gravity: 820, r: 12, damage: 4, life: 2.2, sprite: 'proj_bomb', bombBlast: true,
          });
        }
      } else if (this.aiState === 'throw') {
        if (this.aiTimer > 0.35) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -565;
          this.vx = (this.cx > 480 ? -1 : 1) * 165;
        }
      } else {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.35) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiAtes(dt, player, projSys, audio) {
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        this.vx = this.facing * 135;
        if (this.aiTimer > 0.85) {
          this.aiState = 'charge';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'charge') {
        this.pose = 'windup';
        if (this.aiTimer > 0.4) {
          this.aiState = 'fire';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('fire_storm');
          projSys.spawnEnemyShot(this.cx + this.facing * 26, this.cy - 4, this.facing * 350, 0, {
            r: 15, damage: 4, life: 2.2, sprite: 'proj_fireball',
          });
          projSys.spawnEnemyShot(this.cx + this.facing * 22, this.bottom - 14, this.facing * 240, 0, {
            r: 11, damage: 3, life: 2.2, sprite: 'proj_fireball',
          });
        }
      } else if (this.aiState === 'fire') {
        if (this.aiTimer > 0.45) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -490;
          this.vx = this.facing * 160;
        }
      } else {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.3) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiBuz(dt, player, projSys, audio) {
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        this.vx = this.facing * 115;
        if (this.aiTimer > 0.9) {
          this.aiState = 'charge';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'charge') {
        this.pose = 'windup';
        if (this.aiTimer > 0.45) {
          this.aiState = 'fire';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('ice_slash');
          for (const dyOff of [-22, 0, 22]) {
            projSys.spawnEnemyShot(this.cx + this.facing * 20, this.cy + dyOff, this.facing * 320, dyOff * 1.4, {
              r: 12, damage: 3, life: 2.0, sprite: 'proj_ice_blade',
            });
          }
        }
      } else if (this.aiState === 'fire') {
        if (this.aiTimer > 0.4) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -530;
          this.vx = (this.cx > 480 ? -1 : 1) * 145;
        }
      } else {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.3) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiSimsek(dt, player, projSys, audio) {
      if (this.aiState === 'ready') {
        this.pose = 'walk';
        this.vx = this.facing * 205;
        if (this.aiTimer > 0.65) {
          this.aiState = 'charge';
          this.aiTimer = 0;
          this.vx = 0;
        }
      } else if (this.aiState === 'charge') {
        this.pose = 'windup';
        if (this.aiTimer > 0.34) {
          this.aiState = 'fire';
          this.aiTimer = 0;
          this.pose = 'attack';
          audio.sfx('thunder');
          projSys.spawnEnemyShot(this.cx + this.facing * 22, this.cy - 6, this.facing * 410, 0, {
            r: 13, damage: 4, life: 2.0, sprite: 'proj_thunder',
          });
          projSys.spawnEnemyShot(this.cx + this.facing * 22, this.cy - 6, this.facing * 330, -140, {
            r: 11, damage: 4, life: 2.0, sprite: 'proj_thunder',
          });
        }
      } else if (this.aiState === 'fire') {
        if (this.aiTimer > 0.32) {
          this.aiState = 'leap';
          this.aiTimer = 0;
          this.vy = -550;
          this.vx = this.facing * 210;
        }
      } else {
        this.pose = 'jump';
        if (this.y + this.h >= 13 * TILE - 2 && this.vy >= 0 && this.aiTimer > 0.25) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiGuardian(dt, player, projSys, audio) {
      // Iron Anchor-Sludge Guardian (Yellow Devil homage!)
      const leftPos = TILE * 2;
      const rightPos = arenaRight - this.w - TILE;
      if (this.aiState === 'ready' || this.aiState === 'idle') {
        this.pose = 'closed';
        this.aiState = 'splitting';
        this.aiTimer = 0;
        this.blobs = [];
        const heights = [12, 10, 12, 9, 11, 12, 10];
        const startX = this.guardianSide > 0 ? rightPos : leftPos;
        const endX = this.guardianSide > 0 ? leftPos : rightPos;
        heights.forEach((rowH, idx) => {
          this.blobs.push({
            x: startX,
            y: rowH * TILE - 16,
            targetX: endX,
            delay: idx * 0.26,
            active: false,
            done: false,
          });
        });
      } else if (this.aiState === 'splitting') {
        this.pose = 'closed';
        let allDone = true;
        for (const b of this.blobs) {
          if (this.aiTimer >= b.delay && !b.done) {
            b.active = true;
            const dir = Math.sign(b.targetX - b.x);
            b.x += dir * 420 * dt;
            if ((dir > 0 && b.x >= b.targetX) || (dir < 0 && b.x <= b.targetX)) {
              b.x = b.targetX;
              b.done = true;
              audio.sfx('land');
            }
          }
          if (!b.done) allDone = false;
        }
        if (allDone) {
          this.guardianSide = -this.guardianSide;
          this.x = this.guardianSide > 0 ? rightPos : leftPos;
          this.y = floorY - this.h;
          this.facing = this.guardianSide > 0 ? -1 : 1;
          this.aiState = 'eye_open';
          this.aiTimer = 0;
          this.pose = 'eye_open';
        }
      } else if (this.aiState === 'eye_open') {
        this.pose = 'eye_open';
        if (this.aiTimer > 0.7 && this.aiTimer - dt <= 0.7) {
          const ang = Math.atan2(player.cy - this.cy, player.cx - this.cx);
          audio.sfx('shoot');
          projSys.spawnEnemyShot(this.cx, this.cy - 10, Math.cos(ang) * 260, Math.sin(ang) * 260, {
            r: 10, damage: 4, life: 2.5, color: '#facc15',
          });
        }
        if (this.aiTimer > 2.0) {
          this.aiState = 'ready';
          this.aiTimer = 0;
        }
      }
    },

    aiDrKabasakal(dt, player, projSys, audio) {
      const centerX = (arenaLeft + arenaRight) * 0.5 - this.w * 0.5;
      if (this.phase === 1) {
        this.pose = this.aiState === 'fire' ? 'fire' : 'phase1';
        this.x = centerX + Math.sin(this.aiTimer * 1.15) * 270;
        this.y = TILE * 4.2 + Math.cos(this.aiTimer * 2.1) * 58;
        const tmod = this.aiTimer % 2.4;
        this.aiState = tmod > 1.5 ? 'fire' : 'hover';
        if (tmod - dt < 1.75 && tmod >= 1.75) {
          audio.sfx('explosion');
          const ang = Math.atan2(player.cy - this.cy, player.cx - this.cx);
          projSys.spawnEnemyShot(this.cx, this.cy + 10, Math.cos(ang) * 290, Math.sin(ang) * 290, {
            r: 11, damage: 4, life: 2.8, sprite: 'proj_bomb',
          });
          projSys.spawnEnemyShot(this.cx, this.cy - 30, Math.cos(ang - 0.25) * 260, Math.sin(ang - 0.25) * 260, {
            r: 9, damage: 3, life: 2.8, sprite: 'proj_fireball',
          });
        }
      } else {
        // Phase 2: Exposed Reactor Core — faster figure-8 & thunder/spiral barrages
        this.pose = 'phase2';
        this.x = centerX + Math.sin(this.aiTimer * 1.65) * 310;
        this.y = TILE * 4.5 + Math.sin(this.aiTimer * 3.3) * 85;
        const tmod = this.aiTimer % 1.9;
        if (tmod - dt < 1.1 && tmod >= 1.1) {
          audio.sfx('thunder');
          const baseAng = Math.atan2(player.cy - this.cy, player.cx - this.cx);
          for (const off of [-0.35, 0, 0.35]) {
            projSys.spawnEnemyShot(this.cx, this.cy, Math.cos(baseAng + off) * 310, Math.sin(baseAng + off) * 310, {
              r: 10, damage: 4, life: 2.8, sprite: 'proj_thunder',
            });
          }
        }
      }
    },
  };

  return boss;
}
