// Test double for the browser's speech synthesis (not shipped in the app).
export class FakeUtterance {
  text: string
  rate = 1
  lang = ''
  voice: SpeechSynthesisVoice | null = null
  onstart: ((e: unknown) => void) | null = null
  onend: ((e: unknown) => void) | null = null
  onerror: ((e: unknown) => void) | null = null
  onboundary: ((e: { name: string; charIndex: number }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

export class FakeSynth {
  spoken: FakeUtterance[] = []
  cancelCount = 0
  voices: SpeechSynthesisVoice[] = []
  private listeners: Array<() => void> = []

  get current(): FakeUtterance | undefined {
    return this.spoken[this.spoken.length - 1]
  }
  speak(u: FakeUtterance) {
    this.spoken.push(u)
  }
  cancel() {
    this.cancelCount++
  }
  pause() {}
  resume() {}
  getVoices() {
    return this.voices
  }
  addEventListener(_type: 'voiceschanged', fn: () => void) {
    this.listeners.push(fn)
  }
  removeEventListener(_type: 'voiceschanged', fn: () => void) {
    this.listeners = this.listeners.filter((l) => l !== fn)
  }

  // --- helpers for tests ---
  fireVoicesChanged(voices: SpeechSynthesisVoice[]) {
    this.voices = voices
    this.listeners.forEach((l) => l())
  }
  start(u = this.current) {
    u?.onstart?.({})
  }
  boundary(charIndex: number, u = this.current) {
    u?.onboundary?.({ name: 'word', charIndex })
  }
  end(u = this.current) {
    u?.onend?.({})
  }
  error(u = this.current) {
    u?.onerror?.({ error: 'synthesis-failed' })
  }
  asSynth() {
    return this as unknown as SpeechSynthesis
  }
}

export const fakeVoice = (name: string, lang: string): SpeechSynthesisVoice =>
  ({ name, lang, voiceURI: name, default: false, localService: true }) as SpeechSynthesisVoice
