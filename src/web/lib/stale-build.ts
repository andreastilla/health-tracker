const KEY = 'stale-build-reload'

// Errors a browser gives when a code-split chunk of a previous build cannot be loaded.
const STALE = /MIME type|dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i

/**
 * Reload once when the page runs an outdated build (e.g. a cached index.html after a deploy).
 * Returns true when it reloads. A timestamp guard prevents reload loops if the error persists.
 */
export function reloadOnStaleBuild(error?: unknown) {
  if (error && !STALE.test(String((error as Error).message ?? error))) return false
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0)
    if (Date.now() - last < 30_000) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    // No storage: still reload once; the browser keeps us out of a tight loop by caching the new build.
  }
  location.reload()
  return true
}
