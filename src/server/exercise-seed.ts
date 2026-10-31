import { db } from './db/client'
import { exercises } from './db/schema'

type Seed = { name: string; pattern: string; kind: 'pesi' | 'corpo_libero' | 'cardio'; compound?: boolean; timed?: boolean; media?: string; muscles: string[]; equipment?: string[] }

// Starting catalog. `media` = folder of the two photos (start/end position) in public/exercises/,
// from free-exercise-db (github.com/yuhonas/free-exercise-db, public domain); see scripts/exercise-images.ts.
// Equipment names match the profile's list so the coach can filter by what is available.
const SEED: Seed[] = [
  // Weights
  { name: 'Squat con bilanciere', media: 'Barbell_Full_Squat', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei', 'core'], equipment: ['bilanciere', 'rack'] },
  { name: 'Stacco da terra', media: 'Barbell_Deadlift', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei', 'dorso'], equipment: ['bilanciere'] },
  { name: 'Stacco rumeno', media: 'Romanian_Deadlift', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['bilanciere'] },
  { name: 'Panca piana con bilanciere', media: 'Barbell_Bench_Press_-_Medium_Grip', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti', 'spalle'], equipment: ['bilanciere', 'panca'] },
  { name: 'Military press', media: 'Standing_Military_Press', pattern: 'spinta_verticale', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['bilanciere'] },
  { name: 'Rematore con bilanciere', media: 'Bent_Over_Barbell_Row', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['bilanciere'] },
  { name: 'Hip thrust', media: 'Barbell_Hip_Thrust', pattern: 'glutei', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali'], equipment: ['bilanciere', 'panca'] },
  { name: 'Goblet squat', media: 'Goblet_Squat', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Affondi con manubri', media: 'Dumbbell_Lunges', pattern: 'affondo', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['manubri'] },
  { name: 'Stacco rumeno con manubri', media: 'Stiff-Legged_Dumbbell_Deadlift', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['femorali', 'glutei'], equipment: ['manubri'] },
  { name: 'Panca con manubri', media: 'Dumbbell_Bench_Press', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Panca inclinata con manubri', media: 'Incline_Dumbbell_Press', pattern: 'spinta_orizzontale', kind: 'pesi', compound: true, muscles: ['petto', 'spalle'], equipment: ['manubri', 'panca'] },
  { name: 'Lento avanti con manubri', media: 'Dumbbell_Shoulder_Press', pattern: 'spinta_verticale', kind: 'pesi', compound: true, muscles: ['spalle', 'tricipiti'], equipment: ['manubri'] },
  { name: 'Rematore con manubrio', media: 'One-Arm_Dumbbell_Row', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Alzate laterali', media: 'Side_Lateral_Raise', pattern: 'spalle', kind: 'pesi', muscles: ['spalle'], equipment: ['manubri'] },
  { name: 'Curl con manubri', media: 'Dumbbell_Bicep_Curl', pattern: 'bicipiti', kind: 'pesi', muscles: ['bicipiti'], equipment: ['manubri'] },
  { name: 'French press', media: 'EZ-Bar_Skullcrusher', pattern: 'tricipiti', kind: 'pesi', muscles: ['tricipiti'], equipment: ['manubri', 'panca'] },
  { name: 'Kettlebell swing', media: 'One-Arm_Kettlebell_Swings', pattern: 'hinge', kind: 'pesi', compound: true, muscles: ['glutei', 'femorali', 'core'], equipment: ['kettlebell'] },
  { name: 'Lat machine', media: 'Wide-Grip_Lat_Pulldown', pattern: 'tirata_verticale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Pulley basso', media: 'Seated_Cable_Rows', pattern: 'tirata_orizzontale', kind: 'pesi', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['cavi e macchine'] },
  { name: 'Leg press', media: 'Leg_Press', pattern: 'squat', kind: 'pesi', compound: true, muscles: ['quadricipiti', 'glutei'], equipment: ['cavi e macchine'] },
  { name: 'Leg curl', media: 'Lying_Leg_Curls', pattern: 'hinge', kind: 'pesi', muscles: ['femorali'], equipment: ['cavi e macchine'] },
  { name: 'Leg extension', media: 'Leg_Extensions', pattern: 'squat', kind: 'pesi', muscles: ['quadricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Croci ai cavi', media: 'Cable_Crossover', pattern: 'spinta_orizzontale', kind: 'pesi', muscles: ['petto'], equipment: ['cavi e macchine'] },
  { name: 'Pushdown ai cavi', media: 'Triceps_Pushdown', pattern: 'tricipiti', kind: 'pesi', muscles: ['tricipiti'], equipment: ['cavi e macchine'] },
  { name: 'Face pull', media: 'Face_Pull', pattern: 'tirata_orizzontale', kind: 'pesi', muscles: ['spalle', 'dorso'], equipment: ['cavi e macchine'] },
  { name: 'Calf raise', media: 'Standing_Calf_Raises', pattern: 'polpacci', kind: 'pesi', muscles: ['polpacci'], equipment: ['manubri'] },
  // Bodyweight
  { name: 'Piegamenti', media: 'Pushups', pattern: 'spinta_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti', 'spalle'] },
  { name: 'Piegamenti inclinati', media: 'Incline_Push-Up', pattern: 'spinta_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['petto', 'tricipiti'] },
  { name: 'Trazioni', media: 'Pullups', pattern: 'tirata_verticale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Trazioni assistite con elastico', media: 'Band_Assisted_Pull-Up', pattern: 'tirata_verticale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni', 'elastici'] },
  { name: 'Rematore inverso', media: 'Inverted_Row', pattern: 'tirata_orizzontale', kind: 'corpo_libero', compound: true, muscles: ['dorso', 'bicipiti'], equipment: ['sbarra trazioni'] },
  { name: 'Dip alla sedia', media: 'Bench_Dips', pattern: 'tricipiti', kind: 'corpo_libero', muscles: ['tricipiti', 'petto'] },
  { name: 'Squat a corpo libero', media: 'Bodyweight_Squat', pattern: 'squat', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Affondi', media: 'Bodyweight_Walking_Lunge', pattern: 'affondo', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Squat bulgaro', media: 'Split_Squat_with_Dumbbells', pattern: 'affondo', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'glutei'] },
  { name: 'Ponte glutei', media: 'Butt_Lift_Bridge', pattern: 'glutei', kind: 'corpo_libero', muscles: ['glutei', 'femorali'] },
  { name: 'Plank', media: 'Plank', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Plank laterale', media: 'Side_Bridge', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Hollow hold', pattern: 'core', kind: 'corpo_libero', timed: true, muscles: ['core'] },
  { name: 'Dead bug', media: 'Dead_Bug', pattern: 'core', kind: 'corpo_libero', muscles: ['core'] },
  { name: 'Mountain climber', media: 'Mountain_Climbers', pattern: 'core', kind: 'corpo_libero', muscles: ['core', 'spalle'] },
  { name: 'Burpees', pattern: 'condizionamento', kind: 'corpo_libero', compound: true, muscles: ['quadricipiti', 'petto', 'core'] },
  { name: 'Rematore con elastico', pattern: 'tirata_orizzontale', kind: 'corpo_libero', muscles: ['dorso', 'bicipiti'], equipment: ['elastici'] },
  { name: 'Pike push-up', pattern: 'spinta_verticale', kind: 'corpo_libero', compound: true, muscles: ['spalle', 'tricipiti'] },
  { name: 'Lat pulldown con elastico', pattern: 'tirata_verticale', kind: 'corpo_libero', muscles: ['dorso', 'bicipiti'], equipment: ['elastici'] },
  { name: 'Alzate laterali con elastico', media: 'Lateral_Raise_-_With_Bands', pattern: 'spalle', kind: 'corpo_libero', muscles: ['spalle'], equipment: ['elastici'] },
  { name: 'Curl con elastico', pattern: 'bicipiti', kind: 'corpo_libero', muscles: ['bicipiti'], equipment: ['elastici'] },
  { name: 'Calf raise a corpo libero', pattern: 'polpacci', kind: 'corpo_libero', muscles: ['polpacci'] },
  { name: 'Hip thrust monopodalico', media: 'Single_Leg_Glute_Bridge', pattern: 'glutei', kind: 'corpo_libero', muscles: ['glutei', 'femorali'] },
  { name: 'Stacco rumeno monopodalico', media: 'Kettlebell_One-Legged_Deadlift', pattern: 'hinge', kind: 'corpo_libero', compound: true, muscles: ['femorali', 'glutei'] },
  { name: 'Good morning con elastico', media: 'Band_Good_Morning', pattern: 'hinge', kind: 'corpo_libero', muscles: ['femorali', 'glutei'], equipment: ['elastici'] },
  // Cardio
  { name: 'Corsa — fondo lento', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — ripetute', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Corsa — lungo', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'] },
  { name: 'Camminata veloce', media: 'Walking_Treadmill', pattern: 'cardio', kind: 'cardio', muscles: ['polpacci'] },
  { name: 'Tapis roulant', media: 'Running_Treadmill', pattern: 'corsa', kind: 'cardio', muscles: ['quadricipiti', 'polpacci'], equipment: ['tapis roulant'] },
  { name: 'Cyclette', media: 'Bicycling_Stationary', pattern: 'cardio', kind: 'cardio', muscles: ['quadricipiti'], equipment: ['cyclette'] },
  { name: 'Salto della corda', media: 'Rope_Jumping', pattern: 'condizionamento', kind: 'cardio', muscles: ['polpacci'], equipment: ['corda'] },
]

// Insert missing seed exercises (by name) and keep pattern and required equipment of existing ones current.
// Safe to run at every boot; user-made exercises are never touched.
export function seedExercises(userId = 1) {
  for (const e of SEED)
    db.insert(exercises)
      .values({ userId, equipment: [], compound: false, ...e })
      .onConflictDoUpdate({ target: [exercises.userId, exercises.name], set: { pattern: e.pattern, equipment: e.equipment ?? [], timed: e.timed ?? false, media: e.media ?? null } })
      .run()
}
