import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { examples } from '../src/domain/examples'
import { WardrobeDB } from '../src/storage/database'

let db: WardrobeDB
beforeEach(() => {
  db = new WardrobeDB(crypto.randomUUID())
})
afterEach(async () => {
  await db.delete()
})

it('читает сохранение после повторного открытия базы', async () => {
  expect((await db.read()).revision).toBe(0)
  await db.save(examples[1], 0)
  db.close()
  await db.open()
  expect(await db.read()).toEqual({ revision: 1, data: examples[1] })
})
it('две конкурентные записи оставляют один согласованный результат', async () => {
  const results = await Promise.allSettled([
    db.save(examples[0], 0),
    db.save(examples[1], 0),
  ])
  expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
  expect(results.filter((x) => x.status === 'rejected')).toHaveLength(1)
  expect((await db.read()).revision).toBe(1)
})
it('при ошибке в данных сохраняет предыдущую ревизию целиком', async () => {
  await db.save(examples[0], 0)
  await expect(db.save({ ...examples[1], characters: [] }, 1)).rejects.toThrow()
  expect(await db.read()).toEqual({ revision: 1, data: examples[0] })
})
