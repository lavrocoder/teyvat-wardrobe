import { type Slot } from './index'
import values from './artifact-main-values.json'

// Таблицы основных характеристик из libs/gi/stats/src/allStat_gen.json Genshin Optimizer.
const statKeys = {
  HP: 'hp',
  'Сила атаки': 'atk',
  'HP %': 'hp_',
  'Сила атаки %': 'atk_',
  'Защита %': 'def_',
  'Мастерство стихий': 'eleMas',
  'Восстановление энергии %': 'enerRech_',
  'Шанс крит. попадания %': 'critRate_',
  'Крит. урон %': 'critDMG_',
  'Бонус лечения %': 'heal_',
  'Бонус Анемо урона %': 'anemo_dmg_',
  'Бонус Гео урона %': 'geo_dmg_',
  'Бонус Электро урона %': 'electro_dmg_',
  'Бонус Дендро урона %': 'dendro_dmg_',
  'Бонус Гидро урона %': 'hydro_dmg_',
  'Бонус Пиро урона %': 'pyro_dmg_',
  'Бонус Крио урона %': 'cryo_dmg_',
  'Бонус физического урона %': 'physical_dmg_',
} as const

type StatName = keyof typeof statKeys
const common = [
  'HP %',
  'Сила атаки %',
  'Защита %',
  'Мастерство стихий',
] as const
export const artifactMainStats: Record<Slot, readonly StatName[]> = {
  flower: ['HP'],
  plume: ['Сила атаки'],
  sands: [...common, 'Восстановление энергии %'],
  goblet: [
    ...common,
    'Бонус Анемо урона %',
    'Бонус Гео урона %',
    'Бонус Электро урона %',
    'Бонус Дендро урона %',
    'Бонус Гидро урона %',
    'Бонус Пиро урона %',
    'Бонус Крио урона %',
    'Бонус физического урона %',
  ],
  circlet: [
    ...common,
    'Шанс крит. попадания %',
    'Крит. урон %',
    'Бонус лечения %',
  ],
}

export function artifactMainValue(
  name: StatName,
  rarity: number | null,
  level: number | null,
) {
  if (rarity === null || level === null) return null
  const row = values[String(rarity) as keyof typeof values]
  const amount = row?.[statKeys[name]]?.[level]
  if (amount === undefined) return null
  return name.endsWith(' %')
    ? Number((amount * 100).toFixed(1))
    : Math.round(amount)
}
