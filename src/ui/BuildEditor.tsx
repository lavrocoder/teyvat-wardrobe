import { useId, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { newId } from '../domain/id'
import { ChevronDown, ChevronRight, Plus, Sword, X } from 'lucide-react'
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
export interface BuildEditorHandle {
  backToBuild: () => boolean
}

export function BuildEditor({
  ref,
  initial,
  original,
  initialCharacter,
  save,
  cancel,
}: {
  ref?: Ref<BuildEditorHandle>
  initial: Wardrobe
  original?: Build
  initialCharacter?: string
  save: (next: Wardrobe) => void
  cancel: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const [build, setBuild] = useState<Build>(() =>
    structuredClone(
      original ?? {
        id: newId(),
        name: initialCharacter
          ? (characters.get(initialCharacter)?.name ?? '')
          : '',
        character: initialCharacter ?? '',
        weapon: null,
        artifacts: {},
      },
    ),
  )
  const [position, setPosition] = useState<Position | null>(null)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [choosingCharacter, setChoosingCharacter] = useState(false)
  const [characterQuery, setCharacterQuery] = useState('')
  const characterPickerId = useId()
  const characterButton = useRef<HTMLButtonElement>(null)
  const char = characters.get(build.character)
  const closeCharacterPicker = () => {
    setChoosingCharacter(false)
    requestAnimationFrame(() => characterButton.current?.focus())
  }
  const matchingCharacters = choosingCharacter
    ? catalog.characters.filter((entry) => matches(characterQuery, entry.name))
    : []
  const ownedCharacters = new Set(draft.characters.map((entry) => entry.id))
  const updateBuild = (nextBuild: Build, wardrobe = draft) => {
    setBuild(nextBuild)
    const character = characters.get(nextBuild.character)
    if (!character) return

    const savedBuild = {
      ...nextBuild,
      name: nextBuild.name.trim() || character.name,
    }
    const next = structuredClone(wardrobe)
    if (!next.characters.some((entry) => entry.id === character.key))
      next.characters.push({ id: character.key })
    const index = next.builds.findIndex((entry) => entry.id === savedBuild.id)
    if (index === -1) next.builds.push(savedBuild)
    else next.builds[index] = savedBuild
    setDraft(next)
    save(next)
  }
  const backToBuild = () => {
    if (!position) return false
    setCreating(false)
    setPosition(null)
    setQuery('')
    setError('')
    return true
  }
  useImperativeHandle(ref, () => ({ backToBuild }))

  const assign = (p: Position, id?: string, wardrobe = draft) => {
    if (p === 'weapon') updateBuild({ ...build, weapon: id ?? null }, wardrobe)
    else {
      const equipment = { ...build.artifacts }
      if (id) equipment[p] = id
      else delete equipment[p]
      updateBuild({ ...build, artifacts: equipment }, wardrobe)
    }
    backToBuild()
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
              assign(position, id, next)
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
                      .map(
                        (s) =>
                          s.name +
                          ' ' +
                          (s.value ?? '?') +
                          (s.inactive ? ' (неактивно)' : ''),
                      )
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
        <button onClick={backToBuild}>Назад к сборке</button>
      </section>
    )
  }
  return (
    <form className="editor" onSubmit={(e) => e.preventDefault()}>
      <Field label="Название сборки">
        <input
          maxLength={120}
          value={build.name}
          autoFocus
          placeholder={char?.name ?? 'Имя персонажа'}
          onChange={(e) => updateBuild({ ...build, name: e.target.value })}
        />
      </Field>
      <div
        className="field character-field"
        onBlur={(event) => {
          if (
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            setChoosingCharacter(false)
        }}
        onKeyDown={(event) => {
          if (choosingCharacter && event.key === 'Escape') {
            event.preventDefault()
            closeCharacterPicker()
          }
        }}
      >
        <span>Персонаж</span>
        {choosingCharacter ? (
          <input
            className="character-search"
            type="search"
            autoFocus
            aria-label="Поиск персонажа"
            aria-controls={characterPickerId}
            value={characterQuery}
            placeholder="Введите имя"
            onChange={(event) => setCharacterQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault()
            }}
          />
        ) : (
          <button
            ref={characterButton}
            type="button"
            className="character-choice"
            aria-expanded={false}
            onClick={() => {
              setCharacterQuery('')
              setChoosingCharacter(true)
            }}
          >
            {char && <Picture icon={char.icon} />}
            <span>{char?.name ?? 'Выберите персонажа'}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        )}
        {choosingCharacter && (
          <div className="character-picker" id={characterPickerId}>
            <div className="pick-list">
              {[true, false].map((owned) => {
                const entries = matchingCharacters.filter(
                  (entry) => ownedCharacters.has(entry.key) === owned,
                )
                if (!entries.length) return null
                return (
                  <div className="character-pick-group" key={String(owned)}>
                    <small>{owned ? 'Моя коллекция' : 'Из справочника'}</small>
                    {entries.map((entry) => (
                      <button
                        key={entry.key}
                        type="button"
                        aria-pressed={entry.key === build.character}
                        onClick={() => {
                          updateBuild({
                            ...build,
                            name:
                              !build.name.trim() || build.name === char?.name
                                ? entry.name
                                : build.name,
                            character: entry.key,
                            weapon:
                              char?.type === entry.type ? build.weapon : null,
                          })
                          closeCharacterPicker()
                        }}
                      >
                        <Picture icon={entry.icon} />
                        <span>
                          {entry.name}
                          <small>
                            {entry.element} · {entry.type}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                )
              })}
              {!matchingCharacters.length && <p>Совпадений нет.</p>}
            </div>
          </div>
        )}
      </div>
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
                  <span className="equipment-item">
                    {item ? itemText(item) : 'Выбрать предмет'}
                  </span>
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
          Закрыть
        </button>
      </div>
    </form>
  )
}
