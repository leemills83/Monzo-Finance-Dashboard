import { useState, useEffect } from 'react'
import styles from './PortfolioTile.module.css'

const PORTFOLIO_CACHE_KEY = 'finance_portfolio_total_gbp'

function fmt(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)
}

export function PortfolioTile() {
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    const cached = localStorage.getItem(PORTFOLIO_CACHE_KEY)
    if (cached) setTotal(parseFloat(cached))

    // Listen for updates from the Savings page
    const onStorage = (e: StorageEvent) => {
      if (e.key === PORTFOLIO_CACHE_KEY && e.newValue) setTotal(parseFloat(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  if (total === null) return null

  return (
    <div className={`md3-card ${styles.card}`}>
      <h2 className={styles.heading}>Savings & Pensions</h2>
      <p className={styles.amount}>{fmt(total)}</p>
      <p className={styles.sub}>Total portfolio</p>
    </div>
  )
}
