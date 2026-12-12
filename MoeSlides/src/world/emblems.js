import * as THREE from 'three';
import { PartBag } from '../core/merge.js';

/** Sculture sulle pedane delle tappe: ogni epoca dei MoE ha la sua metafora in mattoncini.
 *  Ogni scultura è UNA mesh con UN contorno. */

const CUBE = new THREE.BoxGeometry(0.9, 0.9, 0.9);
const ROD = new THREE.CylinderGeometry(0.075, 0.075, 1, 8);
const PLATE = new THREE.BoxGeometry(1, 0.16, 1);
const RING = new THREE.TorusGeometry(1.9, 0.09, 8, 32);
const PYRAMID = new THREE.ConeGeometry(0.8, 0.9, 4);
const UP = new THREE.Vector3(0, 1, 0);
const G = ['--red-500', '--yellow-500', '--green-500', '--blue-500'];
const RAINBOW = [...G, '--cyan-400', '--gold-500', '--mint-200', '--pink-200'];

const cube = (bag, color, x, y, z, s = 1) => bag.add(CUBE, color, x, y, z, s, s, s);
const plate = (bag, color, w, d) => bag.add(PLATE, color, 0, 0.08, 0, w, 1, d);

/** Asta tra due punti: rappresenta un collegamento nel grafo. */
function rod(bag, a, b, color = '--navy-800') {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  bag.addOriented(ROD, color, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, q, 1, len, 1);
}

/* 1991: un gate che distribuisce l'input a pochi esperti */
function experts(bag) {
  plate(bag, '--navy-800', 4.2, 1.8);
  const top = new THREE.Vector3(0, 2.55, 0);
  G.slice(0, 3).forEach((color, i) => {
    const x = (i - 1) * 1.35;
    cube(bag, color, x, 0.61, 0);
    rod(bag, new THREE.Vector3(x, 1.06, 0), top, '--cyan-500');
  });
  cube(bag, '--cyan-400', 0, 3.05, 0, 1.25);
}

/* 2017: tanti esperti, solo k accesi per token */
function sparse(bag) {
  plate(bag, '--navy-800', 6.4, 1.6);
  const on = [2, 5];
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.78;
    const lit = on.includes(i);
    cube(bag, lit ? (i === 2 ? '--cyan-400' : '--gold-500') : '--c3d-stone-dark', x, lit ? 0.72 : 0.55, 0, lit ? 1.1 : 0.9);
    if (lit) rod(bag, new THREE.Vector3(x, 1.22, 0), new THREE.Vector3(0, 2.75, 0), '--cyan-500');
  }
  cube(bag, '--cyan-400', 0, 3.25, 0, 1.25);
}

/* 2020-21: la scala cresce a ogni passo */
function scale(bag) {
  let y = 0;
  [['--navy-600', 0.9], ['--cyan-400', 1.25], ['--green-500', 1.65], ['--gold-500', 2.15]].forEach(([color, s]) => {
    y += s / 2;
    cube(bag, color, 0, y, 0, s);
    y += s / 2 + 0.12;
  });
}

/* 2023: otto esperti, il router ne sceglie due */
function mixtral(bag) {
  plate(bag, '--navy-800', 5.2, 2.4);
  RAINBOW.forEach((color, i) => {
    const x = (i % 4 - 1.5) * 1.18;
    const z = (Math.floor(i / 4) - 0.5) * 1.18;
    const lit = i === 1 || i === 6;
    cube(bag, color, x, lit ? 0.78 : 0.55, z, lit ? 1.15 : 0.9);
  });
  bag.add(PYRAMID, '--gold-100', 0, 3.0, 0, 1, 1, 1, 0, Math.PI / 4, 0);
}

/* 2024: un esperto condiviso al centro, tanti piccoli esperti intorno */
function shared(bag) {
  bag.add(RING, '--navy-800', 0, 0.6, 0, 1, 1, 1, Math.PI / 2, 0, 0);
  cube(bag, '--gold-500', 0, 1.05, 0, 1.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cube(bag, '--cyan-400', Math.cos(a) * 1.9, 0.6, Math.sin(a) * 1.9, 0.8);
  }
}

/* 2025: tanti laboratori, stessa ricetta */
function crowd(bag) {
  plate(bag, '--navy-800', 3.6, 3.6);
  const heights = [0.6, 1.1, 0.8, 1.3, 0.7, 1.0, 0.9, 0.65, 1.2];
  for (let i = 0; i < 9; i++) {
    const x = (i % 3 - 1) * 1.2;
    const z = (Math.floor(i / 3) - 1) * 1.2;
    cube(bag, RAINBOW[i % RAINBOW.length], x, 0.16 + heights[i] * 0.45, z, heights[i]);
  }
}

/* 2026: enormi dentro, pochi dentro il token: solo una frazione è attiva */
function iceberg(bag) {
  cube(bag, '--navy-600', 0, 1.25, 0, 2.5);
  cube(bag, '--gold-500', 0, 1.05, 1.5, 0.9);
}

/* 2026: Qwen4-35B-A3B. 256 esperti in una griglia 16×16: per ogni token se ne accendono 8,
   più l'esperto condiviso (dorato) al centro */
function experts256(bag) {
  plate(bag, '--navy-800', 5.6, 5.6);
  const on = new Set([18, 70, 121, 147, 163, 200, 229, 244]);
  for (let i = 0; i < 256; i++) {
    const x = ((i % 16) - 7.5) * 0.31;
    const z = (Math.floor(i / 16) - 7.5) * 0.31;
    cube(bag, on.has(i) ? '--cyan-400' : '--navy-600', x, on.has(i) ? 0.42 : 0.24, z, on.has(i) ? 0.5 : 0.24);
  }
  cube(bag, '--gold-500', 0, 0.78, 0, 1.1);
}

const BUILDERS = { experts, sparse, scale, mixtral, shared, crowd, experts256 };

/** Una mesh unica, senza ombre: resta pulita e leggibile sulla pedana. */
export function createEmblem(type) {
  const bag = new PartBag();
  (BUILDERS[type] || experts)(bag);
  return bag.build({ castShadow: false, receiveShadow: false });
}
