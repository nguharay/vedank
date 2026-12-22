"""Small modelling kit on top of Blender's Python module (pip install bpy).
Everything the game's rendered art is made of: shapes, materials, lights."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, noise
D, C = bpy.data, bpy.context
FONT = os.environ.get("ART_FONT", "")

def reset(w, h, samples=48, transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"
    s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 6; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("ART_THREADS", "4"))
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = transparent
    s.view_settings.view_transform = "Khronos PBR Neutral"; s.view_settings.exposure = .1
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    w_ = D.worlds.new("w"); s.world = w_; w_.use_nodes = True
    return s

def rgb(h):
    h = h.lstrip("#"); h = "".join(x * 2 for x in h) if len(h) == 3 else h; c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

def world(top="#bcd9ff", bottom="#fff1dc", strength=1.0, visible=None):
    """soft gradient sky used for light and reflections"""
    n = bpy.context.scene.world.node_tree; n.nodes.clear()
    out = n.nodes.new("ShaderNodeOutputWorld"); bg = n.nodes.new("ShaderNodeBackground")
    r = n.nodes.new("ShaderNodeValToRGB"); g = n.nodes.new("ShaderNodeSeparateXYZ"); t = n.nodes.new("ShaderNodeTexCoord")
    m = n.nodes.new("ShaderNodeMapRange"); m.inputs[1].default_value = -.35; m.inputs[2].default_value = .8
    n.links.new(t.outputs["Generated"], g.inputs[0]); n.links.new(g.outputs[2], m.inputs[0]); n.links.new(m.outputs[0], r.inputs[0])
    r.color_ramp.elements[0].color = rgb(bottom); r.color_ramp.elements[1].color = rgb(top)
    n.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength; n.links.new(bg.outputs[0], out.inputs[0])

def area(loc, target=(0, 0, 0), power=400, size=3, color="#ffffff"):
    l = D.lights.new("a", "AREA"); l.energy = power; l.size = size; l.color = rgb(color)[:3]
    o = D.objects.new("a", l); o.location = loc; bpy.context.collection.objects.link(o)
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o

def sun(rot=(50, 0, 40), power=3.5, angle=3, color="#fff2dc"):
    l = D.lights.new("s", "SUN"); l.energy = power; l.angle = math.radians(angle); l.color = rgb(color)[:3]
    o = D.objects.new("s", l); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.collection.objects.link(o); return o

def cam(loc, target=(0, 0, 0), lens=60, fstop=None, ortho=None, focus=None):
    c = D.cameras.new("c"); c.lens = lens; c.clip_end = 2000
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    o = D.objects.new("c", c); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o

def studio(k=1.0):
    world("#dfeaff", "#fff4e6", .75)
    area((-3.5, -3.5, 6), power=520 * k, size=3, color="#fff3e2"); area((4.5, -2, 3), power=150 * k, size=4, color="#d6e6ff"); area((0, 5, 4), power=300 * k, size=3)

# ---------- materials ----------
def mat(color="#ffffff", rough=.45, metal=0, coat=0, sss=0, trans=0, emit=0, bump=0, bscale=8, color2=None, cscale=4, stretch=(1, 1, 1), detail=4, ior=1.45, ramp=(.35, .65), kind="noise", alpha=1):
    m = D.materials.new("m"); m.use_nodes = True; n = m.node_tree; b = next(x for x in n.nodes if x.type == "BSDF_PRINCIPLED"); i = b.inputs
    i["Base Color"].default_value = rgb(color); i["Roughness"].default_value = rough; i["Metallic"].default_value = metal
    i["Coat Weight"].default_value = coat; i["Coat Roughness"].default_value = .06; i["IOR"].default_value = ior
    i["Subsurface Weight"].default_value = sss; i["Subsurface Radius"].default_value = (.25, .12, .08); i["Transmission Weight"].default_value = trans; i["Alpha"].default_value = alpha
    if emit: i["Emission Color"].default_value = rgb(color); i["Emission Strength"].default_value = emit
    if color2 or bump:
        t = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
        n.links.new(t.outputs["Object"], mp.inputs[0])
        def tex(sc):
            if kind == "vor": x = n.nodes.new("ShaderNodeTexVoronoi"); x.inputs["Scale"].default_value = sc
            else: x = n.nodes.new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = sc; x.inputs["Detail"].default_value = detail
            n.links.new(mp.outputs[0], x.inputs["Vector"]); return x.outputs[0]
        if color2:
            r = n.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
            e[0].position, e[1].position = ramp; e[0].color, e[1].color = rgb(color), rgb(color2)
            n.links.new(tex(cscale), r.inputs[0]); n.links.new(r.outputs[0], i["Base Color"])
        if bump:
            bp = n.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .06
            n.links.new(tex(bscale), bp.inputs["Height"]); n.links.new(bp.outputs[0], i["Normal"])
    return m

def ramp_mat(axis, stops, rough=.4, coat=0, sss=0, bump=0, bscale=8):
    """colour by object position: axis 'x','y','z' or 'r' (distance from the centre)"""
    m = mat("#fff", rough, coat=coat, sss=sss, bump=bump, bscale=bscale); n = m.node_tree; b = next(x for x in n.nodes if x.type == "BSDF_PRINCIPLED")
    t = n.nodes.new("ShaderNodeTexCoord")
    if axis == "r":
        v = n.nodes.new("ShaderNodeVectorMath"); v.operation = "LENGTH"; n.links.new(t.outputs["Object"], v.inputs[0]); src = v.outputs["Value"]
    else:
        s = n.nodes.new("ShaderNodeSeparateXYZ"); n.links.new(t.outputs["Object"], s.inputs[0]); src = s.outputs["xyz".index(axis)]
    lo, hi = stops[0][0], stops[-1][0]
    mr = n.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value, mr.inputs[2].default_value = lo, hi; n.links.new(src, mr.inputs[0])
    r = n.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for k, (p, c) in enumerate(stops): e[k].position = (p - lo) / (hi - lo); e[k].color = rgb(c)
    n.links.new(mr.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs["Base Color"]); return m

wood = lambda a="#b5763c", b="#7d4a22", s=1.0: mat(a, .42, coat=.25, color2=b, cscale=2.2 * s, stretch=(1, 9, 9), bump=.12, bscale=5 * s, detail=8, ramp=(.3, .75))
gold = lambda: mat("#ffc23d", .2, metal=1)
steel = lambda: mat("#c9d2dc", .22, metal=1)
grass = lambda a="#6fbf3f", b="#3f8f2c": mat(a, .85, color2=b, cscale=1.6, bump=.5, bscale=18, detail=8)
def water(a="#1f8fb5", deep="#0c5a86", scale=3, bump=.25):
    return mat(a, .06, color2=deep, cscale=.7, bump=bump, bscale=scale, detail=3, coat=.6)

# ---------- shapes ----------
def put(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True):
    o = D.objects.new("o", me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o
def _bm(fn, *a, **k):
    bm = bmesh.new(); fn(bm, *a, **k); me = D.meshes.new("x"); bm.to_mesh(me); bm.free(); return me
def mod(o, t, **k):
    x = o.modifiers.new(t, t)
    for a, v in k.items(): setattr(x, a, v)
    return o
def sph(m, loc=(0, 0, 0), s=1, rot=(0, 0, 0), seg=48): return put(_bm(bmesh.ops.create_uvsphere, u_segments=seg, v_segments=seg // 2, radius=1), m, loc, rot, s)
def ico(m, loc=(0, 0, 0), s=1, rot=(0, 0, 0), sub=5): return put(_bm(bmesh.ops.create_icosphere, subdivisions=sub, radius=1), m, loc, rot, s)
def box(m, loc=(0, 0, 0), s=(1, 1, 1), rot=(0, 0, 0), bevel=.05, seg=4):
    me = _bm(bmesh.ops.create_cube, size=1); s = (s,) * 3 if isinstance(s, (int, float)) else s
    me.transform(Matrix.Diagonal((*s, 1))); o = put(me, m, loc, rot)
    if bevel: mod(o, "BEVEL", width=bevel, segments=seg, limit_method="ANGLE"); mod(o, "WEIGHTED_NORMAL")
    return o
def cyl(m, loc=(0, 0, 0), r=1, h=1, rot=(0, 0, 0), r2=None, bevel=.03, seg=64):
    o = put(_bm(bmesh.ops.create_cone, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h), m, loc, rot)
    if bevel: mod(o, "BEVEL", width=bevel, segments=3, limit_method="ANGLE", angle_limit=math.radians(40)); mod(o, "WEIGHTED_NORMAL")
    return o
def tor(m, loc=(0, 0, 0), R=1, r=.2, rot=(0, 0, 0), scale=1):
    return lathe(m, [(R + r * math.cos(a), r * math.sin(a)) for a in [i * math.tau / 24 for i in range(25)]], loc, rot, scale)
def lathe(m, prof, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, seg=72, sub=0):
    v = []; f = []; n = len(prof)
    for i in range(seg):
        a = i * math.tau / seg; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
    for i in range(seg):
        for j in range(n - 1):
            a, b = i * n + j, ((i + 1) % seg) * n + j; f.append((a, b, b + 1, a + 1))
    me = D.meshes.new("l"); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = put(me, m, loc, rot, scale)
    if sub: mod(o, "SUBSURF", levels=sub, render_levels=sub)
    return o
def tube(m, pts, r=.05, loc=(0, 0, 0), rot=(0, 0, 0), radii=None):
    c = D.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; c.resolution_u = 16
    s = c.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(pts))
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    o = D.objects.new("t", c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; c.materials.append(m); return o
def poly(m, pts, h=.2, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.03, scale=1):
    """a flat outline pushed up by h"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[x for x in e["geom"] if isinstance(x, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = D.meshes.new("p"); bm.to_mesh(me); bm.free(); o = put(me, m, loc, rot, scale)
    if bevel: mod(o, "BEVEL", width=bevel, segments=3, limit_method="ANGLE"); mod(o, "WEIGHTED_NORMAL")
    return o
_font = {}
def text(m, s, loc=(0, 0, 0), size=1, rot=(0, 0, 0), h=.06, bevel=.015):
    c = D.curves.new("txt", "FONT"); c.body = s; c.size = size; c.extrude = h; c.bevel_depth = bevel; c.bevel_resolution = 3; c.offset = -bevel; c.align_x = "CENTER"; c.align_y = "CENTER"
    if FONT: c.font = D.fonts.load(FONT, check_existing=True)
    o = D.objects.new("txt", c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; c.materials.append(m); return o
def organic(m, balls, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, voxel=.05, smooth=8):
    """melt a set of (centre, radii) balls into one soft body"""
    bm = bmesh.new()
    for c, s in balls:
        s = (s,) * 3 if isinstance(s, (int, float)) else s
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)))
    me = D.meshes.new("org"); bm.to_mesh(me); bm.free(); o = put(me, m, loc, rot, scale)
    mod(o, "REMESH", mode="VOXEL", voxel_size=voxel, use_smooth_shade=True); mod(o, "SMOOTH", factor=.6, iterations=smooth); return o
def shift(o, fn):
    for v in o.data.vertices: v.co = fn(v.co.copy())
    o.data.update(); return o
def rough_ball(m, loc=(0, 0, 0), s=1, seed=0, amp=.28, freq=1.1, sub=5, craters=0, rot=(0, 0, 0)):
    o = ico(m, loc, s, rot, sub); rnd = random.Random(seed); cr = []
    while len(cr) < craters:
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); cr.append((d, rnd.uniform(.16, .42)))
    off = Vector((seed * 7.3, seed * 3.1, 1))
    def f(c):
        d = c.normalized(); k = 1 + amp * noise.noise(d * freq + off) + amp * .35 * noise.noise(d * freq * 3 + off) + amp * .1 * noise.noise(d * freq * 9 + off)
        for q, r in cr:
            a = d.angle(q) / r
            if a < 1.35: k += -.3 * r * (1 - a * a) * 1.6 if a < 1 else .2 * r * math.sin((a - 1) / .35 * math.pi)
        return d * k
    return shift(o, f)
def tree(loc=(0, 0, 0), s=1, seed=0, a="#4f9e35", b="#2f6f24"):
    r = random.Random(seed); g = mat(a, .8, color2=b, cscale=3, bump=.8, bscale=9)
    cyl(mat("#7a4e2b", .9, bump=.5), (loc[0], loc[1], loc[2] + .4 * s), .11 * s, .9 * s, bevel=0)
    for i in range(6): rough_ball(g, (loc[0] + r.uniform(-.3, .3) * s, loc[1] + r.uniform(-.3, .3) * s, loc[2] + (1 + r.uniform(-.15, .45)) * s), .42 * s, seed + i, .5, 2.2, 4)
def pine(loc=(0, 0, 0), s=1, seed=0, a="#2f7a45", b="#1d5230"):
    g = mat(a, .85, color2=b, cscale=4, bump=.9, bscale=12); cyl(mat("#6b4428", .9), (loc[0], loc[1], loc[2] + .15 * s), .09 * s, .4 * s, bevel=0)
    for i in range(4):
        o = cyl(g, (loc[0], loc[1], loc[2] + (.45 + i * .36) * s), (.62 - i * .13) * s, .62 * s, r2=.03 * s, bevel=0, seg=40, rot=(0, 0, seed * 30 + i * 20))
        shift(o, lambda c: Vector((c.x, c.y, c.z + .06 * s * math.sin(math.atan2(c.y, c.x) * 9) * (c.xy.length / (.6 * s)))))
def cloud(loc, s=1, seed=0):
    r = random.Random(seed); m = mat("#ffffff", 1, sss=.4, emit=.25)
    return organic(m, [((r.uniform(-1.2, 1.2), r.uniform(-.3, .3), r.uniform(-.1, .35)), (r.uniform(.45, .75),) * 3) for _ in range(9)], loc, (0, 0, 0), (s, s * .7, s * .7), .07, 10)
def ground(m, size=60, z=0): return box(m, (0, 0, z - .5), (size, size, 1), bevel=0)
def backdrop(c, y=6): return box(mat(c, .9), (0, y, 0), (60, .1, 40), bevel=0)
def render(path):
    s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)
