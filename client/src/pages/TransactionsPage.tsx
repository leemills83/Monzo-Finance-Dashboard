import { useState, useMemo, useCallback } from 'react'
import { format } from 'date-fns'
import { useTransactions } from '../hooks/useTransactions'
import { TransactionFiltersBar } from '../components/transactions/TransactionFilters'
import { TransactionDetailPopover } from '../components/transactions/TransactionDetailPopover'
import type { Transaction, TransactionFilters, SortDirection } from '../types'
import styles from './TransactionsPage.module.css'

const DEFAULT_FILTERS: TransactionFilters = {
  search: '',
  category: '',
  account: '',
  dateFrom: '',
  dateTo: '',
  amountMin: '',
  amountMax: '',
  type: 'all',
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

type SortKey = keyof Pick<Transaction, 'date' | 'name' | 'category' | 'amount' | 'account'>

export function TransactionsPage() {
  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_FILTERS)
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortDir, setSortDir] = useState<SortDirection>('desc')
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)

  const { transactions, isLoading } = useTransactions(filters)

  const categories = useMemo(() => {
    return [...new Set(transactions.map((t) => t.category).filter(Boolean))].sort()
  }, [transactions])

  const accounts = useMemo(() => {
    return [...new Set(transactions.map((t) => t.account).filter(Boolean))].sort()
  }, [transactions])

  const sorted = useMemo(() => {
    return [...transactions].sort((a, b) => {
      let av: string | number = a[sortKey]
      let bv: string | number = b[sortKey]
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [transactions, sortKey, sortDir])

  const handleSort = useCallback((key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }, [sortKey])

  const handleFiltersChange = useCallback((partial: Partial<TransactionFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }))
  }, [])

  const handleClear = useCallback(() => setFilters(DEFAULT_FILTERS), [])

  const SortIcon = ({ k }: { k: SortKey }) => (
    <span className={styles.sortIcon}>
      {sortKey === k ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'}
    </span>
  )

  const creditTotal = useMemo(() => sorted.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0), [sorted])
  const debitTotal = useMemo(() => sorted.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0), [sorted])

  return (
    <div className={styles.page}>
      <TransactionFiltersBar
        filters={filters}
        categories={categories}
        accounts={accounts}
        onChange={handleFiltersChange}
        onClear={handleClear}
      />

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.heading}>
            {sorted.length.toLocaleString()} transaction{sorted.length !== 1 ? 's' : ''}
          </h2>
          <div className={styles.summary}>
            <span className="amount--credit">+{fmt(creditTotal)}</span>
            <span className={styles.separator}>/</span>
            <span className="amount--debit">{fmt(debitTotal)}</span>
          </div>
        </div>

        <div className={styles.colHeaders}>
          <div className={`${styles.colHeader} ${styles.colDate}`} onClick={() => handleSort('date')}>
            Date <SortIcon k="date" />
          </div>
          <div className={`${styles.colHeader} ${styles.colName}`} onClick={() => handleSort('name')}>
            Name <SortIcon k="name" />
          </div>
          <div className={`${styles.colHeader} ${styles.colCategory}`} onClick={() => handleSort('category')}>
            Category <SortIcon k="category" />
          </div>
          <div className={`${styles.colHeader} ${styles.colAccount}`} onClick={() => handleSort('account')}>
            Account <SortIcon k="account" />
          </div>
          <div className={`${styles.colHeader} ${styles.colAmount}`} onClick={() => handleSort('amount')}>
            Amount <SortIcon k="amount" />
          </div>
        </div>

        <div className={styles.tableBody}>
          {isLoading ? (
            <div className={styles.loading}>Loading transactions…</div>
          ) : sorted.length === 0 ? (
            <div className={styles.empty}>No transactions match your filters.</div>
          ) : (
            sorted.map((t) => (
              <div
                key={t.id}
                className={`${styles.row} ${t.amount > 0 ? styles.rowCredit : ''}`}
                onClick={() => setSelectedTx(t)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedTx(t)}
              >
                <div className={`${styles.cell} ${styles.colDate}`}>
                  {(() => { const d = new Date(t.date); return t.date && !isNaN(d.getTime()) ? format(d, 'dd MMM yyyy') : t.date || '—' })()}
                </div>
                <div className={`${styles.cell} ${styles.colName}`}>
                  <div className={styles.txName}>{t.name || t.description || 'Unknown'}</div>
                  {t.notes && <div className={styles.txNotes}>{t.notes}</div>}
                </div>
                <div className={`${styles.cell} ${styles.colCategory}`}>
                  <span className={styles.categoryChip}>{t.category || '—'}</span>
                </div>
                <div className={`${styles.cell} ${styles.colAccount}`}>{t.account}</div>
                <div className={`${styles.cell} ${styles.colAmount}`}>
                  <span className={t.amount > 0 ? 'amount--credit' : 'amount--debit'}>
                    {t.amount > 0 ? '+' : ''}{fmt(t.amount)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      <TransactionDetailPopover
        transaction={selectedTx}
        availableCategories={categories}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  )
}
