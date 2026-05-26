import { useMemo } from 'react'
import type { Bill, Transaction } from '../types'
import { getPeriodStartISO } from './usePaidBills'

function normalise(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '').trim()
}

function matchesBill(bill: Bill, tx: Transaction, periodStart: string): boolean {
  // Must be a debit within the current pay period
  if (!tx.date || tx.date < periodStart) return false
  if (tx.amount >= 0) return false

  // Bill must have a known next payment date — we use it to anchor the month check
  if (!bill.nextPaymentDate) return false

  // Transaction must fall in the same calendar month as the bill's next due date.
  // This prevents last month's payment (e.g. 3 May) from matching a bill due 3 June.
  const txDate = new Date(tx.date)
  const dueDate = new Date(bill.nextPaymentDate)
  if (isNaN(txDate.getTime()) || isNaN(dueDate.getTime())) return false
  if (
    txDate.getFullYear() !== dueDate.getFullYear() ||
    txDate.getMonth() !== dueDate.getMonth()
  ) return false

  const billNorm = normalise(bill.name)
  const txNorm = normalise(tx.name || tx.description || '')

  // Reject very short names — too many false positives
  if (billNorm.length < 3 || txNorm.length < 2) return false

  const nameMatch = txNorm.includes(billNorm) || billNorm.includes(txNorm)
  if (!nameMatch) return false

  // Amount within 5 % tolerance
  const diff = Math.abs(Math.abs(tx.amount) - bill.amount)
  const amountMatch = diff / Math.max(bill.amount, 0.01) < 0.05

  return amountMatch
}

/**
 * Returns the set of bill IDs that have a matching debit transaction in the
 * current pay period. Excludes bills the user has explicitly marked unpaid.
 */
export function useAutoPayDetection(
  bills: Bill[],
  transactions: Transaction[],
  salaryDay: number,
  manuallyUnpaidIds: Set<string>,
  lastWorkingDay = false,
): Set<string> {
  return useMemo(() => {
    if (!bills.length || !transactions.length) return new Set()

    const periodStart = getPeriodStartISO(salaryDay, lastWorkingDay)
    const matched = new Set<string>()

    for (const bill of bills) {
      if (!bill.isActive || bill.isArchived) continue
      if (manuallyUnpaidIds.has(bill.id)) continue // user override

      for (const tx of transactions) {
        if (matchesBill(bill, tx, periodStart)) {
          matched.add(bill.id)
          break
        }
      }
    }

    return matched
  }, [bills, transactions, salaryDay, manuallyUnpaidIds, lastWorkingDay])
}
