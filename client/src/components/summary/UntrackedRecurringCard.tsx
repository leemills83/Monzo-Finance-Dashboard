import { useMemo } from 'react'
import type { Transaction, Bill } from '../../types'
import styles from './UntrackedRecurringCard.module.css'

interface Props {
  transactions: Transaction[]
  bills: Bill[]
  onAddBill: (bill: Omit<Bill, 'id' | 'source' | 'createdAt'>) => void
}

interface Candidate {
  name: string
  amount: number
  monthCount: number
  category: string
  emoji: string
  latestDate: string
  dueDay: number
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

function normalise(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function UntrackedRecurringCard({ transactions, bills, onAddBill }: Props) {
  const candidates = useMemo<Candidate[]>(() => {
    // Group debits by normalised merchant name
    const byMerchant = new Map<string, Transaction[]>()
    for (const t of transactions) {
      if (t.amount >= 0) continue
      const raw = t.name || t.description || ''
      if (!raw) continue
      const norm = normalise(raw)
      if (norm.length < 3) continue
      const arr = byMerchant.get(norm) ?? []
      arr.push(t)
      byMerchant.set(norm, arr)
    }

    // Known bill norms (for fuzzy skip)
    const billNorms = bills.map((b) => normalise(b.name))

    const results: Candidate[] = []

    for (const [norm, txs] of byMerchant) {
      // Must appear in at least 2 distinct calendar months
      const months = new Set(txs.map((t) => t.date.slice(0, 7)))
      if (months.size < 2) continue

      // Skip if already covered by a bill
      if (billNorms.some((bn) => bn.length >= 3 && (norm.includes(bn) || bn.includes(norm)))) continue

      // Amount must be consistent: coefficient of variation < 10%
      const amounts = txs.map((t) => Math.abs(t.amount))
      const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length
      if (mean < 1) continue
      const variance = amounts.reduce((s, a) => s + Math.pow(a - mean, 2), 0) / amounts.length
      const cv = Math.sqrt(variance) / mean
      if (cv > 0.1) continue

      const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date))
      const latest = sorted[0]

      results.push({
        name: latest.name || latest.description || norm,
        amount: Math.round(mean * 100) / 100,
        monthCount: months.size,
        category: latest.category || '',
        emoji: latest.emoji || '',
        latestDate: latest.date,
        dueDay: new Date(latest.date).getDate(),
      })
    }

    return results.sort((a, b) => b.amount - a.amount).slice(0, 6)
  }, [transactions, bills])

  if (candidates.length === 0) return null

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>Untracked Recurring Payments</h2>
          <p className={styles.sub}>Regular payments not yet in your bills list</p>
        </div>
        <span className={styles.count}>{candidates.length}</span>
      </div>
      <ul className={styles.list}>
        {candidates.map((c) => (
          <li key={c.name} className={styles.item}>
            <div className={styles.emojiWrap}>{c.emoji || '↻'}</div>
            <div className={styles.info}>
              <span className={styles.name}>{c.name}</span>
              <span className={styles.meta}>
                {c.monthCount} months · {c.category || 'uncategorised'}
              </span>
            </div>
            <div className={styles.right}>
              <span className={styles.amount}>{fmt(c.amount)}</span>
              <button
                className={styles.addBtn}
                onClick={() =>
                  onAddBill({
                    name: c.name,
                    category: c.category,
                    amount: c.amount,
                    dueDay: c.dueDay,
                    nextPaymentDate: '',
                    frequency: 'monthly',
                    isActive: true,
                    isArchived: false,
                    notes: '',
                  })
                }
              >
                + Bill
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
