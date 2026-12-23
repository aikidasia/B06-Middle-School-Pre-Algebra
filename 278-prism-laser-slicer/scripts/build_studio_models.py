import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_material(name, base_color, metallic=0.8, roughness=0.25, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

def add_uv_box_projection(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)

def bake_vertex_ao(obj, base_tint=(1.0, 1.0, 1.0)):
    mesh = obj.data
    if not mesh.color_attributes:
        mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
    col_attr = mesh.color_attributes.active_color
    verts = mesh.vertices
    min_z = min((v.co.z for v in verts), default=0.0)
    max_z = max((v.co.z for v in verts), default=1.0)
    span = max(max_z - min_z, 1e-4)
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v = verts[mesh.loops[loop_idx].vertex_index]
            t = (v.co.z - min_z) / span
            shade = 0.72 + 0.28 * t
            col_attr.data[loop_idx].color = (
                base_tint[0] * shade,
                base_tint[1] * shade,
                base_tint[2] * shade,
                1.0,
            )

def build_studio_plinth(out_path):
    clear_scene()
    dark_titanium = make_material("DarkTitanium", (0.07, 0.09, 0.14), metallic=0.88, roughness=0.28)
    slate_ring = make_material("SlateRing", (0.12, 0.16, 0.24), metallic=0.72, roughness=0.35)
    cyan_glow = make_material("CyanGlow", (0.05, 0.85, 1.0), metallic=0.1, roughness=0.15, emission=(0.08, 0.88, 1.0), emission_strength=3.2)

    objs = []

    # Base octagonal tiered pedestal
    bm = bmesh.new()
    # Bottom tier (z: 0 to 0.16, r=2.35 -> 2.15)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=8,
        radius1=2.35, radius2=2.15, depth=0.16,
        matrix=Matrix.Translation((0, 0, 0.08))
    )
    # Mid tier (z: 0.16 to 0.34, r=1.85 -> 1.65)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=8,
        radius1=1.85, radius2=1.65, depth=0.18,
        matrix=Matrix.Translation((0, 0, 0.25))
    )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("PlinthBase")
    bm.to_mesh(mesh)
    bm.free()
    base_obj = bpy.data.objects.new("PlinthBase", mesh)
    bpy.context.collection.objects.link(base_obj)
    base_obj.data.materials.append(dark_titanium)
    add_uv_box_projection(base_obj)
    bake_vertex_ao(base_obj)
    objs.append(base_obj)

    # Recessed upper optical ring
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=32,
        radius1=1.42, radius2=1.34, depth=0.08,
        matrix=Matrix.Translation((0, 0, 0.38))
    )
    mesh = bpy.data.meshes.new("OpticalStage")
    bm.to_mesh(mesh)
    bm.free()
    stage_obj = bpy.data.objects.new("OpticalStage", mesh)
    bpy.context.collection.objects.link(stage_obj)
    stage_obj.data.materials.append(slate_ring)
    add_uv_box_projection(stage_obj)
    bake_vertex_ao(stage_obj)
    objs.append(stage_obj)

    # Glowing emitter ring + 8 radial calibration struts
    bm = bmesh.new()
    segs = 32
    r_in, r_out = 1.12, 1.24
    z0, z1 = 0.41, 0.45
    ring_verts_bot_in = []
    ring_verts_bot_out = []
    ring_verts_top_in = []
    ring_verts_top_out = []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        ring_verts_bot_in.append(bm.verts.new((ca * r_in, sa * r_in, z0)))
        ring_verts_bot_out.append(bm.verts.new((ca * r_out, sa * r_out, z0)))
        ring_verts_top_in.append(bm.verts.new((ca * r_in, sa * r_in, z1)))
        ring_verts_top_out.append(bm.verts.new((ca * r_out, sa * r_out, z1)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring_verts_top_in[i], ring_verts_top_out[i], ring_verts_top_out[j], ring_verts_top_in[j]))
        bm.faces.new((ring_verts_bot_out[i], ring_verts_bot_in[i], ring_verts_bot_in[j], ring_verts_bot_out[j]))
        bm.faces.new((ring_verts_bot_out[i], ring_verts_bot_out[j], ring_verts_top_out[j], ring_verts_top_out[i]))
        bm.faces.new((ring_verts_top_in[i], ring_verts_top_in[j], ring_verts_bot_in[j], ring_verts_bot_in[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("EmitterRing")
    bm.to_mesh(mesh)
    bm.free()
    ring_obj = bpy.data.objects.new("EmitterRing", mesh)
    bpy.context.collection.objects.link(ring_obj)
    ring_obj.data.materials.append(cyan_glow)
    add_uv_box_projection(ring_obj)
    bake_vertex_ao(ring_obj)
    objs.append(ring_obj)

    # 8 sleek radial fin buttresses around the pedestal
    bm = bmesh.new()
    for i in range(8):
        a = (i + 0.5) * math.pi / 4.0
        rot = Matrix.Rotation(a, 4, 'Z')
        mat = rot @ Matrix.Translation((1.82, 0.0, 0.20)) @ Matrix.Diagonal((0.55, 0.14, 0.24, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("PlinthButtresses")
    bm.to_mesh(mesh)
    bm.free()
    fin_obj = bpy.data.objects.new("PlinthButtresses", mesh)
    bpy.context.collection.objects.link(fin_obj)
    fin_obj.data.materials.append(slate_ring)
    add_uv_box_projection(fin_obj)
    bake_vertex_ao(fin_obj)
    objs.append(fin_obj)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_lights=False,
        export_vertex_color='ACTIVE',
    )
    print(f"Exported {out_path}")

def build_laser_gantry(out_path):
    """Centered octagonal holographic laser emitter frame that lies in the XZ plane (y=0) so it surrounds the cutting plane."""
    clear_scene()
    frame_metal = make_material("FrameMetal", (0.10, 0.13, 0.20), metallic=0.9, roughness=0.22)
    neon_emitter = make_material("NeonEmitter", (0.10, 0.95, 1.0), metallic=0.1, roughness=0.1, emission=(0.1, 0.95, 1.0), emission_strength=4.0)

    # Outer octagonal frame ring in XY (Blender Z-up -> glTF Y-up: Blender XY becomes glTF XZ! So building in Blender XY puts it in glTF XZ cutting plane!)
    bm = bmesh.new()
    segs = 8
    r_in, r_out = 2.02, 2.16
    h = 0.045
    bi, bo, ti, to = [], [], [], []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs + math.pi / 8.0
        ca, sa = math.cos(a), math.sin(a)
        bi.append(bm.verts.new((ca * r_in, sa * r_in, -h)))
        bo.append(bm.verts.new((ca * r_out, sa * r_out, -h)))
        ti.append(bm.verts.new((ca * r_in, sa * r_in, h)))
        to.append(bm.verts.new((ca * r_out, sa * r_out, h)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ti[i], to[i], to[j], ti[j]))
        bm.faces.new((bo[i], bi[i], bi[j], bo[j]))
        bm.faces.new((bo[i], bo[j], to[j], to[i]))
        bm.faces.new((ti[i], ti[j], bi[j], bi[i]))

    # 4 corner optical emitter pods pointing inward
    for i in range(4):
        a = i * math.pi / 2.0
        rot = Matrix.Rotation(a, 4, 'Z')
        mat = rot @ Matrix.Translation((2.08, 0.0, 0.0)) @ Matrix.Diagonal((0.36, 0.22, 0.16, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=mat)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("LaserFrame")
    bm.to_mesh(mesh)
    bm.free()
    frame_obj = bpy.data.objects.new("LaserFrame", mesh)
    bpy.context.collection.objects.link(frame_obj)
    frame_obj.data.materials.append(frame_metal)
    add_uv_box_projection(frame_obj)
    bake_vertex_ao(frame_obj)

    # 4 glowing emitter nozzles pointing inward toward crystal
    bm = bmesh.new()
    for i in range(4):
        a = i * math.pi / 2.0
        rot = Matrix.Rotation(a, 4, 'Z')
        mat = rot @ Matrix.Translation((1.84, 0.0, 0.0)) @ Matrix.Rotation(-math.pi / 2.0, 4, 'Y')
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.06, radius2=0.025, depth=0.18, matrix=mat)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("LaserNozzles")
    bm.to_mesh(mesh)
    bm.free()
    nozzle_obj = bpy.data.objects.new("LaserNozzles", mesh)
    bpy.context.collection.objects.link(nozzle_obj)
    nozzle_obj.data.materials.append(neon_emitter)
    add_uv_box_projection(nozzle_obj)
    bake_vertex_ao(nozzle_obj)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_lights=False,
        export_vertex_color='ACTIVE',
    )
    print(f"Exported {out_path}")

if __name__ == "__main__":
    os.makedirs("/workspace/assets/models", exist_ok=True)
    build_studio_plinth("/workspace/assets/models/studio_plinth.glb")
    build_laser_gantry("/workspace/assets/models/laser_gantry.glb")
