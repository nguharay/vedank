/* node scripts/render3d/render-items.mjs [--draft] [scene ...]
   Renders scenes.js with headless Edge/Chrome and writes public/art/<name>.webp. */
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
import sharp from "sharp";
const dir = path.dirname(fileURLToPath(import.meta.url)); const args = process.argv.slice(2); const draft = args.includes("--draft"); const want = args.filter((a) => !a.startsWith("--"));
const outArg = args.find((a) => a.startsWith("--out=")); const out = outArg ? outArg.slice(6) : path.join(dir, "../../public/games/sprites"); fs.mkdirSync(out, { recursive: true });
const bin = process.env.BROWSER_BIN ?? "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; const port = 9400 + Math.floor(Math.random() * 400);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "r3d-"));
const br = spawn(bin, ["--headless=new", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--no-first-run", "--mute-audio", `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, "about:blank"], { stdio: "ignore" });
let tabs; for (let i = 0; i < 60 && !tabs; i++) { await new Promise((r) => setTimeout(r, 250)); tabs = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); };
const ev = (expression) => new Promise((ok, no) => { const i = ++id; wait.set(i, (d) => { const e = d.error ?? d.result?.exceptionDetails; if (e) no(new Error(e.exception?.description ?? JSON.stringify(e))); else ok(d.result.result.value); }); ws.send(JSON.stringify({ id: i, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } })); });
let bad = 0;
try {
  for (const f of ["engine.js", "items.js"]) await ev(fs.readFileSync(path.join(dir, f), "utf8") + ";1");
  const all = JSON.parse(await ev("JSON.stringify(Object.fromEntries(Object.entries(SCENES).map(([k,s])=>[k,{size:s.size,spp:s.spp,q:s.q}])))"));
  for (const n of want.length ? want : Object.keys(all)) {
    const [w, h] = all[n].size ?? [560, 400]; const k = draft ? 0.6 : 1; const t = Date.now();
    /* rendered at 1.25x and scaled down: cleaner edges and less grain */
    const W = Math.round(w * k * (draft ? 1 : 1.25)), H = Math.round(h * k * (draft ? 1 : 1.25));
    try { const u = await ev(`renderScene(${JSON.stringify(n)},${W},${H},${draft ? 40 : all[n].spp ?? 140})`);
      const f = path.join(out, `${n}.webp`); await sharp(Buffer.from(u.split(",")[1], "base64")).resize(Math.round(w * k), Math.round(h * k)).webp({ quality: all[n].q ?? 80, effort: 6 }).toFile(f);
      console.log(n, `${((Date.now() - t) / 1000).toFixed(1)}s`, `${(fs.statSync(f).size / 1024).toFixed(0)}KB`);
    } catch (e) { bad++; console.log("FAIL", String(e.message).slice(0, 700)); }
  }
} finally { br.kill(); ws.close(); setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true }); process.exit(bad ? 1 : 0); }, 400); }
