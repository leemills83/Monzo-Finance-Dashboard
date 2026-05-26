import { useMemo } from 'react'
import type { Transaction, SavingsContribution, SavingsAccount } from '../../types'
import { getPeriodStartISO, getNextPayDayISO } from '../../hooks/usePaidBills'
import styles from './SavingsRateCard.module.css'

interface Props {
  transactions: Transaction[]
  contributions: SavingsContribution[]
  accounts: SavingsAccount[]
  salaryDay: number
  salaryLastWorkingDay?: boolean
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)
}

/** Names (lowercase substrings) that identify pot-saving transfers */
const POT_PATTERNS = ['savings pot', 'saving', 'savings challenge', 'pot', 'isa']

/** Exclusions — pots that are NOT savings (e.g. bills management) */
const POT_EXCLUSIONS = ['bills pot']

function isPotSaving(tx: Transaction): boolean {
  const name = (tx.name || tx.description || '').toLowerCase()
  return (
    tx.amount < 0 &&
    POT_PATTERNS.some((p) => name.includes(p)) &&
    !POT_EXCLUSIONS.some((e) => name.includes(e))
  )
}

export function SavingsRateCard({ transactions, contributions, accounts, salaryDay, salaryLastWorkingDay = false }: Props) {
  const { income, potSavings, appSavings, appBreakdown, totalSavings, rate, periodLabel, potBreakdown } = useMemo(() => {
    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)
    const nextPayDay = getNextPayDayISO(salaryDay, salaryLastWorkingDay)

    const periodTxs = transactions.filter((t) => t.date >= periodStart && t.date < nextPayDay)

    // Income = all credits this period
    const income = periodTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)

    // Pot savings = transfers TO savings pots (debits with pot patterns)
    const potTxs = periodTxs.filter(isPotSaving)
    const potSavings = potTxs.reduce((s, t) => s + Math.abs(t.amount), 0)

    // Aggregate pot savings by name for breakdown
    const potMap = new Map<string, number>()
    for (const tx of potTxs) {
      const name = tx.name || tx.description || 'Pot'
      potMap.set(name, (potMap.get(name) ?? 0) + Math.abs(tx.amount))
    }
    const potBreakdown = Array.from(potMap.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)

    // App savings = contributions to tracked savings accounts this period, broken down by account
    const appMap = new Map<string, number>()
    for (const c of contributions) {
      if (c.type !== 'contribution') continue
      if (c.date < periodStart || c.date >= nextPayDay) continue
      const acc = accounts.find((a) => a.id === c.accountId)
      if (!acc) continue
      appMap.set(acc.name, (appMap.get(acc.name) ?? 0) + c.amount)
    }
    const appBreakdown = Array.from(appMap.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
    const appSavings = appBreakdown.reduce((s, a) => s + a.amount, 0)

    const totalSavings = potSavings + appSavings
    const rate = income > 0 ? (totalSavings / income) * 100 : 0

    const startDate = new Date(periodStart)
    const endDate = new Date(nextPayDay)
    endDate.setDate(endDate.getDate() - 1)
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
    const periodLabel = `${startDate.toLocaleDateString('en-GB', opts)} – ${endDate.toLocaleDateString('en-GB', opts)}`

    return { income, potSavings, appSavings, appBreakdown, totalSavings, rate, periodLabel, potBreakdown }
  }, [transactions, contributions, accounts, salaryDay, salaryLastWorkingDay])

  const rateColour = rate >= 20 ? '#2e7d32' : rate >= 10 ? '#f57c00' : 'var(--md-sys-color-error)'
  const rateLabel = rate >= 20 ? 'Great' : rate >= 10 ? 'OK' : 'Low'

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>Savings Rate</h2>
          <p className={styles.period}>{periodLabel}</p>
        </div>
        <div className={styles.rateBadge} style={{ color: rateColour, borderColor: rateColour }}>
          {rateLabel}
        </div>
      </div>

      <div className={styles.rateDisplay}>
        <span className={styles.rateNum} style={{ color: rateColour }}>
          {rate.toFixed(1)}%
        </span>
        <span className={styles.rateOf}>of income</span>
      </div>

      <div className={styles.barWrap}>
        <div className={styles.bar}>
          <div className={styles.barFill} style={{ width: `${Math.min(100, rate)}%`, background: rateColour }} />
        </div>
        <span className={styles.barLabel}>20% target</span>
      </div>

      <div className={styles.rows}>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Income this period</span>
          <span className={`${styles.rowVal} amount--credit`}>{fmt(income)}</span>
        </div>

        {potBreakdown.map(({ name, amount }) => (
          <div key={name} className={`${styles.row} ${styles.rowIndent}`}>
            <span className={styles.rowLabel}>🏦 {name}</span>
            <span className={styles.rowVal}>{fmt(amount)}</span>
          </div>
        ))}

        {appBreakdown.map(({ name, amount }) => (
          <div key={name} className={`${styles.row} ${styles.rowIndent}`}>
            <span className={styles.rowLabel}>📈 {name}</span>
            <span className={styles.rowVal}>{fmt(amount)}</span>
          </div>
        ))}

        <div className={`${styles.row} ${styles.rowTotal}`}>
          <span className={styles.rowLabel}>Total saved</span>
          <span className={`${styles.rowVal} ${styles.rowValBold}`}>{fmt(totalSavings)}</span>
        </div>
      </div>
    </div>
  )
}
