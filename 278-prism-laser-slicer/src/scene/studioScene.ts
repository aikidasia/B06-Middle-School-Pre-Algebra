import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CrystalLayerSpec, PlaneConfig } from '../types';
import {
  buildCrossSectionGeometry,
  buildPolyhedronMeshes,
  createSolidPolyhedron,
  planeConfigToNormalOffset,
  slicePolyhedron,
  transformPolyhedron,
  type Polyhedron,
  type SliceResult,
} from '../math/polyhedron';
import { warmupShaders } from './shaderWarmup';

export const CRYSTAL_CENTER_Y = 2.25;

export class StudioScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly composer: EffectComposer;

  private readonly bloomPass: UnrealBloomPass;
  private readonly crystalStage = new THREE.Group();
  private readonly intactGroup = new THREE.Group();
  private readonly innerPreviewGroup = new THREE.Group();
  private readonly splitGroup = new THREE.Group();
  private readonly posHalfGroup = new THREE.Group();
  private readonly negHalfGroup = new THREE.Group();
  private readonly crossSectionGroup = new THREE.Group();
  private readonly previewLoopGroup = new THREE.Group();

  private readonly planePivot = new THREE.Group();
  private readonly laserPlaneMat: THREE.ShaderMaterial;
  private readonly laserSweepMesh: THREE.Mesh;
  private readonly laserSweepMat: THREE.MeshBasicMaterial;
  private readonly crystalMat: THREE.MeshPhysicalMaterial;
  private readonly crystalEdgeMat: THREE.LineBasicMaterial;
  private readonly innerCoreMat: THREE.MeshPhysicalMaterial;
  private readonly crossFillMat: THREE.MeshBasicMaterial;
  private readonly crossBorderMat: THREE.LineBasicMaterial;
  private readonly previewTraceMat: THREE.LineBasicMaterial;

  // Spark particle system
  private readonly sparkPoints: THREE.Points;
  private readonly sparkPositions: Float32Array;
  private readonly sparkVelocities: Float32Array;
  private sparkLife = 0;

  private activeBasePoly: Polyhedron = createSolidPolyhedron('rectangular_prism', 1);
  private currentWarpMatrix = new THREE.Matrix4();
  private currentWarpTime = 0;
  private isWarping = false;
  private splitNormal = new THREE.Vector3(0, 1, 0);
  private splitProgress = 0;
  private targetSplitProgress = 0;
  private sweepProgress = -1;
  private autoRotateTitle = true;
  private elapsedTime = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    const isMobile = window.matchMedia('(pointer: coarse)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x090e1c, 0.032);

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);
    this.camera.position.set(4.5, 3.6, 5.4);

    // PMREM studio softbox reflections for crystal facets
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();

    // Post-processing pipeline with disciplined selective bloom
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.32,
      0.42,
      0.88,
    );
    const outputPass = new OutputPass();
    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(outputPass);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.target.set(0, CRYSTAL_CENTER_Y, 0);
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 10.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.update();

    this.buildStudioEnvironment();

    // Shared materials (mutated via uniforms/color, never cloned or recompiled)
    this.crystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#22d3ee'),
      emissive: new THREE.Color('#0891b2'),
      emissiveIntensity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      flatShading: true,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.crystalEdgeMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#a5f3fc'),
      transparent: true,
      opacity: 0.92,
    });

    this.innerCoreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#facc15'),
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.crossFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#5eead4'),
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.crossBorderMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#ffffff'),
      transparent: true,
      opacity: 1.0,
    });

    this.previewTraceMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.95,
    });

    // Translucent holographic laser plane shader
    this.laserPlaneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#22d3ee') },
        uAlignment: { value: 0 },
        uAlpha: { value: 0.32 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uAlignment;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          if (r > 1.0) discard;
          float ring = smoothstep(0.92, 0.99, r);
          float grid = (sin(c.x * 26.0) * sin(c.y * 26.0)) * 0.5 + 0.5;
          float scan = 0.5 + 0.5 * sin(c.y * 18.0 - uTime * 3.5);
          float alpha = (0.14 + 0.12 * grid * scan + ring * 0.72) * uAlpha;
          vec3 col = uColor * (1.0 + ring * 1.4 + uAlignment * 0.45);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const planeDisc = new THREE.Mesh(new THREE.CircleGeometry(1.98, 48), this.laserPlaneMat);
    planeDisc.rotation.x = -Math.PI / 2;
    this.planePivot.add(planeDisc);

    // Sweeping laser beam bar inside planePivot
    this.laserSweepMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#e0f2fe'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.laserSweepMesh = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.055, 0.12), this.laserSweepMat);
    this.laserSweepMesh.visible = false;
    this.planePivot.add(this.laserSweepMesh);

    // Scene hierarchy
    this.crystalStage.position.set(0, CRYSTAL_CENTER_Y, 0);
    this.splitGroup.add(this.posHalfGroup, this.negHalfGroup, this.crossSectionGroup);
    this.splitGroup.visible = false;
    this.crystalStage.add(
      this.intactGroup,
      this.innerPreviewGroup,
      this.splitGroup,
      this.previewLoopGroup,
      this.planePivot,
    );
    this.scene.add(this.crystalStage);

    // Spark particles
    const sparkCount = 90;
    this.sparkPositions = new Float32Array(sparkCount * 3);
    this.sparkVelocities = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: new THREE.Color('#7dd3fc'),
      size: 0.09,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    this.sparkPoints.visible = false;
    this.crystalStage.add(this.sparkPoints);

    this.resize(window.innerWidth, window.innerHeight);
  }

  private buildStudioEnvironment(): void {
    // Gradient sky dome
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#070b15') },
        uHorizon: { value: new THREE.Color('#13213c') },
        uGround: { value: new THREE.Color('#050810') },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(mat3(modelMatrix) * position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 1e-4), 0.55))
            : mix(uHorizon, uGround, pow(max(-h, 1e-4), 0.45));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), skyMat));

    // Balanced 3-point studio lighting (keeps dark studio readable & crisp)
    const hemi = new THREE.HemisphereLight(0x88b4ff, 0x162238, 1.25);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.4);
    keyLight.position.set(5.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-6.0, 4.5, -5.5);
    this.scene.add(rimLight);

    // Subtle holographic studio grid floor
    const floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uGridColor: { value: new THREE.Color('#1e3a5f') },
        uBaseColor: { value: new THREE.Color('#080d1a') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uGridColor;
        uniform vec3 uBaseColor;
        varying vec3 vWorldPos;
        void main() {
          vec2 coord = vWorldPos.xz * 1.0;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), 0.001);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float dist = length(vWorldPos.xz);
          float fade = 1.0 - smoothstep(4.0, 18.0, dist);
          float ringGlow = exp(-abs(dist - 2.65) * 4.5) * 0.45;
          vec3 col = mix(uBaseColor, uGridColor, line * 0.65 * fade) + vec3(0.08, 0.55, 0.75) * ringGlow;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  public async loadModelsAndWarmup(): Promise<void> {
    const loader = new GLTFLoader();
    const [plinthGltf, gantryGltf] = await Promise.all([
      loader.loadAsync('assets/models/studio_plinth.glb'),
      loader.loadAsync('assets/models/laser_gantry.glb'),
    ]);

    const plinth = plinthGltf.scene;
    plinth.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    // Ground plinth cleanly at y = 0
    const box = new THREE.Box3().setFromObject(plinth);
    plinth.position.y = -box.min.y;
    this.scene.add(plinth);

    const gantry = gantryGltf.scene;
    gantry.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    this.planePivot.add(gantry);

    // Load initial demo crystal so title screen looks rich immediately
    this.loadCrystalLayer(
      {
        solid: 'hexagonal_prism',
        color: '#22d3ee',
        emissive: '#0891b2',
        scale: 1.0,
        targetShape: 'hexagon',
        targetPlane: { pitch: 0, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: '',
        mathFact: '',
      },
      null,
    );

    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
    });
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineSegments) {
        child.geometry.dispose();
      }
    }
  }

  public loadCrystalLayer(layer: CrystalLayerSpec, nextInnerLayer: CrystalLayerSpec | null): void {
    this.activeBasePoly = createSolidPolyhedron(layer.solid, layer.scale);
    this.isWarping = Boolean(layer.warping);
    this.currentWarpTime = 0;
    this.currentWarpMatrix.identity();

    this.crystalMat.color.set(layer.color);
    this.crystalMat.emissive.set(layer.emissive);
    this.crystalEdgeMat.color.set(layer.color).lerp(new THREE.Color('#ffffff'), 0.55);

    this.clearGroup(this.intactGroup);
    this.clearGroup(this.innerPreviewGroup);
    this.clearGroup(this.posHalfGroup);
    this.clearGroup(this.negHalfGroup);
    this.clearGroup(this.crossSectionGroup);

    const { meshGeo, edgeGeo } = buildPolyhedronMeshes(this.activeBasePoly);
    const mesh = new THREE.Mesh(meshGeo, this.crystalMat);
    const edges = new THREE.LineSegments(edgeGeo, this.crystalEdgeMat);
    this.intactGroup.add(mesh, edges);
    this.intactGroup.visible = true;
    this.intactGroup.rotation.set(0, 0, 0);
    this.intactGroup.scale.set(1, 1, 1);

    // If this is a multi-layer geode, render a subtle glowing inner core preview inside the outer shell
    if (nextInnerLayer) {
      const innerPoly = createSolidPolyhedron(nextInnerLayer.solid, nextInnerLayer.scale * 0.56);
      const innerBuilt = buildPolyhedronMeshes(innerPoly);
      this.innerCoreMat.color.set(nextInnerLayer.color);
      this.innerCoreMat.emissive.set(nextInnerLayer.emissive);
      this.innerPreviewGroup.add(new THREE.Mesh(innerBuilt.meshGeo, this.innerCoreMat));
      this.innerPreviewGroup.visible = true;
    } else {
      this.innerPreviewGroup.visible = false;
    }

    this.splitGroup.visible = false;
    this.previewLoopGroup.visible = true;
    this.planePivot.visible = true;
    this.splitProgress = 0;
    this.targetSplitProgress = 0;
    this.sweepProgress = -1;
    this.laserSweepMesh.visible = false;
  }

  public getActivePolyhedron(): Polyhedron {
    if (!this.isWarping) return this.activeBasePoly;
    return transformPolyhedron(this.activeBasePoly, this.currentWarpMatrix);
  }

  public updatePlaneVisual(
    cfg: PlaneConfig,
    alignmentRatio: number,
    inPrecisionZone: boolean,
    showLiveTrace: boolean,
  ): SliceResult {
    const { normal, offset, quaternion } = planeConfigToNormalOffset(cfg);
    this.planePivot.quaternion.copy(quaternion);
    this.planePivot.position.copy(normal).multiplyScalar(offset);

    // Shift laser plane color from cyan -> vivid gold-emerald as player locks alignment
    const baseCol = new THREE.Color('#22d3ee');
    const lockCol = new THREE.Color('#34d399');
    const perfCol = new THREE.Color('#facc15');
    const col = inPrecisionZone
      ? perfCol
      : baseCol.clone().lerp(lockCol, Math.max(0, (alignmentRatio - 0.5) * 2));
    this.laserPlaneMat.uniforms.uColor.value.copy(col);
    this.laserPlaneMat.uniforms.uAlignment.value = alignmentRatio;

    const poly = this.getActivePolyhedron();
    const res = slicePolyhedron(poly, cfg);

    this.clearGroup(this.previewLoopGroup);
    if (showLiveTrace && res.hasIntersection && res.crossSection) {
      const { borderGeo } = buildCrossSectionGeometry(res.crossSection);
      this.previewTraceMat.color.copy(col);
      this.previewTraceMat.opacity = inPrecisionZone ? 1.0 : 0.72;
      const loop = new THREE.LineLoop(borderGeo, this.previewTraceMat);
      this.previewLoopGroup.add(loop);
    }

    return res;
  }

  public triggerSliceVisual(sliceResult: SliceResult, isMatch: boolean): void {
    if (!sliceResult.hasIntersection || !sliceResult.crossSection) return;

    this.splitNormal.copy(sliceResult.crossSection.normal).normalize();
    this.clearGroup(this.posHalfGroup);
    this.clearGroup(this.negHalfGroup);
    this.clearGroup(this.crossSectionGroup);

    const posBuilt = buildPolyhedronMeshes(sliceResult.positive);
    this.posHalfGroup.add(
      new THREE.Mesh(posBuilt.meshGeo, this.crystalMat),
      new THREE.LineSegments(posBuilt.edgeGeo, this.crystalEdgeMat),
    );

    const negBuilt = buildPolyhedronMeshes(sliceResult.negative);
    this.negHalfGroup.add(
      new THREE.Mesh(negBuilt.meshGeo, this.crystalMat),
      new THREE.LineSegments(negBuilt.edgeGeo, this.crystalEdgeMat),
    );

    const csBuilt = buildCrossSectionGeometry(sliceResult.crossSection);
    this.crossFillMat.color.set(isMatch ? '#34d399' : '#f472b6');
    this.crossBorderMat.color.set('#ffffff');
    this.crossSectionGroup.add(
      new THREE.Mesh(csBuilt.fillGeo, this.crossFillMat),
      new THREE.LineLoop(csBuilt.borderGeo, this.crossBorderMat),
    );

    this.intactGroup.visible = false;
    this.innerPreviewGroup.visible = false;
    this.previewLoopGroup.visible = false;
    this.splitGroup.visible = true;
    this.posHalfGroup.position.set(0, 0, 0);
    this.negHalfGroup.position.set(0, 0, 0);

    // Kick off dramatic laser sweep & spark burst
    this.sweepProgress = 0;
    this.laserSweepMesh.visible = true;
    this.targetSplitProgress = 1;
    this.splitProgress = 0;

    // Emit sparks along cross-section vertices
    const pts = sliceResult.crossSection.vertices3D;
    const count = this.sparkPositions.length / 3;
    for (let i = 0; i < count; i++) {
      const p = pts[i % pts.length];
      this.sparkPositions[i * 3] = p.x;
      this.sparkPositions[i * 3 + 1] = p.y;
      this.sparkPositions[i * 3 + 2] = p.z;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 1.4 + Math.random() * 2.2;
      this.sparkVelocities[i * 3] = Math.cos(angle) * speed;
      this.sparkVelocities[i * 3 + 1] = (Math.random() - 0.3) * speed;
      this.sparkVelocities[i * 3 + 2] = Math.sin(angle) * speed;
    }
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    this.sparkLife = 1.0;
    this.sparkPoints.visible = true;
  }

  public setTitleMode(isTitle: boolean): void {
    this.autoRotateTitle = isTitle;
    this.planePivot.visible = !isTitle;
  }

  public orbitBy(dx: number, dy: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta -= dx;
    sph.phi = THREE.MathUtils.clamp(sph.phi - dy, this.controls.minPolarAngle, this.controls.maxPolarAngle);
    offset.setFromSpherical(sph);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  public update(dt: number): void {
    if (this.disposed) return;
    this.elapsedTime += dt;
    this.laserPlaneMat.uniforms.uTime.value = this.elapsedTime;

    if (this.autoRotateTitle) {
      this.orbitBy(dt * 0.28, 0);
      this.intactGroup.rotation.y += dt * 0.22;
    } else if (this.isWarping && this.intactGroup.visible) {
      // Gentle shifting/warping inner core motion
      this.currentWarpTime += dt;
      const rotY = Math.sin(this.currentWarpTime * 0.75) * 0.36;
      const pulse = 1.0 + Math.sin(this.currentWarpTime * 1.9) * 0.045;
      this.intactGroup.rotation.set(0, rotY, 0);
      this.intactGroup.scale.set(pulse, 1.0, pulse);
      this.currentWarpMatrix.compose(
        new THREE.Vector3(0, 0, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
        new THREE.Vector3(pulse, 1.0, pulse),
      );
    }

    if (this.innerPreviewGroup.visible) {
      this.innerPreviewGroup.rotation.y += dt * 0.85;
    }

    // Laser sweep animation
    if (this.sweepProgress >= 0) {
      this.sweepProgress += dt * 3.6;
      if (this.sweepProgress <= 1.0) {
        const zPos = THREE.MathUtils.lerp(-1.9, 1.9, this.sweepProgress);
        this.laserSweepMesh.position.set(0, 0, zPos);
        this.laserSweepMat.opacity = Math.sin(this.sweepProgress * Math.PI) * 1.0;
      } else {
        this.sweepProgress = -1;
        this.laserSweepMesh.visible = false;
        this.laserSweepMat.opacity = 0;
      }
    }

    // Physical crystal splitting animation
    if (this.splitGroup.visible) {
      this.splitProgress = THREE.MathUtils.lerp(
        this.splitProgress,
        this.targetSplitProgress,
        Math.min(1, dt * 6.5),
      );
      const sep = this.splitProgress * 0.56;
      this.posHalfGroup.position.copy(this.splitNormal).multiplyScalar(sep);
      this.negHalfGroup.position.copy(this.splitNormal).multiplyScalar(-sep);
      this.crossFillMat.opacity = 0.68 + 0.16 * Math.sin(this.elapsedTime * 4.5);
    }

    // Spark particles update
    if (this.sparkLife > 0) {
      this.sparkLife = Math.max(0, this.sparkLife - dt * 1.45);
      const posAttr = this.sparkPoints.geometry.attributes.position as THREE.BufferAttribute;
      const count = posAttr.count;
      for (let i = 0; i < count; i++) {
        this.sparkPositions[i * 3] += this.sparkVelocities[i * 3] * dt;
        this.sparkPositions[i * 3 + 1] += this.sparkVelocities[i * 3 + 1] * dt;
        this.sparkPositions[i * 3 + 2] += this.sparkVelocities[i * 3 + 2] * dt;
        this.sparkVelocities[i * 3 + 1] -= 2.2 * dt;
      }
      posAttr.needsUpdate = true;
      (this.sparkPoints.material as THREE.PointsMaterial).opacity = this.sparkLife;
      if (this.sparkLife <= 0) {
        this.sparkPoints.visible = false;
      }
    }

    this.controls.update();
  }

  public render(): void {
    if (this.disposed) return;
    this.composer.render();
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    // Pull camera slightly back on narrow/portrait viewports so crystal stays centered cleanly
    this.camera.fov = w / h < 1.0 ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }

  public dispose(): void {
    this.disposed = true;
    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
