import { useState, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { getDatabase } from '../db/database'
import type { SavingsAccount, SavingsContribution } from '../types'

// Pre-seed user's real accounts on first load
const SEED_ACCOUNTS: Omit<SavingsAccount, 'id' | 'createdAt'>[] = [
  {
    name: 'Cash ISA – Trading 212',
    provider: 'Trading 212',
    type: 'ISA',
    currency: 'GBP',
    aer: 3.60,
    startingBalance: 11182.84,
    isGrowthOnly: false,
    notes: '',
    sortOrder: 0,
    isFlexibleIsa: true,
    isaExcludeFromAllowance: false,
    taxYearStartContrib: 0,
    taxYearFlexibleBalance: 0,
  },
  {
    name: 'Cash ISA – Trading 212 (Yewon)',
    provider: 'Trading 212',
    type: 'ISA',
    currency: 'GBP',
    aer: 3.60,
    startingBalance: 41952.02,
    isGrowthOnly: false,
    notes: "Yewon's account — excluded from personal ISA allowance",
    sortOrder: 1,
    isFlexibleIsa: true,
    isaExcludeFromAllowance: true,
    taxYearStartContrib: 0,
    taxYearFlexibleBalance: 0,
  },
  {
    name: 'SIPP Pension (Spotify)',
    provider: 'Aegon',
    type: 'Pension',
    currency: 'GBP',
    aer: 0,
    startingBalance: 84875.45,
    isGrowthOnly: true,
    notes: '',
    sortOrder: 2,
    isFlexibleIsa: false,
    isaExcludeFromAllowance: false,
    taxYearStartContrib: 0,
    taxYearFlexibleBalance: 0,
  },
  {
    name: 'SIPP Pension (DeepL)',
    provider: 'Aegon',
    type: 'Pension',
    currency: 'GBP',
    aer: 0,
    startingBalance: 29601.12,
    isGrowthOnly: false,
    notes: '',
    sortOrder: 3,
    isFlexibleIsa: false,
    isaExcludeFromAllowance: false,
    taxYearStartContrib: 0,
    taxYearFlexibleBalance: 0,
  },
  {
    name: 'Swedish Pension (Spotify)',
    provider: 'Avanza',
    type: 'Pension',
    currency: 'SEK',
    aer: 0,
    startingBalance: 938672,
    isGrowthOnly: true,
    notes: 'Growth only — update value manually when balance changes',
    sortOrder: 4,
    isFlexibleIsa: false,
    isaExcludeFromAllowance: false,
    taxYearStartContrib: 0,
    taxYearFlexibleBalance: 0,
  },
]

// Module-level lock: prevents React StrictMode double-effect from seeding twice
let seedLock = false

// ── SEK / GBP exchange rate ──────────────────────────────────────────────────

const SEK_RATE_KEY = 'finance_sek_gbp_rate'
const SEK_RATE_TTL = 24 * 60 * 60 * 1000

interface RateCache {
  rate: number
  fetchedAt: number
  isManual?: boolean
  manualSetAt?: number
}

async function getSekToGbp(): Promise<number> {
  const cached = localStorage.getItem(SEK_RATE_KEY)
  if (cached) {
    const data: RateCache = JSON.parse(cached)
    // Manual override valid for 24 h, then reverts to auto
    if (data.isManual && data.manualSetAt) {
      if (Date.now() - data.manualSetAt < SEK_RATE_TTL) return data.rate
      // Expired — fall through to auto fetch
      localStorage.removeItem(SEK_RATE_KEY)
    } else if (!data.isManual && Date.now() - data.fetchedAt < SEK_RATE_TTL) {
      return data.rate
    }
  }
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=SEK&to=GBP')
    const json = await res.json()
    const rate = (json.rates?.GBP ?? 0.073) as number
    localStorage.setItem(SEK_RATE_KEY, JSON.stringify({ rate, fetchedAt: Date.now() }))
    return rate
  } catch {
    return cached ? (JSON.parse(cached) as RateCache).rate : 0.073
  }
}

export function setSekRateManual(rate: number) {
  const now = Date.now()
  localStorage.setItem(SEK_RATE_KEY, JSON.stringify({ rate, fetchedAt: now, isManual: true, manualSetAt: now }))
}

export function getSekRateMeta(): { isManual: boolean; expiresAt: number | null } {
  const cached = localStorage.getItem(SEK_RATE_KEY)
  if (!cached) return { isManual: false, expiresAt: null }
  const data: RateCache = JSON.parse(cached)
  if (data.isManual && data.manualSetAt) {
    return { isManual: true, expiresAt: data.manualSetAt + SEK_RATE_TTL }
  }
  return { isManual: false, expiresAt: null }
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useSavingsAccounts() {
  const [accounts, setAccounts] = useState<SavingsAccount[]>([])
  const [contributions, setContributions] = useState<SavingsContribution[]>([])
  const [sekToGbp, setSekToGbp] = useState(0.073)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    const db = await getDatabase()
    const accDocs = await db.savingsaccounts.find().exec()
    const contribDocs = await db.savingscontributions.find().exec()

    if (accDocs.length === 0) {
      if (seedLock) return
      seedLock = true
      const now = Date.now()
      const toInsert: SavingsAccount[] = SEED_ACCOUNTS.map((a, i) => ({
        ...a,
        id: uuidv4(),
        createdAt: now + i,
      }))
      await db.savingsaccounts.bulkInsert(toInsert)
      setAccounts(toInsert)
    } else {
      // Deduplicate by name — keep entry with highest startingBalance
      const byName = new Map<string, SavingsAccount>()
      const toRemove: string[] = []
      for (const doc of accDocs) {
        const acc = doc.toJSON() as SavingsAccount
        const existing = byName.get(acc.name)
        if (existing) {
          if (acc.startingBalance > existing.startingBalance) {
            toRemove.push(existing.id)
            byName.set(acc.name, acc)
          } else {
            toRemove.push(acc.id)
          }
        } else {
          byName.set(acc.name, acc)
        }
      }
      if (toRemove.length > 0) {
        for (const id of toRemove) {
          const doc = await db.savingsaccounts.findOne(id).exec()
          if (doc) await doc.remove()
        }
      }
      setAccounts(Array.from(byName.values()).sort((a, b) => a.sortOrder - b.sortOrder))
    }

    setContributions(
      contribDocs.map((d) => d.toJSON() as SavingsContribution).sort((a, b) => a.createdAt - b.createdAt)
    )

    // Cache total portfolio value for Summary page (avoids cross-page DB query)
    // Updated after accounts are set — done in useEffect instead, see below
    setIsLoading(false)
  }, [])

  useEffect(() => {
    load()
    getSekToGbp().then(setSekToGbp)
  }, [load])

  // ── Balance helpers ─────────────────────────────────────────────────────────

  /** Current balance in the account's native currency */
  const getBalance = useCallback(
    (account: SavingsAccount): number => {
      const acContribs = contributions.filter((c) => c.accountId === account.id)
      if (account.isGrowthOnly) {
        const updates = acContribs.filter((c) => c.type === 'value_update').sort((a, b) => b.createdAt - a.createdAt)
        return updates.length > 0 ? updates[0].amount : account.startingBalance
      }
      const sum = acContribs
        .filter((c) => c.type === 'contribution' || c.type === 'interest')
        .reduce((s, c) => s + c.amount, 0)
      return account.startingBalance + sum
    },
    [contributions]
  )

  /** Sum of explicit deposit contributions since tracking started (not startingBalance) */
  const getContributionsTotal = useCallback(
    (accountId: string): number =>
      contributions.filter((c) => c.accountId === accountId && c.type === 'contribution').reduce((s, c) => s + c.amount, 0),
    [contributions]
  )

  /** All contributions/updates for an account, newest first */
  const getHistory = useCallback(
    (accountId: string): SavingsContribution[] =>
      contributions.filter((c) => c.accountId === accountId).sort((a, b) => b.createdAt - a.createdAt),
    [contributions]
  )

  /**
   * Build time-series data for the balance history chart.
   * Returns [{date, [accountId]: gbpBalance, ...}] sorted oldest→newest.
   */
  const getBalanceTimeSeries = useCallback(
    (sekGbpRate: number) => {
      // Per account: gather all known balance points
      const accountSeries = new Map<string, Array<{ ts: number; balance: number }>>()
      for (const acc of accounts) {
        const points: Array<{ ts: number; balance: number }> = [
          { ts: acc.createdAt, balance: acc.startingBalance },
        ]
        const history = contributions
          .filter((c) => c.accountId === acc.id)
          .sort((a, b) => a.createdAt - b.createdAt)
        let running = acc.startingBalance
        for (const c of history) {
          if (c.type === 'value_update') {
            running = c.amount
          } else {
            running += c.amount
          }
          points.push({ ts: new Date(c.date).getTime() || c.createdAt, balance: running })
        }
        accountSeries.set(acc.id, points)
      }

      // Merge all timestamps into a unified sorted timeline
      const allTs = [
        ...new Set([...accountSeries.values()].flatMap((s) => s.map((p) => p.ts))),
      ].sort((a, b) => a - b)

      return allTs.map((ts) => {
        const point: Record<string, number | string> = {
          date: new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }),
        }
        for (const acc of accounts) {
          const series = accountSeries.get(acc.id) ?? []
          const known = series.filter((p) => p.ts <= ts)
          if (known.length > 0) {
            const bal = known[known.length - 1].balance
            point[acc.id] = acc.currency === 'SEK' ? bal * sekGbpRate : bal
          }
        }
        return point
      })
    },
    [accounts, contributions]
  )

  // ── CRUD ────────────────────────────────────────────────────────────────────

  const addAccount = useCallback(async (data: Omit<SavingsAccount, 'id' | 'createdAt'>) => {
    const db = await getDatabase()
    const doc: SavingsAccount = { ...data, id: uuidv4(), createdAt: Date.now() }
    await db.savingsaccounts.insert(doc)
    setAccounts((prev) => [...prev, doc].sort((a, b) => a.sortOrder - b.sortOrder))
  }, [])

  const removeAccount = useCallback(async (id: string) => {
    const db = await getDatabase()
    const doc = await db.savingsaccounts.findOne(id).exec()
    if (doc) await doc.remove()
    const contribDocs = await db.savingscontributions.find({ selector: { accountId: id } }).exec()
    for (const c of contribDocs) await c.remove()
    setAccounts((prev) => prev.filter((a) => a.id !== id))
    setContributions((prev) => prev.filter((c) => c.accountId !== id))
  }, [])

  const updateAccount = useCallback(
    async (id: string, changes: Partial<Omit<SavingsAccount, 'id' | 'createdAt'>>) => {
      const db = await getDatabase()
      const doc = await db.savingsaccounts.findOne(id).exec()
      if (doc) await doc.patch(changes)
      setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...changes } : a)))
    },
    []
  )

  const addContribution = useCallback(async (data: Omit<SavingsContribution, 'id' | 'createdAt'>) => {
    const db = await getDatabase()
    const doc: SavingsContribution = { ...data, id: uuidv4(), createdAt: Date.now() }
    await db.savingscontributions.insert(doc)
    setContributions((prev) => [...prev, doc].sort((a, b) => a.createdAt - b.createdAt))
  }, [])

  const removeLastEntry = useCallback(
    async (accountId: string) => {
      const sorted = contributions.filter((c) => c.accountId === accountId).sort((a, b) => b.createdAt - a.createdAt)
      if (sorted.length === 0) return
      const db = await getDatabase()
      const doc = await db.savingscontributions.findOne(sorted[0].id).exec()
      if (doc) await doc.remove()
      setContributions((prev) => prev.filter((c) => c.id !== sorted[0].id))
    },
    [contributions]
  )

  const removeLastOfType = useCallback(
    async (accountId: string, type: SavingsContribution['type']) => {
      const sorted = contributions
        .filter((c) => c.accountId === accountId && c.type === type)
        .sort((a, b) => b.createdAt - a.createdAt)
      if (sorted.length === 0) return
      const db = await getDatabase()
      const doc = await db.savingscontributions.findOne(sorted[0].id).exec()
      if (doc) await doc.remove()
      setContributions((prev) => prev.filter((c) => c.id !== sorted[0].id))
    },
    [contributions]
  )

  /** Reorder accounts by dragging — updates sortOrder for all affected accounts */
  const reorderAccounts = useCallback(
    async (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return
      const reordered = [...accounts]
      const [moved] = reordered.splice(fromIndex, 1)
      reordered.splice(toIndex, 0, moved)
      const updated = reordered.map((a, i) => ({ ...a, sortOrder: i }))
      setAccounts(updated)
      const db = await getDatabase()
      for (const acc of updated) {
        const doc = await db.savingsaccounts.findOne(acc.id).exec()
        if (doc) await doc.patch({ sortOrder: acc.sortOrder })
      }
    },
    [accounts]
  )

  /** Refresh SEK rate (e.g. after manual override) */
  const refreshSekRate = useCallback(() => {
    getSekToGbp().then(setSekToGbp)
  }, [])

  return {
    accounts,
    contributions,
    sekToGbp,
    isLoading,
    getBalance,
    getContributionsTotal,
    getHistory,
    getBalanceTimeSeries,
    addAccount,
    removeAccount,
    updateAccount,
    addContribution,
    removeLastEntry,
    removeLastOfType,
    reorderAccounts,
    refreshSekRate,
  }
}
