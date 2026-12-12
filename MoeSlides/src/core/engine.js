import * as THREE from 'three';
import { updateOutlineScale } from './materials.js';

const QUALITY = {
  high: { ratio: 1.5, shadows: true },     // rapporti poi limitati ai pixel reali dello schermo
  medium: { ratio: 1, shadows: true },
  low: { ratio: 0.75, shadows: false },
};

const MIN_RATIO = 0.5;      // risoluzione interna minima, in frazione dei pixel CSS
const SLOW = 0.028;         // frame medio sopra cui abbassare la qualità (≈ 35 fps)
const FAST = 0.019;         // frame medio sotto cui il motore tiene il passo del monitor

/** Renderer, scena, camera e ciclo di rendering. Non sa nulla delle stanze. */
export class Engine {
  /**
   * `quality`: 'auto' regola la risoluzione interna (e le ombre) in base al tempo di frame
   * misurato; un numero fisso (es. 1) blocca il rapporto pixel/CSS ed è utile per gli screenshot.
   */
  constructor(canvas, { quality = 'auto' } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;   // palette piatta, senza tonemapping
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;        // aggiornata a frame alterni (renderOnce)
    this.shadowEvery = 2;
    this.shadows = true;
    this.forceShadow = true;
    this.frame = 0;
    this.hold = 0;             // frame di rendering da saltare (es. mentre è aperta una slide)

    this.ratioCap = Math.min(window.devicePixelRatio || 1, 1.5);
    this.fixedRatio = typeof quality === 'number' ? quality : null;
    this.ratio = this.fixedRatio ?? this.ratioCap;
    this.windowTime = 0;
    this.windowFrames = 0;
    this.fastWindows = 0;
    this.onQuality = null;   // callback(ratio, shadows): la UI può mostrare la qualità in uso

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 1200);
    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.updatables = new Set();
    this.reported = new Set();
    this.onResize = null;
    this.size = new THREE.Vector2();

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.getDrawingBufferSize(this.size);
    if (this.onResize) this.onResize(w, h);
  }

  /** 'auto' (regolatore) oppure 'high' | 'medium' | 'low' fissi. */
  setQuality(mode) {
    const dpr = window.devicePixelRatio || 1;
    this.fixedRatio = null;
    if (mode === 'auto') {
      this.ratioCap = Math.min(dpr, QUALITY.high.ratio);
    } else {
      const fixed = QUALITY[mode] || QUALITY.high;
      this.ratioCap = Math.min(dpr, fixed.ratio);
      this.fixedRatio = this.ratioCap;
    }
    this.fastWindows = 0;
    this.setRatio(this.ratioCap);
    this.setShadows(!QUALITY[mode] || QUALITY[mode].shadows);
  }

  setRatio(ratio) {
    this.ratio = Math.round(ratio * 100) / 100;
    this.resize();
    if (this.onQuality) this.onQuality(this.ratio, this.shadows);
  }

  /** Le ombre si possono spegnere su macchine lente; i materiali vanno ricompilati una volta. */
  setShadows(enabled) {
    if (this.shadows === enabled) return;
    this.shadows = enabled;
    this.renderer.shadowMap.enabled = enabled;
    this.forceShadow = true;
    this.scene.traverse((object) => {
      const materials = object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : [];
      for (const material of materials) material.needsUpdate = true;
    });
    if (this.onQuality) this.onQuality(this.ratio, this.shadows);
  }

  /** Registra una callback(dt, elapsed). Ritorna la funzione di rimozione. */
  onTick(fn) {
    this.updatables.add(fn);
    return () => this.updatables.delete(fn);
  }

  renderOnce() {
    this.frame++;
    if (this.forceShadow || (this.shadows && this.frame % this.shadowEvery === 0)) {
      this.renderer.shadowMap.needsUpdate = true;
      this.forceShadow = false;
    }
    updateOutlineScale(this.camera, this.size.y);
    this.renderer.render(this.scene, this.camera);
  }

  /** Abbassa la risoluzione se il frame è lento, la risale quando c'è margine (con isteresi). */
  govern(frameTime) {
    // i primi frame compilano gli shader e caricano le texture: non sono rappresentativi
    if (this.frame < 20 || frameTime > 0.25) return;
    this.windowTime += frameTime;
    if (++this.windowFrames < 36) return;
    const average = this.windowTime / this.windowFrames;
    this.windowTime = 0;
    this.windowFrames = 0;

    if (average > SLOW) {
      this.fastWindows = 0;
      // su macchine molto lente si scende più in fretta
      if (this.ratio > MIN_RATIO + 1e-3) this.setRatio(Math.max(MIN_RATIO, this.ratio * (average > 0.08 ? 0.6 : 0.85)));
      else this.setShadows(false);
    } else if (average < FAST) {
      const headroom = this.ratio < this.ratioCap - 1e-3 || !this.shadows;
      if (headroom && ++this.fastWindows >= 4) {
        this.fastWindows = 0;
        if (!this.shadows) this.setShadows(true);
        else this.setRatio(Math.min(this.ratioCap, this.ratio * 1.1));
      }
    } else {
      this.fastWindows = 0;
    }
  }

  /** Un errore in un aggiornamento non deve fermare il gioco: si stampa e si va avanti. */
  run(fn, dt, t) {
    try {
      fn(dt, t);
    } catch (error) {
      if (!this.reported.has(error.message)) {
        this.reported.add(error.message);
        console.error('Errore durante un fotogramma (il gioco continua):', error);
      }
    }
  }

  start() {
    this.renderer.setAnimationLoop(() => {
      this.timer.update();
      const frameTime = this.timer.getDelta();
      const dt = Math.min(frameTime, 0.05);
      const t = this.timer.getElapsed();
      for (const fn of this.updatables) this.run(fn, dt, t);
      if (this.hold > 0) this.hold--;
      else this.renderOnce();
      if (this.fixedRatio === null) this.govern(frameTime);
    });
  }
}
