import { describe, expect, it } from 'vitest'
import {
  comboLabel, pomodoroTick, remainingMs, restartBlock, skipBreak, startPomodoro, takeBreak,
} from './pomodoro'

const MIN = 60_000

describe('pomodoro', () => {
  it('starts a 20 minute study block', () => {
    const s = startPomodoro(20, 5, 0)
    expect(s).toMatchObject({ phase: 'study', chain: 1, blocksCompleted: 0, maxCombo: 0 })
    expect(remainingMs(s, 0)).toBe(20 * MIN)
    expect(remainingMs(s, 5 * MIN)).toBe(15 * MIN)
  })

  it('study ends into awaitingChoice and counts the block', () => {
    const s = pomodoroTick(startPomodoro(20, 5, 0), 20 * MIN)
    expect(s).toMatchObject({ phase: 'awaitingChoice', blocksCompleted: 1 })
    expect(remainingMs(s, 21 * MIN)).toBe(0)
  })

  it('does not end the block early', () => {
    const s = startPomodoro(20, 5, 0)
    expect(pomodoroTick(s, 20 * MIN - 1)).toBe(s)
  })

  it('works after the phone was locked for a long time and waits for the user', () => {
    const s = pomodoroTick(startPomodoro(20, 5, 0), 95 * MIN)
    expect(s.phase).toBe('awaitingChoice')
    expect(s.blocksCompleted).toBe(1)
  })

  it('skipping builds an unlimited combo and records the max', () => {
    let s = startPomodoro(20, 5, 0)
    for (let i = 1; i <= 6; i++) {
      s = pomodoroTick(s, i * 20 * MIN)
      s = skipBreak(s, i * 20 * MIN)
    }
    expect(comboLabel(s)).toBe('COMBO ×7')
    expect(s.maxCombo).toBe(7)
    expect(s.phase).toBe('study')
  })

  it('has no combo label for a single block', () => {
    expect(comboLabel(startPomodoro(20, 5, 0))).toBeNull()
  })

  it('taking a break ends the combo but keeps the record', () => {
    let s = startPomodoro(20, 5, 0)
    s = skipBreak(pomodoroTick(s, 20 * MIN), 20 * MIN)
    s = takeBreak(pomodoroTick(s, 40 * MIN), 40 * MIN)
    expect(s).toMatchObject({ phase: 'break', chain: 1, maxCombo: 2 })
    expect(comboLabel(s)).toBeNull()
  })

  it('a break ends back into a fresh study block', () => {
    let s = takeBreak(pomodoroTick(startPomodoro(20, 5, 0), 20 * MIN), 20 * MIN)
    expect(remainingMs(s, 22 * MIN)).toBe(3 * MIN)
    s = pomodoroTick(s, 25 * MIN)
    expect(s.phase).toBe('study')
    expect(remainingMs(s, 25 * MIN)).toBe(20 * MIN)
  })

  it('after a long absence during a break the next study block starts fresh', () => {
    const s = pomodoroTick(takeBreak(pomodoroTick(startPomodoro(20, 5, 0), 20 * MIN), 20 * MIN), 90 * MIN)
    expect(s.phase).toBe('study')
    expect(remainingMs(s, 90 * MIN)).toBe(20 * MIN)
  })

  it('skipBreak and takeBreak are no-ops outside awaitingChoice', () => {
    const s = startPomodoro(20, 5, 0)
    expect(skipBreak(s, 1)).toBe(s)
    expect(takeBreak(s, 1)).toBe(s)
  })
})

describe('restartBlock', () => {
  it('gives the study block its full time again and keeps blocks and combo', () => {
    const s = { ...startPomodoro(20, 5, 0), blocksCompleted: 2, chain: 3, maxCombo: 3 }
    const r = restartBlock(s, 12 * MIN)
    expect(remainingMs(r, 12 * MIN)).toBe(20 * MIN)
    expect(r).toMatchObject({ phase: 'study', blocksCompleted: 2, chain: 3, maxCombo: 3 })
  })

  it('does nothing during a break or while waiting for the choice', () => {
    const waiting = pomodoroTick(startPomodoro(20, 5, 0), 20 * MIN)
    expect(restartBlock(waiting, 21 * MIN)).toBe(waiting)
    const onBreak = takeBreak(waiting, 21 * MIN)
    expect(restartBlock(onBreak, 22 * MIN)).toBe(onBreak)
  })
})
