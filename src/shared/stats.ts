import { addDays } from './nutrition'

/**
 * Trailing moving average over calendar days (not over samples): for each weigh-in, the mean of
 * all weigh-ins in the `window` days ending on it. Gaps simply contribute fewer samples.
 */
export function movingAverage(points: { date: string; value: number }[], window = 7) {
  return points.map((p) => {
    const from = addDays(p.date, -(window - 1))
    const inWindow = points.filter((q) => q.date >= from && q.date <= p.date)
    const avg = inWindow.reduce((s, q) => s + q.value, 0) / inWindow.length
    return { date: p.date, value: Math.round(avg * 100) / 100 }
  })
}

// A day is "on target" within ±10%.
export const onTarget = (kcal: number, target: number) => Math.abs(kcal - target) <= target * 0.1

const dayNumber = (date: string) => Date.parse(`${date}T12:00:00Z`) / 86_400_000

// Least-squares slope per day of a dated series (null with fewer than 2 points or a single day).
export function slopePerDay(points: { date: string; value: number }[]) {
  if (points.length < 2) return null
  const xs = points.map((p) => dayNumber(p.date))
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = points.reduce((a, p) => a + p.value, 0) / points.length
  let num = 0
  let den = 0
  points.forEach((p, i) => {
    num += (xs[i]! - mx) * (p.value - my)
    den += (xs[i]! - mx) ** 2
  })
  return den === 0 ? null : num / den
}

/**
 * How far along the way from `start` to `target` you are (0–1, clamped), and roughly how many
 * weeks are left at the current weekly trend (null when the trend points away or is flat).
 */
export function towardTarget(start: number, current: number, target: number, trendPerWeek: number | null) {
  const total = target - start
  const done = current - start
  const pct = total === 0 ? 1 : Math.max(0, Math.min(1, done / total))
  const left = target - current
  const weeks = trendPerWeek && Math.sign(trendPerWeek) === Math.sign(left) && Math.abs(trendPerWeek) > 0.01 ? Math.ceil(left / trendPerWeek) : null
  return { pct, weeksLeft: Math.abs(left) < 0.1 ? 0 : weeks }
}
