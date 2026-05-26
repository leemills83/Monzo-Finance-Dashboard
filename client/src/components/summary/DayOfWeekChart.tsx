import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import type { Transaction } from '../../types'
import styles from './DayOfWeekChart.module.css'

interface Props {
  transactions: Transaction[]
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

// Mon=0 … Sun=6 (display order)
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
// JS getDay() → display index: Sun(0)→6, Mon(1)→0, Tue(2)→1, …, Sat(6)→5
const JS_TO_DISPLAY = [6, 0, 1, 2, 3, 4, 5]

export function DayOfWeekChart({ transactions }: Props) {
  const { chartData, peakDay } = useMemo(() => {
    const now = new Date()
    const ninetyDaysAgo = new Date(now)
    ninetyDaysAgo.setDate(now.getDate() - 90)
    const ninetyAgoStr = ninetyDaysAgo.toISOString().split('T')[0]

    const spends = transactions.filter((t) => t.amount < 0 && t.date >= ninetyAgoStr)

    // JS day → { total, count }
    const byDay: { total: number; count: number }[] = Array.from({ length: 7 }, () => ({ total: 0, count: 0 }))

    for (const t of spends) {
      const d = new Date(t.date)
      if (isNaN(d.getTime())) continue
      const jsDay = d.getDay()
      byDay[jsDay].total += Math.abs(t.amount)
      byDay[jsDay].count++
    }

    // Build Mon–Sun display order
    const chartData = DAY_LABELS.map((label, displayIdx) => {
      // Find the JS day that maps to this display index
      const jsDay = JS_TO_DISPLAY.indexOf(displayIdx)
      const { total, count } = byDay[jsDay]
      return {
        day: label,
        avg: count > 0 ? Math.round((total / count) * 100) / 100 : 0,
        total: Math.round(total * 100) / 100,
        txCount: count,
      }
    })

    const peakDay = chartData.reduce((a, b) => (a.avg >= b.avg ? a : b), chartData[0])

    return { chartData, peakDay }
  }, [transactions])

  // Today's day of week in display index
  const todayDisplay = JS_TO_DISPLAY[new Date().getDay()]

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>Spending by Day of Week</h2>
          <p className={styles.sub}>Average spend per transaction, last 90 days</p>
        </div>
        {peakDay.avg > 0 && (
          <div className={styles.badge}>
            📈 Peak: <strong>{peakDay.day}</strong>
          </div>
        )}
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4} />
          <XAxis
            dataKey="day"
            fontSize={11}
            tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <YAxis
            tickFormatter={(v) => `£${v}`}
            fontSize={10}
            width={50}
            tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <Tooltip
            formatter={(v: number, _name: string, props: { payload?: { txCount?: number } }) => [
              `${fmt(v)} avg · ${props.payload?.txCount ?? 0} transactions`,
              'Avg spend',
            ]}
            contentStyle={{ borderRadius: 8, fontSize: 12 }}
          />
          <Bar dataKey="avg" radius={[5, 5, 0, 0]}>
            {chartData.map((entry, i) => {
              const isPeak = entry.day === peakDay.day && peakDay.avg > 0
              const isToday = i === todayDisplay
              const fill = isPeak
                ? '#c62828'
                : isToday
                  ? 'var(--md-sys-color-primary)'
                  : 'var(--md-sys-color-secondary-container)'
              return <Cell key={i} fill={fill} />
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.dot} style={{ background: 'var(--md-sys-color-primary)' }} /> Today
        </span>
        <span className={styles.legendItem}>
          <span className={styles.dot} style={{ background: '#c62828' }} /> Highest day
        </span>
      </div>
    </div>
  )
}
