import { useId, useState } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import {
  artifacts,
  catalog,
  matches,
  slotNames,
  slots,
  stats,
  type Slot,
} from '../catalog'
import { newId } from '../domain/id'
import {
  artifactMainStats,
  artifactMainValue,
} from '../catalog/artifactMainStats'
import { type Artifact, artifactMaxLevel } from '../domain/wardrobe'
import { Field, NumberField, Picture } from './common'
import { type ItemProps } from './ItemEditor'

const artifactSets = new Map<string, typeof catalog.artifacts>()
for (const piece of catalog.artifacts) {
  const setId = piece.key.split('-')[0]
  const pieces = artifactSets.get(setId) ?? []
  pieces.push(piece)
  artifactSets.set(setId, pieces)
}
const setOptions = [...artifactSets].sort((a, b) =>
  a[1][0].set.localeCompare(b[1][0].set, 'ru'),
)
const quickLevels = [0, 4, 8, 12, 16, 20]
const substatOptions = stats.filter((name) => !name.startsWith('Бонус '))
const lastSetStorageKey = 'teyvat-wardrobe:last-artifact-set'

function lastArtifactSet(fixedSlot?: Slot) {
  try {
    const key = localStorage.getItem(lastSetStorageKey) ?? ''
    const pieces = artifactSets.get(key)
    if (pieces?.some((piece) => !fixedSlot || piece.slot === fixedSlot))
      return key
  } catch (error) {
    console.warn('Не удалось прочитать последний набор артефактов', error)
  }
  return ''
}

export function ArtifactEditor({
  data,
  id,
  slot: fixedSlot,
  done,
  cancel,
}: ItemProps) {
  const original = data.artifacts.find((entry) => entry.id === id)
  const originalPiece = original && artifacts.get(original.key)
  const [setId, setSetId] = useState(
    () => originalPiece?.key.split('-')[0] ?? lastArtifactSet(fixedSlot),
  )
  const rememberedPieces = artifactSets.get(setId)
  const [slot, setSlot] = useState<Slot>(() => {
    if (originalPiece) return originalPiece.slot as Slot
    if (fixedSlot) return fixedSlot
    return (
      slots.find((entry) =>
        rememberedPieces?.some((piece) => piece.slot === entry),
      ) ?? 'flower'
    )
  })
  const [rarity, setRarity] = useState<number | null>(() =>
    original
      ? original.rarity
      : Math.max(
          ...(rememberedPieces?.find((piece) => piece.slot === slot)
            ?.rarities ?? [5]),
        ),
  )
  const [level, setLevel] = useState<number | null>(() =>
    original ? original.level : artifactMaxLevel[rarity ?? 5],
  )
  const [selectedMain, setSelectedMain] = useState(original?.main?.name ?? '')
  const mainOptions = artifactMainStats[slot]
  const mainName =
    mainOptions.find((name) => name === selectedMain) ?? mainOptions[0]
  const mainValue =
    artifactMainValue(mainName, rarity, level) ??
    (original?.main?.name === mainName ? original.main.value : null)
  const [substats, setSubstats] = useState<Artifact['substats']>(() =>
    Array.from(
      { length: 4 },
      (_, i) => original?.substats[i] ?? { name: '', value: null },
    ),
  )
  const [choosingSet, setChoosingSet] = useState(false)
  const [query, setQuery] = useState('')
  const setListId = useId()
  const pieces = artifactSets.get(setId)
  const piece = pieces?.find((entry) => entry.slot === slot)
  const limit = rarity === null ? 20 : artifactMaxLevel[rarity]
  const visibleSets = choosingSet
    ? setOptions.filter(
        ([, entries]) =>
          (!fixedSlot || entries.some((entry) => entry.slot === fixedSlot)) &&
          matches(query, entries[0].set, ...entries.map((entry) => entry.name)),
      )
    : []

  const chooseSet = (key: string, entries: typeof catalog.artifacts) => {
    const selected = entries.find((entry) => entry.slot === slot) ?? entries[0]
    setSetId(key)
    setSlot(selected.slot as Slot)
    const rank =
      rarity !== null && selected.rarities.includes(rarity)
        ? rarity
        : Math.max(...selected.rarities)
    setRarity(rank)
    if (level !== null) setLevel(Math.min(level, artifactMaxLevel[rank]))
    setChoosingSet(false)
    try {
      localStorage.setItem(lastSetStorageKey, key)
    } catch (error) {
      console.warn('Не удалось запомнить последний набор артефактов', error)
    }
  }
  const save = () => {
    if (!piece) return
    const uid = id ?? newId()
    const artifact: Artifact = {
      id: uid,
      key: piece.key,
      rarity,
      level,
      main: { name: mainName, value: mainValue },
      substats: substats.filter((stat) => stat.name),
    }
    done(
      {
        ...data,
        artifacts: original
          ? data.artifacts.map((entry) => (entry.id === uid ? artifact : entry))
          : [...data.artifacts, artifact],
      },
      uid,
    )
  }

  return (
    <form
      className="editor artifact-editor"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <div className="artifact-editor-grid">
        <div className="artifact-editor-fields">
          <div className="artifact-set-row">
            <div
              className="field artifact-set-field"
              onBlur={(event) => {
                if (
                  event.relatedTarget &&
                  !event.currentTarget.contains(event.relatedTarget)
                )
                  setChoosingSet(false)
              }}
            >
              <span>Набор артефактов</span>
              {choosingSet ? (
                <input
                  type="search"
                  autoFocus
                  aria-label="Поиск набора"
                  aria-controls={setListId}
                  placeholder="Введите название"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.preventDefault()
                  }}
                />
              ) : (
                <button
                  className="artifact-set-button"
                  type="button"
                  disabled={!!original}
                  aria-expanded={false}
                  onClick={() => {
                    setQuery('')
                    setChoosingSet(true)
                  }}
                >
                  {piece && <Picture icon={piece.icon} />}
                  <span>{piece?.set ?? 'Выберите набор'}</span>
                  {!original && <ChevronDown size={16} aria-hidden="true" />}
                </button>
              )}
              {choosingSet && (
                <div className="pick-list artifact-set-list" id={setListId}>
                  {visibleSets.map(([key, entries]) => {
                    const preview =
                      entries.find((entry) => entry.slot === slot) ?? entries[0]
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => chooseSet(key, entries)}
                      >
                        <Picture icon={preview.icon} />
                        <span>{preview.set}</span>
                      </button>
                    )
                  })}
                  {!visibleSets.length && <p>Совпадений нет.</p>}
                </div>
              )}
            </div>
            <Field label="Редкость">
              <select
                disabled={!piece}
                value={rarity ?? ''}
                onChange={(event) => {
                  const rank = event.target.value
                    ? Number(event.target.value)
                    : null
                  setRarity(rank)
                  if (rank !== null && level !== null)
                    setLevel(Math.min(level, artifactMaxLevel[rank]))
                }}
              >
                <option value="">Неизвестно</option>
                {[...(piece?.rarities ?? [])].reverse().map((rank) => (
                  <option key={rank} value={rank}>
                    {rank} ★
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="artifact-level-row">
            <NumberField
              label="Уровень"
              value={level}
              min={0}
              max={limit}
              change={setLevel}
            />
            <div
              className="artifact-quick-levels"
              aria-label="Быстрый выбор уровня"
            >
              <button
                type="button"
                aria-label="Уменьшить уровень"
                disabled={(level ?? 0) <= 0}
                onClick={() => setLevel(Math.max(0, (level ?? 0) - 1))}
              >
                <Minus size={14} />
              </button>
              {quickLevels
                .filter((value) => value <= limit)
                .map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={level === value}
                    onClick={() => setLevel(value)}
                  >
                    {value}
                  </button>
                ))}
              <button
                type="button"
                aria-label="Увеличить уровень"
                disabled={level === limit}
                onClick={() => setLevel(Math.min(limit, (level ?? 0) + 1))}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
          <div className="artifact-slot-row">
            <Field label="Слот">
              <select
                value={slot}
                disabled={!!fixedSlot || !!original}
                onChange={(event) => setSlot(event.target.value as Slot)}
              >
                {slots
                  .filter(
                    (entry) =>
                      !pieces || pieces.some((item) => item.slot === entry),
                  )
                  .map((entry) => (
                    <option key={entry} value={entry}>
                      {slotNames[entry]}
                    </option>
                  ))}
              </select>
            </Field>
            {piece && (
              <div className="artifact-piece">
                <Picture icon={piece.icon} />
                <strong>{piece.name}</strong>
              </div>
            )}
          </div>
          <div className="artifact-stat-row">
            <Field label="Основная характеристика">
              <select
                value={mainName}
                onChange={(event) => setSelectedMain(event.target.value)}
              >
                {mainOptions.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </Field>
            <Field label="Значение">
              <input
                readOnly
                value={
                  mainValue === null
                    ? ''
                    : mainValue.toLocaleString('ru-RU') +
                      (mainName.endsWith(' %') ? '%' : '')
                }
                placeholder="Неизвестно"
              />
            </Field>
          </div>
        </div>
        <section
          className="artifact-editor-fields"
          aria-label="Дополнительные характеристики"
        >
          <h3>Дополнительные характеристики</h3>
          {substats.map((stat, index) => (
            <div className="artifact-stat-row" key={index}>
              <Field label={'Характеристика ' + (index + 1)}>
                <select
                  value={stat.name}
                  onChange={(event) => {
                    const name = event.target.value
                    setSubstats(
                      substats.map((entry, i) =>
                        i === index
                          ? name
                            ? { ...entry, name }
                            : { name: '', value: null }
                          : entry,
                      ),
                    )
                  }}
                >
                  <option value="">Выберите</option>
                  {stat.name && !substatOptions.includes(stat.name) && (
                    <option hidden disabled>
                      {stat.name}
                    </option>
                  )}
                  {substatOptions.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </Field>
              <NumberField
                label="Значение"
                step="any"
                min={0}
                value={stat.value}
                change={(value) =>
                  setSubstats(
                    substats.map((entry, i) =>
                      i === index ? { ...entry, value } : entry,
                    ),
                  )
                }
              />
              <label className="artifact-inactive">
                <input
                  type="checkbox"
                  aria-label={'Неактивна характеристика ' + (index + 1)}
                  disabled={!stat.name}
                  checked={stat.inactive === true}
                  onChange={(event) => {
                    const checked = event.target.checked
                    setSubstats(
                      substats.map((entry, i) => {
                        if (i !== index) return entry
                        return checked
                          ? { ...entry, inactive: true }
                          : { name: entry.name, value: entry.value }
                      }),
                    )
                  }}
                />
                Неактивно
              </label>
            </div>
          ))}
        </section>
      </div>
      <div className="actions">
        <button type="button" onClick={cancel}>
          Отмена
        </button>
        <button className="gold" type="submit" disabled={!piece}>
          {original ? 'Сохранить' : 'Добавить артефакт'}
        </button>
      </div>
    </form>
  )
}
