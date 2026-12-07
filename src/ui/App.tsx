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
  Sparkle,
  Sword,
  Users,
} from 'lucide-react'
import { characters } from '../catalog'
import { copyExample, examples } from '../domain/examples'
import {
  labels,
  type Build,
  type Group,
  type Wardrobe,
} from '../domain/wardrobe'
import { database, type Snapshot } from '../storage/database'
import { BuildEditor } from './BuildEditor'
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
const readPage = () => pages.find((p) => location.hash === '#/' + p) ?? 'builds'
type Session = {
  base: Snapshot
  group: Group | 'import'
  id?: string
  build?: Build
  example?: boolean
}
export function App() {
  const [page, setPage] = useState(readPage)
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState<'mine' | 'examples' | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(false)
  const pending = useRef(false)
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
  const open = (group: Session['group'], id?: string) => {
    if (!snap) return
    setError('')
    setConfirm(false)
    setSession({
      group,
      id,
      base: snap,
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
    })
  }
  const close = () => {
    if (!pending.current) setSession(null)
  }
  const save = async (next: Wardrobe) => {
    if (!session || pending.current) return
    pending.current = true
    try {
      const latest = await database.save(next, session.base.revision)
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
  const remove = () => {
    if (!session?.id || session.group === 'import') return
    const { group, id } = session
    const next = structuredClone(session.base.data)
    const referenced = next.builds.some(
      (b) =>
        (group === 'characters' && b.character === id) ||
        (group === 'weapons' && b.weapon === id) ||
        (group === 'artifacts' && Object.values(b.artifacts).includes(id)),
    )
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
            <b>{labels[page]}</b>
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
        {page === 'builds' ? (
          snap && (
            <BuildLibrary
              data={snap.data}
              tab={tab ?? (snap.data.builds.length ? 'mine' : 'examples')}
              setTab={setTab}
              edit={(id) => open('builds', id)}
              sample={sample}
              create={() => open('builds')}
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
                edit={(id) => open(page, id)}
                create={() => open(page)}
              />
            )}
          </>
        )}
        {!snap && !loadError && <p role="status">Открываем гардероб…</p>}
        <footer>
          <span>
            <Sparkle size={13} />
            Гардероб Тейвата
          </span>
          <span>
            Genshin Impact © HoYoverse ·{' '}
            <a href="https://github.com/theBowja/genshin-db">Справочник</a> ·{' '}
            <a href="https://enka.network/">Изображения</a>
          </span>
        </footer>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      {session && (
        <Modal
          close={close}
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
              {characters.get(session.build!.character)!.name}. При сохранении в
              коллекцию добавятся экземпляры экипировки.
            </p>
          )}
          {session.group === 'import' ? (
            <Exchange data={session.base.data} save={save} />
          ) : session.group === 'builds' ? (
            <BuildEditor
              initial={session.base.data}
              original={session.build}
              save={save}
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
