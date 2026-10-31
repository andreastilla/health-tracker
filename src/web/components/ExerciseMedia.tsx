import { useEffect, useState } from 'react'

/*
  The movement in two real photos (start and end position, from free-exercise-db, public domain),
  cross-fading in a loop so it reads like a slow animation. Tap to pause on one frame.
  Fills the room it's given; renders nothing for exercises without photos.
*/
export function ExerciseMedia({ media, name, className = '' }: { media: string | null | undefined; name: string; className?: string }) {
  const [frame, setFrame] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (!media || paused) return
    const t = setInterval(() => setFrame((f) => 1 - f), 1400)
    return () => clearInterval(t)
  }, [media, paused])
  if (!media) return null
  const src = (i: number) => `/exercises/${media}/${i}.jpg`

  return (
    <button
      type="button"
      aria-label={paused ? `Riprendi l'animazione di ${name}` : `Ferma l'animazione di ${name}`}
      onClick={() => setPaused((p) => !p)}
      className={`relative block w-full overflow-hidden rounded-2xl bg-neutral-100 ${className}`}
    >
      {/* Same photo, blurred, fills the letterbox around the real one. */}
      <img src={src(frame)} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-30 blur-xl" />
      {[0, 1].map((i) => (
        <img
          key={i}
          src={src(i)}
          alt={i === 0 ? `${name}: posizione iniziale` : `${name}: posizione finale`}
          loading="lazy"
          className={`absolute inset-0 size-full object-contain transition-opacity duration-500 ${frame === i ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      <span className="absolute right-2 bottom-2 flex gap-1">
        {[0, 1].map((i) => (
          <span key={i} className={frame === i ? 'size-1.5 rounded-full bg-white' : 'size-1.5 rounded-full bg-white/40'} />
        ))}
      </span>
    </button>
  )
}
