#!/usr/bin/env python3
"""Estrae i loghi dal volantino (volantino.jpg) in PNG trasparenti.

Il volantino e' l'unica fonte dei loghi di partner e community, quindi li
ritagliamo da li. Lo script e' ripetibile: se il volantino cambia basta
rilanciarlo. Per i loghi generici servono versioni vettoriali/originali:
basta sostituire il file in assets/logos/ mantenendo lo stesso nome.

Uso:  python3 -I tools/extract_logos.py [percorso/volantino.jpg]
"""
import sys
import os
from collections import deque

from PIL import Image, ImageFilter
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "volantino.jpg")
OUT = os.path.join(ROOT, "assets", "logos")
SCALE = 4

# nome -> (x0, y0, x1, y1, opzioni)   coordinate in pixel sul volantino 864x1152
LOGOS = {
    # lockup grandi dalla pillola in alto (risoluzione migliore)
    "gdg-nebrodi":        (212, 46, 418, 100, {}),
    "iis-verona-trento":  (446, 42, 653, 100, {}),
    # lockup orizzontali piccoli dalla fascia in basso
    "gdg":                (28, 1089, 214, 1119, {}),
    "gdg-nebrodi-h":      (224, 1089, 344, 1119, {}),
    "iis-verona-trento-h": (354, 1085, 510, 1122, {}),
    "devfest-mediterranean": (520, 1088, 591, 1120, {}),
    "wtm-italia":         (600, 1088, 747, 1120, {}),
    "flutter-messina":    (755, 1087, 833, 1121, {}),
    # badge circolare dell'hackathon su fondo navy
    "messina-in-tasca":   (68, 895, 184, 1011, {"circle": True}),
}


def border_connected_white(mask):
    """True per i pixel 'quasi bianchi' collegati al bordo (lo sfondo)."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if mask[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if mask[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))
    return seen


def erode(mask):
    m = mask.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx:
                m &= np.roll(np.roll(mask, dy, axis=0), dx, axis=1)
    return m


def dilate(mask, times=1):
    m = mask.copy()
    for _ in range(times):
        m, prev = m.copy(), m
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy or dx:
                    m |= np.roll(np.roll(prev, dy, axis=0), dx, axis=1)
    return m


def extract(im, box, opts):
    x0, y0, x1, y1 = box
    big = im.crop(box).resize(((x1 - x0) * SCALE, (y1 - y0) * SCALE), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=55, threshold=2))
    rgb = np.asarray(big).astype(np.float32)

    alpha = np.ones(rgb.shape[:2], dtype=np.float32)
    if not opts.get("circle"):
        whiteness = rgb.min(axis=2)
        # alpha morbido sul bianco: in composizione su superficie bianca si
        # riottiene il pixel di partenza (i loghi vanno solo su fondo chiaro)
        soft = np.clip((236.0 - whiteness) / 16.0, 0.0, 1.0)   # 220->1, 236->0
        bg = border_connected_white(soft < 0.5)
        # apertura morfologica: elimina i puntini di rumore JPEG isolati
        # mantenendo i bordi morbidi dei tratti veri
        solid = dilate(erode(soft >= 0.5), 2)
        alpha = np.where(bg & ~solid, 0.0, np.where(bg, soft, 1.0))
        # decontaminazione: togliamo il bianco dello sfondo dai bordi
        a = np.maximum(alpha, 1e-3)[..., None]
        rgb = np.clip((rgb - (1.0 - a) * 255.0) / a, 0, 255)
    else:
        h, w = alpha.shape
        yy, xx = np.mgrid[0:h, 0:w]
        cy, cx = (h - 1) / 2.0, (w - 1) / 2.0
        r = np.hypot(yy - cy, xx - cx)
        rad = min(h, w) / 2.0 - 1.0
        alpha = np.clip((rad - r) / (2.0 * SCALE / 2.0), 0.0, 1.0)

    rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    if not opts.get("circle"):
        bbox = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
        pad = 2 * SCALE
        bbox = (max(bbox[0] - pad, 0), max(bbox[1] - pad, 0),
                min(bbox[2] + pad, out.size[0]), min(bbox[3] + pad, out.size[1]))
        out = out.crop(bbox)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    im = Image.open(SRC).convert("RGB")
    if im.size != (864, 1152):
        print(f"Attenzione: attesa 864x1152, trovata {im.size}: le coordinate potrebbero essere sbagliate.")
    for name, (x0, y0, x1, y1, opts) in LOGOS.items():
        out = extract(im, (x0, y0, x1, y1), opts)
        path = os.path.join(OUT, name + ".png")
        out.save(path, optimize=True)
        print(f"{name:24s} {out.size[0]:4d}x{out.size[1]:<4d} -> {os.path.relpath(path, ROOT)}")


if __name__ == "__main__":
    main()
