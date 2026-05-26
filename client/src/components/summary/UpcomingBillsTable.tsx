import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import type { Bill, BillFilters, Transaction } from '../../types'
import { AddBillDialog } from './AddBillDialog'
import { EditBillDialog } from './EditBillDialog'
import { FilterChips } from '../shared/FilterChips'
import styles from './UpcomingBillsTable.module.css'

interface Props {
  bills: Bill[]
  filters: BillFilters
  transactions?: Transaction[]
  onFiltersChange: (f: Partial<BillFilters>) => void
  onAddBill: (bill: Omit<Bill, 'id' | 'source' | 'createdAt'>) => void
  onArchive: (id: string) => void
  onUnarchive: (id: string) => void
  onUpdateBill: (id: string, changes: Partial<Omit<Bill, 'id' | 'source' | 'createdAt'>>) => void
  isPaid: (id: string) => boolean
  isAutoPaid: (id: string) => boolean
  onTogglePaid: (id: string) => void
  totalUnpaidThisPeriod: number
  totalUnpaidThisYear: number
  currentYear: number
}

function fmtDate(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : format(d, 'd MMM yyyy')
}

function daysUntil(iso: string | undefined): number | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function formatCountdown(days: number | null): string {
  if (days === null) return ''
  if (days < 0) return 'Overdue'
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `in ${days}d`
}

function countdownClass(days: number | null): string {
  if (days === null) return ''
  if (days < 0) return styles.countdownOverdue
  if (days <= 7) return styles.countdownSoon
  return styles.countdownNormal
}

type SortKey = 'nextPaymentDate' | 'name' | 'amount' | 'category'

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function UpcomingBillsTable({ bills, filters, transactions = [], onFiltersChange, onAddBill, onArchive, onUnarchive, onUpdateBill, isPaid, isAutoPaid, onTogglePaid, totalUnpaidThisPeriod, totalUnpaidThisYear, currentYear }: Props) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingBill, setEditingBill] = useState<Bill | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('nextPaymentDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [searchInput, setSearchInput] = useState('')

  const categories = useMemo(() => {
    const cats = [...new Set(bills.map((b) => b.category).filter(Boolean))]
    return cats.sort()
  }, [bills])

  const catChips = useMemo(() => [
    { label: 'All', value: '', active: !filters.category },
    ...categories.map((c) => ({ label: c, value: c, active: filters.category === c })),
  ], [categories, filters.category])

  const sorted = useMemo(() => {
    const s = filters.search?.toLowerCase() ?? ''
    let result = bills.filter((b) => !s || b.name.toLowerCase().includes(s))
    result = result.sort((a, b) => {
      // nextPaymentDate: sort by actual ISO date string — lexicographic = chronological
      // Empty/missing dates go to the end
      let av: string | number = (a[sortKey] ?? '') as string | number
      let bv: string | number = (b[sortKey] ?? '') as string | number
      if (av === '' && bv !== '') return 1
      if (bv === '' && av !== '') return -1
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return result
  }, [bills, sortKey, sortDir, filters.search])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  const SortIcon = ({ k }: { k: SortKey }) => (
    <span className={styles.sortIcon}>
      {sortKey === k ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'}
    </span>
  )

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value)
    onFiltersChange({ search: e.target.value })
  }

  const clearFilters = () => {
    setSearchInput('')
    onFiltersChange({ category: '', search: '', showCancelled: false })
  }

  const hasActiveFilters = !!filters.category || !!filters.search || filters.showCancelled

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <h2 className={styles.heading}>Bills</h2>
        <button className={styles.addBtn} onClick={() => setIsDialogOpen(true)}>
          + Add Bill
        </button>
      </div>

      <div className={styles.controls}>
        <input
          className={styles.search}
          placeholder="Search bills…"
          value={searchInput}
          onChange={handleSearchChange}
        />
        <FilterChips
          chips={catChips}
          onSelect={(v) => onFiltersChange({ category: v })}
        />
        <label className={styles.archivedToggle}>
          <input
            type="checkbox"
            checked={filters.showCancelled}
            onChange={(e) => onFiltersChange({ showCancelled: e.target.checked })}
          />
          Show cancelled
        </label>
        {hasActiveFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>✕ Clear filters</button>
        )}
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th} onClick={() => handleSort('nextPaymentDate')}>
                Due <SortIcon k="nextPaymentDate" />
              </th>
              <th className={styles.th} onClick={() => handleSort('name')}>
                Name <SortIcon k="name" />
              </th>
              <th className={styles.th} onClick={() => handleSort('category')}>
                Category <SortIcon k="category" />
              </th>
              <th className={styles.th}>Frequency</th>
              <th className={styles.th} onClick={() => handleSort('amount')}>
                Amount <SortIcon k="amount" />
              </th>
              <th className={styles.th}>Paid</th>
              <th className={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((bill) => {
              const isCancelled = bill.isArchived || !bill.isActive
              const paid = !isCancelled && isPaid(bill.id)
              const rowClass = isCancelled
                ? styles.rowCancelled
                : paid
                  ? styles.rowPaid
                  : ''
              return (
                <tr key={bill.id} className={`${styles.row} ${rowClass}`}>
                  <td className={styles.td}>
                    <div className={styles.dueCell}>
                      <span className={styles.dueDate}>{fmtDate(bill.nextPaymentDate)}</span>
                      {!isCancelled && !paid && (() => {
                        const days = daysUntil(bill.nextPaymentDate)
                        const label = formatCountdown(days)
                        return label ? (
                          <span className={countdownClass(days)}>{label}</span>
                        ) : null
                      })()}
                    </div>
                  </td>
                  <td className={styles.td}>
                    <div className={styles.billName}>{bill.name}</div>
                    {bill.notes && <div className={styles.billNotes}>{bill.notes}</div>}
                  </td>
                  <td className={styles.td}>
                    <span className={styles.categoryChip}>{bill.category}</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.freq}>{bill.frequency}</span>
                  </td>
                  <td className={styles.td}>
                    <span className={isCancelled || paid ? styles.amountMuted : 'amount--debit'}>
                      {fmt(bill.amount)}
                    </span>
                  </td>
                  <td className={styles.td}>
                    {isCancelled ? (
                      <span className={styles.paidNA}>—</span>
                    ) : (
                      <button
                        className={`${styles.paidBtn} ${paid ? (isAutoPaid(bill.id) ? styles.paidBtnAuto : styles.paidBtnActive) : ''}`}
                        onClick={() => onTogglePaid(bill.id)}
                        title={paid ? (isAutoPaid(bill.id) ? 'Auto-detected from transactions — click to override' : 'Mark as unpaid') : 'Mark as paid'}
                      >
                        {paid ? (isAutoPaid(bill.id) ? '⚡ Auto' : '✓ Paid') : 'Paid?'}
                      </button>
                    )}
                  </td>
                  <td className={styles.td}>
                    <div className={styles.actionsCell}>
                      <button
                        className={`${styles.actionBtn} ${styles.editBtn}`}
                        onClick={() => setEditingBill(bill)}
                        title="Edit bill"
                      >
                        ✏️
                      </button>
                      <button
                        className={`${styles.cancelToggle} ${isCancelled ? styles.cancelToggleOn : styles.cancelToggleOff}`}
                        onClick={() => isCancelled ? onUnarchive(bill.id) : onArchive(bill.id)}
                        title={isCancelled ? 'Mark as active' : 'Mark as cancelled'}
                      >
                        {isCancelled ? 'Cancelled' : 'Active'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className={styles.emptyRow}>No bills match the current filters.</td>
              </tr>
            )}
          </tbody>
          {sorted.length > 0 && (
            <tfoot>
              <tr className={styles.footerRow}>
                <td colSpan={4} className={styles.totalLabel}>Unpaid this period</td>
                <td className={styles.totalAmount}>{fmt(totalUnpaidThisPeriod)}</td>
                <td colSpan={2} />
              </tr>
              <tr className={styles.footerRow}>
                <td colSpan={4} className={styles.totalLabel}>Annual commitment {currentYear}</td>
                <td className={styles.totalAmount}>{fmt(totalUnpaidThisYear)}</td>
                <td colSpan={2} />
              </tr>
              <tr className={`${styles.footerRow} ${styles.footerRowTotal}`}>
                <td colSpan={4} className={styles.totalLabel}>Total unpaid (visible)</td>
                <td className={styles.totalAmount}>
                  {fmt(sorted.filter((b) => !b.isArchived && b.isActive && !isPaid(b.id)).reduce((s, b) => s + b.amount, 0))}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <AddBillDialog isOpen={isDialogOpen} transactions={transactions} onClose={() => setIsDialogOpen(false)} onAdd={onAddBill} />
      <EditBillDialog bill={editingBill} onClose={() => setEditingBill(null)} onSave={onUpdateBill} />
    </div>
  )
}
