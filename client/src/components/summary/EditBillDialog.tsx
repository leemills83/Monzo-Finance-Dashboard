import { useState, useEffect } from 'react'
import type { Bill } from '../../types'
import styles from './AddBillDialog.module.css'

interface Props {
  bill: Bill | null
  onClose: () => void
  onSave: (id: string, changes: Partial<Omit<Bill, 'id' | 'source' | 'createdAt'>>) => void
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

export function EditBillDialog({ bill, onClose, onSave }: Props) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Other')
  const [amount, setAmount] = useState('')
  const [nextPaymentDate, setNextPaymentDate] = useState('')
  const [frequency, setFrequency] = useState<Bill['frequency']>('monthly')
  const [notes, setNotes] = useState('')

  // Populate fields whenever a new bill is passed in
  useEffect(() => {
    if (!bill) return
    setName(bill.name)
    setCategory(bill.category || 'Other')
    setAmount(String(bill.amount))
    setNextPaymentDate(bill.nextPaymentDate || '')
    setFrequency(bill.frequency)
    setNotes(bill.notes || '')
  }, [bill])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bill || !name || !amount) return
    const parsedDate = nextPaymentDate ? new Date(nextPaymentDate) : null
    const dueDay = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.getDate() : bill.dueDay
    onSave(bill.id, {
      name,
      category,
      amount: parseFloat(amount),
      dueDay,
      nextPaymentDate,
      frequency,
      notes,
    })
    onClose()
  }

  if (!bill) return null

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.dialogHeader}>
          <h2 className={styles.dialogTitle}>Edit Bill</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        {bill.source === 'sheet' && (
          <p style={{ fontSize: 12, color: 'var(--md-sys-color-on-surface-variant)', marginBottom: 16, opacity: 0.8 }}>
            This bill comes from your Google Sheet. Changes are saved locally only.
          </p>
        )}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Name *</label>
            <input
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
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
                required
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Next Due</label>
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
            <button type="submit" className={styles.submitBtn}>Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  )
}
