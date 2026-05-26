import { useMemo } from 'react'
import type { Transaction } from '../../types'
import styles from './SpendingFreeDaysCard.module.css'

interface Props {
  transactions: Transaction[]
}

export function SpendingFreeDaysCard({ transactions }: Props) {
  const { freeDays, streak, totalElapsed, pct, bestStreak } = useMemo(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    const today = now.getDate()
    const monthStart = new Date(year, month, 1).toISOString().split('T')[0]
    const todayStr = now.toISOString().split('T')[0]

    const spendDays = new Set(
      transactions
        .filter((t) => t.amount < 0 && t.date >= monthStart && t.date <= todayStr)
        .map((t) => t.date)
    )

    let freeDays = 0
    for (let d = 1; d <= today; d++) {
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      if (!spendDays.has(ds)) freeDays++
    }

    // Current streak going back from today
    let streak = 0
    for (let d = today; d >= 1; d--) {
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      if (!spendDays.has(ds)) streak++
      else break
    }

    // Best streak this month
    let bestStreak = 0
    let running = 0
    for (let d = 1; d <= today; d++) {
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      if (!spendDays.has(ds)) {
        running++
        bestStreak = Math.max(bestStreak, running)
      } else {
        running = 0
      }
    }

    const pct = today > 0 ? Math.round((freeDays / today) * 100) : 0

    return { freeDays, streak, totalElapsed: today, pct, bestStreak }
  }, [transactions])

  // Build mini calendar strip (last 14 days)
  const miniDays = useMemo(() => {
    const now = new Date()
    const today = now.getDate()
    const year = now.getFullYear()
    const month = now.getMonth()
    const monthStart = new Date(year, month, 1).toISOString().split('T')[0]
    const todayStr = now.toISOString().split('T')[0]

    const spendDays = new Set(
      transactions
        .filter((t) => t.amount < 0 && t.date >= monthStart && t.date <= todayStr)
        .map((t) => t.date)
    )

    const result = []
    const start = Math.max(1, today - 13)
    for (let d = start; d <= today; d++) {
      const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      result.push({ day: d, free: !spendDays.has(ds), isToday: d === today })
    }
    return result
  }, [transactions])

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Spending-Free Days</h2>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.bigNum}>{freeDays}</span>
          <span className={styles.label}>this month</span>
          <span className={styles.sub}>{pct}% of {totalElapsed} days</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.stat}>
          <span className={`${styles.bigNum} ${streak > 1 ? styles.streakOn : ''}`}>
            {streak > 1 ? `🔥 ${streak}` : streak === 1 ? '1' : '0'}
          </span>
          <span className={styles.label}>day streak</span>
          <span className={styles.sub}>best: {bestStreak} days</span>
        </div>
      </div>

      <div className={styles.strip}>
        {miniDays.map(({ day, free, isToday }) => (
          <div
            key={day}
            className={`${styles.stripDay} ${free ? styles.stripFree : styles.stripSpent} ${isToday ? styles.stripToday : ''}`}
            title={`${day}: ${free ? 'no spending' : 'spent'}`}
          >
            <span className={styles.stripLabel}>{day}</span>
          </div>
        ))}
      </div>
      <div className={styles.stripLegend}>
        <span className={`${styles.stripSwatch} ${styles.stripFree}`} /> Free
        <span className={`${styles.stripSwatch} ${styles.stripSpent}`} /> Spent
      </div>
    </div>
  )
}
