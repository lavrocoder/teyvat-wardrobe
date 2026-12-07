import { expect, it, vi } from 'vitest'
import { newId } from '../src/domain/id'

it('создаёт разные ID в браузере без randomUUID при доступе по локальному IP', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  try {
    const first = newId()
    expect(first).toMatch(/^[a-f0-9]{32}$/)
    expect(newId()).not.toBe(first)
  } finally {
    vi.unstubAllGlobals()
  }
})
