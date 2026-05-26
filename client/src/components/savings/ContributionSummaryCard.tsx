import { useMemo } from 'react'
import type { SavingsAccount, SavingsContribution } from '../../types'
import { getTaxYearStart, getPrevTaxYearRange, getTaxYearLabel } from '../../utils/taxYear'
import styles from './ContributionSummaryCard.module.css'

interface Props {
  accounts: SavingsAccount[]
  contributions: SavingsContribution[]
  sekToGbp: number
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)
}

export function ContributionSummaryCard({ accounts, contributions, sekToGbp }: Props) {
  const { rows, thisTotal, prevTotal, taxYearLabel, prevLabel } = useMemo(() => {
    const thisStart = getTaxYearStart()
    const { start: prevStart, end: prevEnd } = getPrevTaxYearRange()
    const taxYearLabel = getTaxYearLabel()
    const prevLabel = getTaxYearLabel(prevStart)

    const rows = accounts
      .filter((a) => !a.isGrowthOnly)
      .map((acc) => {
        const isSek = acc.currency === 'SEK'
        const toGbp = (n: number) => (isSek ? n * sekToGbp : n)

        const thisYear = contributions
          .filter((c) => c.accountId === acc.id && c.type === 'contribution' && new Date(c.date) >= thisStart)
          .reduce((s, c) => s + c.amount, 0)

        const prevYear = contributions
          .filter((c) => {
            const d = new Date(c.date)
            return c.accountId === acc.id && c.type === 'contribution' && d >= prevStart && d <= prevEnd
          })
          .reduce((s, c) => s + c.amount, 0)

        // For ISA: also include taxYearStartContrib in thisYear
        const thisYearWithStart = acc.type === 'ISA' ? thisYear + acc.taxYearStartContrib : thisYear

        return {
          id: acc.id,
          name: acc.name,
          type: acc.type,
          thisYear: toGbp(thisYearWithStart),
          prevYear: toGbp(prevYear),
        }
      })

    const thisTotal = rows.reduce((s, r) => s + r.thisYear, 0)
    const prevTotal = rows.reduce((s, r) => s + r.prevYear, 0)

    return { rows, thisTotal, prevTotal, taxYearLabel, prevLabel }
  }, [accounts, contributions, sekToGbp])

  const change = thisTotal - prevTotal
  const changePct = prevTotal > 0 ? ((change / prevTotal) * 100).toFixed(0) : null

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <h2 className={styles.heading}>Annual Contributions</h2>
        <div className={styles.totals}>
          <div className={styles.totalCol}>
            <span className={styles.totalLabel}>{taxYearLabel}</span>
            <span className={styles.totalAmt}>{fmt(thisTotal)}</span>
          </div>
          {prevTotal > 0 && (
            <div className={styles.totalCol}>
              <span className={styles.totalLabel}>{prevLabel}</span>
              <span className={`${styles.totalAmt} ${styles.totalAmtMuted}`}>{fmt(prevTotal)}</span>
            </div>
          )}
        </div>
      </div>

      {changePct !== null && (
        <div className={`${styles.changeBadge} ${change >= 0 ? styles.changeUp : styles.changeDown}`}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(Number(changePct))}% vs {prevLabel}
        </div>
      )}

      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.th}>Account</th>
            <th className={styles.thNum}>{taxYearLabel}</th>
            {prevTotal > 0 && <th className={styles.thNum}>{prevLabel}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={styles.tr}>
              <td className={styles.td}>
                <span className={`${styles.typeDot} ${styles[`dot${r.type}`]}`} />
                {r.name}
              </td>
              <td className={styles.tdNum}>{r.thisYear > 0 ? fmt(r.thisYear) : '—'}</td>
              {prevTotal > 0 && <td className={`${styles.tdNum} ${styles.tdMuted}`}>{r.prevYear > 0 ? fmt(r.prevYear) : '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
