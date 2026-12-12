/**
 * Contenuto del gioco, in italiano, a livello di studenti liceali.
 * I testi usano frasi brevi e analogie concrete; ogni scheda cita la fonte.
 * I numeri sono "parametri totali / parametri usati per token".
 */

export const EVENT = {
  title: 'Truccare il motore in un modello Mixture of Experts',
  author: 'Vincenzo Agrillo',
  date: '18 Dicembre 2026',
  name: 'GDG DevFest Messina 2026',
  venue: 'Aula Magna "G. Smiroldo" · IIS Verona Trento · Messina',
  registration: 'bit.ly/devfest_me2026',
};

export const ROOMS = [
  /* ───────────────── Sala 1: la storia, in tre tappe ───────────────── */
  {
    id: 'history',
    number: 1,
    title: 'La storia dei Mixture of Experts',
    tagline: "L'inizio, Mixtral, i modelli di oggi",
    intro: [
      'Benvenuto! Sono la Guida: qui scopri da dove nasce l\u2019idea dei modelli che usi ogni giorno.',
      'Un Mixture of Experts è come una squadra di specialisti: per ogni domanda lavorano solo pochi di loro.',
      'Tre tappe raccontano tutto: gli inizi (1991), Mixtral (2023) e i modelli moderni. Premi E davanti a una pedana.',
      'I dialoghi si possono saltare col pulsante Salta. Su, si comincia!',
    ],
    outro: 'Ora sai da dove nasce il MoE. Attraversa la porta: nella Sala 2 smontiamo un transformer pezzo per pezzo.',
    guide: {
      torso: '--navy-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--cyan-500' },
      face: 'smile', hair: 'hat', hairColor: '--navy-900',
    },
    player: {
      torso: '--navy-800', legs: '--blue-500', print: 'tee', extras: { emblem: 'brace' },
      face: 'smile', hair: 'cap', hairColor: '--red-500',
    },
    stations: [
      {
        id: 'origins',
        year: '1991',
        era: 'Gli inizi',
        emblem: 'experts',
        accent: '--gold-500',
        board: { title: ['Adaptive Mixtures', 'of Local Experts'], by: 'Jacobs · Jordan · Nowlan · Hinton', hook: 'Una squadra di specialisti, non un solo campione' },
        npc: {
          name: 'La Professoressa',
          line: 'Perché una sola rete deve saper fare tutto? Meglio tanti espertini e un giudice che sceglie.',
          torso: '--teal-700', legs: '--c3d-wood-dark', print: 'vest', extras: { shirt: '--white' },
          face: 'wise', hair: 'bun', hairColor: '--c3d-hair-grey', beard: '#F2F2F0',
        },
        slides: [{
          title: "L'idea che cambia tutto: una squadra di esperti",
          lead: "Nel 1991 il gruppo di Geoffrey Hinton propone un'idea semplice: invece di un solo cervello, una squadra di espertini coordinata da un giudice, il «gate».",
          bullets: [
            'Ogni esperto impara bene una parte sola del lavoro.',
            'Il gate guarda la domanda e decide quanto pesa ogni esperto.',
            'Dal nome dell\u2019articolo nasce il termine Mixture of Experts.',
          ],
          numbers: [
            { value: '1991', label: "anno dell'articolo" },
            { value: '4', label: 'autori, Hinton incluso' },
          ],
          diagram: 'experts',
          source: 'Jacobs, Jordan, Nowlan, Hinton · Neural Computation 3(1):79–87, 1991.',
        }],
      },
      {
        id: 'mixtral',
        year: '2023',
        era: 'La svolta',
        emblem: 'mixtral',
        accent: '--gold-300',
        board: { title: ['Mixtral 8x7B'], by: 'Mistral AI · licenza Apache 2.0', hook: '8 esperti, il router ne sceglie 2 per ogni parola' },
        npc: {
          name: "L'Open Sourcerer",
          line: "Nel 2023 l'idea torna e diventa pubblica: pesi aperti per tutti.",
          torso: '--green-500', legs: '--navy-800', print: 'hoodie',
          face: 'grin', hair: 'bun', hairColor: '--c3d-hair-black',
        },
        slides: [{
          title: 'Mixtral: 8 esperti, il router ne sceglie 2',
          lead: "Nel 2023 Mistral AI pubblica Mixtral: 8 copie «esperte» del modello e un router che, per ogni parola, ne accende solo 2. Qualità da modello grande, velocità da modello piccolo.",
          bullets: [
            'Il router legge la parola e sceglie i 2 esperti più adatti.',
            'Solo i 2 scelti lavorano: gli altri 6 riposano.',
            'I pesi sono aperti (Apache 2.0): chiunque può studiarlo e «truccarlo».',
          ],
          numbers: [
            { value: '8 × 7B', label: 'esperti' },
            { value: 'top-2', label: 'scelti per parola' },
            { value: '46,7B', label: 'parametri totali' },
            { value: '13B', label: 'usati davvero' },
          ],
          diagram: 'mixtral',
          source: 'Mistral AI, 2023 · arXiv:2401.04088.',
        }],
      },
      {
        id: 'moderni',
        year: '2025–26',
        era: 'Oggi',
        emblem: 'experts256',
        accent: '--pink-200',
        board: { title: ['Llama 4, Qwen4', 'e gli altri'], by: 'Meta · Alibaba · OpenAI · Moonshot…', hook: 'Centinaia di esperti, pochissimi accesi per parola' },
        npc: {
          name: 'Il Meccanico',
          line: '256 espertini e ne accendiamo 8: è il motore che apriremo nella Sala 3!',
          torso: '--orange-500', legs: '--c3d-sand-dark', print: 'overalls', extras: { overall: '--blue-500' },
          face: 'happy', hair: 'hardhat', hairColor: '--yellow-500',
        },
        slides: [{
          title: 'Oggi: centinaia di esperti, pochissimi accesi',
          lead: "Oggi quasi tutti i modelli di frontiera sono Mixture of Experts. La ricetta è quella del 1991, portata all'estremo: tantissimi espertini e una frazione minuscola al lavoro per ogni parola.",
          bullets: [
            'Qwen4-35B-A3B: 256 esperti, per ogni parola ne accende 8 più 1 sempre attivo.',
            'Llama 4 di Meta e gpt-oss di OpenAI sono MoE, come la maggior parte dei modelli recenti.',
            'Di tutti i «mattoni» del modello, per ogni parola ne si usa circa il 9%.',
          ],
          numbers: [
            { value: '256', label: 'esperti per strato' },
            { value: '8 + 1', label: 'accesi per parola' },
            { value: '~3B', label: 'parametri usati su 35B' },
            { value: '~9%', label: 'del modello al lavoro' },
          ],
          diagram: 'grid256',
          source: 'Model card ufficiale: huggingface.co/Qwen/Qwen4-35B-A3B.',
        }],
      },
    ],
  },

  /* ───────────────── Sala 2: il transformer denso, in 4 stazioni ───────────────── */
  {
    id: 'dense',
    number: 2,
    title: 'Il transformer denso',
    tagline: 'La catena di montaggio di un modello, in 4 stazioni',
    intro: [
      'Benvenuto nella fabbrica dei token! Qui un testo entra e, in fondo, il modello propone la parola successiva.',
      'Un transformer è una catena di montaggio: ogni stazione prepara qualcosa e passa il testimone.',
      'Quattro stazioni: Token, Attenzione, Laboratorio e la Torre. Premi E davanti alle macchine.',
    ],
    outro: 'Hai visto la catena di montaggio completa. Nella Sala 3 la stessa catena vista in piano, con router ed esperti.',
    guide: {
      torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--gold-300' },
      face: 'smile', hair: 'hardhat', hairColor: '--yellow-500',
    },
    player: {
      torso: '--navy-800', legs: '--blue-500', print: 'tee', extras: { emblem: 'brace' },
      face: 'smile', hair: 'cap', hairColor: '--red-500',
    },
    stations: [
      {
        id: 'EMBEDDING',
        category: 'ingresso',
        accent: '--cyan-400',
        title: ['Le parole', 'diventano numeri'],
        by: 'Embedding + posizione',
        hook: 'Ogni token prende le sue coordinate',
        npc: {
          name: "L'Indicizzatore",
          line: 'Ogni parola diventa una lista di numeri: le sue coordinate.',
          torso: '--cyan-700', legs: '--navy-800', print: 'tee', extras: { emblem: 'brace' },
          face: 'smile', hair: 'cap', hairColor: '--red-500',
        },
        slides: [{
          title: 'Le parole diventano numeri',
          lead: 'Il computer non capisce le parole: capisce i numeri. Ogni pezzo di testo (token) viene trasformato in una lista di numeri, il suo vettore. Parole simili hanno vettori vicini.',
          bullets: [
            '«gatto» e «cane» hanno vettori vicini; «gatto» e «aeroplano» lontani.',
            'Si aggiunge anche la posizione (primo, secondo…): così il modello sa l\u2019ordine.',
          ],
          numbers: [
            { value: '128k', label: 'pezzi nel vocabolario' },
            { value: 'migliaia', label: 'di numeri per token' },
          ],
          source: 'Vaswani et al., 2017 · arXiv:1706.03762.',
        }],
      },
      {
        id: 'ATTENTION',
        category: 'attenzione',
        accent: '--cyan-400',
        title: ["L'attenzione:", 'ogni parola', 'guarda le altre'],
        by: 'Multi-Head Attention',
        hook: 'Qui il testo acquista senso',
        npc: {
          name: "L'Osservatore",
          line: 'Ogni parola guarda tutte le altre: è qui che il testo ha senso.',
          torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--red-500' },
          face: 'focus', hair: 'short', hairColor: '--c3d-hair-black',
        },
        slides: [{
          title: "L'attenzione: ogni parola guarda le altre",
          lead: "In «La chiave sta nell'armadio… si apre», cosa si apre? L'attenzione collega «si» a «chiave». Ogni parola assegna un punteggio di interesse a tutte le altre e raccoglie le informazioni più utili.",
          bullets: [
            'Punteggio alto = «guardami»: l\u2019informazione passa da quelle parole.',
            'Più teste = più punti di vista insieme: una guarda la grammatica, una il significato…',
          ],
          numbers: [
            { value: '32–64', label: 'teste nei modelli reali' },
            { value: 'tutte', label: 'le parole precedenti, guardate' },
          ],
          diagram: 'attention',
          source: 'Vaswani et al., 2017 · arXiv:1706.03762.',
        }],
      },
      {
        id: 'FFN',
        category: 'laboratorio',
        accent: '--mint-200',
        title: ['Il laboratorio', 'delle parole'],
        by: 'Feed-Forward Network',
        hook: 'Ogni token si arricchisce da solo',
        npc: {
          name: 'Il Forno',
          line: 'Qui ogni parola, da sola, passa in un laboratorio che la arricchisce.',
          torso: '--green-500', legs: '--navy-800', print: 'hoodie',
          face: 'happy', hair: 'long', hairColor: '--c3d-hair-brown',
        },
        slides: [{
          title: 'Il laboratorio: ogni parola si arricchisce da sola',
          lead: 'Dopo aver guardato in giro, ogni token passa da solo in una rete più grande che elabora le sue informazioni. È la parte con più mattoni (parametri) di tutto il modello: qui i MoE risparmiano di più.',
          bullets: [
            'Prima si allarga (4 volte), poi si ricompatta: come usare un foglio grande e poi riassumere.',
            'È esattamente la parte che nella Sala 3 viene spezzata in tanti espertini.',
          ],
          numbers: [
            { value: '4×', label: 'allargamento' },
            { value: '~2/3', label: 'dei parametri sta qui' },
          ],
          source: 'Shazeer, 2020 · arXiv:2002.05202.',
        }],
      },
      {
        id: 'STACK',
        category: 'architettura',
        accent: '--pink-200',
        title: ['La torre:', 'la ricetta', 'si ripete'],
        by: 'N layer in serie + LM Head',
        hook: 'In cima: la parola successiva',
        npc: {
          name: "L'Architetto",
          line: 'Questa ricetta si ripete decine di volte. In cima: la parola successiva.',
          torso: '--red-500', legs: '--navy-900', print: 'coat',
          face: 'stern', hair: 'short', hairColor: '--c3d-hair-black',
        },
        slides: [{
          title: 'La torre: ripetere finché ha senso',
          lead: 'Le tre stazioni si ripetono decine di volte, piano per piano. Tra una stazione e l\u2019altra una «corsia preferenziale» (residual) tiene le informazioni al sicuro. In cima il modello calcola la probabilità di ogni token successivo.',
          bullets: [
            'Ogni piano della torre affina la comprensione del testo.',
            'In fondo: softmax → la parola più probabile (o una a caso, per essere creativi).',
            'Questo è un transformer DENSO: ogni parametro lavora per ogni parola. La Sala 3 mostra come risparmiare.',
          ],
          numbers: [
            { value: 'decine', label: 'di piani (layer)' },
            { value: '1', label: 'risposta: il token successivo' },
          ],
          source: 'Vaswani et al., 2017 · arXiv:1706.03762.',
        }],
      },
    ],
  },

  /* ───────────────── Sala 3: il MoE in piano (Qwen4-35B-A3B) ───────────────── */
  {
    id: 'plan',
    number: 3,
    title: 'Il MoE in piano',
    tagline: 'Lo schema di Qwen4-35B-A3B, passo per passo',
    intro: [
      'Ultima sala! Qui il transformer lo vediamo in piano, come uno schema: il token entra, la previsione esce.',
      'Il cuore è il router: per ogni token sceglie gli esperti. E capiremo cosa significa A3B.',
      'Cinque stazioni: Token, Attenzione, Router, Esperti e A3B. Premi E davanti alle pedane.',
    ],
    outro: 'Hai visto tutto lo schema: token, attenzione, router, esperti, previsione. La Sala 4 (dentro Qwen4, token per token) è il prossimo capitolo: grazie per aver giocato!',
    guide: {
      torso: '--navy-700', legs: '--navy-800', print: 'coat',
      face: 'smile', hair: 'hat', hairColor: '--navy-900',
    },
    player: {
      torso: '--navy-800', legs: '--blue-500', print: 'tee', extras: { emblem: 'brace' },
      face: 'smile', hair: 'cap', hairColor: '--red-500',
    },
    stations: [
      {
        id: 'TOKEN',
        category: 'ingresso',
        accent: '--cyan-400',
        title: ['Il viaggio', 'di un token'],
        by: 'Da parola a numeri',
        hook: 'Il protagonista con lo zaino di numeri',
        npc: {
          name: "L'Animatore",
          line: 'Tutto comincia con un pezzo di testo che diventa numeri.',
          torso: '--cyan-700', legs: '--navy-800', print: 'tee', extras: { emblem: 'brace' },
          face: 'smile', hair: 'cap', hairColor: '--cyan-700',
        },
        slides: [{
          title: 'Il viaggio di un token',
          lead: 'Prendiamo «Il gatto ___ sul divano»: il buco da completare è il nostro obiettivo. Il testo viene tagliato in token e ogni token diventa una lista di numeri: è lo «zaino» con cui viaggia per lo schema.',
          bullets: [
            'Un token è una parola o un pezzo di parola.',
            'Lo zaino di numeri si arricchisce a ogni stazione.',
          ],
          numbers: [
            { value: '1', label: 'token in viaggio' },
            { value: 'migliaia', label: 'di numeri nello zaino' },
          ],
          source: 'Vaswani et al., 2017 · arXiv:1706.03762.',
        }],
      },
      {
        id: 'ATTENTION',
        category: 'attenzione',
        accent: '--cyan-400',
        title: ['Prima tappa:', 'attenzione', 'per tutti'],
        by: 'Come nella Sala 2',
        hook: 'Qui non si risparmia: guarda tutti',
        npc: {
          name: "L'Osservatore",
          line: 'Prima stazione: ogni parola guarda le altre. Serve a tutti, sempre.',
          torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--red-500' },
          face: 'focus', hair: 'short', hairColor: '--c3d-hair-black',
        },
        slides: [{
          title: 'Prima tappa: attenzione (per tutti)',
          lead: 'Come nella Sala 2: ogni parola guarda le altre per capire il contesto. Questa parte la fa sempre tutto il modello, senza risparmi: il risparmio arriva nella prossima stazione.',
          bullets: [
            'Q, K, V: tre copie del token con ruoli diversi (domanda, chiave, contenuto).',
            'Da qui esce un token «arricchito» dal contesto.',
          ],
          numbers: [
            { value: 'tutti', label: 'i token, in questa stazione' },
            { value: '0', label: 'risparmio qui' },
          ],
          diagram: 'attention',
          source: 'Vaswani et al., 2017 · arXiv:1706.03762.',
        }],
      },
      {
        id: 'ROUTER',
        category: 'instradamento',
        accent: '--gold-300',
        title: ['Il router:', 'chi convoca?'],
        by: 'Una rete piccolissima',
        hook: 'Legge lo zaino e sceglie la squadra',
        npc: {
          name: 'Il Direttore',
          line: "Il router è il direttore d'orchestra: legge lo zaino e convoca gli esperti.",
          torso: '--gold-500', legs: '--navy-800', print: 'vest', extras: { shirt: '--white' },
          face: 'stern', hair: 'short', hairColor: '--c3d-hair-grey',
        },
        slides: [{
          title: 'Il router: chi convoca?',
          lead: 'Il router è una rete piccolissima che legge lo zaino del token e dà un punteggio a ogni esperto. Convoca i migliori e dosa quanto deve pesare il contributo di ciascuno.',
          bullets: [
            'È leggerissima: costa quasi niente rispetto agli esperti.',
            'Deve essere «equo»: se convocasse sempre gli stessi, gli altri non impareranno mai.',
          ],
          numbers: [
            { value: '256', label: 'esperti valutati' },
            { value: '8', label: 'convocati per token' },
          ],
          source: 'Shazeer et al., 2017 · arXiv:1701.06538.',
        }],
      },
      {
        id: 'ESPERTI',
        category: 'esperti',
        accent: '--gold-500',
        title: ['256 esperti,', 'ne lavorano 9'],
        by: 'Esperti piccoli + 1 condiviso',
        hook: 'Il laboratorio FFN, spezzato in tanti pezzi',
        npc: {
          name: 'Il Collettivo',
          line: 'Siamo 256 piccoli specialisti: il router ne sceglie 8, più uno di servizio sempre attivo.',
          torso: '--green-500', legs: '--navy-800', print: 'hoodie',
          face: 'happy', hair: 'short', hairColor: '--c3d-hair-brown',
        },
        slides: [{
          title: '256 esperti, ne lavorano 9',
          lead: 'Gli esperti sono piccoli laboratori: è la parte FFN della Sala 2, spezzata in tanti pezzi. Per ogni token il router ne accende 8, più 1 «di servizio» che lavora sempre e contiene le conoscenze comuni.',
          bullets: [
            'Meglio tanti laboratori piccoli che uno enorme: combinazioni più precise.',
            "L'esperto condiviso evita di ripetere le stesse cose in tutti gli altri.",
            'Il rovescio: tutti devono stare in memoria, anche quando dormono.',
          ],
          numbers: [
            { value: '256 + 1', label: 'esperti per strato' },
            { value: 'top-8', label: 'convocati per token' },
          ],
          diagram: 'grid256',
          source: 'Model card Qwen4-35B-A3B · huggingface.co/Qwen.',
        }],
      },
      {
        id: 'A3B',
        category: 'risultato',
        accent: '--gold-100',
        title: ['Cosa significa', 'A3B'],
        by: 'Active 3B: ~3 miliardi su 35',
        hook: 'Il nome del modello è già una spiegazione',
        npc: {
          name: 'Il Meccanico',
          line: 'Dei 35 miliardi di mattoni, per ogni parola ne usiamo circa 3. Ora sai leggere il nome!',
          torso: '--orange-500', legs: '--c3d-sand-dark', print: 'overalls', extras: { overall: '--blue-500' },
          face: 'happy', hair: 'hardhat', hairColor: '--yellow-500',
        },
        slides: [
          {
            title: 'Cosa significa A3B',
            lead: 'A3B vuol dire «Active 3B»: il modello pesa 35 miliardi di parametri, ma per ogni token ne attiva circa 3 miliardi. Gli altri restano in memoria, pronti per il token successivo. Ecco perché è veloce senza essere piccolo.',
            bullets: [
              '35B totali, ~3B attivi: meno del 10% del modello lavora per parola.',
              'Zaino pesante, scarpe leggere: tanta memoria, poco calcolo.',
              'Ora sai leggere i nomi: 35B-A3B, 30B-A3B, 80B-A3B…',
            ],
            numbers: [
              { value: '35B', label: 'parametri totali' },
              { value: '~3B', label: 'attivi per token' },
              { value: '<10%', label: 'del modello al lavoro' },
            ],
            source: 'huggingface.co/Qwen/Qwen4-35B-A3B.',
          },
          {
            title: 'Quanto pesa, quanto lavora',
            lead: 'La barra è il modello intero, la parte chiara è ciò che si accende per ogni token. Confronto con altri MoE noti.',
            chart: [
              { name: 'Qwen4-35B-A3B', total: 35, active: 3 },
              { name: 'gpt-oss-120b', total: 116.8, active: 5.1 },
              { name: 'Llama 4 Maverick', total: 400, active: 17 },
              { name: 'DeepSeek-V3', total: 671, active: 37 },
              { name: 'Kimi K2', total: 1000, active: 32 },
            ],
            numbers: [
              { value: '9%', label: 'attivo in Qwen4' },
              { value: '3%', label: 'attivo in DeepSeek-V4-Pro' },
            ],
            source: 'Valori dichiarati dai laboratori (model card e blog).',
          },
        ],
      },
    ],
  },

  /* ───────────────── Sala 4: dentro Qwen4, l'aula universitaria ───────────────── */
  {
    id: 'qwen',
    number: 4,
    title: 'Dentro Qwen4-35B-A3B',
    tagline: "Un'aula universitaria: il professore chiama gli esperti alla lavagna",
    intro: [
      'Benvenuto nell\'aula! Qui ogni parola che scegli viene completata davanti ai tuoi occhi.',
      'Scegli una frase al terminale: un token viaggia per l\'aula, lo usciere lo consegna al robottino «attention» che ordina tutti i 256 esperti.',
      'Il professore chiama alla lavagna il suo studente di fiducia, lo «static expert», e poi i primi 8 della lista.',
      'Ogni studente ha un nome e una specialità: guarda la classe lavorare!',
    ],
    outro: 'Hai visto il viaggio completo di un token dentro Qwen4: usciere, attention, professore, esperti. Grazie per aver giocato: ora sai truccare il motore!',
    guide: {
      torso: '--navy-700', legs: '--navy-900', print: 'coat',
      face: 'smile', hair: 'bun', hairColor: '--c3d-hair-black',
    },
    player: {
      torso: '--navy-800', legs: '--blue-500', print: 'tee', extras: { emblem: 'brace' },
      face: 'smile', hair: 'cap', hairColor: '--red-500',
    },
    /* le frasi che il giocatore può far completare (dimostrazione interattiva) */
    phrases: [
      { text: 'Il gatto sul divano ___', completion: 'salta', candidates: [['salta', '87%'], ['dorme', '6%'], ['corre', '4%']] },
      { text: 'La capitale dell’Italia è ___', completion: 'Roma', candidates: [['Roma', '91%'], ['Milano', '4%'], ['Torino', '2%']] },
      { text: 'Romeo e ___', completion: 'Giulietta', candidates: [['Giulietta', '78%'], ['Rosalina', '8%'], ['Elena', '5%']] },
      { text: 'A zero gradi l’acqua ___', completion: 'ghiaccia', candidates: [['ghiaccia', '89%'], ['bolle', '5%'], ['evapora', '3%']] },
    ],
    stations: [
      {
        id: 'FRASE',
        category: 'terminale',
        accent: '--cyan-400',
        title: ['Scegli', 'la frase'],
        by: 'Terminale interattivo',
        hook: 'Premi E e scegli una delle 4 frasi da completare',
        npc: {
          name: "L'Animatore",
          line: 'Scegli una frase: vedremo il modello completarla dal vivo!',
          torso: '--cyan-700', legs: '--navy-800', print: 'tee', extras: { emblem: 'brace' },
          face: 'smile', hair: 'cap', hairColor: '--cyan-700',
        },
        slides: [{
          title: 'Scegli la frase da completare',
          lead: 'Al terminale scegli una delle 4 frasi con una parola mancante. Da quel momento un token viaggia per l\'aula: vedrai ogni stazione lavorare per indovinare la parola nascosta.',
          bullets: [
            'Il «buco» nella frase è il token da indovinare.',
            'La dimostrazione parte subito dopo la scelta: guardati intorno!',
            'Puoi rifarla quante volte vuoi, anche con frasi diverse.',
          ],
          numbers: [
            { value: '4', label: 'frasi disponibili' },
            { value: '1', label: 'token in viaggio' },
          ],
          source: 'Dimostrazione didattica ispirata all\'architettura di Qwen4-35B-A3B.',
        }],
      },
      {
        id: 'USCIERE',
        category: 'passaggio',
        accent: '--gold-300',
        title: ["L'usciere:", 'lo stato', 'entra in aula'],
        by: 'Da strato a strato',
        hook: 'Consegna lo «zaino» del token al robottino attention',
        npc: {
          name: "L'Usciere",
          line: 'Benvenuto, giovane token! Ti porto io al robottino attention.',
          torso: '--gold-500', legs: '--navy-800', print: 'vest', extras: { shirt: '--white' },
          face: 'smile', hair: 'hat', hairColor: '--navy-900',
        },
        slides: [{
          title: "L'usciere: lo stato entra in aula",
          lead: 'Il modello è una torre di strati. Tra uno strato e l\'altro lo «zaino» di numeri del token viene passato avanti: è il lavoro dell\'usciere. Nel primo strato della parte MoE, lo zaino entra nell\'aula.',
          bullets: [
            'Lo zaino contiene tutto ciò che il token ha imparato finora.',
            'Ogni strato lo restituisce arricchito: nessuno lo butta e lo rifà da zero.',
          ],
          numbers: [
            { value: '40', label: 'strati in Qwen4-35B-A3B' },
            { value: '1', label: 'zaino per token' },
          ],
          source: 'Model card Qwen4-35B-A3B · huggingface.co/Qwen.',
        }],
      },
      {
        id: 'ATTENTION',
        category: 'calcolo',
        accent: '--cyan-400',
        title: ['L\'attention:', 'ordina i 256', 'esperti'],
        by: 'Il robottino alla lavagna',
        hook: 'Calcola, confronta e scrive la lista dei nomi in ordine',
        npc: {
          name: 'Il Robottino Attention',
          line: 'Un attimo… Q per la domanda, K per confrontare, V per il contenuto. Ecco la lista!',
          torso: '--cyan-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--red-500' },
          face: 'focus', hair: 'short', hairColor: '--c3d-hair-black',
        },
        slides: [{
          title: "L'attention ordina tutti gli esperti",
          lead: 'Il robottino prende lo zaino, fa i calcoli alla lavagna (Q, K, V) e redige una lista: tutti i 256 esperti, ordinati dal più utile al meno utile per questo token. Non li chiama tutti: prepara solo la classifica.',
          bullets: [
            'La lista cambia a ogni token: ogni parola ha la sua classifica.',
            'In cima ci sono gli esperti che «somigliano» di più a quello che serve.',
          ],
          numbers: [
            { value: '256', label: 'nomi in lista' },
            { value: 'top-8', label: 'saranno convocati' },
          ],
          diagram: 'attention',
          source: 'Model card Qwen4-35B-A3B · huggingface.co/Qwen.',
        }],
      },
      {
        id: 'PROFESSIONE',
        category: 'selezione',
        accent: '--gold-500',
        title: ['Il professore', 'chiama 8 + 1'],
        by: 'Static expert + primi 8 della lista',
        hook: 'Prima lo studente di fiducia, poi la classifica',
        npc: {
          name: 'Il Professore',
          line: 'Costante, siediti vicino: ci sei sempre tu. Poi… i primi 8 della lista, avanti!',
          torso: '--navy-700', legs: '--navy-800', print: 'shirt', extras: { tie: '--gold-300' },
          face: 'stern', hair: 'short', hairColor: '--c3d-hair-grey', beard: '#F2F2F0',
        },
        slides: [{
          title: 'Il professore chiama 8 + 1',
          lead: 'Il professore è il sommatore finale: chiama alla lavagna lo «static expert», lo studente tondo che ci sta sempre (l\'esperto condiviso), e poi i primi 8 della lista dell\'attention. Solo questi 9 lavorano: gli altri 248 continuano a studiare ai loro posti.',
          bullets: [
            'Lo static expert conosce un po\' di tutto: serve a ogni token.',
            'Gli 8 della lista sono specialisti: la squadra cambia a ogni parola.',
            'Il loro lavoro viene unito e restituito allo zaino del token.',
          ],
          numbers: [
            { value: '1 + 8', label: 'studenti alla lavagna' },
            { value: '248', label: 'restano ai posti' },
          ],
          diagram: 'grid256',
          source: 'Model card Qwen4-35B-A3B · huggingface.co/Qwen.',
        }],
      },
      {
        id: 'RISULTATO',
        category: 'decodifica',
        accent: '--gold-100',
        title: ['40 aule e poi:', 'la parola finale'],
        by: 'LM Head: da numeri a parola',
        hook: 'Il buco viene riempito davanti ai tuoi occhi',
        npc: {
          name: "L'Assistente",
          line: 'Quaranta aule dopo, la decodifica sceglie la parola e completa la frase!',
          torso: '--gold-500', legs: '--navy-800', print: 'shirt', extras: { tie: '--cyan-500' },
          face: 'happy', hair: 'long', hairColor: '--c3d-hair-blond',
        },
        slides: [{
          title: '40 aule, poi la decodifica',
          lead: 'Il token non si ferma alla prima aula: esce dal professore, rientra dalla porta e rifà il giro. Quaranta volte. Poi arriva la decodifica: lo «zaino» finale viene trasformato in punteggi, uno per ogni token del vocabolario.',
          bullets: [
            'Ogni aula (strato) affina lo zaino: attenzione per tutti, esperti convocati per pochi.',
            'La decodifica (LM Head) trasforma lo zaino in 128.000 punteggi con softmax.',
            'Il modello sceglie (di solito) il punteggio più alto: ecco la parola che completa la frase.',
          ],
          numbers: [
            { value: '40', label: 'aula-strati, una dopo l\'altra' },
            { value: '128k', label: 'candidati in classifica' },
            { value: '~3B', label: 'parametri usati per ogni aula' },
          ],
          source: 'huggingface.co/Qwen/Qwen4-35B-A3B.',
        }],
      },
    ],
  },
];
