import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'
import { Screen } from '@/web/components/Pager'
import { Segmented } from '@/web/components/ui'
import { hapticsOn, setHaptics } from '@/web/lib/haptics'
import { isMuted, setMuted } from '@/web/lib/sound'
import { setThemeMode, themeMode, type ThemeMode } from '@/web/lib/theme'

export const Route = createFileRoute('/impostazioni')({ component: Settings })

/*
  Device preferences (theme, sounds, vibration) plus shortcuts to the profile and app upkeep.
  Reached from the gear next to the area tabs; one screen, no scrolling.
*/
function Settings() {
  const [theme, setTheme] = useState<ThemeMode>(themeMode)
  const [sound, setSound] = useState(() => !isMuted())
  const [haptics, setHapticsState] = useState(hapticsOn)
  const [updating, setUpdating] = useState(false)

  return (
    <Screen title="Impostazioni">
      <Group title="Aspetto">
        <Segmented
          value={theme}
          options={[
            { value: 'dark', label: 'Scuro' },
            { value: 'light', label: 'Chiaro' },
            { value: 'auto', label: 'Automatico' },
          ]}
          onChange={(v) => {
            setTheme(v)
            setThemeMode(v)
          }}
        />
        <p className="text-xs text-neutral-500">Automatico segue il tema del telefono.</p>
      </Group>

      <Group title="Allenamento">
        <Toggle
          label="Suoni dei timer"
          hint="Bip negli ultimi secondi di recupero e tenute"
          on={sound}
          onChange={(v) => {
            setSound(v)
            setMuted(!v)
          }}
        />
        <Toggle
          label="Vibrazione"
          hint="A fine recupero, nel 3-2-1, sullo slider della fatica"
          on={haptics}
          onChange={(v) => {
            setHapticsState(v)
            setHaptics(v)
          }}
        />
      </Group>

      <Group title="Profilo">
        <Row to="/profilo/modifica" label="Dati, obiettivo e preferenze" />
        <Row to="/benvenuto" label="Rifai la configurazione guidata" />
      </Group>

      <Group title="App">
        <button
          type="button"
          disabled={updating}
          onClick={() => {
            setUpdating(true)
            void forceUpdate()
          }}
          className="flex w-full items-center justify-between py-1 text-left text-sm"
        >
          <span>
            <span className="block font-semibold">{updating ? 'Aggiorno…' : 'Aggiorna l’app'}</span>
            <span className="block text-xs text-neutral-500">Scarica l’ultima versione se vedi ancora quella vecchia</span>
          </span>
          <span className="text-neutral-400">↻</span>
        </button>
        <p className="text-xs text-neutral-500">
          Versione del {new Date(__BUILD_TIME__).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} · Immagini esercizi: Everkinetic (CC
          BY-SA) e free-exercise-db (pubblico dominio)
        </p>
      </Group>
    </Screen>
  )
}

// Drop the cached app (service worker and its caches) and reload from the server.
async function forceUpdate() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? []
    await Promise.all(regs.map((r) => r.unregister()))
    const keys = (await caches?.keys()) ?? []
    await Promise.all(keys.map((k) => caches.delete(k)))
  } finally {
    location.reload()
  }
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5 rounded-3xl bg-neutral-50 p-4">
      <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">{title}</p>
      {children}
    </div>
  )
}

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 py-1 text-left"
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-neutral-500">{hint}</span>
      </span>
      <span
        className={
          on ? 'flex h-7 w-12 shrink-0 items-center rounded-full bg-accent-600 p-1' : 'flex h-7 w-12 shrink-0 items-center rounded-full bg-neutral-200 p-1'
        }
      >
        <span className={on ? 'size-5 translate-x-5 rounded-full bg-black transition' : 'size-5 rounded-full bg-neutral-500 transition'} />
      </span>
    </button>
  )
}

function Row({ to, label }: { to: '/profilo/modifica' | '/benvenuto'; label: string }) {
  return (
    <Link to={to} className="flex items-center justify-between py-1 text-sm font-semibold">
      {label}
      <span className="text-neutral-400">›</span>
    </Link>
  )
}
