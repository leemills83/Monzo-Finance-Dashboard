import type { RxJsonSchema } from 'rxdb'
import type { SyncState } from '../../types'

export const syncStateSchema: RxJsonSchema<SyncState> = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    lastSyncedAt: { type: 'number' },
    rowCount: { type: 'number' },
  },
  required: ['id', 'lastSyncedAt', 'rowCount'],
}
