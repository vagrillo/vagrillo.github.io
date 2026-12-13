import * as THREE from 'three';
import { Input, bindJoystick } from './input.js';
import { Player } from './player.js';
import { FollowCamera } from './camera.js';
import { Hud } from './hud.js';
import { SlideDeck } from './slides.js';
import { TourController } from './tour.js';
import { ROOMS } from '../content/chapters.js';

const INTERACT = ['KeyE', 'Enter', 'Space'];
const ENTER_TIME = 1.9;      // secondi di volo dal titolo al personaggio
/** Input "fermo": durante dialoghi e transizioni il personaggio non si muove e la camera non risponde. */
const IDLE = { axis: () => ({ x: 0, z: 0 }), running: false, drag: { dx: 0, dy: 0 }, zoom: 0, lastDragAt: -Infinity };
const POINT = new THREE.Vector3();
const LOOK = new THREE.Vector3();

const storeKey = (roomId) => `moeslides.room${roomId}.visited`;

/**
 * La logica del gioco: stati (titolo, esplorazione, dialogo, slide, pausa, uscita),
 * interazioni con le stazioni, passaggio da una sala all'altra.
 *
 * Le due sale occupano lo STESSO spazio di coordinate: mai visibili insieme.
 * Il passaggio scambia i gruppi radice e riposiziona personaggio e camera.
 */
export class Game {
  constructor({ engine, room1, sala1Root, room2, sala2Root, room3, sala3Root, room4, sala4Root, room5, sala5Root }) {
    this.engine = engine;
    this.camera = engine.camera;
    this.sala1Root = sala1Root;
    this.sala2Root = sala2Root;
    this.sala3Root = sala3Root;
    this.sala4Root = sala4Root;
    this.sala5Root = sala5Root;
    this.rooms = { 1: room1, 2: room2, 3: room3, 4: room4, 5: room5 };
    this.roomId = 1;
    this.room = room1;
    this.state = 'title';
    // ?quality=low|medium|high|auto forza la qualità per questa sessione (utile sui PC lenti)
    this.qualityMode = new URLSearchParams(location.search).get('quality') || localStorage.getItem('moeslides.quality') || 'auto';
    this.visitedByRoom = {
      1: new Set(load(storeKey(1), [])), 2: new Set(load(storeKey(2), [])),
      3: new Set(load(storeKey(3), [])), 4: new Set(load(storeKey(4), [])),
      5: new Set(load(storeKey(5), [])),
    };

    this.player = new Player(room1.data.player, room1);
    engine.scene.add(this.player.group);          // fuori dai gruppi: sopravvive al cambio sala
    this.rig = new FollowCamera(this.camera, room1);

    this.input = new Input(engine.renderer.domElement);
    bindJoystick(document.getElementById('joystick'), this.input);

    this.hud = new Hud(document.getElementById('hud'), room1);
    this.hud.setVisited(this.visitedByRoom[1]);

    this.deck = new SlideDeck(document.getElementById('deck'), room1, {
      onChange: (stationIndex) => this.markVisited(stationIndex),
      onClose: () => this.setState('play'),
    });

    this.tour = new TourController(this);

    this.titleLook = new THREE.Vector3(0, 8.5, 2);
    this.from = new THREE.Vector3();
    this.fromLook = new THREE.Vector3();
    this.entering = 0;
    this.dialogue = null;

    this.bindUi();
    document.getElementById('quality').value = this.qualityMode;
    engine.setQuality(this.qualityMode);
    engine.onQuality = (ratio, shadows) => this.hud.qualityNote(this.qualityMode, ratio, shadows);
    engine.onResize = () => {
      this.titleShift = window.innerWidth / window.innerHeight >= 1.45 ? 0.21 : 0;
      this.deck.fit();
    };
    engine.onResize();
    engine.onTick((dt, t) => this.tick(dt, t));
  }

  get visited() {
    return this.visitedByRoom[this.roomId];
  }

  /* ───────────────────────────── UI ───────────────────────────── */

  bindUi() {
    const on = (selector, fn) => document.querySelector(selector).addEventListener('click', fn);
    on('#btn-start', () => this.begin());
    on('#btn-tour', () => this.tour.start());
    on('#btn-filmato', () => this.room.startFilmato());
    on('#btn-sommario', () => this.openSommario());
    on('#btn-sommario-pause', () => this.openSommario());
    on('#btn-somm-close', () => this.closeSommario());
    on('#prompt', () => this.use(this.near));
    on('#btn-resume', () => this.setState('play'));
    on('#btn-restart', () => this.restart());
    on('#btn-to-title', () => this.toTitle());
    on('#btn-exit-back', () => this.setState('play'));
    on('#btn-phrase-close', () => this.closePhrasePicker());
    on('#btn-exit-title', () => this.toTitle());
    on('#dialogue', () => this.advanceDialogue());
    document.querySelector('#dlg-skip').addEventListener('click', (e) => {
      e.stopPropagation();          // non deve anche far avanzare il dialogo
      this.skipDialogue();
    });
    // dopo un clic il pulsante non deve restare attivo, altrimenti Spazio lo preme di nuovo
    document.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (button) button.blur();
    });
    document.getElementById('quality').addEventListener('change', (e) => {
      this.qualityMode = e.target.value;
      history.replaceState(null, '', location.pathname);
      try { localStorage.setItem('moeslides.quality', this.qualityMode); } catch { /* niente storage */ }
      this.engine.setQuality(this.qualityMode);
      if (this.qualityMode !== 'auto') this.hud.showNote(`Qualità ${e.target.selectedOptions[0].textContent}`);
      e.target.blur();
    });
  }

  show(selector, visible) {
    document.querySelector(selector).hidden = !visible;
  }

  setState(next) {
    this.state = next;
    this.show('#title', next === 'title');
    this.show('#pause', next === 'pause');
    this.show('#exit', next === 'exit');
    this.show('#dialogue', next === 'dialogue');
    this.show('#phrase', next === 'phrase');
    this.show('#sommario', next === 'sommario');
    if (next !== 'phrase') this.engine.hold = 0;
    if (next !== 'slide') this.deck.layer.hidden = true;
    const exploring = next === 'play' || next === 'dialogue';
    this.hud.root.hidden = !exploring;
    this.input.enabled = next === 'play';
    this.engine.hold = 0;
  }

  markVisited(stationIndex) {
    if (this.visited.has(stationIndex)) return;
    this.visited.add(stationIndex);
    save(storeKey(this.roomId), [...this.visited]);
    this.hud.setVisited(this.visited);
  }

  /* ───────────────────── Cambio sala ───────────────────── */

  /**
   * Scambia la sala attiva: nasconde il gruppo di quella corrente, mostra l'altra
   * e riposiziona personaggio, camera, HUD e mazzo di slide.
   * Le due sale condividono lo spazio di coordinate: il passaggio è una "porta".
   */
  switchRoom(targetId, { silent = false } = {}) {
    if (targetId === this.roomId) return;
    if (this.roomId === 4 && targetId !== 4) this.rooms[4].stopFilmato();
    this.dialogue = null;
    this.hud.hideTag();
    this.hud.setPrompt(null);

    this.room.group.visible = false;                 // il gruppo della sala corrente
    const target = this.rooms[targetId];
    target.group.visible = true;
    this.roomId = targetId;
    this.room = target;

    this.player.room = target;
    this.player.position.copy(target.spawn);
    this.player.velocity.set(0, 0, 0);
    this.player.heading = target.spawnHeading;
    this.player.group.rotation.y = target.spawnHeading;

    this.rig = new FollowCamera(this.camera, target);
    this.hud = new Hud(document.getElementById('hud'), target);
    this.hud.setVisited(this.visited);
    this.deck.setRoom(target);

    // aggiorna l'etichetta della sala nell'HUD
    const chip = document.querySelector('.chip-room b');
    const label = document.querySelector('.chip-room span');
    if (chip) chip.textContent = `Sala ${target.data.number}`;
    if (label) label.textContent = target.data.title;

    this.engine.forceShadow = true;
    if (silent) return;                              // il tour cambia sala senza dialoghi
    window.__buildExitCard?.(targetId);              // la scheda d'uscita elenca le sale successive
    this.talk(target.guide.lines);                   // la nuova guida dà il benvenuto
  }

  /* ───────────────────────────── Ciclo ───────────────────────────── */

  tick(dt, t) {
    const { input } = this;
    switch (this.state) {
      case 'title': this.tickTitle(t); break;
      case 'enter': this.tickEnter(dt, t); break;
      case 'play': this.tickPlay(dt, t); break;
      case 'dialogue': this.tickDialogue(dt, t); break;
      case 'slide': this.deck.tick(input); break;
      case 'phrase': if (input.hit('Escape')) this.closePhrasePicker(); break;
      case 'sommario': if (input.hit('Escape', 'Enter')) this.closeSommario(); break;
      case 'tour':
        this.tour.tick(dt);
        if (input.hit('Escape')) this.tour.stop();
        break;
      case 'pause': if (input.hit('Escape', 'Enter', 'Space')) this.setState('play'); break;
      default: break;
    }
    if (this.state === 'slide' || this.state === 'pause' || this.state === 'exit') {
      // la scena dietro è ferma e coperta: si ridisegna un frame ogni tre
      this.engine.hold = 2;
      this.player.fig.animate(dt, t, { move: 0 });
    }
    if (this.state !== 'title') this.room.update(dt, t, this.player.position, this.camera);
    input.flush();
  }

  tickTitle(t) {
    // lenta arcata sul lato del mare, guardando il colonnato
    const a = -0.12 + Math.sin(t * 0.05) * 0.42;
    this.camera.position.set(2 - Math.cos(a) * 124, 37, 2 + Math.sin(a) * 124);
    this.camera.lookAt(this.titleLook);
    this.setTitleShift(1);
  }

  /** Su schermi larghi la scena scorre a destra per lasciare spazio al titolo. */
  setTitleShift(amount) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const shift = this.titleShift * amount;
    if (shift > 0.001) this.camera.setViewOffset(w, h, -shift * w, 0, w, h);
    else this.camera.clearViewOffset();
  }

  begin() {
    this.from.copy(this.camera.position);
    this.fromLook.copy(this.titleLook);
    this.rig.yaw = this.room.spawnHeading;
    this.rig.pitch = 0.72;
    this.rig.targetDistance = this.rig.distance = 16;
    this.entering = 0;
    this.setState('enter');
  }

  tickEnter(dt, t) {
    this.entering = Math.min(1, this.entering + dt / ENTER_TIME);
    const k = 1 - Math.pow(1 - this.entering, 3);
    this.player.update(dt, t, IDLE, this.rig.yaw);     // fermo, ma respira e ammicca
    this.rig.update(dt, IDLE, this.player, false);
    this.camera.position.lerpVectors(this.from, this.rig.position, k);
    LOOK.lerpVectors(this.fromLook, this.rig.look, k);
    this.camera.lookAt(LOOK);
    this.setTitleShift(1 - k);
    if (this.entering >= 1) this.talk(this.room.guide.lines);
  }

  tickPlay(dt, t) {
    const { input, player } = this;
    player.update(dt, t, input, this.rig.yaw);
    this.rig.update(dt, input, player);
    // durante le proiezioni (demo o filmato) l'aula dirige la camera: il rig non la sovrascrive
    if (!(this.room.demoActive || this.room.filmActive)) this.rig.apply();
    this.setFocus(this.findNear());
    if (input.hit('Escape')) this.setState('pause');
    else if (this.near && input.hit(...INTERACT)) this.use(this.near);
    // il bottone del filmato vive solo nella Sala 4, fuori dalle proiezioni
    const filmBtn = document.getElementById('btn-filmato');
    if (filmBtn) filmBtn.hidden = this.roomId !== 4 || this.room.demoActive || this.room.filmActive;
    // il sommario è sempre a portata di mano (fuori dalle proiezioni)
    const sommBtn = document.getElementById('btn-sommario');
    if (sommBtn) sommBtn.hidden = this.room.demoActive || this.room.filmActive;
  }

  /** L'interazione più vicina: una stazione, la guida o l'uscita. */
  findNear() {
    const p = this.player.position;
    let best = null;
    let bestDistance = Infinity;
    const consider = (item, x, z, range) => {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < range && d < bestDistance) {
        best = item;
        bestDistance = d;
      }
    };
    this.room.stations.forEach((station, index) => consider({ kind: 'station', station, index }, station.position.x, station.position.z, 7.5));
    consider({ kind: 'guide' }, this.room.guide.position.x, this.room.guide.position.z, 7);
    if (this.room.exit) consider({ kind: 'exit' }, this.room.exit.position.x, this.room.exit.position.z, this.room.exit.radius);
    return best;
  }

  setFocus(near) {
    this.near = near;
    for (const station of this.room.stations) station.talking = false;
    this.room.guide.talking = false;
    this.hud.setPrompt(null);
    this.hud.hideTag();
    // durante le proiezioni dell'aula la narrazione è dei fumetti 3D
    if (this.room.demoActive || this.room.filmActive) {
      this.near = null;
      return;
    }
    if (!near) return;

    if (near.kind === 'station') {
      const { station } = near;
      station.talking = true;
      const { name, line } = station.data.npc;
      if (this.toScreen(station.anchor, POINT)) this.hud.setTag(POINT.x, POINT.y, name, line);
      const label = station.data.year ?? station.data.id;
      this.hud.setPrompt(this.visited.has(near.index) ? `Rivedi la scheda · ${label}` : `Apri la scheda · ${label}`);
    } else if (near.kind === 'guide') {
      this.room.guide.talking = true;
      this.hud.setPrompt('Parla con la Guida');
    } else {
      this.hud.setPrompt(`Varca la porta · ${this.room.exit.label}`);
    }
  }

  /** Proietta un punto del mondo in pixel dello schermo. False se è fuori vista. */
  toScreen(world, out) {
    POINT.copy(world).project(this.camera);
    out.set((POINT.x * 0.5 + 0.5) * window.innerWidth, (-POINT.y * 0.5 + 0.5) * window.innerHeight);
    const w = window.innerWidth;
    const h = window.innerHeight;
    // il fumetto è largo e sta sopra il punto: servono margini ampi
    return POINT.z < 1 && out.x > 180 && out.x < w - 180 && out.y > 96 && out.y < h - 120;
  }

  use(near) {
    if (!near) return;
    if (near.kind === 'station') {
      // il terminale della Sala 4 apre la scelta delle frasi invece dello slide
      if (this.roomId === 4 && near.station.data.id === 'FRASE') {
        this.openPhrasePicker();
        return;
      }
      this.setState('slide');
      this.deck.open(near.index);
    } else if (near.kind === 'guide') {
      this.talk(this.guideLines());
    } else if (near.kind === 'exit') {
      if (this.roomId === 1) this.switchRoom(2);
      else if (this.roomId === 2) this.switchRoom(3);
      else if (this.roomId === 3) this.switchRoom(4);
      else if (this.roomId === 4) this.switchRoom(5);
      else this.setState('exit');
    }
  }

  /* ───────────────────────────── Dialoghi ───────────────────────────── */

  guideLines() {
    const stations = this.room.stations;
    const seen = stations.filter((_, i) => this.visited.has(i)).length;
    const nameOf = (s) => s.data.year ?? s.data.id;
    if (seen === 0) return this.room.guide.lines;
    if (seen < stations.length) {
      const next = stations.find((_, i) => !this.visited.has(i)).data;
      return [`Hai visto ${seen} stazioni su ${stations.length}.`, `La prossima: ${nameOf(next)} — ${next.title.join(' ')}.`];
    }
    return [this.room.data.outro ?? 'Puoi passare alla sala successiva dalla porta in fondo.'];
  }

  talk(lines) {
    this.dialogue = { lines, index: 0, chars: 0 };
    this.hud.setPrompt(null);
    this.hud.hideTag();
    this.setState('dialogue');
    document.querySelector('#dlg-who').textContent = this.room.guide.name;
    this.paintDialogue();
  }

  paintDialogue() {
    const d = this.dialogue;
    const line = d.lines[d.index];
    const text = line.slice(0, Math.floor(d.chars));
    const ready = Math.floor(d.chars) >= line.length;
    document.querySelector('#dlg-text').textContent = text;
    document.querySelector('#dlg-text').classList.toggle('typing', !ready);
    document.querySelector('#dlg-next').hidden = !ready;
  }

  tickDialogue(dt, t) {
    this.player.update(dt, t, IDLE, this.rig.yaw);
    const d = this.dialogue;
    const full = d.lines[d.index].length;
    if (d.chars < full) {
      d.chars = Math.min(full, d.chars + dt * 55);
      this.paintDialogue();
    }
    if (this.input.hit('Escape', 'Enter')) this.skipDialogue();
    else if (this.input.hit('KeyE', 'Space')) this.advanceDialogue();
  }

  /** Chiude subito il dialogo in corso. */
  skipDialogue() {
    this.dialogue = null;
    this.setState('play');
  }

  advanceDialogue() {
    const d = this.dialogue;
    const full = d.lines[d.index].length;
    if (d.chars < full) {
      d.chars = full;
      this.paintDialogue();
    } else if (++d.index >= d.lines.length) {
      this.dialogue = null;
      this.setState('play');
    } else {
      d.chars = 0;
      this.paintDialogue();
    }
  }

  /* ─────────────────── Sommario scene ─────────────────── */

  openSommario() {
    const layer = document.getElementById('sommario');
    const sale = document.getElementById('somm-sale');
    const film = document.getElementById('somm-film');
    sale.replaceChildren();
    film.replaceChildren();
    for (const room of ROOMS) {
      const btn = el_somm(`Sala ${room.number}`, room.title, () => {
        this.closeSommario();
        if (this.roomId !== room.number) this.switchRoom(room.number, { silent: true });
        this.setState('play');
      });
      sale.append(btn);
    }
    const prove = [
      [0, 19, 'Filmato completo (≈ 47 s)'],
      [0, 3, 'Prova 1 · solo top-8'],
      [4, 12, 'Prova 2 · espansione 8 → 16'],
      [13, 18, 'Prova 3 · loop degli 8'],
    ];
    for (const [from, until, label] of prove) {
      const btn = el_somm('🎬', label, () => {
        this.closeSommario();
        if (this.roomId !== 4) this.switchRoom(4, { silent: true });
        this.setState('play');
        this.room.startFilmato(from, until);
      });
      film.append(btn);
    }
    function el_somm(b, label, fn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const bold = document.createElement('b');
      bold.textContent = b;
      btn.append(bold, document.createTextNode(label));
      btn.addEventListener('click', fn);
      return btn;
    }
    this.setState('sommario');
    this.hud.setPrompt(null);
    this.hud.hideTag();
  }

  closeSommario() {
    document.getElementById('sommario').hidden = true;
    this.setState('play');
  }

  /* ─────────────────── Scelta della frase (Sala 4) ─────────────────── */

  openPhrasePicker() {
    const layer = document.getElementById('phrase');
    const list = layer.querySelector('.phrase-list');
    list.replaceChildren();
    for (const [i, phrase] of this.room.data.phrases.entries()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phrase-btn';
      btn.textContent = phrase.text;
      btn.addEventListener('click', () => {
        layer.hidden = true;
        this.setState('play');
        this.room.startDemo(i);
      });
      list.append(btn);
    }
    this.setState('phrase');
    this.hud.setPrompt(null);
  }

  closePhrasePicker() {
    document.getElementById('phrase').hidden = true;
    this.setState('play');
  }

  /* ───────────────────────────── Menu ───────────────────────────── */

  restart() {
    this.visited.clear();
    save(storeKey(this.roomId), []);
    this.hud.setVisited(this.visited);
    this.player.position.copy(this.room.spawn);
    this.player.velocity.set(0, 0, 0);
    this.player.heading = this.room.spawnHeading;
    this.player.group.rotation.y = this.room.spawnHeading;
    this.rig.yaw = this.room.spawnHeading;
    this.rig.snap(this.player.position);
    this.setState('play');
  }

  toTitle() {
    this.setState('title');
  }
}

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* memorizzazione non disponibile */ }
}
