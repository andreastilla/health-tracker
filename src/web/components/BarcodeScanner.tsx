import { useEffect, useRef, useState } from 'react'
import { BarcodeDetector } from 'barcode-detector/ponyfill'

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const

/**
 * Camera barcode scanner. Uses the zxing-wasm ponyfill so it behaves the same on iOS Safari,
 * which has no native BarcodeDetector. Needs a secure context (localhost or `tailscale serve`).
 */
export function BarcodeScanner({ onDetected, paused }: { onDetected: (code: string) => void; paused?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)
  const onDetectedRef = useRef(onDetected)
  onDetectedRef.current = onDetected

  useEffect(() => {
    if (paused) return
    let stream: MediaStream | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const detector = new BarcodeDetector({ formats: [...FORMATS] })

    const tick = async () => {
      const video = videoRef.current
      if (stopped || !video) return
      if (video.readyState >= 2) {
        const [hit] = await detector.detect(video).catch(() => [])
        if (hit && !stopped) {
          navigator.vibrate?.(60)
          onDetectedRef.current(hit.rawValue)
          return
        }
      }
      timer = setTimeout(tick, 200)
    }

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop())
        stream = s
        const video = videoRef.current!
        video.srcObject = s
        return video.play().then(tick)
      })
      .catch((e: Error) => setError(e.name === 'NotAllowedError' ? 'Permesso fotocamera negato' : e.message))

    if (!navigator.mediaDevices) setError('Fotocamera non disponibile (serve HTTPS)')

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [paused])

  if (error) return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>

  return (
    <div className="relative overflow-hidden rounded-xl bg-black">
      <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" />
      <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-white/80" />
    </div>
  )
}
