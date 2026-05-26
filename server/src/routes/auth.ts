import { Router } from 'express'
import { createOAuthClient, SCOPES } from '../services/googleAuth.js'
import { google } from 'googleapis'

const router = Router()

router.get('/google', (_req, res) => {
  const oauth2 = createOAuthClient()
  const url = oauth2.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  })
  res.redirect(url)
})

router.get('/callback', async (req, res) => {
  const { code } = req.query
  if (!code || typeof code !== 'string') {
    res.status(400).send('Missing code')
    return
  }

  const oauth2 = createOAuthClient()
  const { tokens } = await oauth2.getToken(code)
  req.session.tokens = tokens

  const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'
  res.redirect(clientUrl)
})

router.get('/me', async (req, res) => {
  if (!req.session.tokens) {
    res.status(401).json(null)
    return
  }

  const oauth2 = createOAuthClient()
  oauth2.setCredentials(req.session.tokens)

  const oauth2Api = google.oauth2({ version: 'v2', auth: oauth2 })
  const { data } = await oauth2Api.userinfo.get()

  res.json({
    email: data.email ?? '',
    name: data.name ?? '',
    picture: data.picture ?? '',
  })
})

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173'
    res.redirect(`${clientUrl}/login`)
  })
})

export default router
