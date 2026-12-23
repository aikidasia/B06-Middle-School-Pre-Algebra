import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  getPillarPolygon,
  getPolygonCentroid,
  getPrismPolygon,
  isPlacementValid,
  pointInPolygon,
} from '../math/geometry';
import type {
  CompositeMetrics,
  ExhibitLevel,
  PlacedPrism,
  PrismModuleSpec,
  RotationDeg,
  Vec2,
  WeldedSeam,
} from '../types';

export interface ProjectedLabel {
  id: string;
  kind: 'prism' | 'seam' | 'pillar';
  text: string;
  subtext?: string;
  x: number;
  y: number;
  visible: boolean;
  highlight?: boolean;
}

interface SwimmingFish {
  group: THREE.Group;
  body: THREE.Object3D;
  prismIndex: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  target: THREE.Vector3;
  speed: number;
  phase: number;
  baseScale: number;
}

interface PrismVisual {
  id: string;
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  wireMesh: THREE.LineSegments;
  frameLines: THREE.LineSegments;
  waterMesh: THREE.Mesh;
  waterTopMesh: THREE.Mesh;
  waterMat: THREE.ShaderMaterial;
  waterTopMat: THREE.ShaderMaterial;
  height: number;
  poly: Vec2[];
  centroid: Vec2;
}

export interface SceneCallbacks {
  onGridHover: (gx: number, gz: number, valid: boolean, reason: string) => void;
  onGridClick: (gx: number, gz: number) => void;
  onPrismClick: (moduleId: string | null) => void;
  onPrismHover: (moduleId: string | null) => void;
}

export class AquariumScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;

  private canvas: HTMLCanvasElement;
  private callbacks: SceneCallbacks;

  // Groups
  private levelGroup = new THREE.Group();
  private placedGroup = new THREE.Group();
  private seamGroup = new THREE.Group();
  private ghostGroup = new THREE.Group();
  private reefGroup = new THREE.Group();

  // Textures & Models
  private floorTex: THREE.Texture | null = null;
  private pillarTex: THREE.Texture | null = null;
  private fishTemplates: THREE.Object3D[] = [];
  private coralTemplates: THREE.Object3D[] = [];

  // Shared materials
  private glassNormalMat: THREE.MeshPhysicalMaterial;
  private glassSelectedMat: THREE.MeshPhysicalMaterial;
  private glassXrayMat: THREE.MeshBasicMaterial;
  private frameNormalMat: THREE.LineBasicMaterial;
  private frameXrayMat: THREE.LineBasicMaterial;
  private seamNormalMat: THREE.ShaderMaterial;
  private seamXrayMat: THREE.ShaderMaterial;
  private ghostValidMat: THREE.MeshBasicMaterial;
  private ghostInvalidMat: THREE.MeshBasicMaterial;
  private ghostEdgeValidMat: THREE.LineBasicMaterial;
  private ghostEdgeInvalidMat: THREE.LineBasicMaterial;

  // State
  private currentLevel: ExhibitLevel | null = null;
  private placedPrisms: PlacedPrism[] = [];
  private currentSeams: WeldedSeam[] = [];
  private prismVisuals = new Map<string, PrismVisual>();
  private pillarMeshes: THREE.Mesh[] = [];
  private selectedPlacedId: string | null = null;
  private hoveredPlacedId: string | null = null;
  private xrayMode = false;

  // Placement ghost state
  private activeModule: PrismModuleSpec | null = null;
  private activeRot: RotationDeg = 0;
  private ghostPos: { gx: number; gz: number } | null = null;
  private ghostMesh: THREE.Mesh | null = null;
  private ghostEdges: THREE.LineSegments | null = null;

  // Water & Fish celebration
  private waterFillTarget = 0;
  private waterFillCurrent = 0;
  private fishes: SwimmingFish[] = [];
  private bubblePoints: THREE.Points | null = null;
  private bubbleData: Float32Array = new Float32Array(0);
  private elapsed = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pointerDownPos = { x: 0, y: 0 };
  private isPointerDown = false;
  private gridOffset = { x: 0, z: 0 };

  // Bound listeners
  private onResizeBound: () => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextLostBound: (e: Event) => void;

  constructor(canvas: HTMLCanvasElement, callbacks: SceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#0c2135', 26, 64);

    // Clean isometric-feeling low-FOV 3D perspective camera
    this.camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.2, 120);
    this.camera.position.set(14.5, 13.5, 14.5);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 30;
    this.controls.panSpeed = 0.7;
    this.controls.rotateSpeed = 0.75;
    this.controls.target.set(0, 1.0, 0);

    // Shared materials
    this.glassNormalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
      metalness: 0.05,
      reflectivity: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.glassSelectedMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.glassXrayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#0ea5e9'),
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.frameNormalMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#e0f2fe'),
      transparent: true,
      opacity: 0.88,
    });

    this.frameXrayMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.95,
    });

    this.seamNormalMat = this.createSeamShaderMaterial(false);
    this.seamXrayMat = this.createSeamShaderMaterial(true);

    this.ghostValidMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#34d399'),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.ghostInvalidMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#f43f5e'),
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.ghostEdgeValidMat = new THREE.LineBasicMaterial({ color: '#6ee7b7' });
    this.ghostEdgeInvalidMat = new THREE.LineBasicMaterial({ color: '#fda4af' });

    this.setupEnvironmentAndLights();
    this.scene.add(this.levelGroup);
    this.scene.add(this.placedGroup);
    this.scene.add(this.seamGroup);
    this.scene.add(this.ghostGroup);
    this.scene.add(this.reefGroup);

    this.onResizeBound = () => this.handleResize();
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onContextLostBound = (e) => {
      e.preventDefault();
    };

    window.addEventListener('resize', this.onResizeBound);
    canvas.addEventListener('pointermove', this.onPointerMoveBound);
    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    canvas.addEventListener('pointerup', this.onPointerUpBound);
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);

    this.handleResize();
  }

  private setupEnvironmentAndLights(): void {
    // Atmospheric Marine Museum Gradient Sky Dome
    const skyGeo = new THREE.SphereGeometry(58, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#091c30') },
        uHorizon: { value: new THREE.Color('#133955') },
        uGround: { value: new THREE.Color('#081523') },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(mat3(modelMatrix) * position);
          gl_Position = projectionMatrix * viewMatrix * wp;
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
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.frustumCulled = false;
    this.scene.add(sky);

    // 3-point balanced architectural gallery lighting
    const hemi = new THREE.HemisphereLight('#cfefff', '#1d354c', 1.35);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff7eb', 2.4);
    sun.position.set(11, 18, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 44;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.85);
    rim.position.set(-12, 8, -10);
    this.scene.add(rim);
  }

  private createSeamShaderMaterial(isXray: boolean): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(isXray ? '#ff4d2e' : '#f8fafc') },
        uColorB: { value: new THREE.Color(isXray ? '#f59e0b' : '#7dd3fc') },
        uOpacity: { value: isXray ? 0.82 : 0.24 },
        uIsXray: { value: isXray ? 1.0 : 0.0 },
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
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        uniform float uIsXray;
        varying vec2 vUv;
        void main() {
          float stripe = sin((vUv.x * 16.0 + vUv.y * 16.0) - uTime * 3.2) * 0.5 + 0.5;
          float border = step(0.93, max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0));
          float pulse = 0.82 + 0.18 * sin(uTime * 4.0);
          vec3 col = mix(uColorA, uColorB, stripe * 0.55 + border * 0.45);
          float alpha = uIsXray > 0.5
            ? (0.36 + stripe * 0.34 + border * 0.3) * uOpacity * pulse
            : (0.14 + border * 0.55) * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });
  }

  private createWaterMaterials(): { body: THREE.ShaderMaterial; top: THREE.ShaderMaterial } {
    const body = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.44 },
        uShallow: { value: new THREE.Color('#22d3ee') },
        uDeep: { value: new THREE.Color('#0284c7') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          float c1 = sin(vWorldPos.x * 3.8 + uTime * 2.1 + sin(vWorldPos.z * 3.1)) * 0.5 + 0.5;
          float c2 = cos(vWorldPos.z * 4.4 - uTime * 1.7 + vWorldPos.y * 2.5) * 0.5 + 0.5;
          float caustic = pow(c1 * c2, 2.2) * 0.45;
          vec3 col = mix(uDeep, uShallow, clamp(vWorldPos.y * 0.35 + caustic, 0.0, 1.0));
          col += vec3(0.55, 0.92, 1.0) * caustic;
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

    const top = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.62 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wp.y += sin(wp.x * 2.4 + uTime * 2.8) * 0.025 + cos(wp.z * 2.9 - uTime * 2.3) * 0.025;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec3 vWorldPos;
        void main() {
          float r1 = sin(vWorldPos.x * 4.2 + uTime * 2.4) * cos(vWorldPos.z * 4.2 - uTime * 2.0);
          float shimmer = smoothstep(0.35, 0.95, r1 * 0.5 + 0.5);
          vec3 base = vec3(0.14, 0.78, 0.95);
          vec3 foam = vec3(0.84, 0.98, 1.0);
          gl_FragColor = vec4(mix(base, foam, shimmer * 0.45), uOpacity);
        }
      `,
    });

    return { body, top };
  }

  async loadAssets(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();

    const loadTex = (url: string): Promise<THREE.Texture | null> =>
      new Promise((resolve) => {
        texLoader.load(
          url,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            resolve(t);
          },
          undefined,
          () => resolve(null),
        );
      });

    const loadGlb = (url: string): Promise<THREE.Group | null> =>
      new Promise((resolve) => {
        gltfLoader.load(
          url,
          (gltf) => resolve(gltf.scene),
          undefined,
          () => resolve(null),
        );
      });

    const [floorTex, pillarTex, fishScene, coralScene] = await Promise.all([
      loadTex('assets/textures/gallery_floor.jpg'),
      loadTex('assets/textures/pillar_stone.jpg'),
      loadGlb('assets/models/reef_fish.glb'),
      loadGlb('assets/models/coral_props.glb'),
    ]);

    this.floorTex = floorTex;
    this.pillarTex = pillarTex;

    if (fishScene) {
      fishScene.children.forEach((child) => {
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });
        this.fishTemplates.push(child.clone(true));
      });
    }

    if (coralScene) {
      coralScene.children.forEach((child) => {
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.coralTemplates.push(child.clone(true));
      });
    }
  }

  private gridToWorld(gx: number, gz: number): { x: number; z: number } {
    return {
      x: gx - this.gridOffset.x,
      z: gz - this.gridOffset.z,
    };
  }

  private worldToGrid(wx: number, wz: number): { gx: number; gz: number } {
    return {
      gx: Math.round(wx + this.gridOffset.x),
      gz: Math.round(wz + this.gridOffset.z),
    };
  }

  loadLevel(level: ExhibitLevel): void {
    this.currentLevel = level;
    this.gridOffset = { x: level.gridWidth / 2, z: level.gridDepth / 2 };
    this.pillarMeshes = [];
    this.clearGroup(this.levelGroup);
    this.clearPlacedPrisms();
    this.clearReefAndWater();
    this.setActiveModule(null, 0);

    // Gallery floor slab
    const pad = 2.6;
    const slabW = level.gridWidth + pad * 2;
    const slabD = level.gridDepth + pad * 2;
    const floorGeo = new THREE.BoxGeometry(slabW, 0.4, slabD);

    let floorMat: THREE.MeshStandardMaterial;
    if (this.floorTex) {
      const tex = this.floorTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(slabW / 3.5, slabD / 3.5);
      floorMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: '#b8d4e8',
        roughness: 0.65,
        metalness: 0.08,
      });
    } else {
      floorMat = new THREE.MeshStandardMaterial({
        color: '#9fb8cc',
        roughness: 0.7,
        metalness: 0.05,
      });
    }
    const floorSlab = new THREE.Mesh(floorGeo, floorMat);
    floorSlab.position.set(0, -0.2, 0);
    floorSlab.receiveShadow = true;
    this.levelGroup.add(floorSlab);

    // Outer architectural border rim
    const rimGeo = new THREE.BoxGeometry(slabW + 0.35, 0.28, slabD + 0.35);
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#1e3a52',
      roughness: 0.45,
      metalness: 0.35,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.set(0, -0.27, 0);
    this.levelGroup.add(rimMesh);

    // Active blueprint floor zone (subtle recessed blue blueprint mat)
    const bpGeo = new THREE.PlaneGeometry(level.gridWidth, level.gridDepth);
    bpGeo.rotateX(-Math.PI / 2);
    const bpMat = new THREE.MeshStandardMaterial({
      color: '#12314a',
      roughness: 0.85,
      metalness: 0.05,
    });
    const bpMesh = new THREE.Mesh(bpGeo, bpMat);
    bpMesh.position.set(0, 0.008, 0);
    bpMesh.receiveShadow = true;
    this.levelGroup.add(bpMesh);

    // Crisp 1-meter blueprint grid lines
    const gridVerts: number[] = [];
    for (let x = 0; x <= level.gridWidth; x++) {
      const wx = x - this.gridOffset.x;
      gridVerts.push(wx, 0.015, -this.gridOffset.z, wx, 0.015, this.gridOffset.z);
    }
    for (let z = 0; z <= level.gridDepth; z++) {
      const wz = z - this.gridOffset.z;
      gridVerts.push(-this.gridOffset.x, 0.015, wz, this.gridOffset.x, 0.015, wz);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridVerts, 3));
    const gridLines = new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28 }),
    );
    this.levelGroup.add(gridLines);

    // Subtle suggested blueprint footprints on the floor (soft architectural chalk lines)
    for (const sug of level.suggestedPlacements) {
      const spec = level.modules.find((m) => m.id === sug.moduleId);
      if (!spec) continue;
      const poly = getPrismPolygon(spec.kind, spec.width, spec.depth, sug.gx, sug.gz, sug.rot);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = this.gridToWorld(poly[i].x, poly[i].z);
        const b = this.gridToWorld(poly[(i + 1) % poly.length].x, poly[(i + 1) % poly.length].z);
        pts.push(new THREE.Vector3(a.x, 0.025, a.z), new THREE.Vector3(b.x, 0.025, b.z));
      }
      const guideGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const guideLines = new THREE.LineSegments(
        guideGeo,
        new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.55 }),
      );
      this.levelGroup.add(guideLines);
    }

    // Massive architectural structural pillars
    for (const pillar of level.pillars) {
      const pGroup = new THREE.Group();
      const cx = pillar.gx + pillar.width / 2 - this.gridOffset.x;
      const cz = pillar.gz + pillar.depth / 2 - this.gridOffset.z;

      let pillarMat: THREE.MeshStandardMaterial;
      if (this.pillarTex) {
        const pTex = this.pillarTex.clone();
        pTex.needsUpdate = true;
        pTex.repeat.set(1.2, pillar.height / 2.0);
        pillarMat = new THREE.MeshStandardMaterial({
          map: pTex,
          color: '#dce4ec',
          roughness: 0.68,
          metalness: 0.06,
          transparent: true,
          opacity: 1.0,
        });
      } else {
        pillarMat = new THREE.MeshStandardMaterial({
          color: '#cbd5e1',
          roughness: 0.72,
          metalness: 0.05,
          transparent: true,
          opacity: 1.0,
        });
      }

      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width - 0.08, pillar.height, pillar.depth - 0.08),
        pillarMat,
      );
      shaft.position.set(cx, pillar.height / 2, cz);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pGroup.add(shaft);
      this.pillarMeshes.push(shaft);

      // Dark brushed steel base collar & top capital
      const steelMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.35,
        metalness: 0.65,
        transparent: true,
        opacity: 1.0,
      });
      const baseCollar = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.04, 0.24, pillar.depth + 0.04),
        steelMat,
      );
      baseCollar.position.set(cx, 0.12, cz);
      baseCollar.castShadow = true;
      baseCollar.receiveShadow = true;
      pGroup.add(baseCollar);
      this.pillarMeshes.push(baseCollar);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.1, 0.22, pillar.depth + 0.1),
        steelMat,
      );
      cap.position.set(cx, pillar.height + 0.06, cz);
      cap.castShadow = true;
      pGroup.add(cap);
      this.pillarMeshes.push(cap);

      // Subtle brass accent band near base
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#d97706',
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 1.0,
      });
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(pillar.width + 0.06, 0.06, pillar.depth + 0.06),
        brassMat,
      );
      band.position.set(cx, 0.27, cz);
      pGroup.add(band);
      this.pillarMeshes.push(band);

      this.levelGroup.add(pGroup);
    }

    this.resetCamera();
  }

  resetCamera(): void {
    const span = this.currentLevel ? Math.max(this.currentLevel.gridWidth, this.currentLevel.gridDepth) : 10;
    const dist = span * 1.38;
    // Frame from front-left isometric angle so tanks & welded seams sit unobstructed in center-left
    this.camera.position.set(-dist * 0.78, dist * 0.84, dist * 0.92);
    this.controls.target.set(0.9, 1.0, 0.2);
    this.controls.update();
  }

  rotateCameraBy(deltaAngleRad: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaAngleRad);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  setXrayMode(enabled: boolean): void {
    this.xrayMode = enabled;
    for (const vis of this.prismVisuals.values()) {
      const isSel = vis.id === this.selectedPlacedId || vis.id === this.hoveredPlacedId;
      vis.glassMesh.material = enabled
        ? this.glassXrayMat
        : isSel
          ? this.glassSelectedMat
          : this.glassNormalMat;
      vis.frameLines.material = enabled ? this.frameXrayMat : this.frameNormalMat;
      vis.wireMesh.visible = enabled;
    }
    for (const pm of this.pillarMeshes) {
      const mat = pm.material as THREE.MeshStandardMaterial;
      mat.opacity = enabled ? 0.3 : 1.0;
      mat.depthWrite = !enabled;
    }
    this.rebuildSeamVisuals();
  }

  setSelectedPlaced(moduleId: string | null): void {
    this.selectedPlacedId = moduleId;
    this.refreshPrismMaterials();
  }

  private refreshPrismMaterials(): void {
    for (const vis of this.prismVisuals.values()) {
      if (this.xrayMode) {
        vis.glassMesh.material = this.glassXrayMat;
      } else {
        const isSel = vis.id === this.selectedPlacedId || vis.id === this.hoveredPlacedId;
        vis.glassMesh.material = isSel ? this.glassSelectedMat : this.glassNormalMat;
      }
    }
  }

  setActiveModule(spec: PrismModuleSpec | null, rot: RotationDeg): void {
    this.activeModule = spec;
    this.activeRot = rot;
    this.clearGroup(this.ghostGroup);
    this.ghostMesh = null;
    this.ghostEdges = null;
    this.ghostPos = null;

    if (!spec) return;
    const localPoly = getPrismPolygon(spec.kind, spec.width, spec.depth, 0, 0, rot);
    const geo = this.buildPrismGeometry(localPoly, spec.height, false);
    this.ghostMesh = new THREE.Mesh(geo, this.ghostValidMat);
    this.ghostEdges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 15), this.ghostEdgeValidMat);
    this.ghostGroup.add(this.ghostMesh);
    this.ghostGroup.add(this.ghostEdges);
    this.ghostGroup.visible = false;
  }

  syncPlacedPrisms(placed: PlacedPrism[], metrics: CompositeMetrics): void {
    this.placedPrisms = placed;
    this.currentSeams = metrics.seams;

    this.clearPlacedPrisms();

    for (const p of placed) {
      const poly = getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot);
      const worldPoly = poly.map((pt) => this.gridToWorld(pt.x, pt.z));
      const geo = this.buildPrismGeometry(worldPoly, p.spec.height, false);

      const group = new THREE.Group();
      group.userData.moduleId = p.spec.id;

      // Subtle architectural silicone baseplate on floor
      const baseGeo = this.buildFlatPolygonGeometry(worldPoly, 0.04);
      const baseMesh = new THREE.Mesh(
        baseGeo,
        new THREE.MeshStandardMaterial({
          color: '#1e3a5f',
          roughness: 0.4,
          metalness: 0.2,
        }),
      );
      baseMesh.receiveShadow = true;
      group.add(baseMesh);

      // Main translucent glass body
      const isSel = p.spec.id === this.selectedPlacedId;
      const glassMesh = new THREE.Mesh(
        geo,
        this.xrayMode ? this.glassXrayMat : isSel ? this.glassSelectedMat : this.glassNormalMat,
      );
      glassMesh.userData.moduleId = p.spec.id;
      glassMesh.renderOrder = 3;
      group.add(glassMesh);

      // Crisp architectural edge frame
      const edgesGeo = new THREE.EdgesGeometry(geo, 12);
      const frameLines = new THREE.LineSegments(
        edgesGeo,
        this.xrayMode ? this.frameXrayMat : this.frameNormalMat,
      );
      frameLines.renderOrder = 4;
      group.add(frameLines);

      // Extra diagonal wireframe for X-ray mode
      const wireGeo = new THREE.WireframeGeometry(geo);
      const wireMesh = new THREE.LineSegments(
        wireGeo,
        new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.25 }),
      );
      wireMesh.visible = this.xrayMode;
      group.add(wireMesh);

      // Inner water volume (initially scaled Y = 0 until filled!)
      const insetPoly = this.insetPolygon(worldPoly, 0.055);
      const waterMats = this.createWaterMaterials();
      const waterBodyGeo = this.buildPrismGeometry(insetPoly, p.spec.height * 0.9, true);
      const waterMesh = new THREE.Mesh(waterBodyGeo, waterMats.body);
      waterMesh.scale.y = Math.max(0.001, this.waterFillCurrent);
      waterMesh.visible = this.waterFillCurrent > 0.01;
      waterMesh.renderOrder = 2;
      group.add(waterMesh);

      const waterTopGeo = this.buildFlatPolygonGeometry(insetPoly, 0);
      const waterTopMesh = new THREE.Mesh(waterTopGeo, waterMats.top);
      waterTopMesh.position.y = p.spec.height * 0.9 * this.waterFillCurrent;
      waterTopMesh.visible = this.waterFillCurrent > 0.01;
      waterTopMesh.renderOrder = 2;
      group.add(waterTopMesh);

      this.placedGroup.add(group);
      this.prismVisuals.set(p.spec.id, {
        id: p.spec.id,
        group,
        glassMesh,
        wireMesh,
        frameLines,
        waterMesh,
        waterTopMesh,
        waterMat: waterMats.body,
        waterTopMat: waterMats.top,
        height: p.spec.height,
        poly,
        centroid: getPolygonCentroid(poly),
      });
    }

    this.rebuildSeamVisuals();
  }

  private rebuildSeamVisuals(): void {
    this.clearGroup(this.seamGroup);
    const mat = this.xrayMode ? this.seamXrayMat : this.seamNormalMat;

    for (const seam of this.currentSeams) {
      const a = this.gridToWorld(seam.p0.x, seam.p0.z);
      const b = this.gridToWorld(seam.p1.x, seam.p1.z);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 1e-4) continue;

      const planeGeo = new THREE.PlaneGeometry(len - 0.04, seam.height - 0.04);
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.set((a.x + b.x) * 0.5, seam.height * 0.5 + 0.02, (a.z + b.z) * 0.5);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.renderOrder = 5;
      this.seamGroup.add(mesh);

      if (this.xrayMode) {
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(planeGeo),
          new THREE.LineBasicMaterial({ color: '#fb923c' }),
        );
        edge.position.copy(mesh.position);
        edge.rotation.copy(mesh.rotation);
        edge.renderOrder = 6;
        this.seamGroup.add(edge);
      }
    }
  }

  /**
   * Triggers the shimmering water fill, reef coral placement, bubbles, and animated swimming fish!
   */
  triggerExhibitFill(instant = false): void {
    this.clearReefAndWater();
    this.waterFillTarget = 1.0;
    this.waterFillCurrent = instant ? 1.0 : 0.02;

    if (this.placedPrisms.length === 0) return;

    const polys = this.placedPrisms.map((p) =>
      getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot),
    );

    // Place coral & kelp props on floor of each prism
    this.placedPrisms.forEach((p, idx) => {
      const poly = polys[idx];
      const centroid = getPolygonCentroid(poly);
      if (this.coralTemplates.length > 0) {
        const propCount = p.spec.kind === 'rect' ? 2 : 1;
        for (let k = 0; k < propCount; k++) {
          const tpl = this.coralTemplates[(idx + k) % this.coralTemplates.length];
          const clone = tpl.clone(true);
          const offX = (k - (propCount - 1) * 0.5) * 0.9;
          const offZ = ((idx + k) % 2 === 0 ? 0.35 : -0.35);
          let gx = centroid.x + offX;
          let gz = centroid.z + offZ;
          if (!pointInPolygon(gx, gz, poly, 0.35)) {
            gx = centroid.x;
            gz = centroid.z;
          }
          const wp = this.gridToWorld(gx, gz);
          clone.position.set(wp.x, 0.04, wp.z);
          clone.rotation.y = (idx * 1.7 + k * 2.3) % (Math.PI * 2);
          const sc = 0.62 + ((idx + k) % 3) * 0.14;
          clone.scale.setScalar(sc);
          this.reefGroup.add(clone);
        }
      }
    });

    // Spawn 6-10 playful reef fish swimming through the composite tank!
    const totalFish = Math.min(10, Math.max(5, this.placedPrisms.length * 3));
    for (let i = 0; i < totalFish; i++) {
      const pIdx = i % this.placedPrisms.length;
      const p = this.placedPrisms[pIdx];
      const centroid = getPolygonCentroid(polys[pIdx]);
      const wp = this.gridToWorld(centroid.x, centroid.z);

      const group = new THREE.Group();
      let body: THREE.Object3D;
      if (this.fishTemplates.length > 0) {
        body = this.fishTemplates[i % this.fishTemplates.length].clone(true);
      } else {
        body = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.3 }),
        );
      }
      const scale = 0.58 + (i % 3) * 0.14;
      body.scale.setScalar(scale);
      group.add(body);

      const startY = 0.55 + ((i * 0.37) % Math.max(0.6, p.spec.height * 0.62));
      const pos = new THREE.Vector3(
        wp.x + ((i % 3) - 1) * 0.45,
        startY,
        wp.z + (Math.floor(i / 3) - 1) * 0.35,
      );
      group.position.copy(pos);
      this.reefGroup.add(group);

      this.fishes.push({
        group,
        body,
        prismIndex: pIdx,
        pos,
        vel: new THREE.Vector3(0.5, 0, 0.2),
        target: this.pickFishTarget(pIdx, polys),
        speed: 0.72 + (i % 4) * 0.18,
        phase: i * 1.4,
        baseScale: scale,
      });
    }

    // Rising translucent bubble particles
    const bubbleCount = 48;
    const positions = new Float32Array(bubbleCount * 3);
    this.bubbleData = new Float32Array(bubbleCount * 4); // x, z, maxH, speed
    for (let i = 0; i < bubbleCount; i++) {
      const pIdx = i % this.placedPrisms.length;
      const poly = polys[pIdx];
      const c = getPolygonCentroid(poly);
      const rx = c.x + (Math.random() - 0.5) * 1.4;
      const rz = c.z + (Math.random() - 0.5) * 1.4;
      const useX = pointInPolygon(rx, rz, poly, 0.25) ? rx : c.x;
      const useZ = pointInPolygon(rx, rz, poly, 0.25) ? rz : c.z;
      const wp = this.gridToWorld(useX, useZ);
      const maxH = this.placedPrisms[pIdx].spec.height * 0.85;
      positions[i * 3] = wp.x;
      positions[i * 3 + 1] = Math.random() * maxH;
      positions[i * 3 + 2] = wp.z;
      this.bubbleData[i * 4] = wp.x;
      this.bubbleData[i * 4 + 1] = wp.z;
      this.bubbleData[i * 4 + 2] = maxH;
      this.bubbleData[i * 4 + 3] = 0.45 + Math.random() * 0.55;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const bMat = new THREE.PointsMaterial({
      color: '#e0f2fe',
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.bubblePoints = new THREE.Points(bGeo, bMat);
    this.bubblePoints.renderOrder = 4;
    this.reefGroup.add(this.bubblePoints);
  }

  private pickFishTarget(prismIdx: number, polys: Vec2[][]): THREE.Vector3 {
    const p = this.placedPrisms[prismIdx];
    const poly = polys[prismIdx];
    const c = getPolygonCentroid(poly);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const v of poly) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.z < minZ) minZ = v.z;
      if (v.z > maxZ) maxZ = v.z;
    }
    for (let tries = 0; tries < 12; tries++) {
      const gx = minX + Math.random() * (maxX - minX);
      const gz = minZ + Math.random() * (maxZ - minZ);
      if (pointInPolygon(gx, gz, poly, 0.42)) {
        const wp = this.gridToWorld(gx, gz);
        const y = 0.45 + Math.random() * Math.max(0.4, p.spec.height * 0.74 - 0.45);
        return new THREE.Vector3(wp.x, y, wp.z);
      }
    }
    const wp = this.gridToWorld(c.x, c.z);
    return new THREE.Vector3(wp.x, p.spec.height * 0.5, wp.z);
  }

  clearReefAndWater(): void {
    this.waterFillTarget = 0;
    this.waterFillCurrent = 0;
    this.fishes = [];
    this.bubblePoints = null;
    this.clearGroup(this.reefGroup);
    for (const vis of this.prismVisuals.values()) {
      vis.waterMesh.visible = false;
      vis.waterTopMesh.visible = false;
    }
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.controls.update();

    this.seamNormalMat.uniforms.uTime.value = this.elapsed;
    this.seamXrayMat.uniforms.uTime.value = this.elapsed;

    // Smooth water fill animation
    if (Math.abs(this.waterFillCurrent - this.waterFillTarget) > 0.002) {
      this.waterFillCurrent += (this.waterFillTarget - this.waterFillCurrent) * Math.min(1, dt * 2.8);
    } else {
      this.waterFillCurrent = this.waterFillTarget;
    }

    const showWater = this.waterFillCurrent > 0.01 && !this.xrayMode;
    for (const vis of this.prismVisuals.values()) {
      vis.waterMat.uniforms.uTime.value = this.elapsed;
      vis.waterTopMat.uniforms.uTime.value = this.elapsed;
      vis.waterMesh.visible = showWater;
      vis.waterTopMesh.visible = showWater;
      if (showWater) {
        vis.waterMesh.scale.y = Math.max(0.005, this.waterFillCurrent);
        vis.waterTopMesh.position.y = vis.height * 0.9 * this.waterFillCurrent;
      }
    }

    // Animate fish swimming through connected chambers
    if (this.fishes.length > 0 && this.placedPrisms.length > 0) {
      const polys = this.placedPrisms.map((p) =>
        getPrismPolygon(p.spec.kind, p.spec.width, p.spec.depth, p.gx, p.gz, p.rot),
      );
      this.reefGroup.visible = !this.xrayMode;

      for (const f of this.fishes) {
        const toTarget = f.target.clone().sub(f.pos);
        const dist = toTarget.length();
        if (dist < 0.28) {
          // Pick a new target, occasionally swimming into another connected prism!
          const nextIdx =
            Math.random() < 0.45
              ? Math.floor(Math.random() * this.placedPrisms.length)
              : f.prismIndex;
          f.prismIndex = nextIdx;
          f.target = this.pickFishTarget(nextIdx, polys);
        } else {
          const desired = toTarget.normalize().multiplyScalar(f.speed);
          f.vel.lerp(desired, Math.min(1, dt * 2.6));
          f.pos.addScaledVector(f.vel, dt);
          // Clamp Y below current water surface
          const pH = this.placedPrisms[f.prismIndex]?.spec.height ?? 2;
          const maxWaterY = Math.max(0.35, pH * 0.8 * Math.max(0.4, this.waterFillCurrent));
          f.pos.y = THREE.MathUtils.clamp(f.pos.y, 0.32, maxWaterY);
        }

        f.group.position.copy(f.pos);
        // Orient fish nose (+X in Blender model) along velocity
        if (f.vel.lengthSq() > 0.001) {
          const yaw = Math.atan2(-f.vel.z, f.vel.x);
          f.group.rotation.y = yaw;
          f.group.rotation.z = THREE.MathUtils.clamp(f.vel.y * 0.35, -0.25, 0.25);
        }
        // Gentle swimming tail-wag wiggle
        f.body.rotation.y = Math.sin(this.elapsed * 7.5 + f.phase) * 0.14;
      }
    }

    // Animate rising bubbles
    if (this.bubblePoints && showWater) {
      const posAttr = this.bubblePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const count = posAttr.count;
      for (let i = 0; i < count; i++) {
        let y = posAttr.getY(i) + this.bubbleData[i * 4 + 3] * dt;
        const maxH = this.bubbleData[i * 4 + 2] * this.waterFillCurrent;
        if (y > maxH) y = 0.08;
        const bx = this.bubbleData[i * 4] + Math.sin(this.elapsed * 2.4 + i) * 0.06;
        const bz = this.bubbleData[i * 4 + 1] + Math.cos(this.elapsed * 2.1 + i) * 0.06;
        posAttr.setXYZ(i, bx, y, bz);
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Computes 2D screen positions for floating architectural labels (prism dimensions or X-Ray seam areas).
   */
  getProjectedLabels(): ProjectedLabel[] {
    const labels: ProjectedLabel[] = [];
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w <= 0 || h <= 0) return labels;

    const project = (worldPos: THREE.Vector3): { x: number; y: number; visible: boolean } => {
      const v = worldPos.clone().project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        visible: v.z < 1 && v.x >= -1.05 && v.x <= 1.05 && v.y >= -1.05 && v.y <= 1.05,
      };
    };

    if (this.xrayMode) {
      // Show glowing internal welded seam area badges!
      for (const seam of this.currentSeams) {
        const a = this.gridToWorld(seam.p0.x, seam.p0.z);
        const b = this.gridToWorld(seam.p1.x, seam.p1.z);
        const pos = new THREE.Vector3((a.x + b.x) * 0.5, seam.height * 0.58, (a.z + b.z) * 0.5);
        const scr = project(pos);
        labels.push({
          id: `seam_${seam.id}`,
          kind: 'seam',
          text: `WELDED SEAM: ${seam.length}×${seam.height} = ${seam.area} m²`,
          subtext: `Subtract 2× = -${seam.area * 2} m²`,
          x: scr.x,
          y: scr.y,
          visible: scr.visible,
          highlight: true,
        });
      }
    }

    // Show prism dimension tags on hovered/selected prism (or all prisms in compact form)
    for (const p of this.placedPrisms) {
      const vis = this.prismVisuals.get(p.spec.id);
      if (!vis) continue;
      const isFocused = p.spec.id === this.selectedPlacedId || p.spec.id === this.hoveredPlacedId;
      if (this.xrayMode && !isFocused) continue;

      const wp = this.gridToWorld(vis.centroid.x, vis.centroid.z);
      const pos = new THREE.Vector3(wp.x, p.spec.height + 0.38, wp.z);
      const scr = project(pos);
      const dimText =
        p.spec.kind === 'rect'
          ? `${p.spec.width}×${p.spec.depth}×${p.spec.height}m`
          : `△ ${p.spec.width}-${p.spec.depth}-${Math.hypot(p.spec.width, p.spec.depth)}m · h=${p.spec.height}m`;
      labels.push({
        id: `prism_${p.spec.id}`,
        kind: 'prism',
        text: dimText,
        subtext: isFocused ? p.spec.label : undefined,
        x: scr.x,
        y: scr.y,
        visible: scr.visible,
        highlight: isFocused,
      });
    }

    return labels;
  }

  private buildPrismGeometry(poly: Vec2[], height: number, skipBottom: boolean): THREE.BufferGeometry {
    const n = poly.length;
    const positions: number[] = [];

    // Top face (CCW when viewed from +Y)
    for (let i = 1; i < n - 1; i++) {
      positions.push(
        poly[0].x, height, poly[0].z,
        poly[i + 1].x, height, poly[i + 1].z,
        poly[i].x, height, poly[i].z,
      );
    }

    // Bottom face
    if (!skipBottom) {
      for (let i = 1; i < n - 1; i++) {
        positions.push(
          poly[0].x, 0.02, poly[0].z,
          poly[i].x, 0.02, poly[i].z,
          poly[i + 1].x, 0.02, poly[i + 1].z,
        );
      }
    }

    // Lateral walls
    for (let i = 0; i < n; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      positions.push(
        a.x, 0.02, a.z,
        b.x, 0.02, b.z,
        b.x, height, b.z,

        a.x, 0.02, a.z,
        b.x, height, b.z,
        a.x, height, a.z,
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }

  private buildFlatPolygonGeometry(poly: Vec2[], y: number): THREE.BufferGeometry {
    const positions: number[] = [];
    for (let i = 1; i < poly.length - 1; i++) {
      positions.push(
        poly[0].x, y, poly[0].z,
        poly[i + 1].x, y, poly[i + 1].z,
        poly[i].x, y, poly[i].z,
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }

  private insetPolygon(poly: Vec2[], amount: number): Vec2[] {
    const c = getPolygonCentroid(poly);
    return poly.map((p) => {
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const len = Math.hypot(dx, dz) || 1;
      return { x: p.x + (dx / len) * amount, z: p.z + (dz / len) * amount };
    });
  }

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.currentLevel) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    if (this.activeModule && this.ghostMesh && this.ghostEdges) {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        const { gx, gz } = this.worldToGrid(hit.x, hit.z);
        this.ghostPos = { gx, gz };
        const wp = this.gridToWorld(gx, gz);
        this.ghostGroup.position.set(wp.x, 0, wp.z);
        this.ghostGroup.visible = true;

        const check = isPlacementValid(
          { spec: this.activeModule, gx, gz, rot: this.activeRot },
          this.currentLevel,
          this.placedPrisms,
          this.activeModule.id,
        );
        this.ghostMesh.material = check.valid ? this.ghostValidMat : this.ghostInvalidMat;
        this.ghostEdges.material = check.valid ? this.ghostEdgeValidMat : this.ghostEdgeInvalidMat;
        this.callbacks.onGridHover(gx, gz, check.valid, check.reason);
      }
      return;
    }

    // Hover existing placed prisms
    const meshes: THREE.Object3D[] = [];
    for (const vis of this.prismVisuals.values()) {
      meshes.push(vis.glassMesh);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hitId = hits.length > 0 ? (hits[0].object.userData.moduleId as string) : null;
    if (hitId !== this.hoveredPlacedId) {
      this.hoveredPlacedId = hitId;
      this.refreshPrismMaterials();
      this.callbacks.onPrismHover(hitId);
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    this.isPointerDown = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 8) return; // Was an orbit drag, not a click/tap

    if (!this.currentLevel) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    if (this.activeModule) {
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
        const { gx, gz } = this.worldToGrid(hit.x, hit.z);
        this.callbacks.onGridClick(gx, gz);
      }
      return;
    }

    const meshes: THREE.Object3D[] = [];
    for (const vis of this.prismVisuals.values()) {
      meshes.push(vis.glassMesh);
    }
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hitId = hits.length > 0 ? (hits[0].object.userData.moduleId as string) : null;
    this.callbacks.onPrismClick(hitId);
  }

  private clearPlacedPrisms(): void {
    this.prismVisuals.clear();
    this.clearGroup(this.placedGroup);
    this.clearGroup(this.seamGroup);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
        }
      });
    }
  }

  handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
    this.canvas.removeEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    this.canvas.removeEventListener('pointerup', this.onPointerUpBound);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
