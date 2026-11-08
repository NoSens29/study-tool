const pad = (n: number) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' in the device's time zone. */
export function localDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Parses 'YYYY-MM-DD' as a *local* date; new Date('YYYY-MM-DD') would parse as UTC. */
export function parseLocalDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: string, n: number): string {
  const d = parseLocalDate(date)
  d.setDate(d.getDate() + n)
  return localDate(d)
}
