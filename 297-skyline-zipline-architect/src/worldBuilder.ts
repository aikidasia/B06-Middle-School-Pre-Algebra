import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { LevelConfig } from './types';

export interface LoadedAssets {
  rigger: THREE.Group;
  winch: THREE.Group;
  cargoFrame: THREE.Group;
  pylon: THREE.Group;
  rooftopTex: THREE.Texture;
  facadeTex: THREE.Texture;
}

export interface CameraFraming {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

function createSquareProofMaterial(colorHex: number, subdivisions: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSubdiv: { value: Math.max(1, Math.round(subdivisions)) },
      uOpacity: { value: 0.34 },
      uPulse: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uSubdiv;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 g = fract(vUv * uSubdiv);
        float lineX = smoothstep(0.05, 0.0, g.x) + smoothstep(0.95, 1.0, g.x);
        float lineY = smoothstep(0.05, 0.0, g.y) + smoothstep(0.95, 1.0, g.y);
        float grid = clamp(lineX + lineY, 0.0, 1.0);

        float borderX = smoothstep(0.04, 0.0, vUv.x) + smoothstep(0.96, 1.0, vUv.x);
        float borderY = smoothstep(0.04, 0.0, vUv.y) + smoothstep(0.96, 1.0, vUv.y);
        float border = clamp(borderX + borderY, 0.0, 1.0);

        float alpha = uOpacity + grid * 0.28 + border * 0.52 + uPulse * 0.25;
        vec3 col = uColor * (1.0 + border * 0.8 + uPulse * 0.9);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

function createContactShadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: { uOpacity: { value: 0.46 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.15, 1.0, d)) * uOpacity;
        gl_FragColor = vec4(0.02, 0.04, 0.09, alpha);
      }
    `,
  });
}

export async function loadWorldAssets(): Promise<LoadedAssets> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const loadGltf = (url: string) =>
    new Promise<THREE.Group>((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          resolve(gltf.scene);
        },
        undefined,
        reject
      );
    });

  const loadTex = (url: string) =>
    new Promise<THREE.Texture>((resolve, reject) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        reject
      );
    });

  const [rigger, winch, cargoFrame, pylon, rooftopTex, facadeTex] = await Promise.all([
    loadGltf('assets/models/rigger.glb'),
    loadGltf('assets/models/anchor_winch.glb'),
    loadGltf('assets/models/cargo_frame.glb'),
    loadGltf('assets/models/power_pylon.glb'),
    loadTex('assets/textures/rooftop_concrete.jpg'),
    loadTex('assets/textures/building_facade.jpg'),
  ]);

  return { rigger, winch, cargoFrame, pylon, rooftopTex, facadeTex };
}

export class SkylineWorld {
  public readonly scene: THREE.Scene;
  private readonly assets: LoadedAssets;

  private readonly levelGroup = new THREE.Group();
  private readonly skylineGroup = new THREE.Group();
  private readonly completedSquaresGroup = new THREE.Group();
  private readonly fxGroup = new THREE.Group();

  // Active challenge references
  private riggerInstance: THREE.Object3D | null = null;
  private riggerBaseY = 0;
  private cableGroup = new THREE.Group();
  private squareAGroup = new THREE.Group();
  private squareBGroup = new THREE.Group();
  private squareCGroup = new THREE.Group();
  private squareAMat: THREE.ShaderMaterial | null = null;
  private squareBMat: THREE.ShaderMaterial | null = null;
  private squareCMat: THREE.ShaderMaterial | null = null;
  private routeHighlightRing: THREE.Mesh | null = null;
  private routeAnchorPositions: THREE.Vector3[] = [];

  // Cable endpoints in world space
  private startAnchor = new THREE.Vector3();
  private endAnchor = new THREE.Vector3();
  private cornerPoint = new THREE.Vector3();

  // Electrical arc hazard visuals
  private arcLines: THREE.Line[] = [];
  private arcStart = new THREE.Vector3();
  private arcEnd = new THREE.Vector3();
  private hasActiveHazard = false;

  // Energy spark zip animation
  private sparkOrb: THREE.Mesh;
  private sparkLight: THREE.PointLight;
  private sparkActive = false;
  private sparkProgress = 0;

  // Snap recoil / burst particles
  private snapActive = false;
  private snapTimer = 0;
  private particles: SparkParticle[] = [];
  private particleGeo = new THREE.SphereGeometry(0.09, 6, 6);
  private particleMatHot = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  private particleMatElectric = new THREE.MeshBasicMaterial({ color: 0xf43f8e });
  private particleMatCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Materials reused across buildings
  private parapetMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.65, metalness: 0.15 });
  private roofMat: THREE.MeshStandardMaterial;
  private facadeMat: THREE.MeshStandardMaterial;
  private contactShadowMat = createContactShadowMaterial();

  private currentLevel: LevelConfig | null = null;
  private elapsed = 0;
  private worldScale = 1.0;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, assets: LoadedAssets) {
    this.scene = scene;
    this.assets = assets;

    this.roofMat = new THREE.MeshStandardMaterial({
      map: assets.rooftopTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    this.facadeMat = new THREE.MeshStandardMaterial({
      map: assets.facadeTex,
      roughness: 0.42,
      metalness: 0.35,
    });

    this.setupSkyAndLighting(renderer);
    this.buildBackgroundSkyline();

    this.scene.add(this.skylineGroup);
    this.scene.add(this.completedSquaresGroup);
    this.scene.add(this.levelGroup);
    this.scene.add(this.fxGroup);

    // Pooled energy spark orb + point light (kept visible=true, intensity=0 when idle)
    const orbGeo = new THREE.SphereGeometry(0.28, 14, 14);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
    this.sparkOrb = new THREE.Mesh(orbGeo, orbMat);
    this.sparkOrb.visible = false;
    this.fxGroup.add(this.sparkOrb);

    this.sparkLight = new THREE.PointLight(0x34d399, 0, 14, 1.5);
    this.scene.add(this.sparkLight);
  }

  private setupSkyAndLighting(renderer: THREE.WebGLRenderer): void {
    // Atmospheric golden-hour skyline gradient sky dome
    const skyGeo = new THREE.SphereGeometry(180, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#13244c') },
        uMid: { value: new THREE.Color('#2c4b7c') },
        uHorizon: { value: new THREE.Color('#e28e5a') },
        uGround: { value: new THREE.Color('#1a2238') },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col;
          if (h >= 0.0) {
            vec3 low = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            col = mix(low, uZenith, smoothstep(0.22, 0.85, h));
          } else {
            col = mix(uHorizon, uGround, pow(max(-h, 0.0001), 0.42));
          }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(skyDome);

    // Subtle horizon-matched fog for depth layering
    this.scene.fog = new THREE.Fog('#5d617a', 42, 165);

    // Bake soft procedural environment reflection map via PMREM
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), skyMat));
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Balanced 3-point world lighting
    const hemi = new THREE.HemisphereLight(0xa8c8ff, 0x3b3550, 1.25);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe0b2, 2.5);
    sun.position.set(18, 32, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 26;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x5eead4, 0.65);
    rim.position.set(-22, 14, -18);
    this.scene.add(rim);
  }

  private buildBackgroundSkyline(): void {
    // Stylized distant & midground urban towers framing the skyline
    const bgMat = new THREE.MeshStandardMaterial({
      color: 0x26344f,
      roughness: 0.72,
      metalness: 0.25,
    });
    const midMat = new THREE.MeshStandardMaterial({
      map: this.assets.facadeTex,
      color: 0x8da4c8,
      roughness: 0.55,
      metalness: 0.3,
    });

    const seedPositions = [
      [-42, -26, 9, 44, 9], [-30, -32, 11, 54, 11], [-16, -34, 10, 48, 10],
      [-2, -38, 12, 62, 12], [14, -34, 10, 52, 10], [28, -30, 11, 58, 11],
      [42, -24, 9, 46, 9], [-48, -10, 10, 38, 10], [48, -8, 10, 40, 10],
      [-36, -18, 8, 34, 8], [36, -18, 8, 36, 8], [-22, -22, 7, 32, 7],
      [22, -22, 7, 34, 7], [0, -24, 9, 36, 9], [-55, -36, 14, 52, 14],
      [55, -36, 14, 56, 14], [-10, -52, 16, 72, 16], [18, -54, 15, 68, 15],
    ];

    for (let i = 0; i < seedPositions.length; i++) {
      const [x, z, w, h, d] = seedPositions[i];
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        i < 10 ? midMat : bgMat
      );
      mesh.position.set(x, h * 0.5 - 38, z);
      mesh.receiveShadow = true;
      this.skylineGroup.add(mesh);

      // Subtle glowing rooftop antenna beacon on tall towers
      if (h >= 46) {
        const beacon = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 0.35, d * 0.72),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xfbbf24 })
        );
        beacon.position.set(x, h - 38 + 0.2, z);
        this.skylineGroup.add(beacon);
      }
    }
  }

  public addCompletedSkylineSquare(levelId: number): void {
    // Illuminates a permanent glowing geometric square in the skyline backdrop!
    const idx = levelId - 1;
    const x = -28 + (idx % 6) * 11.2;
    const y = 7 + Math.floor(idx / 6) * 7.5;
    const z = -22 - (idx % 3) * 3.5;
    const size = 4.2;
    const color = idx % 3 === 0 ? 0x38bdf8 : idx % 3 === 1 ? 0xfbbf24 : 0x34d399;

    const mat = createSquareProofMaterial(color, 4);
    mat.uniforms.uOpacity.value = 0.22;
    const sq = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    sq.position.set(x, y, z);
    sq.rotation.z = ((idx % 4) - 1.5) * 0.08;
    this.completedSquaresGroup.add(sq);
  }

  private buildTower(x: number, topY: number, z: number, width: number, depth: number): void {
    const height = 38;
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), this.facadeMat);
    body.position.set(x, topY - height * 0.5 - 0.22, z);
    body.receiveShadow = true;
    body.castShadow = true;
    this.levelGroup.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.36, depth + 0.28), this.roofMat);
    roof.position.set(x, topY - 0.14, z);
    roof.receiveShadow = true;
    this.levelGroup.add(roof);

    // Architectural parapet trim around roof edge
    const pH = 0.45;
    const pT = 0.22;
    const front = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, pH, pT), this.parapetMat);
    front.position.set(x, topY + pH * 0.5 - 0.05, z + depth * 0.5);
    const back = front.clone();
    back.position.z = z - depth * 0.5;
    const left = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, depth + 0.25), this.parapetMat);
    left.position.set(x - width * 0.5, topY + pH * 0.5 - 0.05, z);
    const right = left.clone();
    right.position.x = x + width * 0.5;

    this.levelGroup.add(front, back, left, right);
  }

  private clearLevelGroup(): void {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
    }
    this.arcLines = [];
    this.routeAnchorPositions = [];
    this.routeHighlightRing = null;
    this.riggerInstance = null;
    this.squareAMat = null;
    this.squareBMat = null;
    this.squareCMat = null;
    this.hasActiveHazard = false;
    this.sparkActive = false;
    this.sparkOrb.visible = false;
    this.sparkLight.intensity = 0;
    this.snapActive = false;
  }

  public loadLevel(level: LevelConfig, selectedRouteIndex: number): CameraFraming {
    this.clearLevelGroup();
    this.currentLevel = level;

    this.cableGroup = new THREE.Group();
    this.squareAGroup = new THREE.Group();
    this.squareBGroup = new THREE.Group();
    this.squareCGroup = new THREE.Group();
    this.levelGroup.add(this.cableGroup, this.squareAGroup, this.squareBGroup, this.squareCGroup);

    if (level.type === '3d-box-diagonal') {
      return this.buildCargoBoxLevel(level);
    }
    if (level.type === 'converse-90') {
      return this.buildConverseLevel(level);
    }
    return this.buildRooftopZiplineLevel(level, selectedRouteIndex);
  }

  private placeRigger(x: number, y: number, z: number, yaw: number): void {
    const rigger = this.assets.rigger.clone(true);
    rigger.position.set(x, y, z);
    rigger.rotation.y = yaw;
    rigger.scale.setScalar(1.15);
    this.levelGroup.add(rigger);
    this.riggerInstance = rigger;
    this.riggerBaseY = y;

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), this.contactShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y + 0.02, z);
    this.levelGroup.add(shadow);
  }

  private buildRooftopZiplineLevel(level: LevelConfig, selectedRouteIndex: number): CameraFraming {
    // Normalize large dimensions (e.g. a=24) into a comfortable ~12-15 world-unit span
    const maxDim = Math.max(level.a, level.b, level.c);
    this.worldScale = Math.min(1.0, 13.5 / maxDim);

    const runW = level.a * this.worldScale;
    const dropW = level.b * this.worldScale;

    const leftX = -runW * 0.5;
    const rightX = runW * 0.5;
    const highRoofY = dropW * 0.5 + 1.0;
    const lowRoofY = -dropW * 0.5 + 1.0;

    // Launch tower (left, taller) & target tower (right, lower)
    this.buildTower(leftX - 2.6, highRoofY, 0, 5.8, 6.2);
    this.buildTower(rightX + 2.6, lowRoofY, 0, 5.8, 6.2);

    // Launch winch at roof edge
    const winchL = this.assets.winch.clone(true);
    winchL.position.set(leftX, highRoofY, 0);
    winchL.rotation.y = Math.PI / 2;
    this.levelGroup.add(winchL);

    // Rigger standing behind launch winch looking across the skyline span
    this.placeRigger(leftX - 1.9, highRoofY, 1.1, Math.PI * 0.36);

    const pulleyH = 1.52;
    this.startAnchor.set(leftX, highRoofY + pulleyH, 0);

    // Target anchor(s)
    if (level.routes && level.routes.length > 0) {
      for (let i = 0; i < level.routes.length; i++) {
        const r = level.routes[i];
        const anchorY = lowRoofY + r.yOffset;
        const w = this.assets.winch.clone(true);
        w.position.set(rightX, anchorY, 0);
        w.rotation.y = -Math.PI / 2;
        this.levelGroup.add(w);

        // If lower anchor sits below main roof, add a steel cantilever platform
        if (r.yOffset < -0.2) {
          const plat = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.35, 2.2),
            this.parapetMat
          );
          plat.position.set(rightX + 0.5, anchorY - 0.18, 0);
          this.levelGroup.add(plat);
        }

        this.routeAnchorPositions.push(new THREE.Vector3(rightX, anchorY + pulleyH, 0));
      }

      // Highlight ring around selected anchor
      const ringGeo = new THREE.TorusGeometry(0.95, 0.08, 10, 28);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      this.routeHighlightRing = new THREE.Mesh(ringGeo, ringMat);
      this.routeHighlightRing.rotation.x = Math.PI / 2;
      this.levelGroup.add(this.routeHighlightRing);

      const safeIdx = Math.max(0, Math.min(selectedRouteIndex, this.routeAnchorPositions.length - 1));
      this.endAnchor.copy(this.routeAnchorPositions[safeIdx]);
      this.routeHighlightRing.position.set(this.endAnchor.x, this.endAnchor.y - 1.35, 0);
    } else {
      const winchR = this.assets.winch.clone(true);
      winchR.position.set(rightX, lowRoofY, 0);
      winchR.rotation.y = -Math.PI / 2;
      this.levelGroup.add(winchR);
      this.endAnchor.set(rightX, lowRoofY + pulleyH, 0);
    }

    // Right-angle corner sits directly above target anchor at launch height
    this.cornerPoint.set(this.endAnchor.x, this.startAnchor.y, 0);

    // Right-angle corner marker + dashed architectural measurement legs (a & b)
    this.buildRightTriangleGuides(this.startAnchor, this.cornerPoint, this.endAnchor);

    // Optional live electrical power-line hazard between towers
    if (level.hasHazard && level.routes) {
      this.hasActiveHazard = true;
      const hazardRoute = level.routes.find((r) => r.hitsHazard);
      const midX = (this.startAnchor.x + this.endAnchor.x) * 0.5;
      const hazY =
        (this.startAnchor.y + (lowRoofY + (hazardRoute?.yOffset ?? -2.2) + pulleyH)) * 0.5 - 0.25;

      // Two power pylons flanking front & back of the hazard corridor
      const p1 = this.assets.pylon.clone(true);
      p1.position.set(midX, hazY - 3.3, -2.5);
      const p2 = this.assets.pylon.clone(true);
      p2.position.set(midX, hazY - 3.3, 2.5);
      this.levelGroup.add(p1, p2);

      // Pylon support pillars extending down into skyline
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      for (const pz of [-2.5, 2.5]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 26, 1.2), pillarMat);
        pil.position.set(midX, hazY - 16.3, pz);
        this.levelGroup.add(pil);
      }

      this.arcStart.set(midX, hazY + 0.15, -2.35);
      this.arcEnd.set(midX, hazY + 0.15, 2.35);
      this.createElectricalArcs();
    }

    // Build initial visual squares & cable
    this.updateDynamicVisuals(level, level.initialGuess, selectedRouteIndex, 'idle');

    const center = new THREE.Vector3(0.4, (highRoofY + lowRoofY) * 0.5 + 1.8, 0);
    const camDist = Math.max(18.5, maxDim * this.worldScale * 1.62);
    return {
      position: new THREE.Vector3(-2.6, center.y + 2.8, camDist),
      target: center,
    };
  }

  private buildCargoBoxLevel(level: LevelConfig): CameraFraming {
    const L = level.boxL ?? 3;
    const W = level.boxW ?? 4;
    const H = level.boxH ?? 12;
    const maxDim = Math.max(L, W, H);
    this.worldScale = Math.min(1.0, 9.0 / maxDim);

    const sL = L * this.worldScale;
    const sW = W * this.worldScale;
    const sH = H * this.worldScale;

    // Large wide cargo rooftop deck
    this.buildTower(0, 0, 0, Math.max(14, sL + 9), Math.max(12, sW + 8));

    // Place 3D cargo frame scaled cleanly to (sL, sH, sW)
    const cargo = this.assets.cargoFrame.clone(true);
    cargo.scale.set(sL, sH, sW);
    cargo.position.set(0, 0, 0);
    this.levelGroup.add(cargo);

    // Rigger inspecting the 3D cargo box from the front-left corner
    this.placeRigger(-sL * 0.5 - 2.2, 0, sW * 0.5 + 1.4, Math.PI * 0.72);

    // 3D Space Diagonal endpoints: bottom-front-left to top-back-right
    const p0 = new THREE.Vector3(-sL * 0.5, 0.15, sW * 0.5);
    const pFloorCorner = new THREE.Vector3(sL * 0.5, 0.15, sW * 0.5);
    const pFloorDiagEnd = new THREE.Vector3(sL * 0.5, 0.15, -sW * 0.5);
    const pTop = new THREE.Vector3(sL * 0.5, sH - 0.1, -sW * 0.5);

    this.startAnchor.copy(p0);
    this.cornerPoint.copy(pFloorDiagEnd);
    this.endAnchor.copy(pTop);

    // Glowing floor edges l (cyan) and w (sky blue) + floor diagonal d (cyan) + vertical post h (amber)
    this.addGlowingRod(p0, pFloorCorner, 0x38bdf8, 0.06);
    this.addGlowingRod(pFloorCorner, pFloorDiagEnd, 0x0ea5e9, 0.06);
    this.addGlowingRod(p0, pFloorDiagEnd, 0x22d3ee, 0.085); // floor diagonal d
    this.addGlowingRod(pFloorDiagEnd, pTop, 0xfbbf24, 0.085); // vertical height h

    // Translucent internal right-triangle plane connecting (p0, pFloorDiagEnd, pTop)
    const triGeo = new THREE.BufferGeometry().setFromPoints([p0, pFloorDiagEnd, pTop]);
    const triMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.levelGroup.add(new THREE.Mesh(triGeo, triMat));

    this.updateDynamicVisuals(level, level.initialGuess, 0, 'idle');

    const center = new THREE.Vector3(0, sH * 0.5, 0);
    return {
      position: new THREE.Vector3(-sL * 0.85 - 5.5, sH * 0.68 + 3.2, sW * 0.9 + 9.2),
      target: center,
    };
  }

  private buildConverseLevel(level: LevelConfig): CameraFraming {
    const maxDim = Math.max(level.a, level.b, level.c);
    this.worldScale = Math.min(1.0, 10.5 / maxDim);
    const aW = level.a * this.worldScale;
    const bW = level.b * this.worldScale;

    this.buildTower(0, 0, 0, 16, 12);
    this.placeRigger(-aW * 0.5 - 2.3, 0, 2.2, Math.PI * 0.65);

    // If not a right angle, compute actual law-of-cosines angle so the frame visibly bends!
    let angleRad = Math.PI / 2;
    if (!level.isRightAngle) {
      const cosGamma = (level.a * level.a + level.b * level.b - level.c * level.c) / (2 * level.a * level.b);
      angleRad = Math.acos(Math.max(-0.95, Math.min(0.95, cosGamma)));
    }

    const origin = new THREE.Vector3(-aW * 0.45, 0.45, 0);
    const endA = new THREE.Vector3(origin.x + aW, origin.y, 0);
    const endB = new THREE.Vector3(
      origin.x + Math.cos(angleRad) * bW,
      origin.y + Math.sin(angleRad) * bW,
      0
    );

    this.startAnchor.copy(endB);
    this.cornerPoint.copy(origin);
    this.endAnchor.copy(endA);

    // Structural steel beams for sides a, b, and diagonal brace c
    this.addGlowingRod(origin, endA, 0x38bdf8, 0.14);
    this.addGlowingRod(origin, endB, 0xfbbf24, 0.14);
    this.addGlowingRod(endB, endA, level.isRightAngle ? 0x34d399 : 0xfb7185, 0.14);

    // Anchor gusset nodes
    for (const pt of [origin, endA, endB]) {
      const node = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.35 })
      );
      node.position.copy(pt);
      this.levelGroup.add(node);
    }

    // Build all 3 glowing proof squares (a^2, b^2, c^2) directly on the converse frame
    this.squareAMat = createSquareProofMaterial(0x38bdf8, level.a);
    this.squareBMat = createSquareProofMaterial(0xfbbf24, level.b);
    this.squareCMat = createSquareProofMaterial(0x34d399, level.c);

    // Square on leg a (below horizontal beam)
    const sqA = new THREE.Mesh(new THREE.PlaneGeometry(aW, aW), this.squareAMat);
    sqA.position.set(origin.x + aW * 0.5, origin.y - aW * 0.5, -0.05);
    this.squareAGroup.add(sqA);

    // Square on leg b (left/outward of beam b)
    const bDir = new THREE.Vector3().subVectors(endB, origin).normalize();
    const bOut = new THREE.Vector3(-bDir.y, bDir.x, 0);
    const sqB = new THREE.Mesh(new THREE.PlaneGeometry(bW, bW), this.squareBMat);
    const bMid = new THREE.Vector3().addVectors(origin, endB).multiplyScalar(0.5);
    sqB.position.copy(bMid).addScaledVector(bOut, bW * 0.5);
    sqB.position.z = -0.05;
    sqB.rotation.z = Math.atan2(bDir.y, bDir.x);
    this.squareBGroup.add(sqB);

    // Square on brace c (outward from hypotenuse)
    const cLen = endB.distanceTo(endA);
    const cDir = new THREE.Vector3().subVectors(endA, endB).normalize();
    const cOut = new THREE.Vector3(-cDir.y, cDir.x, 0);
    const sqC = new THREE.Mesh(new THREE.PlaneGeometry(cLen, cLen), this.squareCMat);
    const cMid = new THREE.Vector3().addVectors(endB, endA).multiplyScalar(0.5);
    sqC.position.copy(cMid).addScaledVector(cOut, cLen * 0.5);
    sqC.position.z = -0.05;
    sqC.rotation.z = Math.atan2(cDir.y, cDir.x);
    this.squareCGroup.add(sqC);

    const center = new THREE.Vector3(0.4, bW * 0.45 + 1.0, 0);
    return {
      position: new THREE.Vector3(0.2, center.y + 1.8, 16.5),
      target: center,
    };
  }

  private buildRightTriangleGuides(aStart: THREE.Vector3, corner: THREE.Vector3, bEnd: THREE.Vector3): void {
    // Glowing blueprint legs a (horizontal) and b (vertical)
    this.addGlowingRod(aStart, corner, 0x38bdf8, 0.065);
    this.addGlowingRod(corner, bEnd, 0xfbbf24, 0.065);

    // Right-angle 90-degree square corner marker
    const m = 0.72;
    const pts = [
      new THREE.Vector3(corner.x - m, corner.y, 0.05),
      new THREE.Vector3(corner.x - m, corner.y - m, 0.05),
      new THREE.Vector3(corner.x, corner.y - m, 0.05),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    this.levelGroup.add(new THREE.Line(lineGeo, lineMat));
  }

  private addGlowingRod(p1: THREE.Vector3, p2: THREE.Vector3, colorHex: number, radius: number): void {
    const dist = p1.distanceTo(p2);
    if (dist < 0.001) return;
    const geo = new THREE.CylinderGeometry(radius, radius, dist, 10);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.5,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3().subVectors(p2, p1).normalize()
    );
    this.levelGroup.add(mesh);
  }

  private createElectricalArcs(): void {
    const colors = [0xf43f8e, 0xfda4af, 0xe879f9];
    for (let i = 0; i < 3; i++) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        pts.push(new THREE.Vector3().lerpVectors(this.arcStart, this.arcEnd, k / 12));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: colors[i] });
      const line = new THREE.Line(geo, mat);
      this.levelGroup.add(line);
      this.arcLines.push(line);
    }
  }

  public updateDynamicVisuals(
    level: LevelConfig,
    currentValue: number,
    selectedRouteIndex: number,
    status: 'idle' | 'testing' | 'taut' | 'snapped' | 'slack' | 'zapped'
  ): void {
    if (level.type === 'converse-90') {
      if (this.squareCMat) {
        this.squareCMat.uniforms.uPulse.value = status === 'taut' ? 0.8 : 0.0;
      }
      return;
    }

    // Update target anchor if multiple routes exist
    if (this.routeAnchorPositions.length > 0) {
      const idx = Math.max(0, Math.min(selectedRouteIndex, this.routeAnchorPositions.length - 1));
      this.endAnchor.copy(this.routeAnchorPositions[idx]);
      if (this.routeHighlightRing) {
        this.routeHighlightRing.position.set(this.endAnchor.x, this.endAnchor.y - 1.35, 0);
        const route = level.routes?.[idx];
        (this.routeHighlightRing.material as THREE.MeshBasicMaterial).color.setHex(
          route?.hitsHazard ? 0xf43f8e : 0x38bdf8
        );
      }
    }

    // Clear previous cable & square meshes
    while (this.cableGroup.children.length > 0) this.cableGroup.remove(this.cableGroup.children[0]);
    while (this.squareAGroup.children.length > 0) this.squareAGroup.remove(this.squareAGroup.children[0]);
    while (this.squareBGroup.children.length > 0) this.squareBGroup.remove(this.squareBGroup.children[0]);
    while (this.squareCGroup.children.length > 0) this.squareCGroup.remove(this.squareCGroup.children[0]);

    const diff = currentValue - level.targetValue;
    const isExact = Math.abs(diff) <= level.tolerance;
    const isShort = diff < -level.tolerance;

    // 1. Render glowing 3D geometric squares (a^2, b^2, c^2)
    if (level.type === '3d-box-diagonal') {
      this.rebuildCargoSquares(level, currentValue, isExact, isShort);
    } else {
      this.rebuildRooftopSquares(level, currentValue, isExact, isShort);
    }

    // 2. Render steel cable (taut, drooping slack catenary, strained short, or snapped recoil)
    this.rebuildCableMesh(diff, isExact, isShort, status);
  }

  private rebuildRooftopSquares(
    level: LevelConfig,
    currentValue: number,
    isExact: boolean,
    isShort: boolean
  ): void {
    const aLen = this.startAnchor.distanceTo(this.cornerPoint);
    const bLen = this.cornerPoint.distanceTo(this.endAnchor);
    const cLen = this.startAnchor.distanceTo(this.endAnchor);

    // Keep square scales compact enough to stay cleanly framed in view
    const sqScale = 0.58;
    const aSize = aLen * sqScale;
    const bSize = bLen * sqScale;
    const ratio = Math.max(0.45, Math.min(1.55, currentValue / Math.max(0.5, level.targetValue)));
    const cSize = cLen * sqScale * (level.type === '2d-hypotenuse' ? ratio : 1.0);

    const cColor = isExact ? 0x34d399 : isShort ? 0xfb7185 : 0xfb923c;
    const aColor = level.type === '2d-missing-leg-a' ? cColor : 0x38bdf8;
    const bColor = level.type === '2d-missing-leg-b' ? cColor : 0xfbbf24;

    this.squareAMat = createSquareProofMaterial(aColor, level.a);
    this.squareBMat = createSquareProofMaterial(bColor, level.b);
    this.squareCMat = createSquareProofMaterial(cColor, Math.round(currentValue));

    // Square on leg a (rising above horizontal leg)
    const sqA = new THREE.Mesh(
      new THREE.PlaneGeometry(
        aSize * (level.type === '2d-missing-leg-a' ? ratio : 1),
        aSize * (level.type === '2d-missing-leg-a' ? ratio : 1)
      ),
      this.squareAMat
    );
    sqA.position.set(
      (this.startAnchor.x + this.cornerPoint.x) * 0.5,
      this.startAnchor.y + aSize * 0.52,
      -0.15
    );
    this.squareAGroup.add(sqA);

    // Square on leg b (extending right from vertical drop)
    const sqB = new THREE.Mesh(
      new THREE.PlaneGeometry(
        bSize * (level.type === '2d-missing-leg-b' ? ratio : 1),
        bSize * (level.type === '2d-missing-leg-b' ? ratio : 1)
      ),
      this.squareBMat
    );
    sqB.position.set(
      this.cornerPoint.x + bSize * 0.54,
      (this.cornerPoint.y + this.endAnchor.y) * 0.5,
      -0.15
    );
    this.squareBGroup.add(sqB);

    // Square on hypotenuse c (extending down-left perpendicular to zipline)
    const dir = new THREE.Vector3().subVectors(this.endAnchor, this.startAnchor).normalize();
    const out = new THREE.Vector3(-dir.y, dir.x, 0);
    if (out.y > 0) out.negate(); // point outward below the zipline
    const mid = new THREE.Vector3().addVectors(this.startAnchor, this.endAnchor).multiplyScalar(0.5);
    const sqC = new THREE.Mesh(new THREE.PlaneGeometry(cSize, cSize), this.squareCMat);
    sqC.position.copy(mid).addScaledVector(out, cSize * 0.52);
    sqC.position.z = -0.15;
    sqC.rotation.z = Math.atan2(dir.y, dir.x);
    this.squareCGroup.add(sqC);
  }

  private rebuildCargoSquares(
    level: LevelConfig,
    currentValue: number,
    isExact: boolean,
    isShort: boolean
  ): void {
    const dLen = this.startAnchor.distanceTo(this.cornerPoint);
    const hLen = this.cornerPoint.distanceTo(this.endAnchor);
    const DLen = this.startAnchor.distanceTo(this.endAnchor);
    const ratio = Math.max(0.5, Math.min(1.45, currentValue / Math.max(0.5, level.targetValue)));

    const cColor = isExact ? 0x34d399 : isShort ? 0xfb7185 : 0xfb923c;
    this.squareAMat = createSquareProofMaterial(0x22d3ee, Math.round(level.a));
    this.squareBMat = createSquareProofMaterial(0xfbbf24, level.b);
    this.squareCMat = createSquareProofMaterial(cColor, Math.round(currentValue));

    // Floor diagonal square d^2 resting flat on deck
    const sqD = new THREE.Mesh(new THREE.PlaneGeometry(dLen * 0.45, dLen * 0.45), this.squareAMat);
    sqD.rotation.x = -Math.PI / 2;
    sqD.position.set(0, 0.2, 0);
    this.squareAGroup.add(sqD);

    // Vertical height square h^2 beside the box
    const sqH = new THREE.Mesh(new THREE.PlaneGeometry(hLen * 0.45, hLen * 0.45), this.squareBMat);
    sqH.position.set(this.cornerPoint.x + hLen * 0.28, hLen * 0.5, this.cornerPoint.z);
    this.squareBGroup.add(sqH);

    // Space diagonal square D^2 floating cleanly beside the diagonal
    const sqC = new THREE.Mesh(
      new THREE.PlaneGeometry(DLen * 0.36 * ratio, DLen * 0.36 * ratio),
      this.squareCMat
    );
    const mid = new THREE.Vector3().addVectors(this.startAnchor, this.endAnchor).multiplyScalar(0.5);
    sqC.position.set(mid.x - 2.6, mid.y + 0.5, mid.z + 0.4);
    sqC.rotation.y = 0.32;
    this.squareCGroup.add(sqC);
  }

  private rebuildCableMesh(
    diff: number,
    isExact: boolean,
    isShort: boolean,
    status: 'idle' | 'testing' | 'taut' | 'snapped' | 'slack' | 'zapped'
  ): void {
    if (status === 'snapped') {
      // Two recoiling broken cable halves!
      const pMidL = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.38);
      pMidL.y -= 1.2;
      const pMidR = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.66);
      pMidR.y -= 1.0;
      this.addCableCurve([this.startAnchor, pMidL], 0xfb7185, 0.085);
      this.addCableCurve([this.endAnchor, pMidR], 0xfb7185, 0.085);
      return;
    }

    const color =
      status === 'taut'
        ? 0x34d399
        : status === 'zapped'
          ? 0xf43f8e
          : isShort
            ? 0xfb7185
            : isExact
              ? 0x7dd3fc
              : 0xfb923c;

    // Catenary sag when cable is longer than exact length
    const sagAmount =
      status === 'taut'
        ? 0
        : diff > 0
          ? Math.min(4.8, diff * 0.62 + (status === 'slack' ? 1.1 : 0))
          : 0;

    const pts: THREE.Vector3[] = [];
    const segs = 20;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, t);
      if (sagAmount > 0.01) {
        p.y -= Math.sin(t * Math.PI) * sagAmount;
      } else if (isShort && status === 'idle') {
        // Slight taut vibration visual cue
        p.y += Math.sin(t * Math.PI * 5) * 0.03;
      }
      pts.push(p);
    }

    this.addCableCurve(pts, color, status === 'taut' ? 0.11 : 0.085);
  }

  private addCableCurve(points: THREE.Vector3[], colorHex: number, radius: number): void {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: colorHex,
      emissiveIntensity: 0.95,
      metalness: 0.85,
      roughness: 0.22,
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.cableGroup.add(mesh);
  }

  public triggerEnergySparkZip(): void {
    this.sparkActive = true;
    this.sparkProgress = 0;
    this.sparkOrb.visible = true;
    this.sparkOrb.position.copy(this.startAnchor);
    this.sparkLight.position.copy(this.startAnchor);
    this.sparkLight.color.setHex(0x34d399);
    this.sparkLight.intensity = 16;

    if (this.squareAMat) this.squareAMat.uniforms.uPulse.value = 0.7;
    if (this.squareBMat) this.squareBMat.uniforms.uPulse.value = 0.7;
    if (this.squareCMat) this.squareCMat.uniforms.uPulse.value = 1.0;
  }

  public triggerSnapSparks(electric = false): void {
    this.snapActive = true;
    this.snapTimer = 0.8;
    const origin = new THREE.Vector3().lerpVectors(this.startAnchor, this.endAnchor, 0.5);
    this.spawnBurst(origin, 26, electric ? this.particleMatElectric : this.particleMatHot);
  }

  private spawnBurst(origin: THREE.Vector3, count: number, mat: THREE.Material): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(origin);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          Math.random() * 6 + 1.5,
          (Math.random() - 0.5) * 7
        ),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
      });
    }
  }

  public getPlayerPosition(): { x: number; y: number; z: number } {
    if (!this.riggerInstance) return { x: 0, y: 0, z: 0 };
    return {
      x: Number(this.riggerInstance.position.x.toFixed(2)),
      y: Number(this.riggerInstance.position.y.toFixed(2)),
      z: Number(this.riggerInstance.position.z.toFixed(2)),
    };
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // Gentle idle motion on rigger checking tension gauge
    if (this.riggerInstance) {
      this.riggerInstance.position.y = this.riggerBaseY + Math.sin(this.elapsed * 2.4) * 0.025;
    }

    // Animate live electrical arc lightning bolts
    if (this.hasActiveHazard && this.arcLines.length > 0) {
      for (let i = 0; i < this.arcLines.length; i++) {
        const line = this.arcLines[i];
        const pos = line.geometry.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          const t = k / (pos.count - 1);
          const p = new THREE.Vector3().lerpVectors(this.arcStart, this.arcEnd, t);
          if (k > 0 && k < pos.count - 1) {
            const jitter = Math.sin(this.elapsed * 32 + k * 2.7 + i * 1.9) * 0.34;
            const jitterY = Math.cos(this.elapsed * 28 + k * 3.1 + i) * 0.28;
            p.x += jitter;
            p.y += jitterY;
          }
          pos.setXYZ(k, p.x, p.y, p.z);
        }
        pos.needsUpdate = true;
      }
    }

    // Animate bright energy spark zipping end-to-end along steel cable
    if (this.sparkActive) {
      this.sparkProgress += dt * 1.35;
      if (this.sparkProgress >= 1.0) {
        this.sparkProgress = 1.0;
        this.sparkActive = false;
        this.sparkOrb.visible = false;
        this.sparkLight.intensity = 0;
        this.spawnBurst(this.endAnchor, 18, this.particleMatCyan);
      } else {
        const pos = new THREE.Vector3().lerpVectors(
          this.startAnchor,
          this.endAnchor,
          this.sparkProgress
        );
        this.sparkOrb.position.copy(pos);
        this.sparkLight.position.copy(pos);
        const s = 1.0 + Math.sin(this.elapsed * 40) * 0.25;
        this.sparkOrb.scale.setScalar(s);

        if (Math.random() < 0.65) {
          this.spawnBurst(pos, 1, this.particleMatCyan);
        }
      }
    }

    if (this.snapActive) {
      this.snapTimer -= dt;
      if (this.snapTimer <= 0) this.snapActive = false;
    }

    // Update spark particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const scale = Math.max(0.01, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }

    // Pulse completed skyline squares gently
    this.completedSquaresGroup.children.forEach((child, idx) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.ShaderMaterial) {
        child.material.uniforms.uPulse.value = 0.15 + 0.15 * Math.sin(this.elapsed * 2.0 + idx);
      }
    });
  }
}
