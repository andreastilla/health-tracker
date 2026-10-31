// Look of the app on this device: dark (default), light, or following the system.
// index.html applies it before the first paint; this keeps it in sync afterwards.
export type ThemeMode = 'dark' | 'light' | 'auto'

const KEY = 'ht.theme'
const media = () => window.matchMedia('(prefers-color-scheme: light)')

export function themeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'auto' ? v : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyTheme(mode = themeMode()) {
  const light = mode === 'light' || (mode === 'auto' && media().matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#f2f2f4' : '#000000')
}

export function setThemeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    // Storage unavailable: the choice lasts for this page only.
  }
  applyTheme(mode)
}

// In "auto", follow the system when it switches (e.g. at sunset).
export function watchSystemTheme() {
  const m = media()
  const onChange = () => themeMode() === 'auto' && applyTheme('auto')
  m.addEventListener('change', onChange)
  return () => m.removeEventListener('change', onChange)
}
