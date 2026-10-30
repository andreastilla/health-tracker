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
