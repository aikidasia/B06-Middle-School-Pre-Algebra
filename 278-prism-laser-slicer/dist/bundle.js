var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/eventemitter3/index.js
var require_eventemitter3 = __commonJS({
  "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
    "use strict";
    var has = Object.prototype.hasOwnProperty;
    var prefix = "~";
    function Events() {
    }
    if (Object.create) {
      Events.prototype = /* @__PURE__ */ Object.create(null);
      if (!new Events().__proto__) prefix = false;
    }
    function EE(fn, context, once) {
      this.fn = fn;
      this.context = context;
      this.once = once || false;
    }
    function addListener(emitter, event, fn, context, once) {
      if (typeof fn !== "function") {
        throw new TypeError("The listener must be a function");
      }
      var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
      if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
      else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
      else emitter._events[evt] = [emitter._events[evt], listener];
      return emitter;
    }
    function clearEvent(emitter, evt) {
      if (--emitter._eventsCount === 0) emitter._events = new Events();
      else delete emitter._events[evt];
    }
    function EventEmitter2() {
      this._events = new Events();
      this._eventsCount = 0;
    }
    EventEmitter2.prototype.eventNames = function eventNames() {
      var names = [], events, name;
      if (this._eventsCount === 0) return names;
      for (name in events = this._events) {
        if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
      }
      if (Object.getOwnPropertySymbols) {
        return names.concat(Object.getOwnPropertySymbols(events));
      }
      return names;
    };
    EventEmitter2.prototype.listeners = function listeners(event) {
      var evt = prefix ? prefix + event : event, handlers = this._events[evt];
      if (!handlers) return [];
      if (handlers.fn) return [handlers.fn];
      for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
        ee[i] = handlers[i].fn;
      }
      return ee;
    };
    EventEmitter2.prototype.listenerCount = function listenerCount(event) {
      var evt = prefix ? prefix + event : event, listeners = this._events[evt];
      if (!listeners) return 0;
      if (listeners.fn) return 1;
      return listeners.length;
    };
    EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
      var evt = prefix ? prefix + event : event;
      if (!this._events[evt]) return false;
      var listeners = this._events[evt], len = arguments.length, args, i;
      if (listeners.fn) {
        if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
        switch (len) {
          case 1:
            return listeners.fn.call(listeners.context), true;
          case 2:
            return listeners.fn.call(listeners.context, a1), true;
          case 3:
            return listeners.fn.call(listeners.context, a1, a2), true;
          case 4:
            return listeners.fn.call(listeners.context, a1, a2, a3), true;
          case 5:
            return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
          case 6:
            return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
        }
        for (i = 1, args = new Array(len - 1); i < len; i++) {
          args[i - 1] = arguments[i];
        }
        listeners.fn.apply(listeners.context, args);
      } else {
        var length = listeners.length, j;
        for (i = 0; i < length; i++) {
          if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
          switch (len) {
            case 1:
              listeners[i].fn.call(listeners[i].context);
              break;
            case 2:
              listeners[i].fn.call(listeners[i].context, a1);
              break;
            case 3:
              listeners[i].fn.call(listeners[i].context, a1, a2);
              break;
            case 4:
              listeners[i].fn.call(listeners[i].context, a1, a2, a3);
              break;
            default:
              if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                args[j - 1] = arguments[j];
              }
              listeners[i].fn.apply(listeners[i].context, args);
          }
        }
      }
      return true;
    };
    EventEmitter2.prototype.on = function on(event, fn, context) {
      return addListener(this, event, fn, context, false);
    };
    EventEmitter2.prototype.once = function once(event, fn, context) {
      return addListener(this, event, fn, context, true);
    };
    EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
      var evt = prefix ? prefix + event : event;
      if (!this._events[evt]) return this;
      if (!fn) {
        clearEvent(this, evt);
        return this;
      }
      var listeners = this._events[evt];
      if (listeners.fn) {
        if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
          clearEvent(this, evt);
        }
      } else {
        for (var i = 0, events = [], length = listeners.length; i < length; i++) {
          if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
            events.push(listeners[i]);
          }
        }
        if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
        else clearEvent(this, evt);
      }
      return this;
    };
    EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
      var evt;
      if (event) {
        evt = prefix ? prefix + event : event;
        if (this._events[evt]) clearEvent(this, evt);
      } else {
        this._events = new Events();
        this._eventsCount = 0;
      }
      return this;
    };
    EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
    EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
    EventEmitter2.prefixed = prefix;
    EventEmitter2.EventEmitter = EventEmitter2;
    if ("undefined" !== typeof module) {
      module.exports = EventEmitter2;
    }
  }
});

// src/main.ts
import * as THREE4 from "three";

// src/scene/studioScene.ts
import * as THREE3 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// src/math/polyhedron.ts
import * as THREE from "three";
var SOLID_LABELS = {
  rectangular_prism: "Right Rectangular Prism",
  triangular_prism: "Right Triangular Prism",
  hexagonal_prism: "Right Hexagonal Prism",
  square_pyramid: "Square Pyramid",
  triangular_pyramid: "Triangular Pyramid"
};
var EPS = 1e-4;
function planeConfigToNormalOffset(cfg) {
  const pitchRad = THREE.MathUtils.degToRad(cfg.pitch);
  const yawRad = THREE.MathUtils.degToRad(cfg.yaw);
  const euler = new THREE.Euler(pitchRad, yawRad, 0, "YXZ");
  const quaternion = new THREE.Quaternion().setFromEuler(euler);
  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion).normalize();
  return { normal, offset: cfg.offset, quaternion };
}
function planeAngleDeltaDeg(a, b) {
  const na = planeConfigToNormalOffset(a).normal;
  const nb = planeConfigToNormalOffset(b).normal;
  const dot = Math.min(1, Math.abs(na.dot(nb)));
  return THREE.MathUtils.radToDeg(Math.acos(dot));
}
function transformPolyhedron(poly, matrix) {
  return {
    faces: poly.faces.map((face) => face.map((v) => v.clone().applyMatrix4(matrix)))
  };
}
function orientFacesOutward(faces) {
  const centroid = new THREE.Vector3();
  let count = 0;
  for (const f of faces) {
    for (const v of f) {
      centroid.add(v);
      count++;
    }
  }
  if (count > 0) centroid.divideScalar(count);
  return faces.map((f) => {
    const faceCenter = new THREE.Vector3();
    for (const v of f) faceCenter.add(v);
    faceCenter.divideScalar(f.length);
    const e1 = new THREE.Vector3().subVectors(f[1], f[0]);
    const e2 = new THREE.Vector3().subVectors(f[2], f[0]);
    const n = new THREE.Vector3().crossVectors(e1, e2);
    const outward = new THREE.Vector3().subVectors(faceCenter, centroid);
    if (n.dot(outward) < 0) {
      return [...f].reverse();
    }
    return f;
  });
}
function createRightPrism(basePtsXZ, height) {
  const halfH = height * 0.5;
  const n = basePtsXZ.length;
  const bottom = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, -halfH, z));
  const top = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, halfH, z));
  const faces = [];
  faces.push(top.map((v) => v.clone()));
  faces.push([...bottom].reverse().map((v) => v.clone()));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([bottom[i].clone(), bottom[j].clone(), top[j].clone(), top[i].clone()]);
  }
  return { faces: orientFacesOutward(faces) };
}
function createRightPyramid(basePtsXZ, height) {
  const yBase = -height * 0.42;
  const yApex = height * 0.58;
  const n = basePtsXZ.length;
  const base = basePtsXZ.map(([x, z]) => new THREE.Vector3(x, yBase, z));
  const apex = new THREE.Vector3(0, yApex, 0);
  const faces = [];
  faces.push([...base].reverse().map((v) => v.clone()));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([base[i].clone(), base[j].clone(), apex.clone()]);
  }
  return { faces: orientFacesOutward(faces) };
}
function createSolidPolyhedron(type, scale = 1) {
  let poly;
  switch (type) {
    case "rectangular_prism": {
      const w = 0.92;
      const d = 0.68;
      poly = createRightPrism(
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d]
        ],
        2.05
      );
      break;
    }
    case "triangular_prism": {
      const r = 1.18;
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * Math.PI / 3 - Math.PI / 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPrism(pts, 2.05);
      break;
    }
    case "hexagonal_prism": {
      const r = 1.08;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPrism(pts, 1.98);
      break;
    }
    case "square_pyramid": {
      const s = 1.02;
      poly = createRightPyramid(
        [
          [-s, -s],
          [s, -s],
          [s, s],
          [-s, s]
        ],
        2.25
      );
      break;
    }
    case "triangular_pyramid": {
      const r = 1.28;
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * Math.PI / 3 - Math.PI / 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      poly = createRightPyramid(pts, 2.25);
      break;
    }
  }
  if (scale !== 1) {
    const m = new THREE.Matrix4().makeScale(scale, scale, scale);
    return transformPolyhedron(poly, m);
  }
  return poly;
}
function clipPolygonByPlane(face, normal, offset, keepPositive, capCollector) {
  const out = [];
  const sign = keepPositive ? 1 : -1;
  const n = face.length;
  for (let i = 0; i < n; i++) {
    const curr = face[i];
    const next = face[(i + 1) % n];
    const dCurr = (curr.dot(normal) - offset) * sign;
    const dNext = (next.dot(normal) - offset) * sign;
    const currIn = dCurr >= -EPS;
    const nextIn = dNext >= -EPS;
    if (currIn) {
      out.push(curr.clone());
      if (Math.abs(dCurr) <= EPS && capCollector) {
        capCollector.push(curr.clone());
      }
    }
    if (dCurr > EPS && dNext < -EPS || dCurr < -EPS && dNext > EPS) {
      const t = dCurr / (dCurr - dNext);
      const inter = new THREE.Vector3().lerpVectors(curr, next, t);
      out.push(inter);
      if (capCollector) capCollector.push(inter.clone());
    }
  }
  const cleaned = [];
  for (const v of out) {
    if (cleaned.length === 0 || cleaned[cleaned.length - 1].distanceTo(v) > 1e-3) {
      cleaned.push(v);
    }
  }
  if (cleaned.length > 1 && cleaned[0].distanceTo(cleaned[cleaned.length - 1]) <= 1e-3) {
    cleaned.pop();
  }
  return cleaned;
}
function buildPlaneBasis(normal) {
  const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(ref, normal).normalize();
  const v = new THREE.Vector3().crossVectors(normal, u).normalize();
  return { u, v };
}
function polygonArea2D(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
}
function simplifyPolygonLoop(pts3D, pts2D) {
  let a3 = [...pts3D];
  let a2 = [...pts2D];
  let changed = true;
  while (changed && a2.length > 3) {
    changed = false;
    for (let i = 0; i < a2.length; i++) {
      const j = (i + 1) % a2.length;
      if (a2[i].distanceTo(a2[j]) < 0.055) {
        a2[i] = a2[i].clone().add(a2[j]).multiplyScalar(0.5);
        a3[i] = a3[i].clone().add(a3[j]).multiplyScalar(0.5);
        a2.splice(j, 1);
        a3.splice(j, 1);
        changed = true;
        break;
      }
    }
  }
  changed = true;
  while (changed && a2.length > 3) {
    changed = false;
    for (let i = 0; i < a2.length; i++) {
      const prev = a2[(i - 1 + a2.length) % a2.length];
      const curr = a2[i];
      const next = a2[(i + 1) % a2.length];
      const e1 = new THREE.Vector2().subVectors(curr, prev).normalize();
      const e2 = new THREE.Vector2().subVectors(next, curr).normalize();
      if (e1.dot(e2) > Math.cos(THREE.MathUtils.degToRad(5))) {
        a2.splice(i, 1);
        a3.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return { pts3D: a3, pts2D: a2 };
}
function classifyPolygon2D(pts) {
  const n = pts.length;
  if (n <= 3) {
    return { shape: "triangle", label: "Triangle" };
  }
  if (n === 4) {
    const edges = [
      new THREE.Vector2().subVectors(pts[1], pts[0]),
      new THREE.Vector2().subVectors(pts[2], pts[1]),
      new THREE.Vector2().subVectors(pts[3], pts[2]),
      new THREE.Vector2().subVectors(pts[0], pts[3])
    ];
    const lens = edges.map((e) => e.length());
    const dirs = edges.map((e) => e.clone().normalize());
    let allRightAngles = true;
    for (let i = 0; i < 4; i++) {
      const dot = Math.abs(dirs[i].dot(dirs[(i + 1) % 4]));
      if (dot > Math.sin(THREE.MathUtils.degToRad(9.5))) {
        allRightAngles = false;
        break;
      }
    }
    if (allRightAngles) {
      const minLen = Math.min(...lens);
      const maxLen = Math.max(...lens);
      const isSquare = maxLen - minLen <= maxLen * 0.12;
      return {
        shape: "rectangle",
        label: isSquare ? "Square (Rectangle)" : "Rectangle"
      };
    }
    return { shape: "trapezoid", label: "Trapezoid" };
  }
  if (n === 5) {
    return { shape: "pentagon", label: "Pentagon" };
  }
  return { shape: "hexagon", label: "Hexagon" };
}
function slicePolyhedron(poly, cfg) {
  const { normal, offset } = planeConfigToNormalOffset(cfg);
  const posFaces = [];
  const negFaces = [];
  const rawCapPoints = [];
  for (const face of poly.faces) {
    const pFace = clipPolygonByPlane(face, normal, offset, true, rawCapPoints);
    if (pFace.length >= 3) posFaces.push(pFace);
    const nFace = clipPolygonByPlane(face, normal, offset, false);
    if (nFace.length >= 3) negFaces.push(nFace);
  }
  const uniqueCap = [];
  for (const pt of rawCapPoints) {
    if (!uniqueCap.some((u2) => u2.distanceTo(pt) < 0.015)) {
      uniqueCap.push(pt);
    }
  }
  if (uniqueCap.length < 3 || posFaces.length === 0 || negFaces.length === 0) {
    return {
      hasIntersection: false,
      positive: { faces: posFaces },
      negative: { faces: negFaces },
      crossSection: null
    };
  }
  const center = new THREE.Vector3();
  for (const p of uniqueCap) center.add(p);
  center.divideScalar(uniqueCap.length);
  const { u, v } = buildPlaneBasis(normal);
  const projected = uniqueCap.map((p) => {
    const rel = new THREE.Vector3().subVectors(p, center);
    const x = rel.dot(u);
    const y = rel.dot(v);
    return { p, v2: new THREE.Vector2(x, y), angle: Math.atan2(y, x) };
  });
  projected.sort((a, b) => a.angle - b.angle);
  const simplified = simplifyPolygonLoop(
    projected.map((item) => item.p),
    projected.map((item) => item.v2)
  );
  const area = polygonArea2D(simplified.pts2D);
  if (simplified.pts2D.length < 3 || area < 0.03) {
    return {
      hasIntersection: false,
      positive: { faces: posFaces },
      negative: { faces: negFaces },
      crossSection: null
    };
  }
  const { shape, label } = classifyPolygon2D(simplified.pts2D);
  const capCCW = simplified.pts3D.map((p) => p.clone());
  const capCW = [...capCCW].reverse();
  negFaces.push(capCCW);
  posFaces.push(capCW);
  return {
    hasIntersection: true,
    positive: { faces: posFaces },
    negative: { faces: negFaces },
    crossSection: {
      vertices3D: simplified.pts3D,
      vertices2D: simplified.pts2D,
      shape,
      label,
      normal,
      center,
      area
    }
  };
}
function buildPolyhedronMeshes(poly) {
  const positions = [];
  const edgePositions = [];
  for (const face of poly.faces) {
    if (face.length < 3) continue;
    const p0 = face[0];
    for (let i = 1; i < face.length - 1; i++) {
      const p1 = face[i];
      const p2 = face[i + 1];
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      edgePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  meshGeo.computeVertexNormals();
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePositions, 3));
  return { meshGeo, edgeGeo };
}
function buildCrossSectionGeometry(cs) {
  const pts = cs.vertices3D;
  const fillPos = [];
  for (let i = 1; i < pts.length - 1; i++) {
    fillPos.push(
      pts[0].x,
      pts[0].y,
      pts[0].z,
      pts[i].x,
      pts[i].y,
      pts[i].z,
      pts[i + 1].x,
      pts[i + 1].y,
      pts[i + 1].z
    );
  }
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute("position", new THREE.Float32BufferAttribute(fillPos, 3));
  fillGeo.computeVertexNormals();
  const borderPos = [];
  for (const p of pts) {
    borderPos.push(p.x, p.y, p.z);
  }
  const borderGeo = new THREE.BufferGeometry();
  borderGeo.setAttribute("position", new THREE.Float32BufferAttribute(borderPos, 3));
  return { fillGeo, borderGeo };
}

// src/scene/shaderWarmup.ts
import * as THREE2 from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  composer
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE2.Light) liveVisibleLights.add(obj);
  });
  const prevTarget = renderer.getRenderTarget();
  const usesOffscreenPass = composer !== void 0 && composer.passes.filter((pass) => pass.enabled).length > 1;
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE2.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE2.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    if (usesOffscreenPass && composer) {
      renderer.setRenderTarget(composer.readBuffer);
    }
    await renderer.compileAsync(scene, camera);
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    if (composer) composer.render();
    else renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}

// src/scene/studioScene.ts
var CRYSTAL_CENTER_Y = 2.25;
var StudioScene = class {
  renderer;
  scene;
  camera;
  controls;
  composer;
  bloomPass;
  crystalStage = new THREE3.Group();
  intactGroup = new THREE3.Group();
  innerPreviewGroup = new THREE3.Group();
  splitGroup = new THREE3.Group();
  posHalfGroup = new THREE3.Group();
  negHalfGroup = new THREE3.Group();
  crossSectionGroup = new THREE3.Group();
  previewLoopGroup = new THREE3.Group();
  planePivot = new THREE3.Group();
  laserPlaneMat;
  laserSweepMesh;
  laserSweepMat;
  crystalMat;
  crystalEdgeMat;
  innerCoreMat;
  crossFillMat;
  crossBorderMat;
  previewTraceMat;
  // Spark particle system
  sparkPoints;
  sparkPositions;
  sparkVelocities;
  sparkLife = 0;
  activeBasePoly = createSolidPolyhedron("rectangular_prism", 1);
  currentWarpMatrix = new THREE3.Matrix4();
  currentWarpTime = 0;
  isWarping = false;
  splitNormal = new THREE3.Vector3(0, 1, 0);
  splitProgress = 0;
  targetSplitProgress = 0;
  sweepProgress = -1;
  autoRotateTitle = true;
  elapsedTime = 0;
  disposed = false;
  constructor(canvas) {
    const isMobile = window.matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE3.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE3.SRGBColorSpace;
    this.renderer.toneMapping = THREE3.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE3.PCFShadowMap;
    this.scene = new THREE3.Scene();
    this.scene.fog = new THREE3.FogExp2(593436, 0.032);
    this.camera = new THREE3.PerspectiveCamera(42, 16 / 9, 0.1, 80);
    this.camera.position.set(4.5, 3.6, 5.4);
    const pmrem = new THREE3.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE3.Vector2(window.innerWidth, window.innerHeight),
      0.32,
      0.42,
      0.88
    );
    const outputPass = new OutputPass();
    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(outputPass);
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
    this.crystalMat = new THREE3.MeshPhysicalMaterial({
      color: new THREE3.Color("#22d3ee"),
      emissive: new THREE3.Color("#0891b2"),
      emissiveIntensity: 0.34,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      flatShading: true,
      transparent: true,
      opacity: 0.5,
      side: THREE3.DoubleSide,
      depthWrite: false
    });
    this.crystalEdgeMat = new THREE3.LineBasicMaterial({
      color: new THREE3.Color("#a5f3fc"),
      transparent: true,
      opacity: 0.92
    });
    this.innerCoreMat = new THREE3.MeshPhysicalMaterial({
      color: new THREE3.Color("#facc15"),
      emissive: new THREE3.Color("#d97706"),
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.32,
      side: THREE3.DoubleSide,
      depthWrite: false
    });
    this.crossFillMat = new THREE3.MeshBasicMaterial({
      color: new THREE3.Color("#5eead4"),
      transparent: true,
      opacity: 0.82,
      side: THREE3.DoubleSide,
      depthWrite: false
    });
    this.crossBorderMat = new THREE3.LineBasicMaterial({
      color: new THREE3.Color("#ffffff"),
      transparent: true,
      opacity: 1
    });
    this.previewTraceMat = new THREE3.LineBasicMaterial({
      color: new THREE3.Color("#38bdf8"),
      transparent: true,
      opacity: 0.95
    });
    this.laserPlaneMat = new THREE3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE3.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE3.Color("#22d3ee") },
        uAlignment: { value: 0 },
        uAlpha: { value: 0.32 }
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
      `
    });
    const planeDisc = new THREE3.Mesh(new THREE3.CircleGeometry(1.98, 48), this.laserPlaneMat);
    planeDisc.rotation.x = -Math.PI / 2;
    this.planePivot.add(planeDisc);
    this.laserSweepMat = new THREE3.MeshBasicMaterial({
      color: new THREE3.Color("#e0f2fe"),
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.laserSweepMesh = new THREE3.Mesh(new THREE3.BoxGeometry(3.9, 0.055, 0.12), this.laserSweepMat);
    this.laserSweepMesh.visible = false;
    this.planePivot.add(this.laserSweepMesh);
    this.crystalStage.position.set(0, CRYSTAL_CENTER_Y, 0);
    this.splitGroup.add(this.posHalfGroup, this.negHalfGroup, this.crossSectionGroup);
    this.splitGroup.visible = false;
    this.crystalStage.add(
      this.intactGroup,
      this.innerPreviewGroup,
      this.splitGroup,
      this.previewLoopGroup,
      this.planePivot
    );
    this.scene.add(this.crystalStage);
    const sparkCount = 90;
    this.sparkPositions = new Float32Array(sparkCount * 3);
    this.sparkVelocities = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE3.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE3.BufferAttribute(this.sparkPositions, 3));
    const sparkMat = new THREE3.PointsMaterial({
      color: new THREE3.Color("#7dd3fc"),
      size: 0.09,
      transparent: true,
      opacity: 0,
      blending: THREE3.AdditiveBlending,
      depthWrite: false
    });
    this.sparkPoints = new THREE3.Points(sparkGeo, sparkMat);
    this.sparkPoints.visible = false;
    this.crystalStage.add(this.sparkPoints);
    this.resize(window.innerWidth, window.innerHeight);
  }
  buildStudioEnvironment() {
    const skyMat = new THREE3.ShaderMaterial({
      side: THREE3.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE3.Color("#070b15") },
        uHorizon: { value: new THREE3.Color("#13213c") },
        uGround: { value: new THREE3.Color("#050810") }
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
      `
    });
    this.scene.add(new THREE3.Mesh(new THREE3.SphereGeometry(42, 24, 16), skyMat));
    const hemi = new THREE3.HemisphereLight(8959231, 1450552, 1.25);
    this.scene.add(hemi);
    const keyLight = new THREE3.DirectionalLight(15660799, 2.4);
    keyLight.position.set(5.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -5e-4;
    this.scene.add(keyLight);
    const rimLight = new THREE3.DirectionalLight(3718648, 1.1);
    rimLight.position.set(-6, 4.5, -5.5);
    this.scene.add(rimLight);
    const floorMat = new THREE3.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uGridColor: { value: new THREE3.Color("#1e3a5f") },
        uBaseColor: { value: new THREE3.Color("#080d1a") }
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
      `
    });
    const floor = new THREE3.Mesh(new THREE3.PlaneGeometry(44, 44), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }
  async loadModelsAndWarmup() {
    const loader = new GLTFLoader();
    const [plinthGltf, gantryGltf] = await Promise.all([
      loader.loadAsync("assets/models/studio_plinth.glb"),
      loader.loadAsync("assets/models/laser_gantry.glb")
    ]);
    const plinth = plinthGltf.scene;
    plinth.traverse((child) => {
      if (child instanceof THREE3.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const box = new THREE3.Box3().setFromObject(plinth);
    plinth.position.y = -box.min.y;
    this.scene.add(plinth);
    const gantry = gantryGltf.scene;
    gantry.traverse((child) => {
      if (child instanceof THREE3.Mesh) {
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    this.planePivot.add(gantry);
    this.loadCrystalLayer(
      {
        solid: "hexagonal_prism",
        color: "#22d3ee",
        emissive: "#0891b2",
        scale: 1,
        targetShape: "hexagon",
        targetPlane: { pitch: 0, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "",
        mathFact: ""
      },
      null
    );
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer
    });
  }
  clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE3.Mesh || child instanceof THREE3.Line || child instanceof THREE3.LineSegments) {
        child.geometry.dispose();
      }
    }
  }
  loadCrystalLayer(layer, nextInnerLayer) {
    this.activeBasePoly = createSolidPolyhedron(layer.solid, layer.scale);
    this.isWarping = Boolean(layer.warping);
    this.currentWarpTime = 0;
    this.currentWarpMatrix.identity();
    this.crystalMat.color.set(layer.color);
    this.crystalMat.emissive.set(layer.emissive);
    this.crystalEdgeMat.color.set(layer.color).lerp(new THREE3.Color("#ffffff"), 0.55);
    this.clearGroup(this.intactGroup);
    this.clearGroup(this.innerPreviewGroup);
    this.clearGroup(this.posHalfGroup);
    this.clearGroup(this.negHalfGroup);
    this.clearGroup(this.crossSectionGroup);
    const { meshGeo, edgeGeo } = buildPolyhedronMeshes(this.activeBasePoly);
    const mesh = new THREE3.Mesh(meshGeo, this.crystalMat);
    const edges = new THREE3.LineSegments(edgeGeo, this.crystalEdgeMat);
    this.intactGroup.add(mesh, edges);
    this.intactGroup.visible = true;
    this.intactGroup.rotation.set(0, 0, 0);
    this.intactGroup.scale.set(1, 1, 1);
    if (nextInnerLayer) {
      const innerPoly = createSolidPolyhedron(nextInnerLayer.solid, nextInnerLayer.scale * 0.56);
      const innerBuilt = buildPolyhedronMeshes(innerPoly);
      this.innerCoreMat.color.set(nextInnerLayer.color);
      this.innerCoreMat.emissive.set(nextInnerLayer.emissive);
      this.innerPreviewGroup.add(new THREE3.Mesh(innerBuilt.meshGeo, this.innerCoreMat));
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
  getActivePolyhedron() {
    if (!this.isWarping) return this.activeBasePoly;
    return transformPolyhedron(this.activeBasePoly, this.currentWarpMatrix);
  }
  updatePlaneVisual(cfg, alignmentRatio, inPrecisionZone, showLiveTrace) {
    const { normal, offset, quaternion } = planeConfigToNormalOffset(cfg);
    this.planePivot.quaternion.copy(quaternion);
    this.planePivot.position.copy(normal).multiplyScalar(offset);
    const baseCol = new THREE3.Color("#22d3ee");
    const lockCol = new THREE3.Color("#34d399");
    const perfCol = new THREE3.Color("#facc15");
    const col = inPrecisionZone ? perfCol : baseCol.clone().lerp(lockCol, Math.max(0, (alignmentRatio - 0.5) * 2));
    this.laserPlaneMat.uniforms.uColor.value.copy(col);
    this.laserPlaneMat.uniforms.uAlignment.value = alignmentRatio;
    const poly = this.getActivePolyhedron();
    const res = slicePolyhedron(poly, cfg);
    this.clearGroup(this.previewLoopGroup);
    if (showLiveTrace && res.hasIntersection && res.crossSection) {
      const { borderGeo } = buildCrossSectionGeometry(res.crossSection);
      this.previewTraceMat.color.copy(col);
      this.previewTraceMat.opacity = inPrecisionZone ? 1 : 0.72;
      const loop = new THREE3.LineLoop(borderGeo, this.previewTraceMat);
      this.previewLoopGroup.add(loop);
    }
    return res;
  }
  triggerSliceVisual(sliceResult, isMatch) {
    if (!sliceResult.hasIntersection || !sliceResult.crossSection) return;
    this.splitNormal.copy(sliceResult.crossSection.normal).normalize();
    this.clearGroup(this.posHalfGroup);
    this.clearGroup(this.negHalfGroup);
    this.clearGroup(this.crossSectionGroup);
    const posBuilt = buildPolyhedronMeshes(sliceResult.positive);
    this.posHalfGroup.add(
      new THREE3.Mesh(posBuilt.meshGeo, this.crystalMat),
      new THREE3.LineSegments(posBuilt.edgeGeo, this.crystalEdgeMat)
    );
    const negBuilt = buildPolyhedronMeshes(sliceResult.negative);
    this.negHalfGroup.add(
      new THREE3.Mesh(negBuilt.meshGeo, this.crystalMat),
      new THREE3.LineSegments(negBuilt.edgeGeo, this.crystalEdgeMat)
    );
    const csBuilt = buildCrossSectionGeometry(sliceResult.crossSection);
    this.crossFillMat.color.set(isMatch ? "#34d399" : "#f472b6");
    this.crossBorderMat.color.set("#ffffff");
    this.crossSectionGroup.add(
      new THREE3.Mesh(csBuilt.fillGeo, this.crossFillMat),
      new THREE3.LineLoop(csBuilt.borderGeo, this.crossBorderMat)
    );
    this.intactGroup.visible = false;
    this.innerPreviewGroup.visible = false;
    this.previewLoopGroup.visible = false;
    this.splitGroup.visible = true;
    this.posHalfGroup.position.set(0, 0, 0);
    this.negHalfGroup.position.set(0, 0, 0);
    this.sweepProgress = 0;
    this.laserSweepMesh.visible = true;
    this.targetSplitProgress = 1;
    this.splitProgress = 0;
    const pts = sliceResult.crossSection.vertices3D;
    const count = this.sparkPositions.length / 3;
    for (let i = 0; i < count; i++) {
      const p = pts[i % pts.length];
      this.sparkPositions[i * 3] = p.x;
      this.sparkPositions[i * 3 + 1] = p.y;
      this.sparkPositions[i * 3 + 2] = p.z;
      const angle = i / count * Math.PI * 2 + Math.random() * 0.5;
      const speed = 1.4 + Math.random() * 2.2;
      this.sparkVelocities[i * 3] = Math.cos(angle) * speed;
      this.sparkVelocities[i * 3 + 1] = (Math.random() - 0.3) * speed;
      this.sparkVelocities[i * 3 + 2] = Math.sin(angle) * speed;
    }
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    this.sparkLife = 1;
    this.sparkPoints.visible = true;
  }
  setTitleMode(isTitle) {
    this.autoRotateTitle = isTitle;
    this.planePivot.visible = !isTitle;
  }
  orbitBy(dx, dy) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const sph = new THREE3.Spherical().setFromVector3(offset);
    sph.theta -= dx;
    sph.phi = THREE3.MathUtils.clamp(sph.phi - dy, this.controls.minPolarAngle, this.controls.maxPolarAngle);
    offset.setFromSpherical(sph);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }
  update(dt) {
    if (this.disposed) return;
    this.elapsedTime += dt;
    this.laserPlaneMat.uniforms.uTime.value = this.elapsedTime;
    if (this.autoRotateTitle) {
      this.orbitBy(dt * 0.28, 0);
      this.intactGroup.rotation.y += dt * 0.22;
    } else if (this.isWarping && this.intactGroup.visible) {
      this.currentWarpTime += dt;
      const rotY = Math.sin(this.currentWarpTime * 0.75) * 0.36;
      const pulse = 1 + Math.sin(this.currentWarpTime * 1.9) * 0.045;
      this.intactGroup.rotation.set(0, rotY, 0);
      this.intactGroup.scale.set(pulse, 1, pulse);
      this.currentWarpMatrix.compose(
        new THREE3.Vector3(0, 0, 0),
        new THREE3.Quaternion().setFromEuler(new THREE3.Euler(0, rotY, 0)),
        new THREE3.Vector3(pulse, 1, pulse)
      );
    }
    if (this.innerPreviewGroup.visible) {
      this.innerPreviewGroup.rotation.y += dt * 0.85;
    }
    if (this.sweepProgress >= 0) {
      this.sweepProgress += dt * 3.6;
      if (this.sweepProgress <= 1) {
        const zPos = THREE3.MathUtils.lerp(-1.9, 1.9, this.sweepProgress);
        this.laserSweepMesh.position.set(0, 0, zPos);
        this.laserSweepMat.opacity = Math.sin(this.sweepProgress * Math.PI) * 1;
      } else {
        this.sweepProgress = -1;
        this.laserSweepMesh.visible = false;
        this.laserSweepMat.opacity = 0;
      }
    }
    if (this.splitGroup.visible) {
      this.splitProgress = THREE3.MathUtils.lerp(
        this.splitProgress,
        this.targetSplitProgress,
        Math.min(1, dt * 6.5)
      );
      const sep = this.splitProgress * 0.56;
      this.posHalfGroup.position.copy(this.splitNormal).multiplyScalar(sep);
      this.negHalfGroup.position.copy(this.splitNormal).multiplyScalar(-sep);
      this.crossFillMat.opacity = 0.68 + 0.16 * Math.sin(this.elapsedTime * 4.5);
    }
    if (this.sparkLife > 0) {
      this.sparkLife = Math.max(0, this.sparkLife - dt * 1.45);
      const posAttr = this.sparkPoints.geometry.attributes.position;
      const count = posAttr.count;
      for (let i = 0; i < count; i++) {
        this.sparkPositions[i * 3] += this.sparkVelocities[i * 3] * dt;
        this.sparkPositions[i * 3 + 1] += this.sparkVelocities[i * 3 + 1] * dt;
        this.sparkPositions[i * 3 + 2] += this.sparkVelocities[i * 3 + 2] * dt;
        this.sparkVelocities[i * 3 + 1] -= 2.2 * dt;
      }
      posAttr.needsUpdate = true;
      this.sparkPoints.material.opacity = this.sparkLife;
      if (this.sparkLife <= 0) {
        this.sparkPoints.visible = false;
      }
    }
    this.controls.update();
  }
  render() {
    if (this.disposed) return;
    this.composer.render();
  }
  resize(width, height) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }
  dispose() {
    this.disposed = true;
    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
};

// ../opt/pillowfort/web-kit/platform.ts
var HOST_STORAGE_TIMEOUT_MS = 2e3;
var timedOutStorages = /* @__PURE__ */ new WeakSet();
function getPillowfort() {
  return globalThis.pillowfort;
}
function callHostStorage(storage, fn) {
  if (timedOutStorages.has(storage)) {
    return Promise.reject(new Error("Host storage timed out"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      timedOutStorages.add(storage);
      console.warn(
        "[web-kit] host storage timed out; falling back to localStorage for this session."
      );
      reject(new Error("Host storage timed out"));
    }, HOST_STORAGE_TIMEOUT_MS);
    Promise.resolve().then(fn).then(
      (value) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    );
  });
}
function readLocalStorage(key, defaultValue) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === void 0) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (value === void 0) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const serialized = JSON.stringify(value);
    if (serialized !== void 0) {
      globalThis.localStorage?.setItem(key, serialized);
    }
  } catch {
  }
}
async function loadState(key, defaultValue) {
  const storage = getPillowfort()?.storage;
  if (storage?.get) {
    try {
      const value = await callHostStorage(
        storage,
        () => storage.get(key, defaultValue)
      );
      return value === null || value === void 0 ? defaultValue : value;
    } catch {
    }
  }
  return readLocalStorage(key, defaultValue);
}
async function saveState(key, value) {
  const storage = getPillowfort()?.storage;
  if (storage?.set) {
    try {
      return await callHostStorage(storage, () => storage.set(key, value));
    } catch {
    }
  }
  writeLocalStorage(key, value);
  return value;
}

// ../opt/pillowfort/web-kit/audio.ts
function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}
async function readSavedMute(key) {
  const val = await loadState(key, null);
  return typeof val === "boolean" ? val : null;
}
function writeSavedMute(key, muted) {
  void saveState(key, muted);
}
function createAudio(options = {}) {
  let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
  let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
  let muted = Boolean(options.muted ?? false);
  const muteStorageKey = options.muteStorageKey;
  const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
  const now = options.now ?? (() => performance.now());
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let disposed = false;
  let muteExplicitlySet = false;
  const rawBytes = /* @__PURE__ */ new Map();
  const decoded = /* @__PURE__ */ new Map();
  const pendingLoads = /* @__PURE__ */ new Map();
  const registeredKeys = /* @__PURE__ */ new Set();
  const pendingDecodes = /* @__PURE__ */ new Map();
  const lastSfxAt = /* @__PURE__ */ new Map();
  let currentBgm = null;
  let pendingBgm = null;
  let loadingBgmKey = null;
  let bgmGeneration = 0;
  if (muteStorageKey) {
    void readSavedMute(muteStorageKey).then((saved) => {
      if (!disposed && !muteExplicitlySet && saved !== null) {
        muted = saved;
        syncGains();
      }
    });
  }
  function syncGains() {
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    if (bgmGain) bgmGain.gain.value = bgmVolume;
    if (sfxGain) sfxGain.gain.value = sfxVolume;
  }
  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    const ctor = options.createContext ?? (() => {
      const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext unavailable");
      return new AudioCtx();
    });
    try {
      ctx = ctor();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }
  async function fetchBytes(url) {
    try {
      const res = await fetch(String(url));
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  async function resolveBuffer(keyOrUrl) {
    if (disposed) return null;
    const cached = decoded.get(keyOrUrl);
    if (cached) return cached;
    const inflight = pendingDecodes.get(keyOrUrl);
    if (inflight) return inflight;
    const task = (async () => {
      try {
        const pendingLoad = pendingLoads.get(keyOrUrl);
        if (pendingLoad) {
          await pendingLoad;
          if (disposed) return null;
          const afterLoad = decoded.get(keyOrUrl);
          if (afterLoad) return afterLoad;
        }
        const audioCtx = ensureContext();
        if (!audioCtx) return null;
        let bytes = rawBytes.get(keyOrUrl);
        if (!bytes) {
          if (registeredKeys.has(keyOrUrl)) return null;
          const fetched = await fetchBytes(keyOrUrl);
          if (!fetched || disposed) return null;
          bytes = fetched;
        }
        const buf = await audioCtx.decodeAudioData(bytes.slice(0));
        if (disposed) return null;
        rawBytes.delete(keyOrUrl);
        decoded.set(keyOrUrl, buf);
        return buf;
      } catch {
        rawBytes.delete(keyOrUrl);
        return null;
      } finally {
        pendingDecodes.delete(keyOrUrl);
      }
    })();
    pendingDecodes.set(keyOrUrl, task);
    return task;
  }
  function stopBgm(fadeMs = 0) {
    bgmGeneration++;
    pendingBgm = null;
    loadingBgmKey = null;
    if (!currentBgm) return;
    const active = currentBgm;
    currentBgm = null;
    try {
      if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        active.gain.gain.cancelScheduledValues?.(t);
        active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
        active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
        active.source.stop(t + fadeMs / 1e3);
      } else {
        active.source.stop();
      }
    } catch {
    }
  }
  function startBgmNow(key, opts, gen) {
    loadingBgmKey = key;
    void resolveBuffer(key).then((buffer) => {
      if (gen === bgmGeneration && loadingBgmKey === key) {
        loadingBgmKey = null;
      }
      if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
        return;
      }
      if (ctx.state === "suspended") {
        pendingBgm = { key, opts };
        return;
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const targetVol = clamp01(opts.volume ?? 1);
      source.buffer = buffer;
      source.loop = opts.loop ?? true;
      source.connect(gain);
      gain.connect(bgmGain);
      const fadeMs = Math.max(0, opts.fadeMs ?? 0);
      if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime?.(0, t);
        gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
      } else {
        gain.gain.value = targetVol;
      }
      source.onended = () => {
        if (currentBgm?.source === source) {
          currentBgm = null;
        }
      };
      source.start();
      currentBgm = { key, source, gain };
    });
  }
  function playBgm(keyOrUrl, opts = {}) {
    if (disposed) return;
    if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
    stopBgm(opts.fadeMs ?? 0);
    const gen = ++bgmGeneration;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === "suspended") {
      pendingBgm = { key: keyOrUrl, opts };
      return;
    }
    startBgmNow(keyOrUrl, opts, gen);
  }
  async function unlock() {
    if (disposed) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }
    if (audioCtx.state === "running") {
      abort.abort();
      if (pendingBgm && !disposed) {
        const { key, opts } = pendingBgm;
        pendingBgm = null;
        startBgmNow(key, opts, bgmGeneration);
      }
    }
  }
  const abort = new AbortController();
  const win = globalThis.window;
  if (win?.addEventListener) {
    const onGesture = () => {
      void unlock();
    };
    win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
    win.addEventListener("keydown", onGesture, { signal: abort.signal });
  }
  return {
    get context() {
      return ctx;
    },
    get bgmGain() {
      return bgmGain;
    },
    get sfxGain() {
      return sfxGain;
    },
    unlock,
    async load(tracks) {
      if (disposed) return { loaded: [], failed: Object.keys(tracks) };
      const loaded = [];
      const failed = [];
      await Promise.all(
        Object.entries(tracks).map(([key, url]) => {
          registeredKeys.add(key);
          const task = (async () => {
            const bytes = await fetchBytes(url);
            if (!bytes || disposed) {
              failed.push(key);
              return;
            }
            if (ctx) {
              try {
                const buf = await ctx.decodeAudioData(bytes.slice(0));
                if (disposed) {
                  failed.push(key);
                  return;
                }
                decoded.set(key, buf);
                loaded.push(key);
                return;
              } catch {
                failed.push(key);
                return;
              }
            }
            rawBytes.set(key, bytes);
            loaded.push(key);
          })();
          const tracked = task.finally(() => {
            if (pendingLoads.get(key) === tracked) {
              pendingLoads.delete(key);
            }
          });
          pendingLoads.set(key, tracked);
          return tracked;
        })
      );
      return { loaded, failed };
    },
    playBgm,
    stopBgm,
    playSfx(keyOrUrl, opts = {}) {
      if (disposed || muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
      const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
      const t = now();
      const prev = lastSfxAt.get(keyOrUrl);
      if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
      lastSfxAt.set(keyOrUrl, t);
      void resolveBuffer(keyOrUrl).then((buffer) => {
        if (disposed || muted || !buffer || !ctx || !sfxGain) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        const baseRate = opts.rate ?? 1;
        const jitter = opts.jitter ?? 0;
        if (source.playbackRate) {
          source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
        }
        gain.gain.value = clamp01(opts.volume ?? 1);
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
      });
    },
    setMuted(next) {
      muteExplicitlySet = true;
      muted = Boolean(next);
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
    },
    toggleMute() {
      muteExplicitlySet = true;
      muted = !muted;
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      return muted;
    },
    isMuted: () => muted,
    setBgmVolume(volume) {
      bgmVolume = clamp01(volume);
      syncGains();
    },
    setSfxVolume(volume) {
      sfxVolume = clamp01(volume);
      syncGains();
    },
    dispose() {
      disposed = true;
      stopBgm();
      abort.abort();
      const toClose = ctx;
      ctx = null;
      masterGain = null;
      bgmGain = null;
      sfxGain = null;
      void toClose?.close?.().catch(() => {
      });
    }
  };
}

// src/game/audio.ts
var SFX_URLS = {
  laser_slice: "assets/audio/laser_slice.wav",
  crystal_open: "assets/audio/crystal_open.wav",
  predict_select: "assets/audio/predict_select.wav",
  preset_snap: "assets/audio/preset_snap.wav",
  align_lock: "assets/audio/align_lock.wav",
  success_chime: "assets/audio/success_chime.wav",
  miss_buzz: "assets/audio/miss_buzz.wav",
  timer_tick: "assets/audio/timer_tick.wav"
};
var StudioAudio = class {
  manager;
  loaded = false;
  bgmStarted = false;
  lastResonanceTime = 0;
  wasLocked = false;
  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "prism_laser_slicer_muted",
      defaultSfxMinGapMs: 45
    });
  }
  async unlockAndStart() {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/studio_bgm.mp3",
        ...SFX_URLS
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm("bgm", { loop: true, fadeMs: 600 });
    }
  }
  play(name, opts) {
    if (!this.loaded || this.manager.isMuted()) return;
    this.manager.playSfx(name, opts);
  }
  /**
   * Play a subtle rising-pitch crystalline resonance ping as the player rotates
   * the laser plane closer to the target angle. Uses the shared AudioContext & sfxGain.
   */
  playAlignmentPulse(alignmentRatio, inPrecisionZone) {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== "running") return;
    if (inPrecisionZone && !this.wasLocked) {
      this.wasLocked = true;
      this.play("align_lock", { volume: 0.65 });
      return;
    }
    if (!inPrecisionZone) {
      this.wasLocked = false;
    }
    const now = performance.now();
    if (now - this.lastResonanceTime < 95) return;
    this.lastResonanceTime = now;
    const freq = 320 + Math.pow(Math.max(0, Math.min(1, alignmentRatio)), 1.4) * 660;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(1e-4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08 + alignmentRatio * 0.08, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(1e-4, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.12);
  }
  resetLockState() {
    this.wasLocked = false;
  }
  toggleMute() {
    return this.manager.toggleMute();
  }
  isMuted() {
    return this.manager.isMuted();
  }
  dispose() {
    this.manager.dispose();
  }
};

// ../home/sandbox/node_modules/eventemitter3/index.mjs
var import_index = __toESM(require_eventemitter3(), 1);
var eventemitter3_default = import_index.default;

// src/game/levels.ts
var STUDIO_CHALLENGES = [
  {
    id: "rect-horizontal",
    title: "STAGE 01 \xB7 BASE PARALLEL",
    layers: [
      {
        solid: "rectangular_prism",
        color: "#22d3ee",
        emissive: "#0891b2",
        scale: 1,
        targetShape: "rectangle",
        targetPlane: { pitch: 0, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "Align a HORIZONTAL cut (0\xB0) across the Right Rectangular Prism.",
        mathFact: "A cut parallel to the base of any right prism stamps a cross-section congruent to its base!"
      }
    ]
  },
  {
    id: "tri-prism-horizontal",
    title: "STAGE 02 \xB7 TRIANGULAR FACET",
    layers: [
      {
        solid: "triangular_prism",
        color: "#34d399",
        emissive: "#059669",
        scale: 1,
        targetShape: "triangle",
        targetPlane: { pitch: 0, yaw: 0, offset: 0.05 },
        toleranceDeg: 8,
        promptHint: "Align a HORIZONTAL cut (0\xB0) through the Right Triangular Prism.",
        mathFact: "Slicing a right triangular prism parallel to its triangular bases always produces a congruent Triangle."
      }
    ]
  },
  {
    id: "tri-prism-vertical",
    title: "STAGE 03 \xB7 PERPENDICULAR SLICE",
    layers: [
      {
        solid: "triangular_prism",
        color: "#38bdf8",
        emissive: "#0284c7",
        scale: 1,
        targetShape: "rectangle",
        targetPlane: { pitch: 90, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "Snap to VERTICAL (90\xB0) perpendicular to the Triangular Prism base.",
        mathFact: "Any plane perpendicular to the bases of a right prism cuts through two lateral edges to form a Rectangle!"
      }
    ]
  },
  {
    id: "sq-pyr-apex",
    title: "STAGE 04 \xB7 APEX MERIDIAN",
    layers: [
      {
        solid: "square_pyramid",
        color: "#c084fc",
        emissive: "#9333ea",
        scale: 1,
        targetShape: "triangle",
        targetPlane: { pitch: 90, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "Slice VERTICALLY (90\xB0) straight through the Square Pyramid apex.",
        mathFact: "A vertical plane passing through a pyramid\u2019s apex and base always stamps a Triangle."
      }
    ]
  },
  {
    id: "sq-pyr-offset",
    title: "STAGE 05 \xB7 OFF-CENTER PYRAMID",
    layers: [
      {
        solid: "square_pyramid",
        color: "#f472b6",
        emissive: "#db2777",
        scale: 1,
        targetShape: "trapezoid",
        targetPlane: { pitch: 90, yaw: 0, offset: 0.38 },
        toleranceDeg: 9,
        promptHint: "Set VERTICAL (90\xB0) and shift OFFSET to ~0.38 away from the apex.",
        mathFact: "A vertical cut parallel to a pyramid\u2019s base edge that misses the apex slices two sloping faces and the base into a Trapezoid!"
      }
    ]
  },
  {
    id: "hex-prism-horizontal",
    title: "STAGE 06 \xB7 SIX-SIDED GEM",
    layers: [
      {
        solid: "hexagonal_prism",
        color: "#fbbf24",
        emissive: "#d97706",
        scale: 1,
        targetShape: "hexagon",
        targetPlane: { pitch: 0, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "Align a HORIZONTAL cut (0\xB0) across the Right Hexagonal Prism.",
        mathFact: "A right hexagonal prism sliced parallel to its base reveals a regular 6-sided Hexagon."
      }
    ]
  },
  {
    id: "rect-prism-corner",
    title: "STAGE 07 \xB7 CORNER BEVEL",
    layers: [
      {
        solid: "rectangular_prism",
        color: "#2dd4bf",
        emissive: "#0d9488",
        scale: 1,
        targetShape: "triangle",
        targetPlane: { pitch: 52, yaw: 45, offset: 0.72 },
        toleranceDeg: 10,
        promptHint: "Tilt DIAGONAL (~52\xB0 pitch, 45\xB0 yaw) and push OFFSET high (~0.72) to clip a corner.",
        mathFact: "Slicing off a single corner of a rectangular prism intersects exactly 3 faces, stamping a Triangle!"
      }
    ]
  },
  {
    id: "nested-geode-1",
    title: "STAGE 08 \xB7 LAYERED GEODE I",
    layers: [
      {
        solid: "square_pyramid",
        color: "#818cf8",
        emissive: "#4f46e5",
        scale: 1.05,
        targetShape: "rectangle",
        targetPlane: { pitch: 0, yaw: 0, offset: -0.15 },
        toleranceDeg: 8,
        promptHint: "OUTER SHELL: Slice HORIZONTALLY (0\xB0) to peel the Square Pyramid shell.",
        mathFact: "A horizontal cut parallel to a square pyramid\u2019s base creates a smaller similar Square (Rectangle)."
      },
      {
        solid: "triangular_pyramid",
        color: "#facc15",
        emissive: "#ca8a04",
        scale: 0.88,
        targetShape: "triangle",
        targetPlane: { pitch: 0, yaw: 20, offset: -0.1 },
        toleranceDeg: 10,
        promptHint: "SHIFTING CORE: Track the warping Triangular Pyramid and slice HORIZONTALLY (0\xB0)!",
        mathFact: "Any cut parallel to the base of a triangular pyramid produces a similar Triangle.",
        warping: true
      }
    ]
  },
  {
    id: "rect-prism-pentagon",
    title: "STAGE 09 \xB7 FIVE-FACE DIAGONAL",
    layers: [
      {
        solid: "rectangular_prism",
        color: "#fb7185",
        emissive: "#e11d48",
        scale: 1,
        targetShape: "pentagon",
        targetPlane: { pitch: 55, yaw: 38, offset: 0.25 },
        toleranceDeg: 10,
        promptHint: "Tilt DIAGONAL (~55\xB0 pitch, ~38\xB0 yaw, offset ~0.25) to cut across 5 faces!",
        mathFact: "A tilted diagonal plane can intersect 5 of a rectangular prism\u2019s 6 faces to stamp a Pentagon!"
      }
    ]
  },
  {
    id: "nested-geode-2",
    title: "STAGE 10 \xB7 MASTER PRISM CORE",
    layers: [
      {
        solid: "hexagonal_prism",
        color: "#38bdf8",
        emissive: "#0284c7",
        scale: 1.04,
        targetShape: "rectangle",
        targetPlane: { pitch: 90, yaw: 0, offset: 0 },
        toleranceDeg: 8,
        promptHint: "OUTER SHELL: Slice VERTICALLY (90\xB0) through the Hexagonal Prism.",
        mathFact: "Slicing a right hexagonal prism perpendicular to its bases produces a crisp Rectangle."
      },
      {
        solid: "rectangular_prism",
        color: "#e879f9",
        emissive: "#c026d3",
        scale: 0.9,
        targetShape: "hexagon",
        targetPlane: { pitch: 54, yaw: 45, offset: 0 },
        toleranceDeg: 10,
        promptHint: "WARPING CORE: Cut through the center at ~54\xB0 pitch, 45\xB0 yaw to hit all 6 faces!",
        mathFact: "A diagonal plane through the center of a rectangular prism can intersect all 6 faces, forming a Hexagon!",
        warping: true
      }
    ]
  }
];
var RUSH_POOL = [
  STUDIO_CHALLENGES[0],
  STUDIO_CHALLENGES[1],
  STUDIO_CHALLENGES[2],
  STUDIO_CHALLENGES[3],
  STUDIO_CHALLENGES[4],
  STUDIO_CHALLENGES[5],
  STUDIO_CHALLENGES[6],
  STUDIO_CHALLENGES[7],
  STUDIO_CHALLENGES[8],
  STUDIO_CHALLENGES[9]
];

// src/game/controller.ts
var DEFAULT_STATS = {
  bestStudioScore: 0,
  bestRushScore: 0
};
var RUSH_DURATION_SEC = 90;
var GameController = class extends eventemitter3_default {
  studioScene;
  audio;
  screen = "title";
  mode = "studio";
  phase = "aiming";
  paused = false;
  score = 0;
  streak = 0;
  roundIndex = 0;
  layerIndex = 0;
  timeRemaining = RUSH_DURATION_SEC;
  lastWholeSecond = RUSH_DURATION_SEC;
  cutsCompleted = 0;
  correctPredictions = 0;
  stats = { ...DEFAULT_STATS };
  plane = { pitch: 30, yaw: 15, offset: 0 };
  selectedPrediction = null;
  lastSliceResult = null;
  lastOutcome = null;
  slicingTimer = 0;
  autoAdvanceTimer = -1;
  keysHeld = /* @__PURE__ */ new Set();
  prevGamepadButtons = [];
  constructor(studioScene, audio) {
    super();
    this.studioScene = studioScene;
    this.audio = audio;
    void loadState("prism_laser_stats_v1", DEFAULT_STATS).then((loaded) => {
      this.stats = { ...DEFAULT_STATS, ...loaded };
      this.emitHud();
    });
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
  }
  getCurrentChallenge() {
    if (this.mode === "studio") {
      return STUDIO_CHALLENGES[Math.min(this.roundIndex, STUDIO_CHALLENGES.length - 1)];
    }
    return RUSH_POOL[this.roundIndex % RUSH_POOL.length];
  }
  getCurrentLayer() {
    const ch = this.getCurrentChallenge();
    return ch.layers[Math.min(this.layerIndex, ch.layers.length - 1)];
  }
  startMode(mode) {
    void this.audio.unlockAndStart();
    this.mode = mode;
    this.screen = "playing";
    this.score = 0;
    this.streak = 0;
    this.roundIndex = 0;
    this.layerIndex = 0;
    this.cutsCompleted = 0;
    this.correctPredictions = 0;
    this.timeRemaining = RUSH_DURATION_SEC;
    this.lastWholeSecond = RUSH_DURATION_SEC;
    this.studioScene.setTitleMode(false);
    this.loadCurrentLayer();
  }
  returnToTitle() {
    this.screen = "title";
    this.phase = "aiming";
    this.autoAdvanceTimer = -1;
    this.studioScene.setTitleMode(true);
    this.emitHud();
  }
  loadCurrentLayer() {
    const ch = this.getCurrentChallenge();
    const layer = this.getCurrentLayer();
    const nextInner = this.layerIndex + 1 < ch.layers.length ? ch.layers[this.layerIndex + 1] : null;
    this.phase = "aiming";
    this.selectedPrediction = null;
    this.lastOutcome = null;
    this.autoAdvanceTimer = -1;
    this.audio.resetLockState();
    const startPitch = layer.targetPlane.pitch === 0 ? 32 : layer.targetPlane.pitch === 90 ? 52 : 12;
    const startYaw = layer.targetPlane.yaw === 0 ? 22 : 0;
    this.plane = { pitch: startPitch, yaw: startYaw, offset: 0 };
    this.studioScene.loadCrystalLayer(layer, nextInner);
    this.refreshPlaneVisual(false);
    this.emitHud();
  }
  setPlane(partial, playAudio = true) {
    if (this.screen !== "playing" || this.phase !== "aiming") return;
    if (partial.pitch !== void 0) {
      this.plane.pitch = Math.max(-90, Math.min(90, Math.round(partial.pitch * 2) / 2));
    }
    if (partial.yaw !== void 0) {
      this.plane.yaw = Math.max(-180, Math.min(180, Math.round(partial.yaw * 2) / 2));
    }
    if (partial.offset !== void 0) {
      this.plane.offset = Math.max(-0.85, Math.min(0.85, Math.round(partial.offset * 100) / 100));
    }
    this.refreshPlaneVisual(playAudio);
    this.emitHud();
  }
  snapPreset(preset) {
    if (this.screen !== "playing" || this.phase !== "aiming") return;
    void this.audio.unlockAndStart();
    this.audio.play("preset_snap", { volume: 0.7 });
    if (preset === "horizontal") {
      this.setPlane({ pitch: 0, yaw: 0 }, false);
    } else if (preset === "vertical") {
      this.setPlane({ pitch: 90, yaw: 0 }, false);
    } else {
      const layer = this.getCurrentLayer();
      const targetYaw = layer.targetPlane.yaw !== 0 ? layer.targetPlane.yaw : 45;
      this.setPlane({ pitch: 48, yaw: targetYaw }, false);
    }
  }
  alignToTarget() {
    if (this.screen !== "playing" || this.phase !== "aiming") return;
    const target = this.getCurrentLayer().targetPlane;
    this.setPlane({ ...target }, false);
  }
  selectPrediction(shape) {
    if (this.screen !== "playing" || this.phase !== "aiming") return;
    void this.audio.unlockAndStart();
    this.selectedPrediction = shape;
    this.audio.play("predict_select", { volume: 0.65 });
    this.emitHud();
  }
  fireLaser() {
    if (this.screen !== "playing" || this.phase !== "aiming") return;
    if (!this.selectedPrediction) return;
    void this.audio.unlockAndStart();
    const layer = this.getCurrentLayer();
    const res = this.refreshPlaneVisual(false);
    if (!res.hasIntersection || !res.crossSection) {
      this.audio.play("miss_buzz", { volume: 0.6 });
      return;
    }
    const actual = res.crossSection.shape;
    const isMatch = this.selectedPrediction === actual;
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const offsetDelta = Math.abs(this.plane.offset - layer.targetPlane.offset);
    let precisionTier = "none";
    let angleBonus = 0;
    if (angleDelta <= 3.5 && offsetDelta <= 0.14) {
      precisionTier = "perfect";
      angleBonus = 150;
    } else if (angleDelta <= layer.toleranceDeg && offsetDelta <= 0.24) {
      precisionTier = "great";
      angleBonus = 75;
    } else if (angleDelta <= layer.toleranceDeg * 1.8) {
      precisionTier = "good";
      angleBonus = 25;
    }
    this.cutsCompleted++;
    if (isMatch) {
      this.correctPredictions++;
      this.streak++;
    } else {
      this.streak = 0;
    }
    const streakMult = Math.min(5, 1 + Math.floor(this.streak / 2));
    const basePoints = isMatch ? 200 : 0;
    const pointsEarned = (basePoints + (isMatch ? angleBonus : 0)) * streakMult;
    this.score += pointsEarned;
    if (this.mode === "rush" && isMatch) {
      const bonusSec = layer.warping ? 8 : precisionTier === "perfect" ? 5 : 3;
      this.timeRemaining = Math.min(RUSH_DURATION_SEC, this.timeRemaining + bonusSec);
    }
    const ch = this.getCurrentChallenge();
    const hasNextLayer = this.layerIndex + 1 < ch.layers.length;
    this.lastOutcome = {
      predicted: this.selectedPrediction,
      actual,
      actualLabel: res.crossSection.label,
      isMatch,
      angleDeltaDeg: angleDelta,
      precisionTier,
      pointsEarned,
      angleBonus: isMatch ? angleBonus : 0,
      streakMultiplier: streakMult,
      mathFact: layer.mathFact,
      hasNextLayer
    };
    this.phase = "slicing";
    this.slicingTimer = 0.45;
    this.studioScene.triggerSliceVisual(res, isMatch);
    this.audio.play("laser_slice", { volume: 0.8 });
    navigator.vibrate?.(18);
    this.emitHud();
  }
  nextStep() {
    if (this.screen !== "playing" || this.phase !== "revealed") return;
    const ch = this.getCurrentChallenge();
    if (this.layerIndex + 1 < ch.layers.length) {
      this.layerIndex++;
      this.loadCurrentLayer();
      return;
    }
    this.roundIndex++;
    this.layerIndex = 0;
    if (this.mode === "studio" && this.roundIndex >= STUDIO_CHALLENGES.length) {
      this.finishRun();
      return;
    }
    this.loadCurrentLayer();
  }
  finishRun() {
    this.screen = "gameover";
    this.phase = "revealed";
    if (this.mode === "studio" && this.score > this.stats.bestStudioScore) {
      this.stats.bestStudioScore = this.score;
      void saveState("prism_laser_stats_v1", this.stats);
    } else if (this.mode === "rush" && this.score > this.stats.bestRushScore) {
      this.stats.bestRushScore = this.score;
      void saveState("prism_laser_stats_v1", this.stats);
    }
    this.audio.play("success_chime", { volume: 0.8 });
    this.emitHud();
  }
  refreshPlaneVisual(playAudio) {
    const layer = this.getCurrentLayer();
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const alignmentRatio = Math.max(0, Math.min(1, 1 - angleDelta / 45));
    const inPrecisionZone = angleDelta <= layer.toleranceDeg;
    if (playAudio && this.screen === "playing" && this.phase === "aiming") {
      this.audio.playAlignmentPulse(alignmentRatio, inPrecisionZone);
    }
    const showLiveTrace = this.mode === "studio" || alignmentRatio > 0.35;
    const res = this.studioScene.updatePlaneVisual(
      this.plane,
      alignmentRatio,
      inPrecisionZone,
      showLiveTrace
    );
    this.lastSliceResult = res;
    return res;
  }
  toggleMute() {
    this.audio.toggleMute();
    this.emitHud();
  }
  pause() {
    this.paused = true;
  }
  resume() {
    this.paused = false;
  }
  step(dt) {
    if (this.paused) return;
    if (this.screen === "playing") {
      this.handleContinuousInput(dt);
      this.pollGamepad(dt);
      if (this.mode === "rush" && this.phase !== "slicing") {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const whole = Math.ceil(this.timeRemaining);
        if (whole !== this.lastWholeSecond) {
          this.lastWholeSecond = whole;
          if (whole <= 10 && whole > 0) {
            this.audio.play("timer_tick", { volume: 0.55 });
          }
          this.emitHud();
        }
        if (this.timeRemaining <= 0) {
          this.finishRun();
          return;
        }
      }
      if (this.phase === "aiming" && this.getCurrentLayer().warping) {
        this.refreshPlaneVisual(false);
      }
      if (this.phase === "slicing") {
        this.slicingTimer -= dt;
        if (this.slicingTimer <= 0) {
          this.phase = "revealed";
          this.audio.play("crystal_open", { volume: 0.72 });
          if (this.lastOutcome?.isMatch) {
            this.audio.play("success_chime", { volume: 0.78 });
          } else {
            this.audio.play("miss_buzz", { volume: 0.65 });
          }
          if (this.mode === "rush") {
            this.autoAdvanceTimer = 2.4;
          }
          this.emitHud();
        }
      } else if (this.phase === "revealed" && this.autoAdvanceTimer > 0) {
        this.autoAdvanceTimer -= dt;
        if (this.autoAdvanceTimer <= 0) {
          this.nextStep();
        }
      }
    }
    this.studioScene.update(dt);
  }
  handleContinuousInput(dt) {
    if (this.phase !== "aiming") return;
    const pitchSpeed = 52;
    const yawSpeed = 72;
    const offsetSpeed = 0.75;
    let changed = false;
    if (this.keysHeld.has("KeyW") || this.keysHeld.has("ArrowUp")) {
      this.plane.pitch = Math.min(90, this.plane.pitch + pitchSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has("KeyS") || this.keysHeld.has("ArrowDown")) {
      this.plane.pitch = Math.max(-90, this.plane.pitch - pitchSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has("KeyA") || this.keysHeld.has("ArrowLeft")) {
      this.plane.yaw = Math.max(-180, this.plane.yaw - yawSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has("KeyD") || this.keysHeld.has("ArrowRight")) {
      this.plane.yaw = Math.min(180, this.plane.yaw + yawSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has("KeyE")) {
      this.plane.offset = Math.min(0.85, this.plane.offset + offsetSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has("KeyQ")) {
      this.plane.offset = Math.max(-0.85, this.plane.offset - offsetSpeed * dt);
      changed = true;
    }
    if (changed) {
      this.refreshPlaneVisual(true);
      this.emitHud();
    }
  }
  pollGamepad(dt) {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;
    const deadzone = 0.2;
    const lx = Math.abs(pad.axes[0] ?? 0) > deadzone ? pad.axes[0] : 0;
    const ly = Math.abs(pad.axes[1] ?? 0) > deadzone ? pad.axes[1] : 0;
    const rx = Math.abs(pad.axes[2] ?? 0) > deadzone ? pad.axes[2] : 0;
    const ry = Math.abs(pad.axes[3] ?? 0) > deadzone ? pad.axes[3] : 0;
    if (rx !== 0 || ry !== 0) {
      this.studioScene.orbitBy(rx * dt * 2.2, ry * dt * 1.6);
    }
    if (this.phase === "aiming") {
      let changed = false;
      if (ly !== 0) {
        this.plane.pitch = Math.max(-90, Math.min(90, this.plane.pitch - ly * 65 * dt));
        changed = true;
      }
      if (lx !== 0) {
        this.plane.yaw = Math.max(-180, Math.min(180, this.plane.yaw + lx * 85 * dt));
        changed = true;
      }
      if (pad.buttons[4]?.pressed) {
        this.plane.offset = Math.max(-0.85, this.plane.offset - 0.7 * dt);
        changed = true;
      }
      if (pad.buttons[5]?.pressed) {
        this.plane.offset = Math.min(0.85, this.plane.offset + 0.7 * dt);
        changed = true;
      }
      if (changed) {
        this.refreshPlaneVisual(true);
        this.emitHud();
      }
    }
    const justPressed = (idx) => Boolean(pad.buttons[idx]?.pressed) && !this.prevGamepadButtons[idx];
    if (justPressed(0)) {
      if (this.phase === "aiming") this.fireLaser();
      else if (this.phase === "revealed") this.nextStep();
    } else if (justPressed(2)) {
      this.snapPreset("horizontal");
    } else if (justPressed(3)) {
      this.snapPreset("vertical");
    } else if (justPressed(1)) {
      this.snapPreset("diagonal");
    }
    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }
  onKeyDown = (e) => {
    if (e.target instanceof HTMLInputElement) return;
    this.keysHeld.add(e.code);
    if (this.screen !== "playing") return;
    if (e.code === "Digit1") this.snapPreset("horizontal");
    else if (e.code === "Digit2") this.snapPreset("vertical");
    else if (e.code === "Digit3") this.snapPreset("diagonal");
    else if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      if (this.phase === "aiming") this.fireLaser();
      else if (this.phase === "revealed") this.nextStep();
    }
  };
  onKeyUp = (e) => {
    this.keysHeld.delete(e.code);
  };
  getHudSnapshot() {
    const ch = this.getCurrentChallenge();
    const layer = this.getCurrentLayer();
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const alignmentRatio = Math.max(0, Math.min(1, 1 - angleDelta / 45));
    const bestScore = this.mode === "studio" ? Math.max(this.stats.bestStudioScore, this.score) : Math.max(this.stats.bestRushScore, this.score);
    const accuracyPct = this.cutsCompleted > 0 ? Math.round(this.correctPredictions / this.cutsCompleted * 100) : 100;
    return {
      screen: this.screen,
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      bestScore,
      streak: this.streak,
      roundIndex: this.roundIndex,
      totalRounds: this.mode === "studio" ? STUDIO_CHALLENGES.length : 99,
      layerIndex: this.layerIndex,
      totalLayers: ch.layers.length,
      timeRemaining: this.timeRemaining,
      solidName: SOLID_LABELS[layer.solid],
      solidType: layer.solid,
      challengeTitle: ch.title,
      promptHint: layer.promptHint,
      targetShape: layer.targetShape,
      isWarping: Boolean(layer.warping),
      plane: { ...this.plane },
      angleDeltaDeg: angleDelta,
      alignmentRatio,
      inPrecisionZone: angleDelta <= layer.toleranceDeg,
      hasIntersection: Boolean(this.lastSliceResult?.hasIntersection),
      selectedPrediction: this.selectedPrediction,
      lastOutcome: this.lastOutcome,
      muted: this.audio.isMuted(),
      accuracyPct,
      cutsCompleted: this.cutsCompleted,
      correctPredictions: this.correctPredictions
    };
  }
  getDebugState() {
    const snap = this.getHudSnapshot();
    return {
      screen: snap.screen,
      mode: snap.mode,
      phase: snap.phase,
      score: snap.score,
      lives: 3,
      streak: snap.streak,
      roundIndex: snap.roundIndex,
      timeRemaining: snap.timeRemaining,
      solidType: snap.solidType,
      selectedPrediction: snap.selectedPrediction,
      plane: snap.plane,
      player: { ...snap.plane }
    };
  }
  emitHud() {
    this.emit("hud", this.getHudSnapshot());
  }
  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }
};

// src/ui/hud.ts
var SHAPE_CARDS = [
  {
    id: "triangle",
    label: "Triangle",
    svg: '<polygon points="18,4 32,30 4,30"/>'
  },
  {
    id: "rectangle",
    label: "Rectangle",
    svg: '<rect x="5" y="8" width="26" height="20" rx="1"/>'
  },
  {
    id: "trapezoid",
    label: "Trapezoid",
    svg: '<polygon points="10,8 26,8 33,28 3,28"/>'
  },
  {
    id: "pentagon",
    label: "Pentagon",
    svg: '<polygon points="18,3 33,14 27,31 9,31 3,14"/>'
  },
  {
    id: "hexagon",
    label: "Hexagon",
    svg: '<polygon points="10,5 26,5 34,18 26,31 10,31 2,18"/>'
  }
];
var StudioHud = class {
  root;
  controller;
  // Screens
  titleOverlay;
  gameplayHud;
  gameoverOverlay;
  startStudioBtn;
  startRushBtn;
  // Top bar
  stageBadge;
  solidTitle;
  layerPill;
  hintBanner;
  scoreVal;
  streakVal;
  timerBox;
  timerVal;
  muteBtn;
  // Plane controls
  pitchSlider;
  yawSlider;
  offsetSlider;
  pitchVal;
  yawVal;
  offsetVal;
  deltaReadout;
  alignBarFill;
  // Prediction & fire
  shapeButtons = /* @__PURE__ */ new Map();
  fireBtn;
  // Result toast
  resultPanel;
  resultBadge;
  resultTitle;
  resultBonus;
  resultFact;
  nextBtn;
  // Game Over summary
  goTitle;
  goScore;
  goBest;
  goAccuracy;
  goCuts;
  constructor(root, controller) {
    this.root = root;
    this.controller = controller;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    this.root.innerHTML = `
      <!-- TITLE OVERLAY -->
      <section class="overlay title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="eyebrow">GRADE 7 GEOMETRY \xB7 3D OPTICAL LAB</div>
          <h1 class="game-title">PRISM LASER SLICER</h1>
          <p class="title-sub">
            Steer a 3D laser plane through translucent prisms &amp; pyramids, predict the 2D cross-section polygon, and slice open the crystal to reveal the true facet.
          </p>
          <div class="title-actions">
            <button id="btn-start-studio" class="cta-btn primary" data-gate="loading" disabled>
              <span class="cta-label">STUDIO MODE</span>
              <span class="cta-meta">10 Guided &amp; Layered Stages</span>
            </button>
            <button id="btn-start-rush" class="cta-btn accent" data-gate="loading" disabled>
              <span class="cta-label">TIME-TRIAL RUSH</span>
              <span class="cta-meta">90s Speed &amp; Streak Run</span>
            </button>
          </div>
          <div class="controls-hint">
            ${isCoarse ? "Drag crystal to orbit \xB7 Tap presets &amp; sliders to aim \xB7 Pick 2D shape &amp; SLICE" : "Drag to Orbit \xB7 Scroll to Zoom \xB7 W/A/S/D or Sliders to Aim \xB7 1/2/3 Snap \xB7 Space to Slice"}
          </div>
        </div>
      </section>

      <!-- GAMEPLAY HUD -->
      <section class="gameplay-hud hidden" id="gameplay-hud">
        <header class="hud-top">
          <div class="hud-plate solid-info">
            <div class="solid-meta-row">
              <span class="stage-badge" id="hud-stage">STAGE 01</span>
              <span class="layer-pill hidden" id="hud-layer">LAYER 1/2</span>
            </div>
            <div class="solid-name" id="hud-solid">Right Rectangular Prism</div>
          </div>

          <div class="hud-plate hint-plate" id="hud-hint">
            Align a HORIZONTAL cut (0\xB0) across the prism.
          </div>

          <div class="hud-stats">
            <div class="hud-plate stat-chip hidden" id="hud-timer-box">
              <span class="stat-label">TIME</span>
              <span class="stat-value mono" id="hud-timer">90s</span>
            </div>
            <div class="hud-plate stat-chip">
              <span class="stat-label">SCORE</span>
              <span class="stat-value mono" id="hud-score">0</span>
            </div>
            <div class="hud-plate stat-chip">
              <span class="stat-label">STREAK</span>
              <span class="stat-value mono" id="hud-streak">x1</span>
            </div>
            <button class="icon-btn" id="btn-mute" title="Toggle Audio" aria-label="Toggle Audio">\u{1F50A}</button>
            <button class="icon-btn" id="btn-menu" title="Menu" aria-label="Menu">\u2630</button>
          </div>
        </header>

        <!-- REVEAL RESULT BANNER -->
        <aside class="result-panel hidden" id="result-panel">
          <div class="result-header">
            <span class="result-badge" id="result-badge">MATCH</span>
            <span class="result-bonus mono" id="result-bonus">+200 PTS</span>
          </div>
          <div class="result-title" id="result-title">HEXAGON</div>
          <p class="result-fact" id="result-fact"></p>
          <button class="cta-btn primary compact" id="btn-next">NEXT CRYSTAL \u2192</button>
        </aside>

        <!-- BOTTOM DOCK -->
        <footer class="hud-bottom">
          <!-- LEFT: PLANE CALIBRATION -->
          <div class="hud-plate dock-panel plane-panel">
            <div class="panel-head">
              <span class="panel-title">LASER PLANE</span>
              <span class="delta-pill mono" id="hud-delta">\u0394 12.0\xB0</span>
            </div>
            <div class="align-bar">
              <div class="align-bar-fill" id="align-bar-fill"></div>
            </div>
            <div class="preset-row">
              <button class="preset-btn" data-preset="horizontal">HORIZ 0\xB0</button>
              <button class="preset-btn" data-preset="vertical">VERT 90\xB0</button>
              <button class="preset-btn" data-preset="diagonal">DIAG 48\xB0</button>
            </div>
            <div class="sliders-grid">
              <label class="slider-row">
                <span class="slider-lbl">PITCH</span>
                <input type="range" id="sl-pitch" min="-90" max="90" step="1" value="30" />
                <span class="slider-num mono" id="val-pitch">30\xB0</span>
              </label>
              <label class="slider-row">
                <span class="slider-lbl">YAW</span>
                <input type="range" id="sl-yaw" min="-180" max="180" step="1" value="15" />
                <span class="slider-num mono" id="val-yaw">15\xB0</span>
              </label>
              <label class="slider-row">
                <span class="slider-lbl">OFFSET</span>
                <input type="range" id="sl-offset" min="-0.85" max="0.85" step="0.02" value="0" />
                <span class="slider-num mono" id="val-offset">0.00</span>
              </label>
            </div>
          </div>

          <!-- RIGHT: 2D CROSS-SECTION PREDICTION + FIRE -->
          <div class="hud-plate dock-panel predict-panel">
            <div class="panel-head">
              <span class="panel-title">PREDICT 2D CROSS-SECTION</span>
            </div>
            <div class="shape-grid" id="shape-grid">
              ${SHAPE_CARDS.map(
      (c) => `
                <button class="shape-card" data-shape="${c.id}">
                  <svg viewBox="0 0 36 36" class="shape-svg" aria-hidden="true">${c.svg}</svg>
                  <span class="shape-name">${c.label}</span>
                </button>
              `
    ).join("")}
            </div>
            <button class="fire-btn" id="btn-fire" disabled>
              SELECT 2D SHAPE TO SLICE
            </button>
          </div>
        </footer>
      </section>

      <!-- GAME OVER / STUDIO COMPLETE OVERLAY -->
      <section class="overlay gameover-overlay hidden" id="gameover-overlay">
        <div class="title-card">
          <div class="eyebrow">OPTICAL SESSION COMPLETE</div>
          <h2 class="game-title" id="go-title">STUDIO COMPLETE</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <span class="stat-label">FINAL SCORE</span>
              <span class="summary-val mono" id="go-score">0</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">BEST SCORE</span>
              <span class="summary-val mono" id="go-best">0</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">ACCURACY</span>
              <span class="summary-val mono" id="go-acc">100%</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">CRYSTALS SLICED</span>
              <span class="summary-val mono" id="go-cuts">0</span>
            </div>
          </div>
          <div class="title-actions">
            <button id="btn-retry" class="cta-btn primary">PLAY AGAIN</button>
            <button id="btn-back-title" class="cta-btn accent">MAIN MENU</button>
          </div>
        </div>
      </section>
    `;
    this.titleOverlay = this.q("#title-overlay");
    this.gameplayHud = this.q("#gameplay-hud");
    this.gameoverOverlay = this.q("#gameover-overlay");
    this.startStudioBtn = this.q("#btn-start-studio");
    this.startRushBtn = this.q("#btn-start-rush");
    this.stageBadge = this.q("#hud-stage");
    this.solidTitle = this.q("#hud-solid");
    this.layerPill = this.q("#hud-layer");
    this.hintBanner = this.q("#hud-hint");
    this.scoreVal = this.q("#hud-score");
    this.streakVal = this.q("#hud-streak");
    this.timerBox = this.q("#hud-timer-box");
    this.timerVal = this.q("#hud-timer");
    this.muteBtn = this.q("#btn-mute");
    this.pitchSlider = this.q("#sl-pitch");
    this.yawSlider = this.q("#sl-yaw");
    this.offsetSlider = this.q("#sl-offset");
    this.pitchVal = this.q("#val-pitch");
    this.yawVal = this.q("#val-yaw");
    this.offsetVal = this.q("#val-offset");
    this.deltaReadout = this.q("#hud-delta");
    this.alignBarFill = this.q("#align-bar-fill");
    this.fireBtn = this.q("#btn-fire");
    this.resultPanel = this.q("#result-panel");
    this.resultBadge = this.q("#result-badge");
    this.resultTitle = this.q("#result-title");
    this.resultBonus = this.q("#result-bonus");
    this.resultFact = this.q("#result-fact");
    this.nextBtn = this.q("#btn-next");
    this.goTitle = this.q("#go-title");
    this.goScore = this.q("#go-score");
    this.goBest = this.q("#go-best");
    this.goAccuracy = this.q("#go-acc");
    this.goCuts = this.q("#go-cuts");
    this.startStudioBtn.addEventListener("click", () => this.controller.startMode("studio"));
    this.startRushBtn.addEventListener("click", () => this.controller.startMode("rush"));
    this.q("#btn-retry").addEventListener("click", () => {
      const snap = this.controller.getHudSnapshot();
      this.controller.startMode(snap.mode);
    });
    this.q("#btn-back-title").addEventListener("click", () => this.controller.returnToTitle());
    this.q("#btn-menu").addEventListener("click", () => this.controller.returnToTitle());
    this.muteBtn.addEventListener("click", () => this.controller.toggleMute());
    this.root.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        this.controller.snapPreset(preset);
      });
    });
    this.pitchSlider.addEventListener("input", () => {
      this.controller.setPlane({ pitch: Number(this.pitchSlider.value) });
    });
    this.yawSlider.addEventListener("input", () => {
      this.controller.setPlane({ yaw: Number(this.yawSlider.value) });
    });
    this.offsetSlider.addEventListener("input", () => {
      this.controller.setPlane({ offset: Number(this.offsetSlider.value) });
    });
    this.root.querySelectorAll(".shape-card").forEach((btn) => {
      const shape = btn.dataset.shape;
      this.shapeButtons.set(shape, btn);
      btn.addEventListener("click", () => this.controller.selectPrediction(shape));
    });
    this.fireBtn.addEventListener("click", () => this.controller.fireLaser());
    this.nextBtn.addEventListener("click", () => this.controller.nextStep());
    this.controller.on("hud", (snap) => this.render(snap));
  }
  q(selector) {
    const el = this.root.querySelector(selector);
    if (!el) throw new Error(`Missing HUD element: ${selector}`);
    return el;
  }
  markReady() {
    this.startStudioBtn.disabled = false;
    this.startRushBtn.disabled = false;
    this.startStudioBtn.dataset.gate = "ready";
    this.startRushBtn.dataset.gate = "ready";
  }
  render(snap) {
    this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
    this.gameplayHud.classList.toggle("hidden", snap.screen !== "playing");
    this.gameoverOverlay.classList.toggle("hidden", snap.screen !== "gameover");
    if (snap.screen === "gameover") {
      this.goTitle.textContent = snap.mode === "studio" ? "STUDIO CAMPAIGN COMPLETE" : "TIME-TRIAL COMPLETE";
      this.goScore.textContent = String(snap.score);
      this.goBest.textContent = String(snap.bestScore);
      this.goAccuracy.textContent = `${snap.accuracyPct}%`;
      this.goCuts.textContent = String(snap.cutsCompleted);
      return;
    }
    if (snap.screen !== "playing") return;
    this.stageBadge.textContent = snap.mode === "studio" ? `${snap.challengeTitle}` : `RUSH \xB7 CUT #${snap.cutsCompleted + 1}`;
    this.solidTitle.textContent = snap.solidName;
    if (snap.totalLayers > 1) {
      this.layerPill.classList.remove("hidden");
      this.layerPill.textContent = snap.isWarping ? `WARPING CORE ${snap.layerIndex + 1}/${snap.totalLayers}` : `GEODE LAYER ${snap.layerIndex + 1}/${snap.totalLayers}`;
      this.layerPill.classList.toggle("warping", snap.isWarping);
    } else {
      this.layerPill.classList.add("hidden");
    }
    this.hintBanner.textContent = snap.promptHint;
    this.scoreVal.textContent = String(snap.score);
    const mult = Math.min(5, 1 + Math.floor(snap.streak / 2));
    this.streakVal.textContent = snap.streak > 0 ? `${snap.streak} (x${mult})` : "x1";
    this.timerBox.classList.toggle("hidden", snap.mode !== "rush");
    if (snap.mode === "rush") {
      const secs = Math.ceil(snap.timeRemaining);
      this.timerVal.textContent = `${secs}s`;
      this.timerBox.classList.toggle("urgent", secs <= 10);
    }
    this.muteBtn.textContent = snap.muted ? "\u{1F507}" : "\u{1F50A}";
    this.pitchSlider.value = String(snap.plane.pitch);
    this.yawSlider.value = String(snap.plane.yaw);
    this.offsetSlider.value = String(snap.plane.offset);
    this.pitchVal.textContent = `${snap.plane.pitch.toFixed(0)}\xB0`;
    this.yawVal.textContent = `${snap.plane.yaw.toFixed(0)}\xB0`;
    this.offsetVal.textContent = snap.plane.offset.toFixed(2);
    this.deltaReadout.textContent = snap.inPrecisionZone ? `LOCKED \u0394 ${snap.angleDeltaDeg.toFixed(1)}\xB0` : `\u0394 ${snap.angleDeltaDeg.toFixed(1)}\xB0`;
    this.deltaReadout.classList.toggle("locked", snap.inPrecisionZone);
    this.alignBarFill.style.width = `${Math.round(snap.alignmentRatio * 100)}%`;
    this.alignBarFill.classList.toggle("locked", snap.inPrecisionZone);
    for (const [shape, btn] of this.shapeButtons.entries()) {
      btn.classList.toggle("selected", snap.selectedPrediction === shape);
      btn.disabled = snap.phase !== "aiming";
    }
    const canFire = snap.phase === "aiming" && snap.selectedPrediction !== null && snap.hasIntersection;
    this.fireBtn.disabled = !canFire;
    if (snap.phase !== "aiming") {
      this.fireBtn.textContent = "LASER FIRED";
    } else if (!snap.hasIntersection) {
      this.fireBtn.textContent = "MOVE PLANE INTO CRYSTAL";
    } else if (!snap.selectedPrediction) {
      this.fireBtn.textContent = "PICK 2D SHAPE TO SLICE";
    } else {
      this.fireBtn.textContent = `FIRE LASER \xB7 ${snap.selectedPrediction.toUpperCase()}`;
    }
    const showResult = snap.phase === "revealed" && snap.lastOutcome !== null;
    this.resultPanel.classList.toggle("hidden", !showResult);
    if (showResult && snap.lastOutcome) {
      const out = snap.lastOutcome;
      this.resultBadge.textContent = out.isMatch ? "MATCH!" : "REVEALED";
      this.resultBadge.className = `result-badge ${out.isMatch ? "match" : "miss"}`;
      const tierStr = out.isMatch && out.precisionTier === "perfect" ? " \xB7 PERFECT" : out.isMatch && out.precisionTier === "great" ? " \xB7 GREAT" : "";
      this.resultBonus.textContent = out.pointsEarned > 0 ? `+${out.pointsEarned} PTS${tierStr}` : `\u0394 ${out.angleDeltaDeg.toFixed(1)}\xB0`;
      this.resultTitle.textContent = `ACTUAL: ${out.actualLabel.toUpperCase()}`;
      this.resultFact.textContent = out.mathFact;
      this.nextBtn.textContent = out.hasNextLayer ? "PEEL INNER CORE \u2192" : snap.mode === "studio" && snap.roundIndex + 1 >= snap.totalRounds ? "FINISH STUDIO \u2192" : "NEXT CRYSTAL \u2192";
    }
  }
};

// src/main.ts
async function boot() {
  const canvas = document.getElementById("game-canvas");
  const hudRoot = document.getElementById("hud-root");
  if (!canvas || !hudRoot) {
    throw new Error("Missing #game-canvas or #hud-root");
  }
  const studioScene = new StudioScene(canvas);
  const audio = new StudioAudio();
  const controller = new GameController(studioScene, audio);
  const hud = new StudioHud(hudRoot, controller);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    controller.pause();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    controller.resume();
  });
  const handleResize = () => {
    studioScene.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", handleResize);
  handleResize();
  window.game = {
    get state() {
      return controller.getDebugState();
    },
    sim(seconds) {
      const step = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < steps; i++) {
        controller.step(step);
      }
      studioScene.render();
    },
    pause() {
      controller.pause();
    },
    resume() {
      controller.resume();
    },
    startMode(mode) {
      controller.startMode(mode);
    },
    setPlane(partial) {
      controller.setPlane(partial, false);
    },
    selectPrediction(shape) {
      controller.selectPrediction(shape);
    },
    fireLaser() {
      controller.fireLaser();
    },
    nextStep() {
      controller.nextStep();
    },
    alignToTarget() {
      controller.alignToTarget();
    }
  };
  await Promise.all([
    document.fonts.ready.catch(() => void 0),
    studioScene.loadModelsAndWarmup()
  ]);
  hud.markReady();
  controller.emitHud();
  const timer = new THREE4.Timer();
  const loop = (now) => {
    requestAnimationFrame(loop);
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    controller.step(dt);
    studioScene.render();
  };
  requestAnimationFrame(loop);
}
void boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZS9zdHVkaW9TY2VuZS50cyIsICIuLi9zcmMvbWF0aC9wb2x5aGVkcm9uLnRzIiwgIi4uL3NyYy9zY2VuZS9zaGFkZXJXYXJtdXAudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9nYW1lL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2dhbWUvbGV2ZWxzLnRzIiwgIi4uL3NyYy9nYW1lL2NvbnRyb2xsZXIudHMiLCAiLi4vc3JjL3VpL2h1ZC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IFN0dWRpb1NjZW5lIH0gZnJvbSAnLi9zY2VuZS9zdHVkaW9TY2VuZSc7XG5pbXBvcnQgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vZ2FtZS9hdWRpbyc7XG5pbXBvcnQgeyBHYW1lQ29udHJvbGxlciB9IGZyb20gJy4vZ2FtZS9jb250cm9sbGVyJztcbmltcG9ydCB7IFN0dWRpb0h1ZCB9IGZyb20gJy4vdWkvaHVkJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBjb25zdCBodWRSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb290Jyk7XG4gIGlmICghY2FudmFzIHx8ICFodWRSb290KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNnYW1lLWNhbnZhcyBvciAjaHVkLXJvb3QnKTtcbiAgfVxuXG4gIGNvbnN0IHN0dWRpb1NjZW5lID0gbmV3IFN0dWRpb1NjZW5lKGNhbnZhcyk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IFN0dWRpb0F1ZGlvKCk7XG4gIGNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgR2FtZUNvbnRyb2xsZXIoc3R1ZGlvU2NlbmUsIGF1ZGlvKTtcbiAgY29uc3QgaHVkID0gbmV3IFN0dWRpb0h1ZChodWRSb290LCBjb250cm9sbGVyKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBjb250cm9sbGVyLnBhdXNlKCk7XG4gIH0pO1xuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgY29udHJvbGxlci5yZXN1bWUoKTtcbiAgfSk7XG5cbiAgY29uc3QgaGFuZGxlUmVzaXplID0gKCkgPT4ge1xuICAgIHN0dWRpb1NjZW5lLnJlc2l6ZSh3aW5kb3cuaW5uZXJXaWR0aCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgfTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG4gIGhhbmRsZVJlc2l6ZSgpO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBjb250cm9sbGVyLmdldERlYnVnU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvIHN0ZXApKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb250cm9sbGVyLnN0ZXAoc3RlcCk7XG4gICAgICB9XG4gICAgICBzdHVkaW9TY2VuZS5yZW5kZXIoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgY29udHJvbGxlci5wYXVzZSgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgY29udHJvbGxlci5yZXN1bWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0TW9kZShtb2RlKSB7XG4gICAgICBjb250cm9sbGVyLnN0YXJ0TW9kZShtb2RlKTtcbiAgICB9LFxuICAgIHNldFBsYW5lKHBhcnRpYWwpIHtcbiAgICAgIGNvbnRyb2xsZXIuc2V0UGxhbmUocGFydGlhbCwgZmFsc2UpO1xuICAgIH0sXG4gICAgc2VsZWN0UHJlZGljdGlvbihzaGFwZSkge1xuICAgICAgY29udHJvbGxlci5zZWxlY3RQcmVkaWN0aW9uKHNoYXBlKTtcbiAgICB9LFxuICAgIGZpcmVMYXNlcigpIHtcbiAgICAgIGNvbnRyb2xsZXIuZmlyZUxhc2VyKCk7XG4gICAgfSxcbiAgICBuZXh0U3RlcCgpIHtcbiAgICAgIGNvbnRyb2xsZXIubmV4dFN0ZXAoKTtcbiAgICB9LFxuICAgIGFsaWduVG9UYXJnZXQoKSB7XG4gICAgICBjb250cm9sbGVyLmFsaWduVG9UYXJnZXQoKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIExvYWQgR0xCIG1vZGVscywgd2FpdCBmb3IgZm9udHMsIGFuZCB3YXJtIHVwIFdlYkdMMiArIGJsb29tIHNoYWRlcnMgYmVmb3JlIHVubG9ja2luZyBTdGFydCBDVEFcbiAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCksXG4gICAgc3R1ZGlvU2NlbmUubG9hZE1vZGVsc0FuZFdhcm11cCgpLFxuICBdKTtcbiAgaHVkLm1hcmtSZWFkeSgpO1xuICBjb250cm9sbGVyLmVtaXRIdWQoKTtcblxuICBjb25zdCB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuICBjb25zdCBsb29wID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICAgIHRpbWVyLnVwZGF0ZShub3cpO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4odGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gICAgY29udHJvbGxlci5zdGVwKGR0KTtcbiAgICBzdHVkaW9TY2VuZS5yZW5kZXIoKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmJpdENvbnRyb2xzIH0gZnJvbSAndGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgRWZmZWN0Q29tcG9zZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvRWZmZWN0Q29tcG9zZXIuanMnO1xuaW1wb3J0IHsgUmVuZGVyUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9SZW5kZXJQYXNzLmpzJztcbmltcG9ydCB7IFVucmVhbEJsb29tUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9VbnJlYWxCbG9vbVBhc3MuanMnO1xuaW1wb3J0IHsgT3V0cHV0UGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9PdXRwdXRQYXNzLmpzJztcbmltcG9ydCB7IFJvb21FbnZpcm9ubWVudCB9IGZyb20gJ3RocmVlL2FkZG9ucy9lbnZpcm9ubWVudHMvUm9vbUVudmlyb25tZW50LmpzJztcbmltcG9ydCB0eXBlIHsgQ3J5c3RhbExheWVyU3BlYywgUGxhbmVDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBidWlsZENyb3NzU2VjdGlvbkdlb21ldHJ5LFxuICBidWlsZFBvbHloZWRyb25NZXNoZXMsXG4gIGNyZWF0ZVNvbGlkUG9seWhlZHJvbixcbiAgcGxhbmVDb25maWdUb05vcm1hbE9mZnNldCxcbiAgc2xpY2VQb2x5aGVkcm9uLFxuICB0cmFuc2Zvcm1Qb2x5aGVkcm9uLFxuICB0eXBlIFBvbHloZWRyb24sXG4gIHR5cGUgU2xpY2VSZXN1bHQsXG59IGZyb20gJy4uL21hdGgvcG9seWhlZHJvbic7XG5pbXBvcnQgeyB3YXJtdXBTaGFkZXJzIH0gZnJvbSAnLi9zaGFkZXJXYXJtdXAnO1xuXG5leHBvcnQgY29uc3QgQ1JZU1RBTF9DRU5URVJfWSA9IDIuMjU7XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9TY2VuZSB7XG4gIHB1YmxpYyByZWFkb25seSByZW5kZXJlcjogVEhSRUUuV2ViR0xSZW5kZXJlcjtcbiAgcHVibGljIHJlYWRvbmx5IHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgcHVibGljIHJlYWRvbmx5IGNhbWVyYTogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHB1YmxpYyByZWFkb25seSBjb250cm9sczogT3JiaXRDb250cm9scztcbiAgcHVibGljIHJlYWRvbmx5IGNvbXBvc2VyOiBFZmZlY3RDb21wb3NlcjtcblxuICBwcml2YXRlIHJlYWRvbmx5IGJsb29tUGFzczogVW5yZWFsQmxvb21QYXNzO1xuICBwcml2YXRlIHJlYWRvbmx5IGNyeXN0YWxTdGFnZSA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IGludGFjdEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgaW5uZXJQcmV2aWV3R3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBzcGxpdEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgcG9zSGFsZkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgbmVnSGFsZkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3Jvc3NTZWN0aW9uR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSBwcmV2aWV3TG9vcEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBwbGFuZVBpdm90ID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGFzZXJQbGFuZU1hdDogVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGFzZXJTd2VlcE1lc2g6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGFzZXJTd2VlcE1hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3J5c3RhbE1hdDogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3J5c3RhbEVkZ2VNYXQ6IFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IGlubmVyQ29yZU1hdDogVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3Jvc3NGaWxsTWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSByZWFkb25seSBjcm9zc0JvcmRlck1hdDogVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgcHJldmlld1RyYWNlTWF0OiBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbDtcblxuICAvLyBTcGFyayBwYXJ0aWNsZSBzeXN0ZW1cbiAgcHJpdmF0ZSByZWFkb25seSBzcGFya1BvaW50czogVEhSRUUuUG9pbnRzO1xuICBwcml2YXRlIHJlYWRvbmx5IHNwYXJrUG9zaXRpb25zOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3BhcmtWZWxvY2l0aWVzOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgc3BhcmtMaWZlID0gMDtcblxuICBwcml2YXRlIGFjdGl2ZUJhc2VQb2x5OiBQb2x5aGVkcm9uID0gY3JlYXRlU29saWRQb2x5aGVkcm9uKCdyZWN0YW5ndWxhcl9wcmlzbScsIDEpO1xuICBwcml2YXRlIGN1cnJlbnRXYXJwTWF0cml4ID0gbmV3IFRIUkVFLk1hdHJpeDQoKTtcbiAgcHJpdmF0ZSBjdXJyZW50V2FycFRpbWUgPSAwO1xuICBwcml2YXRlIGlzV2FycGluZyA9IGZhbHNlO1xuICBwcml2YXRlIHNwbGl0Tm9ybWFsID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCk7XG4gIHByaXZhdGUgc3BsaXRQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0U3BsaXRQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgc3dlZXBQcm9ncmVzcyA9IC0xO1xuICBwcml2YXRlIGF1dG9Sb3RhdGVUaXRsZSA9IHRydWU7XG4gIHByaXZhdGUgZWxhcHNlZFRpbWUgPSAwO1xuICBwcml2YXRlIGRpc3Bvc2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIGNvbnN0IGlzTW9iaWxlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7XG4gICAgICBjYW52YXMsXG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyxcbiAgICB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgaXNNb2JpbGUgPyAxLjUgOiAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFnWFRvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDg7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmZvZyA9IG5ldyBUSFJFRS5Gb2dFeHAyKDB4MDkwZTFjLCAwLjAzMik7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSg0MiwgMTYgLyA5LCAwLjEsIDgwKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoNC41LCAzLjYsIDUuNCk7XG5cbiAgICAvLyBQTVJFTSBzdHVkaW8gc29mdGJveCByZWZsZWN0aW9ucyBmb3IgY3J5c3RhbCBmYWNldHNcbiAgICBjb25zdCBwbXJlbSA9IG5ldyBUSFJFRS5QTVJFTUdlbmVyYXRvcih0aGlzLnJlbmRlcmVyKTtcbiAgICBjb25zdCByb29tRW52ID0gbmV3IFJvb21FbnZpcm9ubWVudCgpO1xuICAgIHRoaXMuc2NlbmUuZW52aXJvbm1lbnQgPSBwbXJlbS5mcm9tU2NlbmUocm9vbUVudiwgMC4wNCkudGV4dHVyZTtcbiAgICB0aGlzLnNjZW5lLmVudmlyb25tZW50SW50ZW5zaXR5ID0gMC42NTtcbiAgICByb29tRW52LmRpc3Bvc2UoKTtcbiAgICBwbXJlbS5kaXNwb3NlKCk7XG5cbiAgICAvLyBQb3N0LXByb2Nlc3NpbmcgcGlwZWxpbmUgd2l0aCBkaXNjaXBsaW5lZCBzZWxlY3RpdmUgYmxvb21cbiAgICB0aGlzLmNvbXBvc2VyID0gbmV3IEVmZmVjdENvbXBvc2VyKHRoaXMucmVuZGVyZXIpO1xuICAgIGNvbnN0IHJlbmRlclBhc3MgPSBuZXcgUmVuZGVyUGFzcyh0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gICAgdGhpcy5ibG9vbVBhc3MgPSBuZXcgVW5yZWFsQmxvb21QYXNzKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCksXG4gICAgICAwLjMyLFxuICAgICAgMC40MixcbiAgICAgIDAuODgsXG4gICAgKTtcbiAgICBjb25zdCBvdXRwdXRQYXNzID0gbmV3IE91dHB1dFBhc3MoKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3MocmVuZGVyUGFzcyk7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKHRoaXMuYmxvb21QYXNzKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3Mob3V0cHV0UGFzcyk7XG5cbiAgICAvLyBPcmJpdENvbnRyb2xzXG4gICAgdGhpcy5jb250cm9scyA9IG5ldyBPcmJpdENvbnRyb2xzKHRoaXMuY2FtZXJhLCBjYW52YXMpO1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlRGFtcGluZyA9IHRydWU7XG4gICAgdGhpcy5jb250cm9scy5kYW1waW5nRmFjdG9yID0gMC4wODtcbiAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZVBhbiA9IGZhbHNlO1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCBDUllTVEFMX0NFTlRFUl9ZLCAwKTtcbiAgICB0aGlzLmNvbnRyb2xzLm1pbkRpc3RhbmNlID0gNC4yO1xuICAgIHRoaXMuY29udHJvbHMubWF4RGlzdGFuY2UgPSAxMC41O1xuICAgIHRoaXMuY29udHJvbHMubWluUG9sYXJBbmdsZSA9IDAuMTg7XG4gICAgdGhpcy5jb250cm9scy5tYXhQb2xhckFuZ2xlID0gTWF0aC5QSSAqIDAuNTQ7XG4gICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcblxuICAgIHRoaXMuYnVpbGRTdHVkaW9FbnZpcm9ubWVudCgpO1xuXG4gICAgLy8gU2hhcmVkIG1hdGVyaWFscyAobXV0YXRlZCB2aWEgdW5pZm9ybXMvY29sb3IsIG5ldmVyIGNsb25lZCBvciByZWNvbXBpbGVkKVxuICAgIHRoaXMuY3J5c3RhbE1hdCA9IG5ldyBUSFJFRS5NZXNoUGh5c2ljYWxNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjMjJkM2VlJyksXG4gICAgICBlbWlzc2l2ZTogbmV3IFRIUkVFLkNvbG9yKCcjMDg5MWIyJyksXG4gICAgICBlbWlzc2l2ZUludGVuc2l0eTogMC4zNCxcbiAgICAgIHJvdWdobmVzczogMC4wOCxcbiAgICAgIG1ldGFsbmVzczogMC4wOCxcbiAgICAgIGNsZWFyY29hdDogMS4wLFxuICAgICAgY2xlYXJjb2F0Um91Z2huZXNzOiAwLjA1LFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuY3J5c3RhbEVkZ2VNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2E1ZjNmYycpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjkyLFxuICAgIH0pO1xuXG4gICAgdGhpcy5pbm5lckNvcmVNYXQgPSBuZXcgVEhSRUUuTWVzaFBoeXNpY2FsTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2ZhY2MxNScpLFxuICAgICAgZW1pc3NpdmU6IG5ldyBUSFJFRS5Db2xvcignI2Q5NzcwNicpLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuNDUsXG4gICAgICByb3VnaG5lc3M6IDAuMTIsXG4gICAgICBtZXRhbG5lc3M6IDAuMSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4zMixcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuY3Jvc3NGaWxsTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyM1ZWVhZDQnKSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC44MixcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuY3Jvc3NCb3JkZXJNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2ZmZmZmZicpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAxLjAsXG4gICAgfSk7XG5cbiAgICB0aGlzLnByZXZpZXdUcmFjZU1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogbmV3IFRIUkVFLkNvbG9yKCcjMzhiZGY4JyksXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuOTUsXG4gICAgfSk7XG5cbiAgICAvLyBUcmFuc2x1Y2VudCBob2xvZ3JhcGhpYyBsYXNlciBwbGFuZSBzaGFkZXJcbiAgICB0aGlzLmxhc2VyUGxhbmVNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICB1bmlmb3Jtczoge1xuICAgICAgICB1VGltZTogeyB2YWx1ZTogMCB9LFxuICAgICAgICB1Q29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzIyZDNlZScpIH0sXG4gICAgICAgIHVBbGlnbm1lbnQ6IHsgdmFsdWU6IDAgfSxcbiAgICAgICAgdUFscGhhOiB7IHZhbHVlOiAwLjMyIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvcjtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1QWxpZ25tZW50O1xuICAgICAgICB1bmlmb3JtIGZsb2F0IHVBbHBoYTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZlYzIgYyA9ICh2VXYgLSAwLjUpICogMi4wO1xuICAgICAgICAgIGZsb2F0IHIgPSBsZW5ndGgoYyk7XG4gICAgICAgICAgaWYgKHIgPiAxLjApIGRpc2NhcmQ7XG4gICAgICAgICAgZmxvYXQgcmluZyA9IHNtb290aHN0ZXAoMC45MiwgMC45OSwgcik7XG4gICAgICAgICAgZmxvYXQgZ3JpZCA9IChzaW4oYy54ICogMjYuMCkgKiBzaW4oYy55ICogMjYuMCkpICogMC41ICsgMC41O1xuICAgICAgICAgIGZsb2F0IHNjYW4gPSAwLjUgKyAwLjUgKiBzaW4oYy55ICogMTguMCAtIHVUaW1lICogMy41KTtcbiAgICAgICAgICBmbG9hdCBhbHBoYSA9ICgwLjE0ICsgMC4xMiAqIGdyaWQgKiBzY2FuICsgcmluZyAqIDAuNzIpICogdUFscGhhO1xuICAgICAgICAgIHZlYzMgY29sID0gdUNvbG9yICogKDEuMCArIHJpbmcgKiAxLjQgKyB1QWxpZ25tZW50ICogMC40NSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIGFscGhhKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcblxuICAgIGNvbnN0IHBsYW5lRGlzYyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5DaXJjbGVHZW9tZXRyeSgxLjk4LCA0OCksIHRoaXMubGFzZXJQbGFuZU1hdCk7XG4gICAgcGxhbmVEaXNjLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgdGhpcy5wbGFuZVBpdm90LmFkZChwbGFuZURpc2MpO1xuXG4gICAgLy8gU3dlZXBpbmcgbGFzZXIgYmVhbSBiYXIgaW5zaWRlIHBsYW5lUGl2b3RcbiAgICB0aGlzLmxhc2VyU3dlZXBNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IG5ldyBUSFJFRS5Db2xvcignI2UwZjJmZScpLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5sYXNlclN3ZWVwTWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgzLjksIDAuMDU1LCAwLjEyKSwgdGhpcy5sYXNlclN3ZWVwTWF0KTtcbiAgICB0aGlzLmxhc2VyU3dlZXBNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnBsYW5lUGl2b3QuYWRkKHRoaXMubGFzZXJTd2VlcE1lc2gpO1xuXG4gICAgLy8gU2NlbmUgaGllcmFyY2h5XG4gICAgdGhpcy5jcnlzdGFsU3RhZ2UucG9zaXRpb24uc2V0KDAsIENSWVNUQUxfQ0VOVEVSX1ksIDApO1xuICAgIHRoaXMuc3BsaXRHcm91cC5hZGQodGhpcy5wb3NIYWxmR3JvdXAsIHRoaXMubmVnSGFsZkdyb3VwLCB0aGlzLmNyb3NzU2VjdGlvbkdyb3VwKTtcbiAgICB0aGlzLnNwbGl0R3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuY3J5c3RhbFN0YWdlLmFkZChcbiAgICAgIHRoaXMuaW50YWN0R3JvdXAsXG4gICAgICB0aGlzLmlubmVyUHJldmlld0dyb3VwLFxuICAgICAgdGhpcy5zcGxpdEdyb3VwLFxuICAgICAgdGhpcy5wcmV2aWV3TG9vcEdyb3VwLFxuICAgICAgdGhpcy5wbGFuZVBpdm90LFxuICAgICk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5jcnlzdGFsU3RhZ2UpO1xuXG4gICAgLy8gU3BhcmsgcGFydGljbGVzXG4gICAgY29uc3Qgc3BhcmtDb3VudCA9IDkwO1xuICAgIHRoaXMuc3BhcmtQb3NpdGlvbnMgPSBuZXcgRmxvYXQzMkFycmF5KHNwYXJrQ291bnQgKiAzKTtcbiAgICB0aGlzLnNwYXJrVmVsb2NpdGllcyA9IG5ldyBGbG9hdDMyQXJyYXkoc3BhcmtDb3VudCAqIDMpO1xuICAgIGNvbnN0IHNwYXJrR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gICAgc3BhcmtHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUodGhpcy5zcGFya1Bvc2l0aW9ucywgMykpO1xuICAgIGNvbnN0IHNwYXJrTWF0ID0gbmV3IFRIUkVFLlBvaW50c01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IoJyM3ZGQzZmMnKSxcbiAgICAgIHNpemU6IDAuMDksXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuc3BhcmtQb2ludHMgPSBuZXcgVEhSRUUuUG9pbnRzKHNwYXJrR2VvLCBzcGFya01hdCk7XG4gICAgdGhpcy5zcGFya1BvaW50cy52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5jcnlzdGFsU3RhZ2UuYWRkKHRoaXMuc3BhcmtQb2ludHMpO1xuXG4gICAgdGhpcy5yZXNpemUod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3R1ZGlvRW52aXJvbm1lbnQoKTogdm9pZCB7XG4gICAgLy8gR3JhZGllbnQgc2t5IGRvbWVcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgc2lkZTogVEhSRUUuQmFja1NpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVaZW5pdGg6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzA3MGIxNScpIH0sXG4gICAgICAgIHVIb3Jpem9uOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMxMzIxM2MnKSB9LFxuICAgICAgICB1R3JvdW5kOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwNTA4MTAnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkRGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdldvcmxkRGlyID0gbm9ybWFsaXplKG1hdDMobW9kZWxNYXRyaXgpICogcG9zaXRpb24pO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdVplbml0aDtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVIb3Jpem9uO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdUdyb3VuZDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZXb3JsZERpcjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IGggPSBjbGFtcCh2V29ybGREaXIueSwgLTEuMCwgMS4wKTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IGggPj0gMC4wXG4gICAgICAgICAgICA/IG1peCh1SG9yaXpvbiwgdVplbml0aCwgcG93KG1heChoLCAxZS00KSwgMC41NSkpXG4gICAgICAgICAgICA6IG1peCh1SG9yaXpvbiwgdUdyb3VuZCwgcG93KG1heCgtaCwgMWUtNCksIDAuNDUpKTtcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgMS4wKTtcbiAgICAgICAgICAjaW5jbHVkZSA8dG9uZW1hcHBpbmdfZnJhZ21lbnQ+XG4gICAgICAgICAgI2luY2x1ZGUgPGNvbG9yc3BhY2VfZnJhZ21lbnQ+XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgdGhpcy5zY2VuZS5hZGQobmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDQyLCAyNCwgMTYpLCBza3lNYXQpKTtcblxuICAgIC8vIEJhbGFuY2VkIDMtcG9pbnQgc3R1ZGlvIGxpZ2h0aW5nIChrZWVwcyBkYXJrIHN0dWRpbyByZWFkYWJsZSAmIGNyaXNwKVxuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4ODhiNGZmLCAweDE2MjIzOCwgMS4yNSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICBjb25zdCBrZXlMaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZWVmNmZmLCAyLjQpO1xuICAgIGtleUxpZ2h0LnBvc2l0aW9uLnNldCg1LjUsIDkuNSwgNi41KTtcbiAgICBrZXlMaWdodC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBrZXlMaWdodC5zaGFkb3cubWFwU2l6ZS5zZXQoMTAyNCwgMTAyNCk7XG4gICAga2V5TGlnaHQuc2hhZG93LmNhbWVyYS5uZWFyID0gMTtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLmZhciA9IDI1O1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC02O1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEucmlnaHQgPSA2O1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEudG9wID0gNjtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC02O1xuICAgIGtleUxpZ2h0LnNoYWRvdy5iaWFzID0gLTAuMDAwNTtcbiAgICB0aGlzLnNjZW5lLmFkZChrZXlMaWdodCk7XG5cbiAgICBjb25zdCByaW1MaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4MzhiZGY4LCAxLjEpO1xuICAgIHJpbUxpZ2h0LnBvc2l0aW9uLnNldCgtNi4wLCA0LjUsIC01LjUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbUxpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSBob2xvZ3JhcGhpYyBzdHVkaW8gZ3JpZCBmbG9vclxuICAgIGNvbnN0IGZsb29yTWF0ID0gbmV3IFRIUkVFLlNoYWRlck1hdGVyaWFsKHtcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgZGVwdGhXcml0ZTogdHJ1ZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVHcmlkQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzFlM2E1ZicpIH0sXG4gICAgICAgIHVCYXNlQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzA4MGQxYScpIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2ZWM0IHdwID0gbW9kZWxNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICAgIHZXb3JsZFBvcyA9IHdwLnh5ejtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiB2aWV3TWF0cml4ICogd3A7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdUdyaWRDb2xvcjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVCYXNlQ29sb3I7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGRQb3M7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2ZWMyIGNvb3JkID0gdldvcmxkUG9zLnh6ICogMS4wO1xuICAgICAgICAgIHZlYzIgZ3JpZCA9IGFicyhmcmFjdChjb29yZCAtIDAuNSkgLSAwLjUpIC8gbWF4KGZ3aWR0aChjb29yZCksIDAuMDAxKTtcbiAgICAgICAgICBmbG9hdCBsaW5lID0gMS4wIC0gbWluKG1pbihncmlkLngsIGdyaWQueSksIDEuMCk7XG4gICAgICAgICAgZmxvYXQgZGlzdCA9IGxlbmd0aCh2V29ybGRQb3MueHopO1xuICAgICAgICAgIGZsb2F0IGZhZGUgPSAxLjAgLSBzbW9vdGhzdGVwKDQuMCwgMTguMCwgZGlzdCk7XG4gICAgICAgICAgZmxvYXQgcmluZ0dsb3cgPSBleHAoLWFicyhkaXN0IC0gMi42NSkgKiA0LjUpICogMC40NTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IG1peCh1QmFzZUNvbG9yLCB1R3JpZENvbG9yLCBsaW5lICogMC42NSAqIGZhZGUpICsgdmVjMygwLjA4LCAwLjU1LCAwLjc1KSAqIHJpbmdHbG93O1xuICAgICAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQoY29sLCAxLjApO1xuICAgICAgICAgICNpbmNsdWRlIDx0b25lbWFwcGluZ19mcmFnbWVudD5cbiAgICAgICAgICAjaW5jbHVkZSA8Y29sb3JzcGFjZV9mcmFnbWVudD5cbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICBjb25zdCBmbG9vciA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDQ0LCA0NCksIGZsb29yTWF0KTtcbiAgICBmbG9vci5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgIGZsb29yLnBvc2l0aW9uLnkgPSAwO1xuICAgIGZsb29yLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKGZsb29yKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkTW9kZWxzQW5kV2FybXVwKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgY29uc3QgW3BsaW50aEdsdGYsIGdhbnRyeUdsdGZdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9zdHVkaW9fcGxpbnRoLmdsYicpLFxuICAgICAgbG9hZGVyLmxvYWRBc3luYygnYXNzZXRzL21vZGVscy9sYXNlcl9nYW50cnkuZ2xiJyksXG4gICAgXSk7XG5cbiAgICBjb25zdCBwbGludGggPSBwbGludGhHbHRmLnNjZW5lO1xuICAgIHBsaW50aC50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICAgIGlmIChjaGlsZCBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgY2hpbGQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgIGNoaWxkLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuICAgIC8vIEdyb3VuZCBwbGludGggY2xlYW5seSBhdCB5ID0gMFxuICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChwbGludGgpO1xuICAgIHBsaW50aC5wb3NpdGlvbi55ID0gLWJveC5taW4ueTtcbiAgICB0aGlzLnNjZW5lLmFkZChwbGludGgpO1xuXG4gICAgY29uc3QgZ2FudHJ5ID0gZ2FudHJ5R2x0Zi5zY2VuZTtcbiAgICBnYW50cnkudHJhdmVyc2UoKGNoaWxkKSA9PiB7XG4gICAgICBpZiAoY2hpbGQgaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSB7XG4gICAgICAgIGNoaWxkLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgY2hpbGQucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMucGxhbmVQaXZvdC5hZGQoZ2FudHJ5KTtcblxuICAgIC8vIExvYWQgaW5pdGlhbCBkZW1vIGNyeXN0YWwgc28gdGl0bGUgc2NyZWVuIGxvb2tzIHJpY2ggaW1tZWRpYXRlbHlcbiAgICB0aGlzLmxvYWRDcnlzdGFsTGF5ZXIoXG4gICAgICB7XG4gICAgICAgIHNvbGlkOiAnaGV4YWdvbmFsX3ByaXNtJyxcbiAgICAgICAgY29sb3I6ICcjMjJkM2VlJyxcbiAgICAgICAgZW1pc3NpdmU6ICcjMDg5MWIyJyxcbiAgICAgICAgc2NhbGU6IDEuMCxcbiAgICAgICAgdGFyZ2V0U2hhcGU6ICdoZXhhZ29uJyxcbiAgICAgICAgdGFyZ2V0UGxhbmU6IHsgcGl0Y2g6IDAsIHlhdzogMCwgb2Zmc2V0OiAwIH0sXG4gICAgICAgIHRvbGVyYW5jZURlZzogOCxcbiAgICAgICAgcHJvbXB0SGludDogJycsXG4gICAgICAgIG1hdGhGYWN0OiAnJyxcbiAgICAgIH0sXG4gICAgICBudWxsLFxuICAgICk7XG5cbiAgICBhd2FpdCB3YXJtdXBTaGFkZXJzKHtcbiAgICAgIHJlbmRlcmVyOiB0aGlzLnJlbmRlcmVyLFxuICAgICAgc2NlbmU6IHRoaXMuc2NlbmUsXG4gICAgICBjYW1lcmE6IHRoaXMuY2FtZXJhLFxuICAgICAgY29tcG9zZXI6IHRoaXMuY29tcG9zZXIsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyR3JvdXAoZ3JvdXA6IFRIUkVFLkdyb3VwKTogdm9pZCB7XG4gICAgd2hpbGUgKGdyb3VwLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGNoaWxkID0gZ3JvdXAuY2hpbGRyZW5bMF07XG4gICAgICBncm91cC5yZW1vdmUoY2hpbGQpO1xuICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVEhSRUUuTWVzaCB8fCBjaGlsZCBpbnN0YW5jZW9mIFRIUkVFLkxpbmUgfHwgY2hpbGQgaW5zdGFuY2VvZiBUSFJFRS5MaW5lU2VnbWVudHMpIHtcbiAgICAgICAgY2hpbGQuZ2VvbWV0cnkuZGlzcG9zZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsb2FkQ3J5c3RhbExheWVyKGxheWVyOiBDcnlzdGFsTGF5ZXJTcGVjLCBuZXh0SW5uZXJMYXllcjogQ3J5c3RhbExheWVyU3BlYyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUJhc2VQb2x5ID0gY3JlYXRlU29saWRQb2x5aGVkcm9uKGxheWVyLnNvbGlkLCBsYXllci5zY2FsZSk7XG4gICAgdGhpcy5pc1dhcnBpbmcgPSBCb29sZWFuKGxheWVyLndhcnBpbmcpO1xuICAgIHRoaXMuY3VycmVudFdhcnBUaW1lID0gMDtcbiAgICB0aGlzLmN1cnJlbnRXYXJwTWF0cml4LmlkZW50aXR5KCk7XG5cbiAgICB0aGlzLmNyeXN0YWxNYXQuY29sb3Iuc2V0KGxheWVyLmNvbG9yKTtcbiAgICB0aGlzLmNyeXN0YWxNYXQuZW1pc3NpdmUuc2V0KGxheWVyLmVtaXNzaXZlKTtcbiAgICB0aGlzLmNyeXN0YWxFZGdlTWF0LmNvbG9yLnNldChsYXllci5jb2xvcikubGVycChuZXcgVEhSRUUuQ29sb3IoJyNmZmZmZmYnKSwgMC41NSk7XG5cbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5pbnRhY3RHcm91cCk7XG4gICAgdGhpcy5jbGVhckdyb3VwKHRoaXMuaW5uZXJQcmV2aWV3R3JvdXApO1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLnBvc0hhbGZHcm91cCk7XG4gICAgdGhpcy5jbGVhckdyb3VwKHRoaXMubmVnSGFsZkdyb3VwKTtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5jcm9zc1NlY3Rpb25Hcm91cCk7XG5cbiAgICBjb25zdCB7IG1lc2hHZW8sIGVkZ2VHZW8gfSA9IGJ1aWxkUG9seWhlZHJvbk1lc2hlcyh0aGlzLmFjdGl2ZUJhc2VQb2x5KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2gobWVzaEdlbywgdGhpcy5jcnlzdGFsTWF0KTtcbiAgICBjb25zdCBlZGdlcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMoZWRnZUdlbywgdGhpcy5jcnlzdGFsRWRnZU1hdCk7XG4gICAgdGhpcy5pbnRhY3RHcm91cC5hZGQobWVzaCwgZWRnZXMpO1xuICAgIHRoaXMuaW50YWN0R3JvdXAudmlzaWJsZSA9IHRydWU7XG4gICAgdGhpcy5pbnRhY3RHcm91cC5yb3RhdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgdGhpcy5pbnRhY3RHcm91cC5zY2FsZS5zZXQoMSwgMSwgMSk7XG5cbiAgICAvLyBJZiB0aGlzIGlzIGEgbXVsdGktbGF5ZXIgZ2VvZGUsIHJlbmRlciBhIHN1YnRsZSBnbG93aW5nIGlubmVyIGNvcmUgcHJldmlldyBpbnNpZGUgdGhlIG91dGVyIHNoZWxsXG4gICAgaWYgKG5leHRJbm5lckxheWVyKSB7XG4gICAgICBjb25zdCBpbm5lclBvbHkgPSBjcmVhdGVTb2xpZFBvbHloZWRyb24obmV4dElubmVyTGF5ZXIuc29saWQsIG5leHRJbm5lckxheWVyLnNjYWxlICogMC41Nik7XG4gICAgICBjb25zdCBpbm5lckJ1aWx0ID0gYnVpbGRQb2x5aGVkcm9uTWVzaGVzKGlubmVyUG9seSk7XG4gICAgICB0aGlzLmlubmVyQ29yZU1hdC5jb2xvci5zZXQobmV4dElubmVyTGF5ZXIuY29sb3IpO1xuICAgICAgdGhpcy5pbm5lckNvcmVNYXQuZW1pc3NpdmUuc2V0KG5leHRJbm5lckxheWVyLmVtaXNzaXZlKTtcbiAgICAgIHRoaXMuaW5uZXJQcmV2aWV3R3JvdXAuYWRkKG5ldyBUSFJFRS5NZXNoKGlubmVyQnVpbHQubWVzaEdlbywgdGhpcy5pbm5lckNvcmVNYXQpKTtcbiAgICAgIHRoaXMuaW5uZXJQcmV2aWV3R3JvdXAudmlzaWJsZSA9IHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaW5uZXJQcmV2aWV3R3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIHRoaXMuc3BsaXRHcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5wcmV2aWV3TG9vcEdyb3VwLnZpc2libGUgPSB0cnVlO1xuICAgIHRoaXMucGxhbmVQaXZvdC52aXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnNwbGl0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMudGFyZ2V0U3BsaXRQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5zd2VlcFByb2dyZXNzID0gLTE7XG4gICAgdGhpcy5sYXNlclN3ZWVwTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gIH1cblxuICBwdWJsaWMgZ2V0QWN0aXZlUG9seWhlZHJvbigpOiBQb2x5aGVkcm9uIHtcbiAgICBpZiAoIXRoaXMuaXNXYXJwaW5nKSByZXR1cm4gdGhpcy5hY3RpdmVCYXNlUG9seTtcbiAgICByZXR1cm4gdHJhbnNmb3JtUG9seWhlZHJvbih0aGlzLmFjdGl2ZUJhc2VQb2x5LCB0aGlzLmN1cnJlbnRXYXJwTWF0cml4KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVQbGFuZVZpc3VhbChcbiAgICBjZmc6IFBsYW5lQ29uZmlnLFxuICAgIGFsaWdubWVudFJhdGlvOiBudW1iZXIsXG4gICAgaW5QcmVjaXNpb25ab25lOiBib29sZWFuLFxuICAgIHNob3dMaXZlVHJhY2U6IGJvb2xlYW4sXG4gICk6IFNsaWNlUmVzdWx0IHtcbiAgICBjb25zdCB7IG5vcm1hbCwgb2Zmc2V0LCBxdWF0ZXJuaW9uIH0gPSBwbGFuZUNvbmZpZ1RvTm9ybWFsT2Zmc2V0KGNmZyk7XG4gICAgdGhpcy5wbGFuZVBpdm90LnF1YXRlcm5pb24uY29weShxdWF0ZXJuaW9uKTtcbiAgICB0aGlzLnBsYW5lUGl2b3QucG9zaXRpb24uY29weShub3JtYWwpLm11bHRpcGx5U2NhbGFyKG9mZnNldCk7XG5cbiAgICAvLyBTaGlmdCBsYXNlciBwbGFuZSBjb2xvciBmcm9tIGN5YW4gLT4gdml2aWQgZ29sZC1lbWVyYWxkIGFzIHBsYXllciBsb2NrcyBhbGlnbm1lbnRcbiAgICBjb25zdCBiYXNlQ29sID0gbmV3IFRIUkVFLkNvbG9yKCcjMjJkM2VlJyk7XG4gICAgY29uc3QgbG9ja0NvbCA9IG5ldyBUSFJFRS5Db2xvcignIzM0ZDM5OScpO1xuICAgIGNvbnN0IHBlcmZDb2wgPSBuZXcgVEhSRUUuQ29sb3IoJyNmYWNjMTUnKTtcbiAgICBjb25zdCBjb2wgPSBpblByZWNpc2lvblpvbmVcbiAgICAgID8gcGVyZkNvbFxuICAgICAgOiBiYXNlQ29sLmNsb25lKCkubGVycChsb2NrQ29sLCBNYXRoLm1heCgwLCAoYWxpZ25tZW50UmF0aW8gLSAwLjUpICogMikpO1xuICAgIHRoaXMubGFzZXJQbGFuZU1hdC51bmlmb3Jtcy51Q29sb3IudmFsdWUuY29weShjb2wpO1xuICAgIHRoaXMubGFzZXJQbGFuZU1hdC51bmlmb3Jtcy51QWxpZ25tZW50LnZhbHVlID0gYWxpZ25tZW50UmF0aW87XG5cbiAgICBjb25zdCBwb2x5ID0gdGhpcy5nZXRBY3RpdmVQb2x5aGVkcm9uKCk7XG4gICAgY29uc3QgcmVzID0gc2xpY2VQb2x5aGVkcm9uKHBvbHksIGNmZyk7XG5cbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5wcmV2aWV3TG9vcEdyb3VwKTtcbiAgICBpZiAoc2hvd0xpdmVUcmFjZSAmJiByZXMuaGFzSW50ZXJzZWN0aW9uICYmIHJlcy5jcm9zc1NlY3Rpb24pIHtcbiAgICAgIGNvbnN0IHsgYm9yZGVyR2VvIH0gPSBidWlsZENyb3NzU2VjdGlvbkdlb21ldHJ5KHJlcy5jcm9zc1NlY3Rpb24pO1xuICAgICAgdGhpcy5wcmV2aWV3VHJhY2VNYXQuY29sb3IuY29weShjb2wpO1xuICAgICAgdGhpcy5wcmV2aWV3VHJhY2VNYXQub3BhY2l0eSA9IGluUHJlY2lzaW9uWm9uZSA/IDEuMCA6IDAuNzI7XG4gICAgICBjb25zdCBsb29wID0gbmV3IFRIUkVFLkxpbmVMb29wKGJvcmRlckdlbywgdGhpcy5wcmV2aWV3VHJhY2VNYXQpO1xuICAgICAgdGhpcy5wcmV2aWV3TG9vcEdyb3VwLmFkZChsb29wKTtcbiAgICB9XG5cbiAgICByZXR1cm4gcmVzO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTbGljZVZpc3VhbChzbGljZVJlc3VsdDogU2xpY2VSZXN1bHQsIGlzTWF0Y2g6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXNsaWNlUmVzdWx0Lmhhc0ludGVyc2VjdGlvbiB8fCAhc2xpY2VSZXN1bHQuY3Jvc3NTZWN0aW9uKSByZXR1cm47XG5cbiAgICB0aGlzLnNwbGl0Tm9ybWFsLmNvcHkoc2xpY2VSZXN1bHQuY3Jvc3NTZWN0aW9uLm5vcm1hbCkubm9ybWFsaXplKCk7XG4gICAgdGhpcy5jbGVhckdyb3VwKHRoaXMucG9zSGFsZkdyb3VwKTtcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5uZWdIYWxmR3JvdXApO1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLmNyb3NzU2VjdGlvbkdyb3VwKTtcblxuICAgIGNvbnN0IHBvc0J1aWx0ID0gYnVpbGRQb2x5aGVkcm9uTWVzaGVzKHNsaWNlUmVzdWx0LnBvc2l0aXZlKTtcbiAgICB0aGlzLnBvc0hhbGZHcm91cC5hZGQoXG4gICAgICBuZXcgVEhSRUUuTWVzaChwb3NCdWlsdC5tZXNoR2VvLCB0aGlzLmNyeXN0YWxNYXQpLFxuICAgICAgbmV3IFRIUkVFLkxpbmVTZWdtZW50cyhwb3NCdWlsdC5lZGdlR2VvLCB0aGlzLmNyeXN0YWxFZGdlTWF0KSxcbiAgICApO1xuXG4gICAgY29uc3QgbmVnQnVpbHQgPSBidWlsZFBvbHloZWRyb25NZXNoZXMoc2xpY2VSZXN1bHQubmVnYXRpdmUpO1xuICAgIHRoaXMubmVnSGFsZkdyb3VwLmFkZChcbiAgICAgIG5ldyBUSFJFRS5NZXNoKG5lZ0J1aWx0Lm1lc2hHZW8sIHRoaXMuY3J5c3RhbE1hdCksXG4gICAgICBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKG5lZ0J1aWx0LmVkZ2VHZW8sIHRoaXMuY3J5c3RhbEVkZ2VNYXQpLFxuICAgICk7XG5cbiAgICBjb25zdCBjc0J1aWx0ID0gYnVpbGRDcm9zc1NlY3Rpb25HZW9tZXRyeShzbGljZVJlc3VsdC5jcm9zc1NlY3Rpb24pO1xuICAgIHRoaXMuY3Jvc3NGaWxsTWF0LmNvbG9yLnNldChpc01hdGNoID8gJyMzNGQzOTknIDogJyNmNDcyYjYnKTtcbiAgICB0aGlzLmNyb3NzQm9yZGVyTWF0LmNvbG9yLnNldCgnI2ZmZmZmZicpO1xuICAgIHRoaXMuY3Jvc3NTZWN0aW9uR3JvdXAuYWRkKFxuICAgICAgbmV3IFRIUkVFLk1lc2goY3NCdWlsdC5maWxsR2VvLCB0aGlzLmNyb3NzRmlsbE1hdCksXG4gICAgICBuZXcgVEhSRUUuTGluZUxvb3AoY3NCdWlsdC5ib3JkZXJHZW8sIHRoaXMuY3Jvc3NCb3JkZXJNYXQpLFxuICAgICk7XG5cbiAgICB0aGlzLmludGFjdEdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmlubmVyUHJldmlld0dyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnByZXZpZXdMb29wR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc3BsaXRHcm91cC52aXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnBvc0hhbGZHcm91cC5wb3NpdGlvbi5zZXQoMCwgMCwgMCk7XG4gICAgdGhpcy5uZWdIYWxmR3JvdXAucG9zaXRpb24uc2V0KDAsIDAsIDApO1xuXG4gICAgLy8gS2ljayBvZmYgZHJhbWF0aWMgbGFzZXIgc3dlZXAgJiBzcGFyayBidXJzdFxuICAgIHRoaXMuc3dlZXBQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5sYXNlclN3ZWVwTWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnRhcmdldFNwbGl0UHJvZ3Jlc3MgPSAxO1xuICAgIHRoaXMuc3BsaXRQcm9ncmVzcyA9IDA7XG5cbiAgICAvLyBFbWl0IHNwYXJrcyBhbG9uZyBjcm9zcy1zZWN0aW9uIHZlcnRpY2VzXG4gICAgY29uc3QgcHRzID0gc2xpY2VSZXN1bHQuY3Jvc3NTZWN0aW9uLnZlcnRpY2VzM0Q7XG4gICAgY29uc3QgY291bnQgPSB0aGlzLnNwYXJrUG9zaXRpb25zLmxlbmd0aCAvIDM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBwID0gcHRzW2kgJSBwdHMubGVuZ3RoXTtcbiAgICAgIHRoaXMuc3BhcmtQb3NpdGlvbnNbaSAqIDNdID0gcC54O1xuICAgICAgdGhpcy5zcGFya1Bvc2l0aW9uc1tpICogMyArIDFdID0gcC55O1xuICAgICAgdGhpcy5zcGFya1Bvc2l0aW9uc1tpICogMyArIDJdID0gcC56O1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gMS40ICsgTWF0aC5yYW5kb20oKSAqIDIuMjtcbiAgICAgIHRoaXMuc3BhcmtWZWxvY2l0aWVzW2kgKiAzXSA9IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkO1xuICAgICAgdGhpcy5zcGFya1ZlbG9jaXRpZXNbaSAqIDMgKyAxXSA9IChNYXRoLnJhbmRvbSgpIC0gMC4zKSAqIHNwZWVkO1xuICAgICAgdGhpcy5zcGFya1ZlbG9jaXRpZXNbaSAqIDMgKyAyXSA9IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkO1xuICAgIH1cbiAgICB0aGlzLnNwYXJrUG9pbnRzLmdlb21ldHJ5LmF0dHJpYnV0ZXMucG9zaXRpb24ubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuc3BhcmtMaWZlID0gMS4wO1xuICAgIHRoaXMuc3BhcmtQb2ludHMudmlzaWJsZSA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgc2V0VGl0bGVNb2RlKGlzVGl0bGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmF1dG9Sb3RhdGVUaXRsZSA9IGlzVGl0bGU7XG4gICAgdGhpcy5wbGFuZVBpdm90LnZpc2libGUgPSAhaXNUaXRsZTtcbiAgfVxuXG4gIHB1YmxpYyBvcmJpdEJ5KGR4OiBudW1iZXIsIGR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvZmZzZXQgPSB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jbG9uZSgpLnN1Yih0aGlzLmNvbnRyb2xzLnRhcmdldCk7XG4gICAgY29uc3Qgc3BoID0gbmV3IFRIUkVFLlNwaGVyaWNhbCgpLnNldEZyb21WZWN0b3IzKG9mZnNldCk7XG4gICAgc3BoLnRoZXRhIC09IGR4O1xuICAgIHNwaC5waGkgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoc3BoLnBoaSAtIGR5LCB0aGlzLmNvbnRyb2xzLm1pblBvbGFyQW5nbGUsIHRoaXMuY29udHJvbHMubWF4UG9sYXJBbmdsZSk7XG4gICAgb2Zmc2V0LnNldEZyb21TcGhlcmljYWwoc3BoKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5jb3B5KHRoaXMuY29udHJvbHMudGFyZ2V0KS5hZGQob2Zmc2V0KTtcbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZGlzcG9zZWQpIHJldHVybjtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGR0O1xuICAgIHRoaXMubGFzZXJQbGFuZU1hdC51bmlmb3Jtcy51VGltZS52YWx1ZSA9IHRoaXMuZWxhcHNlZFRpbWU7XG5cbiAgICBpZiAodGhpcy5hdXRvUm90YXRlVGl0bGUpIHtcbiAgICAgIHRoaXMub3JiaXRCeShkdCAqIDAuMjgsIDApO1xuICAgICAgdGhpcy5pbnRhY3RHcm91cC5yb3RhdGlvbi55ICs9IGR0ICogMC4yMjtcbiAgICB9IGVsc2UgaWYgKHRoaXMuaXNXYXJwaW5nICYmIHRoaXMuaW50YWN0R3JvdXAudmlzaWJsZSkge1xuICAgICAgLy8gR2VudGxlIHNoaWZ0aW5nL3dhcnBpbmcgaW5uZXIgY29yZSBtb3Rpb25cbiAgICAgIHRoaXMuY3VycmVudFdhcnBUaW1lICs9IGR0O1xuICAgICAgY29uc3Qgcm90WSA9IE1hdGguc2luKHRoaXMuY3VycmVudFdhcnBUaW1lICogMC43NSkgKiAwLjM2O1xuICAgICAgY29uc3QgcHVsc2UgPSAxLjAgKyBNYXRoLnNpbih0aGlzLmN1cnJlbnRXYXJwVGltZSAqIDEuOSkgKiAwLjA0NTtcbiAgICAgIHRoaXMuaW50YWN0R3JvdXAucm90YXRpb24uc2V0KDAsIHJvdFksIDApO1xuICAgICAgdGhpcy5pbnRhY3RHcm91cC5zY2FsZS5zZXQocHVsc2UsIDEuMCwgcHVsc2UpO1xuICAgICAgdGhpcy5jdXJyZW50V2FycE1hdHJpeC5jb21wb3NlKFxuICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLCAwKSxcbiAgICAgICAgbmV3IFRIUkVFLlF1YXRlcm5pb24oKS5zZXRGcm9tRXVsZXIobmV3IFRIUkVFLkV1bGVyKDAsIHJvdFksIDApKSxcbiAgICAgICAgbmV3IFRIUkVFLlZlY3RvcjMocHVsc2UsIDEuMCwgcHVsc2UpLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pbm5lclByZXZpZXdHcm91cC52aXNpYmxlKSB7XG4gICAgICB0aGlzLmlubmVyUHJldmlld0dyb3VwLnJvdGF0aW9uLnkgKz0gZHQgKiAwLjg1O1xuICAgIH1cblxuICAgIC8vIExhc2VyIHN3ZWVwIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnN3ZWVwUHJvZ3Jlc3MgPj0gMCkge1xuICAgICAgdGhpcy5zd2VlcFByb2dyZXNzICs9IGR0ICogMy42O1xuICAgICAgaWYgKHRoaXMuc3dlZXBQcm9ncmVzcyA8PSAxLjApIHtcbiAgICAgICAgY29uc3QgelBvcyA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKC0xLjksIDEuOSwgdGhpcy5zd2VlcFByb2dyZXNzKTtcbiAgICAgICAgdGhpcy5sYXNlclN3ZWVwTWVzaC5wb3NpdGlvbi5zZXQoMCwgMCwgelBvcyk7XG4gICAgICAgIHRoaXMubGFzZXJTd2VlcE1hdC5vcGFjaXR5ID0gTWF0aC5zaW4odGhpcy5zd2VlcFByb2dyZXNzICogTWF0aC5QSSkgKiAxLjA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN3ZWVwUHJvZ3Jlc3MgPSAtMTtcbiAgICAgICAgdGhpcy5sYXNlclN3ZWVwTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIHRoaXMubGFzZXJTd2VlcE1hdC5vcGFjaXR5ID0gMDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQaHlzaWNhbCBjcnlzdGFsIHNwbGl0dGluZyBhbmltYXRpb25cbiAgICBpZiAodGhpcy5zcGxpdEdyb3VwLnZpc2libGUpIHtcbiAgICAgIHRoaXMuc3BsaXRQcm9ncmVzcyA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKFxuICAgICAgICB0aGlzLnNwbGl0UHJvZ3Jlc3MsXG4gICAgICAgIHRoaXMudGFyZ2V0U3BsaXRQcm9ncmVzcyxcbiAgICAgICAgTWF0aC5taW4oMSwgZHQgKiA2LjUpLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IHNlcCA9IHRoaXMuc3BsaXRQcm9ncmVzcyAqIDAuNTY7XG4gICAgICB0aGlzLnBvc0hhbGZHcm91cC5wb3NpdGlvbi5jb3B5KHRoaXMuc3BsaXROb3JtYWwpLm11bHRpcGx5U2NhbGFyKHNlcCk7XG4gICAgICB0aGlzLm5lZ0hhbGZHcm91cC5wb3NpdGlvbi5jb3B5KHRoaXMuc3BsaXROb3JtYWwpLm11bHRpcGx5U2NhbGFyKC1zZXApO1xuICAgICAgdGhpcy5jcm9zc0ZpbGxNYXQub3BhY2l0eSA9IDAuNjggKyAwLjE2ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDQuNSk7XG4gICAgfVxuXG4gICAgLy8gU3BhcmsgcGFydGljbGVzIHVwZGF0ZVxuICAgIGlmICh0aGlzLnNwYXJrTGlmZSA+IDApIHtcbiAgICAgIHRoaXMuc3BhcmtMaWZlID0gTWF0aC5tYXgoMCwgdGhpcy5zcGFya0xpZmUgLSBkdCAqIDEuNDUpO1xuICAgICAgY29uc3QgcG9zQXR0ciA9IHRoaXMuc3BhcmtQb2ludHMuZ2VvbWV0cnkuYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgICBjb25zdCBjb3VudCA9IHBvc0F0dHIuY291bnQ7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgdGhpcy5zcGFya1Bvc2l0aW9uc1tpICogM10gKz0gdGhpcy5zcGFya1ZlbG9jaXRpZXNbaSAqIDNdICogZHQ7XG4gICAgICAgIHRoaXMuc3BhcmtQb3NpdGlvbnNbaSAqIDMgKyAxXSArPSB0aGlzLnNwYXJrVmVsb2NpdGllc1tpICogMyArIDFdICogZHQ7XG4gICAgICAgIHRoaXMuc3BhcmtQb3NpdGlvbnNbaSAqIDMgKyAyXSArPSB0aGlzLnNwYXJrVmVsb2NpdGllc1tpICogMyArIDJdICogZHQ7XG4gICAgICAgIHRoaXMuc3BhcmtWZWxvY2l0aWVzW2kgKiAzICsgMV0gLT0gMi4yICogZHQ7XG4gICAgICB9XG4gICAgICBwb3NBdHRyLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICh0aGlzLnNwYXJrUG9pbnRzLm1hdGVyaWFsIGFzIFRIUkVFLlBvaW50c01hdGVyaWFsKS5vcGFjaXR5ID0gdGhpcy5zcGFya0xpZmU7XG4gICAgICBpZiAodGhpcy5zcGFya0xpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXJrUG9pbnRzLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRoaXMuY29tcG9zZXIucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDEsIHdpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMSwgaGVpZ2h0KTtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3IC8gaDtcbiAgICAvLyBQdWxsIGNhbWVyYSBzbGlnaHRseSBiYWNrIG9uIG5hcnJvdy9wb3J0cmFpdCB2aWV3cG9ydHMgc28gY3J5c3RhbCBzdGF5cyBjZW50ZXJlZCBjbGVhbmx5XG4gICAgdGhpcy5jYW1lcmEuZm92ID0gdyAvIGggPCAxLjAgPyA1MiA6IDQyO1xuICAgIHRoaXMuY2FtZXJhLnVwZGF0ZVByb2plY3Rpb25NYXRyaXgoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICAgIHRoaXMuY29tcG9zZXIuc2V0U2l6ZSh3LCBoKTtcbiAgICB0aGlzLmJsb29tUGFzcy5yZXNvbHV0aW9uLnNldChNYXRoLmZsb29yKHcgKiAwLjUpLCBNYXRoLmZsb29yKGggKiAwLjUpKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuZGlzcG9zZWQgPSB0cnVlO1xuICAgIHRoaXMuY29udHJvbHMuZGlzcG9zZSgpO1xuICAgIHRoaXMuY29tcG9zZXIuZGlzcG9zZSgpO1xuICAgIHRoaXMucmVuZGVyZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUgeyBQbGFuZUNvbmZpZywgU2hhcGVUeXBlLCBTb2xpZFR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUG9seWhlZHJvbiB7XG4gIC8qKiBFYWNoIGZhY2UgaXMgYW4gb3JkZXJlZCBDQ1cgbG9vcCBvZiAzRCB2ZXJ0aWNlcyB2aWV3ZWQgZnJvbSBvdXRzaWRlLiAqL1xuICBmYWNlczogVEhSRUUuVmVjdG9yM1tdW107XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ3Jvc3NTZWN0aW9uUmVzdWx0IHtcbiAgdmVydGljZXMzRDogVEhSRUUuVmVjdG9yM1tdO1xuICB2ZXJ0aWNlczJEOiBUSFJFRS5WZWN0b3IyW107XG4gIHNoYXBlOiBTaGFwZVR5cGU7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIG5vcm1hbDogVEhSRUUuVmVjdG9yMztcbiAgY2VudGVyOiBUSFJFRS5WZWN0b3IzO1xuICBhcmVhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2xpY2VSZXN1bHQge1xuICBoYXNJbnRlcnNlY3Rpb246IGJvb2xlYW47XG4gIHBvc2l0aXZlOiBQb2x5aGVkcm9uO1xuICBuZWdhdGl2ZTogUG9seWhlZHJvbjtcbiAgY3Jvc3NTZWN0aW9uOiBDcm9zc1NlY3Rpb25SZXN1bHQgfCBudWxsO1xufVxuXG5leHBvcnQgY29uc3QgU09MSURfTEFCRUxTOiBSZWNvcmQ8U29saWRUeXBlLCBzdHJpbmc+ID0ge1xuICByZWN0YW5ndWxhcl9wcmlzbTogJ1JpZ2h0IFJlY3Rhbmd1bGFyIFByaXNtJyxcbiAgdHJpYW5ndWxhcl9wcmlzbTogJ1JpZ2h0IFRyaWFuZ3VsYXIgUHJpc20nLFxuICBoZXhhZ29uYWxfcHJpc206ICdSaWdodCBIZXhhZ29uYWwgUHJpc20nLFxuICBzcXVhcmVfcHlyYW1pZDogJ1NxdWFyZSBQeXJhbWlkJyxcbiAgdHJpYW5ndWxhcl9weXJhbWlkOiAnVHJpYW5ndWxhciBQeXJhbWlkJyxcbn07XG5cbmV4cG9ydCBjb25zdCBTSEFQRV9MQUJFTFM6IFJlY29yZDxTaGFwZVR5cGUsIHN0cmluZz4gPSB7XG4gIHRyaWFuZ2xlOiAnVHJpYW5nbGUnLFxuICByZWN0YW5nbGU6ICdSZWN0YW5nbGUnLFxuICB0cmFwZXpvaWQ6ICdUcmFwZXpvaWQnLFxuICBwZW50YWdvbjogJ1BlbnRhZ29uJyxcbiAgaGV4YWdvbjogJ0hleGFnb24nLFxufTtcblxuY29uc3QgRVBTID0gMWUtNDtcblxuLyoqIENvbnZlcnQgUGxhbmVDb25maWcgKHBpdGNoL3lhdy9vZmZzZXQgaW4gZGVncmVlcykgdG8gdW5pdCBub3JtYWwgYW5kIHNpZ25lZCBvZmZzZXQgZCAoZG90KHAsbik9ZCkuICovXG5leHBvcnQgZnVuY3Rpb24gcGxhbmVDb25maWdUb05vcm1hbE9mZnNldChjZmc6IFBsYW5lQ29uZmlnKToge1xuICBub3JtYWw6IFRIUkVFLlZlY3RvcjM7XG4gIG9mZnNldDogbnVtYmVyO1xuICBxdWF0ZXJuaW9uOiBUSFJFRS5RdWF0ZXJuaW9uO1xufSB7XG4gIC8vIHBpdGNoID0gMCAtPiBob3Jpem9udGFsIHBsYW5lIC0+IG5vcm1hbCA9ICgwLCAxLCAwKVxuICAvLyBwaXRjaCA9IDkwIC0+IHZlcnRpY2FsIHBsYW5lIC0+IG5vcm1hbCBsaWVzIGluIFhaIHBsYW5lIHJvdGF0ZWQgYnkgeWF3XG4gIGNvbnN0IHBpdGNoUmFkID0gVEhSRUUuTWF0aFV0aWxzLmRlZ1RvUmFkKGNmZy5waXRjaCk7XG4gIGNvbnN0IHlhd1JhZCA9IFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChjZmcueWF3KTtcbiAgY29uc3QgZXVsZXIgPSBuZXcgVEhSRUUuRXVsZXIocGl0Y2hSYWQsIHlhd1JhZCwgMCwgJ1lYWicpO1xuICBjb25zdCBxdWF0ZXJuaW9uID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKS5zZXRGcm9tRXVsZXIoZXVsZXIpO1xuICBjb25zdCBub3JtYWwgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAxLCAwKS5hcHBseVF1YXRlcm5pb24ocXVhdGVybmlvbikubm9ybWFsaXplKCk7XG4gIHJldHVybiB7IG5vcm1hbCwgb2Zmc2V0OiBjZmcub2Zmc2V0LCBxdWF0ZXJuaW9uIH07XG59XG5cbi8qKiBBbmd1bGFyIGRpZmZlcmVuY2UgaW4gZGVncmVlcyBiZXR3ZWVuIHR3byB1bmRpcmVjdGVkIHBsYW5lcyAoMFx1MDBCMCB0byA5MFx1MDBCMCkuICovXG5leHBvcnQgZnVuY3Rpb24gcGxhbmVBbmdsZURlbHRhRGVnKGE6IFBsYW5lQ29uZmlnLCBiOiBQbGFuZUNvbmZpZyk6IG51bWJlciB7XG4gIGNvbnN0IG5hID0gcGxhbmVDb25maWdUb05vcm1hbE9mZnNldChhKS5ub3JtYWw7XG4gIGNvbnN0IG5iID0gcGxhbmVDb25maWdUb05vcm1hbE9mZnNldChiKS5ub3JtYWw7XG4gIGNvbnN0IGRvdCA9IE1hdGgubWluKDEsIE1hdGguYWJzKG5hLmRvdChuYikpKTtcbiAgcmV0dXJuIFRIUkVFLk1hdGhVdGlscy5yYWRUb0RlZyhNYXRoLmFjb3MoZG90KSk7XG59XG5cbi8qKiBSb3RhdGUvc2NhbGUgYSBwb2x5aGVkcm9uIGNsZWFubHkgaW50byBhIG5ldyBQb2x5aGVkcm9uICh1c2VkIGZvciB3YXJwaW5nIGlubmVyIGNvcmVzKS4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0cmFuc2Zvcm1Qb2x5aGVkcm9uKHBvbHk6IFBvbHloZWRyb24sIG1hdHJpeDogVEhSRUUuTWF0cml4NCk6IFBvbHloZWRyb24ge1xuICByZXR1cm4ge1xuICAgIGZhY2VzOiBwb2x5LmZhY2VzLm1hcCgoZmFjZSkgPT4gZmFjZS5tYXAoKHYpID0+IHYuY2xvbmUoKS5hcHBseU1hdHJpeDQobWF0cml4KSkpLFxuICB9O1xufVxuXG4vKiogRW5zdXJlIGZhY2UgdmVydGljZXMgYXJlIHdvdW5kIENDVyB3aGVuIHZpZXdlZCBmcm9tIG91dHNpZGUgKG91dHdhcmQgbm9ybWFsIGF3YXkgZnJvbSBjZW50cm9pZCkuICovXG5mdW5jdGlvbiBvcmllbnRGYWNlc091dHdhcmQoZmFjZXM6IFRIUkVFLlZlY3RvcjNbXVtdKTogVEhSRUUuVmVjdG9yM1tdW10ge1xuICBjb25zdCBjZW50cm9pZCA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIGxldCBjb3VudCA9IDA7XG4gIGZvciAoY29uc3QgZiBvZiBmYWNlcykge1xuICAgIGZvciAoY29uc3QgdiBvZiBmKSB7XG4gICAgICBjZW50cm9pZC5hZGQodik7XG4gICAgICBjb3VudCsrO1xuICAgIH1cbiAgfVxuICBpZiAoY291bnQgPiAwKSBjZW50cm9pZC5kaXZpZGVTY2FsYXIoY291bnQpO1xuXG4gIHJldHVybiBmYWNlcy5tYXAoKGYpID0+IHtcbiAgICBjb25zdCBmYWNlQ2VudGVyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICBmb3IgKGNvbnN0IHYgb2YgZikgZmFjZUNlbnRlci5hZGQodik7XG4gICAgZmFjZUNlbnRlci5kaXZpZGVTY2FsYXIoZi5sZW5ndGgpO1xuICAgIGNvbnN0IGUxID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKGZbMV0sIGZbMF0pO1xuICAgIGNvbnN0IGUyID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKGZbMl0sIGZbMF0pO1xuICAgIGNvbnN0IG4gPSBuZXcgVEhSRUUuVmVjdG9yMygpLmNyb3NzVmVjdG9ycyhlMSwgZTIpO1xuICAgIGNvbnN0IG91dHdhcmQgPSBuZXcgVEhSRUUuVmVjdG9yMygpLnN1YlZlY3RvcnMoZmFjZUNlbnRlciwgY2VudHJvaWQpO1xuICAgIGlmIChuLmRvdChvdXR3YXJkKSA8IDApIHtcbiAgICAgIHJldHVybiBbLi4uZl0ucmV2ZXJzZSgpO1xuICAgIH1cbiAgICByZXR1cm4gZjtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZVJpZ2h0UHJpc20oYmFzZVB0c1haOiBbbnVtYmVyLCBudW1iZXJdW10sIGhlaWdodDogbnVtYmVyKTogUG9seWhlZHJvbiB7XG4gIGNvbnN0IGhhbGZIID0gaGVpZ2h0ICogMC41O1xuICBjb25zdCBuID0gYmFzZVB0c1haLmxlbmd0aDtcbiAgY29uc3QgYm90dG9tID0gYmFzZVB0c1haLm1hcCgoW3gsIHpdKSA9PiBuZXcgVEhSRUUuVmVjdG9yMyh4LCAtaGFsZkgsIHopKTtcbiAgY29uc3QgdG9wID0gYmFzZVB0c1haLm1hcCgoW3gsIHpdKSA9PiBuZXcgVEhSRUUuVmVjdG9yMyh4LCBoYWxmSCwgeikpO1xuXG4gIGNvbnN0IGZhY2VzOiBUSFJFRS5WZWN0b3IzW11bXSA9IFtdO1xuICBmYWNlcy5wdXNoKHRvcC5tYXAoKHYpID0+IHYuY2xvbmUoKSkpO1xuICBmYWNlcy5wdXNoKFsuLi5ib3R0b21dLnJldmVyc2UoKS5tYXAoKHYpID0+IHYuY2xvbmUoKSkpO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgY29uc3QgaiA9IChpICsgMSkgJSBuO1xuICAgIGZhY2VzLnB1c2goW2JvdHRvbVtpXS5jbG9uZSgpLCBib3R0b21bal0uY2xvbmUoKSwgdG9wW2pdLmNsb25lKCksIHRvcFtpXS5jbG9uZSgpXSk7XG4gIH1cbiAgcmV0dXJuIHsgZmFjZXM6IG9yaWVudEZhY2VzT3V0d2FyZChmYWNlcykgfTtcbn1cblxuZnVuY3Rpb24gY3JlYXRlUmlnaHRQeXJhbWlkKGJhc2VQdHNYWjogW251bWJlciwgbnVtYmVyXVtdLCBoZWlnaHQ6IG51bWJlcik6IFBvbHloZWRyb24ge1xuICAvLyBDZW50ZXIgdmVydGljYWxseSBzbyB2aXN1YWwgbWFzcyBzaXRzIG5pY2VseSBhcm91bmQgeT0wXG4gIGNvbnN0IHlCYXNlID0gLWhlaWdodCAqIDAuNDI7XG4gIGNvbnN0IHlBcGV4ID0gaGVpZ2h0ICogMC41ODtcbiAgY29uc3QgbiA9IGJhc2VQdHNYWi5sZW5ndGg7XG4gIGNvbnN0IGJhc2UgPSBiYXNlUHRzWFoubWFwKChbeCwgel0pID0+IG5ldyBUSFJFRS5WZWN0b3IzKHgsIHlCYXNlLCB6KSk7XG4gIGNvbnN0IGFwZXggPSBuZXcgVEhSRUUuVmVjdG9yMygwLCB5QXBleCwgMCk7XG5cbiAgY29uc3QgZmFjZXM6IFRIUkVFLlZlY3RvcjNbXVtdID0gW107XG4gIGZhY2VzLnB1c2goWy4uLmJhc2VdLnJldmVyc2UoKS5tYXAoKHYpID0+IHYuY2xvbmUoKSkpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgIGNvbnN0IGogPSAoaSArIDEpICUgbjtcbiAgICBmYWNlcy5wdXNoKFtiYXNlW2ldLmNsb25lKCksIGJhc2Vbal0uY2xvbmUoKSwgYXBleC5jbG9uZSgpXSk7XG4gIH1cbiAgcmV0dXJuIHsgZmFjZXM6IG9yaWVudEZhY2VzT3V0d2FyZChmYWNlcykgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVNvbGlkUG9seWhlZHJvbih0eXBlOiBTb2xpZFR5cGUsIHNjYWxlID0gMSk6IFBvbHloZWRyb24ge1xuICBsZXQgcG9seTogUG9seWhlZHJvbjtcbiAgc3dpdGNoICh0eXBlKSB7XG4gICAgY2FzZSAncmVjdGFuZ3VsYXJfcHJpc20nOiB7XG4gICAgICBjb25zdCB3ID0gMC45MjtcbiAgICAgIGNvbnN0IGQgPSAwLjY4O1xuICAgICAgcG9seSA9IGNyZWF0ZVJpZ2h0UHJpc20oXG4gICAgICAgIFtcbiAgICAgICAgICBbLXcsIC1kXSxcbiAgICAgICAgICBbdywgLWRdLFxuICAgICAgICAgIFt3LCBkXSxcbiAgICAgICAgICBbLXcsIGRdLFxuICAgICAgICBdLFxuICAgICAgICAyLjA1LFxuICAgICAgKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBjYXNlICd0cmlhbmd1bGFyX3ByaXNtJzoge1xuICAgICAgY29uc3QgciA9IDEuMTg7XG4gICAgICBjb25zdCBwdHM6IFtudW1iZXIsIG51bWJlcl1bXSA9IFtdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChpICogMiAqIE1hdGguUEkpIC8gMyAtIE1hdGguUEkgLyAyO1xuICAgICAgICBwdHMucHVzaChbTWF0aC5jb3MoYSkgKiByLCBNYXRoLnNpbihhKSAqIHJdKTtcbiAgICAgIH1cbiAgICAgIHBvbHkgPSBjcmVhdGVSaWdodFByaXNtKHB0cywgMi4wNSk7XG4gICAgICBicmVhaztcbiAgICB9XG4gICAgY2FzZSAnaGV4YWdvbmFsX3ByaXNtJzoge1xuICAgICAgY29uc3QgciA9IDEuMDg7XG4gICAgICBjb25zdCBwdHM6IFtudW1iZXIsIG51bWJlcl1bXSA9IFtdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChpICogTWF0aC5QSSkgLyAzO1xuICAgICAgICBwdHMucHVzaChbTWF0aC5jb3MoYSkgKiByLCBNYXRoLnNpbihhKSAqIHJdKTtcbiAgICAgIH1cbiAgICAgIHBvbHkgPSBjcmVhdGVSaWdodFByaXNtKHB0cywgMS45OCk7XG4gICAgICBicmVhaztcbiAgICB9XG4gICAgY2FzZSAnc3F1YXJlX3B5cmFtaWQnOiB7XG4gICAgICBjb25zdCBzID0gMS4wMjtcbiAgICAgIHBvbHkgPSBjcmVhdGVSaWdodFB5cmFtaWQoXG4gICAgICAgIFtcbiAgICAgICAgICBbLXMsIC1zXSxcbiAgICAgICAgICBbcywgLXNdLFxuICAgICAgICAgIFtzLCBzXSxcbiAgICAgICAgICBbLXMsIHNdLFxuICAgICAgICBdLFxuICAgICAgICAyLjI1LFxuICAgICAgKTtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgICBjYXNlICd0cmlhbmd1bGFyX3B5cmFtaWQnOiB7XG4gICAgICBjb25zdCByID0gMS4yODtcbiAgICAgIGNvbnN0IHB0czogW251bWJlciwgbnVtYmVyXVtdID0gW107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKGkgKiAyICogTWF0aC5QSSkgLyAzIC0gTWF0aC5QSSAvIDI7XG4gICAgICAgIHB0cy5wdXNoKFtNYXRoLmNvcyhhKSAqIHIsIE1hdGguc2luKGEpICogcl0pO1xuICAgICAgfVxuICAgICAgcG9seSA9IGNyZWF0ZVJpZ2h0UHlyYW1pZChwdHMsIDIuMjUpO1xuICAgICAgYnJlYWs7XG4gICAgfVxuICB9XG5cbiAgaWYgKHNjYWxlICE9PSAxKSB7XG4gICAgY29uc3QgbSA9IG5ldyBUSFJFRS5NYXRyaXg0KCkubWFrZVNjYWxlKHNjYWxlLCBzY2FsZSwgc2NhbGUpO1xuICAgIHJldHVybiB0cmFuc2Zvcm1Qb2x5aGVkcm9uKHBvbHksIG0pO1xuICB9XG4gIHJldHVybiBwb2x5O1xufVxuXG4vKiogQ2xpcCBhIGNvbnZleCAzRCBwb2x5Z29uIGFnYWluc3QgaGFsZi1zcGFjZSBkb3QocCwgbikgPj0gZCAoaWYga2VlcFBvc2l0aXZlKSBvciA8PSBkLiAqL1xuZnVuY3Rpb24gY2xpcFBvbHlnb25CeVBsYW5lKFxuICBmYWNlOiBUSFJFRS5WZWN0b3IzW10sXG4gIG5vcm1hbDogVEhSRUUuVmVjdG9yMyxcbiAgb2Zmc2V0OiBudW1iZXIsXG4gIGtlZXBQb3NpdGl2ZTogYm9vbGVhbixcbiAgY2FwQ29sbGVjdG9yPzogVEhSRUUuVmVjdG9yM1tdLFxuKTogVEhSRUUuVmVjdG9yM1tdIHtcbiAgY29uc3Qgb3V0OiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgY29uc3Qgc2lnbiA9IGtlZXBQb3NpdGl2ZSA/IDEgOiAtMTtcbiAgY29uc3QgbiA9IGZhY2UubGVuZ3RoO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgY29uc3QgY3VyciA9IGZhY2VbaV07XG4gICAgY29uc3QgbmV4dCA9IGZhY2VbKGkgKyAxKSAlIG5dO1xuICAgIGNvbnN0IGRDdXJyID0gKGN1cnIuZG90KG5vcm1hbCkgLSBvZmZzZXQpICogc2lnbjtcbiAgICBjb25zdCBkTmV4dCA9IChuZXh0LmRvdChub3JtYWwpIC0gb2Zmc2V0KSAqIHNpZ247XG5cbiAgICBjb25zdCBjdXJySW4gPSBkQ3VyciA+PSAtRVBTO1xuICAgIGNvbnN0IG5leHRJbiA9IGROZXh0ID49IC1FUFM7XG5cbiAgICBpZiAoY3VyckluKSB7XG4gICAgICBvdXQucHVzaChjdXJyLmNsb25lKCkpO1xuICAgICAgaWYgKE1hdGguYWJzKGRDdXJyKSA8PSBFUFMgJiYgY2FwQ29sbGVjdG9yKSB7XG4gICAgICAgIGNhcENvbGxlY3Rvci5wdXNoKGN1cnIuY2xvbmUoKSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKChkQ3VyciA+IEVQUyAmJiBkTmV4dCA8IC1FUFMpIHx8IChkQ3VyciA8IC1FUFMgJiYgZE5leHQgPiBFUFMpKSB7XG4gICAgICBjb25zdCB0ID0gZEN1cnIgLyAoZEN1cnIgLSBkTmV4dCk7XG4gICAgICBjb25zdCBpbnRlciA9IG5ldyBUSFJFRS5WZWN0b3IzKCkubGVycFZlY3RvcnMoY3VyciwgbmV4dCwgdCk7XG4gICAgICBvdXQucHVzaChpbnRlcik7XG4gICAgICBpZiAoY2FwQ29sbGVjdG9yKSBjYXBDb2xsZWN0b3IucHVzaChpbnRlci5jbG9uZSgpKTtcbiAgICB9XG4gIH1cblxuICAvLyBEZWR1cGxpY2F0ZSBjb25zZWN1dGl2ZSBuZWFyLWlkZW50aWNhbCB2ZXJ0aWNlc1xuICBjb25zdCBjbGVhbmVkOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcbiAgZm9yIChjb25zdCB2IG9mIG91dCkge1xuICAgIGlmIChjbGVhbmVkLmxlbmd0aCA9PT0gMCB8fCBjbGVhbmVkW2NsZWFuZWQubGVuZ3RoIC0gMV0uZGlzdGFuY2VUbyh2KSA+IDFlLTMpIHtcbiAgICAgIGNsZWFuZWQucHVzaCh2KTtcbiAgICB9XG4gIH1cbiAgaWYgKGNsZWFuZWQubGVuZ3RoID4gMSAmJiBjbGVhbmVkWzBdLmRpc3RhbmNlVG8oY2xlYW5lZFtjbGVhbmVkLmxlbmd0aCAtIDFdKSA8PSAxZS0zKSB7XG4gICAgY2xlYW5lZC5wb3AoKTtcbiAgfVxuICByZXR1cm4gY2xlYW5lZDtcbn1cblxuZnVuY3Rpb24gYnVpbGRQbGFuZUJhc2lzKG5vcm1hbDogVEhSRUUuVmVjdG9yMyk6IHsgdTogVEhSRUUuVmVjdG9yMzsgdjogVEhSRUUuVmVjdG9yMyB9IHtcbiAgY29uc3QgcmVmID0gTWF0aC5hYnMobm9ybWFsLnkpIDwgMC45ID8gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCkgOiBuZXcgVEhSRUUuVmVjdG9yMygxLCAwLCAwKTtcbiAgY29uc3QgdSA9IG5ldyBUSFJFRS5WZWN0b3IzKCkuY3Jvc3NWZWN0b3JzKHJlZiwgbm9ybWFsKS5ub3JtYWxpemUoKTtcbiAgY29uc3QgdiA9IG5ldyBUSFJFRS5WZWN0b3IzKCkuY3Jvc3NWZWN0b3JzKG5vcm1hbCwgdSkubm9ybWFsaXplKCk7XG4gIHJldHVybiB7IHUsIHYgfTtcbn1cblxuZnVuY3Rpb24gcG9seWdvbkFyZWEyRChwdHM6IFRIUkVFLlZlY3RvcjJbXSk6IG51bWJlciB7XG4gIGxldCBhcmVhID0gMDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgIGNvbnN0IGIgPSBwdHNbKGkgKyAxKSAlIHB0cy5sZW5ndGhdO1xuICAgIGFyZWEgKz0gYS54ICogYi55IC0gYi54ICogYS55O1xuICB9XG4gIHJldHVybiBNYXRoLmFicyhhcmVhKSAqIDAuNTtcbn1cblxuLyoqIFJlbW92ZSB0aW55IHNsaXZlciBlZGdlcyAmIG5lYXJseSBjb2xsaW5lYXIgdmVydGljZXMgc28gY2xhc3NpZmljYXRpb24gaXMgcm9jay1zb2xpZC4gKi9cbmZ1bmN0aW9uIHNpbXBsaWZ5UG9seWdvbkxvb3AoXG4gIHB0czNEOiBUSFJFRS5WZWN0b3IzW10sXG4gIHB0czJEOiBUSFJFRS5WZWN0b3IyW10sXG4pOiB7IHB0czNEOiBUSFJFRS5WZWN0b3IzW107IHB0czJEOiBUSFJFRS5WZWN0b3IyW10gfSB7XG4gIGxldCBhMyA9IFsuLi5wdHMzRF07XG4gIGxldCBhMiA9IFsuLi5wdHMyRF07XG5cbiAgLy8gTWVyZ2UgdmVyeSBzaG9ydCBlZGdlcyAoPCAwLjA1NSB1bml0cylcbiAgbGV0IGNoYW5nZWQgPSB0cnVlO1xuICB3aGlsZSAoY2hhbmdlZCAmJiBhMi5sZW5ndGggPiAzKSB7XG4gICAgY2hhbmdlZCA9IGZhbHNlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYTIubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGogPSAoaSArIDEpICUgYTIubGVuZ3RoO1xuICAgICAgaWYgKGEyW2ldLmRpc3RhbmNlVG8oYTJbal0pIDwgMC4wNTUpIHtcbiAgICAgICAgYTJbaV0gPSBhMltpXS5jbG9uZSgpLmFkZChhMltqXSkubXVsdGlwbHlTY2FsYXIoMC41KTtcbiAgICAgICAgYTNbaV0gPSBhM1tpXS5jbG9uZSgpLmFkZChhM1tqXSkubXVsdGlwbHlTY2FsYXIoMC41KTtcbiAgICAgICAgYTIuc3BsaWNlKGosIDEpO1xuICAgICAgICBhMy5zcGxpY2UoaiwgMSk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyBSZW1vdmUgbmVhcmx5IGNvbGxpbmVhciB2ZXJ0aWNlcyAodHVybiBhbmdsZSA8IDVcdTAwQjApXG4gIGNoYW5nZWQgPSB0cnVlO1xuICB3aGlsZSAoY2hhbmdlZCAmJiBhMi5sZW5ndGggPiAzKSB7XG4gICAgY2hhbmdlZCA9IGZhbHNlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYTIubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHByZXYgPSBhMlsoaSAtIDEgKyBhMi5sZW5ndGgpICUgYTIubGVuZ3RoXTtcbiAgICAgIGNvbnN0IGN1cnIgPSBhMltpXTtcbiAgICAgIGNvbnN0IG5leHQgPSBhMlsoaSArIDEpICUgYTIubGVuZ3RoXTtcbiAgICAgIGNvbnN0IGUxID0gbmV3IFRIUkVFLlZlY3RvcjIoKS5zdWJWZWN0b3JzKGN1cnIsIHByZXYpLm5vcm1hbGl6ZSgpO1xuICAgICAgY29uc3QgZTIgPSBuZXcgVEhSRUUuVmVjdG9yMigpLnN1YlZlY3RvcnMobmV4dCwgY3Vycikubm9ybWFsaXplKCk7XG4gICAgICBpZiAoZTEuZG90KGUyKSA+IE1hdGguY29zKFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZCg1KSkpIHtcbiAgICAgICAgYTIuc3BsaWNlKGksIDEpO1xuICAgICAgICBhMy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4geyBwdHMzRDogYTMsIHB0czJEOiBhMiB9O1xufVxuXG5mdW5jdGlvbiBjbGFzc2lmeVBvbHlnb24yRChwdHM6IFRIUkVFLlZlY3RvcjJbXSk6IHsgc2hhcGU6IFNoYXBlVHlwZTsgbGFiZWw6IHN0cmluZyB9IHtcbiAgY29uc3QgbiA9IHB0cy5sZW5ndGg7XG4gIGlmIChuIDw9IDMpIHtcbiAgICByZXR1cm4geyBzaGFwZTogJ3RyaWFuZ2xlJywgbGFiZWw6ICdUcmlhbmdsZScgfTtcbiAgfVxuICBpZiAobiA9PT0gNCkge1xuICAgIGNvbnN0IGVkZ2VzID0gW1xuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIoKS5zdWJWZWN0b3JzKHB0c1sxXSwgcHRzWzBdKSxcbiAgICAgIG5ldyBUSFJFRS5WZWN0b3IyKCkuc3ViVmVjdG9ycyhwdHNbMl0sIHB0c1sxXSksXG4gICAgICBuZXcgVEhSRUUuVmVjdG9yMigpLnN1YlZlY3RvcnMocHRzWzNdLCBwdHNbMl0pLFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIoKS5zdWJWZWN0b3JzKHB0c1swXSwgcHRzWzNdKSxcbiAgICBdO1xuICAgIGNvbnN0IGxlbnMgPSBlZGdlcy5tYXAoKGUpID0+IGUubGVuZ3RoKCkpO1xuICAgIGNvbnN0IGRpcnMgPSBlZGdlcy5tYXAoKGUpID0+IGUuY2xvbmUoKS5ub3JtYWxpemUoKSk7XG5cbiAgICBsZXQgYWxsUmlnaHRBbmdsZXMgPSB0cnVlO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBkb3QgPSBNYXRoLmFicyhkaXJzW2ldLmRvdChkaXJzWyhpICsgMSkgJSA0XSkpO1xuICAgICAgaWYgKGRvdCA+IE1hdGguc2luKFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZCg5LjUpKSkge1xuICAgICAgICBhbGxSaWdodEFuZ2xlcyA9IGZhbHNlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGFsbFJpZ2h0QW5nbGVzKSB7XG4gICAgICBjb25zdCBtaW5MZW4gPSBNYXRoLm1pbiguLi5sZW5zKTtcbiAgICAgIGNvbnN0IG1heExlbiA9IE1hdGgubWF4KC4uLmxlbnMpO1xuICAgICAgY29uc3QgaXNTcXVhcmUgPSBtYXhMZW4gLSBtaW5MZW4gPD0gbWF4TGVuICogMC4xMjtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNoYXBlOiAncmVjdGFuZ2xlJyxcbiAgICAgICAgbGFiZWw6IGlzU3F1YXJlID8gJ1NxdWFyZSAoUmVjdGFuZ2xlKScgOiAnUmVjdGFuZ2xlJyxcbiAgICAgIH07XG4gICAgfVxuICAgIHJldHVybiB7IHNoYXBlOiAndHJhcGV6b2lkJywgbGFiZWw6ICdUcmFwZXpvaWQnIH07XG4gIH1cbiAgaWYgKG4gPT09IDUpIHtcbiAgICByZXR1cm4geyBzaGFwZTogJ3BlbnRhZ29uJywgbGFiZWw6ICdQZW50YWdvbicgfTtcbiAgfVxuICByZXR1cm4geyBzaGFwZTogJ2hleGFnb24nLCBsYWJlbDogJ0hleGFnb24nIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzbGljZVBvbHloZWRyb24ocG9seTogUG9seWhlZHJvbiwgY2ZnOiBQbGFuZUNvbmZpZyk6IFNsaWNlUmVzdWx0IHtcbiAgY29uc3QgeyBub3JtYWwsIG9mZnNldCB9ID0gcGxhbmVDb25maWdUb05vcm1hbE9mZnNldChjZmcpO1xuXG4gIGNvbnN0IHBvc0ZhY2VzOiBUSFJFRS5WZWN0b3IzW11bXSA9IFtdO1xuICBjb25zdCBuZWdGYWNlczogVEhSRUUuVmVjdG9yM1tdW10gPSBbXTtcbiAgY29uc3QgcmF3Q2FwUG9pbnRzOiBUSFJFRS5WZWN0b3IzW10gPSBbXTtcblxuICBmb3IgKGNvbnN0IGZhY2Ugb2YgcG9seS5mYWNlcykge1xuICAgIGNvbnN0IHBGYWNlID0gY2xpcFBvbHlnb25CeVBsYW5lKGZhY2UsIG5vcm1hbCwgb2Zmc2V0LCB0cnVlLCByYXdDYXBQb2ludHMpO1xuICAgIGlmIChwRmFjZS5sZW5ndGggPj0gMykgcG9zRmFjZXMucHVzaChwRmFjZSk7XG4gICAgY29uc3QgbkZhY2UgPSBjbGlwUG9seWdvbkJ5UGxhbmUoZmFjZSwgbm9ybWFsLCBvZmZzZXQsIGZhbHNlKTtcbiAgICBpZiAobkZhY2UubGVuZ3RoID49IDMpIG5lZ0ZhY2VzLnB1c2gobkZhY2UpO1xuICB9XG5cbiAgLy8gRGVkdXBsaWNhdGUgY2FwIHBvaW50c1xuICBjb25zdCB1bmlxdWVDYXA6IFRIUkVFLlZlY3RvcjNbXSA9IFtdO1xuICBmb3IgKGNvbnN0IHB0IG9mIHJhd0NhcFBvaW50cykge1xuICAgIGlmICghdW5pcXVlQ2FwLnNvbWUoKHUpID0+IHUuZGlzdGFuY2VUbyhwdCkgPCAwLjAxNSkpIHtcbiAgICAgIHVuaXF1ZUNhcC5wdXNoKHB0KTtcbiAgICB9XG4gIH1cblxuICBpZiAodW5pcXVlQ2FwLmxlbmd0aCA8IDMgfHwgcG9zRmFjZXMubGVuZ3RoID09PSAwIHx8IG5lZ0ZhY2VzLmxlbmd0aCA9PT0gMCkge1xuICAgIHJldHVybiB7XG4gICAgICBoYXNJbnRlcnNlY3Rpb246IGZhbHNlLFxuICAgICAgcG9zaXRpdmU6IHsgZmFjZXM6IHBvc0ZhY2VzIH0sXG4gICAgICBuZWdhdGl2ZTogeyBmYWNlczogbmVnRmFjZXMgfSxcbiAgICAgIGNyb3NzU2VjdGlvbjogbnVsbCxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgY2VudGVyID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgZm9yIChjb25zdCBwIG9mIHVuaXF1ZUNhcCkgY2VudGVyLmFkZChwKTtcbiAgY2VudGVyLmRpdmlkZVNjYWxhcih1bmlxdWVDYXAubGVuZ3RoKTtcblxuICBjb25zdCB7IHUsIHYgfSA9IGJ1aWxkUGxhbmVCYXNpcyhub3JtYWwpO1xuICBjb25zdCBwcm9qZWN0ZWQgPSB1bmlxdWVDYXAubWFwKChwKSA9PiB7XG4gICAgY29uc3QgcmVsID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKHAsIGNlbnRlcik7XG4gICAgY29uc3QgeCA9IHJlbC5kb3QodSk7XG4gICAgY29uc3QgeSA9IHJlbC5kb3Qodik7XG4gICAgcmV0dXJuIHsgcCwgdjI6IG5ldyBUSFJFRS5WZWN0b3IyKHgsIHkpLCBhbmdsZTogTWF0aC5hdGFuMih5LCB4KSB9O1xuICB9KTtcbiAgcHJvamVjdGVkLnNvcnQoKGEsIGIpID0+IGEuYW5nbGUgLSBiLmFuZ2xlKTtcblxuICBjb25zdCBzaW1wbGlmaWVkID0gc2ltcGxpZnlQb2x5Z29uTG9vcChcbiAgICBwcm9qZWN0ZWQubWFwKChpdGVtKSA9PiBpdGVtLnApLFxuICAgIHByb2plY3RlZC5tYXAoKGl0ZW0pID0+IGl0ZW0udjIpLFxuICApO1xuXG4gIGNvbnN0IGFyZWEgPSBwb2x5Z29uQXJlYTJEKHNpbXBsaWZpZWQucHRzMkQpO1xuICBpZiAoc2ltcGxpZmllZC5wdHMyRC5sZW5ndGggPCAzIHx8IGFyZWEgPCAwLjAzKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGhhc0ludGVyc2VjdGlvbjogZmFsc2UsXG4gICAgICBwb3NpdGl2ZTogeyBmYWNlczogcG9zRmFjZXMgfSxcbiAgICAgIG5lZ2F0aXZlOiB7IGZhY2VzOiBuZWdGYWNlcyB9LFxuICAgICAgY3Jvc3NTZWN0aW9uOiBudWxsLFxuICAgIH07XG4gIH1cblxuICBjb25zdCB7IHNoYXBlLCBsYWJlbCB9ID0gY2xhc3NpZnlQb2x5Z29uMkQoc2ltcGxpZmllZC5wdHMyRCk7XG5cbiAgLy8gQWRkIGNhcCBmYWNlcyB0byBjbG9zZSBib3RoIGhhbHZlc1xuICBjb25zdCBjYXBDQ1cgPSBzaW1wbGlmaWVkLnB0czNELm1hcCgocCkgPT4gcC5jbG9uZSgpKTtcbiAgY29uc3QgY2FwQ1cgPSBbLi4uY2FwQ0NXXS5yZXZlcnNlKCk7XG4gIC8vIE5lZ2F0aXZlIGhhbGYgaGFzIG91dHdhcmQgbm9ybWFsICtub3JtYWwgKENDVyBpbiB1LHYpOyBQb3NpdGl2ZSBoYWxmIGhhcyBvdXR3YXJkIG5vcm1hbCAtbm9ybWFsIChDVylcbiAgbmVnRmFjZXMucHVzaChjYXBDQ1cpO1xuICBwb3NGYWNlcy5wdXNoKGNhcENXKTtcblxuICByZXR1cm4ge1xuICAgIGhhc0ludGVyc2VjdGlvbjogdHJ1ZSxcbiAgICBwb3NpdGl2ZTogeyBmYWNlczogcG9zRmFjZXMgfSxcbiAgICBuZWdhdGl2ZTogeyBmYWNlczogbmVnRmFjZXMgfSxcbiAgICBjcm9zc1NlY3Rpb246IHtcbiAgICAgIHZlcnRpY2VzM0Q6IHNpbXBsaWZpZWQucHRzM0QsXG4gICAgICB2ZXJ0aWNlczJEOiBzaW1wbGlmaWVkLnB0czJELFxuICAgICAgc2hhcGUsXG4gICAgICBsYWJlbCxcbiAgICAgIG5vcm1hbCxcbiAgICAgIGNlbnRlcixcbiAgICAgIGFyZWEsXG4gICAgfSxcbiAgfTtcbn1cblxuLyoqIEJ1aWxkIG5vbi1pbmRleGVkIGZsYXQtc2hhZGVkIFRocmVlLmpzIEJ1ZmZlckdlb21ldHJ5ICsgY3Jpc3AgZWRnZSBsaW5lIGdlb21ldHJ5IGZvciBhIFBvbHloZWRyb24uICovXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRQb2x5aGVkcm9uTWVzaGVzKHBvbHk6IFBvbHloZWRyb24pOiB7XG4gIG1lc2hHZW86IFRIUkVFLkJ1ZmZlckdlb21ldHJ5O1xuICBlZGdlR2VvOiBUSFJFRS5CdWZmZXJHZW9tZXRyeTtcbn0ge1xuICBjb25zdCBwb3NpdGlvbnM6IG51bWJlcltdID0gW107XG4gIGNvbnN0IGVkZ2VQb3NpdGlvbnM6IG51bWJlcltdID0gW107XG5cbiAgZm9yIChjb25zdCBmYWNlIG9mIHBvbHkuZmFjZXMpIHtcbiAgICBpZiAoZmFjZS5sZW5ndGggPCAzKSBjb250aW51ZTtcbiAgICBjb25zdCBwMCA9IGZhY2VbMF07XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBmYWNlLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3QgcDEgPSBmYWNlW2ldO1xuICAgICAgY29uc3QgcDIgPSBmYWNlW2kgKyAxXTtcbiAgICAgIHBvc2l0aW9ucy5wdXNoKHAwLngsIHAwLnksIHAwLnosIHAxLngsIHAxLnksIHAxLnosIHAyLngsIHAyLnksIHAyLnopO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZhY2UubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBmYWNlW2ldO1xuICAgICAgY29uc3QgYiA9IGZhY2VbKGkgKyAxKSAlIGZhY2UubGVuZ3RoXTtcbiAgICAgIGVkZ2VQb3NpdGlvbnMucHVzaChhLngsIGEueSwgYS56LCBiLngsIGIueSwgYi56KTtcbiAgICB9XG4gIH1cblxuICBjb25zdCBtZXNoR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gIG1lc2hHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5GbG9hdDMyQnVmZmVyQXR0cmlidXRlKHBvc2l0aW9ucywgMykpO1xuICBtZXNoR2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG5cbiAgY29uc3QgZWRnZUdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICBlZGdlR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShlZGdlUG9zaXRpb25zLCAzKSk7XG5cbiAgcmV0dXJuIHsgbWVzaEdlbywgZWRnZUdlbyB9O1xufVxuXG4vKiogQnVpbGQgZmlsbGVkIEJ1ZmZlckdlb21ldHJ5ICsgYm9yZGVyIExpbmVMb29wIGdlb21ldHJ5IGZvciB0aGUgaWxsdW1pbmF0ZWQgMkQgY3Jvc3Mtc2VjdGlvbiBwb2x5Z29uLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkQ3Jvc3NTZWN0aW9uR2VvbWV0cnkoY3M6IENyb3NzU2VjdGlvblJlc3VsdCk6IHtcbiAgZmlsbEdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG4gIGJvcmRlckdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnk7XG59IHtcbiAgY29uc3QgcHRzID0gY3MudmVydGljZXMzRDtcbiAgY29uc3QgZmlsbFBvczogbnVtYmVyW10gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgZmlsbFBvcy5wdXNoKFxuICAgICAgcHRzWzBdLngsXG4gICAgICBwdHNbMF0ueSxcbiAgICAgIHB0c1swXS56LFxuICAgICAgcHRzW2ldLngsXG4gICAgICBwdHNbaV0ueSxcbiAgICAgIHB0c1tpXS56LFxuICAgICAgcHRzW2kgKyAxXS54LFxuICAgICAgcHRzW2kgKyAxXS55LFxuICAgICAgcHRzW2kgKyAxXS56LFxuICAgICk7XG4gIH1cbiAgY29uc3QgZmlsbEdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICBmaWxsR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShmaWxsUG9zLCAzKSk7XG4gIGZpbGxHZW8uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcblxuICBjb25zdCBib3JkZXJQb3M6IG51bWJlcltdID0gW107XG4gIGZvciAoY29uc3QgcCBvZiBwdHMpIHtcbiAgICBib3JkZXJQb3MucHVzaChwLngsIHAueSwgcC56KTtcbiAgfVxuICBjb25zdCBib3JkZXJHZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgYm9yZGVyR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShib3JkZXJQb3MsIDMpKTtcblxuICByZXR1cm4geyBmaWxsR2VvLCBib3JkZXJHZW8gfTtcbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7IEVmZmVjdENvbXBvc2VyIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL0VmZmVjdENvbXBvc2VyLmpzJztcblxuZXhwb3J0IGludGVyZmFjZSBXYXJtdXBPcHRpb25zIHtcbiAgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgY2FtZXJhOiBUSFJFRS5DYW1lcmE7XG4gIGNvbXBvc2VyPzogRWZmZWN0Q29tcG9zZXI7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiB3YXJtdXBTaGFkZXJzKHtcbiAgcmVuZGVyZXIsXG4gIHNjZW5lLFxuICBjYW1lcmEsXG4gIGNvbXBvc2VyLFxufTogV2FybXVwT3B0aW9ucyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzYXZlZFN0YXRlOiBBcnJheTx7XG4gICAgb2JqOiBUSFJFRS5PYmplY3QzRDtcbiAgICB2aXNpYmxlOiBib29sZWFuO1xuICAgIGZydXN0dW1DdWxsZWQ6IGJvb2xlYW47XG4gIH0+ID0gW107XG5cbiAgY29uc3QgbGl2ZVZpc2libGVMaWdodHMgPSBuZXcgU2V0PFRIUkVFLkxpZ2h0PigpO1xuICBzY2VuZS50cmF2ZXJzZVZpc2libGUoKG9iaikgPT4ge1xuICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5MaWdodCkgbGl2ZVZpc2libGVMaWdodHMuYWRkKG9iaik7XG4gIH0pO1xuXG4gIGNvbnN0IHByZXZUYXJnZXQgPSByZW5kZXJlci5nZXRSZW5kZXJUYXJnZXQoKTtcbiAgY29uc3QgdXNlc09mZnNjcmVlblBhc3MgPVxuICAgIGNvbXBvc2VyICE9PSB1bmRlZmluZWQgJiYgY29tcG9zZXIucGFzc2VzLmZpbHRlcigocGFzcykgPT4gcGFzcy5lbmFibGVkKS5sZW5ndGggPiAxO1xuXG4gIHRyeSB7XG4gICAgc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSB7XG4gICAgICAgIGlmIChvYmoudmlzaWJsZSAmJiAhbGl2ZVZpc2libGVMaWdodHMuaGFzKG9iaikpIHtcbiAgICAgICAgICBzYXZlZFN0YXRlLnB1c2goe1xuICAgICAgICAgICAgb2JqLFxuICAgICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgICBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBvYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5DYW1lcmEpIHJldHVybjtcbiAgICAgIGlmICghb2JqLnZpc2libGUgfHwgb2JqLmZydXN0dW1DdWxsZWQpIHtcbiAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICBvYmosXG4gICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgIH0pO1xuICAgICAgICBvYmoudmlzaWJsZSA9IHRydWU7XG4gICAgICAgIG9iai5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBpZiAodXNlc09mZnNjcmVlblBhc3MgJiYgY29tcG9zZXIpIHtcbiAgICAgIHJlbmRlcmVyLnNldFJlbmRlclRhcmdldChjb21wb3Nlci5yZWFkQnVmZmVyKTtcbiAgICB9XG4gICAgYXdhaXQgcmVuZGVyZXIuY29tcGlsZUFzeW5jKHNjZW5lLCBjYW1lcmEpO1xuICAgIGlmICh1c2VzT2Zmc2NyZWVuUGFzcykgcmVuZGVyZXIuc2V0UmVuZGVyVGFyZ2V0KHByZXZUYXJnZXQpO1xuXG4gICAgaWYgKGNvbXBvc2VyKSBjb21wb3Nlci5yZW5kZXIoKTtcbiAgICBlbHNlIHJlbmRlcmVyLnJlbmRlcihzY2VuZSwgY2FtZXJhKTtcblxuICAgIGF3YWl0IG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gcmVzb2x2ZSgpKSk7XG4gIH0gZmluYWxseSB7XG4gICAgaWYgKHVzZXNPZmZzY3JlZW5QYXNzKSByZW5kZXJlci5zZXRSZW5kZXJUYXJnZXQocHJldlRhcmdldCk7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBzYXZlZFN0YXRlKSB7XG4gICAgICBlbnRyeS5vYmoudmlzaWJsZSA9IGVudHJ5LnZpc2libGU7XG4gICAgICBlbnRyeS5vYmouZnJ1c3R1bUN1bGxlZCA9IGVudHJ5LmZydXN0dW1DdWxsZWQ7XG4gICAgfVxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBTRlhfVVJMUyA9IHtcbiAgbGFzZXJfc2xpY2U6ICdhc3NldHMvYXVkaW8vbGFzZXJfc2xpY2Uud2F2JyxcbiAgY3J5c3RhbF9vcGVuOiAnYXNzZXRzL2F1ZGlvL2NyeXN0YWxfb3Blbi53YXYnLFxuICBwcmVkaWN0X3NlbGVjdDogJ2Fzc2V0cy9hdWRpby9wcmVkaWN0X3NlbGVjdC53YXYnLFxuICBwcmVzZXRfc25hcDogJ2Fzc2V0cy9hdWRpby9wcmVzZXRfc25hcC53YXYnLFxuICBhbGlnbl9sb2NrOiAnYXNzZXRzL2F1ZGlvL2FsaWduX2xvY2sud2F2JyxcbiAgc3VjY2Vzc19jaGltZTogJ2Fzc2V0cy9hdWRpby9zdWNjZXNzX2NoaW1lLndhdicsXG4gIG1pc3NfYnV6ejogJ2Fzc2V0cy9hdWRpby9taXNzX2J1enoud2F2JyxcbiAgdGltZXJfdGljazogJ2Fzc2V0cy9hdWRpby90aW1lcl90aWNrLndhdicsXG59IGFzIGNvbnN0O1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID0ga2V5b2YgdHlwZW9mIFNGWF9VUkxTO1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFJlc29uYW5jZVRpbWUgPSAwO1xuICBwcml2YXRlIHdhc0xvY2tlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncHJpc21fbGFzZXJfc2xpY2VyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgICAgICAgLi4uU0ZYX1VSTFMsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShuYW1lOiBTZnhOYW1lLCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCB8fCB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngobmFtZSwgb3B0cyk7XG4gIH1cblxuICAvKipcbiAgICogUGxheSBhIHN1YnRsZSByaXNpbmctcGl0Y2ggY3J5c3RhbGxpbmUgcmVzb25hbmNlIHBpbmcgYXMgdGhlIHBsYXllciByb3RhdGVzXG4gICAqIHRoZSBsYXNlciBwbGFuZSBjbG9zZXIgdG8gdGhlIHRhcmdldCBhbmdsZS4gVXNlcyB0aGUgc2hhcmVkIEF1ZGlvQ29udGV4dCAmIHNmeEdhaW4uXG4gICAqL1xuICBwdWJsaWMgcGxheUFsaWdubWVudFB1bHNlKGFsaWdubWVudFJhdGlvOiBudW1iZXIsIGluUHJlY2lzaW9uWm9uZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgc2Z4R2FpbiA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluIHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm47XG5cbiAgICBpZiAoaW5QcmVjaXNpb25ab25lICYmICF0aGlzLndhc0xvY2tlZCkge1xuICAgICAgdGhpcy53YXNMb2NrZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wbGF5KCdhbGlnbl9sb2NrJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghaW5QcmVjaXNpb25ab25lKSB7XG4gICAgICB0aGlzLndhc0xvY2tlZCA9IGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RSZXNvbmFuY2VUaW1lIDwgOTUpIHJldHVybjtcbiAgICB0aGlzLmxhc3RSZXNvbmFuY2VUaW1lID0gbm93O1xuXG4gICAgLy8gTWFwIGFsaWdubWVudCAwLi4xIHRvIGNyeXN0YWxsaW5lIHBlbnRhdG9uaWMtaXNoIGZyZXF1ZW5jeSAzMjBIeiAtPiA5ODBIelxuICAgIGNvbnN0IGZyZXEgPSAzMjAgKyBNYXRoLnBvdyhNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBhbGlnbm1lbnRSYXRpbykpLCAxLjQpICogNjYwO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBjdHguY3VycmVudFRpbWUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIGN0eC5jdXJyZW50VGltZSk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wOCArIGFsaWdubWVudFJhdGlvICogMC4wOCwgY3R4LmN1cnJlbnRUaW1lICsgMC4wMTIpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgY3R4LmN1cnJlbnRUaW1lICsgMC4xMSk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgb3NjLnN0YXJ0KGN0eC5jdXJyZW50VGltZSk7XG4gICAgb3NjLnN0b3AoY3R4LmN1cnJlbnRUaW1lICsgMC4xMik7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRMb2NrU3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy53YXNMb2NrZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFsbGVuZ2VTcGVjIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIEN1cmF0ZWQgMTAtc3RhZ2UgU3R1ZGlvIENhbXBhaWduIGNvdmVyaW5nIEdyYWRlIDcgTWF0aCAyRCBDcm9zcy1TZWN0aW9uc1xuICogb2YgUmlnaHQgUHJpc21zICYgUHlyYW1pZHMsIGluY2x1ZGluZyBtdWx0aS1sYXllciBuZXN0ZWQgZ2Vtc3RvbmUgcGVlbGluZ1xuICogd2hlcmUgaW5uZXIgY29yZXMgc2hpZnQgYW5kIHdhcnAgZHVyaW5nIGFsaWdubWVudC5cbiAqL1xuZXhwb3J0IGNvbnN0IFNUVURJT19DSEFMTEVOR0VTOiBDaGFsbGVuZ2VTcGVjW10gPSBbXG4gIHtcbiAgICBpZDogJ3JlY3QtaG9yaXpvbnRhbCcsXG4gICAgdGl0bGU6ICdTVEFHRSAwMSBcdTAwQjcgQkFTRSBQQVJBTExFTCcsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIHNvbGlkOiAncmVjdGFuZ3VsYXJfcHJpc20nLFxuICAgICAgICBjb2xvcjogJyMyMmQzZWUnLFxuICAgICAgICBlbWlzc2l2ZTogJyMwODkxYjInLFxuICAgICAgICBzY2FsZTogMS4wLFxuICAgICAgICB0YXJnZXRTaGFwZTogJ3JlY3RhbmdsZScsXG4gICAgICAgIHRhcmdldFBsYW5lOiB7IHBpdGNoOiAwLCB5YXc6IDAsIG9mZnNldDogMC4wIH0sXG4gICAgICAgIHRvbGVyYW5jZURlZzogOCxcbiAgICAgICAgcHJvbXB0SGludDogJ0FsaWduIGEgSE9SSVpPTlRBTCBjdXQgKDBcdTAwQjApIGFjcm9zcyB0aGUgUmlnaHQgUmVjdGFuZ3VsYXIgUHJpc20uJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdBIGN1dCBwYXJhbGxlbCB0byB0aGUgYmFzZSBvZiBhbnkgcmlnaHQgcHJpc20gc3RhbXBzIGEgY3Jvc3Mtc2VjdGlvbiBjb25ncnVlbnQgdG8gaXRzIGJhc2UhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJpLXByaXNtLWhvcml6b250YWwnLFxuICAgIHRpdGxlOiAnU1RBR0UgMDIgXHUwMEI3IFRSSUFOR1VMQVIgRkFDRVQnLFxuICAgIGxheWVyczogW1xuICAgICAge1xuICAgICAgICBzb2xpZDogJ3RyaWFuZ3VsYXJfcHJpc20nLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBlbWlzc2l2ZTogJyMwNTk2NjknLFxuICAgICAgICBzY2FsZTogMS4wLFxuICAgICAgICB0YXJnZXRTaGFwZTogJ3RyaWFuZ2xlJyxcbiAgICAgICAgdGFyZ2V0UGxhbmU6IHsgcGl0Y2g6IDAsIHlhdzogMCwgb2Zmc2V0OiAwLjA1IH0sXG4gICAgICAgIHRvbGVyYW5jZURlZzogOCxcbiAgICAgICAgcHJvbXB0SGludDogJ0FsaWduIGEgSE9SSVpPTlRBTCBjdXQgKDBcdTAwQjApIHRocm91Z2ggdGhlIFJpZ2h0IFRyaWFuZ3VsYXIgUHJpc20uJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdTbGljaW5nIGEgcmlnaHQgdHJpYW5ndWxhciBwcmlzbSBwYXJhbGxlbCB0byBpdHMgdHJpYW5ndWxhciBiYXNlcyBhbHdheXMgcHJvZHVjZXMgYSBjb25ncnVlbnQgVHJpYW5nbGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndHJpLXByaXNtLXZlcnRpY2FsJyxcbiAgICB0aXRsZTogJ1NUQUdFIDAzIFx1MDBCNyBQRVJQRU5ESUNVTEFSIFNMSUNFJyxcbiAgICBsYXllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgc29saWQ6ICd0cmlhbmd1bGFyX3ByaXNtJyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgZW1pc3NpdmU6ICcjMDI4NGM3JyxcbiAgICAgICAgc2NhbGU6IDEuMCxcbiAgICAgICAgdGFyZ2V0U2hhcGU6ICdyZWN0YW5nbGUnLFxuICAgICAgICB0YXJnZXRQbGFuZTogeyBwaXRjaDogOTAsIHlhdzogMCwgb2Zmc2V0OiAwLjAgfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiA4LFxuICAgICAgICBwcm9tcHRIaW50OiAnU25hcCB0byBWRVJUSUNBTCAoOTBcdTAwQjApIHBlcnBlbmRpY3VsYXIgdG8gdGhlIFRyaWFuZ3VsYXIgUHJpc20gYmFzZS4nLFxuICAgICAgICBtYXRoRmFjdDogJ0FueSBwbGFuZSBwZXJwZW5kaWN1bGFyIHRvIHRoZSBiYXNlcyBvZiBhIHJpZ2h0IHByaXNtIGN1dHMgdGhyb3VnaCB0d28gbGF0ZXJhbCBlZGdlcyB0byBmb3JtIGEgUmVjdGFuZ2xlIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NxLXB5ci1hcGV4JyxcbiAgICB0aXRsZTogJ1NUQUdFIDA0IFx1MDBCNyBBUEVYIE1FUklESUFOJyxcbiAgICBsYXllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgc29saWQ6ICdzcXVhcmVfcHlyYW1pZCcsXG4gICAgICAgIGNvbG9yOiAnI2MwODRmYycsXG4gICAgICAgIGVtaXNzaXZlOiAnIzkzMzNlYScsXG4gICAgICAgIHNjYWxlOiAxLjAsXG4gICAgICAgIHRhcmdldFNoYXBlOiAndHJpYW5nbGUnLFxuICAgICAgICB0YXJnZXRQbGFuZTogeyBwaXRjaDogOTAsIHlhdzogMCwgb2Zmc2V0OiAwLjAgfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiA4LFxuICAgICAgICBwcm9tcHRIaW50OiAnU2xpY2UgVkVSVElDQUxMWSAoOTBcdTAwQjApIHN0cmFpZ2h0IHRocm91Z2ggdGhlIFNxdWFyZSBQeXJhbWlkIGFwZXguJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdBIHZlcnRpY2FsIHBsYW5lIHBhc3NpbmcgdGhyb3VnaCBhIHB5cmFtaWRcdTIwMTlzIGFwZXggYW5kIGJhc2UgYWx3YXlzIHN0YW1wcyBhIFRyaWFuZ2xlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NxLXB5ci1vZmZzZXQnLFxuICAgIHRpdGxlOiAnU1RBR0UgMDUgXHUwMEI3IE9GRi1DRU5URVIgUFlSQU1JRCcsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIHNvbGlkOiAnc3F1YXJlX3B5cmFtaWQnLFxuICAgICAgICBjb2xvcjogJyNmNDcyYjYnLFxuICAgICAgICBlbWlzc2l2ZTogJyNkYjI3NzcnLFxuICAgICAgICBzY2FsZTogMS4wLFxuICAgICAgICB0YXJnZXRTaGFwZTogJ3RyYXBlem9pZCcsXG4gICAgICAgIHRhcmdldFBsYW5lOiB7IHBpdGNoOiA5MCwgeWF3OiAwLCBvZmZzZXQ6IDAuMzggfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiA5LFxuICAgICAgICBwcm9tcHRIaW50OiAnU2V0IFZFUlRJQ0FMICg5MFx1MDBCMCkgYW5kIHNoaWZ0IE9GRlNFVCB0byB+MC4zOCBhd2F5IGZyb20gdGhlIGFwZXguJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdBIHZlcnRpY2FsIGN1dCBwYXJhbGxlbCB0byBhIHB5cmFtaWRcdTIwMTlzIGJhc2UgZWRnZSB0aGF0IG1pc3NlcyB0aGUgYXBleCBzbGljZXMgdHdvIHNsb3BpbmcgZmFjZXMgYW5kIHRoZSBiYXNlIGludG8gYSBUcmFwZXpvaWQhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaGV4LXByaXNtLWhvcml6b250YWwnLFxuICAgIHRpdGxlOiAnU1RBR0UgMDYgXHUwMEI3IFNJWC1TSURFRCBHRU0nLFxuICAgIGxheWVyczogW1xuICAgICAge1xuICAgICAgICBzb2xpZDogJ2hleGFnb25hbF9wcmlzbScsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgICAgIGVtaXNzaXZlOiAnI2Q5NzcwNicsXG4gICAgICAgIHNjYWxlOiAxLjAsXG4gICAgICAgIHRhcmdldFNoYXBlOiAnaGV4YWdvbicsXG4gICAgICAgIHRhcmdldFBsYW5lOiB7IHBpdGNoOiAwLCB5YXc6IDAsIG9mZnNldDogMC4wIH0sXG4gICAgICAgIHRvbGVyYW5jZURlZzogOCxcbiAgICAgICAgcHJvbXB0SGludDogJ0FsaWduIGEgSE9SSVpPTlRBTCBjdXQgKDBcdTAwQjApIGFjcm9zcyB0aGUgUmlnaHQgSGV4YWdvbmFsIFByaXNtLicsXG4gICAgICAgIG1hdGhGYWN0OiAnQSByaWdodCBoZXhhZ29uYWwgcHJpc20gc2xpY2VkIHBhcmFsbGVsIHRvIGl0cyBiYXNlIHJldmVhbHMgYSByZWd1bGFyIDYtc2lkZWQgSGV4YWdvbi4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWN0LXByaXNtLWNvcm5lcicsXG4gICAgdGl0bGU6ICdTVEFHRSAwNyBcdTAwQjcgQ09STkVSIEJFVkVMJyxcbiAgICBsYXllcnM6IFtcbiAgICAgIHtcbiAgICAgICAgc29saWQ6ICdyZWN0YW5ndWxhcl9wcmlzbScsXG4gICAgICAgIGNvbG9yOiAnIzJkZDRiZicsXG4gICAgICAgIGVtaXNzaXZlOiAnIzBkOTQ4OCcsXG4gICAgICAgIHNjYWxlOiAxLjAsXG4gICAgICAgIHRhcmdldFNoYXBlOiAndHJpYW5nbGUnLFxuICAgICAgICB0YXJnZXRQbGFuZTogeyBwaXRjaDogNTIsIHlhdzogNDUsIG9mZnNldDogMC43MiB9LFxuICAgICAgICB0b2xlcmFuY2VEZWc6IDEwLFxuICAgICAgICBwcm9tcHRIaW50OiAnVGlsdCBESUFHT05BTCAofjUyXHUwMEIwIHBpdGNoLCA0NVx1MDBCMCB5YXcpIGFuZCBwdXNoIE9GRlNFVCBoaWdoICh+MC43MikgdG8gY2xpcCBhIGNvcm5lci4nLFxuICAgICAgICBtYXRoRmFjdDogJ1NsaWNpbmcgb2ZmIGEgc2luZ2xlIGNvcm5lciBvZiBhIHJlY3Rhbmd1bGFyIHByaXNtIGludGVyc2VjdHMgZXhhY3RseSAzIGZhY2VzLCBzdGFtcGluZyBhIFRyaWFuZ2xlIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ25lc3RlZC1nZW9kZS0xJyxcbiAgICB0aXRsZTogJ1NUQUdFIDA4IFx1MDBCNyBMQVlFUkVEIEdFT0RFIEknLFxuICAgIGxheWVyczogW1xuICAgICAge1xuICAgICAgICBzb2xpZDogJ3NxdWFyZV9weXJhbWlkJyxcbiAgICAgICAgY29sb3I6ICcjODE4Y2Y4JyxcbiAgICAgICAgZW1pc3NpdmU6ICcjNGY0NmU1JyxcbiAgICAgICAgc2NhbGU6IDEuMDUsXG4gICAgICAgIHRhcmdldFNoYXBlOiAncmVjdGFuZ2xlJyxcbiAgICAgICAgdGFyZ2V0UGxhbmU6IHsgcGl0Y2g6IDAsIHlhdzogMCwgb2Zmc2V0OiAtMC4xNSB9LFxuICAgICAgICB0b2xlcmFuY2VEZWc6IDgsXG4gICAgICAgIHByb21wdEhpbnQ6ICdPVVRFUiBTSEVMTDogU2xpY2UgSE9SSVpPTlRBTExZICgwXHUwMEIwKSB0byBwZWVsIHRoZSBTcXVhcmUgUHlyYW1pZCBzaGVsbC4nLFxuICAgICAgICBtYXRoRmFjdDogJ0EgaG9yaXpvbnRhbCBjdXQgcGFyYWxsZWwgdG8gYSBzcXVhcmUgcHlyYW1pZFx1MjAxOXMgYmFzZSBjcmVhdGVzIGEgc21hbGxlciBzaW1pbGFyIFNxdWFyZSAoUmVjdGFuZ2xlKS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc29saWQ6ICd0cmlhbmd1bGFyX3B5cmFtaWQnLFxuICAgICAgICBjb2xvcjogJyNmYWNjMTUnLFxuICAgICAgICBlbWlzc2l2ZTogJyNjYThhMDQnLFxuICAgICAgICBzY2FsZTogMC44OCxcbiAgICAgICAgdGFyZ2V0U2hhcGU6ICd0cmlhbmdsZScsXG4gICAgICAgIHRhcmdldFBsYW5lOiB7IHBpdGNoOiAwLCB5YXc6IDIwLCBvZmZzZXQ6IC0wLjEgfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiAxMCxcbiAgICAgICAgcHJvbXB0SGludDogJ1NISUZUSU5HIENPUkU6IFRyYWNrIHRoZSB3YXJwaW5nIFRyaWFuZ3VsYXIgUHlyYW1pZCBhbmQgc2xpY2UgSE9SSVpPTlRBTExZICgwXHUwMEIwKSEnLFxuICAgICAgICBtYXRoRmFjdDogJ0FueSBjdXQgcGFyYWxsZWwgdG8gdGhlIGJhc2Ugb2YgYSB0cmlhbmd1bGFyIHB5cmFtaWQgcHJvZHVjZXMgYSBzaW1pbGFyIFRyaWFuZ2xlLicsXG4gICAgICAgIHdhcnBpbmc6IHRydWUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JlY3QtcHJpc20tcGVudGFnb24nLFxuICAgIHRpdGxlOiAnU1RBR0UgMDkgXHUwMEI3IEZJVkUtRkFDRSBESUFHT05BTCcsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIHNvbGlkOiAncmVjdGFuZ3VsYXJfcHJpc20nLFxuICAgICAgICBjb2xvcjogJyNmYjcxODUnLFxuICAgICAgICBlbWlzc2l2ZTogJyNlMTFkNDgnLFxuICAgICAgICBzY2FsZTogMS4wLFxuICAgICAgICB0YXJnZXRTaGFwZTogJ3BlbnRhZ29uJyxcbiAgICAgICAgdGFyZ2V0UGxhbmU6IHsgcGl0Y2g6IDU1LCB5YXc6IDM4LCBvZmZzZXQ6IDAuMjUgfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiAxMCxcbiAgICAgICAgcHJvbXB0SGludDogJ1RpbHQgRElBR09OQUwgKH41NVx1MDBCMCBwaXRjaCwgfjM4XHUwMEIwIHlhdywgb2Zmc2V0IH4wLjI1KSB0byBjdXQgYWNyb3NzIDUgZmFjZXMhJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdBIHRpbHRlZCBkaWFnb25hbCBwbGFuZSBjYW4gaW50ZXJzZWN0IDUgb2YgYSByZWN0YW5ndWxhciBwcmlzbVx1MjAxOXMgNiBmYWNlcyB0byBzdGFtcCBhIFBlbnRhZ29uIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ25lc3RlZC1nZW9kZS0yJyxcbiAgICB0aXRsZTogJ1NUQUdFIDEwIFx1MDBCNyBNQVNURVIgUFJJU00gQ09SRScsXG4gICAgbGF5ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIHNvbGlkOiAnaGV4YWdvbmFsX3ByaXNtJyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgZW1pc3NpdmU6ICcjMDI4NGM3JyxcbiAgICAgICAgc2NhbGU6IDEuMDQsXG4gICAgICAgIHRhcmdldFNoYXBlOiAncmVjdGFuZ2xlJyxcbiAgICAgICAgdGFyZ2V0UGxhbmU6IHsgcGl0Y2g6IDkwLCB5YXc6IDAsIG9mZnNldDogMC4wIH0sXG4gICAgICAgIHRvbGVyYW5jZURlZzogOCxcbiAgICAgICAgcHJvbXB0SGludDogJ09VVEVSIFNIRUxMOiBTbGljZSBWRVJUSUNBTExZICg5MFx1MDBCMCkgdGhyb3VnaCB0aGUgSGV4YWdvbmFsIFByaXNtLicsXG4gICAgICAgIG1hdGhGYWN0OiAnU2xpY2luZyBhIHJpZ2h0IGhleGFnb25hbCBwcmlzbSBwZXJwZW5kaWN1bGFyIHRvIGl0cyBiYXNlcyBwcm9kdWNlcyBhIGNyaXNwIFJlY3RhbmdsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc29saWQ6ICdyZWN0YW5ndWxhcl9wcmlzbScsXG4gICAgICAgIGNvbG9yOiAnI2U4NzlmOScsXG4gICAgICAgIGVtaXNzaXZlOiAnI2MwMjZkMycsXG4gICAgICAgIHNjYWxlOiAwLjksXG4gICAgICAgIHRhcmdldFNoYXBlOiAnaGV4YWdvbicsXG4gICAgICAgIHRhcmdldFBsYW5lOiB7IHBpdGNoOiA1NCwgeWF3OiA0NSwgb2Zmc2V0OiAwLjAgfSxcbiAgICAgICAgdG9sZXJhbmNlRGVnOiAxMCxcbiAgICAgICAgcHJvbXB0SGludDogJ1dBUlBJTkcgQ09SRTogQ3V0IHRocm91Z2ggdGhlIGNlbnRlciBhdCB+NTRcdTAwQjAgcGl0Y2gsIDQ1XHUwMEIwIHlhdyB0byBoaXQgYWxsIDYgZmFjZXMhJyxcbiAgICAgICAgbWF0aEZhY3Q6ICdBIGRpYWdvbmFsIHBsYW5lIHRocm91Z2ggdGhlIGNlbnRlciBvZiBhIHJlY3Rhbmd1bGFyIHByaXNtIGNhbiBpbnRlcnNlY3QgYWxsIDYgZmFjZXMsIGZvcm1pbmcgYSBIZXhhZ29uIScsXG4gICAgICAgIHdhcnBpbmc6IHRydWUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG4vKiogUG9vbCBvZiBzbmFwcHkgY2hhbGxlbmdlcyBmb3IgVGltZS1UcmlhbCBSdXNoIG1vZGUuICovXG5leHBvcnQgY29uc3QgUlVTSF9QT09MOiBDaGFsbGVuZ2VTcGVjW10gPSBbXG4gIFNUVURJT19DSEFMTEVOR0VTWzBdLFxuICBTVFVESU9fQ0hBTExFTkdFU1sxXSxcbiAgU1RVRElPX0NIQUxMRU5HRVNbMl0sXG4gIFNUVURJT19DSEFMTEVOR0VTWzNdLFxuICBTVFVESU9fQ0hBTExFTkdFU1s0XSxcbiAgU1RVRElPX0NIQUxMRU5HRVNbNV0sXG4gIFNUVURJT19DSEFMTEVOR0VTWzZdLFxuICBTVFVESU9fQ0hBTExFTkdFU1s3XSxcbiAgU1RVRElPX0NIQUxMRU5HRVNbOF0sXG4gIFNUVURJT19DSEFMTEVOR0VTWzldLFxuXTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHtcbiAgQ2hhbGxlbmdlU3BlYyxcbiAgQ3J5c3RhbExheWVyU3BlYyxcbiAgR2FtZUh1ZFNuYXBzaG90LFxuICBHYW1lTW9kZSxcbiAgUGxhbmVDb25maWcsXG4gIFJvdW5kUGhhc2UsXG4gIFNjcmVlblN0YXRlLFxuICBTaGFwZVR5cGUsXG4gIFNsaWNlT3V0Y29tZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgUlVTSF9QT09MLCBTVFVESU9fQ0hBTExFTkdFUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IFN0dWRpb0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBTdHVkaW9TY2VuZSB9IGZyb20gJy4uL3NjZW5lL3N0dWRpb1NjZW5lJztcbmltcG9ydCB7XG4gIHBsYW5lQW5nbGVEZWx0YURlZyxcbiAgU09MSURfTEFCRUxTLFxuICB0eXBlIFNsaWNlUmVzdWx0LFxufSBmcm9tICcuLi9tYXRoL3BvbHloZWRyb24nO1xuXG5pbnRlcmZhY2UgUGVyc2lzdGVkU3RhdHMge1xuICBiZXN0U3R1ZGlvU2NvcmU6IG51bWJlcjtcbiAgYmVzdFJ1c2hTY29yZTogbnVtYmVyO1xufVxuXG5jb25zdCBERUZBVUxUX1NUQVRTOiBQZXJzaXN0ZWRTdGF0cyA9IHtcbiAgYmVzdFN0dWRpb1Njb3JlOiAwLFxuICBiZXN0UnVzaFNjb3JlOiAwLFxufTtcblxuY29uc3QgUlVTSF9EVVJBVElPTl9TRUMgPSA5MDtcblxuZXhwb3J0IGNsYXNzIEdhbWVDb250cm9sbGVyIGV4dGVuZHMgRXZlbnRFbWl0dGVyPHsgaHVkOiBbR2FtZUh1ZFNuYXBzaG90XSB9PiB7XG4gIHB1YmxpYyByZWFkb25seSBzdHVkaW9TY2VuZTogU3R1ZGlvU2NlbmU7XG4gIHB1YmxpYyByZWFkb25seSBhdWRpbzogU3R1ZGlvQXVkaW87XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBtb2RlOiBHYW1lTW9kZSA9ICdzdHVkaW8nO1xuICBwcml2YXRlIHBoYXNlOiBSb3VuZFBoYXNlID0gJ2FpbWluZyc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSByb3VuZEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBsYXllckluZGV4ID0gMDtcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gUlVTSF9EVVJBVElPTl9TRUM7XG4gIHByaXZhdGUgbGFzdFdob2xlU2Vjb25kID0gUlVTSF9EVVJBVElPTl9TRUM7XG5cbiAgcHJpdmF0ZSBjdXRzQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0UHJlZGljdGlvbnMgPSAwO1xuICBwcml2YXRlIHN0YXRzOiBQZXJzaXN0ZWRTdGF0cyA9IHsgLi4uREVGQVVMVF9TVEFUUyB9O1xuXG4gIHByaXZhdGUgcGxhbmU6IFBsYW5lQ29uZmlnID0geyBwaXRjaDogMzAsIHlhdzogMTUsIG9mZnNldDogMCB9O1xuICBwcml2YXRlIHNlbGVjdGVkUHJlZGljdGlvbjogU2hhcGVUeXBlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFNsaWNlUmVzdWx0OiBTbGljZVJlc3VsdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RPdXRjb21lOiBTbGljZU91dGNvbWUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzbGljaW5nVGltZXIgPSAwO1xuICBwcml2YXRlIGF1dG9BZHZhbmNlVGltZXIgPSAtMTtcblxuICBwcml2YXRlIGtleXNIZWxkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihzdHVkaW9TY2VuZTogU3R1ZGlvU2NlbmUsIGF1ZGlvOiBTdHVkaW9BdWRpbykge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5zdHVkaW9TY2VuZSA9IHN0dWRpb1NjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIHZvaWQgbG9hZFN0YXRlPFBlcnNpc3RlZFN0YXRzPigncHJpc21fbGFzZXJfc3RhdHNfdjEnLCBERUZBVUxUX1NUQVRTKS50aGVuKChsb2FkZWQpID0+IHtcbiAgICAgIHRoaXMuc3RhdHMgPSB7IC4uLkRFRkFVTFRfU1RBVFMsIC4uLmxvYWRlZCB9O1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCB0aGlzLm9uS2V5VXApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2hhbGxlbmdlKCk6IENoYWxsZW5nZVNwZWMge1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzdHVkaW8nKSB7XG4gICAgICByZXR1cm4gU1RVRElPX0NIQUxMRU5HRVNbTWF0aC5taW4odGhpcy5yb3VuZEluZGV4LCBTVFVESU9fQ0hBTExFTkdFUy5sZW5ndGggLSAxKV07XG4gICAgfVxuICAgIHJldHVybiBSVVNIX1BPT0xbdGhpcy5yb3VuZEluZGV4ICUgUlVTSF9QT09MLmxlbmd0aF07XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRMYXllcigpOiBDcnlzdGFsTGF5ZXJTcGVjIHtcbiAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYWxsZW5nZSgpO1xuICAgIHJldHVybiBjaC5sYXllcnNbTWF0aC5taW4odGhpcy5sYXllckluZGV4LCBjaC5sYXllcnMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TW9kZShtb2RlOiBHYW1lTW9kZSk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMucm91bmRJbmRleCA9IDA7XG4gICAgdGhpcy5sYXllckluZGV4ID0gMDtcbiAgICB0aGlzLmN1dHNDb21wbGV0ZWQgPSAwO1xuICAgIHRoaXMuY29ycmVjdFByZWRpY3Rpb25zID0gMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBSVVNIX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLmxhc3RXaG9sZVNlY29uZCA9IFJVU0hfRFVSQVRJT05fU0VDO1xuICAgIHRoaXMuc3R1ZGlvU2NlbmUuc2V0VGl0bGVNb2RlKGZhbHNlKTtcbiAgICB0aGlzLmxvYWRDdXJyZW50TGF5ZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBoYXNlID0gJ2FpbWluZyc7XG4gICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gLTE7XG4gICAgdGhpcy5zdHVkaW9TY2VuZS5zZXRUaXRsZU1vZGUodHJ1ZSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50TGF5ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY2ggPSB0aGlzLmdldEN1cnJlbnRDaGFsbGVuZ2UoKTtcbiAgICBjb25zdCBsYXllciA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCk7XG4gICAgY29uc3QgbmV4dElubmVyID1cbiAgICAgIHRoaXMubGF5ZXJJbmRleCArIDEgPCBjaC5sYXllcnMubGVuZ3RoID8gY2gubGF5ZXJzW3RoaXMubGF5ZXJJbmRleCArIDFdIDogbnVsbDtcblxuICAgIHRoaXMucGhhc2UgPSAnYWltaW5nJztcbiAgICB0aGlzLnNlbGVjdGVkUHJlZGljdGlvbiA9IG51bGw7XG4gICAgdGhpcy5sYXN0T3V0Y29tZSA9IG51bGw7XG4gICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gLTE7XG4gICAgdGhpcy5hdWRpby5yZXNldExvY2tTdGF0ZSgpO1xuXG4gICAgLy8gU3RhcnQgcGxhbmUgc2xpZ2h0bHkgb2Zmc2V0IGZyb20gdGhlIHRhcmdldCBzbyB0aGUgcGxheWVyIGFjdGl2ZWx5IHN0ZWVycyAmIGFsaWducyBpdFxuICAgIGNvbnN0IHN0YXJ0UGl0Y2ggPSBsYXllci50YXJnZXRQbGFuZS5waXRjaCA9PT0gMCA/IDMyIDogbGF5ZXIudGFyZ2V0UGxhbmUucGl0Y2ggPT09IDkwID8gNTIgOiAxMjtcbiAgICBjb25zdCBzdGFydFlhdyA9IGxheWVyLnRhcmdldFBsYW5lLnlhdyA9PT0gMCA/IDIyIDogMDtcbiAgICB0aGlzLnBsYW5lID0geyBwaXRjaDogc3RhcnRQaXRjaCwgeWF3OiBzdGFydFlhdywgb2Zmc2V0OiAwIH07XG5cbiAgICB0aGlzLnN0dWRpb1NjZW5lLmxvYWRDcnlzdGFsTGF5ZXIobGF5ZXIsIG5leHRJbm5lcik7XG4gICAgdGhpcy5yZWZyZXNoUGxhbmVWaXN1YWwoZmFsc2UpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHNldFBsYW5lKHBhcnRpYWw6IFBhcnRpYWw8UGxhbmVDb25maWc+LCBwbGF5QXVkaW8gPSB0cnVlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2FpbWluZycpIHJldHVybjtcbiAgICBpZiAocGFydGlhbC5waXRjaCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnBsYW5lLnBpdGNoID0gTWF0aC5tYXgoLTkwLCBNYXRoLm1pbig5MCwgTWF0aC5yb3VuZChwYXJ0aWFsLnBpdGNoICogMikgLyAyKSk7XG4gICAgfVxuICAgIGlmIChwYXJ0aWFsLnlhdyAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnBsYW5lLnlhdyA9IE1hdGgubWF4KC0xODAsIE1hdGgubWluKDE4MCwgTWF0aC5yb3VuZChwYXJ0aWFsLnlhdyAqIDIpIC8gMikpO1xuICAgIH1cbiAgICBpZiAocGFydGlhbC5vZmZzZXQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgdGhpcy5wbGFuZS5vZmZzZXQgPSBNYXRoLm1heCgtMC44NSwgTWF0aC5taW4oMC44NSwgTWF0aC5yb3VuZChwYXJ0aWFsLm9mZnNldCAqIDEwMCkgLyAxMDApKTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoUGxhbmVWaXN1YWwocGxheUF1ZGlvKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzbmFwUHJlc2V0KHByZXNldDogJ2hvcml6b250YWwnIHwgJ3ZlcnRpY2FsJyB8ICdkaWFnb25hbCcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnYWltaW5nJykgcmV0dXJuO1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncHJlc2V0X3NuYXAnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgIGlmIChwcmVzZXQgPT09ICdob3Jpem9udGFsJykge1xuICAgICAgdGhpcy5zZXRQbGFuZSh7IHBpdGNoOiAwLCB5YXc6IDAgfSwgZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAocHJlc2V0ID09PSAndmVydGljYWwnKSB7XG4gICAgICB0aGlzLnNldFBsYW5lKHsgcGl0Y2g6IDkwLCB5YXc6IDAgfSwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBsYXllciA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCk7XG4gICAgICBjb25zdCB0YXJnZXRZYXcgPSBsYXllci50YXJnZXRQbGFuZS55YXcgIT09IDAgPyBsYXllci50YXJnZXRQbGFuZS55YXcgOiA0NTtcbiAgICAgIHRoaXMuc2V0UGxhbmUoeyBwaXRjaDogNDgsIHlhdzogdGFyZ2V0WWF3IH0sIGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWxpZ25Ub1RhcmdldCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnYWltaW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCkudGFyZ2V0UGxhbmU7XG4gICAgdGhpcy5zZXRQbGFuZSh7IC4uLnRhcmdldCB9LCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0UHJlZGljdGlvbihzaGFwZTogU2hhcGVUeXBlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2FpbWluZycpIHJldHVybjtcbiAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLnNlbGVjdGVkUHJlZGljdGlvbiA9IHNoYXBlO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncHJlZGljdF9zZWxlY3QnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBmaXJlTGFzZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2FpbWluZycpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRQcmVkaWN0aW9uKSByZXR1cm47XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG5cbiAgICBjb25zdCBsYXllciA9IHRoaXMuZ2V0Q3VycmVudExheWVyKCk7XG4gICAgY29uc3QgcmVzID0gdGhpcy5yZWZyZXNoUGxhbmVWaXN1YWwoZmFsc2UpO1xuICAgIGlmICghcmVzLmhhc0ludGVyc2VjdGlvbiB8fCAhcmVzLmNyb3NzU2VjdGlvbikge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdtaXNzX2J1enonLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdHVhbCA9IHJlcy5jcm9zc1NlY3Rpb24uc2hhcGU7XG4gICAgY29uc3QgaXNNYXRjaCA9IHRoaXMuc2VsZWN0ZWRQcmVkaWN0aW9uID09PSBhY3R1YWw7XG4gICAgY29uc3QgYW5nbGVEZWx0YSA9IHBsYW5lQW5nbGVEZWx0YURlZyh0aGlzLnBsYW5lLCBsYXllci50YXJnZXRQbGFuZSk7XG4gICAgY29uc3Qgb2Zmc2V0RGVsdGEgPSBNYXRoLmFicyh0aGlzLnBsYW5lLm9mZnNldCAtIGxheWVyLnRhcmdldFBsYW5lLm9mZnNldCk7XG5cbiAgICBsZXQgcHJlY2lzaW9uVGllcjogU2xpY2VPdXRjb21lWydwcmVjaXNpb25UaWVyJ10gPSAnbm9uZSc7XG4gICAgbGV0IGFuZ2xlQm9udXMgPSAwO1xuICAgIGlmIChhbmdsZURlbHRhIDw9IDMuNSAmJiBvZmZzZXREZWx0YSA8PSAwLjE0KSB7XG4gICAgICBwcmVjaXNpb25UaWVyID0gJ3BlcmZlY3QnO1xuICAgICAgYW5nbGVCb251cyA9IDE1MDtcbiAgICB9IGVsc2UgaWYgKGFuZ2xlRGVsdGEgPD0gbGF5ZXIudG9sZXJhbmNlRGVnICYmIG9mZnNldERlbHRhIDw9IDAuMjQpIHtcbiAgICAgIHByZWNpc2lvblRpZXIgPSAnZ3JlYXQnO1xuICAgICAgYW5nbGVCb251cyA9IDc1O1xuICAgIH0gZWxzZSBpZiAoYW5nbGVEZWx0YSA8PSBsYXllci50b2xlcmFuY2VEZWcgKiAxLjgpIHtcbiAgICAgIHByZWNpc2lvblRpZXIgPSAnZ29vZCc7XG4gICAgICBhbmdsZUJvbnVzID0gMjU7XG4gICAgfVxuXG4gICAgdGhpcy5jdXRzQ29tcGxldGVkKys7XG4gICAgaWYgKGlzTWF0Y2gpIHtcbiAgICAgIHRoaXMuY29ycmVjdFByZWRpY3Rpb25zKys7XG4gICAgICB0aGlzLnN0cmVhaysrO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RyZWFrTXVsdCA9IE1hdGgubWluKDUsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RyZWFrIC8gMikpO1xuICAgIGNvbnN0IGJhc2VQb2ludHMgPSBpc01hdGNoID8gMjAwIDogMDtcbiAgICBjb25zdCBwb2ludHNFYXJuZWQgPSAoYmFzZVBvaW50cyArIChpc01hdGNoID8gYW5nbGVCb251cyA6IDApKSAqIHN0cmVha011bHQ7XG4gICAgdGhpcy5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG5cbiAgICAvLyBCb251cyB0aW1lIGluIFJ1c2ggbW9kZSBvbiBtYXRjaFxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdydXNoJyAmJiBpc01hdGNoKSB7XG4gICAgICBjb25zdCBib251c1NlYyA9IGxheWVyLndhcnBpbmcgPyA4IDogcHJlY2lzaW9uVGllciA9PT0gJ3BlcmZlY3QnID8gNSA6IDM7XG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1pbihSVVNIX0RVUkFUSU9OX1NFQywgdGhpcy50aW1lUmVtYWluaW5nICsgYm9udXNTZWMpO1xuICAgIH1cblxuICAgIGNvbnN0IGNoID0gdGhpcy5nZXRDdXJyZW50Q2hhbGxlbmdlKCk7XG4gICAgY29uc3QgaGFzTmV4dExheWVyID0gdGhpcy5sYXllckluZGV4ICsgMSA8IGNoLmxheWVycy5sZW5ndGg7XG5cbiAgICB0aGlzLmxhc3RPdXRjb21lID0ge1xuICAgICAgcHJlZGljdGVkOiB0aGlzLnNlbGVjdGVkUHJlZGljdGlvbixcbiAgICAgIGFjdHVhbCxcbiAgICAgIGFjdHVhbExhYmVsOiByZXMuY3Jvc3NTZWN0aW9uLmxhYmVsLFxuICAgICAgaXNNYXRjaCxcbiAgICAgIGFuZ2xlRGVsdGFEZWc6IGFuZ2xlRGVsdGEsXG4gICAgICBwcmVjaXNpb25UaWVyLFxuICAgICAgcG9pbnRzRWFybmVkLFxuICAgICAgYW5nbGVCb251czogaXNNYXRjaCA/IGFuZ2xlQm9udXMgOiAwLFxuICAgICAgc3RyZWFrTXVsdGlwbGllcjogc3RyZWFrTXVsdCxcbiAgICAgIG1hdGhGYWN0OiBsYXllci5tYXRoRmFjdCxcbiAgICAgIGhhc05leHRMYXllcixcbiAgICB9O1xuXG4gICAgdGhpcy5waGFzZSA9ICdzbGljaW5nJztcbiAgICB0aGlzLnNsaWNpbmdUaW1lciA9IDAuNDU7XG4gICAgdGhpcy5zdHVkaW9TY2VuZS50cmlnZ2VyU2xpY2VWaXN1YWwocmVzLCBpc01hdGNoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2xhc2VyX3NsaWNlJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0U3RlcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAncmV2ZWFsZWQnKSByZXR1cm47XG4gICAgY29uc3QgY2ggPSB0aGlzLmdldEN1cnJlbnRDaGFsbGVuZ2UoKTtcbiAgICBpZiAodGhpcy5sYXllckluZGV4ICsgMSA8IGNoLmxheWVycy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubGF5ZXJJbmRleCsrO1xuICAgICAgdGhpcy5sb2FkQ3VycmVudExheWVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5yb3VuZEluZGV4Kys7XG4gICAgdGhpcy5sYXllckluZGV4ID0gMDtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzdHVkaW8nICYmIHRoaXMucm91bmRJbmRleCA+PSBTVFVESU9fQ0hBTExFTkdFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMubG9hZEN1cnJlbnRMYXllcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGhhc2UgPSAncmV2ZWFsZWQnO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdzdHVkaW8nICYmIHRoaXMuc2NvcmUgPiB0aGlzLnN0YXRzLmJlc3RTdHVkaW9TY29yZSkge1xuICAgICAgdGhpcy5zdGF0cy5iZXN0U3R1ZGlvU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3ByaXNtX2xhc2VyX3N0YXRzX3YxJywgdGhpcy5zdGF0cyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdydXNoJyAmJiB0aGlzLnNjb3JlID4gdGhpcy5zdGF0cy5iZXN0UnVzaFNjb3JlKSB7XG4gICAgICB0aGlzLnN0YXRzLmJlc3RSdXNoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ3ByaXNtX2xhc2VyX3N0YXRzX3YxJywgdGhpcy5zdGF0cyk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheSgnc3VjY2Vzc19jaGltZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hQbGFuZVZpc3VhbChwbGF5QXVkaW86IGJvb2xlYW4pOiBTbGljZVJlc3VsdCB7XG4gICAgY29uc3QgbGF5ZXIgPSB0aGlzLmdldEN1cnJlbnRMYXllcigpO1xuICAgIGNvbnN0IGFuZ2xlRGVsdGEgPSBwbGFuZUFuZ2xlRGVsdGFEZWcodGhpcy5wbGFuZSwgbGF5ZXIudGFyZ2V0UGxhbmUpO1xuICAgIGNvbnN0IGFsaWdubWVudFJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgMSAtIGFuZ2xlRGVsdGEgLyA0NSkpO1xuICAgIGNvbnN0IGluUHJlY2lzaW9uWm9uZSA9IGFuZ2xlRGVsdGEgPD0gbGF5ZXIudG9sZXJhbmNlRGVnO1xuXG4gICAgaWYgKHBsYXlBdWRpbyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGhhc2UgPT09ICdhaW1pbmcnKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBbGlnbm1lbnRQdWxzZShhbGlnbm1lbnRSYXRpbywgaW5QcmVjaXNpb25ab25lKTtcbiAgICB9XG5cbiAgICBjb25zdCBzaG93TGl2ZVRyYWNlID0gdGhpcy5tb2RlID09PSAnc3R1ZGlvJyB8fCBhbGlnbm1lbnRSYXRpbyA+IDAuMzU7XG4gICAgY29uc3QgcmVzID0gdGhpcy5zdHVkaW9TY2VuZS51cGRhdGVQbGFuZVZpc3VhbChcbiAgICAgIHRoaXMucGxhbmUsXG4gICAgICBhbGlnbm1lbnRSYXRpbyxcbiAgICAgIGluUHJlY2lzaW9uWm9uZSxcbiAgICAgIHNob3dMaXZlVHJhY2UsXG4gICAgKTtcbiAgICB0aGlzLmxhc3RTbGljZVJlc3VsdCA9IHJlcztcbiAgICByZXR1cm4gcmVzO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgcGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHJlc3VtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuaGFuZGxlQ29udGludW91c0lucHV0KGR0KTtcbiAgICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuXG4gICAgICBpZiAodGhpcy5tb2RlID09PSAncnVzaCcgJiYgdGhpcy5waGFzZSAhPT0gJ3NsaWNpbmcnKSB7XG4gICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgICAgY29uc3Qgd2hvbGUgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICAgICAgaWYgKHdob2xlICE9PSB0aGlzLmxhc3RXaG9sZVNlY29uZCkge1xuICAgICAgICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gd2hvbGU7XG4gICAgICAgICAgaWYgKHdob2xlIDw9IDEwICYmIHdob2xlID4gMCkge1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0aW1lcl90aWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZmluaXNoUnVuKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWltaW5nJyAmJiB0aGlzLmdldEN1cnJlbnRMYXllcigpLndhcnBpbmcpIHtcbiAgICAgICAgdGhpcy5yZWZyZXNoUGxhbmVWaXN1YWwoZmFsc2UpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NsaWNpbmcnKSB7XG4gICAgICAgIHRoaXMuc2xpY2luZ1RpbWVyIC09IGR0O1xuICAgICAgICBpZiAodGhpcy5zbGljaW5nVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMucGhhc2UgPSAncmV2ZWFsZWQnO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY3J5c3RhbF9vcGVuJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gICAgICAgICAgaWYgKHRoaXMubGFzdE91dGNvbWU/LmlzTWF0Y2gpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3VjY2Vzc19jaGltZScsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ21pc3NfYnV6eicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAodGhpcy5tb2RlID09PSAncnVzaCcpIHtcbiAgICAgICAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lciA9IDIuNDtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3JldmVhbGVkJyAmJiB0aGlzLmF1dG9BZHZhbmNlVGltZXIgPiAwKSB7XG4gICAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lciAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuYXV0b0FkdmFuY2VUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5uZXh0U3RlcCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdHVkaW9TY2VuZS51cGRhdGUoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb250aW51b3VzSW5wdXQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYWltaW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHBpdGNoU3BlZWQgPSA1MjtcbiAgICBjb25zdCB5YXdTcGVlZCA9IDcyO1xuICAgIGNvbnN0IG9mZnNldFNwZWVkID0gMC43NTtcbiAgICBsZXQgY2hhbmdlZCA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdLZXlXJykgfHwgdGhpcy5rZXlzSGVsZC5oYXMoJ0Fycm93VXAnKSkge1xuICAgICAgdGhpcy5wbGFuZS5waXRjaCA9IE1hdGgubWluKDkwLCB0aGlzLnBsYW5lLnBpdGNoICsgcGl0Y2hTcGVlZCAqIGR0KTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAodGhpcy5rZXlzSGVsZC5oYXMoJ0tleVMnKSB8fCB0aGlzLmtleXNIZWxkLmhhcygnQXJyb3dEb3duJykpIHtcbiAgICAgIHRoaXMucGxhbmUucGl0Y2ggPSBNYXRoLm1heCgtOTAsIHRoaXMucGxhbmUucGl0Y2ggLSBwaXRjaFNwZWVkICogZHQpO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygnS2V5QScpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdBcnJvd0xlZnQnKSkge1xuICAgICAgdGhpcy5wbGFuZS55YXcgPSBNYXRoLm1heCgtMTgwLCB0aGlzLnBsYW5lLnlhdyAtIHlhd1NwZWVkICogZHQpO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygnS2V5RCcpIHx8IHRoaXMua2V5c0hlbGQuaGFzKCdBcnJvd1JpZ2h0JykpIHtcbiAgICAgIHRoaXMucGxhbmUueWF3ID0gTWF0aC5taW4oMTgwLCB0aGlzLnBsYW5lLnlhdyArIHlhd1NwZWVkICogZHQpO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmICh0aGlzLmtleXNIZWxkLmhhcygnS2V5RScpKSB7XG4gICAgICB0aGlzLnBsYW5lLm9mZnNldCA9IE1hdGgubWluKDAuODUsIHRoaXMucGxhbmUub2Zmc2V0ICsgb2Zmc2V0U3BlZWQgKiBkdCk7XG4gICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMua2V5c0hlbGQuaGFzKCdLZXlRJykpIHtcbiAgICAgIHRoaXMucGxhbmUub2Zmc2V0ID0gTWF0aC5tYXgoLTAuODUsIHRoaXMucGxhbmUub2Zmc2V0IC0gb2Zmc2V0U3BlZWQgKiBkdCk7XG4gICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdGhpcy5yZWZyZXNoUGxhbmVWaXN1YWwodHJ1ZSk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBkZWFkem9uZSA9IDAuMjtcbiAgICBjb25zdCBseCA9IE1hdGguYWJzKHBhZC5heGVzWzBdID8/IDApID4gZGVhZHpvbmUgPyBwYWQuYXhlc1swXSA6IDA7XG4gICAgY29uc3QgbHkgPSBNYXRoLmFicyhwYWQuYXhlc1sxXSA/PyAwKSA+IGRlYWR6b25lID8gcGFkLmF4ZXNbMV0gOiAwO1xuICAgIGNvbnN0IHJ4ID0gTWF0aC5hYnMocGFkLmF4ZXNbMl0gPz8gMCkgPiBkZWFkem9uZSA/IHBhZC5heGVzWzJdIDogMDtcbiAgICBjb25zdCByeSA9IE1hdGguYWJzKHBhZC5heGVzWzNdID8/IDApID4gZGVhZHpvbmUgPyBwYWQuYXhlc1szXSA6IDA7XG5cbiAgICBpZiAocnggIT09IDAgfHwgcnkgIT09IDApIHtcbiAgICAgIHRoaXMuc3R1ZGlvU2NlbmUub3JiaXRCeShyeCAqIGR0ICogMi4yLCByeSAqIGR0ICogMS42KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2FpbWluZycpIHtcbiAgICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG4gICAgICBpZiAobHkgIT09IDApIHtcbiAgICAgICAgdGhpcy5wbGFuZS5waXRjaCA9IE1hdGgubWF4KC05MCwgTWF0aC5taW4oOTAsIHRoaXMucGxhbmUucGl0Y2ggLSBseSAqIDY1ICogZHQpKTtcbiAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAobHggIT09IDApIHtcbiAgICAgICAgdGhpcy5wbGFuZS55YXcgPSBNYXRoLm1heCgtMTgwLCBNYXRoLm1pbigxODAsIHRoaXMucGxhbmUueWF3ICsgbHggKiA4NSAqIGR0KSk7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHBhZC5idXR0b25zWzRdPy5wcmVzc2VkKSB7XG4gICAgICAgIHRoaXMucGxhbmUub2Zmc2V0ID0gTWF0aC5tYXgoLTAuODUsIHRoaXMucGxhbmUub2Zmc2V0IC0gMC43ICogZHQpO1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmIChwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLnBsYW5lLm9mZnNldCA9IE1hdGgubWluKDAuODUsIHRoaXMucGxhbmUub2Zmc2V0ICsgMC43ICogZHQpO1xuICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICAgIHRoaXMucmVmcmVzaFBsYW5lVmlzdWFsKHRydWUpO1xuICAgICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcik6IGJvb2xlYW4gPT5cbiAgICAgIEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCkgJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF07XG5cbiAgICBpZiAoanVzdFByZXNzZWQoMCkpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWltaW5nJykgdGhpcy5maXJlTGFzZXIoKTtcbiAgICAgIGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdyZXZlYWxlZCcpIHRoaXMubmV4dFN0ZXAoKTtcbiAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDIpKSB7XG4gICAgICB0aGlzLnNuYXBQcmVzZXQoJ2hvcml6b250YWwnKTtcbiAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDMpKSB7XG4gICAgICB0aGlzLnNuYXBQcmVzZXQoJ3ZlcnRpY2FsJyk7XG4gICAgfSBlbHNlIGlmIChqdXN0UHJlc3NlZCgxKSkge1xuICAgICAgdGhpcy5zbmFwUHJlc2V0KCdkaWFnb25hbCcpO1xuICAgIH1cblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBCb29sZWFuKGIucHJlc3NlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBvbktleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmIChlLnRhcmdldCBpbnN0YW5jZW9mIEhUTUxJbnB1dEVsZW1lbnQpIHJldHVybjtcbiAgICB0aGlzLmtleXNIZWxkLmFkZChlLmNvZGUpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAoZS5jb2RlID09PSAnRGlnaXQxJykgdGhpcy5zbmFwUHJlc2V0KCdob3Jpem9udGFsJyk7XG4gICAgZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQyJykgdGhpcy5zbmFwUHJlc2V0KCd2ZXJ0aWNhbCcpO1xuICAgIGVsc2UgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MycpIHRoaXMuc25hcFByZXNldCgnZGlhZ29uYWwnKTtcbiAgICBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2FpbWluZycpIHRoaXMuZmlyZUxhc2VyKCk7XG4gICAgICBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncmV2ZWFsZWQnKSB0aGlzLm5leHRTdGVwKCk7XG4gICAgfVxuICB9O1xuXG4gIHByaXZhdGUgb25LZXlVcCA9IChlOiBLZXlib2FyZEV2ZW50KTogdm9pZCA9PiB7XG4gICAgdGhpcy5rZXlzSGVsZC5kZWxldGUoZS5jb2RlKTtcbiAgfTtcblxuICBwdWJsaWMgZ2V0SHVkU25hcHNob3QoKTogR2FtZUh1ZFNuYXBzaG90IHtcbiAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYWxsZW5nZSgpO1xuICAgIGNvbnN0IGxheWVyID0gdGhpcy5nZXRDdXJyZW50TGF5ZXIoKTtcbiAgICBjb25zdCBhbmdsZURlbHRhID0gcGxhbmVBbmdsZURlbHRhRGVnKHRoaXMucGxhbmUsIGxheWVyLnRhcmdldFBsYW5lKTtcbiAgICBjb25zdCBhbGlnbm1lbnRSYXRpbyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIDEgLSBhbmdsZURlbHRhIC8gNDUpKTtcbiAgICBjb25zdCBiZXN0U2NvcmUgPVxuICAgICAgdGhpcy5tb2RlID09PSAnc3R1ZGlvJ1xuICAgICAgICA/IE1hdGgubWF4KHRoaXMuc3RhdHMuYmVzdFN0dWRpb1Njb3JlLCB0aGlzLnNjb3JlKVxuICAgICAgICA6IE1hdGgubWF4KHRoaXMuc3RhdHMuYmVzdFJ1c2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgY29uc3QgYWNjdXJhY3lQY3QgPVxuICAgICAgdGhpcy5jdXRzQ29tcGxldGVkID4gMCA/IE1hdGgucm91bmQoKHRoaXMuY29ycmVjdFByZWRpY3Rpb25zIC8gdGhpcy5jdXRzQ29tcGxldGVkKSAqIDEwMCkgOiAxMDA7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgcm91bmRJbmRleDogdGhpcy5yb3VuZEluZGV4LFxuICAgICAgdG90YWxSb3VuZHM6IHRoaXMubW9kZSA9PT0gJ3N0dWRpbycgPyBTVFVESU9fQ0hBTExFTkdFUy5sZW5ndGggOiA5OSxcbiAgICAgIGxheWVySW5kZXg6IHRoaXMubGF5ZXJJbmRleCxcbiAgICAgIHRvdGFsTGF5ZXJzOiBjaC5sYXllcnMubGVuZ3RoLFxuICAgICAgdGltZVJlbWFpbmluZzogdGhpcy50aW1lUmVtYWluaW5nLFxuICAgICAgc29saWROYW1lOiBTT0xJRF9MQUJFTFNbbGF5ZXIuc29saWRdLFxuICAgICAgc29saWRUeXBlOiBsYXllci5zb2xpZCxcbiAgICAgIGNoYWxsZW5nZVRpdGxlOiBjaC50aXRsZSxcbiAgICAgIHByb21wdEhpbnQ6IGxheWVyLnByb21wdEhpbnQsXG4gICAgICB0YXJnZXRTaGFwZTogbGF5ZXIudGFyZ2V0U2hhcGUsXG4gICAgICBpc1dhcnBpbmc6IEJvb2xlYW4obGF5ZXIud2FycGluZyksXG4gICAgICBwbGFuZTogeyAuLi50aGlzLnBsYW5lIH0sXG4gICAgICBhbmdsZURlbHRhRGVnOiBhbmdsZURlbHRhLFxuICAgICAgYWxpZ25tZW50UmF0aW8sXG4gICAgICBpblByZWNpc2lvblpvbmU6IGFuZ2xlRGVsdGEgPD0gbGF5ZXIudG9sZXJhbmNlRGVnLFxuICAgICAgaGFzSW50ZXJzZWN0aW9uOiBCb29sZWFuKHRoaXMubGFzdFNsaWNlUmVzdWx0Py5oYXNJbnRlcnNlY3Rpb24pLFxuICAgICAgc2VsZWN0ZWRQcmVkaWN0aW9uOiB0aGlzLnNlbGVjdGVkUHJlZGljdGlvbixcbiAgICAgIGxhc3RPdXRjb21lOiB0aGlzLmxhc3RPdXRjb21lLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgYWNjdXJhY3lQY3QsXG4gICAgICBjdXRzQ29tcGxldGVkOiB0aGlzLmN1dHNDb21wbGV0ZWQsXG4gICAgICBjb3JyZWN0UHJlZGljdGlvbnM6IHRoaXMuY29ycmVjdFByZWRpY3Rpb25zLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0RGVidWdTdGF0ZSgpIHtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRIdWRTbmFwc2hvdCgpO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHNuYXAuc2NyZWVuLFxuICAgICAgbW9kZTogc25hcC5tb2RlLFxuICAgICAgcGhhc2U6IHNuYXAucGhhc2UsXG4gICAgICBzY29yZTogc25hcC5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgc3RyZWFrOiBzbmFwLnN0cmVhayxcbiAgICAgIHJvdW5kSW5kZXg6IHNuYXAucm91bmRJbmRleCxcbiAgICAgIHRpbWVSZW1haW5pbmc6IHNuYXAudGltZVJlbWFpbmluZyxcbiAgICAgIHNvbGlkVHlwZTogc25hcC5zb2xpZFR5cGUsXG4gICAgICBzZWxlY3RlZFByZWRpY3Rpb246IHNuYXAuc2VsZWN0ZWRQcmVkaWN0aW9uLFxuICAgICAgcGxhbmU6IHNuYXAucGxhbmUsXG4gICAgICBwbGF5ZXI6IHsgLi4uc25hcC5wbGFuZSB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXQoJ2h1ZCcsIHRoaXMuZ2V0SHVkU25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5dXAnLCB0aGlzLm9uS2V5VXApO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHYW1lSHVkU25hcHNob3QsIFNoYXBlVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZUNvbnRyb2xsZXIgfSBmcm9tICcuLi9nYW1lL2NvbnRyb2xsZXInO1xuXG5jb25zdCBTSEFQRV9DQVJEUzogQXJyYXk8eyBpZDogU2hhcGVUeXBlOyBsYWJlbDogc3RyaW5nOyBzdmc6IHN0cmluZyB9PiA9IFtcbiAge1xuICAgIGlkOiAndHJpYW5nbGUnLFxuICAgIGxhYmVsOiAnVHJpYW5nbGUnLFxuICAgIHN2ZzogJzxwb2x5Z29uIHBvaW50cz1cIjE4LDQgMzIsMzAgNCwzMFwiLz4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWN0YW5nbGUnLFxuICAgIGxhYmVsOiAnUmVjdGFuZ2xlJyxcbiAgICBzdmc6ICc8cmVjdCB4PVwiNVwiIHk9XCI4XCIgd2lkdGg9XCIyNlwiIGhlaWdodD1cIjIwXCIgcng9XCIxXCIvPicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RyYXBlem9pZCcsXG4gICAgbGFiZWw6ICdUcmFwZXpvaWQnLFxuICAgIHN2ZzogJzxwb2x5Z29uIHBvaW50cz1cIjEwLDggMjYsOCAzMywyOCAzLDI4XCIvPicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BlbnRhZ29uJyxcbiAgICBsYWJlbDogJ1BlbnRhZ29uJyxcbiAgICBzdmc6ICc8cG9seWdvbiBwb2ludHM9XCIxOCwzIDMzLDE0IDI3LDMxIDksMzEgMywxNFwiLz4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoZXhhZ29uJyxcbiAgICBsYWJlbDogJ0hleGFnb24nLFxuICAgIHN2ZzogJzxwb2x5Z29uIHBvaW50cz1cIjEwLDUgMjYsNSAzNCwxOCAyNiwzMSAxMCwzMSAyLDE4XCIvPicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvSHVkIHtcbiAgcHJpdmF0ZSByZWFkb25seSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjb250cm9sbGVyOiBHYW1lQ29udHJvbGxlcjtcblxuICAvLyBTY3JlZW5zXG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBnYW1lcGxheUh1ZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ2FtZW92ZXJPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGFydFN0dWRpb0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhcnRSdXNoQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBUb3AgYmFyXG4gIHByaXZhdGUgcmVhZG9ubHkgc3RhZ2VCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc29saWRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGF5ZXJQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBoaW50QmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzY29yZVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3RyZWFrVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aW1lckJveDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGltZXJWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFBsYW5lIGNvbnRyb2xzXG4gIHByaXZhdGUgcmVhZG9ubHkgcGl0Y2hTbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgeWF3U2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG9mZnNldFNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBwaXRjaFZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgeWF3VmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBvZmZzZXRWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRlbHRhUmVhZG91dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYWxpZ25CYXJGaWxsOiBIVE1MRWxlbWVudDtcblxuICAvLyBQcmVkaWN0aW9uICYgZmlyZVxuICBwcml2YXRlIHJlYWRvbmx5IHNoYXBlQnV0dG9ucyA9IG5ldyBNYXA8U2hhcGVUeXBlLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSByZWFkb25seSBmaXJlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBSZXN1bHQgdG9hc3RcbiAgcHJpdmF0ZSByZWFkb25seSByZXN1bHRQYW5lbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzdWx0QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc3VsdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXN1bHRCb251czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmVzdWx0RmFjdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbmV4dEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgLy8gR2FtZSBPdmVyIHN1bW1hcnlcbiAgcHJpdmF0ZSByZWFkb25seSBnb1RpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBnb1Njb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBnb0Jlc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGdvQWNjdXJhY3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGdvQ3V0czogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNvbnRyb2xsZXI6IEdhbWVDb250cm9sbGVyKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmNvbnRyb2xsZXIgPSBjb250cm9sbGVyO1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8IS0tIFRJVExFIE9WRVJMQVkgLS0+XG4gICAgICA8c2VjdGlvbiBjbGFzcz1cIm92ZXJsYXkgdGl0bGUtb3ZlcmxheVwiIGlkPVwidGl0bGUtb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJleWVicm93XCI+R1JBREUgNyBHRU9NRVRSWSBcdTAwQjcgM0QgT1BUSUNBTCBMQUI8L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJnYW1lLXRpdGxlXCI+UFJJU00gTEFTRVIgU0xJQ0VSPC9oMT5cbiAgICAgICAgICA8cCBjbGFzcz1cInRpdGxlLXN1YlwiPlxuICAgICAgICAgICAgU3RlZXIgYSAzRCBsYXNlciBwbGFuZSB0aHJvdWdoIHRyYW5zbHVjZW50IHByaXNtcyAmYW1wOyBweXJhbWlkcywgcHJlZGljdCB0aGUgMkQgY3Jvc3Mtc2VjdGlvbiBwb2x5Z29uLCBhbmQgc2xpY2Ugb3BlbiB0aGUgY3J5c3RhbCB0byByZXZlYWwgdGhlIHRydWUgZmFjZXQuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LXN0dWRpb1wiIGNsYXNzPVwiY3RhLWJ0biBwcmltYXJ5XCIgZGF0YS1nYXRlPVwibG9hZGluZ1wiIGRpc2FibGVkPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0YS1sYWJlbFwiPlNUVURJTyBNT0RFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0YS1tZXRhXCI+MTAgR3VpZGVkICZhbXA7IExheWVyZWQgU3RhZ2VzPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LXJ1c2hcIiBjbGFzcz1cImN0YS1idG4gYWNjZW50XCIgZGF0YS1nYXRlPVwibG9hZGluZ1wiIGRpc2FibGVkPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImN0YS1sYWJlbFwiPlRJTUUtVFJJQUwgUlVTSDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjdGEtbWV0YVwiPjkwcyBTcGVlZCAmYW1wOyBTdHJlYWsgUnVuPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2xzLWhpbnRcIj5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGlzQ29hcnNlXG4gICAgICAgICAgICAgICAgPyAnRHJhZyBjcnlzdGFsIHRvIG9yYml0IFx1MDBCNyBUYXAgcHJlc2V0cyAmYW1wOyBzbGlkZXJzIHRvIGFpbSBcdTAwQjcgUGljayAyRCBzaGFwZSAmYW1wOyBTTElDRSdcbiAgICAgICAgICAgICAgICA6ICdEcmFnIHRvIE9yYml0IFx1MDBCNyBTY3JvbGwgdG8gWm9vbSBcdTAwQjcgVy9BL1MvRCBvciBTbGlkZXJzIHRvIEFpbSBcdTAwQjcgMS8yLzMgU25hcCBcdTAwQjcgU3BhY2UgdG8gU2xpY2UnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICA8IS0tIEdBTUVQTEFZIEhVRCAtLT5cbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwiZ2FtZXBsYXktaHVkIGhpZGRlblwiIGlkPVwiZ2FtZXBsYXktaHVkXCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJodWQtdG9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1wbGF0ZSBzb2xpZC1pbmZvXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic29saWQtbWV0YS1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFnZS1iYWRnZVwiIGlkPVwiaHVkLXN0YWdlXCI+U1RBR0UgMDE8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGF5ZXItcGlsbCBoaWRkZW5cIiBpZD1cImh1ZC1sYXllclwiPkxBWUVSIDEvMjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNvbGlkLW5hbWVcIiBpZD1cImh1ZC1zb2xpZFwiPlJpZ2h0IFJlY3Rhbmd1bGFyIFByaXNtPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBsYXRlIGhpbnQtcGxhdGVcIiBpZD1cImh1ZC1oaW50XCI+XG4gICAgICAgICAgICBBbGlnbiBhIEhPUklaT05UQUwgY3V0ICgwXHUwMEIwKSBhY3Jvc3MgdGhlIHByaXNtLlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1wbGF0ZSBzdGF0LWNoaXAgaGlkZGVuXCIgaWQ9XCJodWQtdGltZXItYm94XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPlRJTUU8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC12YWx1ZSBtb25vXCIgaWQ9XCJodWQtdGltZXJcIj45MHM8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGxhdGUgc3RhdC1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPlNDT1JFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtdmFsdWUgbW9ub1wiIGlkPVwiaHVkLXNjb3JlXCI+MDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1wbGF0ZSBzdGF0LWNoaXBcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxhYmVsXCI+U1RSRUFLPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtdmFsdWUgbW9ub1wiIGlkPVwiaHVkLXN0cmVha1wiPngxPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1tdXRlXCIgdGl0bGU9XCJUb2dnbGUgQXVkaW9cIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIEF1ZGlvXCI+XHVEODNEXHVERDBBPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG5cIiBpZD1cImJ0bi1tZW51XCIgdGl0bGU9XCJNZW51XCIgYXJpYS1sYWJlbD1cIk1lbnVcIj5cdTI2MzA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9oZWFkZXI+XG5cbiAgICAgICAgPCEtLSBSRVZFQUwgUkVTVUxUIEJBTk5FUiAtLT5cbiAgICAgICAgPGFzaWRlIGNsYXNzPVwicmVzdWx0LXBhbmVsIGhpZGRlblwiIGlkPVwicmVzdWx0LXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVzdWx0LWJhZGdlXCIgaWQ9XCJyZXN1bHQtYmFkZ2VcIj5NQVRDSDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmVzdWx0LWJvbnVzIG1vbm9cIiBpZD1cInJlc3VsdC1ib251c1wiPisyMDAgUFRTPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHQtdGl0bGVcIiBpZD1cInJlc3VsdC10aXRsZVwiPkhFWEFHT048L2Rpdj5cbiAgICAgICAgICA8cCBjbGFzcz1cInJlc3VsdC1mYWN0XCIgaWQ9XCJyZXN1bHQtZmFjdFwiPjwvcD5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY3RhLWJ0biBwcmltYXJ5IGNvbXBhY3RcIiBpZD1cImJ0bi1uZXh0XCI+TkVYVCBDUllTVEFMIFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICA8L2FzaWRlPlxuXG4gICAgICAgIDwhLS0gQk9UVE9NIERPQ0sgLS0+XG4gICAgICAgIDxmb290ZXIgY2xhc3M9XCJodWQtYm90dG9tXCI+XG4gICAgICAgICAgPCEtLSBMRUZUOiBQTEFORSBDQUxJQlJBVElPTiAtLT5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBsYXRlIGRvY2stcGFuZWwgcGxhbmUtcGFuZWxcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5MQVNFUiBQTEFORTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkZWx0YS1waWxsIG1vbm9cIiBpZD1cImh1ZC1kZWx0YVwiPlx1MDM5NCAxMi4wXHUwMEIwPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYWxpZ24tYmFyXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJhbGlnbi1iYXItZmlsbFwiIGlkPVwiYWxpZ24tYmFyLWZpbGxcIj48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInByZXNldC1yb3dcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByZXNldC1idG5cIiBkYXRhLXByZXNldD1cImhvcml6b250YWxcIj5IT1JJWiAwXHUwMEIwPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwcmVzZXQtYnRuXCIgZGF0YS1wcmVzZXQ9XCJ2ZXJ0aWNhbFwiPlZFUlQgOTBcdTAwQjA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInByZXNldC1idG5cIiBkYXRhLXByZXNldD1cImRpYWdvbmFsXCI+RElBRyA0OFx1MDBCMDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVycy1ncmlkXCI+XG4gICAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWRlci1sYmxcIj5QSVRDSDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgaWQ9XCJzbC1waXRjaFwiIG1pbj1cIi05MFwiIG1heD1cIjkwXCIgc3RlcD1cIjFcIiB2YWx1ZT1cIjMwXCIgLz5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWRlci1udW0gbW9ub1wiIGlkPVwidmFsLXBpdGNoXCI+MzBcdTAwQjA8L3NwYW4+XG4gICAgICAgICAgICAgIDwvbGFiZWw+XG4gICAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cInNsaWRlci1yb3dcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsaWRlci1sYmxcIj5ZQVc8L3NwYW4+XG4gICAgICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGlkPVwic2wteWF3XCIgbWluPVwiLTE4MFwiIG1heD1cIjE4MFwiIHN0ZXA9XCIxXCIgdmFsdWU9XCIxNVwiIC8+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzbGlkZXItbnVtIG1vbm9cIiBpZD1cInZhbC15YXdcIj4xNVx1MDBCMDwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9sYWJlbD5cbiAgICAgICAgICAgICAgPGxhYmVsIGNsYXNzPVwic2xpZGVyLXJvd1wiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2xpZGVyLWxibFwiPk9GRlNFVDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8aW5wdXQgdHlwZT1cInJhbmdlXCIgaWQ9XCJzbC1vZmZzZXRcIiBtaW49XCItMC44NVwiIG1heD1cIjAuODVcIiBzdGVwPVwiMC4wMlwiIHZhbHVlPVwiMFwiIC8+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzbGlkZXItbnVtIG1vbm9cIiBpZD1cInZhbC1vZmZzZXRcIj4wLjAwPC9zcGFuPlxuICAgICAgICAgICAgICA8L2xhYmVsPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8IS0tIFJJR0hUOiAyRCBDUk9TUy1TRUNUSU9OIFBSRURJQ1RJT04gKyBGSVJFIC0tPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGxhdGUgZG9jay1wYW5lbCBwcmVkaWN0LXBhbmVsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+UFJFRElDVCAyRCBDUk9TUy1TRUNUSU9OPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2hhcGUtZ3JpZFwiIGlkPVwic2hhcGUtZ3JpZFwiPlxuICAgICAgICAgICAgICAke1NIQVBFX0NBUkRTLm1hcChcbiAgICAgICAgICAgICAgICAoYykgPT4gYFxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzaGFwZS1jYXJkXCIgZGF0YS1zaGFwZT1cIiR7Yy5pZH1cIj5cbiAgICAgICAgICAgICAgICAgIDxzdmcgdmlld0JveD1cIjAgMCAzNiAzNlwiIGNsYXNzPVwic2hhcGUtc3ZnXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+JHtjLnN2Z308L3N2Zz5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2hhcGUtbmFtZVwiPiR7Yy5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIGAsXG4gICAgICAgICAgICAgICkuam9pbignJyl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJmaXJlLWJ0blwiIGlkPVwiYnRuLWZpcmVcIiBkaXNhYmxlZD5cbiAgICAgICAgICAgICAgU0VMRUNUIDJEIFNIQVBFIFRPIFNMSUNFXG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9mb290ZXI+XG4gICAgICA8L3NlY3Rpb24+XG5cbiAgICAgIDwhLS0gR0FNRSBPVkVSIC8gU1RVRElPIENPTVBMRVRFIE9WRVJMQVkgLS0+XG4gICAgICA8c2VjdGlvbiBjbGFzcz1cIm92ZXJsYXkgZ2FtZW92ZXItb3ZlcmxheSBoaWRkZW5cIiBpZD1cImdhbWVvdmVyLW92ZXJsYXlcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXllYnJvd1wiPk9QVElDQUwgU0VTU0lPTiBDT01QTEVURTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cImdhbWUtdGl0bGVcIiBpZD1cImdvLXRpdGxlXCI+U1RVRElPIENPTVBMRVRFPC9oMj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1ncmlkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1pdGVtXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkZJTkFMIFNDT1JFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN1bW1hcnktdmFsIG1vbm9cIiBpZD1cImdvLXNjb3JlXCI+MDwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktaXRlbVwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtbGFiZWxcIj5CRVNUIFNDT1JFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN1bW1hcnktdmFsIG1vbm9cIiBpZD1cImdvLWJlc3RcIj4wPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1pdGVtXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1sYWJlbFwiPkFDQ1VSQUNZPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN1bW1hcnktdmFsIG1vbm9cIiBpZD1cImdvLWFjY1wiPjEwMCU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LWl0ZW1cIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0LWxhYmVsXCI+Q1JZU1RBTFMgU0xJQ0VEPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN1bW1hcnktdmFsIG1vbm9cIiBpZD1cImdvLWN1dHNcIj4wPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tcmV0cnlcIiBjbGFzcz1cImN0YS1idG4gcHJpbWFyeVwiPlBMQVkgQUdBSU48L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYmFjay10aXRsZVwiIGNsYXNzPVwiY3RhLWJ0biBhY2NlbnRcIj5NQUlOIE1FTlU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L3NlY3Rpb24+XG4gICAgYDtcblxuICAgIC8vIEJpbmQgcmVmc1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5xKCcjdGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuZ2FtZXBsYXlIdWQgPSB0aGlzLnEoJyNnYW1lcGxheS1odWQnKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheSA9IHRoaXMucSgnI2dhbWVvdmVyLW92ZXJsYXknKTtcbiAgICB0aGlzLnN0YXJ0U3R1ZGlvQnRuID0gdGhpcy5xKCcjYnRuLXN0YXJ0LXN0dWRpbycpO1xuICAgIHRoaXMuc3RhcnRSdXNoQnRuID0gdGhpcy5xKCcjYnRuLXN0YXJ0LXJ1c2gnKTtcblxuICAgIHRoaXMuc3RhZ2VCYWRnZSA9IHRoaXMucSgnI2h1ZC1zdGFnZScpO1xuICAgIHRoaXMuc29saWRUaXRsZSA9IHRoaXMucSgnI2h1ZC1zb2xpZCcpO1xuICAgIHRoaXMubGF5ZXJQaWxsID0gdGhpcy5xKCcjaHVkLWxheWVyJyk7XG4gICAgdGhpcy5oaW50QmFubmVyID0gdGhpcy5xKCcjaHVkLWhpbnQnKTtcbiAgICB0aGlzLnNjb3JlVmFsID0gdGhpcy5xKCcjaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5zdHJlYWtWYWwgPSB0aGlzLnEoJyNodWQtc3RyZWFrJyk7XG4gICAgdGhpcy50aW1lckJveCA9IHRoaXMucSgnI2h1ZC10aW1lci1ib3gnKTtcbiAgICB0aGlzLnRpbWVyVmFsID0gdGhpcy5xKCcjaHVkLXRpbWVyJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5xKCcjYnRuLW11dGUnKTtcblxuICAgIHRoaXMucGl0Y2hTbGlkZXIgPSB0aGlzLnEoJyNzbC1waXRjaCcpO1xuICAgIHRoaXMueWF3U2xpZGVyID0gdGhpcy5xKCcjc2wteWF3Jyk7XG4gICAgdGhpcy5vZmZzZXRTbGlkZXIgPSB0aGlzLnEoJyNzbC1vZmZzZXQnKTtcbiAgICB0aGlzLnBpdGNoVmFsID0gdGhpcy5xKCcjdmFsLXBpdGNoJyk7XG4gICAgdGhpcy55YXdWYWwgPSB0aGlzLnEoJyN2YWwteWF3Jyk7XG4gICAgdGhpcy5vZmZzZXRWYWwgPSB0aGlzLnEoJyN2YWwtb2Zmc2V0Jyk7XG4gICAgdGhpcy5kZWx0YVJlYWRvdXQgPSB0aGlzLnEoJyNodWQtZGVsdGEnKTtcbiAgICB0aGlzLmFsaWduQmFyRmlsbCA9IHRoaXMucSgnI2FsaWduLWJhci1maWxsJyk7XG5cbiAgICB0aGlzLmZpcmVCdG4gPSB0aGlzLnEoJyNidG4tZmlyZScpO1xuICAgIHRoaXMucmVzdWx0UGFuZWwgPSB0aGlzLnEoJyNyZXN1bHQtcGFuZWwnKTtcbiAgICB0aGlzLnJlc3VsdEJhZGdlID0gdGhpcy5xKCcjcmVzdWx0LWJhZGdlJyk7XG4gICAgdGhpcy5yZXN1bHRUaXRsZSA9IHRoaXMucSgnI3Jlc3VsdC10aXRsZScpO1xuICAgIHRoaXMucmVzdWx0Qm9udXMgPSB0aGlzLnEoJyNyZXN1bHQtYm9udXMnKTtcbiAgICB0aGlzLnJlc3VsdEZhY3QgPSB0aGlzLnEoJyNyZXN1bHQtZmFjdCcpO1xuICAgIHRoaXMubmV4dEJ0biA9IHRoaXMucSgnI2J0bi1uZXh0Jyk7XG5cbiAgICB0aGlzLmdvVGl0bGUgPSB0aGlzLnEoJyNnby10aXRsZScpO1xuICAgIHRoaXMuZ29TY29yZSA9IHRoaXMucSgnI2dvLXNjb3JlJyk7XG4gICAgdGhpcy5nb0Jlc3QgPSB0aGlzLnEoJyNnby1iZXN0Jyk7XG4gICAgdGhpcy5nb0FjY3VyYWN5ID0gdGhpcy5xKCcjZ28tYWNjJyk7XG4gICAgdGhpcy5nb0N1dHMgPSB0aGlzLnEoJyNnby1jdXRzJyk7XG5cbiAgICAvLyBFdmVudCBiaW5kaW5nc1xuICAgIHRoaXMuc3RhcnRTdHVkaW9CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuc3RhcnRNb2RlKCdzdHVkaW8nKSk7XG4gICAgdGhpcy5zdGFydFJ1c2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuc3RhcnRNb2RlKCdydXNoJykpO1xuICAgIHRoaXMucSgnI2J0bi1yZXRyeScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHRoaXMuY29udHJvbGxlci5nZXRIdWRTbmFwc2hvdCgpO1xuICAgICAgdGhpcy5jb250cm9sbGVyLnN0YXJ0TW9kZShzbmFwLm1vZGUpO1xuICAgIH0pO1xuICAgIHRoaXMucSgnI2J0bi1iYWNrLXRpdGxlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIucmV0dXJuVG9UaXRsZSgpKTtcbiAgICB0aGlzLnEoJyNidG4tbWVudScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLnJldHVyblRvVGl0bGUoKSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLnRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5wcmVzZXQtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHByZXNldCA9IGJ0bi5kYXRhc2V0LnByZXNldCBhcyAnaG9yaXpvbnRhbCcgfCAndmVydGljYWwnIHwgJ2RpYWdvbmFsJztcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnNuYXBQcmVzZXQocHJlc2V0KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5waXRjaFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbGxlci5zZXRQbGFuZSh7IHBpdGNoOiBOdW1iZXIodGhpcy5waXRjaFNsaWRlci52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgdGhpcy55YXdTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0UGxhbmUoeyB5YXc6IE51bWJlcih0aGlzLnlhd1NsaWRlci52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgdGhpcy5vZmZzZXRTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xsZXIuc2V0UGxhbmUoeyBvZmZzZXQ6IE51bWJlcih0aGlzLm9mZnNldFNsaWRlci52YWx1ZSkgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zaGFwZS1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBzaGFwZSA9IGJ0bi5kYXRhc2V0LnNoYXBlIGFzIFNoYXBlVHlwZTtcbiAgICAgIHRoaXMuc2hhcGVCdXR0b25zLnNldChzaGFwZSwgYnRuKTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5zZWxlY3RQcmVkaWN0aW9uKHNoYXBlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmZpcmVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuZmlyZUxhc2VyKCkpO1xuICAgIHRoaXMubmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5uZXh0U3RlcCgpKTtcblxuICAgIHRoaXMuY29udHJvbGxlci5vbignaHVkJywgKHNuYXApID0+IHRoaXMucmVuZGVyKHNuYXApKTtcbiAgfVxuXG4gIHByaXZhdGUgcTxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KHNlbGVjdG9yOiBzdHJpbmcpOiBUIHtcbiAgICBjb25zdCBlbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yPFQ+KHNlbGVjdG9yKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgSFVEIGVsZW1lbnQ6ICR7c2VsZWN0b3J9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHVibGljIG1hcmtSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0U3R1ZGlvQnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGFydFJ1c2hCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJ0U3R1ZGlvQnRuLmRhdGFzZXQuZ2F0ZSA9ICdyZWFkeSc7XG4gICAgdGhpcy5zdGFydFJ1c2hCdG4uZGF0YXNldC5nYXRlID0gJ3JlYWR5JztcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc25hcDogR2FtZUh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZ2FtZXBsYXlIdWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLmdvVGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgICBzbmFwLm1vZGUgPT09ICdzdHVkaW8nID8gJ1NUVURJTyBDQU1QQUlHTiBDT01QTEVURScgOiAnVElNRS1UUklBTCBDT01QTEVURSc7XG4gICAgICB0aGlzLmdvU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgICB0aGlzLmdvQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmJlc3RTY29yZSk7XG4gICAgICB0aGlzLmdvQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHtzbmFwLmFjY3VyYWN5UGN0fSVgO1xuICAgICAgdGhpcy5nb0N1dHMudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5jdXRzQ29tcGxldGVkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5zdGFnZUJhZGdlLnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAubW9kZSA9PT0gJ3N0dWRpbydcbiAgICAgICAgPyBgJHtzbmFwLmNoYWxsZW5nZVRpdGxlfWBcbiAgICAgICAgOiBgUlVTSCBcdTAwQjcgQ1VUICMke3NuYXAuY3V0c0NvbXBsZXRlZCArIDF9YDtcbiAgICB0aGlzLnNvbGlkVGl0bGUudGV4dENvbnRlbnQgPSBzbmFwLnNvbGlkTmFtZTtcblxuICAgIGlmIChzbmFwLnRvdGFsTGF5ZXJzID4gMSkge1xuICAgICAgdGhpcy5sYXllclBpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmxheWVyUGlsbC50ZXh0Q29udGVudCA9IHNuYXAuaXNXYXJwaW5nXG4gICAgICAgID8gYFdBUlBJTkcgQ09SRSAke3NuYXAubGF5ZXJJbmRleCArIDF9LyR7c25hcC50b3RhbExheWVyc31gXG4gICAgICAgIDogYEdFT0RFIExBWUVSICR7c25hcC5sYXllckluZGV4ICsgMX0vJHtzbmFwLnRvdGFsTGF5ZXJzfWA7XG4gICAgICB0aGlzLmxheWVyUGlsbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJwaW5nJywgc25hcC5pc1dhcnBpbmcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxheWVyUGlsbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmhpbnRCYW5uZXIudGV4dENvbnRlbnQgPSBzbmFwLnByb21wdEhpbnQ7XG4gICAgdGhpcy5zY29yZVZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3Ioc25hcC5zdHJlYWsgLyAyKSk7XG4gICAgdGhpcy5zdHJlYWtWYWwudGV4dENvbnRlbnQgPSBzbmFwLnN0cmVhayA+IDAgPyBgJHtzbmFwLnN0cmVha30gKHgke211bHR9KWAgOiAneDEnO1xuXG4gICAgdGhpcy50aW1lckJveC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLm1vZGUgIT09ICdydXNoJyk7XG4gICAgaWYgKHNuYXAubW9kZSA9PT0gJ3J1c2gnKSB7XG4gICAgICBjb25zdCBzZWNzID0gTWF0aC5jZWlsKHNuYXAudGltZVJlbWFpbmluZyk7XG4gICAgICB0aGlzLnRpbWVyVmFsLnRleHRDb250ZW50ID0gYCR7c2Vjc31zYDtcbiAgICAgIHRoaXMudGltZXJCb3guY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50Jywgc2VjcyA8PSAxMCk7XG4gICAgfVxuXG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gc25hcC5tdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG5cbiAgICAvLyBTbGlkZXJzICYgYW5nbGUgcmVhZG91dFxuICAgIHRoaXMucGl0Y2hTbGlkZXIudmFsdWUgPSBTdHJpbmcoc25hcC5wbGFuZS5waXRjaCk7XG4gICAgdGhpcy55YXdTbGlkZXIudmFsdWUgPSBTdHJpbmcoc25hcC5wbGFuZS55YXcpO1xuICAgIHRoaXMub2Zmc2V0U2xpZGVyLnZhbHVlID0gU3RyaW5nKHNuYXAucGxhbmUub2Zmc2V0KTtcbiAgICB0aGlzLnBpdGNoVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5wbGFuZS5waXRjaC50b0ZpeGVkKDApfVx1MDBCMGA7XG4gICAgdGhpcy55YXdWYWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLnBsYW5lLnlhdy50b0ZpeGVkKDApfVx1MDBCMGA7XG4gICAgdGhpcy5vZmZzZXRWYWwudGV4dENvbnRlbnQgPSBzbmFwLnBsYW5lLm9mZnNldC50b0ZpeGVkKDIpO1xuXG4gICAgdGhpcy5kZWx0YVJlYWRvdXQudGV4dENvbnRlbnQgPSBzbmFwLmluUHJlY2lzaW9uWm9uZVxuICAgICAgPyBgTE9DS0VEIFx1MDM5NCAke3NuYXAuYW5nbGVEZWx0YURlZy50b0ZpeGVkKDEpfVx1MDBCMGBcbiAgICAgIDogYFx1MDM5NCAke3NuYXAuYW5nbGVEZWx0YURlZy50b0ZpeGVkKDEpfVx1MDBCMGA7XG4gICAgdGhpcy5kZWx0YVJlYWRvdXQuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgc25hcC5pblByZWNpc2lvblpvbmUpO1xuXG4gICAgdGhpcy5hbGlnbkJhckZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLnJvdW5kKHNuYXAuYWxpZ25tZW50UmF0aW8gKiAxMDApfSVgO1xuICAgIHRoaXMuYWxpZ25CYXJGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIHNuYXAuaW5QcmVjaXNpb25ab25lKTtcblxuICAgIC8vIFNoYXBlIHByZWRpY3Rpb24gY2FyZHNcbiAgICBmb3IgKGNvbnN0IFtzaGFwZSwgYnRuXSBvZiB0aGlzLnNoYXBlQnV0dG9ucy5lbnRyaWVzKCkpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHNuYXAuc2VsZWN0ZWRQcmVkaWN0aW9uID09PSBzaGFwZSk7XG4gICAgICBidG4uZGlzYWJsZWQgPSBzbmFwLnBoYXNlICE9PSAnYWltaW5nJztcbiAgICB9XG5cbiAgICAvLyBGaXJlIGJ1dHRvbiBzdGF0ZVxuICAgIGNvbnN0IGNhbkZpcmUgPVxuICAgICAgc25hcC5waGFzZSA9PT0gJ2FpbWluZycgJiYgc25hcC5zZWxlY3RlZFByZWRpY3Rpb24gIT09IG51bGwgJiYgc25hcC5oYXNJbnRlcnNlY3Rpb247XG4gICAgdGhpcy5maXJlQnRuLmRpc2FibGVkID0gIWNhbkZpcmU7XG4gICAgaWYgKHNuYXAucGhhc2UgIT09ICdhaW1pbmcnKSB7XG4gICAgICB0aGlzLmZpcmVCdG4udGV4dENvbnRlbnQgPSAnTEFTRVIgRklSRUQnO1xuICAgIH0gZWxzZSBpZiAoIXNuYXAuaGFzSW50ZXJzZWN0aW9uKSB7XG4gICAgICB0aGlzLmZpcmVCdG4udGV4dENvbnRlbnQgPSAnTU9WRSBQTEFORSBJTlRPIENSWVNUQUwnO1xuICAgIH0gZWxzZSBpZiAoIXNuYXAuc2VsZWN0ZWRQcmVkaWN0aW9uKSB7XG4gICAgICB0aGlzLmZpcmVCdG4udGV4dENvbnRlbnQgPSAnUElDSyAyRCBTSEFQRSBUTyBTTElDRSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmlyZUJ0bi50ZXh0Q29udGVudCA9IGBGSVJFIExBU0VSIFx1MDBCNyAke3NuYXAuc2VsZWN0ZWRQcmVkaWN0aW9uLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB9XG5cbiAgICAvLyBSZXN1bHQgcmV2ZWFsIHBhbmVsXG4gICAgY29uc3Qgc2hvd1Jlc3VsdCA9IHNuYXAucGhhc2UgPT09ICdyZXZlYWxlZCcgJiYgc25hcC5sYXN0T3V0Y29tZSAhPT0gbnVsbDtcbiAgICB0aGlzLnJlc3VsdFBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93UmVzdWx0KTtcbiAgICBpZiAoc2hvd1Jlc3VsdCAmJiBzbmFwLmxhc3RPdXRjb21lKSB7XG4gICAgICBjb25zdCBvdXQgPSBzbmFwLmxhc3RPdXRjb21lO1xuICAgICAgdGhpcy5yZXN1bHRCYWRnZS50ZXh0Q29udGVudCA9IG91dC5pc01hdGNoID8gJ01BVENIIScgOiAnUkVWRUFMRUQnO1xuICAgICAgdGhpcy5yZXN1bHRCYWRnZS5jbGFzc05hbWUgPSBgcmVzdWx0LWJhZGdlICR7b3V0LmlzTWF0Y2ggPyAnbWF0Y2gnIDogJ21pc3MnfWA7XG4gICAgICBjb25zdCB0aWVyU3RyID1cbiAgICAgICAgb3V0LmlzTWF0Y2ggJiYgb3V0LnByZWNpc2lvblRpZXIgPT09ICdwZXJmZWN0J1xuICAgICAgICAgID8gJyBcdTAwQjcgUEVSRkVDVCdcbiAgICAgICAgICA6IG91dC5pc01hdGNoICYmIG91dC5wcmVjaXNpb25UaWVyID09PSAnZ3JlYXQnXG4gICAgICAgICAgICA/ICcgXHUwMEI3IEdSRUFUJ1xuICAgICAgICAgICAgOiAnJztcbiAgICAgIHRoaXMucmVzdWx0Qm9udXMudGV4dENvbnRlbnQgPVxuICAgICAgICBvdXQucG9pbnRzRWFybmVkID4gMCA/IGArJHtvdXQucG9pbnRzRWFybmVkfSBQVFMke3RpZXJTdHJ9YCA6IGBcdTAzOTQgJHtvdXQuYW5nbGVEZWx0YURlZy50b0ZpeGVkKDEpfVx1MDBCMGA7XG4gICAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gYEFDVFVBTDogJHtvdXQuYWN0dWFsTGFiZWwudG9VcHBlckNhc2UoKX1gO1xuICAgICAgdGhpcy5yZXN1bHRGYWN0LnRleHRDb250ZW50ID0gb3V0Lm1hdGhGYWN0O1xuICAgICAgdGhpcy5uZXh0QnRuLnRleHRDb250ZW50ID0gb3V0Lmhhc05leHRMYXllclxuICAgICAgICA/ICdQRUVMIElOTkVSIENPUkUgXHUyMTkyJ1xuICAgICAgICA6IHNuYXAubW9kZSA9PT0gJ3N0dWRpbycgJiYgc25hcC5yb3VuZEluZGV4ICsgMSA+PSBzbmFwLnRvdGFsUm91bmRzXG4gICAgICAgICAgPyAnRklOSVNIIFNUVURJTyBcdTIxOTInXG4gICAgICAgICAgOiAnTkVYVCBDUllTVEFMIFx1MjE5Mic7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFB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LENBQUM7QUFDRCxTQUFPLGlCQUFpQix3QkFBd0IsTUFBTTtBQUNwRCxlQUFXLE9BQU87QUFBQSxFQUNwQixDQUFDO0FBRUQsUUFBTSxlQUFlLE1BQU07QUFDekIsZ0JBQVksT0FBTyxPQUFPLFlBQVksT0FBTyxXQUFXO0FBQUEsRUFDMUQ7QUFDQSxTQUFPLGlCQUFpQixVQUFVLFlBQVk7QUFDOUMsZUFBYTtBQUdiLFNBQU8sT0FBTztBQUFBLElBQ1osSUFBSSxRQUFRO0FBQ1YsYUFBTyxXQUFXLGNBQWM7QUFBQSxJQUNsQztBQUFBLElBQ0EsSUFBSSxTQUFpQjtBQUNuQixZQUFNLE9BQU8sSUFBSTtBQUNqQixZQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQ3BELGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG1CQUFXLEtBQUssSUFBSTtBQUFBLE1BQ3RCO0FBQ0Esa0JBQVksT0FBTztBQUFBLElBQ3JCO0FBQUEsSUFDQSxRQUFRO0FBQ04saUJBQVcsTUFBTTtBQUFBLElBQ25CO0FBQUEsSUFDQSxTQUFTO0FBQ1AsaUJBQVcsT0FBTztBQUFBLElBQ3BCO0FBQUEsSUFDQSxVQUFVLE1BQU07QUFDZCxpQkFBVyxVQUFVLElBQUk7QUFBQSxJQUMzQjtBQUFBLElBQ0EsU0FBUyxTQUFTO0FBQ2hCLGlCQUFXLFNBQVMsU0FBUyxLQUFLO0FBQUEsSUFDcEM7QUFBQSxJQUNBLGlCQUFpQixPQUFPO0FBQ3RCLGlCQUFXLGlCQUFpQixLQUFLO0FBQUEsSUFDbkM7QUFBQSxJQUNBLFlBQVk7QUFDVixpQkFBVyxVQUFVO0FBQUEsSUFDdkI7QUFBQSxJQUNBLFdBQVc7QUFDVCxpQkFBVyxTQUFTO0FBQUEsSUFDdEI7QUFBQSxJQUNBLGdCQUFnQjtBQUNkLGlCQUFXLGNBQWM7QUFBQSxJQUMzQjtBQUFBLEVBQ0Y7QUFHQSxRQUFNLFFBQVEsSUFBSTtBQUFBLElBQ2hCLFNBQVMsTUFBTSxNQUFNLE1BQU0sTUFBTSxNQUFTO0FBQUEsSUFDMUMsWUFBWSxvQkFBb0I7QUFBQSxFQUNsQyxDQUFDO0FBQ0QsTUFBSSxVQUFVO0FBQ2QsYUFBVyxRQUFRO0FBRW5CLFFBQU0sUUFBUSxJQUFVLGFBQU07QUFDOUIsUUFBTSxPQUFPLENBQUMsUUFBZ0I7QUFDNUIsMEJBQXNCLElBQUk7QUFDMUIsVUFBTSxPQUFPLEdBQUc7QUFDaEIsVUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVMsR0FBRyxJQUFJO0FBQzFDLGVBQVcsS0FBSyxFQUFFO0FBQ2xCLGdCQUFZLE9BQU87QUFBQSxFQUNyQjtBQUNBLHdCQUFzQixJQUFJO0FBQzVCO0FBRUEsS0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiVEhSRUUiLCAiVEhSRUUiLCAidSIsICJUSFJFRSIsICJFdmVudEVtaXR0ZXIiXQp9Cg==
