import * as THREE from 'three';
import { createMinifig } from '../entities/minifig.js';

/** Costruzioni di scena fuori dalla sala: citano l'illustrazione del volantino (il porto di Messina).
 *  Ogni monumento è UNA mesh: i pezzi finiscono in un PartBag fornito dal chiamante. */

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const OCT = new THREE.CylinderGeometry(1, 1, 1, 8);
const CONE = new THREE.ConeGeometry(1, 1, 12);
const SPHERE = new THREE.SphereGeometry(1, 12, 9);
const DOME = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const TORUS = new THREE.TorusGeometry(1, 0.13, 10, 28);
const HALF = Math.PI / 2;
const EIGHTH = Math.PI / 8;

/** Albero LEGO: tronco a cilindro e chioma a tre grappoli. */
export function addTree(bag, x, y, z, s = 1, leaf = '--c3d-leaf') {
  bag.add(CYL, '--c3d-wood-dark', x, y + 2.4 * s, z, 0.85 * s, 4.8 * s, 0.85 * s);
  bag.add(SPHERE, leaf, x, y + 6.6 * s, z, 3.1 * s, 2.7 * s, 3.1 * s);
  bag.add(SPHERE, '--c3d-leaf-light', x + 1.5 * s, y + 8.2 * s, z + 0.5 * s, 2.2 * s, 1.9 * s, 2.2 * s);
  bag.add(SPHERE, leaf, x - 1.3 * s, y + 8.6 * s, z - 0.7 * s, 2 * s, 1.8 * s, 2 * s);
  bag.add(SPHERE, '--c3d-leaf-light', x + 0.1 * s, y + 9.9 * s, z - 0.2 * s, 1.5 * s, 1.4 * s, 1.5 * s);
}

/** La Madonnina del Porto: forte basso, torre affusolata a otto facce, statua dorata col braccio alzato. */
export function addLighthouse(kit, bag, group, x, z) {
  kit.brick('--c3d-stone', x, -3.2, z, 28, 28, { h: 5.4 });
  kit.brick('--c3d-stone-dark', x, 2.2, z, 21, 21, { h: 2.4, studs: true });
  kit.brick('--c3d-sand-dark', x, 4.6, z, 12, 12, { h: 2.4 });

  // torre ruotata di 1/16 di giro: una faccia piatta guarda il mare (-X)
  bag.add(new THREE.CylinderGeometry(2.9, 4.4, 27, 8), '--c3d-sand-light', x, 20.5, z, 1, 1, 1, 0, EIGHTH, 0);
  bag.add(OCT, '--c3d-stone-dark', x, 8.2, z, 4.9, 3.2, 4.9, 0, EIGHTH, 0);
  bag.add(OCT, '--c3d-stone', x, 22, z, 3.9, 1.1, 3.9, 0, EIGHTH, 0);
  bag.add(OCT, '--c3d-stone', x, 34.6, z, 4.3, 1.2, 4.3, 0, EIGHTH, 0);
  bag.add(OCT, '--c3d-sand-light', x, 36.6, z, 2.5, 2.8, 2.5, 0, EIGHTH, 0);
  bag.add(OCT, '--c3d-gold', x, 38.4, z, 3.2, 0.8, 3.2, 0, EIGHTH, 0);
  bag.add(CONE, '--c3d-gold', x, 40.6, z, 2.7, 3.6, 2.7);

  // finestre sulla faccia verso il mare (raggio della torre a quota y: 2.9 → 4.4)
  for (const y of [13, 21, 28]) {
    const apothem = 0.924 * (2.9 + 1.5 * ((34 - y) / 27));
    bag.add(BOX, '--navy-900', x - apothem, y, z, 0.5, 1.9, 1.0);
  }

  // statua: una minifigure tutta d'oro con il braccio destro alzato
  const statue = createMinifig({ torso: '--c3d-gold', legs: '--c3d-gold', hair: 'bun', hairColor: '--c3d-gold' });
  statue.group.position.set(x, 42.3, z);
  statue.group.rotation.y = -HALF - 0.3;
  statue.group.scale.setScalar(1.25);
  statue.arms[1].rotation.set(-2.8, 0, 0.35);
  group.add(statue.group);
}

/** Il Duomo semplificato: campanile con orologio e cupola, due torri laterali. La facciata guarda -X. */
export function addChurch(kit, bag, x, z) {
  const cx = x + 6;
  kit.brick('--c3d-sand', cx, -0.4, z, 22, 30, { h: 16.4 });
  kit.box('--c3d-stone-dark', cx, 16.7, z, 23.4, 1.8, 31.4);
  kit.obox('--c3d-roof', cx - 5.3, 21.3, z, 13.2, 1.2, 30.4, 0, 0, -0.42);
  kit.obox('--c3d-roof', cx + 5.3, 21.3, z, 13.2, 1.2, 30.4, 0, 0, 0.42);
  kit.box('--c3d-roof-dark', cx, 23.8, z, 1.6, 1.0, 30.8);

  // campanile
  const tx = x + 3.5;
  kit.brick('--c3d-sand-light', tx, -0.4, z, 9, 9, { h: 40.4 });
  kit.box('--c3d-stone-dark', tx, 35.6, z, 9.8, 1.2, 9.8);
  kit.box('--navy-900', tx - 4.55, 31.6, z, 0.4, 5.2, 2.6);   // bifora
  kit.box('--navy-900', tx - 4.6, 3.6, z, 0.4, 8, 3.4);        // portale
  kit.box('--navy-900', tx - 4.55, 22.6, z, 0.4, 1.6, 2.6);
  bag.add(OCT, '--c3d-sand-light', tx, 39.2, z, 4.3, 6, 4.3, 0, EIGHTH, 0);
  bag.add(DOME, '--gold-500', tx, 42.2, z, 4.9, 4.2, 4.9);
  bag.add(CYL, '--c3d-sand-light', tx, 46.9, z, 1.0, 2.4, 1.0);
  bag.add(CONE, '--c3d-gold', tx, 49.6, z, 1.5, 3.2, 1.5);

  // orologio sul lato del mare: quadrante bianco, cornice navy, due lancette
  const ox = tx - 4.95;
  const oy = 28.6;
  bag.add(CYL, '--white', ox, oy, z, 2.6, 0.5, 2.6, 0, 0, HALF);
  bag.add(TORUS, '--navy-800', ox, oy, z, 2.6, 2.6, 2.6, 0, HALF, 0);
  for (const [len, ang] of [[1.6, 0.35], [2.1, 2.2]]) {
    bag.add(BOX, '--navy-800', ox - 0.3, oy + Math.cos(ang) * len * 0.5, z + Math.sin(ang) * len * 0.5, 0.22, len, 0.26, ang, 0, 0);
  }

  // torri laterali con cupola
  for (const s of [-1, 1]) {
    const tz = z + s * 11.5;
    const sx = x + 1.5;
    kit.brick('--c3d-sand', sx, -0.4, tz, 7, 7, { h: 27.4 });
    kit.box('--c3d-stone-dark', sx, 27.6, tz, 7.8, 1.2, 7.8);
    kit.box('--navy-900', sx - 3.55, 20.6, tz, 0.4, 3.6, 1.8);
    bag.add(OCT, '--c3d-sand', sx, 29.8, tz, 3.4, 3.2, 3.4, 0, EIGHTH, 0);
    bag.add(DOME, '--gold-500', sx, 31.4, tz, 3.9, 3.4, 3.9);
    bag.add(CONE, '--c3d-gold', sx, 35.6, tz, 0.9, 2.0, 0.9);
  }

  // rosone sulla navata
  bag.add(CYL, '--cyan-400', x - 5.25, 11.6, z, 2.0, 0.4, 2.0, 0, 0, HALF);
}
