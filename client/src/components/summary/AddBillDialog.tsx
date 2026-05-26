import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import type { Bill, Transaction } from '../../types'
import styles from './AddBillDialog.module.css'

interface Props {
  isOpen: boolean
  transactions?: Transaction[]
  onClose: () => void
  onAdd: (bill: Omit<Bill, 'id' | 'source' | 'createdAt'>) => void
}

const CATEGORIES = [
  'Housing', 'Utilities', 'Insurance', 'Transport', 'Subscriptions',
  'Food', 'Health', 'Entertainment', 'Savings', 'Other',
]

const FREQUENCIES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'one-off', label: 'One-off' },
] as const

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

export function AddBillDialog({ isOpen, transactions = [], onClose, onAdd }: Props) {
  const [addMode, setAddMode] = useState<'manual' | 'from-tx'>('manual')
  const [txSearch, setTxSearch] = useState('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Other')
  const [amount, setAmount] = useState('')
  const [nextPaymentDate, setNextPaymentDate] = useState(todayISO())
  const [frequency, setFrequency] = useState<Bill['frequency']>('monthly')
  const [notes, setNotes] = useState('')
  const [prefilled, setPrefilled] = useState(false)

  const reset = () => {
    setName('')
    setCategory('Other')
    setAmount('')
    setNextPaymentDate(todayISO())
    setFrequency('monthly')
    setNotes('')
    setPrefilled(false)
    setAddMode('manual')
    setTxSearch('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !amount) return
    const parsedDate = nextPaymentDate ? new Date(nextPaymentDate) : null
    const dueDay = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.getDate() : 1
    onAdd({
      name,
      category,
      amount: parseFloat(amount),
      dueDay,
      nextPaymentDate,
      frequency,
      isActive: true,
      isArchived: false,
      notes,
    })
    reset()
    onClose()
  }

  // Filtered debit transactions for the picker
  const filteredTxs = useMemo(() => {
    if (!isOpen) return []
    const q = txSearch.toLowerCase().trim()
    return transactions
      .filter((t) => {
        if (t.amount >= 0) return false
        const n = (t.name || t.description || '').toLowerCase()
        return q === '' || n.includes(q) || t.category?.toLowerCase().includes(q)
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 80)
  }, [isOpen, transactions, txSearch])

  if (!isOpen) return null

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.dialogHeader}>
          <h2 className={styles.dialogTitle}>Add New Bill</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Mode tabs */}
        <div className={styles.modeTabs}>
          <button
            type="button"
            className={`${styles.modeTab} ${addMode === 'manual' ? styles.modeTabActive : ''}`}
            onClick={() => setAddMode('manual')}
          >
            Manual
          </button>
          <button
            type="button"
            className={`${styles.modeTab} ${addMode === 'from-tx' ? styles.modeTabActive : ''}`}
            onClick={() => setAddMode('from-tx')}
          >
            From transaction
          </button>
        </div>

        {/* ── Transaction picker ── */}
        {addMode === 'from-tx' ? (
          <div className={styles.txPickerWrap}>
            <input
              className={styles.txSearch}
              type="search"
              placeholder="Search by merchant or category…"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              autoFocus
            />
            <div className={styles.txList}>
              {filteredTxs.length === 0 ? (
                <p className={styles.txEmpty}>No matching transactions found.</p>
              ) : (
                filteredTxs.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    className={styles.txRow}
                    onClick={() => {
                      setName(tx.name || tx.description || '')
                      setAmount(String(Math.abs(tx.amount)))
                      setNextPaymentDate(tx.date)
                      if (tx.category) {
                        const matched = CATEGORIES.find(
                          (c) => c.toLowerCase() === tx.category!.toLowerCase()
                        )
                        setCategory(matched ?? 'Other')
                      }
                      setPrefilled(true)
                      setAddMode('manual')
                    }}
                  >
                    <span className={styles.txRowDate}>
                      {format(new Date(tx.date), 'd MMM yyyy')}
                    </span>
                    <span className={styles.txRowName}>
                      {tx.name || tx.description || 'Unknown'}
                      {tx.category && (
                        <span className={styles.txRowCat}>{tx.category}</span>
                      )}
                    </span>
                    <span className={styles.txRowAmount}>
                      {new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Math.abs(tx.amount))}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          /* ── Manual form ── */
          <form className={styles.form} onSubmit={handleSubmit}>
            {prefilled && (
              <p className={styles.prefilled}>✓ Pre-filled from transaction — edit as needed</p>
            )}
            <div className={styles.field}>
              <label className={styles.label}>Name *</label>
              <input
                className={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Netflix"
                required
              />
            </div>
            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>Category</label>
                <select
                  className={styles.input}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Frequency</label>
                <select
                  className={styles.input}
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as Bill['frequency'])}
                >
                  {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
            </div>
            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>Amount (£) *</label>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Next due date</label>
                <input
                  className={styles.input}
                  type="date"
                  value={nextPaymentDate}
                  onChange={(e) => setNextPaymentDate(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Notes</label>
              <input
                className={styles.input}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
              />
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className={styles.submitBtn}>Add Bill</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
