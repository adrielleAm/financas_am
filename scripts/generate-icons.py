"""Gera os ícones PNG do app Atlas a partir do mesmo desenho usado no
AtlasMark (src/App.jsx) e no public/favicon.svg: quadrado navy com dois
traços diagonais (azul/verde-água) e um recorte triangular."""
from PIL import Image, ImageDraw

NAVY = (15, 23, 42, 255)      # #0F172A
BLUE = (37, 99, 235, 255)     # #2563EB
TEAL = (20, 184, 166, 255)    # #14B8A6
LIGHT = (248, 250, 252, 255)  # #F8FAFC


def rounded_square(size, radius_ratio):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=NAVY)
    return img, d


def draw_mark(size, radius_ratio=0.28, padded=False):
    img, d = rounded_square(size, radius_ratio)
    s = size / 32.0

    def pt(x, y):
        return (x * s, y * s)

    stroke = max(2, round(4.4 * s))
    d.line([pt(6, 26), pt(16, 7)], fill=BLUE, width=stroke, joint="curve")
    d.line([pt(15.2, 13), pt(25, 26)], fill=TEAL, width=stroke, joint="curve")
    for c in (pt(6, 26), pt(16, 7), pt(15.2, 13), pt(25, 26)):
        r = stroke / 2
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=BLUE if c in (pt(6, 26), pt(16, 7)) else TEAL)

    tri = [pt(10.5, 26), pt(10.5, 18.5), pt(16.5, 22.7)]
    d.polygon(tri, fill=NAVY, outline=LIGHT, width=max(1, round(1.6 * s)))
    return img


# Ícones padrão (com respiro já embutido no próprio traçado)
for size, name in [(192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch-icon.png")]:
    draw_mark(size).save(f"public/{name}")

# Ícone maskable: precisa de ~20% de margem de segurança em cada lado,
# pois o SO pode recortar em círculo/squircle.
size = 512
canvas = Image.new("RGBA", (size, size), NAVY)
inner = draw_mark(int(size * 0.6), radius_ratio=0.0)
canvas.paste(inner, ((size - inner.width) // 2, (size - inner.height) // 2), inner)
mask_bg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
d = ImageDraw.Draw(mask_bg)
d.rounded_rectangle([0, 0, size - 1, size - 1], radius=0, fill=NAVY)
mask_bg.paste(inner, ((size - inner.width) // 2, (size - inner.height) // 2), inner)
mask_bg.save("public/icon-512-maskable.png")

# favicon.ico multi-resolução (fallback para navegadores antigos)
ico_sizes = [16, 32, 48]
ico_frames = [draw_mark(s, radius_ratio=0.22) for s in ico_sizes]
ico_frames[0].save("public/favicon.ico", sizes=[(s, s) for s in ico_sizes])

print("ok")
