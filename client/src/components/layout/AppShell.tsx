import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'
import styles from './AppShell.module.css'

const pageTitles: Record<string, string> = {
  '/': 'Summary',
  '/transactions': 'Transactions',
  '/savings': 'Savings & Pensions',
  '/settings': 'Settings',
}

export function AppShell() {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Finance Dashboard'

  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <TopBar title={title} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
