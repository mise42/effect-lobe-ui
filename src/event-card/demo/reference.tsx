import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import EventCard from '@lobehub/ui/es/EventCard/index'
import type { Sample } from './main'

function Demo({ sample, i }: { sample: Sample; i: number }) {
  const [count, setCount] = useState(0)
  return (
    <EventCard
      {...sample}
      attendees={sample.attendees + count}
      onAction={i === 2 ? undefined : () => setCount((n) => n + 1)}
      tagRender={
        i === 1
          ? (tag, index) => (
              <em>
                {index + 1}. {tag}
              </em>
            )
          : undefined
      }
      actionRender={i === 1 ? ({ label, onClick }) => <button onClick={onClick}>{label}</button> : undefined}
    />
  )
}
export function render(samples: Sample[]) {
  document.querySelectorAll('.reference').forEach((cell, i) =>
    createRoot(cell).render(
      <MotionProvider motion={motion}>
        <Demo sample={samples[i]} i={i} />
      </MotionProvider>,
    ),
  )
}
