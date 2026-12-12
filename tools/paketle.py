#!/usr/bin/env python3
"""
Popeye: Kabasakal İstilası — Master Sprite Extraction, Alignment & 8K Atlas Packer
Extracts pure neon magenta (#FF00FF) backgrounds cleanly with despill,
aligns characters by lower-body foot centroid so attacks never jitter,
builds seamless 2.5D tiles, packs runtime WebP sheets + manifests,
exports individual UI/background assets, and compiles a unified 8K transparent RGBA PNG atlas.
"""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'tools', 'kaynak')
SPRITE_DIR = os.path.join(ROOT, 'assets', 'sprites')
UI_DIR = os.path.join(ROOT, 'assets', 'ui')
BG_DIR = os.path.join(ROOT, 'assets', 'backgrounds')
SHEET_DIR = os.path.join(ROOT, 'assets', 'sheets')
ICON_DIR = os.path.join(ROOT, 'assets', 'icons')
SCRATCH_DIR = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4cc8cd11-46a0-41ed-a3d6-419a17a33042/scratch'

for d in (SPRITE_DIR, UI_DIR, BG_DIR, SHEET_DIR, ICON_DIR, SCRATCH_DIR):
    os.makedirs(d, exist_ok=True)


def chroma_extract_magenta(im_rgb, bg_thresh=30, hole_thresh=88, keep_interior=False):
    """Clean #FF00FF chroma-key removal with flood-fill + interior holes + wide glow despill."""
    arr = np.array(im_rgb.convert('RGB'), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    excess = np.minimum(r, b) - g

    # 1. Exterior flood-fill from image borders
    bg_cand = excess > bg_thresh
    labeled, _ = ndimage.label(bg_cand)
    border_labels = set(np.unique(np.concatenate([
        labeled[0, :], labeled[-1, :], labeled[:, 0], labeled[:, -1]
    ]))) - {0}
    bg_mask = np.isin(labeled, list(border_labels))

    # 2. Pure/semi-magenta holes enclosed inside sprites (legs, cables, anchor ring, scissors)
    if not keep_interior:
        pure_holes = (excess > hole_thresh) & (~bg_mask)
        hl, hn = ndimage.label(pure_holes)
        if hn > 0:
            sizes = ndimage.sum(pure_holes, hl, range(1, hn + 1))
            kill_ids = [idx for idx, sz in enumerate(sizes, 1) if sz >= 6]
            if kill_ids:
                bg_mask |= np.isin(hl, kill_ids)

    # 3. 2-pixel rim anti-aliasing + wide 7-pixel magenta glow despill
    edge_band = ndimage.binary_dilation(bg_mask, iterations=2) & (~bg_mask)
    glow_band = ndimage.binary_dilation(bg_mask, iterations=7) & (~bg_mask)
    outer_rim = ndimage.binary_dilation(bg_mask, iterations=1) & (~bg_mask)

    alpha = np.where(bg_mask, 0.0, 255.0)
    soft_hi = max(44.0, bg_thresh + 14.0)
    soft = np.clip((soft_hi - excess) / 34.0, 0.0, 1.0) * 255.0
    alpha = np.where(outer_rim & (excess > min(9.0, bg_thresh * 0.3)), np.minimum(alpha, soft), alpha)
    alpha = np.where(edge_band & (excess > min(18.0, bg_thresh * 0.6)), np.minimum(alpha, soft), alpha)

    out_r, out_g, out_b = r.copy(), g.copy(), b.copy()
    # Neutralize pink/purple chroma cast on edge + outer glow/blur pixels
    sp = glow_band & (excess > 4)
    if not keep_interior:
        # Also remove any stray high-excess magenta blur anywhere on sprite sheets
        sp |= (excess > 24) & (~bg_mask)
    cap_g = np.maximum(out_g, 12.0)
    f = np.clip(excess / 38.0, 0.0, 1.0)
    out_r = np.where(sp, out_r * (1.0 - 0.70 * f) + np.minimum(out_r, cap_g * 1.12 + 12.0) * (0.70 * f), out_r)
    out_b = np.where(sp, out_b * (1.0 - 0.85 * f) + np.minimum(out_b, cap_g * 1.02 + 6.0) * (0.85 * f), out_b)

    semi = (alpha > 0) & (alpha < 215) & (excess > 8)
    out_r = np.where(semi, np.minimum(out_r, out_r * 0.65 + cap_g * 0.35), out_r)
    out_b = np.where(semi, np.minimum(out_b, cap_g * 0.95 + 6.0), out_b)

    # 4. Drop tiny isolated dust specks (< 10 px)
    fg = alpha > 35
    fl, fn = ndimage.label(fg)
    if fn > 1:
        sizes = ndimage.sum(fg, fl, range(1, fn + 1))
        dust_ids = [idx for idx, sz in enumerate(sizes, 1) if sz < 10]
        if dust_ids:
            alpha = np.where(np.isin(fl, dust_ids), 0.0, alpha)

    rgba = np.dstack([
        np.clip(out_r, 0, 255),
        np.clip(out_g, 0, 255),
        np.clip(out_b, 0, 255),
        np.clip(alpha, 0, 255),
    ]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def split_rows(im_rgba, num_rows):
    """Split RGBA sheet into `num_rows` horizontal strips using minimum foreground density valleys."""
    arr = np.array(im_rgba)
    fg = arr[..., 3] > 35
    row_density = fg.sum(axis=1)
    h = im_rgba.height
    cuts = [0]
    for r in range(1, num_rows):
        nominal = int(round(r * h / num_rows))
        margin = int(round(h * 0.10))
        lo = max(cuts[-1] + 20, nominal - margin)
        hi = min(h - 20, nominal + margin)
        sub = row_density[lo:hi + 1]
        best = lo + int(np.argmin(sub))
        if int(sub.min()) > 8:
            print(f'  [WARN] row cut near y={best} has fg density={int(sub.min())}')
        cuts.append(best)
    cuts.append(h)
    return [im_rgba.crop((0, cuts[i], im_rgba.width, cuts[i + 1])) for i in range(num_rows)]


def extract_row_components(row_rgba, expected):
    """Extract `expected` left-to-right sprites from a horizontal row using connected components."""
    arr = np.array(row_rgba)
    fg = arr[..., 3] > 35
    lab, n = ndimage.label(fg, structure=np.ones((3, 3)))
    comps = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        ys, xs = sl
        area = int((lab[sl] == i).sum())
        if area < 10:
            continue
        comps.append([i, xs.start, ys.start, xs.stop, ys.stop, area])

    if len(comps) < expected:
        raise RuntimeError(f'Expected {expected} components in row, found {len(comps)}')

    # Pick the largest `expected` bodies (also ensuring spread across columns)
    comps_by_area = sorted(comps, key=lambda p: -p[5])
    mains = comps_by_area[:expected]
    extras = comps_by_area[expected:]
    groups = [[m] for m in mains]

    for ex in extras:
        def dist(g):
            q = g[0]
            dx = max(q[1] - ex[3], ex[1] - q[3], 0)
            dy = max(q[2] - ex[4], ex[2] - q[4], 0)
            return dx * 2.2 + dy
        min(groups, key=dist).append(ex)

    groups.sort(key=lambda g: (g[0][1] + g[0][3]) * 0.5)

    sprites = []
    for g in groups:
        x0 = min(p[1] for p in g)
        y0 = min(p[2] for p in g)
        x1 = max(p[3] for p in g)
        y1 = max(p[4] for p in g)
        mask = np.isin(lab[y0:y1, x0:x1], [p[0] for p in g])
        sub = arr[y0:y1, x0:x1].copy()
        sub[..., 3] = np.where(mask, sub[..., 3], 0)
        sprites.append(Image.fromarray(sub, 'RGBA'))
    return sprites


def bbox_alpha(im, thresh=35):
    a = np.array(im.getchannel('A')) > thresh
    ys = np.where(a.any(axis=1))[0]
    xs = np.where(a.any(axis=0))[0]
    if not len(ys) or not len(xs):
        return None
    return (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1)


def trim_alpha(im, thresh=35):
    b = bbox_alpha(im, thresh)
    return im.crop(b) if b else im


def lower_body_x_centroid(im, main_only_bottom_frac=0.22):
    """Compute X center of mass of the feet (bottom 22%) so chest-level flames/beams don't shift stance."""
    arr = np.array(im.getchannel('A')) > 45
    h = arr.shape[0]
    y_start = int(h * (1.0 - main_only_bottom_frac))
    sub = arr[y_start:, :]
    xs = np.where(sub)[1]
    if len(xs) == 0:
        return im.width * 0.5
    return float(xs.mean())


def pack_character_row(sprites, cell_w, cell_h, ref_indices, target_body_h, anchor_x=0.44, anchor_y=0.94, allow_wide_scale=False, max_width_ratio=None):
    """Uniformly scale a row of character poses by median body height and lock feet to (anchor_x, anchor_y)."""
    trimmed = [trim_alpha(sp) for sp in sprites]
    ref_heights = [trimmed[i].height for i in ref_indices if i < len(trimmed)]
    median_h = float(np.median(ref_heights)) if ref_heights else trimmed[0].height
    if max_width_ratio is not None:
        max_w = int(round(max_width_ratio * median_h))
        trimmed = [sp.crop((0, 0, min(sp.width, max_w), sp.height)) if sp.width > max_w else sp for sp in trimmed]
    base_scale = target_body_h / max(1.0, median_h)

    foot_px = int(round(cell_w * anchor_x))
    foot_py = int(round(cell_h * anchor_y))
    margin = 4

    cells = []
    for idx, sp in enumerate(trimmed):
        lx = lower_body_x_centroid(sp, 0.22)
        sc = base_scale
        nw = max(1, int(round(sp.width * sc)))
        nh = max(1, int(round(sp.height * sc)))
        scaled_lx = lx * sc

        left_room = foot_px - margin
        right_room = (cell_w - margin) - foot_px
        top_room = foot_py - margin
        need_shrink = 1.0
        if scaled_lx > left_room:
            need_shrink = min(need_shrink, left_room / max(1.0, scaled_lx))
        if (nw - scaled_lx) > right_room:
            overflow = (nw - scaled_lx) - right_room
            shift = min(overflow, 48.0) if not allow_wide_scale else 0.0
            scaled_lx += shift
            if (nw - scaled_lx) > right_room:
                need_shrink = min(need_shrink, right_room / max(1.0, nw - scaled_lx))
        if nh > top_room:
            need_shrink = min(need_shrink, top_room / max(1.0, nh))

        if need_shrink < 0.999:
            sc *= need_shrink
            nw = max(1, int(round(sp.width * sc)))
            nh = max(1, int(round(sp.height * sc)))
            scaled_lx = lx * sc

        resized = sp.resize((nw, nh), Image.LANCZOS)
        cell = Image.new('RGBA', (cell_w, cell_h), (0, 0, 0, 0))
        px = int(round(foot_px - scaled_lx))
        py = int(round(foot_py - nh))
        px = max(margin, min(cell_w - margin - nw, px))
        py = max(margin, min(cell_h - margin - nh, py))
        cell.paste(resized, (px, py), resized)
        cells.append(cell)
    return cells


def fit_centered(sp, cell_w, cell_h, margin=8, anchor='center'):
    sp = trim_alpha(sp)
    sc = min((cell_w - margin * 2) / max(1, sp.width), (cell_h - margin * 2) / max(1, sp.height))
    nw = max(1, int(round(sp.width * sc)))
    nh = max(1, int(round(sp.height * sc)))
    resized = sp.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (cell_w, cell_h), (0, 0, 0, 0))
    px = (cell_w - nw) // 2
    py = (cell_h - margin - nh) if anchor == 'bottom' else (cell_h - nh) // 2
    cell.paste(resized, (px, py), resized)
    return cell


def extract_solid_tile(sp, size=128):
    """Crop inside outer 2.5D bevel margins so tiled solid walls & platform caps have ZERO transparent gaps."""
    sp = trim_alpha(sp, 60)
    arr = np.array(sp)
    alpha = arr[..., 3] > 200
    h, w = alpha.shape
    # Find tight central band where rows & cols are solidly opaque (>= 75% opaque)
    col_cov = alpha.mean(axis=0)
    row_cov = alpha.mean(axis=1)
    good_x = np.where(col_cov > 0.72)[0]
    good_y = np.where(row_cov > 0.72)[0]
    x0 = int(good_x[0]) + 3 if len(good_x) > 10 else int(w * 0.14)
    x1 = int(good_x[-1]) - 3 if len(good_x) > 10 else int(w * 0.86)
    y0 = int(good_y[0]) + 3 if len(good_y) > 10 else int(h * 0.14)
    y1 = int(good_y[-1]) - 3 if len(good_y) > 10 else int(h * 0.86)
    if x1 <= x0 + 8 or y1 <= y0 + 8:
        x0, x1 = int(w * 0.15), int(w * 0.85)
        y0, y1 = int(h * 0.15), int(h * 0.85)
    cropped = sp.crop((x0, y0, x1, y1)).convert('RGBA')
    # Make 100% opaque on solid tiles (composite over dark outline color)
    bg = Image.new('RGBA', cropped.size, (28, 28, 34, 255))
    bg.paste(cropped, (0, 0), cropped)
    return bg.resize((size, size), Image.LANCZOS)


def extract_ladder_tile(sp, size=128):
    sp = trim_alpha(sp)
    # Trim 2px top/bottom so vertical ladder seams connect smoothly
    if sp.height > 16:
        sp = sp.crop((0, 2, sp.width, sp.height - 2))
    sc_h = size
    nw = max(1, min(size - 8, int(round(sp.width * (size / max(1, sp.height))))))
    resized = sp.resize((nw, sc_h), Image.LANCZOS)
    cell = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cell.paste(resized, ((size - nw) // 2, 0), resized)
    return cell


def extract_hazard_tile(sp, size=128):
    sp = trim_alpha(sp)
    nw = size
    nh = min(size, max(24, int(round(sp.height * (size / max(1, sp.width))))))
    resized = sp.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cell.paste(resized, (0, size - nh), resized)
    return cell


def build_strip(cells):
    cw, ch = cells[0].size
    out = Image.new('RGBA', (cw * len(cells), ch), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        out.paste(c, (i * cw, 0), c)
    return out


def build_grid(cells, cols):
    rows = (len(cells) + cols - 1) // cols
    cw, ch = cells[0].size
    out = Image.new('RGBA', (cw * cols, ch * rows), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        out.paste(c, ((i % cols) * cw, (i // cols) * ch), c)
    return out


def make_checker_preview(rgba_sheet, out_path, title=''):
    """Generate dark/light checkerboard preview in scratch/ for visual inspection."""
    w, h = rgba_sheet.size
    # Scale down huge sheets for easy inspection
    max_w = 1800
    if w > max_w:
        sc = max_w / w
        rgba_sheet = rgba_sheet.resize((max_w, max(1, int(h * sc))), Image.LANCZOS)
        w, h = rgba_sheet.size
    chk = Image.new('RGB', (w, h), (38, 44, 56))
    draw = ImageDraw.Draw(chk)
    sq = 24
    for y in range(0, h, sq):
        for x in range(0, w, sq):
            if ((x // sq) + (y // sq)) % 2 == 1:
                draw.rectangle([x, y, x + sq - 1, y + sq - 1], fill=(54, 62, 78))
    chk.paste(rgba_sheet, (0, 0), rgba_sheet)
    chk.save(out_path, 'PNG')


def process_all():
    manifest = {}
    atlas_entries = []  # (label, img_list, cell_w, cell_h) for 8K master packing

    # ================================================================
    # 1. POPEYE FORMS (7 Playable Costumes + 12 Action Extras)
    # ================================================================
    print('Extracting Popeye sheets...')
    p_core = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_popeye_core.jpg')))
    p_f2 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_popeye_forms2.jpg')))
    p_f3 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_popeye_forms3.jpg')))

    rows_core = [extract_row_components(r, 6) for r in split_rows(p_core, 3)]
    rows_f2 = [extract_row_components(r, 6) for r in split_rows(p_f2, 3)]
    rows_f3 = [extract_row_components(r, 6) for r in split_rows(p_f3, 3)]

    POPEYE_CW, POPEYE_CH = 320, 256
    POPEYE_BODY_H = 182
    popeye_forms = [
        ('classic', rows_core[0]),
        ('makas',   rows_core[1]),
        ('kaya',    rows_core[2]),
        ('bomba',   rows_f2[0]),
        ('ates',    rows_f2[1]),
        ('buz',     rows_f2[2]),
        ('simsek',  rows_f3[0]),
    ]
    all_popeye_cells = []
    for fid, raw_frames in popeye_forms:
        cells = pack_character_row(raw_frames, POPEYE_CW, POPEYE_CH, [0, 1, 2, 3, 4], POPEYE_BODY_H, anchor_x=0.42, anchor_y=0.94)
        strip = build_strip(cells)
        fname = f'popeye_{fid}.webp'
        strip.save(os.path.join(SPRITE_DIR, fname), 'WEBP', quality=90, lossless=False)
        manifest[f'popeye_{fid}'] = {
            'file': fname, 'cols': 6, 'rows': 1, 'cw': POPEYE_CW, 'ch': POPEYE_CH,
            'ax': 0.42, 'ay': 0.94, 'drawH': 62,
            'frames': ['idle', 'run1', 'run2', 'run3', 'jump', 'attack']
        }
        all_popeye_cells.extend(cells)

    # Extras: Row 2 & Row 3 of sheet_popeye_forms3
    extras_classic = pack_character_row(rows_f3[1], POPEYE_CW, POPEYE_CH, [0, 1, 2, 3, 4, 5], POPEYE_BODY_H, anchor_x=0.46, anchor_y=0.94)
    extras_armor = pack_character_row(rows_f3[2], POPEYE_CW, POPEYE_CH, [0, 1, 2, 4], POPEYE_BODY_H, anchor_x=0.46, anchor_y=0.94)
    # Center teleport beam (index 3 in extras_armor) cleanly
    extras_armor[3] = fit_centered(rows_f3[2][3], POPEYE_CW, POPEYE_CH, margin=6, anchor='bottom')
    actions_cells = extras_classic + extras_armor
    actions_grid = build_grid(actions_cells, 6)
    actions_grid.save(os.path.join(SPRITE_DIR, 'popeye_actions.webp'), 'WEBP', quality=90)
    manifest['popeye_actions'] = {
        'file': 'popeye_actions.webp', 'cols': 6, 'rows': 2, 'cw': POPEYE_CW, 'ch': POPEYE_CH,
        'ax': 0.46, 'ay': 0.94, 'drawH': 62,
        'frames': [
            'climb1', 'climb2', 'hurt', 'victory', 'carry_ready', 'magnet_aim',
            'armor_climb1', 'armor_climb2', 'armor_hurt', 'teleport', 'spinach_glow', 'dizzy'
        ]
    }
    all_popeye_cells.extend(actions_cells)

    popeye_sheet_png = build_grid(all_popeye_cells, 6)
    popeye_sheet_png.save(os.path.join(SHEET_DIR, 'popeye_forms_transparent.png'), 'PNG', optimize=True)
    make_checker_preview(popeye_sheet_png, os.path.join(SCRATCH_DIR, 'verify_popeye.png'))
    atlas_entries.append(('popeye', all_popeye_cells, POPEYE_CW, POPEYE_CH))

    # ================================================================
    # 2. KABASAKAL BOSSES (6 Robot-Master Bosses + Final Boss + Mid-Boss)
    # ================================================================
    print('Extracting Boss sheets...')
    b1 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_bosses_1.jpg')))
    b2 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_bosses_2.jpg')))
    fb = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_final_boss.jpg')))

    b1_rows = [extract_row_components(r, 5) for r in split_rows(b1, 3)]
    b2_rows = [extract_row_components(r, 5) for r in split_rows(b2, 3)]
    fb_rows = [extract_row_components(r, 4) for r in split_rows(fb, 2)]

    BOSS_CW, BOSS_CH = 512, 320
    BOSS_BODY_H = 235
    boss_defs = [
        ('makas',  b1_rows[0]),
        ('kaya',   b1_rows[1]),
        ('bomba',  b1_rows[2]),
        ('ates',   b2_rows[0]),
        ('buz',    b2_rows[1]),
        ('simsek', b2_rows[2]),
    ]
    all_boss_cells = []
    for bid, raw_frames in boss_defs:
        mw_ratio = 2.45 if bid == 'ates' else None
        cells = pack_character_row(raw_frames, BOSS_CW, BOSS_CH, [0, 1, 2, 3], BOSS_BODY_H, anchor_x=0.31, anchor_y=0.94, max_width_ratio=mw_ratio)
        strip = build_strip(cells)
        fname = f'boss_{bid}.webp'
        strip.save(os.path.join(SPRITE_DIR, fname), 'WEBP', quality=90)
        manifest[f'boss_{bid}'] = {
            'file': fname, 'cols': 5, 'rows': 1, 'cw': BOSS_CW, 'ch': BOSS_CH,
            'ax': 0.31, 'ay': 0.94, 'drawH': 88,
            'frames': ['intro', 'walk', 'jump', 'windup', 'attack']
        }
        all_boss_cells.extend(cells)

    # Final Boss Dr. Kabasakal (Row 0 of sheet_final_boss, facing LEFT by default!)
    FINAL_CW, FINAL_CH = 420, 360
    dr_cells = pack_character_row(fb_rows[0], FINAL_CW, FINAL_CH, [0, 1, 2], 295, anchor_x=0.50, anchor_y=0.94)
    # Surrender frame (idx 3) looks much smaller if full mech, keep proportional or fit cleanly
    dr_cells[3] = fit_centered(fb_rows[0][3], FINAL_CW, FINAL_CH, margin=12, anchor='bottom')
    build_strip(dr_cells).save(os.path.join(SPRITE_DIR, 'boss_dr_kabasakal.webp'), 'WEBP', quality=90)
    manifest['boss_dr_kabasakal'] = {
        'file': 'boss_dr_kabasakal.webp', 'cols': 4, 'rows': 1, 'cw': FINAL_CW, 'ch': FINAL_CH,
        'ax': 0.50, 'ay': 0.94, 'drawH': 142, 'nativeLeft': True,
        'frames': ['phase1', 'fire', 'phase2', 'surrender']
    }

    # Mid-Boss Guardian (Row 1 Col 0..2 of sheet_final_boss) + Dr. Kabasakal portrait (Col 3)
    guard_cells = pack_character_row(fb_rows[1][:2], FINAL_CW, FINAL_CH, [0, 1], 295, anchor_x=0.50, anchor_y=0.94)
    guard_cells.append(fit_centered(fb_rows[1][2], FINAL_CW, FINAL_CH, margin=48, anchor='center'))
    build_strip(guard_cells).save(os.path.join(SPRITE_DIR, 'boss_guardian.webp'), 'WEBP', quality=90)
    manifest['boss_guardian'] = {
        'file': 'boss_guardian.webp', 'cols': 3, 'rows': 1, 'cw': FINAL_CW, 'ch': FINAL_CH,
        'ax': 0.50, 'ay': 0.94, 'drawH': 126, 'nativeLeft': True,
        'frames': ['closed', 'eye_open', 'blob']
    }

    # Save Dr. Kabasakal portrait cleanly (restore interior color by re-extracting Col 3 with keep_interior=True)
    fb_keep = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_final_boss.jpg')), keep_interior=True)
    fb_keep_rows = [extract_row_components(r, 4) for r in split_rows(fb_keep, 2)]
    dr_port = fit_centered(fb_keep_rows[1][3], 256, 256, margin=6, anchor='center')
    dr_port.save(os.path.join(UI_DIR, 'portrait_dr_kabasakal.webp'), 'WEBP', quality=92)

    boss_sheet_png = build_grid(all_boss_cells, 5)
    boss_sheet_png.save(os.path.join(SHEET_DIR, 'bosses_transparent.png'), 'PNG', optimize=True)
    make_checker_preview(boss_sheet_png, os.path.join(SCRATCH_DIR, 'verify_bosses.png'))
    make_checker_preview(build_strip(dr_cells + guard_cells), os.path.join(SCRATCH_DIR, 'verify_final_boss.png'))
    atlas_entries.append(('bosses', all_boss_cells, BOSS_CW, BOSS_CH))
    atlas_entries.append(('final_boss', dr_cells + guard_cells, FINAL_CW, FINAL_CH))

    # ================================================================
    # 3. ENEMIES (8 Nautical Enemies × 3 Frames)
    # ================================================================
    print('Extracting Enemies...')
    en_img = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_enemies.jpg')))
    en_rows = [extract_row_components(r, 6) for r in split_rows(en_img, 4)]

    EN_CW, EN_CH = 224, 224
    enemy_cells = []
    # Pair definitions: (row, start_col, body_h, anchor)
    enemy_specs = [
        ('met_crab',     0, 0, 128, 'bottom'),
        ('drone',        0, 3, 132, 'center'),
        ('corsair',      1, 0, 168, 'bottom'),
        ('turret_bird',  1, 3, 148, 'center'),
        ('ice_penguin',  2, 0, 146, 'bottom'),
        ('fire_hopper',  2, 3, 166, 'bottom'),
        ('crusher',      3, 0, 184, 'bottom'),
        ('floor_spark',  3, 3, 134, 'bottom'),
    ]
    for ename, r_idx, c_start, bh, anc in enemy_specs:
        raw = en_rows[r_idx][c_start:c_start + 3]
        if anc == 'bottom':
            ec = pack_character_row(raw, EN_CW, EN_CH, [0, 1, 2], bh, anchor_x=0.48, anchor_y=0.93, allow_wide_scale=True)
        else:
            ec = [fit_centered(f, EN_CW, EN_CH, margin=14, anchor='center') for f in raw]
        enemy_cells.extend(ec)

    build_grid(enemy_cells, 6).save(os.path.join(SPRITE_DIR, 'enemies.webp'), 'WEBP', quality=90)
    manifest['enemies'] = {
        'file': 'enemies.webp', 'cols': 6, 'rows': 4, 'cw': EN_CW, 'ch': EN_CH,
        'ax': 0.48, 'ay': 0.93,
        'names': [
            'met_hide', 'met_walk', 'met_shoot', 'drone_1', 'drone_2', 'drone_dive',
            'corsair_shield', 'corsair_fire', 'corsair_jump', 'turret_closed', 'turret_fire', 'cutter_bird',
            'penguin_1', 'penguin_2', 'penguin_slide', 'hopper_crouch', 'hopper_leap', 'hopper_burst',
            'crusher_crouch', 'crusher_leap', 'crusher_land', 'spark_1', 'spark_2', 'spark_dash'
        ]
    }
    make_checker_preview(build_grid(enemy_cells, 6), os.path.join(SCRATCH_DIR, 'verify_enemies.png'))
    atlas_entries.append(('enemies', enemy_cells, EN_CW, EN_CH))

    # ================================================================
    # 4. PORTRAITS, WEAPON BADGES & TOUCH UI
    # ================================================================
    print('Extracting Portraits & UI...')
    ui_img = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_portraits_ui.jpg')), keep_interior=True)
    ui_rows = [extract_row_components(r, 6) for r in split_rows(ui_img, 3)]

    UI_SZ = 224
    portrait_names = ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek']
    badge_names = ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek']
    extra_ui_names = ['ico_classic', 'ico_kopru', 'ui_dpad', 'ui_btn_jump', 'ui_btn_fire', 'ui_btn_weapon']

    ui_cells = []
    for i, name in enumerate(portrait_names):
        c = fit_centered(ui_rows[0][i], UI_SZ, UI_SZ, margin=6, anchor='bottom')
        c.save(os.path.join(UI_DIR, f'portrait_{name}.webp'), 'WEBP', quality=92)
        ui_cells.append(c)
    for i, name in enumerate(badge_names):
        c = fit_centered(ui_rows[1][i], UI_SZ, UI_SZ, margin=8, anchor='center')
        c.save(os.path.join(UI_DIR, f'ico_{name}.webp'), 'WEBP', quality=92)
        ui_cells.append(c)
    for i, name in enumerate(extra_ui_names):
        c = fit_centered(ui_rows[2][i], UI_SZ, UI_SZ, margin=8, anchor='center')
        c.save(os.path.join(UI_DIR, f'{name}.webp'), 'WEBP', quality=92)
        ui_cells.append(c)
    ui_cells.append(fit_centered(dr_port, UI_SZ, UI_SZ, margin=6, anchor='center'))

    make_checker_preview(build_grid(ui_cells, 6), os.path.join(SCRATCH_DIR, 'verify_ui.png'))
    atlas_entries.append(('ui', ui_cells, UI_SZ, UI_SZ))

    # ================================================================
    # 5. FX, PROJECTILES, PICKUPS & STAGE PROPS
    # ================================================================
    print('Extracting FX & Props...')
    fx_img = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_fx_props.jpg')))
    fx_rows = [extract_row_components(r, 6) for r in split_rows(fx_img, 4)]

    FX_SZ = 192
    fx_names = [
        'proj_punch', 'proj_shears1', 'proj_shears2', 'proj_boulder', 'proj_bomb', 'proj_fireball',
        'proj_ice_blade', 'proj_thunder', 'proj_magnet_beam', 'fx_boom1', 'fx_boom2', 'fx_boom3',
        'item_spinach_s', 'item_spinach_l', 'item_energy_s', 'item_energy_l', 'item_1up', 'item_anchor',
        'prop_boulder', 'prop_blast_wall', 'prop_ice_barrier', 'prop_cable_gate', 'prop_rail_cart', 'prop_rhythm_block'
    ]
    fx_cells = []
    for r in range(4):
        for col in range(6):
            sp = fx_rows[r][col]
            anc = 'bottom' if r == 3 and col >= 4 else 'center'
            c = fit_centered(sp, FX_SZ, FX_SZ, margin=8, anchor=anc)
            fx_cells.append(c)

    build_grid(fx_cells, 6).save(os.path.join(SPRITE_DIR, 'fx_props.webp'), 'WEBP', quality=90)
    manifest['fx_props'] = {
        'file': 'fx_props.webp', 'cols': 6, 'rows': 4, 'cw': FX_SZ, 'ch': FX_SZ,
        'names': fx_names
    }
    make_checker_preview(build_grid(fx_cells, 6), os.path.join(SCRATCH_DIR, 'verify_fx_props.png'))
    atlas_entries.append(('fx_props', fx_cells, FX_SZ, FX_SZ))

    # Save combined enemies + ui + fx transparent PNG
    combo_cells = []
    for lst in (enemy_cells, ui_cells, fx_cells):
        for im in lst:
            combo_cells.append(fit_centered(im, 224, 224, margin=2, anchor='center'))
    build_grid(combo_cells, 8).save(os.path.join(SHEET_DIR, 'enemies_ui_fx_transparent.png'), 'PNG', optimize=True)

    # ================================================================
    # 6. TILESETS & STAGE STRUCTURES
    # ================================================================
    print('Extracting 2.5D Tilesets...')
    t1 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_tiles_1.jpg')))
    t2 = chroma_extract_magenta(Image.open(os.path.join(SRC_DIR, 'sheet_tiles_2.jpg')))
    t1_rows = [extract_row_components(r, 5) for r in split_rows(t1, 4)]
    t2_rows = [extract_row_components(r, 5) for r in split_rows(t2, 4)]

    TILE_SZ = 128
    tile_cells = []
    tile_themes = ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek', 'fortress']
    all_tile_rows = t1_rows + t2_rows[:3]
    tile_names = []
    for theme, row in zip(tile_themes, all_tile_rows):
        tile_cells.append(extract_solid_tile(row[0], TILE_SZ))
        tile_cells.append(extract_solid_tile(row[1], TILE_SZ))
        tile_cells.append(extract_solid_tile(row[2], TILE_SZ))
        tile_cells.append(extract_ladder_tile(row[3], TILE_SZ))
        tile_cells.append(extract_hazard_tile(row[4], TILE_SZ))
        tile_names.extend([
            f'{theme}_top', f'{theme}_wall', f'{theme}_deco', f'{theme}_ladder', f'{theme}_hazard'
        ])

    # Row 4 of sheet_tiles_2: Shared Stage Structures
    struct_row = t2_rows[3]
    tile_cells.append(fit_centered(struct_row[0], TILE_SZ, TILE_SZ, margin=4, anchor='bottom'))
    tile_cells.append(fit_centered(struct_row[1], TILE_SZ, TILE_SZ, margin=4, anchor='bottom'))
    tile_cells.append(fit_centered(struct_row[2], TILE_SZ, TILE_SZ, margin=4, anchor='center'))
    tile_cells.append(fit_centered(struct_row[3], TILE_SZ, TILE_SZ, margin=4, anchor='center'))
    tile_cells.append(fit_centered(struct_row[4], TILE_SZ, TILE_SZ, margin=6, anchor='center'))
    tile_names.extend(['boss_door_closed', 'boss_door_open', 'rail_straight', 'rail_notch', 'moving_pad'])

    tile_grid = build_grid(tile_cells, 5)
    tile_grid.save(os.path.join(SPRITE_DIR, 'tiles.webp'), 'WEBP', quality=90)
    tile_grid.save(os.path.join(SHEET_DIR, 'tiles_transparent.png'), 'PNG', optimize=True)
    manifest['tiles'] = {
        'file': 'tiles.webp', 'cols': 5, 'rows': 8, 'cw': TILE_SZ, 'ch': TILE_SZ,
        'names': tile_names
    }
    make_checker_preview(tile_grid, os.path.join(SCRATCH_DIR, 'verify_tiles.png'))
    atlas_entries.append(('tiles', tile_cells, TILE_SZ, TILE_SZ))

    # ================================================================
    # 7. PANORAMIC 2.5D BACKGROUNDS + COVER ART + FAVICON
    # ================================================================
    print('Slicing Backgrounds & Cover Art...')
    bg1 = Image.open(os.path.join(SRC_DIR, 'sheet_backgrounds_1.jpg')).convert('RGB')
    bg2 = Image.open(os.path.join(SRC_DIR, 'sheet_backgrounds_2.jpg')).convert('RGB')

    def save_quads(im, names):
        hw, hh = im.width // 2, im.height // 2
        pad = 6
        boxes = [
            (0, 0, hw - pad, hh - pad),
            (hw + pad, 0, im.width, hh - pad),
            (0, hh + pad, hw - pad, im.height),
            (hw + pad, hh + pad, im.width, im.height),
        ]
        for box, nm in zip(boxes, names):
            crop = im.crop(box).resize((1280, 720), Image.LANCZOS)
            crop.save(os.path.join(BG_DIR, f'bg_{nm}.webp'), 'WEBP', quality=88)

    save_quads(bg1, ['makas', 'kaya', 'bomba', 'ates'])
    save_quads(bg2, ['buz', 'simsek', 'fortress', 'victory'])

    cover = Image.open(os.path.join(SRC_DIR, 'cover_art.jpg')).convert('RGB')
    cover.resize((1280, 720), Image.LANCZOS).save(os.path.join(UI_DIR, 'cover.webp'), 'WEBP', quality=90)

    # Favicon from Classic Popeye idle sprite
    ico_src = all_popeye_cells[0]
    fav = fit_centered(ico_src, 128, 128, margin=8, anchor='center')
    fav.save(os.path.join(ICON_DIR, 'favicon.png'), 'PNG')

    # ================================================================
    # 8. BUILD CONSOLIDATED 8K TRANSPARENT MASTER ATLAS (7680 x 4320)
    # ================================================================
    print('Building 8K Master Transparent RGBA Atlas (7680x4320)...')
    W8K, H8K = 7680, 4320
    master = Image.new('RGBA', (W8K, H8K), (0, 0, 0, 0))
    cur_x, cur_y, row_h = 32, 32, 0
    pad = 16
    atlas_layout = {}

    for sec_name, cells, cw, ch in atlas_entries:
        atlas_layout[sec_name] = []
        for idx, cell in enumerate(cells):
            if cur_x + cw + 32 > W8K:
                cur_x = 32
                cur_y += row_h + pad
                row_h = 0
            if cur_y + ch + 32 > H8K:
                raise RuntimeError(f'8K atlas overflow at {sec_name}[{idx}]! y={cur_y}')
            master.paste(cell, (cur_x, cur_y), cell)
            atlas_layout[sec_name].append([cur_x, cur_y, cw, ch])
            cur_x += cw + pad
            row_h = max(row_h, ch)
        # Start next section cleanly on a new row
        cur_x = 32
        cur_y += row_h + pad * 2
        row_h = 0

    master_path = os.path.join(SHEET_DIR, 'master_all_transparent_8k.png')
    master.save(master_path, 'PNG', optimize=True, compress_level=9)
    make_checker_preview(master, os.path.join(SCRATCH_DIR, 'verify_master_8k.png'))

    manifest_path = os.path.join(SPRITE_DIR, 'sprites.json')
    with open(manifest_path, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    print(f'Done! Used height on 8K sheet: {cur_y} / {H8K}')
    print(f'8K PNG size: {os.path.getsize(master_path) / (1024*1024):.2f} MB')


if __name__ == '__main__':
    process_all()
