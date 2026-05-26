import { google } from 'googleapis'
import type { OAuth2Client } from 'googleapis-common'

interface Transaction {
  id: string
  date: string
  time: string
  type: string
  name: string
  emoji: string
  category: string
  amount: number
  currency: string
  localAmount: number
  localCurrency: string
  notes: string
  description: string
  address: string
  moneyOut: number
  moneyIn: number
  account: string
  rowIndex: number
}

function normaliseDate(raw: string): string {
  if (!raw) return ''
  // DD/MM/YYYY → YYYY-MM-DD
  const ukMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (ukMatch) return `${ukMatch[3]}-${ukMatch[2].padStart(2, '0')}-${ukMatch[1].padStart(2, '0')}`
  // DD-MM-YYYY → YYYY-MM-DD
  const dashMatch = raw.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
  if (dashMatch) return `${dashMatch[3]}-${dashMatch[2].padStart(2, '0')}-${dashMatch[1].padStart(2, '0')}`
  // Already ISO or other — return as-is
  return raw
}

function normaliseHeaders(row: string[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (let i = 0; i < row.length; i++) {
    map[row[i].trim().toLowerCase()] = i
  }
  return map
}

function col(row: string[], idx: number | undefined): string {
  if (idx === undefined || idx < 0) return ''
  return (row[idx] ?? '').trim()
}

function parseAmount(s: string): number {
  if (!s) return 0
  return parseFloat(s.replace(/[£,]/g, '')) || 0
}

async function findSpreadsheetByName(auth: OAuth2Client, name: string): Promise<string | null> {
  const drive = google.drive({ version: 'v3', auth })
  const res = await drive.files.list({
    q: `name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
    fields: 'files(id, name)',
    spaces: 'drive',
    pageSize: 5,
  })
  const files = res.data.files ?? []
  return files[0]?.id ?? null
}

export async function fetchTransactions(auth: OAuth2Client): Promise<Transaction[]> {
  const sheets = google.sheets({ version: 'v4', auth })
  const spreadsheetId = await findSpreadsheetByName(auth, 'Monzo transactions')
  if (!spreadsheetId) throw new Error('Could not find "Monzo transactions" spreadsheet in Google Drive')

  // Get all sheet tabs
  const metaRes = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties' })
  const sheetTabs = metaRes.data.sheets ?? []

  const allTransactions: Transaction[] = []

  for (const tab of sheetTabs) {
    const tabName = tab.properties?.title ?? 'Unknown'
    const range = `'${tabName}'!A:Z`

    let rows: string[][]
    try {
      const res = await sheets.spreadsheets.values.get({ spreadsheetId, range })
      rows = (res.data.values ?? []) as string[][]
    } catch {
      continue
    }
    if (rows.length < 2) continue

    const headers = normaliseHeaders(rows[0])
    const txData = rows.slice(1)

    // Log all column names for the first tab to help diagnose available fields
    if (allTransactions.length === 0) {
      console.log(`[transactions] columns in "${tabName}":`, Object.keys(headers).join(', '))
    }

    // Map common Monzo export column names
    const idIdx = headers['transaction id'] ?? headers['id']
    const dateIdx = headers['date']
    const timeIdx = headers['time']
    const typeIdx = headers['type']
    const nameIdx = headers['name']
    const emojiIdx = headers['emoji']
    const categoryIdx = headers['category']
    const amountIdx = headers['amount']
    const currencyIdx = headers['currency']
    const localAmountIdx = headers['local amount']
    const localCurrencyIdx = headers['local currency']
    const notesIdx = headers['notes and #tags'] ?? headers['notes']
    const descIdx = headers['description']
    const addressIdx = headers['address']
    const moneyOutIdx = headers['money out']
    const moneyInIdx = headers['money in']

    for (let i = 0; i < txData.length; i++) {
      const row = txData[i]
      if (!row || row.every((c) => !c)) continue

      const dateStr = col(row, dateIdx)
      if (!dateStr) continue

      const moneyOut = parseAmount(col(row, moneyOutIdx))
      const moneyIn = parseAmount(col(row, moneyInIdx))
      let amount = parseAmount(col(row, amountIdx))
      if (amount === 0) amount = moneyIn > 0 ? moneyIn : -moneyOut

      const rawId = col(row, idIdx)
      const id = rawId || `${tabName}-${i}`

      allTransactions.push({
        id,
        date: normaliseDate(dateStr),
        time: col(row, timeIdx),
        type: col(row, typeIdx),
        name: col(row, nameIdx),
        emoji: col(row, emojiIdx),
        category: col(row, categoryIdx),
        amount,
        currency: col(row, currencyIdx) || 'GBP',
        localAmount: parseAmount(col(row, localAmountIdx)),
        localCurrency: col(row, localCurrencyIdx),
        notes: col(row, notesIdx),
        description: col(row, descIdx),
        address: col(row, addressIdx),
        moneyOut,
        moneyIn,
        account: tabName,
        rowIndex: i + 2,
      })
    }
  }

  return allTransactions
}

