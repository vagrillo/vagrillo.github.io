# MoESlides

Un gioco 3D in stile mattoncini per studiare come funziona un modello **Mixture of Experts**,
pensato per studenti liceali: concetti semplificati, dialoghi saltabili, analogie concrete.

- **Sala 1 — La storia**: tre tappe, gli inizi (1991), Mixtral (2023), i modelli moderni (2025–26).
- **Sala 2 — Il transformer denso**: quattro stazioni, Token → Attenzione → Laboratorio (FFN) → Torre.
- **Sala 3 — Il MoE in piano**: lo schema di Qwen4-35B-A3B in cinque stazioni, con la spiegazione di A3B («Active 3B»).
- **Sala 4 — Dentro Qwen4**: l'aula universitaria. Scegli una frase al terminale e guarda la dimostrazione:
  il token attraversa la porta, l'usciere lo consegna al robottino «attention» che ordina i 256 esperti
  alla lavagna, e il professore chiama il suo «static expert» più i primi 8 della lista — studenti con
  nome e specialità, come nello storyboard. Camera cinematografica segue la lezione dall'interno.
  In più, il **filmato 🎬 «Gli esperti al cinema»**: tre prove in sequenza — solo top-8, espansione
  dinamica con la scala di perplessità fino a 16, e il loop degli 8 esperti (giro 2 di 2).

Talk: *Truccare il motore in un modello Mixture of Experts* — Vincenzo Agrillo —
GDG DevFest Messina 2026, 18 dicembre.

Tutto è HTML + JavaScript, senza build e senza dipendenze da installare: three.js, i caratteri
e i loghi sono nel repository.

## Avvio

I moduli ES del browser non partono da `file://`, quindi serve un server statico:

```sh
python3 serve.py          # http://localhost:8080   (oppure: python3 serve.py 9000)
```

| Pagina | A che serve |
| --- | --- |
| `index.html` | Il gioco |
| `style-reference.html` | Il riferimento di stile: palette, caratteri, componenti, loghi, mondo 3D |
| `presentazione.html` | **Il talk completo in slide** (~30 pagine, con titolo, agenda e riepilogo) — navigabile con le frecce e stampabile in PDF |
| `slides.html` | Tutte le slide in fila, a grandezza naturale (per rileggerle e per gli screenshot) |
| `slides.html` in più: anteprima di tutte le slide | — |
| `lab.html?view=…` | Laboratorio 3D: `lineup` `materials` `emblems` `world` `hall` `timeline` |

## Comandi

| Tasto | Azione |
| --- | --- |
| `W A S D` o frecce | Cammina |
| `Shift` | Corri |
| Trascina il mouse (o il dito) | Ruota la camera; la rotella avvicina e allontana |
| `E`, `Invio`, `Spazio` | Apri la scheda di una stazione, parla con la Guida, prosegui nei dialoghi |
| **Salta** (pulsante) o `Esc` | Chiude subito il dialogo in corso |
| `←` `→` (anche `PagSu`/`PagGiù`) | Nelle slide: pagina precedente e successiva |
| `Esc` | Torna alla sala / pausa |

Nelle slide anche un clic avanza (metà destra) o torna indietro (metà sinistra); un clic fuori
dalla slide la chiude. Con `←` e `→` si scorre l'intero mazzo senza camminare: comodo per chi presenta.

## Prestazioni

Il numero di comandi di disegno è la voce che pesa di più su una GPU debole, quindi tutto ciò che
si muove insieme è fuso in un'unica mesh (una minifigure sono 18 mesh, la sala intera circa 270).
La qualità si sceglie dal titolo:

- **Automatica**: misura il tempo di frame reale e regola la risoluzione interna (fino al 50 %);
  se non basta spegne le ombre. È l'impostazione predefinita.
- **Alta / Media / Bassa**: fisse. Sui PC lenti si può anche aprire `index.html?quality=low`.

`lab.html?perf` stampa in console i millisecondi per frame e le draw call.

## Organizzazione

```
src/content/chapters.js   Tutti i testi: sale, tappe, personaggi, slide, fonti
src/rooms/room1.js        La Sala 1: geometria, schede sulla parete, personaggi, limiti
src/world/                Mare, cielo, colline, mattoncini, monumenti, sculture delle tappe
src/entities/minifig.js   Le minifigure e la loro animazione
src/game/                 Input, personaggio, camera, HUD, slide, stati del gioco
src/core/                 Motore, materiali toon, contorno, fusione delle mesh, palette
src/styles/tokens.css     I colori (usati sia dall'interfaccia sia dal mondo 3D)
assets/logos              Loghi ritagliati dal volantino
assets/fonts              Poppins e Open Sans (locali)
tools/                    Estrazione dei loghi, screenshot, collaudo, controllo di sintassi
```

**Aggiungere una tappa.** In `chapters.js` si aggiunge un oggetto a `stations` (anno, epoca,
battuta, personaggio, `slides`). La sala la disegna da sola: scheda sulla parete, pedana, anno sul
pavimento, esperto. La scultura si sceglie tra quelle di `world/emblems.js`.

**Aggiungere una sala.** Una nuova `rooms/roomN.js` con lo stesso contratto della Sala 1 (punto
d'ingresso, limiti, ostacoli, interazioni, `update`) e una voce in `ROOMS` con i contenuti
(`stations`, `slides`, `guide`, `intro`, `outro`). Movimento, camera, dialoghi, slide e il cambio
sala sono già pronti: basta aggiungere la nuova sala a `rooms` in `game.js`/`main.js` e
collegarla alla `exit` della sala precedente. La Sala 3 (MoE «in piano») e la Sala 4 (il
percorso interno di Qwen4-35B-A3B) sono descritte nello storyboard (`slides.txt`).

**Cambio sala.** Le sale occupano lo stesso spazio di coordinate ma non sono mai visibili
insieme: `switchRoom` scambia i gruppi radice (`sala1Root` / `sala2Root`, ognuno con i propri
BrickKit), riposiziona personaggio e camera, ricrea HUD e mazzo di slide. La porta è l'interazione
`exit` della sala: dalla Sala 1 porta in Sala 2, dalla Sala 2 apre la scheda delle sale in arrivo.

## Strumenti

```sh
python3 tools/extract_logos.py                    # rifà i loghi da volantino.jpg
python3 tools/shot.py URL out.png --wait 8        # screenshot di una pagina
python3 tools/play_test.py http://localhost:8080/index.html /tmp/shots   # percorso di prova
node tools/check-syntax.mjs src/**/*.js           # controllo di sintassi dei moduli
```

Gli strumenti di screenshot e collaudo richiedono Playwright con Chromium.

## Fonti dei dati

Ogni scheda cita la sua fonte: paper originali, blog e model card dei laboratori. Le specifiche di
Qwen4-35B-A3B provengono dalla [model card](https://huggingface.co/Qwen/Qwen4-35B-A3B) e
dall'[annuncio](https://huggingface.co/blog/qwen4).

## Crediti e licenze

- three.js r187 — MIT (`vendor/three/LICENSE`)
- Poppins, Open Sans — SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`)
- I loghi appartengono ai rispettivi proprietari (Google, GDG Nebrodi, IIS Verona Trento,
  DevFest Mediterranean, Women Techmakers, Flutter Messina); sono ritagliati dalla locandina
  dell'evento e si usano solo su fondo bianco.
