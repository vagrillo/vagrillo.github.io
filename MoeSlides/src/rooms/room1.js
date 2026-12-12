import * as THREE from 'three';
import { token } from '../core/palette.js';
import { unlit } from '../core/materials.js';
import { PartBag } from '../core/merge.js';
import { canvasTexture, chip, fitFont, panel, roundRect } from '../core/text3d.js';
import { createMinifig } from '../entities/minifig.js';
import { createEmblem } from '../world/emblems.js';
import { ROOMS } from '../content/chapters.js';

const T = token;
const SAND = '--c3d-sand';
const SAND_D = '--c3d-sand-dark';
const HALF_PI = Math.PI / 2;

/* ───────────────────────── Misura della sala ─────────────────────────
 * x: -11 (colonnato) … +11 (parete della timeline)   z: -46 (ingresso) … +38 (uscita)
 * 1 unità = passo di un perno LEGO; una minifigure è alta 4.88u.
 * La zona d'ingresso (a sud) è più lunga perché la camera abbia spazio per stare
 * dietro al personaggio fin dal primo fotogramma. */
export const HALL = { x0: -11, x1: 11, z0: -46, z1: 38, h: 16 };

const SPACING = 9;                                 // distanza tra due tappe
const AXIS = 4.5;                                  // centro della timeline lungo z
const SPAWN = new THREE.Vector3(1.2, 0, -30);      // punto d'ingresso, davanti alla Guida
const stationZ = (i, n) => (i - (n - 1) / 2) * SPACING + AXIS;
const HALL_STATIONS = ROOMS[0].stations.length;

/* ───────────────────────── Disegni dei pannelli ───────────────────────── */

function sticker(ctx, text, x, y, size, maxW) {
  fitFont(ctx, text, 800, 'Poppins', size, maxW);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = T('--tan-600');
  ctx.lineWidth = size * 0.17;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = T('--cream');
  ctx.fillText(text, x, y);
}

/** Scheda sulla parete: anno grande, titolo, autori, una battuta. Layout di riferimento 1024×666. */
function drawStationBoard(st) {
  return (ctx, w) => {
    const s = w / 1024;
    ctx.scale(s, s);
    const W = 1024;
    ctx.fillStyle = T('--navy-800');
    ctx.fillRect(0, 0, W, 666);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = T('--gold-100');
    fitFont(ctx, st.year, 800, 'Poppins', 184, 640);
    ctx.fillText(st.year, 64, 208);

    // chip dell'epoca, allineato a destra
    ctx.font = '700 30px Poppins';
    const label = st.era.toUpperCase();
    const cw = ctx.measureText(label).width + 44;
    chip(ctx, W - 64 - cw, 56, label, { bg: T(st.accent), fg: T('--navy-900'), size: 30, weight: 700 });

    ctx.fillStyle = '#FFFFFF';
    st.board.title.forEach((line, i) => {
      fitFont(ctx, line, 700, 'Poppins', 82, W - 128);
      ctx.fillText(line, 64, 346 + i * 96);
    });

    ctx.fillStyle = T('--navy-500');
    ctx.fillRect(64, 474, W - 128, 4);
    ctx.fillStyle = T('--on-navy-2');
    fitFont(ctx, st.board.by, 600, '"Open Sans"', 38, W - 128);
    ctx.fillText(st.board.by, 64, 544);
    ctx.fillStyle = T('--cyan-300');
    fitFont(ctx, st.board.hook, 400, '"Open Sans"', 38, W - 128);
    ctx.fillText(st.board.hook, 64, 610);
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
      ctx.font = '800 128px Poppins';
      ctx.fillText('SALA 1', 64, 258);
      ctx.fillStyle = T('--navy-500');
      ctx.fillRect(560, 88, 4, 208);
      ctx.fillStyle = '#FFFFFF';
      fitFont(ctx, 'LA STORIA DEI', 700, 'Poppins', 132, 900);
      ctx.fillText('LA STORIA DEI', 624, 196);
      fitFont(ctx, 'MIXTURE OF EXPERTS', 700, 'Poppins', 132, 900);
      ctx.fillText('MIXTURE OF EXPERTS', 624, 326);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = T('--gold-100');
      ctx.font = '800 190px Poppins';
      ctx.fillText('1991 → 2026', 768, 244);
      ctx.fillStyle = T('--on-navy-2');
      ctx.font = '600 50px "Open Sans"';
      ctx.fillText('trentacinque anni di Mixture of Experts in tre tappe', 768, 330);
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
    ctx.font = '800 116px Poppins';
    ctx.fillText('SALA 2', 64, 150);
    ctx.font = '600 62px "Open Sans"';
    ctx.fillText('in costruzione: prossima tappa del viaggio', 64, 240);
  };
}

/** Anno su disco dorato, incastonato nella linea del tempo sul pavimento. */
function yearMedallion(year) {
  const tex = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = T('--gold-400');
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = T('--navy-800');
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.fillStyle = T('--navy-900');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, year, 800, 'Poppins', 78, 168);
    ctx.fillText(year, 128, 134);
  });
  const mesh = new THREE.Mesh(
    // rigirato: l'anno si legge camminando verso nord, come una scritta sulla strada
    new THREE.CircleGeometry(1.3, 36).rotateX(-Math.PI / 2).rotateY(Math.PI),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  mesh.position.y = 0.07;
  return mesh;
}

/** La locandina del talk, appesa accanto all'ingresso: riprende la composizione del volantino. */
function makePoster(logos) {
  const group = panel({
    w: 5.4, h: 7.6, radius: 0.3, px: 112,
    draw: (ctx, w, h) => {
      const s = w / 512;
      ctx.scale(s, s);
      const W = 512;
      const H = 720;
      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
      sky.addColorStop(0, T('--c3d-sky-top'));
      sky.addColorStop(1, T('--c3d-sky-horizon'));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H * 0.62);
      const sea = ctx.createLinearGradient(0, H * 0.62, 0, H);
      sea.addColorStop(0, T('--c3d-sea-mid'));
      sea.addColorStop(1, T('--c3d-sea-deep'));
      ctx.fillStyle = sea;
      ctx.fillRect(0, H * 0.62, W, H * 0.38);
      // onde
      ctx.strokeStyle = T('--c3d-foam');
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const y = H * 0.68 + i * 54;
        ctx.beginPath();
        ctx.moveTo(-20 + (i % 2) * 40, y);
        ctx.bezierCurveTo(W * 0.3, y - 26, W * 0.6, y + 26, W + 20, y - 10);
        ctx.stroke();
      }
      // decorazioni: cancelletto e pallini
      ctx.strokeStyle = T('--green-500');
      ctx.lineWidth = 13;
      ctx.lineCap = 'butt';
      for (const d of [-1, 1]) {
        for (const o of [-22, 22]) {
          ctx.beginPath();
          ctx.moveTo(34 + o - d * 26, 60 + 26);
          ctx.lineTo(34 + o + d * 26, 60 - 26);
          ctx.stroke();
        }
      }
      for (const [x, y, c] of [[474, 70, '--yellow-500'], [474, 112, '--blue-500'], [440, 70, '--red-500']]) {
        ctx.fillStyle = T(c);
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      // pillola bianca con i loghi
      roundRect(ctx, 86, 40, 300, 74, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      if (logos.gdg.complete && logos.gdg.naturalWidth) ctx.drawImage(logos.gdg, 98, 52, 130, 50);
      if (logos.iis.complete && logos.iis.naturalWidth) ctx.drawImage(logos.iis, 238, 52, 136, 50);
      // titolo
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'center';
      sticker(ctx, 'TRUCCARE IL MOTORE', W / 2, 214, 62, W - 60);
      sticker(ctx, 'IN UN MODELLO', W / 2, 278, 62, W - 60);
      sticker(ctx, 'MIXTURE OF EXPERTS', W / 2, 342, 62, W - 60);
      // relatore in pillola
      ctx.font = '700 34px Poppins';
      const author = 'Vincenzo Agrillo'.toUpperCase();
      const pw = ctx.measureText(author).width + 72;
      roundRect(ctx, W / 2 - pw / 2, 372, pw, 62, 31);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = T('--navy-900');
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = T('--navy-900');
      ctx.fillText(author, W / 2, 414);
      // data ed evento
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 34px "Open Sans"';
      ctx.fillText('18 Dicembre 2026 · ore 17:35', W / 2, 482);
      ctx.font = '400 26px "Open Sans"';
      ctx.fillText('Aula Magna "G. Smiroldo" · IIS Verona Trento · Messina', W / 2, 520);
      // barra ciano
      ctx.fillStyle = T('--cyan-400');
      roundRect(ctx, 70, 560, W - 140, 92, 18);
      ctx.fill();
      ctx.fillStyle = T('--on-cyan');
      ctx.font = '700 26px "Open Sans"';
      ctx.fillText('REGISTRAZIONE OBBLIGATORIA SU:', W / 2, 600);
      ctx.font = '800 34px "Open Sans"';
      ctx.fillText('bit.ly/devfest_me2026', W / 2, 636);
    },
  });
  return group;
}

/* ───────────────────────── Struttura ───────────────────────── */

/** Le misure della sala vengono tutte da HALL: cambiando quelle, cambia tutto. */
function buildHall(kit, flat, group) {
  const { x0, x1, z0, z1, h } = HALL;
  const zc = (z0 + z1) / 2;            // centro longitudinale
  const len = z1 - z0;                 // lunghezza interna
  const COLS = 11;                     // colonne del colonnato
  const step = (len - 4) / (COLS - 1); // passo tra due colonne
  const X = x0 - 1;                    // asse del colonnato

  kit.floor('--c3d-floor-a', '--c3d-floor-b', x0 - 2, z0 - 2, x1 + 2, z1 + 2, { tile: 2, y: -0.4 });

  // parete est: la timeline
  kit.wall(SAND, SAND_D, x1 + 1, z0 - 2, x1 + 1, z1 + 2, 0, h, { thickness: 2, seed: 3 });
  kit.box('--navy-800', x1 - 0.15, 1.2, zc, 0.3, 2.4, len);
  kit.brick('--gold-500', x1 - 0.3, h - 0.8, zc, 0.6, len, { h: 0.8 });

  // pareti corte con la porta
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? z0 - 1 : z1 + 1;
    const inner = -sign * 0.1;         // verso l'interno della sala
    kit.wall(SAND, SAND_D, x0, z, -3, z, 0, h, { thickness: 2, seed: 4 + sign });
    kit.wall(SAND, SAND_D, 3, z, x1, z, 0, h, { thickness: 2, seed: 6 + sign });
    kit.wall(SAND, SAND_D, -3, z, 3, z, 9, h, { thickness: 2, seed: 8 + sign });
    kit.brick('--gold-500', 0, 9, z, 7.2, 2.6, { h: 0.6 });
    kit.box('--navy-900', 0, 4.5, z, 6, 9, 0.6);
    kit.box('--navy-700', 0, 4.5, z + inner, 0.22, 9, 0.7);
    for (const x of [-1.05, 1.05]) {
      kit.brick('--gold-500', x, 4.3, z + inner * 4, 0.4, 0.4, { h: 0.4 });   // maniglie
    }
  }

  // colonnato ovest: parapetto, colonne, archi a gradini
  kit.wall(SAND, SAND_D, X, z0 - 2, X, z1 + 2, 0, 2.4, { thickness: 1.2, seed: 10 });
  kit.brick('--gold-500', X, 2.4, zc, 1.7, len + 4, { h: 0.4 });
  const shaftGeo = new THREE.CylinderGeometry(1.0, 1.1, 8, 10);
  const columns = new PartBag();
  const STEPS = [[11.6, 1.0, 2.9], [12.6, 1.0, 2.2], [13.6, 1.0, 1.25]];
  for (let k = 0; k < COLS; k++) {
    const z = z0 + 2 + k * step;
    kit.brick('--c3d-stone', X, 0, z, 2.8, 2.8, { h: 2.4 });
    kit.brick('--c3d-sand-dark', X, 10.4, z, 2.6, 2.6, { h: 1.2 });
    columns.add(shaftGeo, '--c3d-sand-light', X, 6.4, z);
    if (k === COLS - 1) continue;
    const half = step / 2;
    for (const [y, hh, open] of STEPS) {
      for (const side of [-1, 1]) {
        kit.box(SAND, X, y + hh / 2, z + half + side * (open + half) / 2, 2, hh, half - open);
      }
    }
    kit.box(SAND, X, 15.3, z + half, 2, 1.4, step);
  }
  group.add(columns.build({ outlineToken: '--c3d-outline-warm' }));
  kit.wall(SAND, SAND_D, X, z0 - 2, X, z0 + 2, 0, h, { thickness: 2, seed: 12 });
  kit.wall(SAND, SAND_D, X, z1 - 2, X, z1 + 2, 0, h, { thickness: 2, seed: 13 });
  kit.box('--c3d-sand-dark', X, h + 0.8, zc, 2.8, 1.6, len + 4.6);

  // tetto e soffitto: non proiettano ombra, così il sole illumina la sala
  flat.box('--c3d-roof-dark', 0, h + 0.8, zc, 27.6, 1.6, len + 5.2);
  const slope = Math.atan2(4.8, 13.8);
  flat.obox('--c3d-roof', -6.9, 20.5, zc, 15.3, 1.2, len + 5.2, 0, 0, slope);
  flat.obox('--c3d-roof', 6.9, 20.5, zc, 15.3, 1.2, len + 5.2, 0, 0, -slope);
  flat.box('--c3d-roof-dark', 0, 22.9, zc, 2.2, 0.8, len + 5.4);
  for (let i = 0; i < 5; i++) {
    const width = 27.6 * (1 - (i + 0.5) / 5);
    for (const sign of [-1, 1]) flat.box(SAND, 0, h + 1.6 + 0.96 * (i + 0.5), sign < 0 ? z0 + 1 : z1 - 1, width, 0.96, 2);
  }
  for (let z = z0 + 2; z <= z1 - 2; z += 4) flat.box('--c3d-wood', 0, 15.4, z, 22.4, 1.2, 1.2);

  // linea del tempo sul pavimento, con i due terminali
  const span = (HALL_STATIONS - 1) * SPACING;
  kit.box('--navy-800', 6.2, 0.03, AXIS, 1.1, 0.06, span + 16);
  for (const s of [-1, 1]) {
    kit.box('--gold-500', 6.2, 0.035, AXIS + s * (span / 2 + 6.4), 0.7, 0.07, 1.6);
    kit.box('--gold-500', 6.2, 0.035, AXIS + s * (span / 2 + 7.4), 1.7, 0.07, 0.7);
  }
}

/** Ghirlanda di bandierine triangolari: un'unica mesh con colori per vertice. */
function bunting(z, colors) {
  const pos = [];
  const col = [];
  const N = 18;
  const c = new THREE.Color();
  const yAt = (t) => 14.8 - 7.2 * t * (1 - t);
  const xAt = (t) => -10.8 + 21.6 * t;
  for (let i = 0; i < N; i++) {
    c.set(T(colors[i % colors.length]));
    const tri = [
      [xAt((i + 0.08) / N), yAt((i + 0.08) / N)], [xAt((i + 0.92) / N), yAt((i + 0.92) / N)], [xAt((i + 0.5) / N), yAt((i + 0.5) / N) - 1.3],
    ];
    for (const [x, y] of tri) {
      pos.push(x, y, z);
      col.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const rope = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    rope.push(xAt(t), yAt(t) + 0.05, z);
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rope, 3)),
    new THREE.LineBasicMaterial({ color: new THREE.Color(T('--navy-900')) }),
  );
  return new THREE.Group().add(mesh, line);
}

function barricade(kit, z) {
  const y = 3.2;
  for (const x of [-2.6, 2.6]) {
    kit.box('--navy-800', x, y / 2, z, 0.5, y, 1.6);
  }
  for (let i = 0; i < 10; i++) {
    kit.box(i % 2 ? '--navy-900' : '--yellow-500', -3.2 + i * 0.71, y, z, 0.71, 1.1, 0.4);
  }
}

/* ───────────────────────── Costruzione della stanza ───────────────────────── */

const loadImage = (src) => {
  const img = new Image();
  img.src = src;
  return img;
};

/**
 * Costruisce la Sala 1. `kit` = pezzi che proiettano ombra, `kitFlat` = tetto e soffitto.
 * I due kit vanno chiusi con build() dal chiamante, dopo questa funzione.
 */
export function buildRoom1(kit, kitFlat, group, data = ROOMS[0]) {
  buildHall(kit, kitFlat, group);

  const FLAGS = ['--red-500', '--yellow-500', '--green-500', '--blue-500', '--cyan-400'];
  for (const z of [-39, -23, -7, 9, 25]) group.add(bunting(z, FLAGS));

  // ingresso: locandina del talk e vasi con alberi
  const logos = { gdg: loadImage('assets/logos/gdg-nebrodi.png'), iis: loadImage('assets/logos/iis-verona-trento.png') };
  const poster = makePoster(logos);   // cornice navy: niente contorno
  poster.position.set(10.95, 8.5, -37.5);
  poster.rotation.y = -HALF_PI;
  group.add(poster);
  const redrawPoster = () => {
    poster.userData.redraw();
  };
  Object.values(logos).forEach((img) => {
    if (!img.complete) img.addEventListener('load', redrawPoster, { once: true });
  });

  // striscione appeso sul lato del colonnato: si legge entrando, senza coprire le schede
  const BANNER = { w: 15, h: 4.5, radius: 0.5, px: 112, outline: 0 };
  const bannerFront = panel({ ...BANNER, draw: drawBanner('front') });
  bannerFront.position.set(-3.5, 11.6, -25.1);
  bannerFront.rotation.y = Math.PI;
  const bannerBack = panel({ ...BANNER, draw: drawBanner('back') });
  bannerBack.position.set(-3.5, 11.6, -24.5);
  group.add(bannerFront, bannerBack);
  const ropeGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6);
  for (const x of [-9.6, 2.6]) {
    const rope = new THREE.Mesh(ropeGeo, unlit('--navy-900'));
    rope.position.set(x, 14.6, -24.8);
    group.add(rope);
  }

  // uscita: cantiere della prossima stanza
  const notice = panel({ w: 9, h: 2.55, radius: 0.4, px: 96, outline: 0, draw: drawNotice() });
  notice.position.set(0, 11.6, 37.8);
  notice.rotation.y = Math.PI;
  group.add(notice);
  barricade(kit, 35.6);

  // tappe
  const n = data.stations.length;
  const stations = data.stations.map((st, i) => {
    const z = stationZ(i, n);
    const x = 8.3;
    kit.brick('--c3d-stone', x, 0, z, 3.4, 3.4, { h: 0.6 });
    kit.brick('--c3d-sand-light', x, 0.6, z, 2.4, 2.4, { h: 2.3 });
    kit.brick('--c3d-stone', x, 2.9, z, 3.2, 3.2, { h: 0.5 });

    const board = panel({ w: 8, h: 5.2, px: 128, outline: 0, draw: drawStationBoard(st) });
    board.position.set(10.95, 9.7, z);
    board.rotation.y = -HALF_PI;
    group.add(board);

    const emblem = createEmblem(st.emblem);
    emblem.position.set(x, 3.4, z);
    group.add(emblem);

    const medallion = yearMedallion(st.year);
    medallion.position.set(6.2, 0.07, z);
    group.add(medallion);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 3.0, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(T('--cyan-400')), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }),
    );
    ring.position.set(x, 0.09, z);
    ring.visible = false;
    group.add(ring);

    const npcPos = new THREE.Vector3(9.3, 0, z + 3.7);
    const npcYaw = -HALF_PI - 0.25;
    const npc = createMinifig(st.npc);
    npc.group.position.copy(npcPos);
    npc.group.rotation.y = npcYaw;
    group.add(npc.group);

    return {
      index: i, data: st, emblem, ring, npc, npcPos, npcYaw, talking: false,
      position: new THREE.Vector3(x, 0, z),       // centro d'interesse (pedana)
      anchor: new THREE.Vector3(x, 7.6, z),       // per il fumetto della scheda
    };
  });

  // guida all'ingresso
  const guidePos = new THREE.Vector3(-3.6, 0, -24.5);
  const guideYaw = Math.atan2(SPAWN.x - guidePos.x, SPAWN.z - guidePos.z);
  const guide = createMinifig(data.guide);
  guide.group.position.copy(guidePos);
  guide.group.rotation.y = guideYaw;
  group.add(guide.group);

  return {
    group,
    data,
    stations,
    guide: { fig: guide, name: 'La Guida', position: guidePos, yaw: guideYaw, talking: false, lines: data.intro },
    spawn: SPAWN.clone(),
    spawnHeading: 0,            // verso nord, lungo la timeline
    exit: { position: new THREE.Vector3(0, 0, 34.2), radius: 5.5, label: 'Sala 2' },
    bounds: { minX: -10.2, maxX: 10.3, minZ: HALL.z0 + 0.8, maxZ: HALL.z1 - 0.7 },
    cameraBounds: { minX: -9.9, maxX: 10.1, minY: 2.0, maxY: 14.4, minZ: HALL.z0 + 1.0, maxZ: HALL.z1 - 0.8 },
    colliders: [
      ...stations.map((s) => ({ minX: 6.4, maxX: 10.2, minZ: s.position.z - 1.9, maxZ: s.position.z + 1.9 })),
      ...stations.map((s) => ({ minX: s.npcPos.x - 0.8, maxX: s.npcPos.x + 0.8, minZ: s.npcPos.z - 0.8, maxZ: s.npcPos.z + 0.8 })),
      { minX: guidePos.x - 0.8, maxX: guidePos.x + 0.8, minZ: guidePos.z - 0.8, maxZ: guidePos.z + 0.8 },
      { minX: -3.4, maxX: 3.4, minZ: 34.6, maxZ: 36.6 },
    ],
    update(dt, t, playerPos) {
      for (const s of stations) {
        s.emblem.rotation.y += dt * 0.45;
        s.emblem.position.y = 3.4 + Math.sin(t * 1.6 + s.index * 1.3) * 0.14;
        if (s.ring.visible) {
          const k = 1 + Math.sin(t * 4.2) * 0.05;
          s.ring.scale.set(k, 1, k);
          s.ring.material.opacity = 0.7 + Math.sin(t * 4.2) * 0.22;
        }
        faceNearby(s.npc, s.npcPos, s.npcYaw, playerPos, dt);
        s.npc.animate(dt, t, { talking: s.talking });
      }
      faceNearby(guide, guidePos, guideYaw, playerPos, dt, 11);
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
