import { createRoot } from 'react-dom/client'
import type { ComponentProps } from 'react'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import DownloadButton from '@lobehub/ui/es/DownloadButton/index'

export function render(node: Element, props: ComponentProps<typeof DownloadButton>) {
  createRoot(node).render(
    <MotionProvider motion={motion}>
      <DownloadButton {...props} />
    </MotionProvider>,
  )
}
