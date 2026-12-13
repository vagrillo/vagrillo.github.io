import * as THREE from 'three';
import { token, col } from '../core/palette.js';
import { canvasTexture, chip, fitFont, panel } from '../core/text3d.js';
import { PartBag } from '../core/merge.js';
import { createMinifig } from '../entities/minifig.js';
import { moduleAttention } from './room2.js';
import { ROOMS } from '../content/chapters.js';

const HALF_PI = Math.PI / 2;
const T = token;

/* ───────────────────────── Misure Sala 3 ─────────────────────────
 * Lo schema «in piano» di un MoE: il token entra, attraversa attenzione,
 * router ed esperti, e in fondo diventa previsione. Cinque stazioni.
 * x: -14 (muro ovest) … +14 (muro est)   z: -44 (ingresso) … +26 (uscita)
 */
export const HALL3 = { x0: -14, x1: 14, z0: -44, z1: 26, h: 18 };

const SAND = '--c3d-sand';
const SAND_D = '--c3d-sand-dark';
const WARM = '--c3d-outline-warm';

const SPAWN3 = new THREE.Vector3(-1.5, 0, -28);
const STATION_X = 4;
const CONVEYOR_X = -9;
const stationZ = (i, n) => -22 + i * (30 / Math.max(n - 1, 1));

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
      ctx.fillText('SALA 3', 64, 220);
      ctx.fillStyle = T('--navy-500');
      ctx.fillRect(560, 88, 4, 208);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, 'IL MOE IN PIANO', 700, 'Poppins', 110, 900);
      ctx.fillText('IL MOE IN PIANO', 624, 170);
      fitFont(ctx, 'LO SCHEMA DI QWEN4-35B-A3B', 700, 'Poppins', 84, 900);
      ctx.fillText('LO SCHEMA DI QWEN4-35B-A3B', 624, 290);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 180px Poppins';
      ctx.fillText('ROUTER → ESPERTI', 768, 230);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = '600 46px "Open Sans"';
      ctx.fillText('ogni parola convoca la propria squadra', 768, 306);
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
    ctx.fillText('SALA 4', 64, 130);
    ctx.font = '600 54px "Open Sans"';
    ctx.fillText('in costruzione: dentro Qwen4', 64, 220);
  };
}

/* ───────────────────────── Moduli 3D delle stazioni ───────────────────────── */

function moduleToken(bag, extras) {
  // il token: uno zaino luminoso pronto per il viaggio
  bag.add(new THREE.BoxGeometry(1.15, 1.15, 1.15), '--cyan-400', 0, 4.2, 0);
  bag.add(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 12), '--gold-500', 0, 4.95, 0);
  // scia: tre cubi sempre più piccoli dietro
  for (let k = 1; k <= 3; k++) {
    bag.add(new THREE.BoxGeometry(1.15 - k * 0.24, 1.15 - k * 0.24, 0.3), '--navy-600', 0.5 + k * 0.55, 4.2, 0);
  }
  const label = makeLabel('token = numeri', '--cyan-400');
  label.position.set(0, 6.3, 0);
  extras.push(label);
}

function moduleRouter(bag, extras) {
  // il direttore: piramide in cima che distribuisce 4 direzioni
  bag.add(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 20), '--gold-500', 0, 4.1, 0);
  bag.add(new THREE.ConeGeometry(1.15, 1.9, 4), '--gold-100', 0, 5.3, 0, 1, 1, 1, 0, Math.PI / 4, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const dir = new THREE.Vector3(Math.cos(a), -0.5, Math.sin(a)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    bag.addOriented(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8), '--cyan-500', Math.cos(a) * 0.9, 4.7, Math.sin(a) * 0.9, q, 1, 1, 1);
    bag.add(new THREE.BoxGeometry(0.55, 0.55, 0.55), '--navy-600', Math.cos(a) * 2.3, 3.5, Math.sin(a) * 2.3);
  }
  const label = makeLabel('sceglie la squadra', '--gold-300');
  label.position.set(0, 6.7, 0);
  extras.push(label);
}

function moduleEsperti(bag, extras) {
  // la griglia 12×12 (nelle proporzioni della griglia 256) con squadra accesa
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 12; c++) {
      const i = r * 12 + c;
      const lit = [13, 26, 39, 52, 65, 78, 91, 104].includes(i);
      const shared = i === 66;
      bag.add(new THREE.BoxGeometry(0.4, 0.4, 0.4),
        shared ? '--gold-500' : lit ? '--cyan-400' : '--navy-600',
        (c - 5.5) * 0.5, 3.5 + r * 0.42, 0);
    }
  }
  const label = makeLabel('256 + 1', '--gold-500');
  label.position.set(0, 9.3, 0);
  extras.push(label);
}

function moduleA3B(bag, extras) {
  // 35B totali (blocco grande) vs ~3B attivi (cubetto oro): l'iceberg
  bag.add(new THREE.BoxGeometry(2.9, 2.9, 2.9), '--navy-600', -0.3, 4.4, 0);
  bag.add(new THREE.BoxGeometry(0.95, 0.95, 0.95), '--gold-500', 1.7, 3.5, 1.2);
  bag.add(new THREE.BoxGeometry(0.5, 6.6, 0.5), '--navy-800', -0.3, 3.2, -2.1);
  const l1 = makeLabel('35B totali', '--navy-100' in {} ? '--gold-100' : '--gold-100', 1.9);
  l1.position.set(-0.3, 6.6, 0);
  const l2 = makeLabel('~3B attivi', '--gold-500', 1.9);
  l2.position.set(1.7, 4.7, 1.2);
  extras.push(l1, l2);
}

/** Il ritmo 3:1: 10 gruppi da 4 lastre (3 navy + 1 ciano più alta) */
function moduleStrati(bag, extras) {
  for (let g = 0; g < 10; g++) {
    const gx = -2.2 + (g % 5) * 1.1;
    const gz = Math.floor(g / 5) * 1.3 - 0.6;
    for (let k = 0; k < 4; k++) {
      const full = k === 3;
      bag.add(new THREE.BoxGeometry(0.34, full ? 1.5 : 1.0, 0.34),
        full ? '--cyan-400' : '--navy-600', gx, 3.6 + k * 0.36, gz);
    }
  }
  const label = makeLabel('3 veloci + 1 completa', '--cyan-400', 2.4);
  label.position.set(0, 7.6, -0.6);
  extras.push(label);
}

/** Il layer n-gram: un dizionario spesso con le righe consultate accese */
function moduleNgram(bag, extras) {
  for (let r = 0; r < 8; r++) {
    bag.add(new THREE.BoxGeometry(2.4, 0.3, 1.1), r % 2 ? '--navy-600' : '--navy-700', 0, 3.4 + r * 0.42, 0);
    if (r === 2 || r === 5) {
      bag.add(new THREE.BoxGeometry(0.8, 0.36, 1.2), '--gold-500', -0.7, 3.4 + r * 0.42, 0);
      bag.add(new THREE.BoxGeometry(0.8, 0.36, 1.2), '--cyan-400', 0.7, 3.4 + r * 0.42, 0);
    }
  }
  const label = makeLabel('20,5B · 16 righe', '--gold-300', 2.2);
  label.position.set(0, 7.3, 0);
  extras.push(label);
}

const MODULES = {
  TOKEN: moduleToken,
  ATTENTION: moduleAttention,
  ROUTER: moduleRouter,
  STRATI: moduleStrati,
  NGRAM: moduleNgram,
  ESPERTI: moduleEsperti,
  A3B: moduleA3B,
};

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

/* ───────────────────────── Struttura della sala ───────────────────────── */

function buildHall3(kit, flat, group) {
  const { x0, x1, z0, z1, h } = HALL3;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;

  kit.floor('--c3d-floor-a', '--c3d-floor-b', x0 - 2, z0 - 2, x1 + 2, z1 + 2, { tile: 2, y: -0.4 });

  for (const sign of [-1, 1]) {
    const x = sign < 0 ? x0 - 1 : x1 + 1;
    kit.wall(SAND, SAND_D, x, z0 - 2, x, z1 + 2, 0, h, { thickness: 2, seed: 30 + sign });
    for (let z = z0 + 5; z <= z1 - 5; z += 9) {
      kit.box('--navy-800', x + sign * 0.1, h * 0.62, z, 0.3, 4.2, 1.4);
      kit.brick('--gold-500', x + sign * 0.1, h * 0.62 + 2.6, z, 0.6, 1.8, { h: 0.4 });
    }
  }
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? z0 - 1 : z1 + 1;
    const inner = -sign * 0.1;
    kit.wall(SAND, SAND_D, x0, z, -5, z, 0, h, { thickness: 2, seed: 32 + sign });
    kit.wall(SAND, SAND_D, 5, z, x1, z, 0, h, { thickness: 2, seed: 34 + sign });
    kit.wall(SAND, SAND_D, -5, z, 5, z, 10, h, { thickness: 2, seed: 36 + sign });
    kit.brick('--gold-500', 0, 10, z, 11, 2.6, { h: 0.6 });
    kit.box('--navy-900', 0, 5, z, 10, 10, 0.6);
    kit.box('--navy-700', 0, 5, z + inner, 0.22, 10, 0.7);
  }

  // nastro dei token (come nella Sala 2: qui i token "viaggiano" per lo schema)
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

/* ───────────────────────── Costruzione ───────────────────────── */

export function buildRoom3(kit, flat, group, data = ROOMS[2]) {
  buildHall3(kit, flat, group);

  const FLAGS = ['--gold-300', '--cyan-400', '--gold-500', '--mint-200', '--pink-200'];
  for (const z of [-24, -12, 0, 12]) group.add(bunting(z, FLAGS, 14.6, 6.2, -12, 12));

  const BANNER = { w: 16, h: 4.2, radius: 0.5, px: 104, outline: 0 };
  const bf = panel({ ...BANNER, draw: drawBanner('front') });
  bf.position.set(0, 12.5, HALL3.z0 + 7);
  bf.rotation.y = Math.PI;
  const bb = panel({ ...BANNER, draw: drawBanner('back') });
  bb.position.set(0, 12.5, HALL3.z0 + 7.6);
  group.add(bf, bb);

  const notice = panel({ w: 9, h: 2.5, radius: 0.4, px: 96, outline: 0, draw: drawNotice() });
  notice.position.set(0, 12.5, HALL3.z1 + 1.6);
  notice.rotation.y = Math.PI;
  group.add(notice);
  for (const x of [-3, 3]) {
    kit.box('--navy-800', x, 1.6, HALL3.z1 - 2.6, 0.5, 3.2, 1.6);
    kit.box(x > 0 ? '--yellow-500' : '--navy-900', x, 3.3, HALL3.z1 - 2.6, 0.8, 0.6, 1.9);
  }

  const tokenGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  const tokenMats = ['--cyan-400', '--gold-500', '--green-500'].map((c) =>
    new THREE.MeshBasicMaterial({ color: col(c), toneMapped: false }));
  const tokens = [];
  for (let i = 0; i < 16; i++) {
    const t = new THREE.Mesh(tokenGeo, tokenMats[i % 3]);
    t.position.set(CONVEYOR_X + (i % 3 - 1) * 1.1, 1.15, HALL3.z0 + 4 + (i / 16) * (HALL3.z1 - HALL3.z0 - 8));
    group.add(t);
    tokens.push(t);
  }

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
    (MODULES[st.id] || moduleToken)(bag, extras);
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

  const guidePos = new THREE.Vector3(-4.5, 0, -26.5);
  const guideYaw = Math.atan2(SPAWN3.x - guidePos.x, SPAWN3.z - guidePos.z);
  const guide = createMinifig(data.guide);
  guide.group.position.copy(guidePos);
  guide.group.rotation.y = guideYaw;
  group.add(guide.group);

  return {
    group,
    data,
    stations,
    tokens,
    guide: { fig: guide, name: 'La Guida', position: guidePos, yaw: guideYaw, talking: false, lines: data.intro },
    spawn: SPAWN3.clone(),
    spawnHeading: 0,
    exit: { position: new THREE.Vector3(0, 0, HALL3.z1 - 3), radius: 6, label: 'Fine del percorso' },
    bounds: { minX: -13.2, maxX: 13.2, minZ: HALL3.z0 + 0.8, maxZ: HALL3.z1 - 0.8 },
    cameraBounds: { minX: -13, maxX: 13, minY: 2, maxY: 16.4, minZ: HALL3.z0 + 1, maxZ: HALL3.z1 - 1 },
    colliders: [
      ...stations.map((s) => ({ minX: STATION_X - 2, maxX: STATION_X + 2, minZ: s.position.z - 2, maxZ: s.position.z + 2 })),
      ...stations.map((s) => ({ minX: s.npcPos.x - 0.8, maxX: s.npcPos.x + 0.8, minZ: s.npcPos.z - 0.8, maxZ: s.npcPos.z + 0.8 })),
      { minX: guidePos.x - 0.8, maxX: guidePos.x + 0.8, minZ: guidePos.z - 0.8, maxZ: guidePos.z + 0.8 },
      { minX: -4.6, maxX: 4.6, minZ: HALL3.z1 - 4, maxZ: HALL3.z1 - 1.6 },
    ],
    update(dt, t, playerPos) {
      for (const tok of tokens) {
        tok.position.z += dt * 4.5;
        tok.position.y = 1.15 + Math.sin(t * 2.4 + tok.position.z * 0.4) * 0.1;
        tok.rotation.y += dt * 1.6;
        if (tok.position.z > HALL3.z1 - 2) tok.position.z = HALL3.z0 + 3;
      }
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
