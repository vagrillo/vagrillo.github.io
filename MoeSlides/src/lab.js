/**
 * Laboratorio dello stile 3D, senza logica di gioco.
 * Serve per giudicare materiali, contorni, mattoncini e minifigure isolatamente,
 * e per generare le immagini del riferimento di stile (style-reference.html).
 *
 *   lab.html?view=lineup      → schieramento delle minifigure
 *   lab.html?view=materials   → mattoncini per colore e primitive toon
 *   lab.html?view=emblems     → le sculture delle sette tappe
 *   lab.html?view=world       → sala 1 vista dal mare
 *   lab.html?view=hall        → sala 1 dall'interno, all'ingresso
 *   lab.html?view=timeline    → la parete della timeline
 *   &cam=x,y,z&look=x,y,z     → camera libera
 *   &still                    → un solo frame: screenshot ripetibili
 *   &ratio=1                  → risoluzione fissa
 *   &perf                     → misura ms/frame e draw call e li stampa in console
 */
import * as THREE from 'three';
import { Engine } from './core/engine.js';
import { toonMesh } from './core/materials.js';
import { panel } from './core/text3d.js';
import { token } from './core/palette.js';
import { createEnvironment } from './world/environment.js';
import { BrickKit } from './world/bricks.js';
import { buildHarbor } from './world/harbor.js';
import { createEmblem } from './world/emblems.js';
import { createMinifig } from './entities/minifig.js';
import { ROOMS } from './content/chapters.js';

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'lineup';
const vec = (name, fallback) => {
  const v = params.get(name);
  return v ? new THREE.Vector3(...v.split(',').map(Number)) : new THREE.Vector3(...fallback);
};

const VIEWS = {
  lineup: { cam: [0, 5.2, 23], look: [0, 3.6, 0] },
  materials: { cam: [0, 15, 27], look: [0, 1.2, -1] },
  emblems: { cam: [0, 5.6, 27], look: [0, 2.8, 0] },
  world: { cam: [-100, 32, -36], look: [0, 9, 4] },
  hall: { cam: [1.2, 8.7, -37], look: [2, 5.2, -10] },
  timeline: { cam: [-2, 6.5, -6], look: [10, 7.2, 8] },
};
const cam = vec('cam', VIEWS[view]?.cam ?? VIEWS.lineup.cam);
const look = vec('look', VIEWS[view]?.look ?? VIEWS.lineup.look);

await Promise.race([
  Promise.all(['800 40px Poppins', '700 40px Poppins', '600 24px "Open Sans"', '400 24px "Open Sans"'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 4000)),
]);

const engine = new Engine(document.getElementById('scene'), { quality: params.has('ratio') ? Number(params.get('ratio')) : 'auto' });
const { scene } = engine;
const env = createEnvironment(scene);
const kit = new BrickKit();
const kitFlat = new BrickKit({ castShadow: false });
const figures = [];

/* ── minifigure di prova: un outfit per tecnica di stampa ── */
const CAST = [
  { torso: '--navy-700', legs: '--navy-700', print: 'tee', extras: { emblem: 'brace' }, hair: 'cap', hairColor: '--red-500', face: 'smile' },
  { torso: '--teal-700', legs: '--c3d-wood-dark', print: 'vest', extras: { shirt: '--white' }, hair: 'short', hairColor: '--c3d-hair-grey', face: 'wise', beard: '#F2F2F0' },
  { torso: '--white', legs: '--navy-800', print: 'coat', hair: 'bald', face: 'grin' },
  { torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--red-500' }, hair: 'short', hairColor: '--c3d-hair-black', face: 'focus' },
  { torso: '--orange-500', legs: '--c3d-sand-dark', print: 'overalls', extras: { overall: '--blue-500' }, hair: 'hardhat', hairColor: '--yellow-500', face: 'happy' },
  { torso: '--green-500', legs: '--navy-700', print: 'hoodie', hair: 'long', hairColor: '--c3d-hair-brown', face: 'smile' },
  { torso: '--red-500', legs: '--navy-700', print: 'tee', extras: { emblem: 'chevrons' }, hair: 'bun', hairColor: '--c3d-hair-black', face: 'wow' },
  { torso: '--gold-500', legs: '--navy-900', print: 'shirt', hair: 'hat', hairColor: '--navy-900', face: 'stern' },
];

const studio = () => {
  kit.box('--white', 0, -3.4, -4, 70, 6, 2);   // fondale
  kit.floor('--c3d-floor-a', '--c3d-floor-b', -34, -12, 34, 6, { y: -0.4 });
};

if (view === 'lineup') {
  studio();
  CAST.forEach((opts, i) => {
    const fig = createMinifig(opts);
    fig.group.position.set(-12.25 + i * 3.5, 0, 0);
    scene.add(fig.group);
    figures.push({ fig, walking: i === 2 });
  });
} else if (view === 'materials') {
  studio();
  const COLORS = [
    '--navy-900', '--navy-700', '--cyan-400', '--gold-500', '--gold-100', '--white', '--red-500', '--yellow-500', '--green-500',
    '--blue-500', '--c3d-sand-light', '--c3d-sand', '--c3d-sand-dark', '--c3d-stone', '--c3d-stone-dark', '--c3d-roof', '--c3d-leaf', '--c3d-minifig-yellow',
  ];
  COLORS.forEach((color, i) => {
    kit.brick(color, -29.6 + (i % 9) * 7.4, 0, -6.4 + Math.floor(i / 9) * 7.4, 5, 3, { h: 1.2, studs: true });
  });
  // primitive toon: lo stesso materiale, tre gradini di luce e un contorno uniforme
  const SAND = '--c3d-sand-light';
  [
    [new THREE.BoxGeometry(3, 3, 3), 0, 1.5],
    [new THREE.SphereGeometry(1.7, 20, 14), 0, 1.7],
    [new THREE.CylinderGeometry(1.4, 1.4, 3.4, 18), 0, 1.7],
    [new THREE.ConeGeometry(1.9, 3.6, 18), 0, 1.8],
    [new THREE.TorusGeometry(1.4, 0.5, 12, 24).rotateX(Math.PI / 2), 0, 0.6],
  ].forEach(([geometry, y], i) => {
    const mesh = toonMesh(geometry, SAND, { outline: '--c3d-outline-warm' });
    mesh.position.set(-14.8 + i * 7.4, y, 9);
    scene.add(mesh);
  });
} else if (view === 'emblems') {
  studio();
  ROOMS[0].stations.forEach((station, i) => {
    const x = (i - 3) * 7.6;
    kit.brick('--c3d-stone', x, 0, 0, 3.4, 3.4, { h: 0.6 });
    kit.brick('--c3d-sand-light', x, 0.6, 0, 2.4, 2.4, { h: 2.3 });
    kit.brick('--c3d-stone', x, 2.9, 0, 3.2, 3.2, { h: 0.5 });
    const emblem = createEmblem(station.emblem);
    emblem.position.set(x, 3.4, 0);
    scene.add(emblem);
    const label = panel({
      w: 3.4, h: 1.1, radius: 0.4, depth: 0.15, px: 96, outline: 0, frame: '--navy-800',
      draw: (ctx, w, h) => {
        ctx.fillStyle = token('--navy-800'); ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = token('--gold-100'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `800 ${h * 0.56}px Poppins`; ctx.fillText(station.year, w / 2, h / 2 + h * 0.04);
      },
    });
    label.position.set(x, 0.9, 1.76);
    scene.add(label);
  });
} else {
  const { buildRoom1 } = await import('./rooms/room1.js');
  buildHarbor(kit, scene);
  const room = buildRoom1(kit, kitFlat, new THREE.Group());
  scene.add(room.group);
  engine.onTick((dt, t) => room.update(dt, t, room.spawn));
}

scene.add(kit.build(), kitFlat.build());

const tick = (dt, t) => {
  for (const { fig, walking } of figures) fig.animate(dt, t, { move: walking ? 0.6 : 0, talking: !walking });
  engine.camera.position.copy(cam);
  engine.camera.lookAt(look);
  env.update(dt, t, engine.camera, look);
};

if (params.has('perf')) {
  tick(0.016, 2.5);
  engine.renderOnce();                                  // warm-up: shader compilati
  const info = engine.renderer.info;
  info.autoReset = false;
  const frames = 4;
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) engine.renderOnce();
  const ms = (performance.now() - t0) / frames;
  let meshes = 0;
  scene.traverse((o) => { if (o.isMesh) meshes++; });
  console.log(`[perf] mesh=${meshes} · ${ms.toFixed(0)} ms/frame · ${info.render.calls / frames | 0} draw call · ${(info.render.triangles / frames / 1000).toFixed(1)}k triangoli · programmi ${info.programs.length}`);
  info.autoReset = true;
} else if (params.has('still')) {
  tick(0.016, 2.5);
  engine.renderOnce();
} else {
  engine.onTick(tick);
  engine.start();
}

console.log(`[lab] view=${view} brick=${kit.count + kitFlat.count}`);
