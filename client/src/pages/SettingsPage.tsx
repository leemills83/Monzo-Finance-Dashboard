import { useState } from 'react'
import { useSettings } from '../hooks/useSettings'
import { getActualPayDate } from '../hooks/usePaidBills'
import styles from './SettingsPage.module.css'

export function SettingsPage() {
  const {
    salaryDay, updateSalaryDay,
    salaryLastWorkingDay, updateSalaryLastWorkingDay,
    billsPotOpeningBalance, updateBillsPotOpeningBalance,
  } = useSettings()

  const [salaryInput, setSalaryInput] = useState(String(salaryDay))
  const [salarySaved, setSalarySaved] = useState(false)

  const [potInput, setPotInput] = useState(billsPotOpeningBalance > 0 ? String(billsPotOpeningBalance) : '')
  const [potSaved, setPotSaved] = useState(false)

  const handleSaveSalary = () => {
    const n = parseInt(salaryInput, 10)
    if (n >= 1 && n <= 31) {
      updateSalaryDay(n)
      setSalarySaved(true)
      setTimeout(() => setSalarySaved(false), 2000)
    }
  }

  const handleSavePot = () => {
    const n = parseFloat(potInput)
    if (Number.isFinite(n) && n >= 0) {
      updateBillsPotOpeningBalance(n)
      setPotSaved(true)
      setTimeout(() => setPotSaved(false), 2000)
    }
  }

  // Compute the effective pay date for the current month as a preview
  const currentDay = parseInt(salaryInput, 10) || salaryDay
  const now = new Date()
  const effectiveDate = getActualPayDate(now.getFullYear(), now.getMonth(), currentDay, salaryLastWorkingDay)
  const nominalDate = getActualPayDate(now.getFullYear(), now.getMonth(), currentDay, false)
  const dateShifted = effectiveDate.getDate() !== nominalDate.getDate()
  const effectiveDateLabel = effectiveDate.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  })
  const nominalDateLabel = nominalDate.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  })

  return (
    <div className={styles.page}>
      <div className={`md3-card ${styles.card}`}>
        <h2 className={styles.sectionTitle}>Pay Period</h2>
        <p className={styles.description}>
          Set the day of the month your salary is paid. The bills "Paid" toggle resets each time
          this date rolls around, starting a fresh period.
        </p>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="salaryDay">
            Salary payment day
          </label>
          <div className={styles.inputRow}>
            <input
              id="salaryDay"
              className={styles.input}
              type="number"
              min={1}
              max={31}
              value={salaryInput}
              onChange={(e) => { setSalaryInput(e.target.value); setSalarySaved(false) }}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveSalary()}
            />
            <span className={styles.inputSuffix}>of each month</span>
          </div>
          <p className={styles.hint}>
            e.g. enter 25 if your salary lands on the 25th — paid bills reset on that date each month.
          </p>
        </div>

        {/* Last working day toggle */}
        <div className={styles.toggleField}>
          <label className={styles.toggleLabel}>
            <span className={styles.toggleTrack}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={salaryLastWorkingDay}
                onChange={(e) => updateSalaryLastWorkingDay(e.target.checked)}
              />
              <span className={styles.toggleThumb} />
            </span>
            <span className={styles.toggleText}>
              Pay on the last working day before, if the date falls on a weekend or bank holiday
            </span>
          </label>
          <p className={styles.hint}>
            Applies UK bank holidays for England &amp; Wales. Handles Christmas, Easter, and
            all other statutory bank holidays automatically.
          </p>

          {/* Live preview of the effective pay date this month */}
          <div className={styles.datePreview}>
            <span className={styles.datePreviewLabel}>This month:</span>
            {dateShifted ? (
              <>
                <span className={styles.datePreviewNominal}>{nominalDateLabel}</span>
                <span className={styles.datePreviewArrow}>→</span>
                <span className={styles.datePreviewEffective}>{effectiveDateLabel}</span>
              </>
            ) : (
              <span className={styles.datePreviewEffective}>{effectiveDateLabel}</span>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <button className={styles.saveBtn} onClick={handleSaveSalary}>Save</button>
          {salarySaved && <span className={styles.savedMsg}>✓ Saved</span>}
        </div>
      </div>

      <div className={`md3-card ${styles.card}`}>
        <h2 className={styles.sectionTitle}>Bills Pot Opening Balance</h2>
        <p className={styles.description}>
          The Bills Pot balance is derived by summing transfers in your transaction history.
          If your export doesn't cover the full history, enter the pot's actual current balance
          here — it will be used as the starting point instead of zero.
        </p>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="billsPotOpening">
            Opening balance
          </label>
          <div className={styles.inputRow}>
            <span className={styles.inputPrefix}>£</span>
            <input
              id="billsPotOpening"
              className={`${styles.input} ${styles.inputWide}`}
              type="number"
              min={0}
              step={0.01}
              placeholder="0.00"
              value={potInput}
              onChange={(e) => { setPotInput(e.target.value); setPotSaved(false) }}
              onKeyDown={(e) => e.key === 'Enter' && handleSavePot()}
            />
          </div>
          <p className={styles.hint}>
            Set this to the pot's real balance (e.g. 4253.24). The app will add any transfers
            since the export started on top of this figure.
          </p>
        </div>

        <div className={styles.actions}>
          <button className={styles.saveBtn} onClick={handleSavePot}>Save</button>
          {potSaved && <span className={styles.savedMsg}>✓ Saved</span>}
        </div>
      </div>
    </div>
  )
}
