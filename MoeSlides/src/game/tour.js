import * as THREE from 'three';

/**
 * Tour cinematografico: riproduce il percorso completo nelle 4 sale come un
 * video, con i controlli del player (play/pausa, capitoli, barra di avanzamento).
 *
 * Ogni "capitolo" è una ripresa: sala, keyframe di camera (da → a), sottotitolo.
 * Il capitolo dell'aula lancia la dimostrazione vera e propria e usa la camera
 * cinematografica della stanza, come se fosse un filmato incorporato.
 */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOMINAL_DEMO = 47;

/* ───────────────────────── Scaletta ───────────────────────── */

const SHOTS = [
  {
    room: 1, dur: 9, title: 'La storia dei MoE',
    caption: 'Sala 1 · tre tappe raccontano trentacinque anni di Mixture of Experts.',
    p0: V(2, 9, -30), l0: V(10.5, 6, -10), p1: V(2, 8.5, 18), l1: V(10.5, 6, 16),
  },
  {
    room: 1, dur: 6, title: '1991 · gli inizi',
    caption: 'Jacobs, Jordan, Nowlan e Hinton: una squadra di espertini e un gate che sceglie.',
    p0: V(0.5, 13, -12), l0: V(8.3, 4.5, -4.5), p1: V(2.5, 11.5, -9), l1: V(8.3, 4, -4.5),
  },
  {
    room: 1, dur: 6, title: '2023 · Mixtral',
    caption: '8 esperti, il router ne sceglie 2 per ogni parola. Pesi aperti per tutti.',
    p0: V(0.5, 13, -1), l0: V(8.3, 4.5, 4.5), p1: V(2.5, 11.5, 2), l1: V(8.3, 4, 4.5),
  },
  {
    room: 1, dur: 6, title: 'Oggi · i moderni',
    caption: '256 esperti, ne lavorano 8 + 1: è la ricetta di Qwen4-35B-A3B.',
    p0: V(0.5, 13, 6), l0: V(8.3, 4.8, 13.5), p1: V(2.5, 11.5, 9.5), l1: V(8.3, 4.4, 13.5),
  },
  {
    room: 2, dur: 8, title: 'La fabbrica dei token',
    caption: 'Sala 2 · nel transformer denso ogni parola viaggia sulla catena di montaggio.',
    p0: V(-1, 15.5, -30), l0: V(-9, 1.5, -16), p1: V(-1, 15, 4), l1: V(-9, 1.5, 3),
  },
  {
    room: 2, dur: 6, title: "L'attenzione",
    caption: "L'attention: ogni parola guarda tutte le altre, e il testo acquista senso.",
    p0: V(11, 15.5, -16), l0: V(4, 4.5, -8.7), p1: V(8.5, 13.5, -11), l1: V(4, 4.2, -8.7),
  },
  {
    room: 2, dur: 6, title: 'Il laboratorio FFN',
    caption: 'Ogni token si arricchisce da sola: è la parte con più parametri di tutto il modello.',
    p0: V(11, 15.5, 9), l0: V(4, 4.5, 2.7), p1: V(8.5, 13.5, 6), l1: V(4, 4.2, 2.7),
  },
  {
    room: 3, dur: 8, title: 'Il MoE in piano',
    caption: 'Sala 3 · lo schema di Qwen4: il token entra, la previsione esce.',
    p0: V(1, 16, -36), l0: V(4, 1.5, -16), p1: V(1, 15.5, -20), l1: V(4, 1.5, 0),
  },
  {
    room: 3, dur: 6, title: 'Router ed esperti',
    caption: 'Il router convoca 8 esperti su 256, più 1 condiviso sempre attivo.',
    p0: V(10.5, 15, -13), l0: V(4, 4, -7), p1: V(8, 13, -9.5), l1: V(4, 3.8, -7),
  },
  {
    room: 3, dur: 6, title: 'Cosa significa A3B',
    caption: 'Active 3B: 35 miliardi di parametri, circa 3 al lavoro per ogni token.',
    p0: V(10.5, 14, 2.5), l0: V(4, 4, 8), p1: V(8, 12.5, 6), l1: V(4, 3.8, 8),
  },
  {
    room: 4, dur: 8, title: "L'aula universitaria",
    caption: "Sala 4 · gli esperti sono studenti: il professore li chiama alla lavagna.",
    p0: V(0, 18, -30), l0: V(0, 2.5, 4), p1: V(0, 17.5, -20), l1: V(0, 2.5, 12),
  },
  {
    room: 4, demo: 0, dur: NOMINAL_DEMO, cinematic: true, title: 'La lezione',
    caption: 'Il professore chiama gli 8… e con l\u2019espansione valuta la perplessità e arriva a 16. Poi, 40 aule e la decodifica.',
    p0: V(-10, 13.5, 6), l0: V(0, 3.5, 15), p1: V(-10, 13.5, 6), l1: V(0, 3.5, 15),
  },
  {
    room: 4, dur: 5, title: 'Il risultato',
    caption: 'La parola più probabile completa la frase: il viaggio del token è fatto.',
    p0: V(1, 10.5, 14), l0: V(9.5, 5, 22), p1: V(3.5, 8.5, 17.5), l1: V(9.5, 5, 22),
  },
  {
    room: 5, dur: 8, title: "L'espansione",
    caption: 'Sala 5 · più esperti quando il router è indeciso: da 8 fino a 16, solo nelle 10 aule full attention.',
    p0: V(-1, 15.5, -30), l0: V(4, 4, -16), p1: V(-1, 14, -8), l1: V(4, 4, 8),
  },
  {
    room: 5, dur: 6, title: 'I risultati',
    caption: 'Paper su Zenodo: accuratezza invariata (84,5% ≈ 84,0%), token di reasoning −8,5%, latenza −10,9%.',
    p0: V(3, 9, 12), l0: V(0, 8, 22), p1: V(5, 8, 14), l1: V(0, 7, 22),
  },
  {
    room: 1, dur: 8, title: 'Fine',
    caption: 'Ora sai come funziona un Mixture of Experts… e come si trucca il motore!',
    p0: V(-88, 46, -60), l0: V(0, 8, 0), p1: V(-48, 30, -72), l1: V(0, 10, 8),
  },
];

const TOTAL = SHOTS.reduce((acc, shot) => acc + shot.dur, 0);
const ease = (k) => k * k * (3 - 2 * k);

export class TourController {
  constructor(game) {
    this.game = game;
    this.layer = document.getElementById('tour');
    this.el = {
      fill: this.layer.querySelector('#tour-fill'),
      track: this.layer.querySelector('#tour-track'),
      time: this.layer.querySelector('#tour-time'),
      chapter: this.layer.querySelector('#tour-chapter'),
      caption: this.layer.querySelector('#tour-caption-text'),
      play: this.layer.querySelector('.tour-play'),
    };
    this.active = false;
    this.paused = false;
    this.index = 0;
    this.t = 0;
    this.elapsed = 0;
    this.demoHold = 0;

    this.el.play.addEventListener('click', () => this.togglePause());
    this.layer.querySelector('.tour-prev').addEventListener('click', () => this.prev());
    this.layer.querySelector('.tour-next').addEventListener('click', () => this.next());
    this.layer.querySelector('.tour-close').addEventListener('click', () => this.stop());
    this.el.track.addEventListener('click', (e) => {
      const rect = this.el.track.getBoundingClientRect();
      const fraction = (e.clientX - rect.left) / rect.width;
      this.seek(fraction * TOTAL);
    });

    // tacche dei capitoli sulla barra
    let acc = 0;
    for (const shot of SHOTS.slice(0, -1)) {
      acc += shot.dur;
      const tick = document.createElement('i');
      tick.style.left = `${(acc / TOTAL) * 100}%`;
      this.el.track.append(tick);
    }
  }

  start() {
    this.active = true;
    this.paused = false;
    this.elapsed = 0;
    this.game.player.group.visible = false;
    this.layer.hidden = false;
    this.enterShot(0);
    this.game.setState('tour');
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.layer.hidden = true;
    this.game.player.group.visible = true;
    if (this.game.roomId !== 1) this.game.switchRoom(1, { silent: true });
    this.game.setState('title');
  }

  togglePause() {
    this.paused = !this.paused;
    this.el.play.textContent = this.paused ? '▶' : '⏸';
  }

  next() {
    if (this.index < SHOTS.length - 1) this.enterShot(this.index + 1);
    else this.stop();
  }

  prev() {
    if (this.t > 2.5) this.enterShot(this.index);          // riavvia la ripresa
    else if (this.index > 0) this.enterShot(this.index - 1);
  }

  seek(time) {
    let acc = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      if (time < acc + SHOTS[i].dur || i === SHOTS.length - 1) {
        this.enterShot(Math.max(0, i));
        return;
      }
      acc += SHOTS[i].dur;
    }
  }

  enterShot(i) {
    this.index = i;
    this.t = 0;
    this.demoHold = 0;
    const shot = SHOTS[i];
    if (this.game.roomId !== shot.room) this.game.switchRoom(shot.room, { silent: true });
    if (shot.demo !== undefined) this.game.room.startDemo(shot.demo);
    if (shot.p0) {
      this.game.camera.position.copy(shot.p0);
      this.game.camera.lookAt(shot.l0);
    }
    this.el.caption.textContent = shot.caption;
    this.el.chapter.textContent = `${i + 1}/${SHOTS.length} · ${shot.title}`;
    this.updateBar();
  }

  updateBar() {
    this.el.fill.style.width = `${Math.min(100, (this.elapsed / TOTAL) * 100)}%`;
    const s = Math.floor(this.elapsed);
    this.el.time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  tick(dt) {
    if (!this.active || this.paused) return;
    const shot = SHOTS[this.index];
    this.t += dt;
    this.elapsed = Math.min(TOTAL, this.elapsed + dt);

    if (shot.cinematic) {
      // la camera la dirige la stanza (seguo il token, poi la lavagna):
      // il capitolo finisce quando la dimostrazione è finita
      if (!this.game.room.demoActive) {
        this.demoHold += dt;
        if (this.demoHold > 1.2) this.next();
        return;
      }
      this.demoHold = 0;
    } else {
      const k = ease(Math.min(1, this.t / shot.dur));
      this.game.camera.position.lerpVectors(shot.p0, shot.p1, k);
      _look.lerpVectors(shot.l0, shot.l1, k);
      this.game.camera.lookAt(_look);
      if (this.t >= shot.dur) this.next();
    }
    this.updateBar();
  }
}

const _look = new THREE.Vector3();
