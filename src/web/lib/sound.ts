// Timer beeps, synthesized with Web Audio (no files to cache). Browsers (iOS above all) only let
// audio start from a user gesture: call `unlockAudio()` in the tap that starts a timer.
// Note: the iPhone's silent switch mutes these too.

const MUTED_KEY = 'ht.sound.muted'

let ctx: AudioContext | null = null

export function isMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === '1'
  } catch {
    return false
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTED_KEY, muted ? '1' : '0')
  } catch {
    // Storage unavailable: the choice lasts for this page only.
  }
}

export function unlockAudio() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  ctx ??= new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  // A silent blip actually unlocks output on iOS.
  tone(0, 0.01, 0)
}

function tone(freq: number, seconds: number, volume = 0.25) {
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq || 440
  // Quick attack and decay: a clean "bip", no clicks.
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + seconds + 0.02)
}

// One of the last seconds (3, 2, 1).
export function tick() {
  if (!isMuted()) tone(880, 0.12)
}

// Time's up / go: longer and higher.
export function go() {
  if (!isMuted()) tone(1320, 0.45, 0.3)
}
