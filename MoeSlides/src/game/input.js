/** Tastiera, mouse e tocco, riassunti in un piccolo stato letto a ogni frame. */

const MOVE_KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};
const RUN_KEYS = ['ShiftLeft', 'ShiftRight'];
const BLOCK_DEFAULT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

export class Input {
  constructor(canvas) {
    this.down = new Set();        // codici KeyboardEvent.code attualmente premuti
    this.pressed = new Set();     // codici premuti in questo frame (fronte di salita)
    this.stick = { x: 0, z: 0 };  // joystick virtuale (tocco), -1..1
    this.drag = { dx: 0, dy: 0 }; // rotazione camera accumulata nel frame, in pixel
    this.zoom = 0;                // rotella accumulata nel frame
    this.dragging = false;
    this.lastDragAt = -Infinity;
    this.enabled = true;
    this.onFirstGesture = null;

  /* ── tastiera ── */
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (BLOCK_DEFAULT.has(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());

  /* ── mouse e tocco sulla scena: trascinare ruota la camera ── */
    let pointer = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.42) return; // area joystick
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.dragging = true;
      canvas.setPointerCapture(e.pointerId);
      this.gesture();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointer || e.pointerId !== pointer.id) return;
      this.drag.dx += e.clientX - pointer.x;
      this.drag.dy += e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (Math.abs(this.drag.dx) + Math.abs(this.drag.dy) > 3) this.lastDragAt = performance.now();
    });
    const end = (e) => {
      if (pointer && e.pointerId === pointer.id) pointer = null;
      this.dragging = false;
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.zoom += Math.sign(e.deltaY);
    }, { passive: false });
  }

  gesture() {
    if (this.onFirstGesture) {
      this.onFirstGesture();
      this.onFirstGesture = null;
    }
  }

  /** Vettore di movimento in spazio camera: x = destra, z = avanti. Lunghezza ≤ 1. */
  axis() {
    let x = 0;
    let z = 0;
    if (this.enabled) {
      if (MOVE_KEYS.forward.some((k) => this.down.has(k))) z += 1;
      if (MOVE_KEYS.back.some((k) => this.down.has(k))) z -= 1;
      if (MOVE_KEYS.right.some((k) => this.down.has(k))) x += 1;
      if (MOVE_KEYS.left.some((k) => this.down.has(k))) x -= 1;
    }
    x += this.stick.x;
    z += this.stick.z;
    const len = Math.hypot(x, z);
    return len > 1 ? { x: x / len, z: z / len } : { x, z };
  }

  get running() {
    return this.enabled && RUN_KEYS.some((k) => this.down.has(k));
  }

  /** True una sola volta per pressione. */
  hit(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  /** Da chiamare a fine frame. */
  flush() {
    this.pressed.clear();
    this.drag.dx = 0;
    this.drag.dy = 0;
    this.zoom = 0;
  }
}

/** Joystick a schermo per il tocco: riempie `input.stick`. */
export function bindJoystick(base, input) {
  const stick = base.querySelector('.stick');
  let id = null;
  const update = (e) => {
    const r = base.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.36;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
    input.stick.x = dx / max;
    input.stick.z = -dy / max;
  };
  base.addEventListener('pointerdown', (e) => {
    id = e.pointerId;
    base.setPointerCapture(e.pointerId);
    base.classList.add('active');
    input.gesture();
    update(e);
  });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) update(e); });
  const release = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    input.stick.x = 0;
    input.stick.z = 0;
    stick.style.transform = '';
    base.classList.remove('active');
  };
  base.addEventListener('pointerup', release);
  base.addEventListener('pointercancel', release);
}
