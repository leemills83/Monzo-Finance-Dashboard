import { useMemo } from 'react'
import type { Transaction } from '../../types'
import styles from './BalanceCard.module.css'

interface Props {
  transactions: Transaction[]
  billsPotOpeningBalance?: number
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

const BILLS_POT_NAME = 'Bills Pot'

export function BalanceCard({ transactions, billsPotOpeningBalance = 0 }: Props) {
  // Per-tab account balances
  const accountMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of transactions) {
      map.set(t.account, (map.get(t.account) ?? 0) + t.amount)
    }
    return map
  }, [transactions])

  // Bills Pot derived balance: opening balance override + transfers seen in the export
  const billsPotBalance = useMemo(() => {
    let transferSum = 0
    for (const t of transactions) {
      if (t.name?.trim().toLowerCase() === BILLS_POT_NAME.toLowerCase() &&
          t.category?.toLowerCase() === 'transfers') {
        transferSum += t.amount
      }
    }
    // If an opening balance override is set, use it as the base (ignoring derived transfers,
    // since the opening balance already reflects all history up to the current point)
    if (billsPotOpeningBalance > 0) return billsPotOpeningBalance
    return -transferSum // debit from account = credit to pot
  }, [transactions, billsPotOpeningBalance])

  // Build ordered display list: all tabs sorted alphabetically, with Bills Pot
  // inserted immediately after "Joint Account Transactions"
  const displayRows = useMemo(() => {
    const rows: Array<{ name: string; balance: number; derived?: boolean }> = []
    const tabEntries = Array.from(accountMap.entries()).map(([name, balance]) => ({ name, balance }))

    for (const entry of tabEntries) {
      rows.push(entry)
      if (entry.name.toLowerCase().includes('joint')) {
        rows.push({ name: BILLS_POT_NAME, balance: billsPotBalance, derived: true })
      }
    }

    // Edge case: if no joint account tab found, append Bills Pot at end
    if (!rows.find((r) => r.name === BILLS_POT_NAME)) {
      rows.push({ name: BILLS_POT_NAME, balance: billsPotBalance, derived: true })
    }

    return rows
  }, [accountMap, billsPotBalance])

  const totalBalance = useMemo(
    () => Array.from(accountMap.values()).reduce((s, b) => s + b, 0) + billsPotBalance,
    [accountMap, billsPotBalance]
  )

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Account Balances</h2>
      <p className={styles.total}>{fmt(totalBalance)}</p>
      <p className={styles.totalLabel}>Total across all accounts</p>
      <div className={styles.accounts}>
        {displayRows.map(({ name, balance, derived }) => (
          <div key={name} className={`${styles.account} ${derived ? styles.accountDerived : ''}`}>
            <div className={styles.accountInfo}>
              <span className={styles.accountDot} data-positive={balance >= 0} />
              <span className={styles.accountName}>{name}</span>
            </div>
            <span className={styles.accountBalance}>{fmt(balance)}</span>
          </div>
        ))}
      </div>
      {displayRows.length === 0 && (
        <p className={styles.empty}>No transaction data — sync to load balances.</p>
      )}
    </div>
  )
}
