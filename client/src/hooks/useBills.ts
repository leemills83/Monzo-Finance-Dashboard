import { useEffect, useState, useCallback } from 'react'
import { getDatabase } from '../db/database'
import type { Bill, BillFilters } from '../types'
import { v4 as uuidv4 } from 'uuid'

export function useBills(filters?: Partial<BillFilters>) {
  const [bills, setBills] = useState<Bill[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let sub: { unsubscribe: () => void } | null = null

    getDatabase().then((db) => {
      const observable = db.bills.find().$.subscribe((docs) => {
        let results = docs.map((d) => d.toJSON() as Bill)

        if (!filters?.showCancelled) {
          results = results.filter((b) => !b.isArchived && b.isActive)
        }
        if (filters?.category) {
          results = results.filter((b) => b.category === filters.category)
        }
        if (filters?.search) {
          const s = filters.search.toLowerCase()
          results = results.filter((b) => b.name.toLowerCase().includes(s))
        }

        results.sort((a, b) => a.dueDay - b.dueDay)
        setBills(results)
        setIsLoading(false)
      })

      sub = observable
    }).catch((err) => {
      console.error('[useBills] DB error:', err)
      setIsLoading(false)
    })

    return () => sub?.unsubscribe()
  }, [filters?.showCancelled, filters?.category, filters?.search])

  const addBill = useCallback(
    async (bill: Omit<Bill, 'id' | 'source' | 'createdAt'>) => {
      const db = await getDatabase()
      await db.bills.insert({
        ...bill,
        id: uuidv4(),
        source: 'local' as const,
        createdAt: Date.now(),
      })
    },
    []
  )

  const archiveBill = useCallback(async (id: string) => {
    const db = await getDatabase()
    const doc = await db.bills.findOne(id).exec()
    if (doc) await doc.patch({ isArchived: true, isActive: false })
  }, [])

  const unarchiveBill = useCallback(async (id: string) => {
    const db = await getDatabase()
    const doc = await db.bills.findOne(id).exec()
    if (doc) await doc.patch({ isArchived: false, isActive: true })
  }, [])

  const updateBill = useCallback(async (id: string, changes: Partial<Omit<Bill, 'id' | 'source' | 'createdAt'>>) => {
    const db = await getDatabase()
    const doc = await db.bills.findOne(id).exec()
    if (doc) await doc.patch(changes)
  }, [])

  return { bills, isLoading, addBill, archiveBill, unarchiveBill, updateBill }
}
