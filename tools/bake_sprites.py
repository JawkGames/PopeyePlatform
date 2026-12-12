#!/usr/bin/env python3
"""Gemini sprite sayfalarini oyun icin hazir dokulara cevirir (cevrimdisi, bir kez).
- Her kare: capa noktasi (ayak) yatayda ortada, sola bakan cizimler aynalanip saga cevrilir.
- Ayni ailedeki kareler ayni boyutta (Phaser setFrame/flipX icin).
Cikti: assets/game/*.webp + src/config/atlas.gen.js
Calistir: python3 tools/bake_sprites.py  (repo kokunden)
"""
import json, math, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'sprites')
OUT = os.path.join(ROOT, 'assets', 'game')
SHEETS = json.load(open(os.path.join(SRC, 'sprites.json')))

# doku adi: (kaynak sayfalar, doku pikseli / kaynak pikseli, capa)
FORMS = ['classic', 'makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek']
GROUPS = {}
pp = {'pp_' + f: ['popeye_' + f] for f in FORMS}
pp['pp_act'] = ['popeye_actions']
GROUPS.update({k: dict(sheets=v, k=0.6, family='popeye') for k, v in pp.items()})
for b in ['makas', 'kaya', 'bomba', 'ates', 'buz', 'simsek']:
    GROUPS['bs_' + b] = dict(sheets=['boss_' + b], k=0.75)
GROUPS['bs_dr'] = dict(sheets=['boss_dr_kabasakal'], k=0.9)
GROUPS['bs_guard'] = dict(sheets=['boss_guardian'], k=0.8)
GROUPS['en'] = dict(sheets=['enemies'], k=0.6)
GROUPS['fx'] = dict(sheets=['fx_props'], k=0.45, center=True)


NO_MIRROR = {'boss_dr_kabasakal', 'boss_guardian'}


def frames_of(name):
    s = SHEETS[name]
    im = Image.open(os.path.join(SRC, s['file'])).convert('RGBA')
    names = s.get('frames') or s.get('names')
    cw, ch = s['cw'], s['ch']
    out = []
    for i, n in enumerate(names):
        c, r = i % s['cols'], i // s['cols']
        cell = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        ax, ay = s.get('ax', 0.5), s.get('ay', 0.5)
        # nativeLeft: Gemini oyle demis ama ates eden kare (dr 'fire') aslinda saga bakiyor; aynalamiyoruz
        if s.get('nativeLeft') and name not in NO_MIRROR:
            cell = cell.transpose(Image.FLIP_LEFT_RIGHT)
            ax = 1 - ax
        bb = cell.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox() or (0, 0, 1, 1)
        out.append(dict(name=n, img=cell, ax=ax * cw, ay=ay * ch, bb=bb))
    return out


def bake(key, g, fam_box):
    k = g['k']
    fr = [f for s in g['sheets'] for f in frames_of(s)]
    if g.get('center'):
        for f in fr:
            f['ax'], f['ay'] = f['img'].width / 2, f['img'].height / 2
    L, T, B = fam_box if fam_box else box(fr)
    pad = 2
    fw = int(math.ceil(2 * L * k)) + pad * 2
    foot = int(math.ceil(T * k)) + pad
    fh = foot + int(math.ceil(B * k)) + pad
    cols = max(1, min(len(fr), 2048 // fw))
    rows = math.ceil(len(fr) / cols)
    sheet = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    meta = {}
    for i, f in enumerate(fr):
        x0, y0, x1, y1 = f['bb']
        crop = f['img'].crop(f['bb'])
        crop = crop.resize((max(1, round(crop.width * k)), max(1, round(crop.height * k))), Image.LANCZOS)
        c, r = i % cols, i // cols
        px = c * fw + round(fw / 2 + (x0 - f['ax']) * k)
        py = r * fh + round(foot + (y0 - f['ay']) * k)
        sheet.alpha_composite(crop, (px, py))
        meta[f['name']] = [i, round(fw / 2 + (x0 - f['ax']) * k), round(foot + (y0 - f['ay']) * k),
                           crop.width, crop.height]
    os.makedirs(OUT, exist_ok=True)
    sheet.save(os.path.join(OUT, key + '.webp'), 'WEBP', quality=88, method=6)
    return dict(url='assets/game/' + key + '.webp', fw=fw, fh=fh, k=k, foot=foot, frames=meta)


def box(fr):
    L = max(max(f['ax'] - f['bb'][0], f['bb'][2] - f['ax']) for f in fr)
    T = max(f['ay'] - f['bb'][1] for f in fr)
    B = max(0, max(f['bb'][3] - f['ay'] for f in fr))
    return L, T, B


fam = {}
for key, g in GROUPS.items():
    if g.get('family'):
        fam.setdefault(g['family'], []).extend(f for s in g['sheets'] for f in frames_of(s))
fam_box = {n: box(v) for n, v in fam.items()}

atlas = {}
for key, g in GROUPS.items():
    atlas[key] = bake(key, g, fam_box.get(g.get('family')))
    a = atlas[key]
    print(key, a['fw'], 'x', a['fh'], len(a['frames']), 'kare')

js = ('// OTOMATIK URETILDI: tools/bake_sprites.py  (elle degistirme)\n'
      '// her kare: [sira, x, y, en, boy] (doku pikseli; x,y gorunur kutunun sol-ust kosesi)\n'
      'export const ATLAS = ' + json.dumps(atlas, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'src', 'config', 'atlas.gen.js'), 'w').write(js)
