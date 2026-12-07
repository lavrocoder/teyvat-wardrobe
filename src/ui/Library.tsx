import { useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Diamond,
  Flower2,
  Layers3,
  Plus,
  Search,
  SlidersHorizontal,
  Sword,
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
  itemText,
  labels,
  type Build,
  type Group,
  type Wardrobe,
} from '../domain/wardrobe'
import { Element, Picture } from './common'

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
export function BuildCard({
  data,
  b,
  open,
}: {
  data: Wardrobe
  b: Build
  open: () => void
}) {
  const c = characters.get(b.character)!
  const w = data.weapons.find((x) => x.id === b.weapon)
  const info = w && weapons.get(w.key)
  const a = data.artifacts.find((x) =>
    Object.values(b.artifacts).includes(x.id),
  )
  const sets = new Set(
    data.artifacts
      .filter((x) => Object.values(b.artifacts).includes(x.id))
      .map((x) => artifacts.get(x.key)!.set),
  )
  return (
    <button className="build-card" onClick={open} data-element={c.element}>
      <div className="card-art">
        {c.friendshipBackground && (
          <Picture
            className="friendship-background"
            icon={c.friendshipBackground}
          />
        )}
        <Picture className="build-portrait" icon={c.icon} />
        <Element name={c.element} />
        <span className="open-card">
          <ArrowUpRight size={17} />
        </span>
      </div>
      <div className="card-body">
        <div className="card-char">{c.name}</div>
        <h3>{b.name}</h3>
        <div className="meta">
          <Sword />
          {info?.name ?? 'Без оружия'}
        </div>
        <div className="meta">
          <Flower2 />
          {a
            ? sets.size === 1
              ? artifacts.get(a.key)!.set
              : 'Наборы артефактов · ' + sets.size
            : 'Без артефактов'}
        </div>
        <div className="slot-strip">
          {slots.map((s) => {
            const owned = data.artifacts.find((x) => x.id === b.artifacts[s])
            return (
              <span
                key={s}
                title={
                  slotNames[s] + ' · ' + (owned ? itemText(owned) : 'пусто')
                }
              >
                {owned ? (
                  <Picture icon={artifacts.get(owned.key)!.icon} />
                ) : (
                  <Diamond size={12} />
                )}
              </span>
            )
          })}
        </div>
      </div>
    </button>
  )
}
export function BuildLibrary({
  data,
  tab,
  setTab,
  edit,
  sample,
  create,
}: {
  data: Wardrobe
  tab: 'mine' | 'examples'
  setTab: (t: 'mine' | 'examples') => void
  edit: (id: string) => void
  sample: (i: number) => void
  create: () => void
}) {
  const [query, setQuery] = useState('')
  const [element, setElement] = useState('')
  const cards =
    tab === 'mine'
      ? data.builds.map((b) => ({ data, b, open: () => edit(b.id) }))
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
        <h2>Библиотека сборок</h2>
        <div className="switch" aria-label="Источник сборок">
          <button aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>
            Мои сборки <span>{data.builds.length}</span>
          </button>
          <button
            aria-pressed={tab === 'examples'}
            onClick={() => setTab('examples')}
          >
            Примеры
          </button>
        </div>
      </div>
      <div className="toolbar">
        <SearchBox value={query} change={setQuery} />
        <Filter
          label="Все стихии"
          values={elements}
          value={element}
          change={setElement}
        />
      </div>
      <button className="gold new-build" onClick={create}>
        <Plus size={18} />
        Новая сборка
      </button>
      <div className="cards">
        {filtered.map((x) => (
          <BuildCard key={x.b.id} {...x} />
        ))}
      </div>
      {!filtered.length && (
        <div className="empty">
          <Layers3 />
          <h3>
            {cards.length ? 'Совпадений нет' : 'Здесь появятся ваши сборки'}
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
    if (!('key' in row)) {
      const c = characters.get(row.id)!
      return {
        id: row.id,
        name: c.name,
        icon: c.icon,
        detail: c.element + ' · ' + c.type,
        level: row.level,
        first: c.element,
        second: c.type,
        stat: '',
        rank: row.constellation === null ? '' : 'C' + row.constellation,
      }
    }
    if ('refinement' in row) {
      const w = weapons.get(row.key)!
      return {
        id: row.id,
        name: w.name,
        icon: w.icon,
        detail: w.type,
        level: row.level,
        first: w.type,
        second: String(w.rarity) + ' ★',
        stat: '',
        rank: row.refinement === null ? '' : 'П' + row.refinement,
      }
    }
    const a = artifacts.get(row.key)!
    return {
      id: row.id,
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
            <Picture icon={x.icon} />
            <span>
              <b>{x.name}</b>
              <small>{x.detail}</small>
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
