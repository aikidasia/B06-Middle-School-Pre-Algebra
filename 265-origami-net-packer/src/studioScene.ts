import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { NetRig } from './netBuilder';
import { ConfettiSystem } from './confetti';
import type { FaceSpec, LevelConfig, WrapPattern } from './types';

export interface StudioCallbacks {
  onFaceHover: (face: FaceSpec | null, screenX: number, screenY: number) => void;
  onFaceClick: (face: FaceSpec, screenX: number, screenY: number) => void;
}

function createCuttingMatTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Soft sage-mint self-healing cutting mat
  ctx.fillStyle = '#c8e4d8';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper-grain speckle
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 900; i++) {
    const x = (i * 197) % w;
    const y = (i * 313) % h;
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer studio border
  const pad = 42;
  ctx.strokeStyle = 'rgba(47, 107, 86, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Fine 1 cm grid lines
  const step = 40;
  ctx.beginPath();
  for (let x = pad; x <= w - pad; x += step) {
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
  }
  for (let y = pad; y <= h - pad; y += step) {
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
  }
  ctx.strokeStyle = 'rgba(47, 107, 86, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Major 2 cm grid lines
  ctx.beginPath();
  for (let x = pad; x <= w - pad; x += step * 2) {
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
  }
  for (let y = pad; y <= h - pad; y += step * 2) {
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
  }
  ctx.strokeStyle = 'rgba(47, 107, 86, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Subtle cm ticks along bottom & left border
  ctx.fillStyle = 'rgba(35, 86, 68, 0.65)';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  let cm = 0;
  for (let x = pad; x <= w - pad; x += step * 2) {
    ctx.fillText(`${cm}`, x, h - 18);
    cm += 2;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class StudioScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly confetti: ConfettiSystem;

  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: StudioCallbacks;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly texLoader = new THREE.TextureLoader();
  private readonly gltfLoader = new GLTFLoader();

  private cardboardMat!: THREE.MeshStandardMaterial;
  private cardboardEdgeMat!: THREE.MeshStandardMaterial;
  private wrapMaterials!: Record<WrapPattern, THREE.MeshStandardMaterial>;

  private readonly stagePivot = new THREE.Group();
  private netRig: NetRig | null = null;
  private ribbonBow: THREE.Object3D | null = null;
  private bowPopT = 0;
  private bowVisible = false;

  private foldTarget = 1;
  private foldCurrent = 1;
  private inspectMode: 'none' | 'celebrate' | 'missed_face' = 'none';
  private inspectTime = 0;
  private hoveredFaceId: string | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;
  private interactionEnabled = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, callbacks: StudioCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf6efe6);
    this.scene.fog = new THREE.Fog(0xf6efe6, 18, 34);

    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
    this.camera.position.set(7.4, 6.8, 8.0);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.12;
    this.controls.minDistance = 5.4;
    this.controls.maxDistance = 15.5;
    this.controls.target.set(0.85, 0.45, 0.15);
    this.controls.update();

    this.setupLights();
    this.setupMaterials();
    this.setupWorkbench();

    this.scene.add(this.stagePivot);
    this.confetti = new ConfettiSystem();
    this.scene.add(this.confetti.mesh);

    this.bindEvents();
    this.resize();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8c3aa, 1.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff6e8, 2.25);
    key.position.set(6.5, 11.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 26;
    const d = 7.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xe7f4ff, 0.72);
    fill.position.set(-7, 5, -5);
    this.scene.add(fill);
  }

  private loadWrapTexture(path: string): THREE.Texture {
    const tex = this.texLoader.load(path);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  private setupMaterials(): void {
    const cardTex = this.loadWrapTexture('assets/textures/cardboard.jpg');
    this.cardboardMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      color: 0xf4dec0,
      roughness: 0.86,
      metalness: 0.0,
    });
    this.cardboardEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xb99268,
      roughness: 0.9,
      metalness: 0.0,
    });

    this.wrapMaterials = {
      polka: new THREE.MeshStandardMaterial({
        map: this.loadWrapTexture('assets/textures/wrap_polka.jpg'),
        roughness: 0.52,
        metalness: 0.02,
      }),
      stripes: new THREE.MeshStandardMaterial({
        map: this.loadWrapTexture('assets/textures/wrap_stripes.jpg'),
        roughness: 0.52,
        metalness: 0.02,
      }),
      stars: new THREE.MeshStandardMaterial({
        map: this.loadWrapTexture('assets/textures/wrap_stars.jpg'),
        roughness: 0.50,
        metalness: 0.03,
      }),
      gingham: new THREE.MeshStandardMaterial({
        map: this.loadWrapTexture('assets/textures/wrap_gingham.jpg'),
        roughness: 0.54,
        metalness: 0.02,
      }),
    };
  }

  private setupWorkbench(): void {
    const woodTex = this.loadWrapTexture('assets/textures/wood_table.jpg');
    woodTex.repeat.set(3, 3);
    const deskGeo = new THREE.BoxGeometry(22, 0.8, 16);
    const deskMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.68,
      metalness: 0.02,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.set(0, -0.4, 0);
    desk.receiveShadow = true;
    this.scene.add(desk);

    // Self-healing mint cutting mat
    const matTex = createCuttingMatTexture();
    const matGeo = new THREE.BoxGeometry(9.6, 0.03, 7.2);
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.72,
      metalness: 0.0,
    });
    const cuttingMat = new THREE.Mesh(matGeo, matMaterial);
    cuttingMat.position.set(0, 0.015, 0.15);
    cuttingMat.receiveShadow = true;
    this.scene.add(cuttingMat);
  }

  public async loadModelsAndWarmup(): Promise<void> {
    const loadGlb = (url: string): Promise<THREE.Group | null> =>
      new Promise((resolve) => {
        this.gltfLoader.load(
          url,
          (gltf) => {
            gltf.scene.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
              }
            });
            resolve(gltf.scene);
          },
          undefined,
          () => resolve(null)
        );
      });

    const [props, bow] = await Promise.all([
      loadGlb('assets/models/studio_props.glb'),
      loadGlb('assets/models/ribbon_bow.glb'),
    ]);

    if (props) {
      props.position.set(0, 0.0, 0.25);
      this.scene.add(props);
    }

    if (bow) {
      bow.scale.setScalar(0.85);
      bow.visible = false;
      this.ribbonBow = bow;
      this.stagePivot.add(bow);
    }

    await this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  public loadLevel(level: LevelConfig): void {
    if (this.netRig) {
      this.stagePivot.remove(this.netRig.root);
      this.netRig.dispose();
      this.netRig = null;
    }

    this.stagePivot.position.set(0, 0, 0);
    this.stagePivot.rotation.set(0, 0, 0);
    this.inspectMode = 'none';
    this.inspectTime = 0;
    this.bowVisible = false;
    this.bowPopT = 0;
    if (this.ribbonBow) {
      this.ribbonBow.visible = false;
    }
    this.confetti.clear();

    this.netRig = new NetRig(level, {
      cardboard: this.cardboardMat,
      cardboardEdge: this.cardboardEdgeMat,
      wrap: this.wrapMaterials[level.wrapPattern],
    });
    this.stagePivot.add(this.netRig.root);

    // Start folded at 1.0 (3D box) so player enjoys unfolding it!
    this.foldCurrent = 1;
    this.foldTarget = 1;
    this.netRig.setFold(1);
    this.hoveredFaceId = null;
  }

  public setInteractionEnabled(enabled: boolean): void {
    this.interactionEnabled = enabled;
    if (!enabled) {
      this.hoveredFaceId = null;
      this.netRig?.setFaceHovered(null);
      this.callbacks.onFaceHover(null, 0, 0);
    }
  }

  public setFoldTarget(t: number, immediate = false): void {
    this.foldTarget = Math.max(0, Math.min(1, t));
    if (immediate) {
      this.foldCurrent = this.foldTarget;
      this.netRig?.setFold(this.foldCurrent);
    }
    if (this.foldTarget < 0.95 && this.inspectMode !== 'none') {
      this.inspectMode = 'none';
      this.bowVisible = false;
      if (this.ribbonBow) this.ribbonBow.visible = false;
    }
  }

  public getFoldCurrent(): number {
    return this.foldCurrent;
  }

  public setFaceMeasured(faceId: string, measured: boolean): void {
    this.netRig?.setFaceMeasured(faceId, measured);
  }

  public highlightMissedFaces(missedIds: string[]): void {
    this.netRig?.highlightMissedFaces(missedIds);
  }

  public triggerCelebrate(): void {
    this.foldTarget = 1;
    this.inspectMode = 'celebrate';
    this.inspectTime = 0;
    this.bowVisible = true;
    this.bowPopT = 0;
    if (this.ribbonBow && this.netRig) {
      this.ribbonBow.visible = true;
      this.ribbonBow.position.set(0, this.netRig.closedTopY, 0);
      this.ribbonBow.scale.setScalar(0.01);
    }
    this.confetti.burstCelebration((this.netRig?.closedTopY ?? 1.4) + 0.35);
  }

  public triggerMissedInspect(): void {
    this.foldTarget = 1;
    this.inspectMode = 'missed_face';
    this.inspectTime = 0;
    this.bowVisible = false;
    if (this.ribbonBow) this.ribbonBow.visible = false;
  }

  public triggerWasteScraps(excessCm2: number): void {
    this.foldTarget = 1;
    this.inspectMode = 'none';
    this.confetti.burstWasteScraps(excessCm2);
  }

  public setCameraPreset(preset: 'iso' | 'top' | 'back'): void {
    if (preset === 'top') {
      this.camera.position.set(0.01, 10.6, 2.2);
      this.controls.target.set(0, 0.1, 0);
    } else if (preset === 'back') {
      this.camera.position.set(-6.4, 5.8, -7.2);
      this.controls.target.set(0, 0.5, 0);
    } else {
      this.camera.position.set(6.8, 6.6, 7.6);
      this.controls.target.set(0, 0.5, 0);
    }
    this.controls.update();
  }

  public step(dt: number): void {
    // Smooth fold animation
    const diff = this.foldTarget - this.foldCurrent;
    if (Math.abs(diff) > 0.0005) {
      this.foldCurrent += diff * Math.min(1, dt * 6.5);
      if (Math.abs(this.foldTarget - this.foldCurrent) < 0.001) {
        this.foldCurrent = this.foldTarget;
      }
      this.netRig?.setFold(this.foldCurrent);
    }

    // Inspect / showcase turntable animations
    if (this.inspectMode === 'celebrate') {
      this.inspectTime += dt;
      const lift = Math.min(0.28, this.inspectTime * 0.65);
      this.stagePivot.position.y = THREE.MathUtils.lerp(this.stagePivot.position.y, lift, Math.min(1, dt * 6));
      this.stagePivot.rotation.y += dt * 0.55;
      this.stagePivot.rotation.x = THREE.MathUtils.lerp(this.stagePivot.rotation.x, 0, Math.min(1, dt * 6));
      if (this.ribbonBow && this.bowVisible && this.foldCurrent > 0.85) {
        this.bowPopT = Math.min(1, this.bowPopT + dt * 3.2);
        // Overshoot spring bounce
        const s = 0.85 * (1 + Math.sin(this.bowPopT * Math.PI) * 0.25 * (1 - this.bowPopT)) * this.bowPopT;
        this.ribbonBow.scale.setScalar(Math.max(0.01, s));
      }
    } else if (this.inspectMode === 'missed_face') {
      this.inspectTime += dt;
      // Gently lift & tilt the box so bare cardboard on the bottom/back is unmistakably visible!
      const targetY = 1.05;
      const targetTiltX = Math.sin(this.inspectTime * 1.6) * 0.58 + 0.35;
      this.stagePivot.position.y = THREE.MathUtils.lerp(this.stagePivot.position.y, targetY, Math.min(1, dt * 4.5));
      this.stagePivot.rotation.y += dt * 0.9;
      this.stagePivot.rotation.x = THREE.MathUtils.lerp(this.stagePivot.rotation.x, targetTiltX, Math.min(1, dt * 4));
    } else {
      this.stagePivot.position.y = THREE.MathUtils.lerp(this.stagePivot.position.y, 0, Math.min(1, dt * 7));
      this.stagePivot.rotation.y = THREE.MathUtils.lerp(this.stagePivot.rotation.y, 0, Math.min(1, dt * 7));
      this.stagePivot.rotation.x = THREE.MathUtils.lerp(this.stagePivot.rotation.x, 0, Math.min(1, dt * 7));
    }

    this.confetti.update(dt);
    this.controls.update();
  }

  public render(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private raycastFace(clientX: number, clientY: number): FaceSpec | null {
    if (!this.netRig) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.netRig.meshes, false);
    if (hits.length === 0) return null;
    const faceId = hits[0].object.userData?.faceId as string | undefined;
    if (!faceId) return null;
    return this.netRig.faces.get(faceId)?.spec ?? null;
  }

  private bindEvents(): void {
    const onPointerMove = (e: PointerEvent) => {
      if (!this.interactionEnabled) return;
      const face = this.raycastFace(e.clientX, e.clientY);
      const nextId = face?.id ?? null;
      if (nextId !== this.hoveredFaceId) {
        this.hoveredFaceId = nextId;
        this.netRig?.setFaceHovered(nextId);
      }
      this.canvas.style.cursor = face ? 'pointer' : 'grab';
      this.callbacks.onFaceHover(face, e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.interactionEnabled || !this.pointerDownPos) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      this.pointerDownPos = null;
      if (dist > 8) return; // was an orbit drag
      const face = this.raycastFace(e.clientX, e.clientY);
      if (face) {
        this.callbacks.onFaceClick(face, e.clientX, e.clientY);
      }
    };

    const onResize = () => this.resize();
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('resize', onResize);
  }
}
