import { addDays, localDate } from '../progress/dates'
import { useApp } from './AppContext'
import { t } from './strings'

const WEEKS = 17

/** GitHub-style activity grid: one column per week (Monday first), the current week last. */
export function Heatmap() {
  const { summary, go } = useApp()
  const today = localDate(new Date())
  const sinceMonday = (new Date().getDay() + 6) % 7
  const first = addDays(today, -sinceMonday - (WEEKS - 1) * 7)

  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)).filter((date) => date <= today),
  )

  return (
    <section className="heatmap">
      <div className="heatmap-head">
        <h2>{t.heatmap.title}</h2>
        <button type="button" className="link-btn" onClick={() => go({ name: 'calendar' })}>
          {t.heatmap.openCalendar} <span aria-hidden="true">›</span>
        </button>
      </div>
      <div role="grid" aria-label={t.heatmap.label} className="heatmap-grid">
        {weeks.map((days, w) => (
          <div role="row" className="heatmap-week" key={w}>
            {days.map((date) => {
              const n = summary.sessionsByDate[date] ?? 0
              return (
                <div
                  key={date}
                  role="gridcell"
                  aria-label={n === 0 ? t.heatmap.none(date) : t.heatmap.some(date, n)}
                  className={`heat${date === today ? ' today' : ''}`}
                  data-level={Math.min(n, 4)}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="heatmap-legend" aria-hidden="true">
        <span>{t.heatmap.less}</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="heat" data-level={l} />
        ))}
        <span>{t.heatmap.more}</span>
      </div>
    </section>
  )
}
