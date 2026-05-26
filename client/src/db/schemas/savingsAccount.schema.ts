import type { RxJsonSchema } from 'rxdb'
import type { SavingsAccount } from '../../types'

export const savingsAccountSchema: RxJsonSchema<SavingsAccount> = {
  version: 1,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 200 },
    name: { type: 'string', maxLength: 500 },
    provider: { type: 'string', maxLength: 500 },
    type: { type: 'string', enum: ['ISA', 'Pension', 'Savings', 'Other'], maxLength: 20 },
    currency: { type: 'string', maxLength: 10 },
    aer: { type: 'number' },
    startingBalance: { type: 'number' },
    isGrowthOnly: { type: 'boolean' },
    notes: { type: 'string', maxLength: 2000 },
    createdAt: { type: 'number' },
    sortOrder: { type: 'number' },
    isFlexibleIsa: { type: 'boolean' },
    isaExcludeFromAllowance: { type: 'boolean' },
    taxYearStartContrib: { type: 'number' },
    taxYearFlexibleBalance: { type: 'number' },
  },
  required: [
    'id', 'name', 'provider', 'type', 'currency', 'aer', 'startingBalance',
    'isGrowthOnly', 'notes', 'createdAt', 'sortOrder',
    'isFlexibleIsa', 'isaExcludeFromAllowance', 'taxYearStartContrib', 'taxYearFlexibleBalance',
  ],
}
