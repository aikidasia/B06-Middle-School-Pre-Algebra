import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, metallic=0.0, roughness=0.45, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    # Wire vertex color AO/tint multiplied with base color
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    mix.inputs[6].default_value = (*base_color, 1.0)

    nt.links.new(vcol.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])

    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_uv_and_vcol(obj, ao_bottom=0.68, ao_top=1.0):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()

    # Compute local Z bounds for subtle vertical AO gradient
    zs = [v.co.z for v in bm.verts]
    zmin = min(zs) if zs else 0.0
    zmax = max(zs) if zs else 1.0
    zspan = max(zmax - zmin, 1e-4)

    color_layer = bm.loops.layers.color.new("Col")
    uv_layer = bm.loops.layers.uv.new("UVMap")

    for f in bm.faces:
        n = f.normal
        # Box projection UVs
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x, co.y
            elif ax >= ay:
                u, v = co.y, co.z
            else:
                u, v = co.x, co.z
            loop[uv_layer].uv = (u * 0.5 + 0.5, v * 0.5 + 0.5)

            t = (co.z - zmin) / zspan
            ao = ao_bottom + (ao_top - ao_bottom) * (t ** 0.7)
            # Subtle normal shading boost
            shade = ao * (0.92 + 0.08 * max(0.0, n.z))
            loop[color_layer] = (shade, shade, shade, 1.0)

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def create_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier="Bevel")
    if mat:
        obj.data.materials.append(mat)
    add_uv_and_vcol(obj)
    return obj


def create_cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=16, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat:
        obj.data.materials.append(mat)
    add_uv_and_vcol(obj)
    return obj


def create_sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), segs=16, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=12, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat:
        obj.data.materials.append(mat)
    add_uv_and_vcol(obj)
    return obj


def ground_scene():
    min_z = float("inf")
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            for corner in obj.bound_box:
                w = obj.matrix_world @ Vector(corner)
                if w.z < min_z:
                    min_z = w.z
    if min_z != float("inf") and abs(min_z) > 1e-5:
        for obj in bpy.data.objects:
            if obj.parent is None:
                obj.location.z -= min_z


def export_glb(filename):
    ground_scene()
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_lights=False,
        export_cameras=False,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=85,
        export_yup=True,
    )
    print(f"Exported {path}")


# ---------------------------------------------------------
# 1. RIGGER CHARACTER (rigger.glb)
# Stylized high-altitude zipline rigger checking a tension tablet
# ---------------------------------------------------------
def build_rigger():
    clear_scene()
    mat_jacket = make_mat("JacketOrange", (0.94, 0.36, 0.12), metallic=0.05, roughness=0.55)
    mat_pants = make_mat("PantsSlate", (0.16, 0.20, 0.28), metallic=0.0, roughness=0.65)
    mat_boots = make_mat("BootsDark", (0.10, 0.11, 0.14), metallic=0.1, roughness=0.5)
    mat_helmet = make_mat("HelmetYellow", (0.98, 0.78, 0.12), metallic=0.15, roughness=0.28)
    mat_visor = make_mat("VisorCyan", (0.08, 0.72, 0.90), metallic=0.4, roughness=0.15, emission=(0.1, 0.75, 0.95), emission_strength=0.4)
    mat_skin = make_mat("Skin", (0.85, 0.65, 0.52), metallic=0.0, roughness=0.6)
    mat_harness = make_mat("Harness", (0.22, 0.24, 0.28), metallic=0.35, roughness=0.4)
    mat_metal = make_mat("Carabiner", (0.78, 0.82, 0.88), metallic=0.85, roughness=0.25)
    mat_tablet = make_mat("TabletBody", (0.12, 0.15, 0.20), metallic=0.3, roughness=0.35)
    mat_screen = make_mat("TabletScreen", (0.15, 0.92, 0.85), metallic=0.0, roughness=0.2, emission=(0.15, 0.95, 0.88), emission_strength=1.5)

    # Boots
    create_box("BootL", (0.14, 0.24, 0.12), loc=(-0.13, 0.03, 0.06), mat=mat_boots, bevel=0.025)
    create_box("BootR", (0.14, 0.24, 0.12), loc=(0.13, 0.03, 0.06), mat=mat_boots, bevel=0.025)

    # Legs
    create_cyl("LegL", 0.075, 0.66, loc=(-0.13, 0.0, 0.45), mat=mat_pants)
    create_cyl("LegR", 0.075, 0.66, loc=(0.13, 0.0, 0.45), mat=mat_pants)

    # Pelvis / Harness belt
    create_box("Pelvis", (0.38, 0.24, 0.18), loc=(0, 0, 0.84), mat=mat_pants, bevel=0.03)
    create_box("Belt", (0.41, 0.27, 0.07), loc=(0, 0, 0.88), mat=mat_harness, bevel=0.015)
    create_box("CarabinerL", (0.04, 0.06, 0.09), loc=(-0.21, 0.04, 0.85), mat=mat_metal, bevel=0.008)
    create_box("CarabinerR", (0.04, 0.06, 0.09), loc=(0.21, 0.04, 0.85), mat=mat_metal, bevel=0.008)

    # Torso jacket
    create_box("Torso", (0.44, 0.26, 0.50), loc=(0, 0, 1.18), mat=mat_jacket, bevel=0.04)
    # High-vis reflective vest straps
    create_box("StrapL", (0.07, 0.28, 0.51), loc=(-0.11, 0, 1.18), mat=mat_harness, bevel=0.01)
    create_box("StrapR", (0.07, 0.28, 0.51), loc=(0.11, 0, 1.18), mat=mat_harness, bevel=0.01)
    # Backpack / Zipline gear pack
    create_box("Backpack", (0.34, 0.16, 0.38), loc=(0, -0.19, 1.20), mat=mat_harness, bevel=0.03)
    create_cyl("RopeCoil", 0.11, 0.06, loc=(0, -0.28, 1.22), rot=(math.pi / 2, 0, 0), mat=mat_metal)

    # Head & Helmet
    create_sphere("Head", 0.15, loc=(0, 0.01, 1.58), scale=(0.95, 1.0, 1.05), mat=mat_skin)
    create_sphere("Helmet", 0.175, loc=(0, 0.0, 1.64), scale=(1.02, 1.08, 0.85), mat=mat_helmet)
    create_box("HelmetBrim", (0.28, 0.12, 0.03), loc=(0, 0.14, 1.62), rot=(0.15, 0, 0), mat=mat_helmet, bevel=0.008)
    create_box("Visor", (0.24, 0.06, 0.09), loc=(0, 0.15, 1.58), mat=mat_visor, bevel=0.015)

    # Left arm holding tension gauge tablet
    create_cyl("UpperArmL", 0.062, 0.28, loc=(-0.28, 0.04, 1.28), rot=(0.35, 0.2, 0), mat=mat_jacket)
    create_cyl("ForeArmL", 0.055, 0.26, loc=(-0.22, 0.22, 1.16), rot=(1.3, -0.3, 0), mat=mat_jacket)
    # Right arm raised slightly inspecting
    create_cyl("UpperArmR", 0.062, 0.28, loc=(0.28, 0.05, 1.28), rot=(0.45, -0.2, 0), mat=mat_jacket)
    create_cyl("ForeArmR", 0.055, 0.26, loc=(0.20, 0.24, 1.18), rot=(1.2, 0.35, 0), mat=mat_jacket)

    # Tension Gauge Tablet held in front
    create_box("Tablet", (0.26, 0.18, 0.025), loc=(0.0, 0.36, 1.18), rot=(0.55, 0, 0), mat=mat_tablet, bevel=0.006)
    create_box("TabletScreen", (0.22, 0.14, 0.008), loc=(0.0, 0.366, 1.19), rot=(0.55, 0, 0), mat=mat_screen, bevel=0.002)

    export_glb("rigger.glb")


# ---------------------------------------------------------
# 2. ANCHOR WINCH TOWER (anchor_winch.glb)
# Heavy-duty rooftop steel zipline anchor with tension gauge
# ---------------------------------------------------------
def build_anchor_winch():
    clear_scene()
    mat_steel = make_mat("WinchSteel", (0.28, 0.33, 0.40), metallic=0.75, roughness=0.32)
    mat_dark = make_mat("WinchDark", (0.14, 0.17, 0.22), metallic=0.6, roughness=0.42)
    mat_hazard = make_mat("SafetyAmber", (0.96, 0.68, 0.10), metallic=0.15, roughness=0.38)
    mat_spool = make_mat("CableSpool", (0.62, 0.68, 0.75), metallic=0.88, roughness=0.24)
    mat_glow = make_mat("GaugeCyan", (0.12, 0.88, 0.96), metallic=0.1, roughness=0.2, emission=(0.12, 0.88, 0.98), emission_strength=1.4)

    # Heavy bolted baseplate
    create_box("BasePlate", (1.2, 1.2, 0.14), loc=(0, 0, 0.07), mat=mat_dark, bevel=0.02)
    create_box("SafetyRim", (1.24, 1.24, 0.06), loc=(0, 0, 0.16), mat=mat_hazard, bevel=0.01)

    # Twin A-frame steel stanchions
    create_box("PostL", (0.14, 0.26, 1.25), loc=(-0.38, 0, 0.78), rot=(0, 0.08, 0), mat=mat_steel, bevel=0.02)
    create_box("PostR", (0.14, 0.26, 1.25), loc=(0.38, 0, 0.78), rot=(0, -0.08, 0), mat=mat_steel, bevel=0.02)
    create_box("TopCrossbar", (0.90, 0.22, 0.14), loc=(0, 0, 1.42), mat=mat_hazard, bevel=0.02)

    # Cable drum / winch spool
    create_cyl("SpoolCore", 0.24, 0.62, loc=(0, 0, 0.72), rot=(0, math.pi / 2, 0), mat=mat_spool)
    create_cyl("SpoolFlangeL", 0.34, 0.05, loc=(-0.30, 0, 0.72), rot=(0, math.pi / 2, 0), mat=mat_dark)
    create_cyl("SpoolFlangeR", 0.34, 0.05, loc=(0.30, 0, 0.72), rot=(0, math.pi / 2, 0), mat=mat_dark)

    # Top guide pulley wheel (cable attachment point at y ~= 1.55)
    create_cyl("GuidePulley", 0.16, 0.10, loc=(0, 0.12, 1.52), rot=(0, math.pi / 2, 0), mat=mat_spool)
    create_box("PulleyHousing", (0.22, 0.24, 0.22), loc=(0, 0.06, 1.50), mat=mat_dark, bevel=0.015)

    # Glowing Tension Gauge beacon on side
    create_box("GaugeBox", (0.12, 0.28, 0.34), loc=(0.50, 0.05, 0.95), mat=mat_dark, bevel=0.015)
    create_box("GaugeFace", (0.04, 0.22, 0.26), loc=(0.56, 0.05, 0.95), mat=mat_glow, bevel=0.005)

    export_glb("anchor_winch.glb")


# ---------------------------------------------------------
# 3. 3D CARGO BOX STRUCTURAL FRAME (cargo_frame.glb)
# Unit 1x1x1 open steel frame so we can scale it cleanly to (l, h, w)
# ---------------------------------------------------------
def build_cargo_frame():
    clear_scene()
    mat_beam = make_mat("CargoSteel", (0.24, 0.30, 0.38), metallic=0.72, roughness=0.34)
    mat_corner = make_mat("CargoCorner", (0.95, 0.62, 0.12), metallic=0.25, roughness=0.36)
    mat_floor = make_mat("CargoDeck", (0.18, 0.22, 0.28), metallic=0.45, roughness=0.50)

    t = 0.055  # beam thickness for unit 1x1x1 box
    c = 0.11   # corner gusset size

    # Bottom floor plate (thin translucent-friendly dark steel deck)
    create_box("Deck", (0.96, 0.96, 0.025), loc=(0, 0, 0.0125), mat=mat_floor, bevel=0.005)

    # 4 vertical posts
    for sx in (-0.5, 0.5):
        for sy in (-0.5, 0.5):
            create_box(f"VPost_{sx}_{sy}", (t, t, 1.0), loc=(sx, sy, 0.5), mat=mat_beam, bevel=0.008)

    # 4 X-beams (bottom & top)
    for sz in (0.025, 0.975):
        for sy in (-0.5, 0.5):
            create_box(f"XBeam_{sz}_{sy}", (1.0, t, t), loc=(0, sy, sz), mat=mat_beam, bevel=0.008)

    # 4 Y-beams (bottom & top)
    for sz in (0.025, 0.975):
        for sx in (-0.5, 0.5):
            create_box(f"YBeam_{sz}_{sx}", (t, 1.0, t), loc=(sx, 0, sz), mat=mat_beam, bevel=0.008)

    # 8 bolted amber corner gusset blocks
    for sx in (-0.5, 0.5):
        for sy in (-0.5, 0.5):
            for sz in (0.05, 0.95):
                create_box(f"Corner_{sx}_{sy}_{sz}", (c, c, c), loc=(sx, sy, sz), mat=mat_corner, bevel=0.015)

    export_glb("cargo_frame.glb")


# ---------------------------------------------------------
# 4. POWER LINE PYLON (power_pylon.glb)
# High-voltage rooftop insulator mast emitting live electrical arcs
# ---------------------------------------------------------
def build_power_pylon():
    clear_scene()
    mat_mast = make_mat("PylonSteel", (0.32, 0.35, 0.42), metallic=0.75, roughness=0.35)
    mat_insulator = make_mat("CeramicInsulator", (0.88, 0.92, 0.96), metallic=0.1, roughness=0.2)
    mat_danger = make_mat("DangerMagenta", (0.98, 0.16, 0.55), metallic=0.1, roughness=0.25, emission=(1.0, 0.15, 0.55), emission_strength=1.8)

    # Base pedestal
    create_box("PylonBase", (0.85, 0.85, 0.25), loc=(0, 0, 0.125), mat=mat_mast, bevel=0.02)
    # Tall tapered lattice mast
    create_cyl("MastCore", 0.16, 3.2, loc=(0, 0, 1.80), segs=8, mat=mat_mast)
    # Cross-arms
    create_box("CrossArmTop", (1.6, 0.14, 0.14), loc=(0, 0, 3.10), mat=mat_mast, bevel=0.015)
    create_box("CrossArmMid", (1.2, 0.12, 0.12), loc=(0, 0, 2.35), mat=mat_mast, bevel=0.015)

    # Ceramic insulator coils + glowing high-voltage tips
    for sx in (-0.72, 0.72):
        create_cyl(f"InsTop_{sx}", 0.10, 0.35, loc=(sx, 0, 3.30), segs=12, mat=mat_insulator)
        create_sphere(f"TipTop_{sx}", 0.11, loc=(sx, 0, 3.52), mat=mat_danger)
    for sx in (-0.54, 0.54):
        create_cyl(f"InsMid_{sx}", 0.08, 0.28, loc=(sx, 0, 2.52), segs=12, mat=mat_insulator)
        create_sphere(f"TipMid_{sx}", 0.09, loc=(sx, 0, 2.68), mat=mat_danger)

    export_glb("power_pylon.glb")


if __name__ == "__main__":
    build_rigger()
    build_anchor_winch()
    build_cargo_frame()
    build_power_pylon()
    print("All 4 GLB models built successfully.")
