// Unified Keyboard + Touch Controls with edge-trigger jump/fire/weapon helpers

export function createInput() {
  const held = new Set();
  const prev = new Set();
  const touchState = {
    left: false, right: false, up: false, down: false,
    jump: false, fire: false, weapon: false,
  };
  let prevTouchJump = false;
  let prevTouchFire = false;
  let prevTouchWeapon = false;
  let lastWeaponKey = -1;
  let pauseQueued = false;

  const MAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
    KeyX: 'fire', KeyJ: 'fire', ShiftLeft: 'fire', ShiftRight: 'fire',
    KeyQ: 'prevW', KeyE: 'nextW',
    Tab: 'menuW', KeyC: 'menuW',
    Enter: 'confirm',
  };

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (code === 'Escape' || code === 'KeyP') {
      pauseQueued = true;
      e.preventDefault();
      return;
    }
    if (code.startsWith('Digit') && code.length === 6) {
      const n = Number(code[5]);
      if (n >= 1 && n <= 8) lastWeaponKey = n - 1;
    }
    const action = MAP[code];
    if (action) {
      held.add(action);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
        e.preventDefault();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    const action = MAP[e.code];
    if (action) held.delete(action);
  });

  window.addEventListener('blur', () => {
    held.clear();
    Object.keys(touchState).forEach((k) => { touchState[k] = false; });
  });

  const isHeld = (name) => held.has(name) || Boolean(touchState[name]);
  const justPressedKey = (name) => held.has(name) && !prev.has(name);

  function snapshot() {
    const out = {
      left: isHeld('left'),
      right: isHeld('right'),
      up: isHeld('up'),
      down: isHeld('down'),
      jumpHeld: isHeld('jump'),
      jumpPressed: justPressedKey('jump') || (touchState.jump && !prevTouchJump),
      jumpReleased: (!held.has('jump') && prev.has('jump')) || (!touchState.jump && prevTouchJump),
      fireHeld: isHeld('fire'),
      firePressed: justPressedKey('fire') || (touchState.fire && !prevTouchFire),
      prevW: justPressedKey('prevW'),
      nextW: justPressedKey('nextW'),
      menuW: justPressedKey('menuW') || (touchState.weapon && !prevTouchWeapon),
      confirmPressed: justPressedKey('confirm'),
      pausePressed: pauseQueued,
      directWeapon: lastWeaponKey,
    };
    prev.clear();
    for (const k of held) prev.add(k);
    prevTouchJump = touchState.jump;
    prevTouchFire = touchState.fire;
    prevTouchWeapon = touchState.weapon;
    pauseQueued = false;
    lastWeaponKey = -1;
    return out;
  }

  function bindTouch(dpadEl, btnJump, btnFire, btnWeapon) {
    if (dpadEl) {
      const updateDpad = (e) => {
        e.preventDefault();
        const r = dpadEl.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const t = e.touches ? e.touches[0] : e;
        if (!t) return;
        const dx = (t.clientX - cx) / (r.width * 0.5);
        const dy = (t.clientY - cy) / (r.height * 0.5);
        touchState.left = dx < -0.28;
        touchState.right = dx > 0.28;
        touchState.up = dy < -0.35;
        touchState.down = dy > 0.35;
      };
      const clearDpad = (e) => {
        e.preventDefault();
        touchState.left = touchState.right = touchState.up = touchState.down = false;
      };
      dpadEl.addEventListener('touchstart', updateDpad, { passive: false });
      dpadEl.addEventListener('touchmove', updateDpad, { passive: false });
      dpadEl.addEventListener('touchend', clearDpad, { passive: false });
      dpadEl.addEventListener('touchcancel', clearDpad, { passive: false });
      // Also allow pointer drag testing
      let ptrDown = false;
      dpadEl.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') { ptrDown = true; updateDpad(e); } });
      window.addEventListener('pointermove', (e) => { if (ptrDown) updateDpad(e); });
      window.addEventListener('pointerup', (e) => { if (ptrDown) { ptrDown = false; clearDpad(e); } });
    }

    const bindBtn = (el, key) => {
      if (!el) return;
      const down = (e) => { e.preventDefault(); touchState[key] = true; };
      const up = (e) => { e.preventDefault(); touchState[key] = false; };
      el.addEventListener('touchstart', down, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') down(e); });
      el.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') up(e); });
      el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') touchState[key] = false; });
    };
    bindBtn(btnJump, 'jump');
    bindBtn(btnFire, 'fire');
    bindBtn(btnWeapon, 'weapon');
  }

  return { snapshot, bindTouch };
}
