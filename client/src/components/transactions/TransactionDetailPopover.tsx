import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import type { Transaction } from '../../types'
import { useCategoryOverrides } from '../../hooks/useCategoryOverrides'
import styles from './TransactionDetailPopover.module.css'

interface Props {
  transaction: Transaction | null
  availableCategories?: string[]
  onClose: () => void
}

const CATEGORY_EMOJI: Record<string, string> = {
  'eating out': '🍽️',
  'groceries': '🛒',
  'transport': '🚗',
  'entertainment': '🎬',
  'bills': '📋',
  'shopping': '🛍️',
  'transfers': '💸',
  'income': '💰',
  'general': '💳',
  'savings': '🏦',
  'health': '🏥',
  'family': '👨‍👩‍👧',
  'holidays': '✈️',
  'hobbies': '🎮',
  'personal care': '💅',
  'expenses': '📊',
}

function fmt(n: number, currency = 'GBP') {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(n)
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : format(d, 'EEEE d MMMM yyyy')
}

export function TransactionDetailPopover({ transaction: tx, availableCategories = [], onClose }: Props) {
  const { saveOverride, removeOverride, hasOverride } = useCategoryOverrides()

  // Edit state — reset whenever the selected transaction changes
  const [editCategory, setEditCategory] = useState('')
  const [applyToAll, setApplyToAll] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!tx) return
    setEditCategory(tx.category || '')
    setApplyToAll(false)
    setEditOpen(false)
    setSaved(false)

    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [tx, onClose])

  if (!tx) return null

  const merchantName = tx.name || tx.description || 'Unknown'
  const isOverridden = hasOverride(tx.id, merchantName)

  // Build the category list: union of known emojis + passed-in categories, sorted
  const allCategories = [
    ...new Set([
      ...Object.keys(CATEGORY_EMOJI).map((k) => k.charAt(0).toUpperCase() + k.slice(1)),
      ...availableCategories,
    ]),
  ].sort()

  const displayEmoji = tx.emoji || CATEGORY_EMOJI[tx.category?.toLowerCase()] || '💳'
  const hasAddress = !!tx.address?.trim()
  const mapSrc = hasAddress
    ? `https://maps.google.com/maps?q=${encodeURIComponent(tx.address!)}&output=embed&z=16`
    : null
  const mapsLink = hasAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(tx.address!)}`
    : null
  const isDebit = tx.amount < 0
  const showLocalAmount =
    tx.localCurrency &&
    tx.localCurrency !== 'GBP' &&
    tx.localCurrency !== tx.currency &&
    tx.localAmount &&
    tx.localAmount !== 0

  const handleSave = () => {
    saveOverride(tx.id, merchantName, editCategory, applyToAll)
    setSaved(true)
    setEditOpen(false)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleRemove = () => {
    removeOverride(tx.id, merchantName)
    setEditOpen(false)
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.popover} onClick={(e) => e.stopPropagation()}>

        {/* Top third — map or gradient hero */}
        <div className={styles.hero}>
          {mapSrc ? (
            <iframe
              className={styles.map}
              src={mapSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Transaction location"
            />
          ) : (
            <div className={styles.heroGradient}>
              <span className={styles.heroEmoji}>{displayEmoji}</span>
            </div>
          )}
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Details */}
        <div className={styles.body}>
          <div className={styles.titleRow}>
            {hasAddress && <span className={styles.titleEmoji}>{displayEmoji}</span>}
            <div>
              <h2 className={styles.name}>{merchantName}</h2>
              <p className={styles.meta}>
                {fmtDate(tx.date)}
                {tx.time && <> · {tx.time}</>}
                {tx.category && (
                  <>
                    {' '}·{' '}
                    <span className={`${styles.categoryChip} ${isOverridden ? styles.categoryChipOverride : ''}`}>
                      {tx.category}
                      {isOverridden && <span className={styles.overrideTag}>custom</span>}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className={styles.amountRow}>
            <span className={isDebit ? styles.amountDebit : styles.amountCredit}>
              {isDebit ? '' : '+'}{fmt(tx.amount)}
            </span>
            {showLocalAmount && (
              <span className={styles.localAmount}>
                {fmt(tx.localAmount!, tx.localCurrency!)} {tx.localCurrency}
              </span>
            )}
          </div>

          <div className={styles.details}>
            {hasAddress && (
              <div className={styles.detailRow}>
                <span className={styles.detailIcon}>📍</span>
                <div className={styles.detailContent}>
                  <span className={styles.detailText}>{tx.address}</span>
                  <a
                    href={mapsLink!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.mapsLink}
                  >
                    Open in Google Maps ↗
                  </a>
                </div>
              </div>
            )}

            {tx.notes?.trim() && (
              <div className={styles.detailRow}>
                <span className={styles.detailIcon}>📝</span>
                <span className={styles.detailText}>{tx.notes}</span>
              </div>
            )}

            {tx.description?.trim() && tx.description !== tx.name && (
              <div className={styles.detailRow}>
                <span className={styles.detailIcon}>ℹ️</span>
                <span className={styles.detailText}>{tx.description}</span>
              </div>
            )}

            <div className={styles.detailRow}>
              <span className={styles.detailIcon}>🏦</span>
              <span className={styles.detailText}>{tx.account}</span>
            </div>

            {tx.type?.trim() && (
              <div className={styles.detailRow}>
                <span className={styles.detailIcon}>🔖</span>
                <span className={styles.detailText}>{tx.type}</span>
              </div>
            )}
          </div>

          {/* ── Category override section ── */}
          <div className={styles.categoryEdit}>
            <div className={styles.categoryEditHeader}>
              <span className={styles.categoryEditLabel}>Category</span>
              {saved && <span className={styles.savedBadge}>✓ Saved</span>}
              {!editOpen && (
                <button
                  className={styles.editCategoryBtn}
                  onClick={() => { setEditOpen(true); setEditCategory(tx.category || '') }}
                >
                  {isOverridden ? '✏️ Edit override' : '✏️ Override'}
                </button>
              )}
              {isOverridden && !editOpen && (
                <button className={styles.removeOverrideBtn} onClick={handleRemove}>
                  ✕ Remove
                </button>
              )}
            </div>

            {editOpen && (
              <div className={styles.categoryEditForm}>
                <select
                  className={styles.categorySelect}
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  autoFocus
                >
                  {allCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  {/* Always include the current value even if not in the list */}
                  {editCategory && !allCategories.includes(editCategory) && (
                    <option value={editCategory}>{editCategory}</option>
                  )}
                </select>

                <label className={styles.applyAllLabel}>
                  <input
                    type="checkbox"
                    className={styles.applyAllCheckbox}
                    checked={applyToAll}
                    onChange={(e) => setApplyToAll(e.target.checked)}
                  />
                  <span>
                    Apply to all <strong>{merchantName}</strong> transactions
                  </span>
                </label>

                <div className={styles.categoryEditActions}>
                  <button className={styles.saveCategoryBtn} onClick={handleSave}>
                    Save
                  </button>
                  <button
                    className={styles.cancelCategoryBtn}
                    onClick={() => setEditOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
