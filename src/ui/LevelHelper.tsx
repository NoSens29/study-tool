import { helperLevels, levelFor, nextLevel } from '../progress/levels'
import { t } from './strings'

/**
 * Explains the streak levels. Secret levels stay "🔒 ???" until your best streak
 * reached them; once discovered they stay visible even after a reset.
 */
export function LevelHelper({ streak, best }: { streak: number; best: number }) {
  const current = levelFor(streak)
  const next = nextLevel(streak)
  const missing = next.minDays - streak
  const nextName = next.secret && next.minDays > best ? t.calendar.aSecretLevel : next.name
  return (
    <section className="level-helper">
      <ul aria-label={t.calendar.levelsList}>
        {helperLevels(best).map((level) => (
          <li key={level.id} aria-current={level.id === current.id ? 'true' : undefined}>
            {level.hidden ? (
              <span>{t.calendar.secret}</span>
            ) : (
              <>
                <strong style={{ color: level.color }}>{level.name}</strong>
                <span>{t.days(level.minDays)}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      <p>{t.calendar.toNext(missing, nextName)}</p>
    </section>
  )
}
