import { NavLink } from 'react-router-dom'
import styles from './Sidebar.module.css'

const navItems = [
  { to: '/', label: 'Summary', icon: '📊', exact: true },
  { to: '/transactions', label: 'Transactions', icon: '💳', exact: false },
  { to: '/savings', label: 'Savings & Pensions', icon: '💰', exact: false },
  { to: '/settings', label: 'Settings', icon: '⚙️', exact: false },
]

export function Sidebar() {
  return (
    <nav className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>💹</span>
        <span className={styles.logoText}>Finance</span>
      </div>
      <ul className={styles.navList}>
        {navItems.map(({ to, label, icon, exact }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={exact}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
              }
            >
              <span className={styles.navIcon}>{icon}</span>
              <span className={styles.navLabel}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
