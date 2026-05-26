import type { TransactionFilters } from '../../types'
import styles from './TransactionFilters.module.css'

interface Props {
  filters: TransactionFilters
  categories: string[]
  accounts: string[]
  onChange: (f: Partial<TransactionFilters>) => void
  onClear: () => void
}

export function TransactionFiltersBar({ filters, categories, accounts, onChange, onClear }: Props) {
  const hasFilters =
    filters.search || filters.category || filters.account ||
    filters.dateFrom || filters.dateTo ||
    filters.type !== 'all' || filters.amountMin || filters.amountMax

  return (
    <div className={styles.bar}>
      <div className={styles.row}>
        <input
          className={styles.search}
          placeholder="Search transactions…"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />

        <select
          className={styles.select}
          value={filters.type}
          onChange={(e) => onChange({ type: e.target.value as TransactionFilters['type'] })}
        >
          <option value="all">All types</option>
          <option value="credit">Income only</option>
          <option value="debit">Spending only</option>
        </select>

        <select
          className={styles.select}
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>

        <select
          className={styles.select}
          value={filters.account}
          onChange={(e) => onChange({ account: e.target.value })}
        >
          <option value="">All accounts</option>
          {accounts.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>

      <div className={styles.row}>
        <div className={styles.dateRange}>
          <label className={styles.rangeLabel}>From</label>
          <input
            type="date"
            className={styles.dateInput}
            value={filters.dateFrom}
            onChange={(e) => onChange({ dateFrom: e.target.value })}
          />
          <label className={styles.rangeLabel}>To</label>
          <input
            type="date"
            className={styles.dateInput}
            value={filters.dateTo}
            onChange={(e) => onChange({ dateTo: e.target.value })}
          />
        </div>

        <div className={styles.amountRange}>
          <label className={styles.rangeLabel}>Min £</label>
          <input
            type="number"
            className={styles.amountInput}
            placeholder="0"
            value={filters.amountMin}
            min="0"
            step="0.01"
            onChange={(e) => onChange({ amountMin: e.target.value })}
          />
          <label className={styles.rangeLabel}>Max £</label>
          <input
            type="number"
            className={styles.amountInput}
            placeholder="∞"
            value={filters.amountMax}
            min="0"
            step="0.01"
            onChange={(e) => onChange({ amountMax: e.target.value })}
          />
        </div>

        {hasFilters && (
          <button className={styles.clearBtn} onClick={onClear}>✕ Clear all filters</button>
        )}
      </div>
    </div>
  )
}
