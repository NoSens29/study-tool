/** "30 min", "1 h", "2 h 30 min" — whole minutes, rounded down. */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}
