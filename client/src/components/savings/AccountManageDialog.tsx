import { useState, useEffect, useMemo } from 'react'
import { format } from 'date-fns'
import type { SavingsAccount, SavingsContribution, Transaction } from '../../types'
import styles from './AccountManageDialog.module.css'

interface Props {
  account: SavingsAccount | null
  history: SavingsContribution[]
  sekToGbp: number
  transactions: Transaction[]
  onClose: () => void
  onUpdateAccount: (id: string, changes: Partial<Omit<SavingsAccount, 'id' | 'createdAt'>>) => void
  onAddContribution: (data: Omit<SavingsContribution, 'id' | 'createdAt'>) => void
  onRemoveLast: (accountId: string) => void
  onRemoveLastInterest: (accountId: string) => void
  onDelete: (id: string) => void
}

function fmtGbp(n: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

export function AccountManageDialog({
  account,
  history,
  sekToGbp,
  transactions,
  onClose,
  onUpdateAccount,
  onAddContribution,
  onRemoveLast,
  onRemoveLastInterest,
  onDelete,
}: Props) {
  // Details form
  const [name, setName] = useState('')
  const [provider, setProvider] = useState('')
  const [aer, setAer] = useState('')
  const [startingBalance, setStartingBalance] = useState('')
  const [isGrowthOnly, setIsGrowthOnly] = useState(false)
  const [notes, setNotes] = useState('')
  const [detailsDirty, setDetailsDirty] = useState(false)

  // ISA-specific fields
  const [isFlexibleIsa, setIsFlexibleIsa] = useState(false)
  const [isaExcludeFromAllowance, setIsaExcludeFromAllowance] = useState(false)
  const [taxYearStartContrib, setTaxYearStartContrib] = useState('')
  const [taxYearFlexibleBalance, setTaxYearFlexibleBalance] = useState('')

  // Contribution/value form
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Transaction picker
  const [addMode, setAddMode] = useState<'manual' | 'from-tx'>('manual')
  const [txSearch, setTxSearch] = useState('')

  // Interest form
  const [interestAmount, setInterestAmount] = useState('')
  const [interestDate, setInterestDate] = useState(todayISO())
  const [interestNote, setInterestNote] = useState('')

  useEffect(() => {
    if (!account) return
    setName(account.name)
    setProvider(account.provider)
    setAer(account.aer > 0 ? String(account.aer) : '')
    setStartingBalance(String(account.startingBalance))
    setIsGrowthOnly(account.isGrowthOnly)
    setNotes(account.notes)
    setIsFlexibleIsa(account.isFlexibleIsa)
    setIsaExcludeFromAllowance(account.isaExcludeFromAllowance)
    setTaxYearStartContrib(account.taxYearStartContrib > 0 ? String(account.taxYearStartContrib) : '')
    setTaxYearFlexibleBalance(account.taxYearFlexibleBalance > 0 ? String(account.taxYearFlexibleBalance) : '')
    setDetailsDirty(false)
    setAmount('')
    setDate(todayISO())
    setNote('')
    setConfirmDelete(false)
    setAddMode('manual')
    setTxSearch('')
    setInterestAmount('')
    setInterestDate(todayISO())
    setInterestNote('')
  }, [account])

  // Filtered debit transactions for the picker (must be before early return — rules of hooks)
  const filteredTxs = useMemo(() => {
    if (!account) return []
    const q = txSearch.toLowerCase().trim()
    return transactions
      .filter((t) => {
        if (t.amount >= 0) return false
        const name = (t.name || t.description || '').toLowerCase()
        return q === '' || name.includes(q) || t.category?.toLowerCase().includes(q)
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 80)
  }, [account, transactions, txSearch])

  if (!account) return null

  const isSek = account.currency === 'SEK'
  const showInterestSection =
    (account.type === 'ISA' || account.type === 'Savings') && !account.isGrowthOnly

  // Split history by type
  const contributionHistory = history.filter((h) => h.type !== 'interest')
  const interestHistory = history.filter((h) => h.type === 'interest')

  const handleSaveDetails = () => {
    onUpdateAccount(account.id, {
      name: name.trim() || account.name,
      provider: provider.trim() || account.provider,
      aer: parseFloat(aer) || 0,
      startingBalance: parseFloat(startingBalance) || 0,
      isGrowthOnly,
      notes,
      isFlexibleIsa,
      isaExcludeFromAllowance,
      taxYearStartContrib: parseFloat(taxYearStartContrib) || 0,
      taxYearFlexibleBalance: parseFloat(taxYearFlexibleBalance) || 0,
    })
    setDetailsDirty(false)
  }

  const handleAddEntry = () => {
    const parsed = parseFloat(amount)
    if (isNaN(parsed) || parsed === 0) return
    onAddContribution({
      accountId: account.id,
      amount: parsed,
      date,
      note: note.trim(),
      type: account.isGrowthOnly ? 'value_update' : 'contribution',
    })
    setAmount('')
    setDate(todayISO())
    setNote('')
  }

  const handleAddInterest = () => {
    const parsed = parseFloat(interestAmount)
    if (isNaN(parsed) || parsed === 0) return
    onAddContribution({
      accountId: account.id,
      amount: parsed,
      date: interestDate,
      note: interestNote.trim(),
      type: 'interest',
    })
    setInterestAmount('')
    setInterestDate(todayISO())
    setInterestNote('')
  }

  const handleDelete = () => {
    onDelete(account.id)
    onClose()
  }

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.dialog}>

        {/* Header */}
        <div className={styles.dialogHeader}>
          <div>
            <div className={styles.headerBadges}>
              <span className={styles.typeBadge}>{account.type}</span>
              {isSek && <span className={styles.currBadge}>SEK</span>}
              {account.isGrowthOnly && <span className={styles.growthBadge}>Growth only</span>}
            </div>
            <h2 className={styles.dialogTitle}>{account.name}</h2>
            <p className={styles.dialogProvider}>{account.provider}</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.scrollArea}>

          {/* ── Section: Account Details ── */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Account Details</h3>
            <div className={styles.formGrid}>
              <label className={styles.fieldLabel}>
                Name
                <input
                  className={styles.input}
                  value={name}
                  onChange={(e) => { setName(e.target.value); setDetailsDirty(true) }}
                />
              </label>
              <label className={styles.fieldLabel}>
                Provider
                <input
                  className={styles.input}
                  value={provider}
                  onChange={(e) => { setProvider(e.target.value); setDetailsDirty(true) }}
                />
              </label>
              <label className={styles.fieldLabel}>
                AER %
                <input
                  className={styles.input}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={aer}
                  onChange={(e) => { setAer(e.target.value); setDetailsDirty(true) }}
                />
              </label>
              <label className={styles.fieldLabel}>
                Opening balance ({account.currency})
                <input
                  className={styles.input}
                  type="number"
                  step="0.01"
                  value={startingBalance}
                  onChange={(e) => { setStartingBalance(e.target.value); setDetailsDirty(true) }}
                />
              </label>
            </div>
            <label className={styles.checkboxField}>
              <input
                type="checkbox"
                checked={isGrowthOnly}
                onChange={(e) => { setIsGrowthOnly(e.target.checked); setDetailsDirty(true) }}
              />
              <span>
                <strong>Growth only</strong> — track total value updates instead of contributions
              </span>
            </label>

            {/* ISA-specific fields */}
            {account.type === 'ISA' && (
              <div className={styles.isaSection}>
                <p className={styles.isaSectionTitle}>ISA Allowance Settings</p>
                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={isFlexibleIsa}
                    onChange={(e) => { setIsFlexibleIsa(e.target.checked); setDetailsDirty(true) }}
                  />
                  <span><strong>Flexible ISA</strong> — withdrawn funds can be re-subscribed within the same tax year</span>
                </label>
                <label className={styles.checkboxField}>
                  <input
                    type="checkbox"
                    checked={isaExcludeFromAllowance}
                    onChange={(e) => { setIsaExcludeFromAllowance(e.target.checked); setDetailsDirty(true) }}
                  />
                  <span><strong>Exclude from my allowance</strong> — e.g. a spouse/partner's ISA</span>
                </label>
                {!isaExcludeFromAllowance && (
                  <div className={styles.formGrid}>
                    <label className={styles.fieldLabel}>
                      <span className={styles.fieldLabelText}>Already contributed this tax year (before app)</span>
                      <input
                        className={styles.input}
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={taxYearStartContrib}
                        onChange={(e) => { setTaxYearStartContrib(e.target.value); setDetailsDirty(true) }}
                      />
                    </label>
                    {isFlexibleIsa && (
                      <label className={styles.fieldLabel}>
                        <span className={styles.fieldLabelText}>Replaceable withdrawn amount</span>
                        <input
                          className={styles.input}
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={taxYearFlexibleBalance}
                          onChange={(e) => { setTaxYearFlexibleBalance(e.target.value); setDetailsDirty(true) }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            <label className={styles.fieldLabelFull}>
              Notes
              <textarea
                className={styles.textarea}
                rows={2}
                value={notes}
                onChange={(e) => { setNotes(e.target.value); setDetailsDirty(true) }}
              />
            </label>
            {detailsDirty && (
              <button className={styles.saveBtn} onClick={handleSaveDetails}>
                Save changes
              </button>
            )}
          </section>

          {/* ── Section: Contributions / Value Updates ── */}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {account.isGrowthOnly ? 'Value History' : 'Contributions'}
            </h3>

            {/* History list */}
            {contributionHistory.length === 0 ? (
              <p className={styles.emptyHint}>
                {account.isGrowthOnly
                  ? 'No value updates recorded yet. Use the form below to log the current value.'
                  : 'No contributions recorded yet. Add one below.'}
              </p>
            ) : (
              <ul className={styles.historyList}>
                {contributionHistory.map((item, i) => (
                  <li
                    key={item.id}
                    className={`${styles.historyItem} ${i === 0 ? styles.historyItemLatest : ''}`}
                  >
                    <div className={styles.historyLeft}>
                      <span className={styles.historyDate}>
                        {format(new Date(item.date), 'd MMM yyyy')}
                      </span>
                      {item.note && (
                        <span className={styles.historyNote}>{item.note}</span>
                      )}
                    </div>
                    <span className={styles.historyAmount}>
                      {account.isGrowthOnly
                        ? (isSek
                          ? `${item.amount.toLocaleString('sv-SE')} SEK`
                          : fmtGbp(item.amount))
                        : fmtGbp(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {/* Add entry form */}
            <div className={styles.addForm}>

              {/* Mode tabs — only shown for contribution accounts */}
              {!account.isGrowthOnly && (
                <div className={styles.modeTabs}>
                  <button
                    className={`${styles.modeTab} ${addMode === 'manual' ? styles.modeTabActive : ''}`}
                    onClick={() => setAddMode('manual')}
                  >
                    Manual
                  </button>
                  <button
                    className={`${styles.modeTab} ${addMode === 'from-tx' ? styles.modeTabActive : ''}`}
                    onClick={() => setAddMode('from-tx')}
                  >
                    From transaction
                  </button>
                </div>
              )}

              {/* ── Transaction picker ── */}
              {addMode === 'from-tx' && !account.isGrowthOnly ? (
                <div className={styles.txPicker}>
                  <input
                    className={styles.txSearch}
                    type="search"
                    placeholder="Search by merchant or category…"
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    autoFocus
                  />
                  <div className={styles.txList}>
                    {filteredTxs.length === 0 ? (
                      <p className={styles.txEmpty}>No matching transactions found.</p>
                    ) : (
                      filteredTxs.map((tx) => (
                        <button
                          key={tx.id}
                          className={styles.txRow}
                          onClick={() => {
                            setAmount(String(Math.abs(tx.amount)))
                            setDate(tx.date)
                            setNote(tx.name || tx.description || '')
                            setAddMode('manual')
                          }}
                        >
                          <span className={styles.txRowDate}>
                            {format(new Date(tx.date), 'd MMM yyyy')}
                          </span>
                          <span className={styles.txRowName}>
                            {tx.name || tx.description || 'Unknown'}
                            {tx.category && (
                              <span className={styles.txRowCat}>{tx.category}</span>
                            )}
                          </span>
                          <span className={styles.txRowAmount}>
                            {new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Math.abs(tx.amount))}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                /* ── Manual form ── */
                <>
                  {!account.isGrowthOnly && amount && (
                    <p className={styles.txPrefilled}>✓ Pre-filled from transaction — edit if needed</p>
                  )}
                  <p className={styles.addFormTitle}>
                    {account.isGrowthOnly ? '↻ Update current value' : '+ Add contribution'}
                  </p>
                  <div className={styles.addFormRow}>
                    <label className={styles.fieldLabel}>
                      {account.isGrowthOnly ? `New total (${account.currency})` : `Amount (${account.currency})`}
                      <input
                        className={styles.input}
                        type="number"
                        step="0.01"
                        placeholder={account.isGrowthOnly ? 'e.g. 950000' : 'e.g. 500'}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </label>
                    <label className={styles.fieldLabel}>
                      Date
                      <input
                        className={styles.input}
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className={styles.fieldLabelFull}>
                    Note (optional)
                    <input
                      className={styles.input}
                      placeholder={account.isGrowthOnly ? 'e.g. Q1 2025 statement' : 'e.g. Monthly deposit'}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </label>
                  <div className={styles.addFormActions}>
                    <button
                      className={styles.addBtn}
                      onClick={handleAddEntry}
                      disabled={!amount || parseFloat(amount) === 0}
                    >
                      {account.isGrowthOnly ? 'Update value' : 'Add contribution'}
                    </button>
                    {contributionHistory.length > 0 && (
                      <button
                        className={styles.removeLastBtn}
                        onClick={() => onRemoveLast(account.id)}
                        title="Remove most recent contribution"
                      >
                        Remove last
                      </button>
                    )}
                  </div>
                </>
              )}

            </div>
          </section>

          {/* ── Section: Interest Payments (ISA + Savings only) ── */}
          {showInterestSection && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Interest Payments</h3>
              <p className={styles.interestHint}>
                Interest earned is added to your balance but does not count towards your ISA allowance or savings rate.
              </p>

              {interestHistory.length === 0 ? (
                <p className={styles.emptyHint}>No interest payments recorded yet.</p>
              ) : (
                <ul className={styles.historyList}>
                  {interestHistory.map((item, i) => (
                    <li
                      key={item.id}
                      className={`${styles.historyItem} ${styles.historyItemInterest} ${i === 0 ? styles.historyItemLatest : ''}`}
                    >
                      <div className={styles.historyLeft}>
                        <span className={styles.historyDate}>
                          {format(new Date(item.date), 'd MMM yyyy')}
                        </span>
                        {item.note && (
                          <span className={styles.historyNote}>{item.note}</span>
                        )}
                      </div>
                      <span className={`${styles.historyAmount} ${styles.historyAmountInterest}`}>
                        +{fmtGbp(item.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className={styles.addForm}>
                <p className={styles.addFormTitle}>+ Record interest payment</p>
                <div className={styles.addFormRow}>
                  <label className={styles.fieldLabel}>
                    Amount (£)
                    <input
                      className={styles.input}
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 42.50"
                      value={interestAmount}
                      onChange={(e) => setInterestAmount(e.target.value)}
                    />
                  </label>
                  <label className={styles.fieldLabel}>
                    Date paid
                    <input
                      className={styles.input}
                      type="date"
                      value={interestDate}
                      onChange={(e) => setInterestDate(e.target.value)}
                    />
                  </label>
                </div>
                <label className={styles.fieldLabelFull}>
                  Note (optional)
                  <input
                    className={styles.input}
                    placeholder="e.g. Monthly interest"
                    value={interestNote}
                    onChange={(e) => setInterestNote(e.target.value)}
                  />
                </label>
                <div className={styles.addFormActions}>
                  <button
                    className={styles.addBtn}
                    onClick={handleAddInterest}
                    disabled={!interestAmount || parseFloat(interestAmount) <= 0}
                  >
                    Add interest payment
                  </button>
                  {interestHistory.length > 0 && (
                    <button
                      className={styles.removeLastBtn}
                      onClick={() => onRemoveLastInterest(account.id)}
                      title="Remove most recent interest payment"
                    >
                      Remove last
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ── Section: Danger zone ── */}
          <section className={styles.dangerSection}>
            {!confirmDelete ? (
              <button
                className={styles.deleteBtn}
                onClick={() => setConfirmDelete(true)}
              >
                🗑 Delete this account
              </button>
            ) : (
              <div className={styles.confirmDelete}>
                <p>This will permanently delete the account and all its history.</p>
                <div className={styles.confirmDeleteActions}>
                  <button className={styles.confirmDeleteYes} onClick={handleDelete}>
                    Yes, delete
                  </button>
                  <button className={styles.confirmDeleteNo} onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  )
}
