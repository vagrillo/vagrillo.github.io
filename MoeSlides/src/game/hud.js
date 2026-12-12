/** La UI di gioco sopra la scena: intestazione della sala, avanzamento, suggerimenti e fumetti. */

const QUALITY_LABEL = { auto: 'Automatica', high: 'Alta', medium: 'Media', low: 'Bassa' };

export class Hud {
  constructor(root, room) {
    this.root = root;
    const find = (selector) => root.querySelector(selector);
    this.progress = find('#progress-label');
    this.dots = [];
    const dotsBox = find('#progress-dots');
    dotsBox.replaceChildren();                    // il cambio sala ricrea l'HUD: niente palline doppie
    const word = room.data.number === 1 ? 'tappe' : 'stazioni';
    for (let i = 0; i < room.stations.length; i++) {
      const dot = document.createElement('i');
      dot.title = room.stations[i].year ?? room.stations[i].id;
      dotsBox.append(dot);
      this.dots.push(dot);
    }
    this.progressWord = word;
    this.prompt = find('#prompt');
    this.promptText = find('#prompt-text');
    this.tag = find('#tag');
    this.tagName = find('#tag-name');
    this.tagLine = find('#tag-line');
    this.note = find('#quality-note');
    this.noteTimer = 0;
    this.room = room;
  }

  show() { this.root.hidden = false; }
  hide() { this.root.hidden = true; }

  setVisited(visited) {
    const n = this.room.stations.length;
    this.dots.forEach((dot, i) => dot.classList.toggle('done', visited.has(i)));
    const count = this.room.stations.filter((_, i) => visited.has(i)).length;
    this.progress.textContent = `${count} / ${n} ${this.progressWord}`;
    this.progress.classList.toggle('complete', count === n);
  }

  /** Il pulsante d'azione vicino al personaggio. `text` null lo nasconde. */
  setPrompt(text) {
    if (!text) {
      this.prompt.hidden = true;
      return;
    }
    this.promptText.textContent = text;
    this.prompt.hidden = false;
  }

  /** Fumetto agganciato a un punto della scena (coordinate in pixel). */
  setTag(x, y, name, line) {
    this.tagName.textContent = name;
    this.tagLine.textContent = line;
    this.tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 16px))`;
    this.tag.hidden = false;
  }

  hideTag() {
    this.tag.hidden = true;
  }

  /** Messaggio breve in basso (es. la qualità scelta dal regolatore automatico). */
  showNote(text) {
    this.note.textContent = text;
    this.note.hidden = false;
    clearTimeout(this.noteTimer);
    this.noteTimer = setTimeout(() => { this.note.hidden = true; }, 2800);
  }

  qualityNote(mode, ratio, shadows) {
    if (mode !== 'auto') return;
    const percent = Math.round(ratio * 100);
    this.showNote(shadows ? `Qualità automatica: risoluzione al ${percent}%` : `Qualità automatica: risoluzione al ${percent}%, ombre spente`);
  }
}

export { QUALITY_LABEL };
