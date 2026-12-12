import { PartBag } from '../core/merge.js';
import { addChurch, addLighthouse, addTree } from './landmarks.js';

const WARM = '--c3d-outline-warm';

/**
 * Il mondo fuori dalla sala: una Messina stilizzata come nel volantino.
 * Banchina a ovest, mare aperto oltre, prato e Duomo a nord, Madonnina nel porto.
 */
export function buildHarbor(kit, group) {
  // prato: una baseplate grande; le piastrelle della sala e della banchina sono lastre appoggiate sopra
  kit.box('--c3d-grass', 310, -3.9, 0, 662, 7, 940);
  // banchina in pietra davanti alla colonnata
  kit.floor('--c3d-stone', '--c3d-stone', -21, -48, -13, 48, { tile: 2, y: -0.4 });
  kit.brick('--c3d-stone-dark', -21.3, -2.6, 0, 1.2, 96, { h: 2.8 });
  for (let z = -44; z <= 44; z += 8) {
    kit.brick('--navy-800', -19.2, 0, z, 1, 1, { h: 1.4, studs: true });   // bitte
  }

  // alberi sul prato: un'unica mesh
  const trees = new PartBag();
  const TREES = [[-4, 50, 1.1], [12, 56, 0.9], [18, -50, 1.0], [26, 34, 0.85], [-6, -52, 0.95], [30, -20, 1.1], [40, 8, 1.2]];
  for (const [x, z, s] of TREES) addTree(trees, x, -0.4, z, s);
  group.add(trees.build());

  const lighthouse = new PartBag();
  addLighthouse(kit, lighthouse, group, -96, -86);
  group.add(lighthouse.build({ outlineToken: WARM }));

  const church = new PartBag();
  addChurch(kit, church, -2, 72);
  group.add(church.build({ outlineToken: WARM }));
}
