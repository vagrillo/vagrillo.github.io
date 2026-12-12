import * as THREE from 'three';
import { toon, withOutline } from './materials.js';

/** Texture da canvas: tutto il testo nel mondo 3D passa di qui. */
export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Riduce la dimensione del font finché il testo entra in `maxWidth`. */
export function fitFont(ctx, text, weight, family, size, maxWidth) {
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 8);
  return size;
}

/** Va a capo per parole entro `maxWidth`. */
export function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Pillola con etichetta, come i chip "Builder Track" del volantino. */
export function chip(ctx, x, y, label, { bg = '#FFFFFF', fg = '#12233A', size = 28, pad = 22, weight = 600 } = {}) {
  ctx.font = `${weight} ${size}px "Open Sans", sans-serif`;
  const w = ctx.measureText(label).width + pad * 2;
  const h = size * 1.75;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + size * 0.05);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return w;
}

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Pannello con angoli arrotondati del volantino: cornice in rilievo toon e
 * faccia stampata non illuminata. Dimensioni in unità-mondo, `px` = pixel per unità.
 * La faccia guarda +Z.
 */
export function panel({ w, h, radius = 0.3, depth = 0.28, frame = '--navy-900', px = 128, outline = 2.2, draw }) {
  const group = new THREE.Group();
  group.name = 'panel';

  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(w, h, radius), {
    depth, bevelEnabled: false, curveSegments: 6,
  }), toon(frame));
  back.castShadow = true;
  back.receiveShadow = true;
  if (outline > 0) withOutline(back, outline, '--c3d-outline');

  const faceGeo = new THREE.ShapeGeometry(roundedShape(w, h, radius), 6);
  // ShapeGeometry usa le coordinate come UV: si rinormalizzano a 0..1
  const pos = faceGeo.attributes.position;
  const uv = faceGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px);
  canvas.height = Math.round(h * px);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = depth + 0.012;
  group.add(back, face);
  group.userData.redraw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    draw(ctx, canvas.width, canvas.height);
    tex.needsUpdate = true;
  };
  group.userData.redraw();
  return group;
}
