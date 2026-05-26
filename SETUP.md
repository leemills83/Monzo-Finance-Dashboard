# Finance Dashboard — Setup Guide

## 1. Google Cloud Project Setup

### Create the project
1. Go to https://console.cloud.google.com
2. Click the project dropdown (top-left) → **New Project**
3. Name it `Finance Dashboard` → **Create**

### Enable the APIs
4. In the sidebar: **APIs & Services → Library**
5. Search for and enable **Google Drive API**
6. Search for and enable **Google Sheets API**

### Create OAuth 2.0 credentials
7. **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
8. If prompted, configure the consent screen first:
   - User Type: **External**
   - App name: `Finance Dashboard`
   - Add your Google account email as a **Test user** (OAuth consent screen → Test users)
9. Back in Create OAuth 2.0 Client ID:
   - Application type: **Web application**
   - Name: `Finance Dashboard Local`
   - **Authorised redirect URIs**: `http://localhost:3001/auth/callback`
   - Click **Create**
10. Copy the **Client ID** and **Client Secret** shown in the dialog

## 2. Configure the Server

```bash
cd server
cp .env.example .env
```

Edit `server/.env` and paste your credentials:
```
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback
SESSION_SECRET=any-random-string-at-least-32-chars
PORT=3001
CLIENT_URL=http://localhost:5173
```

## 3. Run the App

From the project root:
```bash
npm run dev
```

This starts:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001

Open http://localhost:5173 and click **Sign in with Google**.

## 4. Google Sheets Format

### Monzo transactions
- The app auto-detects all tabs in this spreadsheet
- Each tab name is used as the account name (e.g. "Current Account", "Joint Account")
- Expected columns (detected by header name, not position):
  `Transaction ID`, `Date`, `Time`, `Type`, `Name`, `Category`, `Amount`, `Currency`, `Notes and #tags`, `Description`, `Money Out`, `Money In`

### Income, Bills & Savings
- The **second tab** is read for bills data
- Expected columns: `Name`, `Category`, `Amount`, `Due Day`, `Frequency`, `Active`, `Notes`
- Columns are detected by header name, so minor naming differences are tolerated

## 5. Notes
- The app has **read-only** access to your Google Sheets — nothing is ever written back
- Bills you add locally (via the Add Bill dialog) are stored in your browser's IndexedDB via RxDB
- Data syncs from Google Sheets every 5 minutes or when you click the Sync button
- Sign out clears the server session (your browser data in RxDB persists)
