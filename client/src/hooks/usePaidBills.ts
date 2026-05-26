import { useState, useCallback } from 'react'
import { getUKBankHolidays, getLastWorkingDayOnOrBefore, toLocalISO } from '../utils/ukHolidays'

const STORAGE_KEY = 'finance_paid_bills'
const MANUAL_UNPAID_KEY = 'finance_manual_unpaid'

/**
 * Compute the actual pay date for a given year / month / salaryDay,
 * optionally adjusted to the last working day before if the nominal date
 * falls on a weekend or UK bank holiday.
 */
export function getActualPayDate(
  year: number,
  month: number, // 0-indexed
  salaryDay: number,
  lastWorkingDay: boolean,
): Date {
  // Clamp to end of month (e.g. salary day 31 in February → 28/29)
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate()
  const day = Math.min(salaryDay, lastDayOfMonth)
  const nominal = new Date(year, month, day)

  if (!lastWorkingDay) return nominal

  // Fetch holidays for the nominal year (correct even when pay date is Jan 1)
  const holidays = getUKBankHolidays(year)
  return getLastWorkingDayOnOrBefore(nominal, holidays)
}

/** ISO date key for the start of the current pay period */
export function getPeriodKey(salaryDay: number, lastWorkingDay = false): string {
  const today = new Date()
  const todayISO = toLocalISO(today)
  const m = today.getMonth()
  const y = today.getFullYear()

  const thisPayDate = getActualPayDate(y, m, salaryDay, lastWorkingDay)

  if (todayISO >= toLocalISO(thisPayDate)) {
    // Pay day has already occurred this calendar month — period started here
    return toLocalISO(thisPayDate)
  } else {
    // Pay day hasn't arrived yet — period started on last month's pay date
    const prevM = m === 0 ? 11 : m - 1
    const prevY = m === 0 ? y - 1 : y
    return toLocalISO(getActualPayDate(prevY, prevM, salaryDay, lastWorkingDay))
  }
}

/** ISO date string (YYYY-MM-DD) for when the current pay period started */
export function getPeriodStartISO(salaryDay: number, lastWorkingDay = false): string {
  return getPeriodKey(salaryDay, lastWorkingDay)
}

/** ISO date string (YYYY-MM-DD) for the next salary payment (= start of next period) */
export function getNextPayDayISO(salaryDay: number, lastWorkingDay = false): string {
  const today = new Date()
  const todayISO = toLocalISO(today)
  const m = today.getMonth()
  const y = today.getFullYear()

  const thisPayDate = getActualPayDate(y, m, salaryDay, lastWorkingDay)

  if (todayISO < toLocalISO(thisPayDate)) {
    // Pay day hasn't happened yet this month
    return toLocalISO(thisPayDate)
  } else {
    // Pay day passed — next one is next month
    const nextM = m === 11 ? 0 : m + 1
    const nextY = m === 11 ? y + 1 : y
    return toLocalISO(getActualPayDate(nextY, nextM, salaryDay, lastWorkingDay))
  }
}

// ── Storage helpers ──────────────────────────────────────────────────────────

function loadSet(storageKey: string, periodKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return new Set()
    const obj = JSON.parse(raw) as Record<string, string[]>
    return new Set(obj[periodKey] ?? [])
  } catch {
    return new Set()
  }
}

function saveSet(storageKey: string, periodKey: string, ids: Set<string>) {
  try {
    const raw = localStorage.getItem(storageKey)
    const obj = raw ? (JSON.parse(raw) as Record<string, string[]>) : {}
    const keys = Object.keys(obj).sort()
    while (keys.length >= 3) { delete obj[keys.shift()!] }
    obj[periodKey] = Array.from(ids)
    localStorage.setItem(storageKey, JSON.stringify(obj))
  } catch {}
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function usePaidBills(salaryDay: number, lastWorkingDay = false) {
  const periodKey = getPeriodKey(salaryDay, lastWorkingDay)

  const [paidIds, setPaidIds] = useState<Set<string>>(() => loadSet(STORAGE_KEY, periodKey))

  const [manuallyUnpaidIds, setManuallyUnpaidIds] = useState<Set<string>>(
    () => loadSet(MANUAL_UNPAID_KEY, periodKey)
  )

  const togglePaid = useCallback((billId: string, isCurrentlyPaid: boolean) => {
    setPaidIds((prev) => {
      const next = new Set(prev)
      if (isCurrentlyPaid) next.delete(billId)
      else next.add(billId)
      saveSet(STORAGE_KEY, periodKey, next)
      return next
    })

    setManuallyUnpaidIds((prev) => {
      const next = new Set(prev)
      if (isCurrentlyPaid) next.add(billId)
      else next.delete(billId)
      saveSet(MANUAL_UNPAID_KEY, periodKey, next)
      return next
    })
  }, [periodKey])

  const isPaid = useCallback((billId: string) => paidIds.has(billId), [paidIds])

  return { paidIds, setPaidIds, manuallyUnpaidIds, isPaid, togglePaid, periodKey }
}
