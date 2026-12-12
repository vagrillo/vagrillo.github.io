import * as THREE from 'three';
import { token, col } from '../core/palette.js';
import { canvasTexture, chip, fitFont, panel, roundRect } from '../core/text3d.js';
import { PartBag } from '../core/merge.js';
import { createMinifig } from '../entities/minifig.js';
import { ROOMS } from '../content/chapters.js';

const HALF_PI = Math.PI / 2;
const T = token;

/* ───────────────────────── Misure Sala 2 ─────────────────────────
 * La "fabbrica dei token": un nastro trasportatore attraversa la sala e i
 * componenti del transformer denso sono macchine in fila lungo il percorso.
 * Le stazioni vivono sul lato est (x = 4), il nastro scorre a ovest (x = -9).
 * x: -14 (muro ovest) … +14 (muro est)   z: -44 (ingresso) … +30 (uscita verso Sala 3)
 * La tasca d'ingresso è lunga come quella della Sala 1: serve spazio alla camera
 * di terza persona (braccio ~16 unità) fin dal primo fotogramma.
 */
export const HALL2 = { x0: -14, x1: 14, z0: -44, z1: 30, h: 18 };

const SAND = '--c3d-sand';
const SAND_D = '--c3d-sand-dark';
const WARM = '--c3d-outline-warm';

const SPAWN2 = new THREE.Vector3(-1.5, 0, -28);
const STATION_X = 4;
const CONVEYOR_X = -9;
/** Posizione z della stazione i, distribuita su N stazioni lungo il corridoio. */
const stationZ = (i, n) => -20 + i * (34 / Math.max(n - 1, 1));

/* ───────────────────────── Disegni dei pannelli ───────────────────────── */

/** Scheda della stazione: nome grande, categoria, titolo, una battuta. Layout 1024×666. */
function drawComponentBoard(comp) {
  return (ctx, w) => {
    const s = w / 1024;
    ctx.scale(s, s);
    const W = 1024;
    ctx.fillStyle = T('--navy-800');
    ctx.fillRect(0, 0, W, 666);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T('--gold-100');
    fitFont(ctx, comp.id, 800, 'Poppins', comp.id.length > 9 ? 120 : 160, 900);
    ctx.fillText(comp.id, 64, 180);

    ctx.font = '700 30px Poppins';
    const label = comp.category.toUpperCase();
    const cw = ctx.measureText(label).width + 44;
    chip(ctx, W - 64 - cw, 56, label, { bg: T(comp.accent), fg: T('--navy-900'), size: 30, weight: 700 });

    ctx.fillStyle = '#FFFFFF';
    comp.title.forEach((line, i) => {
      fitFont(ctx, line, 700, 'Poppins', 72, W - 128);
      ctx.fillText(line, 64, 320 + i * 88);
    });

    ctx.fillStyle = T('--navy-500');
    ctx.fillRect(64, 450, W - 128, 4);
    ctx.fillStyle = T('--on-navy-2');
    fitFont(ctx, comp.by, 600, '"Open Sans"', 36, W - 128);
    ctx.fillText(comp.by, 64, 520);
    ctx.fillStyle = T('--cyan-300');
    fitFont(ctx, comp.hook, 400, '"Open Sans"', 36, W - 128);
    ctx.fillText(comp.hook, 64, 586);
  };
}

function drawBanner(side) {
  return (ctx, w) => {
    const s = w / 1536;
    ctx.scale(s, s);
    ctx.fillStyle = T('--navy-800');
    ctx.fillRect(0, 0, 1536, 384);
    ctx.fillStyle = T('--gold-400');
    ctx.fillRect(0, 0, 1536, 14);
    ctx.textBaseline = 'alphabetic';
    if (side === 'front') {
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 110px Poppins';
      ctx.fillText('SALA 2', 64, 220);
      ctx.fillStyle = T('--navy-500');
      ctx.fillRect(560, 88, 4, 208);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, 'IL TRANSFORMER DENSO', 700, 'Poppins', 96, 900);
      ctx.fillText('IL TRANSFORMER DENSO', 624, 170);
      fitFont(ctx, 'COME FUNZIONA, STRATO PER STRATO', 700, 'Poppins', 84, 900);
      ctx.fillText('COME FUNZIONA, STRATO PER STRATO', 624, 290);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 170px Poppins';
      ctx.fillText('ATTENZIONE → FFN', 768, 220);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = '600 48px "Open Sans"';
      ctx.fillText('ogni layer elabora tutti i token, in serie', 768, 300);
      ctx.textAlign = 'left';
    }
  };
}

function drawNotice() {
  return (ctx, w) => {
    const s = w / 1024;
    ctx.scale(s, s);
    ctx.fillStyle = T('--gold-400');
    ctx.fillRect(0, 0, 1024, 290);
    ctx.fillStyle = T('--navy-900');
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 100px Poppins';
    ctx.fillText('SALA 3', 64, 130);
    ctx.font = '600 54px "Open Sans"';
    ctx.fillText('in costruzione: il MoE in piano', 64, 220);
  };
}

/* ───────────────────────── Moduli 3D delle stazioni ─────────────────────────
 * Ogni modulo: pezzetti fusi in una mesh (PartBag.build) + pezzi extra (pannelli).
 * Le sculture illustrano il componente in stile mattoncini. */

function moduleEmbedding(bag, extras) {
  // la matrice di embedding: una griglia di cubetti, alcune righe "in lettura"
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
      const lit = r === 2 && (c === 1 || c === 4 || c === 7);
      bag.add(new THREE.BoxGeometry(0.42, 0.42, 0.42), lit ? '--cyan-400' : '--navy-600',
        (c - 4) * 0.5, 3.5 + r * 0.5, 0);
    }
  }
  // frecce di lookup verso la riga accesa
  for (const c of [1, 4, 7]) {
    bag.add(new THREE.BoxGeometry(0.16, 0.9, 0.16), '--gold-500', (c - 4) * 0.5, 3.1, 0.6);
  }
  const label = makeLabel('token → vettore', '--cyan-400');
  label.position.set(0, 6.6, 0);
  extras.push(label);
}

function moduleLayerNorm(bag, extras) {
  // media e deviazione che si riequilibrano: bilancia con due piatti
  bag.add(new THREE.CylinderGeometry(0.14, 0.14, 3, 8), '--navy-700', 0, 4.6, 0);
  bag.add(new THREE.BoxGeometry(2.6, 0.24, 0.8), '--gold-500', 0, 6, 0);
  bag.add(new THREE.SphereGeometry(0.62, 16, 12), '--gold-300', -1.2, 6.9, 0);
  bag.add(new THREE.SphereGeometry(0.62, 16, 12), '--gold-500', 1.2, 5.1, 0);
  bag.add(new THREE.BoxGeometry(1.6, 0.3, 1.1), '--navy-700', 0, 3.2, 0);
  const label = makeLabel('γ · β', '--gold-500');
  label.position.set(0, 7.6, 0);
  extras.push(label);
}

export function moduleAttention(bag, extras) {
  // il cuore: un tamburo con 8 "teste" che puntano in direzioni diverse
  bag.add(new THREE.CylinderGeometry(1.9, 1.9, 1.7, 24), '--navy-700', 0, 4.4, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lx = Math.cos(a) * 2.9;
    const lz = Math.sin(a) * 2.9;
    bag.add(new THREE.CylinderGeometry(0.52, 0.7, 0.4, 12), i % 2 ? '--cyan-400' : '--gold-500',
      lx, 5.4, lz, 1, 1, 1, -0.4, 0, 0);
    const dir = new THREE.Vector3(-lx, 0.4, -lz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    bag.addOriented(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), '--cyan-500', lx, 5.4, lz, q, 1, 1, 1);
  }
  // proiettori Q, K, V in cima
  const QKV = [['Q', '--red-500', -0.9], ['K', '--gold-500', 0], ['V', '--green-500', 0.9]];
  for (const [name, color, angle] of QKV) {
    bag.add(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 10), color, Math.sin(angle) * 1.7, 6.2, Math.cos(angle) * 1.7, 1, 1, 1, 0.2, 0, 0);
    const label = makeLabel(name, color, 0.9);
    label.position.set(Math.sin(angle) * 1.7, 7.2, Math.cos(angle) * 1.7);
    label.rotation.y = -angle;
    extras.push(label);
  }
}

function moduleResidual(bag, extras) {
  // l'autostrada: una tubazione che scavalca la "macchina" e rientra, col segno +
  bag.addOriented(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), '--gold-500',
    -1.4, 5.2, 0, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)), 1, 1, 1);
  bag.addOriented(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 8), '--gold-500',
    0, 6.6, 0, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)), 1, 1, 1);
  bag.addOriented(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), '--gold-500',
    1.4, 5.2, 0, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)), 1, 1, 1);
  // la macchina sotto (attention o ffn, stilizzata)
  bag.add(new THREE.BoxGeometry(1.6, 1.6, 1.6), '--navy-700', 0, 3.8, 0);
  // segno +
  bag.add(new THREE.BoxGeometry(1.1, 0.26, 0.26), '--gold-100', 1.4, 4.2, 0);
  bag.add(new THREE.BoxGeometry(0.26, 1.1, 0.26), '--gold-100', 1.4, 4.2, 0);
  const label = makeLabel('x + F(LN(x))', '--gold-300');
  label.position.set(0, 7.6, 0);
  extras.push(label);
}

function moduleFFN(bag, extras) {
  // espansione → non-linearità → proiezione: due blocchi e una curva GeLU
  bag.add(new THREE.BoxGeometry(1.9, 1.9, 1.6), '--navy-600', -1.9, 4, 0);
  bag.add(new THREE.BoxGeometry(1.9, 1.9, 1.6), '--gold-500', 1.9, 4, 0);
  bag.add(new THREE.TorusGeometry(0.85, 0.3, 10, 28), '--cyan-400', 0, 5.4, 0, 1, 1, 1, HALF_PI, 0, 0);
  // frecce di flusso
  for (const x of [-0.9, 0.9]) {
    bag.addOriented(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), '--cyan-500',
      x, 4.4, 0, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)), 1, 1, 1);
  }
  const label = makeLabel('4× d_model', '--mint-200');
  label.position.set(0, 6.9, 0);
  extras.push(label);
}

function moduleStack(bag, extras) {
  // la torre di layer: piani che si impilano, quello in cima "acceso"
  for (let k = 0; k < 6; k++) {
    const top = k === 5;
    bag.add(new THREE.BoxGeometry(2.6 - k * 0.18, 0.4, 1.6 - k * 0.12),
      top ? '--cyan-400' : '--navy-700', 0, 3.7 + k * 0.62, 0);
  }
  const label = makeLabel('× N layer', '--pink-200');
  label.position.set(0, 7.8, 0);
  extras.push(label);
}

const MODULES = {
  EMBEDDING: moduleEmbedding,
  LAYERNORM: moduleLayerNorm,
  ATTENTION: moduleAttention,
  RESIDUAL1: moduleResidual,
  FFN: moduleFFN,
  RESIDUAL2: moduleResidual,
  STACK: moduleStack,
};

/** Etichetta su pannello piccolo (usata dentro i moduli). */
function makeLabel(text, colorToken, w = 2.2) {
  return panel({
    w, h: 0.62, radius: 0.18, depth: 0.1, px: 96, outline: 0, frame: '--navy-900',
    draw: (ctx, cw, ch) => {
      ctx.fillStyle = T('--navy-900');
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = T(colorToken);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFont(ctx, text, 700, 'Poppins', ch * 0.44, cw * 0.9);
      ctx.fillText(text, cw / 2, ch / 2 + ch * 0.03);
    },
  });
}

/* ───────────────────────── Personaggi della sala ───────────────────────── */

const NPCS = {
  EMBEDDING: {
    name: "L'Indicizzatore",
    line: 'Ogni token prende il suo vettore e il suo posto in fila.',
    torso: '--cyan-700', legs: '--navy-800', print: 'tee', extras: { emblem: 'brace' },
    face: 'smile', hair: 'cap', hairColor: '--red-500',
  },
  LAYERNORM: {
    name: 'La Bilancia',
    line: 'Media a zero, varianza a uno: il treno resta in carreggiata.',
    torso: '--gold-500', legs: '--navy-800', print: 'vest', extras: { shirt: '--white' },
    face: 'wise', hair: 'bun', hairColor: '--c3d-hair-grey',
  },
  ATTENTION: {
    name: "L'Osservatore",
    line: 'Ogni token guarda tutti gli altri. 32 teste, 32 punti di vista.',
    torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--red-500' },
    face: 'focus', hair: 'short', hairColor: '--c3d-hair-black',
  },
  RESIDUAL1: {
    name: 'Il Ponte',
    line: 'Ciò che entra esce, più ciò che hai imparato.',
    torso: '--gold-500', legs: '--navy-800', print: 'shirt', extras: { tie: '--cyan-500' },
    face: 'smile', hair: 'short', hairColor: '--c3d-hair-brown',
  },
  FFN: {
    name: 'Il Forno',
    line: 'Espansione 4×, GeLU, proiezione: qui ogni token cuoce da solo.',
    torso: '--green-500', legs: '--navy-800', print: 'hoodie',
    face: 'happy', hair: 'long', hairColor: '--c3d-hair-brown',
  },
  RESIDUAL2: {
    name: 'Il Varco',
    line: 'Hai guardato, hai pensato: pronto per il layer successivo.',
    torso: '--gold-500', legs: '--c3d-sand-dark', print: 'overalls', extras: { overall: '--blue-500' },
    face: 'smile', hair: 'hardhat', hairColor: '--yellow-500',
  },
  STACK: {
    name: "L'Architetto",
    line: 'Impilati in serie, i layer diventano una torre. In cima: la risposta.',
    torso: '--red-500', legs: '--navy-900', print: 'coat',
    face: 'stern', hair: 'short', hairColor: '--c3d-hair-black',
  },
};

/* ───────────────────────── Struttura della sala ───────────────────────── */

function buildHall2(kit, flat, group) {
  const { x0, x1, z0, z1, h } = HALL2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;

  kit.floor('--c3d-floor-a', '--c3d-floor-b', x0 - 2, z0 - 2, x1 + 2, z1 + 2, { tile: 2, y: -0.4 });

  // pareti lunghe con finestre alte
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? x0 - 1 : x1 + 1;
    kit.wall(SAND, SAND_D, x, z0 - 2, x, z1 + 2, 0, h, { thickness: 2, seed: 20 + sign });
    for (let z = z0 + 5; z <= z1 - 5; z += 9) {
      kit.box('--navy-800', x + sign * 0.1, h * 0.62, z, 0.3, 4.2, 1.4);
      kit.brick('--gold-500', x + sign * 0.1, h * 0.62 + 2.6, z, 0.6, 1.8, { h: 0.4 });
    }
  }
  // pareti corte con la porta
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? z0 - 1 : z1 + 1;
    const inner = -sign * 0.1;
    kit.wall(SAND, SAND_D, x0, z, -5, z, 0, h, { thickness: 2, seed: 22 + sign });
    kit.wall(SAND, SAND_D, 5, z, x1, z, 0, h, { thickness: 2, seed: 24 + sign });
    kit.wall(SAND, SAND_D, -5, z, 5, z, 10, h, { thickness: 2, seed: 26 + sign });
    kit.brick('--gold-500', 0, 10, z, 11, 2.6, { h: 0.6 });
    kit.box('--navy-900', 0, 5, z, 10, 10, 0.6);
    kit.box('--navy-700', 0, 5, z + inner, 0.22, 10, 0.7);
    for (const x of [-1.6, 1.6]) {
      kit.brick('--gold-500', x, 4.8, z + inner * 4, 0.4, 0.4, { h: 0.4 });
    }
  }

  // nastro trasportatore ovest: il percorso dei token
  const conv = new PartBag();
  const cLen = len - 6;
  conv.add(new THREE.BoxGeometry(4.4, 0.5, cLen), '--c3d-stone', CONVEYOR_X, 0.5, zc);
  for (let z = z0 + 5; z <= z1 - 5; z += 1.6) {
    conv.add(new THREE.CylinderGeometry(0.22, 0.22, 4.8, 8), '--c3d-wood-dark',
      CONVEYOR_X, 0.85, z, 1, 1, 1, HALF_PI, 0, 0);
  }
  for (const s of [-1, 1]) {
    conv.add(new THREE.BoxGeometry(0.5, 1.1, cLen), '--c3d-stone-dark', CONVEYOR_X + s * 2.45, 0.55, zc);
  }
  group.add(conv.build({ outlineToken: WARM }));

  // trave e soffitto (no shadow: la luce entra)
  flat.box('--c3d-roof-dark', 0, h + 0.8, zc, 32, 1.6, len + 4);
  const slope = Math.atan2(5.2, 16);
  flat.obox('--c3d-roof', -8, 21.2, zc, 17.6, 1.2, len + 4, 0, 0, slope);
  flat.obox('--c3d-roof', 8, 21.2, zc, 17.6, 1.2, len + 4, 0, 0, -slope);
  flat.box('--c3d-roof-dark', 0, 24, zc, 2.6, 0.8, len + 4.4);
  for (let i = 0; i < 5; i++) {
    const width = 32 * (1 - (i + 0.5) / 5);
    for (const sign of [-1, 1]) flat.box(SAND, 0, h + 1.6 + 0.96 * (i + 0.5), sign < 0 ? z0 + 1 : z1 - 1, width, 0.96, 2);
  }
  for (let z = z0 + 3; z <= z1 - 3; z += 4.4) flat.box('--c3d-wood', 0, 17.6, z, 31, 1.2, 1.2);
}

/** Ghirlanda di bandierine (una mesh per fila, colori per vertice). */
function bunting(z, colors, y0, sag, x0, x1) {
  const pos = [];
  const colAttr = [];
  const N = 16;
  const c = new THREE.Color();
  const yAt = (t) => y0 - sag * t * (1 - t);
  const xAt = (t) => x0 + (x1 - x0) * t;
  for (let i = 0; i < N; i++) {
    c.set(T(colors[i % colors.length]));
    const tri = [
      [xAt((i + 0.08) / N), yAt((i + 0.08) / N)], [xAt((i + 0.92) / N), yAt((i + 0.92) / N)], [xAt((i + 0.5) / N), yAt((i + 0.5) / N) - 1.1],
    ];
    for (const [x, y] of tri) {
      pos.push(x, y, z);
      colAttr.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colAttr, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const ropePts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    ropePts.push(xAt(t), yAt(t) + 0.05, z);
  }
  const rope = new THREE.Line(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ropePts, 3)),
    new THREE.LineBasicMaterial({ color: col('--navy-900') }),
  );
  return new THREE.Group().add(mesh, rope);
}

/* ───────────────────────── Costruzione della sala ───────────────────────── */

/** Contenuti delle stazioni: dalla Sala 2 di chapters.js (unica fonte del testo). */
export function buildRoom2(kit, flat, group, data = ROOMS[1]) {
  buildHall2(kit, flat, group);

  const FLAGS = ['--red-500', '--yellow-500', '--green-500', '--blue-500', '--cyan-400'];
  for (const z of [-24, -12, 0, 12, 24]) group.add(bunting(z, FLAGS, 14.6, 6.2, -12, 12));

  // striscione d'ingresso, leggibile entrando
  const BANNER = { w: 16, h: 4.2, radius: 0.5, px: 104, outline: 0 };
  const bf = panel({ ...BANNER, draw: drawBanner('front') });
  bf.position.set(0, 12.5, HALL2.z0 + 7);
  bf.rotation.y = Math.PI;
  const bb = panel({ ...BANNER, draw: drawBanner('back') });
  bb.position.set(0, 12.5, HALL2.z0 + 7.6);
  group.add(bf, bb);

  // uscita: cantiere della Sala 3
  const notice = panel({ w: 9, h: 2.5, radius: 0.4, px: 96, outline: 0, draw: drawNotice() });
  notice.position.set(0, 12.5, HALL2.z1 + 1.6);
  notice.rotation.y = Math.PI;
  group.add(notice);
  for (const x of [-3, 3]) {
    kit.box('--navy-800', x, 1.6, HALL2.z1 - 2.6, 0.5, 3.2, 1.6);
    kit.box(x > 0 ? '--yellow-500' : '--navy-900', x, 3.3, HALL2.z1 - 2.6, 0.8, 0.6, 1.9);
  }

  // token sul nastro: cubi luminosi che scorrono verso l'uscita
  const tokenGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  const tokenMats = ['--cyan-400', '--gold-500', '--green-500'].map((c) =>
    new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false }));
  const tokens = [];
  for (let i = 0; i < 16; i++) {
    const t = new THREE.Mesh(tokenGeo, tokenMats[i % 3]);
    t.position.set(CONVEYOR_X + (i % 3 - 1) * 1.1, 1.15, HALL2.z0 + 4 + (i / 16) * (HALL2.z1 - HALL2.z0 - 8));
    group.add(t);
    tokens.push(t);
  }

  // stazioni (contenuti da chapters.js, sculture da MODULES, voci da NPCS)
  const stations = data.stations.map((st, i) => {
    const z = stationZ(i, data.stations.length);
    const x = STATION_X;

    // pedana
    const ped = new PartBag();
    ped.add(new THREE.BoxGeometry(3.4, 3.4, 3.4), '--c3d-stone', 0, 0, 0, 1, 1, 1, 0, 0, 0);
    ped.add(new THREE.BoxGeometry(2.4, 2.4, 2.4), '--c3d-sand-light', 0, 0.6, 0, 1, 1, 1, 0, 0, 0);
    ped.add(new THREE.BoxGeometry(3.2, 3.2, 3.2), '--c3d-stone', 0, 2.9, 0, 1, 1, 1, 0, 0, 0);
    const pedestal = ped.build({ outlineToken: WARM });
    pedestal.position.set(x, 0, z);
    group.add(pedestal);

    // modulo 3D del componente: pezzetti fusi + etichette extra
    const bag = new PartBag();
    const extras = [];
    (MODULES[st.id] || moduleEmbedding)(bag, extras);
    const moduleMesh = bag.build({ outlineToken: WARM, castShadow: false, receiveShadow: false });
    const module = new THREE.Group();
    module.add(moduleMesh);
    for (const e of extras) module.add(e);
    module.position.set(x, 0, z);
    module.rotation.y = -HALF_PI;          // guarda il corridoio (verso ovest)
    group.add(module);

    // scheda sopra la stazione, rivolta verso il corridoio
    const board = panel({ w: 7.2, h: 4.7, px: 128, outline: 0, draw: drawComponentBoard(st) });
    board.position.set(x, 8.6, z);
    board.rotation.y = -HALF_PI;
    group.add(board);

    // anello di interazione
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.7, 44).rotateX(-HALF_PI),
      new THREE.MeshBasicMaterial({ color: col('--cyan-400'), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }),
    );
    ring.position.set(x, 0.09, z);
    ring.visible = false;
    group.add(ring);

    // personaggio della stazione
    const npcData = { ...NPCS[st.id], line: NPCS[st.id].line };
    const npc = createMinifig(npcData);
    const npcPos = new THREE.Vector3(x - 2.6, 0, z + 2.9);
    const npcYaw = HALF_PI + 0.3;          // guarda verso il corridoio
    npc.group.position.copy(npcPos);
    npc.group.rotation.y = npcYaw;
    group.add(npc.group);

    return {
      index: i, data: { ...st, npc: npcData }, module, ring, npc, npcPos, npcYaw, talking: false,
      position: new THREE.Vector3(x, 0, z),
      anchor: new THREE.Vector3(x, 7.4, z),
    };
  });

  // guida all'ingresso
  const guidePos = new THREE.Vector3(-4.5, 0, -26.5);
  const guideYaw = Math.atan2(SPAWN2.x - guidePos.x, SPAWN2.z - guidePos.z);
  const guide = createMinifig(data.guide);
  guide.group.position.copy(guidePos);
  guide.group.rotation.y = guideYaw;
  group.add(guide.group);

  return {
    group,
    data,
    stations,
    tokens,
    guide: { fig: guide, name: "L'Ingegnere", position: guidePos, yaw: guideYaw, talking: false, lines: data.intro },
    spawn: SPAWN2.clone(),
    spawnHeading: 0,
    exit: { position: new THREE.Vector3(0, 0, HALL2.z1 - 3), radius: 6, label: 'Sala 3' },
    bounds: { minX: -13.2, maxX: 13.2, minZ: HALL2.z0 + 0.8, maxZ: HALL2.z1 - 0.8 },
    cameraBounds: { minX: -13, maxX: 13, minY: 2, maxY: 15.5, minZ: HALL2.z0 + 1, maxZ: HALL2.z1 - 1 },
    colliders: [
      ...stations.map((s) => ({ minX: STATION_X - 2, maxX: STATION_X + 2, minZ: s.position.z - 2, maxZ: s.position.z + 2 })),
      ...stations.map((s) => ({ minX: s.npcPos.x - 0.8, maxX: s.npcPos.x + 0.8, minZ: s.npcPos.z - 0.8, maxZ: s.npcPos.z + 0.8 })),
      { minX: guidePos.x - 0.8, maxX: guidePos.x + 0.8, minZ: guidePos.z - 0.8, maxZ: guidePos.z + 0.8 },
      { minX: -4.6, maxX: 4.6, minZ: HALL2.z1 - 4, maxZ: HALL2.z1 - 1.6 },   // transenne d'uscita
    ],
    /** @param playerPos i limiti/collisioni sono nello spazio locale della sala */
    update(dt, t, playerPos) {
      // i token scorrono sul nastro
      for (const tok of tokens) {
        tok.position.z += dt * 4.5;
        tok.position.y = 1.15 + Math.sin(t * 2.4 + tok.position.z * 0.4) * 0.1;
        tok.rotation.y += dt * 1.6;
        if (tok.position.z > HALL2.z1 - 2) tok.position.z = HALL2.z0 + 3;
      }
      for (const s of stations) {
        if (s.module) {
          s.module.rotation.y = -HALF_PI + Math.sin(t * 0.7 + s.index) * 0.12;
        }
        if (s.ring.visible) {
          const k = 1 + Math.sin(t * 4.2) * 0.06;
          s.ring.scale.set(k, 1, k);
          s.ring.material.opacity = 0.65 + Math.sin(t * 4.2) * 0.2;
        }
        faceNearby(s.npc, s.npcPos, s.npcYaw, playerPos, dt);
        s.npc.animate(dt, t, { talking: s.talking });
      }
      faceNearby(guide, guidePos, guideYaw, playerPos, dt);
      guide.animate(dt, t, { talking: guide.talking });
    },
  };
}

/** L'NPC si gira verso il giocatore quando è vicino, poi torna nella sua posa. */
function faceNearby(fig, origin, restYaw, playerPos, dt, range = 9) {
  const dx = playerPos.x - origin.x;
  const dz = playerPos.z - origin.z;
  const target = dx * dx + dz * dz < range * range ? Math.atan2(dx, dz) : restYaw;
  fig.group.rotation.y += shortAngle(target - fig.group.rotation.y) * Math.min(1, dt * 4.5);
}

function shortAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
