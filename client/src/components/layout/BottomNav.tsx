import { NavLink } from 'react-router-dom'
import styles from './BottomNav.module.css'

const navItems = [
  { to: '/', label: 'Summary', icon: '📊', exact: true },
  { to: '/transactions', label: 'Transactions', icon: '💳', exact: false },
  { to: '/savings', label: 'Savings', icon: '💰', exact: false },
  { to: '/settings', label: 'Settings', icon: '⚙️', exact: false },
]

export function BottomNav() {
  return (
    <nav className={styles.bottomNav}>
      {navItems.map(({ to, label, icon, exact }) => (
        <NavLink
          key={to}
          to={to}
          end={exact}
          className={({ isActive }) =>
            `${styles.navItem} ${isActive ? styles.navItemActive : ''}`
          }
        >
          <span className={styles.icon}>{icon}</span>
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
