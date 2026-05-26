import { useState, useMemo } from 'react'
import type { Bill } from '../../types'
import styles from './BillsCalendarCard.module.css'

interface Props {
  bills: Bill[]
  isPaid: (id: string) => boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

const WEEK_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

interface CalCell {
  day: number | null
  items: { bill: Bill; paid: boolean }[]
}

export function BillsCalendarCard({ bills, isPaid }: Props) {
  const [monthOffset, setMonthOffset] = useState(0)

  const { cells, monthLabel, todayDay, isCurrentMonth, totalDue, totalPaid } = useMemo(() => {
    const now = new Date()
    const curYear = now.getFullYear()
    const curMonth = now.getMonth()

    // Derive viewed month from offset
    const viewed = new Date(curYear, curMonth + monthOffset, 1)
    const year = viewed.getFullYear()
    const month = viewed.getMonth()

    const isCurrentMonth = year === curYear && month === curMonth
    const todayDay = isCurrentMonth ? now.getDate() : -1

    const monthLabel = viewed.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    // Mon-based offset: JS getDay() is 0=Sun, we want 0=Mon
    const firstJsDay = new Date(year, month, 1).getDay()
    const startOffset = (firstJsDay + 6) % 7

    // Map day → bills
    const billsByDay = new Map<number, { bill: Bill; paid: boolean }[]>()
    let totalDue = 0
    let totalPaid = 0

    for (const bill of bills) {
      if (!bill.isActive || bill.isArchived) continue
      if (!bill.nextPaymentDate) continue
      const dueDate = new Date(bill.nextPaymentDate)
      if (dueDate.getFullYear() === year && dueDate.getMonth() === month) {
        const day = dueDate.getDate()
        const paid = isPaid(bill.id)
        const existing = billsByDay.get(day) ?? []
        existing.push({ bill, paid })
        billsByDay.set(day, existing)
        totalDue += bill.amount
        if (paid) totalPaid += bill.amount
      }
    }

    const cells: CalCell[] = []
    for (let i = 0; i < startOffset; i++) cells.push({ day: null, items: [] })
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, items: billsByDay.get(d) ?? [] })
    }

    return { cells, monthLabel, todayDay, isCurrentMonth, totalDue, totalPaid }
  }, [bills, isPaid, monthOffset])

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <h2 className={styles.heading}>Bills Calendar</h2>
        <div className={styles.nav}>
          <button className={styles.navBtn} onClick={() => setMonthOffset((o) => o - 1)} title="Previous month">‹</button>
          <button
            className={`${styles.month} ${!isCurrentMonth ? styles.monthAway : ''}`}
            onClick={() => setMonthOffset(0)}
            title={isCurrentMonth ? undefined : 'Return to current month'}
          >
            {monthLabel}
          </button>
          <button className={styles.navBtn} onClick={() => setMonthOffset((o) => o + 1)} title="Next month">›</button>
        </div>
      </div>

      <div className={styles.weekDays}>
        {WEEK_DAYS.map((d) => (
          <span key={d} className={styles.weekDay}>{d}</span>
        ))}
      </div>

      <div className={styles.grid}>
        {cells.map((cell, i) => {
          if (cell.day === null) return <div key={`e${i}`} className={styles.empty} />
          const isToday = cell.day === todayDay
          const allPaid = cell.items.length > 0 && cell.items.every((b) => b.paid)
          const hasUnpaid = cell.items.some((b) => !b.paid)
          const tooltipLines = cell.items.map((b) => `${b.bill.name} ${fmt(b.bill.amount)}`).join('\n')
          return (
            <div
              key={cell.day}
              className={`${styles.cell} ${isToday ? styles.cellToday : ''} ${hasUnpaid ? styles.cellUnpaid : ''} ${allPaid ? styles.cellPaid : ''}`}
              title={tooltipLines || undefined}
            >
              <span className={styles.dayNum}>{cell.day}</span>
              {cell.items.length > 0 && (
                <div className={styles.dots}>
                  {cell.items.map(({ bill, paid }) => (
                    <span
                      key={bill.id}
                      className={`${styles.dot} ${paid ? styles.dotPaid : styles.dotUnpaid}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className={styles.footer}>
        <div className={styles.legend}>
          <span className={`${styles.dot} ${styles.dotUnpaid}`} /> Unpaid
          <span className={`${styles.dot} ${styles.dotPaid}`} /> Paid
        </div>
        <div className={styles.totals}>
          <span className={styles.totalPaid}>{fmt(totalPaid)} paid</span>
          <span className={styles.totalDue}>{fmt(totalDue - totalPaid)} left</span>
        </div>
      </div>
    </div>
  )
}
