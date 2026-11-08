export interface Level {
  id: string
  name: string
  minDays: number
  color: string
  secret: boolean
}

const FIXED: Level[] = [
  { id: 'off', name: 'Sin racha', minDays: 0, color: '#9ca3af', secret: false },
  { id: 'simple', name: 'Simple', minDays: 1, color: '#f97316', secret: false },
  { id: 'copper', name: 'Cobre', minDays: 5, color: '#b87333', secret: false },
  { id: 'silver', name: 'Plata', minDays: 10, color: '#a8a9ad', secret: false },
  { id: 'gold', name: 'Oro', minDays: 15, color: '#d4a017', secret: false },
  { id: 'platinum', name: 'Platino', minDays: 20, color: '#e5e4e2', secret: true },
  { id: 'emerald', name: 'Esmeralda', minDays: 25, color: '#10b981', secret: true },
  { id: 'diamond', name: 'Diamante', minDays: 30, color: '#67e8f9', secret: true },
  { id: 'ruby', name: 'Rubí', minDays: 35, color: '#e11d48', secret: true },
  { id: 'cosmic', name: 'Cósmico', minDays: 40, color: '#8b5cf6', secret: true },
]
const PUBLIC_COUNT = 5
const LEGEND_START = 45
const STEP = 5

function roman(n: number): string {
  const table: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ]
  let out = ''
  for (const [value, symbol] of table) {
    while (n >= value) {
      out += symbol
      n -= value
    }
  }
  return out
}

function levelAt(index: number): Level {
  if (index < FIXED.length) return FIXED[index]
  const n = index - FIXED.length + 1
  return {
    id: `legend-${n}`,
    name: `Leyenda ${roman(n)}`,
    minDays: LEGEND_START + STEP * (n - 1),
    color: '#f59e0b',
    secret: true,
  }
}

function indexFor(days: number): number {
  const d = Math.max(0, Math.floor(days))
  if (d >= LEGEND_START) return FIXED.length + Math.floor((d - LEGEND_START) / STEP)
  let idx = 0
  while (idx + 1 < FIXED.length && FIXED[idx + 1].minDays <= d) idx++
  return idx
}

export function levelFor(days: number): Level {
  return levelAt(indexFor(days))
}

export function nextLevel(days: number): Level {
  return levelAt(indexFor(days) + 1)
}

export function daysToNextLevel(days: number): number {
  return nextLevel(days).minDays - Math.max(0, Math.floor(days))
}

/**
 * Levels for the "?" helper: every public level, every secret level already
 * reached, and the next unreached secret level as a hidden entry (shown as 🔒 ???).
 */
export function helperLevels(days: number): Array<Level & { hidden: boolean }> {
  const idx = indexFor(days)
  const lastSecret = Math.max(PUBLIC_COUNT, idx + 1)
  const out: Array<Level & { hidden: boolean }> = []
  for (let i = 0; i <= lastSecret; i++) {
    const level = levelAt(i)
    out.push({ ...level, hidden: level.secret && i > idx })
  }
  return out
}
