import Dexie, { type Table } from 'dexie'
import { empty, parseFile, validate, type Wardrobe } from '../domain/wardrobe'

export interface Snapshot {
  revision: number
  data: Wardrobe
}
export class WardrobeDB extends Dexie {
  saves!: Table<Snapshot & { id: string }, string>
  constructor(name = 'teyvat-wardrobe') {
    super(name)
    this.version(1).stores({ saves: 'id' })
    this.version(2)
      .stores({ saves: 'id' })
      .upgrade(async (transaction) => {
        await transaction
          .table<Snapshot & { id: string }>('saves')
          .toCollection()
          .modify((record) => {
            record.data.characters = record.data.characters.map(({ id }) => ({
              id,
            }))
          })
      })
  }
  async read(): Promise<Snapshot> {
    const record = await this.saves.get('wardrobe')
    return record
      ? { revision: record.revision, data: validate(parseFile(record.data)) }
      : { revision: 0, data: empty() }
  }
  async save(data: Wardrobe, revision: number): Promise<Snapshot> {
    const checked = validate(parseFile(data))
    return this.transaction('rw', this.saves, async () => {
      const current = await this.saves.get('wardrobe')
      if ((current?.revision ?? 0) !== revision)
        throw Error(
          'Данные изменились в другой вкладке. Закройте редактор и откройте его снова.',
        )
      const next = { revision: revision + 1, data: checked }
      await this.saves.put({ ...next, id: 'wardrobe' })
      return next
    })
  }
}
export const database = new WardrobeDB()
