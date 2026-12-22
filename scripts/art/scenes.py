"""In-game backdrops, rendered to the size and geometry each game's CSS expects."""
from cards import *
import kit as K
def lvl(loc, lens, shift=0, yaw=0):
    """a level camera looking along +Y; shift moves the horizon down the picture"""
    o = K.cam(loc, (loc[0] + math.tan(math.radians(yaw)), loc[1] + 1, loc[2]), lens); o.data.shift_y = shift; return o
def ortho(loc, target, scale): return K.cam(loc, target, ortho=scale)
def hills(y=60, spec=((-30, 16), (-4, 22), (26, 18), (50, 20)), a="#8fb0d8", b="#6a8dbd"):
    for x, s in spec: rough_ball(mat(a, .95, color2=b, cscale=1, bump=.4), (x, y, -2), (s * 1.3, 6, s), int(x + 90), .4, 1.6)
def flower(x, y, r, z=0): sph(mat(r.choice(("#ffd23d", "#ffffff", "#ff7fb0")), .6), (x, y, z + .16), .06, seg=10); tube(mat("#3f8f2c"), [(x, y, z), (x, y, z + .08), (x, y, z + .15)], .012)
def tufts(n, xr, yr, seed=0, s=1):
    r = random.Random(seed); g = mat("#5fae35", .8, color2="#3d8a28", cscale=2)
    for i in range(n):
        x, y = r.uniform(*xr), r.uniform(*yr)
        for k in range(4): cyl(g, (x + r.uniform(-.08, .08), y, .1 * s), .025 * s, .26 * s, (r.uniform(-25, 25), r.uniform(-25, 25), 0), r2=.002, bevel=0, seg=6)

def race():
    outdoor("#2f8ff0", "#d8efff", light=1, sunrot=(50, 0, 40)); ground(grass("#6fb843", "#4f9a34"), 500, 0); lvl((0, -10, 3.2), 42, .056)
    hills(150, ((-70, 26), (-20, 38), (40, 34), (85, 30)))
    for i in range(26): r = random.Random(i); x = r.uniform(5, 26); (pine if i % 3 else tree)((x, r.uniform(34, 60), 0), r.uniform(2.4, 4.2), i)
    for i in range(10): r = random.Random(i + 90); pine((r.uniform(-28, -9), r.uniform(62, 74), 0), r.uniform(3, 4), i)
    con = mat("#aab0ba", .7, bump=.2); r = random.Random(5); cs = [mat(c, .6) for c in ("#e5262f", "#ffb81f", "#25b34b", "#1f7de8", "#ff6fb0", "#ffffff", "#7a3df0")]; sk = [mat(c, .6) for c in ("#f3c79a", "#c98d5c", "#8a5a38")]; hr = mat("#2a1a14", .7)
    for j in range(9):
        X = -7.5 - j * 1.0; box(con, (X, 24, .5 + j * .6), (1.0, 34, .3 + .02), bevel=.02); box(con, (X - .4, 24, .25 + j * .3), (.2, 34, .5 + j * .6), bevel=0)
        for i in range(40):
            y = 7.6 + i * .84 + r.uniform(-.1, .1); z = .68 + j * .6
            if r.random() < .12: continue
            sph(r.choice(cs), (X, y, z + .3), (.24, .26, .34), seg=10); sph(r.choice(sk), (X, y, z + .75), .19, seg=10); sph(hr, (X - .04, y, z + .8), .195, seg=8)
    box(mat("#e8ecf2", .35), (-12.6, 24, 9.4), (11, 36, .25), (0, 9, 0), .08)
    for y in (8, 17, 26, 35): cyl(mat("#dfe4ea", .3, metal=.5), (-16, y, 5), .16, 9)
    for x in (-3.6, 3.6): cyl(mat("#f4f6fa", .3), (x, 46, 2.6), .28, 5.4)
    for i in range(18):
        for j in range(3): box(mat("#16171d" if (i + j) % 2 else "#ffffff", .4), (-3.83 + i * .45, 46, 4.6 + j * .45), (.45, .2, .45), bevel=0)
    for i, (x, z, s) in enumerate(((-9, 36, 5), (13, 40, 6), (2, 27, 4), (-22, 24, 5), (24, 24, 5))): cloud((x, 100, z), s, i + 4)

def dojo():
    world("#4a2f18", "#7a4a26", .75); lvl((0, -9, 1.7), 40, -.02); w = wood("#8f562c", "#5a3118", .7); dk = wood("#4a2a17", "#2c170c", .7)
    for x in range(-6, 7): box(w, (x * 1.02, 6, 3), (.98, .2, 9), bevel=.03)
    for y in range(-14, 7): box(wood("#c08850", "#87572d", .5), (0, y * .9, -1.15), (16, .87, .2), bevel=.03)
    for x in (-3.2, 3.2): box(dk, (x, 5.7, 3), (.42, .42, 9), bevel=.05)
    for z in (4.55,): box(dk, (0, 5.6, z), (14, .5, .5), bevel=.05)
    for sx in (-1, 1):
        box(w, (sx * 4.9, 0, 3), (.2, 14, 9), bevel=0)
        for y in (-3, 0, 3): box(dk, (sx * 4.7, y, 3), (.3, .3, 9), bevel=.04)
        lantern((sx * 2.35, 5.0, 3.5), .55, "#ff8a3a"); tube(mat("#1d1a20"), [(sx * 2.35, 5, 3.9), (sx * 2.35, 5, 4.1), (sx * 2.35, 5, 4.4)], .02)
    for x in (-1.05, 1.05): box(dk, (x, 5.84, 2.0), (.1, .1, 3.2), bevel=.01)
    box(mat("#fdf3da", .8, emit=.55), (0, 5.86, 2.0), (2.0, .05, 3.1), bevel=0)
    for z in (.45, 1.23, 2.0, 2.78, 3.55): box(dk, (0, 5.8, z), (2.2, .08, .07), bevel=.01)
    for x in (-.35, .35): box(dk, (x, 5.8, 2.0), (.06, .06, 3.1), bevel=.01)
    area((-2, -2, 7.5), (0, 4, 0), 1100, 2, "#ffd9a0"); area((2.5, 0, 7.5), (0, 3, -1), 700, 2, "#ffc27a"); area((0, -8, 3), (0, 5, 1), 250, 4)

def sushi():
    world("#5a3a20", "#8a5a30", .7); lvl((0, -9, 1.4), 62); w = wood("#b0703c", "#7a4522", .7)
    for i in range(12): box(w, (0, 3, -2.2 + i * .55), (14, .15, .53), bevel=.02)
    for z in (.35, 1.5): box(wood("#d59a5e", "#9c6636", .6), (0, 2.6, z), (9.4, .7, .1), bevel=.02)
    r = random.Random(4)
    for z in (.4, 1.55):
        x = -4.3
        while x < 4.4:
            q = r.random(); c = r.choice(("#f4efe4", "#2464c8", "#c9302c", "#2f7d55", "#e8c27a", "#2b2f3a"))
            if q < .45: lathe(mat(c, .2, coat=1), [(0, 0), (.09, 0), (.13, .16), (.12, .34), (.05, .44), (.045, .58), (.07, .62), (0, .62)], (x, 2.5, z), scale=1.1); x += .4
            elif q < .8: lathe(mat(c, .15, coat=1), [(0, 0), (.1, 0), (.24, .2), (.22, .2), (.1, .05), (0, .05)], (x, 2.5, z)); lathe(mat(c, .15, coat=1), [(0, 0), (.1, 0), (.24, .2), (.22, .2), (.1, .05), (0, .05)], (x, 2.5, z + .08)); x += .6
            else: x += .5
    n = mat("#24345f", .9, bump=.2, bscale=60)
    for i in range(-3, 4):
        o = box(n, (i * 1.3, 1.0, 2.35), (1.26, .04, 1.15), bevel=.01)
    cyl(wood("#8a5a30", "#5f3a1c"), (0, 1.0, 2.86), .05, 12, (0, 90, 0))
    for x in (-3.1, 0, 3.1): lantern((x, .9, 1.25), .52, "#ffb45a")
    box(wood("#d9a066", "#a36c3a", .6), (0, .3, -1.25), (14, 2.4, .5), bevel=.05)
    area((-3, -5, 5), power=600, size=3, color="#fff0d6"); area((3, -5, 3), power=300, size=3, color="#ffc27a")

def castle():
    outdoor("#3f94e8", "#e6f4ff", light=1, sunrot=(52, 0, 40)); ground(grass(), 200, 0); lvl((0, -13, 4.6), 45, -.19); hills(80, ((-46, 14), (-14, 20), (20, 17), (48, 18)))
    box(mat("#cf9a62", .95, color2="#a5703f", cscale=.9, bump=.6, bscale=5), (0, -.6, 0), (60, 5.4, .08), bevel=.03)
    for i in range(15): r = random.Random(i + 3); (pine if i % 4 else tree)((r.uniform(-9, 11), r.uniform(6, 12), 0), r.uniform(1.1, 1.8), i)
    for i in range(4): cloud(((-9, 2, 12, 20)[i], 60, (18, 21, 17, 22)[i]), 2.6, i + 2)
    st = mat("#b3aca2", .9, color2="#7f7a75", cscale=1.6, bump=1, bscale=2.2, kind="vor"); rough_ball(grass(), (-4.5, -1.2, -.9), (2.6, 1.7, 1.5), 3, .15, 1.4)
    cyl(st, (-4.35, -1.6, 1.4), .92, 2.9, bevel=.02); cyl(st, (-4.35, -1.6, 2.9), 1.1, .34, bevel=.04)
    for i in range(12): a = i * math.tau / 12 + .2; box(st, (-4.35 + 1.0 * math.cos(a), -1.6 + 1.0 * math.sin(a), 3.22), (.2, .32, .34), (0, 0, math.degrees(a)), .03)
    box(mat("#5a3320", .7), (-4.05, -2.5, .75), (.62, .2, 1.1), (0, 0, 14), .08); box(mat("#ffcf6b", emit=1.5), (-4.2, -2.5, 2.1), (.2, .1, .36), (0, 0, 8), .03)
    r = random.Random(7)
    for i in range(30): flower(r.uniform(-6, 7), r.choice((r.uniform(2.4, 4.5), r.uniform(-5, -3.6))), r)
    tufts(60, (-6, 7), (-5.4, -3.5), 2)

def run_sky():
    outdoor("#3b95ee", "#e4f3ff", light=1, sunrot=(50, 0, 40)); ground(grass("#7cc453", "#5aa83c"), 400, -1); lvl((0, -10, 3), 45, -.08); hills(90, ((-52, 17), (-16, 25), (24, 21), (58, 22)))
    for i, (x, z, s) in enumerate(((-18, 24, 3), (10, 29, 3.4), (26, 19, 2.6), (-3, 17, 2))): cloud((x, 70, z), s, i + 2)
    for i in range(24): r = random.Random(i + 30); pine((r.uniform(-24, 24), r.uniform(28, 40), -1), r.uniform(1.4, 2.4), i)
P_ = 8.0  # one tile of the scrolling strips is this many units wide
def strip(sun_=True):
    world("#bcdcff", "#fff4e0", .8); sun((48, 0, 38), 3.6); 
def run_trees():
    strip(); ortho((0, -20, 2.6), (0, 0, .62), P_); gr = grass("#69b53c", "#45932c")
    for i in range(9):
        r = random.Random(i + 11); x = -P_ / 2 + (i + .5) * P_ / 9 + r.uniform(-.2, .2); s = r.uniform(.62, .95); y = r.uniform(0, .8)
        for d in (-P_, 0, P_):
            if abs(x + d) < P_ / 2 + 1.2: (pine if i % 3 == 1 else tree)((x + d, y, -.1), s, i)
    for i in range(10):
        r = random.Random(i + 40); x = -P_ / 2 + (i + .5) * P_ / 10
        for d in (-P_, 0, P_):
            if abs(x + d) < P_ / 2 + 1: rough_ball(gr, (x + d, -.7, -.1), (.55, .4, r.uniform(.25, .4) if d == 0 else random.Random(i + 40).uniform(.25, .4)), i, .4, 2.5, 4)
def run_ground():
    strip(); ortho((0, -20, 6), (0, 0, -.5), P_ / 2); W = P_ / 2
    def per(m):  # repeat every tile: sample noise on a circle instead of a line
        n = m.node_tree; mp = next(x for x in n.nodes if x.type == "MAPPING"); t = n.nodes.new("ShaderNodeTexCoord"); s = n.nodes.new("ShaderNodeSeparateXYZ"); n.links.new(t.outputs["Object"], s.inputs[0]); c = n.nodes.new("ShaderNodeCombineXYZ")
        for k, f in enumerate(("COSINE", "SINE")):
            a = n.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = math.tau / W; n.links.new(s.outputs[0], a.inputs[0]); b = n.nodes.new("ShaderNodeMath"); b.operation = f; n.links.new(a.outputs[0], b.inputs[0]); d = n.nodes.new("ShaderNodeMath"); d.operation = "MULTIPLY"; d.inputs[1].default_value = W / math.tau; n.links.new(b.outputs[0], d.inputs[0])
            if k: e = n.nodes.new("ShaderNodeMath"); e.operation = "ADD"; n.links.new(d.outputs[0], e.inputs[0]); n.links.new(s.outputs[1], e.inputs[1]); n.links.new(e.outputs[0], c.inputs[1])
            else: n.links.new(d.outputs[0], c.inputs[0])
        n.links.new(s.outputs[2], c.inputs[2]); n.links.new(c.outputs[0], mp.inputs[0]); return m
    box(per(mat("#c98f55", .95, color2="#9b6536", cscale=2.4, bump=.8, bscale=9)), (0, 0, -1), (W * 3, 1.6, 2), bevel=0); box(per(mat("#74c043", .9, color2="#4a9a2e", cscale=3, bump=.8, bscale=16)), (0, .5, 0), (W * 3, 1.5, .22), bevel=.1)
    r = random.Random(3)
    for i in range(24):
        x = r.uniform(-W / 2, W / 2); q = r.random(); z = r.uniform(-.95, -.2); s = r.uniform(.03, .09); h = r.uniform(.12, .26); y = r.uniform(-.2, .3); st = i
        for d in (-W, 0, W):
            if abs(x + d) > W / 2 + .3: continue
            if i % 2: rough_ball(mat("#a7a199", .9), (x + d, -.8, z), s, st, .3, 2, 3)
            for k in range(3): rr = random.Random(st * 9 + k); cyl(mat("#5fae35", .8), (x + d + rr.uniform(-.08, .08), y, .12 + h / 3), .022, h, (0, rr.uniform(-25, 25), 0), r2=.002, bevel=0, seg=6)
def space_bg():
    space_ = bpy.context.scene; world("#06071d", "#0a0a2a", .3); lvl((0, -9, 0), 40); n = random.Random(9); W = mat("#0a0b2c", 1, color2="#43207a", cscale=.16, detail=10, ramp=(.42, .78)); box(W, (0, 30, 0), (90, .1, 90), bevel=0)
    for c, x, z, p in (("#8a3dff", -9, 5, 4200), ("#ff3d9a", 8, -8, 3200), ("#1d7bff", 6, 14, 3200), ("#18c5d8", -8, -16, 2000)): area((x, 21, z), (x, 30, z), p, 6, c)
    for i in range(420): sph(mat(n.choice(("#ffffff", "#ffffff", "#bfd8ff", "#ffe2b8")), emit=n.choice([2, 4, 14])), (n.uniform(-18, 18), 29, n.uniform(-22, 22)), n.choice((.02, .03, .05, .075)), seg=8)
def pop_sky():
    outdoor("#2f8fee", "#eaf6ff", light=1.1, sunrot=(50, 0, 40)); ground(grass("#7cc453", "#5aa83c"), 300, -1); lvl((0, -10, 2.2), 38, .2)
    for i, (x, y, z, s) in enumerate(((-8, 26, 13, 2.2), (6, 28, 17, 2.4), (10, 24, 8, 1.8), (-3, 30, 7, 1.7), (-11, 30, 20, 2), (1, 26, 22, 1.7))): cloud((x, y, z), s, i)
    for x, s in ((-9, 6), (3, 8), (14, 6)): rough_ball(grass("#86cc58", "#63ae42"), (x, 34, -5), (s * 1.6, 4, s), int(x + 20), .1, 1)
    for i in range(12): r = random.Random(i); tree((r.uniform(-13, 13), r.uniform(15, 26), -1), r.uniform(1, 1.6), i)
def konbini_bg():
    world("#eaf4ff", "#ffffff", 1); ground(mat("#e9eef0", .1, coat=.7), 60, -2.6); lvl((0, -10, .6), 46); box(mat("#f2f6f6", .6), (0, 4, 3), (24, .1, 12), bevel=0); r = random.Random(8); cs = ("#e5262f", "#ffb81f", "#25b34b", "#1f7de8", "#ff6fb0", "#7a3df0", "#ff7a2e", "#19b5b0", "#ffffff"); m = {c: mat(c, .18, coat=1) for c in cs}; w = mat("#ffffff", .4)
    for i, c in enumerate(("#ff7a2e", "#ffffff", "#2ba25a", "#e5262f")): box(mat(c, .4, emit=.35), (0, 2.6, 3.5 - i * .2), (24, .3, .2), bevel=0)
    for k in range(4):
        z = -1.95 + k * 1.12; box(mat("#ffffff", .3), (0, 3.2, z), (12, 1, .08), bevel=.02); box(mat("#ffffff", emit=3), (0, 2.75, z - .07), (12, .04, .04), bevel=0); x = -5.6
        while x < 5.6:
            c = r.choice(cs); q = r.random(); h = r.uniform(.5, .74); n = r.choice((1, 2, 2, 3))
            for _ in range(n):
                if q < .4: cyl(m[c], (x, 2.95, z + h / 2 + .04), .14, h, bevel=.03); cyl(w, (x, 2.95, z + h + .08), .07, .1); x += .33
                elif q < .75: box(m[c], (x + .06, 2.95, z + h / 2 + .04), (.38, .3, h), bevel=.03); box(w, (x + .06, 2.79, z + h * .55), (.25, .01, h * .3), bevel=0); x += .44
                else: sph(m[c], (x + .04, 2.95, z + .28), (.2, .14, .27), seg=20); x += .43
    area((-2, -5, 7), power=700, size=5); area((4, -4, 5), power=300, size=5)
def water_bg():
    outdoor(light=.85, sunrot=(38, 0, 30)); m = water("#2fb0d0", "#1779a8", 2.6, .5); ground(m, 60, 0); ortho((0, -8, 14), (0, 0, 0), 10); r = random.Random(4); 
    for i in range(16): x, y = r.uniform(-5, 5), r.uniform(-7, 7); rough_ball(mat("#2a8fae", .8, color2="#1f6f90"), (x, y, -.12), (r.uniform(.3, .7), r.uniform(.25, .5), .1), i, .3, 2, 4)
def _bank(seed, flip):
    outdoor(light=.9, sunrot=(45, 0, 35)); ortho((0, -8, 10), (0, 0, 0), 10); r = random.Random(seed); s = -1 if flip else 1
    box(mat("#8a5f38", .95, color2="#6b4526", cscale=2, bump=.8, bscale=6), (0, 0, -.55), (14, 2.75, 1.0), bevel=.2); box(grass("#74c043", "#4a9a2e"), (0, .1 * s if s < 0 else .1, 0), (14, 2.6, .3), bevel=.14)
    for i in range(9): x = -4.9 + i * 1.2 + r.uniform(-.3, .3); rough_ball(mat("#a7a199", .9, color2="#7f7a74", bump=.6), (x, -1.3 if not flip else 1.25, .02), r.uniform(.16, .32), i, .4, 1.6, 4)
    for i in range(26): flower(r.uniform(-4.9, 4.9), r.uniform(-.9, 1.0), r, .15)
    tufts(90, (-5, 5), (-1.1, 1.2), seed, 1.5)
def bank_far(): _bank(3, False)
def bank_near(): _bank(8, True)
def board():
    studio(1.0); area((0, 0, 9), power=300, size=5); ortho((0, 0, 14), (0, 0, 0), 10.0); m = wood("#c98d52", "#8f5a2c", .22); next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED").inputs["Coat Weight"].default_value = 0; box(m, (0, 0, -.3), (10, 10, .6), bevel=.45, seg=8)
def counter():
    world("#fff4e0", "#fff4e0", .8); area((-3, -3, 7), power=500, size=4); ortho((0, -5, 6), (0, 0, 0), 10); box(wood("#dba66b", "#ad7340", .3), (0, 1.0, -.1), (12, 2.0, .3), bevel=.06); box(wood("#b87c45", "#875528", .3), (0, 0, -1.6), (12, .3, 3), bevel=.02)
def rhythm_bg():
    world("#12062e", "#2a0f55", .35); lvl((0, -10, 1.5), 40, .05); backdrop("#1c0d45", 9); ground(mat("#170a36", .12, coat=1), 60, -1.6); box(mat("#2a1550", .2, coat=1), (0, 4, -1.4), (13, 7, .6), bevel=.06); box(mat("#ff4fc0", emit=6), (0, .48, -1.22), (13, .04, .07), bevel=0)
    area((-4, 4, 8), (0, 4, -1), 1300, 1.5, "#ff2f8f"); area((4, 4, 8), (0, 4, -1), 1300, 1.5, "#2f9bff"); area((0, 6, 8), (0, 6, -1), 700, 2, "#a45bff")
    for x, c in ((-4.4, "#ff6fc0"), (0, "#c39bff"), (4.4, "#6fc4ff")):
        cyl(mat("#23232e", .4), (x, 5, 8.4), .4, .7); sph(mat("#ffffff", emit=14), (x, 5, 8.0), .3)
        for q in (1, .6): o = cyl(mat(c, 1, emit=1.6, alpha=.09), (x * .8, 5, 3.4), 2.1 * q, 9.6, (0, -x * 2, 0), r2=.25 * q, bevel=0)
    for i in range(20): h = .5 + 2.6 * abs(math.sin(i * 1.7) * math.cos(i * .6)); box(mat(("#ff3d9a", "#9a4bff", "#33b8ff")[i % 3], emit=2.6), (-5.7 + i * .6, 8, -1.1 + h / 2), (.4, .2, h), bevel=.05)
    for sx in (-1, 1):
        for k in range(2): box(mat("#15131f", .5), (sx * 4.6, 5.5, -.35 + k * 1.5), (1.4, 1, 1.45), bevel=.06); cyl(mat("#32303f", .3, metal=.5), (sx * 4.6, 4.97, -.35 + k * 1.5), .5, .06, (90, 0, 0)); sph(mat("#15131f", .3), (sx * 4.6, 4.93, -.35 + k * 1.5), (.2, .06, .2))
    b = mat("#0b0618", .8); r = random.Random(2)
    for i in range(30):
        x = -4.2 + (i % 15) * .6 + r.uniform(-.12, .12); y = -2.6 if i < 15 else -3.6; z = -1.15 + r.uniform(-.1, .15) - (.25 if i > 14 else 0); sph(b, (x, y, z), .24, seg=16); sph(b, (x, y, z - .5), (.36, .22, .42), seg=16)
        if i % 3 == 0: tube(b, [(x + .28, y, z - .3), (x + .36, y, z + .1), (x + .28, y, z + .55)], .075); sph(b, (x + .28, y, z + .6), .1, seg=10)
SC = dict(race=(race, 900, 1612, 0), dojo=(dojo, 780, 1000, 0), sushi=(sushi, 780, 427, 0), castle=(castle, 780, 640, 0), **{"run-sky": (run_sky, 780, 540, 0), "run-trees": (run_trees, 1200, 240, 1), "run-ground": (run_ground, 600, 156, 1),
      "space": (space_bg, 780, 1000, 0), "pop": (pop_sky, 780, 740, 0), "konbini": (konbini_bg, 780, 700, 0), "water": (water_bg, 780, 760, 0), "bank-far": (bank_far, 780, 156, 1), "bank-near": (bank_near, 780, 156, 1), "board": (board, 760, 760, 1), "counter": (counter, 780, 200, 0), "rhythm": (rhythm_bg, 780, 860, 0)})
if __name__ == "__main__":
    import sys, traceback
    out, k, smp, *ids = sys.argv[1:]
    for i in ids or SC:
        fn, w, h, tr = SC[i]
        try: reset(int(w * float(k)), int(h * float(k)), int(smp), bool(tr)); fn(); render(f"{out}/{i}.png")
        except Exception: traceback.print_exc()
