import styles from './LoadingOverlay.module.css'

export function SkeletonCard({ height = 200 }: { height?: number }) {
  return (
    <div className={styles.skeleton} style={{ height }}>
      <div className={styles.shimmer} />
    </div>
  )
}

export function LoadingSpinner() {
  return (
    <div className={styles.spinner}>
      <div className={styles.spinnerRing} />
    </div>
  )
}
