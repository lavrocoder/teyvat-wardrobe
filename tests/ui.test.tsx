// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BuildEditor } from '../src/ui/BuildEditor'
import { BuildCard, BuildLibrary, Collection } from '../src/ui/Library'
import { Exchange, agentGuide } from '../src/ui/Exchange'
import { examples } from '../src/domain/examples'
import { empty, validate, type Wardrobe } from '../src/domain/wardrobe'

afterEach(cleanup)
it('показывает карту дружбы под портретом из коллекции', () => {
  const data = examples[0]
  const view = render(
    <BuildCard data={data} b={data.builds[0]} open={() => {}} />,
  )
  const images = view.container.querySelectorAll('.card-art img')
  expect(Array.from(images, (img) => img.getAttribute('src'))).toEqual([
    './art/UI_NameCardPic_Shougun_P.webp',
    './art/UI_AvatarIcon_Shougun.webp',
  ])
  const portrait = images[1].getAttribute('src')
  view.rerender(
    <Collection
      data={data}
      group="characters"
      create={() => {}}
      edit={() => {}}
    />,
  )
  expect(view.container.querySelector('.items img')?.getAttribute('src')).toBe(
    portrait,
  )
})
it('оставляет портрет Путешественника при отсутствии карты дружбы', () => {
  const b = {
    id: 'travel',
    name: 'Путешествие',
    character: '10000005',
    weapon: null,
    artifacts: {},
  }
  const view = render(<BuildCard data={empty()} b={b} open={() => {}} />)
  const images = view.container.querySelectorAll('.card-art img')
  expect(images).toHaveLength(1)
  expect(images[0].getAttribute('src')).toContain('UI_AvatarIcon_PlayerBoy.png')
})
it('создаёт предмет в редакторе и сохраняет всю сборку только по подтверждению', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<BuildEditor initial={empty()} save={save} cancel={() => {}} />)
  await user.type(screen.getByLabelText('Название сборки'), 'Моя сборка')
  await user.selectOptions(screen.getByLabelText('Персонаж'), '10000052')
  await user.click(
    screen.getByRole('button', { name: /Оружие Выбрать предмет/ }),
  )
  await user.click(screen.getByText('Создать предмет'))
  await user.type(screen.getByLabelText('Поиск по справочнику'), 'улов')
  await user.click(screen.getByRole('button', { name: /Улов/ }))
  await user.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(save).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Сохранить сборку' }))
  const next = validate(save.mock.calls[0][0] as Wardrobe)
  expect(next.characters[0].id).toBe('10000052')
  expect(next.weapons[0].key).toBe('13415')
  expect(next.builds[0].weapon).toBe(next.weapons[0].id)
})
it('выбирает артефакт из коллекции и после отмены сохраняет исходную запись', async () => {
  const user = userEvent.setup()
  const data = structuredClone(examples[0])
  const original = structuredClone(data.builds[0])
  original.artifacts = {}
  const cancel = vi.fn(),
    save = vi.fn()
  render(
    <BuildEditor
      initial={data}
      original={original}
      cancel={cancel}
      save={save}
    />,
  )
  await user.click(
    screen.getByRole('button', { name: 'Цветок Выбрать предмет' }),
  )
  await user.click(screen.getByRole('button', { name: /Великолепная цуба/ }))
  await user.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(cancel).toHaveBeenCalledOnce()
  expect(save).not.toHaveBeenCalled()
  expect(original.artifacts).toEqual({})
})
it('фильтрует сборки по стихии и названию', async () => {
  const user = userEvent.setup()
  render(
    <BuildLibrary
      data={empty()}
      tab="examples"
      setTab={() => {}}
      edit={() => {}}
      sample={() => {}}
      create={() => {}}
    />,
  )
  await user.selectOptions(screen.getByLabelText('Все стихии'), 'Гидро')
  expect(screen.queryByText('Райдэн')).toBeNull()
  expect(screen.getByText('Нёвиллет')).toBeTruthy()
  await user.type(screen.getByLabelText('Поиск'), 'меч')
  expect(screen.getByText('Совпадений нет')).toBeTruthy()
})
it('совмещает фильтры по набору, слоту и характеристике', async () => {
  const user = userEvent.setup()
  render(
    <Collection
      group="artifacts"
      data={examples[0]}
      edit={() => {}}
      create={() => {}}
    />,
  )
  await user.selectOptions(
    screen.getByLabelText('Все наборы'),
    'Эмблема рассечённой судьбы',
  )
  await user.selectOptions(screen.getByLabelText('Все слоты'), 'Цветок')
  await user.selectOptions(screen.getByLabelText('Все характеристики'), 'HP')
  expect(screen.getByText('Великолепная цуба')).toBeTruthy()
  await user.selectOptions(
    screen.getByLabelText('Все характеристики'),
    'Защита',
  )
  expect(screen.getByText('Совпадений нет')).toBeTruthy()
})
it('показывает предпросмотр импорта, а ввод новых данных сбрасывает подтверждение', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<Exchange data={empty()} save={save} />)
  const box = screen.getByLabelText('Данные JSON')
  await user.click(box)
  await user.paste(
    JSON.stringify({ ...empty(), characters: [{ id: '10000052' }] }),
  )
  await user.click(screen.getByText('Проверить данные'))
  expect(within(screen.getByRole('list')).getByText('Райдэн')).toBeTruthy()
  expect(screen.queryByText(/незаполненные характеристики/)).toBeNull()
  expect(save).not.toHaveBeenCalled()
  await user.clear(box)
  expect(screen.queryByText('Применить импорт')).toBeNull()
  await user.paste('{')
  await user.click(screen.getByText('Проверить данные'))
  expect(screen.getByRole('alert').textContent).toContain('Некорректный JSON')
})
it('в инструкции для агента присутствуют образец, ключи справочника и правила обновления', () => {
  const guide = agentGuide()
  expect(guide).toContain('15020-flower')
  expect(guide).toContain('совпадении ID')
  expect(guide).toContain('10000087')
})
