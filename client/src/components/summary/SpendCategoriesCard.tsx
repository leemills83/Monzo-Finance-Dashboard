import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { Transaction } from '../../types'
import styles from './SpendCategoriesCard.module.css'

interface Props {
  transactions: Transaction[]
}

const COLOURS = [
  '#00796b', '#3949ab', '#f57c00', '#c62828', '#6a1b9a',
  '#00838f', '#2e7d32', '#f9a825', '#4527a0', '#d84315',
]

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

export function SpendCategoriesCard({ transactions }: Props) {
  const barData = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    const spends = transactions.filter((t) => t.amount < 0 && t.date >= monthStart)

    const catMap = new Map<string, number>()
    for (const t of spends) {
      const cat = t.category || 'Uncategorised'
      catMap.set(cat, (catMap.get(cat) ?? 0) + Math.abs(t.amount))
    }

    return Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, value]) => ({
        category: name.length > 14 ? name.slice(0, 14) + '…' : name,
        amount: Math.round(value * 100) / 100,
      }))
  }, [transactions])

  if (barData.length === 0) {
    return (
      <div className={`md3-card ${styles.card}`}>
        <h2 className={styles.heading}>Spending by Category</h2>
        <p className={styles.empty}>No spending data for this month.</p>
      </div>
    )
  }

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Spending by Category</h2>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={barData} layout="vertical" margin={{ left: 0, right: 24, top: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={(v) => `£${v}`} fontSize={11} />
          <YAxis type="category" dataKey="category" fontSize={11} width={90} />
          <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
          <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
            {barData.map((_, i) => (
              <Cell key={i} fill={COLOURS[i % COLOURS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
