import { slots } from '../catalog'
import { newId } from './id'
import { empty, type Wardrobe } from './wardrobe'

export function makeExample(
  character: string,
  name: string,
  weapon: string,
  set: string,
  mains: string[],
): Wardrobe {
  const data = empty()
  data.characters.push({ id: character, level: null, constellation: null })
  data.weapons.push({
    id: 'weapon-' + character,
    key: weapon,
    level: null,
    refinement: null,
  })
  const build: Wardrobe['builds'][number] = {
    id: 'build-' + character,
    name,
    character,
    weapon: data.weapons[0].id,
    artifacts: {},
  }
  slots.forEach((slot, i) => {
    const id = 'artifact-' + character + '-' + slot
    data.artifacts.push({
      id,
      key: set + '-' + slot,
      level: null,
      rarity: 5,
      main: { name: mains[i], value: null },
      substats: [],
    })
    build.artifacts[slot] = id
  })
  data.builds.push(build)
  return data
}
export const examples = [
  makeExample('10000052', 'Взрыв стихии', '13509', '15020', [
    'HP',
    'Сила атаки',
    'Восстановление энергии %',
    'Бонус Электро урона %',
    'Шанс крит. попадания %',
  ]),
  makeExample('10000087', 'Заряженная атака', '14514', '15031', [
    'HP',
    'Сила атаки',
    'HP %',
    'Бонус Гидро урона %',
    'Крит. урон %',
  ]),
  makeExample('10000046', 'Через Пар', '13501', '15006', [
    'HP',
    'Сила атаки',
    'HP %',
    'Бонус Пиро урона %',
    'Шанс крит. попадания %',
  ]),
]
export function copyExample(base: Wardrobe, example: Wardrobe) {
  const next = structuredClone(base)
  const copy = structuredClone(example)
  const build = copy.builds[0]
  build.id = newId()
  if (!next.characters.some((x) => x.id === build.character))
    next.characters.push(copy.characters[0])
  copy.weapons[0].id = newId()
  build.weapon = copy.weapons[0].id
  for (const artifact of copy.artifacts) {
    const slot = slots.find((s) => build.artifacts[s] === artifact.id)!
    artifact.id = newId()
    build.artifacts[slot] = artifact.id
  }
  next.weapons.push(...copy.weapons)
  next.artifacts.push(...copy.artifacts)
  return { next, build }
}
