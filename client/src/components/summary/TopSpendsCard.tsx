import { useState, useMemo } from 'react'
import type { Transaction } from '../../types'
import styles from './TopSpendsCard.module.css'

interface Props {
  transactions: Transaction[]
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

const COLLAPSED = 5

export function TopSpendsCard({ transactions }: Props) {
  const [expanded, setExpanded] = useState(false)

  const topSpends = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    return transactions
      .filter((t) => t.amount < 0 && t.date >= monthStart)
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 10)
  }, [transactions])

  const visible = expanded ? topSpends : topSpends.slice(0, COLLAPSED)
  const maxAbs = topSpends.length > 0 ? Math.abs(topSpends[0].amount) : 1
  const hasMore = topSpends.length > COLLAPSED

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Top Spends This Month</h2>
      {topSpends.length === 0 ? (
        <p className={styles.empty}>No spending data for this month.</p>
      ) : (
        <>
          <ul className={styles.list}>
            {visible.map((t, i) => (
              <li key={t.id} className={styles.item}>
                <div className={styles.rank}>#{i + 1}</div>
                <div className={styles.info}>
                  <span className={styles.name}>{t.name || t.description || 'Unknown'}</span>
                  <span className={styles.meta}>{t.category} · {t.account}</span>
                </div>
                <div className={styles.right}>
                  <span className="amount--debit">{fmt(Math.abs(t.amount))}</span>
                  <div className={styles.bar}>
                    <div
                      className={styles.barFill}
                      style={{ width: `${(Math.abs(t.amount) / maxAbs) * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {hasMore && (
            <button className={styles.expandBtn} onClick={() => setExpanded((e) => !e)}>
              {expanded ? '↑ Show less' : `↓ Show ${topSpends.length - COLLAPSED} more`}
            </button>
          )}
        </>
      )}
    </div>
  )
}
