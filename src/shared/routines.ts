/*
  Warm-up and cool-down for a session, worked out from the exercises of the day (their movement
  pattern and kind), not written by the coach: every program gets them, with no AI call. All drills
  need no equipment, so they fit any place. Lengths follow the version of the day (corto shorter,
  lungo longer); the warm-up ends with a tip on ramp-up sets for the first lift.
*/

export type Drill = {
  id: string
  name: string
  // Total seconds; sided drills split them in half per side.
  sec: number
  sided?: boolean
  how: string
}

export type Routine = { drills: Drill[]; sec: number; tip: string | null }
export type Routines = { warmup: Routine; cooldown: Routine }

type ExLike = { name: string; kind: string; pattern: string | null }

const d = (id: string, name: string, sec: number, how: string, sided = false): Drill => ({ id, name, sec, how, ...(sided ? { sided } : {}) })

// General: raise heart rate and body temperature.
const PULSE = d('marcia', 'Marcia sul posto o jumping jack', 120, 'Inizia piano e aumenta il ritmo, braccia attive. Jumping jack se vuoi più intensità.')
const RUN_PULSE = d(
  'camminata',
  'Camminata veloce, poi corsa lentissima',
  240,
  'Due minuti di camminata svelta e due di corsa molto lenta, da riuscire a parlare.',
)

// Dynamic drills, by movement pattern.
const WARM: Record<string, Drill[]> = {
  squat: [
    d('squat-lenti', 'Squat lenti a corpo libero', 40, 'Scendi in 3 secondi, petto alto, talloni a terra; risali normale.'),
    d(
      'squat-pausa',
      'Squat profondo con pausa',
      40,
      'Scendi il più in basso che puoi con la schiena dritta, resta 2-3 secondi spingendo le ginocchia in fuori, risali.',
    ),
  ],
  affondo: [
    d('affondi-dinamici', 'Affondi alternati', 40, 'Passo lungo avanti, ginocchio dietro verso terra, torna su e cambia gamba.', true),
    d('slanci-gamba', 'Slanci della gamba avanti e indietro', 40, 'In appoggio a un muro, gamba tesa che oscilla, sempre più ampia.', true),
  ],
  hinge: [
    d('good-morning', 'Good morning a corpo libero', 40, 'Mani sui fianchi, spingi il bacino indietro a schiena dritta finché senti i femorali, poi torna su.'),
    d('ponte-glutei', 'Ponte glutei', 30, 'Supino, piedi a terra: solleva il bacino stringendo i glutei, 1 secondo su e scendi.'),
  ],
  glutei: [
    d('ponte-glutei', 'Ponte glutei', 30, 'Supino, piedi a terra: solleva il bacino stringendo i glutei, 1 secondo su e scendi.'),
    d('idrante', 'Idrante a quattro zampe', 40, 'A quattro zampe, apri il ginocchio di lato tenendolo piegato, senza ruotare il bacino.', true),
  ],
  spinta_orizzontale: [
    d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.'),
    d('piegamenti-inclinati', 'Piegamenti inclinati lenti', 30, 'Mani su un tavolo o un muro, scendi lento: è solo per scaldare, lontano dalla fatica.'),
  ],
  spinta_verticale: [
    d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.'),
    d('slanci-alto', 'Slanci delle braccia in alto', 30, 'Braccia dalle cosce fin sopra la testa, poi giù: ampio e controllato.'),
  ],
  spalle: [d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.')],
  tirata_orizzontale: [
    d('ytw', 'Y-T-W a terra', 40, 'Prono, fronte a terra: braccia a Y, poi a T, poi a W, stringendo le scapole a ogni lettera.'),
    d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.'),
  ],
  tirata_verticale: [
    d('ytw', 'Y-T-W a terra', 40, 'Prono, fronte a terra: braccia a Y, poi a T, poi a W, stringendo le scapole a ogni lettera.'),
    d('slanci-alto', 'Slanci delle braccia in alto', 30, 'Braccia dalle cosce fin sopra la testa, poi giù: ampio e controllato.'),
  ],
  core: [
    d('cat-cow', 'Gatto-mucca', 30, 'A quattro zampe: inarca la schiena verso l’alto e poi verso il basso, lento, col respiro.'),
    d('dead-bug-lento', 'Dead bug lento', 40, 'Supino, braccia e ginocchia in alto: allunga braccio e gamba opposti senza staccare la schiena da terra.'),
  ],
  condizionamento: [
    d('skip', 'Skip sul posto', 30, 'Ginocchia alte, appoggio sulle punte, ritmo vivace.'),
    d('squat-lenti', 'Squat lenti a corpo libero', 40, 'Scendi in 3 secondi, petto alto, talloni a terra; risali normale.'),
  ],
  polpacci: [d('punte', 'Saltelli leggeri sulle punte', 30, 'Piccoli saltelli, caviglie elastiche.')],
  bicipiti: [d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.')],
  tricipiti: [d('circonduzioni', 'Circonduzioni delle braccia', 30, 'Cerchi ampi in avanti e poi indietro, braccia tese.')],
}
const RUN_WARM = [
  d('skip', 'Skip', 30, 'Ginocchia alte, appoggio sulle punte, braccia che accompagnano.'),
  d('calciata', 'Calciata dietro', 30, 'Talloni verso i glutei, ritmo corto e veloce.'),
  d('slanci-gamba', 'Slanci della gamba avanti e indietro', 40, 'In appoggio a un muro, gamba tesa che oscilla, sempre più ampia.', true),
]

// Static stretches after, by what was trained.
const CALM = d('respiro', 'Camminata lenta e respiro', 60, 'Cammina piano, inspira dal naso in 4 secondi ed espira in 6, finché il fiato torna normale.')
const RUN_CALM = d('camminata-lenta', 'Camminata lenta', 180, 'Tre minuti a passo tranquillo, finché il fiato torna normale.')
const QUAD = d('quadricipiti', 'Allungamento quadricipiti', 60, 'In piedi, tallone verso il gluteo con la mano, ginocchia vicine. 30 secondi per gamba.', true)
const HAMS = d('femorali', 'Allungamento femorali', 60, 'Gamba tesa su un rialzo basso, busto avanti a schiena dritta. 30 secondi per gamba.', true)
const GLUTES = d(
  'figura-4',
  'Allungamento glutei (figura 4)',
  60,
  'Supino, caviglia sul ginocchio opposto, tira la coscia verso il petto. 30 secondi per lato.',
  true,
)
const HIPS = d(
  'flessori-anca',
  'Allungamento flessori dell’anca',
  60,
  'In affondo con il ginocchio dietro a terra, spingi il bacino avanti. 30 secondi per lato.',
  true,
)
const CALVES = d('polpacci', 'Allungamento polpacci', 60, 'Mani al muro, gamba dietro tesa e tallone a terra. 30 secondi per gamba.', true)
const CHEST = d(
  'pettorali',
  'Allungamento pettorali alla porta',
  60,
  'Avambraccio sullo stipite, ruota il busto dalla parte opposta. 30 secondi per lato.',
  true,
)
const LATS = d('bambino', 'Posizione del bambino', 45, 'Seduto sui talloni, braccia lunghe avanti a terra, respira e lascia scendere il petto.')
const SHOULDERS = d('spalle', 'Allungamento spalle', 60, 'Braccio teso davanti al petto, tiralo verso di te con l’altro. 30 secondi per lato.', true)
const TRICEPS = d('tricipiti', 'Allungamento tricipiti', 60, 'Mano dietro la nuca, spingi il gomito con l’altra mano. 30 secondi per lato.', true)
const COBRA = d('cobra', 'Cobra', 30, 'Prono, mani sotto le spalle: solleva il petto tenendo il bacino a terra.')

const STRETCH: Record<string, Drill[]> = {
  squat: [QUAD, GLUTES],
  affondo: [QUAD, HIPS],
  hinge: [HAMS, GLUTES],
  glutei: [GLUTES, HIPS],
  spinta_orizzontale: [CHEST],
  spinta_verticale: [SHOULDERS, TRICEPS],
  spalle: [SHOULDERS],
  tirata_orizzontale: [LATS],
  tirata_verticale: [LATS],
  bicipiti: [CHEST],
  tricipiti: [TRICEPS],
  core: [COBRA],
  polpacci: [CALVES],
  corsa: [CALVES, QUAD, HAMS, HIPS],
  cardio: [QUAD, CALVES],
  condizionamento: [QUAD, HIPS],
}

// How many specific drills/stretches per version (1 corto, 2 medio, 3 lungo).
const WARM_MAX = { 1: 3, 2: 5, 3: 7 } as const
const STRETCH_MAX = { 1: 3, 2: 4, 3: 6 } as const

function pick(lists: Drill[][], max: number) {
  // Round-robin over the patterns, in the order of the day: the first exercises get theirs first.
  const out: Drill[] = []
  const seen = new Set<string>()
  for (let round = 0; out.length < max && lists.some((l) => l[round]); round++)
    for (const l of lists) {
      const x = l[round]
      if (x && !seen.has(x.id) && out.length < max) {
        seen.add(x.id)
        out.push(x)
      }
    }
  return out
}

const total = (drills: Drill[]) => drills.reduce((s, x) => s + x.sec, 0)

export function routinesFor(day: ExLike[], level: 1 | 2 | 3 = 2): Routines | null {
  if (!day.length) return null
  const patterns = [...new Set(day.map((e) => e.pattern ?? (e.kind === 'cardio' ? 'cardio' : 'core')))]
  const running = day.every((e) => e.kind === 'cardio')

  const warmDrills = running
    ? [RUN_PULSE, ...RUN_WARM.slice(0, level === 1 ? 2 : 3)]
    : [
        PULSE,
        ...pick(
          patterns.map((p) => WARM[p] ?? []),
          WARM_MAX[level],
        ),
      ]
  const firstLift = day.find((e) => e.kind === 'pesi')
  const tip = running
    ? 'Poi parti dal ritmo più lento della corsa: i primi minuti sono ancora riscaldamento.'
    : firstLift
      ? `Poi 1–2 serie leggere di ${firstLift.name}, con metà carico, prima della prima serie vera.`
      : null

  const stretches = pick(
    patterns.map((p) => STRETCH[p] ?? []),
    STRETCH_MAX[level],
  )
  const coolDrills = [running ? RUN_CALM : CALM, ...(stretches.length ? stretches : [LATS])]

  return {
    warmup: { drills: warmDrills, sec: total(warmDrills), tip },
    cooldown: { drills: coolDrills, sec: total(coolDrills), tip: null },
  }
}
