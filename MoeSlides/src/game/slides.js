import { EVENT } from '../content/chapters.js';
import { token } from '../core/palette.js';

/** Le slide: pagine HTML landscape 16:9, impaginate come le card del volantino. */

export const SLIDE_W = 1280;
export const SLIDE_H = 720;

/* ───────────────────────────── Helper DOM ───────────────────────────── */

/** Crea un elemento: `className`, poi figli (nodi o testo) e, in mezzo, oggetti di attributi. */
function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    if (child == null || child === false) continue;
    if (child instanceof Node) node.append(child);
    else if (typeof child === 'object') for (const [name, value] of Object.entries(child)) node.setAttribute(name, value);
    else node.append(document.createTextNode(child));
  }
  return node;
}

const LOGOS = [
  ['gdg', 'Google Developer Groups'],
  ['gdg-nebrodi-h', 'GDG Nebrodi'],
  ['iis-verona-trento-h', 'IIS Verona Trento · Dipartimento di Informatica'],
  ['devfest-mediterranean', 'DevFest Mediterranean'],
  ['wtm-italia', 'Women Techmakers Italia'],
  ['flutter-messina', 'Flutter Messina'],
];

const logoRow = (className) => el('div', className,
  ...LOGOS.map(([file, alt]) => el('img', 'logo', { src: `assets/logos/${file}.png`, alt })));

/* ───────────────────────────── Blocchi ───────────────────────────── */

const bullets = (items) => el('ul', 's-bullets', ...items.map((text) => el('li', null, text)));

const numbers = (items) => el('div', 's-numbers',
  ...items.map(({ value, label }) => el('div', 'num', el('b', null, value), el('span', null, label))));

function table(spec) {
  return el('table', 's-table',
    el('thead', null, el('tr', null, ...spec.head.map((h) => el('th', null, h)))),
    el('tbody', null, ...spec.rows.map((row) => el('tr', null, ...row.map((cell, i) => el('td', i === 0 ? 'key' : null, cell))))));
}

/** Barre orizzontali: lunghezza = parametri totali (scala radice), parte chiara = parametri attivi. */
function chart(rows) {
  const max = Math.sqrt(Math.max(...rows.map((r) => r.total)));
  return el('div', 's-chart', ...rows.map(({ name, total, active }) => {
    const percent = Math.round((active / total) * 100);
    return el('div', 'row',
      el('span', 'name', name),
      el('span', 'track', { style: `width:${((Math.sqrt(total) / max) * 100).toFixed(1)}%` }, el('i', null, { style: `width:${percent}%` })),
      el('span', 'val', `${fmt(total)}B totali · `, el('b', null, `${fmt(active)}B attivi`), ` · ${percent}%`));
  }), el('p', 's-note', 'La barra è il modello intero (scala radice); la parte chiara ciò che si accende per ogni token.'));
}

const fmt = (n) => (n >= 100 ? String(Math.round(n)) : String(n).replace('.', ','));

/* ───────────────────────────── Schemi SVG ───────────────────────────── */

const INK = token('--navy-900');
const SOFT = '#7F96AA';
const PAPER = '#FFFFFF';

/** Un nodo dello schema. */
const box = (x, y, w, h, fill, lines, { stroke = PAPER, color = INK, size = 15 } = {}) => {
  const text = lines.map((line, i) =>
    `<text x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * (size + 3) + size * 0.36}" text-anchor="middle" ` +
    `font-family="'Open Sans', sans-serif" font-weight="${i === 0 ? 700 : 400}" font-size="${i === 0 ? size : size - 2}" ` +
    `fill="${color}" fill-opacity="${i === 0 ? 1 : 0.78}">${line}</text>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="3"/>${text}`;
};
const line = (x1, y1, x2, y2, { color = SOFT, width = 2, dash = '' } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>`;

const COLORS = ['#EA4335', '#FBBC04', '#34A853', '#237EE2', '#40DDFD', '#F1CB79', '#BDEBC4', '#FFC4C6'];
const LIT = '#40DDFD';

/**
 * Schema di un blocco MoE: token a sinistra, router in alto, esperti a destra, uscita in fondo.
 * `lit` = indici degli esperti accesi; `shared` = esperto condiviso sempre acceso sopra.
 */
function moeDiagram({ count, lit, shared = false, gate = ['router'], experts, note }) {
  const W = 600;
  const H = 300;
  const out = [];
  const right = 372;
  const ew = 132;
  const pitch = 250 / count;
  const eh = Math.min(pitch - 8, 52);
  const cy = (i) => 30 + pitch * (i + 0.5);

  out.push(box(12, 122, 86, 56, PAPER, ['token']));
  out.push(line(98, 150, right - 34, 150, { color: '#34506B', width: 5 }));
  out.push(box(150, 26, 150, 56, '#F1CB79', gate, { stroke: INK }));
  out.push(line(98, 150, 150, 54, { color: '#F1CB79', dash: '6 6' }));

  for (let i = 0; i < count; i++) {
    const y = cy(i) - eh / 2;
    const on = lit.includes(i);
    const fill = experts === 'plain' ? (on ? LIT : '#1C3450') : COLORS[i % COLORS.length];
    const stroke = on ? PAPER : '#5F7A92';
    out.push(line(225, 82, right, cy(i), { color: on ? '#F1CB79' : '#34506B', width: on ? 3 : 2, dash: '5 5' }));
    out.push(line(98, 150, right, cy(i), { color: on ? PAPER : '#34506B', width: on ? 3 : 2 }));
    out.push(box(right, y, ew, eh, fill, on ? [`esperto ${i + 1}`] : [`${i + 1}`],
      { stroke, color: experts === 'plain' && !on ? SOFT : INK, size: on ? 15 : 13 }));
    out.push(line(right + ew, cy(i), 552, 150, { color: on ? PAPER : '#34506B', width: on ? 3 : 2 }));
  }
  if (shared) {
    out.push(box(150, 196, 150, 56, '#F1CB79', ['esperto', 'condiviso'], { stroke: INK }));
    out.push(line(98, 150, 150, 224, { color: '#F1CB79' }));
    out.push(line(300, 224, 552, 150, { color: '#F1CB79' }));
  }
  out.push(`<circle cx="552" cy="150" r="15" fill="${PAPER}"/><text x="552" y="156" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="17" fill="${INK}">Σ</text>`);
  out.push(`<text x="552" y="112" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="15" fill="${PAPER}">uscita</text>`);
  if (note) out.push(`<text x="150" y="292" font-family="'Open Sans', sans-serif" font-size="14" fill="${SOFT}">${note}</text>`);

  return `<svg class="s-diagram" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schema del blocco Mixture of Experts">${out.join('')}</svg>`;
}

/** Il ritmo di Qwen4: 10 gruppi di 4 strati — 3 lineari (navy) + 1 full attention (cyan). */
function pattern31Diagram() {
  const out = [];
  const gw = 42, x0 = 14, y0 = 40;
  for (let g = 0; g < 10; g++) {
    for (let k = 0; k < 4; k++) {
      const x = x0 + g * (gw + 6);
      const y = y0 + k * 24;
      const full = k === 3;
      out.push(`<rect x="${x}" y="${y}" width="36" height="20" rx="5" fill="${full ? '#40DDFD' : '#1C3450'}" stroke="${full ? '#FFFFFF' : '#3A5470'}" stroke-width="1.5"/>`);
    }
    if (g === 0) {
      out.push(`<text x="${x0 + 18}" y="${y0 + 4 * 24 + 26}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="12" fill="#F1CB79">gruppo 1</text>`);
    }
  }
  out.push(`<text x="${x0 + 18 + 10 * (gw + 6) - 6}" y="${y0 - 12}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="13" fill="#7F96AA">…10 volte</text>`);
  const lx = x0 + 18;
  out.push(`<text x="${lx}" y="${y0 + 150}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="13" fill="#40DDFD">■ full attention (10 su 40)</text>`);
  out.push(`<text x="${lx}" y="${y0 + 172}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-size="13" fill="#7F96AA">■ attenzione lineare veloce (30 su 40)</text>`);
  out.push(`<text x="14" y="${y0 + 212}" font-family="'Open Sans', sans-serif" font-size="13" fill="#7F96AA">in ogni gruppo: 3 aule veloci → 1 aula completa → e il giro riparte</text>`);
  return `<svg class="s-diagram" viewBox="0 0 600 300" role="img" aria-label="Ritmo 3:1 degli strati di Qwen4">${out.join('')}</svg>`;
}

/** Griglia 16×16 = 256 esperti: 8 convocati (ciano) + 1 condiviso (oro). */
function grid256Diagram() {
  const out = [];
  const cell = 13, gap = 2, x0 = 14, y0 = 12;
  const lit = new Set([40, 73, 121, 147, 163, 200, 229, 244]);
  const shared = 136;
  for (let i = 0; i < 256; i++) {
    const r = Math.floor(i / 16), c = i % 16;
    const on = lit.has(i);
    const isShared = i === shared;
    out.push(`<rect x="${x0 + c * (cell + gap)}" y="${y0 + r * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="${isShared ? '#F1CB79' : on ? '#40DDFD' : '#1C3450'}" stroke="${on || isShared ? '#FFFFFF' : '#3A5470'}" stroke-width="1.5"/>`);
  }
  const lx = 292;
  const rows = [
    ['256 esperti per strato MoE', '#FFFFFF', 700],
    ['8 convocati dal router (ciano)', '#40DDFD', 400],
    ['1 condiviso, sempre attivo (oro)', '#F1CB79', 400],
    ['gli altri dormono (blu scuro)', '#7F96AA', 400],
  ];
  rows.forEach(([text, color, weight], i) => {
    out.push(`<text x="${lx}" y="${70 + i * 26}" font-family="'Open Sans', sans-serif" font-weight="${weight}" font-size="${i === 0 ? 15 : 13.5}" fill="${color}">${text}</text>`);
  });
  out.push(`<text x="${lx}" y="${196}" font-family="'Open Sans', sans-serif" font-size="13" fill="#7F96AA">ogni strato del modello ha la</text>`);
  out.push(`<text x="${lx}" y="${216}" font-family="'Open Sans', sans-serif" font-size="13" fill="#7F96AA">propria griglia e il proprio router</text>`);
  out.push(`<text x="${x0}" y="${288}" font-family="'Open Sans', sans-serif" font-size="13" fill="#7F96AA">il router cambia squadra a ogni token: la composizione è diversa parola per parola</text>`);
  return `<svg class="s-diagram" viewBox="0 0 600 300" role="img" aria-label="Griglia dei 256 esperti">${out.join('')}</svg>`;
}

/** Schema dell'attention: Q,K,V → punteggi → softmax → somma pesata. */
function attentionDiagram() {
  const out = [];
  const P = PAPER, I = INK;
  out.push(box(12, 118, 78, 56, P, ['token x']));
  // tre proiettori
  const pk = [['Q', '#EA4335', 20], ['K', '#FBBC04', 108], ['V', '#34A853', 196]];
  for (const [name, c, y] of pk) {
    out.push(`<rect x="122" y="${y}" width="66" height="44" rx="9" fill="${c}"/>`);
    out.push(`<text x="155" y="${y + 28}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="17" fill="${I}">${name}</text>`);
    out.push(line(90, 146, 122, y + 22, { color: SOFT }));
  }
  // punteggi Q·Kᵀ
  out.push(`<rect x="222" y="64" width="128" height="56" rx="10" fill="${P}"/>`);
  out.push(`<text x="286" y="88" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="15" fill="${I}">Q·Kᵀ</text>`);
  out.push(`<text x="286" y="108" text-anchor="middle" font-family="'Open Sans', sans-serif" font-size="13" fill="${SOFT}">√d_k</text>`);
  out.push(line(188, 42, 222, 84, { color: SOFT }));
  out.push(line(188, 130, 222, 96, { color: SOFT }));
  // softmax
  out.push(`<rect x="384" y="64" width="104" height="56" rx="10" fill="#F1CB79"/>`);
  out.push(`<text x="436" y="98" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="15" fill="${I}">softmax</text>`);
  out.push(line(350, 92, 384, 92, { color: SOFT }));
  // pesi × V
  out.push(`<circle cx="530" cy="92" r="15" fill="${P}"/>`);
  out.push(`<text x="530" y="98" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="17" fill="${I}">×</text>`);
  out.push(line(488, 92, 515, 92, { color: SOFT }));
  out.push(line(188, 218, 515, 92, { color: SOFT }));
  out.push(`<text x="530" y="60" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="14" fill="#F1CB79">pesi</text>`);
  // uscita
  out.push(line(545, 92, 578, 92, { color: SOFT }));
  out.push(`<text x="560" y="130" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="14" fill="${P}">uscita</text>`);
  out.push(`<text x="12" y="288" font-family="'Open Sans', sans-serif" font-size="13" fill="${SOFT}">maschera causale: ogni token vede solo i precedenti (e se stesso)</text>`);
  return `<svg class="s-diagram" viewBox="0 0 600 300" role="img" aria-label="Schema dell'attention">${out.join('')}</svg>`;
}

/** Schema del 1991: il gate pesa l'uscita di tutti gli esperti. */
function expertsDiagram() {
  const xs = 392;
  const ew = 136;
  const ys = [26, 122, 218];
  const out = [];
  out.push(box(12, 122, 86, 56, PAPER, ['input x']));
  out.push(box(170, 26, 150, 56, '#F1CB79', ['gate'], { stroke: INK }));
  out.push(line(98, 150, 170, 54, { color: '#F1CB79', dash: '6 6' }));
  ys.forEach((y, i) => {
    out.push(line(98, 150, xs, y + 26, { color: '#34506B', width: 2 }));
    out.push(line(320, 54, xs, y + 26, { color: '#F1CB79', dash: '5 5' }));
    out.push(box(xs, y, ew, 52, COLORS[i], [`esperto ${i + 1}`], { size: 15 }));
    out.push(line(xs + ew, y + 26, 556, 150, { color: PAPER, width: 3 }));
    out.push(`<text x="${xs + ew + 44}" y="${y + (i - 1) * 12 + 12}" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="14" fill="#F1CB79">w${i + 1}</text>`);
  });
  out.push(`<circle cx="556" cy="150" r="15" fill="${PAPER}"/><text x="556" y="156" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="17" fill="${INK}">Σ</text>`);
  out.push(`<text x="556" y="112" text-anchor="middle" font-family="'Open Sans', sans-serif" font-weight="700" font-size="15" fill="${PAPER}">uscita</text>`);
  out.push(`<text x="170" y="292" font-family="'Open Sans', sans-serif" font-size="14" fill="${SOFT}">uscita = w₁·esperto₁ + w₂·esperto₂ + w₃·esperto₃</text>`);
  return `<svg class="s-diagram" viewBox="0 0 600 300" role="img" aria-label="Schema del 1991: gate ed esperti">${out.join('')}</svg>`;
}

function diagram(name) {
  const wrap = document.createElement('div');
  switch (name) {
    case 'experts': wrap.innerHTML = expertsDiagram(); break;
    case 'sparse': wrap.innerHTML = moeDiagram({ count: 8, lit: [2, 5], gate: ['gate', 'top-k (k=2)'], experts: 'plain', note: 'Per ogni token si accendono solo k esperti.' }); break;
    case 'mixtral': wrap.innerHTML = moeDiagram({ count: 8, lit: [1, 6], gate: ['router', 'top-2'], note: '8 esperti da 7B: il router ne sceglie 2 per token.' }); break;
    case 'shared': wrap.innerHTML = moeDiagram({ count: 6, lit: [0, 3, 4], shared: true, gate: ['router', 'top-k'], experts: 'plain', note: 'L\'esperto condiviso è sempre acceso; il router sceglie gli altri.' }); break;
    case 'attention': wrap.innerHTML = attentionDiagram(); break;
    case 'grid256': wrap.innerHTML = grid256Diagram(); break;
    case 'pattern31': wrap.innerHTML = pattern31Diagram(); break;
    default: return null;
  }
  return wrap.firstElementChild;
}

/* ───────────────────────────── Pagina ───────────────────────────── */

/** Costruisce una slide. `page`: numero della pagina e totale del mazzo. */
export function buildSlide({ slide, station }, roomNumber, page, totalPages) {
  const main = el('div', 's-main');
  const aside = el('aside', 's-aside');

  if (slide.table) {
    main.append(table(slide.table));
    if (slide.bullets) main.append(bullets(slide.bullets));
  } else if (slide.chart) {
    main.append(chart(slide.chart));
    if (slide.bullets) aside.append(bullets(slide.bullets));
  } else if (slide.diagram) {
    main.append(diagram(slide.diagram));
    if (slide.bullets) aside.append(bullets(slide.bullets));
  } else {
    if (slide.bullets) main.append(bullets(slide.bullets));
  }
  if (slide.numbers) aside.append(numbers(slide.numbers));
  if (!aside.childNodes.length) aside.hidden = true;
  if (!main.childNodes.length) main.hidden = true;

  const accent = getComputedStyle(document.documentElement).getPropertyValue(station.accent).trim();
  const chipStyle = `background:${accent};color:${token('--navy-900')}`;
  const yearLabel = station.year ?? station.id ?? '';      // Sala 1: anno · Sala 2: nome componente
  const eraLabel = (station.era ?? station.category ?? '').toUpperCase();

  const root = el('article', 'slide',
    el('header', 's-master',
      el('span', 's-talk', EVENT.title),
      el('span', 's-meta', EVENT.author, el('i', null, '·'), EVENT.date)),
    el('section', 's-panel',
      el('div', 's-eyebrow',
        el('span', 's-year', yearLabel),
        el('span', 'chip', { style: chipStyle }, eraLabel)),
      el('h2', 's-title', slide.title),
      el('p', 's-lead', slide.lead),
      el('div', 's-body', main, aside),
      slide.source ? el('p', 's-source', 'Fonte: ', slide.source) : null),
    el('footer', 's-strip', logoRow('s-logos'),
      el('span', 's-page', `Sala ${roomNumber} · ${yearLabel} · ${page}/${totalPages}`)));
  return root;
}

/* ───────────────────────────── Mazzo ───────────────────────────── */

/**
 * Tutte le slide della sala in ordine cronologico. Si apre su una tappa, ma con
 * ← e → si scorre l'intero mazzo: comodo chi presenta con un clic.
 */
export class SlideDeck {
  constructor(layer, room, { onChange, onClose } = {}) {
    this.layer = layer;
    this.stage = layer.querySelector('.deck-stage');
    this.onChange = onChange;
    this.onClose = onClose;
    this.index = 0;
    this.pages = [];

    // i listener si installano una volta sola per layer: il cambio sala riusa lo stesso deck
    if (!layer.dataset.wired) {
      layer.dataset.wired = '1';
      const nav = layer.querySelector('.deck-nav');
      nav.querySelector('.deck-prev').addEventListener('click', (e) => { e.stopPropagation(); this.go(-1); });
      nav.querySelector('.deck-next').addEventListener('click', (e) => { e.stopPropagation(); this.go(1); });
      nav.querySelector('.deck-close').addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
      // clic sulla slide = pagina successiva o precedente (metà destra o sinistra); clic fuori = chiusura
      layer.addEventListener('click', (e) => {
        if (e.target.closest('.deck-nav')) return;
        if (e.target.closest('.deck-stage')) this.go(e.clientX < window.innerWidth / 2 ? -1 : 1);
        else this.close();
      });
    }
    this.setRoom(room);
  }

  /** Sostituisce il mazzo con quello della sala data, senza toccare i listener. */
  setRoom(room) {
    this.roomNumber = room.data.number;
    this.pages = [];
    // `station.data` sono i contenuti della stazione (chapters.js); il resto è la scena 3D
    room.stations.forEach((station, stationIndex) => {
      station.data.slides.forEach((slide) => this.pages.push({ slide, station: station.data, stationIndex }));
    });
    this.index = 0;
  }

  /** La slide mantiene il formato 16:9 e viene scalata per stare nella finestra. */
  fit() {
    const scale = Math.min((window.innerWidth - 24) / SLIDE_W, (window.innerHeight - 24) / SLIDE_H);
    document.documentElement.style.setProperty('--slide-scale', scale.toFixed(4));
  }

  firstPageOf(stationIndex) {
    return this.pages.findIndex((p) => p.stationIndex === stationIndex);
  }

  open(stationIndex) {
    this.index = Math.max(0, this.firstPageOf(stationIndex));
    this.render();
    this.layer.hidden = false;
  }

  close() {
    this.layer.hidden = true;
    if (this.onClose) this.onClose();
  }

  go(delta) {
    const next = clamp(this.index + delta, 0, this.pages.length - 1);
    if (next === this.index) return;
    this.index = next;
    this.render();
  }

  render() {
    const page = this.pages[this.index];
    this.stage.replaceChildren(buildSlide(page, this.roomNumber, this.index + 1, this.pages.length));
    const slide = this.stage.firstElementChild;
    // sicurezza: se il testo non entra, si passa alla variante più compatta
    const body = slide.querySelector('.s-body');
    if (body && body.scrollHeight > body.clientHeight + 1) slide.classList.add('dense');
    this.layer.querySelector('.deck-prev').disabled = this.index === 0;
    this.layer.querySelector('.deck-next').disabled = this.index === this.pages.length - 1;
    this.layer.querySelector('.deck-page').textContent = `${this.index + 1} / ${this.pages.length}`;
    if (this.onChange) this.onChange(page.stationIndex);
  }

  /** Gestisce la tastiera. Ritorna true se la slide è stata chiusa. */
  tick(input) {
    if (input.hit('Escape', 'KeyE')) { this.close(); return true; }
    if (input.hit('ArrowRight', 'PageDown', 'Space', 'Enter', 'NumpadEnter')) this.go(1);
    if (input.hit('ArrowLeft', 'PageUp', 'Backspace')) this.go(-1);
    return false;
  }
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
