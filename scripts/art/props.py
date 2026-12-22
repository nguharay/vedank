"""In-game sprites. Each entry sets up one object on a clear background."""
from kit import *

EYE = lambda: mat("#15131f", .05, coat=1)
def eye(loc, r=.2, look=(0, -1, .1)):
    l = Vector(look).normalized(); sph(mat("#ffffff", .1, coat=1), loc, r); p = Vector(loc) + l * r * .5; sph(EYE(), p, r * .62)
    q = p + l * r * .5 + Vector((-r * .2, 0, r * .28)); sph(mat("#fff", .2, emit=3), q, r * .13)

def frog(loc=(0, 0, 0), s=1, rot=0):
    """sits facing -Y"""
    a = D.objects.new("frog", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects)
    skin = ramp_mat("z", [(.0, "#e9f0a0"), (.45, "#9ed24a"), (.8, "#4fae2f"), (1.6, "#2f8f2a")], .22, coat=.7, sss=.12, bump=.18, bscale=14)
    B = [((0, .15, .62), (.72, .78, .55)), ((0, -.35, .95), (.66, .55, .42)), ((-.36, -.42, 1.32), .25), ((.36, -.42, 1.32), .25)]
    for x in (-1, 1): B += [((x * .72, .25, .42), (.32, .55, .36)), ((x * .8, -.12, .16), (.24, .42, .13)), ((x * .46, -.62, .42), (.14, .14, .36)), ((x * .52, -.8, .1), (.2, .24, .08))]
    organic(skin, B, voxel=.04, smooth=6)
    for x in (-1, 1):
        eye((x * .38, -.56, 1.38), .2, (x * .12, -1, .12))
        for k in (-1, 0, 1): sph(skin, (x * (.52 + k * .15), -1.0, .07), (.07, .1, .055)); sph(skin, (x * (.86 + k * .15), -.5, .07), (.07, .13, .055))
        sph(mat("#ff8f9c", .5, alpha=.55), (x * .5, -.8, .98), (.1, .05, .07)); sph(mat("#245c1c", .4), (x * .1, -.915, 1.08), .022)
    tube(mat("#1e5a1c", .4), [(-.38, -.78, .98), (-.2, -.9, .88), (0, -.94, .85), (.2, -.9, .88), (.38, -.78, .98)], .022)
    for o in set(bpy.context.collection.objects) - before: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = (0, 0, math.radians(rot))

def pad(loc=(0, 0, 0), s=1, rot=0, seed=0):
    """a lily pad: dished disc with a notch and veins"""
    m = mat("#69b83c", .35, coat=.45, sss=.15, color2="#3a8f2e", cscale=2.2, bump=.2, bscale=9); N, R = 96, 10; v = [(0, 0, 0)]; f = []; gap = .26
    r0 = random.Random(seed); ph = r0.random() * 6
    for i in range(N + 1):
        a = gap + (math.tau - 2 * gap) * i / N
        for j in range(1, R + 1):
            t = j / R; edge = min(i, N - i) / N; rr = t * (1 + .025 * math.sin(a * 5 + ph)) * (1 - .1 * max(0, 1 - edge * 18)); vein = .035 * (abs(math.sin(a * 6)) ** .35) * t * (1.2 - t)
            v.append((rr * math.cos(a), rr * math.sin(a), vein + .13 * t ** 6 + .02 * math.sin(a * 3 + ph) * t))
    for i in range(N):
        f.append((0, 1 + i * R, 1 + (i + 1) * R))
        for j in range(R - 1): k = 1 + i * R + j; f.append((k, k + 1, k + R + 1, k + R))
    me = D.meshes.new("pad"); me.from_pydata(v, [], f); o = put(me, m, loc, (0, 0, rot), s); mod(o, "SOLIDIFY", thickness=.05, offset=-1); mod(o, "SUBSURF", levels=1, render_levels=1)
    for k in range(9):
        a = gap + (math.tau - 2 * gap) * (k + .5) / 9; a += math.radians(rot)
        tube(mat("#a7dc74", .4), [(loc[0] + s * t * math.cos(a), loc[1] + s * t * math.sin(a), loc[2] + s * (.045 + .1 * t ** 6)) for t in (.03, .3, .6, .88)], .014 * s, radii=[1.6, 1.2, .8, .3])
    return o

def lotus(loc=(0, 0, 0), s=1, c1="#ff7fb0", c2="#fff0f6"):
    m = ramp_mat("x", [(0, c2), (.45, c2), (1.0, c1)], .4, sss=.35)
    def petal(a, tilt, L, w):
        P = []; F = []; n, k = 14, 8
        for i in range(n + 1):
            t = i / n; ww = w * math.sin(math.pi * min(1, t * .93 + .07)) ** .75 * (1 - .35 * t)
            for j in range(k + 1):
                u = j / k * 2 - 1; P.append((L * t, ww * u, .38 * L * t * t + .32 * ww * u * u + .05))
        for i in range(n):
            for j in range(k): q = i * (k + 1) + j; F.append((q, q + 1, q + k + 2, q + k + 1))
        me = D.meshes.new("pt"); me.from_pydata(P, [], F); o = put(me, m); o.rotation_euler = (0, -tilt, a); o.location = loc; o.scale = (s,) * 3; mod(o, "SOLIDIFY", thickness=.03)
    for n, tilt, L, off in ((8, .05, 1.0, 0), (8, .5, .92, .39), (6, .95, .75, .2)):
        for i in range(n): petal(i * math.tau / n + off, tilt, L, .3)
    y = mat("#ffd23d", .5, sss=.2); sph(y, (loc[0], loc[1], loc[2] + .22 * s), .17 * s)
    for i in range(16): a = i * math.tau / 16; tube(y, [(loc[0], loc[1], loc[2] + .1 * s), (loc[0] + .2 * s * math.cos(a), loc[1] + .2 * s * math.sin(a), loc[2] + .36 * s)], .018 * s)

def asteroid(loc=(0, 0, 0), s=1, seed=1, a="#8d7560", b="#4f3d35"):
    return rough_ball(mat(a, .92, color2=b, cscale=2.6, bump=.45, bscale=6, detail=10), loc, s, seed, .2, 1.1, 6, 16)

def rocket(loc=(0, 0, 0), s=1, rot=(0, 0, 0), flame=False):
    a = D.objects.new("rk", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects)
    body = mat("#f3f1ec", .22, coat=1); red = mat("#e5262f", .22, coat=1); met = steel()
    
    def r(t): return .52 * math.sqrt(max(0, 1 - max(0, t) ** 2.4)) * (1 - .22 * max(0, -t))
    P = [(r(z / 1.6), z) for z in [1.6 - i * .06 for i in range(41)]]
    lathe(body, [p for p in P if p[1] <= 1.0]); lathe(red, [p for p in P if p[1] >= .98]); tor(met, (0, 0, .98), r(.98 / 1.6), .025)
    tor(red, (0, 0, -.55), r(-.55 / 1.6) - .01, .05); lathe(met, [(0, -.8), (.28, -.8), (.24, -.9), (.36, -1.12), (.3, -1.12), (.18, -.95), (0, -.95)])
    tor(met, (0, -.5, .42), .2, .05, (90, 0, 0)); sph(mat("#3fc4ff", .03, coat=1, color2="#0b5fae", cscale=1.5), (0, -.49, .42), (.19, .07, .19))
    tor(met, (0, -.525, -.08), .1, .028, (90, 0, 0)); sph(mat("#3fc4ff", .03, coat=1), (0, -.52, -.08), (.095, .04, .095))
    for k in range(3):
        an = math.radians(-90 + 120 * k + 180 if 0 else [0, 180, 90][k]); o = poly(red, [(.36, .15), (.62, -.2), (.86, -.85), (.84, -1.15), (.66, -.95), (.38, -.7)], .09, bevel=.035); o.rotation_euler = (math.pi / 2, 0, an); o.location = Vector((math.sin(an) * -.045, math.cos(an) * .045, 0)) * -1
    if flame:
        sph(mat("#ffb02e", .5, emit=9), (0, 0, -1.4), (.2, .2, .42)); sph(mat("#fff3b0", .5, emit=16), (0, 0, -1.28), (.11, .11, .24))
    for o in set(bpy.context.collection.objects) - before: o.parent = a
    a.location = loc; a.scale = (s,) * 3; a.rotation_euler = [math.radians(x) for x in rot]

def ufo(loc=(0, 0, 0), s=1):
    a = D.objects.new("uf", None); bpy.context.collection.objects.link(a); before = set(bpy.context.collection.objects)
    lathe(mat("#7b4fe0", .18, metal=.75, coat=1), [(0, .28), (.55, .26), (.95, .14), (1.25, 0), (1.2, -.06), (.8, -.26), (.35, -.36), (0, -.38)], sub=1); tor(steel(), (0, 0, .25), .55, .05); tor(steel(), (0, 0, 0), 1.24, .035)
    sph(mat("#bff4ff", .02, trans=.9, coat=1, ior=1.15), (0, 0, .27), (.52, .52, .52))
    sph(mat("#7ddc4c", .35, sss=.2), (0, 0, .42), (.25, .23, .27))
    for x in (-1, 1): sph(EYE(), (x * .1, -.2, .47), (.065, .04, .09))
    for i in range(12): t = i * math.tau / 12 + .13; sph(mat("#ffd84a", .3, emit=6), (1.04 * math.cos(t), 1.04 * math.sin(t), .06), .065)
    for o in set(bpy.context.collection.objects) - before: o.parent = a
    a.location = loc; a.scale = (s,) * 3

FR = dict(watermelon=("#2f9a3c", "#e8303c"), orange=("#ff8c1a", "#ffa733"), apple=("#d6202c", "#fff3d0"), pear=("#b7cf3a", "#fbf6d8"), peach=("#ff9a76", "#ffd27a"), kiwi=("#8a6237", "#8ecb35"), lemon=("#ffd91f", "#fff2a0"), grapes=("#6a2fa0", "#a56ad0"))
def leaf(loc, L=.5, a=0, tilt=20, c="#4ea52f"):
    P = []; F = []
    for i in range(11):
        t = i / 10; w = .2 * math.sin(math.pi * t) ** .8 * L * 1.6
        for j in range(5): u = j / 2 - 1; P.append((L * t, w * u, .25 * L * math.sin(t * 2.4) + .3 * w * abs(u)))
    for i in range(10):
        for j in range(4): q = i * 5 + j; F.append((q, q + 1, q + 6, q + 5))
    me = D.meshes.new("lf"); me.from_pydata(P, [], F); o = put(me, mat(c, .3, coat=.5, sss=.1, color2="#2f7f22", cscale=3), loc, (0, -tilt, a)); mod(o, "SOLIDIFY", thickness=.015); return o
stem = lambda loc, h=.35: tube(mat("#6b4526", .7, bump=.4), [loc, (loc[0] + .02, loc[1], loc[2] + h * .5), (loc[0] + .1, loc[1], loc[2] + h)], .04, radii=[.8, .9, 1.4])
def fruit(k, loc=(0, 0, 0), s=1):
    x, y, z = loc
    if k == "watermelon":
        m = mat("#5fbf45", .2, coat=.8); n = m.node_tree; b = next(q for q in n.nodes if q.type == "BSDF_PRINCIPLED"); t = n.nodes.new("ShaderNodeTexCoord"); w = n.nodes.new("ShaderNodeTexWave")
        w.wave_type = "RINGS"; w.bands_direction = "Z"; g = n.nodes.new("ShaderNodeTexGradient"); g.gradient_type = "RADIAL"; n.links.new(t.outputs["Object"], g.inputs[0])
        ns = n.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 5; n.links.new(t.outputs["Object"], ns.inputs["Vector"])
        ma = n.nodes.new("ShaderNodeMath"); ma.operation = "MULTIPLY_ADD"; n.links.new(ns.outputs[0], ma.inputs[0]); ma.inputs[1].default_value = .055; n.links.new(g.outputs[1], ma.inputs[2])
        sn = n.nodes.new("ShaderNodeMath"); sn.operation = "MULTIPLY"; n.links.new(ma.outputs[0], sn.inputs[0]); sn.inputs[1].default_value = math.tau * 11; si = n.nodes.new("ShaderNodeMath"); si.operation = "SINE"; n.links.new(sn.outputs[0], si.inputs[0])
        r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .6; r.color_ramp.elements[0].color = rgb("#7cc84f"); r.color_ramp.elements[1].color = rgb("#17602a"); n.links.new(si.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs["Base Color"])
        o = sph(m, loc, (s * 1.06, s, s), (28, 20, 0)); stem((x + .1 * s, y - .38 * s, z + .88 * s), .22 * s)
    elif k == "orange":
        o = sph(mat("#ff8a12", .33, coat=.4, sss=.15, bump=.28, bscale=28), loc, (s, s, .95 * s)); cyl(mat("#4d8f2c", .6), (x, y - .22 * s, z + .93 * s), .1 * s, .04 * s, rot=(14, 0, 0)); leaf((x, y - .2 * s, z + .95 * s), .62 * s, 25)
    elif k in ("apple", "peach"):
        if k == "apple": m = mat("#e02430", .16, coat=1, color2="#a80f1e", cscale=2, stretch=(4, 4, .7), sss=.05)
        else: m = mat("#ff7f66", .6, color2="#ffc470", cscale=1.1, sss=.35, ramp=(.4, .62))
        o = sph(m, loc, s, seg=64)
        def f(c):
            d = c.xy.length; q = c.copy(); q.z = c.z * .95 - .34 * math.exp(-(d / .3) ** 2) * (1 if c.z > 0 else -.6); q.x *= 1.02 - .1 * max(0, -c.z); q.y *= 1.02 - .1 * max(0, -c.z)
            if k == "peach": q.y += .1 * math.exp(-(c.x / .12) ** 2) * (1 if c.y < 0 else 0) * (1 - abs(c.z) * .6)
            return q
        shift(o, f); o.rotation_euler = (.25, 0, 0); stem((x, y - .13 * s, z + .52 * s), .55 * s); leaf((x + .02, y - .15 * s, z + .85 * s), .62 * s, 15)
    elif k == "pear":
        o = lathe(mat("#c9d645", .25, coat=.6, color2="#8fb52c", cscale=2, sss=.1, bump=.06, bscale=40), [(0, 1.02), (.2, 1.0), (.38, .8), (.45, .5), (.6, .15), (.8, -.25), (.82, -.6), (.6, -.9), (.25, -1.0), (0, -.95)], loc, (6, 8, 0), s, sub=2); stem((x + .12 * s, y - .1 * s, z + .95 * s), .4 * s); leaf((x + .12 * s, y - .1 * s, z + 1.05 * s), .5 * s, 10)
    elif k == "kiwi":
        o = sph(mat("#8f6a3a", .85, color2="#6a4a26", cscale=8, bump=.7, bscale=40), loc, (s * 1.12, .92 * s, .9 * s), (0, 14, 0))
    elif k == "lemon":
        o = lathe(mat("#ffd814", .28, coat=.5, sss=.15, bump=.25, bscale=26), [(0, 1.22), (.1, 1.18), (.2, 1.02), (.5, .85), (.8, .4), (.86, 0), (.8, -.4), (.5, -.85), (.2, -1.0), (.08, -1.1), (0, -1.12)], loc, (0, 72, 0), s, sub=2)
    elif k == "grapes":
        r = random.Random(4); m = mat("#7a35b8", .15, coat=.7, sss=.25, color2="#4e1c86", cscale=1.3)
        for row, n in enumerate((4, 5, 4, 3, 1)):
            for i in range(n):
                for q in (0, 1): sph(m, (x + (i - (n - 1) / 2) * .46 * s, y + (-.24 + q * .42) * s + r.uniform(-.05, .05), z + (.62 - row * .4) * s + r.uniform(-.05, .05)), .29 * s)
        stem((x, y, z + .8 * s), .4 * s); leaf((x, y - .2 * s, z + .95 * s), .65 * s, 15); leaf((x, y - .1 * s, z + .95 * s), .6 * s, 165)
def half(k, loc=(0, 0, 0), s=1):
    """the cut face: rind, flesh, seeds"""
    x, y, z = loc; rind, flesh = FR[k]
    if k == "grapes": return fruit(k, loc, s)
    st = {"watermelon": [(0, "#f0323e"), (.72, "#f2454c"), (.82, "#ffc9b8"), (.88, "#eaf5c8"), (.93, "#3b9a3c"), (1, "#1c6a2a")], "orange": [(0, "#fff0c8"), (.08, "#ff9d1f"), (.82, "#ff9d1f"), (.88, "#fff1cf"), (.94, "#ff8a12"), (1, "#ff8a12")],
          "lemon": [(0, "#fffbe0"), (.08, "#ffe55a"), (.8, "#ffe55a"), (.87, "#fffbe0"), (.94, "#ffd814"), (1, "#ffd814")], "kiwi": [(0, "#f6f7d0"), (.2, "#eef3b8"), (.32, "#8fcf33"), (.9, "#6fb523"), (.95, "#7a5a30"), (1, "#7a5a30")],
          "peach": [(0, "#d8502f"), (.32, "#e8683a"), (.42, "#ffc35a"), (.88, "#ffcf6a"), (.95, "#ff8a5e"), (1, "#ff8a5e")]}.get(k, [(0, "#fff6d8"), (.9, "#fdf3cf"), (.95, rind), (1, rind)])
    sx = 1.0; sz = 1.15 if k == "pear" else 1
    d = cyl(ramp_mat("r", st, .22, coat=.7, sss=.2, bump=.12, bscale=10), (x, y, z), 1, .5, (90, 0, 0), bevel=.05); d.scale = (s * sx, s * sz, s)
    sph(mat(rind, .3, coat=.6), (x, y + .5 * s, z), (.99 * s * sx, .7 * s, .99 * s * sz))
    if k in ("orange", "lemon"):
        for i in range(10): a = i * math.tau / 10; tube(mat("#fff4d2", .5), [(x + .1 * s * math.cos(a), y - .25 * s, z + .1 * s * math.sin(a)), (x + .84 * s * math.cos(a), y - .25 * s, z + .84 * s * math.sin(a))], .022 * s)
    n, rr, sc = {"watermelon": (14, .55, .055), "kiwi": (26, .36, .032), "apple": (4, .17, .07), "pear": (4, .17, .07)}.get(k, (0, 0, 0))
    for i in range(n): a = i * math.tau / n + .3; q = rr * (1 + (.18 if i % 2 else -.1)); sph(mat("#1f1512", .2, coat=.6), (x + q * s * math.cos(a), y - .25 * s, z + q * s * math.sin(a)), (sc * s * 1.5, .03 * s, sc * s), (0, -math.degrees(a), 0))
    if k == "peach": rough_ball(mat("#8a4b2a", .8, bump=.8, bscale=12), (x, y - .22 * s, z), .3 * s, 3, .3, 3)

def bomb(loc=(0, 0, 0), s=1):
    x, y, z = loc; sph(mat("#1b1c24", .16, coat=1), loc, s); cyl(mat("#3b3d4a", .3, metal=1), (x + .38 * s, y - .1 * s, z + .92 * s), .26 * s, .3 * s, (0, 24, 0))
    tube(mat("#c9a26a", .9, bump=.6, bscale=30), [(x + .44 * s, y - .1 * s, z + 1.0 * s), (x + .55 * s, y - .1 * s, z + 1.32 * s), (x + .85 * s, y - .1 * s, z + 1.28 * s), (x + .95 * s, y - .1 * s, z + 1.42 * s)], .05 * s)
    sph(mat("#ffd24a", .5, emit=12), (x + .96 * s, y - .1 * s, z + 1.46 * s), .11 * s)
    for i in range(9): a = i * math.tau / 9; tube(mat("#ff8a1f", .5, emit=8), [(x + (.96 + .14 * math.cos(a)) * s, y - .1 * s, z + (1.46 + .14 * math.sin(a)) * s), (x + (.96 + .28 * math.cos(a)) * s, y - .1 * s, z + (1.46 + .28 * math.sin(a)) * s)], .022 * s)

def balloon(loc=(0, 0, 0), s=1, c="#e8232f", string=1.0):
    x, y, z = loc; m = mat(c, .08, coat=1, sss=.25, trans=.12)
    lathe(m, [(0, 1.05), (.35, 1.0), (.68, .78), (.84, .42), (.86, .1), (.74, -.35), (.46, -.8), (.16, -1.1), (.07, -1.17), (.13, -1.27), (.16, -1.31), (0, -1.28)], loc, (0, 0, 0), s, sub=2)
    if string: tube(mat("#f5f0e6", .7), [(x, y, z - 1.28 * s), (x + .09 * s, y, z - (1.28 + .3 * string) * s), (x - .09 * s, y, z - (1.28 + .7 * string) * s), (x + .02, y, z - (1.28 + string) * s)], .016 * s)

def rock(loc=(0, 0, 0), s=1, seed=2):
    m = mat("#8f8a84", .9, color2="#5e5a57", cscale=2, bump=.9, bscale=6, detail=10); o = rough_ball(m, loc, (s, s * .8, s * .72), seed, .55, 1.4); g = mat("#6fae3a", .9, bump=.8, bscale=20); rough_ball(g, (loc[0] - .5 * s, loc[1] - .45 * s, loc[2] - .5 * s), .28 * s, 5, .5, 3, 4); return o
def log(loc=(0, 0, 0), s=1):
    x, y, z = loc; cyl(mat("#7d5230", .9, color2="#54331c", cscale=3, stretch=(6, 6, .6), bump=1, bscale=5), loc, .55 * s, 2.0 * s, (0, 90, 25), bevel=.05); e = Vector((math.cos(math.radians(25)), math.sin(math.radians(25)), 0)) * -1.005 * s
    for i, c in enumerate(("#e2b67c", "#b98549", "#ecc48c", "#b98549", "#e2b67c")): cyl(mat(c, .7), Vector(loc) + e * (1 + .004 * i), (.5 - i * .1) * s, .03, (0, 90, 25), bevel=0)

SPR = {
    "frog": (lambda: frog(), (0, -5.2, 4.6), (0, -.05, .62), 2.6), "pad": (lambda: pad(rot=65), (0, -4.6, 6.2), (0, 0, 0), 2.14), "lotus": (lambda: lotus(), (0, -4, 5), (0, 0, .22), 2.35),
    "ufo": (lambda: ufo(), (0, -7, 2.6), (0, 0, .12), 2.7), "rocket": (lambda: rocket(), (0, -8, 1.2), (0, 0, .22), 2.95), "bomb": (lambda: bomb(), (0, -7, 1), (.15, 0, .3), 2.95),
    "rock": (lambda: rock(), (0, -7, 1.6), (0, 0, -.02), 2.65), "log": (lambda: log(), (0, -7, 1.6), (0, 0, 0), 2.6),
}
for i in (1, 2, 3): SPR[f"asteroid{i}"] = (lambda i=i: asteroid(seed=i, a=["#9b8069", "#8c8f9e", "#a06a4e"][i - 1], b=["#57443a", "#4d4f60", "#5c3427"][i - 1]), (0, -7, 1), (0, 0, 0), 2.45)
for n, c in dict(red="#e8202f", blue="#1f7de8", yellow="#ffb800", green="#25b34b").items(): SPR[f"balloon-{n}"] = (lambda c=c: balloon(c=c), (0, -8, .6), (0, 0, -.6), 3.4)
for k in FR:
    SPR[f"{k}"] = (lambda k=k: fruit(k, s=.88 if k == 'grapes' else 1), (0, -7, 1.6), (0, 0, .12), 2.75); SPR[f"{k}-cut"] = (lambda k=k: half(k), (0, -7, 1.2), (0, 0, .05), 2.5)

if __name__ == "__main__":
    import sys
    out, px, smp, *ids = sys.argv[1:]
    for k in ids or SPR:
        fn, c, t, o = SPR[k]; s = reset(int(px), int(px), int(smp), True); studio(.8); cam(c, t, ortho=o); fn(); render(f"{out}/{k}.png")
