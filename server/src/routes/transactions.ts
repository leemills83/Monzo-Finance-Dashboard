import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { createOAuthClient } from '../services/googleAuth.js'
import { fetchTransactions } from '../services/sheets.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  const oauth2 = createOAuthClient()
  oauth2.setCredentials(req.session.tokens!)

  const transactions = await fetchTransactions(oauth2)
  res.json(transactions)
})

export default router
