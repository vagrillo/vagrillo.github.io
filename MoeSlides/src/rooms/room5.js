import * as THREE from 'three';
import { token, col } from '../core/palette.js';
import { toon } from '../core/materials.js';
import { chip, fitFont, panel } from '../core/text3d.js';
import { PartBag } from '../core/merge.js';
import { createMinifig } from '../entities/minifig.js';
import { ROOMS } from '../content/chapters.js';

const HALF_PI = Math.PI / 2;
const T = token;

/* ───────────────────────── Misure Sala 5 ─────────────────────────
 * Il laboratorio di ricerca: l'idea dell'espansione, dove si applica e
 * i risultati del paper su Zenodo.
 * x: -13 … +13   z: -34 (ingresso) … +22 (poster del paper)
 */
export const HALL5 = { x0: -13, x1: 13, z0: -34, z1: 22, h: 18 };

const SAND = '--c3d-sand';
const SAND_D = '--c3d-sand-dark';
const WARM = '--c3d-outline-warm';

const SPAWN5 = new THREE.Vector3(-1.5, 0, -30);
const STATION_X = 4;
const stationZ = (i, n) => -20 + i * (32 / Math.max(n - 1, 1));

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
      ctx.fillText('SALA 5', 64, 220);
      ctx.fillStyle = T('--navy-500');
      ctx.fillRect(560, 88, 4, 208);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, 'L\u2019ESPANSIONE', 700, 'Poppins', 120, 900);
      ctx.fillText('L\u2019ESPANSIONE', 624, 170);
      fitFont(ctx, 'E I RISULTATI DEL PAPER', 700, 'Poppins', 84, 900);
      ctx.fillText('E I RISULTATI DEL PAPER', 624, 290);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 170px Poppins';
      ctx.fillText('8 → 16', 768, 230);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = '600 46px "Open Sans"';
      ctx.fillText('più esperti solo quando il router è indeciso', 768, 306);
      ctx.textAlign = 'left';
    }
  };
}

/** Il poster del paper su Zenodo, appeso alla parete nord. */
function drawPaperPoster() {
  return (ctx, w, h) => {
    ctx.fillStyle = T('--white');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = T('--c3d-wood-dark');
    ctx.lineWidth = w * 0.02;
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    // sigillo zenodo
    ctx.fillStyle = T('--navy-800');
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.12, h * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = T('--gold-400');
    ctx.font = `800 ${h * 0.055}px Poppins`;
    ctx.fillText('ZENODO', w * 0.5, h * 0.135);
    // titolo
    ctx.fillStyle = T('--navy-900');
    ctx.font = `800 ${h * 0.058}px Poppins`;
    const t1 = 'Layer-Scoped Expert-Budget Expansion';
    const t2 = 'Less Reasoning Tokens at Matched Accuracy';
    fitFont(ctx, t1, 800, 'Poppins', h * 0.062, w * 0.9);
    ctx.fillText(t1, w * 0.5, h * 0.27);
    fitFont(ctx, t2, 800, 'Poppins', h * 0.062, w * 0.9);
    ctx.fillText(t2, w * 0.5, h * 0.33);
    ctx.font = `400 ${h * 0.038}px "Open Sans"`;
    ctx.fillStyle = T('--ink-2') || '#5F6B78';
    ctx.fillText('MMLU-Pro · 714 domande · Qwen3.6-35B-A3B', w * 0.5, h * 0.4);
    // tre statistiche
    const stats = [
      ['−8,5%', 'token di reasoning', T('--cyan-700')],
      ['−10,9%', 'latenza', T('--teal-700')],
      ['84,5%', 'accuratezza (≈ 84,0%)', T('--gold-600')],
    ];
    stats.forEach(([big, small, color], i) => {
      const x = w * (0.2 + i * 0.3);
      ctx.fillStyle = color;
      ctx.font = `800 ${h * 0.095}px Poppins`;
      ctx.fillText(big, x, h * 0.56);
      ctx.fillStyle = T('--ink-2') || '#5F6B78';
      ctx.font = `400 ${h * 0.036}px "Open Sans"`;
      const words = small.split(' ');
      ctx.fillText(words.slice(0, 2).join(' '), x, h * 0.615);
      if (words.length > 2) ctx.fillText(words.slice(2).join(' '), x, h * 0.65);
    });
    // DOI
    ctx.fillStyle = T('--navy-900');
    ctx.font = `700 ${h * 0.04}px "Open Sans"`;
    ctx.fillText('DOI 10.5281/zenodo.22255483 · settembre 2026', w * 0.5, h * 0.78);
    ctx.fillStyle = T('--ink-2') || '#5F6B78';
    ctx.font = `400 ${h * 0.036}px "Open Sans"`;
    ctx.fillText(' AgrillaMoE: instradamento modificabile in esecuzione, senza toccare i pesi', w * 0.5, h * 0.85);
    ctx.textAlign = 'left';
  };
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

/* ───────────────────────── Sculture delle stazioni ───────────────────────── */

/** IDEA: la scala dell'espansione — 8 esperti accesi e 8 in attesa, con la barra della perplessità */
function moduleIdea(bag, extras) {
  bag.add(new THREE.BoxGeometry(3.4, 0.4, 1.2), '--navy-600', -0.6, 3.4, 0);
  bag.add(new THREE.BoxGeometry(3.4, 0.4, 1.2), '--cyan-400', 0.6, 5.4, 0);
  // freccia di salita
  bag.add(new THREE.BoxGeometry(0.16, 1.7, 0.16), '--gold-500', 0, 4.4, 0.9);
  bag.add(new THREE.ConeGeometry(0.35, 0.7, 10), '--gold-500', 0, 5.4, 0.9);
  const label = makeLabel('8 → 16', '--mint-200', 2);
  label.position.set(0, 6.6, 0);
  extras.push(label);
}

/** SOLO-FULL: il ritmo 3:1 con le aule full attention cerchiate d'oro */
function moduleSoloFull(bag, extras) {
  for (let g = 0; g < 10; g++) {
    const gx = -2.2 + (g % 5) * 1.1;
    const gz = Math.floor(g / 5) * 1.3 - 0.6;
    for (let k = 0; k < 4; k++) {
      const full = k === 3;
      bag.add(new THREE.BoxGeometry(0.34, full ? 1.5 : 1.0, 0.34),
        full ? '--cyan-400' : '--navy-600', gx, 3.6 + k * 0.36, gz);
    }
  }
  const label = makeLabel('10 aule su 40', '--cyan-400', 2.2);
  label.position.set(0, 7.8, -0.6);
  extras.push(label);
}

/** ZENODO: il paper — due pagine aperte con il sigillo */
function moduleZenodo(bag, extras) {
  bag.add(new THREE.BoxGeometry(2.2, 0.14, 2.9), '--white', -0.62, 3.7, 0, 1, 1, 1, 0, 0.3, 0);
  bag.add(new THREE.BoxGeometry(2.2, 0.14, 2.9), '--white', 0.62, 3.7, 0, 1, 1, 1, 0, -0.3, 0);
  bag.add(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 24), '--navy-800', 0, 4, -0.2);
  bag.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 24), '--gold-500', 0, 4.03, -0.2);
  bag.add(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 10), '--c3d-wood-dark', 0, 3, -0.2);
  const label = makeLabel('DOI 10.5281', '--gold-100', 2);
  label.position.set(0, 6.2, 0);
  extras.push(label);
}

const MODULES = { IDEA: moduleIdea, 'SOLO-FULL': moduleSoloFull, ZENODO: moduleZenodo };

/* ───────────────────────── Struttura ───────────────────────── */

function buildHall5(kit, flat, group) {
  const { x0, x1, z0, z1, h } = HALL5;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;

  kit.floor('--c3d-floor-a', '--c3d-floor-b', x0 - 2, z0 - 2, x1 + 2, z1 + 2, { tile: 2, y: -0.4 });

  for (const sign of [-1, 1]) {
    const x = sign < 0 ? x0 - 1 : x1 + 1;
    kit.wall(SAND, SAND_D, x, z0 - 2, x, z1 + 2, 0, h, { thickness: 2, seed: 60 + sign });
    for (let z = z0 + 5; z <= z1 - 5; z += 9) {
      kit.box('--navy-800', x + sign * 0.1, h * 0.62, z, 0.3, 4.2, 1.4);
      kit.brick('--gold-500', x + sign * 0.1, h * 0.62 + 2.6, z, 0.6, 1.8, { h: 0.4 });
    }
  }
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? z0 - 1 : z1 + 1;
    const inner = -sign * 0.1;
    kit.wall(SAND, SAND_D, x0, z, -5, z, 0, h, { thickness: 2, seed: 62 + sign });
    kit.wall(SAND, SAND_D, 5, z, x1, z, 0, h, { thickness: 2, seed: 64 + sign });
    kit.wall(SAND, SAND_D, -5, z, 5, z, 10, h, { thickness: 2, seed: 66 + sign });
    kit.brick('--gold-500', 0, 10, z, 11, 2.6, { h: 0.6 });
    kit.box('--navy-900', 0, 5, z, 10, 10, 0.6);
  }

  flat.box('--c3d-roof-dark', 0, h + 0.8, zc, 30, 1.6, len + 4);
  const slope = Math.atan2(5, 15);
  flat.obox('--c3d-roof', -7.5, 21.2, zc, 16.6, 1.2, len + 4, 0, 0, slope);
  flat.obox('--c3d-roof', 7.5, 21.2, zc, 16.6, 1.2, len + 4, 0, 0, -slope);
  flat.box('--c3d-roof-dark', 0, 24, zc, 2.4, 0.8, len + 4.4);
  for (let i = 0; i < 5; i++) {
    const width = 30 * (1 - (i + 0.5) / 5);
    for (const sign of [-1, 1]) flat.box(SAND, 0, h + 1.6 + 0.96 * (i + 0.5), sign < 0 ? z0 + 1 : z1 - 1, width, 0.96, 2);
  }
  for (let z = z0 + 3; z <= z1 - 3; z += 4.4) flat.box('--c3d-wood', 0, 17.6, z, 29, 1.2, 1.2);
}

/** Il poster del paper: pannello grande con cornice di legno. */
function makePoster() {
  const p = panel({
    w: 10, h: 6.8, radius: 0.22, depth: 0.18, px: 96, outline: 0, frame: '--c3d-wood-dark',
    draw: drawPaperPoster(),
  });
  return p;
}

/* ───────────────────────── Costruzione ───────────────────────── */

export function buildRoom5(kit, flat, group, data = ROOMS[4]) {
  buildHall5(kit, flat, group);

  const FLAGS = ['--mint-200', '--cyan-400', '--gold-300', '--pink-200'];
  for (const z of [-22, -10, 2, 14]) {
    const pos = [];
    const colA = [];
    const N = 16;
    const c = new THREE.Color();
    const yAt = (t) => 14.6 - 6 * t * (1 - t);
    const xAt = (t) => -11 + 22 * t;
    for (let i = 0; i < N; i++) {
      c.set(T(FLAGS[i % FLAGS.length]));
      const tri = [
        [xAt((i + 0.08) / N), yAt((i + 0.08) / N)], [xAt((i + 0.92) / N), yAt((i + 0.92) / N)], [xAt((i + 0.5) / N), yAt((i + 0.5) / N) - 1.1],
      ];
      for (const [x, y] of tri) {
        pos.push(x, y, z);
        colA.push(c.r, c.g, c.b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  const BANNER = { w: 15, h: 4.2, radius: 0.5, px: 104, outline: 0 };
  const bf = panel({ ...BANNER, draw: drawBanner('front') });
  bf.position.set(0, 12.5, HALL5.z0 + 7);
  bf.rotation.y = Math.PI;
  const bb = panel({ ...BANNER, draw: drawBanner('back') });
  bb.position.set(0, 12.5, HALL5.z0 + 7.6);
  group.add(bf, bb);

  // il poster del paper, parete nord
  const poster = makePoster();
  poster.position.set(0, 10, HALL5.z1 + 0.6);
  group.add(poster);

  const stations = data.stations.map((st, i) => {
    const z = stationZ(i, data.stations.length);
    const x = STATION_X;
    const ped = new PartBag();
    ped.add(new THREE.BoxGeometry(3.4, 3.4, 3.4), '--c3d-stone', 0, 0, 0, 1, 1, 1, 0, 0, 0);
    ped.add(new THREE.BoxGeometry(2.4, 2.4, 2.4), '--c3d-sand-light', 0, 0.6, 0, 1, 1, 1, 0, 0, 0);
    ped.add(new THREE.BoxGeometry(3.2, 3.2, 3.2), '--c3d-stone', 0, 2.9, 0, 1, 1, 1, 0, 0, 0);
    const pedestal = ped.build({ outlineToken: WARM });
    pedestal.position.set(x, 0, z);
    group.add(pedestal);

    const bag = new PartBag();
    const extras = [];
    (MODULES[st.id] || moduleIdea)(bag, extras);
    const moduleMesh = bag.build({ outlineToken: WARM, castShadow: false, receiveShadow: false });
    const module = new THREE.Group();
    module.add(moduleMesh);
    for (const e of extras) module.add(e);
    module.position.set(x, 0, z);
    module.rotation.y = -HALF_PI;
    group.add(module);

    const board = panel({ w: 7.2, h: 4.7, px: 128, outline: 0, draw: drawComponentBoard(st) });
    board.position.set(x, 8.6, z);
    board.rotation.y = -HALF_PI;
    group.add(board);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.7, 44).rotateX(-HALF_PI),
      new THREE.MeshBasicMaterial({ color: col('--cyan-400'), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }),
    );
    ring.position.set(x, 0.09, z);
    ring.visible = false;
    group.add(ring);

    const npc = createMinifig(st.npc);
    const npcPos = new THREE.Vector3(x - 2.6, 0, z + 2.9);
    const npcYaw = HALF_PI + 0.3;
    npc.group.position.copy(npcPos);
    npc.group.rotation.y = npcYaw;
    group.add(npc.group);

    return {
      index: i, data: st, module, ring, npc, npcPos, npcYaw, talking: false,
      position: new THREE.Vector3(x, 0, z),
      anchor: new THREE.Vector3(x, 7.4, z),
    };
  });

  const guidePos = new THREE.Vector3(-4.5, 0, -28.5);
  const guideYaw = Math.atan2(SPAWN5.x - guidePos.x, SPAWN5.z - guidePos.z);
  const guide = createMinifig(data.guide);
  guide.group.position.copy(guidePos);
  guide.group.rotation.y = guideYaw;
  group.add(guide.group);

  return {
    group,
    data,
    stations,
    tokens: [],
    guide: { fig: guide, name: 'La Ricercatrice', position: guidePos, yaw: guideYaw, talking: false, lines: data.intro },
    spawn: SPAWN5.clone(),
    spawnHeading: 0,
    exit: { position: new THREE.Vector3(0, 0, HALL5.z1 - 3), radius: 6, label: 'Fine del percorso' },
    bounds: { minX: -12.2, maxX: 12.2, minZ: HALL5.z0 + 0.8, maxZ: HALL5.z1 - 0.8 },
    cameraBounds: { minX: -12, maxX: 12, minY: 2, maxY: 16.4, minZ: HALL5.z0 + 1, maxZ: HALL5.z1 - 1 },
    colliders: [
      ...stations.map((s) => ({ minX: STATION_X - 2, maxX: STATION_X + 2, minZ: s.position.z - 2, maxZ: s.position.z + 2 })),
      ...stations.map((s) => ({ minX: s.npcPos.x - 0.8, maxX: s.npcPos.x + 0.8, minZ: s.npcPos.z - 0.8, maxZ: s.npcPos.z + 0.8 })),
      { minX: guidePos.x - 0.8, maxX: guidePos.x + 0.8, minZ: guidePos.z - 0.8, maxZ: guidePos.z + 0.8 },
    ],
    update(dt, t, playerPos) {
      for (const s of stations) {
        if (s.module) s.module.rotation.y = -HALF_PI + Math.sin(t * 0.7 + s.index) * 0.12;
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

function faceNearby(fig, origin, restYaw, playerPos, dt, range = 9) {
  const dx = playerPos.x - origin.x;
  const dz = playerPos.z - origin.z;
  const target = dx * dx + dz * dz < range * range ? Math.atan2(dx, dz) : restYaw;
  fig.group.rotation.y += shortAngle(target - fig.group.rotation.y) * Math.min(1, dt * 4.5);
}

function shortAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
