import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import type { SavingsAccount } from '../../types'
import styles from './BalanceHistoryChart.module.css'

// Accepts pre-computed data from getBalanceTimeSeries()
interface ChartProps {
  accounts: SavingsAccount[]
  data: Array<Record<string, number | string>>
}

const COLOUR_VARIANTS = [
  '#00796b', '#3949ab', '#2e7d32', '#f57c00', '#7b1fa2', '#e64a19', '#0288d1',
]

function fmtGbp(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)
}

export function BalanceHistoryChart({ accounts, data }: ChartProps) {
  const hasData = data.length >= 2

  const accountsWithData = useMemo(
    () => accounts.filter((a) => data.some((d) => a.id in d)),
    [accounts, data]
  )

  if (!hasData || accountsWithData.length === 0) {
    return (
      <div className={`md3-card ${styles.card}`}>
        <h2 className={styles.heading}>Balance History</h2>
        <p className={styles.empty}>
          Add value updates or contributions to see your balance history here.
        </p>
      </div>
    )
  }

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Balance History</h2>
      <p className={styles.sub}>All accounts in GBP</p>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.5} />
          <XAxis dataKey="date" fontSize={11} tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }} />
          <YAxis
            tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
            fontSize={11}
            tick={{ fill: 'var(--md-sys-color-on-surface-variant)' }}
          />
          <Tooltip
            formatter={(v: number, name: string) => {
              const acc = accounts.find((a) => a.id === name)
              return [fmtGbp(v), acc?.name ?? name]
            }}
            contentStyle={{ borderRadius: 8, fontSize: 12 }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11 }}
            formatter={(id) => accounts.find((a) => a.id === id)?.name ?? id}
          />
          {accountsWithData.map((acc, i) => (
            <Line
              key={acc.id}
              type="monotone"
              dataKey={acc.id}
              stroke={COLOUR_VARIANTS[i % COLOUR_VARIANTS.length]}
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
