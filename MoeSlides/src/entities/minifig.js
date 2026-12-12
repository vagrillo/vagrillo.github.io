import * as THREE from 'three';
import { gradientMap, toon, withOutline } from '../core/materials.js';
import { token } from '../core/palette.js';
import { PartBag, mergeGeometry, texturedMesh } from '../core/merge.js';

/** Personaggi come i LEGO: minifigure costruite con primitive toon e contorno.
 *  Ogni parte che si muove da sola (gamba, braccio, testa…) è UNA mesh unica con UN contorno. */
export const SKIN = '--c3d-minifig-yellow';
export const MINIFIG_HEIGHT = 4.88;   // da terra alla cima del perno, in unità-mattone

const LINE = 2.3;                    // spessore del contorno in pixel
const INK = '#1D1A16';
const MOUTH = '#5A2323';

/* ───────────────────────────── Volto ───────────────────────────── */

const FACES = {
  smile:  { brows: 'soft',   eyes: 'dot',   mouth: 'smile' },
  grin:   { brows: 'raised', eyes: 'dot',   mouth: 'grin' },
  happy:  { brows: 'none',   eyes: 'happy', mouth: 'smile' },
  focus:  { brows: 'angry',  eyes: 'dot',   mouth: 'flat' },
  wow:    { brows: 'raised', eyes: 'wide',  mouth: 'o' },
  wise:   { brows: 'soft',   eyes: 'dot',   mouth: 'smile', glasses: true },
  stern:  { brows: 'angry',  eyes: 'dot',   mouth: 'flat' },
};

function shade(hexColor, amount) {
  const n = parseInt(hexColor.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/** Texture del lato della testa (512×256). Il fronte cade a u=0.5, la cucitura dietro. */
function makeFace(styleName, beard) {
  const style = FACES[styleName] || FACES.smile;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const skin = token(SKIN);
  let blink = 0;                 // >0 mentre l'occhio è chiuso
  let nextBlink = 1 + Math.random() * 4;
  let mouthOpen = 0;
  let lastPainted = -1;

  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 512, 256);
    // Il fronte è stirato ~2x in orizzontale: si disegna in unità verticali.
    ctx.translate(256, 0);
    ctx.scale(0.49, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 7;

    if (beard) {
      ctx.fillStyle = beard;
      ctx.beginPath();
      ctx.ellipse(0, 214, 100, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
    }

    const eyeY = 112;
    const dx = 30;
    // sopracciglia
    ctx.lineWidth = 8;
    if (style.brows !== 'none') {
      const tilt = style.brows === 'angry' ? 12 : style.brows === 'raised' ? -10 : -3;
      const by = eyeY - (style.brows === 'raised' ? 32 : 24);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * (dx - 17), by + tilt);
        ctx.lineTo(s * (dx + 17), by - tilt);
        ctx.stroke();
      }
    }
    // occhi
    ctx.lineWidth = 7;
    for (const s of [-1, 1]) {
      if (style.eyes === 'happy') {
        ctx.beginPath();
        ctx.arc(s * dx, eyeY + 8, 13, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (blink > 0) {
        ctx.beginPath();
        ctx.moveTo(s * dx - 13, eyeY + 2);
        ctx.lineTo(s * dx + 13, eyeY + 2);
        ctx.stroke();
      } else {
        const r = style.eyes === 'wide' ? 12 : 9;
        ctx.beginPath();
        ctx.arc(s * dx, eyeY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s * dx + 3, eyeY - 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
    }
    // occhiali
    if (style.glasses) {
      ctx.lineWidth = 5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * dx, eyeY, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-dx + 24, eyeY - 2);
      ctx.lineTo(dx - 24, eyeY - 2);
      ctx.stroke();
    }
    // bocca
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    if (mouthOpen > 0.06) {
      ctx.fillStyle = MOUTH;
      ctx.beginPath();
      ctx.ellipse(0, 170, 24, 9 + 17 * mouthOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.mouth === 'smile') {
      ctx.beginPath();
      ctx.arc(0, 140, 40, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    } else if (style.mouth === 'grin') {
      ctx.fillStyle = MOUTH;
      ctx.beginPath();
      ctx.arc(0, 150, 40, Math.PI * 0.06, Math.PI * 0.94);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-27, 158, 54, 9);
    } else if (style.mouth === 'o') {
      ctx.beginPath();
      ctx.arc(0, 172, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-17, 172);
      ctx.lineTo(17, 172);
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  paint();

  return {
    tex,
    /** Da chiamare a ogni frame: gestisce ammiccamento e bocca quando parla. */
    update(dt, t, talking) {
      const target = talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13)) : 0;
      mouthOpen += (target - mouthOpen) * Math.min(1, dt * 22);
      nextBlink -= dt;
      if (nextBlink <= 0) {
        blink = 0.13;
        nextBlink = 1.6 + Math.random() * 4.5;
      }
      if (blink > 0) blink -= dt;
      // si ridipinge solo quando serve davvero
      const signature = `${blink > 0 ? 1 : 0}|${talking ? Math.round(mouthOpen * 6) : 0}`;
      if (signature !== lastPainted) {
        lastPainted = signature;
        paint();
      }
    },
  };
}

/* ─────────────────────────── Stampe sul torso ─────────────────────────── */

/** Atlante 512×256: stampa del fronte in alto a sinistra (256×230), poi campioni di colore. */
const ATLAS = {
  printH: 230,
  skin: [0.9375, 0.125],      // campione di pelle per il collo
  plain: [0.6875, 0.75],      // colore base per le altre facce
};
const at = (y) => 1 - y / 256;

function makeTorsoTexture(print, color, extras = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const base = token(color);
  const light = '#F5F7F9';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 256);
  ctx.lineJoin = 'round';

  const chevrons = (cx, cy, s) => {
    // due frecce sovrapposte, citazione del marchio GDG
    const tri = (x, y, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.95, y);
      ctx.lineTo(x, y + s);
      ctx.closePath();
      ctx.fill();
    };
    tri(cx - s * 0.1, cy, token('--green-500'));
    tri(cx + s * 0.75, cy, token('--yellow-500'));
  };

  switch (print) {
    case 'tee': {
      if (extras.emblem === 'brace') {
        ctx.fillStyle = token('--gold-300');
        ctx.font = '700 118px "Poppins", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('{', 128, 132);
      } else if (extras.emblem === 'chevrons') {
        chevrons(128, 128, 40);
      }
      break;
    }
    case 'shirt': {
      // colletto e bottoni
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(128, 6); ctx.lineTo(84, 0); ctx.lineTo(128, 62); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(128, 6); ctx.lineTo(172, 0); ctx.lineTo(128, 62); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = shade(base, -0.22);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(128, 62); ctx.lineTo(128, 230);
      ctx.stroke();
      if (extras.tie) {
        ctx.fillStyle = token(extras.tie);
        ctx.beginPath();
        ctx.moveTo(114, 60); ctx.lineTo(142, 60); ctx.lineTo(152, 150); ctx.lineTo(128, 196); ctx.lineTo(104, 150);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = shade(base, -0.35);
        for (const y of [92, 136, 180]) { ctx.beginPath(); ctx.arc(128, y, 5, 0, Math.PI * 2); ctx.fill(); }
      }
      break;
    }
    case 'vest': {
      const shirt = token(extras.shirt || '--white');
      ctx.fillStyle = shirt;
      ctx.fillRect(76, 0, 104, 230);
      ctx.strokeStyle = shade(base, -0.25);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(76, 230); ctx.lineTo(76, 70); ctx.lineTo(128, 8); ctx.lineTo(180, 70); ctx.lineTo(180, 230);
      ctx.stroke();
      ctx.fillStyle = shade(base, -0.4);
      for (const y of [110, 160, 205]) { ctx.beginPath(); ctx.arc(66, y, 6, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'coat': {
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 256, 230);
      ctx.strokeStyle = '#C9D3DA';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(70, 0); ctx.lineTo(118, 112); ctx.lineTo(118, 230);
      ctx.moveTo(186, 0); ctx.lineTo(138, 112); ctx.lineTo(138, 230);
      ctx.stroke();
      ctx.strokeRect(150, 150, 52, 46);
      ctx.fillStyle = token('--cyan-500');
      ctx.fillRect(196, 132, 7, 30);
      break;
    }
    case 'hoodie': {
      const dark = shade(base, -0.2);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(128, -34, 92, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.roundRect(56, 150, 144, 62, 14);
      ctx.fill();
      ctx.strokeStyle = light;
      ctx.lineWidth = 5;
      for (const x of [106, 150]) {
        ctx.beginPath();
        ctx.moveTo(x, 62); ctx.lineTo(x, 124);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, 130, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'overalls': {
      const overall = token(extras.overall || '--blue-500');
      ctx.fillStyle = overall;
      ctx.fillRect(74, 78, 108, 152);
      ctx.fillRect(78, 0, 24, 84);
      ctx.fillRect(154, 0, 24, 84);
      ctx.fillStyle = shade(overall, -0.18);
      ctx.fillRect(96, 118, 64, 44);
      ctx.fillStyle = token('--gold-300');
      for (const x of [90, 166]) { ctx.beginPath(); ctx.arc(x, 88, 7, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    default:
      break;
  }
  ctx.fillStyle = token(SKIN);
  ctx.fillRect(448, 192, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ───────────────────────────── Geometrie ───────────────────────────── */

const placed = (geometry, y) => ({ geometry, matrix: new THREE.Matrix4().makeTranslation(0, y, 0) });

/** Torso trapezoidale: più largo ai fianchi che alle spalle. UV rimappate sull'atlante. */
function torsoGeometry() {
  const g = new THREE.BoxGeometry(2.0, 1.8, 1.0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * 0.76);
      p.setZ(i, p.getZ(i) * 0.8);
    }
  }
  // 4 vertici per faccia, nell'ordine +x −x +y −y +z −z: solo +z porta la stampa
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    if (Math.floor(i / 4) === 4) uv.setXY(i, uv.getX(i) * 0.5, at(ATLAS.printH) + uv.getY(i) * (ATLAS.printH / 256));
    else uv.setXY(i, ...ATLAS.plain);
  }
  g.computeVertexNormals();
  return g;
}

function headGeometry() {
  const g = new THREE.CylinderGeometry(0.78, 0.78, 1.2, 20, 1, false, Math.PI);
  // le calotte campzionano un punto di pelle liscia (a sinistra del viso)
  const uv = g.attributes.uv;
  for (let i = (20 + 1) * 2; i < uv.count; i++) uv.setXY(i, 0.06, 0.5);
  return g;
}

const NECK = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
{
  const uv = NECK.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...ATLAS.skin);
}

const GEO = {
  body: mergeGeometry([placed(torsoGeometry(), 2.4), placed(NECK, 3.42)], { color: false, uv: true }),
  head: headGeometry(),
  hips: new THREE.BoxGeometry(2.0, 0.4, 1.0),
  leg: new THREE.BoxGeometry(0.92, 1.2, 0.82),
  foot: new THREE.BoxGeometry(0.92, 0.46, 1.05),
  stud: new THREE.CylinderGeometry(0.3, 0.3, 0.18, 12),
  upperArm: new THREE.BoxGeometry(0.74, 0.95, 0.74),
  foreArm: new THREE.BoxGeometry(0.7, 0.5, 0.74),
  hand: new THREE.CylinderGeometry(0.3, 0.3, 0.5, 12).rotateX(Math.PI / 2),
  cap: new THREE.CylinderGeometry(0.85, 0.85, 0.64, 20),
  fringe: new THREE.BoxGeometry(1.16, 0.16, 0.3),
  backHair: new THREE.BoxGeometry(1.18, 0.86, 0.32),
  bun: new THREE.SphereGeometry(0.36, 12, 10),
  brim: new THREE.CylinderGeometry(1.06, 1.06, 0.1, 20),
  crown: new THREE.CylinderGeometry(0.6, 0.64, 0.62, 20),
  visor: new THREE.BoxGeometry(1.24, 0.09, 0.74),
  dome: new THREE.SphereGeometry(0.86, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
};

const HAIR = {
  short: [[GEO.cap, 1.1], [GEO.fringe, 0.92, 0.7]],
  long: [[GEO.cap, 1.1], [GEO.fringe, 0.92, 0.7], [GEO.backHair, 0.56, -0.6]],
  bun: [[GEO.cap, 1.1], [GEO.bun, 1.62, -0.22]],
  hat: [[GEO.brim, 0.98], [GEO.crown, 1.33]],
  cap: [[GEO.cap, 1.14], [GEO.visor, 0.96, 0.98]],
  hardhat: [[GEO.brim, 0.98], [GEO.dome, 0.96]],
};

/* ───────────────────────────── Fabbrica ───────────────────────────── */

/**
 * Crea una minifigure.
 * opzioni: torso, legs (token colore), sleeves (default = torso), print ('plain' | 'tee' | 'shirt' |
 * 'vest' | 'coat' | 'hoodie' | 'overalls'), extras (emblem, tie, shirt, overall),
 * face ('smile' | 'grin' | 'happy' | 'focus' | 'wow' | 'wise' | 'stern'), beard (colore css o null),
 * hair ('short' | 'long' | 'bun' | 'hat' | 'cap' | 'hardhat' | 'bald'), hairColor (token), scale.
 */
export function createMinifig(options = {}) {
  const o = {
    torso: '--navy-700', legs: '--navy-700', sleeves: null, print: 'plain', extras: {},
    face: 'smile', beard: null, hair: 'short', hairColor: '--c3d-hair-brown', scale: 1,
    ...options,
  };
  const sleeves = o.sleeves || o.torso;

  const root = new THREE.Group();
  root.name = 'minifig';

  // ── gambe e fianchi ──
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  for (const [leg, x] of [[legL, -0.49], [legR, 0.49]]) {
    leg.position.set(x, 1.2, 0);
    const bag = new PartBag();
    bag.add(GEO.leg, o.legs, 0, -0.6, 0);
    bag.add(GEO.foot, o.legs, 0, -0.97, 0.1);
    leg.add(bag.build({ widthPx: LINE }));
    root.add(leg);
  }
  const hips = new THREE.Mesh(GEO.hips, toon(o.legs));
  hips.position.y = 1.4;
  hips.castShadow = hips.receiveShadow = true;
  withOutline(hips, LINE);
  root.add(hips);

  // ── parte superiore (torso, braccia, testa): oscilla camminando ──
  const upper = new THREE.Group();
  root.add(upper);

  const body = texturedMesh(GEO.body, makeTorsoTexture(o.print, o.torso, o.extras), { widthPx: LINE });
  upper.add(body);

  // ── braccia ──
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  for (const [arm, x, out] of [[armL, -0.92, -1], [armR, 0.92, 1]]) {
    arm.position.set(x, 3.12, 0);
    arm.rotation.set(-0.25, 0, out * 0.15);
    const bag = new PartBag();
    bag.add(GEO.upperArm, sleeves, 0, -0.47, 0);
    bag.add(GEO.foreArm, sleeves, 0, -1.2, 0.22);
    bag.add(GEO.hand, SKIN, 0, -1.28, 0.72);
    arm.add(bag.build({ widthPx: LINE }));
    upper.add(arm);
  }

  // ── testa ──
  const head = new THREE.Group();
  head.position.y = 3.5;
  upper.add(head);
  const face = makeFace(o.face, o.beard);
  const headMesh = texturedMesh(GEO.head, face.tex, { widthPx: LINE });
  headMesh.position.y = 0.6;
  // il perno sulla testa resta visibile solo se la testa è scoperta
  const stud = new THREE.Mesh(GEO.stud, toon(SKIN));
  stud.position.y = 1.29;
  stud.castShadow = true;
  stud.visible = !HAIR[o.hair];
  withOutline(stud, LINE);
  head.add(headMesh, stud);

  // ── capelli / cappelli: un unico pezzo ──
  if (HAIR[o.hair]) {
    const bag = new PartBag();
    for (const [geo, y, z = 0] of HAIR[o.hair]) bag.add(geo, o.hairColor, 0, y, z);
    head.add(bag.build({ widthPx: LINE }));
  }

  root.scale.setScalar(o.scale);

  /* ── animazione procedurale ── */
  let phase = Math.random() * Math.PI * 2;
  let blend = 0;

  /**
   * @param {number} move  0 = fermo, 1 = passo pieno
   * @param {number} look  rotazione della testa in radianti (es. verso il giocatore), lerp dolce
   */
  function animate(dt, t, { move = 0, talking = false, look = 0 } = {}) {
    phase += dt * 9.2 * move;
    blend += (move - blend) * Math.min(1, dt * 9);
    const s = Math.sin(phase);
    const k = blend;
    const idle = 1 - k;

    legL.rotation.x = s * 0.72 * k;
    legR.rotation.x = -s * 0.72 * k;
    armL.rotation.x = -0.25 - s * 0.5 * k + Math.sin(t * 1.6) * 0.03 * idle;
    armR.rotation.x = -0.25 + s * 0.5 * k + Math.cos(t * 1.4) * 0.03 * idle;
    upper.position.y = Math.abs(Math.cos(phase)) * 0.1 * k;
    body.scale.y = 1 + Math.sin(t * 2.1) * 0.008 * idle;

    head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.z = Math.sin(t * 1.3) * 0.025 * idle + s * 0.03 * k;
    face.update(dt, t, talking);
  }

  return { group: root, head, upper, arms: [armL, armR], height: MINIFIG_HEIGHT * o.scale, animate };
}
