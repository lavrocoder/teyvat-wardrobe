// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeAll, expect, it } from 'vitest'
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../src/ui/App'
import { database } from '../src/storage/database'

// В jsdom нет нативных методов открытия и закрытия диалога.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})

afterEach(async () => {
  cleanup()
  await database.saves.clear()
  location.hash = ''
})

it('сохраняет пример из главного экрана и открывает его предметы в коллекции после перезагрузки', async () => {
  const user = userEvent.setup()
  const view = render(<App />)
  await user.click(await screen.findByRole('button', { name: /Взрыв стихии/ }))
  const dialog = screen.getByRole('dialog', { name: 'Сборка по образцу' })
  expect((await database.read()).data.artifacts).toHaveLength(0)
  await user.click(
    within(dialog).getByRole('textbox', { name: 'Название сборки' }),
  )
  await user.keyboard('{End}!')
  await user.click(within(dialog).getByText('Закрыть', { selector: 'button' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect((await database.read()).data.artifacts).toHaveLength(5)
  view.unmount()
  render(<App />)
  expect(
    await screen.findByRole('button', { name: /Взрыв стихии!/ }),
  ).toBeTruthy()
  await user.click(screen.getByRole('link', { name: 'Оружие' }))
  await user.click(await screen.findByRole('button', { name: /Сияющая жатва/ }))
  await user.click(await screen.findByRole('button', { name: 'Редактировать оружие' }))
  await user.click(screen.getByRole('button', { name: 'Удалить запись' }))
  await user.click(screen.getByRole('button', { name: 'Да, удалить' }))
  expect(screen.getByRole('alert').textContent).toContain(
    'используется в сборке',
  )
  expect((await database.read()).data.weapons).toHaveLength(1)
})
it('импортирует JSON через основной экран и сохраняет запись в браузере', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByRole('button', { name: /Взрыв стихии/ })
  await user.click(screen.getByRole('button', { name: 'Импорт' }))
  await user.click(screen.getByLabelText('Данные JSON'))
  await user.paste(
    JSON.stringify({
      format: 'teyvat-wardrobe',
      version: 1,
      characters: [{ id: '10000052' }],
    }),
  )
  await user.click(screen.getByText('Проверить данные'))
  await user.click(screen.getByText('Применить импорт'))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect((await database.read()).data.characters[0].id).toBe('10000052')
})
