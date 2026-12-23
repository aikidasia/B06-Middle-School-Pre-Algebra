import * as THREE from 'three';

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  scale: THREE.Vector3;
  age: number;
  maxAge: number;
}

const CONFETTI_COUNT = 120;
const PASTEL_PALETTE = [
  0xff8fab, // blush pink
  0x7fd8be, // mint
  0xffe066, // buttercup
  0xb8a9f5, // lavender
  0x8ecae6, // sky blue
  0xffb5a7, // peach
];

const WASTE_PALETTE = [
  0xd8b892, // kraft scrap
  0xc9a378,
  0xe4c7a4,
];

export class ConfettiSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly particles: Particle[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor() {
    const geo = new THREE.PlaneGeometry(0.22, 0.12);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, CONFETTI_COUNT);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const color = new THREE.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        scale: new THREE.Vector3(1, 1, 1),
        age: 0,
        maxAge: 2,
      });
      color.setHex(PASTEL_PALETTE[i % PASTEL_PALETTE.length]);
      this.mesh.setColorAt(i, color);
      this.dummy.position.set(0, -10, 0);
      this.dummy.scale.set(0.001, 0.001, 0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burstCelebration(originY = 1.6): void {
    const color = new THREE.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 2.4 + Math.random() * 4.2;
      p.active = true;
      p.pos.set((Math.random() - 0.5) * 0.6, originY + Math.random() * 0.4, (Math.random() - 0.5) * 0.6);
      p.vel.set(Math.cos(angle) * speed, 3.8 + Math.random() * 4.0, Math.sin(angle) * speed);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      const isRibbon = i % 5 === 0;
      p.scale.set(isRibbon ? 1.8 : 1.0, isRibbon ? 0.65 : 1.0, 1.0);
      p.age = 0;
      p.maxAge = 2.4 + Math.random() * 1.4;
      color.setHex(PASTEL_PALETTE[i % PASTEL_PALETTE.length]);
      this.mesh.setColorAt(i, color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burstWasteScraps(excessCount: number): void {
    const count = Math.min(CONFETTI_COUNT, Math.max(16, excessCount * 3));
    const color = new THREE.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      if (i >= count) {
        p.active = false;
        this.dummy.position.set(0, -10, 0);
        this.dummy.scale.set(0.001, 0.001, 0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.active = true;
      p.pos.set((Math.random() - 0.5) * 2.8, 2.8 + Math.random() * 1.0, (Math.random() - 0.5) * 2.8);
      p.vel.set((Math.random() - 0.5) * 1.4, -0.4 - Math.random() * 0.8, (Math.random() - 0.5) * 1.4);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
      p.scale.set(1.5, 1.2, 1.0);
      p.age = 0;
      p.maxAge = 2.6;
      color.setHex(WASTE_PALETTE[i % WASTE_PALETTE.length]);
      this.mesh.setColorAt(i, color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public clear(): void {
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -10, 0);
      this.dummy.scale.set(0.001, 0.001, 0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.dummy.position.set(0, -10, 0);
        this.dummy.scale.set(0.001, 0.001, 0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      // Gravity + gentle air flutter
      p.vel.y -= 6.8 * dt;
      p.vel.x *= Math.pow(0.45, dt);
      p.vel.z *= Math.pow(0.45, dt);
      p.pos.addScaledVector(p.vel, dt);

      // Rest on the workbench mat
      if (p.pos.y < 0.06) {
        p.pos.y = 0.06;
        p.vel.set(0, 0, 0);
        p.rot.x = Math.PI / 2;
        p.rotVel.set(0, 0, 0);
      } else {
        p.rot.x += p.rotVel.x * dt;
        p.rot.y += p.rotVel.y * dt;
        p.rot.z += p.rotVel.z * dt;
      }

      const fade = p.age > p.maxAge - 0.5 ? Math.max(0.001, (p.maxAge - p.age) / 0.5) : 1;
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.copy(p.rot);
      this.dummy.scale.set(p.scale.x * fade, p.scale.y * fade, fade);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
