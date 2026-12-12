import * as THREE from 'three';
import { col } from './palette.js';
import { gradientMap, withOutline } from './materials.js';

/* ───────────────────────── Unione delle geometrie ─────────────────────────
 * Il costo principale di una scena toon è il numero di comandi di disegno, non i
 * triangoli: ogni mesh ha il suo contorno e la sua ombra. Qui più pezzi vengono
 * fusi in un'unica mesh, distinguendoli per colore con un attributo per vertice. */

const _position = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

let vertexToonMaterial = null;

function vertexToon() {
  if (!vertexToonMaterial) {
    vertexToonMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap(3) });
  }
  return vertexToonMaterial;
}

/**
 * Fonde i pezzi in una geometria non indicizzata.
 * parts: [{ geometry, matrix, color }] — `matrix` è la trasformazione locale del pezzo.
 */
export function mergeGeometry(parts, { color = true, uv = false } = {}) {
  let total = 0;
  const prepared = parts.map((part) => {
    // toNonIndexed() restituisce la geometria stessa se non indicizzata: serve sempre un clone
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    g.applyMatrix4(part.matrix);
    total += g.attributes.position.count;
    return g;
  });

  const position = new Float32Array(total * 3);
  const normal = new Float32Array(total * 3);
  const colors = color ? new Float32Array(total * 3) : null;
  const uvs = uv ? new Float32Array(total * 2) : null;

  let offset = 0;
  prepared.forEach((g, i) => {
    const count = g.attributes.position.count;
    position.set(g.attributes.position.array, offset * 3);
    normal.set(g.attributes.normal.array, offset * 3);
    if (color) {
      const c = parts[i].color;
      for (let k = 0; k < count; k++) colors.set([c.r, c.g, c.b], (offset + k) * 3);
    }
    if (uv) uvs.set(g.attributes.uv.array, offset * 2);
    offset += count;
    g.dispose();
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  if (color) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (uv) geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/** Accumula pezzi toon e li chiude in una sola mesh con un solo contorno. */
export class PartBag {
  constructor() {
    this.parts = [];
  }

  /** Pezzo unitario: `geometry` è scalata da (sx, sy, sz) e ruotata in ordine X, Y, Z. */
  add(geometry, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    _quaternion.setFromEuler(_euler.set(rx, ry, rz));
    const matrix = new THREE.Matrix4().compose(_position.set(x, y, z), _quaternion, _scale.set(sx, sy, sz));
    this.parts.push({ geometry, matrix, color: color instanceof THREE.Color ? color : col(color) });
  }

  /** Pezzo con orientamento libero (es. le aste tra due punti). */
  addOriented(geometry, color, x, y, z, quaternion, sx = 1, sy = 1, sz = 1) {
    const matrix = new THREE.Matrix4().compose(_position.set(x, y, z), quaternion, _scale.set(sx, sy, sz));
    this.parts.push({ geometry, matrix, color: color instanceof THREE.Color ? color : col(color) });
  }

  /** Mesh toon già pronta (senza texture): ne prende geometria, colore e trasformazione locale. */
  addMesh(mesh) {
    mesh.updateMatrix();
    this.parts.push({ geometry: mesh.geometry, matrix: mesh.matrix.clone(), color: mesh.material.color });
  }

  get size() {
    return this.parts.length;
  }

  /**
   * Chiude il sacco in una mesh (o in una per ogni colore di contorno).
   * Opzioni: outline (px, 0 = nessuno), outlineToken, castShadow, receiveShadow.
   */
  build({ widthPx = 2.4, outlineToken = '--c3d-outline', castShadow = true, receiveShadow = true } = {}) {
    const geometry = mergeGeometry(this.parts);
    this.parts.length = 0;
    const mesh = new THREE.Mesh(geometry, vertexToon());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    if (widthPx > 0) withOutline(mesh, widthPx, outlineToken);
    return mesh;
  }
}

/** Mesh con texture unica e contorno, per i pezzi fusi che portano una stampa (volto, torso). */
export function texturedMesh(geometry, map, { widthPx = 2.4, outlineToken = '--c3d-outline' } = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ map, gradientMap: gradientMap(3) }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (widthPx > 0) withOutline(mesh, widthPx, outlineToken);
  return mesh;
}

/** Sostituisce tutte le UV con un punto fisso: il pezzo prende il colore di quel texel. */
export function flatUV(geometry, u, v) {
  const g = geometry.clone();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  return g;
}
