import { useState } from 'react'
import { Download, FileUp, Sparkles } from 'lucide-react'
import { artifacts, catalog, characters, stats, weapons } from '../catalog'
import { examples } from '../domain/examples'
import {
  labels,
  parseFile,
  previewImport,
  type Wardrobe,
} from '../domain/wardrobe'
import { download, Field, message } from './common'

export function agentGuide() {
  const directory = {
    characters: catalog.characters.map((c) => [c.key, c.name, c.type]),
    weapons: catalog.weapons.map((w) => [w.key, w.name, w.type]),
    artifacts: catalog.artifacts.map((a) => [a.key, a.name, a.set, a.slot]),
  }
  return [
    'Гардероб Тейвата. Перенеси видимые данные со скриншотов в JSON версии 1 по образцу ниже.',
    'Верни только JSON. У персонажа id равен ключу из справочника. У оружия и артефакта key равен ключу из справочника, а id обозначает конкретный экземпляр. У разных экземпляров и сборок должны быть разные устойчивые ID. Используй те же ID для повторной отправки.',
    'Для обновления существующей записи возьми её ID и все предыдущие поля из приложенного экспорта пользователя. При совпадении ID запись заменится целиком. Пропущенные массивы коллекции считаются пустыми в дополнении и не удаляют другие записи.',
    'Если значение не видно, используй null. Не угадывай снаряжение, характеристики, уровень или количество. Не добавляй сборку, если пользователь попросил только предметы. Пустые слоты пропускай. Не выдумывай ключи. Для неоднозначных предметов попроси уточнение.',
    'Персонаж: level, constellation (0-6). Оружие: level, refinement (1-5). Артефакт: level (0-20), rarity, main (характеристика или null), substats (до четырёх характеристик). Характеристика: {"name":"Крит. урон %","value":7.8}. Проценты передавай в игровых единицах. Допустимые названия: ' +
      stats.join(', '),
    'Сборка: id, name, character (ID персонажа), weapon (ID экземпляра или null), artifacts (слот -> ID экземпляра). Все ссылки должны существовать после импорта. Оружие должно подходить персонажу, артефакт - слоту.',
    'Пример структуры (используй только данные пользователя):',
    JSON.stringify(examples[0], null, 2),
    'Справочник. Столбцы: персонажи и оружие [ключ, название, тип оружия], артефакты [ключ, название, набор, слот].',
    JSON.stringify(directory),
  ].join('\n\n')
}
function unknowns(data: Wardrobe) {
  return [
    ...data.characters
      .filter((x) => x.level === null || x.constellation === null)
      .map((x) => characters.get(x.id)?.name),
    ...data.weapons
      .filter((x) => x.level === null || x.refinement === null)
      .map((x) => weapons.get(x.key)?.name),
    ...data.artifacts
      .filter(
        (x) =>
          x.level === null ||
          x.rarity === null ||
          !x.main ||
          x.main.value === null ||
          x.substats.some((s) => s.value === null),
      )
      .map((x) => artifacts.get(x.key)?.name),
  ].filter(Boolean)
}
export function Exchange({
  data,
  save,
}: {
  data: Wardrobe
  save: (next: Wardrobe) => void
}) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<ReturnType<
    typeof previewImport
  > | null>(null)
  const [missing, setMissing] = useState<(string | undefined)[]>([])
  const edit = (value: string) => {
    setInput(value)
    setPreview(null)
    setError('')
  }
  function check() {
    try {
      const raw = JSON.parse(input)
      const result = previewImport(data, raw)
      setMissing(unknowns(parseFile(raw)))
      setPreview(result)
      setError('')
    } catch (e) {
      setPreview(null)
      setError(
        e instanceof SyntaxError
          ? 'Некорректный JSON. Проверьте кавычки, скобки и запятые.'
          : message(e),
      )
    }
  }
  return (
    <section className="editor">
      <p>Загрузите файл гардероба или вставьте JSON, полученный от агента.</p>
      <div className="tools-row">
        <label className="button file-button">
          <FileUp size={16} />
          Выбрать файл
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f)
                try {
                  edit(await f.text())
                } catch {
                  edit('')
                  setError('Не удалось прочитать файл.')
                }
            }}
          />
        </label>
        <button
          onClick={() =>
            download(
              'Инструкция для агента.txt',
              agentGuide(),
              'text/plain;charset=utf-8',
            )
          }
        >
          <Sparkles size={16} />
          Инструкция для ИИ
        </button>
      </div>
      <Field label="Данные JSON">
        <textarea
          rows={6}
          value={input}
          onChange={(e) => edit(e.target.value)}
          placeholder={'{"format":"teyvat-wardrobe","version":1,…}'}
        />
      </Field>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <section className="preview">
          <h3>Предпросмотр импорта</h3>
          <ul>
            {preview.changes.map((c) => (
              <li key={c.group + ':' + c.id}>
                <small>
                  {labels[c.group]} · {c.status}
                </small>
                {c.title}
              </li>
            ))}
          </ul>
          {!preview.changes.length && <p>Файл пуст.</p>}
          {missing.length > 0 && (
            <p>
              Есть незаполненные характеристики или уровни у записей:{' '}
              {[...new Set(missing)].join(', ')}.
            </p>
          )}
        </section>
      )}
      <div className="actions">
        {preview ? (
          <button
            className="gold"
            disabled={
              !preview.changes.some((c) => c.status !== 'Без изменений')
            }
            onClick={() => save(preview.next)}
          >
            <Download size={16} />
            Применить импорт
          </button>
        ) : (
          <button className="gold" disabled={!input.trim()} onClick={check}>
            Проверить данные
          </button>
        )}
      </div>
    </section>
  )
}
