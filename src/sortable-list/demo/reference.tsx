import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import SortableList from '@lobehub/ui/es/SortableList/index'

export function render(slot: Element, initial: { id: number | string; label: string }[], accept: boolean) {
  function Sample() {
    const [items, setItems] = useState(initial)
    const [changes, setChanges] = useState(0)
    return (
      <div>
        <SortableList
          items={items}
          gap={accept ? undefined : 4}
          onChange={(next) => {
            if (accept) setItems(next)
            setChanges((n) => n + 1)
          }}
          renderItem={({ id, label }) => (
            <SortableList.Item
              id={id}
              variant={accept ? 'outlined' : 'filled'}
              {...(accept ? { gap: 12, align: 'stretch' as const } : {})}
            >
              <SortableList.DragHandle aria-label={`Move ${label}`} />
              {label}
            </SortableList.Item>
          )}
          renderOverlay={
            accept
              ? undefined
              : ({ id, label }) => <SortableList.Item id={id}>Moving {label}</SortableList.Item>
          }
        />
        <output>Requests: {changes}</output>
      </div>
    )
  }
  createRoot(slot).render(
    <MotionProvider motion={motion}>
      <Sample />
    </MotionProvider>,
  )
}
