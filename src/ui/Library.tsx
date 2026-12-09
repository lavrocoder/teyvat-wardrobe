import { useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Crown,
  Diamond,
  Feather,
  Flower2,
  Hourglass,
  Layers3,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sword,
  Wine,
} from 'lucide-react'
import {
  artifacts,
  catalog,
  characters,
  elements,
  matches,
  slotNames,
  slots,
  stats,
  weapons,
  weaponTypes,
  type Slot,
} from '../catalog'
import { examples } from '../domain/examples'
import {
  buildUsesItem,
  labels,
  type Build,
  type Group,
  type Wardrobe,
} from '../domain/wardrobe'
import { Picture } from './common'
import { EquipmentTooltip } from './EquipmentTooltip'

function SearchBox({
  value,
  change,
}: {
  value: string
  change: (q: string) => void
}) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        aria-label="Поиск"
        placeholder="Поиск по названию…"
        type="search"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  )
}
function Filter({
  label,
  values,
  value,
  change,
}: {
  label: string
  values: string[]
  value: string
  change: (v: string) => void
}) {
  return (
    <label className="filter">
      <SlidersHorizontal size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">{label}</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}
const artifactSlotIcons = {
  flower: Flower2,
  plume: Feather,
  sands: Hourglass,
  goblet: Wine,
  circlet: Crown,
}

export function BuildCard({
  data,
  b,
  open,
}: {
  data: Wardrobe
  b: Build
  open: () => void
}) {
  const character = characters.get(b.character)!
  const weapon = data.weapons.find((entry) => entry.id === b.weapon)
  const weaponInfo = weapon && weapons.get(weapon.key)
  return (
    <button
      className="build-card"
      onClick={open}
      data-element={character.element}
    >
      <span className="card-art">
        {character.friendshipBackground && (
          <Picture
            className="friendship-background"
            icon={character.friendshipBackground}
          />
        )}
        <Picture className="build-portrait" icon={character.icon} />
        <span className="open-card" aria-hidden="true">
          <ArrowUpRight size={17} />
        </span>
        <span className="card-profile">
          <span className="card-char">{character.name}</span>
          <span className="card-build-name" title={b.name}>
            {b.name}
          </span>
          <span
            className="card-stars"
            aria-label={'Редкость: ' + character.rarity}
          >
            {'★'.repeat(character.rarity)}
          </span>
        </span>
      </span>
      <span className="slot-strip">
        <span
          className="gear-slot"
          data-rarity={weaponInfo?.rarity}
          title={weapon ? undefined : 'Оружие · пусто'}
        >
          {weaponInfo && weapon ? (
            <EquipmentTooltip item={weapon}>
              <Picture icon={weaponInfo.icon} alt={weaponInfo.name} />
              {weapon.level !== null && (
                <span className="gear-level">{weapon.level}</span>
              )}
              {weapon.refinement !== null && (
                <span className="gear-rank">R{weapon.refinement}</span>
              )}
            </EquipmentTooltip>
          ) : (
            <Sword size={20} aria-hidden="true" />
          )}
        </span>
        {slots.map((slot) => {
          const item = data.artifacts.find(
            (entry) => entry.id === b.artifacts[slot],
          )
          const piece = item && artifacts.get(item.key)
          const SlotIcon = artifactSlotIcons[slot]
          return (
            <span
              key={slot}
              className="gear-slot"
              data-rarity={item?.rarity ?? undefined}
              title={item ? undefined : slotNames[slot] + ' · пусто'}
            >
              {piece && item ? (
                <EquipmentTooltip item={item}>
                  <Picture icon={piece.icon} alt={piece.name} />
                  {item.level !== null && (
                    <span className="gear-level">+{item.level}</span>
                  )}
                </EquipmentTooltip>
              ) : (
                <SlotIcon size={20} aria-hidden="true" />
              )}
            </span>
          )
        })}
      </span>
    </button>
  )
}
export function BuildLibrary({
  data,
  scope,
  tab,
  setTab,
  edit,
  sample,
  create,
  editEquipment,
}: {
  data: Wardrobe
  scope?: { group: Exclude<Group, 'builds'>; id: string; name: string }
  tab: 'mine' | 'examples'
  setTab: (t: 'mine' | 'examples') => void
  edit: (id: string) => void
  sample: (i: number) => void
  create?: () => void
  editEquipment?: () => void
}) {
  const [query, setQuery] = useState('')
  const [element, setElement] = useState('')
  const cards =
    tab === 'mine' || scope
      ? data.builds
          .filter((b) => !scope || buildUsesItem(b, scope.group, scope.id))
          .map((b) => ({ data, b, open: () => edit(b.id) }))
      : examples.map((d, i) => ({
          data: d,
          b: d.builds[0],
          open: () => sample(i),
        }))
  const filtered = cards.filter((entry) => {
    const c = characters.get(entry.b.character)!
    return (
      (!element || c.element === element) &&
      matches(
        query,
        c.name,
        entry.b.name,
        ...entry.data.weapons
          .filter((w) => w.id === entry.b.weapon)
          .map((w) => weapons.get(w.key)!.name),
        ...entry.data.artifacts
          .filter((a) => Object.values(entry.b.artifacts).includes(a.id))
          .map((a) => artifacts.get(a.key)!.set),
      )
    )
  })
  return (
    <section className="library build-library">
      <div className="section-head">
        <h2>{scope ? 'Сборки · ' + scope.name : 'Библиотека сборок'}</h2>
        {!scope && (
          <div className="switch" aria-label="Источник сборок">
            <button
              aria-pressed={tab === 'mine'}
              onClick={() => setTab('mine')}
            >
              Мои сборки <span>{data.builds.length}</span>
            </button>
            <button
              aria-pressed={tab === 'examples'}
              onClick={() => setTab('examples')}
            >
              Примеры
            </button>
          </div>
        )}
      </div>
      <div className="toolbar" role="group" aria-label="Инструменты сборок">
        <SearchBox value={query} change={setQuery} />
        {scope?.group !== 'characters' && (
          <Filter
            label="Все стихии"
            values={elements}
            value={element}
            change={setElement}
          />
        )}
        {create && (
          <button className="gold" onClick={create}>
            <Plus size={18} />
            Новая сборка
          </button>
        )}
      </div>
      {editEquipment && (
        <button className="new-build" onClick={editEquipment}>
          <Pencil size={16} />
          {scope?.group === 'weapons'
            ? 'Редактировать оружие'
            : 'Редактировать артефакт'}
        </button>
      )}
      <div className="cards">
        {filtered.map((x) => (
          <BuildCard key={x.b.id} {...x} />
        ))}
      </div>
      {!filtered.length && (
        <div className="empty">
          <Layers3 />
          <h3>
            {cards.length
              ? 'Совпадений нет'
              : scope?.group === 'characters'
                ? 'У персонажа пока нет сборок'
                : scope
                  ? 'Предмет пока не используется в сборках'
                  : 'Здесь появятся ваши сборки'}
          </h3>
          {cards.length > 0 && (
            <button
              onClick={() => {
                setQuery('')
                setElement('')
              }}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
    </section>
  )
}
const buildPlural = new Intl.PluralRules('ru')
const buildNouns = { one: 'сборка', few: 'сборки', many: 'сборок' }

export function Collection({
  group,
  data,
  edit,
  create,
}: {
  group: Exclude<Group, 'builds'>
  data: Wardrobe
  edit: (id: string) => void
  create: () => void
}) {
  const [query, setQuery] = useState('')
  const [first, setFirst] = useState(''),
    [second, setSecond] = useState(''),
    [stat, setStat] = useState('')
  const entries = data[group].map((row) => {
    const count = data.builds.filter((build) =>
      buildUsesItem(build, group, row.id),
    ).length
    const plural = buildPlural.select(count)
    const noun =
      plural === 'one' || plural === 'few'
        ? buildNouns[plural]
        : buildNouns.many
    const buildCount = count + ' ' + noun
    if (!('key' in row)) {
      const c = characters.get(row.id)!
      return {
        id: row.id,
        name: c.name,
        icon: c.icon,
        detail: c.element + ' · ' + c.type,
        buildCount,
        level: null,
        first: c.element,
        second: c.type,
        stat: '',
        rank: '',
      }
    }
    if ('refinement' in row) {
      const w = weapons.get(row.key)!
      return {
        id: row.id,
        equipment: row,
        buildCount,
        name: w.name,
        icon: w.icon,
        weaponRarity: w.rarity,
        detail: w.type,
        level: row.level,
        first: w.type,
        second: String(w.rarity) + ' ★',
        stat: '',
        rank: row.refinement === null ? '' : 'R' + row.refinement,
      }
    }
    const a = artifacts.get(row.key)!
    return {
      id: row.id,
      equipment: row,
      buildCount,
      name: a.name,
      icon: a.icon,
      detail: a.set + ' · ' + slotNames[a.slot as Slot],
      level: row.level,
      first: a.set,
      second: slotNames[a.slot as Slot],
      stat: row.main?.name ?? '',
      rank: row.rarity ? row.rarity + ' ★' : '',
    }
  })
  const filtered = entries.filter(
    (x) =>
      (!first || x.first === first) &&
      (!second || x.second === second) &&
      (!stat || x.stat === stat) &&
      matches(query, x.name, x.detail, x.stat),
  )
  const f1 =
    group === 'characters'
      ? elements
      : group === 'weapons'
        ? weaponTypes
        : [...new Set(catalog.artifacts.map((a) => a.set))].sort()
  const f2 =
    group === 'characters'
      ? weaponTypes
      : group === 'weapons'
        ? ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★']
        : Object.values(slotNames)
  return (
    <section className="library">
      <div className="toolbar">
        <SearchBox value={query} change={setQuery} />
        <Filter
          label={
            group === 'characters'
              ? 'Все стихии'
              : group === 'weapons'
                ? 'Все типы'
                : 'Все наборы'
          }
          values={f1}
          value={first}
          change={setFirst}
        />
        <Filter
          label={
            group === 'characters'
              ? 'Все типы оружия'
              : group === 'weapons'
                ? 'Любая редкость'
                : 'Все слоты'
          }
          values={f2}
          value={second}
          change={setSecond}
        />
        {group === 'artifacts' && (
          <Filter
            label="Все характеристики"
            values={[
              ...new Set([
                ...stats,
                ...entries.map((e) => e.stat).filter(Boolean),
              ]),
            ]}
            value={stat}
            change={setStat}
          />
        )}
      </div>
      <div className="items">
        {filtered.map((x) => (
          <button key={x.id} onClick={() => edit(x.id)}>
            {'equipment' in x && x.equipment ? (
              <EquipmentTooltip item={x.equipment}>
                {x.weaponRarity === undefined ? (
                  <Picture icon={x.icon} />
                ) : (
                  <span
                    className="collection-weapon-icon"
                    data-rarity={x.weaponRarity}
                  >
                    <Picture icon={x.icon} />
                  </span>
                )}
              </EquipmentTooltip>
            ) : (
              <Picture icon={x.icon} />
            )}
            <span>
              <b>{x.name}</b>
              <small>
                {x.detail} · {x.buildCount}
              </small>
              <small>
                {[x.level !== null ? 'Ур. ' + x.level : '', x.rank, x.stat]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty">
          <Diamond />
          <h3>
            {entries.length
              ? 'Совпадений нет'
              : 'В разделе «' + labels[group] + '» пока пусто'}
          </h3>
          <button
            onClick={() => {
              if (!entries.length) create()
              else {
                setQuery('')
                setFirst('')
                setSecond('')
                setStat('')
              }
            }}
          >
            {entries.length ? 'Сбросить фильтры' : 'Добавить в коллекцию'}
          </button>
        </div>
      )}
    </section>
  )
}
