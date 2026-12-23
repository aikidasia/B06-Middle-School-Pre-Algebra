import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import type { OrderSpec } from './types';
import { GlassVessel3D, createVesselSharedMaterials, type VesselSharedMaterials } from './vessels';
import { warmupShaders } from './shaderWarmup';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const WORKBENCH_TOP_Y = 1.0;

/** Interpolate crucible heat hue: 0 (cherry red) -> 0.45 (bright orange) -> 0.78 (molten gold) -> 1.0 (white-hot) */
export function sampleHeatColor(heat: number, out = new THREE.Color()): THREE.Color {
  const h = Math.max(0, Math.min(1, heat));
  const c0 = new THREE.Color('#c81d25'); // Cherry red
  const c1 = new THREE.Color('#ff6614'); // Bright orange
  const c2 = new THREE.Color('#ffc442'); // Molten amber-gold
  const c3 = new THREE.Color('#fff6e0'); // White-hot

  if (h < 0.4) {
    return out.copy(c0).lerp(c1, h / 0.4);
  } else if (h < 0.78) {
    return out.copy(c1).lerp(c2, (h - 0.4) / 0.38);
  }
  return out.copy(c2).lerp(c3, (h - 0.78) / 0.22);
}

interface Particle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

interface FloorPuddle {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  targetScale: number;
  scale: number;
  cooling: number;
}

export class FoundryScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly composer: EffectComposer;
  readonly bloomPass: UnrealBloomPass;

  private sharedVesselMats: VesselSharedMaterials;
  private vessels: GlassVessel3D[] = [];
  private vesselRoot = new THREE.Group();

  // Hero 3D models
  private kilnGroup = new THREE.Group();
  private workbenchGroup = new THREE.Group();
  private cruciblePivot = new THREE.Group();
  private crucibleMoltenMat: THREE.MeshStandardMaterial | null = null;
  private crucibleClayMat: THREE.MeshStandardMaterial | null = null;

  // Lights (constant count for zero shader recompiles)
  private kilnLight!: THREE.PointLight;
  private crucibleLight!: THREE.PointLight;
  private accentLight!: THREE.PointLight;

  // Molten pouring stream
  private streamMesh!: THREE.Mesh;
  private streamMat!: THREE.ShaderMaterial;
  private streamActive = false;

  // Overflow puddles on workshop floor
  private puddles: FloorPuddle[] = [];
  private puddleGroup = new THREE.Group();

  // Particle system (ambient embers, pour sparks, studio bell shimmer)
  private readonly maxParticles = 220;
  private particles: Particle[] = [];
  private particleGeo!: THREE.BufferGeometry;
  private particlePoints!: THREE.Points;
  private particlePosAttr!: THREE.BufferAttribute;
  private particleColAttr!: THREE.BufferAttribute;

  // Crucible motion state
  private cruciblePos = new THREE.Vector3(-4.2, 3.25, -0.35);
  private crucibleTargetPos = new THREE.Vector3(-4.2, 3.25, -0.35);
  private crucibleTilt = 0;
  private crucibleTargetTilt = 0;

  // Camera framing
  private baseCamPos = new THREE.Vector3(0, 7.6, 11.4);
  private camLookTarget = new THREE.Vector3(0, 1.85, -0.4);
  private shakeTime = 0;
  private shakeIntensity = 0;
  private elapsed = 0;
  private heat = 0.45;
  private loadedTextures: THREE.Texture[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#16141a');
    this.scene.fog = new THREE.FogExp2('#16141a', 0.032);

    this.camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.2, 60);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.camLookTarget);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, window.innerWidth / 2), Math.max(1, window.innerHeight / 2)),
      0.32,
      0.42,
      0.88
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.sharedVesselMats = createVesselSharedMaterials();
    this.scene.add(this.vesselRoot);
    this.scene.add(this.puddleGroup);

    this.setupLights();
    this.setupEnvironment();
    this.setupPourStream();
    this.setupParticles();
    this.handleResize();
  }

  private setupLights(): void {
    // Warm-cool artisan studio fill so dark charcoal slate stays richly readable
    const hemi = new THREE.HemisphereLight('#ffe6c4', '#2a3044', 1.35);
    this.scene.add(hemi);

    // Primary studio key light casting crisp grounded shadows
    const key = new THREE.DirectionalLight('#fff0d8', 2.2);
    key.position.set(6.5, 11.5, 8.0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    // Cool glass-rim counter fill from left-rear so glass silhouettes pop cleanly
    const rim = new THREE.DirectionalLight('#7cc8e0', 0.85);
    rim.position.set(-7.5, 6.0, -5.0);
    this.scene.add(rim);

    // Glowing kiln hearth light
    this.kilnLight = new THREE.PointLight('#ff6a1c', 14.0, 14, 1.8);
    this.kilnLight.position.set(0, 1.9, -2.9);
    this.scene.add(this.kilnLight);

    // Dynamic crucible glow light
    this.crucibleLight = new THREE.PointLight('#ff9a2e', 7.5, 9, 1.8);
    this.crucibleLight.position.copy(this.cruciblePos);
    this.scene.add(this.crucibleLight);

    // Celebratory / accent light over active vessel (stays visible, intensity modulated)
    this.accentLight = new THREE.PointLight('#ffd97a', 0.0, 8, 1.8);
    this.accentLight.position.set(0, 2.5, 0);
    this.scene.add(this.accentLight);
  }

  private setupEnvironment(): void {
    const texLoader = new THREE.TextureLoader();

    // Dark-slate charcoal workshop floor with tileable texture
    const floorTex = texLoader.load('assets/textures/slate_floor.jpg');
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(6, 6);
    this.loadedTextures.push(floorTex);

    const floorGeo = new THREE.PlaneGeometry(34, 34);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle back studio masonry wall to frame the kiln
    const wallTex = texLoader.load('assets/textures/kiln_brick.jpg');
    wallTex.colorSpace = THREE.SRGBColorSpace;
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.wrapT = THREE.RepeatWrapping;
    wallTex.repeat.set(5, 2);
    this.loadedTextures.push(wallTex);

    const wallGeo = new THREE.PlaneGeometry(26, 10);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      color: new THREE.Color('#6a5d58'),
      roughness: 0.9,
      metalness: 0.04,
    });
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 4.8, -6.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Overhead iron crane rail supporting the gliding crucible
    const railMat = new THREE.MeshStandardMaterial({
      color: '#222026',
      roughness: 0.42,
      metalness: 0.85,
    });
    const railGeo = new THREE.BoxGeometry(10.8, 0.14, 0.18);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, 4.85, -0.35);
    this.scene.add(rail);

    // Subtle glowing hearth ember bed on floor in front of kiln
    const hearthGlowGeo = new THREE.CircleGeometry(2.6, 32);
    hearthGlowGeo.rotateX(-Math.PI / 2);
    const hearthGlowMat = new THREE.MeshBasicMaterial({
      color: '#ff6e1f',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const hearthGlow = new THREE.Mesh(hearthGlowGeo, hearthGlowMat);
    hearthGlow.position.set(0, 0.015, -3.1);
    this.scene.add(hearthGlow);
  }

  private setupPourStream(): void {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 3.2, 0),
      new THREE.Vector3(0.25, 2.5, 0),
      new THREE.Vector3(0.4, 1.2, 0)
    );
    const geo = new THREE.TubeGeometry(curve, 20, 0.055, 10, false);
    this.streamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ffae34') },
        uHot: { value: new THREE.Color('#fff1c2') },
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
        uniform vec3 uHot;
        varying vec2 vUv;
        void main() {
          float flow = 0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * 18.0);
          vec3 col = mix(uColor, uHot, 0.45 + 0.45 * flow) * 1.45;
          gl_FragColor = vec4(col, 0.94);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.streamMesh = new THREE.Mesh(geo, this.streamMat);
    this.streamMesh.visible = false;
    this.streamMesh.renderOrder = 5;
    this.scene.add(this.streamMesh);
  }

  private setupParticles(): void {
    const positions = new Float32Array(this.maxParticles * 3);
    const colors = new Float32Array(this.maxParticles * 3);
    for (let i = 0; i < this.maxParticles; i++) {
      positions[i * 3 + 1] = -999; // hidden below floor
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 0.7;
      colors[i * 3 + 2] = 0.2;
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particlePosAttr = new THREE.BufferAttribute(positions, 3);
    this.particleColAttr = new THREE.BufferAttribute(colors, 3);
    this.particleGeo.setAttribute('position', this.particlePosAttr);
    this.particleGeo.setAttribute('color', this.particleColAttr);

    const mat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, mat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  async loadAssetsAndWarmup(): Promise<void> {
    const loader = new GLTFLoader();

    const [kilnGltf, benchGltf, crucibleGltf] = await Promise.all([
      loader.loadAsync('assets/models/kiln.glb'),
      loader.loadAsync('assets/models/workbench.glb'),
      loader.loadAsync('assets/models/crucible.glb'),
    ]);

    // 1. Kiln in background-left behind crucible resting station so vessels pop cleanly against dark brick
    kilnGltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mat = obj.material as THREE.MeshStandardMaterial;
        if (mat && mat.name === 'KilnEmbers') {
          mat.color.set('#ff5514');
          mat.emissive.set('#ff5a16');
          mat.emissiveIntensity = 1.65;
        }
      }
    });
    kilnGltf.scene.rotation.y = Math.PI + 0.16;
    kilnGltf.scene.scale.setScalar(1.06);
    this.kilnGroup.add(kilnGltf.scene);
    this.kilnGroup.position.set(-2.65, 0, -4.7);
    this.scene.add(this.kilnGroup);
    this.kilnLight.position.set(-2.35, 1.9, -3.1);

    // 2. Artisan Workbench in foreground-center
    benchGltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.workbenchGroup.add(benchGltf.scene);
    this.workbenchGroup.position.set(0, 0, 0);
    this.scene.add(this.workbenchGroup);

    // 3. Tilting Crucible mounted on a suspension pivot
    crucibleGltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name === 'MoltenPool') {
          this.crucibleMoltenMat = obj.material as THREE.MeshStandardMaterial;
        } else if (obj.name === 'CrucibleBody' || obj.name === 'CrucibleRim' || obj.name === 'CrucibleSpout') {
          this.crucibleClayMat = obj.material as THREE.MeshStandardMaterial;
        }
      }
    });
    // Offset crucible inside pivot so trunnion center (y = 0.56) is at the tilt origin
    crucibleGltf.scene.position.set(0, -0.56, 0);
    this.cruciblePivot.add(crucibleGltf.scene);
    this.cruciblePivot.position.copy(this.cruciblePos);
    this.scene.add(this.cruciblePivot);

    this.applyHeatVisuals();

    // Warm up all WebGL2 shaders + EffectComposer passes asynchronously
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
      textures: this.loadedTextures,
    });
  }

  buildOrderVessels(order: OrderSpec): GlassVessel3D[] {
    for (const v of this.vessels) {
      this.vesselRoot.remove(v.group);
      v.dispose();
    }
    this.vessels = [];

    // Compute a consistent scale factor across this order's candidates so relative sizes are accurate & readable
    const maxR = Math.max(...order.candidates.map((c) => c.radius));
    const maxH = Math.max(
      ...order.candidates.map((c) => (c.shape === 'sphere' ? c.radius * 2 : c.height))
    );
    const scaleByR = 0.72 / Math.max(1, maxR);
    const scaleByH = 1.95 / Math.max(1, maxH);
    const scaleFactor = Math.min(scaleByR, scaleByH);

    const count = order.candidates.length;
    const span = count <= 3 ? 5.0 : 6.6;

    order.candidates.forEach((spec, idx) => {
      const vessel = new GlassVessel3D(
        spec,
        idx,
        scaleFactor,
        order.targetFillRatio,
        this.sharedVesselMats
      );
      const t = count === 1 ? 0.5 : idx / (count - 1);
      const x = -span * 0.5 + t * span;
      vessel.group.position.set(x, WORKBENCH_TOP_Y, 0.15);
      this.vesselRoot.add(vessel.group);
      this.vessels.push(vessel);
    });

    this.returnCrucibleHome();
    return this.vessels;
  }

  getVessels(): GlassVessel3D[] {
    return this.vessels;
  }

  getHitMeshes(): THREE.Object3D[] {
    return this.vessels.map((v) => v.hitMesh);
  }

  setHeat(heat: number): void {
    this.heat = Math.max(0, Math.min(1, heat));
    this.applyHeatVisuals();
  }

  private applyHeatVisuals(): void {
    const col = sampleHeatColor(this.heat);
    if (this.crucibleMoltenMat) {
      this.crucibleMoltenMat.color.copy(col);
      this.crucibleMoltenMat.emissive.copy(col);
      this.crucibleMoltenMat.emissiveIntensity = 1.4 + this.heat * 1.9;
    }
    if (this.crucibleClayMat) {
      this.crucibleClayMat.emissive.copy(col);
      this.crucibleClayMat.emissiveIntensity = 0.08 + this.heat * 0.32;
    }
    this.crucibleLight.color.copy(col);
    this.crucibleLight.intensity = 5.5 + this.heat * 6.5;
  }

  returnCrucibleHome(): void {
    this.crucibleTargetPos.set(-4.0, 3.55, -0.1);
    this.crucibleTargetTilt = 0;
    this.setStreamActive(false);
  }

  moveCrucibleToVessel(vessel: GlassVessel3D): void {
    const mouth = vessel.getWorldMouthPosition();
    // Position spout (+X side of crucible) right above the vessel mouth
    this.crucibleTargetPos.set(mouth.x - 0.85, mouth.y + 0.95, mouth.z);
    this.crucibleTargetTilt = 0;
  }

  setCrucibleTilt(radians: number): void {
    this.crucibleTargetTilt = radians;
  }

  setStreamActive(active: boolean, vessel?: GlassVessel3D): void {
    this.streamActive = active;
    this.streamMesh.visible = active;
    if (active && vessel) {
      const spoutLocal = new THREE.Vector3(0.76, 0.28, 0);
      const start = this.cruciblePivot.localToWorld(spoutLocal);
      const mouth = vessel.getWorldMouthPosition();
      const end = new THREE.Vector3(mouth.x, Math.max(WORKBENCH_TOP_Y + 0.25, mouth.y - 0.15), mouth.z);
      const mid = new THREE.Vector3(
        (start.x + end.x) * 0.5 + 0.12,
        start.y - 0.18,
        (start.z + end.z) * 0.5
      );
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      this.streamMesh.geometry.dispose();
      this.streamMesh.geometry = new THREE.TubeGeometry(curve, 18, 0.052, 8, false);
    }
  }

  /** Spawn a glowing molten glaze puddle on the workshop floor beneath an overflowing vessel */
  spawnOverflowPuddle(vessel: GlassVessel3D): void {
    const worldPos = new THREE.Vector3();
    vessel.group.getWorldPosition(worldPos);

    const puddleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCooling: { value: 0 },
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
        uniform float uCooling;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float angle = atan(p.y, p.x);
          float wobble = 0.12 * sin(angle * 4.0 + 1.2) + 0.08 * cos(angle * 7.0 - 0.8);
          float r = length(p) + wobble;
          float mask = 1.0 - smoothstep(0.58, 0.96, r);
          if (mask < 0.02) discard;

          float core = 1.0 - smoothstep(0.0, 0.65, r);
          float shimmer = 0.5 + 0.5 * sin(r * 10.0 - uTime * 2.8);
          vec3 hotCol = mix(vec3(0.95, 0.34, 0.06), vec3(1.55, 0.92, 0.22), core * 0.7 + shimmer * 0.3);
          vec3 coolCol = vec3(0.45, 0.16, 0.06);
          vec3 col = mix(hotCol, coolCol, uCooling * 0.55);
          gl_FragColor = vec4(col, mask * 0.88);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const geo = new THREE.PlaneGeometry(2.1, 1.75);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, puddleMat);
    const jitterX = (Math.random() - 0.5) * 0.45;
    mesh.position.set(worldPos.x + jitterX, 0.02 + this.puddles.length * 0.002, 1.95 + Math.random() * 0.55);
    mesh.scale.setScalar(0.15);
    this.puddleGroup.add(mesh);

    this.puddles.push({
      mesh,
      mat: puddleMat,
      targetScale: 0.95 + Math.random() * 0.35,
      scale: 0.15,
      cooling: 0,
    });

    // Keep max 6 puddles on floor
    if (this.puddles.length > 6) {
      const oldest = this.puddles.shift()!;
      this.puddleGroup.remove(oldest.mesh);
      oldest.mesh.geometry.dispose();
      oldest.mat.dispose();
    }

    this.triggerShake(0.28, 0.14);
    this.spawnBurst(new THREE.Vector3(worldPos.x, WORKBENCH_TOP_Y + vessel.visualHeight, worldPos.z), 34, '#ff5e24', 2.4);
  }

  clearPuddles(): void {
    for (const p of this.puddles) {
      this.puddleGroup.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mat.dispose();
    }
    this.puddles = [];
  }

  spawnCelebrationBurst(vessel: GlassVessel3D): void {
    const pos = vessel.getWorldMouthPosition();
    this.spawnBurst(pos, 52, '#ffe07d', 3.2);
    this.accentLight.position.set(pos.x, pos.y + 0.6, pos.z + 0.5);
    this.accentLight.color.set('#ffd97a');
    this.accentLight.intensity = 14.0;
  }

  spawnPourSparks(vessel: GlassVessel3D): void {
    const pos = vessel.getWorldMouthPosition();
    this.spawnBurst(pos, 2, '#ffbe4d', 1.4);
  }

  private spawnBurst(origin: THREE.Vector3, count: number, hexColor: string, speed: number): void {
    const baseCol = new THREE.Color(hexColor);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        pos: origin.clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.25)
        ),
        vel: new THREE.Vector3(Math.cos(angle) * spd, 0.9 + Math.random() * speed * 0.9, Math.sin(angle) * spd),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.75,
        size: 0.14,
        color: baseCol.clone().offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.15),
      });
    }
  }

  triggerShake(duration: number, intensity: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  isCrucibleAtTarget(): boolean {
    return this.cruciblePos.distanceTo(this.crucibleTargetPos) < 0.08;
  }

  getCruciblePosition(): THREE.Vector3 {
    return this.cruciblePos;
  }

  update(dt: number, activeVessel?: GlassVessel3D): void {
    this.elapsed += dt;

    // Subtle kiln fire flicker
    this.kilnLight.intensity = 13.5 + Math.sin(this.elapsed * 7.3) * 1.6 + Math.cos(this.elapsed * 13.1) * 0.8;

    // Fade celebratory accent light smoothly
    if (this.accentLight.intensity > 0.01) {
      this.accentLight.intensity = Math.max(0, this.accentLight.intensity - dt * 11.0);
    }

    // Smooth crucible travel & tilt
    const moveLerp = 1 - Math.exp(-7.5 * dt);
    this.cruciblePos.lerp(this.crucibleTargetPos, moveLerp);
    this.crucibleTilt += (this.crucibleTargetTilt - this.crucibleTilt) * (1 - Math.exp(-8.5 * dt));

    this.cruciblePivot.position.copy(this.cruciblePos);
    // Gentle floating hover bob when idle
    if (Math.abs(this.crucibleTargetTilt) < 0.05) {
      this.cruciblePivot.position.y += Math.sin(this.elapsed * 2.2) * 0.035;
    }
    this.cruciblePivot.rotation.z = -this.crucibleTilt;
    this.crucibleLight.position.copy(this.cruciblePivot.position).add(new THREE.Vector3(0, 0.35, 0.3));

    // Update stream shader & geometry if pouring
    if (this.streamActive && activeVessel) {
      this.streamMat.uniforms.uTime.value = this.elapsed;
      this.setStreamActive(true, activeVessel);
    }

    // Update vessels
    for (const v of this.vessels) {
      v.update(dt, this.elapsed, this.heat);
    }

    // Update floor puddles
    for (const p of this.puddles) {
      p.scale += (p.targetScale - p.scale) * (1 - Math.exp(-4.5 * dt));
      p.mesh.scale.set(p.scale, 1, p.scale);
      p.cooling = Math.min(1, p.cooling + dt * 0.08);
      p.mat.uniforms.uTime.value = this.elapsed;
      p.mat.uniforms.uCooling.value = p.cooling;
    }

    // Ambient kiln embers
    if (Math.random() < dt * 7.5 && this.particles.length < this.maxParticles - 40) {
      this.particles.push({
        pos: new THREE.Vector3(-2.55 + (Math.random() - 0.5) * 1.4, 1.3 + Math.random() * 0.4, -3.5),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.65 + Math.random() * 0.55, 0.25 + Math.random() * 0.35),
        life: 0,
        maxLife: 1.6 + Math.random() * 1.4,
        size: 0.1,
        color: new THREE.Color('#ff8c32'),
      });
    }

    // Step particles
    const posArr = this.particlePosAttr.array as Float32Array;
    const colArr = this.particleColAttr.array as Float32Array;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 2.4 * dt;
      p.pos.addScaledVector(p.vel, dt);
    }

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (p) {
        const fade = 1 - p.life / p.maxLife;
        posArr[i * 3] = p.pos.x;
        posArr[i * 3 + 1] = p.pos.y;
        posArr[i * 3 + 2] = p.pos.z;
        colArr[i * 3] = p.color.r * fade;
        colArr[i * 3 + 1] = p.color.g * fade;
        colArr[i * 3 + 2] = p.color.b * fade;
      } else {
        posArr[i * 3 + 1] = -999;
      }
    }
    this.particlePosAttr.needsUpdate = true;
    this.particleColAttr.needsUpdate = true;

    // Gentle isometric camera breathing + impact shake
    const camPos = this.baseCamPos.clone();
    camPos.x += Math.sin(this.elapsed * 0.35) * 0.18;
    camPos.y += Math.cos(this.elapsed * 0.28) * 0.08;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const s = this.shakeIntensity * (this.shakeTime / 0.28);
      camPos.x += (Math.random() - 0.5) * s;
      camPos.y += (Math.random() - 0.5) * s;
    }
    this.camera.position.copy(camPos);
    this.camera.lookAt(this.camLookTarget);
  }

  render(): void {
    this.composer.render();
  }

  handleResize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;

    // Adjust isometric framing smoothly for narrow/portrait viewports so all 4 vessels stay framed
    if (aspect < 1.0) {
      this.camera.fov = 46;
      this.baseCamPos.set(0, 9.2, 13.8);
    } else if (aspect < 1.35) {
      this.camera.fov = 38;
      this.baseCamPos.set(0, 8.0, 12.2);
    } else {
      this.camera.fov = 34;
      this.baseCamPos.set(0, 7.6, 11.4);
    }

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
  }

  dispose(): void {
    for (const v of this.vessels) v.dispose();
    this.clearPuddles();
    this.renderer.dispose();
  }
}
