import { createRxDatabase, addRxPlugin } from 'rxdb'
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie'
import { wrappedValidateAjvStorage } from 'rxdb/plugins/validate-ajv'
import { RxDBQueryBuilderPlugin } from 'rxdb/plugins/query-builder'
import { RxDBUpdatePlugin } from 'rxdb/plugins/update'
import { RxDBDevModePlugin } from 'rxdb/plugins/dev-mode'
import { RxDBMigrationSchemaPlugin } from 'rxdb/plugins/migration-schema'
import { transactionSchema } from './schemas/transaction.schema'
import { billSchema } from './schemas/bill.schema'
import { syncStateSchema } from './schemas/syncState.schema'
import { savingsAccountSchema } from './schemas/savingsAccount.schema'
import { savingsContributionSchema } from './schemas/savingsContribution.schema'

if (import.meta.env.DEV) {
  addRxPlugin(RxDBDevModePlugin)
}
addRxPlugin(RxDBQueryBuilderPlugin)
addRxPlugin(RxDBUpdatePlugin)
addRxPlugin(RxDBMigrationSchemaPlugin)

function getStorage() {
  if (import.meta.env.DEV) {
    return wrappedValidateAjvStorage({ storage: getRxStorageDexie() })
  }
  return getRxStorageDexie()
}

// Use window-level singleton so HMR module reloads don't create duplicate databases
declare global {
  interface Window {
    __financeDb__?: Promise<ReturnType<typeof createRxDatabase>>
  }
}

async function initDB() {
  const db = await createRxDatabase({
    name: 'finance_dashboard_v2',
    storage: getStorage(),
    ignoreDuplicate: true,
  })

  await db.addCollections({
    transactions: {
      schema: transactionSchema,
      migrationStrategies: {
        1: (oldDoc) => {
          oldDoc.emoji = ''
          oldDoc.localAmount = 0
          oldDoc.localCurrency = ''
          oldDoc.address = ''
          return oldDoc
        },
      },
    },
    bills: {
      schema: billSchema,
      migrationStrategies: {
        1: (oldDoc) => { oldDoc.nextPaymentDate = ''; return oldDoc },
      },
    },
    syncstate: { schema: syncStateSchema },
    savingsaccounts: {
      schema: savingsAccountSchema,
      migrationStrategies: {
        1: (oldDoc) => {
          oldDoc.isFlexibleIsa = false
          oldDoc.isaExcludeFromAllowance = false
          oldDoc.taxYearStartContrib = 0
          oldDoc.taxYearFlexibleBalance = 0
          return oldDoc
        },
      },
    },
    savingscontributions: {
      schema: savingsContributionSchema,
      migrationStrategies: {
        // v0 → v1: added 'interest' to the type enum — no data transform needed
        1: (oldDoc) => oldDoc,
      },
    },
  })

  return db
}

export function getDatabase() {
  if (!window.__financeDb__) {
    window.__financeDb__ = initDB().catch((err) => {
      console.error('[RxDB] init failed:', err)
      window.__financeDb__ = undefined
      throw err
    })
  }
  return window.__financeDb__!
}
