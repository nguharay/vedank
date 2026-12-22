"""Build public/fonts/emoji3d.woff2: a colour-bitmap (sbix) font of Microsoft's
Fluent 3D emoji (MIT) for just the emoji this app uses.
usage: build-emoji-font.py <fluentui-emoji checkout> <src dir> <out.woff2> [px]"""
import sys, re, io, json, glob, os, struct
from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
repo, src, out = sys.argv[1:4]; PX = int(sys.argv[4]) if len(sys.argv) > 4 else 96
KEEP_FLAT = set("★☆✓✔✕✖♪♫↺↗←→↑↓↘↶⌫☰✦✧✶✴✺❅")  # type-like signs keep the text colour
index = {}
for d in os.listdir(repo + "/assets"):
    try: m = json.load(open(f"{repo}/assets/{d}/metadata.json"))
    except Exception: continue
    p = glob.glob(f"{repo}/assets/{d}/3D/*.png") or glob.glob(f"{repo}/assets/{d}/Default/3D/*.png")
    if p: index[tuple(int(x, 16) for x in m["unicode"].split() if x != "fe0f")] = p[0]
text = "".join(open(os.path.join(r, f), encoding="utf8").read() for r, _, fs in os.walk(src) for f in fs if f.endswith((".ts", ".tsx", ".css")))
used = {}
for k, p in index.items():
    s = "".join(map(chr, k))
    if s in KEEP_FLAT: continue
    if s in text or (len(k) > 1 and s in text.replace("\ufe0f", "")): used[k] = p
print(len(used), "emoji")
UPM, ASC, DESC = 512, 477, -91
order = [".notdef", "zwj", "vs16"]; cmap = {0x200D: "zwj", 0xFE0F: "vs16"}; liga = []; pics = {}
for k, p in sorted(used.items()):
    n = "e" + "_".join(f"{c:x}" for c in k); order.append(n); pics[n] = p
    if len(k) == 1: cmap[k[0]] = n
for k in sorted(used, key=len, reverse=True):
    if len(k) > 1 and all(c in cmap for c in k): liga.append(f"sub {' '.join(cmap[c] for c in k)} by e{'_'.join(f'{c:x}' for c in k)};")
vs = [f"sub {n} vs16 by {n};" for n in order[3:]]
fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
def boxg():  # a real outline sets the picture's extent
    q = TTGlyphPen(None); q.moveTo((0, DESC + 28)); q.lineTo((0, DESC + 540)); q.lineTo((512, DESC + 540)); q.lineTo((512, DESC + 28)); q.closePath(); return q.glyph()
empty = TTGlyphPen(None).glyph()
fb.setupGlyf({n: boxg() if n in pics else empty for n in order}); fb.setupHorizontalMetrics({n: (UPM if n in pics else 0, 0) for n in order})
fb.setupHorizontalHeader(ascent=ASC, descent=DESC); fb.setupOS2(sTypoAscender=ASC, sTypoDescender=DESC, usWinAscent=ASC, usWinDescent=-DESC); fb.setupNameTable({"familyName": "VedAnk Emoji 3D", "styleName": "Regular"}); fb.setupPost()
f = fb.font; sb = newTable("sbix"); sb.version = 1; sb.flags = 1; st = Strike(ppem=PX, resolution=72); sb.strikes = {PX: st}; f["sbix"] = sb
total = 0
for n in order:
    if n not in pics: st.glyphs[n] = Glyph(glyphName=n); continue
    im = Image.open(pics[n]).convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()); s = PX * .97 / max(im.size); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    c = Image.new("RGBA", (PX, PX)); c.alpha_composite(im, ((PX - im.width) // 2, (PX - im.height) // 2)); b = io.BytesIO(); c.quantize(192, Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(b, "PNG", optimize=True); total += b.tell()
    st.glyphs[n] = Glyph(glyphName=n, graphicType="png ", imageData=b.getvalue(), originOffsetX=0, originOffsetY=round((DESC + 28) * PX / UPM) - 0)
fea = "feature ccmp { lookup L { " + " ".join(liga) + " } L; } ccmp;" if liga else ""
addOpenTypeFeaturesFromString(f, "languagesystem DFLT dflt; " + fea)
f.flavor = "woff2"; f.save(out); print(total // 1024, "KB of pictures;", os.path.getsize(out) // 1024, "KB font;", len(liga), "joined")
