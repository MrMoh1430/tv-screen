# يرسم أيقونات التطبيق: كثيب ذهبي وهلال على سماء ليلية
import sys
from PIL import Image, ImageDraw
def icon(size, path):
    s = size * 4
    im = Image.new("RGBA", (s, s))
    d = ImageDraw.Draw(im)
    for y in range(s):  # تدرّج السماء
        t = y / s
        c = (int(11 + 30 * t), int(20 + 40 * t), int(48 + 60 * t), 255)
        d.line([(0, y), (s, y)], fill=c)
    m = Image.new("L", (s, s), 0); md = ImageDraw.Draw(m)
    md.ellipse([s*.50, s*.12, s*.82, s*.44], fill=255)   # القمر
    md.ellipse([s*.58, s*.07, s*.90, s*.39], fill=0)     # قصّ الهلال
    im.paste((255, 226, 160, 255), (0, 0), m)
    im2 = Image.new("RGBA", (s, s)); im2.paste(im, (0, 0))
    d = ImageDraw.Draw(im2)
    d.pieslice([-s*.4, s*.55, s*1.0, s*1.5], 180, 360, fill=(201, 138, 90, 255))
    d.pieslice([s*.2, s*.68, s*1.5, s*1.5], 180, 360, fill=(122, 78, 51, 255))
    mask = Image.new("L", (s, s), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, s, s], s*.2, fill=255)
    out = Image.new("RGBA", (s, s)); out.paste(im2, (0, 0), mask)
    out.resize((size, size), Image.LANCZOS).save(path)
o = sys.argv[1]
for n, z in [("icon-80", 80), ("icon-130", 130), ("icon-512", 512)]: icon(z, f"{o}/{n}.png")
