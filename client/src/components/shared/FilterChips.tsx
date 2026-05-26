import styles from './FilterChips.module.css'

interface FilterChip {
  label: string
  value: string
  active: boolean
}

interface FilterChipsProps {
  chips: FilterChip[]
  onSelect: (value: string) => void
  onClearAll?: () => void
  label?: string
}

export function FilterChips({ chips, onSelect, onClearAll, label }: FilterChipsProps) {
  const hasActive = chips.some((c) => c.active)
  return (
    <div className={styles.container}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.chips}>
        {chips.map((chip) => (
          <button
            key={chip.value}
            className={`${styles.chip} ${chip.active ? styles.chipActive : ''}`}
            onClick={() => onSelect(chip.value)}
          >
            {chip.active && <span className={styles.checkmark}>✓</span>}
            {chip.label}
          </button>
        ))}
        {hasActive && onClearAll && (
          <button className={styles.clearBtn} onClick={onClearAll}>
            ✕ Clear
          </button>
        )}
      </div>
    </div>
  )
}
