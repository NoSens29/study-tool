import { useState } from 'react'
import { localDate } from '../progress/dates'
import { useApp } from './AppContext'
import { Flame } from './Flame'
import { LevelHelper } from './LevelHelper'
import { Records } from './Records'
import { t } from './strings'

const monthName = (y: number, m: number) => new Date(y, m, 1).toLocaleDateString('es', { month: 'long' })

export function Calendar() {
  const { summary, go } = useApp()
  const today = new Date()
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const [showLevels, setShowLevels] = useState(false)

  const studied = new Set(summary.studyDates)
  const todayStr = localDate(today)
  const isCurrentMonth = view.y === today.getFullYear() && view.m === today.getMonth()

  // Weeks start on Monday.
  const lead = (new Date(view.y, view.m, 1).getDay() + 6) % 7
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate()
  const cells: Array<number | null> = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))

  const move = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1)
    setView({ y: d.getFullYear(), m: d.getMonth() })
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{t.calendar.title}</h1>
      </header>

      <div className="level-header">
        <Flame color={summary.level.color} off={summary.streak === 0} size={28} />
        <span className="level-line">
          {summary.level.name} · {t.days(summary.streak)}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.calendar.showLevels}
          aria-expanded={showLevels}
          onClick={() => setShowLevels((v) => !v)}
        >
          ?
        </button>
      </div>
      {showLevels && <LevelHelper streak={summary.streak} best={summary.maxStreak} />}

      <div className="month-nav">
        <button type="button" className="icon-btn" aria-label={t.calendar.prevMonth} onClick={() => move(-1)}>
          ‹
        </button>
        <h2>{new Date(view.y, view.m, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" className="icon-btn" aria-label={t.calendar.nextMonth} disabled={isCurrentMonth} onClick={() => move(1)}>
          ›
        </button>
      </div>

      <div role="grid" className="month-grid">
        <div role="row" className="week">
          {t.calendar.weekdays.map((d) => (
            <div key={d} role="columnheader" className="weekday">
              {d}
            </div>
          ))}
        </div>
        {weeks.map((week, w) => (
          <div role="row" className="week" key={w}>
            {week.map((day, i) => {
              if (day === null) return <div key={i} role="gridcell" aria-hidden="true" className="day empty" />
              const date = localDate(new Date(view.y, view.m, day))
              const did = studied.has(date)
              const label =
                `${day} de ${monthName(view.y, view.m)} de ${view.y}` +
                (date === todayStr ? t.calendar.today : '') +
                (did ? t.calendar.studied : '')
              return (
                <div
                  key={i}
                  role="gridcell"
                  aria-label={label}
                  className={`day${did ? ' studied' : ''}${date === todayStr ? ' today' : ''}`}
                >
                  {day}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <Records summary={summary} />
    </main>
  )
}
