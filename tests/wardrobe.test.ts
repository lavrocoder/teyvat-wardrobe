import { describe, expect, it } from 'vitest'
import { artifacts, characters, matches, slots, weapons } from '../src/catalog'
import { copyExample, examples } from '../src/domain/examples'
import {
  empty,
  parseFile,
  previewImport,
  validate,
} from '../src/domain/wardrobe'

describe('Коллекция и обмен', () => {
  it('проверяет все примеры и ссылки из справочника', () => {
    for (const data of examples) {
      expect(validate(parseFile(data))).toEqual(data)
      const build = data.builds[0]
      expect(characters.has(build.character)).toBe(true)
      expect(weapons.has(data.weapons[0].key)).toBe(true)
      expect(data.artifacts.map((a) => artifacts.get(a.key)?.slot)).toEqual(
        slots,
      )
    }
  })
  it('сохраняет полный экспорт и не дублирует данные при повторном импорте', () => {
    const data = examples[0]
    const first = previewImport(empty(), JSON.parse(JSON.stringify(data)))
    expect(first.next).toEqual(data)
    expect(first.changes.every((c) => c.status === 'Добавление')).toBe(true)
    const second = previewImport(first.next, data)
    expect(second.next).toEqual(data)
    expect(second.changes.every((c) => c.status === 'Без изменений')).toBe(true)
  })
  it('обновляет один экземпляр по ID и оставляет остальные записи', () => {
    const data = examples[0]
    const w = { ...data.weapons[0], level: 80 }
    const result = previewImport(data, {
      format: data.format,
      version: 1,
      weapons: [w],
    })
    expect(result.changes.map((c) => c.status)).toEqual(['Обновление'])
    expect(result.next.weapons).toEqual([w])
    expect(result.next.builds).toEqual(data.builds)
    expect(data.weapons[0].level).toBeNull()
  })
  it('сохраняет несколько сборок персонажа с общей экипировкой и пустыми слотами', () => {
    const data = structuredClone(examples[0])
    data.builds.push({ ...data.builds[0], id: 'alt', artifacts: {} })
    expect(validate(data).builds).toHaveLength(2)
  })
  it('различает два экземпляра одного оружия при копировании примера', () => {
    const data = structuredClone(examples[0])
    const { next, build } = copyExample(data, data)
    next.builds.push(build)
    expect(validate(next).characters).toHaveLength(1)
    expect(next.weapons[0].key).toBe(next.weapons[1].key)
    expect(next.weapons[0].id).not.toBe(next.weapons[1].id)
    expect(data.weapons).toHaveLength(1)
  })
  it('сохраняет неизвестные уровни и неполностью распознанные характеристики', () => {
    const file = parseFile({
      format: 'teyvat-wardrobe',
      version: 1,
      artifacts: [
        { id: 'a', key: '15020-flower', main: { name: 'HP', value: null } },
      ],
    })
    expect(validate(file).artifacts[0]).toMatchObject({
      level: null,
      rarity: null,
      main: { value: null },
      substats: [],
    })
  })
  it('отклоняет чужую версию, неизвестные поля, повторяющиеся ID и ключи', () => {
    expect(() => parseFile({ ...empty(), version: 2 })).toThrow()
    expect(() => parseFile({ ...empty(), mistake: true })).toThrow()
    const c = examples[0].characters[0]
    expect(() =>
      previewImport(empty(), { ...empty(), characters: [c, c] }),
    ).toThrow(/повторяется/)
    expect(() =>
      previewImport(empty(), { ...empty(), characters: [{ id: 'нет' }] }),
    ).toThrow(/Неизвестный/)
  })
  it('отклоняет неподходящее оружие, чужой слот и битые ссылки без изменения коллекции', () => {
    const data = examples[0]
    const build = data.builds[0]
    expect(() =>
      previewImport(data, {
        ...empty(),
        weapons: [{ ...data.weapons[0], key: '14514' }],
      }),
    ).toThrow(/оружие/)
    expect(() =>
      previewImport(data, {
        ...empty(),
        builds: [{ ...build, artifacts: { sands: build.artifacts.flower } }],
      }),
    ).toThrow(/слоте/)
    expect(() =>
      previewImport(data, {
        ...empty(),
        builds: [{ ...build, character: 'unknown' }],
      }),
    ).toThrow(/персонаж/)
    expect(validate(data)).toEqual(examples[0])
  })
  it('проверяет редкость и уровень артефакта', () => {
    const a = examples[0].artifacts[0]
    expect(() =>
      previewImport(empty(), { ...empty(), artifacts: [{ ...a, rarity: 1 }] }),
    ).toThrow(/редкость/)
    expect(() =>
      previewImport(empty(), {
        ...empty(),
        artifacts: [{ ...a, rarity: 4, level: 20 }],
      }),
    ).toThrow(/уровень/)
  })
  it('находит русские названия с учётом ё и регистра', () => {
    expect(matches('  НЕВИЛЛЕТ ', 'Нёвиллет')).toBe(true)
  })
})
