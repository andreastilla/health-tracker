/*
  How to do each catalog exercise well: the key cue, the steps and the mistakes to avoid.
  Reference data like the exercise names (Italian only until SPEC §10 phase 5), keyed by the catalog name;
  exercises the person made themselves have none.
*/
export type ExerciseTips = {
  // The one thing to keep in mind during the set.
  cue: string
  // Execution, step by step.
  how: string[]
  // What not to do, each with why.
  mistakes: string[]
}

export const EXERCISE_TIPS: Record<string, ExerciseTips> = {
  'Squat con bilanciere': {
    cue: 'Petto alto e ginocchia che seguono le punte dei piedi.',
    how: [
      'Bilanciere sui trapezi, mani appena più larghe delle spalle, scapole strette.',
      'Piedi alla larghezza delle spalle, punte leggermente in fuori.',
      'Scendi spingendo indietro le anche e piegando le ginocchia insieme, fino a cosce almeno parallele.',
      'Risali spingendo con tutto il piede, busto e anche che salgono insieme.',
    ],
    mistakes: [
      'Ginocchia che cadono verso l’interno: carico sulle ginocchia invece che su glutei e cosce.',
      'Talloni che si alzano: il peso va sulle punte e perdi equilibrio.',
      'Schiena che si arrotonda in basso: fermati prima, dove riesci a tenerla dritta.',
    ],
  },
  'Panca piana con bilanciere': {
    cue: 'Scapole strette e basse, piedi piantati a terra.',
    how: [
      'Sdraiato con gli occhi sotto il bilanciere, glutei e scapole appoggiati alla panca.',
      'Presa poco più larga delle spalle, polsi dritti sopra i gomiti.',
      'Scendi in 2–3 secondi fino a sfiorare il petto, all’altezza dei capezzoli.',
      'Spingi su e leggermente indietro, verso la posizione di partenza.',
    ],
    mistakes: [
      'Gomiti aperti a 90°: stressi le spalle. Tienili a 45–70° dal busto.',
      'Far rimbalzare il bilanciere sul petto: perdi il controllo e il lavoro del petto.',
      'Sollevare i glutei dalla panca per spingere di più.',
    ],
  },
  'Military press': {
    cue: 'Glutei e addome contratti: il busto non si inarca.',
    how: [
      'In piedi, bilanciere appoggiato sulle clavicole, presa alla larghezza delle spalle.',
      'Stringi glutei e addome, gomiti appena davanti al bilanciere.',
      'Spingi il bilanciere in verticale, spostando la testa indietro per farlo passare.',
      'In cima la testa torna sotto il bilanciere, braccia tese. Scendi controllando.',
    ],
    mistakes: [
      'Inarcare la schiena per spingere: carico sulla zona lombare.',
      'Spingere il bilanciere in avanti invece che in verticale.',
      'Usare le gambe per dare slancio: diventa un altro esercizio.',
    ],
  },
  Plank: {
    cue: 'Una linea dritta dalla testa ai talloni.',
    how: [
      'Avambracci a terra, gomiti sotto le spalle.',
      'Gambe tese, appoggio sulle punte dei piedi.',
      'Stringi glutei e addome, come se dovessi ricevere un pugno sulla pancia.',
      'Respira in modo regolare e tieni la posizione.',
    ],
    mistakes: ['Anche che cedono verso il basso: carico sulla schiena.', 'Sedere troppo alto: l’addome lavora poco.', 'Trattenere il respiro.'],
  },
  'Stacco rumeno': {
    cue: 'Le anche vanno indietro, non giù.',
    how: [
      'In piedi, bilanciere davanti alle cosce, presa alla larghezza delle spalle.',
      'Ginocchia leggermente piegate e ferme per tutta la ripetizione.',
      'Spingi le anche indietro e fai scendere il bilanciere lungo le cosce, schiena dritta.',
      'Scendi finché senti tirare i femorali, di solito sotto le ginocchia, poi risali spingendo le anche avanti.',
    ],
    mistakes: [
      'Schiena che si arrotonda per scendere di più.',
      'Bilanciere che si allontana dalle gambe: il peso tira sulla schiena.',
      'Piegare troppo le ginocchia: diventa uno stacco normale.',
    ],
  },
  'Rematore con bilanciere': {
    cue: 'Tira con i gomiti verso i fianchi.',
    how: [
      'Busto inclinato in avanti a circa 45°, schiena dritta, ginocchia leggermente piegate.',
      'Presa poco più larga delle spalle, braccia tese verso il basso.',
      'Tira il bilanciere verso la parte bassa del petto, stringendo le scapole.',
      'Scendi controllando fino a braccia tese.',
    ],
    mistakes: ['Alzare il busto a ogni ripetizione per aiutarsi.', 'Schiena arrotondata.', 'Tirare solo con le braccia, senza stringere le scapole.'],
  },
  'Lat machine': {
    cue: 'Petto verso la sbarra, scapole giù.',
    how: [
      'Seduto con le cosce bloccate sotto i rulli, presa più larga delle spalle.',
      'Busto appena inclinato indietro, petto in fuori.',
      'Porta la sbarra al petto alto abbassando le scapole e i gomiti.',
      'Risali controllando fino a braccia tese.',
    ],
    mistakes: [
      'Portare la sbarra dietro la nuca: stress per le spalle.',
      'Dondolare il busto per tirare giù il peso.',
      'Fermarsi a metà: le braccia devono tornare tese.',
    ],
  },
  'Curl con manubri': {
    cue: 'Gomiti fermi ai fianchi.',
    how: [
      'In piedi, manubri lungo i fianchi, palmi in avanti.',
      'Piega i gomiti e porta i manubri verso le spalle.',
      'Stringi i bicipiti in cima per un istante.',
      'Scendi in 2–3 secondi fino a braccia tese.',
    ],
    mistakes: ['Dondolare il busto per dare slancio.', 'Gomiti che vanno avanti mentre sali: lavorano le spalle.', 'Scendere a metà: il bicipite lavora meno.'],
  },
  'Hip thrust': {
    cue: 'Spingi con i talloni e stringi i glutei in cima.',
    how: [
      'Parte alta della schiena appoggiata alla panca, bilanciere sulle anche (con un cuscinetto).',
      'Piedi a terra alla larghezza delle anche, tibie verticali in cima.',
      'Spingi con i talloni e solleva le anche fino ad allineare spalle, anche e ginocchia.',
      'Tieni un istante stringendo i glutei, poi scendi controllando.',
    ],
    mistakes: [
      'Inarcare la schiena in cima invece di estendere le anche.',
      'Piedi troppo lontani: lavorano i femorali più dei glutei.',
      'Mento in alto: guarda avanti, la testa segue il busto.',
    ],
  },
}

export function exerciseTips(name: string): ExerciseTips | null {
  return EXERCISE_TIPS[name] ?? null
}
