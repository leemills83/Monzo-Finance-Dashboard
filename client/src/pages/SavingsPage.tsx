import { useState, useMemo, useRef, useEffect } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  ReferenceLine,
} from 'recharts'
import { useSavingsAccounts } from '../hooks/useSavingsAccounts'
import { useTransactions } from '../hooks/useTransactions'
import { useSettings } from '../hooks/useSettings'
import { AccountCard } from '../components/savings/AccountCard'
import { AccountManageDialog } from '../components/savings/AccountManageDialog'
import { AddAccountDialog } from '../components/savings/AddAccountDialog'
import { IsaAllowanceCard } from '../components/savings/IsaAllowanceCard'
import { ContributionSummaryCard } from '../components/savings/ContributionSummaryCard'
import { BalanceHistoryChart } from '../components/savings/BalanceHistoryChart'
import { SavingsRateCard } from '../components/savings/SavingsRateCard'
import { SkeletonCard } from '../components/shared/LoadingOverlay'
import type { SavingsAccount } from '../types'
import styles from './SavingsPage.module.css'

function fmtGbp(n: number, dp = 0) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: dp }).format(n)
}

// Each slice gets its own colour — spread evenly across the colour wheel so
// accounts of the same type (e.g. two ISAs) are still clearly distinguishable.
const PIE_COLOURS = [
  '#1e88e5', // blue
  '#e53935', // red
  '#43a047', // green
  '#fb8c00', // amber
  '#8e24aa', // purple
  '#00acc1', // cyan
  '#f4511e', // deep orange
  '#6d4c41', // brown
]

const RETIREMENT_KEY = 'finance_retirement_target'
const PORTFOLIO_CACHE_KEY = 'finance_portfolio_total_gbp'
const BASELINE_KEY = 'finance_portfolio_baseline'

interface RetirementTarget { amount: number; year: number }
interface PortfolioBaseline { balance: number; date: string }

export function SavingsPage() {
  const {
    accounts, contributions, sekToGbp, isLoading,
    getBalance, getContributionsTotal, getHistory, getBalanceTimeSeries,
    addAccount, removeAccount, updateAccount, addContribution, removeLastEntry, removeLastOfType,
    reorderAccounts, refreshSekRate,
  } = useSavingsAccounts()

  const { transactions } = useTransactions()
  const { salaryDay, salaryLastWorkingDay } = useSettings()

  const [managingAccount, setManagingAccount] = useState<SavingsAccount | null>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)

  // Retirement target (persisted in localStorage)
  const [retirementTarget, setRetirementTarget] = useState<RetirementTarget>(() => {
    const saved = localStorage.getItem(RETIREMENT_KEY)
    return saved ? JSON.parse(saved) : { amount: 0, year: 0 }
  })
  const [editingTarget, setEditingTarget] = useState(false)
  const [targetAmtInput, setTargetAmtInput] = useState('')
  const [targetYearInput, setTargetYearInput] = useState('')

  // Portfolio growth baseline (persisted in localStorage)
  const [baseline, setBaseline] = useState<PortfolioBaseline>(() => {
    const saved = localStorage.getItem(BASELINE_KEY)
    return saved ? JSON.parse(saved) : { balance: 0, date: '' }
  })
  const [editingBaseline, setEditingBaseline] = useState(false)
  const [baselineBalInput, setBaselineBalInput] = useState('')
  const [baselineDateInput, setBaselineDateInput] = useState('')

  // Drag-and-drop state
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const dragCounter = useRef(0)

  // Assumed annual growth rates for accounts without a set AER
  const ASSUMED_RATES: Record<string, number> = { ISA: 0.036, Pension: 0.07, Savings: 0.03, Other: 0.03 }

  // Aggregate totals (GBP)
  const { totalBalanceGbp, totalContributionsGbp, estAnnualGrowthGbp } = useMemo(() => {
    let balGbp = 0, contribGbp = 0, annualGbp = 0
    for (const acc of accounts) {
      const bal = getBalance(acc)
      const contrib = getContributionsTotal(acc.id)
      const r = acc.currency === 'SEK' ? sekToGbp : 1
      const balInGbp = bal * r
      balGbp += balInGbp
      contribGbp += contrib * r
      // Annual growth: use AER if set, otherwise fall back to assumed rate by type
      const rate = acc.aer > 0 ? acc.aer / 100 : (ASSUMED_RATES[acc.type] ?? 0.05)
      annualGbp += balInGbp * rate
    }
    return { totalBalanceGbp: balGbp, totalContributionsGbp: contribGbp, estAnnualGrowthGbp: annualGbp }
  }, [accounts, contributions, sekToGbp, getBalance, getContributionsTotal])

  // Cache total for Summary page
  useEffect(() => {
    if (!isLoading && totalBalanceGbp > 0) {
      localStorage.setItem(PORTFOLIO_CACHE_KEY, String(totalBalanceGbp))
    }
  }, [totalBalanceGbp, isLoading])

  const pieData = useMemo(() =>
    accounts.map((acc) => ({ name: acc.name, value: (acc.currency === 'SEK' ? getBalance(acc) * sekToGbp : getBalance(acc)) })),
    [accounts, contributions, sekToGbp, getBalance]
  )

  const historyData = useMemo(() => getBalanceTimeSeries(sekToGbp), [getBalanceTimeSeries, sekToGbp])

  // Projection chart — 20 years
  const projectionData = useMemo(() => {
    const baseYear = new Date().getFullYear()
    return Array.from({ length: 21 }, (_, i) => {
      const point: Record<string, number | string> = {
        year: baseYear + i,
        optimistic: Math.round(totalBalanceGbp * Math.pow(1.09, i)),
        moderate: Math.round(totalBalanceGbp * Math.pow(1.07, i)),
        conservative: Math.round(totalBalanceGbp * Math.pow(1.04, i)),
      }
      return point
    })
  }, [totalBalanceGbp])

  const saveRetirementTarget = () => {
    const t: RetirementTarget = {
      amount: parseFloat(targetAmtInput) || 0,
      year: parseInt(targetYearInput) || 0,
    }
    setRetirementTarget(t)
    localStorage.setItem(RETIREMENT_KEY, JSON.stringify(t))
    setEditingTarget(false)
  }

  const saveBaseline = () => {
    const b: PortfolioBaseline = {
      balance: parseFloat(baselineBalInput) || 0,
      date: baselineDateInput || new Date().toISOString().slice(0, 10),
    }
    setBaseline(b)
    localStorage.setItem(BASELINE_KEY, JSON.stringify(b))
    setEditingBaseline(false)
  }

  // Actual growth vs projected for same period
  const baselineIsSet = baseline.balance > 0 || baseline.date !== ''
  const actualGrowthGbp = totalBalanceGbp - baseline.balance
  const daysElapsed = baseline.date
    ? Math.max(0, (Date.now() - new Date(baseline.date + 'T00:00:00').getTime()) / 86_400_000)
    : 0
  const projectedForPeriod = daysElapsed > 0 ? estAnnualGrowthGbp * (daysElapsed / 365) : 0

  // Check which scenario hits retirement target (if set)
  const targetYear = retirementTarget.year
  const targetAmt = retirementTarget.amount
  const targetHitYear = useMemo(() => {
    if (!targetAmt) return null
    for (const d of projectionData) {
      if ((d.moderate as number) >= targetAmt) return d.year as number
    }
    return null
  }, [projectionData, targetAmt])

  // DnD handlers
  const handleDragStart = (index: number) => {
    setDragIndex(index)
  }

  const handleDragEnter = (index: number) => {
    dragCounter.current++
    setDragOverIndex(index)
  }

  const handleDragLeave = () => {
    dragCounter.current--
    if (dragCounter.current === 0) setDragOverIndex(null)
  }

  const handleDrop = async (index: number) => {
    if (dragIndex !== null && dragIndex !== index) {
      await reorderAccounts(dragIndex, index)
    }
    setDragIndex(null)
    setDragOverIndex(null)
    dragCounter.current = 0
  }

  if (isLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.summaryStrip}>
          <SkeletonCard height={100} /><SkeletonCard height={100} /><SkeletonCard height={100} /><SkeletonCard height={100} />
        </div>
        <div className={styles.grid}>
          {[1,2,3,4,5].map((i) => <SkeletonCard key={i} height={260} />)}
        </div>
      </div>
    )
  }

  const managingHistory = managingAccount ? getHistory(managingAccount.id) : []

  return (
    <div className={styles.page}>

      {/* ── Summary strip ── */}
      <div className={styles.summaryStrip}>
        <div className={styles.summaryTile} style={{ background: 'linear-gradient(135deg, #00796b, #3949ab)' }}>
          <p className={styles.tileLabel}>Total Portfolio</p>
          <p className={styles.tileValue}>{fmtGbp(totalBalanceGbp)}</p>
          <p className={styles.tileSub}>{accounts.length} account{accounts.length !== 1 ? 's' : ''}</p>
        </div>
        <div className={styles.summaryTile} style={{ background: 'linear-gradient(135deg, #3949ab, #6a1b9a)' }}>
          <p className={styles.tileLabel}>New Contributions</p>
          <p className={styles.tileValue}>{fmtGbp(totalContributionsGbp)}</p>
          <p className={styles.tileSub}>since tracking started</p>
        </div>
        <div className={styles.summaryTile} style={{ background: 'linear-gradient(135deg, #2e7d32, #00796b)' }}>
          <p className={styles.tileLabel}>Est. Annual Growth</p>
          <p className={styles.tileValue}>~{fmtGbp(estAnnualGrowthGbp)}</p>
          <p className={styles.tileSub}>at AER / 7% pension / 3% other</p>
        </div>

        {/* Actual Growth tile */}
        <div className={styles.summaryTile} style={{ background: 'linear-gradient(135deg, #1565c0, #283593)' }}>
          {editingBaseline ? (
            <>
              <p className={styles.tileLabel}>Set Growth Baseline</p>
              <div className={styles.tileForm}>
                <input
                  className={styles.tileInput}
                  type="number"
                  placeholder="Starting portfolio £"
                  value={baselineBalInput}
                  onChange={(e) => setBaselineBalInput(e.target.value)}
                />
                <input
                  className={styles.tileInput}
                  type="date"
                  value={baselineDateInput}
                  onChange={(e) => setBaselineDateInput(e.target.value)}
                />
                <div className={styles.tileFormActions}>
                  <button className={styles.tileSaveBtn} onClick={saveBaseline}>Save</button>
                  <button className={styles.tileCancelBtn} onClick={() => setEditingBaseline(false)}>Cancel</button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={styles.tileHeaderRow}>
                <p className={styles.tileLabel}>Actual Growth</p>
                <button
                  className={styles.tileEditBtn}
                  title="Set baseline"
                  onClick={() => {
                    setBaselineBalInput(baseline.balance ? String(baseline.balance) : '')
                    setBaselineDateInput(baseline.date || new Date().toISOString().slice(0, 10))
                    setEditingBaseline(true)
                  }}
                >✎</button>
              </div>
              {baselineIsSet ? (
                <>
                  <p className={styles.tileValue} style={{ color: actualGrowthGbp >= 0 ? '#a5d6a7' : '#ef9a9a' }}>
                    {actualGrowthGbp >= 0 ? '+' : ''}{fmtGbp(actualGrowthGbp)}
                  </p>
                  <p className={styles.tileSub}>
                    since {new Date(baseline.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })}
                    {projectedForPeriod > 0 && ` · predicted ~${fmtGbp(projectedForPeriod)}`}
                  </p>
                </>
              ) : (
                <>
                  <p className={styles.tilePlaceholder}>Not tracking</p>
                  <p className={styles.tileSub}>Click ✎ to set a starting balance &amp; date</p>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Account cards (drag-and-drop) ── */}
      <div className={styles.grid}>
        {accounts.map((account, i) => (
          <div
            key={account.id}
            className={`${styles.draggable} ${dragOverIndex === i ? styles.dragOver : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDragEnter={() => handleDragEnter(i)}
            onDragLeave={handleDragLeave}
            onDrop={() => handleDrop(i)}
          >
            <AccountCard
              account={account}
              balance={getBalance(account)}
              contributionsTotal={getContributionsTotal(account.id)}
              history={getHistory(account.id)}
              sekToGbp={sekToGbp}
              onManage={() => setManagingAccount(account)}
              onRefreshRate={refreshSekRate}
              isDragging={dragIndex === i}
              dragHandleProps={{
                draggable: true,
                onDragStart: () => handleDragStart(i),
                onDragEnd: () => { setDragIndex(null); setDragOverIndex(null) },
              }}
            />
          </div>
        ))}

        {/* Add Account tile */}
        <button className={styles.addAccountTile} onClick={() => setAddDialogOpen(true)}>
          <span className={styles.addAccountIcon}>+</span>
          <span className={styles.addAccountLabel}>Add account</span>
        </button>
      </div>

      {/* ── Analytics grid ── */}
      <div className={styles.analyticsGrid}>

        {/* ISA Allowance */}
        <IsaAllowanceCard accounts={accounts} contributions={contributions} />

        {/* Savings Rate */}
        <SavingsRateCard
          transactions={transactions}
          contributions={contributions}
          accounts={accounts}
          salaryDay={salaryDay}
          salaryLastWorkingDay={salaryLastWorkingDay}
        />

        {/* Annual Contribution Summary */}
        <ContributionSummaryCard accounts={accounts} contributions={contributions} sekToGbp={sekToGbp} />

        {/* Portfolio Allocation Pie */}
        {accounts.length > 1 && (
          <div className={`md3-card ${styles.pieCard}`}>
            <h2 className={styles.cardHeading}>Portfolio Allocation</h2>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={65} outerRadius={105} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLOURS[i % PIE_COLOURS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => fmtGbp(v)} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Balance History Chart */}
        <BalanceHistoryChart accounts={accounts} data={historyData} />

        {/* 20-Year Projection + Retirement Target */}
        <div className={`md3-card ${styles.projectionCard}`}>
          <div className={styles.projectionHeader}>
            <div>
              <h2 className={styles.cardHeading}>20-Year Projection</h2>
              <p className={styles.projectionNote}>
                Based on {fmtGbp(totalBalanceGbp)} · 9%, 7%, and 4% annual growth
              </p>
            </div>
            <div className={styles.targetArea}>
              {editingTarget ? (
                <div className={styles.targetForm}>
                  <input
                    className={styles.targetInput}
                    type="number"
                    placeholder="Target £"
                    value={targetAmtInput}
                    onChange={(e) => setTargetAmtInput(e.target.value)}
                  />
                  <input
                    className={styles.targetInput}
                    type="number"
                    placeholder="Year"
                    value={targetYearInput}
                    onChange={(e) => setTargetYearInput(e.target.value)}
                  />
                  <button className={styles.targetSaveBtn} onClick={saveRetirementTarget}>Save</button>
                  <button className={styles.targetCancelBtn} onClick={() => setEditingTarget(false)}>✕</button>
                </div>
              ) : (
                <button className={styles.targetEditBtn} onClick={() => {
                  setTargetAmtInput(targetAmt ? String(targetAmt) : '')
                  setTargetYearInput(targetYear ? String(targetYear) : '')
                  setEditingTarget(true)
                }}>
                  {targetAmt ? `🎯 £${(targetAmt / 1000).toFixed(0)}k by ${targetYear || '?'}` : '+ Set retirement target'}
                </button>
              )}
              {targetHitYear && !editingTarget && (
                <p className={styles.targetHint}>
                  {targetHitYear <= (new Date().getFullYear() + 20)
                    ? `✅ On track — moderate scenario hits target ~${targetHitYear}`
                    : `⚠️ Moderate scenario reaches target after 2045`}
                </p>
              )}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={projectionData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" fontSize={11} />
              <YAxis tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`} fontSize={11} />
              <Tooltip
                formatter={(v: number, name: string) => [
                  fmtGbp(v),
                  ({ optimistic: '9% optimistic', moderate: '7% moderate', conservative: '4% conservative' } as Record<string, string>)[name] ?? name,
                ]}
                contentStyle={{ borderRadius: 8, fontSize: 12 }}
              />
              {targetAmt > 0 && (
                <ReferenceLine
                  y={targetAmt}
                  stroke="#f57c00"
                  strokeDasharray="6 3"
                  label={{ value: `🎯 ${fmtGbp(targetAmt, 0)}`, position: 'insideTopRight', fontSize: 11, fill: '#f57c00' }}
                />
              )}
              {targetYear > 0 && (
                <ReferenceLine
                  x={targetYear}
                  stroke="#f57c00"
                  strokeDasharray="6 3"
                />
              )}
              <Area type="monotone" dataKey="optimistic" stroke="#2e7d32" fill="#e8f5e9" strokeWidth={2} />
              <Area type="monotone" dataKey="moderate" stroke="#3949ab" fill="#e8eaf6" strokeWidth={2} />
              <Area type="monotone" dataKey="conservative" stroke="#f57c00" fill="#fff3e0" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <div className={styles.projectionLegend}>
            <span style={{ color: '#2e7d32' }}>● 9% optimistic</span>
            <span style={{ color: '#3949ab' }}>● 7% moderate</span>
            <span style={{ color: '#f57c00' }}>● 4% conservative</span>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <AccountManageDialog
        account={managingAccount}
        history={managingHistory}
        sekToGbp={sekToGbp}
        transactions={transactions}
        onClose={() => setManagingAccount(null)}
        onUpdateAccount={(id, changes) => {
          updateAccount(id, changes)
          setManagingAccount((prev) => prev ? { ...prev, ...changes } : null)
        }}
        onAddContribution={addContribution}
        onRemoveLast={removeLastEntry}
        onRemoveLastInterest={(id) => removeLastOfType(id, 'interest')}
        onDelete={removeAccount}
      />

      <AddAccountDialog
        isOpen={addDialogOpen}
        nextSortOrder={accounts.length}
        onClose={() => setAddDialogOpen(false)}
        onAdd={addAccount}
      />
    </div>
  )
}
