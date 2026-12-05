"""
BUILD PHASE TEMPLATE
Copy this file to <asset>/build/NN_<phase>.py, fill in build(), run:

  blender --background --python build/02_blockout.py -- --master <asset>_master.blend

Every phase script is re-runnable: it opens the master, deletes what it owns
(objects whose names carry OWNER_TAG in a custom property), rebuilds them, saves.
Nothing else in the file is touched, so earlier phases and manual edits survive.

Coordinate convention: metres, Z up, subject faces -Y, origin at the ground
contact point (characters, props, architecture) or the ground centre (vehicles).
"""
import bpy, bmesh, sys, os, math, argparse
from mathutils import Vector, Matrix, Euler

PHASE = "03_forms"
OWNER_TAG = "phase:" + PHASE   # objects created here get ob["owner"] = OWNER_TAG


# ARGS AND FILE HANDLING

def argv_after_dashes():
    a = sys.argv
    return a[a.index("--") + 1:] if "--" in a else []


def open_master(path):
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(path))
    return bpy.context.scene


def save_master(path):
    bpy.context.preferences.filepaths.save_version = 0   # no .blend1 backups
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path))


def col(name):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def clear_owned(tag=None):
    """Delete every object this phase created last time, so the script is idempotent."""
    tag = tag or OWNER_TAG
    for ob in [o for o in bpy.data.objects if o.get("owner") == tag]:
        data = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if data is not None and data.users == 0:
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Curve):
                bpy.data.curves.remove(data)
            elif isinstance(data, bpy.types.Armature):
                bpy.data.armatures.remove(data)


def own(ob):
    ob["owner"] = OWNER_TAG
    return ob


def log(*a):
    print("[" + PHASE + "]", *a)


# MESH PRIMITIVES (bmesh based, no operators, safe in background mode)

def new_mesh_object(name, bm, collection, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1)):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = location
    ob.rotation_euler = rotation
    ob.scale = scale
    col(collection).objects.link(ob)
    return own(ob)


def box(name, size, collection="LOW", location=(0, 0, 0), rotation=(0, 0, 0), base_at_origin=False):
    """size = (x, y, z). base_at_origin puts the bottom face on z=0."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if base_at_origin:
        bmesh.ops.translate(bm, vec=(0, 0, size[2] / 2), verts=bm.verts)
    return new_mesh_object(name, bm, collection, location, rotation)


def cylinder(name, radius, height, collection="LOW", segments=32, axis="Z", location=(0, 0, 0),
             radius_top=None, base_at_origin=False):
    """Cylinder or truncated cone along axis. radius_top defaults to radius."""
    bm = bmesh.new()
    r2 = radius if radius_top is None else radius_top
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments,
                          radius1=radius, radius2=r2, depth=height)
    if base_at_origin:
        bmesh.ops.translate(bm, vec=(0, 0, height / 2), verts=bm.verts)
    if axis == "X":
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, "Y"), verts=bm.verts)
    elif axis == "Y":
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, "X"), verts=bm.verts)
    return new_mesh_object(name, bm, collection, location)


def sphere(name, radius, collection="LOW", location=(0, 0, 0), u=24, v=12, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=radius)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return new_mesh_object(name, bm, collection, location)


def grid(name, size_x, size_y, cuts_x, cuts_y, collection="LOW", location=(0, 0, 0), rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=cuts_x, y_segments=cuts_y, size=0.5)
    bmesh.ops.scale(bm, vec=(size_x, size_y, 1), verts=bm.verts)
    return new_mesh_object(name, bm, collection, location, rotation)


def loft(name, sections, collection="LOW", close_sections=True, cap_ends=True, smooth=True):
    """Bridge a list of cross sections (each a list of Vector/tuple, same point count) into a hull.
    Use it for vehicle bodies, boat hulls, torsos: read section widths/heights off the top and side
    reference views at fixed stations along the length."""
    bm = bmesh.new()
    rings = []
    for sec in sections:
        vs = [bm.verts.new(Vector(p)) for p in sec]
        ring = []
        for i in range(len(vs)):
            if i == len(vs) - 1 and not close_sections:
                break
            ring.append(bm.edges.new((vs[i], vs[(i + 1) % len(vs)])))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        bmesh.ops.bridge_loops(bm, edges=a + b)
    if cap_ends and close_sections:
        bmesh.ops.contextual_create(bm, geom=rings[0])
        bmesh.ops.contextual_create(bm, geom=rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_mesh_object(name, bm, collection)
    if smooth:
        shade_smooth(ob, math.radians(35))
    return ob


def profile_spin(name, profile_xz, collection="LOW", steps=32, location=(0, 0, 0), angle=360):
    """Lathe a 2D profile (list of (radius, z)) around Z: vases, columns, wheel rims, bolts."""
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0, z)) for r, z in profile_xz]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1),
                   angle=math.radians(angle), steps=steps, use_merge=(angle >= 360))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_mesh_object(name, bm, collection, location)


def profile_extrude(name, profile_xy, length, collection="LOW", location=(0, 0, 0), rotation=(0, 0, 0)):
    """Extrude a closed 2D outline (list of (x, y)) along Z: arches, mouldings, I-beams, tracks, trims."""
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, 0)) for x, y in profile_xy]
    face = bm.faces.new(verts)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    top = [g for g in res["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, length), verts=top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_mesh_object(name, bm, collection, location, rotation)


def curve_tube(name, points, radius, collection="LOW", resolution=12, taper_to=None, bevel_res=6):
    """Poly/bezier tube through points: cables, horns, tails, pipes, tentacles, railings, roots."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
        if taper_to is not None:
            t = i / max(1, len(points) - 1)
            sp.points[i].radius = 1.0 + (taper_to - 1.0) * t
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    cu.resolution_u = resolution
    cu.bevel_depth = radius
    cu.bevel_resolution = bevel_res
    cu.use_fill_caps = True
    ob = bpy.data.objects.new(name, cu)
    col(collection).objects.link(ob)
    return own(ob)


def skin_chain(name, joints, collection="HIGH", subdiv=2, root_index=0):
    """Organic blockout in one call. joints = [(x, y, z, radius), ...] connected in order, or a dict
    {"name": [(x, y, z, r), ...], ...} of chains sharing their first point with another chain by position.
    Skin modifier + Subdivision gives a smooth mass with quad loops at every joint, which is a usable
    LOW base for stylized characters after shrinkwrapping to the sculpt."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    chains = joints if isinstance(joints, dict) else {"main": joints}
    vert_by_pos = {}
    order = []
    for cname, pts in chains.items():
        prev = None
        for (x, y, z, r) in pts:
            key = (round(x, 5), round(y, 5), round(z, 5))
            v = vert_by_pos.get(key)
            if v is None:
                v = bm.verts.new((x, y, z))
                vert_by_pos[key] = v
                order.append((v, r))
            if prev is not None and prev is not v:
                if not bm.edges.get((prev, v)):
                    bm.edges.new((prev, v))
            prev = v
    bm.verts.index_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    col(collection).objects.link(ob)
    skin = ob.modifiers.new("Skin", "SKIN")
    skin.use_smooth_shade = True
    # skin_vertices layer exists once the modifier is present
    layer = me.skin_vertices[0].data
    for i, (v, r) in enumerate(order):
        layer[i].radius = (r, r)
        layer[i].use_root = (i == root_index)
    sub = ob.modifiers.new("Subdivision", "SUBSURF")
    sub.levels = subdiv
    sub.render_levels = subdiv
    return own(ob)


# MODIFIERS AND EDITS

def mirror_origin():
    """Shared empty at the world origin so mirrors work across the asset's centre line,
    not across each object's own origin (the classic Blender mirror mistake)."""
    ob = bpy.data.objects.get("REF_mirror_origin")
    if ob is None:
        ob = bpy.data.objects.new("REF_mirror_origin", None)
        ob.empty_display_type = "PLAIN_AXES"
        ob.empty_display_size = 0.05
        col("REF").objects.link(ob)
    return ob


def mirror(ob, axis="X", merge=0.001, clip=True, about_world=True):
    """Mirror across the world centre plane by default. Pass about_world=False to mirror
    across the object's own origin (only right when the origin sits on the symmetry plane)."""
    m = ob.modifiers.new("Mirror", "MIRROR")
    m.use_axis = (axis == "X", axis == "Y", axis == "Z")
    m.use_mirror_merge = merge > 0
    m.merge_threshold = merge
    m.use_clip = clip
    if about_world:
        m.mirror_object = mirror_origin()
    return m


def bevel(ob, width=0.01, segments=3, angle_limit=30, harden=True):
    b = ob.modifiers.new("Bevel", "BEVEL")
    b.width = width
    b.segments = segments
    b.limit_method = "ANGLE"
    b.angle_limit = math.radians(angle_limit)
    b.harden_normals = harden
    return b


def subsurf(ob, levels=2):
    s = ob.modifiers.new("Subdivision", "SUBSURF")
    s.levels = levels
    s.render_levels = levels
    return s


def solidify(ob, thickness=0.01, offset=-1.0, rim=True):
    s = ob.modifiers.new("Solidify", "SOLIDIFY")
    s.thickness = thickness
    s.offset = offset
    s.use_rim = rim
    return s


def boolean(ob, cutter, op="DIFFERENCE", hide_cutter=True, solver="EXACT"):
    b = ob.modifiers.new("Bool_" + cutter.name, "BOOLEAN")
    b.operation = op
    b.object = cutter
    b.solver = solver
    if hide_cutter:
        cutter.hide_render = True
        cutter.hide_viewport = True
        cutter.display_type = "WIRE"
    return b


def array(ob, count, offset=(1, 0, 0), relative=True, curve=None):
    a = ob.modifiers.new("Array", "ARRAY")
    a.count = count
    if relative:
        a.relative_offset_displace = offset
    else:
        a.use_relative_offset = False
        a.use_constant_offset = True
        a.constant_offset_displace = offset
    if curve is not None:
        a.fit_type = "FIT_CURVE"
        a.curve = curve
        c = ob.modifiers.new("Curve", "CURVE")
        c.object = curve
    return a


def shrinkwrap(ob, target, offset=0.0, mode="NEAREST_SURFACEPOINT"):
    s = ob.modifiers.new("Shrinkwrap", "SHRINKWRAP")
    s.target = target
    s.offset = offset
    s.wrap_method = mode
    return s


def remesh_voxel(ob, voxel_size=0.02, smooth_normals=True):
    r = ob.modifiers.new("Remesh", "REMESH")
    r.mode = "VOXEL"
    r.voxel_size = voxel_size
    r.use_smooth_shade = smooth_normals
    return r


def decimate(ob, ratio):
    d = ob.modifiers.new("Decimate", "DECIMATE")
    d.ratio = ratio
    return d


def apply_all_modifiers(ob):
    """Bake the modifier stack into the mesh without operators (safe in background)."""
    dg = bpy.context.evaluated_depsgraph_get()
    eo = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(eo)
    old = ob.data
    name = old.name
    ob.data = me
    ob.modifiers.clear()
    if old.users == 0:
        bpy.data.meshes.remove(old)
    me.name = name                      # keep the mesh name free of .001
    return ob


def apply_transform(ob):
    """Freeze location/rotation/scale into the mesh. Only for unparented objects."""
    if ob.parent is not None or ob.type != "MESH":
        return ob
    ob.data.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)
    return ob


def set_origin(ob, world_point):
    """Move the object origin to world_point without moving the geometry."""
    p = Vector(world_point)
    local = ob.matrix_world.inverted() @ p
    ob.data.transform(Matrix.Translation(-local))
    ob.matrix_world = ob.matrix_world @ Matrix.Translation(local)
    return ob


def join_meshes(name, objects, collection="LOW"):
    """Merge several mesh objects into one new object in world space. Sources are left alone."""
    bm = bmesh.new()
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in objects:
        eo = ob.evaluated_get(dg)
        me = eo.to_mesh()
        tmp = bmesh.new()
        tmp.from_mesh(me)
        bmesh.ops.transform(tmp, matrix=eo.matrix_world, verts=tmp.verts)
        tmp_me = bpy.data.meshes.new("_tmp_join")
        tmp.to_mesh(tmp_me)
        tmp.free()
        bm.from_mesh(tmp_me)
        bpy.data.meshes.remove(tmp_me)
        eo.to_mesh_clear()
    return new_mesh_object(name, bm, collection)


def duplicate(ob, name, collection=None):
    new = ob.copy()
    new.data = ob.data.copy()
    new.name = name
    new.data.name = name
    col(collection or ob.users_collection[0].name).objects.link(new)
    return own(new)


def shade_smooth(ob, sharp_angle=math.radians(30)):
    """Smooth shading with sharp edges marked by angle. Marked sharp edges always split normals in 4.1+."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            e.smooth = e.calc_face_angle(0.0) <= sharp_angle
    bm.to_mesh(me)
    bm.free()
    if hasattr(me, "use_auto_smooth"):      # 4.0 only; removed in 4.1
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.pi
    return ob


def push(ob, center, radius, strength, direction=None, falloff="smooth"):
    """Code sculpting: move vertices within radius of center along their normal (or direction)."""
    me = ob.data
    c = ob.matrix_world.inverted() @ Vector(center)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    d = None if direction is None else (ob.matrix_world.to_3x3().inverted() @ Vector(direction)).normalized()
    for v in bm.verts:
        t = (v.co - c).length / radius
        if t >= 1.0:
            continue
        w = (1 - t * t) ** 2 if falloff == "smooth" else (1 - t)
        v.co += (d if d is not None else v.normal) * strength * w
    bm.to_mesh(me)
    bm.free()
    return ob


def taper(ob, axis="Z", top_scale=0.5, bottom=None, top=None):
    """Scale cross sections linearly along an axis (limb tapering, spires, hulls)."""
    me = ob.data
    idx = "XYZ".index(axis)
    cos = [v.co[idx] for v in me.vertices]
    lo = min(cos) if bottom is None else bottom
    hi = max(cos) if top is None else top
    for v in me.vertices:
        t = 0 if hi == lo else max(0.0, min(1.0, (v.co[idx] - lo) / (hi - lo)))
        s = 1 + (top_scale - 1) * t
        for j in range(3):
            if j != idx:
                v.co[j] *= s
    return ob


# UV

def smart_uv(ob, angle=66.0, margin=0.02, seams_from_sharp=True):
    """Quick unwrap for blockouts, props and hard surface: Smart UV Project through the operator,
    with seams taken from marked sharp edges when asked. Hero deforming parts get seams placed
    by hand in the phase script (mark_seams) and unwrap_by_seams instead."""
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    if seams_from_sharp:
        bpy.ops.mesh.edges_select_sharp(sharpness=math.radians(angle))
        bpy.ops.mesh.mark_seam(clear=False)
        bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def mark_seams(ob, edge_filter):
    """edge_filter(bmesh_edge) -> bool. Marks seams by rule, e.g. lambda e: abs(e.verts[0].co.x) < 1e-4."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    n = 0
    for e in bm.edges:
        if edge_filter(e):
            e.seam = True
            n += 1
    bm.to_mesh(me)
    bm.free()
    log("seams marked on", ob.name, n)
    return ob


def unwrap_by_seams(ob, margin=0.02, method="ANGLE_BASED"):
    """Unwrap along marked seams, then pack islands."""
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method=method, margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


# MATERIALS

def material(name, color=(0.5, 0.5, 0.5, 1), roughness=0.5, metallic=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0) and not m.use_nodes:   # 5.0+ materials always use nodes
        m.use_nodes = True
    # look nodes up by type: display names are translated in non-English Blender UIs
    bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return m


def assign(ob, mat):
    if ob.data.materials:
        ob.data.materials[0] = mat
    else:
        ob.data.materials.append(mat)
    return ob


# RIG HELPERS

def armature(name, bones, collection="RIG_DEF"):
    """bones = [(name, head, tail, parent_name_or_None, roll_deg, deform_bool), ...]"""
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    col(collection).objects.link(ob)
    own(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for bname, head, tail, parent, roll, deform in bones:
        eb = arm.edit_bones.new(bname)
        eb.head, eb.tail = Vector(head), Vector(tail)
        eb.roll = math.radians(roll)
        eb.use_deform = deform
        if parent:
            eb.parent = arm.edit_bones[parent]
            eb.use_connect = (Vector(head) - arm.edit_bones[parent].tail).length < 1e-5
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def bind(mesh_ob, arm_ob, method="ARMATURE_AUTO"):
    """Parent with automatic weights. Weight painting corrections come after, in a later phase."""
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    mesh_ob.select_set(True)
    arm_ob.select_set(True)
    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.parent_set(type=method)
    return mesh_ob


def socket(name, location, parent=None, parent_bone=None, rotation=(0, 0, 0), size=0.1, **props):
    """Semantic attachment point. Local +Y = forward of whatever attaches, +Z = its up."""
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_type = "ARROWS"
    ob.empty_display_size = size
    col("SOCKETS").objects.link(ob)
    own(ob)
    if parent is not None:
        ob.parent = parent
        if parent_bone:
            ob.parent_type = "BONE"
            ob.parent_bone = parent_bone
    ob.matrix_world = Matrix.Translation(Vector(location)) @ Euler(rotation).to_matrix().to_4x4()
    for k, v in props.items():
        ob[k] = v
    return ob


def lod_copy(ob, level, ratio):
    """Make <name>_LOD<level> from a LOD0 object with a Decimate at ratio. Rework silhouettes by hand after."""
    base = ob.name.replace("_LOD0", "")
    new = duplicate(ob, base + "_LOD" + str(level))
    decimate(new, ratio)
    return new


# BUILD

# Measurements: the creature art's 200-unit viewBox, as Wildhaven's puffy card scales it (1 m = 210 units).
K = 0.953 / 200
def P(x, y):
    """viewBox (x, y) -> (X, Z) in metres, feet on the ground at y = 188."""
    return ((x - 100) * K, (188 - y) * K)

HEAD_Z, HEAD_R = P(100, 88)[1], 36 * K
BODY_Z, BODY_RX, BODY_RZ, BODY_RY = P(100, 148)[1], 38 * K, 34 * K, 0.15   # depth inferred: a round bean


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)


def on_head(x, z, out=0.004):
    d = HEAD_R ** 2 - x ** 2 - (z - HEAD_Z) ** 2
    return -(math.sqrt(max(d, 0)) + out)


def mesh_from_curve(ob, name):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    data = ob.data
    bpy.data.objects.remove(ob, do_unlink=True)
    new = bpy.data.objects.new(name, me); col("LOW").objects.link(new); return own(new)


def text(name, s, size, loc, rot, depth=0.006):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = s; cu.size = size; cu.extrude = depth
    cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.resolution_u = 2
    ob = bpy.data.objects.new(name, cu); col("LOW").objects.link(ob); ob.location = loc; ob.rotation_euler = rot
    return mesh_from_curve(ob, name + "M") if False else _bake(ob, name)


def _bake(ob, name):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    mw = ob.matrix_world.copy(); bpy.data.objects.remove(ob, do_unlink=True)
    new = bpy.data.objects.new(name, me); col("LOW").objects.link(new); new.matrix_world = mw; return own(new)


def qpath(pts, n=6):
    """SVG-style polyline of quadratic segments: [(p0), (c, p), (c, p)...] -> sampled points."""
    out = [pts[0]]
    for seg in pts[1:]:
        if len(seg) == 2 and isinstance(seg[0], tuple):
            c, p = seg; a = out[-1]
            for i in range(1, n + 1):
                t = i / n; out.append(((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * p[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * p[1]))
        else:
            out.append(seg)
    if out[-1] == out[0]: out.pop()
    return [P(x, y) for x, y in out]


def build(scene, args):
    m = {k: material("MAT_Letterpup_" + k, lin(h), r, 0) for k, h, r in [
        ("Fur", "#F7C873", 0.7), ("Cream", "#FFF3D6", 0.7), ("Brown", "#C77A2B", 0.7), ("Book", "#4FA8E8", 0.45),
        ("BookDark", "#2E7DB8", 0.5), ("Collar", "#E63946", 0.5), ("Gold", "#FFD447", 0.35), ("TagInk", "#7A4A00", 0.5),
        ("Paper", "#FFF8E8", 0.85), ("PaperLine", "#9EC0FF", 0.85), ("Ink", "#1D1B3A", 0.3), ("White", "#FFFFFF", 0.3),
        ("Blush", "#FFA0A0", 0.8), ("Tongue", "#FF8FA3", 0.5)]}
    S = lambda ob, mat, a=40: assign(shade_smooth(ob, math.radians(a)), m[mat])

    # body, belly, feet
    S(sphere("CR_Letterpup_Body", 1.0, u=16, v=10, scale=(BODY_RX, BODY_RY, BODY_RZ), location=(0, 0.02, BODY_Z)), "Fur")
    bx, bz = P(100, 154)
    S(sphere("CR_Letterpup_Belly", 1.0, u=12, v=6, scale=(22 * K, 0.05, 20 * K), location=(0, 0.02 - BODY_RY * 0.78, bz)), "Cream")
    for s, n in ((-1, "L"), (1, "R")):
        fx, fz = P(100 + s * 20, 180)
        S(sphere("CR_Letterpup_Foot" + n, 1.0, u=10, v=6, scale=(14 * K, 0.075, 8 * K * 1.2), location=(fx, -0.07, fz + 0.004)), "Fur")

    # tail: a fat curl up and to the right, behind the body
    tail = curve_tube("CR_Letterpup_TailCurve", [(P(124, 166)[0], 0.09, P(124, 166)[1]), (P(148, 164)[0], 0.12, P(148, 164)[1]), (P(162, 146)[0], 0.12, P(162, 146)[1]), (P(158, 128)[0], 0.1, P(158, 128)[1])], 0.05, resolution=3, bevel_res=3)
    for pt, r in zip(tail.data.splines[0].points, (1.0, 0.9, 0.6, 0.25)): pt.radius = r
    S(mesh_from_curve(tail, "CR_Letterpup_Tail"), "Fur", 60)

    # the blue book held at the chest, tipped 8 degrees as drawn
    bkx, bkz = P(100, 155); tip = math.radians(8)
    book = box("CR_Letterpup_Book", (36 * K, 0.05, 34 * K), location=(bkx, -BODY_RY - 0.02, bkz), rotation=(0, -tip, 0)); bevel(book, 0.008, 2); assign(book, m["Book"])
    sx, sz = P(100, 146)
    assign(box("CR_Letterpup_BookSpine", (36 * K + 0.002, 0.052, 0.012), location=(sx + 0.002, -BODY_RY - 0.02, sz), rotation=(0, -tip, 0)), m["BookDark"])
    assign(text("CR_Letterpup_LetterB", "B", 0.085, (bkx + 0.004, -BODY_RY - 0.046, bkz - 0.012), (math.radians(90), -tip, 0)), m["White"])
    for s, n, y in ((-1, "L", 152), (1, "R", 150)):
        px, pz = P(100 + s * 22, y)
        S(sphere("CR_Letterpup_Paw" + n, 9 * K * 1.05, u=10, v=6, location=(px, -BODY_RY - 0.04, pz)), "Fur")

    # collar: a red band round the neck, lower at the front; gold A tag
    cz, sag = P(100, 118)[1], 6 * K
    ring = [(0.158 * math.sin(a), -0.15 * math.cos(a) + 0.01, cz - sag * max(0, math.cos(a))) for a in [i * 2 * math.pi / 12 for i in range(13)]]
    S(mesh_from_curve(curve_tube("CR_Letterpup_CollarCurve", ring, 0.024, resolution=2, bevel_res=1), "CR_Letterpup_Collar"), "Collar", 60)
    tx, tz = P(100, 131)
    tag = box("CR_Letterpup_Tag", (18 * K, 0.02, 18 * K), location=(tx, -0.14, tz), rotation=(math.radians(-12), math.radians(6), 0)); bevel(tag, 0.006, 2); assign(tag, m["Gold"])
    assign(text("CR_Letterpup_LetterA", "A", 0.058, (tx, -0.152, tz - 0.002), (math.radians(78), math.radians(6), 0), 0.004), m["TagInk"])

    # head, muzzle, face
    S(sphere("CR_Letterpup_Head", HEAD_R, u=18, v=12, location=(0, 0, HEAD_Z)), "Fur")
    mz = P(100, 104)[1]
    S(sphere("CR_Letterpup_Muzzle", 1.0, u=12, v=6, scale=(18 * K, 0.07, 12 * K), location=(0, on_head(0, mz, 0) + 0.04, mz)), "Cream")
    mc = on_head(0, mz, 0) + 0.04
    def on_muz(x, z, out=0.003):
        d = 1 - (x / (18 * K)) ** 2 - ((z - mz) / (12 * K)) ** 2
        return mc - 0.07 * math.sqrt(max(d, 0)) - out
    nz = P(100, 99)[1]
    S(sphere("CR_Letterpup_Nose", 1.0, u=10, v=6, scale=(6 * K, 0.022, 4.5 * K), location=(0, on_head(0, mz, 0) - 0.024, nz)), "Ink")
    mouth = [(x, on_muz(x, z), z) for x, z in (P(93, 106), P(100, 111), P(107, 106))]
    mo = curve_tube("CR_Letterpup_MouthCurve", mouth, 0.004, resolution=4, bevel_res=2); assign(mesh_from_curve(mo, "CR_Letterpup_Mouth"), m["Ink"])
    tgx, tgz = P(102, 113)
    assign(sphere("CR_Letterpup_Tongue", 1.0, u=8, v=6, scale=(0.012, 0.008, 0.016), location=(tgx, on_muz(tgx, tgz, 0.0), tgz)), m["Tongue"])
    for s, n in ((-1, "L"), (1, "R")):
        ex, ez = P(100 + s * 14, 86)
        assign(sphere("CR_Letterpup_EyeRim" + n, 1.0, u=14, v=6, scale=(0.064, 0.012, 0.064), location=(ex, on_head(ex, ez, -0.006), ez)), m["Ink"])
        assign(sphere("CR_Letterpup_EyeWhite" + n, 1.0, u=14, v=6, scale=(0.05, 0.012, 0.05), location=(ex, on_head(ex, ez, 0.0), ez)), m["White"])
        assign(sphere("CR_Letterpup_Pupil" + n, 1.0, u=10, v=6, scale=(0.033, 0.01, 0.036), location=(ex, on_head(ex, ez, 0.006), ez)), m["Ink"])
        assign(sphere("CR_Letterpup_Shine" + n, 0.011, u=8, v=6, location=(ex - 0.01, on_head(ex - 0.01, ez + 0.012, 0.012), ez + 0.012)), m["White"])
        blx, blz = P(100 + s * 26, 100)
        assign(sphere("CR_Letterpup_Blush" + n, 1.0, u=10, v=6, scale=(0.032, 0.008, 0.018), location=(blx, on_head(blx, blz, -0.002), blz)), m["Blush"])
    brow = [(x, on_head(x, z, 0.006), z) for x, z in (P(86, 58), P(100, 52), P(112, 58))]
    S(mesh_from_curve(curve_tube("CR_Letterpup_TuftCurve", brow, 0.013, resolution=4, bevel_res=2), "CR_Letterpup_Tuft"), "Brown", 60)

    # paper ears: flat floppy pages hung at the sides of the head, with blue ruled lines
    for s, n in ((-1, "L"), (1, "R")):
        f = (lambda x: 200 - x) if s > 0 else (lambda x: x)
        prof = qpath([(f(72), 66), ((f(40), 60), (f(44), 98)), ((f(46), 112), (f(62), 110)), (f(74), 84)])
        if s > 0: prof = prof[::-1]
        ear = profile_extrude("CR_Letterpup_Ear" + n, prof, 0.026, location=(0, 0.02, 0), rotation=(math.radians(90), 0, 0))
        bevel(ear, 0.007, 2); apply_all_modifiers(ear); assign(shade_smooth(ear, math.radians(35)), m["Paper"])
        for i, (x0, y0, x1, y1) in enumerate(((50, 82, 66, 80), (50, 92, 64, 90), (52, 102, 62, 100))):
            (ax, az), (bx2, bz2) = P(f(x0), y0), P(f(x1), y1)
            ln = box("CR_Letterpup_EarLine%s%d" % (n, i), (abs(bx2 - ax), 0.004, 0.009), location=((ax + bx2) / 2, -0.008, (az + bz2) / 2)); assign(ln, m["PaperLine"])
        if s > 0:
            (ax, az), (bx2, bz2) = P(140, 74), P(150, 74)
            assign(box("CR_Letterpup_EarMark", (bx2 - ax, 0.004, 0.009), location=((ax + bx2) / 2, -0.008, az)), m["Collar"])
    log("built", len([o for o in bpy.data.objects if o.get("owner") == OWNER_TAG]), "objects")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--master", required=True)
    a = p.parse_args(argv_after_dashes())
    scene = open_master(a.master)
    clear_owned()
    build(scene, a)
    save_master(a.master)
