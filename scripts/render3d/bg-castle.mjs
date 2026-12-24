/* The castle battlefield: node scripts/render3d/bg-castle.mjs <keep.webp> <sakura.webp>
   Paints the old stone tower out of castle.webp and sets the Japanese castle and
   cherry trees in, so the game matches its cover. Writes public/games/castle-2.webp. */
import sharp from "sharp"; import path from "node:path"; import { fileURLToPath } from "node:url";
const G = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/games"); const [keep, tree] = process.argv.slice(2);
const src = path.join(G, "castle.webp"); const W = 780, H = 640;
/* the right side, mirrored, covers the tower and its mound; its edge fades out */
const fade = Buffer.from(`<svg width="230" height="${H}"><defs><linearGradient id="g"><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="v" x2="0" y2="1"><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff"/></linearGradient><mask id="m"><rect width="230" height="${H}" fill="url(#v)"/></mask></defs><rect width="230" height="${H}" fill="url(#g)" mask="url(#m)"/></svg>`);
const base = await sharp(src).resize(W, H).toBuffer();
const patch = await sharp(base).extract({ left: W - 230, top: 0, width: 230, height: H }).flop().ensureAlpha().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
const put = async (f, w, left, top) => { const m = await sharp(f).trim().resize({ width: w }).png().toBuffer({ resolveWithObject: true }); const cut = Math.max(0, -left); return { input: await sharp(m.data).extract({ left: cut, top: 0, width: m.info.width - cut, height: m.info.height }).toBuffer(), left: Math.max(0, left), top }; };
const shade = Buffer.from(`<svg width="${W}" height="${H}"><defs><radialGradient id="s"><stop offset="0" stop-color="#0c2a08" stop-opacity=".6"/><stop offset="1" stop-color="#0c2a08" stop-opacity="0"/></radialGradient></defs><ellipse cx="110" cy="492" rx="185" ry="26" fill="url(#s)"/><ellipse cx="308" cy="438" rx="70" ry="13" fill="url(#s)"/><ellipse cx="664" cy="428" rx="66" ry="12" fill="url(#s)"/></svg>`);
await sharp(base).composite([{ input: patch, left: 0, top: 0 }, { input: shade, left: 0, top: 0 }, await put(tree, 150, 598, 262), await put(tree, 160, 230, 262), await put(keep, 270, -36, 148)]).webp({ quality: 80, effort: 6 }).toFile(path.join(G, "castle-2.webp"));
