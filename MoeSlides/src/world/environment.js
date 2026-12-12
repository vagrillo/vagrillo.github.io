import * as THREE from 'three';
import { srgbVec } from '../core/palette.js';
import { flatGeometry, toon } from '../core/materials.js';
import { PartBag } from '../core/merge.js';

/** Direzione del sole: arriva dal lato del mare (ovest) così la parete della timeline è illuminata. */
export const SUN_DIR = new THREE.Vector3(-0.55, 0.8, -0.28).normalize();

const SPHERE = new THREE.SphereGeometry(1, 14, 10);
const FACETED = flatGeometry(new THREE.SphereGeometry(1, 9, 6));
const FOCUS = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

/** Cielo a gradiente, sole, mare a fasce, nuvole, colline e montagne: l'illustrazione del volantino in 3D. */
export function createEnvironment(scene) {
  const root = new THREE.Group();
  root.name = 'environment';
  scene.add(root);

  /* ── luci: solaio caldo + cielo freddo, senza tonemapping ── */
  const hemi = new THREE.HemisphereLight(new THREE.Color('#EAF6FF'), new THREE.Color('#E9D9B6'), 1.8);
  const sun = new THREE.DirectionalLight(new THREE.Color('#FFF6E0'), 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 10, far: 230 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.4;
  scene.add(hemi, sun, sun.target);

  /* ── cupola del cielo ── */
  const sky = new THREE.Group();
  sky.renderOrder = -20;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(700, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: { uTop: { value: srgbVec('--c3d-sky-top') }, uHorizon: { value: srgbVec('--c3d-sky-horizon') } },
      vertexShader: SKY_VERT,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop; uniform vec3 uHorizon;
        varying vec3 vDir;
        void main() {
          float k = smoothstep(0.0, 0.5, vDir.y);
          gl_FragColor = vec4(mix(uHorizon, uTop, k), 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -20;
  sky.add(dome);

  // sole a disco con alone, come nei poster
  const disc = (r, color, opacity) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(r, 36),
      new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false, toneMapped: false }),
    );
    m.frustumCulled = false;
    m.renderOrder = -19;
    return m;
  };
  const halo = disc(46, '#FFF3B8', 0.38);
  const sunDisc = disc(24, '#FFF3B8', 1);
  for (const m of [halo, sunDisc]) {
    m.position.copy(SUN_DIR).multiplyScalar(600);
    m.lookAt(0, 0, 0);
    sky.add(m);
  }
  root.add(sky);

  /* ── mare a fasce toon con righe di schiuma curve ── */
  const seaUniforms = {
    uTime: { value: 0 },
    uDeep: { value: srgbVec('--c3d-sea-deep') },
    uMid: { value: srgbVec('--c3d-sea-mid') },
    uLight: { value: srgbVec('--c3d-sea-light') },
    uFoam: { value: srgbVec('--c3d-foam') },
  };
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: seaUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vW;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeep, uMid, uLight, uFoam;
        varying vec3 vW;
        void main() {
          vec2 p = vW.xz;
          // dettagli che svaniscono in lontananza (niente aliasing)
          float fade = exp(-distance(vW, cameraPosition) * 0.004);
          // distorsione del dominio: le bande parallele alla riva diventano curve e lente
          vec2 q = vec2(p.x + 26.0 * sin(p.y * 0.021) + 9.0 * sin(p.y * 0.067 + 1.3), p.y);
          float w = sin(q.x * 0.085 + uTime * 0.4)
                  + 0.42 * sin(q.x * 0.19 - q.y * 0.03 - uTime * 0.3 + 1.7)
                  + 0.3 * sin(q.y * 0.05 + uTime * 0.18);
          vec3 c = uMid;
          if (w > 0.55) c = uLight;
          if (w < -0.85) c = uDeep;
          c = mix(uLight, c, 0.5 + 0.5 * fade);
          float f = sin(q.x * 0.95 + sin(q.y * 0.13) * 2.4 + uTime * 0.5);
          float foam = (1.0 - smoothstep(0.0, 0.075, abs(f))) * fade;
          gl_FragColor = vec4(mix(c, uFoam, foam * 0.9), 1.0);
        }`,
      toneMapped: false,
    }),
  );
  sea.position.set(-420, -1.8, 0);
  root.add(sea);

  /* ── nuvole piatte sotto, deriva lenta ── */
  const clouds = [];
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 9; n++) {
    const bag = new PartBag();
    let x = 0;
    const lobes = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < lobes; i++) {
      const r = 3 + rand() * 3.2;
      bag.add(SPHERE, '--c3d-cloud', x, r * 0.5, (rand() - 0.5) * 1.6, r, r * 0.8, r * 0.9);
      x += r * 1.3;
    }
    const cloud = bag.build({ widthPx: 3.2, outlineToken: '--c3d-cloud-line', castShadow: false, receiveShadow: false });
    cloud.position.set(-120 + rand() * 520, 52 + rand() * 48, (rand() < 0.5 ? -1 : 1) * (90 + rand() * 260));
    cloud.userData.speed = 0.6 + rand() * 0.9;
    clouds.push(cloud);
    root.add(cloud);
  }

  /* ── rive e colline ── */
  // montagne azzurre sull'altra sponda (senza contorno: prospettiva aerea)
  const mountainGeo = flatGeometry(new THREE.ConeGeometry(1, 1, 6));
  const mountains = new THREE.InstancedMesh(mountainGeo, toon('--c3d-mountain-far'), 11);
  for (let i = 0; i < 11; i++) {
    const h = 55 + rand() * 90;
    _m.compose(
      _p.set(-470 + (rand() - 0.5) * 90, h / 2 - 6, -620 + i * 124 + (rand() - 0.5) * 60),
      _q.identity(),
      _s.set(90 + rand() * 90, h, 90 + rand() * 90),
    );
    mountains.setMatrixAt(i, _m);
  }
  root.add(mountains);

  // colline verdi dietro la sala
  const hills = new PartBag();
  const HILLS = [
    [120, -150, 70, 30], [190, -60, 95, 38], [150, 70, 80, 30], [240, 170, 110, 44],
    [120, 230, 78, 30], [300, -230, 120, 46], [70, -260, 66, 26], [60, 310, 72, 28],
  ];
  HILLS.forEach(([x, z, r, h], i) => {
    hills.add(FACETED, i % 2 ? '--c3d-hill' : '--c3d-hill-teal', x, -4, z, r, h, r * 0.8);
  });
  root.add(hills.build({ widthPx: 0, castShadow: false }));

  /* ── barca che dondola ── */
  const boat = new THREE.Group();
  const hullBag = new PartBag();
  hullBag.add(new THREE.BoxGeometry(5, 1.4, 2.2), '--white', 0, 0, 0);
  hullBag.add(new THREE.BoxGeometry(5.04, 0.45, 2.24), '--red-500', 0, 0.2, 0);
  hullBag.add(new THREE.BoxGeometry(1.8, 1.2, 1.5), '--c3d-sand', -0.8, 1.3, 0);
  hullBag.add(new THREE.CylinderGeometry(0.1, 0.1, 4.6, 8), '--c3d-wood-dark', 1.2, 3, 0);
  const hull = hullBag.build();
  const sail = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(1.3, 5.2, 0), new THREE.Vector3(1.3, 1.4, 0), new THREE.Vector3(-1.9, 1.6, 0),
    ]),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }),
  );
  sail.geometry.setIndex([0, 1, 2]);
  sail.geometry.computeVertexNormals();
  boat.add(hull, sail);
  boat.position.set(-62, -1.5, 26);
  boat.rotation.y = 0.5;
  root.add(boat);

  return {
    sun,
    hemi,
    root,
    /** @param focus  punto su cui centrare le ombre (in genere il giocatore) */
    update(dt, t, camera, focus) {
      sky.position.set(camera.position.x, 0, camera.position.z);
      FOCUS.copy(focus);
      sun.position.copy(FOCUS).addScaledVector(SUN_DIR, 110);
      sun.target.position.copy(FOCUS);
      sun.target.updateMatrixWorld();
      seaUniforms.uTime.value = t;
      for (const cloud of clouds) {
        cloud.position.x += cloud.userData.speed * dt;
        if (cloud.position.x > 460) cloud.position.x = -140;
      }
      boat.position.y = -1.5 + Math.sin(t * 1.1) * 0.22;
      boat.rotation.z = Math.sin(t * 0.9) * 0.05;
      boat.rotation.x = Math.sin(t * 0.7 + 1) * 0.04;
    },
  };
}
