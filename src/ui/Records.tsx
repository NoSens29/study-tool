import type { ProgressSummary } from '../session/summary'
import { t } from './strings'

export function Records({ summary }: { summary: ProgressSummary }) {
  const none = t.records.none
  const tiles: Array<[string, string]> = [
    [t.records.streak, summary.maxStreak > 0 ? t.days(summary.maxStreak) : none],
    [t.records.combo, summary.maxCombo > 0 ? `×${summary.maxCombo}` : none],
    [t.records.speed, summary.bestWpm > 0 ? `${summary.bestWpm} ${t.stats.wpm}` : none],
  ]
  return (
    <div className="records">
      {tiles.map(([label, value]) => (
        <div key={label} className="record">
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}
