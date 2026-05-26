import { useMemo } from 'react'
import type { Transaction } from '../../types'
import { getPeriodStartISO, getNextPayDayISO } from '../../hooks/usePaidBills'
import styles from './NetCashFlowCard.module.css'

interface Props {
  transactions: Transaction[]
  salaryDay: number
  salaryLastWorkingDay?: boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function NetCashFlowCard({ transactions, salaryDay, salaryLastWorkingDay = false }: Props) {
  const { income, spend, net, periodLabel } = useMemo(() => {
    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)
    const nextPayDay = getNextPayDayISO(salaryDay, salaryLastWorkingDay)

    const periodTxs = transactions.filter(
      (t) => t.date >= periodStart && t.date < nextPayDay
    )

    const income = periodTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
    const spend = periodTxs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
    const net = income - spend

    const startDate = new Date(periodStart)
    const endDate = new Date(nextPayDay)
    endDate.setDate(endDate.getDate() - 1)
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
    const periodLabel = `${startDate.toLocaleDateString('en-GB', opts)} – ${endDate.toLocaleDateString('en-GB', opts)}`

    return { income, spend, net, periodLabel }
  }, [transactions, salaryDay, salaryLastWorkingDay])

  const isPositive = net >= 0

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Net Cash Flow</h2>
      <p className={styles.period}>{periodLabel}</p>
      <div className={`${styles.net} ${isPositive ? styles.positive : styles.negative}`}>
        {isPositive ? '+' : ''}{fmt(net)}
      </div>
      <div className={styles.breakdown}>
        <div className={styles.row}>
          <span className={styles.rowIcon}>↓</span>
          <span className={styles.label}>Income</span>
          <span className="amount--credit">{fmt(income)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.rowIcon}>↑</span>
          <span className={styles.label}>Spending</span>
          <span className="amount--debit">{fmt(spend)}</span>
        </div>
      </div>
      <div className={styles.bar}>
        <div
          className={styles.barCredit}
          style={{ width: `${income > 0 ? Math.min((income / (income + spend)) * 100, 100) : 0}%` }}
        />
        <div
          className={styles.barDebit}
          style={{ width: `${spend > 0 ? Math.min((spend / (income + spend)) * 100, 100) : 0}%` }}
        />
      </div>
    </div>
  )
}
