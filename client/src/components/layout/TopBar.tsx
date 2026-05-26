import { useAuth } from '../../contexts/AuthContext'
import { logout } from '../../services/api'
import { useSync } from '../../hooks/useSync'
import { formatDistanceToNow } from 'date-fns'
import styles from './TopBar.module.css'

interface TopBarProps {
  title: string
}

export function TopBar({ title }: TopBarProps) {
  const { user, setUser } = useAuth()
  const { isSyncing, lastSynced, sync } = useSync()

  const handleLogout = async () => {
    await logout()
    setUser(null)
  }

  const handleSync = () => sync(true)

  return (
    <header className={styles.topBar}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions}>
        <div className={styles.syncStatus}>
          {isSyncing ? (
            <span className={styles.syncing}>
              <span className={styles.spinner} />
              Syncing…
            </span>
          ) : lastSynced ? (
            <span className={styles.lastSynced}>
              Updated {formatDistanceToNow(lastSynced, { addSuffix: true })}
            </span>
          ) : null}
          <button
            className={styles.syncBtn}
            onClick={handleSync}
            disabled={isSyncing}
            title="Refresh data"
          >
            🔄
          </button>
        </div>
        {user && (
          <div className={styles.user}>
            {user.picture && (
              <img
                src={user.picture}
                alt={user.name}
                className={styles.avatar}
              />
            )}
            <span className={styles.userName}>{user.name}</span>
            <button className={styles.logoutBtn} onClick={handleLogout}>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
