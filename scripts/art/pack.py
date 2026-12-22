"""PNG renders -> the webp files the app serves. usage: pack.py <render dir> ..."""
import sys, os
from PIL import Image
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/games")
cards, sprites, scenes = sys.argv[1:4]
for d, sub, q, w in ((cards, "cards", 80, 720), (sprites, "sprites", 84, 256), (scenes, "", 80, None)):
    os.makedirs(os.path.join(out, sub), exist_ok=True)
    for f in sorted(os.listdir(d)):
        if not f.endswith(".png"): continue
        im = Image.open(os.path.join(d, f)); 
        if sub == "sprites": w = 256
        if w and im.width > w: im = im.resize((w, im.height * w // im.width), Image.LANCZOS)
        im.save(os.path.join(out, sub, f[:-4] + ".webp"), quality=q, method=6)
