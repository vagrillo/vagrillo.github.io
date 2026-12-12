import * as THREE from 'three';
import { createMinifig } from '../entities/minifig.js';

const WALK = 7.2;    // unità al secondo (una minifigure è alta 4.88 unità)
const RUN = 12.5;

/** Il personaggio guidato dal giocatore: cammina rispetto alla camera e non attraversa gli ostacoli. */
export class Player {
  constructor(options, room) {
    this.fig = createMinifig(options);
    this.group = this.fig.group;
    this.position = this.group.position;
    this.velocity = new THREE.Vector3();
    this.radius = 0.75;
    this.room = room;
    this.heading = room.spawnHeading;
    this.group.position.copy(room.spawn);
    this.group.rotation.y = this.heading;
  }

  /** @returns velocità effettiva in unità/s */
  update(dt, t, input, cameraYaw) {
    const axis = input.axis();
    const speed = input.running ? RUN : WALK;
    // da spazio camera a spazio mondo: la camera guarda lungo (sin yaw, cos yaw)
    const fx = Math.sin(cameraYaw);
    const fz = Math.cos(cameraYaw);
    const wantX = (fx * axis.z - fz * axis.x) * speed;
    const wantZ = (fz * axis.z + fx * axis.x) * speed;
    const k = 1 - Math.exp(-dt * (axis.x || axis.z ? 12 : 18));
    this.velocity.x += (wantX - this.velocity.x) * k;
    this.velocity.z += (wantZ - this.velocity.z) * k;

    this.position.addScaledVector(this.velocity, dt);
    this.collide();

    const v = this.velocity.length();
    if (v > 0.8) {
      const target = Math.atan2(this.velocity.x, this.velocity.z);
      this.heading += shortAngle(target - this.heading) * Math.min(1, dt * 14);
      this.group.rotation.y = this.heading;
    }
    this.fig.animate(dt, t, { move: v / WALK, talking: this.talking });
    return v;
  }

  /** Cerchio del personaggio contro i rettangoli degli ostacoli e i limiti della stanza. */
  collide() {
    const p = this.position;
    const r = this.radius;
    for (const c of this.room.colliders) {
      const minX = c.minX - r;
      const maxX = c.maxX + r;
      const minZ = c.minZ - r;
      const maxZ = c.maxZ + r;
      if (p.x <= minX || p.x >= maxX || p.z <= minZ || p.z >= maxZ) continue;
      const pushX = p.x - minX < maxX - p.x ? minX : maxX;
      const pushZ = p.z - minZ < maxZ - p.z ? minZ : maxZ;
      if (Math.abs(pushX - p.x) < Math.abs(pushZ - p.z)) {
        p.x = pushX;
        this.velocity.x = 0;
      } else {
        p.z = pushZ;
        this.velocity.z = 0;
      }
    }
    const b = this.room.bounds;
    p.x = THREE.MathUtils.clamp(p.x, b.minX, b.maxX);
    p.z = THREE.MathUtils.clamp(p.z, b.minZ, b.maxZ);
  }
}

function shortAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
