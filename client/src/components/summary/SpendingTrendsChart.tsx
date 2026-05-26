import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { format, subDays, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval, startOfWeek, startOfMonth } from 'date-fns'
import type { Transaction } from '../../types'
import { FilterChips } from '../shared/FilterChips'
import styles from './SpendingTrendsChart.module.css'

interface Props {
  transactions: Transaction[]
}

type Granularity = 'daily' | 'weekly' | 'monthly'
type Range = '30d' | '90d' | '6m' | '1y'

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function SpendingTrendsChart({ transactions }: Props) {
  const [granularity, setGranularity] = useState<Granularity>('weekly')
  const [range, setRange] = useState<Range>('90d')

  const rangeChips = [
    { label: '30 days', value: '30d', active: range === '30d' },
    { label: '90 days', value: '90d', active: range === '90d' },
    { label: '6 months', value: '6m', active: range === '6m' },
    { label: '1 year', value: '1y', active: range === '1y' },
  ]

  const granularityChips = [
    { label: 'Daily', value: 'daily', active: granularity === 'daily' },
    { label: 'Weekly', value: 'weekly', active: granularity === 'weekly' },
    { label: 'Monthly', value: 'monthly', active: granularity === 'monthly' },
  ]

  const chartData = useMemo(() => {
    const now = new Date()
    const daysMap: Record<string, number> = { '30d': 30, '90d': 90, '6m': 180, '1y': 365 }
    const fromDate = subDays(now, daysMap[range])

    const filtered = transactions.filter((t) => { const d = new Date(t.date); return !isNaN(d.getTime()) && d >= fromDate })

    if (granularity === 'daily') {
      const days = eachDayOfInterval({ start: fromDate, end: now })
      return days.map((day) => {
        const key = format(day, 'yyyy-MM-dd')
        const dayTx = filtered.filter((t) => t.date === key)
        return {
          label: format(day, 'dd MMM'),
          spending: Math.round(dayTx.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0) * 100) / 100,
          income: Math.round(dayTx.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0) * 100) / 100,
        }
      })
    }

    if (granularity === 'weekly') {
      const weeks = eachWeekOfInterval({ start: fromDate, end: now }, { weekStartsOn: 1 })
      return weeks.map((week) => {
        const weekStart = startOfWeek(week, { weekStartsOn: 1 })
        const weekKey = format(weekStart, 'yyyy-MM-dd')
        const weekEnd = format(new Date(weekStart.getTime() + 6 * 86400000), 'yyyy-MM-dd')
        const weekTx = filtered.filter((t) => t.date >= weekKey && t.date <= weekEnd)
        return {
          label: format(weekStart, 'dd MMM'),
          spending: Math.round(weekTx.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0) * 100) / 100,
          income: Math.round(weekTx.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0) * 100) / 100,
        }
      })
    }

    // monthly
    const months = eachMonthOfInterval({ start: fromDate, end: now })
    return months.map((month) => {
      const monthStart = format(startOfMonth(month), 'yyyy-MM-dd')
      const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1)
      const monthEnd = format(new Date(nextMonth.getTime() - 86400000), 'yyyy-MM-dd')
      const monthTx = filtered.filter((t) => t.date >= monthStart && t.date <= monthEnd)
      return {
        label: format(month, 'MMM yy'),
        spending: Math.round(monthTx.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0) * 100) / 100,
        income: Math.round(monthTx.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0) * 100) / 100,
      }
    })
  }, [transactions, granularity, range])

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <h2 className={styles.heading}>Spending Trends</h2>
        <div className={styles.controls}>
          <FilterChips
            chips={granularityChips}
            onSelect={(v) => setGranularity(v as Granularity)}
          />
          <FilterChips
            chips={rangeChips}
            onSelect={(v) => setRange(v as Range)}
          />
        </div>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" fontSize={11} tick={{ fill: '#707973' }} />
          <YAxis tickFormatter={(v) => `£${v}`} fontSize={11} tick={{ fill: '#707973' }} />
          <Tooltip
            formatter={(v: number, name: string) => [fmt(v), name === 'spending' ? 'Spending' : 'Income']}
            contentStyle={{ borderRadius: 8, fontSize: 12 }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            formatter={(v) => (v === 'spending' ? 'Spending' : 'Income')}
          />
          <Line type="monotone" dataKey="spending" stroke="#c62828" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="income" stroke="#2e7d32" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
