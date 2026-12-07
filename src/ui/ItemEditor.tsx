import { useState } from 'react'
import { newId } from '../domain/id'
import { catalog, characters, matches, weapons, type Slot } from '../catalog'
import { type Group, type Wardrobe } from '../domain/wardrobe'
import { Field, NumberField, Picture } from './common'
import { ArtifactEditor } from './ArtifactEditor'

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
export function ItemEditor(props: ItemProps) {
  return props.group === 'artifacts' ? (
    <ArtifactEditor {...props} />
  ) : (
    <BasicItemEditor {...props} group={props.group} />
  )
}

function BasicItemEditor({
  group,
  data,
  id,
  weaponType,
  done,
  cancel,
}: Omit<ItemProps, 'group'> & { group: Exclude<ItemGroup, 'artifacts'> }) {
  const original = data[group].find((x) => x.id === id)
  const w =
    group === 'weapons' ? data.weapons.find((x) => x.id === id) : undefined
  const [key, setKey] = useState(w?.key ?? original?.id ?? '')
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<number | null>(w ? w.level : 90)
  const [rank, setRank] = useState<number | null>(w ? w.refinement : 1)
  const [error, setError] = useState('')
  const options = catalog[group].filter((entry) => {
    if (
      group === 'characters' &&
      entry.key !== id &&
      data.characters.some((x) => x.id === entry.key)
    )
      return false
    if (weaponType && 'type' in entry && entry.type !== weaponType) return false
    return matches(query, entry.name)
  })
  const info = group === 'characters' ? characters.get(key) : weapons.get(key)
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
        { id: uid },
      ]
    if (group === 'weapons')
      next.weapons = [
        ...next.weapons.filter((x) => x.id !== uid),
        { id: uid, key, level, refinement: rank },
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
            <small>{info.type}</small>
          </div>
          {!original && (
            <button
              type="button"
              onClick={() => {
                setKey('')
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
                    <small>{entry.type}</small>
                  </span>
                </button>
              ))
            ) : (
              <p>Совпадений нет.</p>
            )}
          </div>
        </>
      )}
      {info && group === 'weapons' && (
        <div className="form-grid">
          <NumberField
            label="Уровень"
            value={level}
            min={1}
            max={90}
            change={setLevel}
          />
          <NumberField
            label="Пробуждение"
            value={rank}
            min={1}
            max={5}
            change={setRank}
          />
        </div>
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
