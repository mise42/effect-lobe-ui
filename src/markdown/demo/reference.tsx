import Markdown from '@lobehub/ui/es/Markdown/index'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import { motion } from 'motion/react'
import { createRoot } from 'react-dom/client'

export function render(sample: string) {
  createRoot(document.querySelector('.reference')!).render(
    <MotionProvider motion={motion}>
      <Markdown>{sample}</Markdown>
    </MotionProvider>,
  )
}
