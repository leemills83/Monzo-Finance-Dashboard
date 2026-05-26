import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import type { Transaction } from '../../types'
import styles from './RecentIncomeCard.module.css'

interface Props {
  transactions: Transaction[]
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

const COLLAPSED = 5

export function RecentIncomeCard({ transactions }: Props) {
  const [expanded, setExpanded] = useState(false)

  const allIncomes = useMemo(() => {
    return transactions
      .filter((t) => t.amount > 0)
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
      .slice(0, 10)
  }, [transactions])

  const visible = expanded ? allIncomes : allIncomes.slice(0, COLLAPSED)
  const hasMore = allIncomes.length > COLLAPSED

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Recent Income</h2>
      {allIncomes.length === 0 ? (
        <p className={styles.empty}>No income found.</p>
      ) : (
        <>
          <ul className={styles.list}>
            {visible.map((t) => (
              <li key={t.id} className={styles.item}>
                <div className={styles.icon}>↓</div>
                <div className={styles.info}>
                  <span className={styles.name}>{t.name || t.description || 'Income'}</span>
                  <span className={styles.date}>
                    {(() => { const d = new Date(t.date); return isNaN(d.getTime()) ? t.date : format(d, 'dd MMM') })()} · {t.account}
                  </span>
                </div>
                <span className="amount--credit">{fmt(t.amount)}</span>
              </li>
            ))}
          </ul>
          {hasMore && (
            <button className={styles.expandBtn} onClick={() => setExpanded((e) => !e)}>
              {expanded ? '↑ Show less' : `↓ Show ${allIncomes.length - COLLAPSED} more`}
            </button>
          )}
        </>
      )}
    </div>
  )
}
