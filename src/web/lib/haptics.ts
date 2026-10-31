// Vibration feedback, unless switched off in Impostazioni (per device).
const KEY = 'ht.haptics.off'

export function hapticsOn() {
  try {
    return localStorage.getItem(KEY) !== '1'
  } catch {
    return true
  }
}

export function setHaptics(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '0' : '1')
  } catch {
    // Storage unavailable: the choice lasts for this page only.
  }
}

export function buzz(pattern: number | number[]) {
  if (hapticsOn()) navigator.vibrate?.(pattern)
}
