import { useState, useRef, useCallback } from 'react'
import type React from 'react'

interface Options {
  /** Card IDs in their default order (used when localStorage is empty or for new cards) */
  defaultOrder: string[]
  /** localStorage key to persist the order */
  storageKey: string
}

interface ContainerProps {
  onDragOver: (e: React.DragEvent) => void
  onDragEnter: () => void
  onDragLeave: () => void
  onDrop: (e: React.DragEvent) => void
  onDragEnd: () => void
}

interface HandleProps {
  draggable: true
  onDragStart: (e: React.DragEvent) => void
}

interface Result {
  /** Current ordered array of card IDs */
  order: string[]
  /** Index of the card currently being dragged (null if idle) */
  dragIndex: number | null
  /** Index of the card the dragged card is hovering over (null if none) */
  dragOverIndex: number | null
  /** Props to spread on the outer draggable wrapper div for each card */
  getContainerProps: (index: number) => ContainerProps
  /** Props to spread on the visible drag-handle element inside each card */
  getDragHandleProps: (index: number) => HandleProps
}

/**
 * Reusable drag-and-drop grid ordering hook.
 *
 * Persists card order to localStorage. Handles new cards appearing (appended
 * at the end) and stale IDs being removed gracefully.
 *
 * Usage:
 *   const dnd = useDraggableGrid({ defaultOrder: ['a','b','c'], storageKey: 'my-grid' })
 *   dnd.order.map((id, i) => (
 *     <div key={id} {...dnd.getContainerProps(i)} className={dnd.dragOverIndex === i ? styles.dragOver : ''}>
 *       <span {...dnd.getDragHandleProps(i)}>⠿</span>
 *       <CardForId id={id} />
 *     </div>
 *   ))
 */
export function useDraggableGrid({ defaultOrder, storageKey }: Options): Result {
  const [order, setOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const parsed: string[] = JSON.parse(raw)
        const known = new Set(defaultOrder)
        // Keep only IDs we still recognise, then append any newly-added ones at the end
        const valid = parsed.filter((id) => known.has(id))
        const missing = defaultOrder.filter((id) => !valid.includes(id))
        return [...valid, ...missing]
      }
    } catch { /* ignore corrupt localStorage */ }
    return [...defaultOrder]
  })

  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  // Use a ref so event handlers don't need dragIndex in their dep arrays
  const dragIndexRef = useRef<number | null>(null)
  // Per-target enter/leave counter to suppress false dragleave events from child elements
  const counterRef = useRef(0)

  const clearState = useCallback(() => {
    dragIndexRef.current = null
    setDragIndex(null)
    setDragOverIndex(null)
    counterRef.current = 0
  }, [])

  const getContainerProps = useCallback((index: number): ContainerProps => ({
    onDragOver(e) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
    },
    onDragEnter() {
      counterRef.current++
      setDragOverIndex(index)
    },
    onDragLeave() {
      counterRef.current--
      if (counterRef.current === 0) setDragOverIndex(null)
    },
    onDrop(e) {
      e.preventDefault()
      const from = dragIndexRef.current
      if (from !== null && from !== index) {
        setOrder((prev) => {
          const next = [...prev]
          const [moved] = next.splice(from, 1)
          next.splice(index, 0, moved)
          try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* quota */ }
          return next
        })
      }
      clearState()
    },
    onDragEnd: clearState,
  }), [storageKey, clearState])

  const getDragHandleProps = useCallback((index: number): HandleProps => ({
    draggable: true,
    onDragStart(e) {
      e.dataTransfer.effectAllowed = 'move'
      // Minimal ghost image so the card itself doesn't float awkwardly
      const ghost = document.createElement('div')
      ghost.style.cssText = 'width:4px;height:4px;opacity:0;position:fixed;top:-100px'
      document.body.appendChild(ghost)
      e.dataTransfer.setDragImage(ghost, 0, 0)
      requestAnimationFrame(() => document.body.removeChild(ghost))
      dragIndexRef.current = index
      setDragIndex(index)
      counterRef.current = 0
    },
  }), [])

  return { order, dragIndex, dragOverIndex, getContainerProps, getDragHandleProps }
}
