import * as THREE from 'three';

const PITCH = [0.32, 1.15];       // inclinazione minima e massima: mai in prima persona
const DISTANCE = [8, 21];
const SHOULDER = 3.4;             // altezza del punto guardato sopra i piedi
const LOOK = new THREE.Vector3();
const WANT = new THREE.Vector3();
const LOW = new THREE.Vector3();
const HIGH = new THREE.Vector3();
const OUT = new THREE.Vector3();

/**
 * Camera di terza persona: sta dietro al personaggio, si ruota trascinando e,
 * mentre si cammina, si riporta da sola alle spalle.
 */
export class FollowCamera {
  constructor(camera, room) {
    this.camera = camera;
    this.cameraBounds = room.cameraBounds;
    this.yaw = room.spawnHeading;
    this.pitch = 0.72;                // vista dall'alto, stile drone
    this.distance = 16;
    this.targetDistance = 16;
    this.position = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.snap(room.spawn);
  }

  /** Posiziona subito la camera (senza interpolazione). */
  snap(playerPosition) {
    this.look.set(playerPosition.x, SHOULDER, playerPosition.z);
    this.position.copy(this.clip(this.desired()));
    this.apply();
  }

  desired() {
    const flat = Math.cos(this.pitch) * this.distance;
    return WANT.set(
      this.look.x - Math.sin(this.yaw) * flat,
      this.look.y + Math.sin(this.pitch) * this.distance,
      this.look.z - Math.cos(this.yaw) * flat,
    );
  }

  /** Ferma la camera sul bordo del volume consentito, lungo la congiungente con il personaggio. */
  clip(want) {
    const b = this.cameraBounds;
    LOW.set(b.minX, b.minY, b.minZ);
    HIGH.set(b.maxX, b.maxY, b.maxZ);
    let far = 1;
    for (const axis of ['x', 'y', 'z']) {
      const d = want[axis] - this.look[axis];
      if (Math.abs(d) < 1e-6) continue;
      const t = d > 0 ? (HIGH[axis] - this.look[axis]) / d : (LOW[axis] - this.look[axis]) / d;
      far = Math.min(far, Math.max(t, 0));
    }
    // se il muro è vicinissimo la camera si alza sopra la testa del personaggio
    const out = OUT.subVectors(want, this.look).multiplyScalar(far).add(this.look);
    if (far * this.distance < 5) out.y = Math.max(out.y, this.look.y + 2.8);
    return out;
  }

  /**
   * @param player  il personaggio (per l'allineamento automatico)
   * @param orbit   false quando il trascinamento non deve ruotare (es. durante un dialogo)
   */
  update(dt, input, player, orbit = true) {
    if (orbit) {
      const s = 0.0042;
      this.yaw -= input.drag.dx * s;
      this.pitch = THREE.MathUtils.clamp(this.pitch + input.drag.dy * s, PITCH[0], PITCH[1]);
      this.targetDistance = THREE.MathUtils.clamp(this.targetDistance * (1 + input.zoom * 0.1), ...DISTANCE);

      // allineamento: solo camminando in avanti o indietto, e se non si sta trascinando
      if (performance.now() - input.lastDragAt > 1400 && player.velocity.length() > 1.5) {
        const moveYaw = Math.atan2(player.velocity.x, player.velocity.z);
        const ahead = Math.cos(shortAngle(moveYaw - this.yaw));   // 1 avanti, −1 indietro, 0 di lato
        if (Math.abs(ahead) > 0.25) this.yaw += shortAngle(moveYaw - this.yaw) * Math.min(1, dt * 1.9 * Math.abs(ahead));
      }
    }

    this.distance += (this.targetDistance - this.distance) * (1 - Math.exp(-dt * 7));
    this.look.x += (player.position.x - this.look.x) * (1 - Math.exp(-dt * 14));
    this.look.z += (player.position.z - this.look.z) * (1 - Math.exp(-dt * 14));
    this.position.lerp(this.clip(this.desired()), 1 - Math.exp(-dt * 12));
  }

  apply() {
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.look);
  }
}

function shortAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
