import { useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { format, addDays } from 'date-fns'
import type { Transaction, Bill } from '../../types'
import styles from './BalanceForecastCard.module.css'

interface Props {
  transactions: Transaction[]
  bills: Bill[]
  isPaid: (id: string) => boolean
  billsPotOpeningBalance?: number
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Math.abs(n))
}
function fmtSigned(n: number) {
  return (n < 0 ? '−' : '') + fmt(n)
}

interface BillEvent {
  xLabel: string
  label: string
  amount: number
}

// Custom dot: renders a coloured circle only on bill-drop days
function BillDot(props: {
  cx?: number; cy?: number; payload?: { hasBill?: boolean }
}) {
  if (!props.payload?.hasBill) return null
  const { cx = 0, cy = 0 } = props
  return (
    <g>
      <circle cx={cx} cy={cy} r={7} fill="#f57c00" stroke="#fff" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={3} fill="#fff" />
    </g>
  )
}

const BILLS_POT_NAME = 'bills pot'

export function BalanceForecastCard({ transactions, bills, isPaid, billsPotOpeningBalance = 0 }: Props) {
  const { chartData, currentBalance, projected30, lowestBalance, billEvents, avgDailySpend } = useMemo(() => {
    // Mirror BalanceCard's total: sum all account transactions + Bills Pot
    const txTotal = transactions.reduce((s, t) => s + t.amount, 0)

    let billsPotBalance = 0
    if (billsPotOpeningBalance > 0) {
      billsPotBalance = billsPotOpeningBalance
    } else {
      // Derive from transfers labelled "Bills Pot"
      let transferSum = 0
      for (const t of transactions) {
        if (
          t.name?.trim().toLowerCase() === BILLS_POT_NAME &&
          t.category?.toLowerCase() === 'transfers'
        ) {
          transferSum += t.amount
        }
      }
      billsPotBalance = -transferSum
    }

    const currentBalance = txTotal + billsPotBalance

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const sixtyDaysAgo = new Date(today)
    sixtyDaysAgo.setDate(today.getDate() - 60)
    const sixtyDaysAgoStr = sixtyDaysAgo.toISOString().split('T')[0]
    const todayStr = today.toISOString().split('T')[0]

    // Median daily spend from last 60 days — resistant to large one-off payments
    const dailyTotals = new Map<string, number>()
    for (const t of transactions) {
      if (t.amount >= 0 || t.date < sixtyDaysAgoStr || t.date >= todayStr) continue
      dailyTotals.set(t.date, (dailyTotals.get(t.date) ?? 0) + Math.abs(t.amount))
    }
    const sorted = Array.from(dailyTotals.values()).sort((a, b) => a - b)
    let avgDailySpend = 0
    if (sorted.length > 0) {
      const mid = Math.floor(sorted.length / 2)
      avgDailySpend = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
    }

    // Upcoming unpaid bills mapped by date
    const billsByDate = new Map<string, { name: string; amount: number }[]>()
    for (const bill of bills) {
      if (!bill.isActive || bill.isArchived || isPaid(bill.id) || !bill.nextPaymentDate) continue
      const d = new Date(bill.nextPaymentDate)
      if (isNaN(d.getTime()) || d < today) continue
      const arr = billsByDate.get(bill.nextPaymentDate) ?? []
      arr.push({ name: bill.name, amount: bill.amount })
      billsByDate.set(bill.nextPaymentDate, arr)
    }

    const chartData: { label: string; balance: number; hasBill: boolean }[] = []
    const billEvents: BillEvent[] = []
    let running = currentBalance

    for (let i = 0; i <= 30; i++) {
      const date = addDays(today, i)
      const dateStr = date.toISOString().split('T')[0]
      const xLabel = i === 0 ? 'Today' : i % 5 === 0 ? format(date, 'd MMM') : ''

      if (i > 0) {
        running -= avgDailySpend
        const dayBills = billsByDate.get(dateStr)
        if (dayBills) {
          const total = dayBills.reduce((s, b) => s + b.amount, 0)
          running -= total
          billEvents.push({
            xLabel: format(date, 'd MMM'),
            label: dayBills.map((b) => b.name).join(', '),
            amount: total,
          })
        }
      }

      chartData.push({
        label: xLabel,
        balance: Math.round(running * 100) / 100,
        hasBill: !!billsByDate.get(dateStr),
      })
    }

    const projected30 = chartData[chartData.length - 1].balance
    const lowestBalance = Math.min(...chartData.map((d) => d.balance))

    return { chartData, currentBalance, projected30, lowestBalance, billEvents, avgDailySpend }
  }, [transactions, bills, isPaid])

  const isHealthy = lowestBalance >= 0
  const trend = projected30 - currentBalance
  const gradientId = 'bfcGrad'
  const lineColor = isHealthy ? '#00796b' : '#ba1a1a'
  const fillTop = isHealthy ? 'rgba(0,121,107,0.28)' : 'rgba(186,26,26,0.22)'
  const fillBot = 'rgba(0,0,0,0)'
  const minY = Math.min(lowestBalance * 1.15, -100)

  return (
    <div className={`${styles.card}`}>
      {/* Coloured header band */}
      <div className={`${styles.band} ${isHealthy ? styles.bandHealthy : styles.bandWarning}`}>
        <div className={styles.bandStats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Balance now</span>
            <span className={styles.statValue}>{fmtSigned(currentBalance)}</span>
          </div>
          <div className={styles.arrow}>→</div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>In 30 days</span>
            <span className={`${styles.statValue} ${isHealthy ? styles.statPositive : styles.statNegative}`}>
              {fmtSigned(projected30)}
            </span>
          </div>
          <div className={styles.badges}>
            <span className={`${styles.badge} ${trend >= 0 ? styles.badgeUp : styles.badgeDown}`}>
              {trend >= 0 ? '▲' : '▼'} {fmt(Math.abs(trend))}
            </span>
            {!isHealthy && (
              <span className={styles.badgeWarn}>⚠ Goes negative</span>
            )}
          </div>
        </div>
        <p className={styles.dailyNote}>~{fmt(avgDailySpend)}/day typical spend · {billEvents.length} bill{billEvents.length !== 1 ? 's' : ''} due</p>
      </div>

      {/* Chart */}
      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height={190}>
          <AreaChart data={chartData} margin={{ left: 4, right: 16, top: 16, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={fillTop} />
                <stop offset="100%" stopColor={fillBot} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              fontSize={10}
              tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => `£${Math.round(v / 1000) > 0 ? Math.round(v / 1000) + 'k' : Math.round(v)}`}
              fontSize={10}
              width={40}
              domain={[minY < 0 ? minY : 'auto', 'auto']}
              tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(v: number) => [fmtSigned(v), 'Balance']}
              contentStyle={{
                borderRadius: 12,
                fontSize: 12,
                background: 'var(--md-sys-color-surface-container)',
                border: 'none',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
              labelStyle={{ fontWeight: 600, color: 'var(--md-sys-color-on-surface)' }}
            />
            <ReferenceLine y={0} stroke="var(--md-sys-color-outline-variant)" strokeDasharray="6 3" strokeWidth={1.5} />
            <Area
              type="monotoneX"
              dataKey="balance"
              stroke={lineColor}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${gradientId})`}
              dot={<BillDot />}
              activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: lineColor }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bill pills */}
      {billEvents.length > 0 && (
        <div className={styles.pills}>
          {billEvents.map((e) => (
            <div key={e.xLabel + e.label} className={styles.pill}>
              <span className={styles.pillDot} />
              <span className={styles.pillDate}>{e.xLabel}</span>
              <span className={styles.pillName}>{e.label}</span>
              <span className={styles.pillAmt}>−{fmt(e.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
