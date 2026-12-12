import * as THREE from 'three';

const hexCache = new Map();
const colorCache = new Map();

/** Valore di un token CSS di tokens.css, es. token('--cyan-400') -> '#40DDFD'. */
export function token(name) {
  if (!hexCache.has(name)) {
    hexCache.set(name, getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  }
  return hexCache.get(name);
}

/** THREE.Color di un token (sRGB -> spazio lineare di three). Istanza condivisa: non mutare. */
export function col(name) {
  if (!colorCache.has(name)) colorCache.set(name, new THREE.Color(token(name)));
  return colorCache.get(name);
}

/** Componenti sRGB 0..1 di un token, per gli shader che scrivono direttamente in output. */
export function srgbVec(name, target = new THREE.Vector3()) {
  const hex = token(name);
  return target.set(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  );
}
