import { useState } from 'react'
import { newId } from '../domain/id'
import { Plus, Trash2 } from 'lucide-react'
import {
  artifacts,
  catalog,
  characters,
  matches,
  slotNames,
  stats,
  weapons,
  type Slot,
} from '../catalog'
import {
  type Artifact,
  type Character,
  type Group,
  type Wardrobe,
  type Weapon,
} from '../domain/wardrobe'
import { Field, NumberField, Picture } from './common'

export type ItemGroup = Exclude<Group, 'builds'>
export interface ItemProps {
  group: ItemGroup
  data: Wardrobe
  id?: string
  weaponType?: string
  slot?: Slot
  done: (data: Wardrobe, id: string) => void
  cancel: () => void
}
export function ItemEditor({
  group,
  data,
  id,
  weaponType,
  slot,
  done,
  cancel,
}: ItemProps) {
  const original = data[group].find((x) => x.id === id)
  const c = original as Character | undefined
  const w = original as Weapon | undefined
  const a = original as Artifact | undefined
  const [key, setKey] = useState(
    original ? ('key' in original ? original.key : original.id) : '',
  )
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState(original?.level ?? (null as number | null))
  const [rank, setRank] = useState<number | null>(
    c?.constellation ?? w?.refinement ?? a?.rarity ?? null,
  )
  const [main, setMain] = useState(a?.main?.name ?? '')
  const [value, setValue] = useState<number | null>(a?.main?.value ?? null)
  const [subs, setSubs] = useState(a?.substats ?? [])
  const [error, setError] = useState('')
  const options = catalog[group].filter((entry) => {
    if (
      group === 'characters' &&
      entry.key !== id &&
      data.characters.some((x) => x.id === entry.key)
    )
      return false
    if (weaponType && 'type' in entry && entry.type !== weaponType) return false
    if (slot && 'slot' in entry && entry.slot !== slot) return false
    return matches(query, entry.name, 'set' in entry ? entry.set : '')
  })
  const info =
    group === 'characters'
      ? characters.get(key)
      : group === 'weapons'
        ? weapons.get(key)
        : artifacts.get(key)
  const save = () => {
    if (!info) {
      setError('Выберите запись из справочника.')
      return
    }
    const next = structuredClone(data)
    const uid = id ?? (group === 'characters' ? key : newId())
    if (group === 'characters')
      next.characters = [
        ...next.characters.filter((x) => x.id !== uid),
        { id: uid, level, constellation: rank },
      ]
    if (group === 'weapons')
      next.weapons = [
        ...next.weapons.filter((x) => x.id !== uid),
        { id: uid, key, level, refinement: rank },
      ]
    if (group === 'artifacts')
      next.artifacts = [
        ...next.artifacts.filter((x) => x.id !== uid),
        {
          id: uid,
          key,
          level,
          rarity: rank,
          main: main ? { name: main, value } : null,
          substats: subs,
        },
      ]
    done(next, uid)
  }
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      {info ? (
        <div className="chosen">
          <Picture icon={info.icon} />
          <div>
            <strong>{info.name}</strong>
            <small>{'set' in info ? info.set : info.type}</small>
          </div>
          {!original && (
            <button
              type="button"
              onClick={() => {
                setKey('')
                setRank(null)
              }}
            >
              Изменить
            </button>
          )}
        </div>
      ) : (
        <>
          <Field label="Поиск по справочнику">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Название или набор"
            />
          </Field>
          <div className="pick-list">
            {options.length ? (
              options.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => {
                    setKey(entry.key)
                    setError('')
                  }}
                >
                  <Picture icon={entry.icon} />
                  <span>
                    {entry.name}
                    <small>
                      {'set' in entry
                        ? entry.set + ' · ' + slotNames[entry.slot as Slot]
                        : entry.type}
                    </small>
                  </span>
                </button>
              ))
            ) : (
              <p>Совпадений нет.</p>
            )}
          </div>
        </>
      )}
      {info && (
        <>
          <div className="form-grid">
            <NumberField
              label="Уровень"
              value={level}
              min={group === 'artifacts' ? 0 : 1}
              max={group === 'characters' ? 100 : group === 'weapons' ? 90 : 20}
              change={setLevel}
            />
            {group === 'artifacts' ? (
              <Field label="Редкость">
                <select
                  value={rank ?? ''}
                  onChange={(e) =>
                    setRank(e.target.value ? Number(e.target.value) : null)
                  }
                >
                  <option value="">Неизвестно</option>
                  {artifacts.get(key)!.rarities.map((r) => (
                    <option key={r} value={r}>
                      {r} ★
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <NumberField
                label={group === 'characters' ? 'Созвездие' : 'Пробуждение'}
                value={rank}
                min={group === 'characters' ? 0 : 1}
                max={group === 'characters' ? 6 : 5}
                change={setRank}
              />
            )}
          </div>
          {group === 'artifacts' && (
            <>
              <div className="form-grid">
                <Field label="Основная характеристика">
                  <select
                    value={main}
                    onChange={(e) => setMain(e.target.value)}
                  >
                    <option value="">Неизвестно</option>
                    {[...new Set([...stats, ...(main ? [main] : [])])].map(
                      (s) => (
                        <option key={s}>{s}</option>
                      ),
                    )}
                  </select>
                </Field>
                <NumberField
                  label="Значение"
                  step="any"
                  min={0}
                  value={value}
                  change={setValue}
                />
              </div>
              <h3>Дополнительные характеристики</h3>
              {subs.map((s, i) => (
                <div key={i} className="sub-row">
                  <Field label="Характеристика">
                    <select
                      required
                      value={s.name}
                      onChange={(e) =>
                        setSubs(
                          subs.map((v, j) =>
                            i === j ? { ...v, name: e.target.value } : v,
                          ),
                        )
                      }
                    >
                      <option value="">Выберите</option>
                      {[
                        ...new Set([...stats, ...(s.name ? [s.name] : [])]),
                      ].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </Field>
                  <NumberField
                    label="Значение"
                    value={s.value}
                    step="any"
                    min={0}
                    change={(n) =>
                      setSubs(
                        subs.map((v, j) => (i === j ? { ...v, value: n } : v)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Убрать характеристику"
                    onClick={() => setSubs(subs.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {subs.length < 4 && (
                <button
                  type="button"
                  onClick={() => setSubs([...subs, { name: '', value: null }])}
                >
                  <Plus size={16} />
                  Характеристика
                </button>
              )}
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={cancel}>
          Отмена
        </button>
        <button className="gold" type="submit" disabled={!info}>
          Сохранить
        </button>
      </div>
    </form>
  )
}
