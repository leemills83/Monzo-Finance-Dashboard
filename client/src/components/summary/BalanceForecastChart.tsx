import { useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { format, addDays } from 'date-fns'
import type { Transaction, Bill } from '../../types'
import styles from './BalanceForecastChart.module.css'

interface Props {
  transactions: Transaction[]
  bills: Bill[]
  isPaid: (id: string) => boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

interface BillEvent {
  date: string
  label: string
  amount: number
  balance: number
  xLabel: string
}

export function BalanceForecastChart({ transactions, bills, isPaid }: Props) {
  const { chartData, lowestBalance, billEvents, avgDailySpend } = useMemo(() => {
    const currentBalance = transactions.reduce((s, t) => s + t.amount, 0)

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const sixtyDaysAgo = new Date(today)
    sixtyDaysAgo.setDate(today.getDate() - 60)
    const sixtyDaysAgoStr = sixtyDaysAgo.toISOString().split('T')[0]
    const todayStr = today.toISOString().split('T')[0]

    // Build per-day spend totals over last 60 days
    const dailyTotals = new Map<string, number>()
    for (const t of transactions) {
      if (t.amount >= 0 || t.date < sixtyDaysAgoStr || t.date >= todayStr) continue
      dailyTotals.set(t.date, (dailyTotals.get(t.date) ?? 0) + Math.abs(t.amount))
    }

    // Use median of daily totals — robust against outlier days (e.g. large one-off payments)
    const sortedTotals = Array.from(dailyTotals.values()).sort((a, b) => a - b)
    let avgDailySpend = 0
    if (sortedTotals.length > 0) {
      const mid = Math.floor(sortedTotals.length / 2)
      avgDailySpend = sortedTotals.length % 2 === 1
        ? sortedTotals[mid]
        : (sortedTotals[mid - 1] + sortedTotals[mid]) / 2
    }

    // Map unpaid upcoming bills by date
    const billsByDate = new Map<string, { name: string; amount: number }[]>()
    for (const bill of bills) {
      if (!bill.isActive || bill.isArchived || isPaid(bill.id)) continue
      if (!bill.nextPaymentDate) continue
      const dueDate = new Date(bill.nextPaymentDate)
      if (isNaN(dueDate.getTime())) continue
      if (dueDate < today) continue // only future bills
      const dateStr = bill.nextPaymentDate
      const existing = billsByDate.get(dateStr) ?? []
      existing.push({ name: bill.name, amount: bill.amount })
      billsByDate.set(dateStr, existing)
    }

    const chartData: { date: string; label: string; balance: number; hasBill: boolean }[] = []
    const billEvents: BillEvent[] = []
    let running = currentBalance

    for (let i = 0; i <= 30; i++) {
      const date = addDays(today, i)
      const dateStr = date.toISOString().split('T')[0]
      const xLabel = i === 0 ? 'Today' : format(date, 'd MMM')

      if (i > 0) {
        running -= avgDailySpend
        const dayBills = billsByDate.get(dateStr)
        if (dayBills) {
          const total = dayBills.reduce((s, b) => s + b.amount, 0)
          running -= total
          billEvents.push({
            date: dateStr,
            label: dayBills.map((b) => b.name).join(', '),
            amount: total,
            balance: Math.round(running * 100) / 100,
            xLabel,
          })
        }
      }

      chartData.push({
        date: dateStr,
        label: xLabel,
        balance: Math.round(running * 100) / 100,
        hasBill: billsByDate.has(dateStr),
      })
    }

    const lowestBalance = Math.min(...chartData.map((d) => d.balance))
    return { chartData, lowestBalance, billEvents, avgDailySpend }
  }, [transactions, bills, isPaid])

  const isHealthy = lowestBalance >= 0
  const areaColor = isHealthy ? '#2e7d32' : '#c62828'
  const gradientId = 'balForecastGradient'
  const minY = Math.min(lowestBalance * 1.1, -50)

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>30-Day Balance Forecast</h2>
          <p className={styles.sub}>
            Upcoming bills + typical daily spend of {fmt(avgDailySpend)}/day
          </p>
        </div>
        {!isHealthy && (
          <div className={styles.warning}>⚠️ Projected to go negative</div>
        )}
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={areaColor} stopOpacity={0.25} />
              <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
          <XAxis
            dataKey="label"
            fontSize={10}
            interval={4}
            tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <YAxis
            tickFormatter={(v) => `£${Math.round(v)}`}
            fontSize={10}
            width={64}
            domain={[minY < 0 ? minY : 0, 'auto']}
            tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <Tooltip
            formatter={(v: number) => [fmt(v), 'Balance']}
            labelStyle={{ fontWeight: 600 }}
            contentStyle={{ borderRadius: 8, fontSize: 12 }}
          />
          <ReferenceLine y={0} stroke="#bdbdbd" strokeDasharray="4 2" strokeWidth={1.5} />
          {billEvents.map((e) => (
            <ReferenceLine
              key={e.date}
              x={e.xLabel}
              stroke="var(--md-sys-color-error)"
              strokeDasharray="3 3"
              strokeOpacity={0.6}
              strokeWidth={1.5}
            />
          ))}
          <Area
            type="monotone"
            dataKey="balance"
            stroke={areaColor}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>

      {billEvents.length > 0 && (
        <div className={styles.billDrops}>
          <p className={styles.billDropsLabel}>Upcoming bills in forecast:</p>
          <div className={styles.billDropList}>
            {billEvents.map((e) => (
              <div key={e.date} className={styles.billDrop}>
                <span className={styles.billDropDate}>{format(new Date(e.date), 'd MMM')}</span>
                <span className={styles.billDropName}>{e.label}</span>
                <span className={styles.billDropAmount}>−{fmt(e.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
