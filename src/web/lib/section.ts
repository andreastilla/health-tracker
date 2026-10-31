// The app's three areas. The current one comes from the path; Coach and Profilo live in Progressi.
export type Section = 'alimentazione' | 'progressi' | 'allenamento'

export const SECTION_HOME: Record<Section, '/alimentazione' | '/progressi' | '/allenamento'> = {
  alimentazione: '/alimentazione',
  progressi: '/progressi',
  allenamento: '/allenamento',
}

const under = (path: string, prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(`${p}/`))

// The coach (chat and drafts) and Impostazioni are reachable from every area and keep the area they were opened from.
export const isAreaNeutral = (path: string) => path === '/coach' || path.startsWith('/coach/') || path === '/impostazioni'

export function sectionOf(path: string): Section {
  if (under(path, ['/allenamento'])) return 'allenamento'
  if (under(path, ['/progressi', '/profilo', '/benvenuto'])) return 'progressi'
  return 'alimentazione'
}

const KEY = 'section'

// The app reopens on the last area used; the very first time on Progressi.
export function lastSection(): Section {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'alimentazione' || v === 'allenamento' || v === 'progressi' ? v : 'progressi'
  } catch {
    return 'progressi'
  }
}

export function rememberSection(s: Section) {
  try {
    localStorage.setItem(KEY, s)
  } catch {
    // Private mode: the app just opens on Progressi next time.
  }
}
