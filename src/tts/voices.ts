/** Stored voice → first Spanish voice → first voice → null. */
export function pickVoice(voices: SpeechSynthesisVoice[], preferredURI: string | null): SpeechSynthesisVoice | null {
  const preferred = preferredURI ? voices.find((v) => v.voiceURI === preferredURI) : undefined
  const spanish = voices.find((v) => /^es([-_]|$)/i.test(v.lang))
  return preferred ?? spanish ?? voices[0] ?? null
}

/**
 * Browsers often load voices after the page does. Resolves as soon as some are
 * available (including via 'voiceschanged'), or with [] after the timeout.
 */
export function loadVoices(synth: SpeechSynthesis, timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const initial = synth.getVoices()
    if (initial.length > 0) return resolve(initial)
    let timer: ReturnType<typeof setTimeout> | undefined
    const finish = () => {
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', onChange)
      resolve(synth.getVoices())
    }
    const onChange = () => {
      if (synth.getVoices().length > 0) finish()
    }
    synth.addEventListener('voiceschanged', onChange)
    timer = setTimeout(finish, timeoutMs)
  })
}
