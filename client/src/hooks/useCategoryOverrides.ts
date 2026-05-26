/**
 * useCategoryOverrides
 *
 * Stores user-defined category overrides in localStorage.
 * Two scopes:
 *  - byName  (merchant-wide): normalised merchant name → category
 *  - byId    (single tx):     transaction id → category
 *
 * Resolution order: byName wins over byId (merchant-level is more intentional).
 *
 * Dispatches a custom DOM event so every hook instance across the page
 * re-syncs without needing a global store.
 */

import { useState, useEffect } from 'react'

const STORAGE_KEY = 'finance_category_overrides'
const CHANGE_EVENT = 'finCategoryOverridesChanged'

export interface CategoryOverrides {
  byName: Record<string, string>
  byId: Record<string, string>
}

function read(): CategoryOverrides {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return {
      byName: parsed.byName ?? {},
      byId: parsed.byId ?? {},
    }
  } catch {
    return { byName: {}, byId: {} }
  }
}

function write(o: CategoryOverrides) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(o))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Normalise a merchant name to a stable lookup key */
function nameKey(name: string) {
  return name.trim().toLowerCase()
}

/** Resolve the effective category for a transaction, applying any override */
export function resolveCategory(
  overrides: CategoryOverrides,
  txId: string,
  txName: string,
  originalCategory: string,
): string {
  return (
    overrides.byName[nameKey(txName)] ??
    overrides.byId[txId] ??
    originalCategory
  )
}

export function useCategoryOverrides() {
  const [overrides, setOverrides] = useState<CategoryOverrides>(read)

  useEffect(() => {
    const handler = () => setOverrides(read())
    window.addEventListener(CHANGE_EVENT, handler)
    return () => window.removeEventListener(CHANGE_EVENT, handler)
  }, [])

  /** Save a category override for a transaction.
   *  applyToAll=true → stores under byName (merchant-wide) and clears any byId entry.
   *  applyToAll=false → stores under byId (this tx only) and leaves byName untouched.
   */
  function saveOverride(
    txId: string,
    merchantName: string,
    category: string,
    applyToAll: boolean,
  ) {
    const current = read()
    if (applyToAll) {
      current.byName[nameKey(merchantName)] = category
      delete current.byId[txId]
    } else {
      current.byId[txId] = category
      // If there is a merchant-level override for this name, remove it so the
      // per-tx override is visible.
      delete current.byName[nameKey(merchantName)]
    }
    write(current)
  }

  /** Remove all overrides (byName and byId) for a given transaction/merchant */
  function removeOverride(txId: string, merchantName: string) {
    const current = read()
    delete current.byId[txId]
    delete current.byName[nameKey(merchantName)]
    write(current)
  }

  /** Returns the effective category for a transaction */
  function getEffectiveCategory(txId: string, txName: string, original: string) {
    return resolveCategory(overrides, txId, txName, original)
  }

  /** True if any override is active for this tx/merchant */
  function hasOverride(txId: string, txName: string) {
    return (
      nameKey(txName) in overrides.byName ||
      txId in overrides.byId
    )
  }

  return { overrides, saveOverride, removeOverride, getEffectiveCategory, hasOverride }
}
