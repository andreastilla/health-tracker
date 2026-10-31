import { db } from './db/client'
import { exercises } from './db/schema'

type Seed = { name: string; kind: 'pesi' | 'corpo_libero' | 'cardio'; compound?: boolean; muscles: string[]; equipment?: string[] }

// Starting catalog. Equipment names match the profile's list so the coach can filter by what is available.
const SEED: Seed[] = [
  // Weights
  { name: 'Squat con bilanciere', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei', 'core'], equipment: ['bilanciere', 'rack'] },
  { name: 'Stacco da terra', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei', 'dorso'], equipment: ['bilanciere'] },
  { name: 'Stacco rumeno', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['bilanciere'] },
  { name: 'Panca piana con bilanciere', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti', 'spalle'], equipment: ['bilanciere', 'panca'] },
  { name: 'Military press', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['bilanciere'] },
  { name: 'Rematore con bilanciere', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['bilanciere'] },
  { name: 'Hip thrust', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali'], equipment: ['bilanciere', 'panca'] },
  { name: 'Goblet squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Affondi con manubri', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Stacco rumeno con manubri', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['manubri'] },
  { name: 'Panca con manubri', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Panca inclinata con manubri', kind: 'pesi', compound: true, muscles: ['petto', 'spalle'], equipment: ['manubri', 'panca'] },
  { name: 'Lento avanti con manubri', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['manubri'] },
  { name: 'Rematore con manubrio', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Alzate laterali', kind: 'pesi', muscles: ['spalle'], equipment: ['manubri'] },
  { name: 'Curl con manubri', kind: 'pesi', muscles: ['bicipiti'], equipment: ['manubri'] },
  { name: 'French press', kind: 'pesi', muscles: ['tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Kettlebell swing', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali', 'core'], equipment: ['kettlebell'] },
  { name: 'Lat machine', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Pulley basso', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Leg press', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['cavi e macchine'] },
  { name: 'Leg curl', kind: 'pesi', muscles: ['femorali'], equipment: ['cavi e macchine'] },
  { name: 'Leg extension', kind: 'pesi', muscles: ['quadricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Croci ai cavi', kind: 'pesi', muscles: ['petto'], equipment: ['cavi e macchine'] },
  { name: 'Pushdown ai cavi', kind: 'pesi', muscles: ['tricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Face pull', kind: 'pesi', muscles: ['spalle', 'dorso'], equipment: ['cavi e macchine'] },
  { name: 'Calf raise', kind: 'pesi', muscles: ['polpacci'], equipment: ['manubri'] },
  // Bodyweight
  { name: 'Piegamenti', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti', 'spalle'] },
  { name: 'Piegamenti inclinati', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti'] },
  { name: 'Trazioni', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Trazioni assistite con elastico', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni', 'elastici'] },
  { name: 'Rematore inverso', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Dip alla sedia', kind: 'corpo_libero', muscles: ['tricipiti', 'petto'] },
  { name: 'Squat a corpo libero', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Affondi', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Squat bulgaro', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Ponte glutei', kind: 'corpo_libero', muscles: ['glutei', 'femorali'], equipment: ['tappetino'] },
  { name: 'Plank', kind: 'corpo_libero', muscles: ['core'], equipment: ['tappetino'] },
  { name: 'Plank laterale', kind: 'corpo_libero', muscles: ['core'], equipment: ['tappetino'] },
  { name: 'Dead bug', kind: 'corpo_libero', muscles: ['core'], equipment: ['tappetino'] },
  { name: 'Mountain climber', kind: 'corpo_libero', muscles: ['core', 'spalle'] },
  { name: 'Burpees', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'petto', 'core'] },
  { name: 'Rematore con elastico', kind: 'corpo_libero', muscles: ['dorso', 'bicipiti'], equipment: ['elastici'] },
  // Cardio
  { name: 'Corsa — fondo lento', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — ripetute', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — lungo', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Camminata veloce', kind: 'cardio', muscles: ['polpacci'] },
  { name: 'Tapis roulant', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'], equipment: ['tapis roulant'] },
  { name: 'Cyclette', kind: 'cardio', muscles: ['quadricipiti'], equipment: ['cyclette'] },
  { name: 'Salto della corda', kind: 'cardio', muscles: ['polpacci'], equipment: ['corda'] },
]

// Insert any seed exercise the catalog does not have yet (by name). Safe to run at every boot.
export function seedExercises(userId = 1) {
  db.insert(exercises)
    .values(SEED.map((e) => ({ userId, equipment: [], compound: false, ...e })))
    .onConflictDoNothing({ target: [exercises.userId, exercises.name] })
    .run()
}
