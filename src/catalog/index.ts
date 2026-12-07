import data from './game.json'

export const slots = ['flower', 'plume', 'sands', 'goblet', 'circlet'] as const
export type Slot = (typeof slots)[number]
export const slotNames: Record<Slot, string> = {
  flower: 'Цветок',
  plume: 'Перо',
  sands: 'Часы',
  goblet: 'Кубок',
  circlet: 'Корона',
}
export const stats = [
  'HP',
  'HP %',
  'Сила атаки',
  'Сила атаки %',
  'Защита',
  'Защита %',
  'Мастерство стихий',
  'Восстановление энергии %',
  'Шанс крит. попадания %',
  'Крит. урон %',
  'Бонус лечения %',
  ...[
    'Анемо',
    'Гео',
    'Электро',
    'Дендро',
    'Гидро',
    'Пиро',
    'Крио',
    'физического',
  ].map((x) => 'Бонус ' + x + ' урона %'),
]
export const catalog = data
function index<T extends { key: string }>(entries: T[]) {
  return new Map(entries.map((entry) => [entry.key, entry]))
}
export const characters = index(data.characters)
export const weapons = index(data.weapons)
export const artifacts = index(data.artifacts)
export const elements = [
  ...new Set(data.characters.map((c) => c.element)),
].sort()
export const weaponTypes = [...new Set(data.weapons.map((w) => w.type))].sort()
export const normalize = (value: string) =>
  value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
export const matches = (query: string, ...values: string[]) =>
  normalize(values.join(' ')).includes(normalize(query))
const bundled = new Set(['UI_Gacha_AvatarImg_Kazuha'])
for (const id of ['10000052', '10000087', '10000046']) {
  const character = characters.get(id)!
  bundled.add(character.icon)
  bundled.add(character.friendshipBackground)
}
for (const item of data.artifacts) {
  if (['15020', '15031', '15006'].includes(item.key.split('-')[0]))
    bundled.add(item.icon)
}
export function imageUrl(key: string) {
  return bundled.has(key)
    ? './art/' + key + '.webp'
    : 'https://enka.network/ui/' + encodeURIComponent(key) + '.png'
}
