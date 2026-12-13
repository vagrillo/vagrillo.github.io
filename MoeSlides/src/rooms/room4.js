import * as THREE from 'three';
import { toon } from '../core/materials.js';
import { token, col } from '../core/palette.js';
import { canvasTexture, chip, fitFont, panel } from '../core/text3d.js';
import { PartBag } from '../core/merge.js';
import { createMinifig } from '../entities/minifig.js';
import { ROOMS } from '../content/chapters.js';

const HALF_PI = Math.PI / 2;
const toonOf = (c) => toon(c);
const PI = Math.PI;
const T = token;

/* ───────────────────────── Misure Sala 4 ─────────────────────────
 * L'aula universitaria: il token entra, l'usciere lo consegna al robottino
 * attention (che ordina i 256 esperti), il professore chiama alla lavagna
 * lo static expert e i primi 8 della lista. I posti della classe sono gli
 * esperti: la dimostrazione è la lezione.
 * x: -16 … +16   z: -44 (ingresso) … +30 (lavagna del professore)
 */
export const HALL4 = { x0: -16, x1: 16, z0: -44, z1: 30, h: 20 };

const SAND = '--c3d-sand';
const SAND_D = '--c3d-sand-dark';
const WARM = '--c3d-outline-warm';

const SPAWN4 = new THREE.Vector3(-1.5, 0, -36);

/* sedie degli 8 convocati: (x, z, riga) — le prime due file, con corridoio centrale libero */
const CALLED_SEATS = [
  { x: -4.2, z: 4 }, { x: 4.2, z: 4 }, { x: -2.4, z: 4.4 }, { x: 2.4, z: 4.4 },
  { x: -5, z: 7.2 }, { x: 5, z: 7.2 }, { x: -2, z: 7.6 }, { x: 2, z: 7.6 },
];
/* nomi e rank degli 8 convocati (pionieri dell'informatica, per gusto) */
const CALLED = [
  { name: 'Ada', rank: 3, torso: '--red-500', hair: 'bun', hairColor: '--c3d-hair-black' },
  { name: 'Grace', rank: 7, torso: '--blue-500', hair: 'long', hairColor: '--c3d-hair-brown' },
  { name: 'Alan', rank: 12, torso: '--green-500', hair: 'short', hairColor: '--c3d-hair-brown' },
  { name: 'Edsger', rank: 19, torso: '--gold-500', hair: 'short', hairColor: '--c3d-hair-grey' },
  { name: 'Donald', rank: 45, torso: '--mint-200', hair: 'short', hairColor: '--c3d-hair-black' },
  { name: 'Barbara', rank: 88, torso: '--pink-200', hair: 'long', hairColor: '--c3d-hair-blond' },
  { name: 'John', rank: 150, torso: '--yellow-300', hair: 'cap', hairColor: '--navy-900' },
  { name: 'Margaret', rank: 201, torso: '--lime-200', hair: 'bun', hairColor: '--c3d-hair-brown' },
];

/* ───────────────────────── Pannelli ───────────────────────── */

function drawComponentBoard(comp) {
  return (ctx, w) => {
    const s = w / 1024;
    ctx.scale(s, s);
    const W = 1024;
    ctx.fillStyle = T('--navy-800');
    ctx.fillRect(0, 0, W, 666);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T('--gold-100');
    fitFont(ctx, comp.id, 800, 'Poppins', comp.id.length > 11 ? 100 : 150, 900);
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
      ctx.fillText('SALA 4', 64, 220);
      ctx.fillStyle = T('--navy-500');
      ctx.fillRect(560, 88, 4, 208);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, 'DENTRO QWEN4-35B-A3B', 700, 'Poppins', 92, 900);
      ctx.fillText('DENTRO QWEN4-35B-A3B', 624, 170);
      fitFont(ctx, 'AULA UNIVERSITARIA DEGLI ESPERTI', 700, 'Poppins', 74, 900);
      ctx.fillText('AULA UNIVERSITARIA DEGLI ESPERTI', 624, 290);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 190px Poppins';
      ctx.fillText('1 + 8 ALLA LAVAGNA', 768, 240);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = '600 46px "Open Sans"';
      ctx.fillText('lo static expert e i primi 8 della lista', 768, 316);
      ctx.textAlign = 'left';
    }
  };
}

/** Lavagna dell'attention: la classifica dei 256 nomi (prime righe visibili). */
function drawRankingBoard() {
  return (ctx, w, h) => {
    ctx.fillStyle = T('--navy-800');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = T('--c3d-wood-dark');
    ctx.lineWidth = w * 0.03;
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T('--gold-100');
    ctx.font = `700 ${h * 0.09}px Poppins`;
    ctx.fillText('CLASSIFICA · 256 ESPERTI', w * 0.07, h * 0.13);
    ctx.font = `400 ${h * 0.055}px "Open Sans"`;
    ctx.fillStyle = T('--on-navy-3');
    ctx.fillText('ordinata dall\u2019attention per questo token', w * 0.07, h * 0.21);
    const ranks = [3, 7, 12, 19, 45, 88, 150, 201];
    const names = ['Ada', 'Grace', 'Alan', 'Edsger', 'Donald', 'Barbara', 'John', 'Margaret'];
    const rowH = h * 0.088;
    for (let i = 0; i < 8; i++) {
      const y = h * 0.32 + i * rowH;
      ctx.fillStyle = i === 0 ? T('--cyan-400') : T('--on-navy-2');
      ctx.font = `700 ${h * 0.06}px "Open Sans"`;
      ctx.fillText(`${i + 1}.  ${names[i]} (esperto ${String(ranks[i]).padStart(3, '0')})`, w * 0.07, y);
      if (i === 0) {
        ctx.fillStyle = T('--cyan-400');
        ctx.font = `600 ${h * 0.05}px "Open Sans"`;
        ctx.fillText('← top-1', w * 0.72, y);
      }
    }
    ctx.fillStyle = T('--on-navy-3');
    ctx.font = `400 ${h * 0.05}px "Open Sans"`;
    ctx.fillText('… altri 248 nomi seguono', w * 0.07, h * 0.94);
  };
}

/** Lavagna del professore: durante la lezione mostra i convocati. */
function makeProfBoard() {
  let called = [];
  const tex = { needsUpdate: false };
  const p = panel({
    w: 13.5, h: 5.4, radius: 0.25, depth: 0.2, px: 96, outline: 0, frame: '--c3d-wood-dark',
    draw: (ctx, w, h) => {
      ctx.fillStyle = T('--navy-800');
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = T('--c3d-wood-dark');
      ctx.lineWidth = w * 0.025;
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = T('--gold-100');
      ctx.font = `700 ${h * 0.13}px Poppins`;
      ctx.fillText('ALLA LAVAGNA OGGI', w * 0.05, h * 0.17);
      const rows = [['Costante — static expert (sempre)', '#F1CB79'], ...called.map((c) => [`${c.name} — esperto ${String(c.rank).padStart(3, '0')}`, c.rank >= 100 ? '#BDEBC4' : '#40DDFD'])];
      const twoCols = rows.length > 9;
      const rowH = h * (twoCols ? 0.075 : 0.115);
      const fs = h * (twoCols ? 0.055 : 0.1);
      rows.forEach(([text, color], i) => {
        const col = twoCols ? Math.floor(i / 8) : 0;
        const r = twoCols ? i % 8 : i;
        ctx.fillStyle = color;
        ctx.font = `700 ${fs}px "Open Sans"`;
        ctx.fillText(text, w * (0.07 + col * 0.46), h * 0.33 + r * rowH);
      });
      if (!called.length) {
        ctx.fillStyle = T('--on-navy-3');
        ctx.font = `400 ${h * 0.08}px "Open Sans"`;
        ctx.fillText('…in attesa del token', w * 0.07, h * 0.45);
      }
    },
  });
  p.userData.setCalled = (list) => {
    called = list;
    p.userData.redraw();
  };
  return p;
}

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

/* ───────────────────────── Struttura dell'aula ───────────────────────── */

function buildAula(kit, flat, group) {
  const { x0, x1, z0, z1, h } = HALL4;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;

  kit.floor('--c3d-floor-a', '--c3d-floor-b', x0 - 2, z0 - 2, x1 + 2, z1 + 2, { tile: 2, y: -0.4 });

  for (const sign of [-1, 1]) {
    const x = sign < 0 ? x0 - 1 : x1 + 1;
    kit.wall(SAND, SAND_D, x, z0 - 2, x, z1 + 2, 0, h, { thickness: 2, seed: 40 + sign });
    for (let z = z0 + 5; z <= z1 - 5; z += 9) {
      kit.box('--navy-800', x + sign * 0.1, h * 0.62, z, 0.3, 4.2, 1.4);
      kit.brick('--gold-500', x + sign * 0.1, h * 0.62 + 2.6, z, 0.6, 1.8, { h: 0.4 });
    }
  }
  // parete d'ingresso con porta + parete della cattedra (pietra, niente finestre)
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? z0 - 1 : z1 + 1;
    const inner = -sign * 0.1;
    kit.wall(SAND, SAND_D, x0, z, -5, z, 0, h, { thickness: 2, seed: 42 + sign });
    kit.wall(SAND, SAND_D, 5, z, x1, z, 0, h, { thickness: 2, seed: 44 + sign });
    kit.wall(SAND, SAND_D, -5, z, 5, z, 10, h, { thickness: 2, seed: 46 + sign });
    kit.brick('--gold-500', 0, 10, z, 11, 2.6, { h: 0.6 });
    kit.box('--navy-900', 0, 5, z, 10, 10, 0.6);
    kit.box('--navy-700', 0, 5, z + inner, 0.22, 10, 0.7);
  }

  // partizione interna con la porta dell'aula vera e propria
  const doorZ = -20;
  kit.wall(SAND, SAND_D, x0, doorZ, -2.6, doorZ, 0, h, { thickness: 1.6, seed: 50 });
  kit.wall(SAND, SAND_D, 2.6, doorZ, x1, doorZ, 0, h, { thickness: 1.6, seed: 51 });
  kit.wall(SAND, SAND_D, -2.6, doorZ, 2.6, doorZ, 9, h, { thickness: 1.6, seed: 52 });
  kit.brick('--gold-500', 0, 9, doorZ, 6, 2, { h: 0.6 });
  kit.box('--navy-900', 0, 4.5, doorZ, 5.2, 9, 0.5);
  kit.box('--navy-700', 0, 4.5, doorZ + 0.12, 0.2, 9, 0.6);

  // tavolo-cattedra davanti alla lavagna
  kit.brick('--c3d-wood', 0, 0, 16.4, 9, 2.2, { h: 1.5 });
  kit.box('--c3d-wood-dark', 0, 1.6, 16.4, 9.4, 0.3, 2.6);

  // gradoni dell'anfiteatro: 4 file che salgono, corridoio centrale libero
  const ROWS = [
    { z: 3.4, y: 0 }, { z: 6.6, y: 0.7 }, { z: 9.8, y: 1.4 }, { z: 13, y: 2.1 },
  ];
  for (const [ri, row] of ROWS.entries()) {
    const y = row.y - 0.35;
    // due blocchi di gradino con corridoio centrale di 2.4
    for (const s of [-1, 1]) {
      kit.box('--c3d-stone', s * 6.4, y + 0.35, row.z, 9.4, 0.7, 2.2);
      kit.tile('--c3d-sand-light', s * 6.4, y + 0.7, row.z, 9.4, 2.2, { h: 0.1 });
    }
    void ri;
  }

  // soffitto (nessuna ombra)
  flat.box('--c3d-roof-dark', 0, h + 0.8, zc, 36, 1.6, len + 4);
  const slope = Math.atan2(5.4, 18);
  flat.obox('--c3d-roof', -9, 22.6, zc, 19.6, 1.2, len + 4, 0, 0, slope);
  flat.obox('--c3d-roof', 9, 22.6, zc, 19.6, 1.2, len + 4, 0, 0, -slope);
  flat.box('--c3d-roof-dark', 0, 25.6, zc, 2.8, 0.8, len + 4.4);
  for (let i = 0; i < 5; i++) {
    const width = 36 * (1 - (i + 0.5) / 5);
    for (const sign of [-1, 1]) flat.box(SAND, 0, h + 1.6 + 0.96 * (i + 0.5), sign < 0 ? z0 + 1 : z1 - 1, width, 0.96, 2);
  }
  for (let z = z0 + 3; z <= z1 - 3; z += 4.4) flat.box('--c3d-wood', 0, 19, z, 35, 1.2, 1.2);

  return ROWS;
}

/** Studente "statista" fuso nel pubblico: seduto, semplice, con colori propri. */
function seatedStudent(bag, x, y, z, palette, ry = 0) {
  const [torso, legs] = palette;
  bag.add(new THREE.BoxGeometry(0.8, 0.75, 0.55), legs, x, y + 0.38, z + 0.14);
  bag.add(new THREE.BoxGeometry(0.86, 0.85, 0.6), torso, x, y + 1.18, z - 0.06, 1, 1, 1, 0, ry, 0);
  bag.add(new THREE.CylinderGeometry(0.34, 0.34, 0.52, 10), '--c3d-minifig-yellow', x, y + 1.86, z - 0.06);
  bag.add(new THREE.BoxGeometry(0.72, 0.28, 0.3), torso, x, y + 2.2, z - 0.1);
}

const PALETTES = [
  ['--navy-700', '--navy-800'], ['--teal-700', '--navy-800'], ['--red-500', '--navy-700'],
  ['--green-500', '--navy-800'], ['--gold-500', '--navy-700'], ['--blue-500', '--navy-900'],
  ['--orange-500', '--c3d-sand-dark'], ['--pink-200', '--navy-800'],
];

/* ───────────────────────── Costruzione ───────────────────────── */

export function buildRoom4(kit, flat, group, data = ROOMS[3]) {
  const ROWS = buildAula(kit, flat, group);

  const BANNER = { w: 16, h: 4.2, radius: 0.5, px: 104, outline: 0 };
  const bf = panel({ ...BANNER, draw: drawBanner('front') });
  bf.position.set(0, 12.5, HALL4.z0 + 7);
  bf.rotation.y = Math.PI;
  const bb = panel({ ...BANNER, draw: drawBanner('back') });
  bb.position.set(0, 12.5, HALL4.z0 + 7.6);
  group.add(bf, bb);

  // ── lavagna dell'attention (muro ovest) ──
  const rankBoard = panel({ w: 8.2, h: 6.4, px: 112, outline: 0, frame: '--c3d-wood-dark', draw: drawRankingBoard() });
  rankBoard.position.set(-15.4, 7.6, -4);
  rankBoard.rotation.y = HALF_PI;
  group.add(rankBoard);

  // ── lavagna del professore (parete nord) ──
  const profBoard = makeProfBoard();
  profBoard.position.set(0, 9.4, HALL4.z1 + 0.6);
  profBoard.rotation.y = PI;                 // il testo guarda gli studenti, non il muro
  group.add(profBoard);

  // ── terminale FRASE e pannello RISULTATO ──
  const phrasePanel = panel({
    w: 4.6, h: 3.2, radius: 0.3, px: 96, outline: 0, frame: '--navy-800',
    draw: (ctx, w, h) => {
      ctx.fillStyle = T('--navy-800');
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = T('--gold-100');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${h * 0.14}px Poppins`;
      ctx.fillText('TERMINALE', w / 2, h * 0.16);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${h * 0.1}px "Open Sans"`;
      ctx.fillText('4 frasi in attesa', w / 2, h * 0.38);
      ctx.fillText('premi E per scegliere', w / 2, h * 0.52);
      ctx.fillStyle = T('--cyan-400');
      ctx.font = `800 ${h * 0.16}px Poppins`;
      ctx.fillText('▶', w / 2, h * 0.78);
      ctx.textAlign = 'left';
    },
  });
  phrasePanel.position.set(9.5, 4.6, -36);
  phrasePanel.rotation.y = -HALF_PI;
  group.add(phrasePanel);

  let resultData = null;
  const resultPanel = panel({
    w: 6.4, h: 2.6, radius: 0.3, px: 112, outline: 0, frame: '--gold-400',
    draw: (ctx, w, h) => {
      ctx.fillStyle = T('--gold-400');
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = T('--navy-900');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${h * 0.13}px Poppins`;
      ctx.fillText('DECODIFICA', w / 2, h * 0.15);
      if (resultData) {
        ctx.font = `600 ${h * 0.11}px "Open Sans"`;
        ctx.fillText(resultData.head, w / 2, h * 0.36);
        ctx.font = `800 ${h * 0.17}px Poppins`;
        ctx.fillStyle = T('--cyan-700');
        ctx.fillText(resultData.completion, w / 2, h * 0.55);
        ctx.font = `700 ${h * 0.085}px "Open Sans"`;
        ctx.fillStyle = T('--navy-900');
        const top = resultData.candidates[0];
        const rest = resultData.candidates.slice(1).map(([n, p]) => `${n} ${p}`).join(' · ');
        ctx.fillText(`${top[0]} ${top[1]}`, w / 2, h * 0.76);
        if (rest) {
          ctx.font = `400 ${h * 0.08}px "Open Sans"`;
          ctx.globalAlpha = 0.75;
          ctx.fillText(rest, w / 2, h * 0.9);
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.font = `700 ${h * 0.12}px "Open Sans"`;
        ctx.fillText('scegli una frase al terminale', w / 2, h * 0.52);
        ctx.font = `400 ${h * 0.1}px "Open Sans"`;
        ctx.fillText('40 aule e poi la parola finale', w / 2, h * 0.78);
      }
      ctx.textAlign = 'left';
    },
  });
  resultPanel.userData.setResult = (phrase, completion, candidates) => {
    resultData = { head: phrase.replace('___', ''), completion, candidates };
    resultPanel.userData.redraw();
  };
  resultPanel.position.set(9.5, 5, 22);
  resultPanel.rotation.y = -HALF_PI;
  group.add(resultPanel);

  // ── pubblico: studenti seduti fusi in una mesh (tranne i convocati) ──
  const crowd = new PartBag();
  const calledSet = new Set(CALLED_SEATS.map((s) => `${s.x},${s.z}`));
  // le sedie dell'espansione sono sulle file 3 e 4: il pubblico non le occupa
  const EXP_SEATS = [
    { x: -5.8, z: 9.8 }, { x: -2.9, z: 9.8 }, { x: 2.9, z: 9.8 }, { x: 5.8, z: 9.8 },
    { x: -5.4, z: 13 }, { x: -3.9, z: 13 }, { x: 3.3, z: 13 }, { x: 4.7, z: 13 },
  ];
  const expSet = new Set(EXP_SEATS.map((st) => `${st.x},${st.z}`));
  const frontRow = ROWS[0];
  for (let r = 0; r < ROWS.length; r++) {
    const row = ROWS[r];
    const y = row.y + 0.7;
    for (let c = 0; c < 11; c++) {
      const x = -7.2 + c * 1.44 + (r % 2) * 0.4;
      if (Math.abs(x) < 1.6) continue;                       // corridoio centrale
      const z = row.z;
      if (calledSet.has(`${Math.round(x * 10) / 10},${z}`) || expSet.has(`${Math.round(x * 10) / 10},${z}`)) continue;
      const palette = PALETTES[(r * 7 + c * 3) % PALETTES.length];
      seatedStudent(crowd, x, y, z, palette);
    }
  }
  const crowdMesh = crowd.build({ outlineToken: WARM, castShadow: false, receiveShadow: false });
  group.add(crowdMesh);

  // ── gli 8 convocati: minifigure vere, sedute ai loro posti ──
  const called = CALLED.map((spec, i) => {
    const seat = CALLED_SEATS[i];
    const row = ROWS.find((r) => Math.abs(r.z - seat.z) < 2) || frontRow;
    const fig = createMinifig({
      torso: spec.torso, legs: '--navy-800', print: 'tee', extras: { emblem: 'chevrons' },
      face: 'happy', hair: spec.hair, hairColor: spec.hairColor, scale: 0.9,
    });
    const seatPos = new THREE.Vector3(seat.x, row.y + 0.35, seat.z);
    const spotPos = new THREE.Vector3((i - 3.5) * 1.5, 0, 13.4);   // fila davanti alla cattedra
    fig.group.position.copy(seatPos);
    fig.group.rotation.y = PI;                                     // guardano la lavagna
    group.add(fig.group);
    const tag = makeLabel(`${spec.name} · esp ${spec.rank}`, '--gold-300', 2.1);
    tag.position.set(0, 6.4, 0);
    tag.visible = false;
    fig.group.add(tag);
    return { spec, fig, seatPos, spotPos, tag };
  });

  // ── gli 8 esperti dell'espansione: entrano solo quando il router è indeciso ──
  const EXPANSION = [
    { name: 'Radia', rank: 23, torso: '--teal-700', hair: 'short', hairColor: '--c3d-hair-grey' },
    { name: 'Tim', rank: 31, torso: '--blue-500', hair: 'cap', hairColor: '--navy-900' },
    { name: 'Anita', rank: 54, torso: '--pink-200', hair: 'long', hairColor: '--c3d-hair-brown' },
    { name: 'Katherine', rank: 97, torso: '--green-500', hair: 'bun', hairColor: '--c3d-hair-black' },
    { name: 'Adele', rank: 122, torso: '--orange-500', hair: 'short', hairColor: '--c3d-hair-black' },
    { name: 'Frances', rank: 168, torso: '--lime-200', hair: 'long', hairColor: '--c3d-hair-blond' },
    { name: 'Lynn', rank: 210, torso: '--sky-200', hair: 'short', hairColor: '--c3d-hair-grey' },
    { name: 'Mary', rank: 244, torso: '--gold-300', hair: 'bun', hairColor: '--c3d-hair-brown' },
  ];
  const expansion = EXPANSION.map((spec, i) => {
    const seat = EXP_SEATS[i];
    const row = ROWS.find((r) => Math.abs(r.z - seat.z) < 2) || ROWS[2];
    const fig = createMinifig({
      torso: spec.torso, legs: '--navy-800', print: 'tee', extras: { emblem: 'brace' },
      face: 'happy', hair: spec.hair, hairColor: spec.hairColor, scale: 0.9,
    });
    const seatPos = new THREE.Vector3(seat.x, row.y + 0.35, seat.z);
    const spotPos = new THREE.Vector3((i - 3.5) * 1.4, 0, 15.2);
    fig.group.position.copy(seatPos);
    fig.group.rotation.y = PI;
    group.add(fig.group);
    const tag = makeLabel(`${spec.name} · esp ${spec.rank}`, '--mint-200', 2.1);
    tag.position.set(0, 6.4, 0);
    tag.visible = false;
    fig.group.add(tag);
    return { spec, fig, seatPos, spotPos, tag };
  });

  // ── pannello della perplessità del router ──
  let gaugeValue = 0.92;
  let gaugeLabel = 'indeciso';
  const gaugePanel = panel({
    w: 3.4, h: 1.7, radius: 0.22, depth: 0.12, px: 112, outline: 0, frame: '--navy-900',
    draw: (ctx, w, h) => {
      ctx.fillStyle = T('--navy-900'); ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = T('--mint-200'); ctx.lineWidth = w * 0.018;
      ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = T('--mint-200');
      ctx.font = `700 ${h * 0.12}px "Open Sans"`;
      ctx.fillText('perplessità del router', w / 2, h * 0.16);
      const bw = w * 0.78, bx = w * 0.11, by = h * 0.34;
      ctx.fillStyle = T('--navy-600');
      ctx.fillRect(bx, by, bw, h * 0.13);
      ctx.fillStyle = gaugeValue > 0.7 ? T('--red-500') : gaugeValue > 0.4 ? T('--gold-400') : T('--cyan-400');
      ctx.fillRect(bx, by, bw * gaugeValue, h * 0.13);
      ctx.fillStyle = T('--on-navy');
      ctx.font = `800 ${h * 0.15}px Poppins`;
      ctx.fillText(`${Math.round(gaugeValue * 100)}% · ${gaugeLabel}`, w / 2, h * 0.66);
      ctx.fillStyle = T('--on-navy-3');
      ctx.font = `400 ${h * 0.085}px "Open Sans"`;
      ctx.fillText('esempio didattico', w / 2, h * 0.9);
      ctx.textAlign = 'left';
    },
  });
  gaugePanel.userData.setGauge = (v, label) => { gaugeValue = v; gaugeLabel = label; gaugePanel.userData.redraw(); };
  gaugePanel.position.set(-5.2, 9.2, 18.2);
  gaugePanel.rotation.y = PI;
  gaugePanel.visible = false;
  group.add(gaugePanel);

  // ── lo static expert: tondo, in prima fila, sempre convocato ──
  const staticExpert = createMinifig({
    torso: '--gold-500', legs: '--navy-700', print: 'overalls', extras: { overall: '--gold-300' },
    face: 'happy', hair: 'cap', hairColor: '--red-500', scale: 1.12,
  });
  const seSeat = new THREE.Vector3(0.2, frontRow.y + 0.35, frontRow.z + 0.2);
  const seSpot = new THREE.Vector3(-3.4, 0, 13.4);
  staticExpert.group.position.copy(seSeat);
  staticExpert.group.rotation.y = PI;
  group.add(staticExpert.group);
  const seTag = makeLabel('Costante · static expert', '--gold-300', 2.6);
  seTag.position.set(0, 7, 0);
  seTag.visible = false;
  staticExpert.group.add(seTag);

  // ── cartello AULA N: conta gli strati durante la dimostrazione ──
  let aulaNumber = 1;
  const aulaSign = panel({
    w: 4.6, h: 1.5, radius: 0.25, depth: 0.16, px: 112, outline: 0, frame: '--navy-900',
    draw: (ctx, w, h) => {
      ctx.fillStyle = T('--navy-900');
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = T('--gold-400');
      ctx.lineWidth = w * 0.02;
      ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = T('--gold-100');
      ctx.font = `800 ${h * 0.42}px Poppins`;
      ctx.fillText(`AULA ${aulaNumber}`, w / 2, h * 0.42);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = `600 ${h * 0.16}px "Open Sans"`;
      ctx.fillText(`strato ${aulaNumber} di 40`, w / 2, h * 0.78);
      ctx.textAlign = 'left';
    },
  });
  aulaSign.userData.setAula = (n) => { aulaNumber = n; aulaSign.userData.redraw(); };
  aulaSign.position.set(0, 14.8, 8);      // sopra le file: in vista dalla camera della lezione
  aulaSign.rotation.y = PI;
  group.add(aulaSign);
  const aulaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 8), toonOf('--navy-900'));
  aulaRod.position.set(0, 17, 8);
  group.add(aulaRod);

  // ── NPC delle stazioni ──
  const npcSpecs = [
    { id: 'FRASE', pos: new THREE.Vector3(7.6, 0, -34), yaw: -HALF_PI + 0.3 },
    { id: 'USCIERE', pos: new THREE.Vector3(2.2, 0, -19.4), yaw: HALF_PI + 0.4 },
    { id: 'ATTENTION', pos: new THREE.Vector3(-12.2, 0, -3), yaw: HALF_PI - 0.2 },
    { id: 'PROFESSIONE', pos: new THREE.Vector3(3.6, 0, 15), yaw: PI + 0.2 },
    { id: 'ESPANSIONE', pos: new THREE.Vector3(-6.9, 0, 17.2), yaw: HALF_PI - 0.3 },
    { id: 'RISULTATO', pos: new THREE.Vector3(7.6, 0, 20.4), yaw: -HALF_PI + 0.3 },
  ];
  const stations = data.stations.map((st, i) => {
    const spec = npcSpecs.find((n) => n.id === st.id);
    const npc = createMinifig(st.npc);
    npc.group.position.copy(spec?.pos ?? new THREE.Vector3(0, 0, 0));
    npc.group.rotation.y = spec?.yaw ?? 0;
    group.add(npc.group);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2, 2.5, 40).rotateX(-HALF_PI),
      new THREE.MeshBasicMaterial({ color: col('--cyan-400'), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }),
    );
    ring.position.set(npc.group.position.x, 0.09, npc.group.position.z);
    ring.visible = false;
    group.add(ring);
    return {
      index: i, data: st, ring, npc,
      npcPos: npc.group.position.clone(), npcYaw: spec?.yaw ?? 0, talking: false,
      position: npc.group.position.clone(),
      anchor: new THREE.Vector3(npc.group.position.x, 6.4, npc.group.position.z),
    };
  });

  // ── guida all'ingresso ──
  const guidePos = new THREE.Vector3(-4.5, 0, -34.5);
  const guideYaw = Math.atan2(SPAWN4.x - guidePos.x, SPAWN4.z - guidePos.z);
  const guide = createMinifig(data.guide);
  guide.group.position.copy(guidePos);
  guide.group.rotation.y = guideYaw;
  group.add(guide.group);

  // ── etichette di narrazione della dimostrazione ──
  const note = (text, color, w) => {
    const l = makeLabel(text, color, w);
    l.visible = false;
    group.add(l);
    return l;
  };
  const notes = {
    usciere: note('Lo consegno io al robottino attention!', '--gold-300', 3),
    attention: note('Calcolo Q·K·V… ecco la classifica dei 256!', '--cyan-400', 3.4),
    prof: note('Costante ci sei sempre. E i primi 8 della lista… avanti!', '--gold-100', 3.8),
    done: note('Frase completata!', '--mint-200', 2.2),
    stesso: note('Lo zaino arricchito passa alla prossima aula!', '--gold-100', 3.6),
    exp: note("Il router è indeciso: attivo l'espansione!", '--mint-200', 3.2),
    cap: note('16 esperti: il tetto dell\'espansione', '--mint-200', 2.8),
    act1: note('Prova 1 — solo top-8: il router è sicuro', '--cyan-400', 3.4),
    act2: note('Prova 2 — token difficile: router indeciso → espansione!', '--mint-200', 3.6),
    act3: note('Prova 3 — il LOOP: stessi 8 esperti, si rilavora lo strato', '--gold-100', 3.6),
    giri: note('giro 2 di 2: stessa squadra, nuovo giro', '--mint-200', 2.8),
  };
  notes.usciere.position.set(2.4, 8.4, -19.4);
  notes.attention.position.set(-11, 8.6, -3);
  notes.prof.position.set(3.8, 8.6, 15);
  notes.done.position.set(9.5, 8.6, 22);
  notes.stesso.position.set(0, 8.8, 8);
  notes.exp.position.set(0, 10.4, 17);
  notes.cap.position.set(0, 10.4, 16.2);
  notes.act1.position.set(0, 10.2, 17.2);
  notes.act2.position.set(0, 10.2, 17.2);
  notes.act3.position.set(0, 10.2, 17.2);
  notes.giri.position.set(0, 8.8, 9);

  // ── token viaggiatore ──
  const tokenMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.7, 0.7),
    new THREE.MeshBasicMaterial({ color: col('--cyan-400'), toneMapped: false }),
  );
  tokenMesh.visible = false;
  group.add(tokenMesh);

  /* ── la dimostrazione: 40 aule e la decodifica ──
     Il token fa il giro completo dell'aula (usciere → attention → professore →
     convocati): è uno strato, l'Aula 1. Poi rientra dalla porta e rifà il giro:
     Aula 2, 3, 4… un lampo fino all'Aula 40, e infine la decodifica scrive la
     parola che completa la frase. */
  const demo = {
    active: false, step: 0, t: 0, phraseIdx: 0, aula: 1, seg: 0,
    path: [
      new THREE.Vector3(0, 1.4, -39),
      new THREE.Vector3(0.6, 1.6, -21.5),
      new THREE.Vector3(-10.6, 1.6, -3.4),
      new THREE.Vector3(-2.6, 1.5, 13.8),
    ],
  };
  let steps = [];

  const DEC = new THREE.Vector3(8.4, 2.1, 20.2);

  const resetStudents = () => {
    for (const c of called) {
      c.fig.group.position.copy(c.seatPos);
      c.fig.group.rotation.y = PI;
      c.tag.visible = false;
    }
    for (const e of expansion) {
      e.fig.group.position.copy(e.seatPos);
      e.fig.group.rotation.y = PI;
      e.tag.visible = false;
    }
    staticExpert.group.position.copy(seSeat);
    staticExpert.group.rotation.y = PI;
    seTag.visible = false;
  };

  const setAula = (n) => { demo.aula = n; aulaSign.userData.setAula(n); };

  /** avanza gli studenti convocati verso la lavagna (scaglionati) */
  /** percorso a scavalco: banco → disimpegno → corridoio centrale → fronte lavagna.
      Nessuno attraversa più i banchi occupati dai compagni seduti. */
  const polyToSpot = (c) => {
    const lane = c.seatPos.x > 0 ? 1.2 : -1.2;
    return [
      c.seatPos.clone(),
      new THREE.Vector3(c.seatPos.x, c.seatPos.y, Math.max(1.6, c.seatPos.z - 1.7)),
      new THREE.Vector3(lane, c.seatPos.y, Math.max(1.6, c.seatPos.z - 1.7)),
      new THREE.Vector3(lane, c.seatPos.y, c.spotPos.z - 1.3),
      c.spotPos.clone(),
    ];
  };
  const polyToSeat = (c) => polyToSpot(c).slice().reverse();

  /** cammina lungo la polilinea: k ∈ [0,1] normalizzato sulla lunghezza totale */
  const walkPolyline = (fig, pts, k) => {
    const segs = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = pts[i].distanceTo(pts[i + 1]);
      segs.push(len);
      totalLen += len;
    }
    let dist = Math.max(0, Math.min(1, k)) * totalLen;
    for (let i = 0; i < segs.length; i++) {
      if (dist <= segs[i] || i === segs.length - 1) {
        walk(fig, pts[i], pts[i + 1], segs[i] > 0 ? dist / segs[i] : 1);
        return;
      }
      dist -= segs[i];
    }
  };

  /** il gruppo percorre le proprie polilinee con partenza scaglionata */
  const groupWalk = (list, local, dur, toSpots) => list.forEach((c, i) => {
    const k = Math.max(0, Math.min(1, (local - i * 0.35) / dur));
    if (k > 0) walkPolyline(c.fig, toSpots ? polyToSpot(c) : polyToSpot(c).slice().reverse(), k);
  });

  const expansionWalk = (local, from, to) => {
    const group = expansion.slice(from, to);
    group.forEach((c, i) => {
      const k = Math.max(0, Math.min(1, (local - i * 0.5) / 2.2));
      if (k > 0) walkPolyline(c.fig, polyToSpot(c), k);
    });
  };

  const studentsWalk = (local) => {
    called.forEach((c, i) => {
      const k = Math.max(0, Math.min(1, (local - i * 0.4) / 1.8));
      if (k > 0) {
        walkPolyline(c.fig, polyToSpot(c), k);
        if (k >= 1) c.tag.visible = true;
      }
    });
  };

  /** una minifigure cammina da a b (usata per gli studenti convocati) */
  const walk = (mf, from, to, k) => {
    mf.group.position.lerpVectors(from, to, k);
    mf.group.position.y = from.y + Math.sin(k * PI) * 0.18 * (from.y === 0 ? 1 : 0.2);
    const dir = Math.atan2(to.x - from.x, to.z - from.z);
    mf.group.rotation.y = dir;
    mf.animate(1 / 60, k * 10, { move: 0.7 });
  };

  /** il token va da a a b con easing */
  const moveToken = (a, b, k) => {
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    tokenMesh.position.lerpVectors(a, b, e);
    tokenMesh.rotation.y += 0.09;
    return k;
  };

  /** ping-pong tra professore e attention: un giro veloce di aula */
  const roundTrip = (local, dur) => {
    const k = (local / dur) % 1;
    moveToken(demo.path[3], demo.path[2], k < 0.5 ? k * 2 : 2 - k * 2);
  };

  function buildSteps(idx) {
    const phrase = data.phrases[idx];
    const S = [];
    const note = (which, on) => () => { notes[which].visible = on; };

    /* ── Aula 1: il giro completo ── */
    S.push({ dur: 2.4, tick: (l) => moveToken(demo.path[0], demo.path[1], l / 2.4) });
    S.push({ dur: 1.6, enter: note('usciere', true), exit: note('usciere', false) });
    S.push({ dur: 2.6, tick: (l) => moveToken(demo.path[1], demo.path[2], l / 2.6) });
    S.push({ dur: 2, enter: note('attention', true), exit: note('attention', false) });
    S.push({ dur: 2.6, tick: (l) => moveToken(demo.path[2], demo.path[3], l / 2.6) });
    S.push({
      dur: 1.8,
      enter: () => { notes.prof.visible = true; profBoard.userData.setCalled([]); },
      exit: () => { notes.prof.visible = false; },
    });
    S.push({
      dur: 4.6,
      enter: () => { seTag.visible = true; profBoard.userData.setCalled(CALLED); },
      tick: (local) => studentsWalk(local),
    });

    /* ── espansione: il router è indeciso, la squadra si allarga fino a 16 ── */
    S.push({
      dur: 1.4,
      enter: () => {
        gaugePanel.visible = true;
        gaugePanel.userData.setGauge(0.92, 'indecisa');
        notes.exp.visible = true;
      },
      exit: () => { notes.exp.visible = false; },
    });
    S.push({
      dur: 2.6,
      tick: (local) => expansionWalk(local, 0, 4),
      exit: () => {
        gaugePanel.userData.setGauge(0.55, 'ancora indecisa');
        profBoard.userData.setCalled(CALLED.concat(EXPANSION.slice(0, 4)));
      },
    });
    S.push({
      dur: 2.6,
      tick: (local) => expansionWalk(local, 4, 8),
      exit: () => {
        gaugePanel.userData.setGauge(0.28, 'decisa — mi fermo');
        profBoard.userData.setCalled(CALLED.concat(EXPANSION));
      },
    });
    S.push({
      dur: 1.8,
      enter: () => { notes.cap.visible = true; },
      exit: () => { notes.cap.visible = false; gaugePanel.visible = false; },
    });

    /* ── Aula 2, 3, 4: rientro e giro veloce ── */
    S.push({
      dur: 2.4,
      enter: () => { setAula(2); notes.stesso.visible = true; },
      exit: () => { notes.stesso.visible = false; },
      tick: (l) => moveToken(demo.path[3], demo.path[2], l / 2.4),
    });
    S.push({ dur: 1.3, enter: () => { setAula(3); notes.attention.visible = true; }, exit: () => { notes.attention.visible = false; } });
    S.push({ dur: 1.5, enter: () => { setAula(4); }, tick: (l) => moveToken(demo.path[2], demo.path[3], l / 1.5) });

    /* ── lampo: dalla 5 alla 39, il token rimbalza tra attention e professore ── */
    S.push({
      dur: 3.6,
      enter: () => setAula(5),
      tick: (l) => {
        const legs = 35;
        const prog = (l / 3.6) * legs;
        const idx = Math.min(legs - 1, Math.floor(prog));
        const k = prog - idx;
        const e = k < 0.5 ? k * 2 : 2 - k * 2;
        moveToken(demo.path[3], demo.path[2], idx % 2 ? 1 - e : e);
        setAula(5 + idx);
      },
      exit: () => setAula(40),
    });

    /* ── Aula 40: l'ultimo giro ── */
    S.push({
      dur: 2.6,
      enter: () => { setAula(40); notes.attention.visible = true; },
      exit: () => { notes.attention.visible = false; },
      tick: (l) => roundTrip(l, 2.6),
    });

    /* ── decodifica ── */
    S.push({
      dur: 2.6,
      enter: resetStudents,
      tick: (l) => moveToken(demo.path[3], DEC, l / 2.6),
      exit: () => {
        tokenMesh.visible = false;
        resultPanel.userData.setResult(phrase.text, phrase.completion, phrase.candidates);
        notes.done.visible = true;
      },
    });
    S.push({ dur: 3 });
    S.push({ dur: 4, enter: () => { resetStudents(); notes.done.visible = false; } });
    return S;
  }

  function startDemo(idx) {
    if (film.active) return;           // il filmato ha la precedenza sulla coda
    demo.active = true;
    demo.step = 0;
    demo.t = 0;
    demo.aula = 1;
    demo.phraseIdx = idx;
    setAula(1);
    resetStudents();
    profBoard.userData.setCalled([]);
    for (const n of Object.values(notes)) n.visible = false;
    tokenMesh.visible = true;
    tokenMesh.position.copy(demo.path[0]);
    steps = buildSteps(idx);
  }

  function tickDemo(dt, t) {
    if (!demo.active) return;
    demo.t += dt;
    let guard = 0;
    while (demo.step < steps.length && demo.t >= steps[demo.step].dur && guard++ < 60) {
      const st = steps[demo.step];
      demo.t -= st.dur;
      st.exit?.();
      demo.step++;
      steps[demo.step]?.enter?.();
    }
    if (demo.step >= steps.length) {
      demo.active = false;
      demo.step = 0;
      demo.t = 0;
      afterDemo = t;
      return;
    }
    steps[demo.step].tick?.(demo.t);
    // gli studenti convocati "parlano" durante tutta la parte di aula
    const talking = demo.active && demo.step <= 15;
    staticExpert.animate(dt, t, { move: 0, talking: talking && demo.step >= 6 });
    for (const c of called) c.fig.animate(dt, t, { move: 0, talking: talking && demo.step >= 6 });
  }

  let afterDemo = -1;
  const aulaChip = document.getElementById('aula-chip');
  const chipNum = document.getElementById('aula-num');

  /* ── il filmato degli esperti: tre prove in sequenza ──
     Atto 1 · solo top-8 (senza espansione)
     Atto 2 · espansione dinamica: perplessità alta → +esperti fino a 16
     Atto 3 · il loop degli 8: stessa squadra, lo strato si rilavora */
  const film = { active: false, step: 0, t: 0, aula: 4, steps: [] };

  const seatsTo = (list) => (local) => list.forEach((c, i) => {
    const k = Math.max(0, Math.min(1, (local - i * 0.35) / 1.4));
    if (k > 0) walk(c.fig, c.seatPos, c.spotPos, k);
  });
  const seatsBack = (list) => (local) => list.forEach((c) => {
    const k = Math.min(1, local / 1.6);
    if (k > 0) walk(c.fig, c.spotPos, c.seatPos, k);
  });

  function buildFilmSteps() {
    const S = [];
    const note = (which, on) => () => { notes[which].visible = on; };
    const gauge = (v, l) => () => gaugePanel.userData.setGauge(v, l);
    const P2 = demo.path[2], P3 = demo.path[3];

    /* setup: un token difficile arriva all'Aula 4 — quella full attention */
    S.push({
      dur: 1.4,
      enter: () => { setAula(4); gaugePanel.visible = true; gaugePanel.userData.setGauge(0.25, 'decisa'); },
    });

    /* ── atto 1 · senza espansione: bastano gli 8 ── */
    S.push({ dur: 2.4, enter: () => { profBoard.userData.setCalled(CALLED); notes.act1.visible = true; },
             tick: (l) => moveToken(P2, P3, l / 2.4),
             exit: () => { notes.act1.visible = false; } });
    S.push({ dur: 4.2, enter: () => { seTag.visible = true; }, tick: seatsTo(called) });
    S.push({ dur: 2, enter: gauge(0.25, 'decisa — bastano 8') });

    /* ── atto 2 · espansione dinamica: scala di perplessità fino a 16 ── */
    S.push({ dur: 1.8, enter: () => { resetStudents(); notes.act2.visible = true;
               gaugePanel.userData.setGauge(0.92, 'indecisa'); },
             exit: () => { notes.act2.visible = false; } });
    S.push({ dur: 3.2, enter: () => { profBoard.userData.setCalled(CALLED); seTag.visible = true; },
             tick: seatsTo(called) });
    S.push({ dur: 1.3, enter: gauge(0.78, 'indecisa — +3') });
    S.push({ dur: 3.4, enter: () => profBoard.userData.setCalled(CALLED.concat(EXPANSION.slice(0, 3))),
             tick: seatsTo(expansion.slice(0, 3)) });
    S.push({ dur: 1.2, enter: gauge(0.62, 'ancora indecisa — +3') });
    S.push({ dur: 3.4, enter: () => profBoard.userData.setCalled(CALLED.concat(EXPANSION.slice(0, 6))),
             tick: seatsTo(expansion.slice(3, 6)) });
    S.push({ dur: 1.2, enter: gauge(0.5, 'ancora indecisa — +2') });
    S.push({ dur: 3.2, enter: () => profBoard.userData.setCalled(CALLED.concat(EXPANSION)),
             tick: seatsTo(expansion.slice(6, 8)) });
    S.push({ dur: 2, enter: () => { gaugePanel.userData.setGauge(0.28, 'decisa — tetto 16'); notes.cap.visible = true; },
             exit: () => { notes.cap.visible = false; } });

    /* ── atto 3 · il loop degli 8: stessa squadra, lo strato si rilavora ── */
    S.push({ dur: 1.8, enter: () => {
        profBoard.userData.setCalled(CALLED);
        resetStudents();
        seTag.visible = true;
        notes.act3.visible = true;
        gaugePanel.userData.setGauge(0.55, 'indecisa → ripeto lo strato');
      }, exit: () => { notes.act3.visible = false; } });
    S.push({ dur: 3.4, tick: seatsTo(called) });
    S.push({ dur: 1.4, enter: () => { notes.giri.visible = true; gaugePanel.userData.setGauge(0.5, 'indecisa — giro 2'); } });
    S.push({ dur: 2.2, tick: seatsBack(called) });
    S.push({ dur: 3.4, tick: seatsTo(called) });
    S.push({ dur: 1.6, enter: () => { notes.giri.visible = false; gaugePanel.userData.setGauge(0.28, 'decisa — 2 giri bastano'); } });
    S.push({ dur: 2.6 });   // respiro finale
    return S;
  }

  /** Avvia il filmato, anche a metà: from/until delimitano la scena
      (0-3 prova 1 · 4-12 espansione · 13-18 loop · 0-19 completo). */
  function startFilmato(from = 0, until = 19) {
    if (demo.active || film.active) return;
    film.steps = buildFilmSteps();
    film.until = Math.min(until, film.steps.length - 1);
    from = Math.max(0, Math.min(from, film.until));
    film.active = true;
    film.step = from;
    film.t = 0;
    film.aula = 4;
    // applica gli effetti dei passi saltati (cartelli, squadre, perplessità)
    for (let k = 0; k < from; k++) {
      film.steps[k].enter?.();
      film.steps[k].exit?.();
    }
    for (const n of Object.values(notes)) n.visible = false;
    gaugePanel.visible = from <= 12;           // la perplessità si vede fino al tetto 16
    tokenMesh.visible = false;
    resetStudents();
  }

  function stopFilmato() {
    film.active = false;
    film.step = 0;
    film.t = 0;
    gaugePanel.visible = false;
    tokenMesh.visible = false;
    resetStudents();
  }

  function tickFilmato(dt) {
    if (!film.active) return;
    film.t += dt;
    let guard = 0;
    while (film.step <= film.until && film.t >= film.steps[film.step].dur && guard++ < 60) {
      const st = film.steps[film.step];
      film.t -= st.dur;
      st.exit?.();
      film.step++;
      if (film.step > film.until) {
        stopFilmato();
        return;
      }
      film.steps[film.step]?.enter?.();
    }
    film.steps[film.step]?.tick?.(film.t);
  }

  return {
    group,
    data,
    stations,
    tokens: [],
    guide: { fig: guide, name: 'La Professoressa', position: guidePos, yaw: guideYaw, talking: false, lines: data.intro },
    spawn: SPAWN4.clone(),
    spawnHeading: 0,
    exit: { position: new THREE.Vector3(0, 0, HALL4.z1 - 2.4), radius: 6, label: 'Fine del percorso' },
    bounds: { minX: -15.2, maxX: 15.2, minZ: HALL4.z0 + 0.8, maxZ: HALL4.z1 - 0.8 },
    cameraBounds: { minX: -15, maxX: 15, minY: 2, maxY: 17.8, minZ: HALL4.z0 + 1, maxZ: HALL4.z1 - 1 },
    colliders: [
      ...stations.map((s) => ({ minX: s.position.x - 1, maxX: s.position.x + 1, minZ: s.position.z - 1, maxZ: s.position.z + 1 })),
      { minX: guidePos.x - 0.8, maxX: guidePos.x + 0.8, minZ: guidePos.z - 0.8, maxZ: guidePos.z + 0.8 },
      { minX: -5, maxX: 5, minZ: 15.3, maxZ: 17.6 },                     // cattedra
      { minX: -11.6, maxX: -9, minZ: -5.6, maxZ: -2.4 },                 // lavagna attention
      // gradoni dell'anfiteatro (corridoio centrale libero)
      ...ROWS.slice(0, 3).map((row) => (
        { minX: -11.2, maxX: -1.4, minZ: row.z - 1.3, maxZ: row.z + 1.3 }
      )),
      ...ROWS.slice(0, 3).map((row) => (
        { minX: 1.4, maxX: 11.2, minZ: row.z - 1.3, maxZ: row.z + 1.3 }
      )),
      { minX: -11.2, maxX: 11.2, minZ: ROWS[3].z - 1.3, maxZ: ROWS[3].z + 1.3 },
    ],
    startDemo,
    startFilmato,
    stopFilmato,
    get demoActive() {
      return demo.active;
    },
    get aulaNumber() {
      return demo.active ? demo.aula : film.aula;
    },
    get filmActive() {
      return film.active;
    },
    get filmStep() {
      return film.step;
    },
    get demoStep() {
      return demo.step;
    },
    get debugResult() {
      return resultData;
    },
    /** Durante la demo (o il filmato) la camera non segue il giocatore: tre regie
        a seconda del passo — il token in viaggio, la chiamata, la decodifica. */
    updateCinematic(dt, t, camera) {
      if (film.active) {
        // nel filmato la scena è sempre l'aula: cravale alto su lavagna e classe
        camera.position.lerp(_camA, 1 - Math.exp(-dt * 2.2));
        camera.lookAt(_camLookA);
        return;
      }
      if (demo.step >= 16) {
        // decodifica: il pannello con i candidati e la parola
        camera.position.lerp(_camC, 1 - Math.exp(-dt * 2.2));
        camera.lookAt(_camLookC);
        return;
      }
      if (demo.step >= 6) {
        // chiamata degli studenti: angolo alto su lavagna e classe
        camera.position.lerp(_camA, 1 - Math.exp(-dt * 2.2));
        camera.lookAt(_camLookA);
        return;
      }
      if (tokenMesh.visible) {
        // il token in viaggio, seguito dall'alto
        _camB.copy(tokenMesh.position);
        _camB.x += 9;
        _camB.y = tokenMesh.position.y + 8.5;
        _camB.z = Math.max(tokenMesh.position.z + 5, -10.5);
        camera.position.lerp(_camB, 1 - Math.exp(-dt * 2.6));
        camera.lookAt(tokenMesh.position.x, tokenMesh.position.y, tokenMesh.position.z);
        return;
      }
      camera.position.lerp(_camA, 1 - Math.exp(-dt * 2));
      camera.lookAt(_camLookA);
    },

    update(dt, t, playerPos, camera) {
      const showreel = demo.active || film.active;
      if (showreel && camera) this.updateCinematic(dt, t, camera);
      tickDemo(dt, t);
      tickFilmato(dt);
      // indicatore AULA N nell'HUD: sempre leggibile, qualunque inquadratura
      const chip = aulaChip;
      if (chip) {
        chip.hidden = !showreel;
        const n = demo.active ? demo.aula : film.aula;
        if (chipNum.textContent !== String(n)) chipNum.textContent = n;
      }
      void afterDemo;
      for (const s of stations) {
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

const _camA = new THREE.Vector3(-9, 16.5, -8);        // cravale alto: l'aula intera, lavagna compresa
const _camLookA = new THREE.Vector3(0, 4, 14);
const _camC = new THREE.Vector3(2.5, 7, 11.5);        // decodifica: il pannello dei candidati
const _camLookC = new THREE.Vector3(9, 4.5, 21);
const _camB = new THREE.Vector3();

function faceNearby(fig, origin, restYaw, playerPos, dt, range = 9) {
  const dx = playerPos.x - origin.x;
  const dz = playerPos.z - origin.z;
  const target = dx * dx + dz * dz < range * range ? Math.atan2(dx, dz) : restYaw;
  fig.group.rotation.y += shortAngle(target - fig.group.rotation.y) * Math.min(1, dt * 4.5);
}

function shortAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
