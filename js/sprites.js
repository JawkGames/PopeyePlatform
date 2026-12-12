// Sprite manifest & texture loader + 2.5D sprite/tile/background drawing helpers

const sheets = new Map();
const uiImages = new Map();
const bgImages = new Map();
let manifest = null;

// Offscreen scratch canvas for crisp hit-flash silhouettes
let flashCanvas = null;
let flashCtx = null;
function getFlashBuf(w, h) {
  if (!flashCanvas) {
    flashCanvas = document.createElement('canvas');
    flashCtx = flashCanvas.getContext('2d');
  }
  if (flashCanvas.width < w || flashCanvas.height < h) {
    flashCanvas.width = Math.max(flashCanvas.width, w);
    flashCanvas.height = Math.max(flashCanvas.height, h);
  }
  return [flashCanvas, flashCtx];
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function preloadCover() {
  if (uiImages.has('cover')) return uiImages.get('cover');
  const img = await loadImg('./assets/ui/cover.webp');
  if (img) uiImages.set('cover', img);
  return img;
}

export async function loadAllAssets(onProgress = () => {}) {
  await preloadCover();
  onProgress(0.08);

  const res = await fetch('./assets/sprites/sprites.json');
  manifest = await res.json();

  const uiNames = [
    'portrait_makas', 'portrait_kaya', 'portrait_bomba', 'portrait_ates',
    'portrait_buz', 'portrait_simsek', 'portrait_dr_kabasakal',
    'ico_classic', 'ico_makas', 'ico_kaya', 'ico_bomba',
    'ico_ates', 'ico_buz', 'ico_simsek', 'ico_kopru',
    'ui_dpad', 'ui_btn_jump', 'ui_btn_fire', 'ui_btn_weapon',
  ];
  const bgNames = [
    'bg_makas', 'bg_kaya', 'bg_bomba', 'bg_ates',
    'bg_buz', 'bg_simsek', 'bg_fortress', 'bg_victory',
  ];

  const sheetEntries = Object.entries(manifest);
  const total = sheetEntries.length + uiNames.length + bgNames.length;
  let loaded = 0;
  const bump = () => {
    loaded++;
    onProgress(0.08 + 0.92 * (loaded / total));
  };

  await Promise.all([
    ...sheetEntries.map(async ([key, meta]) => {
      const img = await loadImg(`./assets/sprites/${meta.file}`);
      if (img) {
        const indexMap = meta.names ? new Map(meta.names.map((n, i) => [n, i])) : null;
        const frameMap = meta.frames ? new Map(meta.frames.map((n, i) => [n, i])) : null;
        sheets.set(key, { ...meta, img, indexMap, frameMap });
      }
      bump();
    }),
    ...uiNames.map(async (name) => {
      const img = await loadImg(`./assets/ui/${name}.webp`);
      if (img) uiImages.set(name, img);
      bump();
    }),
    ...bgNames.map(async (name) => {
      const img = await loadImg(`./assets/backgrounds/${name}.webp`);
      if (img) bgImages.set(name, img);
      bump();
    }),
  ]);
}

export const getUIImage = (name) => uiImages.get(name) || null;
export const getUIUrl = (name) => `./assets/ui/${name}.webp`;
export const getBGImage = (name) => bgImages.get(name) || null;
export const getSheet = (key) => sheets.get(key) || null;

function drawCellAnchored(ctx, sheet, cellIdx, x, y, facing, drawH, flash = false, alpha = 1) {
  if (!sheet || cellIdx < 0) return;
  const col = cellIdx % sheet.cols;
  const row = Math.floor(cellIdx / sheet.cols);
  const sx = col * sheet.cw;
  const sy = row * sheet.ch;
  const dh = drawH || sheet.drawH || 64;
  const dw = dh * (sheet.cw / sheet.ch);
  const ax = sheet.ax ?? 0.5;
  const ay = sheet.ay ?? 0.94;
  const flip = sheet.nativeLeft ? (facing > 0 ? -1 : 1) : (facing < 0 ? -1 : 1);

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.drawImage(sheet.img, sx, sy, sheet.cw, sheet.ch, -dw * ax, -dh * ay, dw, dh);

  if (flash) {
    const bw = Math.ceil(dw) + 4;
    const bh = Math.ceil(dh) + 4;
    const [fc, fctx] = getFlashBuf(bw, bh);
    fctx.globalCompositeOperation = 'source-over';
    fctx.clearRect(0, 0, bw, bh);
    fctx.drawImage(sheet.img, sx, sy, sheet.cw, sheet.ch, 2, 2, dw, dh);
    fctx.globalCompositeOperation = 'source-atop';
    fctx.fillStyle = 'rgba(255,255,255,0.78)';
    fctx.fillRect(0, 0, bw, bh);
    fctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(fc, 0, 0, bw, bh, -dw * ax - 2, -dh * ay - 2, bw, bh);
  }
  ctx.restore();
}

export function drawPopeye(ctx, formId, pose, facing, x, y, flash = false, alpha = 1) {
  const actSheet = sheets.get('popeye_actions');
  // Action sheet poses
  if (actSheet && actSheet.frameMap.has(pose)) {
    const idx = actSheet.frameMap.get(pose);
    drawCellAnchored(ctx, actSheet, idx, x, y, facing, 62, flash, alpha);
    return;
  }
  const key = `popeye_${formId === 'kopru' ? 'classic' : formId}`;
  const sheet = sheets.get(key) || sheets.get('popeye_classic');
  if (!sheet) return;
  const idx = sheet.frameMap?.get(pose) ?? 0;
  drawCellAnchored(ctx, sheet, idx, x, y, facing, 62, flash, alpha);
}

export function drawBoss(ctx, bossKey, pose, facing, x, y, drawH = null, flash = false, alpha = 1) {
  const sheet = sheets.get(`boss_${bossKey}`);
  if (!sheet) return;
  const idx = sheet.frameMap?.get(pose) ?? 0;
  drawCellAnchored(ctx, sheet, idx, x, y, facing, drawH || sheet.drawH, flash, alpha);
}

export function drawEnemy(ctx, spriteName, facing, x, y, drawH = 44, flash = false, alpha = 1) {
  const sheet = sheets.get('enemies');
  if (!sheet) return;
  const idx = sheet.indexMap?.get(spriteName);
  if (idx === undefined) return;
  drawCellAnchored(ctx, sheet, idx, x, y, facing, drawH, flash, alpha);
}

export function drawFxProp(ctx, name, x, y, w, h, facing = 1, rot = 0, alpha = 1) {
  const sheet = sheets.get('fx_props');
  if (!sheet) return false;
  const idx = sheet.indexMap?.get(name);
  if (idx === undefined) return false;
  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(sheet.img, col * sheet.cw, row * sheet.ch, sheet.cw, sheet.ch, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

export function drawTileSprite(ctx, tileName, x, y, w, h) {
  const sheet = sheets.get('tiles');
  if (!sheet) return false;
  const idx = sheet.indexMap?.get(tileName);
  if (idx === undefined) return false;
  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  ctx.drawImage(sheet.img, col * sheet.cw, row * sheet.ch, sheet.cw, sheet.ch, x, y, w, h);
  return true;
}

export function drawParallaxBg(ctx, bgKey, camX, viewW, viewH) {
  const img = bgImages.get(bgKey);
  if (!img) {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, viewW, viewH);
    return;
  }
  const scale = viewH / img.height;
  const drawW = img.width * scale;
  const offset = -((camX * 0.25) % drawW);
  ctx.drawImage(img, offset, 0, drawW, viewH);
  if (offset + drawW < viewW) {
    ctx.drawImage(img, offset + drawW, 0, drawW, viewH);
  }
  // Subtle depth tint so foreground 2.5D tiles & sprites pop with crisp contrast
  ctx.fillStyle = 'rgba(8, 12, 22, 0.20)';
  ctx.fillRect(0, 0, viewW, viewH);
}
