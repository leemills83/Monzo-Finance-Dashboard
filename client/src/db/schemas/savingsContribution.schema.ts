import type { RxJsonSchema } from 'rxdb'
import type { SavingsContribution } from '../../types'

export const savingsContributionSchema: RxJsonSchema<SavingsContribution> = {
  version: 1,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 200 },
    accountId: { type: 'string', maxLength: 200 },
    amount: { type: 'number' },
    date: { type: 'string', maxLength: 50 },
    note: { type: 'string', maxLength: 2000 },
    type: { type: 'string', enum: ['contribution', 'value_update', 'interest'], maxLength: 20 },
    createdAt: { type: 'number' },
  },
  required: ['id', 'accountId', 'amount', 'date', 'note', 'type', 'createdAt'],
}
