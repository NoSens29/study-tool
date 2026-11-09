import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_STATS } from '../domain/types'
import { FakeSynth, FakeUtterance, fakeVoice } from '../test/fakeSpeech'
import { freshRepo, renderWithApp } from '../test/renderApp'
import { GuidedReader } from './GuidedReader'

const TEXT = 'Hola mundo. Otra frase. El sistema procesa datos. El sistema almacena datos.'
const esAR = fakeVoice('Paulina', 'es-AR')
const en = fakeVoice('Alex', 'en-US')

beforeEach(() => vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function setup(opts: { voices?: SpeechSynthesisVoice[]; position?: number; wpm?: number } = {}) {
  const synth = new FakeSynth()
  synth.voices = opts.voices ?? [esAR]
  vi.stubGlobal('speechSynthesis', synth)
  const repo = freshRepo()
  await repo.saveDocument({
    id: 'd1', userId: 'local', name: 'apunte.txt', kind: 'txt', text: TEXT, emphasized: [],
    position: opts.position ?? 0, addedAt: '2026-01-01T00:00:00.000Z', lastOpenedAt: '2026-01-01T00:00:00.000Z',
  })
  if (opts.wpm) await repo.saveSettings({ ...(await repo.getSettings()), voiceRate: opts.wpm / 170 })
  renderWithApp(<GuidedReader docId="d1" />, repo, { name: 'guided', docId: 'd1' })
  return { repo, synth }
}
// Ready = voices loaded (the voice picker is showing), then hand back the play button.
const ready = async () => {
  await screen.findByRole('combobox', { name: 'Voz' })
  return screen.getByRole('button', { name: 'Reproducir' })
}
const probe = () => screen.getByTestId('screen')

describe('GuidedReader bold modes', () => {
  it('bolds repeated key words by default and switches to bionic, saving the choice', async () => {
    const { repo } = await setup()
    await ready()
    expect(screen.getAllByText('sistema', { selector: 'b' })).toHaveLength(2)
    expect(screen.queryByText('Hola', { selector: 'b' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Biónica' }))
    expect(screen.getAllByText('sist', { selector: 'b' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Biónica' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(async () => expect((await repo.getSettings()).boldMode).toBe('bionic'))
  })

  it('shows no bold at all in "Sin negrita"', async () => {
    await setup()
    await ready()
    await userEvent.click(screen.getByRole('button', { name: 'Sin negrita' }))
    expect(document.querySelectorAll('.guided-text b')).toHaveLength(0)
  })
})

describe('GuidedReader voice', () => {
  it('speaks sentence by sentence and moves the yellow highlight with the voice', async () => {
    const { synth } = await setup()
    await userEvent.click(await ready())
    expect(synth.current?.text).toBe('Hola mundo.')
    expect(screen.getByText('Hola')).toHaveAttribute('aria-current', 'true')
    act(() => synth.start())
    // 170 wpm → one word every ~353 ms, on the app's own clock rather than the voice's events
    await waitFor(() => expect(screen.getByText('mundo.')).toHaveAttribute('aria-current', 'true'))
    expect(screen.getByText('Hola')).not.toHaveAttribute('aria-current')
  })

  it('pauses the voice', async () => {
    const { synth } = await setup()
    await userEvent.click(await ready())
    const before = synth.cancelCount
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(synth.cancelCount).toBeGreaterThan(before)
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })

  it('tapping a word while paused sets where reading starts', async () => {
    const { synth } = await setup()
    await ready()
    await userEvent.click(screen.getByText('Otra'))
    expect(synth.spoken).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(synth.current?.text).toBe('Otra frase.')
  })

  it('tapping a word while playing jumps there', async () => {
    const { synth } = await setup()
    await userEvent.click(await ready())
    await userEvent.click(screen.getByText('frase.'))
    expect(synth.current?.text).toBe('frase.')
  })

  it('starts from the saved position', async () => {
    const { synth } = await setup({ position: 2 })
    await userEvent.click(await ready())
    expect(synth.current?.text).toBe('Otra frase.')
  })

  it('lists Spanish voices first and saves the chosen voice and speed', async () => {
    const { repo, synth } = await setup({ voices: [en, esAR] })
    await ready()
    const select = screen.getByRole('combobox', { name: 'Voz' })
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toEqual(['Paulina (es-AR)', 'Alex (en-US)'])

    await userEvent.selectOptions(select, 'Alex')
    await waitFor(async () => expect((await repo.getSettings()).voiceURI).toBe('Alex'))

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }))
    await userEvent.click(screen.getByRole('button', { name: '+ 25 ppm' }))
    await waitFor(async () => expect((await repo.getSettings()).voiceRate).toBeCloseTo(195 / 170))
    await waitFor(() => expect(synth.current?.rate).toBeCloseTo(195 / 170))
  })

  it('says so and disables play when the device has no voices', async () => {
    await setup({ voices: [] })
    expect(
      await screen.findByText('Tu navegador no tiene voces disponibles. Probá con Chrome o Safari.', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
  })
})

describe('GuidedReader session', () => {
  it('saves a guided session on Finish without touching the wpm stats', async () => {
    const { repo } = await setup()
    await userEvent.click(await ready())
    await userEvent.click(screen.getByRole('button', { name: 'Detener' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Bien' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Listo' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    const [session] = await repo.listSessions()
    expect(session).toMatchObject({ tool: 'guided', startWpm: null, endWpm: null, memory: 'good', reachedEnd: false, voiceRate: 1 })
    expect(await repo.getStats()).toEqual({ ...DEFAULT_STATS('local'), currentVoiceRate: 1, bestVoiceRate: 1 })
  })

  it('asks how much you remember when the voice finishes the text', async () => {
    const { repo, synth } = await setup()
    await userEvent.click(await ready())
    for (let i = 0; i < 4; i++) act(() => synth.end())
    expect(await screen.findByRole('dialog', { name: '¿Cuánto recordás?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Seguir leyendo' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Regular' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Listo' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    expect((await repo.listSessions())[0]).toMatchObject({ reachedEnd: true, memory: 'regular' })
    expect((await repo.getDocument('d1'))!.position).toBe(0)
  })

  it('stops the voice when the pomodoro block ends', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const { synth } = await setup()
    await userEvent.setup({ delay: null }).click(await ready())
    const before = synth.cancelCount
    await act(async () => {
      vi.advanceTimersByTime(20 * 60 * 1000)
    })
    expect(await screen.findByRole('button', { name: /Tomar descanso/ })).toBeInTheDocument()
    expect(synth.cancelCount).toBeGreaterThan(before)
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
  })

  it('says so when the text no longer exists', async () => {
    vi.stubGlobal('speechSynthesis', new FakeSynth())
    renderWithApp(<GuidedReader docId="nope" />)
    expect(await screen.findByText('No encontré ese texto.')).toBeInTheDocument()
  })
})

describe('GuidedReader help', () => {
  it('"?" opens and closes an explanation of the voice, the speed and the line mode', async () => {
    await setup()
    await ready()
    const help = screen.getByRole('button', { name: 'Cómo funciona' })
    expect(help).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name: 'Cómo funciona' })).not.toBeInTheDocument()
    await userEvent.click(help)
    expect(help).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('region', { name: 'Cómo funciona' })
    expect(panel).toHaveTextContent(/voz lee/i)
    expect(panel).toHaveTextContent(/25 ppm/)
    expect(panel).toHaveTextContent(/325 ppm/)
    expect(panel).toHaveTextContent(/400 ppm/)
    await userEvent.click(help)
    expect(screen.queryByRole('region', { name: 'Cómo funciona' })).not.toBeInTheDocument()
  })
})

describe('GuidedReader timer reset, stop result and speed', () => {
  it('shows the voice speed together with its approximate words per minute', async () => {
    await setup()
    await ready()
    expect(screen.getByRole('spinbutton', { name: 'Palabras por minuto de la voz' })).toHaveValue(170)
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('keeps the speed controls in the sticky bar so they never leave the screen', async () => {
    await setup()
    await ready()
    const sticky = document.querySelector('.sticky-controls') as HTMLElement
    expect(sticky.contains(screen.getByRole('spinbutton', { name: /Palabras por minuto/ }))).toBe(true)
    expect(sticky.contains(screen.getByRole('button', { name: '+ 25 ppm' }))).toBe(true)
    expect(sticky.contains(screen.getByRole('button', { name: '− 25 ppm' }))).toBe(true)
    expect(sticky.contains(screen.getByRole('combobox', { name: 'Voz' }))).toBe(false)
  })

  it('"+ 25 ppm" and "− 25 ppm" step the speed and the box follows', async () => {
    const { repo } = await setup()
    await ready()
    const box = screen.getByRole('spinbutton', { name: 'Palabras por minuto de la voz' })
    await userEvent.click(screen.getByRole('button', { name: '+ 25 ppm' }))
    await userEvent.click(screen.getByRole('button', { name: '+ 25 ppm' }))
    expect(box).toHaveValue(220)
    await userEvent.click(screen.getByRole('button', { name: '− 25 ppm' }))
    expect(box).toHaveValue(195)
    await waitFor(async () => expect((await repo.getSettings()).voiceRate).toBeCloseTo(195 / 170))
  })

  it('typing a number sets that exact speed; nonsense is clamped when you leave the box', async () => {
    const { repo } = await setup()
    await ready()
    const box = screen.getByRole('spinbutton', { name: 'Palabras por minuto de la voz' })
    await userEvent.clear(box)
    await userEvent.type(box, '183')
    await waitFor(async () => expect((await repo.getSettings()).voiceRate).toBeCloseTo(183 / 170))
    await userEvent.clear(box)
    await userEvent.type(box, '99999')
    await userEvent.tab()
    expect(box).toHaveValue(1700)
    await waitFor(async () => expect((await repo.getSettings()).voiceRate).toBeCloseTo(10))
    await userEvent.clear(box)
    await userEvent.tab()
    expect(box).toHaveValue(1700)
  })

  it('lets the speed go well past double the normal speed', async () => {
    const { repo } = await setup()
    await ready()
    const box = screen.getByRole('spinbutton', { name: 'Palabras por minuto de la voz' })
    await userEvent.clear(box)
    await userEvent.type(box, '600')
    await userEvent.click(screen.getByRole('button', { name: '+ 25 ppm' }))
    expect(box).toHaveValue(625)
    await waitFor(async () => expect((await repo.getSettings()).voiceRate).toBeCloseTo(625 / 170))
  })

  it('disables the step buttons at the limits', async () => {
    await setup()
    await ready()
    const box = screen.getByRole('spinbutton', { name: 'Palabras por minuto de la voz' })
    await userEvent.clear(box)
    await userEvent.type(box, '1700')
    await userEvent.tab()
    expect(screen.getByRole('button', { name: '+ 25 ppm' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '− 25 ppm' })).toBeEnabled()
  })

  it('"Reiniciar reloj" gives the block its full time again', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    await setup()
    await ready()
    await act(async () => {
      vi.advanceTimersByTime(12 * 60 * 1000)
    })
    expect(screen.getByRole('timer')).toHaveTextContent('08:00')
    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Reiniciar reloj' }))
    expect(screen.getByRole('timer')).toHaveTextContent('20:00')
  })

  it('has no reset button while the block is over', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    await setup()
    await ready()
    await act(async () => {
      vi.advanceTimersByTime(20 * 60 * 1000)
    })
    expect(screen.queryByRole('button', { name: 'Reiniciar reloj' })).not.toBeInTheDocument()
  })

  it('"Detener" asks about memory, then shows how many sessions and the total time', async () => {
    const { repo } = await setup()
    await repo.addSession({
      id: 'old', userId: 'local', date: '2026-11-01', startedAt: '2026-11-01T10:00:00.000Z', endedAt: '2026-11-01T10:30:00.000Z',
      tool: 'speed', documentId: 'd0', startWpm: 200, endWpm: 220, blocksCompleted: 1, maxCombo: 0,
      reachedEnd: false, countsForStreak: true, memory: 'good',
    })
    await userEvent.click(await ready())
    await userEvent.click(screen.getByRole('button', { name: 'Detener' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Regular' }))
    const result = await screen.findByRole('dialog', { name: 'Resultado' })
    expect(result).toHaveTextContent('Sesiones: 2')
    expect(result).toHaveTextContent(/Tiempo total: 30 min/)
    expect(probe()).not.toHaveTextContent('"name":"home"')
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
  })
})

describe('GuidedReader leaving and failures', () => {
  it('"Volver" after a completed block still asks the question and saves the session', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    const { repo } = await setup()
    await ready()
    await act(async () => {
      vi.advanceTimersByTime(20 * 60 * 1000)
    })
    await userEvent.setup({ delay: null }).click(await screen.findByRole('button', { name: /Volver/ }))
    await userEvent.setup({ delay: null }).click(await screen.findByRole('button', { name: 'Bien' }))
    await userEvent.setup({ delay: null }).click(await screen.findByRole('button', { name: 'Listo' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    expect((await repo.listSessions())[0]).toMatchObject({ tool: 'guided', blocksCompleted: 1, countsForStreak: true })
  })

  it('picks up voices that arrive after the "no voices" message was shown', async () => {
    const { synth } = await setup({ voices: [] })
    await screen.findByText('Tu navegador no tiene voces disponibles. Probá con Chrome o Safari.', {}, { timeout: 3000 })
    act(() => synth.fireVoicesChanged([esAR]))
    expect(await screen.findByRole('combobox', { name: 'Voz' })).toBeInTheDocument()
    expect(screen.queryByText('Tu navegador no tiene voces disponibles. Probá con Chrome o Safari.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
  })

  it('goes back to "Reproducir" when the speech engine fails instead of pretending to play', async () => {
    const { synth } = await setup()
    await userEvent.click(await ready())
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    act(() => synth.error())
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })
})

describe('GuidedReader following the voice on screen', () => {
  const rect = (top: number) => ({ top, bottom: top + 30, left: 0, right: 0, width: 0, height: 30, x: 0, y: top, toJSON: () => ({}) })

  it('scrolls only when the spoken word leaves the comfortable area', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    let top = window.innerHeight * 0.3
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => rect(top) as DOMRect)
    const { synth } = await setup()
    await userEvent.click(await ready())
    scroll.mockClear()
    act(() => {
      synth.start()
      synth.boundary(5) // "mundo", still well inside the screen
    })
    expect(scroll).not.toHaveBeenCalled()
    top = window.innerHeight * 0.9 // now hidden behind the controls
    act(() => synth.boundary(0, synth.current)) // no-op repeat, same word
    act(() => {
      synth.end()
      synth.start()
    })
    expect(scroll).toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})

describe('GuidedReader silent line pacer', () => {
  // jsdom has no layout, so give each word a line: 12 words in 5 lines.
  const LINES = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4]
  const lit = () => [...document.querySelectorAll('.word.line-hl')].map((el) => el.textContent)
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
      configurable: true,
      get(this: HTMLElement) {
        return LINES[[...document.querySelectorAll('.word')].indexOf(this)] * 40
      },
    })
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
  })
  afterEach(() => {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetTop
  })
  const run = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
  const user = () => userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })

  it('below 325 wpm it speaks and highlights a single word, no lines', async () => {
    const { synth } = await setup({ wpm: 320 })
    await user().click(await ready())
    expect(synth.spoken).toHaveLength(1)
    expect(lit()).toEqual([])
  })

  it('at 325 wpm the voice stays off and the whole current line is highlighted', async () => {
    const { synth } = await setup({ wpm: 325 })
    await user().click(await ready())
    expect(synth.spoken).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(lit()).toEqual(['Hola', 'mundo.'])
    await run(400) // 60000/325 = 185 ms a word: "Otra" is the 3rd word
    expect(lit()).toEqual(['Otra', 'frase.'])
    expect(synth.spoken).toHaveLength(0)
  })

  it('at 400 wpm two lines are highlighted and the window slides a line at a time', async () => {
    await setup({ wpm: 400 })
    await user().click(await ready())
    expect(lit()).toEqual(['Hola', 'mundo.', 'Otra', 'frase.'])
    await run(350) // 150 ms a word → word 2 ("Otra") is now current: lines 1 and 2
    expect(lit()).toEqual(['Otra', 'frase.', 'El', 'sistema', 'procesa'])
  })

  it('works without any voice installed', async () => {
    await setup({ voices: [], wpm: 500 })
    await screen.findByRole('spinbutton', { name: /Palabras por minuto/ }, { timeout: 3000 })
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await run(300) // 120 ms a word at 500 wpm
    expect(screen.getByText('Otra')).toHaveAttribute('aria-current', 'true')
  })

  it('pause stops the pacer where it is', async () => {
    await setup({ wpm: 400 })
    await user().click(await ready())
    await run(300)
    await user().click(screen.getByRole('button', { name: 'Pausar' }))
    const at = lit()
    await run(5000)
    expect(lit()).toEqual(at)
  })

  it('crossing 325 while playing silences the voice and the pacer takes over from the same word', async () => {
    const { synth } = await setup({ wpm: 300 })
    await user().click(await ready())
    const cancels = synth.cancelCount
    const box = screen.getByRole('spinbutton', { name: /Palabras por minuto/ })
    await user().clear(box)
    await user().type(box, '400')
    await act(async () => void (await new Promise((r) => setTimeout(r, 200)))) // let the saved speed come back (waitFor can't poll with a faked setInterval)
    expect(synth.cancelCount).toBeGreaterThan(cancels)
    const spoken = synth.spoken.length
    await run(2000)
    expect(synth.spoken).toHaveLength(spoken)
    expect(lit().length).toBeGreaterThan(0)
  })

  it('reaching the end of the text asks the memory question', async () => {
    await setup({ wpm: 1000 })
    await user().click(await ready())
    await run(2000)
    expect(await screen.findByRole('dialog', { name: '¿Cuánto recordás?' })).toBeInTheDocument()
  })
})
