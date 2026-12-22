"""The picture on each game's card: one small lit scene per game (4:3)."""
from kit import *
import props as P
import kit as _k
def cam(loc, target=(0, 0, 0), lens=60, *a, **k): return _k.cam(loc, target, lens * .82, *a, **k)

def outdoor(top="#4aa8f0", bottom="#dff1ff", k=1.0, sunrot=(48, 0, 38), light=.9):
    world(top, bottom, light); sun(sunrot, 3.6 * k)
def num(s, loc, size=.6, m=None, rot=(90, 0, 0), h=.07): return text(m or mat("#ffffff", .25, coat=1), s, loc, size, rot, h, .02)
def bubble(s, loc, r=.0): pass

def river():
    outdoor(light=.8); ground(water("#2aa7c4", "#0d5f8c", 2.2, .35), 60, 0)
    P.pad((0, 0, .06), 1.35, 60, 1); P.frog((0, .1, .12), .82, 12); P.pad((-2.5, 1.5, .05), 1.1, 200, 2); P.pad((2.5, 1.2, .05), 1.15, 100, 3); P.pad((2.0, -1.5, .05), .8, 10, 4)
    P.lotus((-1.95, -.75, .12), .62); P.lotus((1.7, 3.0, .1), .8, "#ffb64d", "#fff8e0")
    for i in range(16):
        r = random.Random(i); x = r.uniform(-6, 6); tube(mat("#5f9e35", .6), [(x, 6, 0), (x + r.uniform(-.2, .2), 6, 1.2), (x + r.uniform(-.5, .5), 6, r.uniform(1.8, 2.8))], .05)
        if i % 3 == 0: cyl(mat("#6f4422", .9), (x, 5.9, 2.1), .11, .6)
    cam((0, -7.2, 4.1), (0, .35, .75), 62, 3.2, focus=(0, -.6, .9))

def space():
    world("#0a0c2e", "#1a1450", .5); n = random.Random(3)
    for i in range(170): sph(mat("#ffffff", emit=n.choice([4, 8, 16])), (n.uniform(-26, 26), 30, n.uniform(-18, 20)), n.uniform(.03, .1), seg=8)
    for c, l, s in (("#7a2cff", (-9, 28, 3), 7), ("#ff3d9a", (8, 28, -5), 6), ("#1d7bff", (3, 28, 9), 7)):
        m = mat(c, 1, emit=.5); b = next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED"); area(l[:1] + (24,) + l[2:], (l[0], 30, l[2]), 900, s, c)
    box(mat("#0b0d30", 1, color2="#231a66", cscale=.09, detail=8), (0, 32, 0), (90, .1, 60), bevel=0)
    area((-5, -5, 5), power=900, size=2, color="#fff0dd"); area((6, 0, -2), power=500, size=3, color="#7a5cff"); area((0, 6, 5), power=500, size=3, color="#4fc8ff")
    P.rocket((-.3, 0, -.1), 1.05, (0, 38, 0), True)
    P.asteroid((2.5, .6, .95), .8, 1); P.asteroid((-2.6, .9, -.7), .62, 2, "#8c8f9e", "#4d4f60"); P.asteroid((2.0, -.8, -1.45), .42, 3, "#a06a4e", "#5c3427")
    sph(mat("#ffb765", .7, color2="#c96f3c", cscale=1.4, stretch=(.3, .3, 5)), (-3.1, 5, 2.2), 1.35); r = cyl(mat("#ffe2b0", .6, color2="#b98553", cscale=5), (-3.1, 5, 2.2), 2.4, .03, (68, 18, 0), bevel=0)
    cam((0, -9, .6), (0, 0, .05), 62)

def ninja():
    world("#3a2412", "#6b3f1e", .7); area((-3, -4, 6), power=800, size=2, color="#ffe3b0"); area((4, 1, 4), power=350, size=2, color="#ffb35a"); area((0, -6, 1), power=130, size=4)
    ground(wood("#a8693a", "#6e3f1f", .6), 40, -1.6); backdrop("#6a3d1e", 5)
    for x in range(-6, 7): box(wood("#8a5229", "#5b3217", .8), (x * 1.1, 4.8, 1), (1.04, .2, 9), (0, 0, 0))
    for sx in (-1, 1): P.lantern((sx * 3.3, 3.2, 2.2), .8)
    for dz, rot in ((.5, 14), (-.42, -4)):
        pass
    a = P.half("watermelon", (-.15, 0, -.05), 1.12)
    P.half("orange", (-2.35, .5, .75), .72); P.fruit("apple", (2.3, .4, .9), .68); P.fruit("kiwi", (2.35, -.3, -.85), .55); P.half("kiwi", (-2.2, -.4, -.95), .55); P.bomb((3.6, 1.6, -.6), .55)
    bl = poly(mat("#eef4fb", .08, metal=1), [(-3.6, -.05), (-3.3, .13), (2.4, .13), (2.4, -.13), (-3.2, -.13)], .05, (0, -1.15, .05), (90, -28, 0), .02); cyl(mat("#20242e", .6, bump=.8, bscale=30), (0, 0, 0), .13, 1.3, (0, 90, 0)).matrix_world = Matrix.Translation((0, -1.17, .05)) @ Matrix.Rotation(math.radians(28), 4, "Y").inverted() @ Matrix.Translation((3.1, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, "Y")
    r = random.Random(2)
    for i in range(34): a = r.uniform(0, 6.28); d = r.uniform(1.15, 2.0); sph(mat("#f0303c", .05, coat=1, sss=.3), (d * math.cos(a), -1 - r.random() * .5, d * .8 * math.sin(a)), r.uniform(.03, .1), seg=16)
    cam((0, -8.6, .9), (0, 0, .05), 60, 4, focus=(0, -.4, 0))

def pop():
    outdoor("#2f8fee", "#e8f6ff", light=1.1); 
    for i, (x, y, z, s) in enumerate(((-3.6, 7, 1.8, 1.2), (3.2, 8, 2.8, 1.4), (.4, 9, -1.9, 1.7), (-5, 9, -1.6, 1.5), (5.5, 9, -1.2, 1.5))): cloud((x, y, z), s, i)
    for x, y, z, s, c, t in ((-1.7, 0, .35, .92, "#e8202f", "8"), (.15, -.4, -.1, 1.02, "#ffb800", "5"), (1.95, .1, .5, .9, "#1f7de8", "13"), (-.75, 1.6, 1.25, .75, "#25b34b", ""), (1.05, 1.7, 1.45, .75, "#9a3df0", ""), (-2.9, 1.8, 1.1, .65, "#ff6fb0", "")):
        P.balloon((x, y, z), s, c, 1.2)
        if t: num(t, (x, y - .93 * s, z + .2 * s), .78 * s if len(t) == 1 else .6 * s, h=.05)
    cam((0, -9, -.4), (0, 0, .15), 62)

def runner():
    outdoor(light=.95, sunrot=(55, 0, 60)); g = ground(grass(), 80, 0)
    box(mat("#c98f55", .95, color2="#9b6536", cscale=1.5, bump=.7, bscale=9), (0, -.4, -.05), (60, 1.9, .16), bevel=.05)
    for i in range(18):
        r = random.Random(i + 7); x = r.uniform(-9, 9); y = r.uniform(3, 9); (tree if i % 2 else pine)((x, y, 0), r.uniform(1, 1.6), i)
    for x, s in ((-9, 5), (-1, 7), (9, 6)): rough_ball(mat("#7f9bc0", .95, color2="#5b79a3", cscale=1, bump=.4), (x, 30, -1), (s * 1.3, 3, s), int(x + 20), .4, 1.6)
    cloud((-3, 16, 5.2), 1.1, 3); cloud((4.5, 18, 6), 1.4, 4)
    P.rock((1.75, -.45, .42), .68, 4); P.log((4.3, -.3, .45), .7)
    for i in range(26): r = random.Random(i + 50); x = r.uniform(-4, 4); y = r.choice((r.uniform(.8, 1.6), r.uniform(-2.2, -1.5))); sph(mat(r.choice(("#ffd23d", "#ffffff", "#ff7fb0")), .6), (x, y, .16), .06, seg=12); tube(mat("#3f8f2c"), [(x, y, 0), (x, y, .08), (x, y, .15)], .012)
    hero((-.75, -.45, .85), .95, run=True); cam((0, -7.8, 1.9), (.1, 0, 1.15), 60, 5, focus=(0, -.4, .8))

def hero(loc=(0, 0, 0), s=1, run=False, rot=25):
    """the little ninja: headband, topknot spikes, brown gi"""
    a = D.objects.new("h", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects)
    skin = mat("#f3c79a", .45, sss=.25); hair = mat("#2a1a14", .5, coat=.3); gi = mat("#a8683a", .85, bump=.3, bscale=40); red = mat("#c9252d", .6); belt = mat("#d9a53a", .6)
    sph(gi, (0, 0, .42), (.36, .3, .42)); tor(belt, (0, 0, .34), .335, .055, scale=(1.02, .88, 1.2)); sph(skin, (0, 0, 1.12), (.52, .48, .47))
    sph(hair, (0, .08, 1.24), (.545, .5, .43)); tor(red, (0, 0, 1.27), .505, .06, (6, 0, 0), (1.02, .95, 1.35)); sph(gold(), (0, -.5, 1.24), (.1, .04, .07))
    for x, y, t, h in ((-.2, .05, -22, .5), (0, .05, 0, .62), (.2, .05, 22, .5), (-.1, .25, -10, .5), (.12, .27, 12, .5)): cyl(hair, (x * 1.3, y, 1.72), .15, h, (0, t, 0), r2=.005, bevel=0)
    for q in (-1, 1):
        sph(mat("#15131f", .05, coat=1), (q * .18, -.44, 1.09), (.065, .05, .095)); sph(mat("#fff", .2, emit=3), (q * .18 - .02, -.485, 1.13), .022); sph(mat("#ff9a90", .6), (q * .32, -.37, .96), (.07, .03, .045))
    sph(mat("#7a2a26", .4), (0, -.47, .95), (.07, .03, .05)); tube(red, [(.45, .2, 1.27), (.75, .35, 1.4), (1.05, .4, 1.25)], .05); tube(red, [(.45, .2, 1.24), (.7, .4, 1.2), (.9, .45, 1.0)], .045)
    L = ((-.17, -.35, .28, 0), (.17, .38, .08, 0)) if run else ((-.17, 0, 0, 0), (.17, 0, 0, 0))
    for x, d, u, _ in L: tube(gi, [(x, 0, .2), (x, d * .6, -.05 + u * .5), (x, d, -.22 + u)], .12); sph(mat("#2b2430", .6), (x, d - .06, -.25 + u), (.12, .19, .1))
    for x, d in (((-.36, .3), (.36, -.32)) if run else ((-.36, -.12), (.36, -.12))): tube(gi, [(x * .9, 0, .62), (x * 1.35, d * .5, .45), (x * 1.2, d, .5)], .095); sph(skin, (x * 1.18, d * 1.15, .52), .1)
    for o in set(bpy.context.collection.objects) - before: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, math.radians(rot + (30 if run else 0)))

def castle_body(loc=(0, 0, 0), s=1):
    a = D.objects.new("cs", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects)
    st = mat("#a39c92", .9, color2="#6f6a66", cscale=2.4, bump=1, bscale=2.4, kind="vor"); wall = mat("#f7f1e4", .7); roof = mat("#33475c", .4, color2="#22303f", cscale=8, stretch=(6, 1, 1), bump=.5, bscale=6); tr = mat("#5a3320", .6)
    lathe(st, [(1.75, 0), (1.35, .85), (0, .85)], seg=4, rot=(0, 0, 45)); z = .85
    for i, w in enumerate((1.75, 1.35, .95)):
        box(wall, (0, 0, z + .32), (w, w, .64), bevel=.02); box(tr, (0, 0, z + .08), (w + .04, w + .04, .07), bevel=.01)
        for x in (-.28, .28): box(mat("#ffcf6b", .5, emit=2.2), (x * w, -w / 2 - .005, z + .36), (.2, .03, .26), bevel=.01); box(tr, (x * w, -w / 2 - .02, z + .36), (.03, .03, .28), bevel=0)
        z += .64; W = w * .5 + .36
        P_ = [(W * 1.414, -.06), (W * 1.36, .02), (W * 1.05, .1), (W * .8, .22), ((w * .5 - .16) * 1.3, .42), (0, .42 if i < 2 else .72)]
        lathe(roof, P_, (0, 0, z), (0, 0, 45), seg=4)
        for q in range(4):
            t = math.radians(45 + 90 * q); c = Vector((math.cos(t), math.sin(t), 0)); tube(gold(), [c * W * 1.4 + Vector((0, 0, z)), c * W * 1.47 + Vector((0, 0, z + .07)), c * W * 1.5 + Vector((0, 0, z + .17))], .035)
        z += .3
    for q in (-1, 1): tube(gold(), [(q * .22, 0, z + .32), (q * .34, 0, z + .5), (q * .22, 0, z + .66)], .045)
    for o in list(bpy.context.collection.objects):
        if o not in before:
            o.parent = a
            if o.type == "MESH" and len(o.data.polygons) and o.data.materials and o.data.materials[0] in (st, roof):
                for p in o.data.polygons: p.use_smooth = False
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, math.radians(18)); return a

def castle():
    outdoor("#3f94e8", "#ffeccb", light=.95, sunrot=(55, 0, 55)); ground(grass(), 80, 0); rough_ball(grass(), (-1.3, .8, -1.1), (3.2, 2.8, 1.5), 3, .12, 1.3)
    castle_body((-1.35, .6, .25), .92)
    for i in range(16): r = random.Random(i + 3); pine((r.uniform(-9, 9), r.uniform(5, 11), 0), r.uniform(1, 1.7), i)
    for x, s in ((-8, 6), (3, 7), (12, 6)): rough_ball(mat("#8aa6c8", .95, color2="#6485b0", cscale=1), (x, 34, -1), (s * 1.3, 3, s), int(x + 20), .4, 1.6)
    cloud((3.5, 18, 6.2), 1.3, 3)
    for i, (x, y) in enumerate(((-4.2, -.2), (-3.6, 1.8), (1.5, 2.0))): blossom((x, y, 0), 1.1, i)
    monster((2.15, -1.3, .02), .85, "#8b47e6"); monster((3.5, .1, .02), .62, "#f0672e"); cam((0, -10.6, 2.6), (.15, 0, 2.0), 55, 5, focus=(0, -.5, 1.4))
    for i, (x, z) in enumerate(((.55, 1.75), (1.05, 1.5))): tube(mat("#8a5a30", .6), [(x - .3, -1.0, z + .17), (x, -1.0, z), (x + .3, -1.0, z - .17)], .022); cyl(steel(), (x + .36, -1.0, z - .2), .06, .16, (0, 120, 0), r2=.002, bevel=0)

def blossom(loc, s=1, seed=0):
    r = random.Random(seed); tube(mat("#5b3a2a", .9), [loc, (loc[0] + .1, loc[1], loc[2] + .6 * s), (loc[0] - .05, loc[1], loc[2] + 1.2 * s)], .09 * s)
    for i in range(7): rough_ball(mat("#ffb3d1", .7, color2="#ff7fb0", cscale=4, bump=.8, bscale=10, sss=.2), (loc[0] + r.uniform(-.45, .45) * s, loc[1] + r.uniform(-.3, .3) * s, loc[2] + (1.35 + r.uniform(-.25, .35)) * s), .4 * s, i, .5, 2.4, 4)
def monster(loc, s=1, c="#8b47e6"):
    a = D.objects.new("m", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects); m = mat(c, .3, coat=.6, sss=.15, bump=.1, bscale=16)
    organic(m, [((0, 0, .7), (.62, .55, .62)), ((-.4, -.1, .12), (.2, .26, .15)), ((.4, -.1, .12), (.2, .26, .15)), ((-.66, -.1, .65), (.16, .16, .25)), ((.66, -.1, .65), (.16, .16, .25))])
    for x in (-1, 1): P.eye((x * .21, -.47, .86), .16, (x * .05 - .3, -1, 0)); tube(mat("#fff2d0", .3, coat=.6), [(x * .34, 0, 1.18), (x * .5, 0, 1.38), (x * .44, 0, 1.6)], .1, radii=[1, .7, .1])
    sph(mat("#3a1030", .5), (0, -.5, .52), (.26, .1, .12))
    for x in (-.13, .13): cyl(mat("#ffffff", .2, coat=1), (x, -.585, .56), .05, .12, (180, 0, 0), r2=.004, bevel=0)
    for o in set(bpy.context.collection.objects) - before: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, math.radians(-22))

def nigiri(loc, s=1, k="salmon", rot=0):
    x, y, z = loc; rz = math.radians(rot); r = random.Random(3); rice = mat("#fffdf6", .5, sss=.3)
    grp = D.objects.new("n", None); bpy.context.collection.objects.link(grp); before = set(bpy.context.collection.objects)
    sph(rice, (0, 0, .22), (.58, .3, .22))
    for i in range(330):
        t = r.uniform(0, 6.283); p = math.acos(r.uniform(-.6, 1)); v = Vector((.58 * math.sin(p) * math.cos(t), .3 * math.sin(p) * math.sin(t), .22 + .22 * math.cos(p))); sph(rice, v, (.055, .028, .028), (r.uniform(0, 90), r.uniform(0, 90), r.uniform(0, 180)), 10)
    if k == "ebi": top = mat("#ff9a6b", .25, coat=.7, sss=.3, )
    elif k == "tamago": top = mat("#ffd23f", .35, coat=.3, sss=.3, bump=.15)
    elif k == "tuna": top = mat("#d3203a", .16, coat=.9, sss=.3)
    else: top = mat("#ff7a3a", .16, coat=.9, sss=.35)
    o = box(top, (0, 0, .47), (1.3, .6, .13), bevel=.06); mod(o, "SUBSURF", levels=3, render_levels=3, subdivision_type="SIMPLE") if False else None
    me = bmesh.new(); me.from_mesh(o.data); bmesh.ops.subdivide_edges(me, edges=me.edges, cuts=12, use_grid_fill=True); me.to_mesh(o.data); me.free(); shift(o, lambda c: Vector((c.x, c.y * (1 - .25 * (c.x / .65) ** 4), c.z - .3 * (c.x / .65) ** 2 * .75 - .35 * abs(c.y / .3) ** 3 * .3)))
    if k in ("salmon", "ebi", "tuna"):
        ln = mat({"salmon": "#ffe0c4", "ebi": "#fff6ee", "tuna": "#f0808a"}[k], .2, coat=.8, sss=.2)
        for i in range(6):
            u = -.5 + i * .2; tube(ln, [(u + v * .16, v * .29, .47 + .068 - .3 * ((u + v * .16) / .65) ** 2 * .75 - .35 * abs(v * .97) ** 3 * .3 - .012) for v in (-1, -.8, -.5, 0, .5, .8, 1)], .02 if k != "ebi" else .034)
    if k == "ebi": poly(mat("#f0402a", .2, coat=1), [(0, 0), (.32, .2), (.24, 0), (.32, -.2)], .06, (.55, 0, .32), (0, 14, 0), .02)
    if k == "tamago": tube(mat("#16241b", .6), [(0, -.33, .15), (0, -.32, .5), (0, 0, .57), (0, .32, .5), (0, .33, .15)], .06)
    for q in set(bpy.context.collection.objects) - before: q.parent = grp
    grp.location = loc; grp.scale = (s,) * 3; grp.rotation_euler = (0, 0, rz)
def plate(loc, r=1, c="#2464c8"):
    lathe(mat("#fbf8f0", .1, coat=1), [(0, 0), (.6 * r, 0), (.62 * r, .03), (.8 * r, .09), (.8 * r, .13), (.6 * r, .07), (0, .06)], loc); lathe(mat(c, .1, coat=1), [(.8 * r, .09), (1.0 * r, .17), (1.0 * r, .21), (.8 * r, .13)], loc)
def lantern(loc, s=1, c="#ff4a2a"):
    x, y, z = loc; lathe(mat(c, .7, emit=1.6), [(.28, -.62)] + [(.5 * math.cos(a) ** .5 + .06 * (i % 2), .6 * math.sin(a)) for i, a in enumerate([(-1.3 + 2.6 * i / 18) for i in range(19)])] + [(.28, .62)], loc, scale=s)
    for q in (-1, 1): cyl(mat("#1d1a20", .4), (x, y, z + q * .64 * s), .29 * s, .1 * s)
P.lantern = lantern

def sushi():
    world("#5a3a20", "#a8703f", .8); area((-3, -4, 6), power=750, size=2.5, color="#fff0d6"); area((4, -1, 4), power=250, size=3, color="#ffc27a"); area((0, 5, 4), power=250, size=3)
    ground(wood("#c98d52", "#94602f", .5), 40, -.16); box(mat("#3a3f48", .35, metal=.6), (0, .15, -.1), (30, 2.7, .1)); box(steel(), (0, -1.28, -.03), (30, .1, .12)); box(steel(), (0, 1.58, -.03), (30, .1, .12))
    for x, c, k, r in ((-2.25, "#d8262e", "tuna", 24), (0, "#2464c8", "salmon", 24), (2.25, "#e8a91c", "ebi", 24)): plate((x, .1, -.02), 1.02, c); nigiri((x - .03, .33, .05), .93, k, r); nigiri((x + .06, -.25, .05), .93, k, r)
    plate((-3.6, 2.7, 0), .8, "#2f9a50"); nigiri((-3.6, 2.7, .05), .9, "tamago", 20)
    for x in (-3.2, 0, 3.2): lantern((x, 6, 3.6), 1.15, "#ff8a3a")
    for x in range(-5, 6): box(mat("#26345c", .85), (x * 1.5, 5, 5.6), (1.44, .04, 1.9), bevel=.01)
    sph(mat("#7ab648", .7, bump=.8, bscale=14), (1.15, -1.75, .02), (.24, .2, .17)); lathe(mat("#20222b", .1, coat=1), [(0, 0), (.4, 0), (.5, .2), (.46, .2), (.38, .06), (0, .06)], (-1.2, -1.9, -.16)); cyl(mat("#2a0f08", .02, coat=1), (-1.2, -1.9, -.02), .43, .02, bevel=0)
    cam((0, -7.6, 4.3), (0, .5, .55), 62, 4, focus=(0, -.2, .3))

def race():
    outdoor(light=.95, sunrot=(45, 0, -40)); ground(grass(), 160, -.1); box(mat("#565b66", .9, bump=.35, bscale=30, color2="#474b55", cscale=3), (0, 30, -.06), (6.4, 90, .1), bevel=0)
    for x in (-1.07, 1.07):
        for i in range(14): box(mat("#ffffff", .7), (x, -4 + i * 2.6, 0), (.1, 1.2, .02), bevel=0)
    for x in (-3.35, 3.35):
        for i in range(44): box(mat("#e3242b" if i % 2 else "#ffffff", .5, coat=.4), (x, -5 + i, .03), (.36, .98, .18), bevel=.05)
    for x in (-3.5, 3.5): cyl(mat("#f4f6fa", .3, metal=.3), (x, 7, 2), .13, 4.2)
    for i in range(16):
        for j in range(3): box(mat("#16171d" if (i + j) % 2 else "#ffffff", .4), (-3.28 + i * .4375, 7, 3.4 + j * .32), (.437, .1, .32), bevel=0)
    for sx in (-1, 1):
        for i in range(9): r = random.Random(i + sx * 20); (tree if i % 3 else pine)((sx * r.uniform(5.2, 9), 4 + i * 2.2, -.1), r.uniform(1.3, 2), i)
    cloud((-6, 40, 10), 3, 2); cloud((7, 42, 12), 3.4, 5)
    kart((0, .3, 0), 1.0, "#e5262f"); kart((-2.1, 2.4, 0), .95, "#2a7de0", "turtle"); kart((2.15, 1.9, 0), .95, "#ffb81f", "rabbit"); cam((.9, -6.2, 3.0), (0, 1.1, .85), 46, 5, focus=(0, 0, .8))
def kart(loc, s=1, c="#e5262f", who="hero"):
    a = D.objects.new("k", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects); p = mat(c, .15, coat=1); k = mat("#1b1c22", .6); w = mat("#ffffff", .2, coat=1)
    box(p, (0, 0, .34), (.8, 1.5, .26), bevel=.12, seg=6); box(p, (0, -.86, .28), (1.05, .3, .16), bevel=.07); box(w, (0, -.55, .485), (.26, .7, .02), bevel=.005); box(p, (0, .72, .72), (1.1, .24, .06), bevel=.03)
    for x in (-.35, .35): box(k, (x, .72, .58), (.05, .1, .26), bevel=.01); cyl(steel(), (x * .8, .86, .36), .08, .3, (90, 0, 0))
    for x in (-.55, .55):
        for y in (-.55, .52): tor(k, (x, y, .25), .16, .1, (0, 90, 0), (1, 1, 1.25)); cyl(steel(), (x, y, .25), .12, .2, (0, 90, 0))
    if who == "hero": hero((0, .12, .42), .62, rot=0)
    else:
        m = mat("#58b44a" if who == "turtle" else "#f4efe8", .5, sss=.2, coat=.2); sph(m, (0, .1, .95), (.32, .31, .33)); sph(m, (0, .15, .6), (.25, .22, .24))
        if who == "turtle": rough_ball(mat("#7a5a2c", .5, color2="#a8863e", cscale=3, kind="vor"), (0, .38, .66), (.36, .25, .33), 1, .05)
        else:
            for x in (-.13, .13): sph(m, (x, .15, 1.45), (.085, .06, .32)); sph(mat("#ffb0b8", .6), (x, .1, 1.45), (.045, .03, .24))
        for x in (-.12, .12): P.eye((x, -.17, 1.0), .08, (0, -1, 0))
    for o in set(bpy.context.collection.objects) - before:
        if not o.parent: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, math.radians(8))

def rhythm():
    world("#170a3a", "#2a0f55", .5); backdrop("#1a0c40", 7); ground(mat("#120a2a", .08, coat=1), 40, -1.5)
    area((-4, 2, 5), (0, 0, 0), 900, 1.5, "#ff2f8f"); area((4, 2, 5), (0, 0, 0), 900, 1.5, "#2f9bff"); area((0, -6, 5), power=700, size=2, color="#fff2e4")
    for x, c in ((-4.5, "#ff3d9a"), (-1.5, "#9a4bff"), (1.5, "#33b8ff"), (4.5, "#ff3d9a")):
        for i in range(6): box(mat(c, .4, emit=5), (x + (i - 2.5) * .36, 5.5, -1.4 + .22 * (2 + (i * 7 + int(x * 2)) % 9)), (.24, .2, .44 * (2 + (i * 7 + int(x * 2)) % 9)), bevel=.05)
    b = mat("#ff3f8e", .14, coat=1)
    for x in (-.75, .75): sph(b, (x - .1, 0, -.72), (.48, .36, .37), (0, -22, 0)); cyl(b, (x + .26, 0, .3), .085, 2.0)
    box(b, (.265, 0, 1.28), (1.66, .19, .4), (0, -7, 0), .07)
    g = gold(); sph(g, (2.5, .6, -.45), (.38, .28, .29), (0, -22, 0)); cyl(g, (2.78, .6, .3), .065, 1.5); tube(g, [(2.78, .6, 1.03), (3.1, .6, .75), (3.25, .6, .4), (3.08, .6, .1)], .1, radii=[1.3, 1, .7, .2])
    x0 = -2.6; tor(mat("#22d4c8", .15, coat=1), (x0, .4, .5), .82, .11, (90, 0, 0), (1, 1, 1))
    for q in (-1, 1): cyl(mat("#22d4c8", .15, coat=1), (x0 + q * .82, .3, .08), .34, .26, (0, 90, 0), bevel=.09); cyl(mat("#1c1230", .7), (x0 + q * .62, .3, .08), .3, .18, (0, 90, 0), bevel=.07)
    sph(mat("#c5cbe0", .05, metal=1), (0, 3.6, 3.0), .8, seg=22)
    cam((0, -8, .9), (0, 0, .15), 58, 5)

def ttt():
    studio(1.05); ground(wood("#9a6236", "#6b3f20", .35), 40, -.35); box(wood("#d9a066", "#ad7340", .5), (0, 0, -.12), (4.4, 4.4, .3), bevel=.12)
    red = mat("#e5262f", .15, coat=1, sss=.1); blue = mat("#1f78e0", .15, coat=1, sss=.1)
    for i in range(3):
        for j in range(3): box(mat("#fbeed6", .5, color2="#efd9b4", cscale=2, stretch=(1, 8, 8)), ((i - 1) * 1.36, (j - 1) * 1.36, .07), (1.24, 1.24, .12), bevel=.06)
    for i, j in ((0, 2), (1, 1), (2, 0), (0, 0)):
        for a in (45, -45): box(red, ((i - 1) * 1.36, (j - 1) * 1.36, .27), (1.06, .25, .24), (0, 0, a), .1)
    for i, j in ((2, 2), (1, 0), (0, 1)): tor(blue, ((i - 1) * 1.36, (j - 1) * 1.36, .25), .35, .125)
    cam((2.2, -6.2, 6.0), (0, 0, -.05), 58, 5)

def tile(loc, t, c="#fff7e2", s=1, rot=(0, 0, 0), tc="#2a2440", th=.34, size=.74):
    a = D.objects.new("t", None); bpy.context.collection.objects.link(a); b = box(mat(c, .22, coat=.6), (0, 0, 0), (1, 1, th), bevel=.1, seg=6); b.parent = a
    if t: x = text(mat(tc, .35, coat=.4), t, (0, -.02, th / 2), size, h=.025, bevel=.012); x.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = [math.radians(q) for q in rot]
def board(rows, col, size=.74, table=("#1f8a86", "#146a6c"), gap=1.08, c=(1.6, -6.6, 6.4), lens=60, lift=()):
    studio(1.05); ground(mat(table[0], .6, color2=table[1], cscale=.5, bump=.1), 60, -.2); H, W = len(rows), len(rows[0])
    for j, r in enumerate(rows):
        for i, t in enumerate(r):
            if t is None: continue
            bg, fg = col(t); tile(((i - (W - 1) / 2) * gap, ((H - 1) / 2 - j) * gap, .45 if (i, j) in lift else 0), t.strip(), bg, 1, (18, -8, 10) if (i, j) in lift else (0, 0, 0), fg, size=size if len(t) < 2 else size * .8)
    cam(c, (0, -.05, 0), lens, 5)
def crossmath():
    board([["7", "+", "5", "=", "12"], ["−", None, "−", None, "−"], ["3", "+", "3", "=", "6"], ["=", None, "=", None, "="], ["4", "+", " ", "=", "6"]],
          lambda t: ("#e8372f", "#fff") if t == "−" else ("#1f6fe5", "#fff") if t == "+" else ("#ffd76a", "#4a3510") if t == "=" else ("#ffffff", "#2a2440"), gap=1.06, c=(1.2, -6.8, 7.4), lens=62)
    tile((1.9, -3.15, .35), "2", "#3cc06a", 1.02, (14, -10, -14), "#ffffff")
def crossword():
    board([["3", "8", "5"], ["6", "4", "?"], ["9", "1", "7"]], lambda t: ("#7a3df0", "#fff") if t == "?" else ("#ffffff", "#2a2440") if t in "84617"[::2] else ("#ffd34d", "#4a3510"), table=("#8f6ae8", "#6a45c8"), lift=((2, 1),), lens=68)
def card3(loc, t, rot, face="#fffdf6", tc="#d8242e", s=1):
    a = D.objects.new("c", None); bpy.context.collection.objects.link(a); L = [box(mat(face, .3, coat=.6), (0, 0, 0), (1.3, 1.85, .05), bevel=.024)]
    if t is None:
        L[0].data.materials.clear(); L[0].data.materials.append(mat("#e5333a", .3, coat=.6)); L.append(box(mat("#fff2d8", .4), (0, 0, .027), (1.1, 1.65, .004), bevel=0)); L.append(box(mat("#c9202a", .4, color2="#f0564e", cscale=5, kind="vor", ramp=(.2, .45)), (0, 0, .031), (1.04, 1.59, .004), bevel=0))
    else: L.append(text(mat(tc, .4), t, (0, 0, .03), 1.0 if len(t) == 1 else .56, h=.004, bevel=.002)); L.append(text(mat(tc, .4), t, (-.44, .7, .03), .26 if len(t) == 1 else .19, h=.003, bevel=.001))
    for o in L: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = [math.radians(q) for q in rot]
def memory():
    studio(1.05); ground(mat("#1d7a4c", .95, color2="#135c38", cscale=20, bump=.3, bscale=60), 40, 0)
    for x, y, t, r in ((-2.35, .9, None, 6), (-.8, 1.0, None, -5), (.75, 1.0, None, 3), (2.3, .9, None, -8), (-2.2, -1.15, None, -7), (2.35, -1.2, None, 9)): card3((x, y, .04), t, (0, 0, r))
    card3((-.68, -1.15, .75), "7", (32, -10, 10)); card3((.8, -1.25, .65), "3+4", (30, 10, -9), tc="#1f5fd0"); cam((0, -6.6, 5.6), (0, -.15, .15), 60, 5)
def match():
    studio(1.05); ground(mat("#3d8fe8", .7, color2="#2a6fc8", cscale=.6), 40, 0)
    for x, y, t, c, r in ((-1.9, 1.2, "8+5", "#ffffff", 5), (.05, 1.35, "9", "#ffd34d", -4), (2.0, 1.15, "6×2", "#ffffff", 4), (-2.05, -1.2, "13", "#ffd34d", -5), (.05, -1.25, "4+5", "#ffffff", 3), (2.05, -1.2, "12", "#ffd34d", -6)): tile((x, y, .22), t, c, 1.55, (0, 0, r), size=.5 if len(t) > 2 else .72)
    m = mat("#3cc06a", .15, coat=1, emit=.4); tube(m, [(-2.0, .5, .75), (-2.5, 0, 1.0), (-2.05, -.45, .75)], .07); tube(m, [(.05, .6, .75), (.5, .05, 1.0), (.05, -.5, .75)], .07); cam((.8, -6.8, 6.4), (0, 0, .1), 58, 5)
def digitsum():
    studio(1.05); ground(mat("#ff8d4d", .7, color2="#f2703a", cscale=.6), 40, 0)
    for x, t, c in ((-2.2, "2", "#1f7de8"), (-.95, "7", "#e5262f"), (.3, "9", "#25b34b")): tile((x, .95, .55), t, c, 1.05, (24, 0, -6 + x * 3), "#ffffff")
    cyl(gold(), (1.6, -.9, .34), 1.12, .4, (22, 0, 0), bevel=.1); cyl(mat("#fff3cf", .25, coat=1), (1.6, -.98, .5), .92, .2, (22, 0, 0), bevel=.05); text(mat("#d8242e", .2, coat=1), "9", (1.6, -1.02, .62), 1.35, (22, 0, 0), .07, .03)
    tube(mat("#ffffff", .3, coat=1), [(-2.3, .1, .3), (-1.9, -.95, .35), (-.8, -1.25, .35), (.1, -1.05, .4)], .07); cyl(mat("#ffffff", .3, coat=1), (.22, -1.02, .4), .22, .42, (0, 90, 14), r2=.01, bevel=0); cam((0, -6.6, 5.2), (0, -.05, .35), 62, 5)

def konbini():
    world("#dff0ff", "#ffffff", 1.0); area((-2, -5, 6), power=650, size=4); area((4, -1, 5), power=250, size=4); ground(mat("#e9eef0", .12, coat=.6), 40, -.02); box(mat("#f2f6f6", .6), (0, 4, 3), (20, .1, 8), bevel=0)
    r = random.Random(8); cs = ("#e5262f", "#ffb81f", "#25b34b", "#1f7de8", "#ff6fb0", "#7a3df0", "#ff7a2e", "#19b5b0")
    for k in range(4):
        z = 1.0 + k * .95; box(mat("#ffffff", .3), (0, 3.3, z), (12, .9, .07), bevel=.02); box(mat("#ffffff", emit=3), (0, 2.9, z - .06), (12, .04, .03), bevel=0); x = -5.4
        while x < 5.4:
            c = r.choice(cs); q = r.random(); h = r.uniform(.4, .62)
            if q < .4: cyl(mat(c, .15, coat=1), (x, 3.05, z + h / 2 + .04), .13, h, bevel=.02); cyl(mat("#ffffff", .2), (x, 3.05, z + h + .07), .07, .1); x += .33
            elif q < .75: box(mat(c, .35, coat=.4), (x + .08, 3.05, z + h / 2 + .04), (.36, .3, h), bevel=.03); box(mat("#fff", .5), (x + .08, 2.89, z + h / 2 + .04), (.24, .01, h * .35), bevel=0); x += .46
            else: sph(mat(c, .25, coat=.8), (x + .06, 3.05, z + .24), (.2, .14, .24)); x += .46
    box(wood("#d8a368", "#b07a43", .5), (0, -.2, .55), (9, 1.7, .14), bevel=.04); box(mat("#2ba25a", .4), (0, -1.0, -.15), (9, .1, 1.3), bevel=0)
    for z, c in ((.25, "#ffffff"), (.05, "#ff7a2e")): box(mat(c, .4), (0, -1.06, z), (9, .02, .12), bevel=0)
    # till
    b = mat("#2b2f3a", .35, coat=.5); box(b, (-1.35, .1, .82), (1.5, 1.1, .42), bevel=.08); box(b, (-1.35, .32, 1.42), (1.15, .12, .78), (-14, 0, 0), .05); box(mat("#0f3b2a", .1, emit=.5), (-1.35, .245, 1.43), (1.0, .02, .62), (-14, 0, 0), .01); text(mat("#7dffb0", emit=5), "¥860", (-1.35, .205, 1.44), .36, (76, 0, 0), .005, 0)
    for i in range(4):
        for j in range(3): box(mat("#f4f6fa" if (i, j) != (3, 0) else "#ff7a2e", .3), (-1.8 + i * .28, -.32 + j * .19, 1.05), (.22, .14, .06), bevel=.02)
    for i, (x, y, n) in enumerate(((.35, -.5, 5), (.95, -.6, 3), (.65, -.05, 7))):
        for j in range(n): cyl(gold() if i != 1 else steel(), (x + r.uniform(-.02, .02), y, .65 + j * .062), .23, .055, bevel=.012)
    onigiri((1.95, -.35, .62), 1.0); cyl(mat("#25b34b", .15, coat=1), (2.8, 0, 1.05), .22, .85, bevel=.05); cyl(mat("#fff", .3), (2.8, 0, 1.52), .13, .12)
    cam((.3, -7.2, 2.7), (.3, .3, 1.35), 64, 4, focus=(0, -.3, 1))
def onigiri(loc, s=1):
    P_ = []; R = .2
    for cx, cz, a0 in ((.36, .2, -90), (0, .78, 30), (-.36, .2, 150)):
        for q in range(9): a = math.radians(a0 + q * 15); P_.append((cx + R * math.cos(a), cz + R * math.sin(a)))
    a = D.objects.new("on", None); bpy.context.collection.objects.link(a); o = poly(mat("#fffdf6", .75, sss=.3, bump=1, bscale=17), P_, .42, (0, .21, 0), (90, 0, 0), .11); o.parent = a
    n = box(mat("#13211a", .6, bump=.4, bscale=30), (0, 0, .18), (.42, .45, .38), bevel=.02); n.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, .25)

def party():
    studio(1.05); world("#ffd9ec", "#fff1c9", .9); ground(mat("#8a45e8", .5, color2="#e0457b", cscale=.25), 60, 0); box(mat("#7a3bdc", 1, emit=.25), (0, 14, 0), (80, .1, 40), bevel=0)
    # tug rope, target, safe, bell, tower
    st = mat("#5c6b85", .28, metal=.8); box(st, (-1.75, .4, .95), (1.7, 1.3, 1.75), (0, 0, 14), .12, 6); a = Matrix.Rotation(math.radians(14), 4, "Z"); f = lambda x, z: Vector((-1.75, .4, 0)) + (a @ Vector((x, -.68, z)))
    box(mat("#7d8ea8", .25, metal=.8), f(0, .95), (1.4, .08, 1.45), (0, 0, 14), .05); cyl(gold(), f(.08, 1.0) + Vector((0, -.08, 0)), .4, .14, (90, 0, 14)); cyl(mat("#20242e", .4), f(.08, 1.0) + Vector((.02, -.17, 0)), .27, .08, (90, 0, 14))
    for q in range(3): t = q * math.pi / 3 + .3; c = f(.08, 1.0) + Vector((.03, -.24, 0)); d = Vector((math.cos(t), 0, math.sin(t))) * .5; tube(gold(), [c - d, c, c + d], .045)
    for i, c in enumerate(("#ffffff", "#e5262f", "#ffffff", "#e5262f", "#ffd34d")): cyl(mat(c, .35, coat=.5), (1.75, .9 - i * .035, 1.35), 1.12 - i * .24, .14, (82, 0, -14), bevel=.02)
    tube(mat("#8a5a30", .6), [(1.35, -1.25, .95), (1.55, -.3, 1.17), (1.72, .7, 1.35)], .035); 
    for q in (0, 60, 120): box(mat("#ffffff", .5), (1.36, -1.2, .96), (.26, .4, .015), (12, q, -12), 0)
    lathe(gold(), [(0, .95), (.12, .93), (.3, .8), (.38, .5), (.45, .2), (.62, .04), (.58, 0), (0, .02)], (.1, -.95, .22), (0, 0, 0), .95, sub=1); sph(gold(), (.1, -.95, 1.17), .1); cyl(mat("#7a3416", .35, coat=.6), (.1, -.95, .1), .66, .2)
    for i in range(46): r = random.Random(i); box(mat(r.choice(("#ffd34d", "#ff5fa2", "#4fd1ff", "#6be06a", "#ffffff")), .4), (r.uniform(-4, 4), r.uniform(-2, 3), r.uniform(.03, 3.4) if i % 2 else .03), (.13, .08, .01), [r.uniform(0, 180) for _ in range(3)] if i % 2 else (0, 0, r.uniform(0, 180)), 0)
    cam((0, -7.6, 3.4), (0, 0, 1.0), 56, 5, focus=(0, -.4, 1))

HERO = {"hero": lambda: hero(rot=0), "hero-run": lambda: hero(run=True, rot=28)}
CARDS = dict(crossmath=crossmath, party=party, race=race, sushi=sushi, castle=castle, rhythm=rhythm, ttt=ttt, konbini=konbini, crossword=crossword, memory=memory, digitsum=digitsum, match=match, pop=pop, space=space, river=river, ninja=ninja, runner=runner)
if __name__ == "__main__":
    import sys, traceback
    out, w, smp, *ids = sys.argv[1:]
    for k in ids or CARDS:
        if k in HERO: reset(int(w), int(w), int(smp), True); studio(.8); _k.cam((0, -7, 1.3), (.06, 0, .92), ortho=2.55); HERO[k](); render(f"{out}/{k}.png"); continue
        try: reset(int(w), int(w) * 3 // 4, int(smp)); CARDS[k](); render(f"{out}/{k}.png")
        except Exception: traceback.print_exc()
