import { PACER } from '../reader/pacer'
import { VOICE_WPM } from '../tts/rate'
import { t } from './strings'

export function GuidedHelp() {
  const items: Array<[string, string]> = [
    [t.help.voiceTitle, t.help.voice],
    [t.help.speedTitle, t.help.speed(VOICE_WPM.step)],
    [t.help.linesTitle, t.help.lines(PACER.silentFrom, PACER.twoLinesFrom)],
    [t.help.clockTitle, t.help.clock],
  ]
  return (
    <section className="level-helper" aria-label={t.help.open}>
      {items.map(([title, body]) => (
        <p key={title}>
          <strong>{title}.</strong> {body}
        </p>
      ))}
    </section>
  )
}
