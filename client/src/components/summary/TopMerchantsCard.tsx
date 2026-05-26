import { useMemo } from 'react'
import type { Transaction } from '../../types'
import { getPeriodStartISO } from '../../hooks/usePaidBills'
import styles from './TopMerchantsCard.module.css'

interface Props {
  transactions: Transaction[]
  salaryDay: number
  salaryLastWorkingDay?: boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

const CATEGORY_EMOJI: Record<string, string> = {
  'eating out': '🍽️',
  'groceries': '🛒',
  'transport': '🚌',
  'shopping': '🛍️',
  'entertainment': '🎬',
  'bills': '📄',
  'general': '🏪',
  'personal care': '💇',
  'fitness': '💪',
  'coffee': '☕',
  'pub': '🍺',
  'holidays': '✈️',
  'home': '🏠',
  'family': '👨‍👩‍👧',
  'finances': '💳',
  'cash': '💵',
  'charity': '💝',
  'education': '📚',
  'health': '💊',
}

function merchantEmoji(tx: { emoji?: string; category?: string }): string {
  if (tx.emoji) return tx.emoji
  const cat = (tx.category ?? '').toLowerCase()
  for (const [key, emoji] of Object.entries(CATEGORY_EMOJI)) {
    if (cat.includes(key)) return emoji
  }
  return '🏪'
}

export function TopMerchantsCard({ transactions, salaryDay, salaryLastWorkingDay = false }: Props) {
  const merchants = useMemo(() => {
    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)
    const debits = transactions.filter((t) => t.amount < 0 && t.date >= periodStart)

    const map = new Map<string, { count: number; total: number; emoji: string; category: string }>()
    for (const t of debits) {
      const name = t.name || t.description || 'Unknown'
      const existing = map.get(name)
      if (existing) {
        existing.count++
        existing.total += Math.abs(t.amount)
      } else {
        map.set(name, {
          count: 1,
          total: Math.abs(t.amount),
          emoji: merchantEmoji(t),
          category: t.category || '',
        })
      }
    }

    return Array.from(map.entries())
      .map(([name, data]) => ({ name, ...data }))
      .filter((m) => m.count >= 2)
      .filter((m) => !m.name.toLowerCase().includes('pot'))
      .sort((a, b) => b.count - a.count || b.total - a.total)
      .slice(0, 8)
  }, [transactions, salaryDay, salaryLastWorkingDay])

  const maxCount = merchants.length > 0 ? merchants[0].count : 1

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Top Merchants This Period</h2>
      <p className={styles.sub}>By number of visits</p>
      {merchants.length === 0 ? (
        <p className={styles.empty}>Not enough repeat visits yet this period.</p>
      ) : (
        <ul className={styles.list}>
          {merchants.map((m) => (
            <li key={m.name} className={styles.item}>
              <div className={styles.emojiWrap}>{m.emoji}</div>
              <div className={styles.info}>
                <span className={styles.name}>{m.name}</span>
                <div className={styles.barWrap}>
                  <div
                    className={styles.barFill}
                    style={{ width: `${(m.count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
              <div className={styles.right}>
                <span className={styles.count}>{m.count}×</span>
                <span className={styles.total}>{fmt(m.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
