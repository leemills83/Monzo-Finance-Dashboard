import React, { useState, useMemo } from 'react'
import { useTransactions } from '../hooks/useTransactions'
import { useBills } from '../hooks/useBills'
import { useSettings } from '../hooks/useSettings'
import { usePaidBills, getPeriodStartISO, getNextPayDayISO } from '../hooks/usePaidBills'
import { useAutoPayDetection } from '../hooks/useAutoPayDetection'
import { useDraggableGrid } from '../hooks/useDraggableGrid'
import { BalanceCard } from '../components/summary/BalanceCard'
import { MonthlyBillsTotalCard } from '../components/summary/MonthlyBillsTotalCard'
import { BalanceForecastCard } from '../components/summary/BalanceForecastCard'
import { TopSpendsCard } from '../components/summary/TopSpendsCard'
import { RecentIncomeCard } from '../components/summary/RecentIncomeCard'
import { SpendCategoriesCard } from '../components/summary/SpendCategoriesCard'
import { SpendingTrendsChart } from '../components/summary/SpendingTrendsChart'
import { UpcomingBillsTable } from '../components/summary/UpcomingBillsTable'
import { NetCashFlowCard } from '../components/summary/NetCashFlowCard'
import { PortfolioTile } from '../components/summary/PortfolioTile'
import { PeriodComparisonCard } from '../components/summary/PeriodComparisonCard'
import { BillsCalendarCard } from '../components/summary/BillsCalendarCard'
import { TopMerchantsCard } from '../components/summary/TopMerchantsCard'
import { SpendingFreeDaysCard } from '../components/summary/SpendingFreeDaysCard'
import { DayOfWeekChart } from '../components/summary/DayOfWeekChart'
import { UntrackedRecurringCard } from '../components/summary/UntrackedRecurringCard'
import { SkeletonCard } from '../components/shared/LoadingOverlay'
import type { BillFilters } from '../types'
import styles from './SummaryPage.module.css'

// Default card orders — new cards always appear at the end
const TOP_DEFAULT = ['balance', 'bills-total', 'net-cashflow', 'portfolio', 'forecast']
const MASONRY_DEFAULT = [
  'top-spends', 'free-days', 'period-comparison', 'top-merchants',
  'day-of-week', 'bills-calendar', 'spend-categories', 'recent-income',
  'spending-trends', 'untracked-recurring',
]

export function SummaryPage() {
  const [billFilters, setBillFilters] = useState<BillFilters>({
    category: '',
    showCancelled: false,
    search: '',
  })

  const { transactions, isLoading: txLoading } = useTransactions()
  const { bills, isLoading: billsLoading, addBill, archiveBill, unarchiveBill, updateBill } = useBills(billFilters)
  const { bills: allBills } = useBills()
  const { salaryDay, salaryLastWorkingDay, billsPotOpeningBalance } = useSettings()
  const { paidIds, manuallyUnpaidIds, togglePaid } = usePaidBills(salaryDay, salaryLastWorkingDay)

  // DnD hooks — must be called unconditionally (React rules of hooks)
  const topDnd = useDraggableGrid({ defaultOrder: TOP_DEFAULT, storageKey: 'summary-top-order' })
  const masonryDnd = useDraggableGrid({ defaultOrder: MASONRY_DEFAULT, storageKey: 'summary-masonry-order' })

  // Auto-detect paid bills from transaction history
  const autoPayIds = useAutoPayDetection(allBills, transactions, salaryDay, manuallyUnpaidIds, salaryLastWorkingDay)

  // Effective paid set: manual marks + auto-detected
  const effectivePaidIds = useMemo(() => {
    const merged = new Set(paidIds)
    for (const id of autoPayIds) merged.add(id)
    return merged
  }, [paidIds, autoPayIds])

  const isPaid = useMemo(() => (id: string) => effectivePaidIds.has(id), [effectivePaidIds])

  // Bills excluding paid ones — used for summary cards
  const unpaidBills = useMemo(
    () => allBills.filter((b) => !effectivePaidIds.has(b.id)),
    [allBills, effectivePaidIds]
  )

  // Footer totals for the bills table
  const currentYear = new Date().getFullYear()

  const totalUnpaidThisPeriod = useMemo(() => {
    const periodStart = getPeriodStartISO(salaryDay, salaryLastWorkingDay)
    const nextPayDay = getNextPayDayISO(salaryDay, salaryLastWorkingDay)
    return unpaidBills
      .filter((b) => {
        if (!b.nextPaymentDate) return false
        return b.nextPaymentDate >= periodStart && b.nextPaymentDate < nextPayDay
      })
      .reduce((s, b) => s + b.amount, 0)
  }, [unpaidBills, salaryDay, salaryLastWorkingDay])

  const FREQ_MULT: Record<string, number> = { monthly: 12, quarterly: 4, weekly: 52, annual: 1, 'one-off': 1 }
  const totalUnpaidThisYear = useMemo(() => {
    return unpaidBills
      .filter((b) => b.isActive && !b.isArchived)
      .reduce((s, b) => s + b.amount * (FREQ_MULT[b.frequency] ?? 1), 0)
  }, [unpaidBills])

  const handleFiltersChange = (partial: Partial<BillFilters>) => {
    setBillFilters((prev) => ({ ...prev, ...partial }))
  }

  // ── Card maps: id → ReactNode ─────────────────────────────────────────────
  // Built here so each card naturally closes over its required props.
  // These are only rendered after txLoading is false.

  const topCards: Record<string, React.ReactNode> = {
    'balance':     <BalanceCard transactions={transactions} billsPotOpeningBalance={billsPotOpeningBalance} />,
    'bills-total': <MonthlyBillsTotalCard bills={unpaidBills} salaryDay={salaryDay} salaryLastWorkingDay={salaryLastWorkingDay} />,
    'net-cashflow':<NetCashFlowCard transactions={transactions} salaryDay={salaryDay} salaryLastWorkingDay={salaryLastWorkingDay} />,
    'portfolio':   <PortfolioTile />,
    'forecast':    <BalanceForecastCard transactions={transactions} bills={allBills} isPaid={isPaid} billsPotOpeningBalance={billsPotOpeningBalance} />,
  }

  const masonryCards: Record<string, React.ReactNode> = {
    'top-spends':         <TopSpendsCard transactions={transactions} />,
    'free-days':          <SpendingFreeDaysCard transactions={transactions} />,
    'period-comparison':  <PeriodComparisonCard transactions={transactions} salaryDay={salaryDay} salaryLastWorkingDay={salaryLastWorkingDay} />,
    'top-merchants':      <TopMerchantsCard transactions={transactions} salaryDay={salaryDay} salaryLastWorkingDay={salaryLastWorkingDay} />,
    'day-of-week':        <DayOfWeekChart transactions={transactions} />,
    'bills-calendar':     <BillsCalendarCard bills={allBills} isPaid={isPaid} />,
    'spend-categories':   <SpendCategoriesCard transactions={transactions} />,
    'recent-income':      <RecentIncomeCard transactions={transactions} />,
    'spending-trends':    <SpendingTrendsChart transactions={transactions} />,
    'untracked-recurring':<UntrackedRecurringCard transactions={transactions} bills={allBills} onAddBill={addBill} />,
  }

  return (
    <div className={styles.page}>

      {/* ── Section 1: Key stats + forecast ── */}
      {txLoading ? (
        <div className={styles.topGrid}>
          <SkeletonCard height={220} />
          <SkeletonCard height={220} />
          <SkeletonCard height={220} />
          <SkeletonCard height={300} />
        </div>
      ) : (
        <div className={styles.topGrid}>
          {topDnd.order.map((id, i) => (
            <div
              key={id}
              className={[
                styles.draggableCard,
                id === 'forecast' ? styles.wideCard : '',
                topDnd.dragIndex === i ? styles.isDragging : '',
                topDnd.dragOverIndex === i ? styles.isDragOver : '',
              ].filter(Boolean).join(' ')}
              {...topDnd.getContainerProps(i)}
            >
              <span
                className={styles.dragHandle}
                title="Drag to reorder"
                {...topDnd.getDragHandleProps(i)}
              >⠿</span>
              {topCards[id]}
            </div>
          ))}
        </div>
      )}

      {/* ── Section 2: Analytics cards (CSS columns masonry) ── */}
      {!txLoading && (
        <div className={styles.masonry}>
          {masonryDnd.order.map((id, i) => (
            <div
              key={id}
              className={[
                styles.draggableCard,
                masonryDnd.dragIndex === i ? styles.isDragging : '',
                masonryDnd.dragOverIndex === i ? styles.isDragOver : '',
              ].filter(Boolean).join(' ')}
              {...masonryDnd.getContainerProps(i)}
            >
              <span
                className={styles.dragHandle}
                title="Drag to reorder"
                {...masonryDnd.getDragHandleProps(i)}
              >⠿</span>
              {masonryCards[id]}
            </div>
          ))}
        </div>
      )}

      {/* ── Section 3: Full-width bills table (not reorderable — always last) ── */}
      {billsLoading ? (
        <SkeletonCard height={300} />
      ) : (
        <UpcomingBillsTable
          bills={bills}
          filters={billFilters}
          transactions={transactions}
          onFiltersChange={handleFiltersChange}
          onAddBill={addBill}
          onArchive={archiveBill}
          onUnarchive={unarchiveBill}
          onUpdateBill={updateBill}
          isPaid={isPaid}
          isAutoPaid={(id) => autoPayIds.has(id)}
          onTogglePaid={(id) => togglePaid(id, isPaid(id))}
          totalUnpaidThisPeriod={totalUnpaidThisPeriod}
          totalUnpaidThisYear={totalUnpaidThisYear}
          currentYear={currentYear}
        />
      )}

    </div>
  )
}
