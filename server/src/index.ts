import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import session from 'express-session'
import authRoutes from './routes/auth.js'
import transactionRoutes from './routes/transactions.js'

declare module 'express-session' {
  interface SessionData {
    tokens: {
      access_token?: string | null
      refresh_token?: string | null
      expiry_date?: number | null
      token_type?: string | null
      id_token?: string | null
      scope?: string
    }
  }
}

const app = express()
const PORT = parseInt(process.env.PORT ?? '3001')
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173'

app.use(cors({
  origin: CLIENT_URL,
  credentials: true,
}))

app.use(express.json())

app.use(session({
  secret: process.env.SESSION_SECRET ?? 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}))

app.use('/auth', authRoutes)
app.use('/api/transactions', transactionRoutes)

app.get('/health', (_req, res) => res.json({ ok: true }))

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: err.message })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
