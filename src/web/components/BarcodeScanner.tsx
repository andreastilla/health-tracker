import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { BarcodeDetector as ZXingDetector, setZXingModuleOverrides } from 'barcode-detector/ponyfill'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { Button } from './ui'
import { buzz } from '@/web/lib/haptics'

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e']

// Serve the decoder ourselves instead of the library's default CDN: if that download fails the scanner silently never reads anything.
setZXingModuleOverrides({ locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) })

type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }

// Native BarcodeDetector (Chrome on Android) is faster and better than wasm; iOS Safari has none, so fall back to zxing.
async function createDetector(): Promise<Detector> {
  const Native = (globalThis as { BarcodeDetector?: typeof ZXingDetector }).BarcodeDetector
  if (Native) {
    const supported = await Native.getSupportedFormats().catch(() => [] as string[])
    if (FORMATS.every((f) => supported.includes(f as never))) return new Native({ formats: FORMATS as never })
  }
  return new ZXingDetector({ formats: FORMATS as never })
}

// Scanning only the band shown by the overlay is faster and avoids picking up other codes in frame.
const CROP = { x: 0.1, y: 0.3, w: 0.8, h: 0.4 }

export function BarcodeScanner({ onDetected }: { onDetected: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const detectorRef = useRef<Promise<Detector> | null>(null)
  const onDetectedRef = useRef(onDetected)
  onDetectedRef.current = onDetected
  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting')
  const [error, setError] = useState<string | null>(null)
  const [torch, setTorch] = useState<boolean | null>(null)
  const [photoMsg, setPhotoMsg] = useState<string | null>(null)

  detectorRef.current ??= createDetector()

  useEffect(() => {
    let stream: MediaStream | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!

    const tick = async () => {
      const video = videoRef.current
      if (stopped || !video) return
      if (video.readyState >= 2 && video.videoWidth) {
        const sx = video.videoWidth * CROP.x
        const sy = video.videoHeight * CROP.y
        canvas.width = video.videoWidth * CROP.w
        canvas.height = video.videoHeight * CROP.h
        ctx.drawImage(video, sx, sy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
        try {
          const [hit] = await (await detectorRef.current!).detect(canvas)
          if (hit && !stopped) {
            buzz(60)
            onDetectedRef.current(hit.rawValue)
            return
          }
        } catch (e) {
          setError(`Errore del lettore: ${(e as Error).message}`)
          setStatus('error')
          return
        }
      }
      timer = setTimeout(tick, 120)
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Fotocamera non disponibile (serve HTTPS). Usa "Scatta foto" o inserisci il codice.')
      setStatus('error')
      return
    }

    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      })
      .then(async (s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop())
        stream = s
        const track = s.getVideoTracks()[0]!
        trackRef.current = track
        const caps = (track.getCapabilities?.() ?? {}) as { focusMode?: string[]; torch?: boolean }
        if (caps.focusMode?.includes('continuous')) {
          await track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {})
        }
        if (caps.torch) setTorch(false)
        const video = videoRef.current!
        video.srcObject = s
        await video.play()
        await detectorRef.current
        setStatus('scanning')
        tick()
      })
      .catch((e: Error) => {
        setError(e.name === 'NotAllowedError' ? 'Permesso fotocamera negato.' : `Fotocamera: ${e.message}`)
        setStatus('error')
      })

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const toggleTorch = () => {
    const next = !torch
    trackRef.current
      ?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      .then(() => setTorch(next))
      .catch(() => setTorch(null))
  }

  // A still photo from the native camera app is autofocused and full resolution: the most reliable path on iPhone.
  const fromPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoMsg('Analizzo la foto…')
    try {
      const bitmap = await createImageBitmap(file)
      const [hit] = await (await detectorRef.current!).detect(bitmap)
      if (hit) {
        setPhotoMsg(null)
        onDetectedRef.current(hit.rawValue)
      } else setPhotoMsg('Nessun barcode trovato: avvicinati e riprova.')
    } catch (err) {
      setPhotoMsg(`Errore: ${(err as Error).message}`)
    }
  }

  return (
    <div className="space-y-2">
      {status !== 'error' ? (
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" />
          <div className="pointer-events-none absolute inset-x-[10%] top-[30%] h-[40%] rounded-lg border-2 border-white/80" />
          <p className="absolute inset-x-0 bottom-2 text-center text-xs text-[#fff]/90">
            {status === 'starting' ? 'Avvio fotocamera…' : 'Inquadra il barcode nel riquadro'}
          </p>
          {torch !== null && (
            <button
              type="button"
              onClick={toggleTorch}
              className="absolute top-2 right-2 rounded-full bg-black/60 px-3 py-1 text-xs text-[#fff]"
            >
              {torch ? 'Torcia off' : 'Torcia on'}
            </button>
          )}
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>
      )}

      <label className="block">
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={fromPhoto} />
        <Button type="button" variant="secondary" className="pointer-events-none w-full">
          Scatta foto del barcode
        </Button>
      </label>
      {photoMsg && <p className="text-sm text-neutral-600">{photoMsg}</p>}
    </div>
  )
}
