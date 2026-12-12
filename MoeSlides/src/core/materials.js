import * as THREE from 'three';
import { col, srgbVec, token } from './palette.js';

/* ─────────────────────────── Cel-shading ─────────────────────────── */

const ramps = new Map();

/** Mappa di gradiente a scacchi (1 texel per gradino): il cuore del look toon. */
export function gradientMap(steps = 3) {
  if (!ramps.has(steps)) {
    const levels = { 2: [150, 255], 3: [118, 204, 255], 4: [96, 160, 214, 255] }[steps] || [118, 204, 255];
    const data = new Uint8Array(levels);
    const tex = new THREE.DataTexture(data, levels.length, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    ramps.set(steps, tex);
  }
  return ramps.get(steps);
}

const toonCache = new Map();

/** Materiale toon condiviso per token di colore. `tokenOrColor` = '--c3d-sand' o THREE.Color. */
export function toon(tokenOrColor, { steps = 3 } = {}) {
  const key = typeof tokenOrColor === 'string' ? tokenOrColor : tokenOrColor.getHexString();
  const id = `${key}|${steps}`;
  if (!toonCache.has(id)) {
    toonCache.set(id, new THREE.MeshToonMaterial({
      color: typeof tokenOrColor === 'string' ? col(tokenOrColor) : tokenOrColor.clone(),
      gradientMap: gradientMap(steps),
    }));
  }
  return toonCache.get(id);
}

const basicCache = new Map();

/** Materiale non illuminato: scritte e insegne devono restare perfettamente leggibili. */
export function unlit(tokenOrColor) {
  const key = typeof tokenOrColor === 'string' ? tokenOrColor : tokenOrColor.getHexString();
  if (!basicCache.has(key)) {
    basicCache.set(key, new THREE.MeshBasicMaterial({
      color: typeof tokenOrColor === 'string' ? col(tokenOrColor) : tokenOrColor.clone(),
      toneMapped: false,
    }));
  }
  return basicCache.get(key);
}

/** Copia non indicizzata con normali per faccia: MeshToonMaterial non ha flatShading. */
export function flatGeometry(geometry) {
  const g = geometry.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/* ─────────────────────────── Contorno toon ─────────────────────────── */
/* Inverted hull: si ridisegna la mesh ingrandita lungo le normali, lato interno,
   con uno spessore costante in pixel (come il tratto uniforme del volantino). */

/** world unit per pixel a profondità 1; aggiornato a ogni frame dal motore. */
const pxScale = { value: 0.001 };
const outlineCache = new Map();
const smoothCache = new WeakMap();

export function updateOutlineScale(camera, drawingBufferHeight) {
  pxScale.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5)) / drawingBufferHeight;
}

export function outlineMaterial(colorToken = '--c3d-outline', widthPx = 2.4) {
  const id = `${colorToken}|${widthPx}`;
  if (!outlineCache.has(id)) {
    outlineCache.set(id, new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: srgbVec(colorToken) },
        uWidth: { value: widthPx },
        uPx: pxScale,
      },
      vertexShader: /* glsl */ `
        uniform float uWidth;
        uniform float uPx;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normal);
          mv.xyz += n * uWidth * uPx * max(-mv.z, 0.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main() { gl_FragColor = vec4(uColor, 1.0); }`,
      side: THREE.BackSide,
      toneMapped: false,
    }));
  }
  return outlineCache.get(id);
}

/** Copia della geometria con normali mediate per vertice: l'hull resta chiuso sugli spigoli. */
function smoothed(geometry) {
  if (!smoothCache.has(geometry)) {
    const pos = geometry.attributes.position;
    const nor = geometry.attributes.normal;
    const acc = [];
    const byPosition = new Map();
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
      let sum = byPosition.get(key);
      if (!sum) byPosition.set(key, (sum = new THREE.Vector3()));
      sum.add(new THREE.Vector3(nor.getX(i), nor.getY(i), nor.getZ(i)));
      acc.push(sum);
    }
    const out = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.copy(acc[i]).normalize();
      out.set([v.x, v.y, v.z], i * 3);
    }
    const g = geometry.clone();
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
    smoothCache.set(geometry, g);
  }
  return smoothCache.get(geometry);
}

/** Aggiunge il contorno come figlio della mesh (segue ogni trasformazione e animazione). */
export function withOutline(mesh, widthPx = 2.4, colorToken = '--c3d-outline') {
  const hull = new THREE.Mesh(smoothed(mesh.geometry), outlineMaterial(colorToken, widthPx));
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  mesh.userData.outline = hull;
  return mesh;
}

/** Scorciatoia: mesh toon + contorno. */
export function toonMesh(geometry, colorToken, { widthPx = 2.4, outline = '--c3d-outline', steps = 3 } = {}) {
  const mesh = new THREE.Mesh(geometry, toon(colorToken, { steps }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (widthPx > 0) withOutline(mesh, widthPx, outline);
  return mesh;
}

export function hex(tokenName) {
  return token(tokenName);
}
