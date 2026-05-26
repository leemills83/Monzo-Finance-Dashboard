import { useMemo } from 'react'
import { LineChart, Line, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import type { Transaction, Bill } from '../../types'
import styles from './ProjectedBalanceCard.module.css'

interface Props {
  transactions: Transaction[]
  bills: Bill[]
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function ProjectedBalanceCard({ transactions, bills }: Props) {
  const { currentBalance, projected, chartData, isPositive } = useMemo(() => {
    const balance = transactions.reduce((s, t) => s + t.amount, 0)

    const now = new Date()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const today = now.getDate()

    // Upcoming monthly bills this month
    const upcoming = bills
      .filter((b) => b.isActive && !b.isArchived)
      .map((b) => {
        let monthAmount = 0
        if (b.frequency === 'monthly') monthAmount = b.amount
        else if (b.frequency === 'annual') monthAmount = b.amount / 12
        else if (b.frequency === 'weekly') monthAmount = b.amount * 4.33
        else if (b.frequency === 'quarterly') monthAmount = b.amount / 3
        return { dueDay: b.dueDay || 1, amount: monthAmount }
      })
      .filter((b) => b.dueDay > today)

    const upcomingTotal = upcoming.reduce((s, b) => s + b.amount, 0)
    const projectedBalance = balance - upcomingTotal

    // Build day-by-day projection for this month
    const data = []
    let running = balance
    for (let day = today; day <= daysInMonth; day++) {
      const dayBills = upcoming.filter((b) => b.dueDay === day)
      for (const b of dayBills) running -= b.amount
      data.push({ day, balance: Math.round(running * 100) / 100 })
    }

    return {
      currentBalance: balance,
      projected: projectedBalance,
      chartData: data,
      isPositive: projectedBalance >= 0,
    }
  }, [transactions, bills])

  const lineColor = isPositive ? '#2e7d32' : '#c62828'

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Projected Balance</h2>
      <div className={styles.amounts}>
        <div>
          <p className={styles.label}>Current</p>
          <p className={`${styles.amount} amount--credit`}>{fmt(currentBalance)}</p>
        </div>
        <div className={styles.arrow}>→</div>
        <div>
          <p className={styles.label}>End of month</p>
          <p className={`${styles.amount} ${isPositive ? 'amount--credit' : 'amount--debit'}`}>
            {fmt(projected)}
          </p>
        </div>
      </div>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height={100}>
          <LineChart data={chartData}>
            <Line
              type="monotone"
              dataKey="balance"
              stroke={lineColor}
              strokeWidth={2.5}
              dot={false}
            />
            <ReferenceLine y={0} stroke="#bdbdbd" strokeDasharray="4 2" />
            <Tooltip
              formatter={(v: number) => [fmt(v), 'Balance']}
              labelFormatter={(l) => `Day ${l}`}
              contentStyle={{ borderRadius: 8, fontSize: 12 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
