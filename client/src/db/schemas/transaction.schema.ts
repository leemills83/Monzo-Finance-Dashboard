import type { RxJsonSchema } from 'rxdb'
import type { Transaction } from '../../types'

export const transactionSchema: RxJsonSchema<Transaction> = {
  version: 1,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 200 },
    date: { type: 'string', maxLength: 50 },
    time: { type: 'string', maxLength: 50 },
    type: { type: 'string', maxLength: 100 },
    name: { type: 'string', maxLength: 500 },
    emoji: { type: 'string', maxLength: 50 },
    category: { type: 'string', maxLength: 200 },
    amount: { type: 'number' },
    currency: { type: 'string', maxLength: 10 },
    localAmount: { type: 'number' },
    localCurrency: { type: 'string', maxLength: 10 },
    notes: { type: 'string', maxLength: 2000 },
    description: { type: 'string', maxLength: 500 },
    address: { type: 'string', maxLength: 1000 },
    moneyOut: { type: 'number' },
    moneyIn: { type: 'number' },
    account: { type: 'string', maxLength: 200 },
    rowIndex: { type: 'number' },
  },
  required: ['id', 'date', 'amount', 'account', 'category', 'name', 'type', 'currency', 'notes', 'description', 'moneyOut', 'moneyIn', 'rowIndex', 'time'],
  indexes: ['date'],
}
