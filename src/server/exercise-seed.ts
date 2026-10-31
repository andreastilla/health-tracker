import { db } from './db/client'
import { exercises } from './db/schema'

type Seed = { name: string; pattern: string; kind: 'pesi' | 'corpo_libero' | 'cardio'; compound?: boolean; timed?: boolean; muscles: string[]; equipment?: string[] }

// Starting catalog. Equipment names match the profile's list so the coach can filter by what is available.
const SEED: Seed[] = [
  // Weights
  { name: 'Squat con bilanciere', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei', 'core'], equipment: ['bilanciere', 'rack'] },
  { name: 'Stacco da terra', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei', 'dorso'], equipment: ['bilanciere'] },
  { name: 'Stacco rumeno', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['bilanciere'] },
  { name: 'Panca piana con bilanciere', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti', 'spalle'], equipment: ['bilanciere', 'panca'] },
  { name: 'Military press', pattern: 'spinta_verticale', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['bilanciere'] },
  { name: 'Rematore con bilanciere', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['bilanciere'] },
  { name: 'Hip thrust', pattern: 'glutei', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali'], equipment: ['bilanciere', 'panca'] },
  { name: 'Goblet squat', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Affondi con manubri', pattern: 'affondo', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Stacco rumeno con manubri', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['manubri'] },
  { name: 'Panca con manubri', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Panca inclinata con manubri', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'spalle'], equipment: ['manubri', 'panca'] },
  { name: 'Lento avanti con manubri', pattern: 'spinta_verticale', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['manubri'] },
  { name: 'Rematore con manubrio', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Alzate laterali', pattern: 'spalle', kind: 'pesi', muscles: ['spalle'], equipment: ['manubri'] },
  { name: 'Curl con manubri', pattern: 'bicipiti', kind: 'pesi', muscles: ['bicipiti'], equipment: ['manubri'] },
  { name: 'French press', pattern: 'tricipiti', kind: 'pesi', muscles: ['tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Kettlebell swing', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali', 'core'], equipment: ['kettlebell'] },
  { name: 'Lat machine', pattern: 'tirata_verticale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Pulley basso', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Leg press', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['cavi e macchine'] },
  { name: 'Leg curl', pattern: 'hinge', kind: 'pesi', muscles: ['femorali'], equipment: ['cavi e macchine'] },
  { name: 'Leg extension', pattern: 'squat', kind: 'pesi', muscles: ['quadricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Croci ai cavi', pattern: 'spinta_orizzontale', kind: 'pesi', muscles: ['petto'], equipment: ['cavi e macchine'] },
  { name: 'Pushdown ai cavi', pattern: 'tricipiti', kind: 'pesi', muscles: ['tricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Face pull', pattern: 'tirata_orizzontale', kind: 'pesi', muscles: ['spalle', 'dorso'], equipment: ['cavi e macchine'] },
  { name: 'Calf raise', pattern: 'polpacci', kind: 'pesi', muscles: ['polpacci'], equipment: ['manubri'] },
  // Bodyweight
  { name: 'Piegamenti', pattern: 'spinta_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti', 'spalle'] },
  { name: 'Piegamenti inclinati', pattern: 'spinta_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti'] },
  { name: 'Trazioni', pattern: 'tirata_verticale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Trazioni assistite con elastico', pattern: 'tirata_verticale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni', 'elastici'] },
  { name: 'Rematore inverso', pattern: 'tirata_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Dip alla sedia', pattern: 'tricipiti', kind: 'corpo_libero', muscles: ['tricipiti', 'petto'] },
  { name: 'Squat a corpo libero', pattern: 'squat', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Affondi', pattern: 'affondo', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Squat bulgaro', pattern: 'affondo', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Ponte glutei', pattern: 'glutei', kind: 'corpo_libero', muscles: ['glutei', 'femorali'] },
  { name: 'Plank', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Plank laterale', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Hollow hold', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Dead bug', pattern: 'core', kind: 'corpo_libero', muscles: ['core'] },
  { name: 'Mountain climber', pattern: 'core', kind: 'corpo_libero', muscles: ['core', 'spalle'] },
  { name: 'Burpees', pattern: 'condizionamento', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'petto', 'core'] },
  { name: 'Rematore con elastico', pattern: 'tirata_orizzontale', kind: 'corpo_libero', muscles: ['dorso', 'bicipiti'], equipment: ['elastici'] },
  { name: 'Pike push-up', pattern: 'spinta_verticale', kind: 'corpo_libero', compound: true, muscles: ['spalle', 'tricipiti'] },
  { name: 'Lat pulldown con elastico', pattern: 'tirata_verticale', kind: 'corpo_libero', muscles: ['dorso', 'bicipiti'], equipment: ['elastici'] },
  { name: 'Alzate laterali con elastico', pattern: 'spalle', kind: 'corpo_libero', muscles: ['spalle'], equipment: ['elastici'] },
  { name: 'Curl con elastico', pattern: 'bicipiti', kind: 'corpo_libero', muscles: ['bicipiti'], equipment: ['elastici'] },
  { name: 'Calf raise a corpo libero', pattern: 'polpacci', kind: 'corpo_libero', muscles: ['polpacci'] },
  { name: 'Hip thrust monopodalico', pattern: 'glutei', kind: 'corpo_libero', muscles: ['glutei', 'femorali'] },
  { name: 'Stacco rumeno monopodalico', pattern: 'hinge', kind: 'corpo_libero', compound: true, muscles: ['femorali', 'glutei'] },
  { name: 'Good morning con elastico', pattern: 'hinge', kind: 'corpo_libero', muscles: ['femorali', 'glutei'], equipment: ['elastici'] },
  // Cardio
  { name: 'Corsa — fondo lento', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — ripetute', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — lungo', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Camminata veloce', pattern: 'cardio', kind: 'cardio', muscles: ['polpacci'] },
  { name: 'Tapis roulant', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'], equipment: ['tapis roulant'] },
  { name: 'Cyclette', pattern: 'cardio', kind: 'cardio', muscles: ['quadricipiti'], equipment: ['cyclette'] },
  { name: 'Salto della corda', pattern: 'condizionamento', kind: 'cardio', muscles: ['polpacci'], equipment: ['corda'] },
]

// Insert missing seed exercises (by name) and keep pattern and required equipment of existing ones current.
// Safe to run at every boot; user-made exercises are never touched.
export function seedExercises(userId = 1) {
  for (const e of SEED)
    db.insert(exercises)
      .values({ userId, equipment: [], compound: false, ...e })
      .onConflictDoUpdate({ target: [exercises.userId, exercises.name], set: { pattern: e.pattern, equipment: e.equipment ?? [], timed: e.timed ?? false } })
      .run()
}
