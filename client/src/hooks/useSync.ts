import { useCallback, useEffect, useState } from 'react'
import { syncAll } from '../db/sync'

export function useSync() {
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sync = useCallback(async (force = false) => {
    setIsSyncing(true)
    setError(null)
    try {
      await syncAll(force)
      setLastSynced(new Date())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }, [])

  // Initial sync on mount
  useEffect(() => {
    sync()
  }, [sync])

  // Refresh on window focus if data might be stale
  useEffect(() => {
    const handler = () => sync()
    window.addEventListener('focus', handler)
    return () => window.removeEventListener('focus', handler)
  }, [sync])

  return { isSyncing, lastSynced, error, sync }
}
