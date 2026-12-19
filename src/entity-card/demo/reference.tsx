import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import EntityCard from '@lobehub/ui/es/EntityCard/index'
import type { Sample } from './main'

export function render(cell: Element, sample: Sample, i: number) {
  function Demo() {
    const [log, set] = useState('')
    return (
      <div>
        <EntityCard
          {...sample}
          onClick={i === 0 ? () => set((x) => x + 'card ') : undefined}
          onAction={i === 1 ? undefined : (_, n) => set((x) => x + `action${n} `)}
          actions={sample.actions.map((action, n) => ({
            ...action,
            onClick: i === 0 && n === 0 ? () => set((x) => x + 'save ') : undefined,
          }))}
          badgeRender={i === 2 ? ({ label }) => <em>{label}</em> : undefined}
          actionRender={
            i === 2
              ? (action, { onClick, variant }) => (
                  <button data-variant={variant} onClick={onClick}>
                    {action.label}
                  </button>
                )
              : undefined
          }
        />
        <output>{log}</output>
      </div>
    )
  }
  createRoot(cell).render(
    <MotionProvider motion={motion}>
      <Demo />
    </MotionProvider>,
  )
}
