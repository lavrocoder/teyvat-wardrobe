import { z } from 'zod'
import { artifacts, characters, slots, weapons } from '../catalog'

z.config(z.locales.ru())
export const artifactMaxLevel = [0, 4, 4, 12, 16, 20] as const
const id = z.string().trim().min(1).max(120)
const name = z.string().trim().min(1).max(120)
const level = (min: number, max: number) =>
  z.number().int().min(min).max(max).nullable().default(null)
// Старые сохранения могут содержать два поля, которые больше не хранятся.
const characterSchema = z
  .strictObject({
    id,
    level: z.unknown().optional(),
    constellation: z.unknown().optional(),
  })
  .transform(({ id }) => ({ id }))
const weaponSchema = z.strictObject({
  id,
  key: id,
  level: level(1, 90),
  refinement: level(1, 5),
})
const stat = z.strictObject({
  name,
  value: z.number().nonnegative().nullable(),
})
const artifactSchema = z.strictObject({
  id,
  key: id,
  level: level(0, 20),
  rarity: level(1, 5),
  main: stat.nullable().default(null),
  substats: z
    .array(stat.extend({ inactive: z.boolean().optional() }))
    .max(4)
    .default([]),
})
const buildSchema = z.strictObject({
  id,
  name,
  character: id,
  weapon: id.nullable().default(null),
  artifacts: z.partialRecord(z.enum(slots), id).default({}),
})
export const fileSchema = z.strictObject({
  format: z.literal('teyvat-wardrobe'),
  version: z.literal(1),
  characters: z.array(characterSchema).default([]),
  weapons: z.array(weaponSchema).default([]),
  artifacts: z.array(artifactSchema).default([]),
  builds: z.array(buildSchema).default([]),
})
export type Wardrobe = z.infer<typeof fileSchema>
export type Character = Wardrobe['characters'][number]
export type Weapon = Wardrobe['weapons'][number]
export type Artifact = Wardrobe['artifacts'][number]
export type Build = Wardrobe['builds'][number]
export type Group = 'characters' | 'weapons' | 'artifacts' | 'builds'
export function buildUsesItem(
  build: Build,
  group: Exclude<Group, 'builds'>,
  id: string,
) {
  if (group === 'characters') return build.character === id
  if (group === 'weapons') return build.weapon === id
  return Object.values(build.artifacts).includes(id)
}
export const groups: Group[] = ['characters', 'weapons', 'artifacts', 'builds']
export const labels: Record<Group, string> = {
  characters: 'Персонажи',
  weapons: 'Оружие',
  artifacts: 'Артефакты',
  builds: 'Сборки',
}
export const empty = (): Wardrobe => ({
  format: 'teyvat-wardrobe',
  version: 1,
  characters: [],
  weapons: [],
  artifacts: [],
  builds: [],
})

export function validate(data: Wardrobe) {
  for (const group of groups) {
    const ids = data[group].map((row) => row.id)
    if (new Set(ids).size !== ids.length)
      throw Error(labels[group] + ': повторяется ID')
  }
  for (const c of data.characters)
    if (!characters.has(c.id)) throw Error('Неизвестный персонаж: ' + c.id)
  for (const w of data.weapons)
    if (!weapons.has(w.key)) throw Error('Неизвестное оружие: ' + w.key)
  for (const a of data.artifacts) {
    const info = artifacts.get(a.key)
    if (!info) throw Error('Неизвестный артефакт: ' + a.key)
    if (a.rarity !== null && !info.rarities.includes(a.rarity))
      throw Error(info.name + ': неверная редкость')
    if (
      a.rarity !== null &&
      a.level !== null &&
      a.level > artifactMaxLevel[a.rarity]
    )
      throw Error(info.name + ': уровень слишком высокий для этой редкости')
    const names = [a.main, ...a.substats]
      .filter((x) => x !== null)
      .map((x) => x.name)
    if (new Set(names).size !== names.length)
      throw Error(info.name + ': характеристики повторяются')
  }
  const owned = new Set(data.characters.map((c) => c.id))
  const weaponMap = new Map(
    data.weapons.map((w) => [w.id, weapons.get(w.key)!]),
  )
  const artifactMap = new Map(
    data.artifacts.map((a) => [a.id, artifacts.get(a.key)!]),
  )
  for (const b of data.builds) {
    if (!owned.has(b.character))
      throw Error(b.name + ': персонаж отсутствует в коллекции')
    if (
      b.weapon &&
      weaponMap.get(b.weapon)?.type !== characters.get(b.character)!.type
    )
      throw Error(b.name + ': оружие отсутствует или не подходит персонажу')
    for (const [slot, item] of Object.entries(b.artifacts)) {
      if (artifactMap.get(item)?.slot !== slot)
        throw Error(b.name + ': артефакт отсутствует или указан в другом слоте')
    }
  }
  return data
}
export function parseFile(input: unknown): Wardrobe {
  const result = fileSchema.safeParse(input)
  if (result.success) return result.data
  throw Error(
    result.error.issues
      .map((i) => i.path.join('.') + ': ' + i.message)
      .slice(0, 4)
      .join('\n'),
  )
}
export interface Change {
  group: Group
  id: string
  title: string
  status: 'Добавление' | 'Обновление' | 'Без изменений'
}
function title(row: Character | Build | Artifact | Weapon) {
  if ('name' in row) return row.name
  if (!('key' in row)) return characters.get(row.id)?.name
  return itemText(row)
}
export function previewImport(base: Wardrobe, raw: unknown) {
  const patch = parseFile(raw)
  const next = structuredClone(base)
  const changes: Change[] = []
  function merge<K extends Group>(group: K) {
    const existing = new Map<string, number>(
      next[group].map((x, i) => [x.id, i]),
    )
    const seen = new Set<string>()
    for (const row of patch[group]) {
      if (seen.has(row.id))
        throw Error(labels[group] + ': повторяется ID ' + row.id)
      seen.add(row.id)
      const idx = existing.get(row.id)
      const rows: Array<Wardrobe[K][number]> = next[group]
      const status =
        idx === undefined
          ? 'Добавление'
          : JSON.stringify(rows[idx]) === JSON.stringify(row)
            ? 'Без изменений'
            : 'Обновление'
      changes.push({
        group,
        id: row.id,
        title: title(row) || row.id,
        status,
      })
      if (idx === undefined) rows.push(row)
      else rows[idx] = row
    }
  }
  groups.forEach(merge)
  return { next: validate(next), changes }
}
export function itemText(item: Weapon | Artifact) {
  const info =
    'refinement' in item ? weapons.get(item.key) : artifacts.get(item.key)
  const bits = [info?.name ?? item.key]
  if (item.level !== null) bits.push('Ур. ' + item.level)
  if ('refinement' in item && item.refinement !== null)
    bits.push('R' + item.refinement)
  if ('main' in item && item.main)
    bits.push(
      item.main.name + (item.main.value === null ? '' : ' ' + item.main.value),
    )
  return bits.join(' · ')
}
