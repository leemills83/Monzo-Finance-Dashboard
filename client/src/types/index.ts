export interface Transaction {
  id: string
  date: string
  time: string
  type: string
  name: string
  emoji?: string
  category: string
  amount: number
  currency: string
  localAmount?: number
  localCurrency?: string
  notes: string
  description: string
  address?: string
  moneyOut: number
  moneyIn: number
  account: string
  rowIndex: number
}

export interface Bill {
  id: string
  source: 'sheet' | 'local'
  name: string
  category: string
  amount: number
  dueDay: number
  nextPaymentDate?: string
  frequency: 'monthly' | 'annual' | 'weekly' | 'quarterly' | 'one-off'
  isActive: boolean
  isArchived: boolean
  notes: string
  createdAt: number
}

export interface Settings {
  salaryDay: number
}

export interface SyncState {
  id: string
  lastSyncedAt: number
  rowCount: number
}

export interface User {
  email: string
  name: string
  picture: string
}

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}

export interface AccountBalance {
  account: string
  balance: number
  creditTotal: number
  debitTotal: number
}

export type SortDirection = 'asc' | 'desc'

export interface TransactionFilters {
  search: string
  category: string
  account: string
  dateFrom: string
  dateTo: string
  amountMin: string
  amountMax: string
  type: 'all' | 'credit' | 'debit'
}

export interface BillFilters {
  category: string
  showCancelled: boolean
  search: string
}

export type SavingsAccountType = 'ISA' | 'Pension' | 'Savings' | 'Other'

export interface SavingsAccount {
  id: string
  name: string
  provider: string
  type: SavingsAccountType
  currency: string      // 'GBP', 'SEK', etc.
  aer: number           // Annual interest rate %; 0 if not applicable
  startingBalance: number
  isGrowthOnly: boolean // true = update total value; false = track contributions
  notes: string
  createdAt: number
  sortOrder: number
  // ISA allowance tracking (schema v1)
  isFlexibleIsa: boolean           // flexible ISAs allow withdrawal + replacement within tax year
  isaExcludeFromAllowance: boolean // true for spouse/partner accounts
  taxYearStartContrib: number      // amount contributed before tracking started this tax year
  taxYearFlexibleBalance: number   // replaceable withdrawn amount available for re-subscription
}

export interface SavingsContribution {
  id: string
  accountId: string
  amount: number        // For 'contribution': delta amount; for 'value_update': new total
  date: string          // ISO date string
  note: string
  type: 'contribution' | 'value_update' | 'interest'
  createdAt: number
}
