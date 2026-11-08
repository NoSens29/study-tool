/** Stored voice → first Spanish voice → first voice → null. */
export function pickVoice(voices: SpeechSynthesisVoice[], preferredURI: string | null): SpeechSynthesisVoice | null {
  const preferred = preferredURI ? voices.find((v) => v.voiceURI === preferredURI) : undefined
  const spanish = voices.find((v) => /^es([-_]|$)/i.test(v.lang))
  return preferred ?? spanish ?? voices[0] ?? null
}

/**
 * Reports the device's voices whenever some are available, now and later:
 * browsers often load them after the page does, sometimes seconds later.
 * Returns a function that stops listening.
 */
export function watchVoices(synth: SpeechSynthesis, onVoices: (voices: SpeechSynthesisVoice[]) => void): () => void {
  const report = () => {
    const voices = synth.getVoices()
    if (voices.length > 0) onVoices(voices)
  }
  report()
  synth.addEventListener('voiceschanged', report)
  return () => synth.removeEventListener('voiceschanged', report)
}
