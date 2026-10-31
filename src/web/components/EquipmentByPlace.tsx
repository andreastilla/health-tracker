import { useState } from 'react'
import { PLACE_LABELS } from '@/shared/training'
import { EQUIPMENT, type EquipmentByPlace } from '@/web/lib/profile'
import { Button, Chips, Field, Input } from './ui'

const HINTS = { casa: 'es. manubri, tappetino, elastici', aperto: 'es. sbarra trazioni al parco, corda' }

// What is available at home and outdoors. A gym has everything, so it is not asked.
export function EquipmentByPlaceInput({
  places,
  value,
  onChange,
}: {
  places: string[]
  value: EquipmentByPlace
  onChange: (v: EquipmentByPlace) => void
}) {
  const asked = (['casa', 'aperto'] as const).filter((p) => places.includes(p))
  if (!asked.length) return null
  return (
    <div className="space-y-4">
      {asked.map((place) => (
        <PlaceEquipment key={place} place={place} value={value[place] ?? []} onChange={(list) => onChange({ ...value, [place]: list })} />
      ))}
    </div>
  )
}

function PlaceEquipment({ place, value, onChange }: { place: 'casa' | 'aperto'; value: string[]; onChange: (v: string[]) => void }) {
  const [extra, setExtra] = useState('')
  const options = [...new Set([...EQUIPMENT, ...value])].map((e) => ({ value: e, label: e }))
  return (
    <Field label={`Attrezzatura · ${PLACE_LABELS[place]}`} hint={HINTS[place]}>
      <div className="space-y-2">
        <Chips options={options} value={value} onChange={onChange} />
        <div className="flex gap-2">
          <Input placeholder="Altro attrezzo" value={extra} onChange={(e) => setExtra(e.target.value)} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const v = extra.trim().toLowerCase()
              if (v && !value.includes(v)) onChange([...value, v])
              setExtra('')
            }}
          >
            Aggiungi
          </Button>
        </div>
      </div>
    </Field>
  )
}
