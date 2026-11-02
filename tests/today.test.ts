import { expect, test } from 'bun:test'
import { serverToday } from '../src/server/profile'

test('serverToday is the local calendar day, not the UTC one', () => {
  const d = new Date(2026, 10, 2, 0, 30)
  expect(serverToday(d)).toBe('2026-11-02')
  expect(serverToday(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
})
