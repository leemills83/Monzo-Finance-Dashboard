# Finance Dashboard

A personal finance dashboard that pulls read-only data from your Google Sheets (Monzo export + bills spreadsheet) and presents it as a rich, interactive web app. All data lives locally in your browser via IndexedDB — nothing is ever written back to your sheets.

---

## Features

### Summary
- **Balance overview** — current account, joint account, and savings totals
- **Upcoming bills** — sortable, filterable table with auto-detection of paid bills from transactions
- **Balance forecast** — 30-day projected balance after upcoming bills
- **Net cash flow** — income vs spending for the current pay period
- **Top spends & merchants** — biggest outgoings this period
- **Spending by category** — pie chart breakdown
- **Spending trends** — line chart over time with daily/weekly/monthly toggle
- **Untracked recurring payments** — detects regular charges not yet added as bills
- Drag-and-drop card reordering, persisted across sessions

### Transactions
- Full transaction history with search, filtering by category/account/date/amount, and column sorting
- **Category overrides** — reassign any transaction's category; optionally apply to all transactions from the same merchant
- Click any row for a detailed popover with map (if location data is available)

### Savings & Pensions
- Track multiple accounts: ISA, Pension, Savings, Other (including SEK-denominated accounts)
- **Contributions** — log deposits manually or pick directly from a transaction
- **Interest payments** — record interest received (added to balance, excluded from ISA allowance and savings rate)
- **ISA allowance tracking** — real-time remaining allowance across all ISAs, flexible ISA support
- **Savings rate card** — % of income saved this pay period, including pot transfers and app contributions
- **Portfolio allocation** — pie chart across all accounts
- **Balance history** — area chart showing growth over time
- **Actual vs projected growth** — set a baseline date and track real performance against predicted AER
- Drag-and-drop account reordering

### Settings
- Salary day configuration with "last working day before" option (respects UK bank holidays)
- Bills pot opening balance
- SEK → GBP exchange rate override

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Design system | Material Web 2 (MD3) |
| Charts | Recharts |
| Local database | RxDB 17 + IndexedDB (Dexie) |
| Routing | React Router v7 |
| Backend | Express + TypeScript |
| Google integration | googleapis + google-spreadsheet |
| Sessions | express-session (server-side) |

---

## Prerequisites

- **Node.js** 18 or later
- **npm** 9 or later
- A Google account with:
  - A **Monzo transactions** spreadsheet in Google Drive (exported from the Monzo app)
  - Optionally an **Income, Bills & Savings** spreadsheet under `Documents/Finance/`

---

## Google Cloud Setup

You only need to do this once.

### 1. Create a Google Cloud project
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click the project dropdown → **New Project** → name it `Finance Dashboard` → **Create**

### 2. Enable APIs
3. **APIs & Services → Library**
4. Enable **Google Drive API**
5. Enable **Google Sheets API**

### 3. Create OAuth 2.0 credentials
6. **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
7. If prompted, configure the consent screen first:
   - User Type: **External**
   - App name: `Finance Dashboard`
   - Add your Google account as a **Test user**
8. Application type: **Web application**
9. Authorised redirect URI: `http://localhost:3001/auth/callback`
10. Copy the **Client ID** and **Client Secret**

---

## Installation

```bash
# Clone the repo
git clone <your-repo-url>
cd "Finance Dashboard"

# Install all dependencies (root + client + server)
npm install
```

### Configure the server

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback
SESSION_SECRET=any-random-string-at-least-32-chars
PORT=3001
CLIENT_URL=http://localhost:5173
```

---

## Running the App

From the project root:

```bash
npm run dev
```

This starts both services concurrently:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3001 |

Open **http://localhost:5173** and click **Sign in with Google**.

---

## Google Sheets Format

### Monzo transactions spreadsheet
- File name: `Monzo transactions` (searched in the root of your Drive)
- All tabs are read automatically — each tab name becomes the account name
- Expected columns (detected by header, not position):

| Column | Description |
|---|---|
| `Transaction ID` | Unique ID |
| `Date` | ISO date |
| `Time` | HH:MM:SS |
| `Type` | e.g. card_payment |
| `Name` | Merchant name |
| `Category` | Monzo category |
| `Amount` | Positive = credit, negative = debit |
| `Currency` | e.g. GBP |
| `Notes and #tags` | Free text |
| `Description` | Additional detail |
| `Money Out` / `Money In` | Absolute amounts |

### Income, Bills & Savings spreadsheet
- File path: `Documents/Finance/Income, Bills & Savings`
- The **second tab** is read for bills data
- Expected columns: `Name`, `Category`, `Amount`, `Due Day`, `Frequency`, `Active`, `Notes`

Column names are matched case-insensitively, so minor formatting differences are tolerated.

---

## Data & Privacy

- The app has **read-only** access to your Google Sheets — no data is ever written back
- OAuth tokens are stored server-side in the Express session, never exposed to the browser
- Transaction data and bills are cached locally in your browser's IndexedDB (RxDB)
- Bills added manually via the UI are stored only in your browser — they are not synced to Google Sheets
- Category overrides are stored in `localStorage`
- Signing out clears the server session; your local browser data (RxDB) persists across sign-outs

---

## Project Structure

```
Finance Dashboard/
├── package.json              # Workspace root — npm workspaces
├── client/                   # Vite + React frontend
│   └── src/
│       ├── components/       # UI components (summary, transactions, savings, shared)
│       ├── db/               # RxDB setup, schemas, sync
│       ├── hooks/            # useTransactions, useBills, useSavingsAccounts, etc.
│       ├── pages/            # SummaryPage, TransactionsPage, SavingsPage, SettingsPage
│       ├── types/            # Shared TypeScript interfaces
│       └── utils/            # UK bank holidays, date helpers
└── server/                   # Express backend
    └── src/
        ├── routes/           # /auth/*, /api/transactions, /api/bills
        ├── services/         # Google OAuth client, Sheets reader
        └── middleware/       # requireAuth
```

---

## Building for Production

```bash
npm run build
```

- Client output: `client/dist/`
- Server output: `server/dist/`

To run the compiled server:

```bash
cd server
npm start
```

Point a static file host at `client/dist/` and ensure the server's `CLIENT_URL` env var matches your deployment URL.

---

## Syncing Data

- Data is fetched from Google Sheets on first load and cached for **5 minutes**
- The cache refreshes automatically when you refocus the browser tab
- Click the **Sync** button in the top bar to force an immediate refresh
- A timestamp shows when data was last synced
