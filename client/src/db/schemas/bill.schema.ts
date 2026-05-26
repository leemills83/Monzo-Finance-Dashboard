import type { RxJsonSchema } from 'rxdb'
import type { Bill } from '../../types'

export const billSchema: RxJsonSchema<Bill> = {
  version: 1,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 200 },
    source: { type: 'string', enum: ['sheet', 'local'], maxLength: 10 },
    name: { type: 'string', maxLength: 500 },
    category: { type: 'string', maxLength: 200 },
    amount: { type: 'number' },
    dueDay: { type: 'number' },
    nextPaymentDate: { type: 'string', maxLength: 50 },
    frequency: { type: 'string', enum: ['monthly', 'annual', 'weekly', 'quarterly', 'one-off'], maxLength: 20 },
    isActive: { type: 'boolean' },
    isArchived: { type: 'boolean' },
    notes: { type: 'string', maxLength: 2000 },
    createdAt: { type: 'number' },
  },
  required: ['id', 'source', 'name', 'category', 'amount', 'dueDay', 'frequency', 'isActive', 'isArchived', 'notes', 'createdAt'],
}
