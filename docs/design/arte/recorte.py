"""Recorte del arte de Gemini sobre fondo verde (prompts-arte.md, v7.5).

  python3 -I recorte.py key  <entrada.jpg> <salida.png> [--sin-verde] [--magenta] [--borde N]
  python3 -I recorte.py alas <cuerpo.jpg> <cuerpo.png> <alas.png> <envergadura> <x> <y> <fila> <salida.png>

key: saca el verde (desmezcla el borde semitransparente y quita el derrame); --sin-verde, para un
recurso sin nada verde (las alas): todo píxel verdoso es brillo sobre el fondo; --borde N, para un
personaje con algo verde (el oliva de Caracara): solo se transparenta lo que está a N px del fondo.
--magenta, para un fondo magenta #FF00FF (alas-y-arte.md 10.4): lo mismo con el magenta en lugar del
verde, para personajes y alas con turquesa o cian, que el verde se come.
alas: pega las alas detrás del cuerpo; envergadura en px de la imagen original, (x, y) el centro de
montaje en px de la imagen original, fila la altura del centro dentro de alas.png (0 a 1).
Con Eleonora: alas 1400 690 650 0.52.
"""

import sys

import numpy as np
from PIL import Image, ImageFilter


def key(src, dst, no_green=False, guard=0, magenta=False):
    if magenta:
        return key_magenta(src, dst, guard)
    im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    k = g - np.maximum(r, b)
    border = np.concatenate([k[:8].ravel(), k[-8:].ravel(), k[:, :8].ravel(), k[:, -8:].ravel()])
    bg = np.median(border)
    lo, hi = 0.12 * bg, 0.55 * bg
    a = 1 - np.clip((k - lo) / (hi - lo), 0, 1)
    if guard:
        bgmask = Image.fromarray(((k > 0.5 * bg) * 255).astype(np.uint8))
        for _ in range(guard):
            bgmask = bgmask.filter(ImageFilter.MaxFilter(3))
        a = np.where(np.asarray(bgmask) > 0, a, 1.0)
    edge = np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3)])
    bgc = np.median(edge, axis=0)
    am = np.maximum(a, 1e-3)[..., None]
    fg = np.where((a > 0.98)[..., None], im, (im - (1 - am) * bgc) / am)
    fr, fgc, fb = fg[..., 0], fg[..., 1], fg[..., 2]
    fgc = np.minimum(fgc, np.maximum(fr, fb) + 6)
    soft = a < 0.98
    fgc = np.where(soft, np.minimum(fgc, fr * 0.92), fgc)
    a = np.where(soft & (k > 0.25 * bg), a * 0.6, a)
    if no_green:
        a = a * (1 - 0.7 * np.clip((fgc - fr) / 40, 0, 1))
        fgc = np.where(fgc > fr, fr * 0.9, fgc)
    out = Image.fromarray(np.dstack([fr, fgc, fb, a * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    out.crop(out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()).save(dst)


def key_magenta(src, dst, guard=0):
    """key() for #FF00FF: the key is how far red and blue both rise above green."""
    im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    k = np.minimum(r, b) - g
    border = np.concatenate([k[:8].ravel(), k[-8:].ravel(), k[:, :8].ravel(), k[:, -8:].ravel()])
    bg = np.median(border)
    lo, hi = 0.12 * bg, 0.55 * bg
    a = 1 - np.clip((k - lo) / (hi - lo), 0, 1)
    if guard:
        bgmask = Image.fromarray(((k > 0.5 * bg) * 255).astype(np.uint8))
        for _ in range(guard):
            bgmask = bgmask.filter(ImageFilter.MaxFilter(3))
        a = np.where(np.asarray(bgmask) > 0, a, 1.0)
    edge = np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3)])
    bgc = np.median(edge, axis=0)
    am = np.maximum(a, 1e-3)[..., None]
    fg = np.where((a > 0.98)[..., None], im, (im - (1 - am) * bgc) / am)
    soft = a < 0.98
    # Spill: red and blue both above green is magenta light; pull the lower of the two back to green.
    spill = np.maximum(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1] - np.where(soft, 0, 6), 0)
    fg = fg - np.dstack([spill, np.zeros_like(spill), spill])
    a = np.where(soft & (k > 0.25 * bg), a * 0.6, a)
    out = Image.fromarray(np.dstack([fg, a * 255]).clip(0, 255).astype(np.uint8), "RGBA")
    out.crop(out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()).save(dst)


def wings(src, body_png, wings_png, span, hx, hy, row, dst):
    im = np.asarray(Image.open(src).convert("RGB")).astype(float)
    k = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    bg = np.median(np.concatenate([k[:8].ravel(), k[-8:].ravel()]))
    ys, xs = np.where(k < 0.55 * bg)
    ox, oy = xs.min(), ys.min()
    body, w = Image.open(body_png), Image.open(wings_png)
    s = span / w.width
    w = w.resize((round(w.width * s), round(w.height * s)), Image.LANCZOS)
    wx, wy = round(hx - ox - w.width / 2), round(hy - oy - w.height * row)
    left, top = min(0, wx), min(0, wy)
    size = (max(body.width, wx + w.width) - left, max(body.height, wy + w.height) - top)
    c = Image.new("RGBA", size, (0, 0, 0, 0))
    c.alpha_composite(w, (wx - left, wy - top))
    c.alpha_composite(body, (-left, -top))
    c.crop(c.getchannel("A").getbbox()).save(dst)


if __name__ == "__main__":
    if sys.argv[1] == "key":
        b = sys.argv.index("--borde") if "--borde" in sys.argv else None
        key(
            sys.argv[2],
            sys.argv[3],
            "--sin-verde" in sys.argv,
            int(sys.argv[b + 1]) if b else 0,
            "--magenta" in sys.argv,
        )
    else:
        a = sys.argv[2:]
        wings(a[0], a[1], a[2], float(a[3]), float(a[4]), float(a[5]), float(a[6]), a[7])
