import { useState } from 'react'
import { newId } from '../domain/id'
import { ChevronRight, Plus, Sword, X } from 'lucide-react'
import {
  artifacts,
  catalog,
  characters,
  matches,
  slotNames,
  slots,
  weapons,
  type Slot,
} from '../catalog'
import {
  itemText,
  validate,
  type Build,
  type Wardrobe,
} from '../domain/wardrobe'
import { Field, message, Picture } from './common'
import { ItemEditor } from './ItemEditor'

type Position = Slot | 'weapon'
export function BuildEditor({
  initial,
  original,
  save,
  cancel,
}: {
  initial: Wardrobe
  original?: Build
  save: (next: Wardrobe) => void
  cancel: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const [build, setBuild] = useState<Build>(() =>
    structuredClone(
      original ?? {
        id: newId(),
        name: '',
        character: '',
        weapon: null,
        artifacts: {},
      },
    ),
  )
  const [position, setPosition] = useState<Position | null>(null)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const char = characters.get(build.character)
  const assign = (p: Position, id?: string) => {
    if (p === 'weapon') setBuild({ ...build, weapon: id ?? null })
    else {
      const equipment = { ...build.artifacts }
      if (id) equipment[p] = id
      else delete equipment[p]
      setBuild({ ...build, artifacts: equipment })
    }
    setCreating(false)
    setPosition(null)
    setQuery('')
  }
  if (position && creating)
    return (
      <>
        <ItemEditor
          group={position === 'weapon' ? 'weapons' : 'artifacts'}
          data={draft}
          slot={position === 'weapon' ? undefined : position}
          weaponType={position === 'weapon' ? char?.type : undefined}
          done={(next, id) => {
            try {
              validate(next)
              setDraft(next)
              assign(position, id)
              setError('')
            } catch (e) {
              setError(message(e))
            }
          }}
          cancel={() => {
            setCreating(false)
            setError('')
          }}
          key={position + '-new'}
        />
        {error && <p role="alert">{error}</p>}
      </>
    )
  if (position) {
    const choices =
      position === 'weapon'
        ? draft.weapons.filter((x) => weapons.get(x.key)?.type === char?.type)
        : draft.artifacts.filter((x) => artifacts.get(x.key)?.slot === position)
    const filtered = choices.filter((x) =>
      matches(query, itemText(x), artifacts.get(x.key)?.set ?? ''),
    )
    return (
      <section className="editor">
        <h3>{position === 'weapon' ? 'Выбор оружия' : slotNames[position]}</h3>
        <Field label="Поиск в коллекции">
          <input
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
        <div className="pick-list">
          {filtered.map((x) => (
            <button key={x.id} onClick={() => assign(position, x.id)}>
              <Picture
                icon={(weapons.get(x.key) ?? artifacts.get(x.key))!.icon}
              />
              <span>
                {itemText(x)}
                <small>{artifacts.get(x.key)?.set}</small>
                {'substats' in x && (
                  <small>
                    {x.substats
                      .map((s) => s.name + ' ' + (s.value ?? '?'))
                      .join(' · ')}
                  </small>
                )}
              </span>
            </button>
          ))}
        </div>
        {!filtered.length && <p>Подходящих предметов в коллекции пока нет.</p>}
        <button className="gold" onClick={() => setCreating(true)}>
          <Plus size={16} />
          Создать предмет
        </button>
        <button
          onClick={() => {
            setPosition(null)
            setQuery('')
          }}
        >
          Назад к сборке
        </button>
      </section>
    )
  }
  const submit = () => {
    const next = structuredClone(draft)
    if (!next.characters.some((x) => x.id === build.character))
      next.characters.push({
        id: build.character,
        level: null,
        constellation: null,
      })
    next.builds = [...next.builds.filter((x) => x.id !== build.id), build]
    save(next)
  }
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <Field label="Название сборки">
        <input
          required
          maxLength={120}
          value={build.name}
          autoFocus
          placeholder="Например, через мастерство стихий"
          onChange={(e) => setBuild({ ...build, name: e.target.value })}
        />
      </Field>
      <Field label="Персонаж">
        <select
          required
          value={build.character}
          onChange={(e) => {
            const id = e.target.value
            const compatible = char?.type === characters.get(id)?.type
            setBuild({
              ...build,
              character: id,
              weapon: compatible ? build.weapon : null,
            })
          }}
        >
          <option value="">Выберите персонажа</option>
          <optgroup label="Моя коллекция">
            {draft.characters.map((x) => (
              <option key={x.id} value={x.id}>
                {characters.get(x.id)!.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Добавить из справочника">
            {catalog.characters
              .filter((x) => !draft.characters.some((c) => c.id === x.key))
              .map((x) => (
                <option value={x.key} key={x.key}>
                  {x.name}
                </option>
              ))}
          </optgroup>
        </select>
      </Field>
      <h3>Экипировка</h3>
      <div className="equipment">
        {(['weapon', ...slots] as const).map((p) => {
          const item =
            p === 'weapon'
              ? draft.weapons.find((x) => x.id === build.weapon)
              : draft.artifacts.find((x) => x.id === build.artifacts[p])
          const info =
            item && (weapons.get(item.key) ?? artifacts.get(item.key))
          return (
            <div key={p}>
              <button
                type="button"
                aria-label={
                  (p === 'weapon' ? 'Оружие' : slotNames[p]) +
                  ' ' +
                  (item ? itemText(item) : 'Выбрать предмет')
                }
                disabled={!char}
                onClick={() => setPosition(p)}
              >
                {info ? (
                  <Picture icon={info.icon} />
                ) : (
                  <span className="slot-icon">
                    {p === 'weapon' ? <Sword /> : <Plus />}
                  </span>
                )}
                <span>
                  <small>{p === 'weapon' ? 'Оружие' : slotNames[p]}</small>
                  <b>{item ? itemText(item) : 'Выбрать предмет'}</b>
                </span>
                <ChevronRight size={16} />
              </button>
              {item && (
                <button
                  className="icon-btn"
                  type="button"
                  aria-label="Освободить слот"
                  onClick={() => assign(p)}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="actions">
        <button type="button" onClick={cancel}>
          Отмена
        </button>
        <button className="gold">Сохранить сборку</button>
      </div>
    </form>
  )
}
