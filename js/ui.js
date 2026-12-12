// Screen Coordinator: Loading, Main Menu, 3x3 Stage Select, Boss Intro, HUD, Weapon Modal, Weapon Get & Victory
import { STAGES, STAGE_SLOTS, WEAPONS, WEAPON_ORDER, MAX_EN } from './config.js';
import { getUIUrl, drawBoss, drawPopeye, drawFxProp } from './sprites.js';
import { writeSave, resetProgress } from './save.js';

export function createUI(save, i18n, audio, input, handlers) {
  const $ = (id) => document.getElementById(id);

  const screens = {
    loading: $('loading'),
    menu: $('menu'),
    select: $('select'),
    bossIntro: $('bossIntro'),
    weaponGet: $('weaponGet'),
    victory: $('victory'),
  };

  let curScreen = 'loading';
  let introAnimId = null;
  let wgetAnimId = null;
  let victoryAnimId = null;
  let focusedStageId = 'makas';

  function showOnly(name) {
    curScreen = name;
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle('hidden', k !== name);
    });
    const inGame = name === 'game';
    $('hud').classList.toggle('hidden', !inGame);
    updateTouchVisibility(inGame);
    if (name !== 'bossIntro' && introAnimId) { cancelAnimationFrame(introAnimId); introAnimId = null; }
    if (name !== 'weaponGet' && wgetAnimId) { cancelAnimationFrame(wgetAnimId); wgetAnimId = null; }
    if (name !== 'victory' && victoryAnimId) { cancelAnimationFrame(victoryAnimId); victoryAnimId = null; }
  }

  function updateTouchVisibility(inGame) {
    const isTouchCapable = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    const show = inGame && (save.touchMode === 'on' || (save.touchMode === 'auto' && isTouchCapable));
    $('touch').classList.toggle('hidden', !show);
  }

  function setLoadProgress(p) {
    const pct = Math.max(0, Math.min(100, Math.round(p * 100)));
    $('loadFill').style.width = `${pct}%`;
    $('coverReveal').style.setProperty('--p', `${pct}%`);
    $('loadText').textContent = i18n.t('loading');
  }

  function refreshTexts() {
    $('logoSub').textContent = i18n.t('subtitle');
    $('logoTitle').innerHTML = i18n.lang === 'tr'
      ? 'POPEYE:<br><span>KABASAKAL İSTİLASI</span>'
      : 'POPEYE:<br><span>BLUTO INVASION</span>';
    $('btnContinue').textContent = i18n.t('continueGame');
    $('btnPlay').textContent = i18n.t('play');
    $('btnHowto').textContent = i18n.t('howto');
    $('btnLang').textContent = i18n.t('langName');
    $('btnSoundMenu').textContent = save.muted ? i18n.t('soundOff') : i18n.t('soundOn');
    $('btnTouchMenu').textContent = save.touchMode === 'on' ? i18n.t('touchOn') : i18n.t('touchOff');
    $('menuCredits').textContent = i18n.t('credits');
    $('btnContinue').classList.toggle('hidden', save.defeated.length === 0);

    $('selectTitle').textContent = i18n.t('selectTitle');
    $('selectHint').textContent = i18n.t('selectHint');
    $('hudScoreLabel').textContent = i18n.t('scoreLabel');
    $('hudLivesLabel').textContent = i18n.t('livesLabel');
    $('weaponMenuTitle').textContent = i18n.t('weaponMenuTitle');
    $('weaponMenuHint').textContent = i18n.t('weaponMenuHint');
    $('btnHudSound').textContent = save.muted ? '🔇' : '🔊';
  }

  function showMenu() {
    refreshTexts();
    showOnly('menu');
    audio.playMusic('menu');
  }

  function renderStageSelect() {
    refreshTexts();
    const defeatedSet = new Set(save.defeated);
    const fortressReady = defeatedSet.size >= 6;
    $('selectProgress').textContent = `${defeatedSet.size} / 6`;

    const grid = $('selectGrid');
    grid.innerHTML = '';

    // 3x3 cells: row 0 [makas, kaya, bomba], row 1 [ates, fortress, buz], row 2 [arsenal, simsek, hint]
    const cells = [
      'makas', 'kaya', 'bomba',
      'ates', 'fortress', 'buz',
      '_arsenal', 'simsek', '_info',
    ];

    for (const cellKey of cells) {
      if (cellKey === '_arsenal') {
        const box = document.createElement('div');
        box.className = 'info-slot';
        box.innerHTML = `<h4>POPEYE ARSENAL</h4><div class="arsenal-row"></div>`;
        const row = box.querySelector('.arsenal-row');
        for (const wid of WEAPON_ORDER) {
          const img = document.createElement('img');
          img.src = getUIUrl(WEAPONS[wid].icon);
          const unlocked = wid === 'classic' || (wid === 'kopru' ? save.hasKopru : defeatedSet.has(wid));
          img.className = unlocked ? '' : 'dim';
          img.title = i18n.t(`weapons.${wid}.name`);
          row.appendChild(img);
        }
        grid.appendChild(box);
        continue;
      }

      if (cellKey === '_info') {
        const box = document.createElement('div');
        box.className = 'info-slot';
        box.id = 'selectInfoBox';
        grid.appendChild(box);
        updateSelectInfoBox(focusedStageId);
        continue;
      }

      const st = STAGES[cellKey];
      const isFinal = Boolean(st.isFinal);
      const locked = isFinal && !fortressReady;
      const cleared = isFinal ? save.gameCleared : defeatedSet.has(cellKey);
      const copy = i18n.t(`stages.${cellKey}`);

      const btn = document.createElement('button');
      btn.className = 'boss-card' + (cleared ? ' cleared' : '') + (locked ? ' locked' : '') + (isFinal && fortressReady ? ' fortress-ready' : '');
      btn.dataset.stage = cellKey;
      btn.innerHTML = `
        <img class="port" src="${getUIUrl(st.portrait)}" alt="${copy.boss}">
        <div class="boss-meta">
          <div class="boss-stage">${copy.name}</div>
          <div class="boss-name">${copy.boss}</div>
          <div class="boss-sub">${locked ? i18n.t('fortressLocked') : copy.sub}</div>
          ${cleared ? `<div class="boss-tag">${!isFinal ? `<img src="${getUIUrl(WEAPONS[st.unlockWeapon].icon)}">` : ''}${i18n.t('defeated')}</div>` : ''}
        </div>
      `;
      btn.addEventListener('mouseenter', () => {
        focusedStageId = cellKey;
        updateSelectInfoBox(cellKey);
      });
      btn.addEventListener('click', () => {
        audio.unlock();
        if (locked) {
          audio.sfx('deflect');
          showToast(i18n.t('fortressLocked'));
          return;
        }
        audio.sfx('menu_select');
        playBossIntro(cellKey, () => handlers.onSelectStage(cellKey));
      });
      grid.appendChild(btn);
    }
    showOnly('select');
    audio.playMusic('select');
  }

  function updateSelectInfoBox(sid) {
    const box = $('selectInfoBox');
    if (!box) return;
    const st = STAGES[sid];
    const copy = i18n.t(`stages.${sid}`);
    const weakWeapon = st.weakness;
    const known = save.defeated.includes(sid) || save.defeated.includes(weakWeapon);
    const weakText = known ? i18n.t(`weapons.${weakWeapon}.skill`) : i18n.t('unknown');
    box.innerHTML = `
      <h4>${copy.boss}</h4>
      <div>${copy.name}</div>
      <div style="color:#fde047">${i18n.t('weaknessHint')}: <strong>${weakText}</strong></div>
      ${save.bestScore > 0 ? `<div style="color:#94a3b8">${i18n.t('scoreLabel')}: ${save.bestScore}</div>` : ''}
    `;
  }

  function playBossIntro(sid, done) {
    const st = STAGES[sid];
    const copy = i18n.t(`stages.${sid}`);
    $('introStageName').textContent = copy.name;
    $('introBossName').textContent = copy.boss;
    $('introBossSub').textContent = copy.sub;
    showOnly('bossIntro');

    const c = $('bossIntroCanvas');
    const cctx = c.getContext('2d');
    const start = performance.now();
    const dur = 1650;

    function tick(now) {
      const t = (now - start) / 1000;
      cctx.clearRect(0, 0, c.width, c.height);
      const y = Math.min(340, 60 + t * 720);
      const pose = t < 0.45 ? 'jump' : t < 0.9 ? 'intro' : 'windup';
      const bossKey = st.isFinal ? 'dr_kabasakal' : st.bossId;
      const pName = st.isFinal ? 'phase1' : pose;
      drawBoss(cctx, bossKey, pName, -1, 480, y, st.isFinal ? 210 : 185, false);
      if (now - start < dur) {
        introAnimId = requestAnimationFrame(tick);
      } else {
        showOnly('game');
        done();
      }
    }
    introAnimId = requestAnimationFrame(tick);
  }

  function updateHud(snap) {
    if (!snap || !snap.stageId) return;
    $('hudStage').textContent = i18n.t(`stages.${snap.stageId}.name`);
    $('hudScore').textContent = String(snap.score).padStart(6, '0');
    $('hudLives').textContent = String(snap.lives);
  }

  function openWeaponMenu(player, onSelect) {
    const grid = $('weaponGrid');
    grid.innerHTML = '';
    for (const wid of WEAPON_ORDER) {
      const spec = WEAPONS[wid];
      const unlocked = player.unlockedWeapons.has(wid);
      const wCopy = i18n.t(`weapons.${wid}`);
      const en = player.energy[wid] ?? MAX_EN;
      const pct = wid === 'classic' ? 100 : Math.round((en / MAX_EN) * 100);

      const card = document.createElement('button');
      card.className = 'w-card' + (player.weapon === wid ? ' active' : '') + (!unlocked ? ' locked' : '');
      card.innerHTML = `
        <img src="${getUIUrl(spec.icon)}" alt="">
        <div class="w-info">
          <div class="w-name">${wCopy.name}</div>
          <div class="w-skill">${unlocked ? wCopy.skill : i18n.t('lockedSlot')}</div>
          <div class="w-desc">${unlocked ? wCopy.desc : ''}</div>
          <div class="w-bar"><div class="w-bar-fill" style="width:${pct}%;background:${spec.color}"></div></div>
        </div>
      `;
      card.addEventListener('click', () => {
        if (!unlocked) return;
        audio.sfx('menu_select');
        $('weaponModal').classList.add('hidden');
        onSelect(wid);
      });
      grid.appendChild(card);
    }
    $('weaponModal').classList.remove('hidden');
  }

  function closeWeaponMenu() {
    $('weaponModal').classList.add('hidden');
  }

  function showWeaponGet(weaponId, onDone) {
    const spec = WEAPONS[weaponId];
    const wCopy = i18n.t(`weapons.${weaponId}`);
    $('wgetTitle').textContent = i18n.t('weaponGetTitle');
    $('wgetSub').textContent = i18n.t('weaponGetSub');
    $('wgetIcon').src = getUIUrl(spec.icon);
    $('wgetName').textContent = `${wCopy.name} — ${wCopy.skill}`;
    $('wgetDesc').textContent = wCopy.desc;
    $('btnWgetNext').textContent = i18n.t('resume');
    showOnly('weaponGet');

    const c = $('wgetCanvas');
    const cctx = c.getContext('2d');
    const t0 = performance.now();
    function tick(now) {
      const t = (now - t0) / 1000;
      cctx.clearRect(0, 0, c.width, c.height);
      const pose = Math.floor(t * 2) % 2 === 0 ? 'idle' : 'attack';
      drawPopeye(cctx, weaponId, pose, 1, 145, 195, false);
      drawFxProp(cctx, spec.projSprite, 290, 130 + Math.sin(t * 4) * 8, 72, 72, 1, t * 2);
      wgetAnimId = requestAnimationFrame(tick);
    }
    wgetAnimId = requestAnimationFrame(tick);

    const proceed = () => {
      audio.sfx('menu_select');
      onDone();
    };
    $('btnWgetNext').onclick = proceed;
  }

  function showGrandVictory(stats, onHome) {
    $('victoryTitle').textContent = i18n.t('victoryTitle');
    $('victoryStory').textContent = i18n.t('victoryStory');
    $('btnVictoryHome').textContent = i18n.t('playAgainTitle');
    const mins = Math.floor(stats.timeSec / 60);
    const secs = String(stats.timeSec % 60).padStart(2, '0');
    $('victoryStats').innerHTML = `
      <div>${i18n.t('finalScore')}: <span>${stats.score}</span></div>
      <div>${i18n.t('clearTime')}: <span>${mins}:${secs}</span></div>
      <div>${i18n.t('bossesCleared')}: <span>${stats.clearedCount}/6 + Dr. Kabasakal</span></div>
    `;
    showOnly('victory');

    const c = $('victoryCanvas');
    const cctx = c.getContext('2d');
    const t0 = performance.now();
    function tick(now) {
      const t = (now - t0) / 1000;
      cctx.clearRect(0, 0, c.width, c.height);
      cctx.save();
      cctx.translate(220, 210);
      cctx.scale(1.75, 1.75);
      drawPopeye(cctx, 'classic', Math.floor(t * 2.5) % 2 === 0 ? 'victory' : 'spinach_glow', 1, 0, 0, false);
      cctx.restore();
      drawBoss(cctx, 'dr_kabasakal', 'surrender', -1, 540, 210, 175, false);
      victoryAnimId = requestAnimationFrame(tick);
    }
    victoryAnimId = requestAnimationFrame(tick);

    $('btnVictoryHome').onclick = () => {
      audio.sfx('menu_select');
      onHome();
    };
  }

  function showPauseModal(onResume, onRestart, onSelect, onMenu) {
    $('modalBody').innerHTML = `
      <h3>${i18n.t('pauseTitle')}</h3>
      <div class="modal-actions">
        <button class="arcade-btn gold" id="mResume">${i18n.t('resume')}</button>
        <button class="arcade-btn" id="mRestart">${i18n.t('restartStage')}</button>
        <button class="arcade-btn" id="mSelect">${i18n.t('backSelect')}</button>
        <button class="arcade-btn" id="mMenu">${i18n.t('backMenu')}</button>
      </div>
    `;
    $('modal').classList.remove('hidden');
    $('mResume').onclick = () => { $('modal').classList.add('hidden'); onResume(); };
    $('mRestart').onclick = () => { $('modal').classList.add('hidden'); onRestart(); };
    $('mSelect').onclick = () => { $('modal').classList.add('hidden'); onSelect(); };
    $('mMenu').onclick = () => { $('modal').classList.add('hidden'); onMenu(); };
  }

  function showGameOverModal(finalScore, onRetry, onSelect) {
    $('modalBody').innerHTML = `
      <h3>${i18n.t('gameOverTitle')}</h3>
      <p class="panel-sub">${i18n.t('scoreLabel')}: <strong>${finalScore}</strong></p>
      <div class="modal-actions">
        <button class="arcade-btn gold" id="mRetry">${i18n.t('retryStage')}</button>
        <button class="arcade-btn" id="mGoSelect">${i18n.t('backSelect')}</button>
      </div>
    `;
    $('modal').classList.remove('hidden');
    $('mRetry').onclick = () => { $('modal').classList.add('hidden'); onRetry(); };
    $('mGoSelect').onclick = () => { $('modal').classList.add('hidden'); onSelect(); };
  }

  function showHowtoModal() {
    const items = i18n.t('howtoBody');
    $('modalBody').innerHTML = `
      <div class="panel-head">
        <h3>${i18n.t('howtoTitle')}</h3>
        <button class="pill-btn" id="mHowClose">✕</button>
      </div>
      <ul class="howto-list">${items.map((l) => `<li>${l}</li>`).join('')}</ul>
      <p class="panel-sub">${i18n.t('touchHint')}</p>
    `;
    $('modal').classList.remove('hidden');
    $('mHowClose').onclick = () => $('modal').classList.add('hidden');
  }

  function hideModals() {
    $('modal').classList.add('hidden');
    $('weaponModal').classList.add('hidden');
  }

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  // Bind static UI buttons
  $('btnPlay').onclick = () => {
    audio.unlock();
    audio.sfx('menu_select');
    resetProgress(save);
    renderStageSelect();
  };
  $('btnContinue').onclick = () => {
    audio.unlock();
    audio.sfx('menu_select');
    renderStageSelect();
  };
  $('btnHowto').onclick = () => { audio.unlock(); audio.sfx('menu_move'); showHowtoModal(); };
  $('btnSelectBack').onclick = () => { audio.sfx('menu_move'); showMenu(); };
  $('btnLang').onclick = () => {
    save.lang = save.lang === 'tr' ? 'en' : 'tr';
    i18n.setLang(save.lang);
    writeSave(save);
    refreshTexts();
  };
  const toggleSound = () => {
    audio.unlock();
    save.muted = !save.muted;
    audio.setMuted(save.muted);
    writeSave(save);
    refreshTexts();
  };
  $('btnSoundMenu').onclick = toggleSound;
  $('btnHudSound').onclick = toggleSound;

  $('btnTouchMenu').onclick = () => {
    save.touchMode = save.touchMode === 'on' ? 'off' : 'on';
    writeSave(save);
    refreshTexts();
    updateTouchVisibility(curScreen === 'game');
  };
  $('btnFsMenu').onclick = () => {
    const el = $('stageFrame');
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  $('btnHudWeapon').onclick = handlers.onToggleWeaponMenu;
  $('btnHudPause').onclick = handlers.onTogglePause;
  $('btnCloseWeapon').onclick = handlers.onCloseWeaponMenu;

  input.bindTouch($('touchDpad'), $('touchJump'), $('touchFire'), $('touchWeapon'));

  return {
    setLoadProgress,
    showMenu,
    renderStageSelect,
    showOnly,
    updateHud,
    openWeaponMenu,
    closeWeaponMenu,
    showWeaponGet,
    showGrandVictory,
    showPauseModal,
    showGameOverModal,
    hideModals,
    showToast,
    getCurrentScreen: () => curScreen,
  };
}
