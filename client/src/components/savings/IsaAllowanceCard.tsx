import { useMemo } from 'react'
import type { SavingsAccount, SavingsContribution } from '../../types'
import { getTaxYearStart, getTaxYearLabel, ISA_ANNUAL_ALLOWANCE } from '../../utils/taxYear'
import styles from './IsaAllowanceCard.module.css'

interface Props {
  accounts: SavingsAccount[]
  contributions: SavingsContribution[]
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2 }).format(n)
}

export function IsaAllowanceCard({ accounts, contributions }: Props) {
  const { used, flexible, remaining, taxYearLabel, isaAccount } = useMemo(() => {
    const taxYearStart = getTaxYearStart()
    const taxYearLabel = getTaxYearLabel()

    // Only include the user's own ISA (exclude spouse/partner accounts)
    const myIsa = accounts.find((a) => a.type === 'ISA' && !a.isaExcludeFromAllowance)
    if (!myIsa) return { used: 0, flexible: 0, remaining: ISA_ANNUAL_ALLOWANCE, taxYearLabel, isaAccount: null }

    // Contributions made through the app since 6 April this year
    const appContribs = contributions
      .filter(
        (c) =>
          c.accountId === myIsa.id &&
          c.type === 'contribution' &&
          new Date(c.date) >= taxYearStart
      )
      .reduce((s, c) => s + c.amount, 0)

    // Total subscribed = pre-tracking amount + in-app contributions
    const totalSubscribed = myIsa.taxYearStartContrib + appContribs

    // For flexible ISAs, available = allowance - net new subscriptions + replaceable
    const used = totalSubscribed
    const flexible = myIsa.isFlexibleIsa ? myIsa.taxYearFlexibleBalance : 0
    const remaining = Math.max(0, ISA_ANNUAL_ALLOWANCE - used + flexible)

    return { used, flexible, remaining, taxYearLabel, isaAccount: myIsa }
  }, [accounts, contributions])

  if (!isaAccount) return null

  const usedPct = Math.min(100, (used / ISA_ANNUAL_ALLOWANCE) * 100)
  const flexPct = isaAccount.isFlexibleIsa
    ? Math.min(100 - usedPct, (flexible / ISA_ANNUAL_ALLOWANCE) * 100)
    : 0

  const isNearLimit = used / ISA_ANNUAL_ALLOWANCE > 0.85
  const isAtLimit = used >= ISA_ANNUAL_ALLOWANCE

  return (
    <div className={`md3-card ${styles.card}`}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.heading}>ISA Allowance</h2>
          <p className={styles.sub}>Tax year {taxYearLabel} · {isaAccount.name}</p>
        </div>
        <div className={`${styles.statusBadge} ${isAtLimit ? styles.badgeFull : isNearLimit ? styles.badgeWarning : styles.badgeOk}`}>
          {isAtLimit ? 'Full' : isNearLimit ? 'Nearly full' : 'Available'}
        </div>
      </div>

      {/* Big remaining figure */}
      <div className={styles.remaining}>
        <span className={styles.remainingLabel}>Available to subscribe</span>
        <span className={`${styles.remainingAmount} ${isAtLimit ? styles.remainingFull : ''}`}>
          {fmt(remaining)}
        </span>
      </div>

      {/* Progress bar */}
      <div className={styles.progressWrap}>
        <div className={styles.progressBar}>
          <div className={`${styles.progressUsed} ${isNearLimit ? styles.progressWarn : ''}`} style={{ width: `${usedPct}%` }} />
          {flexPct > 0 && (
            <div className={styles.progressFlex} style={{ width: `${flexPct}%`, left: `${usedPct}%` }} />
          )}
        </div>
        <div className={styles.progressLabels}>
          <span>{fmt(used)} used</span>
          <span>{fmt(ISA_ANNUAL_ALLOWANCE)} limit</span>
        </div>
      </div>

      {/* Breakdown rows */}
      <div className={styles.rows}>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Annual allowance</span>
          <span className={styles.rowVal}>{fmt(ISA_ANNUAL_ALLOWANCE)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Subscribed this year</span>
          <span className={styles.rowVal}>{fmt(used)}</span>
        </div>
        {isaAccount.isFlexibleIsa && flexible > 0 && (
          <div className={`${styles.row} ${styles.rowFlex}`}>
            <span className={styles.rowLabel}>Flexible headroom <span className={styles.flexTag}>Flexible ISA</span></span>
            <span className={styles.rowVal}>+{fmt(flexible)}</span>
          </div>
        )}
        <div className={`${styles.row} ${styles.rowHighlight}`}>
          <span className={styles.rowLabel}>Remaining</span>
          <span className={`${styles.rowVal} ${styles.rowValBold}`}>{fmt(remaining)}</span>
        </div>
      </div>

      {isaAccount.isFlexibleIsa && (
        <p className={styles.flexNote}>
          💡 Flexible ISA — withdrawn funds can be re-subscribed without using additional allowance
        </p>
      )}
    </div>
  )
}
