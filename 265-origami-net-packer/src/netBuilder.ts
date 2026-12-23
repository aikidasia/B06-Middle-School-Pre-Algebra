import * as THREE from 'three';
import type { FaceSpec, LevelConfig } from './types';

export interface FaceHandle {
  spec: FaceSpec;
  mesh: THREE.Mesh;
  outline: THREE.LineSegments;
  outlineMat: THREE.LineBasicMaterial;
  measured: boolean;
  hovered: boolean;
  /** World-space center helper */
  localCenter: THREE.Vector3;
}

export interface NetMaterials {
  cardboard: THREE.MeshStandardMaterial;
  cardboardEdge: THREE.MeshStandardMaterial;
  wrap: THREE.MeshStandardMaterial;
}

interface HingeBinding {
  group: THREE.Group;
  axis: 'x' | 'z';
  targetAngle: number;
}

const SLAB_THICKNESS = 0.045;

/**
 * Builds a thin triangular slab lying in the XZ plane, with its base along z = 0
 * from x = -base/2 to +base/2, and its apex at (0, 0, zDir * height).
 */
function createTriangleSlabGeometry(base: number, height: number, zDir: 1 | -1): THREE.BufferGeometry {
  // Build in XY plane then rotate -90 deg around X so shape lies in XZ plane
  // In XY plane: (x, y) -> after rotateX(-PI/2) becomes (x, 0, -y).
  // So to get apex at z = zDir * height, we put apex at y = -zDir * height.
  const shape = new THREE.Shape();
  shape.moveTo(-base / 2, 0);
  shape.lineTo(base / 2, 0);
  shape.lineTo(0, -zDir * height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAB_THICKNESS,
    bevelEnabled: false,
    curveSegments: 1,
  });
  // Center thickness around Z=0 before rotating to XZ
  geo.translate(0, 0, -SLAB_THICKNESS / 2);
  geo.rotateX(-Math.PI / 2);

  // Normalize planar UVs from XZ coordinates for crisp wrapping paper tiling
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a thin triangular slab in XZ plane hinged along x = 0 from z = -base/2 to +base/2,
 * with its apex at (xDir * height, 0, 0).
 */
function createTriangleSlabXGeometry(base: number, height: number, xDir: 1 | -1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -base / 2);
  shape.lineTo(0, base / 2);
  shape.lineTo(xDir * height, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAB_THICKNESS,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.translate(0, 0, -SLAB_THICKNESS / 2);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

function createRectSlabGeometry(w: number, d: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, SLAB_THICKNESS, d);
  // Scale UVs proportionally to world size so wrapping patterns look uniform across all faces
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  if (uv && pos) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.45 + 0.5);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

export class NetRig {
  public readonly root = new THREE.Group();
  public readonly faces = new Map<string, FaceHandle>();
  public readonly meshes: THREE.Mesh[] = [];
  public readonly closedTopY: number;

  private readonly hinges: HingeBinding[] = [];
  private readonly materials: NetMaterials;
  private readonly disposables: Array<{ dispose(): void }> = [];
  private foldT = 0;

  constructor(level: LevelConfig, materials: NetMaterials) {
    this.materials = materials;
    this.root.name = `NetRig_${level.id}`;

    const s = level.worldScale;
    const L = level.dims.length * s;
    const W = level.dims.width * s;
    const H = level.dims.height * s;

    const faceMap = new Map<string, FaceSpec>();
    for (const f of level.faces) faceMap.set(f.id, f);

    const addFaceMesh = (
      parent: THREE.Object3D,
      faceId: string,
      geo: THREE.BufferGeometry,
      offsetX: number,
      offsetZ: number,
      centerLocal: THREE.Vector3
    ) => {
      const spec = faceMap.get(faceId);
      if (!spec) throw new Error(`Missing FaceSpec for ${faceId}`);
      this.disposables.push(geo);

      const mesh = new THREE.Mesh(geo, this.materials.cardboard);
      mesh.position.set(offsetX, 0, offsetZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { faceId };
      parent.add(mesh);

      const edgesGeo = new THREE.EdgesGeometry(geo, 20);
      this.disposables.push(edgesGeo);
      const outlineMat = new THREE.LineBasicMaterial({ color: 0x7c5c3e, transparent: true, opacity: 0.72 });
      this.disposables.push(outlineMat);
      const outline = new THREE.LineSegments(edgesGeo, outlineMat);
      outline.scale.set(1.003, 1.04, 1.003);
      mesh.add(outline);

      const handle: FaceHandle = {
        spec,
        mesh,
        outline,
        outlineMat,
        measured: false,
        hovered: false,
        localCenter: centerLocal,
      };
      this.faces.set(faceId, handle);
      this.meshes.push(mesh);
      return mesh;
    };

    const addHinge = (parent: THREE.Object3D, x: number, z: number, axis: 'x' | 'z', targetAngle: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      parent.add(g);
      this.hinges.push({ group: g, axis, targetAngle });
      return g;
    };

    // Place net base just above the cutting mat
    this.root.position.y = SLAB_THICKNESS * 0.5 + 0.015;

    if (level.solidType === 'rectangular_prism') {
      // Bottom base centered at (0, 0)
      addFaceMesh(this.root, 'bottom', createRectSlabGeometry(L, W), 0, 0, new THREE.Vector3(0, 0, 0));

      // Front face hinged at z = +W/2, extends +Z by H, folds up by -PI/2 around X
      const frontHinge = addHinge(this.root, 0, W / 2, 'x', -Math.PI / 2);
      addFaceMesh(frontHinge, 'front', createRectSlabGeometry(L, H), 0, H / 2, new THREE.Vector3(0, 0, H / 2));

      // Back face hinged at z = -W/2, extends -Z by H, folds up by +PI/2 around X
      const backHinge = addHinge(this.root, 0, -W / 2, 'x', Math.PI / 2);
      addFaceMesh(backHinge, 'back', createRectSlabGeometry(L, H), 0, -H / 2, new THREE.Vector3(0, 0, -H / 2));

      // Top lid hinged at far edge of Back face (z = -H in backHinge local space), extends -Z by W, folds +PI/2 around X
      const topHinge = addHinge(backHinge, 0, -H, 'x', Math.PI / 2);
      addFaceMesh(topHinge, 'top', createRectSlabGeometry(L, W), 0, -W / 2, new THREE.Vector3(0, 0, -W / 2));

      // Left side hinged at x = -L/2, extends -X by H, folds up by -PI/2 around Z
      const leftHinge = addHinge(this.root, -L / 2, 0, 'z', -Math.PI / 2);
      addFaceMesh(leftHinge, 'left', createRectSlabGeometry(H, W), -H / 2, 0, new THREE.Vector3(-H / 2, 0, 0));

      // Right side hinged at x = +L/2, extends +X by H, folds up by +PI/2 around Z
      const rightHinge = addHinge(this.root, L / 2, 0, 'z', Math.PI / 2);
      addFaceMesh(rightHinge, 'right', createRectSlabGeometry(H, W), H / 2, 0, new THREE.Vector3(H / 2, 0, 0));

      this.closedTopY = H + SLAB_THICKNESS;
    } else if (level.solidType === 'triangular_prism') {
      const slant = (level.dims.slant ?? Math.hypot(level.dims.length / 2, level.dims.height)) * s;
      // Bottom rectangle: L (triangle base) along X, W (prism depth) along Z
      addFaceMesh(this.root, 'bottom', createRectSlabGeometry(L, W), 0, 0, new THREE.Vector3(0, 0, 0));

      // Front triangle hinged at z = +W/2, apex at +Z = H, folds up by -PI/2 around X
      const frontHinge = addHinge(this.root, 0, W / 2, 'x', -Math.PI / 2);
      addFaceMesh(frontHinge, 'front', createTriangleSlabGeometry(L, H, 1), 0, 0, new THREE.Vector3(0, 0, H / 3));

      // Back triangle hinged at z = -W/2, apex at -Z = -H, folds up by +PI/2 around X
      const backHinge = addHinge(this.root, 0, -W / 2, 'x', Math.PI / 2);
      addFaceMesh(backHinge, 'back', createTriangleSlabGeometry(L, H, -1), 0, 0, new THREE.Vector3(0, 0, -H / 3));

      // Dihedral angle alpha between bottom and slant roof
      const alpha = Math.atan2(H, L / 2);
      const foldAngle = Math.PI - alpha;

      // Left slant rectangle hinged at x = -L/2, extends -X by slant, folds inward around Z by -foldAngle
      const leftHinge = addHinge(this.root, -L / 2, 0, 'z', -foldAngle);
      addFaceMesh(leftHinge, 'left', createRectSlabGeometry(slant, W), -slant / 2, 0, new THREE.Vector3(-slant / 2, 0, 0));

      // Right slant rectangle hinged at x = +L/2, extends +X by slant, folds inward around Z by +foldAngle
      const rightHinge = addHinge(this.root, L / 2, 0, 'z', foldAngle);
      addFaceMesh(rightHinge, 'right', createRectSlabGeometry(slant, W), slant / 2, 0, new THREE.Vector3(slant / 2, 0, 0));

      this.closedTopY = H + SLAB_THICKNESS;
    } else {
      // Square pyramid: base L x L, slant height (triangle altitude) H
      addFaceMesh(this.root, 'bottom', createRectSlabGeometry(L, L), 0, 0, new THREE.Vector3(0, 0, 0));

      const cosBeta = Math.min(0.999, (L / 2) / H);
      const beta = Math.acos(cosBeta);
      const foldAngle = Math.PI - beta;
      const apexY = Math.sqrt(Math.max(0.01, H * H - (L / 2) * (L / 2)));

      // Front triangle (+Z)
      const frontHinge = addHinge(this.root, 0, L / 2, 'x', -foldAngle);
      addFaceMesh(frontHinge, 'front', createTriangleSlabGeometry(L, H, 1), 0, 0, new THREE.Vector3(0, 0, H / 3));

      // Back triangle (-Z)
      const backHinge = addHinge(this.root, 0, -L / 2, 'x', foldAngle);
      addFaceMesh(backHinge, 'back', createTriangleSlabGeometry(L, H, -1), 0, 0, new THREE.Vector3(0, 0, -H / 3));

      // Left triangle (-X)
      const leftHinge = addHinge(this.root, -L / 2, 0, 'z', -foldAngle);
      addFaceMesh(leftHinge, 'left', createTriangleSlabXGeometry(L, H, -1), 0, 0, new THREE.Vector3(-H / 3, 0, 0));

      // Right triangle (+X)
      const rightHinge = addHinge(this.root, L / 2, 0, 'z', foldAngle);
      addFaceMesh(rightHinge, 'right', createTriangleSlabXGeometry(L, H, 1), 0, 0, new THREE.Vector3(H / 3, 0, 0));

      this.closedTopY = apexY + SLAB_THICKNESS;
    }

    this.setFold(1);
  }

  public getFold(): number {
    return this.foldT;
  }

  public setFold(t: number): void {
    const clamped = Math.max(0, Math.min(1, t));
    this.foldT = clamped;
    // Slight ease-in-out cubic for silky origami crease feel
    const eased = clamped < 0.5 ? 4 * clamped * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
    for (const h of this.hinges) {
      if (h.axis === 'x') {
        h.group.rotation.x = h.targetAngle * eased;
      } else {
        h.group.rotation.z = h.targetAngle * eased;
      }
    }
  }

  public setFaceMeasured(faceId: string, measured: boolean): void {
    const handle = this.faces.get(faceId);
    if (!handle) return;
    handle.measured = measured;
    this.refreshFaceVisual(handle);
  }

  public setFaceHovered(faceId: string | null): void {
    for (const [id, handle] of this.faces) {
      const next = id === faceId;
      if (handle.hovered !== next) {
        handle.hovered = next;
        this.refreshFaceVisual(handle);
      }
    }
  }

  public highlightMissedFaces(missedIds: string[]): void {
    const missedSet = new Set(missedIds);
    for (const [id, handle] of this.faces) {
      if (missedSet.has(id)) {
        handle.outlineMat.color.setHex(0xe5484d);
        handle.outlineMat.opacity = 1.0;
      } else {
        this.refreshFaceVisual(handle);
      }
    }
  }

  private refreshFaceVisual(handle: FaceHandle): void {
    handle.mesh.material = handle.measured ? this.materials.wrap : this.materials.cardboard;
    if (handle.hovered) {
      handle.outlineMat.color.setHex(0xff5d8f);
      handle.outlineMat.opacity = 1.0;
    } else if (handle.measured) {
      handle.outlineMat.color.setHex(0x2f9e73);
      handle.outlineMat.opacity = 0.85;
    } else {
      handle.outlineMat.color.setHex(0x7c5c3e);
      handle.outlineMat.opacity = 0.72;
    }
  }

  public getFaceWorldCenter(faceId: string, out = new THREE.Vector3()): THREE.Vector3 {
    const handle = this.faces.get(faceId);
    if (!handle) return out.set(0, 1, 0);
    handle.mesh.updateWorldMatrix(true, false);
    return out.copy(handle.localCenter).applyMatrix4(handle.mesh.matrixWorld);
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
