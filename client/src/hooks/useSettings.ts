import { useState } from 'react'

const SALARY_DAY_KEY = 'finance_salary_day'
const SALARY_LAST_WORKING_DAY_KEY = 'finance_salary_last_working_day'
const BILLS_POT_OPENING_KEY = 'finance_bills_pot_opening'

export function useSettings() {
  const [salaryDay, setSalaryDay] = useState<number>(() => {
    const stored = parseInt(localStorage.getItem(SALARY_DAY_KEY) ?? '', 10)
    return Number.isFinite(stored) && stored >= 1 && stored <= 31 ? stored : 1
  })

  const [salaryLastWorkingDay, setSalaryLastWorkingDay] = useState<boolean>(() => {
    return localStorage.getItem(SALARY_LAST_WORKING_DAY_KEY) === 'true'
  })

  const [billsPotOpeningBalance, setBillsPotOpeningBalance] = useState<number>(() => {
    const stored = parseFloat(localStorage.getItem(BILLS_POT_OPENING_KEY) ?? '')
    return Number.isFinite(stored) ? stored : 0
  })

  const updateSalaryDay = (day: number) => {
    const clamped = Math.min(31, Math.max(1, Math.round(day)))
    localStorage.setItem(SALARY_DAY_KEY, String(clamped))
    setSalaryDay(clamped)
  }

  const updateSalaryLastWorkingDay = (value: boolean) => {
    localStorage.setItem(SALARY_LAST_WORKING_DAY_KEY, String(value))
    setSalaryLastWorkingDay(value)
  }

  const updateBillsPotOpeningBalance = (amount: number) => {
    const value = Math.round(amount * 100) / 100
    localStorage.setItem(BILLS_POT_OPENING_KEY, String(value))
    setBillsPotOpeningBalance(value)
  }

  return {
    salaryDay,
    updateSalaryDay,
    salaryLastWorkingDay,
    updateSalaryLastWorkingDay,
    billsPotOpeningBalance,
    updateBillsPotOpeningBalance,
  }
}
