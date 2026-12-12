import * as THREE from 'three';
import { toon } from '../core/materials.js';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const STUD = new THREE.CylinderGeometry(0.29, 0.29, 0.18, 16);

/** Generatore pseudo-casuale deterministico: il muro esce sempre uguale a ogni avvio. */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _c = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Mattoncini in stile LEGO. Si accumulano pezzi e al termine `build()` crea un
 * InstancedMesh per colore: migliaia di mattoncini costano come poche draw call.
 * Unità di misura: 1u = passo di un perno (modulo LEGO); mattone = 1.2u di altezza.
 */
export class BrickKit {
  /** `castShadow: false` per tetto e soffitto: il sole li attraversa e la sala resta luminosa. */
  constructor({ castShadow = true } = {}) {
    this.buckets = new Map();
    this.count = 0;
    this.castShadow = castShadow;
  }

  #bucket(color) {
    let b = this.buckets.get(color);
    if (!b) this.buckets.set(color, (b = { boxes: [], studs: [] }));
    return b;
  }

  /** Parallelepipedo centrato in (x, y, z). */
  box(color, x, y, z, w, h, d, rotY = 0) {
    _q.setFromAxisAngle(UP, rotY);
    _m.compose(_p.set(x, y, z), _q, _s.set(w, h, d));
    this.#bucket(color).boxes.push(_m.clone());
    this.count++;
  }

  /** Parallelepipedo con rotazione libera (radianti), per falde e elementi inclinati. */
  obox(color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    _q.setFromEuler(new THREE.Euler(rx, ry, rz));
    _m.compose(_p.set(x, y, z), _q, _s.set(w, h, d));
    this.#bucket(color).boxes.push(_m.clone());
    this.count++;
  }

  /** Perni su una griglia da 1u centrata su (x, z), appoggiati a quota y. */
  studGrid(color, x, y, z, w, d, rotY = 0) {
    _q.setFromAxisAngle(UP, rotY);
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < d; j++) {
        _c.set(i - (w - 1) / 2, 0, j - (d - 1) / 2).applyQuaternion(_q);
        _m.compose(_p.set(x + _c.x, y + 0.09, z + _c.z), _q, _s.set(1, 1, 1));
        this.#bucket(color).studs.push(_m.clone());
      }
    }
  }

  /** Mattone con base a quota y, impronta w (asse x) × d (asse z). */
  brick(color, x, y, z, w, d, { h = 1.2, studs = false, rotY = 0 } = {}) {
    this.box(color, x, y + h / 2, z, w, h, d, rotY);
    if (studs) this.studGrid(color, x, y + h, z, w, d, rotY);
  }

  /** Piastra liscia (pavimenti, tetto). */
  tile(color, x, y, z, w, d, { h = 0.4, rotY = 0 } = {}) {
    this.box(color, x, y + h / 2, z, w, h, d, rotY);
  }

  /**
   * Muro a giunti sfalsati lungo un segmento retto sui assi (x0,z0)→(x1,z1).
   * `thickness` è lo spessore, centrato sulla linea. Uno dei due estremi coincide.
   */
  wall(colorA, colorB, x0, z0, x1, z1, y0, y1, { thickness = 2, length = 4, alt = 0.2, seed = 1 } = {}) {
    const rand = rng(seed);
    const alongZ = Math.abs(x1 - x0) < 1e-6;
    const a0 = alongZ ? z0 : x0;
    const a1 = alongZ ? z1 : x1;
    const fixed = alongZ ? x0 : z0;
    const rows = Math.max(1, Math.round((y1 - y0) / 1.2));
    const rowH = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      // le file alterne partono a metà mattone; i pezzi in testa e in coda vengono tagliati
      for (let a = a0 - (r % 2) * (length / 2); a < a1 - 1e-4; a += length) {
        const s = Math.max(a, a0);
        const e = Math.min(a + length, a1);
        const mid = (s + e) / 2;
        const color = rand() < alt ? colorB : colorA;
        const y = y0 + (r + 0.5) * rowH;
        if (alongZ) this.box(color, fixed, y, mid, thickness, rowH, e - s);
        else this.box(color, mid, y, fixed, e - s, rowH, thickness);
      }
    }
  }

  /** Pavimento a scacchiera di piastre `tile`×`tile`. */
  floor(colorA, colorB, x0, z0, x1, z1, { tile = 2, y = -0.4, h = 0.4 } = {}) {
    const nx = Math.round((x1 - x0) / tile);
    const nz = Math.round((z1 - z0) / tile);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        this.tile((i + j) % 2 ? colorB : colorA,
          x0 + (i + 0.5) * tile, y, z0 + (j + 0.5) * tile, tile, tile, { h });
      }
    }
  }

  /** Chiude il kit in un gruppo di mesh instanziate. */
  build({ receiveShadow = true } = {}) {
    const { castShadow } = this;
    const group = new THREE.Group();
    group.name = 'bricks';
    for (const [color, b] of this.buckets) {
      if (b.boxes.length) {
        const mesh = new THREE.InstancedMesh(UNIT_BOX, toon(color), b.boxes.length);
        b.boxes.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        group.add(mesh);
      }
      if (b.studs.length) {
        const mesh = new THREE.InstancedMesh(STUD, toon(color), b.studs.length);
        b.studs.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        group.add(mesh);
      }
    }
    this.buckets.clear();
    return group;
  }
}
