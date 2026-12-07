import db from 'genshin-db'
import { mkdirSync, writeFileSync } from 'node:fs'

const language = { resultLanguage: 'Russian' }
const list = (kind) =>
  db[kind]('names', {
    matchCategories: true,
    verboseCategories: true,
    ...language,
  })

// Английские названия карт содержат имя владельца, русские названия - только подпись.
const englishList = { matchCategories: true, verboseCategories: true }
const friendshipCards = db
  .namecards('names', englishList)
  .filter((card) => card.source.some((source) => /friendship/i.test(source)))
const characterCards = new Map()
for (const character of db.characters('names', englishList)) {
  const icon = character.images?.filename_icon?.replace(
    'UI_AvatarIcon_',
    'UI_NameCardIcon_',
  )
  const card = friendshipCards.find(
    (card) =>
      card.name.split(':')[0] === character.name ||
      (icon && card.images?.filename_icon === icon),
  )
  if (card) characterCards.set(character.id, card.images)
}
const characters = list('characters').map((c) => ({
  key: String(c.id),
  name: c.name,
  element: c.elementText || 'Переменная',
  type: c.weaponText,
  rarity: c.rarity,
  icon:
    c.images?.filename_icon ||
    characterCards
      .get(c.id)
      ?.filename_icon?.replace('UI_NameCardIcon_', 'UI_AvatarIcon_') ||
    '',
  friendshipBackground: characterCards.get(c.id)?.filename_background || '',
}))
const weapons = list('weapons').map((w) => ({
  key: String(w.id),
  name: w.name,
  type: w.weaponText,
  rarity: w.rarity,
  icon: w.images.filename_icon,
}))
const slots = ['flower', 'plume', 'sands', 'goblet', 'circlet']
const artifacts = list('artifacts').flatMap((set) =>
  slots
    .filter((slot) => set[slot])
    .map((slot) => ({
      key: set.id + '-' + slot,
      name: set[slot].name,
      set: set.name,
      slot,
      rarities: set.rarityList,
      icon: set.images['filename_' + slot],
    })),
)
for (const entries of [characters, weapons, artifacts]) {
  entries.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  if (new Set(entries.map((entry) => entry.key)).size !== entries.length) {
    throw new Error('В справочнике повторяется идентификатор')
  }
}
mkdirSync('src/catalog', { recursive: true })
writeFileSync(
  'src/catalog/game.json',
  JSON.stringify({ characters, weapons, artifacts }, null, 2) + '\n',
)
console.log(
  'Справочник обновлён. Персонажи: %d, оружие: %d, артефакты: %d',
  characters.length,
  weapons.length,
  artifacts.length,
)
