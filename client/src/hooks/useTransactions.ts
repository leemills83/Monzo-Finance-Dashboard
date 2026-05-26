import { useEffect, useState } from 'react'
import { getDatabase } from '../db/database'
import type { Transaction, TransactionFilters } from '../types'
import { type CategoryOverrides, resolveCategory } from './useCategoryOverrides'

const STORAGE_KEY = 'finance_category_overrides'
const CHANGE_EVENT = 'finCategoryOverridesChanged'

function readOverrides(): CategoryOverrides {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return { byName: parsed.byName ?? {}, byId: parsed.byId ?? {} }
  } catch {
    return { byName: {}, byId: {} }
  }
}

export function useTransactions(filters?: Partial<TransactionFilters>) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  // Increment to re-apply overrides when they change without re-querying DB.
  const [overrideVersion, setOverrideVersion] = useState(0)

  useEffect(() => {
    const handler = () => setOverrideVersion((v) => v + 1)
    window.addEventListener(CHANGE_EVENT, handler)
    return () => window.removeEventListener(CHANGE_EVENT, handler)
  }, [])

  useEffect(() => {
    let sub: { unsubscribe: () => void } | null = null

    getDatabase().then((db) => {
      const query = db.transactions.find()

      const observable = query.$.subscribe((docs) => {
        const overrides = readOverrides()
        let results = docs.map((d) => {
          const t = d.toJSON() as Transaction
          const effective = resolveCategory(overrides, t.id, t.name || '', t.category)
          return effective !== t.category ? { ...t, category: effective } : t
        })

        if (filters?.search) {
          const s = filters.search.toLowerCase()
          results = results.filter(
            (t) =>
              t.name.toLowerCase().includes(s) ||
              t.category.toLowerCase().includes(s) ||
              t.description.toLowerCase().includes(s) ||
              t.notes.toLowerCase().includes(s)
          )
        }
        if (filters?.category) {
          results = results.filter((t) => t.category === filters.category)
        }
        if (filters?.account) {
          results = results.filter((t) => t.account === filters.account)
        }
        if (filters?.dateFrom) {
          results = results.filter((t) => t.date >= filters.dateFrom!)
        }
        if (filters?.dateTo) {
          results = results.filter((t) => t.date <= filters.dateTo!)
        }
        if (filters?.type === 'credit') {
          results = results.filter((t) => t.amount > 0)
        }
        if (filters?.type === 'debit') {
          results = results.filter((t) => t.amount < 0)
        }
        if (filters?.amountMin) {
          const min = parseFloat(filters.amountMin)
          results = results.filter((t) => Math.abs(t.amount) >= min)
        }
        if (filters?.amountMax) {
          const max = parseFloat(filters.amountMax)
          results = results.filter((t) => Math.abs(t.amount) <= max)
        }

        results.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))

        setTransactions(results)
        setIsLoading(false)
      })

      sub = observable
    }).catch((err) => {
      console.error('[useTransactions] DB error:', err)
      setIsLoading(false)
    })

    return () => sub?.unsubscribe()
  }, [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    overrideVersion,
    filters?.search,
    filters?.category,
    filters?.account,
    filters?.dateFrom,
    filters?.dateTo,
    filters?.type,
    filters?.amountMin,
    filters?.amountMax,
  ])

  return { transactions, isLoading }
}
