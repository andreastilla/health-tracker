// Per-device choices for the live session (Impostazioni → Allenamento).

const HOLD_OVERRUN = 'ht.hold.overrun'

// Held positions (plank): stop by themselves at the target and start the rest (default), or keep
// counting past it until "Stop".
export function holdOverrun() {
  try {
    return localStorage.getItem(HOLD_OVERRUN) === '1'
  } catch {
    return false
  }
}

export function setHoldOverrun(on: boolean) {
  try {
    localStorage.setItem(HOLD_OVERRUN, on ? '1' : '0')
  } catch {
    // Storage unavailable: the choice lasts for this page only.
  }
}
