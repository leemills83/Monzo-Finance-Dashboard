import { useState } from 'react'
import type { SavingsAccount, SavingsContribution } from '../../types'
import { setSekRateManual, getSekRateMeta } from '../../hooks/useSavingsAccounts'
import styles from './AccountCard.module.css'

interface Props {
  account: SavingsAccount
  balance: number           // native currency
  contributionsTotal: number
  history: SavingsContribution[]
  sekToGbp: number
  onManage: () => void
  onRefreshRate: () => void
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>
  isDragging?: boolean
}

const TYPE_COLOURS: Record<string, string> = {
  ISA: '#00796b',
  Pension: '#3949ab',
  Savings: '#2e7d32',
  Other: '#f57c00',
}

const TYPE_ICONS: Record<string, string> = {
  ISA: '💼',
  Pension: '🏦',
  Savings: '💰',
  Other: '📊',
}

// Additional rate taxpayer SIPP relief constants
const BASIC_RELIEF_RATE = 0.20
const ADDITIONAL_RATE = 0.45

function fmtGbp(n: number, dp = 2) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: dp }).format(n)
}

function fmtSek(n: number) {
  return new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(n)
}

/** Annualised growth rate (CAGR) between two points */
function calcCAGR(startVal: number, endVal: number, startMs: number, endMs: number): number | null {
  if (startVal <= 0 || endVal <= 0) return null
  const years = (endMs - startMs) / (365.25 * 24 * 60 * 60 * 1000)
  if (years < 0.1) return null
  return Math.pow(endVal / startVal, 1 / years) - 1
}

export function AccountCard({
  account,
  balance,
  contributionsTotal,
  history,
  sekToGbp,
  onManage,
  onRefreshRate,
  dragHandleProps,
  isDragging,
}: Props) {
  const [editingRate, setEditingRate] = useState(false)
  const [rateInput, setRateInput] = useState('')

  const colour = TYPE_COLOURS[account.type] ?? '#607d8b'
  const icon = TYPE_ICONS[account.type] ?? '📊'
  const isSek = account.currency === 'SEK'
  const balanceGbp = isSek ? balance * sekToGbp : balance
  const rateMeta = isSek ? getSekRateMeta() : null

  // Growth since tracking started (GBP)
  const growthGbp = account.isGrowthOnly
    ? (balance - account.startingBalance) * (isSek ? sekToGbp : 1)
    : balanceGbp - account.startingBalance - contributionsTotal

  // CAGR for growth-only accounts with history
  const cagr = (() => {
    if (!account.isGrowthOnly || history.length === 0) return null
    const updates = history.filter((c) => c.type === 'value_update').sort((a, b) => a.createdAt - b.createdAt)
    if (updates.length === 0) return null
    const earliest = updates[0]
    const latest = updates[updates.length - 1]
    return calcCAGR(account.startingBalance, balance, account.createdAt, new Date(latest.date).getTime() || latest.createdAt)
  })()

  // SIPP relief preview (additional rate: 45%)
  const sippRelief = account.type === 'Pension' && !account.isGrowthOnly
    ? (() => {
        const sample = 1000
        const gross = sample / (1 - BASIC_RELIEF_RATE)  // £1,250
        const extraRelief = (ADDITIONAL_RATE - BASIC_RELIEF_RATE) * gross
        const netCost = sample - extraRelief
        return { sample, gross, extraRelief, netCost }
      })()
    : null

  // Progress bar
  const totalIn = account.isGrowthOnly
    ? account.startingBalance
    : account.startingBalance + contributionsTotal
  const startingPct = totalIn > 0 ? Math.min(100, (account.startingBalance / totalIn) * 100) : 100

  const handleRateSave = () => {
    const r = parseFloat(rateInput)
    if (!isNaN(r) && r > 0) {
      setSekRateManual(r / 100) // convert from pence to rate (e.g. 7.3p = 0.073)
      onRefreshRate()
    }
    setEditingRate(false)
    setRateInput('')
  }

  return (
    <div className={`md3-card ${styles.card} ${isDragging ? styles.dragging : ''}`}>
      {/* Drag handle */}
      <div className={styles.dragHandle} {...dragHandleProps} title="Drag to reorder">
        ⠿
      </div>

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.badges}>
            <span className={styles.typeBadge} style={{ background: colour }}>{account.type}</span>
            {isSek && <span className={styles.currencyBadge}>SEK</span>}
            {account.isGrowthOnly && <span className={styles.growthBadge}>Growth only</span>}
          </div>
          <h3 className={styles.name}>{account.name}</h3>
          <p className={styles.provider}>{account.provider}</p>
        </div>
        <div className={styles.icon} style={{ background: colour }}>{icon}</div>
      </div>

      {/* Balance */}
      {isSek ? (
        <div className={styles.balanceSek}>
          <p className={styles.balanceNative}>{fmtSek(balance)}</p>
          <div className={styles.balanceConverted}>
            <span>≈ {fmtGbp(balanceGbp)}</span>
            {editingRate ? (
              <span className={styles.rateEdit}>
                <input
                  className={styles.rateInput}
                  type="number"
                  step="0.01"
                  placeholder={String((sekToGbp * 100).toFixed(2))}
                  value={rateInput}
                  onChange={(e) => setRateInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRateSave()}
                  autoFocus
                />
                <span className={styles.rateUnit}>p/SEK</span>
                <button className={styles.rateSaveBtn} onClick={handleRateSave}>✓</button>
                <button className={styles.rateCancelBtn} onClick={() => setEditingRate(false)}>✕</button>
              </span>
            ) : (
              <button
                className={`${styles.rateHint} ${rateMeta?.isManual ? styles.rateManual : ''}`}
                onClick={() => setEditingRate(true)}
                title={rateMeta?.isManual ? `Manual rate — reverts automatically` : 'Click to override rate'}
              >
                {rateMeta?.isManual ? '✏️' : ''} {(sekToGbp * 100).toFixed(2)}p/SEK
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className={styles.balance}>{fmtGbp(balanceGbp)}</p>
      )}

      {/* Stats */}
      <div className={styles.stats}>
        {account.aer > 0 && (
          <div className={styles.stat}>
            <span className={styles.statLabel}>AER</span>
            <span className={`${styles.statValue} ${styles.statGreen}`}>{account.aer}%</span>
          </div>
        )}
        {!account.isGrowthOnly && (
          <div className={styles.stat}>
            <span className={styles.statLabel}>New deposits</span>
            <span className={styles.statValue}>{fmtGbp(contributionsTotal)}</span>
          </div>
        )}
        {account.isGrowthOnly && (
          <div className={styles.stat}>
            <span className={styles.statLabel}>Starting value</span>
            <span className={styles.statValue}>{isSek ? fmtSek(account.startingBalance) : fmtGbp(account.startingBalance)}</span>
          </div>
        )}
        <div className={styles.stat}>
          <span className={styles.statLabel}>Growth</span>
          <span className={`${styles.statValue} ${growthGbp >= 0 ? styles.statGreen : styles.statRed}`}>
            {growthGbp >= 0 ? '+' : ''}{fmtGbp(growthGbp)}
          </span>
        </div>
        {cagr !== null && (
          <div className={styles.stat}>
            <span className={styles.statLabel}>Ann. return</span>
            <span className={`${styles.statValue} ${cagr >= 0 ? styles.statGreen : styles.statRed}`}>
              {cagr >= 0 ? '+' : ''}{(cagr * 100).toFixed(1)}% p.a.
            </span>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {!account.isGrowthOnly && contributionsTotal > 0 && (
        <>
          <div className={styles.progressBar}>
            <div className={styles.progressStart} style={{ width: `${startingPct}%`, background: colour }} />
            <div className={styles.progressContrib} style={{ width: `${100 - startingPct}%` }} />
          </div>
          <div className={styles.progressLabels}>
            <span>Opening balance</span>
            <span>New deposits</span>
          </div>
        </>
      )}

      {/* AER interest projection */}
      {account.aer > 0 && (
        <p className={styles.aerHint}>
          ~{fmtGbp(balanceGbp * (account.aer / 100))} interest/year at {account.aer}% AER
        </p>
      )}

      {/* SIPP relief hint */}
      {sippRelief && (
        <div className={styles.sippHint}>
          <strong>Additional rate relief:</strong> £{sippRelief.sample.toLocaleString()} personal →
          £{sippRelief.gross.toLocaleString()} in pension · claim back £{sippRelief.extraRelief.toFixed(0)} via self-assessment
          <span className={styles.sippNet}> (net cost: £{sippRelief.netCost.toFixed(0)})</span>
        </div>
      )}

      <button className={styles.manageBtn} onClick={onManage}>Manage</button>
    </div>
  )
}
