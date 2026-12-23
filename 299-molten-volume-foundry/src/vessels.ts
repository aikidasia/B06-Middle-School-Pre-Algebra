import * as THREE from 'three';
import type { VesselSpec } from './types';

/**
 * Solve normalized height t in [0, 1] for a sphere filled to volume fraction f in [0, 1].
 * Volume of spherical cap of height y = 2*r*t: V(t)/V_total = 3t^2 - 2t^3 = f.
 */
function solveSphereFillHeight(f: number): number {
  const clamped = Math.max(0, Math.min(1, f));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return 1;
  let t = clamped;
  for (let i = 0; i < 6; i++) {
    const val = 3 * t * t - 2 * t * t * t - clamped;
    const deriv = 6 * t * (1 - t);
    if (Math.abs(deriv) < 1e-5) break;
    t = Math.max(0.001, Math.min(0.999, t - val / deriv));
  }
  return t;
}

/** Shared materials created once to keep WebGL shader permutations minimal */
export interface VesselSharedMaterials {
  glass: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  pedestalStone: THREE.MeshStandardMaterial;
  selectionRing: THREE.MeshBasicMaterial;
}

export function createVesselSharedMaterials(): VesselSharedMaterials {
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c8f0f6'),
    emissive: new THREE.Color('#1a3d48'),
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.02,
    transmission: 0.62,
    transparent: true,
    opacity: 0.34,
    ior: 1.48,
    thickness: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c99446'),
    roughness: 0.3,
    metalness: 0.88,
  });

  const pedestalStone = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#27242c'),
    roughness: 0.78,
    metalness: 0.12,
  });

  const selectionRing = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffd369'),
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });

  return { glass, brass, pedestalStone, selectionRing };
}

/**
 * Custom translucent exterior measurement grid shader for vessels:
 * Renders luminous horizontal graduation rings (thirds/quarters) and subtle vertical scale ticks.
 */
function createGridShaderMaterial(divisions: number, targetFraction: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uDivisions: { value: divisions },
      uTargetFrac: { value: targetFraction },
      uColor: { value: new THREE.Color('#7be8ee') },
      uTargetColor: { value: new THREE.Color('#ffd86b') },
      uTime: { value: 0 },
      uHighlight: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uDivisions;
      uniform float uTargetFrac;
      uniform vec3 uColor;
      uniform vec3 uTargetColor;
      uniform float uTime;
      uniform float uHighlight;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        float y = clamp(vUv.y, 0.0, 1.0);
        float fresnel = pow(max(1.0 - abs(dot(vNormalDir, vViewDir)), 0.0), 2.2);

        // Horizontal graduation rings at each 1/uDivisions step
        float stepCoord = y * uDivisions;
        float distLine = abs(fract(stepCoord + 0.5) - 0.5);
        float ring = 1.0 - smoothstep(0.015, 0.045, distLine);
        // Suppress very bottom & top edge artifacts
        ring *= smoothstep(0.03, 0.08, y) * (1.0 - smoothstep(0.95, 0.995, y));

        // Vertical measurement ruler ticks along front-facing meridian
        float angleDist = abs(fract(vUv.x * 4.0 + 0.5) - 0.5);
        float vTick = (1.0 - smoothstep(0.008, 0.022, angleDist)) * 0.42;

        // Subtle highlight ring if targetFraction < 0.98 (e.g. 2/3 discovery mark)
        float targetMask = 0.0;
        if (uTargetFrac < 0.98) {
          float td = abs(y - uTargetFrac);
          targetMask = 1.0 - smoothstep(0.008, 0.026, td);
        }

        float pulse = 0.85 + 0.15 * sin(uTime * 3.0);
        vec3 col = mix(uColor, uTargetColor, clamp(targetMask + uHighlight * 0.55, 0.0, 1.0));
        float alpha = (ring * 0.55 + vTick * 0.25 + fresnel * (0.28 + uHighlight * 0.35) + targetMask * 0.85) * pulse;

        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * (1.1 + uHighlight * 0.5), clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

/** Glowing molten amber liquid shader with warm upward shimmer and height clipping */
function createMoltenFluidMaterial(maxLocalY: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: false,
    side: THREE.DoubleSide,
    uniforms: {
      uFillY: { value: 0.0 },
      uMaxY: { value: maxLocalY },
      uTime: { value: 0.0 },
      uHeat: { value: 0.55 },
      uOverflowPulse: { value: 0.0 },
    },
    vertexShader: `
      varying float vLocalY;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vLocalY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uFillY;
      uniform float uMaxY;
      uniform float uTime;
      uniform float uHeat;
      uniform float uOverflowPulse;
      varying float vLocalY;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        if (vLocalY > uFillY || uFillY <= 0.002) discard;

        float hNorm = clamp(vLocalY / max(uMaxY, 0.001), 0.0, 1.0);
        float distFromTop = max(0.0, uFillY - vLocalY);
        float topGlow = exp(-distFromTop * 6.5);

        // Swirling magma convection shimmer
        float wave = 0.5 + 0.5 * sin(vWorldPos.x * 7.5 + uTime * 2.6 + sin(vWorldPos.z * 6.0 - uTime * 1.9));
        float fresnel = pow(max(1.0 - abs(dot(vNormalDir, vViewDir)), 0.0), 1.8);

        vec3 deepAmber = vec3(0.62, 0.14, 0.01);
        vec3 moltenGold = vec3(1.08, 0.42, 0.04);
        vec3 hotCore = vec3(1.35, 0.78, 0.18);

        vec3 baseCol = mix(deepAmber, moltenGold, 0.35 + 0.42 * wave + 0.23 * hNorm);
        baseCol = mix(baseCol, hotCore, clamp(topGlow * 0.62 + uHeat * 0.22 + fresnel * 0.22, 0.0, 1.0));
        baseCol += vec3(0.45, 0.10, 0.02) * uOverflowPulse;

        gl_FragColor = vec4(baseCol, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export class GlassVessel3D {
  readonly spec: VesselSpec;
  readonly index: number;
  readonly group = new THREE.Group();
  readonly hitMesh: THREE.Mesh;

  /** Visual dimensions in 3D world units */
  readonly visualRadius: number;
  readonly visualHeight: number;
  readonly mouthLocalY: number;

  private gridMat: THREE.ShaderMaterial;
  private fluidMat: THREE.ShaderMaterial;
  private meniscusMesh: THREE.Mesh;
  private meniscusMat: THREE.MeshBasicMaterial;
  private selectionRingMesh: THREE.Mesh;
  private rimGlowMat: THREE.MeshStandardMaterial;

  private fillFraction = 0; // 0..1
  private selected = false;
  private overflowFlash = 0;

  constructor(
    spec: VesselSpec,
    index: number,
    scaleFactor: number,
    targetFillRatio: number,
    shared: VesselSharedMaterials
  ) {
    this.spec = spec;
    this.index = index;
    this.group.name = `Vessel_${spec.id}`;

    // Scale mathematical cm dimensions proportionally so all molds look rich & clearly differentiated on the bench
    this.visualRadius = Math.max(0.32, Math.min(0.86, spec.radius * scaleFactor));
    this.visualHeight =
      spec.shape === 'sphere'
        ? this.visualRadius * 2
        : Math.max(0.55, Math.min(2.15, spec.height * scaleFactor));

    const pedestalH = 0.14;
    const baseY = pedestalH;
    this.mouthLocalY = baseY + this.visualHeight;

    // 1. Stone & Brass Pedestal
    const pedRadius = Math.max(this.visualRadius + 0.16, 0.56);
    const pedGeo = new THREE.CylinderGeometry(pedRadius * 0.94, pedRadius, pedestalH, 28);
    const pedMesh = new THREE.Mesh(pedGeo, shared.pedestalStone);
    pedMesh.position.y = pedestalH * 0.5;
    pedMesh.castShadow = true;
    pedMesh.receiveShadow = true;
    this.group.add(pedMesh);

    const brassTrimGeo = new THREE.TorusGeometry(pedRadius * 0.95, 0.032, 10, 32);
    brassTrimGeo.rotateX(Math.PI / 2);
    const brassTrim = new THREE.Mesh(brassTrimGeo, shared.brass);
    brassTrim.position.y = pedestalH;
    this.group.add(brassTrim);

    // Selection halo ring around pedestal
    const haloGeo = new THREE.RingGeometry(pedRadius + 0.05, pedRadius + 0.16, 36);
    haloGeo.rotateX(-Math.PI / 2);
    this.selectionRingMesh = new THREE.Mesh(haloGeo, shared.selectionRing.clone());
    this.selectionRingMesh.position.y = 0.018;
    this.selectionRingMesh.visible = false;
    this.group.add(this.selectionRingMesh);

    // 2. Build Glass Shell, Exterior Measurement Grid, and Inner Molten Fluid Geometry
    let glassGeo: THREE.BufferGeometry;
    let gridGeo: THREE.BufferGeometry;
    let fluidGeo: THREE.BufferGeometry;

    const r = this.visualRadius;
    const h = this.visualHeight;

    if (spec.shape === 'cylinder') {
      glassGeo = new THREE.CylinderGeometry(r, r, h, 36, 1, true);
      glassGeo.translate(0, h * 0.5, 0);

      gridGeo = new THREE.CylinderGeometry(r * 1.015, r * 1.015, h, 36, 1, true);
      gridGeo.translate(0, h * 0.5, 0);

      fluidGeo = new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 32, 1, false);
      fluidGeo.translate(0, h * 0.5, 0);
    } else if (spec.shape === 'cone') {
      // Inverted funnel-style open-top cone (vertex at bottom, wide mouth at top) so pouring into it is crystal-clear!
      glassGeo = new THREE.CylinderGeometry(r, 0.03, h, 36, 1, true);
      glassGeo.translate(0, h * 0.5, 0);

      gridGeo = new THREE.CylinderGeometry(r * 1.018, 0.035, h, 36, 1, true);
      gridGeo.translate(0, h * 0.5, 0);

      fluidGeo = new THREE.CylinderGeometry(r * 0.92, 0.025, h, 32, 1, false);
      fluidGeo.translate(0, h * 0.5, 0);
    } else {
      // Sphere vessel with a small glass pouring neck ring at the top
      glassGeo = new THREE.SphereGeometry(r, 36, 24);
      glassGeo.translate(0, r, 0);

      gridGeo = new THREE.SphereGeometry(r * 1.016, 36, 24);
      gridGeo.translate(0, r, 0);

      fluidGeo = new THREE.SphereGeometry(r * 0.93, 32, 22);
      fluidGeo.translate(0, r, 0);
    }

    const glassMesh = new THREE.Mesh(glassGeo, shared.glass);
    glassMesh.position.y = baseY;
    glassMesh.renderOrder = 3;
    this.group.add(glassMesh);

    // Top glass rim collar
    const rimRadius = spec.shape === 'sphere' ? r * 0.38 : r;
    const rimY = spec.shape === 'sphere' ? baseY + h - 0.03 : baseY + h;
    const rimGeo = new THREE.TorusGeometry(rimRadius, 0.028, 10, 32);
    rimGeo.rotateX(Math.PI / 2);
    this.rimGlowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d8f3f8'),
      emissive: new THREE.Color('#42b8c4'),
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2,
    });
    const rimMesh = new THREE.Mesh(rimGeo, this.rimGlowMat);
    rimMesh.position.y = rimY;
    this.group.add(rimMesh);

    // Exterior Glowing Measurement Grid
    const divisions = spec.gridDivisions ?? (spec.shape === 'cone' ? 3 : 4);
    this.gridMat = createGridShaderMaterial(divisions, targetFillRatio);
    const gridMesh = new THREE.Mesh(gridGeo, this.gridMat);
    gridMesh.position.y = baseY;
    gridMesh.renderOrder = 4;
    this.group.add(gridMesh);

    // Inner Molten Amber Fluid Mesh
    this.fluidMat = createMoltenFluidMaterial(h);
    const fluidMesh = new THREE.Mesh(fluidGeo, this.fluidMat);
    fluidMesh.position.y = baseY;
    fluidMesh.renderOrder = 2;
    this.group.add(fluidMesh);

    // Bright Glowing Top Meniscus Disk
    const meniscusGeo = new THREE.CircleGeometry(1, 32);
    meniscusGeo.rotateX(-Math.PI / 2);
    this.meniscusMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffaa2b'),
    });
    this.meniscusMesh = new THREE.Mesh(meniscusGeo, this.meniscusMat);
    this.meniscusMesh.position.y = baseY + 0.01;
    this.meniscusMesh.visible = false;
    this.meniscusMesh.renderOrder = 2;
    this.group.add(this.meniscusMesh);

    // Invisible generous hit-collider cylinder for effortless click/tap selection
    const hitH = Math.max(1.2, this.visualHeight + 0.35);
    const hitR = Math.max(0.65, pedRadius);
    const hitGeo = new THREE.CylinderGeometry(hitR, hitR, hitH, 12);
    hitGeo.translate(0, hitH * 0.5, 0);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.userData.vesselIndex = index;
    this.group.add(this.hitMesh);
  }

  setSelected(selected: boolean): void {
    this.selected = selected;
    this.selectionRingMesh.visible = selected;
    this.gridMat.uniforms.uHighlight.value = selected ? 1.0 : 0.0;
    this.rimGlowMat.emissive.set(selected ? '#ffbe4d' : '#42b8c4');
    this.rimGlowMat.emissiveIntensity = selected ? 1.15 : 0.35;
  }

  /** Set fill volume fraction [0..1] using physically accurate volume-to-height mapping per shape */
  setFillFraction(fraction: number): void {
    this.fillFraction = Math.max(0, Math.min(1, fraction));
    const h = this.visualHeight;
    const r = this.visualRadius;

    let heightNorm = 0;
    let surfaceRadius = r * 0.91;

    if (this.fillFraction > 0.001) {
      if (this.spec.shape === 'cylinder') {
        heightNorm = this.fillFraction;
        surfaceRadius = r * 0.91;
      } else if (this.spec.shape === 'cone') {
        // Cone with apex at bottom: V(y) ∝ y^3 => y/H = f^(1/3)
        heightNorm = Math.cbrt(this.fillFraction);
        surfaceRadius = Math.max(0.03, r * 0.91 * heightNorm);
      } else {
        // Sphere: solve 3t^2 - 2t^3 = f
        heightNorm = solveSphereFillHeight(this.fillFraction);
        const yFromCenter = (heightNorm - 0.5) * 2 * r;
        const radSq = Math.max(0, (r * 0.92) * (r * 0.92) - yFromCenter * yFromCenter);
        surfaceRadius = Math.sqrt(radSq);
      }
    }

    const fillY = heightNorm * h;
    this.fluidMat.uniforms.uFillY.value = fillY;

    if (this.fillFraction > 0.004 && surfaceRadius > 0.03) {
      this.meniscusMesh.visible = true;
      this.meniscusMesh.position.y = 0.14 + fillY;
      this.meniscusMesh.scale.set(surfaceRadius, 1, surfaceRadius);
    } else {
      this.meniscusMesh.visible = false;
    }
  }

  getFillFraction(): number {
    return this.fillFraction;
  }

  triggerOverflowFlash(): void {
    this.overflowFlash = 1.0;
  }

  getWorldMouthPosition(out = new THREE.Vector3()): THREE.Vector3 {
    out.set(0, this.mouthLocalY, 0);
    return this.group.localToWorld(out);
  }

  getWorldLabelPosition(out = new THREE.Vector3()): THREE.Vector3 {
    out.set(0, -0.18, this.visualRadius + 0.35);
    return this.group.localToWorld(out);
  }

  update(dt: number, elapsed: number, heat: number): void {
    this.gridMat.uniforms.uTime.value = elapsed;
    this.fluidMat.uniforms.uTime.value = elapsed;
    this.fluidMat.uniforms.uHeat.value = heat;

    if (this.overflowFlash > 0) {
      this.overflowFlash = Math.max(0, this.overflowFlash - dt * 1.4);
      this.fluidMat.uniforms.uOverflowPulse.value = this.overflowFlash;
    }

    if (this.selected) {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5);
      (this.selectionRingMesh.material as THREE.MeshBasicMaterial).opacity = pulse;
      const s = 1.0 + 0.035 * Math.sin(elapsed * 4.5);
      this.selectionRingMesh.scale.set(s, 1, s);
    }
  }

  dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    this.gridMat.dispose();
    this.fluidMat.dispose();
    this.meniscusMat.dispose();
    this.rimGlowMat.dispose();
    (this.selectionRingMesh.material as THREE.Material).dispose();
  }
}
