import { useMemo } from 'react'
import type { Transaction } from '../../types'
import { getPeriodStartISO } from '../../hooks/usePaidBills'
import styles from './PeriodComparisonCard.module.css'

interface Props {
  transactions: Transaction[]
  salaryDay: number
  salaryLastWorkingDay?: boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function PeriodComparisonCard({ transactions, salaryDay, salaryLastWorkingDay = false }: Props) {
  const rows = useMemo(() => {
    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)

    // Previous period: same day of month, one month earlier
    const prevDate = new Date(periodStart)
    prevDate.setMonth(prevDate.getMonth() - 1)
    const prevPeriodStart = prevDate.toISOString().split('T')[0]

    const currentTxs = transactions.filter((t) => t.amount < 0 && t.date >= periodStart)
    const prevTxs = transactions.filter(
      (t) => t.amount < 0 && t.date >= prevPeriodStart && t.date < periodStart
    )

    const currentMap = new Map<string, number>()
    for (const t of currentTxs) {
      const cat = t.category || 'Uncategorised'
      currentMap.set(cat, (currentMap.get(cat) ?? 0) + Math.abs(t.amount))
    }
    const prevMap = new Map<string, number>()
    for (const t of prevTxs) {
      const cat = t.category || 'Uncategorised'
      prevMap.set(cat, (prevMap.get(cat) ?? 0) + Math.abs(t.amount))
    }

    const allCats = new Set([...currentMap.keys(), ...prevMap.keys()])
    return Array.from(allCats)
      .map((cat) => {
        const curr = currentMap.get(cat) ?? 0
        const prev = prevMap.get(cat) ?? 0
        const pct = prev === 0 ? null : ((curr - prev) / prev) * 100
        return { cat, curr, prev, pct }
      })
      .filter((r) => r.curr > 0)
      .sort((a, b) => b.curr - a.curr)
      .slice(0, 9)
  }, [transactions, salaryDay, salaryLastWorkingDay])

  const currentTotal = rows.reduce((s, r) => s + r.curr, 0)
  const prevTotal = rows.reduce((s, r) => s + r.prev, 0)
  const totalPct = prevTotal === 0 ? null : ((currentTotal - prevTotal) / prevTotal) * 100

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Period vs Last Period</h2>
      <div className={styles.table}>
        <div className={`${styles.row} ${styles.headerRow}`}>
          <span>Category</span>
          <span>Last</span>
          <span>This period</span>
          <span>Δ</span>
        </div>
        {rows.map(({ cat, curr, prev, pct }) => (
          <div key={cat} className={styles.row}>
            <span className={styles.catName}>{cat}</span>
            <span className={styles.amount}>{prev > 0 ? fmt(prev) : '—'}</span>
            <span className={styles.amount}>{fmt(curr)}</span>
            <span
              className={`${styles.change} ${
                pct === null ? '' : pct > 5 ? styles.up : pct < -5 ? styles.down : styles.flat
              }`}
            >
              {pct === null
                ? <span className={styles.newTag}>new</span>
                : `${pct > 0 ? '↑' : '↓'} ${Math.abs(Math.round(pct))}%`}
            </span>
          </div>
        ))}
        <div className={`${styles.row} ${styles.totalRow}`}>
          <span>Total</span>
          <span>{fmt(prevTotal)}</span>
          <span>{fmt(currentTotal)}</span>
          <span
            className={`${styles.change} ${
              totalPct === null ? '' : totalPct > 5 ? styles.up : totalPct < -5 ? styles.down : styles.flat
            }`}
          >
            {totalPct === null
              ? '—'
              : `${totalPct > 0 ? '↑' : '↓'} ${Math.abs(Math.round(totalPct))}%`}
          </span>
        </div>
      </div>
    </div>
  )
}
