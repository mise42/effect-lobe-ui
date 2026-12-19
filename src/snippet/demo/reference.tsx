import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import { MotionProvider } from '@lobehub/ui/es/MotionProvider/index'
import Snippet from '@lobehub/ui/es/Snippet/index'
import { samples } from './samples'

// Mount all rows together so they subscribe before the shared highlighter finishes loading.
createRoot(document.createElement('div')).render(
  <MotionProvider motion={motion}>
    {Object.entries(samples).map(([name, props]) =>
      createPortal(<Snippet {...props} />, document.querySelector(`#${name} .reference`)!, name),
    )}
  </MotionProvider>,
)
