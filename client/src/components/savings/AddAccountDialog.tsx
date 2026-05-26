import { useState } from 'react'
import type { SavingsAccount, SavingsAccountType } from '../../types'
import styles from './AddAccountDialog.module.css'

interface Props {
  isOpen: boolean
  nextSortOrder: number
  onClose: () => void
  onAdd: (data: Omit<SavingsAccount, 'id' | 'createdAt'>) => void
}

const TYPES: SavingsAccountType[] = ['ISA', 'Pension', 'Savings', 'Other']
const CURRENCIES = ['GBP', 'SEK', 'EUR', 'USD']

export function AddAccountDialog({ isOpen, nextSortOrder, onClose, onAdd }: Props) {
  const [name, setName] = useState('')
  const [provider, setProvider] = useState('')
  const [type, setType] = useState<SavingsAccountType>('ISA')
  const [currency, setCurrency] = useState('GBP')
  const [aer, setAer] = useState('')
  const [startingBalance, setStartingBalance] = useState('')
  const [isGrowthOnly, setIsGrowthOnly] = useState(false)
  const [notes, setNotes] = useState('')

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onAdd({
      name: name.trim(),
      provider: provider.trim(),
      type,
      currency,
      aer: parseFloat(aer) || 0,
      startingBalance: parseFloat(startingBalance) || 0,
      isGrowthOnly,
      notes: notes.trim(),
      sortOrder: nextSortOrder,
    })
    // Reset
    setName('')
    setProvider('')
    setType('ISA')
    setCurrency('GBP')
    setAer('')
    setStartingBalance('')
    setIsGrowthOnly(false)
    setNotes('')
    onClose()
  }

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.dialog}>
        <div className={styles.header}>
          <h2 className={styles.title}>Add Account</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.row}>
            <label className={styles.field}>
              Account name *
              <input
                className={styles.input}
                required
                placeholder="e.g. Cash ISA"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              Provider
              <input
                className={styles.input}
                placeholder="e.g. Trading 212"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </label>
          </div>

          <div className={styles.row}>
            <label className={styles.field}>
              Type
              <select
                className={styles.input}
                value={type}
                onChange={(e) => setType(e.target.value as SavingsAccountType)}
              >
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              Currency
              <select
                className={styles.input}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>

          <div className={styles.row}>
            <label className={styles.field}>
              AER % <span className={styles.optional}>(optional)</span>
              <input
                className={styles.input}
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={aer}
                onChange={(e) => setAer(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              Opening balance ({currency})
              <input
                className={styles.input}
                type="number"
                step="0.01"
                min="0"
                placeholder="0"
                value={startingBalance}
                onChange={(e) => setStartingBalance(e.target.value)}
              />
            </label>
          </div>

          <label className={styles.checkboxField}>
            <input
              type="checkbox"
              checked={isGrowthOnly}
              onChange={(e) => setIsGrowthOnly(e.target.checked)}
            />
            <span>
              <strong>Growth only</strong> — track total value updates, not individual contributions
              <span className={styles.checkboxHint}> (e.g. foreign pension, stocks account)</span>
            </span>
          </label>

          <label className={styles.fieldFull}>
            Notes <span className={styles.optional}>(optional)</span>
            <textarea
              className={styles.textarea}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.addBtn} disabled={!name.trim()}>
              Add account
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
