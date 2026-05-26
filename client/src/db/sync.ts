import { fetchTransactions } from '../services/api'
import { getDatabase } from './database'

const CACHE_TTL_MS = 5 * 60 * 1000

export async function isCacheStale(collectionId: 'transactions'): Promise<boolean> {
  const db = await getDatabase()
  const doc = await db.syncstate.findOne(collectionId).exec()
  if (!doc) return true
  return Date.now() - doc.lastSyncedAt > CACHE_TTL_MS
}

export async function syncTransactions(force = false): Promise<void> {
  if (!force && !(await isCacheStale('transactions'))) return

  const db = await getDatabase()
  const transactions = await fetchTransactions()

  await db.transactions.bulkUpsert(transactions)

  await db.syncstate.upsert({
    id: 'transactions',
    lastSyncedAt: Date.now(),
    rowCount: transactions.length,
  })
}

export async function syncAll(force = false): Promise<void> {
  await syncTransactions(force)
}
