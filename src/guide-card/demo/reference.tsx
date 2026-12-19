import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import GuideCard from '@lobehub/ui/es/GuideCard/GuideCard'
import type { Sample } from './main'

export function render(cell: Element, sample: Sample) {
  function Demo() {
    const [log, set] = useState('')
    return (
      <div>
        <GuideCard
          {...sample}
          onClose={() => set((x) => x + 'close ')}
          afterClose={() => set((x) => x + 'after')}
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
