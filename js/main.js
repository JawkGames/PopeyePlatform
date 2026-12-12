// Application Entry Point: Assets Boot, 60 FPS Fixed-Timestep Loop & ?debug Inspection Hooks
import { VIEW_W, VIEW_H, STAGES } from './config.js';
import { loadSave, writeSave } from './save.js';
import { createI18n } from './i18n.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { loadAllAssets } from './sprites.js';
import { createUI } from './ui.js';
import { createGame } from './game.js';

async function boot() {
  const save = loadSave();
  const i18n = createI18n(save.lang);
  const audio = createAudio(save.muted);
  const input = createInput();

  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  let game = null;
  const ui = createUI(save, i18n, audio, input, {
    onSelectStage(sid) {
      game.startStage(sid, true);
    },
    onToggleWeaponMenu() {
      if (!game.isActive()) return;
      ui.openWeaponMenu(game.player, (wid) => game.selectWeapon(wid));
    },
    onCloseWeaponMenu() {
      ui.closeWeaponMenu();
      game.closeWeaponMenu();
    },
    onTogglePause() {
      if (!game.isActive()) return;
      game.setPaused(true);
      showPause();
    },
  });

  function showPause() {
    ui.showPauseModal(
      () => game.setPaused(false),
      () => { const sid = game.getDebugState().stageId; game.startStage(sid, true); },
      () => { game.stop(); ui.renderStageSelect(); },
      () => { game.stop(); ui.showMenu(); },
    );
  }

  game = createGame(canvas, input, audio, save, i18n, {
    onHudUpdate: (snap) => ui.updateHud(snap),
    onToast: (msg) => ui.showToast(msg),
    onPauseChange: (paused) => {
      if (paused) showPause();
      else ui.hideModals();
    },
    onWeaponMenuChange: (open, player) => {
      if (open) ui.openWeaponMenu(player, (wid) => game.selectWeapon(wid));
      else ui.closeWeaponMenu();
    },
    onStageClear: ({ stageId, unlockedWeapon }) => {
      const wasSix = save.defeated.length === 6;
      ui.showWeaponGet(unlockedWeapon, () => {
        ui.renderStageSelect();
        if (wasSix) ui.showToast(i18n.t('fortressUnlocked'));
      });
      void stageId;
    },
    onGameOver: (finalScore) => {
      ui.showGameOverModal(
        finalScore,
        () => {
          const sid = game.getDebugState().stageId;
          ui.showOnly('game');
          game.startStage(sid, false);
        },
        () => ui.renderStageSelect(),
      );
    },
    onGrandVictory: (stats) => {
      ui.showGrandVictory(stats, () => {
        ui.showMenu();
      });
    },
  });

  // Load cover + all 2.5D spritesheets + backgrounds
  await loadAllAssets((p) => ui.setLoadProgress(p));
  ui.setLoadProgress(1);
  setTimeout(() => ui.showMenu(), 240);

  // Expose ?debug helpers and clickable test bar (ONLY when ?debug is present)
  if (location.search.includes('debug')) {
    const dbg = {
      game,
      ui,
      save,
      unlockAll() {
        save.defeated = ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek'];
        save.hasKopru = true;
        writeSave(save);
        for (const w of ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek', 'kopru']) {
          game.player.unlockedWeapons.add(w);
        }
        ui.updateHud(game.getHudSnapshot());
      },
      gotoSelect() {
        game.stop();
        ui.hideModals();
        ui.renderStageSelect();
      },
      gotoStage(sid) {
        if (!STAGES[sid]) throw new Error('Invalid stage: ' + sid);
        ui.hideModals();
        ui.showOnly('game');
        game.startStage(sid, true);
      },
      gotoBoss() {
        game.gotoBoss();
      },
      winBoss() {
        game.defeatCurrentBoss();
      },
      setGod(v) {
        game.player.godMode = Boolean(v);
      },
      state: () => game.getDebugState(),
    };
    window.__popeye = dbg;

    const bar = document.createElement('div');
    bar.id = 'debugBar';
    bar.style.cssText = 'position:absolute;left:50%;bottom:6px;transform:translateX(-50%);z-index:50;display:flex;gap:4px;background:rgba(0,0,0,0.75);padding:3px 6px;border-radius:6px;font-size:11px;';
    const btns = [
      ['D:UnlockAll', () => { dbg.unlockAll(); dbg.setGod(true); ui.showToast('DEBUG: All Unlocked + God'); }],
      ['D:Kaya', () => { dbg.unlockAll(); dbg.setGod(true); dbg.gotoStage('kaya'); }],
      ['D:Boss', () => { dbg.setGod(true); dbg.gotoBoss(); }],
      ['D:WinBoss', () => dbg.winBoss()],
      ['D:Select', () => dbg.gotoSelect()],
      ['D:Fortress', () => { dbg.unlockAll(); dbg.setGod(true); dbg.gotoStage('fortress'); }],
    ];
    for (const [label, fn] of btns) {
      const b = document.createElement('button');
      b.textContent = label;
      b.dataset.dbg = label;
      b.style.cssText = 'padding:2px 6px;background:#334155;color:#fde047;border:1px solid #64748b;border-radius:4px;cursor:pointer;font-size:10px;font-weight:700;';
      b.onclick = fn;
      bar.appendChild(b);
    }
    document.getElementById('stageFrame').appendChild(bar);
  }

  // Fixed-timestep 60 FPS loop
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      game.update(STEP);
      acc -= STEP;
    }
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
