import * as THREE from 'three';
import { Engine } from './core/engine.js';
import { createEnvironment } from './world/environment.js';
import { BrickKit } from './world/bricks.js';
import { buildHarbor } from './world/harbor.js';
import { buildRoom1 } from './rooms/room1.js';
import { buildRoom2 } from './rooms/room2.js';
import { buildRoom3 } from './rooms/room3.js';
import { buildRoom4 } from './rooms/room4.js';
import { buildRoom5 } from './rooms/room5.js';
import { Game } from './game/game.js';
import { ROOMS } from './content/chapters.js';

const FONTS = ['800 40px Poppins', '700 40px Poppins', '600 40px Poppins', '400 24px "Open Sans"', '700 24px "Open Sans"'];

/** Avvio: caratteri, motore, mondo, sala e gioco. */
async function boot() {
  const canvas = document.getElementById('scene');
  const loading = document.getElementById('loading');
  try {
    // il testo disegnato su texture richiede i caratteri già caricati
    await Promise.race([
      Promise.all(FONTS.map((font) => document.fonts.load(font))),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);

    const engine = new Engine(canvas);
    const env = createEnvironment(engine.scene);

    // ogni sala ha i SUOI mattoncini: i due kit non vanno mai mescolati, altrimenti
    // la fusione per colore incollerebbe le geometrie delle due sale insieme
    const kit1 = new BrickKit();
    const kitFlat1 = new BrickKit({ castShadow: false });
    const sala1Root = new THREE.Group();
    buildHarbor(kit1, sala1Root);
    const room1 = buildRoom1(kit1, kitFlat1, sala1Root);
    sala1Root.add(kit1.build(), kitFlat1.build());
    engine.scene.add(sala1Root);

    const kit2 = new BrickKit();
    const kitFlat2 = new BrickKit({ castShadow: false });
    const sala2Root = new THREE.Group();
    sala2Root.visible = false;               // si accende quando il giocatore varca la porta
    const room2 = buildRoom2(kit2, kitFlat2, sala2Root);
    sala2Root.add(kit2.build(), kitFlat2.build());
    engine.scene.add(sala2Root);                  // nella scena ma invisibile finché non si entra

    const kit3 = new BrickKit();
    const kitFlat3 = new BrickKit({ castShadow: false });
    const sala3Root = new THREE.Group();
    sala3Root.visible = false;
    const room3 = buildRoom3(kit3, kitFlat3, sala3Root);
    sala3Root.add(kit3.build(), kitFlat3.build());
    engine.scene.add(sala3Root);

    const kit4 = new BrickKit();
    const kitFlat4 = new BrickKit({ castShadow: false });
    const sala4Root = new THREE.Group();
    sala4Root.visible = false;
    const room4 = buildRoom4(kit4, kitFlat4, sala4Root);
    sala4Root.add(kit4.build(), kitFlat4.build());
    engine.scene.add(sala4Root);

    const kit5 = new BrickKit();
    const kitFlat5 = new BrickKit({ castShadow: false });
    const sala5Root = new THREE.Group();
    sala5Root.visible = false;
    const room5 = buildRoom5(kit5, kitFlat5, sala5Root);
    sala5Root.add(kit5.build(), kitFlat5.build());
    engine.scene.add(sala5Root);

    const game = new Game({ engine, room1, sala1Root, room2, sala2Root, room3, sala3Root, room4, sala4Root, room5, sala5Root });
    buildExitCard(1);
    engine.onTick((dt, t) => env.update(dt, t, engine.camera, game.player.position));
    loading.hidden = true;
    engine.start();
    window.__moe = { engine, game, get room() { return game.room; } };   // diagnostica
    window.__buildExitCard = buildExitCard;
  } catch (error) {
    console.error(error);
    loading.hidden = true;
    const fatal = document.getElementById('fatal');
    fatal.hidden = false;
    fatal.querySelector('p').textContent = `Impossibile avviare la scena 3D: ${error.message}`;
  }
}

/** La schermata di uscita elenca le sale successive a quella corrente. */
function buildExitCard(roomNumber) {
  const list = document.getElementById('next-rooms');
  list.replaceChildren();
  const future = ROOMS.filter((room) => room.number > roomNumber);
  for (const room of future) {
    const item = document.createElement('li');
    const number = document.createElement('b');
    number.textContent = `Sala ${room.number}`;
    const title = document.createElement('strong');
    title.textContent = room.title;
    const note = document.createElement('span');
    note.textContent = room.tagline;
    item.append(number, title, note);
    list.append(item);
  }
  if (!future.length) {
    const item = document.createElement('li');
    const number = document.createElement('b');
    number.textContent = '🏁';
    const title = document.createElement('strong');
    title.textContent = 'Hai visitato tutte le sale!';
    const note = document.createElement('span');
    note.textContent = 'Storia, transformer denso, MoE in piano e il viaggio dentro Qwen4: ripassale quando vuoi.';
    item.append(number, title, note);
    list.append(item);
  }
}

boot();
