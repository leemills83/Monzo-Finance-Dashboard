import { useMemo } from 'react'
import type { Bill } from '../../types'
import { getPeriodStartISO, getNextPayDayISO } from '../../hooks/usePaidBills'
import styles from './MonthlyBillsTotalCard.module.css'

interface Props {
  bills: Bill[]
  salaryDay: number
  salaryLastWorkingDay?: boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function MonthlyBillsTotalCard({ bills, salaryDay, salaryLastWorkingDay = false }: Props) {
  const { monthlyTotal, annualTotal, billCount, periodTotal } = useMemo(() => {
    const active = bills.filter((b) => b.isActive && !b.isArchived)

    let monthly = 0
    for (const b of active) {
      if (b.frequency === 'monthly') monthly += b.amount
      else if (b.frequency === 'annual') monthly += b.amount / 12
      else if (b.frequency === 'weekly') monthly += b.amount * 4.33
      else if (b.frequency === 'quarterly') monthly += b.amount / 3
    }

    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)
    const nextPayDay = getNextPayDayISO(salaryDay, salaryLastWorkingDay)
    const periodTotal = active
      .filter((b) => b.nextPaymentDate && b.nextPaymentDate >= periodStart && b.nextPaymentDate < nextPayDay)
      .reduce((s, b) => s + b.amount, 0)

    return { monthlyTotal: monthly, annualTotal: monthly * 12, billCount: active.length, periodTotal }
  }, [bills, salaryDay, salaryLastWorkingDay])

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Monthly Bills</h2>
      <p className={styles.amount}>{fmt(monthlyTotal)}</p>
      <p className={styles.subtitle}>
        {billCount} active bill{billCount !== 1 ? 's' : ''}
      </p>
      <div className={styles.divider} />
      <div className={styles.row}>
        <span className={styles.rowLabel}>This period commitment</span>
        <span className={styles.rowAmount}>{fmt(periodTotal)}</span>
      </div>
      <div className={styles.row}>
        <span className={styles.rowLabel}>Annual commitment</span>
        <span className={styles.rowAmount}>{fmt(annualTotal)}</span>
      </div>
    </div>
  )
}
