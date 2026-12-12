import bpy as b, math, sys
from mathutils import Vector
from math import sin, cos, pi

o = b.ops
o.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 32
s.cycles.use_denoising = False
s.render.resolution_x = 1050
s.render.resolution_y = 700
s.render.film_transparent = True
s.view_settings.view_transform = "Khronos PBR Neutral"
s.world = b.data.worlds.new("sky")
s.world.color = (0.52, 0.49, 0.7)


def color(h):
    return tuple((n / 255) ** 2.2 for n in bytes.fromhex(h)) + (1,)


def mat(h):
    if h not in b.data.materials:
        m = b.data.materials.new(h)
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = color(h)
        p.inputs["Roughness"].default_value = 0.25
    return b.data.materials[h]


def obj(h):
    a = b.context.object
    a.data.materials.append(mat(h))
    return a


def ball(pos, r, h):
    o.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=pos)
    a = obj(h)
    a.scale = (r, r, r) if type(r) != tuple else r
    o.object.shade_smooth()
    return a


def box(pos, size, h, r=0.08):
    o.mesh.primitive_cube_add(size=1, location=pos)
    a = obj(h)
    a.dimensions = size
    o.object.transform_apply(location=False, rotation=False, scale=True)
    m = a.modifiers.new("edge", "BEVEL")
    m.width = r
    m.segments = 6
    m.harden_normals = True
    a.modifiers.new("norm", "WEIGHTED_NORMAL")
    return a


def tube(points, r, h):
    c = b.data.curves.new("curve", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 6
    c.resolution_u = 20
    q = c.splines.new("BEZIER")
    q.bezier_points.add(len(points) - 1)
    for p, v in zip(q.bezier_points, points):
        p.co = v[:3]
        p.handle_left_type = p.handle_right_type = "AUTO"
        p.radius = v[3] if len(v) > 3 else 1
    a = b.data.objects.new("tube", c)
    s.collection.objects.link(a)
    c.materials.append(mat(h))
    return a


def group():
    a = b.data.objects.new("root", None)
    s.collection.objects.link(a)
    return a


def light(pos, e, size):
    o.object.light_add(type="AREA", location=pos)
    a = b.context.object
    a.data.energy = e
    a.data.shape = "DISK"
    a.data.size = size
    a.rotation_euler = Vector(pos).to_track_quat("Z", "Y").to_euler()


light((-4, -5, 8), 850, 5)
light((3, 4, 5), 1100, 4)
o.object.camera_add()
cam = b.context.object
s.camera = cam
cam.data.type = "ORTHO"
cam.data.ortho_scale = 9


def camera(z, angle):
    cam.location = (0, -15 * cos(angle), z + 15 * sin(angle))
    cam.rotation_euler = (pi / 2 - angle, 0, 0)


red, blue, gold, green, white, ink = (
    "ff3358",
    "3865ff",
    "ffad14",
    "15ce91",
    "fffaff",
    "231639",
)
game = sys.argv[-1]
if game == "ludo":
    camera(0.75, 0.54)
    root = group()

    def board(p, d, h, r):
        box(p, d, h, r).parent = root

    board((0, 0, -0.24), (5.55, 5.55, 0.4), "5123ac", 0.18)
    board((0, 0, -0.08), (5.5, 5.5, 0.26), white, 0.13)
    for i in range(4):
        h = [red, blue, green, gold][i]
        x = [-1, 1, 1, -1][i]
        y = [-1, -1, 1, 1][i]
        board((x * 1.64, y * 1.64, 0.055), (1.99, 1.99, 0.09), h, 0.045)
        for u in [-1, 1]:
            for v in [-1, 1]:
                ball(
                    (x * 1.64 + 0.405 * u, y * 1.64 + 0.405 * v, 0.102),
                    (0.31, 0.31, 0.02),
                    white,
                ).parent = root
        for j in range(5):
            for k in [-1, 0, 1]:
                a, b1 = 0.83 + 0.406 * j, k * 0.406
                board(
                    ([-a, b1, a, -b1][i], [b1, -a, -b1, a][i], 0.064),
                    (0.38, 0.38, 0.07),
                    h if k == 0 or (k == 1 and j == 3) else "dfdaff",
                    0.028,
                )
    root.rotation_euler.z = -0.35

    def pawn(x, y, h, scale, lean):
        g = group()
        ball((0, 0, 1.64), 0.64, h).parent = g
        tube(
            [(0, 0, 0.12, 1), (0, 0, 0.28, 1), (0, 0, 0.93, 0.55), (0, 0, 1.27, 0.65)],
            0.7,
            h,
        ).parent = g
        ball((0, 0, 0.18), (0.73, 0.73, 0.19), h).parent = g
        ball((0, 0, 1.06), (0.445, 0.445, 0.09), h).parent = g
        g.location = x, y, 0.13
        g.scale = (scale,) * 3
        g.rotation_euler.y = lean

    pawn(-1.45, -0.33, red, 1.25, -0.17)
    pawn(0.35, -1.45, blue, 1.05, 0.15)
    pawn(0.65, 1.35, gold, 0.9, 0.21)
    g = group()
    box((0, 0, 0), (1.33,) * 3, white, 0.21).parent = g
    for x, y in [(0, 0), (-1, -1), (1, 1), (-1, 1), (1, -1)]:
        ball((x * 0.345, -0.662, y * 0.345), (0.11, 0.018, 0.11), ink).parent = g
    for k in [-1, 1]:
        ball((k * 0.24, k * 0.24, 0.662), (0.12, 0.12, 0.018), ink).parent = g
        for t in [-1, 0, 1]:
            ball((0.662, k * 0.32, t * 0.33), (0.018, 0.108, 0.108), ink).parent = g
    g.rotation_euler = (0.16, -0.29, -0.52)
    g.location = (2.68, 0.25, 2.07)
elif game in ["connect", "dots", "draw", "mind", "know", "emoji"]:
    camera(0, 0.18)
    root = group()

    def cube(x, y, z, w, d, h, color, r=0.1):
        a = box((x, y, z), (w, d, h), color, r)
        a.parent = root
        return a

    def dot(x, y, z, r, color):
        a = ball((x, y, z), r, color)
        a.parent = root
        return a

    def line(points, r, color):
        a = tube(points, r, color)
        a.parent = root
        return a

    def heart(x, y, z, k, c):
        points = [
            (
                x + k * 16 * sin(t) ** 3,
                y,
                z + k * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)),
            )
            for t in [i * pi / 16 for i in range(33)]
        ]
        line(points, k * 4, c)

    def smile(x, y, z, k, h, eyes):
        dot(x, y, z, k, h)
        for side in [-1, 1]:
            if eyes:
                heart(x + side * 0.39 * k, y - 0.93 * k, z + 0.15 * k, 0.014 * k, red)
            else:
                dot(
                    x + side * 0.38 * k,
                    y - 0.92 * k,
                    z + 0.12 * k,
                    (k * 0.115, k * 0.09, k * 0.21),
                    ink,
                )
                dot(x + side * 0.39 * k, y - 0.98 * k, z + 0.213 * k, k * 0.046, white)
        line(
            [(x + side * 0.39 * k, y - 0.91 * k, z - 0.22 * k) for side in [-1]]
            + [
                (x, y - 0.93 * k, z - 0.43 * k),
                (x + 0.39 * k, y - 0.91 * k, z - 0.22 * k),
            ],
            0.059 * k,
            ink,
        )

    if game == "connect":
        cube(0, 0, -0.2, 6, 0.5, 4.45, blue, 0.24)
        for i in range(7):
            for j in range(5):
                h = [ink, red, gold][
                    int(["1212121", "2121102", "1012202", "0111000", "0020000"][j][i])
                ]
                dot(
                    (i - 3) * 0.8,
                    -0.26,
                    (j - 2) * 0.8 - 0.2,
                    (0.345, 0.06 if h == ink else 0.17, 0.345),
                    h,
                )
        for x in [-2.62, 2.62]:
            cube(x, 0, -2.43, 1, 1.8, 0.3, "243099")
        dot(1.58, -0.22, 2.39, (0.42, 0.15, 0.42), red)
        root.rotation_euler = (0, -0.075, 0.35)
    if game == "dots":
        for i in range(4):
            for j in range(3):
                x = (i - 1.5) * 1.38
                z = (j - 1) * 1.38
                if (i, j) not in [(0, 2), (2, 0), (3, 2)]:
                    cube(x, 0, z, 1.25, 0.17, 1.25, [red, blue][(i + j) % 2])
        for i in range(5):
            for j in range(4):
                x = (i - 2) * 1.38
                z = (j - 1.5) * 1.38
                dot(x, -0.25, z, 0.21, white)
                if i < 4 and (i, j) not in [(0, 3), (2, 0)]:
                    cube(x + 0.69, -0.12, z, 1.39, 0.18, 0.14, white)
                if j < 3 and (i, j) != (4, 2):
                    cube(x, -0.12, z + 0.69, 0.14, 0.18, 1.39, white)
        root.rotation_euler = (-0.2, 0.17, -0.3)
    if game == "emoji":
        smile(-1, 0.3, 0.25, 2.28, "ffbb1e", True)
        smile(1.85, -0.78, -0.45, 1.55, "ffce19", False)
        root.rotation_euler = (0.12, -0.11, 0)
    if game == "mind":
        for i in [-1, 1]:
            smile(i * 1.72, 0, -0.41, 1.57, red if i == -1 else blue, False)
            for j in range(2):
                dot(i * (1.2 - j * 0.36), 0, 1.34 + j * 0.44, 0.17 + j * 0.05, white)
        heart(0, -0.35, 1.95, 0.045, white)
    if game == "know":
        for i in [-1, 1]:
            x = i * 1.44
            cube(
                x, 0.4 * i, 0, 3.62, 0.55, 4.34, red if i == -1 else "7042f5", 0.26
            ).rotation_euler.y = (i * 0.18)
        heart(-1.65, -0.81, 0, 0.065, white)
        line(
            [
                (0.88, -0.08, 0.52),
                (1.6, -0.08, 1.08),
                (2.29, -0.08, 0.41),
                (1.57, -0.08, -0.38),
            ],
            0.21,
            white,
        )
        dot(1.57, -0.08, -1, 0.25, white)
    if game == "draw":
        cube(-0.63, 0, 0, 4.85, 0.47, 4.37, white, 0.21)
        heart(-0.79, -0.32, 0, 0.077, red)
        for j in range(5):
            cube(-2.37 + 0.85 * j, -0.04, 2.14, 0.24, 0.75, 0.69, blue)
        for k, h in enumerate([gold, "ffc894", ink, red]):
            if k == 0:
                line([(1.3, -0.72, -1), (3.15, -0.72, 2.15)], 0.39, h)
            if k == 1:
                line([(1.3, -0.72, -1, 1), (0.93, -0.72, -1.63, 0.32)], 0.39, h)
            if k == 2:
                line([(0.93, -0.72, -1.63, 1), (0.81, -0.72, -1.83, 0.09)], 0.14, h)
            if k == 3:
                line([(3.15, -0.72, 2.15), (3.37, -0.72, 2.52)], 0.4, h)
        root.rotation_euler = (0, -0.12, 0.08)
else:
    camera(0, 0.09)
    g = group()
    for x in [-0.77, 0.77]:
        box((x, 0, 0), (0.26, 0.34, 6.7), "ff9527", 0.12).parent = g
    for j in range(-4, 5):
        box((0, 0, j * 0.71), (1.53, 0.25, 0.19), "ffbc43", 0.08).parent = g
    g.rotation_euler.y = 0.46
    g.location = (0.65, 0.3, 0)
    h = "33de79"
    tube(
        [
            (-3.6, 0, -1.2, 0.03),
            (-3.1, -0.2, -1.87, 0.4),
            (-2, -0.4, -2.15, 0.75),
            (0.64, -0.8, -1.71, 0.95),
            (1.45, 0.12, -1.18),
            (1, 0.95, -0.67),
            (-1, 0.8, -0.42),
            (-1.42, 0, -0.27),
            (-0.81, -0.71, -0.14),
            (2.35, -0.72, 0.05),
            (2.84, 0.25, 0.67),
            (2.1, 1, 0.98),
            (-0.74, 0.7, 0.7),
            (-1.39, -0.25, 1.39),
        ],
        0.43,
        h,
    )
    ball((-1.47, -0.5, 1.49), (1.29, 0.97, 1.04), h)
    ball((-1.47, -1, 1.19), (1, 0.535, 0.617), "c2f56e")
    for x in [-2.06, -0.88]:
        ball((x, -1.24, 1.82), (0.315, 0.22, 0.39), white)
        ball((x + 0.04, -1.446, 1.83), (0.187, 0.098, 0.256), ink)
        ball((x, -1.54, 1.95), 0.059, white)
        ball((x, -1.45, 1.3), (0.145, 0.054, 0.085), "ff8897")
    for x in [-1.58, -1.36]:
        ball((x, -1.544, 1.45), (0.04, 0.025, 0.054), "237358")
    tube([(-1.8, -1.51, 1.23), (-1.49, -1.55, 1.08), (-1.15, -1.51, 1.23)], 0.036, ink)
    for i in range(5):
        ball(
            (0.23 + i * 0.39, -1.147, -0.12 + i * 0.03), (0.09, 0.021, 0.119), "a8fc58"
        )
    for side in [-1, 1]:
        for i in range(5):
            a = ball(
                (side * (3.12 + 0.4 * i), 1, -2.42 + i * 0.43),
                (0.46, 0.18, 1.48),
                ["0ca697", "04c59b", "188f83", "64dc74", "00ae93"][i],
            )
            a.rotation_euler.y = side * (0.95 - i * 0.27)
s.render.filepath = "/tmp/" + game + ".png"
o.render.render(write_still=True)
