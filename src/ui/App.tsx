import { useEffect, useRef, useState } from 'react'
import { liveQuery } from 'dexie'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Database,
  Flower2,
  FolderOpen,
  Layers3,
  Plus,
  Sword,
  Users,
} from 'lucide-react'
import { artifacts, characters, weapons } from '../catalog'
import { copyExample, examples } from '../domain/examples'
import {
  buildUsesItem,
  labels,
  type Build,
  type Group,
  type Wardrobe,
} from '../domain/wardrobe'
import { database, type Snapshot } from '../storage/database'
import { BuildEditor, type BuildEditorHandle } from './BuildEditor'
import { Exchange } from './Exchange'
import { ItemEditor, type ItemGroup } from './ItemEditor'
import { BuildLibrary, Collection } from './Library'
import { download, message, Modal } from './common'

const pages: Group[] = ['builds', 'weapons', 'artifacts', 'characters']
const navIcons = {
  builds: Layers3,
  weapons: Sword,
  artifacts: Flower2,
  characters: Users,
}
const addLabels = {
  builds: 'Новая сборка',
  weapons: 'Добавить оружие',
  artifacts: 'Добавить артефакт',
  characters: 'Добавить персонажа',
}
function readPage() {
  const [, section, id, subsection] = location.hash.split('/')
  const page = pages.find((entry) => entry === section) ?? 'builds'
  try {
    return {
      page,
      itemId: subsection === 'builds' ? decodeURIComponent(id) : undefined,
    }
  } catch {
    return { page, itemId: undefined }
  }
}
type Session = {
  base: Snapshot
  group: Group | 'import'
  id?: string
  build?: Build
  example?: boolean
  initialCharacter?: string
  autosave?: { latest: Snapshot; queue: Promise<void> }
}

async function waitForAutosave(autosave: NonNullable<Session['autosave']>) {
  let queue: Promise<void>
  do {
    queue = autosave.queue
    await queue
  } while (queue !== autosave.queue)
}

export function App() {
  const [{ page, itemId }, setPage] = useState(readPage)
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState<'mine' | 'examples' | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(false)
  const pending = useRef(false)
  const buildEditor = useRef<BuildEditorHandle>(null)
  const itemName =
    itemId &&
    (page === 'characters'
      ? characters.get(itemId)?.name
      : page === 'weapons'
        ? weapons.get(
            snap?.data.weapons.find((item) => item.id === itemId)?.key ?? '',
          )?.name
        : page === 'artifacts'
          ? artifacts.get(
              snap?.data.artifacts.find((item) => item.id === itemId)?.key ??
                '',
            )?.name
          : undefined)
  const scope =
    page !== 'builds' && itemId && itemName
      ? { group: page, id: itemId, name: itemName }
      : undefined
  useEffect(() => {
    const sub = liveQuery(() => database.read()).subscribe({
      next: setSnap,
      error: (e) => {
        console.error('Ошибка чтения гардероба из IndexedDB', e)
        setLoadError(message(e))
      },
    })
    const update = () => setPage(readPage())
    window.addEventListener('hashchange', update)
    return () => {
      sub.unsubscribe()
      window.removeEventListener('hashchange', update)
    }
  }, [])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(t)
  }, [notice])
  const open = (
    group: Session['group'],
    id?: string,
    initialCharacter?: string,
  ) => {
    if (!snap) return
    setError('')
    setConfirm(false)
    setSession({
      group,
      id,
      initialCharacter,
      base: snap,
      autosave:
        group === 'builds'
          ? { latest: snap, queue: Promise.resolve() }
          : undefined,
      build:
        group === 'builds'
          ? snap.data.builds.find((x) => x.id === id)
          : undefined,
    })
  }
  const sample = (i: number) => {
    if (!snap) return
    const { next, build } = copyExample(snap.data, examples[i])
    setError('')
    setConfirm(false)
    setSession({
      group: 'builds',
      build,
      example: true,
      base: { ...snap, data: next },
      autosave: { latest: snap, queue: Promise.resolve() },
    })
  }
  const close = () => {
    if (pending.current) return
    if (!session?.autosave) {
      setSession(null)
      return
    }
    void waitForAutosave(session.autosave).then(() => {
      if (!pending.current)
        setSession((current) => (current === session ? null : current))
    })
  }
  const autosaveBuild = (data: Wardrobe) => {
    const autosave = session?.autosave
    if (!autosave || pending.current) return
    autosave.queue = autosave.queue.then(async () => {
      try {
        autosave.latest = await database.save(data, autosave.latest.revision)
        setSnap(autosave.latest)
        setTab('mine')
        setError('')
      } catch (e) {
        console.error('Ошибка автосохранения сборки', e)
        setError(message(e))
      }
    })
  }
  const save = async (next: Wardrobe) => {
    if (!session || pending.current) return
    pending.current = true
    try {
      const latest = await database.save(
        next,
        session.autosave?.latest.revision ?? session.base.revision,
      )
      setSnap(latest)
      setSession(null)
      setNotice('Изменения сохранены')
      if (session.group === 'builds' || session.group === 'import')
        setTab('mine')
    } catch (e) {
      console.error(
        'Ошибка сохранения гардероба, ревизия',
        session.base.revision,
        e,
      )
      setError(message(e))
    } finally {
      pending.current = false
    }
  }
  const remove = async () => {
    if (!session?.id || session.group === 'import' || pending.current) return
    const { group, id } = session
    if (session.autosave) await waitForAutosave(session.autosave)
    const next = structuredClone(
      session.autosave?.latest.data ?? session.base.data,
    )
    const referenced =
      group !== 'builds' &&
      next.builds.some((build) => buildUsesItem(build, group, id))
    if (referenced) {
      setError(
        'Эта запись используется в сборке. Сначала измените или удалите связанные сборки.',
      )
      setConfirm(false)
      return
    }
    const index = next[group].findIndex((x) => x.id === id)
    if (index >= 0) next[group].splice(index, 1)
    void save(next)
  }
  const link = (p: Group) => {
    const Icon = navIcons[p]
    return (
      <a
        key={p}
        href={'#/' + p}
        className={'nav-link ' + (page === p ? 'active' : '')}
        aria-current={page === p ? 'page' : undefined}
      >
        <Icon size={18} />
        <span>{labels[p]}</span>
      </a>
    )
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#/builds">
          <span className="brand-icon">
            <Compass size={33} strokeWidth={1.25} />
          </span>
          <span>
            Гардероб<small>ТЕЙВАТА</small>
          </span>
        </a>
        <nav aria-label="Разделы гардероба">
          <div className="nav-heading">Гардероб</div>
          {link('builds')}
          <div className="nav-heading">Коллекция</div>
          {pages.slice(1).map(link)}
        </nav>
        <div className="local">
          <Database size={17} />
          <span>
            Локальное хранилище
            <small>{loadError ? 'Ошибка доступа' : 'В этом браузере'}</small>
          </span>
        </div>
      </aside>
      <main>
        <header className="top">
          <div className="crumb">
            <BookOpen size={16} />
            <span>Гардероб</span>
            <ChevronRight size={13} />
            {scope ? (
              <>
                <a href={'#/' + scope.group}>{labels[scope.group]}</a>
                <ChevronRight size={13} />
                <b>{scope.name}</b>
              </>
            ) : (
              <b>{labels[page]}</b>
            )}
          </div>
          <div className="tools-row">
            <button disabled={!snap} onClick={() => open('import')}>
              <ArrowDownToLine size={16} />
              Импорт
            </button>
            <button
              disabled={!snap}
              onClick={() => {
                if (snap) {
                  download(
                    'Гардероб Тейвата.json',
                    JSON.stringify(snap.data, null, 2),
                  )
                  setNotice('Экспорт подготовлен')
                }
              }}
            >
              <ArrowUpFromLine size={16} />
              Экспорт
            </button>
          </div>
        </header>
        {loadError && (
          <p role="alert">Не удалось открыть хранилище. {loadError}</p>
        )}
        {page === 'builds' || scope ? (
          snap && (
            <BuildLibrary
              key={scope ? scope.group + '/' + scope.id : 'all'}
              scope={scope}
              data={snap.data}
              tab={tab ?? (snap.data.builds.length ? 'mine' : 'examples')}
              setTab={setTab}
              edit={(id) => open('builds', id)}
              sample={sample}
              create={
                !scope || scope.group === 'characters'
                  ? () => open('builds', undefined, scope?.id)
                  : undefined
              }
              editEquipment={
                scope && scope.group !== 'characters'
                  ? () => open(scope.group, scope.id)
                  : undefined
              }
            />
          )
        ) : (
          <>
            <div className="collection-head">
              <div className="eyebrow">
                <FolderOpen size={15} />
                Моя коллекция
              </div>
              <div className="section-head">
                <h1>{labels[page]}</h1>
                <button
                  className="gold"
                  disabled={!snap}
                  onClick={() => open(page)}
                >
                  <Plus size={17} />
                  {addLabels[page]}
                </button>
              </div>
            </div>
            {snap && (
              <Collection
                group={page}
                key={page}
                data={snap.data}
                edit={(id) => {
                  location.hash =
                    '#/' + page + '/' + encodeURIComponent(id) + '/builds'
                }}
                create={() => open(page)}
              />
            )}
          </>
        )}
        {!snap && !loadError && <p role="status">Открываем гардероб…</p>}
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      {session && (
        <Modal
          close={() => {
            if (!buildEditor.current?.backToBuild()) close()
          }}
          title={
            session.group === 'import'
              ? 'Импорт данных'
              : session.example
                ? 'Сборка по образцу'
                : session.id
                  ? 'Редактирование'
                  : addLabels[session.group]
          }
        >
          {session.example && (
            <p className="sample-note">
              Пример для персонажа{' '}
              {characters.get(session.build!.character)!.name}. Первое изменение
              сохранит сборку и её экипировку в коллекцию.
            </p>
          )}
          {session.group === 'import' ? (
            <Exchange data={session.base.data} save={save} />
          ) : session.group === 'builds' ? (
            <BuildEditor
              ref={buildEditor}
              initial={session.base.data}
              original={session.build}
              initialCharacter={session.initialCharacter}
              save={autosaveBuild}
              cancel={close}
            />
          ) : (
            <ItemEditor
              group={session.group as ItemGroup}
              data={session.base.data}
              id={session.id}
              done={save}
              cancel={close}
            />
          )}
          {error && <p role="alert">{error}</p>}
          {session.id && (
            <div className="delete-row">
              {confirm ? (
                <>
                  <span>Удалить эту запись?</span>
                  <button onClick={() => setConfirm(false)}>Отмена</button>
                  <button className="danger" onClick={remove}>
                    Да, удалить
                  </button>
                </>
              ) : (
                <button className="danger" onClick={() => setConfirm(true)}>
                  Удалить запись
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
